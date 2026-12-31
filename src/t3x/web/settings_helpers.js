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

  function formatRelayError(err, t) {
    if (!err || typeof err !== "object") return null;
    const st = Number(err.status || 0);
    const code = String(err.code || "");
    if (st === 401 || code === "invalid_key") return { text: t("401 密钥无效 · 退避中", "401 Invalid key · paused"), hot: true };
    if (st === 403 || code === "forbidden") return { text: t("403 权限不足 · 退避中", "403 Forbidden · paused"), hot: true };
    if (st === 429 || code === "rate_limited") return { text: t("429 限流 · 退避中", "429 Rate limited · paused"), hot: false };
    if (st === 404 || code === "not_found") return { text: t("404 接口不存在 · 退避中", "404 Not found · paused"), hot: false };
    return { text: t("暂不可达 · 退避中", "Unreachable · paused"), hot: false };
  }

  function makeSettingsStyles() {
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
    return { btnStyle, primaryBtnStyle, dangerBtnStyle, inputStyle, fieldLbl, badgeStyle };
  }
