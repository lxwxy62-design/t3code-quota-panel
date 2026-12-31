// Read-only + safe relay management T3X background bridge for T3 Quota Panel v2.3.2 (apiVersion 11, entries.server).
// Generated deterministically by scripts/build_bundle.py from src/shared/protocol_specs.json and src/t3x/server/{secrets,probes,scanner,self_heal,store,native_dsh,webhook,index}.mjs.
import { spawn } from "node:child_process";
import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import http from "node:http";

const JADE_SERVER_VERSION = "2.3.2";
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
    "litellm",
    "openai_org",
    "anthropic_org",
    "openai_billing",
    "veloera",
    "sub2api",
    "onehub",
    "donehub",
    "credits",
    "custom",
    "budget"
  ],
  "aliases": {
    "moonshot": "kimi",
    "zhipu": "glm",
    "dashscope": "qwen",
    "veloera": "credits",
    "sub2api": "credits",
    "onehub": "oneapi",
    "donehub": "oneapi"
  },
  "hostRules": [
    [
      "openrouter.ai",
      "openrouter"
    ],
    [
      "api.openai.com",
      "openai_org"
    ],
    [
      "api.anthropic.com",
      "anthropic_org"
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
    "litellm": [
      [
        "/key/info",
        "litellm"
      ]
    ],
    "openai_org": [
      [
        "/v1/organization/costs",
        "openai_org"
      ]
    ],
    "anthropic_org": [
      [
        "/v1/organizations/cost_report",
        "anthropic_org"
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
        "/key/info",
        "litellm"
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
const decryptInFlight = new Map();
const writeQueues = new Map();
let _tmpSeq = 0;
let _vaultBackendCache = null;
let _vaultBackendPromise = null;

export function clearSecretsCache() {
  secretsFileCache.clear();
  decryptedCache.clear();
  decryptInFlight.clear();
  _vaultBackendCache = null;
  _vaultBackendPromise = null;
}

function probeCmdExistsAsync(cmd, args, timeoutMs = 1500) {
  return new Promise((resolve) => {
    let settled = false;
    let timer = null;
    const done = (ok) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      resolve(ok);
    };
    try {
      const child = spawn(cmd, args, { windowsHide: true, stdio: "ignore" });
      timer = setTimeout(() => {
        try { child.kill(); } catch {}
        done(false);
      }, timeoutMs);
      child.on("error", () => done(false));
      child.on("close", () => done(true));
    } catch {
      done(false);
    }
  });
}

export function cachedVaultBackend() {
  return _vaultBackendCache || (process.platform === "win32" ? "dpapi" : "file-0600");
}

export async function vaultBackendInfo() {
  if (_vaultBackendCache) return _vaultBackendCache;
  if (process.platform === "win32") {
    _vaultBackendCache = "dpapi";
    return _vaultBackendCache;
  }
  if (_vaultBackendPromise) return _vaultBackendPromise;
  _vaultBackendPromise = (async () => {
    let backend = "file-0600";
    if (process.platform === "darwin") {
      backend = (await probeCmdExistsAsync("security", ["-h"], 1500)) ? "keychain" : "file-0600";
    } else if (process.platform === "linux") {
      backend = (await probeCmdExistsAsync("secret-tool", ["--help"], 1500)) ? "libsecret" : "file-0600";
    }
    _vaultBackendCache = backend;
    return backend;
  })().finally(() => {
    _vaultBackendPromise = null;
  });
  return _vaultBackendPromise;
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

export async function atomicWritePrivateJson(filePath, obj, opts = {}) {
  const key = path.resolve(filePath);
  const prev = writeQueues.get(key) || Promise.resolve();
  const task = prev.catch(() => {}).then(async () => {
    const dir = path.dirname(filePath);
    await fsp.mkdir(dir, { recursive: true });
    const tmp = path.join(dir, `.${path.basename(filePath)}.${process.pid}.${Date.now()}.${++_tmpSeq}.tmp`);
    const payload = JSON.stringify(obj, null, 2) + "\n";
    try {
      await fsp.writeFile(tmp, payload, { encoding: "utf8", mode: 0o600 });
      if (opts && opts.backup === true) {
        const bakPath = `${filePath}.bak`;
        try {
          await fsp.copyFile(filePath, bakPath);
          if (process.platform !== "win32") {
            try { await fsp.chmod(bakPath, 0o600); } catch {}
          }
        } catch {}
      }
      const delays = [30, 80, 160];
      let lastErr = null;
      let renamed = false;
      for (let attempt = 0; attempt <= delays.length; attempt++) {
        try {
          await fsp.rename(tmp, filePath);
          renamed = true;
          break;
        } catch (err) {
          lastErr = err;
          const code = err && typeof err === "object" && "code" in err ? String(err.code || "") : "";
          if ((code === "EPERM" || code === "EBUSY" || code === "EACCES") && attempt < delays.length) {
            await new Promise((r) => setTimeout(r, delays[attempt]));
            continue;
          }
          throw err;
        }
      }
      if (!renamed && lastErr) throw lastErr;
      if (process.platform !== "win32") {
        try { await fsp.chmod(filePath, 0o600); } catch {}
      }
    } finally {
      try { await fsp.unlink(tmp); } catch {}
    }
  });
  writeQueues.set(key, task);
  try {
    await task;
  } finally {
    if (writeQueues.get(key) === task) writeQueues.delete(key);
  }
}

export async function readJsonFile(filePath, fallback) {
  try {
    const raw = await fsp.readFile(filePath, "utf8");
    return JSON.parse(raw.replace(/^\uFEFF/, ""));
  } catch {
    try {
      const bakRaw = await fsp.readFile(`${filePath}.bak`, "utf8");
      return JSON.parse(bakRaw.replace(/^\uFEFF/, ""));
    } catch {
      return fallback;
    }
  }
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
  if (decryptInFlight.has(s)) return decryptInFlight.get(s);
  const ps = [
    "$ErrorActionPreference='Stop'",
    "Add-Type -AssemblyName System.Security",
    "$b64=[Console]::In.ReadToEnd().Trim()",
    "$enc=[Convert]::FromBase64String($b64)",
    "$dec=[System.Security.Cryptography.ProtectedData]::Unprotect($enc,$null,[System.Security.Cryptography.DataProtectionScope]::CurrentUser)",
    "[Console]::Out.Write([System.Text.Encoding]::UTF8.GetString($dec))",
  ].join("; ");
  const pending = runPsStdinAsync(ps, s.slice(6), 10000)
    .then((raw) => {
      const out = raw.trim();
      if (out) {
        if (decryptedCache.size >= 256) decryptedCache.clear();
        decryptedCache.set(s, out);
      }
      return out;
    })
    .catch(() => "")
    .finally(() => {
      decryptInFlight.delete(s);
    });
  decryptInFlight.set(s, pending);
  return pending;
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

function runCmdAsync(cmd, args, inputStr = "", timeoutMs = 6000) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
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
      done(reject, new Error(`${cmd} timeout`));
    }, timeoutMs);
    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (chunk) => { out += chunk; });
    child.on("error", (err) => done(reject, err));
    child.on("close", (code) => {
      if (code === 0) done(resolve, out);
      else done(reject, new Error(`${cmd} exit ${code}`));
    });
    child.stdin.on("error", () => {});
    if (inputStr) child.stdin.end(inputStr, "utf8");
    else child.stdin.end();
  });
}

async function keychainProtectAsync(ref, plain) {
  if (process.platform !== "darwin" || !ref || !plain) return null;
  try {
    await runCmdAsync("security", ["add-generic-password", "-U", "-s", "t3-quota-panel", "-a", ref, "-w", plain], "", 5000);
    return `keychain:${ref}`;
  } catch {
    return null;
  }
}

async function keychainUnprotectAsync(ref) {
  if (process.platform !== "darwin" || !ref) return "";
  try {
    return (await runCmdAsync("security", ["find-generic-password", "-s", "t3-quota-panel", "-a", ref, "-w"], "", 5000)).trim();
  } catch {
    return "";
  }
}

async function libsecretProtectAsync(ref, plain) {
  if (process.platform !== "linux" || !ref || !plain) return null;
  try {
    await runCmdAsync("secret-tool", ["store", "--label=T3 Quota Panel", "service", "t3-quota-panel", "key", ref], plain, 5000);
    return `libsecret:${ref}`;
  } catch {
    return null;
  }
}

async function libsecretUnprotectAsync(ref) {
  if (process.platform !== "linux" || !ref) return "";
  try {
    return (await runCmdAsync("secret-tool", ["lookup", "service", "t3-quota-panel", "key", ref], "", 5000)).trim();
  } catch {
    return "";
  }
}

export async function saveSecretsMap(secretsMap, dir = quotaDir()) {
  const entries = [];
  for (const [k, v] of Object.entries(secretsMap || {})) {
    if (typeof v !== "string" || !v.trim()) continue;
    entries.push([k, v.trim()]);
  }
  let encrypted;
  if (process.platform === "win32" && entries.length) {
    encrypted = await dpapiProtectBatchAsync(entries.map((x) => x[1]));
  } else if (process.platform === "darwin" && entries.length) {
    encrypted = [];
    for (const [k, v] of entries) {
      if (v.startsWith("keychain:")) encrypted.push(v);
      else encrypted.push((await keychainProtectAsync(k, v)) || v);
    }
  } else if (process.platform === "linux" && entries.length) {
    encrypted = [];
    for (const [k, v] of entries) {
      if (v.startsWith("libsecret:")) encrypted.push(v);
      else encrypted.push((await libsecretProtectAsync(k, v)) || v);
    }
  } else {
    encrypted = entries.map((x) => x[1]);
  }
  const out = {};
  for (let i = 0; i < entries.length; i++) {
    out[entries[i][0]] = encrypted[i];
  }
  const fp = path.join(dir, "secrets.json");
  await atomicWritePrivateJson(fp, out);
  clearSecretsCache();
  for (let i = 0; i < entries.length; i++) {
    if (/^(dpapi|keychain|libsecret):/.test(encrypted[i]) && !/^(dpapi|keychain|libsecret):/.test(entries[i][1])) {
      decryptedCache.set(encrypted[i], entries[i][1]);
    }
  }
  return out;
}

export async function loadDshCredentialRef(envName) {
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
    if (stored.startsWith("dpapi:")) return await dpapiUnprotectAsync(stored);
    if (stored.startsWith("keychain:")) return decryptedCache.get(stored) || await keychainUnprotectAsync(stored.slice(9).trim() || ref);
    if (stored.startsWith("libsecret:")) return decryptedCache.get(stored) || await libsecretUnprotectAsync(stored.slice(10).trim() || ref);
    return stored;
  }
  return "";
}

const _loadedProtocolSpecs = PROTOCOL_SPECS;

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
  const mkSpent = (spent, u) => ({
    unlimited: false,
    balance: null,
    unit: u,
    label: `已花 ${u}${fmtNum(spent)}`,
    labelEn: `Spent ${u}${fmtNum(spent)}`,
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
  if (proto === "litellm") {
    if (payload.error) return null;
    const info = payload.info && typeof payload.info === "object" ? payload.info : payload;
    const maxBudget = parseFiniteNum(info.max_budget);
    const spend = parseFiniteNum(info.spend);
    if (maxBudget !== null && maxBudget > 0) {
      return mkQuota(Math.max(0, maxBudget - (spend ?? 0)), maxBudget, "$");
    }
    if (spend !== null && maxBudget === null) return mkSpent(spend, "$");
    return null;
  }
  if (proto === "openai_org") {
    if (payload.error || !Array.isArray(payload.data)) return null;
    let spent = 0;
    for (const bucket of payload.data) {
      const results = bucket && Array.isArray(bucket.results) ? bucket.results : [];
      for (const res of results) {
        const amt = res && res.amount;
        const val = amt && typeof amt === "object" ? parseFiniteNum(amt.value) : parseFiniteNum(amt);
        if (val !== null) spent += val;
      }
    }
    spent = Math.round(spent * 10000) / 10000;
    const bt = parseFiniteNum(cfg && cfg.budgetTotal);
    return bt && bt > 0 ? mkQuota(Math.max(0, bt - spent), bt, "$") : mkSpent(spent, "$");
  }
  if (proto === "anthropic_org") {
    if (payload.error || !Array.isArray(payload.data)) return null;
    let spent = 0;
    for (const bucket of payload.data) {
      const results = bucket && Array.isArray(bucket.results) ? bucket.results : [];
      for (const res of results) {
        if (!res || typeof res !== "object") continue;
        const cents = parseFiniteNum(res.amount_cents);
        if (cents !== null) { spent += cents / 100; continue; }
        const amt = res.amount;
        const val = amt && typeof amt === "object" ? parseFiniteNum(amt.value) : parseFiniteNum(amt);
        if (val !== null) spent += val;
      }
    }
    spent = Math.round(spent * 10000) / 10000;
    const bt = parseFiniteNum(cfg && cfg.budgetTotal);
    return bt && bt > 0 ? mkQuota(Math.max(0, bt - spent), bt, "$") : mkSpent(spent, "$");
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
  const startedAt = Date.now();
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

  const nowDt = new Date();
  const monthStart = new Date(nowDt.getFullYear(), nowDt.getMonth(), 1);
  const startEpoch = Math.floor(monthStart.getTime() / 1000);
  const startIsoZ = monthStart.toISOString().replace(/\.\d{3}Z$/, "Z");
  const buildReqUrl = (ep, pKind) => {
    if (pKind === "openai_org") return `${rootUrl}${ep}?start_time=${startEpoch}&bucket_width=1d&limit=31`;
    if (pKind === "anthropic_org") return `${rootUrl}${ep}?starting_at=${encodeURIComponent(startIsoZ)}&bucket_width=1d`;
    return rootUrl + ep;
  };
  const buildHeaders = (pKind) => {
    /** @type {Record<string, string>} */
    const hdrs = { Accept: "application/json", ...extraHeaders };
    if (pKind === "anthropic_org") {
      if (!Object.keys(hdrs).some((k) => k.toLowerCase() === "x-api-key")) hdrs["x-api-key"] = token;
      if (!Object.keys(hdrs).some((k) => k.toLowerCase() === "anthropic-version")) hdrs["anthropic-version"] = "2023-06-01";
    } else {
      hdrs.Authorization = `Bearer ${token}`;
    }
    return hdrs;
  };

  let lastStatus = 0;
  let lastErr = "";
  let lastErrEn = "";
  const doFetchJson = async (p, pKind = proto) => {
    const ctrl = typeof AbortController === "function" ? new AbortController() : null;
    const t = ctrl ? setTimeout(() => ctrl.abort(), 4500) : null;
    try {
      const resp = await fetch(buildReqUrl(p, pKind), {
        method: "GET",
        redirect: "error",
        headers: buildHeaders(pKind),
        signal: ctrl ? ctrl.signal : undefined,
      });
      if (resp.status !== 200) {
        lastStatus = pickHigherPriorityStatus(lastStatus, resp.status);
        return null;
      }
      return await resp.json();
    } catch (err) {
      if (err && typeof err === "object" && "name" in err && err.name === "AbortError") {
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
    const data = await doFetchJson(ep, pKind);
    if (!data) continue;
    const parsed = parseProbePayload(pKind, data, cfg);
    if (parsed) {
      const latencyMs = Math.max(0, Date.now() - startedAt);
      return {
        ok: true,
        status: 200,
        protocol: proto,
        endpoint: ep,
        latencyMs,
        code: "ok",
        message: `成功：${parsed.label}`,
        messageEn: `OK: ${parsed.labelEn || parsed.label}`,
        ...parsed,
      };
    }
  }

  if (proto === "oneapi" || proto === "newapi" || proto === "auto") {
    const sub = await doFetchJson("/v1/dashboard/billing/subscription", proto);
    const hardLimit = parseFiniteNum(sub && sub.hard_limit_usd);
    if (hardLimit !== null && hardLimit > 0) {
      const now = new Date();
      const sDate = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}-01`;
      const eDate = now.toISOString().slice(0, 10);
      const usage = await doFetchJson(`/v1/dashboard/billing/usage?start_date=${sDate}&end_date=${eDate}`, proto);
      const cents = parseFiniteNum(usage && usage.total_usage);
      const avail = cents !== null ? Math.max(0, hardLimit - cents / 100) : hardLimit;
      const latencyMs = Math.max(0, Date.now() - startedAt);
      return {
        ok: true,
        status: 200,
        protocol: proto,
        latencyMs,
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
  return { ok: false, status: lastStatus, latencyMs: Math.max(0, Date.now() - startedAt), code: lastStatus ? `http_${lastStatus}` : "probe_failed", message: msg, messageEn: msgEn };
}

export async function detectRelayLive(cfg, secretValue) {
  const baseUrl = String((cfg && (cfg.baseURL || cfg.baseUrl || cfg.url)) || "").trim();
  const hostProto = inferProtocol(baseUrl, "");
  const candidates = [];
  const push = (p) => { if (p && !candidates.includes(p)) candidates.push(p); };
  if (hostProto !== "auto") push(hostProto);
  push("oneapi");
  push("credits");
  push("litellm");
  if (cfg && String(cfg.userId || "").trim()) push("newapi-user");
  push("openai_billing");
  push("openrouter");
  push("deepseek");
  push("siliconflow");
  push("kimi");
  push("glm");
  push("qwen");
  push("minimax");

  let bestErr = null;
  for (const proto of candidates) {
    const res = await probeRelayLive({ ...(cfg || {}), protocol: proto }, secretValue);
    if (res && res.ok) {
      return {
        ...res,
        protocol: proto,
        quotaPerUnit: proto === "newapi-user" ? (parseFiniteNum(cfg && cfg.quotaPerUnit) || 500000) : undefined,
        message: `识别为 ${proto} · ${res.label}`,
        messageEn: `Detected ${proto} · ${res.labelEn || res.label}`,
      };
    }
    if (!bestErr || pickHigherPriorityStatus(bestErr.status || 0, res.status || 0) === (res.status || 0)) {
      bestErr = res;
    }
    if (res && (res.code === "unsafe_url" || res.code === "missing_key")) return res;
  }
  return bestErr || { ok: false, status: 0, code: "detect_failed", message: "未能自动识别协议", messageEn: "Could not auto-detect protocol" };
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

export async function ensureCollectorAlive(opts = {}) {
  const dir = opts.dir || quotaDir();
  const routeExists = typeof opts.routeExists === "boolean"
    ? opts.routeExists
    : await fsp.access(path.join(dir, "route")).then(() => true, () => false);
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

const WEBHOOK_SECRET_KEY = "_webhook_url";
const WEBHOOK_TIMEOUT_MS = 4500;

export function buildWebhookPayload(url, alert = {}) {
  const title = String(alert.title || "T3 Quota Panel Alert").trim();
  const body = String(alert.body || "").trim();
  const textLine = body ? `${title}\n${body}` : title;
  let hostname = "";
  try {
    hostname = new URL(String(url || "").trim()).hostname.toLowerCase();
  } catch {}
  if (hostname.includes("feishu.cn") || hostname.includes("larksuite.com")) {
    return { msg_type: "text", content: { text: textLine } };
  }
  if (hostname.includes("qyapi.weixin.qq.com")) {
    return { msgtype: "text", text: { content: textLine } };
  }
  if (hostname.includes("discord.com") || hostname.includes("discordapp.com")) {
    return { content: body ? `**${title}**\n${body}` : `**${title}**` };
  }
  if (hostname.includes("hooks.slack.com")) {
    return { text: body ? `*${title}*\n${body}` : `*${title}*` };
  }
  return {
    event: alert.test ? "quota_test" : "quota_low",
    title,
    body,
    level: String(alert.level || "critical"),
    carrier: String(alert.carrier || ""),
    remainingPercent: typeof alert.remainingPercent === "number" && Number.isFinite(alert.remainingPercent)
      ? alert.remainingPercent
      : null,
    timestamp: new Date().toISOString(),
  };
}

export async function getWebhookConfig(dir = quotaDir()) {
  const secrets = await loadSecretsMap(dir);
  const url = (await resolveSecretForRelay({ secretRef: WEBHOOK_SECRET_KEY }, secrets)).trim();
  return {
    configured: Boolean(url),
    host: url ? hostSummary(url) : "",
  };
}

export async function setWebhookConfig(dir = quotaDir(), rawUrl = "") {
  const url = String(rawUrl || "").trim();
  const secrets = await loadSecretsMap(dir);
  if (!url) {
    delete secrets[WEBHOOK_SECRET_KEY];
    await saveSecretsMap(secrets, dir);
    return { ok: true, configured: false, host: "" };
  }
  if (!isSafeRelayUrl(url)) {
    return {
      ok: false,
      error: "仅允许 HTTPS 地址（回环测试除外）",
      errorEn: "HTTPS URL required (except loopback)",
    };
  }
  secrets[WEBHOOK_SECRET_KEY] = url;
  await saveSecretsMap(secrets, dir);
  return { ok: true, configured: true, host: hostSummary(url) };
}

export async function sendWebhookAlert(dir = quotaDir(), alert = {}) {
  const secrets = await loadSecretsMap(dir);
  const url = (await resolveSecretForRelay({ secretRef: WEBHOOK_SECRET_KEY }, secrets)).trim();
  if (!url) {
    return {
      ok: false,
      skipped: true,
      code: "unconfigured",
      message: "尚未配置 Webhook",
      messageEn: "Webhook not configured",
    };
  }
  if (!isSafeRelayUrl(url)) {
    return {
      ok: false,
      code: "unsafe_url",
      message: "Webhook 地址不安全，已拦截",
      messageEn: "Unsafe Webhook URL blocked",
    };
  }
  const ctrl = typeof AbortController === "function" ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), WEBHOOK_TIMEOUT_MS) : null;
  try {
    const resp = await fetch(url, {
      method: "POST",
      redirect: "error",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildWebhookPayload(url, alert)),
      signal: ctrl ? ctrl.signal : undefined,
    });
    const status = Number(resp.status || 0);
    if (!resp.ok) {
      return {
        ok: false,
        status,
        code: `http_${status}`,
        message: `推送失败（HTTP ${status}）`,
        messageEn: `Webhook failed (HTTP ${status})`,
      };
    }
    return {
      ok: true,
      status,
      code: "ok",
      message: alert.test ? "测试推送成功" : "已推送告警",
      messageEn: alert.test ? "Test webhook sent" : "Webhook alert sent",
    };
  } catch (err) {
    const isAbort = Boolean(err && typeof err === "object" && "name" in err && err.name === "AbortError");
    return {
      ok: false,
      code: isAbort ? "timeout" : "network_error",
      message: isAbort ? "Webhook 请求超时" : "Webhook 网络不可达或重定向被拦截",
      messageEn: isAbort ? "Webhook request timed out" : "Webhook unreachable or redirect blocked",
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

// Read-only + safe relay management T3X background bridge for T3 Quota Panel (apiVersion 11, entries.server).
// Never prints, logs, or returns route tokens, plaintext API keys, or secret values. Cross-platform (Windows/macOS/Linux).


const PORT = 48673;

function triggerLoopbackRefresh() {
  return fsp
    .readFile(path.join(quotaDir(), "route"), "ascii")
    .then((raw) => raw.trim())
    .then((token) => {
      if (!isValidRouteToken(token)) return false;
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
      if (!ok) ensureCollectorAlive().catch(() => {});
      return ok;
    })
    .catch(() => false);
}

export async function activate(t3x) {
  const poller = createNativePoller(quotaDir());
  loadHealth().then((h) => {
    if (h && (h.ageSec === null || h.ageSec > 180)) ensureCollectorAlive().catch(() => {});
  }).catch(() => {});

  t3x.handle("history", async (params) => {
    await poller.hydrated;
    if (!poller.getGroups().length) await poller.refreshNow();
    const hist = await loadHistory(params && params.hours);
    return { ...hist, serverVersion: SERVER_VERSION, builtinGroups: poller.getGroups() };
  });
  t3x.handle("liveGroups", async () => {
    await poller.hydrated;
    if (!poller.getGroups().length) await poller.refreshNow();
    return { groups: poller.getGroups(), serverVersion: SERVER_VERSION, updatedAt: Date.now() };
  });
  t3x.handle("health", async () => loadHealth());
  t3x.handle("refresh", async () => {
    const [refreshedLocalSource] = await Promise.all([triggerLoopbackRefresh(), poller.refreshNow({ force: true })]);
    const history = await loadHistory(168);
    return { ok: true, refreshedLocalSource, at: Date.now(), health: history.health, history: { ...history, serverVersion: SERVER_VERSION, builtinGroups: poller.getGroups() } };
  });
  t3x.handle("relaysList", async () => {
    const dir = quotaDir();
    const [items, secrets, config, rawStatus, vaultBackend] = await Promise.all([
      readRelaysDoc(),
      loadSecretsMap(dir),
      readCollectorConfig(),
      readJsonSafe(path.join(dir, "status.json"), null, "status"),
      vaultBackendInfo(),
    ]);
    const relayErrors = sanitizeRelayErrors(rawStatus && rawStatus.relayErrors);
    const relayMetrics = sanitizeRelayMetrics(rawStatus && rawStatus.relayMetrics);
    return { relays: items.map((item) => sanitizeRelayForUi(item, secrets, relayErrors, relayMetrics)), config, vaultBackend };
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
      entry.budgetCycle = p.budgetCycle === "monthly" ? "monthly" : "none";
      if (entry.budgetCycle === "monthly") {
        entry.budgetResetDay = Math.max(1, Math.min(28, Math.round(parseFiniteNum(p.budgetResetDay) ?? 1)));
      }
      const calBal = parseFiniteNum(p.budgetCalibratedBalance);
      if (calBal !== null) {
        entry.budgetCalibratedBalance = calBal;
        entry.budgetCalibratedAt = p.budgetCalibratedAt ? String(p.budgetCalibratedAt).trim().slice(0, 16) : localDayKey(Date.now());
      }
    } else {
      entry.baseURL = baseURL;
      if (p.kind === "subscription" || p.kind === "relay") entry.kind = p.kind;
      if (apiKeyEnv) entry.apiKeyEnv = apiKeyEnv;
      if (secretRef) entry.secretRef = secretRef;
      const cleanHeaders = sanitizeHeaders(p.headers);
      if (Object.keys(cleanHeaders).length) entry.headers = cleanHeaders;
      if (p.userId != null && String(p.userId).trim()) entry.userId = String(p.userId).trim();
      if (p.userIdHeader && /^[A-Za-z0-9-]+$/.test(String(p.userIdHeader).trim())) entry.userIdHeader = String(p.userIdHeader).trim();
      const qpu = parseFiniteNum(p.quotaPerUnit);
      if (qpu && qpu > 0) entry.quotaPerUnit = qpu;
      if (p.unit != null && String(p.unit) !== "") entry.unit = String(p.unit).slice(0, 8);
      if (p.budgetTotal !== undefined && parseFiniteNum(p.budgetTotal) !== null) entry.budgetTotal = parseFiniteNum(p.budgetTotal);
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
    await atomicWritePrivateJson(path.join(dir, "relays.json"), { relays: next }, { backup: true });
    const [refreshedLocalSource] = isBudget ? [true] : await Promise.all([triggerLoopbackRefresh(), poller.refreshNow({ force: true })]);
    return { ok: true, refreshedLocalSource, relays: next.map((it) => sanitizeRelayForUi(it, secrets)) };
  });
  t3x.handle("relayDelete", async (params) => {
    const slug = slugifyRelayId(params && (params.slug || params.id));
    if (!slug) return { ok: false, error: "缺少来源 ID", errorEn: "Missing source ID" };
    const dir = quotaDir();
    const [items, secrets] = await Promise.all([readRelaysDoc(), loadSecretsMap(dir)]);
    const removed = items.filter((it) => slugifyRelayId(it.id || it.slug || it.label || "") === slug);
    const next = items.filter((it) => slugifyRelayId(it.id || it.slug || it.label || "") !== slug);
    await atomicWritePrivateJson(path.join(dir, "relays.json"), { relays: next }, { backup: true });
    let secChanged = false;
    for (const r of removed) {
      const ref = String(r.secretRef || "");
      if (ref && !next.some((x) => x.secretRef === ref) && Object.prototype.hasOwnProperty.call(secrets, ref)) {
        delete secrets[ref];
        secChanged = true;
      }
    }
    if (secChanged) await saveSecretsMap(secrets, dir);
    const [refreshedLocalSource] = await Promise.all([triggerLoopbackRefresh(), poller.refreshNow({ force: true })]);
    return { ok: true, refreshedLocalSource, relays: next.map((it) => sanitizeRelayForUi(it, secrets)) };
  });
  t3x.handle("relayTest", async (params) => {
    const p = params && typeof params === "object" ? params : {};
    const secrets = await loadSecretsMap(quotaDir());
    const secret = await resolveSecretForRelay(p, secrets, p.secretValue);
    return probeRelayLive(p, secret);
  });
  t3x.handle("relayDetect", async (params) => {
    const p = params && typeof params === "object" ? params : {};
    const secrets = await loadSecretsMap(quotaDir());
    const secret = await resolveSecretForRelay(p, secrets, p.secretValue);
    return detectRelayLive(p, secret);
  });
  t3x.handle("relayRetry", async (params) => {
    const slug = slugifyRelayId(params && (params.slug || params.id));
    const dir = quotaDir();
    const [items, secrets] = await Promise.all([readRelaysDoc(), loadSecretsMap(dir)]);
    const target = items.find((it) => slugifyRelayId(it.id || it.slug || it.label || "") === slug);
    if (!target) return { ok: false, error: "未找到来源", errorEn: "Source not found" };
    const secret = await resolveSecretForRelay(target, secrets);
    const probe = await probeRelayLive(target, secret);
    const [refreshedLocalSource] = await Promise.all([triggerLoopbackRefresh(), poller.refreshNow({ force: true })]);
    return { ...probe, refreshedLocalSource };
  });
  t3x.handle("relaysExport", async () => exportRelaysTemplate(await readRelaysDoc()));
  t3x.handle("relaysImport", async (params) => {
    const dir = quotaDir();
    const [items, secrets] = await Promise.all([readRelaysDoc(), loadSecretsMap(dir)]);
    const res = importRelaysTemplate(params && params.template, items);
    if (!res.ok) return res;
    if (res.added > 0) {
      await atomicWritePrivateJson(path.join(dir, "relays.json"), { relays: res.relays }, { backup: true });
      await Promise.all([triggerLoopbackRefresh(), poller.refreshNow({ force: true })]);
    }
    return { ok: true, added: res.added, skipped: res.skipped, rejected: res.rejected, relays: res.relays.map((it) => sanitizeRelayForUi(it, secrets)) };
  });
  t3x.handle("exportDiagnostics", async () => exportDiagnostics(quotaDir()));
  t3x.handle("doctor", async (params) =>
    runDoctorCheck(quotaDir(), {
      webVersion: params && typeof params.webVersion === "string" ? params.webVersion : "",
      poller,
    })
  );
  t3x.handle("scanLocalSources", async () => {
    const items = await readRelaysDoc();
    return { candidates: await scanLocalConfigSources(items) };
  });
  t3x.handle("configSet", async (params) => {
    const cur = await readCollectorConfig();
    const next = { ...cur };
    if (params && typeof params.copilotProbe === "boolean") next.copilotProbe = params.copilotProbe;
    await atomicWritePrivateJson(path.join(quotaDir(), "config.json"), next, { backup: true });
    const refreshedLocalSource = await triggerLoopbackRefresh();
    return { ok: true, config: next, refreshedLocalSource };
  });
  t3x.handle("webhookConfigGet", async () => getWebhookConfig(quotaDir()));
  t3x.handle("webhookConfigSet", async (params) =>
    setWebhookConfig(quotaDir(), params && typeof params.url === "string" ? params.url : "")
  );
  t3x.handle("webhookNotify", async (params) =>
    sendWebhookAlert(quotaDir(), params && typeof params === "object" ? params : {})
  );
  return async () => { await poller.stop(); };
}
