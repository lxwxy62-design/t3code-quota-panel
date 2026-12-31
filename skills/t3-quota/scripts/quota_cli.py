"""T3 quota snapshot, health, relays, probe, diagnostics and measured history. Only prints allowlisted fields."""
from __future__ import annotations

import argparse
import json
import os
import platform
import re
import shutil
import subprocess
import sys
import time
import urllib.request
from datetime import datetime
from pathlib import Path

from all_quota_source import (
    ROOT,
    T3_CMD,
    _NoRedirectHandler,
    _discover_dsh_relays,
    _fetch_dsh_relays,
    _fetch_dsh_windows,
    _fetch_relay_one_ex,
    _infer_relay_protocol,
    _is_safe_relay_url,
    _load_dsh_query,
    _local_day_key,
    _norm_pct,
    _relay_host_summary,
    _resolve_env_value,
    _resolve_t3_install,
    _safe_read_json,
)
try:
    from legacy import install as _legacy_install
except ImportError:
    _legacy_install = None

_BUNDLED_VERSION = "2.3.5"


def _read_cli_version() -> str:
    here = Path(__file__).resolve().parent
    for candidate in (here / "VERSION", here.parent.parent / "VERSION"):
        try:
            if candidate.is_file():
                text = candidate.read_text(encoding="utf-8").strip()
                if text:
                    return text
        except OSError:
            pass
    return _BUNDLED_VERSION or "0.0.0-dev"


CLI_VERSION = _read_cli_version()
SCHEMA_VERSION = 1
LOCAL_TZ = datetime.now().astimezone().tzinfo


def when(sec):
    if sec:
        return datetime.fromtimestamp(sec, LOCAL_TZ).isoformat(timespec="seconds")


def epoch(s):
    try:
        return int(datetime.fromisoformat(s.replace("Z", "+00:00")).timestamp())
    except (AttributeError, TypeError, ValueError, OverflowError):
        return None


def read(name, default):
    return _safe_read_json(ROOT / name, default)


def _with_meta(data: dict) -> dict:
    return {"schemaVersion": SCHEMA_VERSION, "version": CLI_VERSION, **data}


def _scrub_log_line(line: str) -> str:
    s = re.sub(r"Bearer\s+[A-Za-z0-9._-]+", "Bearer [REDACTED]", str(line or ""), flags=re.I)
    s = re.sub(r"sk-[A-Za-z0-9_-]{8,}", "sk-[REDACTED]", s)
    s = re.sub(r"/quota/[A-Za-z0-9_-]{8,}", "/quota/[REDACTED]", s)
    s = re.sub(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", "[EMAIL]", s)
    return s[:240]


def _compute_relay_stats(relays_store: dict, now_sec: int) -> dict:
    out = {}
    if not isinstance(relays_store, dict):
        return out
    today_key = _local_day_key(now_sec)
    cutoff = now_sec - 604800
    for slug, arr in relays_store.items():
        if not isinstance(arr, list) or not arr:
            continue
        valid = [
            (int(p[0]), float(p[1]))
            for p in arr
            if isinstance(p, list) and len(p) >= 2 and isinstance(p[0], (int, float)) and isinstance(p[1], (int, float))
            and cutoff <= p[0] <= now_sec + 60 and p[1] >= 0
        ]
        if not valid:
            continue
        valid.sort(key=lambda x: x[0])
        total_drop = 0.0
        today_drop = 0.0
        for i in range(1, len(valid)):
            prev_b = valid[i - 1][1]
            ts, cur_b = valid[i]
            if cur_b < prev_b:
                drop = prev_b - cur_b
                total_drop += drop
                if _local_day_key(ts) == today_key:
                    today_drop += drop
        span_days = (valid[-1][0] - valid[0][0]) / 86400.0
        avg_daily = round(total_drop / span_days, 2) if span_days >= 1.0 and total_drop > 0 else 0.0
        out[slug] = {
            "latest": valid[-1][1],
            "at": when(valid[-1][0]),
            "samples": len(valid),
            "todayBurn": round(today_drop, 2),
            "avgDailyBurn": avg_daily,
            "spanDays": round(span_days, 2),
        }
    return out


def _read_t3_limits_doc():
    exe, bin_mjs, _asar, mode = _resolve_t3_install()
    env = None
    if exe and bin_mjs:
        env = os.environ.copy()
        env.setdefault("T3CODE_HOME", str(Path.home() / ".t3"))
        env["ELECTRON_RUN_AS_NODE"] = "1"
        env["T3CODE_DESKTOP_CLI_LAUNCHER"] = "1"
        cmd = [str(exe), str(bin_mjs), "usage", "limits"]
    elif T3_CMD.is_file():
        cmd = [str(T3_CMD), "usage", "limits"]
    else:
        return {}, mode
    try:
        kwargs = {"env": env, "timeout": 20, "stderr": subprocess.DEVNULL}
        if os.name == "nt":
            kwargs["creationflags"] = 0x08000000
        raw = subprocess.check_output(cmd, **kwargs)
        return json.loads(raw), mode
    except (OSError, subprocess.SubprocessError, ValueError):
        return {}, mode


def _antigravity_pool_stats(account: dict, lang: str = "zh") -> tuple[float | None, float | None, str]:
    wins = account.get("windows") or []
    gem_vals = [w["used"] for w in wins if w.get("used") is not None and "3p" not in str(w.get("period") or "").lower()]
    tp_vals = [w["used"] for w in wins if w.get("used") is not None and "3p" in str(w.get("period") or "").lower()]
    if not (gem_vals and tp_vals):
        return (max(gem_vals) if gem_vals else None), (max(tp_vals) if tp_vals else None), ""
    g_peak = max(gem_vals)
    t_peak = max(tp_vals)
    if g_peak >= 80 and t_peak <= 25:
        idle_pct = round(t_peak, 1)
        if lang == "en":
            hint = f"Antigravity Claude / GPT extra pool is only {idle_pct:g}% used ({100 - idle_pct:g}% left)."
        else:
            hint = f"Antigravity 的 Claude / GPT 附带池当前仅用 {idle_pct:g}%（剩 {100 - idle_pct:g}%），可按需切换。"
        return g_peak, t_peak, hint
    return g_peak, t_peak, ""


def _inspect_json_file(path: Path) -> str:
    bak = path.with_name(path.name + ".bak")
    bak_ok = False
    if bak.is_file():
        try:
            json.loads(bak.read_text(encoding="utf-8-sig"))
            bak_ok = True
        except (OSError, ValueError):
            bak_ok = False
    if not path.is_file():
        return "recovered_bak" if bak_ok else "missing"
    try:
        json.loads(path.read_text(encoding="utf-8-sig"))
        return "ok"
    except (OSError, ValueError):
        return "recovered_bak" if bak_ok else "corrupt"


def _detect_vault_backend() -> str:
    if sys.platform == "win32":
        return "dpapi"
    if sys.platform == "darwin":
        return "keychain" if shutil.which("security") else "file-0600"
    if sys.platform.startswith("linux"):
        return "libsecret" if shutil.which("secret-tool") else "file-0600"
    return "file-0600"


def _read_t3x_server_version() -> str | None:
    st_path = Path.home() / ".t3" / "userdata" / "t3x-server" / "status.json"
    doc = _safe_read_json(st_path, None)
    if not isinstance(doc, dict):
        return None
    exts = doc.get("extensions")
    if not isinstance(exts, dict):
        return None
    entry = exts.get("t3-quota-panel")
    if isinstance(entry, dict) and isinstance(entry.get("version"), str):
        return entry["version"].strip() or None
    return None


def doctor(lang: str = "zh"):
    status = read("status.json", {})
    version = read("version.json", {})
    frontend = "unknown"
    verified_backup = False
    stock_present = bool(_legacy_install is not None and _legacy_install.target.is_file())
    _exe, _bin, t3x_asar, mode = _resolve_t3_install()
    if mode == "t3x" and t3x_asar and t3x_asar.is_file():
        frontend = "t3x"
        verified_backup = bool(
            _legacy_install is not None
            and _legacy_install.backup.is_dir()
            and any(_legacy_install.backup.glob("*.original.asar"))
        )
    elif stock_present and _legacy_install is not None:
        actual = _legacy_install.sha(_legacy_install.target.read_bytes())
        match = actual == version.get("installed")
        frontend = "installed" if match else "stock" if actual == _legacy_install.stock_sha else "check_required"
        bak = _legacy_install.backup / (actual + ".original.asar")
        verified_backup = bak.exists() and _legacy_install.sha(bak.read_bytes()) == _legacy_install.stock_sha

    relay_summary = _compute_relay_stats(read("relay_balances.json", {}), int(time.time()))
    storage_integrity = {
        name: _inspect_json_file(ROOT / name)
        for name in ("samples.json", "relay_balances.json", "relays.json", "status.json", "t3x_live_cache.json")
    }
    t3x_srv_ver = _read_t3x_server_version()
    version_sync = {
        "cli": CLI_VERSION,
        "t3xServer": t3x_srv_ver,
        "ok": (not t3x_srv_ver) or (t3x_srv_ver == CLI_VERSION),
    }
    stale = time.time() > status.get("nextAt", 0) + 90
    relay_errors = status.get("relayErrors", {}) or {}
    hints: list[str] = []
    if not version_sync["ok"]:
        hints.append(
            f"CLI (v{CLI_VERSION}) and running t3x-server (v{t3x_srv_ver}) differ; hot-reload t3x-server."
            if lang == "en"
            else f"CLI (v{CLI_VERSION}) 与运行中 t3x-server (v{t3x_srv_ver}) 版本不一致，请热更 t3x-server。"
        )
    if stale:
        hints.append(
            "Local collector status is stale or stopped."
            if lang == "en"
            else "本地采集器状态偏旧或未运行。"
        )
    if relay_errors:
        keys = ", ".join(sorted(relay_errors.keys()))
        hints.append(
            f"Recent probe error(s) on relay source(s): {keys}"
            if lang == "en"
            else f"部分中转源最近探测失败：{keys}"
        )
    corrupt = [k for k, v in storage_integrity.items() if v == "corrupt"]
    if corrupt:
        names = ", ".join(corrupt)
        hints.append(
            f"Corrupted storage file(s): {names}"
            if lang == "en"
            else f"检测到损坏的本地数据文件：{names}"
        )
    return _with_meta(
        dict(
            frontend=frontend,
            stock_present=stock_present,
            verified_backup=verified_backup,
            service=status.get("result", "unknown"),
            compatibility=status.get("compatibility", "unknown"),
            last=when(status.get("at")),
            next=when(status.get("nextAt")),
            stale=stale,
            sources=status.get("sources", []),
            staleFallback=status.get("staleFallback", []),
            relayErrors=relay_errors,
            relayMetrics=status.get("relayMetrics", {}),
            detail=status.get("detail", ""),
            dshAttempts=status.get("dshAttempts", 1),
            samples=len(read("samples.json", [])),
            relays=relay_summary,
            storageIntegrity=storage_integrity,
            t3xServerVersion=t3x_srv_ver,
            versionSync=version_sync,
            vaultBackend=_detect_vault_backend(),
            hints=hints,
        )
    )


def _tr_tag(tag: str, lang: str) -> str:
    raw = str(tag or "中转")
    if lang == "en":
        if raw in ("订阅", "Sub"):
            return "Sub"
        if raw in ("官方", "Official"):
            return "Official"
        return "Relay"
    return raw


def _tr_window_label(lbl: str, lang: str) -> str:
    s = str(lbl or "")
    if lang != "en":
        return s
    return (
        s.replace("余额 ", "Balance ")
        .replace("额度 ", "Quota ")
        .replace("已花 ", "Spent ")
        .replace("不限额", "Unlimited")
        .replace("今日-", "Today -")
        .replace("5 小时", "5h")
        .replace("每周", "Weekly")
        .replace("每月", "Monthly")
        .replace("每日", "Daily")
    )


def _tr_windows(wins: list[dict], lang: str) -> list[dict]:
    if lang != "en":
        return wins
    return [{**w, "label": _tr_window_label(w.get("label", ""), lang)} if isinstance(w, dict) else w for w in wins]


def _format_relay_rows(relay_results: list[dict], relay_stats: dict, lang: str = "zh") -> list[dict]:
    rows = []
    for r in relay_results:
        slug = r.get("slug") or ""
        st = relay_stats.get(slug) or {}
        rows.append(
            dict(
                slug=slug,
                label=r.get("label") or slug,
                carrier=r.get("carrier") or "dsh",
                tag=_tr_tag(r.get("tag") or "中转", lang),
                windows=_tr_windows(r.get("windows") or [], lang),
                balance=r.get("balance_num"),
                unit=r.get("unit") or "",
                todayBurn=st.get("todayBurn", 0.0),
                avgDailyBurn=st.get("avgDailyBurn", 0.0),
            )
        )
    return rows


def relays_report(lang: str = "zh"):
    now = int(time.time())
    relay_stats = _compute_relay_stats(read("relay_balances.json", {}), now)
    configured = _discover_dsh_relays()
    fetched, status = _fetch_dsh_relays()
    by_slug = {r.get("slug"): r for r in fetched if r.get("slug")}
    rows = []
    for cfg in configured:
        slug = cfg["slug"]
        live = by_slug.get(slug)
        st = relay_stats.get(slug) or {}
        rows.append(
            dict(
                slug=slug,
                label=cfg.get("label") or slug,
                carrier=cfg.get("carrier") or "dsh",
                tag=_tr_tag(cfg.get("tag") or "中转", lang),
                protocol=cfg.get("protocol") or "auto",
                host=_relay_host_summary(cfg.get("root_url") or ""),
                ok=bool(live),
                balance=live.get("balance_num") if live else st.get("latest"),
                unit=(live.get("unit") or "") if live else "",
                windows=_tr_windows((live.get("windows") or []) if live else [], lang),
                todayBurn=st.get("todayBurn", 0.0),
                avgDailyBurn=st.get("avgDailyBurn", 0.0),
            )
        )
    return _with_meta(dict(count=len(rows), status=status, relays=rows))


def relay_probe(url: str, protocol: str = "auto", env_name: str = "", user_id: str = "", lang: str = "zh") -> dict:
    clean_url = str(url or "").strip()
    if not _is_safe_relay_url(clean_url):
        return _with_meta(dict(ok=False, status=0, code="unsafe_url", host=_relay_host_summary(clean_url), protocol=protocol))
    token = _resolve_env_value(env_name) if env_name else ""
    if not token:
        return _with_meta(dict(ok=False, status=0, code="missing_key", host=_relay_host_summary(clean_url), protocol=protocol))
    root_url = clean_url.rstrip("/")
    if root_url.endswith("/v1"):
        root_url = root_url[:-3]
    proto = _infer_relay_protocol(root_url, protocol)
    cfg = {
        "slug": "probe",
        "label": "Probe",
        "root_url": root_url,
        "token": token,
        "protocol": proto,
        "carrier": "balances",
        "userId": user_id,
    }
    opener = urllib.request.build_opener(_NoRedirectHandler())
    t0 = time.monotonic()
    res, st = _fetch_relay_one_ex(opener, cfg)
    lat = max(0, int(round((time.monotonic() - t0) * 1000)))
    if not res:
        return _with_meta(dict(ok=False, status=int(st or 0), host=_relay_host_summary(root_url), protocol=proto, latencyMs=lat))
    return _with_meta(
        dict(
            ok=True,
            status=200,
            host=_relay_host_summary(root_url),
            protocol=proto,
            latencyMs=res.get("latency_ms", lat),
            balance=res.get("balance_num"),
            unit=res.get("unit") or "",
            windows=_tr_windows(res.get("windows") or [], lang),
        )
    )


def export_diagnostics() -> dict:
    doc = doctor()
    raw_relays = read("relays.json", {})
    raw_items = raw_relays.get("relays") if isinstance(raw_relays, dict) else (raw_relays if isinstance(raw_relays, list) else [])
    items = raw_items if isinstance(raw_items, list) else []
    sanitized_relays = []
    for it in items:
        if not isinstance(it, dict):
            continue
        proto = _infer_relay_protocol(it.get("baseURL") or "", it.get("protocol") or "")
        sanitized_relays.append(
            dict(
                id=str(it.get("id") or it.get("slug") or "")[:48],
                protocol=proto,
                carrier=str(it.get("carrier") or "balances"),
                host="local" if proto == "budget" else _relay_host_summary(it.get("baseURL") or ""),
                hasEnv=bool(it.get("apiKeyEnv")),
                hasSecretRef=bool(it.get("secretRef")),
            )
        )
    fail_path = ROOT / "failures.log"
    tail = []
    if fail_path.is_file():
        tail = [_scrub_log_line(x) for x in fail_path.read_text(encoding="utf-8", errors="replace").splitlines()[-10:]]
    return _with_meta(
        dict(
            generatedAt=datetime.now(LOCAL_TZ).isoformat(timespec="seconds"),
            os=platform.platform(),
            python=sys.version.split()[0],
            doctor=doc,
            relays=sanitized_relays,
            failuresTail=tail,
        )
    )


def report(lang: str = "zh"):
    now = int(time.time())
    accounts = []

    def add(driver, stamp, items):
        rows = []
        valid = bool(stamp and 0 <= now - stamp <= 3600)
        for w in items:
            pct = _norm_pct(w.get("usedPercent"))
            end = epoch(w.get("resetsAt"))
            if pct is None or (end is not None and end <= now):
                valid = False
            rows.append(
                dict(
                    period=w.get("id") or w.get("kind"),
                    used=pct,
                    left=round(100 - pct, 3) if pct is not None else None,
                    reset=when(end),
                    minutes=max(0, (end - now + 59) // 60) if end else None,
                )
            )
        accounts.append(dict(provider=driver, checked=when(stamp), windows=rows, eligible=valid and bool(rows)))

    doc, _mode = _read_t3_limits_doc()
    for a in doc.get("accounts") or []:
        limits = a.get("limits") or {}
        add(a.get("driver"), epoch(limits.get("checkedAt")), [] if limits.get("unavailable") else limits.get("windows") or [])
    for source in doc.get("quotaSources") or []:
        if source.get("id") == "dsh-go":
            continue
        for index, a in enumerate(source.get("accounts") or []):
            add(f"{source.get('id')}/{index+1}", epoch(source.get("checkedAt")), a.get("windows") or [])
    dsh, result = _fetch_dsh_windows(_load_dsh_query())
    add("dsh-go", now if dsh else None, dsh or [])

    relay_results, relay_status = _fetch_dsh_relays()
    relay_stats = _compute_relay_stats(read("relay_balances.json", {}), now)
    relays = _format_relay_rows(relay_results, relay_stats, lang=lang)

    scored = []
    dual_pool_hint = ""
    for a in accounts:
        if not a["eligible"]:
            continue
        if a["provider"] == "antigravity":
            g_peak, _t_peak, hint = _antigravity_pool_stats(a, lang=lang)
            if hint and not dual_pool_hint:
                dual_pool_hint = hint
            eff = g_peak if g_peak is not None else max(w["used"] for w in a["windows"])
        else:
            eff = max(w["used"] for w in a["windows"])
        scored.append((eff, a["provider"]))
    scored.sort()
    suggestion = scored[0][1] if scored and scored[0][0] < 90 else None
    out = dict(
        accounts=accounts,
        relays=relays,
        relayStatus=relay_status,
        dsh=result,
        t3="ok" if doc else "unavailable",
        suggestion=suggestion,
    )
    if dual_pool_hint:
        out["dualPoolHint"] = dual_pool_hint
    return _with_meta(out)


def summary(period):
    now = int(time.time())
    start = (
        int(datetime.now(LOCAL_TZ).replace(hour=0, minute=0, second=0, microsecond=0).timestamp())
        if period == "today"
        else now - (86400 if period == "24h" else 604800)
    )
    result = {}
    for _, snapshot in read("samples.json", []):
        for driver, (at, items) in snapshot.items():
            if not start <= at <= now:
                continue
            for key, value, reset in items:
                if _norm_pct(value) is None:
                    continue
                k = f"{driver}/{key}"
                r = result.setdefault(k, dict(first=when(at), firstPercent=value, peak=value, samples=0))
                if when(at) == r.get("last"):
                    continue
                r.update(last=when(at), lastPercent=value, peak=max(r["peak"], value), samples=r["samples"] + 1)
    return _with_meta(dict(period=period, coverage="observed_only", windows=result))


def format_watch_frame(doc: dict, lang: str = "zh", mode: str = "now") -> str:
    ts = datetime.now(LOCAL_TZ).strftime("%Y-%m-%d %H:%M:%S")
    title = f"T3 Quota Watch (v{CLI_VERSION}) · {ts}" if lang == "en" else f"T3 额度看板 (v{CLI_VERSION}) · {ts}"
    lines = [title, "-" * max(40, len(title))]
    for a in doc.get("accounts") or []:
        prov = str(a.get("provider") or "?")
        wins = a.get("windows") or []
        if not wins:
            lines.append(f"  {prov:<14} " + ("unavailable" if lang == "en" else "暂不可用"))
            continue
        parts = []
        for w in wins:
            period = str(w.get("period") or w.get("label") or "")
            left = w.get("left")
            used = w.get("used")
            rst = w.get("reset")
            if left is None:
                parts.append(f"{period}: --")
            elif not rst and (used == 0 or used == 0.0):
                tag = "Unused" if lang == "en" else "未消耗"
                parts.append(f"{period}: {left:g}% ({tag})")
            else:
                short_rst = str(rst)[5:16].replace("T", " ") if rst else ""
                parts.append(f"{period}: {left:g}%" + (f" @ {short_rst}" if short_rst else ""))
        lines.append(f"  {prov:<14} " + " | ".join(parts))
    relays = doc.get("relays") or []
    if relays:
        lines.append(("Relays / Balances:" if lang == "en" else "中转 / 余额:"))
        for r in relays:
            lbl = str(r.get("label") or r.get("slug") or "?")
            bal = r.get("balance")
            unit = str(r.get("unit") or "")
            if bal is not None:
                bal_str = f"{unit}{bal:g}" if unit in ("$", "¥") else (f"{bal:g} {unit}".strip())
            else:
                wins = r.get("windows") or []
                bal_str = str(wins[0].get("label") or "-") if wins else "-"
            burn = float(r.get("todayBurn") or 0)
            burn_txt = (f"  today -{unit}{burn:g}" if lang == "en" else f"  今日 -{unit}{burn:g}") if burn > 0 else ""
            lines.append(f"  {lbl:<16} {bal_str}{burn_txt}")
    if doc.get("dualPoolHint"):
        lines.append(str(doc["dualPoolHint"]))
    lines.append("-" * 40)
    lines.append("Press Ctrl+C to exit." if lang == "en" else "按 Ctrl+C 退出实时看板。")
    return "\n".join(lines)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("command", choices=["now", "doctor", "relays", "relay-probe", "export-diagnostics", "today", "24h", "7d"])
    parser.add_argument("--strict", action="store_true", help="Exit non-zero if doctor reports unhealthy or stale state.")
    parser.add_argument("--lang", choices=["zh", "en"], default="zh", help="Output language for hints and source tags.")
    parser.add_argument("--url", default="", help="Base URL for relay-probe.")
    parser.add_argument("--protocol", default="auto", help="Protocol hint for relay-probe.")
    parser.add_argument("--env", default="", help="Environment variable name holding the key for relay-probe.")
    parser.add_argument("--user-id", default="", help="Optional New-Api-User ID for relay-probe.")
    parser.add_argument("--watch", action="store_true", help="Continuously refresh a compact terminal dashboard (now/relays).")
    parser.add_argument("--interval", type=int, default=30, help="Refresh interval in seconds for --watch (min 5).")
    args = parser.parse_args()
    cmd = args.command
    if args.watch and cmd in ("now", "relays"):
        interval = max(5, int(args.interval or 30))
        try:
            while True:
                doc = report(lang=args.lang) if cmd == "now" else relays_report(lang=args.lang)
                sys.stdout.write("\033[2J\033[H" + format_watch_frame(doc, lang=args.lang, mode=cmd) + "\n")
                sys.stdout.flush()
                time.sleep(interval)
        except KeyboardInterrupt:
            raise SystemExit(0)
    if cmd == "doctor":
        data = doctor(lang=args.lang)
    elif cmd == "relays":
        data = relays_report(lang=args.lang)
    elif cmd == "relay-probe":
        data = relay_probe(args.url, protocol=args.protocol, env_name=args.env, user_id=args.user_id, lang=args.lang)
    elif cmd == "export-diagnostics":
        data = export_diagnostics()
    elif cmd == "now":
        data = report(lang=args.lang)
    else:
        data = summary(cmd)
    print(json.dumps(data, ensure_ascii=False, indent=2))
    if cmd == "doctor" and args.strict:
        healthy = (
            data.get("service") == "ok"
            and not data.get("stale")
            and not data.get("staleFallback")
        )
        raise SystemExit(0 if healthy else 1)
