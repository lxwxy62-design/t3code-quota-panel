# T3 Quota Panel

English | [简体中文](README.md)

A compact, native-looking quota card locked to the bottom of the right-side [T3 Code](https://t3.codes) thread details card: supports **28 agent & relay brands** (Codex, Antigravity, Claude, DSH OpenCode Go / WorkBuddy, DeepSeek, GLM, MiniMax, Kimi, Qwen, CodeBuddy, Qoder, Gemini CLI, Cline, Amp, Auggie, Goose, Devin, Junie, OpenRouter, SiliconFlow, and more) with unified `5h / weekly / monthly` labels, multi-protocol balances with daily burn, HTTP mirror deduplication, and a merged **Analysis** drawer (reset-first advice + 7-day trends).

![Collapsed and expanded card (light)](screenshots/card-light.png)
![Collapsed and expanded card (dark)](screenshots/card-dark.png)

## Features

- **One tidy card (with optional compact pill mode)**: up to 3 columns side-by-side (3+1 for 4 sources, keeping the same dense horizontal rhythm), with hairline inner highlights, subtle micro-gradient fills, and official brand icons. Enable **Compact collapsed mode** in extension settings to shrink it to a single slim icon + value strip.
- **Minimal expanded drawer (2-button toolbar)**: clicking the chevron turns the bar into crisp brand rings; the toolbar holds just **`分析`** (merged Advice + Trends) on the left and a single `已用`/`剩余` toggle on the right above clean `5h / weekly / monthly` bars (vertical ticks removed), exhaustion forecasts, and `N 账号` multi-account badges.
- **Used / remaining toggle**: flip via the single toolbar button or by clicking any percentage. Warning colours always follow the *used* ratio (70% orange, 90% red with a subtle pulse, reduced-motion aware).
- **Merged Analysis drawer (Advice + 7-day trends)**: shows reset-first routing advice directly above continuous 24h / 7-day quota and WorkBuddy balance curves fed by read-only `t3x-server.mjs`, falling back cleanly to browser samples and T3 local activity sparklines.
- **Mirror deduplication, per-relay toggles & native usage link**: deduplicates HTTP quota mirror entries into single cards, separates `DSH OpenCode` and `DSH WorkBuddy` visibility toggles under **Settings → Extensions → T3 Quota Panel**, wires refresh to throttled `?fresh=1` loopback updates, and links straight to T3's native `#/usage` page.
- **Multi-protocol relays & real daily burn**: the loopback HTTP source discovers DSH `acp` / `desktop` relays plus optional `~/.t3/dsh-go-quota/relays.json` (`apiKeyEnv` env-var refs only; plaintext `apiKey` ignored), supporting OneAPI/NewAPI/WorkBuddy (`/api/usage/token/`), OpenRouter/Veloera/Sub2API/RikkaHub (`/v1/credits`), DeepSeek official, SiliconFlow, and Moonshot/Kimi, tracking real Beijing-day `今日-<spent>` burn only when balance decreases.
- **Near-reset highlight**: windows resetting within 30 minutes show a highlighted countdown.
- **Last-good fallback**: if one source is temporarily empty, the card keeps its last successful reading and marks it with a stale dot and tooltip instead of showing a false `0%`.
- **Safe, version-pinned installer**: verifies the exact T3 Code build, records a stock `server.asar` backup and rolls back on failed verification.
- **T3 Code Extensions (T3X) plugin**: ships `plugin.json` + `t3x-web.js` + `t3x-server.mjs`, permanently locked to the bottom of the right thread details card (below Local Checkout and all other sections), with zero duplicate pages, panels, or sidebar slots.

More screenshots: [analysis (light)](screenshots/analysis-light.png) · [analysis (dark)](screenshots/analysis-dark.png)

## Compatibility

This release is tested with **T3 Code (Beta) 0.1.18 on Windows** and is intentionally pinned to the stock `server.asar` hash:

`3697f07bf1ca9a472b25a7cb06ad0aece6e52272be7f0273555dcb5a0b5fd3ef`

The installer refuses to overwrite an unknown build. If your T3 Code version differs, do not force the install; open an issue with your version and hash so support can be added.

Requirements:

- Windows 10/11
- Python 3.12+ with `requests`, `PyYAML` (and `playwright` only for the UI test suite)
- Node.js 20+ (the installer runs `node --check` on the patched bundle)
- T3 Code (Beta) 0.1.18 installed in the default per-user location
- Optional for OpenCode Go: an `OPENCODE_API_KEY` (`oc_...`) or DSH credentials at `~/.dsh/.credentials.yaml`

## Install

### Option A — T3 Code Extensions (T3X) marketplace

If you use [T3 Code Extensions](https://github.com/ZiHao256/t3code-extensions):

1. Open **Settings → Extensions → Browse**, search `T3 Quota Panel` (this repository is listed under the `t3code-extension` GitHub topic) or paste this repository URL.
2. Click **Install** and confirm the source.
3. The compact quota card is permanently locked to the bottom of the right thread details card (below Local Checkout and all other sections). Click **`用量`** to open T3's native `#/usage` page; all toggles live under **Settings → Extensions → T3 Quota Panel**. T3X's Update button checks this repository's releases.

This route needs no `server.asar` patch. It uses T3 native limits plus any configured loopback HTTP quota source; for the cross-provider summary add the HTTP source in step 6 below.

### Option B — In-thread card on stock T3 Code (version-pinned)

1. Download the latest `t3code-quota-panel-v*.zip` and `SHA256SUMS.txt` from [Releases](https://github.com/lxwxy62-design/t3code-quota-panel/releases/latest), verify the checksum and extract the zip.
2. **Close T3 Code completely.**
3. Optional local quota source (recommended; provides the cross-provider HTTP feed and the OpenCode Go reader):

   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts\setup-quota-source.ps1
   ```

   The script copies `all_quota_source.py` to `%USERPROFILE%\.t3\dsh-go-quota`, generates a random loopback route if needed, registers a logon task `T3-DSH-Go-Quota`, starts it and prints the local URL. Add `-InstallDshSkill` to also copy the DSH skill to `%USERPROFILE%\.dsh\skills\dsh-go-quota`.

4. Build-check and install the frontend panel:

   ```powershell
   python install.py check
   python install.py install
   ```

   The first command validates the target and prints the new build hash; the second creates the stock backup under `%USERPROFILE%\.t3\jade-quota-backups` and switches the package atomically.
5. Reopen T3 Code.
6. In T3 Code open **Settings → Usage limit sources → Add an HTTP quota source**, set the label to `DSH · OpenCode Go`, paste the URL printed in step 3, leave the bearer token empty and save.
7. Optional agent skills: copy `skills/t3-quota` to your skill directory (for DSH: `~/.agents/skills/t3-quota`) and copy `skills/dsh-go-quota` to `~/.dsh/skills/dsh-go-quota`.

### OpenCode Go credentials

`skills/dsh-go-quota/scripts/quota.py` reads the key from the `OPENCODE_API_KEY` environment variable, or from `~/.dsh/.credentials.yaml` (`refs.OPENCODE_API_KEY`) when present. The key is only sent to the official usage endpoint (`https://opencode.ai/zen/go/v1/usage`) and is never logged, printed or stored by this project.

## How it works

| Component | Role |
|---|---|
| `quota.js`, `t3x-web.js` | Shadow-DOM quota card and T3X UI bridge locked to thread details bottom |
| `t3x-server.mjs` | Read-only T3X server bridge (7-day samples, relay balance history, throttled `?fresh=1` refresh) |
| `install.py`, `after_exit.py` | Version-pinned `server.asar` patch, backup, verification and rollback |
| `all_quota_source.py` | Loopback HTTP quota aggregator on `127.0.0.1:48673` with adaptive sampling |
| `quota_cli.py` | Read-only CLI for current limits, trends, advice and health (`now`, `24h`, `7d`, `today`, `doctor`) |
| `skills/t3-quota` | Agent skill for natural-language quota queries and troubleshooting |
| `skills/dsh-go-quota` | Standalone OpenCode Go quota reader with retry and backoff |

The loopback service reads T3's native provider limits plus the cached OpenCode Go usage result. It never stores account credentials and only listens on `127.0.0.1` behind a random route token.

## Remote updates

Latest release: **<https://github.com/lxwxy62-design/t3code-quota-panel/releases/latest>**

Check and download a newer release from the command line:

```powershell
python update.py check
python update.py download
```

`download` fetches the latest release zip from GitHub, verifies it against the release's `SHA256SUMS.txt`, extracts it under `%USERPROFILE%\.t3\jade-quota-updates\v<version>\package` and prints the exact install command. To apply:

1. Close T3 Code completely.
2. Run `python "<extracted>\install.py" install`.
3. Reopen T3 Code.

### Publishing a new release (maintainers)

1. Bump `VERSION` and `CHANGELOG.md` (and `VERSION` inside `update.py`).
2. Commit the changes: `git add -A && git commit -m "Release vX.Y.Z"`.
3. Tag and push: `git tag vX.Y.Z && git push origin main --tags`.
4. The `Release` GitHub Actions workflow runs static checks, builds `t3code-quota-panel-vX.Y.Z.zip` with `SHA256SUMS.txt` and creates the GitHub Release automatically.

Users then only need `python update.py check` → `download` → close T3 → `install.py install`.

T3X plugin users can simply use the Extensions **Update** button, which compares against the latest GitHub Release.

## Uninstall / restore

1. Close T3 Code.
2. From the package folder run `python install.py restore` to restore the original stock `server.asar` from the verified backup.
3. Reopen T3 Code.
4. Optionally remove the `T3-DSH-Go-Quota` scheduled task, `%USERPROFILE%\.t3\dsh-go-quota`, `%USERPROFILE%\.t3\jade-quota-updates` and the copied skill folders.

## Verification

On the tested Windows setup:

- `python -B -X utf8 install.py check` — builds from the verified stock backup, reports unchanged native entries (4,649) and the new bundle hash.
- `python -B -X utf8 test.py` — 16 UI layouts (8 widths from 210 to 360 px × light/dark), checks alignment, overflow, brand colours, dynamic plan labels, stale cache fallback, trends and reduced motion.
- `python -B -m unittest -v test_service` — service retry, 401/429 handling, cache/backoff, sampling, error detail and rollback tests.
- T3X wrapper mock-host test — verifies bottom-right lock, 10-group live mirror deduplication down to 4 cards, merged Analysis drawer, compact pill mode, independent DSH toggles, relay pool balances, and zero legacy labels.

The UI tests require a local T3 Code installation for the version test and Playwright for the browser checks.

## Privacy and safety

- No telemetry, analytics or external requests except the official OpenCode Go usage endpoint and GitHub Releases when you run `update.py`.
- Credentials never leave the local machine except as the `Authorization` header to the official OpenCode usage endpoint.
- The local HTTP source binds to `127.0.0.1` only, requires a random per-install route and rejects browser-origin requests.
- `install.py` refuses unknown T3 builds and verifies both the stock backup and the patched bundle before replacing anything.

## Disclaimer

This is an independent community project and is not affiliated with T3 Code, OpenAI, Google, Antigravity or DeepSeek. Brand names and icons belong to their respective owners. Use at your own risk; unofficial patches to a desktop app may break after an update.

## License

[MIT](LICENSE)
