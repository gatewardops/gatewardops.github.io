#!/usr/bin/env python3
"""Link previews: what chats and social networks show when somebody shares a page.

Every page gets a small block of Open Graph tags, made from its own title, description and address,
plus its picture in assets/og/ (drawn by scripts/images/render.py). The two home pages have their
own tags and are left alone. The German pages get theirs from scripts/build_i18n.py.

Run `python scripts/previews.py` after adding a page or changing a title or description (it only
rewrites files that changed), or `python scripts/previews.py --check` to list pages with old tags.
Uses only the standard library.
"""
import os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import csp  # noqa: E402  (knows which HTML files belong to the site)

SITE = "https://gatewardops.com"
HOME = ("index.html", "de/index.html")
BLOCK_RE = re.compile(r'(?:<meta (?:property="og:|name="twitter:)[^>]*>\n)+')
TITLE_RE = re.compile(r"<title>(.*?)</title>", re.S)
TEXT_RE = re.compile(r'<meta name="description" content="([^"]*)">\n')
CANONICAL_RE = re.compile(r'<link rel="canonical" href="[^"]*">\n')


def picture(rel):
    """Where the picture of a page is: tools/pdf.html -> assets/og/tools/pdf.png"""
    return "assets/og/" + rel[:-len(".html")] + ".png"


def strip(html):
    """Return html without the preview tags."""
    return BLOCK_RE.sub("", html)


def apply(html, rel):
    """Return html with up-to-date preview tags. Home pages and pages hidden from search stay as they are."""
    rel = rel.replace(os.sep, "/")
    if rel in HOME:
        return html
    html = strip(html)
    title, text = TITLE_RE.search(html), TEXT_RE.search(html)
    if not title or not text or '<meta name="robots" content="noindex' in html:
        return html
    name = title.group(1).split(" — GatewardOps")[0].strip().replace('"', "&quot;")
    tags = [("og:type", "website"), ("og:site_name", "GatewardOps"), ("og:url", SITE + "/" + rel)]
    if rel.startswith("de/"):
        tags.append(("og:locale", "de_DE"))
    tags += [("og:title", name), ("og:description", text.group(1)), ("og:image", SITE + "/" + picture(rel)),
             ("og:image:width", "1200"), ("og:image:height", "630"), ("og:image:alt", "gatewardops.com: " + name)]
    block = "".join('<meta property="%s" content="%s">\n' % t for t in tags) + '<meta name="twitter:card" content="summary_large_image">\n'
    after = (CANONICAL_RE.search(html) or text).end()
    return html[:after] + block + html[after:]


def main():
    check = "--check" in sys.argv
    stale = []
    for rel in sorted(csp.pages()):
        path = os.path.join(csp.ROOT, rel)
        with open(path, encoding="utf-8") as f:
            old = f.read()
        new = apply(old, rel)
        if new != old:
            stale.append(rel)
            if not check:
                with open(path, "w", encoding="utf-8", newline="\n") as f:
                    f.write(new)
    print(("out of date: " if check else "updated: ") + (", ".join(stale) if stale else "nothing"))
    return 1 if check and stale else 0


if __name__ == "__main__":
    sys.exit(main())
