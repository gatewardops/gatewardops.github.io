/* Home page (English and German): the big field, the contact address and the daily news.
   The field recognises what was typed, pasted or dropped and offers the matching tool. It does this in the browser:
   nothing is sent anywhere, and dropped files are handed to the tool through this browser's own storage (see gwHand in site.js). */
(function () {
  "use strict";
  var DE = /^de/i.test(document.documentElement.lang || ""), BASE = DE ? "/de/tools/" : "/tools/", LOC = DE ? "de-DE" : "en-US";
  function $(id) { return document.getElementById(id); }
  var form = $("sf"), field = $("sf-q"), pick = $("sf-pick"), file = $("sf-file"), box = $("sf-res"), examples = $("sf-ex"), say = $("sf-say");
  if (!form) return;

  var T = DE ? {
    win: "Windows-Fehler", ev: "Windows-Ereignis", evMore: function (n) { return "Und " + (n === 1 ? "ein weiteres Ereignis" : n + " weitere Ereignisse") + " mit dieser Nummer."; }, evNone: "Dieses Ereignis ist nicht in der Liste.", evNoneMore: "Das Tool zeigt den Befehl, der es findet.", winOpen: "Erste Schritte zeigen", winNone: "Diese Nummer ist nicht in der Liste.", winNoneMore: "Das Tool zerlegt sie trotzdem in ihre Bestandteile.", winName: "Dieser Name ist nicht in der Liste.", winTool: "Tool öffnen",
    net: "Subnetz", ip: "IPv4-Adresse", ip6: "IPv6", openCalc: "Rechner öffnen", hosts: function (n) { return n + (n === "1" ? " nutzbarer Host" : " nutzbare Hosts"); }, to: " bis ",
    priv: ["Private Adresse", "Nur im eigenen Netz erreichbar."], pub: ["Öffentliche Adresse", "Im Internet erreichbar."], loop: ["Loopback-Adresse", "Dieser Rechner selbst."], ll: ["Link-Local-Adresse", "Meist ein Zeichen, dass kein DHCP-Server geantwortet hat."],
    v6: ["IPv6-Adresse", "Präfix, Bereich und Typ ansehen."],
    link: "Link", linkMany: ["Text mit Links", "Wohin führen sie wirklich?"], dmarc: ["DMARC-Bericht", "Wer sendet in Ihrem Namen?"], dom: "Domain", domQ: "Was möchten Sie prüfen?", dns: "DNS-Einträge", sec: "Sicherheit",
    ts: "Unix-Zeit", tsOpen: "Umrechnen", mode: "chmod", modeOpen: "Rechner öffnen", who: ["Besitzer", "Gruppe", "Andere"],
    cron: ["Cron-Zeitplan", "In Klartext und mit den nächsten Terminen."], cronOpen: "Erklären", cronTag: "Cron",
    jwt: "JWT", jwtT: "Anmelde-Token", jwtUntil: "Gültig bis ", jwtOld: "Abgelaufen am ", jwtOpen: "Token lesen",
    json: "JSON", jsonOk: ["Gültiges JSON", ""], jsonBad: ["JSON mit einem Fehler", "Das Tool zeigt die genaue Stelle."], jsonOpen: "Formatieren",
    hash: "Prüfsumme", hashD: "Mit einer Datei vergleichen.", hashOpen: "Hash-Generator öffnen",
    ask: "Was möchten Sie tun?", files: function (n) { return n + " Dateien"; },
    a: { compress: "Verkleinern", split: "Teilen", merge: "Zusammenfügen", word: "In Word umwandeln", jpg: "In JPG umwandeln", shrink: "Verkleinern", toPdf: "In PDF umwandeln", format: "Formatieren", compare: "Mit einem anderen Text vergleichen", sum: "Prüfsumme berechnen", sign: "Unterschreiben", redact: "Schwärzen", lock: "Verschlüsseln", unlock: "Mit Passwort öffnen", cert: "Zertifikat lesen", head: "Header prüfen", link: "Link prüfen", links: "Links prüfen", qr: "QR-Code lesen", dmarc: "DMARC-Bericht lesen", log: "Fehler zeigen" },
    mail: ["E-Mail-Header", "Wer hat die E-Mail wirklich gesendet?"], crt: ["Zertifikat", "Für wen, von wem und wie lange?"], crtTag: "Zertifikat", logs: ["Log-Einträge", ""], lines: function (n) { return n + " Zeilen"; },
    none: "Nichts gefunden. Versuchen Sie ein anderes Wort.", count: function (n) { return n === 1 ? "1 Treffer" : n + " Treffer"; }, drop: "Datei hier loslassen",
    upd: "Aktualisiert ", noNews: "Die News konnten gerade nicht geladen werden."
  } : {
    win: "Windows error", ev: "Windows event", evMore: function (n) { return "And " + (n === 1 ? "one more event" : n + " more events") + " with this number."; }, evNone: "This event isn't in the list.", evNoneMore: "The tool shows the command that finds it.", winOpen: "Show first fixes", winNone: "This number isn't in the list.", winNoneMore: "The tool still takes it apart for you.", winName: "This name isn't in the list.", winTool: "Open the tool",
    net: "Subnet", ip: "IPv4 address", ip6: "IPv6", openCalc: "Open calculator", hosts: function (n) { return n + (n === "1" ? " usable host" : " usable hosts"); }, to: " to ",
    priv: ["Private address", "Only reachable inside your own network."], pub: ["Public address", "Reachable on the internet."], loop: ["Loopback address", "This computer itself."], ll: ["Link-local address", "Usually a sign that no DHCP server answered."],
    v6: ["IPv6 address", "See its prefix, range and type."],
    link: "Link", linkMany: ["Text with links", "Where do they really lead?"], dmarc: ["DMARC report", "Who sends in your name?"], dom: "Domain", domQ: "What do you want to check?", dns: "DNS records", sec: "Security",
    ts: "Unix time", tsOpen: "Convert", mode: "chmod", modeOpen: "Open calculator", who: ["Owner", "group", "others"],
    cron: ["Cron schedule", "In plain English, with the next run times."], cronOpen: "Explain it", cronTag: "Cron",
    jwt: "JWT", jwtT: "Sign-in token", jwtUntil: "Valid until ", jwtOld: "Expired on ", jwtOpen: "Read the token",
    json: "JSON", jsonOk: ["Valid JSON", ""], jsonBad: ["JSON with an error", "The tool shows the exact spot."], jsonOpen: "Format it",
    hash: "Checksum", hashD: "Compare it with a file.", hashOpen: "Open hash generator",
    ask: "What do you want to do?", files: function (n) { return n + " files"; },
    a: { compress: "Compress", split: "Split", merge: "Merge", word: "Convert to Word", jpg: "Convert to JPG", shrink: "Compress", toPdf: "Convert to PDF", format: "Format it", compare: "Compare with another text", sum: "Get its checksum", sign: "Sign", redact: "Black out", lock: "Encrypt", unlock: "Open with password", cert: "Read the certificate", head: "Check the header", link: "Check the link", links: "Check the links", qr: "Read the QR code", dmarc: "Read the DMARC report", log: "Show the errors" },
    mail: ["Email header", "Who really sent it?"], crt: ["Certificate", "For whom, from whom and until when?"], crtTag: "Certificate", logs: ["Log entries", ""], lines: function (n) { return n + " lines"; },
    none: "Nothing found. Try another word.", count: function (n) { return n === 1 ? "1 match" : n + " matches"; }, drop: "Let go to add the file",
    upd: "Updated ", noNews: "The news could not be loaded right now."
  };

  /* ----- Building the rows under the field ----- */
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function tape(a, b) { var t = el("span", "tape"); t.appendChild(el("b", null, a)); t.appendChild(el("span", null, b)); return t; }
  // actions: { label, href } is a link, { label, run } a button. The first one is the main one and also what Enter does.
  function row(a, b, strong, dim, actions) {
    var r = el("div", "sf-row"), p = el("p"), o = el("div", "sf-act");
    r.appendChild(tape(a, b));
    p.appendChild(el("b", null, strong)); if (dim) p.appendChild(document.createTextNode(" " + dim)); r.appendChild(p);
    actions.forEach(function (x, i) {
      var c = el(x.href ? "a" : "button", "btn" + (i ? " btn-ghost" : ""), x.label);
      if (x.href) c.href = x.href; else { c.type = "button"; c.addEventListener("click", x.run); }
      o.appendChild(c);
    });
    r.appendChild(o);
    r.say = function (s, d) { p.textContent = ""; p.appendChild(el("b", null, s)); if (d) p.appendChild(document.createTextNode(" " + d)); };
    return r;
  }
  function show(rows, spoken) {
    box.textContent = "";
    rows.forEach(function (r) { box.appendChild(r); });
    box.hidden = !rows.length; examples.hidden = !!rows.length;
    say.textContent = spoken || "";
  }
  function link(page, key, value) { return BASE + page + ".html#" + new URLSearchParams([[key, value]]).toString(); }

  /* ----- Windows error codes: the list is loaded the first time a code is typed ----- */
  var codes = null;
  function loadCodes() { return codes || (codes = fetch("/assets/winerror-" + (DE ? "de" : "en") + ".json").then(function (r) { if (!r.ok) throw 0; return r.json(); }).catch(function (e) { codes = null; throw e; })); }
  function hex8(v) { return ("0000000" + (v >>> 0).toString(16).toUpperCase()).slice(-8); }
  function lookup(D, v, isHex) {
    var h = hex8(v);
    if (v >= 0x10000) return D.h[h] || D.n[h] || ((v >>> 16) === 0x8007 ? D.w[String(v & 0xFFFF)] : null) || null;
    return isHex ? D.b[v.toString(16).toUpperCase()] || D.w[String(v)] : D.w[String(v)] || null;
  }
  function split(s) { var m = /^(.*?[.:])\s+(.*)$/.exec(s); return m ? [m[1].replace(/:$/, "."), m[2].charAt(0).toUpperCase() + m[2].slice(1)] : [s, ""]; }
  // find(D) returns the entry; "maybe" rows only appear if the code is in the list (755 is more likely a file permission)
  function winRow(shown, find, maybe) {
    var r = row(shown, T.win, "…", "", [{ label: T.winOpen, href: link("winerror", "q", shown) }]);
    r.hidden = !!maybe;
    loadCodes().then(function (D) { var e = find(D); if (e) { var s = split(e[1]); r.say(s[0], s[1]); r.hidden = false; return; }
      if (/^[A-Z]/.test(shown)) r.say(T.winName); else r.say(T.winNone, T.winNoneMore);
      r.querySelector(".btn").textContent = T.winTool; }, function () { r.say(T.win + ".", ""); });
    return r;
  }
  // Events from the Event Viewer. For a plain number the row only appears if the ID is in the list, and an unknown error code then disappears
  var events = null;
  function loadEvents() { return events || (events = fetch("/assets/events-" + (DE ? "de" : "en") + ".json").then(function (r) { if (!r.ok) throw 0; return r.json(); }).catch(function (e) { events = null; throw e; })); }
  function eventRow(id, error) {
    var r = row(id, T.ev, "…", "", [{ label: T.winOpen, href: BASE + "winerror.html#q=" + id + "&k=e" }]); r.hidden = !!error;
    Promise.all([loadEvents(), loadCodes()]).then(function (all) {
      var e = all[0][id];
      if (e) { r.say(e[0][3] + ".", e.length > 1 ? T.evMore(e.length - 1) : e[0][4]); r.hidden = false; if (error && !lookup(all[1], +id, false)) error.hidden = true; }
      else if (!error) { r.say(T.evNone, T.evNoneMore); r.querySelector(".btn").textContent = T.winTool; }
    }, function () { r.say(T.ev + ".", ""); });
    return r;
  }
  function byNumber(v, isHex) { return function (D) { return lookup(D, v, isHex); }; }
  var ALIAS = { E_ACCESSDENIED: 5, E_HANDLE: 6, E_OUTOFMEMORY: 14, E_INVALIDARG: 87 }; // other names for the same Win32 errors
  function byName(q) { return function (D) { if (ALIAS[q]) return D.w[ALIAS[q]]; for (var g in D) for (var k in D[g]) if (D[g][k][0].toUpperCase() === q) return D[g][k]; return null; }; }

  /* ----- What is it? ----- */
  function ip4(s) { var p = s.split("."), n = 0; for (var i = 0; i < 4; i++) { if (+p[i] > 255) return null; n = n * 256 + +p[i]; } return n; }
  function dotted(n) { return [Math.floor(n / 16777216) % 256, Math.floor(n / 65536) % 256, Math.floor(n / 256) % 256, n % 256].join("."); }
  function when(ms, time) { var o = { day: "numeric", month: "long", year: "numeric" }; if (time) { o.hour = "2-digit"; o.minute = "2-digit"; o.timeZoneName = "short"; } return new Date(ms).toLocaleString(DE ? "de-DE" : "en-GB", o); }
  function octal(rwx) { return [0, 3, 6].map(function (i) { return (rwx[i] === "r" ? 4 : 0) + (rwx[i + 1] === "w" ? 2 : 0) + (/[xst]/.test(rwx[i + 2]) ? 1 : 0); }).join(""); }
  function rights(d) { return (d & 4 ? "r" : "-") + (d & 2 ? "w" : "-") + (d & 1 ? "x" : "-"); }
  var FILE = /\.(pdf|heic|heif|jpe?g|png|webp|gif|docx?|txt|md|csv|json|log|eml|pem|crt|cer|csr|p7b)$/i, KIND = { pdf: "pdf", heic: "heic", heif: "heic", jpg: "jpg", jpeg: "jpg", png: "png", webp: "webp", gif: "jpg", doc: "docx", docx: "docx", json: "json", eml: "header", log: "log", pem: "x509", crt: "x509", cer: "x509", csr: "x509", p7b: "x509" };

  function checkLink(q) { return { label: T.a.link, run: function () { gwHand.send({ path: BASE + "link.html", sel: "#lk-in", text: q }); } }; }
  function recognise(q) {
    var m, v, rows = [];
    // Sign-in token: goes to the decoder without appearing in the address
    if ((m = /^(?:Bearer\s+)?(eyJ[\w-]+\.([\w-]+)\.[\w-]*)$/i.exec(q))) {
      var exp = 0;
      try { exp = JSON.parse(atob(m[2].replace(/-/g, "+").replace(/_/g, "/"))).exp || 0; } catch (e) {}
      return [row(m[1].slice(0, 12) + "…", T.jwt, T.jwtT + ".", exp ? (exp * 1000 < Date.now() ? T.jwtOld : T.jwtUntil) + when(exp * 1000) + "." : "",
        [{ label: T.jwtOpen, run: function () { gwHand.send({ path: BASE + "jwt.html", sel: "#jwt-input", text: m[1] }); } }])];
    }
    if (/^[\[{][\s\S]*[\]}]$/.test(q)) {
      var good = true; try { JSON.parse(q); } catch (e) { good = false; }
      var j = good ? T.jsonOk : T.jsonBad;
      return [row(q.slice(0, 14) + (q.length > 14 ? "…" : ""), T.json, j[0] + ".", j[1], [{ label: T.jsonOpen, run: function () { gwHand.send({ path: BASE + "json.html", sel: "#js-in", text: q }); } }])];
    }
    // IPv4 with a prefix or mask, or alone
    if ((m = /^(\d{1,3}(?:\.\d{1,3}){3})(?:\s*\/\s*(\d{1,2})|\s+(\d{1,3}(?:\.\d{1,3}){3}))?$/.exec(q)) && (v = ip4(m[1])) !== null) {
      var bits = m[2] ? +m[2] : null;
      if (m[3]) { var mask = ip4(m[3]), b = mask === null ? "" : mask.toString(2).padStart(32, "0"); if (!/^1*0*$/.test(b) || !b) return rows; bits = b.replace(/0/g, "").length; }
      if (bits === null) {
        var a = Math.floor(v / 16777216), c = Math.floor(v / 65536) % 256;
        var k = a === 10 || (a === 172 && c >= 16 && c < 32) || (a === 192 && c === 168) ? T.priv : a === 127 ? T.loop : a === 169 && c === 254 ? T.ll : T.pub;
        return [row(m[1], T.ip, k[0] + ".", k[1], [{ label: T.openCalc, href: link("subnet", "a", m[1] + "/24") }])];
      }
      if (bits > 32) return rows;
      var size = Math.pow(2, 32 - bits), n = Math.floor(v / size) * size, use = bits >= 31 ? size : size - 2, first = bits >= 31 ? n : n + 1;
      return [row(m[1] + "/" + bits, T.net, T.hosts(use.toLocaleString(LOC)) + ",", dotted(first) + (use > 1 ? T.to + dotted(first + use - 1) : ""), [{ label: T.openCalc, href: link("subnet", "a", m[1] + "/" + bits) }])];
    }
    if (/^[0-9a-f:]+(?:\/\d{1,3})?$/i.test(q) && (q.indexOf("::") >= 0 || q.split(":").length === 8)) return [row(q, T.ip6, T.v6[0] + ".", T.v6[1], [{ label: T.openCalc, href: link("ipv6", "a", q) }])];
    // Permissions such as 755 or rwxr-xr-x
    var perm = (m = /^[-dl]?((?:[r-][w-][xsStT-]){3})$/.exec(q)) ? octal(m[1].toLowerCase()) : /^[0-7]{3,4}$/.test(q) && q !== "0000" ? q : null;
    if (perm) { var d3 = perm.slice(-3), txt = [0, 1, 2].map(function (i) { return T.who[i] + " " + rights(+d3[i]); }).join(", "); rows.push(row(perm, T.mode, "", txt + ".", [{ label: T.modeOpen, href: link("chmod", "m", perm) }])); }
    // Windows error codes in their usual spellings
    m = /(?:^|\s)(0x[0-9a-f]{1,8})\b/i.exec(q);
    if (m) return [winRow("0x" + m[1].slice(2).toUpperCase(), byNumber(parseInt(m[1], 16) >>> 0, true))];
    if (/^[8cd][0-9a-f]{7}$/i.test(q)) return [winRow("0x" + q.toUpperCase(), byNumber(parseInt(q, 16) >>> 0, true))];
    if (/^-\d{6,10}$/.test(q) && +q >= -2147483648) return [winRow(q, byNumber(+q >>> 0, true))];
    if ((m = /^(?:(?:windows|error|code|fehler|fehlercode)\s*[:#]?\s*)*(\d{1,5})$/i.exec(q))) { var w = winRow(m[1], byNumber(+m[1], false), !!rows.length), ev = eventRow(String(+m[1]), w); if (m[1].length === 4) rows.unshift(w, ev); else rows.push(w, ev); return rows; }
    if ((m = /^(?:event|ereignis|id)?[\s-]*(?:ids?|kennung)?\s*[:#]?\s*(\d{1,5})$/i.exec(q))) return [eventRow(String(+m[1]))];
    if (rows.length) return rows;
    if (/^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+$/.test(q)) return [winRow(q, byName(q))];
    if (/^\d{10}$|^\d{13}$/.test(q)) return [row(q, T.ts, when(q.length === 13 ? +q : +q * 1000, true), "", [{ label: T.tsOpen, href: link("timestamp", "t", q) }])];
    if (/^(?:[0-9a-f]{32}|[0-9a-f]{40}|[0-9a-f]{64}|[0-9a-f]{96}|[0-9a-f]{128})$/i.test(q)) return [row(q.slice(0, 12) + "…", { 32: "MD5", 40: "SHA-1", 64: "SHA-256", 96: "SHA-384", 128: "SHA-512" }[q.length], T.hash + ".", T.hashD, [{ label: T.hashOpen, href: BASE + "hash.html" }])];
    if (/^(?:[\d*][\d*,\/-]*|[a-z]{3}(?:-[a-z]{3})?)(?:\s+(?:[\d*][\d*,\/-]*|[a-z]{3}(?:[-,][a-z]{3})*)){4}$/i.test(q)) return [row(q, T.cronTag, T.cron[0] + ".", T.cron[1], [{ label: T.cronOpen, href: link("cron", "c", q) }])];
    // Domains, web addresses and email addresses
    if (!FILE.test(q) && (m = /^(?:https?:\/\/|[^\s@\/]+@)?((?:[\p{L}\d](?:[\p{L}\d-]*[\p{L}\d])?\.)+[\p{L}]{2,}|(?:[a-z\d-]+\.)+xn--[a-z\d-]+)(?::\d+)?(?:[\/?#]\S*)?$/iu.exec(q))) {
      var host = m[1].toLowerCase();
      // A whole link: the link check comes first. It may contain private parts, so it doesn't go into the address.
      var whole = /^https?:|^[^@]*\//i.test(q), acts = [{ label: T.dns, href: link("dns", "q", host) }, { label: T.sec, href: link("domain-check", "d", host.replace(/^www\./, "")) }];
      return [row(host, whole ? T.link : T.dom, T.domQ, "", whole ? [checkLink(q)].concat(acts) : acts)];
    }
    if (/^(?:hxxps?|https?|ftp):\/\/\S+$|^(?:javascript|data):\S/i.test(q)) return [row(q.slice(0, 24) + (q.length > 24 ? "…" : ""), T.link, T.domQ, "", [checkLink(q)])];
    return rows;
  }

  // Pasted text with several lines: an email header, a certificate or part of a log. The one-line field would lose its line breaks.
  function pasted(t) {
    var l = t.replace(/\r\n?/g, "\n").trim().split("\n"), name = l[0].slice(0, 16) + (l[0].length > 16 ? "…" : "");
    function go(tag, words, label, page, sel) { return row(name, tag, words[0] + ".", words[1], [{ label: T.a[label], run: function () { gwHand.send({ path: BASE + page + ".html", sel: sel, text: t }); } }]); }
    if (/-----BEGIN [A-Z0-9 ]*(?:CERTIFICATE|PKCS7|PRIVATE KEY)/.test(t)) return go(T.crtTag, T.crt, "cert", "certificate", "#ce-in");
    if (/<(?:\w+:)?feedback[\s>]/.test(t)) return row(name, "XML", T.dmarc[0] + ".", T.dmarc[1], [{ label: T.a.dmarc, run: function () { gwHand.send({ path: BASE + "dmarc.html", sel: "#dm-file", files: [new File([t], "report.xml", { type: "text/xml" })] }); } }]);
    if (l.length < 3) return null;
    var known = l.filter(function (x) { return /^(?:received|from|to|subject|date|message-id|return-path|delivered-to|mime-version|authentication-results|dkim-signature|received-spf|arc-[a-z-]+|x-[\w-]+):/i.test(x); }).length;
    if (known >= 3 && /^[\w-]+:|^From /.test(l[0])) return go(T.lines(l.length), T.mail, "head", "mail-header", "#mh-in");
    if (l.filter(function (x) { return /\d\d:\d\d:\d\d/.test(x.slice(0, 120)); }).length >= l.length / 2) return go(T.lines(l.length), T.logs, "log", "logs", "#lg-text");
    if (/https?:\/\/\S/i.test(t) && !/^\s*[\[{<]/.test(t)) return go(T.lines(l.length), T.linkMany, "links", "link", "#lk-in");
    return null;
  }
  function toolRow(it) {
    var a = el("a", "sf-tool"); a.href = it.href;
    a.appendChild(el("b", null, it.name)); a.appendChild(el("span", null, it.desc)); a.appendChild(el("small", null, it.group));
    return a;
  }
  function typed() {
    var q = field.value.trim();
    if (q.length < 2) { show([]); return; }
    var rows = recognise(q);
    if (rows.length) { show(rows, T.count(rows.length)); return; }
    var ext = FILE.exec(q), found = window.gwFind ? gwFind(ext ? KIND[ext[1].toLowerCase()] || "text" : q).slice(0, 6) : [];
    if (found.length) show(found.map(toolRow), T.count(found.length));
    else show([el("p", "sf-none", T.none)], T.none);
  }

  /* ----- Files ----- */
  function size(n) { var u = n < 1024 ? [n, "B"] : n < 1048576 ? [n / 1024, "KB"] : [n / 1048576, "MB"]; return u[0].toLocaleString(LOC, { maximumFractionDigits: u[0] < 10 && u[1] !== "B" ? 1 : 0 }) + " " + u[1]; }
  function given(list) {
    var files = [].slice.call(list || []);
    if (!files.length) return;
    function all(re, type) { return files.every(function (f) { return re.test(f.name) || (type && type.test(f.type)); }); }
    function to(label, page, sel, hash, before) { return { label: T.a[label], run: function () { gwHand.send({ path: BASE + page + ".html", hash: hash, sel: sel, before: before, files: files }); } }; }
    var one = files.length === 1, act;
    var toPdf = to("toPdf", "pdf", "#to-files", "convert", 'input[name="conv-dir"][value="to"]');
    if (all(/\.pdf$/i, /^application\/pdf$/)) act = one
      ? [to("compress", "pdf", "#compress-input", "compress"), to("split", "pdf", "#split-input", "split"), to("merge", "pdf", "#merge-input", "merge"), to("word", "pdf", "#from-file", "convert", 'input[name="conv-dir"][value="from"]'), to("sign", "sign", "#sg-file"), to("redact", "redact", "#rd-file")]
      : [to("merge", "pdf", "#merge-input", "merge")];
    else if (all(/\.hei[cf]$/i, /^image\/hei[cf]$/)) act = [to("jpg", "heic", "#hc-file")];
    else if (all(/\.(jpe?g|png|webp|gif|bmp|avif)$/i, /^image\/(jpeg|png|webp|gif|bmp|avif)$/)) act = [to("shrink", "image", "#im-files"), toPdf].concat(one && all(/\.(jpe?g|png|webp)$/i, /^image\/(jpeg|png|webp)$/) ? [to("redact", "redact", "#rd-file"), to("qr", "qr", "#qr-file", "read")] : []);
    else if (one && all(/\.json$/i)) act = [to("format", "json", "#js-file"), to("sum", "hash", "#hash-file")];
    else if (all(/\.(pem|crt|cer|der|csr|req|p7b|p7c)$/i)) act = [to("cert", "certificate", "#ce-file"), to("sum", "hash", "#hash-file")];
    else if (one && all(/\.eml$/i, /^message\/rfc822$/)) act = [to("head", "mail-header", "#mh-file"), to("sum", "hash", "#hash-file")];
    else if (all(/![^!]+!.*\.(xml|gz|zip)$/i)) act = [to("dmarc", "dmarc", "#dm-file"), to("sum", "hash", "#hash-file")]; // sender!domain!from!to.zip, the usual name of DMARC reports
    else if (one && all(/\.log(\.gz|\.\d+)?$/i)) act = [to("log", "logs", "#lg-file"), to("compare", "diff", "#df-fa"), to("sum", "hash", "#hash-file")];
    else if (all(/\.(docx|jpe?g|png|webp|gif|txt|md|markdown|csv|tsv|log|xml|ya?ml|ini|conf|cfg|sh|ps1|py|sql)$/i)) act = one && all(/\.(txt|md|csv|log|xml|ya?ml|ini|conf|cfg|sh|ps1|py|sql)$/i) ? [toPdf, to("compare", "diff", "#df-fa"), to("sum", "hash", "#hash-file")].concat(all(/\.xml$/i) ? [to("dmarc", "dmarc", "#dm-file")] : []) : [toPdf];
    else if (one && all(/\.gwlock$/i)) act = [to("unlock", "encrypt", "#en-file")];
    else act = one ? [to("lock", "encrypt", "#en-file"), to("sum", "hash", "#hash-file")] : [to("sum", "hash", "#hash-file")];
    var total = files.reduce(function (s, f) { return s + f.size; }, 0);
    field.value = "";
    show([row(one ? files[0].name : T.files(files.length), size(total), T.ask, "", act)], T.ask);
    var b = box.querySelector(".btn"); if (b) b.focus({ preventScroll: true });
  }

  field.addEventListener("input", typed);
  field.addEventListener("paste", function (e) {
    var t = e.clipboardData && e.clipboardData.getData("text"), r = t && /\S[\r\n]+\s*\S/.test(t) ? pasted(t) : null; if (!r) return;
    e.preventDefault(); field.value = ""; show([r], T.count(1)); box.querySelector(".btn").focus({ preventScroll: true });
  });
  form.addEventListener("submit", function (e) { e.preventDefault(); var a = box.hidden ? null : box.querySelector("a, button"); if (a) a.click(); });
  form.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { field.value = ""; show([]); field.focus(); return; }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    var list = [field].concat([].slice.call(box.querySelectorAll("a, button"))), i = list.indexOf(document.activeElement);
    if (i < 0 || list.length < 2) return;
    e.preventDefault(); list[(i + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length].focus();
  });
  pick.addEventListener("click", function () { file.click(); });
  file.addEventListener("change", function () { given(file.files); file.value = ""; });

  // A file can be dropped anywhere on the page
  var hint = $("sf-drop"), deep = 0;
  function hasFiles(e) { return e.dataTransfer && [].indexOf.call(e.dataTransfer.types || [], "Files") >= 0; }
  function over(on) { form.classList.toggle("over", on); hint.hidden = !on; }
  hint.textContent = T.drop;
  window.addEventListener("dragenter", function (e) { if (hasFiles(e)) { deep++; over(true); } });
  window.addEventListener("dragleave", function (e) { if (hasFiles(e) && --deep <= 0) { deep = 0; over(false); } });
  document.addEventListener("dragover", function (e) { if (hasFiles(e)) { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; } });
  document.addEventListener("drop", function (e) { if (!hasFiles(e)) return; e.preventDefault(); deep = 0; over(false); given(e.dataTransfer.files); window.scrollTo({ top: 0 }); });

  window.addEventListener("load", function () { if (window.gwHand && window.indexedDB && indexedDB.databases) indexedDB.databases().then(function (l) { if (l.some(function (d) { return d.name === "gw-hand"; })) gwHand.clear(); }).catch(function () {}); });
  if (field.value) typed(); // coming back with the browser's Back button

  /* ----- Contact address: put together here so simple spam bots can't read it from the page ----- */
  var c = $("contact");
  if (c) { var addr = c.getAttribute("data-u") + "@" + c.getAttribute("data-d"); c.href = "mailto:" + addr; c.textContent = addr; }

  /* ----- Daily news (data/news.json is written by a GitHub Action) ----- */
  var list = $("news-list"), upd = $("news-updated");
  function safeUrl(u) { try { var x = new URL(u); return x.protocol === "https:" || x.protocol === "http:" ? x.href : null; } catch (e) { return null; } }
  fetch("/data/news.json", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (data) {
    var items = ((data && data.items) || []).filter(function (it) { return it.title && safeUrl(it.link); }).slice(0, 3);
    if (!items.length) throw 0;
    list.textContent = "";
    items.forEach(function (it) {
      var li = el("li"), a = el("a", null, it.title); a.href = safeUrl(it.link); a.target = "_blank"; a.rel = "noopener noreferrer";
      li.appendChild(a);
      if (it.summary) li.appendChild(el("p", null, it.summary));
      if (DE) [].forEach.call(li.children, function (x) { x.lang = "en"; });
      li.appendChild(el("span", null, it.source || "")); list.appendChild(li);
    });
    var d = new Date(data.updated);
    if (data.updated && !isNaN(d)) upd.textContent = T.upd + d.toLocaleDateString(DE ? "de-DE" : "en-GB", { day: "numeric", month: "long" });
  }).catch(function () { list.textContent = ""; list.appendChild(el("li", null, T.noNews)); });
})();
