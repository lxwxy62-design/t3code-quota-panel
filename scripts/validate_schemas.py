#!/usr/bin/env python3
"""Validate project JSON configs and fixtures against schemas/."""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def _load(rel: str):
    return json.loads((ROOT / rel).read_text(encoding="utf-8-sig"))


def _validate(instance, schema, label: str) -> None:
    try:
        import jsonschema  # type: ignore

        jsonschema.validate(instance=instance, schema=schema)
    except ImportError:
        for req in schema.get("required") or ():
            if req not in instance:
                raise AssertionError(f"{label}: missing required key {req!r}")
    print(f"SCHEMA_OK: {label}")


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
    sample_cli = {"schemaVersion": 1, "version": "2.0.0"}
    _validate(sample_cli, _load("schemas/cli_output.schema.json"), "cli_output.sample")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
