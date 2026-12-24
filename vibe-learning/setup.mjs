#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { codexExecutable } from './codex-agent.mjs';

const codex = codexExecutable();
const login = spawnSync(codex, ['login', 'status'], {
  encoding: 'utf8', timeout: 20000, windowsHide: true,
});
if (login.error?.code === 'ENOENT') {
  console.error('找不到 Codex CLI。可用 VIBE_LEARNING_CODEX 指定 codex.exe 的绝对路径。');
  process.exit(1);
}
if (login.status !== 0) {
  console.error('未能确认 Codex CLI 登录。请在终端运行 codex login status 查看原因。');
  if (login.error) console.error(login.error.message);
  process.exit(1);
}
console.log('已确认 Codex CLI 可用并已登录。');

if (!process.env.VIBE_LEARNING_NO_OPEN) {
  const server = fileURLToPath(new URL('./serve.mjs', import.meta.url));
  const result = spawnSync(process.execPath, [server], { stdio: 'inherit', windowsHide: true });
  process.exitCode = result.status ?? 1;
}
