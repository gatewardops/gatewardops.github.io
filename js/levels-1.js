/* Tickets 1 and 2 */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, Net = node ? require('./net.js') : root.Net, Kit = node ? require('./kit.js') : root.Kit;
  const { MASK, ROUTER, PRINTER, mac, ends, office, fixed, host, cable, inUse, goal, nic, plugged, other, officePort, goodAddress, goodDns, automatic, free } = Kit;

  /* ===== Ticket 1 ===== */
  const t1 = {
    id: 't1', grade: 'easy', scene: 'reception', pcs: ['pc'], socket: 'wall.07', stations: ['pc', 'wall', 'panel', 'sw', 'router', 'net'], repair: 'desk',
    world() {
      const w = office();
      inUse(w, 'printer', 5, 3);
      cable(w, 'desk', 'wall.07', 'pc.eth', 3); w.cables.desk.ends.b.bad = true;
      host(w, 'pc', { mac: mac('24'), mode: 'static', ip: '192.168.1.50', mask: MASK, gw: '192.168.1.1', dnsMode: 'static', dns: '192.168.1.1' });
      return w;
    },
    steps: [
      { id: 'cable', layer: 1, view: 'bench', done: w => Net.cableSpeed(w.cables.desk) > 0 && plugged(w.cables.desk, 'wall.', 'pc.'),
        solve(w) { const c = w.cables.desk; c.ends.b = { wires: Net.T568B.slice() }; if (!plugged(c, 'wall.', 'pc.')) { c.a = 'wall.07'; c.b = 'pc.eth'; } } },
      { id: 'patch', layer: 1, view: 'room', done: w => officePort(other(w, socketOf(w).replace('wall', 'panel'))),
        solve(w) { const p = socketOf(w).replace('wall', 'panel'), c = Net.cableAt(w, p) ? Net.cableAt(w, p).cable : w.cables.blue; c.a = c.b = null; c.a = p; c.b = free(w, ['sw.4', 'sw.5', 'sw.6']); } },
      { id: 'address', layer: 3, view: 'pc', app: 'net', pc: 'pc', done: w => goodAddress(w, 'pc'), solve: w => Object.assign(nic(w, 'pc'), { mode: 'dhcp', released: false }) },
      { id: 'dns', layer: 7, view: 'pc', app: 'net', pc: 'pc', done: w => goodDns(w, 'pc'), solve: w => { const f = nic(w, 'pc'); if (f.mode === 'dhcp') f.dnsMode = 'dhcp'; else f.dns = ROUTER; } }
    ]
  };
  const socketOf = w => [w.cables.desk.a, w.cables.desk.b].find(p => p && p.startsWith('wall.')) || 'wall.07';

  /* ===== Ticket 2 ===== */
  const t2 = {
    id: 't2', grade: 'easy', scene: 'team', routerPage: true, pcs: ['pc1', 'pc2', 'pc3'], socket: 'wall.03', stations: ['pc', 'ds', 'wall', 'panel', 'sw', 'router', 'net'], repair: 'pc1',
    world() {
      const w = office();
      for (let i = 1; i <= 6; i++) w.ports['ds.' + i] = { dev: 'ds', kind: 'switch', vlan: 1 };
      inUse(w, 'team', 3, 4);
      host(w, 'pc1', { ...fixed('31', ''), mode: 'dhcp', dnsMode: 'dhcp', prefers: '192.168.10.102', gw: '', dns: '' });
      host(w, 'pc2', fixed('32', '192.168.10.51', { gw: '192.168.10.11', prefers: '192.168.10.103' }));
      host(w, 'pc3', fixed('33', PRINTER, { prefers: '192.168.10.104' }));
      cable(w, 'pc1', 'ds.1', 'pc1.eth', 5);
      w.cables.pc1.ends = ends(Net.T568A, ['wg', 'g', 'wo', 'o', 'wb', 'b', 'wn', 'n']);     // the pairs side by side: the classic beginner's mistake
      cable(w, 'link', 'ds.5', 'ds.6', 5);
      ['pc2', 'pc3', 'printer'].forEach((h, i) => cable(w, 'd-' + h, 'ds.' + (i + 2), h + '.eth', 5, { locked: true, who: 'fine' }));
      w.hosts.router.rules = [443, 23, 445].map(port => ({ from: 'office', to: 'net', port, act: 'block' }));
      t2.pcs.forEach(p => { w.goals[p] = [goal.web(), goal.print()]; });
      return w;
    },
    never: w => [['open', w.hosts.router.rules.some(r => r.port !== 443 && r.act === 'allow')]],
    steps: [
      { id: 'loop', layer: 2, view: 'room', done: w => !Net.segment(w, 'printer.eth').storm, solve(w) { const c = w.cables.link; if (plugged(c, 'ds.', 'ds.') && c.a.startsWith('ds.') && c.b.startsWith('ds.')) c.b = null; else ['blue', 'yellow'].forEach(k => { if (/^sw/.test(w.cables[k].a) && /^sw/.test(w.cables[k].b)) w.cables[k].b = null; }); } },
      { id: 'uplink', layer: 1, view: 'room', done: w => Net.segment(w, 'printer.eth').nics.includes('router.lan'),
        solve(w) { const c = w.cables.link; c.a = c.b = null; c.a = free(w, ['ds.5', 'ds.6', 'ds.1']); c.b = 'wall.03'; } },
      { id: 'cable', layer: 1, view: 'bench', pc: 'pc1', done: w => Net.cableSpeed(w.cables.pc1) > 0 && plugged(w.cables.pc1, 'ds.', 'pc1.'),
        solve(w) { const c = w.cables.pc1; c.ends.b = { wires: Net.T568A.slice() }; if (!plugged(c, 'ds.', 'pc1.')) { c.a = c.b = null; c.a = free(w, ['ds.1', 'ds.5', 'ds.6']); c.b = 'pc1.eth'; } } },
      { id: 'gateway', layer: 3, view: 'pc', app: 'net', pc: 'pc2', done: w => goodAddress(w, 'pc2') && goodDns(w, 'pc2'), solve: w => { const f = nic(w, 'pc2'); f.gw = ROUTER; if (!t2.steps[3].done(w)) automatic(w, 'pc2'); } },
      { id: 'double', layer: 3, view: 'pc', app: 'net', pc: 'pc3', done: w => goodAddress(w, 'pc3') && goodDns(w, 'pc3'), solve: w => automatic(w, 'pc3') },
      { id: 'firewall', layer: 4, view: 'pc', app: 'web', url: ROUTER, done: w => w.hosts.router.rules[0].act === 'allow', solve(w) { w.hosts.router.rules[0].act = 'allow'; } }
    ]
  };

  Kit.levels.push(t1, t2);
})(typeof globalThis !== 'undefined' ? globalThis : this);
