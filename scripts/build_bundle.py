#!/usr/bin/env python3
"""Zero-dependency deterministic bundler for T3 Quota Panel.

Compiles:
  - src/ui/{stock_adapter.js, normalize.js, icons.js, styles.css, trends.js, panel.js} -> quota.js
  - src/collector/{storage.py, protocols.py, naming.py, service.py} -> all_quota_source.py
  - src/t3x/web/{identity.js, settings.js, host.js} -> t3x-web.js
  - src/t3x/server/{secrets.mjs, probes.mjs, scanner.mjs, self_heal.mjs, index.mjs} -> t3x-server.mjs

Pass --check to verify generated outputs match checked-in root bundles byte-for-byte.
"""
from __future__ import annotations

import argparse
import difflib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def _read_lf(path: Path) -> str:
    return path.read_text(encoding="utf-8").replace("\r\n", "\n").replace("\r", "\n")


def build_quota_js() -> str:
    ui = ROOT / "src" / "ui"
    stock = _read_lf(ui / "stock_adapter.js").strip("\n")
    norm = _read_lf(ui / "normalize.js").strip("\n")
    icons = _read_lf(ui / "icons.js").strip("\n")
    css = _read_lf(ui / "styles.css").strip("\n")
    trends = _read_lf(ui / "trends.js").strip("\n")
    panel = _read_lf(ui / "panel.js").strip("\n")
    css_literal = json.dumps("\n" + css + "\n", ensure_ascii=False)
    parts = [
        stock,
        "",
        norm,
        "",
        icons,
        "",
        f"const JADE_PANEL_CSS = {css_literal};",
        "",
        trends,
        "",
        panel,
        "",
    ]
    return "\n".join(parts)


_DOCSTRING_HDR = (
    '"""Non-blocking local T3 HTTP quota source aggregating DSH Go + Antigravity + Codex.\n'
    "\n"
    "Serves cached JSON from memory only so requests never deadlock against `t3 usage limits`.\n"
    "A background thread refreshes at adaptive intervals with CREATE_NO_WINDOW (zero focus steal).\n"
    '"""\n'
    "from __future__ import annotations\n"
)

_RELATIVE_IMPORT_RE = re.compile(r"^from \.[a-zA-Z0-9_]+ import ")
_MULTILINE_REL_START_RE = re.compile(r"^from \.[a-zA-Z0-9_]+ import \(")


def _strip_collector_header(text: str) -> tuple[list[str], str]:
    """Extract top-level stdlib imports and strip module docstring + relative imports."""
    lines = text.splitlines()
    i = 0
    n = len(lines)
    # Skip optional module docstring
    if i < n and lines[i].startswith('"""'):
        if lines[i].count('"""') >= 2 and len(lines[i]) > 3:
            i += 1
        else:
            i += 1
            while i < n and '"""' not in lines[i]:
                i += 1
            i += 1
    imports: list[str] = []
    body_start = i
    in_rel_paren = False
    while i < n:
        line = lines[i]
        stripped = line.strip()
        if in_rel_paren:
            if ")" in line:
                in_rel_paren = False
            i += 1
            body_start = i
            continue
        if not stripped:
            i += 1
            body_start = i
            continue
        if stripped == "from __future__ import annotations":
            i += 1
            body_start = i
            continue
        if _MULTILINE_REL_START_RE.match(stripped):
            if ")" not in stripped:
                in_rel_paren = True
            i += 1
            body_start = i
            continue
        if _RELATIVE_IMPORT_RE.match(stripped):
            i += 1
            body_start = i
            continue
        if stripped.startswith(("import ", "from ")):
            imports.append(stripped)
            i += 1
            body_start = i
            continue
        break
    return imports, "\n".join(lines[body_start:]).strip("\n")


def build_collector_py() -> str:
    col = ROOT / "src" / "collector"
    order = ["storage.py", "protocols.py", "naming.py", "service.py"]
    seen_imports: set[str] = set()
    merged_imports: list[str] = []
    bodies: list[str] = []
    for fname in order:
        imps, body = _strip_collector_header(_read_lf(col / fname))
        for imp in imps:
            if imp not in seen_imports:
                seen_imports.add(imp)
                merged_imports.append(imp)
        bodies.append(body)
    out = [_DOCSTRING_HDR.rstrip("\n"), ""]
    out.extend(merged_imports)
    out.append("")
    for idx, body in enumerate(bodies):
        if idx > 0:
            out.append("")
        out.append(body)
        out.append("")
    return "\n".join(out)


def _check_or_write(path: Path, expected: str, check: bool) -> bool:
    current = _read_lf(path) if path.is_file() else ""
    if check:
        if current != expected:
            diff = list(
                difflib.unified_diff(
                    current.splitlines(),
                    expected.splitlines(),
                    fromfile=f"{path.name} (disk)",
                    tofile=f"{path.name} (built)",
                    lineterm="",
                )
            )
            print(f"DRIFT DETECTED in {path.name} ({len(diff)} diff lines)", file=sys.stderr)
            for line in diff[:40]:
                print(line, file=sys.stderr)
            return False
        return True
    path.write_text(expected, encoding="utf-8", newline="\n")
    return True


def build_t3x_web_js() -> str:
    web = ROOT / "src" / "t3x" / "web"
    hdr = (
        "// T3 Code Extensions (T3X) wrapper for T3 Quota Panel v1.3.0.\n"
        "// Generated deterministically by scripts/build_bundle.py from src/t3x/web/{identity,settings,host}.js.\n"
        "return (function () {\n"
    )
    parts = [_read_lf(web / name).strip("\n") for name in ("identity.js", "settings.js", "host.js")]
    return hdr + "\n\n".join(parts) + "\n})();\n"


def _strip_esm_module(text: str) -> tuple[list[str], str]:
    """Extract node:* imports, strip relative ./ imports and re-export blocks."""
    imports: list[str] = []
    out_lines: list[str] = []
    in_rel_import = False
    in_reexport = False
    for line in text.splitlines():
        stripped = line.strip()
        if in_rel_import:
            if ";" in stripped or "from " in stripped:
                in_rel_import = False
            continue
        if in_reexport:
            if "}" in stripped:
                in_reexport = False
            continue
        if stripped.startswith("import ") and '"./' in stripped:
            if ";" not in stripped and not stripped.endswith('";'):
                in_rel_import = True
            continue
        if stripped.startswith("import {") and '"./' not in stripped and "from " not in stripped:
            # Multi-line import: peek? In our sources only relative imports span multiple lines.
            in_rel_import = True
            continue
        if stripped.startswith("import ") and '"node:' in stripped:
            imports.append(stripped)
            continue
        if re.match(r"^export\s+\{", stripped):
            if "}" not in stripped:
                in_reexport = True
            continue
        out_lines.append(line)
    return imports, "\n".join(out_lines).strip("\n")


def build_t3x_server_mjs() -> str:
    srv = ROOT / "src" / "t3x" / "server"
    order = ["secrets.mjs", "probes.mjs", "scanner.mjs", "self_heal.mjs", "index.mjs"]
    seen_imports: set[str] = set()
    merged_imports: list[str] = []
    bodies: list[str] = []
    for fname in order:
        imps, body = _strip_esm_module(_read_lf(srv / fname))
        for imp in imps:
            if imp not in seen_imports:
                seen_imports.add(imp)
                merged_imports.append(imp)
        bodies.append(body)
    hdr = [
        "// Read-only + safe relay management T3X background bridge for T3 Quota Panel v1.3.0 (apiVersion 11, entries.server).",
        "// Generated deterministically by scripts/build_bundle.py from src/t3x/server/{secrets,probes,scanner,self_heal,index}.mjs.",
        *merged_imports,
        "",
    ]
    return "\n".join(hdr) + "\n\n".join(bodies) + "\n"


def main() -> int:
    ap = argparse.ArgumentParser(description="Build or check quota.js, all_quota_source.py, t3x-web.js, and t3x-server.mjs from src/.")
    ap.add_argument("--check", action="store_true", help="Verify root bundles match src/ without writing.")
    args = ap.parse_args()

    targets = [
        (ROOT / "quota.js", build_quota_js()),
        (ROOT / "all_quota_source.py", build_collector_py()),
        (ROOT / "t3x-web.js", build_t3x_web_js()),
        (ROOT / "t3x-server.mjs", build_t3x_server_mjs()),
    ]
    ok = True
    for path, content in targets:
        if not _check_or_write(path, content, args.check):
            ok = False
        else:
            mode = "OK" if args.check else "BUILT"
            print(f"{mode}: {path.name} ({len(content.encode('utf-8'))} bytes)")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
