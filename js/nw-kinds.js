/* More networking: ten tickets of their own, next to the path of the 100 levels. A switch without buttons (ios.js), a service for customers on the internet,
   IPv6, and one range of addresses for four networks. The kinds of faults are added to those of net-kinds.js and work in the same way. */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, Net = node ? require('./net.js') : root.Net, Kit = node ? require('./kit.js') : root.Kit, N = node ? require('./net-kinds.js') : root.NetKinds, Ios = node ? require('./ios.js') : root.Ios;
  const { MASK, INTRANET, office, fixed, auto, cable, addNet, setPort, place, server, accessPoint, wireless, goal, phoneCompany, nic, automatic } = Kit, { K, kind } = N;
  const dev = (d, section) => ({ view: 'dev', dev: d, admin: { [d]: [section] } }), cli = p => dev(p.d || 'sw', 'cli'), copy = x => JSON.parse(JSON.stringify(x));

  /* ----- a switch with a command line ----- */
  const sw = p => p.d || 'sw', conf = (w, p) => w.ios[sw(p)].ports[p.n], port = (w, p) => w.ports[sw(p) + '.' + p.n], set = (w, p, x) => { Object.assign(conf(w, p), copy(x)); Ios.sync(w); }, good = (w, p, g) => set(w, p, { ...conf(g, p), desc: conf(w, p).desc });
  const ios = (id, layer, make, done, solve, facts) => kind(id, layer, cli, make, done, solve, (g, p) => ({ d: sw(p), if: p.n && Ios.short(p.n), vlan: p.n && conf(g, p).access, ...(facts ? facts(g, p) : {}) }));
  ios('iosvlan', 2, (w, p) => set(w, p, { access: p.v }), (w, p, g) => conf(w, p).mode === 'access' && port(w, p).vlan === port(g, p).vlan, (w, p, g) => { const v = conf(g, p).access; w.ios[sw(p)].vlans[v] = w.ios[sw(p)].vlans[v] || g.ios[sw(p)].vlans[v]; good(w, p, g); });
  const open = (w, p) => { port(w, p).off = false; delete port(w, p).err; };
  ios('iosshut', 1, (w, p) => { port(w, p).off = true; }, (w, p) => !port(w, p).off, open);
  /* The switch itself has blocked the port. It stays blocked until somebody switches it off and on again */
  ios('ioserr', 1, (w, p) => Object.assign(port(w, p), { off: true, err: 'bpduguard' }), (w, p) => !port(w, p).off, open);
  const carries = (w, p, g) => { const x = port(w, p), y = port(g, p); return conf(w, p).mode === 'trunk' && x.vlan === y.vlan && y.tagged.every(v => x.tagged.includes(v) || w.ios[sw(p)].vlans[v] === undefined) && (!conf(w, p).allowed || y.tagged.every(v => conf(w, p).allowed.includes(v))); }, tags = (g, p) => ({ native: conf(g, p).native, tags: conf(g, p).allowed.filter(v => v !== conf(g, p).native), all: Ios.ranges(conf(g, p).allowed) });
  ios('iostrunk', 2, (w, p) => set(w, p, { allowed: p.l }), carries, good, (g, p) => ({ ...tags(g, p), now: Ios.ranges(p.l), lack: Ios.ranges(conf(g, p).allowed.filter(v => !p.l.includes(v))) }));
  ios('iosmode', 2, (w, p) => set(w, p, { mode: 'access', access: 1, native: 1, allowed: null }), carries, good, tags);
  ios('iosnovlan', 2, (w, p) => { p.v.forEach(v => { delete w.ios[sw(p)].vlans[v]; }); Ios.sync(w); }, (w, p) => p.v.every(v => w.ios[sw(p)].vlans[v] !== undefined), (w, p, g) => { p.v.forEach(v => { w.ios[sw(p)].vlans[v] = w.ios[sw(p)].vlans[v] || g.ios[sw(p)].vlans[v]; }); Ios.sync(w); }, (g, p) => ({ list: p.v.map(v => [v, g.ios[sw(p)].vlans[v]]) }));
  ios('iospoe', 1, (w, p) => { port(w, p).poe = false; }, (w, p) => port(w, p).poe, (w, p) => { port(w, p).poe = true; });
  ios('iosssh', 6, (w, p) => { w.ios[sw(p)].vty = ['telnet', 'ssh']; }, (w, p) => !w.ios[sw(p)].vty.includes('telnet'), (w, p) => { w.ios[sw(p)].vty = ['ssh']; });
  ios('iossave', 2, (w, p) => { w.ios[sw(p)].saved = ''; }, (w, p) => Ios.saved(w, sw(p)), (w, p) => Ios.keep(w, sw(p)));

  /* ----- a service for customers on the internet ----- */
  const list = w => w.hosts.router.forwards, at = (w, n) => list(w).find(f => +f.port === n && f.on !== false), leads = (f, g) => !!f && !!g && f.to === g.to && +(f.inner || f.port) === +(g.inner || g.port), fwd = (id, make, done, solve) => kind(id, 4, dev('router', 'publish'), make, done, solve, (g, p) => ({ ...at(g, 443), ...p }));
  const right = (w, p, g) => { const good = copy(at(g, p.port)), i = list(w).findIndex(f => +f.port === p.port); if (i < 0) list(w).push(good); else list(w)[i] = good; };
  fwd('fwdnew', (w, p) => { w.hosts.router.forwards = list(w).filter(f => f.port !== p.port); }, (w, p, g) => leads(at(w, p.port), at(g, p.port)), right);
  fwd('fwdto', (w, p) => Object.assign(at(w, p.port), p.set), (w, p, g) => leads(at(w, p.port), at(g, p.port)), right);
  fwd('fwdout', (w, p) => { list(w).push({ port: p.port, to: p.to, inner: p.port, on: true }); }, (w, p) => !list(w).some(f => f.on !== false && f.to === p.to), (w, p) => { w.hosts.router.forwards = list(w).filter(f => f.to !== p.to); });

  /* ----- IPv6 ----- */
  const v6 = (w, p) => w.hosts.router.ifs[p.i || 0].v6, six = (id, make, done, solve) => kind(id, 3, dev('router', 'six'), make, done, solve, (g, p) => ({ zone: g.hosts.router.ifs[p.i || 0].zone, net: v6(g, p).net, range: g.isp6.router }));
  six('ra', (w, p) => { v6(w, p).on = false; }, (w, p) => v6(w, p).on, (w, p) => { v6(w, p).on = true; });
  six('sixnet', (w, p) => { v6(w, p).net = p.v; }, (w, p, g) => v6(w, p).net === v6(g, p).net, (w, p, g) => { v6(w, p).net = v6(g, p).net; });
  six('sixwall', w => { w.hosts.router.wall6 = false; }, w => w.hosts.router.wall6, w => { w.hosts.router.wall6 = true; });
  kind('sixpc', 3, p => ({ view: 'pc', app: 'net', pc: p.pc }), (w, p) => { nic(w, p.pc).no6 = true; }, (w, p) => !nic(w, p.pc).no6, (w, p) => { nic(w, p.pc).no6 = false; });

  /* ----- one range of addresses for several networks ----- */
  const ifs = (w, p) => w.hosts.router.ifs[p.i];
  kind('cut', 3, dev('router', 'nets'), (w, p) => Object.assign(ifs(w, p), p.set), (w, p, g) => { const a = ifs(w, p), b = ifs(g, p), x = a.pool; return a.ip === b.ip && a.mask === b.mask && (!b.pool.on || (x.on && Net.same(x.from, a.ip, a.mask) && Net.same(x.to, a.ip, a.mask) && Net.num(x.to) - Net.num(x.from) >= 5)); }, (w, p, g) => { const b = ifs(g, p); Object.assign(ifs(w, p), { ip: b.ip, mask: b.mask }); Object.assign(ifs(w, p).pool, copy(b.pool)); },
    (g, p) => { const x = ifs(g, p), size = 2 ** (32 - Net.bits(x.mask)), first = Net.num(x.ip) - 1; return { zone: x.zone, ip: x.ip, mask: x.mask, bits: Net.bits(x.mask), size, first: Net.text(first), last: Net.text(first + size - 1), n: (first & 255) / size + 1, from: x.pool.from, to: x.pool.to, dhcp: x.pool.on }; });
  kind('cutpc', 3, p => ({ view: 'pc', app: 'net', pc: p.pc }), K.addr.make, K.addr.done, K.addr.solve, (g, p) => ({ ...p, mask: nic(g, 'router').mask }));

  /* ===== The offices ===== */
  const LINE = ['pc', 'wall', 'panel', 'sw'], AIR = ['pc', 'ap', 'panel', 'sw'], ALLOW = l => l.map(([from, to, p, act]) => ({ from, to, port: p, act })), line = w => { w.isp = { router: { ip: '198.51.100.2', mask: '255.255.255.252', gw: '198.51.100.1' } }; w.hosts.router.wan = { ...w.isp.router }; };
  const printerAt = (w, socket, n) => { cable(w, 'd-printer', 'wall.0' + socket, 'printer.eth', 5, { locked: true, who: 'fine' }); cable(w, 'p-printer', 'panel.0' + socket, 'sw.' + n, 1, { locked: true, who: 'fine' }); }, serverAt = (w, p) => cable(w, 'p-srv', 'srv.eth', p, 2, { locked: true, who: 'server' });
  const spare = w => { delete w.cables['d-boss']; delete w.cables['p-boss']; delete w.hosts.boss; delete w.ports['boss.eth']; }, PORTAL = 'portal.example.com', portal = router => ({ id: 'six', router: router || 'router.lan', name: PORTAL, port: 443, six: true });
  /* Customers are not in the office. They reach the server from the internet or not at all */
  const shop = (w, to) => { w.hosts.router.forwards = [{ port: 443, to, inner: 443, on: true }]; w.goals.cust = [{ id: 'shop', outside: 'router', port: 443 }]; };
  const with6 = (w, nets) => { w.six = true; w.isp6 = { router: '2001:db8:10::/48' }; w.hosts.router.wall6 = true; w.zone6 = { [PORTAL]: '2001:db8:80::80' }; w.internet['2001:db8:80::80'] = { tcp: [80, 443] }; w.hosts.router.ifs.forEach(f => { if (nets.includes(f.zone)) f.v6 = { on: true, net: `2001:db8:10:${f.tag || 10}::` }; }); };
  /* 192.168.10.0/24 in four equal parts */
  const PART = { office: 0, phones: 64, guest: 128, servers: 192 }, CUT = '255.255.255.192', quarter = w => {
    w.hosts.router.ifs.filter(f => f.zone in PART).forEach(f => { const n = PART[f.zone], ip = i => '192.168.10.' + (n + i); Object.assign(f, { ip: ip(1), mask: CUT }); Object.assign(f.pool, { from: ip(30), to: ip(60) }); });
    for (const [id, n] of [['accounts', 10], ['boss', 11], ['printer', 20]]) if (w.hosts[id]) Object.assign(nic(w, id), { ip: '192.168.10.' + n, mask: CUT });
  };
  const rooms = (id, more, world, never) => ({ id, steps: [], also: ['accounts'], socket: 'wall.03', admin: {}, world, ...(never ? { never } : {}), ...more });
  const unsaved = (...d) => w => [['unsaved', d.some(x => !Ios.saved(w, x))]], extra = to => w => [['fwdmore', list(w).some(f => f.on !== false && f.port && f.to && !(+f.port === 443 && f.to === to && +(f.inner || f.port) === 443))]], wall = w => [['sixopen', !w.hosts.router.wall6]], both = (...l) => w => l.flatMap(f => f(w));

  const ROOM7 = rooms('nw-a', { room: { title: 'nw7', items: ['pc1', 'pc2'], sockets: ['03', '04'] }, pcs: ['pc1', 'pc2'], stations: [...LINE, 'router', 'net'] }, () => {
    const w = office(); w.cables['p-recorder'].b = 'sw.8'; setPort(w, 'sw.7', 10); place(w, 'pc1', 3, 7, auto('31')); place(w, 'pc2', 4, 3, auto('32')); w.goals = { pc1: [goal.web()], pc2: [goal.web()], accounts: [goal.web()] };
    return Ios.adopt(w, 'sw', 'switch-1', { 1: 'Accounts', 2: 'Manager', 3: 'PC2', 7: 'PC1', 8: 'Cameras', up: 'Router' });
  }, unsaved('sw'));
  const SHOP = '192.168.10.30', SALE = rooms('nw-b', { room: { title: 'nws', items: ['pc1', 'pc2'], sockets: ['03', '04'] }, server: true, pcs: ['pc1', 'pc2'], also: ['accounts', 'cust'], stations: [...LINE, 'router', 'srv', 'net'] }, () => {
    const w = office(); spare(w); line(w); place(w, 'pc1', 3, 3, fixed('31', '192.168.10.50'), { tcp: [3389] }); place(w, 'pc2', 4, 4, auto('32')); server(w, { ip: SHOP }); serverAt(w, 'sw.6'); w.hosts.router.names = { [INTRANET]: SHOP }; w.hosts.srv.services = [{ id: 'web', port: 443, on: true }];
    w.goals = { pc1: [goal.intranet(), goal.web()], pc2: [goal.intranet(), goal.web()], accounts: [goal.web()] }; shop(w, SHOP); return w;
  }, extra(SHOP));
  const SIX = rooms('nw-c', { room: { title: 'room4', items: ['pc1', 'pc2', 'pc3'], sockets: ['03', '04', '05'] }, pcs: ['pc1', 'pc2', 'pc3'], stations: [...LINE, 'router', 'net'] }, () => {
    const w = office(); line(w); [1, 2, 3].forEach(i => place(w, 'pc' + i, i + 2, i + 2, auto('3' + i))); with6(w, ['office']); w.goals = { accounts: [goal.web()] }; ['pc1', 'pc2', 'pc3'].forEach(p => { w.goals[p] = [goal.web(), portal()]; }); return w;
  }, wall);
  const NIGHT = rooms('nw-d', { room: { title: 'room3', items: ['pc1', 'pc2', 'printer'], sockets: ['03', '04', '05'] }, pcs: ['pc1', 'pc2'], stations: [...LINE, 'router', 'net'] }, () => {
    const w = office(); place(w, 'pc1', 3, 3, auto('31')); place(w, 'pc2', 4, 4, auto('32')); printerAt(w, 5, 5); w.goals = { pc1: [goal.web(), goal.print()], pc2: [goal.web(), goal.print()], accounts: [goal.web()] };
    return Ios.adopt(w, 'sw', 'switch-1', { 1: 'Accounts', 2: 'Manager', 3: 'PC1', 4: 'PC2', 5: 'Printer', 7: 'Cameras', up: 'Router' });
  }, unsaved('sw'));
  const SRV = '192.168.10.200', FOUR = rooms('nw-e', { room: { title: 'room10', items: ['pc1', 'pc2', 'phone'], sockets: ['03', '04', '05'] }, server: true, cuts: true, pcs: ['pc1', 'pc2', 'phone'], stations: { pc1: [...LINE, 'router', 'srv', 'net'], pc2: [...LINE, 'router', 'srv', 'net'], phone: [...LINE, 'router', 'net'], accounts: [...LINE, 'router', 'net'] } }, () => {
    const w = office(); spare(w); ['guest', 'phones', 'servers'].forEach(z => addNet(w, z)); phoneCompany(w); quarter(w); w.hosts.router.ifs[3].pool.on = false;
    place(w, 'pc1', 3, 3, auto('31')); place(w, 'pc2', 4, 4, auto('32')); place(w, 'phone', 5, 5, auto('36')); setPort(w, 'sw.5', 40); server(w, { ip: SRV, mask: CUT, gw: '192.168.10.193', dns: '192.168.10.193' }); serverAt(w, 'sw.6'); setPort(w, 'sw.6', 50); w.hosts.router.names = { [INTRANET]: SRV };
    w.hosts.router.rules = ALLOW([['guest', 'inside', 'any', 'block'], ['phones', 'inside', 'any', 'block']]); w.goals = { pc1: [goal.web(), goal.intranet()], pc2: [goal.web(), goal.intranet()], phone: [goal.phone('router.lan.40')], accounts: [goal.web()] }; return w;
  }, w => [['overlap', clash(w.hosts.router.ifs)]]);
  /* Do two networks of the router share addresses? */
  function clash(l) { const span = l.filter(f => Net.maskOk(f.mask) && Net.num(f.ip) > 0).map(f => { const a = (Net.num(f.ip) & Net.num(f.mask)) >>> 0; return [a, a + 2 ** (32 - Net.bits(f.mask)) - 1]; }); return span.some((a, i) => span.some((b, j) => j > i && a[0] <= b[1] && b[0] <= a[1])); }
  const FLOOR = rooms('nw-f', { room: { title: 'room6', items: ['pc1', 'pc2', 'phone'], sockets: ['03', '04'], hub: 'f2', ports: 6 }, pcs: ['pc1', 'pc2', 'phone'], stations: ['pc', 'f2', 'wall', 'panel', 'sw', 'router', 'net'] }, () => {
    const w = N.solved(Kit.levels.find(l => l.id === 't6')); for (const c of ['link', 'blue']) Object.assign(w.cables[c], { locked: true, who: 'fine' });
    Ios.adopt(w, 'sw', 'switch-1', { 1: 'Accounts', 2: 'Manager', 4: 'Floor 2', 7: 'Cameras', up: 'Router' }); return Ios.adopt(w, 'f2', 'switch-2', { 1: 'PC1', 2: 'PC2', 3: 'Phone', 6: 'switch-1' });
  }, unsaved('sw', 'f2'));
  const DMZ = '192.168.50.30', ZONE = rooms('nw-g', { room: { title: 'nws', items: ['pc1', 'pc2', 'printer'], sockets: ['03', '04', '05'] }, server: true, pcs: ['pc1', 'pc2'], also: ['accounts', 'cust'], stations: [...LINE, 'router', 'srv', 'net'], admin: { router: ['rules'] } }, () => {
    const w = office(); spare(w); line(w); addNet(w, 'servers'); w.hosts.router.ifs[1].pool.on = false; place(w, 'pc1', 3, 3, fixed('31', '192.168.10.50'), { tcp: [3389, 445] }); place(w, 'pc2', 4, 4, auto('32')); printerAt(w, 5, 5); server(w, { ip: DMZ, gw: '192.168.50.1', dns: '192.168.50.1' }); serverAt(w, 'sw.6'); setPort(w, 'sw.6', 50);
    w.hosts.srv.services = [{ id: 'web', port: 443, on: true }]; w.hosts.router.names = { [INTRANET]: DMZ }; w.hosts.router.rules = ALLOW([['office', 'servers', 443, 'allow'], ['office', 'servers', 'any', 'block'], ['servers', 'inside', 'any', 'block']]);
    w.goals = { pc1: [goal.intranet(), goal.web(), goal.print()], pc2: [goal.intranet(), goal.web(), goal.print()], accounts: [goal.web()] }; shop(w, DMZ); return w;
  }, both(extra(DMZ), w => [['srvinside', Net.tcp(w, 'srv', '192.168.10.50', 445).ok, 'pc1']]));
  const VISIT = rooms('nw-h', { room: { title: 'room5', items: ['pc1', 'pc2', 'lap', 'guest'], sockets: ['03', '04'], ap: true }, pcs: ['pc1', 'pc2', 'lap', 'guest'], stations: { pc1: [...LINE, 'router', 'net'], pc2: [...LINE, 'router', 'net'], lap: [...AIR, 'router', 'net'], guest: [...AIR, 'router', 'net'], accounts: [...LINE, 'router', 'net'] } }, () => {
    const w = office(); line(w); addNet(w, 'guest'); place(w, 'pc1', 3, 3, auto('31')); place(w, 'pc2', 4, 5, auto('32')); accessPoint(w, 5, [{ ssid: 'Office', key: 'blue-Canal-42', vlan: 10, on: true }, { ssid: 'Visitors', key: 'coffee-break', vlan: 30, on: true }]); cable(w, 'p-ap', 'panel.05', 'sw.4', 1, { locked: true, who: 'fine' }); setPort(w, 'sw.4', 10, [30]);
    wireless(w, 'lap', '34', 'Office', 'blue-Canal-42'); wireless(w, 'guest', '35', 'Visitors', 'coffee-break'); with6(w, ['office', 'guest']); w.hosts.router.rules = ALLOW([['guest', 'inside', 'any', 'block']]);
    w.goals = { accounts: [goal.web()], guest: [goal.web('router.lan.30'), portal('router.lan.30')] }; ['pc1', 'pc2', 'lap'].forEach(p => { w.goals[p] = [goal.web(), portal()]; }); return w;
  }, both(wall, w => [['guestwifi', w.aps.ap.nets[1].vlan !== 30, 'guest']]));
  const BOX = rooms('nw-i', { room: { title: 'room10', items: ['pc1', 'lap', 'phone'], sockets: ['03', '04', '05'], ap: true }, server: true, pcs: ['pc1', 'lap', 'phone'], stations: { pc1: [...LINE, 'router', 'srv', 'net'], lap: [...AIR, 'router', 'srv', 'net'], phone: [...LINE, 'router', 'net'], accounts: [...LINE, 'router', 'net'] } }, () => {
    const w = office(); spare(w); addNet(w, 'cams', { pool: { on: false, from: '192.168.20.100', to: '192.168.20.199' } }); addNet(w, 'phones'); addNet(w, 'servers', { pool: { on: false, from: '192.168.50.100', to: '192.168.50.199' } }); phoneCompany(w);
    place(w, 'pc1', 3, 3, auto('31')); accessPoint(w, 5, [{ ssid: 'Office', key: 'blue-Canal-42', vlan: 10, on: true }]); cable(w, 'p-ap', 'panel.05', 'sw.4', 1, { locked: true, who: 'fine' }); place(w, 'phone', 4, 5, auto('36')); setPort(w, 'sw.5', 40); wireless(w, 'lap', '34', 'Office', 'blue-Canal-42');
    server(w, { ip: '192.168.50.5', gw: '192.168.50.1', dns: '192.168.50.1' }); serverAt(w, 'sw.6'); setPort(w, 'sw.6', 50); w.hosts.router.names = { [INTRANET]: '192.168.50.5' }; w.hosts.router.rules = ALLOW([['any', 'servers', 443, 'allow'], ['any', 'servers', 'any', 'block'], ['phones', 'inside', 'any', 'block'], ['cams', 'net', 'any', 'block']]);
    w.goals = { pc1: [goal.web(), goal.intranet()], lap: [goal.web(), goal.intranet()], phone: [goal.phone('router.lan.40')], accounts: [goal.web()] }; return Ios.adopt(w, 'sw', 'switch-1', { 1: 'Accounts', 3: 'PC1', 4: 'Access point', 5: 'Phone', 6: 'Server', 7: 'Cameras', up: 'Router' });
  }, both(unsaved('sw'), w => [['camsoffice', w.ports['sw.7'].vlan !== 20], ['telnet', w.ios.sw.vty.includes('telnet')]]));
  const LAST = rooms('nw-j', { room: { title: 'room10', items: ['pc1', 'lap', 'guest', 'phone'], sockets: ['03', '04', '05'], ap: true }, server: true, cuts: true, pcs: ['pc1', 'lap', 'guest', 'phone'], also: ['accounts', 'cust'], stations: { pc1: [...LINE, 'router', 'srv', 'net'], lap: [...AIR, 'router', 'srv', 'net'], guest: [...AIR, 'router', 'net'], phone: [...LINE, 'router', 'net'], accounts: [...LINE, 'router', 'net'] } }, () => {
    const w = office(); spare(w); line(w); ['guest', 'phones', 'servers'].forEach(z => addNet(w, z)); phoneCompany(w); quarter(w); w.hosts.router.ifs[3].pool.on = false; place(w, 'pc1', 3, 3, fixed('31', '192.168.10.12', { mask: CUT }), { tcp: [3389] });
    accessPoint(w, 5, [{ ssid: 'Office', key: 'blue-Canal-42', vlan: 10, on: true }, { ssid: 'Visitors', key: 'coffee-break', vlan: 30, on: true }]); cable(w, 'p-ap', 'panel.05', 'sw.4', 1, { locked: true, who: 'fine' }); setPort(w, 'sw.4', 10, [30]); place(w, 'phone', 4, 5, auto('36')); setPort(w, 'sw.5', 40); wireless(w, 'lap', '34', 'Office', 'blue-Canal-42'); wireless(w, 'guest', '35', 'Visitors', 'coffee-break');
    server(w, { ip: SRV, mask: CUT, gw: '192.168.10.193', dns: '192.168.10.193' }); serverAt(w, 'sw.6'); setPort(w, 'sw.6', 50); w.hosts.srv.services = [{ id: 'web', port: 443, on: true }]; w.hosts.router.names = { [INTRANET]: SRV }; with6(w, ['office', 'guest']);
    w.hosts.router.rules = ALLOW([['guest', 'inside', 'any', 'block'], ['phones', 'inside', 'any', 'block'], ['servers', 'inside', 'any', 'block'], ['cams', 'net', 'any', 'block']]); w.goals = { pc1: [goal.web(), goal.intranet(), portal()], lap: [goal.web(), goal.intranet(), portal()], guest: [goal.web('router.lan.30'), portal('router.lan.30')], phone: [goal.phone('router.lan.40')], accounts: [goal.web()] }; shop(w, SRV);
    return Ios.adopt(w, 'sw', 'switch-1', { 1: 'Accounts', 3: 'PC1', 4: 'Access point', 5: 'Phone', 6: 'Server', 7: 'Cameras', up: 'Router' });
  }, both(unsaved('sw'), extra(SRV), wall, w => [['overlap', clash(w.hosts.router.ifs)], ['telnet', w.ios.sw.vty.includes('telnet')]]));

  /* [name, office, faults, more]. The name never changes */
  const OWN = { plan: true }, LEVELS = [
    ['w1', ROOM7, [['iosvlan', { n: 7, v: 20 }], ['iossave', {}]], OWN],
    ['w2', SALE, [['fwdnew', { port: 443 }], ['fwdout', { port: 3389, to: '192.168.10.50' }]], OWN],
    ['w3', SIX, [['ra', { i: 0 }], ['sixpc', { pc: 'pc2' }]], OWN],
    ['w4', NIGHT, [['ioserr', { n: 3 }], ['iosshut', { n: 4 }], ['iosvlan', { n: 5, v: 20 }], ['iossave', {}]], OWN],
    ['w5', FOUR, [['cut', { i: 3, set: { ip: '192.168.10.129' } }], ['cut', { i: 2, set: { ip: '192.168.10.40' } }], ['cutpc', { pc: 'pc1', v: 'cut', set: { ip: '192.168.10.12', mask: MASK, gw: '192.168.10.1', dns: '192.168.10.1' } }]], OWN],
    ['w6', FLOOR, [['iostrunk', { n: 4, l: [20] }], ['iosnovlan', { d: 'f2', v: [40] }], ['iosvlan', { d: 'f2', n: 2, v: 20 }], ['iossave', {}], ['iossave', { d: 'f2' }]], OWN],
    ['w7', ZONE, [['srvip', { v: 'gw', set: { gw: '192.168.10.1' } }], ['record', { v: '192.168.10.30' }], ['fwdto', { port: 443, set: { to: '192.168.10.30' } }], ['fwdout', { port: 3389, to: '192.168.10.50' }], ['rule', { from: 'servers', to: 'inside', port: 'any' }]], OWN],
    ['w8', VISIT, [['sixnet', { i: 0, v: '2001:db8:1:10::' }], ['apvlan', { i: 1, v: 10 }], ['ra', { i: 1 }], ['sixpc', { pc: 'pc2' }], ['sixwall', {}]], OWN],
    ['w9', BOX, [['iosmode', { n: 'up' }], ['iosnovlan', { v: [20, 40, 50] }], ['iosvlan', { n: 5, v: 1 }], ['iosvlan', { n: 6, v: 1 }], ['iosvlan', { n: 7, v: 1 }], ['iospoe', { n: 4 }], ['iosssh', {}], ['iossave', {}]], OWN],
    ['w10', LAST, [['ioserr', { n: 3 }], ['iostrunk', { n: 'up', l: [10, 20, 30] }], ['iosvlan', { n: 5, v: 10 }], ['cut', { i: 3, set: { ip: '192.168.10.65' } }], ['cut', { i: 2, set: { mask: '255.255.255.240', ip: '192.168.10.33' } }], ['cutpc', { pc: 'pc1', v: 'cut', set: { ip: '192.168.10.12', mask: MASK, gw: '192.168.10.1', dns: '192.168.10.1' } }], ['fwdto', { port: 443, set: { to: SHOP } }], ['fwdout', { port: 3389, to: '192.168.10.12' }], ['ra', { i: 1 }], ['sixwall', {}], ['iosssh', {}], ['iossave', {}]], OWN]
  ];
  N.source.push(...LEVELS); const lan = LEVELS.map(x => Object.assign(N.build(...x), { grade: 'nw' })); lan.forEach((l, i) => { l.gn = i + 1; });
  const NwKinds = { list: lan, clash }; Kit.levels.push(...lan);
  if (node) module.exports = NwKinds; else root.NwKinds = NwKinds;
})(typeof globalThis !== 'undefined' ? globalThis : this);
