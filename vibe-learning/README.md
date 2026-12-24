# Vibe Learning · Windows + Codex

Vibe Learning 把问题讲成文字和图。学习页保留原版的分步图解、选中文字追问、复述、思维模型和学习记录。这个版本用 Windows 本机的 Codex CLI 生成回答。

## 打开学习页

在 Codex 中调用 `$vibe-learning`，或在解压后的技能目录用 PowerShell 运行：

```powershell
node .\setup.mjs
```

需要 Node.js 18 或更新版本，以及支持 `app-server` 的 Codex CLI。可用 `codex login status` 查看登录状态。需登录时，在自己的终端运行 `codex login`。Windows 上优先查找 PATH 中的 `codex.exe`，其次查找 Codex 桌面版的本机程序。需要指定可执行文件时：

```powershell
$env:VIBE_LEARNING_CODEX = 'C:/path/to/codex.exe'
node .\setup.mjs
```

服务默认在 [http://127.0.0.1:4178/](http://127.0.0.1:4178/) 打开。首页提交问题后，网页会进入新项目并开始回答。也可以运行 `node .\\serve.mjs learn '想学的问题'` 直接进入新项目。会话默认沿用本机 Codex 的模型设置和额度。

## 学习记录与资料

- 记录默认保存在 `~/.vibe-learning/`，仍使用原版的数据格式。已有 `topic.json`、问答和思维模型可以沿用。
- `VIBE_LEARNING_HOME` 可设置独立数据目录，`VIBE_LEARNING_PORT` 可设置端口。启动和关闭时使用相同的环境变量。
- 可以把愿意交给 Codex 处理的 `.txt`、`.md`、`.csv`、`.tsv` 或 `.json` 放在对应项目的 `files/` 文件夹。每次至多从该目录直接读取 10 份文本，总计 48 KiB，并随提问发送。网页提问使用只读 Codex 会话。
- 启动或切回首页用 `node .\serve.mjs`，前台诊断用 `node .\serve.mjs run`，关闭用 `node .\serve.mjs stop`。默认日志在数据目录下的 `server.log`。

## 来源

基于 [Tasihi89/vibe-learning](https://github.com/Tasihi89/vibe-learning) 改编，沿用 MIT 许可。浏览器界面和答题协议继承自原项目。Windows 版通过 Codex App Server 的本机标准输入输出接收流式回答。
