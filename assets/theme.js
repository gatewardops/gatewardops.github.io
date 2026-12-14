/* Colour theme switcher: adds a button to the header and remembers the choice in this browser (localStorage, no cookies). Default: Signal Coral. */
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
