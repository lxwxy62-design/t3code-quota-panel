"""Upstream quota fetchers, protocol dispatcher, per-relay circuit breaker, and payload builder."""
from __future__ import annotations

import json
import os
import subprocess
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from pathlib import Path

from .naming import _discover_dsh_relays, _normalize_relay_tag
from .protocols import (
    PROTOCOL_SPECS,
    _infer_relay_protocol,
    _parse_copilot_user,
    _parse_credits_balance,
    _parse_custom_balance,
    _parse_deepseek_balance,
    _parse_glm_balance,
    _parse_minimax_balance,
    _parse_moonshot_balance,
    _parse_newapi_user_balance,
    _parse_num,
    _parse_openai_billing_grants,
    _parse_openrouter_key_balance,
    _parse_qwen_balance,
    _parse_relay_entry,
    _parse_siliconflow_balance,
)
from .storage import (
    CREATE_NO_WINDOW,
    ROOT,
    STALE_TTL_SEC,
    T3_CMD,
    _CARRIER_LABELS,
    _NoRedirectHandler,
    _atomic_write_json,
    _clean_detail,
    _fmt_num,
    _is_safe_rel_path,
    _load_collector_config,
    _make_window,
    _norm_pct,
    _resolve_env_value,
    _resolve_t3_install,
    _safe_read_json,
    _sanitize_custom_headers,
)

_RELAY_BACKOFF_AUTH_SEC = 600
_RELAY_BACKOFF_RATE_SEC = 300
_RELAY_BACKOFF_STEPS = (60, 180, 300, 600)


def _pick_higher_status(prev: int, nxt: int) -> int:
    prio = PROTOCOL_SPECS.get("statusPriority") or {"401": 4, "403": 3, "429": 2, "404": 1}
    ps = prio.get(str(prev), 0.5 if prev > 0 else 0)
    ns = prio.get(str(nxt), 0.5 if nxt > 0 else 0)
    return nxt if ns >= ps else prev


def _error_code_for_status(status: int) -> str:
    if status == 401:
        return "invalid_key"
    if status == 403:
        return "forbidden"
    if status == 429:
        return "rate_limited"
    if status == 404:
        return "not_found"
    if status > 0:
        return f"http_{status}"
    return "unreachable"


def _backoff_for_failure(status: int, streak: int) -> int:
    if status in (401, 403):
        return _RELAY_BACKOFF_AUTH_SEC
    if status == 429:
        return _RELAY_BACKOFF_RATE_SEC
    idx = min(max(0, streak - 1), len(_RELAY_BACKOFF_STEPS) - 1)
    return _RELAY_BACKOFF_STEPS[idx]


def _fetch_json_get_status(opener, url: str, token: str, extra_headers: dict[str, str] | None = None) -> tuple[object | None, int]:
    headers = {"Authorization": "Bearer " + token, "Accept": "application/json"}
    if extra_headers:
        for k, v in _sanitize_custom_headers(extra_headers).items():
            headers[k] = v
    req = urllib.request.Request(url, headers=headers)
    try:
        with opener.open(req, timeout=3.5) as resp:
            if resp.status != 200:
                return None, int(resp.status or 0)
            return json.loads(resp.read().decode("utf-8", "replace")), 200
    except urllib.error.HTTPError as exc:
        return None, int(exc.code or 0)
    except Exception:
        return None, 0


def _fetch_json_get(opener, url: str, token: str, extra_headers: dict[str, str] | None = None):
    data, status = _fetch_json_get_status(opener, url, token, extra_headers)
    return data if status == 200 else None


def _dispatch_parser(kind: str, slug: str, label: str, payload, cfg: dict | None = None) -> dict | None:
    if kind == "newapi-user":
        c = cfg or {}
        qpu_raw = _parse_num(c.get("quotaPerUnit"))
        qpu = qpu_raw if qpu_raw and qpu_raw > 0 else 500000.0
        unit = str(c.get("unit") if c.get("unit") is not None else "$")
        return _parse_newapi_user_balance(slug, label, payload, quota_per_unit=qpu, unit=unit)
    if kind == "custom":
        return _parse_custom_balance(slug, label, payload, cfg or {})
    if kind == "openrouter":
        return _parse_credits_balance(slug, label, payload, "$")
    if kind == "openrouter_key":
        return _parse_openrouter_key_balance(slug, label, payload)
    if kind == "deepseek":
        return _parse_deepseek_balance(slug, label, payload)
    if kind == "siliconflow":
        return _parse_siliconflow_balance(slug, label, payload)
    if kind in ("kimi", "moonshot"):
        return _parse_moonshot_balance(slug, label, payload)
    if kind in ("glm", "zhipu"):
        return _parse_glm_balance(slug, label, payload)
    if kind in ("qwen", "dashscope"):
        return _parse_qwen_balance(slug, label, payload)
    if kind == "minimax":
        return _parse_minimax_balance(slug, label, payload)
    if kind == "openai_billing":
        return _parse_openai_billing_grants(slug, label, payload)
    if kind == "credits":
        return _parse_credits_balance(slug, label, payload, "")
    return _parse_relay_entry(slug, label, payload)


def _fetch_openai_compat_billing(opener, root_url: str, token: str, slug: str, label: str) -> dict | None:
    """Fallback for One-API/New-API hosts that expose /v1/dashboard/billing/{subscription,usage}."""
    sub = _fetch_json_get(opener, root_url + "/v1/dashboard/billing/subscription", token)
    if not isinstance(sub, dict):
        return None
    hard_limit = _parse_num(sub.get("hard_limit_usd"))
    if hard_limit is None:
        return None
    now_dt = datetime.now().astimezone()
    start_date = now_dt.replace(day=1).strftime("%Y-%m-%d")
    end_date = now_dt.strftime("%Y-%m-%d")
    used_usd = None
    usage = _fetch_json_get(opener, f"{root_url}/v1/dashboard/billing/usage?start_date={start_date}&end_date={end_date}", token)
    if isinstance(usage, dict):
        raw_cents = _parse_num(usage.get("total_usage"))
        if raw_cents is not None:
            used_usd = raw_cents / 100.0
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


def _wrap_relay_result(slug: str, label: str, carrier: str, tag: str, parsed: dict) -> dict:
    return {
        "slug": slug,
        "label": label,
        "carrier": carrier,
        "tag": tag,
        "windows": parsed["windows"],
        "balance_num": parsed.get("balance_num"),
        "unit": parsed.get("unit") or "",
    }


def _fetch_relay_one_ex(opener, r: dict) -> tuple[dict | None, int]:
    root_url = r["root_url"]
    token = r["token"]
    slug = r["slug"]
    label = r["label"]
    carrier = str(r.get("carrier") or "dsh").strip().lower() or "dsh"
    tag = _normalize_relay_tag("", str(r.get("tag") or ""))
    proto = r.get("protocol") or _infer_relay_protocol(root_url)
    if proto == "budget":
        return None, 0
    extra_hdrs = _sanitize_custom_headers(r.get("headers"))
    if proto == "newapi-user":
        uid = str(r.get("userId") or "").strip()
        uhdr = str(r.get("userIdHeader") or "New-Api-User").strip()
        if uid and uhdr:
            extra_hdrs[uhdr] = uid
        payload, st = _fetch_json_get_status(opener, root_url + "/api/user/self", token, extra_hdrs)
        if payload is not None:
            parsed = _dispatch_parser("newapi-user", slug, label, payload, r)
            if parsed and parsed.get("windows"):
                return _wrap_relay_result(slug, label, carrier, tag, parsed), 200
        return None, st
    if proto == "custom":
        ep = str(r.get("endpoint") or "").strip()
        if not _is_safe_rel_path(ep):
            return None, 0
        payload, st = _fetch_json_get_status(opener, root_url + ep, token, extra_hdrs)
        if payload is not None:
            parsed = _dispatch_parser("custom", slug, label, payload, r)
            if parsed and parsed.get("windows"):
                return _wrap_relay_result(slug, label, carrier, tag, parsed), 200
        return None, st

    aliases = PROTOCOL_SPECS.get("aliases") or {}
    canon = aliases.get(proto, proto)
    ep_map = PROTOCOL_SPECS.get("endpoints") or {}
    steps = ep_map.get(canon) or ep_map.get("auto") or ()
    last_status = 0
    for ep, kind in steps:
        payload, st = _fetch_json_get_status(opener, root_url + ep, token, extra_hdrs)
        if st != 200:
            last_status = _pick_higher_status(last_status, st)
            continue
        if payload is None:
            continue
        parsed = _dispatch_parser(kind, slug, label, payload, r)
        if parsed and parsed.get("windows"):
            return _wrap_relay_result(slug, label, carrier, tag, parsed), 200
    if canon in ("oneapi", "newapi", "auto"):
        compat = _fetch_openai_compat_billing(opener, root_url, token, slug, label)
        if compat and compat.get("windows"):
            return _wrap_relay_result(slug, label, carrier, tag, compat), 200
    return None, last_status


def _fetch_relay_one(opener, r: dict) -> dict | None:
    res, _st = _fetch_relay_one_ex(opener, r)
    return res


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


def _fetch_dsh_relays(force: bool = False) -> tuple[list[dict], str]:
    relays_cfg = _discover_dsh_relays()
    if not relays_cfg:
        _last_good_relays.clear()
        _relay_health.clear()
        return [], "none"
    configured_slugs = {r["slug"] for r in relays_cfg}
    for old_slug in list(_last_good_relays.keys()):
        if old_slug not in configured_slugs:
            _last_good_relays.pop(old_slug, None)
    for old_slug in list(_relay_health.keys()):
        if old_slug not in configured_slugs:
            _relay_health.pop(old_slug, None)
    now_ts = time.time()
    to_fetch: list[dict] = []
    results: list[dict] = []
    errors = 0

    for cfg in relays_cfg:
        slug = cfg["slug"]
        h_state = _relay_health.get(slug)
        if not force and h_state and now_ts < h_state.get("next_try_at", 0.0):
            errors += 1
            cached = _last_good_relays.get(slug)
            if cached and (now_ts - cached[0]) <= STALE_TTL_SEC:
                results.append(cached[1])
                _cycle_stale_fallback.append(f"relay:{slug}")
            continue
        to_fetch.append(cfg)

    def run_one(cfg):
        local_opener = urllib.request.build_opener(_NoRedirectHandler())
        out = _fetch_relay_one(local_opener, cfg)
        return cfg["slug"], out, 0

    if to_fetch:
        workers = min(8, len(to_fetch))
        with ThreadPoolExecutor(max_workers=workers) as pool:
            # Prefer _fetch_relay_one_ex when _fetch_relay_one is not mocked by unit tests.
            def run_adaptive(cfg):
                local_opener = urllib.request.build_opener(_NoRedirectHandler())
                if _fetch_relay_one is _DEFAULT_FETCH_RELAY_ONE:
                    res, st = _fetch_relay_one_ex(local_opener, cfg)
                    return cfg["slug"], res, st
                return cfg["slug"], _fetch_relay_one(local_opener, cfg), 0
            fetched = list(pool.map(run_adaptive, to_fetch))
        for slug, parsed, status in fetched:
            if parsed:
                _last_good_relays[slug] = (now_ts, parsed)
                _relay_health.pop(slug, None)
                results.append(parsed)
            else:
                errors += 1
                prev = _relay_health.get(slug) or {}
                streak = int(prev.get("streak") or 0) + 1
                backoff = _backoff_for_failure(status, streak)
                _relay_health[slug] = {
                    "streak": streak,
                    "status": status,
                    "code": _error_code_for_status(status),
                    "next_try_at": now_ts + backoff,
                }
                cached = _last_good_relays.get(slug)
                if cached and (now_ts - cached[0]) <= STALE_TTL_SEC:
                    results.append(cached[1])
                    _cycle_stale_fallback.append(f"relay:{slug}")
    status = "ok" if results and not errors else ("partial" if results else "unavailable")
    return results, status


_DEFAULT_FETCH_RELAY_ONE = _fetch_relay_one


def _relay_errors_snapshot(now_ts: float | None = None) -> dict[str, dict]:
    now = time.time() if now_ts is None else now_ts
    out: dict[str, dict] = {}
    for slug, info in _relay_health.items():
        retry_after = max(0, int(round(info.get("next_try_at", 0.0) - now)))
        out[slug] = {
            "status": int(info.get("status") or 0),
            "code": str(info.get("code") or "unreachable"),
            "retryAfterSec": retry_after,
        }
    return out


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
    if isinstance(data, dict) and "error" in data:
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
            "User-Agent": "t3code-quota-panel/1.4.0",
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
        return [{**w, "id": f"{prefix}_{w['id']}"} for w in wins]

    if codex_wins:
        accounts.append({"id": "ag-codex", "label": "Codex", "providerInstanceId": "antigravity", "windows": clone_windows(codex_wins, "ag")})
    if dsh_wins:
        accounts.append({"id": "ag-dsh-go", "label": "DSH · Go", "providerInstanceId": "antigravity", "windows": clone_windows(dsh_wins, "ag")})

    if agy_wins:
        accounts.append({"id": "cx-agy", "label": "Antigravity", "providerInstanceId": "codex", "windows": clone_windows(agy_wins, "cx")})
    if dsh_wins:
        accounts.append({"id": "cx-dsh-go", "label": "DSH · Go", "providerInstanceId": "codex", "windows": clone_windows(dsh_wins, "cx")})

    if dsh_wins:
        accounts.append({"id": "dsh-go", "label": "DSH · Go", "providerInstanceId": "dsh-acp", "windows": clone_windows(dsh_wins, "dsh")})
    if agy_wins:
        accounts.append({"id": "dsh-agy", "label": "Antigravity", "providerInstanceId": "dsh-acp", "windows": clone_windows(agy_wins, "dsh")})
    if codex_wins:
        accounts.append({"id": "dsh-codex", "label": "Codex", "providerInstanceId": "dsh-acp", "windows": clone_windows(codex_wins, "dsh")})

    if copilot and copilot[0]:
        cp_wins, cp_plan = copilot
        cp_entry = {"id": "copilot-premium", "label": "GitHub Copilot", "providerInstanceId": "githubCopilot", "windows": cp_wins}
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
                accounts.append({"id": f"bal-relay-{slug}", "label": f"余额 · {label}", "plan": tag, "providerInstanceId": "balances", "windows": wins})
            elif carrier == "standalone":
                accounts.append({"id": f"relay-standalone-{slug}", "label": label, "plan": tag, "providerInstanceId": f"relay-{slug}", "windows": wins})
            else:
                accounts.append({
                    "id": f"dsh-relay-{slug}" if carrier == "dsh" else f"relay-{carrier}-{slug}",
                    "label": f"{carrier_name} · {label}",
                    "plan": tag,
                    "providerInstanceId": "dsh-acp" if carrier == "dsh" else carrier,
                    "windows": wins,
                })

    return {"version": 1, "accounts": accounts}
