"""Card layout, side-left popover, hover crossfade, rollover, and keyboard E2E checks."""
from __future__ import annotations

import json
import re
from pathlib import Path

_ROOT = Path(__file__).resolve().parent.parent.parent


def run_card_and_popover_tests(page, t3x_web_js: str) -> None:
    pkg_version = (_ROOT / "VERSION").read_text(encoding="utf-8").strip()
    res = page.evaluate(
        r"""async ([t3xWebSrc]) => {
          function makeReactHost(initLimits, locale = "zh") {
            const storageMap = new Map(), storageListeners = new Map();
            let curLimits = initLimits, settingsComp = null, appComp = null;
            const slots = [], states = [];
            let hookIdx = 0, activeRender = null, pendingEffects = [];
            const rerender = () => { if (activeRender) activeRender(); };
            const React = {
              useState(init) {
                const i = hookIdx++;
                if (!(i in states)) states[i] = typeof init === "function" ? init() : init;
                return [states[i], (val) => { const next = typeof val === "function" ? val(states[i]) : val; if (next !== states[i]) { states[i] = next; queueMicrotask(rerender); } }];
              },
              useReducer(red, init) {
                const i = hookIdx++;
                if (!(i in states)) states[i] = init;
                return [states[i], (act) => { states[i] = red(states[i], act); queueMicrotask(rerender); }];
              },
              useRef(init) { const i = hookIdx++; if (!(i in states)) states[i] = { current: init }; return states[i]; },
              useMemo(fn, deps) {
                const i = hookIdx++;
                const prev = states[i];
                if (!prev || !deps || !prev.deps || deps.length !== prev.deps.length || deps.some((d, k) => !Object.is(d, prev.deps[k]))) {
                  states[i] = { val: fn(), deps };
                }
                return states[i].val;
              },
              useCallback(fn, deps) { return React.useMemo(() => fn, deps); },
              useEffect(fn, deps) {
                const i = hookIdx++;
                const prev = states[i];
                if (!prev || !deps || !prev.deps || deps.length !== prev.deps.length || deps.some((d, k) => !Object.is(d, prev.deps[k]))) {
                  states[i] = { deps, cleanup: prev && prev.cleanup };
                  pendingEffects.push(() => { if (typeof states[i].cleanup === "function") try { states[i].cleanup(); } catch {} states[i].cleanup = fn(); });
                }
              },
            };
            const h = (tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() });
            const host = {
              React, h,
              t: (zh, en) => locale === "en" ? en : zh,
              agent: { useLimits: () => curLimits, useUsage: () => null },
              server: { call: async (name) => name === "history" ? window.__MOCK_HISTORY : (name === "health" ? window.__MOCK_HISTORY.health : null) },
              storage: {
                get: (k, fb) => storageMap.has(k) ? storageMap.get(k) : fb,
                set: (k, v) => { storageMap.set(k, v); const s = storageListeners.get(k); if (s) for (const fn of s) fn(v); },
                subscribe: (k, fn) => { let s = storageListeners.get(k); if (!s) { s = new Set(); storageListeners.set(k, s); } s.add(fn); return () => s.delete(fn); },
              },
              register: (slot, comp) => { slots.push(slot); if (slot === "app") appComp = comp; return () => {}; },
              settings: (comp) => { settingsComp = comp; },
              setLimits: (next) => { curLimits = next; rerender(); },
              mount: () => {
                activeRender = () => {
                  hookIdx = 0; pendingEffects = [];
                  if (appComp) { const v = appComp(); if (v && typeof v.tag === "function") v.tag(v.props); }
                  for (const ef of pendingEffects) ef();
                };
                activeRender();
              },
              getSettingsRows: () => {
                const rows = [];
                const ui = { Section: ({ children }) => children, Row: (props) => props, Switch: (props) => props };
                const oldUS = React.useState, oldUE = React.useEffect;
                const sStates = []; let si = 0;
                React.useState = (init) => { const idx = si++; if (!(idx in sStates)) sStates[idx] = typeof init === "function" ? init() : init; return [sStates[idx], () => {}]; };
                React.useEffect = () => {};
                let out;
                try { out = settingsComp({ ui }); } finally { React.useState = oldUS; React.useEffect = oldUE; }
                const collect = (n) => { if (!n) return; if (Array.isArray(n)) return n.forEach(collect); if (n.tag === ui.Row) rows.push(n.props); else if (Array.isArray(n.children)) n.children.forEach(collect); };
                collect(out);
                return rows;
              },
              cleanup: () => { for (const s of states) if (s && typeof s.cleanup === "function") try { s.cleanup(); } catch {} },
            };
            return host;
          }

          const wait = (ms) => new Promise((r) => setTimeout(r, ms));
          const runHost = makeReactHost(window.__LIVE_GROUPS, "zh");
          const disposeFn = new Function("host", '"use strict";\n' + t3xWebSrc)(runHost);
          runHost.mount();
          await wait(120);

          const openCard = document.querySelector('[data-thread-details-card="open"]');
          const closedSR = document.querySelector('[data-thread-details-card="closed"] [data-t3x-quota-slot="details"]').firstElementChild.shadowRoot;
          const openSR = openCard.querySelector('[data-t3x-quota-slot="details"]').firstElementChild.shadowRoot;
          if (closedSR.querySelector('.shell').dataset.open === "true") closedSR.querySelector('.chev-btn').click();
          if (openSR.querySelector('.shell').dataset.open !== "true") openSR.querySelector('.chev-btn').click();
          await wait(80);

          const headActionButtons = Array.from(openSR.querySelectorAll('.head-actions > button')).map((b) => b.className);
          const noStatusDots = openSR.querySelectorAll('.health-dot, .stale-dot, .aux-alert-dot').length === 0;
          const menuBtn = openSR.querySelector('.menu-btn');
          const morePop = openSR.querySelector('.more-pop');
          const noMenuRole = !menuBtn.hasAttribute('aria-haspopup') && !morePop.hasAttribute('role');
          const tiles = Array.from(closedSR.querySelectorAll('.item')).map((el) => ({ name: el.querySelector('.name')?.textContent, pct: el.querySelector('.pct')?.textContent }));

          const agyGrp = Array.from(openSR.querySelectorAll('section.group'))[1];
          const agyNameRect = agyGrp.querySelector('.group-name').getBoundingClientRect();
          const auxToggleBtn = agyGrp.querySelector('.group-head .aux-toggle-btn');
          const auxBtnRect = auxToggleBtn.getBoundingClientRect();
          const auxGapFromName = Math.round((auxBtnRect.left - agyNameRect.right) * 10) / 10;
          const auxCollapsedInfo = {
            exists: !!auxToggleBtn,
            text: auxToggleBtn.textContent.trim(),
            expanded: auxToggleBtn.getAttribute('aria-expanded'),
            lines: agyGrp.querySelectorAll('.line.aux-line').length,
          };

          // U1: open popover -> sits to LEFT of card with ZERO overlap, zero .pop-dot, 3 pref strips + 3 pure actions
          menuBtn.click(); await wait(60);
          const popRect = morePop.getBoundingClientRect();
          const cardRect = openCard.getBoundingClientRect();
          const u1Pop = {
            open: morePop.matches(':popover-open'),
            side: morePop.dataset.side,
            zeroOverlap: popRect.right <= cardRect.left - 4,
            dotCount: morePop.querySelectorAll('.pop-dot').length,
            prefRows: Array.from(morePop.querySelectorAll('.pop-pref-row')).map((r) => r.dataset.pref),
            actions: Array.from(morePop.querySelectorAll('.pop-item')).map((b) => b.dataset.act),
            defaultPopResetCount: morePop.querySelectorAll('.pop-reset').length,
            popFootZh: morePop.querySelector('.pop-foot')?.textContent?.trim() || '',
            selectedCount: openSR.querySelectorAll('section.group.selected, .item.active').length,
          };
          const popChkLabels = Array.from(morePop.querySelectorAll('.pop-chk input')).map((i) => i.getAttribute('aria-label'));
          if (morePop.matches(':popover-open')) morePop.hidePopover();
          await wait(30);

          // Expand left-hugging Antigravity extra pool chevron (S1: flattened direct children, zero .sub-aux-body)
          auxToggleBtn.click(); await wait(180);
          const agyGrpExp = Array.from(openSR.querySelectorAll('section.group'))[1];
          const auxHeadEl = agyGrpExp.querySelector('.aux-head');
          const auxHeadCs = getComputedStyle(auxHeadEl);
          const auxExpInfo = {
            expanded: agyGrpExp.querySelector('.aux-toggle-btn')?.getAttribute('aria-expanded'),
            nestedSubAuxCount: agyGrpExp.querySelectorAll('.sub-aux-body').length,
            directAuxHead: auxHeadEl?.parentElement === agyGrpExp,
            lines: agyGrpExp.querySelectorAll(':scope > .line.aux-line').length,
            loudVals: agyGrpExp.querySelectorAll('.line.aux-line .val.warn, .line.aux-line .val.hot').length,
            borderTop: auxHeadCs.borderTopWidth,
            opacity: auxHeadCs.opacity,
          };
          const allTracks = Array.from(openSR.querySelectorAll('section.group .line .track'));
          const tL = allTracks.map((t) => Math.round(t.getBoundingClientRect().left * 10) / 10);
          const tR = allTracks.map((t) => Math.round(t.getBoundingClientRect().right * 10) / 10);
          const vR = Array.from(openSR.querySelectorAll('section.group .line .val')).map((v) => Math.round(v.getBoundingClientRect().right * 10) / 10);
          const alignSpreads = {
            trackLeft: Math.round((Math.max(...tL) - Math.min(...tL)) * 10) / 10,
            trackRight: Math.round((Math.max(...tR) - Math.min(...tR)) * 10) / 10,
            valRight: Math.round((Math.max(...vR) - Math.min(...vR)) * 10) / 10,
            trackCount: allTracks.length,
          };
          agyGrpExp.querySelector('.aux-toggle-btn').click(); await wait(30);

          // Toggle Left -> Used via compact .pop-prefs strip & open Trends
          menuBtn.click(); await wait(50);
          morePop.querySelector('[data-pref="mode"] [data-value="used"]').click(); await wait(40);
          const modeUsedPressed = morePop.querySelector('[data-pref="mode"] [data-value="used"]').getAttribute('aria-pressed');
          morePop.querySelector('[data-pref="mode"] [data-value="rem"]').click(); await wait(30);
          morePop.querySelector('[data-act="trends"]').click(); await wait(50);
          const backArrowVisible = !openSR.querySelector('.back-icon').hasAttribute('hidden');
          const trendHeadTitle = openSR.querySelector('.bar-title')?.textContent || '';
          const trendCaptionRem = openSR.querySelector('.trend-caption')?.textContent || '';
          const defaultBadge = openSR.querySelector('.series .series-head small')?.textContent || '';
          openSR.querySelector('.trend-caption').click(); await wait(40);
          const trendCaptionUsed = openSR.querySelector('.trend-caption')?.textContent || '';
          openSR.querySelector('.trend-caption').click(); await wait(30);
          const firstPlot = openSR.querySelector('.series .plot');
          const plotWrap = firstPlot?.closest('.plot-wrap');
          const axisTop = plotWrap?.querySelector('.plot-axis.top')?.textContent || '';
          const axisBot = plotWrap?.querySelector('.plot-axis.bot')?.textContent || '';
          const pr = firstPlot.getBoundingClientRect();
          firstPlot.dispatchEvent(new PointerEvent('pointermove', { clientX: pr.left + pr.width * 0.5, clientY: pr.top + 10, bubbles: true }));
          const scrubBadgeEl = openSR.querySelector('.series .series-head small');
          const scrubActive = scrubBadgeEl?.textContent || '';
          const scrubHLineVis = firstPlot.querySelector('.scrub-hline')?.getAttribute('visibility') || '';
          const scrubClsOn = Boolean(scrubBadgeEl?.classList.contains('scrubbing'));
          firstPlot.dispatchEvent(new PointerEvent('pointerleave', { bubbles: true }));
          const scrubRestored = openSR.querySelector('.series .series-head small')?.textContent || '';
          // Keyboard scrub check
          firstPlot.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
          const kbLeft = openSR.querySelector('.series .series-head small')?.textContent || '';
          firstPlot.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          const kbEsc = openSR.querySelector('.series .series-head small')?.textContent || '';
          openSR.querySelector('.bar-toggle').click(); await wait(40);

          // Visibility filter & restore via popover
          menuBtn.click(); await wait(40);
          const getChk = (lbl) => Array.from(morePop.querySelectorAll('.pop-chk input')).find((i) => i.getAttribute('aria-label') === lbl);
          getChk('Codex').click(); await wait(50);
          const grpAfterHideCodex = Array.from(openSR.querySelectorAll('.group-name')).map((el) => el.textContent);
          morePop.querySelector('.pop-reset').click(); await wait(50);
          const restoredGroups = Array.from(openSR.querySelectorAll('.group-name')).map((el) => el.textContent);
          if (morePop.matches(':popover-open')) morePop.hidePopover();

          // Summary style switch (default bar -> ring -> bar) via compact .pop-prefs
          const settingsRowKeys = runHost.getSettingsRows().map((r) => r.key);
          const dshGrp = Array.from(openSR.querySelectorAll('section.group'))[2];
          const carrierColors = {
            codex: getComputedStyle(openSR.querySelectorAll('section.group')[0].querySelector('.fill.nonzero')).backgroundColor,
            agy: getComputedStyle(openSR.querySelectorAll('section.group')[1].querySelector('.fill.nonzero')).backgroundColor,
            dshBar: getComputedStyle(dshGrp.querySelector('.fill.nonzero')).backgroundColor,
          };
          const balRow = dshGrp.querySelector('.bal-row');
          const balInfo = {
            val: balRow?.querySelector('.bal-val')?.textContent,
            unit: balRow?.querySelector('.bal-unit')?.textContent,
            balMetaCount: dshGrp.querySelectorAll('.bal-meta').length,
            alt: balRow?.querySelector('.bal-right')?.dataset?.alt || '',
          };

          // Multi-relay 6-channel auto-collapse stress
          runHost.setLimits(window.__MANY_RELAYS_GROUP); await wait(60);
          const dshMany = Array.from(openSR.querySelectorAll('section.group'))[2];
          const collapsedChCount = dshMany.querySelectorAll('.sub-head, .bal-row').length;
          dshMany.querySelector('.more-ch-btn').click(); await wait(40);
          const expandedChCount = Array.from(openSR.querySelectorAll('section.group'))[2].querySelectorAll('.sub-head, .bal-row').length;

          // Aux-low must NEVER hijack Antigravity primary
          runHost.setLimits(window.__AUX_LOW_GROUP); await wait(60);
          const auxLowTiles = Array.from(openSR.querySelectorAll('.item')).map((el) => ({ name: el.querySelector('.name')?.textContent, pct: el.querySelector('.pct')?.textContent, alert: !!el.querySelector('.gauge.alert') }));
          const auxLowUrgentCount = openSR.querySelectorAll('.note.urgent').length;

          // Ring toggle check on closed card
          const cMenu = closedSR.querySelector('.menu-btn');
          const cPop = closedSR.querySelector('.more-pop');
          const defSummary = closedSR.querySelector('.shell').dataset.summary;
          cMenu.click(); await wait(40);
          cPop.querySelector('[data-pref="summary"] [data-value="ring"]').click(); await wait(40);
          const afterRing = closedSR.querySelector('.shell').dataset.summary;
          cPop.querySelector('[data-pref="summary"] [data-value="bar"]').click(); await wait(30);
          if (cPop.matches(':popover-open')) cPop.hidePopover();

          disposeFn();
          runHost.cleanup();

          // Narrow 238px + EN truncation gate
          const truncChecks = [292, 238].map((w) => {
            const box = document.createElement('div'); box.style.width = w + 'px'; document.body.appendChild(box);
            const v = jadeMount(box, async () => {}, () => {}, { persist: false, open: true });
            const now = new Date().toISOString();
            v.update([
              { instanceId: "codex", driver: "codex", enabled: true, displayName: "Codex", plan: "Pro 200", usageLimits: { checkedAt: now, windows: [{ id: "primary", kind: "weekly", label: "Weekly", usedPercent: 2, resetsAt: new Date(Date.now() + 192 * 3600000).toISOString() }] } },
              { instanceId: "antigravity", driver: "antigravity", enabled: true, displayName: "Antigravity", usageLimits: { checkedAt: now, windows: [{ id: "gemini-5h", kind: "session", label: "Session", usedPercent: 26, windowDurationMins: 300, resetsAt: new Date(Date.now() + 180 * 60000).toISOString() }, { id: "3p-5h", kind: "session", label: "Claude and GPT session", usedPercent: 10, windowDurationMins: 300, resetsAt: new Date(Date.now() + 180 * 60000).toISOString() }] } },
            ], [], null, {});
            const clipped = Array.from(box.shadowRoot.querySelectorAll('.stamp, .val, .label')).filter((el) => el.scrollWidth > el.clientWidth + 0.5 || el.scrollHeight > el.clientHeight + 0.5 || el.getBoundingClientRect().height > 26).length;
            v.dispose(); box.remove();
            return { w, clipped };
          });

          // Streaming MutationObserver short-circuit check
          const perfHost = {
            React: { useState: (i) => [typeof i === 'function' ? i() : i, () => {}], useReducer: (_r, i) => [i, () => {}], useRef: (i) => ({ current: i }), useMemo: (fn) => fn(), useCallback: (fn) => fn, useEffect: (fn) => { perfHost._fx.push(fn); } },
            _fx: [], h: (t, p, ...c) => ({ tag: t, props: p || {}, children: c.flat() }), t: (z) => z,
            agent: { useLimits: () => window.__LIVE_GROUPS, useUsage: () => null },
            server: { call: async () => window.__MOCK_HISTORY },
            storage: { get: (_k, fb) => fb, set: () => {}, subscribe: () => () => {} },
            register: (_s, comp) => { perfHost._comp = comp; return () => {}; },
            settings: () => {},
          };
          const perfDispose = new Function('host', t3xWebSrc)(perfHost);
          perfHost._comp();
          const perfCleanups = perfHost._fx.map((fn) => fn()).filter((c) => typeof c === 'function');
          await wait(30);
          const syncBefore = window.__t3xQuotaSyncCount || 0;
          const chatStream = document.createElement('div'); document.body.appendChild(chatStream);
          for (let i = 0; i < 400; i++) { const s = document.createElement('span'); s.textContent = 't' + i; chatStream.appendChild(s); }
          await wait(50);
          const syncDelta = (window.__t3xQuotaSyncCount || 0) - syncBefore;
          chatStream.remove();
          for (const c of perfCleanups) try { c(); } catch {}
          if (typeof perfDispose === 'function') perfDispose();

          // Fuzz check
          const fzBox = document.createElement('div'); document.body.appendChild(fzBox);
          const fzv = jadeMount(fzBox, async () => {}, () => {}, { persist: false, open: true });
          let fuzzErr = null;
          try {
            fzv.update(null, null, null, {});
            fzv.update([{ instanceId: 'x', driver: 'weird', displayName: 'X'.repeat(160), usageLimits: { checkedAt: 'bad', windows: [null, { id: 'a', usedPercent: NaN }] } }], [], null, {});
          } catch (e) { fuzzErr = String(e); }
          fzv.dispose(); fzBox.remove();

          return {
            headActionButtons, noStatusDots, noMenuRole, tiles, auxGapFromName, auxCollapsedInfo,
            u1Pop, popChkLabels, auxExpInfo, alignSpreads,
            modeUsedPressed, backArrowVisible, trendHeadTitle, trendCaptionRem, trendCaptionUsed, defaultBadge, axisTop, axisBot, scrubActive, scrubHLineVis, scrubClsOn, scrubRestored, kbLeft, kbEsc,
            grpAfterHideCodex, restoredGroups, settingsRowKeys, carrierColors, balInfo,
            collapsedChCount, expandedChCount, auxLowTiles, auxLowUrgentCount,
            defSummary, afterRing, truncChecks, syncDelta, fuzzErr,
          };
        }""",
        [t3x_web_js],
    )
    assert res["headActionButtons"] == ["icon-act menu-btn", "icon-act chev-btn"], res["headActionButtons"]
    assert res["noStatusDots"] is True and res["noMenuRole"] is True, res
    assert [t["pct"] for t in res["tiles"]] == ["88%", "62%", "87%"], res["tiles"]
    assert 0 <= res["auxGapFromName"] <= 12, f"Antigravity chevron must hug name on left: {res['auxGapFromName']}"
    assert res["auxCollapsedInfo"] == {"exists": True, "text": "", "expanded": "false", "lines": 0}, res["auxCollapsedInfo"]
    u1 = res["u1Pop"]
    assert u1["open"] is True and u1["side"] == "left" and u1["zeroOverlap"] is True, u1
    assert u1["dotCount"] == 0 and u1["selectedCount"] == 0, u1
    assert u1["prefRows"] == ["mode", "summary", "lang"] and u1["actions"] == ["trends", "refresh", "usage"], u1
    assert u1["defaultPopResetCount"] == 0 and u1["popFootZh"].startswith("更新于 "), u1
    assert res["auxExpInfo"]["expanded"] == "true" and res["auxExpInfo"]["nestedSubAuxCount"] == 0 and res["auxExpInfo"]["directAuxHead"] is True and res["auxExpInfo"]["lines"] == 2 and res["auxExpInfo"]["loudVals"] == 0 and res["auxExpInfo"]["opacity"] == "1", res["auxExpInfo"]
    al = res["alignSpreads"]
    assert al["trackCount"] >= 8 and al["trackLeft"] <= 1.5 and al["trackRight"] <= 1.5 and al["valRight"] <= 1.5, al
    assert res["modeUsedPressed"] == "true" and res["backArrowVisible"] is True and res["trendHeadTitle"] == "趋势分析" and res["trendCaptionRem"] == "剩余" and res["trendCaptionUsed"] == "已用", res
    assert res["axisTop"] == "100%" and res["axisBot"] == "0%" and res["scrubHLineVis"] == "visible" and res["scrubClsOn"] is True, res
    assert res["scrubActive"] != "" and res["scrubRestored"] == res["defaultBadge"] and res["kbLeft"] != "" and res["kbEsc"] == res["defaultBadge"], res
    assert res["grpAfterHideCodex"] == ["Antigravity", "DSH"] and res["restoredGroups"] == ["Codex", "Antigravity", "DSH"], res
    assert "langPref" in res["settingsRowKeys"] and "health" in res["settingsRowKeys"] and "summaryRing" in res["settingsRowKeys"] and "copilotProbe" in res["settingsRowKeys"] and "relayActions" in res["settingsRowKeys"], res["settingsRowKeys"]
    assert res["balInfo"] == {"val": "5,553", "unit": "积分", "balMetaCount": 0, "alt": "今日 -62"}, res["balInfo"]
    assert res["collapsedChCount"] == 4 and res["expandedChCount"] == 6, res
    assert [t["pct"] for t in res["auxLowTiles"]] == ["98%", "81%", "87%"] and not any(t["alert"] for t in res["auxLowTiles"]) and res["auxLowUrgentCount"] == 0, res
    assert res["defSummary"] == "bar" and res["afterRing"] == "ring", res
    assert all(tc["clipped"] == 0 for tc in res["truncChecks"]), res["truncChecks"]
    assert res["syncDelta"] == 0 and res["fuzzErr"] is None, res
    print("U1_AND_CARD_POPOVER_OK:", json.dumps({"side": u1["side"], "zeroOverlap": u1["zeroOverlap"], "auxGap": res["auxGapFromName"], "align": al, "dots": u1["dotCount"], "sel": u1["selectedCount"]}, ensure_ascii=False))

    # Real hover check for in-place crossfade (bar stamp + credit row)
    hover_pt = page.evaluate(
        r"""() => {
          const box = document.createElement('div'); box.id = 'hv-b'; box.style.width = '292px'; document.body.appendChild(box);
          const v = jadeMount(box, async () => {}, () => {}, { persist: false, open: true });
          v.update([{ instanceId: "antigravity", driver: "antigravity", enabled: true, displayName: "Antigravity", usageLimits: { checkedAt: new Date().toISOString(), windows: [{ id: "gemini-5h", kind: "session", label: "Session", usedPercent: 38, windowDurationMins: 300, resetsAt: new Date(Date.now() + 62 * 60000).toISOString() }] } }], [], null, {});
          window.__hvView = v;
          const r = box.shadowRoot.querySelector('.line').getBoundingClientRect();
          return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 };
        }"""
    )
    page.mouse.move(hover_pt["x"], hover_pt["y"])
    page.wait_for_timeout(200)
    hm = page.evaluate(r"""() => {
      const st = document.getElementById('hv-b').shadowRoot.querySelector('.stamp');
      const out = { mainOp: parseFloat(getComputedStyle(st.querySelector('.stamp-main')).opacity), altOp: parseFloat(getComputedStyle(st, '::after').opacity) };
      window.__hvView.dispose(); document.getElementById('hv-b').remove(); delete window.__hvView;
      return out;
    }""")
    assert hm["mainOp"] <= 0.05 and hm["altOp"] >= 0.9, hm
    print("HOVER_H1_OK:", json.dumps(hm))

    # O1: adaptive column non-clipping across narrow widths (205..280px) & 3-way right-side popover fallback
    o1 = page.evaluate(
        r"""async () => {
          const wait = (ms) => new Promise((r) => setTimeout(r, ms));
          const now = new Date().toISOString();
          const t = (h) => new Date(Date.now() + h * 3600000).toISOString();
          const providers = [
            { instanceId: "antigravity", driver: "antigravity", enabled: true, displayName: "Antigravity", official: true,
              usageLimits: { checkedAt: now, windows: [
                { id: "gemini-5h", kind: "session", label: "Gemini 5h", usedPercent: 46.2, resetsAt: t(4) },
                { id: "gemini-weekly", kind: "weekly", label: "Gemini 周", usedPercent: 0, resetsAt: t(140) },
                { id: "3p-5h", kind: "session", label: "Claude and GPT session", usedPercent: 0, resetsAt: null },
                { id: "3p-weekly", kind: "weekly", label: "Claude and GPT weekly", usedPercent: 0, resetsAt: t(140) },
              ] } },
            { instanceId: "balances", driver: "balances", enabled: true, displayName: "余额", channels: [
              { id: "bal:lt", brand: "relay", name: "LiteLLM", tag: "中转", windows: [
                { id: "lt", kind: "other", label: "额度 $74.5/$100", usedPercent: 25.5, resetsAt: null }
              ] }
            ], usageLimits: { checkedAt: now, windows: [] } },
          ];
          const checks = [];
          for (const w of [205, 220, 240, 280]) {
            const card = document.createElement("div");
            card.style.cssText = `width:${w}px;box-sizing:border-box;padding:0 10px 8px;border:1px solid #ddd;border-radius:12px;position:relative;`;
            const m = document.createElement("div");
            card.appendChild(m);
            document.body.appendChild(card);
            const v = jadeMount(m, async () => {}, () => {}, { persist: false, open: true });
            v.update(providers, [], null, { hydrated: true });
            m.shadowRoot.querySelector(".aux-toggle-btn").click();
            await wait(40);
            const cr = card.getBoundingClientRect();
            const lines = [...m.shadowRoot.querySelectorAll(".line")];
            const bad = [];
            for (const l of lines) {
              const val = l.querySelector(".val");
              const st = l.querySelector(".stamp");
              const tr = l.querySelector(".track");
              const vr = val.getBoundingClientRect(), sr = st.getBoundingClientRect(), trr = tr.getBoundingClientRect(), lr = l.getBoundingClientRect();
              if (val.scrollWidth > val.clientWidth + 1) bad.push({ w, type: "val_clip", txt: val.textContent, sw: val.scrollWidth, cw: val.clientWidth });
              if (st.scrollWidth > st.clientWidth + 1) bad.push({ w, type: "stamp_clip", txt: st.textContent, sw: st.scrollWidth, cw: st.clientWidth });
              for (const te of [l.querySelector(".label"), st, st.querySelector(".stamp-main")].filter(Boolean)) {
                const cs = getComputedStyle(te);
                const fs = parseFloat(cs.fontSize) || 0, lh = parseFloat(cs.lineHeight) || 0;
                if (te.scrollHeight > te.clientHeight + 0.5 || lh < fs * 1.35) bad.push({ w, type: "vertical_clip", txt: te.textContent, sh: te.scrollHeight, ch: te.clientHeight, fs, lh });
              }
              if (vr.left < trr.right - 0.5) bad.push({ w, type: "track_val_overlap", gap: vr.left - trr.right });
              if (sr.left < vr.right - 0.5) bad.push({ w, type: "val_stamp_overlap", gap: sr.left - vr.right });
              if (lr.right > cr.right + 1.5) bad.push({ w, type: "line_overflow_card", over: lr.right - cr.right });
            }
            checks.push({ w, lineCount: lines.length, bad });
            v.dispose();
            card.remove();
          }
          // Left-edge card -> popover MUST flip to right side with zero overlap
          const lCard = document.createElement("div");
          lCard.setAttribute("data-thread-details-card", "left-edge");
          lCard.style.cssText = "position:fixed;left:12px;top:40px;width:280px;padding:0 10px 8px;background:#fff;border:1px solid #ddd;z-index:20;";
          const lm = document.createElement("div");
          lCard.appendChild(lm);
          document.body.appendChild(lCard);
          const lv = jadeMount(lm, async () => {}, () => {}, { persist: false, open: true });
          lv.update(providers, [], null, { hydrated: true });
          lm.shadowRoot.querySelector(".menu-btn").click();
          await wait(60);
          const pop = lm.shadowRoot.querySelector(".more-pop");
          const cRect = lCard.getBoundingClientRect();
          const pRect = pop.getBoundingClientRect();
          const rightSide = pop.dataset.side;
          const zeroOverlapRight = pRect.left >= cRect.right - 1;
          lv.dispose();
          lCard.remove();
          return { checks, rightSide, zeroOverlapRight };
        }"""
    )
    assert all(len(c["bad"]) == 0 and c["lineCount"] >= 5 for c in o1["checks"]), o1
    assert o1["rightSide"] == "right" and o1["zeroOverlapRight"] is True, o1
    print("O1_ADAPTIVE_GRID_AND_RIGHT_POPOVER_OK:", json.dumps(o1, ensure_ascii=False))

    # S1 + S3 regression: 10 repeated identical updates keep exact expanded aux DOM identity, opacity===1, zero clip, and isolate malformed rows
    s13 = page.evaluate(
        r"""async ([pkgVersion]) => {
          const wait = (ms) => new Promise((r) => setTimeout(r, ms));
          const now = new Date().toISOString();
          const t = (h) => new Date(Date.now() + h * 3600000).toISOString();
          const boomTs = Date.now() + 999 * 3600000;
          const providers = [
            { instanceId: "codex", driver: "codex", enabled: true, displayName: "Codex", plan: "Pro 200", usageLimits: { checkedAt: now, windows: [{ id: "seven_day", kind: "weekly", label: "Weekly", usedPercent: 21, resetsAt: t(140) }] } },
            { instanceId: "antigravity", driver: "antigravity", enabled: true, displayName: "Antigravity", usageLimits: { checkedAt: now, windows: [
              { id: "gemini-5h", kind: "session", label: "Gemini 5h", usedPercent: 15, resetsAt: t(1) },
              { id: "gemini-weekly", kind: "weekly", label: "Gemini 周", usedPercent: 44, resetsAt: t(120) },
              { id: "3p-5h", kind: "session", label: "Claude and GPT session", usedPercent: 0, resetsAt: null },
              { id: "3p-weekly", kind: "weekly", label: "Claude and GPT weekly", usedPercent: 100, resetsAt: t(124) },
            ] } },
          ];
          const card = document.createElement("div");
          card.style.cssText = "width:292px;padding:0 10px 8px;border:1px solid #ddd;border-radius:12px;";
          const m = document.createElement("div");
          card.appendChild(m);
          document.body.appendChild(card);
          const v = jadeMount(m, async () => {}, () => {}, { persist: false, open: true });
          v.update(providers, [], null, { hydrated: true, panelVersion: "2.1.1", history: { serverVersion: pkgVersion } });
          const auxDotCollapsed = m.shadowRoot.querySelectorAll(".health-dot, .stale-dot, .aux-alert-dot").length === 0;
          const pillHiddenInit = m.shadowRoot.querySelector(".mode-pill")?.hidden === true;
          const firstVal = m.shadowRoot.querySelector(".line .val");
          const valTitleRem = firstVal?.title || "";
          firstVal.click();
          await wait(30);
          const pillVisibleAfterClick = m.shadowRoot.querySelector(".mode-pill")?.hidden === false;
          const pillAfterValClick = m.shadowRoot.querySelector(".mode-pill")?.textContent || "";
          const pillFlashKind = m.shadowRoot.querySelector(".mode-pill")?.dataset.flash || "";
          const valTitleUsed = m.shadowRoot.querySelector(".line .val")?.title || "";
          m.shadowRoot.querySelector(".mode-pill").click();
          await wait(30);
          const pillAfterPillClick = m.shadowRoot.querySelector(".mode-pill")?.textContent || "";
          m.shadowRoot.querySelector(".aux-toggle-btn").click();
          await wait(200);
          const auxDotExpanded = m.shadowRoot.querySelectorAll(".health-dot, .stale-dot, .aux-alert-dot").length === 0;
          const auxHead0 = m.shadowRoot.querySelector(".aux-head");
          const auxLines0 = [...m.shadowRoot.querySelectorAll(".line.aux-line")];
          for (let i = 0; i < 10; i++) v.update(providers, [], null, { hydrated: true, panelVersion: "2.1.1", history: { serverVersion: pkgVersion } });
          const auxHead1 = m.shadowRoot.querySelector(".aux-head");
          const auxLines1 = [...m.shadowRoot.querySelectorAll(".line.aux-line")];
          const sameIdentity = auxHead0 === auxHead1 && auxLines0.length === 2 && auxLines0[0] === auxLines1[0] && auxLines0[1] === auxLines1[1];
          const opacities = [auxHead1, ...auxLines1].map((el) => getComputedStyle(el).opacity);
          const unusedStamp = auxLines1[0]?.querySelector(".stamp")?.textContent || "";
          const cappedCls = auxLines1[0]?.classList.contains("capped-by-weekly") === true;
          const cappedTitle = auxLines1[0]?.title || "";
          const zeroClip = auxLines1.every((l) => {
            const st = l.querySelector(".stamp"), val = l.querySelector(".val"), lbl = l.querySelector(".label");
            return st.scrollWidth <= st.clientWidth + 0.5 && st.scrollHeight <= st.clientHeight + 0.5 && lbl.scrollHeight <= lbl.clientHeight + 0.5 && val.scrollWidth <= val.clientWidth + 0.5 && l.getBoundingClientRect().height >= 16;
          });
          // F3: version mismatch badge appears in popover footer, hides when matched
          m.shadowRoot.querySelector(".menu-btn").click();
          await wait(40);
          const mismatchHint = m.shadowRoot.querySelector(".pop-ver-hint")?.textContent || "";
          m.shadowRoot.querySelector(".more-pop").hidePopover?.();
          v.update(providers, [], null, { hydrated: true, panelVersion: pkgVersion, history: { serverVersion: pkgVersion } });
          m.shadowRoot.querySelector(".menu-btn").click();
          await wait(40);
          const matchedHintCount = m.shadowRoot.querySelectorAll(".pop-ver-hint").length;
          m.shadowRoot.querySelector(".more-pop").hidePopover?.();
          // S3: inject a malformed provider that throws only during details() rendering of its unique reset timestamp
          const throwingAfterNorm = [
            ...providers,
            { instanceId: "boom2", driver: "relay", enabled: true, displayName: "Boom2", usageLimits: { checkedAt: now, windows: [{ id: "w2", kind: "weekly", label: "Weekly", usedPercent: 10, resetsAt: new Date(boomTs).toISOString() }] } },
          ];
          let renderThrow = false;
          try {
            const origToLoc = Date.prototype.toLocaleString;
            Date.prototype.toLocaleString = function(...a) {
              if (Math.abs(this.getTime() - boomTs) < 5) throw new Error("isolated boom");
              return origToLoc.apply(this, a);
            };
            try { v.update(throwingAfterNorm, [], null, { hydrated: true }); }
            finally { Date.prototype.toLocaleString = origToLoc; }
          } catch { renderThrow = true; }
          const groupErrCount = m.shadowRoot.querySelectorAll("section.group.group-err").length;
          const survivingGroups = m.shadowRoot.querySelectorAll("section.group:not(.group-err)").length;
          v.dispose();
          card.remove();
          return { auxDotCollapsed, auxDotExpanded, pillHiddenInit, pillVisibleAfterClick, pillAfterValClick, pillFlashKind, pillAfterPillClick, valTitleRem, valTitleUsed, sameIdentity, opacities, unusedStamp, cappedCls, cappedTitle, mismatchHint, matchedHintCount, zeroClip, renderThrow, groupErrCount, survivingGroups };
        }""",
        [pkg_version],
    )
    assert s13["auxDotCollapsed"] is True and s13["auxDotExpanded"] is True, s13
    assert s13["pillHiddenInit"] is True and s13["pillVisibleAfterClick"] is True and s13["pillAfterValClick"] == "已切为已用" and s13["pillFlashKind"] == "mode" and s13["pillAfterPillClick"] == "已切为剩余", s13
    assert "剩余" in s13["valTitleRem"] and "已用" in s13["valTitleRem"] and "已用" in s13["valTitleUsed"] and "剩余" in s13["valTitleUsed"], s13
    assert s13["sameIdentity"] is True and s13["opacities"] == ["1", "1", "1"] and s13["unusedStamp"] == "未消耗" and s13["zeroClip"] is True, s13
    assert s13["cappedCls"] is True and "周额已用尽" in s13["cappedTitle"], s13
    assert s13["mismatchHint"] == "新版可用 · 重载生效" and s13["matchedHintCount"] == 0, s13
    assert s13["renderThrow"] is False and s13["groupErrCount"] == 1 and s13["survivingGroups"] == 2, s13
    print("S1_S3_FLATTEN_DIFF_ISOLATION_OK:", json.dumps(s13, ensure_ascii=False))
