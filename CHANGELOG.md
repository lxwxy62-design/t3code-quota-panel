# Changelog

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
- 延续三条铁律与核心数据能力：永久锁定右侧会话详情卡最底部、零左侧栏挂载、零「短期」（统一「5 小时」）、4 源 2×2 均分、预计耗尽与日均可用天数、后台 7 天曲线与 WorkBuddy 余额走势、防浪费建议、多账号徽标及 10 秒节流真刷新。
- 清理不再使用的 `screenshots/cost-light.png` / `cost-dark.png`，刷新其余 6 张浅/深色截图。

## 0.3.0 - 2026-12-29

- 新增只读后台桥接 `t3x-server.mjs`（`permissions: ["ui", "agent", "server"]`）：打通本地 `~/.t3/dsh-go-quota/samples.json` 与 `relay_balances.json` 的 7 天连续样本（自动降采样至 ≤140 点）、真实积分池日均消耗统计，以及受 10 秒节流保护的真刷新回调（绝不打印或返回本机 `route` 与凭据）。
- `all_quota_source.py` 新增 `?fresh=1` 节流即时刷新支持（10 秒冷却、线程锁防并发竞态，继续严格校验 `Host` 并拒绝 `Origin` / `Sec-Fetch-Site`）。
- 新增 **消耗速率标尺与预计耗尽预测**：额度进度条内置时间基准刻度线（优先使用 T3 原生 `timeLeftPercent` / `pace`），按近 15–120 分钟斜率估算预计耗尽时间；积分池显示真实日均消耗与预计可用天数（未下降或跨度不足 1 天绝不编造）。
- **「趋势」** 页优先展示后台 7 天连续曲线，并新增 WorkBuddy 等积分池余额走势卡；无后台数据时继续平滑回退至浏览器采样与 T3 本地活动曲线。
- **「建议」** 页升级为「临近重置防浪费」优先策略（距重置 ≤60 分钟且剩余 ≥25% 优先建议消耗），并对增速偏快渠道加权规避。
- 抽屉顶部新增可选 **当前会话上下文进度条**（通过 `chat.overlay` 只读采集主会话上下文，仅收在右侧底部卡片内，绝不修改输入框或左侧栏）；扩展设置新增「显示当前会话上下文」与「显示消耗速率与预警」开关。
- 顶栏 4 个来源时自动切为 **2×2 均分网格**；修复同品牌多账号吞项（同时保持 DSH Codex / Antigravity 镜像严格去重不重复），多账号窗口展示 `N 账号` 徽标与悬浮明细。
- 延续三条铁律：永久锁定右侧会话详情卡最底部、零左侧栏挂载、零「短期」（统一「5 小时」）。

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

- 修复 Antigravity 等 5 小时滚动窗口在 T3X 下显示「短期」的问题，统一映射为「5 小时」（支持 `session` / `5h` / `five_hour` / `rolling` / `daily` / `weekly` / `seven_day` / `monthly` 及 Cursor 专用窗口）。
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
