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
