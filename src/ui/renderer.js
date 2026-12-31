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
  const levels = new Map()
  const previousPercent = new Map()
  let jumpClearTimer = null
  let lastDetailsSig = ""
  let auxJustOpenedKey = ""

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
        value.title = tr("切换已用和剩余", "Toggle used and remaining")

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
            toggleBtn.title = ch.name + " · " + tipParts.join(" · ") + tr(isOpenAux ? "（点击收起）" : "（点击展开）", isOpenAux ? " (click to collapse)" : " (click to expand)")
            svgPaths(toggleBtn, "aux-toggle-chev", ["m6 9 6 6 6-6"], 11, 2)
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

  return { isPoolRow, balanceAmount, lineColor, accessible, details, renderBar, dispose() { clearTimeout(jumpClearTimer); lastDetailsSig = ""; auxJustOpenedKey = "" } }
}
