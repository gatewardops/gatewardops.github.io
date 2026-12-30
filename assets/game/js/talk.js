/* The call before a level and the ticket note after it. begin() and report() return plain data that is saved with the ticket, the rest makes texts and HTML from it.
   Who is affected, what the screen says and where the fault is, all of that is read from the world of the level. So the caller never says anything wrong.
   T = texts of one language, L = level, t = the call, n = the note */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, Net = node ? require('./net.js') : root.Net, Kit = node ? require('./kit.js') : root.Kit, Sys = node ? require('./sys.js') : root.Sys, X = node ? require('./sys-levels.js') : root.SysLevels, Lib = node ? require('./sys-kinds.js') : root.Kinds, D = node ? require('./desk.js') : root.Desk, TK = node ? require('./talk-kinds.js') : root.TalkKinds;
  const { PEOPLE } = Sys, { SYS, NET, SAME, LOOKS, FAMILY } = TK, MAX = 4, GOOD = ['screen', 'others', 'works', 'before'], POOR = ['restart', 'blame', 'version', 'password'], JOB = ['goal', 'pause', 'back', 'who'], JOBPOOR = ['mess', 'later', 'password'], AREAS = ['p', 'n', 'a', 's'], PLANS = ['wait', 'plan', 'buy', 'restart'];
  const NOBODY = ['leaver', 'stale'], SECRET = ['mspw', 'msstolen', 'badpw', 'hacked', 'newuser', 'import', 'b_users', 'wkey', 'weakkey', 'newwifi', 'adusers'], NEW = ['n18', 'p50', 'p51', 'l30', 'h10'], DARK = ['pcoff', 'hwdead', 'hwparts'], RUNS = ['pcdisk', 'hog', 'badupdate', 'pcsvc', 'hwblue', 'hwhot', 'hwslow'];
  const hash = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7), dice = seed => { let s = seed >>> 0 || 1; return n => { s = (s * 1664525 + 1013904223) >>> 0; return Math.floor(s / 4294967296 * n); }; };
  const mix = (list, rnd) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const works = (L, w) => L.sys ? X.works(L, w) : Kit.works(L, w), sign = (x, id) => { if (x.bad !== undefined) return x.ok ? '' : x.bad.code + x.bad.need; const t = x.tests.find(y => y.id === id); return t.ok ? '' : JSON.stringify([t.r.code, t.r.why]); };
  const quiet = f => { try { f(); } catch (e) { /* this step needs another one first */ } };

  /* The name of a fault in talk-kinds.js */
  const kindOf = (L, s) => L.sys ? s.k : s.k === 'rule' ? s.f.act : s.k || (SAME[L.id] || {})[s.id] || s.id, entry = (L, s) => (L.sys ? SYS : NET)[kindOf(L, s)];

  /* ===== The call ===== */
  /* Which faults does the caller notice first? Those whose repair changes what the caller sees */
  function causes(L, pc, id) {
    const see = w => sign(works(L, w).find(x => x.pc === pc), id), was = see(L.world()), now = L.steps.filter(s => !s.wave), one = now.filter(s => { const w = L.world(); quiet(() => s.solve(w)); return see(w) !== was; });
    if (one.length) return one;
    const need = now.filter(s => { const w = L.world(); for (let i = 0; i < 3; i++) now.forEach(o => { if (o !== s && !o.done(w)) quiet(() => o.solve(w)); }); return see(w) !== ''; }), low = Math.min(...need.map(s => s.layer));
    return need.filter(s => s.layer === low);
  }
  function screen(w, x) {
    const t = x.tests.find(y => !y.ok), r = t.r, port = w.hosts[x.pc].ifs[0].port, radio = w.ports[port].kind === 'radio', c = Net.conf(w, x.pc);
    if (!Net.link(w, port).up) return radio ? 'wifi' : x.pc === 'phone' ? 'phone' : 'cable';
    if (x.pc === 'phone' || t.id === 'phone') return 'phone'; if (t.id === 'six') return 'six'; if (t.id === 'print') return 'print'; if (t.id === 'cam') return 'cam';
    if (/^169\.254\./.test(c.ip || '')) return 'auto'; if (!c.ip) return 'none';
    return ['nodns', 'dnsdown', 'nxdomain'].includes(r.code) ? 'name' : r.code === 'refused' ? 'refused' : ['cert', 'clock'].includes(r.code) ? 'cert' : 'slow';
  }
  function begin(L, seed, again) {
    if (L.special === 'silent') return null;
    const rnd = dice(hash(L.id) + (seed || 0)), w = L.world(), all = works(L, w), bad = all.filter(x => !x.ok && L.pcs.includes(x.pc)), take = (list, k) => mix(list, rnd).slice(0, k);
    if (!bad.length || NEW.includes(L.id)) return { open: true, job: true, fresh: NEW.includes(L.id), list: mix([...JOB, ...take(JOBPOOR, 2)], rnd), asked: [], pick: '', areas: 'plan' };
    const x = again ? bad[rnd(bad.length)] : bad[0], fail = L.sys ? '' : x.tests.find(y => !y.ok).id, steps = causes(L, x.pc, fail), others = all.filter(y => y !== x && y.pc !== 'cust'), cust = x.pc === 'cust';
    const same = others.filter(y => !y.ok && (!L.sys || y.bad.code === x.bad.code)).map(y => y.pc), diff = others.filter(y => !y.ok && !same.includes(y.pc)).map(y => y.pc), stage = L.sys ? x.bad.stage : 0, code = L.sys ? x.bad.code : Net.together(w, () => screen(w, x));
    const early = !L.sys || stage === 2 || stage === 3 || DARK.includes(code), port = !L.sys && w.hosts[x.pc].ifs[0].port;
    return {
      open: true, ...(L.sys && !L.size ? { cloud: true } : {}), who: x.pc, code, stage, can: x.tests.filter(y => y.ok).map(y => y.id), same, diff, everybody: same.length > 1 && same.length === others.length, areas: AREAS.filter(a => steps.some(s => entry(L, s)[0].includes(a))).join(''), kinds: steps.map(s => kindOf(L, s)),
      light: L.sys ? DARK.includes(code) ? 'off' : code === 'cut' ? 'dark' : 'light' : w.ports[port].kind === 'radio' ? 'radio' : Net.together(w, () => Net.link(w, port).up) ? 'light' : 'dark', early,
      list: mix([...GOOD, ...(cust ? [] : ['light']), ...take(POOR, 2)], rnd), asked: [], pick: ''
    };
  }
  const helps = (t, q) => t.job ? JOB.includes(q) : GOOD.includes(q) || (q === 'light' && t.early), minutes = q => q === 'restart' ? 5 : 1, full = t => t.asked.length >= MAX;
  /* What the caller answers, and what the answer tells you */
  function answer(T, L, t, q) {
    const K = T.talk, A = K.a, so = t.cloud ? { ...K.so, ...K.cloudSo } : K.so, cust = t.who === 'cust', names = l => l.map(u => L.sys ? D.name(T, u) : T.dev[u]);
    if (t.job) { const k = q === 'pause' && t.fresh ? 'pauseNew' : q, s = K.job.so[k]; return [K.job.a[k], typeof s === 'function' ? s((L.sys ? T.sys.tabs : T.tabs).plan) : s]; }
    if (q === 'screen') return L.sys ? [T.sys.code[t.code][2], so.code[t.code] || so.stage[t.stage - 1]] : [K.net[t.code], so[t.code] || so.other];
    if (q === 'others') return cust ? [A.cust, so.cust] : !L.sys && t.same.length ? [A.too(names(t.same)), so.many] : t.everybody ? [A.all, so.many] : t.same.length ? [A.same(names(t.same)), so.many] : [t.diff.length ? A.diff(names(t.diff)) : A.one, !L.sys || /[pa]/.test(t.areas) ? t.diff.length ? so.mixed : so.one : t.diff.length ? so.root : so.dept];
    if (q === 'works') return cust ? [A.custWorks, so.custWorks] : t.can.length ? [A.works(t.can.map(x => L.sys ? D.needName(T, x) : K.can[x])), so.works] : RUNS.includes(t.code) ? [A.starts, so.starts] : t.stage === 4 || (t.stage === 5 && !L.size) ? [A.signin, so.signin] : [A.nothing, so.nothing];
    if (q === 'before') { const b = cust ? '' : K.before[L.sys ? t.kinds.find(k => K.before[k]) : L.id]; return b ? [b, L.id === 'n17' ? so.unknown : so.change] : [cust ? A.custBefore : A.nothingBefore, so.nochange]; }
    if (q === 'light') return [A[t.light], t.early ? so[t.light] : so.lightLate];
    if (q === 'restart') return [DARK.includes(t.code) ? A.restartOff : A.restart, so.restart];
    return [A[q], q === 'version' && cust ? so.versionCust : so[q]];
  }
  const areaNames = (T, t) => t.job ? T.talk.job.area : t.cloud ? { ...T.talk.area, ...T.talk.cloud } : T.talk.area, right = t => !!t.pick && (t.job ? t.pick === t.areas : t.areas.includes(t.pick)), where = (T, t) => [...t.areas].map(a => areaNames(T, t)[a]).join(' ' + T.talk.or + ' ');
  function lead(T, L, t) { const K = T.talk.lead; return t.job ? K.job : t.who === 'cust' ? K.cust : L.sys ? K.sys(D.name(T, t.who), dept(L, t.who)) : K.net; }
  const dept = (L, u) => { const w = L.world(); return (w.dept && w.dept[u]) || PEOPLE[u][1]; };
  function callHtml(T, L, t, exam) {
    const K = T.talk, story = D.textsOf(T, L).story, quote = /^[“„][^“”„]*[”“]$/.test(story), names = areaNames(T, t), ok = right(t), open = t.list.filter(q => !t.asked.includes(q)), asks = t.job ? K.job.ask : K.ask;
    const hello = t.job ? '' : t.who === 'cust' ? K.helloCust : L.sys ? K.hello(D.name(T, t.who), dept(L, t.who)) : L.pcs.length > 1 ? K.device(T.dev[t.who]) : '';
    return `<div class="talk"><section><h3>${K.call}</h3><div class="chat"><p class="${quote ? 'they' : 'tale'}">${story}</p>${hello ? `<p class="they">${hello}</p>` : ''}${t.asked.map(q => { const a = answer(T, L, t, q); return `<p class="you">${asks[q]}</p><p class="they">${a[0]}</p>${exam ? '' : `<p class="so ${helps(t, q) ? '' : 'poor'}">${a[1]}</p>`}`; }).join('')}</div></section>` +
      `<section><h3>${K.next} <span class="tag">${K.used(t.asked.length, MAX)}</span></h3>${full(t) ? `<p class="dim">${K.full}</p>` : `<div class="asks">${open.map(q => `<button data-question="${q}"><span>${asks[q]}</span><small>${K.minutes(minutes(q))}</small></button>`).join('')}</div>`}` +
      `<h3>${t.job ? K.start : K.where}</h3><div class="areas" role="group">${(t.job ? PLANS : AREAS).map(a => `<button data-area="${a}" aria-pressed="${t.pick === a}" ${t.pick ? 'disabled' : ''}>${names[a]}</button>`).join('')}</div>` +
      `<p class="verdict ${!t.pick || exam ? '' : ok ? 'ok' : 'bad'}">${!t.pick ? '' : exam ? K.noted : t.job ? ok ? K.job.right : K.job.wrong : ok ? K.right(names[t.pick]) : K.wrong(where(T, t))}</p></section></div>`;
  }

  /* ===== The ticket note ===== */
  /* Wrong answers: faults that look alike, but are not there. For the company levels the world itself is asked whether that is true */
  function others(L, s, rnd) {
    const e = entry(L, s), have = L.steps.map(x => kindOf(L, x)), mine = new Set([e[3]]);
    if (!L.sys) { const fams = L.steps.map(x => entry(L, x)[1]), used = L.steps.map(x => entry(L, x)[3]); return mix(Object.keys(LOOKS), rnd).filter(f => !fams.includes(f) && !used.includes(LOOKS[f][1])).slice(0, 2).map(f => ({ f })); }
    const w = L.world(), plain = Sys.company(L.size, L.pcs), u = s.p.u && PEOPLE[s.p.u] ? s.p.u : L.pcs.find(x => x !== 'cust'), out = [];
    for (const [k, more] of L.size ? [...mix(FAMILY[e[1]] || [...FAMILY.acc, ...FAMILY.pc], rnd), ...mix([...FAMILY.prn, ...FAMILY.sec, ...FAMILY.acc], rnd)] : [...mix(FAMILY[e[1] || 'ms'], rnd), ...mix([...FAMILY.msacc, ...FAMILY.msmail, ...FAMILY.msfile], rnd)]) {
      if (out.length === 2) break; if (have.includes(k) || out.some(o => o.k === k) || mine.has(SYS[k][3])) continue;
      const p = { u, g: s.p.g && (!L.size || plain.shares[s.p.g]) ? s.p.g : PEOPLE[u][1], m: s.p.m && w.srv[s.p.m] ? s.p.m : 'fs1', ...more };
      let healthy = false; quiet(() => { healthy = Lib.K[k].done(w, p) === true && (!p.d || !!plain.srv[p.m].vol[p.d]); }); if (!healthy) continue;
      mine.add(SYS[k][3]); out.push({ k, p });
    }
    return out;
  }
  function report(L, seed, again, id) {
    const rnd = dice(hash(L.id) * 3 + (seed || 0)), call = again ? L.steps : L.steps.filter(s => !s.strict && entry(L, s)[1]), list = call.length ? call : L.steps, s = L.steps.find(x => x.id === id) || list[rnd(list.length)], e = entry(L, s), k = kindOf(L, s), alt = others(L, s, rnd), order = () => mix([0, 1, 2], rnd);
    let u = L.sys && s.p.u && PEOPLE[s.p.u] && !NOBODY.includes(k) && (L.size || L.pcs.includes(s.p.u)) ? s.p.u : ''; if (L.sys && !u) quiet(() => { u = X.call(L, s).u; });
    if (L.sys && !u) { const w = L.world(); for (let i = 0; i < 3; i++) L.steps.forEach(o => { if (o !== s && !o.done(w)) quiet(() => o.solve(w)); }); const x = X.works(L, w).find(y => !y.ok); u = x ? x.pc : ''; }
    return { open: true, step: s.id, alt, to: u, cause: e[1] ? order() : null, did: order(), msg: mix(['good', 'tech', SECRET.includes(k) ? 'secret' : ['short', 'blame', 'vague'][rnd(3)]], rnd), pick: {}, shown: false };
  }
  const stepOf = (L, n) => L.steps.find(s => s.id === n.step), parts = n => n.cause ? ['cause', 'did', 'msg'] : ['did', 'msg'], rightIn = (n, part) => n.pick[part] === (part === 'msg' ? 'good' : '0'), score = n => parts(n).filter(p => rightIn(n, p)).length, ready = n => parts(n).every(p => n.pick[p] !== undefined);
  const fill = (text, f) => text.replace(/\{(\w+)\}/g, (m, k) => f[k] || m), german = T => T.lang2 === 'de', factsOf = (L, o) => X.facts(Sys.company(L.size, L.pcs), o.k, o.p);
  function text(T, L, n, part, i) {
    const s = stepOf(L, n), e = entry(L, s), de = german(T), N = T.talk.note, f = L.sys ? s.f : {};
    if (part === 'msg') {
      const hi = N.hi(n.to && n.to !== 'cust' ? D.name(T, n.to) : ''), body = fill(e[de ? 6 : 4], f), calm = /(call|ask|tell) us|(rufen|fragen|sagen) Sie uns/.test(body) ? '' : ' ' + (s.strict || ['sec', 'bk', ''].includes(e[1]) || kindOf(L, s) === 'newuser' ? N.odd : N.again);
      if (i === 'good') return n.to === 'cust' ? hi + N.cust : hi + body + calm; if (i === 'short') return N.short; if (i !== 'tech') return hi + N[i];
      return hi + N.tech(fill(e[2] || [].concat(s.kind.ps(s.p, s.f))[0] || 'IPMI: power on', f));
    }
    if (i === 0) return part === 'cause' ? D.textsOf(T, L).steps[s.id].was : fill(e[de ? 5 : 3], f);
    const o = n.alt[i - 1]; if (o.f) return LOOKS[o.f][(de ? 2 : 0) + (part === 'cause' ? 0 : 1)];
    const g = factsOf(L, o); return part === 'cause' ? T.sys.kind[o.k](g, T.sys.b)[3] : fill(SYS[o.k][de ? 5 : 3], g);
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function noteHtml(T, L, n) {
    const N = T.talk.note, head = { cause: N.cause, did: n.cause ? N.did : N.didNew, msg: n.to === 'cust' ? N.msg.cust : n.to ? N.msg.one(D.name(T, n.to)) : L.sys || ['t9', 'n14', 'n17', 'n18', 'p50', 'p51'].includes(L.id) ? N.msg.boss : N.msg.net };
    const part = p => `<fieldset class="choice"><legend>${head[p]}</legend>${n[p].map(i => { const on = n.pick[p] === String(i), good = i === 0 || i === 'good', mark = !n.shown ? '' : good ? 'ok' : on ? 'bad' : ''; return `<label class="${mark}"><input type="radio" name="note-${p}" data-reply="${p}" value="${i}" ${on ? 'checked' : ''} ${n.shown ? 'disabled' : ''}><span>${esc(text(T, L, n, p, i))}${n.shown && p === 'msg' ? `<small>${N.why[i]}</small>` : ''}</span>${mark ? `<i>${mark === 'ok' ? '✓' : '✕'}</i>` : ''}</label>`; }).join('')}</fieldset>`;
    return `<div class="talk"><section>${n.cause ? part('cause') : ''}${part('did')}</section><section>${part('msg')}<p class="verdict ${n.shown ? score(n) === parts(n).length ? 'ok' : '' : 'bad'}">${n.shown ? N.head(score(n), parts(n).length) : n.miss ? N.pick : ''}</p></section></div>`;
  }

  /* ===== Results, shown when the level is won ===== */
  const goodCall = t => !!t && right(t) && t.asked.length > 1 && t.asked.every(q => helps(t, q)), goodNote = n => !!n && n.shown && score(n) === parts(n).length;
  function results(T, t, n) {
    const W = T.talk.win, out = [], u = t && t.asked.filter(q => helps(t, q)).length;
    if (t && (t.pick || t.asked.length)) out.push([goodCall(t), t.pick ? t.asked.length ? W.call(t.asked.length, u, right(t)) : W.callNone(right(t)) : W.callOnly(t.asked.length, u)]);
    if (n && n.shown) out.push([goodNote(n), W.note(score(n), parts(n).length)]);
    return out.map(([ok, line]) => `<p class="result ${ok ? 'ok' : ''}">${ok ? '✓ ' : ''}${line}</p>`).join('');
  }
  const badge = (T, b) => b && (b.call || b.note) ? T.talk.win[b.call && b.note ? 'both' : b.call ? 'onlyCall' : 'onlyNote'] : '';

  /* What a screen reader hears after a question or a choice */
  const heard = html => html.replace(/<[^>]+>/g, ' ');
  const Talk = { MAX, begin, answer, heard, helps, right, full, lead, callHtml, report, text, parts, ready, score, noteHtml, goodCall, goodNote, results, badge, kindOf, entry, causes };
  if (node) module.exports = Talk; else root.Talk = Talk;
})(typeof globalThis !== 'undefined' ? globalThis : this);
