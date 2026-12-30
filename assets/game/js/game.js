/* Holds the state, draws the page and reacts to the player. All network answers come from net.js, the tickets from kit.js, levels-*.js and project.js.
   Company levels (L.sys) play in a company with servers: answers from sys.js, tools from console.js, everything around them from desk.js.
   The project with the domain (project-ad.js) has both sides: S.part says which one is open, and L is the level as seen from this side. F() is always the whole level. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); return true; } catch (e) { return null; } };
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), wide = matchMedia('(min-width: 1051px)'), wait = ms => new Promise(r => setTimeout(r, ms));
  const VIEWS = ['room', 'bench', 'pc', 'dev', 'help'], Levels = Kit.levels, num = l => l.n || 0, Path = Order.path, GROUPS = { ...SysLevels.groups, nw: NwKinds.list }, root = document.documentElement;
  const roomBox = $('#room'), tool = $('#tool');
  let lang = store('ng-lang') || ((navigator.language || '').startsWith('de') ? 'de' : 'en'), T = Texts[lang];
  let S = null, L = null;                       // the running ticket: its state and its description
  let exam = store('ng-exam') === 'on', talks = store('ng-talk') !== 'off';   // for tickets that are started from now on
  Sound.on = store('ng-sound') !== 'off';
  let solved = {}; try { solved = JSON.parse(store('ng-solved')) || {}; } catch (e) {}
  /* Weak spots, practice and repetition, see skill.js */
  const today = () => Keep.day(new Date()), keepSkill = () => store('ng-skill', JSON.stringify(skill));
  let skill = null, allTopics = false; try { skill = Skill.clean(JSON.parse(store('ng-skill'))); } catch (e) {} skill = skill || Skill.seed(solved, today());

  /* Interview training, see ask.js. asking = the menu shows a question, asked = the result of the round that has just ended */
  let learned = null, asking = false, asked = null; try { learned = Ask.clean(JSON.parse(store('ng-ask'))); } catch (e) {} learned = learned || Ask.empty();

  /* The list for phones, see check.js. It stays open as long as #phone is in the address */
  let checking = false, checked = []; try { checked = Check.clean(JSON.parse(store('ng-check'))); } catch (e) {}
  const checkHtml = () => Check.html(T, checked, { ua: navigator.userAgent, touch: navigator.maxTouchPoints || 0, width: innerWidth, height: innerHeight, sound: Sound.on, saving: !!canSave }, levelName);

  /* ===== Running tickets are kept in the browser. Raise SAVE when a world changes, then older ones are dropped ===== */
  const SAVE = 2, running = {};
  try { const old = JSON.parse(store('ng-running')); if (old && old.v === SAVE) for (const l of [...Levels, { id: 'rnd' }, { id: 'day' }]) if (old.keep[l.id] && (l.id !== 'day' || (Skill.running(skill) && skill.set.list[skill.set.at].join() === String(old.keep.day.item)))) running[l.id] = { ...old.keep[l.id], since: 0, hand: null, note: null, run: 0, back: true }; } catch (e) {}
  let rnd = null; const levelOf = id => id === 'day' ? dayLevel() : id !== 'rnd' ? Levels.find(l => l.id === id) : rnd = rnd && rnd.seed === running.rnd.seed && rnd.rank === running.rnd.rank ? rnd : SysLevels.random(running.rnd.seed, running.rnd.rank);
  function dayLevel() { const l = Skill.ticket(running.day.item); if (!l.sys) NetKinds.write(l); return l; }
  let canSave = store('ng-test', '1'), timer = 0;
  function tick() { const n = Date.now(); if (S && S.since) { S.used += (n - S.since) / 1000; S.since = n; } }
  function save() { clearTimeout(timer); timer = 0; tick(); const keep = {}; for (const id in running) if (running[id] && !running[id].won) keep[id] = running[id]; canSave = store('ng-running', JSON.stringify({ v: SAVE, keep })); }
  const live = () => !!S && (!!S.since || talking());   // a ticket is open. During the call its clock stands still, but it is saved, too
  const soon = () => { timer = timer || setTimeout(save, 400); };   // also while somebody keeps clicking

  /* ===== State of one ticket ===== */
  function fresh(level) { const s = begin(level), t = talks && level.id !== 'day' ? Talk.begin(level, Date.now() % 9973, !!solved[level.id]) : null; if (t) s.talk = t; return s; }
  const talking = () => !!S && !!((S.talk && S.talk.open) || (S.report && S.report.open));       // the call or the ticket note covers the game
  function begin(level) {
    const order = Net.T568B.slice();
    do order.sort(() => Math.random() - .5); while (order.join() === Net.T568B.join());
    const more = level.ad ? { part: 'net', need: null, ui: { tool: level.ad.tools[0] }, term: { ps: [], sh: [] }, hist: [], closed: [] } : {};
    if (level.sys) return { id: level.id, exam, w: level.world(), view: two() ? 'room' : 'calls', side: 'calls', host: level.pcs[0], need: null, ui: { tool: level.tools[0] }, term: { ps: [], sh: [] }, hist: [], closed: [], seed: level.seed, rank: level.rank, help: {}, open: null, hints: 0, solutions: 0, used: 0, since: 0, sel: null, won: null, run: 0, note: null };
    return { id: level.id, exam, app: 'web', w: level.world(), view: 'room', side: 'pc', host: level.pcs[0], ...more, pcs: {}, dev: null, hand: null, slots: Array(8).fill(null), order, help: {}, open: null, hints: 0, solutions: 0, plugs: 0, used: 0, since: 0, sel: null, won: null, run: 0, note: null };
  }
  const F = () => L.full || L, W = () => L.full ? S.w.ad : S.w, nic = () => W().hosts[S.host].ifs[0], bench = () => W().cables[L.repair], textOf = l => l.sys ? Desk.texts(T, l) : T.tickets[l.id], X = () => textOf(L), together = fn => Net.together(W(), fn);
  const P = () => S.pcs[S.host] = S.pcs[S.host] || { term: [], hist: [], page: null, url: (Net.goals(W(), S.host).find(g => g.name) || { name: 'www.example.com' }).name, printed: null };
  const several = () => L.pcs.length > 1, floor = () => L.scene === 'floor', port0 = pc => W().hosts[pc].ifs[0].port, radio = pc => W().ports[port0(pc)].kind === 'radio';
  const nameOf = d => L.sys ? Desk.name(T, d) : T.dev[d] || (/^p\d+$/.test(d) ? 'PC ' + +d.slice(1) : d);
  const portName = p => { const [d, n] = p.split('.'); return typeof T.port[d] === 'function' ? T.port[d](n) : T.port[d] || nameOf(d); };
  const say = text => { $('#say').textContent = text; };
  const greet = () => { say(S.back ? T.say.restored : silent() ? T.sys.rule.silentStart : L.sys ? T.sys.say.start : T.say.start); S.back = false; };
  const two = () => wide.matches;                                                     // room and tools side by side
  const views = () => L.sys ? ['room', 'calls', 'help'].filter(v => (v !== 'room' || !two()) && (v !== 'help' || !S.exam)) : VIEWS.filter(v => (v !== 'room' || !two()) && (v !== 'bench' || L.repair) && (v !== 'dev' || L.admin) && (v !== 'help' || !S.exam));
  const view = () => two() && S.view === 'room' ? S.side : S.view;                    // what the tool pane shows
  /* On the side of the servers, six people speak for all, plus the one who was looked at last. On the side of the network, only the network counts */
  const speakers = () => L.full && W().pcs[S.host] && !L.pcs.includes(S.host) ? { ...L, pcs: [...L.pcs, S.host] } : L, lanOnly = all => all.map(x => { const tests = x.tests.filter(t => !['signin', 'share'].includes(t.id)); return { pc: x.pc, tests, ok: tests.every(t => t.ok) }; });
  const works = () => L.sys ? SysLevels.works(speakers(), W()) : L.ad ? lanOnly(Kit.works(L, W())) : Kit.works(L, W()), gaps = () => L.sys ? SysLevels.gaps(L, W()) : Kit.gaps(L, W());
  const here = s => !s.here || s.here(S.w), step = () => F().steps.find(s => here(s) && !s.done(S.w)) || null, silent = () => L.special === 'silent';
  const clock = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');

  /* Draw a part again without losing the keyboard position */
  function keep(draw) {
    const e = document.activeElement, k = e && e.dataset && Object.keys(e.dataset)[0], q = k && `body [data-${k}="${e.dataset[k].replace(/["\\]/g, '\\$&')}"]`, tools = !!e && !!e.closest('.work');
    draw(); if (q && document.activeElement !== e) { const x = $(q) || (tools && $('.work')); if (x) x.focus({ preventScroll: true }); }
  }

  /* ===== Header and menu ===== */
  function renderHeader() {
    root.lang = lang; document.title = T.title;
    document.querySelectorAll('[data-t]').forEach(e => { e.textContent = T[e.dataset.t]; });
    $('#tomenu').textContent = T.sys.menu.title; $('#tomenu').hidden = !asking && !checking && (!S || $('#game').hidden); $('#lang').textContent = T.lang;
    for (const [id, text] of [['#theme', T.theme], ['#sound', T.sound]]) { $(id).setAttribute('aria-label', text); $(id).title = text; }
    $('#sound').setAttribute('aria-pressed', Sound.on);
  }
  /* Stars: solved, without solutions, without hints */
  const stars = b => !b ? 0 : b.solutions ? 1 : b.hints ? 2 : 3, starRow = b => `<span class="stars" role="img" aria-label="${T.sys.menu.stars(stars(b))}">${[1, 2, 3].map(n => `<i class="${n <= stars(b) ? 'on' : ''}">${n <= stars(b) ? '★' : '☆'}</i>`).join('')}</span>`;
  const nextLevel = () => Path.find(l => running[l.id] && !running[l.id].won && !solved[l.id]) || Path.find(l => !solved[l.id]);
  let wordsOpen = false; const chapterOpen = {};
  const levelName = id => { const l = levelOf(id), N = T.sys.menu; return num(l) ? N.level + ' ' + num(l) : N[l.grade + 'Name'] + ' ' + l.gn; };
  function renderMenu() {
    if (checking) { $('#menu').innerHTML = checkHtml(); return; }
    if (asking) { $('#menu').innerHTML = asked ? Ask.resultHtml(T, lang, asked, levelName) : Ask.html(T, lang, learned, levelName); return; }
    const M = T.menu, N = T.sys.menu, done = Path.filter(l => solved[l.id]).length, next = nextLevel(), level = Math.floor(done / 10), at = next ? Math.floor((num(next) - 1) / 10) : 0;
    const card = l => {
      const t = textOf(l), b = solved[l.id], run = running[l.id] && !running[l.id].won, n = num(l);
      return `<li class="${n && n % 10 === 0 ? 'special' : ''}"><b class="tag">${n ? N.level + ' ' + n : l.gn ? N[l.grade + 'Tag'](l.gn) : N.bonus}</b><div><h4>${t.title}${n && n % 10 === 0 ? ` <small>${N.special}: ${T.sys.rule.kind[l.special || 'cut']}</small>` : ''}</h4><p>${t.topics}</p></div><p class="state ${b ? 'done' : ''}">${b ? starRow(b) + ' ' + M.best(clock(b.time), b.hints, b.solutions) : run ? M.running + (running[l.id].exam ? ', ' + M.examTag : '') : `${N.area[l.area]}, ${l.grade === 'project' || (l.gn && l.steps.every(s => s.strict)) ? M.steps(l.steps.length) : M.faults(l.steps.length)}`}${b && b.exam ? `<br>✓ ${M.passed(clock(b.exam))}` : ''}${Talk.badge(T, b) ? `<br>✓ ${Talk.badge(T, b)}` : ''}${b && b.medal ? `<br>★ ${T.sys.only.got}` : ''}</p>` +
        `<div class="go"><button class="${run || !b ? 'main' : ''}" data-play="${l.id}">${run ? M.resume : b ? M.again : M.start}</button>${run ? `<button class="plain" data-over="${l.id}">${M.drop}</button>` : ''}</div></li>`;
    };
    const chapter = c => { const list = Path.filter(l => Math.floor((num(l) - 1) / 10) === c); return `<details class="chapter" data-chapter="${c}" ${(c in chapterOpen ? chapterOpen[c] : c === at) ? 'open' : ''}><summary><h3>${N.grade[c]}</h3><i>${list.filter(l => solved[l.id]).length}/${list.length}</i></summary><ol class="tickets">${list.map(card).join('')}</ol></details>`; };
    const live = running.rnd && !running.rnd.won, go = next && running[next.id] && !running[next.id].won;
    $('#menu').innerHTML = `<div class="top"><div><h2>${N.title}</h2><p class="sub">${N.sub}<br>${canSave ? M.saved : ''}</p></div><div class="options"><label class="exam"><input type="checkbox" id="exam" ${exam ? 'checked' : ''}><span><b>${M.exam}</b><small>${M.examSub}</small></span></label><label class="exam"><input type="checkbox" id="talks" ${talks ? 'checked' : ''}><span><b>${T.talk.on}</b><small>${T.talk.onSub}</small></span></label></div></div>` +
      `<div class="career"><div class="rank"><small>${N.rank}</small><b>${N.ranks[level]}</b><div class="meter"><i style="width:${done / Path.length * 100}%"></i></div><small>${N.count(done, Path.length)}${level < N.ranks.length - 1 ? ', ' + N.toRank(10 - done % 10, N.ranks[level + 1]) : ''}. ${N.starSub}</small></div>` +
      `<div class="next">${next ? `<small>${N.next}</small><b>${num(next)} ${textOf(next).title}</b><p>${textOf(next).topics}</p><button class="main" data-play="${next.id}">${go ? M.resume : M.start}</button>` : `<p>${N.all}</p>`}</div></div>` +
      `<section class="skills" id="skills">${skillHtml()}</section>` + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(chapter).join('') +
      Object.keys(GROUPS).map(g => `<details class="chapter" data-chapter="${g}" ${chapterOpen[g] ? 'open' : ''}><summary><h3>${N.grade[g]}</h3><i>${GROUPS[g].filter(l => solved[l.id]).length}/${GROUPS[g].length}</i></summary><p class="dim">${N[g + 'Sub']}</p><ol class="tickets">${GROUPS[g].map(card).join('')}</ol></details>`).join('') + `<h3>${N.grade.extra}</h3><ol class="tickets">${Levels.filter(l => l.grade === 'project').map(card).join('')}` +
      `<li><b class="tag">${N.bonus}</b><div><h4>${N.random}</h4><p>${N.randomSub}</p></div><div class="levels" role="group" aria-label="${N.random}">${N.randomLevel.map((n, i) => `<button data-random="${i}">${n}</button>`).join('')}${live ? `<button class="main" data-play="rnd">${M.resume}</button>` : ''}</div></li>${askRow()}</ol><section class="keep" id="keep">${keepHtml()}</section>` + Desk.words(T, wordsOpen);
  }
  function askRow() {
    const A = T.asking, on = !!learned.round, n = Ask.known(learned), seen = Object.keys(learned.seen).length;
    return `<li><b class="tag">${A.tag}</b><div><h4>${A.title}</h4><p>${A.sub(Ask.ALL.length)}</p></div><p class="state ${n ? 'done' : ''}">${seen ? A.known(n, Ask.ALL.length) : ''}</p><div class="go"><button class="${on || !seen ? 'main' : ''}" data-train="${on ? 'on' : 'start'}" aria-label="${on ? A.on : A.start}: ${A.title}">${on ? A.on : A.start}</button>${on ? `<button class="plain" data-train="start">${A.drop}</button>` : ''}</div></li>`;
  }
  /* The page of the interview training. After every click the keyboard goes on where the reading goes on */
  function train(k) {
    if (k === 'start') { learned = Ask.start(learned); asked = null; } else if (k === 'show') learned = Ask.show(learned); else if (k === 'next') { const r = Ask.next(learned); learned = r.state; asked = r.result; }
    store('ng-ask', JSON.stringify(learned)); asking = true; renderHeader(); renderMenu(); if (k !== 'show') scrollTo(0, 0); $(k === 'show' ? '#good' : '.askhead h2').focus({ preventScroll: k !== 'show' });
  }
  function rate(n) { learned = Ask.rate(learned, +n, today()); store('ng-ask', JSON.stringify(learned)); Sound.play('plug'); keep(renderMenu); }
  function skillHtml() {
    const K = T.skill, list = Skill.list(skill); if (!list.length) return '';
    const day = today(), can = Skill.pool(solved), few = 5, names = l => l.map(t => `<b>${K.topic[t]}</b>`).join(` ${K.and} `), set = skill.set, on = Skill.running(skill), now = Skill.today(skill, solved), r = Skill.repeat(skill, solved, day), soon = r.later[0], label = id => { const l = levelOf(id); return num(l) ? K.level(num(l)) : textOf(l).title; };
    const count = !on && now.length ? Skill.start(skill, solved, day, now, 1).set.list.length : 0, good = now.every(t => Skill.score(skill, t) >= 90), ok = set ? [...set.res].filter(x => x === '4').length : 0;
    const how = x => { const b = solved[x.id]; return x.n ? K.went(x.n) : b.solutions ? K.solution : b.hints ? K.hints(b.hints) : K.help; }, button = (t, text, main) => `<button class="${main ? 'main' : ''}" data-practice="${t}">${text}</button>`;
    return `<h3>${K.head}</h3><p class="sub">${K.sub}</p><div class="cols"><div class="box"><ul>${(allTopics ? list : list.slice(0, few)).map(({ t, p }) => `<li class="${p < Skill.WEAK ? 'weak' : ''}"><b>${K.topic[t]}</b><div class="meter"><i style="width:${p}%"></i></div><span>${K.percent(p)}</span>${Skill.possible(can, t) ? `<button class="${p < Skill.WEAK ? 'main' : ''}" data-practice="${t}" aria-label="${K.practise}: ${K.topic[t]}">${K.practise}</button>` : ''}</li>`).join('')}</ul>${list.length > few ? `<button class="plain" data-topics="1" aria-expanded="${allTopics}">${allTopics ? K.less : K.all(list.length)}</button>` : ''}</div>` +
      `<div class="side"><div class="box today"><h4>${K.today}</h4>${on ? `<p>${K.at(set.at + 1, set.list.length, names(set.topics))}</p>${button('on', K.on, true)}` : !now.length ? `<p>${K.none}</p>` : set && set.day === day ? `<p>${K.done(ok, set.list.length)}</p>${button('', K.more)}` : `<p>${good ? K.good(names(now)) : K.about(K.number[count], names(now))}</p>${button('', K.start, true)}`}</div>` +
      `<div class="box again"><h4>${K.repeat}</h4>${r.due.length ? `<ul>${r.due.slice(0, 3).map(x => `<li><p><b>${label(x.id)}</b><small>${how(x)}</small></p><button data-play="${x.id}">${running[x.id] && !running[x.id].won ? K.on2 : K.again}</button></li>`).join('')}</ul>` : `<p>${soon ? K.next(label(soon.id), Skill.between(day, soon.due)) : K.nothing}</p>`}<small>${r.due.length > 3 ? K.others(r.due.length - 3) + ' ' : ''}${K.rule}</small></div></div></div>`;
  }
  /* 'on' = go on with the tickets of today, a topic = three tickets only about it, nothing = the topics of today */
  function practice(t) {
    if (t !== 'on') { const s = Skill.start(skill, solved, today(), t ? [t] : Skill.today(skill, solved), Date.now() % 99991); if (!s.set) return; skill = s; running.day = null; keepSkill(); }
    const set = skill.set, item = set.list[set.at], r = running.day;
    if (!r || r.won || String(r.item) !== item.join()) { running.day = { item }; running.day = { ...fresh(levelOf('day')), exam: false, item, pos: [set.at + 1, set.list.length] }; }
    play('day');
  }
  /* The backup file for the progress, see keep.js */
  let loaded = null, keepSay = '';
  const ids = Levels.map(l => l.id), sum = all => T.keep.count(Path.filter(l => all[l.id]).length, Path.length, Levels.reduce((n, l) => n + stars(all[l.id]), 0)), dayText = d => { const [y, m, n] = d.split('-').map(Number); return new Date(y, m - 1, n).toLocaleDateString(lang === 'de' ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); };
  function keepHtml() {
    const K = T.keep, last = store('ng-backup');
    return `<h3>${K.head}</h3><div class="pair"><div class="box"><p><b>${sum(solved)}</b><small>${last && Keep.isDay(last) ? K.last(dayText(last)) : K.never}</small></p><button data-file="save">${K.save}</button></div><div class="box"><p><b>${K.load}</b><small>${K.loadSub}</small></p><button data-file="choose">${K.choose}</button><input type="file" id="file" accept=".json,application/json" aria-label="${K.load}" hidden></div></div>` +
      (loaded ? `<div class="box load"><h4>${K.ask}</h4><div class="pair"><p><small>${K.file(loaded.date && dayText(loaded.date))}</small><b>${sum(loaded.solved)}</b></p><p><small>${K.here}</small><b>${sum(solved)}</b></p></div><p>${K.rule}</p><div class="row"><button class="main" data-file="merge">${K.merge}</button><button data-file="cancel">${K.cancel}</button></div></div>` : '') + `<p class="told" role="status">${keepSay ? K[keepSay[0]](keepSay[1]) : ''}</p>${Check.forgets(navigator.userAgent) ? `<p class="told">${K.safari}</p>` : ''}<p class="info">${K.info}</p>`;
  }
  const drawKeep = focus => { $('#keep').innerHTML = keepHtml(); const f = focus && $(`[data-file="${focus}"]`); if (f) f.focus(); };
  const files = {
    save() { const day = Keep.day(new Date()), a = document.createElement('a'), url = URL.createObjectURL(new Blob([Keep.pack(solved, ids, day, skill, learned)], { type: 'application/json' })); a.href = url; a.download = `it-career-${day}.json`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000); store('ng-backup', day); loaded = null; keepSay = ['saved']; drawKeep('save'); },
    choose() { $('#file').click(); }, cancel() { loaded = null; keepSay = ''; drawKeep('choose'); },
    merge() { const m = Keep.merge(solved, loaded.solved), ok = store('ng-solved', JSON.stringify(m.solved)); if (ok) { solved = m.solved; skill = Skill.merge(skill, loaded.skill || Skill.seed(loaded.solved, today())); keepSkill(); if (loaded.ask) { learned = Ask.merge(learned, loaded.ask); store('ng-ask', JSON.stringify(learned)); } } loaded = null; keepSay = ok ? ['done', m.better] : ['full']; renderMenu(); $('#keep').scrollIntoView({ block: 'nearest' }); drawKeep('choose'); }
  };
  async function readFile(f) { let o = null; try { if (f.size < 1e6) o = Keep.read(await f.text(), ids); } catch (e) { /* not readable: the same message */ } loaded = o; keepSay = o ? '' : ['bad']; if (!$('#keep')) return; drawKeep(o ? 'merge' : 'choose'); $('#keep').scrollIntoView({ block: 'nearest' }); }
  function openMenu() { const from = asking; if (checking && !$('#menu').hidden) history.replaceState(null, '', location.pathname + location.search); checking = location.hash === Check.HASH; asking = false; asked = null; loaded = null; keepSay = ''; if (S) { S.run++; S.hand = null; save(); S.since = 0; } $('#menu').hidden = false; $('#game').hidden = true; renderHeader(); renderMenu(); renderPlan(); scrollTo(0, 0); const b = from && $('[data-train]'); if (b) b.focus(); }
  function play(id, over) {
    asking = checking = false; asked = null;
    if (S) { S.run++; save(); S.since = 0; }
    L = levelOf(id);
    if (over || !running[id] || running[id].won) { const old = running[id]; running[id] = fresh(L); if (id === 'day') Object.assign(running[id], { exam: false, item: old.item, pos: old.pos }); }
    S = running[id]; if (L.ad && S.part === 'ad') L = L.ad; past = []; next = []; S.since = talking() ? 0 : Date.now(); if (!L.sys) Scene.use(L); roomBox.innerHTML = tool.innerHTML = ''; roomBox.scrollTop = tool.scrollTop = 0; $('#menu').hidden = true; $('#game').hidden = false;
    if (S.won) L = F(); if (![...views(), 'win'].includes(S.side)) S.side = L.sys ? 'calls' : 'pc'; if (!views().includes(view())) S.view = S.side; lookup = '';
    if (talking() && !S.talk.job && !S.back) Sound.play('ring');
    render(); if (talking()) say(''); else greet(); scrollTo(0, 0); soon();
  }
  /* The project with the domain: go to the other side. Each side remembers where the player was */
  function part(p) {
    if (!F().ad || (L.full ? 'ad' : 'net') === p) return; if (later) { down = false; flush(); }      // a field that was being filled in belongs to the old side
    S.parts = { ...S.parts, [S.part]: { view: S.view, side: S.side, host: S.host } }; S.part = p; L = p === 'ad' ? F().ad : F(); Object.assign(S, { view: S.view === 'help' || S.view === 'win' ? S.view : 'room', side: S.side === 'help' || S.side === 'win' ? S.side : L.sys ? 'calls' : 'pc', host: L.pcs[0], need: null, sel: null, hand: null, note: null }, S.parts[p] && S.view !== 'help' ? S.parts[p] : S.parts[p] ? { host: S.parts[p].host } : {});
    S.run++; past = []; next = []; why = null; if (!L.sys) Scene.use(L); roomBox.innerHTML = tool.innerHTML = ''; roomBox.scrollTop = tool.scrollTop = 0; if (!views().includes(view()) && view() !== 'win') S.view = S.side = L.sys ? 'calls' : 'pc'; render(); say(T.two[p === 'ad' ? 'toAd' : 'toNet']);
  }
  function renderParts() {
    const box = $('#parts'), all = F().ad && !talking() && Kit.works(F(), S.w); box.hidden = !all; if (!all) { box.innerHTML = ''; return; }
    const net = lanOnly(all), ad = all.filter(x => F().who[x.pc]), n = l => l.filter(x => x.ok).length;
    box.innerHTML = [['net', 'sw', net, net.length], ['ad', 'dev', ad, ad.length]].map(([p, ic, l, of]) => `<button data-half="${p}" aria-pressed="${S.part === p}" aria-label="${T.two[p]}, ${T.two[p + 'Sub'](n(l), of)}" class="${n(l) === of ? 'ok' : ''}">${icon(PART[p])}<span><b>${T.two[p]}</b><small>${T.two[p + 'Sub'](n(l), of)}</small></span></button>`).join('');
  }

  /* ===== Ticket and tabs ===== */
  function renderFrame() {
    $('#tt').innerHTML = `<span class="tag">${num(L) ? T.sys.menu.level + ' ' + num(L) : L.gn ? T.sys.menu[L.grade + 'Name'] + ' ' + L.gn : S.pos ? T.skill.tag(...S.pos) : T.sys.menu.bonus}</span> <span>${X().title}</span>${S.exam ? ` <span class="tag">${T.menu.examTag}</span>` : ''}`; $('#story').textContent = X().story;
    $('#ask').textContent = S.won ? T.again : T.ask; $('#hint').hidden = !!S.won || S.exam || talking(); renderTalk(); $('#osi').hidden = S.exam || silent();
    const now = view(); renderParts();
    $('#game').classList.toggle('exam-on', S.exam || silent()); $('#game').dataset.scene = L.sys ? 'desk' : L.scene || 'office';
    $('#tabs').innerHTML = views().map(v => `<button role="tab" data-view="${v}" aria-selected="${now === v}">${ICON[v]}<span>${L.sys ? T.sys.tabs[v] : T.tabs[v]}</span></button>`).join('');
    roomBox.hidden = !two() && S.view !== 'room'; tool.hidden = !two() && S.view === 'room';
  }
  /* The call before a level and the ticket note after it, see talk.js. The clock of the ticket stands still meanwhile */
  function renderTalk() {
    const on = talking(), n = on && S.report, K = T.talk; $('#game').classList.toggle('talking', on); $('#talk').hidden = !on; $('#skip').hidden = !n || n.shown;
    if (!on) { $('#talk').innerHTML = ''; return; }
    $('#story').textContent = n ? n.cause ? K.note.lead : K.note.leadNew : Talk.lead(T, L, S.talk); $('#skip').textContent = K.note.skip;
    $('#ask').textContent = n ? n.shown ? K.note.on : K.note.close : S.talk.pick ? K.go : K.enough; $('#talk').innerHTML = n ? Talk.noteHtml(T, L, n) : Talk.callHtml(T, L, S.talk, S.exam);
  }
  const toTalk = (sel, focus) => { const e = [...document.querySelectorAll('#talk ' + sel)].pop(), f = focus && $('#talk ' + focus); if (f) f.focus({ preventScroll: true }); if (e) e.scrollIntoView({ block: 'nearest' }); };
  function question(q) {
    const t = S.talk; if (Talk.full(t) || t.asked.includes(q)) return;
    t.asked.push(q); Sound.play('plug'); render(); const a = Talk.answer(T, L, t, q); say(Talk.heard(S.exam ? a[0] : a.join(' '))); toTalk('.you', Talk.full(t) ? '[data-area]:not(:disabled)' : '[data-question]'); if (document.activeElement === document.body) $('#ask').focus({ preventScroll: true });
  }
  function area(a) { S.talk.pick = a; render(); say($('#talk .verdict').textContent); Sound.play(S.exam ? 'plug' : Talk.right(S.talk) ? 'plug' : 'lost'); $('#ask').focus({ preventScroll: true }); toTalk('.verdict'); }
  /* The main button and "Without a note" */
  function onward(skip) {
    const n = S.report; if (!n) { S.talk.open = false; S.since = Date.now(); render(); greet(); scrollTo(0, 0); return; }
    if (skip || n.shown) { n.open = false; render(); say(''); scrollTo(0, 0); return; }
    n.miss = !Talk.ready(n); if (n.miss) { keep(render); say(T.talk.note.pick); toTalk('.verdict'); return; }
    n.shown = true; if (Talk.goodNote(n) && solved[L.id]) { solved[L.id].note = 1; store('ng-solved', JSON.stringify(solved)); }
    Sound.play(Talk.goodNote(n) ? 'win' : 'plug'); render(); say($('#talk .verdict').textContent); scrollTo(0, 0); if (!two()) toTalk('.verdict');
  }

  const PART = { net: 'M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6zM12 8v4M6 16v-4h12v4', ad: 'M4 3h16v7H4zM4 14h16v7H4zM8 6.500v.2M8 17.500v.2M12 6.500h4M12 17.500h4' };
  const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const ICON = { calls: icon('M5 4h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z'), room: icon('M4 20V5h16v15M4 20h16M9 20v-7h6v7'), bench: icon('M5 4l6 8M19 4l-6 8M9 15a3 3 0 1 1-4 4 3 3 0 0 1 4-4l2-3M15 15a3 3 0 1 0 4 4 3 3 0 0 0-4-4l-2-3'), pc: icon('M3 5h18v11H3zM9 20h6M12 16v4'), dev: icon('M3 6h18v5H3zM3 14h18v5H3zM7 8.500v.2M7 16.500v.2M11 8.500h6M11 16.500h6'), plan: icon('M6 3h9l4 4v14H6zM9 11h7M9 15h7'), help: icon('M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.4-1 .9-1 1.700M12 16.500v.2') };

  /* ===== The way of a packet, and which PC is looked at ===== */
  const stations = () => L.sys ? Desk.stops(S.host) : L.wifi && radio(S.host) ? L.wifi : Array.isArray(L.stations) ? L.stations : L.stations[S.host], alias = d => (L.alias || {})[d] || d;
  /* The project has too many PCs for one button each, so there is one per department. It leads to the next PC with a problem */
  function crowd() {
    const all = works(), zones = [...new Set(L.pcs.map(p => L.zones[p]))];
    return zones.map(z => { const mine = all.filter(x => L.zones[x.pc] === z), bad = mine.filter(x => !x.ok), list = bad.length ? bad : mine, i = list.findIndex(x => x.pc === S.host); return { to: list[(i + 1) % list.length].pc, on: L.zones[S.host] === z, ok: !bad.length, name: T.zone[z], n: mine.length - bad.length + '/' + mine.length }; });
  }
  function renderPath() {
    if (L.sys) { const p = Desk.path(T, W(), works(), S.host, S.need); $('#who').hidden = false; $('#who').innerHTML = p.who; $('#strip').innerHTML = p.strip; fitStations(); return; }
    const w = W(), first = Net.goals(w, S.host)[0], gate = first.router.split('.')[0], ports = Net.way(w, port0(S.host), first.router).ports, seen = ports.map(p => alias(w.ports[p].dev)), find = d => ports.find(p => alias(w.ports[p].dev) === d);
    const socket = find('wall') || L.socket, behind = Net.cableAt(w, socket.replace('wall', 'panel')), end = behind && behind.cable[behind.side === 'a' ? 'b' : 'a'];
    const srv = w.ports['srv.eth'] ? 'srv.eth' : w.ports['dc1.eth'] ? 'dc1.eth' : '', joined = { panel: true, sw: gate === 'r2' || seen.includes('sw') || (!!end && alias(end.split('.')[0]) === 'sw'), router: gate === 'r2' ? !!Net.tunnel(w, 'r2').up : Net.link(w, 'router.lan').up, srv: !!srv && Net.link(w, srv).up, net: Net.online(w, gate) };
    const no = d => { const p = find(d); if (!p || !/wall|panel|sw/.test(d)) return ''; const [dev, n] = p.split('.'); return ' ' + (alias(dev) !== dev ? dev.slice(1).toUpperCase() : n); };
    $('#who').hidden = !several();
    $('#who').innerHTML = !several() ? '' : floor() ? crowd().map(x => `<button data-host="${x.to}" aria-pressed="${x.on}" class="${x.ok ? 'ok' : 'bad'}">${x.name} <i>${x.n}</i></button>`).join('')
      : works().filter(x => L.pcs.includes(x.pc)).map(x => `<button data-host="${x.pc}" aria-pressed="${S.host === x.pc}" class="${x.ok ? 'ok' : 'bad'}">${nameOf(x.pc)} <i>${x.ok ? '✓' : '✕'}</i></button>`).join('') + works().filter(x => !w.hosts[x.pc]).map(x => `<span class="${x.ok ? 'ok' : 'bad'}">${nameOf(x.pc)} <i>${x.ok ? '✓' : '✕'}</i></span>`).join('');
    $('#strip').innerHTML = stations().map(d => (d === 'pc' ? '' : `<i class="${(d in joined ? joined[d] : seen.includes(d)) ? '' : 'gap'}"></i>`) + `<span data-st="${d}"><b></b>${(d === 'pc' ? nameOf(S.host) : T.strip[d]).replace(/^(Patch|Tele|Besu)(?=[a-z])/, '$1&shy;')}${no(d)}</span>`).join('') + '<em class="dot"></em>';   // the soft hyphen only works on very small phones, see game.css
    fitStations();
  }
  /* Names that would touch each other get two lines, and if that is not enough, a row of their own */
  function fitStations() {
    const strip = $('#strip'), names = [...strip.querySelectorAll('span')], box = e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };
    for (const c of ['strip', 'strip tight', 'strip tight wide']) { strip.className = c; const b = names.map(box); if (!b.some((r, i) => b[i + 1] && r.right > b[i + 1].left - 4)) break; }
  }
  let flight = 0;
  async function fly(trail, ok) {
    const me = ++flight, strip = $('#strip'), dot = strip.querySelector('.dot'), box = strip.getBoundingClientRect(), list = stations();
    strip.querySelectorAll('span').forEach(s => s.classList.remove('lost', 'hit'));
    const stops = trail.map((d, i) => i || d === 'net' ? alias(d) : 'pc').filter(d => list.includes(d)).map(d => strip.querySelector(`[data-st="${d}"]`)), last = stops[stops.length - 1];
    if (!last) return;
    if (!calm.matches && stops.length > 1) {
      const x = stops.map(s => { const r = s.querySelector('b').getBoundingClientRect(); return (r.left + r.width / 2 - box.left) + 'px'; });
      const go = list => dot.animate(list.map(left => ({ left })), { duration: 80 * list.length, fill: 'forwards' }).finished.catch(() => {});
      dot.style.opacity = 1; await go(x); if (ok) await go(x.reverse());
      if (me !== flight) return;
      dot.style.opacity = 0;
    }
    last.classList.add(ok ? 'hit' : 'lost'); if (!ok) Sound.play('lost');
    await wait(ok ? 120 : 300);
    setTimeout(() => { if (me === flight) last.classList.remove('hit', 'lost'); }, 1500);
  }

  /* ===== OSI panel ===== */
  const SIGN = { ok: '✓', warn: '!', bad: '✕', wait: '·' };
  function renderOsi() {
    if (S.exam || silent()) { $('#osi').innerHTML = ''; return; }
    if (L.sys) { $('#osi').innerHTML = Desk.stages(T, W(), works(), S.host, S.need, S.sel); return; }
    const w = W(), A = Net.layers(w, S.host), g = A.goal, O = T.osi, first = A.findIndex(l => l.state === 'bad'), i = S.sel !== null ? S.sel : first < 0 ? 6 : first, l = A[i];
    const c = Net.conf(w, S.host), reached = l.state === 'ok' || l.state === 'warn', msg = x => O.msg[x.code].replace('443', g.port);
    const data = { id: g.id, len: c.link.up ? c.link.channel.len : 0, radio: c.link.radio, speed: T.speed(c.link.speed), mac: c.mac, gwMac: Net.iface(w, g.router).mac, ip: g.six ? Net.conf6(w, S.host).ip : c.ip, dst: Net.inside(w, g), name: g.name, port: g.port };
    $('#osi').innerHTML = `<div class="layers">` +
      A.map((l, n) => `<button class="layer ${l.state}" data-layer="${n}" aria-pressed="${S.sel === n}" title="${O.names[n]}: ${msg(l)}" aria-label="${n + 1} ${O.names[n]}: ${msg(l)}, ${O.state[l.state]}"><b>${n + 1}</b><span>${O.names[n]}</span><small>${msg(l)}</small><i>${SIGN[l.state]}</i></button>`).join('') +
      `</div><div class="detail${S.sel === null ? ' auto' : ''}"><h3>${i + 1} ${O.names[i]}</h3><p>${O.what[i]}</p><dl><dt>${O.tools}</dt><dd>${O.check[i]}</dd><dt>${O.packet}</dt><dd class="mono">${reached ? esc(O.now[i](data)) : O.none}</dd></dl><button class="close" data-close="1">${O.close}</button></div>`;
  }

  /* ===== Room ===== */
  const light = port => { const l = Net.link(W(), port); return !l.up ? '' : Net.wild(W(), port) ? 'storm' : l.speed === 100 ? 'slow' : 'on'; };
  function status(x) {
    if (!W().hosts[x.pc]) return { ok: x.ok, text: '' };      // customers: they are not in the room
    const l = Net.link(W(), port0(x.pc)), bad = x.tests.filter(t => !t.ok), worst = bad.find(t => t.id === 'web') || bad[0];
    return { ok: x.ok, radio: !!l.radio && l.up, light: l.up, text: worst ? T.room.fail[worst.id] : x.pc === 'phone' ? T.room.ready : T.room.online };
  }
  function renderConsole() {
    const top = roomBox.scrollTop, input = $('#cmd'), typed = input ? input.value : '', typing = !!input && document.activeElement === input;
    keep(() => { roomBox.innerHTML = Console.html({ t: T, w: W(), L, ui: S.ui, past: past.length, next: next.length, exam: S.exam }); }); roomBox.scrollTop = top; const c = $('#cmd'); if (c) { c.value = typed; showTerm(); if (typing) c.focus({ preventScroll: true }); }
  }
  function renderRoom() {
    if (L.sys) { renderConsole(); return; }
    if (!$('#scene')) roomBox.innerHTML = ['scene', 'rack'].map(id => `<svg id="${id}" viewBox="0 0 560 ${Scene.height()}"></svg>`).join('');
    const state = {}; works().forEach(x => { state[x.pc] = status(x); }); if (L.ad) Kit.works(L, W()).forEach(x => { state[x.pc].ready = x.ok && !!L.who[x.pc]; });
    const o = { t: T, world: W(), held: S.hand, light, on: p => !!Net.cableAt(W(), p), line: !!W().hosts.r2 && Net.online(W(), 'r2'), portName, status: state, host: several() ? S.host : null };
    keep(() => { $('#scene').innerHTML = Scene.room(o); $('#rack').innerHTML = Scene.rack(o); });
  }

  /* Everything that depends on the network, after a change. soft: a text field was changed, so the open page is not drawn again */
  function refresh(soft) {
    if (F().ad) keep(renderParts); if (L.sys) { together(() => { keep(renderPath); keep(renderOsi); if (!roomBox.hidden) renderRoom(); if (!tool.hidden) keep(renderTool); }); soon(); return; }
    together(() => {
      keep(renderPath); keep(renderOsi);
      if (!roomBox.hidden) renderRoom();
      if (!tool.hidden) {
        const v = view();
        if (v === 'dev' && soft) Devices.sync(devInfo(), tool); else if (v === 'dev' || v === 'help' || v === 'bench') keep(renderTool); else if (v === 'pc') { pcStatus(); if (['info', 'clock'].includes(appNow())) keep(renderPc); }
      }
    });
    soon();
  }
  const flooded = () => Net.segment(W(), W().ports['accounts.eth'] ? 'accounts.eth' : 'router.lan').storm;
  /* Change something about the network, then tell what happened */
  function change(fn, text, soft) {
    const lit = () => L.pcs.filter(p => Net.link(W(), port0(p)).up), up = lit(), storm = flooded();
    fn(); if (L.apply) L.apply(W()); refresh(soft);
    const more = lit().filter(p => !up.includes(p)), worse = flooded() && !storm;
    if (worse) Sound.play('storm'); else if (more.length) Sound.play('link');
    say(worse ? T.say.storm : more.length && !floor() ? (several() ? nameOf(more[0]) + ': ' : '') + T.say.linkup(T.speed(Net.link(W(), port0(more[0])).speed)) : text || '');
  }
  function onPlug(key) {
    const [id, side] = key.split('.'), c = W().cables[id];
    if (S.hand === key) { S.hand = null; renderRoom(); say(T.say.start); return; }
    if (S.hand && c[side]) { say(T.say.busy); return; }
    if (c[side]) { Sound.play('unplug'); change(() => { c[side] = null; S.hand = key; }, T.say.unplugged + ' ' + T.say.held); }
    else if (!c.ends[side].wires) say(T.say.noplug);
    else { S.hand = key; renderRoom(); say(T.say.held); }
  }
  function onPort(port) {
    if (!S.hand) { say(Net.cableAt(W(), port) ? T.say.busy : T.say.nowhere); return false; }
    const [id, side] = S.hand.split('.');
    if (Net.cableAt(W(), port)) { say(T.say.busy); return false; }
    if (Scene.sceneOf(id) !== Scene.portScene(port)) { say(Scene.sceneOf(id) === 'room' ? T.say.long : T.say.short); return false; }
    if (!W().cables[id].ends[side].wires) { say(T.say.noplug); return false; }
    Sound.play('plug'); change(() => { W().cables[id][side] = port; S.hand = null; }, T.say.plugged(portName(port)));
    return true;
  }

  let drag = null;
  const place = (svg, e) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [p.x, p.y]; };
  roomBox.addEventListener('pointerdown', e => {
    const g = e.target.closest('[data-plug]');
    if (!g || e.button) return;
    const svg = g.closest('svg');
    drag = { key: g.dataset.plug, svg, x: e.clientX, y: e.clientY, moved: false };
    svg.setPointerCapture(e.pointerId);
  });
  roomBox.addEventListener('pointermove', e => {
    if (!drag) return;
    const [id, side] = drag.key.split('.'), c = W().cables[id];
    if (!drag.moved) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return;
      if (!c.ends[side].wires) { say(T.say.noplug); drag = null; return; }
      drag.moved = true; S.hand = drag.key;
      if (c[side]) { Sound.play('unplug'); change(() => { c[side] = null; }, T.say.unplugged); } else renderRoom();
    }
    const [x, y] = place(drag.svg, e), other = Scene.spot(W(), id, side === 'a' ? 'b' : 'a');
    drag.svg.querySelector(`[data-plug="${drag.key}"]`).setAttribute('transform', `translate(${x} ${y})`);
    const d = Scene.curve([x, y, 0, 1], other); drag.svg.querySelectorAll(`[data-cable="${id}"]`).forEach(e => e.setAttribute('d', d));
  });
  const drop = e => {
    if (!drag) return;
    const d = drag; drag = null;
    if (!d.moved) { if (e.type === 'pointerup') onPlug(d.key); return; }
    const [x, y] = place(d.svg, e), list = [...d.svg.querySelectorAll('[data-port]')].map(g => g.dataset.port);
    const near = list.map(p => [Math.hypot(Scene.pos(p)[0] - x, Scene.pos(p)[1] - y), p]).sort((a, b) => a[0] - b[0])[0];
    if (e.type === 'pointerup' && near[0] < 45 && onPort(near[1])) return;
    S.hand = null; renderRoom();
  };
  roomBox.addEventListener('pointerup', drop); roomBox.addEventListener('pointercancel', drop);
  // On phones a touch on a plug must not scroll the page. It also must not send a click afterwards:
  // that click would hit the empty port under the plug and put the plug straight back in.
  roomBox.addEventListener('touchstart', e => { if (e.target.closest('[data-plug]')) e.preventDefault(); }, { passive: false });

  /* ===== Cable bench ===== */
  const SHORT = { en: { wo: 'WO', o: 'O', wg: 'WG', g: 'G', wb: 'WB', b: 'B', wn: 'WBr', n: 'Br' }, de: { wo: 'WO', o: 'OR', wg: 'WG', g: 'GN', wb: 'WB', b: 'BL', wn: 'WBR', n: 'BR' } }, EIGHT = [0, 1, 2, 3, 4, 5, 6, 7];
  function bigPlug(title, wires, o) {
    const cell = i => {
      const c = wires && wires[i], name = `${T.bench.pin} ${i + 1}: ${c ? T.bench.wire[c] : T.bench.empty}`, inner = `<span class="gold"></span><span class="wire ${c || 'none'}"></span><span class="code">${c ? SHORT[lang][c] : ''}</span>`;
      return o.edit ? `<button data-slot="${i}" aria-label="${name}">${inner}</button>` : `<span role="img" aria-label="${name}">${inner}</span>`;
    };
    return `<div class="end"><h3>${title}</h3><div class="big ${o.cls || ''}"><div class="nums">${EIGHT.map(n => `<span>${n + 1}</span>`).join('')}</div><div class="cells">${EIGHT.map(cell).join('')}</div><div class="jacket"></div>${o.cls === 'crushed' ? '<svg class="cracks" viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 14l13 7-5 9 11 5-4 12 9 13M58 0l-6 11 9 7-5 10M100 34l-12-4 4-9-10-6"/></svg>' : ''}</div></div>`;
  }
  function renderBench() {
    const B = T.bench, N = X().bench, c = bench(), e = c.ends.b, full = S.slots.every(Boolean);
    const chart = `<div class="chart"><h3>${B.chart}</h3>${[['T568B', Net.T568B], ['T568A', Net.T568A]].map(([n, l]) => `<div><b>${n}</b>${l.map((x, i) => `<span title="${i + 1}: ${B.wire[x]}"><i class="wire ${x}"></i>${SHORT[lang][x]}</span>`).join('')}</div>`).join('')}<p>${B.chartNote}</p></div>`;
    if (c.a || c.b) { tool.innerHTML = `<div class="bench"><div class="card"><p>${N.take}</p><div class="row"><button class="main" data-do="take">${B.takeBtn}</button></div></div>${chart}</div>`; return; }
    const state = e.bad ? 'old' : e.wires ? 'on' : 'open', text = state === 'old' ? B.old : state === 'on' ? B.oldOk : full ? B.full : B.sort;
    const btn = state === 'open'
      ? `<div class="loose">${S.order.map(x => `<button data-wire="${x}" ${S.slots.includes(x) ? 'disabled' : ''}><i class="wire ${x}"></i>${B.wire[x]}</button>`).join('')}</div><div class="row"><button class="main" data-do="crimp" ${full ? '' : 'disabled'}>${B.crimp}</button><button data-do="clear">${B.clear}</button></div>`
      : `<div class="row"><button class="${state === 'on' ? 'main' : ''}" data-do="test">${B.test}</button><button class="${state === 'old' ? 'main' : ''}" data-do="cut">${B.cut}</button>${two() ? '' : `<button data-do="back">${B.back}</button>`}</div>`;
    tool.innerHTML = `<div class="bench"><div class="ends">${bigPlug(N.a, c.ends.a.wires, {})}${bigPlug(N.b, state === 'open' ? S.slots : e.wires, { edit: state === 'open', cls: state === 'old' ? 'crushed' : state === 'open' ? 'openend' : '' })}</div>
      <p class="view">${B.view}</p><div class="card"><p>${text}</p>${btn}<div class="tester" hidden></div></div>${chart}</div>`;
  }
  async function testCable() {
    const box = tool.querySelector('.tester'), B = T.bench, N = X().bench, map = Net.pinout(bench(), 'a'), me = ++S.run, row = (n, l) => `<div data-row="${n}"><b>${l}</b>${EIGHT.map(i => `<span data-n="${i + 1}">${i + 1}</span>`).join('')}</div>`;
    box.hidden = false; box.innerHTML = row('a', N.ta) + row('b', N.tb) + '<p role="status"></p>';
    const at = (r, n) => box.querySelector(`[data-row="${r}"] [data-n="${n}"]`);
    for (let i = 1; i <= 8; i++) {
      box.querySelectorAll('.lit').forEach(x => x.classList.remove('lit'));
      at('a', i).classList.add('lit'); if (map[i - 1]) at('b', map[i - 1]).classList.add('lit');
      await wait(calm.matches ? 40 : 200);
      if (me !== S.run || !box.isConnected) return;
    }
    box.querySelectorAll('.lit').forEach(x => x.classList.remove('lit'));
    const wrong = map.map((p, i) => p === i + 1 ? '' : (i + 1) + '→' + (p || '–')).filter(Boolean), good = !wrong.length, cross = map.join() === '3,6,1,4,5,2,7,8';
    map.forEach((p, i) => { const c = p === i + 1 ? 'good' : cross ? 'soso' : 'wrong'; at('a', i + 1).className = c; if (p) at('b', p).className = c; });
    box.querySelector('p').textContent = map.every(p => !p) ? B.none : good ? B.good : cross ? B.cross : B.wrong(wrong.join(', '));
  }

  /* ===== Devices: router, switch, access point, server ===== */
  let why = null;
  const devNow = () => L.admin[S.dev] ? S.dev : Object.keys(L.admin)[0], devInfo = () => ({ t: T, w: W(), level: L, why, session: ios, light });
  function renderDev() {
    const top = tool.scrollTop, c = $('#cmd'), typed = c && c.name === devNow() ? c.value : '', on = !!c && document.activeElement === c; tool.innerHTML = Devices.html(devInfo(), devNow()); tool.scrollTop = top;
    const n = $('#cmd'), o = $('#out'); if (n) { n.name = devNow(); n.value = typed; o.scrollTop = o.scrollHeight; if (on) n.focus({ preventScroll: true }); }
  }
  /* The command line of a switch, see ios.js. Each switch keeps its own lines and its mode. ask = only the question mark: the typed text stays */
  const ios = d => { const all = S.ios = S.ios || {}; return all[d] = all[d] || { ...Ios.start(), out: [], hist: [] }; }, cli = () => !!S && !!L && !L.sys && view() === 'dev' && !!$('#cmd');
  function tell(line) {
    const d = devNow(), s = ios(d), c = $('#cmd'), o = $('#out'), ask = /\?\s*$/.test(line); let r = null; s.out.push([Ios.prompt(W(), d, s), line]); if (line.trim() && !ask) s.hist.push(line); s.back = 0; c.value = ask ? line.replace(/\?\s*$/, '') : '';
    change(() => { r = Ios.run(W(), d, s, line, T.nw.ios, o.clientWidth < 480); s.out.push(...r.out); if (s.out.length > 300) s.out.splice(0, s.out.length - 300); if (r.changed) forget(); }); if (r.bad) Sound.play('lost');
  }
  function ioKey(k) { const d = devNow(), s = ios(d), c = $('#cmd'); if (k === 'up') { s.back = Math.min(s.hist.length, (s.back || 0) + 1); c.value = s.back ? s.hist[s.hist.length - s.back] : ''; c.focus({ preventScroll: true }); return true; } const next = Ios.complete(W(), d, s, c.value, T.nw.ios); if (next) c.value = next; c.focus({ preventScroll: true }); return !!next; }
  /* Open web pages are out of date after a change. The page of the router stays, because the change may come from there */
  const forget = () => { for (const p in S.pcs) { const x = S.pcs[p], at = x.page && x.page.at; if (!at || !(W().hosts[at] || {}).router) x.page = null; x.printed = null; } };
  /* A field was changed */
  function configure(e) {
    const box = e.closest('.f'), text = box && box.querySelector('.err'), now = e.type === 'checkbox' ? e.checked : e.value; let wrong = null;
    if (e.type === 'radio' && !e.checked) return;
    const draw = e.type === 'radio' || e.dataset.cfg.startsWith('patch');
    change(() => { wrong = Devices.set(W(), e.dataset.cfg, now); if (box) { e.classList.toggle('wrong', !!wrong); e.setAttribute('aria-invalid', !!wrong); text.textContent = wrong ? T.pc.err[wrong] || T.adm[wrong] : ''; } if (!wrong) forget(); }, '', !draw);
    if (!wrong && !$('#say').textContent) say(T.say.saved);
  }
  const press = (fn, text) => { why = null; change(() => { fn(W()); forget(); }, text || T.say.saved); if (view() === 'pc') keep(renderPc); };
  const flip = (w, path) => { const k = path.split('|'), last = k.pop(), box = k.reduce((x, y) => x[y], w); box[last] = !box[last]; };

  /* ===== Computer ===== */
  function apps() {
    const h = S.host, w = W(), list = h === 'phone' ? ['info'] : h === 'guest' ? ['wifi', 'web'] : radio(h) ? ['wifi', 'web', 'cmd'] : floor() ? ['web', 'cmd'] : ['web', 'cmd', 'net'];
    return [...list, ...(h !== 'guest' && Net.goals(w, h).some(g => g.id === 'print') ? ['print'] : []), ...(w.hosts[h].clock ? ['clock'] : [])];
  }
  const appNow = () => S.app === 'none' || apps().includes(S.app) ? S.app : apps()[0], kind = () => S.host === 'phone' ? 'tel' : S.host === 'guest' ? 'tab' : 'desktop';
  function pcState() {
    const A = Net.layers(W(), S.host), l = Net.link(W(), port0(S.host)), first = Net.goals(W(), S.host).find(g => !Net.reach(W(), S.host, g).ok);
    return !l.up ? ['down', radio(S.host) ? T.pc.state.radio : T.pc.state.down] : first ? ['none', first.id === 'web' ? T.pc.state.none : T.room.fail[first.id]] : [A.some(x => x.state === 'bad') ? 'none' : 'ok', T.pc.state.ok(T.speed(l.speed))];
  }
  function pcStatus() {
    const n = tool.querySelector('.pc .net');
    if (n) { const [c, t] = pcState(); n.className = 'net ' + c; n.innerHTML = Win.link(c, S.host === 'phone' ? 'info' : radio(S.host) ? 'wifi' : 'net') + `<span>${(several() ? nameOf(S.host) + ': ' : '') + t}</span>`; }
    const f = tool.querySelector('.wifistate'); if (f) f.outerHTML = wifiState();
  }
  const DRAW = { web: () => renderWeb(), cmd: () => renderCmd(), net: () => renderNet(), print: () => renderPrint(), wifi: () => renderWifi(), info: () => renderInfo(), clock: () => renderClock(), none: () => app('') };
  const old = () => W().hosts[S.host].clock === 'old', hyph = t => t.replace(/^(Eingabe|Netzwerk)(?=\w{6})/, '$1&shy;');
  function dayTime() { const d = old() ? new Date(2015, 0, 1, 0, 7) : new Date(), f = o => d.toLocaleString(lang === 'de' ? 'de-DE' : 'en-GB', o); return [f({ hour: '2-digit', minute: '2-digit' }), f({ day: '2-digit', month: '2-digit', year: 'numeric' })]; }
  function renderPc() {
    const now = appNow();
    tool.innerHTML = `<div class="pc ${kind()}"><div class="bar"><span class="start">${Win.start}</span><div role="tablist" class="n${apps().length}">${apps().map(a => `<button role="tab" data-app="${a}" aria-selected="${now === a}">${Win.icon(a, 20)}<span>${hyph(T.pc.apps[a])}</span></button>`).join('')}</div><span class="when">${dayTime().map(x => `<span>${x}</span>`).join('')}</span></div><p class="net"></p><div class="app"></div></div>`;
    DRAW[now](); pcStatus();
  }
  const app = html => { tool.querySelector('.app').innerHTML = html; }, wins = (a, body, cls = 'full') => app(Win.win(a, T.pc.apps[a], body, { shut: T.pc.win.shut, cls }));
  function renderWeb() {
    const C = T.pc, r = P().page, at = r && r.ok && r.at, router = at && W().hosts[at] && W().hosts[at].router, page = (good, title, text, more) => `<div class="page${good ? ' good' : ''}"><h3>${title}</h3><p>${text}</p>${more || ''}</div>`;
    let body = '';
    if (router) body = L.routerPage ? page(true, C.page.router, T.adm.rules, `<div class="dev">${Devices.rules(devInfo(), at)}</div>`) : page(true, C.page.router, L.admin ? C.page.routerText : C.page.routerPlain);
    else if (at === 'printer') body = page(true, C.page.printer, C.page.printerText);
    else if (at === 'srv') body = page(true, C.page.intranet, C.page.intranetText);
    else if (at === 'recorder') body = page(true, C.page.cam, C.page.camText);
    else if (r && r.ok) body = page(true, C.page.title, C.page.text(esc(r.name)));
    else if (r) {
      const f = C.fail[C.fail[r.code] && (r.step !== 'dns' || r.code === 'down') ? r.code : r.code === 'nxdomain' ? 'nx' : r.step === 'dns' ? 'dns' : 'time'];
      body = page(false, f[0], f[1], `<code>${f[2]}</code>`);
    }
    const name = body ? /<h3>(.*?)<\/h3>/.exec(body)[1] : C.win.tab;
    app(Win.win(body ? 'page' : 'web', name, `<form class="url" data-form="web"><span class="nav">${['back', 'fwd', 'again'].map(k => Win.icon(k, 17)).join('')}</span><label class="sr" for="url">${C.address}</label><input id="url" value="${esc(P().url)}" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="main">${C.go}</button></form>${body}`, { shut: C.win.shut, cls: 'full browser' }));
  }
  async function browse() {
    const name = $('#url').value.trim().replace(/^https?:\/\//i, '').replace(/[/?#].*$/, ''), me = ++S.run, pc = P();
    if (!name) return;
    pc.url = name; const r = Net.web(W(), S.host, name);
    await fly(r.trail || [S.host], r.ok || r.code === 'nxdomain');
    if (me !== S.run) return;
    pc.page = { ok: r.ok, code: r.code, step: r.step, ip: r.ip, at: r.at, name }; if (view() === 'pc' && pc === P() && appNow() === 'web') renderWeb();
  }
  function renderPrint() {
    const R = T.printApp, d = P().printed;
    wins('print', `<div class="page"><h3>${Win.icon('print', 30)}${R.title}</h3><p>${R.text(W().goal.printer)}</p><p><button class="main" data-do="print">${R.btn}</button></p><p role="status" class="${d === null ? '' : d ? 'yes' : 'no'}">${d === null ? '' : d ? R.good : R.bad}</p></div>`, '');
  }
  async function printPage() {
    const r = Net.print(W(), S.host), me = ++S.run, pc = P();
    await fly(r.trail || [S.host], r.ok);
    if (me !== S.run) return;
    pc.printed = r.ok; if (view() === 'pc' && pc === P() && appNow() === 'print') keep(renderPrint);
  }
  /* Address, gateway and DNS server in use, for devices without a Command Prompt */
  function inUse() {
    const C = T.pc, c = Net.conf(W(), S.host), v = c.seg && [...c.seg.nodes].map(n => +n.split('/')[1])[0], z = (W().vlans.find(x => x[0] === v) || [])[1];
    return `<dl class="facts">${[[C.phoneIp, c.ip || C.nowhere], [C.gw, c.gw || C.nowhere], [C.dns, c.dns || C.nowhere], [C.phoneVlan, v ? `VLAN ${v}${z ? ', ' + T.zone[z] : ''}` : C.nowhere], ...(W().six ? [['IPv6', Net.conf6(W(), S.host).ip || Net.conf6(W(), S.host).local || C.nowhere]] : [])].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
  }
  function wifiState() {
    const l = Net.link(W(), port0(S.host)), key = l.up ? 'ok' : l.why;
    return `<div class="wifistate"><p class="note ${l.up ? 'ok' : 'bad'}" role="status">${T.pc.wifiState[key]}</p>${inUse()}</div>`;
  }
  function renderWifi() {
    const C = T.pc, f = nic(), live = Object.values(W().aps).filter(a => Net.link(W(), a.port).up), names = [...new Set(live.flatMap(a => a.nets.filter(n => n.on).map(n => n.ssid)))];
    if (names.length && !names.includes(f.ssid)) names.unshift(f.ssid);
    wins('wifi', `<div class="page">${floor() ? `<p>${C.wifiNet}: <b>${esc(f.ssid)}</b></p>` : names.length ? `<form class="dev" data-form="wifi"><div class="fs"><label class="f"><span>${C.wifiNet}</span><select id="ssid">${names.map(n => `<option ${n === f.ssid ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label><label class="f"><span>${C.wifiKey}</span><input id="wkey" value="${esc(f.key)}" autocomplete="off" autocapitalize="off" spellcheck="false"></label></div><button class="main">${C.wifiGo}</button></form>` : ''}${wifiState()}</div>`, '');
  }
  function renderInfo() {
    const ok = Net.goals(W(), S.host).every(g => Net.reach(W(), S.host, g).ok);
    app(`<div class="page"><h3>${nameOf(S.host)}</h3><p class="note ${ok ? 'ok' : 'bad'}">${ok ? T.pc.phoneOk : T.pc.phoneBad}</p>${inUse()}</div>`);
  }
  function renderClock() {
    const C = T.pc, bad = old(), [h, m] = dayTime()[0].split(':').map(Number), hand = (deg, r) => `<path d="M50 50L${(50 + r * Math.sin(deg * Math.PI / 180)).toFixed(1)} ${(50 - r * Math.cos(deg * Math.PI / 180)).toFixed(1)}"/>`;
    wins('clock', `<div class="page when2"><svg class="face" viewBox="0 0 100 100" width="104" height="104" aria-hidden="true"><circle cx="50" cy="50" r="46"/>${Array.from({ length: 12 }, (_, i) => `<path class="tick" d="M50 8v7" transform="rotate(${i * 30} 50 50)"/>`).join('')}${hand((h % 12) * 30 + m / 2, 24)}${hand(m * 6, 35)}</svg><p class="big2">${dayTime().join(', ')}</p><p class="note ${bad ? 'bad' : 'ok'}">${bad ? C.clockOld : C.clockOk}</p>${bad ? `<p><button class="main" data-do="clock">${C.clockBtn}</button></p>` : ''}</div>`, '');
  }
  function renderCmd() {
    wins('cmd', `<div class="term"><pre id="out" tabindex="0"></pre><form data-form="cmd"><label for="cmd">C:\\&gt;</label><input id="cmd" aria-label="${T.pc.cmdLabel}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"><button>${T.pc.run}</button></form></div><div class="quick">${['ipconfig /all', 'ping ', 'tracert ', 'nslookup ', 'help'].map(c => `<button data-quick="${c}">${c.trim()}</button>`).join('')}</div>`);
    print(); if (matchMedia('(hover: hover)').matches) $('#cmd').focus({ preventScroll: true });
  }
  const print = () => {
    const o = $('#out');
    if (!o) return;
    let text = ['Microsoft Windows [Version 10.0.22631.4460]', T.cmd.hello, '', ...P().term].join('\n');
    if (o.clientWidth < 560) text = text.replace(/ ?(?:\. ?){2,}:/g, ':').replace(/^ {20,}/gm, '      ');   // no room for the dotted lines of ipconfig
    o.textContent = text; o.scrollTop = o.scrollHeight;
  };
  async function command(line) {
    const me = ++S.run, pc = P(), host = S.host;
    if (line.trim()) pc.hist.push(line); pc.back = 0;
    pc.term.push('C:\\>' + line);
    for (const s of runCommand(W(), host, T.cmd, line)) {
      if (s.clear) { pc.term = []; break; }
      if (s.trail) await fly(s.trail, s.ok);
      if (me !== S.run) { pc.term.push('^C', ''); print(); return; }
      pc.term.push(s.text); print();
    }
    pc.term.push(''); print(); refresh();
  }
  function renderNet() {
    const C = T.pc, V = C.win, f = nic(), c = Net.conf(W(), S.host), field = (id, label, v, off) => `<label for="${id}">${label}:</label><input id="${id}" value="${esc(v || '')}" inputmode="decimal" autocomplete="off" ${off ? 'disabled' : ''}>`;
    const man = f.mode === 'static', dman = man || f.dnsMode === 'static', v6 = W().six ? Net.conf6(W(), S.host) : null, up = Net.link(W(), port0(S.host)).up;
    app(`<form class="set" data-form="net">${Win.win('net', V.eth, v6 ? `<div class="items"><p id="f-items">${V.items}</p><div role="group" aria-labelledby="f-items"><label class="pick"><input type="checkbox" checked disabled>${V.v4}</label><label class="pick"><input type="checkbox" id="f-six" ${f.no6 ? '' : 'checked'}>${T.nw.proto}</label></div></div>` : '', { cls: 'behind' })}
      ${Win.win('', V.props, `<div class="wtabs" aria-hidden="true"><span>${V.general}</span></div><div class="sheet"><p class="intro">${V.about}</p><fieldset>
      <label class="pick"><input type="radio" name="mode" value="dhcp" ${man ? '' : 'checked'}>${C.auto}</label><div class="gbox"><label class="pick"><input type="radio" name="mode" value="static" ${man ? 'checked' : ''}>${C.manual}:</label>
      <div class="grid">${field('f-ip', C.ip, f.ip, !man)}${field('f-mask', C.mask, f.mask, !man)}${field('f-gw', C.gw, f.gw, !man)}</div></div></fieldset><fieldset>
      <label class="pick"><input type="radio" name="dns" value="dhcp" ${dman ? '' : 'checked'} ${man ? 'disabled' : ''}>${C.dnsAuto}</label><div class="gbox"><label class="pick"><input type="radio" name="dns" value="static" ${dman ? 'checked' : ''}>${C.dnsManual}:</label>
      <div class="grid">${field('f-dns', C.dns1, f.dns, !dman)}</div></div></fieldset></div>
      <div class="row"><p role="status" class="${S.note ? S.note[0] : ''}">${S.note ? S.note[1] : ''}</p><button class="main">${V.ok}</button><button type="button" data-do="undo">${V.cancel}</button></div>`, { shut: V.shut, dialog: true, cls: 'front' })}
      ${Win.win('note', V.details, `<dl class="usage">${[[V.dhcp, man ? V.no : V.yes], ['IPv4: ' + C.ip, c.ip], ['IPv4: ' + C.mask, up && c.mask], ['IPv4: ' + C.gw, c.gw], ['IPv4: ' + C.dns, c.dns], ...(v6 ? [['IPv6: ' + C.ip, v6.ip || v6.local]] : [])].map(([k, v]) => `<dt>${k}</dt><dd>${v || '–'}</dd>`).join('')}</dl>`, { cls: 'details' })}</form>`);
  }
  function radios() {
    const man = tool.querySelector('[name=mode][value=static]').checked, auto = tool.querySelector('[name=dns][value=dhcp]');
    auto.disabled = man; if (man) tool.querySelector('[name=dns][value=static]').checked = true;
    ['f-ip', 'f-mask', 'f-gw'].forEach(i => { $('#' + i).disabled = !man; }); $('#f-dns').disabled = auto.checked;
  }
  function saveNet() {
    const E = T.pc.err, v = i => $('#f-' + i).value.trim(), man = tool.querySelector('[name=mode][value=static]').checked, dman = tool.querySelector('[name=dns][value=static]').checked;
    const note = tool.querySelector('.set [role=status]'), fail = k => { note.className = 'bad'; note.textContent = E[k]; };
    if (man) { const c = Net.check(v('ip'), v('mask')); if (c !== 'ok') return fail(c); if (v('gw') && Net.num(v('gw')) <= 0) return fail('gw'); }
    if (dman && v('dns') && Net.num(v('dns')) <= 0) return fail('dns');
    const f = nic(); f.released = false; f.mode = man ? 'static' : 'dhcp'; f.dnsMode = dman ? 'static' : 'dhcp';
    if (man) Object.assign(f, { ip: v('ip'), mask: v('mask'), gw: v('gw') });
    if (dman) f.dns = v('dns'); if ($('#f-six')) f.no6 = !$('#f-six').checked;
    P().page = null; P().printed = null;
    const c = Net.conf(W(), S.host);
    S.note = c.src === 'dup' ? ['bad', E.dup] : man && f.gw && !Net.same(f.gw, f.ip, f.mask) ? ['bad', E.gwnet] : ['good', T.pc.saved];
    renderPc(); refresh(); S.note = null;
  }

  /* ===== Tools of the administrator, company levels ===== */
  const termNow = () => { const t = Console.toolNow(L, S.ui); return t === 'sh' ? 'sh' : 'ps'; };
  function showTerm() { const o = $('#out'); if (!o) return; o.textContent = (termNow() === 'ps' ? 'Windows PowerShell\n' + T.cmd.hello + '\n\n' : 'Linux lx1\n' + T.cmd.hello + '\n\n') + S.term[termNow()].join('\n'); o.scrollTop = o.scrollHeight; }
  /* Runs something that changes the company, then tells what happened: a mistake, a person who can work again, or simply "done" */
  function admin(fn, text) {
    const E = T.sys, before = works().filter(x => x.ok).map(x => x.pc), mistake = fn(W()); let note; if (mistake === null) return false; if (L.full) L.full.apply(S.w);
    if (mistake) { Sound.play('lost'); note = ['bad', E.err[mistake] || mistake]; }
    else {
      /* a call with a deadline is answered as soon as the service runs again, even if its start type is still missing */ const helped = s => s.done(W()) || (s.p.due && s.k === 'svcdown' && W().srv[s.p.m].svc[s.p.s].on);
      const more = Sys.tick(W()); for (const s of L.steps) if (!S.closed.includes(s.id) && helped(s)) S.closed.push(s.id);
      const glad = works().filter(x => x.ok && !before.includes(x.pc)).map(x => nameOf(x.pc)); Sound.play(more ? 'lost' : glad.length ? 'link' : 'plug');
      note = more ? ['bad', E.say.spread(more)] : ['ok', ((typeof text === 'function' ? text() : text) || E.say.done) + (glad.length ? ' ' + E.say.works(glad.join(', ')) : '')]; if (L.limit) note[1] += ' ' + E.rule.count(W().n, L.limit);
      const calls = L.next(W()); if (calls) { note[1] += ' ' + E.rule.fresh(calls); Sound.play('ring'); }
    }
    S.ui.msg = note; refresh(); if (!two() && S.view !== 'room') say(note[1]); return !mistake;
  }
  function operate(op, ...more) {
    let told = null; const ok = admin(w => { const bad = Console.run(w, op, ...more); told = bad ? null : Console.told(T, w, op); return bad; }, () => told && told.text), [name] = op.split('|'); if (!ok) return; if (told && told.sound) Sound.play(told.sound);
    const now = { gnew: () => ({ gpo: Object.keys(W().gpo).pop() }), group: () => ({ group: more[0].trim() }), publish: () => more[0] && ({ share: more[0].trim() }), unit: () => ({ ou: more[0].trim() }), create: () => ({ user: '' }), remove: () => ({ user: '' }) }[name];
    if (now && now()) { Object.assign(S.ui, now()); renderRoom(); }
  }
  /* A field is stored at once, but drawn again later: otherwise the click or the Tab key that left the field would be lost */
  let down = false, later = null;
  const flush = () => { if (!later || down) return; const f = later; later = null; if (L && L.sys && S && !S.won) f(); };
  addEventListener('pointerdown', () => { down = true; }, true); for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => { down = false; if (later) setTimeout(flush, 0); }, true);
  function field(e) {
    const v = e.type === 'checkbox' ? e.checked : e.value, wrong = Console.set(Sys.clone(W()), e.dataset.cfg, v), box = $('.adm .msg');
    e.classList.toggle('wrong', !!wrong); e.setAttribute('aria-invalid', !!wrong);
    if (wrong) { Sound.play('lost'); S.ui.msg = ['bad', T.sys.err[wrong]]; box.className = 'msg note bad'; box.textContent = T.sys.err[wrong]; return; }
    later = () => admin(w => Console.set(w, e.dataset.cfg, v), T.sys.say.saved); if (!down) setTimeout(flush, 0);
  }
  /* the arrows in the tools: where was I before? Not saved with the game */
  let past = [], next = [];
  const now2 = () => ({ ...S.ui, msg: null }), leave = () => { past.push(now2()); next = []; if (past.length > 40) past.shift(); }, wander = back => { const [a, b] = back ? [past, next] : [next, past]; if (!a.length) return; b.push(now2()); S.ui = a.pop(); renderRoom(); };
  function setUi(list) { for (const x of list.split(';')) { const i = x.indexOf('|'); S.ui[x.slice(0, i)] = x.slice(i + 1); } S.ui.msg = null; }
  /* On phones a long list of tools stands above the open one: go to its heading */
  function toHeading() { const h = $('.winbar'); if (h && !two() && L.tools.length > 10) h.scrollIntoView({ block: 'start' }); }
  function openTool(t, more) { leave(); S.ui.tool = t; S.ui.msg = null; if (more) setUi(more); roomBox.scrollTop = 0; if (!two() && S.view !== 'room') show('room'); else renderRoom(); toHeading(); const c = $('#cmd'); if (c && matchMedia('(hover: hover)').matches) c.focus({ preventScroll: true }); }
  function shell(line) {
    const t = termNow(), list = S.term[t]; if (line.trim()) S.hist.push(line); S.back = 0;
    list.push((t === 'ps' ? 'PS C:\\> ' : 'admin@lx1:~$ ') + line); let r;
    admin(w => { r = Shell[t](w, line, T.sys); if (Cmds.counts(line, r)) S.cmds = (S.cmds || 0) + 1; return r.did && !r.bad ? undefined : null; }); if (!r.did || r.bad) { S.ui.msg = null; refresh(); }
    if (r.clear) S.term[t] = []; else list.push(...r.out, ''); if (list.length > 400) list.splice(0, list.length - 400); showTerm();
  }
  /* The Tab key completes a command or an option, the other button brings back the last command. On phones there are buttons for both */
  function complete() { const c = $('#cmd'), next = c && termNow() === 'ps' && Cmds.complete(c.value); if (next) c.value = next; return !!next; }
  function term(k) { const c = $('#cmd'); if (k === 'up') { S.back = Math.min(S.hist.length, (S.back || 0) + 1); c.value = S.back ? S.hist[S.hist.length - S.back] : ''; } else complete(); c.focus({ preventScroll: true }); }
  function renderCalls() { tool.innerHTML = Desk.calls(T, L, W(), works(), S.host, S.need, S.closed, S.cmds); }

  /* ===== The floating plan and the yellow note, see plan.js. S.plan = { open, pins, note }: is the window open, which lines are on the note, is the note on the page ===== */
  const planBox = $('#planwin'), pad = $('#pad'), planNow = () => S.plan = S.plan || { open: false, pins: [], note: true }; let lookup = '', planAt = {}; try { planAt = JSON.parse(store('ng-plan')) || {}; } catch (e) {}
  function renderPlan() {
    const off = !S || !L || $('#game').hidden || talking(), b = $('#plan'); b.hidden = off; if (off) { planBox.hidden = pad.hidden = true; if ($('#game').hidden) { planBox.innerHTML = pad.innerHTML = lookup = ''; } root.style.removeProperty('--stick'); return; }
    const p = planNow(), rows = X().plan, key = [L.id, L.seed, L.rank, lang].join(), book = L.sys && !L.full, label = book ? T.sys.tabs.plan : T.plan.title; p.pins = p.pins.filter(i => rows[i]);
    if (key !== lookup) { lookup = key; planBox.innerHTML = Plan.html(T, label, rows, Desk.words(T, false)); b.innerHTML = Plan.button(book ? T.sys.tabs.plan : T.tabs.plan); pad.innerHTML = ''; }
    b.setAttribute('aria-expanded', p.open); planBox.hidden = !p.open; planBox.querySelectorAll('[data-pin]').forEach(x => { const on = p.pins.includes(+x.dataset.pin); x.setAttribute('aria-pressed', on); x.closest('tr').className = on ? 'on' : ''; }); planBox.querySelector('[data-plan=note]').hidden = p.note || !p.pins.length;
    pad.hidden = !p.note || !p.pins.length; if (!pad.hidden && pad.dataset.for !== key + p.pins) { pad.dataset.for = key + p.pins; pad.innerHTML = Plan.note(T, rows, p.pins); } if (pad.hidden) pad.dataset.for = '';
    placePlan();
  }
  /* Network levels: over the room, because the settings are on the right. Company levels: over the calls, because the tools are on the left */
  function placePlan() {
    if (two()) { const a = (L.sys ? tool : roomBox).getBoundingClientRect(); Plan.place(planBox, pad, { left: a.left, right: a.right, top: a.top, bottom: L.sys ? $('#plan').getBoundingClientRect().top : a.bottom }, planAt); } else Plan.place(planBox, pad, null, planAt);
    if (two() || pad.hidden) root.style.removeProperty('--stick'); else root.style.setProperty('--stick', pad.parentElement.offsetHeight + 68 + 'px');      // a field that gets the keyboard must not end up under the note
  }
  function plan(k) {
    const p = planNow(), focus = e => e && e.focus({ preventScroll: true });
    if (k === 'away') { p.note = false; renderPlan(); focus($('#plan')); } else if (k === 'note') { p.note = true; renderPlan(); focus(planBox.querySelector('[data-pin]')); } else { p.open = k === 'open' || (k !== 'close' && !p.open); renderPlan(); if (!p.open) focus($('#plan')); } soon();
  }
  function pin(i) { const p = planNow(); i = +i; p.pins = p.pins.includes(i) ? p.pins.filter(x => x !== i) : [...p.pins, i].sort((a, b) => a - b); p.note = true; Sound.play('plug'); renderPlan(); }
  /* The tick shows for a moment that the address is in the clipboard */
  async function copy(x, b) { const ok = await Plan.copy(x), told = $('#told'); told.textContent = ''; told.textContent = ok ? T.plan.copied(x) : T.plan.nocopy; if (!ok) { say(T.plan.nocopy); return; } b.classList.add('did'); clearTimeout(b.wait); b.wait = setTimeout(() => b.classList.remove('did'), 1600); }
  for (const [e, what] of [[planBox, 'win'], [pad, 'pad']]) Plan.movable(e, what, two, (k, at) => { planAt[k] = at.map(Math.round); store('ng-plan', JSON.stringify(planAt)); });

  /* ===== Help ===== */
  /* One sentence about the state of the chosen device. Also covers mistakes that no step describes */
  function diagnosis() {
    if (L.sys) return Desk.diagnosis(T, L, W(), works(), S.host, S.need);
    const D = T.help.state, w = W(), all = works(), bad = all.filter(x => !x.ok), A = Net.layers(w, S.host), i = A.findIndex(l => l.state === 'bad'), l = A[i];
    if (!bad.length) { const open = gaps(); return open.length ? `${T.help.gaps}</p><ul>${open.map(g => `<li>${X().never[g.id]}</li>`).join('')}</ul><p>` : D.all; }
    if (i < 0 && bad[0].pc === 'cust') return D.shop[bad[0].tests[0].r.code] || D.shop.closed;
    if (i < 0) return (A[0].state === 'warn' ? D.slow : D.done) + (bad.some(x => x.pc !== S.host) && several() ? ' ' + T.reply.count(all.length - bad.length, all.length, nameOf(bad[0].pc)) : '');
    if (i === 0) return D[l.why] || D.nocable;
    if (l.code === 'vpn') return D.vpn[l.why];
    if (l.code === 'vlan') return Net.conf(w, S.host).seg.nics.includes('recorder.eth') ? D.vlan : D.wrongnet;
    if (l.code === 'nodns' || l.code === 'dnsdown') return D.dns;
    return (D[l.code] || D.ip).replace('443', A.goal.port);
  }
  /* Reception has two wall sockets. The texts name the one in which the PC cable really is */
  function atSocket() {
    const c = L.scene === 'reception' && W().cables.desk, p = c && [c.a, c.b].find(x => x && x.startsWith('wall.')), old = L.socket && L.socket.slice(5);
    return t => p ? t.replace(new RegExp(`\\b${old}\\b`, 'g'), p.slice(5)) : t;
  }
  function renderHelp() {
    const H = T.help, now = nearest(), open = S.open || (now && now.id), at = atSocket(), due = L.special === 'calls';
    tool.innerHTML = `<div class="help"><div class="now">${due && now ? Desk.nextCall(T, L, S.closed, now) : `<b>${H.now}${several() ? ', ' + nameOf(S.host) : ''}</b><p>${diagnosis()}</p>`}</div><h2>${H.title}</h2><ol>` + F().steps.map((s, i) => {
      if (!here(s)) return '';
      const x = X().steps[s.id], done = s.done(S.w), seen = S.help[s.id] || 0, is = open === s.id, first = is && !done && Kit.before(F(), S.w, s, S.closed);
      return `<li class="${done ? 'done' : s === now ? 'cur' : ''}"><button class="head" data-step="${s.id}" aria-expanded="${is}"><b>${i + 1}</b><span>${at(x.title)}<small>${F().ad ? T.two[s.sys ? 'ad' : 'net'] + ', ' : ''}${s.sys || (L.sys && !L.full) ? T.sys.layer : H.layer} ${s.layer}, ${done ? H.done : H.todo}${due ? ', ' + Desk.deadline(T, L, S.closed, s) : ''}</small></span><i>${done ? '✓' : is ? '–' : '+'}</i></button>` + (is ? `<div class="body">
        ${first ? `<p class="first"><b>${H.first1}: ${at(X().steps[first.s.id].title)}.</b> ${H.firstWhy[first.why]}</p>` : ''}${seen > 0 ? `<p><b>${H.hintHead}:</b> ${at(x.hint)}</p>` : ''}${seen > 1 ? `<b>${H.solHead}:</b><ol class="sol">${x.solution.map(l => `<li>${at(l)}</li>`).join('')}</ol><p class="why"><b>${H.whyHead}:</b> ${at(Why.text(lang, F(), s, x))}</p>` : ''}
        <div class="row">${first ? `<button class="main" data-step="${first.s.id}">${H.toFirst}</button>` : ''}${seen < 1 ? `<button class="${first ? '' : 'main'}" data-reveal="1">${H.hint}</button>` : ''}${seen < 2 ? `<button class="${seen && !first ? 'main' : ''}" data-reveal="2">${H.solution}</button>` : done || first ? '' : `<button class="main" data-go="${s.id}">${H.go}</button><button data-solve="${s.id}">${H.doIt}</button>`}</div></div>` : '') + '</li>';
    }).join('') + '</ol></div>';
  }
  function reveal(n) {
    const id = S.open || nearest().id, seen = S.help[id] || 0;
    S.open = id;
    if (n > seen) { if (seen < 1 && n >= 1) S.hints++; if (n === 2) S.solutions++; S.help[id] = n; }
    renderHelp(); const b = tool.querySelector('.body .main') || tool.querySelector(`[data-step="${id}"]`); if (b) b.focus({ preventScroll: true });
  }
  /* The hint and the help section are about the fault that the chosen person has right now. Where the order counts (deadlines, an emergency, building something new, the tickets with a story), and if no single step helps this person, it is the next one in the list. Never one that another step has to come before */
  function nearest() {
    if (F().ad) { const s = step(), x = s && Kit.before(F(), S.w, s, S.closed); return x ? x.s : s; }
    const first = s => { const x = s && Kit.before(L, W(), s, S.closed); return x ? x.s : s; }, code = w => { const x = (L.sys ? SysLevels.works(L, w) : Kit.works(L, w)).find(x => x.pc === S.host); return x && !x.ok ? JSON.stringify([L.sys ? x.bad.code : '', x.tests.map(t => t.ok), L.sys ? '' : x.tests.map(t => t.r && t.r.code)]) : ''; }, now = ['calls', 'build', 'spread', 'silent'].includes(L.special) || L.run || L.grade === 'hw' || !L.steps[0].k ? '' : code(W());
    if (now) for (const s of L.steps) if (here(s) && !s.done(W()) && !(s.kind && s.kind.wait && s.kind.wait(W()))) { const w = JSON.parse(JSON.stringify(W())); try { s.solve(w); if (s.done(w) && code(w) !== now) return first(s); } catch (e) { /* not possible yet */ } } return first(step());
  }
  function hint() { const s = nearest(); S.open = s ? s.id : null; show('help'); if (s && !S.help[s.id]) reveal(1); }
  function goTo(id) {
    if (F().ad) part(F().steps.find(x => x.id === id).sys ? 'ad' : 'net');
    const s = L.steps.find(x => x.id === id);
    if (L.sys) { const u = s.p.u; if (u && L.pcs.includes(u)) { S.host = u; S.need = null; } leave(); S.ui = { ...S.ui, group: '', comp: '', gpo: '', ...s.ui, tool: s.tool, msg: null }; if (s.ui.user && W().users[s.ui.user] && W().users[s.ui.user].deleted) S.ui.user = ''; roomBox.scrollTop = 0; show('room'); toHeading(); return; }
    if (s.pc) S.host = s.pc;
    if (s.app) S.app = s.app;
    if (s.dev) S.dev = s.dev;
    if (s.url) { P().url = s.url; P().page = null; }
    show(s.view);
  }
  function solve(id) {
    if (F().ad) { const s = F().steps.find(x => x.id === id); s.solve(S.w); S.hand = null; S.open = null; if (!L.sys) forget(); else S.ui.msg = null; Sound.play(s.done(S.w) ? 'plug' : 'lost'); render(); soon(); say(s.done(S.w) ? T.help.did : T.help.first); const b = tool.querySelector('[aria-expanded=true]'); if (b) b.focus({ preventScroll: true }); return; }
    const s = L.steps.find(x => x.id === id);
    if (L.sys) { S.open = null; admin(w => { s.solve(w); return s.done(w) ? undefined : T.help.first; }, T.help.did); say(S.ui.msg[1]); return; }
    change(() => { s.solve(W()); S.hand = null; S.open = null; forget(); });
    say(T.help.did); const b = tool.querySelector('[aria-expanded=true]'); if (b) b.focus({ preventScroll: true });
  }

  /* ===== Closing the ticket ===== */
  /* What the person at this device says */
  function complaint(x) {
    const R = T.reply; if (x.pc === 'cust') return R.noshop; const l = Net.link(W(), port0(x.pc)), bad = x.tests.filter(t => !t.ok), failed = id => bad.some(t => t.id === id), ok = id => x.tests.some(t => t.ok && t.id === id), net = bad.find(t => t.id === 'web');
    if (x.pc === 'phone') return R.nophone;
    if (!l.up) return l.why === 'key' || radio(x.pc) ? R.nowifi : R.down;
    if (Net.conf(W(), x.pc).seg.storm) return W().ports['ds.1'] ? R.storm : several() ? R.dead : R.none;
    if (['cert', 'clock'].includes(bad[0].r.code)) return R.cert;
    if (net) return net.r.step === 'dns' ? R.dns : failed('print') ? R.nothing : ok('print') ? R.noweb : R.none;
    return failed('dc') ? R.nodc : failed('intranet') ? R.nointranet : failed('print') ? R.noprint : failed('six') ? R.nosix : R.nocam;
  }
  /* The button says that a test run is on its way: for screen readers and for tests/play.py */
  let asks = 0;
  async function ask() {
    if (talking()) { onward(); return; }
    if (S.won) { play(L.id, true); return; }
    const me = ++asks, b = $('#ask'); b.setAttribute('aria-busy', 'true');
    await testRun(); if (me === asks) b.removeAttribute('aria-busy');
  }
  async function testRun() {
    if (F().ad) { await testBoth(); return; }
    if (L.sys) {
      const me = ++S.run, all = works(), bad = all.filter(x => !x.ok), open = bad.length ? [] : gaps(), x = bad.find(y => y.pc === S.host) || bad[0] || all.find(y => y.pc === S.host), R = T.sys.reply;
      if (x.pc !== S.host || S.need) { S.host = x.pc; S.need = null; render(); }
      const r = Desk.shown(x, null); await fly(Desk.trail(x.pc, r), r.ok); if (me !== S.run) return;
      if (bad.length) { say(`${T.reply.count(all.length - bad.length, all.length, nameOf(x.pc))} ${silent() ? T.sys.rule.silentSay : Desk.said(T, x)}`); return; }
      if (open.length && open[0].wave) { const n = L.next(W(), true); Sound.play('ring'); refresh(); say(T.sys.rule.fresh(n)); return; }
      if (open.length) { Sound.play('lost'); say((open[0].step || (open[0].x && open[0].x.id.startsWith('hw')) ? R.gap : open[0].x ? R.excess : '') + Desk.gap(T, L, W(), open[0])); return; }
      finish(); return;
    }
    const me = ++S.run, all = works(), bad = all.filter(x => !x.ok), open = bad.length ? [] : gaps(), who = bad.length ? bad[0].pc : open.length && open[0].pc || S.host;
    if (who !== S.host && L.pcs.includes(who)) { S.host = who; render(); }
    const x = all.find(y => y.pc === who), r = x && (x.tests.find(t => !t.ok) || x.tests[0]).r;
    await fly(r && r.trail || [who], !bad.length);
    if (me !== S.run) return;
    if (bad.length) { say((floor() ? T.reply.count(all.length - bad.length, all.length, nameOf(who)) + ' ' : several() ? nameOf(who) + ': ' : '') + complaint(bad[0])); return; }
    if (open.length) { Sound.play('lost'); say(X().never[open[0].id]); return; }
    finish();
  }
  /* First the network, then the domain, then what must not work. The game goes to the side with the problem */
  async function testBoth() {
    if (later) { down = false; flush(); } const me = ++S.run, G = F(), all = Kit.works(G, S.w), bad = all.filter(x => !x.ok), x = bad[0], t = x && x.tests.find(y => !y.ok), at = !x ? '' : ['signin', 'share'].includes(t.id) ? 'ad' : 'net', open = x ? [] : Kit.gaps(G, S.w), g = open[0];
    if (x || (g && g.pc)) { part(at || 'net'); const h = at === 'ad' ? G.who[x.pc] : x ? x.pc : g.pc; if (S.host !== h || S.need) { S.host = h; S.need = null; render(); } }
    if (at === 'ad') await fly(Desk.trail(S.host, t.r), false); else { const r = Kit.works(G, S.w).find(y => y.pc === (S.w.hosts[S.host] ? S.host : G.pcs[0])); if (!L.sys) await fly((x ? t : r.tests[0]).r.trail || [S.host], !x); } if (me !== S.run) return;
    if (x) { say(T.reply.count(all.length - bad.length, all.length, at === 'ad' ? nameOf(S.host) : nameOf(x.pc)) + ' ' + (at === 'ad' ? T.sys.code[t.r.code][2] : complaint({ ...x, tests: x.tests.filter(y => !['signin', 'share'].includes(y.id)) }))); return; }
    if (g) { Sound.play('lost'); say(X().never[g.id]); return; }
    part('net'); finish();
  }
  function finish() {
    tick(); S.since = 0;
    const time = Math.round(S.used), old = solved[L.id], better = old && [S.solutions - old.solutions, S.hints - old.hints, time - old.time].find(x => x);
    S.won = { time, slow: !L.sys && L.pcs.some(p => Net.link(W(), port0(p)).speed === 100) };
    const best = !old || better < 0 ? { time, hints: S.hints, solutions: S.solutions } : { ...old };
    const passed = S.exam ? Math.min(time, (old && old.exam) || Infinity) : old && old.exam; if (passed) best.exam = passed; else if (S.exam) best.exam = 1;
    for (const k of ['call', 'note', 'medal']) if (old && old[k]) best[k] = 1; if (medal()) best.medal = 1; if (Talk.goodCall(S.talk)) best.call = 1;
    if (!made()) { solved[L.id] = best; store('ng-solved', JSON.stringify(solved)); }
    const before = skill.again[L.id], day = today(); skill = Skill.note(skill, L, S.help, day); keepSkill();
    const back = skill.again[L.id]; if (back && back !== before) S.won.back = back.due ? Skill.between(day, back.due) : 0;
    if (talks && L.id !== 'day') S.report = Talk.report(L, Date.now() % 9973, !!old);
    S.view = S.side = 'win'; S.hand = null; Sound.play('win'); render(); say(''); save(); if (S.report) scrollTo(0, 0);
  }
  const medal = () => !!L.only && !S.hints && !S.solutions && (S.cmds || 0) <= L.medal;      // tickets with commands only
  const made = () => L.id === 'rnd' || L.id === 'day';      // tickets without a place in the list
  /* What the result means for the practice: when the level comes back, or how the three tickets went */
  function practised() {
    const K = T.skill, set = skill.set; if (L.id !== 'day') return S.won.back === undefined ? '' : `<p class="result">${S.won.back ? K.back(S.won.back) : '✓ ' + K.learnt}</p>`;
    return !set || Skill.running(skill) ? '' : `<p class="result ok">✓ ${K.finish([...set.res].filter(x => x === '4').length, set.list.length)}</p>${set.topics.map(t => `<p class="result">${K.change(K.topic[t], set.was[t], Skill.score(skill, t))}</p>`).join('')}`;
  }
  function renderWin() {
    const V = T.win, next = num(L) ? Path[Path.indexOf(L) + 1] : L.gn && GROUPS[L.grade][L.gn], late = L.special === 'calls' ? Desk.late(L, S.closed).length : -1, R = T.sys.rule, used = L.limit && W().n;
    tool.innerHTML = `<div class="win"><h2>${V.title}</h2><p class="quote">${X().quote}</p>${S.exam ? `<p class="note ok">${V.exam}</p>` : ''}${late < 0 ? '' : `<p class="medal${late ? '' : ' gold1'}">${late ? T.sys.due.some(L.steps.length - late) : '★ ' + T.sys.due.medal}</p>`}${!L.limit ? '' : `<p class="medal${used > L.limit ? '' : ' gold1'}">${used > L.limit ? R.over(used, L.limit) : '★ ' + R.medal(used)}</p>`}${!L.only ? '' : `<p class="medal${medal() ? ' gold1' : ''}">${medal() ? '★ ' + T.sys.only.medal(S.cmds || 0) : (S.cmds || 0) > L.medal ? T.sys.only.over(S.cmds, L.medal) : T.sys.only.helped}</p>`}${made() ? '' : `<p>${starRow(solved[L.id] && S)}</p>`}<p class="score"><span>${V.time} <b>${clock(S.won.time)}</b></span>${L.repair ? `<span>${V.plugs} <b>${S.plugs}</b></span>` : ''}${S.exam ? '' : `<span>${V.hints} <b>${S.hints}</b></span><span>${V.solutions} <b>${S.solutions}</b></span>`}</p>${Talk.results(T, S.talk, S.report)}${practised()}
      <div class="row">${next ? `<button class="main" data-play="${next.id}">${T.sys.menu.next}</button>` : L.id === 'rnd' ? `<button class="main" data-random="${L.rank}">${T.sys.menu.random}</button>` : L.id === 'day' && Skill.running(skill) ? `<button class="main" data-practice="on">${T.skill.nextTicket}</button>` : ''}<button class="${L.id === 'day' && !Skill.running(skill) ? 'main' : ''}" data-do="menu">${V.menu}</button></div>${S.won.slow ? `<p class="slow">${V.slow}</p>` : ''}
      <h3>${L.grade === 'project' ? V.built : V.head}</h3><ol>${L.steps.map(s => `<li><b>${L.sys ? T.sys.layer : V.layer} ${s.layer}</b><div>${X().steps[s.id].was}<small>${X().steps[s.id].learn}</small></div></li>`).join('')}</ol></div>`;
  }

  const renderTool = () => ({ calls: renderCalls, bench: renderBench, pc: renderPc, dev: renderDev, help: renderHelp, win: renderWin })[view()]();
  function render() { together(() => { renderHeader(); renderFrame(); renderPath(); renderOsi(); if (!roomBox.hidden) renderRoom(); if (!tool.hidden) renderTool(); renderPlan(); }); }
  function show(v) {
    S.view = v; if (v !== 'room') S.side = v;
    S.run++; if (v !== 'room' && !two()) S.hand = null;
    why = null; tool.innerHTML = ''; tool.scrollTop = 0; render(); say(L.sys ? '' : v === 'room' ? (S.hand ? T.say.held : T.say.start) : '');
  }
  function choose(pc) { if (pc === S.host) return; S.host = pc; if (S.app === 'none') S.app = null; if (L.sys && S.ui.tool === 'hw' && W().pcs[pc]) { S.ui.m = pc; S.ui.msg = null; } if (L.sys && !L.size) Object.assign(S.ui, { user: pc, mbox: '', msg: null }); S.need = null; S.run++; S.note = null; keep(render); }

  /* ===== Input ===== */
  const act = {
    question, area, practice, train, rate, hear: n => { if (!Sound.on) { Sound.on = true; store('ng-sound', 'on'); renderHeader(); keep(renderMenu); } Sound.play(n); }, topics: () => { allTopics = !allTopics; keep(() => { $('#skills').innerHTML = skillHtml(); }); }, file: k => files[k](), op: o => operate(o), tool: (t, b) => openTool(t, b.dataset.ui), ui: x => { if (x === 'back' || x === 'fwd') return wander(x === 'back'); leave(); setUi(x); renderRoom(); }, term, part: x => { setUi('part|' + x); renderRoom(); }, need: n => { S.need = n; S.run++; keep(render); },
    random: r => { const seed = 10000 + Math.floor(Math.random() * 90000); running.rnd = { seed, rank: +r }; running.rnd = fresh(levelOf('rnd')); play('rnd'); },
    play, over: id => play(id, true), view: show, half: part, plan, pin, port: onPort, step: id => { const next = nearest(), cur = S.open || (next && next.id); S.open = cur === id ? 'none' : id; keep(renderHelp); if (cur !== id) { const b = tool.querySelector(`.head[data-step="${id}"]`); b.closest('li').scrollIntoView({ block: 'nearest' }); if (!document.activeElement || document.activeElement === document.body) b.focus({ preventScroll: true }); } }, reveal: n => reveal(+n), go: goTo, solve,
    host: choose, open: pc => { S.host = pc; if (S.app === 'none') S.app = null; show('pc'); }, locked: k => say(k === 'wan' ? T.say.wan : T.say.locked[k]),
    layer: n => { S.sel = S.sel === +n ? null : +n; keep(renderOsi); }, close: () => { S.sel = null; renderOsi(); },
    app: a => { S.app = a; S.run++; keep(renderPc); }, quick: c => { if (L.sys) { shell(c); return; } const i = $('#cmd'); i.value = c; i.focus(); if (!/ $/.test(c)) { i.value = ''; command(c); } },
    wire: x => { S.slots[S.slots.indexOf(null)] = x; renderBench(); const b = tool.querySelector('.loose button:not(:disabled)') || tool.querySelector('[data-do=crimp]'); b.focus({ preventScroll: true }); },
    slot: i => { S.slots[+i] = null; keep(renderBench); },
    ios: c => { const i = $('#cmd'); if (c === '?') tell(i.value + '?'); else if (/[ /]$/.test(c)) { i.value = c; i.focus({ preventScroll: true }); } else tell(c); }, iokey: ioKey,
    publish: d => { press(w => w.hosts[d].forwards.push({ port: '', to: '', inner: '', on: true })); const f = [...tool.querySelectorAll('[data-cfg$="|port"]')].pop(); if (f) f.focus(); }, drop: k => { const [d, i] = k.split('|'); press(w => w.hosts[d].forwards.splice(+i, 1)); },
    dev: d => { S.dev = d; why = null; tool.scrollTop = 0; keep(renderDev); }, cell: k => press(w => Devices.cell(w, k)), toggle: p => press(w => flip(w, p)), renew: d => press(w => { w.hosts[d].cert = 'ok'; }), keep: d => press(w => { w.sets[d].saved = L.saved(w); }),
    rule: k => press(w => { const [d, i] = k.split('|'), r = w.hosts[d].rules[i]; r.act = r.act === 'allow' ? 'block' : 'allow'; }),
    move: k => { const [d, i, by] = k.split('|').map((x, n) => n ? +x : x); press(w => { const r = w.hosts[d].rules; r.splice(i + by, 0, r.splice(i, 1)[0]); }); const b = $(`[data-move="${d}|${i + by}|${by}"]:not(:disabled)`) || $(`[data-rule="${d}|${i + by}"]`); if (b) b.focus({ preventScroll: true }); },
    buy: k => { const [x, n] = k.split('|'); why = null; W().order[x] += +n; keep(renderDev); },
    order: () => { const r = L.judge(W().order); if (r !== 'ok') { why = r; renderDev(); Sound.play('lost'); return; } Sound.play('plug'); press(L.buy, T.say.bought); },
    do: k => ({
      take() { Sound.play('unplug'); change(() => { bench().a = bench().b = null; S.hand = null; }); renderBench(); }, cut() { change(() => { bench().ends.b = { wires: null }; S.slots.fill(null); S.hand = null; }); renderBench(); },
      clear() { S.slots.fill(null); renderBench(); }, crimp() { S.plugs++; Sound.play('crimp'); bench().ends.b = { wires: S.slots.slice() }; refresh(); renderBench(); tool.querySelector('[data-do=test]').focus({ preventScroll: true }); },
      test: testCable, back() { show('room'); }, print: printPage, menu: openMenu, clock() { press(w => { w.hosts[S.host].clock = 'ok'; }); }, undo() { keep(renderPc); }, shut() { S.app = 'none'; S.run++; renderPc(); tool.querySelector('[data-app]').focus({ preventScroll: true }); }
    })[k]()
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('button,[data-port],[data-plug],[data-open],[data-locked],[data-part],[data-half]');
    if (!b) return;
    if (b.dataset.copy) copy(b.dataset.copy, b); else if (b.id === 'plan') plan(); else if (b.id === 'hint') hint(); else if (b.id === 'ask') ask(); else if (b.id === 'skip') onward(true); else if (b.id === 'tomenu') openMenu();
    else if (b.id === 'lang') { lang = lang === 'en' ? 'de' : 'en'; store('ng-lang', lang); T = Texts[lang]; if (S) S.run++; if ($('#game').hidden) { renderHeader(); renderMenu(); } else { render(); say(''); } }
    else if (b.id === 'theme') { const n = root.dataset.theme === 'night' ? 'day' : 'night'; root.dataset.theme = n; store('ng-theme', n); }
    else if (b.id === 'sound') { Sound.on = !Sound.on; store('ng-sound', Sound.on ? 'on' : 'off'); renderHeader(); if (checking) renderMenu(); Sound.play('plug'); }
    else if (b.dataset.plug) { if (e.detail === 0) onPlug(b.dataset.plug); }
    else { const k = Object.keys(b.dataset).find(k => act[k]); if (k === 'tool') act.tool(b.dataset.tool, b); else if (k) act[k](b.dataset[k]); }
    if (live()) soon();
  });
  document.addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target.dataset.form;
    if (f === 'op') { const d = new FormData(e.target); operate(e.target.dataset.run, ...[...d.values()]); soon(); return; }
    if (f === 'cmd' && L.sys) { const c = $('#cmd'), l = c.value; c.value = ''; shell(l); soon(); return; }
    if (f === 'web') browse(); else if (f === 'net') saveNet(); else if (f === 'wifi') { const n = $('#ssid').value, k = $('#wkey').value.trim(); change(() => { Object.assign(nic(), { ssid: n, key: k }); forget(); }); renderPc(); }
    else if (f === 'ios') tell($('#cmd').value); else if (f === 'cmd') { const c = $('#cmd'), l = c.value; c.value = ''; command(l); }
    soon();
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'exam') { exam = e.target.checked; store('ng-exam', exam ? 'on' : 'off'); }
    else if (e.target.id === 'talks') { talks = e.target.checked; store('ng-talk', talks ? 'on' : 'off'); }
    else if (e.target.dataset.check) { checked = Check.toggle(checked, e.target.dataset.check); store('ng-check', JSON.stringify(checked)); keep(renderMenu); }
    else if (e.target.id === 'file') { if (e.target.files[0]) readFile(e.target.files[0]); }
    else if (e.target.dataset.reply) { const n = S.report; n.pick[e.target.dataset.reply] = e.target.value; if (n.miss && Talk.ready(n)) { n.miss = false; $('#talk .verdict').textContent = ''; } }
    else if (e.target.dataset.cfg) (L.sys ? field : configure)(e.target);
    else if (e.target.dataset.pick) { if (e.target.value) { const p = e.target; later = () => operate(p.dataset.pick, p.value); if (!down) setTimeout(flush, 0); } }
    else if (e.target.dataset.go) { S.ui[e.target.dataset.go] = e.target.value; S.ui.msg = null; renderRoom(); }
    else if (e.target.id === 'find') return; else if (e.target.name === 'mode' || e.target.name === 'dns') radios();
  });
  document.addEventListener('keydown', e => {
    const g = e.target.closest && e.target.closest('svg [role=button]');
    if ((e.key === 'Enter' || e.key === ' ') && g) { e.preventDefault(); const d = g.dataset; d.half ? act.half(d.half) : d.plug ? onPlug(d.plug) : d.port ? onPort(d.port) : act.open(d.open); }
    if (e.key === 'Tab' && !e.shiftKey && e.target.id === 'cmd' && (L.sys ? complete() : cli() && ioKey('tab'))) e.preventDefault();
    if (e.target.id === 'cmd' && cli() && (e.key === '?' || (e.ctrlKey && e.key.toLowerCase() === 'z' && ios(devNow()).mode.length > 1 && !['user', 'exec'].includes(ios(devNow()).mode)))) { e.preventDefault(); tell(e.key === '?' ? e.target.value + '?' : 'end'); soon(); return; }
    if (e.target.id === 'cmd' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); const pc = L.sys ? S : cli() ? ios(devNow()) : P(), h = pc.hist; pc.back = Math.max(0, Math.min(h.length, (pc.back || 0) + (e.key === 'ArrowUp' ? 1 : -1))); e.target.value = pc.back ? h[h.length - pc.back] : ''; }
    if (e.key === 'Escape' && S && S.plan && S.plan.open && e.target.closest('#planwin, #plan')) { plan('close'); return; }
    if (e.key === 'Escape' && S && S.hand) { S.hand = null; renderRoom(); say(T.say.start); }
  });
  document.addEventListener('input', e => { if (e.target.id === 'find') Desk.find(e.target.closest('.words'), e.target.value); });
  document.addEventListener('toggle', e => { const d = e.target; if (!$('#menu').hidden && d.dataset && d.dataset.chapter) chapterOpen[d.dataset.chapter] = d.open; else if (!$('#menu').hidden && d.classList && d.classList.contains('words')) wordsOpen = d.open; }, true);
  wide.addEventListener('change', () => { if (!$('#game').hidden) { if (!views().includes(view()) && !S.won) S.view = S.side; render(); } });
  addEventListener('hashchange', () => { if (location.hash === Check.HASH && !checking) openMenu(); }); addEventListener('resize', () => { if (checking && !$('#menu').hidden) keep(renderMenu); if (S && !$('#game').hidden && !talking()) placePlan(); });
  addEventListener('pagehide', () => { if (live()) save(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && live()) save(); });

  openMenu();
  window.Game = { groups: GROUPS, get state() { return S; }, get level() { return L && F(); }, play, show, render, refresh, save, plan, pin, menu: openMenu };   // for the tests
})();
