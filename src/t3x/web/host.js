  if (typeof host === "undefined" || !host || !host.agent || typeof host.register !== "function") return;
  const React = host.React;
  const h = host.h;
  const SLOT_ATTR = "data-t3x-quota-slot";
  const ITEMS_SELECTOR = ".group\\/details-items";
  const HISTORY_POLL_MS = 60000;
  const PANEL_VERSION = "2.1.2";
  const EMPTY_ARR = [];
  const SERVER_CALL_TIMEOUT_MS = 8000;

  let knownNames = [];
  let knownCatalog = [];
  const knownNamesListeners = new Set();
  function setKnownCatalog(nextProviders) {
    const uniq = [];
    const seen = new Set();
    const cat = [];
    for (const p of nextProviders || []) {
      const name = String((p && p.displayName) || "").trim();
      const key = String((p && p.instanceId) || name).trim();
      if (!name || seen.has(name)) continue;
      seen.add(name);
      uniq.push(name);
      const chs = Array.isArray(p && p.channels) && p.channels.length
        ? p.channels.map((ch) => ({ id: String(ch.id || ch.name), filterKey: key + "::" + String(ch.id || ch.name), name: String(ch.name || ch.id), aux: false }))
        : [];
      cat.push({ key, name, channels: chs });
    }
    if (JSON.stringify(knownCatalog) === JSON.stringify(cat)) return;
    knownNames = uniq;
    knownCatalog = cat;
    for (const fn of knownNamesListeners) { try { fn(knownCatalog); } catch {} }
  }
  function useKnownCatalog() {
    const [list, setList] = React.useState(knownCatalog);
    React.useEffect(() => {
      knownNamesListeners.add(setList);
      setList(knownCatalog);
      return () => { knownNamesListeners.delete(setList); };
    }, []);
    return list;
  }

  let sharedHistory = null;
  let lastHistoryFetchAt = 0;
  const historyListeners = new Set();
  const canServerCall = () => !!(host.server && typeof host.server.call === "function");
  function callServerSafe(method, params, timeoutMs = SERVER_CALL_TIMEOUT_MS) {
    if (!canServerCall()) return Promise.reject(new Error("server unavailable"));
    let timer = null;
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(`RPC timeout: ${method}`)), timeoutMs);
    });
    return Promise.race([Promise.resolve().then(() => host.server.call(method, params)), timeout]).finally(() => {
      if (timer) clearTimeout(timer);
    });
  }
  function setSharedHistory(next) {
    sharedHistory = next || null;
    for (const fn of historyListeners) { try { fn(sharedHistory); } catch {} }
  }
  async function fetchSharedHistory() {
    if (!canServerCall()) return null;
    lastHistoryFetchAt = Date.now();
    try {
      const hData = await callServerSafe("history", { hours: 168 });
      if (hData && typeof hData === "object") setSharedHistory(hData);
      return hData;
    } catch { return null; }
  }
  let refreshInFlight = null;
  let lastManualRefreshAt = 0;
  async function performSharedRefresh() {
    if (!canServerCall()) return;
    if (refreshInFlight) return refreshInFlight;
    refreshInFlight = (async () => {
      const res = await callServerSafe("refresh");
      lastManualRefreshAt = Date.now();
      lastHistoryFetchAt = lastManualRefreshAt;
      if (res && res.history && typeof res.history === "object") setSharedHistory(res.history);
      else await fetchSharedHistory();
    })();
    try { await refreshInFlight; } finally { refreshInFlight = null; }
  }
  function useSharedHistory() {
    const [hist, setHist] = React.useState(sharedHistory);
    React.useEffect(() => {
      historyListeners.add(setHist);
      setHist(sharedHistory);
      if (canServerCall()) fetchSharedHistory();
      const id = setInterval(() => {
        if (!canServerCall()) return;
        if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
        fetchSharedHistory();
      }, HISTORY_POLL_MS);
      const onVis = () => {
        if (typeof document !== "undefined" && document.visibilityState === "visible" && canServerCall() && Date.now() - lastHistoryFetchAt > 15000) {
          fetchSharedHistory();
        }
      };
      if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
        document.addEventListener("visibilitychange", onVis);
      }
      return () => {
        historyListeners.delete(setHist);
        clearInterval(id);
        if (typeof document !== "undefined" && typeof document.removeEventListener === "function") {
          document.removeEventListener("visibilitychange", onVis);
        }
      };
    }, []);
    return hist;
  }

  function readRawPref(key, fallback) {
    if (host.storage && typeof host.storage.get === "function") {
      try {
        const v = host.storage.get(key, fallback);
        return v === undefined ? fallback : v;
      } catch {}
    }
    return fallback;
  }
  function writeRawPref(key, val) {
    if (host.storage && typeof host.storage.set === "function") {
      try { host.storage.set(key, val); } catch {}
    }
  }
  function readBoolPref(key, fallback) {
    const v = readRawPref(key, fallback);
    return typeof v === "boolean" ? v : Boolean(fallback);
  }
  function useBoolPref(key, fallback) {
    const [val, setVal] = React.useState(() => readBoolPref(key, fallback));
    React.useEffect(() => {
      setVal(readBoolPref(key, fallback));
      if (host.storage && typeof host.storage.subscribe === "function") {
        try { return host.storage.subscribe(key, () => setVal(readBoolPref(key, fallback))); } catch {}
      }
      return undefined;
    }, [key, fallback]);
    return val;
  }
  function normalizeSummaryStyle(val) {
    return val === "ring" ? "ring" : "bar";
  }
  function useSummaryStylePref() {
    const [val, setVal] = React.useState(() => normalizeSummaryStyle(readRawPref("summaryStyle", "bar")));
    React.useEffect(() => {
      setVal(normalizeSummaryStyle(readRawPref("summaryStyle", "bar")));
      if (host.storage && typeof host.storage.subscribe === "function") {
        try { return host.storage.subscribe("summaryStyle", () => setVal(normalizeSummaryStyle(readRawPref("summaryStyle", "bar")))); } catch {}
      }
      return undefined;
    }, []);
    return val;
  }
  function normalizeLangPref(val) {
    return val === "en" || val === "zh" ? val : "auto";
  }
  function useLangPref() {
    const [val, setVal] = React.useState(() => normalizeLangPref(readRawPref("langPref", "auto")));
    React.useEffect(() => {
      setVal(normalizeLangPref(readRawPref("langPref", "auto")));
      if (host.storage && typeof host.storage.subscribe === "function") {
        try { return host.storage.subscribe("langPref", () => setVal(normalizeLangPref(readRawPref("langPref", "auto")))); } catch {}
      }
      return undefined;
    }, []);
    return val;
  }
  function detectHostLangCode() {
    try {
      if (typeof host.t === "function") return host.t("中", "E") === "E" ? "en" : "zh";
    } catch {}
    try {
      const docLang = String((typeof document !== "undefined" && document.documentElement.lang) || (typeof navigator !== "undefined" && navigator.language) || "zh").toLowerCase();
      return docLang.startsWith("en") ? "en" : "zh";
    } catch {
      return "zh";
    }
  }
  function useHostLang() {
    const [code, setCode] = React.useState(detectHostLangCode);
    React.useEffect(() => {
      setCode(detectHostLangCode());
      if (typeof MutationObserver !== "function" || typeof document === "undefined" || !document.documentElement) return undefined;
      const obs = new MutationObserver(() => setCode(detectHostLangCode()));
      obs.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
      return () => obs.disconnect();
    }, []);
    return code;
  }
  function normalizeHiddenNames(val) {
    return Array.isArray(val) ? val.map((x) => String(x || "").trim()).filter(Boolean) : [];
  }
  function useHiddenNamesPref() {
    const [val, setVal] = React.useState(() => normalizeHiddenNames(readRawPref("hiddenNames", [])));
    React.useEffect(() => {
      setVal(normalizeHiddenNames(readRawPref("hiddenNames", [])));
      if (host.storage && typeof host.storage.subscribe === "function") {
        try { return host.storage.subscribe("hiddenNames", () => setVal(normalizeHiddenNames(readRawPref("hiddenNames", [])))); } catch {}
      }
      return undefined;
    }, []);
    return val;
  }
  function useHiddenChannelsPref() {
    const [val, setVal] = React.useState(() => normalizeHiddenNames(readRawPref("hiddenChannels", [])));
    React.useEffect(() => {
      setVal(normalizeHiddenNames(readRawPref("hiddenChannels", [])));
      if (host.storage && typeof host.storage.subscribe === "function") {
        try { return host.storage.subscribe("hiddenChannels", () => setVal(normalizeHiddenNames(readRawPref("hiddenChannels", [])))); } catch {}
      }
      return undefined;
    }, []);
    return val;
  }
  function useRelayOrderPref() {
    const [val, setVal] = React.useState(() => normalizeHiddenNames(readRawPref("relayOrder", [])));
    React.useEffect(() => {
      setVal(normalizeHiddenNames(readRawPref("relayOrder", [])));
      if (host.storage && typeof host.storage.subscribe === "function") {
        try { return host.storage.subscribe("relayOrder", () => setVal(normalizeHiddenNames(readRawPref("relayOrder", [])))); } catch {}
      }
      return undefined;
    }, []);
    return val;
  }
  function openNativeUsagePage() {
    try {
      if (typeof location !== "undefined" && location.hash !== "#/usage") location.hash = "#/usage";
    } catch {}
  }
  function openNativeSettingsPage() {
    try {
      if (typeof location !== "undefined" && location.hash !== "#/settings") location.hash = "#/settings";
    } catch {}
  }
  function removeAllDetailsSlots() {
    if (typeof document === "undefined") return;
    for (const node of document.querySelectorAll("[" + SLOT_ATTR + '="details"]')) {
      try { node.remove(); } catch {}
    }
  }
  function useSafeUsage(range) {
    if (host.agent && typeof host.agent.useUsage === "function") {
      try { return host.agent.useUsage(range); } catch { return null; }
    }
    return null;
  }

  function DetailsCardHost() {
    const state = host.agent.useLimits();
    const u24 = useSafeUsage("24h");
    const u7d = useSafeUsage("7d");
    const u30d = useSafeUsage("30d");
    const history = useSharedHistory();
    const hideZero = useBoolPref("hideZero", true);
    const showAux = useBoolPref("showAuxEnabled", true);
    const compactBar = useBoolPref("compactBar", false);
    const summaryStyle = useSummaryStylePref();
    const langPref = useLangPref();
    const hostLang = useHostLang();
    const remainingPref = useBoolPref("remaining", true);
    const notifyLowQuota = useBoolPref("notifyLowQuota", false);
    const hiddenNames = useHiddenNamesPref();
    const hiddenChannels = useHiddenChannelsPref();
    const relayOrder = useRelayOrderPref();
    const lowBalanceFirst = useBoolPref("lowBalanceFirst", false);
    const sentAlertsRef = React.useRef(null);
    if (!sentAlertsRef.current) sentAlertsRef.current = new Set(normalizeHiddenNames(readRawPref("notifiedAlerts", [])));
    const [refreshTick, bumpRefresh] = React.useReducer((n) => n + 1, 0);
    const usageBundle = React.useMemo(() => (u24 || u7d || u30d ? { "24h": u24, "7d": u7d, "30d": u30d } : null), [u24, u7d, u30d]);
    const builtinGroups = (history && Array.isArray(history.builtinGroups)) ? history.builtinGroups : EMPTY_ARR;
    const mergedState = React.useMemo(() => mergeBuiltinGroups(state, builtinGroups), [state, builtinGroups]);
    const rawData = quotaDataFromHost(mergedState);
    const budgets = (history && Array.isArray(history.budgets)) ? history.budgets : EMPTY_ARR;
    const nextData = React.useMemo(() => ({
      ...rawData,
      providers: applyBudgetLedgers(rawData.providers, budgets, usageBundle),
    }), [mergedState, budgets, usageBundle]);
    const groupsSig = React.useMemo(() => {
      const rawGroups = Array.isArray(mergedState && mergedState.groups) ? mergedState.groups : [];
      return rawGroups.map((g) => String((g && (g.id || g.name || g.driver)) || "") + ":" + windowSignature(g && g.windows)).sort().join("|||");
    }, [mergedState]);
    const lastSigRef = React.useRef("");
    const lastSyncAtRef = React.useRef(0);
    if (groupsSig !== lastSigRef.current || !lastSyncAtRef.current) {
      lastSigRef.current = groupsSig;
      lastSyncAtRef.current = Date.now();
    }
    const lastSyncAt = Math.max(lastSyncAtRef.current || 0, lastManualRefreshAt);
    const hydrated = Boolean(state && (Array.isArray(state.groups) || state.loaded));
    const extraBundle = React.useMemo(
      () => ({ history, health: (history && history.health) || null, lastSyncAt, hydrated, notices: nextData.notices || [], hideZero, showAux, hidden: hiddenNames, hiddenChannels, relayOrder, lowBalanceFirst, compactBar, summaryStyle, langPref, remaining: remainingPref, panelVersion: PANEL_VERSION }),
      [history, lastSyncAt, hydrated, hideZero, showAux, hiddenNames, hiddenChannels, relayOrder, lowBalanceFirst, compactBar, summaryStyle, langPref, remainingPref, JSON.stringify(nextData.notices || [])]
    );
    const mountsRef = React.useRef(null);
    if (!mountsRef.current) mountsRef.current = new Map();
    const dataRef = React.useRef(null);
    const usageRef = React.useRef(null);
    const extraRef = React.useRef(null);
    dataRef.current = nextData;
    usageRef.current = usageBundle;
    extraRef.current = extraBundle;

    React.useEffect(() => {
      setKnownCatalog(nextData.providers);
      try {
        const pulse = buildCarrierPulse(nextData.providers);
        if (typeof window !== "undefined") {
          window.__t3xCarrierPulse = pulse;
          window.dispatchEvent(new CustomEvent("t3x:carrier-pulse", { detail: pulse }));
        }
      } catch {}
    }, [nextData]);

    React.useEffect(() => {
      const mounts = mountsRef.current;
      function disposeEntry(card, entry) {
        try { if (entry && entry.view && typeof entry.view.dispose === "function") entry.view.dispose(); } catch {}
        try { if (entry && entry.slot) entry.slot.remove(); } catch {}
        mounts.delete(card);
      }
      function disposeAll() {
        for (const [card, entry] of Array.from(mounts.entries())) disposeEntry(card, entry);
        removeAllDetailsSlots();
      }
      if (typeof document === "undefined" || !document.body) { disposeAll(); return; }
      const doRefresh = async () => { await performSharedRefresh(); bumpRefresh(); };
      function sync() {
        try {
          if (typeof window !== "undefined") window.__t3xQuotaSyncCount = (window.__t3xQuotaSyncCount || 0) + 1;
          const data = dataRef.current || { providers: [], sources: [] };
          for (const [card, entry] of Array.from(mounts.entries())) {
            if (!card.isConnected || !entry.slot || !entry.slot.isConnected) disposeEntry(card, entry);
          }
          for (const card of document.querySelectorAll("[data-thread-details-card]")) {
            const itemsEl = card.querySelector(ITEMS_SELECTOR);
            const targetParent = (itemsEl && itemsEl.parentNode) || card;
            let entry = mounts.get(card);
            if (!entry || !entry.slot || !entry.slot.isConnected) {
              if (entry) disposeEntry(card, entry);
              for (const stale of card.querySelectorAll("[" + SLOT_ATTR + '="details"]')) { try { stale.remove(); } catch {} }
              const slot = document.createElement("div");
              slot.setAttribute(SLOT_ATTR, "details");
              slot.style.cssText = "min-width:0;width:100%;box-sizing:border-box;padding:0 10px 8px;";
              const inner = document.createElement("div");
              inner.style.cssText = "min-width:0;width:100%;";
              slot.appendChild(inner);
              targetParent.appendChild(slot);
              const view = jadeMount(inner, doRefresh, openNativeUsagePage, {
                persist: true,
                scope: "t3x-details",
                hideSettingsBtn: true,
                openSettings: openNativeSettingsPage,
                t: typeof host.t === "function" ? host.t : null,
                onPrefsChange: (patch) => {
                  if (!patch || typeof patch !== "object") return;
                  if (Array.isArray(patch.hidden)) writeRawPref("hiddenNames", patch.hidden);
                  if (Array.isArray(patch.hiddenChannels)) writeRawPref("hiddenChannels", patch.hiddenChannels);
                  if (typeof patch.showAux === "boolean") writeRawPref("showAuxEnabled", patch.showAux);
                  if (typeof patch.remaining === "boolean") writeRawPref("remaining", patch.remaining);
                  if (patch.summaryStyle === "ring" || patch.summaryStyle === "bar") writeRawPref("summaryStyle", patch.summaryStyle);
                  if (patch.langPref === "auto" || patch.langPref === "zh" || patch.langPref === "en") writeRawPref("langPref", patch.langPref);
                },
              });
              entry = { slot, inner, view, lastData: null, lastUsage: null, lastExtra: null };
              mounts.set(card, entry);
            } else if (entry.slot.parentNode !== targetParent || targetParent.lastElementChild !== entry.slot) {
              targetParent.appendChild(entry.slot);
            }
            if (entry.lastData !== data || entry.lastUsage !== usageRef.current || entry.lastExtra !== extraRef.current) {
              entry.view.update(data.providers, data.sources, usageRef.current, extraRef.current);
              entry.lastData = data;
              entry.lastUsage = usageRef.current;
              entry.lastExtra = extraRef.current;
            }
          }
        } catch {}
      }
      let rafId = 0;
      const schedule = () => {
        if (rafId) return;
        const run = () => { rafId = 0; sync(); };
        if (typeof requestAnimationFrame === "function") rafId = requestAnimationFrame(run);
        else rafId = setTimeout(run, 16);
      };
      function mayAffectCards(records) {
        if (!Array.isArray(records) || !records.length) return true;
        if (!mounts.size) {
          for (const rec of records) {
            const added = rec && rec.addedNodes;
            if (!added) continue;
            for (const n of added) {
              if (!n || n.nodeType !== 1) continue;
              if (n.matches && n.matches("[data-thread-details-card]")) return true;
              if (n.childElementCount > 0 && n.querySelector && n.querySelector("[data-thread-details-card]")) return true;
            }
          }
          return false;
        }
        for (const [card, entry] of mounts.entries()) {
          if (!card.isConnected || !entry || !entry.slot || !entry.slot.isConnected) return true;
          const itemsEl = card.querySelector(ITEMS_SELECTOR);
          const targetParent = (itemsEl && itemsEl.parentNode) || card;
          if (entry.slot.parentNode !== targetParent || targetParent.lastElementChild !== entry.slot) return true;
        }
        for (const rec of records) {
          const tgt = rec && rec.target;
          if (tgt && tgt.nodeType === 1) {
            for (const card of mounts.keys()) { if (tgt === card || card.contains(tgt)) return true; }
          }
          const added = rec && rec.addedNodes;
          if (added && added.length) {
            for (const n of added) {
              if (!n || n.nodeType !== 1) continue;
              if (n.matches && n.matches("[data-thread-details-card]")) return true;
              if (n.childElementCount > 0 && n.querySelector && n.querySelector("[data-thread-details-card]")) return true;
            }
          }
          const removed = rec && rec.removedNodes;
          if (removed && removed.length) {
            for (const n of removed) {
              if (!n || n.nodeType !== 1) continue;
              for (const [card, entry] of mounts.entries()) {
                if (n === card || n === entry.slot || (n.childElementCount > 0 && n.contains && (n.contains(card) || n.contains(entry.slot)))) return true;
              }
            }
          }
        }
        return false;
      }
      sync();
      const observer = typeof MutationObserver === "function" ? new MutationObserver((records) => { if (mayAffectCards(records)) schedule(); }) : null;
      if (observer) observer.observe(document.body, { childList: true, subtree: true });
      const onFocusPanel = () => {
        const slot = document.querySelector("[" + SLOT_ATTR + '="details"]');
        if (!slot) return;
        try { slot.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch {}
        const prevShadow = slot.style.boxShadow;
        const prevRadius = slot.style.borderRadius;
        slot.style.borderRadius = "10px";
        slot.style.boxShadow = "0 0 0 2px rgba(56,189,248,0.68)";
        setTimeout(() => { slot.style.boxShadow = prevShadow; slot.style.borderRadius = prevRadius; }, 1100);
      };
      window.addEventListener("t3x:focus-carrier-panel", onFocusPanel);
      return () => {
        window.removeEventListener("t3x:focus-carrier-panel", onFocusPanel);
        if (rafId) {
          if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(rafId);
          else clearTimeout(rafId);
          rafId = 0;
        }
        if (observer) observer.disconnect();
        disposeAll();
      };
    }, []);

    React.useEffect(() => {
      if (!notifyLowQuota) return;
      if (!host.system || typeof host.system.notify !== "function") return;
      const isEn = langPref === "en" ? true : (langPref === "zh" ? false : hostLang === "en");
      const trAlert = (zh, en) => (isEn ? en : zh);
      const sent = sentAlertsRef.current;
      let dirty = false;
      const nowMs = Date.now();
      const d = new Date(nowMs);
      const dayKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const relayMeta = (history && history.relayMeta) || {};
      const rows = typeof jadeRows === "function" ? jadeRows(nextData.providers, nextData.sources) : [];
      const markAndNotify = (key, title, body) => {
        if (sent.has(key)) return;
        sent.add(key);
        dirty = true;
        Promise.resolve(host.system.notify({ title, body, onClick: openNativeUsagePage })).catch(() => {});
      };
      for (const r of rows) {
        if (!r || !Array.isArray(r.items) || !r.items.length) continue;
        if (hiddenNames.includes(r.key) || hiddenNames.includes(r.name) || (r.key === "balances" && hiddenNames.includes("Balances"))) continue;
        if (r.cached || !Number.isFinite(r.stamp) || nowMs - r.stamp > 3600000) continue;
        const prim = typeof jadePrimaryItems === "function" ? jadePrimaryItems(r) : r.items;
        for (const w of prim) {
          if (typeof jadeIsBalanceItem === "function" && jadeIsBalanceItem(w)) continue;
          if (w.value >= 90 && Number.isFinite(w.reset) && w.reset > nowMs) {
            const leftPct = Math.max(0, Math.round((100 - w.value) * 10) / 10);
            const alertKey = `pct:${r.key}:${w.wid || w.label}:${Math.round(w.reset / 60000)}`;
            markAndNotify(
              alertKey,
              trAlert(`${r.name} 额度告急`, `${r.name} Quota Low`),
              trAlert(`${w.label || "周期"} 仅剩 ${leftPct}%`, `${w.label || "Window"} has ${leftPct}% left`)
            );
          }
        }
        if (Array.isArray(r.channels)) {
          for (const ch of r.channels) {
            if (!ch || !Array.isArray(ch.items) || !ch.items.length) continue;
            if (hiddenChannels.includes(`${r.key}::${ch.id}`)) continue;
            const bw = ch.items[0];
            const m = /^余额\s+([$¥])?\s*(-?\d+(?:\.\d+)?)/.exec(String((bw && bw.label) || "").trim());
            if (!m) continue;
            const unit = m[1] || "";
            const num = Number(m[2]);
            if (!Number.isFinite(num)) continue;
            const slug = String(ch.id || "").replace(/^(balances|bal|dsh)[-:](relay[-:])?/i, "").toLowerCase();
            const meta = relayMeta[slug] || {};
            const defHot = unit === "$" ? 1 : (unit === "¥" ? 5 : 100);
            const hotBelow = Number.isFinite(Number(meta.hotBelow)) ? Number(meta.hotBelow) : defHot;
            if (num <= 0 || (hotBelow >= 0 && num < hotBelow)) {
              const alertKey = `bal:${slug || ch.name}:${dayKey}`;
              markAndNotify(
                alertKey,
                trAlert(`${ch.name} 余额告急`, `${ch.name} Balance Critical`),
                num <= 0
                  ? trAlert("余额已用尽", "Balance depleted")
                  : trAlert(`当前仅剩 ${unit}${num}`, `Only ${unit}${num} left`)
              );
            }
          }
        }
      }
      if (dirty) {
        const capped = Array.from(sent).slice(-40);
        sentAlertsRef.current = new Set(capped);
        writeRawPref("notifiedAlerts", capped);
      }
    }, [notifyLowQuota, nextData, history, hiddenNames, hiddenChannels, langPref, hostLang]);

    React.useEffect(() => {
      try {
        const data = dataRef.current || { providers: [], sources: [] };
        const usage = usageRef.current;
        const extra = extraRef.current;
        for (const entry of mountsRef.current.values()) {
          if (entry && entry.view && typeof entry.view.update === "function") {
            entry.view.update(data.providers, data.sources, usage, extra);
            entry.lastData = data;
            entry.lastUsage = usage;
            entry.lastExtra = extra;
          }
        }
      } catch {}
    }, [nextData, usageBundle, extraBundle, refreshTick]);

    return null;
  }

  const offApp = host.register("app", () => h(DetailsCardHost, null));
  if (typeof host.settings === "function") {
    try { host.settings(QuotaSettings); } catch {}
  }

  const cmdDisposers = [];
  const isEnActive = () => {
    const lp = normalizeLangPref(readRawPref("langPref", "auto"));
    return lp === "en" ? true : (lp === "zh" ? false : detectHostLangCode() === "en");
  };
  const tCmd = (zh, en) => (isEnActive() ? en : zh);
  const toastCmd = (zh, en) => {
    const msg = tCmd(zh, en);
    try {
      if (typeof host.toast === "function") host.toast(msg);
      else if (host.toast && typeof host.toast.info === "function") host.toast.info(msg);
    } catch {}
  };
  if (host.commands && typeof host.commands.register === "function") {
    const cmds = [
      {
        id: "quota-refresh",
        title: () => tCmd("刷新额度", "Refresh Quotas"),
        description: () => tCmd("立即刷新全部本地与中转额度", "Refresh all local and relay quota sources now"),
        keywords: ["quota", "refresh", "额度", "刷新"],
        order: 10,
        run: async () => {
          await performSharedRefresh();
          toastCmd("额度已刷新", "Quotas refreshed");
        },
      },
      {
        id: "quota-toggle-mode",
        title: () => tCmd("切换剩余 / 已用视角", "Toggle Left / Used View"),
        description: () => tCmd("在剩余百分比与已用百分比之间切换", "Switch between remaining and used percentages"),
        keywords: ["quota", "remaining", "used", "剩余", "已用"],
        order: 20,
        run: () => {
          const next = !readBoolPref("remaining", true);
          writeRawPref("remaining", next);
          toastCmd(next ? "已切回剩余视角" : "已切至已用视角", next ? "Switched to Remaining" : "Switched to Used");
        },
      },
      {
        id: "quota-toggle-summary",
        title: () => tCmd("切换摘要横条 / 圆环", "Toggle Bar / Ring Summary"),
        description: () => tCmd("收起态在细横条与矢量圆环之间切换", "Switch collapsed summary between slim bars and vector rings"),
        keywords: ["quota", "bar", "ring", "横条", "圆环"],
        order: 30,
        run: () => {
          const next = normalizeSummaryStyle(readRawPref("summaryStyle", "bar")) === "ring" ? "bar" : "ring";
          writeRawPref("summaryStyle", next);
          toastCmd(next === "ring" ? "已切至圆环摘要" : "已切至横条摘要", next === "ring" ? "Summary: Vector Rings" : "Summary: Slim Bars");
        },
      },
      {
        id: "quota-export-diagnostics",
        title: () => tCmd("复制脱敏诊断 JSON", "Copy Sanitized Diagnostics JSON"),
        description: () => tCmd("导出不含密钥与路由的诊断信息到剪贴板", "Export scrubbed diagnostics JSON to clipboard"),
        keywords: ["quota", "diagnostics", "doctor", "诊断", "排查"],
        order: 40,
        run: async () => {
          if (!canServerCall()) return;
          const diag = await callServerSafe("exportDiagnostics");
          const text = JSON.stringify(diag || {}, null, 2);
          if (host.system && typeof host.system.copy === "function") await host.system.copy(text);
          else if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") await navigator.clipboard.writeText(text);
          toastCmd("已复制脱敏诊断 JSON", "Copied sanitized diagnostics JSON");
        },
      },
      {
        id: "quota-doctor",
        title: () => tCmd("额度面板一键体检", "Run Quota Panel Doctor"),
        description: () => tCmd("检查前后端版本同步、数据源连通与存储完整性并复制报告", "Check version sync, source connectivity & storage integrity and copy report"),
        keywords: ["quota", "doctor", "health", "check", "体检", "诊断", "版本"],
        order: 50,
        run: async () => {
          if (!canServerCall()) return;
          const report = await callServerSafe("doctor", { webVersion: PANEL_VERSION });
          const text = JSON.stringify(report || {}, null, 2);
          if (host.system && typeof host.system.copy === "function") await host.system.copy(text);
          else if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") await navigator.clipboard.writeText(text);
          const passed = report && Number.isFinite(report.passed) ? report.passed : 0;
          const total = report && Number.isFinite(report.total) ? report.total : 0;
          const firstHint = report && Array.isArray(report.hints) && report.hints[0] ? report.hints[0] : null;
          if (firstHint) {
            toastCmd(
              `体检 ${passed}/${total}：${firstHint.zh}（已复制报告）`,
              `Doctor ${passed}/${total}: ${firstHint.en} (copied)`
            );
          } else {
            toastCmd(
              `体检通过 ${passed}/${total}，已复制脱敏报告`,
              `Doctor passed ${passed}/${total}, report copied`
            );
          }
        },
      },
    ];
    for (const c of cmds) {
      try {
        const off = host.commands.register(c);
        if (typeof off === "function") cmdDisposers.push(off);
      } catch {}
    }
  }

  return function () {
    for (const off of cmdDisposers) { try { off(); } catch {} }
    try { if (typeof offApp === "function") offApp(); } catch {}
    removeAllDetailsSlots();
  };
