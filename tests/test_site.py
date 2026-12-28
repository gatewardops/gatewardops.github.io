"""Checks the files of the site without a browser: python -m unittest discover tests -p test_site.py

Needs only the standard library.
"""
import hashlib
import html
import json
import os
import posixpath
import re
import struct
import unittest
from datetime import datetime, timedelta, timezone

from common import FORWARD, PAGES, ROOT, read
import build_i18n
import csp
import fetch_news
import previews
import render

SITE = "https://gatewardops.com"
PUBLIC = [p for p in PAGES if p not in ("404.html", FORWARD)]
NAMES = [json.loads(line.strip().rstrip(",")) for line in
         re.search(r"var PAGES = \[\n(.*?)\n  \];", read("assets/site.js"), re.S).group(1).split("\n")]


def address(page):
    return SITE + "/" + re.sub(r"(^|/)index\.html$", r"\1", page)


def files():
    for folder, dirs, names in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in (".git", "node_modules", "__pycache__")]
        for name in names:
            yield os.path.relpath(os.path.join(folder, name), ROOT).replace(os.sep, "/")


class Pages(unittest.TestCase):
    def test_links(self):
        ids = {p: set(re.findall(r'\bid="([^"]+)"', read(p))) for p in PAGES}
        for page in PAGES:
            text = re.sub(r"<(script|pre)\b.*?</\1>", "", read(page), flags=re.S)
            for link in re.findall(r'\b(?:href|src)="([^"]*)"', text):
                link = html.unescape(link)
                if re.match(r"(https?:|mailto:|data:|javascript:)", link) and not link.startswith(SITE):
                    continue
                path, _, part = link.replace(SITE, "", 1).partition("#")
                path = path.split("?")[0]
                target = posixpath.normpath(posixpath.join("/" + posixpath.dirname(page), path or posixpath.basename(page))).lstrip("/")
                if path.endswith("/") or not target:
                    target = posixpath.join(target, "index.html")
                with self.subTest(page=page, link=link):
                    self.assertTrue(os.path.isfile(os.path.join(ROOT, target)), "the target doesn't exist")
                    if part and "=" not in part and target in ids and target.split("/")[-1] not in ("pdf.html", "report.html", "password.html"):  # there the part opens a tab or picks a choice
                        self.assertIn(part, ids[target], "no such place on the page")

    def test_head(self):
        for page in PUBLIC:
            text = read(page)
            with self.subTest(page=page):
                self.assertTrue('<html lang="%s"' % ("de" if page.startswith("de/") else "en") in text, "language")
                self.assertEqual(len(re.findall(r"<h1\b", text)), 1, "one main heading")
                self.assertTrue(re.search(r"<title>[^<]{5,}</title>", text), "title")
                self.assertTrue(re.search(r'<meta name="description" content="[^"]{30,}">', text), "description")

    def test_security_policy(self):
        for page in PAGES:
            with self.subTest(page=page):
                self.assertTrue(csp.apply(read(page), page) == read(page), "run python scripts/csp.py")

    def test_german_pages(self):
        common = build_i18n.load(os.path.join(build_i18n.I18N, "_common.json"))
        sources = build_i18n.pages()
        for page in sources:
            text, problems, missing, unused = build_i18n.translate(page, common, set(sources) | {"index.html"})
            with self.subTest(page=page):
                self.assertEqual(problems, [])
                self.assertEqual(unused, [], "German texts whose English text changed or is gone")
                if page != "downloads/linux-command-reference.html":  # its commands stay as they are
                    self.assertEqual(missing, [], "English texts without a German one")
                self.assertTrue(text == read("de/" + page), "run python scripts/build_i18n.py")
        self.assertEqual({p[3:] for p in PAGES if p.startswith("de/")}, {p for p in PUBLIC if not p.startswith("de/")}, "every page exists in both languages")


class Lists(unittest.TestCase):
    """A new page has to be added in several places."""

    def test_sitemap(self):
        self.assertEqual(sorted(re.findall(r"<loc>(.*?)</loc>", read("sitemap.xml"))), sorted(address(p) for p in PUBLIC))

    def test_search(self):
        known = {n[0].split("#")[0] for n in NAMES}
        for path in known:
            self.assertTrue(os.path.isfile(os.path.join(ROOT, path)), path)
        self.assertEqual({p for p in PUBLIC if not p.startswith("de/")} - known, {"index.html"}, "pages missing in PAGES in assets/site.js")
        for n in NAMES:
            self.assertTrue(all(n[2:6]), n[0])

    def test_offline(self):
        worker = read("sw.js")
        core, pages = (re.findall(r'"([^"]+)"', re.search(r"var %s = \[(.*?)\]" % v, worker, re.S).group(1)) for v in ("CORE", "PAGES"))
        for path in core:
            self.assertTrue(os.path.isfile(os.path.join(ROOT, path.strip("/") + ("/index.html" if path.endswith("/") else "")) if path != "/" else os.path.join(ROOT, "index.html")), path)
        # The game is saved when somebody opens it: its files are too big to load for every visitor
        self.assertEqual(sorted(pages), sorted(p for p in PUBLIC if not p.startswith("de/") and p not in ("index.html", "game.html")))


class Downloads(unittest.TestCase):
    def test_checksums(self):
        """The home pages show the checksum of every script as it is now."""
        for name in sorted(n for n in os.listdir(os.path.join(ROOT, "downloads")) if n.endswith(".ps1")):
            with open(os.path.join(ROOT, "downloads", name), "rb") as f:
                data = f.read()
            for page in ("index.html", "de/index.html"):
                with self.subTest(script=name, page=page):
                    self.assertIn(hashlib.sha256(data).hexdigest(), read(page), "run helpers/home.py after changing a script")
            self.assertTrue(data.isascii(), name + ": Windows PowerShell 5.1 misreads other characters")


class Previews(unittest.TestCase):
    def test_tags(self):
        for page in PUBLIC:
            text = read(page)
            with self.subTest(page=page):
                self.assertTrue(previews.apply(text, page) == text, "run python scripts/previews.py")
                tags = dict(re.findall(r'<meta (?:property|name)="((?:og|twitter):[^"]*)" content="([^"]+)">', text))
                self.assertLessEqual({"og:type", "og:url", "og:title", "og:description", "og:image", "og:image:alt", "twitter:card"}, set(tags))
                self.assertEqual(tags["og:url"], address(page))
                with open(os.path.join(ROOT, tags["og:image"].replace(SITE + "/", "")), "rb") as f:
                    head = f.read(24)
                self.assertEqual(struct.unpack(">II", head[16:24]), (1200, 630))

    def test_sheets(self):
        """Every printable sheet has a PDF of one page in both languages, without details about who made it."""
        for page in PUBLIC:
            if "downloads/" in page:
                with self.subTest(page=page), open(os.path.join(ROOT, page[:-5] + ".pdf"), "rb") as f:
                    pdf = f.read()
                    self.assertEqual(len(re.findall(rb"/Type\s*/Page\b", pdf)), 1)
                    self.assertNotIn(b"/Author", pdf)

    def test_pictures(self):
        known = json.loads(read("scripts/images/rendered.json"))
        self.assertEqual({n: j["hash"] for n, j in render.jobs().items()}, known, "run python scripts/images/render.py")


class News(unittest.TestCase):
    def test_file(self):
        data = json.loads(read("data/news.json"))
        self.assertIsNotNone(fetch_news.parse_date(data["updated"]))
        self.assertEqual(len({item["source"] for item in data["items"]}), 3, "three stories from three providers")
        self.assertEqual(len(data["items"]), 3)
        for item in data["items"]:
            self.assertRegex(item["link"], r"^https?://")
            self.assertTrue(item["title"] and item["source"])

    def test_three_providers(self):
        """Always three different providers, whatever the feeds contain."""
        now = datetime(2026, 12, 24, 2, 37, tzinfo=timezone.utc)
        popular = {}

        def story(source, title, hours, points=0):
            link = "https://news.example/" + title.replace(" ", "-")
            popular[link] = (points, 0)
            return {"title": title, "summary": "", "link": link, "source": source, "published": now - timedelta(hours=hours)}

        def pick(*items):
            return [(c["lead"]["source"], c["lead"]["title"]) for c in fetch_news.select([dict(i) for i in items], now)]
        real, fetch_news.hacker_news = fetch_news.hacker_news, lambda link: popular[link]
        try:
            a1, a2, a3 = (story("A", t, 5, p) for t, p in (("alpha router outage", 900), ("bravo database leak", 800), ("charlie kernel update", 700)))
            b1, c1 = story("B", "delta browser release", 5, 20), story("C", "echo printer trouble", 5, 10)
            self.assertEqual(pick(a1, a2, a3, b1, c1), [("A", a1["title"]), ("B", b1["title"]), ("C", c1["title"])], "one provider has the top three")
            same = story("B", "bravo database leak grows", 6, 1)
            self.assertEqual(pick(a1, a2, same, c1), [("B", same["title"]), ("A", a1["title"]), ("C", c1["title"])], "a story from two providers leaves room for the other one")
            old = story("C", "foxtrot backup advice", 60)
            self.assertEqual({s for s, _ in pick(a1, a2, a3, b1, old)}, {"A", "B", "C"}, "quiet day: up to four days back")
            older = story("C", "golf phishing report", 700)
            self.assertEqual({s for s, _ in pick(a1, a2, a3, b1, older)}, {"A", "B", "C"}, "very quiet: as far back as the feeds go")
            shared = [story(s, "hotel cloud breach details", 5) for s in ("A", "B", "C")]
            self.assertEqual({s for s, _ in pick(*shared, story("A", "india laptop recall", 50), story("B", "juliet search bug", 50))}, {"A", "B", "C"}, "all report only one event")
            self.assertEqual(pick(a1, a2, a3, b1), [], "two providers are not enough, so the old news stay")
        finally:
            fetch_news.hacker_news = real

    def test_once_a_day(self):
        at = lambda text: datetime.strptime(text, "%Y-%m-%d %H:%M").replace(tzinfo=timezone.utc)

        class Out:
            text = ""

            @classmethod
            def read_text(cls, encoding):
                return cls.text
        real, fetch_news.OUT = fetch_news.OUT, Out
        try:
            for written, now, done in (("2026-12-23 12:15", "2026-12-24 01:59", True), ("2026-12-23 12:15", "2026-12-24 02:00", False),
                                       ("2026-12-24 02:38", "2026-12-24 22:37", True), ("2026-12-24 02:38", "2026-12-25 05:10", False)):
                Out.text = json.dumps({"updated": at(written).strftime("%Y-%m-%dT%H:%M:%SZ")})
                self.assertEqual(fetch_news.done_today(at(now)), done, (written, now))
            for damaged in ("", "{}", "[]", '{"updated": null}'):
                Out.text = damaged
                self.assertFalse(fetch_news.done_today(at("2026-12-24 02:37")), damaged)
        finally:
            fetch_news.OUT = real


class Files(unittest.TestCase):
    TEXT = (".html", ".js", ".json", ".css", ".py", ".yml", ".md", ".xml", ".txt", ".svg", ".webmanifest", ".ps1")

    def test_line_ends(self):
        for path in files():
            if path.endswith(self.TEXT):
                with open(os.path.join(ROOT, path), "rb") as f:
                    self.assertNotIn(b"\r\n", f.read(), path)

    def test_json(self):
        for path in files():
            if path.endswith((".json", ".webmanifest")):
                with self.subTest(path=path):
                    json.loads(read(path))

    def test_no_private_addresses(self):
        """Only the public contact address, no-reply addresses and examples may appear."""
        fine = re.compile(r"(@gatewardops\.com|noreply\.github\.com|@(?:[\w-]+\.)*example(?:\.\w+)?|\.\.\w+@[\w.]+)$")
        for path in files():
            if path.endswith(self.TEXT):
                for found in re.findall(r"[\w.+\[\]-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}", read(path)):
                    with self.subTest(path=path, address=found):
                        self.assertRegex(found, fine)


if __name__ == "__main__":
    unittest.main()
