"""Adaptive sampling loop, runtime state, status writer, and collector entrypoint."""
from __future__ import annotations

import hashlib
import json
import os
import threading
import time
from datetime import datetime

from .fetch_native import (
    _build_payload,
    _fetch_copilot_windows,
    _fetch_dsh_windows,
    _fetch_t3_limits,
)
from .fetch_relays import (
    _annotate_relay_burn,
    _fetch_dsh_relays,
    _relay_errors_snapshot,
    _relay_metrics_snapshot,
)
from .http_server import Handler, LocalServer, _repair_corrupt_files_on_start
from .storage import (
    PORT,
    REFRESH_OK_SEC,
    ROOT,
    STALE_TTL_SEC,
    T3_HOME,
    _atomic_write_json,
    _cache_lock,
    _ensure_private_perms,
    _load_dsh_query,
    _resolve_t3_install,
    _safe_read_json,
)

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
_relay_health: dict[str, dict] = {}
_relay_metrics: dict[str, dict] = {}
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
    _relay_health.clear()
    _relay_metrics.clear()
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
    relay_errs = _relay_errors_snapshot(float(now))
    if relay_errs:
        report["relayErrors"] = relay_errs
    relay_metrics = _relay_metrics_snapshot()
    if relay_metrics:
        report["relayMetrics"] = relay_metrics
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
            for attempt in range(3):
                try:
                    tmp.replace(path)
                    break
                except OSError:
                    if attempt < 2:
                        time.sleep(0.05)
        except OSError:
            pass
        finally:
            try:
                if tmp.exists():
                    tmp.unlink()
            except OSError:
                pass


def _refresh_once(dsh_query, force_relays: bool = False):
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

        relays, rres = _fetch_dsh_relays(force=True) if force_relays else _fetch_dsh_relays()
        cp_wins, cp_plan, _cpres = _fetch_copilot_windows()
        sources = [k for k, w in (("dsh-go", dsh), ("antigravity", ag), ("codex", cx), ("githubCopilot", cp_wins)) if w]
        sources.extend(f"relay:{r['slug']}" for r in relays)
        now_ts = int(time.time())
        try:
            _annotate_relay_burn(now_ts, relays)
        except Exception:
            pass
        body = json.dumps(_build_payload(dsh, ag, cx, relays, (cp_wins, cp_plan) if cp_wins else None), ensure_ascii=False, allow_nan=False).encode("utf-8") if sources else None
        if body is not None:
            try:
                _atomic_write_json(ROOT / "last_payload.json", {"at": now_ts, "sources": sources, "payload": json.loads(body.decode("utf-8"))}, compact=True)
            except OSError:
                pass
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


def _refresh_loop():
    global _delay
    while True:
        try:
            _refresh_once(_load_dsh_query())
        except Exception as exc:
            _delay = 30
            try:
                _write_status("refresh_" + type(exc).__name__, [])
            except OSError:
                pass
        time.sleep(_delay)


def _preload_last_payload() -> bool:
    """Hydrate in-memory HTTP cache immediately on startup so restarts never serve HTTP 503."""
    global _cached_body, _cached_sources
    saved = _safe_read_json(ROOT / "last_payload.json", None)
    if not isinstance(saved, dict):
        return False
    at_val = saved.get("at")
    payload = saved.get("payload")
    sources = saved.get("sources")
    if not isinstance(at_val, (int, float)) or not isinstance(payload, dict) or not isinstance(sources, list):
        return False
    if (time.time() - float(at_val)) > STALE_TTL_SEC:
        return False
    body = json.dumps(payload, ensure_ascii=False, allow_nan=False).encode("utf-8")
    with _cache_lock:
        _cached_body = body
        _cached_sources = [str(x) for x in sources if isinstance(x, str)]
    return True


if __name__ == "__main__":
    _ensure_private_perms(ROOT / "route")
    _ensure_private_perms(ROOT / "relays.json")
    _ensure_private_perms(ROOT / "secrets.json")
    _ensure_private_perms(ROOT / "config.json")
    _repair_corrupt_files_on_start()
    _preload_last_payload()
    ROUTE = "/quota/" + (ROOT / "route").read_text(encoding="ascii").strip()
    with LocalServer(("127.0.0.1", PORT), Handler) as server:
        threading.Thread(target=_refresh_loop, daemon=True).start()
        server.serve_forever()
