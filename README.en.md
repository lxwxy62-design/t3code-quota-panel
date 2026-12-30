# T3 Quota Panel

English | [简体中文](README.md)

An ultra-clean cross-platform **Agent-as-Carrier** quota card (**`v1.1.1`**) locked to the bottom of the right-side [T3 Code](https://t3.codes) thread details card: collapsed 3-tile summary with **default vector brand progress rings** (switchable between **Rings / Bars** via `⋯` menu or Settings; expanded view stays minimal), **two-button header** (`额度  ⋯  ⌃`) with a native anchored popover (custom rounded dark-mode checkboxes, real `Updated HH:MM` footer), **carrier-unified matte `3.5px` bars** (`Codex` graphite, `Antigravity` emerald-teal, `DSH` unified cobalt blue; hover crossfades reset stamps to exact countdowns and keeps zero-burn credit rows static), **borderless hairline `Claude / GPT` extra pool** behind a quiet pure-chevron `⌄`, 5m rollover grace with clickable `Due` refresh (brief `Synced` feedback), **dot-free compact `40px` trends** with mouse & **keyboard arrow scrubbing** and inline `Left / Used` toggle, `1px` sub-tree rail, pixel-aligned `subgrid` tracks, modular zero-dep bundling & cloud Playwright CI.

![Collapsed and expanded card (light)](screenshots/card-light.png)
![Collapsed and expanded card (dark)](screenshots/card-dark.png)

## Features

- **Agent-as-Carrier bar (switchable Rings / Bars)**: collapsed tiles default to crisp vector SVG brand progress rings (one-click toggle between Rings and Bars in the `⋯` menu or Settings; pairs cleanly with compact pill mode, while the expanded drawer stays minimal). Top tiles represent real carrier Agents only (`Codex | Antigravity | DSH` fit cleanly in **1 row of 3**). `DSH` groups `OpenCode Go` and `WorkBuddy` (single-row credit balance, no fake full bar) along a crisp `1px` guide rail.
- **Carrier-unified matte `3.5px` bars + practical hover crossfade**: `Codex` graphite, `Antigravity` emerald-teal, and `DSH` unified cobalt blue across all sub-channels (keeping each channel's official icon). Hovering a primary row crossfades the reset stamp to an exact countdown (`<=30m` displays the countdown directly); credit rows stay static when zero-burn and quietly show `Today -XX` only on real spend.
- **Borderless hairline `Claude / GPT` extra pool**: enabled and collapsed behind a quiet pure-chevron `⌄` on `Antigravity` by default (zero extra rows, zero loud red text). Expanding reveals a calm zero-box footnote separated only by a `1px` top hairline (`2.5px` muted bars, never alters primary ring or alerts).
- **Rollover grace & clickable `Due` refresh**: windows within `5 min` past reset show a soft `Resetting` label without triggering a premature header dot and auto-refresh once silently; overdue windows show a clickable `Due` button (with brief `Synced` feedback), and the refresh error bar is also click-to-retry.
- **Dot-free `40px` Trends with mouse & keyboard scrubbing**: smooth curves without permanent dots. Scrub with pointer or focus via `Tab` and press `ArrowLeft / ArrowRight / Home / End / Escape` (announced via `aria-live="polite"`). Inline clickable `Left / Used` toggle and comma-formatted DSH cobalt-blue balance curve.
- **4-tier relay naming, streaming perf & reliability**: preserves custom labels verbatim, disambiguates duplicates, and collapses `> 4` relays. `t3x-web.js` short-circuits its `MutationObserver` during streaming chat output (zero wasted card scans). `failures.log` rotates atomically (max 100 lines), corrupt state files self-heal on startup, POSIX sensitive files use `0600`, and `quota_cli.py doctor --strict` returns monitor-friendly exit codes.
- **Modular zero-dep architecture & cloud CI**: sources live under `src/ui/` (6 modules) and `src/collector/` (4 modules), deterministically bundled to `quota.js` and `all_quota_source.py` by stdlib-only `scripts/build_bundle.py`. GitHub Actions enforces bundle drift checks, module syntax, `shellcheck`, Python/Node unit tests, and **Chromium Playwright UI E2E** (`ubuntu-latest`).

More screenshots: [English showcase](screenshots/showcase-en.png) · [popover (light)](screenshots/popover-light.png) · [popover (dark)](screenshots/popover-dark.png) · [analysis (light)](screenshots/analysis-light.png) · [analysis (dark)](screenshots/analysis-dark.png)

## Quick Install (Recommended: Cross-Platform T3X Plugin)

Works on **Windows, macOS, and Linux** via [T3 Code Extensions](https://github.com/ZiHao256/t3code-extensions) (`apiVersion 11`, **no `server.asar` patch**):

1. Open **Settings → Extensions → Browse**, search `T3 Quota Panel` (listed under the `t3code-extension` topic), or paste this repository URL and click **Install**.
2. The card locks to the bottom of the right thread details card; use **`⋯ → Usage page`** to open `#/usage` and configure toggles under **Settings → Extensions → T3 Quota Panel**.
3. **Optional local loopback collector** (aggregates OpenCode Go + multi-relay balances + 7-day trends on `127.0.0.1` behind a random route token):
   - **Windows**:
     ```powershell
     powershell -ExecutionPolicy Bypass -File scripts\setup-quota-source.ps1
     # Uninstall (preserves history & relays.json):
     powershell -ExecutionPolicy Bypass -File scripts\setup-quota-source.ps1 -Uninstall
     ```
   - **macOS / Linux** (registers `LaunchAgent` or `systemd --user` with `chmod 600`):
     ```bash
     bash scripts/setup-quota-source.sh
     # Uninstall (preserves history & relays.json):
     bash scripts/setup-quota-source.sh --uninstall
     ```
   - Add the printed `http://127.0.0.1:48673/quota/<token>` URL in **Settings → Usage limit sources → Add an HTTP quota source** (label `DSH · OpenCode Go`, leave bearer token empty).

### Optional multi-relay `relays.json`

Copy [relays.json.example](relays.json.example) to `~/.t3/dsh-go-quota/relays.json` (**`apiKeyEnv` env-var refs only; plaintext `apiKey` is ignored**) and run `python -B -X utf8 quota_cli.py relays` for a sanitized check.

Supported protocols: `oneapi`/`newapi`/`workbuddy` (`/api/usage/token/`), `openrouter` (`/api/v1/credits`), `credits` (`/v1/credits`), `deepseek` (`/user/balance`), `siliconflow` (`/v1/user/info`), `kimi`/`moonshot` (`/v1/users/me/balance`), `glm`/`zhipu`, `minimax`, and `openai_billing`.

<details>
<summary>Legacy option: stock Windows T3 Code (Beta) 0.1.18 in-thread patch (hash-pinned)</summary>

Tested only on **Windows + T3 Code (Beta) 0.1.18** and pinned to stock `server.asar` SHA-256:

`3697f07bf1ca9a472b25a7cb06ad0aece6e52272be7f0273555dcb5a0b5fd3ef`

1. Download `t3code-quota-panel-v*.zip` and `SHA256SUMS.txt` from [Releases](https://github.com/lxwxy62-design/t3code-quota-panel/releases/latest), verify and extract.
2. **Close T3 Code completely.**
3. Run `python install.py check`, then `python install.py install` (backs up to `%USERPROFILE%\.t3\jade-quota-backups`).
4. Roll back anytime (with T3 closed) via `python install.py restore`.

</details>

## Architecture & Docs

| Path | Role |
|---|---|
| `src/ui/` · `src/collector/` | Modular frontend and collector sources |
| `scripts/build_bundle.py` | Zero-dependency deterministic bundler (`--check` drift gate) |
| [docs/BRIDGE_API.md](docs/BRIDGE_API.md) | Read-only sanitized cross-plugin event bridge contract |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Local dev, bundling, and testing guide |
| [relays.json.example](relays.json.example) | Sanitized multi-protocol relay config template |
| `quota_cli.py` | Read-only CLI (`now`, `relays`, `today`, `24h`, `7d`, `doctor --strict`) |
| `skills/t3-quota` · `skills/dsh-go-quota` | Agent skills and standalone OpenCode Go reader |

## Updates & Verification

Use **Settings → Extensions** to update in T3X, or run `python update.py check` / `python update.py download`.

Local & CI gates (see [CONTRIBUTING.md](CONTRIBUTING.md) and `.github/workflows/ci.yml`):
- `python -B -X utf8 scripts/build_bundle.py --check`
- `python -B -X utf8 -m unittest -v test_service.py`
- `node --test tests/test_t3x_server.mjs`
- `python -B -X utf8 tests/test_t3x_ui.py` (runs Chromium + `fonts-noto-cjk` in Cloud CI)
- `python -B -X utf8 test.py` (16-layout Windows matrix)

## Privacy, Safety & License

- Zero telemetry; only contacts the official OpenCode usage endpoint and GitHub Releases when running `update.py`.
- Binds strictly to `127.0.0.1` behind a random route token and rejects browser `Origin` / `Sec-Fetch-Site` headers; POSIX sensitive files are locked to `0600`.
- Independent community project, unaffiliated with T3 Code, OpenAI, Google, Antigravity, or DeepSeek. License: [MIT](LICENSE).
