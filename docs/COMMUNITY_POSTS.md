# 发布文案（`v1.1.0`）

仓库：<https://github.com/lxwxy62-design/t3code-quota-panel>
最新版本：<https://github.com/lxwxy62-design/t3code-quota-panel/releases/latest>

## 一、GitHub 仓库简介

**名称**：`t3code-quota-panel`

**简介（About）**：

> T3 Code 跨平台额度面板：Agent 载体极简卡片、附带池发丝线折叠、默认剩余与键盘滑读趋势、全中英双语、多中转命名/折叠，含三端一键安装、CLI/Skill、模块化合包与云端 Playwright CI。

**Topics**：

`t3code` `t3code-extension` `t3x` `t3code-plugin` `quota` `usage-tracker` `codex` `antigravity` `opencode` `electron` `windows` `macos` `linux` `cross-platform`

**Website**：

`https://github.com/lxwxy62-design/t3code-quota-panel/releases/latest`

## 二、GitHub Release `v1.1.0` 文案

**标题**：

> v1.1.0 — 模块化零依赖合包、云端 Playwright CI、三端一键安装、流式监听短路与键盘滑读趋势

**正文**：

```markdown
T3 额度面板 `v1.1.0` 正式发布：在保持零构建门槛与极简视觉的基础上，完成源码模块化拆分、云端 Chromium UI E2E 门禁、macOS/Linux/Windows 全平台脚本对称、流式对话 DOM 监听短路优化、趋势图键盘逐点滑读与故障自愈。

![收起与展开卡片（浅色）](https://raw.githubusercontent.com/lxwxy62-design/t3code-quota-panel/main/screenshots/card-light.png)
![收起与展开卡片（深色）](https://raw.githubusercontent.com/lxwxy62-design/t3code-quota-panel/main/screenshots/card-dark.png)

### v1.1.0 核心升级
- **模块化零依赖合包**：`quota.js` 拆分为 `src/ui/`（6 个职责模块），`all_quota_source.py` 拆分为 `src/collector/`（4 个子模块），由纯标准库 `scripts/build_bundle.py` 确定性生成单文件分发包并由 CI `--check` 强防漂移。
- **云端 Playwright UI E2E**：GitHub Actions 新增 `ubuntu-latest` + Chromium + `fonts-noto-cjk` 自动化门禁，逐项验收对齐、零截断、浅深双模、英文零 CJK 泄漏、悬停淡切、键盘滑读与监听短路性能。
- **全平台闭环脚本**：新增 `scripts/setup-quota-source.sh`（macOS `LaunchAgent` / Linux `systemd --user`、`chmod 600`、`--uninstall`）；Windows `setup-quota-source.ps1` 补齐 `-Uninstall`；附脱敏配置模板 `relays.json.example`、`CONTRIBUTING.md` 与 `docs/BRIDGE_API.md`。
- **性能与无障碍**：`t3x-web.js` `MutationObserver` 流式对话区短路（非卡片 DOM 变动 0 次无效扫描）；趋势图支持 `Tab` 聚焦 + `←/→/Home/End/Esc` 逐点滑读及 `aria-live="polite"`；手动刷新增加短暂 `已同步 / Synced` 反馈；`≤224px` 极窄宽度微调。
- **稳定性再加固**：`failures.log` 原子轮转（超过 200 行自动裁剪保留最新 100 行）；启动时自动隔离损坏的 `samples.json` / `relay_balances.json`；`quota_cli.py doctor --strict` 支持脚本健康退出码；畸形宿主数据模糊测试零异常。

### 安装方式
- **T3X 扩展市场（推荐 · 跨平台）**：在 **Settings → Extensions → Browse** 搜索 `T3 Quota Panel`，或粘贴仓库地址直接安装/更新。
- **可选本地汇总服务**：
  - Windows：`powershell -ExecutionPolicy Bypass -File scripts\setup-quota-source.ps1`（卸载加 `-Uninstall`）
  - macOS / Linux：`bash scripts/setup-quota-source.sh`（卸载加 `--uninstall`）
```

## 三、T3 Code GitHub Discussions（Ideas）简短介绍

发布地址：<https://github.com/pingdotgg/t3code/discussions/new?category=ideas>

```markdown
大家好，我维护了一个跨平台的 T3 Code 社区额度面板 `t3code-quota-panel`（最新 `v1.1.0`），用于在右侧会话详情卡底部一屏总览 Codex、Antigravity、DSH（OpenCode Go / WorkBuddy 等多中转）的剩余额度与趋势。

- 极简 Agent 载体布局、两键顶栏（`⋯ + ⌃`）+ 原生 Popover、无框发丝线附带池折叠
- 默认剩余视角、`3.5px` 哑光品牌条、悬停精确倒计时、无噪点 `40px` 鼠标/键盘滑读趋势图
- 支持 Windows / macOS / Linux 一键后台采集脚本，纯只读 `apiKeyEnv` 隐私隔离
- 提供只读跨插件事件桥（`docs/BRIDGE_API.md`）与全套云端 Playwright CI

仓库：https://github.com/lxwxy62-design/t3code-quota-panel
最新发行：https://github.com/lxwxy62-design/t3code-quota-panel/releases/latest
```
