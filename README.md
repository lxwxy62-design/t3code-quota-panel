# T3 额度面板（T3 Quota Panel）

[![Release](https://img.shields.io/github/v/release/lxwxy62-design/t3code-quota-panel?style=flat-square&color=4e6dd8)](https://github.com/lxwxy62-design/t3code-quota-panel/releases/latest) [![CI](https://img.shields.io/github/actions/workflow/status/lxwxy62-design/t3code-quota-panel/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/lxwxy62-design/t3code-quota-panel/actions/workflows/ci.yml) [![Platforms](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-64748b?style=flat-square)](https://github.com/lxwxy62-design/t3code-quota-panel#平台兼容性) [![License](https://img.shields.io/badge/license-MIT-22c55e?style=flat-square)](LICENSE) [![Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-0ea5e9?style=flat-square)](https://lxwxy62-design.github.io/t3code-quota-panel/docs/demo.html)

简体中文 | [English](README.en.md) | [在线演示](https://lxwxy62-design.github.io/t3code-quota-panel/docs/demo.html)（[源码](docs/demo.html)） | [安全策略](SECURITY.md)

一个嵌在 [T3 Code](https://t3.codes) 会话详情卡最底部的企业级极简跨平台额度面板（**`v2.1.0`**）：**零截断自适应列宽与三向零遮挡菜单**、**DSH（OpenCode Go / WorkBuddy）与全部中转原生常驻在 `t3x-server` 后端，无需外部 Python 采集器也永不掉线（零 `spawnSync` / 零热路径同步阻塞 I/O）**；**可选低额度桌面提醒（默认关）**、**`Ctrl+K` 命令面板快捷指令**、**默认细横条摘要（可切圆环）**、**默认跟随 T3 Code 语言与本机时区**；**打通官方组织账单、主流中转与企业网关生态**（OpenAI / Anthropic Org、LiteLLM、New-API、Veloera、Sub2API、One-Hub 等），配**智能协议探测、一键清熔断重试、脱敏模板导入导出、预算账本按月重置与实余校准、三端原生加密凭据库、JSON Schema 与静态类型门禁、以及跨 Agent 双语 Skill**。

![收起与展开卡片（浅色）](screenshots/card-light.png)
![收起与展开卡片（深色）](screenshots/card-dark.png)

## 核心特性

- **克制极简视觉与阅读体验**：收起态默认 `3px` 细横条摘要（`⋯` 与设置页可切换 SVG 圆环及紧凑胶囊）；顶栏 `⋯ ^` 靠右保留，`⋯` 菜单向卡片**左侧零遮挡展开**并集成三行胶囊切换条（`剩余/已用` · `横条/圆环` · `自动/中/EN`）；`Antigravity` 附带箭头紧贴名称左侧，展开为无框发丝线脚注；无 `日均 / 约可用` 干扰文案，无永久选中竖条。
- **全球本地时区与引导空态**：全栈（UI、设置页、CLI、燃烧统计）统一采用宿主机本地时区，告别固定 UTC+8；首次未配置时提供轻柔骨架占位与双按钮引导卡片（`设置` / `刷新`）；余额分组 `≥ 2` 源时在标题栏右侧自动显示无汇率臆测的多币种小计（如 `2 源 · $24.5 / ¥68`），支持低余额优先与手动 `↑/↓` 排序。
- **中转与官方余额生态（设置页 2.0）**：内置 **`探测`**（自动识别协议/单位/除数）、**`重试`**（单源清熔断并实时探活）、响应耗时（`ms`）、**`导出` / `导入`**（强制剥离密钥与 `userId` 的脱敏模板 JSON）、自定义请求头（最多 4 行）与 **预算账本 2.0**（每月 `1-28` 日自动重置 + 实余校准）。
- **三端跨平台原生凭据库**：Windows 异步批量 **DPAPI**、macOS **Keychain**（`security`）、Linux **Secret Service**（`secret-tool`，无头环境自动回退 `0600` 权限文件）；详见 [SECURITY.md](SECURITY.md)。
- **工程契约与企业级 Agent Skill**：单源协议定义 [src/shared/protocol_specs.json](src/shared/protocol_specs.json) + 4 份 `schemas/*.json` 校验 + `types/contracts.d.ts` + 跨语言 24 例契约测试；[skills/t3-quota/SKILL.md](skills/t3-quota/SKILL.md) 提供渐进式双语 Skill，`quota_cli.py` 输出带 `schemaVersion: 1` 的版本化 JSON 并支持 `relay-probe` 与 `export-diagnostics`。

更多截图：[英文双模总览](screenshots/showcase-en.png) · [菜单（浅色）](screenshots/popover-light.png) · [菜单（深色）](screenshots/popover-dark.png) · [分析（浅色）](screenshots/analysis-light.png) · [分析（深色）](screenshots/analysis-dark.png)

## 协议与官方 API 支持矩阵

| 类别 | 协议 ID / 兼容别名 | 端点 | 说明 |
|---|---|---|---|
| **官方组织账单** | `openai_org` / `anthropic_org` | `/v1/organization/costs` · `/v1/organizations/cost_report` | 使用 Admin Key 读取当月实耗，可叠加 `budgetTotal` |
| **企业网关** | `litellm` | `/key/info` | 支持 `max_budget` / `spend` / `budget_reset_at` |
| **聚合中转站** | `oneapi` / `newapi` / `onehub` / `donehub` / `workbuddy` | `/api/usage/token/`（含 billing 回退） | 令牌级池余额、额度比例与不限额 |
| **账户级 New-API** | `newapi-user` | `/api/user/self` | 配合 `userId` + `New-Api-User` 头与 `quotaPerUnit` |
| **Credits 网关** | `openrouter` / `credits` / `veloera` / `sub2api` | `/api/v1/credits` · `/v1/credits` | OpenRouter 自动回退 `/api/v1/auth/key` |
| **国内模型官方** | `deepseek` / `siliconflow` / `kimi` / `glm` / `qwen` / `minimax` | 各家官方余额或 Coding Plan 接口 | 支持 Coding Plan 滚动窗口与余额自动区分 |
| **通用自定义 / 本地账本** | `custom` / `budget` | 自定义 `/path` 或 T3 `#/usage` | JSON 点路径解析 / 按月自动重置 + 实余校准 |

## 平台兼容性

| 平台 | 插件安装 | 加密凭据库 | 本地后台采集脚本 | CI 矩阵 |
|---|---|---|---|---|
| **Windows 10/11** | T3X（推荐） / `legacy/` | DPAPI（异步批量） | `scripts/setup-quota-source.ps1` | `windows-latest` |
| **macOS** | T3X | Keychain（`security`） | `scripts/setup-quota-source.sh`（LaunchAgent） | `macos-latest` |
| **Linux** | T3X | Secret Service / `0600` | `scripts/setup-quota-source.sh`（`systemd --user`） | `ubuntu-latest` + Chromium E2E |

## 快速安装（插件市场 & Skill）

1. **T3X 社区扩展市场（推荐 · 自动索引）**：在 [T3 Code Extensions](https://github.com/ZiHao256/t3code-extensions) 中打开 **Settings → Extensions → Browse**，搜索 `t3code-quota-panel` / `T3 Quota Panel` 一键安装（本仓库已标记 `t3code-extension` 与 `t3-code-extension`）。
2. **T3X 签名注册表市场（SHA-256 逐文件校验）**：在 **Settings → Extensions → Browse** 添加市场地址：
   `https://raw.githubusercontent.com/lxwxy62-design/t3code-quota-panel/main/registry/index.json`
3. **Agent Skill（`skills.sh` / `npx skills`）**：
   `npx skills add lxwxy62-design/t3code-quota-panel`
4. 面板固定在右侧会话详情卡最底部；在 **Settings → Extensions → T3 额度面板** 管理来源、探测协议、导入导出模板或开启低余额优先排序。
5. **可选：安装本地汇总采集服务**（仅监听 `127.0.0.1:48673` 随机路由）：
   - **Windows**：`powershell -ExecutionPolicy Bypass -File scripts\setup-quota-source.ps1`（卸载加 `-Uninstall`）
   - **macOS / Linux**：`bash scripts/setup-quota-source.sh`（卸载加 `--uninstall`）
   - 将输出地址填入 **Settings → Usage limit sources → Add an HTTP quota source**（标签填 `DSH · OpenCode Go`）。

## 开发者、CLI 与验证

| 目录 / 工具 | 说明 |
|---|---|
| `src/shared/` · `schemas/` · `types/` | 单源协议规范、JSON Schema 与 TS 静态类型契约 |
| `src/ui/`（11 文件）· `src/collector/`（8 文件）· `src/t3x/`（9 文件） | 零依赖模块化源码，由 `scripts/build_bundle.py` 确定性合包 |
| `quota_cli.py` | `now` / `relays` / `relay-probe` / `today` / `24h` / `7d` / `doctor --strict` / `export-diagnostics` |
| `skills/t3-quota/` | 双语企业级 Agent Skill（含 `references/` 渐进参考文档） |

本地门禁校验：
- `python -B -X utf8 scripts/build_bundle.py --check`
- `python -B -X utf8 scripts/validate_schemas.py`
- `python -B -X utf8 -m unittest -v test_service.py`
- `node --test tests/test_t3x_server.mjs`
- `python -B -X utf8 tests/test_t3x_ui.py`
- `python -B -X utf8 legacy/test.py`（Windows 16 组布局门禁）

## 协议与隐私

无遥测、无埋点，严格拦截重定向与非本机明文 HTTP；详见 [SECURITY.md](SECURITY.md)。社区独立开源项目，协议：[MIT](LICENSE)。
