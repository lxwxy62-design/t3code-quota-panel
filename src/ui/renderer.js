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
