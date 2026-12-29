/* Tickets 7 to 10: networks for each department, branch office, security check, after the power cut */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, Net = node ? require('./net.js') : root.Net, Kit = node ? require('./kit.js') : root.Kit;
  const { MASK, ROUTER, INTRANET, office, fixed, auto, host, cable, addNet, setPort, place, server, accessPoint, wireless, goal, phoneCompany, nic, automatic, ip, rule, strong, behind } = Kit;
  const LINE = ['pc', 'wall', 'panel', 'sw'], step = (id, layer, view, more) => ({ id, layer, view, ...more });
  const printerAt = (w, socket, port) => { cable(w, 'd-printer', 'wall.0' + socket, 'printer.eth', 5, { locked: true, who: 'fine' }); cable(w, 'p-printer', 'panel.0' + socket, 'sw.' + port, 1, { locked: true, who: 'fine' }); };
  const serverAt = (w, port) => cable(w, 'p-srv', 'srv.eth', port, 2, { locked: true, who: 'server' });

  /* ===== Ticket 7: every department has its own network ===== */
  const payroll = w => w.hosts.router.ifs[2], SRV = '192.168.50.5';
  const t7 = {
    id: 't7', grade: 'hard', room: { title: 'room7', items: ['pc1', 'pc2', 'printer'], sockets: ['03', '04', '05'], sub: { pc1: 'office', pc2: 'payroll' } }, server: true, pcs: ['pc1', 'pc2'], socket: 'wall.03', stations: [...LINE, 'router', 'srv', 'net'],
    admin: { router: ['nets', 'rules'], srv: ['ip'], sw: ['matrix'] },
    world() {
      const w = office(); addNet(w, 'servers', { pool: { on: false, from: '192.168.50.100', to: '192.168.50.199' } }); addNet(w, 'payroll');
      Object.assign(payroll(w), { ip: '192.168.16.1' }); payroll(w).pool.dns = '192.168.10.53';
      place(w, 'pc1', 3, 3, auto('31'), { tcp: [445] }); place(w, 'pc2', 4, 4, auto('32'), { tcp: [445] }); setPort(w, 'sw.4', 60); printerAt(w, 5, 5);
      server(w, { ip: SRV, gw: '192.168.10.1' }); serverAt(w, 'sw.6'); setPort(w, 'sw.6', 50);
      w.hosts.router.names = { [INTRANET]: SRV };
      w.hosts.router.rules = [['any', 'servers', 'any', 'block'], ['payroll', 'servers', 443, 'allow'], ['office', 'servers', 443, 'allow'], ['payroll', 'office', 9100, 'block'], ['payroll', 'office', 'any', 'block'], ['office', 'payroll', 'any', 'allow']].map(([from, to, port, act]) => ({ from, to, port, act }));
      w.goals = { pc1: [goal.intranet(), goal.web(), goal.print()], pc2: [goal.intranet('router.lan.60'), goal.web('router.lan.60'), goal.print('router.lan.60')] };
      return w;
    },
    never: w => [['adminport', ['pc1', 'pc2'].some(p => Net.tcp(w, p, ip(w, 'srv') || SRV, 22).ok), 'pc1'], ['payroll', !!ip(w, 'pc2') && Net.tcp(w, 'pc1', ip(w, 'pc2'), 445).ok, 'pc1']],
    steps: [
      step('iface', 3, 'dev', { dev: 'router', done: w => payroll(w).ip === '192.168.60.1' && payroll(w).mask === MASK, solve: w => Object.assign(payroll(w), { ip: '192.168.60.1', mask: MASK }) }),
      step('dns', 7, 'dev', { dev: 'router', done: w => [undefined, '', '192.168.60.1', '192.168.10.1'].includes(payroll(w).pool.dns), solve(w) { payroll(w).pool.dns = '192.168.60.1'; } }),
      step('back', 3, 'dev', { dev: 'srv', done: w => nic(w, 'srv').gw === '192.168.50.1', solve(w) { nic(w, 'srv').gw = '192.168.50.1'; } }),
      step('order', 4, 'dev', { dev: 'router', done(w) { const r = w.hosts.router.rules, at = f => r.indexOf(rule(w, f, 'servers', f === 'any' ? 'any' : 443)); return at('any') > at('payroll') && at('any') > at('office') && rule(w, 'any', 'servers', 'any').act === 'block'; }, solve(w) { const r = w.hosts.router.rules, x = rule(w, 'any', 'servers', 'any'); x.act = 'block'; r.splice(r.indexOf(x), 1); r.push(x); } }),
      step('print', 4, 'dev', { dev: 'router', done: w => rule(w, 'payroll', 'office', 9100).act === 'allow', solve(w) { rule(w, 'payroll', 'office', 9100).act = 'allow'; } }),
      step('secret', 4, 'dev', { dev: 'router', done: w => rule(w, 'office', 'payroll', 'any').act === 'block', solve(w) { rule(w, 'office', 'payroll', 'any').act = 'block'; } })
    ]
  };

  /* ===== Ticket 8: the branch office ===== */
  const KEY = 'Seven-Boats-Sail-19', BR = { ip: '192.168.80.1', from: '192.168.80.100', to: '192.168.80.199' };
  const branch = w => nic(w, 'r2'), hq = w => w.hosts.router.vpn, line = { ip: '203.0.113.66', mask: '255.255.255.248', gw: '203.0.113.65' };
  const t8 = {
    id: 't8', grade: 'hard', room: { title: 'room8', items: ['pc1', 'pc2'], hub: 'r2', ports: 4 }, server: true, pcs: ['pc1', 'pc2'], socket: 'wall.03', stations: ['pc', 'r2', 'net', 'router', 'sw', 'srv'],
    admin: { r2: ['wan', 'nets', 'vpn'], router: ['wan', 'vpn', 'rules'] },
    world() {
      const w = office();
      server(w); serverAt(w, 'sw.5'); w.hosts.router.names = { [INTRANET]: '192.168.10.5' };
      w.isp = { router: { ip: '198.51.100.2', mask: '255.255.255.252', gw: '198.51.100.1' }, r2: line };
      Object.assign(w.hosts.router, { wan: { ...w.isp.router }, vpn: { on: true, peer: '203.0.113.6', key: KEY, net: '192.168.8.0', mask: MASK }, rules: [{ from: 'vpn', to: 'office', port: 443, act: 'block' }, { from: 'vpn', to: 'office', port: 'any', act: 'block' }] });
      host(w, 'r2', { mac: Kit.mac('02'), mode: 'static', ip: '192.168.10.1', mask: MASK, gw: '', dnsMode: 'static', dns: '', zone: 'branch', pool: { on: true, from: '192.168.10.100', to: '192.168.10.199' } },
        { router: true, dns: true, tcp: [443], names: {}, rules: [], wan: { ...line, gw: '203.0.113.56' }, vpn: { on: true, peer: '198.51.100.2', key: 'Seven-Boats-Sail-91', net: '192.168.10.0', mask: MASK } }, 'r2.lan');
      w.ports['r2.in'] = { dev: 'r2', kind: 'switch', vlan: 1 }; for (let i = 1; i <= 4; i++) w.ports['r2.' + i] = { dev: 'r2', kind: 'switch', vlan: 1 };
      cable(w, 'r2-in', 'r2.lan', 'r2.in', 0, { locked: true, who: 'fine' });
      host(w, 'pc1', auto('31')); host(w, 'pc2', fixed('32', '192.168.10.77'));
      ['pc1', 'pc2'].forEach((h, i) => cable(w, 'd-' + h, 'r2.' + (i + 1), h + '.eth', 5, { locked: true, who: 'fine' }));
      t8.pcs.forEach(p => { w.goals[p] = [goal.web('r2.lan'), goal.intranet('r2.lan')]; });
      return w;
    },
    steps: [
      step('line', 3, 'dev', { dev: 'r2', done: w => Net.online(w, 'r2'), solve(w) { w.hosts.r2.wan = { ...line }; } }),
      step('lan', 3, 'dev', { dev: 'r2', done: w => Net.same(branch(w).ip, BR.ip, MASK) && branch(w).mask === MASK && branch(w).pool.on && Net.same(branch(w).pool.from, BR.ip, MASK), solve(w) { Object.assign(branch(w), { ip: BR.ip, mask: MASK }); Object.assign(branch(w).pool, { on: true, from: BR.from, to: BR.to }); } }),
      step('fixed', 3, 'pc', { app: 'net', pc: 'pc2', done(w) { const f = nic(w, 'pc2'); return f.mode === 'dhcp' || (Net.same(f.ip, BR.ip, MASK) && f.gw === branch(w).ip && f.ip !== branch(w).ip); }, solve: w => automatic(w, 'pc2') }),
      step('peer', 3, 'dev', { dev: 'router', done: w => hq(w).peer === line.ip && hq(w).on, solve(w) { hq(w).peer = line.ip; hq(w).on = true; } }),
      step('key', 6, 'dev', { dev: 'r2', done: w => w.hosts.r2.vpn.key === hq(w).key && strong(hq(w).key), solve(w) { w.hosts.r2.vpn.key = hq(w).key = KEY; } }),
      step('net', 3, 'dev', { dev: 'router', done: w => hq(w).mask === MASK && Net.same(hq(w).net, BR.ip, MASK), solve(w) { Object.assign(hq(w), { net: '192.168.80.0', mask: MASK }); } }),
      step('rule', 4, 'dev', { dev: 'router', done: w => rule(w, 'vpn', 'office', 443).act === 'allow', solve(w) { rule(w, 'vpn', 'office', 443).act = 'allow'; } }),
      step('names', 7, 'dev', { dev: 'r2', done: w => t8.pcs.every(p => { const f = nic(w, p); return (f.dnsMode === 'dhcp' ? branch(w).pool.dns : f.dns) === ROUTER; }), solve(w) { branch(w).pool.dns = ROUTER; t8.pcs.forEach(p => { if (nic(w, p).dnsMode === 'static') nic(w, p).dns = ROUTER; }); } })
    ]
  };

  /* ===== Ticket 9: the security check. Everything works, but too much is open ===== */
  const lobby = w => behind(w, 'panel.06');
  const lobbyOpen = w => { const p = w.ports[lobby(w)]; return !!p && !p.off && [p.vlan, ...(p.tagged || [])].some(v => v && v !== 30); };
  const officeNet = w => w.aps.ap.nets[0];
  const t9 = {
    id: 't9', grade: 'hard', room: { title: 'room9', items: ['pc1', 'lap', 'guest', 'printer'], sockets: ['03', '04', '05'], ap: true }, pcs: ['pc1', 'lap', 'guest'], also: ['accounts', 'boss'], socket: 'wall.03',
    stations: { pc1: [...LINE, 'router', 'net'], lap: ['pc', 'ap', 'panel', 'sw', 'router', 'net'], guest: ['pc', 'ap', 'panel', 'sw', 'router', 'net'] },
    admin: { router: ['login', 'forwards', 'rules'], sw: ['telnet', 'onoff', 'matrix'], ap: ['wifi'] },
    world() {
      const w = office(); addNet(w, 'cams', { pool: { on: false, from: '192.168.20.100', to: '192.168.20.199' } }); addNet(w, 'guest');
      place(w, 'pc1', 3, 3, auto('31'), { tcp: [3389] }); printerAt(w, 4, 5);
      accessPoint(w, 5, [{ ssid: 'Office', key: 'office123', vlan: 10, on: true }, { ssid: 'Visitors', key: 'coffee-break', vlan: 30, on: true }]);
      cable(w, 'p-ap', 'panel.05', 'sw.4', 1, { locked: true, who: 'fine' }); setPort(w, 'sw.4', 10, [30]);
      Object.assign(w.cables.yellow, { a: 'panel.06', b: 'sw.6' });
      Object.assign(nic(w, 'recorder'), { gw: '192.168.20.1', dns: '192.168.20.1' }); w.hosts.recorder.tcp = [443];
      wireless(w, 'lap', '34', 'Office', 'office123'); wireless(w, 'guest', '35', 'Visitors', 'coffee-break');
      w.hosts.router.forwards = [{ port: 3389, to: '192.168.10.102', on: true }];
      w.hosts.router.rules = [['guest', 'inside', 'any', 'block'], ['guest', 'router', 443, 'allow'], ['office', 'cams', 443, 'allow'], ['cams', 'inside', 'any', 'block'], ['cams', 'net', 'any', 'allow']].map(([from, to, port, act]) => ({ from, to, port, act }));
      w.sets = { sw: { telnet: true }, router: { pass: 'admin' } };
      w.goals = { pc1: [goal.web(), goal.print(), goal.cam()], lap: [goal.web(), goal.print()], guest: [goal.web('router.lan.30')] };
      return w;
    },
    never: w => [
      ['rdp', w.hosts.router.forwards.some(f => f.on)], ['pass', !strong(w.sets.router.pass)], ['telnet', w.sets.sw.telnet], ['wifi', !strong(officeNet(w).key)],
      ['guestadmin', Net.tcp(w, 'guest', '192.168.30.1', 443).ok, 'guest'], ['cams', Net.tcp(w, 'recorder', '203.0.113.10', 443).ok], ['lobby', lobbyOpen(w)]
    ],
    steps: [
      step('rdp', 4, 'dev', { dev: 'router', done: w => !w.hosts.router.forwards[0].on, solve(w) { w.hosts.router.forwards[0].on = false; } }),
      step('pass', 7, 'dev', { dev: 'router', done: w => strong(w.sets.router.pass), solve(w) { w.sets.router.pass = 'Nine-Green-Doors-27'; } }),
      step('telnet', 6, 'dev', { dev: 'sw', done: w => !w.sets.sw.telnet, solve(w) { w.sets.sw.telnet = false; } }),
      step('wifi', 2, 'dev', { dev: 'ap', done: w => strong(officeNet(w).key) && nic(w, 'lap').key === officeNet(w).key, solve(w) { if (!strong(officeNet(w).key)) officeNet(w).key = 'Four-Slow-Trains-58'; Object.assign(nic(w, 'lap'), { ssid: officeNet(w).ssid, key: officeNet(w).key }); } }),
      step('guest', 4, 'dev', { dev: 'router', done: w => rule(w, 'guest', 'router', 443).act === 'block', solve(w) { rule(w, 'guest', 'router', 443).act = 'block'; } }),
      step('cams', 4, 'dev', { dev: 'router', done: w => rule(w, 'cams', 'net', 'any').act === 'block', solve(w) { rule(w, 'cams', 'net', 'any').act = 'block'; } }),
      step('lobby', 1, 'dev', { dev: 'sw', done: w => !lobbyOpen(w), solve(w) { w.ports[lobby(w)].off = true; } })
    ]
  };

  /* ===== Ticket 10: after the power cut ===== */
  const saved = w => JSON.stringify(Object.keys(w.ports).filter(p => p.startsWith('sw.')).map(p => [w.ports[p].vlan, [...(w.ports[p].tagged || [])].sort(), !!w.ports[p].poe, !!w.ports[p].off]));
  const t10 = {
    id: 't10', grade: 'hard', room: { title: 'room10', items: ['pc1', 'lap', 'phone'], sockets: ['03', '04', '05'], ap: true }, server: true, pcs: ['pc1', 'lap', 'phone'], also: ['accounts'], socket: 'wall.03',
    stations: { pc1: [...LINE, 'router', 'srv', 'net'], phone: [...LINE, 'router', 'net'], lap: ['pc', 'ap', 'panel', 'sw', 'router', 'srv', 'net'], accounts: [...LINE, 'router', 'net'] },
    admin: { sw: ['poe', 'matrix', 'save'], router: ['wan', 'nets', 'names'], srv: ['ip', 'services'] }, saved,
    world() {
      const w = office(); addNet(w, 'cams', { pool: { on: false, from: '192.168.20.100', to: '192.168.20.199' } }); addNet(w, 'phones'); addNet(w, 'servers'); phoneCompany(w);
      delete w.cables['d-boss']; delete w.cables['p-boss']; delete w.hosts.boss; delete w.ports['boss.eth'];
      place(w, 'pc1', 3, 3, auto('31'), { clock: 'old' });
      accessPoint(w, 5, [{ ssid: 'Office', key: 'blue-Canal-42', vlan: 10, on: true }]); cable(w, 'p-ap', 'panel.05', 'sw.4', 1, { locked: true, who: 'fine' });
      place(w, 'phone', 4, 5, auto('36')); wireless(w, 'lap', '34', 'Office', 'blue-Canal-42');
      server(w, { ...auto('40') }); serverAt(w, 'sw.6'); w.hosts.router.names = { [INTRANET]: SRV };
      Object.keys(w.ports).filter(p => p.startsWith('sw.')).forEach(p => { setPort(w, p, 10); w.ports[p].poe = false; });   // the switch has forgotten everything
      Object.assign(w.cables.yellow, { a: 'sw.2', b: 'sw.8' });
      w.isp = { router: { ip: '198.51.100.2', mask: '255.255.255.252', gw: '198.51.100.1' } }; w.hosts.router.wan = { ip: '192.168.1.2', mask: MASK, gw: '192.168.1.1' };
      w.hosts.router.rules = [['any', 'servers', 443, 'allow'], ['any', 'servers', 'any', 'block'], ['phones', 'inside', 'any', 'block'], ['cams', 'net', 'any', 'block']].map(([from, to, port, act]) => ({ from, to, port, act }));
      w.sets = { sw: { saved: '' } };
      w.goals = { pc1: [goal.web(), goal.intranet()], lap: [goal.web(), goal.intranet()], phone: [goal.phone('router.lan.40')], accounts: [goal.web()] };
      return w;
    },
    never: w => [['camsoffice', w.ports['sw.7'].vlan !== 20], ['unsaved', w.sets.sw.saved !== saved(w)]],
    steps: [
      step('loop', 2, 'room', { done: w => !Net.segment(w, 'accounts.eth').storm, solve(w) { w.cables.yellow.b = null; } }),
      step('poe', 1, 'dev', { dev: 'sw', done: w => w.ports['sw.4'].poe, solve(w) { w.ports['sw.4'].poe = true; } }),
      step('trunk', 2, 'dev', { dev: 'sw', done: w => w.ports['sw.up'].vlan === 10 && [40, 50].every(v => w.ports['sw.up'].tagged.includes(v)), solve: w => setPort(w, 'sw.up', 10, [20, 40, 50]) }),
      step('access', 2, 'dev', { dev: 'sw', done: w => w.ports['sw.5'].vlan === 40 && w.ports['sw.6'].vlan === 50 && w.ports['sw.7'].vlan === 20, solve(w) { setPort(w, 'sw.5', 40); setPort(w, 'sw.6', 50); setPort(w, 'sw.7', 20); } }),
      step('line', 3, 'dev', { dev: 'router', done: w => Net.online(w, 'router'), solve(w) { w.hosts.router.wan = { ...w.isp.router }; } }),
      step('server', 3, 'dev', { dev: 'srv', done(w) { const f = nic(w, 'srv'); return f.mode === 'static' && f.ip === w.hosts.router.names[INTRANET] && f.gw === '192.168.50.1' && f.mask === MASK; }, solve(w) { Object.assign(nic(w, 'srv'), { mode: 'static', ip: SRV, mask: MASK, gw: '192.168.50.1', dnsMode: 'static', dns: '192.168.50.1' }); w.hosts.router.names[INTRANET] = SRV; } }),
      step('clock', 6, 'pc', { app: 'clock', pc: 'pc1', done: w => w.hosts.pc1.clock !== 'old', solve(w) { w.hosts.pc1.clock = 'ok'; } }),
      step('save', 2, 'dev', { dev: 'sw', done: w => w.sets.sw.saved === saved(w), solve(w) { w.sets.sw.saved = saved(w); } })
    ]
  };

  Kit.levels.push(t7, t8, t9, t10);
})(typeof globalThis !== 'undefined' ? globalThis : this);
