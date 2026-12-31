function jadeCreatePopover(ctx) {
  const {
    doc, win, host, bar, menuBtn, morePop, hasPopoverApi,
    node, svgPaths, jadeIcon,
    i18n, state,
    latestStamp, isRefreshing, runRefresh, usage, setOpen, syncHead, renderBar, details,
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
        st.remaining = val === "rem"
        savePref("remaining", st.remaining ? "1" : "0", { remaining: st.remaining })
        renderBar()
        if (st.open) details()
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
