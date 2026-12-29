# 发布文案（中文为主）

仓库：<https://github.com/lxwxy62-design/t3code-quota-panel>
最新版本：<https://github.com/lxwxy62-design/t3code-quota-panel/releases/latest>

## 一、GitHub 仓库简介

**名称**：`t3code-quota-panel`

**简介（About）**：

> T3 Code 额度面板：Agent 载体树形引导轨与单行积分池余额、Antigravity 附带池轻态折叠、默认剩余且趋势图同步、全中英双语、多中转四级命名与超 4 折叠，附 CLI / Skill 与自动化 CI。

**Topics**：

`t3code` `t3code-extension` `t3x` `t3code-plugin` `quota` `usage-tracker` `codex` `antigravity` `opencode` `electron` `windows`

**Website**：

`https://github.com/lxwxy62-design/t3code-quota-panel/releases/latest`

## 二、GitHub Release v0.5.0 文案

**标题**：

> v0.5.0 — 方案 A 树形精修、Antigravity 附带池折叠、全中英双语与 CLI/CI 闭环

**正文**：

```markdown
T3 额度面板 v0.2.4：把 T3X 扩展默认显示位置改回**右侧会话详情卡顶部**，不再占用左侧会话列表，并支持在设置里随时切换。

![浅色效果](https://raw.githubusercontent.com/lxwxy62-design/t3code-quota-panel/main/screenshots/card-light.png)
![深色效果](https://raw.githubusercontent.com/lxwxy62-design/t3code-quota-panel/main/screenshots/card-dark.png)

### v0.2.4 更新
- T3X 默认显示位置改为**右侧会话详情卡顶部**（左侧栏默认隐藏，不占空间）
- 新增**右侧面板标签页「额度」**（默认展开完整明细）
- 新增扩展设置项，可随时切换：`右侧会话详情卡（默认）` / `左侧栏` / `左右两侧同时显示`
- 切会话、切位置或停用扩展时自动清理旧实例与 DOM 节点，无残留
- `quota.js` 新增 `data-flush-top` 样式规则，贴齐右侧详情卡顶部且不影响原版线程内卡片

### 安装方式一：T3X 扩展市场
1. 打开 T3 Code Extensions → **Settings → Extensions → Browse**，搜索 `T3 Quota Panel`（本仓库带 `t3code-extension` 话题），或粘贴仓库地址。
2. 已安装用户只需在 **设置 → 扩展 → 点右上角「刷新」→ 点「更新」** 即可热更新到 `v0.2.4`。

### 安装方式二：原版 T3 Code 线程内卡片
1. 下载 `t3code-quota-panel-v0.2.4.zip` 和 `SHA256SUMS.txt`，校验后解压。
2. 完全关闭 T3 Code。
3. 可选：`powershell -ExecutionPolicy Bypass -File scripts\setup-quota-source.ps1` 配置本地额度聚合服务。
4. 在解压目录运行 `python install.py check`，再运行 `python install.py install`。
5. 重新打开 T3 Code，在 **Settings → Usage limit sources** 添加脚本打印的 HTTP 额度源地址。

### 兼容性
- 已在 Windows 10/11 + T3 Code (Beta) 0.1.18 实测。
- 原版安装器固定校验 `server.asar` 哈希 `3697f07bf1ca9a472b25a7cb06ad0aece6e52272be7f0273555dcb5a0b5fd3ef`，未知构建会直接拒绝。
- T3X 插件使用 T3X Host API（apiVersion 11），不改 T3 的 `server.asar`。

### 更新
- T3X 用户：在扩展页面点「更新」。
- 原版卡片用户：运行 `python update.py check`、`python update.py download`，关闭 T3 后运行下载目录里的 `install.py install`，再重新打开。
- 最新版本：https://github.com/lxwxy62-design/t3code-quota-panel/releases/latest
```

## 三、T3 Code GitHub Discussions（Ideas）中文帖

发布地址：<https://github.com/pingdotgg/t3code/discussions/new?category=ideas>

**标题**：

> T3 Code 跨 Provider 额度面板（Codex / Antigravity / OpenCode Go）社区插件，求反馈

**正文**：

```markdown
大家好，

我做了一个 T3 Code 社区额度面板，方便在同一个线程侧栏里同时看到 Codex、Antigravity 和 OpenCode Go 的额度，不用来回切换。

### 功能
- 线程详情卡里紧凑展示三端额度、百分比和细进度条
- 点击展开：品牌小环 + 5 小时/每周/每月明细、进度条与重置时间
- 已用/剩余切换，70% 橙色预警、90% 红色轻呼吸（支持减少动效）
- 24 小时/7 天真实采样趋势，只按新鲜完整数据给调度建议，不会自动切换模型
- 本地回环 HTTP 额度源支持失败重试，上游短暂异常时保留上次成功读数并明确标记缓存

![浅色](https://raw.githubusercontent.com/lxwxy62-design/t3code-quota-panel/main/screenshots/card-light.png)
![深色](https://raw.githubusercontent.com/lxwxy62-design/t3code-quota-panel/main/screenshots/card-dark.png)

### 为什么先做成插件
目前 T3 的用量限制主要显示当前 Provider 的额度，线程侧栏没有跨 Provider 汇总。如果官方后续愿意内置类似卡片会更好；在此之前我把它打包成了版本锁定的 Windows 安装包（T3 Code Beta 0.1.18，可一键恢复原版），并提供了 T3X 扩展市场版本。

### 链接
- 仓库：https://github.com/lxwxy62-design/t3code-quota-panel
- 最新版：https://github.com/lxwxy62-design/t3code-quota-panel/releases/latest
- 更多截图（趋势/建议）见 README。

欢迎反馈样式、跨 Provider HTTP 额度源设计，以及希望优先适配的 T3 版本和系统。
```

## 四、后续发版步骤

1. 修改 `VERSION`、`plugin.json` 里的 `version`、`update.py` 里的 `VERSION` 和 `CHANGELOG.md`。
2. 提交并推送到 `main`。
3. 打标签并推送：`git tag vX.Y.Z && git push origin main --tags`。
4. GitHub Actions 的 `Release` 工作流自动做静态检查、打包 zip 与 `SHA256SUMS.txt` 并创建 Release。
5. T3X 扩展市场通过仓库话题 `t3code-extension` 自动收录，用户点扩展更新或下载新 Release 即可。
6. 发布后将新链接同步到 README 与 Discussions。

## 五、发布检查清单

- [ ] 仓库归属 `lxwxy62-design`（对应 lxwxy62@gmail.com）
- [ ] 仓库简介、Website、Topics（含 `t3code-extension`）
- [ ] Release v0.2.4 资产：`t3code-quota-panel-v0.2.4.zip` + `SHA256SUMS.txt`
- [ ] GitHub Actions Release 构建成功
- [ ] T3 Code Ideas 讨论帖（中文为主）
- [ ] 如需删除旧账号 Discussion #68391，请在旧账号 `annff001-bit` 下手动删除
