import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { inferProtocol, parseFiniteNum } from "./probes.mjs";
import {
  cachedVaultBackend,
  hostSummary,
  isSafeRelPath,
  isSafeRelayUrl,
  loadSecretsMap,
  quotaDir,
  readJsonFile,
  sanitizeHeaders,
  slugifyRelayId,
  vaultBackendInfo,
} from "./secrets.mjs";

const MAX_POINTS = 140;
const RECENT_WINDOW_SEC = 7200;
export const SERVER_VERSION =
  typeof JADE_SERVER_VERSION === "string" && JADE_SERVER_VERSION ? JADE_SERVER_VERSION : "0.0.0-dev";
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
  fx: "fx",
  balances: "balances",
};

let lastGoodSamples = null;
let lastGoodRelays = null;
let lastGoodStatus = null;

function round2(n) {
  return Math.round(n * 100) / 100;
}

export function localDayKey(tsMs) {
  const d = new Date(tsMs);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function recordLastGood(lastGoodKey, parsed) {
  if (lastGoodKey === "samples" && Array.isArray(parsed)) lastGoodSamples = parsed;
  else if (lastGoodKey === "relays" && parsed && typeof parsed === "object" && !Array.isArray(parsed)) lastGoodRelays = parsed;
  else if (lastGoodKey === "status" && parsed && typeof parsed === "object" && !Array.isArray(parsed)) lastGoodStatus = parsed;
}

export async function readJsonSafe(filePath, fallback, lastGoodKey) {
  try {
    const raw = await fsp.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw.replace(/^\uFEFF/, ""));
    recordLastGood(lastGoodKey, parsed);
    return parsed;
  } catch {
    try {
      const bakRaw = await fsp.readFile(`${filePath}.bak`, "utf8");
      const bakParsed = JSON.parse(bakRaw.replace(/^\uFEFF/, ""));
      recordLastGood(lastGoodKey, bakParsed);
      return bakParsed;
    } catch {}
    if (lastGoodKey === "samples" && lastGoodSamples !== null) return lastGoodSamples;
    if (lastGoodKey === "relays" && lastGoodRelays !== null) return lastGoodRelays;
    if (lastGoodKey === "status" && lastGoodStatus !== null) return lastGoodStatus;
    return fallback;
  }
}

export async function inspectJsonIntegrity(filePath) {
  const bakPath = `${filePath}.bak`;
  let hasBackup = false;
  let bakValid = false;
  try {
    const bakRaw = await fsp.readFile(bakPath, "utf8");
    hasBackup = true;
    JSON.parse(bakRaw.replace(/^\uFEFF/, ""));
    bakValid = true;
  } catch (err) {
    if (err && typeof err === "object" && "code" in err && err.code !== "ENOENT") hasBackup = true;
  }
  try {
    const raw = await fsp.readFile(filePath, "utf8");
    JSON.parse(raw.replace(/^\uFEFF/, ""));
    return { state: "ok", hasBackup };
  } catch (err) {
    if (err && typeof err === "object" && "code" in err && err.code === "ENOENT") {
      return { state: bakValid ? "recovered_bak" : "missing", hasBackup };
    }
    return { state: bakValid ? "recovered_bak" : "corrupt", hasBackup };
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

export function sanitizeRelayErrors(raw) {
  const out = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [slug, info] of Object.entries(raw)) {
    if (!info || typeof info !== "object") continue;
    const cleanSlug = slugifyRelayId(slug);
    const status = Number.isFinite(Number(info.status)) ? Math.max(0, Math.round(Number(info.status))) : 0;
    const code = typeof info.code === "string" ? info.code.replace(/[^a-z0-9_]/gi, "").slice(0, 24) : "unreachable";
    const retryAfterSec = Number.isFinite(Number(info.retryAfterSec)) ? Math.max(0, Math.round(Number(info.retryAfterSec))) : 0;
    out[cleanSlug] = { status, code: code || "unreachable", retryAfterSec };
  }
  return out;
}

export function sanitizeRelayMetrics(raw) {
  const out = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [slug, info] of Object.entries(raw)) {
    if (!info || typeof info !== "object") continue;
    const cleanSlug = slugifyRelayId(slug);
    const latencyMs = Number.isFinite(Number(info.latencyMs)) ? Math.max(0, Math.round(Number(info.latencyMs))) : 0;
    const lastOkAt = Number.isFinite(Number(info.lastOkAt)) ? Math.max(0, Math.round(Number(info.lastOkAt))) : 0;
    out[cleanSlug] = { latencyMs, lastOkAt };
  }
  return out;
}

export function buildHealthSummary(rawStatus, relayCount, nowSec, vaultBackend = cachedVaultBackend()) {
  const vb = vaultBackend || cachedVaultBackend();
  if (!rawStatus || typeof rawStatus !== "object") {
    return {
      ok: false, statusAt: null, ageSec: null, stale: true, result: null,
      sources: [], staleFallback: [], relayErrors: {}, relayMetrics: {},
      dshAttempts: 1, relayCount, vaultBackend: vb,
    };
  }
  const atSec = Number.isFinite(Number(rawStatus.at)) ? Number(rawStatus.at) : null;
  const nextAtSec = Number.isFinite(Number(rawStatus.nextAt)) ? Number(rawStatus.nextAt) : null;
  const ageSec = atSec != null ? Math.max(0, Math.round(nowSec - atSec)) : null;
  const stale = atSec == null || (nextAtSec != null ? nowSec > nextAtSec + 120 : ageSec > 600);
  const sources = Array.isArray(rawStatus.sources) ? rawStatus.sources.filter((x) => typeof x === "string").slice(0, 32) : [];
  const staleFallback = Array.isArray(rawStatus.staleFallback) ? rawStatus.staleFallback.filter((x) => typeof x === "string").slice(0, 32) : [];
  const relayErrors = sanitizeRelayErrors(rawStatus.relayErrors);
  const relayMetrics = sanitizeRelayMetrics(rawStatus.relayMetrics);
  const result = typeof rawStatus.result === "string" ? rawStatus.result : null;
  const dshAttempts = Number.isFinite(Number(rawStatus.dshAttempts)) ? Math.max(1, Math.round(Number(rawStatus.dshAttempts))) : 1;
  return {
    ok: result === "ok" && !stale && staleFallback.length === 0,
    statusAt: atSec != null ? atSec * 1000 : null,
    ageSec, stale, result, sources, staleFallback, relayErrors, relayMetrics,
    dshAttempts, relayCount, vaultBackend: vb,
  };
}

export function computeRelaySeries(rawRelays, nowSec) {
  const relayBalances = {};
  const relayStats = {};
  if (!rawRelays || typeof rawRelays !== "object" || Array.isArray(rawRelays)) return { relayBalances, relayStats };
  const cutoffSec = nowSec - 604800;
  const todayLocal = localDayKey(nowSec * 1000);
  for (const [slug, arr] of Object.entries(rawRelays)) {
    if (!slug || !Array.isArray(arr)) continue;
    const valid = arr
      .filter((p) => Array.isArray(p) && Number.isFinite(Number(p[0])) && Number.isFinite(Number(p[1])) && Number(p[0]) >= cutoffSec && Number(p[0]) <= nowSec + 60 && Number(p[1]) >= 0)
      .map((p) => [Number(p[0]), Number(p[1])])
      .sort((a, b) => a[0] - b[0]);
    if (!valid.length) continue;
    let totalDrop = 0, todayDrop = 0;
    for (let i = 1; i < valid.length; i++) {
      const prev = valid[i - 1][1];
      const [tsSec, curr] = valid[i];
      if (curr < prev) {
        const drop = prev - curr;
        totalDrop += drop;
        if (localDayKey(tsSec * 1000) === todayLocal) todayDrop += drop;
      }
    }
    const firstTs = valid[0][0];
    const [lastTs, latest] = valid[valid.length - 1];
    const spanDays = (lastTs - firstTs) / 86400;
    const avgDailyBurn = spanDays >= 1 && totalDrop > 0 ? round2(totalDrop / spanDays) : 0;
    relayBalances[slug] = downsample(valid.map(([tsSec, bal]) => [tsSec * 1000, round2(bal)]), MAX_POINTS);
    relayStats[slug] = { avgDailyBurn, todayBurn: round2(todayDrop), spanDays: round2(spanDays), latest: round2(latest) };
  }
  return { relayBalances, relayStats };
}

export function sanitizeRelayForUi(item, secretsMap, relayErrors, relayMetrics) {
  const id = String(item.id || item.slug || item.label || "").trim();
  const slug = slugifyRelayId(id);
  const baseURL = String(item.baseURL || item.baseUrl || item.url || "").trim();
  const protocol = inferProtocol(baseURL, item.protocol);
  const apiKeyEnv = String(item.apiKeyEnv || "").trim();
  const secretRef = String(item.secretRef || "").trim();
  const hasSecret = protocol === "budget" || Boolean(
    (apiKeyEnv && process.env[apiKeyEnv]) ||
    (secretRef && secretsMap && typeof secretsMap[secretRef] === "string" && secretsMap[secretRef].trim())
  );
  const lastError = protocol !== "budget" && relayErrors && relayErrors[slug] ? relayErrors[slug] : null;
  const lastMetric = protocol !== "budget" && relayMetrics && relayMetrics[slug] ? relayMetrics[slug] : null;
  return {
    id: id || slug,
    slug,
    label: String(item.label || id || slug).trim(),
    baseURL,
    host: protocol === "budget" ? "local" : hostSummary(baseURL),
    protocol,
    carrier: String(item.carrier || "balances").trim().toLowerCase() || "balances",
    kind: String(item.kind || "").trim(),
    apiKeyEnv,
    secretRef,
    hasSecret,
    lastError,
    lastMetric,
    headers: sanitizeHeaders(item.headers),
    userId: item.userId != null ? String(item.userId) : "",
    userIdHeader: String(item.userIdHeader || "New-Api-User"),
    quotaPerUnit: parseFiniteNum(item.quotaPerUnit) ?? 500000,
    unit: item.unit != null ? String(item.unit) : "",
    endpoint: String(item.endpoint || ""),
    balancePath: String(item.balancePath || ""),
    totalPath: String(item.totalPath || ""),
    usedPath: String(item.usedPath || ""),
    divisor: parseFiniteNum(item.divisor) ?? 1,
    warnBelow: parseFiniteNum(item.warnBelow),
    hotBelow: parseFiniteNum(item.hotBelow),
    budgetTotal: parseFiniteNum(item.budgetTotal),
    budgetStart: String(item.budgetStart || ""),
    budgetProvider: String(item.budgetProvider || "all"),
    budgetCycle: item.budgetCycle === "monthly" ? "monthly" : "none",
    budgetResetDay: Math.max(1, Math.min(28, Math.round(parseFiniteNum(item.budgetResetDay) ?? 1))),
    budgetCalibratedBalance: parseFiniteNum(item.budgetCalibratedBalance),
    budgetCalibratedAt: String(item.budgetCalibratedAt || ""),
  };
}

export async function readRelaysDoc() {
  const raw = await readJsonFile(path.join(quotaDir(), "relays.json"), { relays: [] });
  if (Array.isArray(raw)) return raw.filter((x) => x && typeof x === "object");
  if (raw && Array.isArray(raw.relays)) return raw.relays.filter((x) => x && typeof x === "object");
  return [];
}

export async function readCollectorConfig() {
  const raw = await readJsonFile(path.join(quotaDir(), "config.json"), {});
  return { copilotProbe: raw && typeof raw.copilotProbe === "boolean" ? raw.copilotProbe : true };
}

export async function loadHealth() {
  const dir = quotaDir();
  const nowSec = Math.floor(Date.now() / 1000);
  const [rawRelays, rawStatus, vaultBackend] = await Promise.all([
    readJsonSafe(path.join(dir, "relay_balances.json"), {}, "relays"),
    readJsonSafe(path.join(dir, "status.json"), null, "status"),
    vaultBackendInfo(),
  ]);
  const relayCount = rawRelays && typeof rawRelays === "object" && !Array.isArray(rawRelays) ? Object.keys(rawRelays).length : 0;
  return buildHealthSummary(rawStatus, relayCount, nowSec, vaultBackend);
}

export async function loadHistory(rawHours) {
  const parsedHours = Number(rawHours);
  const hours = Number.isFinite(parsedHours) ? Math.max(1, Math.min(168, Math.round(parsedHours))) : 168;
  const dir = quotaDir();
  const nowSec = Math.floor(Date.now() / 1000);
  const cutoffSec = nowSec - hours * 3600;
  const recentCutoffSec = nowSec - RECENT_WINDOW_SEC;
  const [rawSamples, rawRelays, rawStatus, relayList, vaultBackend] = await Promise.all([
    readJsonSafe(path.join(dir, "samples.json"), [], "samples"),
    readJsonSafe(path.join(dir, "relay_balances.json"), {}, "relays"),
    readJsonSafe(path.join(dir, "status.json"), null, "status"),
    readRelaysDoc(),
    vaultBackendInfo(),
  ]);
  const series = [];
  const recentPoints = {};
  if (Array.isArray(rawSamples)) {
    for (const entry of rawSamples) {
      if (!Array.isArray(entry) || !entry[1] || typeof entry[1] !== "object") continue;
      const tsSec = Number(entry[0]);
      if (!Number.isFinite(tsSec) || tsSec < cutoffSec || tsSec > nowSec + 60) continue;
      const vals = [];
      for (const [drv, info] of Object.entries(entry[1])) {
        if (!Array.isArray(info) || !Array.isArray(info[1])) continue;
        const mappedKey = PROVIDER_MAP[drv] || drv;
        const checkedSec = Number(info[0]);
        const ptSec = Number.isFinite(checkedSec) && checkedSec > 0 ? checkedSec : tsSec;
        let peak = -1, auxPeak = -1;
        for (const w of info[1]) {
          if (!Array.isArray(w)) continue;
          const used = Number(w[1]);
          if (!Number.isFinite(used) || used < 0) continue;
          const clamped = Math.min(100, used);
          if (isAuxiliaryWindow(drv, w[0])) { if (clamped > auxPeak) auxPeak = clamped; }
          else if (clamped > peak) peak = clamped;
          if (ptSec >= recentCutoffSec && ptSec <= nowSec + 60) {
            const wKey = normalizeWindowKey(w[0]);
            if (wKey) {
              const bucket = (recentPoints[mappedKey] = recentPoints[mappedKey] || {});
              const list = (bucket[wKey] = bucket[wKey] || []);
              const tsMs = ptSec * 1000;
              if (!list.length || list[list.length - 1][0] !== tsMs) list.push([tsMs, round2(clamped)]);
            }
          }
        }
        const effectivePeak = peak >= 0 ? peak : auxPeak;
        if (effectivePeak >= 0) vals.push([mappedKey, round2(effectivePeak)]);
      }
      if (vals.length) series.push([tsSec * 1000, vals]);
    }
  }
  for (const bucket of Object.values(recentPoints)) {
    for (const [wKey, list] of Object.entries(bucket)) {
      list.sort((a, b) => a[0] - b[0]);
      if (list.length > 60) bucket[wKey] = downsample(list, 60);
    }
  }
  const { relayBalances, relayStats } = computeRelaySeries(rawRelays, nowSec);
  const health = buildHealthSummary(rawStatus, Object.keys(relayBalances).length, nowSec, vaultBackend);
  const relayMeta = {};
  const budgets = [];
  for (const item of relayList) {
    const slug = slugifyRelayId(item.id || item.slug || item.label || "");
    const protocol = inferProtocol(item.baseURL || item.baseUrl || item.url || "", item.protocol);
    relayMeta[slug] = {
      warnBelow: parseFiniteNum(item.warnBelow),
      hotBelow: parseFiniteNum(item.hotBelow),
      carrier: String(item.carrier || "balances").trim().toLowerCase() || "balances",
      protocol,
      unit: item.unit != null ? String(item.unit) : "",
    };
    if (protocol === "budget") {
      budgets.push({
        id: slug,
        label: String(item.label || slug).trim(),
        carrier: String(item.carrier || "balances").trim().toLowerCase() || "balances",
        budgetTotal: parseFiniteNum(item.budgetTotal) ?? 0,
        budgetStart: String(item.budgetStart || ""),
        budgetProvider: String(item.budgetProvider || "all"),
        budgetCycle: item.budgetCycle === "monthly" ? "monthly" : "none",
        budgetResetDay: Math.max(1, Math.min(28, Math.round(parseFiniteNum(item.budgetResetDay) ?? 1))),
        budgetCalibratedBalance: parseFiniteNum(item.budgetCalibratedBalance),
        budgetCalibratedAt: String(item.budgetCalibratedAt || ""),
        unit: item.unit != null && String(item.unit) ? String(item.unit) : "$",
        warnBelow: parseFiniteNum(item.warnBelow),
        hotBelow: parseFiniteNum(item.hotBelow),
      });
    }
  }
  return { hours, samples: downsample(series, MAX_POINTS), recentPoints, relayBalances, relayStats, relayMeta, budgets, health, statusAt: health.statusAt, result: health.result, sources: health.sources };
}

export function exportRelaysTemplate(items) {
  const relays = (Array.isArray(items) ? items : []).map((it) => {
    const protocol = inferProtocol(it.baseURL || it.baseUrl || it.url || "", it.protocol);
    const out = {
      id: slugifyRelayId(it.id || it.slug || it.label || ""),
      label: String(it.label || it.id || "").trim(),
      protocol,
      carrier: String(it.carrier || "balances").trim().toLowerCase() || "balances",
    };
    if (protocol === "budget") {
      out.unit = it.unit != null && String(it.unit) ? String(it.unit) : "$";
      out.budgetTotal = parseFiniteNum(it.budgetTotal) ?? 0;
      if (it.budgetStart) out.budgetStart = String(it.budgetStart);
      out.budgetProvider = String(it.budgetProvider || "all");
      out.budgetCycle = it.budgetCycle === "monthly" ? "monthly" : "none";
      if (out.budgetCycle === "monthly") out.budgetResetDay = Math.max(1, Math.min(28, Math.round(parseFiniteNum(it.budgetResetDay) ?? 1)));
    } else {
      if (it.baseURL) out.baseURL = String(it.baseURL).trim();
      if (it.apiKeyEnv) out.apiKeyEnv = String(it.apiKeyEnv).trim();
      if (it.unit) out.unit = String(it.unit).slice(0, 8);
      if (protocol === "newapi-user" && parseFiniteNum(it.quotaPerUnit)) out.quotaPerUnit = parseFiniteNum(it.quotaPerUnit);
      if (protocol === "custom") {
        if (it.endpoint) out.endpoint = String(it.endpoint);
        if (it.balancePath) out.balancePath = String(it.balancePath);
        if (it.totalPath) out.totalPath = String(it.totalPath);
        if (it.usedPath) out.usedPath = String(it.usedPath);
        if (parseFiniteNum(it.divisor)) out.divisor = parseFiniteNum(it.divisor);
      }
    }
    if (parseFiniteNum(it.warnBelow) !== null) out.warnBelow = parseFiniteNum(it.warnBelow);
    if (parseFiniteNum(it.hotBelow) !== null) out.hotBelow = parseFiniteNum(it.hotBelow);
    return out;
  });
  return { schemaVersion: 1, exportedAt: new Date().toISOString(), relays };
}

export function importRelaysTemplate(rawInput, existingItems) {
  let doc;
  try {
    doc = typeof rawInput === "string" ? JSON.parse(rawInput.replace(/^\uFEFF/, "")) : rawInput;
  } catch {
    return { ok: false, error: "JSON 格式无效", errorEn: "Invalid JSON template" };
  }
  const incoming = Array.isArray(doc) ? doc : (doc && Array.isArray(doc.relays) ? doc.relays : null);
  if (!incoming) return { ok: false, error: "缺少 relays 数组", errorEn: "Missing relays array" };
  const existing = Array.isArray(existingItems) ? [...existingItems] : [];
  const seen = new Set(existing.map((it) => slugifyRelayId(it.id || it.slug || it.label || "")));
  let added = 0, skipped = 0, rejected = 0;
  for (const raw of incoming.slice(0, 50)) {
    if (!raw || typeof raw !== "object") { rejected++; continue; }
    const label = String(raw.label || raw.id || "").trim().slice(0, 36);
    if (!label) { rejected++; continue; }
    const slug = slugifyRelayId(raw.id || raw.slug || label);
    if (seen.has(slug)) { skipped++; continue; }
    const protocol = inferProtocol(raw.baseURL || raw.baseUrl || "", raw.protocol);
    const isBudget = protocol === "budget";
    const baseURL = isBudget ? "" : String(raw.baseURL || raw.baseUrl || "").trim();
    if (!isBudget && !isSafeRelayUrl(baseURL)) { rejected++; continue; }
    if (protocol === "custom" && !isSafeRelPath(raw.endpoint)) { rejected++; continue; }
    const entry = {
      id: slug,
      label,
      protocol,
      carrier: String(raw.carrier || "balances").trim().toLowerCase() || "balances",
    };
    if (isBudget) {
      entry.unit = raw.unit != null && String(raw.unit) ? String(raw.unit).slice(0, 8) : "$";
      entry.budgetTotal = parseFiniteNum(raw.budgetTotal) ?? 0;
      if (raw.budgetStart) entry.budgetStart = String(raw.budgetStart).trim().slice(0, 16);
      entry.budgetProvider = String(raw.budgetProvider || "all").trim().slice(0, 32) || "all";
      entry.budgetCycle = raw.budgetCycle === "monthly" ? "monthly" : "none";
      if (entry.budgetCycle === "monthly") entry.budgetResetDay = Math.max(1, Math.min(28, Math.round(parseFiniteNum(raw.budgetResetDay) ?? 1)));
    } else {
      entry.baseURL = baseURL;
      if (raw.apiKeyEnv) entry.apiKeyEnv = String(raw.apiKeyEnv).trim();
      if (raw.unit) entry.unit = String(raw.unit).slice(0, 8);
      if (protocol === "newapi-user" && parseFiniteNum(raw.quotaPerUnit)) entry.quotaPerUnit = parseFiniteNum(raw.quotaPerUnit);
      if (protocol === "custom") {
        entry.endpoint = String(raw.endpoint).trim();
        if (raw.balancePath) entry.balancePath = String(raw.balancePath).trim();
        if (raw.totalPath) entry.totalPath = String(raw.totalPath).trim();
        if (raw.usedPath) entry.usedPath = String(raw.usedPath).trim();
        if (parseFiniteNum(raw.divisor)) entry.divisor = parseFiniteNum(raw.divisor);
      }
    }
    if (parseFiniteNum(raw.warnBelow) !== null) entry.warnBelow = parseFiniteNum(raw.warnBelow);
    if (parseFiniteNum(raw.hotBelow) !== null) entry.hotBelow = parseFiniteNum(raw.hotBelow);
    existing.push(entry);
    seen.add(slug);
    added++;
  }
  return { ok: true, relays: existing, added, skipped, rejected };
}

function scrubLogLine(line) {
  return String(line || "")
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer [REDACTED]")
    .replace(/sk-[A-Za-z0-9_-]{8,}/g, "sk-[REDACTED]")
    .replace(/\/quota\/[A-Za-z0-9_-]{8,}/g, "/quota/[REDACTED]")
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[EMAIL]")
    .slice(0, 240);
}

export async function exportDiagnostics(dir = quotaDir()) {
  const [rawStatus, items, vaultBackend] = await Promise.all([
    readJsonSafe(path.join(dir, "status.json"), null, "status"),
    readRelaysDoc(),
    vaultBackendInfo(),
  ]);
  const health = buildHealthSummary(rawStatus, items.length, Math.floor(Date.now() / 1000), vaultBackend);
  let failuresTail = [];
  try {
    const raw = await fsp.readFile(path.join(dir, "failures.log"), "utf8");
    failuresTail = raw.split(/\r?\n/).filter(Boolean).slice(-10).map(scrubLogLine);
  } catch {}
  return {
    schemaVersion: 1,
    version: SERVER_VERSION,
    generatedAt: new Date().toISOString(),
    platform: process.platform,
    arch: process.arch,
    node: process.version,
    osRelease: os.release(),
    vaultBackend,
    health,
    relays: items.map((it) => ({
      slug: slugifyRelayId(it.id || it.slug || it.label || ""),
      protocol: inferProtocol(it.baseURL || it.baseUrl || "", it.protocol),
      carrier: String(it.carrier || "balances"),
      host: inferProtocol(it.baseURL || it.baseUrl || "", it.protocol) === "budget" ? "local" : hostSummary(it.baseURL || it.baseUrl || ""),
      hasEnv: Boolean(it.apiKeyEnv),
      hasSecretRef: Boolean(it.secretRef),
      headerKeys: Object.keys(sanitizeHeaders(it.headers)),
    })),
    failuresTail,
  };
}

export async function runDoctorCheck(dir = quotaDir(), opts = {}) {
  const serverVersion = SERVER_VERSION;
  const webVersion = opts && typeof opts.webVersion === "string" ? opts.webVersion.trim() : "";
  const poller = opts && opts.poller ? opts.poller : null;
  const nowSec = Math.floor(Date.now() / 1000);
  const storageFiles = ["samples.json", "relay_balances.json", "relays.json", "status.json", "t3x_live_cache.json"];
  const [rawStatus, items, secrets, vaultBackend, integrityEntries] = await Promise.all([
    readJsonSafe(path.join(dir, "status.json"), null, "status"),
    readJsonFile(path.join(dir, "relays.json"), { relays: [] }).then((raw) =>
      Array.isArray(raw) ? raw.filter((x) => x && typeof x === "object") : (raw && Array.isArray(raw.relays) ? raw.relays.filter((x) => x && typeof x === "object") : [])
    ),
    loadSecretsMap(dir),
    vaultBackendInfo(),
    Promise.all(storageFiles.map(async (fn) => [fn, await inspectJsonIntegrity(path.join(dir, fn))])),
  ]);
  const storage = Object.fromEntries(integrityEntries);
  const corruptFiles = storageFiles.filter((fn) => storage[fn].state === "corrupt");
  const recoveredFiles = storageFiles.filter((fn) => storage[fn].state === "recovered_bak");

  const relayErrors = sanitizeRelayErrors(rawStatus && rawStatus.relayErrors);
  const relayMetrics = sanitizeRelayMetrics(rawStatus && rawStatus.relayMetrics);
  const health = buildHealthSummary(rawStatus, items.length, nowSec, vaultBackend);
  const uiRelays = items.map((it) => sanitizeRelayForUi(it, secrets, relayErrors, relayMetrics));
  const budgetCount = uiRelays.filter((r) => r.protocol === "budget").length;
  const missingSecretCount = uiRelays.filter((r) => r.protocol !== "budget" && !r.hasSecret).length;

  const groups = poller && typeof poller.getGroups === "function" ? poller.getGroups() : [];
  const circuits = poller && typeof poller.getCircuitState === "function" ? poller.getCircuitState() : {};
  const openCircuits = Object.entries(circuits).filter(([, c]) => c && c.openUntilMs > Date.now()).map(([k]) => k);

  const versionSyncOk = !webVersion || webVersion === serverVersion;
  const checks = {
    versionSync: {
      ok: versionSyncOk,
      serverVersion,
      webVersion: webVersion || null,
    },
    nativePoller: {
      ok: groups.length > 0 || openCircuits.length === 0,
      groupCount: groups.length,
      groupIds: groups.map((g) => String(g.id || "")).filter(Boolean),
      circuits,
    },
    collector: {
      ok: Boolean(health.ok),
      ageSec: health.ageSec,
      stale: health.stale,
      sources: health.sources,
      staleFallback: health.staleFallback,
    },
    relays: {
      ok: missingSecretCount === 0 && Object.keys(relayErrors).length === 0,
      configuredCount: uiRelays.length,
      budgetCount,
      missingSecretCount,
      relayErrors,
      relayMetrics,
    },
    vault: {
      ok: Boolean(vaultBackend),
      backend: vaultBackend,
    },
    storage: {
      ok: corruptFiles.length === 0,
      files: storage,
      corruptFiles,
      recoveredFiles,
    },
  };

  const hints = [];
  if (!versionSyncOk) {
    hints.push({
      code: "version_mismatch",
      zh: `前后端版本不一致（前端 v${webVersion} / 后台 v${serverVersion}），请在 T3 Code 扩展页更新或重载 T3 额度面板`,
      en: `Frontend/backend version mismatch (web v${webVersion} / server v${serverVersion}). Update or reload T3 Quota Panel in Extensions.`,
    });
  }
  if (corruptFiles.length) {
    hints.push({
      code: "storage_corrupt",
      zh: `检测到损坏的本地数据文件：${corruptFiles.join(", ")}`,
      en: `Corrupted local data files detected: ${corruptFiles.join(", ")}`,
    });
  }
  if (missingSecretCount > 0) {
    hints.push({
      code: "missing_secret",
      zh: `有 ${missingSecretCount} 个中转/官方源缺少可用密钥或环境变量`,
      en: `${missingSecretCount} relay/official source(s) are missing a usable secret or env var.`,
    });
  }
  if (Object.keys(relayErrors).length > 0) {
    hints.push({
      code: "relay_errors",
      zh: `部分中转源最近探测失败：${Object.keys(relayErrors).join(", ")}`,
      en: `Recent probe errors on relay source(s): ${Object.keys(relayErrors).join(", ")}`,
    });
  }
  if (openCircuits.length > 0) {
    hints.push({
      code: "circuit_open",
      zh: `以下来源处于退避熔断中：${openCircuits.join(", ")}`,
      en: `Source(s) currently in backoff cooldown: ${openCircuits.join(", ")}`,
    });
  }
  if (health.stale) {
    hints.push({
      code: "collector_stale",
      zh: "本地采集器状态偏旧或未运行，可通过刷新触发自愈",
      en: "Local collector status is stale or stopped; click Refresh to trigger self-heal.",
    });
  }

  const checkList = Object.values(checks);
  const passed = checkList.filter((c) => c.ok).length;
  return {
    schemaVersion: 1,
    version: serverVersion,
    generatedAt: new Date().toISOString(),
    ok: corruptFiles.length === 0 && versionSyncOk,
    passed,
    total: checkList.length,
    checks,
    hints,
  };
}
