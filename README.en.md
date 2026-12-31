# T3 Quota Panel

[![Release](https://img.shields.io/github/v/release/lxwxy62-design/t3code-quota-panel?style=flat-square&color=4e6dd8)](https://github.com/lxwxy62-design/t3code-quota-panel/releases/latest) [![CI](https://img.shields.io/github/actions/workflow/status/lxwxy62-design/t3code-quota-panel/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/lxwxy62-design/t3code-quota-panel/actions/workflows/ci.yml) [![skills.sh](https://img.shields.io/badge/skills.sh-t3--quota-0ea5e9?style=flat-square)](https://www.skills.sh/lxwxy62-design/t3code-quota-panel/t3-quota) [![Platforms](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-64748b?style=flat-square)](https://github.com/lxwxy62-design/t3code-quota-panel#platform-matrix) [![License](https://img.shields.io/badge/license-MIT-22c55e?style=flat-square)](LICENSE) [![Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-0ea5e9?style=flat-square)](https://lxwxy62-design.github.io/t3code-quota-panel/docs/demo.html)

[简体中文](README.md) | English | [Live Demo](https://lxwxy62-design.github.io/t3code-quota-panel/docs/demo.html) ([source](docs/demo.html)) | [Security Policy](SECURITY.md)

Clean, cross-platform multi-agent quota & balance panel docked at the bottom of the [T3 Code](https://t3.codes) sidebar (**`v2.3.6`**): tracks **20+ agents** (`Codex`, `Claude Code`, `Antigravity`, `DSH`, `Copilot`, `Cursor`, `Gemini CLI`, `Kiro`, etc.), **`OpenCode Go` & Coding Plan subscriptions**, plus **OpenAI / Anthropic Org billing, LiteLLM & 26 relay protocols**—with bar/ring toggle, trends, budget ledgers, **optional system tray summary (`host.tray`) & encrypted Webhook alerts (Feishu / WeCom / Discord / Slack / JSON)**, `Ctrl+K` actions, OS-native secret vaults, and a bilingual Agent Skill. DSH & relays poll natively inside `t3x-server` (zero sync subprocess/fs calls).

![Collapsed and expanded card (light)](screenshots/card-light.png)
![T3 Quota Panel Walkthrough](screenshots/demo-walkthrough.gif)

| Light | Dark |
|---|---|
| ![Collapsed and expanded card (light)](screenshots/card-light.png) | ![Collapsed and expanded card (dark)](screenshots/card-dark.png) |

## Highlights

- **Calm, High-Signal Reading UX**: Default slim `3px` summary bars (toggle rings or compact pill mode anytime). Top-right `⋯ ^` stays anchored on the right; the floating `⋯` popover opens side-left with 3 compact segmented strips (`Left/Used`, `Bar/Ring`, `Auto/ZH/EN`). Zero `Avg - / d left` clutter, zero permanent selection border.
- **Global Local Timezone & First-Run Onboarding**: Every timestamp, reset countdown, daily burn window, and CLI output uses the host's local timezone (no hardcoded UTC+8). Unconfigured installs show a gentle skeleton and a 2-button onboarding card (`Settings` / `Refresh`). Multi-source balance groups display an honest per-currency subtotal (e.g., `2 src · $24.5 / ¥68`) without fabricated FX rates, plus `lowBalanceFirst` and `↑/↓` reordering.
- **Official Billing, Gateways & Relays (Settings 2.0)**: One-click **Detect** wizard, per-relay **Retry** (clears circuit-breaker backoff), latency readout (`ms`), sanitized **Export / Import** JSON templates (secrets & `userId` stripped), custom HTTP headers (up to 4 lines), and **Budget Ledger 2.0** (monthly reset day `1–28` + real balance calibration).
- **Cross-Platform Secret Vault**: Async batched **DPAPI** on Windows, **Keychain** (`security`) on macOS, and **Secret Service** (`secret-tool`, falling back to `0600` file permissions) on Linux. See [SECURITY.md](SECURITY.md).
- **Schemas, Static Contracts & Bilingual Skill**: Single-source [src/shared/protocol_specs.json](src/shared/protocol_specs.json), 4 `schemas/*.json` validators, `types/contracts.d.ts`, 24 cross-language contract fixtures, and [skills/t3-quota/SKILL.md](skills/t3-quota/SKILL.md) paired with versioned `quota_cli.py` (`schemaVersion: 1`, `relay-probe`, `export-diagnostics`).

More screenshots: [EN Showcase](screenshots/showcase-en.png) · [Popover (Light)](screenshots/popover-light.png) · [Popover (Dark)](screenshots/popover-dark.png) · [Analysis (Light)](screenshots/analysis-light.png) · [Analysis (Dark)](screenshots/analysis-dark.png)

## Supported Agents & Subscriptions

| Category | Supported Tools / Plans | How It Integrates |
|---|---|---|
| **Core Native Agents** | `Codex` · `Antigravity` (Gemini primary + collapsible `Claude / GPT` aux pools) · `Claude Code` · `DSH` (`OpenCode Go` sub + `WorkBuddy` points) · `GitHub Copilot` | Native `useLimits` + always-on `t3x-server` polling (zero-vanish DSH & relays); optional read-only `gh CLI` probe for Copilot Premium Requests |
| **Ecosystem Agent Icons & Identity (20+)** | `OpenCode` · `Cursor / Grok Build` · `Grok` · `Gemini CLI` · `Kiro` · `Muse Code` · `CodeBuddy` · `Qoder` · `Cline` · `Amp` · `Auggie (Augment)` · `Goose` · `Devin` · `JetBrains Junie` · `Pi` | Normalized identity, custom brand vector SVG glyphs & per-brand palette tokens, independent visibility toggles |
| **Subscription Windows** | `OpenCode Go` (5h / weekly / monthly) · `GLM Coding Plan` · `MiniMax Coding Plan` · Official agent subscriptions | Tracks rolling/weekly/monthly windows, remaining %, reset timers & inactive 5h states |
| **One-Click Local Config Scan** | `DSH` (`cordis.patch.yml`) · `Codex` (`config.toml`) · `Claude Code` (`settings.json`) · `OpenCode` (`opencode.json`) & standard API env vars | Read-only discovery from Settings → **Scan** without ever echoing secret values |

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
3. **Agent Skill (`skills.sh` / `npx skills`, standalone CLI included)**:
   `npx skills add lxwxy62-design/t3code-quota-panel` (`skills/t3-quota/scripts/` bundles `quota_cli.py` and `all_quota_source.py`, so it works immediately without cloning the main repo)
4. **Slim T3X Plugin Zip (`< 180 KB`)**: Grab `t3code-quota-panel-plugin-v2.3.6.zip` (runtime-only essentials) or the full source archive from [Releases](https://github.com/lxwxy62-design/t3code-quota-panel/releases/latest).
5. **Claude Code Marketplace / SkillsMP / LobeHub (`.claude-plugin/marketplace.json`)**:
   `claude plugin marketplace add github:lxwxy62-design/t3code-quota-panel`
6. Manage sources, auto-detect protocols, import/export templates, or toggle low-balance sorting under **Settings → Extensions → T3 Quota Panel**.
7. **Optional local collector** (loopback-only `127.0.0.1:48673` with secret random route):
   - **Windows**: `powershell -ExecutionPolicy Bypass -File scripts\setup-quota-source.ps1` (`-Uninstall` to remove)
   - **macOS / Linux**: `bash scripts/setup-quota-source.sh` (`--uninstall` to remove)

## CLI & Verification

- `python -B -X utf8 quota_cli.py now --lang en` (also `relays`, `relay-probe`, `today`, `24h`, `7d`, `doctor --strict`, `export-diagnostics`)
- `python -B -X utf8 scripts/build_bundle.py --check`
- `python -B -X utf8 scripts/validate_schemas.py`
- `python -B -X utf8 -m unittest -v test_service.py`
- `node --test tests/test_t3x_server.mjs`
- `npx -y -p typescript tsc --noEmit -p jsconfig.json`
- `python -B -X utf8 tests/ui/test_card_and_popover.py`
- `python -B -X utf8 tests/ui/test_balances_and_settings.py`

## Security & License

Zero telemetry, loopback-only collector, redirect blocking, and strict secret scrubbing. See [SECURITY.md](SECURITY.md). Independent open-source project under the [MIT License](LICENSE).
