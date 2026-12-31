"""Non-blocking local T3 HTTP quota source aggregating DSH Go + Antigravity + Codex.

Serves cached JSON from memory only so requests never deadlock against `t3 usage limits`.
A background thread refreshes at adaptive intervals with CREATE_NO_WINDOW (zero focus steal).
"""
from __future__ import annotations

import json
import math
import hashlib
from concurrent.futures import ThreadPoolExecutor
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
STALE_TTL_SEC = 1800
_LOCALAPPDATA = Path(os.environ.get("LOCALAPPDATA") or (Path.home() / ".local" / "share"))
CREATE_NO_WINDOW = 0x08000000 if sys.platform == "win32" else 0

DSH_QUOTA_CANDIDATES = [
    Path.home() / ".dsh" / "skills" / "dsh-go-quota" / "scripts",
    Path.home() / ".agents" / "skills" / "dsh-go-quota" / "scripts",
]

T3X_HOME = _LOCALAPPDATA / "Programs" / "T3 Code Extensions"
T3X_EXE = T3X_HOME / "T3 Code Extensions.exe"
T3X_BIN_MJS = T3X_HOME / "resources/server.asar/apps/server/dist/bin.mjs"
T3_HOME = _LOCALAPPDATA / "Programs" / "t3code"
T3_EXE = T3_HOME / "T3 Code (Beta).exe"
T3_BIN_MJS = T3_HOME / "resources/server.asar/apps/server/dist/bin.mjs"
T3_CMD = Path.home() / ".t3" / "bin" / "t3.cmd"

_CARRIER_LABELS = {
    "dsh": "DSH",
    "claude": "Claude",
    "claudeagent": "Claude",
    "opencode": "OpenCode",
    "codex": "Codex",
    "antigravity": "Antigravity",
    "cursor": "Grok Build",
    "grok": "Grok",
    "pi": "Pi",
    "gemini": "Gemini CLI",
    "muse": "Muse",
    "kiro": "Kiro",
    "githubcopilot": "Copilot",
    "balances": "余额",
    "fx": "fx",
}

_FORBIDDEN_HEADER_NAMES = frozenset({
    "host",
    "authorization",
    "cookie",
    "proxy-authorization",
    "content-length",
    "transfer-encoding",
    "connection",
})


def _safe_read_json(path: Path, default):
    for candidate in (path, path.with_name(path.name + ".bak")):
        try:
            if not candidate.is_file():
                continue
            raw = candidate.read_text(encoding="utf-8-sig")
            return json.loads(raw)
        except (OSError, ValueError):
            continue
    return default


def _atomic_write_json(path: Path, obj, *, compact: bool = False, backup: bool = True) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(obj, separators=(",", ":") if compact else None, ensure_ascii=False)
    tmp = path.with_name(f".{path.name}.{os.getpid()}.{threading.get_ident()}.tmp")
    try:
        tmp.write_text(text, encoding="utf-8")
        if backup and path.name not in ("route", "secrets.json"):
            try:
                if path.is_file() and path.stat().st_size > 0:
                    bak = path.with_name(path.name + ".bak")
                    bak_tmp = path.with_name(f".{path.name}.{os.getpid()}.{threading.get_ident()}.bak.tmp")
                    try:
                        bak_tmp.write_bytes(path.read_bytes())
                        bak_tmp.replace(bak)
                    finally:
                        if bak_tmp.exists():
                            try:
                                bak_tmp.unlink()
                            except OSError:
                                pass
            except OSError:
                pass
        last_exc = None
        for attempt in range(3):
            try:
                tmp.replace(path)
                return
            except OSError as exc:
                last_exc = exc
                if attempt < 2:
                    time.sleep(0.05)
        if last_exc is not None:
            raise last_exc
    finally:
        try:
            if tmp.exists():
                tmp.unlink()
        except OSError:
            pass


def _ensure_private_perms(path: Path) -> None:
    """Restrict sensitive local files to owner read/write (0600) on POSIX."""
    if sys.platform == "win32":
        return
    try:
        if path.exists():
            os.chmod(path, 0o600)
    except OSError:
        pass


def _resolve_t3_install():
    if T3X_EXE.is_file():
        return T3X_EXE, T3X_BIN_MJS, T3X_HOME / "resources/server.asar", "t3x"
    if T3_EXE.is_file():
        return T3_EXE, T3_BIN_MJS, T3_HOME / "resources/server.asar", "stock"
    return None, None, None, "cmd" if T3_CMD.is_file() else "missing"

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


def _is_safe_rel_path(path_str: str) -> bool:
    s = str(path_str or "").strip()
    if not s or len(s) > 160 or not s.startswith("/"):
        return False
    if ".." in s or "://" in s or "\r" in s or "\n" in s or "\x00" in s:
        return False
    return True


def _sanitize_custom_headers(raw_headers) -> dict[str, str]:
    out: dict[str, str] = {}
    if not isinstance(raw_headers, dict):
        return out
    for k, v in raw_headers.items():
        ks = str(k or "").strip()
        vs = str(v or "").strip()
        if not ks or not vs or len(ks) > 64 or len(vs) > 256:
            continue
        if not re.fullmatch(r"[A-Za-z0-9-]+", ks):
            continue
        if "\r" in vs or "\n" in vs or ks.lower() in _FORBIDDEN_HEADER_NAMES:
            continue
        out[ks] = vs
    return out


def _load_collector_config() -> dict:
    raw = _safe_read_json(ROOT / "config.json", {})
    cfg = {"copilotProbe": True}
    if isinstance(raw, dict):
        if isinstance(raw.get("copilotProbe"), bool):
            cfg["copilotProbe"] = raw["copilotProbe"]
    return cfg


def _dpapi_protect(plain: str) -> str:
    """Protect a secret string with Windows DPAPI (CurrentUser scope); passthrough elsewhere."""
    if sys.platform != "win32":
        return str(plain or "")
    import base64
    import ctypes
    from ctypes import wintypes

    class _DATA_BLOB(ctypes.Structure):
        _fields_ = [("cbData", wintypes.DWORD), ("pbData", ctypes.POINTER(ctypes.c_char))]

    crypt32 = ctypes.windll.crypt32
    kernel32 = ctypes.windll.kernel32
    crypt32.CryptProtectData.argtypes = [ctypes.POINTER(_DATA_BLOB), wintypes.LPCWSTR, ctypes.POINTER(_DATA_BLOB), ctypes.c_void_p, ctypes.c_void_p, wintypes.DWORD, ctypes.POINTER(_DATA_BLOB)]
    crypt32.CryptProtectData.restype = wintypes.BOOL
    kernel32.LocalFree.argtypes = [ctypes.c_void_p]
    kernel32.LocalFree.restype = ctypes.c_void_p

    raw = str(plain or "").encode("utf-8")
    buf = ctypes.create_string_buffer(raw, len(raw))
    in_blob = _DATA_BLOB(len(raw), ctypes.cast(buf, ctypes.POINTER(ctypes.c_char)))
    out_blob = _DATA_BLOB()
    if not crypt32.CryptProtectData(ctypes.byref(in_blob), None, None, None, None, 0x01, ctypes.byref(out_blob)):
        raise OSError("CryptProtectData failed")
    try:
        enc = ctypes.string_at(out_blob.pbData, out_blob.cbData)
    finally:
        kernel32.LocalFree(out_blob.pbData)
    return "dpapi:" + base64.b64encode(enc).decode("ascii")


def _dpapi_unprotect(val: str) -> str:
    """Decrypt a 'dpapi:<base64>' string using Windows DPAPI (CurrentUser scope)."""
    s = str(val or "")
    if not s.startswith("dpapi:"):
        return s
    if sys.platform != "win32":
        return ""
    import base64
    import ctypes
    from ctypes import wintypes

    class _DATA_BLOB(ctypes.Structure):
        _fields_ = [("cbData", wintypes.DWORD), ("pbData", ctypes.POINTER(ctypes.c_char))]

    crypt32 = ctypes.windll.crypt32
    kernel32 = ctypes.windll.kernel32
    crypt32.CryptUnprotectData.argtypes = [ctypes.POINTER(_DATA_BLOB), ctypes.POINTER(wintypes.LPWSTR), ctypes.POINTER(_DATA_BLOB), ctypes.c_void_p, ctypes.c_void_p, wintypes.DWORD, ctypes.POINTER(_DATA_BLOB)]
    crypt32.CryptUnprotectData.restype = wintypes.BOOL
    kernel32.LocalFree.argtypes = [ctypes.c_void_p]
    kernel32.LocalFree.restype = ctypes.c_void_p

    raw = base64.b64decode(s[6:])
    buf = ctypes.create_string_buffer(raw, len(raw))
    in_blob = _DATA_BLOB(len(raw), ctypes.cast(buf, ctypes.POINTER(ctypes.c_char)))
    out_blob = _DATA_BLOB()
    if not crypt32.CryptUnprotectData(ctypes.byref(in_blob), None, None, None, None, 0x01, ctypes.byref(out_blob)):
        return ""
    try:
        dec = ctypes.string_at(out_blob.pbData, out_blob.cbData)
    finally:
        kernel32.LocalFree(out_blob.pbData)
    return dec.decode("utf-8", "replace").strip()


def _local_day_key(ts: float | int) -> str:
    """Return YYYY-MM-DD in the host's local timezone."""
    return datetime.fromtimestamp(ts).astimezone().strftime("%Y-%m-%d")


def _unprotect_keychain(ref: str) -> str:
    """Read a secret from macOS Keychain; silent empty string when unavailable."""
    if sys.platform != "darwin" or not ref:
        return ""
    try:
        proc = subprocess.run(
            ["security", "find-generic-password", "-s", "t3-quota-panel", "-a", ref, "-w"],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=4,
        )
        return proc.stdout.strip() if proc.returncode == 0 else ""
    except Exception:
        return ""


def _unprotect_libsecret(ref: str) -> str:
    """Read a secret from Linux Secret Service (secret-tool); silent empty string when unavailable."""
    if not sys.platform.startswith("linux") or not ref:
        return ""
    try:
        proc = subprocess.run(
            ["secret-tool", "lookup", "service", "t3-quota-panel", "key", ref],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=4,
        )
        return proc.stdout.strip() if proc.returncode == 0 else ""
    except Exception:
        return ""


def _resolve_secret(env_name: str = "", secret_ref: str = "") -> str:
    env_val = _resolve_env_value(env_name) if env_name else ""
    if env_val:
        return env_val
    ref = str(secret_ref or "").strip()
    if not ref:
        return ""
    secrets_path = ROOT / "secrets.json"
    store = _safe_read_json(secrets_path, {})
    if isinstance(store, dict):
        val = store.get(ref)
        if isinstance(val, str) and val.strip():
            raw = val.strip()
            if raw.startswith("dpapi:"):
                try:
                    return _dpapi_unprotect(raw)
                except Exception:
                    return ""
            if raw.startswith("keychain:"):
                return _unprotect_keychain(raw[9:].strip() or ref)
            if raw.startswith("libsecret:"):
                return _unprotect_libsecret(raw[10:].strip() or ref)
            return raw
    return ""


class _NoRedirectHandler(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise urllib.error.HTTPError(req.full_url, code, "redirect blocked", headers, fp)
