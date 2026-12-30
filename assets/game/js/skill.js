/* What the player is good at, what needs practice, and what comes back for repetition.
   Every fault belongs to one topic. topics[t] = { log, day }: the last 12 results of a topic, newest last: 4 = without help, 2 = with a hint, 0 = with the solution.
   again[level] = { n, due, day }: a level that needed help comes back after 1, 3 and 7 days. n = how often it went well since, due = '' when it is done.
   set = the three short practice tickets of today. A ticket is [level, step, who]: one fault from a level that is already solved, for another person or department.
   All functions return new data and change nothing. days are texts like 2026-12-28 */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, Kit = node ? require('./kit.js') : root.Kit, Order = node ? require('./order.js') : root.Order, X = node ? require('./sys-levels.js') : root.SysLevels, N = node ? require('./net-kinds.js') : root.NetKinds, Sys = node ? require('./sys.js') : root.Sys, Talk = node ? require('./talk.js') : root.Talk, D = node ? require('./desk.js') : root.Desk;
  const { PEOPLE } = Sys, LOG = 12, STEPS = [1, 3, 7], WEAK = 60, SET = 3;
  const map = text => Object.fromEntries(text.trim().split(/\n/).flatMap(l => { const [t, ...list] = l.trim().split(/\s+/); return list.map(k => [k, t]); }));
  const NET = map(`
    cable crimp loose patch srvplug buy uplink sockets adbuy adsock
    ip addr pool dhcpoff poolgw released renew rogue iface srvip ranges nets newsrv adnets relay scopes
    dns pcdns pooldns record adfwd
    lan vlan trunk blank loop portoff poe wkey ssidoff apvlan save ports trunks newwifi
    cli iosvlan iosshut ioserr iostrunk iosmode iosnovlan iospoe iosssh iossave
    six ra sixnet sixpc sixwall cut cutpc
    fw allow block order wan peer vkey vnet newrules fwdnew fwdto adrules
    web cert clock service
    sec forward login telnet weakkey lobby fwdout adpolicy
    acc adusers adjoin
    perm adshares
    gpo adous addrives
    srv dc1 adfs
    dc forest`);
  const SYS = map(`
    cable unplugged
    ip b_ip b_dhcp dhcpauth dhcpfull gwopt takedhcp srvip partner
    dns wrongrec norec nofwd dhcpdns pcdns dns2
    acc locked badpw expired newuser disabled deleted hours b_users import trust compoff notjoined b_join leaver stale forever pcclock
    perm nogroup lost sharero ntfsdeny oldgroup sharegone ntfsmiss nested b_shares everyone
    gpo ou gpolink gpopath gpoforced gpoorder gpofilter gpooff gpoblock rootlink b_ous b_gpo
    prn queue driver noprinter pcspool paused prnport
    pc pcdisk hog pcsvc bitlocker rollback pcoff avoff
    hw hwcable hwport hwmem hwram hwmore hwbtn hwp24 hwp8 hwgpu hwfan hwdust hwbat hwdisk hwdata hwpsu hwssd hwcard hbcpu hbcool hbmem hbssd hbwin
    srv svcdown svcpw volfull grow raid srvoff svcperson srvhog svclock b_name role2 dfs
    vm snapshot vmram vmvlan ha spareram vmtiny
    web fwport certold certbind
    bk alert bkfull bksrc bkrun bktest bkoffline taskacct taskoff restore bkoff
    ms mspw msapp mslost msrevoke msretire msenc msupd mstrip msreport msstolen msalien msbye msrole msallow msconsent
    msuse mslic msname msnobox msnosend mslogin msheld msfull msspam msdmarc msfwd mslimit msconvert msdrive msfreelic msteam msgone msover msguest msowner mslink msdown msshare
    cloud nolic syncsvc scope nomfa mailfull mailrule sender spf legacy
    sec hacked session wipe macro adminuser delegate pwpolicy decline patches fwoff smb1 rdpopen spray laps isolate eviltask guest officeoff lockout nestadmin krbtgt
    dc repldns replink repltime timesrc subnet fsmo metadata promote b_domain
    lx lxdisk lxsvc lxperm lxcert lxport lxconf lxupd lxroot`);
  const SERVICE = { spool: 'prn', dhcp: 'ip', dns: 'dns' };      // a stopped service belongs to what no longer works
  const TOPICS = ['cable', 'ip', 'dns', 'lan', 'cli', 'six', 'fw', 'acc', 'perm', 'gpo', 'prn', 'pc', 'hw', 'srv', 'vm', 'web', 'bk', 'cloud', 'ms', 'msuse', 'sec', 'dc', 'lx'];
  const topicOf = (L, s) => L.sys ? (['svcdown', 'svclock'].includes(s.k) && SERVICE[s.p.s]) || SYS[s.k] : NET[Talk.kindOf(L, s)];

  const two = n => String(n).padStart(2, '0'), text = d => d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()), date = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const isDay = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && text(date(s)) === s, plus = (s, n) => { const d = date(s); d.setDate(d.getDate() + n); return text(d); }, between = (a, b) => Math.round((date(b) - date(a)) / 864e5);
  const has = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k), empty = () => ({ topics: {}, again: {}, set: null }), level = id => Kit.levels.find(l => l.id === id);

  /* ===== Results ===== */
  const push = (log, list) => (log + list.join('')).slice(-LOG);
  function add(skill, results, day) { const topics = { ...skill.topics }; for (const t in results) topics[t] = { log: push(topics[t] ? topics[t].log : '', results[t]), day }; return { ...skill, topics }; }
  const points = help => help === 2 ? 0 : help === 1 ? 2 : 4;
  /* A finished level. help = { step: 1 hint or 2 solution }. Random tickets and practice only count for the topics */
  function note(skill, L, help, day) {
    const set = skill.set, old = has(skill.again, L.id) ? skill.again[L.id] : null, hard = L.steps.some(s => help[s.id]), mine = running(skill) && L.id === 'day' && set.list[set.at].join() === L.item.join();
    /* The same ticket once more on the same day is not a new result: the solution is still in the head */
    if (L.id === 'day' ? !mine : old && old.day === day && (!hard || !old.n)) return skill;
    const results = {}; for (const s of L.steps) { const t = topicOf(L, s); (results[t] = results[t] || []).push(points(help[s.id])); }
    const out = add(skill, results, day);
    if (mine) out.set = { ...set, day, at: set.at + 1, res: set.res + points(help[L.steps[0].id]) };
    if (!level(L.id)) return out;
    if (hard) out.again = { ...skill.again, [L.id]: { n: 0, due: plus(day, STEPS[0]), day } };
    else if (old && old.due && old.due <= day) { const n = old.n + 1; out.again = { ...skill.again, [L.id]: { n, due: n < STEPS.length ? plus(day, STEPS[n]) : '', day } }; }
    return out;
  }
  /* Levels from before this version: only the number of hints and solutions is known, not where. So every topic of the level gets the average */
  function seed(solved, day) {
    let out = empty();
    for (const L of [...Order.path, ...Kit.levels.filter(l => !l.n)]) {
      const b = has(solved, L.id) ? solved[L.id] : null, n = L.steps.length; if (!b) continue;
      const lost = Math.min(n, b.solutions || 0) * 4 + Math.min(n, Math.max(0, (b.hints || 0) - (b.solutions || 0))) * 2, p = Math.max(0, Math.floor(4 - lost / n)), results = {};
      for (const s of L.steps) { const t = topicOf(L, s); (results[t] = results[t] || []).push(p); }
      out = add(out, results, ''); if (b.hints || b.solutions) out.again[L.id] = { n: 0, due: day, day: '' };
    }
    return out;
  }
  const score = (skill, t) => { const x = skill.topics[t]; return x && x.log ? Math.round([...x.log].reduce((n, c) => n + +c, 0) / x.log.length / 4 * 100) : null; };
  /* All topics that have been met, the weakest first */
  const list = skill => TOPICS.filter(t => score(skill, t) !== null).map(t => ({ t, p: score(skill, t) })).sort((a, b) => a.p - b.p);
  /* The levels for repetition. due = today or earlier, those that needed the solution first */
  function repeat(skill, solved, day) {
    const all = Object.keys(skill.again).filter(id => skill.again[id].due && level(id) && has(solved, id)).map(id => ({ id, due: skill.again[id].due, n: skill.again[id].n })), n = x => level(x.id).n || 999, worst = x => (solved[x.id].solutions ? 0 : 1);
    return { due: all.filter(x => x.due <= day).sort((a, b) => worst(a) - worst(b) || n(a) - n(b)), later: all.filter(x => x.due > day).sort((a, b) => a.due < b.due ? -1 : a.due > b.due ? 1 : n(a) - n(b)) };
  }

  /* ===== Practice tickets ===== */
  const A1 = ['anna', 'ben', 'clara', 'david', 'eva', 'finn', 'greta', 'henry'], DEPT = ['Sales', 'Accounts', 'Support', 'HR'], cache = {};
  const bare = p => { const { due, ...rest } = p; return rest; };
  /* One fault of a level as a ticket of its own, with three people */
  function build(id, step, who) {
    const L = level(id), i = L ? L.steps.findIndex(s => s.id === step) : -1; if (i < 0) return null;
    if (!L.sys) return L.made && !who ? N.one(L.id, i) : null;
    const s = L.steps[i], p = bare(s.p); if (who && !(p.u ? X.person.includes(s.k) ? A1 : [] : p.g && X.folder.includes(s.k) ? DEPT : []).includes(who)) return null; if (p.now || !L.size) p.alone = true; if (who) { p[p.u ? 'u' : 'g'] = who; if (s.k === 'gpofilter') p.v = who === 'HR' ? 'Sales' : 'HR'; }
    const own = p.u && PEOPLE[p.u] ? [p.u] : p.g ? A1.filter(u => PEOPLE[u][1] === p.g) : [], all = [...new Set([...own, ...L.pcs])], make = people => X.build('day', L.size, people.join(' '), L.tools, [[s.k, p]], { only: L.only });
    const bad = X.works(make(all), make(all).world()).filter(x => !x.ok).map(x => x.pc), people = [...new Set([...own.filter(u => bad.includes(u)), ...bad, ...all])].slice(0, 3);
    return make(all.filter(u => people.includes(u)));
  }
  const works = (L, w) => L.sys ? X.works(L, w) : Kit.works(L, w), gaps = (L, w) => L.sys ? X.gaps(L, w) : Kit.gaps(L, w);
  /* Does the fault work on its own? There must be something to find at the start, and nothing at the end */
  function fits(L) { try { const w = L.world(), s = L.steps[0]; if (s.done(w) || (works(L, w).every(x => x.ok) && !gaps(L, w).length)) return false; s.solve(w); return s.done(w) && works(L, w).every(x => x.ok) && !gaps(L, w).length; } catch (e) { return false; } }
  function ticket([id, step, who]) {
    const key = [id, step, who].join('|'); if (key in cache) return cache[key];
    let L = null; try { L = build(id, step, who); } catch (e) { /* not possible on its own */ }
    if (L && !fits(L)) L = null; if (L) { L.id = 'day'; L.item = [id, step, who]; L.topic = topicOf(L, L.steps[0]); L.grade = 'day'; L.seed = key; L.special = ''; L.card = card(L); }
    return cache[key] = L;
  }
  /* Title, topics, story and thanks of a practice ticket. The story is what the affected person says */
  function card(L) {
    const t = Talk.begin(L, 1), away = L.steps[0].p.who, shop = !L.sys && Kit.works(L, L.world()).some(x => x.pc === 'cust' && !x.ok);      // away = somebody without a PC in the picture has no connection, shop = customers outside get nowhere
    return T => { const K = T.skill; return [K.topic[L.topic], K.short, away ? K.caller(T.dev[away], T.talk.net.cable) : t.job ? shop ? K.caller(T.dev.cust, T.reply.noshop) : L.sys ? K.order : K.quiet : K.caller(L.sys ? D.name(T, t.who) : T.dev[t.who], Talk.answer(T, L, t, 'screen')[0]), t.job && !away && !shop ? K.thanksPlan : K.thanks]; };
  }
  /* Everything that can be practised: the faults of all solved levels, and for the hand-written network levels faults of the same kind */
  function pool(solved) {
    const mine = Kit.levels.filter(L => has(solved, L.id)), top = Math.max(0, ...mine.map(L => L.n || 0)), met = new Set(mine.filter(L => !L.sys).flatMap(L => L.steps.map(s => Talk.kindOf(L, s)))), out = {};
    for (const L of Kit.levels) if (L.sys ? has(solved, L.id) : L.made && (has(solved, L.id) || L.n <= top)) for (const s of L.steps) {
      const k = Talk.kindOf(L, s), t = topicOf(L, s); if (!L.sys && !met.has(k)) continue;
      const vary = !L.sys ? [''] : s.p.u && X.person.includes(s.k) && A1.includes(s.p.u) ? A1 : s.p.g && X.folder.includes(s.k) && DEPT.includes(s.p.g) ? DEPT : ['']; (out[t] = out[t] || []).push({ id: L.id, s: s.id, k: (L.sys ? '' : 'net ') + k, vary });
    }
    return out;
  }
  const dice = seed => { let s = seed >>> 0 || 1; return n => { s = (s * 1664525 + 1013904223) >>> 0; return Math.floor(s / 4294967296 * n); }; }, can = {};
  /* Can this topic be practised? Asked for every topic in the menu, so the answer is kept */
  const possible = (all, t) => (all[t] || []).some(c => { const k = c.id + c.s; if (!(k in can)) can[k] = !!ticket([c.id, c.s, '']); return can[k]; });
  /* The topics of today: the two weakest. A second one that is good already is left out. If everything is good, those that had no turn for the longest time */
  function today(skill, solved) {
    const all = pool(solved), day = t => skill.topics[t].day, [a, b] = list(skill).filter(x => possible(all, x.t)).sort((x, y) => x.p - y.p || (day(x.t) < day(y.t) ? -1 : day(x.t) > day(y.t) ? 1 : 0));
    return !a ? [] : b && (b.p < 90 || a.p >= 90) ? [a.t, b.t] : [a.t];
  }
  /* Three tickets in turns from the topics, every time another kind of fault as long as there is one */
  function start(skill, solved, day, topics, number) {
    const all = pool(solved), rnd = dice(number), kinds = new Set(), used = new Set(), items = []; let left = topics.slice();
    for (let i = 0; items.length < SET && left.length; i++) {
      const t = left[i % left.length], free = (all[t] || []).flatMap(c => c.vary.map(who => ({ ...c, who }))).filter(c => !used.has([c.k, c.who || c.id].join())), fresh = free.filter(c => !kinds.has(c.k)), from = fresh.length ? fresh : free; let hit = null;
      while (from.length && !hit) { const c = from.splice(rnd(from.length), 1)[0]; used.add([c.k, c.who || c.id].join()); if (ticket([c.id, c.s, c.who])) hit = c; }
      if (hit) { kinds.add(hit.k); items.push([hit.id, hit.s, hit.who]); } else if (!fresh.length) { left = left.filter(x => x !== t); i--; }
    }
    return { ...skill, set: items.length ? { day, topics: topics.slice(), list: items, at: 0, res: '', was: Object.fromEntries(topics.map(t => [t, score(skill, t)])) } : null };
  }
  const running = skill => !!skill.set && skill.set.at < skill.set.list.length;

  /* ===== Saved data ===== */
  /* A file or the memory of the browser can hold anything: only what is known and well formed is taken */
  function clean(o) {
    if (!o || typeof o !== 'object') return null; const out = empty(), day = d => d === '' || isDay(d);
    for (const t of TOPICS) { const x = has(o.topics, t) && o.topics[t]; if (x && typeof x.log === 'string' && /^[0-4]{1,12}$/.test(x.log) && day(x.day)) out.topics[t] = { log: x.log, day: x.day }; }
    for (const L of Kit.levels) { const x = has(o.again, L.id) && o.again[L.id]; if (x && Number.isInteger(x.n) && x.n >= 0 && x.n <= STEPS.length && day(x.due) && day(x.day)) out.again[L.id] = { n: x.n, due: x.due, day: x.day }; }
    const s = o.set, str = x => typeof x === 'string';
    if (s && isDay(s.day) && Array.isArray(s.topics) && s.topics.length && s.topics.every(t => TOPICS.includes(t)) && Array.isArray(s.list) && s.list.length && s.list.length <= SET && s.list.every(i => Array.isArray(i) && i.length === 3 && i.every(str) && ticket(i)) && Number.isInteger(s.at) && s.at >= 0 && s.at <= s.list.length && str(s.res) && /^[024]*$/.test(s.res) && s.res.length === s.at)
      out.set = { day: s.day, topics: s.topics.slice(), list: s.list.map(i => i.slice()), at: s.at, res: s.res, was: Object.fromEntries(s.topics.map(t => [t, has(s.was, t) && Number.isInteger(s.was[t]) && s.was[t] >= 0 && s.was[t] <= 100 ? s.was[t] : 0])) };
    return out;
  }
  /* Two devices: for every topic and every level the newer entry counts. Practice that is running stays where it is */
  function merge(a, b) {
    const pick = (x, y, tie) => !x ? y : !y ? x : x.day !== y.day ? x.day > y.day ? x : y : tie(x, y), all = (x, y, tie) => Object.fromEntries([...new Set([...Object.keys(x), ...Object.keys(y)])].map(k => [k, pick(x[k], y[k], tie)]));
    return { topics: all(a.topics, b.topics, (x, y) => y.log.length > x.log.length ? y : x), again: all(a.again, b.again, (x, y) => y.n < x.n ? y : x), set: a.set };
  }
  const pack = skill => ({ topics: skill.topics, again: skill.again });

  const Skill = { TOPICS, WEAK, LOG, STEPS, SET, SYS, NET, topicOf, empty, note, seed, score, list, repeat, ticket, fits, pool, possible, today, start, running, clean, merge, pack, plus, between, isDay };
  if (node) module.exports = Skill; else root.Skill = Skill;
})(typeof globalThis !== 'undefined' ? globalThis : this);
