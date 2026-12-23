"""Draws the link-preview pictures, the app icons and the PDFs of the printable sheets.

  assets/og.png, assets/og-de.png     the two home pages (texts in PREVIEWS below)
  assets/og/...                       every other page: name, short text and group from PAGES in assets/site.js
  assets/icon-*.png, apple-touch-icon.png
  downloads/*.pdf, de/downloads/*.pdf the sheets as they print; each has to fit on one page

rendered.json remembers from which content each file was made, so only changed ones are made again.
After a change to the print styles in assets/site.css, delete the PDFs and run this.
The workflow .github/workflows/images.yml runs this on GitHub and commits the pictures.
By hand: pip install playwright pillow, python -m playwright install chromium, then python scripts/images/render.py.
`--check` only lists pictures that need drawing and needs nothing installed.
The pictures use the site's own fonts from assets/fonts/.
"""
import asyncio
import base64
import hashlib
import html
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
LIST = pathlib.Path(__file__).resolve().parent / "rendered.json"

PREVIEWS = {
    "og.png": {"lang": "en", "line": "Your data stays yours.", "sub": "IT tools that run in your browser, not on a server.",
               "tapes": [("scan.pdf", "PDF tools"), ("0x80070005", "Windows error"), ("10.0.0.0/22", "Subnets")]},
    "og-de.png": {"lang": "de", "line": "Ihre Daten bleiben bei Ihnen.", "sub": "IT-Tools, die im Browser laufen, nicht auf einem Server.",
                  "tapes": [("scan.pdf", "PDF-Tools"), ("0x80070005", "Windows-Fehler"), ("10.0.0.0/22", "Subnetze")]},
}

INK = "#14181b"                         # the logo on the preview pictures, like the header by day
GROUND, LIGHT = "#1b2125", "#eef2f3"    # the icons, like the header by night; the same as assets/favicon.svg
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
{extra}</style></head><body><div class="brand"><svg viewBox="7 11 34 29">{gate}</svg>gatewardops.com</div>
<h1>{line}</h1><p>{sub}</p><div class="tapes">{tapes}</div></body></html>"""
PAGE_CSS = "h1{white-space:normal;text-wrap:balance}p{line-height:1.3;text-wrap:balance}.tapes b{border-radius:5px}\n"
# The largest headline that fits: on one line if it stays big enough, otherwise on two
FIT = """() => {
  const h = document.querySelector('h1'), p = document.querySelector('p'), room = document.querySelector('.tapes').getBoundingClientRect().top - 24;
  for (const [size, lines, top] of [[132, 1, 74], [122, 1, 74], [112, 1, 74], [112, 2, 52], [104, 2, 52], [96, 2, 52], [88, 2, 52], [80, 2, 52]]) {
    h.style.fontSize = size + 'px'; h.style.marginTop = top + 'px';
    if (h.scrollWidth <= h.clientWidth && h.offsetHeight <= lines * size * .95 + 2 && p.getBoundingClientRect().bottom <= room) return size;
  }
  return 0;
}"""

ICONS = {
    # name: (size, style) - "round": transparent corners like the favicon; "full": full square (iOS rounds it); "mask": logo inside the 80 % safe zone
    "icon-192.png": (192, "round"),
    "icon-512.png": (512, "round"),
    "icon-maskable-512.png": (512, "mask"),
    "apple-touch-icon.png": (180, "full"),
}


def fonts():
    """The site's own font files, embedded so the picture always uses them."""
    out = []
    for family, name, weights in (("Barlow", "barlow", (400,)), ("Barlow Condensed", "barlow-condensed", (500, 600))):
        for w in weights:
            data = base64.b64encode((ROOT / "assets" / "fonts" / f"{name}-{w}.woff2").read_bytes()).decode()
            out.append(f'@font-face{{font-family:"{family}";font-weight:{w};src:url(data:font/woff2;base64,{data})}}')
    return "\n".join(out)


def icon_html(size, style):
    corners, scale = {"round": (8, 1.2), "full": (0, 1.05), "mask": (0, 0.85)}[style]
    inner = (f'<rect width="48" height="48" rx="{corners}" fill="{GROUND}"/><g transform="translate(24 24) scale({scale}) translate(-24 -25.5)">'
             f'{GATE.replace(INK, LIGHT)}</g>')
    return (f'<html><body style="margin:0;background:transparent"><svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" '
            f'viewBox="0 0 48 48" style="display:block">{inner}</svg></body></html>')


def site_pages():
    """(path, language, group, name, text) of every HTML page in the search index of assets/site.js."""
    js = (ROOT / "assets" / "site.js").read_text(encoding="utf-8")
    de, en = (dict(re.findall(r'(\w+): "([^"]*)"', part)) for part in re.search(r"var GROUPS = DE\s*\? \{(.*?)\}\s*: \{(.*?)\}", js, re.S).groups())
    for line in re.search(r"var PAGES = \[\n(.*?)\n  \];", js, re.S).group(1).split("\n"):
        path, group, name, text, name_de, text_de = json.loads(line.strip().rstrip(","))[:6]
        if path.endswith(".html"):
            yield path, "en", en[group], name, text
            yield "de/" + path, "de", de[group], name_de, text_de


def jobs():
    """Everything to draw: {file: {html, size, kind}}."""
    out, font = {}, fonts()
    for name, d in PREVIEWS.items():
        tapes = "".join(f"<span><b>{a}</b><span>{b}</span></span>" for a, b in d["tapes"])
        out["assets/" + name] = {"kind": "home", "size": (1200, 630), "html": PREVIEW_HTML.format(
            lang=d["lang"], gate=GATE, fonts=font, extra="", line=d["line"], sub=d["sub"], tapes=tapes, size=132 if len(d["line"]) < 25 else 108)}
    for path, lang, group, name, text in site_pages():
        out["assets/og/" + path[:-5] + ".png"] = {"kind": "page", "size": (1200, 630), "html": PREVIEW_HTML.format(
            lang=lang, gate=GATE, fonts=font, extra=PAGE_CSS, line=html.escape(name), sub=html.escape(text), tapes=f"<b>{html.escape(group)}</b>", size=132)}
    for name, (size, style) in ICONS.items():
        out["assets/" + name] = {"kind": "icon", "size": (size, size), "html": icon_html(size, style), "clear": style == "round"}
    for page in sorted([*ROOT.glob("downloads/*.html"), *ROOT.glob("de/downloads/*.html")]):
        text, path = page.read_text(encoding="utf-8"), page.relative_to(ROOT).as_posix()
        out[path[:-5] + ".pdf"] = {"kind": "sheet", "page": path, "html": "".join(re.findall(r"<title>.*?</title>|<style>.*?</style>|<main.*?</main>", text, re.S))}
    for job in out.values():
        job["hash"] = hashlib.sha256((job["html"] + (FIT if job["kind"] == "page" else "")).encode()).hexdigest()[:16]
    return out


async def print_sheet(browser, name, page_path):
    """The page as a PDF. Every file comes from this folder, nothing from the network."""
    async def local(route):
        file = ROOT / route.request.url.split("/", 3)[3].split("?")[0]
        await (route.fulfill(path=file) if file.is_file() else route.abort())
    context = await browser.new_context(java_script_enabled=False)
    await context.route("**/*", local)
    page = await context.new_page()
    await page.goto("https://gatewardops.com/" + page_path, wait_until="load")
    pdf = await page.pdf(prefer_css_page_size=True, print_background=True, tagged=True)
    await context.close()
    if len(re.findall(rb"/Type\s*/Page\b", pdf)) != 1:
        raise SystemExit(f"{name}: the sheet doesn't fit on one page.")
    (ROOT / name).write_bytes(pdf)


async def draw(todo):
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        browser = await p.chromium.launch()

        async def worker(queue):
            page = await browser.new_page()
            while queue:
                name, job = queue.pop()
                if job["kind"] == "sheet":
                    await print_sheet(browser, name, job["page"])
                    print("printed " + name)
                    continue
                await page.set_viewport_size({"width": job["size"][0], "height": job["size"][1]})
                await page.set_content(job["html"], wait_until="load")
                await page.evaluate("document.fonts.ready")
                if job["kind"] == "page" and not await page.evaluate(FIT):
                    raise SystemExit(f"{name}: the text doesn't fit on the picture. Shorten it in PAGES in assets/site.js.")
                (ROOT / name).parent.mkdir(parents=True, exist_ok=True)
                await page.screenshot(path=str(ROOT / name), omit_background=job.get("clear", False))
                print("drew " + name)
        queue = list(todo.items())
        await asyncio.gather(*(worker(queue) for _ in range(4)))
        await browser.close()


def smaller(todo):
    """Smaller files. The page pictures have few colours, so a palette of 64 is enough."""
    try:
        from PIL import Image
    except ImportError:
        return
    for name, job in todo.items():
        if job["kind"] == "sheet":
            continue
        picture = Image.open(ROOT / name)
        if job["kind"] == "page":
            picture = picture.convert("RGB").quantize(64, dither=Image.Dither.NONE)
        picture.save(ROOT / name, optimize=True)


def main():
    everything = jobs()
    known = json.loads(LIST.read_text(encoding="utf-8")) if LIST.exists() else {}
    todo = {n: j for n, j in everything.items() if known.get(n) != j["hash"] or not (ROOT / n).exists()}
    folder = ROOT / "assets" / "og"
    old = [f for f in folder.rglob("*.png") if f.relative_to(ROOT).as_posix() not in everything] if folder.exists() else []
    if "--check" in sys.argv:
        print("to draw: " + (", ".join(todo) or "nothing") + ("; to remove: " + ", ".join(f.name for f in old) if old else ""))
        return 1 if todo or old else 0
    if todo:
        asyncio.run(draw(todo))
        smaller(todo)
    for f in old:  # pictures of pages that no longer exist
        f.unlink()
        print("removed " + f.relative_to(ROOT).as_posix())
    LIST.write_bytes((json.dumps({n: j["hash"] for n, j in sorted(everything.items())}, indent=1) + "\n").encode())
    print(f"{len(todo)} of {len(everything)} files drawn")
    return 0


if __name__ == "__main__":
    sys.exit(main())
