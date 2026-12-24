"""Uses the site in a real browser, in English and German: python -m unittest discover tests -p test_tools.py

Needs Playwright: pip install playwright, python -m playwright install chromium.
Nothing outside this computer is contacted, so lookups (DNS, speed, IP) are only opened, not run.
"""
import base64
import gzip
import io
import json
import re
import unittest
import zipfile
from email.message import EmailMessage
from urllib.parse import quote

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

    def test_screen_off(self):
        """Draw, move, resize and remove black areas, and what ends up in the command."""
        for lang, page in self.both("tools/screen-off.html"):
            with self.subTest(lang=lang):
                self.assertTrue(page.is_disabled("#so-copy"))
                box = page.locator("#so-screen").bounding_box()

                def drag(x1, y1, x2, y2):
                    at = [(box["x"] + box["width"] * x, box["y"] + box["height"] * y) for x, y in ((x1, y1), (x2, y2))]
                    page.mouse.move(*at[0])
                    page.mouse.down()
                    page.mouse.move(*at[1], steps=3)
                    page.mouse.up()

                def areas():
                    return page.evaluate("[...document.querySelectorAll('.so-area')].map(e => ['left', 'top', 'width', 'height'].map(k => Math.round(parseFloat(e.style[k]))))")

                def near(expected, why=None):  # whole mouse pixels: one percent more or less is fine
                    found = areas()
                    self.assertEqual(len(found), len(expected), why)
                    for a, b in zip(found, expected):
                        self.assertTrue(all(abs(m - n) <= 1 for m, n in zip(a, b)), (why, found))

                drag(.2, .2, .5, .6)
                near([[20, 20, 30, 40]])
                drag(.3, .3, .4, .4)
                near([[30, 30, 30, 40]], "moved")
                drag(.597, .695, .797, .795)
                near([[30, 30, 50, 50]], "resized at the corner")
                drag(-.02, .9, 1.02, 1.02)
                near([[30, 30, 50, 50], [0, 90, 100, 10]], "a strip that starts beside the screen")
                page.keyboard.press("Delete")
                self.assertEqual(len(areas()), 1)
                page.click("[data-set=frame]")
                self.assertEqual(len(areas()), 4)
                command = page.inner_text("#so-cmd")
                self.assertIn("foreach($a in @((0,0,15,100),(85,0,15,100),(15,0,70,15),(15,85,70,15)))", command)
                self.assertNotIn("\n", command)
                self.assertNotIn('"', command)
                page.click("[data-set=left]")
                page.select_option("#so-which", "1")
                command = page.inner_text("#so-cmd")
                self.assertIn("foreach($a in @(,(0,0,50,100)))", command, "a single area needs the comma in front")
                self.assertIn("Min(1,$m.Count-1)", command)
                page.click("#so-full")
                self.assertEqual(page.evaluate("getComputedStyle(document.querySelector('#so-black')).backgroundColor"), "rgb(0, 0, 0)")
                page.click("#so-black")
                self.assertEqual(page.locator("#so-black").count(), 0)
                page.click("[data-set='']")
                self.assertEqual(areas(), [])
                self.assertTrue(page.is_disabled("#so-copy"))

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
