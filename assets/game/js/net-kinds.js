/* A library of network faults, and 18 network levels made from it. Such a level starts from the solved world of a ticket that exists already
   (same room, same devices) and breaks other things in it. A fault is [kind, parameters].
   kind(name, layer, where, make, done, solve): where = page on which it is repaired; good = the world as it should be. */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, Net = node ? require('./net.js') : root.Net, Kit = node ? require('./kit.js') : root.Kit;
  if (node) ['levels-1', 'levels-2', 'levels-3'].forEach(f => require('./' + f + '.js'));
  const { MASK, ROUTER, INTRANET, addNet, setPort, wireless, goal, nic, plugged, other, automatic, free, rule, strong } = Kit, K = {};
  const kind = (id, layer, where, make, done, solve, facts) => { K[id] = { id, layer, where: typeof where === 'function' ? where : () => where, make, done, solve, facts }; };
  const copy = x => JSON.parse(JSON.stringify(x)), same = (a, b) => JSON.stringify(a) === JSON.stringify(b), dev = (d, section) => ({ view: 'dev', dev: d, admin: { [d]: [section] } }), pcApp = app => p => ({ view: 'pc', app, pc: p.pc });
  const gate = (w, pc) => Net.iface(w, Net.goals(w, pc)[0].router), pool = (w, p) => w.hosts[p.r || 'router'].ifs[p.i || 0], sorted = p => [p.vlan, [...(p.tagged || [])].sort()];

  /* ----- cables ----- */
  const ENDS = { desk: ['wall.', 'pc.', ['wall.07', 'wall.06'], 'pc.eth'], link: ['ds.', 'wall.', ['ds.5', 'ds.6', 'ds.1'], 'wall.03'], up: ['f2.', 'wall.', ['f2.6', 'f2.5'], 'wall.03'], pc1: ['ds.', 'pc1.', ['ds.1', 'ds.5', 'ds.6'], 'pc1.eth'] }, cableOf = p => p.c === 'up' ? 'link' : p.c;
  const socketOf = (w, p) => { const c = p.c && w.cables[cableOf(p)], s = c && [c.a, c.b].find(x => x && x.startsWith('wall.')); return (s || 'wall.' + (p.s || '03')).replace('wall', 'panel'); };
  kind('loose', 1, { view: 'room' }, (w, p) => { w.cables[cableOf(p)].b = null; }, (w, p) => { const [a, b] = ENDS[p.c], c = w.cables[cableOf(p)]; return plugged(c, a, b) && (p.c === 'pc1' || !!Net.cableAt(w, socketOf(w, p))); },
    (w, p) => { const [, , list, end] = ENDS[p.c], c = w.cables[cableOf(p)]; c.a = c.b = null; c.a = free(w, list); c.b = end; });
  const PLUG = { side: ['wg', 'g', 'wo', 'o', 'wb', 'b', 'wn', 'n'], back: Net.T568B.slice().reverse(), one: ['wo', 'o', 'wg', 'g', 'wb', 'b', 'wn', 'n'] };
  kind('crimp', 1, { view: 'bench' }, (w, p) => { const e = w.cables[cableOf(p)].ends; e.a = { wires: Net.T568B.slice() }; e.b = { wires: PLUG[p.v || 'side'].slice(), ...(p.v === 'old' ? { bad: true, wires: Net.T568B.slice() } : {}) }; }, (w, p) => { const [a, b] = ENDS[p.c], c = w.cables[cableOf(p)]; return Net.cableSpeed(c) > 0 && plugged(c, a, b); },
    (w, p) => { const c = w.cables[cableOf(p)]; c.ends.b = { wires: c.ends.a.wires.slice() }; if (!K.crimp.done(w, p)) K.loose.solve(w, p); });
  /* The patch cable in the cabinet: missing, or in a port of another network. A locked one is replaced by a loose one, so that it can be moved */
  kind('patch', 1, { view: 'room' }, (w, p) => { const at = 'panel.' + p.s, x = Net.cableAt(w, at); let c = x && x.cable; if (c && c.locked) { delete w.cables[Object.keys(w.cables).find(k => w.cables[k] === c)]; c = null; } c = c || ['blue', 'yellow'].map(k => w.cables[k]).find(k => !k.a && !k.b); c.a = at; c.b = p.v || null; },
    (w, p) => p.to.includes(other(w, socketOf(w, p))), (w, p) => { const at = socketOf(w, p), x = Net.cableAt(w, at), c = x ? x.cable : ['blue', 'yellow'].map(k => w.cables[k]).find(k => !k.a || !k.b); c.a = c.b = null; c.a = at; c.b = free(w, p.to); });
  kind('srvplug', 1, { view: 'room' }, w => { w.cables.red.a = 'srv.eth'; w.cables.red.b = null; }, w => Net.segment(w, 'srv.eth').nics.includes('router.lan'), w => { const c = w.cables.red; c.a = c.b = null; c.a = 'srv.eth'; c.b = free(w, ['sw.5', 'sw.6']); });
  kind('loop', 2, { view: 'room' }, (w, p) => Object.assign(w.cables.yellow, { a: 'sw.' + p.a, b: 'sw.' + p.b }), w => !Net.segment(w, 'router.lan').storm, w => { w.cables.yellow.b = null; });

  /* ----- switch ----- */
  const port = p => 'sw.' + p.n;
  kind('poe', 1, dev('sw', 'poe'), (w, p) => { w.ports[port(p)].poe = false; }, (w, p) => w.ports[port(p)].poe, (w, p) => { w.ports[port(p)].poe = true; });
  kind('portoff', 1, dev('sw', 'onoff'), (w, p) => { w.ports[port(p)].off = true; }, (w, p) => !w.ports[port(p)].off, (w, p) => { w.ports[port(p)].off = false; });
  const full = p => (p.d || 'sw') + '.' + p.n, back = (w, p, good) => setPort(w, full(p), good.ports[full(p)].vlan, (good.ports[full(p)].tagged || []).slice());
  kind('vlan', 2, p => dev(p.d || 'sw', 'matrix'), (w, p) => { w.ports[full(p)].vlan = p.v; }, (w, p, good) => w.ports[full(p)].vlan === good.ports[full(p)].vlan, back);
  kind('trunk', 2, p => dev(p.d || 'sw', 'matrix'), (w, p) => { const x = w.ports[full(p)]; x.tagged = (x.tagged || []).filter(v => !p.v.includes(v)); }, (w, p, good) => same(sorted(w.ports[full(p)]), sorted(good.ports[full(p)])), back);
  /* The switch has lost everything */
  const plain = w => Object.keys(w.ports).filter(x => x.startsWith('sw.'));
  kind('blank', 2, dev('sw', 'matrix'), w => plain(w).forEach(x => setPort(w, x, 10)), (w, p, good) => plain(w).every(x => ['sw.2', 'sw.8'].includes(x) || same(sorted(w.ports[x]), sorted(good.ports[x]))), (w, p, good) => plain(w).forEach(x => setPort(w, x, good.ports[x].vlan, (good.ports[x].tagged || []).slice())));
  kind('telnet', 6, dev('sw', 'telnet'), w => { w.sets.sw.telnet = true; }, w => !w.sets.sw.telnet, w => { w.sets.sw.telnet = false; });
  kind('save', 2, dev('sw', 'save'), w => { w.sets.sw.saved = ''; }, (w, p, good, L) => w.sets.sw.saved === L.saved(w), (w, p, good, L) => { w.sets.sw.saved = L.saved(w); });
  kind('lobby', 1, dev('sw', 'onoff'), w => { Object.assign(w.cables.yellow, { a: 'panel.06', b: 'sw.6' }); w.ports['sw.6'].off = false; }, w => { const x = w.ports[other(w, 'panel.06')]; return !x || x.off || [x.vlan, ...(x.tagged || [])].every(v => !v || v === 30); }, w => { w.ports[other(w, 'panel.06')].off = true; });

  /* ----- Wi-Fi ----- */
  const nets = w => w.aps.ap.nets, wifi = dev('ap', 'wifi');
  kind('wkey', 2, pcApp('wifi'), (w, p) => { nic(w, p.pc).key = p.v; }, (w, p, good) => nets(w).some(n => n.on && n.ssid === nic(w, p.pc).ssid && n.key === nic(w, p.pc).key && n.ssid === nic(good, p.pc).ssid), (w, p, good) => { const s = nic(good, p.pc).ssid; Object.assign(nic(w, p.pc), { ssid: s, key: nets(w).find(n => n.ssid === s).key }); });
  kind('ssidoff', 2, wifi, (w, p) => { nets(w)[p.i].on = false; }, (w, p) => nets(w)[p.i].on, (w, p) => { nets(w)[p.i].on = true; });
  kind('apvlan', 2, wifi, (w, p) => { nets(w)[p.i].vlan = p.v; }, (w, p, good) => nets(w)[p.i].vlan === nets(good)[p.i].vlan, (w, p, good) => { nets(w)[p.i].vlan = nets(good)[p.i].vlan; });
  kind('weakkey', 2, wifi, w => { nets(w)[0].key = nic(w, 'lap').key = 'office123'; }, w => strong(nets(w)[0].key) && nic(w, 'lap').key === nets(w)[0].key, w => { if (!strong(nets(w)[0].key)) nets(w)[0].key = 'Four-Slow-Trains-58'; Object.assign(nic(w, 'lap'), { ssid: nets(w)[0].ssid, key: nets(w)[0].key }); });

  /* ----- settings of a PC ----- */
  const fits = (w, pc, good) => { const f = nic(w, pc), g = gate(good, pc), hosts = Object.keys(w.hosts); return f.mode === 'dhcp' ? !f.released : Net.check(f.ip, f.mask) === 'ok' && f.mask === g.mask && Net.same(f.ip, g.ip, g.mask) && f.gw === g.ip && f.ip !== g.ip && !hosts.some(h => h !== pc && nic(w, h).mode === 'static' && nic(w, h).ip === f.ip); };
  kind('addr', 3, pcApp('net'), (w, p) => Object.assign(nic(w, p.pc), { mode: 'static', dnsMode: 'static', ip: '192.168.10.51', mask: MASK, gw: ROUTER, dns: ROUTER }, p.set), (w, p, good) => fits(w, p.pc, good), (w, p) => automatic(w, p.pc));
  kind('released', 3, pcApp('cmd'), (w, p) => Object.assign(nic(w, p.pc), { mode: 'dhcp', dnsMode: 'dhcp', released: true }), (w, p, good) => fits(w, p.pc, good), (w, p) => automatic(w, p.pc));
  const inner = (w, pc) => Net.goals(w, pc).some(g => g.id === 'intranet');
  kind('pcdns', 7, pcApp('net'), (w, p) => Object.assign(nic(w, p.pc), { dnsMode: 'static', dns: p.v }), (w, p, good) => { const f = nic(w, p.pc); return (f.mode === 'dhcp' && f.dnsMode === 'dhcp') || [ROUTER, gate(good, p.pc).ip].includes(f.dns) || (!inner(w, p.pc) && !!(w.internet[f.dns] || {}).dns); }, (w, p) => { const f = nic(w, p.pc); if (f.mode === 'dhcp') f.dnsMode = 'dhcp'; else f.dns = gate(w, p.pc).ip; });
  kind('clock', 6, pcApp('clock'), (w, p) => { w.hosts[p.pc].clock = 'old'; }, (w, p) => w.hosts[p.pc].clock !== 'old', (w, p) => { w.hosts[p.pc].clock = 'ok'; });
  /* PCs keep the address of a box from home until they ask again */
  kind('renew', 3, p => ({ view: 'pc', app: 'cmd', pc: p.pcs[0] }), (w, p) => p.pcs.forEach((pc, i) => { nic(w, pc).lease = { ip: '192.168.0.' + (23 + i), mask: MASK, gw: '192.168.0.1', dns: '192.168.0.1', server: '192.168.0.1' }; }), (w, p) => p.pcs.every(pc => !nic(w, pc).lease && !nic(w, pc).released), (w, p) => p.pcs.forEach(pc => { delete nic(w, pc).lease; nic(w, pc).released = false; }));

  /* ----- router: networks, DHCP, line, firewall, names ----- */
  const netsOf = p => dev(p.r || 'router', 'nets');
  kind('dhcpoff', 3, netsOf, (w, p) => { pool(w, p).pool.on = false; }, (w, p) => pool(w, p).pool.on, (w, p) => { pool(w, p).pool.on = true; });
  kind('pool', 3, netsOf, (w, p) => { const x = pool(w, p).pool; x.to = x.from.replace(/\d+$/, '101'); }, (w, p) => { const f = pool(w, p), x = f.pool; return Net.same(x.from, f.ip, f.mask) && Net.same(x.to, f.ip, f.mask) && Net.num(x.to) - Net.num(x.from) >= 10; }, (w, p, good) => { const g = pool(good, p).pool; Object.assign(pool(w, p).pool, { from: g.from, to: g.to }); });
  kind('poolgw', 3, netsOf, (w, p) => { pool(w, p).pool.gw = p.v; }, (w, p) => (pool(w, p).pool.gw || pool(w, p).ip) === pool(w, p).ip, (w, p) => { delete pool(w, p).pool.gw; });
  kind('pooldns', 7, netsOf, (w, p) => { pool(w, p).pool.dns = p.v; }, (w, p, good) => { const d = pool(w, p).pool.dns || '', g = pool(good, p).pool.dns || ''; return d === g || d === ROUTER || (!p.r && (d === '' || d === pool(w, p).ip)); }, (w, p, good) => { pool(w, p).pool.dns = pool(good, p).pool.dns || ''; });
  kind('iface', 3, netsOf, (w, p) => { pool(w, p).ip = p.v; }, (w, p, good) => pool(w, p).ip === pool(good, p).ip && pool(w, p).mask === pool(good, p).mask, (w, p, good) => { const g = pool(good, p); Object.assign(pool(w, p), { ip: g.ip, mask: g.mask }); Object.assign(pool(w, p).pool, { from: g.pool.from, to: g.pool.to }); });
  kind('wan', 3, p => dev(p.r || 'router', 'wan'), (w, p) => Object.assign(w.hosts[p.r || 'router'].wan, p.set), (w, p) => Net.online(w, p.r || 'router'), (w, p) => { w.hosts[p.r || 'router'].wan = { ...w.isp[p.r || 'router'] }; });
  const find = (w, p) => rule(w, p.from, p.to, p.port, p.r);
  kind('rule', 4, p => p.web ? { view: 'pc', app: 'web', url: ROUTER } : dev(p.r || 'router', 'rules'), (w, p, good) => { find(w, p).act = find(good, p).act === 'allow' ? 'block' : 'allow'; }, (w, p, good) => find(w, p).act === find(good, p).act, (w, p, good) => { find(w, p).act = find(good, p).act; });
  /* The rule that blocks everything stands above the exceptions */
  kind('order', 4, dev('router', 'rules'), (w, p) => { const r = w.hosts.router.rules, x = find(w, p); r.splice(r.indexOf(x), 1); r.unshift(x); }, (w, p) => { const r = w.hosts.router.rules, x = find(w, p); return x.act === 'block' && r.every((y, i) => y.to !== p.to || y.act !== 'allow' || i < r.indexOf(x)); }, (w, p) => { const r = w.hosts.router.rules, x = find(w, p); x.act = 'block'; r.splice(r.indexOf(x), 1); r.push(x); });
  kind('forward', 4, dev('router', 'forwards'), w => { w.hosts.router.forwards[0].on = true; }, w => !w.hosts.router.forwards[0].on, w => { w.hosts.router.forwards[0].on = false; });
  kind('login', 7, dev('router', 'login'), (w, p) => { w.sets.router.pass = p.v || 'admin'; }, w => strong(w.sets.router.pass), w => { w.sets.router.pass = 'Nine-Green-Doors-27'; });
  kind('record', 7, dev('router', 'names'), (w, p) => { w.hosts.router.names[INTRANET] = p.v; }, (w, p, good) => w.hosts.router.names[INTRANET] === good.hosts.router.names[INTRANET], (w, p, good) => { w.hosts.router.names[INTRANET] = good.hosts.router.names[INTRANET]; });
  const vpn = (w, p) => w.hosts[p.r || 'router'].vpn;
  kind('peer', 3, p => dev(p.r || 'router', 'vpn'), (w, p) => { vpn(w, p).peer = p.v; }, (w, p, good) => vpn(w, p).peer === vpn(good, p).peer, (w, p, good) => { vpn(w, p).peer = vpn(good, p).peer; });
  kind('vkey', 6, p => dev(p.r || 'router', 'vpn'), (w, p) => { vpn(w, p).key = p.v; }, w => w.hosts.r2.vpn.key === w.hosts.router.vpn.key && strong(w.hosts.router.vpn.key), (w, p, good) => { for (const r of ['router', 'r2']) w.hosts[r].vpn.key = good.hosts[r].vpn.key; });
  kind('vnet', 3, p => dev(p.r || 'router', 'vpn'), (w, p) => { vpn(w, p).net = p.v; }, (w, p, good) => vpn(w, p).net === vpn(good, p).net && vpn(w, p).mask === vpn(good, p).mask, (w, p, good) => Object.assign(vpn(w, p), { net: vpn(good, p).net, mask: vpn(good, p).mask }));

  /* ----- server ----- */
  const FIX = ['mode', 'ip', 'mask', 'gw'];
  kind('srvip', 3, dev('srv', 'ip'), (w, p) => Object.assign(nic(w, 'srv'), p.set), (w, p, good) => FIX.every(k => nic(w, 'srv')[k] === nic(good, 'srv')[k]), (w, p, good) => FIX.forEach(k => { nic(w, 'srv')[k] = nic(good, 'srv')[k]; }));
  kind('service', 4, dev('srv', 'services'), w => { w.hosts.srv.services[0].on = false; }, w => w.hosts.srv.services[0].on, w => { w.hosts.srv.services[0].on = true; });
  kind('cert', 6, dev('srv', 'cert'), w => { w.hosts.srv.cert = 'old'; }, w => w.hosts.srv.cert === 'ok', w => { w.hosts.srv.cert = 'ok'; });

  /* ===== The solved world of a ticket ===== */
  function solved(L) { const w = L.world(); for (let i = 0; i < 4; i++) L.steps.forEach(s => { if (!s.done(w)) s.solve(w); }); return w; }
  const base = id => typeof id === 'object' ? id : id === 'all' ? ALL : Kit.levels.find(l => l.id === id);
  const line = w => { w.isp = { ...w.isp, router: { ip: '198.51.100.2', mask: '255.255.255.252', gw: '198.51.100.1' } }; w.hosts.router.wan = { ...w.isp.router }; };

  /* The largest office: everything from tickets 5, 9 and 10 in one room */
  const t10 = Kit.levels.find(l => l.id === 't10'), t9 = Kit.levels.find(l => l.id === 't9');
  const ALL = {
    ...t10, id: 'all', room: { title: 'room10', items: ['pc1', 'lap', 'guest', 'phone'], sockets: ['03', '04', '05'], ap: true }, pcs: ['pc1', 'lap', 'guest', 'phone'], also: ['accounts'], steps: [],
    stations: { ...t10.stations, pc1: ['pc', 'panel', 'sw', 'router', 'srv', 'net'], guest: ['pc', 'ap', 'panel', 'sw', 'router', 'net'] }, admin: { router: ['wan', 'nets', 'names', 'rules', 'login', 'forwards'], sw: ['onoff', 'poe', 'matrix', 'telnet', 'save'], ap: ['wifi'], srv: ['ip', 'services', 'cert'] },
    world() {
      const w = solved(t10); addNet(w, 'guest'); nets(w).push({ ssid: 'Visitors', key: 'coffee-break', vlan: 30, on: true }); setPort(w, 'sw.4', 10, [30]); w.ports['sw.4'].poe = true; wireless(w, 'guest', '35', 'Visitors', 'coffee-break');
      w.hosts.pc1.tcp = [3389]; w.hosts.router.forwards = [{ port: 3389, to: '192.168.10.102', on: false }]; Object.assign(w.sets, { router: { pass: 'Nine-Green-Doors-27' } }); w.sets.sw.telnet = false;
      Object.assign(nic(w, 'recorder'), { gw: '192.168.20.1', dns: '192.168.20.1' });
      w.hosts.router.rules = [['guest', 'inside', 'any', 'block'], ['guest', 'router', 443, 'block'], ['any', 'servers', 443, 'allow'], ['any', 'servers', 'any', 'block'], ['phones', 'inside', 'any', 'block'], ['cams', 'net', 'any', 'block']].map(([from, to, port, act]) => ({ from, to, port, act }));
      w.goals.guest = [goal.web('router.lan.30')]; ['yellow', 'blue'].forEach(c => { if (!w.cables[c].a || !w.cables[c].b) w.cables[c].a = w.cables[c].b = null; }); w.sets.sw.saved = t10.saved(w); return w;
    },
    never: w => [...t10.never(w), ...t9.never(w).filter(x => ['rdp', 'pass', 'telnet', 'wifi', 'guestadmin', 'cams'].includes(x[0])), ['guestsrv', Net.tcp(w, 'guest', '192.168.50.5', 443).ok, 'guest']]
  };

  /* [name, ticket it is based on, faults, more]. The name never changes. The number that players see comes from order.js */
  const OFFICE = ['sw.4', 'sw.5', 'sw.6'], D = { c: 'desk' }, LEVELS = [
    ['n1', 't1', [['loose', D]]],
    ['n2', 't1', [['patch', { ...D, s: '07', to: OFFICE }], ['released', { pc: 'pc' }]]],
    ['n3', 't2', [['loose', { c: 'link' }], ['addr', { pc: 'pc2', v: 'gw', set: { gw: '192.168.10.11' } }]]],
    ['n4', 't3', [['srvplug'], ['service']]],
    ['n5', 't1', [['crimp', { ...D, v: 'side' }], ['patch', { ...D, s: '07', v: 'sw.8', to: OFFICE }], ['pcdns', { pc: 'pc', v: '192.168.10.99' }]]],
    ['n6', 't5', [['poe', { n: 4 }], ['wkey', { pc: 'lap', v: 'blue-canal-42' }], ['ssidoff', { i: 1 }]]],
    ['n7', 't2', [['loop', { a: 5, b: 6 }], ['crimp', { c: 'pc1', v: 'back' }], ['addr', { pc: 'pc3', v: 'dup', set: { ip: '192.168.10.20' } }], ['rule', { from: 'office', to: 'net', port: 443, web: true }]]],
    ['n8', 't4', [['released', { pc: 'pc1' }], ['addr', { pc: 'pc2', v: 'mask', set: { ip: '192.168.10.60', mask: '255.255.255.240' } }], ['pool'], ['pcdns', { pc: 'pc3', v: '192.168.0.1' }], ['portoff', { n: 2, who: 'boss' }]]],
    ['n9', 't3', [['srvip', { v: 'ip', set: { ip: '192.168.10.80' } }], ['cert'], ['record', { v: '192.168.10.18' }], ['clock', { pc: 'pc1' }], ['pcdns', { pc: 'pc2', v: '1.1.1.1' }]]],
    ['n10', 't5', [['apvlan', { i: 1, v: 10 }], ['trunk', { n: 'up', v: [30] }], ['dhcpoff', { i: 1 }], ['wkey', { pc: 'lap', v: 'Blue-Canal-42' }], ['rule', { from: 'guest', to: 'inside', port: 'any' }]]],
    ['n11', 't6', [['loose', { c: 'up' }], ['vlan', { d: 'f2', n: 1, v: 20 }], ['trunk', { d: 'f2', n: 6, v: [40] }], ['iface', { i: 1, v: '192.168.4.1' }], ['pooldns', { i: 1, v: '192.168.40.53' }], ['rule', { from: 'phones', to: 'net', port: 5061 }]]],
    ['n12', 't4', [['loop', { a: 6, b: 8 }], ['wan', { v: 'gw', set: { gw: '198.51.100.9' } }], ['pool'], ['poolgw', { v: '192.168.10.254' }], ['renew', { pcs: ['pc1', 'pc3'] }], ['pcdns', { pc: 'pc3', v: '192.168.0.1' }], ['addr', { pc: 'pc2', v: 'ip', set: { ip: '192.168.1.60', gw: '192.168.1.1' } }], ['portoff', { n: 2, who: 'boss' }]], { rows: ['wan'], setup: w => setPort(w, 'sw.8', 10) }],
    ['n13', 't7', [['vlan', { n: 4, v: 10 }], ['dhcpoff', { i: 2 }], ['srvip', { v: 'gw', set: { gw: '192.168.60.1' } }], ['order', { from: 'any', to: 'servers', port: 'any' }], ['rule', { from: 'payroll', to: 'office', port: 9100 }], ['rule', { from: 'office', to: 'payroll', port: 'any' }], ['pooldns', { i: 2, v: '192.168.16.1' }]], { rows: ['dhcp'] }],
    ['n14', 't9', [['forward'], ['telnet'], ['login', { v: 'router1' }], ['weakkey'], ['apvlan', { i: 1, v: 10 }], ['rule', { from: 'guest', to: 'router', port: 443 }], ['rule', { from: 'guest', to: 'inside', port: 'any' }], ['rule', { from: 'cams', to: 'net', port: 'any' }], ['lobby']], { plan: true, never: w => [['guestprint', Net.tcp(w, 'guest', Kit.PRINTER, 9100).ok, 'guest']], setup: w => { w.ports['sw.6'].off = false; w.cables.yellow.a = w.cables.yellow.b = null; } }],
    ['n15', 't8', [['wan', { r: 'r2', v: 'ip', set: { ip: '203.0.113.86' } }], ['iface', { r: 'r2', v: '192.168.10.1' }], ['addr', { pc: 'pc2', v: 'ip', set: { ip: '192.168.10.77' } }], ['peer', { r: 'r2', v: '198.51.100.20' }], ['vkey', { v: 'Seven-Boats-Sail-9' }], ['vnet', { r: 'r2', v: '192.168.1.0' }], ['order', { from: 'vpn', to: 'office', port: 'any' }], ['pooldns', { r: 'r2', v: '192.168.80.1' }], ['service'], ['cert']], { admin: { srv: ['services', 'cert'] } }],
    ['n16', 't10', [['loop', { a: 2, b: 1 + 7 }], ['poe', { n: 4 }], ['vlan', { n: 6, v: 10 }], ['trunk', { n: 'up', v: [40, 50] }], ['iface', { i: 2, v: '192.168.4.1' }], ['srvip', { v: 'mask', set: { mask: '255.255.255.252' } }], ['record', { v: '192.168.50.50' }], ['pool'], ['clock', { pc: 'pc1' }], ['service']], { setup: w => { setPort(w, 'sw.8', 10); w.sets.sw.saved = t10.saved(w); } }],
    ['n17', 'all', [['forward'], ['login', { v: 'office1' }], ['telnet'], ['weakkey'], ['wan', { v: 'gw', set: { gw: '198.51.100.3' } }], ['iface', { i: 4, v: '192.168.3.1' }], ['dhcpoff', { i: 2 }], ['pooldns', { i: 4, v: '192.168.30.53' }], ['order', { from: 'any', to: 'servers', port: 'any' }], ['rule', { from: 'guest', to: 'inside', port: 'any' }], ['srvip', { v: 'gw', set: { gw: '192.168.10.1' } }], ['cert'], ['record', { v: '192.168.10.5' }], ['clock', { pc: 'pc1' }]]],
    ['n18', 'all', [['patch', { s: '03', to: ['sw.3'] }], ['poe', { n: 4 }], ['blank'], ['wan', { v: 'new', set: { ip: '192.168.1.2', mask: MASK, gw: '192.168.1.1' } }], ['iface', { i: 2, v: '192.168.0.40' }], ['iface', { i: 3, v: '192.168.0.50' }], ['iface', { i: 4, v: '192.168.0.30' }], ['dhcpoff', { i: 0 }], ['dhcpoff', { i: 2 }], ['dhcpoff', { i: 4 }],
      ['weakkey'], ['ssidoff', { i: 1 }], ['apvlan', { i: 1, v: 10 }], ['srvip', { v: 'new', set: { mode: 'dhcp', dnsMode: 'dhcp', ip: '', mask: '', gw: '' } }], ['service'], ['record', { v: '192.168.10.5' }], ['order', { from: 'any', to: 'servers', port: 'any' }], ['rule', { from: 'guest', to: 'inside', port: 'any' }], ['rule', { from: 'guest', to: 'router', port: 443 }], ['rule', { from: 'cams', to: 'net', port: 'any' }], ['login'], ['telnet'], ['save']]]
  ];

  /* What the texts have to name: the right values of the solved world */
  function facts(g, k, p) {
    const f = { ...p }, r = p.r || 'router'; if (K[k].facts) return Object.assign(f, K[k].facts(g, p));
    if (['dhcpoff', 'pool', 'poolgw', 'pooldns', 'iface'].includes(k)) { const x = pool(g, p); Object.assign(f, { r, zone: x.zone, ip: x.ip, mask: x.mask, first: x.pool.from, last: x.pool.to, dns: x.pool.dns || x.ip }); }
    if (k === 'vlan' || k === 'trunk') { const x = g.ports[full(p)]; Object.assign(f, { d: p.d || 'sw', port: p.n === 'up' ? 'UP' : p.n, vlan: x.vlan, tags: x.tagged || [] }); }
    if (k === 'srvip' || k === 'record') { const x = nic(g, 'srv'); Object.assign(f, { ip: x.ip, mask: x.mask, gw: x.gw }); }
    if (k === 'wan') Object.assign(f, { r, ...(g.isp || {})[r] }); if (['peer', 'vkey', 'vnet'].includes(k)) Object.assign(f, { r, ...g.hosts[r].vpn });
    if (k === 'wkey') { const ssid = nic(g, p.pc).ssid; Object.assign(f, { ssid, key: nets(g).find(n => n.ssid === ssid).key }); } if (k === 'ssidoff' || k === 'apvlan') Object.assign(f, { ssid: nets(g)[p.i].ssid, vlan: nets(g)[p.i].vlan });
    if (k === 'rule') f.act = find(g, p).act;
    return f;
  }

  function build(id, from, faults, more) {
    const B = base(from); more = more || {}; let ideal = null;
    /* Only parts of the devices page that a fault needs, plus those of the ticket */
    const admin = copy(B.admin || {}), count = {}, L = { ...B, id, base: B.id, made: true, rows: more.rows || [], ownPlan: more.plan, faults };
    const start = () => { const w = solved(B); if (faults.some(([k, p]) => k === 'wan' && !(p || {}).r) && !(w.isp || {}).router) line(w); if (more.setup) more.setup(w); return w; }, good = () => ideal = ideal || start();
    L.steps = faults.map(([k, p]) => {
      p = p || {}; const x = K[k], n = count[k] = (count[k] || 0) + 1; if (!x) throw Error(k); const at = x.where(p);
      for (const d in at.admin || {}) admin[d] = [...new Set([...(admin[d] || []), ...at.admin[d]])];
      return { id: k + (n > 1 ? n : ''), k, p, layer: x.layer, ...at, done: w => !!x.done(w, p, good(), L), solve: w => x.solve(w, p, good(), L), get f() { return facts(good(), k, p); } };
    });
    for (const d in more.admin || {}) admin[d] = [...new Set([...(admin[d] || []), ...more.admin[d]])];
    if (more.never) L.never = w => [...(B.never ? B.never(w) : []), ...more.never(w)];
    L.admin = Object.keys(admin).length ? admin : undefined; L.repair = (f => f ? cableOf(f[1]) : undefined)(faults.find(f => f[0] === 'crimp'));
    L.world = () => { const w = start(); faults.forEach(([k, p]) => K[k].make(w, p || {}, good(), L)); return w; };
    return L;
  }
  const one = (id, i) => { const [, from, faults, more] = LEVELS.find(x => x[0] === id); const L = build('day', from, [faults[i]], more), never = L.never; if (never && !/save$/.test(faults[i][0])) L.never = w => never(w).filter(x => x[0] !== 'unsaved' || !L.steps[0].done(w)); return Object.assign(L, { src: id, n: 0 }); };   // one fault of a level on its own, for practice. Saving the switch is a fault of its own
  const NetKinds = { K, kind, build, source: LEVELS, list: LEVELS.map(x => build(...x)), solved, one };
  Kit.levels.push(...NetKinds.list);
  if (node) module.exports = NetKinds; else root.NetKinds = NetKinds;
})(typeof globalThis !== 'undefined' ? globalThis : this);
