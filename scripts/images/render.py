"""Renders the link-preview images (assets/og.png, assets/og-de.png) and the app icons (assets/icon-*.png, assets/apple-touch-icon.png).

The workflow .github/workflows/images.yml runs it on GitHub whenever this file changes and commits the two preview images.
To run it by hand: pip install playwright pillow, python -m playwright install chromium, then python scripts/images/render.py.
Playwright's Chromium loads the site's real fonts (IBM Plex from Google Fonts).
"""
import asyncio
import pathlib

from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]

PREVIEWS = {
    "og.png": {"lang": "en", "line1": "Your data.", "line2": "Stays yours.",
               "chips": ["PDF tools", "Speed test", "HEIC to JPG", "Passwords", "DNS", "Subnets"]},
    "og-de.png": {"lang": "de", "line1": "Ihre Daten.", "line2": "Bleiben bei Ihnen.",
                  "chips": ["PDF-Tools", "Speedtest", "HEIC zu JPG", "Passwörter", "DNS", "Subnetze"]},
}

TOWER = ('<path d="M9 38V13h5v4h4.5v-4h4v4h4v-4h4v4H35v-4h4v25Z" fill="#ff6b4a"/>'
         '<path d="M17 38V28.5a7 7 0 0 1 14 0V38Z" fill="#1b1b1f"/>'
         '<path d="M21 22.5V38M24 21.6V38M27 22.5V38M17 31h14" fill="none" stroke="#ff6b4a" stroke-width="1.8"/>')

PREVIEW_HTML = """<!doctype html><html lang="{lang}"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@500&family=IBM+Plex+Sans:wght@500;700&display=block">
<style>
html,body{{margin:0;width:1200px;height:630px;overflow:hidden;background:#121214;font-family:"IBM Plex Sans",sans-serif;color:#ededf0}}
.bg{{position:absolute;inset:0;background-image:linear-gradient(to right,rgba(161,161,170,.07) 1px,transparent 1px),linear-gradient(to bottom,rgba(161,161,170,.07) 1px,transparent 1px);background-size:40px 40px;
-webkit-mask-image:radial-gradient(ellipse 75% 95% at 85% 0%,#000 25%,transparent 75%)}}
.glow{{position:absolute;width:900px;height:900px;right:-300px;top:-480px;background:radial-gradient(circle,rgba(255,107,74,.2),transparent 62%)}}
.c{{position:absolute;left:80px;top:72px;right:80px}}
.brand{{display:flex;align-items:center;gap:20px;font-family:"IBM Plex Mono",monospace;font-weight:500;font-size:30px}}
.brand svg{{width:60px;height:60px}}
h1{{font-size:96px;line-height:1.04;letter-spacing:-.028em;font-weight:700;margin:96px 0 0}}
h1 span{{display:block}}.a{{color:#ff6b4a}}
.chips{{position:absolute;left:80px;bottom:78px;display:flex;gap:12px}}
.chip{{font-size:24px;font-weight:500;padding:10px 20px;border-radius:999px;border:1px solid #3a3a44;color:#c9c9d1;background:rgba(27,27,31,.8)}}
.chip.h{{border-color:rgba(255,107,74,.5);color:#ff8f75;background:rgba(255,107,74,.08)}}
.bar{{position:absolute;left:0;right:0;bottom:0;height:6px;background:linear-gradient(90deg,transparent,#ff6b4a 50%,transparent)}}
</style></head><body><div class="bg"></div><div class="glow"></div>
<div class="c"><div class="brand"><svg viewBox="0 0 48 48"><rect x=".75" y=".75" width="46.5" height="46.5" rx="11" fill="#1b1b1f" stroke="#3a3a44" stroke-width="1.5"/>{tower}</svg>gatewardops.com</div>
<h1><span>{line1}</span><span class="a">{line2}</span></h1></div>
<div class="chips">{chips}</div><div class="bar"></div></body></html>"""

ICONS = {
    # name: (size, style) - "round": transparent corners like the favicon; "full": full square (iOS rounds it); "mask": logo inside the 80 % safe zone
    "icon-192.png": (192, "round"),
    "icon-512.png": (512, "round"),
    "icon-maskable-512.png": (512, "mask"),
    "apple-touch-icon.png": (180, "full"),
}


def icon_html(size, style):
    if style == "round":
        inner = f'<rect width="48" height="48" rx="11" fill="#1b1b1f"/>{TOWER}'
    else:
        scale = 0.82 if style == "full" else 0.62
        inner = f'<rect width="48" height="48" fill="#1b1b1f"/><g transform="translate(24 25.5) scale({scale}) translate(-24 -25.5)">{TOWER}</g>'
    return (f'<html><body style="margin:0;background:transparent"><svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" '
            f'viewBox="0 0 48 48" style="display:block">{inner}</svg></body></html>')


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page(viewport={"width": 1200, "height": 630})
        for name, d in PREVIEWS.items():
            chips = "".join(f'<span class="chip{" h" if i < 2 else ""}">{c}</span>' for i, c in enumerate(d["chips"]))
            await page.set_content(PREVIEW_HTML.format(lang=d["lang"], tower=TOWER.replace('stroke-width="1.8"', 'stroke-width="1.6"'),
                                                       line1=d["line1"], line2=d["line2"], chips=chips), wait_until="networkidle")
            await page.evaluate("document.fonts.ready")
            await page.screenshot(path=str(ROOT / "assets" / name))
            print("rendered assets/" + name)
        for name, (size, style) in ICONS.items():
            await page.set_viewport_size({"width": size, "height": size})
            await page.set_content(icon_html(size, style))
            await page.screenshot(path=str(ROOT / "assets" / name), omit_background=(style == "round"))
            print("rendered assets/" + name)
        await browser.close()
    try:  # smaller files, same pixels
        from PIL import Image
        for f in [ROOT / "assets" / n for n in PREVIEWS] + [ROOT / "assets" / n for n in ICONS]:
            Image.open(f).save(f, optimize=True)
    except ImportError:
        pass


if __name__ == "__main__":
    asyncio.run(main())
