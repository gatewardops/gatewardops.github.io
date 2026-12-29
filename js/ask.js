/* Interview training: 60 questions that are really asked for IT support jobs, with the points of a good answer (ask-en.js, ask-de.js).
   A round has ten questions. The player says the answer out loud, compares it and judges it: 2 = I knew it, 1 = partly, 0 = not yet. "Not yet" comes back once at the end of the round.
   state = { seen: { name: [judgement, day] }, round: null or { list, at, res, open } }. res is one digit per answer. All functions return new data and change nothing. */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, T = node ? require('./skill-texts.js') : root.Texts, SOURCE = { en: node ? require('./ask-en.js') : root.AskEN, de: node ? require('./ask-de.js') : root.AskDE };
  const SIZE = 10, WEAK = 5, SAME = 3, TOPICS = {
    me: 'intro why angry unknown two mistake', help: 'pcdead slow print login note sla itil lines callback', hw: 'beep ssd inside ram bitlocker', net: 'web osi tcp dhcp apipa dns gateway mask nat switch vlan ports noname wifi loop vpn',
    win: 'ad ougroup gpo rights dc2 service event ps backup raid vm time updates linux', cloud: 'models mfa sharedbox leaver teamsgone', sec: 'phish ransom least gdpr stolen' };
  /* the level in which the player does what the question is about */
  const LEVEL = { angry: 'c5', two: 'c8', pcdead: 'h1', slow: 'c6', print: 'l12', login: 'l11', note: 'c2', sla: 'l20', itil: 'c11', callback: 'm3', beep: 'h2', ssd: 'h8', inside: 'h4', ram: 'h6', bitlocker: 'l16', web: 't3', osi: 't1', tcp: 't6', dhcp: 'n2', apipa: 'n8', dns: 'l22', gateway: 't2', mask: 't4', nat: 'n14', switch: 't10', vlan: 't7',
    ports: 'k7', noname: 'n5', wifi: 't5', loop: 'n7', vpn: 't8', ad: 'l14', ougroup: 'l18', gpo: 'l25', rights: 'l24', dc2: 'l41', service: 'l26', event: 'c12', ps: 'k1', backup: 'l32', raid: 'l31', vm: 'l33', time: 'l15', updates: 'l34', linux: 'l36', models: 'l43', mfa: 'm1', sharedbox: 'm3', leaver: 'm8', teamsgone: 'm6', phish: 'l19', ransom: 'l40', least: 'l28', stolen: 'm9' };
  const ALL = Object.entries(TOPICS).flatMap(([topic, names]) => names.split(' ').map(id => ({ id, topic, level: LEVEL[id] || '' }))), byId = Object.fromEntries(ALL.map(q => [q.id, q])), has = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
  const read = text => Object.fromEntries(text.trim().split('\n').map(l => { const [id, q, points, next, answer] = l.split('|').map(x => x.trim()); return [id, { q, points: points.split('~').map(x => x.trim()), next, answer }]; })), BOOK = { en: read(SOURCE.en), de: read(SOURCE.de) };
  const text = (lang, id) => BOOK[lang][id], empty = () => ({ seen: {}, round: null }), isDay = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s);

  /* From the browser or from a file: only known questions and plain judgements */
  function clean(o) {
    if (!o || typeof o !== 'object') return null; const out = empty(), r = o.round;
    for (const { id } of ALL) if (has(o.seen, id) && Array.isArray(o.seen[id]) && [0, 1, 2].includes(o.seen[id][0]) && isDay(o.seen[id][1])) out.seen[id] = [o.seen[id][0], o.seen[id][1]];
    if (r && Array.isArray(r.list) && r.list.length >= SIZE && r.list.length <= 2 * SIZE && r.list.every(id => has(byId, id)) && typeof r.res === 'string' && /^[012]*$/.test(r.res) && Number.isInteger(r.at) && r.at >= 0 && r.at < r.list.length && [r.at, r.at + 1].includes(r.res.length)) out.round = { list: r.list.slice(), at: r.at, res: r.res, open: !!r.open || r.res.length > r.at };
    return out;
  }
  /* What was hard comes first, then something new, then what the player already knew, the oldest first. A round starts with the person, like a real interview */
  function pick(state) {
    const old = r => ALL.filter(q => state.seen[q.id] && r.includes(state.seen[q.id][0])).sort((a, b) => state.seen[a.id][1] < state.seen[b.id][1] ? -1 : state.seen[a.id][1] > state.seen[b.id][1] ? 1 : state.seen[a.id][0] - state.seen[b.id][0]);
    const out = [], count = {}, take = (list, max, same) => { for (const q of list) { if (out.length >= SIZE || max < 1) break; if (out.includes(q) || (same && (count[q.topic] || 0) >= SAME)) continue; out.push(q); count[q.topic] = (count[q.topic] || 0) + 1; max--; } };
    /* new ones: one of every topic in turn, so that every round is mixed */
    const fresh = ALL.filter(q => !state.seen[q.id]), rows = Object.keys(TOPICS).map(t => fresh.filter(q => q.topic === t)), mixed = []; for (let i = 0; i < ALL.length; i++) for (const r of rows) if (r[i]) mixed.push(r[i]);
    take(old([0, 1]), WEAK, true); take(mixed, SIZE, true); take(mixed, SIZE); take(old([0, 1]), SIZE); take(old([2]), SIZE);
    return out.sort((a, b) => (a.topic === 'me' ? 0 : 1) - (b.topic === 'me' ? 0 : 1)).map(q => q.id);
  }
  const start = state => ({ ...state, round: { list: pick(state), at: 0, res: '', open: false } }), show = state => ({ ...state, round: { ...state.round, open: true } });
  const again = round => round.at >= SIZE, rated = round => round.res.length > round.at ? +round.res[round.at] : null, now = round => byId[round.list[round.at]];
  /* The judgement can be changed until the next question. The second try in the same round counts "partly" at most: the answer is still in the head */
  function rate(state, r, day) {
    const round = state.round; if (!round || !round.open || ![0, 1, 2].includes(r)) return state; const id = round.list[round.at], list = round.list.slice(0, again(round) ? undefined : round.list.length);
    if (!again(round)) { const at = list.indexOf(id, SIZE); if (r === 0 && at < 0) list.push(id); else if (r !== 0 && at >= 0) list.splice(at, 1); }
    return { seen: { ...state.seen, [id]: [again(round) ? Math.min(r, 1) : r, day] }, round: { ...round, list, res: round.res.slice(0, round.at) + r } };
  }
  /* the next question, or the end of the round: then round is null and result tells how it went */
  function next(state) {
    const round = state.round; if (!round || rated(round) === null) return { state, result: null };
    if (round.at + 1 < round.list.length) return { state: { ...state, round: { ...round, at: round.at + 1, open: false } }, result: null };
    return { state: { ...state, round: null }, result: { list: round.list.slice(0, SIZE).map((id, i) => [id, +round.res[i]]) } };
  }
  const known = state => ALL.filter(q => state.seen[q.id] && state.seen[q.id][0] === 2).length, count = (result, r) => result.list.filter(x => x[1] === r).length;
  /* two devices: the newer judgement of each question counts */
  function merge(mine, theirs) { const seen = { ...mine.seen }; for (const id in theirs.seen) if (!seen[id] || theirs.seen[id][1] > seen[id][1]) seen[id] = theirs.seen[id]; return { seen, round: mine.round }; }
  const pack = state => ({ seen: state.seen, round: null });

  T.en.asking = {
    title: 'Interview training', tag: 'Training', sub: n => `${n} questions that are asked for IT support jobs, ten in each round. You say the answer out loud, then you compare.`, known: (n, all) => `${n} of ${all} known`, start: 'Start', on: 'Go on', drop: 'Start a new round',
    at: (n, all) => `${n} of ${all}`, once: 'Once more', out: 'Say your answer out loud first. Then compare.', compare: 'Compare', good: 'A good answer', how: 'How did it go?', rate: ['Not yet, ask me again', 'Partly', 'I knew it'], also: 'They may also ask', short: 'Short answer',
    game: 'Try it in the game', level: n => `${n} is about exactly this.`, open: 'Open', next: 'Next question', last: 'See the result', topic: { me: 'About you', help: 'Helpdesk', hw: 'Hardware', net: 'Network', win: 'Windows and servers', cloud: 'Cloud', sec: 'Security' },
    done: 'Round finished', result: (k, p, n) => `${k} known, ${p} partly, ${n} not yet.`, better: 'What you should look at again', all: 'You knew all ten. Take the next round.', more: 'Ten more questions', back: 'Back to the levels', state: ['not yet', 'partly', 'known'], tip: 'What was hard comes back in the next round.' };
  T.de.asking = {
    title: 'Vorstellungsgespräch üben', tag: 'Übung', sub: n => `${n} Fragen, die für Stellen im IT-Support gestellt werden, zehn in jeder Runde. Sie sagen die Antwort laut, dann vergleichen Sie.`, known: (n, all) => `${n} von ${all} gewusst`, start: 'Starten', on: 'Fortsetzen', drop: 'Neue Runde beginnen',
    at: (n, all) => `${n} von ${all}`, once: 'Noch einmal', out: 'Sagen Sie Ihre Antwort zuerst laut. Dann vergleichen Sie.', compare: 'Vergleichen', good: 'Eine gute Antwort', how: 'Wie lief es?', rate: ['Noch nicht, noch einmal fragen', 'Teilweise', 'Gewusst'], also: 'Das kommt vielleicht danach', short: 'Kurze Antwort',
    game: 'Im Spiel ausprobieren', level: n => `Genau darum geht es in ${n}.`, open: 'Öffnen', next: 'Nächste Frage', last: 'Ergebnis ansehen', topic: { me: 'Über Sie', help: 'Helpdesk', hw: 'Hardware', net: 'Netzwerk', win: 'Windows und Server', cloud: 'Cloud', sec: 'Sicherheit' },
    done: 'Runde geschafft', result: (k, p, n) => `${k} gewusst, ${p} teilweise, ${n} noch nicht.`, better: 'Das sollten Sie noch einmal ansehen', all: 'Sie haben alle zehn gewusst. Nehmen Sie die nächste Runde.', more: 'Zehn weitere Fragen', back: 'Zurück zu den Leveln', state: ['noch nicht', 'teilweise', 'gewusst'], tip: 'Was schwer war, kommt in der nächsten Runde wieder.' };

  /* ===== The page. where(level) gives the name of a level ===== */
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'), strong = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>'), point = s => strong(s).replace(/^((?:\S+ ){0,1}[^\s:]+:) /, (m, a) => a.length < 18 ? `<b>${a}</b> ` : m), game = (K, q, where) => q.level ? `<section class="box"><h3>${K.game}</h3><p class="try"><span>${K.level(where(q.level))}</span><button data-play="${q.level}" aria-label="${K.open}: ${where(q.level)}">${K.open}</button></p></section>` : '';
  function html(t, lang, state, where) {
    const K = t.asking, r = state.round, q = now(r), x = text(lang, q.id), mark = rated(r);
    return `<div class="asking"><div class="askhead"><div><p class="where"><span class="tag">${again(r) ? K.once : K.at(r.at + 1, SIZE)}</span> <span class="dim">${K.topic[q.topic]}</span></p><h2 tabindex="-1">${strong(x.q)}</h2><p class="sub">${K.out}</p></div>${r.open ? `<button class="main" data-train="next" ${mark === null ? 'disabled' : ''}>${r.at + 1 < r.list.length ? K.next : K.last}</button>` : `<button class="main" data-train="show">${K.compare}</button>`}</div>` +
      (!r.open ? '' : `<div class="cols"><section class="box"><h3 tabindex="-1" id="good">${K.good}</h3><ol>${x.points.map(p => `<li><span>${point(p)}</span></li>`).join('')}</ol></section><div class="side"><section class="box"><h3>${K.how}</h3><div class="rates" role="group" aria-label="${K.how}">${[2, 1, 0].map(n => `<button data-rate="${n}" class="r${n}" aria-pressed="${mark === n}">${K.rate[n]}</button>`).join('')}</div></section>` +
        `<section class="box"><h3>${K.also}</h3><p>${lang === 'de' ? '„' : '“'}${strong(x.next)}${lang === 'de' ? '“' : '”'}</p><details><summary>${K.short}</summary><p>${strong(x.answer)}</p></details></section>${game(K, q, where)}</div></div>`) + '</div>';
  }
  function resultHtml(t, lang, result, where) {
    const K = t.asking, weak = result.list.filter(x => x[1] < 2).sort((a, b) => a[1] - b[1]);
    return `<div class="asking"><div class="askhead"><div><h2 tabindex="-1">${K.done}</h2><p class="sub">${K.result(count(result, 2), count(result, 1), count(result, 0))}${weak.length ? ' ' + K.tip : ''}</p></div><div class="row"><button data-do="menu">${K.back}</button><button class="main" data-train="start">${K.more}</button></div></div><section class="box"><h3>${weak.length ? K.better : K.all}</h3>` +
      (weak.length ? `<ul>${weak.map(([id, r]) => { const q = byId[id]; return `<li><div><b>${strong(text(lang, id).q)}</b><small>${K.state[r]}${q.level ? ', ' + where(q.level) : ''}</small></div>${q.level ? `<button data-play="${q.level}" aria-label="${K.open}: ${where(q.level)}">${K.open}</button>` : ''}</li>`; }).join('')}</ul>` : '') + '</section></div>';
  }
  const Ask = { ALL, TOPICS, SIZE, text, empty, clean, pick, start, show, rate, next, now, rated, again, known, count, merge, pack, html, resultHtml };
  if (node) module.exports = Ask; else root.Ask = Ask;
})(typeof globalThis !== 'undefined' ? globalThis : this);
