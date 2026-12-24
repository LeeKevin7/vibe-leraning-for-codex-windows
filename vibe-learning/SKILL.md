---
name: vibe-learning
description: 在 Windows 上用 Codex 打开 Vibe Learning 本机学习页。适用于明确要求用 Vibe Learning 看图学概念、追问、复述练习，或管理其本机服务。
---

# Vibe Learning

从此技能目录运行配套脚本。此版本使用 Node.js 18+ 和本机已登录的 Codex CLI，学习页面通过本机服务在默认浏览器里打开。如果终端找不到 `node`，先查看是否可用 Codex 自带的 Node.js 运行时。

- 打开首页。用 PowerShell 运行 `node "<技能目录>/serve.mjs"`，确认命令给出本机地址。有已知项目短名时，可以把短名作为脚本参数直接打开。
- 用户明确要用它学习具体主题时，运行 `node "<技能目录>/serve.mjs" learn '<用户的问题>'`，把问题作为单个参数传入。PowerShell 单引号字符串内的单引号用两个单引号表示。浏览器打开后会发起第一问。
- 检查登录或启动失败。运行 `node "<技能目录>/setup.mjs"`。若 Codex 尚未登录，请用户在自己的终端完成 `codex login`。本机服务日志默认在 `~/.vibe-learning/server.log`。使用 `node "<技能目录>/serve.mjs" run` 可在前台查看错误。也可用 `VIBE_LEARNING_CODEX` 指定 Codex 可执行文件的绝对路径。
- 关闭服务。运行 `node "<技能目录>/serve.mjs" stop`。自定义端口或数据目录时，启动和关闭使用相同的环境变量。

学习记录保存在本机，页面提问由已登录的 Codex 处理。可将愿意随提问发送的纯文本资料放进对应项目的 `files/`。改动学习记录、删除数据或启动实际问答时，遵循用户本次请求。

更多设置见 [Windows 与 Codex 使用说明](README.md)。
