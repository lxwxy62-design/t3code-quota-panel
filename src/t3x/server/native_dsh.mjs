import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { inferProtocol, parseFiniteNum, probeRelayLive } from "./probes.mjs";
import {
  atomicWritePrivateJson,
  isSafeRelayUrl,
  loadDshCredentialRef,
  loadSecretsMap,
  readJsonFile,
  resolveSecretForRelay,
  slugifyRelayId,
} from "./secrets.mjs";
import { localDayKey } from "./store.mjs";

const NATIVE_OPENCODE_URL = "https://opencode.ai/zen/go/v1/usage";
const NATIVE_CACHE_FILE = "t3x_live_cache.json";
const NATIVE_TTL_MS = 1800 * 1000;
const NATIVE_POLL_MS = 60 * 1000;
const MAX_RELAY_CONCURRENCY = 4;
const CIRCUIT_BASE_MS = 60 * 1000;
const CIRCUIT_MAX_MS = 15 * 60 * 1000;
const NATIVE_CARRIER_LABELS = {
  dsh: "DSH",
  claude: "Claude",
  claudeagent: "Claude",
  opencode: "OpenCode",
  codex: "Codex",
  antigravity: "Antigravity",
  cursor: "Grok Build",
  grok: "Grok",
  pi: "Pi",
  gemini: "Gemini CLI",
  muse: "Muse",
  kiro: "Kiro",
  githubcopilot: "Copilot",
  balances: "余额",
  fx: "fx",
};

function nativeFmtNum(val) {
  if (!Number.isFinite(val) || val < 0) return "0";
  return Math.abs(val - Math.round(val)) < 0.05 ? String(Math.round(val)) : val.toFixed(1);
}

function nativeCleanLabel(pid, disp, baseUrl) {
  const pidS = String(pid || "").trim();
  const dispS = String(disp || "").replace(/\s+/g, " ").trim();
  const pidLow = pidS.toLowerCase();
  if ((pidLow === "workbuddy" || pidLow === "workbuddy-local") && (!dispS || /^workbuddy(?:\s*(?:本地站点|本地|local))?$/i.test(dispS))) {
    return "WorkBuddy";
  }
  if (dispS && dispS.toLowerCase() !== pidLow) return dispS.slice(0, 36);
  if (pidLow === "openrouter") return "OpenRouter";
  if (pidLow === "siliconflow") return "SiliconFlow";
  if (pidLow === "deepseek") return "DeepSeek";
  if (pidLow === "kimi" || pidLow === "moonshot") return "Kimi";
  const stripped = pidS.replace(/[-_]+(local|relay|api)$/i, "").trim();
  if (stripped && !/^(relay|custom|default|oneapi|newapi|openai|provider|local|api|node|channel|upstream|gateway|gw|main)[-_0-9]*$/i.test(stripped)) {
    return stripped
      .split(/[-_\s]+/)
      .filter(Boolean)
      .map((w) => {
        const lw = w.toLowerCase();
        if (lw === "workbuddy") return "WorkBuddy";
        if (lw === "openrouter") return "OpenRouter";
        if (lw === "siliconflow") return "SiliconFlow";
        if (lw === "deepseek") return "DeepSeek";
        if (lw === "opencode") return "OpenCode";
        if (lw === "minimax") return "MiniMax";
        return /^[A-Za-z0-9]+$/.test(w) ? w[0].toUpperCase() + w.slice(1) : w;
      })
      .join(" ")
      .slice(0, 36);
  }
  try {
    const parsed = new URL(String(baseUrl || "").trim());
    const h = (parsed.hostname || "").toLowerCase();
    if (h === "127.0.0.1" || h === "localhost" || h === "::1") return parsed.port ? `本地:${parsed.port}` : "本地";
    return h.replace(/^(api|www|gateway|gw|llm|ai)\./, "").split(".")[0] || "Relay";
  } catch {
    return pidS || "Relay";
  }
}

export async function fetchOpenCodeGoNative(opts = {}) {
  let token = String(opts.tokenOverride || process.env.OPENCODE_API_KEY || "").trim();
  if (!token) token = String((await loadDshCredentialRef("OPENCODE_API_KEY")) || "").trim();
  if (!token || !token.startsWith("oc_")) return null;
  const url = String(opts.url || NATIVE_OPENCODE_URL);
  const attempts = Math.max(1, Math.min(3, Number(opts.attempts || 3)));
  const delays = Array.isArray(opts.backoffMs) ? opts.backoffMs : [600, 1500];
  for (let i = 0; i < attempts; i++) {
    const ctrl = typeof AbortController === "function" ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), Number(opts.timeoutMs || 6000)) : null;
    try {
      const resp = await fetch(url, {
        method: "GET",
        redirect: "error",
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
        signal: ctrl ? ctrl.signal : undefined,
      });
      if (resp.status === 200) {
        const doc = await resp.json();
        const usage = doc && typeof doc === "object" ? doc.usage : null;
        if (usage && typeof usage === "object") {
          const map = [["rolling", "session", "5 小时"], ["weekly", "weekly", "每周"], ["monthly", "monthly", "每月"]];
          const windows = [];
          for (const [k, kind, label] of map) {
            const item = usage[k];
            if (!item || typeof item !== "object") continue;
            const pct = parseFiniteNum(item.percent ?? item.used);
            if (pct === null) continue;
            const reset = typeof (item.resetsAt || item.reset) === "string" ? String(item.resetsAt || item.reset).trim() : null;
            windows.push({ id: `go_${k}`, kind, label, usedPercent: Math.min(100, pct), ...(reset ? { resetsAt: reset } : {}) });
          }
          if (windows.length) return windows;
        }
        return null;
      }
      if (resp.status === 401 || resp.status === 403) return null;
    } catch {
      // retry transient network errors
    } finally {
      if (timer) clearTimeout(timer);
    }
    if (i < attempts - 1) await new Promise((r) => setTimeout(r, Number(delays[Math.min(i, delays.length - 1)] || 600)));
  }
  return null;
}

export async function discoverDshRelaysNative(existingRelays = []) {
  const home = os.homedir();
  const bySlug = new Map();
  for (const r of Array.isArray(existingRelays) ? existingRelays : []) {
    if (!r || typeof r !== "object") continue;
    const baseURL = String(r.baseURL || r.baseUrl || r.url || "").trim();
    const proto = inferProtocol(baseURL, r.protocol);
    if (proto === "budget" || !isSafeRelayUrl(baseURL)) continue;
    const slug = slugifyRelayId(r.id || r.slug || r.label || "");
    bySlug.set(slug, {
      ...r,
      slug,
      label: String(r.label || nativeCleanLabel(slug, "", baseURL)).trim(),
      baseURL,
      protocol: proto,
      carrier: String(r.carrier || "balances").trim().toLowerCase() || "balances",
      tag: r.kind === "subscription" ? "订阅" : "中转",
    });
  }
  for (const prof of ["desktop", "acp"]) {
    try {
      const text = await fsp.readFile(path.join(home, ".dsh", "profiles", prof, "cordis.patch.yml"), "utf8");
      const lines = text.split(/\r?\n/);
      let inProvs = false, provIndent = -1, curId = "", curBase = "", curName = "", curEnv = "", curIndent = -1;
      const flush = () => {
        if (curId && curId !== "opencode-go" && isSafeRelayUrl(curBase)) {
          const slug = slugifyRelayId(curId);
          if (!bySlug.has(slug)) {
            bySlug.set(slug, {
              slug,
              id: slug,
              label: nativeCleanLabel(curId, curName, curBase),
              baseURL: curBase,
              protocol: inferProtocol(curBase, "auto"),
              apiKeyEnv: curEnv,
              carrier: "dsh",
              tag: "中转",
            });
          }
        }
        curId = ""; curBase = ""; curName = ""; curEnv = "";
      };
      for (const line of lines) {
        const trim = line.trim();
        if (!trim || trim.startsWith("#")) continue;
        const ind = line.match(/^\s*/)[0].length;
        if (!inProvs) {
          if (/^providers\s*:\s*$/.test(trim)) { inProvs = true; provIndent = ind; curIndent = -1; }
          continue;
        }
        if (ind <= provIndent) { flush(); inProvs = false; continue; }
        if (curIndent < 0) curIndent = ind;
        if (ind === curIndent) {
          flush();
          const m = /^([A-Za-z0-9_-]+)\s*:\s*$/.exec(trim);
          if (m) curId = m[1];
        } else if (curId) {
          let m;
          if ((m = /^baseURL\s*:\s*(.+)$/.exec(trim))) curBase = m[1].replace(/^["']|["']$/g, "").trim();
          else if ((m = /^displayName\s*:\s*(.+)$/.exec(trim))) curName = m[1].replace(/^["']|["']$/g, "").trim();
          else if ((m = /^apiKeyEnv\s*:\s*(.+)$/.exec(trim))) curEnv = m[1].replace(/^["']|["']$/g, "").trim();
        }
      }
      flush();
    } catch {}
  }
  return [...bySlug.values()];
}

function nativeTodayBurn(rawBalStore, slug, curBal, nowSec) {
  const arr = rawBalStore && typeof rawBalStore === "object" ? rawBalStore[slug] : null;
  if (!Array.isArray(arr) || !Number.isFinite(curBal)) return 0;
  const today = localDayKey(nowSec * 1000);
  const pts = arr
    .filter((p) => Array.isArray(p) && Number.isFinite(Number(p[0])) && Number.isFinite(Number(p[1])) && localDayKey(Number(p[0]) * 1000) === today)
    .sort((a, b) => Number(a[0]) - Number(b[0]));
  if (!pts.length) return 0;
  const spent = Math.round((Number(pts[0][1]) - curBal) * 100) / 100;
  return spent > 0 ? spent : 0;
}

async function mapWithConcurrency(items, limit, fn) {
  const list = Array.isArray(items) ? items : [];
  if (!list.length) return [];
  const cap = Math.max(1, Math.min(limit, list.length));
  const results = new Array(list.length);
  let cursor = 0;
  const workers = Array.from({ length: cap }, async () => {
    while (true) {
      const idx = cursor++;
      if (idx >= list.length) break;
      results[idx] = await fn(list[idx], idx);
    }
  });
  await Promise.all(workers);
  return results;
}

function recordCircuitOk(circuits, key, nowMs, latencyMs = 0) {
  if (!circuits || !key) return;
  circuits.set(key, { fails: 0, nextRetryAt: 0, lastError: "", lastOkAt: nowMs, latencyMs: Math.max(0, Math.round(latencyMs)) });
}

function recordCircuitFail(circuits, key, nowMs, errCode = "unreachable") {
  if (!circuits || !key) return;
  const prev = circuits.get(key);
  const fails = (prev && prev.fails ? prev.fails : 0) + 1;
  const base = Math.min(CIRCUIT_MAX_MS, CIRCUIT_BASE_MS * (2 ** Math.min(fails - 1, 6)));
  const jitter = Math.round(base * (0.05 + Math.random() * 0.1));
  circuits.set(key, {
    fails,
    nextRetryAt: nowMs + base + jitter,
    lastError: String(errCode || "unreachable").slice(0, 32),
    lastOkAt: prev && prev.lastOkAt ? prev.lastOkAt : 0,
    latencyMs: prev && prev.latencyMs ? prev.latencyMs : 0,
  });
}

function isCircuitOpen(circuits, key, nowMs, force) {
  if (force || !circuits || !key) return false;
  const c = circuits.get(key);
  return Boolean(c && c.nextRetryAt > nowMs);
}

function relayGroupId(cfg) {
  const slug = cfg.slug;
  const carrier = String(cfg.carrier || "dsh").toLowerCase();
  if (carrier === "balances") return `bal-relay-${slug}`;
  if (carrier === "standalone") return `relay-standalone-${slug}`;
  return carrier === "dsh" ? `dsh-relay-${slug}` : `relay-${carrier}-${slug}`;
}

function isRelayGroupId(id) {
  return /^(?:bal-relay-|relay-standalone-|dsh-relay-|relay-[^-]+-)/.test(String(id || ""));
}

async function probeBuiltinsWithMeta(dir, opts = {}) {
  const nowMs = Date.now();
  const nowSec = Math.floor(nowMs / 1000);
  const checkedAt = new Date(nowMs).toISOString();
  const circuits = opts.circuits instanceof Map ? opts.circuits : null;
  const force = Boolean(opts.force);
  const concurrency = Math.max(1, Math.min(MAX_RELAY_CONCURRENCY, Number(opts.concurrency || MAX_RELAY_CONCURRENCY)));
  const [rawRelaysDoc, secrets, rawBalStore] = await Promise.all([
    readJsonFile(path.join(dir, "relays.json"), { relays: [] }),
    loadSecretsMap(dir),
    readJsonFile(path.join(dir, "relay_balances.json"), {}),
  ]);
  const existingRelays = Array.isArray(rawRelaysDoc) ? rawRelaysDoc : (Array.isArray(rawRelaysDoc && rawRelaysDoc.relays) ? rawRelaysDoc.relays : []);
  const relayCfgs = await discoverDshRelaysNative(existingRelays);
  const activeRelaySlugs = new Set(relayCfgs.map((cfg) => cfg.slug));
  const activeRelayGroupIds = new Set(relayCfgs.map((cfg) => relayGroupId(cfg)));

  const probeGo = async () => {
    if (isCircuitOpen(circuits, "dsh-go", nowMs, force)) return null;
    const t0 = Date.now();
    try {
      const wins = await fetchOpenCodeGoNative(opts.goOpts || {});
      if (wins && wins.length) {
        recordCircuitOk(circuits, "dsh-go", Date.now(), Date.now() - t0);
        return wins;
      }
      recordCircuitFail(circuits, "dsh-go", Date.now(), "empty_or_auth");
      return null;
    } catch {
      recordCircuitFail(circuits, "dsh-go", Date.now(), "unreachable");
      return null;
    }
  };

  const [goWins, relayResults] = await Promise.all([
    probeGo(),
    mapWithConcurrency(relayCfgs, concurrency, async (cfg) => {
      const cKey = cfg.slug;
      if (isCircuitOpen(circuits, cKey, nowMs, force)) return null;
      const t0 = Date.now();
      try {
        const secret = await resolveSecretForRelay(cfg, secrets);
        if (!secret) return null;
        const probe = await probeRelayLive(cfg, secret);
        if (!probe || !probe.ok) {
          recordCircuitFail(circuits, cKey, Date.now(), (probe && probe.code) || "probe_failed");
          return null;
        }
        recordCircuitOk(circuits, cKey, Date.now(), Number(probe.latencyMs) || (Date.now() - t0));
        return { cfg, probe };
      } catch {
        recordCircuitFail(circuits, cKey, Date.now(), "unreachable");
        return null;
      }
    }),
  ]);

  const groups = [];
  if (goWins && goWins.length) {
    groups.push({ id: "dsh-go", name: "DSH · Go", providerInstanceId: "dsh-acp", checkedAt, windows: goWins });
  }
  for (const item of relayResults) {
    if (!item) continue;
    const { cfg, probe } = item;
    const slug = cfg.slug;
    const carrier = String(cfg.carrier || "dsh").toLowerCase();
    const carrierLabel = NATIVE_CARRIER_LABELS[carrier] || (carrier ? carrier[0].toUpperCase() + carrier.slice(1) : "DSH");
    const burn = probe.balance != null ? nativeTodayBurn(rawBalStore, slug, Number(probe.balance), nowSec) : 0;
    let lbl = String(probe.label || "");
    if (burn > 0 && lbl.startsWith("余额 ") && !lbl.includes("今日-")) {
      lbl = `${lbl} · 今日-${probe.unit || ""}${nativeFmtNum(burn)}`;
    }
    const usedPct = probe.unlimited ? 0 : (lbl.startsWith("余额 ") ? (Number(probe.balance) > 0 ? 0 : 100) : 0);
    const win = { id: `relay_${slug}_bal`, kind: "other", label: lbl || "不限额", usedPercent: usedPct };
    const id = relayGroupId(cfg);
    if (carrier === "balances") {
      groups.push({ id, name: `余额 · ${cfg.label}`, plan: cfg.tag || "中转", providerInstanceId: "balances", checkedAt, windows: [win] });
    } else if (carrier === "standalone") {
      groups.push({ id, name: cfg.label, plan: cfg.tag || "中转", providerInstanceId: `relay-${slug}`, checkedAt, windows: [win] });
    } else {
      groups.push({
        id,
        name: `${carrierLabel} · ${cfg.label}`,
        plan: cfg.tag || "中转",
        providerInstanceId: carrier === "dsh" ? "dsh-acp" : carrier,
        checkedAt,
        windows: [win],
      });
    }
  }
  return { groups, activeRelayGroupIds, activeRelaySlugs };
}

export async function probeBuiltinsOnce(dir, opts = {}) {
  return (await probeBuiltinsWithMeta(dir, opts)).groups;
}

export function createNativePoller(dir, opts = {}) {
  const cachePath = path.join(dir, NATIVE_CACHE_FILE);
  const pollMs = Number(opts.pollMs || NATIVE_POLL_MS);
  const lastGood = new Map();
  const circuits = new Map();
  let inFlight = null;
  let stopped = false;

  const getCircuitState = () => {
    const out = {};
    for (const [k, c] of circuits.entries()) {
      out[k] = {
        fails: c.fails || 0,
        openUntilMs: c.nextRetryAt || 0,
        lastOkAt: c.lastOkAt || 0,
        latencyMs: c.latencyMs || 0,
      };
    }
    return out;
  };

  const snapshotGroups = () => {
    const now = Date.now();
    const out = [];
    for (const [id, rec] of lastGood.entries()) {
      if (rec && rec.group && now - rec.at <= NATIVE_TTL_MS) out.push(rec.group);
      else lastGood.delete(id);
    }
    return out;
  };

  const hydrate = async () => {
    const saved = await readJsonFile(cachePath, null);
    if (!saved || typeof saved !== "object" || !Array.isArray(saved.groups)) return;
    const savedAt = Number(saved.at || 0);
    if (!savedAt || Date.now() - savedAt > NATIVE_TTL_MS) return;
    for (const g of saved.groups) {
      if (g && typeof g.id === "string" && Array.isArray(g.windows) && g.windows.length) {
        if (!lastGood.has(g.id)) lastGood.set(g.id, { at: savedAt, group: g });
      }
    }
  };

  const refreshNow = async (refreshOpts = {}) => {
    if (stopped) return snapshotGroups();
    if (inFlight && !(refreshOpts && refreshOpts.force)) return inFlight;
    if (inFlight && refreshOpts && refreshOpts.force) {
      await inFlight;
      if (stopped) return snapshotGroups();
    }
    inFlight = (async () => {
      try {
        const { groups: fresh, activeRelayGroupIds, activeRelaySlugs } = await probeBuiltinsWithMeta(dir, {
          ...opts,
          circuits,
          force: Boolean(refreshOpts && refreshOpts.force),
        });
        const now = Date.now();
        let evicted = 0;
        for (const id of Array.from(lastGood.keys())) {
          if (isRelayGroupId(id) && !activeRelayGroupIds.has(id)) {
            lastGood.delete(id);
            evicted++;
          }
        }
        for (const key of Array.from(circuits.keys())) {
          if (key !== "dsh-go" && !activeRelaySlugs.has(key)) {
            circuits.delete(key);
          }
        }
        for (const g of fresh) lastGood.set(g.id, { at: now, group: g });
        const all = snapshotGroups();
        if (!stopped && (fresh.length > 0 || evicted > 0)) {
          await atomicWritePrivateJson(cachePath, { at: now, groups: all }, { backup: true }).catch(() => {});
        }
        return all;
      } catch {
        return snapshotGroups();
      } finally {
        inFlight = null;
      }
    })();
    return inFlight;
  };

  const hydrated = hydrate();
  const ready = hydrated.then(() => { if (!stopped) void refreshNow(); });
  const timer = setInterval(() => { if (!stopped) void refreshNow(); }, pollMs);
  const timerRef = /** @type {any} */ (timer);
  if (timerRef && typeof timerRef.unref === "function") timerRef.unref();

  return {
    hydrated,
    ready,
    getGroups: snapshotGroups,
    getCircuitState,
    refreshNow,
    stop() {
      stopped = true;
      clearInterval(timer);
      return inFlight ? inFlight.catch(() => {}) : Promise.resolve();
    },
  };
}
