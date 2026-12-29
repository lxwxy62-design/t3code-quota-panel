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
import re
import socket
import subprocess
import sys
import threading
import time
import urllib.parse
import urllib.request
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


def _fmt_num(val: float) -> str:
    if not math.isfinite(val) or val < 0:
        return "0"
    if abs(val - round(val)) < 0.05:
        return str(int(round(val)))
    return f"{val:.1f}"


def _resolve_env_value(name: str) -> str:
    key = str(name or "").strip()
    if not key:
        return ""
    val = os.environ.get(key)
    if val:
        return val.strip()
    if sys.platform == "win32":
        try:
            import winreg
            for hive, sub in (
                (winreg.HKEY_CURRENT_USER, r"Environment"),
                (winreg.HKEY_LOCAL_MACHINE, r"SYSTEM\CurrentControlSet\Control\Session Manager\Environment"),
            ):
                try:
                    with winreg.OpenKey(hive, sub) as reg:
                        rval, _ = winreg.QueryValueEx(reg, key)
                        if isinstance(rval, str) and rval.strip():
                            return rval.strip()
                except OSError:
                    continue
        except Exception:
            pass
    creds_path = Path.home() / ".dsh" / ".credentials.yaml"
    if creds_path.is_file():
        try:
            import yaml  # type: ignore
            raw = yaml.safe_load(creds_path.read_text(encoding="utf-8-sig")) or {}
            ref_val = (raw.get("refs") or {}).get(key)
            if isinstance(ref_val, str) and ref_val.strip():
                return ref_val.strip()
        except Exception:
            pass
    return ""


def _is_safe_relay_url(url: str) -> bool:
    try:
        parsed = urllib.parse.urlparse(str(url or "").strip())
    except Exception:
        return False
    if parsed.scheme == "https" and bool(parsed.hostname):
        return True
    if parsed.scheme == "http" and (parsed.hostname or "").lower() in ("127.0.0.1", "localhost", "::1"):
        return True
    return False


class _NoRedirectHandler(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise urllib.error.HTTPError(req.full_url, code, "redirect blocked", headers, fp)


def _parse_relay_balance(slug: str, label: str, payload) -> list[dict] | None:
    if not isinstance(payload, dict) or payload.get("code") is False:
        return None
    data = payload.get("data")
    if not isinstance(data, dict):
        return None
    try:
        granted = float(data.get("total_granted") or 0)
        used = float(data.get("total_used") or 0)
        avail = float(data.get("total_available") or 0)
    except (TypeError, ValueError):
        return None
    if not (math.isfinite(granted) and math.isfinite(used) and math.isfinite(avail)):
        return None
    if granted < 0 or used < 0 or avail < 0:
        return None
    is_pool = (bool(data.get("pool_available")) and used == 0 and granted == avail) or (granted == 0 and avail > 0)
    if is_pool:
        used_pct = 0.0 if avail > 0 else 100.0
        return [_make_window(f"relay_{slug}_bal", "other", f"余额 {_fmt_num(avail)}", used_pct)]
    if granted > 0:
        used_pct = round(min(100.0, max(0.0, used / granted * 100.0)), 1)
        return [_make_window(f"relay_{slug}_quota", "other", f"额度 {_fmt_num(avail)}/{_fmt_num(granted)}", used_pct)]
    return None


def _discover_dsh_relays() -> list[dict]:
    try:
        import yaml  # type: ignore
    except Exception:
        return []
    dsh_dir = Path.home() / ".dsh" / "profiles"
    cfg_path = None
    for prof in ("acp", "desktop"):
        cand = dsh_dir / prof / "cordis.patch.yml"
        if cand.is_file():
            cfg_path = cand
            break
    if cfg_path is None:
        return []
    try:
        doc = yaml.safe_load(cfg_path.read_text(encoding="utf-8-sig")) or {}
    except Exception:
        return []
    found: dict[str, dict] = {}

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
                    display = str(pcfg.get("displayName") or pid).strip()
                    label = "WorkBuddy" if "workbuddy" in (pid + " " + display).lower() else display
                    slug = re.sub(r"[^a-z0-9_-]+", "-", pid.lower()).strip("-") or "relay"
                    root_url = re.sub(r"/v1/?$", "", base_url.rstrip("/"))
                    found[slug] = {"slug": slug, "label": label, "root_url": root_url, "token": token}
            for v in node.values():
                walk(v)
        elif isinstance(node, list):
            for x in node:
                walk(x)

    walk(doc)
    return list(found.values())


def _fetch_dsh_relays() -> tuple[list[dict], str]:
    relays_cfg = _discover_dsh_relays()
    if not relays_cfg:
        return [], "none"
    opener = urllib.request.build_opener(_NoRedirectHandler())
    results: list[dict] = []
    errors = 0
    for r in relays_cfg:
        url = r["root_url"] + "/api/usage/token/"
        req = urllib.request.Request(url, headers={"Authorization": "Bearer " + r["token"], "Accept": "application/json"})
        try:
            with opener.open(req, timeout=4) as resp:
                if resp.status != 200:
                    errors += 1
                    continue
                payload = json.loads(resp.read().decode("utf-8", "replace"))
            wins = _parse_relay_balance(r["slug"], r["label"], payload)
            if wins:
                results.append({"slug": r["slug"], "label": r["label"], "windows": wins})
            else:
                errors += 1
        except Exception:
            errors += 1
            continue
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


def _build_payload(dsh_wins: list[dict] | None, agy_wins: list[dict], codex_wins: list[dict], relays: list[dict] | None = None) -> dict:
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

    for relay in (relays or []):
        slug = str(relay.get("slug") or "").strip()
        label = str(relay.get("label") or slug).strip()
        wins = relay.get("windows") or []
        if slug and wins:
            accounts.append({
                "id": f"dsh-relay-{slug}",
                "label": f"DSH · {label}",
                "providerInstanceId": "dsh-acp",
                "windows": wins,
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
    relays,rres=_fetch_dsh_relays()
    sources=[k for k,w in (("dsh-go",dsh),("antigravity",ag),("codex",cx)) if w]
    sources.extend(f"relay:{r['slug']}" for r in relays)
    body=json.dumps(_build_payload(dsh,ag,cx,relays),ensure_ascii=False,allow_nan=False).encode("utf-8") if sources else None
    with _cache_lock:
        _cached_body=body
        _cached_sources=sources
    _idle=min(5,_idle+1) if body==_last_signature else 0
    _last_signature=body
    _delay=(60 if _idle<2 else 120 if _idle<5 else 300) if sources else 60
    if tres=="ok" and not (ag and cx): tres="partial_native"
    result="ok" if dres==tres=="ok" else f"{dres}|{tres}"
    if rres not in ("ok","none"): result+=f"|relay_{rres}"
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
