#!/usr/bin/env python3
"""Add or refresh the Content Security Policy of the site's pages.

GitHub Pages can't send custom HTTP headers, so the policy is a <meta http-equiv="Content-Security-Policy">
tag right after <meta charset>. Every inline script is allowed by its SHA-256 hash, so a script that
somebody manages to inject into a page will not run. Each page may only contact the servers it needs
(see EXTRA). The German pages get the same policy from scripts/build_i18n.py, with hashes computed
after translation.

Run `python scripts/csp.py` after editing any page (it updates every HTML file and only rewrites
files that changed), or `python scripts/csp.py --check` to list pages whose policy is out of date.
Uses only the standard library.
"""
import base64, hashlib, html as htmlmod, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CDNJS, JSDELIVR = "https://cdnjs.cloudflare.com", "https://cdn.jsdelivr.net"

BASE = [
    ("default-src", ["'self'"]),
    ("script-src", ["'self'"]),
    ("style-src", ["'self'", "'unsafe-inline'"]),
    ("font-src", ["'self'"]),
    ("img-src", ["'self'", "data:", "blob:"]),
    ("media-src", ["'self'", "blob:"]),
    ("connect-src", ["'self'"]),
    ("worker-src", ["'self'"]),
    ("manifest-src", ["'self'"]),
    ("object-src", ["'none'"]),
    ("base-uri", ["'self'"]),
    ("form-action", ["'self'"]),
    ("upgrade-insecure-requests", []),
]

# What individual pages need on top of BASE (paths without the de/ prefix).
EXTRA = {
    # pdf-lib, PDF.js (its worker runs from a blob: URL), fontkit and the DejaVu fonts for non-Latin text
    "tools/pdf.html": {"script-src": [CDNJS, JSDELIVR], "connect-src": [CDNJS, JSDELIVR], "worker-src": ["blob:"]},
    # the same two PDF libraries as above
    "tools/sign.html": {"script-src": [CDNJS], "connect-src": [CDNJS], "worker-src": ["blob:"]},
    "tools/qr.html": {"script-src": [CDNJS]},
    "tools/redact.html": {"script-src": [CDNJS], "connect-src": [CDNJS], "worker-src": ["blob:"]},
    # heic2any (libheif compiled to JavaScript) builds functions at runtime and decodes in a blob: worker
    "tools/heic.html": {"script-src": [CDNJS, "'unsafe-eval'"], "worker-src": ["blob:"]},
    "tools/dmarc.html": {"connect-src": ["https://cloudflare-dns.com"]},
    # leak check: the first 5 characters of the password's SHA-1 hash, only after a click
    "tools/password.html": {"connect-src": ["https://api.pwnedpasswords.com"]},
    # the official status pages, only after a click
    "tools/status.html": {"connect-src": [
        "https://www.google.com", "https://www.zoomstatus.com", "https://slack-status.com",
        "https://status.dropbox.com", "https://status.box.com", "https://www.notion-status.com",
        "https://status.teamviewer.com", "https://status.anydesk.com", "https://status.1password.com",
        "https://status.duo.com", "https://www.githubstatus.com", "https://status.atlassian.com",
        "https://status.figma.com", "https://discordstatus.com", "https://status.openai.com",
        "https://status.claude.com", "https://status.cloud.google.com", "https://www.cloudflarestatus.com",
        "https://status.digitalocean.com", "https://www.netlifystatus.com", "https://www.vercel-status.com",
        "https://status.squarespace.com",
    ]},
    "tools/dns.html": {"connect-src": ["https://cloudflare-dns.com", "https://dns.google"]},
    # DNS over HTTPS, plus a no-cors request to https://<the checked domain>/ to see whether its
    # certificate works. The domain can be anything, so any HTTPS host is allowed for connect-src.
    "tools/domain-check.html": {"connect-src": ["https:"]},
    # These two test the connection itself and must reach raw IPv4 and IPv6 addresses (1.1.1.1 and
    # [2606:4700:4700::1111]). CSP can't list IP addresses, so they may connect to any HTTPS server.
    # Scripts are still locked to the hashes below.
    "tools/speed.html": {"connect-src": ["https:"]},
    "tools/myip.html": {"connect-src": ["https:"]},
}

META_RE = re.compile(r'<meta http-equiv="Content-Security-Policy" content="[^"]*">\n?')
SCRIPT_RE = re.compile(r"<script\b([^>]*)>(.*?)</script>", re.S | re.I)
HANDLER_RE = re.compile(r'\son[a-z]+="([^"]*)"', re.I)


def sha(text):
    return "'sha256-" + base64.b64encode(hashlib.sha256(text.encode("utf-8")).digest()).decode() + "'"


def policy(html, rel):
    rel = rel.replace(os.sep, "/")
    if rel.startswith("de/"):
        rel = rel[3:]
    d = {k: list(v) for k, v in BASE}
    for k, v in EXTRA.get(rel, {}).items():
        d[k] = d[k] + [x for x in v if x not in d[k]]
    body = META_RE.sub("", html)
    scripts = []
    for attrs, code in SCRIPT_RE.findall(body):
        if re.search(r"\bsrc\s*=", attrs) or re.search(r'type="application/(ld\+)?json"', attrs):
            continue
        h = sha(code)
        if h not in scripts:
            scripts.append(h)
    handlers = []
    for code in HANDLER_RE.findall(body):
        h = sha(htmlmod.unescape(code))
        if h not in handlers:
            handlers.append(h)
    d["script-src"] += scripts + (["'unsafe-hashes'"] + handlers if handlers else [])
    return "; ".join((k + " " + " ".join(d[k])).strip() for k, _ in BASE)


def apply(html, rel):
    """Return html with an up-to-date CSP meta tag right after <meta charset="utf-8">."""
    if '<meta charset="utf-8">' not in html:
        return html
    body = META_RE.sub("", html)
    tag = '<meta http-equiv="Content-Security-Policy" content="' + policy(body, rel) + '">'
    return body.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n' + tag, 1)


def pages():
    for d, _, files in os.walk(ROOT):
        if "/." in d.replace(os.sep, "/") or os.path.basename(d) in ("i18n", "scripts", "node_modules"):
            continue
        for f in files:
            if f.endswith(".html") and not f.startswith("google"):
                yield os.path.relpath(os.path.join(d, f), ROOT)


def main():
    check = "--check" in sys.argv
    stale = []
    for rel in sorted(pages()):
        path = os.path.join(ROOT, rel)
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
