// Read-only T3X background bridge for T3 Quota Panel v0.8.4 (apiVersion 11, entries.server).
// Exposes 7-day background samples, relay balance history, read-only health summary, and throttled loopback refresh.
// Never prints, logs, or returns route tokens, URLs, or credentials. Cross-platform (Windows/macOS/Linux).
import fsp from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";

const PORT = 48673;
const MAX_POINTS = 140;
const RECENT_WINDOW_SEC = 7200; // 2 hours for slope / exhaustion forecast
const BJ_OFFSET_MS = 8 * 3600 * 1000;
const ROUTE_RE = /^[A-Za-z0-9_-]{8,128}$/;
const PROVIDER_MAP = {
  codex: "codex",
  antigravity: "antigravity",
  "dsh-go": "dsh:opencode",
  claudeAgent: "claude",
  claude: "claude",
  opencode: "opencode",
  grok: "grok",
  cursor: "cursor",
  muse: "muse",
  pi: "pi",
  kiro: "kiro",
  githubCopilot: "githubCopilot",
};

let lastGoodSamples = null;
let lastGoodRelays = null;
let lastGoodStatus = null;

function quotaDir() {
  return path.join(os.homedir(), ".t3", "dsh-go-quota");
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function bjDayKey(tsMs) {
  return new Date(tsMs + BJ_OFFSET_MS).toISOString().slice(0, 10);
}

async function readJsonSafe(filePath, fallback, lastGoodKey) {
  try {
    const raw = await fsp.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw.replace(/^\uFEFF/, ""));
    if (lastGoodKey === "samples" && Array.isArray(parsed)) lastGoodSamples = parsed;
    else if (lastGoodKey === "relays" && parsed && typeof parsed === "object" && !Array.isArray(parsed)) lastGoodRelays = parsed;
    else if (lastGoodKey === "status" && parsed && typeof parsed === "object" && !Array.isArray(parsed)) lastGoodStatus = parsed;
    return parsed;
  } catch {
    if (lastGoodKey === "samples" && lastGoodSamples !== null) return lastGoodSamples;
    if (lastGoodKey === "relays" && lastGoodRelays !== null) return lastGoodRelays;
    if (lastGoodKey === "status" && lastGoodStatus !== null) return lastGoodStatus;
    return fallback;
  }
}

export function isValidRouteToken(token) {
  return ROUTE_RE.test(String(token || ""));
}

export function downsample(points, limit = MAX_POINTS) {
  if (!Array.isArray(points) || points.length <= limit) return points;
  const out = [];
  const lastIdx = points.length - 1;
  for (let i = 0; i < limit; i++) {
    const idx = Math.round((i * lastIdx) / (limit - 1));
    out.push(points[idx]);
  }
  return out;
}

export function isAuxiliaryWindow(driver, rawId) {
  return String(driver || "").toLowerCase() === "antigravity" && /3p[-_]|agy_3p_|claude|gpt/i.test(String(rawId || ""));
}

export function normalizeWindowKey(rawId) {
  const s = String(rawId || "").toLowerCase();
  if (!s) return "";
  if (s === "primary" || s === "weekly" || s === "seven_day" || s.includes("gemini-weekly") || s.includes("agy_weekly")) return "weekly";
  if (s.includes("3p-5h") || s.includes("3p_5h")) return "3p-5h";
  if (s.includes("3p-weekly") || s.includes("3p_weekly")) return "3p-weekly";
  if (s.includes("5h") || s.includes("five_hour") || s.includes("rolling") || s === "session") return "5h";
  if (s.includes("monthly") || s === "month") return "monthly";
  if (s.includes("daily") || s === "day") return "daily";
  return s;
}

export function buildHealthSummary(rawStatus, relayCount, nowSec) {
  if (!rawStatus || typeof rawStatus !== "object") {
    return {
      ok: false,
      statusAt: null,
      ageSec: null,
      stale: true,
      result: null,
      sources: [],
      staleFallback: [],
      dshAttempts: 1,
      relayCount,
    };
  }
  const atSec = Number.isFinite(Number(rawStatus.at)) ? Number(rawStatus.at) : null;
  const nextAtSec = Number.isFinite(Number(rawStatus.nextAt)) ? Number(rawStatus.nextAt) : null;
  const ageSec = atSec != null ? Math.max(0, Math.round(nowSec - atSec)) : null;
  const stale = atSec == null || (nextAtSec != null ? nowSec > nextAtSec + 120 : ageSec > 600);
  const sources = Array.isArray(rawStatus.sources)
    ? rawStatus.sources.filter((x) => typeof x === "string").slice(0, 32)
    : [];
  const staleFallback = Array.isArray(rawStatus.staleFallback)
    ? rawStatus.staleFallback.filter((x) => typeof x === "string").slice(0, 32)
    : [];
  const result = typeof rawStatus.result === "string" ? rawStatus.result : null;
  const dshAttempts = Number.isFinite(Number(rawStatus.dshAttempts)) ? Math.max(1, Math.round(Number(rawStatus.dshAttempts))) : 1;
  return {
    ok: result === "ok" && !stale && staleFallback.length === 0,
    statusAt: atSec != null ? atSec * 1000 : null,
    ageSec,
    stale,
    result,
    sources,
    staleFallback,
    dshAttempts,
    relayCount,
  };
}

export function computeRelaySeries(rawRelays, nowSec) {
  const relayBalances = {};
  const relayStats = {};
  if (!rawRelays || typeof rawRelays !== "object" || Array.isArray(rawRelays)) {
    return { relayBalances, relayStats };
  }
  const cutoffSec = nowSec - 604800;
  const todayBj = bjDayKey(nowSec * 1000);

  for (const [slug, arr] of Object.entries(rawRelays)) {
    if (!slug || !Array.isArray(arr)) continue;
    const valid = arr
      .filter(
        (p) =>
          Array.isArray(p) &&
          Number.isFinite(Number(p[0])) &&
          Number.isFinite(Number(p[1])) &&
          Number(p[0]) >= cutoffSec &&
          Number(p[0]) <= nowSec + 60 &&
          Number(p[1]) >= 0
      )
      .map((p) => [Number(p[0]), Number(p[1])])
      .sort((a, b) => a[0] - b[0]);
    if (!valid.length) continue;

    let totalDrop = 0;
    let todayDrop = 0;
    for (let i = 1; i < valid.length; i++) {
      const prev = valid[i - 1][1];
      const [tsSec, curr] = valid[i];
      if (curr < prev) {
        const drop = prev - curr;
        totalDrop += drop;
        if (bjDayKey(tsSec * 1000) === todayBj) todayDrop += drop;
      }
    }
    const firstTs = valid[0][0];
    const [lastTs, latest] = valid[valid.length - 1];
    const spanDays = (lastTs - firstTs) / 86400;
    const avgDailyBurn = spanDays >= 1 && totalDrop > 0 ? round2(totalDrop / spanDays) : 0;

    relayBalances[slug] = downsample(
      valid.map(([tsSec, bal]) => [tsSec * 1000, round2(bal)]),
      MAX_POINTS
    );
    relayStats[slug] = {
      avgDailyBurn,
      todayBurn: round2(todayDrop),
      spanDays: round2(spanDays),
      latest: round2(latest),
    };
  }
  return { relayBalances, relayStats };
}

async function loadHealth() {
  const dir = quotaDir();
  const nowSec = Math.floor(Date.now() / 1000);
  const [rawRelays, rawStatus] = await Promise.all([
    readJsonSafe(path.join(dir, "relay_balances.json"), {}, "relays"),
    readJsonSafe(path.join(dir, "status.json"), null, "status"),
  ]);
  const relayCount = rawRelays && typeof rawRelays === "object" && !Array.isArray(rawRelays) ? Object.keys(rawRelays).length : 0;
  return buildHealthSummary(rawStatus, relayCount, nowSec);
}

async function loadHistory(rawHours) {
  const parsedHours = Number(rawHours);
  const hours = Number.isFinite(parsedHours) ? Math.max(1, Math.min(168, Math.round(parsedHours))) : 168;
  const dir = quotaDir();
  const nowSec = Math.floor(Date.now() / 1000);
  const cutoffSec = nowSec - hours * 3600;
  const recentCutoffSec = nowSec - RECENT_WINDOW_SEC;

  const [rawSamples, rawRelays, rawStatus] = await Promise.all([
    readJsonSafe(path.join(dir, "samples.json"), [], "samples"),
    readJsonSafe(path.join(dir, "relay_balances.json"), {}, "relays"),
    readJsonSafe(path.join(dir, "status.json"), null, "status"),
  ]);

  const series = [];
  const recentPoints = {};

  if (Array.isArray(rawSamples)) {
    for (const entry of rawSamples) {
      if (!Array.isArray(entry) || !entry[1] || typeof entry[1] !== "object") continue;
      const tsSec = Number(entry[0]);
      if (!Number.isFinite(tsSec) || tsSec < cutoffSec || tsSec > nowSec + 60) continue;
      const snap = entry[1];
      const vals = [];

      for (const [drv, info] of Object.entries(snap)) {
        if (!Array.isArray(info) || !Array.isArray(info[1])) continue;
        const mappedKey = PROVIDER_MAP[drv] || drv;
        const checkedSec = Number(info[0]);
        const ptSec = Number.isFinite(checkedSec) && checkedSec > 0 ? checkedSec : tsSec;
        let peak = -1;
        let auxPeak = -1;
        for (const w of info[1]) {
          if (!Array.isArray(w)) continue;
          const used = Number(w[1]);
          if (!Number.isFinite(used) || used < 0) continue;
          const clamped = Math.min(100, used);
          if (isAuxiliaryWindow(drv, w[0])) {
            if (clamped > auxPeak) auxPeak = clamped;
          } else {
            if (clamped > peak) peak = clamped;
          }
          if (ptSec >= recentCutoffSec && ptSec <= nowSec + 60) {
            const wKey = normalizeWindowKey(w[0]);
            if (wKey) {
              const bucket = (recentPoints[mappedKey] = recentPoints[mappedKey] || {});
              const list = (bucket[wKey] = bucket[wKey] || []);
              const tsMs = ptSec * 1000;
              if (!list.length || list[list.length - 1][0] !== tsMs) {
                list.push([tsMs, round2(clamped)]);
              }
            }
          }
        }
        const effectivePeak = peak >= 0 ? peak : auxPeak;
        if (effectivePeak >= 0) {
          vals.push([mappedKey, round2(effectivePeak)]);
        }
      }
      if (vals.length) {
        series.push([tsSec * 1000, vals]);
      }
    }
  }

  for (const bucket of Object.values(recentPoints)) {
    for (const [wKey, list] of Object.entries(bucket)) {
      list.sort((a, b) => a[0] - b[0]);
      if (list.length > 60) bucket[wKey] = downsample(list, 60);
    }
  }

  const { relayBalances, relayStats } = computeRelaySeries(rawRelays, nowSec);
  const relayCount = Object.keys(relayBalances).length;
  const health = buildHealthSummary(rawStatus, relayCount, nowSec);

  return {
    hours,
    samples: downsample(series, MAX_POINTS),
    recentPoints,
    relayBalances,
    relayStats,
    health,
    statusAt: health.statusAt,
    result: health.result,
    sources: health.sources,
  };
}

function triggerLoopbackRefresh() {
  return fsp
    .readFile(path.join(quotaDir(), "route"), "ascii")
    .then((raw) => raw.trim())
    .then((token) => {
      if (!ROUTE_RE.test(token)) return false;
      return new Promise((resolve) => {
        const req = http.get(
          {
            hostname: "127.0.0.1",
            port: PORT,
            path: `/quota/${token}?fresh=1`,
            timeout: 5000,
            headers: {
              Host: `127.0.0.1:${PORT}`,
            },
          },
          (res) => {
            res.resume();
            res.on("end", () => resolve(res.statusCode === 200));
            res.on("error", () => resolve(false));
          }
        );
        req.on("timeout", () => {
          req.destroy();
          resolve(false);
        });
        req.on("error", () => resolve(false));
      });
    })
    .catch(() => false);
}

export async function activate(t3x) {
  t3x.handle("history", async (params) => {
    return loadHistory(params && params.hours);
  });

  t3x.handle("health", async () => {
    return loadHealth();
  });

  t3x.handle("refresh", async () => {
    const refreshedLocalSource = await triggerLoopbackRefresh();
    const history = await loadHistory(168);
    return {
      ok: true,
      refreshedLocalSource,
      at: Date.now(),
      health: history.health,
      history,
    };
  });

  return () => {};
}
