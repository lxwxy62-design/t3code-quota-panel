  function evaluateLowQuotaAlerts(ctx) {
    const {
      host,
      notifyLowQuota,
      nextData,
      history,
      hiddenNames,
      hiddenChannels,
      langPref,
      hostLang,
      sentAlertsRef,
      writeRawPref,
      openNativeUsagePage,
      callServerSafe,
      canServerCall,
    } = ctx;
    if (!notifyLowQuota) return;
    const canDesktop = Boolean(host.system && typeof host.system.notify === "function");
    const canWebhook = typeof canServerCall === "function" && canServerCall() && typeof callServerSafe === "function";
    if (!canDesktop && !canWebhook) return;
    const isEn = langPref === "en" ? true : (langPref === "zh" ? false : hostLang === "en");
    const trAlert = (zh, en) => (isEn ? en : zh);
    const sent = sentAlertsRef.current;
    let dirty = false;
    const nowMs = Date.now();
    const d = new Date(nowMs);
    const dayKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const relayMeta = (history && history.relayMeta) || {};
    const rows = typeof jadeRows === "function" ? jadeRows(nextData.providers, nextData.sources) : [];
    const markAndNotify = (key, title, body, meta) => {
      if (sent.has(key)) return;
      sent.add(key);
      dirty = true;
      if (canDesktop) {
        Promise.resolve(host.system.notify({ title, body, onClick: openNativeUsagePage })).catch(() => {});
      }
      if (canWebhook) {
        callServerSafe("webhookNotify", {
          title,
          body,
          level: "critical",
          carrier: (meta && meta.carrier) || "",
          remainingPercent: meta && typeof meta.remainingPercent === "number" ? meta.remainingPercent : null,
        }).catch(() => {});
      }
    };
    for (const r of rows) {
      if (!r || !Array.isArray(r.items) || !r.items.length) continue;
      if (hiddenNames.includes(r.key) || hiddenNames.includes(r.name) || (r.key === "balances" && hiddenNames.includes("Balances"))) continue;
      if (r.cached || !Number.isFinite(r.stamp) || nowMs - r.stamp > 3600000) continue;
      const prim = typeof jadePrimaryItems === "function" ? jadePrimaryItems(r) : r.items;
      for (const w of prim) {
        if (typeof jadeIsBalanceItem === "function" && jadeIsBalanceItem(w)) continue;
        if (w.value >= 90 && Number.isFinite(w.reset) && w.reset > nowMs) {
          const leftPct = Math.max(0, Math.round((100 - w.value) * 10) / 10);
          const alertKey = `pct:${r.key}:${w.wid || w.label}:${Math.round(w.reset / 60000)}`;
          markAndNotify(
            alertKey,
            trAlert(`${r.name} 额度告急`, `${r.name} Quota Low`),
            trAlert(`${w.label || "周期"} 仅剩 ${leftPct}%`, `${w.label || "Window"} has ${leftPct}% left`),
            { carrier: String(r.name || r.key), remainingPercent: leftPct }
          );
        }
      }
      if (Array.isArray(r.channels)) {
        for (const ch of r.channels) {
          if (!ch || !Array.isArray(ch.items) || !ch.items.length) continue;
          if (hiddenChannels.includes(`${r.key}::${ch.id}`)) continue;
          const bw = ch.items[0];
          const m = /^余额\s+([$¥])?\s*(-?\d+(?:\.\d+)?)/.exec(String((bw && bw.label) || "").trim());
          if (!m) continue;
          const unit = m[1] || "";
          const num = Number(m[2]);
          if (!Number.isFinite(num)) continue;
          const slug = String(ch.id || "").replace(/^(balances|bal|dsh)[-:](relay[-:])?/i, "").toLowerCase();
          const meta = relayMeta[slug] || {};
          const defHot = unit === "$" ? 1 : (unit === "¥" ? 5 : 100);
          const hotBelow = Number.isFinite(Number(meta.hotBelow)) ? Number(meta.hotBelow) : defHot;
          if (num <= 0 || (hotBelow >= 0 && num < hotBelow)) {
            const alertKey = `bal:${slug || ch.name}:${dayKey}`;
            markAndNotify(
              alertKey,
              trAlert(`${ch.name} 余额告急`, `${ch.name} Balance Critical`),
              num <= 0
                ? trAlert("余额已用尽", "Balance depleted")
                : trAlert(`当前仅剩 ${unit}${num}`, `Only ${unit}${num} left`),
              { carrier: String(ch.name || slug), remainingPercent: num <= 0 ? 0 : null }
            );
          }
        }
      }
    }
    if (dirty) {
      const capped = Array.from(sent).slice(-40);
      sentAlertsRef.current = new Set(capped);
      writeRawPref("notifiedAlerts", capped);
    }
  }
