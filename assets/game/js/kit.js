/* Building blocks for all tickets: the office with its network cabinet, more networks, devices, and the questions that the steps ask.
   Each ticket has its own world, the steps to the solution, and what must work at the end (goals) or must not work (never).
   A step knows when it is done and how to do it, so the help section works in any order.
   Addresses for the internet come from the ranges that are reserved for examples (RFC 5737), MACs from RFC 7042. */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, Net = node ? require('./net.js') : root.Net;
  const MASK = '255.255.255.0', ROUTER = '192.168.10.1', PRINTER = '192.168.10.20', INTRANET = 'intranet.internal';
  const mac = n => '00-00-5E-00-53-' + n, ends = (a, b) => ({ a: { wires: (a || Net.T568B).slice() }, b: { wires: (b || Net.T568B).slice() } });

  /* The network cabinet is the same in every ticket: router, switch, patch panel, two spare patch cables */
  function office() {
    const w = { ports: {}, links: [], cables: {}, hosts: {} };
    for (let i = 1; i <= 8; i++) {
      w.ports['wall.0' + i] = { dev: 'wall', kind: 'jack' };
      w.ports['panel.0' + i] = { dev: 'panel', kind: 'jack' };
      w.links.push(['wall.0' + i, 'panel.0' + i, 20 + i]);
      w.ports['sw.' + i] = { dev: 'sw', kind: 'switch', vlan: i < 7 ? 10 : 20 };
    }
    w.ports['sw.up'] = { dev: 'sw', kind: 'switch', vlan: 10 };
    host(w, 'router', { mac: mac('01'), mode: 'static', ip: ROUTER, mask: MASK, gw: '', dnsMode: 'static', dns: '', zone: 'office', pool: { on: true, from: '192.168.10.100', to: '192.168.10.199' } },
      { router: true, wan: true, dns: true, tcp: [443], rules: [], names: {} }, 'router.lan');
    host(w, 'accounts', fixed('21', '192.168.10.100'));
    host(w, 'boss', fixed('22', '192.168.10.101'));
    host(w, 'recorder', { ...fixed('30', '192.168.20.5'), gw: '', dns: '' });
    host(w, 'printer', fixed('23', PRINTER), { tcp: [443, 9100] });
    cable(w, 'blue', null, null, 1); cable(w, 'yellow', null, null, 1);
    cable(w, 'uplink', 'sw.up', 'router.lan', 1, { locked: true, who: 'uplink' });
    inUse(w, 'accounts', 1, 1); inUse(w, 'boss', 2, 2); inUse(w, 'recorder', 8, 7);
    const site = () => ({ tcp: [80, 443] }), dns = () => ({ tcp: [53, 443], dns: true });
    w.internet = { '8.8.8.8': dns(), '1.1.1.1': dns(), '9.9.9.9': dns() }; w.zone = {}; w.hops = ['198.51.100.1', '198.51.100.9'];
    ['example.com', 'google.com', 'wikipedia.org', 'microsoft.com', 'gatewardops.com'].forEach((n, i) => {
      const ip = '203.0.113.' + (i + 1) * 10; w.internet[ip] = site(); w.zone[n] = w.zone['www.' + n] = ip;
    });
    w.goal = { id: 'web', router: 'router.lan', name: 'www.example.com', port: 443, printer: PRINTER }; w.goals = {}; w.vlans = [[10, 'office'], [20, 'cams']]; w.sets = {};
    return w;
  }
  const fixed = (n, ip, more) => ({ mac: mac(n), mode: 'static', ip, mask: MASK, gw: ROUTER, dnsMode: 'static', dns: ROUTER, ...more });
  function host(w, id, f, more, port) { port = port || id + '.eth'; w.ports[port] = { dev: id, kind: 'nic', host: id }; w.hosts[id] = { ifs: [{ port, ...f }], ...more }; }
  function cable(w, id, a, b, len, more) { w.cables[id] = { a, b, len, ends: ends(), ...more }; }
  function inUse(w, who, socket, port) {
    if (w.hosts[who]) cable(w, 'd-' + who, 'wall.0' + socket, who + '.eth', 3, { locked: true, who });
    cable(w, 'p-' + who, 'panel.0' + socket, 'sw.' + port, 1, { locked: true, who });
  }


  /* One more network on the router: its own VLAN, address range and DHCP. 192.168.<vlan>.0/24 */
  const VLAN = { office: 10, cams: 20, guest: 30, phones: 40, servers: 50, payroll: 60 };
  function addNet(w, zone, more) {
    const v = VLAN[zone], net = '192.168.' + v + '.';
    w.hosts.router.ifs.push({ port: 'router.lan', tag: v, zone, mac: mac('01'), mode: 'static', ip: net + '1', mask: MASK, gw: '', dnsMode: 'static', dns: '', pool: { on: true, from: net + '100', to: net + '199' }, ...more });
    (w.ports['sw.up'].tagged = w.ports['sw.up'].tagged || []).push(v);
    if (!w.vlans.some(x => x[0] === v)) { w.vlans.push([v, zone]); w.vlans.sort((a, b) => a[0] - b[0]); }
  }
  const setPort = (w, port, vlan, tagged) => Object.assign(w.ports[port], { vlan, tagged: tagged || [] });
  /* A device that gets everything by itself */
  const auto = (n, more) => ({ mac: mac(n), mode: 'dhcp', ip: '', mask: '', gw: '', dnsMode: 'dhcp', dns: '', ...more });
  /* A device in the room: wall socket and switch port, both connected */
  function place(w, id, socket, port, f, more) { host(w, id, f, more); cable(w, 'd-' + id, 'wall.0' + socket, id + '.eth', 5, { locked: true, who: 'fine' }); if (port) cable(w, 'p-' + id, 'panel.0' + socket, 'sw.' + port, 1, { locked: true, who: 'fine' }); }
  function server(w, f, more) { host(w, 'srv', { ...fixed('40', '192.168.10.5'), ...f }, { tcp: [22], services: [{ id: 'web', port: 443, on: true }, { id: 'files', port: 445, on: true }], cert: 'ok', ...more }); }
  function accessPoint(w, socket, nets) { w.ports['ap.eth'] = { dev: 'ap', kind: 'switch', vlan: 10, tagged: [20, 30, 40, 50], needs: 'poe' }; cable(w, 'd-ap', 'wall.0' + socket, 'ap.eth', 6, { locked: true, who: 'fine' }); w.aps = { ap: { port: 'ap.eth', nets } }; [1, 2, 3, 4].forEach(i => { w.ports['sw.' + i].poe = true; }); }
  function wireless(w, id, n, ssid, key) { const port = id + '.wifi'; w.ports[port] = { dev: id, kind: 'radio', host: id }; w.hosts[id] = { ifs: [{ port, ...auto(n), ssid, key }] }; }

  /* What a device needs. router = the interface that must be its gateway */
  const goal = {
    web: router => ({ id: 'web', router: router || 'router.lan', name: 'www.example.com', port: 443 }), print: router => ({ id: 'print', router: router || 'router.lan', host: 'printer', port: 9100 }),
    dc: router => ({ id: 'dc', router: router || 'router.lan', host: 'dc1', name: 'dc1.corp.internal', port: 389 }),      // the way to the domain controller
    intranet: router => ({ id: 'intranet', router: router || 'router.lan', host: 'srv', name: INTRANET, port: 443 }), phone: router => ({ id: 'phone', router, name: 'sip.example.com', port: 5061 }), cam: router => ({ id: 'cam', router: router || 'router.lan', host: 'recorder', port: 443 })
  };
  const phoneCompany = w => { w.internet['203.0.113.90'] = { tcp: [5061] }; w.zone['sip.example.com'] = '203.0.113.90'; };

  /* ===== Questions that the steps ask ===== */
  const nic = (w, id) => w.hosts[id].ifs[0];
  const plugged = (c, x, y) => !!c.a && !!c.b && [c.a, c.b].some(p => p.startsWith(x)) && [c.a, c.b].some(p => p.startsWith(y));
  const other = (w, port) => { const c = Net.cableAt(w, port); return c ? c.cable[c.side === 'a' ? 'b' : 'a'] || '' : ''; };
  const officePort = p => /^sw\.[1-6]$/.test(p);
  function goodAddress(w, id) {
    const f = nic(w, id), hosts = Object.keys(w.hosts);
    if (f.mode === 'dhcp') return !f.released;
    return Net.check(f.ip, f.mask) === 'ok' && Net.same(f.ip, ROUTER, f.mask) && Net.same(f.ip, ROUTER, MASK) && f.gw === ROUTER &&
      !hosts.some(h => h !== id && nic(w, h).mode === 'static' && nic(w, h).ip === f.ip && hosts.indexOf(h) < hosts.indexOf(id));
  }
  const goodDns = (w, id) => { const f = nic(w, id); return (f.mode === 'dhcp' && f.dnsMode === 'dhcp') || f.dns === ROUTER || !!(w.internet[f.dns] || {}).dns; };
  const automatic = (w, id) => Object.assign(nic(w, id), { mode: 'dhcp', dnsMode: 'dhcp', released: false });
  const free = (w, list) => list.find(p => !Net.cableAt(w, p));
  const ip = (w, id) => Net.conf(w, id).ip;
  const near = (w, a, b) => Net.segment(w, a).nics.includes(b);                       // are two interfaces in the same network?
  const behind = (w, panel) => other(w, panel);                                       // switch port that a patch panel port leads to
  const rule = (w, from, to, port, id) => w.hosts[id || 'router'].rules.find(r => r.from === from && r.to === to && r.port === port);
  const strong = p => typeof p === 'string' && p.length >= 12 && !/^(.)\1+$/.test(p);

  /* Everything that must work and must not work, as a list: { pc, id, ok, r }. level.extra adds what the network alone doesn't know, see project-ad.js */
  function works(level, w) {
    return Net.together(w, () => [...level.pcs, ...(level.also || [])].map(pc => { const tests = Net.goals(w, pc).map(g => { const r = Net.reach(w, pc, g); return { id: g.id, ok: !!r.ok, r }; }); if (level.extra) tests.push(...level.extra(w, pc)); return { pc, tests, ok: tests.every(t => t.ok) }; }));
  }
  const gaps = (level, w) => level.never ? Net.together(w, () => level.never(w)).filter(x => x[1]).map(x => ({ id: x[0], pc: x[2] })) : [];
  const happy = (level, w) => works(level, w).every(x => x.ok) && !gaps(level, w).length;

  /* Does another step come first? Returns { s, why }, or null if this one is right now a good choice.
     late = a call with a shorter deadline still waits, spread = the infected PC is still connected, needs = this step isn't possible yet, twice = the other step would undo this one */
  let known = {};
  function before(L, w, s, closed = []) {      // the help section asks again and again while nothing changes, so the last answer is kept
    if (!s) return null; const now = [s.id, closed.join(), JSON.stringify(w)].join('|'); if (known.L !== L || known.now !== now) known = { L, now, r: search(L, w, s, closed, 0) }; return known.r;
  }
  function search(L, w, s, closed, deep) {
    if (!s || s.done(w)) return null; const copy = x => JSON.parse(JSON.stringify(x)), open = L.steps.filter(x => x !== s && (!x.here || x.here(w)) && !x.done(w));
    const run = (x, w) => { if (x.kind && x.kind.wait && x.kind.wait(w)) return false; try { x.solve(w); return !!x.done(w); } catch (e) { return false; } }, hit = (x, why) => { const y = deep < 9 && search(L, w, x, closed, deep + 1); return { s: y ? y.s : x, why }; };
    if (L.special === 'calls' && !closed.includes(s.id)) {
      const n = closed.length, wait = L.steps.filter(x => x !== s && !closed.includes(x.id) && n < x.p.due).sort((a, b) => a.p.due - b.p.due), x = wait[0];
      if (x && (n >= s.p.due || x.p.due < s.p.due) && wait.some((y, i) => n + i + 2 > y.p.due)) return hit(x, 'late');
    }
    if (L.special === 'spread' && s !== L.steps[0] && !L.steps[0].done(w)) return hit(L.steps[0], 'spread');
    const after = copy(w); if (run(s, after)) { if (!L.apart) for (const x of open) { const t = copy(after); if (run(x, t) && !s.done(t)) return hit(x, 'twice'); } return null; }
    let t = copy(w); for (let n = 0; n < 3; n++) for (const x of open) { if (x.done(t)) continue; const u = copy(t); if (!run(x, u)) continue; t = u; if (run(s, copy(t))) return hit(x, 'needs'); }
    return null;
  }

  const Kit = { levels: [], MASK, ROUTER, PRINTER, INTRANET, VLAN, mac, ends, office, fixed, auto, host, cable, inUse, addNet, setPort, place, server, accessPoint, wireless, goal, phoneCompany, nic, plugged, other, officePort, goodAddress, goodDns, automatic, free, ip, near, behind, rule, strong, works, gaps, happy, before };
  if (node) module.exports = Kit; else root.Kit = Kit;
})(typeof globalThis !== 'undefined' ? globalThis : this);
