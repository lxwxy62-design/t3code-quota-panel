// Read-only + safe relay management T3X background bridge for T3 Quota Panel v1.2.0 (apiVersion 11, entries.server).
// Exposes 7-day samples, relay balance history, read-only health summary, relay config CRUD/testing (secrets stored only in 0600 secrets.json), local config scan, and throttled loopback refresh.
// Never prints, logs, or returns route tokens, plaintext API keys, or secret values. Cross-platform (Windows/macOS/Linux).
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
  fx: "fx",
  balances: "balances",
};

const FORBIDDEN_HEADERS = new Set([
  "host",
  "authorization",
  "cookie",
  "proxy-authorization",
  "content-length",
  "transfer-encoding",
  "connection",
]);

const KNOWN_PROTOCOLS = new Set([
  "auto",
  "oneapi",
  "newapi",
  "newapi-user",
  "workbuddy",
  "openrouter",
  "deepseek",
  "siliconflow",
  "moonshot",
  "kimi",
  "glm",
  "zhipu",
  "minimax",
  "openai_billing",
  "credits",
  "custom",
]);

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

export function isSafeRelayUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || "").trim());
    if (parsed.protocol === "https:" && Boolean(parsed.hostname)) return true;
    const h = String(parsed.hostname || "").toLowerCase();
    if (parsed.protocol === "http:" && (h === "127.0.0.1" || h === "localhost" || h === "::1" || h === "[::1]")) return true;
    return false;
  } catch {
    return false;
  }
}

export function isSafeRelPath(rawPath) {
  const s = String(rawPath || "").trim();
  if (!s || s.length > 160 || !s.startsWith("/")) return false;
  if (s.includes("..") || s.includes("://") || /[\r\n\0]/.test(s)) return false;
  return true;
}

export function sanitizeHeaders(raw) {
  const out = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw)) {
    const ks = String(k || "").trim();
    const vs = String(v || "").trim();
    if (!ks || !vs || ks.length > 64 || vs.length > 256) continue;
    if (!/^[A-Za-z0-9-]+$/.test(ks)) continue;
    if (/[\r\n]/.test(vs) || FORBIDDEN_HEADERS.has(ks.toLowerCase())) continue;
    out[ks] = vs;
  }
  return out;
}

export function slugifyRelayId(raw) {
  return String(raw || "")
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "relay";
}

function hostSummary(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || "").trim());
    return parsed.host || "";
  } catch {
    return "";
  }
}

function inferProtocol(baseUrl, hint) {
  const h = String(hint || "").trim().toLowerCase();
  if (KNOWN_PROTOCOLS.has(h)) {
    if (h === "moonshot") return "kimi";
    if (h === "zhipu") return "glm";
    return h;
  }
  try {
    const host = new URL(String(baseUrl || "").trim()).hostname.toLowerCase();
    if (host.includes("openrouter.ai")) return "openrouter";
    if (host.includes("api.deepseek.com")) return "deepseek";
    if (host.includes("siliconflow.")) return "siliconflow";
    if (host.includes("moonshot.")) return "kimi";
    if (host.includes("bigmodel.cn")) return "glm";
    if (host.includes("api.minimax.") || host.includes("minimaxi.")) return "minimax";
  } catch {}
  return "auto";
}

export async function atomicWritePrivateJson(filePath, obj) {
  await fsp.mkdir(path.dirname(filePath), { recursive: true });
  const tmp = path.join(path.dirname(filePath), `.${path.basename(filePath)}.${process.pid}.${Date.now()}.tmp`);
  const payload = JSON.stringify(obj, null, 2) + "\n";
  try {
    await fsp.writeFile(tmp, payload, { encoding: "utf8", mode: 0o600 });
    await fsp.rename(tmp, filePath);
    if (process.platform !== "win32") {
      try { await fsp.chmod(filePath, 0o600); } catch {}
    }
  } finally {
    try { await fsp.unlink(tmp); } catch {}
  }
}

async function readJsonFile(filePath, fallback) {
  try {
    const raw = await fsp.readFile(filePath, "utf8");
    return JSON.parse(raw.replace(/^\uFEFF/, ""));
  } catch {
    return fallback;
  }
}

async function loadDshCredentialRef(envName) {
  if (!envName) return "";
  try {
    const raw = await fsp.readFile(path.join(os.homedir(), ".dsh", ".credentials.yaml"), "utf8");
    const lines = raw.split(/\r?\n/);
    let inRefs = false;
    for (const line of lines) {
      if (/^refs\s*:/i.test(line.trim()) && !/^\s+/.test(line)) { inRefs = true; continue; }
      if (inRefs) {
        if (/^\S/.test(line)) { inRefs = false; continue; }
        const m = new RegExp(`^\\s+${envName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*:\\s*(.+?)\\s*$`).exec(line);
        if (m) return m[1].replace(/^["']|["']$/g, "").trim();
      }
    }
  } catch {}
  return "";
}

export async function resolveSecretForRelay(entry, secretsMap, explicitSecret) {
  const direct = String(explicitSecret || "").trim();
  if (direct) return direct;
  const envName = String((entry && entry.apiKeyEnv) || "").trim();
  if (envName) {
    if (process.env[envName] && String(process.env[envName]).trim()) return String(process.env[envName]).trim();
    const fromDsh = await loadDshCredentialRef(envName);
    if (fromDsh) return fromDsh;
  }
  const ref = String((entry && entry.secretRef) || "").trim();
  if (ref && secretsMap && typeof secretsMap === "object" && typeof secretsMap[ref] === "string" && secretsMap[ref].trim()) {
    return secretsMap[ref].trim();
  }
  return "";
}

function parseFiniteNum(v) {
  if (typeof v === "boolean" || v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function currencyUnit(code, fallback = "") {
  const c = String(code || "").trim().toUpperCase();
  if (c === "CNY" || c === "RMB" || c === "¥") return "¥";
  if (c === "USD" || c === "$") return "$";
  return fallback;
}

function fmtNum(val) {
  if (!Number.isFinite(val) || val < 0) return "0";
  return Math.abs(val - Math.round(val)) < 0.05 ? String(Math.round(val)) : val.toFixed(1);
}

function extractJsonPath(obj, dotPath) {
  const parts = String(dotPath || "").trim().split(".").filter(Boolean);
  if (!parts.length || parts.length > 8) return undefined;
  let cur = obj;
  for (const part of parts) {
    if (cur && typeof cur === "object" && !Array.isArray(cur) && Object.prototype.hasOwnProperty.call(cur, part)) {
      cur = cur[part];
    } else if (Array.isArray(cur) && /^\d+$/.test(part)) {
      const idx = Number(part);
      if (idx < 0 || idx >= cur.length) return undefined;
      cur = cur[idx];
    } else {
      return undefined;
    }
  }
  return cur;
}

function parseProbePayload(proto, payload, cfg) {
  if (!payload || typeof payload !== "object") return null;
  if (proto === "oneapi" || proto === "newapi" || proto === "workbuddy") {
    if (payload.code === false || !payload.data || typeof payload.data !== "object") return null;
    if (payload.data.unlimited_quota === true) return { unlimited: true, balance: null, unit: "", label: "不限额" };
    const granted = parseFiniteNum(payload.data.total_granted);
    const used = parseFiniteNum(payload.data.total_used);
    const avail = parseFiniteNum(payload.data.total_available);
    if (granted === null || used === null || avail === null) return null;
    return { unlimited: false, balance: avail, unit: "", label: `余额 ${fmtNum(avail)}` };
  }
  if (proto === "newapi-user") {
    if (payload.success === false || payload.code === false || !payload.data || typeof payload.data !== "object") return null;
    const rawQ = parseFiniteNum(payload.data.quota);
    if (rawQ === null) return null;
    const qpu = parseFiniteNum(cfg && cfg.quotaPerUnit) || 500000;
    const rem = Math.round((rawQ / qpu) * 10000) / 10000;
    const u = cfg && typeof cfg.unit === "string" ? cfg.unit : "$";
    return { unlimited: false, balance: rem, unit: u, label: `余额 ${u}${fmtNum(rem)}` };
  }
  if (proto === "openrouter_key") {
    if (payload.error) return null;
    const d = payload.data && typeof payload.data === "object" ? payload.data : payload;
    const rem = parseFiniteNum(d.limit_remaining);
    if (rem !== null) return { unlimited: false, balance: rem, unit: "$", label: `余额 $${fmtNum(rem)}` };
    const lim = parseFiniteNum(d.limit);
    const use = parseFiniteNum(d.usage);
    if (lim !== null && use !== null) {
      const r = Math.max(0, lim - use);
      return { unlimited: false, balance: r, unit: "$", label: `额度 $${fmtNum(r)}/$${fmtNum(lim)}` };
    }
    return null;
  }
  if (proto === "deepseek") {
    const infos = Array.isArray(payload.balance_infos) ? payload.balance_infos : [];
    const chosen = infos.find((x) => String(x?.currency || "").toUpperCase() === "CNY") || infos[0];
    const bal = parseFiniteNum(chosen && chosen.total_balance);
    if (bal === null) return null;
    const u = currencyUnit(chosen && chosen.currency, "¥");
    return { unlimited: false, balance: bal, unit: u, label: `余额 ${u}${fmtNum(bal)}` };
  }
  if (proto === "siliconflow") {
    if (![undefined, null, 20000, true].includes(payload.code) || !payload.data) return null;
    const bal = parseFiniteNum(payload.data.totalBalance ?? payload.data.balance);
    if (bal === null) return null;
    return { unlimited: false, balance: bal, unit: "¥", label: `余额 ¥${fmtNum(bal)}` };
  }
  if (proto === "kimi" || proto === "moonshot") {
    if (![undefined, null, 0, true].includes(payload.code) || !payload.data) return null;
    const bal = parseFiniteNum(payload.data.available_balance ?? payload.data.cash_balance);
    if (bal === null) return null;
    return { unlimited: false, balance: bal, unit: "¥", label: `余额 ¥${fmtNum(bal)}` };
  }
  if (proto === "glm" || proto === "zhipu") {
    if (![undefined, null, 0, 200, true].includes(payload.code)) return null;
    const d = payload.data && typeof payload.data === "object" ? payload.data : payload;
    const bal = parseFiniteNum(d.available_balance ?? d.balance ?? d.remaining_credits ?? d.total_balance);
    if (bal === null) return null;
    const u = currencyUnit(d.currency, "¥");
    return { unlimited: false, balance: bal, unit: u, label: `余额 ${u}${fmtNum(bal)}` };
  }
  if (proto === "minimax") {
    if (Array.isArray(payload.model_remains) && payload.model_remains.length) {
      const first = payload.model_remains[0];
      const total = parseFiniteNum(first && first.current_interval_total_count);
      const rem = parseFiniteNum(first && first.current_interval_usage_count);
      if (total && rem !== null) return { unlimited: false, balance: rem, unit: "", label: `${fmtNum(rem)}/${fmtNum(total)}` };
    }
    const d = payload.data && typeof payload.data === "object" ? payload.data : payload;
    const bal = parseFiniteNum(d.total_remains ?? d.available_balance ?? d.balance ?? d.remaining_credits);
    if (bal === null) return null;
    const u = currencyUnit(d.currency, "¥");
    return { unlimited: false, balance: bal, unit: u, label: `余额 ${u}${fmtNum(bal)}` };
  }
  if (proto === "openai_billing") {
    if (payload.error) return null;
    const avail = parseFiniteNum(payload.total_available);
    const granted = parseFiniteNum(payload.total_granted);
    const used = parseFiniteNum(payload.total_used);
    const rem = avail !== null ? avail : (granted !== null && used !== null ? Math.max(0, granted - used) : null);
    if (rem === null) return null;
    return { unlimited: false, balance: rem, unit: "$", label: `余额 $${fmtNum(rem)}` };
  }
  if (proto === "credits" || proto === "openrouter") {
    if (payload.code === false || payload.error) return null;
    const d = payload.data && typeof payload.data === "object" ? payload.data : payload;
    const total = parseFiniteNum(d.total_credits);
    const used = parseFiniteNum(d.total_usage ?? d.used_credits);
    const rem = parseFiniteNum(d.remaining_credits) ?? (total !== null && used !== null ? Math.max(0, total - used) : null);
    const u = currencyUnit(d.currency, proto === "openrouter" ? "$" : "");
    if (rem !== null) return { unlimited: false, balance: rem, unit: u, label: total ? `额度 ${u}${fmtNum(rem)}/${u}${fmtNum(total)}` : `余额 ${u}${fmtNum(rem)}` };
    const alt = parseFiniteNum(d.available_credits ?? d.credits ?? d.balance ?? d.remaining);
    if (alt !== null) return { unlimited: false, balance: alt, unit: u, label: `余额 ${u}${fmtNum(alt)}` };
    return null;
  }
  if (proto === "custom") {
    const div = parseFiniteNum(cfg && cfg.divisor) || 1;
    const u = cfg && typeof cfg.unit === "string" ? cfg.unit : "";
    let rem = parseFiniteNum(extractJsonPath(payload, cfg && cfg.balancePath));
    const tot = cfg && cfg.totalPath ? parseFiniteNum(extractJsonPath(payload, cfg.totalPath)) : null;
    const used = cfg && cfg.usedPath ? parseFiniteNum(extractJsonPath(payload, cfg.usedPath)) : null;
    if (rem === null && tot !== null && used !== null) rem = Math.max(0, tot - used);
    if (rem === null) return null;
    const remS = rem / div;
    if (tot && tot > 0) return { unlimited: false, balance: remS, unit: u, label: `额度 ${u}${fmtNum(remS)}/${u}${fmtNum(tot / div)}` };
    return { unlimited: false, balance: remS, unit: u, label: `余额 ${u}${fmtNum(remS)}` };
  }
  return null;
}

export async function probeRelayLive(cfg, secretValue) {
  const baseUrl = String((cfg && (cfg.baseURL || cfg.baseUrl || cfg.url)) || "").trim();
  if (!isSafeRelayUrl(baseUrl)) {
    return { ok: false, status: 0, message: "仅支持 https:// 或本机 http://127.0.0.1 地址" };
  }
  const token = String(secretValue || "").trim();
  if (!token) {
    return { ok: false, status: 0, message: "未找到可用密钥（请填写环境变量或本机密钥）" };
  }
  const rootUrl = baseUrl.replace(/\/+$/, "").replace(/\/v1\/?$/, "");
  const proto = inferProtocol(baseUrl, cfg && cfg.protocol);
  const extraHeaders = sanitizeHeaders(cfg && cfg.headers);
  if (proto === "newapi-user") {
    const uid = String((cfg && cfg.userId) || "").trim();
    const uhdr = String((cfg && cfg.userIdHeader) || "New-Api-User").trim();
    if (uid && /^[A-Za-z0-9-]+$/.test(uhdr)) extraHeaders[uhdr] = uid;
  }

  let steps = [];
  if (proto === "newapi-user") steps = [["/api/user/self", "newapi-user"]];
  else if (proto === "custom") {
    const ep = String((cfg && cfg.endpoint) || "").trim();
    if (!isSafeRelPath(ep)) return { ok: false, status: 0, message: "自定义路径须以 / 开头且不含 .." };
    steps = [[ep, "custom"]];
  } else if (proto === "openrouter") steps = [["/api/v1/credits", "openrouter"], ["/api/v1/auth/key", "openrouter_key"]];
  else if (proto === "deepseek") steps = [["/user/balance", "deepseek"]];
  else if (proto === "siliconflow") steps = [["/v1/user/info", "siliconflow"]];
  else if (proto === "kimi" || proto === "moonshot") steps = [["/v1/users/me/balance", "kimi"]];
  else if (proto === "glm" || proto === "zhipu") steps = [["/api/paas/v4/account/balance", "glm"], ["/v1/credits", "credits"]];
  else if (proto === "minimax") steps = [["/v1/api/openplatform/coding_plan/remains", "minimax"], ["/v1/credits", "credits"]];
  else if (proto === "openai_billing") steps = [["/dashboard/billing/credit_grants", "openai_billing"]];
  else if (proto === "credits") steps = [["/v1/credits", "credits"], ["/api/v1/credits", "credits"]];
  else if (proto === "oneapi" || proto === "newapi" || proto === "workbuddy") steps = [["/api/usage/token/", proto]];
  else steps = [["/api/usage/token/", "oneapi"], ["/v1/credits", "credits"], ["/api/v1/credits", "credits"], ["/dashboard/billing/credit_grants", "openai_billing"]];

  let lastStatus = 0;
  let lastErr = "";
  const doFetchJson = async (p) => {
    const ctrl = typeof AbortController === "function" ? new AbortController() : null;
    const t = ctrl ? setTimeout(() => ctrl.abort(), 4500) : null;
    try {
      const resp = await fetch(rootUrl + p, {
        method: "GET",
        redirect: "error",
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json", ...extraHeaders },
        signal: ctrl ? ctrl.signal : undefined,
      });
      if (resp.status !== 200) {
        if (lastStatus !== 401) lastStatus = resp.status;
        return null;
      }
      return await resp.json();
    } catch (err) {
      lastErr = err && err.name === "AbortError" ? "请求超时" : "网络不可达或重定向被拦截";
      return null;
    } finally {
      if (t) clearTimeout(t);
    }
  };

  for (const [ep, pKind] of steps) {
    const data = await doFetchJson(ep);
    if (!data) continue;
    const parsed = parseProbePayload(pKind, data, cfg);
    if (parsed) {
      return { ok: true, status: 200, protocol: proto, message: `成功：${parsed.label}`, ...parsed };
    }
  }

  if (proto === "oneapi" || proto === "newapi" || proto === "auto") {
    const sub = await doFetchJson("/v1/dashboard/billing/subscription");
    const hardLimit = parseFiniteNum(sub && sub.hard_limit_usd);
    if (hardLimit !== null && hardLimit > 0) {
      const now = new Date();
      const sDate = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}-01`;
      const eDate = now.toISOString().slice(0, 10);
      const usage = await doFetchJson(`/v1/dashboard/billing/usage?start_date=${sDate}&end_date=${eDate}`);
      const cents = parseFiniteNum(usage && usage.total_usage);
      const avail = cents !== null ? Math.max(0, hardLimit - cents / 100) : hardLimit;
      return { ok: true, status: 200, protocol: proto, balance: avail, unit: "$", unlimited: false, label: `余额 $${fmtNum(avail)}`, message: `成功：余额 $${fmtNum(avail)}` };
    }
  }

  let msg = "响应格式未识别";
  if (lastStatus === 401) msg = "401 密钥无效";
  else if (lastStatus === 403) msg = "403 权限不足（New-API 请检查访问令牌与 User ID）";
  else if (lastStatus === 404) msg = (proto === "oneapi" || proto === "newapi") ? "404 该站已关闭令牌查额，建议切 New-API 账户模式" : "404 接口不存在";
  else if (lastStatus > 0) msg = `HTTP ${lastStatus}`;
  else if (lastErr) msg = lastErr;
  return { ok: false, status: lastStatus, message: msg };
}

function sanitizeRelayForUi(item, secretsMap) {
  const id = String(item.id || item.slug || item.label || "").trim();
  const slug = slugifyRelayId(id);
  const baseURL = String(item.baseURL || item.baseUrl || item.url || "").trim();
  const apiKeyEnv = String(item.apiKeyEnv || "").trim();
  const secretRef = String(item.secretRef || "").trim();
  const hasSecret = Boolean(
    (apiKeyEnv && process.env[apiKeyEnv]) ||
    (secretRef && secretsMap && typeof secretsMap[secretRef] === "string" && secretsMap[secretRef].trim())
  );
  return {
    id: id || slug,
    slug,
    label: String(item.label || id || slug).trim(),
    baseURL,
    host: hostSummary(baseURL),
    protocol: inferProtocol(baseURL, item.protocol),
    carrier: String(item.carrier || "balances").trim().toLowerCase() || "balances",
    kind: String(item.kind || "").trim(),
    apiKeyEnv,
    secretRef,
    hasSecret,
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

export async function scanLocalConfigSources(existingRelays = []) {
  const home = os.homedir();
  const existingHosts = new Set(existingRelays.map((r) => hostSummary(r.baseURL || r.baseUrl || r.url || "")).filter(Boolean));
  const candidates = [];
  const seen = new Set();
  const addCandidate = (source, id, label, baseURL, apiKeyEnv = "", protocol = "auto") => {
    if (!baseURL || !isSafeRelayUrl(baseURL)) return;
    const h = hostSummary(baseURL);
    const dedup = `${h}|${apiKeyEnv}`;
    if (!h || seen.has(dedup)) return;
    seen.add(dedup);
    candidates.push({
      source,
      id: slugifyRelayId(id || h),
      label: label || h,
      baseURL,
      host: h,
      protocol: inferProtocol(baseURL, protocol),
      apiKeyEnv: apiKeyEnv || "",
      hasEnv: Boolean(apiKeyEnv && process.env[apiKeyEnv]),
      alreadyAdded: existingHosts.has(h),
    });
  };

  // 1) DSH cordis.patch.yml (desktop & acp) — regex block scan, never touches plaintext apiKey
  for (const prof of ["desktop", "acp"]) {
    try {
      const text = await fsp.readFile(path.join(home, ".dsh", "profiles", prof, "cordis.patch.yml"), "utf8");
      const lines = text.split(/\r?\n/);
      let inProvs = false, provIndent = -1, curId = "", curBase = "", curName = "", curEnv = "", curIndent = -1;
      const flush = () => {
        if (curId && curId !== "opencode-go" && curBase) addCandidate(`dsh:${prof}`, curId, curName || curId, curBase, curEnv, "auto");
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

  // 2) ~/.codex/config.toml custom base_url
  try {
    const text = await fsp.readFile(path.join(home, ".codex", "config.toml"), "utf8");
    const m = /(?:^|\n)\s*(?:openai_)?base_url\s*=\s*["']([^"']+)["']/i.exec(text);
    if (m && !/api\.openai\.com/i.test(m[1])) addCandidate("codex", "codex-custom", "Codex Relay", m[1], "OPENAI_API_KEY", "auto");
  } catch {}

  // 3) ~/.claude/settings.json ANTHROPIC_BASE_URL
  try {
    const doc = await readJsonFile(path.join(home, ".claude", "settings.json"), null);
    const url = doc && doc.env && doc.env.ANTHROPIC_BASE_URL;
    if (url && !/api\.anthropic\.com/i.test(url)) addCandidate("claude", "claude-custom", "Claude Relay", url, "ANTHROPIC_AUTH_TOKEN", "auto");
  } catch {}

  // 4) ~/.config/opencode/opencode.json
  try {
    const doc = await readJsonFile(path.join(home, ".config", "opencode", "opencode.json"), null);
    if (doc && doc.provider && typeof doc.provider === "object") {
      for (const [pid, cfg] of Object.entries(doc.provider)) {
        const url = cfg && cfg.options && cfg.options.baseURL;
        if (url) addCandidate("opencode", pid, (cfg && cfg.name) || pid, url, "", "auto");
      }
    }
  } catch {}

  // 5) Well-known official API env-var presence checks (NEVER reads or returns key values!)
  const knownEnvs = [
    ["OPENROUTER_API_KEY", "openrouter", "OpenRouter", "https://openrouter.ai/api/v1", "openrouter"],
    ["DEEPSEEK_API_KEY", "deepseek", "DeepSeek", "https://api.deepseek.com", "deepseek"],
    ["SILICONFLOW_API_KEY", "siliconflow", "SiliconFlow", "https://api.siliconflow.cn", "siliconflow"],
    ["MOONSHOT_API_KEY", "kimi", "Kimi", "https://api.moonshot.cn", "kimi"],
    ["GLM_API_KEY", "glm", "GLM", "https://open.bigmodel.cn/api/paas/v4", "glm"],
    ["MINIMAX_API_KEY", "minimax", "MiniMax", "https://api.minimax.chat", "minimax"],
  ];
  for (const [envKey, id, label, url, proto] of knownEnvs) {
    if (process.env[envKey] && String(process.env[envKey]).trim()) {
      addCandidate("env", id, label, url, envKey, proto);
    }
  }
  return candidates;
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
  const relayList = await readRelaysDoc();
  const relayMeta = {};
  for (const item of relayList) {
    const slug = slugifyRelayId(item.id || item.slug || item.label || "");
    relayMeta[slug] = {
      warnBelow: parseFiniteNum(item.warnBelow),
      hotBelow: parseFiniteNum(item.hotBelow),
      carrier: String(item.carrier || "balances").trim().toLowerCase() || "balances",
      protocol: inferProtocol(item.baseURL || item.baseUrl || item.url || "", item.protocol),
      unit: item.unit != null ? String(item.unit) : "",
    };
  }

  return {
    hours,
    samples: downsample(series, MAX_POINTS),
    recentPoints,
    relayBalances,
    relayStats,
    relayMeta,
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

  t3x.handle("relaysList", async () => {
    const dir = quotaDir();
    const [items, secrets, config] = await Promise.all([
      readRelaysDoc(),
      readJsonFile(path.join(dir, "secrets.json"), {}),
      readCollectorConfig(),
    ]);
    return {
      relays: items.map((item) => sanitizeRelayForUi(item, secrets)),
      config,
    };
  });

  t3x.handle("relaySave", async (params) => {
    const p = params && typeof params === "object" ? params : {};
    const baseURL = String(p.baseURL || p.baseUrl || "").trim();
    const label = String(p.label || p.id || "").trim().slice(0, 36);
    if (!label) return { ok: false, error: "请输入名称" };
    if (!isSafeRelayUrl(baseURL)) return { ok: false, error: "仅支持 https:// 或本机 http://127.0.0.1 地址" };
    const protocol = inferProtocol(baseURL, p.protocol);
    if (protocol === "custom" && !isSafeRelPath(p.endpoint)) {
      return { ok: false, error: "自定义路径须以 / 开头且不含 .." };
    }
    const slug = slugifyRelayId(p.id || p.slug || label);
    const carrier = String(p.carrier || "balances").trim().toLowerCase() || "balances";
    const apiKeyEnv = String(p.apiKeyEnv || "").trim();
    const secretValue = String(p.secretValue || "").trim();
    const dir = quotaDir();
    const [items, secretsRaw] = await Promise.all([
      readRelaysDoc(),
      readJsonFile(path.join(dir, "secrets.json"), {}),
    ]);
    const secrets = secretsRaw && typeof secretsRaw === "object" && !Array.isArray(secretsRaw) ? { ...secretsRaw } : {};
    let secretRef = "";
    if (secretValue) {
      secretRef = `relay:${slug}`;
      secrets[secretRef] = secretValue;
      await atomicWritePrivateJson(path.join(dir, "secrets.json"), secrets);
    } else if (!apiKeyEnv && p.secretRef && secrets[p.secretRef]) {
      secretRef = String(p.secretRef);
    } else if (!apiKeyEnv && secrets[`relay:${slug}`]) {
      secretRef = `relay:${slug}`;
    } else if (apiKeyEnv && secrets[`relay:${slug}`]) {
      delete secrets[`relay:${slug}`];
      await atomicWritePrivateJson(path.join(dir, "secrets.json"), secrets);
    }

    if (!apiKeyEnv && !secretRef) {
      return { ok: false, error: "请填写环境变量名或直接输入密钥（仅存本机私密槽）" };
    }

    const entry = {
      id: slug,
      label,
      baseURL,
      protocol,
      carrier,
    };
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
    const wb = parseFiniteNum(p.warnBelow);
    const hb = parseFiniteNum(p.hotBelow);
    if (wb !== null) entry.warnBelow = wb;
    if (hb !== null) entry.hotBelow = hb;

    const next = items.filter((it) => slugifyRelayId(it.id || it.slug || it.label || "") !== slug);
    next.push(entry);
    await atomicWritePrivateJson(path.join(dir, "relays.json"), { relays: next });
    const refreshedLocalSource = await triggerLoopbackRefresh();
    return { ok: true, refreshedLocalSource, relays: next.map((it) => sanitizeRelayForUi(it, secrets)) };
  });

  t3x.handle("relayDelete", async (params) => {
    const slug = slugifyRelayId(params && (params.slug || params.id));
    if (!slug) return { ok: false, error: "缺少来源 ID" };
    const dir = quotaDir();
    const [items, secretsRaw] = await Promise.all([
      readRelaysDoc(),
      readJsonFile(path.join(dir, "secrets.json"), {}),
    ]);
    const secrets = secretsRaw && typeof secretsRaw === "object" && !Array.isArray(secretsRaw) ? { ...secretsRaw } : {};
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
    if (secChanged) await atomicWritePrivateJson(path.join(dir, "secrets.json"), secrets);
    const refreshedLocalSource = await triggerLoopbackRefresh();
    return { ok: true, refreshedLocalSource, relays: next.map((it) => sanitizeRelayForUi(it, secrets)) };
  });

  t3x.handle("relayTest", async (params) => {
    const p = params && typeof params === "object" ? params : {};
    const dir = quotaDir();
    const secrets = await readJsonFile(path.join(dir, "secrets.json"), {});
    const secret = await resolveSecretForRelay(p, secrets, p.secretValue);
    return probeRelayLive(p, secret);
  });

  t3x.handle("scanLocalSources", async () => {
    const items = await readRelaysDoc();
    const candidates = await scanLocalConfigSources(items);
    return { candidates };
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
