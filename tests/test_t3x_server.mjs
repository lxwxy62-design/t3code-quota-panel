import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import {
  activate,
  buildHealthSummary,
  computeRelaySeries,
  downsample,
  isAuxiliaryWindow,
  isValidRouteToken,
  normalizeWindowKey,
} from "../t3x-server.mjs";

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
    if (typeof dispose === "function") dispose();
  } finally {
    if (oldHome === undefined) delete process.env.HOME;
    else process.env.HOME = oldHome;
    if (oldUserProfile === undefined) delete process.env.USERPROFILE;
    else process.env.USERPROFILE = oldUserProfile;
    await fs.rm(tmpHome, { recursive: true, force: true });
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
