# AGENTS.md — T3 Quota Panel Maintainer Guide

## Single Sources of Truth
- Version string: `VERSION` (bump only via `python -B -X utf8 scripts/bump_version.py <X.Y.Z>`).
- Protocol specs (shared by Python CLI and Node bridge): `src/shared/protocol_specs.json`.
- Deterministic bundler: `scripts/build_bundle.py` outputs `quota.js`, `t3x-web.js`, `t3x-server.mjs`, `all_quota_source.py`, `skills/t3-quota/scripts/*`, and `registry/index.json`. Do not hand-edit bundled artifacts.
- Schema & doc-version validator: `scripts/validate_schemas.py`.
- Release, mirror sync & live `t3x-server` hot-reload helper: `scripts/ship_release.py` (never restarts T3 Code; preserves active `skill/t3-quota` Junction targets).

## Hard Engineering & Security Invariants
- **Zero third-party runtime dependencies** across UI, background bridge, and CLI.
- **No sync blocking in `t3x-server.mjs`**: bundled output must contain zero `spawnSync`, `execSync`, `readFileSync`, `writeFileSync`, or synchronous `node:fs` imports (enforced by unit tests).
- **Honest status reporting**: missing, stale, or failing sources are reported separately and never coerced to `0%`.
- **Secrets & privacy**: store credentials via async OS vault (DPAPI on Windows; Keychain/Secret Service on macOS/Linux with `0600` owner-only file fallback if unavailable or rejected); zero telemetry; never log or echo plaintext keys, emails, or route tokens.
- **Naming convention**: use the 3-tier labels `官方 / 订阅 / 中转` (`Official / Subscription / Relay`) and respect `_check_guards()` in `scripts/ship_release.py`.

## UI Minimalism Invariants
- Position stays at the bottom of T3 Code's right thread details card; summary defaults to `3px` micro-bars (toggleable to ring).
- Idle header shows clean `额度` / `Quota` only; clicking any `.val` percentage flips Remaining ↔ Used with a transient `1.5s` header whisper.
- Keep zero status dots (`.health-dot`, `.stale-dot`, `.aux-alert-dot`) and zero dotted underlines.
- Label 5-hour rolling windows as `5 小时` (never `短期`).

## Required Checks Before Commit
```bash
python -B -X utf8 scripts/build_bundle.py --check
python -B -X utf8 scripts/validate_schemas.py
python -B -X utf8 -c "import scripts.ship_release as s; s._check_guards()"
python -B -X utf8 -m unittest test_service.py
node --test tests/test_t3x_server.mjs
```
Also run `npx tsc --noEmit -p jsconfig.json` when changing JS/MJS, and `python -B -X utf8 tests/test_t3x_ui.py` when changing UI.

## Maintenance Mode
Frozen at **`v2.3.6`** (`2027-01-01`). Fix bugs or add new relay/billing protocols on demand when backed by reproducible Issues and sanitized sample payloads.
