/* Site chrome for every page: colour themes, EN/DE switch, quick search (Ctrl+K), install as an app and offline use.
   Colour theme switcher: adds a button to the header and remembers the choice in this browser (localStorage, no cookies). Default: Signal Coral. */

/* Language on arrival: someone who switched language before gets that language again. A first-time visitor gets German if the
   browser prefers German, otherwise English. Only runs when arriving from outside the site, never for crawlers or audits,
   and never on pages without a twin (<html data-nolang>). Nothing is sent anywhere; the choice stays in this browser. */
(function () {
  "use strict";
  var root = document.documentElement, path = location.pathname;
  if (root.hasAttribute("data-nolang") || /bot|crawl|spider|slurp|lighthouse|headless|preview/i.test(navigator.userAgent || "") || navigator.webdriver) return;
  var onDe = /^\/de(\/|$)/.test(path), want;
  try { want = localStorage.getItem("gw-lang"); } catch (e) { return; }
  var internal = false;
  try { internal = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (e) {}
  // Remember an explicit switch (EN/DE links in the header, built here or written into the page).
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a.lang-switch[hreflang]");
    if (a) { try { localStorage.setItem("gw-lang", a.hreflang === "de" ? "de" : "en"); } catch (x) {} }
  });
  if (internal) return;
  if (want !== "de" && want !== "en") {
    var langs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""];
    want = /^de\b/i.test(langs[0] || "") ? "de" : "en";
  }
  if ((want === "de") === onDe) return;
  location.replace((onDe ? (path.replace(/^\/de/, "") || "/") : "/de" + path) + location.search + location.hash);
})();

(function () {
  "use strict";
  var THEMES = {"violet":{"name":"Violet Ops","bg":"#0e0b1a","raised":"#171229","accent":"#a78bfa","border":"#3a2f5e","light":false},"amber":{"name":"Amber Night","bg":"#0b1424","raised":"#111d33","accent":"#f2a900","border":"#2b3d60","light":false},"green":{"name":"Terminal Green","bg":"#0a0f0c","raised":"#111a15","accent":"#3ddc84","border":"#2c4537","light":false},"ice":{"name":"Ice Blue","bg":"#0a1220","raised":"#101b2e","accent":"#38bdf8","border":"#2a3f63","light":false},"coral":{"name":"Signal Coral","bg":"#121214","raised":"#1b1b1f","accent":"#ff6b4a","border":"#3a3a44","light":false},"paper":{"name":"Paper Light","bg":"#f6f5f1","raised":"#ffffff","accent":"#c2410c","border":"#d3cec1","light":true}};
  var ORDER = ["coral", "violet", "amber", "green", "ice", "paper"];
  var root = document.documentElement;
  function current() { var t = root.getAttribute("data-theme"); return THEMES[t] ? t : "coral"; }
  function favicon(t) {
    var c = THEMES[t];
    var svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'><rect width='48' height='48' rx='11' fill='" + c.raised + "'/>" +
      "<path d='M9 38V13h5v4h4.5v-4h4v4h4v-4h4v4H35v-4h4v25Z' fill='" + c.accent + "'/><path d='M17 38V28.5a7 7 0 0 1 14 0V38Z' fill='" + c.raised + "'/>" +
      "<path d='M21 22.5V38M24 21.6V38M27 22.5V38M17 31h14' fill='none' stroke='" + c.accent + "' stroke-width='1.8'/></svg>";
    return "data:image/svg+xml," + encodeURIComponent(svg);
  }
  function apply(t, save) {
    if (!THEMES[t]) t = "coral";
    root.setAttribute("data-theme", t);
    if (save) { try { localStorage.setItem("gw-theme", t); } catch (e) {} }
    var icon = document.querySelector('link[rel="icon"]'); if (icon) icon.href = favicon(t);
    var tc = document.querySelector('meta[name="theme-color"]'); if (tc) tc.content = THEMES[t].bg;
    var cs = document.querySelector('meta[name="color-scheme"]'); if (cs) cs.content = THEMES[t].light ? "light" : "dark";
    var items = document.querySelectorAll(".theme-menu button");
    for (var i = 0; i < items.length; i++) items[i].setAttribute("aria-checked", items[i].getAttribute("data-theme") === t ? "true" : "false");
  }
  var header = document.querySelector("header.site .wrap");
  if (header) {
    var box = document.createElement("div"); box.className = "theme-pick";
    var btn = document.createElement("button");
    btn.type = "button"; btn.setAttribute("aria-haspopup", "true"); btn.setAttribute("aria-expanded", "false");
    var label = /^de/i.test(root.lang || "") ? "Farbschema" : "Colour theme";
    btn.setAttribute("aria-label", label); btn.title = label;
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.7-1.7H16a5 5 0 0 0 5-5c0-4-4-7.2-9-7.2Z"/><circle cx="7.5" cy="11" r="1.2" fill="currentColor"/><circle cx="10.5" cy="7.2" r="1.2" fill="currentColor"/><circle cx="15" cy="7.5" r="1.2" fill="currentColor"/></svg>';
    var menu = document.createElement("ul"); menu.className = "theme-menu"; menu.hidden = true; menu.setAttribute("role", "menu"); menu.setAttribute("aria-label", label);
    ORDER.forEach(function (k) {
      var c = THEMES[k], li = document.createElement("li"); li.setAttribute("role", "none");
      var b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "menuitemradio"); b.setAttribute("data-theme", k);
      b.innerHTML = '<span class="sw" style="background:' + c.bg + '"><i style="background:' + c.accent + '"></i></span><span></span><span class="tick" aria-hidden="true">&#10003;</span>';
      b.children[1].textContent = c.name;
      b.addEventListener("click", function () { apply(k, true); close(); btn.focus(); });
      li.appendChild(b); menu.appendChild(li);
    });
    function open() { menu.hidden = false; btn.setAttribute("aria-expanded", "true"); var on = menu.querySelector('[aria-checked="true"]') || menu.querySelector("button"); on.focus(); }
    function close() { menu.hidden = true; btn.setAttribute("aria-expanded", "false"); }
    btn.addEventListener("click", function () { if (menu.hidden) open(); else close(); });
    menu.addEventListener("keydown", function (e) {
      var items = [].slice.call(menu.querySelectorAll("button")), i = items.indexOf(document.activeElement);
      if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length].focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
      else if (e.key === "Escape") { close(); btn.focus(); }
    });
    document.addEventListener("click", function (e) { if (!box.contains(e.target)) close(); });
    box.appendChild(btn); box.appendChild(menu); header.appendChild(box);
    // Language switch: every page has an English and a German version (/de/...). Pages can opt out with <html data-nolang>.
    if (!header.querySelector(".lang-switch") && !root.hasAttribute("data-nolang")) {
      var de = /^\/de(\/|$)/.test(location.pathname), sw = document.createElement("a");
      sw.className = "lang-switch";
      sw.href = de ? (location.pathname.replace(/^\/de/, "") || "/") : "/de" + location.pathname;
      sw.hreflang = sw.lang = de ? "en" : "de";
      sw.title = de ? "English version" : "Deutsche Version";
      sw.textContent = de ? "EN" : "DE";
      header.insertBefore(sw, box);
    }
  }
  apply(current(), false);
})();

/* Quick search: a search button in the header, Ctrl+K / Cmd+K or "/" opens it. The index below lists every tool and page. */
(function () {
  "use strict";
  var root = document.documentElement, DE = /^de/i.test(root.lang || ""), header = document.querySelector("header.site .wrap");
  if (!header || window.__gwSearch) return;
  window.__gwSearch = true;
  // [path, group, English name, English description, German name, German description, extra search words]
  var PAGES = [
    ["tools/pdf.html", "files", "PDF tools", "Merge, split, compress, reorder and rotate PDFs.", "PDF-Tools", "PDFs zusammenfügen, teilen, komprimieren, sortieren und drehen.", "combine join smaller zusammenführen verkleinern"],
    ["tools/pdf.html#convert", "files", "PDF converter", "Word, pictures and text to PDF, and PDF to Word, text or images.", "PDF-Konverter", "Word, Bilder und Text in PDF – und PDF in Word, Text oder Bilder.", "docx jpg png convert umwandeln"],
    ["tools/heic.html", "files", "HEIC to JPG converter", "Turn iPhone photos (HEIC) into JPG or PNG that open everywhere.", "HEIC-zu-JPG-Konverter", "iPhone-Fotos (HEIC) in JPG oder PNG umwandeln, die überall funktionieren.", "iphone ipad heif apple photo foto jpeg convert umwandeln"],
    ["tools/image.html", "files", "Image compressor", "Shrink, resize and convert photos, and remove hidden GPS data.", "Bildkompressor", "Fotos verkleinern, skalieren und umwandeln, versteckte GPS-Daten entfernen.", "photo picture jpg png webp resize exif bild foto"],
    ["tools/qr.html", "files", "QR code generator", "QR codes for links, Wi-Fi, contacts, email and text messages.", "QR-Code-Generator", "QR-Codes für Links, WLAN, Kontakte, E-Mails und SMS.", "wifi wlan vcard barcode"],
    ["tools/device-test.html", "files", "Webcam, mic and keyboard test", "Check your camera, microphone, speakers and keyboard before a call.", "Webcam-, Mikrofon- und Tastaturtest", "Kamera, Mikrofon, Lautsprecher und Tastatur vor einem Anruf prüfen.", "camera kamera microphone speaker lautsprecher sound ton audio video zoom teams meeting keys tasten"],
    ["tools/speed.html", "net", "Internet speed test", "Download, upload, ping and lag under load, with a plain-language verdict.", "Internet-Speedtest", "Download, Upload, Ping und Verzögerung unter Last, mit verständlicher Einschätzung.", "bandwidth mbps wifi wlan broadband geschwindigkeit latency"],
    ["tools/myip.html", "net", "What's my IP", "Your public IPv4 and IPv6 address and provider.", "Wie ist meine IP-Adresse?", "Ihre öffentliche IPv4- und IPv6-Adresse und Ihr Anbieter.", "ip address adresse ipv4 ipv6 isp provider anbieter"],
    ["tools/subnet.html", "net", "CIDR / subnet calculator", "IPv4 network, broadcast, host range and mask for any CIDR block.", "CIDR-/Subnetzrechner", "IPv4-Netz, Broadcast, Hostbereich und Maske für jeden CIDR-Block.", "ipv4 netmask subnetz maske"],
    ["tools/ipv6.html", "net", "IPv6 subnet calculator", "Prefixes, address types, reverse DNS zones and subnet splitting.", "IPv6-Subnetzrechner", "Präfixe, Adresstypen, Reverse-DNS-Zonen und Subnetz-Aufteilung.", "prefix präfix"],
    ["tools/dns.html", "net", "DNS lookup", "A, AAAA, MX, TXT and more, plus an email check for SPF and DMARC.", "DNS-Abfrage", "A, AAAA, MX, TXT und mehr – plus E-Mail-Check für SPF und DMARC.", "domain nslookup dig mx spf dmarc"],
    ["tools/domain-check.html", "sec", "Domain security check", "Grades SPF, DKIM, DMARC, CAA, DNSSEC and HTTPS, with the records that fix each gap.", "Domain-Sicherheitscheck", "Bewertet SPF, DKIM, DMARC, CAA, DNSSEC und HTTPS – mit den Einträgen, die jede Lücke schließen.", "email mail spf dkim dmarc caa dnssec https zertifikat certificate spoofing phishing audit sicherheit"],
    ["tools/password.html", "sec", "Password generator", "Strong passwords and easy-to-type passphrases, with a strength estimate.", "Passwortgenerator", "Starke Passwörter und leicht tippbare Passphrasen, mit Stärke-Einschätzung.", "passphrase passwort kennwort random zufall"],
    ["tools/hash.html", "sec", "Hash generator", "SHA-1 and SHA-2 checksums for text or files, e.g. to check a download.", "Hash-Generator", "SHA-1- und SHA-2-Prüfsummen für Text oder Dateien, z. B. um einen Download zu prüfen.", "sha256 checksum prüfsumme md5"],
    ["tools/jwt.html", "sec", "JWT decoder", "Read a token's header and payload and check when it expires.", "JWT-Decoder", "Header und Payload eines Tokens lesen und prüfen, wann es abläuft.", "token json web token"],
    ["tools/json.html", "data", "JSON formatter", "Format, validate and minify JSON, with the exact line of any error.", "JSON-Formatierer", "JSON formatieren, prüfen und verkleinern, mit genauer Fehlerzeile.", "beautify pretty print validate validator lint minify formatieren"],
    ["tools/diff.html", "data", "Text compare", "Compare two texts and see every added, removed and changed line.", "Textvergleich", "Zwei Texte vergleichen und jede hinzugefügte, entfernte und geänderte Zeile sehen.", "diff difference unterschied vergleichen compare"],
    ["tools/chmod.html", "admin", "chmod calculator", "File permissions as checkboxes, numbers or letters, with a umask helper.", "chmod-Rechner", "Dateirechte als Kästchen, Zahlen oder Buchstaben, mit umask-Hilfe.", "permissions rechte linux unix umask"],
    ["tools/cron.html", "admin", "Cron explainer", "Any crontab schedule in plain English, with its next run times.", "Cron-Erklärer", "Jeder Crontab-Zeitplan in Klartext erklärt, mit den nächsten Ausführungszeiten.", "crontab schedule zeitplan"],
    ["tools/timestamp.html", "admin", "Timestamp converter", "Unix time, ISO dates and Active Directory values in any time zone.", "Zeitstempel-Umrechner", "Unix-Zeit, ISO-Daten und Active-Directory-Werte in jeder Zeitzone.", "epoch unix date datum time zeit timezone zeitzone"],
    ["tools/winerror.html", "admin", "Windows error code lookup", "Error codes and blue screen stop codes in plain language, with first steps to fix them.", "Windows-Fehlercodes nachschlagen", "Fehlercodes und Bluescreen-Stoppcodes verständlich erklärt, mit ersten Schritten zur Behebung.", "hresult ntstatus bsod bluescreen stop code stoppcode 0x80070005 helpdesk fehler error windows update"],
    ["tools/shutdown.html", "admin", "Shutdown timer", "Shut down, restart or sleep Windows, macOS or Linux after a countdown.", "Shutdown-Timer", "Windows, macOS oder Linux per Countdown herunterfahren, neu starten oder schlafen legen.", "herunterfahren restart neustart sleep timer"],
    ["guides/hardening-a-static-site.html", "guide", "Hardening a static site on GitHub Pages", "Content Security Policy, SRI, SPF, DKIM, DMARC, CAA and security.txt.", "Eine statische Website auf GitHub Pages absichern", "Content Security Policy, SRI, SPF, DKIM, DMARC, CAA und security.txt.", "security sicherheit csp headers dmarc spf dkim caa hsts"],
    ["guides/custom-domain-github-pages.html", "guide", "Custom domain on GitHub Pages", "DNS records, HTTPS and the mistakes to avoid.", "Eigene Domain auf GitHub Pages", "DNS-Einträge, HTTPS und typische Fehler.", "dns domain https"],
    ["guides/automating-daily-news.html", "guide", "Automating a daily news page", "A scheduled GitHub Actions job that updates the site.", "Eine tägliche News-Seite automatisieren", "Ein geplanter GitHub-Actions-Job, der die Seite aktualisiert.", "github actions news automation automatisierung"],
    ["downloads/network-diagnostics.ps1", "download", "Network diagnostics script", "PowerShell script that checks your network step by step.", "Netzwerk-Diagnoseskript", "PowerShell-Skript, das das Netzwerk Schritt für Schritt prüft.", "powershell windows script skript"],
    ["downloads/subnetting-cheat-sheet.html", "download", "Subnetting cheat sheet", "Printable table of masks, hosts and CIDR blocks.", "Subnetting-Spickzettel", "Druckbare Tabelle mit Masken, Hosts und CIDR-Blöcken.", "cidr print drucken"],
    ["downloads/linux-command-reference.html", "download", "Linux command reference", "The commands you need every day, on one page.", "Linux-Befehlsreferenz", "Die Befehle, die man täglich braucht, auf einer Seite.", "bash shell terminal commands befehle"],
    ["projects/domain-check.html", "project", "Building a domain security check", "Grading a domain's email and web security in the browser.", "Einen Domain-Sicherheitscheck bauen", "Die E-Mail- und Web-Sicherheit einer Domain im Browser bewerten.", "case study fallstudie dns spf dkim dmarc dnssec"],
    ["projects/website.html", "project", "Building gatewardops.com", "How this site is built and hosted.", "gatewardops.com aufbauen", "Wie diese Seite gebaut und gehostet wird.", "website portfolio"],
    ["projects/pdf-compressor.html", "project", "Fixing a PDF compressor that made files bigger", "Debugging story behind the PDF tools.", "Ein PDF-Kompressor, der Dateien größer machte", "Die Fehlersuche hinter den PDF-Tools.", "pdf debugging"]
  ];
  var GROUPS = DE
    ? { files: "Alltag", net: "Netzwerk", sec: "Sicherheit", data: "Text und Daten", admin: "Administration", guide: "Anleitung", download: "Download", project: "Projekt" }
    : { files: "Everyday", net: "Networking", sec: "Security", data: "Text and data", admin: "Sysadmin", guide: "Guide", download: "Download", project: "Project" };
  var T = DE
    ? { open: "Suchen", hint: "Suche (Strg+K)", ph: "Tool oder Seite suchen …", none: "Nichts gefunden. Andere Begriffe versuchen?", close: "Schließen", nav: "zum Auswählen", go: "zum Öffnen" }
    : { open: "Search", hint: "Search (Ctrl+K)", ph: "Search tools and pages…", none: "Nothing found. Try another word?", close: "Close", nav: "to move", go: "to open" };
  var MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  if (MAC) T.hint = T.hint.replace(DE ? "Strg+K" : "Ctrl+K", "⌘K");
  function norm(s) { return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ß/g, "ss"); }
  function href(p) {
    var de = DE && !/\.ps1$/.test(p);
    return (de ? "/de/" : "/") + p;
  }
  var items = PAGES.map(function (p, i) {
    var name = DE ? p[4] : p[2], desc = DE ? p[5] : p[3];
    return { i: i, href: href(p[0]), group: GROUPS[p[1]], name: name, desc: desc,
      n: norm(name), other: norm(DE ? p[2] : p[4]), hay: norm([desc, p[6], DE ? p[3] : p[5], GROUPS[p[1]]].join(" ")) };
  });
  function score(it, words) {
    var total = 0;
    for (var k = 0; k < words.length; k++) {
      var w = words[k], s = 0;
      if (new RegExp("(^|[^a-z0-9])" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(it.n)) s = 6;
      else if (it.n.indexOf(w) >= 0) s = 4;
      else if (it.other.indexOf(w) >= 0) s = 3;
      else if (it.hay.indexOf(w) >= 0) s = 1;
      if (!s) return 0;
      total += s;
    }
    return total;
  }

  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.4-4.4"/></svg>';
  var btn = document.createElement("button");
  btn.type = "button"; btn.className = "search-open"; btn.setAttribute("aria-label", T.hint); btn.title = T.hint; btn.innerHTML = ICON;
  header.insertBefore(btn, header.querySelector(".lang-switch") || header.querySelector(".theme-pick"));

  var dlg = document.createElement("dialog");
  dlg.className = "gw-search"; dlg.setAttribute("aria-label", T.open);
  dlg.innerHTML = '<div class="gs-box"><div class="gs-field">' + ICON +
    '<input type="search" role="combobox" aria-expanded="true" aria-controls="gs-list" aria-autocomplete="list" autocomplete="off" spellcheck="false">' +
    '<button type="button" class="gs-close"></button></div><ul id="gs-list" role="listbox"></ul>' +
    '<p class="gs-foot"><span><kbd>↑</kbd><kbd>↓</kbd> ' + T.nav + '</span><span><kbd>Enter</kbd> ' + T.go + '</span><span><kbd>Esc</kbd> ' + T.close + '</span></p></div>';
  document.body.appendChild(dlg);
  var input = dlg.querySelector("input"), list = dlg.querySelector("ul"), closeBtn = dlg.querySelector(".gs-close");
  input.placeholder = T.ph; input.setAttribute("aria-label", T.ph);
  closeBtn.textContent = T.close;
  var shown = [], active = 0;

  function render() {
    var q = norm(input.value.trim()), words = q.split(/\s+/).filter(Boolean);
    shown = words.length
      ? items.map(function (it) { return { it: it, s: score(it, words) }; }).filter(function (r) { return r.s; })
          .sort(function (a, b) { return b.s - a.s || a.it.i - b.it.i; }).map(function (r) { return r.it; })
      : items;
    list.innerHTML = "";
    if (!shown.length) { var li0 = document.createElement("li"); li0.className = "gs-none"; li0.textContent = T.none; list.appendChild(li0); }
    shown.forEach(function (it, k) {
      var li = document.createElement("li"), a = document.createElement("a");
      li.setAttribute("role", "none");
      a.href = it.href; a.id = "gs-" + k; a.setAttribute("role", "option"); a.tabIndex = -1;
      a.innerHTML = '<span class="gs-t"><b></b><small></small></span><span class="gs-g"></span>';
      a.querySelector("b").textContent = it.name; a.querySelector("small").textContent = it.desc; a.querySelector(".gs-g").textContent = it.group;
      a.addEventListener("mousemove", function () { if (active !== k) setActive(k, false); });
      a.addEventListener("click", function () { dlg.close(); });
      li.appendChild(a); list.appendChild(li);
    });
    setActive(0, false);
  }
  function setActive(k, scroll) {
    var links = list.querySelectorAll("a");
    if (!links.length) { input.removeAttribute("aria-activedescendant"); return; }
    active = (k + links.length) % links.length;
    for (var j = 0; j < links.length; j++) links[j].setAttribute("aria-selected", j === active ? "true" : "false");
    input.setAttribute("aria-activedescendant", links[active].id);
    if (scroll) links[active].scrollIntoView({ block: "nearest" });
  }
  function open(q) {
    if (dlg.open) { input.select(); return; }
    input.value = q || ""; render();
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
    input.focus();
  }
  window.gwOpenSearch = open;
  input.addEventListener("input", render);
  input.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive(active + 1, true); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive(active - 1, true); }
    else if (e.key === "Escape") { e.preventDefault(); dlg.close(); } // one press closes, even with text typed
    else if (e.key === "Enter") {
      var a = list.querySelectorAll("a")[active];
      if (a) { e.preventDefault(); dlg.close(); if (e.ctrlKey || e.metaKey) window.open(a.href, "_blank"); else location.href = a.href; }
    }
  });
  closeBtn.addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); }); // click on the backdrop
  dlg.addEventListener("close", function () { btn.focus({ preventScroll: true }); });
  btn.addEventListener("click", function () { open(""); });
  document.addEventListener("keydown", function (e) {
    var t = e.target, typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.key === "k" || e.key === "K")) { e.preventDefault(); if (dlg.open) dlg.close(); else open(""); }
    else if (e.key === "/" && !typing && !dlg.open && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); open(""); }
  });
  // Elements with data-search-open (e.g. the search field on the home page) open the dialog too.
  [].forEach.call(document.querySelectorAll("[data-search-open]"), function (el) {
    el.addEventListener("click", function () { open(""); });
    var k = el.querySelector(".k"); if (k) k.textContent = MAC ? "⌘K" : (DE ? "Strg K" : "Ctrl K");
  });
})();

/* Install as an app and offline use: web app manifest, service worker (/sw.js) and an "Install app" button in the footer. */
(function () {
  "use strict";
  var root = document.documentElement, DE = /^de/i.test(root.lang || ""), head = document.head;
  function add(tag, attrs) { var el = document.createElement(tag); for (var k in attrs) el.setAttribute(k, attrs[k]); head.appendChild(el); }
  if (!document.querySelector('link[rel="manifest"]')) add("link", { rel: "manifest", href: DE ? "/de/manifest.webmanifest" : "/manifest.webmanifest" });
  if (!document.querySelector('link[rel="apple-touch-icon"]')) add("link", { rel: "apple-touch-icon", href: "/assets/apple-touch-icon.png" });
  add("meta", { name: "apple-mobile-web-app-title", content: "GatewardOps" });
  add("meta", { name: "mobile-web-app-capable", content: "yes" });
  if (!("serviceWorker" in navigator) || !window.isSecureContext) return;
  var T = DE
    ? { install: "Als App installieren", ios: "In Safari auf „Teilen“ tippen und dann „Zum Home-Bildschirm“ wählen.", offline: "Sie sind offline. Gespeicherte Tools funktionieren weiter.", back: "Wieder online." }
    : { install: "Install as an app", ios: "In Safari, tap Share and then Add to Home Screen.", offline: "You're offline. Saved tools keep working.", back: "Back online." };
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("/sw.js").then(function (reg) {
      // After the first visit, save every tool page in this language for offline use (skipped on data-saver connections).
      var c = navigator.connection;
      if (c && c.saveData) return;
      navigator.serviceWorker.ready.then(function (r) { if (r.active) r.active.postMessage({ warm: DE ? "de" : "en" }); });
    }).catch(function () {});
  });
  var foot = document.querySelector("footer .wrap");
  function installButton(onclick) {
    if (!foot || foot.querySelector(".install-app")) return null;
    var b = document.createElement("button");
    b.type = "button"; b.className = "install-app";
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 19.5h14"/></svg><span></span>';
    b.lastChild.textContent = T.install;
    b.addEventListener("click", onclick);
    foot.appendChild(b);
    return b;
  }
  var standalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  var deferred = null;
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault(); deferred = e;
    installButton(function () {
      if (!deferred) return;
      deferred.prompt();
      deferred.userChoice.then(function (r) { if (r.outcome === "accepted") { var b = foot.querySelector(".install-app"); if (b) b.remove(); } deferred = null; });
    });
  });
  window.addEventListener("appinstalled", function () { var b = foot && foot.querySelector(".install-app"); if (b) b.remove(); });
  // iPhone and iPad have no install prompt: show how to add the site to the Home Screen.
  var iOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (iOS && !standalone) {
    installButton(function () {
      var p = foot.querySelector(".install-hint");
      if (p) { p.remove(); return; }
      p = document.createElement("p"); p.className = "install-hint"; p.textContent = T.ios; foot.appendChild(p);
    });
  }
  // A small notice when the connection drops or comes back.
  var toast;
  function say(msg) {
    if (!toast) { toast = document.createElement("div"); toast.className = "net-toast"; toast.setAttribute("role", "status"); document.body.appendChild(toast); }
    toast.textContent = msg; toast.classList.add("show");
    clearTimeout(say.t); say.t = setTimeout(function () { toast.classList.remove("show"); }, 4000);
  }
  window.addEventListener("offline", function () { say(T.offline); });
  window.addEventListener("online", function () { say(T.back); });
  if (navigator.onLine === false) say(T.offline);
})();
