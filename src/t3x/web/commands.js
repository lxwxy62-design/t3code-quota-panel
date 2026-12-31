  function registerQuotaCommands(ctx) {
    const {
      host,
      PANEL_VERSION,
      normalizeLangPref,
      readRawPref,
      readBoolPref,
      writeRawPref,
      normalizeSummaryStyle,
      detectHostLangCode,
      performSharedRefresh,
      callServerSafe,
      canServerCall,
    } = ctx;
    const cmdDisposers = [];
    const isEnActive = () => {
      const lp = normalizeLangPref(readRawPref("langPref", "auto"));
      return lp === "en" ? true : (lp === "zh" ? false : detectHostLangCode() === "en");
    };
    const tCmd = (zh, en) => (isEnActive() ? en : zh);
    const toastCmd = (zh, en) => {
      const msg = tCmd(zh, en);
      try {
        if (typeof host.toast === "function") host.toast(msg);
        else if (host.toast && typeof host.toast.info === "function") host.toast.info(msg);
      } catch {}
    };
    if (host.commands && typeof host.commands.register === "function") {
      const cmds = [
        {
          id: "quota-refresh",
          title: () => tCmd("刷新额度", "Refresh Quotas"),
          description: () => tCmd("立即刷新全部本地与中转额度", "Refresh all local and relay quota sources now"),
          keywords: ["quota", "refresh", "额度", "刷新"],
          order: 10,
          run: async () => {
            await performSharedRefresh();
            toastCmd("额度已刷新", "Quotas refreshed");
          },
        },
        {
          id: "quota-toggle-mode",
          title: () => tCmd("切换剩余 / 已用视角", "Toggle Left / Used View"),
          description: () => tCmd("在剩余百分比与已用百分比之间切换", "Switch between remaining and used percentages"),
          keywords: ["quota", "remaining", "used", "剩余", "已用"],
          order: 20,
          run: () => {
            const next = !readBoolPref("remaining", true);
            writeRawPref("remaining", next);
            toastCmd(next ? "已切回剩余视角" : "已切至已用视角", next ? "Switched to Remaining" : "Switched to Used");
          },
        },
        {
          id: "quota-toggle-summary",
          title: () => tCmd("切换摘要横条 / 圆环", "Toggle Bar / Ring Summary"),
          description: () => tCmd("收起态在细横条与矢量圆环之间切换", "Switch collapsed summary between slim bars and vector rings"),
          keywords: ["quota", "bar", "ring", "横条", "圆环"],
          order: 30,
          run: () => {
            const next = normalizeSummaryStyle(readRawPref("summaryStyle", "bar")) === "ring" ? "bar" : "ring";
            writeRawPref("summaryStyle", next);
            toastCmd(next === "ring" ? "已切至圆环摘要" : "已切至横条摘要", next === "ring" ? "Summary: Vector Rings" : "Summary: Slim Bars");
          },
        },
        {
          id: "quota-export-diagnostics",
          title: () => tCmd("复制脱敏诊断 JSON", "Copy Sanitized Diagnostics JSON"),
          description: () => tCmd("导出不含密钥与路由的诊断信息到剪贴板", "Export scrubbed diagnostics JSON to clipboard"),
          keywords: ["quota", "diagnostics", "doctor", "诊断", "排查"],
          order: 40,
          run: async () => {
            if (!canServerCall()) return;
            const diag = await callServerSafe("exportDiagnostics");
            const text = JSON.stringify(diag || {}, null, 2);
            if (host.system && typeof host.system.copy === "function") await host.system.copy(text);
            else if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") await navigator.clipboard.writeText(text);
            toastCmd("已复制脱敏诊断 JSON", "Copied sanitized diagnostics JSON");
          },
        },
        {
          id: "quota-doctor",
          title: () => tCmd("额度面板一键体检", "Run Quota Panel Doctor"),
          description: () => tCmd("检查前后端版本同步、数据源连通与存储完整性并复制报告", "Check version sync, source connectivity & storage integrity and copy report"),
          keywords: ["quota", "doctor", "health", "check", "体检", "诊断", "版本"],
          order: 50,
          run: async () => {
            if (!canServerCall()) return;
            const report = await callServerSafe("doctor", { webVersion: PANEL_VERSION });
            const text = JSON.stringify(report || {}, null, 2);
            if (host.system && typeof host.system.copy === "function") await host.system.copy(text);
            else if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") await navigator.clipboard.writeText(text);
            const passed = report && Number.isFinite(report.passed) ? report.passed : 0;
            const total = report && Number.isFinite(report.total) ? report.total : 0;
            const firstHint = report && Array.isArray(report.hints) && report.hints[0] ? report.hints[0] : null;
            if (firstHint) {
              toastCmd(
                `体检 ${passed}/${total}：${firstHint.zh}（已复制报告）`,
                `Doctor ${passed}/${total}: ${firstHint.en} (copied)`
              );
            } else {
              toastCmd(
                `体检通过 ${passed}/${total}，已复制脱敏报告`,
                `Doctor passed ${passed}/${total}, report copied`
              );
            }
          },
        },
      ];
      for (const c of cmds) {
        try {
          const off = host.commands.register(c);
          if (typeof off === "function") cmdDisposers.push(off);
        } catch {}
      }
    }
    return cmdDisposers;
  }
