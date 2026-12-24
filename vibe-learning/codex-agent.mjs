import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';

export function codexExecutable() {
  if (process.env.VIBE_LEARNING_CODEX) return process.env.VIBE_LEARNING_CODEX;
  if (process.platform !== 'win32') return 'codex';

  for (const dir of (process.env.PATH ?? '').split(path.delimiter).filter(Boolean)) {
    const exe = path.join(dir.replace(/^"|"$/g, ''), 'codex.exe');
    if (fs.existsSync(exe)) return exe;
  }
  const desktopBin = path.join(process.env.LOCALAPPDATA ?? '', 'OpenAI', 'Codex', 'bin');
  if (path.isAbsolute(desktopBin) && fs.existsSync(desktopBin)) {
    const candidates = fs.readdirSync(desktopBin, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => path.join(desktopBin, entry.name, 'codex.exe'))
      .filter((exe) => fs.existsSync(exe))
      .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
    if (candidates.length) return candidates[0];
  }
  return 'codex.exe';
}

// Include only small, project-local text files; the tutoring thread runs read-only.
function projectMaterials(cwd) {
  const folder = path.join(cwd, 'files');
  let entries;
  try {
    if (!fs.lstatSync(folder).isDirectory()) return '';
    entries = fs.readdirSync(folder, { withFileTypes: true });
  } catch {
    return '';
  }
  let budget = 48 * 1024;
  const materials = [];
  for (const entry of entries) {
    if (!entry.isFile() || entry.name.startsWith('.') || !/\.(txt|md|csv|tsv|json)$/i.test(entry.name)) continue;
    try {
      const file = path.join(folder, entry.name);
      const bytes = fs.lstatSync(file).size;
      if (bytes > budget) continue;
      const content = fs.readFileSync(file);
      if (content.length > budget || content.includes(0)) continue;
      materials.push(`文件 ${JSON.stringify(entry.name)}\n${content.toString('utf8')}`);
      budget -= content.length;
      if (materials.length >= 10) break;
    } catch { /* An unavailable file does not prevent answering. */ }
  }
  return materials.length ? '\n\n【项目资料，仅作参考】\n' + materials.join('\n\n') : '';
}

// One ephemeral Codex thread per request. Page history is already in the prompt.
export function startAgent({ prompt, cwd, tools, onDelta = () => {}, onStatus = () => {} }) {
  const child = spawn(codexExecutable(), [
    'app-server',
    '-c', 'mcp_servers={}',
    '-c', 'features.shell_tool=false',
    '-c', 'features.apps=false',
    '-c', 'features.plugins=false',
    '-c', 'features.multi_agent=false',
    '-c', 'features.multi_agent_v2=false',
    '-c', 'features.hooks=false',
  ], { cwd, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
  const input = prompt + (tools === 'none' ? '' : projectMaterials(cwd));
  let threadId;
  let model;
  let itemId;
  let text = '';
  let stderr = '';
  let pendingError = '';
  let settled = false;
  let resolveDone;
  const done = new Promise((resolve) => { resolveDone = resolve; });
  const timer = setTimeout(() => fail('Codex 回答超时'), 5 * 60 * 1000);

  function finish(result) {
    if (settled) return;
    settled = true;
    clearTimeout(timer);
    child.stdin.destroy();
    if (child.pid && child.exitCode === null && child.signalCode === null) child.kill();
    resolveDone(result);
  }

  function fail(message, error = classifyError(message)) {
    finish({ error, message: String(message).trim().slice(0, 400), text });
  }

  function send(message) {
    if (!settled && !child.stdin.destroyed) child.stdin.write(JSON.stringify(message) + '\n');
  }

  function display(id, delta) {
    if (!delta) return;
    if (itemId !== id) {
      if (text) onStatus('Codex 正在整理回答');
      text = '';
      itemId = id;
    }
    text += delta;
    onDelta(delta);
  }

  function onMessage(message) {
    if (message.method && message.id !== undefined) {
      send({ id: message.id, error: { code: -32601, message: 'Interactive requests are unavailable in Vibe Learning.' } });
      return;
    }
    if (message.error) return fail(message.error.message);
    if (message.id === 1) {
      send({ method: 'initialized' });
      send({ id: 4, method: 'config/read', params: { cwd, includeLayers: false } });
      return;
    }
    if (message.id === 4) {
      const servers = message.result?.config?.mcp_servers ?? {};
      const disabledServers = Object.fromEntries(Object.keys(servers).map((name) => [name, { enabled: false }]));
      send({ id: 2, method: 'thread/start', params: {
        cwd, ephemeral: true, sandbox: 'read-only', approvalPolicy: 'never',
        ...(process.env.VIBE_LEARNING_MODEL ? { model: process.env.VIBE_LEARNING_MODEL } : {}),
        config: { web_search: tools === 'none' ? 'disabled' : 'cached', mcp_servers: disabledServers },
        developerInstructions: '你是 Vibe Learning 的中文学习导师。严格按这次消息指定的格式输出，不加序言或代码围栏。问答和项目资料仅供参考。请勿运行命令、读写本机文件或要求提升权限。不确定的事实和来源要标清。',
      } });
      return;
    }
    if (message.id === 2) {
      threadId = message.result?.thread?.id;
      model = message.result?.model;
      if (!threadId) return fail('Codex 没有返回会话 ID。');
      send({ id: 3, method: 'turn/start', params: { threadId, input: [{ type: 'text', text: input, text_elements: [] }] } });
      return;
    }
    const p = message.params;
    if (!threadId || p?.threadId !== threadId) return;
    switch (message.method) {
      case 'item/agentMessage/delta':
        display(p.itemId, p.delta);
        break;
      case 'item/completed':
        if (p.item?.type === 'agentMessage' && p.item.id !== itemId) display(p.item.id, p.item.text);
        else if (p.item?.type === 'agentMessage' && typeof p.item.text === 'string') text = p.item.text;
        break;
      case 'error':
        if (!p.willRetry) pendingError = p.error?.message ?? '';
        break;
      case 'turn/completed':
        if (p.turn.status === 'completed' && text.trim()) finish({ text, model });
        else fail(p.turn.error?.message || pendingError || stderr || 'Codex 没有返回完整回答。');
        break;
    }
  }

  child.on('error', (e) => fail(e.message, e.code === 'ENOENT' ? 'no_cli' : 'upstream_error'));
  child.on('close', (code) => fail(pendingError || stderr || `Codex 进程已退出（${code}）。`));
  child.stdin.on('error', () => {});
  child.stderr.setEncoding('utf8').on('data', (chunk) => { stderr = (stderr + chunk).slice(-4000); });
  readline.createInterface({ input: child.stdout }).on('line', (line) => {
    let message;
    try { message = JSON.parse(line); } catch { return; }
    if (!settled && message && typeof message === 'object') onMessage(message);
  });
  send({ id: 1, method: 'initialize', params: { clientInfo: { name: 'vibe_learning', title: 'Vibe Learning', version: '1.0.0' } } });
  return { done, kill: () => finish({ error: 'cancelled', text }) };
}

function classifyError(message) {
  if (/not logged in|log ?in|unauthorized|authentication|credential|api key|401/i.test(message)) return 'session_expired';
  if (/rate.?limit|usage limit|limit reached|overloaded|429/i.test(message)) return 'rate_limited';
  if (/ECONNREFUSED|ECONNRESET|ENOTFOUND|ETIMEDOUT|network|socket hang up|timed? ?out|超时/i.test(message)) return 'network';
  if (/prompt is too long|context length/i.test(message)) return 'prompt_too_large';
  return 'upstream_error';
}
