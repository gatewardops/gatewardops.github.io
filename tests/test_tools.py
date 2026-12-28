"""Uses the site in a real browser, in English and German: python -m unittest discover tests -p test_tools.py

Needs Playwright: pip install playwright, python -m playwright install chromium.
Nothing outside this computer is contacted, so lookups (DNS, speed, IP) are only opened, not run.
"""
import base64
import datetime
import gzip
import hashlib
import io
import ipaddress
import json
import os
import re
import ssl
import stat
import unittest
import zipfile
from email.message import EmailMessage
from urllib.parse import quote

from playwright.sync_api import sync_playwright

from certificates import EXPIRED, VALID
from common import FORWARD, PAGES, ROOT, site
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
    """In four parts, so that they can run at the same time."""

    def test_every_page_1(self): self.pages(0)
    def test_every_page_2(self): self.pages(1)
    def test_every_page_3(self): self.pages(2)
    def test_every_page_4(self): self.pages(3)

    def pages(self, part):
        """No script errors, nothing blocked, and no sideways scrolling on a narrow phone."""
        for path in PAGES[part::4]:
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

    def test_redact_picture(self):
        """What is under a box is gone from the saved picture."""
        make = "() => { const c = document.createElement('canvas'); c.width = 600; c.height = 400; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 600, 400); g.fillStyle = '#f00'; g.fillRect(150, 100, 150, 100); return c.toDataURL('image/png').split(',')[1]; }"
        look = "async s => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let red = 0, black = 0; for (let k = 0; k < d.length; k += 4) { if (d[k] > 200 && d[k + 1] < 50) red++; if (d[k] + d[k + 1] + d[k + 2] === 0) black++; } return [c.width, c.height, red, black]; }"
        for lang, page in self.both("tools/redact.html"):
            with self.subTest(lang=lang):
                page.set_input_files("#rd-file", {"name": "shot.png", "mimeType": "image/png", "buffer": base64.b64decode(page.evaluate(make))})
                page.wait_for_selector("#rd-work:not([hidden])")
                page.wait_for_function("() => document.querySelector('#rd-view').width > 300 && document.querySelector('#rd-page').style.width")
                self.assertTrue(page.is_disabled("#rd-save"), "nothing to save yet")
                box = page.locator("#rd-view").bounding_box()
                x, y, w, h = box["x"], box["y"], box["width"], box["height"]
                page.mouse.move(x + w * .2, y + h * .2)
                page.mouse.down()
                page.mouse.move(x + w * .55, y + h * .55, steps=4)
                page.mouse.up()
                with page.expect_download() as download:
                    page.click("#rd-save")
                with open(download.value.path(), "rb") as f:
                    width, height, red, black = page.evaluate(look, base64.b64encode(f.read()).decode())
                self.assertEqual((width, height, red), (600, 400, 0))
                self.assertGreater(black, 150 * 100)

                def drag(x0, y0, x1, y1):
                    page.mouse.move(x + w * x0, y + h * y0)
                    page.mouse.down()
                    page.mouse.move(x + w * x1, y + h * y1, steps=4)
                    page.mouse.up()
                    return page.locator(".rd-it").evaluate_all("all => all.map(b => b.style.left + ' ' + b.style.top)")
                first = drag(.9, .9, .9, .9)
                both = drag(.4, .4, .8, .8)
                self.assertEqual((len(first), len(both), both[:1]), (1, 2, first), "a careless swipe must not uncover anything")
                page.mouse.click(x + w * .25, y + h * .25)
                moved = drag(.25, .25, .35, .25)
                self.assertEqual(len(moved), 2)
                self.assertNotEqual(moved[0], first[0], "a selected box can be moved")
                page.click("#rd-undo")
                page.click("#rd-undo")
                self.assertEqual(page.locator(".rd-it").count(), 0)

    def test_encrypt(self):
        """Locked and opened again, and nothing comes out with a wrong password or a changed file."""
        text = "Grüße aus dem Test".encode()
        for lang, page in self.both("tools/encrypt.html"):
            def run(name, data, password):
                if page.is_visible("#en-other"):
                    page.click("#en-other")
                page.set_input_files("#en-file", {"name": name, "mimeType": "", "buffer": data})
                page.fill("#en-pw", password)
                page.wait_for_selector("#en-go:enabled")
                page.click("#en-go")

            def saved(*what):
                with page.expect_download() as download:
                    run(*what)
                with open(download.value.path(), "rb") as f:
                    return download.value.suggested_filename, f.read()
            with self.subTest(lang=lang):
                name, locked = saved("note.txt", text, "correct horse battery")
                self.assertEqual((name, locked[:8]), ("note.txt.gwlock", b"GWLOCK01"))
                self.assertFalse(text in locked or b"note.txt" in locked)
                self.assertEqual(saved(name, locked, "correct horse battery"), ("note.txt", text))
                changed = locked[:-1] + bytes([locked[-1] ^ 1])
                for data, password in ((locked, "wrong horse battery"), (changed, "correct horse battery"), (locked[:40], "correct horse battery")):
                    run(name, data, password)
                    page.wait_for_selector("#en-status.error")

    def test_encode(self):
        text = 'Grüße & "Küsse" <b>100%</b> 😀'
        codes = {"b64": base64.b64encode(text.encode()).decode(), "b64url": base64.urlsafe_b64encode(text.encode()).decode().rstrip("="), "url": quote(text, safe="-_.~"),
                 "html": "Grüße &amp; &quot;Küsse&quot; &lt;b&gt;100%&lt;/b&gt; 😀", "hex": text.encode().hex(" ").upper()}
        for lang, page in self.both("tools/encode.html"):
            for kind, code in codes.items():
                with self.subTest(lang=lang, kind=kind):
                    page.select_option("#ec-kind", kind)
                    page.fill("#ec-text", text)
                    self.assertEqual(page.input_value("#ec-code"), code)
                    page.fill("#ec-code", "")
                    page.fill("#ec-code", code)
                    self.assertEqual(page.input_value("#ec-text"), text)
            for kind, wrong in (("b64", "abc$"), ("b64", "iVBORw0KGgo="), ("url", "a%2"), ("hex", "4")):
                page.select_option("#ec-kind", kind)
                page.fill("#ec-code", wrong)
                self.assertEqual((page.input_value("#ec-text"), page.locator("#ec-status.error").count()), ("", 1), wrong)

    def test_robocopy(self):
        for lang, page in self.both("tools/robocopy.html"):
            def build(what, source, target):
                page.check(f"[name=do][value={what}]")
                page.fill("#rb-from", source)
                page.fill("#rb-to", target)
                return page.inner_text("#rb-run") if page.is_visible("#rb-out") else ""
            with self.subTest(lang=lang):
                self.assertEqual(build("copy", "C:\\My files\\", "\\\\nas\\backup"), 'robocopy "C:\\My files" \\\\nas\\backup /E /DCOPY:DAT /XJ /R:2 /W:5 /NP')
                self.assertTrue(page.inner_text("#rb-try").endswith(" /L"), "the trial run changes nothing")
                self.assertFalse(page.is_visible("#rb-warn"))
                self.assertIn(" /MIR ", build("mirror", "C:\\Data", "E:\\Data"))
                self.assertIn("E:\\Data", page.inner_text("#rb-warn"))
                for what, source, target in (("copy", "C:\\Data", "c:/data/"), ("copy", "C:\\Data", "C:\\Data\\Backup"), ("mirror", "C:\\Data\\x", "C:\\Data"), ("mirror", "C:\\Data", "E:\\"), ("copy", "Data", "E:\\x"), ("copy", "", "")):
                    self.assertEqual(build(what, source, target), "", (what, source, target))


    def test_winget(self):
        ids = []
        for lang, page in self.both("tools/winget.html"):
            with self.subTest(lang=lang):
                self.assertTrue(page.is_disabled("#wg-copy"))
                for preset, least in (("home", 5), ("work", 8), ("it", 8)):
                    page.click("[data-set=%s]" % preset)
                    self.assertGreaterEqual(page.locator("#wg-groups :checked").count(), least, preset + ": a name in the preset is misspelled")
                page.click("[data-set='']")
                self.assertTrue(page.is_disabled("#wg-copy"))
                page.check("[value='7zip.7zip']")
                page.check("[value='VideoLAN.VLC']")
                self.assertEqual(page.inner_text("#wg-cmd"), "winget install -e -s winget VideoLAN.VLC 7zip.7zip")
                page.check("#wg-ok")
                self.assertTrue(page.inner_text("#wg-cmd").endswith("--accept-package-agreements --accept-source-agreements"))
                ids.append(page.locator("#wg-groups input").evaluate_all("all => all.map(i => i.value)"))
                self.assertEqual(len(set(ids[-1])), len(ids[-1]), "an ID is there twice")
                self.assertFalse([i for i in ids[-1] if not re.fullmatch(r"[\w+-]+(\.[\w+-]+)+", i)])

    def test_link_check(self):
        """Address, verdict, and the part of the address that counts."""
        cases = [
            ("https://www.paypal.com/signin", "ok", "paypal.com"),
            ("https://www.paypal.com.account-check.test/login", "bad", "account-check.test"),
            ("https://xn--pypal-4ve.example/", "bad", "p\u0430ypal.example"),
            ("https://rnicrosoft.example/", "bad", "rnicrosoft.example"),
            ("https://google.com@evil.example/", "bad", "evil.example"),
            ("https://dhl-paket.example/track", "bad", "dhl-paket.example"),
            ("https://pineapple.example/", "ok", "pineapple.example"),
            ("https://www.bbc.co.uk/news", "ok", "bbc.co.uk"),
            ("https://someone.github.io/", "warn", "someone.github.io"),
            ("http://203.0.113.9/", "warn", "203.0.113.9"),
            ("https://bit.ly/abc", "warn", "bit.ly"),
            ("https://eur01.safelinks.protection.outlook.com/?url=https%3A%2F%2Fpaypal-login.example%2F&data=1", "bad", "paypal-login.example"),
            ("hxxps://shop[.]example/x", "ok", "shop.example"),
            ("javascript:alert(1)", "bad", ""),
        ]
        for lang, page in self.both("tools/link.html"):
            for link, level, domain in cases:
                with self.subTest(lang=lang, link=link):
                    page.fill("#lk-in", link)
                    got = page.evaluate("() => { const e = document.querySelector('.lk'); return [e.className.slice(3), (e.querySelector('.lk-host b') || {}).textContent || '']; }")
                    self.assertEqual(got, [level, domain])
            with self.subTest(lang=lang, link="tracking and pasted email"):
                page.fill("#lk-in", "https://shop.example/a?id=7&utm_source=x&gclid=1&b=%20c#top")
                self.assertEqual(page.inner_text(".lk-clean code"), "https://shop.example/a?id=7&b=%20c#top")
                page.evaluate("""() => { const d = new DataTransfer(); d.setData('text/html', '<a href="https://account-check.test/x">www.paypal.com</a> <a href="https://shop.example/">here</a>'); d.setData('text/plain', 'www.paypal.com here');
                    document.querySelector('#lk-in').dispatchEvent(new ClipboardEvent('paste', {clipboardData: d, bubbles: true, cancelable: true})); }""")
                self.assertEqual(page.locator(".lk").evaluate_all("all => all.map(e => e.className)"), ["lk bad", "lk ok"])
                self.assertEqual(page.locator("#lk-out a").count(), 0, "checked links must never be clickable")

    def test_qr_read(self):
        """The reader with a detector that stands in for the browser's own (jsQR comes from cdnjs, which these tests don't contact)."""
        for lang, page in self.both("tools/qr.html"):
            with self.subTest(lang=lang):
                page.add_init_script("window.BarcodeDetector = class { static async getSupportedFormats() { return ['qr_code']; } async detect() { return [{rawValue: window.code}]; } };")
                page.goto(page.url + "#read")
                page.reload()
                self.assertTrue(page.is_visible("#qr-drop"))
                self.assertFalse(page.is_visible("#qr-make"))
                picture = {"name": "a.png", "mimeType": "image/png", "buffer": base64.b64decode(page.evaluate("document.querySelector('#qr-canvas').toDataURL().split(',')[1]"))}
                for code, rows in (("WIFI:T:WPA;S:Cafe\\;Bar;P:pa\\:ss;;", ["Cafe;Bar", "pa:ss", "WPA"]), ("BCD\n002\n1\nSCT\n\nExample e.V.\nDE00123456781234567890\nEUR12.5", ["Example e.V.", "DE00 1234 5678 1234 5678 90"]), ("mailto:a@example.com?subject=Hello%20you", ["a@example.com", "Hello you"])):
                    page.evaluate("code => { window.code = code; document.querySelector('#qr-found').textContent = ''; }", code)
                    page.set_input_files("#qr-file", picture)
                    page.wait_for_selector("#qr-found .val")
                    self.assertEqual(page.locator("#qr-found .val").all_inner_texts()[:len(rows)], rows)
                page.evaluate("() => { window.code = 'https://paypal-login.example/'; document.querySelector('#qr-found').textContent = ''; }")
                page.set_input_files("#qr-file", picture)
                page.click("#qr-found .btn")
                page.wait_for_selector(".lk.bad")
                self.assertTrue(page.url.endswith("/tools/link.html"), "the link must not appear in the address")

    def test_dmarc(self):
        def record(ip, count, passed): return "<record><row><source_ip>%s</source_ip><count>%d</count><policy_evaluated><disposition>none</disposition><dkim>%s</dkim><spf>fail</spf></policy_evaluated></row><identifiers><header_from>example.com</header_from></identifiers><auth_results/></record>" % (ip, count, "pass" if passed else "fail")
        def report(number, records): return ("<feedback><report_metadata><org_name>mail%d.example</org_name><report_id>%d</report_id><date_range><begin>1766534400</begin><end>1766620799</end></date_range></report_metadata><policy_published><domain>example.com</domain><p>none</p></policy_published>%s</feedback>" % (number, number, records)).encode()
        first, second, third = report(1, record("192.0.2.1", 90, True)), report(2, record("192.0.2.1", 5, True) + record("203.0.113.5", 3, False)), report(3, record("192.0.2.2", 2, True))
        packed = io.BytesIO()
        with zipfile.ZipFile(packed, "w", zipfile.ZIP_DEFLATED) as z:
            z.writestr("second.xml", second)
            z.writestr("first.xml", first)
        mail = EmailMessage()
        mail["Subject"] = "Report"
        mail.set_content("See attachment")
        mail.add_attachment(gzip.compress(third), maintype="application", subtype="gzip", filename="third.xml.gz")
        for lang, page in self.both("tools/dmarc.html"):
            with self.subTest(lang=lang):
                page.set_input_files("#dm-file", {"name": "wrong.xml", "mimeType": "text/xml", "buffer": b"<html/>"})
                page.wait_for_selector("#dm-say.error")
                self.assertFalse(page.is_visible("#dm-res"))
                page.set_input_files("#dm-file", [{"name": n, "mimeType": "application/octet-stream", "buffer": b} for n, b in (("first.xml.gz", gzip.compress(first)), ("two.zip", packed.getvalue()), ("mail.eml", mail.as_bytes()))])
                page.wait_for_function("() => document.querySelectorAll('#dm-rows tr').length === 3")
                self.assertEqual(re.findall(r"\d+", page.inner_text("#dm-share") + " " + page.inner_text("#dm-count")), ["97", "97", "100"])
                self.assertEqual(page.locator("#dm-rows td:first-child code").all_inner_texts(), ["203.0.113.5", "192.0.2.1", "192.0.2.2"], "failures first, then by number")


class Lookups(Browser):
    """The tools that ask another service, with made-up answers."""

    def answer(self, page, pattern, reply):
        """reply(url) gives the text or the object to send back, or None for no answer."""
        def handle(route):
            self.asked.append(route.request.url)
            got = reply(route.request.url)
            if got is None:
                return route.abort()
            route.fulfill(body=got if isinstance(got, str) else json.dumps(got), headers={"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*"})
        self.asked = []
        page.route(pattern, handle)

    def test_status(self):
        def reply(url):
            if "incidents.json" in url:
                return [{"end": "2026-01-01", "status_impact": "SERVICE_OUTAGE"}] if "appsstatus" in url else [{"status_impact": "SERVICE_OUTAGE", "service_name": "Compute"}]
            if "slack" in url:
                return {"active_incidents": [{"type": "incident", "title": "Slow <b>messages</b>"}]}
            if "zoom" in url:
                return None
            return {"status": {"indicator": "major" if "github" in url else "none", "description": "Big trouble"}}
        for lang, page in self.both("tools/status.html"):
            with self.subTest(lang=lang):
                self.answer(page, re.compile(r"^https://"), reply)
                self.assertEqual(page.locator("#st-cols a[href^='https://']").count(), 30)
                self.assertEqual(self.asked, [], "nothing is asked before the click")
                page.click("#st-go")
                page.wait_for_selector("#st-go:not([disabled])")
                self.assertEqual(len(self.asked), 22)
                rows = dict(page.locator(".st-list li").evaluate_all("all => all.map(l => [l.querySelector('a').textContent, l.querySelector('.chip').className.slice(5) + '|' + l.querySelector('small').textContent])"))
                self.assertEqual([rows[n] for n in ("Google Workspace, Gmail", "Google Cloud", "Slack", "GitHub", "Zoom", "Figma")], ["ok|", "bad|Compute", "warn|Slow <b>messages</b>", "bad|Big trouble", "|", "ok|"])
                self.assertRegex(page.inner_text("#st-say"), r"^3 .*, 1 ")
                self.errors = [e for e in self.errors if "Failed to load resource" not in e]

    def test_leak_check(self):
        known = hashlib.sha1("Pässword 1".encode()).hexdigest().upper()
        for lang, page in self.both("tools/password.html#leak"):
            with self.subTest(lang=lang):
                self.answer(page, "https://api.pwnedpasswords.com/**", lambda url: "0" * 35 + ":0\r\n" + known[5:] + ":1234\r\n" + "F" * 35 + ":7")
                for text, found in (("Pässword 1", True), ("something else", False)):
                    page.fill("#lk-in", text)
                    self.assertFalse(page.is_visible("#lk-res"))
                    page.press("#lk-in", "Enter")
                    page.wait_for_selector("#lk-res:not([hidden])")
                    self.assertEqual("234" in page.inner_text("#lk-res"), found)
                self.assertEqual(self.asked, ["https://api.pwnedpasswords.com/range/" + hashlib.sha1(t.encode()).hexdigest().upper()[:5] for t in ("Pässword 1", "something else")], "only five characters leave the browser")


class Support(Browser):
    """Problem report, reply templates, admin commands and the Windows lookup."""
    FILL = """(all, text) => all.forEach(i => { i.value = text; i.dispatchEvent(new Event('input', {bubbles: true})); })"""
    NASTY = "O'Brien \u2019x\u2018 $(calc) `\"; & <b>"

    def test_report(self):
        for lang, page in self.both("tools/report.html"):
            kinds = page.locator("[name=kind]").evaluate_all("all => all.map(i => i.value)")
            self.assertEqual(len(kinds), 10)
            for kind in kinds:
                with self.subTest(lang=lang, kind=kind):
                    page.goto(self.base + ("de/" if lang == "de" else "") + "tools/report.html?" + kind + "#" + kind)
                    self.assertTrue(page.is_checked("[name=kind][value=%s]" % kind))
                    page.locator("#rp input[type=text]").evaluate_all(self.FILL, "Value<b>")
                    page.locator("#rp select").evaluate_all("all => all.forEach(s => { s.selectedIndex = 1; s.dispatchEvent(new Event('change', {bubbles: true})); })")
                    page.locator("#rp input[type=checkbox]").evaluate_all("all => all.forEach(i => i.checked || i.click())")
                    page.fill("#rp-what", "It stopped")
                    page.fill("#rp-err", "Error 0x80070005")
                    text = page.inner_text("#rp-sub") + "\n" + page.inner_text("#rp-text")
                    self.assertIn("It stopped", text)
                    self.assertNotRegex(text, "undefined|null|NaN|{")
                    self.assertEqual(text.count("Value<b>"), page.locator("#rp input[type=text]").count())
                    self.assertTrue(page.locator("#rp-help a[href*='0x80070005']").count() or page.is_visible("#rp-now"), "the code leads to the error lookup")

    def test_replies(self):
        for lang, page in self.both("tools/replies.html"):
            count = page.locator("#rt-which option").count()
            self.assertEqual(count, 18)
            for number in range(count):
                page.select_option("#rt-which", str(number))
                for mail in ("en", "de"):
                    with self.subTest(lang=lang, number=number, mail=mail):
                        page.click("[data-lang=%s]" % mail)
                        blanks = page.locator("#rt-fields input")
                        blanks.evaluate_all(self.FILL, "Value<b>")
                        text = page.inner_text("#rt-sub") + page.inner_text("#rt-text")
                        self.assertNotRegex(text, "undefined|[{}]")
                        self.assertGreaterEqual(text.count("Value<b>"), blanks.count(), "a blank has no place in the text")
                        self.assertEqual(page.locator("#rt-text mark, #rt-sub mark").count(), 0)
                        blanks.evaluate_all(self.FILL, "")
            page.fill("#rt-sign", "Alex")
            self.assertIsNone(page.evaluate("localStorage.getItem('gw-sign')"), "the name is only kept after ticking the box")

    def test_admin(self):
        """Every value stays inside its quotes: a quote in a value is doubled, also the curly ones that PowerShell accepts."""
        inside = re.compile("'(?:[^'\u2018\u2019\u201a\u201b]|['\u2018\u2019\u201a\u201b]{2})*'")
        for lang, page in self.both("tools/admin.html"):
            seen = 0
            for place in ("ad", "m365", "pc"):
                page.click("[data-env=%s]" % place)
                for task in page.locator("#ad-task option").evaluate_all("all => all.map(o => o.value)"):
                    with self.subTest(lang=lang, place=place, task=task):
                        page.select_option("#ad-task", task)
                        self.assertNotRegex(page.text_content("#ad-cmd"), "undefined|{[a-z]+}")
                        boxes = page.locator("#ad-fields input:not([inputmode=numeric])")
                        boxes.evaluate_all(self.FILL, self.NASTY)
                        command = page.text_content("#ad-cmd")
                        left = inside.sub("", command)
                        self.assertNotIn("calc", left, command)
                        self.assertEqual("calc" in command, boxes.count() > 0)
                        seen += 1
            self.assertEqual(seen, 36)

    def test_events(self):
        for lang, page in self.both("tools/winerror.html"):
            with open(os.path.join(ROOT, "assets", "events-%s.json" % lang), encoding="utf-8") as f:
                events = json.load(f)
            for text, kind, name in (("4625", "event", events["4625"][0][3]), ("Event ID 41", "event", events["41"][0][3]), ("Ereignis-ID 4740", "event", events["4740"][0][3]), ("0x80070005", "error", None), ("1603", "error", None), ("CRITICAL_PROCESS_DIED", "error", None)):
                with self.subTest(lang=lang, text=text):
                    page.fill("#we-q", text)
                    page.press("#we-q", "Enter")
                    page.locator(".res").first.wait_for(timeout=5000)
                    self.assertEqual("event" if page.locator(".res .cmd").count() else "error", kind)
                    if name:
                        self.assertIn(name, page.inner_text("main"))

    def test_event_lists(self):
        """The German list has the same events as the English one."""
        both = []
        for lang in ("en", "de"):
            with open(os.path.join(ROOT, "assets", "events-%s.json" % lang), encoding="utf-8") as f:
                both.append(json.load(f))
        self.assertEqual(*[{k: [(e[0], e[1], e[2], len(e[5])) for e in v] for k, v in d.items()} for d in both])
        self.assertTrue(all(all(e[3:5]) and (e[5] or not e[2]) for d in both for v in d.values() for e in v), "every problem has first steps")


class Calculators(Browser):
    """Results compared with Python's own."""

    def test_password(self):
        for lang, page in self.both("tools/password.html"):
            with self.subTest(lang=lang):
                def made():
                    return page.locator("#out li code").all_inner_texts()
                self.assertEqual({len(p) for p in made()}, {20})
                page.fill("#pw-len", "64")
                for box in ("upper", "lower", "symbols"):
                    page.uncheck("#pw-" + box)
                self.assertTrue(all(re.fullmatch("[0-9]{64}", p) for p in made()), made())
                first = made()
                page.click("#again")
                self.assertFalse(set(first) & set(made()), "every click makes new ones")
                page.click("#tab-pp")
                page.fill("#pp-n", "5")
                page.select_option("#pp-sep", ".")
                self.assertTrue(all(len(p.split(".")) == 5 for p in made()), made())

    def test_hash(self):
        names = ("sha1", "sha256", "sha384", "sha512")
        for lang, page in self.both("tools/hash.html"):
            for text in ("abc", "Grüße \U0001f600"):
                with self.subTest(lang=lang, text=text):
                    page.fill("#hash-text", text)
                    for name in names:
                        page.get_by_text(hashlib.new(name, text.encode()).hexdigest(), exact=True).wait_for(timeout=3000)
            with self.subTest(lang=lang, text="a file"):
                data = bytes(range(256)) * 5000
                page.set_input_files("#hash-file", {"name": "a.bin", "mimeType": "application/octet-stream", "buffer": data})
                for name in names:
                    page.get_by_text(hashlib.new(name, data).hexdigest(), exact=True).wait_for(timeout=3000)

    def test_ipv6(self):
        for lang, page in self.both("tools/ipv6.html"):
            for text in ("2001:db8:abcd:12::1/64", "fd12:3456:789a:1::42/56", "::1/128", "2001:DB8:0:0:1:0:0:1/33", "::ffff:192.0.2.10/96", "::/0"):
                with self.subTest(lang=lang, text=text):
                    page.fill("#v6-in", text)
                    page.press("#v6-in", "Enter")
                    net, address = ipaddress.ip_network(text, strict=False), ipaddress.ip_address(text.split("/")[0])
                    values = page.locator("#v6-out .val").all_inner_texts()
                    self.assertEqual(ipaddress.ip_network(values[0]), net)
                    self.assertIn(":".join(re.findall("....", "%032x" % int(address))), values)
                    self.assertIn(net[-1], [ipaddress.ip_address(v) for v in values if re.fullmatch("[0-9a-f:.]+", v)])
                    self.assertIn(address.reverse_pointer, page.inner_text("#v6-out"))
            for wrong in ("2001:db8::1::2", "12345::", "2001:db8::/129", "10.0.0.1"):
                with self.subTest(lang=lang, text=wrong):
                    page.fill("#v6-in", wrong)
                    page.press("#v6-in", "Enter")
                    self.assertEqual(page.locator("#v6-status.error").count(), 1)

    def test_chmod(self):
        for lang, page in self.both("tools/chmod.html"):
            for mode in ("755", "640", "000", "777", "4755", "2770", "1777", "7000"):
                with self.subTest(lang=lang, mode=mode):
                    page.fill("#cm-oct", mode)
                    letters = stat.filemode(stat.S_IFREG | int(mode, 8))[1:]
                    self.assertEqual(page.input_value("#cm-sym"), letters)
                    self.assertEqual(page.inner_text("#cm-cmd"), "chmod " + mode + " file")
                    page.fill("#cm-oct", "644")
                    page.fill("#cm-sym", letters)
                    self.assertEqual(int(page.input_value("#cm-oct"), 8), int(mode, 8))
            page.fill("#um-in", "027")
            self.assertTrue({"640", "750"} <= set(re.findall(r"\d{3}", page.inner_text("#um-out"))))

    def test_timestamp(self):
        """The computer's time zone is Berlin."""
        cases = {"0": "1970-01-01T00:00:00Z", "-1": "1969-12-31T23:59:59Z", "2147483648": "2038-01-19T03:14:08Z", "1700000000123": "2023-11-14T22:13:20.123Z", "133800000000000000": "2024-12-30T02:40:00Z",
                 "2026-07-01 12:00": "2026-07-01T10:00:00Z", "2026-03-29T02:30": "2026-03-29T01:30:00Z", "2026-12-25T10:00:00+05:30": "2026-12-25T04:30:00Z", "03.04.2024": "2024-04-02T22:00:00Z", "31.12.2026, 7:05": "2026-12-31T06:05:00Z"}
        for lang, page in self.both("tools/timestamp.html"):
            for text, utc in cases.items():
                with self.subTest(lang=lang, text=text):
                    page.fill("#ts-in", text)
                    page.press("#ts-in", "Enter")
                    seconds = int(datetime.datetime.fromisoformat(utc.replace("Z", "+00:00")).timestamp())
                    values = page.locator("#ts-out .val").all_inner_texts()
                    self.assertIn(utc, values)
                    self.assertTrue(str(seconds) in values or "." in utc, values)
            for wrong in ("abc", "31.02.2024", "2024-13-01", "9223372036854775807"):
                with self.subTest(lang=lang, text=wrong):
                    page.fill("#ts-in", wrong)
                    page.press("#ts-in", "Enter")
                    self.assertEqual(page.locator("#ts-out .val").count(), 0)

    def test_shutdown(self):
        cases = {("win", "shutdown"): "shutdown /s /t 5400", ("win", "restart"): "shutdown /r /t 5400", ("win", "hibernate"): "Start-Sleep -Seconds 5400; shutdown /h", ("mac", "shutdown"): "sudo shutdown -h +90",
                 ("mac", "sleep"): "sudo shutdown -s +90", ("linux", "restart"): "sudo shutdown -r +90", ("linux", "sleep"): "sudo systemd-run --unit=gw-suspend --on-active=5400s systemctl suspend"}
        for lang, page in self.both("tools/shutdown.html"):
            page.click("[data-min='90']")
            for (system, action), command in cases.items():
                with self.subTest(lang=lang, system=system, action=action):
                    page.locator("[name=os][value=%s]" % system).check(force=True)
                    page.locator("[name=act][value=%s]" % action).check(force=True)
                    self.assertEqual(page.inner_text("#cmd"), command)
                    if action in ("shutdown", "restart"):
                        self.assertTrue(page.inner_text("#warn"), "programs are closed without asking")
            with self.subTest(lang=lang, text="message and wrong time"):
                page.locator("[name=os][value=win]").check(force=True)
                page.locator("[name=act][value=shutdown]").check(force=True)
                page.fill("#msg", 'Bye" & calc')
                self.assertEqual(page.inner_text("#cmd"), 'shutdown /s /t 5400 /c "Bye calc"')
                page.fill("#h", "-1")
                self.assertNotIn("shutdown", page.inner_text("#cmd"), "a wrong time gives no command")
                self.assertTrue(page.inner_text("#err"))


class Readers(Browser):
    def test_certificate(self):
        for lang, page in self.both("tools/certificate.html"):
            for pem, level, name in ((VALID, "ok", "*.shop.example"), (EXPIRED, "bad", "old.example")):
                with self.subTest(lang=lang, name=name):
                    page.fill("#ce-in", pem)
                    page.locator("#ce-out .state b." + level).first.wait_for(timeout=5000)
                    text = page.locator("#ce-out").evaluate("e => e.textContent").replace(":", "").lower()
                    self.assertIn(name, text)
                    self.assertIn(hashlib.sha256(ssl.PEM_cert_to_DER_cert(pem)).hexdigest(), re.sub(r"\s", "", text))
            with self.subTest(lang=lang, name="as a file, and nonsense"):
                page.set_input_files("#ce-file", {"name": "a.cer", "mimeType": "application/x-x509-ca-cert", "buffer": ssl.PEM_cert_to_DER_cert(VALID)})
                page.locator("#ce-out .state b.ok").first.wait_for(timeout=5000)
                page.fill("#ce-in", "nonsense")
                page.locator("#ce-status.error").wait_for(timeout=5000)

    def test_logs(self):
        text = "\n".join("2026-12-25 10:%02d:00 %s Disk %d %s" % (n, "ERROR" if n % 10 == 0 else "INFO", n, "failed <b>" if n % 10 == 0 else "fine") for n in range(60))
        for lang, page in self.both("tools/logs.html"):
            for name, data in (("a.log", text.encode()), ("a.log.gz", gzip.compress(text.encode())), ("b.log", text.encode("utf-16"))):
                with self.subTest(lang=lang, name=name):
                    page.set_input_files("#lg-file", {"name": name, "mimeType": "application/octet-stream", "buffer": data})
                    page.wait_for_selector("#lg-view:not([hidden])")
                    self.assertEqual(page.locator("#lg-groups li").count(), 1, "the six errors are one group")
                    self.assertRegex(page.inner_text("#lg-groups"), r"\b6\b")
                    self.assertRegex(page.inner_text("#lg-count"), r"^6 .*60")
                    self.assertEqual(page.locator("#lg-lines b").count(), 0)
                    page.click("#lg-new")

    def test_diff(self):
        for lang, page in self.both("tools/diff.html"):
            with self.subTest(lang=lang):
                page.fill("#df-a", "one\ntwo words here\nthree\nfour\n")
                page.fill("#df-b", "one\ntwo words there\nfour\nfive <b>\n")
                page.locator("#df-out", has_text="five <b>").wait_for(timeout=5000)
                self.assertEqual(re.findall(r"\d+", page.inner_text("#df-stats")), ["1", "1", "1"])
                page.fill("#df-b", "ONE\ntwo  words here\nthree\nfour\n")
                page.check("#df-ws")
                page.check("#df-case")
                page.wait_for_selector("#df-out table", state="detached", timeout=5000)

    def test_image(self):
        """A photo gets smaller, keeps its shape and loses the hidden data."""
        for lang, page in self.both("tools/image.html"):
            with self.subTest(lang=lang):
                photo = page.evaluate("""async () => { const c = new OffscreenCanvas(1600, 1000), x = c.getContext('2d'), d = x.createImageData(1600, 1000); let r = 7; for (let i = 0; i < d.data.length; i++) { r = r * 16807 % 2147483647; d.data[i] = i % 4 === 3 ? 255 : r % 256; } x.putImageData(d, 0, 0);
                    const f = new FileReader(); f.readAsDataURL(await c.convertToBlob({type: 'image/jpeg', quality: 1})); await new Promise(done => f.onload = done); return f.result.split(',')[1]; }""")
                photo = base64.b64decode(photo)
                secret = b"Exif\0\0MM\0*\0\0\0\x08\0\0\0\0\0\0 secret place"
                photo = photo[:2] + b"\xff\xe1" + (len(secret) + 2).to_bytes(2, "big") + secret + photo[2:]
                page.select_option("#s-size", "800")
                page.set_input_files("#im-files", {"name": "p.jpg", "mimeType": "image/jpeg", "buffer": photo})
                button = page.locator("#list button").first
                button.wait_for(timeout=10000)
                with page.expect_download() as got:
                    button.click()
                with open(got.value.path(), "rb") as f:
                    small = f.read()
                self.assertLess(len(small), len(photo) / 2)
                self.assertNotIn(b"secret place", small)
                self.assertEqual(page.evaluate("async b => { const i = await createImageBitmap(new Blob([Uint8Array.from(atob(b), c => c.charCodeAt(0))])); return [i.width, i.height]; }", base64.b64encode(small).decode()), [800, 500])

    def test_qr_make(self):
        """The text inside the code for every kind; special characters must not break Wi-Fi and contact codes."""
        cases = {"text": ({"#f-text": "https://example.com/?a=1"}, "https://example.com/?a=1"), "wifi": ({"#f-ssid": "a;b", "#f-wpass": 'p,"w\\'}, 'WIFI:T:WPA;S:a\\;b;P:p\\,\\"w\\\\;;'),
                 "email": ({"#f-to": "a@example.com", "#f-subj": "H & x"}, "mailto:a@example.com?subject=H%20%26%20x"), "tel": ({"#f-tel": "+49 30 1"}, "tel:+49301"), "sms": ({"#f-smsto": "+49301", "#f-smsmsg": "Hi: x"}, "SMSTO:+49301:Hi: x")}
        for lang, page in self.both("tools/qr.html"):
            for kind, (fields, payload) in cases.items():
                with self.subTest(lang=lang, kind=kind):
                    page.click("#tab-" + kind)
                    for field, value in fields.items():
                        page.fill(field, value)
                    self.assertEqual(page.text_content("#qr-payload"), payload)
            with self.subTest(lang=lang, kind="download"), page.expect_download() as got:
                page.click("#dl-svg")
            with open(got.value.path(), encoding="utf-8") as f:
                self.assertIn("<svg", f.read(200))


class Game(Browser):
    """The learning game: its own rules are tested where it is made, here only how it fits into the site."""

    def test_game(self):
        twin, name = {"en": "de", "de": "en"}, {"en": "IT Career", "de": "IT-Laufbahn"}
        for lang, page in self.both("game.html"):
            with self.subTest(lang=lang):
                page.wait_for_selector(".career")
                self.assertEqual((page.get_attribute("html", "lang"), page.locator("h1").text_content()), (lang, name[lang]))
                levels = page.locator("ol.tickets li .tag").filter(has_text=re.compile(r"^Level \d+$")).count()
                self.assertIn(" %d IT" % levels, page.get_attribute('meta[name="description"]', "content"), "the number of levels in the texts")
                for width in (1280, 340):
                    page.set_viewport_size({"width": width, "height": 740})
                    self.assertLessEqual(page.evaluate("document.documentElement.scrollWidth"), width, "sideways scrolling")
                    self.assertTrue(page.is_visible("header .home svg"))
                page.locator(".next [data-play]").click()
                self.assertTrue(page.is_visible("#game"))
                for scheme, wanted in (("dark", "night"), ("light", "day")):
                    page.emulate_media(color_scheme=scheme)
                    page.wait_for_function("t => document.documentElement.dataset.theme === t", arg=wanted)
                page.click("#theme")
                theme = page.get_attribute("html", "data-theme")
                page.click("#lang")
                other = twin[lang]
                self.assertTrue(page.url.endswith("/de/game.html") == (other == "de") and page.title().startswith(name[other]), page.url)
                page.reload()
                page.wait_for_selector(".career")
                self.assertEqual((page.get_attribute("html", "lang"), page.get_attribute("html", "data-theme")), (other, theme))
                page.click("header .home")
                page.wait_for_selector("#sf-q")
                self.assertEqual((page.get_attribute("html", "lang"), page.get_attribute("html", "data-theme")), (other, theme), "the home page takes both over")
                self.assertEqual(self.errors, [])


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
        cases = {"10.0.0.0/22": "tools/subnet.html", "0x80070005": "tools/winerror.html", "*/5 * * * *": "tools/cron.html", "755": "tools/chmod.html", "4625": "tools/winerror.html", "event 41": "tools/winerror.html", "2001:db8::/48": "tools/ipv6.html"}
        for lang, page in self.both("index.html"):
            field = page.locator("main input[type=text], main textarea, main input[type=search]").first
            for text, tool in cases.items():
                with self.subTest(lang=lang, text=text):
                    field.fill(text)
                    page.locator(f"main a[href*='{tool}#']:visible").first.wait_for(timeout=5000)
            with self.subTest(lang=lang, text="a whole link"):
                field.fill("https://www.paypal.com.account-check.test/login?token=secret")
                page.locator("#sf-res .btn").first.click()
                page.wait_for_selector(".lk.bad")
                self.assertTrue(page.url.endswith("/tools/link.html"), "the link must not appear in the address")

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
