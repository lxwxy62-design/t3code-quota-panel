// T3 Code Extensions (T3X) wrapper for T3 Quota Panel.
// Runs inside the T3X host as function (host) { "use strict"; ... } after quota.js.
return (function () {
  if (typeof host === "undefined" || !host || !host.agent || typeof host.register !== "function") return;
  const React = host.React;
  const h = host.h;
  const SLOT_ATTR = "data-t3x-quota-slot";
  const ITEMS_SELECTOR = ".group\\/details-items";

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
    const rawWindows = Array.isArray(group && group.windows) ? group.windows : [];
    for (const w of rawWindows) {
      const accs = Array.isArray(w && w.accounts) ? w.accounts : [];
      const found = accs.find((a) => a && typeof a.plan === "string" && a.plan.trim());
      if (found) return found.plan.trim();
    }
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
        const accs = Array.isArray(w.accounts) ? w.accounts : [];
        const resetsAt = (w.refill && w.refill.at) || (accs.find((a) => a && a.resetsAt) || {}).resetsAt || null;
        return {
          id: w.id || w.kind || w.label || "window",
          kind: w.kind || "other",
          label: w.label || "",
          usedPercent: used,
          resetsAt,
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

  function removeAllDetailsSlots() {
    if (typeof document === "undefined") return;
    const nodes = document.querySelectorAll("[" + SLOT_ATTR + '="details"]');
    for (const node of nodes) {
      try { node.remove(); } catch (e) {}
    }
  }

  function QuotaSurface(props) {
    const state = host.agent.useLimits();
    const ref = React.useRef(null);
    const view = React.useRef(null);
    const isExpanded = props.scope === "t3x-page" || props.scope === "t3x-panel";
    const openDetails = isExpanded
      ? () => {}
      : () => {
          try { host.pages.open("home"); } catch (e) {}
        };
    React.useEffect(() => {
      const instance = jadeMount(
        ref.current,
        () => Promise.resolve(),
        openDetails,
        { persist: true, scope: props.scope || "t3x" }
      );
      if (isExpanded && instance && typeof instance.setOpen === "function") instance.setOpen(true);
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

  function DetailsCardHost() {
    const state = host.agent.useLimits();
    const mountsRef = React.useRef(null);
    if (!mountsRef.current) mountsRef.current = new Map();
    const dataRef = React.useRef(null);
    dataRef.current = quotaDataFromHost(state);

    React.useEffect(() => {
      const mounts = mountsRef.current;
      function disposeEntry(card, entry) {
        try { if (entry && entry.view && typeof entry.view.dispose === "function") entry.view.dispose(); } catch (e) {}
        try { if (entry && entry.slot) entry.slot.remove(); } catch (e) {}
        mounts.delete(card);
      }
      function disposeAll() {
        for (const [card, entry] of Array.from(mounts.entries())) disposeEntry(card, entry);
        removeAllDetailsSlots();
      }
      if (typeof document === "undefined" || !document.body) {
        disposeAll();
        return;
      }

      const openDetails = () => {
        try { host.pages.open("home"); } catch (e) {}
      };

      function sync() {
        const data = dataRef.current || { providers: [], sources: [] };
        for (const [card, entry] of Array.from(mounts.entries())) {
          if (!card.isConnected || !entry.slot || !entry.slot.isConnected) {
            disposeEntry(card, entry);
          }
        }
        const cards = document.querySelectorAll("[data-thread-details-card]");
        for (const card of cards) {
          const itemsEl = card.querySelector(ITEMS_SELECTOR);
          const targetParent = (itemsEl && itemsEl.parentNode) || card;
          let entry = mounts.get(card);
          if (!entry || !entry.slot || !entry.slot.isConnected) {
            if (entry) disposeEntry(card, entry);
            const existingSlots = card.querySelectorAll("[" + SLOT_ATTR + '="details"]');
            for (const stale of existingSlots) {
              try { stale.remove(); } catch (e) {}
            }
            const slot = document.createElement("div");
            slot.setAttribute(SLOT_ATTR, "details");
            slot.style.cssText = "min-width:0;width:100%;box-sizing:border-box;padding:0 10px 8px;";
            const inner = document.createElement("div");
            inner.style.cssText = "min-width:0;width:100%;";
            slot.appendChild(inner);
            targetParent.appendChild(slot);

            const view = jadeMount(inner, () => Promise.resolve(), openDetails, { persist: true, scope: "t3x-details" });
            entry = { slot, inner, view, lastData: null };
            mounts.set(card, entry);
          } else if (entry.slot.parentNode !== targetParent || targetParent.lastElementChild !== entry.slot) {
            targetParent.appendChild(entry.slot);
          }
          if (entry.lastData !== data) {
            entry.view.update(data.providers, data.sources);
            entry.lastData = data;
          }
        }
      }

      let rafId = 0;
      const schedule = () => {
        if (rafId) return;
        const run = () => {
          rafId = 0;
          sync();
        };
        if (typeof requestAnimationFrame === "function") {
          rafId = requestAnimationFrame(run);
        } else {
          rafId = setTimeout(run, 16);
        }
      };

      sync();
      const observer = typeof MutationObserver === "function" ? new MutationObserver(schedule) : null;
      if (observer) observer.observe(document.body, { childList: true, subtree: true });

      return () => {
        if (rafId) {
          if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(rafId);
          else clearTimeout(rafId);
          rafId = 0;
        }
        if (observer) observer.disconnect();
        disposeAll();
      };
    }, []);

    React.useEffect(() => {
      const data = dataRef.current || { providers: [], sources: [] };
      for (const entry of mountsRef.current.values()) {
        if (entry && entry.view && typeof entry.view.update === "function") {
          entry.view.update(data.providers, data.sources);
          entry.lastData = data;
        }
      }
    }, [state]);

    return null;
  }

  function QuotaSettings(props) {
    const ui = (props && props.ui) || {};
    const statusText = h(
      "span",
      { style: { fontSize: "12px", opacity: 0.85, whiteSpace: "nowrap" } },
      "右侧底部（已锁定）"
    );
    const description = "已固定在右侧会话详情卡最底部（本地工作副本及所有其他项下方），不会显示在左侧栏。";
    if (ui.Section && ui.Row) {
      return h(
        ui.Section,
        { title: "显示位置" },
        h(ui.Row, {
          title: "额度面板位置",
          description,
          control: statusText,
        })
      );
    }
    if (ui.Row) {
      return h(ui.Row, {
        title: "额度面板位置",
        description,
        control: statusText,
      });
    }
    return h(
      "div",
      { style: { display: "flex", flexDirection: "column", gap: "4px" } },
      h("div", null, "额度面板位置：右侧底部（已锁定）"),
      h("div", { style: { fontSize: "12px", opacity: 0.75 } }, description)
    );
  }

  const offApp = host.register("app", () => h(DetailsCardHost, null));
  let offPanel = null;
  if (host.panels && typeof host.panels.register === "function") {
    try {
      offPanel = host.panels.register({
        id: "quota",
        title: () => host.t("额度", "Quota"),
        Component: () => h(QuotaSurface, { scope: "t3x-panel" }),
      });
    } catch (e) {}
  }
  let offPage = null;
  if (host.pages && typeof host.pages.register === "function") {
    try {
      offPage = host.pages.register({
        id: "home",
        title: () => host.t("额度面板", "Quota Panel"),
        Component: () => h(QuotaSurface, { scope: "t3x-page" }),
        width: "readable",
      });
    } catch (e) {}
  }
  if (typeof host.settings === "function") {
    try { host.settings(QuotaSettings); } catch (e) {}
  }

  return function () {
    try { if (typeof offApp === "function") offApp(); } catch (e) {}
    try { if (typeof offPanel === "function") offPanel(); } catch (e) {}
    try { if (typeof offPage === "function") offPage(); } catch (e) {}
    removeAllDetailsSlots();
  };
})();
