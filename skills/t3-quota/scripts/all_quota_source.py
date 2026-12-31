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
import urllib.error
from datetime import datetime, timezone

PROTOCOL_SPECS = {'knownProtocols': ['auto',
                    'oneapi',
                    'newapi',
                    'newapi-user',
                    'workbuddy',
                    'openrouter',
                    'deepseek',
                    'siliconflow',
                    'moonshot',
                    'kimi',
                    'glm',
                    'zhipu',
                    'minimax',
                    'qwen',
                    'dashscope',
                    'litellm',
                    'openai_org',
                    'anthropic_org',
                    'openai_billing',
                    'veloera',
                    'sub2api',
                    'onehub',
                    'donehub',
                    'credits',
                    'custom',
                    'budget'],
 'aliases': {'moonshot': 'kimi',
             'zhipu': 'glm',
             'dashscope': 'qwen',
             'veloera': 'credits',
             'sub2api': 'credits',
             'onehub': 'oneapi',
             'donehub': 'oneapi'},
 'hostRules': [['openrouter.ai', 'openrouter'],
               ['api.openai.com', 'openai_org'],
               ['api.anthropic.com', 'anthropic_org'],
               ['api.deepseek.com', 'deepseek'],
               ['siliconflow.', 'siliconflow'],
               ['moonshot.', 'kimi'],
               ['bigmodel.cn', 'glm'],
               ['api.minimax.', 'minimax'],
               ['minimaxi.', 'minimax'],
               ['dashscope.', 'qwen']],
 'statusPriority': {'401': 4, '403': 3, '429': 2, '404': 1},
 'endpoints': {'newapi-user': [['/api/user/self', 'newapi-user']],
               'openrouter': [['/api/v1/credits', 'openrouter'],
                              ['/api/v1/auth/key', 'openrouter_key']],
               'deepseek': [['/user/balance', 'deepseek']],
               'siliconflow': [['/v1/user/info', 'siliconflow']],
               'kimi': [['/v1/users/me/balance', 'kimi']],
               'glm': [['/api/monitor/usage/quota/limit', 'glm'],
                       ['/api/paas/v4/account/balance', 'glm'],
                       ['/v1/credits', 'credits']],
               'qwen': [['/v1/credits', 'qwen'], ['/api/v1/credits', 'qwen']],
               'minimax': [['/v1/api/openplatform/coding_plan/remains', 'minimax'],
                           ['/v1/credits', 'credits']],
               'litellm': [['/key/info', 'litellm']],
               'openai_org': [['/v1/organization/costs', 'openai_org']],
               'anthropic_org': [['/v1/organizations/cost_report', 'anthropic_org']],
               'openai_billing': [['/dashboard/billing/credit_grants', 'openai_billing']],
               'credits': [['/v1/credits', 'credits'], ['/api/v1/credits', 'credits']],
               'oneapi': [['/api/usage/token/', 'oneapi']],
               'newapi': [['/api/usage/token/', 'newapi']],
               'workbuddy': [['/api/usage/token/', 'workbuddy']],
               'auto': [['/api/usage/token/', 'oneapi'],
                        ['/v1/credits', 'credits'],
                        ['/api/v1/credits', 'credits'],
                        ['/key/info', 'litellm'],
                        ['/dashboard/billing/credit_grants', 'openai_billing']]}}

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


_GENERIC_RELAY_IDS = {
    "relay", "custom", "default", "oneapi", "newapi", "openai", "openai-compat",
    "provider", "local", "api", "node", "channel", "upstream", "gateway", "gw", "main",
}
_GENERIC_SUBDOMAINS = {
    "api", "www", "gateway", "gw", "llm", "ai", "chat", "v1", "openai",
    "oneapi", "newapi", "relay", "one", "app", "service", "srv",
}
_KNOWN_HOST_LABELS = (
    ("openrouter.ai", "OpenRouter"),
    ("api.deepseek.com", "DeepSeek"),
    ("siliconflow.", "SiliconFlow"),
    ("moonshot.", "Kimi"),
    ("open.bigmodel.cn", "GLM"),
    ("api.minimax.", "MiniMax"),
    ("minimax.chat", "MiniMax"),
    ("dashscope.aliyuncs.com", "Qwen"),
)


def _normalize_relay_tag(kind: str = "", tag: str = "") -> str:
    """Normalize source tag to the clean 2-tag relay taxonomy: '订阅' or '中转'."""
    for raw in (tag, kind):
        low = str(raw or "").strip().lower()
        if low in ("subscription", "sub", "订阅"):
            return "订阅"
    return "中转"


def _extract_domain_label(base_url: str) -> str:
    parsed = urllib.parse.urlparse(str(base_url or "").strip())
    host = (parsed.hostname or "").lower().strip(".")
    if not host:
        return "Relay"
    if host in ("127.0.0.1", "localhost", "::1") or host.startswith("127."):
        return f"本地:{parsed.port}" if parsed.port else "本地"
    for pat, label in _KNOWN_HOST_LABELS:
        if pat in host:
            return label
    parts = [p for p in host.split(".") if p]
    while len(parts) > 1 and parts[0] in _GENERIC_SUBDOMAINS:
        parts.pop(0)
    if len(parts) >= 2:
        # Handle multi-part public suffixes like .com.cn / .co.uk
        if len(parts) >= 3 and parts[-2] in ("com", "net", "org", "co", "ai", "io") and len(parts[-1]) == 2:
            core = parts[-3]
        else:
            core = parts[-2]
    else:
        core = parts[0]
    cleaned = re.sub(r"[-_]+", " ", core).strip()
    return " ".join(w if not w.isascii() else w.capitalize() for w in cleaned.split()) or "Relay"


def _humanize_slug(pid: str) -> str:
    raw = str(pid or "").strip()
    stripped = re.sub(r"[-_]+(local|relay|api)$", "", raw, flags=re.I).strip("-_ ")
    base = stripped or raw
    if not base:
        return "Relay"
    if re.search(r"[\u4e00-\u9fff]", base):
        return re.sub(r"\s+", " ", base)[:36].strip()
    words = [w for w in re.split(r"[-_\s]+", base) if w]
    out = []
    for w in words:
        lw = w.lower()
        if lw == "workbuddy":
            out.append("WorkBuddy")
        elif lw == "openrouter":
            out.append("OpenRouter")
        elif lw == "siliconflow":
            out.append("SiliconFlow")
        elif lw == "deepseek":
            out.append("DeepSeek")
        elif lw == "codebuddy":
            out.append("CodeBuddy")
        elif lw == "opencode":
            out.append("OpenCode")
        elif lw == "minimax":
            out.append("MiniMax")
        elif lw in ("glm", "api", "gpt", "ai", "llm"):
            out.append(lw.upper())
        elif w.isascii():
            out.append(w.capitalize())
        else:
            out.append(w)
    return (" ".join(out) or "Relay")[:36].strip()


def _is_generic_relay_id(pid: str) -> bool:
    s = str(pid or "").strip().lower()
    if not s:
        return True
    base = re.sub(r"[-_\s]*\d+$", "", s).strip("-_ ")
    return s in _GENERIC_RELAY_IDS or base in _GENERIC_RELAY_IDS


def _nice_relay_label(pid: str, display: str, base_url: str) -> str:
    """4-tier relay label resolver:
    1) Explicit custom display/label distinct from pid (never clobbered by brand sniffing).
    2) Exact known slug/host normalization (workbuddy-local -> WorkBuddy, openrouter.ai -> OpenRouter, etc.).
    3) Humanized meaningful pid (stripping -local/-relay/-api noise, keeping suffixes like WorkBuddy 2).
    4) Domain extraction fallback from baseURL when pid is generic (e.g. relay-1 -> Foxcode, loopback -> 本地:7865).
    """
    pid_s = str(pid or "").strip()
    disp_s = re.sub(r"\s+", " ", str(display or "")).strip()
    pid_low = pid_s.lower()
    disp_low = disp_s.lower()

    # Clean redundant default WorkBuddy local-site suffix while keeping custom names like "WorkBuddy 2号"
    if pid_low in ("workbuddy", "workbuddy-local") and disp_s and re.fullmatch(r"workbuddy(?:\s*(?:本地站点|本地|local))?", disp_s, re.I):
        return "WorkBuddy"

    # Tier 1: user gave a distinct custom displayName / label — preserve verbatim!
    if disp_s and disp_low != pid_low:
        return disp_s[:36].strip()

    # Tier 2: exact well-known slug
    if pid_low in ("workbuddy", "workbuddy-local"):
        return "WorkBuddy"
    if pid_low in ("opencode", "opencode-go"):
        return "OpenCode Go"
    if pid_low == "openrouter":
        return "OpenRouter"
    if pid_low == "siliconflow":
        return "SiliconFlow"
    if pid_low in ("moonshot", "kimi"):
        return "Kimi"
    if pid_low == "deepseek":
        return "DeepSeek"

    # Tier 3: meaningful non-generic pid (keeps CJK and suffixes like workbuddy-2 -> WorkBuddy 2)
    if pid_s and not _is_generic_relay_id(pid_s):
        return _humanize_slug(pid_s)

    # Tier 4: known host or domain extraction from baseURL
    return _extract_domain_label(base_url)[:36].strip()


def _disambiguate_relay_labels(relays: list[dict]) -> list[dict]:
    """Ensure no two relays share the same case-insensitive display label."""
    groups: dict[str, list[dict]] = {}
    for r in relays:
        key = str(r.get("label") or "").strip().lower()
        groups.setdefault(key, []).append(r)
    for key, items in groups.items():
        if len(items) < 2:
            continue
        used: set[str] = set()
        # Try distinct domain/port hints first
        hints = [_extract_domain_label(r.get("root_url") or "") for r in items]
        distinct_hints = len({h.lower() for h in hints}) == len(items)
        for idx, (r, hint) in enumerate(zip(items, hints), 1):
            base = str(r.get("label") or "Relay").strip()
            if distinct_hints and hint.lower() != base.lower():
                candidate = f"{base} ({hint})"
            else:
                slug = str(r.get("slug") or "")
                tail_m = re.search(r"[-_]?([a-z0-9]+)$", slug)
                tail = tail_m.group(1) if tail_m else str(idx)
                candidate = f"{base} ({tail})" if tail.lower() not in base.lower() else f"{base} #{idx}"
            if candidate.lower() in used:
                candidate = f"{base} #{idx}"
            used.add(candidate.lower())
            r["label"] = candidate[:40].strip()
    return relays


def _load_user_relays() -> list[dict]:
    """Load optional ~/.t3/dsh-go-quota/relays.json (env-var refs or secretRef only; plaintext apiKey is ignored)."""
    cfg_path = ROOT / "relays.json"
    if not cfg_path.is_file():
        return []
    try:
        raw = json.loads(cfg_path.read_text(encoding="utf-8-sig"))
    except Exception:
        return []
    items = raw.get("relays") if isinstance(raw, dict) else raw
    if not isinstance(items, list):
        return []
    out: list[dict] = []
    for item in items:
        if not isinstance(item, dict):
            continue
        rid = str(item.get("id") or item.get("slug") or item.get("label") or "").strip()
        proto_hint = str(item.get("protocol") or "").strip().lower()
        if proto_hint == "budget":
            continue
        base_url = str(item.get("baseURL") or item.get("baseUrl") or item.get("url") or "").strip()
        env_name = str(item.get("apiKeyEnv") or "").strip()
        secret_ref = str(item.get("secretRef") or "").strip()
        if not rid or not base_url or (not env_name and not secret_ref) or not _is_safe_relay_url(base_url):
            continue
        token = _resolve_secret(env_name, secret_ref)
        if not token:
            continue
        slug = re.sub(r"[^a-z0-9_-]+", "-", rid.lower()).strip("-") or "relay"
        label = _nice_relay_label(rid, str(item.get("label") or ""), base_url)
        root_url = re.sub(r"/v1/?$", "", base_url.rstrip("/"))
        proto = _infer_relay_protocol(base_url, str(item.get("protocol") or ""))
        carrier = str(item.get("carrier") or "dsh").strip().lower() or "dsh"
        tag = _normalize_relay_tag(str(item.get("kind") or ""), str(item.get("tag") or ""))
        entry: dict = {
            "slug": slug,
            "label": label,
            "root_url": root_url,
            "token": token,
            "protocol": proto,
            "carrier": carrier,
            "tag": tag,
        }
        if item.get("userId") is not None and str(item.get("userId")).strip():
            entry["userId"] = str(item.get("userId")).strip()
        user_hdr = str(item.get("userIdHeader") or "New-Api-User").strip()
        if user_hdr and re.fullmatch(r"[A-Za-z0-9-]+", user_hdr):
            entry["userIdHeader"] = user_hdr
        if item.get("quotaPerUnit") is not None:
            entry["quotaPerUnit"] = item.get("quotaPerUnit")
        if item.get("unit") is not None:
            entry["unit"] = str(item.get("unit"))
        endpoint = str(item.get("endpoint") or "").strip()
        if endpoint and _is_safe_rel_path(endpoint):
            entry["endpoint"] = endpoint
        for k in ("balancePath", "totalPath", "usedPath"):
            if item.get(k):
                entry[k] = str(item.get(k)).strip()
        if item.get("divisor") is not None:
            entry["divisor"] = item.get("divisor")
        hdrs = _sanitize_custom_headers(item.get("headers"))
        if hdrs:
            entry["headers"] = hdrs
        for k in ("warnBelow", "hotBelow"):
            if item.get(k) is not None:
                entry[k] = item.get(k)
        out.append(entry)
    return out


def _discover_dsh_relays() -> list[dict]:
    found: dict[str, dict] = {}
    try:
        import yaml  # type: ignore
    except Exception:
        yaml = None
    dsh_dir = Path.home() / ".dsh" / "profiles"
    if yaml is not None:
        # Merge desktop first, then acp overrides same slug, then relays.json overrides both.
        for prof in ("desktop", "acp"):
            cfg_path = dsh_dir / prof / "cordis.patch.yml"
            if not cfg_path.is_file():
                continue
            try:
                doc = yaml.safe_load(cfg_path.read_text(encoding="utf-8-sig")) or {}
            except Exception:
                continue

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
                            display = str(pcfg.get("displayName") or "").strip()
                            label = _nice_relay_label(pid, display, base_url)
                            slug = re.sub(r"[^a-z0-9_-]+", "-", pid.lower()).strip("-") or "relay"
                            root_url = re.sub(r"/v1/?$", "", base_url.rstrip("/"))
                            proto = _infer_relay_protocol(base_url, str(pcfg.get("protocol") or ""))
                            tag = _normalize_relay_tag(str(pcfg.get("kind") or ""), str(pcfg.get("tag") or ""))
                            found[slug] = {
                                "slug": slug,
                                "label": label,
                                "root_url": root_url,
                                "token": token,
                                "protocol": proto,
                                "carrier": "dsh",
                                "tag": tag,
                            }
                    for v in node.values():
                        walk(v)
                elif isinstance(node, list):
                    for x in node:
                        walk(x)

            walk(doc)
    for item in _load_user_relays():
        found[item["slug"]] = item
    return _disambiguate_relay_labels(list(found.values()))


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


def _maybe_manual_refresh() -> bool:
    global _last_manual_refresh
    with _manual_refresh_lock:
        now_mono = time.monotonic()
        if _last_manual_refresh > 0.0 and (now_mono - _last_manual_refresh) < MANUAL_REFRESH_COOLDOWN_SEC:
            return False
        _last_manual_refresh = now_mono
    try:
        _refresh_once(_load_dsh_query(), force_relays=True)
    except Exception as exc:
        try:
            _write_status("manual_" + type(exc).__name__, _cached_sources)
        except OSError:
            pass
        return False
    return True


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
            payload = b"{}"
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
