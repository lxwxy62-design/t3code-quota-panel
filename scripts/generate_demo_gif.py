#!/usr/bin/env python3
"""Generate a crisp 12-second animated walkthrough GIF from docs/demo.html."""
from __future__ import annotations

import io
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
DEMO_URL = (ROOT / "docs" / "demo.html").resolve().as_uri()
OUT_GIF = ROOT / "screenshots" / "demo-walkthrough.gif"
MAX_BYTES = 1_200_000


def _set_caption(page, text: str) -> None:
    page.evaluate(
        """(caption) => {
            let el = document.getElementById("__demo_caption");
            if (!el) {
                el = document.createElement("div");
                el.id = "__demo_caption";
                el.style.cssText = [
                    "position:fixed",
                    "left:50%",
                    "bottom:14px",
                    "transform:translateX(-50%)",
                    "padding:5px 12px",
                    "border-radius:999px",
                    "font:500 11.5px/1.3 system-ui,-apple-system,sans-serif",
                    "letter-spacing:0.01em",
                    "z-index:2147483647",
                    "box-shadow:0 4px 14px rgba(0,0,0,0.16)",
                    "white-space:nowrap",
                ].join(";");
                document.body.appendChild(el);
            }
            const dark = document.documentElement.classList.contains("dark");
            el.style.background = dark ? "rgba(38,38,48,0.94)" : "rgba(44,41,36,0.90)";
            el.style.color = "#f6f5f2";
            el.style.border = dark ? "1px solid rgba(255,255,255,0.12)" : "1px solid rgba(255,255,255,0.08)";
            el.textContent = caption;
        }""",
        text,
    )


def _grab_frame(page, caption: str) -> Image.Image:
    _set_caption(page, caption)
    page.wait_for_timeout(260)
    raw = page.screenshot(type="png")
    img = Image.open(io.BytesIO(raw)).convert("RGB")
    return img


def main() -> int:
    scenes: list[tuple[Image.Image, int]] = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 760, "height": 820}, device_scale_factor=1)
        page.goto(DEMO_URL, wait_until="load")
        page.wait_for_timeout(350)

        # Hide links/hint and tighten spacing so the full card + alert strip + caption never overlap.
        page.evaluate("""() => {
            document.body.style.padding = '16px 24px 54px';
            const st = document.querySelector('.stage');
            if (st) st.style.gap = '10px';
            const h = document.querySelector('.hint');
            if (h) h.style.display = 'none';
            const l = document.querySelector('.links-bar');
            if (l) l.style.display = 'none';
        }""")

        chev = page.locator(".chev-btn").first
        menu = page.locator(".menu-btn").first

        # 1. Collapsed slim 3px summary bars (light)
        chev.click()
        scenes.append((_grab_frame(page, "1/6 · Collapsed 3px Summary Bars (Light)"), 2000))

        # 2. Expanded multi-agent + balances card (light)
        chev.click()
        scenes.append((_grab_frame(page, "2/6 · 20+ Agents, OpenCode Go & Relay Balances"), 2200))

        # 3. Quick menu popover (mode, summary style, language & visibility)
        menu.click()
        scenes.append((_grab_frame(page, "3/6 · Quick Menu: Mode, Style, Lang & Filters"), 2000))

        # 4. Collapsed Ring summary toggle
        page.keyboard.press("Escape")
        page.wait_for_timeout(120)
        page.locator("#bRing").click()
        chev.click()
        scenes.append((_grab_frame(page, "4/6 · Toggle Ring Summary Anytime"), 1800))

        # 5. Dark + English expanded card
        page.locator("#bRing").click()
        chev.click()
        page.locator("#bTheme").click()
        page.locator("#bLang").click()
        scenes.append((_grab_frame(page, "5/6 · Dark Theme + Auto Bilingual EN/ZH"), 2200))

        # 6. Critical Alert + Tray ring & Webhook preview
        page.locator("#bAlert").click()
        page.evaluate("() => window.scrollTo(0, document.body.scrollHeight)")
        scenes.append((_grab_frame(page, "6/6 · Critical Alert + Tray Ring & Webhook"), 2400))

        browser.close()

    # Build a crisp quantized palette per frame without heavy dithering for small flat-UI output.
    colors = 192
    for attempt in range(3):
        frames = [
            im.quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
            for im, _ in scenes
        ]
        durations = [ms for _, ms in scenes]
        OUT_GIF.parent.mkdir(parents=True, exist_ok=True)
        frames[0].save(
            OUT_GIF,
            format="GIF",
            save_all=True,
            append_images=frames[1:],
            duration=durations,
            loop=0,
            optimize=True,
        )
        size = OUT_GIF.stat().st_size
        print(f"GIF pass {attempt + 1} (colors={colors}): {size} bytes -> {OUT_GIF.relative_to(ROOT)}")
        if size < MAX_BYTES:
            return 0
        colors = max(64, colors // 2)

    raise SystemExit(f"GIF exceeds {MAX_BYTES} bytes: {OUT_GIF.stat().st_size}")


if __name__ == "__main__":
    raise SystemExit(main())
