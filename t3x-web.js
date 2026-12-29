// T3 Code Extensions (T3X) wrapper for T3 Quota Panel v0.3.0.
// Runs inside the T3X host as function (host) { "use strict"; ... } after quota.js.
return (function () {
  if (typeof host === "undefined" || !host || !host.agent || typeof host.register !== "function") return;
  const React = host.React;
  const h = host.h;
  const SLOT_ATTR = "data-t3x-quota-slot";
  const ITEMS_SELECTOR = ".group\\/details-items";
  const HISTORY_POLL_MS = 120000;

  function normalizeRelayToken(raw) {
    const t = String(raw || "").trim();
    if (!t) return "";
    if (/^opencode(\s+go)?$/i.test(t)) return "OpenCode";
    if (/^workbuddy(\b.*)?$/i.test(t)) return "WorkBuddy";
    if (/^codebuddy(\b.*)?$/i.test(t)) return "CodeBuddy";
    if (/^openrouter(\b.*)?$/i.test(t)) return "OpenRouter";
    if (/^siliconflow(\b.*)?$/i.test(t)) return "SiliconFlow";
    if (/^(moonshot|kimi)(\b.*)?$/i.test(t)) return "Kimi";
    if (/^deepseek(\b.*)?$/i.test(t)) return "DeepSeek";
    if (/^(glm|zhipu|chatglm)(\b.*)?$/i.test(t)) return "GLM";
    if (/^minimax(\b.*)?$/i.test(t)) return "MiniMax";
    if (/^(qwen|dashscope|tongyi)(\b.*)?$/i.test(t)) return "Qwen";
    if (/^qoder(\b.*)?$/i.test(t)) return "Qoder";
    if (/^gemini(\s+cli)?$/i.test(t)) return "Gemini CLI";
    if (/^cline(\b.*)?$/i.test(t)) return "Cline";
    if (/^amp(\b.*)?$/i.test(t)) return "Amp";
    if (/^(auggie|augment)(\b.*)?$/i.test(t)) return "Auggie";
    if (/^goose(\b.*)?$/i.test(t)) return "Goose";
    if (/^devin(\b.*)?$/i.test(t)) return "Devin";
    if (/^junie(\b.*)?$/i.test(t)) return "Junie";
    return t;
  }

  function groupIdentity(group) {
    const rawDriver = String((group && group.driver) || "").trim();
    const lowDriver = rawDriver.toLowerCase();
    const rawName = String((group && group.name) || "").trim();
    const rawId = String((group && group.id) || rawName || "group").trim();

    if (lowDriver) {
      if (lowDriver === "codex") return { key: "codex", driver: "codex", name: "Codex", relay: "" };
      if (lowDriver === "antigravity") return { key: "antigravity", driver: "antigravity", name: "Antigravity", relay: "" };
      if (lowDriver === "claudeagent" || lowDriver === "claude") return { key: "claude", driver: "claudeAgent", name: "Claude", relay: "" };
      if (lowDriver === "opencode") return { key: "opencode", driver: "opencode", name: "OpenCode", relay: "" };
      if (lowDriver === "grok") return { key: "grok", driver: "grok", name: rawName || "Grok", relay: "" };
      if (lowDriver === "cursor") return { key: "cursor", driver: "cursor", name: rawName || "Grok Build", relay: "" };
      if (lowDriver === "pi") return { key: "pi", driver: "pi", name: "Pi", relay: "" };
      if (lowDriver === "githubcopilot" || lowDriver === "copilot") return { key: "githubCopilot", driver: "githubCopilot", name: "Copilot", relay: "" };
      if (lowDriver === "kiro") return { key: "kiro", driver: "kiro", name: "Kiro", relay: "" };
      if (lowDriver === "muse") return { key: "muse", driver: "muse", name: "Muse", relay: "" };
      if (lowDriver === "workbuddy") return { key: "workbuddy", driver: "workbuddy", name: "WorkBuddy", relay: "" };
      if (lowDriver === "deepseek") return { key: "deepseek", driver: "deepseek", name: "DeepSeek", relay: "" };
      if (lowDriver === "glm" || lowDriver === "zhipu") return { key: "glm", driver: "glm", name: "GLM", relay: "" };
      if (lowDriver === "minimax") return { key: "minimax", driver: "minimax", name: "MiniMax", relay: "" };
      if (lowDriver === "kimi" || lowDriver === "moonshot") return { key: "kimi", driver: "kimi", name: "Kimi", relay: "" };
      if (lowDriver === "qwen") return { key: "qwen", driver: "qwen", name: "Qwen", relay: "" };
      if (lowDriver === "codebuddy") return { key: "codebuddy", driver: "codebuddy", name: "CodeBuddy", relay: "" };
      if (lowDriver === "qoder") return { key: "qoder", driver: "qoder", name: "Qoder", relay: "" };
      if (lowDriver === "gemini" || lowDriver === "geminicli") return { key: "gemini", driver: "gemini", name: "Gemini CLI", relay: "" };
      if (lowDriver === "cline") return { key: "cline", driver: "cline", name: "Cline", relay: "" };
      if (lowDriver === "amp") return { key: "amp", driver: "amp", name: "Amp", relay: "" };
      if (lowDriver === "auggie" || lowDriver === "augment") return { key: "auggie", driver: "auggie", name: "Auggie", relay: "" };
      if (lowDriver === "goose") return { key: "goose", driver: "goose", name: "Goose", relay: "" };
      if (lowDriver === "devin") return { key: "devin", driver: "devin", name: "Devin", relay: "" };
      if (lowDriver === "junie") return { key: "junie", driver: "junie", name: "Junie", relay: "" };
      if (lowDriver === "openrouter") return { key: "openrouter", driver: "openrouter", name: "OpenRouter", relay: "" };
      if (lowDriver === "siliconflow") return { key: "siliconflow", driver: "siliconflow", name: "SiliconFlow", relay: "" };
    }

    const parts = rawName.split(/\s*[·|]\s*/).map((s) => s.trim()).filter(Boolean);
    const tail = (parts[parts.length - 1] || "").toLowerCase();
    if (tail === "codex") return { key: "codex", driver: "codex", name: "Codex", relay: "" };
    if (tail === "antigravity") return { key: "antigravity", driver: "antigravity", name: "Antigravity", relay: "" };

    if (parts.some((p) => /^dsh\b/i.test(p))) {
      let lastDshIdx = -1;
      for (let i = parts.length - 1; i >= 0; i--) {
        if (/^dsh\b/i.test(parts[i])) {
          lastDshIdx = i;
          break;
        }
      }
      const extractRelays = (list) => {
        const seenRelay = new Set();
        const out = [];
        for (const p of list) {
          const cleaned = p.replace(/^dsh\s*[·|:/\\-]?\s*/i, "").trim();
          if (!cleaned || /^dsh$/i.test(cleaned) || /^go$/i.test(cleaned)) continue;
          const norm = normalizeRelayToken(cleaned);
          if (!norm || /^go$/i.test(norm)) continue;
          const lk = norm.toLowerCase();
          if (seenRelay.has(lk)) continue;
          seenRelay.add(lk);
          out.push(norm);
        }
        return out;
      };
      const tailRelays = lastDshIdx >= 0 ? extractRelays(parts.slice(lastDshIdx)) : [];
      const relaySegs = tailRelays.length ? tailRelays : extractRelays(parts);
      const relay = relaySegs.join(" · ");
      return { key: "dsh:" + (relay ? relay.toLowerCase() : "default"), driver: "dsh", name: "DSH", relay };
    }

    if (parts.some((p) => /^workbuddy\b/i.test(p))) {
      const rest = parts.filter((p) => !/^workbuddy$/i.test(p)).map(normalizeRelayToken).filter(Boolean);
      const relay = rest.join(" · ");
      return { key: "workbuddy:" + (relay ? relay.toLowerCase() : "default"), driver: "workbuddy", name: "WorkBuddy", relay };
    }

    const first = (parts[0] || rawName || rawId).toLowerCase();
    const standalone = {
      claude: ["claude", "claudeAgent", "Claude"],
      "claude code": ["claude", "claudeAgent", "Claude"],
      opencode: ["opencode", "opencode", "OpenCode"],
      "opencode go": ["opencode", "opencode", "OpenCode"],
      grok: ["grok", "grok", "Grok"],
      cursor: ["cursor", "cursor", "Grok Build"],
      "grok build": ["cursor", "cursor", "Grok Build"],
      pi: ["pi", "pi", "Pi"],
      copilot: ["githubCopilot", "githubCopilot", "Copilot"],
      "github copilot": ["githubCopilot", "githubCopilot", "Copilot"],
      kiro: ["kiro", "kiro", "Kiro"],
      muse: ["muse", "muse", "Muse"],
      "muse code": ["muse", "muse", "Muse"],
      deepseek: ["deepseek", "deepseek", "DeepSeek"],
      glm: ["glm", "glm", "GLM"],
      zhipu: ["glm", "glm", "GLM"],
      chatglm: ["glm", "glm", "GLM"],
      minimax: ["minimax", "minimax", "MiniMax"],
      kimi: ["kimi", "kimi", "Kimi"],
      moonshot: ["kimi", "kimi", "Kimi"],
      qwen: ["qwen", "qwen", "Qwen"],
      tongyi: ["qwen", "qwen", "Qwen"],
      dashscope: ["qwen", "qwen", "Qwen"],
      codebuddy: ["codebuddy", "codebuddy", "CodeBuddy"],
      qoder: ["qoder", "qoder", "Qoder"],
      gemini: ["gemini", "gemini", "Gemini CLI"],
      "gemini cli": ["gemini", "gemini", "Gemini CLI"],
      cline: ["cline", "cline", "Cline"],
      amp: ["amp", "amp", "Amp"],
      auggie: ["auggie", "auggie", "Auggie"],
      augment: ["auggie", "auggie", "Auggie"],
      goose: ["goose", "goose", "Goose"],
      devin: ["devin", "devin", "Devin"],
      junie: ["junie", "junie", "Junie"],
      openrouter: ["openrouter", "openrouter", "OpenRouter"],
      siliconflow: ["siliconflow", "siliconflow", "SiliconFlow"],
    };
    if (Object.prototype.hasOwnProperty.call(standalone, first)) {
      const [key, driver, name] = standalone[first];
      const relay = parts.slice(1).map(normalizeRelayToken).filter((x) => x && x.toLowerCase() !== first).join(" · ");
      return { key, driver, name, relay };
    }

    const name = parts[0] || rawName || rawId || "Relay";
    const relay = parts.slice(1).map(normalizeRelayToken).filter(Boolean).join(" · ");
    return { key: "relay:" + (name + ":" + relay).toLowerCase(), driver: "relay", name, relay };
  }

  function quotaPlan(identity, group) {
    const rawWindows = Array.isArray(group && group.windows) ? group.windows : [];
    for (const w of rawWindows) {
      const accs = Array.isArray(w && w.accounts) ? w.accounts : [];
      const found = accs.find((a) => {
        const p = a && typeof a.plan === "string" ? a.plan.trim() : "";
        return p && !/^(google|personal|default)\s+account$/i.test(p);
      });
      if (found) return found.plan.trim();
    }
    return identity && identity.relay ? identity.relay : "";
  }

  function quotaDataFromHost(state) {
    const providers = [];
    const seen = new Set();
    const nativeKeys = new Set();
    const rawGroups = Array.isArray(state && state.groups) ? state.groups : [];
    const sortedGroups = [...rawGroups].sort((a, b) => {
      const an = a && a.driver ? 0 : 1;
      const bn = b && b.driver ? 0 : 1;
      return an - bn;
    });

    for (const group of sortedGroups) {
      const identity = groupIdentity(group);
      const hasDriver = Boolean(String((group && group.driver) || "").trim());
      if (hasDriver) nativeKeys.add(identity.key);

      let instanceKey = identity.key;
      let extraSub = "";
      if (seen.has(instanceKey)) {
        const isMirror =
          !hasDriver && (identity.key === "codex" || identity.key === "antigravity" || nativeKeys.has(identity.key));
        if (isMirror) continue;
        const gid = String((group && group.id) || "").trim();
        const candidateKey = gid ? identity.key + "#" + gid : identity.key + "#" + seen.size;
        if (seen.has(candidateKey)) continue;
        instanceKey = candidateKey;
        const rawName = String((group && group.name) || "").trim();
        extraSub = rawName && rawName.toLowerCase() !== identity.name.toLowerCase() ? rawName : gid;
      }
      seen.add(instanceKey);

      const windows = (group.windows || []).map((w) => {
        let used = w.usedPercent;
        if (!Number.isFinite(used) && Number.isFinite(w.remainingPercent)) used = 100 - w.remainingPercent;
        const accs = Array.isArray(w.accounts) ? w.accounts : [];
        const resetsAt = (w.refill && w.refill.at) || (accs.find((a) => a && a.resetsAt) || {}).resetsAt || null;
        const timeLeftAcc = accs.find((a) => a && Number.isFinite(a.timeLeftPercent));
        const timeLeftPercent = Number.isFinite(w.timeLeftPercent)
          ? w.timeLeftPercent
          : timeLeftAcc
            ? timeLeftAcc.timeLeftPercent
            : null;
        const pace = w.pace === "ahead" || w.pace === "on" || w.pace === "under" ? w.pace : null;
        const cleanAccs = accs.map((a, idx) => {
          let au = a && a.usedPercent;
          if (!Number.isFinite(au) && a && Number.isFinite(a.remainingPercent)) au = 100 - a.remainingPercent;
          return {
            id: String((a && a.id) || "a" + (idx + 1)),
            name: String((a && a.name) || "").trim(),
            plan: a && typeof a.plan === "string" ? a.plan.trim() : "",
            usedPercent: Number.isFinite(au) ? Math.max(0, Math.min(100, au)) : null,
            resetsAt: (a && a.resetsAt) || null,
          };
        });
        return {
          id: w.id || w.kind || w.label || "window",
          kind: w.kind || "other",
          label: w.label || "",
          windowDurationMins: w.windowDurationMins,
          usedPercent: used,
          resetsAt,
          pace,
          timeLeftPercent,
          refill: w.refill || null,
          accounts: cleanAccs,
        };
      }).filter((w) => Number.isFinite(w.usedPercent) && w.usedPercent >= 0);

      const plan = quotaPlan(identity, group) || extraSub;
      providers.push({
        instanceId: instanceKey,
        driver: identity.driver,
        enabled: true,
        displayName: identity.name,
        plan,
        auth: plan ? { label: plan } : undefined,
        usageLimits: { checkedAt: new Date().toISOString(), windows },
      });
    }
    return { providers, sources: [], notices: (state && state.notices) || [] };
  }

  function normalizeContext(raw) {
    if (!raw || typeof raw.usedTokens !== "number" || !Number.isFinite(raw.usedTokens) || raw.usedTokens < 0) {
      return null;
    }
    const maxTokens =
      typeof raw.maxTokens === "number" && Number.isFinite(raw.maxTokens) && raw.maxTokens > 0 ? raw.maxTokens : null;
    const rawPct =
      maxTokens !== null && typeof raw.usedPercentage === "number" && Number.isFinite(raw.usedPercentage)
        ? raw.usedPercentage
        : maxTokens !== null
          ? (raw.usedTokens / maxTokens) * 100
          : null;
    const used = rawPct !== null ? Math.round(Math.max(0, Math.min(100, rawPct))) : null;
    const threshold =
      typeof raw.autoCompactThreshold === "number" &&
      Number.isFinite(raw.autoCompactThreshold) &&
      raw.autoCompactThreshold > 0
        ? raw.autoCompactThreshold
        : null;
    return { usedTokens: raw.usedTokens, maxTokens, used, threshold };
  }

  // Lightweight shared context store fed by chat.overlay (never mutates composer or sidebar DOM).
  let currentContext = null;
  let contextOwner = 0;
  let contextSeq = 0;
  const contextListeners = new Set();
  function setSharedContext(ownerId, nextCtx) {
    contextOwner = ownerId;
    const prevSig = JSON.stringify(currentContext);
    const nextSig = JSON.stringify(nextCtx);
    if (prevSig === nextSig) return;
    currentContext = nextCtx;
    for (const fn of contextListeners) {
      try { fn(currentContext); } catch (e) {}
    }
  }
  function clearSharedContext(ownerId) {
    if (contextOwner !== ownerId) return;
    setSharedContext(0, null);
  }
  function useSharedContext() {
    const [ctx, setCtx] = React.useState(currentContext);
    React.useEffect(() => {
      contextListeners.add(setCtx);
      setCtx(currentContext);
      return () => { contextListeners.delete(setCtx); };
    }, []);
    return ctx;
  }

  // Lightweight shared background history store fed by t3x-server.mjs.
  let sharedHistory = null;
  const historyListeners = new Set();
  const canServerCall = () => !!(host.server && typeof host.server.call === "function");
  function setSharedHistory(next) {
    sharedHistory = next || null;
    for (const fn of historyListeners) {
      try { fn(sharedHistory); } catch (e) {}
    }
  }
  async function fetchSharedHistory() {
    if (!canServerCall()) return null;
    try {
      const hData = await host.server.call("history", { hours: 168 });
      if (hData && typeof hData === "object") setSharedHistory(hData);
      return hData;
    } catch {
      return null;
    }
  }
  async function performSharedRefresh() {
    if (!canServerCall()) return;
    const res = await host.server.call("refresh");
    if (res && res.history && typeof res.history === "object") {
      setSharedHistory(res.history);
    } else {
      await fetchSharedHistory();
    }
  }
  function useSharedHistory() {
    const [hist, setHist] = React.useState(sharedHistory);
    React.useEffect(() => {
      historyListeners.add(setHist);
      setHist(sharedHistory);
      if (canServerCall()) fetchSharedHistory();
      const id = setInterval(() => {
        if (canServerCall()) fetchSharedHistory();
      }, HISTORY_POLL_MS);
      return () => {
        historyListeners.delete(setHist);
        clearInterval(id);
      };
    }, []);
    return hist;
  }

  // Safe storage helpers for feature toggles.
  function readPref(key, fallback) {
    if (host.storage && typeof host.storage.get === "function") {
      try {
        const v = host.storage.get(key, fallback);
        return v === undefined ? fallback : v;
      } catch {}
    }
    return fallback;
  }
  function writePref(key, val) {
    if (host.storage && typeof host.storage.set === "function") {
      try { host.storage.set(key, val); } catch {}
    }
  }
  function usePref(key, fallback) {
    const [val, setVal] = React.useState(() => readPref(key, fallback) !== false);
    React.useEffect(() => {
      setVal(readPref(key, fallback) !== false);
      if (host.storage && typeof host.storage.subscribe === "function") {
        try {
          return host.storage.subscribe(key, () => {
            setVal(readPref(key, fallback) !== false);
          });
        } catch {}
      }
      return undefined;
    }, [key, fallback]);
    return val;
  }

  function ContextBridge(props) {
    const ownerRef = React.useRef(0);
    if (!ownerRef.current) ownerRef.current = ++contextSeq;
    const embedded = !!(props && props.embedded);
    const ctx = props ? props.context : null;
    const ctxKey = ctx
      ? [ctx.usedTokens, ctx.maxTokens, ctx.usedPercentage, ctx.autoCompactThreshold].join("|")
      : "";
    React.useEffect(() => {
      if (embedded) return;
      setSharedContext(ownerRef.current, normalizeContext(ctx));
    }, [embedded, ctxKey]);
    React.useEffect(() => {
      if (embedded) return;
      const myId = ownerRef.current;
      return () => clearSharedContext(myId);
    }, [embedded]);
    return null;
  }

  function removeAllDetailsSlots() {
    if (typeof document === "undefined") return;
    const nodes = document.querySelectorAll("[" + SLOT_ATTR + '="details"]');
    for (const node of nodes) {
      try { node.remove(); } catch (e) {}
    }
  }

  function useSafeUsage(range) {
    if (host.agent && typeof host.agent.useUsage === "function") {
      try {
        return host.agent.useUsage(range);
      } catch (e) {
        return null;
      }
    }
    return null;
  }

  function QuotaSurface(props) {
    const state = host.agent.useLimits();
    const u24 = useSafeUsage("24h");
    const u7d = useSafeUsage("7d");
    const history = useSharedHistory();
    const context = useSharedContext();
    const showContext = usePref("showContext", true);
    const showPace = usePref("showPace", true);
    const [refreshTick, bumpRefresh] = React.useReducer((n) => n + 1, 0);
    const usageBundle = React.useMemo(() => (u24 || u7d ? { "24h": u24, "7d": u7d } : null), [u24, u7d]);
    const extraBundle = React.useMemo(
      () => ({ history, context, showContext, showPace }),
      [history, context, showContext, showPace]
    );
    const ref = React.useRef(null);
    const view = React.useRef(null);
    const isExpanded = props.scope === "t3x-page" || props.scope === "t3x-panel";
    const openDetails = isExpanded
      ? () => {}
      : () => {
          try { host.pages.open("home"); } catch (e) {}
        };
    React.useEffect(() => {
      const doRefresh = async () => {
        await performSharedRefresh();
        bumpRefresh();
      };
      const instance = jadeMount(ref.current, doRefresh, openDetails, {
        persist: true,
        scope: props.scope || "t3x",
      });
      if (isExpanded && instance && typeof instance.setOpen === "function") instance.setOpen(true);
      view.current = instance;
      return () => { instance.dispose(); view.current = null; };
    }, []);
    React.useEffect(() => {
      if (!view.current) return;
      const data = quotaDataFromHost(state);
      view.current.update(data.providers, data.sources, usageBundle, extraBundle);
    }, [state, usageBundle, extraBundle, refreshTick]);
    return h("div", { ref, style: { minWidth: 0, width: "100%", flex: "0 1 auto" } });
  }

  function DetailsCardHost() {
    const state = host.agent.useLimits();
    const u24 = useSafeUsage("24h");
    const u7d = useSafeUsage("7d");
    const history = useSharedHistory();
    const context = useSharedContext();
    const showContext = usePref("showContext", true);
    const showPace = usePref("showPace", true);
    const [refreshTick, bumpRefresh] = React.useReducer((n) => n + 1, 0);
    const usageBundle = React.useMemo(() => (u24 || u7d ? { "24h": u24, "7d": u7d } : null), [u24, u7d]);
    const extraBundle = React.useMemo(
      () => ({ history, context, showContext, showPace }),
      [history, context, showContext, showPace]
    );
    const mountsRef = React.useRef(null);
    if (!mountsRef.current) mountsRef.current = new Map();
    const dataRef = React.useRef(null);
    const usageRef = React.useRef(null);
    const extraRef = React.useRef(null);
    dataRef.current = quotaDataFromHost(state);
    usageRef.current = usageBundle;
    extraRef.current = extraBundle;

    React.useEffect(() => {
      const mounts = mountsRef.current;
      function disposeEntry(card, entry) {
        try { if (entry && entry.view && typeof entry.view.dispose === "function") entry.view.dispose(); } catch (e) {}
        try { if (entry && entry.slot) entry.slot.remove(); } catch (e) {}
        mounts.delete(card);
      }
      function disposeAll() {
        for (const [card, entry] of Array.from(mounts.entries())) disposeEntry(card, entry);
        removeAllDetailsSlots();
      }
      if (typeof document === "undefined" || !document.body) {
        disposeAll();
        return;
      }

      const openDetails = () => {
        try { host.pages.open("home"); } catch (e) {}
      };
      const doRefresh = async () => {
        await performSharedRefresh();
        bumpRefresh();
      };

      function sync() {
        const data = dataRef.current || { providers: [], sources: [] };
        for (const [card, entry] of Array.from(mounts.entries())) {
          if (!card.isConnected || !entry.slot || !entry.slot.isConnected) {
            disposeEntry(card, entry);
          }
        }
        const cards = document.querySelectorAll("[data-thread-details-card]");
        for (const card of cards) {
          const itemsEl = card.querySelector(ITEMS_SELECTOR);
          const targetParent = (itemsEl && itemsEl.parentNode) || card;
          let entry = mounts.get(card);
          if (!entry || !entry.slot || !entry.slot.isConnected) {
            if (entry) disposeEntry(card, entry);
            const existingSlots = card.querySelectorAll("[" + SLOT_ATTR + '="details"]');
            for (const stale of existingSlots) {
              try { stale.remove(); } catch (e) {}
            }
            const slot = document.createElement("div");
            slot.setAttribute(SLOT_ATTR, "details");
            slot.style.cssText = "min-width:0;width:100%;box-sizing:border-box;padding:0 10px 8px;";
            const inner = document.createElement("div");
            inner.style.cssText = "min-width:0;width:100%;";
            slot.appendChild(inner);
            targetParent.appendChild(slot);

            const view = jadeMount(inner, doRefresh, openDetails, { persist: true, scope: "t3x-details" });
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
      }

      let rafId = 0;
      const schedule = () => {
        if (rafId) return;
        const run = () => {
          rafId = 0;
          sync();
        };
        if (typeof requestAnimationFrame === "function") {
          rafId = requestAnimationFrame(run);
        } else {
          rafId = setTimeout(run, 16);
        }
      };

      sync();
      const observer = typeof MutationObserver === "function" ? new MutationObserver(schedule) : null;
      if (observer) observer.observe(document.body, { childList: true, subtree: true });

      return () => {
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
    }, [state, usageBundle, extraBundle, refreshTick]);

    return null;
  }

  function QuotaSettings(props) {
    const ui = (props && props.ui) || {};
    const showContext = usePref("showContext", true);
    const showPace = usePref("showPace", true);
    const statusText = h(
      "span",
      { style: { fontSize: "12px", opacity: 0.85, whiteSpace: "nowrap" } },
      "右侧底部（已锁定）"
    );
    const description = "已固定在右侧会话详情卡最底部（本地工作副本及所有其他项下方），不会显示在左侧栏。";
    const makeSwitch = (key, checked) =>
      ui.Switch
        ? h(ui.Switch, {
            checked,
            onCheckedChange: (val) => writePref(key, !!val),
          })
        : h("input", {
            type: "checkbox",
            checked,
            onChange: (ev) => writePref(key, !!(ev && ev.target && ev.target.checked)),
          });

    const rows = [];
    if (ui.Row) {
      rows.push(
        h(ui.Row, {
          key: "pos",
          title: "额度面板位置",
          description,
          control: statusText,
        }),
        h(ui.Row, {
          key: "ctx",
          title: "显示当前会话上下文",
          description: "在展开抽屉顶部展示当前主会话上下文占比、上限与自动压缩阈值（仅收在右侧底部卡内）。",
          control: makeSwitch("showContext", showContext),
        }),
        h(ui.Row, {
          key: "pace",
          title: "显示消耗速率与预警",
          description: "在额度进度条上显示时间基准刻度线、预计耗尽时间及积分池日均可用天数。",
          control: makeSwitch("showPace", showPace),
        })
      );
      if (ui.Section) {
        return h(ui.Section, { title: "显示与功能" }, ...rows);
      }
      return h("div", { style: { display: "flex", flexDirection: "column", gap: "8px" } }, ...rows);
    }
    return h(
      "div",
      { style: { display: "flex", flexDirection: "column", gap: "6px" } },
      h("div", null, "额度面板位置：右侧底部（已锁定）"),
      h("div", { style: { fontSize: "12px", opacity: 0.75 } }, description)
    );
  }

  const offApp = host.register("app", () => h(DetailsCardHost, null));
  let offOverlay = null;
  try {
    offOverlay = host.register("chat.overlay", ContextBridge);
  } catch (e) {}
  let offPanel = null;
  if (host.panels && typeof host.panels.register === "function") {
    try {
      offPanel = host.panels.register({
        id: "quota",
        title: () => host.t("额度", "Quota"),
        Component: () => h(QuotaSurface, { scope: "t3x-panel" }),
      });
    } catch (e) {}
  }
  let offPage = null;
  if (host.pages && typeof host.pages.register === "function") {
    try {
      offPage = host.pages.register({
        id: "home",
        title: () => host.t("额度面板", "Quota Panel"),
        Component: () => h(QuotaSurface, { scope: "t3x-page" }),
        width: "readable",
      });
    } catch (e) {}
  }
  if (typeof host.settings === "function") {
    try { host.settings(QuotaSettings); } catch (e) {}
  }

  return function () {
    try { if (typeof offApp === "function") offApp(); } catch (e) {}
    try { if (typeof offOverlay === "function") offOverlay(); } catch (e) {}
    try { if (typeof offPanel === "function") offPanel(); } catch (e) {}
    try { if (typeof offPage === "function") offPage(); } catch (e) {}
    removeAllDetailsSlots();
  };
})();
