"""Loopback-only HTTP server, manual refresh throttling, and startup file repair."""
from __future__ import annotations

import json
import socket
import time
import urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from .storage import PORT, ROOT, _atomic_write_json, _cache_lock, _load_dsh_query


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
