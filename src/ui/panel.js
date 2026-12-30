function jadeMount(host, refresh, usage, opts={}) {
  const doc = host.ownerDocument, win = doc.defaultView
  const langKey = "t3.jadeQuota.lang.v1"
  const normalizeLangPref = v => (v === "en" || v === "zh") ? v : "auto"
  const detectHostIsEn = () => {
    if (typeof opts.t === "function") {
      try { return opts.t("中", "E") === "E" } catch {}
    }
    try {
      const lang = String(doc.documentElement.lang || (win.navigator && win.navigator.language) || "zh").toLowerCase()
      return lang.startsWith("en")
    } catch { return false }
  }
  const persist = opts.persist !== false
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
  let langPref = normalizeLangPref(store.get(langKey))
  const isEnNow = () => langPref === "en" ? true : (langPref === "zh" ? false : detectHostIsEn())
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
  const root = host.shadowRoot || host.attachShadow({mode:"open"})
  root.replaceChildren()
  const agUid = "jadeAg" + (jadeMount._seq = (jadeMount._seq || 0) + 1)
  const { node, svgEl, svgPaths, jadeIcon, nextId } = jadeCreateIconHelpers(doc, agUid)
  node(root, "style", "", JADE_PANEL_CSS)
  const shell = node(root, "div", "shell")
  const bar = node(shell, "div", "bar")
  bar.setAttribute("role", "region")
  bar.setAttribute("aria-label", tr("额度摘要", "Quota summary"))
  const barHead = node(bar, "div", "bar-head")
  const barToggle = node(barHead, "button", "bar-toggle")
  barToggle.type = "button"
  const backIcon = svgPaths(barToggle, "back-icon", ["M19 12H5", "m12 19-7-7 7-7"], 12, 2)
  backIcon.setAttribute("hidden", "")
  const healthDot = node(barToggle, "span", "health-dot")
  healthDot.hidden = true
  const barTitle = node(barToggle, "span", "bar-title", tr("额度", "Quota"))
  const headActions = node(barHead, "div", "head-actions")
  const menuId = agUid + "_menu"
  const menuBtn = node(headActions, "button", "icon-act menu-btn")
  menuBtn.type = "button"
  menuBtn.setAttribute("popovertarget", menuId)
  menuBtn.setAttribute("aria-expanded", "false")
  menuBtn.title = tr("更多", "More")
  menuBtn.setAttribute("aria-label", tr("更多", "More"))
  const menuSvg = svgEl("svg", {viewBox:"0 0 24 24", width:13.5, height:13.5, fill:"currentColor", "aria-hidden":"true"})
  menuSvg.append(svgEl("circle", {cx:5, cy:12, r:1.55}), svgEl("circle", {cx:12, cy:12, r:1.55}), svgEl("circle", {cx:19, cy:12, r:1.55}))
  menuBtn.append(menuSvg)
  const morePop = node(headActions, "div", "more-pop")
  morePop.id = menuId
  morePop.setAttribute("popover", "auto")
  morePop.setAttribute("aria-label", tr("额度操作与显示项", "Quota actions and visibility"))
  const hasPopoverApi = typeof morePop.showPopover === "function"
  const isMenuOpen = () => {
    try { return morePop.matches(":popover-open") } catch { return morePop.classList.contains(":popover-open") }
  }
  const closeMenu = () => {
    try {
      if (hasPopoverApi && isMenuOpen()) morePop.hidePopover()
      else morePop.classList.remove(":popover-open")
    } catch {}
  }
  const chevBtn = node(headActions, "button", "icon-act chev-btn")
  chevBtn.type = "button"
  svgPaths(chevBtn, "chev-icon", ["m6 9 6 6 6-6"], 13, 2)
  const itemsWrap = node(bar, "div", "bar-items")
  const drawer = node(shell, "div", "drawer")
  const body = node(drawer, "div", "body")

  const hiddenKey = "t3.jadeQuota.hidden.v1"
  const hiddenChannelsKey = "t3.jadeQuota.hiddenChannels.v1"
  const hideZeroKey = "t3.jadeQuota.hideZero.v2"
  const showAuxKey = "t3.jadeQuota.showAux.v3"
  const summaryStyleKey = "t3.jadeQuota.summaryStyle.v2"
  const openKey = "t3.jadeQuota.open.v2"

  let hidden = []
  try {
    const a = JSON.parse(store.get(hiddenKey))
    if (Array.isArray(a)) hidden = a.map(x => jadeDisplayName("", x))
  } catch {}
  let hiddenChannels = []
  try {
    const hc = JSON.parse(store.get(hiddenChannelsKey))
    if (Array.isArray(hc)) hiddenChannels = hc.map(x => String(x || "").trim()).filter(Boolean)
  } catch {}
  let hideZero = store.get(hideZeroKey) !== "0"
  let showAux = store.get(showAuxKey) !== "0"
  let summaryStyle = store.get(summaryStyleKey) === "ring" ? "ring" : "bar"
  let open = typeof opts.open === "boolean" ? opts.open : store.get(openKey) === "1"
  let compactBar = false
  let refreshingNow = false
  let lastRefreshErr = ""
  const remainingKey = "jade.remaining.v2"
  let extra = "", hours = 24, usageData = null, extraData = null, remaining = store.get(remainingKey) !== "0"
  const RESET_GRACE_MS = 300000
  const ROLLOVER_AUTO_MIN_MS = 15000
  const ROLLOVER_AUTO_MAX_MS = 1800000
  const autoRefreshedResets = new Set()
  let autoRefreshTimer = null
  let syncedFlashUntil = 0
  let syncedFlashTimer = null
  const expandedAux = new Set()
  const expandedCarriers = new Set()
  const histKey = "jade.history.v1."+(opts.scope||"local")
  const lastGoodKey = "jade.lastGood.v1."+(opts.scope||"local")
  const health = node(drawer,"button","note health-err")
  health.type="button"
  health.setAttribute("role","status")
  health.hidden=true
  health.onclick=()=>runRefresh(false)
  const chFilterKey = (r, ch) => r.key + "::" + ch.id
  const isChHidden = (r, ch) => ch.primary ? false : (hiddenChannels.includes(chFilterKey(r, ch)) || (ch.auxiliary === true && !showAux))
  const emitPrefs = (patch) => {
    if (typeof opts.onPrefsChange === "function") {
      try { opts.onPrefsChange({ hidden: [...hidden], hiddenChannels: [...hiddenChannels], ...(patch || {}) }) } catch {}
    }
  }
  const visibleRows = () => {
    const out = []
    for (const r of rows) {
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
  const stripOfficial = s => String(s || "").replace(/^官方(\s*·\s*)?/, "").replace(/^Official(\s*·\s*)?/i, "").trim()
  const groupStale = r => !!(r.cached || !Number.isFinite(r.stamp) || Date.now() - r.stamp > 3600000 || r.incomplete)
  const pastResetOverGrace = r => jadePrimaryItems(r).some(w => Number.isFinite(w.reset) && Date.now() - w.reset > RESET_GRACE_MS)
  const stale = r => groupStale(r) || pastResetOverGrace(r)
  const peak = r => {
    const prim = jadePrimaryItems(r)
    const nonBal = prim.filter(it => !jadeIsBalanceItem(it))
    const pool = nonBal.length ? nonBal : prim
    return pool.find(w => w.value === r.value) || pool.slice().sort((a, b) => b.value - a.value)[0]
  }
  function countdown(reset){
    if(!Number.isFinite(reset))return tr("未提供重置时间","No reset time")
    const diffMs = reset - Date.now()
    if(diffMs <= 0)return -diffMs <= RESET_GRACE_MS ? tr("周期刚重置，同步中","Just reset, syncing") : tr("已过重置时间，待刷新","Past reset — due")
    const min=Math.ceil(diffMs/60000)
    const d=Math.floor(min/1440), hr=Math.floor(min%1440/60), m=min%60
    if(d>0)return tr("距重置 "+d+"天"+(hr?" "+hr+"小时":""), "Resets in "+d+"d"+(hr?" "+hr+"h":""))
    if(hr>0)return tr("距重置 "+hr+"小时"+(m?" "+m+"分":""), "Resets in "+hr+"h"+(m?" "+m+"m":""))
    return tr("距重置 "+m+"分", "Resets in "+m+"m")
  }
  function compactCountdown(reset){
    if(!Number.isFinite(reset))return ""
    const min=Math.ceil((reset-Date.now())/60000)
    if(min<=30)return ""
    const d=Math.floor(min/1440), hr=Math.floor(min%1440/60), m=min%60
    if(d>0)return hr>0?tr("剩 "+d+"天"+hr+"h",d+"d "+hr+"h"):tr("剩 "+d+"天",d+"d left")
    if(hr>0)return m>0?tr("剩 "+hr+"h"+m+"m",hr+"h "+m+"m"):tr("剩 "+hr+"小时",hr+"h left")
    return tr("剩 "+m+"分",m+"m left")
  }
  function readSamples(){
    try{
      const h=JSON.parse(store.get(histKey)||"[]")
      if(Array.isArray(h))return h.filter(p=>Array.isArray(p)&&p[0]>=Date.now()-604800000&&Array.isArray(p[1]))
    }catch{}
    return []
  }
  function rememberRows(fresh){
    let cache={}
    try{
      const parsed=JSON.parse(store.get(lastGoodKey)||"{}")
      if(parsed&&typeof parsed==="object"&&!Array.isArray(parsed))cache=parsed
    }catch{}
    const now=Date.now()
    let changed=false
    for(const r of fresh){
      if(r.cached||r.incomplete||!r.items.length)continue
      if(!Number.isFinite(r.stamp)||now-r.stamp>3600000)continue
      cache[r.key]={name:r.name,plan:r.plan,value:r.value,stamp:r.stamp,items:r.items,channels:Array.isArray(r.channels)?r.channels:null}
      changed=true
    }
    for(const k of Object.keys(cache)){
      const c=cache[k]
      if(!c||!Array.isArray(c.items)||!c.items.length||!Number.isFinite(c.stamp)||now-c.stamp>86400000){
        delete cache[k]
        changed=true
      }
    }
    if(changed){try{store.set(lastGoodKey,JSON.stringify(cache))}catch{}}
    return cache
  }
  function restoreRows(fresh,cache){
    const now=Date.now()
    return fresh.map(r=>{
      if(r.items.length)return r
      const c=cache[r.key]
      if(!c||!Array.isArray(c.items)||!c.items.length||!Number.isFinite(c.stamp)||now-c.stamp>86400000)return r
      const items=c.items.map(w=>({...w,reset:Number.isFinite(w.reset)?w.reset:NaN}))
      const channels=Array.isArray(c.channels)?c.channels.map(ch=>({...ch,items:(ch.items||[]).map(w=>({...w,reset:Number.isFinite(w.reset)?w.reset:NaN}))})):r.channels
      const restored={...r,items,channels,plan:r.plan||c.plan||"",stamp:c.stamp,cached:true}
      const prim=jadePrimaryItems(restored)
      const pctItems=prim.filter(it=>!jadeIsBalanceItem(it))
      const valSource=pctItems.length?pctItems:prim
      restored.value=valSource.length?Math.max(...valSource.map(x=>x.value)):null
      return restored
    })
  }
  function sample(){
    const now=Date.now(),h=readSamples()
    const vals=rows.filter(r=>r.items.length&&!stale(r)).map(r=>[r.key,r.value,r.stamp])
    if(!vals.length||JSON.stringify(vals)===JSON.stringify(h.at(-1)?.[1]))return
    if(Math.floor(h.at(-1)?.[0]/600000)===Math.floor(now/600000))h.pop()
    h.push([now,vals])
    store.set(histKey,JSON.stringify(h.slice(-1009)))
  }
  function flip(){
    remaining=!remaining
    store.set(remainingKey,remaining?"1":"0")
    renderBar()
    details()
  }
  function accessible(r){
    const w=peak(r)
    const note = r.cached ? tr(" · 显示上次成功读数"," · last known") : stale(r) ? tr(" · 需刷新"," · stale") : ""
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
    return rowLabel(r)+(cleanPl?" · "+cleanPl:"")+(w?" · "+trFullLabel(w)+" · "+tr("已用 ","Used ")+pct(w.value)+" · "+tr("剩余 ","Left ")+pct(100-w.value)+" · "+countdown(w.reset):tr(" · 暂不可用"," · Unavailable"))+note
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
  const parseBalanceSpec = raw => {
    const s = String(raw || "").trim()
    const m = /^([$¥])?\s*(-?\d+(?:\.\d+)?)$/.exec(s)
    if (!m) return null
    const num = Number(m[2])
    if (!Number.isFinite(num)) return null
    return { unit: m[1] || "", num }
  }
  const compactBalanceText = raw => {
    const spec = parseBalanceSpec(raw)
    if (!spec) return String(raw || "").trim()
    const n = spec.num
    if (!spec.unit) {
      if (n >= 10000) return (n / 1000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, "") + "k"
      if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, "") + "k"
      return Math.abs(n - Math.round(n)) < 0.05 ? String(Math.round(n)) : n.toFixed(1)
    }
    if (n >= 1000) return spec.unit + (n / 1000).toFixed(1).replace(/\.0$/, "") + "k"
    return spec.unit + (Math.abs(n - Math.round(n)) < 0.05 ? String(Math.round(n)) : n.toFixed(1))
  }
  const balanceSeverity = (raw, slug, usedPct=0) => {
    if (usedPct >= 100) return "empty"
    const spec = parseBalanceSpec(raw)
    if (!spec) return "ok"
    if (spec.num <= 0) return "empty"
    const meta = slug ? extraData?.history?.relayMeta?.[slug] : null
    const defWarn = spec.unit === "$" ? 5 : (spec.unit === "¥" ? 20 : 500)
    const defHot = spec.unit === "$" ? 1 : (spec.unit === "¥" ? 5 : 100)
    const warnBelow = Number.isFinite(Number(meta?.warnBelow)) ? Number(meta.warnBelow) : defWarn
    const hotBelow = Number.isFinite(Number(meta?.hotBelow)) ? Number(meta.hotBelow) : defHot
    if (hotBelow >= 0 && spec.num < hotBelow) return "hot"
    if (warnBelow >= 0 && spec.num < warnBelow) return "warn"
    return "ok"
  }
  const cappedRatio = w => {
    const m = /^额度\s+(.+)$/.exec(String(w?.label || ""))
    return m ? m[1] : null
  }
  const isPoolRow = r => r.items.length === 1 && (!!balanceAmount(r.items[0]) || !!spentAmount(r.items[0]) || isUnlimited(r.items[0]))
  let rows = []
  let selected = -1
  const reduced = win.matchMedia("(prefers-reduced-motion: reduce)")
  const levels = new Map()
  shell.addEventListener("keydown", e => {
    if(e.key === "Escape"){
      if(isMenuOpen()){
        e.stopPropagation()
        closeMenu()
        menuBtn.focus({preventScroll:true})
        return
      }
      if(open){
        e.stopPropagation()
        setOpen(false)
        chevBtn.focus({preventScroll:true})
      }
    }
  })

  const toneVar = (v, key, driver="", name="") => {
    if (v == null || (!remaining && v === 0)) return "var(--tone-zero)"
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
  const isRowHidden = r => hidden.includes(r.key) || hidden.includes(r.name) || (r.key === "balances" && hidden.includes("Balances")) || (!!r.plan && hidden.includes(r.name + " " + r.plan))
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
  const pct = v => v === null || !Number.isFinite(v) ? "—" : v === 0 ? "0%" : v > 0 && v < 0.1 ? "<0.1%" : Number(v.toFixed(1)) + "%"
  const display = v=>remaining&&v!=null?Math.round((100-v)*1000)/1000:v
  const levelClass = v => v >= 90 ? "hot" : v >= 70 ? "warn" : (!remaining && v === 0) ? "zero" : v == null ? "none" : ""
  const isZeroPlaceholder = w => !jadeIsDistinctPoolWindow(w) && !balanceAmount(w) && !cappedRatio(w) && w.value === 0 && !Number.isFinite(w.reset)
  const bjDate = t => new Date(t + 28800000).toISOString().slice(5, 16).replace("T", " ").replace("-", "/")
  const bjTime = t => new Date(t + 28800000).toISOString().slice(11, 16)
  const { fmtSimpleNum, fmtCommaNum, matchRelaySlug, advice, trends } = jadeCreateTrendsModule({
    tr, trPlan, trPeriod, stripOfficial,
    node, svgEl, svgPaths, jadeIcon, nextId,
    body, agUid,
    getHours: () => hours,
    setHours: (n) => { hours = n },
    getRemaining: () => remaining,
    getUsageData: () => usageData,
    getExtraData: () => extraData,
    getRows: () => rows,
    selectTargetKey: (key) => {
      const idx = rows.findIndex(x => x.key === key)
      extra = ""
      selected = idx
      syncHead()
      details()
    },
    visibleRows, stale, isPoolRow, balanceAmount, peak, countdown, pct, lineColor, bjDate, flip, details, readSamples,
  })
  const isNearReset = reset => Number.isFinite(reset) && reset > Date.now() && reset - Date.now() <= 1800000
  function compactReset(reset) {
    if (!Number.isFinite(reset)) return "—"
    const now = Date.now()
    if (reset <= now) return now - reset <= RESET_GRACE_MS ? tr("重置中", "Resetting") : tr("待刷新", "Due")
    if (reset - now <= 1800000) {
      const m = Math.max(1, Math.ceil((reset - now) / 60000))
      return tr("剩 " + m + " 分", m + "m left")
    }
    const stamp = bjDate(reset)
    const days = Math.floor((reset + 28800000) / 86400000) - Math.floor((now + 28800000) / 86400000)
    if (days === 0) return stamp.slice(6)
    if (days === 1) return tr("明 ", "Tmr ") + stamp.slice(6)
    if (days >= 2 && days < 7) {
      const wd = new Date(reset + 28800000).getUTCDay()
      return tr("周" + "日一二三四五六"[wd] + " ", ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][wd] + " ") + stamp.slice(6)
    }
    return stamp.slice(0, 5)
  }

  function syncTheme() {
    host.toggleAttribute("night", doc.documentElement.classList.contains("dark") || !!host.closest(".dark"))
  }

  function latestStamp() {
    const healthTs = Number(extraData?.health?.statusAt)
    if (Number.isFinite(healthTs) && healthTs > 0) return healthTs
    const syncTs = Number(extraData?.lastSyncAt)
    if (Number.isFinite(syncTs) && syncTs > 0) return syncTs
    const stamps = rows.map(r => r.stamp).filter(Number.isFinite)
    return stamps.length ? Math.max(...stamps) : NaN
  }

  function syncHead() {
    const inAnalysis = open && extra === "分析"
    barTitle.textContent = tr("额度", "Quota")
    bar.setAttribute("aria-label", tr("额度摘要", "Quota summary"))
    morePop.setAttribute("aria-label", tr("额度操作与显示项", "Quota actions and visibility"))
    menuBtn.title = tr("更多", "More")
    menuBtn.setAttribute("aria-label", tr("更多", "More"))
    backIcon.toggleAttribute("hidden", !inAnalysis)
    chevBtn.setAttribute("aria-expanded", String(open))
    chevBtn.setAttribute("aria-label", open ? tr("收起额度", "Collapse quota") : tr("展开额度", "Expand quota"))
    chevBtn.title = open ? tr("收起额度", "Collapse quota") : tr("展开额度", "Expand quota")
    barToggle.setAttribute("aria-expanded", String(open))
    barToggle.title = inAnalysis ? tr("返回明细", "Back to details") : chevBtn.title
    menuBtn.setAttribute("aria-expanded", String(isMenuOpen()))
    const vRows = visibleRows()
    const hasStaleVisible = vRows.some(r => !r.items.length || stale(r))
    const warn = !!(lastRefreshErr || hasStaleVisible)
    if (warn) {
      healthDot.hidden = false
      healthDot.className = "health-dot warn"
      healthDot.title = lastRefreshErr
        ? lastRefreshErr
        : tr("部分显示来源数据偏旧，可点击刷新", "Some visible sources are stale — refresh")
    } else {
      healthDot.hidden = true
      healthDot.title = ""
    }
  }

  function restoreAllVisible() {
    hidden = []
    hiddenChannels = []
    showAux = true
    store.set(hiddenKey, JSON.stringify(hidden))
    store.set(hiddenChannelsKey, JSON.stringify(hiddenChannels))
    store.set(showAuxKey, "1")
    emitPrefs({ showAux: true })
    renderBar()
    if (open) details()
    if (isMenuOpen()) renderMenu()
  }

  function renderMenu() {
    morePop.replaceChildren()
    const lastTs = latestStamp()
    function addAction(iconPaths, labelText, endText, onClick, optsAct={}) {
      const btn = node(morePop, "button", "pop-item")
      btn.type = "button"
      if (optsAct.disabled) btn.disabled = true
      if (iconPaths) svgPaths(btn, "", iconPaths, 12.5, 1.8)
      node(btn, "span", "", labelText)
      if (endText) node(btn, "span", "pop-item-end", endText)
      btn.onclick = () => onClick(btn)
      return btn
    }
    addAction(
      ["M3 17l5-5 4 4 7-8", "M16 8h3v3"],
      extra === "分析" ? tr("返回明细", "Back to details") : tr("趋势分析", "Trends & advice"),
      "",
      () => {
        extra = extra === "分析" ? "" : "分析"
        closeMenu()
        if (!open) setOpen(true)
        else { syncHead(); details() }
      }
    )
    addAction(
      ["M4 7h11", "M4 12h7", "M4 17h16", "m18 5 3 3-3 3"],
      remaining ? tr("显示剩余", "Showing Left") : tr("显示已用", "Showing Used"),
      remaining ? tr("切已用", "→ Used") : tr("切剩余", "→ Left"),
      () => {
        flip()
        renderMenu()
      }
    )
    addAction(
      ["M21 12a9 9 0 1 1-2.64-6.36", "M21 3v6h-6"],
      refreshingNow ? tr("正在刷新…", "Refreshing…") : tr("立即刷新", "Refresh"),
      "",
      () => {
        closeMenu()
        runRefresh()
      },
      { disabled: refreshingNow }
    )
    addAction(
      ["M5 20V14", "M10 20V8", "M15 20V11", "M20 20V5"],
      tr("打开用量页", "Usage page"),
      "↗",
      () => {
        closeMenu()
        usage()
      }
    )
    addAction(
      summaryStyle === "ring"
        ? ["M12 3a9 9 0 1 0 9 9", "M12 3a9 9 0 0 1 9 9"]
        : ["M4 8h16", "M4 16h11"],
      summaryStyle === "ring" ? tr("摘要圆环", "Ring summary") : tr("摘要横条", "Bar summary"),
      summaryStyle === "ring" ? tr("切横条", "→ Bars") : tr("切圆环", "→ Rings"),
      () => {
        toggleSummaryStyle()
        renderMenu()
      }
    )
    addAction(
      ["M5 8l6 6", "M4 14l6-6 2-3", "M2 5h12", "M7 2h1", "M22 22l-5-10-5 10", "M14 18h6"],
      tr("语言", "Language"),
      langPref === "auto" ? tr("切 EN", "→ ZH") : tr("跟随 T3", "→ Auto"),
      () => {
        cycleLangPref()
        renderMenu()
      }
    )

    const appendMenuFoot = () => {
      if (!Number.isFinite(lastTs)) return
      const foot = node(morePop, "div", "pop-foot")
      node(foot, "span", "", tr("更新于 " + bjTime(lastTs), "Updated " + bjTime(lastTs)))
    }
    if (!rows.length) { appendMenuFoot(); return }
    const sep = doc.createElement("hr")
    sep.className = "pop-sep"
    sep.setAttribute("aria-hidden", "true")
    morePop.append(sep)
    const pHead = node(morePop, "div", "pop-head")
    node(pHead, "span", "", tr("显示项目", "Visible items"))
    const anyHidden = hidden.length > 0 || hiddenChannels.some(k => !k.endsWith("::gemini")) || !showAux
    if (anyHidden) {
      const rst = node(pHead, "button", "pop-reset", tr("全选", "All"))
      rst.type = "button"
      rst.onclick = () => restoreAllVisible()
    }
    const nameCounts = new Map()
    for (const r of rows) nameCounts.set(r.name, (nameCounts.get(r.name) || 0) + 1)
    for (const r of rows) {
      const cleanPl = stripOfficial(trPlan(r.plan))
      const baseDisp = rowLabel(r)
      const toggleLabel = (nameCounts.get(r.name) || 0) > 1 && cleanPl ? baseDisp + " " + cleanPl : baseDisp
      const rowChecked = !isRowHidden(r)
      const lbl = node(morePop, "label", "pop-chk")
      const inp = node(lbl, "input", "")
      inp.type = "checkbox"
      inp.checked = rowChecked
      inp.setAttribute("aria-label", toggleLabel)
      const dot = node(lbl, "span", "pop-dot")
      dot.style.setProperty("--dot", lineColor(r))
      jadeIcon(lbl, r.key, r.name, r.driver, 12)
      node(lbl, "span", "pop-chk-lbl", toggleLabel)
      inp.onchange = () => {
        if (inp.checked) {
          hidden = hidden.filter(x => x !== toggleLabel && x !== r.name && x !== r.key)
        } else {
          hidden = [...new Set([...hidden, toggleLabel])]
        }
        store.set(hiddenKey, JSON.stringify(hidden))
        emitPrefs()
        renderBar()
        if (open) details()
        renderMenu()
      }
      if (Array.isArray(r.channels) && r.channels.length) {
        for (const ch of r.channels) {
          if (ch.primary) continue
          const ck = chFilterKey(r, ch)
          const subLbl = node(morePop, "label", "pop-chk pop-sub")
          const subInp = node(subLbl, "input", "")
          subInp.type = "checkbox"
          subInp.checked = ch.auxiliary ? (rowChecked && showAux && !hiddenChannels.includes(ck)) : (rowChecked && !isChHidden(r, ch))
          subInp.setAttribute("aria-label", baseDisp + " " + ch.name)
          jadeIcon(subLbl, ch.brand || ch.id, ch.name, ch.brand || ch.id, 11)
          node(subLbl, "span", "pop-chk-lbl", ch.name)
          if (ch.auxiliary) node(subLbl, "span", "pop-chk-tag", tr("附带", "Extra"))
          subInp.onchange = () => {
            const patch = {}
            if (ch.auxiliary) {
              hiddenChannels = hiddenChannels.filter(x => x !== ck)
              if (subInp.checked) {
                if (isRowHidden(r)) {
                  hidden = hidden.filter(x => x !== toggleLabel && x !== r.name && x !== r.key)
                  store.set(hiddenKey, JSON.stringify(hidden))
                }
                showAux = true
                store.set(showAuxKey, "1")
                patch.showAux = true
              } else {
                showAux = false
                store.set(showAuxKey, "0")
                patch.showAux = false
              }
            } else if (subInp.checked) {
              hiddenChannels = hiddenChannels.filter(x => x !== ck)
              if (isRowHidden(r)) {
                hidden = hidden.filter(x => x !== toggleLabel && x !== r.name && x !== r.key)
                store.set(hiddenKey, JSON.stringify(hidden))
              }
            } else {
              hiddenChannels = [...new Set([...hiddenChannels, ck])]
            }
            store.set(hiddenChannelsKey, JSON.stringify(hiddenChannels))
            emitPrefs(patch)
            renderBar()
            if (open) details()
            renderMenu()
          }
        }
      }
    }
    appendMenuFoot()
  }

  function clampPopoverFallback() {
    try {
      if (win.CSS && typeof win.CSS.supports === "function" && win.CSS.supports("position-area", "block-end")) return
    } catch {}
    const rect = menuBtn.getBoundingClientRect()
    const pw = Math.min(218, (win.innerWidth || 320) - 16)
    const left = Math.max(8, Math.min((win.innerWidth || 320) - pw - 8, rect.right - pw))
    const spaceBelow = (win.innerHeight || 600) - rect.bottom - 10
    const ph = Math.min(morePop.scrollHeight || 220, 380)
    const top = spaceBelow >= Math.min(ph, 180) ? rect.bottom + 4 : Math.max(8, rect.top - ph - 4)
    morePop.style.left = Math.round(left) + "px"
    morePop.style.top = Math.round(top) + "px"
  }

  morePop.addEventListener("toggle", ev => {
    const isNowOpen = ev && ev.newState === "open"
    menuBtn.setAttribute("aria-expanded", String(isNowOpen))
    if (isNowOpen) {
      renderMenu()
      clampPopoverFallback()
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
        clampPopoverFallback()
      }
    })
    onDocPointerDown = ev => {
      if (!morePop.classList.contains(":popover-open")) return
      const path = ev.composedPath ? ev.composedPath() : []
      if (!path.includes(morePop) && !path.includes(menuBtn)) {
        morePop.classList.remove(":popover-open")
        menuBtn.setAttribute("aria-expanded", "false")
      }
    }
    doc.addEventListener("pointerdown", onDocPointerDown)
  }

  function toggleSummaryStyle() {
    summaryStyle = summaryStyle === "ring" ? "bar" : "ring"
    store.set(summaryStyleKey, summaryStyle)
    emitPrefs({ summaryStyle })
    renderBar()
  }

  function cycleLangPref() {
    langPref = langPref === "auto" ? (isEnNow() ? "zh" : "en") : "auto"
    store.set(langKey, langPref)
    emitPrefs({ langPref })
    syncHead()
    renderBar()
    if (open) details()
  }

  function syncOpen() {
    shell.dataset.open = String(open)
    shell.dataset.compact = String(compactBar)
    shell.dataset.summary = summaryStyle
    drawer.hidden = !open
    syncHead()
    Array.from(itemsWrap.querySelectorAll(".item")).forEach(el => {
      el.classList.toggle("active", open && Number(el.dataset.index) === selected)
    })
  }

  function setOpen(next) {
    const keyboard = root.activeElement?.matches(":focus-visible")
    if(!next)extra=""
    const before = shell.offsetHeight
    open = Boolean(next)
    store.set(openKey, open ? "1" : "0")
    if (!open) {
      selected = -1
    }
    syncOpen()
    if (open) details()
    if(keyboard) chevBtn.focus({preventScroll:true})
    if(!reduced.matches && before!==shell.offsetHeight){
      shell.getAnimations().forEach(a=>a.cancel())
      shell.animate([{height:before+"px",overflow:"clip"},{height:shell.offsetHeight+"px",overflow:"clip"}],{duration:160,easing:"ease-out"})
    }
  }

  barToggle.onclick = () => {
    if (open && extra === "分析") {
      extra = ""
      syncHead()
      details()
      return
    }
    selected = -1
    setOpen(!open)
  }
  chevBtn.onclick = () => { selected = -1; setOpen(!open) }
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
          autoRefreshTimer = win.setTimeout(() => {
            autoRefreshTimer = null
            runRefresh(true)
          }, 0)
          return
        }
      }
    }
  }
  async function runRefresh(silent = false) {
    if (refreshingNow) return
    refreshingNow = true
    if (!silent) lastRefreshErr = ""
    syncHead()
    if (open) details()
    try {
      await refresh()
      health.hidden = true
      lastRefreshErr = ""
      if (!silent) {
        syncedFlashUntil = Date.now() + 2200
        win.clearTimeout(syncedFlashTimer)
        syncedFlashTimer = win.setTimeout(() => {
          syncedFlashTimer = null
          syncedFlashUntil = 0
          if (open) details()
        }, 2250)
      }
    } catch {
      if (!silent) {
        lastRefreshErr = tr("刷新失败，点击重试","Refresh failed, click to retry")
        health.hidden = false
        health.textContent = lastRefreshErr
      }
    } finally {
      refreshingNow = false
      syncHead()
      if (open) details()
      if (isMenuOpen()) renderMenu()
    }
  }

  function details() {
    body.replaceChildren()
    syncHead()

    if (!rows.length) {
      node(body, "p", "empty-msg", tr("额度暂不可用","Quota unavailable"))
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

    if(extra==="分析"){advice();trends();return}
    for(const r of vRows.filter(r=>r.value>=90&&!stale(r)&&!isPoolRow(r))){
      const pk=peak(r)
      if(!pk)continue
      const alertBox=node(body,"div","note urgent")
      svgPaths(alertBox,"urgent-icon",["M12 9v4","M12 17h.01","M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"],12,1.9)
      node(alertBox,"span","urgent-text",r.name+" "+trPeriod(pk.label)+tr(" 剩 "," ")+pct(100-r.value)+tr(" · "," left · ")+countdown(pk.reset))
    }
    const groups = node(body, "div", "groups")
    for (const [index, r] of vRows.entries()) {
      const origIndex = rows.findIndex(x => x.key === r.key)
      const isSel = selected >= 0 && (selected === origIndex || selected === index)
      const group = node(groups, "section", "group" + (isSel ? " selected" : ""))
      if (isSel) group.style.setProperty("--group-accent", lineColor(r))
      const head = node(group, "div", "group-head")
      jadeIcon(head, r.key, r.name, r.driver)
      node(head, "span", "group-name", rowLabel(r))
      const cleanPl = stripOfficial(trPlan(r.plan))
      if (cleanPl) {
        const pl = node(head, "span", "plan", cleanPl)
        pl.title = r.name + " · " + cleanPl
      }
      const multiAccWin = r.items.find(w => Array.isArray(w.accounts) && w.accounts.length > 1)
      if (multiAccWin) {
        const badge = node(head, "span", "acc-badge", tr(multiAccWin.accounts.length + " 账号", multiAccWin.accounts.length + " accts"))
        badge.title = multiAccWin.accounts.map(a =>
          (a.name || a.id) + (a.plan ? " (" + a.plan + ")" : "") + tr(": 已用 ", ": used ") + pct(a.usedPercent) + (a.resetsAt ? " · " + countdown(Date.parse(a.resetsAt)) : "")
        ).join("\n")
      }
      if (!r.items.length) {
        node(head, "span", "badge", tr("暂不可用","Unavailable"))
      } else if (groupStale(r)) {
        const dot = node(head, "span", "stale-dot")
        dot.title = r.cached ? tr("额度接口暂不可用，显示 " + bjTime(r.stamp) + " 的上次成功读数", "Source unavailable; showing last reading from " + bjTime(r.stamp)) : tr("数据偏旧或采集异常，请刷新", "Data stale or missing — refresh")
        dot.setAttribute("aria-label", dot.title)
      }

      const activeItems = r.items.filter(w => !isZeroPlaceholder(w))
      const visibleItems = hideZero && activeItems.length > 0 ? activeItems : r.items

      if (!r.items.length) {
        node(group, "div", "group-empty", tr("当前未返回额度数据","No quota windows returned"))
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
        const bal = balanceAmount(w)
        if (!bal) return false
        const burn = balanceBurn(w)
        const sev = balanceSeverity(bal, relaySlugHint, w.value)
        const emptyPool = sev === "empty"
        const disp = fmtBalDisplay(bal)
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
        row.title = [rowLabel(r) + (chName !== r.name ? " · " + chName : ""), tr("可用余额 ", "Balance ") + disp.num + (unitLabel ? " " + unitLabel : ""), burnDisplay].filter(Boolean).join(" · ")
        return true
      }
      function renderWindowLine(container, w, barBrandKey, barDriver, barName, relayStatHint, isAux=false, relaySlugHint=null) {
        if (balanceAmount(w) || spentAmount(w) || isUnlimited(w)) {
          renderBalanceRow(container, w, barBrandKey, barDriver, barName, "", relayStatHint, relaySlugHint)
          return
        }
        const line = node(container, "div", "line")
        const cap = cappedRatio(w)
        const dispLabel = cap ? tr("额度", "Quota") : trPeriod(w.label)
        const lbl = node(line, "span", "label", dispLabel)
        lbl.title = cap ? tr("配额已用比例", "Quota usage ratio") : trFullLabel(w)
        const cls = isAux ? "" : levelClass(w.value)
        const track = node(line, "div", "track")
        const shown=display(w.value)
        const fill = node(track, "div", "fill" + (shown > 0 ? " nonzero" : ""))
        fill.style.setProperty("--level", String(shown))
        fill.style.setProperty("--tone", isAux ? "var(--bar-claude)" : toneVar(w.value, barBrandKey, barDriver, barName))
        const barKind = jadeBrandKind(barBrandKey, barDriver, barName)
        if (!isAux && w.value < 70 && (barKind === "antigravity" || barKind === "dsh")) {
          fill.style.setProperty("--tone-grad", barKind === "antigravity" ? "var(--grad-ag)" : "var(--grad-dsh)")
        }
        const id = JSON.stringify([r.key,barName,w.fullLabel,w.label])
        const prev = levels.get(id)
        levels.set(id,shown)
        if(prev!=null && prev!==shown && !reduced.matches){
          fill.animate([prev,shown].map(v=>({width:v>0?"max(8px,"+v+"%)":"0px"})),{duration:250,easing:"ease-out"})
        }
        const value=node(line, "button", "val" + (cls ? " " + cls : ""), pct(shown))
        value.onclick=flip
        value.title=tr("切换已用和剩余","Toggle used and remaining")

        const isUnusedPool = !Number.isFinite(w.reset) && w.value === 0 && jadeIsDistinctPoolWindow(w)
        const resetElapsed = Number.isFinite(w.reset) ? Date.now() - w.reset : NaN
        const isResetting = !isUnusedPool && !(cap && !Number.isFinite(w.reset)) && Number.isFinite(resetElapsed) && resetElapsed >= 0 && resetElapsed <= RESET_GRACE_MS
        const isPastDue = !isUnusedPool && !(cap && !Number.isFinite(w.reset)) && Number.isFinite(resetElapsed) && resetElapsed > RESET_GRACE_MS
        const stampText = cap && !Number.isFinite(w.reset) ? cap : (isUnusedPool ? tr("未消耗", "Unused") : compactReset(w.reset))
        const hoverCd = (!isAux && !isUnusedPool && !isResetting && !isPastDue && !(cap && !Number.isFinite(w.reset))) ? compactCountdown(w.reset) : ""
        let stamp
        if (isPastDue) {
          const justSynced = Date.now() < syncedFlashUntil
          stamp = node(line, "button", "stamp stamp-btn due" + (justSynced ? " synced" : ""), justSynced ? tr("已同步", "Synced") : stampText)
          stamp.type = "button"
          stamp.disabled = refreshingNow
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
          const full = new Date(w.reset).toLocaleString(isEnNow() ? "en-US" : "zh-CN", {timeZone:"Asia/Shanghai"}) + tr(" 北京时间重置", " UTC+8 reset")
          stamp.title = isPastDue
            ? full + " · " + countdown(w.reset) + tr("（点击刷新本地源；原生源可在 ⋯ → 打开用量页 同步）", " (click to refresh local feed; sync native limits via ⋯ → Usage page)")
            : full + " · " + countdown(w.reset)
          line.title = trFullLabel(w) + tr(" · 已用 ", " · Used ") + pct(w.value) + " · " + full + " · " + countdown(w.reset)
        } else if (isUnusedPool) {
          stamp.title = trFullLabel(w) + tr(" · 已用 0% · 尚未触发周期计时（100% 可用）", " · 0% used · cycle timer inactive (100% left)")
          line.title = stamp.title
        } else if (cap) {
          stamp.title = tr("剩余 / 总额：", "Left / Total: ") + cap
          line.title = tr("已用 ", "Used ") + pct(w.value) + tr(" · 剩余/总额 ", " · Left/Total ") + cap
        } else {
          line.title = trFullLabel(w) + tr(" · 已用 ", " · Used ") + pct(w.value)
        }
      }

      if (Array.isArray(r.channels) && r.channels.length) {
        const hasAuxLayout = r.channels.some(ch => ch.primary || ch.auxiliary)
        if (hasAuxLayout) {
          // Antigravity: primary pool lines sit directly under carrier head; extra pool folds behind a quiet pure-chevron toggle.
          const auxChannels = showAux ? r.channels.filter(c => c.auxiliary) : []
          for (const ch of auxChannels) {
            const auxKey = r.key + ":" + ch.id
            const isOpenAux = expandedAux.has(auxKey)
            const toggleBtn = node(head, "button", "aux-toggle-btn")
            toggleBtn.type = "button"
            toggleBtn.setAttribute("aria-expanded", String(isOpenAux))
            toggleBtn.setAttribute("aria-label", isOpenAux ? tr("收起 " + ch.name, "Collapse " + ch.name) : tr("展开 " + ch.name, "Expand " + ch.name))
            const tipParts = ch.items.map(w => trPeriod(w.label) + " " + (remaining ? tr("剩 ", "left ") : tr("用 ", "used ")) + pct(display(w.value)))
            toggleBtn.title = ch.name + " · " + tipParts.join(" · ") + tr(isOpenAux ? "（点击收起）" : "（点击展开）", isOpenAux ? " (click to collapse)" : " (click to expand)")
            svgPaths(toggleBtn, "aux-toggle-chev", ["m6 9 6 6 6-6"], 11.5, 2)
            toggleBtn.onclick = () => {
              if (expandedAux.has(auxKey)) expandedAux.delete(auxKey)
              else expandedAux.add(auxKey)
              details()
            }
          }
          for (const ch of r.channels.filter(c => !c.auxiliary)) {
            const chActive = ch.items.filter(w => !isZeroPlaceholder(w))
            const chVisible = hideZero && chActive.length > 0 ? chActive : ch.items
            const chBarBrand = ch.brand === "gemini" ? "antigravity" : ch.brand
            for (const w of chVisible) renderWindowLine(group, w, chBarBrand, chBarBrand, ch.name, null)
          }
          for (const ch of auxChannels) {
            const auxKey = r.key + ":" + ch.id
            if (!expandedAux.has(auxKey)) continue
            const auxBody = node(group, "div", "sub-aux-body")
            const auxHead = node(auxBody, "div", "aux-head")
            jadeIcon(auxHead, ch.brand || "claude", ch.name, ch.brand || "claude", 10.5)
            node(auxHead, "span", "sub-name", ch.name)
            const chBarBrand = ch.brand === "gemini" ? "antigravity" : ch.brand
            for (const w of ch.items) renderWindowLine(auxBody, w, chBarBrand, chBarBrand, ch.name, null, true)
          }
        } else {
          // Scheme A carrier tree (DSH etc.): 1.5px left guide rail, borderless quiet tags, single-row balance, auto-collapse > 4.
          const MAX_CH_VISIBLE = 4
          const isExp = expandedCarriers.has(r.key)
          const shownChannels = (!isExp && r.channels.length > MAX_CH_VISIBLE) ? r.channels.slice(0, MAX_CH_VISIBLE) : r.channels
          const carrierBrand = jadeBrandKind(r.key, r.driver, r.name)
          const subTree = node(group, "div", "sub-tree")
          for (const ch of shownChannels) {
            const chActive = ch.items.filter(w => !isZeroPlaceholder(w))
            const chVisible = hideZero && chActive.length > 0 ? chActive : ch.items
            const chBarBrand = carrierBrand === "dsh" ? "dsh" : (ch.brand === "gemini" ? "antigravity" : ch.brand)
            const chSlug = ch.items.some(it => !!balanceAmount(it))
              ? matchRelaySlug({ key: ch.id, plan: ch.name, name: ch.name })
              : null
            const chStat = chSlug ? extraData?.history?.relayStats?.[chSlug] : null
            if (chVisible.length === 1 && (balanceAmount(chVisible[0]) || spentAmount(chVisible[0]) || isUnlimited(chVisible[0]))) {
              renderBalanceRow(subTree, chVisible[0], ch.brand || ch.id, ch.brand || ch.id, ch.name, ch.tag, chStat, chSlug)
              continue
            }
            const sh = node(subTree, "div", "sub-head")
            jadeIcon(sh, ch.brand || ch.id, ch.name, ch.brand || ch.id, 12)
            const sn = node(sh, "span", "sub-name", ch.name)
            sn.title = ch.name
            for (const w of chVisible) {
              renderWindowLine(subTree, w, chBarBrand, chBarBrand, ch.name, chStat, false, chSlug)
            }
          }
          if (r.channels.length > MAX_CH_VISIBLE) {
            const hiddenCount = r.channels.length - MAX_CH_VISIBLE
            const moreBtn = node(subTree, "button", "more-ch-btn", isExp ? tr("收起", "Less") : tr("其余 " + hiddenCount + " 个渠道", hiddenCount + " more"))
            moreBtn.type = "button"
            svgPaths(moreBtn, "", [isExp ? "m18 15-6-6-6 6" : "m6 9 6 6 6-6"], 11, 1.9)
            moreBtn.onclick = () => {
              if (expandedCarriers.has(r.key)) expandedCarriers.delete(r.key)
              else expandedCarriers.add(r.key)
              details()
            }
          }
        }
      } else {
        const relaySlug = isPoolRow(r) ? matchRelaySlug(r) : null
        const relayStat = relaySlug ? extraData?.history?.relayStats?.[relaySlug] : null
        for (const w of visibleItems) {
          renderWindowLine(group, w, r.key, r.driver, r.name, relayStat, false, relaySlug)
        }
      }
    }
  }

  const previousPercent=new Map()
  function renderBar() {
    itemsWrap.replaceChildren()
    shell.classList.toggle("remaining",remaining)
    shell.dataset.compact = String(compactBar)
    const vRows = visibleRows()
    const visible = vRows.map(r => [rows.findIndex(x => x.key === r.key), r])
    if (visible.length) {
      bar.classList.remove("empty")
      const cols = visible.length === 4 ? "2" : String(Math.min(3, visible.length))
      bar.style.setProperty("--cols", cols)
      itemsWrap.style.setProperty("--cols", cols)
      const nameCounts = new Map()
      for (const [, r] of visible) nameCounts.set(r.name, (nameCounts.get(r.name) || 0) + 1)
      const sevRank = { ok: 0, warn: 1, hot: 2, empty: 3 }
      for (const [index, r] of visible) {
        const item = node(itemsWrap, "button", "item")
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
        const dashOffset = RING_C * (1 - effLevel / 100)
        const arc = svgEl("circle", {
          class: "ring-arc", cx: 14, cy: 14, r: RING_R,
          transform: "rotate(-90 14 14)",
          "stroke-dasharray": RING_C.toFixed(2),
          "stroke-dashoffset": dashOffset.toFixed(2),
        })
        arc.style.setProperty("--tone", tone)
        ringSvg.append(arc)
        gauge.append(ringSvg)
        jadeIcon(gauge, r.key, r.name, r.driver)
        const cls = poolVal ? (poolSev === "hot" || poolEmpty ? "hot" : (poolSev === "warn" ? "warn" : "")) : levelClass(r.value)
        const text = poolVal || pct(display(r.value))
        const number=node(top, "span", "pct" + (cls ? " " + cls : "") + (text.length>4?" wide":""),text)
        const oldValue=previousPercent.get(r.key)
        previousPercent.set(r.key,r.value)
        if(!poolVal && oldValue!=null && r.value!=null && oldValue!==r.value && !reduced.matches){
          number.animate([{opacity:.55,transform:"translateY(2px)"},{opacity:1,transform:"translateY(0)"}],{duration:220,easing:"ease-out"})
        }
        const cleanPl = stripOfficial(trPlan(r.plan))
        const baseDisp = rowLabel(r)
        const tileName = (nameCounts.get(r.name) || 0) > 1 && cleanPl ? cleanPl : baseDisp
        node(item, "span", "name", tileName)
        const mini=node(item,"span","mini-bar")
        const fill=node(mini,"span","mini-fill"+(level>0?" nonzero":""))
        fill.style.setProperty("--level",String(level))
        fill.style.setProperty("--tone",tone)
        item.title = poolVal ? (baseDisp + (cleanPl ? " · " + cleanPl : "") + (isUnlimTile ? tr(" · 不限额", " · Unlimited") : (singleSpentRaw ? tr(" · 已花 ", " · Spent ") + singleSpentRaw : (allBalanceChannels && r.channels.length > 1 ? " · " + poolVal : tr(" · 余额 ", " · Bal ") + (effBalRaw || poolVal) + (poolEmpty ? tr("（已用尽）", " (Empty)") : ""))))) : accessible(r)
        item.setAttribute("aria-label",item.title)
        item.onclick = () => {
          if (open && selected === index) {
            setOpen(false)
          } else {
            selected = index
            extra=""
            setOpen(true)
          }
        }
      }
    } else {
      bar.classList.add("empty")
      const fb = node(itemsWrap, "button", "empty-btn", rows.length ? tr("已隐藏全部来源 · 点此恢复","All hidden · Restore") : tr("额度暂不可用","Quota unavailable"))
      fb.type = "button"
      fb.onclick = () => {
        if (rows.length) restoreAllVisible()
        else { selected = -1; setOpen(!open) }
      }
    }
    syncOpen()
  }

  let lastHostLang = String(doc.documentElement.lang || "")
  const mode = new win.MutationObserver(() => {
    syncTheme()
    const nextLang = String(doc.documentElement.lang || "")
    if (nextLang !== lastHostLang) {
      lastHostLang = nextLang
      if (langPref === "auto") {
        syncHead()
        renderBar()
        if (open) details()
        if (isMenuOpen()) renderMenu()
      }
    }
  })
  mode.observe(doc.documentElement, {attributes:true, attributeFilter:["class", "lang"]})
  const timer = win.setInterval(() => {
    syncHead()
    if (open) details()
    scheduleRolloverRefresh()
    bar.querySelectorAll(".item").forEach(el=>{const r=rows[Number(el.dataset.index)];if(r)el.title=accessible(r)})
  }, 60000)

  syncTheme()
  syncOpen()
  return {
    update(p, s, u, ex) {
      try {
        if (u !== undefined) usageData = u
        if (ex !== undefined) {
          extraData = ex || null
          if (extraData && typeof extraData.hideZero === "boolean") {
            hideZero = extraData.hideZero
            store.set(hideZeroKey, hideZero ? "1" : "0")
          }
          if (extraData && typeof extraData.showAux === "boolean") {
            showAux = extraData.showAux
            store.set(showAuxKey, showAux ? "1" : "0")
          }
          if (extraData && typeof extraData.compactBar === "boolean") {
            compactBar = extraData.compactBar
          }
          if (extraData && (extraData.summaryStyle === "ring" || extraData.summaryStyle === "bar")) {
            summaryStyle = extraData.summaryStyle
            store.set(summaryStyleKey, summaryStyle)
          }
          if (extraData && (extraData.langPref === "auto" || extraData.langPref === "zh" || extraData.langPref === "en")) {
            langPref = extraData.langPref
            store.set(langKey, langPref)
          }
          if (extraData && Array.isArray(extraData.hidden)) {
            hidden = extraData.hidden.map(x => jadeDisplayName("", x))
            store.set(hiddenKey, JSON.stringify(hidden))
          }
          if (extraData && Array.isArray(extraData.hiddenChannels)) {
            hiddenChannels = extraData.hiddenChannels.map(x => String(x || "").trim()).filter(Boolean)
            store.set(hiddenChannelsKey, JSON.stringify(hiddenChannels))
          }
        }
        const fresh = jadeRows(Array.isArray(p) ? p : [], Array.isArray(s) ? s : [])
        rows = restoreRows(fresh, rememberRows(fresh))
        sample()
        if (selected >= rows.length) selected = -1
        renderBar()
        if (open) details()
        if (isMenuOpen()) renderMenu()
        scheduleRolloverRefresh()
        syncTheme()
      } catch {}
    },
    setOpen,
    dispose() {
      mode.disconnect()
      if (onDocPointerDown) doc.removeEventListener("pointerdown", onDocPointerDown)
      win.clearTimeout(autoRefreshTimer)
      autoRefreshTimer = null
      win.clearTimeout(syncedFlashTimer)
      syncedFlashTimer = null
      win.clearInterval(timer)
      root.replaceChildren()
    },
  }
}
