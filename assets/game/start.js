/* Connects the learning game with the rest of the site: language and day or night are shared, the address follows the language,
   and the game is saved for offline use. Runs before the game's own files in js/. Nothing is sent anywhere. */
(function () {
  'use strict';
  const root = document.documentElement, home = document.querySelector('header .home'), PATH = { en: '/game.html', de: '/de/game.html' };
  const TITLE = { en: 'IT Career: a learning game — GatewardOps', de: 'IT-Laufbahn: ein Lernspiel — GatewardOps' };
  const HOME = { en: ['/', 'GatewardOps home'], de: ['/de/', 'GatewardOps Startseite'] };
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

  /* Language on arrival, like assets/site.js: from inside the site it is the page's language, otherwise the visitor's last choice or the browser's language */
  let shown = root.lang === 'de' ? 'de' : 'en', inside = false, lang = shown;
  try { inside = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (e) {}
  if (!inside && !navigator.webdriver && !/bot|crawl|spider|slurp|lighthouse|headless|preview/i.test(navigator.userAgent || '')) {
    lang = get('gw-lang');
    if (lang !== 'de' && lang !== 'en') lang = /^de\b/i.test((navigator.languages || [])[0] || navigator.language || '') ? 'de' : 'en';
  }
  put('ng-lang', lang);

  /* The game sets the language of the page whenever it draws its header */
  new MutationObserver(() => {
    const l = root.lang === 'de' ? 'de' : 'en';
    if (document.title !== TITLE[l]) document.title = TITLE[l];
    if (l !== shown) { shown = l; history.replaceState(null, '', PATH[l]); }
    home.href = HOME[l][0]; home.setAttribute('aria-label', HOME[l][1]);
  }).observe(root, { attributes: true, attributeFilter: ['lang'] });

  /* Day and night: follows the device and other open tabs until the visitor presses the button, like assets/site.js */
  const device = matchMedia('(prefers-color-scheme: dark)'), saved = () => { const t = get('gw-theme'); return t === 'day' || t === 'night' ? t : null; };
  const paint = t => { if (t) root.dataset.theme = t; document.querySelector('meta[name="theme-color"]').content = root.dataset.theme === 'night' ? '#1b2125' : '#e6eaec'; };
  const follow = () => paint(saved() || (device.matches ? 'night' : 'day'));
  follow();
  device.addEventListener('change', follow);
  addEventListener('storage', e => { if (e.key === 'gw-theme') follow(); });
  addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('header button');
    if (b && b.id === 'lang') put('gw-lang', root.lang);
    if (b && b.id === 'theme') { put('gw-theme', root.dataset.theme); paint(); }
  });

  if ('serviceWorker' in navigator && isSecureContext) addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); });
})();
