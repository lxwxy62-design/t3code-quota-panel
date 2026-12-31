# 发布文案（`v2.2.1`）

仓库：<https://github.com/lxwxy62-design/t3code-quota-panel>
最新版本：<https://github.com/lxwxy62-design/t3code-quota-panel/releases/latest>
在线演示：<https://lxwxy62-design.github.io/t3code-quota-panel/docs/demo.html>
T3X 签名注册表：`https://raw.githubusercontent.com/lxwxy62-design/t3code-quota-panel/main/registry/index.json`
Claude 插件市场：`.claude-plugin/marketplace.json`

## 一、GitHub 仓库简介

**About**：

> T3 Code 跨平台额度与余额面板｜Track Codex, Antigravity, DSH, OpenAI/Anthropic Org, LiteLLM & multi-relay balances in T3 Code's sidebar — bar/ring gauges, trends, budget ledgers, OS secret vaults & bilingual Agent Skill.

**Topics**：

`t3code` `t3code-extension` `t3-code-extension` `t3x` `t3code-plugin` `quota` `usage-tracker` `codex` `antigravity` `opencode` `litellm` `openrouter` `deepseek` `anthropic` `agent-skill` `electron` `windows` `macos` `linux` `cross-platform`

## 二、V2EX / Linux.do 中文发帖稿

**标题**：`开源了一个 T3 Code 跨平台额度与多中转余额面板（支持 Codex / Antigravity / DSH / 官方账单 / LiteLLM）`

**正文**：

用 T3 Code 多 Agent 协作时经常要切网页查余额，所以顺手做了一个嵌在右侧边栏底部的开源插件 **`t3code-quota-panel`（v2.2.1，MIT）**：

- **一屏总览多源额度**：Codex、Antigravity（含 `Claude / GPT` 附带池）、DSH（`OpenCode Go` / `WorkBuddy`）以及 **OpenAI / Anthropic 官方组织账单、LiteLLM、New-API / One-API、OpenRouter、DeepSeek、GLM、Kimi、Qwen、MiniMax** 和按月自动重置的预算账本。
- **克制极简、中英自适应**：默认 `3px` 细横条摘要（可切矢量圆环 / 紧凑胶囊），`⋯` 菜单贴卡左侧展开不遮挡文字，自动跟随宿主机本地时区与 T3 语言。
- **安全与跨平台**：Windows DPAPI / macOS Keychain / Linux Secret Service（回退 `0600`）加密存储凭据，零遥测、拦截重定向；自带双语 Agent Skill（`t3-quota`）和 `quota_cli.py`。
- **一键安装**：
  - T3X 扩展市场搜索 `t3code-quota-panel` 或添加签名注册表：`https://raw.githubusercontent.com/lxwxy62-design/t3code-quota-panel/main/registry/index.json`
  - Agent Skill：`npx skills add lxwxy62-design/t3code-quota-panel`
  - Claude Code 市场：`claude plugin marketplace add github:lxwxy62-design/t3code-quota-panel`

仓库：<https://github.com/lxwxy62-design/t3code-quota-panel>
在线演示：<https://lxwxy62-design.github.io/t3code-quota-panel/docs/demo.html>

## 三、T3 Code GitHub Discussions（Ideas）英文展示稿

**Title**：`Community Extension & Skill: T3 Quota Panel (cross-platform sidebar quota & multi-relay balance tracker)`

**Body**：

```markdown
Sharing an open-source community extension and Agent Skill for T3 Code: **T3 Quota Panel (`v2.2.1`, MIT)**.

It docks cleanly at the bottom of the right thread details card and tracks subscription windows plus API/relay balances in one place:

- **Built-in & native agents**: Codex, Antigravity (with collapsible Claude / GPT aux pools), DSH (`OpenCode Go` / `WorkBuddy`), and optional GitHub Copilot probe
- **Official billing, gateways & relays**: OpenAI / Anthropic Org billing, LiteLLM, New-API / One-API / OneHub / DoneHub, OpenRouter, DeepSeek, SiliconFlow, GLM, Kimi, Qwen, MiniMax, custom JSON paths, and monthly calibrated budget ledgers
- **Calm UX**: default slim `3px` summary bars (toggleable vector rings / compact pill mode), side-left non-overlapping `⋯` menu, trend chart with crosshair scrub, optional low-quota alerts, `Ctrl+K` quick actions (`Refresh`, `Left/Used`, `Bar/Ring`, `Diagnostics`, `Doctor`), auto language & local timezone
- **Security & reliability**: DSH and relay polling run natively inside `t3x-server` (zero `spawnSync` calls), credentials stay in OS-native vaults (DPAPI / Keychain / Secret Service or `0600`), zero telemetry, and strict redirect blocking

### Links & Install
- Repo: https://github.com/lxwxy62-design/t3code-quota-panel
- Live Demo: https://lxwxy62-design.github.io/t3code-quota-panel/docs/demo.html
- Signed T3X Registry (SHA-256 verified): `https://raw.githubusercontent.com/lxwxy62-design/t3code-quota-panel/main/registry/index.json`
- Agent Skill: `npx skills add lxwxy62-design/t3code-quota-panel`
- Claude Code Marketplace: `claude plugin marketplace add github:lxwxy62-design/t3code-quota-panel`

Feedback and protocol requests are welcome!
```

## 四、ClawHub 发布命令（需本机 `clawhub login` 后执行）

```bash
clawhub login
cd skills/t3-quota
clawhub skill publish
```
