#!/usr/bin/env python3
"""Zero-dependency deterministic bundler for T3 Quota Panel (version read from VERSION).

Compiles:
  - src/ui/{stock_adapter,normalize,icons,styles.css,i18n,state,balance,advice,trends,popover,renderer_bar,renderer,panel} -> quota.js
  - src/shared/protocol_specs.json + src/collector/{storage,protocols,naming,fetch_relays,fetch_native,http_server,service}.py -> all_quota_source.py
  - src/t3x/web/{identity,settings_helpers,settings_form,settings,alerts,commands,tray,host}.js -> t3x-web.js
  - src/shared/protocol_specs.json + src/t3x/server/{secrets,probes,scanner,self_heal,store,native_dsh,webhook,index}.mjs -> t3x-server.mjs
  - plugin.json + built entry SHA-256 checksums -> registry/index.json

Pass --check to verify generated outputs match checked-in root bundles byte-for-byte.
"""
from __future__ import annotations

import argparse
import difflib
import hashlib
import json
import pprint
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def _read_lf(path: Path) -> str:
    return path.read_text(encoding="utf-8").replace("\r\n", "\n").replace("\r", "\n")


def _read_version() -> str:
    return _read_lf(ROOT / "VERSION").strip()


def _load_protocol_specs() -> dict:
    return json.loads(_read_lf(ROOT / "src" / "shared" / "protocol_specs.json"))


def build_quota_js() -> str:
    ui = ROOT / "src" / "ui"
    css_literal = json.dumps("\n" + _read_lf(ui / "styles.css").strip("\n") + "\n", ensure_ascii=False)
    order = [
        "stock_adapter.js",
        "normalize.js",
        "icons.js",
        "__CSS__",
        "i18n.js",
        "state.js",
        "balance.js",
        "advice.js",
        "trends.js",
        "popover.js",
        "renderer_bar.js",
        "renderer.js",
        "panel.js",
    ]
    parts: list[str] = []
    for name in order:
        if name == "__CSS__":
            parts.append(f"const JADE_PANEL_CSS = {css_literal};")
        else:
            parts.append(_read_lf(ui / name).strip("\n"))
        parts.append("")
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
    order = ["storage.py", "protocols.py", "naming.py", "fetch_relays.py", "fetch_native.py", "http_server.py", "service.py"]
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
    specs_literal = "PROTOCOL_SPECS = " + pprint.pformat(_load_protocol_specs(), width=100, sort_dicts=False)
    out = [_DOCSTRING_HDR.rstrip("\n"), ""]
    out.extend(merged_imports)
    out.append("")
    out.append(specs_literal)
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
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(expected, encoding="utf-8", newline="\n")
    return True


def build_t3x_web_js() -> str:
    web = ROOT / "src" / "t3x" / "web"
    ver = _read_version()
    files = ("identity.js", "settings_helpers.js", "settings_form.js", "settings.js", "alerts.js", "commands.js", "tray.js", "host.js")
    hdr = (
        f"// T3 Code Extensions (T3X) wrapper for T3 Quota Panel v{ver}.\n"
        f"// Generated deterministically by scripts/build_bundle.py from src/t3x/web/{{{','.join(f[:-3] for f in files)}}}.js.\n"
        "return (function () {\n"
        f"const JADE_PANEL_VERSION = {json.dumps(ver)};\n"
    )
    parts = [_read_lf(web / name).strip("\n") for name in files]
    return hdr + "\n\n".join(parts) + "\n\nreturn initT3xQuotaHost();\n})();\n"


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


def _merge_node_imports(raw_imports: list[str]) -> list[str]:
    """Merge default & named ESM imports per node:* specifier to avoid duplicate identifier declarations."""
    order: list[str] = []
    defaults: dict[str, str] = {}
    named: dict[str, list[str]] = {}
    for line in raw_imports:
        m_named = re.match(r'^import\s+\{([^}]+)\}\s+from\s+"(node:[^"]+)";$', line)
        m_def = re.match(r'^import\s+([A-Za-z_$][\w$]*)\s+from\s+"(node:[^"]+)";$', line)
        if m_named:
            spec = m_named.group(2)
            if spec not in order:
                order.append(spec)
            bucket = named.setdefault(spec, [])
            for item in m_named.group(1).split(","):
                tok = item.strip()
                if tok and tok not in bucket:
                    bucket.append(tok)
        elif m_def:
            spec = m_def.group(2)
            if spec not in order:
                order.append(spec)
            defaults.setdefault(spec, m_def.group(1))
    out: list[str] = []
    for spec in order:
        if spec in defaults:
            out.append(f'import {defaults[spec]} from "{spec}";')
        if spec in named and named[spec]:
            out.append(f'import {{ {", ".join(named[spec])} }} from "{spec}";')
    return out


def build_t3x_server_mjs() -> str:
    srv = ROOT / "src" / "t3x" / "server"
    order = ["secrets.mjs", "probes.mjs", "scanner.mjs", "self_heal.mjs", "store.mjs", "native_dsh.mjs", "webhook.mjs", "index.mjs"]
    raw_imports: list[str] = []
    bodies: list[str] = []
    for fname in order:
        imps, body = _strip_esm_module(_read_lf(srv / fname))
        if fname == "probes.mjs":
            imps = [imp for imp in imps if imp != 'import fs from "node:fs";']
            body = re.sub(
                r"const _loadedProtocolSpecs = .*?;\n",
                "const _loadedProtocolSpecs = PROTOCOL_SPECS;\n",
                body,
                count=1,
                flags=re.S,
            )
        raw_imports.extend(imps)
        bodies.append(body)
    merged_imports = _merge_node_imports(raw_imports)
    specs_js = "const PROTOCOL_SPECS = " + json.dumps(_load_protocol_specs(), ensure_ascii=False, indent=2) + ";"
    ver = _read_version()
    hdr = [
        f"// Read-only + safe relay management T3X background bridge for T3 Quota Panel v{ver} (apiVersion 11, entries.server).",
        "// Generated deterministically by scripts/build_bundle.py from src/shared/protocol_specs.json and src/t3x/server/{secrets,probes,scanner,self_heal,store,native_dsh,webhook,index}.mjs.",
        *merged_imports,
        "",
        f"const JADE_SERVER_VERSION = {json.dumps(ver)};",
        specs_js,
        "",
    ]
    return "\n".join(hdr) + "\n\n".join(bodies) + "\n"


def _sha256_lf(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def build_registry_json(built_files: dict[str, str]) -> str:
    manifest_text = _read_lf(ROOT / "plugin.json")
    manifest = json.loads(manifest_text)
    entries = manifest.get("entries") or {}
    web = entries.get("web") or []
    web_list = [web] if isinstance(web, str) else list(web)
    server = entries.get("server")
    declared = list(web_list) + ([server] if isinstance(server, str) and server else [])
    hashes = {"plugin.json": _sha256_lf(manifest_text)}
    for rel in declared:
        if rel not in built_files:
            raise KeyError(f"Missing built entry for registry hash: {rel}")
        hashes[rel] = _sha256_lf(built_files[rel])
    registry = {
        "name": "T3 Quota Panel Marketplace",
        "apiVersion": 1,
        "extensions": [
            {
                "id": manifest["id"],
                "name": manifest["name"],
                "version": manifest["version"],
                "description": manifest["description"],
                "author": manifest["author"],
                "repository": manifest["repository"],
                "locales": manifest["locales"],
                "manifest": "../plugin.json",
                "sha256": hashes,
            }
        ],
    }
    return json.dumps(registry, ensure_ascii=False, indent=2) + "\n"


def build_skill_quota_cli_py() -> str:
    ver = _read_version()
    src = _read_lf(ROOT / "quota_cli.py")
    if '_BUNDLED_VERSION = ""' not in src:
        raise RuntimeError("Missing _BUNDLED_VERSION placeholder in quota_cli.py")
    return src.replace('_BUNDLED_VERSION = ""', f"_BUNDLED_VERSION = {json.dumps(ver)}", 1)


def main() -> int:
    ap = argparse.ArgumentParser(description="Build or check quota.js, all_quota_source.py, t3x-web.js, t3x-server.mjs, registry/index.json, and standalone skill scripts.")
    ap.add_argument("--check", action="store_true", help="Verify root bundles match src/ without writing.")
    args = ap.parse_args()

    quota_js = build_quota_js()
    collector_py = build_collector_py()
    skill_cli_py = build_skill_quota_cli_py()
    t3x_web_js = build_t3x_web_js()
    t3x_server_mjs = build_t3x_server_mjs()
    registry_json = build_registry_json({
        "quota.js": quota_js,
        "t3x-web.js": t3x_web_js,
        "t3x-server.mjs": t3x_server_mjs,
    })

    targets = [
        (ROOT / "quota.js", quota_js),
        (ROOT / "all_quota_source.py", collector_py),
        (ROOT / "skills" / "t3-quota" / "scripts" / "all_quota_source.py", collector_py),
        (ROOT / "skills" / "t3-quota" / "scripts" / "quota_cli.py", skill_cli_py),
        (ROOT / "t3x-web.js", t3x_web_js),
        (ROOT / "t3x-server.mjs", t3x_server_mjs),
        (ROOT / "registry" / "index.json", registry_json),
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
