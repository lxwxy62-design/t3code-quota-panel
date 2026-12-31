// Read-only + safe relay management T3X background bridge for T3 Quota Panel (apiVersion 11, entries.server).
// Never prints, logs, or returns route tokens, plaintext API keys, or secret values. Cross-platform (Windows/macOS/Linux).
import http from "node:http";
import fsp from "node:fs/promises";
import path from "node:path";

import { createNativePoller, discoverDshRelaysNative, fetchOpenCodeGoNative, probeBuiltinsOnce } from "./native_dsh.mjs";
import { detectRelayLive, inferProtocol, parseFiniteNum, parseProbePayload, probeRelayLive } from "./probes.mjs";
import { scanLocalConfigSources } from "./scanner.mjs";
import {
  atomicWritePrivateJson,
  clearSecretsCache,
  dpapiProtectBatchAsync,
  dpapiUnprotectAsync,
  isSafeRelPath,
  isSafeRelayUrl,
  loadSecretsMap,
  quotaDir,
  resolveSecretForRelay,
  sanitizeHeaders,
  saveSecretsMap,
  slugifyRelayId,
  vaultBackendInfo,
} from "./secrets.mjs";
import { ensureCollectorAlive } from "./self_heal.mjs";
import {
  buildHealthSummary,
  computeRelaySeries,
  downsample,
  exportDiagnostics,
  exportRelaysTemplate,
  importRelaysTemplate,
  inspectJsonIntegrity,
  isAuxiliaryWindow,
  isValidRouteToken,
  loadHealth,
  loadHistory,
  localDayKey,
  normalizeWindowKey,
  readCollectorConfig,
  readJsonSafe,
  readRelaysDoc,
  runDoctorCheck,
  sanitizeRelayErrors,
  sanitizeRelayForUi,
  sanitizeRelayMetrics,
  SERVER_VERSION,
} from "./store.mjs";
import { buildWebhookPayload, getWebhookConfig, sendWebhookAlert, setWebhookConfig } from "./webhook.mjs";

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

export {
  atomicWritePrivateJson,
  buildHealthSummary,
  clearSecretsCache,
  computeRelaySeries,
  createNativePoller,
  detectRelayLive,
  discoverDshRelaysNative,
  downsample,
  dpapiProtectBatchAsync,
  dpapiUnprotectAsync,
  ensureCollectorAlive,
  exportDiagnostics,
  exportRelaysTemplate,
  fetchOpenCodeGoNative,
  importRelaysTemplate,
  inferProtocol,
  inspectJsonIntegrity,
  isAuxiliaryWindow,
  isSafeRelPath,
  isSafeRelayUrl,
  isValidRouteToken,
  localDayKey,
  normalizeWindowKey,
  parseProbePayload,
  probeBuiltinsOnce,
  probeRelayLive,
  resolveSecretForRelay,
  runDoctorCheck,
  sanitizeHeaders,
  scanLocalConfigSources,
  slugifyRelayId,
  vaultBackendInfo,
  buildWebhookPayload,
  getWebhookConfig,
  sendWebhookAlert,
  setWebhookConfig,
};
