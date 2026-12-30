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
