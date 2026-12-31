#!/usr/bin/env python3
"""Build the distributable release zip and SHA256SUMS.txt."""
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


def collect():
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


def main() -> int:
    version = (ROOT / "VERSION").read_text(encoding="utf8").strip()
    name = f"t3code-quota-panel-v{version}.zip"
    dist = ROOT / "dist"
    dist.mkdir(exist_ok=True)
    archive = dist / name
    files = collect()
    with zipfile.ZipFile(archive, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for path in files:
            zf.write(path, path.relative_to(ROOT).as_posix())
    digest = hashlib.sha256(archive.read_bytes()).hexdigest()
    sums = dist / "SHA256SUMS.txt"
    sums.write_text(f"{digest}  {name}\n", encoding="utf8")
    print(f"Built {archive.relative_to(ROOT)} ({archive.stat().st_size} bytes)")
    print(f"SHA-256 {digest}")
    print(f"Entries {len(files)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
