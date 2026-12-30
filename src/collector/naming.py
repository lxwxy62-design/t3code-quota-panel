"""Multi-relay 4-tier adaptive naming, disambiguation, and DSH/user discovery."""
from __future__ import annotations

import hashlib
import json
import os
import re
import urllib.parse
from pathlib import Path

from .protocols import _infer_relay_protocol
from .storage import (
    _CARRIER_LABELS,
    ROOT,
    _is_safe_rel_path,
    _is_safe_relay_url,
    _resolve_env_value,
    _resolve_secret,
    _sanitize_custom_headers,
)


_GENERIC_RELAY_IDS = {
    "relay", "custom", "default", "oneapi", "newapi", "openai", "openai-compat",
    "provider", "local", "api", "node", "channel", "upstream", "gateway", "gw", "main",
}
_GENERIC_SUBDOMAINS = {
    "api", "www", "gateway", "gw", "llm", "ai", "chat", "v1", "openai",
    "oneapi", "newapi", "relay", "one", "app", "service", "srv",
}
_KNOWN_HOST_LABELS = (
    ("openrouter.ai", "OpenRouter"),
    ("api.deepseek.com", "DeepSeek"),
    ("siliconflow.", "SiliconFlow"),
    ("moonshot.", "Kimi"),
    ("open.bigmodel.cn", "GLM"),
    ("api.minimax.", "MiniMax"),
    ("minimax.chat", "MiniMax"),
    ("dashscope.aliyuncs.com", "Qwen"),
)


def _normalize_relay_tag(kind: str = "", tag: str = "") -> str:
    """Normalize source tag to the clean 2-tag relay taxonomy: '订阅' or '中转'."""
    for raw in (tag, kind):
        low = str(raw or "").strip().lower()
        if low in ("subscription", "sub", "订阅"):
            return "订阅"
    return "中转"


def _extract_domain_label(base_url: str) -> str:
    parsed = urllib.parse.urlparse(str(base_url or "").strip())
    host = (parsed.hostname or "").lower().strip(".")
    if not host:
        return "Relay"
    if host in ("127.0.0.1", "localhost", "::1") or host.startswith("127."):
        return f"本地:{parsed.port}" if parsed.port else "本地"
    for pat, label in _KNOWN_HOST_LABELS:
        if pat in host:
            return label
    parts = [p for p in host.split(".") if p]
    while len(parts) > 1 and parts[0] in _GENERIC_SUBDOMAINS:
        parts.pop(0)
    if len(parts) >= 2:
        # Handle multi-part public suffixes like .com.cn / .co.uk
        if len(parts) >= 3 and parts[-2] in ("com", "net", "org", "co", "ai", "io") and len(parts[-1]) == 2:
            core = parts[-3]
        else:
            core = parts[-2]
    else:
        core = parts[0]
    cleaned = re.sub(r"[-_]+", " ", core).strip()
    return " ".join(w if not w.isascii() else w.capitalize() for w in cleaned.split()) or "Relay"


def _humanize_slug(pid: str) -> str:
    raw = str(pid or "").strip()
    stripped = re.sub(r"[-_]+(local|relay|api)$", "", raw, flags=re.I).strip("-_ ")
    base = stripped or raw
    if not base:
        return "Relay"
    if re.search(r"[\u4e00-\u9fff]", base):
        return re.sub(r"\s+", " ", base)[:36].strip()
    words = [w for w in re.split(r"[-_\s]+", base) if w]
    out = []
    for w in words:
        lw = w.lower()
        if lw == "workbuddy":
            out.append("WorkBuddy")
        elif lw == "openrouter":
            out.append("OpenRouter")
        elif lw == "siliconflow":
            out.append("SiliconFlow")
        elif lw == "deepseek":
            out.append("DeepSeek")
        elif lw == "codebuddy":
            out.append("CodeBuddy")
        elif lw == "opencode":
            out.append("OpenCode")
        elif lw == "minimax":
            out.append("MiniMax")
        elif lw in ("glm", "api", "gpt", "ai", "llm"):
            out.append(lw.upper())
        elif w.isascii():
            out.append(w.capitalize())
        else:
            out.append(w)
    return (" ".join(out) or "Relay")[:36].strip()


def _is_generic_relay_id(pid: str) -> bool:
    s = str(pid or "").strip().lower()
    if not s:
        return True
    base = re.sub(r"[-_\s]*\d+$", "", s).strip("-_ ")
    return s in _GENERIC_RELAY_IDS or base in _GENERIC_RELAY_IDS


def _nice_relay_label(pid: str, display: str, base_url: str) -> str:
    """4-tier relay label resolver:
    1) Explicit custom display/label distinct from pid (never clobbered by brand sniffing).
    2) Exact known slug/host normalization (workbuddy-local -> WorkBuddy, openrouter.ai -> OpenRouter, etc.).
    3) Humanized meaningful pid (stripping -local/-relay/-api noise, keeping suffixes like WorkBuddy 2).
    4) Domain extraction fallback from baseURL when pid is generic (e.g. relay-1 -> Foxcode, loopback -> 本地:7865).
    """
    pid_s = str(pid or "").strip()
    disp_s = re.sub(r"\s+", " ", str(display or "")).strip()
    pid_low = pid_s.lower()
    disp_low = disp_s.lower()

    # Clean redundant default WorkBuddy local-site suffix while keeping custom names like "WorkBuddy 2号"
    if pid_low in ("workbuddy", "workbuddy-local") and disp_s and re.fullmatch(r"workbuddy(?:\s*(?:本地站点|本地|local))?", disp_s, re.I):
        return "WorkBuddy"

    # Tier 1: user gave a distinct custom displayName / label — preserve verbatim!
    if disp_s and disp_low != pid_low:
        return disp_s[:36].strip()

    # Tier 2: exact well-known slug
    if pid_low in ("workbuddy", "workbuddy-local"):
        return "WorkBuddy"
    if pid_low in ("opencode", "opencode-go"):
        return "OpenCode Go"
    if pid_low == "openrouter":
        return "OpenRouter"
    if pid_low == "siliconflow":
        return "SiliconFlow"
    if pid_low in ("moonshot", "kimi"):
        return "Kimi"
    if pid_low == "deepseek":
        return "DeepSeek"

    # Tier 3: meaningful non-generic pid (keeps CJK and suffixes like workbuddy-2 -> WorkBuddy 2)
    if pid_s and not _is_generic_relay_id(pid_s):
        return _humanize_slug(pid_s)

    # Tier 4: known host or domain extraction from baseURL
    return _extract_domain_label(base_url)[:36].strip()


def _disambiguate_relay_labels(relays: list[dict]) -> list[dict]:
    """Ensure no two relays share the same case-insensitive display label."""
    groups: dict[str, list[dict]] = {}
    for r in relays:
        key = str(r.get("label") or "").strip().lower()
        groups.setdefault(key, []).append(r)
    for key, items in groups.items():
        if len(items) < 2:
            continue
        used: set[str] = set()
        # Try distinct domain/port hints first
        hints = [_extract_domain_label(r.get("root_url") or "") for r in items]
        distinct_hints = len({h.lower() for h in hints}) == len(items)
        for idx, (r, hint) in enumerate(zip(items, hints), 1):
            base = str(r.get("label") or "Relay").strip()
            if distinct_hints and hint.lower() != base.lower():
                candidate = f"{base} ({hint})"
            else:
                slug = str(r.get("slug") or "")
                tail_m = re.search(r"[-_]?([a-z0-9]+)$", slug)
                tail = tail_m.group(1) if tail_m else str(idx)
                candidate = f"{base} ({tail})" if tail.lower() not in base.lower() else f"{base} #{idx}"
            if candidate.lower() in used:
                candidate = f"{base} #{idx}"
            used.add(candidate.lower())
            r["label"] = candidate[:40].strip()
    return relays


def _load_user_relays() -> list[dict]:
    """Load optional ~/.t3/dsh-go-quota/relays.json (env-var refs or secretRef only; plaintext apiKey is ignored)."""
    cfg_path = ROOT / "relays.json"
    if not cfg_path.is_file():
        return []
    try:
        raw = json.loads(cfg_path.read_text(encoding="utf-8-sig"))
    except Exception:
        return []
    items = raw.get("relays") if isinstance(raw, dict) else raw
    if not isinstance(items, list):
        return []
    out: list[dict] = []
    for item in items:
        if not isinstance(item, dict):
            continue
        rid = str(item.get("id") or item.get("slug") or item.get("label") or "").strip()
        proto_hint = str(item.get("protocol") or "").strip().lower()
        if proto_hint == "budget":
            continue
        base_url = str(item.get("baseURL") or item.get("baseUrl") or item.get("url") or "").strip()
        env_name = str(item.get("apiKeyEnv") or "").strip()
        secret_ref = str(item.get("secretRef") or "").strip()
        if not rid or not base_url or (not env_name and not secret_ref) or not _is_safe_relay_url(base_url):
            continue
        token = _resolve_secret(env_name, secret_ref)
        if not token:
            continue
        slug = re.sub(r"[^a-z0-9_-]+", "-", rid.lower()).strip("-") or "relay"
        label = _nice_relay_label(rid, str(item.get("label") or ""), base_url)
        root_url = re.sub(r"/v1/?$", "", base_url.rstrip("/"))
        proto = _infer_relay_protocol(base_url, str(item.get("protocol") or ""))
        carrier = str(item.get("carrier") or "dsh").strip().lower() or "dsh"
        tag = _normalize_relay_tag(str(item.get("kind") or ""), str(item.get("tag") or ""))
        entry: dict = {
            "slug": slug,
            "label": label,
            "root_url": root_url,
            "token": token,
            "protocol": proto,
            "carrier": carrier,
            "tag": tag,
        }
        if item.get("userId") is not None and str(item.get("userId")).strip():
            entry["userId"] = str(item.get("userId")).strip()
        user_hdr = str(item.get("userIdHeader") or "New-Api-User").strip()
        if user_hdr and re.fullmatch(r"[A-Za-z0-9-]+", user_hdr):
            entry["userIdHeader"] = user_hdr
        if item.get("quotaPerUnit") is not None:
            entry["quotaPerUnit"] = item.get("quotaPerUnit")
        if item.get("unit") is not None:
            entry["unit"] = str(item.get("unit"))
        endpoint = str(item.get("endpoint") or "").strip()
        if endpoint and _is_safe_rel_path(endpoint):
            entry["endpoint"] = endpoint
        for k in ("balancePath", "totalPath", "usedPath"):
            if item.get(k):
                entry[k] = str(item.get(k)).strip()
        if item.get("divisor") is not None:
            entry["divisor"] = item.get("divisor")
        hdrs = _sanitize_custom_headers(item.get("headers"))
        if hdrs:
            entry["headers"] = hdrs
        for k in ("warnBelow", "hotBelow"):
            if item.get(k) is not None:
                entry[k] = item.get(k)
        out.append(entry)
    return out


def _discover_dsh_relays() -> list[dict]:
    found: dict[str, dict] = {}
    try:
        import yaml  # type: ignore
    except Exception:
        yaml = None
    dsh_dir = Path.home() / ".dsh" / "profiles"
    if yaml is not None:
        # Merge desktop first, then acp overrides same slug, then relays.json overrides both.
        for prof in ("desktop", "acp"):
            cfg_path = dsh_dir / prof / "cordis.patch.yml"
            if not cfg_path.is_file():
                continue
            try:
                doc = yaml.safe_load(cfg_path.read_text(encoding="utf-8-sig")) or {}
            except Exception:
                continue

            def walk(node):
                if isinstance(node, dict):
                    provs = node.get("providers")
                    if isinstance(provs, dict):
                        for pid, pcfg in provs.items():
                            if not isinstance(pid, str) or pid == "opencode-go" or not isinstance(pcfg, dict):
                                continue
                            base_url = str(pcfg.get("baseURL") or "").strip()
                            if not base_url or not _is_safe_relay_url(base_url):
                                continue
                            token = ""
                            if pcfg.get("apiKeyEnv"):
                                token = _resolve_env_value(str(pcfg["apiKeyEnv"]))
                            if not token and isinstance(pcfg.get("apiKey"), str):
                                raw_k = pcfg["apiKey"].strip()
                                if raw_k and not raw_k.startswith("${"):
                                    token = raw_k
                            if not token:
                                continue
                            display = str(pcfg.get("displayName") or "").strip()
                            label = _nice_relay_label(pid, display, base_url)
                            slug = re.sub(r"[^a-z0-9_-]+", "-", pid.lower()).strip("-") or "relay"
                            root_url = re.sub(r"/v1/?$", "", base_url.rstrip("/"))
                            proto = _infer_relay_protocol(base_url, str(pcfg.get("protocol") or ""))
                            tag = _normalize_relay_tag(str(pcfg.get("kind") or ""), str(pcfg.get("tag") or ""))
                            found[slug] = {
                                "slug": slug,
                                "label": label,
                                "root_url": root_url,
                                "token": token,
                                "protocol": proto,
                                "carrier": "dsh",
                                "tag": tag,
                            }
                    for v in node.values():
                        walk(v)
                elif isinstance(node, list):
                    for x in node:
                        walk(x)

            walk(doc)
    for item in _load_user_relays():
        found[item["slug"]] = item
    return _disambiguate_relay_labels(list(found.values()))
