function jadeDisplayName(key, raw) {
  const k = String(key || "").toLowerCase()
  const r = String(raw || "").trim()
  if (k === "codex" || r === "Codex") return "Codex"
  if (k === "antigravity" || r === "Antigravity" || r === "Gemini") return "Antigravity"
  if (k === "dsh" || k === "dsh-go" || k.startsWith("dsh:") || r === "DSH · Go" || r === "DSH Go" || r === "DSH") return "DSH"
  if (k === "claude" || k === "claudeagent" || r === "Claude" || r === "Claude Code") return "Claude"
  if (k === "opencode" || r === "OpenCode") return "OpenCode"
  if (k === "grok" || r === "Grok") return "Grok"
  if (k === "cursor") return r || "Grok Build"
  if (k === "pi" || r === "Pi") return "Pi"
  if (k === "githubcopilot" || k === "copilot" || r === "GitHub Copilot" || r === "Copilot") return "Copilot"
  if (k === "kiro" || r === "Kiro") return "Kiro"
  if (k === "muse" || r === "Muse" || r === "Muse Code") return "Muse"
  if (k === "workbuddy" || k.startsWith("workbuddy:") || r === "WorkBuddy") return "WorkBuddy"
  if (k === "deepseek" || /^deepseek$/i.test(r)) return "DeepSeek"
  if (k === "glm" || k === "zhipu" || /^(glm|zhipu|chatglm)$/i.test(r)) return "GLM"
  if (k === "minimax" || /^minimax$/i.test(r)) return "MiniMax"
  if (k === "kimi" || k === "moonshot" || /^(kimi|moonshot)$/i.test(r)) return "Kimi"
  if (k === "qwen" || /^(qwen|tongyi|dashscope)$/i.test(r)) return "Qwen"
  if (k === "codebuddy" || /^codebuddy$/i.test(r)) return "CodeBuddy"
  if (k === "qoder" || /^qoder$/i.test(r)) return "Qoder"
  if (k === "gemini" || k === "geminicli" || /^gemini\s*cli$/i.test(r)) return "Gemini CLI"
  if (k === "cline" || /^cline$/i.test(r)) return "Cline"
  if (k === "amp" || /^amp$/i.test(r)) return "Amp"
  if (k === "auggie" || k === "augment" || /^(auggie|augment)$/i.test(r)) return "Auggie"
  if (k === "goose" || /^goose$/i.test(r)) return "Goose"
  if (k === "devin" || /^devin$/i.test(r)) return "Devin"
  if (k === "junie" || /^junie$/i.test(r)) return "Junie"
  if (k === "openrouter" || /^openrouter$/i.test(r)) return "OpenRouter"
  if (k === "siliconflow" || /^siliconflow$/i.test(r)) return "SiliconFlow"
  if (k === "balances" || r === "余额" || /^balances?$/i.test(r)) return "余额"
  if (k === "fx" || /^fx$/i.test(r)) return "fx"
  return r || key || "未知"
}

function jadeBrandKind(key, driver, name) {
  const d = String(driver || "").toLowerCase()
  const k = String(key || "").toLowerCase()
  const n = String(name || "").toLowerCase()
  if (d === "dsh" || k === "dsh" || k === "dsh-go" || k.startsWith("dsh:") || n === "dsh") return "dsh"
  if (d === "codex" || k === "codex" || n === "codex") return "codex"
  if (d === "antigravity" || k === "antigravity" || n === "antigravity") return "antigravity"
  if (d === "claudeagent" || d === "claude" || k === "claude" || k === "claudeagent" || n === "claude" || n === "claude code") return "claude"
  if (d === "opencode" || k === "opencode" || n === "opencode") return "opencode"
  if (d === "cursor" || k === "cursor" || n === "cursor" || n === "grok build") return "cursor"
  if (d === "grok" || k === "grok" || n === "grok") return "grok"
  if (d === "pi" || k === "pi" || n === "pi") return "pi"
  if (d === "githubcopilot" || d === "copilot" || k === "githubcopilot" || k === "copilot" || n === "copilot" || n === "github copilot") return "copilot"
  if (d === "kiro" || k === "kiro" || n === "kiro") return "kiro"
  if (d === "muse" || k === "muse" || n === "muse" || n === "muse code") return "muse"
  if (d === "workbuddy" || k === "workbuddy" || k.startsWith("workbuddy:") || n === "workbuddy") return "workbuddy"
  if (d === "deepseek" || k === "deepseek" || n === "deepseek") return "deepseek"
  if (d === "glm" || d === "zhipu" || k === "glm" || k === "zhipu" || n === "glm" || n === "zhipu" || n === "chatglm") return "glm"
  if (d === "minimax" || k === "minimax" || n === "minimax") return "minimax"
  if (d === "kimi" || d === "moonshot" || k === "kimi" || k === "moonshot" || n === "kimi" || n === "moonshot") return "kimi"
  if (d === "qwen" || k === "qwen" || n === "qwen" || n === "tongyi" || n === "dashscope") return "qwen"
  if (d === "codebuddy" || k === "codebuddy" || n === "codebuddy") return "codebuddy"
  if (d === "qoder" || k === "qoder" || n === "qoder") return "qoder"
  if (d === "gemini" || d === "geminicli" || k === "gemini" || k === "geminicli" || n === "gemini cli" || n === "gemini") return "gemini"
  if (d === "cline" || k === "cline" || n === "cline") return "cline"
  if (d === "amp" || k === "amp" || n === "amp") return "amp"
  if (d === "auggie" || d === "augment" || k === "auggie" || k === "augment" || n === "auggie" || n === "augment") return "auggie"
  if (d === "goose" || k === "goose" || n === "goose") return "goose"
  if (d === "devin" || k === "devin" || n === "devin") return "devin"
  if (d === "junie" || k === "junie" || n === "junie") return "junie"
  if (d === "openrouter" || k === "openrouter" || n === "openrouter") return "openrouter"
  if (d === "siliconflow" || k === "siliconflow" || n === "siliconflow") return "siliconflow"
  if (d === "balances" || k === "balances" || n === "余额" || n === "balances") return "balances"
  if (d === "fx" || k === "fx" || n === "fx") return "fx"
  return "relay"
}

function jadePlanLabel(key, rawPlan, sourceLabel, accountLabel) {
  const name = jadeDisplayName(key, "").toLowerCase()
  const explicit = String(rawPlan || "").trim()
  if (explicit && !/^(google|personal|default)\s+account$/i.test(explicit) && !/^api\s*key$/i.test(explicit)) {
    const cleaned = explicit
      .replace(/^(chatgpt|claude|openai|dsh)\s+/i, "")
      .replace(/\s+(subscription|plan|account)$/i, "")
      .trim()
    if (cleaned) return cleaned
  }
  const candidates = [sourceLabel, accountLabel]
  for (const src of candidates) {
    const text = String(src || "").trim()
    if (!text) continue
    const parts = text.split(/\s*[·|/:]\s*|\s+-\s+/).map(s => s.trim()).filter(Boolean)
    if (parts.length < 2) continue
    const filtered = parts.filter(p => {
      const low = p.toLowerCase()
      return low !== name && low !== "dsh" && low !== "codex" && low !== "antigravity"
    })
    if (!filtered.length) continue
    let picked = filtered[filtered.length - 1]
    if (/^go$/i.test(picked) && filtered.length >= 2) picked = filtered[filtered.length - 2]
    if (/^go$/i.test(picked)) continue
    picked = picked.replace(/^opencode\s+go$/i, "OpenCode").trim()
    if (picked) return picked
  }
  return ""
}

function jadePeriodInfo(w, opts={}) {
  const wid = String((w && w.id) || "").toLowerCase()
  const kind = String((w && w.kind) || "").toLowerCase()
  const raw = String((w && w.label) || "").trim()
  const dur = w && w.windowDurationMins
  const inSub = opts && opts.inSubChannel === true
  if (raw === "Claude and GPT session" || wid.includes("3p-5h") || wid.includes("3p_5h")) {
    return inSub ? ["5 小时", "Antigravity · Claude / GPT 5 小时额度"] : ["Claude/G 5h", "Antigravity · Claude / GPT 5 小时额度"]
  }
  if (raw === "Claude and GPT weekly" || wid.includes("3p-weekly") || wid.includes("3p_weekly")) {
    return inSub ? ["每周", "Antigravity · Claude / GPT 每周额度"] : ["Claude/G 周", "Antigravity · Claude / GPT 每周额度"]
  }
  const scopedClaude = /seven_day_([a-z0-9_-]+)/i.exec(wid)
  if (scopedClaude) {
    const model = scopedClaude[1].replace(/[_-]+/g, " ").replace(/\b([a-z])/g, (_, c) => c.toUpperCase())
    return [model + " 周", "Claude " + model + " 每周额度"]
  }
  if (wid.includes("monthly_spend") || wid.includes("extra_usage")) return ["月度额度", "Claude 月度额外额度"]
  if (wid.includes("totalpercentused") || raw === "总体") return ["总额", "总体额度"]
  if (wid.includes("autopercentused") || raw === "Cursor Models" || raw === "Cursor 模型") return ["自动", "Cursor 模型额度"]
  if (wid.includes("apipercentused") || raw === "Other Models" || raw === "其他模型") return ["第三方", "第三方模型额度"]
  if (dur === 300 || raw === "5 小时" || raw === "Gemini 5h" || raw === "Session" || kind === "session" || /(^|[:_-])(5h|five_hour|rolling)($|[:_-])/.test(wid)) {
    return ["5 小时", raw === "Gemini 5h" ? "Antigravity · Gemini 5 小时额度" : "5 小时额度"]
  }
  if (dur === 1440 || raw === "Daily" || raw === "每日" || kind === "daily") return ["每日", "每日额度"]
  if (dur === 10080 || raw === "Weekly" || raw === "Gemini 周" || raw === "每周" || kind === "weekly" || wid === "seven_day" || wid.includes("gemini-weekly") || wid.includes("weekly")) {
    return ["每周", raw === "Gemini 周" ? "Antigravity · Gemini 每周额度" : "每周额度"]
  }
  if (raw === "Monthly" || raw === "每月" || kind === "monthly" || wid.includes("monthly")) return ["每月", "每月额度"]
  const fallback = raw || (w && w.kind) || "周期"
  return [fallback, fallback]
}

function jadeIsDistinctPoolWindow(w) {
  const s = (String((w && w.wid) || w?.id || "") + " " + String((w && w.label) || "")).toLowerCase()
  return /3p[-_]5h|3p[-_]weekly|agy_3p_|seven_day_|autopercentused|apipercentused|monthly_spend|extra_usage|claude and gpt/.test(s)
}

function jadeWindowToItem(w, inSubChannel=false) {
  const [label, fullLabel] = jadePeriodInfo(w, { inSubChannel })
  return {
    key: (w.kind || "") + ":" + (w.label || w.id || w.windowDurationMins || ""),
    wid: String(w.id || ""),
    kind: String(w.kind || ""),
    windowDurationMins: w.windowDurationMins,
    label,
    fullLabel,
    value: Math.max(0, Math.min(100, w.usedPercent)),
    reset: Date.parse(w.resetsAt),
    pace: w.pace === "ahead" || w.pace === "on" || w.pace === "under" ? w.pace : null,
    timeLeftPercent: Number.isFinite(w.timeLeftPercent) ? Math.max(0, Math.min(100, w.timeLeftPercent)) : null,
    accounts: Array.isArray(w.accounts) ? w.accounts : [],
  }
}

function jadeSplitAntigravityChannels(items) {
  const hasGemini = items.some(it => /gemini|agy_(5h|weekly)$/.test(it.wid.toLowerCase()))
  const has3p = items.some(it => /3p[-_]|agy_3p_/.test(it.wid.toLowerCase()) || /claude\/g|claude and gpt/i.test(it.fullLabel))
  if (!(hasGemini && has3p)) return null
  const gemini = []
  const third = []
  for (const it of items) {
    const is3p = /3p[-_]|agy_3p_/.test(it.wid.toLowerCase()) || /claude\/g|claude and gpt/i.test(it.fullLabel)
    if (is3p) {
      const [label, fullLabel] = jadePeriodInfo({ id: it.wid, kind: it.kind, label: it.label, windowDurationMins: it.windowDurationMins }, { inSubChannel: true })
      third.push({ ...it, label, fullLabel })
    } else {
      const [label, fullLabel] = jadePeriodInfo({ id: it.wid, kind: it.kind, label: it.label, windowDurationMins: it.windowDurationMins }, { inSubChannel: true })
      gemini.push({ ...it, label, fullLabel })
    }
  }
  const out = []
  if (gemini.length) out.push({ id: "gemini", brand: "gemini", name: "Gemini", tag: "", primary: true, items: gemini })
  if (third.length) out.push({ id: "3p", brand: "claude", name: "Claude / GPT", tag: "", auxiliary: true, items: third })
  return out.length > 1 ? out : null
}

function jadeIsUnlimitedItem(it) {
  return /^(不限额|unlimited)$/i.test(String(it?.label || "").trim())
}

function jadeIsBalanceItem(it) {
  if (jadeIsUnlimitedItem(it)) return true
  const lbl = String(it?.label || "").trim()
  if (/^已花\s+/.test(lbl) && !Number.isFinite(it?.reset)) return true
  const m = /^余额\s+([^·]+?)(?:\s*·\s*今日-.+)?$/.exec(lbl)
  return !!(m && (it.value === 0 || it.value === 100) && !Number.isFinite(it.reset))
}

function jadePrimaryItems(row) {
  if (!row) return []
  if (Array.isArray(row.channels) && row.channels.length) {
    const nonAux = row.channels.filter(ch => !ch.auxiliary).flatMap(ch => ch.items || [])
    if (nonAux.length) return nonAux
  }
  return Array.isArray(row.items) ? row.items : []
}

function jadeRows(providers=[], sources=[]) {
  const rows = new Map()
  function filterCodex(windows, drv) {
    const list = (windows || []).filter(w => Number.isFinite(w?.usedPercent) && w.usedPercent >= 0)
    if (drv === "codex" && list.some(w => /(^|:)(primary|secondary)$/.test(String(w.id || "")))) {
      return list.filter(w => !/(^|:)individual$/.test(String(w.id || "")))
    }
    return list
  }
  function add(key, name, windows, stamp, rawPlan, sourceLabel, accountLabel, driver="", opts={}) {
    const rawP = jadePlanLabel(key, rawPlan, sourceLabel, accountLabel)
    const isOfficial = opts.official === true
    const cleanP = rawP.replace(/^官方(\s*·\s*)?/, "").trim()
    const plan = isOfficial ? (cleanP ? "官方 · " + cleanP : "官方") : rawP
    const prev = rows.get(key)
    const explicitChannels = Array.isArray(opts.channels) && opts.channels.length ? opts.channels : null
    if (prev?.items.length && !explicitChannels) {
      if (!prev.plan && plan) prev.plan = plan
      if (!prev.driver && driver) prev.driver = driver
      return
    }
    let channels = null
    let items = []
    if (explicitChannels) {
      channels = explicitChannels.filter(ch => ch && typeof ch === "object").map(ch => ({
        id: ch.id || ch.name,
        brand: ch.brand || jadeBrandKind(ch.id, ch.brand, ch.name),
        name: ch.name || "Channel",
        tag: ch.tag || "",
        items: (ch.windows || []).filter(w => Number.isFinite(w?.usedPercent) && w.usedPercent >= 0).map(w => jadeWindowToItem(w, true)),
      })).filter(ch => ch.items.length)
      items = channels.flatMap(ch => ch.items)
    } else {
      items = filterCodex(windows, driver).map(w => jadeWindowToItem(w, false))
      if (jadeBrandKind(key, driver, name) === "antigravity") {
        channels = jadeSplitAntigravityChannels(items)
        if (channels) items = channels.flatMap(ch => ch.items)
      }
    }
    const nonAux = Array.isArray(channels) && channels.some(ch => ch.auxiliary)
      ? channels.filter(ch => !ch.auxiliary).flatMap(ch => ch.items || [])
      : items
    const primaryPoolItems = nonAux.length ? nonAux : items
    const pctItems = primaryPoolItems.filter(it => !jadeIsBalanceItem(it))
    const valSource = pctItems.length ? pctItems : primaryPoolItems
    rows.set(key, {
      key,
      driver: driver || prev?.driver || "",
      name: jadeDisplayName(key, name),
      plan: plan || prev?.plan || "",
      official: isOfficial,
      channels,
      items,
      incomplete: !explicitChannels && items.length !== filterCodex(windows, driver).length,
      stamp: Date.parse(stamp),
      value: valSource.length ? Math.max(...valSource.map(x => x.value)) : null,
    })
  }
  function addDshChannel(chId, chBrand, chName, chTag, windows, stamp) {
    const chItems = (windows || []).filter(w => Number.isFinite(w?.usedPercent) && w.usedPercent >= 0).map(w => jadeWindowToItem(w, true))
    if (!chItems.length) return
    let carrier = rows.get("dsh")
    if (!carrier) {
      carrier = { key: "dsh", driver: "dsh", name: "DSH", plan: "", official: false, channels: [], items: [], incomplete: false, stamp: Date.parse(stamp), value: null }
      rows.set("dsh", carrier)
    }
    if (!carrier.channels.some(c => c.id === chId)) {
      carrier.channels.push({ id: chId, brand: chBrand, name: chName, tag: chTag, items: chItems })
      carrier.items = carrier.channels.flatMap(c => c.items)
      const pctItems = carrier.items.filter(it => !jadeIsBalanceItem(it))
      const valSource = pctItems.length ? pctItems : carrier.items
      carrier.value = valSource.length ? Math.max(...valSource.map(x => x.value)) : null
      const ts = Date.parse(stamp)
      if (Number.isFinite(ts) && (!Number.isFinite(carrier.stamp) || ts > carrier.stamp)) carrier.stamp = ts
    }
  }
  function addBalancesChannel(chId, chBrand, chName, chTag, windows, stamp) {
    const chItems = (windows || []).filter(w => Number.isFinite(w?.usedPercent) && w.usedPercent >= 0).map(w => jadeWindowToItem(w, true))
    if (!chItems.length) return
    let carrier = rows.get("balances")
    if (!carrier) {
      carrier = { key: "balances", driver: "balances", name: "余额", plan: "", official: false, channels: [], items: [], incomplete: false, stamp: Date.parse(stamp), value: null }
      rows.set("balances", carrier)
    }
    if (!carrier.channels.some(c => c.id === chId)) {
      carrier.channels.push({ id: chId, brand: chBrand, name: chName, tag: chTag, items: chItems })
      carrier.items = carrier.channels.flatMap(c => c.items)
      const pctItems = carrier.items.filter(it => !jadeIsBalanceItem(it))
      const valSource = pctItems.length ? pctItems : carrier.items
      carrier.value = valSource.length ? Math.max(...valSource.map(x => x.value)) : null
      const ts = Date.parse(stamp)
      if (Number.isFinite(ts) && (!Number.isFinite(carrier.stamp) || ts > carrier.stamp)) carrier.stamp = ts
    }
  }
  for (const p of (Array.isArray(providers) ? providers : [])) {
    if (!p || typeof p !== "object") continue
    if (p.enabled === false || (!p.usageLimits && !["antigravity", "codex"].includes(p.driver))) continue
    const l = p.usageLimits
    if (p.driver === "dsh-acp" && !l?.windows?.length) continue
    const name = p.displayName || ({codex:"Codex", antigravity:"Antigravity"})[p.driver] || p.driver
    const isNativeOfficial = p.official === true || (["codex","antigravity","claudeAgent","claude","opencode","grok","cursor","muse","pi","kiro","githubCopilot"].includes(p.driver) && p.official !== false)
    add(p.instanceId, name, l?.unavailable ? [] : l?.windows, l?.checkedAt, p.auth?.label || p.plan, "", "", p.driver || "", { official: isNativeOfficial, channels: p.channels })
  }
  for (const s of (Array.isArray(sources) ? sources : [])) {
    if (!s || typeof s !== "object") continue
    for (const a of (Array.isArray(s.accounts) ? s.accounts : [])) {
      if (!a || typeof a !== "object") continue
      const l = a.usageLimits
      if (l) add(s.id+":"+a.id, a.displayName || s.label, l.unavailable ? [] : l.windows, l.checkedAt, a.plan, s.label, a.displayName, "")
    }
    for (const a of (Array.isArray(s.quotaAccounts) ? s.quotaAccounts : [])) {
      if (!a || typeof a !== "object") continue
      const aid = String(a.id || "")
      if (aid.startsWith("dsh-relay-")) {
        const rawLbl = String(a.label || "").replace(/^dsh\s*[·|:/\\-]?\s*/i, "").trim()
        const relayName = /^workbuddy([-\s_]+local)?$/i.test(rawLbl) ? "WorkBuddy" : (rawLbl || aid.slice(10))
        const tag = a.plan === "订阅" ? "订阅" : "中转"
        if (!s.error) addDshChannel("dsh:" + relayName.toLowerCase(), jadeBrandKind(relayName, relayName, relayName), relayName, tag, a.windows, s.checkedAt)
        continue
      }
      if (aid.startsWith("bal-relay-")) {
        const rawLbl = String(a.label || "").replace(/^(余额|balances?)\s*[·|:/\\-]?\s*/i, "").trim()
        const relayName = rawLbl || aid.slice(10)
        const tag = a.plan === "订阅" ? "订阅" : "中转"
        if (!s.error) addBalancesChannel("bal:" + relayName.toLowerCase(), jadeBrandKind(relayName, relayName, relayName), relayName, tag, a.windows, s.checkedAt)
        continue
      }
      const mirror = s.id === "dsh-go"
        ? ({"ag-codex":"codex","dsh-codex":"codex","cx-agy":"antigravity","dsh-agy":"antigravity","ag-dsh-go":"dsh-go","cx-dsh-go":"dsh-go","dsh-go":"dsh-go"})[a.id]
        : null
      if (mirror === "dsh-go") {
        if (!s.error) addDshChannel("dsh:opencode", "opencode", "OpenCode Go", "订阅", a.windows, s.checkedAt)
        continue
      }
      const targetKey = mirror || s.id+":"+a.id
      const ownedBySource = targetKey === s.id
      if (mirror && rows.has(mirror)) continue
      add(targetKey, a.label || s.label, s.error ? [] : a.windows, s.checkedAt, a.plan, ownedBySource ? s.label : "", ownedBySource ? a.label : "", mirror || "")
    }
    if (s.id === "dsh-go" && !rows.has("dsh")) add("dsh", "DSH", [], s.checkedAt, "", s.label, "", "dsh")
    else if (s.error && !s.quotaAccounts?.length && s.id !== "dsh-go") add(s.id, s.label, [], s.checkedAt, "", s.label, "", "")
  }
  const order = {
    codex:1, antigravity:2, dsh:3, claude:4, opencode:5, grok:6, cursor:7, pi:8, copilot:9, kiro:10, muse:11, fx:11.5, workbuddy:12,
    deepseek:13, glm:14, minimax:15, kimi:16, qwen:17, codebuddy:18, qoder:19, gemini:20, cline:21, amp:22, auggie:23, goose:24, devin:25, junie:26, openrouter:27, siliconflow:28, relay:29, balances:30,
  }
  return [...rows].sort(([,ra],[,rb])=>(order[jadeBrandKind(ra.key,ra.driver,ra.name)]||99)-(order[jadeBrandKind(rb.key,rb.driver,rb.name)]||99)).map(([,r])=>r)
}
