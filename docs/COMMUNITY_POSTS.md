# 发布文案（`v2.3.0`）

- GitHub 仓库：<https://github.com/lxwxy62-design/t3code-quota-panel>
- 最新版本：<https://github.com/lxwxy62-design/t3code-quota-panel/releases/latest>
- 在线演示：<https://lxwxy62-design.github.io/t3code-quota-panel/docs/demo.html>
- `skills.sh`：<https://www.skills.sh/lxwxy62-design/t3code-quota-panel/t3-quota>
- T3X 签名注册表：`https://raw.githubusercontent.com/lxwxy62-design/t3code-quota-panel/main/registry/index.json`
- Claude 插件市场：`.claude-plugin/marketplace.json`
- 社交封面图：`screenshots/social-preview.png`（`1280×640`，上传至 GitHub **Settings → General → Social preview** 即可生效）

## 一、GitHub 仓库简介

**About**：

> T3 Code 跨平台额度与余额面板｜Track Codex, Antigravity, DSH, OpenAI/Anthropic Org, LiteLLM & multi-relay balances in T3 Code's sidebar — bar/ring gauges, trends, budget ledgers, OS secret vaults & bilingual Agent Skill.

## 二、V2EX / Linux.do 中文发帖稿

**标题**：`开源了一个 T3 Code 跨平台额度与多中转余额面板（Codex / Antigravity / DSH / 官方账单 / 托盘摘要 / Webhook）`

**正文**：

用 T3 Code 多 Agent 协作时经常要切网页查余额，做了一个嵌在右侧边栏底部的开源插件 **`t3code-quota-panel`（v2.3.0，MIT）**：

- **一屏总览多源额度**：Codex、Antigravity（含 `Claude / GPT` 附带池）、DSH（`OpenCode Go` / `WorkBuddy`）以及 **OpenAI / Anthropic 官方组织账单、LiteLLM、New-API / One-API、OpenRouter、DeepSeek、GLM、Kimi、Qwen、MiniMax** 和按月自动重置预算账本。
- **克制极简、中英自适应**：默认 `3px` 细横条摘要（可切矢量圆环 / 紧凑胶囊），`⋯` 菜单贴卡左侧展开不遮挡，自动跟随本机时区与 T3 语言。
- **新增常驻与推送能力**：可选**系统托盘环形余量摘要**（最小化窗口也能看最低剩余额度）和**加密 Webhook 告警推送**（自动适配飞书 / 企微 / Discord / Slack / 通用 JSON）。
- **安全与跨平台**：Windows DPAPI / macOS Keychain / Linux Secret Service（回退 `0600`），零遥测、拦截重定向；附双语 Agent Skill（`t3-quota`）和 `quota_cli.py`。
- **快速链接与安装**：
  - GitHub：<https://github.com/lxwxy62-design/t3code-quota-panel>
  - 在线演示：<https://lxwxy62-design.github.io/t3code-quota-panel/docs/demo.html>
  - `skills.sh`：<https://www.skills.sh/lxwxy62-design/t3code-quota-panel/t3-quota>
  - T3X 签名注册表：`https://raw.githubusercontent.com/lxwxy62-design/t3code-quota-panel/main/registry/index.json`
  - Agent Skill：`npx skills add lxwxy62-design/t3code-quota-panel`
  - Claude Code 市场：`claude plugin marketplace add github:lxwxy62-design/t3code-quota-panel`

## 三、达到 20★ / 满 14 天后可提交 `heilcheng/awesome-agent-skills`

自动门禁要求仓库 `>= 20 stars` 且创建满 `14` 天；达标后在 `README.md` 的 `Community Skills` 追加一行即可提交 PR：

```markdown
- [lxwxy62-design/t3code-quota-panel](https://github.com/lxwxy62-design/t3code-quota-panel) - Cross-platform T3 Code quota, relay balances & diagnostics Skill
```

## 四、ClawHub 发布命令（需本机 `clawhub login` 后执行）

```bash
clawhub login
cd skills/t3-quota
clawhub skill publish
```
