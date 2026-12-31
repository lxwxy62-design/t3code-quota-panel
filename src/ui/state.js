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
