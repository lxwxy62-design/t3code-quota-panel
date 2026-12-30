  if (typeof host === "undefined" || !host || !host.agent || typeof host.register !== "function") return;
  const React = host.React;
  const h = host.h;
  const SLOT_ATTR = "data-t3x-quota-slot";
  const ITEMS_SELECTOR = ".group\\/details-items";
  const HISTORY_POLL_MS = 60000;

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
  const historyListeners = new Set();
  const canServerCall = () => !!(host.server && typeof host.server.call === "function");
  function setSharedHistory(next) {
    sharedHistory = next || null;
    for (const fn of historyListeners) { try { fn(sharedHistory); } catch {} }
  }
  async function fetchSharedHistory() {
    if (!canServerCall()) return null;
    try {
      const hData = await host.server.call("history", { hours: 168 });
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
      const res = await host.server.call("refresh");
      lastManualRefreshAt = Date.now();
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
      const id = setInterval(() => { if (canServerCall()) fetchSharedHistory(); }, HISTORY_POLL_MS);
      return () => { historyListeners.delete(setHist); clearInterval(id); };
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
    const hiddenNames = useHiddenNamesPref();
    const hiddenChannels = useHiddenChannelsPref();
    const relayOrder = useRelayOrderPref();
    const lowBalanceFirst = useBoolPref("lowBalanceFirst", false);
    const [refreshTick, bumpRefresh] = React.useReducer((n) => n + 1, 0);
    const usageBundle = React.useMemo(() => (u24 || u7d || u30d ? { "24h": u24, "7d": u7d, "30d": u30d } : null), [u24, u7d, u30d]);
    const builtinGroups = (history && Array.isArray(history.builtinGroups)) ? history.builtinGroups : [];
    const mergedState = React.useMemo(() => mergeBuiltinGroups(state, builtinGroups), [state, builtinGroups]);
    const rawData = quotaDataFromHost(mergedState);
    const budgets = (history && Array.isArray(history.budgets)) ? history.budgets : [];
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
      () => ({ history, health: (history && history.health) || null, lastSyncAt, hydrated, notices: nextData.notices || [], hideZero, showAux, hidden: hiddenNames, hiddenChannels, relayOrder, lowBalanceFirst, compactBar, summaryStyle, langPref }),
      [history, lastSyncAt, hydrated, hideZero, showAux, hiddenNames, hiddenChannels, relayOrder, lowBalanceFirst, compactBar, summaryStyle, langPref, JSON.stringify(nextData.notices || [])]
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

  return function () {
    try { if (typeof offApp === "function") offApp(); } catch {}
    removeAllDetailsSlots();
  };
