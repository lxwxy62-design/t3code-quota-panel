  const RELAY_PRESETS = [
    { id: "newapi", label: "New-API 令牌", en: "New-API Token", baseURL: "", unit: "$", carrier: "balances" },
    { id: "newapi-user", label: "New-API 账户", en: "New-API Account", baseURL: "", unit: "$", quotaPerUnit: 500000, carrier: "balances" },
    { id: "litellm", label: "LiteLLM 网关", en: "LiteLLM Proxy", baseURL: "", unit: "$", carrier: "balances" },
    { id: "openai_org", label: "OpenAI 组织账单", en: "OpenAI Org Costs", baseURL: "https://api.openai.com", apiKeyEnv: "OPENAI_ADMIN_KEY", unit: "$", carrier: "balances" },
    { id: "anthropic_org", label: "Anthropic 组织账单", en: "Anthropic Org Cost", baseURL: "https://api.anthropic.com", apiKeyEnv: "ANTHROPIC_ADMIN_KEY", unit: "$", carrier: "balances" },
    { id: "budget", label: "预算账本", en: "Budget Ledger", baseURL: "", unit: "$", carrier: "balances", budgetTotal: "50" },
    { id: "openrouter", label: "OpenRouter", en: "OpenRouter", baseURL: "https://openrouter.ai/api/v1", apiKeyEnv: "OPENROUTER_API_KEY", unit: "$", carrier: "balances" },
    { id: "deepseek", label: "DeepSeek", en: "DeepSeek", baseURL: "https://api.deepseek.com", apiKeyEnv: "DEEPSEEK_API_KEY", unit: "¥", carrier: "balances" },
    { id: "siliconflow", label: "硅基流动", en: "SiliconFlow", baseURL: "https://api.siliconflow.cn", apiKeyEnv: "SILICONFLOW_API_KEY", unit: "¥", carrier: "balances" },
    { id: "kimi", label: "Kimi", en: "Kimi", baseURL: "https://api.moonshot.cn", apiKeyEnv: "MOONSHOT_API_KEY", unit: "¥", carrier: "balances" },
    { id: "glm", label: "GLM", en: "GLM", baseURL: "https://open.bigmodel.cn/api/paas/v4", apiKeyEnv: "GLM_API_KEY", unit: "¥", carrier: "balances" },
    { id: "qwen", label: "Qwen", en: "Qwen", baseURL: "https://dashscope.aliyuncs.com/compatible-mode/v1", apiKeyEnv: "DASHSCOPE_API_KEY", unit: "¥", carrier: "balances" },
    { id: "minimax", label: "MiniMax", en: "MiniMax", baseURL: "https://api.minimax.chat", apiKeyEnv: "MINIMAX_API_KEY", unit: "¥", carrier: "balances" },
    { id: "custom", label: "自定义 JSON", en: "Custom JSON", baseURL: "", unit: "$", carrier: "balances", endpoint: "/api/balance", balancePath: "data.balance", divisor: 1 },
  ];

  function parseHeadersText(text) {
    const out = {};
    const lines = String(text || "").split(/\r?\n/).slice(0, 4);
    for (const line of lines) {
      const idx = line.indexOf(":");
      if (idx <= 0) continue;
      const k = line.slice(0, idx).trim();
      const v = line.slice(idx + 1).trim();
      if (k && v && /^[A-Za-z0-9-]+$/.test(k)) out[k] = v;
    }
    return out;
  }

  function formatHeadersText(obj) {
    if (!obj || typeof obj !== "object") return "";
    return Object.entries(obj).map(([k, v]) => `${k}: ${v}`).join("\n");
  }

  function localHhMm(ms) {
    const d = new Date(ms);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }

  function emptyRelayDraft() {
    return {
      id: "",
      label: "",
      baseURL: "",
      protocol: "newapi",
      carrier: "balances",
      authMode: "env",
      apiKeyEnv: "",
      secretValue: "",
      secretRef: "",
      userId: "",
      quotaPerUnit: "500000",
      unit: "$",
      endpoint: "/api/balance",
      balancePath: "data.balance",
      totalPath: "",
      usedPath: "",
      divisor: "1",
      warnBelow: "",
      hotBelow: "",
      budgetTotal: "50",
      budgetStart: "",
      budgetProvider: "all",
      budgetCycle: "none",
      budgetResetDay: "1",
      budgetCalibratedBalance: "",
      budgetCalibratedAt: "",
      headersText: "",
    };
  }

  function formatHealthSummary(health, t) {
    if (!health || typeof health !== "object") {
      return { text: t("暂未连接本地采集服务", "Local collector unavailable"), color: "var(--muted-foreground, #8a8792)" };
    }
    const timeStr = health.statusAt ? localHhMm(health.statusAt) : "";
    const srcCount = Array.isArray(health.sources) ? health.sources.length : 0;
    const relayCount = Number.isFinite(health.relayCount) ? health.relayCount : 0;
    const vaultTag = health.vaultBackend ? ` · ${health.vaultBackend.toUpperCase()}` : "";
    if (health.staleFallback && health.staleFallback.length) {
      return { text: t(`降级缓存 · ${health.staleFallback.length} 源瞬断` + (timeStr ? ` · ${timeStr}` : "") + vaultTag, `Fallback · ${health.staleFallback.length} transient` + (timeStr ? ` · ${timeStr}` : "") + vaultTag), color: "#d8890e" };
    }
    if (health.stale || !health.ok) {
      return { text: t(`数据偏旧` + (timeStr ? ` · 上次 ${timeStr}` : "") + vaultTag, `Stale` + (timeStr ? ` · last ${timeStr}` : "") + vaultTag), color: "#d8890e" };
    }
    return { text: t(`在线 · ${srcCount} 源` + (relayCount ? ` · ${relayCount} 中转` : "") + (timeStr ? ` · ${timeStr}` : "") + vaultTag, `Online · ${srcCount} src` + (relayCount ? ` · ${relayCount} relay` : "") + (timeStr ? ` · ${timeStr}` : "") + vaultTag), color: "#22a06b" };
  }

  function QuotaSettings(props) {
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
    const catalog = useKnownCatalog();
    const sharedHist = useSharedHistory();
    const [directHealth, setDirectHealth] = React.useState(null);
    const [relayItems, setRelayItems] = React.useState([]);
    const [copilotProbe, setCopilotProbe] = React.useState(true);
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
    }, []);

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

    const btnStyle = {
      height: "26px", padding: "0 10px", borderRadius: "7px", fontSize: "11.5px", fontWeight: 500,
      border: "1px solid var(--border, rgba(128,128,128,0.28))", background: "transparent",
      color: "inherit", cursor: "pointer", whiteSpace: "nowrap",
    };
    const primaryBtnStyle = { ...btnStyle, background: "#4e6dd8", borderColor: "#4e6dd8", color: "#ffffff" };
    const dangerBtnStyle = { ...btnStyle, color: "#cf4b58", borderColor: "rgba(207,75,88,0.35)" };
    const inputStyle = {
      width: "100%", height: "30px", padding: "0 9px", borderRadius: "7px", fontSize: "12px",
      border: "1px solid var(--border, rgba(128,128,128,0.28))", background: "transparent",
      color: "inherit", boxSizing: "border-box",
    };
    const fieldLbl = { fontSize: "11px", opacity: 0.72, marginBottom: "2px", display: "block" };
    const badgeStyle = {
      display: "inline-block", padding: "1px 6px", borderRadius: "99px", fontSize: "10px", fontWeight: 600,
      background: "rgba(78,109,216,0.12)", color: "#4e6dd8", marginRight: "6px",
    };
    const field = (label, ctrl) => h("label", { style: { display: "flex", flexDirection: "column", minWidth: 0 } }, h("span", { style: fieldLbl }, label), ctrl);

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

    const patchDraft = (patch) => setDraft((prev) => ({ ...(prev || emptyRelayDraft()), ...patch }));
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
      const formatRelayError = (err) => {
        if (!err || typeof err !== "object") return null;
        const st = Number(err.status || 0);
        const code = String(err.code || "");
        if (st === 401 || code === "invalid_key") return { text: t("401 密钥无效 · 退避中", "401 Invalid key · paused"), hot: true };
        if (st === 403 || code === "forbidden") return { text: t("403 权限不足 · 退避中", "403 Forbidden · paused"), hot: true };
        if (st === 429 || code === "rate_limited") return { text: t("429 限流 · 退避中", "429 Rate limited · paused"), hot: false };
        if (st === 404 || code === "not_found") return { text: t("404 接口不存在 · 退避中", "404 Not found · paused"), hot: false };
        return { text: t("暂不可达 · 退避中", "Unreachable · paused"), hot: false };
      };
      const sortedRelayItems = relayOrder.length
        ? [...relayItems].sort((a, b) => {
            const ia = relayOrder.indexOf(a.slug), ib = relayOrder.indexOf(b.slug);
            return (ia >= 0 ? ia : 999) - (ib >= 0 ? ib : 999);
          })
        : relayItems;
      for (const item of sortedRelayItems) {
        const carrierTxt = item.carrier === "balances" ? t("余额分组", "Balances") : (item.carrier === "standalone" ? t("独立卡片", "Standalone") : item.carrier);
        const latTxt = item.lastMetric && item.lastMetric.latencyMs > 0 ? `${item.lastMetric.latencyMs}ms` : "";
        const errInfo = formatRelayError(item.lastError);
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
        const isBudget = draft.protocol === "budget";
        const isNewapiUser = draft.protocol === "newapi-user";
        const isCustom = draft.protocol === "custom";
        relayRows.push(
          h("div", {
            key: "relayDraftForm",
            style: {
              display: "flex", flexDirection: "column", gap: "8px", padding: "12px", marginTop: "6px",
              borderRadius: "10px", border: "1px solid var(--border, rgba(128,128,128,0.26))",
              background: "rgba(128,128,128,0.04)",
            },
          },
          h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" } },
            field(t("协议模板", "Protocol"), h("select", {
              style: inputStyle, value: draft.protocol,
              onChange: (ev) => {
                const pid = ev.target.value;
                const preset = RELAY_PRESETS.find((x) => x.id === pid);
                patchDraft({
                  protocol: pid,
                  ...(preset && preset.baseURL && !draft.baseURL ? { baseURL: preset.baseURL } : {}),
                  ...(preset && preset.apiKeyEnv && !draft.apiKeyEnv ? { apiKeyEnv: preset.apiKeyEnv, authMode: "env" } : {}),
                  ...(preset && preset.unit != null ? { unit: preset.unit } : {}),
                  ...(preset && preset.endpoint ? { endpoint: preset.endpoint, balancePath: preset.balancePath } : {}),
                  ...(preset && preset.budgetTotal ? { budgetTotal: preset.budgetTotal } : {}),
                });
              },
            }, ...RELAY_PRESETS.map((p) => h("option", { key: p.id, value: p.id }, t(p.label, p.en))))),
            field(t("归属分组", "Group"), h("select", { style: inputStyle, value: draft.carrier, onChange: (ev) => patchDraft({ carrier: ev.target.value }) },
              h("option", { value: "balances" }, t("余额独立分组", "Balances group")),
              h("option", { value: "dsh" }, t("DSH 子渠道", "Under DSH")),
              h("option", { value: "standalone" }, t("独立卡片", "Standalone card")),
              h("option", { value: "claude" }, t("Claude 子渠道", "Under Claude")),
              h("option", { value: "codex" }, t("Codex 子渠道", "Under Codex"))
            ))
          ),
          h("div", { style: { display: "grid", gridTemplateColumns: isBudget ? "1fr 1fr" : "1fr", gap: "8px" } },
            field(t("显示名称", "Label"), h("input", { style: inputStyle, placeholder: t("如 OpenAI 预算", "e.g. OpenRouter"), value: draft.label, onChange: (ev) => patchDraft({ label: ev.target.value }) })),
            isBudget ? field(t("月预算（0=纯花费）", "Budget (0=spend only)"), h("input", { style: inputStyle, placeholder: "50", value: draft.budgetTotal, onChange: (ev) => patchDraft({ budgetTotal: ev.target.value }) })) : null
          ),
          isBudget
            ? h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" } },
                field(t("统计来源（all/codex/claude）", "Provider filter"), h("input", { style: inputStyle, placeholder: "all", value: draft.budgetProvider, onChange: (ev) => patchDraft({ budgetProvider: ev.target.value }) })),
                field(t("账期模式", "Cycle"), h("select", { style: inputStyle, value: draft.budgetCycle, onChange: (ev) => patchDraft({ budgetCycle: ev.target.value }) },
                  h("option", { value: "none" }, t("累计 / 自定义起始", "Cumulative / start date")),
                  h("option", { value: "monthly" }, t("每月自动重置", "Monthly auto-reset"))
                )),
                draft.budgetCycle === "monthly"
                  ? field(t("每月重置日（1-28）", "Reset day (1-28)"), h("input", { style: inputStyle, type: "number", min: 1, max: 28, value: draft.budgetResetDay, onChange: (ev) => patchDraft({ budgetResetDay: ev.target.value }) }))
                  : field(t("起始日期（可选 YYYY-MM-DD）", "Start date (optional)"), h("input", { style: inputStyle, placeholder: "2026-12-01", value: draft.budgetStart, onChange: (ev) => patchDraft({ budgetStart: ev.target.value }) })),
                field(t("实余校准（可选）", "Calibrate balance (opt)"), h("input", { style: inputStyle, placeholder: t("如 38.5", "e.g. 38.5"), value: draft.budgetCalibratedBalance, onChange: (ev) => patchDraft({ budgetCalibratedBalance: ev.target.value, budgetCalibratedAt: "" }) }))
              )
            : field(t("接口地址", "Base URL"), h("input", { style: inputStyle, placeholder: "https://api.example.com/v1", value: draft.baseURL, onChange: (ev) => patchDraft({ baseURL: ev.target.value }) })),
          !isBudget
            ? h("details", { style: { fontSize: "11px" } },
                h("summary", { style: { cursor: "pointer", opacity: 0.78 } }, t("自定义请求头（可选，最多 4 行 Key: Value）", "Custom headers (optional, up to 4 Key: Value lines)")),
                h("textarea", { rows: 3, placeholder: "X-API-Key: your-token", style: { ...inputStyle, height: "auto", padding: "6px 8px", marginTop: "4px", fontFamily: "monospace", fontSize: "11px" }, value: draft.headersText, onChange: (ev) => patchDraft({ headersText: ev.target.value }) })
              )
            : null,
          !isBudget
            ? h("div", { style: { display: "grid", gridTemplateColumns: "136px 1fr", gap: "8px" } },
                field(t("认证方式", "Auth mode"), h("select", { style: inputStyle, value: draft.authMode, onChange: (ev) => patchDraft({ authMode: ev.target.value }) },
                  h("option", { value: "env" }, t("环境变量名", "Env var")),
                  h("option", { value: "secret" }, t("本机加密槽", "Local secret"))
                )),
                draft.authMode === "env"
                  ? field(t("环境变量名", "Env var name"), h("input", { style: inputStyle, placeholder: "API_KEY_ENV", value: draft.apiKeyEnv, onChange: (ev) => patchDraft({ apiKeyEnv: ev.target.value }) }))
                  : field(t("密钥（DPAPI/0600）", "API Key"), h("input", { style: inputStyle, type: "password", placeholder: draft.secretRef ? t("留空保留原密钥", "Leave blank to keep") : t("输入密钥", "Enter key"), value: draft.secretValue, onChange: (ev) => patchDraft({ secretValue: ev.target.value }) }))
              )
            : null,
          isNewapiUser
            ? h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" } },
                field("New-Api-User ID", h("input", { style: inputStyle, placeholder: "1", value: draft.userId, onChange: (ev) => patchDraft({ userId: ev.target.value }) })),
                field(t("换算倍率", "Quota per unit"), h("input", { style: inputStyle, placeholder: "500000", value: draft.quotaPerUnit, onChange: (ev) => patchDraft({ quotaPerUnit: ev.target.value }) }))
              )
            : null,
          isCustom
            ? h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" } },
                field(t("相对路径", "Endpoint"), h("input", { style: inputStyle, placeholder: "/api/balance", value: draft.endpoint, onChange: (ev) => patchDraft({ endpoint: ev.target.value }) })),
                field(t("余额 JSON 路径", "balancePath"), h("input", { style: inputStyle, placeholder: "data.balance", value: draft.balancePath, onChange: (ev) => patchDraft({ balancePath: ev.target.value }) })),
                field(t("总额路径（可选）", "totalPath (opt)"), h("input", { style: inputStyle, placeholder: "data.total", value: draft.totalPath, onChange: (ev) => patchDraft({ totalPath: ev.target.value }) })),
                field(t("换算除数", "Divisor"), h("input", { style: inputStyle, placeholder: "1", value: draft.divisor, onChange: (ev) => patchDraft({ divisor: ev.target.value }) }))
              )
            : null,
          h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr 72px", gap: "8px" } },
            field(t("预警线（可选）", "Warn below"), h("input", { style: inputStyle, placeholder: "5", value: draft.warnBelow, onChange: (ev) => patchDraft({ warnBelow: ev.target.value }) })),
            field(t("告急线（可选）", "Hot below"), h("input", { style: inputStyle, placeholder: "1", value: draft.hotBelow, onChange: (ev) => patchDraft({ hotBelow: ev.target.value }) })),
            field(t("币种", "Unit"), h("input", { style: inputStyle, placeholder: "$", value: draft.unit, onChange: (ev) => patchDraft({ unit: ev.target.value }) }))
          ),
          h("div", { style: { display: "flex", gap: "6px", justifyContent: "flex-end", marginTop: "4px" } },
            !isBudget ? h("button", { type: "button", style: btnStyle, disabled: relayBusy, onClick: () => runDetect({ ...draft, apiKeyEnv: draft.authMode === "env" ? draft.apiKeyEnv : "", secretRef: draft.authMode === "secret" ? draft.secretRef : "", secretValue: draft.authMode === "secret" ? draft.secretValue : "", headers: parseHeadersText(draft.headersText) }) }, t("探测", "Detect")) : null,
            h("button", { type: "button", style: btnStyle, disabled: relayBusy, onClick: () => runTest({ ...draft, apiKeyEnv: draft.authMode === "env" ? draft.apiKeyEnv : "", secretRef: draft.authMode === "secret" ? draft.secretRef : "", secretValue: draft.authMode === "secret" ? draft.secretValue : "", headers: parseHeadersText(draft.headersText) }) }, t("测试", "Test")),
            h("button", { type: "button", style: primaryBtnStyle, disabled: relayBusy, onClick: runSave }, t("保存", "Save")),
            h("button", { type: "button", style: btnStyle, onClick: () => setDraft(null) }, t("取消", "Cancel"))
          )
        ));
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
  }
