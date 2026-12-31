"""Native Agent quota fetchers (DSH Go, T3 CLI, GitHub Copilot) and payload builder."""
from __future__ import annotations

import json
import os
import subprocess
import time
import urllib.error
import urllib.request
from pathlib import Path

from .naming import _normalize_relay_tag
from .protocols import _parse_copilot_user
from .storage import (
    CREATE_NO_WINDOW,
    T3_CMD,
    _CARRIER_LABELS,
    _NoRedirectHandler,
    _clean_detail,
    _load_collector_config,
    _make_window,
    _norm_pct,
    _resolve_env_value,
    _resolve_t3_install,
)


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
            if (proc.returncode != 0 or not proc.stdout.strip()) and attempt == 0:
                time.sleep(1.2)
                continue
            break
        except subprocess.TimeoutExpired:
            if attempt == 0:
                time.sleep(1.2)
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
            "User-Agent": "t3code-quota-panel/2.0.1",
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
