/* Tickets 3 to 6: server, wrong DHCP server, Wi-Fi, second floor.
   room = devices on the desk, hub = switch or router below it, sockets = wall sockets in the room, server = the cabinet has a server.
   admin = pages of the devices that can be changed in this ticket */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, Net = node ? require('./net.js') : root.Net, Kit = node ? require('./kit.js') : root.Kit;
  const { MASK, ROUTER, INTRANET, office, fixed, auto, host, cable, addNet, setPort, place, server, accessPoint, wireless, goal, phoneCompany, nic, plugged, officePort, goodAddress, automatic, free, near, behind, rule } = Kit;
  const LINE = ['pc', 'wall', 'panel', 'sw'], step = (id, layer, view, more) => ({ id, layer, view, ...more });

  /* ===== Ticket 3: the intranet is gone ===== */
  const web = w => w.hosts.srv.services[0];
  const t3 = {
    id: 't3', grade: 'easy', room: { title: 'room3', items: ['pc1', 'pc2'], sockets: ['03', '04'] }, server: true, pcs: ['pc1', 'pc2'], socket: 'wall.03', stations: [...LINE, 'srv', 'router', 'net'],
    admin: { srv: ['ip', 'services', 'cert'], router: ['names'] },
    world() {
      const w = office();
      place(w, 'pc1', 3, 3, auto('31')); place(w, 'pc2', 4, 4, auto('32', { dnsMode: 'static', dns: '8.8.8.8' }));
      server(w, { ip: '192.168.10.8' }, { cert: 'old' }); web(w).on = false;
      cable(w, 'red', 'srv.eth', null, 2);
      w.hosts.router.names = { [INTRANET]: '192.168.10.5', 'printer.internal': Kit.PRINTER };
      t3.pcs.forEach(p => { w.goals[p] = [goal.intranet(), goal.web()]; });
      return w;
    },
    steps: [
      step('plug', 1, 'room', { done: w => near(w, 'srv.eth', 'router.lan'), solve(w) { const c = w.cables.red; c.a = c.b = null; c.a = 'srv.eth'; c.b = free(w, ['sw.5', 'sw.6']); } }),
      step('service', 4, 'dev', { dev: 'srv', done: w => web(w).on, solve(w) { web(w).on = true; } }),
      step('cert', 6, 'dev', { dev: 'srv', done: w => w.hosts.srv.cert === 'ok', solve(w) { w.hosts.srv.cert = 'ok'; } }),
      step('record', 7, 'dev', { dev: 'router', done: w => w.hosts.router.names[INTRANET] === nic(w, 'srv').ip, solve(w) { w.hosts.router.names[INTRANET] = nic(w, 'srv').ip; } }),
      step('dns', 7, 'pc', { app: 'net', pc: 'pc2', done: w => nic(w, 'pc2').dnsMode === 'dhcp' || nic(w, 'pc2').dns === ROUTER, solve: w => automatic(w, 'pc2') })
    ]
  };

  /* ===== Ticket 4: a box from home hands out wrong addresses ===== */
  const HOME = { mask: MASK, gw: '192.168.0.1', dns: '192.168.0.1', server: '192.168.0.1' };
  const foreign = w => Net.segment(w, 'accounts.eth').nics.some(k => k !== 'router.lan' && Net.iface(w, k).pool);
  const t4 = {
    id: 't4', grade: 'medium', room: { title: 'room4', items: ['pc1', 'pc2', 'pc3'], sockets: ['03', '04', '05'] }, pcs: ['pc1', 'pc2', 'pc3'], also: ['boss'], socket: 'wall.03', stations: [...LINE, 'router', 'net'],
    admin: { sw: ['macs'], router: ['nets'] },
    world() {
      const w = office(), r = nic(w, 'router');
      place(w, 'pc1', 3, 3, auto('31', { lease: { ip: '192.168.0.23', ...HOME } }));
      place(w, 'pc2', 4, 4, fixed('32', '192.168.10.60', { mask: '255.255.255.240' }));
      place(w, 'pc3', 5, 5, auto('33', { lease: { ip: '192.168.0.24', ...HOME }, dnsMode: 'static', dns: '192.168.0.1' }));
      place(w, 'box', 6, 0, { mac: '02-00-5E-10-00-77', zone: 'home', mode: 'static', ip: '192.168.0.1', mask: MASK, gw: '', dnsMode: 'static', dns: '', pool: { on: true, quick: true, from: '192.168.0.20', to: '192.168.0.99' } }, { router: true, dns: true, tcp: [443] });
      delete w.cables['p-boss']; Object.assign(w.cables.blue, { a: 'panel.02', b: 'sw.2' }); Object.assign(w.cables.yellow, { a: 'panel.06', b: 'sw.6' });
      r.pool.to = '192.168.10.102';
      [...t4.pcs, 'boss'].forEach(p => { w.goals[p] = [goal.web()]; });
      return w;
    },
    steps: [
      step('rogue', 3, 'dev', { dev: 'sw', done: w => !foreign(w), solve(w) { const c = Net.cableAt(w, 'panel.06').cable; c[c.a === 'panel.06' ? 'b' : 'a'] = null; } }),
      step('renew', 3, 'pc', { app: 'cmd', pc: 'pc1', done: w => ['pc1', 'pc3'].every(p => !nic(w, p).lease && !nic(w, p).released), solve(w) { ['pc1', 'pc3'].forEach(p => { delete nic(w, p).lease; nic(w, p).released = false; }); } }),
      step('mask', 3, 'pc', { app: 'net', pc: 'pc2', done: w => goodAddress(w, 'pc2'), solve(w) { nic(w, 'pc2').mask = MASK; if (!t4.steps[2].done(w)) automatic(w, 'pc2'); } }),
      step('pool', 3, 'dev', { dev: 'router', done(w) { const r = nic(w, 'router'), p = r.pool; return p.on && Net.same(p.from, r.ip, r.mask) && Net.same(p.to, r.ip, r.mask) && Net.num(p.to) - Net.num(p.from) >= 10; }, solve(w) { Object.assign(nic(w, 'router').pool, { on: true, from: '192.168.10.100', to: '192.168.10.199' }); } }),
      step('dns', 7, 'pc', { app: 'net', pc: 'pc3', done: w => Kit.goodDns(w, 'pc3'), solve(w) { const f = nic(w, 'pc3'); if (f.mode === 'dhcp') f.dnsMode = 'dhcp'; else f.dns = ROUTER; } })
    ]
  };

  /* ===== Ticket 5: Wi-Fi for visitors ===== */
  const apPort = w => behind(w, 'panel.05'), nets = w => w.aps.ap.nets;
  const carry = (w, port, v) => { const p = w.ports[port]; p.vlan = 10; if (!(p.tagged || []).includes(v)) p.tagged = [...(p.tagged || []), v]; };
  const t5 = {
    id: 't5', grade: 'medium', room: { title: 'room5', items: ['pc1', 'lap', 'guest', 'printer'], sockets: ['03', '04', '05'], ap: true }, pcs: ['pc1', 'lap', 'guest'], socket: 'wall.05',
    stations: { pc1: [...LINE, 'router', 'net'], lap: ['pc', 'ap', 'panel', 'sw', 'router', 'net'], guest: ['pc', 'ap', 'panel', 'sw', 'router', 'net'] },
    admin: { ap: ['wifi'], sw: ['matrix'], router: ['nets', 'rules'] },
    world() {
      const w = office(); addNet(w, 'guest'); w.hosts.router.ifs[1].pool.on = false;
      place(w, 'pc1', 3, 3, auto('31'));
      cable(w, 'd-printer', 'wall.04', 'printer.eth', 5, { locked: true, who: 'fine' }); cable(w, 'p-printer', 'panel.04', 'sw.5', 1, { locked: true, who: 'fine' });
      accessPoint(w, 5, [{ ssid: 'Office', key: 'blue-Canal-42', vlan: 10, on: true }, { ssid: 'Visitors', key: 'coffee-break', vlan: 10, on: true }]);
      Object.assign(w.cables.blue, { a: 'panel.05', b: 'sw.6' });
      wireless(w, 'lap', '34', 'Office', 'red-Canal-41'); wireless(w, 'guest', '35', 'Visitors', 'coffee-break');
      w.hosts.router.rules = [{ from: 'guest', to: 'inside', port: 'any', act: 'allow' }, { from: 'guest', to: 'net', port: 25, act: 'block' }];
      w.goals = { pc1: [goal.web(), goal.print()], lap: [goal.web(), goal.print()], guest: [goal.web('router.lan.30')] };
      return w;
    },
    never: w => [['guestprint', Net.tcp(w, 'guest', Kit.PRINTER, 9100).ok, 'guest']],
    steps: [
      step('poe', 1, 'room', { done: w => Net.link(w, 'ap.eth').up, solve(w) { const c = Net.cableAt(w, 'panel.05') ? Net.cableAt(w, 'panel.05').cable : w.cables.blue; c.a = c.b = null; c.a = 'panel.05'; c.b = free(w, ['sw.4', 'sw.3']); } }),
      step('key', 2, 'pc', { app: 'wifi', pc: 'lap', done: w => nets(w).some(n => n.on && n.vlan === 10 && n.ssid === nic(w, 'lap').ssid && n.key === nic(w, 'lap').key), solve(w) { nic(w, 'lap').ssid = 'Office'; nic(w, 'lap').key = nets(w)[0].key; } }),
      step('ssid', 2, 'dev', { dev: 'ap', done: w => nets(w)[1].on && nets(w)[1].vlan === 30, solve(w) { Object.assign(nets(w)[1], { on: true, vlan: 30 }); } }),
      step('trunk', 2, 'dev', { dev: 'sw', done: w => { const p = w.ports[apPort(w)]; return !!p && p.vlan === 10 && (p.tagged || []).includes(30) && w.ports['sw.up'].tagged.includes(30); }, solve(w) { carry(w, apPort(w) || 'sw.4', 30); carry(w, 'sw.up', 30); } }),
      step('dhcp', 3, 'dev', { dev: 'router', done: w => w.hosts.router.ifs[1].pool.on && Net.same(w.hosts.router.ifs[1].pool.from, '192.168.30.1', MASK), solve(w) { w.hosts.router.ifs[1].pool = { on: true, from: '192.168.30.100', to: '192.168.30.199' }; } }),
      step('wall', 4, 'dev', { dev: 'router', done: w => rule(w, 'guest', 'inside', 'any').act === 'block', solve(w) { rule(w, 'guest', 'inside', 'any').act = 'block'; } })
    ]
  };

  /* ===== Ticket 6: the second floor ===== */
  const upstairs = w => behind(w, 'panel.03');
  const t6 = {
    id: 't6', grade: 'medium', room: { title: 'room6', items: ['pc1', 'pc2', 'phone'], sockets: ['03', '04'], hub: 'f2', ports: 6 }, pcs: ['pc1', 'pc2', 'phone'], socket: 'wall.03', stations: ['pc', 'f2', 'wall', 'panel', 'sw', 'router', 'net'], repair: 'link',
    admin: { f2: ['matrix'], sw: ['matrix'], router: ['nets', 'rules'] },
    world() {
      const w = office(); addNet(w, 'phones'); phoneCompany(w); w.hosts.router.ifs[1].pool.gw = '192.168.40.254';
      for (let i = 1; i <= 6; i++) w.ports['f2.' + i] = { dev: 'f2', kind: 'switch', vlan: i === 2 ? 20 : 10, tagged: i === 6 ? [40] : [] };
      host(w, 'pc1', auto('31')); host(w, 'pc2', auto('32')); host(w, 'phone', auto('36'));
      ['pc1', 'pc2', 'phone'].forEach((h, i) => cable(w, 'd-' + h, 'f2.' + (i + 1), h + '.eth', 5, { locked: true, who: 'fine' }));
      cable(w, 'link', 'f2.6', 'wall.03', 5); w.cables.link.ends.b.wires.reverse();                  // plug crimped upside down
      Object.assign(w.cables.blue, { a: 'panel.04', b: 'sw.4' });
      w.hosts.router.rules = [{ from: 'phones', to: 'net', port: 5061, act: 'block' }, { from: 'phones', to: 'inside', port: 'any', act: 'block' }];
      w.goals = { pc1: [goal.web()], pc2: [goal.web()], phone: [goal.phone('router.lan.40')] };
      return w;
    },
    never: w => [['phonenet', Net.link(w, 'phone.eth').up && !near(w, 'phone.eth', 'router.lan.40'), 'phone']],
    steps: [
      step('cable', 1, 'bench', { done: w => Net.cableSpeed(w.cables.link) > 0 && plugged(w.cables.link, 'f2.', 'wall.'), solve(w) { const c = w.cables.link; c.ends.b = { wires: Net.T568B.slice() }; if (!plugged(c, 'f2.', 'wall.')) { c.a = c.b = null; c.a = free(w, ['f2.6', 'f2.5']); c.b = 'wall.03'; } } }),
      step('patch', 1, 'room', { done(w) { const s = [w.cables.link.a, w.cables.link.b].find(p => p && p.startsWith('wall.')) || 'wall.03'; return officePort(behind(w, s.replace('wall', 'panel'))); }, solve(w) { const c = w.cables.blue; c.a = c.b = null; c.a = 'panel.03'; c.b = free(w, ['sw.4', 'sw.5', 'sw.6']); } }),
      step('access', 2, 'dev', { dev: 'f2', done: w => w.ports['f2.2'].vlan === 10, solve: w => setPort(w, 'f2.2', 10) }),
      step('phoneport', 2, 'dev', { dev: 'f2', done: w => w.ports['f2.3'].vlan === 40, solve: w => setPort(w, 'f2.3', 40) }),
      step('trunk', 2, 'dev', { dev: 'sw', done: w => { const p = w.ports[upstairs(w)] || w.ports['sw.4']; return p.vlan === 10 && (p.tagged || []).includes(40) && w.ports['f2.6'].vlan === 10 && w.ports['f2.6'].tagged.includes(40); }, solve(w) { carry(w, upstairs(w) || 'sw.4', 40); carry(w, 'f2.6', 40); } }),
      step('gateway', 3, 'dev', { dev: 'router', done(w) { const r = w.hosts.router.ifs[1]; return (r.pool.gw || r.ip) === r.ip && r.pool.on && Net.same(r.pool.from, r.ip, r.mask); }, solve(w) { Object.assign(w.hosts.router.ifs[1], { ip: '192.168.40.1', mask: MASK, pool: { on: true, from: '192.168.40.100', to: '192.168.40.199', gw: '192.168.40.1' } }); } }),
      step('sip', 4, 'dev', { dev: 'router', done: w => rule(w, 'phones', 'net', 5061).act === 'allow', solve(w) { rule(w, 'phones', 'net', 5061).act = 'allow'; } })
    ]
  };

  Kit.levels.push(t3, t4, t5, t6);
})(typeof globalThis !== 'undefined' ? globalThis : this);
