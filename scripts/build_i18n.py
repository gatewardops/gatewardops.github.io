#!/usr/bin/env python3
"""Build the German pages (de/...) from the English pages and the translations in i18n/de/.

For every i18n/de/<path>.json there is an English page <path>.html; the German copy is
written to de/<path>.html. A translation file can contain:
  "pairs": [[english, german], ...]  exact text replacements (used for strings inside scripts)
  "seg":   {key: german, ...}         translations of text blocks and attributes, keyed by
                                      the first 10 hex digits of the SHA-1 of the English text
i18n/de/_common.json holds the parts that every page shares (header, footer).
Run `python scripts/build_i18n.py --list <page.html>` to print a page's text blocks and keys.
Uses only the standard library.
"""
import hashlib, json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import csp  # noqa: E402  (Content Security Policy: hashes are recomputed after translation)
import previews  # noqa: E402  (link previews: written again from the German title and description)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LANG = "de"
SITE = "https://gatewardops.com"
I18N = os.path.join(ROOT, "i18n", LANG)

INLINE = {"a", "b", "strong", "em", "i", "code", "kbd", "span", "small", "abbr", "sup", "sub",
          "br", "mark", "u", "s", "time", "var", "samp", "q", "cite"}
SKIP = r"<!--.*?-->|<script\b.*?</script>|<style\b.*?</style>|<pre\b.*?</pre>|<textarea\b.*?</textarea>|<svg\b.*?</svg>"
TOKEN = re.compile(r"(" + SKIP + r"|<[^>]+>)", re.S | re.I)
ATTRS = re.compile(r'\b(title|aria-label|placeholder|alt)="([^"]*[A-Za-z]{2}[^"]*)"')
META = re.compile(r'(<meta (?:name|property)="(?:description|og:title|og:description|twitter:title|twitter:description)" content=")([^"]*)(")')


def key(text):
    return hashlib.sha1(re.sub(r"\s+", " ", text.strip()).encode()).hexdigest()[:10]


def tag_name(tok):
    m = re.match(r"</?([a-zA-Z0-9]+)", tok)
    return m.group(1).lower() if m else None


def is_inline(tok):
    return tok.startswith("<") and not tok.startswith("<!") and tag_name(tok) in INLINE and not re.match(SKIP, tok, re.S | re.I)


def runs(html):
    """Yield (start, end) of every text block: text plus inline tags, trimmed of tags and spaces at the ends."""
    body = html.find("<body")
    head_title = re.search(r"<title>(.*?)</title>", html, re.S)
    if head_title:
        yield head_title.start(1), head_title.end(1)
    pos, start, parts = body, None, []
    for m in TOKEN.finditer(html, body):
        text = html[pos:m.start()]
        if text:
            parts.append((pos, m.start(), False))
        tok = m.group(0)
        if is_inline(tok):
            parts.append((m.start(), m.end(), True))
        else:
            yield from _flush(html, parts)
            parts = []
        pos = m.end()
    yield from _flush(html, parts)


def _flush(html, parts):
    while parts and (parts[0][2] or not html[parts[0][0]:parts[0][1]].strip()):
        parts = parts[1:]
    while parts and (parts[-1][2] or not html[parts[-1][0]:parts[-1][1]].strip()):
        parts = parts[:-1]
    if not parts:
        return
    s, e = parts[0][0], parts[-1][1]
    s += len(html[s:e]) - len(html[s:e].lstrip())
    e -= len(html[s:e]) - len(html[s:e].rstrip())
    if re.search(r"[A-Za-z]{2}", re.sub(r"<[^>]+>", "", html[s:e])):
        yield s, e


def blocks(html):
    """All translatable pieces: [(start, end, text)] for text blocks, attributes and meta descriptions."""
    out = [(s, e, html[s:e]) for s, e in runs(html)]
    spans = [(s, e) for s, e, _ in out]
    body = html.find("<body")
    for m in ATTRS.finditer(html):
        if m.start() > body and not any(s <= m.start(2) < e for s, e in spans):  # attributes inside a text block go with the block
            out.append((m.start(2), m.end(2), m.group(2)))
    for m in META.finditer(html):
        out.append((m.start(2), m.end(2), m.group(2)))
    return sorted(out)


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def pages():
    found = []
    for d, _, files in os.walk(I18N):
        for f in files:
            if f.endswith(".json") and not f.startswith("_"):
                rel = os.path.relpath(os.path.join(d, f), I18N)[:-5] + ".html"
                found.append(rel.replace(os.sep, "/"))
    return sorted(found)


def url_for(path):
    return "/" if path == "index.html" else "/" + path


def localize_links(html, src, built):
    """Make links absolute and point them to the German page where one exists."""
    base = "/" + os.path.dirname(src)

    def fix(m):
        attr, q, url = m.group(1), m.group(2), m.group(3)
        if re.match(r"^(https?:|mailto:|tel:|data:|javascript:|#|//)", url):
            return m.group(0)
        path, frag = (url.split("#", 1) + [""])[:2]
        frag = "#" + frag if "#" in url else ""
        if not path.startswith("/"):
            path = os.path.normpath(os.path.join(base, path)).replace(os.sep, "/") + ("/" if path.endswith("/") or path in ("", ".", "..") else "")
            path = re.sub(r"/+", "/", path)
        if attr == "href":
            page = "index.html" if path in ("/", "") else path.lstrip("/")
            if page.endswith("/"):
                page += "index.html"
            if page in built:
                path = "/" + LANG + ("/" if page == "index.html" else "/" + page)
        return attr + "=" + q + path + frag + q
    return re.sub(r'\b(href|src)=(["\'])([^"\']*)\2', fix, html)


def translate(src, common, built):
    """Return the German page, and what needs attention: pairs not found, untranslated blocks, unused keys."""
    data = load(os.path.join(I18N, src[:-5] + ".json"))
    with open(os.path.join(ROOT, src), encoding="utf-8") as f:
        html = previews.strip(f.read())
    problems = []
    for en, de in common.get("pairs", []) + data.get("pairs", []):
        if en in html:
            html = html.replace(en, de)
        elif en not in str(common.get("pairs")):
            problems.append("pair not found: " + en[:80])
    seg = dict(common.get("seg", {}))
    seg.update(data.get("seg", {}))
    used, missing = set(), []
    for s, e, text in reversed(blocks(html)):
        k = key(text)
        if k in seg:
            html = html[:s] + seg[k] + html[e:]
            used.add(k)
        elif re.search(r"\b(the|and|your|you|is|to|of|with|for|this|a)\b", re.sub(r"<[^>]+>", "", text)):
            missing.append(k + " " + re.sub(r"\s+", " ", text)[:90])
    stale = [k for k in data.get("seg", {}) if k not in used]
    html = re.sub(r'<html lang="[^"]*"', '<html lang="' + LANG + '"', html, count=1)
    en_url, de_url = SITE + url_for(src), SITE + "/" + LANG + url_for(src)
    html = html.replace('href="' + en_url + '"', 'href="' + de_url + '"').replace('content="' + en_url + '"', 'content="' + de_url + '"')
    html = localize_links(html, src, built)
    html = re.sub(r'<a class="lang-switch"[^>]*>DE</a>',
                  '<a class="lang-switch" href="%s" hreflang="en" lang="en" title="English version">EN</a>' % url_for(src), html)
    alt = ('<link rel="alternate" hreflang="en" href="%s">\n<link rel="alternate" hreflang="de" href="%s">\n'
           '<link rel="alternate" hreflang="x-default" href="%s">\n') % (en_url, de_url, en_url)
    if 'hreflang="de"' not in html:
        html = html.replace("</head>", alt + "</head>", 1)
    return csp.apply(previews.apply(html, LANG + "/" + src), LANG + "/" + src), problems, missing, stale


def build(src, common, built):
    html, problems, missing, stale = translate(src, common, built)
    out = os.path.join(ROOT, LANG, src)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    old = open(out, encoding="utf-8").read() if os.path.exists(out) else None
    if html != old:
        with open(out, "w", encoding="utf-8", newline="\n") as f:
            f.write(html)
    return problems, missing, stale, html != old


def update_sitemap(built):
    path = os.path.join(ROOT, "sitemap.xml")
    xml = open(path, encoding="utf-8").read()
    add = ""
    for src in built:
        loc = SITE + "/" + LANG + url_for(src)
        if "<loc>" + loc + "</loc>" not in xml:
            add += "  <url><loc>" + loc + "</loc></url>\n"
    if add:
        xml = xml.replace("</urlset>", add + "</urlset>")
        with open(path, "w", encoding="utf-8", newline="\n") as f:
            f.write(xml)


def main():
    if len(sys.argv) > 2 and sys.argv[1] == "--list":
        html = previews.strip(open(os.path.join(ROOT, sys.argv[2]), encoding="utf-8").read())
        seen = set()
        for s, e, text in blocks(html):
            k = key(text)
            if k not in seen:
                seen.add(k)
                print(k, re.sub(r"\s+", " ", text))
        return
    common = load(os.path.join(I18N, "_common.json"))
    built = set(pages()) | {"index.html"}
    failed = False
    for src in pages():
        problems, missing, stale, changed = build(src, common, built)
        print(("updated  " if changed else "same     ") + LANG + "/" + src)
        for p in problems:
            print("  ERROR " + p); failed = True
        for m in missing:
            print("  untranslated " + m)
        for k in stale:
            print("  unused key " + k)
    update_sitemap(sorted(set(pages()) | {"index.html"}))
    sys.exit(1 if failed else 0)  # the workflow still commits; errors show as a warning


if __name__ == "__main__":
    main()
