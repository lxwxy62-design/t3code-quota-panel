"""Non-blocking local T3 HTTP quota source aggregating DSH Go + Antigravity + Codex.

Serves cached JSON from memory only so requests never deadlock against `t3 usage limits`.
A background thread refreshes at adaptive intervals with CREATE_NO_WINDOW (zero focus steal).
"""
from __future__ import annotations

import json
import math
import hashlib
from datetime import datetime
import os
import socket
import subprocess
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path.home() / ".t3" / "dsh-go-quota"
PORT = 48673
ROUTE = None  # Loaded only by the loopback server at startup.
REFRESH_OK_SEC = 60
CREATE_NO_WINDOW = 0x08000000

DSH_QUOTA_CANDIDATES = [
    Path.home() / ".dsh" / "skills" / "dsh-go-quota" / "scripts",
    Path.home() / ".agents" / "skills" / "dsh-go-quota" / "scripts",
]

T3_HOME = Path(os.environ["LOCALAPPDATA"]) / "Programs" / "t3code"
T3_EXE = T3_HOME / "T3 Code (Beta).exe"
T3_BIN_MJS = T3_HOME / "resources/server.asar/apps/server/dist/bin.mjs"
T3_CMD = Path.home() / ".t3" / "bin" / "t3.cmd"

_cache_lock = threading.Lock()
_cached_body: bytes | None = None
_cached_sources: list[str] = []
_last_dsh_detail = ""
_last_dsh_attempts = 1


def _clean_detail(text) -> str:
    return str(text or "").replace("\r", " ").replace("\n", " ").strip()[:180]


def _load_dsh_query():
    for d in DSH_QUOTA_CANDIDATES:
        if (d / "quota.py").is_file():
            s = str(d)
            if s not in sys.path:
                sys.path.insert(0, s)
            import quota  # type: ignore

            return quota.query
    return None


def _norm_pct(val):
    if type(val) not in (int,float) or not math.isfinite(val) or val<0:
        return None
    return min(val,100)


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
    cmd: list[str]
    if T3_EXE.is_file():
        env["ELECTRON_RUN_AS_NODE"] = "1"
        env["T3CODE_DESKTOP_CLI_LAUNCHER"] = "1"
        cmd = [str(T3_EXE), str(T3_BIN_MJS), "usage", "limits"]
    elif T3_CMD.is_file():
        cmd = [str(T3_CMD), "usage", "limits"]
    else:
        return [], [], "missing_t3_cli"

    try:
        proc = subprocess.run(
            cmd,
            env=env,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=10,
            creationflags=CREATE_NO_WINDOW,
        )
    except Exception as exc:
        return [], [], f"t3_err:{type(exc).__name__}"

    if proc.returncode != 0 or not proc.stdout.strip():
        return [], [], f"t3_rc:{proc.returncode}"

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
        if limits.get("unavailable") or any(not isinstance(w,dict) or _norm_pct(w.get("usedPercent")) is None for w in windows):
            continue
        if windows and isinstance(drv,str) and "@" not in drv:
            _native_samples.setdefault(drv, (limits.get("checkedAt"),windows))
        if drv == "antigravity" and not agy_wins:
            for w in windows:
                if not isinstance(w, dict):
                    continue
                wid = str(w.get("id") or "")
                pct = _norm_pct(w.get("usedPercent"))
                if wid == "gemini-5h":
                    agy_wins.append(_make_window("agy_5h", "session", "5 小时", pct, w.get("resetsAt")))
                elif wid == "gemini-weekly":
                    agy_wins.append(_make_window("agy_weekly", "weekly", "每周", pct, w.get("resetsAt")))
                elif wid == "3p-5h" and pct > 0:
                    agy_wins.append(_make_window("agy_3p_5h", "session", "Claude/GPT 5h", pct, w.get("resetsAt")))
                elif wid == "3p-weekly" and pct > 0:
                    agy_wins.append(_make_window("agy_3p_weekly", "weekly", "Claude/GPT 周", pct, w.get("resetsAt")))
        elif drv == "codex" and not codex_wins:
            for w in windows:
                if not isinstance(w, dict):
                    continue
                wid = str(w.get("id") or "primary")
                kind = str(w.get("kind") or "other")
                lbl = "每周" if kind == "weekly" else ("5 小时" if kind == "session" and w.get("windowDurationMins")==300 else str(w.get("label") or kind))
                codex_wins.append(_make_window(f"codex_{wid}", kind, lbl, w.get("usedPercent"), w.get("resetsAt")))

    return agy_wins, codex_wins, "ok"


def _build_payload(dsh_wins: list[dict] | None, agy_wins: list[dict], codex_wins: list[dict]) -> dict:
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

    return {"version": 1, "accounts": accounts}


_native_samples = {}
_last_signature = None
_idle = 0
_compat = {}
_last_stat = None
_delay = REFRESH_OK_SEC

def compatibility():
    global _last_stat, _compat
    path=T3_HOME/"resources/server.asar"
    manifest=ROOT/"version.json"
    stat=(path.stat().st_mtime_ns,path.stat().st_size,manifest.stat().st_mtime_ns)
    if stat != _last_stat:
        actual=hashlib.sha256(path.read_bytes()).hexdigest()
        known=json.loads(manifest.read_text(encoding="utf8"))
        _compat={"version":actual[:12],"compatibility":"installed" if actual==known["installed"] else
                 "original" if actual==known["stock"] else "upgrade_needs_check"}
        _last_stat=stat
    return _compat

def history(now, dsh):
    # Only provider ids, window ids, percentages and sample/reset times. No account data.
    samples={}
    for driver,(stamp,windows) in _native_samples.items():
        try: checked=int(datetime.fromisoformat(stamp.replace("Z","+00:00")).timestamp())
        except (AttributeError,TypeError,ValueError): continue
        if not 0<=now-checked<=3600: continue
        samples[driver]=[checked,[[w.get("id") or w.get("kind"),w["usedPercent"],w.get("resetsAt")] for w in windows]]
    if dsh:
        samples["dsh-go"]=[now,[[w["id"],w["usedPercent"],w.get("resetsAt")] for w in dsh]]
    path=ROOT/"samples.json"
    data=json.loads(path.read_text(encoding="utf8")) if path.exists() else []
    data=[r for r in data if now-604800<=r[0]<=now]
    if data and data[-1][0]//300==now//300 and data[-1][1]==samples:
        return
    if data and data[-1][0]//60==now//60:
        data.pop()
    data.append([now,samples])
    tmp=path.with_suffix(".tmp")
    tmp.write_text(json.dumps(data[-10081:],separators=(",",":")),encoding="utf8")
    tmp.replace(path)

def _write_status(result,sources,detail=""):
    now=int(time.time())
    try: info=compatibility()
    except Exception: info={"compatibility":"check_failed"}
    report={"at":now,"result":result,"sources":sources,"nextAt":now+_delay,**info}
    if detail:
        report["detail"]=detail
    if result=="ok" and _last_dsh_attempts>1:
        report["dshAttempts"]=_last_dsh_attempts
    tmp=ROOT/"status.tmp"
    tmp.write_text(json.dumps(report),encoding="utf8")
    tmp.replace(ROOT/"status.json")
    if result!="ok":
        path=ROOT/"failures.log"
        lines=path.read_text().splitlines()[-99:] if path.exists() else []
        path.write_text("\n".join(lines+[json.dumps(report)])+"\n")

def _refresh_once(dsh_query):
    global _cached_body,_cached_sources,_last_signature,_idle,_delay,_native_samples
    _native_samples={}
    dsh,dres=_fetch_dsh_windows(dsh_query)
    ag,cx,tres=_fetch_t3_limits()
    sources=[k for k,w in (("dsh-go",dsh),("antigravity",ag),("codex",cx)) if w]
    body=json.dumps(_build_payload(dsh,ag,cx),ensure_ascii=False,allow_nan=False).encode("utf-8") if sources else None
    with _cache_lock:
        _cached_body=body
        _cached_sources=sources
    _idle=min(5,_idle+1) if body==_last_signature else 0
    _last_signature=body
    _delay=(60 if _idle<2 else 120 if _idle<5 else 300) if sources else 60
    if tres=="ok" and not (ag and cx): tres="partial_native"
    result="ok" if dres==tres=="ok" else f"{dres}|{tres}"
    if dres!="ok" or not sources: _delay=30
    try: history(int(time.time()),dsh)
    except Exception as exc: result+="|history_"+type(exc).__name__
    _write_status(result,sources,_last_dsh_detail if dres!="ok" else "")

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
        if (
            self.headers.get("Host") != f"127.0.0.1:{PORT}"
            or self.path != ROUTE
            or "Origin" in self.headers
            or "Sec-Fetch-Site" in self.headers
        ):
            self.send_error(404)
            return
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
        self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()

    def get_request(self):
        conn, addr = super().get_request()
        conn.settimeout(4)
        return conn, addr


if __name__ == "__main__":
    ROUTE = "/quota/" + (ROOT / "route").read_text(encoding="ascii").strip()
    with LocalServer(("127.0.0.1", PORT), Handler) as server:
        threading.Thread(target=_refresh_loop, daemon=True).start()
        server.serve_forever()
