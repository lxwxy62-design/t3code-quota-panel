import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { inferProtocol } from "./probes.mjs";
import { hostSummary, isSafeRelayUrl, readJsonFile, slugifyRelayId } from "./secrets.mjs";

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
