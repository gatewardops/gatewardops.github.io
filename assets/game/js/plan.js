/* The floating network plan (in company levels: the handbook) and the yellow note. The button "Plan" is always there, so the player can look something up
   while a page is open. A press on a line puts it on the note, and the note stays on the page. On computers both can be moved, with the mouse or with the arrow keys.
   A press on an address copies it. */
window.Plan = (() => {
  'use strict';
  const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`, PAGE = icon('M6 3h9l4 4v14H6zM9 11h7M9 15h7'), X = icon('M6 6l12 12M18 6L6 18'), PIN = icon('M9 4h6l-1 6 3 3H7l3-3zM12 13v7'), GRIP = icon('M8 7h.01M8 12h.01M8 17h.01M14 7h.01M14 12h.01M14 17h.01'), COPY = icon('M9 9h11v11H9zM5 15H4V4h11v1');
  const button = name => PAGE + `<span>${name}</span>`, grip = (T, what) => `<button class="grip" data-grip="${what}" aria-label="${T.plan.move}" title="${T.plan.move}">${GRIP}</button>`;
  /* What somebody has to type somewhere gets a button that copies it: addresses, masks, names, paths, keys. A short form like .1 copies the whole address, because no field takes less */
  const PARTS = [/<[^>]*>/, /\\\\[\w.-]+(?:\\[\w-]+)+/, /(?:[0-9A-F]{2}-){5}[0-9A-F]{2}/, /[0-9a-f]{4}(?::[0-9a-f]{0,4}){2,7}(?:\/\d+)?/, /\d{1,3}(?:\.\d{1,3}){3}(?:\/\d{1,2})?/, /(?:[\w-]+\.)+(?:internal|example|com)\b/, /\/var(?:\/\w+)+(?:\.\w+)?/, /(?:password|Passwort) \w+(?:-\w+)+/, / \.\d{1,3}\b/], FIND = new RegExp(PARTS.map(p => p.source).join('|'), 'g'), WORD = /^[\w]+(?:-\w+){2,}$/;
  function copyable(T, html) {
    let base = ''; const b = (text, full) => `<button class="cp" data-copy="${full || text}" title="${T.plan.copy}" aria-label="${T.plan.copy}: ${full || text}">${text}${COPY}</button>`;
    if (WORD.test(html)) return b(html);
    return html.replace(FIND, m => {
      if (m[0] === '<') return m; if (m[0] === ' ') return base ? ' ' + b(m.slice(1), base + m.slice(1)) : m;
      const word = m.match(/^(password|Passwort) (.*)/); if (word) return word[1] + ' ' + b(word[2]);
      if (/^\d+\.\d+\.\d+\.\d+/.test(m)) base = m.split('.').slice(0, 3).join('.'); return b(m);
    }).replace(/(<button class="cp"(?:(?!<\/button>)[^])*<\/button>)([):,.;]+)/g, '<span class="nb">$1$2</span>');      // no bracket or comma alone on the next line
  }
  /* true = it is in the clipboard. Older browsers only know the second way */
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* the second way */ }
    const a = document.createElement('textarea'), was = document.activeElement; let ok = false; a.value = text; a.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px'; document.body.append(a); a.select(); try { ok = document.execCommand('copy'); } catch (e) { /* not allowed */ } a.remove(); if (was) was.focus({ preventScroll: true }); return ok;
  }
  /* The window: every line of the plan with a pin, and the glossary below it */
  const html = (T, title, rows, words) => `<div class="planhead">${grip(T, 'win')}<h2 id="planhead">${title}</h2><button data-plan="close" aria-label="${T.plan.close}" title="${T.plan.close}">${X}</button></div>
    <div class="planbody plan" tabindex="-1"><p>${T.plan.how} <button class="plain" data-plan="note" hidden>${T.plan.show}</button></p><table>${rows.map((r, i) => `<tr><th scope="row"><button data-pin="${i}" aria-pressed="false">${PIN}<span>${r[0]}</span></button></th><td>${copyable(T, r[1])}</td></tr>`).join('')}</table>${words}</div>`;
  const note = (T, rows, pins) => `<div class="padhead">${grip(T, 'pad')}<h2 id="padhead">${T.plan.mine}</h2><button data-plan="away" aria-label="${T.plan.away}" title="${T.plan.away}">${X}</button></div><dl tabindex="-1">${pins.map(i => `<div><dt>${rows[i][0]}</dt><dd>${copyable(T, rows[i][1])}</dd></div>`).join('')}</dl>`;

  /* ----- where they are. at = the places the player has chosen, otherwise they stand at the bottom of the side on which nobody types ----- */
  const GAP = 10, fit = (v, max) => Math.max(4, Math.min(max, v)), put = (e, x, y) => { e.style.left = fit(x, document.documentElement.clientWidth - e.offsetWidth - 4) + 'px'; e.style.top = fit(y, innerHeight - e.offsetHeight - 4) + 'px'; };
  function place(win, pad, area, at) {
    if (!area) { for (const e of [win, pad]) e.removeAttribute('style'); return; }
    if (!pad.hidden) { if (at.pad) put(pad, ...at.pad); else put(pad, area.left + GAP, area.bottom - pad.offsetHeight - GAP); }
    if (win.hidden) return; if (at.win) { put(win, ...at.win); return; }
    const x = area.right - win.offsetWidth - GAP, y = area.bottom - win.offsetHeight - GAP, above = y - pad.offsetHeight - GAP;      // above the note if there is no room beside it. If there is none at all, on top of it: the lines of the note are marked in the plan, too
    put(win, x, !pad.hidden && !at.pad && x < area.left + pad.offsetWidth + 2 * GAP && above > area.top - 60 ? above : y);
  }
  /* Moving: tell(what, [x, y]) is called at the end */
  function movable(e, what, can, tell) {
    let from = null; const now = () => { const r = e.getBoundingClientRect(); return [r.left, r.top]; };
    e.addEventListener('pointerdown', d => { if (!can() || d.button || !d.target.closest('.planhead, .padhead') || d.target.closest('button:not(.grip)')) return; const [x, y] = now(); from = [d.clientX - x, d.clientY - y]; e.setPointerCapture(d.pointerId); d.preventDefault(); });
    e.addEventListener('pointermove', d => { if (from) put(e, d.clientX - from[0], d.clientY - from[1]); });
    for (const end of ['pointerup', 'pointercancel']) e.addEventListener(end, () => { if (from) { from = null; tell(what, now()); } });
    e.addEventListener('keydown', k => { const by = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[k.key]; if (!by || !can() || !k.target.closest('.grip')) return; k.preventDefault(); const [x, y] = now(); put(e, x + by[0], y + by[1]); tell(what, now()); });
  }
  return { button, html, note, place, movable, copy, copyable };
})();
