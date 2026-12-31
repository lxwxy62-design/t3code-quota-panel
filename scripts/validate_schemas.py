#!/usr/bin/env python3
"""Validate project JSON configs and fixtures against schemas/."""
from __future__ import annotations

import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HEX64_RE = re.compile(r"^[0-9a-f]{64}$")


def _load(rel: str):
    return json.loads((ROOT / rel).read_text(encoding="utf-8-sig"))


def _sha256_lf_file(rel: str) -> str:
    raw = (ROOT / rel).read_text(encoding="utf-8").replace("\r\n", "\n").replace("\r", "\n")
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def _validate(instance, schema, label: str) -> None:
    try:
        import jsonschema  # type: ignore

        jsonschema.validate(instance=instance, schema=schema)
    except ImportError:
        for req in schema.get("required") or ():
            if req not in instance:
                raise AssertionError(f"{label}: missing required key {req!r}")
    print(f"SCHEMA_OK: {label}")


def _validate_registry() -> None:
    reg = _load("registry/index.json")
    manifest = _load("plugin.json")
    version = (ROOT / "VERSION").read_text(encoding="utf-8").strip()
    assert reg.get("apiVersion") == 1, f"registry apiVersion must be 1, got {reg.get('apiVersion')!r}"
    exts = reg.get("extensions")
    assert isinstance(exts, list) and len(exts) == 1, f"registry extensions must have 1 entry, got {exts!r}"
    entry = exts[0]
    for k in ("id", "name", "version", "description", "author", "repository", "locales"):
        assert entry.get(k) == manifest.get(k), f"registry entry mismatch on {k!r}"
    assert manifest.get("version") == version, f"plugin.json version {manifest.get('version')!r} != VERSION {version!r}"
    assert entry.get("manifest") == "../plugin.json", f"unexpected manifest path {entry.get('manifest')!r}"
    assert len(manifest.get("description", "")) <= 300, "plugin.json description exceeds 300 chars"
    en_desc = ((manifest.get("locales") or {}).get("en") or {}).get("description", "")
    assert 0 < len(en_desc) <= 300, "locales.en.description invalid length"
    entries = manifest.get("entries") or {}
    web = entries.get("web") or []
    web_list = [web] if isinstance(web, str) else list(web)
    server = entries.get("server")
    expected_keys = ["plugin.json", *web_list, *([server] if server else [])]
    hashes = entry.get("sha256")
    assert isinstance(hashes, dict), "registry sha256 must be an object"
    assert set(hashes.keys()) == set(expected_keys), f"registry sha256 keys mismatch: {sorted(hashes)} != {sorted(expected_keys)}"
    for rel in expected_keys:
        digest = hashes[rel]
        assert isinstance(digest, str) and HEX64_RE.match(digest), f"invalid sha256 hex for {rel}: {digest!r}"
        actual = _sha256_lf_file(rel)
        assert digest == actual, f"sha256 mismatch for {rel}: registry={digest} actual={actual}"
    print(f"SCHEMA_OK: registry/index.json ({len(expected_keys)} verified sha256)")


def _validate_claude_marketplace() -> None:
    mp = _load(".claude-plugin/marketplace.json")
    version = (ROOT / "VERSION").read_text(encoding="utf-8").strip()
    assert isinstance(mp.get("name"), str) and mp["name"], "marketplace.json missing name"
    assert (mp.get("metadata") or {}).get("version") == version, f"marketplace metadata.version != {version}"
    plugins = mp.get("plugins")
    assert isinstance(plugins, list) and len(plugins) >= 1, "marketplace.json missing plugins"
    assert plugins[0].get("version") == version, f"marketplace plugins[0].version != {version}"
    print(f"SCHEMA_OK: .claude-plugin/marketplace.json ({len(plugins)} plugin)")


def _validate_doc_versions() -> None:
    version = (ROOT / "VERSION").read_text(encoding="utf-8").strip()
    checks = [
        ("skills/t3-quota/SKILL.md", (f"v{version}", f'"version": "{version}"')),
        ("README.md", (f"v{version}",)),
        ("README.en.md", (f"v{version}",)),
        ("docs/demo.html", (f"T3 Quota Panel v{version}",)),
    ]
    for rel, tokens in checks:
        text = (ROOT / rel).read_text(encoding="utf-8")
        for tok in tokens:
            assert tok in text, f"{rel} missing expected version token {tok!r}"
    print(f"SCHEMA_OK: doc versions synchronized to v{version}")


def main() -> int:
    _validate(_load("src/shared/protocol_specs.json"), _load("schemas/protocol_specs.schema.json"), "protocol_specs.json")
    _validate(_load("relays.json.example"), _load("schemas/relays.schema.json"), "relays.json.example")
    cases = _load("tests/fixtures/protocol_cases.json")
    assert isinstance(cases, list) and len(cases) >= 24, f"Expected >=24 fixture cases, got {len(cases)}"
    specs = _load("src/shared/protocol_specs.json")
    known = set(specs["knownProtocols"])
    for c in cases:
        assert "name" in c and "kind" in c and "payload" in c and "expect" in c, f"Bad case: {c}"
        assert c["kind"] in known or c["kind"] == "openrouter_key", f"Unknown fixture kind: {c['kind']}"
    print(f"SCHEMA_OK: protocol_cases.json ({len(cases)} cases)")
    sample_status = {
        "at": 1800000000,
        "nextAt": 1800000060,
        "result": "ok",
        "sources": ["dsh-go", "antigravity", "codex"],
        "relayErrors": {"demo": {"status": 401, "code": "invalid_key", "retryAfterSec": 540}},
        "relayMetrics": {"demo": {"latencyMs": 142, "lastOkAt": 1800000000}},
        "compatibility": "t3x",
    }
    _validate(sample_status, _load("schemas/status.schema.json"), "status.sample")
    sample_cli = {"schemaVersion": 1, "version": (ROOT / "VERSION").read_text(encoding="utf-8").strip()}
    _validate(sample_cli, _load("schemas/cli_output.schema.json"), "cli_output.sample")
    _validate_registry()
    _validate_claude_marketplace()
    _validate_doc_versions()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
