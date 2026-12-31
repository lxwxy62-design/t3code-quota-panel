# 发布文案（`v2.1.3`）

仓库：<https://github.com/lxwxy62-design/t3code-quota-panel>
最新版本：<https://github.com/lxwxy62-design/t3code-quota-panel/releases/latest>
T3X 签名注册表：`https://raw.githubusercontent.com/lxwxy62-design/t3code-quota-panel/main/registry/index.json`

## 一、GitHub 仓库简介

**名称**：`t3code-quota-panel`

**简介（About）**：

> T3 Code 跨平台企业级额度面板：一屏总览 Codex / Antigravity / DSH（原生常驻零掉线）与官方组织账单、LiteLLM 及多中转余额；默认细横条可切圆环、左展零遮挡菜单、智能探测/重试/模板导入导出、预算账本 2.0、全球本地时区与中英自适应、三端原生加密库、JSON Schema 与双语 Agent Skill。

**Topics**：

`t3code` `t3code-extension` `t3-code-extension` `t3x` `t3code-plugin` `quota` `usage-tracker` `codex` `antigravity` `opencode` `litellm` `openrouter` `deepseek` `anthropic` `agent-skill` `electron` `windows` `macos` `linux` `cross-platform`

**Website**：

`https://lxwxy62-design.github.io/t3code-quota-panel/docs/demo.html`

## 二、GitHub Release `v2.1.3` 文案

**标题**：

> v2.1.1 — 扁平零闪隐附属池、退避熔断与备份自愈、统一体检 doctor 及一键发版

**正文**：

```markdown
T3 额度面板 `v2.1.3` 正式发布：根治 `Antigravity` 展开区 `Claude / GPT` 空白丢绘与流式闪烁（`S1`），补齐后台退避熔断与 `.bak` 原子备份自愈（`S2`）、单源渲染隔离（`S3`）、对比度/细轨道/趋势图十字准星精修（`V1`–`V3`）、前后端一键体检 `doctor`（`T1`）及零依赖单命令发版器 `scripts/ship_release.py`（`T2`）。

![收起与展开卡片（浅色）](https://raw.githubusercontent.com/lxwxy62-design/t3code-quota-panel/main/screenshots/card-light.png)
![收起与展开卡片（深色）](https://raw.githubusercontent.com/lxwxy62-design/t3code-quota-panel/main/screenshots/card-dark.png)

### 核心亮点
- **四层零掉线常驻 DSH 与中转（`t3x-server` 原生直采）**：OpenCode Go、WorkBuddy 与全部中转直接内置进随 T3 在线的 `t3x-server`，即使不跑外部 Python 采集器也永不掉线；叠加前端 `mergeBuiltinGroups` 去重合并、采集器 `last_payload.json` 零 503 预热与缺失载体 30 分钟兜底。
- **官方组织账单 + 企业网关 + 主流中转全覆盖**：原生支持 `openai_org`、`anthropic_org`、`litellm`、`oneapi`/`newapi`/`onehub`/`donehub`/`workbuddy`、`newapi-user`、`openrouter`/`veloera`/`sub2api`、`deepseek`/`siliconflow`/`kimi`/`glm`/`qwen`/`minimax`、`custom` 与 **预算账本 2.0**（按月自动重置 + 实余校准）。
- **克制极简阅读与全球本地时区**：收起态默认 `3px` 细横条（一键切矢量圆环）；`⋯` 菜单贴卡左侧零遮挡展开，集成三行胶囊切换条（`剩余/已用` · `横条/圆环` · `自动/中/EN`）；全栈跟随宿主机本地时区与 T3 语言，首次未配置提供双按钮引导，多币种分组诚实分币种小计。
- **设置页 2.0 与三端原生凭据库**：一键 **`探测`** 自动识别协议/单位、单源 **`重试`** 清熔断探活、响应耗时（`ms`）、脱敏模板 **`导出` / `导入`** 与自定义请求头；凭据走 Windows DPAPI / macOS Keychain / Linux Secret Service（回退 `0600`）。
- **签名注册表、静态契约与双语 Skill**：`registry/index.json`（`apiVersion: 1`）由 `scripts/build_bundle.py` 自动生成并由 CI 强制校验 SHA-256；附 4 份 `schemas/*.json`、`types/contracts.d.ts`、`quota_cli.py`（`schemaVersion: 1`）与 `skills/t3-quota/SKILL.md`。

### 安装方式
- **T3X 社区扩展市场（推荐）**：在 **Settings → Extensions → Browse** 搜索 `t3code-quota-panel` / `T3 Quota Panel` 一键安装。
- **T3X 签名注册表市场（SHA-256 校验）**：添加市场地址 `https://raw.githubusercontent.com/lxwxy62-design/t3code-quota-panel/main/registry/index.json`。
- **Agent Skill（`skills.sh`）**：`npx skills add lxwxy62-design/t3code-quota-panel`
- **可选本地采集服务**：
  - Windows：`powershell -ExecutionPolicy Bypass -File scripts\setup-quota-source.ps1`（卸载加 `-Uninstall`）
  - macOS / Linux：`bash scripts/setup-quota-source.sh`（卸载加 `--uninstall`）

### 安全与验证
零遥测、回环监听、拦截重定向与非本机明文 HTTP；通过三端 CI（`ubuntu` / `windows` / `macos`）、Chromium Playwright UI E2E、JSON Schema 与 TypeScript 契约检查，Release 附件附带 GitHub 构建溯源签名（Build Provenance）。
```

## 三、T3 Code GitHub Discussions（Ideas）可选发帖草稿

发布地址：<https://github.com/pingdotgg/t3code/discussions/new?category=ideas>

```markdown
Sharing a community cross-platform quota panel for T3 Code: **T3 Quota Panel (`v2.1.3`)** — docks cleanly at the bottom of the right thread details card and ships both as a T3X extension (`apiVersion: 11`, flat zero-flicker aux rows, backoff circuit breaker, `.bak` recovery, `doctor` command/CLI, zero blocking `spawnSync` / `existsSync` in `t3x-server`) and a bilingual Agent Skill (`skills/t3-quota/SKILL.md`).

- Always-on zero-vanish DSH (`OpenCode Go` / `WorkBuddy`) and relay polling directly inside `t3x-server`
- Official org billing & enterprise gateways (`openai_org`, `anthropic_org`, `litellm`), New-API/One-API/Veloera/Sub2API, OpenRouter, DeepSeek, GLM, Kimi, Qwen, MiniMax, plus monthly calibrated Budget Ledgers
- Calm default slim `3px` summary bars (toggleable vector rings), side-left zero-overlap `⋯` menu, auto-follow T3 language & host local timezone, multi-currency honest subtotals
- Smart protocol **Detect**, per-relay **Retry**, sanitized template **Export / Import**, OS-native secret vaults (DPAPI / Keychain / Secret Service), and SHA-256 signed T3X registry (`registry/index.json`)

Repo: https://github.com/lxwxy62-design/t3code-quota-panel
Live Demo: https://lxwxy62-design.github.io/t3code-quota-panel/docs/demo.html
Registry URL: https://raw.githubusercontent.com/lxwxy62-design/t3code-quota-panel/main/registry/index.json
Latest Release: https://github.com/lxwxy62-design/t3code-quota-panel/releases/latest
```
