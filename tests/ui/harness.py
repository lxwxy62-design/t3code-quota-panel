"""Shared HTML harnesses and deterministic mock data for T3X UI E2E tests."""
from __future__ import annotations

HARNESS_HTML = r"""<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<style>
  :root { --bg:#f6f5f2; --card:#ffffff; --fg:#2c2924; --sub:#686058; --edge:rgba(23,19,10,0.09); }
  html.dark { --bg:#121215; --card:#1a1a1f; --fg:#f4f3f8; --sub:#a8a5b3; --edge:rgba(255,255,255,0.09); }
  * { box-sizing:border-box; }
  body { margin:0; padding:20px 20px 20px 260px; background:var(--bg); color:var(--fg); font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Microsoft YaHei UI",sans-serif; }
  #stage { display:flex; gap:18px; align-items:flex-start; justify-content:flex-end; }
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
        weekly: [[now - 3600000, 6], [now, 10]],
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
