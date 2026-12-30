#!/usr/bin/env python3
"""Permanent Headless Chromium E2E test suite for T3 Quota Panel (T3X mode).

Covers:
  - Scheme A left tree guide rail (.sub-tree) & single-row credit balance (.bal-row, zero fake 100% bar)
  - Antigravity quiet collapsible extra pool (.sub-aux), no redundant Gemini sub-header
  - No bogus fast-pace warning on 90%-remaining weekly windows
  - Remaining-first default mode, toggle to Used & synced trend chart perspective
  - Full English i18n zero-CJK leak check
  - Multi-relay 6-channel stress test + auto-collapse > 4 channels
  - Footer live health dot + QuotaSettings health row
  - Zero restricted wording & zero console errors

Pass --screenshots to regenerate the 4 2x PNG assets under screenshots/.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SHOT_DIR = ROOT / "screenshots"

HARNESS_HTML = r"""<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<style>
  :root { --bg:#f6f5f2; --card:#ffffff; --fg:#2c2924; --sub:#686058; --edge:rgba(23,19,10,0.09); }
  html.dark { --bg:#121215; --card:#1a1a1f; --fg:#f4f3f8; --sub:#a8a5b3; --edge:rgba(255,255,255,0.09); }
  * { box-sizing:border-box; }
  body { margin:0; padding:20px; background:var(--bg); color:var(--fg); font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Microsoft YaHei UI",sans-serif; }
  #stage { display:flex; gap:18px; align-items:flex-start; }
  .panel-wrap { width:276px; background:var(--card); border:1px solid var(--edge); border-radius:14px; padding:10px 0 4px; box-shadow:0 6px 24px rgba(0,0,0,0.06); }
  html.dark .panel-wrap { box-shadow:0 10px 30px rgba(0,0,0,0.35); }
  .proj-head { padding:4px 12px 6px; font-size:12px; font-weight:600; display:flex; justify-content:space-between; }
  .group\/details-items { padding:0 12px 6px; font-size:11.5px; color:var(--sub); display:flex; flex-direction:column; gap:4px; }
  .detail-row { display:flex; justify-content:space-between; }
</style>
</head>
<body>
  <div id="stage">
    <div class="panel-wrap" data-thread-details-card="closed">
      <div class="proj-head"><span>agent工作区</span><span style="opacity:.55;font-weight:400">main</span></div>
      <div class="group/details-items"><div class="detail-row"><span>本地工作副本</span><span>D:\agent工作区</span></div></div>
    </div>
    <div class="panel-wrap" data-thread-details-card="open">
      <div class="proj-head"><span>agent工作区</span><span style="opacity:.55;font-weight:400">main</span></div>
      <div class="group/details-items"><div class="detail-row"><span>本地工作副本</span><span>D:\agent工作区</span></div></div>
    </div>
  </div>
</body>
</html>
"""

SHOT_HTML = r"""<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<style>
  :root { --bg:#f6f5f2; --card:#ffffff; --fg:#2c2924; --sub:#686058; --edge:rgba(23,19,10,0.09); }
  html.dark { --bg:#111114; --card:#19191e; --fg:#f4f3f8; --sub:#a8a5b3; --edge:rgba(255,255,255,0.09); }
  * { box-sizing:border-box; }
  body { margin:0; padding:18px; background:var(--bg); color:var(--fg); font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Microsoft YaHei UI",sans-serif; display:inline-block; }
  .row { display:flex; gap:16px; align-items:flex-start; }
  .card { width:276px; background:var(--card); border:1px solid var(--edge); border-radius:14px; padding:10px 0 4px; box-shadow:0 6px 24px rgba(0,0,0,0.07); }
  html.dark .card { box-shadow:0 10px 30px rgba(0,0,0,0.42); }
  .proj-head { padding:2px 12px 6px; font-size:12px; font-weight:600; display:flex; justify-content:space-between; }
  .meta-row { padding:0 12px 4px; font-size:11px; color:var(--sub); display:flex; justify-content:space-between; }
  .mount { padding:0 10px 8px; }
</style>
</head>
<body><div id="shot-root" class="row"></div></body>
</html>
"""


def mock_js() -> str:
    return r"""
(() => {
  const now = Date.now();
  const h = (hrs) => new Date(now + hrs * 3600000).toISOString();
  const m = (mins) => new Date(now + mins * 60000).toISOString();
  const win = (id, kind, label, used, resetsAt, accName, plan, extra={}) => ({
    id, kind, label, usedPercent: used, remainingPercent: 100 - used,
    pace: extra.pace ?? null, refill: null,
    accounts: [{ id: "a1", name: accName, plan: plan || null, usedPercent: used, remainingPercent: 100 - used, resetsAt, timeLeftPercent: extra.timeLeftPercent ?? null }],
  });
  const opencodeWins = [
    win("session:ag_go_rolling", "session", "5 小时", 0, m(180), "DSH · Go"),
    win("weekly:ag_go_weekly", "weekly", "每周", 5, h(96), "DSH · Go"),
    win("monthly:ag_go_monthly", "monthly", "每月", 13, h(360), "DSH · Go"),
  ];
  const codexWins = [
    win("weekly:primary", "weekly", "每周", 12, h(108), "Codex", "ChatGPT Pro 200 Subscription"),
    win("other:individual", "other", "Individual", 4, h(108), "Codex", "ChatGPT Pro 200 Subscription"),
  ];
  const agyWins = [
    win("session:gemini-5h", "session", "Session", 38, m(62), "Antigravity", "Google account", { pace: "on", timeLeftPercent: 21 }),
    win("weekly:gemini-weekly", "weekly", "Weekly", 10, h(164), "Antigravity", "Google account", { pace: "ahead", timeLeftPercent: 95 }),
    win("session:3p-5h", "session", "Claude and GPT session", 0, null, "Antigravity", "Google account"),
    win("weekly:3p-weekly", "weekly", "Claude and GPT weekly", 0, null, "Antigravity", "Google account"),
  ];
  const wbWins = [
    win("other:relay_workbuddy-local_bal", "other", "余额 5553", 0, null, "DSH · WorkBuddy", "中转"),
  ];
  window.__LIVE_GROUPS = {
    groups: [
      { id: "codex", driver: "codex", name: "Codex", windows: codexWins },
      { id: "antigravity", driver: "antigravity", name: "Antigravity", windows: agyWins },
      { id: "a2", driver: null, name: "DSH · OpenCode Go", windows: opencodeWins },
      { id: "a8", driver: null, name: "DSH · WorkBuddy", windows: wbWins },
    ],
    notices: [],
  };
  window.__MANY_RELAYS_GROUP = {
    groups: [
      { id: "codex", driver: "codex", name: "Codex", windows: codexWins },
      { id: "antigravity", driver: "antigravity", name: "Antigravity", windows: agyWins },
      { id: "r1", driver: null, name: "DSH · OpenCode Go", windows: opencodeWins },
      { id: "r2", driver: null, name: "DSH · WorkBuddy", windows: wbWins },
      { id: "r3", driver: null, name: "DSH · OpenRouter 备用", windows: [win("other:relay_or_bal", "other", "余额 $18.5", 0, null, "DSH · OpenRouter 备用", "中转")] },
      { id: "r4", driver: null, name: "DSH · 星火 DeepSeek 中转", windows: [win("other:relay_xh_bal", "other", "余额 ¥42", 0, null, "DSH · 星火 DeepSeek 中转", "中转")] },
      { id: "r5", driver: null, name: "DSH · FoxCode", windows: [win("other:relay_fox_bal", "other", "余额 $9.2", 0, null, "DSH · FoxCode", "中转")] },
      { id: "r6", driver: null, name: "DSH · 一个非常长名字的第三方聚合中转站 Pro Max", windows: [win("other:relay_long_bal", "other", "余额 ¥100", 0, null, "DSH · 一个非常长名字的第三方聚合中转站 Pro Max", "中转")] },
    ],
    notices: [],
  };
  window.__DUAL_POOL_WARN = {
    groups: [
      { id: "codex", driver: "codex", name: "Codex", windows: [win("weekly:primary", "weekly", "每周", 12, h(108), "Codex", "ChatGPT Pro 200 Subscription")] },
      {
        id: "antigravity", driver: "antigravity", name: "Antigravity",
        windows: [
          win("session:gemini-5h", "session", "Session", 76, m(90), "Antigravity", "Google account", { pace: "ahead", timeLeftPercent: 30 }),
          win("weekly:gemini-weekly", "weekly", "Weekly", 18, h(140), "Antigravity", "Google account"),
          win("session:3p-5h", "session", "Claude and GPT session", 0, null, "Antigravity", "Google account"),
          win("weekly:3p-weekly", "weekly", "Claude and GPT weekly", 0, null, "Antigravity", "Google account"),
        ],
      },
      { id: "a2", driver: null, name: "DSH · OpenCode Go", windows: opencodeWins },
      { id: "a8", driver: null, name: "DSH · WorkBuddy", windows: wbWins },
    ],
    notices: [],
  };
  window.__AUX_LOW_GROUP = {
    groups: [
      { id: "codex", driver: "codex", name: "Codex", windows: [win("weekly:primary", "weekly", "每周", 2, h(168), "Codex", "ChatGPT Pro 200 Subscription")] },
      {
        id: "antigravity", driver: "antigravity", name: "Antigravity",
        windows: [
          win("session:gemini-5h", "session", "5 小时", 9, m(210), "Antigravity", "Google account"),
          win("weekly:gemini-weekly", "weekly", "每周", 19, h(125), "Antigravity", "Google account"),
          win("session:3p-5h", "session", "5 小时", 89, m(210), "Antigravity", "Google account"),
          win("weekly:3p-weekly", "weekly", "每周", 94, m(6 * 1440 + 10 * 60 + 2), "Antigravity", "Google account"),
        ],
      },
      { id: "a2", driver: null, name: "DSH · OpenCode Go", windows: opencodeWins },
      { id: "a8", driver: null, name: "DSH · WorkBuddy", windows: wbWins },
    ],
    notices: [],
  };
  window.__PRIMARY_URGENT_GROUP = {
    groups: [
      { id: "codex", driver: "codex", name: "Codex", windows: [win("weekly:primary", "weekly", "每周", 94, m(6 * 1440 + 10 * 60 + 2), "Codex", "ChatGPT Pro 200 Subscription")] },
      { id: "a2", driver: null, name: "DSH · OpenCode Go", windows: opencodeWins },
    ],
    notices: [],
  };
  window.__MOCK_HISTORY = {
    hours: 168,
    samples: Array.from({ length: 12 }, (_, i) => {
      const t = now - (11 - i) * 3600000 * 2;
      return [t, [["codex", 6 + Math.round(i * 0.5)], ["antigravity", 12 + Math.round((i % 5) * 5)], ["dsh:opencode", 4 + Math.round(i * 0.8)]]];
    }),
    recentPoints: {
      antigravity: {
        weekly: [[now - 3600000, 6], [now, 10]], // must NOT trigger bogus weekly ETA at 10% used
        "5h": [[now - 3600000, 66], [now, 76]],
      },
    },
    relayBalances: {
      "workbuddy-local": Array.from({ length: 10 }, (_, i) => [now - (9 - i) * 3600000 * 2, 5740 - i * 21]),
    },
    relayStats: {
      "workbuddy-local": { avgDailyBurn: 145, todayBurn: 62, spanDays: 2.0, latest: 5553 },
    },
    health: { ok: true, stale: false, staleFallback: [], statusAt: now, result: "ok", sources: ["dsh-go", "antigravity", "codex", "relay:workbuddy-local"], relayCount: 1 },
  };
})();
"""


def run_tests(save_shots: bool) -> int:
    quota_js = (ROOT / "quota.js").read_text(encoding="utf-8")
    t3x_web_js = (ROOT / "t3x-web.js").read_text(encoding="utf-8")
    console_errors: list[str] = []

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        try:
            ctx = browser.new_context(viewport={"width": 1100, "height": 900}, device_scale_factor=2)
            page = ctx.new_page()
            page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: console_errors.append(str(e)))
            page.set_content(HARNESS_HTML)
            page.add_script_tag(content=mock_js())
            page.add_script_tag(content=quota_js)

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
                      agent: { useLimits: () => curLimits, useUsage: () => null, useEnvironments: () => [], useProviders: () => [], useThreads: () => [], useProjects: () => [] },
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
                      setStorage: (k, v) => storageMap.set(k, v),
                      cleanup: () => { for (const s of states) if (s && typeof s.cleanup === "function") try { s.cleanup(); } catch {} },
                    };
                    return host;
                  }

                  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
                  const runHost = makeReactHost(window.__LIVE_GROUPS, "zh");
                  const disposeFn = new Function("host", '"use strict";\n' + t3xWebSrc)(runHost);
                  runHost.mount();
                  await wait(120);

                  const closedSR = document.querySelector('[data-thread-details-card="closed"] [data-t3x-quota-slot="details"]').firstElementChild.shadowRoot;
                  const openSR = document.querySelector('[data-thread-details-card="open"] [data-t3x-quota-slot="details"]').firstElementChild.shadowRoot;
                  if (closedSR.querySelector('.shell').dataset.open === "true") closedSR.querySelector('.chev-btn').click();
                  if (openSR.querySelector('.shell').dataset.open !== "true") openSR.querySelector('.chev-btn').click();
                  await wait(80);

                  // Check v0.8.2 minimal header (2 icon buttons only: ⋯ + ⌃; healthy dot hidden)
                  const headActionButtons = Array.from(openSR.querySelectorAll('.head-actions > button')).map((b) => b.className);
                  const healthyDotHidden = openSR.querySelector('.health-dot').hidden === true;
                  const menuBtn = openSR.querySelector('.menu-btn');
                  const morePop = openSR.querySelector('.more-pop');
                  const noMenuRole = !menuBtn.hasAttribute('aria-haspopup') && !morePop.hasAttribute('role');

                  const tiles = Array.from(closedSR.querySelectorAll('.item')).map((el) => ({ name: el.querySelector('.name')?.textContent, pct: el.querySelector('.pct')?.textContent }));
                  const agyGrp = Array.from(openSR.querySelectorAll('section.group'))[1];
                  const agySubHeads = agyGrp.querySelectorAll('.sub-head').length;
                  const agyPaceNotes = openSR.querySelectorAll('.pace-note').length;
                  const auxInlineCount = openSR.querySelectorAll('.aux-inline-btn').length;
                  const auxToggleBtn = agyGrp.querySelector('.group-head .aux-toggle-btn');
                  const auxCollapsedInfo = {
                    exists: !!auxToggleBtn,
                    text: auxToggleBtn ? auxToggleBtn.textContent.trim() : null,
                    expanded: auxToggleBtn ? auxToggleBtn.getAttribute('aria-expanded') : null,
                    lines: agyGrp.querySelectorAll('.sub-aux-body .line').length,
                  };
                  const noticeBoxDefault = openSR.querySelectorAll('.notice-box').length;
                  // Check default menu has NO 全选 button (default-enabled collapsed arrow is NOT hidden)
                  menuBtn.click(); await wait(50);
                  const defaultPopResetCount = morePop.querySelectorAll('.pop-reset').length;
                  const popChkLabels = Array.from(morePop.querySelectorAll('.pop-chk input')).map((i) => i.getAttribute('aria-label'));
                  const auxChkDefaultChecked = Array.from(morePop.querySelectorAll('.pop-chk input')).find((i) => i.getAttribute('aria-label') === 'Antigravity Claude / GPT')?.checked ?? null;
                  if (morePop.matches(':popover-open')) morePop.hidePopover();
                  await wait(30);
                  // Click pure chevron arrow -> expands borderless hairline footnote .sub-aux-body with icon + zero warn/hot vals
                  auxToggleBtn.click(); await wait(50);
                  const agyGrpExp = Array.from(openSR.querySelectorAll('section.group'))[1];
                  const auxBodyEl = agyGrpExp.querySelector('.sub-aux-body');
                  const auxBodyCs = getComputedStyle(auxBodyEl);
                  const auxBtnExpBg = getComputedStyle(agyGrpExp.querySelector('.aux-toggle-btn')).backgroundColor;
                  const auxHead = agyGrpExp.querySelector('.sub-aux-body .aux-head');
                  const auxExpInfo = {
                    expanded: agyGrpExp.querySelector('.aux-toggle-btn')?.getAttribute('aria-expanded'),
                    lines: agyGrpExp.querySelectorAll('.sub-aux-body .line').length,
                    hasIcon: !!auxHead?.querySelector('.brand-svg'),
                    headText: auxHead?.textContent?.trim() || '',
                    loudVals: agyGrpExp.querySelectorAll('.sub-aux-body .val.warn, .sub-aux-body .val.hot').length,
                    clipped: Array.from(agyGrpExp.querySelectorAll('.sub-aux-body .label, .sub-aux-body .val, .sub-aux-body .stamp')).filter((el) => el.scrollWidth > el.clientWidth + 0.5).length,
                    borderless: {
                      bg: auxBodyCs.backgroundColor,
                      bt: auxBodyCs.borderTopWidth,
                      br: auxBodyCs.borderRightWidth,
                      bb: auxBodyCs.borderBottomWidth,
                      bl: auxBodyCs.borderLeftWidth,
                      btnBg: auxBtnExpBg,
                    },
                  };
                  // Subgrid pixel-perfect alignment check across Codex + Antigravity primary + Antigravity aux + DSH OpenCode Go
                  const allTracks = Array.from(openSR.querySelectorAll('section.group .line .track'));
                  const trackLefts = allTracks.map((t) => Math.round(t.getBoundingClientRect().left * 10) / 10);
                  const trackRights = allTracks.map((t) => Math.round(t.getBoundingClientRect().right * 10) / 10);
                  const allVals = Array.from(openSR.querySelectorAll('section.group .line .val'));
                  const valRights = allVals.map((v) => Math.round(v.getBoundingClientRect().right * 10) / 10);
                  const alignSpreads = {
                    trackLeft: Math.round((Math.max(...trackLefts) - Math.min(...trackLefts)) * 10) / 10,
                    trackRight: Math.round((Math.max(...trackRights) - Math.min(...trackRights)) * 10) / 10,
                    valRight: Math.round((Math.max(...valRights) - Math.min(...valRights)) * 10) / 10,
                    trackCount: allTracks.length,
                  };
                  // Click chevron again -> collapses back cleanly
                  agyGrpExp.querySelector('.aux-toggle-btn').click(); await wait(40);
                  const auxLinesAfterFold = Array.from(openSR.querySelectorAll('section.group'))[1].querySelectorAll('.sub-aux-body .line').length;
                  // Uncheck Antigravity Claude / GPT in ⋯ -> hides arrow & shows 全选; 全选 restores arrow collapsed
                  menuBtn.click(); await wait(50);
                  Array.from(morePop.querySelectorAll('.pop-chk input')).find((i) => i.getAttribute('aria-label') === 'Antigravity Claude / GPT').click(); await wait(50);
                  const auxToggleWhenUnchecked = openSR.querySelectorAll('.aux-toggle-btn').length;
                  const popResetWhenUnchecked = morePop.querySelectorAll('.pop-reset').length;
                  morePop.querySelector('.pop-reset').click(); await wait(50);
                  const auxToggleAfterReset = openSR.querySelectorAll('.aux-toggle-btn').length;
                  const auxLinesAfterReset = openSR.querySelectorAll('.sub-aux-body .line').length;
                  if (morePop.matches(':popover-open')) morePop.hidePopover();
                  await wait(30);

                  const dshGrp = Array.from(openSR.querySelectorAll('section.group'))[2];
                  const hasSubTree = !!dshGrp.querySelector('.sub-tree');
                  const subTreeRail = getComputedStyle(dshGrp.querySelector('.sub-tree'), '::before');
                  const railMeta = { width: subTreeRail.width, top: subTreeRail.top, bottom: subTreeRail.bottom };
                  const carrierColors = {
                    codex: getComputedStyle(openSR.querySelectorAll('section.group')[0].querySelector('.fill.nonzero')).backgroundColor,
                    agy: getComputedStyle(openSR.querySelectorAll('section.group')[1].querySelector('.fill.nonzero')).backgroundColor,
                    dshBar: getComputedStyle(dshGrp.querySelector('.fill.nonzero')).backgroundColor,
                    dshMini: getComputedStyle(closedSR.querySelectorAll('.item')[2].querySelector('.mini-fill.nonzero')).backgroundColor,
                  };
                  const balRow = dshGrp.querySelector('.bal-row');
                  const balRight = balRow?.querySelector('.bal-right');
                  const balInfo = {
                    val: balRow?.querySelector('.bal-val')?.textContent,
                    unit: balRow?.querySelector('.bal-unit')?.textContent,
                    hasSubTag: dshGrp.querySelectorAll('.sub-tag').length,
                    tracksInBalRow: balRow ? balRow.querySelectorAll('.track').length : -1,
                    balMetaCount: dshGrp.querySelectorAll('.bal-meta').length,
                    alt: balRight?.dataset?.alt || '',
                  };
                  const noPaceTips = Array.from(openSR.querySelectorAll('.line, .stamp')).every((el) => !(el.title || '').includes('速率'));
                  const nearResetBox = document.createElement('div');
                  document.body.appendChild(nearResetBox);
                  const nearView = jadeMount(nearResetBox, async () => {}, () => {}, { persist: false, open: true });
                  nearView.update([{ instanceId: "codex", driver: "codex", enabled: true, displayName: "Codex", usageLimits: { checkedAt: new Date().toISOString(), windows: [{ id: "5h", kind: "session", label: "5 小时", usedPercent: 20, resetsAt: new Date(Date.now() + 20 * 60000).toISOString() }] } }], [], null, {});
                  const nearResetAltCount = nearResetBox.shadowRoot.querySelectorAll('.stamp[data-alt]').length;
                  nearView.dispose();
                  nearResetBox.remove();
                  const cardTextClean = openSR.querySelector('.groups').textContent;
                  const noNoiseWords = !cardTextClean.includes("官方") && !cardTextClean.includes("订阅") && !cardTextClean.includes("中转");
                  const trackHeight = parseFloat(getComputedStyle(openSR.querySelector('.track')).height);
                  const primaryTracks = Array.from(openSR.querySelectorAll('section.group .line .track'));
                  const primaryFills = Array.from(openSR.querySelectorAll('section.group .line .fill.nonzero'));
                  const primaryBarMeta = {
                    trackShadows: primaryTracks.every((t) => getComputedStyle(t).boxShadow === 'none'),
                    fillHasBrandGrad: primaryFills.some((f) => getComputedStyle(f).backgroundImage.includes('linear-gradient')),
                    fillNoShadow: primaryFills.every((f) => getComputedStyle(f).boxShadow === 'none'),
                    fillFullOpacity: primaryFills.every((f) => getComputedStyle(f).opacity === '1'),
                    fullIdleCount: openSR.querySelectorAll('.fill.full-idle').length,
                    distinctColors: new Set(primaryFills.map((f) => getComputedStyle(f).backgroundColor)).size,
                    altStamps: Array.from(openSR.querySelectorAll('section.group .line .stamp[data-alt]')).map((s) => ({
                      text: s.textContent,
                      mainText: s.querySelector('.stamp-main')?.textContent ?? null,
                      alt: s.dataset.alt || '',
                      pace: s.dataset.pace || '',
                    })),
                  };
                  const noPaceBox = document.createElement('div');
                  noPaceBox.style.width = '292px';
                  document.body.appendChild(noPaceBox);
                  const noPaceView = jadeMount(noPaceBox, async () => {}, () => {}, { persist: false, open: true });
                  noPaceView.update([
                    { instanceId: "codex", driver: "codex", enabled: true, displayName: "Codex", usageLimits: { checkedAt: new Date().toISOString(), windows: [{ id: "primary", kind: "weekly", label: "Weekly", usedPercent: 12, resetsAt: new Date(Date.now() + 108 * 3600000).toISOString() }] } },
                    { instanceId: "dsh", driver: "dsh", enabled: true, displayName: "DSH", channels: [{ id: "dsh:workbuddy", brand: "workbuddy", name: "WorkBuddy", tag: "中转", windows: [{ id: "wb_bal", kind: "other", label: "余额 5553", usedPercent: 0, resetsAt: null }] }], usageLimits: { checkedAt: new Date().toISOString(), windows: [] } },
                  ], [], null, { showPace: false, history: window.__MOCK_HISTORY });
                  const noPaceAltCount = noPaceBox.shadowRoot.querySelectorAll('.stamp[data-alt], .bal-right[data-alt]').length;
                  noPaceView.dispose();
                  noPaceBox.remove();
                  const settingsRowKeys = runHost.getSettingsRows().map((r) => r.key);
                  const bloatCounts = {
                    barItemsDisplay: getComputedStyle(openSR.querySelector('.bar-items')).display,
                    tools: openSR.querySelectorAll('.tools').length,
                    footer: openSR.querySelectorAll('footer').length,
                    groupSep: openSR.querySelectorAll('.group-sep').length,
                    subSep: openSR.querySelectorAll('.sub-sep').length,
                    subAux: openSR.querySelectorAll('.sub-aux').length,
                    headHeight: Math.round(openSR.querySelector('.bar-head').getBoundingClientRect().height * 10) / 10,
                    shellHeight: Math.round(openSR.querySelector('.shell').getBoundingClientRect().height * 10) / 10,
                  };

                  // Popover actions: open ⋯, verify :popover-open, toggle Remaining -> Used without closing, open Trends
                  menuBtn.click(); await wait(80);
                  const popOpen1 = morePop.matches(':popover-open');
                  const popFootZh = morePop.querySelector('.pop-foot')?.textContent?.trim() || '';
                  const refreshBtnEnd = Array.from(morePop.querySelectorAll('.pop-item'))[2]?.querySelector('.pop-item-end')?.textContent || '';
                  const flipItem = Array.from(morePop.querySelectorAll('.pop-item'))[1];
                  flipItem.click(); await wait(50);
                  const popStayedOpen = morePop.matches(':popover-open');
                  const flipUpdated = Array.from(morePop.querySelectorAll('.pop-item'))[1].textContent;
                  // flip back to Remaining
                  Array.from(morePop.querySelectorAll('.pop-item'))[1].click(); await wait(40);
                  // open Trends & verify back arrow + clean analysis (no disclaimer, no "12 个样本")
                  Array.from(morePop.querySelectorAll('.pop-item'))[0].click(); await wait(60);
                  const backArrowVisible = !openSR.querySelector('.back-icon').hasAttribute('hidden');
                  const analysisNoDisclaimer = !openSR.querySelector('.body').textContent.includes('仅供参考');
                  const trendCaptionRem = openSR.querySelector('.trend-caption')?.textContent || "";
                  const trendNoteRem = openSR.querySelector('.series .note')?.textContent || "";
                  const defaultBadge = openSR.querySelector('.series .series-head small')?.textContent || "";
                  // hover scrub updates badge & leaving restores current value + T1/T2/T3 checks
                  const firstPlot = openSR.querySelector('.series .plot');
                  const firstBadge = openSR.querySelector('.series .series-head small');
                  const plotHeight = parseFloat(getComputedStyle(firstPlot).height);
                  const permDotsCount = openSR.querySelectorAll('.series .plot circle:not(.scrub-dot):not(.end-dot)').length;
                  const endDotsCount = openSR.querySelectorAll('.series .plot circle.end-dot').length;
                  const adviceInteractive = openSR.querySelector('.advice')?.tagName === 'BUTTON' && openSR.querySelector('.advice').classList.contains('interactive');
                  const trendCapBtn = openSR.querySelector('.trend-caption');
                  const trendCapTag = trendCapBtn?.tagName || '';
                  const plotRect = firstPlot.getBoundingClientRect();
                  firstPlot.dispatchEvent(new PointerEvent('pointermove', { clientX: plotRect.left + plotRect.width * 0.5, clientY: plotRect.top + 10, bubbles: true }));
                  const scrubActive = firstBadge?.textContent || '';
                  const scrubLineVis = firstPlot.querySelector('.scrub-line')?.getAttribute('visibility') || '';
                  firstPlot.dispatchEvent(new PointerEvent('pointerleave', { bubbles: true }));
                  const scrubRestored = firstBadge?.textContent || '';
                  // T2: click inline trend-caption button directly to toggle Left -> Used -> Left
                  trendCapBtn.click(); await wait(50);
                  const trendCaptionUsed = openSR.querySelector('.trend-caption')?.textContent || "";
                  const trendNoteUsed = openSR.querySelector('.series .note')?.textContent || "";
                  openSR.querySelector('.trend-caption').click(); await wait(40);
                  const wbPlot = Array.from(openSR.querySelectorAll('.series')).find((s) => s.textContent.includes('WorkBuddy'));
                  const wbStroke = wbPlot ? wbPlot.querySelector('.plot path[fill="none"]')?.getAttribute('stroke') : '';
                  // close popover, click back toggle to return to details
                  if (morePop.matches(':popover-open')) morePop.hidePopover();
                  openSR.querySelector('.bar-toggle').click(); await wait(50);
                  const returnedToDetails = !!openSR.querySelector('.groups') && openSR.querySelector('.back-icon').hasAttribute('hidden');

                  // Two-level visibility filter test via ⋯ popover checkboxes
                  menuBtn.click(); await wait(60);
                  const getChk = (lbl) => Array.from(morePop.querySelectorAll('.pop-chk input')).find((i) => i.getAttribute('aria-label') === lbl);
                  // 1) Uncheck WorkBuddy sub-relay -> hides WorkBuddy in details AND analysis balance chart
                  getChk('DSH WorkBuddy').click(); await wait(70);
                  const dshAfterHideWb = Array.from(openSR.querySelectorAll('section.group')).find((g) => g.querySelector('.group-name')?.textContent === 'DSH').textContent;
                  // 2) Uncheck Codex -> hides Codex in summary bar, details, AND trends
                  getChk('Codex').click(); await wait(70);
                  const barAfterHideCodex = Array.from(closedSR.querySelectorAll('.item .name')).map((el) => el.textContent);
                  const grpAfterHideCodex = Array.from(openSR.querySelectorAll('.group-name')).map((el) => el.textContent);
                  // Check Trends respects both hidden Codex & hidden WorkBuddy
                  if (morePop.matches(':popover-open')) morePop.hidePopover();
                  menuBtn.click(); await wait(50);
                  Array.from(morePop.querySelectorAll('.pop-item'))[0].click(); await wait(50);
                  const trendTitlesFiltered = Array.from(openSR.querySelectorAll('.series-head strong')).map((el) => el.textContent);
                  const trendSegPad = getComputedStyle(openSR.querySelector('.trend-head .seg')).padding;
                  // Restore all via popover 全选 button
                  menuBtn.click(); await wait(50);
                  morePop.querySelector('.pop-reset').click(); await wait(70);
                  const allTrendText = openSR.querySelector('.body').textContent;
                  const trendHasCommaBalance = allTrendText.includes('5,740 → 5,551');
                  if (morePop.matches(':popover-open')) morePop.hidePopover();
                  openSR.querySelector('.bar-toggle').click(); await wait(50);
                  const restoredGroups = Array.from(openSR.querySelectorAll('.group-name')).map((el) => el.textContent);
                  const auxStillCollapsedAfterRestoreAll = openSR.querySelectorAll('.aux-toggle-btn').length === 1 && openSR.querySelectorAll('.sub-aux-body').length === 0;

                  // v0.8.1: background staleFallback/notices must NOT render .notice-box or orange dot when visible live rows are fresh!
                  const fbBox = document.createElement('div');
                  fbBox.style.width = '292px';
                  document.body.appendChild(fbBox);
                  const fbView = jadeMount(fbBox, async () => {}, () => {}, { persist: false, open: true });
                  fbView.update([
                    { instanceId: "codex", driver: "codex", enabled: true, displayName: "Codex", usageLimits: { checkedAt: new Date().toISOString(), windows: [{ id: "primary", kind: "weekly", label: "Weekly", usedPercent: 2, resetsAt: new Date(Date.now() + 90 * 3600000).toISOString() }] } },
                    { instanceId: "antigravity", driver: "antigravity", enabled: true, displayName: "Antigravity", usageLimits: { checkedAt: new Date().toISOString(), windows: [
                      { id: "gemini-5h", kind: "session", label: "Session", usedPercent: 26, windowDurationMins: 300, resetsAt: new Date(Date.now() + 3 * 3600000).toISOString() },
                      { id: "gemini-weekly", kind: "weekly", label: "Weekly", usedPercent: 23, windowDurationMins: 10080, resetsAt: new Date(Date.now() + 96 * 3600000).toISOString() },
                    ] } },
                  ], [], null, { health: { ok: false, stale: true, staleFallback: ['antigravity', 'codex'] }, notices: ['部分来源瞬断'] });
                  const fbNoticeCount = fbBox.shadowRoot.querySelectorAll('.notice-box').length;
                  const fbDotHidden = fbBox.shadowRoot.querySelector('.health-dot').hidden === true;
                  fbView.dispose();
                  fbBox.remove();

                  // Verify warning dot DOES appear when a visible row is genuinely stale (checkedAt 2h ago), with clean tooltip (no raw ids)
                  const warnBox = document.createElement('div');
                  warnBox.style.width = '292px';
                  document.body.appendChild(warnBox);
                  const warnView = jadeMount(warnBox, async () => {}, () => {}, { persist: false, open: true });
                  warnView.update([{ instanceId: "codex", driver: "codex", enabled: true, displayName: "Codex", usageLimits: { checkedAt: new Date(Date.now() - 2 * 3600000).toISOString(), windows: [{ id: "primary", kind: "weekly", label: "Weekly", usedPercent: 10, resetsAt: new Date(Date.now() + 90 * 3600000).toISOString() }] } }], [], null, { health: { ok: false, stale: true, staleFallback: ['antigravity', 'codex'] } });
                  const warnDotEl = warnBox.shadowRoot.querySelector('.health-dot');
                  const warnDotVisible = !warnDotEl.hidden && warnDotEl.classList.contains('warn');
                  const warnDotNoRawIds = !warnDotEl.title.includes('antigravity') && !warnDotEl.title.includes('codex');
                  warnView.dispose();
                  warnBox.remove();

                  // Non-truncation gate across 292px standard card, 238px narrow card, AND English mode
                  function checkNoTrunc(widthPx, labelFn, isEn) {
                    const box = document.createElement('div');
                    box.style.width = widthPx + 'px';
                    document.body.appendChild(box);
                    const now = new Date().toISOString();
                    const resetTue = new Date(Date.now() + 4 * 86400000).toISOString();
                    const resetMon = new Date(Date.now() + 5 * 86400000).toISOString();
                    const v = jadeMount(box, async () => {}, () => {}, { persist: false, open: true, t: isEn ? (_z, e) => e : undefined });
                    v.update([
                      { instanceId: "codex", driver: "codex", enabled: true, displayName: "Codex", plan: "Pro 200", official: true, usageLimits: { checkedAt: now, windows: [{ id: "primary", kind: "weekly", label: "Weekly", usedPercent: 2, resetsAt: new Date(Date.now() + 192 * 3600000).toISOString() }] } },
                      { instanceId: "antigravity", driver: "antigravity", enabled: true, displayName: "Antigravity", official: true, usageLimits: { checkedAt: now, windows: [
                        { id: "gemini-5h", kind: "session", label: "Session", usedPercent: 0, windowDurationMins: 300, resetsAt: new Date(Date.now() + 180 * 60000).toISOString() },
                        { id: "gemini-weekly", kind: "weekly", label: "Weekly", usedPercent: 23, windowDurationMins: 10080, resetsAt: resetTue },
                      ] } },
                      { instanceId: "dsh", driver: "dsh", enabled: true, displayName: "DSH", official: false, channels: [
                        { id: "dsh:opencode", brand: "opencode", name: "OpenCode Go", tag: "订阅", windows: [
                          { id: "go_rolling", kind: "session", label: "5 小时", usedPercent: 0, resetsAt: new Date(Date.now() + 240 * 60000).toISOString() },
                          { id: "go_weekly", kind: "weekly", label: "每周", usedPercent: 5, resetsAt: resetMon },
                          { id: "go_monthly", kind: "monthly", label: "Monthly", usedPercent: 13, resetsAt: new Date(Date.now() + 360 * 3600000).toISOString() },
                        ] },
                      ], usageLimits: { checkedAt: now, windows: [] } },
                    ], [], null, { showPace: true, hideZero: false });
                    const clipped = [];
                    for (const el of box.shadowRoot.querySelectorAll('.stamp, .val, .label')) {
                      const h = el.getBoundingClientRect().height;
                      if (el.scrollWidth > el.clientWidth + 0.5 || h > 24) {
                        clipped.push({ cls: el.className, text: el.textContent, sw: el.scrollWidth, cw: el.clientWidth, h: Math.round(h * 10) / 10 });
                      }
                    }
                    const stamps = Array.from(box.shadowRoot.querySelectorAll('.stamp')).map((s) => s.textContent);
                    v.dispose();
                    box.remove();
                    return { widthPx, isEn, clipped, stamps };
                  }
                  const truncChecks = [
                    checkNoTrunc(292, null, false),
                    checkNoTrunc(238, null, false),
                    checkNoTrunc(292, null, true),
                  ];

                  // Multi-relay 6-channel auto-collapse stress test
                  runHost.setLimits(window.__MANY_RELAYS_GROUP);
                  await wait(80);
                  const dshMany = Array.from(openSR.querySelectorAll('section.group'))[2];
                  const collapsedChCount = dshMany.querySelectorAll('.sub-head, .bal-row').length;
                  const moreBtnText = dshMany.querySelector('.more-ch-btn')?.textContent || "";
                  dshMany.querySelector('.more-ch-btn').click(); await wait(50);
                  const dshManyExp = Array.from(openSR.querySelectorAll('section.group'))[2];
                  const expandedChCount = dshManyExp.querySelectorAll('.sub-head, .bal-row').length;
                  const manyNames = Array.from(dshManyExp.querySelectorAll('.sub-name')).map((x) => x.textContent);
                  const hasBanned = closedSR.textContent.includes("\u53cd\u4ee3") || openSR.textContent.includes("\u53cd\u4ee3");

                  // Regression: Auxiliary pool low (11%/6% left) must NEVER hijack Antigravity primary (91%/81% left)
                  runHost.setLimits(window.__AUX_LOW_GROUP);
                  await wait(90);
                  const auxLowTiles = Array.from(openSR.querySelectorAll('.item')).map((el) => ({
                    name: el.querySelector('.name')?.textContent,
                    pct: el.querySelector('.pct')?.textContent,
                    alert: !!el.querySelector('.gauge.alert'),
                  }));
                  const auxLowUrgentCount = openSR.querySelectorAll('.note.urgent').length;
                  const auxLowPulse = window.__t3xCarrierPulse?.carriers?.antigravity?.remPct ?? null;
                  const auxLowAgyGrp = Array.from(openSR.querySelectorAll('section.group'))[1];
                  const auxLowToggle = auxLowAgyGrp.querySelector('.group-head .aux-toggle-btn');
                  const auxLowHasInlineBtn = openSR.querySelectorAll('.aux-inline-btn').length > 0;
                  const auxLowPureChevron = !!auxLowToggle && auxLowToggle.textContent.trim() === '' && auxLowToggle.getAttribute('aria-expanded') === 'false';
                  const auxLowCollapsedByDefault = auxLowAgyGrp.querySelectorAll('.sub-aux-body').length === 0;
                  const auxLowHasRawCorner = (auxLowAgyGrp?.textContent || '').includes('└');
                  // Expand pure chevron -> calm 3px slim bars with ZERO warn/hot red-amber values
                  auxLowToggle.click(); await wait(50);
                  const auxLowExpGrp = Array.from(openSR.querySelectorAll('section.group'))[1];
                  const auxExpTrackH = parseFloat(getComputedStyle(auxLowExpGrp.querySelector('.sub-aux-body .track')).height);
                  const auxLowLoudVals = auxLowExpGrp.querySelectorAll('.sub-aux-body .val.warn, .sub-aux-body .val.hot').length;
                  const maxLineHeight = Math.max(0, ...Array.from(openSR.querySelectorAll('.line')).map((el) => Math.round(el.getBoundingClientRect().height * 10) / 10));
                  auxLowExpGrp.querySelector('.aux-toggle-btn').click(); await wait(40);
                  // Toggle showAuxEnabled off -> hides pure chevron arrow completely
                  runHost.storage.set('showAuxEnabled', false);
                  runHost.setLimits(Object.assign({}, window.__AUX_LOW_GROUP));
                  await wait(70);
                  const auxHiddenWhenOff = openSR.querySelectorAll('.aux-toggle-btn').length === 0 && openSR.querySelectorAll('.sub-aux-body').length === 0 && openSR.querySelectorAll('.aux-inline-btn').length === 0;
                  runHost.storage.set('showAuxEnabled', true);

                  // Genuine primary >= 90% urgent banner -> compact countdown without minutes when days > 0
                  runHost.setLimits(window.__PRIMARY_URGENT_GROUP);
                  await wait(90);
                  const primaryUrgentText = openSR.querySelector('.note.urgent')?.textContent || '';

                  disposeFn();
                  runHost.cleanup();

                  // Full English i18n check (ZERO CJK characters in rendered UI!)
                  const enBox = document.createElement('div');
                  document.body.appendChild(enBox);
                  const enView = jadeMount(enBox, async () => {}, () => {}, { persist: false, open: true, t: (_z, e) => e });
                  enView.update([
                    { instanceId: "codex", driver: "codex", enabled: true, displayName: "Codex", plan: "官方 · Pro 200", official: true, usageLimits: { checkedAt: new Date().toISOString(), windows: [{ id: "primary", kind: "weekly", label: "Weekly", usedPercent: 12, resetsAt: new Date(Date.now() + 90 * 3600000).toISOString() }] } },
                    { instanceId: "antigravity", driver: "antigravity", enabled: true, displayName: "Antigravity", plan: "官方", official: true, usageLimits: { checkedAt: new Date().toISOString(), windows: [
                      { id: "gemini-5h", kind: "session", label: "Session", usedPercent: 38, windowDurationMins: 300, resetsAt: new Date(Date.now() + 3600000).toISOString() },
                      { id: "3p-5h", kind: "session", label: "Claude and GPT session", usedPercent: 0, windowDurationMins: 300, resetsAt: null },
                      { id: "3p-weekly", kind: "weekly", label: "Claude and GPT weekly", usedPercent: 0, windowDurationMins: 10080, resetsAt: null },
                    ] } },
                    { instanceId: "dsh", driver: "dsh", enabled: true, displayName: "DSH", plan: "", official: false, channels: [
                      { id: "dsh:opencode", brand: "opencode", name: "OpenCode Go", tag: "订阅", windows: [{ id: "go_weekly", kind: "weekly", label: "每周", usedPercent: 5, resetsAt: new Date(Date.now() + 96 * 3600000).toISOString() }] },
                      { id: "dsh:workbuddy", brand: "workbuddy", name: "WorkBuddy", tag: "中转", windows: [{ id: "wb_bal", kind: "other", label: "余额 5553", usedPercent: 0, resetsAt: null }] },
                    ], usageLimits: { checkedAt: new Date().toISOString(), windows: [] } },
                  ], [], null, { history: window.__MOCK_HISTORY, showPace: true, hideZero: true, showAux: true });
                  enBox.shadowRoot.querySelector('.aux-toggle-btn').click(); await wait(30);
                  const enAltStamps = Array.from(enBox.shadowRoot.querySelectorAll('.stamp[data-alt]')).map((s) => s.dataset.alt || '');
                  const enBalAlt = enBox.shadowRoot.querySelector('.bal-right[data-alt]')?.dataset?.alt || '';
                  const enTextCard = enBox.shadowRoot.textContent;
                  enBox.shadowRoot.querySelector('.menu-btn').click(); await wait(40);
                  const enPopFoot = enBox.shadowRoot.querySelector('.more-pop .pop-foot')?.textContent?.trim() || '';
                  const enTextMenu = enBox.shadowRoot.querySelector('.more-pop').textContent;
                  Array.from(enBox.shadowRoot.querySelectorAll('.pop-item'))[0].click(); await wait(40);
                  const enTextAnalysis = enBox.shadowRoot.textContent;
                  enView.dispose();
                  enBox.remove();

                  // Dark-mode color-scheme & custom rounded checkbox check
                  document.documentElement.classList.add('dark');
                  const dkBox = document.createElement('div');
                  document.body.appendChild(dkBox);
                  const dkView = jadeMount(dkBox, async () => {}, () => {}, { persist: false, open: true });
                  dkView.update([{ instanceId: "codex", driver: "codex", enabled: true, displayName: "Codex", usageLimits: { checkedAt: new Date().toISOString(), windows: [{ id: "primary", kind: "weekly", label: "Weekly", usedPercent: 12, resetsAt: new Date(Date.now() + 90 * 3600000).toISOString() }] } }], [], null, {});
                  dkBox.shadowRoot.querySelector('.menu-btn').click(); await wait(30);
                  const dkChk = dkBox.shadowRoot.querySelector('.pop-chk input');
                  const dkChkMeta = { appearance: getComputedStyle(dkChk).appearance, bg: getComputedStyle(dkChk).backgroundColor };
                  const darkColorScheme = getComputedStyle(dkBox).colorScheme;
                  dkView.dispose();
                  dkBox.remove();
                  document.documentElement.classList.remove('dark');

                  return {
                    headActionButtons, healthyDotHidden, noMenuRole, fbNoticeCount, fbDotHidden, warnDotVisible, warnDotNoRawIds,
                    tiles, agySubHeads, agyPaceNotes, auxInlineCount, auxCollapsedInfo, noticeBoxDefault,
                    defaultPopResetCount, auxChkDefaultChecked, auxExpInfo, alignSpreads,
                    auxLinesAfterFold, auxToggleWhenUnchecked, popResetWhenUnchecked, auxToggleAfterReset, auxLinesAfterReset,
                    hasSubTree, railMeta, carrierColors, balInfo, noPaceTips, nearResetAltCount, popChkLabels, noNoiseWords, trackHeight, primaryBarMeta, settingsRowKeys, bloatCounts,
                    popOpen1, popFootZh, refreshBtnEnd, popStayedOpen, flipUpdated, backArrowVisible, analysisNoDisclaimer,
                    trendCaptionRem, trendNoteRem, defaultBadge, plotHeight, permDotsCount, endDotsCount, adviceInteractive, trendCapTag, wbStroke, scrubActive, scrubLineVis, scrubRestored,
                    trendCaptionUsed, trendNoteUsed, returnedToDetails,
                    dshAfterHideWb, barAfterHideCodex, grpAfterHideCodex, trendTitlesFiltered, trendSegPad, trendHasCommaBalance, restoredGroups, auxStillCollapsedAfterRestoreAll,
                    truncChecks,
                    collapsedChCount, moreBtnText, expandedChCount, manyNames, hasBanned,
                    auxLowTiles, auxLowUrgentCount, auxLowPulse, auxLowHasInlineBtn, auxLowPureChevron, auxLowCollapsedByDefault, auxLowHasRawCorner,
                    auxExpTrackH, auxLowLoudVals, maxLineHeight, auxHiddenWhenOff, primaryUrgentText, darkColorScheme, dkChkMeta,
                    enTextCard, enTextMenu, enTextAnalysis, enAltStamps, enBalAlt, enPopFoot,
                  };
                }""",
                [t3x_web_js],
            )
            print("UI_083:", json.dumps({k: v for k, v in res.items() if not k.startswith("enText")}, ensure_ascii=False, indent=2))
            assert len(res["headActionButtons"]) == 2 and "menu-btn" in res["headActionButtons"][0] and "chev-btn" in res["headActionButtons"][1], res["headActionButtons"]
            assert res["healthyDotHidden"] is True and res["fbNoticeCount"] == 0 and res["fbDotHidden"] is True, (res["healthyDotHidden"], res["fbNoticeCount"], res["fbDotHidden"])
            assert res["warnDotVisible"] is True and res["warnDotNoRawIds"] is True, (res["warnDotVisible"], res["warnDotNoRawIds"])
            assert res["noMenuRole"] is True, "Popover trigger/panel must not carry ARIA menu roles"
            assert [t["pct"] for t in res["tiles"]] == ["88%", "62%", "87%"], res["tiles"]
            assert res["agySubHeads"] == 0, "Redundant Gemini sub-header should be removed"
            assert res["agyPaceNotes"] == 0, f"No .pace-note rows allowed on card: {res['agyPaceNotes']}"
            assert res["auxInlineCount"] == 0, "No .aux-inline-btn allowed"
            assert res["auxCollapsedInfo"] == {"exists": True, "text": "", "expanded": "false", "lines": 0}, res["auxCollapsedInfo"]
            assert res["defaultPopResetCount"] == 0 and res["auxChkDefaultChecked"] is True, (res["defaultPopResetCount"], res["auxChkDefaultChecked"])
            assert "Antigravity Gemini" not in res["popChkLabels"], res["popChkLabels"]
            for need_lbl in ("Antigravity Claude / GPT", "DSH OpenCode Go", "DSH WorkBuddy"):
                assert need_lbl in res["popChkLabels"], res["popChkLabels"]
            assert res["noticeBoxDefault"] == 0, res["noticeBoxDefault"]
            exp_b = res["auxExpInfo"]["borderless"]
            assert res["auxExpInfo"]["expanded"] == "true" and res["auxExpInfo"]["lines"] == 2 and res["auxExpInfo"]["hasIcon"] is True and res["auxExpInfo"]["headText"] == "Claude / GPT" and res["auxExpInfo"]["loudVals"] == 0 and res["auxExpInfo"]["clipped"] == 0, res["auxExpInfo"]
            assert exp_b == {"bg": "rgba(0, 0, 0, 0)", "bt": "1px", "br": "0px", "bb": "0px", "bl": "0px", "btnBg": "rgba(0, 0, 0, 0)"}, exp_b
            assert res["auxLinesAfterFold"] == 0 and res["auxToggleWhenUnchecked"] == 0 and res["popResetWhenUnchecked"] == 1
            assert res["auxToggleAfterReset"] == 1 and res["auxLinesAfterReset"] == 0
            al = res["alignSpreads"]
            assert al["trackCount"] >= 8 and al["trackLeft"] <= 1.5 and al["trackRight"] <= 1.5 and al["valRight"] <= 1.5, f"Subgrid alignment drift: {al}"
            for tc in res["truncChecks"]:
                assert not tc["clipped"], f"Clipped text detected: {tc}"
            assert res["hasSubTree"] is True
            assert res["railMeta"] == {"width": "1px", "top": "9px", "bottom": "10px"}, res["railMeta"]
            cc = res["carrierColors"]
            assert cc["codex"] == "rgb(74, 71, 66)" and cc["agy"] == "rgb(59, 140, 116)" and cc["dshBar"] == "rgb(78, 109, 216)" and cc["dshBar"] == cc["dshMini"], cc
            assert res["balInfo"] == {"val": "5,553", "unit": "积分", "hasSubTag": 0, "tracksInBalRow": 0, "balMetaCount": 0, "alt": "今日 -62"}, res["balInfo"]
            assert res["noPaceTips"] is True and res["nearResetAltCount"] == 0, (res["noPaceTips"], res["nearResetAltCount"])
            assert res["noNoiseWords"] is True, "Redundant 官方/订阅/中转 text leaked on card"
            assert abs(res["trackHeight"] - 3.5) <= 0.2, res["trackHeight"]
            pbm = res["primaryBarMeta"]
            assert pbm["trackShadows"] is True and pbm["fillHasBrandGrad"] is True and pbm["fillNoShadow"] is True, pbm
            assert pbm["fillFullOpacity"] is True and pbm["fullIdleCount"] == 0 and pbm["distinctColors"] >= 3, pbm
            assert len(pbm["altStamps"]) >= 6 and all(a["text"] == a["mainText"] and "剩 " in a["alt"] and "速率" not in a["alt"] and "暂未消耗" not in a["alt"] and "NaN" not in a["alt"] and "undefined" not in a["alt"] for a in pbm["altStamps"]), pbm["altStamps"]
            assert "langPref" in res["settingsRowKeys"] and "health" in res["settingsRowKeys"] and "summaryRing" in res["settingsRowKeys"] and "copilotProbe" in res["settingsRowKeys"] and "relayActions" in res["settingsRowKeys"] and "showAuxEnabled" in res["settingsRowKeys"] and "pace" not in res["settingsRowKeys"] and "showAuxPool" not in res["settingsRowKeys"] and "showAux" not in res["settingsRowKeys"], res["settingsRowKeys"]
            assert not any("3p" in k or "antigravity::gemini" in k for k in res["settingsRowKeys"] if k.startswith("showCh:")), res["settingsRowKeys"]
            assert any(k.startswith("showCh:") for k in res["settingsRowKeys"]), res["settingsRowKeys"]
            bc = res["bloatCounts"]
            assert bc["barItemsDisplay"] == "none", bc
            assert bc["tools"] == 0 and bc["footer"] == 0 and bc["groupSep"] == 0 and bc["subSep"] == 0 and bc["subAux"] == 0, bc
            assert bc["headHeight"] <= 28.0 and bc["shellHeight"] <= 350.0, bc
            assert res["popOpen1"] is True and res["popStayedOpen"] is True and "已用" in res["flipUpdated"]
            assert res["popFootZh"].startswith("更新于 ") and res["refreshBtnEnd"] == "", (res["popFootZh"], res["refreshBtnEnd"])
            assert res["backArrowVisible"] is True and res["analysisNoDisclaimer"] is True and res["returnedToDetails"] is True
            assert res["trendCaptionRem"] == "剩余" and "最低" in res["trendNoteRem"] and "当前" not in res["trendNoteRem"], (res["trendCaptionRem"], res["trendNoteRem"])
            assert res["trendCaptionUsed"] == "已用" and "峰值" in res["trendNoteUsed"] and "当前" not in res["trendNoteUsed"], (res["trendCaptionUsed"], res["trendNoteUsed"])
            assert res["trendSegPad"] == "2px", res["trendSegPad"]
            assert res["trendHasCommaBalance"] is True, "Relay balance trend summary should use thousands commas"
            assert res["defaultBadge"] == "88%" and res["scrubLineVis"] == "visible" and res["scrubActive"] != "" and res["scrubRestored"] == res["defaultBadge"], (res["defaultBadge"], res["scrubActive"], res["scrubRestored"])
            assert abs(res["plotHeight"] - 40.0) <= 0.5 and res["permDotsCount"] == 0 and res["endDotsCount"] >= 3 and res["adviceInteractive"] is True and res["trendCapTag"] == "BUTTON" and res["wbStroke"] == "var(--line-dsh)", (res["plotHeight"], res["permDotsCount"], res["endDotsCount"], res["adviceInteractive"], res["trendCapTag"], res["wbStroke"])
            assert res["dkChkMeta"] == {"appearance": "none", "bg": "rgb(70, 68, 84)"}, res["dkChkMeta"]
            # Two-level filtering assertions
            assert "WorkBuddy" not in res["dshAfterHideWb"] and "OpenCode Go" in res["dshAfterHideWb"]
            assert "Codex" not in res["barAfterHideCodex"] and "Codex" not in res["grpAfterHideCodex"]
            assert not any("Codex" in t or "WorkBuddy" in t for t in res["trendTitlesFiltered"]), res["trendTitlesFiltered"]
            assert res["restoredGroups"] == ["Codex", "Antigravity", "DSH"], res["restoredGroups"]
            assert res["auxStillCollapsedAfterRestoreAll"] is True
            assert res["collapsedChCount"] == 4 and "2" in res["moreBtnText"]
            assert res["expandedChCount"] == 6
            assert "OpenRouter 备用" in res["manyNames"] and "星火 DeepSeek 中转" in res["manyNames"]
            assert not res["hasBanned"]
            assert [t["pct"] for t in res["auxLowTiles"]] == ["98%", "81%", "87%"], res["auxLowTiles"]
            assert not any(t["alert"] for t in res["auxLowTiles"]), res["auxLowTiles"]
            assert res["auxLowUrgentCount"] == 0, res["auxLowUrgentCount"]
            assert res["auxLowPulse"] == 91, res["auxLowPulse"]
            assert res["auxLowHasInlineBtn"] is False and res["auxLowPureChevron"] is True and res["auxLowCollapsedByDefault"] is True and res["auxLowHasRawCorner"] is False
            assert abs(res["auxExpTrackH"] - 2.5) <= 0.2 and res["auxLowLoudVals"] == 0, (res["auxExpTrackH"], res["auxLowLoudVals"])
            assert 18.0 <= res["maxLineHeight"] <= 30.0, f"line wrapped vertically: {res['maxLineHeight']}px"
            assert res["auxHiddenWhenOff"] is True, "showAuxEnabled=false must hide .aux-toggle-btn"
            assert res["darkColorScheme"] == "dark", res["darkColorScheme"]
            assert "6天 10小时" in res["primaryUrgentText"] and "分" not in res["primaryUrgentText"], res["primaryUrgentText"]
            cjk_re = re.compile(r"[\u4e00-\u9fff]")
            assert not cjk_re.search(res["enTextCard"]), f"CJK leaked in EN card: {res['enTextCard']}"
            assert not cjk_re.search(res["enTextMenu"]), f"CJK leaked in EN menu: {res['enTextMenu']}"
            assert not cjk_re.search(res["enTextAnalysis"]), f"CJK leaked in EN analysis: {res['enTextAnalysis']}"
            assert len(res["enAltStamps"]) >= 2 and all(a and not cjk_re.search(a) and ("left" in a or "h " in a or "d " in a) for a in res["enAltStamps"]), res["enAltStamps"]
            assert res["enBalAlt"] == "Today -62" and not cjk_re.search(res["enBalAlt"]), res["enBalAlt"]
            assert res["enPopFoot"].startswith("Updated ") and not cjk_re.search(res["enPopFoot"]), res["enPopFoot"]
            assert "Claude / GPT" in res["enTextCard"] and "pts" in res["enTextCard"] and "Visible items" in res["enTextMenu"] and "Extra" in res["enTextMenu"]
            # Real Playwright hover check for S2 in-place crossfade (fresh mount so card is in live __LIVE_GROUPS state)
            hover_pt = page.evaluate(
                r"""() => {
                  const box = document.createElement('div');
                  box.id = 'hover-test-box';
                  box.style.width = '292px';
                  box.style.padding = '12px';
                  document.body.appendChild(box);
                  const now = new Date().toISOString();
                  const v = jadeMount(box, async () => {}, () => {}, { persist: false, open: true });
                  v.update([
                    { instanceId: "antigravity", driver: "antigravity", enabled: true, displayName: "Antigravity", official: true, usageLimits: { checkedAt: now, windows: [
                      { id: "gemini-5h", kind: "session", label: "Session", usedPercent: 38, windowDurationMins: 300, resetsAt: new Date(Date.now() + 62 * 60000).toISOString(), pace: "on", timeLeftPercent: 21 },
                    ] } },
                  ], [], null, { showPace: true });
                  window.__hoverView = v;
                  const line = box.shadowRoot.querySelector('.line');
                  const r = line.getBoundingClientRect();
                  return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5, beforeH: Math.round(r.height * 10) / 10 };
                }"""
            )
            page.mouse.move(hover_pt["x"], hover_pt["y"])
            page.wait_for_timeout(220)
            hover_m = page.evaluate(
                r"""() => {
                  const box = document.getElementById('hover-test-box');
                  const line = box.shadowRoot.querySelector('.line');
                  const stamp = line.querySelector('.stamp');
                  const main = stamp.querySelector('.stamp-main');
                  const r = line.getBoundingClientRect();
                  const out = {
                    afterH: Math.round(r.height * 10) / 10,
                    mainOpacity: parseFloat(getComputedStyle(main).opacity),
                    altOpacity: parseFloat(getComputedStyle(stamp, '::after').opacity),
                    altContent: getComputedStyle(stamp, '::after').content,
                    stampOverflow: stamp.scrollWidth > stamp.clientWidth + 0.5,
                  };
                  window.__hoverView.dispose();
                  box.remove();
                  delete window.__hoverView;
                  return out;
                }"""
            )
            assert hover_m["afterH"] <= 22.0 and abs(hover_m["afterH"] - hover_pt["beforeH"]) <= 0.5, (hover_pt, hover_m)
            assert hover_m["mainOpacity"] <= 0.05 and hover_m["altOpacity"] >= 0.9 and not hover_m["stampOverflow"], hover_m
            assert "剩 " in hover_m["altContent"] and "速率" not in hover_m["altContent"], hover_m
            print("HOVER_H1_OK:", json.dumps(hover_m, ensure_ascii=False))
            # Real Playwright hover check for P1 credit balance row in-place crossfade
            bal_pt = page.evaluate(
                r"""() => {
                  const box = document.createElement('div');
                  box.id = 'bal-hover-box';
                  box.style.width = '292px';
                  box.style.padding = '12px';
                  document.body.appendChild(box);
                  const now = new Date().toISOString();
                  const v = jadeMount(box, async () => {}, () => {}, { persist: false, open: true });
                  v.update([
                    { instanceId: "dsh", driver: "dsh", enabled: true, displayName: "DSH", channels: [
                      { id: "dsh:workbuddy", brand: "workbuddy", name: "WorkBuddy", tag: "中转", windows: [{ id: "wb_bal", kind: "other", label: "余额 5553", usedPercent: 0, resetsAt: null }] },
                    ], usageLimits: { checkedAt: now, windows: [] } },
                  ], [], null, { showPace: true, history: window.__MOCK_HISTORY });
                  window.__balHoverView = v;
                  const row = box.shadowRoot.querySelector('.bal-row');
                  const r = row.getBoundingClientRect();
                  return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5, beforeH: Math.round(r.height * 10) / 10 };
                }"""
            )
            page.mouse.move(bal_pt["x"], bal_pt["y"])
            page.wait_for_timeout(220)
            bal_hm = page.evaluate(
                r"""() => {
                  const box = document.getElementById('bal-hover-box');
                  const row = box.shadowRoot.querySelector('.bal-row');
                  const right = row.querySelector('.bal-right');
                  const main = right.querySelector('.bal-main');
                  const r = row.getBoundingClientRect();
                  const out = {
                    afterH: Math.round(r.height * 10) / 10,
                    mainOpacity: parseFloat(getComputedStyle(main).opacity),
                    altOpacity: parseFloat(getComputedStyle(right, '::after').opacity),
                    altContent: getComputedStyle(right, '::after').content,
                    rowOverflow: row.scrollWidth > row.clientWidth + 0.5,
                  };
                  window.__balHoverView.dispose();
                  box.remove();
                  delete window.__balHoverView;
                  return out;
                }"""
            )
            assert bal_hm["afterH"] <= 24.0 and abs(bal_hm["afterH"] - bal_pt["beforeH"]) <= 0.5, (bal_pt, bal_hm)
            assert bal_hm["mainOpacity"] <= 0.05 and bal_hm["altOpacity"] >= 0.9 and not bal_hm["rowOverflow"], bal_hm
            assert "今日 -62" in bal_hm["altContent"], bal_hm
            print("HOVER_P1_OK:", json.dumps(bal_hm, ensure_ascii=False))
            # Zero-burn credit row stays completely static on hover (no flicker text)
            zero_bal = page.evaluate(
                r"""() => {
                  const make = (isEn) => {
                    const box = document.createElement('div');
                    box.style.width = '292px';
                    document.body.appendChild(box);
                    const v = jadeMount(box, async () => {}, () => {}, { persist: false, open: true, t: isEn ? (_z, e) => e : undefined });
                    v.update([
                      { instanceId: "dsh", driver: "dsh", enabled: true, displayName: "DSH", channels: [
                        { id: "dsh:workbuddy", brand: "workbuddy", name: "WorkBuddy", tag: "中转", windows: [{ id: "wb_bal", kind: "other", label: "余额 5553", usedPercent: 0, resetsAt: null }] },
                      ], usageLimits: { checkedAt: new Date().toISOString(), windows: [] } },
                    ], [], null, { history: { relayStats: { "workbuddy-local": { avgDailyBurn: 0, todayBurn: 0, spanDays: 0.85, latest: 5553 } } } });
                    const alt = box.shadowRoot.querySelector('.bal-right')?.dataset?.alt || '';
                    v.dispose();
                    box.remove();
                    return alt;
                  };
                  return { zh: make(false), en: make(true) };
                }"""
            )
            assert zero_bal == {"zh": "", "en": ""}, zero_bal
            print("ZERO_BURN_STATIC_OK:", json.dumps(zero_bal, ensure_ascii=False))
            # v1.0.1 E2E: F1 geometry, F2 rollover grace & clickable Due, F3 real timestamp, F4 clickable error retry
            v101 = page.evaluate(
                r"""async () => {
                  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
                  const now = Date.now();
                  const mkBox = () => {
                    const box = document.createElement('div');
                    box.style.width = '292px';
                    document.body.appendChild(box);
                    return box;
                  };
                  const agyWith = (checkedAt, reset5h) => ([
                    { instanceId: "antigravity", driver: "antigravity", enabled: true, displayName: "Antigravity", official: true, usageLimits: { checkedAt, windows: [
                      { id: "gemini-5h", kind: "session", label: "Session", usedPercent: 46, windowDurationMins: 300, resetsAt: reset5h },
                      { id: "gemini-weekly", kind: "weekly", label: "Weekly", usedPercent: 20, windowDurationMins: 10080, resetsAt: new Date(now + 120 * 3600000).toISOString() },
                      { id: "3p-5h", kind: "session", label: "Claude and GPT session", usedPercent: 10, windowDurationMins: 300, resetsAt: new Date(now + 180 * 60000).toISOString() },
                    ] } },
                  ]);

                  // 1) F1 geometry: >1h old checkedAt WITH .aux-toggle-btn -> .stale-dot hugs .group-name, NOT mid-air
                  const b1 = mkBox();
                  const v1 = jadeMount(b1, async () => {}, () => {}, { persist: false, open: true });
                  v1.update(agyWith(new Date(now - 2 * 3600000).toISOString(), new Date(now + 120 * 60000).toISOString()), [], null, {});
                  const gHead1 = b1.shadowRoot.querySelector('.group-head');
                  const nm1 = gHead1.querySelector('.group-name').getBoundingClientRect();
                  const dotEl1 = gHead1.querySelector('.stale-dot');
                  const dot1 = dotEl1.getBoundingClientRect();
                  const aux1 = gHead1.querySelector('.aux-toggle-btn').getBoundingClientRect();
                  const f1 = {
                    marginLeft: getComputedStyle(dotEl1).marginLeft,
                    gapFromName: Math.round((dot1.left - nm1.right) * 10) / 10,
                    gapToAux: Math.round((aux1.left - dot1.right) * 10) / 10,
                  };
                  v1.dispose(); b1.remove();

                  // 2) F1 + F2 grace period (2m past reset): Resetting, zero stale-dot, hidden health-dot, single silent auto-refresh
                  let autoHits = 0;
                  const b2 = mkBox();
                  const resetGrace = new Date(now - 120000).toISOString();
                  const v2 = jadeMount(b2, async () => { autoHits++; }, () => {}, { persist: false, open: true });
                  const payload2 = agyWith(new Date(now).toISOString(), resetGrace);
                  v2.update(payload2, [], null, {});
                  await wait(40);
                  v2.update(payload2, [], null, {});
                  await wait(40);
                  const sr2 = b2.shadowRoot;
                  const f2GraceZh = {
                    stampText: sr2.querySelector('.stamp.resetting')?.textContent || '',
                    staleDots: sr2.querySelectorAll('.stale-dot').length,
                    healthDotHidden: sr2.querySelector('.health-dot').hidden,
                    autoHits,
                    dueBtnCount: sr2.querySelectorAll('button.stamp-btn.due').length,
                  };
                  v2.dispose(); b2.remove();

                  const b2e = mkBox();
                  const v2e = jadeMount(b2e, async () => {}, () => {}, { persist: false, open: true, t: (_z, e) => e });
                  v2e.update(agyWith(new Date(now).toISOString(), resetGrace), [], null, {});
                  const f2GraceEn = b2e.shadowRoot.querySelector('.stamp.resetting')?.textContent || '';
                  v2e.dispose(); b2e.remove();

                  // 3) F2 overdue (8m past reset): clickable button.stamp.stamp-btn.due, zero group stale-dot, top health-dot.warn visible
                  let manualHits = 0;
                  const b3 = mkBox();
                  const resetOver = new Date(now - 480000).toISOString();
                  const v3 = jadeMount(b3, async () => { manualHits++; }, () => {}, { persist: false, open: true });
                  v3.update(agyWith(new Date(now).toISOString(), resetOver), [], null, {});
                  await wait(30);
                  const sr3 = b3.shadowRoot;
                  const hitsBeforeClick = manualHits;
                  const dueBtn = sr3.querySelector('button.stamp.stamp-btn.due');
                  const dueTextZh = dueBtn?.textContent || '';
                  const f2Over = {
                    dueTextZh,
                    staleDots: sr3.querySelectorAll('.stale-dot').length,
                    healthWarn: !sr3.querySelector('.health-dot').hidden && sr3.querySelector('.health-dot').classList.contains('warn'),
                    overflow: dueBtn ? dueBtn.scrollWidth > dueBtn.clientWidth + 0.5 : true,
                  };
                  dueBtn.click();
                  await wait(40);
                  f2Over.clickedDelta = manualHits - hitsBeforeClick;
                  v3.dispose(); b3.remove();

                  const b3e = mkBox();
                  const v3e = jadeMount(b3e, async () => {}, () => {}, { persist: false, open: true, t: (_z, e) => e });
                  v3e.update(agyWith(new Date(now).toISOString(), resetOver), [], null, {});
                  const f2OverEn = b3e.shadowRoot.querySelector('button.stamp.stamp-btn.due')?.textContent || '';
                  v3e.dispose(); b3e.remove();

                  // 4) F3 real timestamp: health.statusAt wins over Date.now(), falls back to lastSyncAt
                  const bjHHMM = (ms) => new Date(ms + 28800000).toISOString().slice(11, 16);
                  const tsHealth = now - 25 * 60000;
                  const tsSync = now - 11 * 60000;
                  const b4 = mkBox();
                  const v4 = jadeMount(b4, async () => {}, () => {}, { persist: false, open: true });
                  v4.update(agyWith(new Date(now).toISOString(), new Date(now + 120 * 60000).toISOString()), [], null, { health: { statusAt: tsHealth }, lastSyncAt: tsSync });
                  b4.shadowRoot.querySelector('.menu-btn').click(); await wait(20);
                  const footHealth = b4.shadowRoot.querySelector('.pop-foot')?.textContent?.trim() || '';
                  b4.shadowRoot.querySelector('.menu-btn').click(); await wait(20);
                  v4.update(agyWith(new Date(now).toISOString(), new Date(now + 120 * 60000).toISOString()), [], null, { health: null, lastSyncAt: tsSync });
                  b4.shadowRoot.querySelector('.menu-btn').click(); await wait(20);
                  const footSync = b4.shadowRoot.querySelector('.pop-foot')?.textContent?.trim() || '';
                  v4.dispose(); b4.remove();
                  const f3 = {
                    footHealth, expectHealth: '更新于 ' + bjHHMM(tsHealth),
                    footSync, expectSync: '更新于 ' + bjHHMM(tsSync),
                  };

                  // 5) F4 clickable error retry bar
                  let errTry = 0;
                  const b5 = mkBox();
                  const v5 = jadeMount(b5, async () => {
                    errTry++;
                    if (errTry === 1) throw new Error('boom');
                  }, () => {}, { persist: false, open: true });
                  v5.update(agyWith(new Date(now).toISOString(), new Date(now + 120 * 60000).toISOString()), [], null, {});
                  b5.shadowRoot.querySelector('.menu-btn').click(); await wait(20);
                  Array.from(b5.shadowRoot.querySelectorAll('.pop-item'))[2].click();
                  await wait(40);
                  const errBar = b5.shadowRoot.querySelector('button.note.health-err');
                  const errShown = !!errBar && !errBar.hidden && errBar.textContent.includes('刷新失败');
                  errBar.click();
                  await wait(40);
                  const f4 = { errShown, errHiddenAfterRetry: errBar.hidden, errTry };
                  v5.dispose(); b5.remove();

                  return { f1, f2GraceZh, f2GraceEn, f2Over, f2OverEn, f3, f4 };
                }"""
            )
            assert v101["f1"]["marginLeft"] == "0px" and 0 <= v101["f1"]["gapFromName"] <= 14 and v101["f1"]["gapToAux"] > 20, v101["f1"]
            assert v101["f2GraceZh"] == {"stampText": "重置中", "staleDots": 0, "healthDotHidden": True, "autoHits": 1, "dueBtnCount": 0}, v101["f2GraceZh"]
            assert v101["f2GraceEn"] == "Resetting", v101["f2GraceEn"]
            assert v101["f2Over"] == {"dueTextZh": "待刷新", "staleDots": 0, "healthWarn": True, "overflow": False, "clickedDelta": 1}, v101["f2Over"]
            assert v101["f2OverEn"] == "Due", v101["f2OverEn"]
            assert v101["f3"]["footHealth"] == v101["f3"]["expectHealth"] and v101["f3"]["footSync"] == v101["f3"]["expectSync"], v101["f3"]
            assert v101["f4"] == {"errShown": True, "errHiddenAfterRetry": True, "errTry": 2}, v101["f4"]
            print("V101_E2E_OK:", json.dumps(v101, ensure_ascii=False))
            # v1.1.0 E2E: keyboard trend scrub, Synced manual refresh flash, streaming MutationObserver short-circuit, malformed-input fuzz
            v110 = page.evaluate(
                r"""async ([t3xWebSrc]) => {
                  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
                  const now = Date.now();
                  // 1) Keyboard trend scrubbing + aria-live
                  const kbBox = document.createElement('div');
                  kbBox.style.width = '292px';
                  document.body.appendChild(kbBox);
                  const kv = jadeMount(kbBox, async () => {}, () => {}, { persist: false, open: true });
                  kv.update([
                    { instanceId: "codex", driver: "codex", enabled: true, displayName: "Codex", usageLimits: { checkedAt: new Date(now).toISOString(), windows: [{ id: "primary", kind: "weekly", label: "Weekly", usedPercent: 12, resetsAt: new Date(now + 100 * 3600000).toISOString() }] } },
                  ], [], null, { history: window.__MOCK_HISTORY });
                  kbBox.shadowRoot.querySelector('.menu-btn').click(); await wait(20);
                  Array.from(kbBox.shadowRoot.querySelectorAll('.pop-item'))[0].click(); await wait(30);
                  const plot = kbBox.shadowRoot.querySelector('.plot');
                  const badge = kbBox.shadowRoot.querySelector('.series-head small');
                  const defText = badge.textContent;
                  const tabIdx = plot.getAttribute('tabindex');
                  const ariaLive = badge.getAttribute('aria-live');
                  plot.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
                  const afterLeft = badge.textContent;
                  const lineVisLeft = plot.querySelector('.scrub-line').getAttribute('visibility');
                  plot.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
                  const afterHome = badge.textContent;
                  plot.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
                  const afterEnd = badge.textContent;
                  plot.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
                  const afterEsc = badge.textContent;
                  const lineVisEsc = plot.querySelector('.scrub-line').getAttribute('visibility');
                  kv.dispose(); kbBox.remove();

                  // 2) Brief 已同步 / Synced feedback on manual Due click
                  const mkSyncCheck = async (isEn) => {
                    const b = document.createElement('div'); b.style.width = '292px'; document.body.appendChild(b);
                    const v = jadeMount(b, async () => {}, () => {}, { persist: false, open: true, t: isEn ? (_z, e) => e : undefined });
                    v.update([
                      { instanceId: "antigravity", driver: "antigravity", enabled: true, displayName: "Antigravity", usageLimits: { checkedAt: new Date(now).toISOString(), windows: [{ id: "gemini-5h", kind: "session", label: "Session", usedPercent: 40, windowDurationMins: 300, resetsAt: new Date(now - 480000).toISOString() }] } },
                    ], [], null, {});
                    b.shadowRoot.querySelector('button.stamp-btn.due').click();
                    await wait(35);
                    const text = b.shadowRoot.querySelector('button.stamp-btn.due')?.textContent || '';
                    const hasCls = !!b.shadowRoot.querySelector('button.stamp-btn.due.synced');
                    v.dispose(); b.remove();
                    return { text, hasCls };
                  };
                  const syncedZh = await mkSyncCheck(false);
                  const syncedEn = await mkSyncCheck(true);

                  // 3) Streaming MutationObserver short-circuit performance check (1000 chat nodes outside card -> 0 extra syncs)
                  const perfHost = {
                    React: {
                      useState: (i) => [typeof i === 'function' ? i() : i, () => {}],
                      useReducer: (_r, i) => [i, () => {}],
                      useRef: (i) => ({ current: i }),
                      useMemo: (fn) => fn(),
                      useCallback: (fn) => fn,
                      useEffect: (fn) => { perfHost._fx.push(fn); },
                    },
                    _fx: [],
                    h: (t, p, ...c) => ({ tag: t, props: p || {}, children: c.flat() }),
                    t: (z) => z,
                    agent: { useLimits: () => window.__LIVE_GROUPS, useUsage: () => null },
                    server: { call: async () => window.__MOCK_HISTORY },
                    storage: { get: (_k, fb) => fb, set: () => {}, subscribe: () => () => {} },
                    register: (_s, comp) => { perfHost._comp = comp; return () => {}; },
                    settings: () => {},
                  };
                  const perfDispose = new Function('host', t3xWebSrc)(perfHost);
                  perfHost._comp();
                  const perfCleanups = perfHost._fx.map((fn) => fn()).filter((c) => typeof c === 'function');
                  await wait(40);
                  const syncBefore = window.__t3xQuotaSyncCount || 0;
                  const chatStream = document.createElement('div');
                  chatStream.id = 'chat-stream-sim';
                  document.body.appendChild(chatStream);
                  for (let i = 0; i < 1000; i++) {
                    const s = document.createElement('span');
                    s.textContent = 'tok' + i;
                    chatStream.appendChild(s);
                  }
                  await wait(80);
                  const syncDelta = (window.__t3xQuotaSyncCount || 0) - syncBefore;
                  chatStream.remove();
                  for (const c of perfCleanups) try { c(); } catch {}
                  if (typeof perfDispose === 'function') perfDispose();

                  // 4) Malformed-input fuzz resilience (zero thrown errors)
                  const fzBox = document.createElement('div'); document.body.appendChild(fzBox);
                  const fzv = jadeMount(fzBox, async () => {}, () => {}, { persist: false, open: true });
                  const longLbl = 'X'.repeat(220);
                  const fuzzPayloads = [
                    [null, null],
                    [undefined, undefined],
                    [[null, {}, { driver: 'codex', usageLimits: null }], [null, { accounts: [null], quotaAccounts: [{}] }]],
                    [[{ instanceId: 'x', driver: 'weird', displayName: longLbl, usageLimits: { checkedAt: 'invalid', windows: [null, { id: 'a', label: longLbl, usedPercent: NaN, resetsAt: 'bad' }, { id: 'b', label: 'ok', usedPercent: Infinity }, { id: 'c', label: 'neg', usedPercent: -5 }, { id: 'd', label: 'big', usedPercent: 999 }] } }], []],
                  ];
                  let fuzzErr = null;
                  try {
                    for (const [fp, fs] of fuzzPayloads) fzv.update(fp, fs, null, { history: { samples: [null, [NaN, null]], relayBalances: { x: null } } });
                  } catch (e) { fuzzErr = String(e); }
                  fzv.dispose(); fzBox.remove();

                  return {
                    kb: { tabIdx, ariaLive, defText, afterLeft, lineVisLeft, afterHome, afterEnd, afterEsc, lineVisEsc },
                    syncedZh, syncedEn, syncDelta, fuzzErr,
                  };
                }""",
                [t3x_web_js],
            )
            kb = v110["kb"]
            assert kb["tabIdx"] == "0" and kb["ariaLive"] == "polite" and kb["lineVisLeft"] == "visible" and kb["afterLeft"] != "" and kb["afterHome"] != kb["afterEnd"] and kb["afterEsc"] == kb["defText"] and kb["lineVisEsc"] == "hidden", kb
            assert v110["syncedZh"] == {"text": "已同步", "hasCls": True} and v110["syncedEn"] == {"text": "Synced", "hasCls": True}, v110
            assert v110["syncDelta"] == 0, f"MutationObserver did not short-circuit streaming DOM: delta={v110['syncDelta']}"
            assert v110["fuzzErr"] is None, v110["fuzzErr"]
            print("V110_E2E_OK:", json.dumps(v110, ensure_ascii=False))
            # v1.1.1 E2E: default vector brand rings (D1+L1+E1), Ring/Bar popover toggle, flip offset, narrow 210px zero-overflow, EN zero-CJK
            v111 = page.evaluate(
                r"""async () => {
                  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
                  const now = new Date().toISOString();
                  const provs = [
                    { instanceId: "codex", driver: "codex", enabled: true, displayName: "Codex", usageLimits: { checkedAt: now, windows: [{ id: "primary", kind: "weekly", label: "Weekly", usedPercent: 2, resetsAt: new Date(Date.now() + 120 * 3600000).toISOString() }] } },
                    { instanceId: "antigravity", driver: "antigravity", enabled: true, displayName: "Antigravity", usageLimits: { checkedAt: now, windows: [{ id: "gemini-5h", kind: "session", label: "Session", usedPercent: 30, resetsAt: new Date(Date.now() + 120 * 60000).toISOString() }] } },
                    { instanceId: "dsh", driver: "dsh", enabled: true, displayName: "DSH", channels: [
                      { id: "dsh:opencode", brand: "opencode", name: "OpenCode Go", tag: "订阅", windows: [{ id: "go_weekly", kind: "weekly", label: "每周", usedPercent: 0, resetsAt: new Date(Date.now() + 96 * 3600000).toISOString() }] },
                    ], usageLimits: { checkedAt: now, windows: [] } },
                  ];
                  const box = document.createElement('div');
                  box.style.width = '292px';
                  document.body.appendChild(box);
                  const v = jadeMount(box, async () => {}, () => {}, { persist: false, open: false });
                  v.update(provs, [], null, {});
                  const sr = box.shadowRoot;
                  const shell = sr.querySelector('.shell');
                  const defSummary = shell.dataset.summary;
                  const ringCount = sr.querySelectorAll('.ring-svg').length;
                  const ringDisplayInBar0 = getComputedStyle(sr.querySelector('.ring-svg')).display;
                  const miniDisplayInBar0 = getComputedStyle(sr.querySelector('.mini-bar')).display;
                  // Toggle Bar -> Ring via popover item index 4 (menu stays open!)
                  sr.querySelector('.menu-btn').click(); await wait(20);
                  const item4Before = sr.querySelectorAll('.pop-item')[4]?.textContent || '';
                  sr.querySelectorAll('.pop-item')[4].click(); await wait(20);
                  const popStillOpen = sr.querySelector('.more-pop').matches(':popover-open') || sr.querySelector('.more-pop').classList.contains(':popover-open');
                  const afterRingSummary = shell.dataset.summary;
                  const dshStroke = getComputedStyle(sr.querySelectorAll('.item')[2].querySelector('.ring-arc')).stroke;
                  const miniDisplayInRing = getComputedStyle(sr.querySelector('.mini-bar')).display;
                  const ringOffRem = parseFloat(sr.querySelectorAll('.item')[0].querySelector('.ring-arc').getAttribute('stroke-dashoffset'));
                  // Flip remaining -> used via popover item 1, verify ring arc shortens (offset increases)
                  Array.from(sr.querySelectorAll('.pop-item'))[1].click(); await wait(20);
                  const ringOffUsed = parseFloat(sr.querySelectorAll('.item')[0].querySelector('.ring-arc').getAttribute('stroke-dashoffset'));
                  // Flip back to remaining
                  Array.from(sr.querySelectorAll('.pop-item'))[1].click(); await wait(20);
                  const item4Ring = sr.querySelectorAll('.pop-item')[4]?.textContent || '';
                  // Toggle back Ring -> Bar
                  sr.querySelectorAll('.pop-item')[4].click(); await wait(20);
                  const backBarSummary = shell.dataset.summary;
                  if (sr.querySelector('.more-pop').matches(':popover-open')) sr.querySelector('.more-pop').hidePopover();
                  // Switch to Ring for narrow 210px check
                  sr.querySelector('.menu-btn').click(); await wait(20);
                  sr.querySelectorAll('.pop-item')[4].click(); await wait(20);
                  if (sr.querySelector('.more-pop').matches(':popover-open')) sr.querySelector('.more-pop').hidePopover();
                  box.style.width = '210px'; await wait(20);
                  const narrowOverflow = sr.querySelector('.bar').scrollWidth > sr.querySelector('.bar').clientWidth + 1;
                  const narrowItemOverflow = Array.from(sr.querySelectorAll('.item')).some((e) => e.scrollWidth > e.clientWidth + 1);
                  v.dispose(); box.remove();

                  // EN popover label check (default Bar -> Rings)
                  const eb = document.createElement('div'); document.body.appendChild(eb);
                  const ev = jadeMount(eb, async () => {}, () => {}, { persist: false, open: false, t: (_z, e) => e });
                  ev.update(provs, [], null, {});
                  eb.shadowRoot.querySelector('.menu-btn').click(); await wait(20);
                  const enItem4 = eb.shadowRoot.querySelectorAll('.pop-item')[4]?.textContent || '';
                  ev.dispose(); eb.remove();

                  return {
                    defSummary, ringCount, ringDisplayInBar0, miniDisplayInBar0, dshStroke, miniDisplayInRing, ringOffRem, ringOffUsed,
                    item4Before, popStillOpen, afterRingSummary, item4Ring, backBarSummary, narrowOverflow, narrowItemOverflow, enItem4,
                  };
                }"""
            )
            assert v111["defSummary"] == "bar" and v111["ringCount"] == 3 and v111["ringDisplayInBar0"] == "none" and v111["miniDisplayInBar0"] != "none", v111
            assert v111["popStillOpen"] is True and v111["afterRingSummary"] == "ring" and v111["dshStroke"] == "rgb(78, 109, 216)" and v111["miniDisplayInRing"] == "none" and v111["ringOffRem"] < v111["ringOffUsed"], v111
            assert v111["backBarSummary"] == "bar" and not v111["narrowOverflow"] and not v111["narrowItemOverflow"], v111
            assert "Bar summary" in v111["enItem4"] and "Rings" in v111["enItem4"] and not cjk_re.search(v111["enItem4"]), v111
            print("S0_BAR_DEFAULT_RING_TOGGLE_OK:", json.dumps(v111, ensure_ascii=False))

            # v1.2.0 E2E: Combo 1 (V1 2x2 quad layout, V4 clickable advice jump, R1 balance/unlimited/warn/hot, fx icon, zero daily-avg/ETA clutter!)
            v120 = page.evaluate(
                r"""async () => {
                  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
                  const now = new Date().toISOString();
                  const h = (hrs) => new Date(Date.now() + hrs * 3600000).toISOString();
                  const box = document.createElement('div');
                  box.style.width = '292px';
                  document.body.appendChild(box);
                  const provs = [
                    { instanceId: "codex", driver: "codex", enabled: true, displayName: "Codex", usageLimits: { checkedAt: now, windows: [{ id: "primary", kind: "weekly", label: "Weekly", usedPercent: 4, resetsAt: h(120) }] } },
                    { instanceId: "antigravity", driver: "antigravity", enabled: true, displayName: "Antigravity", usageLimits: { checkedAt: now, windows: [{ id: "gemini-5h", kind: "session", label: "Session", usedPercent: 78, resetsAt: h(2) }] } },
                    { instanceId: "fx", driver: "fx", enabled: true, displayName: "fx", usageLimits: { checkedAt: now, windows: [{ id: "fx_5h", kind: "session", label: "5 小时", usedPercent: 20, resetsAt: h(3) }] } },
                    { instanceId: "balances", driver: "balances", enabled: true, displayName: "余额", channels: [
                      { id: "bal:openrouter", brand: "openrouter", name: "OpenRouter", tag: "中转", windows: [{ id: "or_bal", kind: "other", label: "余额 $3.5", usedPercent: 0, resetsAt: null }] },
                      { id: "bal:deepseek", brand: "deepseek", name: "DeepSeek", tag: "中转", windows: [{ id: "ds_bal", kind: "other", label: "余额 ¥42.8", usedPercent: 0, resetsAt: null }] },
                      { id: "bal:unlim", brand: "relay", name: "UnlimPool", tag: "中转", windows: [{ id: "u_bal", kind: "other", label: "不限额", usedPercent: 0, resetsAt: null }] },
                    ], usageLimits: { checkedAt: now, windows: [] } },
                  ];
                  const highBurnHist = {
                    samples: [
                      [Date.now() - 3600000, [["codex", 3], ["antigravity", 72]]],
                      [Date.now() - 60000, [["codex", 4], ["antigravity", 78]]],
                    ],
                    relayBalances: { "openrouter": [[Date.now() - 172800000, 12.0], [Date.now() - 60000, 3.5]], "workbuddy-local": [[Date.now() - 172800000, 7723], [Date.now() - 60000, 5553]] },
                    relayStats: { "workbuddy-local": { avgDailyBurn: 1085.4, todayBurn: 320, spanDays: 2.1, latest: 5553 }, "openrouter": { avgDailyBurn: 4.2, todayBurn: 1.1, spanDays: 2.0, latest: 3.5 } },
                    relayMeta: { openrouter: { warnBelow: 5, hotBelow: 1 } },
                  };
                  const v = jadeMount(box, async () => {}, () => {}, { persist: false, open: false });
                  v.update(provs, [], null, { history: highBurnHist });
                  const sr = box.shadowRoot;
                  const quadCols = getComputedStyle(sr.querySelector('.bar-items')).getPropertyValue('--cols').trim();
                  const balTileText = sr.querySelectorAll('.item')[3]?.querySelector('.pct')?.textContent || '';
                  const balTileWarn = !!sr.querySelectorAll('.item')[3]?.querySelector('.pct.warn');
                  const fxSvgExists = !!sr.querySelectorAll('.item')[2]?.querySelector('.brand-svg');

                  // Single low-balance relay tile shows short "$3.5" instead of fake "100%"
                  const singleBox = document.createElement('div');
                  singleBox.style.width = '292px';
                  document.body.appendChild(singleBox);
                  const sv = jadeMount(singleBox, async () => {}, () => {}, { persist: false, open: false });
                  sv.update([{ instanceId: "or", driver: "openrouter", enabled: true, displayName: "OpenRouter", usageLimits: { checkedAt: now, windows: [{ id: "or_bal", kind: "other", label: "余额 $3.5", usedPercent: 0, resetsAt: null }] } }], [], null, { history: highBurnHist });
                  const singleTileText = singleBox.shadowRoot.querySelector('.item .pct')?.textContent || '';
                  const singleTileWarn = !!singleBox.shadowRoot.querySelector('.item .pct.warn');
                  sv.dispose(); singleBox.remove();

                  // Open details + check NO 日均/约可用/.bal-meta anywhere (including WorkBuddy high burn!)
                  const wbBox = document.createElement('div');
                  wbBox.style.width = '292px';
                  document.body.appendChild(wbBox);
                  const wbv = jadeMount(wbBox, async () => {}, () => {}, { persist: false, open: true });
                  wbv.update([
                    { instanceId: "codex", driver: "codex", enabled: true, displayName: "Codex", usageLimits: { checkedAt: now, windows: [{ id: "primary", kind: "weekly", label: "Weekly", usedPercent: 4, resetsAt: h(120) }] } },
                    { instanceId: "antigravity", driver: "antigravity", enabled: true, displayName: "Antigravity", usageLimits: { checkedAt: now, windows: [{ id: "gemini-5h", kind: "session", label: "Session", usedPercent: 78, resetsAt: h(2) }] } },
                    { instanceId: "dsh", driver: "dsh", enabled: true, displayName: "DSH", channels: [
                      { id: "dsh:workbuddy", brand: "workbuddy", name: "WorkBuddy", tag: "中转", windows: [{ id: "wb_bal", kind: "other", label: "余额 5553", usedPercent: 0, resetsAt: null }] },
                    ], usageLimits: { checkedAt: now, windows: [] } },
                  ], [], null, { history: highBurnHist });
                  const wbSr = wbBox.shadowRoot;
                  const detailsText = wbSr.querySelector('.body').textContent;
                  const detailsTitles = Array.from(wbSr.querySelectorAll('[title]')).map((e) => e.title).join(' ');
                  const balMetaCnt = wbSr.querySelectorAll('.bal-meta').length;
                  // Jump to Trends -> verify zero 日均/约可用 in trends AND clickable advice returns + selects Codex!
                  wbSr.querySelector('.menu-btn').click(); await wait(20);
                  Array.from(wbSr.querySelectorAll('.pop-item'))[0].click(); await wait(40);
                  const trendsText = wbSr.querySelector('.body').textContent;
                  const advBtn = wbSr.querySelector('button.advice.interactive');
                  const advTitle = advBtn?.querySelector('.advice-title')?.textContent || '';
                  advBtn?.click(); await wait(40);
                  const jumpedSelected = wbSr.querySelector('section.group.selected .group-name')?.textContent || '';
                  wbv.dispose(); wbBox.remove();

                  // Balances drawer check: unlimited label + warn class + zero 100%
                  v.setOpen(true); await wait(30);
                  const balDrawerText = sr.querySelector('.body').textContent;
                  const hasUnlim = !!sr.querySelector('.bal-val.unlim');
                  const hasBalWarn = !!sr.querySelector('.bal-val.warn');
                  v.dispose(); box.remove();

                  return {
                    quadCols, balTileText, balTileWarn, fxSvgExists,
                    singleTileText, singleTileWarn,
                    balMetaCnt,
                    hasAvgInDetails: /日均|约可用|Avg -|d left/.test(detailsText + ' ' + detailsTitles),
                    hasAvgInTrends: /日均|约可用|Avg -|d left/.test(trendsText),
                    advTitle, jumpedSelected, hasUnlim, hasBalWarn,
                    balDrawerHas100: balDrawerText.includes('100%'),
                  };
                }"""
            )
            assert v120["quadCols"] == "2" and v120["fxSvgExists"] is True, v120
            assert v120["balTileText"] == "3 源" and v120["balTileWarn"] is True, v120
            assert v120["singleTileText"] == "$3.5" and v120["singleTileWarn"] is True and "100%" not in v120["singleTileText"], v120
            assert v120["balMetaCnt"] == 0 and v120["hasAvgInDetails"] is False and v120["hasAvgInTrends"] is False, v120
            assert "Codex" in v120["advTitle"] and v120["jumpedSelected"] == "Codex", v120
            assert v120["hasUnlim"] is True and v120["hasBalWarn"] is True and v120["balDrawerHas100"] is False, v120
            print("V120_COMBO1_E2E_OK:", json.dumps(v120, ensure_ascii=False))
            # v1.3.0 E2E: L1 auto-language & manual toggle (zero CJK in EN), B1 budget ledger & spend-only, Q1 interactive Settings CRUD
            v130 = page.evaluate(
                r"""async ([t3xWebSrc]) => {
                  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
                  const now = new Date().toISOString();
                  const h = (hrs) => new Date(Date.now() + hrs * 3600000).toISOString();
                  const cjkRe = /[\u4e00-\u9fff]/;

                  // L1: Auto-follow <html lang> live + manual override via ⋯ index 5 + zero CJK across card/tooltips/popover/trends/errors
                  const prevLang = document.documentElement.lang;
                  document.documentElement.lang = 'en';
                  const langBox = document.createElement('div');
                  langBox.style.width = '292px';
                  document.body.appendChild(langBox);
                  const lv = jadeMount(langBox, async () => { throw new Error('boom'); }, () => {}, { persist: false, open: true });
                  const sampleProvs = [
                    { instanceId: "codex", driver: "codex", enabled: true, displayName: "Codex", plan: "官方 · Pro 200", official: true, usageLimits: { checkedAt: now, windows: [{ id: "primary", kind: "weekly", label: "Weekly", usedPercent: 12, resetsAt: h(90) }] } },
                    { instanceId: "antigravity", driver: "antigravity", enabled: true, displayName: "Antigravity", plan: "官方", official: true, usageLimits: { checkedAt: now, windows: [
                      { id: "gemini-5h", kind: "session", label: "Session", usedPercent: 38, windowDurationMins: 300, resetsAt: h(2) },
                      { id: "3p-5h", kind: "session", label: "Claude and GPT session", usedPercent: 10, windowDurationMins: 300, resetsAt: h(3) },
                    ] } },
                    { instanceId: "balances", driver: "balances", enabled: true, displayName: "余额", channels: [
                      { id: "budget:oa", brand: "relay", name: "OpenAI", tag: "中转", windows: [{ id: "budget_oa", kind: "other", label: "额度 $37.6/$50", usedPercent: 24.8, resetsAt: null }] },
                      { id: "budget:sp", brand: "relay", name: "Anthropic", tag: "中转", windows: [{ id: "spent_sp", kind: "other", label: "已花 $12.4", usedPercent: 0, resetsAt: null }] },
                    ], usageLimits: { checkedAt: now, windows: [] } },
                  ];
                  lv.update(sampleProvs, [], null, { history: window.__MOCK_HISTORY, showPace: true });
                  await wait(40);
                  const lSr = langBox.shadowRoot;
                  const autoEnTitle = lSr.querySelector('.bar-title')?.textContent || '';
                  const autoEnSpent = lSr.body?.textContent || lSr.querySelector('.body')?.textContent || '';
                  // Switch <html lang="zh-CN"> -> auto mode switches live to Chinese
                  document.documentElement.lang = 'zh-CN';
                  await wait(50);
                  const autoZhTitle = lSr.querySelector('.bar-title')?.textContent || '';
                  // Manual override via ⋯ menu index 5 -> switches to English even while <html lang="zh-CN">
                  lSr.querySelector('.menu-btn').click(); await wait(30);
                  const popItems = Array.from(lSr.querySelectorAll('.pop-item'));
                  const menuCount = popItems.length;
                  popItems[5].click(); await wait(50);
                  const forcedEnTitle = lSr.querySelector('.bar-title')?.textContent || '';
                  const allCardTitles = Array.from(lSr.querySelectorAll('[title]')).map((e) => e.title).join(' | ');
                  const allCardAria = Array.from(lSr.querySelectorAll('[aria-label]')).map((e) => e.getAttribute('aria-label') || '').join(' | ');
                  const forcedEnCardText = lSr.querySelector('.shell')?.textContent || '';
                  // Check EN popover text (menu stays open!)
                  const forcedEnMenuText = lSr.querySelector('.more-pop')?.textContent || '';
                  // Trigger refresh failure in EN mode to verify error bar has zero CJK
                  Array.from(lSr.querySelectorAll('.pop-item'))[2].click(); await wait(40);
                  const forcedEnErrText = lSr.querySelector('button.note.health-err')?.textContent || '';
                  // Open Trends in EN mode and check text + aria-label
                  if (!lSr.querySelector('.more-pop').matches(':popover-open')) lSr.querySelector('.menu-btn').click();
                  await wait(20);
                  Array.from(lSr.querySelectorAll('.pop-item'))[0].click(); await wait(40);
                  const forcedEnTrendsText = lSr.querySelector('.body')?.textContent || '';
                  const forcedEnTrendsAria = Array.from(lSr.querySelectorAll('[aria-label]')).map((e) => e.getAttribute('aria-label') || '').join(' | ');
                  // Restore auto via index 5 again (cycles EN -> ZH -> auto or EN -> auto)
                  if (!lSr.querySelector('.more-pop').matches(':popover-open')) lSr.querySelector('.menu-btn').click();
                  await wait(20);
                  Array.from(lSr.querySelectorAll('.pop-item'))[5].click(); await wait(30);
                  const afterToggle1 = lSr.querySelector('.bar-title')?.textContent || '';
                  lv.dispose(); langBox.remove();
                  document.documentElement.lang = prevLang || 'zh-CN';

                  // B1: Real host integration of applyBudgetLedgers with useUsage("30d") buckets ($50 - $12.4 = $37.6 + spend-only)
                  const bStorage = new Map();
                  let bSettingsComp = null, bAppComp = null;
                  const bStates = []; let bIdx = 0; let bRender = null; let bEffects = [];
                  const bReact = {
                    useState(init) { const i = bIdx++; if (!(i in bStates)) bStates[i] = typeof init === 'function' ? init() : init; return [bStates[i], (v) => { const nx = typeof v === 'function' ? v(bStates[i]) : v; if (nx !== bStates[i]) { bStates[i] = nx; queueMicrotask(() => bRender && bRender()); } }]; },
                    useReducer(r, init) { const i = bIdx++; if (!(i in bStates)) bStates[i] = init; return [bStates[i], (a) => { bStates[i] = r(bStates[i], a); queueMicrotask(() => bRender && bRender()); }]; },
                    useRef(init) { const i = bIdx++; if (!(i in bStates)) bStates[i] = { current: init }; return bStates[i]; },
                    useMemo(fn, deps) { const i = bIdx++; const prev = bStates[i]; if (!prev || !deps || !prev.deps || deps.length !== prev.deps.length || deps.some((d, k) => !Object.is(d, prev.deps[k]))) bStates[i] = { val: fn(), deps }; return bStates[i].val; },
                    useCallback(fn, deps) { return bReact.useMemo(() => fn, deps); },
                    useEffect(fn, deps) { const i = bIdx++; const prev = bStates[i]; if (!prev || !deps || !prev.deps || deps.length !== prev.deps.length || deps.some((d, k) => !Object.is(d, prev.deps[k]))) { bStates[i] = { deps, cleanup: prev && prev.cleanup }; bEffects.push(() => { if (typeof bStates[i].cleanup === 'function') try { bStates[i].cleanup(); } catch {} bStates[i].cleanup = fn(); }); } },
                  };
                  const budgetHist = {
                    ...window.__MOCK_HISTORY,
                    budgets: [
                      { id: "oa-b", label: "OpenAI", carrier: "balances", budgetTotal: 50, budgetProvider: "openai", unit: "$" },
                      { id: "sp-b", label: "SpendOnly", carrier: "standalone", budgetTotal: 0, budgetProvider: "all", unit: "$" },
                    ],
                  };
                  const bHost = {
                    React: bReact, h: (tag, props, ...c) => ({ tag, props: props || {}, children: c.flat() }),
                    t: (z) => z,
                    agent: {
                      useLimits: () => ({ groups: [{ id: "codex", driver: "codex", name: "Codex", windows: [{ id: "weekly:primary", kind: "weekly", label: "每周", usedPercent: 10, remainingPercent: 90, accounts: [{ id: "a1", name: "Codex", usedPercent: 10, remainingPercent: 90, resetsAt: h(90) }] }] }], notices: [] }),
                      useUsage: (rng) => rng === "30d" ? { status: "ready", summary: { buckets: [{ day: "2026-12-29", provider: "openai", costUsd: 12.4 }] } } : null,
                    },
                    server: { call: async (n) => n === "history" ? budgetHist : (n === "health" ? budgetHist.health : null) },
                    storage: { get: (k, fb) => bStorage.has(k) ? bStorage.get(k) : fb, set: (k, v) => bStorage.set(k, v), subscribe: () => () => {} },
                    register: (s, comp) => { if (s === "app") bAppComp = comp; return () => {}; },
                    settings: (comp) => { bSettingsComp = comp; },
                  };
                  const bDispose = new Function("host", '"use strict";\n' + t3xWebSrc)(bHost);
                  bRender = () => { bIdx = 0; bEffects = []; if (bAppComp) { const v = bAppComp(); if (v && typeof v.tag === "function") v.tag(v.props); } for (const ef of bEffects) ef(); };
                  bRender();
                  await wait(120);
                  const bOpenSR = document.querySelector('[data-thread-details-card="open"] [data-t3x-quota-slot="details"]').firstElementChild.shadowRoot;
                  if (bOpenSR.querySelector('.shell').dataset.open !== "true") {
                    bOpenSR.querySelector('.chev-btn').click();
                    await wait(40);
                  }
                  const bCardTxt = bOpenSR.querySelector('.body')?.textContent || '';
                  const bTileSpendTxt = Array.from(bOpenSR.querySelectorAll('.item')).find((el) => el.textContent.includes('SpendOnly'))?.querySelector('.pct')?.textContent || '';
                  const bTileSpendHot = !!Array.from(bOpenSR.querySelectorAll('.item')).find((el) => el.textContent.includes('SpendOnly'))?.querySelector('.pct.warn, .pct.hot');
                  bDispose();
                  for (const s of bStates) if (s && typeof s.cleanup === 'function') try { s.cleanup(); } catch {}

                  // Q1: Interactive real DOM mount of QuotaSettings -> click 添加 -> select budget -> fill -> 测试 -> 保存 -> 扫描 -> 导入 -> 删除
                  const sHostRoot = document.createElement('div');
                  sHostRoot.id = 'q1-settings-root';
                  document.body.appendChild(sHostRoot);
                  const sStore = new Map(), sSubs = new Map(), sRelays = [];
                  const sStates = []; let sIdx = 0; let sFx = []; let sRender = null; let sComp = null;
                  const sReact = {
                    useState(init) { const i = sIdx++; if (!(i in sStates)) sStates[i] = typeof init === 'function' ? init() : init; return [sStates[i], (v) => { const nx = typeof v === 'function' ? v(sStates[i]) : v; if (nx !== sStates[i]) { sStates[i] = nx; queueMicrotask(() => sRender && sRender()); } }]; },
                    useReducer(r, init) { const i = sIdx++; if (!(i in sStates)) sStates[i] = init; return [sStates[i], (a) => { sStates[i] = r(sStates[i], a); queueMicrotask(() => sRender && sRender()); }]; },
                    useRef(init) { const i = sIdx++; if (!(i in sStates)) sStates[i] = { current: init }; return sStates[i]; },
                    useMemo(fn, deps) { const i = sIdx++; const prev = sStates[i]; if (!prev || !deps || !prev.deps || deps.length !== prev.deps.length || deps.some((d, k) => !Object.is(d, prev.deps[k]))) sStates[i] = { val: fn(), deps }; return sStates[i].val; },
                    useCallback(fn, deps) { return sReact.useMemo(() => fn, deps); },
                    useEffect(fn, deps) { const i = sIdx++; const prev = sStates[i]; if (!prev || !deps || !prev.deps || deps.length !== prev.deps.length || deps.some((d, k) => !Object.is(d, prev.deps[k]))) { sStates[i] = { deps, cleanup: prev && prev.cleanup }; sFx.push(() => { if (typeof sStates[i].cleanup === 'function') try { sStates[i].cleanup(); } catch {} sStates[i].cleanup = fn(); }); } },
                  };
                  const sRpcCalls = [];
                  const sHost = {
                    React: sReact, h: (tag, props, ...c) => ({ tag, props: props || {}, children: c.flat(Infinity).filter((x) => x !== null && x !== undefined && x !== false && x !== true) }),
                    t: (z, e) => document.documentElement.lang === 'en' ? e : z,
                    agent: { useLimits: () => ({ groups: [], notices: [] }), useUsage: () => null },
                    server: {
                      call: async (name, p) => {
                        sRpcCalls.push(name);
                        if (name === 'health') return window.__MOCK_HISTORY.health;
                        if (name === 'history') return window.__MOCK_HISTORY;
                        if (name === 'relaysList') return { relays: [...sRelays], config: { copilotProbe: true } };
                        if (name === 'relayTest') return { ok: true, message: '本地预算账本已就绪', messageEn: 'Local budget ledger ready' };
                        if (name === 'relaySave') {
                          const slug = (p.id || p.label || 'budget').toLowerCase().replace(/[^a-z0-9_-]+/g, '-');
                          const item = { ...p, slug, host: 'local', hasSecret: false };
                          const idx = sRelays.findIndex((r) => r.slug === slug);
                          if (idx >= 0) sRelays[idx] = item; else sRelays.push(item);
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
                      set: (k, v) => { sStore.set(k, v); const s = sSubs.get(k); if (s) for (const fn of s) fn(v); },
                      subscribe: (k, fn) => { let s = sSubs.get(k); if (!s) { s = new Set(); sSubs.set(k, s); } s.add(fn); return () => s.delete(fn); },
                    },
                    register: () => () => {},
                    settings: (comp) => { sComp = comp; },
                  };
                  const sDispose = new Function("host", '"use strict";\n' + t3xWebSrc)(sHost);
                  const toDom = (vn) => {
                    if (vn === null || vn === undefined || typeof vn === 'boolean') return document.createTextNode('');
                    if (typeof vn === 'string' || typeof vn === 'number') return document.createTextNode(String(vn));
                    if (Array.isArray(vn)) { const f = document.createDocumentFragment(); vn.forEach((x) => f.appendChild(toDom(x))); return f; }
                    if (typeof vn.tag === 'function') return toDom(vn.tag({ ...(vn.props || {}), children: vn.children }));
                    const el = document.createElement(vn.tag);
                    for (const [k, v] of Object.entries(vn.props || {})) {
                      if (k === 'key' || k === 'children' || v === undefined || v === null) continue;
                      if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
                      else if (k === 'value') el.value = String(v);
                      else if (k === 'checked') el.checked = !!v;
                      else if (k === 'disabled') { if (v) el.setAttribute('disabled', ''); }
                      else if (k.startsWith('on') && typeof v === 'function') {
                        const evName = k.slice(2).toLowerCase();
                        el.addEventListener(evName, v);
                        if (evName === 'change' && vn.tag === 'input' && (vn.props.type || 'text') !== 'checkbox') el.addEventListener('input', v);
                      }
                      else el.setAttribute(k, String(v));
                    }
                    for (const ch of vn.children || []) el.appendChild(toDom(ch));
                    // Ensure <select> reflects controlled value after options are appended
                    if (vn.tag === 'select' && vn.props && vn.props.value !== undefined) el.value = String(vn.props.value);
                    return el;
                  };
                  const uiMock = {
                    Section: ({ title, children }) => sHost.h('section', { style: { marginBottom: '12px' } }, sHost.h('h3', { style: { fontSize: '12px', margin: '0 0 6px' } }, title), ...(Array.isArray(children) ? children : [children])),
                    Row: ({ title, description, control }) => sHost.h('div', { className: 'row', style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', padding: '6px 0' } }, sHost.h('div', null, sHost.h('div', null, title), sHost.h('div', { style: { fontSize: '11px', opacity: 0.7 } }, description)), control),
                    Switch: ({ checked, onCheckedChange }) => sHost.h('input', { type: 'checkbox', checked, onChange: (e) => onCheckedChange(!!e.target.checked) }),
                  };
                  sRender = () => { sIdx = 0; sFx = []; sHostRoot.replaceChildren(toDom(sComp({ ui: uiMock }))); for (const ef of sFx) ef(); };
                  sRender();
                  await wait(40);
                  const findBtn = (txt) => Array.from(sHostRoot.querySelectorAll('button')).find((b) => b.textContent.trim() === txt);
                  findBtn('添加').click(); await wait(30);
                  const protoSel = sHostRoot.querySelector('select[style*="100%"]') || sHostRoot.querySelectorAll('select')[1];
                  protoSel.value = 'budget'; protoSel.dispatchEvent(new Event('change')); await wait(30);
                  const labelInp = sHostRoot.querySelector('input[placeholder*="预算"], input[placeholder*="OpenRouter"]');
                  labelInp.value = 'OpenAI Budget'; labelInp.dispatchEvent(new Event('input')); await wait(20);
                  findBtn('测试').click(); await wait(40);
                  const msgAfterTest = sHostRoot.querySelector('[role="status"]')?.textContent || '';
                  findBtn('保存').click(); await wait(50);
                  const savedVisible = sHostRoot.textContent.includes('OpenAI Budget');
                  findBtn('扫描').click(); await wait(40);
                  const scanVisible = sHostRoot.textContent.includes('OpenRouter Scan');
                  findBtn('导入').click(); await wait(30);
                  const importOpened = !!sHostRoot.querySelector('input[placeholder*="api.example.com"]');
                  findBtn('取消').click(); await wait(30);
                  findBtn('删除').click(); await wait(40);
                  const deletedGone = !sHostRoot.textContent.includes('OpenAI Budget');
                  // Verify Settings English mode has zero CJK (outside native language picker option "简体中文")
                  sStore.set('langPref', 'en');
                  for (const fn of sSubs.get('langPref') || []) fn('en');
                  await wait(40);
                  const sEnText = (sHostRoot.textContent || '').replace(/简体中文/g, '');
                  const sEnStatus = sHostRoot.querySelector('[role="status"]')?.textContent || '';
                  sDispose();
                  sHostRoot.remove();

                  return {
                    l1: {
                      autoEnTitle, autoEnSpentOk: autoEnSpent.includes('Spent $12.4'),
                      autoZhTitle, menuCount, forcedEnTitle, afterToggle1,
                      forcedEnErrText,
                      cjkCard: cjkRe.test(forcedEnCardText),
                      cjkTitles: cjkRe.test(allCardTitles),
                      cjkAria: cjkRe.test(allCardAria),
                      cjkMenu: cjkRe.test(forcedEnMenuText),
                      cjkErr: cjkRe.test(forcedEnErrText),
                      cjkTrends: cjkRe.test(forcedEnTrendsText),
                      cjkTrendsAria: cjkRe.test(forcedEnTrendsAria),
                    },
                    b1: {
                      hasBudgetPair: bCardTxt.includes('$37.6/$50'),
                      hasSpendOnly: bCardTxt.includes('已花 $12.4'),
                      spendNo100: !bCardTxt.includes('100%'),
                      bTileSpendTxt, bTileSpendHot,
                    },
                    q1: { msgAfterTest, savedVisible, scanVisible, importOpened, deletedGone, sEnNoCjk: !cjkRe.test(sEnText), sEnStatus, rpcs: [...new Set(sRpcCalls)] },
                  };
                }""",
                [t3x_web_js],
            )
            l1, b1, q1 = v130["l1"], v130["b1"], v130["q1"]
            assert l1["autoEnTitle"] == "Quota" and l1["autoEnSpentOk"] is True and l1["autoZhTitle"] == "额度", l1
            assert l1["menuCount"] == 6 and l1["forcedEnTitle"] == "Quota" and l1["afterToggle1"] != "", l1
            assert not any((l1["cjkCard"], l1["cjkTitles"], l1["cjkAria"], l1["cjkMenu"], l1["cjkErr"], l1["cjkTrends"], l1["cjkTrendsAria"])), l1
            assert b1["hasBudgetPair"] is True and b1["hasSpendOnly"] is True and b1["spendNo100"] is True and b1["bTileSpendTxt"] == "$12.4" and b1["bTileSpendHot"] is False, b1
            assert q1["savedVisible"] is True and q1["scanVisible"] is True and q1["importOpened"] is True and q1["deletedGone"] is True and q1["sEnNoCjk"] is True, q1
            assert "就绪" in q1["msgAfterTest"], q1
            print("V130_FULL_SUITE_E2E_OK:", json.dumps(v130, ensure_ascii=False))
            assert not console_errors, console_errors
            ctx.close()

            if save_shots:
                SHOT_DIR.mkdir(parents=True, exist_ok=True)
                for theme in ("light", "dark"):
                    sctx = browser.new_context(viewport={"width": 660, "height": 960}, device_scale_factor=2)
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
                              { id: "gemini-5h", kind: "session", label: "Session", usedPercent: 26, windowDurationMins: 300, resetsAt: m(210), pace: "on", timeLeftPercent: 70 },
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
                          jadeMount(makeMount(), async () => {}, () => {}, { persist: false, open: false }).update(provs, [], null, { history: window.__MOCK_HISTORY, showPace: true, hideZero: true });
                          const openEl = makeMount();
                          jadeMount(openEl, async () => {}, () => {}, { persist: false, open: true }).update(provs, [], null, { history: window.__MOCK_HISTORY, showPace: true, hideZero: true, health: { ok: false, stale: true, staleFallback: ["antigravity", "codex"] } });
                        }"""
                    )
                    # Show collapsed card (left) + open card (middle) + expanded calm extra pool (right)
                    sp.evaluate(
                        r"""() => {
                          const root = document.getElementById("shot-root");
                          const now = new Date().toISOString();
                          const h = (hrs) => new Date(Date.now() + hrs * 3600000).toISOString();
                          const m = (mins) => new Date(Date.now() + mins * 60000).toISOString();
                          const provs = [
                            { instanceId: "codex", driver: "codex", enabled: true, displayName: "Codex", plan: "官方 · Pro 200", official: true, usageLimits: { checkedAt: now, windows: [{ id: "primary", kind: "weekly", label: "Weekly", usedPercent: 2, resetsAt: h(168) }] } },
                            { instanceId: "antigravity", driver: "antigravity", enabled: true, displayName: "Antigravity", plan: "官方", official: true, usageLimits: { checkedAt: now, windows: [
                              { id: "gemini-5h", kind: "session", label: "Session", usedPercent: 26, windowDurationMins: 300, resetsAt: m(210), pace: "on", timeLeftPercent: 70 },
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
                          c.innerHTML = '<div class="proj-head"><span>agent工作区</span><span style="opacity:.55;font-weight:400">main</span></div><div class="meta-row"><span>本地工作副本</span><span>D:\\agent工作区</span></div><div class="mount"></div>';
                          root.appendChild(c);
                          const mt = c.querySelector(".mount");
                          jadeMount(mt, async () => {}, () => {}, { persist: false, open: true }).update(provs, [], null, { history: window.__MOCK_HISTORY, showPace: true, hideZero: true });
                          mt.shadowRoot.querySelector('.aux-toggle-btn').click();
                        }"""
                    )
                    sp.wait_for_timeout(180)
                    bb = sp.evaluate("() => { const r = document.body.getBoundingClientRect(); return { width: Math.ceil(r.width), height: Math.ceil(r.height) }; }")
                    sp.set_viewport_size({"width": max(940, bb["width"] + 4), "height": max(320, bb["height"] + 4)})
                    sp.wait_for_timeout(80)
                    sp.screenshot(path=str(SHOT_DIR / f"card-{theme}.png"), full_page=True)

                    # Popover screenshot (clean card + open ⋯ popover)
                    sp.set_viewport_size({"width": 360, "height": 540})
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
                              { id: "gemini-5h", kind: "session", label: "Session", usedPercent: 26, windowDurationMins: 300, resetsAt: m(210), pace: "on", timeLeftPercent: 70 },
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
                          jadeMount(mt, async () => {}, () => {}, { persist: false, open: true }).update(provs, [], null, { history: window.__MOCK_HISTORY, showPace: true, hideZero: true });
                          mt.shadowRoot.querySelector('.menu-btn').click();
                        }"""
                    )
                    sp.wait_for_timeout(200)
                    sp.screenshot(path=str(SHOT_DIR / f"popover-{theme}.png"), full_page=True)

                    sp.evaluate(
                        r"""async () => {
                          const root = document.getElementById("shot-root");
                          root.innerHTML = "";
                          const now = new Date().toISOString();
                          const h = (hrs) => new Date(Date.now() + hrs * 3600000).toISOString();
                          const m = (mins) => new Date(Date.now() + mins * 60000).toISOString();
                          const provs = [
                            { instanceId: "codex", driver: "codex", enabled: true, displayName: "Codex", plan: "官方 · Pro 200", official: true, usageLimits: { checkedAt: now, windows: [{ id: "primary", kind: "weekly", label: "Weekly", usedPercent: 12, resetsAt: h(108) }] } },
                            { instanceId: "antigravity", driver: "antigravity", enabled: true, displayName: "Antigravity", plan: "官方", official: true, usageLimits: { checkedAt: now, windows: [
                              { id: "gemini-5h", kind: "session", label: "Session", usedPercent: 76, windowDurationMins: 300, resetsAt: m(90), pace: "ahead", timeLeftPercent: 30 },
                              { id: "gemini-weekly", kind: "weekly", label: "Weekly", usedPercent: 18, windowDurationMins: 10080, resetsAt: h(140) },
                              { id: "3p-5h", kind: "session", label: "Claude and GPT session", usedPercent: 0, windowDurationMins: 300, resetsAt: null },
                              { id: "3p-weekly", kind: "weekly", label: "Claude and GPT weekly", usedPercent: 0, windowDurationMins: 10080, resetsAt: null },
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
                          jadeMount(mt, async () => {}, () => {}, { persist: false, open: true }).update(provs, [], null, { history: window.__MOCK_HISTORY, showPace: true, hideZero: true });
                          mt.shadowRoot.querySelector('.menu-btn').click();
                          await new Promise((r) => setTimeout(r, 40));
                          Array.from(mt.shadowRoot.querySelectorAll('.pop-item'))[0].click();
                        }"""
                    )
                    sp.wait_for_timeout(180)
                    bb2 = sp.evaluate("() => { const r = document.body.getBoundingClientRect(); return { width: Math.ceil(r.width), height: Math.ceil(r.height) }; }")
                    sp.set_viewport_size({"width": max(320, bb2["width"] + 4), "height": max(420, bb2["height"] + 4)})
                    sp.wait_for_timeout(80)
                    sp.screenshot(path=str(SHOT_DIR / f"analysis-{theme}.png"), full_page=True)
                    sctx.close()

                # English dual-theme showcase screenshot (light + dark cards side-by-side)
                en_ctx = browser.new_context(viewport={"width": 660, "height": 540}, device_scale_factor=2)
                en_p = en_ctx.new_page()
                en_p.set_content(SHOT_HTML.replace("lang=\"zh-CN\"", "lang=\"en\""))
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
                          c.style.background = "#19191e";
                          c.style.color = "#f4f3f8";
                          c.style.borderColor = "rgba(255,255,255,0.09)";
                        }
                        c.innerHTML = '<div class="proj-head"><span>workspace</span><span style="opacity:.55;font-weight:400">main</span></div><div class="meta-row"><span>Local checkout</span><span>~/workspace</span></div><div class="mount"></div>';
                        root.appendChild(c);
                        const mt = c.querySelector(".mount");
                        const v = jadeMount(mt, async () => {}, () => {}, { persist: false, open: true, t: (_z, e) => e });
                        v.update(provs, [], null, { history: window.__MOCK_HISTORY, hideZero: true });
                        if (mode === "dark") mt.shadowRoot.querySelector('.aux-toggle-btn').click();
                      }
                    }"""
                )
                en_p.wait_for_timeout(180)
                ebb = en_p.evaluate("() => { const r = document.body.getBoundingClientRect(); return { width: Math.ceil(r.width), height: Math.ceil(r.height) }; }")
                en_p.set_viewport_size({"width": max(640, ebb["width"] + 4), "height": max(380, ebb["height"] + 4)})
                en_p.wait_for_timeout(60)
                en_p.screenshot(path=str(SHOT_DIR / "showcase-en.png"), full_page=True)
                en_ctx.close()

                # Q1 Settings showcase screenshot (clean light panel with saved relay + budget ledger form open)
                set_ctx = browser.new_context(viewport={"width": 660, "height": 740}, device_scale_factor=2)
                set_p = set_ctx.new_page()
                set_p.set_content(SHOT_HTML.replace("lang=\"zh-CN\"", "lang=\"zh-CN\""))
                set_p.add_script_tag(content=mock_js())
                set_p.add_script_tag(content=quota_js)
                set_p.evaluate(
                    r"""async ([t3xWebSrc]) => {
                      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
                      const root = document.getElementById("shot-root");
                      root.innerHTML = "";
                      root.style.display = "block";
                      const panel = document.createElement("div");
                      panel.className = "card";
                      panel.style.width = "580px";
                      panel.style.padding = "18px 20px";
                      root.appendChild(panel);
                      const sStore = new Map(), sSubs = new Map();
                      const sRelays = [
                        { slug: "openrouter", label: "OpenRouter", protocol: "openrouter", host: "openrouter.ai", carrier: "balances", apiKeyEnv: "OPENROUTER_API_KEY", hasSecret: true, unit: "$" },
                        { slug: "openai-budget", label: "OpenAI Budget", protocol: "budget", host: "local", carrier: "balances", budgetTotal: 50, budgetProvider: "openai", unit: "$" },
                      ];
                      const sStates = []; let sIdx = 0; let sFx = []; let sRender = null; let sComp = null;
                      const sReact = {
                        useState(init) { const i = sIdx++; if (!(i in sStates)) sStates[i] = typeof init === 'function' ? init() : init; return [sStates[i], (v) => { const nx = typeof v === 'function' ? v(sStates[i]) : v; if (nx !== sStates[i]) { sStates[i] = nx; queueMicrotask(() => sRender && sRender()); } }]; },
                        useReducer(r, init) { const i = sIdx++; if (!(i in sStates)) sStates[i] = init; return [sStates[i], (a) => { sStates[i] = r(sStates[i], a); queueMicrotask(() => sRender && sRender()); }]; },
                        useRef(init) { const i = sIdx++; if (!(i in sStates)) sStates[i] = { current: init }; return sStates[i]; },
                        useMemo(fn, deps) { const i = sIdx++; const prev = sStates[i]; if (!prev || !deps || !prev.deps || deps.length !== prev.deps.length || deps.some((d, k) => !Object.is(d, prev.deps[k]))) sStates[i] = { val: fn(), deps }; return sStates[i].val; },
                        useCallback(fn, deps) { return sReact.useMemo(() => fn, deps); },
                        useEffect(fn, deps) { const i = sIdx++; const prev = sStates[i]; if (!prev || !deps || !prev.deps || deps.length !== prev.deps.length || deps.some((d, k) => !Object.is(d, prev.deps[k]))) { sStates[i] = { deps, cleanup: prev && prev.cleanup }; sFx.push(() => { if (typeof sStates[i].cleanup === 'function') try { sStates[i].cleanup(); } catch {} sStates[i].cleanup = fn(); }); } },
                      };
                      const sHost = {
                        React: sReact, h: (tag, props, ...c) => ({ tag, props: props || {}, children: c.flat(Infinity).filter((x) => x !== null && x !== undefined && x !== false && x !== true) }),
                        t: (z) => z,
                        agent: { useLimits: () => ({ groups: [], notices: [] }), useUsage: () => null },
                        server: {
                          call: async (name) => {
                            if (name === 'health') return window.__MOCK_HISTORY.health;
                            if (name === 'history') return window.__MOCK_HISTORY;
                            if (name === 'relaysList') return { relays: [...sRelays], config: { copilotProbe: true } };
                            if (name === 'relayTest') return { ok: true, message: '在线 · 余额 $18.5' };
                            return { ok: true };
                          },
                        },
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
                          else if (k === 'value') el.value = String(v);
                          else if (k === 'checked') el.checked = !!v;
                          else if (k === 'disabled') { if (v) el.setAttribute('disabled', ''); }
                          else if (k.startsWith('on') && typeof v === 'function') {
                        const evName = k.slice(2).toLowerCase();
                        el.addEventListener(evName, v);
                        if (evName === 'change' && vn.tag === 'input' && (vn.props.type || 'text') !== 'checkbox') el.addEventListener('input', v);
                      }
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
                      sRender();
                      await wait(60);
                      Array.from(panel.querySelectorAll('button')).find((b) => b.textContent.trim() === '添加').click();
                      await wait(50);
                      Array.from(panel.querySelectorAll('button')).find((b) => b.textContent.trim() === '测试').click();
                      await wait(50);
                    }""",
                    [t3x_web_js],
                )
                set_p.wait_for_timeout(120)
                sbb = set_p.evaluate("() => { const r = document.body.getBoundingClientRect(); return { width: Math.ceil(r.width), height: Math.ceil(r.height) }; }")
                set_p.set_viewport_size({"width": max(620, sbb["width"] + 4), "height": max(460, sbb["height"] + 4)})
                set_p.wait_for_timeout(60)
                set_p.screenshot(path=str(SHOT_DIR / "settings-showcase.png"), full_page=True)
                set_ctx.close()
        finally:
            browser.close()
    print("ALL_100_UI_E2E_OK" + ("_WITH_SCREENSHOTS" if save_shots else ""))
    return 0


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--screenshots", action="store_true")
    raise SystemExit(run_tests(ap.parse_args().screenshots))
