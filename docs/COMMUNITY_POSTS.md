# T3 Quota Panel 发布与多平台宣传套件（`v2.3.6`）

## 0. 核心链接与图片素材总表

| 类型 | 链接 / 路径 |
| :--- | :--- |
| **GitHub 仓库** | <https://github.com/lxwxy62-design/t3code-quota-panel> |
| **最新正式版（`v2.3.6`）** | <https://github.com/lxwxy62-design/t3code-quota-panel/releases/latest> |
| **在线交互演示页** | <https://lxwxy62-design.github.io/t3code-quota-panel/docs/demo.html> |
| **`skills.sh` 技能页** | <https://www.skills.sh/lxwxy62-design/t3code-quota-panel/t3-quota> |
| **T3X 签名注册表 JSON** | `https://raw.githubusercontent.com/lxwxy62-design/t3code-quota-panel/main/registry/index.json` |
| **T3X 社区自动索引** | <https://github.com/ZiHao256/t3code-extensions>（`topic:t3code-extension` + 根 `plugin.json`） |
| **Agent Skill 安装** | `npx skills add lxwxy62-design/t3code-quota-panel` |
| **Claude Code 市场安装** | `claude plugin marketplace add github:lxwxy62-design/t3code-quota-panel` |
| **T3 Code 社区讨论（ZH）** | <https://github.com/pingdotgg/t3code/discussions/68432> |
| **T3 Code 社区讨论（EN）** | <https://github.com/pingdotgg/t3code/discussions/69396> |

**配图素材（GitHub 直链 / 本机路径）：**

- **社交封面图（1280×640，已设为仓库 OG 图）**：`https://raw.githubusercontent.com/lxwxy62-design/t3code-quota-panel/main/screenshots/social-preview.png`｜本机 `screenshots/social-preview.png`
- **浅色主卡**：`https://raw.githubusercontent.com/lxwxy62-design/t3code-quota-panel/main/screenshots/card-light.png`｜本机 `screenshots/card-light.png`
- **深色主卡**：`https://raw.githubusercontent.com/lxwxy62-design/t3code-quota-panel/main/screenshots/card-dark.png`｜本机 `screenshots/card-dark.png`
- **设置页总览**：`https://raw.githubusercontent.com/lxwxy62-design/t3code-quota-panel/main/screenshots/settings-showcase.png`｜本机 `screenshots/settings-showcase.png`
- **英文界面展示**：`https://raw.githubusercontent.com/lxwxy62-design/t3code-quota-panel/main/screenshots/showcase-en.png`｜本机 `screenshots/showcase-en.png`

---

## 1. GitHub 仓库简介（About）

> T3 Code 多 Agent 额度与余额面板｜Track 20+ agents (Codex, Claude Code, Antigravity, DSH, Copilot, Cursor, Gemini CLI, Kiro…), OpenCode Go & Coding Plan subscriptions, OpenAI/Anthropic Org, LiteLLM, New-API, OpenRouter & relays — tray, Webhook & bilingual Skill.

---

## 2. V2EX（`分享创造` 节点）

**标题**：`开源了一个 T3 Code 多 Agent 额度与余额面板（20+ Agent / OpenCode Go / 官方账单 / 26 种中转协议）`

**正文**：

平时用 T3 Code 多 Agent 协作，经常要在好几个网页之间来回切查配额、订阅窗口和中转站余额，干脆写了一个嵌在右侧边栏底部的开源插件 **`t3code-quota-panel`（v2.3.6，MIT）**，也顺手封装了可独立使用的双语 Agent Skill（`t3-quota`）。

![T3 Quota Panel](https://raw.githubusercontent.com/lxwxy62-design/t3code-quota-panel/main/screenshots/social-preview.png)

主要解决的痛点：

- **20+ 多 Agent 一屏总览**：主力深度接入 `Codex`、`Antigravity`（Gemini 主池 + 可折叠 `Claude / GPT` 附带池）、`Claude Code`、`DSH`（聚合 `OpenCode Go` 订阅 + `WorkBuddy` 积分）、`GitHub Copilot`（可选 `gh CLI` 只读探测）；同时内置 `OpenCode`、`Cursor / Grok Build`、`Grok`、`Gemini CLI`、`Kiro`、`Muse Code`、`CodeBuddy`、`Qoder`、`Cline`、`Amp`、`Auggie (Augment)`、`Goose`、`Devin`、`JetBrains Junie`、`Pi` 等 20+ 身份识别与专属矢量图标。
- **订阅套餐时间窗**：原生在 `t3x-server` 常驻轮询 `OpenCode Go`（5 小时 / 每周 / 每月，不随桌面重启掉线），兼容 `GLM Coding Plan`、`MiniMax Coding Plan`。
- **官方账单与 26 种中转协议**：覆盖 `OpenAI / Anthropic Org`、`LiteLLM`、`New-API / One-API / OneHub / DoneHub / WorkBuddy`、`New-API 账户`、`OpenRouter / Veloera / Sub2API`、`DeepSeek`、`硅基流动`、`Kimi`、`GLM`、`Qwen`、`MiniMax`、自定义 JSON 路径及按月校准预算账本；支持一键只读扫描本机 `DSH` / `Codex` / `Claude Code` / `OpenCode` 配置。
- **安全与稳定性（v2.3.6）**：零第三方运行时依赖，后台打包产物实测 **零 `spawnSync` / `execSync` / `readFileSync` / `writeFileSync`**，绝不阻塞 T3 Code 主线程；密钥经 Windows DPAPI / macOS Keychain / Linux Secret Service / `0600` 加密存储，零遥测、不回显明文 Key；默认 `3px` 细横条摘要（可切圆环），支持可选系统托盘环形余量与加密 Webhook 告警（飞书 / 企微 / Discord / Slack / 通用 JSON）。

**链接与安装：**

- GitHub：<https://github.com/lxwxy62-design/t3code-quota-panel>
- 在线演示：<https://lxwxy62-design.github.io/t3code-quota-panel/docs/demo.html>
- `skills.sh`：<https://www.skills.sh/lxwxy62-design/t3code-quota-panel/t3-quota>
- T3X 注册表：`https://raw.githubusercontent.com/lxwxy62-design/t3code-quota-panel/main/registry/index.json`
- Agent Skill：`npx skills add lxwxy62-design/t3code-quota-panel`
- Claude Code 插件市场：`claude plugin marketplace add github:lxwxy62-design/t3code-quota-panel`

欢迎提 Issue 或分享你常用的中转/订阅协议，继续补齐适配。

---

## 3. Linux.do（`开发调优`）

**标题**：`【开源自荐】T3 Code 多 Agent 额度与中转余额面板 v2.3.6｜20+ Agent、OpenCode Go、New-API/LiteLLM 等 26 种协议、零阻塞 + DPAPI 加密`

**正文**：

给同样在折腾 T3 Code + 多 Agent + 各种订阅/中转站的佬友分享一个刚打磨到 `v2.3.6` 的开源插件：**`t3code-quota-panel`**（MIT）。

做它的初衷很直接：一边开着 Codex / Antigravity / Claude Code，一边挂着 OpenCode Go 和几个中转站（WorkBuddy / New-API / DeepSeek / OpenRouter），查余量切窗口太烦，而且很多脚本一卡主进程就把 T3 Code 拖到「正在重新连接」。

![浅色/深色对比](https://raw.githubusercontent.com/lxwxy62-design/t3code-quota-panel/main/screenshots/social-preview.png)

几个比较实在的点：

1. **全覆盖**：深度接入 `Codex` / `Antigravity`（双池折叠）/ `Claude Code` / `DSH`（OpenCode Go 5h·周·月 + WorkBuddy 积分）/ `Copilot`，另内置 20+ 生态 Agent 识别图标，支持 `GLM / MiniMax Coding Plan`、`OpenAI / Anthropic Org`、`LiteLLM`、`New-API / One-API / OneHub / DoneHub`、`Veloera / Sub2API`、`OpenRouter`、`DeepSeek`、`硅基流动`、`Kimi`、`Qwen` 及自定义 JSON 路径 + 月度校准预算账本。
2. **省心自动发现**：一键只读扫描本机 `DSH`、`Codex`、`Claude Code`、`OpenCode` 配置，绝不回显明文 Key；缺失/过期/失败来源单独标记，不会强行显示成 0%。
3. **绝不卡宿主**：`t3x-server.mjs` 全量异步化，实测 **0 个 `spawnSync` / `execSync` / `readFileSync` / `writeFileSync`**；带并发上限（≤4）、熔断退避、并发原子写队列与已删中转即时剔除。
4. **隐私干净**：密钥走系统级加密（Windows DPAPI / macOS Keychain / Linux Secret Service / `0600`），Webhook 告警地址同样加密保存（支持飞书 / 企微 / Discord / Slack / 通用 JSON）。
5. **双语 Skill**：内置 `t3-quota` CLI Skill，`now` / `relays` / `relay-probe` / `doctor --strict` / `export-diagnostics` 输出脱敏 JSON，已上架 `skills.sh`。

**快速体验：**

- 在线 Demo：<https://lxwxy62-design.github.io/t3code-quota-panel/docs/demo.html>
- GitHub：<https://github.com/lxwxy62-design/t3code-quota-panel>
- 最新包：<https://github.com/lxwxy62-design/t3code-quota-panel/releases/latest>
- T3X 注册表：`https://raw.githubusercontent.com/lxwxy62-design/t3code-quota-panel/main/registry/index.json`
- 安装 Skill：`npx skills add lxwxy62-design/t3code-quota-panel`

如果佬友手里有还没覆盖的冷门中转协议（脱敏响应体即可），欢迎开 Issue，协议层是配置驱动的，很好加。

---

## 4. 掘金 / 知乎 / 开源中国（长文结构）

**标题**：`开源 T3 Code 多 Agent 额度与余额面板：如何用零依赖架构稳稳托管 20+ Agent 与 26 种账单协议`

**正文要点骨架（可直接发）：**

1. **背景痛点**：多 Agent 并发协作（Codex、Claude Code、Antigravity、DSH/OpenCode Go、Copilot）叠加订阅套餐与中转站时，需要同时关注「剩余百分比窗口」「重置时间」「余额与当日消耗」，以及如何避免插件同步 I/O 拖死桌面主进程。
2. **核心能力一览**：
   - 20+ Agent 身份与图标矩阵 + Antigravity 双池折叠（主池 / `Claude / GPT` 附带池）。
   - `OpenCode Go`（5h / 周 / 月）常驻 `t3x-server` 轮询，桌面重启不掉线。
   - 官方账单、网关与 26 种中转协议（`openai_org`、`anthropic_org`、`litellm`、`newapi`/`oneapi`/`workbuddy`、`openrouter`/`veloera`/`sub2api`、`deepseek`、`siliconflow`、`kimi`、`glm`、`qwen`、`minimax`、`custom` JSON 路径与月度校准预算）。
   - 默认 `3px` 细横条摘要（可切圆环）、跟随系统时区与 T3 语言、可选系统托盘环形图标 + 加密 Webhook 告警。
3. **工程与稳定性实践（`v2.3.6`）**：
   - 零第三方运行时依赖的确定性打包器（`scripts/build_bundle.py`）与单一 `VERSION` 源注入。
   - 服务端打包产物 **零同步子进程与零同步文件 I/O**，配合单测断言守护。
   - `tsc --noEmit -p jsconfig.json`（`checkJs: true`）静态类型门禁 + 跨平台 CI（Ubuntu / Windows / macOS）+ Playwright UI E2E + Build Provenance 供应链签名。
   - 并发原子写串行队列、Windows `rename` 退避重试、DPAPI 在途解密去重、瞬态非零退出重试与熔断退避。
4. **快速安装与链接**：
   - GitHub：<https://github.com/lxwxy62-design/t3code-quota-panel>
   - Demo：<https://lxwxy62-design.github.io/t3code-quota-panel/docs/demo.html>
   - Release：<https://github.com/lxwxy62-design/t3code-quota-panel/releases/latest>
   - `skills.sh`：<https://www.skills.sh/lxwxy62-design/t3code-quota-panel/t3-quota>
   - `npx skills add lxwxy62-design/t3code-quota-panel`
   - `claude plugin marketplace add github:lxwxy62-design/t3code-quota-panel`

---

## 5. 即刻 / 小红书 / 朋友圈 / 微信技术群（短文案）

**推荐配图**：`screenshots/social-preview.png` + `screenshots/card-light.png`

> 写了个开源的 T3 Code 多 Agent 额度面板 **t3code-quota-panel (v2.3.6)**，侧边栏一屏看全 Codex / Antigravity / Claude Code / DSH（OpenCode Go + WorkBuddy）/ Copilot 等 20+ Agent，以及 OpenAI/Anthropic 官方账单、LiteLLM、New-API、OpenRouter、DeepSeek 等 26 种中转余额。零同步阻塞不卡主进程，密钥系统级加密，还带可选托盘摘要、Webhook 告警和双语 Agent Skill（MIT 开源）。
> Demo：https://lxwxy62-design.github.io/t3code-quota-panel/docs/demo.html
> GitHub：https://github.com/lxwxy62-design/t3code-quota-panel

---

## 6. Reddit（`r/ClaudeAI` / `r/LocalLLaMA` / `r/vibecoding`）

**Title**: `I built an open-source multi-agent quota & API balance panel for T3 Code (20+ agents, OpenCode Go, 26 org/relay protocols, zero runtime deps)`

**Body**:

If you juggle multiple coding agents and API gateways (Codex, Claude Code, Antigravity, OpenCode Go, Copilot, LiteLLM, OpenRouter, DeepSeek, New-API, etc.), checking remaining windows and balances across tabs gets old fast.

I open-sourced **T3 Quota Panel v2.3.6** (MIT) — a lightweight sidebar extension for T3 Code plus a standalone bilingual CLI Agent Skill (`t3-quota`):

- **20+ agents & subscriptions**: Deep native support for Codex, Antigravity (Gemini + collapsible Claude/GPT pools), Claude Code, DSH (OpenCode Go 5h/weekly/monthly + WorkBuddy), and optional read-only GitHub Copilot CLI probing; built-in identities/icons for OpenCode, Cursor, Grok, Gemini CLI, Kiro, Cline, Amp, Auggie, Goose, Devin, Junie, Pi, and more.
- **26 billing / gateway / relay protocols**: OpenAI & Anthropic Org billing, LiteLLM, New-API / One-API / OneHub / DoneHub / WorkBuddy, OpenRouter / Veloera / Sub2API, DeepSeek, SiliconFlow, Kimi, GLM/MiniMax Coding Plans, Qwen, custom JSON paths, and monthly calibrated budget ledgers. Read-only local config discovery for DSH, Codex, Claude Code, and OpenCode.
- **Built to stay out of the host's way**: Zero runtime dependencies, deterministic bundler, **zero sync subprocess/fs calls** in the bundled background bridge (`t3x-server.mjs`), OS-level secret encryption (DPAPI / Keychain / Secret Service / `0600`), strict non-coercing status reporting (missing/stale sources never show as `0%`), `checkJs` TypeScript gate, cross-platform CI (Ubuntu / Windows / macOS), Playwright UI E2E, and GitHub Build Provenance.
- **Optional extras**: System tray ring summary, encrypted Webhook alerts (Feishu / WeCom / Discord / Slack / generic JSON), bar or ring summary toggle, auto-follows host language (EN/ZH) & local timezone.

Links:
- GitHub: <https://github.com/lxwxy62-design/t3code-quota-panel>
- Live interactive demo: <https://lxwxy62-design.github.io/t3code-quota-panel/docs/demo.html>
- `skills.sh`: <https://www.skills.sh/lxwxy62-design/t3code-quota-panel/t3-quota>
- Agent Skill: `npx skills add lxwxy62-design/t3code-quota-panel`
- Claude Code marketplace: `claude plugin marketplace add github:lxwxy62-design/t3code-quota-panel`

Happy to add support for other billing/gateway endpoints if you share a sanitized sample response in an Issue.

---

## 7. Hacker News（`Show HN`）

**Title**: `Show HN: T3 Quota Panel – Zero-dep multi-agent quota and API balance tracker`

**URL**: `https://github.com/lxwxy62-design/t3code-quota-panel`

**First Comment**:

Hi HN — I built T3 Quota Panel (`v2.3.6`, MIT) because I kept switching between browser tabs to check rate-limit windows across Codex, Claude Code, Antigravity, OpenCode Go, and various API gateways/org billing endpoints while working inside T3 Code.

A few engineering choices that kept it small and reliable:
- **Zero runtime dependencies & deterministic bundler**: `scripts/build_bundle.py` compiles modular `src/` files into self-contained `quota.js`, `t3x-web.js`, `t3x-server.mjs`, `all_quota_source.py`, and a SHA-256-verified `registry/index.json` (~505 KB total runtime).
- **Never blocks the host event loop**: The bundled background server (`t3x-server.mjs`) is asserted by tests to contain zero `spawnSync`, `execSync`, `readFileSync`, `writeFileSync`, or `node:fs` imports; secrets use async OS vaults (DPAPI / Keychain / Secret Service / `0600`).
- **Contract-tested 26-protocol spec**: A single `src/shared/protocol_specs.json` drives both Python CLI and Node bridge parsing, verified against shared fixtures (`tests/fixtures/protocol_cases.json`).
- **Honest failure reporting**: Stale, missing, or failing sources are kept distinct instead of coerced to `0%`, with bounded concurrency (≤4), circuit-breaker backoff, and immediate eviction of deleted sources.

Live interactive demo: https://lxwxy62-design.github.io/t3code-quota-panel/docs/demo.html  
CLI skill: `npx skills add lxwxy62-design/t3code-quota-panel`

Feedback and sanitized protocol samples for missing gateways are very welcome.

---

## 8. X / Twitter（中 / 英双语 3 连推 Thread）

> 提示：发推时粘贴 GitHub 仓库链接，会自动渲染已上传的 `1280×640` 社交封面卡片。

**中文 Thread：**

1/3 刚把开源的 T3 Code 多 Agent 额度面板 **T3 Quota Panel v2.3.6** 打包收口了：侧边栏一屏总览 Codex / Claude Code / Antigravity / DSH（OpenCode Go + WorkBuddy）/ Copilot 等 20+ Agent + 26 种官方账单/中转余额。https://github.com/lxwxy62-design/t3code-quota-panel

2/3 稳定性方面：零运行时依赖，后台打包产物实测 0 个同步阻塞调用（`spawnSync`/`readFileSync` 全清零），密钥走 DPAPI/Keychain/Secret Service 加密，支持并发原子写队列、熔断退避、系统托盘环形余量和加密 Webhook 告警。

3/3 支持独立命令行双语 Skill（`skills.sh` 已收录）：
`npx skills add lxwxy62-design/t3code-quota-panel`
在线交互 Demo：https://lxwxy62-design.github.io/t3code-quota-panel/docs/demo.html

**English Thread:**

1/3 Just shipped **T3 Quota Panel v2.3.6** (MIT) — a lightweight multi-agent quota & API balance tracker for T3 Code covering 20+ agents (Codex, Claude Code, Antigravity, DSH/OpenCode Go, Copilot…) plus 26 org billing & gateway protocols. https://github.com/lxwxy62-design/t3code-quota-panel

2/3 Built for zero host stalls: zero runtime deps, zero sync subprocess/fs calls in the bundled background server, OS-vault secret encryption, circuit-breaker backoff, optional tray ring summary & encrypted Webhook alerts.

3/3 Also ships as a standalone bilingual CLI skill (`now` / `relays` / `relay-probe` / `doctor --strict`):
`npx skills add lxwxy62-design/t3code-quota-panel`
Interactive demo: https://lxwxy62-design.github.io/t3code-quota-panel/docs/demo.html

---

## 9. 星标、投稿台账与建仓天数里程碑清单（避免踩门禁被自动关单）

| 渠道 / 目录 | 状态 / 硬性门禁 | 行动时机 |
| :--- | :--- | :--- |
| **`ZiHao256/t3code-extensions`** | 无 PR 流程（`topic:t3code-extension` + 根 `plugin.json` 自动收录，前 30 按 star 排序） | **已收录**，随 star 增长自动上浮 |
| **`skills.sh`** | 自动索引（HTTP `200`，Gen Safe / Socket 0 alerts） | **已上线** |
| **`sickn33/agentic-awesome-skills`** | PR [#3868](https://github.com/sickn33/agentic-awesome-skills/pull/3868)（56.2k★，`Additional Sources`，安全扫描全绿，CodeRabbit 评审线程已解决） | **审核中** |
| **`jamesmurdza/awesome-ai-devtools`** | PR [#2111](https://github.com/jamesmurdza/awesome-ai-devtools/pull/2111)（4.0k★，`Usage Analytics & Cost Tracking`） | **审核中** |
| **`karanb192/awesome-claude-skills`** | PR [#1420](https://github.com/karanb192/awesome-claude-skills/pull/1420)（651★，`Collaboration & Workflow`） | **审核中** |
| **`ruanyf/weekly`** | 自荐 Issue [#16790](https://github.com/ruanyf/weekly/issues/16790)（阮一峰科技爱好者周刊） | **已提交（`OPEN`）** |
| **`521xueweihan/HelloGitHub`** | 自荐 Issue [#5663](https://github.com/521xueweihan/HelloGitHub/issues/5663)（HelloGitHub 月刊） | **已提交（`OPEN`）** |
| **`GitHubDaily/GitHubDaily`** | 自荐 Issue [#1943](https://github.com/GitHubDaily/GitHubDaily/issues/1943)（GitHubDaily） | **已提交（`OPEN`）** |
| **`pingdotgg/t3code` Discussions** | [#68432](https://github.com/pingdotgg/t3code/discussions/68432)（ZH）/ [#69396](https://github.com/pingdotgg/t3code/discussions/69396)（EN） | **已更新至 `v2.3.6`** |
| **`rohitg00/awesome-claude-code-toolkit`** | PR [#1842](https://github.com/rohitg00/awesome-claude-code-toolkit/pull/1842)（2.9k★，`Companion Apps & GUIs`） | **审核中** |
| **`taskade/awesome-vibe-coding`** | PR [#346](https://github.com/taskade/awesome-vibe-coding/pull/346)（155★，`Specialized CLI Tools`） | **审核中** |
| **`ClawHub`** | 需本机安装并 `clawhub login` | 登录后执行：`cd skills/t3-quota && clawhub skill publish` |
| **`heilcheng/awesome-agent-skills`** | 自动门禁：`>= 20 stars` 且建仓满 `14` 天 | 达标后提交单行 PR |
| **`awesome-opencode/awesome-opencode`** | 硬门禁：`>= 25 stars` 且建仓满 `30` 天，YAML 至 `data/projects/` | 达标后提交 YAML（勿改 README） |
| **`hesreallyhim/awesome-claude-code`** | 硬门禁：建仓满 `14` 天且持续活跃，或 `>= 100 stars` | 达标后按 Issue 模板推荐 |
| **`VoltAgent/claude-code-skills`** | 要求真实社区采用度（不收刚建新仓） | 积累一批真实用户/star 后提交 |

---

## 10. 外部论坛与开源网站一键发文入口

| 平台 | 直达发布 / 投递入口 | 对应文案章节 |
| :--- | :--- | :--- |
| **Linux.do（开发调优）** | <https://linux.do/c/develop/4> | 第 3 节 |
| **V2EX（分享创造）** | <https://www.v2ex.com/write?node=create> | 第 2 节 |
| **开源中国 OSChina（软件投递）** | <https://www.oschina.net/p/add> | 第 4 节 |
| **HelloGitHub 官网补充提交** | <https://hellogithub.com/> | Issue `#5663` 已提交，官网可同步补充 |
| **掘金 / 知乎** | <https://juejin.cn/editor/drafts/new> / <https://zhuanlan.zhihu.com/write> | 第 4 节 |
| **Hacker News（Show HN）** | <https://news.ycombinator.com/submit> | 第 7 节 |
| **Reddit（3 个板块）** | <https://www.reddit.com/r/ClaudeAI/submit> / <https://www.reddit.com/r/LocalLLaMA/submit> / <https://www.reddit.com/r/vibecoding/submit> | 第 6 节 |
| **DEV.to / DevHunt** | <https://dev.to/new> / <https://devhunt.org/> | 第 6 / 7 节英文素材 |
| **X / Twitter** | <https://x.com/compose/post> | 第 8 节（粘贴仓库地址自动出 `1280×640` 封面） |
