#!/usr/bin/env python3
"""Modular Playwright Chromium E2E test runner for T3 Quota Panel (T3X mode).

Pass --screenshots to regenerate all 8 2x PNG showcase assets under screenshots/.
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from tests.ui.harness import HARNESS_HTML, mock_js
from tests.ui.screenshots import generate_screenshots
from tests.ui.test_balances_and_settings import run_balances_and_settings_tests
from tests.ui.test_card_and_popover import run_card_and_popover_tests

SHOT_DIR = ROOT / "screenshots"


def run_tests(save_shots: bool) -> int:
    quota_js = (ROOT / "quota.js").read_text(encoding="utf-8")
    t3x_web_js = (ROOT / "t3x-web.js").read_text(encoding="utf-8")
    console_errors: list[str] = []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        try:
            ctx = browser.new_context(viewport={"width": 1100, "height": 900}, device_scale_factor=2)
            page = ctx.new_page()
            page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: console_errors.append(str(e)))
            page.set_content(HARNESS_HTML)
            page.add_script_tag(content=mock_js())
            page.add_script_tag(content=quota_js)

            run_card_and_popover_tests(page, t3x_web_js)
            run_balances_and_settings_tests(page, t3x_web_js)
            assert not console_errors, console_errors
            ctx.close()

            if save_shots:
                generate_screenshots(browser, SHOT_DIR, quota_js, t3x_web_js)
        finally:
            browser.close()
    print("ALL_100_UI_E2E_OK" + ("_WITH_SCREENSHOTS" if save_shots else ""))
    return 0


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--screenshots", action="store_true")
    raise SystemExit(run_tests(ap.parse_args().screenshots))
