"""Loopback HTTP server, adaptive sampling loop, caching, and self-healing."""
from __future__ import annotations

import json
import os
import socket
import subprocess
import sys
import threading
import time
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from .naming import _discover_dsh_relays
from .protocols import (
    _parse_copilot_user,
    _parse_custom_balance,
    _parse_newapi_user_balance,
    _parse_openrouter_key_balance,
    _parse_qwen_balance,
    _parse_relay_balance,
    _parse_relay_entry,
)
from .storage import (
    CREATE_NO_WINDOW,
    PORT,
    REFRESH_OK_SEC,
    ROOT,
    STALE_TTL_SEC,
    T3_CMD,
    T3_EXE,
    T3X_EXE,
    _NoRedirectHandler,
    _atomic_write_json,
    _cache_lock,
    _cached_body,
    _cached_sources,
    _clean_detail,
    _ensure_private_perms,
    _is_safe_rel_path,
    _last_dsh_attempts,
    _last_dsh_detail,
    _load_collector_config,
    _load_dsh_query,
    _norm_pct,
    _resolve_env_value,
    _resolve_t3_install,
    _safe_read_json,
    _sanitize_custom_headers,
)


def _fetch_json_get(opener, url: str, token: str, extra_headers: dict[str, str] | None = None):
    headers = {"Authorization": "Bearer " + token, "Accept": "application/json"}
    if extra_headers:
        for k, v in _sanitize_custom_headers(extra_headers).items():
            headers[k] = v
    req = urllib.request.Request(url, headers=headers)
    with opener.open(req, timeout=3.5) as resp:
        if resp.status != 200:
            return None
        return json.loads(resp.read().decode("utf-8", "replace"))


def _fetch_openai_compat_billing(opener, root_url: str, token: str, slug: str, label: str) -> dict | None:
    """Fallback for One-API/New-API hosts that expose /v1/dashboard/billing/{subscription,usage}."""
    try:
        sub = _fetch_json_get(opener, root_url + "/v1/dashboard/billing/subscription", token)
    except Exception:
        return None
    if not isinstance(sub, dict):
        return None
    hard_limit = _parse_num(sub.get("hard_limit_usd"))
    if hard_limit is None:
        return None
    now_dt = datetime.now().astimezone()
    start_date = now_dt.replace(day=1).strftime("%Y-%m-%d")
    end_date = now_dt.strftime("%Y-%m-%d")
    used_usd = None
    try:
        usage = _fetch_json_get(opener, f"{root_url}/v1/dashboard/billing/usage?start_date={start_date}&end_date={end_date}", token)
        if isinstance(usage, dict):
            raw_cents = _parse_num(usage.get("total_usage"))
            if raw_cents is not None:
                used_usd = raw_cents / 100.0
    except Exception:
        used_usd = None
    if used_usd is not None and hard_limit > 0:
        avail = max(0.0, hard_limit - used_usd)
        used_pct = round(min(100.0, max(0.0, used_usd / hard_limit * 100.0)), 1)
        return {
            "windows": [_make_window(f"relay_{slug}_quota", "other", f"额度 ${_fmt_num(avail)}/${_fmt_num(hard_limit)}", used_pct)],
            "balance_num": avail,
            "unit": "$",
        }
    if hard_limit > 0:
        return {
            "windows": [_make_window(f"relay_{slug}_bal", "other", f"余额 ${_fmt_num(hard_limit)}", 0.0)],
            "balance_num": hard_limit,
            "unit": "$",
        }
    return None


def _fetch_relay_one(opener, r: dict) -> dict | None:
    root_url = r["root_url"]
    token = r["token"]
    slug = r["slug"]
    label = r["label"]
    carrier = str(r.get("carrier") or "dsh").strip().lower() or "dsh"
    tag = _normalize_relay_tag("", str(r.get("tag") or ""))
    proto = r.get("protocol") or _infer_relay_protocol(root_url)
    if proto == "budget":
        return None
    extra_hdrs = _sanitize_custom_headers(r.get("headers"))
    if proto == "newapi-user":
        uid = str(r.get("userId") or "").strip()
        uhdr = str(r.get("userIdHeader") or "New-Api-User").strip()
        if uid and uhdr:
            extra_hdrs[uhdr] = uid
        qpu_raw = _parse_num(r.get("quotaPerUnit"))
        qpu = qpu_raw if qpu_raw and qpu_raw > 0 else 500000.0
        unit = str(r.get("unit") if r.get("unit") is not None else "$")
        try:
            payload = _fetch_json_get(opener, root_url + "/api/user/self", token, extra_hdrs)
            parsed = _parse_newapi_user_balance(slug, label, payload, quota_per_unit=qpu, unit=unit) if payload is not None else None
            if parsed and parsed.get("windows"):
                return {
                    "slug": slug,
                    "label": label,
                    "carrier": carrier,
                    "tag": tag,
                    "windows": parsed["windows"],
                    "balance_num": parsed.get("balance_num"),
                    "unit": parsed.get("unit") or "",
                }
        except Exception:
            return None
        return None
    if proto == "custom":
        ep = str(r.get("endpoint") or "").strip()
        if not _is_safe_rel_path(ep):
            return None
        try:
            payload = _fetch_json_get(opener, root_url + ep, token, extra_hdrs)
            parsed = _parse_custom_balance(slug, label, payload, r) if payload is not None else None
            if parsed and parsed.get("windows"):
                return {
                    "slug": slug,
                    "label": label,
                    "carrier": carrier,
                    "tag": tag,
                    "windows": parsed["windows"],
                    "balance_num": parsed.get("balance_num"),
                    "unit": parsed.get("unit") or "",
                }
        except Exception:
            return None
        return None
    probes = {
        "openrouter": [
            ("/api/v1/credits", lambda p: _parse_credits_balance(slug, label, p, "$")),
            ("/api/v1/auth/key", lambda p: _parse_openrouter_key_balance(slug, label, p)),
        ],
        "deepseek": [("/user/balance", lambda p: _parse_deepseek_balance(slug, label, p))],
        "siliconflow": [("/v1/user/info", lambda p: _parse_siliconflow_balance(slug, label, p))],
        "moonshot": [("/v1/users/me/balance", lambda p: _parse_moonshot_balance(slug, label, p))],
        "kimi": [("/v1/users/me/balance", lambda p: _parse_moonshot_balance(slug, label, p))],
        "glm": [
            ("/api/monitor/usage/quota/limit", lambda p: _parse_glm_balance(slug, label, p)),
            ("/api/paas/v4/account/balance", lambda p: _parse_glm_balance(slug, label, p)),
            ("/v1/credits", lambda p: _parse_credits_balance(slug, label, p, "¥")),
        ],
        "zhipu": [
            ("/api/monitor/usage/quota/limit", lambda p: _parse_glm_balance(slug, label, p)),
            ("/api/paas/v4/account/balance", lambda p: _parse_glm_balance(slug, label, p)),
            ("/v1/credits", lambda p: _parse_credits_balance(slug, label, p, "¥")),
        ],
        "qwen": [
            ("/v1/credits", lambda p: _parse_qwen_balance(slug, label, p)),
            ("/api/v1/credits", lambda p: _parse_qwen_balance(slug, label, p)),
        ],
        "dashscope": [
            ("/v1/credits", lambda p: _parse_qwen_balance(slug, label, p)),
            ("/api/v1/credits", lambda p: _parse_qwen_balance(slug, label, p)),
        ],
        "minimax": [
            ("/v1/api/openplatform/coding_plan/remains", lambda p: _parse_minimax_balance(slug, label, p)),
            ("/v1/credits", lambda p: _parse_credits_balance(slug, label, p, "¥")),
        ],
        "openai_billing": [
            ("/dashboard/billing/credit_grants", lambda p: _parse_openai_billing_grants(slug, label, p)),
        ],
        "credits": [
            ("/v1/credits", lambda p: _parse_credits_balance(slug, label, p, "")),
            ("/api/v1/credits", lambda p: _parse_credits_balance(slug, label, p, "")),
        ],
        "oneapi": [("/api/usage/token/", lambda p: _parse_relay_entry(slug, label, p))],
        "newapi": [("/api/usage/token/", lambda p: _parse_relay_entry(slug, label, p))],
        "workbuddy": [("/api/usage/token/", lambda p: _parse_relay_entry(slug, label, p))],
        "auto": [
            ("/api/usage/token/", lambda p: _parse_relay_entry(slug, label, p)),
            ("/v1/credits", lambda p: _parse_credits_balance(slug, label, p, "")),
            ("/api/v1/credits", lambda p: _parse_credits_balance(slug, label, p, "")),
            ("/dashboard/billing/credit_grants", lambda p: _parse_openai_billing_grants(slug, label, p)),
        ],
    }
    for path, parser in probes.get(proto, probes["auto"]):
        try:
            payload = _fetch_json_get(opener, root_url + path, token, extra_hdrs)
            if payload is None:
                continue
            parsed = parser(payload)
            if parsed and parsed.get("windows"):
                return {
                    "slug": slug,
                    "label": label,
                    "carrier": carrier,
                    "tag": tag,
                    "windows": parsed["windows"],
                    "balance_num": parsed.get("balance_num"),
                    "unit": parsed.get("unit") or "",
                }
        except Exception:
            continue
    if proto in ("oneapi", "newapi", "auto"):
        compat = _fetch_openai_compat_billing(opener, root_url, token, slug, label)
        if compat and compat.get("windows"):
            return {
                "slug": slug,
                "label": label,
                "carrier": carrier,
                "tag": tag,
                "windows": compat["windows"],
                "balance_num": compat.get("balance_num"),
                "unit": compat.get("unit") or "",
            }
    return None


def _annotate_relay_burn(now: int, relays: list[dict]) -> None:
    """Persist relay balances in relay_balances.json and append real Beijing-day burn when spent > 0."""
    tracked = [r for r in relays if _parse_num(r.get("balance_num")) is not None]
    if not tracked:
        return
    path = ROOT / "relay_balances.json"
    store = _safe_read_json(path, {})
    if not isinstance(store, dict):
        store = {}
    bj_day = (now + 28800) // 86400
    changed = False
    for r in tracked:
        slug = r["slug"]
        cur = float(r["balance_num"])
        unit = str(r.get("unit") or "")
        raw_hist = store.get(slug)
        hist = [
            [int(t), float(b)]
            for t, b in (raw_hist if isinstance(raw_hist, list) else [])
            if isinstance(t, (int, float)) and _parse_num(b) is not None and now - 604800 <= t <= now
        ]
        if not hist or hist[-1][1] != cur or now - hist[-1][0] >= 300:
            if hist and hist[-1][0] // 60 == now // 60:
                hist.pop()
            hist.append([now, cur])
            store[slug] = hist[-2000:]
            changed = True
        today_pts = [b for t, b in hist if (t + 28800) // 86400 == bj_day]
        if len(today_pts) >= 2:
            spent = round(today_pts[0] - cur, 2)
            if spent > 0:
                for w in r.get("windows") or []:
                    lbl = str(w.get("label") or "")
                    if lbl.startswith("余额 ") and " · 今日-" not in lbl:
                        w["label"] = f"{lbl} · 今日-{unit}{_fmt_num(spent)}"
                        break
    if changed:
        try:
            _atomic_write_json(path, store, compact=True)
        except OSError:
            pass


def _fetch_dsh_relays() -> tuple[list[dict], str]:
    relays_cfg = _discover_dsh_relays()
    if not relays_cfg:
        _last_good_relays.clear()
        return [], "none"
    configured_slugs = {r["slug"] for r in relays_cfg}
    for old_slug in list(_last_good_relays.keys()):
        if old_slug not in configured_slugs:
            _last_good_relays.pop(old_slug, None)
    now_ts = time.time()
    results: list[dict] = []
    errors = 0

    def run_one(cfg):
        local_opener = urllib.request.build_opener(_NoRedirectHandler())
        return cfg["slug"], _fetch_relay_one(local_opener, cfg)

    workers = min(8, len(relays_cfg))
    with ThreadPoolExecutor(max_workers=workers) as pool:
        fetched = list(pool.map(run_one, relays_cfg))
    for slug, parsed in fetched:
        if parsed:
            _last_good_relays[slug] = (now_ts, parsed)
            results.append(parsed)
        else:
            errors += 1
            cached = _last_good_relays.get(slug)
            if cached and (now_ts - cached[0]) <= STALE_TTL_SEC:
                results.append(cached[1])
                _cycle_stale_fallback.append(f"relay:{slug}")
    status = "ok" if results and not errors else ("partial" if results else "unavailable")
    return results, status


def _make_window(wid: str, kind: str, label: str, used_pct, resets_at=None) -> dict:
    w = {
        "id": str(wid),
        "kind": str(kind),
        "label": str(label),
        "usedPercent": _norm_pct(used_pct),
    }
    if isinstance(resets_at, str) and resets_at.strip():
        w["resetsAt"] = resets_at.strip()
    return w


def _fetch_dsh_windows(dsh_query) -> tuple[list[dict] | None, str]:
    global _last_dsh_detail, _last_dsh_attempts
    _last_dsh_detail = ""
    _last_dsh_attempts = 1
    if dsh_query is None:
        _last_dsh_detail = "missing_quota_py"
        return None, "missing_quota_py"
    try:
        data = dsh_query()
    except Exception as exc:
        _last_dsh_detail = _clean_detail(f"{type(exc).__name__}: {exc}")
        return None, f"dsh_err:{type(exc).__name__}"
    if isinstance(data,dict) and "error" in data:
        attempts = data.get("attempts")
        detail = _clean_detail(data.get("error"))
        if attempts:
            detail = f"{detail} (attempts={attempts})"
        _last_dsh_detail = detail
        return None, "dsh_unavailable"
    if not isinstance(data, dict) or "usage" not in data:
        _last_dsh_detail = "missing_usage_payload"
        return None, "dsh_bad_payload"
    try:
        _last_dsh_attempts = max(1, int(data.get("attempts") or 1))
    except (TypeError, ValueError):
        _last_dsh_attempts = 1
    usage = data.get("usage") or {}
    label_map = {"rolling": "5 小时", "weekly": "每周", "monthly": "每月"}
    wins: list[dict] = []
    for key in ("rolling", "weekly", "monthly"):
        item = usage.get(key)
        if not isinstance(item, dict):
            continue
        kind = "session" if key == "rolling" else key
        if _norm_pct(item.get("used")) is None:
            _last_dsh_detail = f"invalid_{key}_window"
            return None, "invalid_dsh_window"
        wins.append(_make_window(f"go_{key}", kind, label_map[key], item.get("used"), item.get("reset")))
    if not wins:
        _last_dsh_detail = "dsh_empty"
    return (wins if wins else None), ("ok" if wins else "dsh_empty")


def _fetch_t3_limits() -> tuple[list[dict], list[str], str]:
    env = os.environ.copy()
    env.setdefault("T3CODE_HOME", str(Path.home() / ".t3"))
    exe, bin_mjs, _asar, _mode = _resolve_t3_install()
    cmd: list[str]
    if exe and bin_mjs:
        env["ELECTRON_RUN_AS_NODE"] = "1"
        env["T3CODE_DESKTOP_CLI_LAUNCHER"] = "1"
        cmd = [str(exe), str(bin_mjs), "usage", "limits"]
    elif T3_CMD.is_file():
        cmd = [str(T3_CMD), "usage", "limits"]
    else:
        return [], [], "missing_t3_cli"

    proc = None
    for attempt in range(2):
        try:
            proc = subprocess.run(
                cmd,
                env=env,
                capture_output=True,
                text=True,
                encoding="utf-8",
                errors="replace",
                timeout=18,
                creationflags=CREATE_NO_WINDOW,
            )
            break
        except subprocess.TimeoutExpired:
            if attempt == 0:
                continue
            return [], [], "t3_err:TimeoutExpired"
        except Exception as exc:
            return [], [], f"t3_err:{type(exc).__name__}"

    if proc is None or proc.returncode != 0 or not proc.stdout.strip():
        rc = proc.returncode if proc is not None else -1
        return [], [], f"t3_rc:{rc}"

    try:
        doc = json.loads(proc.stdout)
    except Exception:
        return [], [], "t3_bad_json"

    global _native_samples
    _native_samples = {}
    agy_wins: list[dict] = []
    codex_wins: list[dict] = []
    for acc in doc.get("accounts") or []:
        if not isinstance(acc, dict):
            continue
        drv = acc.get("driver")
        limits = acc.get("limits") or {}
        windows = limits.get("windows") or []
        if limits.get("unavailable") or any(not isinstance(w, dict) or _norm_pct(w.get("usedPercent")) is None for w in windows):
            continue
        if windows and isinstance(drv, str) and "@" not in drv:
            _native_samples.setdefault(drv, (limits.get("checkedAt"), windows))
        if drv == "antigravity" and not agy_wins:
            has_3p = any(isinstance(w, dict) and str(w.get("id") or "").startswith("3p-") for w in windows)
            for w in windows:
                if not isinstance(w, dict):
                    continue
                wid = str(w.get("id") or "")
                pct = _norm_pct(w.get("usedPercent"))
                if wid == "gemini-5h":
                    agy_wins.append(_make_window("agy_5h", "session", "Gemini 5h" if has_3p else "5 小时", pct, w.get("resetsAt")))
                elif wid == "gemini-weekly":
                    agy_wins.append(_make_window("agy_weekly", "weekly", "Gemini 周" if has_3p else "每周", pct, w.get("resetsAt")))
                elif wid == "3p-5h":
                    agy_wins.append(_make_window("agy_3p_5h", "session", "Claude/G 5h", pct, w.get("resetsAt")))
                elif wid == "3p-weekly":
                    agy_wins.append(_make_window("agy_3p_weekly", "weekly", "Claude/G 周", pct, w.get("resetsAt")))
        elif drv == "codex" and not codex_wins:
            for w in windows:
                if not isinstance(w, dict):
                    continue
                wid = str(w.get("id") or "primary")
                kind = str(w.get("kind") or "other")
                lbl = "每周" if kind == "weekly" else ("5 小时" if kind == "session" and w.get("windowDurationMins") == 300 else str(w.get("label") or kind))
                codex_wins.append(_make_window(f"codex_{wid}", kind, lbl, w.get("usedPercent"), w.get("resetsAt")))

    return agy_wins, codex_wins, "ok"


_copilot_token_cache: tuple[float, str] | None = None
_copilot_neg_until = 0.0
_copilot_last_plan = ""


def _resolve_copilot_token() -> str:
    global _copilot_token_cache
    env_tok = _resolve_env_value("GITHUB_COPILOT_TOKEN")
    if env_tok:
        return env_tok
    now = time.time()
    if _copilot_token_cache and (now - _copilot_token_cache[0]) < 1800:
        return _copilot_token_cache[1]
    try:
        proc = subprocess.run(
            ["gh", "auth", "token"],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=3,
            creationflags=CREATE_NO_WINDOW,
        )
        tok = proc.stdout.strip() if proc.returncode == 0 else ""
    except Exception:
        tok = ""
    _copilot_token_cache = (now, tok)
    return tok


def _fetch_copilot_windows() -> tuple[list[dict] | None, str, str]:
    """Optional read-only GitHub Copilot quota probe via gh auth token; silent when unavailable."""
    global _copilot_neg_until, _copilot_last_plan
    if not _load_collector_config().get("copilotProbe", True):
        return None, "", "disabled"
    now = time.time()
    if now < _copilot_neg_until:
        return None, "", "none"
    token = _resolve_copilot_token()
    if not token:
        _copilot_neg_until = now + 3600
        return None, "", "none"
    opener = urllib.request.build_opener(_NoRedirectHandler())
    req = urllib.request.Request(
        "https://api.github.com/copilot_internal/user",
        headers={
            "Authorization": f"token {token}",
            "Accept": "application/json",
            "User-Agent": "t3code-quota-panel/1.2.0",
        },
    )
    try:
        with opener.open(req, timeout=3.5) as resp:
            if resp.status != 200:
                _copilot_neg_until = now + 3600
                return None, "", "none"
            payload = json.loads(resp.read().decode("utf-8", "replace"))
    except urllib.error.HTTPError as exc:
        if exc.code in (401, 403, 404):
            _copilot_neg_until = now + 3600
        return None, "", "none"
    except Exception:
        return None, "", "none"
    wins, plan = _parse_copilot_user(payload)
    if not wins:
        _copilot_neg_until = now + 3600
        return None, "", "none"
    _copilot_last_plan = plan
    return wins, plan, "ok"


def _build_payload(
    dsh_wins: list[dict] | None,
    agy_wins: list[dict],
    codex_wins: list[dict],
    relays: list[dict] | None = None,
    copilot: tuple[list[dict], str] | None = None,
) -> dict:
    accounts: list[dict] = []

    def clone_windows(wins: list[dict], prefix: str) -> list[dict]:
        return [
            {**w, "id": f"{prefix}_{w['id']}"}
            for w in wins
        ]

    # Inside Antigravity thread: native Antigravity already shown -> mirror Codex + DSH Go
    if codex_wins:
        accounts.append({
            "id": "ag-codex",
            "label": "Codex",
            "providerInstanceId": "antigravity",
            "windows": clone_windows(codex_wins, "ag"),
        })
    if dsh_wins:
        accounts.append({
            "id": "ag-dsh-go",
            "label": "DSH · Go",
            "providerInstanceId": "antigravity",
            "windows": clone_windows(dsh_wins, "ag"),
        })

    # Inside Codex thread: native Codex already shown -> mirror Antigravity + DSH Go
    if agy_wins:
        accounts.append({
            "id": "cx-agy",
            "label": "Antigravity",
            "providerInstanceId": "codex",
            "windows": clone_windows(agy_wins, "cx"),
        })
    if dsh_wins:
        accounts.append({
            "id": "cx-dsh-go",
            "label": "DSH · Go",
            "providerInstanceId": "codex",
            "windows": clone_windows(dsh_wins, "cx"),
        })

    # Inside DSH thread: no native quota -> show DSH Go + Antigravity + Codex
    if dsh_wins:
        accounts.append({
            "id": "dsh-go",
            "label": "DSH · Go",
            "providerInstanceId": "dsh-acp",
            "windows": clone_windows(dsh_wins, "dsh"),
        })
    if agy_wins:
        accounts.append({
            "id": "dsh-agy",
            "label": "Antigravity",
            "providerInstanceId": "dsh-acp",
            "windows": clone_windows(agy_wins, "dsh"),
        })
    if codex_wins:
        accounts.append({
            "id": "dsh-codex",
            "label": "Codex",
            "providerInstanceId": "dsh-acp",
            "windows": clone_windows(codex_wins, "dsh"),
        })

    if copilot and copilot[0]:
        cp_wins, cp_plan = copilot
        cp_entry = {
            "id": "copilot-premium",
            "label": "GitHub Copilot",
            "providerInstanceId": "githubCopilot",
            "windows": cp_wins,
        }
        if cp_plan:
            cp_entry["plan"] = cp_plan
        accounts.append(cp_entry)

    for relay in (relays or []):
        slug = str(relay.get("slug") or "").strip()
        label = str(relay.get("label") or slug).strip()
        wins = relay.get("windows") or []
        carrier = str(relay.get("carrier") or "dsh").strip().lower() or "dsh"
        tag = _normalize_relay_tag("", str(relay.get("tag") or ""))
        carrier_name = _CARRIER_LABELS.get(carrier, carrier.title())
        if slug and wins:
            if carrier == "balances":
                accounts.append({
                    "id": f"bal-relay-{slug}",
                    "label": f"余额 · {label}",
                    "plan": tag,
                    "providerInstanceId": "balances",
                    "windows": wins,
                })
            elif carrier == "standalone":
                accounts.append({
                    "id": f"relay-standalone-{slug}",
                    "label": label,
                    "plan": tag,
                    "providerInstanceId": f"relay-{slug}",
                    "windows": wins,
                })
            else:
                accounts.append({
                    "id": f"dsh-relay-{slug}" if carrier == "dsh" else f"relay-{carrier}-{slug}",
                    "label": f"{carrier_name} · {label}",
                    "plan": tag,
                    "providerInstanceId": "dsh-acp" if carrier == "dsh" else carrier,
                    "windows": wins,
                })

    return {"version": 1, "accounts": accounts}


_native_samples = {}
_last_signature = None
_idle = 0
_compat = {}
_last_stat = None
_delay = REFRESH_OK_SEC
_refresh_lock = threading.Lock()
_manual_refresh_lock = threading.Lock()
_last_manual_refresh = 0.0
MANUAL_REFRESH_COOLDOWN_SEC = 10.0
_last_good_dsh: tuple[float, list[dict]] | None = None
_last_good_agy: tuple[float, list[dict]] | None = None
_last_good_codex: tuple[float, list[dict]] | None = None
_last_good_relays: dict[str, tuple[float, dict]] = {}
_cycle_stale_fallback: list[str] = []


def _reset_runtime_state() -> None:
    global _last_signature, _idle, _delay, _last_good_dsh, _last_good_agy, _last_good_codex, _cached_body, _cached_sources, _last_stat, _compat
    global _copilot_token_cache, _copilot_neg_until, _copilot_last_plan
    _last_signature = None
    _idle = 0
    _delay = REFRESH_OK_SEC
    _last_good_dsh = None
    _last_good_agy = None
    _last_good_codex = None
    _copilot_token_cache = None
    _copilot_neg_until = 0.0
    _copilot_last_plan = ""
    _last_good_relays.clear()
    _cycle_stale_fallback.clear()
    _last_stat = None
    _compat = {}
    with _cache_lock:
        _cached_body = None
        _cached_sources = []


def compatibility():
    global _last_stat, _compat
    _exe, _bin, asar_path, mode = _resolve_t3_install()
    if mode == "t3x" and asar_path and asar_path.is_file():
        stat = ("t3x", asar_path.stat().st_mtime_ns, asar_path.stat().st_size)
        if stat != _last_stat:
            actual = hashlib.sha256(asar_path.read_bytes()).hexdigest()
            _compat = {"version": actual[:12], "compatibility": "t3x"}
            _last_stat = stat
        return _compat
    path = T3_HOME / "resources/server.asar"
    manifest = ROOT / "version.json"
    if not path.is_file() or not manifest.is_file():
        return {"compatibility": "missing_manifest" if path.is_file() else "missing_t3"}
    stat = ("stock", path.stat().st_mtime_ns, path.stat().st_size, manifest.stat().st_mtime_ns)
    if stat != _last_stat:
        actual = hashlib.sha256(path.read_bytes()).hexdigest()
        known = _safe_read_json(manifest, {})
        _compat = {
            "version": actual[:12],
            "compatibility": "installed" if actual == known.get("installed") else
            "original" if actual == known.get("stock") else "upgrade_needs_check",
        }
        _last_stat = stat
    return _compat


def history(now, dsh, copilot=None):
    # Only provider ids, window ids, percentages and sample/reset times. No account data.
    samples = {}
    for driver, (stamp, windows) in _native_samples.items():
        try:
            checked = int(datetime.fromisoformat(stamp.replace("Z", "+00:00")).timestamp())
        except (AttributeError, TypeError, ValueError):
            continue
        if not 0 <= now - checked <= 3600:
            continue
        samples[driver] = [checked, [[w.get("id") or w.get("kind"), w["usedPercent"], w.get("resetsAt")] for w in windows]]
    if dsh:
        samples["dsh-go"] = [now, [[w["id"], w["usedPercent"], w.get("resetsAt")] for w in dsh]]
    if copilot:
        samples["githubCopilot"] = [now, [[w["id"], w["usedPercent"], w.get("resetsAt")] for w in copilot]]
    path = ROOT / "samples.json"
    raw_data = _safe_read_json(path, [])
    data = raw_data if isinstance(raw_data, list) else []
    data = [r for r in data if isinstance(r, list) and len(r) == 2 and now - 604800 <= r[0] <= now]
    if data and data[-1][0] // 300 == now // 300 and data[-1][1] == samples:
        return
    if data and data[-1][0] // 60 == now // 60:
        data.pop()
    data.append([now, samples])
    _atomic_write_json(path, data[-10081:], compact=True)


def _write_status(result, sources, detail="", stale_fallback=None):
    now = int(time.time())
    try:
        info = compatibility()
    except Exception:
        info = {"compatibility": "check_failed"}
    report = {"at": now, "result": result, "sources": sources, "nextAt": now + _delay, **info}
    if detail:
        report["detail"] = detail
    if stale_fallback:
        report["staleFallback"] = list(stale_fallback)
    if result == "ok" and _last_dsh_attempts > 1:
        report["dshAttempts"] = _last_dsh_attempts
    _atomic_write_json(ROOT / "status.json", report)
    if result != "ok":
        path = ROOT / "failures.log"
        existing = path.read_text(encoding="utf-8", errors="replace").splitlines() if path.exists() else []
        if len(existing) >= 200:
            existing = existing[-99:]
        existing.append(json.dumps(report, ensure_ascii=False))
        if len(existing) > 100:
            existing = existing[-100:]
        tmp = path.with_name(f".{path.name}.{os.getpid()}.{threading.get_ident()}.tmp")
        try:
            tmp.write_text("\n".join(existing) + "\n", encoding="utf-8")
            tmp.replace(path)
        finally:
            try:
                if tmp.exists():
                    tmp.unlink()
            except OSError:
                pass


def _refresh_once(dsh_query):
    with _refresh_lock:
        global _cached_body, _cached_sources, _last_signature, _idle, _delay, _native_samples
        global _last_good_dsh, _last_good_agy, _last_good_codex
        _native_samples = {}
        _cycle_stale_fallback.clear()
        mono_now = time.time()

        dsh, dres = _fetch_dsh_windows(dsh_query)
        if dsh:
            _last_good_dsh = (mono_now, dsh)
        elif (dres == "dsh_unavailable" or dres.startswith("dsh_err:")) and _last_good_dsh and (mono_now - _last_good_dsh[0]) <= STALE_TTL_SEC:
            dsh = _last_good_dsh[1]
            _cycle_stale_fallback.append("dsh-go")

        ag, cx, tres = _fetch_t3_limits()
        if ag:
            _last_good_agy = (mono_now, ag)
        if cx:
            _last_good_codex = (mono_now, cx)
        t3_transient = tres.startswith("t3_err:") or tres.startswith("t3_rc:")
        if not ag and _last_good_agy and (mono_now - _last_good_agy[0]) <= STALE_TTL_SEC and (t3_transient or bool(cx)):
            ag = _last_good_agy[1]
            _cycle_stale_fallback.append("antigravity")
        if not cx and _last_good_codex and (mono_now - _last_good_codex[0]) <= STALE_TTL_SEC and (t3_transient or bool(ag)):
            cx = _last_good_codex[1]
            _cycle_stale_fallback.append("codex")

        relays, rres = _fetch_dsh_relays()
        cp_wins, cp_plan, _cpres = _fetch_copilot_windows()
        sources = [k for k, w in (("dsh-go", dsh), ("antigravity", ag), ("codex", cx), ("githubCopilot", cp_wins)) if w]
        sources.extend(f"relay:{r['slug']}" for r in relays)
        now_ts = int(time.time())
        try:
            _annotate_relay_burn(now_ts, relays)
        except Exception:
            pass
        body = json.dumps(_build_payload(dsh, ag, cx, relays, (cp_wins, cp_plan) if cp_wins else None), ensure_ascii=False, allow_nan=False).encode("utf-8") if sources else None
        with _cache_lock:
            _cached_body = body
            _cached_sources = sources
        _idle = min(5, _idle + 1) if body == _last_signature else 0
        _last_signature = body
        _delay = (60 if _idle < 2 else 120 if _idle < 5 else 300) if sources else 60
        if tres == "ok" and not (ag and cx):
            tres = "partial_native"
        result = "ok" if dres == tres == "ok" else f"{dres}|{tres}"
        if rres not in ("ok", "none"):
            result += f"|relay_{rres}"
        if dres != "ok" or not sources:
            _delay = 30
        try:
            history(int(time.time()), dsh, cp_wins)
        except Exception as exc:
            result += "|history_" + type(exc).__name__
        _write_status(result, sources, _last_dsh_detail if dres != "ok" else "", _cycle_stale_fallback)


def _maybe_manual_refresh() -> bool:
    global _last_manual_refresh
    with _manual_refresh_lock:
        now_mono = time.monotonic()
        if _last_manual_refresh > 0.0 and (now_mono - _last_manual_refresh) < MANUAL_REFRESH_COOLDOWN_SEC:
            return False
        _last_manual_refresh = now_mono
    try:
        _refresh_once(_load_dsh_query())
    except Exception as exc:
        try: _write_status("manual_"+type(exc).__name__, _cached_sources)
        except OSError: pass
        return False
    return True

def _refresh_loop():
    global _cached_body,_delay
    while True:
        try:
            _refresh_once(_load_dsh_query())
        except Exception as exc:
            with _cache_lock: _cached_body=None
            _delay=30
            try: _write_status("refresh_"+type(exc).__name__,[])
            except OSError: pass
        time.sleep(_delay)


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        parsed = urllib.parse.urlsplit(self.path)
        if (
            self.headers.get("Host") != f"127.0.0.1:{PORT}"
            or parsed.path != ROUTE
            or "Origin" in self.headers
            or "Sec-Fetch-Site" in self.headers
        ):
            self.send_error(404)
            return
        if urllib.parse.parse_qs(parsed.query).get("fresh") == ["1"]:
            _maybe_manual_refresh()
        with _cache_lock:
            body = _cached_body
        if body is None:
            payload = b'{}'
            self.send_response(503)
        else:
            payload = body
            self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)


class LocalServer(ThreadingHTTPServer):
    allow_reuse_address = False
    daemon_threads = True

    def server_bind(self):
        if hasattr(socket, "SO_EXCLUSIVEADDRUSE"):
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()

    def get_request(self):
        conn, addr = super().get_request()
        conn.settimeout(4)
        return conn, addr


def _repair_corrupt_files_on_start() -> list[str]:
    """Quarantine corrupt JSON state files on startup so sampling never stalls."""
    repaired: list[str] = []
    for fname, expected_type, default_val in (
        ("samples.json", list, []),
        ("relay_balances.json", dict, {}),
        ("config.json", dict, {"copilotProbe": True}),
    ):
        fpath = ROOT / fname
        if not fpath.is_file():
            continue
        ok = False
        try:
            raw = fpath.read_text(encoding="utf-8-sig")
            parsed = json.loads(raw)
            ok = isinstance(parsed, expected_type)
        except (OSError, ValueError):
            ok = False
        if not ok:
            backup = fpath.with_name(fname + ".corrupt")
            try:
                fpath.replace(backup)
            except OSError:
                pass
            _atomic_write_json(fpath, default_val, compact=(fname == "samples.json"))
            repaired.append(fname)
    return repaired


if __name__ == "__main__":
    _ensure_private_perms(ROOT / "route")
    _ensure_private_perms(ROOT / "relays.json")
    _ensure_private_perms(ROOT / "secrets.json")
    _ensure_private_perms(ROOT / "config.json")
    _repair_corrupt_files_on_start()
    ROUTE = "/quota/" + (ROOT / "route").read_text(encoding="ascii").strip()
    with LocalServer(("127.0.0.1", PORT), Handler) as server:
        threading.Thread(target=_refresh_loop, daemon=True).start()
        server.serve_forever()
