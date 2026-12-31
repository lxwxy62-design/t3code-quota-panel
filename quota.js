// T3 local quota banner (Plan A · native seamless slim bars + official icons & dynamic plans).
// Uses native T3 quota snapshots. Only UI preferences are persisted.
function JadeQuota({cwd, sources, env}) {
  const providers=Se(y(Xl.providersValueAtom(env))??Yi,cwd)
  const refresh=Jo(Xl.refreshProviders,{reportFailure:false})
  const request=Z.useRef(refresh)
  request.current=refresh
  const ref = Z.useRef(null)
  Z.useEffect(() => {
    const view = jadeMount(ref.current,()=>request.current({environmentId:env,input:{limitsOnly:true,fresh:true}}),oF,{scope:String(env)})
    ref.current.jade = view
    return view.dispose
  }, [env])
  Z.useEffect(() => { ref.current.jade.update(providers, sources) }, [providers,sources,env])
  return (0,$.jsx)("div",{ref,style:{minWidth:0,width:"100%",flex:"0 1 auto",WebkitAppRegion:"no-drag"}})
}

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

const JADE_CODEX_PATH = "M252.794 108.802C289.191 99.0484 326.265 110.305 351.148 135.135C385.113 126.072 422.85 134.862 449.492 161.505C476.136 188.149 484.925 225.888 475.862 259.85V259.854C500.696 284.735 511.95 321.81 502.198 358.207C492.447 394.602 464.161 421.084 430.215 430.217C421.083 464.162 394.603 492.448 358.206 502.199C321.812 511.951 284.734 500.693 259.852 475.864C225.887 484.927 188.15 476.137 161.507 449.495C134.864 422.851 126.073 385.111 135.136 351.149C110.304 326.266 99.0496 289.192 108.801 252.795C118.552 216.4 146.84 189.918 180.784 180.785C189.917 146.841 216.396 118.553 252.794 108.802ZM374.292 407.145C374.292 411.271 372.092 415.086 368.517 417.148L283.723 466.102C302.487 480.585 327.555 486.459 352.217 479.852C386.997 470.532 410.068 439.312 410.555 405.006V317.717C410.555 315.08 409.125 312.621 406.843 311.303L374.292 292.509V407.145ZM251.868 415.897C248.296 417.959 243.893 417.959 240.317 415.897L155.526 366.942C152.366 390.436 159.811 415.08 177.866 433.136H177.863C203.325 458.594 241.896 462.962 271.85 446.232L347.449 402.586C349.735 401.268 351.148 398.8 351.148 396.163V358.579L251.868 415.897ZM368.602 220.628C366.319 219.309 363.474 219.318 361.191 220.637L328.641 239.431L427.921 296.749C431.496 298.811 433.697 302.627 433.697 306.752V404.661C455.622 395.654 473.244 376.881 479.851 352.218C489.169 317.442 473.668 281.85 444.201 264.274L368.602 220.628ZM177.303 206.34C155.377 215.348 137.756 234.122 131.148 258.783C121.832 293.561 137.331 329.153 166.799 346.727L242.398 390.373C244.68 391.692 247.525 391.684 249.807 390.366L282.357 371.572L183.078 314.253C179.504 312.189 177.303 308.375 177.303 304.251V206.34ZM259.849 279.145V331.858L305.5 358.213L351.15 331.858V279.145L305.5 252.789L259.849 279.145ZM327.276 144.9C308.512 130.418 283.445 124.543 258.782 131.15C224.002 140.471 200.931 171.691 200.445 205.995V293.286C200.445 295.923 201.875 298.381 204.158 299.7L236.707 318.493V203.856C236.707 199.731 238.909 195.916 242.483 193.853L327.276 144.9ZM433.137 177.867C407.675 152.407 369.103 148.038 339.149 164.769L263.55 208.415C261.265 209.734 259.852 212.202 259.852 214.838V252.423L359.132 195.105C362.703 193.041 367.108 193.041 370.682 195.105L455.473 244.06C458.635 220.567 451.189 195.922 433.135 177.867H433.137Z"
const JADE_AG_ARCH_PATH = "M12 1.4C15.1 1.4 17.6 7.5 19.7 14.1C20.9 17.8 22.1 20.1 23.0 21.3C23.6 22.1 22.9 23.0 21.8 22.6C19.6 21.8 18.0 19.4 16.4 16.6C15.1 14.3 13.7 12.7 12 12.7C10.3 12.7 8.9 14.3 7.6 16.6C6.0 19.4 4.4 21.8 2.2 22.6C1.1 23.0 0.4 22.1 1.0 21.3C1.9 20.1 3.1 17.8 4.3 14.1C6.4 7.5 8.9 1.4 12 1.4Z"
const JADE_DEEPSEEK_PATH = "M23.748 4.482c-.254-.124-.364.113-.512.234-.051.039-.094.09-.137.136-.372.397-.806.657-1.373.626-.829-.046-1.537.214-2.163.848-.133-.782-.575-1.248-1.247-1.548-.352-.156-.708-.311-.955-.65-.172-.241-.219-.51-.305-.774-.055-.16-.11-.323-.293-.35-.2-.031-.278.136-.356.276-.313.572-.434 1.202-.422 1.84.027 1.436.633 2.58 1.838 3.393.137.093.172.187.129.323-.082.28-.18.552-.266.833-.055.179-.137.217-.329.14a5.526 5.526 0 0 1-1.736-1.18c-.857-.828-1.631-1.742-2.597-2.458a11.365 11.365 0 0 0-.689-.471c-.985-.957.13-1.743.388-1.836.27-.098.093-.432-.779-.428-.872.004-1.67.295-2.687.684a3.055 3.055 0 0 1-.465.137 9.597 9.597 0 0 0-2.883-.102c-1.885.21-3.39 1.102-4.497 2.623C.082 8.606-.231 10.684.152 12.85c.403 2.284 1.569 4.175 3.36 5.653 1.858 1.533 3.997 2.284 6.438 2.14 1.482-.085 3.133-.284 4.994-1.86.47.234.962.327 1.78.397.63.059 1.236-.03 1.705-.128.735-.156.684-.837.419-.961-2.155-1.004-1.682-.595-2.113-.926 1.096-1.296 2.746-2.642 3.392-7.003.05-.347.007-.565 0-.845-.004-.17.035-.237.23-.256a4.173 4.173 0 0 0 1.545-.475c1.396-.763 1.96-2.015 2.093-3.517.02-.23-.004-.467-.247-.588zM11.581 18c-2.089-1.642-3.102-2.183-3.52-2.16-.392.024-.321.471-.235.763.09.288.207.486.371.739.114.167.192.416-.113.603-.673.416-1.842-.14-1.897-.167-1.361-.802-2.5-1.86-3.301-3.307-.774-1.393-1.224-2.887-1.298-4.482-.02-.386.093-.522.477-.592a4.696 4.696 0 0 1 1.529-.039c2.132.312 3.946 1.265 5.468 2.774.868.86 1.525 1.887 2.202 2.891.72 1.066 1.494 2.082 2.48 2.914.348.292.625.514.891.677-.802.09-2.14.11-3.054-.614m1-6.44a.306.306 0 0 1 .415-.287.302.302 0 0 1 .2.288.306.306 0 0 1-.31.307.303.303 0 0 1-.304-.308zm3.11 1.596c-.2.081-.399.151-.59.16a1.245 1.245 0 0 1-.798-.254c-.274-.23-.47-.358-.552-.758a1.73 1.73 0 0 1 .016-.588c.07-.327-.008-.537-.239-.727-.187-.156-.426-.199-.688-.199a.559.559 0 0 1-.254-.078.253.253 0 0 1-.247-.311c.035-.164.156-.255.309-.278.411-.063.829.117 1.189.344.426.27.87.525 1.349.721.282.113.435.39.356.686-.066.248-.25.438-.485.535z"
const JADE_CLAUDE_PATH = "m50.228 170.321 50.357-28.257.843-2.463-.843-1.361h-2.462l-8.426-.518-28.775-.778-24.952-1.037-24.175-1.296-6.092-1.297L0 125.796l.583-3.759 5.12-3.434 7.324.648 16.202 1.101 24.304 1.685 17.629 1.037 26.118 2.722h4.148l.583-1.685-1.426-1.037-1.101-1.037-25.147-17.045-27.22-18.017-14.258-10.37-7.713-5.25-3.888-4.925-1.685-10.758 7-7.713 9.397.649 2.398.648 9.527 7.323 20.35 15.75L94.817 91.9l3.889 3.24 1.555-1.102.195-.777-1.75-2.917-14.453-26.118-15.425-26.572-6.87-11.018-1.814-6.61c-.648-2.723-1.102-4.991-1.102-7.778l7.972-10.823L71.42 0 82.05 1.426l4.472 3.888 6.61 15.101 10.694 23.786 16.591 32.34 4.861 9.592 2.592 8.879.973 2.722h1.685v-1.556l1.36-18.211 2.528-22.36 2.463-28.776.843-8.1 4.018-9.722 7.971-5.25 6.222 2.981 5.12 7.324-.713 4.73-3.046 19.768-5.962 30.98-3.889 20.739h2.268l2.593-2.593 10.499-13.934 17.628-22.036 7.778-8.749 9.073-9.657 5.833-4.601h11.018l8.1 12.055-3.628 12.443-11.342 14.388-9.398 12.184-13.48 18.147-8.426 14.518.778 1.166 2.01-.194 30.46-6.481 16.462-2.982 19.637-3.37 8.88 4.148.971 4.213-3.5 8.62-20.998 5.184-24.628 4.926-36.682 8.685-.454.324.519.648 16.526 1.555 7.065.389h17.304l32.21 2.398 8.426 5.574 5.055 6.805-.843 5.184-12.962 6.611-17.498-4.148-40.83-9.721-14-3.5h-1.944v1.167l11.666 11.406 21.387 19.314 26.767 24.887 1.36 6.157-3.434 4.86-3.63-.518-23.526-17.693-9.073-7.972-20.545-17.304h-1.36v1.814l4.73 6.935 25.017 37.59 1.296 11.536-1.814 3.76-6.481 2.268-7.13-1.297-14.647-20.544-15.1-23.138-12.185-20.739-1.49.843-7.194 77.448-3.37 3.953-7.778 2.981-6.48-4.925-3.436-7.972 3.435-15.749 4.148-20.544 3.37-16.333 3.046-20.285 1.815-6.74-.13-.454-1.49.194-15.295 20.999-23.267 31.433-18.406 19.702-4.407 1.75-7.648-3.954.713-7.064 4.277-6.286 25.47-32.405 15.36-20.092 9.917-11.6-.065-1.686h-.583L44.07 198.125l-12.055 1.555-5.185-4.86.648-7.972 2.463-2.593 20.35-13.999-.064.065Z"
const JADE_GROK_PATHS = [
  "M9.26905 15.284L17.2479 9.36086C17.6391 9.07047 18.1981 9.18374 18.3845 9.63478C19.3655 12.0135 18.9272 14.8721 16.9755 16.8349C15.0238 18.7976 12.3082 19.228 9.8261 18.2477L7.1146 19.5102C11.0037 22.1834 15.7263 21.5223 18.6774 18.5525C21.0182 16.1985 21.7432 12.9897 21.0653 10.0961L21.0714 10.1023C20.0884 5.85143 21.3131 4.15233 23.8218 0.677913C23.8812 0.595532 23.9406 0.513151 24 0.428711L20.6987 3.74866V3.73836L9.267 15.2861",
  "M7.62249 16.7237C4.83113 14.0422 5.3124 9.89222 7.69417 7.49905C9.45541 5.72786 12.341 5.00497 14.86 6.06768L17.5653 4.81138C17.0779 4.45714 16.4533 4.07613 15.7365 3.80839C12.4966 2.46764 8.6178 3.13492 5.98413 5.78141C3.45081 8.32904 2.65415 12.2463 4.02219 15.5889C5.04412 18.0871 3.36889 19.8541 1.68137 21.6377C1.08337 22.2699 0.483318 22.9022 0 23.5716L7.62045 16.7257",
]
const JADE_CURSOR_PATH = "M457.43,125.94L244.42,2.96c-6.84-3.95-15.28-3.95-22.12,0L9.3,125.94c-5.75,3.32-9.3,9.46-9.3,16.11v247.99c0,6.65,3.55,12.79,9.3,16.11l213.01,122.98c6.84,3.95,15.28,3.95,22.12,0l213.01-122.98c5.75-3.32,9.3-9.46,9.3-16.11v-247.99c0-6.65-3.55-12.79-9.3-16.11h-.01ZM444.05,151.99l-205.63,356.16c-1.39,2.4-5.06,1.42-5.06-1.36v-233.21c0-4.66-2.49-8.97-6.53-11.31L24.87,145.67c-2.4-1.39-1.42-5.06,1.36-5.06h411.26c5.84,0,9.49,6.33,6.57,11.39h-.01Z"
const JADE_OPENCODE_PATHS = ["M24 32H8V16H24V32Z", "M24 8H8V32H24V8ZM32 40H0V0H32V40Z"]
const JADE_PI_PATHS = ["M165.29 165.29H517.36V400H400V517.36H282.65V634.72H165.29ZM282.65 282.65V400H400V282.65Z", "M517.36 400H634.72V634.72H517.36Z"]
const JADE_COPILOT_PATHS = [
  "M23.922 16.992c-.861 1.495-5.859 5.023-11.922 5.023-6.063 0-11.061-3.528-11.922-5.023A.641.641 0 0 1 0 16.736v-2.869a.841.841 0 0 1 .053-.22c.372-.935 1.347-2.292 2.605-2.656.167-.429.414-1.055.644-1.517a10.195 10.195 0 0 1-.052-1.086c0-1.331.282-2.499 1.132-3.368.397-.406.89-.717 1.474-.952 1.399-1.136 3.392-2.093 6.122-2.093 2.731 0 4.767.957 6.166 2.093.584.235 1.077.546 1.474.952.85.869 1.132 2.037 1.132 3.368 0 .368-.014.733-.052 1.086.23.462.477 1.088.644 1.517 1.258.364 2.233 1.721 2.605 2.656a.832.832 0 0 1 .053.22v2.869a.641.641 0 0 1-.078.256ZM12.172 11h-.344a4.323 4.323 0 0 1-.355.508C10.703 12.455 9.555 13 7.965 13c-1.725 0-2.989-.359-3.782-1.259a2.005 2.005 0 0 1-.085-.104L4 11.741v6.585c1.435.779 4.514 2.179 8 2.179 3.486 0 6.565-1.4 8-2.179v-6.585l-.098-.104s-.033.045-.085.104c-.793.9-2.057 1.259-3.782 1.259-1.59 0-2.738-.545-3.508-1.492a4.323 4.323 0 0 1-.355-.508h-.016.016Zm.641-2.935c.136 1.057.403 1.913.878 2.497.442.544 1.134.938 2.344.938 1.573 0 2.292-.337 2.657-.751.384-.435.558-1.15.558-2.361 0-1.14-.243-1.847-.705-2.319-.477-.488-1.319-.862-2.824-1.025-1.487-.161-2.192.138-2.533.529-.269.307-.437.808-.438 1.578v.021c0 .265.021.562.063.893Zm-1.626 0c.042-.331.063-.628.063-.894v-.02c-.001-.77-.169-1.271-.438-1.578-.341-.391-1.046-.69-2.533-.529-1.505.163-2.347.537-2.824 1.025-.462.472-.705 1.179-.705 2.319 0 1.211.175 1.926.558 2.361.365.414 1.084.751 2.657.751 1.21 0 1.902-.394 2.344-.938.475-.584.742-1.44.878-2.497Z",
  "M14.5 14.25a1 1 0 0 1 1 1v2a1 1 0 0 1-2 0v-2a1 1 0 0 1 1-1Zm-5 0a1 1 0 0 1 1 1v2a1 1 0 0 1-2 0v-2a1 1 0 0 1 1-1Z",
]
const JADE_KIRO_PATH = "M6 3h4v7.5L16.5 3H21l-7.2 8.2L21.5 21h-4.7l-6-7.8H10V21H6V3Z"
const JADE_MUSE_PATH = "M6.5 16.5c-2.5 0-4.5-2-4.5-4.5s2-4.5 4.5-4.5c2.9 0 4.3 3.2 5.5 4.5 1.2 1.3 2.6 4.5 5.5 4.5 2.5 0 4.5-2 4.5-4.5s-2-4.5-4.5-4.5c-2.9 0-4.3 3.2-5.5 4.5-1.2 1.3-2.6 4.5-5.5 4.5Z"
const JADE_RELAY_PATHS = ["M12 5a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z", "M5 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z", "M19 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z", "M12 5v6", "M12 11l-5.6 5.6", "M12 11l5.6 5.6"]
const JADE_WORKBUDDY_BG_PATH = "M18.821 0H5.179A5.18 5.18 0 0 0 0 5.179v13.642A5.18 5.18 0 0 0 5.179 24h13.642A5.18 5.18 0 0 0 24 18.821V5.179A5.18 5.18 0 0 0 18.821 0"
const JADE_WORKBUDDY_BODY_PATH = "M18.456 2.031c.235-.21.25-.219.422-.23.28-.02.535.115.971.512 1.019.925 2.437 2.827 3.318 4.452l.34.63.482.24c.464.235 1.226.715 1.544.973.144.12.165.122.315.064.675-.263 1.642.086 2.495.904.768.736 1.504 1.994 1.786 3.044.041.17.096.533.116.803.064.95-.24 1.708-.827 2.052-.12.069-.128.088-.125.386.027 1.423-.356 2.842-1.126 4.227-.87 1.555-2.418 3.163-4.513 4.679-1.126.819-3.788 2.37-4.991 2.915-2.884 1.298-5.196 1.795-7.204 1.55-1.197-.146-2.553-.613-3.355-1.156-.211-.146-.245-.155-.406-.109-.859.247-1.983-.26-2.938-1.32-.381-.424-.996-1.465-1.196-2.022-.461-1.303-.37-2.48.245-3.182.159-.181.164-.189.129-.493a12 12 0 0 1-.057-1.71l.02-.445-.666-1.18c-1.033-1.838-1.69-3.381-1.943-4.56-.133-.647-.125-.934.039-1.146.1-.128.428-.261.823-.335.994-.174 3.162-.016 5.575.41l.25.044.551-.488c.914-.81 1.522-1.263 2.642-1.962 1.166-.73 2.483-1.33 3.967-1.806l.475-.152.262-.687c.937-2.473 1.896-4.295 2.58-4.902m-7.845 12.67c-1.059.61-1.588.916-1.977 1.259a5.21 5.21 0 0 0-1.494 5.57c.165.491.47 1.02 1.082 2.08.61 1.058.917 1.587 1.26 1.976a5.21 5.21 0 0 0 5.571 1.493c.491-.165 1.02-.471 2.079-1.082l6.09-3.516c1.058-.611 1.587-.916 1.976-1.259a5.21 5.21 0 0 0 1.492-5.572c-.165-.491-.47-1.02-1.082-2.079-.611-1.058-.916-1.588-1.259-1.976a5.21 5.21 0 0 0-5.571-1.493c-.491.165-1.02.47-2.08 1.082z"
const JADE_WORKBUDDY_EYES_PATH = "M13.882 18.795a1.203 1.203 0 0 0-2.083 1.203l1.295 2.243a1.203 1.203 0 1 0 2.083-1.203zm6.49-3.747a1.203 1.203 0 1 0-2.083 1.203l1.295 2.243a1.203 1.203 0 0 0 2.083-1.203z"
const JADE_BRAND_GLYPHS = {
  deepseek: { color: "var(--bar-deepseek)", paths: [JADE_DEEPSEEK_PATH], fill: true },
  glm: { color: "var(--bar-glm)", paths: ["M5 6h14l-14 12h14"] },
  minimax: { color: "var(--bar-minimax)", paths: ["M4 17V7l4 6 4-6 4 6 4-6v10"] },
  kimi: { color: "var(--bar-kimi)", paths: ["M18 14.5A6.5 6.5 0 1 1 9.5 6a5.2 5.2 0 0 0 8.5 8.5Z"] },
  qwen: { color: "var(--bar-qwen)", paths: ["M12 3 4.5 7.5v9L12 21l7.5-4.5v-9L12 3Z", "M12 8.5 8.5 14h7L12 8.5Z"] },
  codebuddy: { color: "var(--bar-codebuddy)", paths: ["m8 8-4 4 4 4", "m16 8 4 4-4 4", "m14 5-4 14"] },
  qoder: { color: "var(--bar-qoder)", paths: ["M12 4a7 7 0 1 0 4.9 12", "m14.5 14.5 5 5"] },
  gemini: { color: "var(--bar-gemini)", paths: ["M12 2.5C12.8 8.2 15.8 11.2 21.5 12 15.8 12.8 12.8 15.8 12 21.5 11.2 15.8 8.2 12.8 2.5 12 8.2 11.2 11.2 8.2 12 2.5Z"], fill: true },
  cline: { color: "var(--bar-cline)", paths: ["M17 7a7 7 0 1 0 0 10"] },
  amp: { color: "var(--bar-amp)", paths: ["M13 2 5 13h6l-1 9 9-12h-6l0-8Z"] },
  auggie: { color: "var(--bar-auggie)", paths: ["M12 3 4 20h3.5l4.5-10 4.5 10H20L12 3Z", "M8.5 14.5h7"] },
  goose: { color: "var(--bar-goose)", paths: ["M6 16c0-4 3-9 7-10 2.5-.6 5 1 5 3.2 0 1.8-1.8 2.8-3.5 3.2l-2 .5c-1.5.4-2.5 1.8-2.5 3.5V20H6v-4Z"] },
  devin: { color: "var(--bar-devin)", paths: ["M6 4h5.5a7.5 7.5 0 0 1 0 16H6V4Z", "M10 8v8"] },
  junie: { color: "var(--bar-junie)", paths: ["M15 4v10a4.5 4.5 0 0 1-8 2.8", "M12 4h6"] },
  openrouter: { color: "var(--bar-openrouter)", paths: ["M4 7h6l4 10h6", "m17 4 3 3-3 3", "m17 14 3 3-3 3"] },
  siliconflow: { color: "var(--bar-siliconflow)", paths: ["M4 15c3-6 5-6 8 0s5 6 8 0", "M4 9c3-4 5-4 8 0s5 4 8 0"] },
  balances: { color: "var(--bar-balances)", paths: ["M3.5 7.5A2.5 2.5 0 0 1 6 5h12a2.5 2.5 0 0 1 2.5 2.5v9A2.5 2.5 0 0 1 18 19H6a2.5 2.5 0 0 1-2.5-2.5v-9Z", "M15 12h5.5", "M16.5 12a.5.5 0 1 0 1 0 .5.5 0 0 0-1 0Z"] },
  fx: { color: "var(--bar-fx)", paths: ["M10 5H8.5A2.5 2.5 0 0 0 6 7.5V19", "M4 11h6", "m13.5 11 5.5 8", "m19 11-5.5 8"] },
}

function jadeRelayAccent(name) {
  const s = String(name || "").toLowerCase()
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return "var(--relay-" + (h % 6) + ")"
}

function jadeCreateIconHelpers(doc, agUid) {
  const ns = "http://www.w3.org/2000/svg"
  let iconCounter = 0
  function node(parent, tag, cls, text) {
    const el = doc.createElement(tag)
    if (cls) el.className = cls
    if (text != null) el.textContent = text
    parent.append(el)
    return el
  }
  function svgEl(tag, attrs={}) {
    const el = doc.createElementNS(ns, tag)
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v))
    return el
  }
  function svgPaths(parent, cls, paths, size=13, strokeW=1.8) {
    const svg = svgEl("svg", {viewBox:"0 0 24 24", width:size, height:size, fill:"none", stroke:"currentColor", "stroke-width":strokeW, "stroke-linecap":"round", "stroke-linejoin":"round", "aria-hidden":"true", class:cls})
    for (const d of paths) svg.append(svgEl("path", {d}))
    parent.append(svg)
    return svg
  }
  function radialGlow(defs, id, cx, cy, r, stops) {
    const g = svgEl("radialGradient", {id, cx, cy, r})
    for (const [offset, color, opacity] of stops) {
      const s = svgEl("stop", {offset, "stop-color":color, "stop-opacity":opacity})
      g.append(s)
    }
    defs.append(g)
  }
  function jadeIcon(parent, key, name, driver="", size=14) {
    const box = node(parent, "span", "icon-box")
    box.setAttribute("aria-hidden", "true")
    box.style.width = size + "px"
    box.style.height = size + "px"
    const kind = jadeBrandKind(key, driver, name)
    if (kind === "codex") {
      const svg = svgEl("svg", {viewBox:"100 100 411 411", width:size, height:size, fill:"currentColor", class:"brand-svg"})
      svg.append(svgEl("path", {d:JADE_CODEX_PATH, "fill-rule":"evenodd", "clip-rule":"evenodd"}))
      box.append(svg)
    } else if (kind === "antigravity") {
      const baseId = agUid + "_" + (++iconCounter)
      const clipId = baseId + "c"
      const gGreen = baseId + "g"
      const gApex = baseId + "a"
      const gRed = baseId + "r"
      const svg = svgEl("svg", {viewBox:"0 0 24 24", width:size, height:size, fill:"none", class:"brand-svg"})
      const defs = svgEl("defs")
      const cp = svgEl("clipPath", {id:clipId})
      cp.append(svgEl("path", {d:JADE_AG_ARCH_PATH}))
      defs.append(cp)
      radialGlow(defs, gGreen, "26%", "38%", "44%", [["0%","#34A853","1"],["42%","#34A853","0.92"],["100%","#34A853","0"]])
      radialGlow(defs, gApex, "48%", "8%", "42%", [["0%","#FF981A","1"],["48%","#FBBC05","0.92"],["100%","#FBBC05","0"]])
      radialGlow(defs, gRed, "72%", "30%", "42%", [["0%","#EA4335","1"],["42%","#F05444","0.92"],["100%","#EA4335","0"]])
      svg.append(defs)
      const grp = svgEl("g", {"clip-path":`url(#${clipId})`})
      grp.append(svgEl("rect", {x:0, y:0, width:24, height:24, fill:"#2F86FF"}))
      grp.append(svgEl("rect", {x:0, y:0, width:24, height:24, fill:`url(#${gGreen})`}))
      grp.append(svgEl("rect", {x:0, y:0, width:24, height:24, fill:`url(#${gApex})`}))
      grp.append(svgEl("rect", {x:0, y:0, width:24, height:24, fill:`url(#${gRed})`}))
      svg.append(grp)
      box.append(svg)
    } else if (kind === "dsh") {
      const svg = svgEl("svg", {viewBox:"0 0 24 24", width:size+1, height:size+1, fill:"none", class:"brand-svg"})
      svg.append(svgEl("path", {d:JADE_DEEPSEEK_PATH, fill:"var(--dsh-icon)"}))
      box.append(svg)
    } else if (kind === "claude") {
      const svg = svgEl("svg", {viewBox:"0 0 256 257", width:size, height:size, fill:"#d97757", class:"brand-svg"})
      svg.append(svgEl("path", {d:JADE_CLAUDE_PATH}))
      box.append(svg)
    } else if (kind === "opencode") {
      const svg = svgEl("svg", {viewBox:"0 0 32 40", width:Math.max(9, Math.round(size * 0.8)), height:size, fill:"currentColor", class:"brand-svg"})
      svg.append(svgEl("path", {d:JADE_OPENCODE_PATHS[0], fill:"var(--opencode-inner)"}))
      svg.append(svgEl("path", {d:JADE_OPENCODE_PATHS[1]}))
      box.append(svg)
    } else if (kind === "grok") {
      const svg = svgEl("svg", {viewBox:"0 0 24 24", width:size, height:size, fill:"currentColor", class:"brand-svg"})
      for (const d of JADE_GROK_PATHS) svg.append(svgEl("path", {d}))
      box.append(svg)
    } else if (kind === "cursor") {
      const svg = svgEl("svg", {viewBox:"0 0 466.73 532.09", width:Math.max(10, Math.round(size * 0.92)), height:size, fill:"currentColor", class:"brand-svg"})
      svg.append(svgEl("path", {d:JADE_CURSOR_PATH}))
      box.append(svg)
    } else if (kind === "pi") {
      const svg = svgEl("svg", {viewBox:"165.29 165.29 469.43 469.43", width:Math.max(10, size-1), height:Math.max(10, size-1), fill:"currentColor", class:"brand-svg"})
      svg.append(svgEl("path", {d:JADE_PI_PATHS[0], "fill-rule":"evenodd"}))
      svg.append(svgEl("path", {d:JADE_PI_PATHS[1]}))
      box.append(svg)
    } else if (kind === "copilot") {
      const svg = svgEl("svg", {viewBox:"0 0 24 24", width:size, height:size, fill:"currentColor", class:"brand-svg"})
      for (const d of JADE_COPILOT_PATHS) svg.append(svgEl("path", {d}))
      box.append(svg)
    } else if (kind === "kiro") {
      const svg = svgEl("svg", {viewBox:"0 0 24 24", width:Math.max(10, size-1), height:Math.max(10, size-1), fill:"#9046ff", class:"brand-svg"})
      svg.append(svgEl("path", {d:JADE_KIRO_PATH}))
      box.append(svg)
    } else if (kind === "muse") {
      const svg = svgEl("svg", {viewBox:"0 0 24 24", width:size, height:size, fill:"none", stroke:"#0866ff", "stroke-width":"2.1", "stroke-linecap":"round", "stroke-linejoin":"round", class:"brand-svg"})
      svg.append(svgEl("path", {d:JADE_MUSE_PATH}))
      box.append(svg)
    } else if (kind === "workbuddy") {
      const baseId = agUid + "_" + (++iconCounter)
      const clipId = baseId + "wc"
      const bgId = baseId + "wbg"
      const glowId = baseId + "wgl"
      const bodyId = baseId + "wbd"
      const svg = svgEl("svg", {viewBox:"0 0 24 24", width:size, height:size, fill:"none", class:"brand-svg"})
      const defs = svgEl("defs")
      const cp = svgEl("clipPath", {id:clipId})
      cp.append(svgEl("path", {d:JADE_WORKBUDDY_BG_PATH}))
      defs.append(cp)
      const bgGrad = svgEl("linearGradient", {id:bgId, gradientUnits:"userSpaceOnUse", x1:"12", y1:"0", x2:"12", y2:"24"})
      bgGrad.append(svgEl("stop", {offset:"0%", "stop-color":"#0ec8a9"}), svgEl("stop", {offset:"100%", "stop-color":"#01c886"}))
      defs.append(bgGrad)
      radialGlow(defs, glowId, "78%", "108%", "52%", [["0%","#ffe355","0.52"],["55%","#ffe355","0.22"],["100%","#ffe355","0"]])
      const bodyGrad = svgEl("linearGradient", {id:bodyId, gradientUnits:"userSpaceOnUse", x1:"10.098", y1:"6.802", x2:"21.325", y2:"26.248"})
      bodyGrad.append(svgEl("stop", {offset:"0%", "stop-color":"#ffffff", "stop-opacity":"0.82"}), svgEl("stop", {offset:"44%", "stop-color":"#ffffff", "stop-opacity":"1"}))
      defs.append(bodyGrad)
      svg.append(defs)
      const grp = svgEl("g", {"clip-path":`url(#${clipId})`})
      grp.append(svgEl("rect", {x:0, y:0, width:24, height:24, fill:`url(#${bgId})`}))
      grp.append(svgEl("rect", {x:0, y:0, width:24, height:24, fill:`url(#${glowId})`}))
      grp.append(svgEl("path", {d:JADE_WORKBUDDY_BODY_PATH, fill:`url(#${bodyId})`}))
      grp.append(svgEl("path", {d:JADE_WORKBUDDY_EYES_PATH, fill:"#ffffff"}))
      svg.append(grp)
      box.append(svg)
    } else if (kind === "relay") {
      const svg = svgEl("svg", {viewBox:"0 0 24 24", width:Math.max(10, size-1), height:Math.max(10, size-1), fill:"none", stroke:jadeRelayAccent(name), "stroke-width":"1.9", "stroke-linecap":"round", "stroke-linejoin":"round", class:"brand-svg"})
      for (const d of JADE_RELAY_PATHS) svg.append(svgEl("path", {d}))
      box.append(svg)
    } else if (Object.prototype.hasOwnProperty.call(JADE_BRAND_GLYPHS, kind)) {
      const g = JADE_BRAND_GLYPHS[kind]
      const svg = g.fill
        ? svgEl("svg", {viewBox:"0 0 24 24", width:size, height:size, fill:g.color, class:"brand-svg"})
        : svgEl("svg", {viewBox:"0 0 24 24", width:Math.max(10, size-1), height:Math.max(10, size-1), fill:"none", stroke:g.color, "stroke-width":"2", "stroke-linecap":"round", "stroke-linejoin":"round", class:"brand-svg"})
      for (const d of g.paths) svg.append(svgEl("path", {d}))
      box.append(svg)
    } else {
      const svg = svgEl("svg", {viewBox:"0 0 24 24", width:Math.max(10, size-1), height:Math.max(10, size-1), fill:"currentColor", class:"brand-svg"})
      svg.append(svgEl("path", {d:"M12 2.5 14.8 9.2 21.5 12 14.8 14.8 12 21.5 9.2 14.8 2.5 12 9.2 9.2Z"}))
      box.append(svg)
    }
    return box
  }
  return { node, svgEl, svgPaths, radialGlow, jadeIcon, nextId: () => ++iconCounter }
}

const JADE_PANEL_CSS = "\n:host{\n  display:block;box-sizing:border-box;width:100%;min-width:0;\n  padding:8px 0 0;margin-top:6px;border-top:1px solid var(--edge-soft);\n  container-type:inline-size;font-family:inherit;font-variant-numeric:tabular-nums;\n  color-scheme:light;\n  --fg:#2c2924;--sub:#686058;--muted:#7a7269;\n  --edge-soft:rgba(23,19,10,0.08);\n  --pop-bg:#ffffff;--pop-shadow:0 10px 28px rgba(23,19,10,0.14),0 2px 6px rgba(23,19,10,0.06);\n  --bar-bg:rgba(23,19,10,0.036);\n  --bar-edge:rgba(23,19,10,0.068);\n  --bar-shine:rgba(255,255,255,0.62);\n  --bar-shadow:0 1px 2px rgba(23,19,10,0.045);\n  --track:rgba(23,19,10,0.095);\n  --item-hover:rgba(23,19,10,0.045);\n  --item-active:rgba(23,19,10,0.052);\n  --group-active:rgba(23,19,10,0.026);\n  --warn-fg:#8a4f00;--hot-fg:#a11f30;\n  --btn-hover:rgba(23,19,10,0.09);\n  --btn-active:rgba(23,19,10,0.12);\n  --usage-bg:rgba(23,19,10,0.055);--usage-hover:rgba(23,19,10,0.105);\n  --bar-codex:#4a4742;--bar-ag:#3b8c74;--bar-dsh:#4e6dd8;--bar-other:#4a8f6d;\n  --bar-claude:#c27d62;--bar-opencode:#5a829c;--opencode-inner:#cfcecd;--bar-grok:#4a4742;--bar-cursor:#6b7280;--bar-pi:#4d9f8a;--bar-copilot:#9e689c;--bar-kiro:#7b5ec7;--bar-muse:#4b74c9;--bar-workbuddy:#0eb896;\n  --icon-cut:#ffffff;\n  --bar-deepseek:#4d6bfe;--bar-glm:#2563eb;--bar-minimax:#e11d48;--bar-kimi:#334155;--bar-qwen:#6d28d9;--bar-codebuddy:#0284c7;--bar-qoder:#0f766e;--bar-gemini:#4285f4;--bar-cline:#475569;--bar-amp:#f59e0b;--bar-auggie:#7c3aed;--bar-goose:#0f766e;--bar-devin:#059669;--bar-junie:#16a34a;--bar-openrouter:#6366f1;--bar-siliconflow:#8b5cf6;--bar-balances:#0f766e;--bar-fx:#6366f1;\n  --relay-0:#0284c7;--relay-1:#0d9488;--relay-2:#4f46e5;--relay-3:#7c3aed;--relay-4:#0891b2;--relay-5:#475569;\n  --line-codex:#4a4742;--line-ag:#3b8c74;--line-dsh:#4e6dd8;--line-other:#4a8f6d;\n  --line-claude:#c27d62;--line-opencode:#5a829c;--line-grok:#4a4742;--line-cursor:#6b7280;--line-pi:#4d9f8a;--line-copilot:#9e689c;--line-kiro:#7b5ec7;--line-muse:#4b74c9;--line-workbuddy:#0eb896;\n  --line-deepseek:#4d6bfe;--line-glm:#2563eb;--line-minimax:#e11d48;--line-kimi:#334155;--line-qwen:#6d28d9;--line-codebuddy:#0284c7;--line-qoder:#0f766e;--line-gemini:#4285f4;--line-cline:#475569;--line-amp:#f59e0b;--line-auggie:#7c3aed;--line-goose:#0f766e;--line-devin:#059669;--line-junie:#16a34a;--line-openrouter:#6366f1;--line-siliconflow:#8b5cf6;--line-balances:#0f766e;--line-fx:#6366f1;\n  --grad-ag:linear-gradient(90deg,#2e86de,#3b9c7e);--grad-dsh:linear-gradient(90deg,#4e6dd8,#6875e8);\n  --tone-warn:#cc8424;--tone-hot:#cf4b58;\n  --tone-warn-solid:#cc8424;--tone-hot-solid:#cf4b58;--tone-zero:rgba(23,19,10,0.22);\n  --dsh-icon:#4d6bfe;--chk-bg:rgba(23,19,10,0.03);--chk-edge:rgba(23,19,10,0.24);--chk-on:#4a4640;--chk-mark:#ffffff;--focus:rgba(77,107,254,0.50);\n  --seg-bg:rgba(23,19,10,0.055);--seg-on:#ffffff;--seg-edge:rgba(23,19,10,0.08);\n}\n:host([data-flush-top]){border-top:none;margin-top:0;padding-top:4px;}\n:host([night]){\n  color-scheme:dark;\n  --fg:#f4f3f8;--sub:#b8b5c2;--muted:#a3a0ae;\n  --edge-soft:rgba(255,255,255,0.085);\n  --pop-bg:#1e1e24;--pop-shadow:0 12px 32px rgba(0,0,0,0.48),0 2px 8px rgba(0,0,0,0.28);\n  --bar-bg:rgba(255,255,255,0.045);\n  --bar-edge:rgba(255,255,255,0.085);\n  --bar-shine:rgba(255,255,255,0.06);\n  --bar-shadow:0 1px 3px rgba(0,0,0,0.24);\n  --track:rgba(255,255,255,0.12);\n  --item-hover:rgba(255,255,255,0.06);\n  --item-active:rgba(255,255,255,0.085);\n  --group-active:rgba(255,255,255,0.036);\n  --warn-fg:#ffd07a;--hot-fg:#ffb3b8;\n  --btn-hover:rgba(255,255,255,0.12);\n  --btn-active:rgba(255,255,255,0.16);\n  --usage-bg:rgba(255,255,255,0.085);--usage-hover:rgba(255,255,255,0.145);\n  --bar-codex:#b8b5c2;--bar-ag:#56b395;--bar-dsh:#7892ec;--bar-other:#5cb085;\n  --bar-claude:#cc896e;--bar-opencode:#729db8;--opencode-inner:#4b4646;--bar-grok:#b8b5c2;--bar-cursor:#9ca3af;--bar-pi:#5cad97;--bar-copilot:#b57fb3;--bar-kiro:#957be0;--bar-muse:#6b91e0;--bar-workbuddy:#2dd4b4;\n  --icon-cut:#19191e;\n  --bar-deepseek:#758eff;--bar-glm:#60a5fa;--bar-minimax:#fb7185;--bar-kimi:#cbd5e1;--bar-qwen:#a78bfa;--bar-codebuddy:#38bdf8;--bar-qoder:#2dd4bf;--bar-gemini:#60a5fa;--bar-cline:#cbd5e1;--bar-amp:#fbbf24;--bar-auggie:#a78bfa;--bar-goose:#2dd4bf;--bar-devin:#34d399;--bar-junie:#4ade80;--bar-openrouter:#818cf8;--bar-siliconflow:#a78bfa;--bar-balances:#2dd4bf;--bar-fx:#818cf8;\n  --relay-0:#38bdf8;--relay-1:#2dd4bf;--relay-2:#818cf8;--relay-3:#a78bfa;--relay-4:#22d3ee;--relay-5:#94a3b8;\n  --line-codex:#b8b5c2;--line-ag:#56b395;--line-dsh:#7892ec;--line-other:#5cb085;\n  --line-claude:#cc896e;--line-opencode:#729db8;--line-grok:#b8b5c2;--line-cursor:#9ca3af;--line-pi:#5cad97;--line-copilot:#b57fb3;--line-kiro:#957be0;--line-muse:#6b91e0;--line-workbuddy:#2dd4b4;\n  --line-deepseek:#758eff;--line-glm:#60a5fa;--line-minimax:#fb7185;--line-kimi:#cbd5e1;--line-qwen:#a78bfa;--line-codebuddy:#38bdf8;--line-qoder:#2dd4bf;--line-gemini:#60a5fa;--line-cline:#cbd5e1;--line-amp:#fbbf24;--line-auggie:#a78bfa;--line-goose:#2dd4bf;--line-devin:#34d399;--line-junie:#4ade80;--line-openrouter:#818cf8;--line-siliconflow:#a78bfa;--line-balances:#2dd4bf;--line-fx:#818cf8;\n  --grad-ag:linear-gradient(90deg,#4ea1ff,#56b395);--grad-dsh:linear-gradient(90deg,#7892ec,#948cf5);\n  --tone-warn:#dfa03a;--tone-hot:#e3626e;\n  --tone-warn-solid:#dfa03a;--tone-hot-solid:#e3626e;--tone-zero:rgba(255,255,255,0.24);\n  --dsh-icon:#758eff;--chk-bg:rgba(255,255,255,0.04);--chk-edge:rgba(255,255,255,0.22);--chk-on:#464454;--chk-mark:#e8e6f2;--focus:rgba(117,142,255,0.55);\n  --seg-bg:rgba(255,255,255,0.085);--seg-on:rgba(255,255,255,0.16);--seg-edge:rgba(255,255,255,0.08);\n}\n*,*::before,*::after{box-sizing:border-box;font-variant-numeric:tabular-nums;-webkit-app-region:no-drag}\n:where(button,input){font-family:inherit;color:inherit}\nbutton{cursor:pointer;border:0;background:transparent;padding:0}\nbutton:focus-visible,input:focus-visible{outline:2px solid var(--focus);outline-offset:1px}\nbutton:disabled{opacity:0.55;cursor:default}\n\n.shell{width:100%;min-width:0;color:var(--fg)}\n\n.bar{\n  display:flex;flex-direction:column;gap:5px;width:100%;min-width:0;\n}\n.bar-head{\n  display:flex;align-items:center;justify-content:space-between;gap:6px;\n  width:100%;height:24px;padding:0 8px 0 5px;min-width:0;\n}\n.bar-lead{\n  display:inline-flex;align-items:center;gap:4px;min-width:0;flex:1;overflow:hidden;\n}\n.bar-toggle{\n  display:inline-flex;align-items:center;gap:5px;height:22px;padding:0 4px 0 2px;\n  border-radius:6px;color:var(--sub);min-width:0;flex:none;\n  transition:color 120ms cubic-bezier(0.22,1,0.36,1),background 120ms cubic-bezier(0.22,1,0.36,1);\n}\n.bar-toggle:hover{color:var(--fg);background:var(--item-hover)}\n.bar-title{\n  font-size:11.5px;font-weight:600;line-height:1.35;letter-spacing:0.01em;color:var(--sub);white-space:nowrap;\n}\n.bar-toggle:hover .bar-title{color:var(--fg)}\n.mode-pill{\n  display:inline-flex;align-items:center;height:17px;padding:0 6px;border-radius:999px;\n  font-size:10px;font-weight:500;line-height:1;color:var(--muted);background:var(--seg-bg);\n  border:1px solid transparent;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;\n  max-width:116px;flex:0 1 auto;\n  transition:color 120ms cubic-bezier(0.22,1,0.36,1),background 120ms cubic-bezier(0.22,1,0.36,1),border-color 120ms ease;\n}\n.mode-pill:hover{color:var(--fg);background:var(--item-hover);border-color:var(--edge-soft)}\n.mode-pill[data-flash=\"mode\"]{color:var(--dsh-icon);border-color:color-mix(in srgb,var(--dsh-icon) 36%,transparent);font-weight:600}\n.mode-pill[data-flash=\"synced\"]{color:var(--tone-ok);border-color:color-mix(in srgb,var(--tone-ok) 36%,transparent);font-weight:600}\n.mode-pill[data-flash=\"busy\"]{color:var(--sub);opacity:0.85}\n.mode-pill[hidden]{display:none}\n.aux-alert-dot{width:4.5px;height:4.5px;border-radius:50%;flex:none;margin-left:1px}\n.aux-alert-dot.hot{background:var(--hot-fg)}\n.aux-alert-dot.warn{background:var(--warn-fg)}\n.back-icon{flex:none;color:var(--sub)}\n.back-icon[hidden]{display:none}\n.head-actions{\n  display:inline-flex;align-items:center;gap:2px;flex:none;min-width:0;\n}\n.more-pop{\n  position:fixed;inset:auto;margin:0;\n  width:224px;max-width:calc(100vw - 16px);max-height:min(78vh,420px);overflow-y:auto;\n  padding:6px;border-radius:11px;border:1px solid var(--bar-edge);\n  background:var(--pop-bg);color:var(--fg);box-shadow:var(--pop-shadow);\n  font-size:12px;line-height:1.35;z-index:9999;\n}\n@supports not selector(:popover-open){\n  .more-pop:not(.\\:popover-open){display:none}\n}\n@media (prefers-reduced-motion: no-preference){\n  .more-pop{\n    opacity:0;transform:translateX(4px);\n    transition:opacity,transform,display,overlay;\n    transition-duration:110ms;\n    transition-timing-function:cubic-bezier(0.22,1,0.36,1);\n    transition-behavior:allow-discrete;\n  }\n  .more-pop[data-side=\"right\"]{transform:translateX(-4px)}\n  .more-pop[data-side=\"below\"]{transform:translateY(-3px)}\n  .more-pop[data-side=\"above\"]{transform:translateY(3px)}\n  .more-pop:is(:popover-open,.\\:popover-open){\n    opacity:1;transform:translate(0,0);\n    transition-duration:140ms;\n  }\n  @starting-style{\n    .more-pop:is(:popover-open,.\\:popover-open){opacity:0;transform:translateX(4px)}\n    .more-pop[data-side=\"right\"]:is(:popover-open,.\\:popover-open){opacity:0;transform:translateX(-4px)}\n    .more-pop[data-side=\"below\"]:is(:popover-open,.\\:popover-open){opacity:0;transform:translateY(-3px)}\n    .more-pop[data-side=\"above\"]:is(:popover-open,.\\:popover-open){opacity:0;transform:translateY(3px)}\n  }\n}\n.pop-prefs{\n  display:flex;flex-direction:column;gap:4px;padding:2px 3px 4px;\n}\n.pop-pref-row{\n  display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:22px;\n}\n.pop-pref-lbl{font-size:11px;font-weight:500;color:var(--sub);white-space:nowrap}\n.pop-prefs .seg{padding:1.5px;gap:1px}\n.pop-prefs .seg button{height:18px;padding:0 6px;font-size:10px;font-weight:600}\n.pop-item{\n  display:flex;align-items:center;gap:7px;width:100%;height:25px;padding:0 7px;\n  border-radius:6px;font-size:11.5px;font-weight:500;color:var(--fg);text-align:left;\n  transition:background 110ms cubic-bezier(0.22,1,0.36,1),color 110ms ease;\n}\n.pop-item:hover{background:var(--item-hover)}\n.pop-item:active{background:var(--item-active)}\n.pop-item:disabled{opacity:0.5;cursor:default}\n.pop-item svg{flex:none;color:var(--sub)}\n.pop-item-end{margin-left:auto;font-size:10px;font-weight:500;color:var(--muted);white-space:nowrap}\n.pop-sep{border:0;height:1px;background:var(--edge-soft);margin:4px 4px}\n.pop-head{\n  display:flex;align-items:center;justify-content:space-between;gap:6px;\n  padding:2px 7px 3px;font-size:10.5px;font-weight:600;color:var(--muted);\n}\n.pop-reset{\n  font-size:10.5px;font-weight:500;color:var(--dsh-icon);padding:1px 4px;border-radius:4px;\n}\n.pop-reset:hover{background:var(--item-hover)}\n.pop-chk{\n  display:flex;align-items:center;gap:6px;min-height:24px;padding:2px 7px;border-radius:6px;\n  font-size:11.5px;color:var(--fg);cursor:pointer;\n  transition:background 110ms cubic-bezier(0.22,1,0.36,1);\n}\n.pop-chk:hover{background:var(--item-hover)}\n.pop-chk.pop-sub{padding-left:22px;font-size:11px;color:var(--sub)}\n.pop-chk input{\n  appearance:none;-webkit-appearance:none;position:relative;\n  width:13px;height:13px;margin:0;border-radius:3.5px;flex:none;cursor:pointer;\n  background:var(--chk-bg);border:1px solid var(--chk-edge);\n  transition:background 110ms ease,border-color 110ms ease;\n}\n.pop-chk input:hover{border-color:var(--sub)}\n.pop-chk input:checked{background:var(--chk-on);border-color:var(--chk-on)}\n.pop-chk input:checked::after{\n  content:\"\";position:absolute;left:3.5px;top:1.2px;width:4px;height:7px;\n  border:solid var(--chk-mark);border-width:0 1.6px 1.6px 0;transform:rotate(45deg);\n}\n.pop-chk-lbl{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}\n.pop-chk-tag{font-size:9.5px;color:var(--muted);flex:none;white-space:nowrap}\n.pop-foot{\n  margin-top:4px;padding:4px 7px 2px;border-top:1px solid var(--edge-soft);\n  font-size:10px;line-height:1.2;color:var(--muted);opacity:0.82;\n  display:flex;align-items:center;justify-content:space-between;gap:6px;\n}\n.health-dot{width:5px;height:5px;border-radius:50%;flex:none;opacity:0.88}\n.health-dot.warn{background:var(--tone-warn-solid)}\n.bar-items{\n  display:grid;grid-template-columns:repeat(var(--cols,3),minmax(0,1fr));\n  align-items:stretch;gap:4px 3px;min-width:0;width:100%;padding:4px;\n  border-radius:10px;background:var(--bar-bg);border:1px solid var(--bar-edge);\n  box-shadow:inset 0 1px 0 var(--bar-shine),var(--bar-shadow);\n}\n.shell[data-open=\"true\"] .bar-items{display:none}\n.bar.empty .bar-items{display:block}\n.shell[data-open=\"true\"] .bar.empty .bar-items{display:none}\n.item{\n  display:flex;flex-direction:column;align-items:center;justify-content:center;\n  width:100%;height:100%;min-width:0;min-height:48px;padding:4px 3px;border-radius:7px;\n  border:1px solid transparent;\n  transition:background 120ms cubic-bezier(0.22,1,0.36,1),border-color 120ms cubic-bezier(0.22,1,0.36,1),transform 140ms ease;\n}\n.item:hover{background:var(--item-hover)}\n.item-top{display:flex;align-items:center;justify-content:center;gap:4px;height:16px}\n.gauge{display:contents}\n.shell[data-summary=\"bar\"] .ring-svg{display:none}\n.shell[data-summary=\"ring\"] .item{min-height:52px;padding:5px 3px 4px}\n.shell[data-summary=\"ring\"] .item-top{height:27px;gap:5px}\n.shell[data-summary=\"ring\"] .gauge{\n  position:relative;display:inline-flex;align-items:center;justify-content:center;\n  width:26px;height:26px;flex:none;\n}\n.shell[data-summary=\"ring\"] .gauge .icon-box,\n.shell[data-summary=\"ring\"] .gauge .icon-box svg{width:12px;height:12px}\n.shell[data-summary=\"ring\"] .ring-svg{\n  position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none;\n}\n.ring-track{fill:none;stroke:var(--track);stroke-width:2}\n.ring-arc{\n  fill:none;stroke:var(--tone);stroke-width:2;stroke-linecap:round;\n  transition:stroke-dashoffset 240ms cubic-bezier(0.22,1,0.36,1),stroke 160ms ease;\n}\n:host([night]) .ring-arc{\n  filter:drop-shadow(0 0 2.5px color-mix(in srgb,var(--tone) 38%,transparent));\n}\n.shell[data-summary=\"ring\"] .mini-bar{display:none}\n.shell[data-summary=\"ring\"] .name{margin-top:3px}\n.shell[data-summary=\"ring\"] .gauge.alert::after{\n  content:\"\";position:absolute;inset:-1.5px;border-radius:50%;\n  border:1.5px solid var(--tone-hot-solid);opacity:0;pointer-events:none;\n  animation:jadePulse 2.2s ease-out infinite;\n}\n@keyframes jadePulse{\n  0%{transform:scale(0.96);opacity:0.55}\n  70%,100%{transform:scale(1.18);opacity:0}\n}\n.mini-bar{width:36px;height:3px;border-radius:4px;margin-top:3.5px;background:var(--track);overflow:hidden}\n.mini-fill{display:block;height:100%;background:var(--tone);border-radius:inherit;width:0}\n.mini-fill.nonzero{width:max(4px,calc(var(--level)*1%))}\n.shell[data-compact=\"true\"][data-open=\"false\"] .bar-items{\n  display:flex;flex-wrap:wrap;align-items:center;gap:3px;padding:3px 4px;border-radius:9px;\n}\n.shell[data-compact=\"true\"][data-open=\"false\"] .item{\n  flex:1 1 auto;width:auto;min-height:24px;padding:2px 6px;border-radius:6px;\n}\n.shell[data-compact=\"true\"][data-open=\"false\"] :is(.name,.mini-bar){display:none}\n.shell[data-compact=\"true\"][data-open=\"false\"] .item-top{height:20px;gap:4px}\n.shell[data-compact=\"true\"][data-open=\"false\"] .pct{font-size:11.5px}\n.shell[data-compact=\"true\"][data-open=\"false\"][data-summary=\"ring\"] .item{min-height:28px;padding:2px 6px}\n.shell[data-compact=\"true\"][data-open=\"false\"][data-summary=\"ring\"] .item-top{height:22px;gap:4px}\n.shell[data-compact=\"true\"][data-open=\"false\"][data-summary=\"ring\"] .gauge{width:22px;height:22px}\n.shell[data-compact=\"true\"][data-open=\"false\"][data-summary=\"ring\"] .gauge .icon-box,\n.shell[data-compact=\"true\"][data-open=\"false\"][data-summary=\"ring\"] .gauge .icon-box svg{width:11px;height:11px}\n.item:active{transform:scale(.96)}\n.icon-box{\n  display:inline-flex;align-items:center;justify-content:center;\n  width:14px;height:14px;flex:none;color:var(--fg);\n}\n.brand-svg{display:block;flex:none}\n.pct{font-size:12.5px;font-weight:700;line-height:1.25;letter-spacing:-0.02em;color:var(--fg);white-space:nowrap}\n.pct.zero,.pct.none{color:var(--muted);font-weight:600}\n.pct.warn{color:var(--warn-fg)}\n.pct.hot{color:var(--hot-fg)}\n.name{\n  height:15px;line-height:15px;margin-top:2px;font-size:10px;font-weight:500;\n  letter-spacing:-0.01em;color:var(--sub);opacity:0.88;max-width:100%;\n  overflow:hidden;text-overflow:ellipsis;white-space:nowrap;\n}\n.empty-btn{\n  display:flex;align-items:center;justify-content:flex-start;gap:6px;\n  padding:6px 8px;min-height:46px;border-radius:7px;font-size:11.5px;color:var(--sub);\n  min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;\n}\n\n.empty-btn:hover{background:var(--item-hover)}\n.chev-icon{transition:transform 160ms cubic-bezier(0.22,1,0.36,1)}\n.shell[data-open=\"true\"] .chev-icon{transform:rotate(180deg)}\n\n.drawer{\n  padding:3px 0 1px;font-size:12px;line-height:1.35;\n  transform-origin:top center;\n  animation:jadeIn 160ms cubic-bezier(0.22,1,0.36,1);\n}\n.drawer[hidden]{display:none}\n@keyframes jadeIn{\n  from{opacity:0;transform:translateY(-3px)}\n  to{opacity:1;transform:translateY(0)}\n}\n\n.groups{display:grid;grid-template-columns:minmax(42px,auto) minmax(36px,1fr) minmax(36px,max-content) minmax(52px,max-content);gap:1px 6px;width:100%;min-width:0}\n.groups > *,.group > *{grid-column:1/-1}\n.groups .group,.groups .line{display:grid;grid-template-columns:subgrid}\n.groups .line{column-gap:inherit}\n.groups .group{row-gap:0;column-gap:inherit}\n.sub-tree{\n  position:relative;grid-column:1/-1;margin:2px 0 1px;padding:0;border-left:none;\n  display:grid;grid-template-columns:subgrid;column-gap:inherit;row-gap:1px;\n}\n.sub-tree::before{\n  content:\"\";position:absolute;left:6.5px;top:8px;bottom:10px;width:1px;\n  border-radius:99px;background:var(--edge-soft);pointer-events:none;\n}\n.sub-tree > *{grid-column:1/-1}\n.sub-tree .line{display:grid;grid-template-columns:subgrid;column-gap:inherit}\n.sub-tree .label{padding-left:12px}\n.sub-head{\n  grid-column:1/-1;display:flex;align-items:center;gap:5px;min-width:0;\n  height:20px;margin:0 0 1px;padding:0 0 0 12px;\n  font-size:11px;font-weight:600;color:var(--sub);\n}\n.sub-head + .line{margin-top:2px}\n.sub-tree .sub-head:not(:first-child){margin-top:5px}\n.sub-name{\n  min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;\n}\n.bal-row{\n  grid-column:1/-1;display:flex;align-items:center;gap:5px;min-width:0;\n  min-height:22px;padding:1px 4px 1px 16px;margin:6px -4px 0;border-radius:6px;\n  transition:background 120ms cubic-bezier(0.22,1,0.36,1);\n}\n.sub-tree > .bal-row:first-child{margin-top:0}\n.bal-row:hover{background:var(--item-hover)}\n.bal-right{\n  margin-left:auto;display:inline-flex;align-items:baseline;gap:3px;flex:none;white-space:nowrap;\n}\n.bal-right[data-alt]{\n  display:grid;grid-template-columns:auto;align-items:center;justify-items:end;\n}\n.bal-right[data-alt] .bal-main{\n  grid-area:1/1;display:inline-flex;align-items:baseline;gap:3px;white-space:nowrap;\n  text-decoration:underline dotted color-mix(in srgb,currentColor 32%,transparent);text-underline-offset:2.5px;\n  transition:opacity 130ms cubic-bezier(0.22,1,0.36,1);\n}\n.bal-right[data-alt]::after{\n  content:attr(data-alt);\n  grid-area:1/1;font-size:10.5px;font-weight:500;line-height:1.35;color:var(--sub);\n  white-space:nowrap;opacity:0;pointer-events:none;\n  transition:opacity 130ms cubic-bezier(0.22,1,0.36,1);\n}\n.bal-row:hover .bal-right[data-alt] .bal-main{opacity:0}\n.bal-row:hover .bal-right[data-alt]::after{opacity:0.96}\n.bal-val{font-size:12px;font-weight:700;line-height:1.25;color:var(--fg)}\n.bal-val.warn{color:var(--warn-fg)}\n.bal-val.hot{color:var(--hot-fg)}\n.bal-val.unlim{color:var(--sub);font-weight:600;font-size:11px}\n.bal-unit{font-size:10px;font-weight:500;line-height:1.35;color:var(--muted)}\n.bal-unit.warn{color:var(--warn-fg);font-weight:600}\n.bal-unit.hot{color:var(--hot-fg);font-weight:600}\n.aux-toggle-btn{\n  margin-left:0;display:inline-flex;align-items:center;justify-content:center;\n  width:18px;height:18px;border-radius:5px;color:var(--muted);opacity:0.84;flex:none;\n  transition:opacity 120ms ease,background 120ms ease,color 120ms ease;\n}\n.aux-toggle-btn:hover{opacity:1;background:var(--item-hover);color:var(--fg)}\n.aux-toggle-btn[aria-expanded=\"true\"]{opacity:0.95;color:var(--sub)}\n.aux-toggle-chev{flex:none;transition:transform 150ms cubic-bezier(0.22,1,0.36,1)}\n.aux-toggle-btn[aria-expanded=\"true\"] .aux-toggle-chev{transform:rotate(180deg)}\n.aux-head{\n  grid-column:1/-1;display:flex;align-items:center;gap:5px;min-width:0;\n  height:auto;min-height:18px;margin:6px 0 2px;padding:5px 0 0;\n  border-top:1px solid var(--edge-soft);\n  font-size:10.5px;font-weight:600;color:var(--sub);\n}\n.aux-head .icon-box{opacity:0.86}\n.line.aux-line .label{font-size:10.5px;color:var(--sub)}\n.line.aux-line .track{height:3px}\n.line.aux-line .fill{opacity:0.82}\n.line.aux-line .val{font-size:11px;font-weight:600;color:var(--sub)}\n.line.aux-line .stamp{font-size:10px;color:var(--muted);opacity:0.92}\n.line.aux-line.capped-by-weekly .fill{background-color:var(--tone-zero);opacity:0.65}\n.line.aux-line.capped-by-weekly .val{color:var(--muted)}\n.pop-ver-hint{color:var(--dsh-icon);font-weight:500;white-space:nowrap;flex:none}\n.group-err{font-size:11px;color:var(--warn-fg);padding:4px 8px;opacity:0.9}\n.more-ch-btn{\n  grid-column:1/-1;display:flex;align-items:center;justify-content:center;gap:4px;\n  height:22px;margin-top:5px;border-radius:6px;font-size:10.5px;font-weight:500;\n  color:var(--sub);background:var(--bar-bg);border:1px solid var(--edge-soft);\n  transition:background 120ms ease,color 120ms ease;\n}\n.more-ch-btn:hover{background:var(--item-hover);color:var(--fg)}\nsection.group{\n  position:relative;padding:4px 8px 4px 7px;border-radius:8px;\n  transition:background 140ms cubic-bezier(0.22,1,0.36,1),box-shadow 140ms cubic-bezier(0.22,1,0.36,1);\n}\nsection.group + section.group{margin-top:7px}\nsection.group + section.group::after{\n  content:\"\";position:absolute;left:8px;right:8px;top:-4px;height:1px;\n  background:var(--edge-soft);opacity:0.65;pointer-events:none;\n}\n@keyframes jadeFlash{\n  0%{background:var(--item-active)}\n  100%{background:transparent}\n}\nsection.group[data-jumped=\"true\"]{\n  animation:jadeFlash 700ms cubic-bezier(0.22,1,0.36,1) both;\n}\n.group-head{display:flex;align-items:center;gap:4px;height:21px;min-width:0;margin-bottom:2px}\n.group-name{\n  font-size:12px;font-weight:700;line-height:1.3;color:var(--fg);\n  overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:none;\n}\n.plan{\n  font-size:11px;font-weight:400;line-height:1.3;color:var(--muted);opacity:0.85;\n  overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;\n}\n.badge{font-size:10.5px;color:var(--muted);white-space:nowrap;flex:none;margin-left:auto}\n.bal-subtotal{font-size:10px;font-weight:500;color:var(--muted);white-space:nowrap;flex:none;margin-left:auto}\n.skel-wrap{display:flex;flex-direction:column;gap:7px;padding:8px 6px}\n.skel-row{height:12px;border-radius:6px;background:var(--track);opacity:0.65}\n.skel-row.short{width:68%}\n@media (prefers-reduced-motion: no-preference){\n  .skel-row{animation:jadeSkel 1.2s ease-in-out infinite alternate}\n}\n@keyframes jadeSkel{from{opacity:0.42}to{opacity:0.8}}\n.empty-onboard{\n  display:flex;flex-direction:column;align-items:center;gap:5px;\n  margin:4px 0;padding:12px 10px;border-radius:9px;text-align:center;\n  background:var(--bar-bg);border:1px solid var(--edge-soft);\n}\n.empty-onboard-title{font-size:11.5px;font-weight:600;color:var(--fg)}\n.empty-onboard-sub{font-size:10.5px;line-height:1.4;color:var(--muted)}\n.empty-onboard-acts{display:flex;align-items:center;gap:6px;margin-top:4px}\n.restore-btn.primary{background:var(--dsh-icon);border-color:var(--dsh-icon);color:#fff}\n.restore-btn.primary:hover{filter:brightness(1.06);background:var(--dsh-icon)}\n.stale-dot{\n  width:5px;height:5px;border-radius:50%;\n  background:var(--tone-warn-solid);opacity:0.82;flex:none;\n}\n.group-empty{font-size:11px;color:var(--muted);height:22px;display:flex;align-items:center;padding-left:20px}\n\n.line{\n  display:grid;\n  align-items:center;gap:5px;min-height:22px;margin:1px 0 0;padding:0;\n  border-radius:5px;min-width:0;\n  transition:background 120ms cubic-bezier(0.22,1,0.36,1);\n}\n.line:hover{background:var(--item-hover)}\n.label{\n  font-size:11px;font-weight:500;line-height:1.45;padding:0.5px 0;color:var(--sub);white-space:nowrap;\n  max-width:72px;overflow:hidden;text-overflow:ellipsis;\n}\n.track{\n  height:3.5px;border-radius:999px;background:var(--track);\n  box-shadow:inset 0 0 0 0.5px var(--edge-soft);\n  overflow:hidden;min-width:0;\n}\n.acc-badge{\n  font-size:9.5px;font-weight:600;color:var(--sub);padding:1px 5px;border-radius:99px;\n  background:var(--usage-bg);white-space:nowrap;flex:none;\n}\n.fill{\n  height:100%;border-radius:999px;background-color:var(--tone);background-image:var(--tone-grad,none);\n  box-shadow:inset 0 0.5px 0 rgba(255,255,255,0.22);\n  width:0;max-width:100%;\n  transition:width 220ms cubic-bezier(0.22,1,0.36,1),filter 140ms ease;\n}\n.line:hover .fill.nonzero{filter:brightness(1.08)}\n:host([night]) .line:hover .fill.nonzero{filter:brightness(1.12)}\n.fill.nonzero{width:max(8px,calc(var(--level) * 1%))}\n.val{\n  font-size:11.5px;font-weight:700;line-height:1.25;color:var(--fg);\n  text-align:right;white-space:nowrap;min-width:max-content;overflow:visible;\n}\n.val.zero,.val.none{color:var(--muted);font-weight:600}\n.val.warn{color:var(--warn-fg)}\n.val.hot{color:var(--hot-fg)}\n.stamp{\n  font-size:10.5px;line-height:1.45;padding:0.5px 0;color:var(--muted);opacity:0.86;text-align:right;white-space:nowrap;\n  max-width:84px;overflow:hidden;text-overflow:ellipsis;\n}\n.stamp[data-alt]{\n  display:grid;grid-template-columns:minmax(0,1fr);align-items:center;justify-items:end;\n  opacity:1;min-width:0;padding:0;\n}\n.stamp[data-alt] .stamp-main{\n  grid-area:1/1;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:0.5px 0;\n  text-decoration:underline dotted color-mix(in srgb,currentColor 32%,transparent);text-underline-offset:2.5px;\n  opacity:0.86;transition:opacity 130ms cubic-bezier(0.22,1,0.36,1);\n}\n.stamp.near-reset[data-alt] .stamp-main{opacity:1}\n.stamp[data-alt]::after{\n  content:attr(data-alt);\n  grid-area:1/1;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:0.5px 0;\n  color:var(--sub);font-weight:500;opacity:0;pointer-events:none;\n  transition:opacity 130ms cubic-bezier(0.22,1,0.36,1);\n}\n.line:is(:hover,:focus-within) .stamp[data-alt] .stamp-main{opacity:0}\n.line:is(:hover,:focus-within) .stamp[data-alt]::after{opacity:0.96}\n\n.empty-state{\n  display:flex;flex-direction:column;align-items:center;gap:8px;\n  margin:4px 0;padding:12px 6px;text-align:center;font-size:11.5px;color:var(--muted);\n}\n.restore-btn{\n  height:24px;padding:0 10px;border-radius:6px;font-size:11px;font-weight:600;\n  color:var(--fg);background:var(--usage-bg);border:1px solid var(--bar-edge);\n  transition:background 120ms ease;\n}\n.restore-btn:hover{background:var(--usage-hover)}\n.empty-msg{margin:4px 0;padding:8px 4px;text-align:center;font-size:11.5px;color:var(--muted)}\n\n.icon-act{\n  display:inline-flex;align-items:center;justify-content:center;\n  width:20px;height:20px;border-radius:5px;color:var(--sub);background:transparent;flex:none;\n  transition:background 120ms cubic-bezier(0.22,1,0.36,1),color 120ms cubic-bezier(0.22,1,0.36,1);\n}\n.icon-act:hover{background:var(--btn-hover);color:var(--fg)}\n.seg{display:inline-flex;align-items:center;gap:1px;padding:2px;border-radius:7px;background:var(--seg-bg);flex:none}\n.seg button{\n  height:18px;padding:0 7px;border-radius:5px;font-size:10.5px;font-weight:600;line-height:1.25;\n  color:var(--sub);white-space:nowrap;\n  transition:background 120ms cubic-bezier(0.22,1,0.36,1),color 120ms cubic-bezier(0.22,1,0.36,1),box-shadow 120ms cubic-bezier(0.22,1,0.36,1);\n}\n.seg button:hover{color:var(--fg)}\n.seg button[aria-pressed=true]{background:var(--seg-on);color:var(--fg);box-shadow:0 0 0 1px var(--seg-edge)}\n.note{font-size:11px;color:var(--sub);line-height:1.5;padding:5px 6px;overflow-wrap:anywhere}\n.note.health-err{\n  display:block;width:100%;text-align:left;border-radius:6px;\n  color:var(--warn-fg);transition:background 120ms ease;\n}\n.note.health-err:hover{background:var(--item-hover)}\n.note.health-err[hidden]{display:none}\n.note.urgent{\n  display:flex;align-items:center;gap:6px;margin:2px 6px 6px;padding:5px 8px;border-radius:7px;\n  font-size:10.5px;font-weight:500;line-height:1.35;color:var(--hot-fg);\n  background:color-mix(in srgb,var(--tone-hot-solid) 8%,transparent);\n  border:1px solid color-mix(in srgb,var(--tone-hot-solid) 18%,transparent);\n  border-left:2px solid var(--tone-hot-solid);\n}\n.urgent-icon{flex:none;opacity:0.9}\n.urgent-text{min-width:0;overflow-wrap:anywhere}\n.trend-head{display:flex;align-items:center;gap:6px;padding:0 2px 4px}\n.trend-head .seg{flex:none}\n.trend-caption{\n  margin-left:auto;height:20px;padding:0 6px;border-radius:5px;\n  font-size:10.5px;font-weight:500;color:var(--muted);line-height:1.25;\n  display:inline-flex;align-items:center;flex:none;white-space:nowrap;\n  transition:background 120ms cubic-bezier(0.22,1,0.36,1),color 120ms ease;\n}\n.trend-caption:hover{background:var(--btn-hover);color:var(--fg)}\n.trend-caption:disabled:hover{background:transparent;color:var(--muted)}\n.plot-wrap{display:flex;align-items:stretch;gap:4px;margin-top:4px}\n.plot-axes{display:flex;flex-direction:column;justify-content:space-between;align-items:flex-end;flex:none;padding:1px 0;user-select:none;pointer-events:none}\n.plot{display:block;flex:1 1 auto;min-width:0;width:100%;height:40px;color:var(--fg);margin-top:4px;cursor:crosshair;touch-action:none}\n.plot-wrap .plot{margin-top:0}\n.plot-axis{font-size:8.5px;line-height:1.25;color:var(--muted);opacity:0.78;white-space:nowrap}\n.scrub-line,.scrub-hline,.scrub-dot{pointer-events:none}\n.end-dot{pointer-events:none}\n.series{margin:3px 2px 5px;padding:6px 8px 5px;border-radius:8px;background:var(--bar-bg);border:1px solid var(--edge-soft)}\n.series-head{display:flex;align-items:center;justify-content:space-between;gap:6px}\n.series strong{font-size:11.5px;font-weight:600;display:inline-flex;align-items:center;gap:5px;min-width:0}\n.series small{color:var(--muted);font-size:10px;white-space:nowrap;flex:none}\n.series-head small.scrubbing{color:var(--fg);font-weight:600}\n.series .note{padding:0;margin-top:3px;font-size:10px;color:var(--muted)}\n.advice{\n  display:flex;align-items:flex-start;gap:8px;margin:2px 2px 6px;padding:7px 9px;\n  border-radius:8px;background:var(--bar-bg);border:1px solid var(--edge-soft);\n  width:calc(100% - 4px);text-align:left;\n}\n.advice.interactive{\n  cursor:pointer;transition:background 130ms cubic-bezier(0.22,1,0.36,1),border-color 130ms cubic-bezier(0.22,1,0.36,1);\n}\n.advice.interactive:hover{background:var(--item-hover);border-color:var(--bar-edge)}\n.advice.warn{border-color:color-mix(in srgb,var(--tone-warn-solid) 30%,transparent)}\n.advice.hot{border-color:color-mix(in srgb,var(--tone-hot-solid) 32%,transparent)}\n.advice-icon{\n  width:22px;height:22px;border-radius:50%;display:grid;place-items:center;flex:none;\n  background:var(--usage-bg);color:var(--sub);\n}\n.advice.warn .advice-icon{color:var(--warn-fg)}\n.advice.hot .advice-icon{color:var(--hot-fg)}\n.advice-body{min-width:0;flex:1}\n.advice-title{font-size:12px;font-weight:700;line-height:1.35;color:var(--fg)}\n.advice-text{font-size:11px;line-height:1.5;color:var(--sub);margin-top:2px;overflow-wrap:anywhere}\n.advice .note{padding:0;margin-top:3px;font-size:10px;color:var(--muted);line-height:1.45}\n.stamp.near-reset{color:var(--dsh-icon);font-weight:600;opacity:1}\n.stamp.resetting{color:var(--muted);opacity:0.78}\n.stamp.stamp-btn{\n  display:inline-flex;align-items:center;justify-content:flex-end;\n  padding:1px 4px;margin-right:-4px;border-radius:4px;\n  font-size:inherit;line-height:1.2;color:var(--sub);opacity:0.92;\n  transition:background 120ms ease,color 120ms ease;\n}\n.stamp.stamp-btn:hover{background:var(--btn-hover);color:var(--fg)}\n.stamp.stamp-btn:disabled{opacity:0.55;cursor:default}\n.stamp.stamp-btn:disabled:hover{background:transparent;color:var(--sub)}\n.val{cursor:pointer;border-radius:4px;transition:background 110ms cubic-bezier(0.22,1,0.36,1)}\n.val:hover{background:var(--item-hover)}\n.val:disabled{opacity:1;cursor:default}\n.bar .item-top{white-space:nowrap}\n.line{min-height:22px;height:auto}\n.group-head{height:auto;min-height:21px;flex-wrap:nowrap}\n.group-name,.plan{max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.item .name{height:auto;min-height:15px;white-space:normal;overflow-wrap:anywhere}\n.shell.remaining .pct.wide{font-size:10px}\n\n@container (max-width: 242px){\n  .bar-head{padding:0 6px 0 4px}\n  section.group{padding:4px 6px}\n  .groups{grid-template-columns:minmax(36px,auto) minmax(28px,1fr) minmax(34px,max-content) minmax(48px,max-content);column-gap:5px}\n  .label{max-width:62px}\n  .stamp{font-size:10px;max-width:74px}\n  .bar-items{gap:1px;padding:3px 2px}\n  .item{padding-inline:0}\n  .item-top{gap:2px}\n  .shell[data-summary=\"ring\"] .item-top{height:23px;gap:2.5px}\n  .shell[data-summary=\"ring\"] .gauge{width:21px;height:21px}\n  .shell[data-summary=\"ring\"] .gauge .icon-box,\n  .shell[data-summary=\"ring\"] .gauge .icon-box svg{width:10px;height:10px}\n  .pct.wide{font-size:9.5px}\n  .pct{font-size:11px}\n  .name{font-size:10px}\n  .val{font-size:11px}\n  .seg button{padding:0 5px;font-size:10px}\n}\n@media (prefers-reduced-motion: reduce){\n  *,*::before,*::after{animation:none!important;transition:none!important}\n}\n.plot:focus-visible{outline:1.5px solid var(--focus);outline-offset:2px;border-radius:4px}\n.stamp.stamp-btn.synced{color:var(--dsh-icon);opacity:1}\n@container (max-width: 224px){\n  .groups{grid-template-columns:minmax(32px,auto) minmax(22px,1fr) minmax(32px,max-content) minmax(44px,max-content);column-gap:4px}\n  .stamp{font-size:9.5px;max-width:68px}\n  .label{font-size:10.5px;max-width:54px}\n  .mode-pill{font-size:9.5px;padding:0 5px;max-width:86px}\n}\n";

function jadeCreateI18n(doc, win, opts, getLangPref, resetGraceMs) {
  const detectHostIsEn = () => {
    if (typeof opts.t === "function") {
      try { return opts.t("中", "E") === "E" } catch {}
    }
    try {
      const lang = String(doc.documentElement.lang || (win.navigator && win.navigator.language) || "zh").toLowerCase()
      return lang.startsWith("en")
    } catch { return false }
  }
  const isEnNow = () => {
    const p = getLangPref()
    return p === "en" ? true : (p === "zh" ? false : detectHostIsEn())
  }
  const tr = (zh, en) => (isEnNow() ? en : zh)
  const trFullLabel = w => {
    const raw = String((w && w.fullLabel) || (w && w.label) || "")
    if (!isEnNow()) return raw
    if (raw === "Antigravity · Claude / GPT 5 小时额度") return "Antigravity · Claude / GPT 5h quota"
    if (raw === "Antigravity · Claude / GPT 每周额度") return "Antigravity · Claude / GPT weekly quota"
    if (raw === "Antigravity · Gemini 5 小时额度") return "Antigravity · Gemini 5h quota"
    if (raw === "Antigravity · Gemini 每周额度") return "Antigravity · Gemini weekly quota"
    if (raw === "5 小时额度") return "5h quota"
    if (raw === "每日额度") return "Daily quota"
    if (raw === "每周额度") return "Weekly quota"
    if (raw === "每月额度") return "Monthly quota"
    if (raw === "总体额度") return "Overall quota"
    if (raw === "Cursor 模型额度") return "Cursor models quota"
    if (raw === "第三方模型额度") return "3rd-party models quota"
    if (raw === "Claude 月度额外额度") return "Claude monthly extra quota"
    const cm = /^Claude\s+(.+?)\s+每周额度$/.exec(raw)
    if (cm) return "Claude " + cm[1] + " weekly quota"
    return raw
  }
  const trTag = tag => tag === "订阅" ? tr("订阅", "Sub") : tag === "中转" ? tr("中转", "Relay") : tag === "官方" ? tr("官方", "Official") : tag
  const trPlan = p => {
    const s = String(p || "").trim()
    if (s === "官方") return tr("官方", "Official")
    const m = /^官方\s*·\s*(.+)$/.exec(s)
    if (m) return tr("官方 · " + m[1], "Official · " + m[1])
    if (s === "订阅") return tr("订阅", "Sub")
    if (s === "中转") return tr("中转", "Relay")
    return s
  }
  const trPeriod = lbl => {
    const s = String(lbl || "")
    if (s === "5 小时") return tr("5 小时", "5h")
    if (s === "每周") return tr("每周", "Weekly")
    if (s === "每月") return tr("每月", "Monthly")
    if (s === "每日") return tr("每日", "Daily")
    if (s === "月度额度") return tr("月度额度", "Monthly")
    if (s === "总额") return tr("总额", "Overall")
    if (s === "自动") return tr("自动", "Auto")
    if (s === "第三方") return tr("第三方", "3rd-party")
    const m = /^(.+)\s+周$/.exec(s)
    if (m) return tr(s, m[1] + " Wk")
    return s
  }
  const fmtBalDisplay = raw => {
    const s = String(raw || "").trim()
    if (/^\d+(?:\.\d+)?$/.test(s)) {
      const [intPart, frac] = s.split(".")
      const withComma = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
      return { num: frac ? withComma + "." + frac : withComma, unit: tr("积分", "pts") }
    }
    return { num: s, unit: "" }
  }
  const rowLabel = r => r && r.key === "balances" ? tr("余额", "Balances") : String((r && r.name) || "")
  const trBalLabel = lbl => {
    const s = String(lbl || "").trim()
    if (!isEnNow()) return s
    if (/^不限额$/i.test(s)) return "Unlimited"
    return s
      .replace(/^余额\s+/, "Balance ")
      .replace(/^额度\s+/, "Quota ")
      .replace(/^已花\s+/, "Spent ")
      .replace(/今日-/g, "Today -")
  }
  const stripOfficial = s => String(s || "").replace(/^官方(\s*·\s*)?/, "").replace(/^Official(\s*·\s*)?/i, "").trim()
  const pct = v => v === null || !Number.isFinite(v) ? "—" : v === 0 ? "0%" : v > 0 && v < 0.1 ? "<0.1%" : Number(v.toFixed(1)) + "%"
  const pad2 = n => String(n).padStart(2, "0")
  const localDate = t => {
    const d = new Date(t)
    return pad2(d.getMonth() + 1) + "/" + pad2(d.getDate()) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes())
  }
  const localTime = t => {
    const d = new Date(t)
    return pad2(d.getHours()) + ":" + pad2(d.getMinutes())
  }
  const bjDate = localDate
  const bjTime = localTime
  function countdown(reset) {
    if (!Number.isFinite(reset)) return tr("未提供重置时间", "No reset time")
    const diffMs = reset - Date.now()
    if (diffMs <= 0) return -diffMs <= resetGraceMs ? tr("周期刚重置，同步中", "Just reset, syncing") : tr("已过重置时间，待刷新", "Past reset — due")
    const min = Math.ceil(diffMs / 60000)
    const d = Math.floor(min / 1440), hr = Math.floor(min % 1440 / 60), m = min % 60
    if (d > 0) return tr("距重置 " + d + "天" + (hr ? " " + hr + "小时" : ""), "Resets in " + d + "d" + (hr ? " " + hr + "h" : ""))
    if (hr > 0) return tr("距重置 " + hr + "小时" + (m ? " " + m + "分" : ""), "Resets in " + hr + "h" + (m ? " " + m + "m" : ""))
    return tr("距重置 " + m + "分", "Resets in " + m + "m")
  }
  function compactCountdown(reset) {
    if (!Number.isFinite(reset)) return ""
    const min = Math.ceil((reset - Date.now()) / 60000)
    if (min <= 30) return ""
    const d = Math.floor(min / 1440), hr = Math.floor(min % 1440 / 60), m = min % 60
    if (d > 0) return hr > 0 ? tr("剩 " + d + "天" + hr + "h", d + "d " + hr + "h") : tr("剩 " + d + "天", d + "d left")
    if (hr > 0) return m > 0 ? tr("剩 " + hr + "h" + m + "m", hr + "h " + m + "m") : tr("剩 " + hr + "小时", hr + "h left")
    return tr("剩 " + m + "分", m + "m left")
  }
  function compactReset(reset) {
    if (!Number.isFinite(reset)) return "—"
    const now = Date.now()
    if (reset <= now) return now - reset <= resetGraceMs ? tr("重置中", "Resetting") : tr("待刷新", "Due")
    if (reset - now <= 1800000) {
      const m = Math.max(1, Math.ceil((reset - now) / 60000))
      return tr("剩 " + m + " 分", m + "m left")
    }
    const rDt = new Date(reset)
    const nDt = new Date(now)
    const stamp = localDate(reset)
    const rDay = Date.UTC(rDt.getFullYear(), rDt.getMonth(), rDt.getDate())
    const nDay = Date.UTC(nDt.getFullYear(), nDt.getMonth(), nDt.getDate())
    const days = Math.round((rDay - nDay) / 86400000)
    if (days === 0) return stamp.slice(6)
    if (days === 1) return tr("明 ", "Tmr ") + stamp.slice(6)
    if (days >= 2 && days < 7) {
      const wd = rDt.getDay()
      return tr("周" + "日一二三四五六"[wd] + " ", ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][wd] + " ") + stamp.slice(6)
    }
    return stamp.slice(0, 5)
  }
  return { isEnNow, tr, trFullLabel, trTag, trPlan, trPeriod, fmtBalDisplay, rowLabel, trBalLabel, stripOfficial, pct, localDate, localTime, bjDate, bjTime, countdown, compactCountdown, compactReset }
}

function jadeCreateState(win, opts, resetGraceMs) {
  const persist = opts.persist !== false
  const hostManaged = typeof opts.onPrefsChange === "function"
  const store = {
    get(k) {
      if (!persist) return null
      try { return win.localStorage.getItem(k) } catch { return null }
    },
    set(k, v) {
      if (!persist) return
      try { win.localStorage.setItem(k, v) } catch {}
    },
  }
  // Preference keys live in host.storage when running inside T3X; localStorage is fallback for standalone/legacy mode.
  const prefStore = {
    get: k => hostManaged ? null : store.get(k),
    set: (k, v) => { if (!hostManaged) store.set(k, v) },
  }
  const keys = {
    lang: "t3.jadeQuota.lang.v1",
    hidden: "t3.jadeQuota.hidden.v1",
    hiddenChannels: "t3.jadeQuota.hiddenChannels.v1",
    hideZero: "t3.jadeQuota.hideZero.v2",
    showAux: "t3.jadeQuota.showAux.v3",
    summaryStyle: "t3.jadeQuota.summaryStyle.v2",
    open: "t3.jadeQuota.open.v2",
    remaining: "jade.remaining.v2",
    hist: "jade.history.v1." + (opts.scope || "local"),
    lastGood: "jade.lastGood.v1." + (opts.scope || "local"),
  }
  const normalizeLangPref = v => (v === "en" || v === "zh") ? v : "auto"
  let hidden = []
  try {
    const a = JSON.parse(prefStore.get(keys.hidden))
    if (Array.isArray(a)) hidden = a.map(x => jadeDisplayName("", x))
  } catch {}
  let hiddenChannels = []
  try {
    const hc = JSON.parse(prefStore.get(keys.hiddenChannels))
    if (Array.isArray(hc)) hiddenChannels = hc.map(x => String(x || "").trim()).filter(Boolean)
  } catch {}

  const st = {
    langPref: normalizeLangPref(prefStore.get(keys.lang)),
    hidden,
    hiddenChannels,
    relayOrder: [],
    lowBalanceFirst: false,
    hideZero: prefStore.get(keys.hideZero) !== "0",
    showAux: prefStore.get(keys.showAux) !== "0",
    summaryStyle: prefStore.get(keys.summaryStyle) === "ring" ? "ring" : "bar",
    open: typeof opts.open === "boolean" ? opts.open : store.get(keys.open) === "1",
    compactBar: false,
    remaining: store.get(keys.remaining) !== "0",
    extra: "",
    hours: 24,
    rows: [],
    jumpedKey: "",
    usageData: null,
    extraData: null,
    expandedAux: new Set(),
    expandedCarriers: new Set(),
  }

  const emitPrefs = (patch) => {
    if (hostManaged) {
      try { opts.onPrefsChange({ hidden: [...st.hidden], hiddenChannels: [...st.hiddenChannels], ...(patch || {}) }) } catch {}
    }
  }
  const savePref = (keyName, val, patch) => {
    if (keyName === "open" || keyName === "remaining") store.set(keys[keyName], val)
    else prefStore.set(keys[keyName], val)
    if (patch) emitPrefs(patch)
  }
  const chFilterKey = (r, ch) => r.key + "::" + ch.id
  const isRowHidden = r => st.hidden.includes(r.key) || st.hidden.includes(r.name) || (r.key === "balances" && st.hidden.includes("Balances")) || (!!r.plan && st.hidden.includes(r.name + " " + r.plan))
  const isChHidden = (r, ch) => ch.primary ? false : (st.hiddenChannels.includes(chFilterKey(r, ch)) || (ch.auxiliary === true && !st.showAux))
  const visibleRows = () => {
    const out = []
    for (const r of st.rows) {
      if (isRowHidden(r)) continue
      if (Array.isArray(r.channels) && r.channels.length) {
        const visCh = r.channels.filter(ch => !isChHidden(r, ch))
        if (!visCh.length) continue
        const items = visCh.flatMap(ch => ch.items || [])
        const nonAux = visCh.filter(ch => !ch.auxiliary).flatMap(ch => ch.items || [])
        const pool = nonAux.length ? nonAux : items
        const pctItems = pool.filter(it => !jadeIsBalanceItem(it))
        const valSource = pctItems.length ? pctItems : pool
        out.push({ ...r, channels: visCh, items, value: valSource.length ? Math.max(...valSource.map(x => x.value)) : null })
      } else {
        out.push(r)
      }
    }
    return out
  }
  const groupStale = r => !!(r.cached || !Number.isFinite(r.stamp) || Date.now() - r.stamp > 3600000 || r.incomplete)
  const pastResetOverGrace = r => jadePrimaryItems(r).some(w => Number.isFinite(w.reset) && Date.now() - w.reset > resetGraceMs)
  const stale = r => groupStale(r) || pastResetOverGrace(r)
  const peak = r => {
    const prim = jadePrimaryItems(r)
    const nonBal = prim.filter(it => !jadeIsBalanceItem(it))
    const pool = nonBal.length ? nonBal : prim
    return pool.find(w => w.value === r.value) || pool.slice().sort((a, b) => b.value - a.value)[0]
  }
  function readSamples() {
    try {
      const h = JSON.parse(store.get(keys.hist) || "[]")
      if (Array.isArray(h)) return h.filter(p => Array.isArray(p) && p[0] >= Date.now() - 604800000 && Array.isArray(p[1]))
    } catch {}
    return []
  }
  let memLastGood = {}
  function rememberRows(fresh) {
    let cache = { ...memLastGood }
    try {
      const parsed = JSON.parse(store.get(keys.lastGood) || "{}")
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) cache = { ...cache, ...parsed }
    } catch {}
    const now = Date.now()
    let changed = false
    for (const r of fresh) {
      if (r.cached || r.incomplete || !r.items.length) continue
      if (!Number.isFinite(r.stamp) || now - r.stamp > 3600000) continue
      cache[r.key] = { name: r.name, driver: r.driver || r.key, plan: r.plan, value: r.value, stamp: r.stamp, items: r.items, channels: Array.isArray(r.channels) ? r.channels : null }
      changed = true
    }
    for (const k of Object.keys(cache)) {
      const c = cache[k]
      if (!c || !Array.isArray(c.items) || !c.items.length || !Number.isFinite(c.stamp) || now - c.stamp > 86400000) {
        delete cache[k]
        changed = true
      }
    }
    memLastGood = cache
    if (changed) { try { store.set(keys.lastGood, JSON.stringify(cache)) } catch {} }
    return cache
  }
  function restoreRows(fresh, cache) {
    if (!Array.isArray(fresh) || !fresh.length) return []
    const now = Date.now()
    const mapped = fresh.map(r => {
      if (r.items.length) return r
      const c = cache[r.key]
      if (!c || !Array.isArray(c.items) || !c.items.length || !Number.isFinite(c.stamp) || now - c.stamp > 86400000) return r
      const items = c.items.map(w => ({ ...w, reset: Number.isFinite(w.reset) ? w.reset : NaN }))
      const channels = Array.isArray(c.channels) ? c.channels.map(ch => ({ ...ch, items: (ch.items || []).map(w => ({ ...w, reset: Number.isFinite(w.reset) ? w.reset : NaN })) })) : r.channels
      const restored = { ...r, items, channels, plan: r.plan || c.plan || "", stamp: c.stamp, cached: true }
      const prim = jadePrimaryItems(restored)
      const pctItems = prim.filter(it => !jadeIsBalanceItem(it))
      const valSource = pctItems.length ? pctItems : prim
      restored.value = valSource.length ? Math.max(...valSource.map(x => x.value)) : null
      return restored
    })
    const presentKeys = new Set(mapped.map(r => r.key))
    const coreCarriers = new Set(["codex", "antigravity", "dsh", "dsh-acp", "claude", "opencode", "cursor", "githubCopilot"])
    for (const k of coreCarriers) {
      if (presentKeys.has(k)) continue
      const c = cache[k]
      if (!c || !Array.isArray(c.items) || !c.items.length || !Number.isFinite(c.stamp) || now - c.stamp > 1800000) continue
      const items = c.items.map(w => ({ ...w, reset: Number.isFinite(w.reset) ? w.reset : NaN }))
      const channels = Array.isArray(c.channels) ? c.channels.map(ch => ({ ...ch, items: (ch.items || []).map(w => ({ ...w, reset: Number.isFinite(w.reset) ? w.reset : NaN })) })) : null
      const prim = jadePrimaryItems({ key: k, items, channels })
      const pctItems = prim.filter(it => !jadeIsBalanceItem(it))
      const valSource = pctItems.length ? pctItems : prim
      mapped.push({
        key: k,
        name: c.name || k,
        driver: c.driver || k,
        plan: c.plan || "",
        items,
        channels,
        value: valSource.length ? Math.max(...valSource.map(x => x.value)) : null,
        stamp: c.stamp,
        cached: true,
        incomplete: false,
      })
    }
    return mapped
  }
  function sample() {
    const now = Date.now(), h = readSamples()
    const vals = st.rows.filter(r => r.items.length && !stale(r)).map(r => [r.key, r.value, r.stamp])
    if (!vals.length || JSON.stringify(vals) === JSON.stringify(h.at(-1)?.[1])) return
    if (Math.floor(h.at(-1)?.[0] / 600000) === Math.floor(now / 600000)) h.pop()
    h.push([now, vals])
    store.set(keys.hist, JSON.stringify(h.slice(-1009)))
  }
  function applyExtraData(ex) {
    st.extraData = ex || null
    if (!st.extraData) return
    if (typeof st.extraData.hideZero === "boolean") {
      st.hideZero = st.extraData.hideZero
      prefStore.set(keys.hideZero, st.hideZero ? "1" : "0")
    }
    if (typeof st.extraData.showAux === "boolean") {
      st.showAux = st.extraData.showAux
      prefStore.set(keys.showAux, st.showAux ? "1" : "0")
    }
    if (typeof st.extraData.compactBar === "boolean") st.compactBar = st.extraData.compactBar
    if (st.extraData.summaryStyle === "ring" || st.extraData.summaryStyle === "bar") {
      st.summaryStyle = st.extraData.summaryStyle
      prefStore.set(keys.summaryStyle, st.summaryStyle)
    }
    if (st.extraData.langPref === "auto" || st.extraData.langPref === "zh" || st.extraData.langPref === "en") {
      st.langPref = st.extraData.langPref
      prefStore.set(keys.lang, st.langPref)
    }
    if (Array.isArray(st.extraData.hidden)) {
      st.hidden = st.extraData.hidden.map(x => jadeDisplayName("", x))
      prefStore.set(keys.hidden, JSON.stringify(st.hidden))
    }
    if (Array.isArray(st.extraData.hiddenChannels)) {
      st.hiddenChannels = st.extraData.hiddenChannels.map(x => String(x || "").trim()).filter(Boolean)
      prefStore.set(keys.hiddenChannels, JSON.stringify(st.hiddenChannels))
    }
    if (Array.isArray(st.extraData.relayOrder)) {
      st.relayOrder = st.extraData.relayOrder.map(x => String(x || "").trim()).filter(Boolean)
    }
    if (typeof st.extraData.lowBalanceFirst === "boolean") {
      st.lowBalanceFirst = st.extraData.lowBalanceFirst
    }
    if (typeof st.extraData.remaining === "boolean") {
      st.remaining = st.extraData.remaining
      store.set(keys.remaining, st.remaining ? "1" : "0")
    }
  }
  return { st, keys, store, prefStore, savePref, emitPrefs, chFilterKey, isRowHidden, isChHidden, visibleRows, groupStale, pastResetOverGrace, stale, peak, readSamples, rememberRows, restoreRows, sample, applyExtraData }
}

function jadeCreateBalanceHelpers(st) {
  const isUnlimited = w => /^(不限额|unlimited)$/i.test(String(w?.label || "").trim())
  const spentAmount = w => {
    const m = /^已花\s+(.+)$/.exec(String(w?.label || "").trim())
    return m && !Number.isFinite(w.reset) ? m[1].trim() : null
  }
  const balanceAmount = w => {
    const m = /^余额\s+([^·]+?)(?:\s*·\s*今日-.+)?$/.exec(String(w?.label || "").trim())
    return m && (w.value === 0 || w.value === 100) && !Number.isFinite(w.reset) ? m[1].trim() : null
  }
  const balanceBurn = w => {
    const m = /^余额\s+[^·]+?\s*·\s*(今日-.+)$/.exec(String(w?.label || "").trim())
    return m && !Number.isFinite(w.reset) ? m[1].trim() : null
  }
  const cappedRatio = w => {
    const m = /^额度\s+(.+)$/.exec(String(w?.label || ""))
    return m ? m[1] : null
  }
  const isPoolRow = r => r.items.length === 1 && (!!balanceAmount(r.items[0]) || !!spentAmount(r.items[0]) || isUnlimited(r.items[0]))
  const parseBalanceSpec = raw => {
    const m = /^([$¥])?\s*(-?\d+(?:\.\d+)?)$/.exec(String(raw || "").trim())
    if (!m) return null
    const num = Number(m[2])
    return Number.isFinite(num) ? { unit: m[1] || "", num } : null
  }
  const compactBalanceText = raw => {
    const spec = parseBalanceSpec(raw)
    if (!spec) return String(raw || "").trim()
    const n = spec.num
    if (!spec.unit) {
      if (n >= 1000) return (n / 1000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, "") + "k"
      return Math.abs(n - Math.round(n)) < 0.05 ? String(Math.round(n)) : n.toFixed(1)
    }
    if (n >= 1000) return spec.unit + (n / 1000).toFixed(1).replace(/\.0$/, "") + "k"
    return spec.unit + (Math.abs(n - Math.round(n)) < 0.05 ? String(Math.round(n)) : n.toFixed(1))
  }
  const balanceSeverity = (raw, slug, usedPct = 0) => {
    if (usedPct >= 100) return "empty"
    const spec = parseBalanceSpec(raw)
    if (!spec) return "ok"
    if (spec.num <= 0) return "empty"
    const meta = slug ? st.extraData?.history?.relayMeta?.[slug] : null
    const defWarn = spec.unit === "$" ? 5 : (spec.unit === "¥" ? 20 : 500)
    const defHot = spec.unit === "$" ? 1 : (spec.unit === "¥" ? 5 : 100)
    const warnBelow = Number.isFinite(Number(meta?.warnBelow)) ? Number(meta.warnBelow) : defWarn
    const hotBelow = Number.isFinite(Number(meta?.hotBelow)) ? Number(meta.hotBelow) : defHot
    if (hotBelow >= 0 && spec.num < hotBelow) return "hot"
    if (warnBelow >= 0 && spec.num < warnBelow) return "warn"
    return "ok"
  }
  const toneVar = (v, key, driver = "", name = "") => {
    if (v == null || (!st.remaining && v === 0)) return "var(--tone-zero)"
    if (v >= 90) return "var(--tone-hot)"
    if (v >= 70) return "var(--tone-warn)"
    const k = jadeBrandKind(key, driver, name)
    if (k === "codex") return "var(--bar-codex)"
    if (k === "antigravity") return "var(--bar-ag)"
    if (k === "dsh") return "var(--bar-dsh)"
    if (k === "claude") return "var(--bar-claude)"
    if (k === "opencode") return "var(--bar-opencode)"
    if (k === "grok") return "var(--bar-grok)"
    if (k === "cursor") return "var(--bar-cursor)"
    if (k === "pi") return "var(--bar-pi)"
    if (k === "copilot") return "var(--bar-copilot)"
    if (k === "kiro") return "var(--bar-kiro)"
    if (k === "muse") return "var(--bar-muse)"
    if (k === "workbuddy") return "var(--bar-workbuddy)"
    if (k === "relay") return jadeRelayAccent(name)
    if (Object.prototype.hasOwnProperty.call(JADE_BRAND_GLYPHS, k)) return JADE_BRAND_GLYPHS[k].color
    return "var(--bar-other)"
  }
  const lineColor = r => {
    const k = jadeBrandKind(r.key, r.driver, r.name)
    if (k === "codex") return "var(--line-codex)"
    if (k === "antigravity") return "var(--line-ag)"
    if (k === "dsh") return "var(--line-dsh)"
    if (k === "claude") return "var(--line-claude)"
    if (k === "opencode") return "var(--line-opencode)"
    if (k === "grok") return "var(--line-grok)"
    if (k === "cursor") return "var(--line-cursor)"
    if (k === "pi") return "var(--line-pi)"
    if (k === "copilot") return "var(--line-copilot)"
    if (k === "kiro") return "var(--line-kiro)"
    if (k === "muse") return "var(--line-muse)"
    if (k === "workbuddy") return "var(--line-workbuddy)"
    if (k === "relay") return jadeRelayAccent(r.name)
    if (Object.prototype.hasOwnProperty.call(JADE_BRAND_GLYPHS, k)) return "var(--line-" + k + ")"
    return "var(--line-other)"
  }
  const display = v => st.remaining && v != null ? Math.round((100 - v) * 1000) / 1000 : v
  const levelClass = v => v >= 90 ? "hot" : v >= 70 ? "warn" : (!st.remaining && v === 0) ? "zero" : v == null ? "none" : ""
  const isZeroPlaceholder = w => !jadeIsDistinctPoolWindow(w) && !balanceAmount(w) && !cappedRatio(w) && w.value === 0 && !Number.isFinite(w.reset)
  const isNearReset = reset => Number.isFinite(reset) && reset > Date.now() && reset - Date.now() <= 1800000

  return {
    isUnlimited,
    spentAmount,
    balanceAmount,
    balanceBurn,
    cappedRatio,
    isPoolRow,
    parseBalanceSpec,
    compactBalanceText,
    balanceSeverity,
    toneVar,
    lineColor,
    display,
    levelClass,
    isZeroPlaceholder,
    isNearReset,
  }
}

function jadeCreateAdviceModule(ctx) {
  const {
    tr, trPlan, trPeriod, stripOfficial,
    node, svgPaths, body,
    visibleRows, stale, isPoolRow, balanceAmount, peak, countdown, pct,
  } = ctx
  const rowDisp = r => (r && r.key === "balances") ? tr("余额", "Balances") : String((r && r.name) || "")

  function jadePeriodMins(w){
    if(Number.isFinite(w?.windowDurationMins)&&w.windowDurationMins>0)return w.windowDurationMins
    const lbl=String(w?.label||"")
    const wid=String(w?.wid||"").toLowerCase()
    const kind=String(w?.kind||"").toLowerCase()
    if(lbl==="5 小时"||lbl==="CG 5h"||kind==="session"||/(^|[:_-])(5h|five_hour|rolling)($|[:_-])/.test(wid))return 300
    if(lbl==="每日"||kind==="daily"||wid.includes("daily"))return 1440
    if(lbl==="每周"||lbl==="CG 每周"||kind==="weekly"||wid.includes("weekly")||wid.includes("seven_day"))return 10080
    if(lbl==="每月"||kind==="monthly"||wid.includes("monthly"))return 43200
    return null
  }
  function normWinKey(w){
    const s=String(w?.wid||w?.label||"").toLowerCase()
    if(s.includes("3p-5h")||s.includes("3p_5h")||w?.label==="CG 5h")return "3p-5h"
    if(s.includes("3p-weekly")||s.includes("3p_weekly")||w?.label==="CG 每周")return "3p-weekly"
    if(s==="primary"||s.includes("weekly")||s.includes("seven_day")||w?.label==="每周")return "weekly"
    if(s.includes("5h")||s.includes("five_hour")||s.includes("rolling")||s==="session"||w?.label==="5 小时")return "5h"
    if(s.includes("monthly")||w?.label==="每月")return "monthly"
    if(s.includes("daily")||w?.label==="每日")return "daily"
    return s
  }
  const fmtHoursCompact = h => {
    if(!Number.isFinite(h)||h<=0)return ""
    if(h<1)return Math.max(1,Math.round(h*60))+tr("分","m")
    if(h>=48)return (h/24).toFixed(1)+tr("天","d")
    return h.toFixed(1)+"h"
  }
  function computePace(w, rowKey){
    const now=Date.now()
    let elapsedPct=null
    if(Number.isFinite(w.timeLeftPercent)){
      elapsedPct=Math.max(0,Math.min(100,100-w.timeLeftPercent))
    }else if(Number.isFinite(w.reset)){
      const mins=jadePeriodMins(w)
      if(mins){
        const frac=1-(w.reset-now)/(mins*60000)
        elapsedPct=Math.max(0,Math.min(100,frac*100))
      }
    }
    let status=w.pace
    if(!status && elapsedPct!=null && w.value>0){
      const diff=w.value-elapsedPct
      status=diff>12?"ahead":diff<-12?"under":"on"
    }
    let etaText="", canLast=false, etaHours=null
    const pMins = jadePeriodMins(w) || 0
    const isLongCycle = pMins >= 10080 || w.kind === "weekly" || w.kind === "monthly"
    const etaMinUsed = isLongCycle ? 50 : 45
    if(w.value >= etaMinUsed && (status==="ahead"||w.value>=70) && w.value<100 && Number.isFinite(w.reset) && w.reset>now){
      const extraData = ctx.getExtraData()
      const rp=extraData?.history?.recentPoints
      const pKey=rowKey==="dsh-go"?"dsh:opencode":rowKey
      const wKey=normWinKey(w)
      const list=(rp&&(rp[pKey]?.[wKey]||(rowKey==="dsh:opencode"?rp["dsh-go"]?.[wKey]:null)))||[]
      const recent=list.filter(p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&p[0]<=now+60000&&now-p[0]<=7200000)
      if(recent.length>=2){
        const newest=recent.at(-1)
        let oldest=null
        for(const p of recent){
          const dt=newest[0]-p[0]
          if(dt>=900000 && dt<=7200000 && newest[1]>p[1]){
            const idx=recent.indexOf(p)
            const dropped=recent.slice(idx).some((pt,i,arr)=>i>0&&pt[1]<arr[i-1][1]-2)
            if(!dropped){oldest=p;break}
          }
        }
        if(oldest){
          const dtHr=(newest[0]-oldest[0])/3600000
          const rate=(newest[1]-oldest[1])/dtHr
          if(rate>0.01){
            const hoursToFull=(100-w.value)/rate
            const hoursToReset=(w.reset-now)/3600000
            etaHours=hoursToFull
            if(hoursToFull<hoursToReset){
              etaText=tr("约"+fmtHoursCompact(hoursToFull)+"耗尽","~"+fmtHoursCompact(hoursToFull)+" left")
            }else{
              canLast=true
            }
          }
        }
      }
    }
    return {elapsedPct,status,etaText,canLast,etaHours}
  }
  function adviceData(){
    const remaining = ctx.getRemaining()
    const vRows=visibleRows()
    const allFresh=vRows.filter(r=>r.items.length&&!stale(r))
    const pctFresh=allFresh.filter(r=>!isPoolRow(r))
    if(!allFresh.length)return {tone:"",title:tr("暂无新鲜数据","No fresh data"),text:tr("数据缺失、过期或正在刷新，请稍后再查看调度建议。","Data is missing, stale, or refreshing. Check back shortly.")}
    if(!pctFresh.length){
      const first=allFresh.sort((a,b)=>a.value-b.value)[0]
      return {tone:"",targetKey:first.key,title:tr("积分池可用","Credits available"),text:rowDisp(first)+(first.plan?" "+stripOfficial(trPlan(first.plan)):"")+tr(" 当前可用余额 "," balance ")+balanceAmount(first.items[0])+"。"}
    }
    let dualPoolHint=""
    const dualPoolMap = new Map()
    const effectiveVal = r => {
      const primItems = jadePrimaryItems(r).filter(it => !jadeIsBalanceItem(it))
      if (jadeBrandKind(r.key, r.driver, r.name) === "antigravity" && Array.isArray(r.channels) && r.channels.length > 1) {
        const primCh = r.channels.find(ch => !ch.auxiliary) || r.channels[0]
        const auxCh = r.channels.find(ch => ch.auxiliary)
        if (primCh && auxCh && primCh.items.length && auxCh.items.length) {
          const primPeak = Math.max(...primCh.items.map(it => it.value))
          const auxPeak = Math.max(...auxCh.items.map(it => it.value))
          const primaryPool = { name: primCh.name, peak: primPeak, items: primCh.items }
          const auxPool = { name: auxCh.name, peak: auxPeak, items: auxCh.items }
          dualPoolMap.set(r.key, { primaryPool, auxPool })
          if (primPeak >= 80 && auxPeak <= 25 && !dualPoolHint) {
            dualPoolHint = remaining
              ? tr(
                  r.name + " 的 " + auxPool.name + " 附带池还剩 " + pct(100 - auxPeak) + "，可按需切换。",
                  " " + r.name + "'s " + auxPool.name + " extra pool has " + pct(100 - auxPeak) + " left."
                )
              : tr(
                  r.name + " 的 " + auxPool.name + " 附带池仅用 " + pct(auxPeak) + "，可按需切换。",
                  " " + r.name + "'s " + auxPool.name + " extra pool is only " + pct(auxPeak) + " used."
                )
          }
          return primPeak
        }
      }
      if (!primItems.length) return r.value
      return Math.max(...primItems.map(it => it.value))
    }
    const now=Date.now()
    const resetCandidates=[]
    for(const r of pctFresh){
      if(effectiveVal(r)>=90)continue
      for(const w of jadePrimaryItems(r)){
        if(jadeIsBalanceItem(w)||!Number.isFinite(w.reset)||w.reset<=now)continue
        const remMs=w.reset-now
        const remPct=100-w.value
        if(remMs<=3600000 && remPct>=25){
          resetCandidates.push({r,w,remMs,remPct})
        }
      }
    }
    if(resetCandidates.length){
      resetCandidates.sort((a,b)=>b.remPct-a.remPct||a.remMs-b.remMs)
      const pick=resetCandidates[0]
      const wLbl = trPeriod(pick.w.label)
      return {
        tone:"",
        targetKey:pick.r.key,
        title:tr("优先用完即将重置的 "+pick.r.name, "Use expiring "+pick.r.name),
        text:tr(
          pick.w.fullLabel+" 还剩 "+pct(pick.remPct)+"，"+countdown(pick.w.reset)+"，建议优先消耗避免浪费。",
          wLbl+" has "+pct(pick.remPct)+" left · "+countdown(pick.w.reset)+"."
        )+dualPoolHint,
      }
    }
    const scored=pctFresh.map(r=>{
      const eff=effectiveVal(r)
      const hasAhead=jadePrimaryItems(r).some(w=>!jadeIsBalanceItem(w)&&computePace(w,r.key).status==="ahead")
      return {r,eff,hasAhead,score:eff+(hasAhead?10:0)}
    }).sort((a,b)=>a.score-b.score||a.eff-b.eff)
    const first=scored[0].r,last=pctFresh.slice().sort((a,b)=>b.value-a.value)[0]
    if(scored.every(x=>x.eff>=90))return {tone:"hot",title:tr("建议等待重置","Wait for reset"),text:tr("可用来源均已接近上限，暂时没有更宽裕的选择。","All active sources are near limit.")}
    const dual = dualPoolMap.get(first.key)
    if (dual && dual.primaryPool.peak >= 65 && dual.auxPool.peak <= 25 && first.key === last.key) {
      const paceTag = scored[0].hasAhead ? tr("（偏快）"," (fast)") : ""
      return {
        tone: "warn",
        targetKey: first.key,
        title: tr("切换 ","Switch ") + first.name + " · " + dual.auxPool.name,
        text: remaining
          ? tr(
              first.name + " 的 " + dual.primaryPool.name + " 主池仅剩 " + pct(100 - dual.primaryPool.peak) + paceTag + "，但 " + dual.auxPool.name + " 附带池还剩 " + pct(100 - dual.auxPool.peak) + "，可直接切换。",
              first.name + "'s " + dual.primaryPool.name + " primary pool has " + pct(100 - dual.primaryPool.peak) + paceTag + " left, while " + dual.auxPool.name + " extra pool has " + pct(100 - dual.auxPool.peak) + " left."
            )
          : tr(
              first.name + " 的 " + dual.primaryPool.name + " 主池已用 " + pct(dual.primaryPool.peak) + paceTag + "，但 " + dual.auxPool.name + " 附带池仅用 " + pct(dual.auxPool.peak) + "，可直接切换。",
              first.name + "'s " + dual.primaryPool.name + " primary pool is at " + pct(dual.primaryPool.peak) + paceTag + " used, while " + dual.auxPool.name + " extra pool is only " + pct(dual.auxPool.peak) + " used."
            ),
      }
    }
    const firstPctItems=dual ? dual.primaryPool.items : jadePrimaryItems(first).filter(it=>!jadeIsBalanceItem(it))
    const w=firstPctItems.find(x=>x.value===scored[0].eff)||peak(first)
    const winLabel = w ? ((dual ? dual.primaryPool.name + " " : "") + trPeriod(w.label)) : ""
    const detail=w
      ? (remaining
          ? tr("（"+winLabel+"剩 "+pct(100-w.value)+"）"," ("+winLabel+" "+pct(100-w.value)+" left)")
          : tr("（"+winLabel+"已用 "+pct(w.value)+"）"," ("+winLabel+" "+pct(w.value)+" used)"))
      : ""
    const paceTag=scored[0].hasAhead?tr("（当前增速偏快）"," (fast pace)"):""
    const hintTail = dual && dual.primaryPool.peak >= 65 && dual.auxPool.peak <= 25 ? "" : dualPoolHint
    const text=tr("优先考虑 "+first.name+detail+paceTag+"。","Best headroom: "+first.name+detail+paceTag+".")+hintTail
    if(last.value>=70){
      const prefix = remaining
        ? tr(last.name+" 仅剩 "+pct(100-last.value)+"。",last.name+" only "+pct(100-last.value)+" left. ")
        : tr(last.name+" 峰值已用 "+pct(last.value)+"。",last.name+" peak "+pct(last.value)+" used. ")
      return {tone:"warn",targetKey:first.key,title:tr("优先使用 ","Prefer ")+first.name,text:prefix+text}
    }
    return {tone:"",targetKey:first.key,title:tr("优先使用 ","Prefer ")+first.name,text}
  }
  function advice(){
    const a=adviceData()
    const canJump = !!(a.targetKey && typeof ctx.selectTargetKey === "function")
    const box = node(body, canJump ? "button" : "div", "advice" + (a.tone ? " " + a.tone : "") + (canJump ? " interactive" : ""))
    if (canJump) {
      box.type = "button"
      box.title = tr("点击返回明细并定位", "Click to jump to details")
      box.onclick = () => ctx.selectTargetKey(a.targetKey)
    }
    const ic=node(box,"span","advice-icon")
    svgPaths(ic,"",["M12 3v2","M5.6 5.6 7 7","M18.4 5.6 17 7","M9 14a4 4 0 1 1 6 0c-.7.8-1 1.4-1 2H10c0-.6-.3-1.2-1-2Z","M10 19h4"],13,1.7)
    const content=node(box,"div","advice-body")
    node(content,"div","advice-title",a.title)
    node(content,"div","advice-text note",a.text)
  }
  return { computePace, adviceData, advice }
}

function jadeCreateTrendsModule(ctx) {
  const {
    tr,
    node, svgEl, svgPaths, jadeIcon,
    body, agUid,
    visibleRows, isPoolRow, pct, lineColor, bjDate, flip, details, readSamples,
  } = ctx
  const rowDisp = r => (r && r.key === "balances") ? tr("余额", "Balances") : String((r && r.name) || "")
  function fmtUsd(v) {
    const n = Number(v || 0)
    if (!Number.isFinite(n) || n <= 0) return "$0.00"
    if (n < 0.01) return "<$0.01"
    if (n >= 100) return "$" + n.toFixed(0)
    return "$" + n.toFixed(2)
  }
  function fmtTok(v) {
    const n = Number(v || 0)
    if (!Number.isFinite(n) || n <= 0) return "0"
    if (n >= 1e9) return (n / 1e9).toFixed(2) + "B"
    if (n >= 1e6) return (n / 1e6).toFixed(1) + "M"
    if (n >= 1e3) return (n / 1e3).toFixed(1) + "K"
    return String(Math.round(n))
  }
  function bucketTokens(b) {
    return (Number(b.uncachedInput) || 0) + (Number(b.cacheRead) || 0) + (Number(b.cacheWrite) || 0) + (Number(b.output) || 0) + (Number(b.reasoning) || 0)
  }
  function renderActivityFallback(rangeKey) {
    const usageData = ctx.getUsageData()
    const entry = usageData && usageData[rangeKey]
    const sum = entry && entry.status === "ready" ? entry.summary : null
    const buckets = (sum && Array.isArray(sum.buckets)) ? sum.buckets : []
    if (!buckets.length) return false
    const bySlot = new Map()
    for (const b of buckets) {
      const k = rangeKey === "24h" ? (b.hourStart || b.day) : b.day
      if (!k) continue
      const prev = bySlot.get(k) || { tok: 0, cost: 0 }
      prev.tok += bucketTokens(b)
      prev.cost += Number(b.costUsd) || 0
      bySlot.set(k, prev)
    }
    const pts = [...bySlot.entries()].sort(([a], [b]) => a.localeCompare(b))
    if (!pts.length) return false
    const div = node(body, "div", "series")
    const head = node(div, "div", "series-head")
    const strong = node(head, "strong", "")
    svgPaths(strong, "", ["M4 17l5-5 3 3 7-8", "M16 7h4v4"], 12, 1.8)
    node(strong, "span", "", tr("T3 本地用量活动", "T3 Local Activity"))
    const totalCost = pts.reduce((s, [, v]) => s + v.cost, 0)
    const totalTok = pts.reduce((s, [, v]) => s + v.tok, 0)
    node(head, "small", "", fmtTok(totalTok) + " tok")
    const maxV = Math.max(...pts.map(([, v]) => totalCost > 0 ? v.cost : v.tok), 1)
    const svg = svgEl("svg", {class:"plot", viewBox:"0 0 240 40", preserveAspectRatio:"none", role:"img", "aria-label":tr("T3 本地用量活动趋势","T3 local activity trend")})
    div.append(svg)
    const color = "var(--line-dsh)"
    for (const y of [4, 20, 36]) svg.append(svgEl("path", {d:"M0 "+y+"H240", stroke:"var(--edge-soft)", "stroke-width":1}))
    const defs = svgEl("defs")
    const gid = "jadeAct"+agUid+"_"+ctx.nextId()
    const grad = svgEl("linearGradient", {id:gid, x1:"0", y1:"0", x2:"0", y2:"1"})
    grad.append(svgEl("stop", {offset:"0%", "stop-color":color, "stop-opacity":"0.22"}))
    grad.append(svgEl("stop", {offset:"100%", "stop-color":color, "stop-opacity":"0"}))
    defs.append(grad); svg.append(defs)
    const coords = pts.map(([k, v], i) => {
      const x = pts.length === 1 ? 120 : 4 + (232 * i) / (pts.length - 1)
      const val = totalCost > 0 ? v.cost : v.tok
      const y = 36 - (val / maxV) * 32
      return [x, y, k, v]
    })
    if (coords.length > 1) {
      const line = coords.map(([x, y], i) => (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1)).join(" ")
      const area = line + " L" + coords.at(-1)[0].toFixed(1) + " 36 L" + coords[0][0].toFixed(1) + " 36 Z"
      svg.append(svgEl("path", {d:area, fill:`url(#${gid})`, stroke:"none"}))
      svg.append(svgEl("path", {d:line, stroke:color, "stroke-width":1.65, fill:"none", "stroke-linejoin":"round", "stroke-linecap":"round"}))
    }
    node(div, "div", "note", tr("额度样本不足 2 个，先展示 " + (rangeKey === "24h" ? "24 小时" : "7 天") + " T3 本地活动" + (totalCost > 0 ? "（" + fmtUsd(totalCost) + "）" : ""), "Fewer than 2 quota samples; showing " + rangeKey + " T3 local activity" + (totalCost > 0 ? " (" + fmtUsd(totalCost) + ")" : "")))
    return true
  }
  function fmtSimpleNum(v){
    const n=Number(v)
    if(!Number.isFinite(n))return "0"
    if(Math.abs(n-Math.round(n))<0.05)return String(Math.round(n))
    return n.toFixed(1)
  }
  function fmtCommaNum(v){
    const s=fmtSimpleNum(v)
    const [ip,fp]=s.split(".")
    const c=ip.replace(/\B(?=(\d{3})+(?!\d))/g,",")
    return fp?c+"."+fp:c
  }
  function fmtWithUnit(v, unit){
    const s = fmtCommaNum(v)
    if (unit === "$" || unit === "¥") return unit + s
    return s
  }
  function matchRelaySlug(r){
    const extraData = ctx.getExtraData()
    const stats=extraData?.history?.relayStats
    if(!stats||typeof stats!=="object")return null
    const keys=Object.keys(stats)
    if(!keys.length)return null
    const norm=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]/g,"").replace(/local$/,"")
    const candidates=[r.key,r.plan,r.name].map(x=>String(x||"").replace(/^dsh:/i,"").replace(/^workbuddy:/i,""))
    for(const k of keys){
      const nk=norm(k)
      if(!nk)continue
      if(candidates.some(c=>{const nc=norm(c);return nc&&(nc===nk||nc.includes(nk)||nk.includes(nc))}))return k
    }
    return null
  }
  function mergedHistorySamples(startMs){
    const byBucket=new Map()
    const local=readSamples().filter(p=>p[0]>=startMs)
    for(const [t,vals] of local){
      const b=Math.floor(t/300000)
      byBucket.set(b,{t,vals,src:"local"})
    }
    const extraData = ctx.getExtraData()
    const bg=Array.isArray(extraData?.history?.samples)?extraData.history.samples:[]
    let bgCount=0
    for(const entry of bg){
      if(!Array.isArray(entry)||!Number.isFinite(entry[0])||!Array.isArray(entry[1]))continue
      if(entry[0]<startMs)continue
      bgCount++
      const b=Math.floor(entry[0]/300000)
      byBucket.set(b,{t:entry[0],vals:entry[1],src:"bg"})
    }
    const sorted=[...byBucket.values()].sort((a,b)=>a.t-b.t).map(x=>[x.t,x.vals])
    return {samples:sorted,hasBg:bgCount>0}
  }
  function attachPlotScrub(svg, readBadge, defaultText, pts, color, endDot) {
    if (!svg || !readBadge || !pts.length) return
    svg.setAttribute("tabindex", "0")
    svg.setAttribute("aria-roledescription", tr("趋势图，按左右方向键查看采样点", "Chart, use Left/Right arrows to inspect points"))
    readBadge.setAttribute("aria-live", "polite")
    const sLine = svgEl("line", { class:"scrub-line", x1:0, y1:4, x2:0, y2:36, stroke:color, "stroke-width":1, "stroke-opacity":"0.55", "stroke-dasharray":"2 2", visibility:"hidden" })
    const sHLine = svgEl("line", { class:"scrub-hline", x1:0, y1:0, x2:240, y2:0, stroke:"var(--sub)", "stroke-width":"0.75", "stroke-opacity":"0.32", "stroke-dasharray":"2 2", visibility:"hidden" })
    const sDot = svgEl("circle", { class:"scrub-dot", cx:0, cy:0, r:2.8, fill:color, stroke:"var(--pop-bg)", "stroke-width":"1.4", visibility:"hidden" })
    svg.append(sLine, sHLine, sDot)
    let activeIdx = -1
    const showIdx = (idx) => {
      activeIdx = Math.max(0, Math.min(pts.length - 1, idx))
      const best = pts[activeIdx]
      if (endDot) endDot.setAttribute("visibility", "hidden")
      sLine.setAttribute("x1", best.x.toFixed(1))
      sLine.setAttribute("x2", best.x.toFixed(1))
      sLine.setAttribute("visibility", "visible")
      sHLine.setAttribute("y1", best.y.toFixed(1))
      sHLine.setAttribute("y2", best.y.toFixed(1))
      sHLine.setAttribute("visibility", "visible")
      sDot.setAttribute("cx", best.x.toFixed(1))
      sDot.setAttribute("cy", best.y.toFixed(1))
      sDot.setAttribute("visibility", "visible")
      readBadge.textContent = best.label
      readBadge.classList.add("scrubbing")
    }
    const clearScrub = () => {
      activeIdx = -1
      if (endDot) endDot.setAttribute("visibility", "visible")
      sLine.setAttribute("visibility", "hidden")
      sHLine.setAttribute("visibility", "hidden")
      sDot.setAttribute("visibility", "hidden")
      readBadge.textContent = defaultText
      readBadge.classList.remove("scrubbing")
    }
    svg.addEventListener("pointermove", (ev) => {
      const rect = svg.getBoundingClientRect()
      if (!rect.width) return
      const vx = ((ev.clientX - rect.left) / rect.width) * 240
      let bestIdx = 0, bestDist = Math.abs(pts[0].x - vx)
      for (let i = 1; i < pts.length; i++) {
        const d = Math.abs(pts[i].x - vx)
        if (d < bestDist) { bestIdx = i; bestDist = d }
      }
      showIdx(bestIdx)
    })
    svg.addEventListener("pointerleave", clearScrub)
    svg.addEventListener("blur", clearScrub)
    svg.addEventListener("keydown", (ev) => {
      if (ev.key === "ArrowLeft") {
        ev.preventDefault()
        showIdx(activeIdx < 0 ? pts.length - 1 : activeIdx - 1)
      } else if (ev.key === "ArrowRight") {
        ev.preventDefault()
        showIdx(activeIdx < 0 ? 0 : activeIdx + 1)
      } else if (ev.key === "Home") {
        ev.preventDefault()
        showIdx(0)
      } else if (ev.key === "End") {
        ev.preventDefault()
        showIdx(pts.length - 1)
      } else if (ev.key === "Escape" && activeIdx >= 0) {
        ev.preventDefault()
        ev.stopPropagation()
        clearScrub()
      }
    })
  }
  function trends(){
    const hours = ctx.getHours()
    const remaining = ctx.getRemaining()
    const extraData = ctx.getExtraData()
    const rows = ctx.getRows()
    const vRows=visibleRows()
    const head=node(body,"div","trend-head")
    const controls=node(head,"div","seg ranges")
    controls.setAttribute("role","group")
    controls.setAttribute("aria-label",tr("趋势时间范围","Trend window"))
    for(const [n,label] of [[24,tr("24 小时","24h")],[168,tr("7 天","7d")]]){
      const btn=node(controls,"button","",label)
      btn.type="button"
      btn.setAttribute("aria-pressed",String(hours===n))
      btn.onclick=()=>{ctx.setHours(n);details()}
    }
    const start=Date.now()-hours*3600000
    const merged=mergedHistorySamples(start)
    const samples=merged.samples
    const modeTag = remaining ? tr("剩余","Left") : tr("已用","Used")
    const captionNode=node(head,"button","trend-caption",modeTag)
    captionNode.type="button"
    captionNode.title=tr("点击切换剩余 / 已用","Click to toggle left / used")
    captionNode.onclick=()=>flip()
    const hasChart=vRows.some(r=>{
      let c=0
      const keys=(r.key==="dsh"||r.key==="dsh-go"||r.key==="dsh:opencode")?["dsh","dsh:opencode","dsh-go"]:[r.key]
      for(const [,vals] of samples){if(vals.some(x=>keys.includes(x?.[0])&&Number.isFinite(x[1])))c++}
      return c>=2
    })
    const normSlug = s => String(s || "").toLowerCase().replace(/^dsh:/, "").replace(/[^a-z0-9\u4e00-\u9fff]/g, "").replace(/local$/, "")
    const relayBals=extraData?.history?.relayBalances||{}
    const relayMeta=extraData?.history?.relayMeta||{}
    const visibleChSlugs = new Set()
    const chBySlug = new Map()
    const ownerBySlug = new Map()
    for (const r of vRows) {
      for (const ch of (r.channels || [])) {
        chBySlug.set(normSlug(ch.id), ch)
        chBySlug.set(normSlug(ch.name), ch)
        ownerBySlug.set(normSlug(ch.id), r)
        ownerBySlug.set(normSlug(ch.name), r)
        visibleChSlugs.add(normSlug(ch.id))
        visibleChSlugs.add(normSlug(ch.name))
      }
      if (isPoolRow(r)) {
        ownerBySlug.set(normSlug(r.key), r)
        ownerBySlug.set(normSlug(r.name), r)
      }
    }
    const allKnownChSlugs = new Set()
    for (const r of rows) {
      for (const ch of (r.channels || [])) {
        allKnownChSlugs.add(normSlug(ch.id))
        allKnownChSlugs.add(normSlug(ch.name))
      }
    }
    const relayEntries = Object.entries(relayBals).filter(([slug, arr]) => {
      if (!Array.isArray(arr) || arr.filter(p=>Array.isArray(p)&&p[0]>=start&&Number.isFinite(p[1])).length < 2) return false
      const nsSlug = normSlug(slug)
      if (allKnownChSlugs.has(nsSlug)) return visibleChSlugs.has(nsSlug)
      return true
    })
    if(!hasChart && !relayEntries.length && renderActivityFallback(hours===24?"24h":"7d")){
      captionNode.textContent=tr("本地活动","Activity")
      captionNode.disabled=true
      captionNode.onclick=null
      return
    }
    for(const r of vRows){
      if(isPoolRow(r) || r.key === "balances" || (Array.isArray(r.items) && r.items.length > 0 && r.items.every(jadeIsBalanceItem)))continue
      const keys=(r.key==="dsh"||r.key==="dsh-go"||r.key==="dsh:opencode")?["dsh","dsh:opencode","dsh-go"]:[r.key]
      const points=[]
      for(const [t,vals] of samples){
        const point=vals.find(x=>keys.includes(x?.[0]))
        if(point&&Number.isFinite(point[1]))points.push([t,point[1]])
      }
      const div=node(body,"div","series")
      const title=node(div,"div","series-head")
      const name=node(title,"strong","")
      jadeIcon(name,r.key,rowDisp(r),r.driver,13)
      const trendTitle = r.key === "dsh" ? "DSH · OpenCode Go" : rowDisp(r)
      node(name,"span","",trendTitle)
      const readBadge = node(title,"small","","")
      if(points.length<2){
        node(div,"div","note",points.length?tr("等待更多采样","Waiting for samples"):tr("暂无采样","No samples yet"))
        continue
      }
      const plotWrap=node(div,"div","plot-wrap")
      const axes=node(plotWrap,"div","plot-axes")
      node(axes,"span","plot-axis top","100%")
      node(axes,"span","plot-axis bot","0%")
      const svg=svgEl("svg",{class:"plot",viewBox:"0 0 240 40",preserveAspectRatio:"none",role:"img","aria-label":rowDisp(r)+" "+modeTag+" "+tr("趋势","trend")})
      plotWrap.append(svg)
      const color=lineColor(r)
      for(const y of [4,20,36]){
        const attrs = {d:"M0 "+y+"H240",stroke:"var(--edge-soft)","stroke-width":1}
        if(y===20) attrs["stroke-dasharray"]="2 3"
        else if(y===4) attrs["stroke-dasharray"]="1 3"
        svg.append(svgEl("path",attrs))
      }
      const defs=svgEl("defs")
      const gid="jadeT"+agUid+"_"+ctx.nextId()
      const grad=svgEl("linearGradient",{id:gid,x1:"0",y1:"0",x2:"0",y2:"1"})
      grad.append(svgEl("stop",{offset:"0%","stop-color":color,"stop-opacity":"0.18"}))
      grad.append(svgEl("stop",{offset:"100%","stop-color":color,"stop-opacity":"0"}))
      defs.append(grad); svg.append(defs)
      let prev,run=[],runs=[],dots=[],resetTicks=[]
      for(const [t,p] of points){
        const pv = remaining ? Math.max(0, 100 - p) : p
        const x=2+236*(t-start)/(hours*3600000),y=36-pv*.32
        const timeGap = prev && t - prev.t >= 21600000
        const resetDrop = prev && p < prev.p - 15
        if(prev && !timeGap && !resetDrop && run.length)run.push([x,y])
        else{
          if(resetDrop && prev)resetTicks.push((prev.x + x) / 2)
          if(run.length>1)runs.push(run)
          run=[[x,y]]
        }
        dots.push([x,y,t,pv,Boolean(resetDrop)])
        prev={t,p,x}
      }
      if(run.length>1)runs.push(run)
      for(const rx of resetTicks){
        svg.append(svgEl("line",{class:"reset-tick",x1:rx.toFixed(1),y1:4,x2:rx.toFixed(1),y2:36,stroke:"var(--sub)","stroke-opacity":"0.32","stroke-width":1,"stroke-dasharray":"2 2"}))
      }
      for(const seg of runs){
        const line=seg.map((q,i)=>(i?"L":"M")+q[0].toFixed(1)+" "+q[1].toFixed(1)).join(" ")
        const area=line+" L"+seg.at(-1)[0].toFixed(1)+" 36 L"+seg[0][0].toFixed(1)+" 36 Z"
        svg.append(svgEl("path",{d:area,fill:`url(#${gid})`,stroke:"none"}))
        svg.append(svgEl("path",{d:line,stroke:color,"stroke-width":1.65,fill:"none","stroke-linejoin":"round","stroke-linecap":"round"}))
      }
      const scrubPts = []
      for(const [x,y,t,pv,wasReset] of dots){
        const shortTag = remaining ? tr("剩 ","Left ") : tr("用 ","Used ")
        scrubPts.push({x,y,label:bjDate(t)+" · "+shortTag+pct(pv)+(wasReset?tr(" · 重置"," · Reset"):"")})
      }
      const dispVals = points.map(x => remaining ? Math.max(0, 100 - x[1]) : x[1])
      const latest=dispVals.at(-1)
      const latestText = pct(latest)
      const extremeLabel = remaining ? tr("最低 ","Min ") + pct(Math.min(...dispVals)) : tr("峰值 ","Peak ") + pct(Math.max(...dispVals))
      const lastPt = dots.at(-1)
      const endDot = lastPt ? svgEl("circle", { class:"end-dot", cx:lastPt[0].toFixed(1), cy:lastPt[1].toFixed(1), r:2.3, fill:color, stroke:"var(--pop-bg)", "stroke-width":"1.2" }) : null
      if (endDot) svg.append(endDot)
      readBadge.textContent = latestText
      attachPlotScrub(svg, readBadge, latestText, scrubPts, color, endDot)
      node(div,"div","note",extremeLabel)
    }
    for(const [slug,arr] of relayEntries){
      const pts=arr.filter(p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&p[0]>=start).sort((a,b)=>a[0]-b[0])
      if(pts.length<2)continue
      const ns = normSlug(slug)
      const matchedCh = chBySlug.get(ns)
      const ownerRow = ownerBySlug.get(ns)
      const unit = String(relayMeta[slug]?.unit || "")
      const pretty = matchedCh ? matchedCh.name : slug.replace(/-local$/i,"").replace(/(^|-)([a-z])/g,(_,sep,ch)=> (sep?" ":"")+ch.toUpperCase()).replace(/^Workbuddy$/i,"WorkBuddy")
      const ownerPrefix = ownerRow && ownerRow.key !== "balances" && ownerRow.name !== pretty ? ownerRow.name + " · " : (!ownerRow && /workbuddy/i.test(slug) ? "DSH · " : "")
      const div=node(body,"div","series")
      const title=node(div,"div","series-head")
      const name=node(title,"strong","")
      const chBrand = matchedCh ? (matchedCh.brand || jadeBrandKind(pretty, pretty, pretty)) : (/workbuddy/i.test(slug) ? "workbuddy" : jadeBrandKind(pretty, pretty, pretty))
      jadeIcon(name, chBrand, pretty, chBrand, 13)
      node(name,"span","",ownerPrefix+pretty)
      const relayBadge = node(title,"small","","")
      const vals=pts.map(p=>p[1])
      const minV=Math.min(...vals), maxV=Math.max(...vals)
      const pad=Math.max(1,(maxV-minV)*0.15)
      const lo=Math.max(0,minV-pad), hi=maxV+pad
      const span=Math.max(1,hi-lo)
      const plotWrap=node(div,"div","plot-wrap")
      const axes=node(plotWrap,"div","plot-axes")
      node(axes,"span","plot-axis top",fmtWithUnit(hi, unit))
      node(axes,"span","plot-axis bot",fmtWithUnit(lo, unit))
      const svg=svgEl("svg",{class:"plot",viewBox:"0 0 240 40",preserveAspectRatio:"none",role:"img","aria-label":pretty+tr(" 余额走势"," balance trend")})
      plotWrap.append(svg)
      const color = ownerRow && ownerRow.key !== "balances" ? lineColor(ownerRow) : (matchedCh ? "var(--line-balances)" : "var(--line-dsh)")
      for(const y of [4,20,36]){
        const attrs = {d:"M0 "+y+"H240",stroke:"var(--edge-soft)","stroke-width":1}
        if(y===20) attrs["stroke-dasharray"]="2 3"
        else if(y===4) attrs["stroke-dasharray"]="1 3"
        svg.append(svgEl("path",attrs))
      }
      const defs=svgEl("defs")
      const gid="jadeR"+agUid+"_"+ctx.nextId()
      const grad=svgEl("linearGradient",{id:gid,x1:"0",y1:"0",x2:"0",y2:"1"})
      grad.append(svgEl("stop",{offset:"0%","stop-color":color,"stop-opacity":"0.20"}))
      grad.append(svgEl("stop",{offset:"100%","stop-color":color,"stop-opacity":"0"}))
      defs.append(grad);svg.append(defs)
      const coords=pts.map(([t,v])=>{
        const x=pts.length===1?120:2+(236*(t-start))/(hours*3600000)
        const y=36-((v-lo)/span)*30
        return [x,y,t,v]
      })
      const line=coords.map(([x,y],i)=>(i?"L":"M")+x.toFixed(1)+" "+y.toFixed(1)).join(" ")
      const area=line+" L"+coords.at(-1)[0].toFixed(1)+" 36 L"+coords[0][0].toFixed(1)+" 36 Z"
      svg.append(svgEl("path",{d:area,fill:`url(#${gid})`,stroke:"none"}))
      svg.append(svgEl("path",{d:line,stroke:color,"stroke-width":1.65,fill:"none","stroke-linejoin":"round","stroke-linecap":"round"}))
      const relayScrubPts = []
      for(const [x,y,t,v] of coords){
        relayScrubPts.push({x,y,label:bjDate(t)+" · "+fmtWithUnit(v, unit)})
      }
      const lastRC = coords.at(-1)
      const rEndDot = lastRC ? svgEl("circle", { class:"end-dot", cx:lastRC[0].toFixed(1), cy:lastRC[1].toFixed(1), r:2.3, fill:color, stroke:"var(--pop-bg)", "stroke-width":"1.2" }) : null
      if (rEndDot) svg.append(rEndDot)
      const latestRelayText = fmtWithUnit(pts.at(-1)[1], unit)
      relayBadge.textContent = latestRelayText
      attachPlotScrub(svg, relayBadge, latestRelayText, relayScrubPts, color, rEndDot)
      node(div,"div","note",fmtWithUnit(pts[0][1], unit)+" → "+fmtWithUnit(pts.at(-1)[1], unit))
    }
    const budgets = Array.isArray(extraData?.history?.budgets) ? extraData.history.budgets : []
    if (budgets.length) {
      const box = node(body, "div", "series budget-digest")
      const bh = node(box, "div", "series-head")
      node(bh, "strong", "", tr("预算账本", "Budget Ledgers"))
      node(bh, "small", "", tr(budgets.length + " 项", budgets.length + " total"))
      for (const b of budgets) {
        const cyc = b.budgetCycle === "monthly"
          ? tr("每月 " + (b.budgetResetDay || 1) + " 日", "Monthly day " + (b.budgetResetDay || 1))
          : tr("累计", "Cumulative")
        const cap = Number(b.budgetTotal) > 0 ? (String(b.unit || "$") + fmtSimpleNum(b.budgetTotal)) : tr("纯花费", "Spend-only")
        node(box, "div", "note", String(b.label || b.id) + " · " + cyc + " · " + cap)
      }
    }
  }
  return { fmtSimpleNum, fmtCommaNum, matchRelaySlug, trends }
}

function jadeCreatePopover(ctx) {
  const {
    doc, win, host, bar, menuBtn, morePop, hasPopoverApi,
    node, svgPaths, jadeIcon,
    i18n, state,
    latestStamp, isRefreshing, runRefresh, usage, setOpen, syncHead, flip, renderBar, details,
  } = ctx
  const { tr, trPlan, stripOfficial, rowLabel, bjTime } = i18n
  const { st, savePref, chFilterKey, isRowHidden, isChHidden } = state

  const isMenuOpen = () => {
    try { return morePop.matches(":popover-open") } catch { return morePop.classList.contains(":popover-open") }
  }
  const closeMenu = () => {
    try {
      if (hasPopoverApi && isMenuOpen()) morePop.hidePopover()
      else morePop.classList.remove(":popover-open")
    } catch {}
  }

  function restoreAllVisible() {
    st.hidden = []
    st.hiddenChannels = []
    st.showAux = true
    savePref("hidden", JSON.stringify(st.hidden))
    savePref("hiddenChannels", JSON.stringify(st.hiddenChannels))
    savePref("showAux", "1", { showAux: true })
    renderBar()
    if (st.open) details()
    if (isMenuOpen()) { renderMenu(); positionMenu() }
  }

  function positionMenu() {
    const vw = win.innerWidth || 640
    const vh = win.innerHeight || 600
    const pw = Math.min(224, vw - 16)
    const ph = Math.min(morePop.scrollHeight || 260, Math.round(vh * 0.78), 420)
    const cardEl = (host.closest && host.closest('[data-thread-details-card], .card, aside')) || bar
    const cardRect = cardEl.getBoundingClientRect()
    const btnRect = menuBtn.getBoundingClientRect()
    let left, top
    if (cardRect.left >= pw + 14) {
      left = Math.round(cardRect.left - pw - 8)
      top = Math.round(Math.max(8, Math.min(vh - ph - 8, btnRect.top - 4)))
      morePop.dataset.side = "left"
    } else if (vw - cardRect.right >= pw + 14) {
      left = Math.round(cardRect.right + 8)
      top = Math.round(Math.max(8, Math.min(vh - ph - 8, btnRect.top - 4)))
      morePop.dataset.side = "right"
    } else {
      left = Math.round(Math.max(8, Math.min(vw - pw - 8, cardRect.right - pw)))
      const spaceAbove = cardRect.top - 12
      const spaceBelow = vh - btnRect.bottom - 10
      if (spaceAbove >= Math.min(ph, 180)) {
        top = Math.round(Math.max(8, cardRect.top - ph - 6))
        morePop.dataset.side = "above"
      } else if (spaceBelow >= Math.min(ph, 180)) {
        top = Math.round(btnRect.bottom + 4)
        morePop.dataset.side = "below"
      } else {
        top = Math.round(Math.max(8, btnRect.top - ph - 4))
        morePop.dataset.side = "above"
      }
    }
    morePop.style.left = left + "px"
    morePop.style.top = top + "px"
  }

  function addPrefStrip(prefsBox, prefKey, labelText, options, currentVal, onPick) {
    const row = node(prefsBox, "div", "pop-pref-row")
    row.dataset.pref = prefKey
    node(row, "span", "pop-pref-lbl", labelText)
    const seg = node(row, "div", "seg")
    seg.setAttribute("role", "group")
    seg.setAttribute("aria-label", labelText)
    for (const [val, txt] of options) {
      const b = node(seg, "button", "", txt)
      b.type = "button"
      b.dataset.value = val
      b.setAttribute("aria-pressed", String(currentVal === val))
      b.onclick = () => {
        if (currentVal === val) return
        onPick(val)
        renderMenu()
        positionMenu()
      }
    }
  }

  function renderMenu() {
    morePop.replaceChildren()
    const lastTs = latestStamp()

    // Compact 3-row quick preference strip (Left/Used, Bars/Rings, Auto/ZH/EN)
    const prefsBox = node(morePop, "div", "pop-prefs")
    addPrefStrip(
      prefsBox, "mode", tr("读数", "Display"),
      [["rem", tr("剩余", "Left")], ["used", tr("已用", "Used")]],
      st.remaining ? "rem" : "used",
      val => {
        if ((val === "rem") !== st.remaining) flip()
      }
    )
    addPrefStrip(
      prefsBox, "summary", tr("摘要", "Summary"),
      [["bar", tr("横条", "Bars")], ["ring", tr("圆环", "Rings")]],
      st.summaryStyle,
      val => {
        st.summaryStyle = val === "ring" ? "ring" : "bar"
        savePref("summaryStyle", st.summaryStyle, { summaryStyle: st.summaryStyle })
        renderBar()
      }
    )
    addPrefStrip(
      prefsBox, "lang", tr("语言", "Language"),
      [["auto", tr("自动", "Auto")], ["zh", tr("中", "ZH")], ["en", "EN"]],
      st.langPref,
      val => {
        st.langPref = val
        savePref("lang", val, { langPref: val })
        syncHead()
        renderBar()
        if (st.open) details()
      }
    )

    const sep0 = doc.createElement("hr")
    sep0.className = "pop-sep"
    sep0.setAttribute("aria-hidden", "true")
    morePop.append(sep0)

    function addAction(actName, iconPaths, labelText, endText, onClick, optsAct = {}) {
      const btn = node(morePop, "button", "pop-item")
      btn.type = "button"
      btn.dataset.act = actName
      if (optsAct.disabled) btn.disabled = true
      if (iconPaths) svgPaths(btn, "", iconPaths, 12.5, 1.8)
      node(btn, "span", "", labelText)
      if (endText) node(btn, "span", "pop-item-end", endText)
      btn.onclick = () => onClick(btn)
      return btn
    }

    addAction(
      "trends",
      ["M3 17l5-5 4 4 7-8", "M16 8h3v3"],
      st.extra === "分析" ? tr("返回明细", "Back to details") : tr("趋势分析", "Trends & advice"),
      "",
      () => {
        st.extra = st.extra === "分析" ? "" : "分析"
        closeMenu()
        if (!st.open) setOpen(true)
        else { syncHead(); details() }
      }
    )
    addAction(
      "refresh",
      ["M21 12a9 9 0 1 1-2.64-6.36", "M21 3v6h-6"],
      isRefreshing() ? tr("正在刷新…", "Refreshing…") : tr("立即刷新", "Refresh"),
      "",
      () => { closeMenu(); runRefresh() },
      { disabled: isRefreshing() }
    )
    addAction(
      "usage",
      ["M5 20V14", "M10 20V8", "M15 20V11", "M20 20V5"],
      tr("打开用量页", "Usage page"),
      "↗",
      () => { closeMenu(); usage() }
    )

    const appendMenuFoot = () => {
      const srvVer = String(st.extraData?.history?.serverVersion || "").trim()
      const webVer = String(st.extraData?.panelVersion || "").trim()
      const hasVerMismatch = Boolean(srvVer && webVer && srvVer !== webVer)
      if (!Number.isFinite(lastTs) && !hasVerMismatch) return
      const foot = node(morePop, "div", "pop-foot")
      node(foot, "span", "", Number.isFinite(lastTs) ? tr("更新于 " + bjTime(lastTs), "Updated " + bjTime(lastTs)) : "")
      if (hasVerMismatch) {
        const hint = node(foot, "span", "pop-ver-hint", tr("新版可用 · 重载生效", "Update ready · Reload"))
        hint.title = tr(
          "后台已更新至 v" + srvVer + "，当前前端为 v" + webVer + "；在扩展页重载即可生效",
          "Server is v" + srvVer + ", web UI is v" + webVer + "; reload extension to apply"
        )
      }
    }
    if (!st.rows.length) { appendMenuFoot(); return }

    const sep = doc.createElement("hr")
    sep.className = "pop-sep"
    sep.setAttribute("aria-hidden", "true")
    morePop.append(sep)
    const pHead = node(morePop, "div", "pop-head")
    node(pHead, "span", "", tr("显示项目", "Visible items"))
    const anyHidden = st.hidden.length > 0 || st.hiddenChannels.some(k => !k.endsWith("::gemini")) || !st.showAux
    if (anyHidden) {
      const rst = node(pHead, "button", "pop-reset", tr("全选", "All"))
      rst.type = "button"
      rst.onclick = () => restoreAllVisible()
    }
    const nameCounts = new Map()
    for (const r of st.rows) nameCounts.set(r.name, (nameCounts.get(r.name) || 0) + 1)
    for (const r of st.rows) {
      const cleanPl = stripOfficial(trPlan(r.plan))
      const baseDisp = rowLabel(r)
      const toggleLabel = (nameCounts.get(r.name) || 0) > 1 && cleanPl ? baseDisp + " " + cleanPl : baseDisp
      const rowChecked = !isRowHidden(r)
      const lbl = node(morePop, "label", "pop-chk")
      const inp = node(lbl, "input", "")
      inp.type = "checkbox"
      inp.checked = rowChecked
      inp.setAttribute("aria-label", toggleLabel)
      jadeIcon(lbl, r.key, r.name, r.driver, 12)
      node(lbl, "span", "pop-chk-lbl", toggleLabel)
      inp.onchange = () => {
        st.hidden = inp.checked
          ? st.hidden.filter(x => x !== toggleLabel && x !== r.name && x !== r.key)
          : [...new Set([...st.hidden, toggleLabel])]
        savePref("hidden", JSON.stringify(st.hidden), {})
        renderBar()
        if (st.open) details()
        renderMenu()
        positionMenu()
      }
      if (Array.isArray(r.channels) && r.channels.length) {
        for (const ch of r.channels) {
          if (ch.primary) continue
          const ck = chFilterKey(r, ch)
          const subLbl = node(morePop, "label", "pop-chk pop-sub")
          const subInp = node(subLbl, "input", "")
          subInp.type = "checkbox"
          subInp.checked = ch.auxiliary ? (rowChecked && st.showAux && !st.hiddenChannels.includes(ck)) : (rowChecked && !isChHidden(r, ch))
          subInp.setAttribute("aria-label", baseDisp + " " + ch.name)
          jadeIcon(subLbl, ch.brand || ch.id, ch.name, ch.brand || ch.id, 11)
          node(subLbl, "span", "pop-chk-lbl", ch.name)
          if (ch.auxiliary) node(subLbl, "span", "pop-chk-tag", tr("附带", "Extra"))
          subInp.onchange = () => {
            const patch = {}
            if (ch.auxiliary) {
              st.hiddenChannels = st.hiddenChannels.filter(x => x !== ck)
              if (subInp.checked) {
                if (isRowHidden(r)) {
                  st.hidden = st.hidden.filter(x => x !== toggleLabel && x !== r.name && x !== r.key)
                  savePref("hidden", JSON.stringify(st.hidden))
                }
                st.showAux = true
                savePref("showAux", "1")
                patch.showAux = true
              } else {
                st.showAux = false
                savePref("showAux", "0")
                patch.showAux = false
              }
            } else if (subInp.checked) {
              st.hiddenChannels = st.hiddenChannels.filter(x => x !== ck)
              if (isRowHidden(r)) {
                st.hidden = st.hidden.filter(x => x !== toggleLabel && x !== r.name && x !== r.key)
                savePref("hidden", JSON.stringify(st.hidden))
              }
            } else {
              st.hiddenChannels = [...new Set([...st.hiddenChannels, ck])]
            }
            savePref("hiddenChannels", JSON.stringify(st.hiddenChannels), patch)
            renderBar()
            if (st.open) details()
            renderMenu()
            positionMenu()
          }
        }
      }
    }
    appendMenuFoot()
  }

  const onReposition = () => { if (isMenuOpen()) positionMenu() }
  win.addEventListener("resize", onReposition)
  win.addEventListener("scroll", onReposition, true)

  const scheduleReposition = () => {
    positionMenu()
    if (typeof win.requestAnimationFrame === "function") {
      win.requestAnimationFrame(() => { if (isMenuOpen()) positionMenu() })
    }
  }
  morePop.addEventListener("toggle", ev => {
    const isNowOpen = ev && ev.newState === "open"
    menuBtn.setAttribute("aria-expanded", String(isNowOpen))
    if (isNowOpen) {
      renderMenu()
      scheduleReposition()
    }
  })

  let onDocPointerDown = null
  if (!hasPopoverApi) {
    menuBtn.addEventListener("click", () => {
      const next = !morePop.classList.contains(":popover-open")
      morePop.classList.toggle(":popover-open", next)
      menuBtn.setAttribute("aria-expanded", String(next))
      if (next) {
        renderMenu()
        scheduleReposition()
      }
    })
    onDocPointerDown = ev => {
      if (!morePop.classList.contains(":popover-open")) return
      const p = ev.composedPath ? ev.composedPath() : []
      if (!p.includes(morePop) && !p.includes(menuBtn)) {
        morePop.classList.remove(":popover-open")
        menuBtn.setAttribute("aria-expanded", "false")
      }
    }
    doc.addEventListener("pointerdown", onDocPointerDown)
  }

  return {
    isMenuOpen,
    closeMenu,
    renderMenu,
    positionMenu,
    restoreAllVisible,
    dispose() {
      win.removeEventListener("resize", onReposition)
      win.removeEventListener("scroll", onReposition, true)
      if (onDocPointerDown) doc.removeEventListener("pointerdown", onDocPointerDown)
    },
  }
}

function jadeCreateBarRenderer(ctx) {
  const {
    node, svgEl, jadeIcon,
    shell, bar, itemsWrap, reduced,
    i18n, state, trendsMod, bal, accessible,
    setOpen, syncOpen, restoreAllVisible,
  } = ctx
  const { tr, trPlan, stripOfficial, rowLabel, pct } = i18n
  const { st, visibleRows } = state
  const {
    isUnlimited, spentAmount, balanceAmount, isPoolRow,
    compactBalanceText, balanceSeverity, toneVar, display, levelClass,
  } = bal
  const previousPercent = new Map()

  function renderBar() {
    const { matchRelaySlug } = trendsMod()
    itemsWrap.replaceChildren()
    shell.classList.toggle("remaining", st.remaining)
    shell.dataset.compact = String(st.compactBar)
    const vRows = visibleRows()
    const visible = vRows.map(r => [st.rows.findIndex(x => x.key === r.key), r])
    if (visible.length) {
      bar.classList.remove("empty")
      const cols = visible.length === 4 ? "2" : String(Math.min(3, visible.length))
      bar.style.setProperty("--cols", cols)
      itemsWrap.style.setProperty("--cols", cols)
      const nameCounts = new Map()
      for (const [, r] of visible) nameCounts.set(r.name, (nameCounts.get(r.name) || 0) + 1)
      const sevRank = { ok: 0, warn: 1, hot: 2, empty: 3 }
      for (const [index, r] of visible) {
        let item = null
        try {
          item = node(itemsWrap, "button", "item")
          item.type = "button"
          item.dataset.index = String(index)
          const singleUnlim = r.items.length === 1 && isUnlimited(r.items[0])
          const singleSpentRaw = r.items.length === 1 ? spentAmount(r.items[0]) : null
          const singleBalRaw = isPoolRow(r) && !singleUnlim && !singleSpentRaw ? balanceAmount(r.items[0]) : null
          const allBalanceChannels = Array.isArray(r.channels) && r.channels.length > 0 && r.items.length > 0 && r.items.every(jadeIsBalanceItem)
          const singleChBalRaw = (allBalanceChannels && r.channels.length === 1 && r.channels[0].items.length === 1 && !isUnlimited(r.channels[0].items[0]))
            ? (balanceAmount(r.channels[0].items[0]) || spentAmount(r.channels[0].items[0]))
            : null
          const isUnlimTile = singleUnlim || (allBalanceChannels && r.channels.length === 1 && r.channels[0].items.length === 1 && isUnlimited(r.channels[0].items[0]))
          const effBalRaw = singleBalRaw || singleSpentRaw || singleChBalRaw
          const poolVal = isUnlimTile
            ? tr("不限额", "Unlim")
            : (effBalRaw ? compactBalanceText(effBalRaw) : (allBalanceChannels ? tr(r.channels.length + " 源", r.channels.length + " src") : null))
          let poolSev = "ok"
          if (!isUnlimTile && !singleSpentRaw && effBalRaw) {
            const rSlug = matchRelaySlug(r)
            const cSlug = allBalanceChannels && r.channels[0] ? matchRelaySlug({ key: r.channels[0].id, plan: r.channels[0].name, name: r.channels[0].name }) : null
            poolSev = balanceSeverity(effBalRaw, rSlug || cSlug, r.value)
          } else if (allBalanceChannels && r.channels.length > 1) {
            for (const ch of r.channels) {
              const cSlug = matchRelaySlug({ key: ch.id, plan: ch.name, name: ch.name })
              for (const it of ch.items || []) {
                const b = balanceAmount(it)
                if (b) {
                  const sv = balanceSeverity(b, cSlug, it.value)
                  if (sevRank[sv] > sevRank[poolSev]) poolSev = sv
                }
              }
            }
          }
          const poolEmpty = poolSev === "empty"
          const top = node(item, "span", "item-top")
          const gauge = node(top, "span", "gauge" + ((!poolVal && r.value >= 90) || poolSev === "hot" || poolEmpty ? " alert" : ""))
          const level = poolVal
            ? (poolSev === "empty" ? 0 : (poolSev === "hot" ? 15 : (poolSev === "warn" ? 35 : 100)))
            : Math.max(0, Math.min(100, display(r.value) || 0))
          const tone = poolVal
            ? (poolSev === "hot" || poolEmpty ? "var(--tone-hot)" : (poolSev === "warn" ? "var(--tone-warn)" : toneVar(1, r.key, r.driver, r.name)))
            : toneVar(r.value, r.key, r.driver, r.name)
          const RING_R = 12
          const RING_C = 2 * Math.PI * RING_R
          const ringSvg = svgEl("svg", { class: "ring-svg", viewBox: "0 0 28 28", "aria-hidden": "true" })
          ringSvg.append(svgEl("circle", { class: "ring-track", cx: 14, cy: 14, r: RING_R }))
          const effLevel = level > 0 ? Math.max(level, 4) : 0
          const arc = svgEl("circle", {
            class: "ring-arc", cx: 14, cy: 14, r: RING_R,
            transform: "rotate(-90 14 14)",
            "stroke-dasharray": RING_C.toFixed(2),
            "stroke-dashoffset": (RING_C * (1 - effLevel / 100)).toFixed(2),
          })
          arc.style.setProperty("--tone", tone)
          ringSvg.append(arc)
          gauge.append(ringSvg)
          jadeIcon(gauge, r.key, r.name, r.driver)
          const cls = poolVal ? (poolSev === "hot" || poolEmpty ? "hot" : (poolSev === "warn" ? "warn" : "")) : levelClass(r.value)
          const text = poolVal || pct(display(r.value))
          const number = node(top, "span", "pct" + (cls ? " " + cls : "") + (text.length > 4 ? " wide" : ""), text)
          const oldValue = previousPercent.get(r.key)
          previousPercent.set(r.key, r.value)
          if (!poolVal && oldValue != null && r.value != null && oldValue !== r.value && !reduced.matches) {
            number.animate([{ opacity: .55, transform: "translateY(2px)" }, { opacity: 1, transform: "translateY(0)" }], { duration: 220, easing: "ease-out" })
          }
          const cleanPl = stripOfficial(trPlan(r.plan))
          const baseDisp = rowLabel(r)
          const tileName = (nameCounts.get(r.name) || 0) > 1 && cleanPl ? cleanPl : baseDisp
          node(item, "span", "name", tileName)
          const mini = node(item, "span", "mini-bar")
          const fill = node(mini, "span", "mini-fill" + (level > 0 ? " nonzero" : ""))
          fill.style.setProperty("--level", String(level))
          fill.style.setProperty("--tone", tone)
          item.title = poolVal ? (baseDisp + (cleanPl ? " · " + cleanPl : "") + (isUnlimTile ? tr(" · 不限额", " · Unlimited") : (singleSpentRaw ? tr(" · 已花 ", " · Spent ") + singleSpentRaw : (allBalanceChannels && r.channels.length > 1 ? " · " + poolVal : tr(" · 余额 ", " · Bal ") + (effBalRaw || poolVal) + (poolEmpty ? tr("（已用尽）", " (Empty)") : ""))))) : accessible(r)
          item.setAttribute("aria-label", item.title)
          item.onclick = () => {
            st.extra = ""
            setOpen(!st.open)
          }
        } catch {
          if (item) { try { item.remove() } catch {} }
        }
      }
    } else {
      bar.classList.add("empty")
      const fb = node(itemsWrap, "button", "empty-btn", st.rows.length ? tr("已隐藏全部来源 · 点此恢复", "All hidden · Restore") : tr("额度暂不可用", "Quota unavailable"))
      fb.type = "button"
      fb.onclick = () => {
        if (st.rows.length) restoreAllVisible()
        else setOpen(!st.open)
      }
    }
    syncOpen()
  }

  return {
    renderBar,
    dispose() {
      previousPercent.clear()
    },
  }
}

function jadeCreateRenderer(ctx) {
  const {
    node, svgEl, svgPaths, jadeIcon,
    shell, bar, itemsWrap, body, reduced,
    i18n, state, adviceMod, trendsMod, openSettings,
    isRefreshing, getSyncedFlashUntil, runRefresh, flip, setOpen, syncHead, syncOpen, restoreAllVisible,
    resetGraceMs,
  } = ctx
  const { isEnNow, tr, trFullLabel, trPlan, trPeriod, fmtBalDisplay, rowLabel, trBalLabel, stripOfficial, pct, bjTime, countdown, compactCountdown, compactReset } = i18n
  const { st, visibleRows, groupStale, stale, peak } = state
  const bal = jadeCreateBalanceHelpers(st)
  const {
    isUnlimited, spentAmount, balanceAmount, balanceBurn, cappedRatio, isPoolRow,
    parseBalanceSpec, balanceSeverity, toneVar, lineColor, display, levelClass,
    isZeroPlaceholder, isNearReset,
  } = bal
  const levels = new Map()
  let jumpClearTimer = null
  let lastDetailsSig = ""
  let auxJustOpenedKey = ""

  function accessible(r) {
    const w = peak(r)
    const note = r.cached ? tr(" · 显示上次成功读数", " · last known") : stale(r) ? tr(" · 需刷新", " · stale") : ""
    const cleanPl = stripOfficial(trPlan(r.plan))
    if (Array.isArray(r.channels) && r.channels.length) {
      const chDesc = r.channels.map(ch => {
        const balItem = ch.items.find(it => jadeIsBalanceItem(it))
        if (balItem && ch.items.length === 1) return ch.name + " " + trBalLabel(balItem.label)
        const top = Math.max(...ch.items.map(it => it.value))
        return ch.name + " " + pct(display(top))
      }).join(" · ")
      return rowLabel(r) + (cleanPl ? " · " + cleanPl : "") + " · " + chDesc + note
    }
    return rowLabel(r) + (cleanPl ? " · " + cleanPl : "") + (w ? " · " + trFullLabel(w) + " · " + tr("已用 ", "Used ") + pct(w.value) + " · " + tr("剩余 ", "Left ") + pct(100 - w.value) + " · " + countdown(w.reset) : tr(" · 暂不可用", " · Unavailable")) + note
  }

  function computeDetailsSig(vRows, refreshingNow, syncedFlashActive) {
    const rowSigs = vRows.map(r => {
      const items = (Array.isArray(r.items) ? r.items : []).map(w => [
        w?.wid || "", w?.label || "", Number.isFinite(w?.value) ? w.value : "NaN",
        Number.isFinite(w?.reset) ? Math.round(w.reset) : "",
        Array.isArray(w?.accounts) ? w.accounts.length : 0,
      ])
      const chs = (Array.isArray(r.channels) ? r.channels : []).map(ch => [
        ch?.id || "", ch?.name || "", ch?.auxiliary ? 1 : 0,
        (Array.isArray(ch?.items) ? ch.items : []).map(w => [
          w?.wid || "", w?.label || "", Number.isFinite(w?.value) ? w.value : "NaN",
          Number.isFinite(w?.reset) ? Math.round(w.reset) : "",
        ]),
      ])
      return [r.key, r.name, r.plan, r.cached ? 1 : 0, Number.isFinite(r.value) ? r.value : "NaN", groupStale(r) ? 1 : 0, items, chs]
    })
    const relayMetrics = st.extraData?.history?.relayMetrics || null
    const relayStats = st.extraData?.history?.relayStats || null
    const relayMeta = st.extraData?.history?.relayMeta || null
    const parts = [
      st.open ? 1 : 0, st.extra, st.remaining ? 1 : 0, st.hideZero ? 1 : 0, st.showAux ? 1 : 0,
      st.langPref, isEnNow() ? 1 : 0, st.hours, st.lowBalanceFirst ? 1 : 0, st.jumpedKey,
      refreshingNow ? 1 : 0, syncedFlashActive ? 1 : 0,
      Array.from(st.expandedAux).sort(), Array.from(st.expandedCarriers).sort(),
      Array.isArray(st.relayOrder) ? st.relayOrder : [],
      Array.isArray(st.hidden) ? st.hidden : [],
      Array.isArray(st.hiddenChannels) ? st.hiddenChannels : [],
      st.extraData?.hydrated === false ? 0 : 1,
      rowSigs,
      relayMetrics,
      relayStats,
      relayMeta,
    ]
    if (st.extra === "分析") {
      const rb = st.extraData?.history?.relayBalances || {}
      const rbKeys = Object.keys(rb).sort().map(k => [k, Array.isArray(rb[k]) ? rb[k].length : 0])
      const u = st.usageData || {}
      const uCounts = ["24h", "7d", "30d"].map(k => Array.isArray(u[k]?.summary?.buckets) ? u[k].summary.buckets.length : 0)
      parts.push([
        st.extraData?.lastSyncAt || 0,
        st.extraData?.health?.statusAt || 0,
        Array.isArray(st.extraData?.history?.samples) ? st.extraData.history.samples.length : 0,
        rbKeys,
        Array.isArray(st.extraData?.history?.budgets) ? st.extraData.history.budgets.length : 0,
        uCounts,
      ])
    }
    try { return JSON.stringify(parts) } catch { return "" }
  }

  function details(force = false) {
    const { fmtSimpleNum, matchRelaySlug, trends } = trendsMod()
    const { advice } = adviceMod()
    const vRowsEarly = visibleRows()
    const refreshingNow = isRefreshing()
    const syncedFlashActive = Date.now() < getSyncedFlashUntil()
    const nextSig = computeDetailsSig(vRowsEarly, refreshingNow, syncedFlashActive)
    if (!force && nextSig && lastDetailsSig === nextSig && body.childElementCount > 0) {
      syncHead()
      return
    }
    lastDetailsSig = nextSig
    body.replaceChildren()
    syncHead()

    if (!st.rows.length) {
      if (st.extraData && st.extraData.hydrated === false) {
        const sk = node(body, "div", "skel-wrap")
        node(sk, "div", "skel-row")
        node(sk, "div", "skel-row short")
        return
      }
      const ob = node(body, "div", "empty-onboard")
      node(ob, "div", "empty-onboard-title", tr("暂无额度来源", "No quota sources yet"))
      node(ob, "div", "empty-onboard-sub", tr("在设置中添加 API / 中转，或启用本地采集脚本。", "Add an API / relay in Settings, or start the local collector."))
      const acts = node(ob, "div", "empty-onboard-acts")
      if (typeof openSettings === "function") {
        const sb = node(acts, "button", "restore-btn primary", tr("设置", "Settings"))
        sb.type = "button"
        sb.onclick = () => openSettings()
      }
      const rb = node(acts, "button", "restore-btn", tr("刷新", "Refresh"))
      rb.type = "button"
      rb.onclick = () => runRefresh(false)
      return
    }
    const vRows = visibleRows()
    if (!vRows.length) {
      const box = node(body, "div", "empty-state")
      node(box, "span", "", tr("已隐藏全部来源", "All sources hidden"))
      const rb = node(box, "button", "restore-btn", tr("恢复显示", "Restore"))
      rb.type = "button"
      rb.onclick = () => restoreAllVisible()
      return
    }
    if (st.extra === "分析") { advice(); trends(); return }
    for (const r of vRows.filter(x => x.value >= 90 && !stale(x) && !isPoolRow(x))) {
      const pk = peak(r)
      if (!pk) continue
      const alertBox = node(body, "div", "note urgent")
      svgPaths(alertBox, "urgent-icon", ["M12 9v4", "M12 17h.01", "M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"], 12, 1.9)
      node(alertBox, "span", "urgent-text", r.name + " " + trPeriod(pk.label) + tr(" 剩 ", " ") + pct(100 - r.value) + tr(" · ", " left · ") + countdown(pk.reset))
    }

    const groups = node(body, "div", "groups")
    for (const r of vRows) {
      const group = node(groups, "section", "group")
      try {
        if (st.jumpedKey && st.jumpedKey === r.key) {
          group.dataset.jumped = "true"
          clearTimeout(jumpClearTimer)
          jumpClearTimer = setTimeout(() => { st.jumpedKey = ""; delete group.dataset.jumped }, 750)
        }
        const head = node(group, "div", "group-head")
        jadeIcon(head, r.key, r.name, r.driver)
        node(head, "span", "group-name", rowLabel(r))
        const cleanPl = stripOfficial(trPlan(r.plan))
        if (cleanPl) {
          const pl = node(head, "span", "plan", cleanPl)
          pl.title = r.name + " · " + cleanPl
        }
        if (r.key === "balances" && Array.isArray(r.channels) && r.channels.length >= 2) {
          const sums = new Map()
          let counted = 0
          for (const ch of r.channels) {
            const bw = (ch.items || []).find(it => !!balanceAmount(it))
            const rawB = bw ? balanceAmount(bw) : null
            const sp = rawB ? parseBalanceSpec(rawB) : null
            if (!sp) continue
            counted++
            if (sp.unit === "$" || sp.unit === "¥") {
              sums.set(sp.unit, (sums.get(sp.unit) || 0) + sp.num)
            }
          }
          if (counted >= 2) {
            const parts = []
            for (const [u, v] of sums.entries()) {
              parts.push(u + (Math.abs(v - Math.round(v)) < 0.05 ? String(Math.round(v)) : v.toFixed(1)))
            }
            const subTxt = tr(counted + " 源", counted + " src") + (parts.length ? " · " + parts.join(" / ") : "")
            node(head, "span", "bal-subtotal", subTxt)
          }
        }
        const multiAccWin = r.items.find(w => Array.isArray(w.accounts) && w.accounts.length > 1)
        if (multiAccWin) {
          const badge = node(head, "span", "acc-badge", tr(multiAccWin.accounts.length + " 账号", multiAccWin.accounts.length + " accts"))
          badge.title = multiAccWin.accounts.map(a =>
            (a.name || a.id) + (a.plan ? " (" + a.plan + ")" : "") + tr(": 已用 ", ": used ") + pct(a.usedPercent) + (a.resetsAt ? " · " + countdown(Date.parse(a.resetsAt)) : "")
          ).join("\n")
        }
        if (!r.items.length) {
          node(head, "span", "badge", tr("暂不可用", "Unavailable"))
        } else if (groupStale(r)) {
          const dot = node(head, "span", "stale-dot")
          dot.title = r.cached ? tr("额度接口暂不可用，显示 " + bjTime(r.stamp) + " 的上次成功读数", "Source unavailable; showing last reading from " + bjTime(r.stamp)) : tr("数据偏旧或采集异常，请刷新", "Data stale or missing — refresh")
          dot.setAttribute("aria-label", dot.title)
        }

        const activeItems = r.items.filter(w => !isZeroPlaceholder(w))
        const visibleItems = st.hideZero && activeItems.length > 0 ? activeItems : r.items
        if (!r.items.length) {
          node(group, "div", "group-empty", tr("当前未返回额度数据", "No quota windows returned"))
          continue
        }

        function renderBalanceRow(container, w, iconKey, iconDriver, chName, chTag, relayStatHint, relaySlugHint) {
          if (isUnlimited(w)) {
            const row = node(container, "div", "bal-row")
            jadeIcon(row, iconKey, chName, iconDriver, 12)
            const sn = node(row, "span", "sub-name", chName)
            sn.title = chName
            const balRight = node(row, "span", "bal-right")
            node(balRight, "span", "bal-val unlim", tr("不限额", "Unlimited"))
            row.title = [rowLabel(r) + (chName !== r.name ? " · " + chName : ""), tr("不限额", "Unlimited")].join(" · ")
            return true
          }
          const sp = spentAmount(w)
          if (sp) {
            const row = node(container, "div", "bal-row")
            jadeIcon(row, iconKey, chName, iconDriver, 12)
            const sn = node(row, "span", "sub-name", chName)
            sn.title = chName
            const balRight = node(row, "span", "bal-right")
            node(balRight, "span", "bal-unit", tr("已花 ", "Spent "))
            node(balRight, "span", "bal-val", sp)
            row.title = [rowLabel(r) + (chName !== r.name ? " · " + chName : ""), tr("已花 " + sp, "Spent " + sp)].join(" · ")
            return true
          }
          const balVal = balanceAmount(w)
          if (!balVal) return false
          const burn = balanceBurn(w)
          const sev = balanceSeverity(balVal, relaySlugHint, w.value)
          const emptyPool = sev === "empty"
          const disp = fmtBalDisplay(balVal)
          const row = node(container, "div", "bal-row")
          jadeIcon(row, iconKey, chName, iconDriver, 12)
          const sn = node(row, "span", "sub-name", chName)
          sn.title = chName
          const burnDisplay = burn ? tr(burn, burn.replace("今日-", "Today -")) : ""
          const bm = /^今日-(.+)$/.exec(burn || "")
          const todayNum = bm ? bm[1].trim() : (relayStatHint && relayStatHint.todayBurn > 0 ? fmtSimpleNum(relayStatHint.todayBurn) : "")
          const balHoverAlt = (!emptyPool && todayNum) ? tr("今日 -" + todayNum, "Today -" + todayNum) : ""
          const balRight = node(row, "span", "bal-right")
          const unitLabel = emptyPool ? tr("已用尽", "Empty") : disp.unit
          const valCls = emptyPool ? " hot" : (sev === "hot" ? " hot" : (sev === "warn" ? " warn" : ""))
          if (balHoverAlt) {
            balRight.dataset.alt = balHoverAlt
            const balMain = node(balRight, "span", "bal-main")
            node(balMain, "span", "bal-val" + valCls, disp.num)
            if (unitLabel) node(balMain, "span", "bal-unit" + valCls, unitLabel)
          } else {
            node(balRight, "span", "bal-val" + valCls, disp.num)
            if (unitLabel) node(balRight, "span", "bal-unit" + valCls, unitLabel)
          }
          const metric = relaySlugHint ? st.extraData?.history?.health?.relayMetrics?.[relaySlugHint] : null
          const metaInfo = relaySlugHint ? st.extraData?.history?.relayMeta?.[relaySlugHint] : null
          const protoTxt = metaInfo?.protocol ? String(metaInfo.protocol) : ""
          const syncTxt = metric?.lastOkAt ? tr("同步 ", "Synced ") + bjTime(metric.lastOkAt * 1000) : ""
          const latTxt = Number.isFinite(metric?.latencyMs) && metric.latencyMs > 0 ? metric.latencyMs + "ms" : ""
          row.title = [rowLabel(r) + (chName !== r.name ? " · " + chName : ""), protoTxt, tr("可用余额 ", "Balance ") + disp.num + (unitLabel ? " " + unitLabel : ""), burnDisplay, syncTxt, latTxt].filter(Boolean).join(" · ")
          return true
        }

        function renderWindowLine(container, w, barBrandKey, barDriver, barName, relayStatHint, isAux = false, relaySlugHint = null, weeklyCap = null) {
          if (balanceAmount(w) || spentAmount(w) || isUnlimited(w)) {
            renderBalanceRow(container, w, barBrandKey, barDriver, barName, "", relayStatHint, relaySlugHint)
            return null
          }
          const safeVal = Number.isFinite(w?.value) ? w.value : null
          const line = node(container, "div", isAux ? "line aux-line" : "line")
          const cap = cappedRatio(w)
          const dispLabel = cap ? tr("额度", "Quota") : trPeriod(w.label)
          const lbl = node(line, "span", "label", dispLabel)
          lbl.title = cap ? tr("配额已用比例", "Quota usage ratio") : trFullLabel(w)
          const cls = isAux ? "" : levelClass(safeVal)
          const track = node(line, "div", "track")
          const shown = safeVal != null ? display(safeVal) : 0
          const fill = node(track, "div", "fill" + (shown > 0 ? " nonzero" : ""))
          fill.style.setProperty("--level", String(shown))
          fill.style.setProperty("--tone", isAux ? "var(--bar-claude)" : toneVar(safeVal, barBrandKey, barDriver, barName))
          const barKind = jadeBrandKind(barBrandKey, barDriver, barName)
          if (!isAux && safeVal != null && safeVal < 70 && (barKind === "antigravity" || barKind === "dsh")) {
            fill.style.setProperty("--tone-grad", barKind === "antigravity" ? "var(--grad-ag)" : "var(--grad-dsh)")
          }
          const id = JSON.stringify([r.key, barName, w.fullLabel, w.label])
          const prev = levels.get(id)
          levels.set(id, shown)
          if (prev != null && prev !== shown && !reduced.matches) {
            fill.animate([prev, shown].map(v => ({ width: v > 0 ? "max(8px," + v + "%)" : "0px" })), { duration: 250, easing: "ease-out" })
          }
          const value = node(line, "button", "val" + (cls ? " " + cls : ""), safeVal != null ? pct(shown) : "--")
          value.onclick = flip
          const valTip = safeVal != null
            ? (st.remaining
              ? tr("当前：剩余 " + pct(100 - safeVal) + "（已用 " + pct(safeVal) + "）· 点击切换为「已用 %」", "Showing: " + pct(100 - safeVal) + " left (" + pct(safeVal) + " used) · Click to switch to Used %")
              : tr("当前：已用 " + pct(safeVal) + "（剩余 " + pct(100 - safeVal) + "）· 点击切换为「剩余 %」", "Showing: " + pct(safeVal) + " used (" + pct(100 - safeVal) + " left) · Click to switch to Left %"))
            : tr("暂无数据", "No data")
          value.title = valTip
          value.setAttribute("aria-label", valTip)

          const isUnusedPool = !Number.isFinite(w.reset) && safeVal === 0 && jadeIsDistinctPoolWindow(w)
          const resetElapsed = Number.isFinite(w.reset) ? Date.now() - w.reset : NaN
          const isResetting = !isUnusedPool && !(cap && !Number.isFinite(w.reset)) && Number.isFinite(resetElapsed) && resetElapsed >= 0 && resetElapsed <= resetGraceMs
          const isPastDue = !isUnusedPool && !(cap && !Number.isFinite(w.reset)) && Number.isFinite(resetElapsed) && resetElapsed > resetGraceMs
          const stampText = cap && !Number.isFinite(w.reset) ? cap : (isUnusedPool ? tr("未消耗", "Unused") : compactReset(w.reset))
          const hoverCd = (!isAux && !isUnusedPool && !isResetting && !isPastDue && !(cap && !Number.isFinite(w.reset))) ? compactCountdown(w.reset) : ""
          let stamp
          if (isPastDue) {
            const justSynced = Date.now() < getSyncedFlashUntil()
            stamp = node(line, "button", "stamp stamp-btn due" + (justSynced ? " synced" : ""), justSynced ? tr("已同步", "Synced") : stampText)
            stamp.type = "button"
            stamp.disabled = isRefreshing()
            stamp.onclick = () => runRefresh(false)
          } else {
            stamp = node(line, "span", "stamp" + (isResetting ? " resetting" : (isNearReset(w.reset) ? " near-reset" : "")))
            if (hoverCd) {
              stamp.dataset.alt = hoverCd
              node(stamp, "span", "stamp-main", stampText)
            } else {
              stamp.textContent = stampText
            }
          }
          if (Number.isFinite(w.reset)) {
            const full = new Date(w.reset).toLocaleString(isEnNow() ? "en-US" : "zh-CN") + tr(" 重置", " reset")
            stamp.title = isPastDue
              ? full + " · " + countdown(w.reset) + tr("（点击刷新本地源；原生源可在 ⋯ → 打开用量页 同步）", " (click to refresh local feed; sync native limits via ⋯ → Usage page)")
              : full + " · " + countdown(w.reset)
            line.title = trFullLabel(w) + tr(" · 已用 ", " · Used ") + (safeVal != null ? pct(safeVal) : "--") + " · " + full + " · " + countdown(w.reset)
          } else if (isUnusedPool) {
            if (isAux && weeklyCap) {
              line.classList.add("capped-by-weekly")
              const capWhen = Number.isFinite(weeklyCap.reset) ? compactReset(weeklyCap.reset) : ""
              const capNote = capWhen
                ? tr(" · 周额已用尽，" + capWhen + " 后恢复", " · Weekly pool depleted; resumes " + capWhen)
                : tr(" · 周额已用尽，待周周期重置后恢复", " · Weekly pool depleted until weekly reset")
              stamp.title = trFullLabel(w) + tr(" · 5 小时窗口未触发（100%）", " · 5h window inactive (100%)") + capNote
            } else {
              stamp.title = trFullLabel(w) + tr(" · 已用 0% · 尚未触发周期计时（100% 可用）", " · 0% used · cycle timer inactive (100% left)")
            }
            line.title = stamp.title
          } else if (cap) {
            stamp.title = tr("剩余 / 总额：", "Left / Total: ") + cap
            line.title = tr("已用 ", "Used ") + (safeVal != null ? pct(safeVal) : "--") + tr(" · 剩余/总额 ", " · Left/Total ") + cap
          } else {
            line.title = trFullLabel(w) + tr(" · 已用 ", " · Used ") + (safeVal != null ? pct(safeVal) : "--")
          }
          return line
        }

        if (Array.isArray(r.channels) && r.channels.length) {
          const hasAuxLayout = r.channels.some(ch => ch.primary || ch.auxiliary)
          if (hasAuxLayout) {
            const auxChannels = st.showAux ? r.channels.filter(c => c.auxiliary) : []
            for (const ch of auxChannels) {
              const auxKey = r.key + ":" + ch.id
              const isOpenAux = st.expandedAux.has(auxKey)
              const toggleBtn = node(head, "button", "aux-toggle-btn")
              toggleBtn.type = "button"
              toggleBtn.setAttribute("aria-expanded", String(isOpenAux))
              toggleBtn.setAttribute("aria-label", isOpenAux ? tr("收起 " + ch.name, "Collapse " + ch.name) : tr("展开 " + ch.name, "Expand " + ch.name))
              const tipParts = ch.items.map(w => trPeriod(w.label) + " " + (st.remaining ? tr("剩 ", "left ") : tr("用 ", "used ")) + (Number.isFinite(w?.value) ? pct(display(w.value)) : "--"))
              const auxHot = ch.items.some(w => Number.isFinite(w?.value) && w.value >= 90)
              const auxWarn = !auxHot && ch.items.some(w => Number.isFinite(w?.value) && w.value >= 70)
              const auxStateNote = (!isOpenAux && (auxHot || auxWarn))
                ? tr(auxHot ? " · 附带池告急" : " · 附带池偏紧", auxHot ? " · aux pool low" : " · aux pool tight")
                : ""
              toggleBtn.title = ch.name + " · " + tipParts.join(" · ") + auxStateNote + tr(isOpenAux ? "（点击收起）" : "（点击展开）", isOpenAux ? " (click to collapse)" : " (click to expand)")
              svgPaths(toggleBtn, "aux-toggle-chev", ["m6 9 6 6 6-6"], 11, 2)
              if (!isOpenAux && (auxHot || auxWarn)) {
                const aDot = node(toggleBtn, "span", "aux-alert-dot " + (auxHot ? "hot" : "warn"))
                aDot.setAttribute("aria-hidden", "true")
              }
              toggleBtn.onclick = () => {
                if (st.expandedAux.has(auxKey)) {
                  st.expandedAux.delete(auxKey)
                } else {
                  auxJustOpenedKey = auxKey
                  st.expandedAux.add(auxKey)
                }
                details(true)
              }
            }
            for (const ch of r.channels.filter(c => !c.auxiliary)) {
              const chActive = ch.items.filter(w => !isZeroPlaceholder(w))
              const chVisible = st.hideZero && chActive.length > 0 ? chActive : ch.items
              const chBarBrand = ch.brand === "gemini" ? "antigravity" : ch.brand
              for (const w of chVisible) renderWindowLine(group, w, chBarBrand, chBarBrand, ch.name, null)
            }
            for (const ch of auxChannels) {
              const auxKey = r.key + ":" + ch.id
              if (!st.expandedAux.has(auxKey)) continue
              const auxHead = node(group, "div", "aux-head")
              jadeIcon(auxHead, ch.brand || "claude", ch.name, ch.brand || "claude", 10.5)
              node(auxHead, "span", "sub-name", ch.name)
              const chBarBrand = ch.brand === "gemini" ? "antigravity" : ch.brand
              const auxWeeklyCap = ch.items.find(x => (x.kind === "weekly" || /weekly|周/i.test(String(x.wid || x.label || ""))) && Number.isFinite(x.value) && x.value >= 100) || null
              const auxLines = []
              for (const w of ch.items) {
                const ln = renderWindowLine(group, w, chBarBrand, chBarBrand, ch.name, null, true, null, auxWeeklyCap)
                if (ln) auxLines.push(ln)
              }
              if (auxJustOpenedKey === auxKey && !reduced.matches) {
                for (const el of [auxHead, ...auxLines]) {
                  try { el.animate([{ opacity: 0.45 }, { opacity: 1 }], { duration: 130, easing: "ease-out" }) } catch {}
                }
              }
              if (auxJustOpenedKey === auxKey) auxJustOpenedKey = ""
            }
          } else {
            const MAX_CH_VISIBLE = 4
            const isExp = st.expandedCarriers.has(r.key)
            let orderedChannels = [...r.channels]
            if (r.key === "balances") {
              const sevOrder = { empty: 0, hot: 1, warn: 2, ok: 3 }
              const orderList = Array.isArray(st.relayOrder) ? st.relayOrder : []
              const chKeyOf = ch => matchRelaySlug({ key: ch.id, plan: ch.name, name: ch.name }) || String(ch.id || "").replace(/^bal[-:]relay[-:]/i, "").replace(/^budget:/i, "")
              if (st.lowBalanceFirst) {
                orderedChannels.sort((a, b) => {
                  const aW = (a.items || [])[0]
                  const bW = (b.items || [])[0]
                  const aB = aW ? balanceAmount(aW) : null
                  const bB = bW ? balanceAmount(bW) : null
                  const aS = aB ? sevOrder[balanceSeverity(aB, chKeyOf(a), aW.value)] : 4
                  const bS = bB ? sevOrder[balanceSeverity(bB, chKeyOf(b), bW.value)] : 4
                  if (aS !== bS) return aS - bS
                  const aN = aB ? (parseBalanceSpec(aB)?.num ?? Infinity) : Infinity
                  const bN = bB ? (parseBalanceSpec(bB)?.num ?? Infinity) : Infinity
                  return aN - bN
                })
              } else if (orderList.length) {
                const rankOf = ch => {
                  const k = chKeyOf(ch)
                  const idx = orderList.findIndex(x => x === k || x === ch.id || x === ch.name)
                  return idx >= 0 ? idx : 999
                }
                orderedChannels.sort((a, b) => rankOf(a) - rankOf(b))
              }
            }
            const shownChannels = (!isExp && orderedChannels.length > MAX_CH_VISIBLE) ? orderedChannels.slice(0, MAX_CH_VISIBLE) : orderedChannels
            const carrierBrand = jadeBrandKind(r.key, r.driver, r.name)
            const subTree = node(group, "div", "sub-tree")
            for (const ch of shownChannels) {
              const chActive = ch.items.filter(w => !isZeroPlaceholder(w))
              const chVisible = st.hideZero && chActive.length > 0 ? chActive : ch.items
              const chBarBrand = carrierBrand === "dsh" ? "dsh" : (ch.brand === "gemini" ? "antigravity" : ch.brand)
              const chSlug = ch.items.some(it => !!balanceAmount(it)) ? matchRelaySlug({ key: ch.id, plan: ch.name, name: ch.name }) : null
              const chStat = chSlug ? st.extraData?.history?.relayStats?.[chSlug] : null
              if (chVisible.length === 1 && (balanceAmount(chVisible[0]) || spentAmount(chVisible[0]) || isUnlimited(chVisible[0]))) {
                renderBalanceRow(subTree, chVisible[0], ch.brand || ch.id, ch.brand || ch.id, ch.name, ch.tag, chStat, chSlug)
                continue
              }
              const sh = node(subTree, "div", "sub-head")
              jadeIcon(sh, ch.brand || ch.id, ch.name, ch.brand || ch.id, 12)
              const sn = node(sh, "span", "sub-name", ch.name)
              sn.title = ch.name
              for (const w of chVisible) renderWindowLine(subTree, w, chBarBrand, chBarBrand, ch.name, chStat, false, chSlug)
            }
            if (r.channels.length > MAX_CH_VISIBLE) {
              const hiddenCount = r.channels.length - MAX_CH_VISIBLE
              const moreBtn = node(subTree, "button", "more-ch-btn", isExp ? tr("收起", "Less") : tr("其余 " + hiddenCount + " 个渠道", hiddenCount + " more"))
              moreBtn.type = "button"
              svgPaths(moreBtn, "", [isExp ? "m18 15-6-6-6 6" : "m6 9 6 6 6-6"], 11, 1.9)
              moreBtn.onclick = () => {
                if (st.expandedCarriers.has(r.key)) st.expandedCarriers.delete(r.key)
                else st.expandedCarriers.add(r.key)
                details()
              }
            }
          }
        } else {
          const relaySlug = isPoolRow(r) ? matchRelaySlug(r) : null
          const relayStat = relaySlug ? st.extraData?.history?.relayStats?.[relaySlug] : null
          for (const w of visibleItems) renderWindowLine(group, w, r.key, r.driver, r.name, relayStat, false, relaySlug)
        }
      } catch {
        group.replaceChildren()
        group.classList.add("group-err")
        const errHead = node(group, "div", "group-head")
        node(errHead, "span", "group-name", String(r?.name || r?.key || "?"))
        node(errHead, "span", "badge", tr("渲染异常，已隔离", "Render error isolated"))
      }
    }
    auxJustOpenedKey = ""
  }

  const barMod = jadeCreateBarRenderer({
    node, svgEl, jadeIcon, shell, bar, itemsWrap, reduced,
    i18n, state, trendsMod, bal, accessible, setOpen, syncOpen, restoreAllVisible,
  })

  return {
    isPoolRow,
    balanceAmount,
    lineColor,
    accessible,
    details,
    renderBar: barMod.renderBar,
    dispose() {
      clearTimeout(jumpClearTimer)
      lastDetailsSig = ""
      auxJustOpenedKey = ""
      barMod.dispose()
    },
  }
}

let jadeMountSeq = 0

function jadeMount(host, refresh, usage, opts = {}) {
  const doc = host.ownerDocument, win = doc.defaultView
  const RESET_GRACE_MS = 300000
  const ROLLOVER_AUTO_MIN_MS = 15000
  const ROLLOVER_AUTO_MAX_MS = 1800000
  const reduced = win.matchMedia("(prefers-reduced-motion: reduce)")
  const state = jadeCreateState(win, opts, RESET_GRACE_MS)
  const { st, savePref, visibleRows, stale, peak, rememberRows, restoreRows, sample, applyExtraData } = state
  const i18n = jadeCreateI18n(doc, win, opts, () => st.langPref, RESET_GRACE_MS)
  const { tr } = i18n

  const root = host.shadowRoot || host.attachShadow({ mode: "open" })
  root.replaceChildren()
  const agUid = "jadeAg" + (++jadeMountSeq)
  const { node, svgEl, svgPaths, jadeIcon, nextId } = jadeCreateIconHelpers(doc, agUid)
  node(root, "style", "", JADE_PANEL_CSS)

  const shell = node(root, "div", "shell")
  const bar = node(shell, "div", "bar")
  bar.setAttribute("role", "region")
  bar.setAttribute("aria-label", tr("额度摘要", "Quota summary"))
  const barHead = node(bar, "div", "bar-head")
  const barLead = node(barHead, "div", "bar-lead")
  const barToggle = node(barLead, "button", "bar-toggle")
  barToggle.type = "button"
  const backIcon = svgPaths(barToggle, "back-icon", ["M19 12H5", "m12 19-7-7 7-7"], 12, 2)
  backIcon.setAttribute("hidden", "")
  const healthDot = node(barToggle, "span", "health-dot")
  healthDot.hidden = true
  const barTitle = node(barToggle, "span", "bar-title", tr("额度", "Quota"))
  const modePill = node(barLead, "button", "mode-pill", tr("剩余", "Left"))
  modePill.type = "button"
  modePill.setAttribute("aria-live", "polite")
  const headActions = node(barHead, "div", "head-actions")
  const menuId = agUid + "_menu"
  const menuBtn = node(headActions, "button", "icon-act menu-btn")
  menuBtn.type = "button"
  menuBtn.title = tr("更多", "More")
  menuBtn.setAttribute("aria-label", tr("更多", "More"))
  menuBtn.setAttribute("aria-controls", menuId)
  menuBtn.setAttribute("aria-expanded", "false")
  menuBtn.setAttribute("popovertarget", menuId)
  const menuSvg = svgEl("svg", { viewBox: "0 0 24 24", width: 13.5, height: 13.5, fill: "currentColor", "aria-hidden": "true" })
  menuSvg.append(svgEl("circle", { cx: 5, cy: 12, r: 1.55 }), svgEl("circle", { cx: 12, cy: 12, r: 1.55 }), svgEl("circle", { cx: 19, cy: 12, r: 1.55 }))
  menuBtn.append(menuSvg)
  const morePop = node(headActions, "div", "more-pop")
  morePop.id = menuId
  morePop.setAttribute("popover", "auto")
  morePop.setAttribute("aria-label", tr("额度操作与显示项", "Quota actions and visibility"))
  const hasPopoverApi = typeof morePop.showPopover === "function"
  const chevBtn = node(headActions, "button", "icon-act chev-btn")
  chevBtn.type = "button"
  svgPaths(chevBtn, "chev-icon", ["m6 9 6 6 6-6"], 13, 2)
  const itemsWrap = node(bar, "div", "bar-items")
  const drawer = node(shell, "div", "drawer")
  const body = node(drawer, "div", "body")
  const health = node(drawer, "button", "note health-err")
  health.type = "button"
  health.setAttribute("role", "status")
  health.hidden = true

  let refreshingNow = false
  let refreshingManual = false
  let lastRefreshErr = ""
  const autoRefreshedResets = new Set()
  let autoRefreshTimer = null
  let syncedFlashUntil = 0
  let syncedFlashTimer = null
  let headFlash = null
  let headFlashTimer = null

  function syncTheme() {
    host.toggleAttribute("night", doc.documentElement.classList.contains("dark") || !!host.closest(".dark"))
  }
  function latestStamp() {
    const healthTs = Number(st.extraData?.health?.statusAt)
    if (Number.isFinite(healthTs) && healthTs > 0) return healthTs
    const syncTs = Number(st.extraData?.lastSyncAt)
    if (Number.isFinite(syncTs) && syncTs > 0) return syncTs
    const stamps = st.rows.map(r => r.stamp).filter(Number.isFinite)
    return stamps.length ? Math.max(...stamps) : NaN
  }

  let popover = null
  let renderer = null
  let adviceMod = null
  let trendsMod = null

  function flashHead(kind, zh, en, ms = 1500) {
    headFlash = { kind, zh, en }
    syncHead()
    win.clearTimeout(headFlashTimer)
    headFlashTimer = win.setTimeout(() => {
      headFlashTimer = null
      headFlash = null
      syncHead()
    }, ms)
  }

  function syncHead() {
    const inAnalysis = st.open && st.extra === "分析"
    barTitle.textContent = inAnalysis ? tr("趋势分析", "Trends") : tr("额度", "Quota")
    bar.setAttribute("aria-label", tr("额度摘要", "Quota summary"))
    morePop.setAttribute("aria-label", tr("额度操作与显示项", "Quota actions and visibility"))
    menuBtn.title = tr("更多", "More")
    menuBtn.setAttribute("aria-label", tr("更多", "More"))
    backIcon.toggleAttribute("hidden", !inAnalysis)
    chevBtn.setAttribute("aria-expanded", String(st.open))
    chevBtn.setAttribute("aria-label", st.open ? tr("收起额度", "Collapse quota") : tr("展开额度", "Expand quota"))
    chevBtn.title = st.open ? tr("收起额度", "Collapse quota") : tr("展开额度", "Expand quota")
    barToggle.setAttribute("aria-expanded", String(st.open))
    barToggle.title = inAnalysis ? tr("返回明细", "Back to details") : chevBtn.title
    menuBtn.setAttribute("aria-expanded", String(popover ? popover.isMenuOpen() : false))
    const hidePill = !st.rows.length && !refreshingManual && !headFlash
    modePill.hidden = hidePill
    if (refreshingManual) {
      modePill.textContent = tr("刷新中…", "Refreshing…")
      modePill.dataset.flash = "busy"
      modePill.disabled = true
    } else if (headFlash) {
      modePill.textContent = tr(headFlash.zh, headFlash.en)
      modePill.dataset.flash = headFlash.kind
      modePill.disabled = false
    } else {
      modePill.textContent = st.remaining ? tr("剩余", "Left") : tr("已用", "Used")
      delete modePill.dataset.flash
      modePill.disabled = false
    }
    const modeTip = st.remaining
      ? tr("当前按「剩余 %」显示 · 点击切换为「已用 %」", "Showing Remaining % · Click to switch to Used %")
      : tr("当前按「已用 %」显示 · 点击切换为「剩余 %」", "Showing Used % · Click to switch to Remaining %")
    modePill.title = modeTip
    modePill.setAttribute("aria-label", modeTip)
    const hasStaleVisible = visibleRows().some(r => !r.items.length || stale(r))
    if (lastRefreshErr || hasStaleVisible) {
      healthDot.hidden = false
      healthDot.className = "health-dot warn"
      healthDot.title = lastRefreshErr || tr("部分显示来源数据偏旧，可点击刷新", "Some visible sources are stale — refresh")
    } else {
      healthDot.hidden = true
      healthDot.title = ""
    }
  }
  function syncOpen() {
    shell.dataset.open = String(st.open)
    shell.dataset.compact = String(st.compactBar)
    shell.dataset.summary = st.summaryStyle
    drawer.hidden = !st.open
    syncHead()
  }
  function setOpen(next) {
    const keyboard = root.activeElement?.matches(":focus-visible")
    if (!next) st.extra = ""
    const before = shell.offsetHeight
    st.open = Boolean(next)
    savePref("open", st.open ? "1" : "0")
    syncOpen()
    if (st.open) renderer.details()
    if (keyboard) chevBtn.focus({ preventScroll: true })
    if (!reduced.matches && before !== shell.offsetHeight) {
      shell.getAnimations().forEach(a => a.cancel())
      shell.animate([{ height: before + "px", overflow: "clip" }, { height: shell.offsetHeight + "px", overflow: "clip" }], { duration: 160, easing: "ease-out" })
    }
  }
  function flip() {
    st.remaining = !st.remaining
    savePref("remaining", st.remaining ? "1" : "0", { remaining: st.remaining })
    flashHead("mode", st.remaining ? "已切为剩余" : "已切为已用", st.remaining ? "Switched to Left" : "Switched to Used", 1500)
    renderer.renderBar()
    if (st.open) renderer.details()
    if (popover.isMenuOpen()) { popover.renderMenu(); popover.positionMenu() }
  }
  async function runRefresh(silent = false) {
    if (refreshingNow) return
    refreshingNow = true
    refreshingManual = !silent
    if (!silent) lastRefreshErr = ""
    syncHead()
    if (st.open) renderer.details()
    try {
      await refresh()
      health.hidden = true
      lastRefreshErr = ""
      if (!silent) {
        flashHead("synced", "已刷新", "Refreshed", 1400)
        syncedFlashUntil = Date.now() + 2200
        win.clearTimeout(syncedFlashTimer)
        syncedFlashTimer = win.setTimeout(() => {
          syncedFlashTimer = null
          syncedFlashUntil = 0
          if (st.open) renderer.details()
        }, 2250)
      }
    } catch {
      if (!silent) {
        lastRefreshErr = tr("刷新失败，点击重试", "Refresh failed, click to retry")
        health.hidden = false
        health.textContent = lastRefreshErr
      }
    } finally {
      refreshingNow = false
      refreshingManual = false
      syncHead()
      if (st.open) renderer.details()
      if (popover.isMenuOpen()) { popover.renderMenu(); popover.positionMenu() }
    }
  }
  function scheduleRolloverRefresh() {
    if (refreshingNow || autoRefreshTimer || typeof refresh !== "function") return
    const now = Date.now()
    for (const r of visibleRows()) {
      for (const w of jadePrimaryItems(r)) {
        if (!Number.isFinite(w.reset)) continue
        const elapsed = now - w.reset
        if (elapsed >= ROLLOVER_AUTO_MIN_MS && elapsed <= ROLLOVER_AUTO_MAX_MS) {
          const k = r.key + ":" + w.reset
          if (autoRefreshedResets.has(k)) continue
          if (autoRefreshedResets.size > 64) autoRefreshedResets.clear()
          autoRefreshedResets.add(k)
          autoRefreshTimer = win.setTimeout(() => { autoRefreshTimer = null; runRefresh(true) }, 0)
          return
        }
      }
    }
  }

  health.onclick = () => runRefresh(false)
  popover = jadeCreatePopover({
    doc, win, host, bar, menuBtn, morePop, hasPopoverApi,
    node, svgPaths, jadeIcon,
    i18n, state,
    latestStamp,
    isRefreshing: () => refreshingNow,
    runRefresh, usage, setOpen, syncHead, flip,
    renderBar: () => renderer.renderBar(),
    details: () => renderer.details(),
  })
  renderer = jadeCreateRenderer({
    node, svgEl, svgPaths, jadeIcon,
    shell, bar, itemsWrap, body, reduced,
    i18n, state,
    adviceMod: () => adviceMod,
    trendsMod: () => trendsMod,
    openSettings: typeof opts.openSettings === "function" ? opts.openSettings : null,
    isRefreshing: () => refreshingNow,
    getSyncedFlashUntil: () => syncedFlashUntil,
    runRefresh, flip, setOpen, syncHead, syncOpen,
    restoreAllVisible: () => popover.restoreAllVisible(),
    resetGraceMs: RESET_GRACE_MS,
  })
  adviceMod = jadeCreateAdviceModule({
    tr, trPlan: i18n.trPlan, trPeriod: i18n.trPeriod, stripOfficial: i18n.stripOfficial,
    node, svgPaths, body,
    getRemaining: () => st.remaining,
    getExtraData: () => st.extraData,
    selectTargetKey: key => {
      st.extra = ""
      st.jumpedKey = key
      syncHead()
      renderer.details()
    },
    visibleRows, stale,
    isPoolRow: r => renderer.isPoolRow(r),
    balanceAmount: w => renderer.balanceAmount(w),
    peak, countdown: i18n.countdown, pct: i18n.pct,
  })
  trendsMod = jadeCreateTrendsModule({
    tr,
    node, svgEl, svgPaths, jadeIcon, nextId,
    body, agUid,
    getHours: () => st.hours,
    setHours: n => { st.hours = n },
    getRemaining: () => st.remaining,
    getUsageData: () => st.usageData,
    getExtraData: () => st.extraData,
    getRows: () => st.rows,
    visibleRows,
    isPoolRow: r => renderer.isPoolRow(r),
    pct: i18n.pct,
    lineColor: r => renderer.lineColor(r),
    bjDate: i18n.bjDate, flip,
    details: () => renderer.details(),
    readSamples: state.readSamples,
  })

  shell.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      if (popover.isMenuOpen()) { e.stopPropagation(); popover.closeMenu(); menuBtn.focus({ preventScroll: true }); return }
      if (st.open) { e.stopPropagation(); setOpen(false); chevBtn.focus({ preventScroll: true }) }
    }
  })
  barToggle.onclick = () => {
    if (st.open && st.extra === "分析") { st.extra = ""; syncHead(); renderer.details(); return }
    setOpen(!st.open)
  }
  modePill.onclick = () => flip()
  chevBtn.onclick = () => setOpen(!st.open)

  let lastHostLang = String(doc.documentElement.lang || "")
  const mode = new win.MutationObserver(() => {
    syncTheme()
    const nextLang = String(doc.documentElement.lang || "")
    if (nextLang !== lastHostLang) {
      lastHostLang = nextLang
      if (st.langPref === "auto") {
        syncHead()
        renderer.renderBar()
        if (st.open) renderer.details()
        if (popover.isMenuOpen()) { popover.renderMenu(); popover.positionMenu() }
      }
    }
  })
  mode.observe(doc.documentElement, { attributes: true, attributeFilter: ["class", "lang"] })
  const timer = win.setInterval(() => {
    syncHead()
    if (st.open) renderer.details()
    scheduleRolloverRefresh()
    bar.querySelectorAll(".item").forEach(el => { const r = st.rows[Number(el.dataset.index)]; if (r) el.title = renderer.accessible(r) })
  }, 60000)

  syncTheme()
  syncOpen()
  return {
    update(p, s, u, ex) {
      try {
        if (u !== undefined) st.usageData = u
        if (ex !== undefined) applyExtraData(ex)
        const fresh = jadeRows(Array.isArray(p) ? p : [], Array.isArray(s) ? s : [])
        st.rows = restoreRows(fresh, rememberRows(fresh))
        sample()
        renderer.renderBar()
        if (st.open) renderer.details()
        if (popover.isMenuOpen()) { popover.renderMenu(); popover.positionMenu() }
        scheduleRolloverRefresh()
        syncTheme()
      } catch {}
    },
    setOpen,
    dispose() {
      mode.disconnect()
      popover.dispose()
      renderer.dispose()
      win.clearTimeout(autoRefreshTimer)
      autoRefreshTimer = null
      win.clearTimeout(syncedFlashTimer)
      syncedFlashTimer = null
      win.clearTimeout(headFlashTimer)
      headFlashTimer = null
      win.clearInterval(timer)
      root.replaceChildren()
    },
  }
}
