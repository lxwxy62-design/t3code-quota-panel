#!/usr/bin/env python3
"""Single-command verification, release packaging, mirror sync, and live t3x-server hot-reload.

Zero third-party dependencies. Never kills or restarts T3 Code, never deletes mirror skill/ Junctions,
and preserves every non-t3-quota-panel extension entry in ~/.t3/userdata/t3x-server/index.json.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
T3X_SERVER_DIR = Path.home() / ".t3" / "userdata" / "t3x-server"
EXT_ID = "t3-quota-panel"
EXCLUDED_DIRS = {".git", "__pycache__", "dist", ".tmp", "node_modules", ".pytest_cache"}
EXCLUDED_FILES = {".DS_Store"}


def _read_version() -> str:
    return (ROOT / "VERSION").read_text(encoding="utf-8").strip()


def _sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def _run(cmd: list[str], cwd: Path = ROOT, check: bool = True) -> subprocess.CompletedProcess[str]:
    print(f"[ship] $ {' '.join(cmd)}", flush=True)
    res = subprocess.run(cmd, cwd=str(cwd), text=True, capture_output=False)
    if check and res.returncode != 0:
        raise SystemExit(f"[ship] FAILED ({res.returncode}): {' '.join(cmd)}")
    return res


def _run_capture(cmd: list[str], cwd: Path = ROOT) -> str:
    res = subprocess.run(cmd, cwd=str(cwd), text=True, capture_output=True, encoding="utf-8", errors="replace")
    if res.returncode != 0:
        raise SystemExit(f"[ship] FAILED ({res.returncode}): {' '.join(cmd)}\n{res.stderr.strip()}")
    return res.stdout


def _check_guards() -> None:
    manifest = json.loads((ROOT / "plugin.json").read_text(encoding="utf-8"))
    zh_len = len(manifest.get("description") or "")
    en_len = len(((manifest.get("locales") or {}).get("en") or {}).get("description") or "")
    if zh_len > 300 or en_len > 300:
        raise SystemExit(f"[ship] plugin.json description exceeds 300 chars (zh={zh_len}, en={en_len})")
    if manifest.get("version") != _read_version():
        raise SystemExit(f"[ship] VERSION ({_read_version()}) != plugin.json ({manifest.get('version')})")

    pat = re.compile(r"\u53cd\u4ee3|reverse[\s-]*proxy|\bproxied\b", re.I)
    hits: list[str] = []
    exts = {".py", ".js", ".mjs", ".md", ".json", ".yml", ".ps1", ".sh", ".yaml", ".css", ".ts", ".html"}
    for p in sorted(ROOT.rglob("*")):
        if not p.is_file() or any(part in EXCLUDED_DIRS for part in p.parts) or "screenshots" in p.parts:
            continue
        if p.suffix not in exts:
            continue
        for idx, line in enumerate(p.read_text(encoding="utf-8", errors="ignore").splitlines(), 1):
            if pat.search(line):
                hits.append(f"{p.relative_to(ROOT)}:{idx}")
    if hits:
        raise SystemExit(f"[ship] Restricted wording found: {hits[:20]}")

    ui_ban = ("bal-meta", "buildAvgText", "\u7ea6\u53ef\u7528", "Avg -")
    uh = [
        f"{p.name}:{tok}"
        for p in sorted((ROOT / "src" / "ui").glob("*"))
        if p.is_file()
        for tok in ui_ban
        if tok in p.read_text(encoding="utf-8", errors="ignore")
    ]
    if uh:
        raise SystemExit(f"[ship] Banned UI wording found: {uh}")
    print(f"[ship] Guards OK (zh={zh_len}/300, en={en_len}/300)", flush=True)


def _has_compatible_legacy_asar() -> bool:
    try:
        sys.path.insert(0, str(ROOT))
        from legacy import install as legacy_install
        if not legacy_install.target.is_file():
            return False
        raw_sha = legacy_install.sha(legacy_install.target.read_bytes())
        if raw_sha == legacy_install.stock_sha:
            return True
        bak = legacy_install.backup / (raw_sha + ".original.asar")
        return bak.is_file() and legacy_install.sha(bak.read_bytes()) == legacy_install.stock_sha
    except Exception:
        return False


def run_gates(*, skip_ui: bool = False, with_screenshots: bool = False, build_zip: bool = True) -> str:
    py = sys.executable
    _run([py, "-B", "-X", "utf8", "scripts/build_bundle.py", "--check"])
    _run([py, "-B", "-X", "utf8", "scripts/validate_schemas.py"])
    _check_guards()
    for p in sorted((ROOT / "src" / "ui").glob("*.js")) + sorted((ROOT / "src" / "t3x" / "web").glob("*.js")) + sorted((ROOT / "src" / "t3x" / "server").glob("*.mjs")):
        _run(["node", "--check", str(p)])
    for name in ("quota.js", "t3x-web.js", "t3x-server.mjs", "tests/test_t3x_server.mjs"):
        _run(["node", "--check", str(ROOT / name)])
    _run([py, "-B", "-X", "utf8", "-m", "unittest", "test_service.py"])
    _run(["node", "--test", "tests/test_t3x_server.mjs"])
    if not skip_ui:
        cmd = [py, "-B", "-X", "utf8", "tests/test_t3x_ui.py"]
        if with_screenshots:
            cmd.append("--screenshots")
        _run(cmd)
    if _has_compatible_legacy_asar():
        _run([py, "-B", "-X", "utf8", "legacy/test.py"])
    else:
        print("[ship] Skipped legacy/test.py (no matching legacy stock server.asar)", flush=True)
    doc_out = _run_capture([py, "-B", "-X", "utf8", "quota_cli.py", "doctor"])
    doc = json.loads(doc_out)
    print(f"[ship] doctor CLI OK (version={doc.get('version')}, vault={doc.get('vaultBackend')})", flush=True)
    if build_zip:
        _run([py, "-B", "-X", "utf8", "scripts/build_release.py"])
        ver = _read_version()
        dist = ROOT / "dist"
        keep_name = f"t3code-quota-panel-v{ver}.zip"
        for z in dist.glob("t3code-quota-panel-v*.zip"):
            if z.name != keep_name:
                z.unlink()
                print(f"[ship] Pruned stale local package: {z.name}", flush=True)
    return _read_version()


def _copy_clean_tree(src: Path, dst: Path, *, preserve_names: set[str] | None = None) -> None:
    preserve = preserve_names or set()
    dst.mkdir(parents=True, exist_ok=True)
    for item in src.iterdir():
        if item.name in EXCLUDED_DIRS or item.name in EXCLUDED_FILES or item.name in preserve:
            continue
        target = dst / item.name
        if item.is_dir():
            if target.exists() and not target.is_symlink():
                shutil.rmtree(target)
            shutil.copytree(item, target, ignore=shutil.ignore_patterns("__pycache__", "*.pyc", "*.log", ".DS_Store"))
        else:
            shutil.copy2(item, target)


def sync_mirror(mirror_dir: Path) -> None:
    if not mirror_dir.exists():
        mirror_dir.mkdir(parents=True, exist_ok=True)
    # Never delete or replace mirror/skill/ — it is an active Windows Junction target for agent skills.
    _copy_clean_tree(ROOT, mirror_dir, preserve_names={"skill"})
    src_skill = ROOT / "skills" / "t3-quota"
    dst_skill = mirror_dir / "skill" / "t3-quota"
    if src_skill.is_dir() and dst_skill.is_dir():
        for item in src_skill.rglob("*"):
            if item.is_file() and "__pycache__" not in item.parts:
                rel = item.relative_to(src_skill)
                out = dst_skill / rel
                out.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(item, out)
        print(f"[ship] Updated skill/t3-quota in-place (Junction preserved): {dst_skill}", flush=True)
    print(f"[ship] Mirror synced: {mirror_dir}", flush=True)


def hot_reload_t3x_server() -> None:
    ver = _read_version()
    srv_src = ROOT / "t3x-server.mjs"
    if not srv_src.is_file():
        raise SystemExit("[ship] Missing t3x-server.mjs")
    digest = _sha256_file(srv_src)
    code_dir = T3X_SERVER_DIR / "code" / EXT_ID
    code_dir.mkdir(parents=True, exist_ok=True)
    dst_mjs = code_dir / f"{digest}.mjs"
    if not dst_mjs.is_file():
        tmp_mjs = code_dir / f".{digest}.{os.getpid()}.tmp"
        shutil.copy2(srv_src, tmp_mjs)
        tmp_mjs.replace(dst_mjs)

    idx_path = T3X_SERVER_DIR / "index.json"
    idx_doc = json.loads(idx_path.read_text(encoding="utf-8-sig"))
    exts = list(idx_doc.get("extensions") or [])
    rel_file = f"code/{EXT_ID}/{digest}.mjs"
    updated = False
    new_exts = []
    for entry in exts:
        if isinstance(entry, dict) and entry.get("id") == EXT_ID:
            new_exts.append({"id": EXT_ID, "version": ver, "file": rel_file, "sha256": digest})
            updated = True
        else:
            new_exts.append(entry)
    if not updated:
        new_exts.append({"id": EXT_ID, "version": ver, "file": rel_file, "sha256": digest})
    idx_doc["extensions"] = new_exts

    tmp_idx = T3X_SERVER_DIR / f".index.json.{os.getpid()}.tmp"
    tmp_idx.write_text(json.dumps(idx_doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    tmp_idx.replace(idx_path)
    print(f"[ship] Hot-reloaded index.json -> {EXT_ID}@{ver} ({digest[:12]}...)", flush=True)

    status_path = T3X_SERVER_DIR / "status.json"
    for _ in range(20):
        time.sleep(0.5)
        if not status_path.is_file():
            continue
        try:
            st = json.loads(status_path.read_text(encoding="utf-8-sig"))
            info = (st.get("extensions") or {}).get(EXT_ID) or {}
            if info.get("sha256") == digest and info.get("state") == "running":
                print(f"[ship] Live t3x-server confirmed {EXT_ID}@{info.get('version')} running.", flush=True)
                for old_file in code_dir.glob("*.mjs"):
                    if old_file.name != f"{digest}.mjs":
                        try:
                            old_file.unlink()
                            print(f"[ship] Removed old bundle: {old_file.name}", flush=True)
                        except OSError:
                            pass
                break
        except (OSError, ValueError):
            pass
    else:
        print(f"[ship] WARNING: status.json did not confirm {EXT_ID}@{ver} running within 10s.", file=sys.stderr)
    print(
        f"[ship] Reminder: t3x-server backend is now v{ver} (no T3 restart). "
        "Click Update/Reload on T3 Quota Panel in T3 Code Extensions to switch the browser web bundle.",
        flush=True,
    )


def publish_release(repo: str, *, skip_ui: bool = False) -> None:
    ver = run_gates(skip_ui=skip_ui, build_zip=True)
    tag = f"v{ver}"
    dist_zip = ROOT / "dist" / f"t3code-quota-panel-{tag}.zip"
    sums_txt = ROOT / "dist" / "SHA256SUMS.txt"
    tmp_root = Path(tempfile.mkdtemp(prefix="t3qp-pub-"))
    clone_dir = tmp_root / "repo"
    try:
        _run(["git", "clone", "--depth", "1", f"https://github.com/{repo}.git", str(clone_dir)])
        _run(["git", "config", "core.autocrlf", "false"], cwd=clone_dir)
        last_author = _run_capture(["git", "log", "-1", "--format=%an|%ae"], cwd=clone_dir).strip()
        if "|" in last_author:
            an, ae = last_author.split("|", 1)
        else:
            an, ae = repo.split("/", 1)[0], f"{repo.split('/', 1)[0]}@users.noreply.github.com"
        _run(["git", "config", "user.name", an.strip() or repo.split("/", 1)[0]], cwd=clone_dir)
        _run(["git", "config", "user.email", ae.strip() or f"{repo.split('/', 1)[0]}@users.noreply.github.com"], cwd=clone_dir)
        for child in list(clone_dir.iterdir()):
            if child.name == ".git":
                continue
            if child.is_dir():
                shutil.rmtree(child)
            else:
                child.unlink()
        _copy_clean_tree(ROOT, clone_dir)
        _run(["git", "add", "-A"], cwd=clone_dir)
        status = _run_capture(["git", "status", "--porcelain"], cwd=clone_dir).strip()
        if status:
            _run(["git", "commit", "-m", f"release({tag}): S1-S3 stability, V1-V3 polish, T1 doctor & T2 release automation"], cwd=clone_dir)
        _run(["git", "tag", "-f", "-a", tag, "-m", f"Release {tag}"], cwd=clone_dir)
        _run(["git", "push", "origin", "main"], cwd=clone_dir)
        _run(["git", "push", "origin", tag, "--force"], cwd=clone_dir)

        notes = (
            f"## T3 Quota Panel {tag}\n\n"
            "- **S1**: Flattened Antigravity `Claude / GPT` auxiliary rows directly into `section.group` (zero nested `subgrid` + animation layer drop) and added DOM diff signature skipping.\n"
            "- **S2**: Per-source backoff circuit breaker, max 4 concurrent relay probes, atomic `.bak` backups with corruption recovery, and visibility-aware polling.\n"
            "- **S3**: Per-carrier render isolation and RPC timeout guards.\n"
            "- **V1–V3**: Higher-contrast auxiliary labels, slim track polish + narrow-width floor, and trend chart Y-axis gutter with crosshair scrub.\n"
            "- **T1–T2**: Unified bilingual `doctor` (`Ctrl+K` + CLI) checking frontend/backend version sync & storage integrity, plus `scripts/ship_release.py` and CI checks.\n"
        )
        # Wait for GitHub Actions release.yml to build and attest provenance for this tag.
        run_id = ""
        for _ in range(18):
            time.sleep(3)
            out = _run_capture(["gh", "run", "list", "--repo", repo, "--workflow", "release.yml", "--limit", "5", "--json", "databaseId,headBranch,status,conclusion"])
            runs = json.loads(out)
            matched = next((r for r in runs if r.get("headBranch") == tag), None)
            if matched:
                run_id = str(matched.get("databaseId") or "")
                break
        if run_id:
            print(f"[ship] Waiting for Release workflow run {run_id} ({tag})...", flush=True)
            _run(["gh", "run", "watch", run_id, "--repo", repo, "--exit-status"])
        else:
            print(f"[ship] No Release workflow run appeared for {tag}; checking release directly.", flush=True)

        rel_check = subprocess.run(["gh", "release", "view", tag, "--repo", repo], capture_output=True, text=True)
        if rel_check.returncode == 0:
            _run([
                "gh", "release", "edit", tag,
                "--repo", repo, "--title", f"{tag} — 扁平零闪隐附属池、退避熔断与备份自愈、doctor 体检及一键发版", "--notes", notes, "--latest",
            ])
        else:
            _run([
                "gh", "release", "create", tag, str(dist_zip), str(sums_txt),
                "--repo", repo, "--title", f"{tag} — 扁平零闪隐附属池、退避熔断与备份自愈、doctor 体检及一键发版", "--notes", notes, "--latest",
            ])

        existing = _run_capture(["gh", "release", "list", "--repo", repo, "--json", "tagName", "--limit", "50"])
        for rel in json.loads(existing):
            old_tag = rel.get("tagName")
            if old_tag and old_tag != tag:
                _run(["gh", "release", "delete", old_tag, "--yes", "--cleanup-tag", "--repo", repo])
                print(f"[ship] Deleted superseded release & tag: {old_tag}", flush=True)
    finally:
        shutil.rmtree(tmp_root, ignore_errors=True)


def main() -> int:
    ap = argparse.ArgumentParser(description="Verify, package, sync, hot-reload, or publish T3 Quota Panel.")
    ap.add_argument("--dry-run", action="store_true", help="Run all local gates and build release zip without publishing.")
    ap.add_argument("--skip-ui", action="store_true", help="Skip Playwright UI E2E suite during gates.")
    ap.add_argument("--screenshots", action="store_true", help="Refresh screenshots during Playwright UI E2E.")
    ap.add_argument("--hot-reload", action="store_true", help="Atomically hot-reload live t3x-server without restarting T3 Code.")
    ap.add_argument("--sync-mirror", default="", help="Sync clean project files into mirror directory (preserving skill/ Junction).")
    ap.add_argument("--publish", action="store_true", help="Run gates, push main + tag, publish GitHub Release, prune old releases.")
    ap.add_argument("--repo", default="lxwxy62-design/t3code-quota-panel", help="GitHub owner/repo for --publish.")
    args = ap.parse_args()

    if not any((args.dry_run, args.hot_reload, args.sync_mirror, args.publish)):
        args.dry_run = True

    if args.publish:
        publish_release(args.repo, skip_ui=args.skip_ui)
    elif args.dry_run:
        run_gates(skip_ui=args.skip_ui, with_screenshots=args.screenshots, build_zip=True)
    if args.sync_mirror:
        sync_mirror(Path(args.sync_mirror))
    if args.hot_reload:
        hot_reload_t3x_server()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
