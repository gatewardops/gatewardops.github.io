/* A company that works only in the cloud, with Microsoft 365 and without servers of its own. Knows nothing about the screen or about texts.
   Everything about it stands in w.ms and in the users. reach() walks the same seven stages as in the company with servers, but asks other things:
   sign-in (password, second factor), access rules (place, device), permissions (mailbox, team), service (licence, mailbox, files, fault at Microsoft).
   Two rules are built in, not only advised: nobody gets a new way to sign in before somebody has called them back, and no licence goes before the mailbox is safe.
   ops = everything an administrator can do. KIND = the faults: [stage, page, make, done, solve, strict] */
(function (root) {
  'use strict';
  const PAGES = ['people', 'log', 'mail', 'files', 'firm'], LEVEL = { on: 0, report: 1, off: 2 }, SHARE = ['org', 'guests', 'anyone'], ASK = ['admin', 'verified', 'all'], WHO = ['some', 'org', 'anyone'], PLACES = ['DE', 'AT', 'CH'], EMERGENCY = 'emergency-1';
  const app = more => ({ ok: true, ...more }), laptop = name => ({ kind: 'pc', name, enc: true, upd: true, good: true }), phone = more => ({ kind: 'phone', own: true, ...more });
  const user = (name, ou, pc) => ({
    name, ou, groups: [], on: true, pw: 'ok', stolen: false, met: false, loc: 'DE', lic: true, role: '', open: '', away: false, trip: false, limit: false,       // open = who else is still signed in
    ways: [app()], tap: false, dev: pc ? [laptop(pc), phone()] : [], box: { shared: false, used: 12, arch: false, fwd: false, full: [] }, drive: { bad: false, to: '' }
  });
  /* names = the people of the company, all = { login: [name, department] } */
  function company(names, all) {
    const w = { sys: 1, size: 0, n: 0, dom: true, srv: {}, pcs: {}, users: {}, groups: {}, ou: {}, gpo: {}, dns: { rec: {}, fwd: '' }, shares: {}, hr: [], sites: {}, dhcp: {}, prn: {}, tasks: null };
    names.forEach((u, i) => { const pc = 'PC-' + String(i + 1).padStart(2, '0'); w.pcs[u] = { name: pc, on: true }; w.users[u] = user(all[u][0], all[u][1], pc); });
    w.users[EMERGENCY] = { ...user(EMERGENCY, 'IT'), role: 'global', lic: false }; w.users.kim.role = 'global';
    const team = {}; for (const d of new Set(names.map(u => all[u][1]))) { const list = names.filter(u => all[u][1] === d); team[d] = { in: list, own: [list[0]], guests: [], lib: '', bin: [{ id: 'draft', days: 12 }] }; }
    w.ms = {
      rule: { mfa: 'on', place: 'on', device: 'on' }, seats: names.length + 2, more: {}, health: '', share: 'guests', consent: 'verified', team,
      held: [{ id: 'parcel', to: 'anna', good: false }], box: { info: { full: [...team.Support.in, 'anna'], send: [...team.Support.in, 'anna'], login: false } }, dns: { spf: true, dkim: true, dmarc: true, hit: '' },
      link: [{ id: 'price', team: 'Sales', to: 'org' }, { id: 'budget', team: 'Management', to: 'some' }], app: [{ id: 'sign', ok: true }, { id: 'travel', ok: true }]
    };
    return w;
  }

  /* ===== Questions about the state ===== */
  const own = U => U.ways.some(x => x.ok && !x.alien), used = w => Object.values(w.users).filter(U => U.lic).length, room = w => w.ms.seats - used(w), full = U => !U.box.arch && U.box.used > 98, fit = d => d.enc && d.upd, pcOf = U => U.dev.find(d => d.kind === 'pc');
  const evil = (w, u) => w.ms.app.some(a => !a.ok && (!u || a.who === u)), admins = w => Object.keys(w.users).filter(u => w.users[u].role === 'global' && w.users[u].on);
  /* What an attacker still has in his hands */
  const dirty = (w, u) => { const U = w.users[u]; return U.stolen || U.open === 'alien' || U.ways.some(x => x.alien) || evil(w, u) || U.box.fwd; };
  /* What this person needs on top of what everybody needs */
  const more = (w, u, need) => { if (!needs(w, u).includes(need)) (w.ms.more[u] = w.ms.more[u] || []).push(need); };
  const needs = (w, u) => ['signin', 'mail', 'teams', 'files:' + w.users[u].ou, ...(w.users[u].ou === 'Support' || u === 'anna' ? ['box:info'] : []), ...(w.ms.more[u] || [])];

  function reach(w, u, need) {
    const [kind, arg] = need.split(':'), no = (stage, code, at) => ({ ok: false, need, stage, code, at }), yes = at => ({ ok: true, need, stage: 8, at }), U = w.users[u], M = w.ms, T = M.team[arg];
    if (!U.on) return no(4, 'msblocked', 'dc'); if (U.pw === 'bad') return no(4, 'mswrongpw', 'dc'); if (!own(U)) return no(4, U.fresh ? 'msfirst' : 'msnoapp', 'dc');
    if (U.away && !U.trip && M.rule.place === 'on') return no(5, 'msplace', 'dc'); if (!pcOf(U).good && M.rule.device === 'on') return no(5, 'msdevice', 'dc');
    if (kind === 'signin') return yes('firm');
    if (!U.lic) return no(7, 'msnolic', 'firm');
    if (kind === 'teams') return M.health ? no(7, 'msdown', 'teams') : yes('teams');
    if (kind === 'mail') { if (U.limit) return no(7, 'mslimit', 'mail'); if (full(U)) return no(7, 'msfull', 'mail'); if (M.held.some(m => m.to === u && m.good)) return no(7, 'msheld', 'mail'); return M.dns.hit === u && !M.dns.dkim ? no(7, 'msspam', 'mail') : yes('mail'); }
    if (kind === 'box') { const b = M.box[arg]; return !b.full.includes(u) ? no(6, 'msnobox', 'mail') : !b.send.includes(u) ? no(6, 'msnosend', 'mail') : yes('mail'); }
    if (kind === 'sync') return U.drive.bad ? no(7, 'msname', 'files') : yes('files');
    if (kind === 'own') return T.own.some(x => w.users[x].on) ? yes('teams') : no(6, 'msowner', 'teams');
    if (kind === 'guest') return T.guests.includes('work') && M.share !== 'org' ? yes('teams') : no(6, 'msguest', 'teams');
    if (!T.in.includes(u)) return no(6, 'msteam', 'files');
    return T.lib ? no(7, T.lib === 'gone' ? 'msgone' : 'msover', 'files') : yes('files');
  }

  /* What is open now that should not be open? Higher number = worse */
  function posture(w) {
    const M = w.ms, out = { 'msshare|': SHARE.indexOf(M.share), 'msallow|': ASK.indexOf(M.consent) };
    for (const r in M.rule) out['msrule|' + r] = LEVEL[M.rule[r]];
    for (const u in w.users) { const U = w.users[u]; if (!U.on) continue; out['msrole|' + u] = U.role === 'global' ? 1 : 0; out['mstrip|' + u] = U.trip ? 1 : 0; }
    for (const u in w.users) { const U = w.users[u]; for (const x of U.box.full) out[`msopen|${x}|${u}`] = 1; if (U.drive.to) out[`msdrv|${U.drive.to}|${u}`] = 1; }
    for (const b in M.box) { M.box[b].full.forEach(u => { out[`msopen|${u}|${b}`] = 1; }); M.box[b].send.forEach(u => { out[`mssend|${u}|${b}`] = 1; }); }
    for (const t in M.team) M.team[t].in.forEach(u => { out[`msin|${u}|${t}`] = 1; });
    M.link.forEach(l => { out['mslink|' + l.id] = WHO.indexOf(l.to); });
    return out;
  }

  /* The sign-in log: [login, code, place]. 0 = it worked. The numbers are the real ones of Microsoft Entra */
  function signins(w, people) {
    const out = [];
    for (const u of people) {
      const U = w.users[u], r = reach(w, u, 'signin'), code = { msblocked: 50057, mswrongpw: 50126, msnoapp: 500121, msfirst: 50072, msplace: 53003, msdevice: 53000 }[r.code] || 0;
      if (U.open === 'alien') out.push({ u, code: 0, at: 'alien' }); out.push({ u, code, at: U.away ? 'away' : 'home', rule: r.code === 'msplace' ? 'place' : r.code === 'msdevice' ? 'device' : '' });
    }
    return out;
  }
  /* The way of the last mails of one person: [mail, state] */
  function trace(w, u) {
    const U = w.users[u], M = w.ms, out = M.held.filter(m => m.to === u).map(m => [m.id, 'held']); if (U.limit) out.push(['out', 'limit']); else out.push(['out', !M.dns.dkim ? 'spam' : 'sent']);
    if (U.box.fwd) out.push(['copy', 'fwd']); if (full(U)) out.push(['news', 'full']); else out.push(['news', 'here']); return out;
  }

  /* Written rules for three emergencies: what to do, in which order, and whether it is done */
  const RUN = {
    lost: (w, u) => { const U = w.users[u]; return [['call', U.met], ['close', !U.open], ['del', !U.ways.some(x => x.lost)], ['tap', U.tap || own(U)], ['set', own(U)], ['gone', !U.dev.some(d => d.lost && !d.gone)]]; },
    left: (w, u) => { const U = w.users[u]; return [['block', !U.on], ['close', !U.open], ['box', U.box.shared], ['heir', U.box.full.length > 0], ['drive', !!U.drive.to], ['gone', !U.dev.some(d => d.lost && !d.gone)], ['lic', !U.lic]]; },
    stolen: (w, u) => { const U = w.users[u]; return [['call', U.met], ['pw', !U.stolen], ['close', !U.open], ['alien', !U.ways.some(x => x.alien)], ['app', !evil(w, u)], ['rule', !U.box.fwd], ['limit', !U.limit]]; }
  };

  /* ===== What an administrator can do. Nothing = it worked, otherwise the name of the reason ===== */
  const met = fn => (w, u, ...x) => { const U = w.users[u]; return U.met ? fn(U, ...x) : 'mswho'; }, add = (l, x) => { if (!l.includes(x)) l.push(x); };
  const ops = {
    mscall(w, u) { w.users[u].met = true; }, msclose(w, u) { w.users[u].open = ''; },
    msreset: met(U => { U.pw = 'ok'; U.stolen = false; }), msdel: met((U, i) => { const x = U.ways[+i]; if (x.ok && !x.alien) return 'msgoodway'; U.ways.splice(+i, 1); }), mstap: met(U => { if (!U.on) return 'msisoff'; U.tap = true; }),
    msset: met(U => { if (own(U)) return 'mshas'; if (!U.tap) return 'msnotap'; U.ways.push(app({ fresh: true })); U.tap = U.fresh = false; if (U.dev.some(d => d.lost)) U.dev.push(phone({ fresh: true })); }),
    msblock(w, u) { if (w.users[u].role === 'global' && admins(w).length < 3) return 'mslast'; w.users[u].on = false; }, mslet(w, u) { w.users[u].on = true; },
    msloc(w, u, v) { w.users[u].loc = v; }, mslic(w, u) { const U = w.users[u]; if (U.lic) { if (!U.box.shared) return 'msfirstbox'; U.lic = false; return; } if (!U.loc) return 'msnoloc'; if (room(w) < 1) return 'msnoseat'; U.lic = true; },
    msbuy(w) { if (Object.values(w.users).some(U => U.lic && (U.leaving || !U.on)) || room(w) > 0) return 'msunused'; w.ms.seats++; },
    msrole(w, u, v) { const U = w.users[u]; if (v === 'none') v = ''; if (v !== 'global' && U.role === 'global' && (u === EMERGENCY || admins(w).length < 3)) return 'mslast'; U.role = v; },
    msgone(w, u, i) { w.users[u].dev[+i].gone = true; }, mswipe(w, u, i) { const d = w.users[u].dev[+i]; if (d.own) return 'msprivate'; d.gone = true; },
    msenc(w, u, i) { w.users[u].dev[+i].enc = true; }, msupd(w, u, i) { w.users[u].dev[+i].upd = true; }, mssync(w, u, i) { const d = w.users[u].dev[+i]; d.good = fit(d); if (!d.good) return d.enc ? 'msoldwin' : 'msopendisk'; },
    msrule(w, r, v) { w.ms.rule[r] = v; }, mstrip(w, u) { w.users[u].trip = !w.users[u].trip; },
    msfree(w, i) { if (!w.ms.held[+i].good) return 'msphish'; w.ms.held.splice(+i, 1); }, mskill(w, i) { if (w.ms.held[+i].good) return 'msgoodmail'; w.ms.held.splice(+i, 1); },
    msarch(w, u) { Object.assign(w.users[u].box, { arch: true, used: 41 }); }, msfwd(w, u) { w.users[u].box.fwd = false; }, mslimit(w, u) { if (dirty(w, u)) return 'msdirty'; w.users[u].limit = false; },
    msshared(w, u) { if (w.users[u].on) return 'msworks'; w.users[u].box.shared = true; }, msheir(w, u, x) { add(w.users[u].box.full, x); }, msunheir(w, u, x) { w.users[u].box.full = w.users[u].box.full.filter(y => y !== x); },
    msgive(w, b, list, u) { add(w.ms.box[b][list], u); }, mstake(w, b, list, u) { w.ms.box[b][list] = w.ms.box[b][list].filter(x => x !== u); }, mslogin(w, b) { w.ms.box[b].login = false; },
    msdns(w, k) { const d = w.ms.dns; if (k === 'dmarc' && !(d.spf && d.dkim)) return 'msdkimfirst'; d[k] = true; },
    msjoin(w, t, u) { add(w.ms.team[t].in, u); }, msleave(w, t, u) { const T = w.ms.team[t]; if (T.own.includes(u)) return 'msisowner'; T.in = T.in.filter(x => x !== u); }, msown(w, t, u) { if (!w.users[u].on) return 'msisoff'; w.ms.team[t].own = [u]; },
    msguest(w, t, v) { if (w.ms.share === 'org') return 'msshareoff'; if (v === 'home') return 'mshome'; add(w.ms.team[t].guests, v); }, msunguest(w, t, v) { w.ms.team[t].guests = w.ms.team[t].guests.filter(x => x !== v); },
    msback(w, t, i) { const T = w.ms.team[t], [x] = T.bin.splice(+i, 1); if (x.id === 'folder' && T.lib === 'gone') T.lib = ''; }, msver(w, t, v) { if (v === 'month') return 'mstooold'; w.ms.team[t].lib = ''; },
    mslink(w, i, v) { w.ms.link[+i].to = v; }, msshare(w, v) { w.ms.share = v; }, msallow(w, v) { w.ms.consent = v; }, msapp(w, i) { if (w.ms.app[+i].ok) return 'msneeded'; w.ms.app.splice(+i, 1); },
    msname(w, u) { w.users[u].drive.bad = false; }, msdrive(w, u, x) { w.users[u].drive.to = x; }, mstell(w) { w.ms.health = ''; }
  };

  /* ===== The faults. u = person, g = team, v = value or a second person ===== */
  const U = (w, p) => w.users[p.u], T = (w, p) => w.ms.team[p.g], M = w => w.ms, dept = (w, p) => p.g || U(w, p).ou, S = true;
  const gone = (w, p) => { U(w, p).leaving = true; if (p.alone) U(w, p).on = false; };
  const goto = (w, p) => { ops.mscall(w, p.u); };
  const KIND = {
    /* people and devices */
    mspw: [4, 'people', (w, p) => { U(w, p).pw = 'bad'; }, (w, p) => U(w, p).pw === 'ok', (w, p) => { goto(w, p); ops.msreset(w, p.u); }],
    msapp: [4, 'people', (w, p) => { const x = U(w, p); x.ways = x.ways.filter(y => !y.ok || y.alien); x.fresh = p.v === 'new'; }, (w, p) => own(U(w, p)), (w, p) => { goto(w, p); ops.mstap(w, p.u); ops.msset(w, p.u); }],
    mslost: [4, 'people', (w, p) => { U(w, p).ways.unshift({ ok: false, lost: true }); }, (w, p) => !U(w, p).ways.some(x => x.lost), (w, p) => { goto(w, p); ops.msdel(w, p.u, U(w, p).ways.findIndex(x => x.lost)); }, S],
    msrevoke: [4, 'people', (w, p) => { U(w, p).open = p.v || 'lost'; }, (w, p) => !U(w, p).open, (w, p) => ops.msclose(w, p.u), S],
    msretire: [5, 'people', (w, p) => { U(w, p).dev.find(d => d.kind === 'phone').lost = p.v || 'lost'; }, (w, p) => !U(w, p).dev.some(d => d.lost && !d.gone), (w, p) => ops.msgone(w, p.u, U(w, p).dev.findIndex(d => d.lost)), S],
    mslic: [7, 'people', (w, p) => { Object.assign(U(w, p), { lic: false, loc: p.v === 'loc' ? '' : 'DE' }); if (p.n === 0) w.ms.seats = used(w); }, (w, p) => U(w, p).lic, (w, p) => { if (!U(w, p).loc) ops.msloc(w, p.u, 'DE'); if (room(w) < 1) ops.msbuy(w); if (!U(w, p).lic) ops.mslic(w, p.u); }],
    msenc: [5, 'people', (w, p) => { Object.assign(pcOf(U(w, p)), { enc: false, good: false }); }, (w, p) => pcOf(U(w, p)).good, (w, p) => { ops.msenc(w, p.u, 0); ops.msupd(w, p.u, 0); ops.mssync(w, p.u, 0); }],
    msupd: [5, 'people', (w, p) => { Object.assign(pcOf(U(w, p)), { upd: false, good: false }); }, (w, p) => pcOf(U(w, p)).good, (w, p) => { ops.msenc(w, p.u, 0); ops.msupd(w, p.u, 0); ops.mssync(w, p.u, 0); }],
    msname: [7, 'people', (w, p) => { U(w, p).drive.bad = true; more(w, p.u, 'sync'); }, (w, p) => !U(w, p).drive.bad, (w, p) => ops.msname(w, p.u)],
    /* access rules */
    mstrip: [5, 'log', (w, p) => { U(w, p).away = true; }, (w, p) => U(w, p).trip, (w, p) => ops.mstrip(w, p.u)],
    msreport: [5, 'log', w => { M(w).rule.mfa = 'report'; }, w => M(w).rule.mfa === 'on', w => ops.msrule(w, 'mfa', 'on'), S],
    /* mail */
    msnobox: [6, 'mail', (w, p) => { ops.mstake(w, 'info', 'full', p.u); ops.msgive(w, 'info', 'send', p.u); more(w, p.u, 'box:info'); }, (w, p) => M(w).box.info.full.includes(p.u), (w, p) => ops.msgive(w, 'info', 'full', p.u)],
    msnosend: [6, 'mail', (w, p) => { ops.mstake(w, 'info', 'send', p.u); ops.msgive(w, 'info', 'full', p.u); more(w, p.u, 'box:info'); }, (w, p) => M(w).box.info.send.includes(p.u), (w, p) => ops.msgive(w, 'info', 'send', p.u)],
    mslogin: [4, 'mail', w => { M(w).box.info.login = true; }, w => !M(w).box.info.login, w => ops.mslogin(w, 'info'), S],
    msheld: [7, 'mail', (w, p) => { M(w).held.push({ id: 'bill', to: p.u, good: true }); }, (w, p) => !M(w).held.some(m => m.to === p.u && m.good), (w, p) => ops.msfree(w, M(w).held.findIndex(m => m.to === p.u && m.good))],
    msfull: [7, 'mail', (w, p) => { U(w, p).box.used = 100; }, (w, p) => !full(U(w, p)), (w, p) => ops.msarch(w, p.u)],
    msspam: [7, 'mail', (w, p) => { Object.assign(M(w).dns, { dkim: false, hit: p.u }); }, w => M(w).dns.dkim, w => ops.msdns(w, 'dkim')],
    msdmarc: [7, 'mail', w => { M(w).dns.dmarc = false; }, w => M(w).dns.dmarc, w => { ops.msdns(w, 'dmarc'); }, S],
    msfwd: [7, 'mail', (w, p) => { U(w, p).box.fwd = true; }, (w, p) => !U(w, p).box.fwd, (w, p) => ops.msfwd(w, p.u), S],
    mslimit: [7, 'mail', (w, p) => { U(w, p).limit = true; }, (w, p) => !U(w, p).limit, (w, p) => { ops.mslimit(w, p.u); }],
    msstolen: [4, 'people', (w, p) => { U(w, p).stolen = true; }, (w, p) => !U(w, p).stolen, (w, p) => { goto(w, p); ops.msreset(w, p.u); }, S],
    msalien: [4, 'people', (w, p) => { U(w, p).ways.push(app({ alien: true })); }, (w, p) => !U(w, p).ways.some(x => x.alien), (w, p) => { goto(w, p); ops.msdel(w, p.u, U(w, p).ways.findIndex(x => x.alien)); }, S],
    /* somebody leaves. alone = only this step is missing (practice): the account is blocked already */
    msbye: [4, 'people', (w, p) => { U(w, p).open = 'left'; U(w, p).leaving = true; }, (w, p) => !U(w, p).on && !U(w, p).open, (w, p) => { ops.msblock(w, p.u); ops.msclose(w, p.u); }, S],
    msconvert: [7, 'mail', gone, (w, p) => U(w, p).box.shared && U(w, p).box.full.includes(p.v), (w, p) => { if (ops.msshared(w, p.u)) return; ops.msheir(w, p.u, p.v); }, S],
    msdrive: [6, 'people', gone, (w, p) => U(w, p).drive.to === p.v, (w, p) => ops.msdrive(w, p.u, p.v), S],
    msfreelic: [7, 'people', (w, p) => { gone(w, p); if (p.alone) U(w, p).box.shared = true; }, (w, p) => !U(w, p).lic, (w, p) => { if (U(w, p).lic) ops.mslic(w, p.u); }, S],
    /* teams and files */
    msteam: [6, 'files', (w, p) => { const t = M(w).team[dept(w, p)]; t.in = t.in.filter(x => x !== p.u); t.own = t.own.filter(x => x !== p.u); if (!t.own.length) t.own = [t.in[0] || 'kim']; }, (w, p) => M(w).team[dept(w, p)].in.includes(p.u), (w, p) => ops.msjoin(w, dept(w, p), p.u)],
    msgone: [7, 'files', (w, p) => { T(w, p).lib = 'gone'; T(w, p).bin.unshift({ id: 'folder', days: 3 }); }, (w, p) => T(w, p).lib !== 'gone', (w, p) => ops.msback(w, p.g, T(w, p).bin.findIndex(x => x.id === 'folder'))],
    msover: [7, 'files', (w, p) => { T(w, p).lib = 'old'; }, (w, p) => T(w, p).lib !== 'old', (w, p) => ops.msver(w, p.g, 'yesterday')],
    msguest: [6, 'files', (w, p) => { more(w, p.u, 'guest:' + p.g); }, (w, p) => T(w, p).guests.includes('work'), (w, p) => ops.msguest(w, p.g, 'work')],
    msowner: [6, 'files', (w, p) => { T(w, p).own = []; more(w, p.u, 'own:' + p.g); }, (w, p) => T(w, p).own.length > 0, (w, p) => ops.msown(w, p.g, p.u)],
    /* a link for anyone only works as long as the company allows such links */
    mslink: [6, 'files', w => { M(w).share = 'anyone'; M(w).link.push({ id: 'salary', team: 'HR', to: 'anyone' }); }, w => !M(w).link.some(l => l.id === 'salary' && l.to !== 'some'), w => ops.mslink(w, M(w).link.findIndex(l => l.id === 'salary'), 'some'), S],
    /* settings for the whole company */
    msdown: [7, 'firm', w => { M(w).health = 'teams'; }, w => !M(w).health, w => ops.mstell(w)],
    msrole: [6, 'firm', (w, p) => { U(w, p).role = 'global'; }, (w, p) => U(w, p).role !== 'global', (w, p) => ops.msrole(w, p.u, p.v || ''), S],
    msshare: [6, 'firm', w => { M(w).share = 'anyone'; }, w => M(w).share !== 'anyone', w => ops.msshare(w, 'guests'), S],
    msallow: [6, 'firm', w => { M(w).consent = 'all'; }, w => M(w).consent !== 'all', w => ops.msallow(w, 'verified'), S],
    msconsent: [6, 'firm', (w, p) => { M(w).app.push({ id: 'evil', ok: false, who: p.u }); }, w => !evil(w), w => ops.msapp(w, M(w).app.findIndex(a => !a.ok)), S]
  };
  /* What the help section opens: the page, and on it the person, the mailbox or the team */
  const BOX = ['msnobox', 'msnosend', 'mslogin'], ui = (k, p, g) => ({ part: KIND[k][1], ...(BOX.includes(k) ? { mbox: 'info' } : p.u ? { user: p.u, mbox: '' } : KIND[k][1] === 'mail' ? { mbox: '' } : {}), ...(KIND[k][1] === 'files' && g ? { team: g } : {}) });

  /* Faults for random tickets. The key says what they need for themselves: two faults with the same key never meet */
  const PERSON = ['mspw', 'msapp', 'mslic', 'msenc', 'msupd', 'msname', 'mstrip', 'msnobox', 'msnosend', 'msheld', 'msfull', 'msspam', 'msteam'], FOLDER = ['msgone', 'msover'];
  const POOL = [...PERSON.map(k => [k, 'person']), ...['mslost', 'msrevoke', 'msretire', 'msfwd'].map(k => [k, 'person']), ...FOLDER.map(k => [k, 'folder']), ['mslogin', 'info'], ['msdown', 'health'], ['msdmarc', 'dns'], ['msreport', 'audit'], ['msshare', 'audit'], ['msallow', 'audit'], ['mslink', 'link'], ['msrole', 'paul', { u: 'paul' }]];

  const MS = { PAGES, PLACES, SHARE, ASK, WHO, EMERGENCY, company, needs, reach, posture, signins, trace, room, used, full, fit, own, dirty, admins, RUN, ops, KIND, ui, PERSON, FOLDER, POOL };
  if (typeof module !== 'undefined' && module.exports) module.exports = MS; else root.MS = MS;
})(typeof globalThis !== 'undefined' ? globalThis : this);
