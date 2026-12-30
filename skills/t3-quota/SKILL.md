---
name: t3-quota
description: 查询 T3 Code 各 Agent 的额度、剩余、重置、消耗趋势、多中转余额与调度建议，诊断和恢复本机额度组件。只问 DSH OpenCode Go 当期数据时用 dsh-go-quota。不要用于账单或充值。
---

# T3 额度（v1.4.0）

后台使用 PowerShell，工作目录为本仓库根目录（含 `quota_cli.py`）。无需启动桌面 DSH。按问题只选相关查询。

- **当前额度与调度建议**：运行 `python -B -X utf8 quota_cli.py now`。返回各原生 Agent 周期的 `used` / `left`（界面默认优先汇报**剩余**百分比）、北京时间重置、`relays`（含 WorkBuddy 与全部外部中转余额及真实日耗）和 `suggestion` / `dualPoolHint`（支持 Antigravity Gemini 主池 + Claude / GPT 附带池双池感知）。缺失、过期或不可用单列，绝不算成零。禁止自动切换模型或账号。
- **多中转命名与协议体检**：运行 `python -B -X utf8 quota_cli.py relays`。返回已发现中转的 `slug`、四级自适应显示名 `label`、`carrier`、来源标签（仅用 `官方` / `订阅` / `中转`）、`protocol`、脱敏 `host`、在线状态与余额/今日实耗。严禁输出密钥、环境变量值、邮箱、完整路径路由或原始账号响应。
- **历史趋势**：运行 `python -B -X utf8 quota_cli.py 24h`、`7d` 或 `today`。报告实际覆盖区间与样本数，样本不足时如实说明。不同周期峰值不相加，跨重置不直接相减。问今天谁消耗最多时，优先看 T3 原生用量页（`#/usage`）的同口径 Token 数据。
- **健康诊断与升级**：运行 `python -B -X utf8 quota_cli.py doctor`（脚本/监控可加 `--strict`，异常或降级返回退出码 `1`）。在 T3 Code Extensions（T3X）下 `frontend` 返回 `"t3x"`、`compatibility` 返回 `"t3x"`（不再与原版 `installed` 冲突）；关注 `staleFallback`（瞬断 30 分钟每源兜底列表）、`dshAttempts`、`relays` 与 `~/.t3/dsh-go-quota/failures.log`（自动原子轮转上限 100 条）。
- **界面规范与安装路径**：
  - **T3X 扩展模式（推荐 · 跨平台）**：通过 `Settings → Extensions` 安装或升级 `t3-quota-panel`（支持 Windows / macOS / Linux，不锁 `server.asar` 哈希），卡片永久固定在右侧会话详情卡最底部、零左侧栏占位、默认显示「剩余」、滚动窗口统一命名为「5 小时」、顶栏两键（`⋯ + ⌃`）收纳操作与两级显隐勾选、`Claude / GPT` 附带池收起于纯箭头 `⌄` 中（展开无框无底色无红字）、过重置 5 分钟内柔和显示 `重置中` 且超时提供可点击 `待刷新`（成功后短暂显示 `已同步`）、趋势图支持鼠标与键盘方向键逐点滑读、零底部瞬断灰框且仅真实可见源偏旧时亮圆点。
  - **三端后台采集脚本**：Windows 用 `scripts/setup-quota-source.ps1`（支持 `-Uninstall`），macOS / Linux 用 `scripts/setup-quota-source.sh`（支持 `LaunchAgent` / `systemd --user` 与 `--uninstall`）。
  - **原版 Windows 线程内卡片（已归档 `legacy/`）**：安装前运行 `python -B -m legacy.install check`、`python -B -X utf8 legacy/test.py` 和 `python -B -X utf8 -m unittest test_service.py`；版本未知立刻停止，获准且 T3 退出后才可执行 `install` 或 `restore`。
- **暂停 / 恢复采样**：仅在用户明确要求时停用或启用登录任务 `T3-DSH-Go-Quota`，核对 `status.json` 与首次读数；不得触碰正式 DSH 进程。
