// T3 Code Extensions (T3X) wrapper for T3 Quota Panel v2.3.3.
// Generated deterministically by scripts/build_bundle.py from src/t3x/web/{identity,settings_helpers,settings_form,settings,alerts,commands,tray,host}.js.
return (function () {
const JADE_PANEL_VERSION = "2.3.3";
  function normalizeRelayToken(raw) {
    const t = String(raw || "").trim();
    if (!t) return "";
    if (/^opencode(\s+go)?$/i.test(t)) return "OpenCode Go";
    if (/^workbuddy([-\s_]+local)?$/i.test(t)) return "WorkBuddy";
    if (/^codebuddy([-\s_]+local)?$/i.test(t)) return "CodeBuddy";
    if (/^openrouter$/i.test(t)) return "OpenRouter";
    if (/^siliconflow$/i.test(t)) return "SiliconFlow";
    if (/^(moonshot|kimi)$/i.test(t)) return "Kimi";
    if (/^deepseek$/i.test(t)) return "DeepSeek";
    if (/^(glm|zhipu|chatglm)$/i.test(t)) return "GLM";
    if (/^minimax$/i.test(t)) return "MiniMax";
    if (/^(qwen|dashscope|tongyi)$/i.test(t)) return "Qwen";
    if (/^qoder$/i.test(t)) return "Qoder";
    if (/^gemini(\s+cli)?$/i.test(t)) return "Gemini CLI";
    if (/^cline$/i.test(t)) return "Cline";
    if (/^amp$/i.test(t)) return "Amp";
    if (/^(auggie|augment)$/i.test(t)) return "Auggie";
    if (/^goose$/i.test(t)) return "Goose";
    if (/^devin$/i.test(t)) return "Devin";
    if (/^junie$/i.test(t)) return "Junie";
    return t;
  }

  function brandFromRelayName(raw) {
    const s = String(raw || "").toLowerCase();
    if (s.includes("opencode")) return "opencode";
    if (s.includes("workbuddy")) return "workbuddy";
    if (s.includes("openrouter")) return "openrouter";
    if (s.includes("siliconflow")) return "siliconflow";
    if (s.includes("deepseek")) return "deepseek";
    if (s.includes("kimi") || s.includes("moonshot")) return "kimi";
    if (s.includes("glm") || s.includes("zhipu") || s.includes("chatglm")) return "glm";
    if (s.includes("minimax")) return "minimax";
    if (s.includes("qwen") || s.includes("tongyi") || s.includes("dashscope")) return "qwen";
    if (s.includes("codebuddy")) return "codebuddy";
    if (s.includes("qoder")) return "qoder";
    if (s.includes("gemini")) return "gemini";
    if (s.includes("claude")) return "claude";
    if (s.includes("cline")) return "cline";
    if (s.includes("amp")) return "amp";
    if (s.includes("auggie") || s.includes("augment")) return "auggie";
    if (s.includes("goose")) return "goose";
    if (s.includes("devin")) return "devin";
    if (s.includes("junie")) return "junie";
    return "relay";
  }

  function cleanOfficialPlan(rawPlan) {
    const s = String(rawPlan || "").trim();
    if (!s || /^(google|personal|default)\s+account$/i.test(s) || /^api\s*key$/i.test(s)) return "";
    return s
      .replace(/^(chatgpt|claude|openai|dsh)\s+/i, "")
      .replace(/\s+(subscription|plan|account)$/i, "")
      .trim();
  }

  function groupIdentity(group) {
    const rawDriver = String((group && group.driver) || "").trim();
    const lowDriver = rawDriver.toLowerCase();
    const rawName = String((group && group.name) || "").trim();
    const rawId = String((group && group.id) || rawName || "group").trim();

    if (lowDriver) {
      if (lowDriver === "codex") return { key: "codex", driver: "codex", name: "Codex", relay: "", carrier: "codex" };
      if (lowDriver === "antigravity") return { key: "antigravity", driver: "antigravity", name: "Antigravity", relay: "", carrier: "antigravity" };
      if (lowDriver === "claudeagent" || lowDriver === "claude") return { key: "claude", driver: "claudeAgent", name: "Claude", relay: "", carrier: "claude" };
      if (lowDriver === "opencode") return { key: "opencode", driver: "opencode", name: "OpenCode", relay: "", carrier: "opencode" };
      if (lowDriver === "grok") return { key: "grok", driver: "grok", name: rawName || "Grok", relay: "", carrier: "grok" };
      if (lowDriver === "cursor") return { key: "cursor", driver: "cursor", name: rawName || "Grok Build", relay: "", carrier: "cursor" };
      if (lowDriver === "pi") return { key: "pi", driver: "pi", name: "Pi", relay: "", carrier: "pi" };
      if (lowDriver === "githubcopilot" || lowDriver === "copilot") return { key: "githubCopilot", driver: "githubCopilot", name: "Copilot", relay: "", carrier: "githubCopilot" };
      if (lowDriver === "kiro") return { key: "kiro", driver: "kiro", name: "Kiro", relay: "", carrier: "kiro" };
      if (lowDriver === "muse") return { key: "muse", driver: "muse", name: "Muse", relay: "", carrier: "muse" };
      if (lowDriver === "workbuddy") return { key: "workbuddy", driver: "workbuddy", name: "WorkBuddy", relay: "", carrier: "workbuddy" };
      if (lowDriver === "deepseek") return { key: "deepseek", driver: "deepseek", name: "DeepSeek", relay: "", carrier: "deepseek" };
      if (lowDriver === "glm" || lowDriver === "zhipu") return { key: "glm", driver: "glm", name: "GLM", relay: "", carrier: "glm" };
      if (lowDriver === "minimax") return { key: "minimax", driver: "minimax", name: "MiniMax", relay: "", carrier: "minimax" };
      if (lowDriver === "kimi" || lowDriver === "moonshot") return { key: "kimi", driver: "kimi", name: "Kimi", relay: "", carrier: "kimi" };
      if (lowDriver === "qwen") return { key: "qwen", driver: "qwen", name: "Qwen", relay: "", carrier: "qwen" };
      if (lowDriver === "codebuddy") return { key: "codebuddy", driver: "codebuddy", name: "CodeBuddy", relay: "", carrier: "codebuddy" };
      if (lowDriver === "qoder") return { key: "qoder", driver: "qoder", name: "Qoder", relay: "", carrier: "qoder" };
      if (lowDriver === "gemini" || lowDriver === "geminicli") return { key: "gemini", driver: "gemini", name: "Gemini CLI", relay: "", carrier: "gemini" };
      if (lowDriver === "cline") return { key: "cline", driver: "cline", name: "Cline", relay: "", carrier: "cline" };
      if (lowDriver === "amp") return { key: "amp", driver: "amp", name: "Amp", relay: "", carrier: "amp" };
      if (lowDriver === "auggie" || lowDriver === "augment") return { key: "auggie", driver: "auggie", name: "Auggie", relay: "", carrier: "auggie" };
      if (lowDriver === "goose") return { key: "goose", driver: "goose", name: "Goose", relay: "", carrier: "goose" };
      if (lowDriver === "devin") return { key: "devin", driver: "devin", name: "Devin", relay: "", carrier: "devin" };
      if (lowDriver === "junie") return { key: "junie", driver: "junie", name: "Junie", relay: "", carrier: "junie" };
      if (lowDriver === "openrouter") return { key: "openrouter", driver: "openrouter", name: "OpenRouter", relay: "", carrier: "openrouter" };
      if (lowDriver === "siliconflow") return { key: "siliconflow", driver: "siliconflow", name: "SiliconFlow", relay: "", carrier: "siliconflow" };
      if (lowDriver === "fx") return { key: "fx", driver: "fx", name: "fx", relay: "", carrier: "fx" };
      if (lowDriver === "balances") return { key: "balances", driver: "balances", name: "余额", relay: "", carrier: "balances" };
    }

    const parts = rawName.split(/\s*[·|]\s*/).map((s) => s.trim()).filter(Boolean);
    const tail = (parts[parts.length - 1] || "").toLowerCase();
    if (tail === "codex") return { key: "codex", driver: "codex", name: "Codex", relay: "", carrier: "codex" };
    if (tail === "antigravity") return { key: "antigravity", driver: "antigravity", name: "Antigravity", relay: "", carrier: "antigravity" };

    if (parts.some((p) => /^dsh\b/i.test(p))) {
      let lastDshIdx = -1;
      for (let i = parts.length - 1; i >= 0; i--) {
        if (/^dsh\b/i.test(parts[i])) { lastDshIdx = i; break; }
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
      const relayKey = relay.toLowerCase().replace(/\s+go$/, "");
      return { key: "dsh:" + (relayKey || "opencode"), driver: "dsh", name: "DSH", relay: relay || "OpenCode Go", carrier: "dsh" };
    }

    if (parts.some((p) => /^workbuddy\b/i.test(p))) {
      const rest = parts.filter((p) => !/^workbuddy$/i.test(p)).map(normalizeRelayToken).filter(Boolean);
      const relay = rest.join(" · ");
      return { key: "workbuddy:" + (relay ? relay.toLowerCase() : "default"), driver: "workbuddy", name: "WorkBuddy", relay, carrier: "workbuddy" };
    }

    if (parts.some((p) => /^(余额|balances?)$/i.test(p))) {
      const rest = parts.filter((p) => !/^(余额|balances?)$/i.test(p)).map(normalizeRelayToken).filter(Boolean);
      const relay = rest.join(" · ");
      return { key: "balances:" + (relay ? relay.toLowerCase() : "default"), driver: "balances", name: "余额", relay: relay || "API", carrier: "balances" };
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
      fx: ["fx", "fx", "fx"],
      balances: ["balances", "balances", "余额"],
    };
    if (Object.prototype.hasOwnProperty.call(standalone, first)) {
      const [key, driver, name] = standalone[first];
      const relay = parts.slice(1).map(normalizeRelayToken).filter((x) => x && x.toLowerCase() !== first).join(" · ");
      return { key, driver, name, relay, carrier: key };
    }

    const name = parts[0] || rawName || rawId || "Relay";
    const relay = parts.slice(1).map(normalizeRelayToken).filter(Boolean).join(" · ");
    return { key: "relay:" + (name + ":" + relay).toLowerCase(), driver: "relay", name, relay, carrier: "relay" };
  }

  function quotaPlan(identity, group) {
    const rawWindows = Array.isArray(group && group.windows) ? group.windows : [];
    for (const w of rawWindows) {
      const accs = Array.isArray(w && w.accounts) ? w.accounts : [];
      const found = accs.find((a) => {
        const p = a && typeof a.plan === "string" ? a.plan.trim() : "";
        return p && !/^(google|personal|default)\s+account$/i.test(p);
      });
      if (found) return cleanOfficialPlan(found.plan);
    }
    return identity && identity.relay ? identity.relay : "";
  }

  function windowSignature(wins) {
    return (wins || [])
      .map((w) => {
        const u = Number.isFinite(w.usedPercent)
          ? Math.round(w.usedPercent * 10)
          : Number.isFinite(w.remainingPercent)
            ? Math.round((100 - w.remainingPercent) * 10)
            : -1;
        const acc0 = Array.isArray(w.accounts) && w.accounts[0] ? w.accounts[0] : null;
        const reset = (w.refill && w.refill.at) || (acc0 && acc0.resetsAt) || "";
        return [String(w.kind || ""), String(w.label || "").trim(), u, String(reset)].join("|");
      })
      .sort()
      .join(";;");
  }

  function normalizeWindows(rawWindows, driverKey) {
    const list = Array.isArray(rawWindows) ? rawWindows : [];
    const hasPrimaryOrSec = driverKey === "codex" && list.some((w) => w && /^(primary|secondary)$/.test(String(w.id || "").split(":").pop() || ""));
    return list
      .filter((w) => {
        if (!w) return false;
        if (hasPrimaryOrSec && /(^|:)individual$/.test(String(w.id || ""))) return false;
        return true;
      })
      .map((w) => {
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
      })
      .filter((w) => Number.isFinite(w.usedPercent) && w.usedPercent >= 0);
  }

  function extractAccountTag(group) {
    const rawWindows = Array.isArray(group && group.windows) ? group.windows : [];
    for (const w of rawWindows) {
      const accs = Array.isArray(w && w.accounts) ? w.accounts : [];
      for (const a of accs) {
        const p = a && typeof a.plan === "string" ? a.plan.trim() : "";
        if (p === "订阅" || p === "中转") return p;
      }
    }
    return "";
  }

  function channelTagFor(name, rawName, accountPlan) {
    if (accountPlan === "订阅" || accountPlan === "中转") return accountPlan;
    const nLow = String(name || "").toLowerCase();
    if (nLow.includes("opencode")) return "订阅";
    return "中转";
  }

  function quotaDataFromHost(state) {
    try {
      const carriers = new Map();
      const seen = new Set();
      const seenMeta = new Map();
      const nativeKeys = new Set();
      const rawGroups = Array.isArray(state && state.groups) ? state.groups : [];
      const sortedGroups = [...rawGroups].sort((a, b) => {
        const an = a && a.driver ? 0 : 1;
        const bn = b && b.driver ? 0 : 1;
        return an - bn;
      });
      const checkedAt = new Date().toISOString();

      let nativeOpencodeSig = "";
      for (const group of sortedGroups) {
        const identity = groupIdentity(group);
        const hasDriver = Boolean(String((group && group.driver) || "").trim());
        const rawNameLow = String((group && group.name) || "").trim().toLowerCase();
        const sig = windowSignature(group && group.windows);

        if (hasDriver) {
          nativeKeys.add(identity.key);
          if (identity.key === "opencode") nativeOpencodeSig = sig;
        }

        let instanceKey = identity.key;
        if (seen.has(instanceKey)) {
          const isMirror = !hasDriver && (identity.key === "codex" || identity.key === "antigravity" || nativeKeys.has(identity.key));
          if (isMirror) continue;
          const prevList = seenMeta.get(identity.key) || [];
          if (!hasDriver && prevList.some((m) => (rawNameLow && m.rawNameLow === rawNameLow) || (sig && m.sig === sig))) continue;
          const gid = String((group && group.id) || "").trim();
          const candidateKey = gid ? identity.key + "#" + gid : identity.key + "#" + seen.size;
          if (seen.has(candidateKey)) continue;
          instanceKey = candidateKey;
        }
        if (!hasDriver && identity.key === "dsh:opencode" && nativeOpencodeSig && sig && sig === nativeOpencodeSig) continue;

        seen.add(instanceKey);
        const metaList = seenMeta.get(identity.key) || [];
        metaList.push({ hasDriver, rawNameLow, sig });
        seenMeta.set(identity.key, metaList);

        const windows = normalizeWindows(group && group.windows, identity.key);

        if (identity.driver === "dsh") {
          let dshCarrier = carriers.get("dsh");
          if (!dshCarrier) {
            dshCarrier = { instanceId: "dsh", driver: "dsh", enabled: true, displayName: "DSH", plan: "", official: false, channels: [], usageLimits: { checkedAt, windows: [] } };
            carriers.set("dsh", dshCarrier);
          }
          const chName = identity.relay || "OpenCode Go";
          dshCarrier.channels.push({ id: instanceKey, brand: brandFromRelayName(chName), name: chName, tag: channelTagFor(chName, group && group.name, extractAccountTag(group)), windows });
          dshCarrier.usageLimits.windows.push(...windows);
          continue;
        }

        if (identity.driver === "balances") {
          let balCarrier = carriers.get("balances");
          if (!balCarrier) {
            balCarrier = { instanceId: "balances", driver: "balances", enabled: true, displayName: "余额", plan: "", official: false, channels: [], usageLimits: { checkedAt, windows: [] } };
            carriers.set("balances", balCarrier);
          }
          const chName = identity.relay || "API";
          balCarrier.channels.push({ id: instanceKey, brand: brandFromRelayName(chName), name: chName, tag: channelTagFor(chName, group && group.name, extractAccountTag(group)), windows });
          balCarrier.usageLimits.windows.push(...windows);
          continue;
        }

        if (!hasDriver && identity.relay && carriers.has(identity.carrier)) {
          const hostCarrier = carriers.get(identity.carrier);
          hostCarrier.channels = hostCarrier.channels || [];
          const chName = identity.relay;
          hostCarrier.channels.push({ id: instanceKey, brand: brandFromRelayName(chName), name: chName, tag: channelTagFor(chName, group && group.name, extractAccountTag(group)), windows });
          hostCarrier.usageLimits.windows.push(...windows);
          continue;
        }

        const rawPlan = quotaPlan(identity, group);
        const isOfficial = hasDriver;
        const plan = isOfficial ? (rawPlan ? "官方 · " + rawPlan : "官方") : rawPlan;
        carriers.set(instanceKey, { instanceId: instanceKey, driver: identity.driver, enabled: true, displayName: identity.name, plan, official: isOfficial, auth: plan ? { label: plan } : undefined, channels: null, usageLimits: { checkedAt, windows } });
      }

      return { providers: [...carriers.values()], sources: [], notices: Array.isArray(state && state.notices) ? state.notices.filter((x) => typeof x === "string" && x.trim()) : [] };
    } catch {
      return { providers: [], sources: [], notices: [] };
    }
  }

  function localYmd(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function effectiveBudgetStartDay(b, nowDate) {
    if (b && b.budgetCycle === "monthly") {
      const targetDay = Math.max(1, Math.min(28, Math.round(Number(b.budgetResetDay) || 1)));
      const y = nowDate.getFullYear();
      const m = nowDate.getMonth();
      const d = nowDate.getDate();
      if (d >= targetDay) return localYmd(new Date(y, m, targetDay));
      const prevYear = m === 0 ? y - 1 : y;
      const prevMonth = m === 0 ? 11 : m - 1;
      const lastDay = new Date(prevYear, prevMonth + 1, 0).getDate();
      return localYmd(new Date(prevYear, prevMonth, Math.min(targetDay, lastDay)));
    }
    return String((b && b.budgetStart) || "").trim();
  }

  function mergeBuiltinGroups(state, builtinGroups) {
    if (!Array.isArray(builtinGroups) || !builtinGroups.length) return state;
    const baseGroups = Array.isArray(state && state.groups) ? [...state.groups] : [];
    const liveIds = new Set();
    const liveNames = new Set();
    let hasDshGoLive = false;
    let hasWorkbuddyLive = false;
    for (const g of baseGroups) {
      if (!g || !Array.isArray(g.windows) || !g.windows.length) continue;
      if (g.id) liveIds.add(String(g.id));
      const gName = String(g.name || "").trim().toLowerCase();
      if (gName) liveNames.add(gName);
      const winBlob = g.windows.map((w) => String((w && (w.id || w.label)) || "")).join(" ").toLowerCase();
      const drv = String(g.providerInstanceId || g.driver || "").toLowerCase();
      if ((/dsh/.test(gName) || /dsh/.test(drv)) && (/go_rolling|go_weekly|go_monthly|opencode\s*go/.test(gName + " " + winBlob) || /\bdsh\s*·\s*go\b/.test(gName))) {
        hasDshGoLive = true;
      }
      if (/workbuddy/.test(gName + " " + String(g.id || "").toLowerCase() + " " + winBlob)) {
        hasWorkbuddyLive = true;
      }
    }
    for (const bg of builtinGroups) {
      if (!bg || !Array.isArray(bg.windows) || !bg.windows.length) continue;
      const bid = String(bg.id || "");
      const bName = String(bg.name || "").trim().toLowerCase();
      if (bid && liveIds.has(bid)) continue;
      if (bName && liveNames.has(bName)) continue;
      if (bid === "dsh-go" && hasDshGoLive) continue;
      if (/workbuddy/i.test(bid + " " + bName) && hasWorkbuddyLive) continue;
      baseGroups.push(bg);
      if (bid) liveIds.add(bid);
      if (bName) liveNames.add(bName);
    }
    return { ...(state || {}), groups: baseGroups };
  }

  function applyBudgetLedgers(providers, budgets, usageBundle) {
    if (!Array.isArray(budgets) || !budgets.length) return providers;
    const uEntry = (usageBundle && (usageBundle["30d"] || usageBundle["7d"] || usageBundle["24h"])) || null;
    const buckets = uEntry && uEntry.status === "ready" && uEntry.summary && Array.isArray(uEntry.summary.buckets) ? uEntry.summary.buckets : [];
    const out = Array.isArray(providers) ? providers.map((p) => ({ ...p, channels: Array.isArray(p.channels) ? [...p.channels] : p.channels, usageLimits: p.usageLimits ? { ...p.usageLimits, windows: [...(p.usageLimits.windows || [])] } : p.usageLimits })) : [];
    const fmt = (v) => {
      const n = Number(v || 0);
      if (!Number.isFinite(n) || n <= 0) return "0";
      return Math.abs(n - Math.round(n)) < 0.05 ? String(Math.round(n)) : n.toFixed(1);
    };
    const nowDate = new Date();
    const nowIso = nowDate.toISOString();

    for (const b of budgets) {
      if (!b || typeof b !== "object") continue;
      const provFilter = String(b.budgetProvider || "all").toLowerCase();
      const startDay = effectiveBudgetStartDay(b, nowDate);
      const calBal = (b.budgetCalibratedBalance !== null && b.budgetCalibratedBalance !== undefined && b.budgetCalibratedBalance !== "" && Number.isFinite(Number(b.budgetCalibratedBalance)))
        ? Number(b.budgetCalibratedBalance)
        : null;
      const calAt = String(b.budgetCalibratedAt || "").trim();
      const useCalibration = calBal !== null && calAt && (!startDay || calAt >= startDay);
      const cutoffDay = useCalibration ? calAt : startDay;
      let spent = 0;
      for (const bk of buckets) {
        if (!bk || typeof bk !== "object") continue;
        const dayStr = String(bk.day || (bk.hourStart || "").slice(0, 10));
        if (cutoffDay && dayStr && dayStr < cutoffDay) continue;
        if (provFilter && provFilter !== "all") {
          const bkProv = String(bk.provider || bk.driver || bk.providerInstanceId || bk.model || "").toLowerCase();
          if (!bkProv.includes(provFilter)) continue;
        }
        spent += Number(bk.costUsd) || 0;
      }
      spent = Math.max(0, Math.round(spent * 100) / 100);
      const total = Number(b.budgetTotal) || 0;
      const unit = String(b.unit || "$");
      const rem = useCalibration ? Math.max(0, Math.round((calBal - spent) * 100) / 100) : Math.max(0, total - spent);
      const effSpent = useCalibration && total > 0 ? Math.max(0, total - rem) : spent;
      const win = total > 0
        ? {
            id: "budget_" + b.id,
            kind: "other",
            label: "额度 " + unit + fmt(rem) + "/" + unit + fmt(total),
            usedPercent: Math.min(100, Math.max(0, Math.round((effSpent / total) * 1000) / 10)),
            resetsAt: null,
          }
        : {
            id: "spent_" + b.id,
            kind: "other",
            label: useCalibration ? ("余额 " + unit + fmt(rem)) : ("已花 " + unit + fmt(spent)),
            usedPercent: 0,
            resetsAt: null,
          };
      const chObj = {
        id: "budget:" + b.id,
        brand: brandFromRelayName(b.label || b.id),
        name: b.label || b.id,
        tag: "中转",
        windows: [win],
      };
      const targetCarrier = b.carrier === "standalone" ? "budget-" + b.id : (b.carrier || "balances");
      if (targetCarrier === "balances") {
        let bc = out.find((p) => p.instanceId === "balances" || p.driver === "balances");
        if (!bc) {
          bc = { instanceId: "balances", driver: "balances", enabled: true, displayName: "余额", plan: "", official: false, channels: [], usageLimits: { checkedAt: nowIso, windows: [] } };
          out.push(bc);
        }
        bc.channels = [...(bc.channels || []).filter((c) => c.id !== chObj.id), chObj];
        bc.usageLimits.windows.push(win);
      } else if (b.carrier === "standalone") {
        out.push({ instanceId: targetCarrier, driver: brandFromRelayName(b.label || b.id), enabled: true, displayName: b.label || b.id, plan: "", official: false, channels: null, usageLimits: { checkedAt: nowIso, windows: [win] } });
      } else {
        let hostC = out.find((p) => p.instanceId === targetCarrier || p.driver === targetCarrier);
        if (hostC) {
          hostC.channels = [...(hostC.channels || []).filter((c) => c.id !== chObj.id), chObj];
          hostC.usageLimits.windows.push(win);
        }
      }
    }
    return out;
  }

  function buildCarrierPulse(providers) {
    const carriers = {};
    let bestAlternative = null;
    for (const p of Array.isArray(providers) ? providers : []) {
      if (p && p.driver === "balances") continue;
      const wins = (p && p.usageLimits && Array.isArray(p.usageLimits.windows) ? p.usageLimits.windows : []).filter((w) => {
        if (!w || !Number.isFinite(w.usedPercent)) return false;
        const wid = String(w.id || "");
        const lbl = String(w.label || wid);
        if (w.kind === "balance" || /余额|不限额|已花|balance|credit|unlimited|spent/i.test(lbl)) return false;
        if (p.driver === "antigravity" && (/3p[-_]|agy_3p_/i.test(wid) || /claude|gpt/i.test(lbl))) return false;
        return true;
      });
      if (!wins.length) continue;
      const rolling = wins.find((w) => /5\s*h|5\s*小时|session|rolling|five_hour|primary/i.test(String(w.id || "") + " " + String(w.label || "")));
      const minRem = Math.round(Math.max(0, Math.min(100, 100 - (rolling ? rolling.usedPercent : Math.max(...wins.map((w) => w.usedPercent))))));
      const id = String(p.driver || p.instanceId || p.displayName || "").toLowerCase();
      const normId = id.includes("antigravity") ? "antigravity" : id.includes("codex") ? "codex" : id.includes("claude") ? "claude" : id.includes("dsh") ? "dsh" : id;
      const label = String(p.displayName || normId);
      carriers[normId] = { remPct: minRem, label };
      if (!bestAlternative || minRem > bestAlternative.remPct) bestAlternative = { id: normId, label, remPct: minRem };
    }
    return { updatedAt: Date.now(), carriers, bestAlternative };
  }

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

  function renderRelayDraftForm(ctx) {
    const { h, t, styles, field, draft, patchDraft, relayBusy, runDetect, runTest, runSave, setDraft } = ctx;
    const { btnStyle, primaryBtnStyle, inputStyle } = styles;
    const isBudget = draft.protocol === "budget";
    const isNewapiUser = draft.protocol === "newapi-user";
    const isCustom = draft.protocol === "custom";
    const authPayload = () => ({
      ...draft,
      apiKeyEnv: draft.authMode === "env" ? draft.apiKeyEnv : "",
      secretRef: draft.authMode === "secret" ? draft.secretRef : "",
      secretValue: draft.authMode === "secret" ? draft.secretValue : "",
      headers: parseHeadersText(draft.headersText),
    });

    return h("div", {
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
      !isBudget ? h("button", { type: "button", style: btnStyle, disabled: relayBusy, onClick: () => runDetect(authPayload()) }, t("探测", "Detect")) : null,
      h("button", { type: "button", style: btnStyle, disabled: relayBusy, onClick: () => runTest(authPayload()) }, t("测试", "Test")),
      h("button", { type: "button", style: primaryBtnStyle, disabled: relayBusy, onClick: runSave }, t("保存", "Save")),
      h("button", { type: "button", style: btnStyle, onClick: () => setDraft(null) }, t("取消", "Cancel"))
    ));
  }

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

  function evaluateLowQuotaAlerts(ctx) {
    const {
      host,
      notifyLowQuota,
      nextData,
      history,
      hiddenNames,
      hiddenChannels,
      langPref,
      hostLang,
      sentAlertsRef,
      writeRawPref,
      openNativeUsagePage,
      callServerSafe,
      canServerCall,
    } = ctx;
    if (!notifyLowQuota) return;
    const canDesktop = Boolean(host.system && typeof host.system.notify === "function");
    const canWebhook = typeof canServerCall === "function" && canServerCall() && typeof callServerSafe === "function";
    if (!canDesktop && !canWebhook) return;
    const isEn = langPref === "en" ? true : (langPref === "zh" ? false : hostLang === "en");
    const trAlert = (zh, en) => (isEn ? en : zh);
    const sent = sentAlertsRef.current;
    let dirty = false;
    const nowMs = Date.now();
    const d = new Date(nowMs);
    const dayKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const relayMeta = (history && history.relayMeta) || {};
    const rows = typeof jadeRows === "function" ? jadeRows(nextData.providers, nextData.sources) : [];
    const markAndNotify = (key, title, body, meta) => {
      if (sent.has(key)) return;
      sent.add(key);
      dirty = true;
      if (canDesktop) {
        Promise.resolve(host.system.notify({ title, body, onClick: openNativeUsagePage })).catch(() => {});
      }
      if (canWebhook) {
        callServerSafe("webhookNotify", {
          title,
          body,
          level: "critical",
          carrier: (meta && meta.carrier) || "",
          remainingPercent: meta && typeof meta.remainingPercent === "number" ? meta.remainingPercent : null,
        }).catch(() => {});
      }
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
            trAlert(`${w.label || "周期"} 仅剩 ${leftPct}%`, `${w.label || "Window"} has ${leftPct}% left`),
            { carrier: String(r.name || r.key), remainingPercent: leftPct }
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
                : trAlert(`当前仅剩 ${unit}${num}`, `Only ${unit}${num} left`),
              { carrier: String(ch.name || slug), remainingPercent: num <= 0 ? 0 : null }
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
  }

  function registerQuotaCommands(ctx) {
    const {
      host,
      PANEL_VERSION,
      normalizeLangPref,
      readRawPref,
      readBoolPref,
      writeRawPref,
      normalizeSummaryStyle,
      detectHostLangCode,
      performSharedRefresh,
      callServerSafe,
      canServerCall,
    } = ctx;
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
    return cmdDisposers;
  }

  function renderTrayIconDataUrl(remPct, color) {
    try {
      if (typeof document === "undefined") return "";
      const canvas = document.createElement("canvas");
      canvas.width = 32;
      canvas.height = 32;
      const g = canvas.getContext("2d");
      if (!g) return "";
      const cx = 16;
      const cy = 16;
      const r = 11;
      g.clearRect(0, 0, 32, 32);
      g.lineWidth = 4;
      g.strokeStyle = "rgba(128,128,128,0.28)";
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.stroke();
      const frac = Math.max(0, Math.min(1, Number(remPct) / 100));
      if (frac > 0) {
        g.strokeStyle = color;
        g.lineCap = "round";
        g.beginPath();
        g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
        g.stroke();
      }
      g.fillStyle = color;
      g.beginPath();
      g.arc(cx, cy, 3.2, 0, Math.PI * 2);
      g.fill();
      return canvas.toDataURL("image/png");
    } catch {
      return "";
    }
  }

  function syncQuotaTray(ctx) {
    const { host, enabled, providers, sources, hiddenNames, langPref, hostLang, stateRef } = ctx;
    if (!host.tray || typeof host.tray.set !== "function") return;
    if (!stateRef.current) stateRef.current = { active: false, sig: "" };
    if (!enabled) {
      if (stateRef.current.active && typeof host.tray.clear === "function") {
        Promise.resolve(host.tray.clear()).catch(() => {});
      }
      stateRef.current = { active: false, sig: "" };
      return;
    }
    const isEn = langPref === "en" ? true : (langPref === "zh" ? false : hostLang === "en");
    const trTray = (zh, en) => (isEn ? en : zh);
    const rows = typeof jadeRows === "function" ? jadeRows(providers, sources) : [];
    const entries = [];
    for (const r of rows) {
      if (!r || !Array.isArray(r.items) || !r.items.length) continue;
      if (r.key === "balances") continue;
      if (hiddenNames.includes(r.key) || hiddenNames.includes(r.name)) continue;
      const prim = typeof jadePrimaryItems === "function" ? jadePrimaryItems(r) : r.items;
      const pctWins = prim.filter((w) => {
        if (!w || !Number.isFinite(w.value)) return false;
        if (typeof jadeIsBalanceItem === "function" && jadeIsBalanceItem(w)) return false;
        return true;
      });
      if (!pctWins.length) continue;
      const worstUsed = Math.max(...pctWins.map((w) => w.value));
      const remPct = Math.round(Math.max(0, Math.min(100, 100 - worstUsed)));
      entries.push({ label: String(r.name || r.key), remPct });
    }
    const minRem = entries.length ? Math.min(...entries.map((e) => e.remPct)) : 100;
    const color = minRem <= 10 ? "#cf4b58" : (minRem <= 30 ? "#d8890e" : "#22a06b");
    const title = entries.length ? `${minRem}%` : "--";
    const tooltip = entries.length
      ? entries.map((e) => `${e.label} ${e.remPct}%`).join(" · ")
      : trTray("T3 额度面板：暂未读取到额度", "T3 Quota Panel: no data yet");
    const items = [
      ...entries.map((e, i) => ({
        id: `info_${i}`,
        label: `${e.label}: ${trTray("剩 ", "")}${e.remPct}%${trTray("", " left")}`,
        disabled: true,
      })),
      {
        id: "refresh",
        label: trTray("立即刷新", "Refresh Quotas"),
        separatorBefore: entries.length > 0,
      },
      {
        id: "usage",
        label: trTray("打开用量页", "Open Usage Page"),
      },
      {
        id: "settings",
        label: trTray("面板设置", "Panel Settings"),
      },
    ];
    const sig = JSON.stringify([title, tooltip, color, isEn]);
    if (stateRef.current.active && stateRef.current.sig === sig) return;
    stateRef.current = { active: true, sig };
    const icon = renderTrayIconDataUrl(minRem, color);
    Promise.resolve(host.tray.set({
      title,
      tooltip,
      ...(icon ? { icon, template: false } : {}),
      items,
    })).catch(() => {});
  }

function initT3xQuotaHost() {
  if (typeof host === "undefined" || !host || !host.agent || typeof host.register !== "function") return;
  const React = host.React;
  const h = host.h;
  const SLOT_ATTR = "data-t3x-quota-slot";
  const ITEMS_SELECTOR = ".group\\/details-items";
  const HISTORY_POLL_MS = 60000;
  const PANEL_VERSION =
    typeof JADE_PANEL_VERSION === "string" && JADE_PANEL_VERSION ? JADE_PANEL_VERSION : "0.0.0-dev";
  const EMPTY_ARR = [];
  const SERVER_CALL_TIMEOUT_MS = 8000;

  let knownCatalog = [];
  const knownNamesListeners = new Set();
  function setKnownCatalog(nextProviders) {
    const seen = new Set();
    const cat = [];
    for (const p of nextProviders || []) {
      const name = String((p && p.displayName) || "").trim();
      const key = String((p && p.instanceId) || name).trim();
      if (!name || seen.has(name)) continue;
      seen.add(name);
      const chs = Array.isArray(p && p.channels) && p.channels.length
        ? p.channels.map((ch) => ({ id: String(ch.id || ch.name), filterKey: key + "::" + String(ch.id || ch.name), name: String(ch.name || ch.id), aux: false }))
        : [];
      cat.push({ key, name, channels: chs });
    }
    if (JSON.stringify(knownCatalog) === JSON.stringify(cat)) return;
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
    const callPromise = Promise.resolve().then(() => host.server.call(method, params));
    callPromise.catch(() => {});
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(`RPC timeout: ${method}`)), timeoutMs);
    });
    return Promise.race([callPromise, timeout]).finally(() => {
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
    const traySummary = useBoolPref("traySummary", false);
    const hiddenNames = useHiddenNamesPref();
    const hiddenChannels = useHiddenChannelsPref();
    const relayOrder = useRelayOrderPref();
    const lowBalanceFirst = useBoolPref("lowBalanceFirst", false);
    const sentAlertsRef = React.useRef(null);
    const trayStateRef = React.useRef({ active: false, sig: "" });
    if (!sentAlertsRef.current) sentAlertsRef.current = new Set(normalizeHiddenNames(readRawPref("notifiedAlerts", [])));
    const [refreshTick, bumpRefresh] = React.useReducer((n) => n + 1, 0);
    const usageBundle = React.useMemo(() => (u24 || u7d || u30d ? { "24h": u24, "7d": u7d, "30d": u30d } : null), [u24, u7d, u30d]);
    const builtinGroups = (history && Array.isArray(history.builtinGroups)) ? history.builtinGroups : EMPTY_ARR;
    const mergedState = React.useMemo(() => mergeBuiltinGroups(state, builtinGroups), [state, builtinGroups]);
    const rawData = React.useMemo(() => quotaDataFromHost(mergedState), [mergedState]);
    const budgets = (history && Array.isArray(history.budgets)) ? history.budgets : EMPTY_ARR;
    const nextData = React.useMemo(() => ({
      ...rawData,
      providers: applyBudgetLedgers(rawData.providers, budgets, usageBundle),
    }), [rawData, budgets, usageBundle]);
    const noticesSig = React.useMemo(() => JSON.stringify(nextData.notices || []), [nextData]);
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
      [history, lastSyncAt, hydrated, hideZero, showAux, hiddenNames, hiddenChannels, relayOrder, lowBalanceFirst, compactBar, summaryStyle, langPref, remainingPref, noticesSig]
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
      let focusTimer = 0;
      let focusSlot = null;
      let focusPrevShadow = "";
      let focusPrevRadius = "";
      const clearFocusHighlight = () => {
        if (focusTimer) {
          clearTimeout(focusTimer);
          focusTimer = 0;
        }
        if (focusSlot) {
          try {
            focusSlot.style.boxShadow = focusPrevShadow;
            focusSlot.style.borderRadius = focusPrevRadius;
          } catch {}
          focusSlot = null;
        }
      };
      const onFocusPanel = () => {
        const slot = /** @type {HTMLElement | null} */ (document.querySelector("[" + SLOT_ATTR + '="details"]'));
        if (!slot) return;
        try { slot.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch {}
        if (focusSlot !== slot) {
          clearFocusHighlight();
          focusSlot = slot;
          focusPrevShadow = slot.style.boxShadow;
          focusPrevRadius = slot.style.borderRadius;
        } else if (focusTimer) {
          clearTimeout(focusTimer);
          focusTimer = 0;
        }
        slot.style.borderRadius = "10px";
        slot.style.boxShadow = "0 0 0 2px rgba(56,189,248,0.68)";
        focusTimer = setTimeout(clearFocusHighlight, 1100);
      };
      window.addEventListener("t3x:focus-carrier-panel", onFocusPanel);
      return () => {
        window.removeEventListener("t3x:focus-carrier-panel", onFocusPanel);
        clearFocusHighlight();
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
      evaluateLowQuotaAlerts({
        host, notifyLowQuota, nextData, history, hiddenNames, hiddenChannels,
        langPref, hostLang, sentAlertsRef, writeRawPref, openNativeUsagePage,
        callServerSafe, canServerCall,
      });
    }, [notifyLowQuota, nextData, history, hiddenNames, hiddenChannels, langPref, hostLang]);

    React.useEffect(() => {
      syncQuotaTray({
        host, enabled: traySummary, providers: nextData.providers, sources: nextData.sources,
        hiddenNames, langPref, hostLang, stateRef: trayStateRef,
      });
    }, [traySummary, nextData, hiddenNames, langPref, hostLang]);

    React.useEffect(() => {
      if (!host.tray || typeof host.tray.onSelect !== "function") return undefined;
      const off = host.tray.onSelect((itemId) => {
        if (itemId === "refresh") performSharedRefresh();
        else if (itemId === "usage") openNativeUsagePage();
        else if (itemId === "settings") openNativeSettingsPage();
      });
      return () => {
        try { if (typeof off === "function") off(); } catch {}
        try {
          if (trayStateRef.current && trayStateRef.current.active && typeof host.tray.clear === "function") {
            Promise.resolve(host.tray.clear()).catch(() => {});
            trayStateRef.current = { active: false, sig: "" };
          }
        } catch {}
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

  const QuotaSettings = createQuotaSettings({
    host, React, h, canServerCall, fetchSharedHistory, writeRawPref,
    useLangPref, useHostLang, useBoolPref, useSummaryStylePref,
    useHiddenNamesPref, useHiddenChannelsPref, useRelayOrderPref,
    useKnownCatalog, useSharedHistory,
  });

  const offApp = host.register("app", () => h(DetailsCardHost, null));
  if (typeof host.settings === "function") {
    try { host.settings(QuotaSettings); } catch {}
  }

  const cmdDisposers = registerQuotaCommands({
    host, PANEL_VERSION, normalizeLangPref, readRawPref, readBoolPref,
    writeRawPref, normalizeSummaryStyle, detectHostLangCode,
    performSharedRefresh, callServerSafe, canServerCall,
  });

  return function () {
    for (const off of cmdDisposers) { try { off(); } catch {} }
    try { if (typeof offApp === "function") offApp(); } catch {}
    removeAllDetailsSlots();
  };
}

return initT3xQuotaHost();
})();
