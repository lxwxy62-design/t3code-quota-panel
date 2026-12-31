  function renderTrayIconDataUrl(remPct, color) {
    try {
      if (typeof document === "undefined") return "";
      const canvas = document.createElement("canvas");
      canvas.width = 32;
      canvas.height = 32;
      const g = canvas.getContext("2d");
      if (!g) return "";
      const cx = 16;
      const cy = 16;
      const r = 11;
      g.clearRect(0, 0, 32, 32);
      g.lineWidth = 4;
      g.strokeStyle = "rgba(128,128,128,0.28)";
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.stroke();
      const frac = Math.max(0, Math.min(1, Number(remPct) / 100));
      if (frac > 0) {
        g.strokeStyle = color;
        g.lineCap = "round";
        g.beginPath();
        g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
        g.stroke();
      }
      g.fillStyle = color;
      g.beginPath();
      g.arc(cx, cy, 3.2, 0, Math.PI * 2);
      g.fill();
      return canvas.toDataURL("image/png");
    } catch {
      return "";
    }
  }

  function syncQuotaTray(ctx) {
    const { host, enabled, providers, sources, hiddenNames, langPref, hostLang, stateRef } = ctx;
    if (!host.tray || typeof host.tray.set !== "function") return;
    if (!stateRef.current) stateRef.current = { active: false, sig: "" };
    if (!enabled) {
      if (stateRef.current.active && typeof host.tray.clear === "function") {
        Promise.resolve(host.tray.clear()).catch(() => {});
      }
      stateRef.current = { active: false, sig: "" };
      return;
    }
    const isEn = langPref === "en" ? true : (langPref === "zh" ? false : hostLang === "en");
    const trTray = (zh, en) => (isEn ? en : zh);
    const rows = typeof jadeRows === "function" ? jadeRows(providers, sources) : [];
    const entries = [];
    for (const r of rows) {
      if (!r || !Array.isArray(r.items) || !r.items.length) continue;
      if (r.key === "balances") continue;
      if (hiddenNames.includes(r.key) || hiddenNames.includes(r.name)) continue;
      const prim = typeof jadePrimaryItems === "function" ? jadePrimaryItems(r) : r.items;
      const pctWins = prim.filter((w) => {
        if (!w || !Number.isFinite(w.value)) return false;
        if (typeof jadeIsBalanceItem === "function" && jadeIsBalanceItem(w)) return false;
        return true;
      });
      if (!pctWins.length) continue;
      const worstUsed = Math.max(...pctWins.map((w) => w.value));
      const remPct = Math.round(Math.max(0, Math.min(100, 100 - worstUsed)));
      entries.push({ label: String(r.name || r.key), remPct });
    }
    const minRem = entries.length ? Math.min(...entries.map((e) => e.remPct)) : 100;
    const color = minRem <= 10 ? "#cf4b58" : (minRem <= 30 ? "#d8890e" : "#22a06b");
    const title = entries.length ? `${minRem}%` : "--";
    const tooltip = entries.length
      ? entries.map((e) => `${e.label} ${e.remPct}%`).join(" · ")
      : trTray("T3 额度面板：暂未读取到额度", "T3 Quota Panel: no data yet");
    const items = [
      ...entries.map((e, i) => ({
        id: `info_${i}`,
        label: `${e.label}: ${trTray("剩 ", "")}${e.remPct}%${trTray("", " left")}`,
        disabled: true,
      })),
      {
        id: "refresh",
        label: trTray("立即刷新", "Refresh Quotas"),
        separatorBefore: entries.length > 0,
      },
      {
        id: "usage",
        label: trTray("打开用量页", "Open Usage Page"),
      },
      {
        id: "settings",
        label: trTray("面板设置", "Panel Settings"),
      },
    ];
    const sig = JSON.stringify([title, tooltip, color, isEn]);
    if (stateRef.current.active && stateRef.current.sig === sig) return;
    stateRef.current = { active: true, sig };
    const icon = renderTrayIconDataUrl(minRem, color);
    Promise.resolve(host.tray.set({
      title,
      tooltip,
      ...(icon ? { icon, template: false } : {}),
      items,
    })).catch(() => {});
  }
