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
