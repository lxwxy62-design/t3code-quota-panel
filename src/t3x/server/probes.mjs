import fs from "node:fs";
import path from "node:path";
import { isSafeRelPath, isSafeRelayUrl, sanitizeHeaders } from "./secrets.mjs";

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
