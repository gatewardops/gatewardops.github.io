/* The library of faults for all company levels. A level is a list of [kind, parameters].
   stage 1-7: device, network, names, sign-in, policies, permissions, service. tool + ui: where the help section leads to.
   make: breaks it. done: is it repaired? solve: repairs it. ps: the same in PowerShell.
   strict: nobody complains about it (or not yet), but the level stays open until it is done.
   Parameters: u person, m machine, s service or share, g group, d drive, n number, v value */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, Sys = node ? require('./sys.js') : root.Sys, HW = node ? require('./hw.js') : root.HW, MS = node ? require('./ms.js') : root.MS, O = Sys.ops, { PEOPLE, free, up } = Sys;
  const U = (w, p) => w.users[p.u], PC = (w, p) => w.pcs[p.u], V = (w, p) => (w.srv[p.m] || w.pcs[p.m]).svc[p.s], dept = p => p.g || PEOPLE[p.u][1], K = {};
  const user = p => ({ user: p.u }), mach = p => ({ m: p.m }), pcOf = p => ({ m: p.u }), kind = (id, stage, tool, ui, make, done, solve, more) => { K[id] = { id, stage, tool, ui: ui || (() => ({})), make, done, solve, ...more }; };
  const strict = { strict: true }, NAMES = { ntds: 'NTDS', dns: 'DNS', dhcp: 'DHCPServer', time: 'W32Time', files: 'LanmanServer', spool: 'Spooler', iis: 'W3SVC', sql: 'MSSQLSERVER', backup: 'BackupAgent', sync: 'ADSync', net: 'LanmanWorkstation', av: 'WinDefend' };
  const DN = g => `"OU=${g},DC=corp,DC=internal"`, ZONE = '-ZoneName corp.internal', addrec = p => `Add-DnsServerResourceRecordA ${ZONE} -Name ${p.v} -IPv4Address {IP}`;
  const machine = p => p.m in PEOPLE ? null : p.m.toUpperCase();

  /* ----- accounts ----- */
  kind('locked', 4, 'ad', user, (w, p) => { U(w, p).locked = true; }, (w, p) => !U(w, p).locked, (w, p) => O.unlock(w, p.u), { ps: p => `Unlock-ADAccount ${p.u}` });
  kind('badpw', 4, 'ad', user, (w, p) => { U(w, p).pw = 'bad'; }, (w, p) => U(w, p).pw === 'ok', (w, p) => O.reset(w, p.u), { ps: p => [`Set-ADAccountPassword ${p.u} -Reset`, `Set-ADUser ${p.u} -ChangePasswordAtLogon $true`] });
  kind('disabled', 4, 'ad', user, (w, p) => { U(w, p).on = false; }, (w, p) => U(w, p).on, (w, p) => O.enable(w, p.u), { ps: p => `Enable-ADAccount ${p.u}` });
  kind('expired', 4, 'ad', user, (w, p) => { U(w, p).expired = true; }, (w, p) => !U(w, p).expired, (w, p) => O.extend(w, p.u), { ps: p => `Clear-ADAccountExpiration ${p.u}` });
  kind('deleted', 4, 'ad', () => ({ ou: 'bin' }), (w, p) => { U(w, p).deleted = true; }, (w, p) => !!U(w, p) && !U(w, p).deleted, (w, p) => O.revive(w, p.u), { ps: p => `Get-ADObject -Filter 'SamAccountName -eq "${p.u}"' -IncludeDeletedObjects | Restore-ADObject` });
  kind('nogroup', 6, 'ad', user, (w, p) => { if (U(w, p)) O.leave(w, p.u, dept(p)); }, (w, p) => !!U(w, p) && U(w, p).groups.includes(dept(p)), (w, p) => { if (U(w, p)) O.join(w, p.u, dept(p)); }, { ps: p => `Add-ADGroupMember ${dept(p)} ${p.u}` });
  kind('oldgroup', 6, 'ad', user, (w, p) => { O.join(w, p.u, p.g); }, (w, p) => !U(w, p).groups.includes(p.g), (w, p) => O.leave(w, p.u, p.g), { ...strict, ps: p => `Remove-ADGroupMember ${p.g} ${p.u}` });
  kind('newuser', 4, 'ad', () => ({ ou: 'New' }), (w, p) => { delete w.users[p.u]; w.hr.push(p.u); }, (w, p) => !!U(w, p) && U(w, p).ou === dept(p), (w, p) => { if (U(w, p)) O.move(w, p.u, dept(p)); else O.create(w, p.u, dept(p)); });
  kind('leaver', 4, 'ad', user, (w, p) => { w.users[p.u] = w.users[p.u] || Sys.user(p.u); w.gone = [...(w.gone || []), p.u]; }, (w, p) => !U(w, p).on && U(w, p).ou === 'Left', (w, p) => { O.disable(w, p.u); O.move(w, p.u, 'Left'); }, { ...strict, ps: p => [`Disable-ADAccount ${p.u}`, `Get-ADUser ${p.u} | Move-ADObject -TargetPath ${DN('Left')}`] });
  kind('stale', 4, 'ad', user, (w, p) => { w.users[p.u] = w.users[p.u] || Sys.user(p.u); U(w, p).last = 214; }, (w, p) => !U(w, p).on || !!U(w, p).deleted, (w, p) => O.disable(w, p.u), { ...strict, ps: p => `Disable-ADAccount ${p.u}` });
  kind('adminuser', 6, 'ad', user, (w, p) => { U(w, p).groups.push('Domain Admins'); }, (w, p) => !U(w, p).on || !Sys.allGroups(w, p.u).has('Domain Admins'), (w, p) => O.leave(w, p.u, 'Domain Admins'), { ...strict, ps: p => `Remove-ADGroupMember "Domain Admins" ${p.u}` });
  kind('forever', 4, 'ad', user, (w, p) => { U(w, p).forever = true; }, (w, p) => !U(w, p).forever, (w, p) => { U(w, p).forever = false; }, strict);
  kind('delegate', 6, 'ad', () => ({ ou: 'root' }), () => {}, w => w.deleg, w => O.delegate(w), strict);
  kind('ou', 5, 'ad', user, (w, p) => { U(w, p).ou = p.v || 'New'; }, (w, p) => U(w, p).ou === dept(p), (w, p) => O.move(w, p.u, dept(p)), { ps: p => `Get-ADUser ${p.u} | Move-ADObject -TargetPath ${DN(dept(p))}` });
  kind('compoff', 4, 'ad', p => ({ user: '', comp: p.u }), (w, p) => { PC(w, p).acct = false; }, (w, p) => PC(w, p).acct, (w, p) => O.compon(w, p.u));
  kind('nested', 6, 'ad', p => ({ group: p.g }), (w, p) => { const dl = 'DL-' + p.g; w.groups[dl] = { in: [] }; w.shares[p.g].np = { [dl]: 'modify', IT: 'read' }; }, (w, p) => w.groups[p.g].in.includes('DL-' + p.g), (w, p) => O.nest(w, p.g, 'DL-' + p.g), { ps: p => `Add-ADGroupMember DL-${p.g} ${p.g}` });
  kind('spray', 4, 'ps', null, w => { for (let i = 1; i <= 18; i++) w.users['temp' + String(i).padStart(2, '0')] = { ...Sys.user('x', { name: 'Temp ' + String(i).padStart(2, '0'), ou: 'Support', groups: ['Support'], locked: true }) }; w.log = [[...['warn', 'Security', 4771, 'spray'], '203.0.113.66']]; }, w => !Object.keys(w.users).some(u => w.users[u].locked), w => { for (const u in w.users) w.users[u].locked = false; }, { ...strict, ps: () => 'Search-ADAccount -LockedOut | Unlock-ADAccount' });
  kind('import', 4, 'ps', null, w => { w.hr = ['lea', 'milo', 'nora', 'otto', 'rita']; }, w => ['lea', 'milo', 'nora', 'otto', 'rita'].every(u => w.users[u] && w.users[u].groups.includes(PEOPLE[u][1])), w => { importAll(w); ['lea', 'milo', 'nora', 'otto', 'rita'].forEach(u => { O.join(w, u, PEOPLE[u][1]); }); }, { ...strict, ps: () => 'Import-Csv C:\\HR\\new.csv | New-ADUser' });
  const importAll = w => { const list = w.hr.slice(); if (w.lan && list.some(u => !w.ou[PEOPLE[u][1]])) return 'ousfirst'; for (const u of list) { const e = O.create(w, u, w.ou[PEOPLE[u][1]] ? PEOPLE[u][1] : 'New'); if (e) return e; w.groups[PEOPLE[u][1]] = w.groups[PEOPLE[u][1]] || { in: [] }; O.join(w, u, PEOPLE[u][1]); } };
  O.import = importAll;

  /* ----- PCs ----- */
  const junk = [{ id: 'updates', gb: 21 }, { id: 'temp', gb: 9 }];
  kind('pcdisk', 1, 'pc', pcOf, (w, p) => { const v = PC(w, p).vol.C; v.used = v.size; v.junk.push(...Sys.clone(junk)); }, (w, p) => free(PC(w, p).vol.C) >= 1, (w, p) => { const v = PC(w, p).vol.C, i = v.junk.findIndex(j => !j.mine); O.clean(w, p.u, 'C', i); });
  kind('hog', 1, 'tm', pcOf, (w, p) => { PC(w, p).hog = p.v || 'PdfHelper.exe'; }, (w, p) => !PC(w, p).hog, (w, p) => O.kill(w, p.u, PC(w, p).hog), { ps: p => `Invoke-Command ${'{PC}'} { Stop-Process -Name ${(p.v || 'PdfHelper.exe').replace('.exe', '')} }` });
  kind('pcsvc', 1, 'svc', pcOf, (w, p) => { Object.assign(PC(w, p).svc.net, { on: false, auto: false, off: true }); }, (w, p) => PC(w, p).svc.net.on && PC(w, p).svc.net.auto, (w, p) => { O.mode(w, p.u, 'net', 'auto'); O.start(w, p.u, 'net'); }, strict);
  kind('trust', 4, 'pc', pcOf, (w, p) => { PC(w, p).trust = false; }, (w, p) => PC(w, p).trust, (w, p) => { PC(w, p).trust = PC(w, p).joined = true; });
  kind('notjoined', 4, 'pc', pcOf, (w, p) => { PC(w, p).joined = PC(w, p).trust = false; }, (w, p) => PC(w, p).joined, (w, p) => { PC(w, p).trust = PC(w, p).joined = true; });
  kind('pcclock', 4, 'pc', pcOf, (w, p) => { PC(w, p).skew = p.n || 60; }, (w, p) => Math.abs(PC(w, p).skew) <= 5, (w, p) => O.sync(w, p.u));
  kind('pcdns', 3, 'pc', pcOf, (w, p) => { PC(w, p).dns = '8.8.8.8'; }, (w, p) => !Sys.PUBLIC.includes(PC(w, p).dns), (w, p) => O.autodns(w, p.u));
  kind('bitlocker', 1, 'ad', p => ({ user: '', comp: p.u }), (w, p) => { PC(w, p).lock = { id: '7F3A2C91', keys: [{ id: '7F8A2C19' }, { id: '7F3A2C91' }, { id: '1F3A2C97' }] }; }, (w, p) => !PC(w, p).lock, (w, p) => { PC(w, p).lock = null; });
  kind('rollback', 1, 'pc', pcOf, (w, p) => { PC(w, p).bad = true; if (w.up) w.up.print.ok = true; }, (w, p) => !PC(w, p).bad, (w, p) => O.rollback(w, p.u));
  kind('decline', 1, 'up', null, w => { w.up.print.ok = true; w.up.print.no = false; }, w => !!w.up.print.no, w => O.decline(w, 'print'), strict);
  kind('isolate', 2, 'pc', pcOf, (w, p) => { PC(w, p).virus = true; }, (w, p) => PC(w, p).cut || !PC(w, p).virus, (w, p) => { if (PC(w, p).virus) O.cut(w, p.u); });
  kind('wipe', 1, 'pc', pcOf, (w, p) => { PC(w, p).virus = true; }, (w, p) => !PC(w, p).virus && !PC(w, p).cut, (w, p) => { O.wipe(w, p.u); O.plug(w, p.u); });

  /* ----- mail and phishing ----- */
  kind('hacked', 4, 'ad', user, (w, p) => { Object.assign(U(w, p), { hacked: true, session: true }); }, (w, p) => !U(w, p).hacked, (w, p) => O.reset(w, p.u), { ...strict, ps: p => [`Set-ADAccountPassword ${p.u} -Reset`, `Set-ADUser ${p.u} -ChangePasswordAtLogon $true`] });
  kind('session', 4, 'cl', user, (w, p) => { U(w, p).session = true; }, (w, p) => !U(w, p).session, (w, p) => O.revoke(w, p.u), strict);
  kind('mailrule', 7, 'cl', user, (w, p) => { U(w, p).rule = true; }, (w, p) => !U(w, p).rule, (w, p) => O.delrule(w, p.u), strict);
  kind('sender', 7, 'cl', null, w => { w.mailblock = false; w.phish = true; }, w => w.mailblock, w => O.blockmail(w), strict);

  /* ----- printing ----- */
  kind('queue', 7, 'pr', null, w => { Object.assign(w.prn, { stuck: 'poster.pdf', jobs: 7 }); }, w => !w.prn.stuck, w => O.dequeue(w));
  kind('paused', 7, 'pr', null, w => { w.prn.paused = true; }, w => !w.prn.paused, w => O.unpause(w));
  kind('driver', 7, 'pr', null, w => { w.prn.driver = 'old'; }, w => w.prn.driver === 'ok', w => O.driver(w));

  /* ----- names and addresses ----- */
  kind('wrongrec', 3, 'dns', null, (w, p) => { w.dns.rec[p.v] = '10.0.0.' + (p.n || 99); }, (w, p) => w.dns.rec[p.v] === target(w, p.v), (w, p) => { w.dns.rec[p.v] = target(w, p.v); }, { ps: p => [`Remove-DnsServerResourceRecord ${ZONE} -RRType A -Name ${p.v} -Force`, addrec(p)] });
  kind('norec', 3, 'dns', null, (w, p) => { delete w.dns.rec[p.v]; }, (w, p) => w.dns.rec[p.v] === target(w, p.v), (w, p) => { w.dns.rec[p.v] = target(w, p.v); }, { ps: addrec });
  const target = (w, name) => (w.srv[{ intranet: 'web1', shop: 'lx1' }[name] || name] || {}).ip;
  kind('nofwd', 3, 'dns', null, w => { w.dns.fwd = '10.0.0.99'; }, w => Sys.PUBLIC.includes(w.dns.fwd), w => { w.dns.fwd = '9.9.9.9'; });
  kind('dhcpauth', 2, 'dhcp', null, w => { w.dhcp.auth = false; }, w => w.dhcp.auth, w => O.authorize(w), { ps: () => 'Add-DhcpServerInDC DC1' });
  kind('dhcpfull', 2, 'dhcp', null, w => { w.dhcp.to = '10.0.0.163'; }, w => Sys.room(w) > w.dhcp.used + 9, w => { w.dhcp.to = '10.0.0.199'; }, { /* the longer range is refused while a server sits in it: repair its address first */ wait: w => Object.values(w.srv).some(s => /^10\.0\.0\.1\d\d$/.test(s.ip)) });
  kind('dhcpdns', 3, 'dhcp', null, (w, p) => { w.dhcp.dns1 = p.v || '8.8.8.8'; w.dhcp.dns2 = ''; }, w => { const s = Sys.byIp(w, w.dhcp.dns1); return !!s && w.srv[s].roles.includes('dns') && !w.srv[s].dead; }, w => { w.dhcp.dns1 = alive(w); });
  const alive = w => w.srv[Object.keys(w.srv).find(s => w.srv[s].roles.includes('dns') && !w.srv[s].dead)].ip;
  kind('gwopt', 2, 'dhcp', null, w => { w.dhcp.gw = '10.0.0.254'; }, w => w.dhcp.gw === Sys.GW, w => { w.dhcp.gw = Sys.GW; });

  /* ----- shares and rights ----- */
  kind('sharegone', 7, 'fs', p => ({ share: p.g }), (w, p) => { w.shares[p.g].on = false; }, (w, p) => w.shares[p.g].on, (w, p) => { w.shares[p.g].on = true; });
  kind('sharero', 6, 'fs', p => ({ share: p.g }), (w, p) => { w.shares[p.g].sp = { Everyone: 'read' }; }, (w, p) => ['modify', 'full'].includes(w.shares[p.g].sp.Everyone) || ['modify', 'full'].includes(w.shares[p.g].sp[p.g]), (w, p) => { w.shares[p.g].sp.Everyone = 'modify'; });
  kind('ntfsmiss', 6, 'fs', p => ({ share: p.g }), (w, p) => { delete w.shares[p.g].np[p.g]; }, (w, p) => ['modify', 'full'].includes(w.shares[p.g].np[p.g]), (w, p) => { w.shares[p.g].np[p.g] = 'modify'; });
  kind('ntfsdeny', 6, 'fs', p => ({ share: dept(p) }), (w, p) => { w.groups.Trainees = { in: [] }; U(w, p).groups.push('Trainees'); w.shares[dept(p)].np.Trainees = 'deny'; }, (w, p) => w.shares[dept(p)].np.Trainees !== 'deny' || !U(w, p).groups.includes('Trainees'), (w, p) => { delete w.shares[dept(p)].np.Trainees; });
  kind('everyone', 6, 'fs', p => ({ share: p.g }), (w, p) => { w.shares[p.g].np.Everyone = 'modify'; }, (w, p) => !w.shares[p.g].np.Everyone, (w, p) => { delete w.shares[p.g].np.Everyone; }, strict);
  kind('lost', 7, 'fs', p => ({ share: p.g }), (w, p) => { Object.assign(w.shares[p.g], { lost: true, vers: [{ at: 'v1', why: 'verlate' }, { at: 'v2', good: true }, { at: 'v3', why: 'verold' }] }); }, (w, p) => !w.shares[p.g].lost, (w, p) => { w.shares[p.g].lost = false; });

  /* ----- group policy ----- */
  const drive = p => 'd' + p.g, good = (w, p) => { const u = Object.keys(w.users).find(x => PEOPLE[x] && PEOPLE[x][1] === p.g && w.users[x].on && w.users[x].ou === p.g && w.users[x].groups.includes(p.g)) , r = u && Sys.rsop(w, u).drive; return !!r && goodPath(w, r[0], p.g); };
  const goodPath = (w, path, g) => { const m = /^\\\\([^\\]+)\\(.+)$/.exec(path); return !!m && ((w.dfs && path.toLowerCase() === `\\\\${Sys.DOM}\\files\\${g}`.toLowerCase()) || (Sys.byName(w, m[1]) === w.shares[g].srv && m[2].toLowerCase() === g.toLowerCase())); };
  const right = (w, g) => '\\\\' + w.srv[w.shares[g].srv].name + '\\' + g;
  kind('gpolink', 5, 'gp', p => ({ ou: p.g }), (w, p) => { w.ou[p.g].links = w.ou[p.g].links.filter(l => l.g !== drive(p)); }, good, (w, p) => O.glink(w, p.g, drive(p)), { ps: p => `New-GPLink -Name "Drive ${p.g}" -Target ${DN(p.g)}` });
  kind('gpooff', 5, 'gp', p => ({ gpo: drive(p) }), (w, p) => { w.gpo[drive(p)].on = false; }, good, (w, p) => { w.gpo[drive(p)].on = true; });
  kind('gpofilter', 5, 'gp', p => ({ gpo: drive(p) }), (w, p) => { w.gpo[drive(p)].filter = p.v || 'HR'; }, good, (w, p) => { w.gpo[drive(p)].filter = '*'; });
  kind('gpopath', 5, 'gp', p => ({ gpo: drive(p) }), (w, p) => { w.gpo[drive(p)].set.drive = '\\\\' + (p.v || 'OLD1') + '\\' + p.g; }, good, (w, p) => { w.gpo[drive(p)].set.drive = right(w, p.g); });
  kind('gpoorder', 5, 'gp', p => ({ ou: p.g }), (w, p) => { w.gpo['o' + p.g] = { name: `Drive ${p.g} (2019)`, on: true, filter: '*', set: { drive: '\\\\OLD1\\' + p.g } }; w.ou[p.g].links.unshift(Sys.link('o' + p.g)); }, good, (w, p) => { w.gpo['o' + p.g].on = false; });
  kind('gpoforced', 5, 'gp', () => ({ ou: 'root' }), w => { w.gpo.test = { name: 'Test drive', on: true, filter: '*', set: { drive: '\\\\FS1\\Test' } }; w.ou.root.links.push(Sys.link('test', { enf: true })); }, w => !w.gpo.test.on || !w.ou.root.links.some(l => l.g === 'test' && l.on), w => { w.gpo.test.on = false; });
  kind('gpoblock', 5, 'gp', p => ({ ou: p.g }), (w, p) => { w.ou[p.g].block = true; }, (w, p) => !w.ou[p.g].block, (w, p) => { w.ou[p.g].block = false; }, strict);
  kind('noprinter', 5, 'gp', () => ({ gpo: 'printers' }), w => { w.gpo.printers.set.printer = 'PR-9'; }, w => w.gpo.printers.set.printer === 'PR-1', w => { w.gpo.printers.set.printer = 'PR-1'; });
  kind('macro', 5, 'gp', () => ({ gpo: 'office' }), w => { w.gpo.office.set.macro = 'allow'; }, w => w.gpo.office.set.macro === 'block', w => { w.gpo.office.set.macro = 'block'; }, strict);
  kind('laps', 5, 'gp', () => ({ gpo: 'office' }), w => { w.gpo.office.set.laps = ''; }, w => w.gpo.office.set.laps === 'on', w => { w.gpo.office.set.laps = 'on'; }, strict);
  kind('pwpolicy', 5, 'gp', () => ({ gpo: 'base' }), w => { w.gpo.base.set.pwlen = '6'; }, w => +w.gpo.base.set.pwlen >= 12, w => { w.gpo.base.set.pwlen = '14'; }, strict);

  /* ----- servers and services ----- */
  kind('srvoff', 7, 'sm', mach, (w, p) => { Object.assign(w.srv[p.m], { on: false, crash: true }); }, (w, p) => w.srv[p.m].on, (w, p) => { O.on(w, p.m); w.srv[p.m].on = true; }, { ps: (p, f) => f.HOST ? `Start-VM ${f.M} -ComputerName ${f.HOST}` : [] });
  kind('svcdown', 7, 'svc', mach, (w, p) => { Object.assign(V(w, p), { on: false, auto: false }); }, (w, p) => V(w, p).on && V(w, p).auto, (w, p) => { Object.assign(V(w, p), { off: false, auto: true, on: true }); }, { ...strict, ps: p => [`Invoke-Command ${machine(p)} { Set-Service ${NAMES[p.s]} -StartupType Automatic }`, `Invoke-Command ${machine(p)} { Start-Service ${NAMES[p.s]} }`] });
  kind('svcpw', 7, 'svc', mach, (w, p) => { Object.assign(V(w, p), { on: false, pwold: true }); }, (w, p) => V(w, p).on, (w, p) => { V(w, p).pwold = false; if (Sys.badAccount(w, V(w, p).acct)) V(w, p).acct = right2(p.s); V(w, p).on = true; });
  const right2 = s => ({ iis: 'svc-web', sql: 'svc-sql', backup: 'svc-backup', sync: 'svc-sync' })[s];
  kind('svcperson', 7, 'svc', mach, (w, p) => { w.users.otto = w.users.otto || Sys.user('otto'); w.users.otto.on = false; w.users.otto.ou = 'Left'; Object.assign(V(w, p), { on: false, acct: 'otto' }); }, (w, p) => V(w, p).on && V(w, p).acct === right2(p.s), (w, p) => { Object.assign(V(w, p), { acct: right2(p.s), pwold: false, on: true }); }, strict);
  kind('volfull', 7, 'disk', mach, (w, p) => { const v = w.srv[p.m].vol[p.d]; v.used = v.size; v.junk.push({ id: 'logs', gb: Math.round(v.size * .3) }, { id: 'data', gb: Math.round(v.size * .5), need: true }); }, (w, p) => { const v = w.srv[p.m].vol[p.d]; return free(v) >= v.size * .1; }, (w, p) => { const v = w.srv[p.m].vol[p.d], i = v.junk.findIndex(j => j.id === 'logs'); if (i >= 0) O.clean(w, p.m, p.d, i); else O.grow(w, p.m, p.d); });
  kind('grow', 7, 'disk', mach, (w, p) => { const v = w.srv[p.m].vol[p.d]; v.used = v.size; v.spare = v.size / 2; v.junk.push({ id: 'data', gb: Math.round(v.size * .8), need: true }); }, (w, p) => { const v = w.srv[p.m].vol[p.d]; return free(v) >= v.size * .1; }, (w, p) => O.grow(w, p.m, p.d));
  kind('raid', 7, 'disk', mach, (w, p) => { w.raid[p.m][p.n || 2] = 'bad'; }, (w, p) => w.raid[p.m].every(d => d === 'ok'), (w, p) => { w.raid[p.m] = w.raid[p.m].map(() => 'ok'); }, strict);
  kind('alert', 7, 'sm', mach, (w, p) => { w.srv[p.m].alert = false; }, (w, p) => w.srv[p.m].alert, (w, p) => { w.srv[p.m].alert = true; }, strict);
  kind('certold', 7, 'ca', null, w => { w.srv.web1.cert = { ok: false, bound: true }; }, w => w.srv.web1.cert.ok, w => { w.srv.web1.cert.ok = true; w.srv.web1.cert.bound = false; });
  kind('certbind', 7, 'ca', null, w => { w.srv.web1.cert.bound = false; }, w => w.srv.web1.cert.bound && w.srv.web1.cert.ok, w => O.bind(w));
  kind('fwport', 7, 'sm', mach, (w, p) => { w.srv[p.m].web = false; }, (w, p) => w.srv[p.m].web, (w, p) => { w.srv[p.m].web = true; });
  kind('fwoff', 2, 'sm', mach, (w, p) => { w.srv[p.m].fw = false; }, (w, p) => w.srv[p.m].fw, (w, p) => { w.srv[p.m].fw = true; }, strict);
  kind('smb1', 6, 'sm', mach, (w, p) => { w.srv[p.m].smb1 = true; }, (w, p) => !w.srv[p.m].smb1, (w, p) => { w.srv[p.m].smb1 = false; }, strict);
  kind('rdpopen', 6, 'sm', mach, (w, p) => { w.srv[p.m].rdp = 'all'; }, (w, p) => w.srv[p.m].rdp === 'admins', (w, p) => { w.srv[p.m].rdp = 'admins'; }, strict);

  /* ----- virtual machines, updates, backup, tasks ----- */
  kind('vmram', 7, 'hv', () => ({ vm: 'web1' }), w => { const x = w.vm.test1, from = w.srv[x.host].vol.V, to = w.srv.hv1.vol.V; if (x.snap) { from.used -= x.snap; x.snap = to.size - to.used; to.used = to.size; /* its checkpoint moves along */ } x.host = 'hv1'; w.srv.web1.on = false; }, w => w.srv.web1.on, w => { if (O.vmove(w, 'test1', 'hv2')) O.off(w, 'test1'); O.on(w, 'web1'); });
  kind('snapshot', 7, 'hv', p => ({ vm: p.m }), (w, p) => { const x = w.vm[p.m], v = w.srv[x.host].vol.V; x.snap = v.size - v.used; v.used = v.size; }, (w, p) => !w.vm[p.m].snap, (w, p) => O.merge(w, p.m));
  kind('vmvlan', 7, 'hv', p => ({ vm: p.m }), (w, p) => { w.vm[p.m].vlan = 20; }, (w, p) => +w.vm[p.m].vlan === 10, (w, p) => { w.vm[p.m].vlan = 10; });
  kind('patches', 7, 'up', null, w => { w.up.dec.ok = false; for (const s in w.srv) w.srv[s].patched = !!w.srv[s].linux; }, w => Object.values(w.srv).every(s => s.patched || s.gone), w => { w.up.dec.ok = true; for (const s in w.srv) w.srv[s].patched = true; }, strict);
  O.patchall = w => { if (!w.up.dec.ok) return 'noapprove'; let left = false; for (const s in w.srv) { if (up(w, s)) w.srv[s].patched = true; else if (!w.srv[s].gone) left = true; } return left ? 'someoff' : undefined; };
  kind('bkfull', 7, 'disk', () => ({ m: 'bk1' }), w => { const v = w.srv.bk1.vol.B; v.used = 3980; v.junk = [{ id: 'bkold', gb: 1400 }, { id: 'bkyear', gb: 800, need: true }]; w.bk.last = 'full'; }, w => free(w.srv.bk1.vol.B) >= 200, w => { const v = w.srv.bk1.vol.B, i = v.junk.findIndex(j => j.id === 'bkold'); if (i >= 0) O.clean(w, 'bk1', 'B', i); }, strict);
  kind('bkrun', 7, 'bk', null, (w, p) => { w.bk.last = w.bk.last === 'ok' ? p.v || 'src' : w.bk.last; }, w => w.bk.last === 'ok', w => { w.bk.last = 'ok'; }, strict);
  kind('bksrc', 7, 'bk', null, (w, p) => { w.bk.src[p.m] = false; }, (w, p) => w.bk.src[p.m], (w, p) => { w.bk.src[p.m] = true; }, strict);
  kind('bkoffline', 7, 'bk', null, w => { w.bk.offline = false; }, w => w.bk.offline, w => { w.bk.offline = true; }, strict);
  kind('bktest', 7, 'bk', null, w => { w.bk.tested = false; }, w => w.bk.tested, w => { w.bk.tested = true; }, strict);
  kind('restore', 7, 'bk', null, (w, p) => { p.v.split(' ').forEach(s => { w.shares[s].enc = true; }); w.bk.sets = [{ at: 'b1', enc: true }, { at: 'b2', clean: false }, { at: 'b3', clean: true, offline: true }]; }, w => !Object.values(w.shares).some(s => s.enc), w => { for (const s in w.shares) w.shares[s].enc = false; });
  kind('taskoff', 7, 'ts', p => ({ task: p.v }), (w, p) => { w.tasks[p.v].on = false; }, (w, p) => w.tasks[p.v].on, (w, p) => O.taskon(w, p.v), strict);
  kind('taskacct', 7, 'ts', p => ({ task: p.v }), (w, p) => { w.users.otto = w.users.otto || Sys.user('otto'); w.users.otto.on = false; w.users.otto.ou = 'Left'; Object.assign(w.tasks[p.v], { acct: 'otto', ok: false }); }, (w, p) => w.tasks[p.v].ok && w.tasks[p.v].acct === 'svc-task', (w, p) => O.taskacct(w, p.v, 'svc-task'), strict);
  kind('eviltask', 7, 'ts', () => ({ task: 'updater' }), w => { w.tasks.updater = { srv: 'fs1', on: true, acct: 'adm-it', ok: true, evil: true }; }, w => !w.tasks.updater, w => { delete w.tasks.updater; }, strict);

  /* ----- several domain controllers, cloud ----- */
  const fresh = w => { if (w.users.ida) w.users.ida.recent = true; };
  kind('replink', 4, 'rp', null, w => { w.repl = false; fresh(w); }, w => w.repl, w => O.replon(w), strict);
  kind('repldns', 4, 'sm', () => ({ m: 'dc2' }), w => { w.srv.dc2.dns1 = '10.0.1.99'; fresh(w); }, w => { const s = Sys.byIp(w, w.srv.dc2.dns1); return !!s && w.srv[s].roles.includes('dns') && !w.srv[s].dead; }, w => { w.srv.dc2.dns1 = alive(w); }, strict);
  kind('repltime', 4, 'rp', null, w => { w.srv.dc2.skew = 22; fresh(w); }, w => Math.abs(w.srv.dc2.skew) <= 5, w => O.dctime(w, 'dc2'), strict);
  kind('timesrc', 4, 'rp', null, w => { w.time = 'cmos'; }, w => w.time === 'ntp', w => O.ntp(w), strict);
  kind('subnet', 4, 'rp', null, w => { w.sites.branch = false; }, w => w.sites.branch, w => O.subnet(w));
  const dead = w => { Object.assign(w.srv.dc1, { on: false, dead: true, crash: true }); };
  kind('fsmo', 4, 'rp', null, dead, w => w.holder === 'dc2', w => { w.holder = 'dc2'; }, { ...strict, ps: () => 'Move-ADDirectoryServerOperationMasterRole DC2 -OperationMasterRole 0,1,2,3,4 -Force' });
  kind('metadata', 4, 'rp', null, dead, w => !!w.srv.dc1.gone, w => O.metadata(w, 'dc1'), strict);
  kind('takedhcp', 2, 'dhcp', null, dead, w => w.dhcp.srv === 'dc2', w => O.takedhcp(w, 'dc2'));
  kind('syncsvc', 4, 'svc', () => ({ m: 'web1' }), w => { Object.assign(w.srv.web1.svc.sync, { on: false, pwold: true }); }, w => w.srv.web1.svc.sync.on, w => { Object.assign(w.srv.web1.svc.sync, { on: true, pwold: false }); });
  kind('scope', 4, 'cl', null, (w, p) => { w.scope[p.g] = false; }, (w, p) => w.scope[p.g], (w, p) => { w.scope[p.g] = true; });
  kind('nolic', 7, 'cl', user, (w, p) => { U(w, p).lic = false; }, (w, p) => U(w, p).lic, (w, p) => { U(w, p).lic = true; });
  kind('nomfa', 4, 'cl', user, (w, p) => { U(w, p).mfa = false; }, (w, p) => U(w, p).mfa, (w, p) => O.mfa(w, p.u), strict);
  kind('legacy', 4, 'cl', null, w => { w.legacy = true; }, w => !w.legacy, w => { w.legacy = false; }, strict);
  kind('spf', 3, 'cl', null, w => { w.spf = false; }, w => w.spf, w => O.spf(w), strict);

  /* ----- the Linux web shop ----- */
  const lx = () => ({});
  kind('lxsvc', 7, 'sh', lx, w => { Object.assign(w.lx, { run: false, boot: false }); }, w => w.lx.run && w.lx.boot, w => { Object.assign(w.lx, { run: true, boot: true }); }, strict);
  kind('lxdisk', 7, 'sh', lx, w => { Object.assign(w.lx, { used: 40, log: 27 }); }, w => w.lx.size - w.lx.used >= 1, w => { w.lx.used -= w.lx.log; w.lx.log = 0; });
  kind('lxperm', 6, 'sh', lx, w => { Object.assign(w.lx, { owner: 'root', mode: '600' }); }, w => w.lx.owner === 'www-data' || +w.lx.mode[2] >= 4, w => { w.lx.owner = 'www-data'; w.lx.mode = '644'; });
  kind('lxcert', 7, 'sh', lx, w => { w.lx.cert = false; }, w => w.lx.cert, w => { w.lx.cert = true; });

  /* ----- a second one of everything ----- */
  kind('ha', 7, 'hv', p => ({ vm: p.m }), (w, p) => { w.vm[p.m].ha = false; }, (w, p) => w.vm[p.m].ha, (w, p) => { w.vm[p.m].ha = true; }, strict);
  kind('spareram', 7, 'hv', () => ({ vm: 'test1' }), w => { w.vm.test1.host = 'hv2'; w.vm.test1.ram = 48; }, w => !w.srv.test1.on || +w.vm.test1.ram <= 32, w => { O.off(w, 'test1'); }, strict);
  kind('partner', 2, 'dhcp', null, w => { w.dhcp.partner = ''; }, w => !!w.dhcp.partner, w => O.partner(w, 'dc2'), strict);
  kind('dns2', 3, 'dhcp', null, w => { w.dhcp.dns2 = ''; }, w => { const s = Sys.byIp(w, w.dhcp.dns2); return !!s && w.srv[s].roles.includes('dns'); }, w => { w.dhcp.dns2 = w.srv.dc2.ip; }, strict);
  kind('dfs', 7, 'fs', null, () => {}, w => !!w.dfs && Object.values(w.shares).every(s => s.also) && Object.values(w.gpo).every(g => !g.set.drive || g.set.drive.toLowerCase().includes(Sys.DOM)), w => O.dfsall(w, 'fs2'), strict);
  kind('role2', 7, 'sm', mach, (w, p) => { w.srv[p.m].roles = w.srv[p.m].roles.filter(r => r !== p.v); }, (w, p) => w.srv[p.m].roles.includes(p.v), (w, p) => { O.role(w, p.m, p.v); }, strict);
  kind('promote', 4, 'sm', mach, (w, p) => { Object.assign(w.srv[p.m], { roles: [], svc: {}, bare: undefined }); }, (w, p) => Sys.isDc(w, p.m), (w, p) => { if (!w.srv[p.m].roles.includes('ad')) O.role(w, p.m, 'ad'); if (/^WIN-/.test(w.srv[p.m].name)) O.rename(w, p.m, p.m); if (!w.srv[p.m].ip) Sys.set(w, `srv|${p.m}|ip`, '10.0.0.10'); O.promote(w, p.m); }, strict);

  /* ----- more faults for the levels 1 to 100 ----- */
  kind('pcoff', 1, 'pc', pcOf, (w, p) => { PC(w, p).on = false; }, (w, p) => PC(w, p).on, (w, p) => { if (O.wake(w, p.u)) O.hwstart(w, p.u); });
  kind('unplugged', 2, 'pc', pcOf, (w, p) => { PC(w, p).cut = true; }, (w, p) => !PC(w, p).cut, (w, p) => O.plug(w, p.u));
  kind('pcspool', 1, 'svc', pcOf, (w, p) => { Object.assign(PC(w, p).svc.spool, { on: false, auto: false, off: true }); }, (w, p) => PC(w, p).svc.spool.on && PC(w, p).svc.spool.auto, (w, p) => { O.mode(w, p.u, 'spool', 'auto'); O.start(w, p.u, 'spool'); }, strict);
  kind('avoff', 1, 'svc', pcOf, (w, p) => { Object.assign(PC(w, p).svc.av, { on: false, auto: false, off: true }); }, (w, p) => PC(w, p).svc.av.on && PC(w, p).svc.av.auto, (w, p) => { O.mode(w, p.u, 'av', 'auto'); O.start(w, p.u, 'av'); }, strict);
  kind('hours', 4, 'ad', user, (w, p) => { U(w, p).hours = 'morning'; }, (w, p) => !U(w, p).hours, (w, p) => O.hours(w, p.u));
  kind('guest', 4, 'ad', () => ({ user: 'guest' }), w => { w.users.guest = Sys.user('guest', { name: 'Guest', groups: [], last: 2 }); }, w => !w.users.guest.on || !!w.users.guest.deleted, w => O.disable(w, 'guest'), { ...strict, ps: () => 'Disable-ADAccount guest' });
  kind('nestadmin', 6, 'ad', p => ({ group: p.g }), (w, p) => { w.groups[p.g].in.push('Domain Admins'); }, (w, p) => !w.groups[p.g].in.includes('Domain Admins'), (w, p) => O.unnest(w, p.g, 'Domain Admins'), strict);
  kind('krbtgt', 4, 'ad', () => ({ ou: 'root' }), w => { w.krb = 0; }, w => w.krb >= 2, w => { O.krbtgt(w); O.krbtgt(w); }, strict);
  kind('rootlink', 5, 'gp', () => ({ ou: 'root' }), (w, p) => { w.ou.root.links = w.ou.root.links.filter(l => l.g !== p.v); }, (w, p) => w.ou.root.links.some(l => l.g === p.v && l.on), (w, p) => { const l = w.ou.root.links.find(x => x.g === p.v); if (l) l.on = true; else O.glink(w, 'root', p.v); }, strict);
  kind('officeoff', 5, 'gp', () => ({ gpo: 'office' }), w => { w.gpo.office.on = false; }, w => w.gpo.office.on, w => { w.gpo.office.on = true; }, strict);
  kind('lockout', 5, 'gp', () => ({ gpo: 'office' }), (w, p) => { w.gpo.office.set.lock = p.v || '0'; }, w => +w.gpo.office.set.lock >= 5 && +w.gpo.office.set.lock <= 20, w => { w.gpo.office.set.lock = '10'; }, strict);
  kind('prnport', 7, 'pr', null, w => { w.prn.ip = '10.0.0.77'; }, w => w.prn.ip === Sys.PRN, w => { w.prn.ip = Sys.PRN; });
  kind('srvhog', 7, 'tm', mach, (w, p) => { w.srv[p.m].hog = p.v || 'IndexHelper.exe'; }, (w, p) => !w.srv[p.m].hog, (w, p) => { w.srv[p.m].hog = ''; }, { ps: p => `Invoke-Command ${machine(p)} { Stop-Process -Name ${(p.v || 'IndexHelper.exe').replace('.exe', '')} }` });
  kind('svclock', 7, 'svc', mach, (w, p) => { w.users[right2(p.s)].locked = true; V(w, p).on = false; }, (w, p) => V(w, p).on && !w.users[right2(p.s)].locked, (w, p) => { O.unlock(w, right2(p.s)); V(w, p).on = true; }, { ...strict, ps: p => [`Unlock-ADAccount ${right2(p.s)}`, `Invoke-Command ${machine(p)} { Start-Service ${NAMES[p.s]} }`] });
  const FIXED = { fs1: '10.0.0.20', web1: '10.0.0.30', sql1: '10.0.0.31' };
  kind('srvip', 2, 'sm', mach, (w, p) => { w.srv[p.m].ip = '10.0.0.' + (p.n || 130); }, (w, p) => w.srv[p.m].ip === FIXED[p.m] && w.dns.rec[p.m] === FIXED[p.m], (w, p) => { w.srv[p.m].ip = w.dns.rec[p.m] = FIXED[p.m]; if (p.m === 'web1') w.dns.rec.intranet = FIXED.web1; }, strict);
  kind('vmtiny', 7, 'hv', p => ({ vm: p.m }), (w, p) => { w.vm[p.m].ram = '8'; }, (w, p) => +w.vm[p.m].ram >= 32 && w.srv[p.m].on, (w, p) => { w.vm[p.m].ram = '32'; w.srv[p.m].on = true; });
  kind('bkoff', 7, 'bk', null, w => { w.bk.on = false; }, w => w.bk.on, w => { w.bk.on = true; }, strict);
  kind('mailfull', 7, 'cl', user, (w, p) => { U(w, p).mbox = 'full'; }, (w, p) => !U(w, p).mbox, (w, p) => O.archive(w, p.u));
  kind('lxport', 2, 'sh', () => ({}), w => { w.lx.fw = false; }, w => w.lx.fw, w => { w.lx.fw = true; }, strict);
  kind('lxconf', 7, 'sh', () => ({}), w => { Object.assign(w.lx, { conf: false, run: false }); }, w => w.lx.conf && w.lx.run, w => { Object.assign(w.lx, { conf: true, run: true }); }, strict);
  kind('lxupd', 7, 'sh', () => ({}), w => { w.lx.upd = false; }, w => w.lx.upd === true, w => { w.lx.upd = true; }, strict);
  kind('lxroot', 6, 'sh', () => ({}), w => { w.lx.root = 'yes'; }, w => w.lx.root === 'no', w => { w.lx.root = 'no'; }, strict);

  /* ----- a domain from nothing ----- */
  const none = () => {}, STAFF = ['anna', 'ben', 'eva', 'finn'], TEAMS = ['Sales', 'Support'];
  kind('b_name', 1, 'sm', mach, none, w => w.srv.dc1.name === 'DC1', w => { w.srv.dc1.name = 'DC1'; }, strict);
  kind('b_ip', 2, 'sm', mach, none, w => w.srv.dc1.ip === '10.0.0.10', w => Sys.set(w, 'srv|dc1|ip', '10.0.0.10'), strict);
  kind('b_domain', 4, 'sm', mach, none, w => w.dom, w => { if (!w.srv.dc1.roles.includes('ad')) O.role(w, 'dc1', 'ad'); O.promote(w, 'dc1'); }, strict);
  kind('b_dhcp', 2, 'dhcp', null, none, w => w.srv.dc1.roles.includes('dhcp') && Sys.dhcp(w) === 'ok' && w.dhcp.gw === Sys.GW && w.dhcp.dns1 === '10.0.0.10', w => { O.role(w, 'dc1', 'dhcp'); Object.assign(w.dhcp, { srv: 'dc1', auth: true, from: '10.0.0.100', to: '10.0.0.199', gw: Sys.GW, dns1: '10.0.0.10' }); if (!w.srv.dc1.svc.dhcp) w.srv.dc1.svc.dhcp = { on: true, auto: true }; });
  kind('b_ous', 5, 'ad', () => ({ ou: 'root' }), none, w => TEAMS.every(t => w.ou[t]), w => TEAMS.forEach(t => { if (!w.ou[t]) O.unit(w, t); }), strict);
  kind('b_users', 4, 'ad', () => ({ ou: 'New' }), none, w => STAFF.every(u => w.users[u] && w.users[u].groups.includes(PEOPLE[u][1]) && w.users[u].ou === PEOPLE[u][1]), w => { if (!w.dom || !TEAMS.every(t => w.ou[t])) return; STAFF.forEach(u => { if (!w.users[u]) w.users[u] = Sys.user(u); w.users[u].ou = PEOPLE[u][1]; w.groups[PEOPLE[u][1]] = w.groups[PEOPLE[u][1]] || { in: [] }; O.join(w, u, PEOPLE[u][1]); }); w.hr = []; });
  kind('b_shares', 6, 'fs', null, none, w => TEAMS.every(t => w.shares[t] && w.shares[t].on && ['modify', 'full'].includes(w.shares[t].np[t])), w => TEAMS.forEach(t => { if (!w.shares[t]) Sys.share(w, t, 'fs1'); w.shares[t].on = true; w.shares[t].np[t] = 'modify'; }));
  kind('b_gpo', 5, 'gp', () => ({ ou: 'Sales' }), none, w => TEAMS.every(t => w.ou[t] && w.ou[t].links.some(l => l.on && w.gpo[l.g] && w.gpo[l.g].on && (w.gpo[l.g].set.drive || '').toLowerCase() === `\\\\fs1\\${t}`.toLowerCase())), w => TEAMS.forEach(t => { if (!w.ou[t]) return; const id = 'd' + t; w.gpo[id] = { name: 'Drive ' + t, on: true, filter: '*', set: { drive: '\\\\FS1\\' + t } }; if (!w.ou[t].links.some(l => l.g === id)) w.ou[t].links.unshift(Sys.link(id)); }));
  kind('b_join', 4, 'pc', () => ({ m: 'anna' }), none, w => STAFF.every(u => w.pcs[u].joined), w => STAFF.forEach(u => { w.pcs[u].joined = w.pcs[u].trust = true; }));

  /* ----- inside the PC: the rules are in hw.js. Nobody phones about more memory, and a PC that is still in pieces has no user yet ----- */
  for (const k in HW.FAULT) kind(k, 1, 'hw', pcOf, (w, p) => HW.breaks(w, k, p), (w, p) => HW.done(w, k, p), (w, p) => HW.repair(w, k, p), /^hb|more$|card$|data$/.test(k) ? strict : {});

  /* ----- Microsoft 365: the rules and the faults are in ms.js ----- */
  for (const k in MS.KIND) { const [stage, , make, done, solve, quiet] = MS.KIND[k]; kind(k, stage, 'ms', p => MS.ui(k, p, p.g || (p.u && dept(p))), make, done, solve, quiet ? strict : {}); }

  const Kinds = { K, dept, target, NAMES, machine };
  if (node) module.exports = Kinds; else root.Kinds = Kinds;
})(typeof globalThis !== 'undefined' ? globalThis : this);
