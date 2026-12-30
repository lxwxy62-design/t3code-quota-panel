# T3 额度面板（T3 Quota Panel）

简体中文 | [English](README.en.md)

一个嵌在 [T3 Code](https://t3.codes) 会话详情卡最底部的极简跨平台额度面板（**`v1.1.1`**）：**以接入的 Agent 为载体**，收起态默认回归**矢量品牌进度圆环**（`⋯` 菜单与设置页一键切换「圆环 / 横条」，展开态保持极简），展开态**顶栏两键合一**（`额度  ⋯  ⌃`），所有操作与两级显隐勾选收纳于原生锚定 Popover（暗底柔和圆角框 + 真实采集时间 `更新于 HH:MM`）；按载体统一哑光 **`3.5px` 平直精密条**（`Codex` 石墨灰 / `Antigravity` 翠绿 / `DSH` 全渠道钴蓝，悬停进度行切精确倒计时、无消耗积分完全静止）；**`Claude / GPT` 附带池**收起在纯箭头 `⌄` 中；重置过点享 5 分钟柔和缓冲与可点击 `待刷新`（成功后短暂显示 `已同步`）；趋势页支持鼠标与**键盘方向键逐点滑读**并可就地切 `剩余 / 已用`；全卡 `subgrid` `0px` 对齐零截断、全中英双语，并配有模块化零依赖合包与云端 Playwright CI 门禁。

![收起与展开卡片（浅色）](screenshots/card-light.png)
![收起与展开卡片（深色）](screenshots/card-dark.png)

## 核心亮点

- **以 Agent 为载体的克制卡片（圆环 / 横条可切换）**：收起态默认采用纯 SVG 圆头品牌进度环（`⋯` 菜单与设置页随时切换「圆环 / 横条」，可搭配紧凑胶囊模式，展开态不重复占高）；顶栏只显示真实接入的 Agent 载体（本机 `Codex | Antigravity | DSH` 恰好 **3 列单排**齐平），`DSH` 下以 `1px` 引导轨聚合 `OpenCode Go` 与 `WorkBuddy`（单行积分余额无假满条）；两键顶栏（`⋯ + ⌃`）无多余页脚与工具栏。
- **按载体统一哑光 `3.5px` 精密条 + 实用悬停淡切**：`Codex` 石墨灰 / `Antigravity` 翡翠青绿 / `DSH` 全系钴蓝（保留子渠道图标），`100%` 满额不发虚；悬停进度行就地淡切精确倒计时（`≤30m` 直接显示倒计时），当日有消耗的积分行轻显 `今日 -XX`（无消耗完全静止）。
- **无框极简 `Claude / GPT` 附带池**：默认启用且收起于 `Antigravity` 标题栏右侧纯箭头 `⌄`（零占行、不显红字）；点击展开为无底色无边框的 `1px` 发丝线脚注（`2.5px` 弱灰细条，永不劫持主池告警或脉冲）。
- **重置缓冲与可点击 `待刷新`**：过重置时间 `≤ 5 分钟` 显示柔和 `重置中` 且不误亮顶栏橙点，并在 `15s–30m` 内静默自动刷新一次；超时显示可点击 `待刷新`（成功后短暂反馈 `已同步`）；刷新报错条同样支持点击重试。
- **扁平 `40px` 鼠标/键盘双模滑读趋势页**：去掉常驻小圆点（仅滑读或 `Tab` 聚焦按 `← / → / Home / End / Esc` 时显示跟踪圆点与虚线，配 `aria-live="polite"` 读数）；右上角 `剩余 / 已用` 可直接点击就地切换；`DSH · WorkBuddy` 曲线对齐 DSH 钴蓝并保留千分位逗号。
- **多中转四级命名、流式监听短路与高可靠性**：自定义标签原样保留、重名自动消歧、`> 4` 渠道自动折叠；`t3x-web.js` `MutationObserver` 对聊天流式变动直接短路（零无效卡片扫描）；`failures.log` 自动原子轮转（上限 100 条）、损坏样本启动自愈、POSIX 凭据文件 `0600` 权限保护、`quota_cli.py doctor --strict` 支持监控退出码。
- **模块化零依赖架构 & 云端 CI**：源码拆分为 `src/ui/`（6 个前端模块）与 `src/collector/`（4 个采集模块），由纯 Python 标准库 `scripts/build_bundle.py` 确定性生成单文件 `quota.js` 与 `all_quota_source.py`；GitHub Actions 自动跑合包防漂移、逐模块语法、`shellcheck`、Python/Node 单元测试及 `ubuntu-latest` Playwright Chromium E2E。

更多截图：[英文双模总览](screenshots/showcase-en.png) · [菜单（浅色）](screenshots/popover-light.png) · [菜单（深色）](screenshots/popover-dark.png) · [分析（浅色）](screenshots/analysis-light.png) · [分析（深色）](screenshots/analysis-dark.png)

## 快速安装（推荐：T3X 跨平台插件）

适用于 [T3 Code Extensions](https://github.com/ZiHao256/t3code-extensions)（**Windows / macOS / Linux**，无需改包、不锁 `server.asar` 哈希，`apiVersion 11`）：

1. 打开 **Settings → Extensions → Browse**，搜索 `T3 Quota Panel`（本仓库带 `t3code-extension` 话题），或直接粘贴仓库地址点击 **Install**。
2. 面板永久锁定在右侧会话详情卡最底部；点 **`⋯ → 打开用量页`** 直跳 T3 原生 `#/usage` 页面；开关统一在 **Settings → Extensions → T3 额度面板** 中调整。
3. **可选：安装本地汇总后台采集服务**（汇总 OpenCode Go 与多中转余额/7 天趋势，仅监听 `127.0.0.1` 随机路由）：
   - **Windows**：
     ```powershell
     powershell -ExecutionPolicy Bypass -File scripts\setup-quota-source.ps1
     # 卸载（保留历史与 relays.json）：
     powershell -ExecutionPolicy Bypass -File scripts\setup-quota-source.ps1 -Uninstall
     ```
   - **macOS / Linux**（自动注册 `LaunchAgent` 或 `systemd --user` 并设置 `chmod 600`）：
     ```bash
     bash scripts/setup-quota-source.sh
     # 卸载（保留历史与 relays.json）：
     bash scripts/setup-quota-source.sh --uninstall
     ```
   - 将脚本打印的 `http://127.0.0.1:48673/quota/<token>` 填入 **Settings → Usage limit sources → Add an HTTP quota source**（标签填 `DSH · OpenCode Go`，Bearer token 留空）。

### 可选：多中转 `relays.json` 配置

复制仓库根目录的 [relays.json.example](relays.json.example) 到 `~/.t3/dsh-go-quota/relays.json`（**仅允许 `apiKeyEnv` 环境变量引用，自动忽略明文 `apiKey`**），可用 `python -B -X utf8 quota_cli.py relays` 脱敏体检。

支持协议：`oneapi` / `newapi` / `workbuddy`（`/api/usage/token/`）、`openrouter`（`/api/v1/credits`）、`credits`（`/v1/credits`）、`deepseek`（`/user/balance`）、`siliconflow`（`/v1/user/info`）、`kimi` / `moonshot`（`/v1/users/me/balance`）、`glm` / `zhipu`、`minimax` 与 `openai_billing`。

<details>
<summary>归档安装方式：原版 Windows T3 Code (Beta) 0.1.18 线程内卡片（版本锁定）</summary>

仅在 **Windows + T3 Code (Beta) 0.1.18** 实测，安装器固定校验原版 `server.asar` 哈希：

`3697f07bf1ca9a472b25a7cb06ad0aece6e52272be7f0273555dcb5a0b5fd3ef`

1. 到 [Releases](https://github.com/lxwxy62-design/t3code-quota-panel/releases/latest) 下载 `t3code-quota-panel-v*.zip` 与 `SHA256SUMS.txt` 并校验解压。
2. **完全关闭 T3 Code**。
3. 运行 `python install.py check` 校验，再运行 `python install.py install`（自动备份至 `%USERPROFILE%\.t3\jade-quota-backups` 并原子替换）。
4. 恢复原版：关闭 T3 后运行 `python install.py restore`。

</details>

## 开发者与架构文档

| 文档 / 目录 | 说明 |
|---|---|
| `src/ui/` · `src/collector/` | 模块化前端与采集器源码 |
| `scripts/build_bundle.py` | 零外部依赖确定性合包脚本（支持 `--check` 防漂移校验） |
| [docs/BRIDGE_API.md](docs/BRIDGE_API.md) | 只读脱敏跨插件事件桥契约（`t3x:carrier-pulse` / `t3x:focus-carrier-panel`） |
| [CONTRIBUTING.md](CONTRIBUTING.md) | 本地开发、构建与测试说明 |
| [relays.json.example](relays.json.example) | 多协议中转配置脱敏模板 |
| `quota_cli.py` | 只读 CLI（`now` / `relays` / `today` / `24h` / `7d` / `doctor --strict`） |
| `skills/t3-quota` · `skills/dsh-go-quota` | Agent 技能说明与独立 OpenCode Go 读取器 |

## 远程更新与验证

T3X 用户可在 **Settings → Extensions** 一键检查并更新；命令行用户可运行：

```bash
python update.py check
python update.py download
```

全部测试与静态门禁（参见 [CONTRIBUTING.md](CONTRIBUTING.md) 与 `.github/workflows/ci.yml`）：
- `python -B -X utf8 scripts/build_bundle.py --check`
- `python -B -X utf8 -m unittest -v test_service.py`
- `node --test tests/test_t3x_server.mjs`
- `python -B -X utf8 tests/test_t3x_ui.py`（Cloud CI 同步运行 Chromium + `fonts-noto-cjk`）
- `python -B -X utf8 test.py`（Windows 16 组多宽度布局门禁）

## 隐私、安全与协议

- 无遥测、无埋点；除 OpenCode 官方额度接口和运行 `update.py` 时的 GitHub Releases 外不发起外部请求。
- 本地服务严格绑定 `127.0.0.1`、随机路由令牌、拒绝浏览器 `Origin` / `Sec-Fetch-Site`；凭据仅读环境变量引用，POSIX 文件强制 `0600`。
- 社区独立开源项目，与 T3 Code、OpenAI、Google、Antigravity 或 DeepSeek 无关。协议：[MIT](LICENSE)。
