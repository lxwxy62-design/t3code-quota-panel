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

                  const tiles = Array.from(closedSR.querySelectorAll('.item')).map((el) => ({ name: el.querySelector('.name')?.textContent, pct: el.querySelector('.pct')?.textContent }));
                  const agyGrp = Array.from(openSR.querySelectorAll('section.group'))[1];
                  const agySubHeads = agyGrp.querySelectorAll('.sub-head').length;
                  const agyPaceNotes = Array.from(agyGrp.querySelectorAll('.pace-note')).map((n) => n.textContent);
                  const auxBtn = agyGrp.querySelector('.sub-aux');
                  const auxCollapsed = { text: auxBtn?.textContent || "", expanded: auxBtn?.getAttribute('aria-expanded'), lines: agyGrp.querySelectorAll('.sub-aux-body .line').length };
                  auxBtn.click(); await wait(40);
                  const agyGrpExp = Array.from(openSR.querySelectorAll('section.group'))[1];
                  const auxExpandedLines = agyGrpExp.querySelectorAll('.sub-aux-body .line').length;
                  agyGrpExp.querySelector('.sub-aux').click(); await wait(40);

                  const dshGrp = Array.from(openSR.querySelectorAll('section.group'))[2];
                  const hasSubTree = !!dshGrp.querySelector('.sub-tree');
                  const balRow = dshGrp.querySelector('.bal-row');
                  const balInfo = {
                    val: balRow?.querySelector('.bal-val')?.textContent,
                    unit: balRow?.querySelector('.bal-unit')?.textContent,
                    tag: balRow?.querySelector('.sub-tag')?.textContent,
                    tracksInBalRow: balRow ? balRow.querySelectorAll('.track').length : -1,
                  };
                  const trackHeight = parseFloat(getComputedStyle(openSR.querySelector('.track')).height);
                  const healthDotOk = !!openSR.querySelector('.health-dot.ok') && !openSR.querySelector('.health-dot').hidden;
                  const settingsRowKeys = runHost.getSettingsRows().map((r) => r.key);

                  // Trend chart follows Remaining (default) -> flip to Used
                  openSR.querySelector('.tools .mode-btn').click(); await wait(60);
                  const trendCaptionRem = openSR.querySelector('.trend-caption')?.textContent || "";
                  const trendNoteRem = openSR.querySelector('.series .note')?.textContent || "";
                  openSR.querySelector('.mode-flip').click(); await wait(60);
                  const trendCaptionUsed = openSR.querySelector('.trend-caption')?.textContent || "";
                  const trendNoteUsed = openSR.querySelector('.series .note')?.textContent || "";
                  openSR.querySelector('.mode-flip').click(); await wait(40);
                  openSR.querySelector('.tools .mode-btn').click(); await wait(40);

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
                  const dshRect = dshManyExp.getBoundingClientRect();
                  const anyTagClipped = Array.from(dshManyExp.querySelectorAll('.sub-tag')).some((t) => t.getBoundingClientRect().right > dshRect.right + 1.5);
                  const hasBanned = closedSR.textContent.includes("\u53cd\u4ee3") || openSR.textContent.includes("\u53cd\u4ee3");

                  disposeFn();
                  runHost.cleanup();

                  // Full English i18n check (ZERO CJK characters in rendered UI!)
                  const enBox = document.createElement('div');
                  document.body.appendChild(enBox);
                  const enView = jadeMount(enBox, async () => {}, () => {}, { persist: false, open: true, hideSettingsBtn: true, t: (_z, e) => e });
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
                  ], [], null, { history: window.__MOCK_HISTORY, showPace: true, hideZero: true });
                  const enTextCard = enBox.shadowRoot.textContent;
                  enBox.shadowRoot.querySelector('.tools .mode-btn').click();
                  const enTextAnalysis = enBox.shadowRoot.textContent;
                  enView.dispose();
                  enBox.remove();

                  return {
                    tiles, agySubHeads, agyPaceNotes, auxCollapsed, auxExpandedLines,
                    hasSubTree, balInfo, trackHeight, healthDotOk, settingsRowKeys,
                    trendCaptionRem, trendNoteRem, trendCaptionUsed, trendNoteUsed,
                    collapsedChCount, moreBtnText, expandedChCount, manyNames, anyTagClipped, hasBanned,
                    enTextCard, enTextAnalysis,
                  };
                }""",
                [t3x_web_js],
            )
            print("UI_050:", json.dumps({k: v for k, v in res.items() if not k.startswith("enText")}, ensure_ascii=False, indent=2))
            assert [t["pct"] for t in res["tiles"]] == ["88%", "62%", "87%"], res["tiles"]
            assert res["agySubHeads"] == 0, "Redundant Gemini sub-header should be removed"
            assert res["agyPaceNotes"] == [], f"Bogus weekly ETA leaked: {res['agyPaceNotes']}"
            assert res["auxCollapsed"]["expanded"] == "false" and res["auxCollapsed"]["lines"] == 0
            assert "100% 未消耗" in res["auxCollapsed"]["text"], res["auxCollapsed"]
            assert res["auxExpandedLines"] == 2
            assert res["hasSubTree"] is True
            assert res["balInfo"] == {"val": "5,553", "unit": "积分", "tag": "中转", "tracksInBalRow": 0}, res["balInfo"]
            assert abs(res["trackHeight"] - 4.0) <= 0.2, res["trackHeight"]
            assert res["healthDotOk"] is True
            assert "health" in res["settingsRowKeys"], res["settingsRowKeys"]
            assert "剩余" in res["trendCaptionRem"] and "最低剩余" in res["trendNoteRem"], (res["trendCaptionRem"], res["trendNoteRem"])
            assert "已用" in res["trendCaptionUsed"] and "峰值" in res["trendNoteUsed"], (res["trendCaptionUsed"], res["trendNoteUsed"])
            assert res["collapsedChCount"] == 4 and "2" in res["moreBtnText"]
            assert res["expandedChCount"] == 6 and not res["anyTagClipped"]
            assert "OpenRouter 备用" in res["manyNames"] and "星火 DeepSeek 中转" in res["manyNames"]
            assert not res["hasBanned"]
            # Check zero CJK in English mode
            cjk_re = re.compile(r"[\u4e00-\u9fff]")
            assert not cjk_re.search(res["enTextCard"]), f"CJK leaked in EN card: {res['enTextCard']}"
            assert not cjk_re.search(res["enTextAnalysis"]), f"CJK leaked in EN analysis: {res['enTextAnalysis']}"
            assert "Official" in res["enTextCard"] and "Extra" in res["enTextCard"] and "pts" in res["enTextCard"] and "Left" in res["enTextCard"]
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
                            { instanceId: "codex", driver: "codex", enabled: true, displayName: "Codex", plan: "官方 · Pro 200", official: true, usageLimits: { checkedAt: now, windows: [{ id: "primary", kind: "weekly", label: "Weekly", usedPercent: 12, resetsAt: h(108) }] } },
                            { instanceId: "antigravity", driver: "antigravity", enabled: true, displayName: "Antigravity", plan: "官方", official: true, usageLimits: { checkedAt: now, windows: [
                              { id: "gemini-5h", kind: "session", label: "Session", usedPercent: 38, windowDurationMins: 300, resetsAt: m(62), pace: "on", timeLeftPercent: 21 },
                              { id: "gemini-weekly", kind: "weekly", label: "Weekly", usedPercent: 10, windowDurationMins: 10080, resetsAt: h(164) },
                              { id: "3p-5h", kind: "session", label: "Claude and GPT session", usedPercent: 0, windowDurationMins: 300, resetsAt: null },
                              { id: "3p-weekly", kind: "weekly", label: "Claude and GPT weekly", usedPercent: 0, windowDurationMins: 10080, resetsAt: null },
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
                          jadeMount(makeMount(), async () => {}, () => {}, { persist: false, open: false, hideSettingsBtn: true }).update(provs, [], null, { history: window.__MOCK_HISTORY, showPace: true, hideZero: true });
                          jadeMount(makeMount(), async () => {}, () => {}, { persist: false, open: true, hideSettingsBtn: true }).update(provs, [], null, { history: window.__MOCK_HISTORY, showPace: true, hideZero: true });
                        }"""
                    )
                    sp.wait_for_timeout(180)
                    bb = sp.evaluate("() => { const r = document.body.getBoundingClientRect(); return { width: Math.ceil(r.width), height: Math.ceil(r.height) }; }")
                    sp.set_viewport_size({"width": max(620, bb["width"] + 4), "height": max(320, bb["height"] + 4)})
                    sp.wait_for_timeout(80)
                    sp.screenshot(path=str(SHOT_DIR / f"card-{theme}.png"), full_page=True)

                    sp.evaluate(
                        r"""() => {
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
                          jadeMount(mt, async () => {}, () => {}, { persist: false, open: true, hideSettingsBtn: true }).update(provs, [], null, { history: window.__MOCK_HISTORY, showPace: true, hideZero: true });
                          mt.shadowRoot.querySelector('.tools .mode-btn').click();
                        }"""
                    )
                    sp.wait_for_timeout(180)
                    bb2 = sp.evaluate("() => { const r = document.body.getBoundingClientRect(); return { width: Math.ceil(r.width), height: Math.ceil(r.height) }; }")
                    sp.set_viewport_size({"width": max(320, bb2["width"] + 4), "height": max(420, bb2["height"] + 4)})
                    sp.wait_for_timeout(80)
                    sp.screenshot(path=str(SHOT_DIR / f"analysis-{theme}.png"), full_page=True)
                    sctx.close()
        finally:
            browser.close()
    print("ALL_050_UI_E2E_OK" + ("_WITH_SCREENSHOTS" if save_shots else ""))
    return 0


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--screenshots", action="store_true")
    raise SystemExit(run_tests(ap.parse_args().screenshots))
