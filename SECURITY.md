# Security Policy

## Threat Model & Guarantees

- **Zero Telemetry**: T3 Quota Panel sends no analytics, crash reports, or third-party tracking. External network requests go only to configured provider/relay quota endpoints, OpenCode's official quota API, and GitHub Releases when the user runs `update.py`.
- **Loopback Collector Isolation**: The optional local collector binds strictly to `127.0.0.1:48673` on a random secret route token (`/quota/<token>`) and rejects browser `Origin` / `Sec-Fetch-Site` requests.
- **SSRF & Redirect Guard**: Only `https://` or loopback `http://127.0.0.1` / `localhost` / `::1` base URLs are accepted. All HTTP redirects are blocked (`redirect: "error"` / `_NoRedirectHandler`). Custom JSON endpoints must start with `/` and reject `..` and `://`.
- **Cross-Platform Secret Vault**: Plaintext keys are never written to `relays.json`, logs, or exported templates (`relaysExport` strips secrets, `secretRef`, `userId`, and header values).
  - **Windows**: Async batched `DPAPI` (`CurrentUser` scope) in `~/.t3/dsh-go-quota/secrets.json`.
  - **macOS**: System Keychain (`security`, service `t3-quota-panel`), with `0600` file fallback when unavailable.
  - **Linux**: Secret Service (`secret-tool`), with `0600` file fallback when headless.
- **Header Sanitization**: Forbidden headers (`Host`, `Authorization`, `Cookie`, `Proxy-Authorization`, `Content-Length`, `Transfer-Encoding`, `Connection`) and CRLF injections are stripped.
- **Diagnostics Scrubbing**: `export-diagnostics` redacts `Bearer` tokens, `sk-*` keys, `/quota/<token>` routes, and email addresses before output.

## Reporting a Vulnerability

Please report security issues privately via GitHub Security Advisories on [`lxwxy62-design/t3code-quota-panel`](https://github.com/lxwxy62-design/t3code-quota-panel/security/advisories/new) instead of opening a public issue. Include reproduction steps and output from `quota_cli.py export-diagnostics` (never attach `secrets.json` or `route`).
