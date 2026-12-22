"""Renders the link-preview images (assets/og.png, assets/og-de.png) and the app icons (assets/icon-*.png, assets/apple-touch-icon.png).

The workflow .github/workflows/images.yml runs it on GitHub whenever this file changes and commits the pictures.
To run it by hand: pip install playwright pillow, python -m playwright install chromium, then python scripts/images/render.py.
The pictures use the site's own fonts from assets/fonts/.
"""
import asyncio
import base64
import pathlib

from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]

PREVIEWS = {
    "og.png": {"lang": "en", "line": "Your data stays yours.", "sub": "IT tools that run in your browser, not on a server.",
               "tapes": [("scan.pdf", "PDF tools"), ("0x80070005", "Windows error"), ("10.0.0.0/22", "Subnets")]},
    "og-de.png": {"lang": "de", "line": "Ihre Daten bleiben bei Ihnen.", "sub": "IT-Tools, die im Browser laufen, nicht auf einem Server.",
                  "tapes": [("scan.pdf", "PDF-Tools"), ("0x80070005", "Windows-Fehler"), ("10.0.0.0/22", "Subnetze")]},
}

INK, TAPE = "#14181b", "#ffd21f"
GATE = ('<path fill="%s" fill-rule="evenodd" d="M9 38V13h5v4h4.5v-4h4v4h4v-4h4v4H35v-4h4v25H31V28.5a7 7 0 0 0-14 0V38Z"/>'
        '<path d="M21 23.5V38M24 22.4V38M27 23.5V38M17 31h14" fill="none" stroke="%s" stroke-width="1.8"/>' % (INK, INK))

PREVIEW_HTML = """<!doctype html><html lang="{lang}"><head><meta charset="utf-8">
<style>
{fonts}
html,body{{margin:0;width:1200px;height:630px;overflow:hidden;background:#e6eaec;font-family:Barlow,sans-serif;color:#14181b}}
.brand{{display:flex;align-items:center;gap:16px;padding:44px 72px 34px;border-bottom:4px solid #14181b;font:600 40px/1 "Barlow Condensed"}}
.brand svg{{width:50px;height:43px}}
h1{{margin:74px 72px 0;font:600 {size}px/.95 "Barlow Condensed";letter-spacing:-.01em;white-space:nowrap}}
p{{margin:24px 72px 0;font-size:35px;color:#4c575f}}
.tapes{{position:absolute;left:72px;bottom:62px;display:flex;gap:22px;font:500 34px/1 "Barlow Condensed"}}
.tapes b{{display:inline-block;background:#ffd21f;padding:13px 19px;font-weight:600;border-radius:5px 0 0 5px}}
.tapes span span{{display:inline-block;background:#fff;padding:13px 19px;border-radius:0 5px 5px 0}}
</style></head><body><div class="brand"><svg viewBox="7 11 34 29">{gate}</svg>gatewardops.com</div>
<h1>{line}</h1><p>{sub}</p><div class="tapes">{tapes}</div></body></html>"""


def fonts():
    """The site's own font files, embedded so the picture always uses them."""
    out = []
    for family, name, weights in (("Barlow", "barlow", (400,)), ("Barlow Condensed", "barlow-condensed", (500, 600))):
        for w in weights:
            data = base64.b64encode((ROOT / "assets" / "fonts" / f"{name}-{w}.woff2").read_bytes()).decode()
            out.append(f'@font-face{{font-family:"{family}";font-weight:{w};src:url(data:font/woff2;base64,{data})}}')
    return "\n".join(out)


ICONS = {
    # name: (size, style) - "round": transparent corners like the favicon; "full": full square (iOS rounds it); "mask": logo inside the 80 % safe zone
    "icon-192.png": (192, "round"),
    "icon-512.png": (512, "round"),
    "icon-maskable-512.png": (512, "mask"),
    "apple-touch-icon.png": (180, "full"),
}


def icon_html(size, style):
    if style == "round":
        inner = f'<rect width="48" height="48" rx="8" fill="{TAPE}"/>{GATE}'
    else:
        scale = 0.82 if style == "full" else 0.62
        inner = f'<rect width="48" height="48" fill="{TAPE}"/><g transform="translate(24 25.5) scale({scale}) translate(-24 -25.5)">{GATE}</g>'
    return (f'<html><body style="margin:0;background:transparent"><svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" '
            f'viewBox="0 0 48 48" style="display:block">{inner}</svg></body></html>')


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page(viewport={"width": 1200, "height": 630})
        for name, d in PREVIEWS.items():
            tapes = "".join(f"<span><b>{a}</b><span>{b}</span></span>" for a, b in d["tapes"])
            await page.set_content(PREVIEW_HTML.format(lang=d["lang"], gate=GATE, fonts=fonts(), line=d["line"], sub=d["sub"], tapes=tapes,
                                                       size=132 if len(d["line"]) < 25 else 108), wait_until="load")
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
