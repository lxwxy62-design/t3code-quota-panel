#!/usr/bin/env python3
"""Bump version across VERSION, manifests, docs, and generated bundles."""
from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SEMVER_RE = re.compile(r"^\d+\.\d+\.\d+$")


def _read_lf(path: Path) -> str:
    return path.read_text(encoding="utf-8").replace("\r\n", "\n").replace("\r", "\n")


def _write_lf(path: Path, text: str) -> None:
    path.write_text(text, encoding="utf-8", newline="\n")


def bump_file(rel: str, old: str, new: str) -> None:
    path = ROOT / rel
    if not path.is_file():
        return
    src = _read_lf(path)
    dst = src.replace(f"v{old}", f"v{new}").replace(f'"{old}"', f'"{new}"')
    if dst != src:
        _write_lf(path, dst)
        print(f"BUMPED: {rel}")


def main() -> int:
    if len(sys.argv) != 2 or not SEMVER_RE.match(sys.argv[1].strip()):
        raise SystemExit("Usage: python -B -X utf8 scripts/bump_version.py X.Y.Z")
    new_ver = sys.argv[1].strip()
    old_ver = _read_lf(ROOT / "VERSION").strip()

    _write_lf(ROOT / "VERSION", f"{new_ver}\n")
    print(f"BUMPED: VERSION ({old_ver} -> {new_ver})")

    manifest_path = ROOT / "plugin.json"
    manifest = json.loads(_read_lf(manifest_path))
    manifest["version"] = new_ver
    _write_lf(manifest_path, json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
    print("BUMPED: plugin.json")

    mp_path = ROOT / ".claude-plugin" / "marketplace.json"
    mp = json.loads(_read_lf(mp_path))
    if isinstance(mp.get("metadata"), dict):
        mp["metadata"]["version"] = new_ver
    if isinstance(mp.get("plugins"), list) and mp["plugins"]:
        mp["plugins"][0]["version"] = new_ver
    _write_lf(mp_path, json.dumps(mp, ensure_ascii=False, indent=2) + "\n")
    print("BUMPED: .claude-plugin/marketplace.json")

    for rel in (
        "skills/t3-quota/SKILL.md",
        "README.md",
        "README.en.md",
        "docs/demo.html",
        "docs/COMMUNITY_POSTS.md",
    ):
        bump_file(rel, old_ver, new_ver)

    subprocess.run([sys.executable, "-B", "-X", "utf8", str(ROOT / "scripts" / "build_bundle.py")], cwd=ROOT, check=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
