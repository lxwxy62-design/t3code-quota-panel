"""Balances, budgets, auto-language i18n, and interactive Settings CRUD + relayErrors E2E."""
from __future__ import annotations

import json
from pathlib import Path

_ROOT = Path(__file__).resolve().parent.parent.parent


def run_balances_and_settings_tests(page, t3x_web_js: str) -> None:
    pkg_version = (_ROOT / "VERSION").read_text(encoding="utf-8").strip()
    out = page.evaluate(
        r"""async ([t3xWebSrc]) => {
          const wait = (ms) => new Promise((r) => setTimeout(r, ms));
          const now = new Date().toISOString();
          const h = (hrs) => new Date(Date.now() + hrs * 3600000).toISOString();
          const cjkRe = /[\u4e00-\u9fff]/;

          // V120: 2x2 quad layout, fx icon, balance/unlimited/warn, zero 日均/约可用, advice jump uses data-jumped (NO .selected!)
          const qBox = document.createElement('div'); qBox.style.width = '292px'; document.body.appendChild(qBox);
          const qv = jadeMount(qBox, async () => {}, () => {}, { persist: false, open: false });
          const provsQuad = [
            { instanceId: "codex", driver: "codex", enabled: true, displayName: "Codex", usageLimits: { checkedAt: now, windows: [{ id: "primary", kind: "weekly", label: "Weekly", usedPercent: 4, resetsAt: h(120) }] } },
            { instanceId: "antigravity", driver: "antigravity", enabled: true, displayName: "Antigravity", usageLimits: { checkedAt: now, windows: [{ id: "gemini-5h", kind: "session", label: "Session", usedPercent: 78, resetsAt: h(2) }] } },
            { instanceId: "fx", driver: "fx", enabled: true, displayName: "fx", usageLimits: { checkedAt: now, windows: [{ id: "fx_5h", kind: "session", label: "5 小时", usedPercent: 20, resetsAt: h(3) }] } },
            { instanceId: "balances", driver: "balances", enabled: true, displayName: "余额", channels: [
              { id: "bal:openrouter", brand: "openrouter", name: "OpenRouter", tag: "中转", windows: [{ id: "or_bal", kind: "other", label: "余额 $3.5", usedPercent: 0, resetsAt: null }] },
              { id: "bal:unlim", brand: "relay", name: "UnlimPool", tag: "中转", windows: [{ id: "u_bal", kind: "other", label: "不限额", usedPercent: 0, resetsAt: null }] },
            ], usageLimits: { checkedAt: now, windows: [] } },
          ];
          const hist = {
            samples: [[Date.now() - 3600000, [["codex", 3], ["antigravity", 72]]], [Date.now() - 60000, [["codex", 4], ["antigravity", 78]]]],
            relayBalances: { "openrouter": [[Date.now() - 172800000, 12.0], [Date.now() - 60000, 3.5]], "workbuddy-local": [[Date.now() - 172800000, 7723], [Date.now() - 60000, 5553]] },
            relayStats: { "workbuddy-local": { avgDailyBurn: 1085.4, todayBurn: 320, spanDays: 2.1, latest: 5553 } },
            relayMeta: { openrouter: { warnBelow: 5, hotBelow: 1 } },
          };
          qv.update(provsQuad, [], null, { history: hist });
          const qSr = qBox.shadowRoot;
          const quadCols = getComputedStyle(qSr.querySelector('.bar-items')).getPropertyValue('--cols').trim();
          const balTileWarn = !!qSr.querySelectorAll('.item')[3]?.querySelector('.pct.warn');
          qv.setOpen(true); await wait(30);
          const hasUnlim = !!qSr.querySelector('.bal-val.unlim');
          const hasBalWarn = !!qSr.querySelector('.bal-val.warn');
          const hasAvg = /日均|约可用|Avg -|d left/.test(qSr.querySelector('.body').textContent);
          qSr.querySelector('.menu-btn').click(); await wait(20);
          qSr.querySelector('[data-act="trends"]').click(); await wait(30);
          qSr.querySelector('button.advice.interactive').click(); await wait(40);
          const jumpedOk = !!qSr.querySelector('section.group[data-jumped="true"]') && qSr.querySelectorAll('section.group.selected').length === 0;
          qv.dispose(); qBox.remove();

          // L1: auto-follow <html lang>, switch via compact .pop-prefs [data-pref="lang"], ZERO CJK in EN everywhere
          const prevLang = document.documentElement.lang;
          document.documentElement.lang = 'en';
          const lBox = document.createElement('div'); lBox.style.width = '292px'; document.body.appendChild(lBox);
          const lv = jadeMount(lBox, async () => { throw new Error('boom'); }, () => {}, { persist: false, open: true });
          lv.update([
            { instanceId: "codex", driver: "codex", enabled: true, displayName: "Codex", plan: "官方 · Pro 200", official: true, usageLimits: { checkedAt: now, windows: [{ id: "primary", kind: "weekly", label: "Weekly", usedPercent: 12, resetsAt: h(90) }] } },
            { instanceId: "balances", driver: "balances", enabled: true, displayName: "余额", channels: [
              { id: "budget:oa", brand: "relay", name: "OpenAI", tag: "中转", windows: [{ id: "budget_oa", kind: "other", label: "额度 $37.6/$50", usedPercent: 24.8, resetsAt: null }] },
              { id: "budget:sp", brand: "relay", name: "Anthropic", tag: "中转", windows: [{ id: "spent_sp", kind: "other", label: "已花 $12.4", usedPercent: 0, resetsAt: null }] },
            ], usageLimits: { checkedAt: now, windows: [] } },
          ], [], null, { history: window.__MOCK_HISTORY });
          await wait(40);
          const lSr = lBox.shadowRoot;
          const autoEnTitle = lSr.querySelector('.bar-title').textContent;
          document.documentElement.lang = 'zh-CN'; await wait(40);
          const autoZhTitle = lSr.querySelector('.bar-title').textContent;
          lSr.querySelector('.menu-btn').click(); await wait(30);
          lSr.querySelector('[data-pref="lang"] [data-value="en"]').click(); await wait(40);
          const cardEnTxt = lSr.querySelector('.shell').textContent;
          const menuEnTxt = lSr.querySelector('.more-pop').textContent;
          const titlesEn = Array.from(lSr.querySelectorAll('[title]')).map((e) => e.title).join(' | ');
          const ariaEn = Array.from(lSr.querySelectorAll('[aria-label]')).map((e) => e.getAttribute('aria-label') || '').join(' | ');
          lSr.querySelector('[data-act="refresh"]').click(); await wait(40);
          const errEnTxt = lSr.querySelector('button.note.health-err').textContent;
          if (!lSr.querySelector('.more-pop').matches(':popover-open')) lSr.querySelector('.menu-btn').click();
          await wait(20);
          lSr.querySelector('[data-act="trends"]').click(); await wait(30);
          const trendsEnTxt = lSr.querySelector('.body').textContent;
          const trendsAriaEn = Array.from(lSr.querySelectorAll('[aria-label]')).map((e) => e.getAttribute('aria-label') || '').join(' | ');
          lv.dispose(); lBox.remove();
          document.documentElement.lang = prevLang || 'zh-CN';

          // B1 + Q1 + P1: Real DOM mount of QuotaSettings -> failing relay error pill + CRUD
          const sRoot = document.createElement('div'); document.body.appendChild(sRoot);
          const sStore = new Map(), sSubs = new Map();
          const sRelays = [{ slug: "bad-na", label: "Bad NA", baseURL: "https://example.com/v1", host: "example.com", protocol: "newapi", carrier: "balances", hasSecret: true, lastError: { status: 401, code: "invalid_key", retryAfterSec: 540 } }];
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
            t: (z, e) => document.documentElement.lang === 'en' ? e : z,
            agent: { useLimits: () => ({ groups: [], notices: [] }), useUsage: () => null },
            server: {
              call: async (name, p) => {
                if (name === 'health') return window.__MOCK_HISTORY.health;
                if (name === 'history') return window.__MOCK_HISTORY;
                if (name === 'relaysList') return { relays: [...sRelays], config: { copilotProbe: true } };
                if (name === 'relayTest') return { ok: true, message: '本地预算账本已就绪', messageEn: 'Local budget ledger ready' };
                if (name === 'relaySave') {
                  const slug = (p.id || p.label || 'b').toLowerCase().replace(/[^a-z0-9_-]+/g, '-');
                  sRelays.push({ ...p, slug, host: 'local', hasSecret: true });
                  return { ok: true, relays: [...sRelays] };
                }
                if (name === 'relayDelete') {
                  const idx = sRelays.findIndex((r) => r.slug === p.slug);
                  if (idx >= 0) sRelays.splice(idx, 1);
                  return { ok: true, relays: [...sRelays] };
                }
                if (name === 'scanLocalSources') return { candidates: [{ id: 'or-scan', label: 'OpenRouter Scan', baseURL: 'https://openrouter.ai/api/v1', host: 'openrouter.ai', protocol: 'openrouter', source: 'env', apiKeyEnv: 'OPENROUTER_API_KEY', alreadyAdded: false }] };
                return { ok: true };
              },
            },
            storage: {
              get: (k, fb) => sStore.has(k) ? sStore.get(k) : fb,
              set: (k, v) => { sStore.set(k, v); for (const fn of sSubs.get(k) || []) fn(v); },
              subscribe: (k, fn) => { let s = sSubs.get(k); if (!s) { s = new Set(); sSubs.set(k, s); } s.add(fn); return () => s.delete(fn); },
            },
            register: () => () => {},
            settings: (comp) => { sComp = comp; },
          };
          const sDisp = new Function("host", '"use strict";\n' + t3xWebSrc)(sHost);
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
              else if (k.startsWith('on') && typeof v === 'function') {
                const evName = k.slice(2).toLowerCase();
                el.addEventListener(evName, v);
                if (evName === 'change' && vn.tag === 'input' && (vn.props.type || 'text') !== 'checkbox') el.addEventListener('input', v);
              } else el.setAttribute(k, String(v));
            }
            for (const ch of vn.children || []) el.appendChild(toDom(ch));
            if (vn.tag === 'select' && vn.props && vn.props.value !== undefined) el.value = String(vn.props.value);
            return el;
          };
          const uiMock = {
            Section: ({ title, children }) => sHost.h('section', null, sHost.h('h3', null, title), ...(Array.isArray(children) ? children : [children])),
            Row: ({ title, description, control }) => sHost.h('div', null, sHost.h('div', null, title), sHost.h('div', null, description), control),
            Switch: ({ checked, onCheckedChange }) => sHost.h('input', { type: 'checkbox', checked, onChange: (e) => onCheckedChange(!!e.target.checked) }),
          };
          sRender = () => { sIdx = 0; sFx = []; sRoot.replaceChildren(toDom(sComp({ ui: uiMock }))); for (const ef of sFx) ef(); };
          sRender(); await wait(50);
          const errPillText = sRoot.querySelector('.relay-err-pill')?.textContent || '';
          const findBtn = (t) => { const list = Array.from(sRoot.querySelectorAll('button')).filter((b) => b.textContent.trim() === t && !b.disabled); return list[list.length - 1]; };
          findBtn('添加').click(); await wait(30);
          const protoSel = sRoot.querySelectorAll('select')[1];
          protoSel.value = 'budget'; protoSel.dispatchEvent(new Event('change')); await wait(30);
          const lblInp = sRoot.querySelector('input[placeholder*="预算"]');
          lblInp.value = 'OpenAI Budget'; lblInp.dispatchEvent(new Event('input')); await wait(20);
          findBtn('测试').click(); await wait(40);
          findBtn('保存').click(); await wait(40);
          const savedVisible = sRoot.textContent.includes('OpenAI Budget');
          sStore.set('langPref', 'en');
          for (const fn of sSubs.get('langPref') || []) fn('en');
          await wait(40);
          const sEnNoCjk = !cjkRe.test((sRoot.textContent || '').replace(/简体中文/g, ''));
          sDisp(); sRoot.remove();

          // V200: onboarding empty state, multi-currency balances subtotal, lowBalanceFirst sorting, Budget Ledger 2.0 monthly calibration, zero UTC+8 hardcode
          const obBox = document.createElement('div'); obBox.style.width = '292px'; document.body.appendChild(obBox);
          let openedSettings = false;
          const obv = jadeMount(obBox, async () => {}, () => {}, { persist: false, open: true, openSettings: () => { openedSettings = true; } });
          obv.update([], [], null, { hydrated: true }); await wait(30);
          const obBtns = Array.from(obBox.shadowRoot.querySelectorAll('.empty-onboard-acts button')).map((b) => b.textContent.trim());
          obBox.shadowRoot.querySelector('.empty-onboard-acts button.primary')?.click();
          const hasSkelAfterHydrateFalse = (() => {
            obv.update([], [], null, { hydrated: false });
            return obv.update && obBox.shadowRoot.querySelectorAll('.skel-row').length === 2;
          })();
          obv.dispose(); obBox.remove();

          const b2Box = document.createElement('div'); b2Box.style.width = '292px'; document.body.appendChild(b2Box);
          const b2v = jadeMount(b2Box, async () => {}, () => {}, { persist: false, open: true });
          const balProviders = [{
            instanceId: "balances", driver: "balances", enabled: true, displayName: "余额",
            channels: [
              { id: "bal:or", brand: "openrouter", name: "OpenRouter", tag: "官方", windows: [{ id: "or", kind: "other", label: "余额 $24.5", usedPercent: 0, resetsAt: null }] },
              { id: "bal:ds", brand: "deepseek", name: "DeepSeek", tag: "官方", windows: [{ id: "ds", kind: "other", label: "余额 ¥68", usedPercent: 0, resetsAt: null }] },
              { id: "bal:low", brand: "relay", name: "LowRelay", tag: "中转", windows: [{ id: "lw", kind: "other", label: "余额 $0.5", usedPercent: 0, resetsAt: null }] },
            ],
            usageLimits: { checkedAt: now, windows: [] },
          }];
          b2v.update(balProviders, [], null, { lowBalanceFirst: true, history: { relayMeta: { low: { warnBelow: 5, hotBelow: 1, protocol: "litellm" } }, health: { relayMetrics: { low: { latencyMs: 120, lastOkAt: Math.floor(Date.now() / 1000) } } }, budgets: [{ id: "b1", label: "Monthly API", budgetTotal: 50, budgetCycle: "monthly", budgetResetDay: 1, unit: "$" }] } });
          await wait(30);
          const balSubtotal = b2Box.shadowRoot.querySelector('.bal-subtotal')?.textContent || '';
          const firstBalName = b2Box.shadowRoot.querySelector('.bal-row .sub-name')?.textContent || '';
          b2v.dispose(); b2Box.remove();

          const tzBox = document.createElement('div'); tzBox.style.width = '292px'; document.body.appendChild(tzBox);
          const tzv = jadeMount(tzBox, async () => {}, () => {}, { persist: false, open: true });
          tzv.update([{ instanceId: "codex", driver: "codex", enabled: true, displayName: "Codex", usageLimits: { checkedAt: now, windows: [{ id: "primary", kind: "weekly", label: "Weekly", usedPercent: 12, resetsAt: h(90) }] } }], [], null, { langPref: "en" });
          await wait(30);
          const tipEn = tzBox.shadowRoot.querySelector('.line')?.title || '';
          tzv.dispose(); tzBox.remove();

          // V201: missing-carrier guard in restoreRows preserves transiently dropped DSH when fresh still has Codex/Antigravity,
          // while intentional empty fresh ([]) stays empty for onboarding.
          const mBox = document.createElement('div'); mBox.style.width = '292px'; document.body.appendChild(mBox);
          const mv = jadeMount(mBox, async () => {}, () => {}, { persist: true, scope: 'v201-miss', open: false });
          const fullSet = [
            { instanceId: "codex", driver: "codex", enabled: true, displayName: "Codex", usageLimits: { checkedAt: now, windows: [{ id: "primary", kind: "weekly", label: "Weekly", usedPercent: 5, resetsAt: h(90) }] } },
            { instanceId: "antigravity", driver: "antigravity", enabled: true, displayName: "Antigravity", usageLimits: { checkedAt: now, windows: [{ id: "gemini-5h", kind: "session", label: "Session", usedPercent: 30, resetsAt: h(2) }] } },
            { instanceId: "dsh-acp", driver: "dsh-acp", enabled: true, displayName: "DSH", usageLimits: { checkedAt: now, windows: [{ id: "go_rolling", kind: "session", label: "5 小时", usedPercent: 10, resetsAt: h(3) }] } },
          ];
          mv.update(fullSet, [], null, {}); await wait(20);
          const beforeNames = Array.from(mBox.shadowRoot.querySelectorAll('.item .name')).map((el) => el.textContent);
          mv.update(fullSet.slice(0, 2), [], null, {}); await wait(20);
          const afterDropNames = Array.from(mBox.shadowRoot.querySelectorAll('.item .name')).map((el) => el.textContent);
          mv.update([], [], null, { hydrated: true }); await wait(20);
          const emptyCount = mBox.shadowRoot.querySelectorAll('.item').length;
          mv.dispose(); mBox.remove();

          // V201: mergeBuiltinGroups deduplicates when live DSH present, and injects DSH when absent from useLimits()
          const bgMock = [
            { id: "dsh-go", name: "DSH · Go", providerInstanceId: "dsh-acp", checkedAt: now, windows: [{ id: "go_rolling", kind: "session", label: "5 小时", usedPercent: 10, resetsAt: h(3) }] },
            { id: "dsh-relay-workbuddy-local", name: "DSH · WorkBuddy", plan: "中转", providerInstanceId: "dsh-acp", checkedAt: now, windows: [{ id: "relay_workbuddy-local_bal", kind: "other", label: "余额 6053", usedPercent: 0 }] },
          ];
          const mgHost = (() => {
            const outSt = []; let hi = 0, fx = [], comp = null;
            const mgR = {
              useState: (init) => { const i = hi++; if (!(i in outSt)) outSt[i] = typeof init === 'function' ? init() : init; return [outSt[i], (v) => { outSt[i] = typeof v === 'function' ? v(outSt[i]) : v; }]; },
              useReducer: (r, init) => { const i = hi++; if (!(i in outSt)) outSt[i] = init; return [outSt[i], () => {}]; },
              useRef: (init) => { const i = hi++; if (!(i in outSt)) outSt[i] = { current: init }; return outSt[i]; },
              useMemo: (fn) => fn(),
              useCallback: (fn) => fn,
              useEffect: (fn) => fx.push(fn),
            };
            let curG = [
              { id: "codex", name: "Codex", driver: "codex", windows: [{ id: "primary", kind: "weekly", usedPercent: 5, resetsAt: h(90) }], checkedAt: now },
            ];
            const hostObj = {
              React: mgR, h: (tag, props, ...c) => ({ tag, props: props || {}, children: c }),
              t: (z) => z,
              agent: { useLimits: () => ({ groups: curG, notices: [] }), useUsage: () => null },
              server: { call: async (name) => name === 'history' ? { ...window.__MOCK_HISTORY, builtinGroups: bgMock } : null },
              storage: { get: (_, fb) => fb, set: () => {}, subscribe: () => () => {} },
              register: (slot, c) => { if (slot === 'app') comp = c; return () => {}; },
              settings: () => {},
            };
            const dFn = new Function('host', '"use strict";\n' + t3xWebSrc)(hostObj);
            const cardEl = document.createElement('div'); cardEl.setAttribute('data-thread-details-card', 'v201');
            document.body.appendChild(cardEl);
            const runCycle = () => { hi = 0; fx = []; const v = comp(); if (v && typeof v.tag === 'function') v.tag(v.props); for (const f of fx) f(); };
            return { cardEl, runCycle, setGroups: (g) => { curG = g; }, dispose: () => { dFn(); cardEl.remove(); } };
          })();
          mgHost.runCycle(); await wait(60);
          mgHost.runCycle(); await wait(40);
          const mgTiles = Array.from(mgHost.cardEl.querySelector('[data-t3x-quota-slot="details"]')?.firstElementChild?.shadowRoot?.querySelectorAll('.item .name') || []).map((e) => e.textContent);
          mgHost.dispose();

          return {
            v120: { quadCols, balTileWarn, hasUnlim, hasBalWarn, hasAvg, jumpedOk },
            l1: {
              autoEnTitle, autoZhTitle,
              cjkCard: cjkRe.test(cardEnTxt), cjkMenu: cjkRe.test(menuEnTxt), cjkTitles: cjkRe.test(titlesEn),
              cjkAria: cjkRe.test(ariaEn), cjkErr: cjkRe.test(errEnTxt), cjkTrends: cjkRe.test(trendsEnTxt), cjkTrendsAria: cjkRe.test(trendsAriaEn),
            },
            q1: { errPillText, savedVisible, sEnNoCjk },
            v200: { obBtns, openedSettings, hasSkelAfterHydrateFalse, balSubtotal, firstBalName, hasUtc8Hardcode: /UTC\+8|北京时间/.test(tipEn) },
            v201: { beforeNames, afterDropNames, emptyCount, mgTiles },
          };
        }""",
        [t3x_web_js],
    )
    v120, l1, q1, v200, v201 = out["v120"], out["l1"], out["q1"], out["v200"], out["v201"]
    assert v120 == {"quadCols": "2", "balTileWarn": True, "hasUnlim": True, "hasBalWarn": True, "hasAvg": False, "jumpedOk": True}, v120
    assert l1["autoEnTitle"] == "Quota" and l1["autoZhTitle"] == "额度", l1
    assert not any((l1["cjkCard"], l1["cjkMenu"], l1["cjkTitles"], l1["cjkAria"], l1["cjkErr"], l1["cjkTrends"], l1["cjkTrendsAria"])), l1
    assert "401" in q1["errPillText"] and "退避" in q1["errPillText"] and q1["savedVisible"] is True and q1["sEnNoCjk"] is True, q1
    assert v200["obBtns"] == ["设置", "刷新"] and v200["openedSettings"] is True and v200["hasSkelAfterHydrateFalse"] is True, v200
    assert "3 源" in v200["balSubtotal"] and "$25" in v200["balSubtotal"] and "¥68" in v200["balSubtotal"], v200
    assert v200["firstBalName"] == "LowRelay" and v200["hasUtc8Hardcode"] is False, v200
    assert "DSH" in v201["beforeNames"] and "DSH" in v201["afterDropNames"] and v201["emptyCount"] == 0, v201
    assert "DSH" in v201["mgTiles"] and v201["mgTiles"].count("DSH") == 1, v201
    print("V201_ALL_BALANCES_LANG_SETTINGS_ZEROVANISH_OK:", json.dumps(out, ensure_ascii=False))

    # O3 (low-quota one-time desktop alerts) + O4 (Ctrl+K command palette registration & execution)
    o34 = page.evaluate(
        r"""async ([t3xWebSrc, pkgVersion]) => {
          const wait = (ms) => new Promise((r) => setTimeout(r, ms));
          const store = new Map();
          const subs = new Map();
          const alerts = [];
          const copied = [];
          const toasts = [];
          const cmds = new Map();
          const webhookCalls = [];
          const traySets = [];
          let trayClears = 0;
          let traySelFn = null;
          let refreshCalls = 0;
          const now = new Date().toISOString();
          const resetFuture = new Date(Date.now() + 3600000).toISOString();
          let curLimits = {
            loaded: true,
            groups: [
              { id: "codex", name: "Codex", driver: "codex", checkedAt: now, windows: [{ id: "weekly", kind: "weekly", label: "Weekly", usedPercent: 95, refill: { at: resetFuture } }] },
              { id: "bal-relay-openrouter", name: "余额 · OpenRouter", driver: "", checkedAt: now, windows: [{ id: "or", kind: "other", label: "余额 $0.50", usedPercent: 0, resetsAt: null }] },
            ],
          };
          const states = []; let hi = 0; let fx = []; let comp = null; let settingsComp = null; let run = null;
          const React = {
            useState(i) { const idx = hi++; if (!(idx in states)) states[idx] = typeof i === "function" ? i() : i; return [states[idx], (v) => { const n = typeof v === "function" ? v(states[idx]) : v; if (n !== states[idx]) { states[idx] = n; queueMicrotask(run); } }]; },
            useReducer(r, i) { const idx = hi++; if (!(idx in states)) states[idx] = i; return [states[idx], (a) => { states[idx] = r(states[idx], a); queueMicrotask(run); }]; },
            useRef(i) { const idx = hi++; if (!(idx in states)) states[idx] = { current: i }; return states[idx]; },
            useMemo(fn, d) { const idx = hi++; const p = states[idx]; if (!p || !d || !p.d || d.length !== p.d.length || d.some((x, k) => !Object.is(x, p.d[k]))) states[idx] = { v: fn(), d }; return states[idx].v; },
            useCallback(fn, d) { return React.useMemo(() => fn, d); },
            useEffect(fn, d) { const idx = hi++; const p = states[idx]; if (!p || !d || !p.d || d.length !== p.d.length || d.some((x, k) => !Object.is(x, p.d[k]))) { states[idx] = { d, c: p && p.c }; fx.push(() => { if (typeof states[idx].c === "function") try { states[idx].c(); } catch {} states[idx].c = fn(); }); } },
          };
          const h = (tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() });
          const host = {
            React, h,
            t: (zh, en) => zh,
            agent: { useLimits: () => curLimits, useUsage: () => null },
            server: { call: async (n, p) => {
              if (n === "refresh") { refreshCalls++; return { ok: true, history: { health: { ok: true, statusAt: Date.now() }, relayMeta: {} } }; }
              if (n === "exportDiagnostics") return { schemaVersion: 1, version: pkgVersion, ok: true };
              if (n === "doctor") return { schemaVersion: 1, version: pkgVersion, ok: true, passed: 6, total: 6, hints: [] };
              if (n === "history") return { health: { ok: true, statusAt: Date.now() }, relayMeta: {} };
              if (n === "webhookConfigGet") return { configured: false, host: "" };
              if (n === "webhookNotify") { webhookCalls.push(p); return { ok: true, status: 200 }; }
              return null;
            } },
            tray: {
              set: async (spec) => { traySets.push(spec); },
              clear: async () => { trayClears++; },
              onSelect: (fn) => { traySelFn = fn; return () => { traySelFn = null; }; },
            },
            storage: {
              get: (k, fb) => store.has(k) ? store.get(k) : fb,
              set: (k, v) => { store.set(k, v); const s = subs.get(k); if (s) for (const fn of s) fn(v); },
              subscribe: (k, fn) => { let s = subs.get(k); if (!s) { s = new Set(); subs.set(k, s); } s.add(fn); return () => s.delete(fn); },
            },
            system: {
              notify: async (n) => { alerts.push(n); },
              copy: async (txt) => { copied.push(txt); },
            },
            toast: (msg) => { toasts.push(msg); },
            commands: {
              register: (c) => { cmds.set(c.id, c); return () => { cmds.delete(c.id); }; },
            },
            register: (slot, fn) => { if (slot === "app") comp = fn; return () => {}; },
            settings: (fn) => { settingsComp = fn; },
          };
          const dispose = new Function("host", '"use strict";\n' + t3xWebSrc)(host);
          run = () => { hi = 0; fx = []; const v = comp(); if (v && typeof v.tag === "function") v.tag(v.props); for (const f of fx) f(); };
          // Check Settings row exists and default OFF
          const rows = [];
          const ui = { Section: ({ children }) => children, Row: (p) => p, Switch: (p) => p };
          const oldUS = React.useState, oldUE = React.useEffect;
          const ss = []; let si = 0;
          React.useState = (i) => { const idx = si++; if (!(idx in ss)) ss[idx] = typeof i === "function" ? i() : i; return [ss[idx], () => {}]; };
          React.useEffect = () => {};
          try {
            const outS = settingsComp({ ui });
            const collect = (n) => { if (!n) return; if (Array.isArray(n)) return n.forEach(collect); if (n.tag === ui.Row) rows.push(n.props.key || n.props.title); else if (Array.isArray(n.children)) n.children.forEach(collect); };
            collect(outS);
          } finally { React.useState = oldUS; React.useEffect = oldUE; }
          const hasNotifySetting = rows.some((x) => x === "notifyLowQuota");
          const hasTraySetting = rows.some((x) => x === "traySummary");
          const hasWebhookSetting = rows.some((x) => x === "webhookAlert");
          const hasProjectLinks = rows.some((x) => x === "projectLinks");
          const settingsHasGithubUrl = JSON.stringify(settingsComp ? (() => {
            const oldUS2 = React.useState, oldUE2 = React.useEffect;
            const ss2 = []; let si2 = 0;
            React.useState = (i) => { const idx = si2++; if (!(idx in ss2)) ss2[idx] = typeof i === "function" ? i() : i; return [ss2[idx], () => {}]; };
            React.useEffect = () => {};
            try { return settingsComp({ ui }); } finally { React.useState = oldUS2; React.useEffect = oldUE2; }
          })() : null).includes("https://github.com/lxwxy62-design/t3code-quota-panel");
          run(); await wait(60);
          const alertsWhenOff = alerts.length;
          // Turn ON notifyLowQuota -> expects 1 pct alert + 1 bal alert (and webhookNotify calls); rerun -> still 2 (deduped!)
          host.storage.set("notifyLowQuota", true);
          await wait(80);
          const alertsFirstOn = alerts.length;
          const webhookCountOn = webhookCalls.length;
          run(); await wait(60);
          const alertsDedup = alerts.length;
          // G4: turn ON traySummary -> calls host.tray.set with PNG data URL icon + items; turn OFF -> calls clear
          host.storage.set("traySummary", true);
          run(); await wait(40);
          const traySetCount = traySets.length;
          const trayHasPng = traySets.length > 0 && String(traySets[0].icon || "").startsWith("data:image/png;base64,");
          host.storage.set("traySummary", false);
          run(); await wait(40);
          const trayClearedOnOff = trayClears;
          // O4 commands
          const cmdIds = [...cmds.keys()].sort();
          await cmds.get("quota-refresh").run();
          cmds.get("quota-toggle-mode").run();
          const remAfterToggle = store.get("remaining");
          cmds.get("quota-toggle-summary").run();
          const sumAfterToggle = store.get("summaryStyle");
          await cmds.get("quota-export-diagnostics").run();
          await cmds.get("quota-doctor").run();
          dispose();
          const cmdCountAfterDispose = cmds.size;
          return {
            hasNotifySetting, hasTraySetting, hasWebhookSetting, hasProjectLinks, settingsHasGithubUrl,
            alertsWhenOff, alertsFirstOn, alertsDedup, webhookCountOn,
            traySetCount, trayHasPng, trayClearedOnOff,
            cmdIds, refreshCalls, remAfterToggle, sumAfterToggle,
            copiedDiag: copied.length ? JSON.parse(copied[0]).version : null,
            copiedDoctor: copied.length > 1 ? JSON.parse(copied[1]).passed : null,
            toastCount: toasts.length, cmdCountAfterDispose,
          };
        }""",
        [t3x_web_js, pkg_version],
    )
    assert o34["hasNotifySetting"] is True and o34["hasTraySetting"] is True and o34["hasWebhookSetting"] is True and o34["hasProjectLinks"] is True and o34["settingsHasGithubUrl"] is True, o34
    assert o34["alertsWhenOff"] == 0 and o34["alertsFirstOn"] == 2 and o34["alertsDedup"] == 2 and o34["webhookCountOn"] == 2, o34
    assert o34["traySetCount"] >= 1 and o34["trayHasPng"] is True and o34["trayClearedOnOff"] >= 1, o34
    assert o34["cmdIds"] == ["quota-doctor", "quota-export-diagnostics", "quota-refresh", "quota-toggle-mode", "quota-toggle-summary"], o34
    assert o34["refreshCalls"] == 1 and o34["remAfterToggle"] is False and o34["sumAfterToggle"] == "ring", o34
    assert o34["copiedDiag"] == pkg_version and o34["copiedDoctor"] == 6 and o34["toastCount"] == 5 and o34["cmdCountAfterDispose"] == 0, o34
    print("O3_O4_ALERTS_AND_COMMANDS_OK:", json.dumps(o34, ensure_ascii=False))
