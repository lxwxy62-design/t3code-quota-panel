// Read-only + safe relay management T3X background bridge for T3 Quota Panel v1.3.0 (apiVersion 11, entries.server).
// Exposes 7-day samples, relay balance history, read-only health summary, DPAPI/0600 relay config CRUD/testing, budget ledgers, local config scan, collector self-healing, and throttled loopback refresh.
// Never prints, logs, or returns route tokens, plaintext API keys, or secret values. Cross-platform (Windows/macOS/Linux).
import http from "node:http";
import fsp from "node:fs/promises";
import path from "node:path";

import { inferProtocol, parseFiniteNum, parseProbePayload, probeRelayLive } from "./probes.mjs";
import { scanLocalConfigSources } from "./scanner.mjs";
import {
  atomicWritePrivateJson,
  clearSecretsCache,
  dpapiProtect,
  dpapiProtectBatchAsync,
  dpapiUnprotect,
  hostSummary,
  isSafeRelPath,
  isSafeRelayUrl,
  loadSecretsMap,
  quotaDir,
  readJsonFile,
  resolveSecretForRelay,
  sanitizeHeaders,
  saveSecretsMap,
  slugifyRelayId,
} from "./secrets.mjs";
import { ensureCollectorAlive } from "./self_heal.mjs";

const PORT = 48673;
const MAX_POINTS = 140;
const RECENT_WINDOW_SEC = 7200;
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
  fx: "fx",
  balances: "balances",
};

let lastGoodSamples = null;
let lastGoodRelays = null;
let lastGoodStatus = null;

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
    return { ok: false, statusAt: null, ageSec: null, stale: true, result: null, sources: [], staleFallback: [], relayErrors: {}, dshAttempts: 1, relayCount };
  }
  const atSec = Number.isFinite(Number(rawStatus.at)) ? Number(rawStatus.at) : null;
  const nextAtSec = Number.isFinite(Number(rawStatus.nextAt)) ? Number(rawStatus.nextAt) : null;
  const ageSec = atSec != null ? Math.max(0, Math.round(nowSec - atSec)) : null;
  const stale = atSec == null || (nextAtSec != null ? nowSec > nextAtSec + 120 : ageSec > 600);
  const sources = Array.isArray(rawStatus.sources) ? rawStatus.sources.filter((x) => typeof x === "string").slice(0, 32) : [];
  const staleFallback = Array.isArray(rawStatus.staleFallback) ? rawStatus.staleFallback.filter((x) => typeof x === "string").slice(0, 32) : [];
  const relayErrors = sanitizeRelayErrors(rawStatus.relayErrors);
  const result = typeof rawStatus.result === "string" ? rawStatus.result : null;
  const dshAttempts = Number.isFinite(Number(rawStatus.dshAttempts)) ? Math.max(1, Math.round(Number(rawStatus.dshAttempts))) : 1;
  return { ok: result === "ok" && !stale && staleFallback.length === 0, statusAt: atSec != null ? atSec * 1000 : null, ageSec, stale, result, sources, staleFallback, relayErrors, dshAttempts, relayCount };
}

function sanitizeRelayErrors(raw) {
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

export function computeRelaySeries(rawRelays, nowSec) {
  const relayBalances = {};
  const relayStats = {};
  if (!rawRelays || typeof rawRelays !== "object" || Array.isArray(rawRelays)) return { relayBalances, relayStats };
  const cutoffSec = nowSec - 604800;
  const todayBj = bjDayKey(nowSec * 1000);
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
        if (bjDayKey(tsSec * 1000) === todayBj) todayDrop += drop;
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

function sanitizeRelayForUi(item, secretsMap, relayErrors) {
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
  };
}

async function readRelaysDoc() {
  const raw = await readJsonFile(path.join(quotaDir(), "relays.json"), { relays: [] });
  if (Array.isArray(raw)) return raw.filter((x) => x && typeof x === "object");
  if (raw && Array.isArray(raw.relays)) return raw.relays.filter((x) => x && typeof x === "object");
  return [];
}

async function readCollectorConfig() {
  const raw = await readJsonFile(path.join(quotaDir(), "config.json"), {});
  return { copilotProbe: raw && typeof raw.copilotProbe === "boolean" ? raw.copilotProbe : true };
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
  const [rawSamples, rawRelays, rawStatus, relayList] = await Promise.all([
    readJsonSafe(path.join(dir, "samples.json"), [], "samples"),
    readJsonSafe(path.join(dir, "relay_balances.json"), {}, "relays"),
    readJsonSafe(path.join(dir, "status.json"), null, "status"),
    readRelaysDoc(),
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
  const health = buildHealthSummary(rawStatus, Object.keys(relayBalances).length, nowSec);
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
        unit: item.unit != null && String(item.unit) ? String(item.unit) : "$",
        warnBelow: parseFiniteNum(item.warnBelow),
        hotBelow: parseFiniteNum(item.hotBelow),
      });
    }
  }
  return { hours, samples: downsample(series, MAX_POINTS), recentPoints, relayBalances, relayStats, relayMeta, budgets, health, statusAt: health.statusAt, result: health.result, sources: health.sources };
}

function triggerLoopbackRefresh() {
  return fsp
    .readFile(path.join(quotaDir(), "route"), "ascii")
    .then((raw) => raw.trim())
    .then((token) => {
      if (!ROUTE_RE.test(token)) return false;
      return new Promise((resolve) => {
        const req = http.get(
          { hostname: "127.0.0.1", port: PORT, path: `/quota/${token}?fresh=1`, timeout: 5000, headers: { Host: `127.0.0.1:${PORT}` } },
          (res) => {
            res.resume();
            res.on("end", () => resolve(res.statusCode === 200));
            res.on("error", () => resolve(false));
          }
        );
        req.on("timeout", () => { req.destroy(); resolve(false); });
        req.on("error", () => resolve(false));
      });
    })
    .then((ok) => {
      if (!ok) ensureCollectorAlive();
      return ok;
    })
    .catch(() => false);
}

export async function activate(t3x) {
  // Proactive non-blocking self-heal if collector exists and status is stale > 180s
  loadHealth().then((h) => {
    if (h && (h.ageSec === null || h.ageSec > 180)) ensureCollectorAlive();
  }).catch(() => {});

  t3x.handle("history", async (params) => loadHistory(params && params.hours));
  t3x.handle("health", async () => loadHealth());
  t3x.handle("refresh", async () => {
    const refreshedLocalSource = await triggerLoopbackRefresh();
    const history = await loadHistory(168);
    return { ok: true, refreshedLocalSource, at: Date.now(), health: history.health, history };
  });
  t3x.handle("relaysList", async () => {
    const dir = quotaDir();
    const [items, secrets, config, rawStatus] = await Promise.all([
      readRelaysDoc(),
      loadSecretsMap(dir),
      readCollectorConfig(),
      readJsonSafe(path.join(dir, "status.json"), null, "status"),
    ]);
    const relayErrors = sanitizeRelayErrors(rawStatus && rawStatus.relayErrors);
    return { relays: items.map((item) => sanitizeRelayForUi(item, secrets, relayErrors)), config };
  });
  t3x.handle("relaySave", async (params) => {
    const p = params && typeof params === "object" ? params : {};
    const label = String(p.label || p.id || "").trim().slice(0, 36);
    if (!label) return { ok: false, error: "请输入名称", errorEn: "Please enter a label" };
    const protocol = inferProtocol(p.baseURL || p.baseUrl || "", p.protocol);
    const isBudget = protocol === "budget";
    const baseURL = isBudget ? "" : String(p.baseURL || p.baseUrl || "").trim();
    if (!isBudget && !isSafeRelayUrl(baseURL)) {
      return { ok: false, error: "仅支持 https:// 或本机 http://127.0.0.1 地址", errorEn: "Only https:// or local http://127.0.0.1 URLs are allowed" };
    }
    if (protocol === "custom" && !isSafeRelPath(p.endpoint)) {
      return { ok: false, error: "自定义路径须以 / 开头且不含 ..", errorEn: "Custom endpoint must start with / and exclude .." };
    }
    const slug = slugifyRelayId(p.id || p.slug || label);
    const carrier = String(p.carrier || "balances").trim().toLowerCase() || "balances";
    const dir = quotaDir();
    const [items, secrets] = await Promise.all([readRelaysDoc(), loadSecretsMap(dir)]);
    const apiKeyEnv = isBudget ? "" : String(p.apiKeyEnv || "").trim();
    const secretValue = isBudget ? "" : String(p.secretValue || "").trim();
    let secretRef = "";
    if (!isBudget) {
      if (secretValue) {
        secretRef = `relay:${slug}`;
        secrets[secretRef] = secretValue;
        await saveSecretsMap(secrets, dir);
      } else if (!apiKeyEnv && p.secretRef && secrets[p.secretRef]) {
        secretRef = String(p.secretRef);
      } else if (!apiKeyEnv && secrets[`relay:${slug}`]) {
        secretRef = `relay:${slug}`;
      } else if (apiKeyEnv && secrets[`relay:${slug}`]) {
        delete secrets[`relay:${slug}`];
        await saveSecretsMap(secrets, dir);
      }
      if (!apiKeyEnv && !secretRef) {
        return { ok: false, error: "请填写环境变量名或输入本机密钥", errorEn: "Provide an env var name or a local secret" };
      }
    }
    const entry = { id: slug, label, protocol, carrier };
    if (isBudget) {
      entry.unit = p.unit != null && String(p.unit) ? String(p.unit).slice(0, 8) : "$";
      entry.budgetTotal = parseFiniteNum(p.budgetTotal) ?? 0;
      if (p.budgetStart) entry.budgetStart = String(p.budgetStart).trim().slice(0, 16);
      entry.budgetProvider = String(p.budgetProvider || "all").trim().slice(0, 32) || "all";
    } else {
      entry.baseURL = baseURL;
      if (p.kind === "subscription" || p.kind === "relay") entry.kind = p.kind;
      if (apiKeyEnv) entry.apiKeyEnv = apiKeyEnv;
      if (secretRef) entry.secretRef = secretRef;
      if (p.userId != null && String(p.userId).trim()) entry.userId = String(p.userId).trim();
      if (p.userIdHeader && /^[A-Za-z0-9-]+$/.test(String(p.userIdHeader).trim())) entry.userIdHeader = String(p.userIdHeader).trim();
      const qpu = parseFiniteNum(p.quotaPerUnit);
      if (qpu && qpu > 0) entry.quotaPerUnit = qpu;
      if (p.unit != null && String(p.unit) !== "") entry.unit = String(p.unit).slice(0, 8);
      if (protocol === "custom") {
        entry.endpoint = String(p.endpoint || "").trim();
        if (p.balancePath) entry.balancePath = String(p.balancePath).trim();
        if (p.totalPath) entry.totalPath = String(p.totalPath).trim();
        if (p.usedPath) entry.usedPath = String(p.usedPath).trim();
        const div = parseFiniteNum(p.divisor);
        if (div && div > 0) entry.divisor = div;
      }
    }
    const wb = parseFiniteNum(p.warnBelow);
    const hb = parseFiniteNum(p.hotBelow);
    if (wb !== null) entry.warnBelow = wb;
    if (hb !== null) entry.hotBelow = hb;
    const next = items.filter((it) => slugifyRelayId(it.id || it.slug || it.label || "") !== slug);
    next.push(entry);
    await atomicWritePrivateJson(path.join(dir, "relays.json"), { relays: next });
    const refreshedLocalSource = isBudget ? true : await triggerLoopbackRefresh();
    return { ok: true, refreshedLocalSource, relays: next.map((it) => sanitizeRelayForUi(it, secrets)) };
  });
  t3x.handle("relayDelete", async (params) => {
    const slug = slugifyRelayId(params && (params.slug || params.id));
    if (!slug) return { ok: false, error: "缺少来源 ID", errorEn: "Missing source ID" };
    const dir = quotaDir();
    const [items, secrets] = await Promise.all([readRelaysDoc(), loadSecretsMap(dir)]);
    const removed = items.filter((it) => slugifyRelayId(it.id || it.slug || it.label || "") === slug);
    const next = items.filter((it) => slugifyRelayId(it.id || it.slug || it.label || "") !== slug);
    await atomicWritePrivateJson(path.join(dir, "relays.json"), { relays: next });
    let secChanged = false;
    for (const r of removed) {
      const ref = String(r.secretRef || "");
      if (ref && !next.some((x) => x.secretRef === ref) && Object.prototype.hasOwnProperty.call(secrets, ref)) {
        delete secrets[ref];
        secChanged = true;
      }
    }
    if (secChanged) await saveSecretsMap(secrets, dir);
    const refreshedLocalSource = await triggerLoopbackRefresh();
    return { ok: true, refreshedLocalSource, relays: next.map((it) => sanitizeRelayForUi(it, secrets)) };
  });
  t3x.handle("relayTest", async (params) => {
    const p = params && typeof params === "object" ? params : {};
    const secrets = await loadSecretsMap(quotaDir());
    const secret = await resolveSecretForRelay(p, secrets, p.secretValue);
    return probeRelayLive(p, secret);
  });
  t3x.handle("scanLocalSources", async () => {
    const items = await readRelaysDoc();
    return { candidates: await scanLocalConfigSources(items) };
  });
  t3x.handle("configSet", async (params) => {
    const cur = await readCollectorConfig();
    const next = { ...cur };
    if (params && typeof params.copilotProbe === "boolean") next.copilotProbe = params.copilotProbe;
    await atomicWritePrivateJson(path.join(quotaDir(), "config.json"), next);
    const refreshedLocalSource = await triggerLoopbackRefresh();
    return { ok: true, config: next, refreshedLocalSource };
  });
  return () => {};
}

export {
  atomicWritePrivateJson,
  clearSecretsCache,
  dpapiProtect,
  dpapiProtectBatchAsync,
  dpapiUnprotect,
  ensureCollectorAlive,
  inferProtocol,
  isSafeRelPath,
  isSafeRelayUrl,
  parseProbePayload,
  probeRelayLive,
  resolveSecretForRelay,
  sanitizeHeaders,
  scanLocalConfigSources,
  slugifyRelayId,
};
