import { hostSummary, isSafeRelayUrl, loadSecretsMap, quotaDir, resolveSecretForRelay, saveSecretsMap } from "./secrets.mjs";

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
