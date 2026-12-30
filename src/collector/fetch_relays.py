"""Relay quota fetchers, protocol dispatcher, per-relay circuit breaker, and latency metrics."""
from __future__ import annotations

import json
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone

from .naming import _discover_dsh_relays, _normalize_relay_tag
from .protocols import (
    PROTOCOL_SPECS,
    _infer_relay_protocol,
    _parse_anthropic_org_costs,
    _parse_credits_balance,
    _parse_custom_balance,
    _parse_deepseek_balance,
    _parse_glm_balance,
    _parse_litellm_key_info,
    _parse_minimax_balance,
    _parse_moonshot_balance,
    _parse_newapi_user_balance,
    _parse_num,
    _parse_openai_billing_grants,
    _parse_openai_org_costs,
    _parse_openrouter_key_balance,
    _parse_qwen_balance,
    _parse_relay_entry,
    _parse_siliconflow_balance,
)
from .storage import (
    ROOT,
    STALE_TTL_SEC,
    _NoRedirectHandler,
    _atomic_write_json,
    _fmt_num,
    _is_safe_rel_path,
    _local_day_key,
    _make_window,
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


def _fetch_json_get_status(
    opener,
    url: str,
    token: str,
    extra_headers: dict[str, str] | None = None,
    *,
    use_auth_bearer: bool = True,
) -> tuple[object | None, int]:
    headers = {"Accept": "application/json"}
    if use_auth_bearer:
        headers["Authorization"] = "Bearer " + token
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
    if kind == "litellm":
        return _parse_litellm_key_info(slug, label, payload)
    if kind == "openai_org":
        return _parse_openai_org_costs(slug, label, payload, cfg)
    if kind == "anthropic_org":
        return _parse_anthropic_org_costs(slug, label, payload, cfg)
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


def _wrap_relay_result(slug: str, label: str, carrier: str, tag: str, parsed: dict, latency_ms: int | None = None) -> dict:
    out = {
        "slug": slug,
        "label": label,
        "carrier": carrier,
        "tag": tag,
        "windows": parsed["windows"],
        "balance_num": parsed.get("balance_num"),
        "unit": parsed.get("unit") or "",
    }
    if latency_ms is not None:
        out["latency_ms"] = max(0, int(latency_ms))
    return out


def _month_start_bounds() -> tuple[int, str]:
    now_dt = datetime.now().astimezone()
    start_dt = now_dt.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    return int(start_dt.timestamp()), start_dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _fetch_relay_one_ex(opener, r: dict) -> tuple[dict | None, int]:
    t0 = time.monotonic()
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
                return _wrap_relay_result(slug, label, carrier, tag, parsed, round((time.monotonic() - t0) * 1000)), 200
        return None, st
    if proto == "custom":
        ep = str(r.get("endpoint") or "").strip()
        if not _is_safe_rel_path(ep):
            return None, 0
        payload, st = _fetch_json_get_status(opener, root_url + ep, token, extra_hdrs)
        if payload is not None:
            parsed = _dispatch_parser("custom", slug, label, payload, r)
            if parsed and parsed.get("windows"):
                return _wrap_relay_result(slug, label, carrier, tag, parsed, round((time.monotonic() - t0) * 1000)), 200
        return None, st

    aliases = PROTOCOL_SPECS.get("aliases") or {}
    canon = aliases.get(proto, proto)
    ep_map = PROTOCOL_SPECS.get("endpoints") or {}
    steps = ep_map.get(canon) or ep_map.get("auto") or ()
    start_epoch, start_iso_z = _month_start_bounds()
    last_status = 0
    for ep, kind in steps:
        url = root_url + ep
        req_hdrs = dict(extra_hdrs)
        use_bearer = True
        if kind == "openai_org":
            url = f"{url}?start_time={start_epoch}&bucket_width=1d&limit=31"
        elif kind == "anthropic_org":
            url = f"{url}?starting_at={urllib.parse.quote(start_iso_z, safe='')}&bucket_width=1d"
            use_bearer = False
            if not any(k.lower() == "x-api-key" for k in req_hdrs):
                req_hdrs["x-api-key"] = token
            if not any(k.lower() == "anthropic-version" for k in req_hdrs):
                req_hdrs["anthropic-version"] = "2023-06-01"
        if use_bearer:
            payload, st = _fetch_json_get_status(opener, url, token, req_hdrs)
        else:
            payload, st = _fetch_json_get_status(opener, url, token, req_hdrs, use_auth_bearer=False)
        if st != 200:
            last_status = _pick_higher_status(last_status, st)
            continue
        if payload is None:
            continue
        parsed = _dispatch_parser(kind, slug, label, payload, r)
        if parsed and parsed.get("windows"):
            return _wrap_relay_result(slug, label, carrier, tag, parsed, round((time.monotonic() - t0) * 1000)), 200
    if canon in ("oneapi", "newapi", "auto"):
        compat = _fetch_openai_compat_billing(opener, root_url, token, slug, label)
        if compat and compat.get("windows"):
            return _wrap_relay_result(slug, label, carrier, tag, compat, round((time.monotonic() - t0) * 1000)), 200
    return None, last_status


def _fetch_relay_one(opener, r: dict) -> dict | None:
    res, _st = _fetch_relay_one_ex(opener, r)
    return res


def _annotate_relay_burn(now: int, relays: list[dict]) -> None:
    """Persist relay balances in relay_balances.json and append real local-day burn when spent > 0."""
    tracked = [r for r in relays if _parse_num(r.get("balance_num")) is not None]
    if not tracked:
        return
    path = ROOT / "relay_balances.json"
    store = _safe_read_json(path, {})
    if not isinstance(store, dict):
        store = {}
    today_key = _local_day_key(now)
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
        today_pts = [b for t, b in hist if _local_day_key(t) == today_key]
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
        _relay_metrics.clear()
        return [], "none"
    configured_slugs = {r["slug"] for r in relays_cfg}
    for old_map in (_last_good_relays, _relay_health, _relay_metrics):
        for old_slug in list(old_map.keys()):
            if old_slug not in configured_slugs:
                old_map.pop(old_slug, None)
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

    if to_fetch:
        workers = min(8, len(to_fetch))
        with ThreadPoolExecutor(max_workers=workers) as pool:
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
                lat = parsed.get("latency_ms")
                if isinstance(lat, (int, float)):
                    _relay_metrics[slug] = {"latencyMs": max(0, int(lat)), "lastOkAt": int(now_ts)}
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


def _relay_metrics_snapshot() -> dict[str, dict]:
    return {
        slug: {"latencyMs": int(info.get("latencyMs") or 0), "lastOkAt": int(info.get("lastOkAt") or 0)}
        for slug, info in _relay_metrics.items()
        if isinstance(info, dict)
    }
