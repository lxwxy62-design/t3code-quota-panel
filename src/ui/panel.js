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
