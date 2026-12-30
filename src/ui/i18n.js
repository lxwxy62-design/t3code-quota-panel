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
