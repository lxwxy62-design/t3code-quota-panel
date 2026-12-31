# Changelog

## 2.3.6 - 2027-01-01

将 `剩余 / 已用` 常驻微标收进 `⋯` 菜单，恢复极简纯净顶栏：默认态仅显示 **`额度`**（`Quota`），仅在点击百分比切换口径或手动刷新时短暂闪现 `1.5s` 轻提示后自动隐藏。

- **顶栏彻底收净**：`.mode-pill` 常态隐藏，切换读数口径仍可在 `⋯` 菜单内选择或直接点击百分比；点击百分比或刷新时短暂弹出 `已切为已用` / `已切为剩余` / `刷新中…` / `已刷新`，随后自动收起。
- **单版本干净清理**：清理全部本地旧 Git tag，云端与本机仅保留 `v2.3.6` 最新版。

## 2.3.5 - 2027-01-01

界面进一步去噪：移除面板内全部状态小圆点（`aux-alert-dot`、`health-dot`、`stale-dot`）与时间/余额下的虚线下划线，仅保留克制的顶栏 `剩余 / 已用` 口径微标、切换轻提示与悬停说明。

- **彻底移除全部小圆点**：删除 `Antigravity ⌄` 旁的 `aux-alert-dot`、顶栏 `health-dot` 与分组标题 `stale-dot`（过期/异常与附带池状态改为安静写入 `title` 悬停提示）。
- **移除虚线下划线**：删除时间与余额主数值下的 `underline dotted` 装饰，恢复纯净排版；保留 `剩余 / 已用` 徽标、切换轻提示、刷新反馈与趋势页标题切换。
- **E2E 门禁守护**：Playwright UI E2E 改为断言全卡 `.health-dot, .stale-dot, .aux-alert-dot` 数量恒为 `0`。

## 2.3.4 - 2027-01-01

交互清晰度全面打磨（`X1 + X2 + X3 + X4 + X5`）：保留点击百分比快速切换「剩余 / 已用」的手感，同时让当前口径、切换结果、刷新反馈、趋势页标题、附带池告急状态与悬停副文本全部一目了然。

- **顶栏模式徽标与切换轻提示（`X1`）**：顶栏 `额度` 右侧新增可点击微标签 `剩余` / `已用`（`Left` / `Used`）；点击任意百分比或该标签切换时闪现 `1.5s` 轻提示 **`已切为已用`** / **`已切为剩余`**（`Switched to Used` / `Switched to Left`），且悬停百分比同时显示双口径（如 `当前：剩余 43%（已用 57%）· 点击切换为「已用 %」`）。
- **手动刷新即时反馈（`X2`）**：复用顶栏同一个轻提示位，手动刷新时依次显示 `刷新中…` → `已刷新`（`1.4s` 后自动恢复口径徽标），零多余占位。
- **趋势分析页标题清晰切换（`X3`）**：进入趋势分析时顶栏标题明确显示 `← 趋势分析`（`← Trends`），点击返回明细后恢复 `额度` / `Quota`。
- **附带池折叠态告急提示点（`X4`）**：`Antigravity` 折叠状态下若 `Claude / GPT` 附带池告急或偏紧（`>= 90%` / `>= 70%`），紧贴 `⌄` 渲染极淡状态点并在 tooltip 提示。
- **悬停副文本弱暗示（`X5`）**：支持悬停切换倒计时 / 今日消耗的时间与余额项增加极轻的虚线下划线，避免用户疑惑数字为何随悬停变化。

## 2.3.3 - 2027-01-01

对外推广前黄金打磨（`P1 + U1 + U2 + U3`）：`npx skills add` 脱离主仓开箱即用、新增 12 秒实操演示动图、在线 Demo 补低额告警与托盘预览、Release 新增 `< 180 KB` 轻量 T3X 运行包，并上线自动化版本号同步与文档一致性 CI 校验。

- **独立可运行 Skill CLI（`U1`）**：`scripts/build_bundle.py` 自动将 `all_quota_source.py` 与注入版本号的 `quota_cli.py` 确定性同步至 `skills/t3-quota/scripts/`（`legacy.install` 变为可选依赖）；用户执行 `npx skills add lxwxy62-design/t3code-quota-panel` 无需克隆主仓库即可直接运行 `now` / `relays` / `relay-probe` / `doctor` / `export-diagnostics`，并补齐隔离环境单测。
- **12 秒实操动图（`U2`）**：新增 `scripts/generate_demo_gif.py`，由 Playwright 自动录制浅色收起细条、展开明细、左侧零遮挡菜单、圆环切换、深色英文与低额告警托盘 6 场景动图 `screenshots/demo-walkthrough.gif`（`< 1.2 MB`），嵌入双语 README 首屏。
- **演示页告警预览与双发版包（`U3`）**：[docs/demo.html](docs/demo.html) 新增「告急预览 / Alert」按钮展示低额红条、托盘环形余量与 Webhook 提示；`scripts/build_release.py` 同时生成完整源码包与 `< 180 KB` 轻量 T3X 运行包（`t3code-quota-panel-plugin-v*.zip`），并双双写入 `SHA256SUMS.txt` 与 Release 供应链签名。
- **版本防漂移门禁（`P1`）**：新增 `scripts/bump_version.py` 一键同步全仓版本号与生成产物；`scripts/validate_schemas.py` 新增 `_validate_doc_versions()` 拦截 `SKILL.md` / `README.md` / `README.en.md` / `docs/demo.html` 版本滞后；同步修正 README 模块计数、`tsc --checkJs` 与拆分后的 UI 测试命令。

## 2.3.2 - 2026-12-31

全方位稳定性加固：消除打包产物最后一处同步 `readFileSync`、修复已删中转站缓存残留、强化并发原子写与 DPAPI 解密去重、增加采集器瞬态 `t3_rc:1` 重试与异常保活缓存，并防护前端超时悬空异常与高亮定时器竞态。

- **零同步 I/O 彻底收口**：`scripts/build_bundle.py` 在构建 `t3x-server.mjs` 时剥离 `probes.mjs` 仅用于未打包直引的 `node:fs` / `readFileSync` 回退，`t3x-server.mjs` 实测零 `spawnSync` / `execSync` / `readFileSync` / `writeFileSync`。
- **并发写与解密去重（`secrets.mjs`）**：`atomicWritePrivateJson` 增加同路径串行队列、防碰撞临时文件名与 Windows `EPERM`/`EBUSY`/`EACCES` 退避重试；`dpapiUnprotectAsync` 增加在途去重与缓存容量上限（256）。
- **已删中转即时剔除（`native_dsh.mjs`）**：`createNativePoller` 每次刷新比对现存配置集合，立即剔除已删除中转站的内存缓存、熔断记录与 `t3x_live_cache.json` 条目，同时在瞬态网络故障下保留在役中转的 TTL 缓存。
- **采集器容错增强（`fetch_native.py` / `service.py`）**：`_fetch_t3_limits` 遇瞬态非零退出或空输出自动退避重试一次（`1.2s`）；`_write_status` 对 `failures.log` 替换加 3 次重试且吞掉 `OSError`；`_refresh_loop` 未预期异常时保留现有有效 HTTP 缓存不再置空。
- **前端健壮性与性能（`host.js`）**：`callServerSafe` 预挂 `.catch(() => {})` 杜绝超时后的 `UnhandledPromiseRejection`；`onFocusPanel` 统一管理定时器并在卸载时还原样式；`quotaDataFromHost` 与 `noticesSig` 补齐 `useMemo`。

## 2.3.1 - 2026-12-31

在全部描述、清单、文档、`SKILL.md`（`skills.sh`）、演示页与社区帖子中完整补齐 **20+ 多 Agent 工具、`OpenCode Go` / Coding Plan 订阅套餐、本机配置一键扫描及 26 种官方/中转协议支持矩阵**。

- **多 Agent 与订阅支持矩阵**：[README.md](README.md)、[README.en.md](README.en.md) 与 [skills/t3-quota/SKILL.md](skills/t3-quota/SKILL.md) 新增完整支持表（主力深度接入：`Codex` / `Antigravity` / `Claude Code` / `DSH` / `GitHub Copilot`；全生态识别与专属图标：`OpenCode` / `Cursor` / `Grok` / `Gemini CLI` / `Kiro` / `Muse Code` / `CodeBuddy` / `Qoder` / `Cline` / `Amp` / `Auggie` / `Goose` / `Devin` / `Junie` / `Pi`；订阅：`OpenCode Go`、`GLM/MiniMax Coding Plan`）。
- **市场与检索描述刷新**：同步更新 `plugin.json`、`registry/index.json`、`.claude-plugin/marketplace.json`、`docs/demo.html`、`docs/COMMUNITY_POSTS.md` 与 GitHub About。

## 2.3.0 - 2026-12-31

补齐全链路 GitHub 链接与演示导流页、新增 `1280×640` 社交分享封面图与 Issue 模板，并上线可选系统托盘常驻摘要（`host.tray`）与跨平台加密 Webhook 告警推送（`G1 + G2 + G4`）。

- **全链路 GitHub 链接与导流（`G1`）**：[docs/demo.html](docs/demo.html) 增加 Open Graph / Twitter 预览元标签与 GitHub / Releases / `skills.sh` / 一键复制市场链接与安装命令栏；[skills/t3-quota/SKILL.md](skills/t3-quota/SKILL.md) 与 [registry/index.json](registry/index.json) 补齐仓库链接；设置页新增「项目与文档」直达入口。
- **开源门面升级（`G2`）**：新增 Playwright 生成的 `1280×640` 双模封面图 `screenshots/social-preview.png`、`.github/ISSUE_TEMPLATE/`（Bug 报告 + 协议适配申请 + 快捷引导）并开启仓库 GitHub Discussions。
- **系统托盘摘要与加密 Webhook 告警（`G4`）**：新增 `src/t3x/web/tray.js`（默认关闭，`host.tray` 动态环形余量图标 + 下拉查看/刷新/打开用量页与设置）；新增 `src/t3x/server/webhook.mjs`（Webhook URL 经 DPAPI / Keychain / Secret Service / `0600` 加密存储，自动适配飞书、企微、Discord、Slack 与通用 JSON，拦截不安全非 HTTPS 地址）。

## 2.2.1 - 2026-12-31

精简产品中英双语描述、补齐 T3X `repositoryId` 校验字段、新增 `.claude-plugin/marketplace.json` 市场索引清单，并同步分发至 `skills.sh`、GitHub 社区市场与精选列表。

- **用户视角双语描述升级**：精简 `plugin.json`、`registry/index.json`、GitHub About 与双语 README 简介，直接突出跨平台侧边栏多源额度与余额总览价值。
- **扩展市场与 Skill 索引增强**：`plugin.json` 补齐 `repositoryId: 1516310950`；新增 `.claude-plugin/marketplace.json` 并纳入发布包与 `scripts/validate_schemas.py` 版本一致性校验，兼容 Claude Code 插件市场、SkillsMP 与 LobeHub 发现机制。
- **社区发布文案刷新**：[docs/COMMUNITY_POSTS.md](docs/COMMUNITY_POSTS.md) 同步更新至 `v2.2.1`，新增 V2EX、Linux.do 与 ClawHub 一键复制发布稿。

## 2.2.0 - 2026-12-31

完成 `A1 + A2 + A3 + A4` 架构精修：单源版本注入与动态发版说明、全仓零依赖 `tsc --checkJs` 静态类型门禁、三大核心模块拆解、本地 Git 仓直连发版，并根治 macOS `ENOTEMPTY` 测试竞态。

- **单源版本注入与动态发版说明（`A1`）**：`VERSION` 作为唯一版本真相源，由 `scripts/build_bundle.py` 自动注入 `JADE_PANEL_VERSION` 与 `JADE_SERVER_VERSION`，`quota_cli.py`、`scripts/validate_schemas.py` 与全部测试动态读取 `VERSION`；`scripts/ship_release.py` 自动解析 `CHANGELOG.md` 最新版本段落作为 GitHub Release 标题与正文；`native_dsh.mjs` `stop()` 返回在途 promise 并在写盘前二次校验 `stopped`，`tests/test_t3x_server.mjs` 统一 `await dispose()` 与带重试 `rmDirSafe()`，彻底消除 macOS `ENOTEMPTY` 竞态。
- **全仓零依赖静态类型门禁（`A2`）**：新增 `types/node-builtins.d.ts` 并补齐 `types/contracts.d.ts` 契约声明，`jsconfig.json` 开启 `"checkJs": true` 覆盖 `src/t3x/server/*.mjs`、`src/ui/*.js`（排除历史适配文件 `stock_adapter.js`）与 `src/t3x/web/*.js`，修复全部类型收窄问题，实现 `tsc --noEmit -p jsconfig.json` 零报错。
- **模块化拆解（`A3`）**：零行为变化拆解三份 650+ 行核心文件——`src/ui/renderer.js` 拆出 `balance.js` 与 `renderer_bar.js`；`src/t3x/web/settings.js` 拆出 `settings_helpers.js` 与 `settings_form.js`；`src/t3x/web/host.js` 拆出 `alerts.js` 与 `commands.js` 并收敛为 `initT3xQuotaHost()` 函数入口。
- **本地 Git 仓直连（`A4`）**：`t3code-quota-panel` 本地目录直连 `origin/main`（`.gitignore` 忽略 `dist/`、`.tmp/`、`*.bak`）；`scripts/ship_release.py --publish` 优先使用本地 `.git` 直接提交/打标/推送，并在非 Git 目录下保留临时克隆回退。

## 2.1.3 - 2026-12-31

将 `WorkBuddy` 占位机器人图标替换为腾讯官方彩色矢量 logo（`#0ec8a9 → #01c886` 渐变圆角底 + 暖黄底晕 + 官方剪影与双目），并同步调整浅/深色品牌主色变量。

## 2.1.2 - 2026-12-31

彻底根治 Windows 微软雅黑等高 CJK 字形在 `line-height: 1` 下的纵向削顶/削底问题并补齐纵向 E2E 硬门禁，新增 `Claude / GPT` 周额归零联动语义提示、前后端版本差轻量重载角标、子树竖线中轴对齐与 CLI `--watch` 实时看板（`F1 + F2 + F3 + F4 + F5`）。

- **根治中文字形纵向削切 + 纵向 E2E 硬门禁（`F1`）**：将 `.label` / `.stamp` / `.stamp-main` / `.stamp::after` 的 `line-height` 提升至 `1.45`（数字/标题/胶囊按钮提升至 `1.25–1.35`）并预留呼吸内边距，`未消耗`、`周二 23:18`、`每周`、`5 小时` 零削笔画；Playwright E2E 新增 `scrollHeight <= clientHeight` 纵向防裁切断言。
- **周额归零联动提示（`F2`）**：当 `Claude / GPT` 周额已用尽（剩余 `0%`）且 `5 小时` 未触发计时（`100% 未消耗`）时，保持真实数值不变，柔和降灰该 `5 小时` 进度条并在悬停提示说明恢复时间。
- **前后端版本差轻量角标（`F3`）**：`history` / `refresh` 返回 `serverVersion`，`⋯` 菜单底部自动比对 `panelVersion`，后台已热更而窗口未重载时轻量提示 `新版可用 · 重载生效`。
- **子树竖线精准对齐（`F4`）**：`DSH` / `余额` 子树左竖线由 `4.5px` 调整至 `6.5px`，与 `14px` 载体图标中轴对齐。
- **CLI 实时看板（`F5`）**：`quota_cli.py now|relays --watch [--interval 30]` 支持紧凑只读终端刷新看板与中英输出。

## 2.1.1 - 2026-12-31

彻底根治 `Antigravity` 展开区 `Claude / GPT` 空白丢绘与流式闪烁，补齐后台退避熔断、原子 `.bak` 备份自愈、单源渲染隔离、趋势图刻度/十字准星、统一体检 `doctor` 及单命令发版器（`S1 + S2 + S3 + V1 + V2 + V3 + T1 + T2`）。

- **扁平附属池 + 渲染签名防抖（`S1`）**：移除 `.sub-aux-body` 三层嵌套 `subgrid` 与声明式 `animation: jadeIn`，将 `Claude / GPT` 附属行直接扁平进 `section.group`，展开动画改为仅点击时执行一次的轻柔透明度过渡（绝不归零）；修复 `host.js` 缺省空数组抖动并在 `renderer.js` 增加 `computeDetailsSig()` 跳过无变化重建，彻底消除流式输出闪隐。
- **后台退避熔断 + 并发限流 + `.bak` 自愈 + 息屏降频（`S2`）**：`native_dsh.mjs` 增加按源指数退避熔断（`60s–15m` 含抖动）与最大 `4` 路并发探测，`refresh` / 渠道增删改查强制绕过冷却；Node 与 Python 原子写盘支持 `.bak` 备份并在主文件损坏时自动回退；`useSharedHistory` 隐藏页签暂停 60s 轮询、切回即时补刷。
- **单源渲染隔离与 RPC 超时护栏（`S3`）**：`renderer.js` 为每个载体与摘要磁贴提供独立 `try/catch` 隔离与异常占位行，对 `NaN` 数值安全兜底；`host.js` 引入 `callServerSafe()`（`8s` 超时）保护全部后台 RPC。
- **对比度、细轨道与趋势图精修（`V1`–`V3`）**：提升附属池与「未消耗」文字对比度（`≥ 4.6:1`）；为窄宽 `224px–242px` 保底轨道最小长度并补充微高光收边；趋势图增加非形变 `100%/0%`（或余额上下界）角标与双向十字准星读数高亮。
- **一键体检 `doctor`（`T1`）与单命令发版器（`T2`）**：新增后台 `doctor` RPC、`Ctrl+K` 第 5 条命令（自动校验前后端版本是否一致、数据完整性与源连通并复制脱敏报告）并升级 `quota_cli.py doctor`；新增零依赖 `scripts/ship_release.py`（支持 `--dry-run` / `--sync-mirror` / `--hot-reload` / `--publish`）并接入三端 CI。

## 2.1.0 - 2026-12-31

彻底根治窄宽列挤压/遮挡与弹窗三向定位，新增可选低额度一次性桌面提醒与 `Ctrl+K` 命令面板快捷指令（`O1 + O3 + O4`）。

- **零截断自适应列宽 + 三向零遮挡弹窗（`O1`）**：`.groups` 升级为 `minmax(..., max-content)` 自适应列宽，移除 `.line` 负边距避免 `subgrid` 吃边，锁定 `.val` `min-width: max-content` 确保 `100%` / `53.8%` 在任何缩放与宽度下永不裁切；`⋯` 弹窗升级为「左展 → 右展 → 卡外上/下方」三向定位并增加 `rAF` 高度二次校准。
- **可选低额度一次性桌面提醒（`O3`）**：新增 `system` 权限与设置页「低额度桌面提醒」开关（默认关闭）；主力池剩余 `≤ 10%` 或余额低于红线时，每重置周期/每日最多提醒一次并持久化去重记录。
- **`Ctrl+K` 命令面板快捷操作（`O4`）**：注册 4 条原生命令（刷新额度 / 切换剩余与已用 / 切换横条与圆环 / 复制脱敏诊断 JSON），偏好与 `⋯` 菜单实时双向同步；卸载时自动注销。

## 2.0.4 - 2026-12-31

清零 `t3x-server` 最后一处热路径同步磁盘检测、修复 GitHub Pages 在线演示路径并补齐商业级 README 徽章。

- **彻底清零热路径同步 I/O**：`src/t3x/server/self_heal.mjs` 将 `fs.existsSync` 改为异步 `fsp.access`，回归单测同步禁止打包产物 `t3x-server.mjs` 出现 `spawnSync` / `execSync` / `execFileSync` / `existsSync`。
- **修复 GitHub Pages 在线演示路径**：仓库 Pages 源切换至 `main` 根目录 `/`，确保 `docs/demo.html` 正确加载 `../quota.js`（`200 OK` 零白屏）并更新网页标题与官网链接。
- **README 门面徽章**：中英文 `README` 顶部补齐 Release / CI / Platforms / MIT License / Live Demo 徽章，签名注册表 `registry/index.json` 同步升至 `v2.0.4`。

## 2.0.3 - 2026-12-30

彻底消除 `t3x-server` 主进程线程中的同步阻塞子进程调用，并补齐回归单测。

- **彻底移除全部 `spawnSync`**：删除 `src/t3x/server/secrets.mjs` 中的同步 `dpapiProtect` / `dpapiUnprotect`，统一只保留异步批量 `dpapiProtectBatchAsync` 与异步 `dpapiUnprotectAsync`。
- **异步缓存 `vaultBackendInfo()`**：将 macOS `security` / Linux `secret-tool` 探测改为异步 `spawn`（`1500ms` 超时保护）并缓存结果与在途 Promise；新增纯读缓存 `cachedVaultBackend()` 供 `buildHealthSummary()` 同步调用，`relaysList` / `loadHealth` / `loadHistory` / `exportDiagnostics` 均提前并行 `await vaultBackendInfo()`。
- **零同步阻塞回归门禁**：`tests/test_t3x_server.mjs` 新增断言校验打包后的 `t3x-server.mjs` 中零 `spawnSync` / `execSync` / `execFileSync`，并同步更新 `exportDiagnostics` 版本号与签名注册表 `registry/index.json`（`v2.0.3`）。

## 2.0.2 - 2026-12-30

全市场发布与签名注册表升级版，并同步纳入 `native_dsh.mjs` 冷启动 `hydrated` 保底。

- **T3X 签名注册表市场（`registry/index.json` · `apiVersion: 1`）**：由 `scripts/build_bundle.py` 自动生成并校验 `plugin.json`、`quota.js`、`t3x-web.js`、`t3x-server.mjs` 的 UTF-8 LF SHA-256，支持直接添加为 T3X 第三方校验市场源；`scripts/validate_schemas.py` 与 CI 强守零漂移。
- **最新版双语市场简介**：更新 `plugin.json`（中英均 `≤ 300` 字）及 GitHub About/Topics，补齐 `t3code-extension`、`t3-code-extension` 与 `agent-skill` 索引标签，刷新 `README.md` / `README.en.md` / `docs/COMMUNITY_POSTS.md`。
- **正式 Release 同步冷启动防掉线修复**：正式发行包同步包含 `t3x-server` 的 `await poller.hydrated` 冷启动预热修复与精简双平台 Release 流水线（`ci.yml` 保留全三端矩阵）。

## 2.0.1 - 2026-12-30

彻底解决重启采集器或外部服务瞬断时 DSH 卡片消失的问题（四层零掉线常驻架构）。

- **第 1 层 · `t3x-server` 原生常驻直采（`native_dsh.mjs`）**：将 OpenCode Go 与 `~/.dsh/profiles/*/cordis.patch.yml`、`relays.json` 中转轮询直接内置进随 T3 永远在线的 `t3x-server` 后端，60s 静默更新并原子缓存到 `t3x_live_cache.json`（`0600`），**即使完全没有外部 Python 采集器，DSH 与 WorkBuddy 也与 Codex / Antigravity 一样永久常驻**。
- **第 2 层 · 前端智能去重合并（`mergeBuiltinGroups`）**：`host.js` / `identity.js` 自动把 `history.builtinGroups` 与宿主 `useLimits().groups` 合并去重（宿主正常时不重复；宿主一旦丢失 DSH 立即无缝顶上），并将 `HISTORY_POLL_MS` 缩短至 `60s`。
- **第 3 层 · 采集器启动零 503 预热**：`src/collector/service.py` 每次成功采样原子写入 `last_payload.json`，启动时立即预加载（30 分钟有效），重启第 0 毫秒即返回 HTTP 200。
- **第 4 层 · 前端缺失载体 30 分钟兜底**：`src/ui/state.js::restoreRows` 在部分载体瞬断缺失时从缓存补回核心载体（保留 `fresh === []` 空态引导与测试语义）。

## 2.0.0 - 2026-12-30

商业企业级插件与双语 Skill 大版本（`E1 + E2 + E3 + E4`）。

- **官方账单、企业网关与中转生态（`E1`）**：单源协议规范新增 `litellm`（`/key/info`）、`openai_org`（`/v1/organization/costs`）、`anthropic_org`（`/v1/organizations/cost_report`）及 `veloera` / `sub2api` / `onehub` / `donehub` 别名（24 例跨语言契约样本）；设置页 2.0 新增 **`探测`** 自动识别协议、**`重试`** 清熔断探活、响应耗时（`ms`）、脱敏模板 **`导出` / `导入`**、自定义请求头与 **预算账本 2.0**（每月 `1-28` 日自动重置 + 实余校准）；接入三端原生凭据库（Windows DPAPI / macOS Keychain / Linux Secret Service 回退 `0600`）。
- **视觉阅读、首次引导与全球本地时区（`E2`）**：全栈（UI / 设置页 / 采集器 / 服务端 / CLI）移除固定 UTC+8，统一使用宿主机本地时区；首次未配置提供骨架占位与 `设置 / 刷新` 双按钮引导卡；余额分组 `≥ 2` 源显示多币种小计（零臆测汇率），支持 `lowBalanceFirst` 与 `↑/↓` 排序、余额行全息悬停提示、更清晰趋势重置虚线、余额曲线货币单位与预算摘要；优化 `.aux-toggle-btn` 与暗色 `--muted` WCAG 对比度。
- **企业架构、Schema、类型契约与三端 CI（`E3`）**：拆分 `fetch_relays.py` + `fetch_native.py`、`store.mjs` + `index.mjs`、`advice.js` + `trends.js`；新增 `schemas/*.json` + `scripts/validate_schemas.py` 与 `types/contracts.d.ts` + `jsconfig.json`；CI 升级 `@v7` 三端矩阵（`ubuntu-latest` / `windows-latest` / `macos-latest`），Release 新增 `actions/attest-build-provenance@v4` 构建溯源签名。
- **商业化门面与双语 Agent Skill（`E4`）**：`quota_cli.py` 输出版本化 `schemaVersion: 1`，新增 `relay-probe` 与脱敏 `export-diagnostics`；重写双语渐进式 `skills/t3-quota/SKILL.md` 及 `references/`；新增 `SECURITY.md`、零安装交互演示 `docs/demo.html`，并全面刷新 `README.md` / `README.en.md` 协议与三端矩阵。

## 1.4.0 - 2026-12-30

全维度打磨与架构重构版（`U1 + A1 + A2 + P1 + T1`）。

- **弹窗左侧零遮挡与视觉精修（`U1`）**：顶栏 `⋯` 与 `^` 保留右侧；`⋯` 弹窗改为贴卡左侧展开（零遮挡、窄屏自动回退右对齐下方），顶部收为三行紧凑切换胶囊（`剩余/已用` · `横条/圆环` · `自动/中/EN`），下方仅保留 3 个纯动作，去除冗余 `.pop-dot` 小圆点；`Antigravity` 附带池小箭头 `⌄` 左移紧贴名称右侧（`4px` 间距、极淡弱化）；彻底移除永久选中竖条与框线（趋势建议跳转仅做一次性柔和闪烁）。
- **前后端全面模块化与单轨偏好（`A1`）**：将 1,313 行 `src/ui/panel.js` 拆分为 `i18n.js` / `state.js` / `popover.js` / `renderer.js` / `panel.js`（偏好在 T3X 下单轨走 `host.storage`，消除双写漂移）；将 947 行 `src/collector/service.py` 拆分为 `fetchers.py` / `http_server.py` / `service.py`。
- **协议单源与跨语言契约测试（`A2`）**：新增 `src/shared/protocol_specs.json` 统一协议别名、域名规则、错误码优先级与端点清单（由 `scripts/build_bundle.py` 同时注入 Python 与 Node）；新增 `tests/fixtures/protocol_cases.json` 跨语言契约用例，两端共用同一份样本防漂移。
- **异步批量 DPAPI 与单中转熔断退避（`P1`）**：`secrets.mjs` 升级异步批量 PowerShell DPAPI（单次处理全部待加密键）并新增 `mtime` 与密文解密缓存；采集器为每个中转维护独立熔断退避（`401/403` 退避 600s、`429` 退避 300s，手动刷新可穿透），`status.json` 仅写入脱敏 `relayErrors` 并在设置页显示状态胶囊。
- **测试拆分与旧脚本归档（`T1`）**：将 1,905 行 `tests/test_t3x_ui.py` 拆分为 `tests/ui/{harness,test_card_and_popover,test_balances_and_settings,screenshots}.py`；将原版直改脚本 `install.py` / `after_exit.py` / `test.py` 归档至 `legacy/`，根目录保持清爽。

## 1.3.0 - 2026-12-30

全量双语自适应、铁壁防复发、预算账本、安全升级与 `t3x` 全模块化（`L1 + G1 + B1 + C1 + S1 + Q1`）。

- **全量英语版：默认跟随 T3 Code 语言 + 一键秒切（`L1`）**：`langPref` 默认 `"auto"`（实时监听 `<html lang>` 与 `host.t` 跟随 T3 语言热切）；`⋯` 菜单与设置页提供一键手动覆写/恢复跟随；清零全部英文漏网文案（`t3x-server` 中英双语回执与报错、`normalize.js` 全部 tooltip、`en-US` 重置日期、`trends.js` `m/d` 时长、`quota_cli.py --lang en`）。
- **防复发自愈盾牌（`G1`）**：`self_heal.mjs` 在启动发现过期或回环断联时自动通过系统原生任务（Windows `schtasks` / macOS `launchctl` / Linux `systemd --user`）脱离 T3 进程树拉起采集器（5 分钟防抖）；通用 `_is_inactive_quota_snapshot` 拦死零配额/未订阅误报红色 `0%`；探针错误码严格锁定 `401 > 403 > 429 > 404`；CI 永久封禁 `.bal-meta` / `buildAvgText` / `约可用` / `Avg -`。
- **官方按量 API 预算账本（`B1`）**：新增 `budget` 本地账本模板，直接联动 T3 原生 `useUsage()` 统计的真实花费（`预算 > 0` 显示 `额度 $37.6/$50` 与进度，`预算 = 0` 显示纯花费 `已花 $12.4` / `Spent $12.4` 绝不显示假 `100%`）。
- **国产 Coding Plan 周期套餐（`C1`）**：补齐智谱 GLM（`/api/monitor/usage/quota/limit`）、Kimi 与通义 Qwen 滚动周期窗口与余额回退解析。
- **Windows DPAPI 加密与 `t3x` 全模块化（`S1`）**：Windows 本地 `secrets.json` 自动经系统当前用户 DPAPI 加密封装（走 stdin/stdout 绝不进命令行参数，兼容旧文件；macOS/Linux 继续 `0600`）；将 `t3x-server.mjs` 与 `t3x-web.js` 拆分为 `src/t3x/server/`（5 模块）与 `src/t3x/web/`（3 模块），由 `scripts/build_bundle.py --check` 统一零依赖合包。
- **设置页表单精修与全 E2E（`Q1`）**：升级设置页「中转与官方余额」字段标签、协议徽章、绿/红状态胶囊与主保存按钮，新增真实 Chromium 表单全流程交互 E2E 与 `screenshots/settings-showcase.png`。

## 1.2.0 - 2026-12-30

全套精修与中转/余额管理升级版（组合 1：`S0 + V1–V5 + R1 + R2 + R4 + A1 + A3`）。

- **默认恢复迷你横条，保留圆环一键秒切（`S0`）**：收起态默认改回紧凑迷你横条（`summaryStyle` 默认 `"bar"`），`⋯` 菜单与设置页「摘要圆环视图」随时切换至矢量进度圆环。
- **彻底移除「日均 / 约可用」预测文案**：删除余额行下方的 `.bal-meta` 红色子行、tooltip 预测与趋势注脚中的日均估算，保持单行余额清爽干净（当日有真实消耗时仅悬停轻显 `今日 -XX`）。
- **五项视觉与交互精修（`V1–V5`）**：4 源收起态自动切 `2×2` 网格；展开态分组间增加内缩 `8px` 极细分割线与 Antigravity / DSH 健康态柔和微渐变（Hover 提亮）；圆环模式扩至 `26×26px`、线宽压细至 `2px` 并加暗色微光；趋势图 `50%` 虚线 + 末点圆点 + 点击顶部建议卡直接跳回明细并高亮目标分组；`⋯` 菜单勾选框柔和深炭并附品牌微点。
- **余额与百分比彻底分治（`R1`）**：新增独立 `余额 / Balances` 载体分组与 `fx` 图标；余额项在收起态直显短金额/积分/不限额（不再显示假 `100%`），按自定义或默认阈值（`$` 5/1、`¥` 20/5、积分 500/100）变黄/变红；支持 `unlimited_quota` 识别为「不限额」。
- **中转站全协议与设置页可视化管理（`R2 + R4`）**：新增 New-API / One-API 账户级 `/api/user/self`、OpenRouter `/api/v1/auth/key` 回退、`/v1/dashboard/billing` 兼容回退及安全受限的 `custom` 自定义 JSON 路径解析；设置页新增「中转与官方余额」分区，支持预设模板添加/编辑/删除、一键测试连通与只读扫描本机已配来源（明文密钥仅写入 `0600` 本地 `secrets.json`，绝不落入 `relays.json` 或日志）。
- **GitHub Copilot 只读探测（`A1 + A3`）**：通过 `gh auth token` 或 `GITHUB_COPILOT_TOKEN` 只读探测月度 Premium Requests（设置页可关，无订阅静默跳过）；补齐 `fx` 图标映射。

## 1.1.1 - 2026-12-30

收起态矢量进度圆环回归与「圆环 / 横条」双视图自由切换（D1 + L1 + E1）。

- **品牌矢量圆环摘要（默认开启）**：收起态使用纯 SVG 双圆弧圆头进度环（`24×24px` 环内嵌 `12px` 品牌图标 + 百分比 + 名称，零锯齿、跟随载体哑光品牌色与 `70%/90%` 预警态及柔和呼吸光晕），自动随剩余 / 已用切换弧长，支持减少动效。
- **「圆环 / 横条」一键自由切换**：`⋯` 菜单新增 `摘要圆环 / 摘要横条` 切换项（点击即时生效且不关菜单），同步在 **Settings → Extensions → T3 额度面板** 提供「摘要圆环视图」开关，可与「紧凑收起模式」正交组合出 4 种干净形态；展开态保持极简，不重复占高。
- **极窄宽度零溢出保底**：`@container (max-width: 242px)` 自动将圆环微缩至 `20×20px`，`210px` 宽三列含 `100%` 零截断。

## 1.1.0 - 2026-12-30

全维度工程化、跨平台与体验升级版。

- **源码模块化与零依赖确定性合包**：将前端拆分至 `src/ui/`（`stock_adapter.js`、`normalize.js`、`icons.js`、`styles.css`、`trends.js`、`panel.js`），将后台采集器拆分至 `src/collector/`（`storage.py`、`protocols.py`、`naming.py`、`service.py`），新增纯 Python 标准库 `scripts/build_bundle.py` 与 `--check` 防漂移门禁。
- **云端 Playwright CI 门禁**：`ci.yml` 与 `release.yml` 新增 `ui-e2e`（`ubuntu-latest` + Chromium + `fonts-noto-cjk`）、合包防漂移、逐模块语法校验与 `shellcheck` 检查。
- **性能与无障碍打磨**：`t3x-web.js` 的 `MutationObserver` 增加 `mayAffectCards()` 短路过滤，流式聊天高频变动下零无效卡片扫描；趋势图 SVG 支持 `Tab` 聚焦 + `ArrowLeft / ArrowRight / Home / End / Escape` 键盘逐点滑读与 `aria-live="polite"`；手动刷新成功后给予 `2.2s` 短暂 `已同步 / Synced` 反馈；极窄容器（`≤224px`）列宽微调。
- **稳定性与安全再加固**：`failures.log` 原子轮转（≥200 行裁剪保留最新 100 行）；启动时自动隔离并重建损坏的 `samples.json` / `relay_balances.json`；POSIX 端自动对 `route` 与 `relays.json` 设置 `0600` 权限；`quota_cli.py doctor --strict` 支持非健康退出码；`normalize.js` 防御畸形输入并新增模糊测试。
- **跨平台闭环与开源文档翻新**：新增 `scripts/setup-quota-source.sh`（macOS `LaunchAgent` + Linux `systemd --user` + `--uninstall`），Windows `setup-quota-source.ps1` 补齐 `-Uninstall`；新增 `relays.json.example`、`docs/BRIDGE_API.md`、`CONTRIBUTING.md`、`.github/ISSUE_TEMPLATE/` 与英文双模展示图 `screenshots/showcase-en.png`；更新 `README.md` / `README.en.md` / `docs/COMMUNITY_POSTS.md`。

## 1.0.1 - 2026-12-30

稳定性与细节精修补丁（F1 + F2 + F3 + F4）。

- **修复悬空橙点与重复提醒（F1）**：移除 `.stale-dot` 的 `margin-left: auto`，紧贴分组名右侧 `6px`（绝不再被右侧 `⌄` 箭头挤到半空）；窗口刚过重置点不再画重复分组小圆点，仅在整组真正断联/回退缓存或超 1 小时无读数时提示。
- **重置缓冲期与可点击「待刷新」（F2）**：过重置点 `≤ 5 分钟` 显示柔和 `重置中`（`Resetting`）且不误亮顶栏橙点，并在过点 `15s–30m` 内静默防抖触发一次自动刷新；超过 `5 分钟` 显示可点击 `待刷新`（`Due`）按钮，点一下即可手动刷新（悬浮提示可通过 `⋯ → 打开用量页` 同步原生额度）。
- **修正「更新于 HH:MM」为真实采集/变更时间（F3）**：菜单底部优先读取后台真实采样时间 `health.statusAt`，无后台服务时仅在额度窗口实际变化或手动刷新时更新 `lastSyncAt`，不再每分钟空跳。
- **刷新失败可点重试与稳定性清理（F4）**：刷新报错条升级为可点击重试按钮；`t3x-web.js` 增加并发刷新去重（`refreshInFlight`）；清理 `quota.js` 无用变量/死 CSS（`alertedKeys`、`okTimer`、`resetCheck`、`jadeSpin`、`.stamp.burn`）与非 Popover 回退模式下 `pointerdown` 监听泄漏，补齐 60s 定时器中的 `syncHead()` 与 `scheduleRolloverRefresh()`。

## 1.0.0 - 2026-12-30

正式封版（General Availability）。

- **趋势分析页终极精修（T1 + T2 + T3）**：
  - 移除折线上常驻小圆点，改为纯平滑细线；鼠标滑读时才亮出带柔光描边的跟踪圆点与虚线。
  - 右上 `剩余 / 已用` 由纯文本升级为可点击轻按钮，可在趋势页内就地切换视角（本地活动兜底态自动禁用）。
  - 趋势图高度由 `54px` 收紧至 `40px` 并微缩卡片内边距，右侧栏一屏可览；`DSH · WorkBuddy` 曲线颜色同步为 DSH 钴蓝（`--line-dsh`）。
- **暗底圆角自定义勾选框（P1）**：`⋯` 菜单复选框改用 `appearance: none` 极简圆角绘制（深底柔暗描边 + 银白细对勾、浅底温润深炭），彻底告别暗色模式下刺眼的实心浅灰方块。
- **v1.0.0 稳定架构收口**：以 Agent 为载体三列单排、两键顶栏（`⋯ + ⌃`）+ 原生 Popover、无框发丝线 `Claude / GPT` 附带池、按载体统一哑光 `3.5px` 精密条、悬停倒计时（零速率杂字，积分仅当日有消耗时轻显 `今日 -XX`）、`1px` 精准子树引导线、全卡 `subgrid` `0px` 对齐零截断、原子采集与 30 分钟瞬断兜底及全双语 i18n。

## 0.8.7 - 2026-12-30

- **悬停右侧改为实用倒计时（H1）**：去掉全部 `速率宽裕 / 速率均衡 / 速率偏快 / 暂未消耗 / 今日无消耗` 文案；悬停进度行时右侧绝对时刻（如 `周二 18:32`、`01/06`）就地淡切为精准倒计时（如 `剩 2h15m`、`剩 6天10h`），`≤30m` 直接显示倒计时不再重复切换；积分行当日无消耗时悬停完全静止，仅在今日实际扣减（`>0`）时轻显 `今日 -XX`。
- **彻底清理速率杂项（K1）**：移除气泡提示中的 `· 速率均衡 · 按当前速率可撑到重置` 等冗余提示，并移除设置页多余的「显示消耗速率与预警」开关。
- **精简菜单与设置冗余（K2）**：移除 `Antigravity` 下多余的 `Gemini` 子勾选项（仅保留 `Claude / GPT 附带`；主池不受历史缓存误藏影响），同步移除设置页重复的 `Gemini` 开关行。

## 0.8.6 - 2026-12-30

- **修复积分行零消耗悬停无反馈 Bug**：当 `WorkBuddy` 等积分池当日实耗与日均消耗均为 `0` 时，悬停右侧就地淡切改为显示 `今日无消耗`（英文 `No burn today`），避免实机悬停空白（关闭速率开关时不挂载）。
- **清理冗余 CSS 变量与历史升级残留**：移除 `:host` / `:host([night])` 中未引用的 `--usage-fg` 与 `--mode-on` 死令牌；一次性热更脚本升级完成后支持自清理，避免备份目录堆积过期 `.py` / `.log`。

## 0.8.5 - 2026-12-30

- **按 Agent 载体统一配色（D1 + A1）**：`DSH` 顶栏及旗下所有子渠道进度条（`OpenCode Go` 及后续新接订阅/中转）统一为克制钴蓝（浅 `#4e6dd8` / 深 `#7892ec`），保留各渠道官方图标；`Antigravity` 采用翡翠青绿（浅 `#3b8c74` / 深 `#56b395`），与 `Codex` 暖石墨/柔银形成清晰三分色（黄/红仍 100% 留给预警）。
- **积分池同款悬停淡切（P1）**：`WorkBuddy` 等单行积分余额保持零假进度条的清爽常态，悬停该行时右侧余额以 `130ms` 就地淡切为 `今日-<耗额> · 约<N>天`（无今日消耗时退回日均；关闭速率开关时不挂载；`<7 天` 柔和琥珀提示）。
- **引导线与菜单时间戳精修（M1 + M2）**：`DSH` 左侧树形引导线收细为 `1px` 并精准收束上下起止（`top: 9px; bottom: 10px`），消除毛边；主卡保持零页脚，仅在 `⋯` 菜单底部增加一行弱灰 `更新于 HH:MM`（同时移除「立即刷新」行内重复时间）。

## 0.8.4 - 2026-12-30

- **统一低饱和品牌纯色条（C2）**：移除 `Antigravity` 蓝绿双色渐变及各家混杂高光渐变，浅深双模统一为同明度、低饱和的哑光品牌纯色（`Codex` 石墨灰 / `Antigravity` 沉稳青绿 / `DSH` 钴灰蓝 / `OpenCode Go` 钢青蓝 / `WorkBuddy` 雾海蓝），预警态同步改用克制哑光琥珀 / 绯红，趋势折线色一并对齐。
- **平直 `3.5px` 精密条 + 去满额发虚（S1）**：主进度条压薄至 `3.5px`，移除轨道内阴影、填充顶缘高光及 `.fill.full-idle` 降透明规则（`100%` 满额与 `95%` 实度一致，不再反直觉发淡）；附带池展开态仍保持 `2.5px` 淡灰细条退居二线。
- **悬停右侧时间就地切速率 / 耗尽（S2）**：悬停或键盘聚焦任一主池进度行时，右侧北京时间重置戳以 `130ms` 淡入淡出就地切换为消耗速率或预计耗尽时间（零新增行、零 `textContent` 污染、偏快自动柔和琥珀提醒，关闭速率开关时不挂载）。
- **对齐与代码卫生收尾**：修正 `.bar-head` 左右内边距实现 `额度` / 品牌图标左缘及 `^` / `⌄` 右缘全宽度 `0px` 对齐；清理 `quota.js` 不可达死代码并锁定 `.group-head` 单行省略；`quota_cli.py` 双池提示阈值 `65 → 80` 与前端一致；同步更新 `test.py` 与镜像文档。

## 0.8.3 - 2026-12-30

- **去框去噪 · 附带池真正退居二线**：
  - `Claude / GPT` 展开后去掉底色圆角框与左右下边框，仅以顶部 `1px` 极淡发丝线隔开；标题降至 `10px` 弱灰、图标缩至 `10.5px`、进度条收细为 `2.5px` 且数值全走 `--muted`；展开态 `^` 不再常驻灰底方块。
- **内部细节精修**：
  - `DSH` 下方 `WorkBuddy` 积分行与上方 `每月` 行留出 `6px` 呼吸间距；空闲 `100%` 满条透明度由 `0.56` 提至 `0.78` 更清晰匀称；收起态胶囊迷你条收细至 `36×3px`。
  - `⋯` 菜单勾选框改用克制的深炭灰 / 银灰 `--accent-check`，不再亮蓝抢戏。
  - 「趋势分析」页卡片去掉投影改为扁平极细边；各曲线右上角默认显示当前值（悬停切时间点，移开恢复当前值），底部仅保留 `最低 / 峰值`，消除重复的 `· 当前 XX%`；双池切换提示仅在主池 `≥80%` 时才出现。

## 0.8.2 - 2026-12-30

- **附带池纯箭头默认收起 + 克制内嵌子卡**：
  - 将 `Antigravity` 附带池（`Claude / GPT`）改为默认启用且默认收起于标题栏右侧**纯箭头 `⌄`**（零「附带 6%」文字、不占行，悬停可看详情）。
  - 点击箭头展开为清爽的微底色圆角内嵌子卡（带品牌图标、零冲突竖线、`0px` `subgrid` 对齐、`3px` 细条与柔和中性色数值，不再飙红飙黄）；切新存储键 `showAuxEnabled` / `t3.jadeQuota.showAux.v3`（默认 `true`），可在 `⋯ → 显示项目` 或设置页关闭。
- **视觉细节打磨**：
  - `:host` 与 `:host([night])` 补齐 `color-scheme: light / dark`，修复深色模式下原生勾选框与滚动条刺眼问题。
  - 修复「趋势分析」页 `24 小时 | 7 天` 分段按钮因 `.ranges` 内边距偏歪的问题。
  - 「趋势分析」页中转余额摘要补齐千分位逗号（如 `5,740 → 5,551`），与主卡 `5,553 积分` 口径一致。

## 0.8.1 - 2026-12-30

- **彻底清理干扰项与截断细节**：
  - 移除 `Antigravity` 标题栏右侧的 `附带 X% ⌄` 内联按钮，附带池（`Claude / GPT`）切换至新键 `showAuxPool` / `t3.jadeQuota.showAux.v2` **默认彻底隐藏**（旧缓存不会重新弹出），仅在用户于 `⋯ → 显示项目` 或设置页主动勾选时在主池下方以 `3px` 细条展示；且默认隐藏不触发 `全选` 按钮。
  - 删除卡片底部 `部分来源瞬断，暂用上次读数：...` 灰框 `.notice-box`；顶栏橙色 `.health-dot.warn` 仅在真实手动刷新报错或**当前可见行**缺失/偏旧时亮起，不再因后台 CLI 瞬断误亮。
  - 扩宽 `.groups` 列宽为 `58px minmax(0,1fr) 36px 68px`（窄容器 `@container <= 242px` 为 `52px minmax(0,1fr) 34px 64px`）并去除冲突的 `.line .label` 折行规则，彻底解决 `周二 18:...`、`周一 08:...` 截断；微调 `.sub-tree` / `.bal-row` 左偏距对齐。
  - 同步更新 `t3x-web.js` 设置页文案，去掉与 `showAuxPool` 重复的 `Claude / GPT` 子行开关。

## 0.8.0 - 2026-12-30

- **极简两键顶栏与原生锚定弹出菜单**：顶栏收敛为 `⋯ + ⌃`，分析/剩余切换/刷新/用量页/两级模型与中转勾选收纳至原生 Popover；全卡 `subgrid` 轨道对齐，去除冗余 `官方 / 订阅 / 中转` 文字。

## 0.7.0 - 2026-12-30

- **彻底做减法（方案 1：展开态高度直降 ~40%）**：
  - **展开态单行顶栏合一**：去掉重复的 3 个大圆环、独立 `.tools` 工具栏与底部 `<footer>` 页脚，全部控件收进顶部 1 行（左：`● 额度`，右：`分析  剩余  ↻  柱状用量图标  ⌃`）；更新时间戳悬停在 `↻` 上查看，收起态保持 1 排 3 格极简摘要。
  - **附带池零占行内联**：移除独立的 `Claude / GPT` 附带行（以及虚线、橙图标、黄点与边缘碰撞），收进 `Antigravity 官方` 右侧空白处，仅显示极淡纯文字 `附带 6% ⌄`（点击才展开 `3px` 弱化明细，`showAux` 开关可隐藏）。
  - **全卡去框减线**：`订阅` / `中转` 去掉描边小胶囊框，与 `官方` 统一为无框浅灰副标；移除组间横线 `.group-sep` 与 `DSH` 内部分隔线 `.sub-sep`，改用干净留白分层。

## 0.6.1 - 2026-12-30

- **视觉精修 V1–V5**：
  - 分组选中态去掉受圆角裁切的弯钩，改为内嵌极细描边 + 独立悬浮 `2.5px` 圆头竖标（`::before`）。
  - 展开态顶部进度环改用矢量 SVG 圆头描边环（`stroke-linecap="round"`），彻底消除低 DPI `conic-gradient` 锯齿。
  - `Claude / GPT` 附带行移除悬浮 `└` 弯钩，改用低调虚线顶部页脚分隔；展开后附带条压细为 `3px` 弱化亮度（`0.78`），视觉主次分明。
  - 收紧主组与子树标签列宽至 `38px`（`38px` 数值列），消除标签与进度条之间的松散留白并保持三组百分比与时间列笔直对齐。
  - 「分析」页：曲线仅在真周期重置（下降 `>15%`）或断档 `≥6h` 时断开并绘虚线重置刻线，告别小幅波动断成三截；全部额度与余额曲线支持悬停十字滑读（`pointermove` 实时更新样本徽标，移开恢复样本数）；优化建议文案去除重复百分比并严格跟随 `剩余 / 已用` 口径。
- **修复 `quota_cli.py` 附带池口径**：`_antigravity_pool_stats()` 仅在 Gemini 主池偏高而 Claude / GPT 附带池空闲时给出切换提示（绝不再把 Gemini 误称作「附带池」），`report()` 推荐打分同步只认主池峰值；同步更新 `update.py` 版本号至 `0.6.1` 与双语 README。

## 0.6.0 - 2026-12-30

- **修复附带池（`Claude / GPT`）反客为主连环 Bug**：
  - `jadePrimaryItems()` 与 `jadeRows()` 将主池（Gemini）与附带池彻底隔离：附带池低余量绝不再劫持 Antigravity 顶部圆环、红色脉冲、顶部紧急横幅、过期红点、`rememberRows`/`restoreRows` 缓存与调度建议；修正双池建议把 Gemini 误称作「附带池」的问题。
  - `t3x-web.js` `buildCarrierPulse()` 同步按窗口 ID（`3p-*` / `agy_3p_*`）与标签双重过滤附带池；`t3x-server.mjs` 新增 `isAuxiliaryWindow()`，历史曲线 `loadHistory()` 仅统计主池峰值，避免 7 天走势被附带池拉歪。
- **附带行与整卡视觉精修**：
  - 移除粗糙纯文本 `└` 字符，改用圆角 CSS 引导肘线（`.aux-branch`）；标签统一为 `Claude / GPT [附带]`（剩余 `<15%` 仅点亮低调琥珀微点，绝不飙红）。
  - 统一 `订阅` / `中转` / `附带` 为同一套低饱和中性微胶囊，全部紧贴渠道名右侧；去掉刺眼蓝描边与右端孤立对齐。
  - 倒计时 `≥1 天` 自动省去分钟（如 `距重置 6天 10小时`），避免单字「分」折行；顶部紧急提示升级为左侧细红线淡红底紧凑条。
  - 柔化顶栏选中态与圆环脉冲晕边（防止在 `30px` 高度内裁切）；分组选中改为左侧 `2px` 细强调竖线与极淡底色；统一主组 / 子树 / 附带展开区百分比与时间列宽，进度条右缘与数值笔直对齐；柔和收束 Antigravity 蓝绿渐变与 `t3code-prism v0.8.0` 和谐共处。
- **新增「显示附带额度池」开关**：设置页与内置设置面板均提供独立 `showAux` 开关（默认开启，可一键隐藏附带行）。

## 0.5.1 - 2026-12-30

- **可选只读脱敏跨插件事件桥（UI 与 `quota.js` 零改动）**：
  - `t3x-web.js` 新增只读 `buildCarrierPulse(providers)`，通过 `CustomEvent("t3x:carrier-pulse")` 与 `window.__t3xCarrierPulse` 仅广播脱敏后的载体余量百分比与推荐备选载体（严禁包含 URL、密钥或余额数值）。
  - 监听可选 `t3x:focus-carrier-panel` 事件，平滑定位并短暂高亮右侧详情卡底部的额度面板 `[data-t3x-quota-slot="details"]`。

## 0.5.0 - 2026-12-29

- **方案 A 整卡视觉精修（高度瘦身约 35%）**：
  - **`Antigravity` 附带池轻态收拢**：移除多余 `Gemini` 子标题，`5 小时 / 每周` 直接归属 `Antigravity 官方`；`Claude / GPT` 收为 1 行极轻可折叠附带条（未消耗显示 `100% 未消耗`，有消耗才自动亮起摘要，点击可展开明细），不再用两条满格砖红粗条抢戏。
  - **`DSH` 左侧树形引导轨 + 单行积分池余额**：新增 `1.5px` 极淡左侧引导轨、右对齐轻描边 `订阅 / 中转` 标签、`WorkBuddy` 单节点自动简化冗余「本地站点」并**移除假 100% 满格进度条**合成清爽单行（如 `WorkBuddy 中转  5,553 积分`）。
  - **进度条精致化与防假告警**：条高由 `5.5px` 收细至 `4px`，未消耗满格条轻降透明度把视线让给活跃消耗项；修复 `每周` 还剩 `90%` 却误报 `偏快 · 约30.8h耗尽` 的线性外推 Bug（中长周期 ≥50% 已用、短周期 ≥45% 已用才触发）。
  - **轻环与在线微点**：展开态顶部圆环略收细并增加呼吸留白；底部时间戳旁增加 `5px` 淡绿/淡橙采集健康点（悬停看在线/瞬断状态）。
- **全中英双语（i18n）+ 趋势同步剩余 + 超 4 中转自动折叠**：
  - 通过 `host.t` 全面贯通中英文（按钮、周期、标签、提示、倒计时、分析与设置项自动切换，英文模式下零中文残留）。
  - 「分析」页折线图跟随主卡片 `剩余 / 已用` 模式（默认看剩余曲线）。
  - 单载体中转数 `> 4` 时默认显示前 4 项，底部提供 `其余 N 个渠道 ⌄` 折叠按钮。
  - `设置 → 扩展 → T3 额度面板` 新增只读「本地采集状态」行。
- **跨平台采集 + 新协议 + CLI / Skill 同步 + 自动化 CI**：
  - `all_quota_source.py` 与 `install.py` 移除顶层 Windows `LOCALAPPDATA` 强依赖，Linux/macOS CI 可直接导入运行；新增 OpenAI Legacy Billing（`/dashboard/billing/credit_grants`）、智谱 GLM、MiniMax Coding Plan 协议解析与脱敏 `_relay_host_summary`。
  - `quota_cli.py`：`now` 接入全部中转余额与 Antigravity 双池感知建议（与 UI 同口径）；`doctor` 修复 T3X 下 `frontend` 与 `compatibility` 矛盾统一返回 `"t3x"`；新增 `quota_cli.py relays` 多中转命名与协议体检命令。
  - 重写并同步 `skills/t3-quota/SKILL.md` 至 v0.5.0；修复 `test.py`，新增永久随仓 `tests/test_t3x_server.mjs`（`node --test`）与 `tests/test_t3x_ui.py`（Playwright E2E + `--screenshots`）；新增 `.github/workflows/ci.yml` 并在 `release.yml` 接入全量单测与禁用词门禁。
  - README 拆分「方式 A：T3X 跨平台不锁哈希」与「方式 B：原版 Windows 锁哈希」，补齐 `relays.json` 配置模板与协议速查表；发行包改打 `tests/` 不再携带宣传草稿。

## 0.4.0 - 2026-12-29

- **以 Agent 为载体与顶层图标（`官方` / `订阅` / `中转` 标签体系）**：
  - 顶栏仅保留真实接入的 Agent（本机 `Codex | Antigravity | DSH` 恰好 **3 列单排**齐平），不再把 `WorkBuddy` 等渠道拆成假 Agent 卡片。
  - 直连订阅统一标注 `官方`（如 `Codex  官方 · Pro 200`、`Antigravity  官方`、`Claude  官方`）。
  - `DSH` 使用 DeepSeek 鲸鱼载体图标，展开后按渠道对齐官方图标与来源标签：`OpenCode Go`（`订阅`，OpenCode 官方方块图标）、`WorkBuddy`（`中转`，WorkBuddy 官方橙球天线机器人图标）、其他外部中转（默认 `中转`，支持 `kind: "subscription"` 标 `订阅`）。
- **默认显示「剩余」比例**：首次打开默认展示剩余额度（`remaining` 为主，可一键切回「已用」，预警色仍按已用比例计算；`0%` 已用显示为满格 `100%` 剩余与品牌色）。
- **多中转四级自适应命名与防撞去重**：
  - 自定义 `label` / `displayName` 原样保留（不再被品牌嗅探覆盖或吞掉后缀，如 `"星火 DeepSeek 中转"`、`"OpenRouter 备用"`）；通用 ID（如 `relay-1`、`oneapi`）自动从域名提取可读名称（如 `Foxcode`、`Duck Api`、`本地:7865`）；重名自动追加域名或序号消歧。
  - 超长中转名自动单行省略并保留完整悬停提示，标签永不挤压截断；未知中转按名称哈希分配 6 色低饱和区分色；纯余额多渠道顶栏显示 `N 源`。
- **打通 Antigravity 的 Claude / GPT 双池与全 Agent 窗口对齐**：
  - 修复 `all_quota_source.py` 过滤 `pct > 0` 与前端 `hideZero` 误藏问题：Antigravity 展开后自动拆为 **`Gemini`** 与 **`Claude / GPT`** 两个带官方图标的子池（各显 `5 小时` / `每周`，0% 未触发计时显示 `未消耗`，切剩余显示 `100%`）。
  - 完整对齐 Claude Code 分模型周限（`Sonnet 周`、`Opus 周`、`Haiku 周`、`月度额度`）、Codex `individual` 过滤、Cursor `总额/自动/第三方`、Muse `5 小时/每周` 及原生 OpenCode 与 DSH OpenCode Go 交叉去重。
  - 「分析」建议升级为双池感知：当 Gemini 池偏高而 Claude / GPT 池空闲时自动提示直接切换；走势页统一升级为 `DSH · OpenCode Go` 与 `DSH · <渠道名> 余额走势`（匹配真实渠道图标与区分色）。
- **全链路稳定性封装**：
  - `all_quota_source.py`：原子临时文件 + Windows 3 次重试写盘、`_safe_read_json` 抗损坏、自动寻址 T3X / 原版 CLI、超时 18s + 重试 1 次、同时合并 DSH `desktop` + `acp` 配置并支持可选 `carrier` 字段、并发采集各中转、瞬断 30 分钟每源兜底并在 `status.json` 透明记录 `staleFallback`。
  - `t3x-server.mjs`：扩展全原生驱动映射、内存 last-good 防闪空、新增零凭据只读 `health` RPC。
  - 前端 `t3x-web.js` / `quota.js`：异常隔离 `try/catch` 防崩溃、展开态 `notices` / 采集健康微提示（收起态零噪音）。
  - `quota_cli.py`：兼容 T3X CLI 自动探测与中转余额摘要。

## 0.3.3 - 2026-12-29

- 顶部摘要栏统一采用最多 3 列并列排布（`Math.min(3, visible.length)`）：4 个来源时由 2×2 改为 **3+1 并列**（第 1 行 3 张并列、第 2 行左对齐），与 3 源保持同一紧凑节奏。
- 展开/收起按钮升级为 T3 原生风格**顶部独立标题栏**（左侧 `额度`、右上角固定 `⌄ / ⌃`），下方摘要卡片吃满 100% 宽度，彻底解决多排时右侧竖向箭头过高、位置晃动与空列失衡问题；收起与展开时右上角按钮像素位置完全不变。

## 0.3.2 - 2026-12-29

- **修复镜像重复与冲突**：
  - `t3x-web.js` 新增窗口签名（`windowSignature`）与 HTTP 镜像去重：当 `all_quota_source.py` 为兼容旧版线程下拉框输出多份 `driver: null` 镜像（如 `ag-dsh-go` / `cx-dsh-go` / `dsh-go`、`ag-codex` / `dsh-codex`）时，自动合并为单张卡片，避免出现 3 个重复的 `OpenCode`（4 源稳定显示 4 张卡，同时保留真实多账号与不同数值的中转源）。
  - 统一扩展设置中的 `DSH OpenCode` 与 `DSH WorkBuddy` 独立拆分为两条显隐开关，关闭其中一个不会再连带隐藏另一个。
- **工具栏极致精简（仅 2 个按钮）**：
  - 将「趋势」与「建议」合并为单个 2 字 **`分析`** 按钮：展开后上半区展示防浪费调度建议，下半区紧跟 24 小时 / 7 天消耗曲线与积分池余额走势（或 T3 本地活动兜底）；右侧保留单颗 `已用` / `剩余` 切换按钮。
- **克制质感精修（不做皮肤插件）**：
  - 为卡片、分析面板与选中态增加细腻内高光描边与低饱和微渐变进度条，优化收起态数字字重与留白；修复圆形进度环 `conic-gradient` 在渐变变量下回退的问题（独立纯色 `--tone-warn-solid` / `--tone-hot-solid` 与 `ringInk`）。
  - 扩展设置新增 **`紧凑收起模式`** 开关（默认关闭）：开启后收起态折叠为单行极简图标 + 数值胶囊条，进一步节省右侧空间。
  - 重构顶部栏为双轨容器（`.bar-items` + `.chev-btn`），收起/展开箭头在单行、2×2 多行、紧凑胶囊与展开态均自动撑满全高并垂直居中，极窄宽度自动切为底部通栏按钮；同步修复 `.advice.warn/.hot` 边框 `color-mix` 使用渐变变量的兼容问题。
- 移除已合并的 `trends-*.png` / `advice-*.png`，刷新为 4 张 2× 截图（`card-light/dark.png`、`analysis-light/dark.png`）。

## 0.3.1 - 2026-12-29

- **右侧彻底瘦身去冗余**：
  - 移除卡片内「上下文」进度条、`chat.overlay` 监听及 `showContext` 开关（上下文计划后续参考独立轻浮层实现）。
  - 移除重复的 `[花费]` 标签页，以及 T3X 下重复注册的右侧面板 `+`「额度」标签页和独立「额度面板」整页。
  - 工具栏精简为单排 3 控件：左侧 `[趋势]` `[建议]` + 右侧单个 2 字切换按钮（`已用` ↔ `剩余`）。
  - 移除进度条上的竖线刻度（`.pace-tick`），还原干净圆角细条；保留悬停速率提示、增速偏快时的 `偏快 · 约Xh耗尽` 文字提示及 WorkBuddy 真实日均可用天数。
  - 移除 T3X 卡片底部重复的 `⚙` 小齿轮设置按钮，将「显示消耗速率与预警」「折叠 0% 项」及各来源横幅显隐开关全部统一收进 **T3 设置 → 扩展 → T3 额度面板**；底部 `明细` 改为 2 字 `用量` 直跳 T3 原生 `#/usage` 页面。
- 延续三条铁律与核心数据能力：永久锁定右侧会话详情卡最底部、零左侧栏挂载、滚动窗口统一「5 小时」、4 源 2×2 均分、预计耗尽与日均可用天数、后台 7 天曲线与 WorkBuddy 余额走势、防浪费建议、多账号徽标及 10 秒节流真刷新。
- 清理不再使用的 `screenshots/cost-light.png` / `cost-dark.png`，刷新其余 6 张浅/深色截图。

## 0.3.0 - 2026-12-29

- 新增只读后台桥接 `t3x-server.mjs`（`permissions: ["ui", "agent", "server"]`）：打通本地 `~/.t3/dsh-go-quota/samples.json` 与 `relay_balances.json` 的 7 天连续样本（自动降采样至 ≤140 点）、真实积分池日均消耗统计，以及受 10 秒节流保护的真刷新回调（绝不打印或返回本机 `route` 与凭据）。
- `all_quota_source.py` 新增 `?fresh=1` 节流即时刷新支持（10 秒冷却、线程锁防并发竞态，继续严格校验 `Host` 并拒绝 `Origin` / `Sec-Fetch-Site`）。
- 新增 **消耗速率标尺与预计耗尽预测**：额度进度条内置时间基准刻度线（优先使用 T3 原生 `timeLeftPercent` / `pace`），按近 15–120 分钟斜率估算预计耗尽时间；积分池显示真实日均消耗与预计可用天数（未下降或跨度不足 1 天绝不编造）。
- **「趋势」** 页优先展示后台 7 天连续曲线，并新增 WorkBuddy 等积分池余额走势卡；无后台数据时继续平滑回退至浏览器采样与 T3 本地活动曲线。
- **「建议」** 页升级为「临近重置防浪费」优先策略（距重置 ≤60 分钟且剩余 ≥25% 优先建议消耗），并对增速偏快渠道加权规避。
- 抽屉顶部新增可选 **当前会话上下文进度条**（通过 `chat.overlay` 只读采集主会话上下文，仅收在右侧底部卡片内，绝不修改输入框或左侧栏）；扩展设置新增「显示当前会话上下文」与「显示消耗速率与预警」开关。
- 顶栏 4 个来源时自动切为 **2×2 均分网格**；修复同品牌多账号吞项（同时保持 DSH Codex / Antigravity 镜像严格去重不重复），多账号窗口展示 `N 账号` 徽标与悬浮明细。
- 延续三条铁律：永久锁定右侧会话详情卡最底部、零左侧栏挂载、滚动窗口统一「5 小时」。

## 0.2.9 - 2026-12-29

- 修复积分池余额归零（`余额 0` 且 `usedPercent === 100`）时未被识别为积分池导致显示异常的问题，耗尽时自动高亮红色并显示「已用尽」。
- 修复「趋势」页回退展示 T3 本地活动曲线时右上角提示文字仍为「仅面板打开时采样」的问题，改为「T3 本地活动」，并同步更新 `trends-light.png` / `trends-dark.png`。
- 修正中英文 README 安装方式 A 说明（右侧会话详情卡最底部永久锁定 + 右侧面板标签页 + 独立页，不再提及侧栏）。

## 0.2.8 - 2026-12-29

- `all_quota_source.py` 扩展多协议中转余额解析：新增 OpenRouter（`/api/v1/credits`）、RikkaHub/Veloera/Sub2API（`/v1/credits`、`/api/v1/credits`）、DeepSeek 官方（`/user/balance`）、SiliconFlow（`/v1/user/info`）、Moonshot/Kimi（`/v1/users/me/balance`）；支持可选 `~/.t3/dsh-go-quota/relays.json`（仅接受 `apiKeyEnv` 环境变量引用，忽略明文密钥）。
- 新增真实积分池今日消耗追踪（独立写入 `relay_balances.json`，不改动 `samples.json` 结构）：仅当北京自然日内实际下降大于 0 时显示 `今日-<耗额>`，绝不编造预测天数或消耗。
- T3X 面板接入原生 `host.agent.useUsage("24h" | "7d")`，新增抽屉 **「花费」** 标签页（总费用 USD、总 Token、缓存节省/会话数、按 Agent 排行条），并在 **「趋势」** 额度样本不足 2 个时自动展示 T3 本地活动曲线兜底。
- 新增临近重置高亮（距重置 ≤30 分钟显示 `剩 X 分` 与强调色）；窄宽容器优化 `[已用|剩余]` + `[趋势][花费][建议]` 单行排布。
- 品牌图标与动态识别扩展至 28 个：新增 DeepSeek、GLM、MiniMax、Kimi、Qwen、CodeBuddy、Qoder、Gemini CLI、Cline、Amp、Auggie、Goose、Devin、Junie、OpenRouter、SiliconFlow（独立 DeepSeek 与 DSH 区分）。
- 同步更新中英文 README 与深浅双模实拍截图，补充 `test_service.py` 多协议解析与实耗单测。

## 0.2.7 - 2026-12-29

- 本地采集服务 `all_quota_source.py` 新增动态中转发现：自动读取 DSH `acp` / `desktop` 配置中的 `WorkBuddy` 及兼容 `/api/usage/token/` 的 OneAPI/NewAPI 中转（仅允许 HTTPS 或本机回环 HTTP、禁止重定向、不打印凭据）。
- 前端支持积分池余额（`余额 5054` / `积分池`）与配额上限（`额度 65/100`）双模式展示；顶部多个 DSH 中转并存时自动区分 `OpenCode` / `WorkBuddy` 等标签；调度建议自动避免把纯积分池与百分比周期混排。
- 修复 T3X `host/limits.js` 拼接多组 DSH 来源（如 `DSH · OpenCode Go · DSH · WorkBuddy`）时的副标提取；补充 `test_service.py` 中转解析与 URL 安全单测并同步中英文 README。

## 0.2.6 - 2026-12-29

- 修复 Antigravity 等 5 小时滚动窗口在 T3X 下显示旧简写的问题，统一映射为「5 小时」（支持 `session` / `5h` / `five_hour` / `rolling` / `daily` / `weekly` / `seven_day` / `monthly` 及 Cursor 专用窗口）。
- 动态支持 T3 全部原生 Agent 与中转来源（Codex、Antigravity、Claude、DSH、OpenCode、Grok、Cursor/Grok Build、Pi、GitHub Copilot、Kiro、Muse、WorkBuddy 及通用中转），内置官方图标与品牌配色；超过 3 项时顶部折叠按钮自动固定在右上角。
- DSH 副标改为按实际中转节点动态显示（如 `OpenCode`、`WorkBuddy` 或其他中转名），不再写死 OpenCode，也不再与原生 OpenCode 混淆。
- 延续 `v0.2.5` 的右侧会话详情卡最底部永久锁定（紧跟「本地工作副本」及所有其他项之后，无左侧栏挂载）。

## 0.2.5 - 2026-12-29

- 将 T3X 额度面板显示位置永久锁定在**右侧会话详情卡最底部**（紧跟「本地工作副本」及所有其他显示项下方），并持续保持为容器最后一个子元素；其他区块新增或变化时自动维持在最底部。
- 完全移除左侧栏挂载（`sidebar.section`）与位置切换开关，设置页仅展示「右侧底部（已锁定）」状态说明。
- 优化节点复用与数据比对，仅在位置偏移时移动节点、仅在数据引用变化时刷新视图。

## 0.2.4 - 2026-12-29

- 将 T3X 扩展默认显示位置从左侧会话列表改为**右侧会话详情卡顶部**，左侧栏不再默认占位置。
- 新增右侧面板标签页「额度」（可通过右侧面板「+」添加，默认展开明细）。
- 新增扩展设置项，支持随时切换显示位置：`右侧会话详情卡（默认）` / `左侧栏` / `左右两侧同时显示`。
- 停用或切换位置时自动清理注入节点与观察器；`quota.js` 新增无侵入 `data-flush-top` 规则用于右侧卡片顶部无缝贴齐。

## 0.2.3 - 2026-12-29

- 修复 T3X 扩展清单缺少 `"agent"` 权限导致 `host.agent.useLimits()` 在真实 T3X 宿主中被拦截的问题。
- 修复单账号与 HTTP 额度来源（如 OpenCode Go）下 `w.refill` 为 `null` 导致重置倒计时空白的问题，改为自动回退读取 `w.accounts[].resetsAt` 与 `a.plan` 套餐标签。
- T3X 独立额度页挂载时默认展开完整明细，避免重复触发页面跳转；扩展入口返回清理函数，停用时干净注销侧栏与页面。
- 修复 `test_service.py` 跨目录运行导入失败及直接执行无输出的问题；CI 静态检查补充 T3X 严格模式编译与 `"agent"` 权限校验。

## 0.2.2 - 2026-12-29

- 迁移发布账号到 `lxwxy62-design`，更新仓库、Release、T3X 及 Skill 链接。
- 文档与社区说明改为中文为主，保留英文 README。
- 保持 v0.2.1 的 T3X 扩展与线程内卡片功能不变。

## 0.2.1 - 2026-12-29

- Added T3 Code Extensions (T3X) support: `plugin.json` + `t3x-web.js` render the quota card in the T3X sidebar and full page, listed through the `t3code-extension` GitHub topic.
- Kept the version-pinned stock `server.asar` installer for the in-thread card.
- Updated remote updater to v0.2.1.

## 0.2.0 - 2026-12-29

- Compact, native-looking quota card embedded in T3 Code thread details.
- Codex, Antigravity and OpenCode Go usage with 5-hour / weekly / monthly windows.
- Official brand icons and dynamic plan labels (no hard-coded channel names).
- Remaining-mode segmented control, per-row reset countdown tooltips and stale indicators.
- 24-hour / 7-day observed trend cards with brand-coloured area charts.
- Fresh-data-only routing hints with 70% warning and 90% critical states.
- Local loopback HTTP quota source with adaptive sampling and optional DSH OpenCode Go reader.
- Resilient OpenCode Go fetch: 3 retries with backoff, 429 `Retry-After` support, detailed error logging.
- Frontend last-good fallback: temporarily empty sources keep their last successful reading, clearly marked as cached.
- Version-pinned installer that verifies the T3 Code build, creates a stock backup and rolls back failed installs.
- Bilingual documentation, screenshots, GitHub release workflow and `update.py` remote update checker.

## 0.1.0

- Initial internal prototype (not publicly released).
