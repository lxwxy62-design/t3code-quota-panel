import http from "node:http";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import {
  activate,
  atomicWritePrivateJson,
  buildHealthSummary,
  buildWebhookPayload,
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
  getWebhookConfig,
  importRelaysTemplate,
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
  runDoctorCheck,
  sanitizeHeaders,
  sendWebhookAlert,
  setWebhookConfig,
  vaultBackendInfo,
} from "../t3x-server.mjs";

const REPO_ROOT = path.resolve(import.meta.dirname, "..");
const PKG_VERSION = (await fs.readFile(path.join(REPO_ROOT, "VERSION"), "utf8")).trim();

async function rmDirSafe(dir) {
  await fs.rm(dir, { recursive: true, force: true, maxRetries: 6, retryDelay: 50 });
}

test("isValidRouteToken validates strict route format", () => {
  assert.equal(isValidRouteToken("abcDEF_123-xyz"), true);
  assert.equal(isValidRouteToken("short"), false);
  assert.equal(isValidRouteToken("bad/path?x=1"), false);
  assert.equal(isValidRouteToken("..\\secret"), false);
  assert.equal(isValidRouteToken("a".repeat(129)), false);
});

test("downsample preserves endpoints and respects limit", () => {
  const pts = Array.from({ length: 300 }, (_, i) => [i, i * 2]);
  const out = downsample(pts, 140);
  assert.equal(out.length, 140);
  assert.deepEqual(out[0], [0, 0]);
  assert.deepEqual(out.at(-1), [299, 598]);
  assert.equal(downsample(pts.slice(0, 10), 140).length, 10);
});

test("normalizeWindowKey maps provider window ids", () => {
  assert.equal(normalizeWindowKey("primary"), "weekly");
  assert.equal(normalizeWindowKey("gemini-weekly"), "weekly");
  assert.equal(normalizeWindowKey("3p-5h"), "3p-5h");
  assert.equal(normalizeWindowKey("agy_3p_weekly"), "3p-weekly");
  assert.equal(normalizeWindowKey("go_rolling"), "5h");
  assert.equal(normalizeWindowKey("monthly"), "monthly");
  assert.equal(normalizeWindowKey("daily"), "daily");
});

test("isAuxiliaryWindow identifies Antigravity 3p windows only", () => {
  assert.equal(isAuxiliaryWindow("antigravity", "3p-5h"), true);
  assert.equal(isAuxiliaryWindow("antigravity", "3p-weekly"), true);
  assert.equal(isAuxiliaryWindow("antigravity", "agy_3p_weekly"), true);
  assert.equal(isAuxiliaryWindow("antigravity", "Claude and GPT weekly"), true);
  assert.equal(isAuxiliaryWindow("antigravity", "gemini-5h"), false);
  assert.equal(isAuxiliaryWindow("antigravity", "gemini-weekly"), false);
  assert.equal(isAuxiliaryWindow("claudeAgent", "seven_day"), false);
  assert.equal(isAuxiliaryWindow("codex", "3p-weekly"), false);
});

test("buildHealthSummary covers ok, stale, fallback and missing", () => {
  const now = 1_800_000_000;
  const ok = buildHealthSummary({ at: now - 10, nextAt: now + 50, result: "ok", sources: ["codex", "dsh-go"], dshAttempts: 2 }, 1, now);
  assert.equal(ok.ok, true);
  assert.equal(ok.stale, false);
  assert.equal(ok.relayCount, 1);
  assert.equal(ok.dshAttempts, 2);

  const stale = buildHealthSummary({ at: now - 400, nextAt: now - 200, result: "ok", sources: ["codex"] }, 0, now);
  assert.equal(stale.stale, true);
  assert.equal(stale.ok, false);

  const fb = buildHealthSummary({ at: now - 10, nextAt: now + 50, result: "ok", staleFallback: ["dsh-go"], sources: ["dsh-go"] }, 0, now);
  assert.equal(fb.ok, false);
  assert.deepEqual(fb.staleFallback, ["dsh-go"]);

  const miss = buildHealthSummary(null, 0, now);
  assert.equal(miss.ok, false);
  assert.equal(miss.stale, true);
});

test("computeRelaySeries tracks drops only, ignores top-ups and enforces 1-day burn threshold", () => {
  const now = 1_800_000_000;
  const raw = {
    workbuddy: [
      [now - 2 * 86400, 5000],
      [now - 86400, 4800],
      [now - 7200, 5200], // top-up: must NOT count as negative burn
      [now - 1800, 5150], // real drop of 50
      [now - 10 * 86400, 9999], // older than 7 days: excluded
    ],
    fresh: [
      [now - 3600, 100],
      [now - 60, 90],
    ],
  };
  const { relayBalances, relayStats } = computeRelaySeries(raw, now);
  assert.equal(relayBalances.workbuddy.length, 4);
  assert.equal(relayStats.workbuddy.latest, 5150);
  assert.ok(relayStats.workbuddy.avgDailyBurn > 0);
  assert.equal(relayStats.fresh.avgDailyBurn, 0); // span < 1 day -> never fabricate
  assert.equal(relayStats.fresh.todayBurn, 10);
});

test("activate serves history/health RPCs with corrupted JSON fallback and zero secret leakage", async () => {
  const tmpHome = await fs.mkdtemp(path.join(os.tmpdir(), "t3qp-srv-"));
  const oldHome = process.env.HOME;
  const oldUserProfile = process.env.USERPROFILE;
  try {
    process.env.HOME = tmpHome;
    process.env.USERPROFILE = tmpHome;
    const qDir = path.join(tmpHome, ".t3", "dsh-go-quota");
    await fs.mkdir(qDir, { recursive: true });
    const secretRoute = "super_secret_route_token_123456";
    const nowSec = Math.floor(Date.now() / 1000);
    await fs.writeFile(path.join(qDir, "route"), secretRoute, "ascii");
    await fs.writeFile(
      path.join(qDir, "samples.json"),
      JSON.stringify([
        [nowSec - 1800, { codex: [nowSec - 1800, [["primary", 10, null]]], "dsh-go": [nowSec - 1800, [["go_weekly", 5, null]]], antigravity: [nowSec - 1800, [["gemini-5h", 9, null], ["gemini-weekly", 19, null], ["3p-5h", 89, null], ["3p-weekly", 94, null]]] }],
        [nowSec - 60, { codex: [nowSec - 60, [["primary", 12, null]]], "dsh-go": [nowSec - 60, [["go_weekly", 6, null]]], antigravity: [nowSec - 60, [["gemini-5h", 9, null], ["gemini-weekly", 19, null], ["3p-5h", 89, null], ["3p-weekly", 94, null]]] }],
      ]),
      "utf8"
    );
    await fs.writeFile(
      path.join(qDir, "relay_balances.json"),
      JSON.stringify({ "workbuddy-local": [[nowSec - 1800, 5560], [nowSec - 60, 5553]] }),
      "utf8"
    );
    await fs.writeFile(
      path.join(qDir, "status.json"),
      JSON.stringify({ at: nowSec - 10, nextAt: nowSec + 50, result: "ok", sources: ["codex", "dsh-go", "relay:workbuddy-local"] }),
      "utf8"
    );

    const handlers = new Map();
    const dispose = await activate({ handle: (name, fn) => handlers.set(name, fn) });
    try {
      const hist = await handlers.get("history")({ hours: 24 });
      assert.equal(hist.samples.length, 2);
      const agyEntry = hist.samples[0][1].find((x) => x[0] === "antigravity");
      assert.deepEqual(agyEntry, ["antigravity", 19]);
      assert.equal(hist.health.ok, true);
      assert.equal(hist.relayStats["workbuddy-local"].latest, 5553);
      assert.ok(!JSON.stringify(hist).includes(secretRoute), "route token must never leak");

      // Corrupt files on disk -> must gracefully return lastGood instead of throwing
      await fs.writeFile(path.join(qDir, "samples.json"), "{broken", "utf8");
      await fs.writeFile(path.join(qDir, "status.json"), "{broken", "utf8");
      const histFallback = await handlers.get("history")({ hours: 24 });
      assert.equal(histFallback.samples.length, 2);
      const healthFallback = await handlers.get("health")();
      assert.equal(healthFallback.ok, true);
      assert.ok(!JSON.stringify(healthFallback).includes(secretRoute));
    } finally {
      if (typeof dispose === "function") await dispose();
    }
  } finally {
    if (oldHome === undefined) delete process.env.HOME;
    else process.env.HOME = oldHome;
    if (oldUserProfile === undefined) delete process.env.USERPROFILE;
    else process.env.USERPROFILE = oldUserProfile;
    await rmDirSafe(tmpHome);
  }
});

test("plugin.json satisfies T3X manifest length and version constraints", async () => {
  const root = path.resolve(import.meta.dirname, "..");
  const manifest = JSON.parse(await fs.readFile(path.join(root, "plugin.json"), "utf8"));
  const ver = (await fs.readFile(path.join(root, "VERSION"), "utf8")).trim();
  assert.equal(manifest.version, ver);
  assert.ok(manifest.name.length > 0 && manifest.name.length <= 60, `name length ${manifest.name.length}`);
  assert.ok(manifest.description.length <= 300, `description length ${manifest.description.length}`);
  assert.ok(manifest.author.length <= 60, `author length ${manifest.author.length}`);
  assert.ok(manifest.locales.en.name.length > 0 && manifest.locales.en.name.length <= 60, `en name length ${manifest.locales.en.name.length}`);
  assert.ok(manifest.locales.en.description.length <= 300, `en description length ${manifest.locales.en.description.length}`);
});

test("v1.2.0 security guards and relay CRUD/test/scan RPCs never leak secrets", async () => {
  assert.equal(isSafeRelayUrl("https://api.deepseek.com"), true);
  assert.equal(isSafeRelayUrl("http://127.0.0.1:7864/v1"), true);
  assert.equal(isSafeRelayUrl("http://evil.example.com/v1"), false);
  assert.equal(isSafeRelayUrl("file:///etc/passwd"), false);
  assert.equal(isSafeRelPath("/api/balance"), true);
  assert.equal(isSafeRelPath("../etc/passwd"), false);
  assert.equal(isSafeRelPath("https://evil.invalid"), false);
  assert.deepEqual(sanitizeHeaders({ "X-Test": "ok", Host: "evil", Authorization: "Bearer x" }), { "X-Test": "ok" });

  // Local loopback mock server covering newapi-user, openrouter key fallback, custom JSON, and 401/404 diagnostics
  const srv = http.createServer((req, res) => {
    const auth = req.headers.authorization || "";
    res.setHeader("Content-Type", "application/json");
    if (req.url === "/api/user/self") {
      if (auth !== "Bearer GOOD_NA" || req.headers["new-api-user"] !== "42") {
        res.statusCode = 403;
        return res.end(JSON.stringify({ success: false }));
      }
      return res.end(JSON.stringify({ success: true, data: { quota: 1500000 } }));
    }
    if (req.url === "/api/v1/credits") {
      res.statusCode = 404;
      return res.end("{}");
    }
    if (req.url === "/api/v1/auth/key") {
      return res.end(JSON.stringify({ data: { limit: 10, limit_remaining: 7.5, usage: 2.5 } }));
    }
    if (req.url === "/custom/bal") {
      return res.end(JSON.stringify({ nested: { rem: 2450 } }));
    }
    if (req.url === "/api/usage/token/") {
      res.statusCode = auth === "Bearer BAD" ? 401 : 404;
      return res.end("{}");
    }
    res.statusCode = 404;
    res.end("{}");
  });
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  const port = srv.address().port;
  const mockUrl = `http://127.0.0.1:${port}`;

  const tmpHome = await fs.mkdtemp(path.join(os.tmpdir(), "t3qp-r4-"));
  const oldHome = process.env.HOME;
  const oldUserProfile = process.env.USERPROFILE;
  try {
    process.env.HOME = tmpHome;
    process.env.USERPROFILE = tmpHome;
    const dshProf = path.join(tmpHome, ".dsh", "profiles", "desktop");
    await fs.mkdir(dshProf, { recursive: true });
    await fs.writeFile(
      path.join(dshProf, "cordis.patch.yml"),
      "providers:\n  demo-relay:\n    displayName: Demo Relay\n    baseURL: http://127.0.0.1:9999/v1\n    apiKeyEnv: DEMO_RELAY_KEY\n",
      "utf8"
    );

    const pNa = await probeRelayLive({ baseURL: mockUrl, protocol: "newapi-user", userId: "42", quotaPerUnit: 500000, unit: "$" }, "GOOD_NA");
    assert.equal(pNa.ok, true);
    assert.equal(pNa.balance, 3);
    const pOr = await probeRelayLive({ baseURL: mockUrl, protocol: "openrouter" }, "ANY_OR");
    assert.equal(pOr.ok, true);
    assert.equal(pOr.balance, 7.5);
    const pCu = await probeRelayLive({ baseURL: mockUrl, protocol: "custom", endpoint: "/custom/bal", balancePath: "nested.rem", divisor: 100, unit: "¥" }, "ANY_CU");
    assert.equal(pCu.ok, true);
    assert.equal(pCu.balance, 24.5);
    const p401 = await probeRelayLive({ baseURL: mockUrl, protocol: "oneapi" }, "BAD");
    assert.equal(p401.ok, false);
    assert.ok(p401.message.includes("401") && !p401.message.includes("BAD"));
    const p404 = await probeRelayLive({ baseURL: mockUrl, protocol: "newapi" }, "NO_TOK");
    assert.equal(p404.ok, false);
    assert.ok(p404.message.includes("账户模式"));

    const handlers = new Map();
    const dispose = await activate({ handle: (name, fn) => handlers.set(name, fn) });
    try {
      const secret = "sk-ultra-secret-value-999";
      const saved = await handlers.get("relaySave")({
        label: "Demo NA",
        baseURL: mockUrl,
        protocol: "newapi-user",
        carrier: "balances",
        secretValue: secret,
        userId: "42",
        warnBelow: 5,
        hotBelow: 1,
      });
      assert.equal(saved.ok, true);
      assert.ok(!JSON.stringify(saved).includes(secret), "relaySave response must never leak secret");
      const relaysDisk = await fs.readFile(path.join(tmpHome, ".t3", "dsh-go-quota", "relays.json"), "utf8");
      const secretsDisk = await fs.readFile(path.join(tmpHome, ".t3", "dsh-go-quota", "secrets.json"), "utf8");
      assert.ok(!relaysDisk.includes(secret), "relays.json must never store plaintext secret");
      if (process.platform === "win32") {
        assert.ok(!secretsDisk.includes(secret) && secretsDisk.includes("dpapi:"), "secrets.json must DPAPI-encrypt secrets on Windows");
      } else {
        assert.ok(secretsDisk.includes(secret), "secrets.json stores secret locally with 0600 on POSIX");
      }

      const listed = await handlers.get("relaysList")();
      assert.equal(listed.relays.length, 1);
      assert.equal(listed.relays[0].hasSecret, true);
      assert.ok(!JSON.stringify(listed).includes(secret), "relaysList must never leak secret");

      const scanned = await handlers.get("scanLocalSources")();
      assert.ok(scanned.candidates.some((c) => c.id === "demo-relay" && c.apiKeyEnv === "DEMO_RELAY_KEY"));

      const cfgRes = await handlers.get("configSet")({ copilotProbe: false });
      assert.equal(cfgRes.ok, true);
      assert.equal(cfgRes.config.copilotProbe, false);

      const hist = await handlers.get("history")({ hours: 24 });
      assert.equal(hist.relayMeta["demo-na"].warnBelow, 5);
      assert.equal(hist.relayMeta["demo-na"].hotBelow, 1);

      const del = await handlers.get("relayDelete")({ slug: "demo-na" });
      assert.equal(del.ok, true);
      assert.equal(del.relays.length, 0);
      const secretsAfter = JSON.parse(await fs.readFile(path.join(tmpHome, ".t3", "dsh-go-quota", "secrets.json"), "utf8"));
      assert.deepEqual(secretsAfter, {});
    } finally {
      if (typeof dispose === "function") await dispose();
    }
  } finally {
    srv.close();
    if (oldHome === undefined) delete process.env.HOME;
    else process.env.HOME = oldHome;
    if (oldUserProfile === undefined) delete process.env.USERPROFILE;
    else process.env.USERPROFILE = oldUserProfile;
    await rmDirSafe(tmpHome);
  }
});

test("v1.3.0 bilingual probes, error priority, self-heal, budget ledger, GLM Coding Plan, and DPAPI", async () => {
  const cjkRe = /[\u4e00-\u9fff]/;
  // G1: ensureCollectorAlive platform specs + cooldown guard
  const calls = [];
  const execFn = (cmd, args) => calls.push([cmd, args]);
  const rWin = await ensureCollectorAlive({ routeExists: true, platform: "win32", nowMs: 1_000_000, force: true, execFn });
  assert.equal(rWin.attempted, true);
  assert.equal(rWin.cmd, "schtasks.exe");
  const rCool = await ensureCollectorAlive({ routeExists: true, platform: "win32", nowMs: 1_060_000, execFn });
  assert.equal(rCool.attempted, false);
  assert.equal(rCool.reason, "cooldown");
  const rMac = await ensureCollectorAlive({ routeExists: true, platform: "darwin", uid: 501, nowMs: 1_500_000, execFn });
  assert.equal(rMac.cmd, "launchctl");
  assert.ok(rMac.args.includes("gui/501/com.t3code.quota-source"));
  const rLin = await ensureCollectorAlive({ routeExists: true, platform: "linux", nowMs: 2_000_000, execFn });
  assert.equal(rLin.cmd, "systemctl");
  assert.equal(calls.length, 3);

  // S1: async DPAPI round-trip (Windows only)
  if (process.platform === "win32") {
    const rawSec = "sk-node-dpapi-test-130";
    const [enc] = await dpapiProtectBatchAsync([rawSec]);
    assert.ok(enc.startsWith("dpapi:") && !enc.includes(rawSec));
    assert.equal(await dpapiUnprotectAsync(enc), rawSec);
  }

  // C1 + G1 + L1: mock GLM Coding Plan + 401>403>429>404 priority + zero CJK in messageEn/labelEn
  const srv = http.createServer((req, res) => {
    res.setHeader("Content-Type", "application/json");
    if (req.url === "/api/monitor/usage/quota/limit") {
      return res.end(JSON.stringify({ code: 200, data: { limits: [{ type: "TOKENS_LIMIT", percentage: 35 }] } }));
    }
    if (req.url === "/api/usage/token/") {
      res.statusCode = 401;
      return res.end("{}");
    }
    if (req.url === "/dashboard/billing/credit_grants") {
      res.statusCode = 404;
      return res.end("{}");
    }
    res.statusCode = 404;
    res.end("{}");
  });
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  const mockUrl = `http://127.0.0.1:${srv.address().port}`;
  const tmpHome = await fs.mkdtemp(path.join(os.tmpdir(), "t3qp-v130-"));
  const oldHome = process.env.HOME;
  const oldUserProfile = process.env.USERPROFILE;
  try {
    process.env.HOME = tmpHome;
    process.env.USERPROFILE = tmpHome;
    const pGlm = await probeRelayLive({ baseURL: mockUrl, protocol: "glm" }, "ANY_GLM");
    assert.equal(pGlm.ok, true);
    assert.ok(pGlm.messageEn && !cjkRe.test(pGlm.messageEn), pGlm.messageEn);
    assert.ok(pGlm.labelEn && !cjkRe.test(pGlm.labelEn), pGlm.labelEn);
    const pPrio = await probeRelayLive({ baseURL: mockUrl, protocol: "auto" }, "BAD_KEY");
    assert.equal(pPrio.ok, false);
    assert.ok(pPrio.message.includes("401") && pPrio.messageEn.includes("401") && !cjkRe.test(pPrio.messageEn), JSON.stringify(pPrio));

    // B1: budget ledger save/test/history without any HTTP call or secret
    const handlers = new Map();
    const dispose = await activate({ handle: (name, fn) => handlers.set(name, fn) });
    try {
      const bTest = await handlers.get("relayTest")({ protocol: "budget", budgetTotal: 50 });
      assert.equal(bTest.ok, true);
      assert.ok(bTest.messageEn && !cjkRe.test(bTest.messageEn), bTest.messageEn);
      const bSave = await handlers.get("relaySave")({ label: "OpenAI Budget", protocol: "budget", carrier: "balances", budgetTotal: 50, budgetProvider: "openai", unit: "$" });
      assert.equal(bSave.ok, true);
      const hist = await handlers.get("history")({ hours: 24 });
      assert.equal(hist.budgets.length, 1);
      assert.equal(hist.budgets[0].budgetTotal, 50);
      assert.equal(hist.budgets[0].budgetProvider, "openai");
    } finally {
      if (typeof dispose === "function") await dispose();
    }
  } finally {
    srv.close();
    if (oldHome === undefined) delete process.env.HOME;
    else process.env.HOME = oldHome;
    if (oldUserProfile === undefined) delete process.env.USERPROFILE;
    else process.env.USERPROFILE = oldUserProfile;
    await rmDirSafe(tmpHome);
  }
});

test("v1.4.0 protocol contract fixtures, async batched DPAPI, cache, and relayErrors surfacing", async () => {
  const root = path.resolve(import.meta.dirname, "..");
  const cases = JSON.parse(await fs.readFile(path.join(root, "tests", "fixtures", "protocol_cases.json"), "utf8"));
  assert.ok(cases.length >= 24);
  for (const c of cases) {
    const res = parseProbePayload(c.kind, c.payload, c.cfg || {});
    if (c.expect.ok) {
      assert.ok(res, `${c.name}: expected ok`);
      if ("balance" in c.expect) assert.equal(res.balance, c.expect.balance, c.name);
      if ("unlimited" in c.expect) assert.equal(Boolean(res.unlimited), Boolean(c.expect.unlimited), c.name);
      if ("unit" in c.expect) assert.equal(res.unit || "", c.expect.unit, c.name);
    } else {
      assert.equal(res, null, `${c.name}: expected null`);
    }
  }

  if (process.platform === "win32") {
    const batch = await dpapiProtectBatchAsync(["sk-batch-1", "sk-batch-2"]);
    assert.equal(batch.length, 2);
    assert.ok(batch.every((x) => x.startsWith("dpapi:")));
    assert.equal(await dpapiUnprotectAsync(batch[0]), "sk-batch-1");
    assert.equal(await dpapiUnprotectAsync(batch[1]), "sk-batch-2");
  }

  const tmpHome = await fs.mkdtemp(path.join(os.tmpdir(), "t3qp-v140-"));
  const oldHome = process.env.HOME;
  const oldUserProfile = process.env.USERPROFILE;
  try {
    process.env.HOME = tmpHome;
    process.env.USERPROFILE = tmpHome;
    clearSecretsCache();
    const qDir = path.join(tmpHome, ".t3", "dsh-go-quota");
    await fs.mkdir(qDir, { recursive: true });
    await fs.writeFile(path.join(qDir, "relays.json"), JSON.stringify({
      relays: [{ id: "bad-relay", label: "Bad Relay", baseURL: "https://example.com/v1", protocol: "oneapi", apiKeyEnv: "MISSING_KEY" }],
    }), "utf8");
    await fs.writeFile(path.join(qDir, "status.json"), JSON.stringify({
      at: Math.floor(Date.now() / 1000),
      nextAt: Math.floor(Date.now() / 1000) + 60,
      result: "ok|ok|relay_unavailable",
      sources: ["codex"],
      relayErrors: { "bad-relay": { status: 401, code: "invalid_key", retryAfterSec: 540 } },
    }), "utf8");
    const handlers = new Map();
    const dispose = await activate({ handle: (name, fn) => handlers.set(name, fn) });
    try {
      const list = await handlers.get("relaysList")();
      assert.equal(list.relays.length, 1);
      assert.deepEqual(list.relays[0].lastError, { status: 401, code: "invalid_key", retryAfterSec: 540 });
      const health = await handlers.get("health")();
      assert.equal(health.relayErrors["bad-relay"].status, 401);
    } finally {
      if (typeof dispose === "function") await dispose();
    }
  } finally {
    clearSecretsCache();
    if (oldHome === undefined) delete process.env.HOME;
    else process.env.HOME = oldHome;
    if (oldUserProfile === undefined) delete process.env.USERPROFILE;
    else process.env.USERPROFILE = oldUserProfile;
    await rmDirSafe(tmpHome);
  }
});

test("v2.0.0 smart detect, export/import template scrubbing, diagnostics, localDayKey, and relayRetry", async () => {
  assert.match(localDayKey(Date.now()), /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(["dpapi", "keychain", "libsecret", "file-0600"].includes(await vaultBackendInfo()));

  const tpl = exportRelaysTemplate([
    { id: "r1", label: "My LiteLLM", protocol: "litellm", baseURL: "https://llm.example.com", secretRef: "relay:r1", userId: "99", headers: { "X-Secret": "top-secret" }, apiKeyEnv: "LITELLM_KEY" },
    { id: "b1", label: "Monthly OpenAI", protocol: "budget", budgetTotal: 50, budgetCycle: "monthly", budgetResetDay: 5, unit: "$" },
  ]);
  const tplStr = JSON.stringify(tpl);
  assert.equal(tpl.schemaVersion, 1);
  assert.ok(!tplStr.includes("relay:r1") && !tplStr.includes("top-secret") && !tplStr.includes('"99"'));

  const imp = importRelaysTemplate({
    schemaVersion: 1,
    relays: [
      { id: "r1", label: "Dup", protocol: "litellm", baseURL: "https://llm.example.com" },
      { id: "evil", label: "Evil", protocol: "oneapi", baseURL: "http://evil.example.com" },
      { id: "ok2", label: "Valid DeepSeek", protocol: "deepseek", baseURL: "https://api.deepseek.com", apiKeyEnv: "DS_KEY" },
    ],
  }, tpl.relays);
  assert.equal(imp.ok, true);
  assert.equal(imp.added, 1);
  assert.equal(imp.skipped, 1);
  assert.equal(imp.rejected, 1);

  const srv = http.createServer((req, res) => {
    res.setHeader("Content-Type", "application/json");
    if (req.url === "/key/info") {
      return res.end(JSON.stringify({ info: { max_budget: 100, spend: 12.5 } }));
    }
    if (req.url.startsWith("/v1/organizations/cost_report")) {
      if (req.headers["x-api-key"] !== "sk-ant-ok" || !req.headers["anthropic-version"]) {
        res.statusCode = 401;
        return res.end("{}");
      }
      return res.end(JSON.stringify({ data: [{ results: [{ amount: "8.25" }] }] }));
    }
    res.statusCode = 404;
    res.end("{}");
  });
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  const mockUrl = `http://127.0.0.1:${srv.address().port}`;
  const tmpHome = await fs.mkdtemp(path.join(os.tmpdir(), "t3qp-v200-"));
  const oldHome = process.env.HOME;
  const oldUserProfile = process.env.USERPROFILE;
  try {
    process.env.HOME = tmpHome;
    process.env.USERPROFILE = tmpHome;
    const det = await detectRelayLive({ baseURL: mockUrl }, "sk-demo");
    assert.equal(det.ok, true);
    assert.equal(det.protocol, "litellm");
    assert.equal(det.balance, 87.5);
    assert.ok(det.latencyMs >= 0);

    const ant = await probeRelayLive({ baseURL: mockUrl, protocol: "anthropic_org", budgetTotal: 40 }, "sk-ant-ok");
    assert.equal(ant.ok, true);
    assert.equal(ant.balance, 31.75);

    const qDir = path.join(tmpHome, ".t3", "dsh-go-quota");
    await fs.mkdir(qDir, { recursive: true });
    await fs.writeFile(path.join(qDir, "failures.log"), "Bearer abc sk-9876543210 /quota/xyz123456789 me@example.com\n", "utf8");
    await fs.writeFile(path.join(qDir, "relays.json"), JSON.stringify({ relays: [{ id: "lt", label: "LT", protocol: "litellm", baseURL: mockUrl, apiKeyEnv: "NO_ENV" }] }), "utf8");
    const diag = await exportDiagnostics(qDir);
    const diagStr = JSON.stringify(diag);
    assert.equal(diag.schemaVersion, 1);
    assert.ok(!diagStr.includes("sk-9876543210") && !diagStr.includes("xyz123456789") && !diagStr.includes("me@example.com"));

    const handlers = new Map();
    const dispose = await activate({ handle: (name, fn) => handlers.set(name, fn) });
    try {
      await handlers.get("relaySave")({ id: "lt-live", label: "LT Live", protocol: "litellm", baseURL: mockUrl, secretValue: "sk-lt-secret" });
      const ret = await handlers.get("relayRetry")({ slug: "lt-live" });
      assert.equal(ret.ok, true);
      assert.equal(ret.balance, 87.5);
      const exp = await handlers.get("relaysExport")();
      assert.ok(!JSON.stringify(exp).includes("sk-lt-secret"));
    } finally {
      if (typeof dispose === "function") await dispose();
    }
  } finally {
    srv.close();
    clearSecretsCache();
    if (oldHome === undefined) delete process.env.HOME;
    else process.env.HOME = oldHome;
    if (oldUserProfile === undefined) delete process.env.USERPROFILE;
    else process.env.USERPROFILE = oldUserProfile;
    await rmDirSafe(tmpHome);
  }
});

test("v2.0.1 native DSH poller hydrates t3x_live_cache, probes OpenCode Go + WorkBuddy, and exposes builtinGroups", async () => {
  const secretKey = "oc_test_secret_v201_never_leak";
  const srv = http.createServer((req, res) => {
    res.setHeader("Content-Type", "application/json");
    if (req.url === "/zen/go/v1/usage") {
      if (req.headers.authorization !== `Bearer ${secretKey}`) {
        res.statusCode = 401;
        return res.end("{}");
      }
      return res.end(JSON.stringify({
        usage: {
          rolling: { percent: 10, resetsAt: "2027-01-01T00:00:00Z", status: "ok" },
          weekly: { percent: 20, resetsAt: "2027-01-05T00:00:00Z", status: "ok" },
          monthly: { percent: 30, resetsAt: "2027-01-15T00:00:00Z", status: "ok" },
        },
      }));
    }
    if (req.url === "/api/usage/token/") {
      return res.end(JSON.stringify({ code: true, data: { total_granted: 6053, total_used: 0, total_available: 6053, pool_available: true } }));
    }
    res.statusCode = 404;
    res.end("{}");
  });
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  const mockUrl = `http://127.0.0.1:${srv.address().port}`;
  const tmpHome = await fs.mkdtemp(path.join(os.tmpdir(), "t3qp-v201-"));
  const oldHome = process.env.HOME;
  const oldUserProfile = process.env.USERPROFILE;
  const oldKey = process.env.OPENCODE_API_KEY;
  try {
    process.env.HOME = tmpHome;
    process.env.USERPROFILE = tmpHome;
    process.env.OPENCODE_API_KEY = secretKey;
    const qDir = path.join(tmpHome, ".t3", "dsh-go-quota");
    await fs.mkdir(qDir, { recursive: true });
    await fs.writeFile(path.join(qDir, "relays.json"), JSON.stringify({
      relays: [{ id: "workbuddy-local", label: "WorkBuddy", baseURL: mockUrl, protocol: "oneapi", carrier: "dsh", apiKeyEnv: "OPENCODE_API_KEY" }],
    }), "utf8");

    const goWins = await fetchOpenCodeGoNative({ url: `${mockUrl}/zen/go/v1/usage`, tokenOverride: secretKey, attempts: 1 });
    assert.equal(goWins.length, 3);
    assert.equal(goWins[0].id, "go_rolling");

    const poller = createNativePoller(qDir, { goOpts: { url: `${mockUrl}/zen/go/v1/usage`, attempts: 1 }, pollMs: 600000 });
    await poller.ready;
    await poller.refreshNow();
    const groups = poller.getGroups();
    await poller.stop();
    assert.ok(groups.some((g) => g.id === "dsh-go"), JSON.stringify(groups));
    assert.ok(groups.some((g) => g.id === "dsh-relay-workbuddy-local" && g.windows[0].label.includes("6053")), JSON.stringify(groups));
    assert.ok(!JSON.stringify(groups).includes(secretKey), "secret must never leak in builtinGroups");

    const cacheDoc = JSON.parse(await fs.readFile(path.join(qDir, "t3x_live_cache.json"), "utf8"));
    assert.ok(Array.isArray(cacheDoc.groups) && cacheDoc.groups.length >= 2);
    const handlers = new Map();
    const dispose = await activate({ handle: (name, fn) => handlers.set(name, fn) });
    try {
      await new Promise((r) => setTimeout(r, 80));
      const live = await handlers.get("liveGroups")();
      assert.ok(Array.isArray(live.groups) && live.groups.length >= 2);
      const hist = await handlers.get("history")({ hours: 24 });
      assert.ok(Array.isArray(hist.builtinGroups) && hist.builtinGroups.length >= 2);
      assert.ok(!JSON.stringify(hist).includes(secretKey));
    } finally {
      if (typeof dispose === "function") await dispose();
    }
  } finally {
    srv.close();
    clearSecretsCache();
    if (oldHome === undefined) delete process.env.HOME;
    else process.env.HOME = oldHome;
    if (oldUserProfile === undefined) delete process.env.USERPROFILE;
    else process.env.USERPROFILE = oldUserProfile;
    if (oldKey === undefined) delete process.env.OPENCODE_API_KEY;
    else process.env.OPENCODE_API_KEY = oldKey;
    await rmDirSafe(tmpHome);
  }
});

test("v2.0.4 bundled t3x-server.mjs contains zero sync subprocess/fs-exists calls and vaultBackendInfo is async + cached", async () => {
  const root = path.resolve(import.meta.dirname, "..");
  const bundled = await fs.readFile(path.join(root, "t3x-server.mjs"), "utf8");
  assert.equal(/\bspawnSync\b/.test(bundled), false, "t3x-server.mjs must not contain spawnSync");
  assert.equal(/\bexecSync\b/.test(bundled), false, "t3x-server.mjs must not contain execSync");
  assert.equal(/\bexecFileSync\b/.test(bundled), false, "t3x-server.mjs must not contain execFileSync");
  assert.equal(/\bexistsSync\b/.test(bundled), false, "t3x-server.mjs must not contain existsSync");
  assert.equal(/\breadFileSync\b/.test(bundled), false, "t3x-server.mjs must not contain readFileSync");
  assert.equal(/\bwriteFileSync\b/.test(bundled), false, "t3x-server.mjs must not contain writeFileSync");
  assert.equal(/from\s+["']node:fs["']/.test(bundled), false, "t3x-server.mjs must not import sync node:fs");
  clearSecretsCache();
  const b1 = await vaultBackendInfo();
  const b2 = await vaultBackendInfo();
  assert.equal(b1, b2);
  assert.ok(["dpapi", "keychain", "libsecret", "file-0600"].includes(b1));
});

test("v2.1.1 atomicWritePrivateJson backup + corruption recovery & inspectJsonIntegrity", async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "t3qp-bak-"));
  try {
    const target = path.join(tmpDir, "relays.json");
    await atomicWritePrivateJson(target, { relays: [{ id: "first" }] }, { backup: true });
    await atomicWritePrivateJson(target, { relays: [{ id: "second" }] }, { backup: true });
    const okInfo = await inspectJsonIntegrity(target);
    assert.equal(okInfo.state, "ok");
    assert.equal(okInfo.hasBackup, true);

    await fs.writeFile(target, "{broken-json", "utf8");
    const recInfo = await inspectJsonIntegrity(target);
    assert.equal(recInfo.state, "recovered_bak");

    await fs.unlink(`${target}.bak`);
    const badInfo = await inspectJsonIntegrity(target);
    assert.equal(badInfo.state, "corrupt");
  } finally {
    await rmDirSafe(tmpDir);
  }
});

test("v2.1.1 circuit breaker backoff, concurrency cap <= 4, force bypass, and doctor RPC", async () => {
  const secretKey = "sk-v211-secret-never-leak";
  let inFlight = 0;
  let maxInFlight = 0;
  const hitCounts = new Map();
  const srv = http.createServer(async (req, res) => {
    const id = req.headers["x-relay-id"] || req.url;
    hitCounts.set(id, (hitCounts.get(id) || 0) + 1);
    inFlight++;
    if (inFlight > maxInFlight) maxInFlight = inFlight;
    await new Promise((r) => setTimeout(r, 40));
    inFlight--;
    res.setHeader("Content-Type", "application/json");
    if (String(id).startsWith("/fail")) {
      res.statusCode = 500;
      return res.end("{}");
    }
    return res.end(JSON.stringify({ code: true, data: { total_granted: 100, total_used: 0, total_available: 100, pool_available: true } }));
  });
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  const tmpHome = await fs.mkdtemp(path.join(os.tmpdir(), "t3qp-v211-"));
  const oldHome = process.env.HOME;
  const oldUserProfile = process.env.USERPROFILE;
  const oldKey = process.env.T3QP_TEST_KEY;
  try {
    process.env.HOME = tmpHome;
    process.env.USERPROFILE = tmpHome;
    process.env.T3QP_TEST_KEY = secretKey;
    const qDir = path.join(tmpHome, ".t3", "dsh-go-quota");
    await fs.mkdir(qDir, { recursive: true });
    const relays = [
      { id: "r1", label: "R1", baseURL: `${base}/ok1`, protocol: "oneapi", carrier: "balances", apiKeyEnv: "T3QP_TEST_KEY" },
      { id: "r2", label: "R2", baseURL: `${base}/ok2`, protocol: "oneapi", carrier: "balances", apiKeyEnv: "T3QP_TEST_KEY" },
      { id: "r3", label: "R3", baseURL: `${base}/ok3`, protocol: "oneapi", carrier: "balances", apiKeyEnv: "T3QP_TEST_KEY" },
      { id: "r4", label: "R4", baseURL: `${base}/ok4`, protocol: "oneapi", carrier: "balances", apiKeyEnv: "T3QP_TEST_KEY" },
      { id: "r5", label: "R5", baseURL: `${base}/ok5`, protocol: "oneapi", carrier: "balances", apiKeyEnv: "T3QP_TEST_KEY" },
      { id: "rfail", label: "RFail", baseURL: `${base}/fail`, protocol: "oneapi", carrier: "balances", apiKeyEnv: "T3QP_TEST_KEY" },
    ];
    await atomicWritePrivateJson(path.join(qDir, "relays.json"), { relays });

    const poller = createNativePoller(qDir, { pollMs: 600000 });
    await poller.ready;
    await poller.refreshNow();
    assert.ok(maxInFlight <= 4, `concurrency exceeded 4: ${maxInFlight}`);
    const circuits = poller.getCircuitState();
    assert.ok(circuits.rfail && circuits.rfail.fails >= 1 && circuits.rfail.openUntilMs > Date.now(), JSON.stringify(circuits));
    const failHitsBefore = [...hitCounts.entries()].filter(([k]) => String(k).startsWith("/fail")).reduce((s, [, v]) => s + v, 0);
    // Normal refresh respects circuit breaker cooldown
    await poller.refreshNow();
    const failHitsCooldown = [...hitCounts.entries()].filter(([k]) => String(k).startsWith("/fail")).reduce((s, [, v]) => s + v, 0);
    assert.equal(failHitsCooldown, failHitsBefore, "cooldown must skip failing relay");
    // Forced refresh bypasses circuit breaker cooldown
    await poller.refreshNow({ force: true });
    const failHitsForced = [...hitCounts.entries()].filter(([k]) => String(k).startsWith("/fail")).reduce((s, [, v]) => s + v, 0);
    assert.ok(failHitsForced > failHitsBefore, "force refresh must bypass cooldown");

    const docMatch = await runDoctorCheck(qDir, { webVersion: PKG_VERSION, poller });
    assert.equal(docMatch.version, PKG_VERSION);
    assert.equal(docMatch.checks.versionSync.ok, true);
    assert.equal(docMatch.total, 6);
    assert.ok(!JSON.stringify(docMatch).includes(secretKey), "doctor output must never leak secrets");

    const docMismatch = await runDoctorCheck(qDir, { webVersion: "2.0.1", poller });
    assert.equal(docMismatch.checks.versionSync.ok, false);
    assert.ok(docMismatch.hints.some((h) => h.code === "version_mismatch"), JSON.stringify(docMismatch.hints));

    // Also confirm activate() wires doctor RPC and history returns serverVersion
    const handlers = new Map();
    const dispose = await activate({ handle: (name, fn) => handlers.set(name, fn) });
    try {
      assert.equal(typeof handlers.get("doctor"), "function");
      const rpcDoc = await handlers.get("doctor")({ webVersion: PKG_VERSION });
      assert.equal(rpcDoc.version, PKG_VERSION);
      assert.equal(rpcDoc.checks.versionSync.ok, true);
      const histDoc = await handlers.get("history")({ hours: 24 });
      assert.equal(histDoc.serverVersion, PKG_VERSION);
    } finally {
      if (typeof dispose === "function") await dispose();
      await poller.stop();
    }
  } finally {
    srv.close();
    clearSecretsCache();
    if (oldHome === undefined) delete process.env.HOME;
    else process.env.HOME = oldHome;
    if (oldUserProfile === undefined) delete process.env.USERPROFILE;
    else process.env.USERPROFILE = oldUserProfile;
    if (oldKey === undefined) delete process.env.T3QP_TEST_KEY;
    else process.env.T3QP_TEST_KEY = oldKey;
    await rmDirSafe(tmpHome);
  }
});

test("v2.3.0 encrypted webhook config, SSRF guard, multi-platform payload formatting, and live notify", async () => {
  const feishu = buildWebhookPayload("https://open.feishu.cn/open-apis/bot/v2/hook/abc", { title: "Alert", body: "Low" });
  assert.equal(feishu.msg_type, "text");
  assert.ok(feishu.content.text.includes("Alert") && feishu.content.text.includes("Low"));
  const wecom = buildWebhookPayload("https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=x", { title: "Alert", body: "Low" });
  assert.equal(wecom.msgtype, "text");
  const discord = buildWebhookPayload("https://discord.com/api/webhooks/1/tok", { title: "Alert", body: "Low" });
  assert.equal(discord.content, "**Alert**\nLow");
  const slack = buildWebhookPayload("https://hooks.slack.com/services/T/B/X", { title: "Alert", body: "Low" });
  assert.equal(slack.text, "*Alert*\nLow");
  const generic = buildWebhookPayload("https://example.com/hook", { title: "Test", body: "OK", test: true, carrier: "Codex", remainingPercent: 9 });
  assert.equal(generic.event, "quota_test");
  assert.equal(generic.remainingPercent, 9);

  const received = [];
  const srv = http.createServer((req, res) => {
    let body = "";
    req.on("data", (chunk) => { body += chunk; });
    req.on("end", () => {
      received.push({ method: req.method, url: req.url, body: JSON.parse(body || "{}") });
      res.setHeader("Content-Type", "application/json");
      res.end('{"ok":true}');
    });
  });
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  const mockHook = `http://127.0.0.1:${srv.address().port}/hook-secret-path`;
  const tmpHome = await fs.mkdtemp(path.join(os.tmpdir(), "t3qp-v230-"));
  const oldHome = process.env.HOME;
  const oldUserProfile = process.env.USERPROFILE;
  try {
    process.env.HOME = tmpHome;
    process.env.USERPROFILE = tmpHome;
    clearSecretsCache();
    const qDir = path.join(tmpHome, ".t3", "dsh-go-quota");
    await fs.mkdir(qDir, { recursive: true });

    const bad = await setWebhookConfig(qDir, "http://evil.example.com/hook");
    assert.equal(bad.ok, false);
    const saved = await setWebhookConfig(qDir, mockHook);
    assert.equal(saved.ok, true);
    assert.equal(saved.configured, true);
    assert.ok(!JSON.stringify(saved).includes("hook-secret-path"), "hook path must never leak");

    const info = await getWebhookConfig(qDir);
    assert.equal(info.configured, true);
    assert.ok(info.host.startsWith("127.0.0.1:"), `expected decoded loopback host, got ${info.host}`);
    assert.ok(!JSON.stringify(info).includes("hook-secret-path"));
    const secretsDisk = await fs.readFile(path.join(qDir, "secrets.json"), "utf8");
    if (process.platform === "win32") {
      assert.ok(!secretsDisk.includes("hook-secret-path") && secretsDisk.includes("dpapi:"));
    }

    const sent = await sendWebhookAlert(qDir, { title: "Codex Low", body: "9% left", carrier: "Codex", remainingPercent: 9 });
    assert.equal(sent.ok, true);
    assert.equal(received.length, 1);
    assert.equal(received[0].body.title, "Codex Low");
    assert.ok(!JSON.stringify(sent).includes("hook-secret-path"));

    const cleared = await setWebhookConfig(qDir, "");
    assert.equal(cleared.ok, true);
    assert.equal(cleared.configured, false);
    const skipped = await sendWebhookAlert(qDir, { title: "Skip", body: "No hook" });
    assert.equal(skipped.skipped, true);
  } finally {
    srv.close();
    clearSecretsCache();
    if (oldHome === undefined) delete process.env.HOME;
    else process.env.HOME = oldHome;
    if (oldUserProfile === undefined) delete process.env.USERPROFILE;
    else process.env.USERPROFILE = oldUserProfile;
    await rmDirSafe(tmpHome);
  }
});

test("v2.3.2 concurrent atomicWritePrivateJson serialization and deleted-relay eviction", async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "t3qp-v232-"));
  const oldHome = process.env.HOME;
  const oldUserProfile = process.env.USERPROFILE;
  const oldKey = process.env.T3QP_V232_KEY;
  let failActive = false;
  const srv = http.createServer((req, res) => {
    res.setHeader("Content-Type", "application/json");
    if (req.url.startsWith("/active") && failActive) {
      res.statusCode = 500;
      return res.end("{}");
    }
    return res.end(JSON.stringify({ code: true, data: { total_granted: 200, total_used: 0, total_available: 200, pool_available: true } }));
  });
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  try {
    process.env.HOME = tmpDir;
    process.env.USERPROFILE = tmpDir;
    process.env.T3QP_V232_KEY = "sk-v232-never-leak";
    const target = path.join(tmpDir, "concurrent.json");
    await Promise.all(Array.from({ length: 12 }, (_, i) => atomicWritePrivateJson(target, { seq: i }, { backup: true })));
    const parsed = JSON.parse(await fs.readFile(target, "utf8"));
    assert.equal(typeof parsed.seq, "number");
    const leftovers = (await fs.readdir(tmpDir)).filter((name) => name.endsWith(".tmp"));
    assert.deepEqual(leftovers, [], `leftover temp files: ${leftovers.join(", ")}`);

    const qDir = path.join(tmpDir, ".t3", "dsh-go-quota");
    await fs.mkdir(qDir, { recursive: true });
    await atomicWritePrivateJson(path.join(qDir, "relays.json"), {
      relays: [
        { id: "keep-me", label: "Keep", baseURL: `${base}/active`, protocol: "oneapi", carrier: "balances", apiKeyEnv: "T3QP_V232_KEY" },
        { id: "drop-me", label: "Drop", baseURL: `${base}/drop`, protocol: "oneapi", carrier: "dsh", apiKeyEnv: "T3QP_V232_KEY" },
      ],
    });
    const poller = createNativePoller(qDir, { pollMs: 600000 });
    try {
      await poller.ready;
      await poller.refreshNow();
      let ids = poller.getGroups().map((g) => g.id);
      assert.ok(ids.includes("bal-relay-keep-me"), JSON.stringify(ids));
      assert.ok(ids.includes("dsh-relay-drop-me"), JSON.stringify(ids));

      failActive = true;
      await atomicWritePrivateJson(path.join(qDir, "relays.json"), {
        relays: [
          { id: "keep-me", label: "Keep", baseURL: `${base}/active`, protocol: "oneapi", carrier: "balances", apiKeyEnv: "T3QP_V232_KEY" },
        ],
      });
      await poller.refreshNow({ force: true });
      ids = poller.getGroups().map((g) => g.id);
      assert.ok(ids.includes("bal-relay-keep-me"), "active relay must remain cached during transient 500");
      assert.equal(ids.includes("dsh-relay-drop-me"), false, "deleted relay must be evicted immediately");
      const cacheDoc = JSON.parse(await fs.readFile(path.join(qDir, "t3x_live_cache.json"), "utf8"));
      assert.equal(cacheDoc.groups.some((g) => g.id === "dsh-relay-drop-me"), false, "deleted relay must be evicted from cache file");
    } finally {
      await poller.stop();
    }
  } finally {
    srv.close();
    clearSecretsCache();
    if (oldHome === undefined) delete process.env.HOME;
    else process.env.HOME = oldHome;
    if (oldUserProfile === undefined) delete process.env.USERPROFILE;
    else process.env.USERPROFILE = oldUserProfile;
    if (oldKey === undefined) delete process.env.T3QP_V232_KEY;
    else process.env.T3QP_V232_KEY = oldKey;
    await rmDirSafe(tmpDir);
  }
});
