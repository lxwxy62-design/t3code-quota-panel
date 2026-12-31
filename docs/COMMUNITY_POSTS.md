# 发布文案（`v2.3.1`）

- GitHub 仓库：<https://github.com/lxwxy62-design/t3code-quota-panel>
- 最新版本：<https://github.com/lxwxy62-design/t3code-quota-panel/releases/latest>
- 在线演示：<https://lxwxy62-design.github.io/t3code-quota-panel/docs/demo.html>
- `skills.sh`：<https://www.skills.sh/lxwxy62-design/t3code-quota-panel/t3-quota>
- T3X 签名注册表：`https://raw.githubusercontent.com/lxwxy62-design/t3code-quota-panel/main/registry/index.json`
- Claude 插件市场：`.claude-plugin/marketplace.json`
- 社交封面图：`screenshots/social-preview.png`（`1280×640`，上传至 GitHub **Settings → General → Social preview** 即可生效）

## 一、GitHub 仓库简介

**About**：

> T3 Code 多 Agent 额度与余额面板｜Track 20+ agents (Codex, Claude Code, Antigravity, DSH, Copilot, Cursor, Gemini CLI, Kiro…), OpenCode Go & Coding Plan subscriptions, OpenAI/Anthropic Org, LiteLLM, New-API, OpenRouter & relays — tray, Webhook & bilingual Skill.

## 二、V2EX / Linux.do 中文发帖稿

**标题**：`开源 T3 Code 多 Agent 额度与余额面板（支持 20+ Agent / OpenCode Go 订阅 / 官方账单 / 26 种中转协议）`

**正文**：

用 T3 Code 多 Agent 协作时经常要切网页查额度和余额，做了一个嵌在右侧边栏底部的开源插件 **`t3code-quota-panel`（v2.3.1，MIT）**：

- **20+ 多 Agent 工具一屏总览**：主力深度接入 `Codex`、`Antigravity`（Gemini 主池 + 折叠 `Claude / GPT` 附带池）、`Claude Code`、`DSH`（聚合 `OpenCode Go` 订阅 + `WorkBuddy` 积分）、`GitHub Copilot`（可选 `gh CLI` 只读探测）；同时内置 `OpenCode`、`Cursor / Grok Build`、`Grok`、`Gemini CLI`、`Kiro`、`Muse Code`、`CodeBuddy`、`Qoder`、`Cline`、`Amp`、`Auggie (Augment)`、`Goose`、`Devin`、`JetBrains Junie`、`Pi` 等身份识别与专属矢量图标。
- **订阅套餐时间窗**：`OpenCode Go`（5 小时 / 每周 / 每月，原生常驻 `t3x-server` 零掉线）、`GLM Coding Plan`、`MiniMax Coding Plan` 与各 Agent 官方订阅配额。
- **官方账单、企业网关与 26 种中转协议**：`OpenAI / Anthropic Org` 组织账单、`LiteLLM`、`New-API / One-API / OneHub / DoneHub / WorkBuddy`、`New-API 账户`、`OpenRouter / Veloera / Sub2API`、`DeepSeek`、`硅基流动`、`Kimi`、`GLM`、`Qwen`、`MiniMax`、自定义 JSON 路径与按月校准预算账本；支持一键扫描本机 `DSH` / `Codex` / `Claude Code` / `OpenCode` 配置。
- **克制极简与常驻推送**：默认 `3px` 细横条摘要（可切矢量圆环 / 紧凑胶囊），`⋯` 菜单贴卡左侧展开不遮挡，自动跟随本机时区与 T3 语言；可选**系统托盘环形余量摘要**与**加密 Webhook 告警**（飞书 / 企微 / Discord / Slack / 通用 JSON）。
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
- [lxwxy62-design/t3code-quota-panel](https://github.com/lxwxy62-design/t3code-quota-panel) - Track 20+ agents, OpenCode Go, org billing & 26 relay protocols
```

## 四、ClawHub 发布命令（需本机 `clawhub login` 后执行）

```bash
clawhub login
cd skills/t3-quota
clawhub skill publish
```
