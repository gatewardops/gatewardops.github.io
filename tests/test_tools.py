"""Uses the site in a real browser, in English and German: python -m unittest discover tests -p test_tools.py

Needs Playwright: pip install playwright, python -m playwright install chromium.
Nothing outside this computer is contacted, so lookups (DNS, speed, IP) are only opened, not run.
"""
import base64
import json
import re
import unittest

from playwright.sync_api import sync_playwright

from common import FORWARD, PAGES, site
from mail_headers import CASES

SAFE = "4102444800"  # 2100-01-01


def token(header, payload):
    return ".".join(base64.urlsafe_b64encode(t.encode()).decode().rstrip("=") for t in (header, payload)) + ".c2ln"


class Browser(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = site()
        cls.base = cls.server.__enter__()
        cls.play = sync_playwright().start()
        cls.browser = cls.play.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.play.stop()
        cls.server.__exit__(None, None, None)

    def open(self, path, **options):
        """A fresh page. Script errors and everything the security policy blocks end up in self.errors."""
        context = self.browser.new_context(service_workers="block", locale="en-GB", timezone_id="Europe/Berlin", **options)
        self.addCleanup(context.close)
        context.route(lambda url: not url.startswith((self.base, "data:", "blob:")), lambda route: route.abort())
        page = context.new_page()
        self.errors = []
        page.on("pageerror", lambda e: self.errors.append(str(e)))
        page.on("console", lambda m: self.errors.append(m.text) if m.type == "error" and "ERR_FAILED" not in m.text else None)
        page.goto(self.base + path, wait_until="load")
        return page

    def both(self, path):
        for lang in ("en", "de"):
            page = self.open(("de/" if lang == "de" else "") + path)
            yield lang, page
            self.assertEqual(self.errors, [], lang + " " + path)


class Everything(Browser):
    def test_every_page_opens(self):
        """No script errors, nothing blocked, and no sideways scrolling on a narrow phone."""
        for path in PAGES:
            if path == FORWARD:
                continue
            with self.subTest(path=path):
                page = self.open(path, viewport={"width": 340, "height": 740}, is_mobile=True)
                self.assertLessEqual(page.evaluate("document.documentElement.scrollWidth"), 340, "sideways scrolling")
                self.assertEqual(self.errors, [])
                page.context.close()


class Tools(Browser):
    def test_mail_header(self):
        show = """t => { const i = document.getElementById('mh-in'); i.value = t; i.dispatchEvent(new Event('input', {bubbles: true}));
          return [document.querySelector('.mh-sum h2').className, [...document.querySelectorAll('.mh-checks li')].map(l => l.textContent).join('\\n')]; }"""
        for lang, page in self.both("tools/mail-header.html"):
            for name, verdict, header in CASES:
                with self.subTest(lang=lang, header=name):
                    found, rows = page.evaluate(show, header)
                    self.assertEqual(found, verdict, rows)
            page.click("#mh-sample")
            self.assertEqual(page.get_attribute(".mh-sum h2", "class"), "fail")

    def test_cron(self):
        once = {"en": "does not mean every 90 minutes", "de": "nicht „alle 90 Minuten“"}
        cases = {
            "*/90 * * * *": {"en": ["At minute 0 past every hour.", once["en"]], "de": ["Zur Minute 0 jeder Stunde.", once["de"]]},
            "0 0 */31 * *": {"en": ["on day 1 of the month", "every 31 days"], "de": ["am 1. des Monats", "alle 31 Tage"]},
            "* */30 * * *": {"en": ["between 00:00 and 00:59"], "de": ["zwischen 00:00 und 00:59 Uhr"]},
            "*/15 9-17 * * 1-5": {"en": ["Every 15 minutes, between 09:00 and 17:59, on Monday through Friday."], "de": ["Alle 15 Minuten, zwischen 09:00 und 17:59 Uhr, montags bis freitags."]},
            "*/25 * * * *": {"en": ["Every 25 minutes.", "only 10 minutes later"], "de": ["Alle 25 Minuten.", "nur 10 Minuten später"]},
            "*/60 * * * *": {"en": ["At minute 0 past every hour."], "de": ["Zur Minute 0 jeder Stunde."]},
        }
        for lang, page in self.both("tools/cron.html"):
            for schedule, wanted in cases.items():
                page.locator("main input").first.fill(schedule)
                text = page.inner_text("main")
                for words in wanted[lang]:
                    with self.subTest(lang=lang, schedule=schedule, words=words):
                        self.assertTrue(words in text, text[:700])
            self.assertFalse("every 60 minutes" in text or "alle 60 Minuten" in text, "once an hour is right, so no warning")

    def test_jwt(self):
        plain = '{"alg":"HS256"}'
        no_number = {"en": "Not a number", "de": "Keine Zahl"}
        no_object = {"en": "The payload is not a JSON object", "de": "Die Payload ist kein JSON-Objekt"}
        for lang, page in self.both("tools/jwt.html"):
            def decode(header, payload):
                page.fill("#jwt-input", token(header, payload))
                return page.inner_text("#jwt-out"), page.locator("#jwt-out .status-bad").all_inner_texts(), page.inner_text("#jwt-error")
            with self.subTest(lang=lang):
                text, bad, error = decode(plain, '{"id":12345678901234567890,"price":1.10,"name":"J\\u00fcrgen","a":[],"exp":%s}' % SAFE)
                for words in ('"id": 12345678901234567890', '"price": 1.10', '"name": "Jürgen"', '"a": []'):
                    self.assertIn(words, text)
                self.assertEqual((bad, error), ([], ""))
                self.assertEqual(decode(plain, '{"role":"user","role":"admin"}')[0].count('"role"'), 2)
                self.assertIn(no_number[lang], " ".join(decode(plain, '{"exp":"%s"}' % SAFE)[1]))
                self.assertIn("None", decode('{"alg":"None"}', '{"exp":%s}' % SAFE)[1])
                self.assertEqual(len(decode('{"typ":"JWT"}', '{"exp":%s}' % SAFE)[1]), 1, "no algorithm")
                for payload in ("null", "[1]", "5"):
                    self.assertIn(no_object[lang], decode(plain, payload)[2])

    def test_subnet(self):
        for lang, page in self.both("tools/subnet.html"):
            field = page.locator("main input").first

            def rows(text, submit=False):
                field.fill(text)
                if submit:
                    field.press("Enter")
                return page.locator("main dl dd").all_inner_texts()
            with self.subTest(lang=lang):
                right = rows("192.168.1.77/24")
                self.assertIn("192.168.1.0/24", right)
                self.assertIn("192.168.1.255", right)
                for same in ("192.168.1.77/255.255.255.0", "192.168.1.77 255.255.255.0", "192.168.1.77 24"):
                    self.assertEqual(rows(same), right, same)
                for wrong in ("192.168.1.77/33", "192.168.1", "nonsense", ""):
                    for submit in (False, True):
                        rows("192.168.1.77/24")
                        self.assertEqual(set(rows(wrong, submit)), {"–"}, "old values under a wrong input: " + wrong)
                self.assertTrue([r for r in rows("198.18.0.1/15") if "RFC 2544" in r])

    def test_json(self):
        wanted = {"en": ("1 value · 0 levels deep", "2 values · 1 level deep"), "de": ("1 Wert · 0 Ebenen tief", "2 Werte · 1 Ebene tief")}
        for lang, page in self.both("tools/json.html"):
            for text, words in zip(("5", "[12345678901234567890]"), wanted[lang]):
                page.locator("main textarea").first.fill(text)
                page.wait_for_function("w => document.querySelector('main').innerText.includes(w)", arg=words, timeout=5000)
            self.assertIn("12345678901234567890", page.inner_text("main"))


class Sheets(Browser):
    def test_one_page(self):
        """Printed from the browser, every sheet fits on one page: on A4 and US Letter, also with a wide font for the commands."""
        margin = {"top": "11mm", "bottom": "11mm", "left": "12mm", "right": "12mm"}
        for path in PAGES:
            if "downloads/" not in path:
                continue
            page = self.open(path)
            wide = "landscape" in page.content()
            for font in (":root {}", ':root { --font-mono: "Courier New", "DejaVu Sans Mono", monospace !important; }'):
                page.add_style_tag(content=font)
                for paper in ("A4", "Letter"):
                    with self.subTest(path=path, paper=paper, font=font):
                        pdf = page.pdf(format=paper, landscape=wide, margin=margin)
                        self.assertEqual(len(re.findall(rb"/Type\s*/Page\b", pdf)), 1)


class Home(Browser):
    def test_big_field(self):
        """The field on the home page finds the right tool."""
        cases = {"10.0.0.0/22": "tools/subnet.html", "0x80070005": "tools/winerror.html", "*/5 * * * *": "tools/cron.html", "755": "tools/chmod.html", "2001:db8::/48": "tools/ipv6.html"}
        for lang, page in self.both("index.html"):
            field = page.locator("main input[type=text], main textarea, main input[type=search]").first
            for text, tool in cases.items():
                with self.subTest(lang=lang, text=text):
                    field.fill(text)
                    page.locator(f"main a[href*='{tool}#']").first.wait_for(timeout=5000)

    def test_news(self):
        """Summaries: one line on computers, at most two on phones, plain text only, and no gap when one is missing."""
        long = "<b>Some</b> <img src=x onerror=alert(1)> words about an event, " * 5
        items = [{"title": "Title " * n, "summary": text, "link": "https://news.example/", "source": "Provider " + str(n)} for n, text in ((3, long), (30, "Short."), (5, ""))]
        body = json.dumps({"updated": "2026-12-24T03:00:00Z", "items": items})
        for lang, page in self.both("index.html"):
            page.route("**/data/news.json", lambda route: route.fulfill(content_type="application/json", body=body))
            for width, lines in ((1280, 1), (800, 1), (390, 2), (340, 2)):
                with self.subTest(lang=lang, width=width):
                    page.set_viewport_size({"width": width, "height": 800})
                    page.reload()
                    page.locator("#news-list a").nth(2).wait_for(timeout=5000)
                    texts = page.locator("#news-list p")
                    self.assertEqual([texts.count(), texts.first.inner_text().strip(), page.locator("#news-list img").count()], [2, long.strip(), 0])
                    heights = texts.evaluate_all("all => all.map(p => Math.round(p.getBoundingClientRect().height / parseFloat(getComputedStyle(p).lineHeight)))")
                    self.assertEqual(heights, [lines, 1])
                    self.assertLessEqual(page.evaluate("document.documentElement.scrollWidth"), width)

    def test_day_and_night(self):
        for lang, page in self.both("index.html"):
            before = page.get_attribute("html", "data-theme")
            page.click(".theme-switch")
            self.assertEqual({before, page.get_attribute("html", "data-theme")}, {"day", "night"})


if __name__ == "__main__":
    unittest.main()
