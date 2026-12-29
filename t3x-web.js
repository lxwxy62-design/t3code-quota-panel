// T3 Code Extensions (T3X) wrapper for T3 Quota Panel.
// Runs inside the T3X host as function (host) { ... } after quota.js.
(function () {
  if (typeof host === "undefined" || !host || !host.agent || typeof host.register !== "function") return;
  const React = host.React;
  const h = host.h;

  function groupIdentity(group) {
    const rawId = String(group.id || group.name || "group");
    const name = String(group.name || "");
    const driver = String(group.driver || "");
    const low = (name + " " + driver + " " + rawId).toLowerCase();
    if (low.includes("antigravity")) return { key: "antigravity", driver: "antigravity", name: "Antigravity" };
    if (low.includes("codex")) return { key: "codex", driver: "codex", name: "Codex" };
    if (low.includes("opencode") || low.includes("dsh")) return { key: "dsh-go", driver: "dsh-go", name: "DSH" };
    return { key: rawId, driver, name: name || driver || rawId };
  }

  function quotaPlan(identity, group) {
    const name = String(group.name || "").trim();
    if (!name) return "";
    if (identity.key === "dsh-go") {
      if (/opencode/i.test(name)) return "OpenCode";
      const cleaned = name.replace(/^dsh\s*[·|:/\\-]?\s*/i, "").trim();
      return cleaned && !/^go$/i.test(cleaned) ? cleaned : "";
    }
    if (identity.key === "codex" || identity.key === "antigravity") {
      const parts = name.split(/\s*[·|]\s*/).map((s) => s.trim()).filter(Boolean);
      if (parts.length > 1) {
        const rest = parts.filter((p) => !/^(codex|antigravity|dsh)$/i.test(p));
        return rest.join(" · ");
      }
    }
    return "";
  }

  function quotaDataFromHost(state) {
    const providers = [];
    const seen = new Set();
    for (const group of (state && state.groups) || []) {
      const identity = groupIdentity(group);
      if (seen.has(identity.key)) continue;
      seen.add(identity.key);
      const windows = (group.windows || []).map((w) => {
        let used = w.usedPercent;
        if (!Number.isFinite(used) && Number.isFinite(w.remainingPercent)) used = 100 - w.remainingPercent;
        return {
          id: w.id || w.kind || w.label || "window",
          kind: w.kind || "other",
          label: w.label || "",
          usedPercent: used,
          resetsAt: (w.refill && w.refill.at) || null,
        };
      }).filter((w) => Number.isFinite(w.usedPercent) && w.usedPercent >= 0);
      const plan = quotaPlan(identity, group);
      providers.push({
        instanceId: identity.key,
        driver: identity.driver,
        enabled: true,
        displayName: identity.name,
        plan,
        auth: plan ? { label: plan } : undefined,
        usageLimits: { checkedAt: new Date().toISOString(), windows },
      });
    }
    return { providers, sources: [], notices: (state && state.notices) || [] };
  }

  function QuotaSurface(props) {
    const state = host.agent.useLimits();
    const ref = React.useRef(null);
    const view = React.useRef(null);
    const openDetails = () => {
      try { host.pages.open("home"); } catch (e) {}
    };
    React.useEffect(() => {
      const instance = jadeMount(
        ref.current,
        () => Promise.resolve(),
        openDetails,
        { persist: true, scope: props.scope || "t3x" }
      );
      view.current = instance;
      return () => { instance.dispose(); view.current = null; };
    }, []);
    React.useEffect(() => {
      if (!view.current) return;
      const data = quotaDataFromHost(state);
      view.current.update(data.providers, data.sources);
    }, [state]);
    return h("div", { ref, style: { minWidth: 0, width: "100%", flex: "0 1 auto" } });
  }

  host.register("sidebar.section", () => h(QuotaSurface, { scope: "t3x-sidebar" }), { order: 0 });
  try {
    host.pages.register({
      id: "home",
      title: () => host.t("额度面板", "Quota Panel"),
      Component: () => h(QuotaSurface, { scope: "t3x-page" }),
      width: "readable",
    });
  } catch (e) {}
})();
