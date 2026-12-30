/* The final project: a new office for 50 computers, built from nothing. Buy, cable, set up, test.
   The player decides about blocks of sockets, not about 50 single cables. apply() turns these decisions into real ports and cables.
   floor() is the building with everything that has nothing to do with the servers. project-ad.js puts a Windows domain into the same building. */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, Net = node ? require('./net.js') : root.Net, Kit = node ? require('./kit.js') : root.Kit;
  const { MASK, INTRANET, mac, auto, host, cable, wireless, goal, nic, near, rule, strong, ip } = Kit;
  const step = (id, layer, view, more) => ({ id, layer, view, ...more }), two = n => String(n).padStart(2, '0');

  const NETS = [['sales', 10, 35], ['support', 20, 15], ['accounts', 30, 11], ['servers', 40, 4], ['guest', 50, 41]];      // name, VLAN, devices with router
  const OWN = [['s1', 'sales', 13], ['s2', 'sales', 13], ['su', 'support', 14], ['ac', 'accounts', 10], ['srv', 'servers', 1], ['ap1', 'sales', 1], ['ap2', 'sales', 1]];
  const SWITCHES = ['sa', 'sb', 'sc'], BUDGET = 2500;
  const SHOP = [['sw24', 400], ['sw48', 250], ['router', 500], ['home', 80], ['ap', 150]];
  const vlanOf = z => NETS.find(n => n[0] === z)[1], routerIf = z => z === 'sales' ? 'router.lan' : 'router.lan.' + vlanOf(z), at = (w, z) => w.hosts.router.ifs.find(f => f.zone === z);
  const size = m => Net.maskOk(m) ? 2 ** (32 - Net.bits(m)) - 2 : 0;
  const range = f => [(Net.num(f.ip) & Net.num(f.mask)) >>> 0, ((Net.num(f.ip) & Net.num(f.mask)) >>> 0) + size(f.mask) + 1];
  const reachable = (w, z, dev) => Net.segment(w, routerIf(z)).nodes.has(dev + '/' + vlanOf(z));

  /* o: { blocks: groups of sockets, range: [address, mask] that the player may use, shop: price list, rules and names of the router, goals: what a PC behind this interface needs, servers: puts the servers into the world } */
  function floor(o) {
    const BLOCKS = o.blocks, RANGE = o.range;
    const PCS = {}, SOCKETS = {}; let n = 0;
    BLOCKS.forEach(([b, z, count]) => { SOCKETS[b] = []; for (let i = 0; i < count; i++) { SOCKETS[b].push(two(++n)); if (n <= 50) PCS['p' + two(n)] = z; } });

    /* Bring ports and cables in line with what was bought, patched and set */
    function apply(w) {
      const used = {}, room = w.have.sw;
      for (const c in w.cables) if (c.startsWith('x-')) delete w.cables[c];
      SWITCHES.forEach((s, i) => { used[s] = 0; for (const p in w.ports) if (w.ports[p].dev === s) w.ports[p].off = i >= room; });
      w.ports['router.lan'].off = !w.have.router; ['ap1', 'ap2'].forEach(a => { w.ports[a + '.eth'].off = !w.have.ap; });
      w.left = {};
      BLOCKS.forEach(([b]) => SOCKETS[b].forEach(no => {
        const s = w.patch[b];
        if (!s) return;
        if (used[s] >= 24) { w.left[b] = (w.left[b] || 0) + 1; return; }
        const port = s + '.' + ++used[s]; Object.assign(w.ports[port], { vlan: w.groups[b].vlan, tagged: w.groups[b].tagged.slice() });
        cable(w, 'x-' + no, 'panel.' + no, port, 1, { locked: true, who: 'patched', block: b });
      }));
      w.used = used;
      w.aps.ap2.nets = w.aps.ap1.nets.map(x => ({ ...x }));                              // both access points share their settings
      [['lap', 0], ['guest', 1]].forEach(([h, i]) => Object.assign(nic(w, h), { ssid: w.aps.ap1.nets[i].ssid, key: w.aps.ap1.nets[i].key }));
    }

    function buy(w) { const o = w.order; Object.assign(w.have, { sw: Math.min(3, o.sw24), router: o.router, ap: o.ap }); apply(w); }

    /* What is wrong with the address plan: { zone: 'empty' | 'outside' | 'small' | 'overlap' } */
    function netFaults(w) {
      const out = {}, fs = w.hosts.router.ifs;
      fs.forEach(f => {
        const need = NETS.find(x => x[0] === f.zone)[2];
        if (Net.check(f.ip, f.mask) !== 'ok') out[f.zone] = 'empty';
        else if (!Net.same(f.ip, ...RANGE) || Net.bits(f.mask) < 24) out[f.zone] = 'outside';
        else if (size(f.mask) < need) out[f.zone] = 'small';
        else if (fs.some(g => g !== f && Net.check(g.ip, g.mask) === 'ok' && range(g)[0] <= range(f)[1] && range(f)[0] <= range(g)[1])) out[f.zone] = 'overlap';
      });
      return out;
    }
    function poolOk(w, z) {
      const f = at(w, z), p = f.pool, need = NETS.find(x => x[0] === z)[2] - 1, a = Net.num(p.from), b = Net.num(p.to);
      if (!p.on || Net.check(f.ip, f.mask) !== 'ok' || a < 0 || b < a || !Net.same(p.from, f.ip, f.mask) || !Net.same(p.to, f.ip, f.mask)) return false;
      const own = Net.num(f.ip); return b - a + 1 - (own >= a && own <= b ? 1 : 0) >= need;
    }
    const some = z => Object.keys(PCS).find(p => PCS[p] === z);

    function world() {
      const w = { ports: {}, links: [], cables: {}, hosts: {}, sets: {}, vlans: NETS.map(([z, v]) => [v, z]), have: { sw: 0, router: 0, ap: 0 }, order: Object.fromEntries(o.shop.map(([k]) => [k, 0])), patch: {}, groups: {}, goals: {} };
      for (let i = 1; i <= n; i++) { w.ports['wall.' + two(i)] = { dev: 'wall', kind: 'jack' }; w.ports['panel.' + two(i)] = { dev: 'panel', kind: 'jack' }; w.links.push(['wall.' + two(i), 'panel.' + two(i), 12 + i]); }
      SWITCHES.forEach(s => { for (let i = 1; i <= 24; i++) w.ports[s + '.' + i] = { dev: s, kind: 'switch', vlan: 10, tagged: [], poe: true }; ['u1', 'u2'].forEach(u => { w.ports[s + '.' + u] = { dev: s, kind: 'switch', vlan: 10, tagged: [] }; }); });
      BLOCKS.forEach(([b]) => { w.patch[b] = ''; w.groups[b] = { vlan: 10, tagged: [] }; });
      w.ports['router.lan'] = { dev: 'router', kind: 'nic', host: 'router' };
      w.hosts.router = { router: true, wan: true, dns: true, tcp: [443], names: { ...o.names }, ifs: NETS.map(([z, v]) => ({ port: 'router.lan', ...(v === 10 ? {} : { tag: v }), zone: z, mac: mac('01'), mode: 'static', ip: '', mask: '', gw: '', dnsMode: 'static', dns: '', pool: { on: false, from: '', to: '' } })),
        rules: o.rules.map(([from, to, port, act]) => ({ from, to, port, act })) };
      Object.keys(PCS).forEach((p, i) => { host(w, p, auto('', { mac: '00-00-5E-00-54-' + (i + 1).toString(16).toUpperCase().padStart(2, '0') }), { tcp: [445] }); cable(w, 'd-' + p, 'wall.' + two(i + 1), p + '.eth', 4, { locked: true, who: 'fine' }); w.goals[p] = o.goals(routerIf(PCS[p])); });
      o.servers(w, SOCKETS.srv);
      w.aps = {}; ['ap1', 'ap2'].forEach(a => { w.ports[a + '.eth'] = { dev: a, kind: 'switch', vlan: 10, tagged: [20, 30, 40, 50], needs: 'poe' }; cable(w, 'd-' + a, 'wall.' + SOCKETS[a][0], a + '.eth', 4, { locked: true, who: 'fine' }); w.aps[a] = { port: a + '.eth', nets: [{ ssid: 'Office', key: '', vlan: 10, on: true }, { ssid: 'Visitors', key: '', vlan: 10, on: false }] }; });
      wireless(w, 'lap', '34', '', ''); wireless(w, 'guest', '35', '', ''); nic(w, 'guest').near = 'ap2.eth';
      w.goals.lap = o.goals(); w.goals.guest = [goal.web('router.lan.50')];
      ['blue', 'yellow', 'green'].forEach(c => cable(w, c, null, null, 1));
      w.internet = { '8.8.8.8': { tcp: [53, 443], dns: true }, '1.1.1.1': { tcp: [53, 443], dns: true }, '203.0.113.10': { tcp: [80, 443] } }; w.zone = { 'example.com': '203.0.113.10', 'www.example.com': '203.0.113.10' }; w.hops = ['198.51.100.1', '198.51.100.9'];
      w.goal = goal.web();
      apply(w); return w;
    }

    /* What is the same in every building: cables, sockets, VLANs and Wi-Fi */
    const steps = {
      uplink: step('uplink', 1, 'room', { done: w => { const s = Net.segment(w, 'router.lan'); return !s.storm && ['sa', 'sb', 'sc'].every(x => s.nodes.has(x + '/10')); }, solve(w) { [['blue', 'router.lan', 'sa.u1'], ['yellow', 'sa.u2', 'sb.u1'], ['green', 'sb.u2', 'sc.u1']].forEach(([c, a, b]) => Object.assign(w.cables[c], { a, b })); SWITCHES.forEach(s => ['u1', 'u2'].forEach(u => { w.ports[s + '.' + u].vlan = 10; })); } }),
      patch: step('patch', 1, 'dev', { dev: 'panel', done: w => BLOCKS.every(([b]) => w.patch[b] && SWITCHES.indexOf(w.patch[b]) < (w.have.sw || 3) && !(w.left || {})[b]), solve(w) { Object.assign(w.patch, { s1: 'sa', ac: 'sa', s2: 'sb', srv: 'sb', ap1: 'sb', ap2: 'sb', su: 'sc' }); apply(w); } }),
      ports: step('ports', 2, 'dev', { dev: 'sa', done: w => BLOCKS.every(([b, z]) => w.groups[b].vlan === vlanOf(z)), solve(w) { BLOCKS.forEach(([b, z]) => { w.groups[b].vlan = vlanOf(z); }); apply(w); } }),
      trunk: step('trunk', 2, 'dev', { dev: 'sa', done: w => ['support', 'accounts', 'servers', 'guest'].every(z => SWITCHES.every(s => !BLOCKS.some(b => b[1] === z && w.patch[b[0]] === s) || reachable(w, z, s))) && ['ap1', 'ap2'].every(a => w.groups[a].tagged.includes(50)) && ['sa', 'sb', 'sc'].some(s => reachable(w, 'support', s)) && ['ap1', 'ap2'].every(a => !w.patch[a] || reachable(w, 'guest', w.patch[a])),
        solve(w) { SWITCHES.forEach(s => ['u1', 'u2'].forEach(u => Object.assign(w.ports[s + '.' + u], { vlan: 10, tagged: [20, 30, 40, 50] }))); ['ap1', 'ap2'].forEach(a => { w.groups[a].tagged = [50]; }); apply(w); } }),
      wifi: step('wifi', 2, 'dev', { dev: 'ap1', done: w => { const [o, v] = w.aps.ap1.nets; return o.on && o.vlan === 10 && strong(o.key) && v.on && v.vlan === 50 && v.key.length >= 8 && v.key !== o.key; }, solve(w) { Object.assign(w.aps.ap1.nets[0], { on: true, vlan: 10, key: 'Six-Quiet-Rivers-74' }); Object.assign(w.aps.ap1.nets[1], { on: true, vlan: 50, key: 'coffee-break' }); apply(w); } })
    };
    return { BLOCKS, PCS, SOCKETS, count: n, apply, buy, netFaults, poolOk, some, world, steps };
  }

  const F = floor({
    blocks: OWN, range: ['192.168.100.0', MASK], shop: SHOP, names: { [INTRANET]: '' }, rules: [['guest', 'inside', 'any', 'allow'], ['sales', 'accounts', 'any', 'allow'], ['support', 'accounts', 'any', 'allow'], ['any', 'servers', 443, 'block']], goals: r => [goal.web(r), goal.intranet(r)],
    servers(w, [socket]) { host(w, 'srv', { mac: mac('40'), mode: 'static', ip: '', mask: '', gw: '', dnsMode: 'static', dns: '' }, { tcp: [22], services: [{ id: 'web', port: 443, on: true }], cert: 'ok' }); cable(w, 'd-srv', 'wall.' + socket, 'srv.eth', 3, { locked: true, who: 'fine' }); }
  });
  const { BLOCKS, PCS, SOCKETS, apply, buy, netFaults, poolOk, some } = F;
  /* 'ok', or the reason why the order would not work */
  function judge(o) {
    const cost = SHOP.reduce((s, [k, p]) => s + p * (o[k] || 0), 0);
    if (cost > BUDGET) return 'money';
    if (o.sw48) return 'dumb';
    if (o.sw24 * 24 < F.count) return 'ports';
    if (o.home) return 'home';
    if (!o.router) return 'router';
    return o.ap < 2 ? 'ap' : 'ok';
  }

  const PLAN = { sales: ['192.168.100.1', '255.255.255.192', '192.168.100.2', '192.168.100.62'], guest: ['192.168.100.65', '255.255.255.192', '192.168.100.66', '192.168.100.126'], support: ['192.168.100.129', '255.255.255.224', '192.168.100.130', '192.168.100.158'], accounts: ['192.168.100.161', '255.255.255.240', '192.168.100.162', '192.168.100.174'], servers: ['192.168.100.177', '255.255.255.248'] };

  const project = {
    id: 'p50', grade: 'project', scene: 'floor', pcs: [...Object.keys(PCS), 'lap', 'guest'], zones: { ...PCS, lap: 'wifi', guest: 'wifi' }, socket: 'wall.01', apply, judge, buy, netFaults, SHOP, BUDGET, BLOCKS, NETS, SOCKETS, SWITCHES,
    stations: ['pc', 'wall', 'panel', 'sw', 'router', 'srv', 'net'], wifi: ['pc', 'ap', 'panel', 'sw', 'router', 'srv', 'net'], alias: { sa: 'sw', sb: 'sw', sc: 'sw', ap1: 'ap', ap2: 'ap' },
    admin: { shop: ['shop'], panel: ['patch'], sa: ['matrix'], sb: ['matrix'], sc: ['matrix'], router: ['nets', 'names', 'rules'], ap1: ['wifi'], srv: ['ip'] },
    world: F.world,
    never: w => {
      const a = some('accounts'), spy = z => !!ip(w, a) && Net.tcp(w, some(z), ip(w, a), 445).ok;
      return [['guestin', !!ip(w, 'srv') && Net.tcp(w, 'guest', ip(w, 'srv'), 443).ok, 'guest'], ['salesin', spy('sales'), some('sales')], ['supportin', spy('support'), some('support')], ['weakkey', !strong(w.aps.ap1.nets[0].key)],
        ['oneset', ['support', 'accounts'].some(z => near(w, some(z) + '.eth', 'router.lan')), some('support')]];
    },
    steps: [
      step('buy', 1, 'dev', { dev: 'shop', done: w => !!w.have.sw, solve(w) { Object.assign(w.order, { sw24: 3, sw48: 0, router: 1, home: 0, ap: 2 }); buy(w); } }),
      F.steps.uplink,
      F.steps.patch,
      F.steps.ports,
      F.steps.trunk,
      step('nets', 3, 'dev', { dev: 'router', done: w => !Object.keys(netFaults(w)).length, solve(w) { for (const z in PLAN) Object.assign(at(w, z), { ip: PLAN[z][0], mask: PLAN[z][1] }); } }),
      step('dhcp', 3, 'dev', { dev: 'router', done: w => ['sales', 'support', 'accounts', 'guest'].every(z => poolOk(w, z)), solve(w) {
        for (const z in PLAN) { const f = at(w, z); if (!PLAN[z][2] || poolOk(w, z)) continue; const [lo, hi] = Net.check(f.ip, f.mask) === 'ok' ? range(f) : [Net.num(PLAN[z][2]) - 2, Net.num(PLAN[z][3]) + 1]; Object.assign(f.pool, { on: true, from: Net.text(Net.num(f.ip) === lo + 1 ? lo + 2 : lo + 1), to: Net.text(hi - 1) }); } } }),
      step('server', 3, 'dev', { dev: 'srv', done(w) { const s = nic(w, 'srv'), f = at(w, 'servers'); return Net.check(s.ip, s.mask) === 'ok' && s.mask === f.mask && Net.same(s.ip, f.ip, f.mask) && s.ip !== f.ip && s.gw === f.ip && w.hosts.router.names[INTRANET] === s.ip; },
        solve(w) { const f = at(w, 'servers'), r = Net.check(f.ip, f.mask) === 'ok' ? f : { ip: PLAN.servers[0], mask: PLAN.servers[1] }, a = Net.text(range(r)[0] + 1) === r.ip ? Net.text(range(r)[0] + 2) : Net.text(range(r)[0] + 1); Object.assign(nic(w, 'srv'), { ip: a, mask: r.mask, gw: r.ip, dns: r.ip }); w.hosts.router.names[INTRANET] = a; } }),
      F.steps.wifi,
      step('firewall', 4, 'dev', { dev: 'router', done: w => ['guest', 'sales', 'support'].every(z => rule(w, z, z === 'guest' ? 'inside' : 'accounts', 'any').act === 'block') && rule(w, 'any', 'servers', 443).act === 'allow' && w.hosts.router.rules.indexOf(rule(w, 'guest', 'inside', 'any')) < w.hosts.router.rules.indexOf(rule(w, 'any', 'servers', 443)),
        solve(w) { const r = w.hosts.router.rules, g = rule(w, 'guest', 'inside', 'any'); [g, rule(w, 'sales', 'accounts', 'any'), rule(w, 'support', 'accounts', 'any')].forEach(x => { x.act = 'block'; }); rule(w, 'any', 'servers', 443).act = 'allow'; r.splice(r.indexOf(g), 1); r.unshift(g); } })
    ]
  };

  Kit.levels.push(project);
  const Floor = { floor, step, two, NETS, SWITCHES, vlanOf, routerIf, at, size, range, reachable, plan: PLAN };
  if (node) module.exports = Floor; else root.Floor = Floor;
})(typeof globalThis !== 'undefined' ? globalThis : this);
