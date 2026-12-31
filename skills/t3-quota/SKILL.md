---
name: t3-quota
description: Query T3 Code multi-agent quotas (Codex, Claude Code, Antigravity, DSH, OpenCode Go, Copilot, Cursor, Gemini CLI, Kiro & 20+ agents), subscription windows (OpenCode Go, GLM/MiniMax Coding Plan), multi-relay & official API balances (OpenAI/Anthropic Org, LiteLLM, New-API, OpenRouter, DeepSeek, GLM, Kimi, Qwen, MiniMax), live protocol probing, and sanitized diagnostics. 查询 T3 Code 多 Agent 额度、OpenCode Go / Coding Plan 订阅与中转/官方余额。Only use dsh-go-quota when asking strictly for DSH OpenCode Go. Never use for billing changes or top-ups.
---

# T3 Quota Skill (`v2.3.6`, `schemaVersion: 1`)

Run commands directly from the installed skill directory (`scripts/quota_cli.py` is bundled standalone alongside `scripts/all_quota_source.py`, so `npx skills add lxwxy62-design/t3code-quota-panel` works immediately without cloning the main repo; running `python -B -X utf8 quota_cli.py ...` from the repo root also works). All outputs are versioned JSON (`"schemaVersion": 1, "version": "2.3.6"`) in the host's **local timezone** with zero secrets, emails, route tokens, or plaintext keys. Pass `--lang en` for English labels/hints or `--lang zh` for Chinese.

## Supported Coverage
- **Core & Native Agents**: `Codex`, `Antigravity` (Gemini + collapsible `Claude / GPT` aux pools), `Claude Code`, `DSH` (`OpenCode Go` + `WorkBuddy`), `GitHub Copilot` (optional read-only `gh CLI` probe).
- **Ecosystem Agent Identities (20+)**: `OpenCode`, `Cursor / Grok Build`, `Grok`, `Gemini CLI`, `Kiro`, `Muse Code`, `CodeBuddy`, `Qoder`, `Cline`, `Amp`, `Auggie (Augment)`, `Goose`, `Devin`, `JetBrains Junie`, `Pi`.
- **Subscriptions & Coding Plans**: `OpenCode Go` (5h / weekly / monthly, natively polled in `t3x-server`), `GLM Coding Plan`, `MiniMax Coding Plan`, and official agent subscription windows.
- **Official Billing, Gateways & Relays (26 protocols)**: `openai_org`, `anthropic_org`, `litellm`, `oneapi` / `newapi` / `onehub` / `donehub` / `workbuddy`, `newapi-user`, `openrouter` / `credits` / `veloera` / `sub2api`, `deepseek`, `siliconflow`, `kimi`, `glm`, `qwen`, `minimax`, `custom` JSON paths, and monthly calibrated `budget` ledgers.
- **Local Config Discovery**: Scans `DSH` (`cordis.patch.yml`), `Codex` (`config.toml`), `Claude Code` (`settings.json`), `OpenCode` (`opencode.json`), and standard API key env var names (read-only, zero secrets printed).

## Command Routing

| Intent | Command |
|---|---|
| Current quota + scheduling hint (prefers **remaining %**) | `python -B -X utf8 scripts/quota_cli.py now --lang en\|zh` |
| List configured relays/official APIs + balance/burn | `python -B -X utf8 scripts/quota_cli.py relays --lang en\|zh` |
| Live-probe an API / relay (reads key from env var only) | `python -B -X utf8 scripts/quota_cli.py relay-probe --url <https://...> [--protocol auto] --env <ENV_VAR> [--user-id <ID>]` |
| Usage trend summary (`today` / `24h` / `7d`) | `python -B -X utf8 scripts/quota_cli.py 24h` (or `7d` / `today`) |
| Health check (CI/monitoring exit code `1` on stale/error) | `python -B -X utf8 scripts/quota_cli.py doctor --strict` |
| Export sanitized GitHub Issue support bundle | `python -B -X utf8 scripts/quota_cli.py export-diagnostics` |

## Safety & Accuracy Rules
- Missing, stale, or failing sources are reported separately — **never coerced to 0%**.
- Never switch models/accounts automatically and never print API keys, env var values, route tokens, or user emails.
- For `relay-probe`, pass only environment variable *names* (`--env`), never literal secrets on the command line.
- For "who spent the most today", prefer T3 Code's native `#/usage` Token view (consistent basis across providers).
- Pause/resume collector (`T3-DSH-Go-Quota` / `LaunchAgent` / `systemd --user`) only on explicit user request; never touch live DSH processes.

## On-Demand References
- Supported protocols, headers & Budget Ledger 2.0: [references/protocols.md](references/protocols.md)
- Troubleshooting, error codes & cross-platform vault: [references/troubleshooting.md](references/troubleshooting.md)

## Project & Links
- GitHub Repository: https://github.com/lxwxy62-design/t3code-quota-panel
- Live Demo: https://lxwxy62-design.github.io/t3code-quota-panel/docs/demo.html
- Latest Release: https://github.com/lxwxy62-design/t3code-quota-panel/releases/latest
- Signed T3X Registry: `https://raw.githubusercontent.com/lxwxy62-design/t3code-quota-panel/main/registry/index.json`
- Issues & Protocol Requests: https://github.com/lxwxy62-design/t3code-quota-panel/issues
