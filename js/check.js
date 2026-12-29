/* A short list to check the game on a real phone or another device. It opens with #phone at the end of the address, so players don't stumble over it.
   What is ticked stays in this browser (ng-check). Nothing is sent: the facts about the device are there for a screenshot. */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, T = node ? require('./skill-texts.js') : root.Texts;
  /* level = where to try it */
  const ITEMS = [{ id: 'cable', level: 't1' }, { id: 'type', level: 'k1' }, { id: 'sound' }, { id: 'turn' }, { id: 'read' }, { id: 'back' }], HASH = '#phone';
  const clean = list => Array.isArray(list) ? ITEMS.map(x => x.id).filter(id => list.includes(id)) : [], toggle = (list, id) => clean(list.includes(id) ? list.filter(x => x !== id) : [...list, id]);
  /* The name of the browser as it stands in its own text. The order counts: Edge and Samsung also call themselves Chrome, and all of them Safari */
  const NAMES = [['Edge', /Edg(?:A|iOS)?\/(\d+)/], ['Samsung Internet', /SamsungBrowser\/(\d+)/], ['Opera', /(?:OPR|OPT)\/(\d+)/], ['Firefox', /(?:Firefox|FxiOS)\/(\d+)/], ['Chrome', /(?:Chrome|CriOS)\/(\d+)/], ['Safari', /Version\/(\d+)[.\d]* (?:Mobile\/\w+ )?Safari\//]];
  const browser = ua => { for (const [name, re] of NAMES) { const m = re.exec(ua); if (m) return [name, m[1]]; } return null; };
  /* An iPad calls itself a Mac, but no Mac has a touch screen */
  const system = (ua, touch) => /iPhone|iPod/.test(ua) ? 'iPhone' : /iPad/.test(ua) || (/Macintosh/.test(ua) && touch > 1) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Macintosh/.test(ua) ? 'Mac' : /CrOS/.test(ua) ? 'ChromeOS' : /Linux/.test(ua) ? 'Linux' : '';
  /* Safari deletes what a website has saved after seven days of use without a visit, see webkit.org/tracking-prevention */
  const forgets = ua => { const b = browser(ua); return !!b && b[0] === 'Safari'; };

  T.en.check = {
    title: '5 minutes on your phone', sub: 'Tick what works. If something doesn’t fit, take a screenshot of it and one of this page.', count: (n, all) => `${n} of ${all} checked`, open: 'Open', play: 'Play the sound', back: 'Back to the levels', device: 'This device',
    item: { cable: 'Plug in a cable with your finger', type: 'Type a command, the keyboard covers nothing', sound: 'Hear the sound when a level is solved', turn: 'Turn the phone sideways', read: 'Read everything without zooming', back: 'Close and reopen: the progress is still there' },
    fact: { browser: 'Browser', system: 'System', size: 'Window', touch: 'Touch screen', sound: 'Sound', saving: 'Saving' }, yes: 'Yes', no: 'No', on: 'On', off: 'Off', works: 'Works', fails: 'Doesn’t work', unknown: 'Unknown', all: 'Everything fits on this device.'
  };
  T.de.check = {
    title: '5 Minuten auf Ihrem Handy', sub: 'Haken Sie ab, was klappt. Wenn etwas nicht passt, machen Sie davon einen Screenshot und einen von dieser Seite.', count: (n, all) => `${n} von ${all} geprüft`, open: 'Öffnen', play: 'Ton abspielen', back: 'Zurück zu den Leveln', device: 'Dieses Gerät',
    item: { cable: 'Ein Kabel mit dem Finger einstecken', type: 'Einen Befehl tippen, die Tastatur verdeckt nichts', sound: 'Den Ton hören, wenn ein Level gelöst ist', turn: 'Das Handy quer halten', read: 'Alles lesen, ohne zu zoomen', back: 'Schließen und wieder öffnen: Der Fortschritt ist noch da' },
    fact: { browser: 'Browser', system: 'System', size: 'Fenster', touch: 'Touchscreen', sound: 'Ton', saving: 'Speichern' }, yes: 'Ja', no: 'Nein', on: 'An', off: 'Aus', works: 'Klappt', fails: 'Klappt nicht', unknown: 'Unbekannt', all: 'Auf diesem Gerät passt alles.'
  };
  T.en.keep.safari = 'If you use Safari for seven days without playing, Safari deletes your progress. A file keeps it safe.';
  T.de.keep.safari = 'Wenn Sie Safari sieben Tage lang benutzen, ohne zu spielen, löscht Safari Ihren Fortschritt. In einer Datei bleibt er erhalten.';

  /* d = { ua, touch, width, height, sound, saving }, where = name of a level */
  function html(t, list, d, where) {
    const K = t.check, b = browser(d.ua), facts = [['browser', b ? b.join(' ') : K.unknown], ['system', system(d.ua, d.touch) || K.unknown], ['size', `${d.width} × ${d.height}`], ['touch', d.touch ? K.yes : K.no], ['sound', d.sound ? K.on : K.off], ['saving', d.saving ? K.works : K.fails]];
    return `<div class="asking checks"><div class="askhead"><div><h2 tabindex="-1">${K.title}</h2><p class="sub">${K.sub}</p></div><div class="row"><button data-do="menu">${K.back}</button></div></div><div class="cols"><section class="box"><h3 id="checked" role="status">${list.length === ITEMS.length ? K.all : K.count(list.length, ITEMS.length)}</h3><ul>` +
      ITEMS.map(x => `<li><label><input type="checkbox" data-check="${x.id}" ${list.includes(x.id) ? 'checked' : ''}><span>${K.item[x.id]}</span></label>${x.level ? `<button data-play="${x.level}" aria-label="${K.open}: ${where(x.level)}">${K.open}</button>` : x.id === 'sound' ? `<button data-hear="win">${K.play}</button>` : ''}</li>`).join('') +
      `</ul></section><section class="box"><h3>${K.device}</h3><dl class="facts">${facts.map(([k, v]) => `<dt>${K.fact[k]}</dt><dd>${v}</dd>`).join('')}</dl></section></div></div>`;
  }
  const Check = { ITEMS, HASH, clean, toggle, browser, system, forgets, html };
  if (node) module.exports = Check; else root.Check = Check;
})(typeof globalThis !== 'undefined' ? globalThis : this);
