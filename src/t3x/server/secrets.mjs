import { spawn } from "node:child_process";
import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";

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
