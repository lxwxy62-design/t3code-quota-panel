"""Relay protocol detection and balance response parsers."""
from __future__ import annotations

import math
import re
import urllib.parse
from datetime import datetime

from .storage import _fmt_num, _make_window


def _load_protocol_specs() -> dict:
    existing = globals().get("PROTOCOL_SPECS")
    if isinstance(existing, dict) and existing.get("endpoints"):
        return existing
    from pathlib import Path
    import json
    spec_path = Path(__file__).resolve().parent.parent / "shared" / "protocol_specs.json"
    return json.loads(spec_path.read_text(encoding="utf-8"))


PROTOCOL_SPECS = _load_protocol_specs()


def _parse_num(val) -> float | None:
    if isinstance(val, bool) or val is None:
        return None
    try:
        n = float(val)
    except (TypeError, ValueError):
        return None
    if not math.isfinite(n) or n < 0:
        return None
    return n


def _currency_unit(code: str) -> str:
    c = str(code or "").strip().upper()
    if c in ("CNY", "RMB", "¥"):
        return "¥"
    if c in ("USD", "$"):
        return "$"
    return ""


def _parse_relay_balance(slug: str, label: str, payload) -> list[dict] | None:
    if not isinstance(payload, dict) or payload.get("code") is False:
        return None
    data = payload.get("data")
    if not isinstance(data, dict):
        return None
    if data.get("unlimited_quota") is True:
        return [_make_window(f"relay_{slug}_unlim", "other", "不限额", 0.0)]
    granted = _parse_num(data.get("total_granted"))
    used = _parse_num(data.get("total_used"))
    avail = _parse_num(data.get("total_available"))
    if granted is None or used is None or avail is None:
        return None
    is_pool = (bool(data.get("pool_available")) and used == 0 and granted == avail) or (granted == 0 and avail > 0)
    if is_pool:
        used_pct = 0.0 if avail > 0 else 100.0
        return [_make_window(f"relay_{slug}_bal", "other", f"余额 {_fmt_num(avail)}", used_pct)]
    if granted > 0:
        used_pct = round(min(100.0, max(0.0, used / granted * 100.0)), 1)
        return [_make_window(f"relay_{slug}_quota", "other", f"额度 {_fmt_num(avail)}/{_fmt_num(granted)}", used_pct)]
    return None


def _parse_relay_entry(slug: str, label: str, payload) -> dict | None:
    wins = _parse_relay_balance(slug, label, payload)
    if not wins:
        return None
    if wins[0]["label"] == "不限额":
        return {"windows": wins, "balance_num": None, "unit": "", "unlimited": True}
    data = payload.get("data") if isinstance(payload, dict) else {}
    avail = _parse_num((data or {}).get("total_available"))
    is_pool = wins[0]["label"].startswith("余额 ")
    return {"windows": wins, "balance_num": avail if is_pool else None, "unit": ""}


def _parse_newapi_user_balance(slug: str, label: str, payload, quota_per_unit: float = 500000.0, unit: str = "$") -> dict | None:
    """Parse New-API / One-API account-level /api/user/self payload."""
    if not isinstance(payload, dict) or payload.get("success") is False or payload.get("code") is False:
        return None
    data = payload.get("data")
    if not isinstance(data, dict):
        return None
    raw_quota = _parse_num(data.get("quota"))
    if raw_quota is None:
        return None
    qpu = quota_per_unit if isinstance(quota_per_unit, (int, float)) and math.isfinite(quota_per_unit) and quota_per_unit > 0 else 500000.0
    rem = round(raw_quota / qpu, 4)
    u = str(unit if unit is not None else "$")
    used_pct = 0.0 if rem > 0 else 100.0
    return {"windows": [_make_window(f"relay_{slug}_bal", "other", f"余额 {u}{_fmt_num(rem)}", used_pct)], "balance_num": rem, "unit": u}


def _parse_openrouter_key_balance(slug: str, label: str, payload) -> dict | None:
    """Parse OpenRouter /api/v1/auth/key fallback payload."""
    if not isinstance(payload, dict) or payload.get("error"):
        return None
    data = payload.get("data") if isinstance(payload.get("data"), dict) else payload
    if not isinstance(data, dict):
        return None
    limit_val = _parse_num(data.get("limit"))
    rem_val = _parse_num(data.get("limit_remaining"))
    usage_val = _parse_num(data.get("usage"))
    if limit_val is not None and limit_val > 0:
        if rem_val is None and usage_val is not None:
            rem_val = max(0.0, limit_val - usage_val)
        if usage_val is None and rem_val is not None:
            usage_val = max(0.0, limit_val - rem_val)
        if rem_val is not None and usage_val is not None:
            used_pct = round(min(100.0, max(0.0, usage_val / limit_val * 100.0)), 1)
            lbl = f"额度 ${_fmt_num(rem_val)}/${_fmt_num(limit_val)}"
            return {"windows": [_make_window(f"relay_{slug}_credits", "other", lbl, used_pct)], "balance_num": rem_val, "unit": "$"}
    if rem_val is not None:
        used_pct = 0.0 if rem_val > 0 else 100.0
        return {"windows": [_make_window(f"relay_{slug}_bal", "other", f"余额 ${_fmt_num(rem_val)}", used_pct)], "balance_num": rem_val, "unit": "$"}
    return None


def _extract_json_path(obj, dot_path: str):
    """Safely extract a value from nested dicts/lists by dot-path (max depth 8)."""
    path = str(dot_path or "").strip()
    if not path:
        return None
    parts = [p for p in path.split(".") if p != ""]
    if not parts or len(parts) > 8:
        return None
    cur = obj
    for part in parts:
        if isinstance(cur, dict):
            if part not in cur:
                return None
            cur = cur[part]
        elif isinstance(cur, list):
            if not re.fullmatch(r"\d+", part):
                return None
            idx = int(part)
            if idx < 0 or idx >= len(cur):
                return None
            cur = cur[idx]
        else:
            return None
    return cur


def _parse_custom_balance(slug: str, label: str, payload, cfg: dict) -> dict | None:
    """Parse arbitrary JSON balance/quota payloads using configured dot-paths."""
    if payload is None or not isinstance(cfg, dict):
        return None
    divisor = _parse_num(cfg.get("divisor"))
    div = divisor if divisor and divisor > 0 else 1.0
    unit = str(cfg.get("unit") if cfg.get("unit") is not None else "")
    bal_raw = _extract_json_path(payload, str(cfg.get("balancePath") or ""))
    total_raw = _extract_json_path(payload, str(cfg.get("totalPath") or "")) if cfg.get("totalPath") else None
    used_raw = _extract_json_path(payload, str(cfg.get("usedPath") or "")) if cfg.get("usedPath") else None
    rem = _parse_num(bal_raw)
    total = _parse_num(total_raw)
    used = _parse_num(used_raw)
    if rem is None and total is not None and used is not None:
        rem = max(0.0, total - used)
    if rem is None:
        return None
    rem_s = rem / div
    if total is not None and total > 0:
        total_s = total / div
        used_s = (used / div) if used is not None else max(0.0, total_s - rem_s)
        used_pct = round(min(100.0, max(0.0, used_s / total_s * 100.0)), 1)
        lbl = f"额度 {unit}{_fmt_num(rem_s)}/{unit}{_fmt_num(total_s)}"
        return {"windows": [_make_window(f"relay_{slug}_quota", "other", lbl, used_pct)], "balance_num": rem_s, "unit": unit}
    used_pct = 0.0 if rem_s > 0 else 100.0
    return {"windows": [_make_window(f"relay_{slug}_bal", "other", f"余额 {unit}{_fmt_num(rem_s)}", used_pct)], "balance_num": rem_s, "unit": unit}


def _parse_copilot_user(payload) -> tuple[list[dict] | None, str]:
    """Parse GitHub Copilot /copilot_internal/user premium_interactions quota snapshot."""
    if not isinstance(payload, dict):
        return None, ""
    snaps = payload.get("quota_snapshots")
    if not isinstance(snaps, dict):
        return None, ""
    prem = snaps.get("premium_interactions")
    if _is_inactive_quota_snapshot(prem):
        return None, ""
    plan = str(payload.get("copilot_plan") or "").strip()
    if plan:
        plan = plan.replace("_", " ").title()
    resets_at = payload.get("quota_reset_date") or payload.get("quota_reset_date_utc")
    if not isinstance(resets_at, str) or not resets_at.strip():
        resets_at = None
    if prem.get("unlimited") is True:
        return [_make_window("copilot_premium", "monthly", "不限额", 0.0, resets_at)], plan
    pct_rem = _parse_num(prem.get("percent_remaining"))
    if pct_rem is not None:
        used_pct = round(min(100.0, max(0.0, 100.0 - pct_rem)), 1)
        return [_make_window("copilot_premium", "monthly", "每月", used_pct, resets_at)], plan
    rem = _parse_num(prem.get("remaining"))
    ent = _parse_num(prem.get("entitlement"))
    if rem is not None and ent is not None and ent > 0:
        used_pct = round(min(100.0, max(0.0, (ent - rem) / ent * 100.0)), 1)
        return [_make_window("copilot_premium", "monthly", "每月", used_pct, resets_at)], plan
    return None, plan


def _parse_credits_balance(slug: str, label: str, payload, unit: str = "$") -> dict | None:
    """Parse OpenRouter (/api/v1/credits) and RikkaHub/Veloera/Sub2API (/v1/credits) payloads."""
    if not isinstance(payload, dict) or payload.get("code") is False or payload.get("error"):
        return None
    data = payload.get("data") if isinstance(payload.get("data"), dict) else payload
    if not isinstance(data, dict):
        return None
    total = _parse_num(data.get("total_credits"))
    used = _parse_num(data.get("total_usage"))
    if used is None:
        used = _parse_num(data.get("used_credits"))
    rem = _parse_num(data.get("remaining_credits"))
    if total is not None and (used is not None or rem is not None):
        if rem is None:
            rem = max(0.0, total - used)
        if used is None:
            used = max(0.0, total - rem)
        u = _currency_unit(data.get("currency") or unit)
        if total > 0:
            used_pct = round(min(100.0, max(0.0, used / total * 100.0)), 1)
            lbl = f"额度 {u}{_fmt_num(rem)}/{u}{_fmt_num(total)}"
            return {"windows": [_make_window(f"relay_{slug}_credits", "other", lbl, used_pct)], "balance_num": rem, "unit": u}
        used_pct = 0.0 if rem > 0 else 100.0
        return {"windows": [_make_window(f"relay_{slug}_bal", "other", f"余额 {u}{_fmt_num(rem)}", used_pct)], "balance_num": rem, "unit": u}
    for key in ("available_credits", "credits", "balance", "remaining"):
        bal = _parse_num(data.get(key))
        if bal is not None:
            u = _currency_unit(data.get("currency") or unit)
            used_pct = 0.0 if bal > 0 else 100.0
            return {"windows": [_make_window(f"relay_{slug}_bal", "other", f"余额 {u}{_fmt_num(bal)}", used_pct)], "balance_num": bal, "unit": u}
    return None


def _parse_deepseek_balance(slug: str, label: str, payload) -> dict | None:
    """Parse DeepSeek official /user/balance payload."""
    if not isinstance(payload, dict):
        return None
    infos = payload.get("balance_infos")
    if not isinstance(infos, list) or not infos:
        return None
    chosen = None
    for item in infos:
        if isinstance(item, dict) and str(item.get("currency") or "").upper() == "CNY":
            chosen = item
            break
    if chosen is None:
        chosen = next((i for i in infos if isinstance(i, dict)), None)
    if not chosen:
        return None
    bal = _parse_num(chosen.get("total_balance"))
    if bal is None:
        return None
    unit = _currency_unit(chosen.get("currency") or "CNY") or "¥"
    used_pct = 0.0 if bal > 0 else 100.0
    out: dict = {"windows": [_make_window(f"relay_{slug}_bal", "other", f"余额 {unit}{_fmt_num(bal)}", used_pct)], "balance_num": bal, "unit": unit}
    granted_b = _parse_num(chosen.get("granted_balance"))
    topped_b = _parse_num(chosen.get("topped_up_balance"))
    if granted_b is not None:
        out["granted_balance"] = granted_b
    if topped_b is not None:
        out["topped_up_balance"] = topped_b
    return out


def _parse_siliconflow_balance(slug: str, label: str, payload) -> dict | None:
    """Parse SiliconFlow /v1/user/info payload."""
    if not isinstance(payload, dict) or payload.get("code") not in (None, 20000, True):
        return None
    data = payload.get("data")
    if not isinstance(data, dict):
        return None
    bal = _parse_num(data.get("totalBalance"))
    if bal is None:
        bal = _parse_num(data.get("balance"))
    if bal is None:
        return None
    unit = "¥"
    used_pct = 0.0 if bal > 0 else 100.0
    return {"windows": [_make_window(f"relay_{slug}_bal", "other", f"余额 {unit}{_fmt_num(bal)}", used_pct)], "balance_num": bal, "unit": unit}


def _is_inactive_quota_snapshot(obj) -> bool:
    """Generic guard blocking zero-entitlement / disabled / unsubscribed quota snapshots from false 0%-left alerts."""
    if not isinstance(obj, dict):
        return True
    if obj.get("has_quota") is False or obj.get("active") is False or obj.get("enabled") is False:
        return True
    if obj.get("unlimited") is not True and obj.get("entitlement") is not None and _parse_num(obj.get("entitlement")) == 0:
        return True
    return False


def _parse_coding_plan_windows(slug: str, items, default_kind: str = "session") -> list[dict]:
    """Parse GLM / Kimi / Qwen Coding Plan rolling windows from list items."""
    if not isinstance(items, list) or not items:
        return []
    wins: list[dict] = []
    for idx, item in enumerate(items):
        if not isinstance(item, dict) or _is_inactive_quota_snapshot(item):
            continue
        t_raw = str(item.get("type") or item.get("window") or item.get("period") or item.get("unit") or "").lower()
        used_pct = _parse_num(item.get("percentage"))
        if used_pct is None:
            used_pct = _parse_num(item.get("usedPercent"))
        if used_pct is None:
            pct_rem = _parse_num(item.get("percent_remaining"))
            if pct_rem is not None:
                used_pct = max(0.0, min(100.0, 100.0 - pct_rem))
        if used_pct is None:
            total = _parse_num(item.get("usage") if "currentValue" in item else (item.get("total") or item.get("limit")))
            cur_used = _parse_num(item.get("currentValue") if "currentValue" in item else item.get("used"))
            rem = _parse_num(item.get("remaining"))
            if total and total > 0:
                if cur_used is not None:
                    used_pct = min(100.0, max(0.0, cur_used / total * 100.0))
                elif rem is not None:
                    used_pct = min(100.0, max(0.0, (total - rem) / total * 100.0))
        if used_pct is None:
            continue
        resets_at = None
        for rkey in ("nextResetTime", "reset_time", "resetsAt", "end_time", "resetAt"):
            rv = item.get(rkey)
            if isinstance(rv, str) and rv.strip():
                resets_at = rv.strip()
                break
            rn = _parse_num(rv)
            if rn and rn > 1_000_000_000_000:
                resets_at = datetime.fromtimestamp(rn / 1000.0).astimezone().isoformat()
                break
            if rn and rn > 1_000_000_000:
                resets_at = datetime.fromtimestamp(rn).astimezone().isoformat()
                break
        if "month" in t_raw or "time_limit" in t_raw:
            kind, lbl, suf = "monthly", "每月", "monthly"
        elif "week" in t_raw:
            kind, lbl, suf = "weekly", "每周", "weekly"
        elif "day" in t_raw or "daily" in t_raw:
            kind, lbl, suf = "daily", "每日", "daily"
        elif "5" in t_raw or "hour" in t_raw or "token" in t_raw or "session" in t_raw or "rolling" in t_raw:
            kind, lbl, suf = "session", "5 小时", "5h"
        else:
            kind = default_kind
            lbl = "每周" if kind == "weekly" else ("每月" if kind == "monthly" else "5 小时")
            suf = str(idx)
        wins.append(_make_window(f"relay_{slug}_{suf}_{idx}", kind, lbl, round(used_pct, 1), resets_at))
        if len(wins) >= 3:
            break
    return wins


def _parse_moonshot_balance(slug: str, label: str, payload) -> dict | None:
    """Parse Moonshot/Kimi Coding Plan windows or /v1/users/me/balance payload."""
    if not isinstance(payload, dict) or payload.get("code") not in (None, 0, 200, True):
        return None
    data = payload.get("data") if isinstance(payload.get("data"), dict) else payload
    if not isinstance(data, dict):
        return None
    for wkey in ("windows", "limits", "quotas"):
        pw = _parse_coding_plan_windows(slug, data.get(wkey))
        if pw:
            return {"windows": pw, "balance_num": None, "unit": ""}
    bal = _parse_num(data.get("available_balance"))
    if bal is None:
        bal = _parse_num(data.get("cash_balance"))
    if bal is None:
        return None
    unit = "¥"
    used_pct = 0.0 if bal > 0 else 100.0
    return {"windows": [_make_window(f"relay_{slug}_bal", "other", f"余额 {unit}{_fmt_num(bal)}", used_pct)], "balance_num": bal, "unit": unit}


def _parse_openai_billing_grants(slug: str, label: str, payload) -> dict | None:
    """Parse legacy OpenAI-compatible /dashboard/billing/credit_grants payload."""
    if not isinstance(payload, dict) or payload.get("error"):
        return None
    granted = _parse_num(payload.get("total_granted"))
    used = _parse_num(payload.get("total_used"))
    avail = _parse_num(payload.get("total_available"))
    if avail is None and granted is not None and used is not None:
        avail = max(0.0, granted - used)
    if avail is None and granted is None:
        return None
    if granted is not None and granted > 0 and used is not None:
        used_pct = round(min(100.0, max(0.0, used / granted * 100.0)), 1)
        lbl = f"额度 ${_fmt_num(avail if avail is not None else max(0.0, granted - used))}/${_fmt_num(granted)}"
        return {"windows": [_make_window(f"relay_{slug}_quota", "other", lbl, used_pct)], "balance_num": avail, "unit": "$"}
    if avail is not None:
        used_pct = 0.0 if avail > 0 else 100.0
        return {"windows": [_make_window(f"relay_{slug}_bal", "other", f"余额 ${_fmt_num(avail)}", used_pct)], "balance_num": avail, "unit": "$"}
    return None


def _parse_glm_balance(slug: str, label: str, payload) -> dict | None:
    """Parse Zhipu GLM Coding Plan (/api/monitor/usage/quota/limit) or account balance payload."""
    if not isinstance(payload, dict) or payload.get("code") not in (None, 0, 200, True):
        return None
    data = payload.get("data") if isinstance(payload.get("data"), dict) else payload
    if not isinstance(data, dict):
        return None
    for wkey in ("limits", "quotas", "windows"):
        pw = _parse_coding_plan_windows(slug, data.get(wkey))
        if pw:
            return {"windows": pw, "balance_num": None, "unit": ""}
    for key in ("available_balance", "balance", "remaining_credits", "total_balance"):
        bal = _parse_num(data.get(key))
        if bal is not None:
            unit = _currency_unit(data.get("currency") or "CNY") or "¥"
            used_pct = 0.0 if bal > 0 else 100.0
            return {"windows": [_make_window(f"relay_{slug}_bal", "other", f"余额 {unit}{_fmt_num(bal)}", used_pct)], "balance_num": bal, "unit": unit}
    return None


def _parse_qwen_balance(slug: str, label: str, payload) -> dict | None:
    """Parse Alibaba Bailian / Qwen Coding Plan windows or credits balance payload."""
    if not isinstance(payload, dict) or payload.get("code") not in (None, 0, 200, True):
        return None
    data = payload.get("data") if isinstance(payload.get("data"), dict) else payload
    if not isinstance(data, dict):
        return None
    for wkey in ("windows", "limits", "quotas"):
        pw = _parse_coding_plan_windows(slug, data.get(wkey))
        if pw:
            return {"windows": pw, "balance_num": None, "unit": ""}
    for key in ("available_balance", "remaining_credits", "balance", "total_balance"):
        bal = _parse_num(data.get(key))
        if bal is not None:
            unit = _currency_unit(data.get("currency") or "CNY") or "¥"
            used_pct = 0.0 if bal > 0 else 100.0
            return {"windows": [_make_window(f"relay_{slug}_bal", "other", f"余额 {unit}{_fmt_num(bal)}", used_pct)], "balance_num": bal, "unit": unit}
    return _parse_credits_balance(slug, label, payload, "¥")


def _parse_minimax_balance(slug: str, label: str, payload) -> dict | None:
    """Parse MiniMax coding plan remains (/v1/api/openplatform/coding_plan/remains) or credits payload."""
    if not isinstance(payload, dict):
        return None
    base_resp = payload.get("base_resp")
    if isinstance(base_resp, dict) and base_resp.get("status_code") not in (None, 0):
        return None
    remains = payload.get("model_remains")
    if isinstance(remains, list) and remains:
        wins: list[dict] = []
        for idx, item in enumerate(remains):
            if not isinstance(item, dict):
                continue
            total = _parse_num(item.get("current_interval_total_count"))
            used_or_rem = _parse_num(item.get("current_interval_usage_count"))
            if total and total > 0 and used_or_rem is not None:
                # MiniMax reports remaining count in current_interval_usage_count on coding plan API.
                used_count = max(0.0, total - used_or_rem) if used_or_rem <= total else total
                used_pct = round(min(100.0, max(0.0, used_count / total * 100.0)), 1)
                resets_at = None
                end_ms = _parse_num(item.get("end_time"))
                if end_ms and end_ms > 1_000_000_000_000:
                    resets_at = datetime.fromtimestamp(end_ms / 1000.0).astimezone().isoformat()
                elif end_ms and end_ms > 1_000_000_000:
                    resets_at = datetime.fromtimestamp(end_ms).astimezone().isoformat()
                mname = str(item.get("model_name") or f"M{idx + 1}").strip()
                wid = f"relay_{slug}_5h" if idx == 0 else f"relay_{slug}_{idx}"
                lbl = "5 小时" if len(remains) == 1 else f"{mname[:12]}"
                wins.append(_make_window(wid, "session", lbl, used_pct, resets_at))
                if len(wins) >= 2:
                    break
        if wins:
            return {"windows": wins, "balance_num": None, "unit": ""}
    data = payload.get("data") if isinstance(payload.get("data"), dict) else payload
    if isinstance(data, dict):
        for key in ("total_remains", "available_balance", "balance", "remaining_credits"):
            bal = _parse_num(data.get(key))
            if bal is not None:
                unit = _currency_unit(data.get("currency") or "CNY") or "¥"
                used_pct = 0.0 if bal > 0 else 100.0
                return {"windows": [_make_window(f"relay_{slug}_bal", "other", f"余额 {unit}{_fmt_num(bal)}", used_pct)], "balance_num": bal, "unit": unit}
    return None


def _parse_litellm_key_info(slug: str, label: str, payload) -> dict | None:
    """Parse LiteLLM /key/info payload (info.max_budget / info.spend / budget_reset_at)."""
    if not isinstance(payload, dict) or payload.get("error"):
        return None
    info = payload.get("info") if isinstance(payload.get("info"), dict) else payload
    if not isinstance(info, dict):
        return None
    max_budget = _parse_num(info.get("max_budget"))
    spend = _parse_num(info.get("spend"))
    resets_at = info.get("budget_reset_at") if isinstance(info.get("budget_reset_at"), str) and info.get("budget_reset_at").strip() else None
    if max_budget is not None and max_budget > 0:
        used = spend if spend is not None else 0.0
        rem = max(0.0, max_budget - used)
        used_pct = round(min(100.0, max(0.0, used / max_budget * 100.0)), 1)
        lbl = f"额度 ${_fmt_num(rem)}/${_fmt_num(max_budget)}"
        return {"windows": [_make_window(f"relay_{slug}_litellm", "other", lbl, used_pct, resets_at)], "balance_num": rem, "unit": "$"}
    if spend is not None and max_budget is None:
        return {"windows": [_make_window(f"relay_{slug}_litellm_spend", "other", f"已花 ${_fmt_num(spend)}", 0.0, resets_at)], "balance_num": None, "unit": "$"}
    return None


def _format_org_cost_result(slug: str, spent: float, cfg: dict | None = None) -> dict:
    budget_total = _parse_num((cfg or {}).get("budgetTotal"))
    if budget_total is not None and budget_total > 0:
        rem = max(0.0, budget_total - spent)
        used_pct = round(min(100.0, max(0.0, spent / budget_total * 100.0)), 1)
        lbl = f"额度 ${_fmt_num(rem)}/${_fmt_num(budget_total)}"
        return {"windows": [_make_window(f"relay_{slug}_org", "other", lbl, used_pct)], "balance_num": rem, "unit": "$"}
    return {"windows": [_make_window(f"relay_{slug}_org_spend", "other", f"已花 ${_fmt_num(spent)}", 0.0)], "balance_num": None, "unit": "$"}


def _parse_openai_org_costs(slug: str, label: str, payload, cfg: dict | None = None) -> dict | None:
    """Parse OpenAI /v1/organization/costs response."""
    if not isinstance(payload, dict) or payload.get("error"):
        return None
    buckets = payload.get("data")
    if not isinstance(buckets, list):
        return None
    spent = 0.0
    for bucket in buckets:
        if not isinstance(bucket, dict):
            continue
        results = bucket.get("results")
        if not isinstance(results, list):
            continue
        for res in results:
            if not isinstance(res, dict):
                continue
            amt = res.get("amount")
            val = _parse_num(amt.get("value")) if isinstance(amt, dict) else _parse_num(amt)
            if val is not None:
                spent += val
    return _format_org_cost_result(slug, round(spent, 4), cfg)


def _parse_anthropic_org_costs(slug: str, label: str, payload, cfg: dict | None = None) -> dict | None:
    """Parse Anthropic /v1/organizations/cost_report response."""
    if not isinstance(payload, dict) or payload.get("error"):
        return None
    buckets = payload.get("data")
    if not isinstance(buckets, list):
        return None
    spent = 0.0
    for bucket in buckets:
        if not isinstance(bucket, dict):
            continue
        results = bucket.get("results")
        if not isinstance(results, list):
            continue
        for res in results:
            if not isinstance(res, dict):
                continue
            cents = _parse_num(res.get("amount_cents"))
            if cents is not None:
                spent += cents / 100.0
                continue
            amt = res.get("amount")
            val = _parse_num(amt.get("value")) if isinstance(amt, dict) else _parse_num(amt)
            if val is not None:
                spent += val
    return _format_org_cost_result(slug, round(spent, 4), cfg)


def _relay_host_summary(root_url: str) -> str:
    """Return sanitized hostname[:port] only (never path, query, or credentials)."""
    try:
        parsed = urllib.parse.urlparse(str(root_url or "").strip())
        host = (parsed.hostname or "").strip()
        if not host:
            return ""
        return f"{host}:{parsed.port}" if parsed.port else host
    except Exception:
        return ""


def _infer_relay_protocol(base_url: str, hint: str = "") -> str:
    h = str(hint or "").strip().lower()
    known = PROTOCOL_SPECS.get("knownProtocols") or ()
    aliases = PROTOCOL_SPECS.get("aliases") or {}
    if h in known:
        return aliases.get(h, h)
    host = (urllib.parse.urlparse(base_url).hostname or "").lower()
    for needle, proto in PROTOCOL_SPECS.get("hostRules") or ():
        if needle in host:
            return proto
    return "auto"
