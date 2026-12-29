---
name: t3-quota
description: 查询 T3 Code 各 Agent 的额度、剩余、重置、消耗趋势、调度建议，诊断和恢复本机额度组件。只问 DSH OpenCode Go 当期数据时用 dsh-go-quota。不要用于账单或充值。
---

# T3 额度

后台使用 PowerShell，工作目录为本仓库根目录（含 `quota_cli.py`）。无需启动桌面 DSH。按问题只选相关查询。

- 当前额度或调度建议用 `python -B -X utf8 quota_cli.py now`。按来源、周期列已用和剩余百分比、北京时间重置、采样时间。缺失、过期或不可用单列，绝不算成零。建议只按各家最高已用比例筛选，不代表可替代性或价格。禁止自动切换模型或账号。
- 额度接口短暂失败会自动重试 3 次；仍失败时界面保留上次成功读数并标为缓存/需刷新，不当作新鲜数据参与建议。状态文件 `detail` 记录具体原因（HTTP 状态或异常类型，不含凭据），失败日志只保留最近 100 条。
- 趋势用 `python -B -X utf8 quota_cli.py 24h`、`7d` 或 `today`。这些参数替换最后一项。报告实际覆盖区间与样本数。样本不足时说明。不同周期的峰值不相加，跨重置不直接相减。问今天谁消耗最多，优先使用 T3 原生用量统计的同口径 token 数据，只有配额快照时不能推算消耗排名。
- 故障或升级先运行 `python -B -X utf8 quota_cli.py doctor`，再查登录任务 T3-DSH-Go-Quota 和本机 .t3/dsh-go-quota/failures.log。installed 仅表示文件版本匹配。状态过期或来源不全必须列明。禁止输出密钥、路由、邮箱和原始账号响应。
- 安装前运行 `python -B install.py check`、`python -B -X utf8 test.py` 和 `python -B -m unittest test_service`。版本未知立刻停止，禁止覆盖新版本。仅在获准且 T3 已正常退出后用 `python -B install.py install` 重装或 `python -B install.py restore` 恢复原版。重启需要本次明确同意。恢复前端不删除历史、设置或额度服务。
- 用户明确要求暂停采样时，停用并停止 T3-DSH-Go-Quota。恢复时启用并启动同一任务，核对状态和首次读数。不得触碰正式 DSH 进程。
