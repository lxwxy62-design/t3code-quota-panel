# T3 额度面板（T3 Quota Panel）

简体中文 | [English](README.en.md)

一个嵌在 [T3 Code](https://t3.codes) 会话详情卡最底部的极简减法版额度面板（**`v1.0.1`**）：**以接入的 Agent 为载体**，收起态 1 排 3 格摘要，展开态**顶栏两键合一**（`额度  ⋯  ⌃`），趋势分析 / 剩余已用切换 / 刷新 / 用量页 / 精简显隐勾选（自定义圆角暗底柔化框 + 底部弱灰 `更新于 HH:MM`）全部收纳进原生锚定弹出菜单；按载体统一哑光 **`3.5px` 平直精密条**（`Codex` 炭灰 / `Antigravity` 翠绿 / `DSH` 全渠道钴蓝，悬停进度行切精确倒计时、无消耗积分完全静止）；**`Claude / GPT` 附带池**默认收起在 `Antigravity` 右侧纯箭头 `⌄` 中；重置过点享 5 分钟柔和缓冲与可点击 `待刷新`；趋势页为无噪点 `40px` 紧凑曲线并支持就地切 `剩余 / 已用`；全卡 `subgrid` `0px` 对齐零截断、零底部瞬断灰框与全中英双语。

![收起与展开卡片（浅色）](screenshots/card-light.png)
![收起与展开卡片（深色）](screenshots/card-dark.png)

## 功能亮点

- **以 Agent 为载体的克制卡片**：顶栏只显示真实接入的 Agent 载体（本机 `Codex | Antigravity | DSH` 恰好 **3 列单排**齐平），`DSH` 下以 `1.5px` 引导轨聚合 `OpenCode Go` 与 `WorkBuddy`（官方橙球机器人图标，单行积分余额无假满条）；展开后主卡去除冗余 `官方 / 订阅 / 中转` 文字噪声，`额度` 与顶栏 `⌃` 分别对齐左侧图标轴与右侧箭头轴。
- **两键极简顶栏 + 原生锚定弹出菜单（`⋯` + `⌃`）**：无独立工具栏、无底部页脚、无重复大圆环。点 `⋯` 打开原生 Popover（趋势分析、显示剩余/已用切换、10 秒节流刷新、`#/usage` 用量页直达，以及两级载体/子渠道显隐勾选）。
- **按载体统一哑光 `3.5px` 精密条 + 实用悬停淡切**：`Codex` 石墨灰 / `Antigravity` 翡翠青绿 / `DSH` 全系钴蓝（保留子渠道图标），`100%` 满额不发虚；悬停进度行就地淡切精确倒计时（`≤30m` 直接显示倒计时不再重复切换），当日有消耗的积分行悬停轻显 `今日 -XX`（无消耗保持静止）；`DSH` 左侧 `1px` 引导线精准收束，菜单底显示真实采集/变更时间 `更新于 HH:MM`。
- **无框极简 `Claude / GPT` 附带池**：默认启用且默认收起于 `Antigravity` 标题栏右侧**纯箭头 `⌄`**（零「附带 X%」文字、不占行，悬停看详情）；点击展开为无底色无边框、仅靠顶部 `1px` 发丝线隔开的弱灰脚注（`2.5px` 细条、中性色数值，永不劫持主池告警或脉冲）。
- **多中转四级自适应命名与重名消歧**：自定义 `label` / `displayName` 原样保留（不吞后缀）；通用 ID 自动提取域名或端口；重名自动追加域名或序号；单载体 `> 4` 个渠道自动折叠为 `其余 N 个渠道 ⌄`。
- **全卡 `subgrid` 零偏差对齐 + 零截断门禁**：所有主组、子树与附带池进度条左右缘与百分比右缘精确 `0px` 对齐；`周一 19:56` / `周日 14:56` 等完整北京时间重置戳在标准与窄宽度及英文模式下零截断；仅在手动刷新报错或**当前可见行**确实偏旧时才显示顶栏小圆点，彻底去掉底部瞬断灰框。
- **扁平 `40px` 无噪点「趋势分析」抽屉**：去掉常驻小圆点（仅滑读时亮出跟踪圆点与虚线）、卡片紧凑一屏可览、右上角 `剩余 / 已用` 可直接点击就地切换；`DSH · WorkBuddy` 曲线对齐 DSH 钴蓝并保留千分位逗号；`⋯` 菜单采用深浅色自适应自定义圆角勾选框。
- **全链路稳定性封装**：`all_quota_source.py` 支持原子重试写盘、抗损坏 JSON 读取、T3X/原版自动寻址、18s 超时重试、双 DSH 配置合并 + 可选 `carrier`、并发中转采集与瞬断 30 分钟每源兜底；`t3x-server.mjs` 增加内存防闪空与只读 `health` RPC（后台诊断仅保留在 **设置 → 扩展 → T3 额度面板 → 本地采集状态**）。
- **默认剩余 / 一键切换已用**：默认显示 **剩余** 比例（可在 `⋯` 菜单或点击任意百分比切换）；预警色始终按已用比例计算（70% 橙色、90% 红色轻呼吸，支持减少动态效果）。
- **多协议中转余额与今日实耗**：本地回环 HTTP 额度源自动发现 DSH `acp` / `desktop` 配置及可选 `~/.t3/dsh-go-quota/relays.json`（仅接受 `apiKeyEnv` 环境变量引用，禁明文 `apiKey`），兼容 OneAPI/NewAPI/WorkBuddy（`/api/usage/token/`）、OpenRouter/Veloera/Sub2API/RikkaHub（`/v1/credits`）、DeepSeek 官方、SiliconFlow、Moonshot/Kimi，并按北京自然日追踪真实 `今日-<耗额>`（仅下降大于 0 时显示）。
- **临近重置高亮与上次成功读数兜底**：距重置 ≤30 分钟显示 `剩 X 分`；单个来源暂时为空时保留上次数值并显示提示圆点，不会误显示成 0% 或空白。
- **版本锁定的安全安装器 & T3X 插件版**：T3X 插件通过 `plugin.json` + `t3x-web.js` + `t3x-server.mjs` 永久锁定在右侧会话详情卡最底部（零左侧栏占位，无需改包）；原版安装器校验构建哈希、自动备份与失败回退。

更多截图：[菜单（浅色）](screenshots/popover-light.png) · [菜单（深色）](screenshots/popover-dark.png) · [分析（浅色）](screenshots/analysis-light.png) · [分析（深色）](screenshots/analysis-dark.png)

## 兼容性

- **方式 A（T3 Code Extensions / T3X 插件版）**：**跨平台（Windows / macOS / Linux），不锁 `server.asar` 哈希**，通过 T3X Host API `apiVersion 11` 自动运行。
- **方式 B（原版 T3 Code 线程内卡片）**：只在 **Windows + T3 Code (Beta) 0.1.18** 实测，安装器固定校验原版 `server.asar` 哈希：

`3697f07bf1ca9a472b25a7cb06ad0aece6e52272be7f0273555dcb5a0b5fd3ef`

遇到未知构建会立即拒绝覆盖，不会强装。版本不同请先提 Issue 附上版本和哈希。

环境要求：

- Windows 10/11
- Python 3.12+，需要 `requests`、`PyYAML`（仅跑界面测试时需要 `playwright`）
- Node.js 20+（安装器会执行 `node --check`）
- 已安装 T3 Code (Beta) 0.1.18（默认用户目录）
- OpenCode Go 额度可选：设置环境变量 `OPENCODE_API_KEY`（`oc_...`），或配置 `~/.dsh/.credentials.yaml`

## 安装

### 方式 A — T3 Code Extensions（T3X）扩展市场

如果你使用 [T3 Code Extensions](https://github.com/ZiHao256/t3code-extensions)：

1. 打开 **Settings → Extensions → Browse**，搜索 `T3 Quota Panel`（本仓库带 `t3code-extension` 话题即会收录），或粘贴本仓库地址。
2. 点击 **Install** 并确认来源。
3. 面板永久锁定在右侧会话详情卡最底部（本地工作副本及所有其他项下方），点 **`⋯ → 打开用量页`** 直跳 T3 原生用量页；所有开关（紧凑收起模式、折叠 0% 项、附带额度池、横幅显隐）统一在 **Settings → Extensions → T3 额度面板** 中调整。T3X 的更新按钮会检查本仓库 Releases。

这种方式不需要改 `server.asar`，使用 T3 原生额度和已配置的本地 HTTP 额度源；要汇总三端数据，按下面第 6 步添加 HTTP 额度源即可。

### 方式 B — 原版 T3 Code 线程内卡片（版本锁定）

1. 到 [Releases](https://github.com/lxwxy62-design/t3code-quota-panel/releases/latest) 下载最新 `t3code-quota-panel-v*.zip` 与 `SHA256SUMS.txt`，校验后解压。
2. **完全关闭 T3 Code。**
3. 可选但推荐：安装本地额度聚合服务（提供跨源 HTTP 数据与 OpenCode Go 读取）：

   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts\setup-quota-source.ps1
   ```

   脚本会把 `all_quota_source.py` 放到 `%USERPROFILE%\.t3\dsh-go-quota`，生成随机本机路由，注册登录任务 `T3-DSH-Go-Quota`，启动并打印本地 URL。加 `-InstallDshSkill` 可同时把 DSH Skill 复制到 `%USERPROFILE%\.dsh\skills\dsh-go-quota`。

4. 校验并安装前端面板：

   ```powershell
   python install.py check
   python install.py install
   ```

   `check` 只做构建校验并打印新哈希；`install` 会在 `%USERPROFILE%\.t3\jade-quota-backups` 保存原版备份后原子替换。
5. 重新打开 T3 Code。
6. 在 T3 Code 中进入 **Settings → Usage limit sources → Add an HTTP quota source**，标签填 `DSH · OpenCode Go`，粘贴第 3 步打印的 URL，Bearer token 留空并保存。
7. 可选：把 `skills/t3-quota` 复制到你的 Agent Skill 目录（DSH 为 `~/.agents/skills/t3-quota`），把 `skills/dsh-go-quota` 复制到 `~/.dsh/skills/dsh-go-quota`。

### 可选：多中转 `relays.json` 配置与协议速查

在 `~/.t3/dsh-go-quota/relays.json` 可额外声明中转（**仅允许 `apiKeyEnv` 环境变量引用，自动忽略明文 `apiKey`**），支持 `quota_cli.py relays` 一键体检（脱敏不泄密）：

```json
{
  "relays": [
    { "id": "or-bak", "label": "OpenRouter 备用", "baseURL": "https://openrouter.ai/api/v1", "apiKeyEnv": "OPENROUTER_API_KEY" },
    { "id": "glm-main", "label": "GLM 主力", "baseURL": "https://open.bigmodel.cn/api/paas/v4", "apiKeyEnv": "GLM_API_KEY", "kind": "subscription" }
  ]
}
```

| 协议 / `protocol` | 默认检测端点 | 支持说明 |
|---|---|---|
| `oneapi` / `newapi` / `workbuddy` | `/api/usage/token/` | 积分池余额或单密钥配额比例 |
| `openrouter` | `/api/v1/credits` | 美元余额 / 已用额度 |
| `credits`（Veloera / Sub2API / RikkaHub） | `/v1/credits`、`/api/v1/credits` | 通用额度或余额 |
| `deepseek` | `/user/balance` | 官方人民币余额 |
| `siliconflow` | `/v1/user/info` | 硅基流动余额 |
| `kimi` / `moonshot` | `/v1/users/me/balance` | Moonshot / Kimi 余额 |
| `glm` / `zhipu` | `/api/paas/v4/account/balance` | 智谱 GLM 余额 |
| `minimax` | `/v1/api/openplatform/coding_plan/remains` | Coding Plan 剩余次数比例 / 余额 |
| `openai_billing` | `/dashboard/billing/credit_grants` | 旧版 OpenAI 兼容余额回退 |

### OpenCode Go 凭据

`skills/dsh-go-quota/scripts/quota.py` 优先读取环境变量 `OPENCODE_API_KEY`，没有时再读取 `~/.dsh/.credentials.yaml` 的 `refs.OPENCODE_API_KEY`。密钥只发送给官方额度接口 `https://opencode.ai/zen/go/v1/usage`，本项目不会打印、记录或保存密钥。

## 组成

| 文件 | 作用 |
|---|---|
| `quota.js`、`t3x-web.js` | 挂载在 T3 会话详情卡底部的 Shadow DOM 额度卡片与 T3X 界面桥接 |
| `t3x-server.mjs` | 只读 T3X 后台桥接（7 天样本、积分池余额走势、10 秒节流 `?fresh=1` 刷新） |
| `install.py`、`after_exit.py` | 版本校验、`server.asar` 替换、备份与失败回退 |
| `all_quota_source.py` | 只监听 `127.0.0.1:48673` 的本地额度聚合服务，自适应采样 |
| `quota_cli.py` | 只读命令行：`now`、`24h`、`7d`、`today`、`doctor` |
| `skills/t3-quota` | 自然语言查额度、趋势、排障和恢复的 Agent Skill |
| `skills/dsh-go-quota` | 带重试退避的 OpenCode Go 独立额度读取脚本 |

## 远程更新

最新版本地址：**<https://github.com/lxwxy62-design/t3code-quota-panel/releases/latest>**

命令行检查并下载新版：

```powershell
python update.py check
python update.py download
```

`download` 会从 GitHub 下载最新发布包，用发布里的 `SHA256SUMS.txt` 校验，解压到 `%USERPROFILE%\.t3\jade-quota-updates\v<版本>\package` 并打印安装命令。应用更新：

1. 完全关闭 T3 Code。
2. 运行 `python "<解压目录>\install.py" install`。
3. 重新打开 T3 Code。

### 维护者发新版

1. 更新 `VERSION`、`CHANGELOG.md`（以及 `update.py` 内的 `VERSION`）。
2. 提交：`git add -A && git commit -m "Release vX.Y.Z"`。
3. 打标签并推送：`git tag vX.Y.Z && git push origin main --tags`。
4. GitHub Actions 的 `Release` 工作流会自动做静态检查、打包 `t3code-quota-panel-vX.Y.Z.zip` 和 `SHA256SUMS.txt` 并创建 Release。

之后用户只需要 `python update.py check` → `download` → 关闭 T3 → `install.py install` 即可远程更新。

T3X 插件用户直接点扩展页面的「更新」按钮即可，会按 GitHub Release 检查新版。

## 卸载 / 恢复原版

1. 关闭 T3 Code。
2. 在安装包目录执行 `python install.py restore`，会从已校验的原版备份恢复 `server.asar`。
3. 重新打开 T3 Code。
4. 可选：注销计划任务 `T3-DSH-Go-Quota`，删除 `%USERPROFILE%\.t3\dsh-go-quota`、`%USERPROFILE%\.t3\jade-quota-updates` 及复制过去的 Skill 目录。

## 验证

在本机 Windows 环境已通过：

- `python -B -X utf8 install.py check`：从原版备份构建，4,649 个原生条目未改动，输出新包哈希。
- `python -B -X utf8 test.py`：8 种宽度（210–360px）× 深浅双模共 16 组，校验对齐、溢出、品牌色、动态套餐名、缓存兜底、趋势与减少动效。
- `python -B -m unittest -v test_service`：重试、401/429、缓存退避、采样、错误详情与回滚测试。
- T3X 包装层模拟宿主测试：验证右侧底部锁定、10 组实时镜像去重为 4 张卡、`分析` 合并视图、紧凑收起模式、独立 DSH 开关、积分池平衡与 5 小时周期命名。

## 隐私与安全

- 无遥测和统计；除 OpenCode 官方额度接口和运行 `update.py` 时的 GitHub Releases 外不发起外部请求。
- 凭据只在本机使用，除了官方 OpenCode 额度接口的 `Authorization` 头之外不会外传。
- 本地 HTTP 服务只绑定 `127.0.0.1`，需要随机路由，并拒绝浏览器跨源请求。
- 安装器拒绝未知 T3 构建，替换前同时校验原版备份与新包。

## 声明

本项目是独立社区项目，与 T3 Code、OpenAI、Google、Antigravity、DeepSeek 官方无关；品牌名称和图标归各自所有者。修改桌面端安装包属于非官方方式，T3 更新后可能失效，请自行评估风险。

## 许可证

[MIT](LICENSE)
