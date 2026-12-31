"""2x showcase screenshot generator for README and visual review."""
from __future__ import annotations

from pathlib import Path

from .harness import SHOT_HTML, mock_js


def generate_screenshots(browser, shot_dir: Path, quota_js: str, t3x_web_js: str) -> None:
    shot_dir.mkdir(parents=True, exist_ok=True)
    for theme in ("light", "dark"):
        sctx = browser.new_context(viewport={"width": 960, "height": 540}, device_scale_factor=2)
        sp = sctx.new_page()
        sp.set_content(SHOT_HTML)
        if theme == "dark":
            sp.evaluate("document.documentElement.classList.add('dark')")
        sp.add_script_tag(content=mock_js())
        sp.add_script_tag(content=quota_js)
        sp.evaluate(
            r"""() => {
              const root = document.getElementById("shot-root");
              root.innerHTML = "";
              const now = new Date().toISOString();
              const h = (hrs) => new Date(Date.now() + hrs * 3600000).toISOString();
              const m = (mins) => new Date(Date.now() + mins * 60000).toISOString();
              const provs = [
                { instanceId: "codex", driver: "codex", enabled: true, displayName: "Codex", plan: "官方 · Pro 200", official: true, usageLimits: { checkedAt: now, windows: [{ id: "primary", kind: "weekly", label: "Weekly", usedPercent: 2, resetsAt: h(168) }] } },
                { instanceId: "antigravity", driver: "antigravity", enabled: true, displayName: "Antigravity", plan: "官方", official: true, usageLimits: { checkedAt: now, windows: [
                  { id: "gemini-5h", kind: "session", label: "Session", usedPercent: 26, windowDurationMins: 300, resetsAt: m(210) },
                  { id: "gemini-weekly", kind: "weekly", label: "Weekly", usedPercent: 23, windowDurationMins: 10080, resetsAt: h(125) },
                  { id: "3p-5h", kind: "session", label: "Claude and GPT session", usedPercent: 89, windowDurationMins: 300, resetsAt: m(210) },
                  { id: "3p-weekly", kind: "weekly", label: "Claude and GPT weekly", usedPercent: 94, windowDurationMins: 10080, resetsAt: m(6 * 1440 + 10 * 60 + 2) },
                ] } },
                { instanceId: "dsh", driver: "dsh", enabled: true, displayName: "DSH", plan: "", official: false, channels: [
                  { id: "dsh:opencode", brand: "opencode", name: "OpenCode Go", tag: "订阅", windows: [
                    { id: "go_rolling", kind: "session", label: "5 小时", usedPercent: 0, resetsAt: m(290) },
                    { id: "go_weekly", kind: "weekly", label: "每周", usedPercent: 5, resetsAt: h(96) },
                    { id: "go_monthly", kind: "monthly", label: "每月", usedPercent: 13, resetsAt: h(360) },
                  ] },
                  { id: "dsh:workbuddy", brand: "workbuddy", name: "WorkBuddy", tag: "中转", windows: [
                    { id: "wb_bal", kind: "other", label: "余额 5553", usedPercent: 0, resetsAt: null },
                  ] },
                ], usageLimits: { checkedAt: now, windows: [] } },
              ];
              const makeMount = () => {
                const c = document.createElement("div");
                c.className = "card";
                c.innerHTML = '<div class="proj-head"><span>agent工作区</span><span style="opacity:.55;font-weight:400">main</span></div><div class="meta-row"><span>本地工作副本</span><span>D:\\agent工作区</span></div><div class="mount"></div>';
                root.appendChild(c);
                return c.querySelector(".mount");
              };
              jadeMount(makeMount(), async () => {}, () => {}, { persist: false, open: false }).update(provs, [], null, { history: window.__MOCK_HISTORY, hideZero: true });
              jadeMount(makeMount(), async () => {}, () => {}, { persist: false, open: true }).update(provs, [], null, { history: window.__MOCK_HISTORY, hideZero: true });
              const expEl = makeMount();
              jadeMount(expEl, async () => {}, () => {}, { persist: false, open: true }).update(provs, [], null, { history: window.__MOCK_HISTORY, hideZero: true });
              expEl.shadowRoot.querySelector('.aux-toggle-btn').click();
            }"""
        )
        sp.wait_for_timeout(160)
        bb = sp.evaluate("() => { const r = document.body.getBoundingClientRect(); return { width: Math.ceil(r.width), height: Math.ceil(r.height) }; }")
        sp.set_viewport_size({"width": max(940, bb["width"] + 4), "height": max(320, bb["height"] + 4)})
        sp.wait_for_timeout(60)
        sp.screenshot(path=str(shot_dir / f"card-{theme}.png"), full_page=True)

        # Popover screenshot on wide stage with card anchored on the RIGHT so side-left zero-overlap popover shines!
        sp.set_viewport_size({"width": 560, "height": 470})
        sp.evaluate(
            r"""() => {
              document.body.style.display = "flex";
              document.body.style.justifyContent = "flex-end";
              document.body.style.padding = "18px 18px 18px 250px";
              const root = document.getElementById("shot-root");
              root.innerHTML = "";
              const now = new Date().toISOString();
              const h = (hrs) => new Date(Date.now() + hrs * 3600000).toISOString();
              const m = (mins) => new Date(Date.now() + mins * 60000).toISOString();
              const provs = [
                { instanceId: "codex", driver: "codex", enabled: true, displayName: "Codex", plan: "官方 · Pro 200", official: true, usageLimits: { checkedAt: now, windows: [{ id: "primary", kind: "weekly", label: "Weekly", usedPercent: 2, resetsAt: h(168) }] } },
                { instanceId: "antigravity", driver: "antigravity", enabled: true, displayName: "Antigravity", plan: "官方", official: true, usageLimits: { checkedAt: now, windows: [
                  { id: "gemini-5h", kind: "session", label: "Session", usedPercent: 26, windowDurationMins: 300, resetsAt: m(210) },
                  { id: "gemini-weekly", kind: "weekly", label: "Weekly", usedPercent: 23, windowDurationMins: 10080, resetsAt: h(125) },
                  { id: "3p-5h", kind: "session", label: "Claude and GPT session", usedPercent: 89, windowDurationMins: 300, resetsAt: m(210) },
                  { id: "3p-weekly", kind: "weekly", label: "Claude and GPT weekly", usedPercent: 94, windowDurationMins: 10080, resetsAt: m(6 * 1440 + 10 * 60 + 2) },
                ] } },
                { instanceId: "dsh", driver: "dsh", enabled: true, displayName: "DSH", plan: "", official: false, channels: [
                  { id: "dsh:opencode", brand: "opencode", name: "OpenCode Go", tag: "订阅", windows: [
                    { id: "go_rolling", kind: "session", label: "5 小时", usedPercent: 0, resetsAt: m(290) },
                    { id: "go_weekly", kind: "weekly", label: "每周", usedPercent: 5, resetsAt: h(96) },
                    { id: "go_monthly", kind: "monthly", label: "每月", usedPercent: 13, resetsAt: h(360) },
                  ] },
                  { id: "dsh:workbuddy", brand: "workbuddy", name: "WorkBuddy", tag: "中转", windows: [
                    { id: "wb_bal", kind: "other", label: "余额 5553", usedPercent: 0, resetsAt: null },
                  ] },
                ], usageLimits: { checkedAt: now, windows: [] } },
              ];
              const c = document.createElement("div");
              c.className = "card";
              c.style.width = "292px";
              c.innerHTML = '<div class="proj-head"><span>agent工作区</span><span style="opacity:.55;font-weight:400">main</span></div><div class="meta-row"><span>本地工作副本</span><span>D:\\agent工作区</span></div><div class="mount"></div>';
              root.appendChild(c);
              const mt = c.querySelector(".mount");
              jadeMount(mt, async () => {}, () => {}, { persist: false, open: true }).update(provs, [], null, { history: window.__MOCK_HISTORY, hideZero: true });
              mt.shadowRoot.querySelector('.menu-btn').click();
            }"""
        )
        sp.wait_for_timeout(180)
        sp.screenshot(path=str(shot_dir / f"popover-{theme}.png"), full_page=True)

        # Analysis view screenshot
        sp.evaluate(
            r"""async () => {
              document.body.style.display = "inline-block";
              document.body.style.padding = "18px";
              const root = document.getElementById("shot-root");
              root.innerHTML = "";
              const now = new Date().toISOString();
              const h = (hrs) => new Date(Date.now() + hrs * 3600000).toISOString();
              const m = (mins) => new Date(Date.now() + mins * 60000).toISOString();
              const provs = [
                { instanceId: "codex", driver: "codex", enabled: true, displayName: "Codex", plan: "官方 · Pro 200", official: true, usageLimits: { checkedAt: now, windows: [{ id: "primary", kind: "weekly", label: "Weekly", usedPercent: 12, resetsAt: h(108) }] } },
                { instanceId: "antigravity", driver: "antigravity", enabled: true, displayName: "Antigravity", plan: "官方", official: true, usageLimits: { checkedAt: now, windows: [
                  { id: "gemini-5h", kind: "session", label: "Session", usedPercent: 76, windowDurationMins: 300, resetsAt: m(90) },
                  { id: "gemini-weekly", kind: "weekly", label: "Weekly", usedPercent: 18, windowDurationMins: 10080, resetsAt: h(140) },
                ] } },
                { instanceId: "dsh", driver: "dsh", enabled: true, displayName: "DSH", plan: "", official: false, channels: [
                  { id: "dsh:opencode", brand: "opencode", name: "OpenCode Go", tag: "订阅", windows: [{ id: "go_monthly", kind: "monthly", label: "每月", usedPercent: 13, resetsAt: h(360) }] },
                  { id: "dsh:workbuddy", brand: "workbuddy", name: "WorkBuddy", tag: "中转", windows: [{ id: "wb_bal", kind: "other", label: "余额 5553", usedPercent: 0, resetsAt: null }] },
                ], usageLimits: { checkedAt: now, windows: [] } },
              ];
              const c = document.createElement("div");
              c.className = "card";
              c.style.width = "292px";
              c.innerHTML = '<div class="proj-head"><span>agent工作区</span><span style="opacity:.55;font-weight:400">main</span></div><div class="meta-row"><span>本地工作副本</span><span>D:\\agent工作区</span></div><div class="mount"></div>';
              root.appendChild(c);
              const mt = c.querySelector(".mount");
              jadeMount(mt, async () => {}, () => {}, { persist: false, open: true }).update(provs, [], null, { history: window.__MOCK_HISTORY, hideZero: true });
              mt.shadowRoot.querySelector('.menu-btn').click();
              await new Promise((r) => setTimeout(r, 40));
              mt.shadowRoot.querySelector('[data-act="trends"]').click();
            }"""
        )
        sp.wait_for_timeout(160)
        bb2 = sp.evaluate("() => { const r = document.body.getBoundingClientRect(); return { width: Math.ceil(r.width), height: Math.ceil(r.height) }; }")
        sp.set_viewport_size({"width": max(320, bb2["width"] + 4), "height": max(420, bb2["height"] + 4)})
        sp.wait_for_timeout(60)
        sp.screenshot(path=str(shot_dir / f"analysis-{theme}.png"), full_page=True)
        sctx.close()

    # English dual-theme showcase
    en_ctx = browser.new_context(viewport={"width": 660, "height": 540}, device_scale_factor=2)
    en_p = en_ctx.new_page()
    en_p.set_content(SHOT_HTML.replace('lang="zh-CN"', 'lang="en"'))
    en_p.add_script_tag(content=mock_js())
    en_p.add_script_tag(content=quota_js)
    en_p.evaluate(
        r"""() => {
          const root = document.getElementById("shot-root");
          root.innerHTML = "";
          root.style.gap = "18px";
          const now = new Date().toISOString();
          const h = (hrs) => new Date(Date.now() + hrs * 3600000).toISOString();
          const m = (mins) => new Date(Date.now() + mins * 60000).toISOString();
          const provs = [
            { instanceId: "codex", driver: "codex", enabled: true, displayName: "Codex", plan: "Official · Pro 200", official: true, usageLimits: { checkedAt: now, windows: [{ id: "primary", kind: "weekly", label: "Weekly", usedPercent: 2, resetsAt: h(168) }] } },
            { instanceId: "antigravity", driver: "antigravity", enabled: true, displayName: "Antigravity", plan: "Official", official: true, usageLimits: { checkedAt: now, windows: [
              { id: "gemini-5h", kind: "session", label: "Session", usedPercent: 26, windowDurationMins: 300, resetsAt: m(210) },
              { id: "gemini-weekly", kind: "weekly", label: "Weekly", usedPercent: 23, windowDurationMins: 10080, resetsAt: h(125) },
              { id: "3p-5h", kind: "session", label: "Claude and GPT session", usedPercent: 89, windowDurationMins: 300, resetsAt: m(210) },
              { id: "3p-weekly", kind: "weekly", label: "Claude and GPT weekly", usedPercent: 94, windowDurationMins: 10080, resetsAt: m(6 * 1440 + 10 * 60 + 2) },
            ] } },
            { instanceId: "dsh", driver: "dsh", enabled: true, displayName: "DSH", plan: "", official: false, channels: [
              { id: "dsh:opencode", brand: "opencode", name: "OpenCode Go", tag: "Sub", windows: [
                { id: "go_rolling", kind: "session", label: "5h", usedPercent: 0, resetsAt: m(290) },
                { id: "go_weekly", kind: "weekly", label: "Weekly", usedPercent: 5, resetsAt: h(96) },
                { id: "go_monthly", kind: "monthly", label: "Monthly", usedPercent: 13, resetsAt: h(360) },
              ] },
              { id: "dsh:workbuddy", brand: "workbuddy", name: "WorkBuddy", tag: "Relay", windows: [
                { id: "wb_bal", kind: "other", label: "余额 5553", usedPercent: 0, resetsAt: null },
              ] },
            ], usageLimits: { checkedAt: now, windows: [] } },
          ];
          for (const mode of ["light", "dark"]) {
            const c = document.createElement("div");
            c.className = "card";
            c.style.width = "292px";
            if (mode === "dark") {
              c.classList.add("dark");
              c.style.background = "#19191e"; c.style.color = "#f4f3f8"; c.style.borderColor = "rgba(255,255,255,0.09)";
            }
            c.innerHTML = '<div class="proj-head"><span>workspace</span><span style="opacity:.55;font-weight:400">main</span></div><div class="meta-row"><span>Local checkout</span><span>~/workspace</span></div><div class="mount"></div>';
            root.appendChild(c);
            const mt = c.querySelector(".mount");
            jadeMount(mt, async () => {}, () => {}, { persist: false, open: true, t: (_z, e) => e }).update(provs, [], null, { history: window.__MOCK_HISTORY, hideZero: true });
            if (mode === "dark") mt.shadowRoot.querySelector('.aux-toggle-btn').click();
          }
        }"""
    )
    en_p.wait_for_timeout(160)
    ebb = en_p.evaluate("() => { const r = document.body.getBoundingClientRect(); return { width: Math.ceil(r.width), height: Math.ceil(r.height) }; }")
    en_p.set_viewport_size({"width": max(640, ebb["width"] + 4), "height": max(380, ebb["height"] + 4)})
    en_p.wait_for_timeout(60)
    en_p.screenshot(path=str(shot_dir / "showcase-en.png"), full_page=True)
    en_ctx.close()

    # Settings showcase (with saved relay, error pill, budget ledger, and open form)
    set_ctx = browser.new_context(viewport={"width": 660, "height": 780}, device_scale_factor=2)
    set_p = set_ctx.new_page()
    set_p.set_content(SHOT_HTML)
    set_p.add_script_tag(content=mock_js())
    set_p.add_script_tag(content=quota_js)
    set_p.evaluate(
        r"""async ([t3xWebSrc]) => {
          const wait = (ms) => new Promise((r) => setTimeout(r, ms));
          const root = document.getElementById("shot-root");
          root.innerHTML = ""; root.style.display = "block";
          const panel = document.createElement("div");
          panel.className = "card"; panel.style.width = "580px"; panel.style.padding = "18px 20px";
          root.appendChild(panel);
          const sStore = new Map(), sSubs = new Map();
          const sRelays = [
            { slug: "openrouter", label: "OpenRouter", protocol: "openrouter", host: "openrouter.ai", carrier: "balances", apiKeyEnv: "OPENROUTER_API_KEY", hasSecret: true, unit: "$" },
            { slug: "openai-budget", label: "OpenAI Budget", protocol: "budget", host: "local", carrier: "balances", budgetTotal: 50, budgetProvider: "openai", unit: "$" },
            { slug: "backup-na", label: "Backup Relay", protocol: "newapi", host: "relay.example.com", carrier: "balances", hasSecret: true, lastError: { status: 401, code: "invalid_key", retryAfterSec: 540 } },
          ];
          const sStates = []; let sIdx = 0, sFx = [], sRender = null, sComp = null;
          const sReact = {
            useState(init) { const i = sIdx++; if (!(i in sStates)) sStates[i] = typeof init === 'function' ? init() : init; return [sStates[i], (v) => { const nx = typeof v === 'function' ? v(sStates[i]) : v; if (nx !== sStates[i]) { sStates[i] = nx; queueMicrotask(() => sRender && sRender()); } }]; },
            useReducer(r, init) { const i = sIdx++; if (!(i in sStates)) sStates[i] = init; return [sStates[i], (a) => { sStates[i] = r(sStates[i], a); queueMicrotask(() => sRender && sRender()); }]; },
            useRef(init) { const i = sIdx++; if (!(i in sStates)) sStates[i] = { current: init }; return sStates[i]; },
            useMemo(fn, deps) { const i = sIdx++; const prev = sStates[i]; if (!prev || !deps || !prev.deps || deps.length !== prev.deps.length || deps.some((d, k) => !Object.is(d, prev.deps[k]))) sStates[i] = { val: fn(), deps }; return sStates[i].val; },
            useCallback(fn, deps) { return sReact.useMemo(() => fn, deps); },
            useEffect(fn, deps) { const i = sIdx++; const prev = sStates[i]; if (!prev || !deps || !prev.deps || deps.length !== prev.deps.length || deps.some((d, k) => !Object.is(d, prev.deps[k]))) { sStates[i] = { deps, cleanup: prev && prev.cleanup }; sFx.push(() => { if (typeof sStates[i].cleanup === 'function') try { sStates[i].cleanup(); } catch {} sStates[i].cleanup = fn(); }); } },
          };
          const sHost = {
            React: sReact, h: (tag, props, ...c) => ({ tag, props: props || {}, children: c.flat(Infinity).filter((x) => x !== null && x !== undefined && typeof x !== 'boolean') }),
            t: (z) => z,
            agent: { useLimits: () => ({ groups: [], notices: [] }), useUsage: () => null },
            server: { call: async (n) => n === 'health' ? window.__MOCK_HISTORY.health : (n === 'history' ? window.__MOCK_HISTORY : (n === 'relaysList' ? { relays: [...sRelays], config: { copilotProbe: true } } : (n === 'relayTest' ? { ok: true, message: '在线 · 余额 $18.5' } : { ok: true }))) },
            storage: { get: (k, fb) => sStore.has(k) ? sStore.get(k) : fb, set: (k, v) => { sStore.set(k, v); for (const fn of sSubs.get(k) || []) fn(v); }, subscribe: (k, fn) => { let s = sSubs.get(k); if (!s) { s = new Set(); sSubs.set(k, s); } s.add(fn); return () => s.delete(fn); } },
            register: () => () => {},
            settings: (comp) => { sComp = comp; },
          };
          new Function("host", '"use strict";\n' + t3xWebSrc)(sHost);
          const toDom = (vn) => {
            if (vn === null || vn === undefined || typeof vn === 'boolean') return document.createTextNode('');
            if (typeof vn === 'string' || typeof vn === 'number') return document.createTextNode(String(vn));
            if (Array.isArray(vn)) { const f = document.createDocumentFragment(); vn.forEach((x) => f.appendChild(toDom(x))); return f; }
            if (typeof vn.tag === 'function') return toDom(vn.tag({ ...(vn.props || {}), children: vn.children }));
            const el = document.createElement(vn.tag);
            for (const [k, v] of Object.entries(vn.props || {})) {
              if (k === 'key' || k === 'children' || v === undefined || v === null) continue;
              if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
              else if (k === 'className') el.className = String(v);
              else if (k === 'value') el.value = String(v);
              else if (k === 'checked') el.checked = !!v;
              else if (k === 'disabled') { if (v) el.setAttribute('disabled', ''); }
              else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
              else el.setAttribute(k, String(v));
            }
            for (const ch of vn.children || []) el.appendChild(toDom(ch));
            if (vn.tag === 'select' && vn.props && vn.props.value !== undefined) el.value = String(vn.props.value);
            return el;
          };
          const uiMock = {
            Section: ({ title, children }) => sHost.h('section', { style: { marginBottom: '16px' } }, sHost.h('h3', { style: { fontSize: '13px', fontWeight: 600, margin: '0 0 8px', paddingBottom: '6px', borderBottom: '1px solid rgba(23,19,10,0.08)' } }, title), ...(Array.isArray(children) ? children : [children])),
            Row: ({ title, description, control }) => sHost.h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', padding: '7px 0', borderBottom: '1px solid rgba(23,19,10,0.045)' } }, sHost.h('div', { style: { minWidth: 0 } }, sHost.h('div', { style: { fontSize: '12.5px', fontWeight: 500 } }, title), sHost.h('div', { style: { fontSize: '11px', color: '#686058', marginTop: '2px' } }, description)), sHost.h('div', { style: { flexShrink: 0 } }, control)),
            Switch: ({ checked, onCheckedChange }) => sHost.h('input', { type: 'checkbox', checked, onChange: (e) => onCheckedChange(!!e.target.checked) }),
          };
          sRender = () => { sIdx = 0; sFx = []; panel.replaceChildren(toDom(sComp({ ui: uiMock }))); for (const ef of sFx) ef(); };
          sRender(); await wait(50);
          Array.from(panel.querySelectorAll('button')).find((b) => b.textContent.trim() === '添加').click(); await wait(40);
          Array.from(panel.querySelectorAll('button')).find((b) => b.textContent.trim() === '测试').click(); await wait(40);
        }""",
        [t3x_web_js],
    )
    set_p.wait_for_timeout(120)
    sbb = set_p.evaluate("() => { const r = document.body.getBoundingClientRect(); return { width: Math.ceil(r.width), height: Math.ceil(r.height) }; }")
    set_p.set_viewport_size({"width": max(620, sbb["width"] + 4), "height": max(460, sbb["height"] + 4)})
    set_p.wait_for_timeout(60)
    set_p.screenshot(path=str(shot_dir / "settings-showcase.png"), full_page=True)
    set_ctx.close()

    # 1280x640 GitHub Social Preview cover (editorial split with live light & dark cards)
    soc_ctx = browser.new_context(viewport={"width": 1280, "height": 640}, device_scale_factor=1)
    soc_p = soc_ctx.new_page()
    soc_html = """<!doctype html><html lang="en"><head><meta charset="utf-8"><style>
      *{box-sizing:border-box}
      body{margin:0;width:1280px;height:640px;overflow:hidden;font-family:system-ui,-apple-system,"Segoe UI","Microsoft YaHei UI",sans-serif;
        background:radial-gradient(circle at 82% 20%,rgba(78,109,216,.28),transparent 46%),radial-gradient(circle at 12% 85%,rgba(14,200,169,.18),transparent 42%),linear-gradient(135deg,#0f1117 0%,#151824 52%,#11141e 100%);
        color:#f4f5f8;display:flex;align-items:center;justify-content:space-between;padding:44px 48px;gap:34px}
      .left{flex:1;min-width:0;display:flex;flex-direction:column;gap:18px}
      .eyebrow{display:inline-flex;align-items:center;gap:8px;align-self:flex-start;padding:6px 12px;border-radius:999px;font-size:13px;font-weight:600;letter-spacing:.02em;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);color:#c7d2fe}
      h1{margin:0;font-size:56px;line-height:1.06;letter-spacing:-.03em;font-weight:800;background:linear-gradient(90deg,#ffffff 0%,#dbe4ff 100%);-webkit-background-clip:text;color:transparent}
      .sub{margin:0;font-size:20px;line-height:1.45;color:rgba(244,245,248,.8);max-width:480px}
      .chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:2px}
      .chip{padding:6px 11px;border-radius:9px;font-size:12.5px;font-weight:600;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.13);color:#e5e7eb}
      .repo{margin-top:6px;align-self:flex-start;padding:9px 14px;border-radius:10px;font-size:13.5px;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;background:rgba(78,109,216,.18);border:1px solid rgba(129,153,245,.42);color:#e0e7ff}
      .right{display:flex;align-items:center;gap:20px;flex-shrink:0}
      .card{width:292px;padding:12px 10px 8px;border-radius:14px;box-shadow:0 24px 60px rgba(0,0,0,.45)}
      .card.light{background:#ffffff;color:#2c2924;border:1px solid rgba(23,19,10,.12)}
      .card.dark{background:#1a1a20;color:#f4f3f8;border:1px solid rgba(255,255,255,.12)}
      .proj-head{display:flex;justify-content:space-between;font-size:12px;font-weight:600;padding:0 4px 2px}
      .meta-row{display:flex;justify-content:space-between;font-size:10.5px;opacity:.55;padding:0 4px 8px;border-bottom:1px solid rgba(128,128,128,.16);margin-bottom:6px}
    </style></head><body>
      <div class="left">
        <div class="eyebrow">T3 Code Extension &amp; Bilingual Agent Skill · MIT</div>
        <h1>T3 Quota Panel</h1>
        <p class="sub">Cross-platform sidebar quota &amp; multi-relay balance tracker. One glance for every subscription &amp; API pool.</p>
        <div class="chips">
          <span class="chip">Codex</span><span class="chip">Antigravity</span><span class="chip">DSH / WorkBuddy</span>
          <span class="chip">OpenAI &amp; Anthropic Org</span><span class="chip">LiteLLM</span><span class="chip">Relays &amp; Budgets</span>
        </div>
        <div class="repo">github.com/lxwxy62-design/t3code-quota-panel</div>
      </div>
      <div class="right" id="soc-cards"></div>
    </body></html>"""
    soc_p.set_content(soc_html)
    soc_p.add_script_tag(content=mock_js())
    soc_p.add_script_tag(content=quota_js)
    soc_p.evaluate(
        r"""() => {
          const wrap = document.getElementById("soc-cards");
          const now = new Date().toISOString();
          const h = (hrs) => new Date(Date.now() + hrs * 3600000).toISOString();
          const m = (mins) => new Date(Date.now() + mins * 60000).toISOString();
          const provs = [
            { instanceId: "codex", driver: "codex", enabled: true, displayName: "Codex", plan: "Official · Pro 200", official: true, usageLimits: { checkedAt: now, windows: [{ id: "primary", kind: "weekly", label: "Weekly", usedPercent: 14, resetsAt: h(140) }] } },
            { instanceId: "antigravity", driver: "antigravity", enabled: true, displayName: "Antigravity", plan: "Official", official: true, usageLimits: { checkedAt: now, windows: [
              { id: "gemini-5h", kind: "session", label: "Session", usedPercent: 26, windowDurationMins: 300, resetsAt: m(180) },
              { id: "gemini-weekly", kind: "weekly", label: "Weekly", usedPercent: 23, windowDurationMins: 10080, resetsAt: h(120) },
              { id: "3p-5h", kind: "session", label: "Claude and GPT session", usedPercent: 11, windowDurationMins: 300, resetsAt: m(180) },
              { id: "3p-weekly", kind: "weekly", label: "Claude and GPT weekly", usedPercent: 6, windowDurationMins: 10080, resetsAt: h(140) },
            ] } },
            { instanceId: "dsh", driver: "dsh", enabled: true, displayName: "DSH", plan: "", official: false, channels: [
              { id: "dsh:opencode", brand: "opencode", name: "OpenCode Go", tag: "Sub", windows: [
                { id: "go_rolling", kind: "session", label: "5h", usedPercent: 0, resetsAt: m(290) },
                { id: "go_weekly", kind: "weekly", label: "Weekly", usedPercent: 5, resetsAt: h(96) },
              ] },
              { id: "dsh:workbuddy", brand: "workbuddy", name: "WorkBuddy", tag: "Relay", windows: [
                { id: "wb_bal", kind: "other", label: "余额 5553", usedPercent: 0, resetsAt: null },
              ] },
            ], usageLimits: { checkedAt: now, windows: [] } },
          ];
          for (const mode of ["light", "dark"]) {
            const c = document.createElement("div");
            c.className = "card " + mode;
            c.innerHTML = '<div class="proj-head"><span>workspace</span><span style="opacity:.55;font-weight:400">main</span></div><div class="meta-row"><span>Local checkout</span><span>~/workspace</span></div><div class="mount"></div>';
            wrap.appendChild(c);
            const mt = c.querySelector(".mount");
            jadeMount(mt, async () => {}, () => {}, { persist: false, open: true, t: (_z, e) => e }).update(provs, [], null, {
              history: window.__MOCK_HISTORY, hideZero: true, summaryStyle: mode === "dark" ? "ring" : "bar",
            });
            if (mode === "dark") mt.shadowRoot.querySelector(".aux-toggle-btn")?.click();
          }
        }"""
    )
    soc_p.wait_for_timeout(180)
    soc_p.screenshot(path=str(shot_dir / "social-preview.png"))
    soc_ctx.close()
