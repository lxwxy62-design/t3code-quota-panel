// Read-only + safe relay management T3X background bridge for T3 Quota Panel v1.4.0 (apiVersion 11, entries.server).
// Generated deterministically by scripts/build_bundle.py from src/shared/protocol_specs.json and src/t3x/server/{secrets,probes,scanner,self_heal,index}.mjs.
import { spawn, spawnSync } from "node:child_process";
import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import fs from "node:fs";
import http from "node:http";

const PROTOCOL_SPECS = {
  "knownProtocols": [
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
    "qwen",
    "dashscope",
    "openai_billing",
    "credits",
    "custom",
    "budget"
  ],
  "aliases": {
    "moonshot": "kimi",
    "zhipu": "glm",
    "dashscope": "qwen"
  },
  "hostRules": [
    [
      "openrouter.ai",
      "openrouter"
    ],
    [
      "api.deepseek.com",
      "deepseek"
    ],
    [
      "siliconflow.",
      "siliconflow"
    ],
    [
      "moonshot.",
      "kimi"
    ],
    [
      "bigmodel.cn",
      "glm"
    ],
    [
      "api.minimax.",
      "minimax"
    ],
    [
      "minimaxi.",
      "minimax"
    ],
    [
      "dashscope.",
      "qwen"
    ]
  ],
  "statusPriority": {
    "401": 4,
    "403": 3,
    "429": 2,
    "404": 1
  },
  "endpoints": {
    "newapi-user": [
      [
        "/api/user/self",
        "newapi-user"
      ]
    ],
    "openrouter": [
      [
        "/api/v1/credits",
        "openrouter"
      ],
      [
        "/api/v1/auth/key",
        "openrouter_key"
      ]
    ],
    "deepseek": [
      [
        "/user/balance",
        "deepseek"
      ]
    ],
    "siliconflow": [
      [
        "/v1/user/info",
        "siliconflow"
      ]
    ],
    "kimi": [
      [
        "/v1/users/me/balance",
        "kimi"
      ]
    ],
    "glm": [
      [
        "/api/monitor/usage/quota/limit",
        "glm"
      ],
      [
        "/api/paas/v4/account/balance",
        "glm"
      ],
      [
        "/v1/credits",
        "credits"
      ]
    ],
    "qwen": [
      [
        "/v1/credits",
        "qwen"
      ],
      [
        "/api/v1/credits",
        "qwen"
      ]
    ],
    "minimax": [
      [
        "/v1/api/openplatform/coding_plan/remains",
        "minimax"
      ],
      [
        "/v1/credits",
        "credits"
      ]
    ],
    "openai_billing": [
      [
        "/dashboard/billing/credit_grants",
        "openai_billing"
      ]
    ],
    "credits": [
      [
        "/v1/credits",
        "credits"
      ],
      [
        "/api/v1/credits",
        "credits"
      ]
    ],
    "oneapi": [
      [
        "/api/usage/token/",
        "oneapi"
      ]
    ],
    "newapi": [
      [
        "/api/usage/token/",
        "newapi"
      ]
    ],
    "workbuddy": [
      [
        "/api/usage/token/",
        "workbuddy"
      ]
    ],
    "auto": [
      [
        "/api/usage/token/",
        "oneapi"
      ],
      [
        "/v1/credits",
        "credits"
      ],
      [
        "/api/v1/credits",
        "credits"
      ],
      [
        "/dashboard/billing/credit_grants",
        "openai_billing"
      ]
    ]
  }
};
const secretsFileCache = new Map();
const decryptedCache = new Map();

export function clearSecretsCache() {
  secretsFileCache.clear();
  decryptedCache.clear();
}

export const FORBIDDEN_HEADERS = new Set([
  "host",
  "authorization",
  "cookie",
  "proxy-authorization",
  "content-length",
  "transfer-encoding",
  "connection",
]);

export function quotaDir() {
  return path.join(os.homedir(), ".t3", "dsh-go-quota");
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

export function hostSummary(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || "").trim());
    return parsed.host || "";
  } catch {
    return "";
  }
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

export async function readJsonFile(filePath, fallback) {
  try {
    const raw = await fsp.readFile(filePath, "utf8");
    return JSON.parse(raw.replace(/^\uFEFF/, ""));
  } catch {
    return fallback;
  }
}

export function dpapiProtect(plain) {
  const s = String(plain || "");
  if (!s) return "";
  if (s.startsWith("dpapi:")) return s;
  if (process.platform !== "win32") return s;
  const ps = [
    "$ErrorActionPreference='Stop'",
    "Add-Type -AssemblyName System.Security",
    "$text=[Console]::In.ReadToEnd()",
    "$bytes=[System.Text.Encoding]::UTF8.GetBytes($text)",
    "$enc=[System.Security.Cryptography.ProtectedData]::Protect($bytes,$null,[System.Security.Cryptography.DataProtectionScope]::CurrentUser)",
    "[Console]::Out.Write('dpapi:' + [Convert]::ToBase64String($enc))",
  ].join("; ");
  const res = spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", ps], {
    input: s,
    encoding: "utf8",
    windowsHide: true,
    timeout: 8000,
  });
  if (res.status === 0 && res.stdout && res.stdout.trim().startsWith("dpapi:")) {
    return res.stdout.trim();
  }
  throw new Error("DPAPI protect failed");
}

export function dpapiUnprotect(stored) {
  const s = String(stored || "").trim();
  if (!s) return "";
  if (!s.startsWith("dpapi:")) return s;
  if (process.platform !== "win32") return "";
  const ps = [
    "$ErrorActionPreference='Stop'",
    "Add-Type -AssemblyName System.Security",
    "$b64=[Console]::In.ReadToEnd().Trim()",
    "$enc=[Convert]::FromBase64String($b64)",
    "$dec=[System.Security.Cryptography.ProtectedData]::Unprotect($enc,$null,[System.Security.Cryptography.DataProtectionScope]::CurrentUser)",
    "[Console]::Out.Write([System.Text.Encoding]::UTF8.GetString($dec))",
  ].join("; ");
  const res = spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", ps], {
    input: s.slice(6),
    encoding: "utf8",
    windowsHide: true,
    timeout: 8000,
  });
  if (res.status === 0 && typeof res.stdout === "string") {
    return res.stdout.trim();
  }
  return "";
}

function runPsStdinAsync(script, inputStr, timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    const child = spawn("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", script], {
      windowsHide: true,
      stdio: ["pipe", "pipe", "ignore"],
    });
    let out = "";
    let settled = false;
    const done = (fn, val) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      fn(val);
    };
    const timer = setTimeout(() => {
      try { child.kill(); } catch {}
      done(reject, new Error("DPAPI timeout"));
    }, timeoutMs);
    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (chunk) => { out += chunk; });
    child.on("error", (err) => done(reject, err));
    child.on("close", (code) => {
      if (code === 0) done(resolve, out);
      else done(reject, new Error(`DPAPI exit ${code}`));
    });
    child.stdin.on("error", () => {});
    child.stdin.end(inputStr, "utf8");
  });
}

export async function dpapiProtectBatchAsync(plainList) {
  const arr = Array.isArray(plainList) ? plainList.map((x) => String(x || "")) : [];
  if (!arr.length) return [];
  if (process.platform !== "win32") return arr;
  const needIdx = [];
  const needVals = [];
  const out = [...arr];
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] && !arr[i].startsWith("dpapi:")) {
      needIdx.push(i);
      needVals.push(arr[i]);
    }
  }
  if (!needVals.length) return out;
  const ps = [
    "$ErrorActionPreference='Stop'",
    "Add-Type -AssemblyName System.Security",
    "$in=[Console]::In.ReadToEnd() | ConvertFrom-Json",
    "$res=@()",
    "foreach ($t in @($in)) {",
    "  $b=[System.Text.Encoding]::UTF8.GetBytes([string]$t)",
    "  $e=[System.Security.Cryptography.ProtectedData]::Protect($b,$null,[System.Security.Cryptography.DataProtectionScope]::CurrentUser)",
    "  $res+=('dpapi:'+[Convert]::ToBase64String($e))",
    "}",
    "[Console]::Out.Write(($res | ConvertTo-Json -Compress))",
  ].join("; ");
  const raw = await runPsStdinAsync(ps, JSON.stringify(needVals), 12000);
  const parsed = JSON.parse(raw.trim());
  const encList = Array.isArray(parsed) ? parsed : [parsed];
  for (let j = 0; j < needIdx.length; j++) {
    const val = String(encList[j] || "").trim();
    if (!val.startsWith("dpapi:")) throw new Error("DPAPI batch protect failed");
    out[needIdx[j]] = val;
    decryptedCache.set(val, needVals[j]);
  }
  return out;
}

export async function dpapiUnprotectAsync(stored) {
  const s = String(stored || "").trim();
  if (!s) return "";
  if (!s.startsWith("dpapi:")) return s;
  if (process.platform !== "win32") return "";
  if (decryptedCache.has(s)) return decryptedCache.get(s);
  const ps = [
    "$ErrorActionPreference='Stop'",
    "Add-Type -AssemblyName System.Security",
    "$b64=[Console]::In.ReadToEnd().Trim()",
    "$enc=[Convert]::FromBase64String($b64)",
    "$dec=[System.Security.Cryptography.ProtectedData]::Unprotect($enc,$null,[System.Security.Cryptography.DataProtectionScope]::CurrentUser)",
    "[Console]::Out.Write([System.Text.Encoding]::UTF8.GetString($dec))",
  ].join("; ");
  try {
    const out = (await runPsStdinAsync(ps, s.slice(6), 10000)).trim();
    if (out) decryptedCache.set(s, out);
    return out;
  } catch {
    return "";
  }
}

export async function loadSecretsMap(dir = quotaDir()) {
  const fp = path.join(dir, "secrets.json");
  try {
    const st = await fsp.stat(fp);
    const cached = secretsFileCache.get(fp);
    if (cached && cached.mtimeMs === st.mtimeMs && cached.size === st.size) {
      return { ...cached.data };
    }
    const raw = JSON.parse((await fsp.readFile(fp, "utf8")).replace(/^\uFEFF/, ""));
    const map = raw && typeof raw === "object" && !Array.isArray(raw) ? { ...raw } : {};
    secretsFileCache.set(fp, { mtimeMs: st.mtimeMs, size: st.size, data: map });
    return { ...map };
  } catch {
    secretsFileCache.delete(fp);
    return {};
  }
}

export async function saveSecretsMap(secretsMap, dir = quotaDir()) {
  const entries = [];
  for (const [k, v] of Object.entries(secretsMap || {})) {
    if (typeof v !== "string" || !v.trim()) continue;
    entries.push([k, v.trim()]);
  }
  const encrypted = process.platform === "win32" && entries.length
    ? await dpapiProtectBatchAsync(entries.map((x) => x[1]))
    : entries.map((x) => x[1]);
  const out = {};
  for (let i = 0; i < entries.length; i++) {
    out[entries[i][0]] = encrypted[i];
  }
  const fp = path.join(dir, "secrets.json");
  await atomicWritePrivateJson(fp, out);
  clearSecretsCache();
  for (let i = 0; i < entries.length; i++) {
    if (encrypted[i].startsWith("dpapi:")) decryptedCache.set(encrypted[i], entries[i][1]);
  }
  return out;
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
    const stored = secretsMap[ref].trim();
    return stored.startsWith("dpapi:") ? await dpapiUnprotectAsync(stored) : stored;
  }
  return "";
}

const _loadedProtocolSpecs = (typeof PROTOCOL_SPECS !== "undefined" && PROTOCOL_SPECS && PROTOCOL_SPECS.endpoints)
  ? PROTOCOL_SPECS
  : JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, "..", "..", "shared", "protocol_specs.json"), "utf8"));

export const KNOWN_PROTOCOLS = new Set(_loadedProtocolSpecs.knownProtocols);

const STATUS_PRIORITY = _loadedProtocolSpecs.statusPriority;

export function pickHigherPriorityStatus(prev, next) {
  const pScore = STATUS_PRIORITY[String(prev)] || (prev > 0 ? 0.5 : 0);
  const nScore = STATUS_PRIORITY[String(next)] || (next > 0 ? 0.5 : 0);
  return nScore >= pScore ? next : prev;
}

export function inferProtocol(baseUrl, hint) {
  const h = String(hint || "").trim().toLowerCase();
  const aliases = _loadedProtocolSpecs.aliases || {};
  if (KNOWN_PROTOCOLS.has(h)) return aliases[h] || h;
  try {
    const host = new URL(String(baseUrl || "").trim()).hostname.toLowerCase();
    for (const [needle, proto] of _loadedProtocolSpecs.hostRules || []) {
      if (host.includes(needle)) return proto;
    }
  } catch {}
  return "auto";
}

export function parseFiniteNum(v) {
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

function parseCodingPlanSummary(data) {
  if (!data || typeof data !== "object") return null;
  const list = Array.isArray(data.limits) ? data.limits : (Array.isArray(data.quotas) ? data.quotas : (Array.isArray(data.windows) ? data.windows : null));
  if (!list || !list.length) return null;
  const active = list.filter((it) => it && typeof it === "object" && it.has_quota !== false && it.active !== false && it.enabled !== false);
  if (!active.length) return null;
  const first = active[0];
  let pct = parseFiniteNum(first.percentage ?? first.usedPercent);
  if (pct === null) {
    const pr = parseFiniteNum(first.percent_remaining);
    if (pr !== null) pct = Math.max(0, Math.min(100, 100 - pr));
  }
  if (pct === null) {
    const tot = parseFiniteNum("currentValue" in first ? first.usage : (first.total ?? first.limit));
    const used = parseFiniteNum("currentValue" in first ? first.currentValue : first.used);
    const rem = parseFiniteNum(first.remaining);
    if (tot && tot > 0) {
      if (used !== null) pct = Math.min(100, Math.max(0, (used / tot) * 100));
      else if (rem !== null) pct = Math.min(100, Math.max(0, ((tot - rem) / tot) * 100));
    }
  }
  if (pct === null) return null;
  const left = Math.max(0, Math.min(100, Math.round((100 - pct) * 10) / 10));
  return {
    unlimited: false,
    balance: null,
    unit: "",
    label: `Coding Plan ${active.length} 窗口 · 剩 ${fmtNum(left)}%`,
    labelEn: `Coding Plan (${active.length} window${active.length > 1 ? "s" : ""}) · ${fmtNum(left)}% left`,
  };
}

export function parseProbePayload(proto, payload, cfg) {
  if (!payload || typeof payload !== "object") return null;
  const mkBal = (rem, u) => ({
    unlimited: false,
    balance: rem,
    unit: u,
    label: `余额 ${u}${fmtNum(rem)}`,
    labelEn: `Balance ${u}${fmtNum(rem)}`,
  });
  const mkQuota = (rem, tot, u) => ({
    unlimited: false,
    balance: rem,
    unit: u,
    label: `额度 ${u}${fmtNum(rem)}/${u}${fmtNum(tot)}`,
    labelEn: `Quota ${u}${fmtNum(rem)}/${u}${fmtNum(tot)}`,
  });
  if (proto === "oneapi" || proto === "newapi" || proto === "workbuddy") {
    if (payload.code === false || !payload.data || typeof payload.data !== "object") return null;
    if (payload.data.unlimited_quota === true) return { unlimited: true, balance: null, unit: "", label: "不限额", labelEn: "Unlimited" };
    const granted = parseFiniteNum(payload.data.total_granted);
    const used = parseFiniteNum(payload.data.total_used);
    const avail = parseFiniteNum(payload.data.total_available);
    if (granted === null || used === null || avail === null) return null;
    return mkBal(avail, "");
  }
  if (proto === "newapi-user") {
    if (payload.success === false || payload.code === false || !payload.data || typeof payload.data !== "object") return null;
    const rawQ = parseFiniteNum(payload.data.quota);
    if (rawQ === null) return null;
    const qpu = parseFiniteNum(cfg && cfg.quotaPerUnit) || 500000;
    const rem = Math.round((rawQ / qpu) * 10000) / 10000;
    const u = cfg && typeof cfg.unit === "string" ? cfg.unit : "$";
    return mkBal(rem, u);
  }
  if (proto === "openrouter_key") {
    if (payload.error) return null;
    const d = payload.data && typeof payload.data === "object" ? payload.data : payload;
    const rem = parseFiniteNum(d.limit_remaining);
    if (rem !== null) return mkBal(rem, "$");
    const lim = parseFiniteNum(d.limit);
    const use = parseFiniteNum(d.usage);
    if (lim !== null && use !== null) return mkQuota(Math.max(0, lim - use), lim, "$");
    return null;
  }
  if (proto === "deepseek") {
    const infos = Array.isArray(payload.balance_infos) ? payload.balance_infos : [];
    const chosen = infos.find((x) => String(x?.currency || "").toUpperCase() === "CNY") || infos[0];
    const bal = parseFiniteNum(chosen && chosen.total_balance);
    if (bal === null) return null;
    return mkBal(bal, currencyUnit(chosen && chosen.currency, "¥"));
  }
  if (proto === "siliconflow") {
    if (![undefined, null, 20000, true].includes(payload.code) || !payload.data) return null;
    const bal = parseFiniteNum(payload.data.totalBalance ?? payload.data.balance);
    if (bal === null) return null;
    return mkBal(bal, "¥");
  }
  if (proto === "kimi" || proto === "moonshot") {
    if (![undefined, null, 0, 200, true].includes(payload.code)) return null;
    const d = payload.data && typeof payload.data === "object" ? payload.data : payload;
    const cp = parseCodingPlanSummary(d);
    if (cp) return cp;
    const bal = parseFiniteNum(d.available_balance ?? d.cash_balance);
    if (bal === null) return null;
    return mkBal(bal, "¥");
  }
  if (proto === "glm" || proto === "zhipu") {
    if (![undefined, null, 0, 200, true].includes(payload.code)) return null;
    const d = payload.data && typeof payload.data === "object" ? payload.data : payload;
    const cp = parseCodingPlanSummary(d);
    if (cp) return cp;
    const bal = parseFiniteNum(d.available_balance ?? d.balance ?? d.remaining_credits ?? d.total_balance);
    if (bal === null) return null;
    return mkBal(bal, currencyUnit(d.currency, "¥"));
  }
  if (proto === "qwen" || proto === "dashscope") {
    if (![undefined, null, 0, 200, true].includes(payload.code)) return null;
    const d = payload.data && typeof payload.data === "object" ? payload.data : payload;
    const cp = parseCodingPlanSummary(d);
    if (cp) return cp;
    const bal = parseFiniteNum(d.available_balance ?? d.remaining_credits ?? d.balance ?? d.total_balance);
    if (bal !== null) return mkBal(bal, currencyUnit(d.currency, "¥"));
    return parseProbePayload("credits", payload, cfg);
  }
  if (proto === "minimax") {
    if (Array.isArray(payload.model_remains) && payload.model_remains.length) {
      const first = payload.model_remains[0];
      const total = parseFiniteNum(first && first.current_interval_total_count);
      const rem = parseFiniteNum(first && first.current_interval_usage_count);
      if (total && rem !== null) return mkQuota(rem, total, "");
    }
    const d = payload.data && typeof payload.data === "object" ? payload.data : payload;
    const bal = parseFiniteNum(d.total_remains ?? d.available_balance ?? d.balance ?? d.remaining_credits);
    if (bal === null) return null;
    return mkBal(bal, currencyUnit(d.currency, "¥"));
  }
  if (proto === "openai_billing") {
    if (payload.error) return null;
    const avail = parseFiniteNum(payload.total_available);
    const granted = parseFiniteNum(payload.total_granted);
    const used = parseFiniteNum(payload.total_used);
    const rem = avail !== null ? avail : (granted !== null && used !== null ? Math.max(0, granted - used) : null);
    if (rem === null) return null;
    return mkBal(rem, "$");
  }
  if (proto === "credits" || proto === "openrouter") {
    if (payload.code === false || payload.error) return null;
    const d = payload.data && typeof payload.data === "object" ? payload.data : payload;
    const total = parseFiniteNum(d.total_credits);
    const used = parseFiniteNum(d.total_usage ?? d.used_credits);
    const rem = parseFiniteNum(d.remaining_credits) ?? (total !== null && used !== null ? Math.max(0, total - used) : null);
    const u = currencyUnit(d.currency, proto === "openrouter" ? "$" : "");
    if (rem !== null) return total ? mkQuota(rem, total, u) : mkBal(rem, u);
    const alt = parseFiniteNum(d.available_credits ?? d.credits ?? d.balance ?? d.remaining);
    if (alt !== null) return mkBal(alt, u);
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
    if (tot && tot > 0) return mkQuota(remS, tot / div, u);
    return mkBal(remS, u);
  }
  return null;
}

export async function probeRelayLive(cfg, secretValue) {
  const protoHint = inferProtocol(cfg && (cfg.baseURL || cfg.baseUrl || cfg.url), cfg && cfg.protocol);
  if (protoHint === "budget") {
    const total = parseFiniteNum(cfg && cfg.budgetTotal);
    const u = (cfg && typeof cfg.unit === "string" && cfg.unit) ? cfg.unit : "$";
    return {
      ok: true,
      status: 200,
      protocol: "budget",
      code: "budget_ok",
      label: total && total > 0 ? `预算 ${u}${fmtNum(total)}` : "纯花费模式",
      labelEn: total && total > 0 ? `Budget ${u}${fmtNum(total)}` : "Spend-only mode",
      message: total && total > 0 ? `本地账本就绪：预算 ${u}${fmtNum(total)}` : "本地账本就绪：纯花费模式",
      messageEn: total && total > 0 ? `Local ledger ready: ${u}${fmtNum(total)} budget` : "Local ledger ready: spend-only mode",
    };
  }
  const baseUrl = String((cfg && (cfg.baseURL || cfg.baseUrl || cfg.url)) || "").trim();
  if (!isSafeRelayUrl(baseUrl)) {
    return {
      ok: false,
      status: 0,
      code: "unsafe_url",
      message: "仅支持 https:// 或本机 http://127.0.0.1 地址",
      messageEn: "Only https:// or local http://127.0.0.1 URLs are allowed",
    };
  }
  const token = String(secretValue || "").trim();
  if (!token) {
    return {
      ok: false,
      status: 0,
      code: "missing_key",
      message: "未找到可用密钥（请填写环境变量或本机密钥）",
      messageEn: "No API key found (configure env var or local secret)",
    };
  }
  const rootUrl = baseUrl.replace(/\/+$/, "").replace(/\/v1\/?$/, "");
  const proto = protoHint;
  const extraHeaders = sanitizeHeaders(cfg && cfg.headers);
  if (proto === "newapi-user") {
    const uid = String((cfg && cfg.userId) || "").trim();
    const uhdr = String((cfg && cfg.userIdHeader) || "New-Api-User").trim();
    if (uid && /^[A-Za-z0-9-]+$/.test(uhdr)) extraHeaders[uhdr] = uid;
  }

  let steps = [];
  if (proto === "newapi-user") steps = _loadedProtocolSpecs.endpoints["newapi-user"];
  else if (proto === "custom") {
    const ep = String((cfg && cfg.endpoint) || "").trim();
    if (!isSafeRelPath(ep)) {
      return {
        ok: false,
        status: 0,
        code: "unsafe_path",
        message: "自定义路径须以 / 开头且不含 ..",
        messageEn: "Custom endpoint must start with / and exclude ..",
      };
    }
    steps = [[ep, "custom"]];
  } else {
    const aliases = _loadedProtocolSpecs.aliases || {};
    const canon = aliases[proto] || proto;
    steps = _loadedProtocolSpecs.endpoints[canon] || _loadedProtocolSpecs.endpoints.auto;
  }

  let lastStatus = 0;
  let lastErr = "";
  let lastErrEn = "";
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
        lastStatus = pickHigherPriorityStatus(lastStatus, resp.status);
        return null;
      }
      return await resp.json();
    } catch (err) {
      if (err && err.name === "AbortError") {
        lastErr = "请求超时";
        lastErrEn = "Request timed out";
      } else {
        lastErr = "网络不可达或重定向被拦截";
        lastErrEn = "Network unreachable or redirect blocked";
      }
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
      return {
        ok: true,
        status: 200,
        protocol: proto,
        code: "ok",
        message: `成功：${parsed.label}`,
        messageEn: `OK: ${parsed.labelEn || parsed.label}`,
        ...parsed,
      };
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
      return {
        ok: true,
        status: 200,
        protocol: proto,
        code: "ok",
        balance: avail,
        unit: "$",
        unlimited: false,
        label: `余额 $${fmtNum(avail)}`,
        labelEn: `Balance $${fmtNum(avail)}`,
        message: `成功：余额 $${fmtNum(avail)}`,
        messageEn: `OK: Balance $${fmtNum(avail)}`,
      };
    }
  }

  let msg = "响应格式未识别";
  let msgEn = "Unrecognized response format";
  if (lastStatus === 401) {
    msg = "401 密钥无效";
    msgEn = "401 Invalid API key";
  } else if (lastStatus === 403) {
    msg = "403 权限不足（New-API 请检查访问令牌与 User ID）";
    msgEn = "403 Forbidden (check access token and New-Api-User ID)";
  } else if (lastStatus === 429) {
    msg = "429 请求过于频繁，请稍后重试";
    msgEn = "429 Rate limited, retry shortly";
  } else if (lastStatus === 404) {
    msg = (proto === "oneapi" || proto === "newapi") ? "404 该站已关闭令牌查额，建议切 New-API 账户模式" : "404 接口不存在";
    msgEn = (proto === "oneapi" || proto === "newapi") ? "404 Token endpoint disabled — try New-API Account mode" : "404 Endpoint not found";
  } else if (lastStatus > 0) {
    msg = `HTTP ${lastStatus}`;
    msgEn = `HTTP ${lastStatus}`;
  } else if (lastErr) {
    msg = lastErr;
    msgEn = lastErrEn || lastErr;
  }
  return { ok: false, status: lastStatus, code: lastStatus ? `http_${lastStatus}` : "probe_failed", message: msg, messageEn: msgEn };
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

  try {
    const text = await fsp.readFile(path.join(home, ".codex", "config.toml"), "utf8");
    const m = /(?:^|\n)\s*(?:openai_)?base_url\s*=\s*["']([^"']+)["']/i.exec(text);
    if (m && !/api\.openai\.com/i.test(m[1])) addCandidate("codex", "codex-custom", "Codex Relay", m[1], "OPENAI_API_KEY", "auto");
  } catch {}

  try {
    const doc = await readJsonFile(path.join(home, ".claude", "settings.json"), null);
    const url = doc && doc.env && doc.env.ANTHROPIC_BASE_URL;
    if (url && !/api\.anthropic\.com/i.test(url)) addCandidate("claude", "claude-custom", "Claude Relay", url, "ANTHROPIC_AUTH_TOKEN", "auto");
  } catch {}

  try {
    const doc = await readJsonFile(path.join(home, ".config", "opencode", "opencode.json"), null);
    if (doc && doc.provider && typeof doc.provider === "object") {
      for (const [pid, cfg] of Object.entries(doc.provider)) {
        const url = cfg && cfg.options && cfg.options.baseURL;
        if (url) addCandidate("opencode", pid, (cfg && cfg.name) || pid, url, "", "auto");
      }
    }
  } catch {}

  const knownEnvs = [
    ["OPENROUTER_API_KEY", "openrouter", "OpenRouter", "https://openrouter.ai/api/v1", "openrouter"],
    ["DEEPSEEK_API_KEY", "deepseek", "DeepSeek", "https://api.deepseek.com", "deepseek"],
    ["SILICONFLOW_API_KEY", "siliconflow", "SiliconFlow", "https://api.siliconflow.cn", "siliconflow"],
    ["MOONSHOT_API_KEY", "kimi", "Kimi", "https://api.moonshot.cn", "kimi"],
    ["GLM_API_KEY", "glm", "GLM", "https://open.bigmodel.cn/api/paas/v4", "glm"],
    ["MINIMAX_API_KEY", "minimax", "MiniMax", "https://api.minimax.chat", "minimax"],
    ["DASHSCOPE_API_KEY", "qwen", "Qwen", "https://dashscope.aliyuncs.com/compatible-mode/v1", "qwen"],
  ];
  for (const [envKey, id, label, url, proto] of knownEnvs) {
    if (process.env[envKey] && String(process.env[envKey]).trim()) {
      addCandidate("env", id, label, url, envKey, proto);
    }
  }
  return candidates;
}

export const MIN_HEAL_INTERVAL_MS = 300000;
let lastHealAttemptAt = 0;

export function resetHealCooldown() {
  lastHealAttemptAt = 0;
}

export function buildHealCommand(platform = process.platform, uid = typeof process.getuid === "function" ? process.getuid() : 0) {
  if (platform === "win32") return { cmd: "schtasks.exe", args: ["/Run", "/TN", "T3-DSH-Go-Quota"] };
  if (platform === "darwin") return { cmd: "launchctl", args: ["kickstart", "-k", `gui/${uid}/com.t3code.quota-source`] };
  return { cmd: "systemctl", args: ["--user", "start", "t3-quota-source.service"] };
}

export function ensureCollectorAlive(opts = {}) {
  const dir = opts.dir || quotaDir();
  const routeExists = typeof opts.routeExists === "boolean" ? opts.routeExists : fs.existsSync(path.join(dir, "route"));
  if (!routeExists) return { attempted: false, reason: "no_collector_installed" };
  const now = Number.isFinite(opts.nowMs) ? opts.nowMs : Date.now();
  if (!opts.force && lastHealAttemptAt > 0 && now - lastHealAttemptAt < MIN_HEAL_INTERVAL_MS) {
    return { attempted: false, reason: "cooldown" };
  }
  lastHealAttemptAt = now;
  const spec = buildHealCommand(opts.platform || process.platform, opts.uid);
  try {
    if (typeof opts.execFn === "function") {
      opts.execFn(spec.cmd, spec.args);
      return { attempted: true, ...spec };
    }
    const child = spawn(spec.cmd, spec.args, {
      detached: true,
      stdio: "ignore",
      windowsHide: true,
    });
    child.on("error", () => {});
    child.unref();
    return { attempted: true, ...spec };
  } catch {
    return { attempted: false, reason: "spawn_error" };
  }
}

// Read-only + safe relay management T3X background bridge for T3 Quota Panel v1.3.0 (apiVersion 11, entries.server).
// Exposes 7-day samples, relay balance history, read-only health summary, DPAPI/0600 relay config CRUD/testing, budget ledgers, local config scan, collector self-healing, and throttled loopback refresh.
// Never prints, logs, or returns route tokens, plaintext API keys, or secret values. Cross-platform (Windows/macOS/Linux).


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
