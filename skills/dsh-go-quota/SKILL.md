---
name: dsh-go-quota
description: 查询这台电脑 DSH 使用的 OpenCode Go 套餐额度、余量、限流和重置时间。适用于“查一下 Go 额度”“DSH 的 OpenCode 还剩多少”“Flash 额度什么时候刷新”。不用于 Codex 额度或按量计费余额。
---

在后台运行下面的 PowerShell 命令。只需本机已有的 Python、PyYAML 和 requests。

```powershell
python -B "$HOME/.dsh/skills/dsh-go-quota/scripts/quota.py" --json
```

每次现查。按北京时间报告 checked、5 小时 rolling、每周 weekly、每月 monthly 的已用和剩余百分比、重置时间及限额状态。只需单项时按用户要求回答。不要从百分比推算金额或次数。

退出码非零时报告具体错误，无法确认的额度不得算成零。不要展示凭据文件、请求头或密钥，不要使用遗留的 OpenCode 登录文件。查询无需启动 DSH、安装 OpenCode 或调用模型。

## T3 原生面板排查

本机 T3 另有名为 DSH · OpenCode Go 的 HTTP 额度源，由当前用户登录任务 T3-DSH-Go-Quota 在后台运行 ~/.t3/dsh-go-quota/all_quota_source.py。只监听 127.0.0.1，后台按使用变化每 60、120 或 300 秒采样，读取缓存不触发额外查询。查询实时值优先直接运行 quota.py。

面板缺失或疑似过期时，检查任务状态、用户目录 .t3/dsh-go-quota/status.json 的时间戳及结果，使用 t3 usage limits 仅筛选 quotaSources 内 dsh-go 对应的窗口。不要打印完整响应、其他账号信息或本地请求地址。面板可能保留上次成功结果。全平台状态、建议、趋势、恢复使用 t3-quota。
仅在用户要求停用时，到 T3 设置中移除该 HTTP 额度源，再停用并停止同名登录任务。独立查询不依赖后台任务。
