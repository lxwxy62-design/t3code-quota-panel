  function createQuotaSettings(deps) {
    const {
      host, React, h, canServerCall, fetchSharedHistory, writeRawPref,
      useLangPref, useHostLang, useBoolPref, useSummaryStylePref,
      useHiddenNamesPref, useHiddenChannelsPref, useRelayOrderPref,
      useKnownCatalog, useSharedHistory,
    } = deps;

    return function QuotaSettings(props) {
      const ui = (props && props.ui) || {};
      const langPref = useLangPref();
      const hostLang = useHostLang();
      const isEn = langPref === "en" ? true : (langPref === "zh" ? false : hostLang === "en");
      const t = (zh, en) => (isEn ? en : zh);
      const hideZero = useBoolPref("hideZero", true);
      const showAux = useBoolPref("showAuxEnabled", true);
      const compactBar = useBoolPref("compactBar", false);
      const summaryStyle = useSummaryStylePref();
      const hiddenNames = useHiddenNamesPref();
      const hiddenChannels = useHiddenChannelsPref();
      const relayOrder = useRelayOrderPref();
      const lowBalanceFirst = useBoolPref("lowBalanceFirst", false);
      const notifyLowQuota = useBoolPref("notifyLowQuota", false);
      const traySummary = useBoolPref("traySummary", false);
      const catalog = useKnownCatalog();
      const sharedHist = useSharedHistory();
      const [directHealth, setDirectHealth] = React.useState(null);
      const [relayItems, setRelayItems] = React.useState([]);
      const [copilotProbe, setCopilotProbe] = React.useState(true);
      const [webhookInfo, setWebhookInfo] = React.useState({ configured: false, host: "" });
      const [webhookInput, setWebhookInput] = React.useState("");
      const [webhookMsg, setWebhookMsg] = React.useState(null);
      const [draft, setDraft] = React.useState(null);
      const [scanResults, setScanResults] = React.useState(null);
      const [relayMsg, setRelayMsg] = React.useState(null);
      const [relayBusy, setRelayBusy] = React.useState(false);
      const [templateText, setTemplateText] = React.useState(null);

      const loadRelays = React.useCallback(() => {
        if (!canServerCall()) return;
        host.server.call("relaysList").then((res) => {
          if (!res || typeof res !== "object") return;
          if (Array.isArray(res.relays)) setRelayItems(res.relays);
          if (res.config && typeof res.config.copilotProbe === "boolean") setCopilotProbe(res.config.copilotProbe);
        }).catch(() => {});
        host.server.call("webhookConfigGet").then((res) => {
          if (res && typeof res === "object") setWebhookInfo({ configured: Boolean(res.configured), host: String(res.host || "") });
        }).catch(() => {});
      }, []);

      const saveWebhook = async (rawUrl) => {
        if (!canServerCall()) return;
        setRelayBusy(true);
        try {
          const res = await host.server.call("webhookConfigSet", { url: rawUrl });
          if (res && res.ok) {
            setWebhookInfo({ configured: Boolean(res.configured), host: String(res.host || "") });
            setWebhookInput("");
            setWebhookMsg({ ok: true, text: res.configured ? "Webhook 已加密保存" : "Webhook 已清除", textEn: res.configured ? "Webhook saved securely" : "Webhook cleared" });
          } else {
            setWebhookMsg({ ok: false, text: (res && res.error) || "保存失败", textEn: (res && (res.errorEn || res.error)) || "Save failed" });
          }
        } catch {
          setWebhookMsg({ ok: false, text: "保存失败", textEn: "Save failed" });
        } finally {
          setRelayBusy(false);
        }
      };

      const testWebhook = async () => {
        if (!canServerCall()) return;
        setRelayBusy(true);
        try {
          const res = await host.server.call("webhookNotify", {
            test: true,
            title: t("T3 额度面板测试告警", "T3 Quota Panel Test Alert"),
            body: t("Webhook 通知链路正常。", "Webhook delivery is working."),
            level: "info",
          });
          setWebhookMsg({ ok: Boolean(res && res.ok), text: (res && res.message) || "测试失败", textEn: (res && (res.messageEn || res.message)) || "Test failed" });
        } catch {
          setWebhookMsg({ ok: false, text: "测试失败", textEn: "Test failed" });
        } finally {
          setRelayBusy(false);
        }
      };

      React.useEffect(() => {
        if (sharedHist && sharedHist.health) return;
        if (!canServerCall()) return;
        let alive = true;
        host.server.call("health").then((res) => { if (alive && res) setDirectHealth(res); }).catch(() => {});
        return () => { alive = false; };
      }, [sharedHist]);

      React.useEffect(() => {
        loadRelays();
      }, [loadRelays]);

      const healthInfo = (sharedHist && sharedHist.health) || directHealth;
      const healthView = formatHealthSummary(healthInfo, t);
      const makeSwitch = (checked, onToggle) =>
        ui.Switch
          ? h(ui.Switch, { checked, onCheckedChange: (val) => onToggle(!!val) })
          : h("input", { type: "checkbox", checked, onChange: (ev) => onToggle(!!(ev && ev.target && ev.target.checked)) });

      const styles = makeSettingsStyles();
      const { btnStyle, primaryBtnStyle, dangerBtnStyle, inputStyle, fieldLbl, badgeStyle } = styles;
      const field = (label, ctrl) => h("label", { style: { display: "flex", flexDirection: "column", minWidth: 0 } }, h("span", { style: fieldLbl }, label), ctrl);
      const patchDraft = (patch) => setDraft((prev) => ({ ...(prev || emptyRelayDraft()), ...patch }));

      const runTest = async (target, labelPrefix) => {
        if (!canServerCall()) return;
        setRelayBusy(true);
        setRelayMsg({ ok: null, text: t("测试中…", "Testing…"), textEn: "Testing…" });
        try {
          const res = await host.server.call("relayTest", target);
          const zhTxt = (labelPrefix ? labelPrefix + " · " : "") + ((res && res.message) || "测试失败");
          const enTxt = (labelPrefix ? labelPrefix + " · " : "") + ((res && (res.messageEn || res.message)) || "Test failed");
          setRelayMsg({ ok: !!(res && res.ok), text: zhTxt, textEn: enTxt });
        } catch {
          setRelayMsg({ ok: false, text: "测试失败，请检查采集服务", textEn: "Test failed — check collector service" });
        } finally {
          setRelayBusy(false);
        }
      };

      const runDetect = async (target) => {
        if (!canServerCall()) return;
        setRelayBusy(true);
        setRelayMsg({ ok: null, text: t("探测中…", "Detecting…"), textEn: "Detecting…" });
        try {
          const res = await host.server.call("relayDetect", target);
          if (res && res.ok) {
            patchDraft({
              protocol: res.protocol || draft.protocol,
              ...(res.unit ? { unit: res.unit } : {}),
              ...(res.quotaPerUnit ? { quotaPerUnit: String(res.quotaPerUnit) } : {}),
            });
            setRelayMsg({ ok: true, text: res.message || "已识别", textEn: res.messageEn || res.message || "Detected" });
          } else {
            setRelayMsg({ ok: false, text: (res && res.message) || "探测失败", textEn: (res && (res.messageEn || res.message)) || "Detect failed" });
          }
        } catch {
          setRelayMsg({ ok: false, text: "探测失败", textEn: "Detect failed" });
        } finally {
          setRelayBusy(false);
        }
      };

      const runRetry = async (item) => {
        if (!canServerCall()) return;
        setRelayBusy(true);
        setRelayMsg({ ok: null, text: t("重试中…", "Retrying…"), textEn: "Retrying…" });
        try {
          const res = await host.server.call("relayRetry", { slug: item.slug });
          const ok = !!(res && res.ok);
          setRelayMsg({ ok, text: item.label + " · " + ((res && res.message) || "重试完成"), textEn: item.label + " · " + ((res && (res.messageEn || res.message)) || "Retried") });
          loadRelays();
          fetchSharedHistory();
        } catch {
          setRelayMsg({ ok: false, text: "重试失败", textEn: "Retry failed" });
        } finally {
          setRelayBusy(false);
        }
      };

      const runExport = async () => {
        if (!canServerCall()) return;
        setRelayBusy(true);
        try {
          const tpl = await host.server.call("relaysExport");
          const jsonStr = JSON.stringify(tpl || { schemaVersion: 1, relays: [] }, null, 2);
          setTemplateText(jsonStr);
          setRelayMsg({ ok: true, text: "已生成脱敏模板（零密钥）", textEn: "Sanitized template ready (no secrets)" });
        } catch {
          setRelayMsg({ ok: false, text: "导出失败", textEn: "Export failed" });
        } finally {
          setRelayBusy(false);
        }
      };

      const runImport = async () => {
        if (!canServerCall() || !templateText) return;
        setRelayBusy(true);
        try {
          const res = await host.server.call("relaysImport", { template: templateText });
          if (res && res.ok) {
            if (Array.isArray(res.relays)) setRelayItems(res.relays);
            setTemplateText(null);
            setRelayMsg({ ok: true, text: `已导入 ${res.added || 0} 条（跳过 ${res.skipped || 0}）`, textEn: `Imported ${res.added || 0} (skipped ${res.skipped || 0})` });
            fetchSharedHistory();
          } else {
            setRelayMsg({ ok: false, text: (res && res.error) || "导入失败", textEn: (res && (res.errorEn || res.error)) || "Import failed" });
          }
        } catch {
          setRelayMsg({ ok: false, text: "导入失败", textEn: "Import failed" });
        } finally {
          setRelayBusy(false);
        }
      };

      const moveRelayOrder = (slug, delta) => {
        const base = relayItems.map((x) => x.slug);
        const cur = relayOrder.length ? [...relayOrder.filter((s) => base.includes(s)), ...base.filter((s) => !relayOrder.includes(s))] : base;
        const idx = cur.indexOf(slug);
        const tgt = idx + delta;
        if (idx < 0 || tgt < 0 || tgt >= cur.length) return;
        const next = [...cur];
        const [mv] = next.splice(idx, 1);
        next.splice(tgt, 0, mv);
        writeRawPref("relayOrder", next);
      };

      const runSave = async () => {
        if (!canServerCall() || !draft) return;
        setRelayBusy(true);
        try {
          const payload = {
            id: draft.id, label: draft.label, baseURL: draft.baseURL, protocol: draft.protocol, carrier: draft.carrier,
            apiKeyEnv: draft.authMode === "env" ? draft.apiKeyEnv : "",
            secretRef: draft.authMode === "secret" ? draft.secretRef : "",
            secretValue: draft.authMode === "secret" ? draft.secretValue : "",
            userId: draft.userId,
            quotaPerUnit: draft.quotaPerUnit ? Number(draft.quotaPerUnit) : undefined,
            unit: draft.unit, endpoint: draft.endpoint, balancePath: draft.balancePath,
            totalPath: draft.totalPath, usedPath: draft.usedPath,
            divisor: draft.divisor ? Number(draft.divisor) : undefined,
            warnBelow: draft.warnBelow !== "" ? Number(draft.warnBelow) : undefined,
            hotBelow: draft.hotBelow !== "" ? Number(draft.hotBelow) : undefined,
            budgetTotal: draft.budgetTotal !== "" ? Number(draft.budgetTotal) : undefined,
            budgetStart: draft.budgetStart || "",
            budgetProvider: draft.budgetProvider || "all",
            budgetCycle: draft.budgetCycle === "monthly" ? "monthly" : "none",
            budgetResetDay: draft.budgetResetDay !== "" ? Number(draft.budgetResetDay) : 1,
            budgetCalibratedBalance: draft.budgetCalibratedBalance !== "" ? Number(draft.budgetCalibratedBalance) : undefined,
            budgetCalibratedAt: draft.budgetCalibratedBalance !== "" ? (draft.budgetCalibratedAt || "") : "",
            headers: parseHeadersText(draft.headersText),
          };
          const res = await host.server.call("relaySave", payload);
          if (res && res.ok) {
            if (Array.isArray(res.relays)) setRelayItems(res.relays);
            setDraft(null);
            setRelayMsg({ ok: true, text: "已保存", textEn: "Saved" });
            fetchSharedHistory();
          } else {
            setRelayMsg({ ok: false, text: (res && res.error) || "保存失败", textEn: (res && (res.errorEn || res.error)) || "Save failed" });
          }
        } catch {
          setRelayMsg({ ok: false, text: "保存失败", textEn: "Save failed" });
        } finally {
          setRelayBusy(false);
        }
      };

      const runDelete = async (slug) => {
        if (!canServerCall()) return;
        setRelayBusy(true);
        try {
          const res = await host.server.call("relayDelete", { slug });
          if (res && res.ok && Array.isArray(res.relays)) {
            setRelayItems(res.relays);
            setRelayMsg({ ok: true, text: "已删除", textEn: "Deleted" });
            fetchSharedHistory();
          }
        } catch {} finally {
          setRelayBusy(false);
        }
      };

      const runScan = async () => {
        if (!canServerCall()) return;
        setRelayBusy(true);
        try {
          const res = await host.server.call("scanLocalSources");
          setScanResults(Array.isArray(res && res.candidates) ? res.candidates : []);
        } catch {
          setScanResults([]);
        } finally {
          setRelayBusy(false);
        }
      };

      const rows = [];
      if (ui.Row) {
        rows.push(
          h(ui.Row, {
            key: "langPref",
            title: t("界面语言", "Interface Language"),
            description: t("默认自动跟随 T3 Code 语言实时切换；也可手动锁定中文或 English，或在顶栏 ⋯ 菜单一键秒切。", "Automatically follows T3 Code language by default; override here or toggle anytime via the ⋯ menu."),
            control: h("select", {
              "aria-label": t("界面语言", "Interface Language"),
              style: { ...inputStyle, width: "136px", height: "28px" },
              value: langPref,
              onChange: (ev) => writeRawPref("langPref", ev.target.value),
            },
            h("option", { value: "auto" }, t("跟随 T3 Code", "Follow T3 Code")),
            h("option", { value: "zh" }, "简体中文"),
            h("option", { value: "en" }, "English")),
          }),
          h(ui.Row, {
            key: "pos",
            title: t("额度面板位置", "Panel Position"),
            description: t("以接入的 Agent 为载体固定在右侧会话详情卡最底部；点击顶栏 ⋯ 可切换剩余/已用、语言、趋势或勾选显示项目。", "Anchored to the bottom of the right thread details card by carrier Agent; use ⋯ to toggle left/used, language, trends, or visible items."),
            control: h("span", { style: { fontSize: "12px", opacity: 0.85, whiteSpace: "nowrap" } }, t("右侧底部（已锁定）", "Right bottom (locked)")),
          }),
          h(ui.Row, {
            key: "health",
            title: t("本地采集状态", "Local Collector"),
            description: t("只读检测 ~/.t3/dsh-go-quota 后台采样与多中转健康状况（不暴露路由或密钥）。", "Read-only health check for the local quota collector (no routes or secrets exposed)."),
            control: h("span", { style: { fontSize: "12px", fontWeight: 500, color: healthView.color, whiteSpace: "nowrap" } }, healthView.text),
          }),
          h(ui.Row, {
            key: "compactBar",
            title: t("紧凑收起模式", "Compact Pill Bar"),
            description: t("收起时仅显示极简图标与数值胶囊条，点击展开完整明细。", "Collapse the summary bar into a slim icon + number pill row."),
            control: makeSwitch(compactBar, (v) => writeRawPref("compactBar", v)),
          }),
          h(ui.Row, {
            key: "summaryRing",
            title: t("摘要圆环视图", "Ring Summary Gauges"),
            description: t("收起态切换为品牌矢量进度圆环（默认关闭，使用迷你横条）；也可在顶栏 ⋯ 菜单中随时切换。", "Switch the collapsed summary card to vector brand progress rings (default off, slim bars); also toggleable via the ⋯ menu."),
            control: makeSwitch(summaryStyle === "ring", (v) => writeRawPref("summaryStyle", v ? "ring" : "bar")),
          }),
          h(ui.Row, {
            key: "hideZero",
            title: t("折叠 0% 项", "Hide 0% placeholders"),
            description: t("隐藏同一渠道下未使用的 0% 占位窗口（不影响附带池开关）。", "Hide unused 0% placeholder windows (independent of the extra pools toggle)."),
            control: makeSwitch(hideZero, (v) => writeRawPref("hideZero", v)),
          }),
          h(ui.Row, {
            key: "showAuxEnabled",
            title: t("显示附带额度池", "Show Extra Pools"),
            description: t("默认开启并收起在 Antigravity 右侧箭头中；点击箭头展开查看 Claude / GPT 附带池，关闭则隐藏箭头。", "Enabled and folded behind a quiet chevron on Antigravity; click to inspect Claude / GPT, or disable to hide."),
            control: makeSwitch(showAux, (v) => writeRawPref("showAuxEnabled", v)),
          }),
          h(ui.Row, {
            key: "lowBalanceFirst",
            title: t("低余额优先排序", "Sort Low Balance First"),
            description: t("开启后余额分组自动将告急或最低余额来源排在最前。", "Automatically float empty or lowest-balance sources to the top of Balances."),
            control: makeSwitch(lowBalanceFirst, (v) => writeRawPref("lowBalanceFirst", v)),
          }),
          h(ui.Row, {
            key: "notifyLowQuota",
            title: t("低额度桌面提醒", "Low-Quota Alerts"),
            description: t("主力池剩余 ≤ 10% 或余额触及红线时，每重置周期仅发一次桌面通知（默认关闭）。", "Send at most one desktop alert per reset cycle when a main pool drops ≤ 10% or a balance hits critical (default off)."),
            control: makeSwitch(notifyLowQuota, (v) => writeRawPref("notifyLowQuota", v)),
          }),
          h(ui.Row, {
            key: "traySummary",
            title: t("托盘常驻摘要", "System Tray Summary"),
            description: t("在系统任务栏/菜单栏显示最低剩余百分比环形图标，最小化窗口也能随时查看（默认关闭）。", "Show a compact ring icon with the lowest remaining % in the system tray / menu bar (default off)."),
            control: makeSwitch(traySummary, (v) => writeRawPref("traySummary", v)),
          }),
          h(ui.Row, {
            key: "webhookAlert",
            title: t("Webhook 告警推送", "Webhook Alerts"),
            description: webhookInfo.configured
              ? t(`已加密保存 · ${webhookInfo.host}（自动适配飞书/企微/Discord/Slack/通用 JSON）`, `Encrypted · ${webhookInfo.host} (Feishu/WeCom/Discord/Slack/JSON)`)
              : t("可选：输入 HTTPS Webhook 地址加密存至本机凭据库，低额度时同步推送。", "Optional: store an HTTPS Webhook URL in your OS secret vault for low-quota alerts."),
            control: h("div", { style: { display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center", justifyContent: "flex-end" } },
              h("input", {
                type: "password",
                "aria-label": t("Webhook 地址", "Webhook URL"),
                placeholder: webhookInfo.configured ? t("留空保持原地址", "Leave blank to keep") : "https://...",
                style: { ...inputStyle, width: "168px", height: "26px" },
                value: webhookInput,
                onChange: (ev) => setWebhookInput(ev.target.value),
              }),
              h("button", { type: "button", style: primaryBtnStyle, disabled: relayBusy || !webhookInput.trim(), onClick: () => saveWebhook(webhookInput) }, t("保存", "Save")),
              webhookInfo.configured ? h("button", { type: "button", style: btnStyle, disabled: relayBusy, onClick: testWebhook }, t("测试", "Test")) : null,
              webhookInfo.configured ? h("button", { type: "button", style: dangerBtnStyle, disabled: relayBusy, onClick: () => saveWebhook("") }, t("清除", "Clear")) : null,
              webhookMsg ? h("span", { style: { fontSize: "11px", color: webhookMsg.ok ? "#22a06b" : "#cf4b58" } }, isEn ? (webhookMsg.textEn || webhookMsg.text) : webhookMsg.text) : null
            ),
          }),
          h(ui.Row, {
            key: "projectLinks",
            title: t("项目与文档", "Project & Links"),
            description: t("查看源码、在线演示或提交问题与协议适配请求。", "Source repository, live preview, and issue tracker."),
            control: h("div", { style: { display: "flex", gap: "10px", fontSize: "11.5px", whiteSpace: "nowrap" } },
              h("a", { href: "https://github.com/lxwxy62-design/t3code-quota-panel", target: "_blank", rel: "noreferrer", style: { color: "#4e6dd8", textDecoration: "none" } }, "GitHub"),
              h("a", { href: "https://lxwxy62-design.github.io/t3code-quota-panel/docs/demo.html", target: "_blank", rel: "noreferrer", style: { color: "#4e6dd8", textDecoration: "none" } }, t("演示", "Demo")),
              h("a", { href: "https://github.com/lxwxy62-design/t3code-quota-panel/issues", target: "_blank", rel: "noreferrer", style: { color: "#4e6dd8", textDecoration: "none" } }, t("反馈", "Issues"))
            ),
          }),
          h(ui.Row, {
            key: "copilotProbe",
            title: t("探测 GitHub Copilot", "GitHub Copilot Probe"),
            description: t("自动只读检测 gh CLI 登录的 Copilot 月度 Premium Requests 额度；无配额时静默跳过。", "Read-only check via gh CLI for Copilot monthly Premium Requests; silently skipped when absent or unquoted."),
            control: makeSwitch(copilotProbe, (v) => {
              setCopilotProbe(v);
              if (canServerCall()) host.server.call("configSet", { copilotProbe: v }).catch(() => {});
            }),
          })
        );

        for (const entry of catalog) {
          const visible = !hiddenNames.includes(entry.name) && !hiddenNames.includes(entry.key);
          const dispName = entry.key === "balances" ? t("余额", "Balances") : entry.name;
          rows.push(
            h(ui.Row, {
              key: "show:" + entry.name,
              title: t("显示 " + dispName, "Show " + dispName),
              description: t("控制摘要栏、展开明细与趋势分析是否显示 " + dispName + "。", "Toggle " + dispName + " across summary bar, details, and trends."),
              control: makeSwitch(visible, (nextVisible) => {
                const next = nextVisible ? hiddenNames.filter((x) => x !== entry.name && x !== entry.key) : [...new Set([...hiddenNames, entry.name])];
                writeRawPref("hiddenNames", next);
              }),
            })
          );
          for (const ch of entry.channels || []) {
            if (ch.aux) continue;
            const chVisible = visible && !hiddenChannels.includes(ch.filterKey);
            rows.push(
              h(ui.Row, {
                key: "showCh:" + ch.filterKey,
                title: t("  └ " + dispName + " · " + ch.name, "  └ " + dispName + " · " + ch.name),
                description: t("单独控制该子渠道或中转是否显示。", "Toggle this sub-channel or relay independently."),
                control: makeSwitch(chVisible, (nextVisible) => {
                  if (nextVisible) {
                    writeRawPref("hiddenChannels", hiddenChannels.filter((x) => x !== ch.filterKey));
                    if (!visible) writeRawPref("hiddenNames", hiddenNames.filter((x) => x !== entry.name && x !== entry.key));
                  } else {
                    writeRawPref("hiddenChannels", [...new Set([...hiddenChannels, ch.filterKey])]);
                  }
                }),
              })
            );
          }
        }

        const relayRows = [
          h(ui.Row, {
            key: "relayActions",
            title: t("管理余额与中转来源", "Manage Balances & Relays"),
            description: t("Windows 用 DPAPI、macOS 用 Keychain、Linux 用 Secret Service（回退 0600），密钥绝不写入 relays.json。", "Uses DPAPI (Windows), Keychain (macOS), or Secret Service / 0600 (Linux); secrets never enter relays.json."),
            control: h("div", { style: { display: "flex", gap: "6px", flexWrap: "wrap" } },
              h("button", { type: "button", style: primaryBtnStyle, disabled: relayBusy, onClick: () => { setRelayMsg(null); setDraft(emptyRelayDraft()); } }, t("添加", "Add")),
              h("button", { type: "button", style: btnStyle, disabled: relayBusy, onClick: runScan }, t("扫描", "Scan")),
              h("button", { type: "button", style: btnStyle, disabled: relayBusy, onClick: runExport }, t("导出", "Export")),
              h("button", { type: "button", style: btnStyle, disabled: relayBusy, onClick: () => { setRelayMsg(null); setTemplateText(templateText === null ? '{\n  "schemaVersion": 1,\n  "relays": []\n}' : null); } }, t("导入", "Import"))
            ),
          }),
        ];
        if (templateText !== null) {
          relayRows.push(
            h("div", { key: "templatePanel", style: { display: "flex", flexDirection: "column", gap: "6px", padding: "10px", borderRadius: "9px", border: "1px solid var(--border, rgba(128,128,128,0.26))", background: "rgba(128,128,128,0.04)" } },
              h("textarea", { "aria-label": t("脱敏配置模板", "Sanitized relay template"), rows: 6, style: { ...inputStyle, height: "auto", padding: "8px", fontFamily: "monospace", fontSize: "11px" }, value: templateText, onChange: (ev) => setTemplateText(ev.target.value) }),
              h("div", { style: { display: "flex", gap: "6px", justifyContent: "flex-end" } },
                h("button", { type: "button", style: primaryBtnStyle, disabled: relayBusy, onClick: runImport }, t("应用", "Apply")),
                h("button", { type: "button", style: btnStyle, onClick: () => setTemplateText(null) }, t("取消", "Cancel"))
              )
            )
          );
        }
        if (relayMsg && (relayMsg.text || relayMsg.textEn)) {
          const bg = relayMsg.ok === true ? "rgba(34,160,107,0.12)" : (relayMsg.ok === false ? "rgba(207,75,88,0.12)" : "rgba(128,128,128,0.10)");
          const fg = relayMsg.ok === true ? "#22a06b" : (relayMsg.ok === false ? "#cf4b58" : "inherit");
          relayRows.push(h("div", { key: "relayMsg", role: "status", style: { fontSize: "11.5px", padding: "6px 10px", margin: "4px 0", borderRadius: "7px", background: bg, color: fg, fontWeight: 500 } }, isEn ? (relayMsg.textEn || relayMsg.text) : relayMsg.text));
        }
        const sortedRelayItems = relayOrder.length
          ? [...relayItems].sort((a, b) => {
              const ia = relayOrder.indexOf(a.slug), ib = relayOrder.indexOf(b.slug);
              return (ia >= 0 ? ia : 999) - (ib >= 0 ? ib : 999);
            })
          : relayItems;
        for (const item of sortedRelayItems) {
          const carrierTxt = item.carrier === "balances" ? t("余额分组", "Balances") : (item.carrier === "standalone" ? t("独立卡片", "Standalone") : item.carrier);
          const latTxt = item.lastMetric && item.lastMetric.latencyMs > 0 ? `${item.lastMetric.latencyMs}ms` : "";
          const errInfo = formatRelayError(item.lastError, t);
          const errBadge = errInfo
            ? h("span", {
                className: "relay-err-pill",
                style: {
                  display: "inline-block", padding: "1px 6px", borderRadius: "99px", fontSize: "10px", fontWeight: 600, marginLeft: "6px",
                  background: errInfo.hot ? "rgba(207,75,88,0.12)" : "rgba(204,132,36,0.14)",
                  color: errInfo.hot ? "#cf4b58" : "#9a5d00",
                },
              }, errInfo.text)
            : null;
          relayRows.push(
            h(ui.Row, {
              key: "relay:" + item.slug,
              title: h("span", { style: { display: "inline-flex", alignItems: "center", flexWrap: "wrap" } }, h("span", { style: badgeStyle }, item.protocol), item.label, errBadge),
              description: [item.host === "local" ? t("本地预算账本", "Local budget ledger") : item.host, carrierTxt, latTxt].filter(Boolean).join(" · "),
              control: h("div", { style: { display: "flex", gap: "4px", flexWrap: "wrap" } },
                h("button", { type: "button", style: { ...btnStyle, padding: "0 6px" }, title: t("上移", "Move up"), onClick: () => moveRelayOrder(item.slug, -1) }, "↑"),
                h("button", { type: "button", style: { ...btnStyle, padding: "0 6px" }, title: t("下移", "Move down"), onClick: () => moveRelayOrder(item.slug, 1) }, "↓"),
                errInfo ? h("button", { type: "button", style: btnStyle, disabled: relayBusy, onClick: () => runRetry(item) }, t("重试", "Retry")) : null,
                h("button", { type: "button", style: btnStyle, disabled: relayBusy, onClick: () => runTest(item, item.label) }, t("测试", "Test")),
                h("button", { type: "button", style: btnStyle, disabled: relayBusy, onClick: () => {
                  setRelayMsg(null);
                  setDraft({
                    id: item.slug, label: item.label, baseURL: item.baseURL, protocol: item.protocol || "auto",
                    carrier: item.carrier || "balances", authMode: item.secretRef && !item.apiKeyEnv ? "secret" : "env",
                    apiKeyEnv: item.apiKeyEnv || "", secretValue: "", secretRef: item.secretRef || "",
                    userId: item.userId || "", quotaPerUnit: String(item.quotaPerUnit || 500000),
                    unit: item.unit || "", endpoint: item.endpoint || "/api/balance",
                    balancePath: item.balancePath || "data.balance", totalPath: item.totalPath || "",
                    usedPath: item.usedPath || "", divisor: String(item.divisor || 1),
                    warnBelow: item.warnBelow != null ? String(item.warnBelow) : "",
                    hotBelow: item.hotBelow != null ? String(item.hotBelow) : "",
                    budgetTotal: item.budgetTotal != null ? String(item.budgetTotal) : "50",
                    budgetStart: item.budgetStart || "",
                    budgetProvider: item.budgetProvider || "all",
                    budgetCycle: item.budgetCycle === "monthly" ? "monthly" : "none",
                    budgetResetDay: String(item.budgetResetDay || 1),
                    budgetCalibratedBalance: item.budgetCalibratedBalance != null ? String(item.budgetCalibratedBalance) : "",
                    budgetCalibratedAt: item.budgetCalibratedAt || "",
                    headersText: formatHeadersText(item.headers),
                  });
                } }, t("编辑", "Edit")),
                h("button", { type: "button", style: dangerBtnStyle, disabled: relayBusy, onClick: () => runDelete(item.slug) }, t("删除", "Delete"))
              ),
            })
          );
        }
        if (Array.isArray(scanResults)) {
          if (!scanResults.length) {
            relayRows.push(h("div", { key: "scanEmpty", style: { fontSize: "11.5px", opacity: 0.72, padding: "4px 2px" } }, t("未发现新的本机配置来源。", "No new local sources found.")));
          } else {
            for (const cand of scanResults) {
              relayRows.push(
                h(ui.Row, {
                  key: "scan:" + cand.source + ":" + cand.host + ":" + cand.apiKeyEnv,
                  title: cand.label + (cand.alreadyAdded ? t("（已接入）", " (added)") : ""),
                  description: [cand.source, cand.host, cand.apiKeyEnv || t("需补密钥", "needs key")].filter(Boolean).join(" · "),
                  control: h("button", { type: "button", style: btnStyle, onClick: () => {
                    setRelayMsg(null);
                    setDraft({ ...emptyRelayDraft(), id: cand.id, label: cand.label, baseURL: cand.baseURL, protocol: cand.protocol || "auto", authMode: cand.apiKeyEnv ? "env" : "secret", apiKeyEnv: cand.apiKeyEnv || "" });
                  } }, t("导入", "Import")),
                })
              );
            }
          }
        }
        if (draft) {
          relayRows.push(renderRelayDraftForm({
            h, t, styles, field, draft, patchDraft, relayBusy, runDetect, runTest, runSave, setDraft,
          }));
        }

        if (ui.Section) {
          return [
            h(ui.Section, { key: "main", title: t("显示与功能", "Display & Diagnostics") }, ...rows),
            h(ui.Section, { key: "relays", title: t("中转与官方余额", "Relays & Official Balances") }, ...relayRows),
          ];
        }
        return h("div", { style: { display: "flex", flexDirection: "column", gap: "8px" } }, ...rows, ...relayRows);
      }
      return h("div", { style: { display: "flex", flexDirection: "column", gap: "6px" } },
        h("div", null, t("额度面板位置：右侧底部（已锁定）", "Panel position: right bottom (locked)"))
      );
    };
  }
