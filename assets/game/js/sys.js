/* The company with its Windows domain: servers, accounts, policies, shares, backups. Knows nothing about the screen.
   reach(w, person, need) answers "can this person do that?" by walking seven stages: device, network, names, sign-in, policies, permissions, service.
   Everything is worked out from the state on each call, so every correct repair works. ops = everything an administrator can do. */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, Net = node ? require('./net.js') : root.Net, HW = node ? require('./hw.js') : root.HW, MS = node ? require('./ms.js') : root.MS;
  const DOM = 'corp.internal', GW = '10.0.0.1', PRN = '10.0.0.70', PUBLIC = ['8.8.8.8', '1.1.1.1', '9.9.9.9'], RIGHTS = ['none', 'read', 'modify', 'full'], MB = 1024;
  /* login: [name, department]. All people are invented */
  const PEOPLE = {
    anna: ['Anna Berg', 'Sales'], ben: ['Ben Koch', 'Sales'], clara: ['Clara Stein', 'Accounts'], david: ['David Wolf', 'Accounts'], eva: ['Eva Lang', 'Support'], finn: ['Finn Maier', 'Support'], greta: ['Greta Thal', 'HR'], henry: ['Henry Roth', 'Management'],
    ida: ['Ida Kern', 'Branch'], jan: ['Jan Voss', 'Branch'], kim: ['Kim Albers', 'IT'], otto: ['Otto Graf', 'IT'], lea: ['Lea Brandt', 'Sales'], milo: ['Milo Fuchs', 'Support'], nora: ['Nora Hahn', 'Accounts'], paul: ['Paul Rau', 'Sales'], rita: ['Rita Ott', 'Accounts']
  };
  const DEPTS = ['Sales', 'Accounts', 'Support', 'HR', 'Management', 'Branch', 'IT'];
  const SERVICE = { ntds: 'Active Directory Domain Services', dns: 'DNS Server', dhcp: 'DHCP Server', time: 'Windows Time', files: 'Server (file sharing)', spool: 'Print Spooler', iis: 'World Wide Web Publishing Service', sql: 'SQL Server', backup: 'Backup Agent', sync: 'Cloud Sync', net: 'Workstation', av: 'Virus protection' };
  const clone = x => JSON.parse(JSON.stringify(x)), first = u => PEOPLE[u][0].split(' ')[0];

  /* ===== The healthy company. size 1: office, 2: with intranet, 3: with virtual machines and backup, 4: with branch, cloud and web shop. 0: another company that works only in the cloud, see ms.js ===== */
  const svc = (list, more) => Object.fromEntries(list.map(s => [s, { on: true, auto: true, ...(more || {})[s] }]));
  function server(w, id, name, ip, roles, services, more) { w.srv[id] = { name, ip, on: true, joined: true, roles, svc: svc(services), vol: { C: { size: 120, used: 48, junk: [] } }, dns1: '10.0.0.10', fw: true, web: false, smb1: false, rdp: 'admins', ...more }; w.dns.rec[id] = ip; }
  const user = (u, more) => ({ name: PEOPLE[u] ? PEOPLE[u][0] : u, ou: PEOPLE[u] ? PEOPLE[u][1] : 'IT', on: true, locked: false, expired: false, pw: 'ok', groups: PEOPLE[u] ? [PEOPLE[u][1]] : [], last: 1, forever: false, lic: true, mfa: true, ...more });
  function seat(w, u) { const n = String(Object.keys(w.pcs).length + 1).padStart(2, '0'); w.pcs[u] = { name: 'PC-' + n, on: true, joined: true, trust: true, acct: true, skew: 0, ip: '', dns: '', vol: { C: { size: 250, used: 120, junk: [{ id: 'docs', gb: 38, mine: true }] } }, svc: svc(['net', 'spool', 'av']), branch: PEOPLE[u][1] === 'Branch' }; }
  const link = (g, more) => ({ g, on: true, enf: false, ...more });
  function share(w, name, srv) { w.shares[name] = { srv, vol: 'D', on: true, sp: { Everyone: 'modify' }, np: { [name]: 'modify', IT: 'read' }, also: '' }; }
  const CREW = ['anna', 'ben', 'clara', 'david', 'eva', 'finn', 'greta', 'henry', 'ida', 'jan', 'kim', 'paul'];
  function company(size, people) {
    if (!size) return MS.company([...new Set([...CREW, ...(people || [])])], PEOPLE);
    const w = { sys: 1, size, n: 0, dom: true, srv: {}, pcs: {}, users: {}, groups: {}, ou: {}, gpo: {}, dns: { rec: {}, fwd: '9.9.9.9' }, shares: {}, hr: [], sites: { branch: true },
      dhcp: { srv: 'dc1', from: '10.0.0.100', to: '10.0.0.199', used: 64, gw: GW, dns1: '10.0.0.10', dns2: '', auth: true, partner: '' }, prn: { srv: 'fs1', ip: PRN, driver: 'ok', paused: false, stuck: '', jobs: 0 },
      time: 'ntp', holder: 'dc1', bin: true, deleg: false, old: [], mailblock: false, legacy: false, spf: true };
    server(w, 'dc1', 'DC1', '10.0.0.10', ['ad', 'dns', 'dhcp'], ['ntds', 'dns', 'dhcp', 'time'], { skew: 0 });
    server(w, 'fs1', 'FS1', '10.0.0.20', ['files', 'print'], ['files', 'spool'], { alert: true }); w.srv.fs1.vol.D = { size: 1000, used: 610, junk: [] };
    if (size > 1) {
      server(w, 'web1', 'WEB1', '10.0.0.30', ['iis'], ['iis'], { web: true, cert: { ok: true, bound: true } }); w.srv.web1.svc.iis.acct = 'svc-web'; w.dns.rec.intranet = '10.0.0.30';
      server(w, 'sql1', 'SQL1', '10.0.0.31', ['sql'], ['sql']); w.srv.sql1.svc.sql.acct = 'svc-sql'; w.srv.sql1.vol.D = { size: 400, used: 180, junk: [] };
    }
    if (size > 2) {
      server(w, 'hv1', 'HV1', '10.0.0.51', ['hv'], [], { ram: 128 }); server(w, 'hv2', 'HV2', '10.0.0.52', ['hv'], [], { ram: 128 }); for (const h of ['hv1', 'hv2']) w.srv[h].vol.V = { size: 2000, used: 900, junk: [] };
      server(w, 'bk1', 'BK1', '10.0.0.40', ['backup'], ['backup'], {}); w.srv.bk1.svc.backup.acct = 'svc-backup'; w.srv.bk1.vol.B = { size: 4000, used: 2100, junk: [] };
      w.vm = { web1: { host: 'hv1', ram: 32, vlan: 10, ha: false, snap: 0 }, sql1: { host: 'hv1', ram: 64, vlan: 10, ha: false, snap: 0 }, test1: { host: 'hv2', ram: 48, vlan: 10, ha: false, snap: 0, test: true } }; server(w, 'test1', 'TEST1', '10.0.0.60', [], []);
      w.bk = { on: true, src: { dc1: true, fs1: true, sql1: true, web1: true }, last: 'ok', offline: true, tested: true, sets: [] };
      w.krb = 2; w.raid = { fs1: ['ok', 'ok', 'ok', 'ok'] }; w.up = { dec: { ok: true, sev: true }, print: { ok: false, bad: true } }; for (const s in w.srv) w.srv[s].patched = true;
      w.tasks = { report: { srv: 'sql1', on: true, acct: 'svc-task', ok: true }, cleanup: { srv: 'web1', on: true, acct: 'svc-task', ok: true } };
    }
    if (size > 3) {
      server(w, 'dc2', 'DC2', '10.0.1.10', ['ad', 'dns'], ['ntds', 'dns', 'time'], { skew: 0, branch: true }); w.repl = true; w.dhcp.dns2 = '10.0.1.10';
      server(w, 'lx1', 'LX1', '203.0.113.80', ['shop'], [], { linux: true, joined: false, web: true, dns1: '9.9.9.9' }); w.dns.rec.shop = '203.0.113.80';
      w.lx = { run: true, boot: true, size: 40, used: 14, log: 1, owner: 'www-data', mode: '644', cert: true, fw: true, conf: true, upd: true, root: 'no' }; w.scope = Object.fromEntries(DEPTS.map(d => [d, true])); w.srv.web1.svc.sync = { on: true, auto: true, acct: 'svc-sync' };
    }
    for (const s in w.srv) if (!w.srv[s].linux && w.srv[s].patched === undefined) w.srv[s].patched = true;
    w.groups = Object.fromEntries([...DEPTS, 'Domain Admins'].map(g => [g, { in: [] }]));
    w.ou.root = { up: '', block: false, links: [link('base'), link('office'), link('printers')] };
    [...DEPTS, 'New', 'Left'].forEach(d => { w.ou[d] = { up: 'root', block: false, links: [] }; });
    w.gpo = { base: { name: 'Default Domain Policy', on: true, filter: '*', set: { pwlen: '14' } }, office: { name: 'Office security', on: true, filter: '*', set: { macro: 'block', laps: 'on', lock: '10' } }, printers: { name: 'Printers', on: true, filter: '*', set: { printer: 'PR-1' } } };
    DEPTS.forEach(d => { share(w, d, 'fs1'); w.gpo['d' + d] = { name: 'Drive ' + d, on: true, filter: '*', set: { drive: '\\\\FS1\\' + d } }; w.ou[d].links.push(link('d' + d)); });
    ['anna', 'ben', 'clara', 'david', 'eva', 'finn', 'greta', 'henry', ...(size > 3 ? ['ida', 'jan'] : []), 'kim'].forEach(u => { w.users[u] = user(u); }); w.users.paul = user('paul', { last: 7 });
    w.users['adm-it'] = user('adm-it', { name: 'adm-it', groups: ['Domain Admins'] });
    if (size > 1) ['svc-web', 'svc-sql', ...(size > 2 ? ['svc-backup', 'svc-task'] : []), ...(size > 3 ? ['svc-sync'] : [])].forEach(u => { w.users[u] = user(u, { name: u, service: true, groups: [] }); });
    ['anna', 'ben', 'clara', 'david', 'eva', 'finn', 'greta', 'henry', 'ida', 'jan'].filter(u => (people || Object.keys(w.users)).includes(u) && PEOPLE[u]).forEach(u => seat(w, u));
    (people || []).filter(u => PEOPLE[u] && !w.pcs[u]).forEach(u => seat(w, u));
    return w;
  }

  /* ===== Questions about the state ===== */
  const free = v => v.size - v.used, byName = (w, n) => Object.keys(w.srv).find(s => w.srv[s].name.toLowerCase() === String(n).toLowerCase()), byIp = (w, ip) => Object.keys(w.srv).find(s => w.srv[s].ip === ip);
  const vms = (w, host) => Object.keys(w.vm || {}).filter(v => w.vm[v].host === host && w.srv[v].on), load = (w, host) => vms(w, host).reduce((s, v) => s + +w.vm[v].ram, 0);
  /* Does a server answer? A virtual machine also needs its host, or room on the other host if it may move */
  function up(w, id) {
    const s = w.srv[id]; if (!s || !s.on || s.cut || s.gone) return false;
    const v = w.vm && w.vm[id]; if (!v) return true;
    if (+v.vlan !== 10) return false;
    const h = w.srv[v.host]; if (h.on && free(h.vol.V) >= 1) return true;
    if (!v.ha) return false;
    const other = v.host === 'hv1' ? 'hv2' : 'hv1', moving = vms(w, v.host).filter(x => w.vm[x].ha).reduce((a, x) => a + +w.vm[x].ram, 0);
    return w.srv[other].on && free(w.srv[other].vol.V) >= 1 && load(w, other) + moving <= w.srv[other].ram;
  }
  const runs = (w, id, s) => up(w, id) && !!w.srv[id].svc[s] && w.srv[id].svc[s].on, isDc = (w, id) => w.srv[id].roles.includes('ad') && !w.srv[id].bare, dcs = w => Object.keys(w.srv).filter(s => isDc(w, s) && !w.srv[s].gone);
  const room = w => Net.num(w.dhcp.to) - Net.num(w.dhcp.from) + 1;
  function dhcp(w) {
    const d = w.dhcp, list = [d.srv, d.partner].filter(s => s && w.srv[s] && w.srv[s].roles.includes('dhcp'));
    if (!list.some(s => runs(w, s, 'dhcp'))) return 'dhcpoff';
    return !d.auth ? 'dhcpauth' : d.used >= room(w) ? 'dhcpfull' : 'ok';
  }
  /* The first DNS server that answers counts, also if its answer is "unknown" */
  function resolver(w, pc) {
    const list = pc.dns ? [pc.dns] : [w.dhcp.dns1, w.dhcp.dns2].filter(Boolean);
    for (const ip of list) { if (PUBLIC.includes(ip)) return { code: 'dnsext' }; const s = byIp(w, ip); if (s && runs(w, s, 'dns')) return { at: s }; }
    return { code: 'dnsdown' };
  }
  /* Why two domain controllers don't exchange changes, or nothing */
  function split(w) {
    const list = dcs(w); if (list.length < 2) return '';
    if (list.some(s => !runs(w, s, 'ntds'))) return 'off';
    if (!w.repl) return 'link';
    if (list.some(s => { const d = byIp(w, w.srv[s].dns1); return !d || !runs(w, d, 'dns'); })) return 'dns';
    return Math.abs((w.srv[list[0]].skew || 0) - (w.srv[list[1]].skew || 0)) > 5 ? 'time' : '';
  }
  function allGroups(w, u) {
    const out = new Set(['Everyone']), walk = g => { if (!out.has(g) && w.groups[g]) { out.add(g); w.groups[g].in.forEach(walk); } };
    ((w.users[u] || {}).groups || []).forEach(walk); return out;
  }
  /* Resulting policies: { setting: [value, policy] }. The closer container wins, inside one container the first link, "enforced" beats both */
  function rsop(w, u) {
    const ou = (w.users[u] || {}).ou, chain = ou && ou !== 'root' && w.ou[ou] ? ['root', ou] : ['root'], mine = allGroups(w, u), out = {}, stop = ou && w.ou[ou] && ou !== 'root' && w.ou[ou].block;
    const fits = l => { const g = w.gpo[l.g]; return l.on && g && g.on && (g.filter === '*' || mine.has(g.filter)); }, take = l => { for (const k in w.gpo[l.g].set) if (w.gpo[l.g].set[k] !== '') out[k] = [w.gpo[l.g].set[k], l.g]; };
    for (const c of chain) if (!(c === 'root' && stop)) w.ou[c].links.slice().reverse().filter(l => !l.enf && fits(l)).forEach(take);
    for (const c of chain.slice().reverse()) w.ou[c].links.slice().reverse().filter(l => l.enf && fits(l)).forEach(take);
    return out;
  }
  function access(w, u, name) {
    const s = w.shares[name], mine = allGroups(w, u); if (!s) return { right: 0, why: 'ntfs' };
    const best = list => Math.max(0, ...Object.keys(list).filter(g => mine.has(g)).map(g => RIGHTS.indexOf(list[g]))), sp = best(s.sp), np = best(s.np);
    if ([...Object.entries(s.sp), ...Object.entries(s.np)].some(([g, r]) => r === 'deny' && mine.has(g))) return { right: 0, why: 'deny' };
    return { right: Math.min(sp, np), why: sp < np ? 'share' : 'ntfs' };
  }
  const small = (w, v) => !!w.vm && +w.vm[v].ram < 16;                               // a virtual machine with far too little memory
  const goodCert = s => s.cert && s.cert.ok && s.cert.bound;

  /* w.lan: the network of this company is a real one, see project-ad.js. pc, fs, srv = what keeps this PC or server away from the domain controller or the file server: [stage, code] or nothing, nets = the networks of the router */
  /* ===== Can this person do that? needs: signin, share:<name>, print, intranet, internet, mail, shop ===== */
  function reach(w, u, need) {
    const [kind, arg] = need.split(':'), no = (stage, code, at) => ({ ok: false, need, stage, code, at }), yes = at => ({ ok: true, need, stage: 8, at });
    if (w.ms) return MS.reach(w, u, need); if (kind === 'shop') return shop(w, no, yes);
    const pc = w.pcs[u], U = w.users[u];
    const inside = pc.hw ? HW.look(pc).code : pc.on ? '' : 'pcoff'; if (inside) return no(1, inside); if (pc.lock) return no(1, 'bitlocker'); if (pc.virus) return no(1, 'virus');
    if (free(pc.vol.C) < 1) return no(1, 'pcdisk'); if (pc.hog) return no(1, 'hog'); if (pc.bad) return no(1, 'badupdate'); if (!pc.svc.net.on) return no(1, 'pcsvc');
    if (pc.cut) return no(2, 'cut');
    const far = w.lan && w.lan.pc[u]; if (far && far[0] === 2) return no(2, far[1], 'dhcp'); if (far && w.dom) return no(3, far[1], 'dns');
    if (!pc.ip && !w.lan) { const d = dhcp(w); if (d !== 'ok') return no(2, d, 'dhcp'); }
    const web = kind === 'internet' || kind === 'mail';
    if (web && !pc.ip && w.dhcp.gw !== GW) return no(2, 'gwopt', 'dhcp');
    const d = w.lan ? {} : resolver(w, pc); if (d.code && !(d.code === 'dnsext' && kind === 'internet')) return no(3, d.code, 'dns');
    if (!w.dom) return no(3, 'nodomain', 'dns');
    if (web && !d.code && !PUBLIC.includes(w.dns.fwd)) return no(3, 'nofwd', 'dns');
    if (!dcs(w).some(s => runs(w, s, 'ntds'))) return no(4, 'nodc', 'dc');
    if (!pc.joined) return no(4, 'notjoined', 'dc'); if (!pc.trust) return no(4, 'trust', 'dc'); if (!pc.acct) return no(4, 'compoff', 'dc'); if (Math.abs(pc.skew) > 5) return no(4, 'clock', 'dc');
    if (!U) return no(4, 'nouser', 'dc'); if (U.deleted) return no(4, 'deleted', 'dc'); if (!U.on) return no(4, 'disabled', 'dc'); if (U.expired) return no(4, 'expired', 'dc'); if (U.locked) return no(4, 'locked', 'dc'); if (U.pw === 'bad') return no(4, 'badpw', 'dc'); if (U.hours) return no(4, 'hours', 'dc');
    if (U.recent && pc.branch && split(w)) return no(4, 'stale', 'dc'); if (pc.branch && !w.sites.branch) return no(4, 'far', 'dc');
    if (kind === 'mail' && w.scope) { if (!runs(w, 'web1', 'sync') || !w.scope[U.ou]) return no(4, 'nosync', 'cloud'); if (!U.mfa) return no(4, 'nomfa', 'cloud'); if (U.mbox) return no(7, 'mailfull', 'cloud'); return U.lic ? yes('cloud') : no(7, 'nolic', 'cloud'); }
    if (kind === 'signin' || web) return yes(web ? 'net' : 'dc');
    const R = rsop(w, u), bind = (name, id) => w.dns.rec[name] === undefined ? 'norec' : w.dns.rec[name] !== w.srv[id].ip ? 'wrongrec' : '';
    if (kind === 'print') {
      const s = w.prn.srv; if (!R.printer || R.printer[0] !== 'PR-1') return no(5, 'noprinter', 'dc');
      const n = bind(s, s); if (n) return no(3, n, 'dns');
      if (!pc.svc.spool.on) return no(1, 'pcspool'); if (!up(w, s)) return no(7, 'srvoff', s); if (w.srv[s].hog) return no(7, 'srvslow', s); if (!runs(w, s, 'spool')) return no(7, 'spool', s); if (w.prn.stuck) return no(7, 'queue', s); if (w.prn.paused) return no(7, 'paused', s); if (w.prn.ip !== PRN) return no(7, 'prnport', s);
      return w.prn.driver === 'ok' ? yes(s) : no(7, 'driver', s);
    }
    if (kind === 'intranet') {
      const n = bind('intranet', 'web1'), s = w.srv.web1; if (n) return no(3, n, 'dns');
      if (!up(w, 'web1')) return no(7, 'srvoff', 'web1'); if (s.hog || small(w, 'web1')) return no(7, s.hog ? 'srvslow' : 'vmlow', 'web1'); if (!s.web) return no(7, 'fwport', 'web1'); if (free(s.vol.C) < 1) return no(7, 'volfull', 'web1'); if (!s.svc.iis.on) return no(7, 'svcdown', 'web1'); if (!goodCert(s)) return no(7, 'cert', 'web1');
      return !runs(w, 'sql1', 'sql') || free(w.srv.sql1.vol.D) < 1 ? no(7, 'dbdown', 'sql1') : small(w, 'sql1') ? no(7, 'vmlow', 'sql1') : yes('web1');
    }
    /* a folder: the drive letter comes from a policy, the way there from DNS, the right from groups */
    const S = w.shares[arg], path = R.drive && R.drive[0]; if (!path) return no(5, 'nodrive', 'dc');
    const m = /^\\\\([^\\]+)\\(.+)$/.exec(path.trim()), dfs = !!m && w.dfs && m[1].toLowerCase() === DOM && m[2].toLowerCase() === 'files\\' + arg.toLowerCase();
    if (!m || !S || (!dfs && (m[2].toLowerCase() !== arg.toLowerCase() || byName(w, m[1]) !== S.srv))) return no(5, 'wrongdrive', 'dc');
    const at = !dfs || up(w, S.srv) || !S.also ? S.srv : S.also, n = bind(at, at); if (n) return no(3, n, 'dns');
    const a = access(w, u, arg); if (a.right < 2) return no(6, a.why === 'deny' ? 'deny' : a.right ? 'readonly' : 'noaccess', at);
    if (!up(w, at)) return no(7, 'srvoff', at); if (w.lan && w.lan.fs[u]) return no(...w.lan.fs[u], at); if (w.srv[at].hog) return no(7, 'srvslow', at); if (!w.srv[at].svc.files.on) return no(7, 'svcdown', at); if (!S.on) return no(7, 'sharegone', at); if (S.enc) return no(7, 'encrypted', at); if (S.lost) return no(7, 'lost', at);
    return free(w.srv[at].vol[S.vol] || w.srv[at].vol.C) >= 1 ? yes(at) : no(7, 'volfull', at);
  }
  /* A customer from outside opens the web shop on the Linux server */
  function shop(w, no, yes) {
    const l = w.lx; if (w.dns.rec.shop !== w.srv.lx1.ip) return no(3, w.dns.rec.shop ? 'wrongrec' : 'norec', 'dns');
    if (!up(w, 'lx1')) return no(7, 'srvoff', 'lx1'); if (!l.fw) return no(2, 'lxport', 'lx1'); if (l.size - l.used < 1) return no(7, 'lxdisk', 'lx1'); if (!l.run) return no(7, 'lxsvc', 'lx1'); if (!l.cert) return no(7, 'cert', 'lx1');
    if (l.owner !== 'www-data' && +l.mode[2] < 4) return no(6, 'lxperm', 'lx1');
    return !runs(w, 'sql1', 'sql') ? no(7, 'dbdown', 'sql1') : small(w, 'sql1') ? no(7, 'vmlow', 'sql1') : yes('lx1');
  }
  const needs = (w, u) => w.ms ? MS.needs(w, u) : w.needs && w.needs[u] || (u === 'cust' ? ['shop'] : ['signin', 'share:' + ((w.dept || {})[u] || PEOPLE[u][1]), 'print', ...(w.size > 1 ? ['intranet'] : []), 'internet', ...(w.size > 3 ? ['mail'] : [])]);
  /* All needs of a person. worst = the first problem on the way */
  function chain(w, u) {
    const tests = needs(w, u).map(n => reach(w, u, n)), bad = tests.filter(t => !t.ok).sort((a, b) => a.stage - b.stage)[0];
    return { pc: u, tests, ok: !bad, bad: bad || null };
  }

  /* ===== Security: what could be done now that should not be possible? Higher number = worse ===== */
  function posture(w) {
    if (w.ms) return MS.posture(w);
    const out = {};
    for (const u in w.users) {
      const U = w.users[u]; if (U.deleted || !U.on) continue;
      for (const s in w.shares) out[`access|${u}|${s}`] = access(w, u, s).right;
      out['admin|' + u] = allGroups(w, u).has('Domain Admins') ? 1 : 0; out['forever|' + u] = U.forever ? 1 : 0; if (w.scope && !U.service) out['mfa|' + u] = U.mfa ? 0 : 1;
      if (w.pcs[u]) { const R = rsop(w, u), v = k => R[k] ? R[k][0] : ''; out['macro|' + u] = v('macro') === 'block' ? 0 : 1; out['laps|' + u] = v('laps') === 'on' ? 0 : 1; out['pwlen|' + u] = Math.max(0, 12 - (+v('pwlen') || 0)); const h = w.pcs[u].hw; out['hwmem|' + u] = HW.missing(w.pcs[u]) ? 1 : 0; out['hwbat|' + u] = h && !h.bat ? 1 : 0; }
    }
    for (const s in w.srv) { const x = w.srv[s]; if (x.gone) continue; out['fw|' + s] = x.fw ? 0 : 1; out['smb1|' + s] = x.smb1 ? 1 : 0; out['rdp|' + s] = x.rdp === 'admins' ? 0 : 1; }
    out['legacy|'] = w.legacy ? 1 : 0;
    return out;
  }
  const excess = (w, goal) => { const now = posture(w); return Object.keys(now).filter(k => now[k] > (goal[k] || 0)).map(k => { const [id, a, b] = k.split('|'); return { id, a, b }; }); };

  /* ===== What the event log of a machine says: [level, source, number, text, data] ===== */
  function events(w, m) {
    if (w.ms) return [];
    const out = [], add = (l, src, id, key, a) => out.push({ l, src, id, key, a }), s = w.srv[m], pc = w.pcs[m];
    if (s && !s.linux) {
      if (isDc(w, m) && w.dom) {
        Object.keys(w.users).filter(u => w.users[u].locked && !w.users[u].deleted).slice(0, 6).forEach(u => add('warn', 'Security', 4740, 'locked', u));
        Object.keys(w.users).filter(u => w.users[u].pw === 'bad').forEach(u => add('warn', 'Security', 4771, 'badpw', u)); Object.keys(w.users).filter(u => w.users[u].deleted).forEach(u => add('info', 'Security', 4726, 'deleted', u));
        (w.log || []).forEach(x => add(...x));
        Object.keys(w.pcs).filter(u => !w.pcs[u].trust && w.pcs[u].joined).forEach(u => add('err', 'NETLOGON', 5722, 'trustdc', w.pcs[u].name));
        const r = split(w); if (r) add('err', 'ActiveDirectory_DomainService', { dns: 2087, link: 1311, off: 1925, time: 1925 }[r], 'repl_' + r, '');
        if (w.holder === m && w.time !== 'ntp') add('warn', 'Time-Service', 12, 'timesrc', '');
        if (w.krb < 2) add('warn', 'Security', 4769, 'golden', '');
      }
      if (s.roles.includes('dhcp') && w.dhcp.srv === m) { if (!w.dhcp.auth) add('err', 'DHCP-Server', 1046, 'dhcpauth', ''); if (w.dhcp.used >= room(w)) add('warn', 'DHCP-Server', 1063, 'dhcpfull', room(w)); }
      for (const k in s.svc) { const v = s.svc[k]; if (!v.on) v.pwold ? add('err', 'Service Control Manager', 7038, 'svcacct', [SERVICE[k], v.acct]) : v.acct && badAccount(w, v.acct) ? add('err', 'Service Control Manager', 7038, 'svcbad', [SERVICE[k], v.acct]) : v.auto ? add('err', 'Service Control Manager', 7034, 'svcdied', SERVICE[k]) : add('info', 'Service Control Manager', 7036, 'svcoff', SERVICE[k]); }
      for (const d in s.vol) if (free(s.vol[d]) < 1) add('warn', 'srv', 2013, 'volfull', d + ':'); else if (free(s.vol[d]) / s.vol[d].size < .06) add('warn', 'srv', 2013, 'vollow', d + ':');
      if (s.cert && !s.cert.ok) add('warn', 'CertificateServicesClient-AutoEnrollment', 64, 'certold', 'intranet.' + DOM); if (s.cert && s.cert.ok && !s.cert.bound) add('warn', 'IIS', 0, 'certbind', '');
      if (w.raid && w.raid[m]) w.raid[m].forEach((d, i) => { if (d !== 'ok') add('err', 'RAID controller', 0, 'raid', i); });
      if (s.crash) add('err', 'EventLog', 6008, 'crash', ''); if (s.hog) add('warn', 'Monitoring', 0, 'hog', s.hog); if (w.vm && w.vm[m] && small(w, m)) add('warn', 'Resource-Exhaustion-Detector', 2004, 'lowram', w.vm[m].ram);
      if (w.prn.srv === m && w.prn.ip !== PRN) add('err', 'PrintService', 372, 'prnport', w.prn.ip); if (m === 'bk1' && !w.bk.on) add('err', 'Backup', 0, 'bkoff', '');
      if (m === 'bk1' && w.bk.last !== 'ok') add('err', 'Backup', 0, 'bk_' + w.bk.last, '');
      Object.keys(w.tasks || {}).filter(t => w.tasks[t].srv === m && (!w.tasks[t].ok || !w.tasks[t].on)).forEach(t => w.tasks[t].on ? add('err', 'TaskScheduler', 101, 'taskacct', [t, w.tasks[t].acct]) : add('info', 'TaskScheduler', 142, 'taskoff', [t, w.tasks[t].acct]));
      if (s.roles.includes('hv') && load(w, m) > s.ram) add('err', 'Hyper-V-VMMS', 0, 'noram', '');
    }
    if (pc) {
      if (!pc.trust) add('err', 'NETLOGON', 3210, 'trust', ''); if (Math.abs(pc.skew) > 5) add('warn', 'Time-Service', 36, 'clock', pc.skew); if (free(pc.vol.C) < 1) add('warn', 'srv', 2013, 'volfull', 'C:');
      if (pc.hog) add('warn', 'Monitoring', 0, 'hog', pc.hog); if (pc.bad) add('err', 'Application Error', 1000, 'badupdate', ''); if (pc.virus) add('warn', 'Windows Defender', 1116, 'virus', ''); if (!pc.svc.av.on) add('info', 'Windows Defender', 5001, 'avoff', '');
      for (const k of ['net', 'spool']) if (!pc.svc[k].on) add('info', 'Service Control Manager', 7036, 'svcoff', SERVICE[k]); if (pc.dns && PUBLIC.includes(pc.dns)) add('err', 'NETLOGON', 5719, 'nodcfound', pc.dns);
      if (w.lan ? (w.lan.pc[m] || [])[0] === 2 : dhcp(w) !== 'ok' && !pc.ip) add('err', 'Dhcp-Client', 1001, 'noaddress', '');
      const c = pc.hw && HW.look(pc).code; if (c === 'hwslow') add('err', 'disk', 7, 'hwdisk', ''); if (c === 'hwblue') add('err', 'BugCheck', 1001, 'hwcrash', ''); if (c === 'hwblue' || c === 'hwhot') add('crit', 'Kernel-Power', 41, 'hwpower', '');
    }
    return out;
  }

  /* ===== Everything an administrator can do. An operation returns nothing, or the name of the reason why it does not work ===== */
  const box = (w, m) => w.srv[m] || w.pcs[m], U = (w, u) => w.users[u];
  const ops = {
    unlock(w, u) { U(w, u).locked = false; },
    reset(w, u) { Object.assign(U(w, u), { pw: 'ok', hacked: false, recent: !!split(w) || undefined }); },
    enable(w, u) { U(w, u).on = true; }, disable(w, u) { U(w, u).on = false; }, extend(w, u) { U(w, u).expired = false; }, forever(w, u) { U(w, u).forever = !U(w, u).forever; },
    join(w, u, g) { if (!w.groups[g]) return 'nogroup'; if (!U(w, u).groups.includes(g)) U(w, u).groups.push(g); }, leave(w, u, g) { U(w, u).groups = U(w, u).groups.filter(x => x !== g); },
    nest(w, g, into) { if (g !== into && w.groups[into] && !w.groups[g].in.includes(into)) w.groups[g].in.push(into); }, unnest(w, g, into) { w.groups[g].in = w.groups[g].in.filter(x => x !== into); },
    move(w, u, ou) { if (!w.ou[ou]) return 'noou'; U(w, u).ou = ou; },
    create(w, u, ou) { if (!w.dom) return 'nodom'; if (!runs(w, w.holder, 'ntds')) return 'norid'; if (w.users[u]) return 'exists'; if (!w.ou[ou]) return 'noou'; w.users[u] = user(u, { ou, groups: [], last: 0 }); w.hr = w.hr.filter(x => x !== u); },
    remove(w, u) { if (u === 'adm-it') return 'lastadmin'; U(w, u).deleted = true; }, revive(w, u) { U(w, u).deleted = false; },
    group(w, g) { g = String(g || '').trim(); if (!g || w.groups[g]) return 'exists'; w.groups[g] = { in: [] }; }, unit(w, n) { n = String(n || '').trim(); if (!n || w.ou[n]) return 'exists'; w.ou[n] = { up: 'root', block: false, links: [] }; }, delegate(w) { w.deleg = true; },
    compon(w, p) { w.pcs[p].acct = true; }, hours(w, u) { U(w, u).hours = ''; }, archive(w, u) { U(w, u).mbox = ''; }, krbtgt(w) { w.krb = Math.min(2, w.krb + 1); }, wake(w, p) { const pc = w.pcs[p]; if (pc.hw && pc.hw.pulled) return 'hwwake'; pc.on = true; if (pc.hw) pc.hw.good = HW.parts(pc.hw); },
    // a PC, by remote help
    rejoin(w, p) { const pc = w.pcs[p], d = w.lan ? { code: w.lan.pc[p] } : resolver(w, pc); if (!w.dom || d.code || pc.cut) return 'nodomfound'; if (Math.abs(pc.skew) > 5) return 'clockfirst'; pc.joined = pc.trust = true; },
    // all PCs with one script, and a server
    joinall(w) { if (!w.dom) return 'nodom'; let ok = 0, bad = ''; for (const p in w.pcs) if (!w.pcs[p].joined) { const e = ops.rejoin(w, p); if (e) bad = e; else ok++; } return ok ? undefined : bad || undefined; },
    joinsrv(w, m) { const s = w.srv[m]; if (!w.dom) return 'nodom'; if (!s.ip || !s.mask) return 'srvaddr'; if (/^WIN-/.test(s.name)) return 'namefirst'; if (w.lan.srv[m]) return 'nodomfound'; s.joined = true; w.dns.rec[m] = s.ip; },
    sync(w, p) { w.pcs[p].skew = 0; }, autodns(w, p) { w.pcs[p].dns = ''; }, rollback(w, p) { w.pcs[p].bad = false; }, cut(w, p) { w.pcs[p].cut = true; }, plug(w, p) { w.pcs[p].cut = false; },
    key(w, p, n) { const l = w.pcs[p].lock; if (!l) return; if (l.keys[+n].id !== l.id) return 'wrongkey'; w.pcs[p].lock = null; },
    wipe(w, p) { const pc = w.pcs[p]; Object.assign(pc, { virus: false, hog: '', bad: false, joined: true, trust: true, skew: 0 }); pc.vol.C.used = Math.min(pc.vol.C.used, 90); },
    clean(w, m, d, i) { const v = box(w, m).vol[d], x = v.junk[+i]; if (x.mine) return 'mine'; if (x.need) return 'need'; v.used -= x.gb; v.junk.splice(+i, 1); },
    grow(w, m, d) { const v = box(w, m).vol[d]; if (!v.spare) return 'nospare'; v.size += v.spare; v.spare = 0; },
    swap(w, m, n) { if (w.raid[m][+n] === 'ok') return 'gooddisk'; w.raid[m][+n] = 'ok'; },
    kill(w, m, name) { const pc = box(w, m); if (pc.hog === name) pc.hog = ''; else return 'sysproc'; },
    start(w, m, s) { const v = box(w, m).svc[s]; if (!up(w, m) && w.srv[m]) return 'srvdown'; if (v.off) return 'svcdisabled'; if (v.acct && (v.pwold || badAccount(w, v.acct))) return 'svclogon'; v.on = true; }, stop(w, m, s) { box(w, m).svc[s].on = false; },
    mode(w, m, s, how) { const v = box(w, m).svc[s]; v.auto = how === 'auto'; v.off = how === 'off'; }, svcpw(w, m, s) { const v = box(w, m).svc[s]; if (badAccount(w, v.acct)) return 'svcuser'; v.pwold = false; },
    svcuser(w, m, s, u) { const v = box(w, m).svc[s]; v.acct = u; v.pwold = false; },
    on(w, m) { const s = w.srv[m], v = w.vm && w.vm[m]; if (s.dead) return 'dead'; if (v) { const h = w.srv[v.host]; if (!h.on) return 'hostoff'; if (free(h.vol.V) < 1) return 'hostfull'; if (load(w, v.host) + +v.ram > h.ram) return 'noram'; } s.on = true; s.crash = false; for (const k in s.svc) if (s.svc[k].auto && !s.svc[k].pwold && !(s.svc[k].acct && badAccount(w, s.svc[k].acct))) s.svc[k].on = true; },
    off(w, m) { w.srv[m].on = false; }, restart(w, m) { ops.off(w, m); return ops.on(w, m); }, isolate(w, m) { w.srv[m].cut = true; }, connect(w, m) { w.srv[m].cut = false; },
    // group policy
    glink(w, ou, g) { if (!w.gpo[g]) return 'nogpo'; if (w.ou[ou].links.some(l => l.g === g)) return 'exists'; w.ou[ou].links.push(link(g)); }, gunlink(w, ou, i) { w.ou[ou].links.splice(+i, 1); },
    gmove(w, ou, i, by) { const l = w.ou[ou].links, n = +i + +by; if (n < 0 || n >= l.length) return; l.splice(n, 0, l.splice(+i, 1)[0]); }, gnew(w, name, set) { const id = 'x' + Object.keys(w.gpo).length; name = String(name || '').trim(); if (!name) return 'noname'; w.gpo[id] = { name, on: true, filter: '*', set: set || { drive: '' } }; },
    // names and addresses
    record(w, name, ip) { name = String(name || '').trim().toLowerCase().replace(/\.corp\.internal$/, ''); if (!/^[a-z0-9-]+$/.test(name)) return 'noname'; if (Net.num(String(ip).trim()) < 0) return 'ip'; w.dns.rec[name] = String(ip).trim(); }, unrecord(w, name) { delete w.dns.rec[name]; },
    authorize(w) { if (w.lan && !(w.dom && w.srv[w.dhcp.srv].joined)) return 'nodom'; w.dhcp.auth = true; }, partner(w, s) { if (!s || !w.srv[s]) return 'pick'; if (!w.srv[s].roles.includes('dhcp')) { w.srv[s].roles.push('dhcp'); w.srv[s].svc.dhcp = { on: true, auto: true }; } w.dhcp.partner = s; },
    takedhcp(w, s) { if (!s || !w.srv[s]) return 'pick'; ops.partner(w, s); w.dhcp.srv = s; w.dhcp.partner = ''; w.dhcp.auth = true; },
    // files and printing
    publish(w, name, srv) { const s = w.shares[name]; if (!w.srv[srv] || !w.srv[srv].roles.includes('files')) return 'nofiles'; name = String(name || '').trim(); if (!name) return 'noname'; if (s) { s.srv = srv; s.on = true; } else { share(w, name, srv); w.shares[name].np = w.lan ? {} : { IT: 'read' }; } }, unshare(w, name) { w.shares[name].on = false; },
    grant(w, name, list, g, right) { const l = w.shares[name][list]; if (right === 'none') delete l[g]; else l[g] = right; }, shadow(w, name, n) { const s = w.shares[name], v = s.vers[+n]; if (!v.good) return v.why; s.lost = false; },
    dfs(w, name, srv) { if (!srv || !w.srv[srv] || !w.srv[srv].roles.includes('files')) return 'nofiles'; if (srv === w.shares[name].srv) return 'exists'; w.dfs = true; w.shares[name].also = srv; }, dfsall(w, srv) { for (const s in w.shares) { const e = ops.dfs(w, s, srv); if (e) return e; } for (const g in w.gpo) if (w.gpo[g].set.drive) w.gpo[g].set.drive = '\\\\' + DOM + '\\files\\' + w.gpo[g].set.drive.split('\\').pop(); },
    dequeue(w) { w.prn.stuck = ''; }, unpause(w) { w.prn.paused = false; }, driver(w) { w.prn.driver = 'ok'; },
    // certificates, updates, tasks
    renew(w) { if (!w.dom) return 'nodom'; Object.assign(w.srv.web1.cert, { ok: true, bound: false }); }, bind(w) { if (!w.srv.web1.cert.ok) return 'certfirst'; w.srv.web1.cert.bound = true; },
    approve(w, k) { w.up[k].ok = true; }, decline(w, k) { w.up[k].ok = false; if (k === 'print') w.up[k].no = true; }, patch(w, m) { if (!w.up.dec.ok) return 'noapprove'; if (!up(w, m)) return 'srvdown'; w.srv[m].patched = true; },
    taskon(w, t) { w.tasks[t].on = true; }, taskoff(w, t) { w.tasks[t].on = false; }, taskacct(w, t, u) { w.tasks[t].acct = u; w.tasks[t].ok = !badAccount(w, u); }, taskdel(w, t) { if (!w.tasks[t].evil) return 'need'; delete w.tasks[t]; },
    // virtual machines and backup
    vmove(w, v, host) { if (w.srv[v].on && load(w, host) + +w.vm[v].ram > w.srv[host].ram) return 'noram'; if (!w.srv[host].on) return 'hostoff'; const x = w.vm[v]; if (x.host === host) return; if (free(w.srv[host].vol.V) <= x.snap) return 'hostfull'; w.srv[x.host].vol.V.used -= x.snap; w.srv[host].vol.V.used += x.snap; x.host = host; }, merge(w, v) { const x = w.vm[v]; w.srv[x.host].vol.V.used -= x.snap; x.snap = 0; },
    backup(w) {
      const b = w.bk, s = w.srv.bk1; b.last = !up(w, 'bk1') || !s.svc.backup.on ? 'svc' : badAccount(w, s.svc.backup.acct) || s.svc.backup.pwold ? 'acct' : free(s.vol.B) < 200 ? 'full' : Object.keys(b.src).some(x => b.src[x] && !up(w, x)) ? 'src' : 'ok';
      return b.last === 'ok' ? undefined : 'bk_' + b.last;
    },
    testrestore(w) { if (w.bk.last !== 'ok') return 'bkfirst'; w.bk.tested = true; }, offline(w) { w.bk.offline = !w.bk.offline; },
    restore(w, n) { const s = w.bk.sets[+n]; if (s.enc) return 'setenc'; if (!s.clean) return 'setdirty'; for (const k in w.shares) w.shares[k].enc = false; },
    // cloud
    license(w, u) { U(w, u).lic = !U(w, u).lic; }, mfa(w, u) { U(w, u).mfa = true; }, revoke(w, u) { U(w, u).session = false; }, delrule(w, u) { U(w, u).rule = false; }, blockmail(w) { w.mailblock = true; }, spf(w) { w.spf = true; },
    // domain controllers
    replon(w) { w.repl = true; }, seize(w, s) { if (!runs(w, s, 'ntds')) return 'srvdown'; w.holder = s; }, metadata(w, s) { if (!w.srv[s].dead) return 'dcalive'; if (w.holder === s) return 'holderfirst'; w.srv[s].gone = true; delete w.dns.rec[s]; }, ntp(w) { w.time = 'ntp'; }, subnet(w) { w.sites.branch = true; }, dctime(w, s) { w.srv[s].skew = 0; },
    // a new server
    rename(w, m, name) { name = String(name || '').trim().toUpperCase(); if (!/^[A-Z0-9-]{2,15}$/.test(name)) return 'noname'; if (isDc(w, m) && w.dom) return 'dcname'; w.srv[m].name = name; },
    role(w, m, r) { const s = w.srv[m], S = { ad: [], dns: ['dns'], dhcp: ['dhcp'], files: ['files'], print: ['spool'], iis: ['iis'] }[r]; if (!S) return 'pick'; if (s.roles.includes(r)) return 'exists'; s.roles.push(r); if (r === 'ad') s.bare = true; if (r === 'files' && !s.vol.D) s.vol.D = { size: 1000, used: 610, junk: [] }; S.forEach(k => { s.svc[k] = { on: true, auto: true }; }); if (r === 'dhcp') Object.assign(w.dhcp, w.dhcp.srv ? {} : { srv: m, auth: false }); },
    promote(w, m) {
      const s = w.srv[m]; if (!s.roles.includes('ad')) return 'norole'; if (!s.ip || s.auto || (w.lan && !s.mask)) return 'staticfirst'; if (/^WIN-/.test(s.name)) return 'namefirst'; s.bare = false; s.joined = true; s.skew = 0; for (const r of ['ntds', 'dns', 'time']) s.svc[r] = { on: true, auto: true }; if (!s.roles.includes('dns')) s.roles.push('dns');
      if (!w.dom) { w.dom = true; w.holder = m; } else w.repl = true; w.dns.rec[m] = s.ip;
    }
  };
  function badAccount(w, u) { const x = w.users[u]; return !x || x.deleted || !x.on || x.locked || x.expired; }
  const PATHS = { ip: /\|(ip|dns1|dns2|gw|from|to|fwd)$/, num: /\|(ram|pwlen|lock|vlan)$/ };
  /* One field was changed. Returns nothing, or the name of the mistake */
  function set(w, path, raw) {
    const k = path.split('|'), last = k.pop(), at = k.reduce((x, y) => x[y], w), v = typeof raw === 'string' ? raw.trim() : raw;
    if (PATHS.ip.test('|' + path) && !(v === '' && /dns|gw|ip/.test(last)) && Net.num(v) <= 0) return 'ip';
    if (last === 'mask' && v && !Net.maskOk(v)) return 'mask'; if (/\|(ip|mask)$/.test(path) && w.lan && k[0] === 'srv') { const a = last === 'ip' ? v : at.ip, m = last === 'mask' ? v : at.mask; const c = a && m ? Net.check(a, m) : 'ok'; if (c !== 'ok') return c === 'range' ? 'ipnet' : c; }
    if (k[1] === 'scopes' && (last === 'from' || last === 'to')) { const n = w.lan.nets[k[2]], a = Net.num(last === 'from' ? v : at.from), b = Net.num(last === 'to' ? v : at.to); if (!n || Net.check(n.ip, n.mask) !== 'ok') return 'nonet'; if (Net.check(v, n.mask) !== 'ok' || !Net.same(v, n.ip, n.mask)) return 'scopenet'; if (a > 0 && b > 0 && a > b) return 'order'; if (a > 0 && b > 0 && Net.num(n.ip) >= a && Net.num(n.ip) <= b) return 'rangehit'; }
    if (PATHS.num.test('|' + path) && !/^\d{1,4}$/.test(v)) return 'number';
    if (k[0] === 'dhcp' && !k[1] && (last === 'from' || last === 'to')) { const a = Net.num(last === 'from' ? v : at.from), b = Net.num(last === 'to' ? v : at.to); if (a > b || !Net.same(v, GW, '255.255.255.0')) return 'range'; if ([GW, ...Object.values(w.srv).map(s => s.ip)].some(x => Net.num(x) >= a && Net.num(x) <= b)) return 'rangehit'; }
    if (k[0] === 'vm' && last === 'ram') { if (+v < 8) return 'ramlow'; if (w.srv[k[1]].on) return 'vmrunning'; }
    if (k[0] === 'srv' && last === 'ip') { if (v && byIp(w, v) && byIp(w, v) !== k[1]) return 'dup'; at.auto = !v; if (w.dom && (!w.lan || at.joined)) w.dns.rec[k[1]] = v; }
    at[last] = v;
  }

  /* Ransomware: as long as the infected PC is connected, it encrypts one more folder after every second action */
  function tick(w) {
    w.n++; const b = w.bug; if (!b || w.n % 2) return null;
    if (!Object.keys(w.pcs).some(p => w.pcs[p].virus && !w.pcs[p].cut)) return null;
    const next = Object.keys(w.shares).find(s => !w.shares[s].enc && up(w, w.shares[s].srv)); if (!next) return null;
    w.shares[next].enc = true; return next;
  }

  Object.assign(ops, HW.ops, MS.ops);
  /* Does a PC answer over the network? */
  const awake = (w, u) => HW.running(w.pcs[u]);

  const Sys = { DOM, GW, PRN, PUBLIC, PEOPLE, DEPTS, RIGHTS, SERVICE, company, server, user, seat, share, link, clone, first, free, up, runs, isDc, dcs, room, dhcp, split, allGroups, rsop, access, goodCert, reach, needs, chain, posture, excess, events, awake, ops, set, tick, load, vms, badAccount, byName, byIp };
  if (node) module.exports = Sys; else root.Sys = Sys;
})(typeof globalThis !== 'undefined' ? globalThis : this);
