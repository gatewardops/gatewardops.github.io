/* The second big project: an office for 50 computers with a Windows domain. It has two sides that need each other:
   the network (net.js, the building comes from project.js) and the servers (sys.js, with the tools of the company levels).
   w = the network, w.ad = the domain. apply() keeps both in line after every change: the settings of the servers go into the network,
   and what a PC reaches in the network decides what it can do in the domain. Steps with sys: true belong to the servers.
   L.ad is the same level as seen from the servers, for console.js and desk.js. */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, Net = node ? require('./net.js') : root.Net, Kit = node ? require('./kit.js') : root.Kit, Sys = node ? require('./sys.js') : root.Sys, Floor = node ? require('./project.js') : root.Floor;
  if (node) require('./sys-levels.js');
  const { MASK, mac, host, cable, goal, nic, near, rule, strong, ip } = Kit, { step, two, NETS, SWITCHES, at, range, size } = Floor, { PEOPLE, ops, runs, isDc } = Sys;

  /* 50 people. All of them are invented. Those who already exist in the company levels come first */
  const TEAMS = { sales: 'Sales', support: 'Support', accounts: 'Accounts' }, NEW = {
    Sales: 'Alma Hartig, Bruno Seidel, Carla Wendt, Dennis Pohl, Elif Aydin, Emil Krug, Frieda Lenz, Gero Busch, Hanna Ebert, Ilja Sommer, Jana Pfeil, Jonas Reich, Karim Haddad, Laura Kunz, Luis Moreno, Maja Nowak, Nele Franke, Oskar Thiel, Pia Voigt, Ralf Zander, Sara Linde, Tim Acker',
    Support: 'Ada Keil, Bela Horn, Cem Yilmaz, Dora Frey, Edgar Blum, Fiona Marsh, Gina Rossi, Hugo Stark, Irma Vogt, Joel Arndt, Kira Samson', Accounts: 'Lars Winter, Mara Dietz, Nils Berger, Olga Petrow, Peter Schwan, Rosa Klein'
  };
  const OLD = { Sales: ['anna', 'ben', 'lea', 'paul'], Support: ['eva', 'finn', 'milo'], Accounts: ['clara', 'david', 'nora', 'rita'] }, STAFF = [];
  for (const z in TEAMS) { const d = TEAMS[z]; STAFF.push(...OLD[d], ...NEW[d].split(', ').map(n => { const u = n.split(' ')[0].toLowerCase(); PEOPLE[u] = [n, d]; return u; })); }

  const SHOP = [['sw24', 400], ['sw48', 250], ['router', 500], ['home', 80], ['ap', 150], ['srv', 2400], ['ess', 1300], ['cal', 1900]], BUDGET = 10000, SERVERS = ['dc1', 'fs1'], RELAY = Object.keys(TEAMS);
  const F = Floor.floor({
    blocks: [['s1', 'sales', 13], ['s2', 'sales', 13], ['su', 'support', 14], ['ac', 'accounts', 10], ['srv', 'servers', 2], ['ap1', 'sales', 1], ['ap2', 'sales', 1]], range: ['10.20.0.0', '255.255.0.0'], shop: SHOP, names: {},
    rules: [['guest', 'inside', 'any', 'allow'], ['sales', 'accounts', 'any', 'allow'], ['support', 'accounts', 'any', 'allow'], ['inside', 'servers', 'any', 'block'], ['inside', 'servers', 'ad', 'allow']], goals: r => [goal.web(r), goal.dc(r)],
    servers(w, sockets) { SERVERS.forEach((s, i) => { host(w, s, { mac: mac('4' + i), mode: 'dhcp', dnsMode: 'dhcp', ip: '', mask: '', gw: '', dns: '' }, { tcp: [] }); cable(w, 'd-' + s, 'wall.' + sockets[i], s + '.eth', 3, { locked: true, who: 'fine' }); }); }
  });
  const { BLOCKS, PCS, SOCKETS, netFaults, poolOk, some } = F, WHO = {}; Object.keys(PCS).forEach((p, i) => { WHO[p] = STAFF[i]; });

  /* The servers fresh out of the box. No domain, no accounts, no shares */
  function domain() {
    const w = Sys.company(1, STAFF), pcs = {}, raw = (name, vol) => ({ name, ip: '', mask: '', gw: '', dns1: '', auto: true, on: true, joined: false, roles: [], svc: {}, vol, fw: true, web: false, smb1: false, rdp: 'admins', skew: 0, patched: true }), disk = (d, size) => ({ [d]: { size, used: d === 'C' ? 31 : 2, junk: [] } });
    STAFF.forEach((u, i) => { pcs[u] = Object.assign(w.pcs[u], { name: 'PC-' + two(i + 1), joined: false, trust: false }); }); const ou = () => ({ up: 'root', block: false, links: [] });
    return Object.assign(w, {
      srv: { dc1: raw('WIN-7K2M9QD', disk('C', 240)), fs1: raw('WIN-4T8XB1R', { ...disk('C', 240), ...disk('D', 2000) }) }, pcs, dom: false, bare: true, holder: '', hr: STAFF.slice(), shares: {}, skip: ['print', 'internet'], lan: { pc: {}, fs: {}, srv: {}, nets: {} },
      users: { 'adm-it': w.users['adm-it'] }, groups: { 'Domain Admins': { in: [] } }, gpo: { base: { name: 'Default Domain Policy', on: true, filter: '*', set: { pwlen: '7', lock: '0' } } }, ou: { root: { up: '', block: false, links: [Sys.link('base')] }, New: ou(), Left: ou() },
      dns: { rec: {}, fwd: '' }, dhcp: { srv: '', from: '10.0.0.100', to: '10.0.0.199', used: 0, gw: '', dns1: '', dns2: '', auth: false, partner: '', scopes: Object.fromEntries(RELAY.map(z => [z, { on: false, from: '', to: '', gw: '', dns1: '' }])) }
    });
  }

  /* ===== Both sides in line ===== */
  function apply(w) {
    F.apply(w); const a = w.ad, hand = a.dhcp.srv && a.srv[a.dhcp.srv], alone = f => { const { ad, ...net } = w; Net.together(net, () => f(net)); };      // the network doesn't have to know the domain, and is quicker without it
    for (const id of SERVERS) {
      const s = a.srv[id], dc = a.dom && isDc(a, id) && runs(a, id, 'ntds'); w.ports[id + '.eth'].off = !w.have.srv || !s.on;
      Object.assign(nic(w, id), s.ip ? { mode: 'static', dnsMode: 'static', ip: s.ip, mask: s.mask, gw: s.gw, dns: s.dns1 } : { mode: 'dhcp', dnsMode: 'dhcp', ip: '', mask: '', gw: '', dns: '' });
      Object.assign(w.hosts[id], { tcp: [3389, ...(dc ? Net.AD : s.roles.includes('files') && runs(a, id, 'files') ? [445] : [])], dns: a.dom && runs(a, id, 'dns'), fwd: Sys.PUBLIC.includes(a.dns.fwd), names: Object.fromEntries([...(a.dom && a.srv[a.holder] ? [[Sys.DOM, a.srv[a.holder].ip]] : []), ...Object.keys(a.dns.rec).map(n => [`${n}.${Sys.DOM}`, a.dns.rec[n]])]) });
    }
    /* DHCP: the server has the ranges, the router carries the requests to it */
    a.lan = { here: !!w.have.srv, pc: {}, fs: {}, srv: {}, nets: Object.fromEntries(NETS.map(([z]) => { const f = at(w, z); return [z, { ip: f.ip, mask: f.mask }]; })) };
    const pools = RELAY.map(z => at(w, z)); pools.forEach(f => { f.pool = { relay: f.pool.relay || '', on: false, from: '', to: '' }; }); let there = false;
    if (hand && hand.ip && a.dhcp.auth && runs(a, a.dhcp.srv, 'dhcp')) alone(net => { there = Net.send(net, 'router', hand.ip).ok; });
    if (there) pools.forEach(f => { const s = a.dhcp.scopes[f.zone]; if (s.on && f.pool.relay === hand.ip) f.pool = { relay: hand.ip, server: hand.ip, on: true, from: s.from, to: s.to, gw: s.gw, dns: s.dns1 }; });
    /* What keeps somebody away from the servers? All PCs of a block have the same way, so one of them is asked */
    alone(net => {
      const dc = SERVERS.find(s => a.dom && isDc(a, s) && a.srv[s].ip), to = dc && a.srv[dc].ip, fs = a.srv.fs1, look = p => {
        const c = Net.conf(net, p); if (!c.link.up || !/dhcp|static/.test(c.src)) return [2, 'lanoff'];
        if (!to) return ''; return !Net.tcp(net, p, to, 389).ok ? [2, 'landc'] : Net.resolve(net, p, `${dc}.${Sys.DOM}`).ok ? '' : [3, 'landns'];
      };
      for (const [b, z] of BLOCKS) if (TEAMS[z] && SOCKETS[b].length > 1) { const p = 'p' + SOCKETS[b][0], no = look(p), files = fs.ip && fs.roles.includes('files') && !no && !Net.tcp(net, p, fs.ip, 445).ok ? [2, 'lanfs'] : ''; for (const s of SOCKETS[b]) { a.lan.pc[WHO['p' + s]] = no; a.lan.fs[WHO['p' + s]] = files; } }
      for (const s of SERVERS) a.lan.srv[s] = s === dc ? '' : look(s) || (to ? '' : [3, 'nodomain']);
    });
  }

  /* 'ok', or the reason why the order would not work */
  function judge(o) {
    const cost = SHOP.reduce((s, [k, p]) => s + p * (o[k] || 0), 0);
    if (cost > BUDGET) return 'money'; if (o.sw48) return 'dumb'; if (o.sw24 * 24 < F.count) return 'ports'; if (o.home) return 'home'; if (!o.router) return 'router'; if (o.ap < 2) return 'ap';
    return o.ess ? 'ess' : o.srv < 2 ? 'srv' : o.cal ? 'ok' : 'cal';
  }
  function buy(w) { const o = w.order; Object.assign(w.have, { sw: Math.min(3, o.sw24), router: o.router, ap: o.ap, srv: o.srv }); apply(w); }

  /* ===== The steps ===== */
  const PLAN = Object.fromEntries(NETS.map(([z, v]) => [z, [`10.20.${v}.1`, MASK]])), RIGHT = ['modify', 'full'], put = (net, n) => Net.text(range(net)[0] + n), base = (w, z) => { const f = at(w, z); return Net.check(f.ip, f.mask) === 'ok' ? f : { ip: PLAN[z][0], mask: PLAN[z][1] }; };
  /* An address in the network of the servers that is not the one of the router */
  const seat = (w, n) => { const g = base(w, 'servers'), taken = [g.ip, ...SERVERS.map(s => w.ad.srv[s].ip)]; let k = size(g.mask) < n ? 1 : n; while (taken.includes(put(g, k))) k++; return { g, a: put(g, k) }; };
  const fixed = (a, id) => { const s = a.srv[id], g = a.lan.nets.servers || {}; return !!s.ip && !!g.ip && Net.check(s.ip, s.mask) === 'ok' && s.mask === g.mask && Net.same(s.ip, g.ip, g.mask) && s.ip !== g.ip && s.gw === g.ip; };
  const address = (w, id, name, n) => { const s = w.ad.srv[id], t = seat(w, n); if (!fixed(w.ad, id)) Object.assign(s, { ip: t.a, mask: t.g.mask, gw: t.g.ip, auto: false }); if (!isDc(w.ad, id) || !w.ad.dom) s.name = name; };
  const all = f => Object.values(TEAMS).every(f), path = t => `\\\\FS1\\${t}`, target = a => (a.srv[a.dhcp.srv || 'dc1'] || {}).ip || '';
  function scopeOk(a, z) {
    const s = a.dhcp.scopes[z], g = a.lan.nets[z] || {}, need = NETS.find(n => n[0] === z)[2] - 1, lo = Net.num(s.from), hi = Net.num(s.to);
    return s.on && !!g.ip && lo > 0 && hi >= lo && Net.same(s.from, g.ip, g.mask) && Net.same(s.to, g.ip, g.mask) && hi - lo + 1 >= need && s.gw === g.ip && !!s.dns1 && s.dns1 === a.srv.dc1.ip;
  }
  const lan = s => ({ ...s, solve(w) { s.solve(w); apply(w); } }), sys = (id, layer, tool, ui, fine, solve, more) => ({ id, layer, view: 'room', sys: true, tool, ui, fine, done: w => { try { return w.ad.lan.here && !!fine(w.ad); } catch (e) { return false; } }, solve(w) { if (w.ad.lan.here) solve(w, w.ad); apply(w); }, ...more });

  const L = {
    id: 'p51', grade: 'project', scene: 'floor', pcs: [...Object.keys(PCS), 'lap', 'guest'], zones: { ...PCS, lap: 'wifi', guest: 'wifi' }, socket: 'wall.01', racks: SERVERS, apart: true, relay: RELAY, who: WHO, apply, judge, buy, netFaults, SHOP, BUDGET, BLOCKS, NETS, SOCKETS, SWITCHES, count: F.count,
    stations: ['pc', 'wall', 'panel', 'sw', 'router', 'srv', 'net'], wifi: ['pc', 'ap', 'panel', 'sw', 'router', 'srv', 'net'], alias: { sa: 'sw', sb: 'sw', sc: 'sw', ap1: 'ap', ap2: 'ap', dc1: 'srv', fs1: 'srv' },
    admin: { shop: ['shop'], panel: ['patch'], sa: ['matrix'], sb: ['matrix'], sc: ['matrix'], router: ['nets', 'rules'], ap1: ['wifi'] },
    world() { const w = F.world(); w.have.srv = 0; w.ad = domain(); apply(w); return w; },
    /* What the domain says about the person at this PC */
    extra(w, pc) { return WHO[pc] ? ['signin', 'share:' + PEOPLE[WHO[pc]][1]].map(n => { const r = Sys.reach(w.ad, WHO[pc], n); return { id: n.split(':')[0], ok: r.ok, r }; }) : []; },
    never(w) {
      const a = w.ad, dc = ip(w, 'dc1'), k = ip(w, some('accounts')), spy = z => !!k && Net.tcp(w, some(z), k, 445).ok, more = Sys.excess(a, aim()), has = (...x) => more.some(e => x.includes(e.id));
      return [['guestin', !!dc && [53, 389, 445].some(p => Net.tcp(w, 'guest', dc, p).ok), 'guest'], ['salesin', spy('sales'), some('sales')], ['supportin', spy('support'), some('support')], ['weakkey', !strong(w.aps.ap1.nets[0].key)], ['oneset', ['support', 'accounts'].some(z => near(w, some(z) + '.eth', 'router.lan')), some('support')],
        ['rdpin', !!dc && ['sales', 'support', 'accounts'].some(z => Net.tcp(w, some(z), dc, 3389).ok), some('sales')], ['folders', has('access')], ['admins', has('admin')], ['policy', !L.steps.find(s => s.id === 'policy').done(w)], ['harder', has('fw', 'smb1', 'rdp', 'forever')]];
    },
    steps: [
      step('buy', 1, 'dev', { dev: 'shop', done: w => !!w.have.sw, solve(w) { Object.assign(w.order, { sw24: 3, sw48: 0, router: 1, home: 0, ap: 2, srv: 2, ess: 0, cal: 1 }); buy(w); } }),
      lan(F.steps.uplink), lan(F.steps.patch), lan(F.steps.ports), lan(F.steps.trunk),
      lan(step('nets', 3, 'dev', { dev: 'router', done: w => !Object.keys(netFaults(w)).length, solve(w) { for (const z in PLAN) Object.assign(at(w, z), { ip: PLAN[z][0], mask: PLAN[z][1] }); } })),
      lan(F.steps.wifi),
      lan(step('rules', 4, 'dev', { dev: 'router', done(w) { const r = w.hosts.router.rules, [g, s, u, no, ad] = ['guest inside any', 'sales accounts any', 'support accounts any', 'inside servers any', 'inside servers ad'].map(x => rule(w, ...x.split(' '))), n = x => r.indexOf(x); return [g, s, u, no].every(x => x.act === 'block') && ad.act === 'allow' && n(g) < n(ad) && n(ad) < n(no); },
        solve(w) { const r = ['guest inside any', 'sales accounts any', 'support accounts any', 'inside servers ad', 'inside servers any'].map(x => rule(w, ...x.split(' '))); r.forEach((x, i) => { x.act = i === 3 ? 'allow' : 'block'; }); w.hosts.router.rules = r; } })),
      sys('dc1', 2, 'sm', { m: 'dc1' }, a => a.srv.dc1.name === 'DC1' && fixed(a, 'dc1') && [a.srv.dc1.ip, '127.0.0.1'].includes(a.srv.dc1.dns1), (w, a) => { address(w, 'dc1', 'DC1', 10); a.srv.dc1.dns1 = a.srv.dc1.ip; }),
      sys('forest', 4, 'sm', { m: 'dc1' }, a => a.dom && isDc(a, 'dc1'), (w, a) => { if (!a.srv.dc1.roles.includes('ad')) ops.role(a, 'dc1', 'ad'); ops.promote(a, 'dc1'); }),
      sys('fwd', 3, 'dns', {}, a => a.dom && Sys.PUBLIC.includes(a.dns.fwd), (w, a) => { if (a.dom) a.dns.fwd = '9.9.9.9'; }),
      sys('scopes', 2, 'dhcp', {}, a => !!a.dhcp.srv && a.dhcp.auth && runs(a, a.dhcp.srv, 'dhcp') && RELAY.every(z => scopeOk(a, z)), (w, a) => {
        if (!a.dom) return; if (!a.dhcp.srv) ops.role(a, 'dc1', 'dhcp'); if (!a.srv[a.dhcp.srv].joined) return; a.dhcp.auth = true; Object.assign(a.srv[a.dhcp.srv].svc.dhcp, { on: true, auto: true });
        RELAY.forEach(z => { if (scopeOk(a, z)) return; const g = base(w, z), big = size(g.mask) > 200, own = Net.num(g.ip) - range(g)[0]; Object.assign(a.dhcp.scopes[z], { on: true, from: put(g, big ? 100 : own === 1 ? 2 : 1), to: put(g, big ? 199 : own === size(g.mask) ? own - 1 : size(g.mask)), gw: g.ip, dns1: a.srv.dc1.ip }); });
      }),
      lan(step('relay', 3, 'dev', { dev: 'router', done: w => !!target(w.ad) && RELAY.every(z => at(w, z).pool.relay === target(w.ad)) && poolOk(w, 'guest'), solve(w) {
        const to = target(w.ad); if (to) RELAY.forEach(z => { at(w, z).pool.relay = to; }); if (!poolOk(w, 'guest')) { const g = base(w, 'guest'); Object.assign(at(w, 'guest').pool, { on: true, from: put(g, size(g.mask) > 200 ? 100 : 2), to: put(g, size(g.mask) > 200 ? 199 : size(g.mask)) }); } } })),
      sys('fs1', 4, 'sm', { m: 'fs1' }, a => a.srv.fs1.name === 'FS1' && fixed(a, 'fs1') && a.srv.fs1.joined && a.srv.fs1.roles.includes('files') && runs(a, 'fs1', 'files'), (w, a) => { address(w, 'fs1', 'FS1', 20); a.srv.fs1.dns1 = a.srv.dc1.ip; apply(w); ops.joinsrv(a, 'fs1'); if (!a.srv.fs1.roles.includes('files')) ops.role(a, 'fs1', 'files'); Object.assign(a.srv.fs1.svc.files, { on: true, auto: true }); }),
      sys('ous', 5, 'ad', { ou: 'root' }, a => a.dom && all(t => a.ou[t]), (w, a) => { if (a.dom) all(t => { if (!a.ou[t]) ops.unit(a, t); return true; }); }),
      sys('people', 4, 'ad', { ou: 'New' }, a => STAFF.every(u => a.users[u] && a.users[u].groups.includes(PEOPLE[u][1]) && a.users[u].ou === PEOPLE[u][1]), (w, a) => { if (!a.dom || !all(t => a.ou[t])) return; ops.import(a); STAFF.forEach(u => { if (!a.users[u]) a.users[u] = Sys.user(u); a.users[u].ou = PEOPLE[u][1]; a.groups[PEOPLE[u][1]] = a.groups[PEOPLE[u][1]] || { in: [] }; ops.join(a, u, PEOPLE[u][1]); }); a.hr = []; }),
      sys('folders', 6, 'fs', {}, a => all(t => a.shares[t] && a.shares[t].on && a.shares[t].srv === 'fs1' && RIGHT.includes(a.shares[t].np[t])), (w, a) => { if (!a.srv.fs1.joined || !a.srv.fs1.roles.includes('files') || !all(t => a.groups[t])) return; all(t => { ops.publish(a, t, 'fs1'); a.shares[t].np[t] = 'modify'; return true; }); }),
      sys('drives', 5, 'gp', { ou: 'Sales' }, a => all(t => a.ou[t] && a.ou[t].links.some(l => l.on && a.gpo[l.g] && a.gpo[l.g].on && (a.gpo[l.g].set.drive || '').trim().toLowerCase() === path(t).toLowerCase())), (w, a) => all(t => { if (!a.ou[t]) return true; const id = 'd' + t; a.gpo[id] = { name: 'Drive ' + t, on: true, filter: '*', set: { drive: path(t) } }; if (!a.ou[t].links.some(l => l.g === id)) a.ou[t].links.unshift(Sys.link(id)); return true; })),
      sys('policy', 5, 'gp', { gpo: 'base' }, a => a.dom && a.gpo.base.on && a.ou.root.links.some(l => l.g === 'base' && l.on) && +a.gpo.base.set.pwlen >= 12 && +a.gpo.base.set.lock >= 5 && +a.gpo.base.set.lock <= 20, (w, a) => { if (!a.dom) return; Object.assign(a.gpo.base, { on: true }); Object.assign(a.gpo.base.set, { pwlen: '14', lock: '10' }); if (!a.ou.root.links.some(l => l.g === 'base')) a.ou.root.links.push(Sys.link('base')); a.ou.root.links.find(l => l.g === 'base').on = true; }, { strict: true }),
      sys('members', 4, 'pc', { m: 'anna' }, a => STAFF.every(u => a.pcs[u].joined && a.pcs[u].trust), (w, a) => { ops.joinall(a); })
    ]
  };
  let best = null; const aim = () => best = best || Sys.posture(solved().ad);
  /* The finished office. Some steps need another one first, so it goes round until nothing is left */
  function solved() { const w = L.world(); for (let i = 0; i < 4; i++) L.steps.forEach(s => { if (!s.done(w)) s.solve(w); }); return w; }

  /* The same level as the servers see it. Two people of each department speak for all */
  L.ad = {
    id: L.id, full: L, sys: true, grade: 'project', size: 1, special: '', only: false, spare: [], pcs: ['anna', 'lea', 'eva', 'milo', 'clara', 'nora'], tools: ['sm', 'ad', 'gp', 'dns', 'dhcp', 'fs', 'pc', 'ev'], next: () => 0, more: () => false, world: () => L.world().ad, wrong: a => Sys.excess(a, aim()),
    steps: L.steps.filter(s => s.sys).map(s => ({ ...s, strict: true, here: () => true, p: {}, f: {}, done: a => { try { return a.lan.here && !!s.fine(a); } catch (e) { return false; } } }))
  };
  Object.assign(L, { solved, STAFF, TEAMS });

  Kit.levels.push(L);
  if (node) module.exports = L; else root.ProjectAd = L;
})(typeof globalThis !== 'undefined' ? globalThis : this);
