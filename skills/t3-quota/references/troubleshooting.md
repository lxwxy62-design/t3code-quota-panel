# Troubleshooting Guide (`v2.0.0`)

1. **Run `python -B -X utf8 quota_cli.py doctor --strict`**
   - `frontend: "t3x"`: T3 Code Extensions mode is active.
   - `staleFallback`: transient 30-min per-source cache list (empty when healthy).
   - `relayErrors`: per-slug circuit breaker status (`401/403` backs off `600s`, `429` backs off `300s`, others `60/180/300/600s`).
   - `relayMetrics`: last successful `latencyMs` and `lastOkAt` epoch seconds.
2. **Error Codes**
   - `401 invalid_key`: Check env var or re-save key in Settings. Use **Retry** in Settings to bypass circuit breaker immediately.
   - `403 forbidden`: For `newapi-user`, verify both access token and `New-Api-User` ID; for Org APIs, ensure an Admin key is used.
   - `404 not_found`: Token balance endpoint disabled on the relay — switch to `newapi-user` or run **Detect**.
   - `unsafe_url`: Only `https://` or loopback `http://127.0.0.1` / `localhost` URLs are permitted.
3. **Secret Vault Backends**
   - Windows: async batched **DPAPI** (`CurrentUser`) in `~/.t3/dsh-go-quota/secrets.json`.
   - macOS: **Keychain** (`security`, service `t3-quota-panel`) with `0600` file fallback.
   - Linux: **Secret Service** (`secret-tool`) with `0600` file fallback.
4. **Support Bundle**
   - Run `python -B -X utf8 quota_cli.py export-diagnostics` and attach the output when filing a GitHub Issue. All tokens, `sk-*` keys, emails, and route paths are automatically scrubbed.
