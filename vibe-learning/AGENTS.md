# Vibe Learning · Windows + Codex

首页建立本机学习项目，学习页可用文字、图和分步视图解释问题。页面也支持选中文字追问、复述、思维模型和学习轨迹。用户界面使用中文。

- `serve.mjs` 负责本机 HTTP 服务、学习项目和问答存取。它向浏览器返回逐行 JSON。
- `codex-agent.mjs` 通过 Codex App Server 的 stdio 创建临时只读会话。它将增量文字交给浏览器，完成时交还全文。学习页已将对话历史放进提示词。每个项目可附少量文本资料。
- `setup.mjs` 核查 Codex CLI 登录并启动服务。`SKILL.md` 是 Codex 技能入口。
- `render.mjs` 渲染项目，`home.html` 和 `template.html` 是界面。保留模型输出的 SVG 清理和本机 Host、Origin 检查。
- `answer-spec.md` 定义学习页的回答协议，`topic-spec.md` 定义项目准备协议，`schema.md` 说明本机数据格式。

使用临时的 `VIBE_LEARNING_HOME` 和不同的 `VIBE_LEARNING_PORT` 测试真实问答。改动期间保留学习者已有问答和资料。对浏览器画图和交互的修改，优先运行 `check.mjs` 检查项目。
