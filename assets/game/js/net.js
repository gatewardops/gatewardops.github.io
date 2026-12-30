/* The network itself: cables, link, Wi-Fi, switches, VLANs, IP, routers, VPN, DNS, web. Nothing here knows about the screen or about a certain ticket.
   Every answer is worked out from the current state, so each correct repair works, not only the planned one.

   world = {
     ports:  { id: { dev, kind: 'nic' | 'switch' | 'jack' | 'radio', host, vlan, tagged: [vlan], off, poe, needs: 'poe' } }
             jack = wall socket or patch panel. vlan = untagged network of a switch port, tagged = networks it carries with a tag
     links:  [ [jack, jack, metres] ]                                             fixed cables in the wall
     cables: { id: { a: port|null, b: port|null, len, ends: { a: {wires, bad}, b: {…} }, locked } }
     aps:    { id: { port, nets: [ {ssid, key, vlan, on} ] } }                    access points
     hosts:  { id: { ifs: [ {port, tag, zone, mac, mode: 'static'|'dhcp', ip, mask, gw, dnsMode, dns, ssid, key, lease, pool: {on, from, to, gw, dns, relay, server}} ],      relay = the router passes the requests on to this DHCP server
                     router, wan: true | {ip, mask, gw}, rules: [ {from, to, port, act} ] (port: number | 'any' | 'ad' = everything a PC needs from a domain controller or a file server), vpn: {peer, key, net, mask}, forwards: [ {port, to, inner, on} ],
                     dns, fwd: false = this DNS server knows no other one to ask, names: {name: ip}, tcp: [ports], services: [ {id, port, on} ], cert: 'ok'|'old', clock: 'ok'|'old' } }
     six:    true = IPv6 is used, too. Then ifs have v6: {on, net} on a router and no6 on a PC, hosts.router.wall6 is the firewall for IPv6,
             isp6: { router: prefix }, zone6: { name: address }
     isp:    { router: {ip, mask, gw} }                                           what the internet provider has given to each router
     internet: { ip: { tcp: [ports], dns: true } },  zone: { name: ip },  hops: [ip]
     goal: { router: interface, name, port },  goals: { host: [ {id, router, name, port, host} ] }      what must work
   }
   An interface is named like its port. A router that sits in several VLANs has one more for each tag: 'router.lan', 'router.lan.30'.
   When two devices use the same address, the one further up in `hosts` was there first and keeps it. */
(function (root) {
  'use strict';

  /* Results are kept as long as the world stays the same. Each call from outside compares it with the last one.
     A question about another world in between (the solved one, to compare) gets results of its own */
  let depth = 0, last = null, stamp = '', memo = new Map();
  const open = fn => (w, ...args) => {
    if (depth && w !== last) { const now = [depth, last, stamp, memo]; depth = 0; try { return open(fn)(w, ...args); } finally { [depth, last, stamp, memo] = now; } }
    if (!depth) { const s = JSON.stringify(w); if (w !== last || s !== stamp) { memo = new Map(); last = w; stamp = s; } }
    depth++; try { return fn(w, ...args); } finally { depth--; }
  };
  const once = (key, fn) => { if (!memo.has(key)) memo.set(key, fn()); return memo.get(key); };

  /* ===== Layer 1: wires ===== */
  // w = white with a stripe. o orange, g green, b blue, n brown
  const T568B = ['wo', 'o', 'wg', 'b', 'wb', 'g', 'wn', 'n'];
  const T568A = ['wg', 'g', 'wo', 'b', 'wb', 'o', 'wn', 'n'];
  const PAIRS = [[1, 2], [3, 6], [4, 5], [7, 8]];           // pins that carry one signal together
  const twist = wire => wire.slice(-1);                     // wires of the same colour are twisted together

  const plugs = w => once('plugs', () => { const m = new Map(); for (const id in w.cables) for (const side of ['b', 'a']) if (w.cables[id][side]) m.set(w.cables[id][side], { id, cable: w.cables[id], side }); return m; });
  const walls = w => once('walls', () => { const m = new Map(); w.links.forEach(l => { m.set(l[0], [l[1], l[2]]); m.set(l[1], [l[0], l[2]]); }); return m; });
  const cableAt = (w, port) => plugs(w).get(port) || null;

  /* Which pin of end `from` arrives at which pin of end `to`: [pin for 1, …, pin for 8], 0 = no contact */
  function pinout(cable, from) {
    const A = cable.ends[from], B = cable.ends[from === 'a' ? 'b' : 'a'];
    return [0, 1, 2, 3, 4, 5, 6, 7].map(i =>
      A.bad || B.bad || !A.wires || !B.wires ? 0 : B.wires.indexOf(A.wires[i]) + 1);
  }

  /* Follows the copper from an active port through sockets and panels to the next active port */
  function channel(w, start) {
    let at = start, map = [1, 2, 3, 4, 5, 6, 7, 8], len = 0, bad = null;
    const path = [start], split = new Set();
    const out = (end, why) => ({ end, why, path, map, len, split, bad });
    for (let n = 0; n < 20; n++) {
      const c = cableAt(w, at);
      if (!c) return out(null, n ? 'open' : 'nocable');
      const far = c.side === 'a' ? 'b' : 'a', near = c.cable.ends[c.side], pins = pinout(c.cable, c.side);
      if (near.bad || c.cable.ends[far].bad) bad = c.id;
      PAIRS.forEach((p, k) => {
        const x = map[p[0] - 1], y = map[p[1] - 1];
        if (x && y && near.wires && twist(near.wires[x - 1]) !== twist(near.wires[y - 1])) split.add(k);
      });
      map = map.map(pin => pin && pins[pin - 1]);
      len += c.cable.len;
      if (!c.cable[far]) return out(null, 'loose');
      at = c.cable[far]; path.push(at);
      if (w.ports[at].kind !== 'jack') return out(at, null);
      const fixed = walls(w).get(at);
      if (!fixed) return out(null, 'open');
      at = fixed[0]; path.push(at); len += fixed[1];
    }
    return out(null, 'open');
  }

  /* Speed that a set of wires allows. split = pairs whose two wires are not twisted together */
  function speedOf(map, split) {
    const lands = PAIRS.map((p, k) => split.has(k) ? -1 :
      PAIRS.findIndex(q => q.includes(map[p[0] - 1]) && q.includes(map[p[1] - 1])));
    if (!(lands[0] >= 0 && lands[0] < 2 && lands[1] >= 0 && lands[1] < 2)) return 0;
    return lands[2] > 1 && lands[3] > 1 ? 1000 : 100;
  }
  function cableSpeed(cable) {
    const w = cable.ends.a.wires, split = new Set();
    if (w) PAIRS.forEach((p, k) => { if (twist(w[p[0] - 1]) !== twist(w[p[1] - 1])) split.add(k); });
    return speedOf(pinout(cable, 'a'), split);
  }

  /* Link light. 100 Mbit/s needs the pairs 1-2 and 3-6, 1 Gbit/s needs all four.
     Today's ports swap crossed pairs themselves (Auto MDI-X), so a T568A/T568B mix works too. */
  const link = (w, port) => once('link ' + port, () => w.ports[port].kind === 'radio' ? radio(w, port) : wired(w, port));
  function wired(w, port) {
    const c = channel(w, port), no = why => ({ up: false, speed: 0, why, far: c.end, channel: c });
    if (!c.end) return no(c.why);
    if (w.ports[port].off || w.ports[c.end].off) return no('off');
    if (c.len > 100) return no('long');
    if ([[port, c.end], [c.end, port]].some(([x, y]) => w.ports[x].needs === 'poe' && !w.ports[y].poe)) return no('nopoe');
    const speed = speedOf(c.map, c.split);
    return speed ? { up: true, speed, far: c.end, channel: c } : no(c.bad ? 'badplug' : 'wiring');
  }

  /* Wi-Fi: is there an access point with power, does it know this network name, is the password right? */
  function radio(w, port) {
    const f = iface(w, port), way = ap => ({ path: ap ? [port, ap.port] : [port], len: 0 });
    const live = Object.values(w.aps || {}).filter(ap => link(w, ap.port).up).sort((a, b) => (b.port === f.near) - (a.port === f.near)), no = (why, ap) => ({ up: false, speed: 0, why, channel: way(ap) });
    if (!live.length) return no('noradio');
    const ap = live[0], net = ap.nets.find(n => n.on && n.ssid === f.ssid);
    if (!net) return no('ssid');
    if (net.key !== f.key) return no('key', ap);
    return { up: true, speed: 300, radio: true, far: ap.port, node: w.ports[ap.port].dev + '/' + net.vlan, channel: way(ap) };
  }

  /* ===== Layer 2: who hears whom ===== */
  const nameOf = f => f.tag ? f.port + '.' + f.tag : f.port;
  const cards = w => once('cards', () => { const m = new Map(); for (const host in w.hosts) w.hosts[host].ifs.forEach((f, i) => m.set(nameOf(f), { host, i, f })); return m; });
  const iface = (w, key) => cards(w).get(key).f;
  const carries = p => [...(p.vlan ? [p.vlan] : []), ...(p.tagged || [])];

  /* The switches as a graph. A node is one VLAN on one switch, for example 'sw/10'.
     nodes: node -> { nics: [ {key, port, path} ], next: [ {node, port, far, path} ], loose: [ports up to the broken end] },  at: interface -> its node */
  const graph = w => once('graph', () => {
    const nodes = new Map(), at = new Map(), direct = new Map(), get = n => { if (!nodes.has(n)) nodes.set(n, { nics: [], next: [], loose: [] }); return nodes.get(n); };
    const onPort = new Map(); cards(w).forEach((c, key) => { const p = c.f.port; if (!onPort.has(p)) onPort.set(p, []); onPort.get(p).push([key, c.f.tag]); });
    for (const id in w.ports) {
      const p = w.ports[id];
      if (p.kind === 'radio') { const l = link(w, id), key = onPort.get(id)[0][0]; if (l.up) { at.set(key, l.node); get(l.node).nics.push({ key, port: id, path: [l.far, id] }); } continue; }
      if (p.kind === 'nic') { const l = link(w, id); if (l.up && w.ports[l.far].kind === 'nic') direct.set(id, l.far); continue; }
      if (p.kind !== 'switch') continue;
      const l = link(w, id), path = l.channel.path;
      if (!l.up) { if (!l.channel.end) carries(p).forEach(v => get(p.dev + '/' + v).loose.push(path)); continue; }
      const q = w.ports[l.far];
      for (const v of carries(p)) {
        const node = p.dev + '/' + v, bare = v === p.vlan;               // bare = leaves this port without a tag
        if (q.kind === 'nic') (onPort.get(l.far) || []).forEach(([key, tag]) => { if (bare ? !tag : tag === v) { at.set(key, node); get(node).nics.push({ key, port: id, path }); } });
        else { const to = bare ? q.vlan : (q.tagged || []).includes(v) ? v : null; if (to) get(node).next.push({ node: q.dev + '/' + to, port: id, far: l.far, path }); }
      }
    }
    return { nodes, at, direct, get };
  });

  /* All interfaces in the same broadcast domain, and whether a loop floods it */
  const segment = (w, key) => once('segment ' + key, () => {
    const g = graph(w), port = iface(w, key).port, first = g.at.get(key);
    if (g.direct.has(port)) return { nics: [key, g.direct.get(port)], nodes: new Set(), storm: false };
    if (!first) return { nics: [key], nodes: new Set(), storm: false };
    return domain(w, first);
  });
  const domain = (w, first) => once('domain ' + first, () => {
    const g = graph(w), seen = new Set([first]), todo = [first], nics = [], wires = new Set();
    while (todo.length) {
      const n = todo.pop(), here = g.get(n);
      here.nics.forEach(c => nics.push(c.key));
      here.next.forEach(e => { wires.add([e.port, e.far].sort().join() + [n, e.node].sort().join()); if (!seen.has(e.node)) { seen.add(e.node); todo.push(e.node); } });
    }
    return { nics, nodes: seen, storm: wires.size > seen.size - 1 };
  });

  /* Is a network on this port flooded by a loop? */
  const wild = (w, port) => { const l = link(w, port), p = l.up && [port, l.far].map(x => w.ports[x]).find(x => x.kind === 'switch'); return !!p && carries(p).some(v => domain(w, p.dev + '/' + v).storm); };

  /* All ports on the way from one interface to another, through any number of switches.
     If there is no way: as far as the cables lead. */
  function way(w, from, to) {
    const g = graph(w), port = iface(w, from).port, l = link(w, port), first = l.channel.path, start = g.at.get(from);
    if (!start) return { ports: first, arrives: !!l.up && l.far === to };
    const seen = new Set([start]), todo = [{ n: start, ports: first }];
    let dead = first;
    while (todo.length) {
      const cur = todo.shift(), here = g.get(cur.n), hit = here.nics.find(c => c.key === to);
      if (hit) return { ports: cur.ports.concat(hit.path), arrives: true };
      here.loose.forEach(p => { if (cur.ports.length + p.length > Math.max(dead.length, cur.ports.length + 1)) dead = cur.ports.concat(p); });
      here.next.forEach(e => { if (!seen.has(e.node)) { seen.add(e.node); todo.push({ n: e.node, ports: cur.ports.concat(e.path) }); } });
    }
    return { ports: dead, arrives: false };
  }
  /* Are two switches joined by cables at all, whatever the VLANs say? */
  function joined(w, dev, other) {
    const seen = new Set([dev]), todo = [dev];
    while (todo.length) { const d = todo.pop(); for (const p in w.ports) if (w.ports[p].dev === d && w.ports[p].kind === 'switch') { const l = link(w, p); if (l.up && !seen.has(w.ports[l.far].dev)) { seen.add(w.ports[l.far].dev); if (w.ports[l.far].kind === 'switch') todo.push(w.ports[l.far].dev); } } }
    return seen.has(other);
  }
  /* What a managed switch has learned: which MAC address is behind which port */
  const macTable = (w, dev) => [...cards(w)].flatMap(([key, c]) => {
    const node = [...segment(w, key).nodes].find(n => n.startsWith(dev + '/'));
    if (!node) return [];
    const trip = search(w, node, key);
    return trip ? [{ port: trip, mac: c.f.mac, vlan: +node.split('/')[1], key }] : [];
  });
  function search(w, node, key) {                                        // first port on the way from this switch to the interface
    const g = graph(w), seen = new Set([node]), todo = [{ n: node, port: null }];
    while (todo.length) { const cur = todo.shift(), here = g.get(cur.n), hit = here.nics.find(c => c.key === key); if (hit) return cur.port || hit.port; here.next.forEach(e => { if (!seen.has(e.node)) { seen.add(e.node); todo.push({ n: e.node, port: cur.port || e.port }); } }); }
    return null;
  }

  /* ===== Layer 3: addresses ===== */
  function num(ip) {
    if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(ip || '')) return -1;
    const p = ip.split('.').map(Number);
    return p.some(n => n > 255) ? -1 : ((p[0] << 24 | p[1] << 16 | p[2] << 8 | p[3]) >>> 0);
  }
  const text = n => [24, 16, 8, 0].map(s => n >>> s & 255).join('.');
  const same = (a, b, mask) => ((num(a) & num(mask)) >>> 0) === ((num(b) & num(mask)) >>> 0);
  function maskOk(mask) {
    const m = num(mask);
    if (m <= 0) return false;
    const inv = ~m >>> 0;
    return (inv & (inv + 1)) === 0;
  }
  /* 'ok', or what is wrong with an address that somebody typed */
  function check(ip, mask) {
    if (num(ip) < 0) return 'ip';
    if (!maskOk(mask)) return 'mask';
    const first = num(ip) >>> 24, host = (num(ip) & ~num(mask)) >>> 0, all = ~num(mask) >>> 0;
    if (first === 0 || first === 127 || first > 223) return 'ip';
    return all > 1 && (host === 0 || host === all) ? 'range' : 'ok';
  }

  const bits = mask => num(mask) < 0 ? 0 : num(mask).toString(2).replace(/0/g, '').length;
  const rank = (w, key) => once('rank', () => new Map([...cards(w).keys()].map((k, i) => [k, i]))).get(key);

  /* Addresses that a DHCP server gives to its network: interface -> address. A device gets its old address again if it is free */
  const leases = (w, server) => once('leases ' + server, () => {
    const s = iface(w, server), all = segment(w, server).nics.filter(k => k !== server).sort((a, b) => rank(w, a) - rank(w, b)), out = new Map();
    const used = new Set([s.ip, ...all.map(k => iface(w, k)).filter(f => f.mode === 'static').map(f => f.ip)]), ask = all.filter(k => iface(w, k).mode === 'dhcp' && !iface(w, k).lease && !iface(w, k).released);
    const from = num(s.pool.from), to = num(s.pool.to), fits = n => n >= from && n <= to && same(text(n), s.ip, s.mask) && check(text(n), s.mask) === 'ok' && !used.has(text(n));
    const give = (k, n) => { out.set(k, text(n)); used.add(text(n)); };
    ask.forEach(k => { const n = num(iface(w, k).prefers); if (n > 0 && fits(n)) give(k, n); });
    let n = from;
    ask.filter(k => !out.has(k)).forEach(k => { while (n <= to && !fits(n)) n++; if (n <= to && from > 0) give(k, n); });
    return out;
  });

  /* The settings that an interface really uses now. src: down | static | dhcp | auto (169.254…) | dup | released */
  const conf = (w, id, i) => once('conf ' + id + ' ' + (i || 0), () => {
    const f = w.hosts[id].ifs[i || 0], key = nameOf(f), l = link(w, f.port), base = { link: l, key, zone: f.zone, mac: f.mac }, none = { ip: '', mask: '', gw: '', dns: '' };
    if (!l.up) return { ...base, ...none, src: 'down' };
    const seg = segment(w, key), own = f.dnsMode === 'static' ? f.dns : '', others = seg.nics.filter(k => k !== key);
    const auto = { ...base, seg, ip: '169.254.83.' + (100 + rank(w, key) % 150), mask: '255.255.0.0', gw: '', dns: own };
    if (f.mode === 'static') {
      if (others.some(k => { const o = iface(w, k); return o.mode === 'static' && o.ip === f.ip && rank(w, k) < rank(w, key); })) return { ...auto, src: 'dup', wanted: f.ip };
      return { ...base, seg, src: 'static', ip: f.ip, mask: f.mask, gw: f.gw || '', dns: f.dns || '' };
    }
    if (f.released) return { ...auto, src: 'released', ip: '', mask: '' };
    if (f.lease) return { ...base, seg, src: 'dhcp', ...f.lease, dns: own || f.lease.dns };
    const servers = seg.storm ? [] : others.filter(k => iface(w, k).pool && iface(w, k).pool.on !== false).sort((a, b) => !!iface(w, b).pool.quick - !!iface(w, a).pool.quick);
    const s = servers[0] && iface(w, servers[0]), ip = s && leases(w, servers[0]).get(key);
    return ip ? { ...base, seg, src: 'dhcp', ip, mask: s.mask, gw: s.pool.gw || (s.pool.server ? '' : s.ip), dns: own || s.pool.dns || (s.pool.server ? '' : s.ip), server: s.pool.server || s.ip } : { ...auto, src: 'auto', full: !!s };
  });

  /* ===== The way of a packet ===== */
  const box = (w, id) => w.ports[w.hosts[id].ifs[0].port].dev;
  const goals = (w, id) => (w.goals && w.goals[id]) || [w.goal];
  const short = list => list.filter((d, i) => list.indexOf(d) === i);
  /* Devices that a packet passes, for the picture. Without `to`: towards the router */
  const trail = (w, key, to) => short(way(w, key, to || goals(w, cards(w).get(key).host)[0].router).ports.map(p => w.ports[p].dev));

  /* Does the internet line of this router work? The provider only accepts the settings that it has given out */
  function online(w, id) {
    const x = w.hosts[id].wan, p = (w.isp || {})[id];
    return x === true || !!(x && p && x.ip === p.ip && x.mask === p.mask && x.gw === p.gw);
  }
  /* The VPN between two routers. why: off | line | peer (nobody there) | key */
  function tunnel(w, id) {
    const a = w.hosts[id].vpn, mine = (w.hosts[id].wan || {}).ip, far = a && Object.keys(w.hosts).find(h => h !== id && w.hosts[h].vpn && (w.hosts[h].wan || {}).ip === a.peer);
    if (!a || a.on === false) return { why: 'off' };
    if (!online(w, id)) return { why: 'line' };
    if (!far || !online(w, far) || w.hosts[far].vpn.on === false || w.hosts[far].vpn.peer !== mine) return { why: 'peer' };
    return a.key && a.key === w.hosts[far].vpn.key ? { up: true, far } : { why: 'key' };
  }
  /* DNS, Kerberos, RPC, LDAP, SMB, password change, global catalogue. (The high RPC ports belong to them, too, but the game doesn't use them) */
  const AD = [53, 88, 135, 389, 445, 464, 636, 3268];
  /* First rule that fits decides. Without one, everything may pass. port: number, or nothing for ping */
  function pass(h, from, to, port) {
    const fits = (r, z) => r === z || (r === 'any' && z !== 'router') || (r === 'inside' && !['net', 'vpn', 'router'].includes(z));
    const hit = (h.rules || []).find(r => fits(r.from, from) && fits(r.to, to) && (r.port === 'any' || r.port === port || (r.port === 'ad' && AD.includes(port))));
    return !hit || hit.act === 'allow';
  }
  function route(w, id, dst) {
    const h = w.hosts[id], up = h.ifs.map((f, i) => conf(w, id, i)).filter(c => c.ip);
    const near = up.filter(c => same(dst, c.ip, c.mask)).sort((a, b) => bits(b.mask) - bits(a.mask))[0];
    if (near) return { c: near, hop: dst, zone: near.zone };
    if (h.router) return h.vpn && h.vpn.on !== false && maskOk(h.vpn.mask) && same(dst, h.vpn.net, h.vpn.mask) ? { vpn: true, zone: 'vpn' } : h.wan ? { wan: true, zone: 'net' } : null;
    const c = up[0];
    return c && c.gw && same(c.gw, c.ip, c.mask) ? { c, hop: c.gw } : null;
  }
  /* One direction. o: port, free (ignore the firewall), answer (answers may always pass) */
  function walk(w, id, dst, o) {
    let at = id, from = null, mac = null, tr = [box(w, id)], hops = [], blocked = null;
    const no = (code, more) => ({ ok: false, code, trail: tr, ...more });
    for (let n = 0; n < 8; n++) {
      const h = w.hosts[at], mine = h.ifs.some((f, i) => conf(w, at, i).ip === dst);
      if (mine) {
        if (h.router && n && !o.answer && !o.free && !pass(h, from, 'router', o.port)) return no(o.port ? 'filtered' : 'fwall', { by: at });
        hops[hops.length - 1] = dst; return { ok: true, at, host: h, trail: tr, hops, mac, blocked };
      }
      if (n && !h.router) return no('lost');
      const r = route(w, at, dst);
      if (!r) return no(n ? 'lost' : 'noroute');
      if (n && !o.answer && !pass(h, from, r.zone, o.port)) { if (!o.free) return no(o.port ? 'filtered' : 'fwall', { by: at }); blocked = at; }
      if (r.wan) {
        if (!online(w, at)) return no('noline', { by: at });
        tr = [...tr, 'net'];
        return w.internet[dst] ? { ok: true, net: at, host: w.internet[dst], trail: tr, hops: [...hops, ...w.hops, dst], mac, blocked } : no('lost');
      }
      if (r.vpn) {
        const t = tunnel(w, at);
        if (!t.up) { tr = [...tr, 'net']; return no('vpn', { why: t.why }); }
        at = t.far; from = 'vpn'; tr = [...tr, 'net', box(w, at)]; hops.push(w.hosts[at].ifs[0].ip); continue;
      }
      if (r.c.seg.storm) { if (!n) tr = nearby(w, id); return no(n ? 'lost' : 'storm'); }
      const key = r.c.seg.nics.find(k => k !== r.c.key && address(w, k) === r.hop);
      if (!key) { if (!n) tr = nearby(w, id); return no(n ? 'lost' : 'arp', { hop: r.hop }); }
      tr = [...tr, ...trail(w, r.c.key, key)]; hops.push(r.hop); mac = mac || iface(w, key).mac;
      at = cards(w).get(key).host; from = iface(w, key).zone;
    }
    return no('lost');
  }
  const address = (w, key) => { const c = cards(w).get(key); return conf(w, c.host, c.i).ip; };
  const nearby = (w, id) => { const key = nameOf(w.hosts[id].ifs[0]), r = goals(w, id)[0].router; return trail(w, key).filter(d => d !== w.ports[iface(w, r).port].dev || d === box(w, id)); };

  /* One packet there and one back.
     code: down | noip | noroute | storm | arp (nobody has this address) | noreply (it arrives, the answer doesn't) | noline | vpn | fwall, filtered (firewall) | lost */
  const send = (w, id, dst, port, free) => once(['send', id, dst, port, free].join(' '), () => {
    const c = conf(w, id), me = box(w, id), fail = (code, t, extra) => ({ ok: false, code, dst, from: c.ip, trail: t || [me], ...extra });
    if (/^127\./.test(dst) || (dst && dst === c.ip)) return { ok: true, dst, from: c.ip, trail: [me], hops: [dst], ms: 0, ttl: 128, self: true, host: w.hosts[id] };
    if (!c.link.up) return fail('down');
    if (!c.ip) return fail('noip');
    const go = walk(w, id, dst, { port, free });
    if (!go.ok) return fail(go.code, short(go.trail), { hop: go.hop || c.gw, why: go.why, by: go.by });
    const back = walk(w, go.net || go.at, c.ip, { answer: true });
    if (!back.ok || back.at !== id) return fail('noreply', short(go.trail), { hop: c.gw });
    const ms = go.net ? 14 : go.trail.includes('net') ? 18 : 0, ttl = go.net ? 56 : (go.host.router ? 64 : 128) - go.hops.length + 1;
    return { ok: true, dst, from: c.ip, trail: short(go.trail), hops: go.hops, ms, ttl, host: go.host, at: go.at, nextMac: go.mac, blocked: go.blocked };
  });

  /* ===== IPv6 ===== */
  const six = {
    /* the address as a number, or null */
    parse(s) { s = String(s || '').trim().replace(/%\w+$/, '').toLowerCase(); if (!/^[0-9a-f:]+$/.test(s) || /:::/.test(s) || s.split('::').length > 2 || /^:[^:]|[^:]:$/.test(s)) return null; const [a, b] = s.split('::'), l = a ? a.split(':') : [], r = b ? b.split(':') : [], n = 8 - l.length - r.length; if (b === undefined ? n !== 0 : n < 1) return null; const all = [...l, ...Array(b === undefined ? 0 : n).fill('0'), ...r]; return all.every(x => /^[0-9a-f]{1,4}$/.test(x)) ? all.reduce((x, y) => (x << 16n) + BigInt('0x' + y), 0n) : null; },
    /* the short way of writing it: the longest row of zeros becomes :: */
    text(n) { const g = Array.from({ length: 8 }, (_, i) => Number(n >> BigInt(112 - i * 16) & 0xffffn)); let at = -1, len = 1; for (let i = 0; i < 8; i++) { let k = i; while (k < 8 && !g[k]) k++; if (k - i > len) { at = i; len = k - i; } } const hex = l => l.map(x => x.toString(16)).join(':'); return at < 0 ? hex(g) : hex(g.slice(0, at)) + '::' + hex(g.slice(at + len)); },
    net: s => { const n = six.parse(s); return n === null ? '' : six.text(n >> 64n << 64n); },
    /* is the address part of a range like 2001:db8:10::/48? */
    within(s, range) { const [p, b] = String(range || '').split('/'), n = six.parse(s), m = six.parse(p); return n !== null && m !== null && n >> BigInt(128 - b) === m >> BigInt(128 - b); }
  };
  const tail = f => { const n = parseInt(f.mac.slice(-2), 16) + 3; return (n * 7219 % 61000 + 4096).toString(16) + ':' + (n * 5923 % 61000 + 4096).toString(16); };
  /* The IPv6 addresses of an interface. src: down | off | local (no router offers a network, so there is only fe80…) | auto | router */
  const conf6 = (w, id, i) => once('six ' + id + ' ' + (i || 0), () => {
    const f = w.hosts[id].ifs[i || 0], key = nameOf(f), l = link(w, f.port), out = { link: l, key, zone: f.zone, local: '', ip: '', gw: '' }; if (!l.up) return { ...out, src: 'down' }; if (!w.six || f.no6) return { ...out, src: 'off' };
    const seg = segment(w, key); if (w.hosts[id].router) return { ...out, seg, local: 'fe80::1', ip: f.v6 && f.v6.net ? f.v6.net + '1' : '', src: 'router' };
    const from = seg.storm ? null : seg.nics.find(k => k !== key && iface(w, k).v6 && iface(w, k).v6.on && iface(w, k).v6.net), local = 'fe80::' + tail(f); return from ? { ...out, seg, local, ip: iface(w, from).v6.net + tail(f), gw: 'fe80::1', from, src: 'auto' } : { ...out, seg, local, src: 'local' };
  });
  /* One packet there and one back, like send(). More codes: off6 (switched off on this PC) | only6 (only an address for this network) | back6 (sent from a range that isn't ours, so no answer comes back) */
  const send6 = (w, id, dst, port, free) => once(['send6', id, dst, port, free].join(' '), () => {
    const c = conf6(w, id), me = box(w, id), n = six.parse(dst), to = n === null ? '' : six.text(n), fail = (code, t, more) => ({ ok: false, code, dst: to, from: c.ip || c.local, trail: short(t || [me]), six: true, ...more }), good = (host, t, hops, ms, ttl, at) => ({ ok: true, dst: to, from: c.ip || c.local, trail: short(t), hops, ms, ttl, host, at, six: true });
    if (c.src === 'down') return fail('down'); if (c.src === 'off') return fail('off6'); if ([c.ip, c.local].includes(to)) return good(w.hosts[id], [me], [to], 0, 128, id); if (c.seg.storm) return fail('storm', nearby(w, id));
    const has = k => { const x = cards(w).get(k), a = conf6(w, x.host, x.i); return a.ip === to || a.local === to; }, near = /^fe80:/.test(to) || (!!c.ip && six.net(to) === six.net(c.ip)), hit = near && c.seg.nics.find(k => k !== c.key && has(k));
    if (near) return hit ? good(w.hosts[cards(w).get(hit).host], trail(w, c.key, hit), [to], 0, w.hosts[cards(w).get(hit).host].router ? 64 : 128, cards(w).get(hit).host) : fail('arp', nearby(w, id), { hop: to });
    if (!c.ip) return fail('only6');
    const r = cards(w).get(c.from).host, R = w.hosts[r], way = trail(w, c.key, c.from), here = iface(w, c.from).zone, next = R.ifs.find(f => f.v6 && f.v6.on && f.v6.net && six.net(to) === f.v6.net), wall = z => !free && !pass(R, here, z, port), gate = conf6(w, r, R.ifs.indexOf(iface(w, c.from))).ip;
    if (next) { if (wall(next.zone)) return fail(port ? 'filtered' : 'fwall', way, { by: r }); const k = segment(w, nameOf(next)).nics.find(has); return k ? good(w.hosts[cards(w).get(k).host], [...way, ...trail(w, nameOf(next), k)], [gate, to], 0, 127, cards(w).get(k).host) : fail('lost', way); }
    if (wall('net')) return fail(port ? 'filtered' : 'fwall', way, { by: r }); if (!online(w, r)) return fail('noline', way, { by: r }); if (!six.within(c.ip, (w.isp6 || {})[r])) return fail('back6', [...way, 'net']);
    return w.internet[to] ? good(w.internet[to], [...way, 'net'], [gate, '2001:db8:ff::1', to], 14, 57) : fail('lost', [...way, 'net']);
  });

  /* From the internet to a service in the house: the router hands a port on to one device.
     code: noline | closed (no rule for this port) | nobody (no device at that address) | refused | noreply (the answer finds no way out) | cert */
  function outside(w, r, port) {
    const no = (code, t) => ({ ok: false, code, trail: short(t || ['net', box(w, r)]) }); if (!online(w, r)) return no('noline', ['net']);
    const f = (w.hosts[r].forwards || []).find(x => x.on !== false && +x.port === port); if (!f) return no('closed');
    const go = walk(w, r, f.to, { answer: true }), t = ['net', ...go.trail]; if (!go.ok || !go.at || go.at === r) return no('nobody', t);
    if (!walk(w, go.at, '8.8.8.8', { answer: true }).ok) return no('noreply', t); if (!listens(go.host).includes(+(f.inner || f.port))) return no('refused', t);
    return go.host.cert === 'old' ? no('cert', t) : { ok: true, trail: short(t), at: go.at, host: go.host };
  }

  /* ===== Layers 4 to 7 ===== */
  const listens = h => [...(h.tcp || []), ...(h.services || []).filter(s => s.on).map(s => s.port)];
  function tcp(w, id, dst, port) {
    const r = send(w, id, dst, port);
    return !r.ok || listens(r.host || {}).includes(port) ? r : { ...r, ok: false, code: 'refused' };
  }
  function tcp6(w, id, dst, port) { const r = send6(w, id, dst, port); return !r.ok || listens(r.host || {}).includes(port) ? r : { ...r, ok: false, code: 'refused' }; }

  /* code: down | nodns | dnsdown (no answer) | nxdomain */
  function resolve(w, id, name) {
    if (num(name) >= 0) return { ok: true, ip: name }; const long = w.six && six.parse(name.replace(/^\[|\]$/g, '')); if (long || long === 0n) return { ok: true, ip: six.text(long), six: true, typed: true };
    const c = conf(w, id), server = c.dns, key = name.toLowerCase().replace(/\.$/, ''), no = (code, t, more) => ({ ok: false, code, server, trail: t || [box(w, id)], ...more });
    if (!c.link.up) return no('down');
    if (!server) return no('nodns');
    const r = send(w, id, server, 53);
    if (!r.ok) return no('dnsdown', r.trail, { why: r.code });
    if (!r.host || !r.host.dns) return no('dnsdown', r.trail);
    const own = (r.host.names || {})[key];
    if (own) return { ok: true, ip: own, server, trail: r.trail }; if (r.host.fwd === false) return no('dnsdown', r.trail);
    if (r.host.ifs && !(r.host.router ? online(w, r.at || id) : send(w, r.at || id, '8.8.8.8').ok)) return no('dnsdown', r.trail);
    const new6 = w.six && (w.zone6 || {})[key]; return w.zone[key] ? { ok: true, ip: w.zone[key], server, trail: r.trail } : new6 ? { ok: true, ip: new6, six: true, server, trail: r.trail } : no('nxdomain', r.trail);
  }
  /* Encryption: the certificate must be valid, and the clock of the PC must be right to see that. code: clock | cert */
  const tls = (w, id, host) => w.hosts[id].clock === 'old' ? 'clock' : host && host.cert === 'old' ? 'cert' : null;

  function web(w, id, name, port) {
    const d = resolve(w, id, name);
    if (!d.ok) return { ok: false, step: 'dns', ...d };
    const own = d.six && !d.typed && conf6(w, id).src; if (own === 'off' || own === 'local') return { ok: false, step: 'dns', code: own === 'off' ? 'off6' : 'only6', ip: d.ip, trail: [box(w, id)] };   // without a full IPv6 address, Windows doesn't ask for one, so the name is not found
    const t = (d.six ? tcp6 : tcp)(w, id, d.ip, port || 443), bad = t.ok && tls(w, id, t.host);
    return t.ok && !bad ? { ...t, ip: d.ip } : { ...t, step: bad ? 'tls' : 'tcp', ip: d.ip, ok: false, ...(bad ? { code: bad } : {}) };
  }

  /* One goal of one device: a website or service by name, or a device in the house (printer) directly */
  const inside = (w, g) => g.six ? w.zone6[g.name] : g.host ? conf(w, g.host).ip : w.zone[g.name];
  function reach(w, id, g) { return g.outside ? outside(w, g.outside, g.port) : g.name ? web(w, id, g.name, g.port) : inside(w, g) ? tcp(w, id, inside(w, g), g.port) : { ok: false, code: 'target', trail: [box(w, id)] }; }
  /* Printing goes straight to the printer, TCP port 9100 */
  const print = (w, id) => tcp(w, id, w.goal.printer, 9100);

  /* The seven layers as one PC sees them on the way to a goal. state: ok | warn | bad | wait (a lower layer is broken) */
  function stack(w, id, g) {
    const c = conf(w, id), wait = { state: 'wait', code: 'wait' }, out = [], key = nameOf(w.hosts[id].ifs[0]), port = g.port || 443;
    const rest = l => { out.push(l); while (out.length < 7) out.push(wait); return out; }, bad = (code, more) => rest({ state: 'bad', code, ...more });
    if (!c.link.up && c.link.why === 'key') { out.push({ state: 'ok', code: 'radio' }); return bad('key'); }
    if (!c.link.up) return bad(w.ports[w.hosts[id].ifs[0].port].kind === 'radio' ? 'nowifi' : 'nolink', { why: c.link.why });
    out.push(c.link.radio ? { state: 'ok', code: 'radio' } : c.link.speed === 1000 ? { state: 'ok', code: 'link' } : { state: 'warn', code: 'slow' });
    if (c.seg.storm) return bad('storm');
    if (!c.seg.nics.includes(g.router)) {
      const home = segment(w, g.router).nodes, dev = [...c.seg.nodes].map(n => n.split('/')[0]), first = (graph(w).at.get(key) || '').split('/')[0], hub = w.ports[iface(w, g.router).port].dev;
      return bad([...home].some(n => n.split('/')[0] === first) || c.seg.nics.some(k => w.ports[iface(w, k).port].dev === hub) ? 'vlan' : first && dev.length && joined(w, first, hub) ? 'trunk' : 'island');
    }
    out.push({ state: 'ok', code: 'segment', mac: iface(w, g.router).mac });
    const ip = inside(w, g);
    if (!ip) return bad(c.src === 'auto' || c.src === 'dup' ? c.src : 'target');
    const r = (g.six ? send6 : send)(w, id, ip, port, true);
    if (!r.ok) return bad(!g.six && ['dup', 'auto', 'released'].includes(c.src) ? c.src : r.code === 'arp' && r.hop === ip ? 'nobody' : r.code, { why: r.why });
    out.push({ state: 'ok', code: g.host ? 'near' : 'ip' });
    const t = (g.six ? tcp6 : tcp)(w, id, ip, port);
    if (!t.ok) return bad(t.code);
    out.push({ state: 'ok', code: 'tcp' }, { state: 'ok', code: 'session' });
    const lock = g.name && tls(w, id, t.host);
    if (lock) return bad(lock);
    out.push({ state: 'ok', code: g.id === 'dc' ? 'kerb' : g.name ? 'tls' : 'plain' });
    const h = reach(w, id, g);
    out.push(h.ok ? { state: 'ok', code: g.id || 'web' } : { state: 'bad', code: h.step === 'dns' ? h.code : 'wrongip' });
    return out;
  }
  /* The first goal that doesn't work, or the first one if all do */
  function layers(w, id) {
    id = id || w.goal.host; let first = null;
    for (const g of goals(w, id)) { const s = stack(w, id, g); s.goal = g; first = first || s; if (s.some(l => l.state === 'bad')) return s; }
    return first;
  }

  const Net = { AD, T568A, T568B, PAIRS, twist, pinout, cableSpeed, six, num, text, same, maskOk, check, bits };
  Object.entries({ cableAt, channel, link, segment, way, iface, conf, conf6, trail, send, send6, tcp, outside, resolve, web, print, reach, layers, goals, online, tunnel, macTable, wild, inside, together: (w, fn) => fn() }).forEach(([k, fn]) => { Net[k] = open(fn); });
  if (typeof module !== 'undefined' && module.exports) module.exports = Net; else root.Net = Net;
})(typeof globalThis !== 'undefined' ? globalThis : this);
