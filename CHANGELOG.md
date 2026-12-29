# Changelog

## 0.2.2 - 2026-12-29

- 迁移发布账号到 `lxwxy62-design`，更新仓库、Release、T3X 及 Skill 链接。
- 文档与社区说明改为中文为主，保留英文 README。
- 保持 v0.2.1 的 T3X 扩展与线程内卡片功能不变。

## 0.2.1 - 2026-12-29

- Added T3 Code Extensions (T3X) support: `plugin.json` + `t3x-web.js` render the quota card in the T3X sidebar and full page, listed through the `t3code-extension` GitHub topic.
- Kept the version-pinned stock `server.asar` installer for the in-thread card.
- Updated remote updater to v0.2.1.

## 0.2.0 - 2026-12-29

- Compact, native-looking quota card embedded in T3 Code thread details.
- Codex, Antigravity and OpenCode Go usage with 5-hour / weekly / monthly windows.
- Official brand icons and dynamic plan labels (no hard-coded channel names).
- Remaining-mode segmented control, per-row reset countdown tooltips and stale indicators.
- 24-hour / 7-day observed trend cards with brand-coloured area charts.
- Fresh-data-only routing hints with 70% warning and 90% critical states.
- Local loopback HTTP quota source with adaptive sampling and optional DSH OpenCode Go reader.
- Resilient OpenCode Go fetch: 3 retries with backoff, 429 `Retry-After` support, detailed error logging.
- Frontend last-good fallback: temporarily empty sources keep their last successful reading, clearly marked as cached.
- Version-pinned installer that verifies the T3 Code build, creates a stock backup and rolls back failed installs.
- Bilingual documentation, screenshots, GitHub release workflow and `update.py` remote update checker.

## 0.1.0

- Initial internal prototype (not publicly released).
