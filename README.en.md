# T3 Quota Panel

[![Release](https://img.shields.io/github/v/release/lxwxy62-design/t3code-quota-panel?style=flat-square&color=4e6dd8)](https://github.com/lxwxy62-design/t3code-quota-panel/releases/latest) [![CI](https://img.shields.io/github/actions/workflow/status/lxwxy62-design/t3code-quota-panel/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/lxwxy62-design/t3code-quota-panel/actions/workflows/ci.yml) [![Platforms](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-64748b?style=flat-square)](https://github.com/lxwxy62-design/t3code-quota-panel#platform-matrix) [![License](https://img.shields.io/badge/license-MIT-22c55e?style=flat-square)](LICENSE) [![Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-0ea5e9?style=flat-square)](https://lxwxy62-design.github.io/t3code-quota-panel/docs/demo.html)

[简体中文](README.md) | English | [Live Demo](https://lxwxy62-design.github.io/t3code-quota-panel/docs/demo.html) ([source](docs/demo.html)) | [Security Policy](SECURITY.md)

An enterprise-grade, minimal cross-platform quota panel docked at the bottom of the [T3 Code](https://t3.codes) thread details card (**`v2.0.4`**). **DSH (`OpenCode Go` / `WorkBuddy`) and all relays now poll natively inside `t3x-server` (zero external collector required, zero vanish on restarts, zero `spawnSync` / blocking hot-path I/O)**. Defaults to **slim horizontal bar summary tiles** (switchable to vector rings), **auto-follows T3 Code language & host local timezone**, opens its `⋯` popover **to the left of the card with zero overlap**, hugs the `Antigravity ⌄` extra-pool chevron next to the title, and removes any permanent selection stripe. Built with a unified **official billing + enterprise gateway + relay ecosystem**, **smart protocol auto-detection**, **circuit-breaker Retry**, **sanitized template Export/Import**, **monthly calibrated Budget Ledgers**, **cross-platform native secret vaults**, **JSON Schemas**, and a **bilingual Agent Skill**.

![Collapsed and expanded card (light)](screenshots/card-light.png)
![Collapsed and expanded card (dark)](screenshots/card-dark.png)

## Highlights

- **Calm, High-Signal Reading UX**: Default slim `3px` summary bars (toggle rings or compact pill mode anytime). Top-right `⋯ ^` stays anchored on the right; the floating `⋯` popover opens side-left with 3 compact segmented strips (`Left/Used`, `Bar/Ring`, `Auto/ZH/EN`). Zero `Avg - / d left` clutter, zero permanent selection border.
- **Global Local Timezone & First-Run Onboarding**: Every timestamp, reset countdown, daily burn window, and CLI output uses the host's local timezone (no hardcoded UTC+8). Unconfigured installs show a gentle skeleton and a 2-button onboarding card (`Settings` / `Refresh`). Multi-source balance groups display an honest per-currency subtotal (e.g., `2 src · $24.5 / ¥68`) without fabricated FX rates, plus `lowBalanceFirst` and `↑/↓` reordering.
- **Official Billing, Gateways & Relays (Settings 2.0)**: One-click **Detect** wizard, per-relay **Retry** (clears circuit-breaker backoff), latency readout (`ms`), sanitized **Export / Import** JSON templates (secrets & `userId` stripped), custom HTTP headers (up to 4 lines), and **Budget Ledger 2.0** (monthly reset day `1–28` + real balance calibration).
- **Cross-Platform Secret Vault**: Async batched **DPAPI** on Windows, **Keychain** (`security`) on macOS, and **Secret Service** (`secret-tool`, falling back to `0600` file permissions) on Linux. See [SECURITY.md](SECURITY.md).
- **Schemas, Static Contracts & Bilingual Skill**: Single-source [src/shared/protocol_specs.json](src/shared/protocol_specs.json), 4 `schemas/*.json` validators, `types/contracts.d.ts`, 24 cross-language contract fixtures, and [skills/t3-quota/SKILL.md](skills/t3-quota/SKILL.md) paired with versioned `quota_cli.py` (`schemaVersion: 1`, `relay-probe`, `export-diagnostics`).

More screenshots: [EN Showcase](screenshots/showcase-en.png) · [Popover (Light)](screenshots/popover-light.png) · [Popover (Dark)](screenshots/popover-dark.png) · [Analysis (Light)](screenshots/analysis-light.png) · [Analysis (Dark)](screenshots/analysis-dark.png)

## Supported Protocols & Official APIs

| Category | Protocol ID / Aliases | Endpoint(s) | Notes |
|---|---|---|---|
| **Official Org Billing** | `openai_org` / `anthropic_org` | `/v1/organization/costs` · `/v1/organizations/cost_report` | Admin key monthly spend (optional `budgetTotal`) |
| **Enterprise Gateway** | `litellm` | `/key/info` | `max_budget`, `spend`, `budget_reset_at` |
| **Token Relays** | `oneapi` / `newapi` / `onehub` / `donehub` / `workbuddy` | `/api/usage/token/` (+ billing fallback) | Pool balance, quota ratio, unlimited |
| **New-API Account** | `newapi-user` | `/api/user/self` | `userId` + `New-Api-User` + `quotaPerUnit` |
| **Credits Gateways** | `openrouter` / `credits` / `veloera` / `sub2api` | `/api/v1/credits` · `/v1/credits` | OpenRouter falls back to `/api/v1/auth/key` |
| **Model Provider APIs** | `deepseek` / `siliconflow` / `kimi` / `glm` / `qwen` / `minimax` | Official balance or Coding Plan APIs | Coding Plan rolling windows supported |
| **Custom / Local Ledger** | `custom` / `budget` | Relative `/path` or T3 `#/usage` | Dot-path JSON / monthly calibrated ledger |

## Platform Matrix

| OS | Install Mode | Secret Vault | Local Collector Script | CI Matrix |
|---|---|---|---|---|
| **Windows 10/11** | T3X (recommended) / `legacy/` | DPAPI (async batched) | `scripts/setup-quota-source.ps1` | `windows-latest` |
| **macOS** | T3X | Keychain (`security`) | `scripts/setup-quota-source.sh` (LaunchAgent) | `macos-latest` |
| **Linux** | T3X | Secret Service / `0600` | `scripts/setup-quota-source.sh` (`systemd --user`) | `ubuntu-latest` + Chromium E2E |

## Quick Install (Marketplaces & Skill)

1. **T3X Community Marketplace (Recommended · Auto-indexed)**: In [T3 Code Extensions](https://github.com/ZiHao256/t3code-extensions), open **Settings → Extensions → Browse**, search `t3code-quota-panel` / `T3 Quota Panel`, and click Install (indexed via `t3code-extension` & `t3-code-extension`).
2. **T3X Signed Registry (SHA-256 Verified)**: Add this marketplace URL under **Settings → Extensions → Browse**:
   `https://raw.githubusercontent.com/lxwxy62-design/t3code-quota-panel/main/registry/index.json`
3. **Agent Skill (`skills.sh` / `npx skills`)**:
   `npx skills add lxwxy62-design/t3code-quota-panel`
4. Manage sources, auto-detect protocols, import/export templates, or toggle low-balance sorting under **Settings → Extensions → T3 Quota Panel**.
5. **Optional local collector** (loopback-only `127.0.0.1:48673` with secret random route):
   - **Windows**: `powershell -ExecutionPolicy Bypass -File scripts\setup-quota-source.ps1` (`-Uninstall` to remove)
   - **macOS / Linux**: `bash scripts/setup-quota-source.sh` (`--uninstall` to remove)

## CLI & Verification

- `python -B -X utf8 quota_cli.py now --lang en` (also `relays`, `relay-probe`, `today`, `24h`, `7d`, `doctor --strict`, `export-diagnostics`)
- `python -B -X utf8 scripts/build_bundle.py --check`
- `python -B -X utf8 scripts/validate_schemas.py`
- `python -B -X utf8 -m unittest -v test_service.py`
- `node --test tests/test_t3x_server.mjs`
- `python -B -X utf8 tests/test_t3x_ui.py`

## Security & License

Zero telemetry, loopback-only collector, redirect blocking, and strict secret scrubbing. See [SECURITY.md](SECURITY.md). Independent open-source project under the [MIT License](LICENSE).
