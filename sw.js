/* GatewardOps service worker: makes the site installable and lets the tools work offline.
   - Pages and site files: network first, so visitors always get the latest version; the saved copy is used when offline.
   - The code libraries some tools load from cdnjs: saved on first use, then served from the cache.
   - Everything else (speed test, DNS and IP lookups) goes straight to the network and is never stored. */
"use strict";
var VERSION = "gw-2026-12-26a";
var CORE = ["/", "/de/", "/assets/site.css", "/assets/site.js", "/assets/home.js", "/assets/favicon.svg", "/assets/winerror-en.json", "/assets/winerror-de.json", "/assets/events-en.json", "/assets/events-de.json",
  "/assets/fonts/barlow-400.woff2", "/assets/fonts/barlow-500.woff2", "/assets/fonts/barlow-600.woff2", "/assets/fonts/barlow-condensed-500.woff2", "/assets/fonts/barlow-condensed-600.woff2",
  "/manifest.webmanifest", "/de/manifest.webmanifest",
  "/assets/icon-192.png", "/assets/icon-512.png", "/404.html"];
var PAGES = ["tools/pdf.html", "tools/sign.html", "tools/mail-header.html", "tools/certificate.html", "tools/logs.html", "skills.html", "privacy.html",
  "tools/heic.html", "tools/image.html", "tools/qr.html", "tools/device-test.html", "tools/json.html", "tools/diff.html",
  "tools/password.html", "tools/hash.html", "tools/jwt.html", "tools/subnet.html", "tools/ipv6.html", "tools/chmod.html", "tools/cron.html",
  "tools/timestamp.html", "tools/shutdown.html", "tools/speed.html", "tools/myip.html", "tools/dns.html", "tools/domain-check.html", "tools/winerror.html",
  "guides/custom-domain-github-pages.html", "guides/automating-daily-news.html", "guides/hardening-a-static-site.html", "downloads/subnetting-cheat-sheet.html",
  "downloads/linux-command-reference.html", "downloads/powershell-command-reference.html", "projects/website.html", "projects/pdf-compressor.html", "projects/domain-check.html",
  "guides/no-internet.html", "guides/phishing-email.html", "guides/emails-in-spam.html", "guides/slow-windows.html",
  "tools/redact.html",
  "tools/encrypt.html", "tools/robocopy.html", "tools/encode.html",
  "downloads/ports-and-protocols.html", "downloads/windows-shortcuts.html", "downloads/git-command-reference.html",
  "tools/winget.html", "tools/link.html", "tools/dmarc.html",
  "tools/report.html", "tools/replies.html", "tools/admin.html", "tools/status.html", "guides/printer.html", "guides/hacked-account.html", "guides/new-phone.html", "guides/fake-support.html", "downloads/new-employee-checklist.html", "downloads/employee-leaving-checklist.html", "downloads/new-pc-checklist.html"];
var LIB_HOSTS = ["cdnjs.cloudflare.com"];

function save(cache, url) {
  return fetch(url, { cache: "no-cache" }).then(function (r) { if (r.ok) return cache.put(url, r); }).catch(function () {});
}
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return Promise.all(CORE.map(function (u) { return save(c, u); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION && k.indexOf("gw-") === 0; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
// The page asks for all tool pages in its language to be saved, so they work offline later.
self.addEventListener("message", function (e) {
  var lang = e.data && e.data.warm;
  if (lang !== "en" && lang !== "de") return;
  var prefix = lang === "de" ? "/de/" : "/";
  e.waitUntil(caches.open(VERSION).then(function (c) {
    return Promise.all(PAGES.map(function (p) {
      var url = prefix + p;
      return c.match(url).then(function (hit) { return hit || save(c, url); });
    }));
  }));
});

function offlinePage(lang) {
  var de = lang === "de";
  var html = '<!doctype html><html lang="' + lang + '"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
    (de ? "Offline" : "Offline") + ' — GatewardOps</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#1b2125;color:#eef2f3;font:17px/1.6 system-ui,sans-serif;padding:24px;text-align:center}a{color:#ffd21f}</style><div><h1>' +
    (de ? "Sie sind offline" : "You're offline") + "</h1><p>" +
    (de ? "Diese Seite wurde noch nicht gespeichert. Gespeicherte Tools funktionieren weiter:" : "This page hasn't been saved yet. Saved tools keep working:") +
    ' <a href="' + (de ? "/de/" : "/") + '">' + (de ? "zur Startseite" : "go to the home page") + "</a>.</p></div></html>";
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin === self.location.origin) {
    if (url.pathname === "/sw.js") return;
    // Network first; fall back to the saved copy (ignoring ?query) when offline.
    e.respondWith(fetch(req).then(function (res) {
      if (res.ok && res.type === "basic") { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(url.origin + url.pathname, copy); }); }
      return res;
    }).catch(function () {
      return caches.match(url.origin + url.pathname).then(function (hit) {
        if (hit) return hit;
        if (url.pathname.slice(-1) === "/") return caches.match(url.origin + url.pathname + "index.html");
      }).then(function (hit) {
        if (hit) return hit;
        if (req.mode === "navigate") return offlinePage(/^\/de(\/|$)/.test(url.pathname) ? "de" : "en");
        return Response.error();
      });
    }));
    return;
  }
  if (LIB_HOSTS.indexOf(url.hostname) >= 0) {
    // Versioned libraries: cache first.
    e.respondWith(caches.match(req).then(function (hit) {
      return hit || fetch(req).then(function (res) {
        if (res.ok || res.type === "opaque") { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
        return res;
      });
    }));
  }
});
