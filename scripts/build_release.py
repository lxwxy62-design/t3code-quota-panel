#!/usr/bin/env python3
"""Build dual distributable release zips (full repo + slim T3X plugin) and SHA256SUMS.txt."""
from __future__ import annotations

import hashlib
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INCLUDE_FILES = [
    "README.md", "README.en.md", "LICENSE", "CHANGELOG.md", "VERSION",
    "CONTRIBUTING.md", "SECURITY.md", "jsconfig.json", "relays.json.example",
    "plugin.json", "t3x-web.js", "t3x-server.mjs",
    "update.py", "all_quota_source.py",
    "quota_cli.py", "quota.js", "test_service.py",
]
INCLUDE_DIRS = [".claude-plugin", "src", "scripts", "skills", "tests", "docs", "screenshots", "schemas", "types", "registry", "legacy"]
SLIM_PLUGIN_FILES = [
    "plugin.json",
    "quota.js",
    "t3x-web.js",
    "t3x-server.mjs",
    "registry/index.json",
    "LICENSE",
    "README.md",
]


def collect() -> list[Path]:
    files = []
    for name in INCLUDE_FILES:
        path = ROOT / name
        if not path.is_file():
            raise SystemExit(f"Missing required file: {name}")
        files.append(path)
    for folder in INCLUDE_DIRS:
        base = ROOT / folder
        if not base.is_dir():
            continue
        for path in sorted(base.rglob("*")):
            if not path.is_file():
                continue
            if "__pycache__" in path.parts or path.suffix in (".pyc", ".log"):
                continue
            files.append(path)
    return files


def _write_zip(archive: Path, files: list[Path]) -> str:
    with zipfile.ZipFile(archive, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for path in files:
            zf.write(path, path.relative_to(ROOT).as_posix())
    return hashlib.sha256(archive.read_bytes()).hexdigest()


def main() -> int:
    version = (ROOT / "VERSION").read_text(encoding="utf8").strip()
    dist = ROOT / "dist"
    dist.mkdir(exist_ok=True)
    for old_zip in dist.glob("t3code-quota-panel-*.zip"):
        try:
            old_zip.unlink()
        except OSError:
            pass

    full_name = f"t3code-quota-panel-v{version}.zip"
    full_path = dist / full_name
    full_files = collect()
    full_sha = _write_zip(full_path, full_files)

    slim_name = f"t3code-quota-panel-plugin-v{version}.zip"
    slim_path = dist / slim_name
    slim_files = [ROOT / rel for rel in SLIM_PLUGIN_FILES]
    for path in slim_files:
        if not path.is_file():
            raise SystemExit(f"Missing required slim plugin file: {path.relative_to(ROOT).as_posix()}")
    slim_sha = _write_zip(slim_path, slim_files)

    sums = dist / "SHA256SUMS.txt"
    sums.write_text(
        f"{full_sha}  {full_name}\n{slim_sha}  {slim_name}\n",
        encoding="utf8",
    )
    print(f"Built {full_path.relative_to(ROOT)} ({full_path.stat().st_size} bytes, {len(full_files)} entries)")
    print(f"SHA-256 {full_sha}")
    print(f"Built {slim_path.relative_to(ROOT)} ({slim_path.stat().st_size} bytes, {len(slim_files)} entries)")
    print(f"SHA-256 {slim_sha}")
    if slim_path.stat().st_size >= 180 * 1024:
        raise SystemExit(f"Slim plugin zip exceeds 180 KB: {slim_path.stat().st_size} bytes")
    return 0


if __name__ == "__main__":
    sys.exit(main())
