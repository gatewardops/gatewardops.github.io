/* Shared by every page: language on arrival, day and night, files handed over from the home page, search (Ctrl+K),
   install as an app and offline use. Choices are remembered in this browser only (localStorage, no cookies). */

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
  // Remember an explicit switch (the EN/DE link in the header).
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

/* Day and night: follows the device until the visitor presses the button, then remembers that choice.
   The page itself sets data-theme before anything is drawn, so nothing flashes; this only handles changes. */
(function () {
  "use strict";
  var root = document.documentElement, DE = /^de/i.test(root.lang || ""), btn = document.querySelector(".theme-switch"), device = window.matchMedia("(prefers-color-scheme: dark)");
  function saved() { try { var t = localStorage.getItem("gw-theme"); return t === "day" || t === "night" ? t : null; } catch (e) { return null; } }
  function show(t) {
    root.setAttribute("data-theme", t);
    var tc = document.querySelector('meta[name="theme-color"]'); if (tc) tc.content = t === "night" ? "#1b2125" : "#e6eaec";
    if (btn) { var l = t === "night" ? (DE ? "Helles Design" : "Switch to day") : (DE ? "Dunkles Design" : "Switch to night"); btn.setAttribute("aria-label", l); btn.title = l; }
  }
  function fromDevice() { return device.matches ? "night" : "day"; }
  show(root.getAttribute("data-theme") === "night" ? "night" : "day");
  if (btn) btn.addEventListener("click", function () {
    var t = root.getAttribute("data-theme") === "night" ? "day" : "night";
    show(t);
    try { localStorage.setItem("gw-theme", t); } catch (e) {}
  });
  if (device.addEventListener) device.addEventListener("change", function () { if (!saved()) show(fromDevice()); });
  window.addEventListener("storage", function (e) { if (e.key === "gw-theme") show(saved() || fromDevice()); }); // other open tabs follow
})();

/* Wide tables and code blocks that scroll sideways can be reached and scrolled with the keyboard. */
window.addEventListener("load", function () {
  [].forEach.call(document.querySelectorAll("article pre, .flow, .table-wrap"), function (el) { if (el.scrollWidth > el.clientWidth + 1 && !el.hasAttribute("tabindex")) el.tabIndex = 0; });
});

/* A file dropped next to a drop zone must not open in the browser and replace the page. */
(function () {
  "use strict";
  function guard(e) {
    if (e.defaultPrevented || !e.dataTransfer || [].indexOf.call(e.dataTransfer.types || [], "Files") < 0) return;
    if (e.target && e.target.matches && e.target.matches('input[type="file"]')) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "none";
  }
  window.addEventListener("dragover", guard);
  window.addEventListener("drop", guard);
})();

/* Handing something over from the home page to a tool. The home page puts the files into this browser's own storage (IndexedDB)
   and opens the tool; the tool takes them out and deletes them right away. Nothing leaves the device.
   gwHand.send({ path, sel, before, text, files }): sel is the field that gets the text or files, before is an option to choose first. */
(function () {
  "use strict";
  var KEY = "gw-hand", DB = "gw-hand";
  function open() {
    return new Promise(function (ok, no) {
      var q = indexedDB.open(DB, 1);
      q.onupgradeneeded = function () { q.result.createObjectStore("files"); };
      q.onsuccess = function () { ok(q.result); }; q.onerror = q.onblocked = function () { no(q.error); };
    });
  }
  function put(files) {
    return open().then(function (db) { return new Promise(function (ok, no) {
      var tx = db.transaction("files", "readwrite"); tx.objectStore("files").put(files, "f");
      tx.oncomplete = function () { db.close(); ok(); }; tx.onerror = tx.onabort = function () { db.close(); no(tx.error); };
    }); });
  }
  function drop() { try { indexedDB.deleteDatabase(DB); } catch (e) {} }
  function take() {
    return open().then(function (db) { return new Promise(function (ok, no) {
      var files, tx = db.transaction("files", "readwrite"), st = tx.objectStore("files"), g = st.get("f");
      g.onsuccess = function () { files = g.result; st.clear(); };
      tx.oncomplete = function () { db.close(); drop(); ok(files || []); }; tx.onerror = tx.onabort = function () { db.close(); no(tx.error); };
    }); });
  }
  window.gwHand = {
    clear: drop,
    send: function (h) {
      var url = h.path + (h.hash ? "#" + h.hash : "");
      function go() {
        try { sessionStorage.setItem(KEY, JSON.stringify({ path: h.path, sel: h.sel, before: h.before || "", text: h.text || "", files: !!h.files })); } catch (e) {}
        location.href = url;
      }
      if (h.files) put(h.files).then(go, function () { location.href = url; }); else go();
    }
  };
  var h;
  try { h = JSON.parse(sessionStorage.getItem(KEY) || "null"); sessionStorage.removeItem(KEY); } catch (e) { return; }
  if (!h || h.path !== location.pathname) { if (h && h.files) drop(); return; }
  function fill(files) {
    var el = document.querySelector(h.sel), first = h.before && document.querySelector(h.before);
    if (first) first.click();
    if (!el) return;
    if (files) {
      if (!files.length) return;
      var dt = new DataTransfer();
      (el.multiple ? files : files.slice(0, 1)).forEach(function (f) { dt.items.add(f); });
      el.files = dt.files;
      el.dispatchEvent(new Event("change", { bubbles: true }));
    } else {
      el.value = h.text;
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }
  function start() { if (h.files) take().then(fill, function () {}); else fill(null); }
  if (document.readyState === "complete") start(); else window.addEventListener("load", start);
})();

/* Search: the button in the header, Ctrl+K / Cmd+K or "/" opens it. The index below lists every tool and page.
   On the home page the same keys go to the big field, which uses the same index (gwFind). */
(function () {
  "use strict";
  var root = document.documentElement, DE = /^de/i.test(root.lang || ""), header = document.querySelector("header.site .wrap");
  if (!header || window.__gwSearch) return;
  window.__gwSearch = true;
  // [path, group, English name, English description, German name, German description, extra search words]
  var PAGES = [
    ["tools/pdf.html", "files", "PDF tools", "Merge, split, compress, reorder and rotate PDFs.", "PDF-Tools", "PDFs zusammenfügen, teilen, komprimieren, sortieren und drehen.", "combine join smaller zusammenführen verkleinern"],
    ["tools/pdf.html#convert", "files", "PDF converter", "Word, pictures and text to PDF, and PDF to Word, text or images.", "PDF-Konverter", "Word, Bilder und Text in PDF – und PDF in Word, Text oder Bilder.", "docx jpg png convert umwandeln"],
    ["tools/sign.html", "files", "Sign a PDF", "Draw your signature, place it on the page and save.", "PDF unterschreiben", "Unterschrift zeichnen, auf der Seite platzieren und speichern.", "signature unterschrift signieren sign pdf"],
    ["tools/redact.html", "files", "Black out private data", "Cover names and numbers in PDFs, photos and screenshots for good.", "Private Daten schwärzen", "Namen und Nummern in PDFs, Fotos und Screenshots endgültig unkenntlich machen.", "redact redaction hide censor blur anonymize verpixeln unkenntlich zensieren anonymisieren screenshot pdf privacy"],
    ["tools/heic.html", "files", "HEIC to JPG converter", "Turn iPhone photos (HEIC) into JPG or PNG that open everywhere.", "HEIC-zu-JPG-Konverter", "iPhone-Fotos (HEIC) in JPG oder PNG umwandeln, die überall funktionieren.", "iphone ipad heif apple photo foto jpeg convert umwandeln"],
    ["tools/image.html", "files", "Image compressor", "Shrink, resize and convert photos, and remove hidden GPS data.", "Bildkompressor", "Fotos verkleinern, skalieren und umwandeln, versteckte GPS-Daten entfernen.", "photo picture jpg png webp resize exif bild foto"],
    ["tools/qr.html", "files", "QR code generator and reader", "Make QR codes, or read one from a picture or the camera.", "QR-Codes erstellen und lesen", "QR-Codes erstellen oder aus einem Bild oder mit der Kamera lesen.", "wifi wlan vcard barcode scanner scannen scan decode girocode generator"],
    ["tools/device-test.html", "files", "Webcam, mic and keyboard test", "Check your camera, microphone, speakers and keyboard before a call.", "Webcam-, Mikrofon- und Tastaturtest", "Kamera, Mikrofon, Lautsprecher und Tastatur vor einem Anruf prüfen.", "camera kamera microphone speaker lautsprecher sound ton audio video zoom teams meeting keys tasten"],
    ["tools/report.html", "files", "Problem report", "Describe a problem so that IT support can help at once.", "Problem melden", "Ein Problem so beschreiben, dass der IT-Support gleich helfen kann.", "ticket helpdesk support help hilfe fault fehler meldung describe computer"],
    ["tools/speed.html", "net", "Internet speed test", "Download, upload, ping and lag under load, with a plain-language verdict.", "Internet-Speedtest", "Download, Upload, Ping und Verzögerung unter Last, mit verständlicher Einschätzung.", "bandwidth mbps wifi wlan broadband geschwindigkeit latency"],
    ["tools/myip.html", "net", "What's my IP", "Your public IPv4 and IPv6 address and provider.", "Wie ist meine IP-Adresse?", "Ihre öffentliche IPv4- und IPv6-Adresse und Ihr Anbieter.", "ip address adresse ipv4 ipv6 isp provider anbieter"],
    ["tools/subnet.html", "net", "CIDR / subnet calculator", "IPv4 network, broadcast, host range and mask for any CIDR block.", "CIDR-/Subnetzrechner", "IPv4-Netz, Broadcast, Hostbereich und Maske für jeden CIDR-Block.", "ipv4 netmask subnetz maske"],
    ["tools/ipv6.html", "net", "IPv6 subnet calculator", "Prefixes, address types, reverse DNS zones and subnet splitting.", "IPv6-Subnetzrechner", "Präfixe, Adresstypen, Reverse-DNS-Zonen und Subnetz-Aufteilung.", "prefix präfix"],
    ["tools/link.html", "net", "Link check", "See where a link really leads and whether it imitates a known name.", "Link prüfen", "Sehen, wohin ein Link wirklich führt und ob er einen bekannten Namen nachahmt.", "url phishing fake scam betrug tracking utm redirect weiterleitung shortener kurzlink safelinks punycode homograph"],
    ["tools/dmarc.html", "net", "DMARC report reader", "DMARC reports (XML, ZIP, GZ) as a clear table: who sends in your name.", "DMARC-Berichte lesen", "DMARC-Berichte (XML, ZIP, GZ) als klare Tabelle: Wer sendet in Ihrem Namen?", "rua aggregate report xml spf dkim email analyzer auswerten bericht spoofing"],
    ["tools/dns.html", "net", "DNS lookup", "A, AAAA, MX, TXT and more, plus an email check for SPF and DMARC.", "DNS-Abfrage", "A, AAAA, MX, TXT und mehr – plus E-Mail-Check für SPF und DMARC.", "domain nslookup dig mx spf dmarc"],
    ["tools/status.html", "net", "Is it down?", "Official status of Microsoft 365, Google, Zoom, GitHub and more.", "Störungen", "Offizieller Status von Microsoft 365, Google, Zoom, GitHub und mehr.", "status outage downtime störung ausfall störungsmelder teams outlook gmail slack dropbox aws azure cloudflare chatgpt"],
    ["tools/domain-check.html", "sec", "Domain security check", "Grades SPF, DKIM, DMARC, CAA, DNSSEC and HTTPS, with the records that fix each gap.", "Domain-Sicherheitscheck", "Bewertet SPF, DKIM, DMARC, CAA, DNSSEC und HTTPS – mit den Einträgen, die jede Lücke schließen.", "email mail spf dkim dmarc caa dnssec https zertifikat certificate spoofing phishing audit sicherheit"],
    ["tools/password.html", "sec", "Password generator and leak check", "Create strong passwords, or see whether one has been leaked.", "Passwörter erzeugen und prüfen", "Starke Passwörter erzeugen oder sehen, ob eines in einem Datenleck ist.", "generator passwortgenerator leak leck datenleck pwned breach passphrase passwort kennwort random zufall"],
    ["tools/hash.html", "sec", "Hash generator", "SHA-1 and SHA-2 checksums for text or files, e.g. to check a download.", "Hash-Generator", "SHA-1- und SHA-2-Prüfsummen für Text oder Dateien, z. B. um einen Download zu prüfen.", "sha256 checksum prüfsumme md5"],
    ["tools/encrypt.html", "sec", "File encryption", "Lock any file with a password and open it again.", "Datei verschlüsseln", "Jede Datei mit einem Passwort sichern und wieder öffnen.", "encrypt decrypt entschlüsseln aes password passwort protect schützen lock sperren gwlock"],
    ["tools/jwt.html", "sec", "JWT decoder", "Read a token's header and payload and check when it expires.", "JWT-Decoder", "Header und Payload eines Tokens lesen und prüfen, wann es abläuft.", "token json web token"],
    ["tools/mail-header.html", "sec", "Email header check", "Who really sent an email: SPF, DKIM, DMARC, route and delays.", "E-Mail-Header prüfen", "Wer eine E-Mail wirklich gesendet hat: SPF, DKIM, DMARC, Weg und Verzögerungen.", "mail eml phishing spam spf dkim dmarc received kopfzeilen spoofing"],
    ["tools/certificate.html", "sec", "Certificate reader", "Who a certificate is for, who issued it and when it expires.", "Zertifikat lesen", "Für wen ein Zertifikat gilt, wer es ausgestellt hat und wann es abläuft.", "ssl tls x509 pem crt cer der csr p7b https zertifikate"],
    ["tools/json.html", "data", "JSON formatter", "Format, validate and minify JSON, with the exact line of any error.", "JSON-Formatierer", "JSON formatieren, prüfen und verkleinern, mit genauer Fehlerzeile.", "beautify pretty print validate validator lint minify formatieren"],
    ["tools/diff.html", "data", "Text compare", "Compare two texts and see every added, removed and changed line.", "Textvergleich", "Zwei Texte vergleichen und jede hinzugefügte, entfernte und geänderte Zeile sehen.", "diff difference unterschied vergleichen compare"],
    ["tools/logs.html", "data", "Log file viewer", "Errors first, repeated ones grouped, with a filter by time.", "Log-Dateien ansehen", "Fehler zuerst, Wiederholungen gruppiert, mit Filter nach Zeit.", "log logs protokoll syslog cbs iis apache nginx error fehler stacktrace"],
    ["tools/encode.html", "data", "Base64 and URL encoder", "Text to Base64, URL, HTML or hex code and back.", "Base64- und URL-Kodierer", "Text in Base64-, URL-, HTML- oder Hex-Code umwandeln und zurück.", "decode encode decoder dekodieren kodieren percent prozent hex html entities utf-8"],
    ["tools/replies.html", "data", "Reply templates for IT support", "Ready-made emails to clients in English and German.", "Antwortvorlagen für den IT-Support", "Fertige E-Mails an Kunden auf Deutsch und Englisch.", "email template ticket helpdesk canned response vorlage textbaustein kunde client wartung maintenance outage"],
    ["tools/chmod.html", "admin", "chmod calculator", "File permissions as checkboxes, numbers or letters, with a umask helper.", "chmod-Rechner", "Dateirechte als Kästchen, Zahlen oder Buchstaben, mit umask-Hilfe.", "permissions rechte linux unix umask"],
    ["tools/cron.html", "admin", "Cron explainer", "Any crontab schedule in plain English, with its next run times.", "Cron-Erklärer", "Jeder Crontab-Zeitplan in Klartext erklärt, mit den nächsten Ausführungszeiten.", "crontab schedule zeitplan"],
    ["tools/timestamp.html", "admin", "Timestamp converter", "Unix time, ISO dates and Active Directory values in any time zone.", "Zeitstempel-Umrechner", "Unix-Zeit, ISO-Daten und Active-Directory-Werte in jeder Zeitzone.", "epoch unix date datum time zeit timezone zeitzone"],
    ["tools/winerror.html", "admin", "Windows error and event lookup", "Error codes, blue screens and event IDs in plain language, with first steps.", "Windows-Fehler und Ereignisse nachschlagen", "Fehlercodes, Bluescreens und Ereignis-IDs verständlich erklärt, mit ersten Schritten.", "event id viewer ereignisanzeige ereignis-id code fehlercodes hresult ntstatus bsod bluescreen stop code stoppcode 0x80070005 helpdesk fehler error windows update"],
    ["tools/winget.html", "admin", "Install builder for Windows", "Tick programs and get one winget command that installs them all.", "Programme für Windows installieren", "Programme ankreuzen und alle mit einem winget-Befehl installieren.", "winget install software setup new pc neuer computer einrichten ninite package manager apps"],
    ["tools/robocopy.html", "admin", "Robocopy builder", "Copy, mirror or move folders on Windows, with a safe trial run.", "Robocopy-Baukasten", "Ordner in Windows kopieren, spiegeln oder verschieben, mit sicherem Probelauf.", "backup sicherung copy kopieren mirror spiegeln move folder ordner sync command befehl"],
    ["tools/admin.html", "admin", "Admin commands", "PowerShell for accounts, groups and mailboxes: unlock, reset, disable.", "Admin-Befehle", "PowerShell für Konten, Gruppen und Postfächer: entsperren, zurücksetzen, deaktivieren.", "active directory ad microsoft 365 exchange entra unlock account konto entsperren reset password passwort zurücksetzen group gruppe mailbox postfach shared freigegeben user benutzer powershell"],
    ["tools/shutdown.html", "admin", "Shutdown timer", "Shut down, restart or sleep Windows, macOS or Linux after a countdown.", "Shutdown-Timer", "Windows, macOS oder Linux per Countdown herunterfahren, neu starten oder schlafen legen.", "herunterfahren restart neustart sleep timer"],
    ["guides/no-internet.html", "guide", "No internet? Find the cause", "Is it your device, the router or the provider? Four short tests tell you.", "Kein Internet? Die Ursache finden", "Liegt es am Gerät, am Router oder am Anbieter? Vier kurze Tests zeigen es.", "offline wifi wlan router connection verbindung dns ping ipconfig broken kaputt störung outage modem"],
    ["guides/printer.html", "guide", "The printer doesn't print", "Offline, stuck print jobs, blank pages: find the fault step by step.", "Der Drucker druckt nicht", "Offline, hängende Aufträge, leere Seiten: den Fehler Schritt für Schritt finden.", "printer drucker offline spooler queue warteschlange toner paper papier print drucken scanner"],
    ["guides/hacked-account.html", "guide", "My account was hacked", "Lock the other person out, in the right order.", "Mein Konto wurde gehackt", "Die andere Person aussperren, in der richtigen Reihenfolge.", "hacked gehackt stolen gestohlen password passwort recovery wiederherstellen gmail outlook facebook instagram email"],
    ["guides/fake-support.html", "guide", "\"Microsoft\" is calling", "Recognise fake support, and what to do if they were on your PC.", "„Microsoft“ ruft an", "Falschen Support erkennen und was zu tun ist, wenn jemand auf dem PC war.", "scam betrug call anruf virus warning warnung popup teamviewer anydesk remote support hotline"],
    ["guides/new-phone.html", "guide", "New phone: move your login codes first", "Authenticator, SIM, banking app and chats in the right order.", "Neues Handy: zuerst die Anmeldecodes umziehen", "Authenticator, SIM, Banking-App und Chats in der richtigen Reihenfolge.", "authenticator 2fa mfa phone handy smartphone iphone android wechsel umzug esim whatsapp transfer codes"],
    ["guides/phishing-email.html", "guide", "Is this email phishing?", "Warning signs, reading addresses and links, and what to do after a click.", "Ist diese E-Mail Phishing?", "Warnzeichen, Adressen und Links richtig lesen und was nach einem Klick zu tun ist.", "scam fake fraud betrug gefälscht spam link clicked geklickt hacked gehackt"],
    ["guides/emails-in-spam.html", "guide", "Your emails land in spam", "Set up SPF, DKIM and DMARC for your own domain, step by step.", "Ihre E-Mails landen im Spam", "SPF, DKIM und DMARC für die eigene Domain einrichten, Schritt für Schritt.", "mail junk deliverability zustellung newsletter spf dkim dmarc dns"],
    ["guides/slow-windows.html", "guide", "Windows is slow or the disk is full", "What to check in which order, and what you can safely delete.", "Windows ist langsam oder die Festplatte voll", "Was man in welcher Reihenfolge prüft und was gelöscht werden darf.", "pc computer speed schneller storage speicher speicherplatz space cleanup aufräumen task manager autostart startup"],
    ["guides/hardening-a-static-site.html", "guide", "Hardening a static site on GitHub Pages", "Content Security Policy, SRI, SPF, DKIM, DMARC, CAA and security.txt.", "Eine statische Website auf GitHub Pages absichern", "Content Security Policy, SRI, SPF, DKIM, DMARC, CAA und security.txt.", "security sicherheit csp headers dmarc spf dkim caa hsts"],
    ["guides/custom-domain-github-pages.html", "guide", "Custom domain on GitHub Pages", "DNS records, HTTPS and the mistakes to avoid.", "Eigene Domain auf GitHub Pages", "DNS-Einträge, HTTPS und typische Fehler.", "dns domain https"],
    ["guides/automating-daily-news.html", "guide", "Automating a daily news page", "A scheduled GitHub Actions job that updates the site.", "Eine tägliche News-Seite automatisieren", "Ein geplanter GitHub-Actions-Job, der die Seite aktualisiert.", "github actions news automation automatisierung"],
    ["downloads/ports-and-protocols.html", "download", "Ports and protocols", "The important TCP and UDP ports on one page.", "Ports und Protokolle", "Die wichtigen TCP- und UDP-Ports auf einer Seite.", "port number portnummer tcp udp firewall 443 22 25 53 80 445 587 993 3389 smtp imap rdp ssh sheet spickzettel"],
    ["downloads/windows-shortcuts.html", "download", "Windows shortcuts and commands", "Keys, built-in tools and cmd commands on one page.", "Windows-Tastenkürzel und Befehle", "Tasten, Bordwerkzeuge und cmd-Befehle auf einer Seite.", "keyboard tastatur shortcut hotkey cmd msc run ausführen eingabeaufforderung sheet spickzettel"],
    ["downloads/git-command-reference.html", "download", "Git command reference", "The Git commands you need every day, on one page.", "Git-Befehlsreferenz", "Die Git-Befehle, die man täglich braucht, auf einer Seite.", "commit branch merge rebase stash undo github version commands befehle sheet spickzettel"],
    ["downloads/new-employee-checklist.html", "download", "New employee checklist", "Accounts, devices and first day on one page.", "Checkliste Eintritt", "Konten, Geräte und erster Tag auf einer Seite.", "onboarding mitarbeiter neu checklist checkliste employee starter hire sheet"],
    ["downloads/employee-leaving-checklist.html", "download", "Employee leaving checklist", "Close access and keep the data, on one page.", "Checkliste Austritt", "Zugänge schließen und Daten behalten, auf einer Seite.", "offboarding mitarbeiter ausscheiden kündigung checklist checkliste leaver employee sheet"],
    ["downloads/new-pc-checklist.html", "download", "New PC checklist", "Set up, move and test a Windows PC, on one page.", "Checkliste neuer PC", "Einen Windows-PC einrichten, umziehen und testen, auf einer Seite.", "setup computer laptop einrichten migration umzug checklist checkliste sheet"],
    ["downloads/pc-report.ps1", "download", "PC report script", "PowerShell script that writes hardware, disk health, updates and errors into one file.", "PC-Bericht-Skript", "PowerShell-Skript, das Hardware, Datenträger, Updates und Fehler in eine Datei schreibt.", "windows system hardware report bericht diagnose disk health festplatte crash absturz errors fehler event log inventory"],
    ["downloads/network-diagnostics.ps1", "download", "Network diagnostics script", "PowerShell script that checks your network step by step.", "Netzwerk-Diagnoseskript", "PowerShell-Skript, das das Netzwerk Schritt für Schritt prüft.", "powershell windows script skript"],
    ["downloads/subnetting-cheat-sheet.html", "download", "Subnetting cheat sheet", "Printable table of masks, hosts and CIDR blocks.", "Subnetting-Spickzettel", "Druckbare Tabelle mit Masken, Hosts und CIDR-Blöcken.", "cidr print drucken"],
    ["downloads/linux-command-reference.html", "download", "Linux command reference", "The commands you need every day, on one page.", "Linux-Befehlsreferenz", "Die Befehle, die man täglich braucht, auf einer Seite.", "bash shell terminal commands befehle"],
    ["downloads/powershell-command-reference.html", "download", "PowerShell command reference", "The commands you need every day, on one page.", "PowerShell-Befehlsreferenz", "Die Befehle, die man täglich braucht, auf einer Seite.", "windows cmd cmdlet terminal commands befehle"],
    ["game.html", "project", "IT Career: a learning game", "Solve 100 IT cases, from a loose cable to a whole company.", "IT-Laufbahn: ein Lernspiel", "100 IT-Fälle lösen, vom losen Kabel bis zur ganzen Firma.", "play spiel spielen game learn lernen üben practice training simulator simulation help desk helpdesk it support level ticket netzwerk network active directory powershell azubi ausbildung"],
    ["skills.html", "project", "Skills behind this site", "Each skill with a tool or project that shows it.", "Kenntnisse hinter dieser Website", "Jede Kenntnis mit einem Tool oder Projekt, das sie zeigt.", "employer arbeitgeber job bewerbung portfolio cv lebenslauf fähigkeiten"],
    ["privacy.html", "project", "Privacy", "What stays on your device and which tools ask another service.", "Datenschutz", "Was auf Ihrem Gerät bleibt und welche Tools einen anderen Dienst fragen.", "gdpr dsgvo cookies tracking"],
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
    return { i: i, href: href(p[0]), tool: /^tools/.test(p[0]), group: GROUPS[p[1]], name: name, desc: desc,
      n: norm(name), other: norm(DE ? p[2] : p[4]), hay: norm([desc, p[6], DE ? p[3] : p[5], GROUPS[p[1]]].join(" ")) };
  });
  function score(it, words) {
    var total = 0;
    for (var k = 0; k < words.length; k++) {
      var w = words[k], s = 0;
      var start = new RegExp("(^|[^a-z0-9])" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
      if (start.test(it.n)) s = 6;
      else if (it.n.indexOf(w) >= 0) s = 4;
      else if (it.other.indexOf(w) >= 0 || start.test(it.hay)) s = 3;
      else if (it.hay.indexOf(w) >= 0) s = 1;
      if (!s) return 0;
      total += s;
    }
    return total + (it.tool ? 4 : 0); // tools before guides and projects
  }

  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.4-4.4"/></svg>';
  var btn = header.querySelector(".search-open");
  if (!btn) return;
  btn.setAttribute("aria-label", T.hint); btn.title = T.hint;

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

  var SMALL = /^(a|an|the|to|of|in|on|for|and|or|my|i|how|do|with|from|into|ein|eine|einen|der|die|das|den|dem|zu|zum|in|im|und|oder|mein|meine|ich|wie|mit|von|aus|fur)$/;
  function find(text) {
    var all = norm(text.trim()).split(/\s+/).filter(Boolean), words = all.filter(function (w) { return !SMALL.test(w); });
    if (!words.length) words = all;
    return words.length
      ? items.map(function (it) { return { it: it, s: score(it, words) }; }).filter(function (r) { return r.s; })
          .sort(function (a, b) { return b.s - a.s || a.it.i - b.it.i; }).map(function (r) { return r.it; })
      : items;
  }
  window.gwFind = find;
  function render() {
    shown = find(input.value);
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
    var field = document.getElementById("sf-q");
    if (field) { field.scrollIntoView({ block: "center" }); field.focus({ preventScroll: true }); field.select(); return; }
    if (dlg.open) { input.select(); return; }
    input.value = q || ""; render();
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
    input.focus();
  }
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
  [].forEach.call(document.querySelectorAll("[data-search-open]"), function (el) { el.addEventListener("click", function () { open(""); }); }); // e.g. on the 404 page
  document.addEventListener("keydown", function (e) {
    var t = e.target, typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.key === "k" || e.key === "K")) { e.preventDefault(); if (dlg.open) dlg.close(); else open(""); }
    else if (e.key === "/" && !typing && !dlg.open && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); open(""); }
  });
})();

/* Install as an app and offline use: web app manifest, service worker (/sw.js) and an "Install app" button in the footer. */
(function () {
  "use strict";
  var root = document.documentElement, DE = /^de/i.test(root.lang || ""), head = document.head;
  function add(tag, attrs) { var el = document.createElement(tag); for (var k in attrs) el.setAttribute(k, attrs[k]); head.appendChild(el); }
  if (!document.querySelector('link[rel="manifest"]')) add("link", { rel: "manifest", href: DE ? "/de/manifest.webmanifest" : "/manifest.webmanifest" });
  if (!document.querySelector('link[rel="apple-touch-icon"]')) add("link", { rel: "apple-touch-icon", href: "/assets/apple-touch-icon.png?v=2" });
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
