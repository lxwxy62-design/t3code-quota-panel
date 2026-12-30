import { spawn } from "node:child_process";
import fsp from "node:fs/promises";
import path from "node:path";

import { quotaDir } from "./secrets.mjs";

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
