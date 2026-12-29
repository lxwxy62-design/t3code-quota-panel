#!/usr/bin/env python3
"""Check for, download and verify T3 Quota Panel updates from GitHub Releases."""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
import urllib.error
import urllib.request
import zipfile
from pathlib import Path

VERSION = "0.2.7"
REPO = "lxwxy62-design/t3code-quota-panel"
LATEST_PAGE = f"https://github.com/{REPO}/releases/latest"
API_LATEST = f"https://api.github.com/repos/{REPO}/releases/latest"
UPDATES_DIR = Path.home() / ".t3" / "jade-quota-updates"
UA = f"t3code-quota-panel-updater/{VERSION}"


def _version_key(text: str) -> tuple[int, ...]:
    nums = re.findall(r"\d+", text.lstrip("vV"))
    return tuple(int(n) for n in nums) or (0,)


def _request(url: str, raw: bool = False, timeout: int = 25):
    headers = {"User-Agent": UA}
    headers["Accept"] = "*/*" if raw else "application/vnd.github+json"
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        data = resp.read()
    return data if raw else json.loads(data.decode("utf-8"))


def _latest():
    doc = _request(API_LATEST)
    tag = str(doc.get("tag_name") or "").lstrip("v")
    assets = {str(a.get("name")): str(a.get("browser_download_url")) for a in doc.get("assets") or []}
    return tag, str(doc.get("html_url") or LATEST_PAGE), assets, str(doc.get("body") or "")


def cmd_check(_args) -> int:
    print(f"Installed: v{VERSION}")
    print(f"Latest:    {LATEST_PAGE}")
    try:
        tag, url, assets, _ = _latest()
    except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, ValueError) as exc:
        print(f"Could not read GitHub Releases: {type(exc).__name__}: {exc}")
        print(f"Open {LATEST_PAGE} in a browser to check manually.")
        return 1
    print(f"Remote:    v{tag} ({url})")
    if not tag:
        print("Latest release has no version tag.")
        return 1
    if _version_key(tag) > _version_key(VERSION):
        print(f"Update available: v{VERSION} -> v{tag}")
        archive = next((name for name in assets if name.lower().endswith(".zip")), "")
        if archive:
            print(f"Download with: python update.py download")
        return 2
    print("You are up to date.")
    return 0


def _safe_extract(archive: Path, dest: Path) -> None:
    dest.mkdir(parents=True, exist_ok=True)
    root = dest.resolve()
    with zipfile.ZipFile(archive) as zf:
        for info in zf.infolist():
            target = (dest / info.filename).resolve()
            if root not in target.parents and target != root:
                raise RuntimeError(f"Refusing unsafe archive path: {info.filename}")
        zf.extractall(dest)


def cmd_download(_args) -> int:
    tag, page, assets, _ = _latest()
    if not tag:
        print("Latest release has no version tag.")
        return 1
    archive_name = next((name for name in assets if name.lower().endswith(".zip")), "")
    if not archive_name:
        print(f"No .zip asset found in release v{tag}; open {page} manually.")
        return 1
    if _version_key(tag) < _version_key(VERSION):
        print(f"Latest release v{tag} is older than installed v{VERSION}.")
        return 1
    target_dir = UPDATES_DIR / f"v{tag}"
    target_dir.mkdir(parents=True, exist_ok=True)
    archive_path = target_dir / archive_name
    print(f"Downloading {archive_name} ...")
    data = _request(assets[archive_name], raw=True, timeout=120)
    archive_path.write_bytes(data)
    digest = hashlib.sha256(data).hexdigest()
    sums = next((url for name, url in assets.items() if name.lower() in ("sha256sums.txt", "sha256sums")), "")
    expected = ""
    if sums:
        text = _request(sums, raw=True, timeout=30).decode("utf-8", "replace")
        for line in text.splitlines():
            parts = line.split()
            if len(parts) >= 2 and parts[-1].lstrip("*") == archive_name:
                expected = parts[0].lower()
                break
    if expected:
        if digest != expected:
            archive_path.unlink(missing_ok=True)
            print(f"Checksum mismatch for {archive_name}.")
            print(f"expected {expected}")
            print(f"actual   {digest}")
            return 1
        print(f"SHA-256 verified: {digest}")
    else:
        print(f"Downloaded SHA-256 (no SHA256SUMS asset found): {digest}")
    extracted = target_dir / "package"
    if extracted.exists():
        import shutil
        shutil.rmtree(extracted)
    _safe_extract(archive_path, extracted)
    print(f"Extracted to: {extracted}")
    print("")
    print("Apply this update:")
    print("  1. Close T3 Code completely.")
    print(f"  2. Run: python \"{extracted / 'install.py'}\" install")
    print("  3. Reopen T3 Code.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Check or download T3 Quota Panel updates.")
    sub = parser.add_subparsers(dest="command")
    sub.add_parser("check", help="compare the installed version with the latest GitHub release")
    sub.add_parser("download", help="download, verify and extract the latest release")
    parser.add_argument("--version", action="version", version=VERSION)
    args = parser.parse_args()
    if args.command == "check":
        return cmd_check(args)
    if args.command == "download":
        return cmd_download(args)
    parser.print_help()
    return 0


if __name__ == "__main__":
    sys.exit(main())
