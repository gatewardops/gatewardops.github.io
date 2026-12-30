/* The administrator's tools for all company levels: Server Manager, Active Directory, Group Policy, DNS, DHCP and so on.
   Each tool draws the state. data-op runs an operation of sys.js, data-cfg stores one field, data-pick runs an operation with the chosen value,
   data-ui opens something inside a tool. o = { t: texts, w: world, L: level, ui: what is open } */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, Net = node ? require('./net.js') : root.Net, Sys = node ? require('./sys.js') : root.Sys, HW = node ? require('./hw.js') : root.HW, View = node ? require('./hw-view.js') : root.HwView, Cloud = node ? require('./ms-view.js') : root.MsView, Win = node ? require('./win.js') : root.Win, { free, up, SERVICE, PEOPLE, RIGHTS } = Sys;
  const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), read = (w, path) => path.split('|').reduce((x, k) => x && x[k], w);
  let B, E, w, ui, L, S;
  /* ----- parts ----- */
  const btn = (label, op, cls, off) => `<button type="button" data-op="${esc(op)}" class="${cls || ''}"${off ? ' disabled' : ''}>${label}</button>`;
  const nav = (label, to, on, extra, ic) => `<button type="button" data-ui="${esc(to)}" aria-pressed="${!!on}">${ic ? Win.icon(ic, 17) : ''}${label}${extra ? ` <i>${extra}</i>` : ''}</button>`;
  const inp = (label, path, text) => `<label class="f"><span>${label}</span><input data-cfg="${esc(path)}" value="${esc(read(w, path))}" ${text ? '' : 'inputmode="decimal"'} autocomplete="off" autocapitalize="off" spellcheck="false"></label>`;
  const opts = (list, now) => list.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(now) ? 'selected' : ''}>${esc(t)}</option>`).join('');
  const sel = (label, path, list) => `<label class="f"><span>${label}</span><select data-cfg="${esc(path)}">${opts(list, read(w, path))}</select></label>`;
  const pick = (label, op, list, now, bare) => list.length ? `<label class="f${bare ? ' bare' : ''}"><span${bare ? ' class="sr"' : ''}>${label}</span><select data-pick="${esc(op)}">${now === undefined ? `<option value="" selected>${B.choose}</option>` : ''}${opts(list, now)}</select></label>` : '';
  const tick = (label, path) => `<label class="pick"><input type="checkbox" data-cfg="${esc(path)}" ${read(w, path) ? 'checked' : ''}>${label}</label>`;
  const facts = list => `<dl class="facts">${list.filter(Boolean).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
  const good = (ok, a, b) => `<b class="${ok ? 'free' : 'shut'}">${ok ? a : b}</b>`, sec = (title, body, sub) => `<section class="sec"><h4>${title}</h4>${sub ? `<p class="dim">${sub}</p>` : ''}${body}</section>`, row = (...x) => `<div class="row">${x.join('')}</div>`, note = (t, cls) => `<p class="note ${cls || ''}">${t}</p>`;
  const lines = list => `<ul class="fw">${list.join('')}</ul>`, li = (text, state, ...b) => `<li><span>${text}</span>${state || '<b></b>'}<span class="btns">${b.join('')}</span></li>`;
  const split = (tree, body) => `<div class="split"><div class="tree" role="group">${tree}</div><div class="obj">${body}</div></div>`, form = (op, fields, label) => `<form class="mini" data-form="op" data-run="${esc(op)}">${fields}<button class="main">${label}</button></form>`;
  const ask = (label, name, list) => `<label class="f"><span>${label}</span>${list ? `<select name="a">${opts(list, name)}</select>` : `<input name="a" value="${esc(name || '')}" autocomplete="off" autocapitalize="off" spellcheck="false">`}</label>`;
  /* a list as in the right half of a console, the way to it, and a window with the properties of one object */
  const list = (rows, ...more) => `<table class="list"><tr>${[B.name, ...more].map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr${/aria-pressed="true"/.test(r[0]) ? ' class="picked"' : ''}>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
  const way = (...x) => `<p class="way">${x.filter(Boolean).join(' › ')}</p>`, props = (name, body, back) => Win.win('', B.props(name), `<div class="sheets">${body}</div>`, { shut: B.close, dialog: true, go: back, cls: 'dlg' }), named = (ic, x) => `<span class="named">${Win.icon(ic, 17)}<span>${x}</span></span>`;
  const servers = f => Object.keys(w.srv).filter(s => !w.srv[s].gone && !w.srv[s].linux && (!f || f(w.srv[s], s))), pcs = () => Object.keys(w.pcs), box = m => w.srv[m] || w.pcs[m];
  const label = m => w.srv[m] ? w.srv[m].name : `${w.pcs[m].name}, ${PEOPLE[m][0]}`;
  /* Which machine a tool looks at */
  function machine(list) { const m = list.includes(ui.m) ? ui.m : list[0]; return [m, `<label class="f"><span>${B.machine}</span><select data-go="m">${opts(list.map(x => [x, label(x)]), m)}</select></label>`]; }
  const bar = (used, size, unit) => { const p = Math.min(100, Math.round(used / size * 100)); return `<div class="meter${p >= 95 ? ' high' : ''}"><i style="width:${p}%"></i></div><small>${B.used(used, size)} ${unit || 'GB'}</small>`; };
  /* A PC whose hardware doesn't let it start answers no tool. (A PC that is only switched off keeps its old view) */
  const dead = m => !!w.pcs[m] && !!w.pcs[m].hw && !Sys.awake(w, m);
  const nodom = () => note(B.nodom, 'bad'), title = u => esc(w.users[u].name), names = () => Object.keys(w.users), groups = () => Object.keys(w.groups).map(g => [g, g]), hosts = () => servers(s => s.roles.includes('hv'));

  /* ----- the tools ----- */
  /* The project with two sides: the servers are part of a real network, see project-ad.js */
  const real = () => !!w.lan, span = z => { const n = w.lan.nets[z]; return n && n.ip && n.mask ? `${Net.text((Net.num(n.ip) & Net.num(n.mask)) >>> 0)} /${Net.bits(n.mask)}` : ''; };
  const TOOL = {
    ms() { return Cloud.html({ btn, nav, pick, facts, sec, row, note, lines, li, good, bar, esc, opts }, w, ui, L, E); },
    sm() {
      const m = ui.m && w.srv[ui.m] && !w.srv[ui.m].linux ? ui.m : servers()[0], s = w.srv[m];
      const tree = servers().map(x => { const n = Sys.events(w, x).filter(e => e.src !== 'Security' && (e.l !== 'info' || e.key === 'svcoff')).length; return nav(w.srv[x].name, 'm|' + x, x === m, !up(w, x) ? B.off : n ? '! ' + n : '', 'srv'); }).join('');
      if (real() && !w.lan.here) return note(E.two.nosrv, 'bad');
      const v = w.vm && w.vm[m], fresh = s.bare && s.roles.includes('ad');
      return split(tree, `<h3>${esc(s.name)}</h3>${facts([[B.state, good(up(w, m), B.on, s.on ? B.noanswer : B.off)], [B.roles, s.roles.map(r => B.role[r]).join(', ') || B.none], v && [B.runson, w.srv[v.host].name], [B.domain, s.joined ? Sys.DOM : B.nodomain]])}` +
        row(s.on ? btn(B.restart, 'restart|' + m) + btn(B.shutdown, 'off|' + m) : btn(B.poweron, 'on|' + m, 'main'), `<button type="button" data-tool="ev" data-ui="m|${m}">${E.tool.ev[0]}</button>`) +
        sec(B.address, (w.bare ? form('rename|' + m, ask(B.name, s.name), B.rename) : '') + `<div class="fs">${inp(B.ip, `srv|${m}|ip`)}${real() ? inp(E.two.mask, `srv|${m}|mask`) + inp(B.gw, `srv|${m}|gw`) : ''}${inp(B.dns1, `srv|${m}|dns1`)}</div>`) +
        (real() && !s.joined ? sec(B.domain, row(btn(B.joindom, 'joinsrv|' + m, s.roles.includes('ad') ? '' : 'main')), E.two.joinSub) : '') +
        sec(B.rolesHead, pick(B.addrole, 'role|' + m, (real() ? ['ad', 'dns', 'dhcp', 'files'] : ['ad', 'dns', 'dhcp', 'files', 'print', 'iis']).filter(r => !s.roles.includes(r)).map(r => [r, B.role[r]])) + (fresh ? note(B.promoteSub) + row(btn(B.promote, 'promote|' + m, 'main')) : '')) +
        sec(B.security, `<div class="ticks">${tick(B.fw, `srv|${m}|fw`)}${real() ? '' : tick(B.port443, `srv|${m}|web`)}${tick(B.smb1, `srv|${m}|smb1`)}${s.alert === undefined ? '' : tick(B.alert, `srv|${m}|alert`)}</div>${sel(B.rdp, `srv|${m}|rdp`, [['admins', B.rdpAdmins], ['all', B.rdpAll]])}`));
    },
    ad() {
      if (!w.dom) return nodom();
      const special = ['groups', 'pcs', 'bin'], dead = names().filter(u => w.users[u].deleted), one = ui.user && w.users[ui.user] && !w.users[ui.user].deleted ? ui.user : '', ou = ui.group ? 'groups' : ui.comp ? 'pcs' : one ? w.users[one].ou : w.ou[ui.ou] || special.includes(ui.ou) ? ui.ou : 'root';
      const live = o => names().filter(u => w.users[u].ou === o && !w.users[u].deleted), to = x => `ou|${x};user|;group|;comp|`;
      const tree = Object.keys(w.ou).map(x => nav(x === 'root' ? Sys.DOM : x, to(x), ou === x, x === 'root' ? '' : live(x).length, x === 'root' ? 'srv' : 'folder')).join('') + nav(B.groups, to('groups'), ou === 'groups', '', 'folder') + nav(B.computers, to('pcs'), ou === 'pcs', '', 'folder') + nav(B.bin, to('bin'), ou === 'bin', dead.length || '', 'folder');
      const people = o => live(o).length ? list(live(o).map(u => [nav(title(u), 'user|' + u, u === one, '', w.users[u].on ? 'user' : 'off'), B.type.user, w.users[u].on ? '' : `<b class="shut">${B.disabled}</b>`]), B.typ, B.state) : note(B.empty);
      let body = '';
      if (one) {
        const U = w.users[one], state = U.on ? U.locked ? B.locked : U.expired ? B.expired : B.active : B.disabled;
        body = `<div class="under">${people(ou)}</div>` + props(title(one), `${facts([[B.login, one], [B.state, good(U.on && !U.locked && !U.expired, state, state)], U.pw === 'bad' && [B.attempts, '4'], [B.last, B.days(U.last)], U.hours && [B.hours, `<b class="shut">${B.morning}</b>`], U.service && [B.kind, B.service]])}` +
          row(btn(B.unlock, 'unlock|' + one, U.locked ? 'main' : ''), btn(B.resetpw, 'reset|' + one), U.on ? btn(B.disable, 'disable|' + one) : btn(B.enable, 'enable|' + one, 'main'), U.expired ? btn(B.extend, 'extend|' + one, 'main') : '', U.hours ? btn(B.allhours, 'hours|' + one, 'main') : '', btn(B.remove, 'remove|' + one)) + tick(B.forever, `users|${one}|forever`) +
          sec(B.memberof, lines(U.groups.map(g => li(named('group', esc(g)), '', btn(B.take, `leave|${one}|${g}`)))) + pick(B.addgroup, 'join|' + one, groups().filter(([g]) => !U.groups.includes(g)))) + sec(B.place, pick(B.moveto, 'move|' + one, Object.keys(w.ou).filter(x => x !== 'root').map(x => [x, x]), U.ou)), 'user|');
      } else if (ou === 'groups') {
        const g = w.groups[ui.group] ? ui.group : '', all = Object.keys(w.groups).map(x => nav(esc(x), 'group|' + x, x === g, '', 'group')).join('');
        body = `<div class="chips icons">${all}</div>`;
        if (g) body += props(esc(g), sec(B.members, lines([...names().filter(u => w.users[u].groups.includes(g) && !w.users[u].deleted).slice(0, 12).map(u => li(nav(title(u), `user|${u};group|`, false, '', w.users[u].on ? 'user' : 'off'))), ...Object.keys(w.groups).filter(x => w.groups[x].in.includes(g)).map(x => li(named('group', `${esc(x)} (${B.group})`), '', btn(B.take, `unnest|${x}|${g}`)))])) + sec(B.memberof, lines(w.groups[g].in.map(x => li(named('group', esc(x)), '', btn(B.take, `unnest|${g}|${x}`)))) + pick(B.addgroup, 'nest|' + g, groups().filter(([x]) => x !== g && !w.groups[g].in.includes(x)))), 'group|');
        body += form('group', ask(B.newgroup, ''), B.create);
      } else if (ou === 'pcs') {
        const c = w.pcs[ui.comp] ? ui.comp : '', p = w.pcs[c]; body = `<div class="chips icons">${pcs().map(x => nav(w.pcs[x].name, 'comp|' + x, x === c, '', 'pc')).join('')}</div>`;
        if (c) body += props(label(c), `${facts([[B.account, good(p.acct, B.active, B.disabled)], [B.domain, p.joined ? Sys.DOM : B.nodomain]])}` + (p.acct ? '' : row(btn(B.enable, 'compon|' + c, 'main'))) + (p.lock ? sec(B.blkeys, lines(p.lock.keys.map((k, i) => li(`${B.keyid} <code>${k.id}</code>`, '', btn(B.usekey, `key|${c}|${i}`)))), B.blSub) : ''), 'comp|');
      } else if (ou === 'bin') body = `<h3>${B.bin}</h3><p class="dim">${B.binSub}</p>` + (dead.length ? lines(dead.map(u => li(named('off', `${title(u)}, ${esc(w.users[u].ou)}`), '', btn(B.restore, 'revive|' + u, 'main')))) : note(B.empty));
      else {
        body = `<h3>${ou === 'root' ? Sys.DOM : esc(ou)}</h3>`;
        if (ou === 'root') body += (w.bare ? form('unit', ask(B.newou, ''), B.create) : '') + sec(B.delegate, w.deleg ? note(B.delegated, 'ok') : row(btn(B.delegateBtn, 'delegate')), B.delegateSub) + (w.krb === undefined ? '' : sec(B.krb, w.krb > 1 ? note(B.krbok, 'ok') : note(B.krbn(w.krb), 'bad') + row(btn(B.krbBtn, 'krbtgt')), B.krbSub));
        else body += people(ou);
        if (w.hr.length && ou !== 'root') body += sec(B.newuser, form(`create`, ask(B.fromhr, w.hr[0], w.hr.map(u => [u, PEOPLE[u][0]])) + `<input type="hidden" name="b" value="${esc(ou)}">`, B.create), B.newuserSub(esc(ou))) + (w.hr.length > 3 ? row(btn(B.importcsv, 'import')) : '');
      }
      return split(tree, body);
    },
    gp() {
      if (!w.dom) return nodom();
      const g = w.gpo[ui.gpo] ? ui.gpo : '', c = g ? '' : w.ou[ui.ou] ? ui.ou : 'root';
      const tree = `<b class="cap">${B.containers}</b>` + Object.keys(w.ou).map(x => nav(x === 'root' ? Sys.DOM : x, `ou|${x};gpo|`, x === c, '', x === 'root' ? 'srv' : 'folder')).join('') + `<b class="cap">${B.policies}</b>` + Object.keys(w.gpo).map(x => nav(esc(w.gpo[x].name), 'gpo|' + x, x === g, '', 'scroll')).join('');
      const who = w.users[ui.who] ? ui.who : L.pcs.find(u => w.users[u]) || 'adm-it', R = Sys.rsop(w, who);
      const result = sec(B.result, `<label class="f"><span>${B.person}</span><select data-go="who">${opts(names().filter(u => w.pcs[u]).map(u => [u, w.users[u].name]), who)}</select></label>` + (Object.keys(R).length ? facts(Object.keys(R).map(k => [B.set[k], `${esc(B.val[R[k][0]] || R[k][0])} <small>${esc(w.gpo[R[k][1]].name)}</small>`])) : note(B.none)), B.resultSub);
      if (g) {
        const G = w.gpo[g], at = Object.keys(w.ou).filter(x => w.ou[x].links.some(l => l.g === g)).map(x => x === 'root' ? Sys.DOM : x), field = k => k === 'macro' ? sel(B.set[k], `gpo|${g}|set|${k}`, [['block', B.val.block], ['allow', B.val.allow]]) : k === 'laps' ? sel(B.set[k], `gpo|${g}|set|${k}`, [['on', B.val.on], ['', B.val.off]]) : inp(B.set[k], `gpo|${g}|set|${k}`, !['pwlen', 'lock'].includes(k));
        return split(tree, `<h3>${esc(G.name)}</h3>${facts([[B.linkedto, at.join(', ') || B.nowhere]])}${tick(B.polon, `gpo|${g}|on`)}${sel(B.filter, `gpo|${g}|filter`, [['*', B.everyoneF], ...groups()])}` + sec(B.settings, `<div class="fs one">${Object.keys(G.set).map(field).join('')}</div>`) + result);
      }
      const O = w.ou[c], links = O.links.map((l, i) => `<li class="gl"><span><b>${i + 1}</b> ${nav(esc(w.gpo[l.g].name), 'gpo|' + l.g, false, '', 'scroll')}</span><span class="btns">${tick(B.on1, `ou|${c}|links|${i}|on`)}${tick(B.enforced, `ou|${c}|links|${i}|enf`)}<button type="button" class="sq" data-op="gmove|${c}|${i}|-1" aria-label="${B.up}" ${i ? '' : 'disabled'}>↑</button><button type="button" class="sq" data-op="gmove|${c}|${i}|1" aria-label="${B.down}" ${i < O.links.length - 1 ? '' : 'disabled'}>↓</button>${btn(B.unlink, `gunlink|${c}|${i}`)}</span></li>`);
      return split(tree, `<h3>${c === 'root' ? Sys.DOM : esc(c)}</h3>` + sec(B.links, (links.length ? lines(links) : note(B.nolinks)) + pick(B.addlink, 'glink|' + c, Object.keys(w.gpo).filter(x => !O.links.some(l => l.g === x)).map(x => [x, w.gpo[x].name])), B.linksSub) + (c === 'root' ? '' : tick(B.block, `ou|${c}|block`)) + sec(B.newpol, form('gnew', ask(B.name, ''), B.create)) + result);
    },
    dns() {
      if (!w.dom) return nodom();
      const names = Object.keys(w.dns.rec).sort();
      const at = servers(s => s.roles.includes('dns'))[0];
      return way('DNS', at && w.srv[at].name, B.zones, Sys.DOM) + sec(B.zone, `<table class="plain-t recs"><tr><th>${B.name}</th><th class="typ">${B.typ}</th><th>${B.ip}</th><th></th></tr>${names.map(n => `<tr><td>${named('page', esc(n))}</td><td class="typ">Host (A)</td><td><input aria-label="${esc(n)}" data-cfg="dns|rec|${esc(n)}|ip" value="${esc(w.dns.rec[n])}" autocomplete="off" spellcheck="false"></td><td>${btn(B.remove, 'unrecord|' + n)}</td></tr>`).join('')}</table>`, B.zoneSub) +
        sec(B.newrec, `<form class="mini two" data-form="op" data-run="record"><label class="f"><span>${B.name}</span><input name="a" autocomplete="off" autocapitalize="off" spellcheck="false"></label><label class="f"><span>${B.ip}</span><input name="b" inputmode="decimal" autocomplete="off"></label><button class="main">${B.create}</button></form>`) + sec(B.fwd, `<div class="fs">${inp(B.fwdIp, 'dns|fwd')}</div>`, B.fwdSub);
    },
    dhcp() {
      const d = w.dhcp, s = w.srv[d.srv]; if (!s) return note(B.nodhcp, 'bad');
      if (real()) return way('DHCP', s.name, 'IPv4') + facts([[B.server, s.name], [B.state, good(Sys.runs(w, d.srv, 'dhcp'), B.running, B.noanswer)], [B.auth, good(d.auth, B.yes, B.no)]]) + (d.auth ? '' : row(btn(B.authorize, 'authorize', 'main'))) + `<p class="dim">${E.two.scopeSub}</p>` +
        Object.keys(d.scopes).map(z => { const at = `dhcp|scopes|${z}|`; return sec(`${E.two.scope} ${E.dept(L.full.TEAMS[z])}`, tick(E.two.active, at + 'on') + `<div class="fs">${inp(B.from, at + 'from')}${inp(B.to, at + 'to')}${inp(B.gw, at + 'gw')}${inp(B.dnsA, at + 'dns1')}</div>`, span(z) ? E.two.inNet(span(z)) : E.two.noNet); }).join('');
      const dcs = Sys.dcs(w).filter(x => x !== d.srv);
      return way('DHCP', s.name, 'IPv4', B.scopeN) + facts([[B.server, s.name], [B.state, good(Sys.runs(w, d.srv, 'dhcp'), B.running, B.noanswer)], [B.auth, good(d.auth, B.yes, B.no)], [B.leases, B.leasesOf(Math.min(d.used, Sys.room(w)), Sys.room(w))]]) + (d.auth ? '' : row(btn(B.authorize, 'authorize', 'main'))) +
        sec(B.scope, `<div class="fs">${inp(B.from, 'dhcp|from')}${inp(B.to, 'dhcp|to')}</div>`) + sec(B.options, `<div class="fs">${inp(B.gw, 'dhcp|gw')}${inp(B.dnsA, 'dhcp|dns1')}${inp(B.dnsB, 'dhcp|dns2')}</div>`, B.optionsSub) +
        (dcs.length ? sec(B.failover, facts([[B.partner, d.partner ? w.srv[d.partner].name : B.none]]) + pick(B.addpartner, 'partner', dcs.map(x => [x, w.srv[x].name])) + pick(B.takedhcp, 'takedhcp', dcs.map(x => [x, w.srv[x].name])), B.failoverSub) : '');
    },
    fs() {
      const n = w.shares[ui.share] ? ui.share : Object.keys(w.shares)[0], s = w.shares[n], files = servers(x => x.roles.includes('files')).map(x => [x, w.srv[x].name]);
      const make = w.bare ? sec(B.newshare, `<form class="mini two" data-form="op" data-run="publish">${ask(B.name, '')}<label class="f"><span>${B.server}</span><select name="b">${opts(files)}</select></label><button class="main">${B.create}</button></form>`) : '';
      if (!s) return note(B.noshares) + make;
      const rights = (l, head, sub) => sec(head, lines(Object.keys(s[l]).map(g => li(named('group', esc(g)), '', pick(g, `grant|${n}|${l}|${g}`, ['none', 'read', 'modify', 'full', 'deny'].map(r => [r, l === 'sp' && r === 'modify' ? B.right.change : B.right[r]]), s[l][g], true)))) + pick(B.addgroup, `grantnew|${n}|${l}`, [['Everyone', 'Everyone'], ...groups()].filter(([g]) => !s[l][g])), sub);
      const who = PEOPLE[ui.who] && w.users[ui.who] ? ui.who : L.pcs.find(u => w.users[u]), a = who && Sys.access(w, who, n);
      return split(Object.keys(w.shares).map(x => nav(esc(x), 'share|' + x, x === n, '', 'folder')).join(''), `<h3>\\\\${esc(w.srv[s.srv].name)}\\${esc(n)}</h3>${facts([[B.state, good(s.on, B.shared, B.notshared)], s.enc && [B.content, `<b class="shut">${B.encrypted}</b>`], s.lost && [B.content, `<b class="shut">${B.folderempty}</b>`]])}` + (s.on ? '' : row(btn(B.share, `publish|${n}|${s.srv}`, 'main'))) +
        (s.vers ? sec(B.versions, lines(s.vers.map((v, i) => li(B.ver[v.at], '', btn(B.restore, `shadow|${n}|${i}`)))), B.versionsSub) : '') + rights('sp', B.shareperm, B.sharepermSub) + rights('np', B.ntfs, B.ntfsSub) +
        (who ? sec(B.effective, `<label class="f"><span>${B.person}</span><select data-go="who">${opts(names().filter(u => w.pcs[u]).map(u => [u, w.users[u].name]), who)}</select></label>${note(a.why === 'deny' ? B.right.deny : B.right[RIGHTS[a.right]], a.right > 1 ? 'ok' : 'bad')}`) : '') +
        (files.length > 1 || w.size > 3 ? sec(B.dfs, facts([[B.copy, s.also ? w.srv[s.also].name : B.none]]) + pick(B.dfsall, 'dfsall', servers(x => x !== w.srv[s.srv]).filter(x => x.startsWith('fs')).map(x => [x, w.srv[x].name])), B.dfsSub) : '') + make);
    },
    svc() {
      const [m, choose] = machine([...servers(), ...pcs()]), b = box(m), keys = Object.keys(b.svc), off = w.srv[m] ? !up(w, m) : dead(m);
      return choose + (off ? note(B.noconnect, 'bad') : lines(keys.map(k => { const s = b.svc[k], id = `${m}|${k}`; return `<li class="sv">${named('gear', `<b>${SERVICE[k]}</b>`)}${good(s.on, B.running, B.stopped)}<span class="btns">${s.on ? btn(B.stop, `stop|${id}`) : btn(B.start, `start|${id}`, 'main')}${pick(B.starttype, `mode|${id}`, [['auto', B.auto], ['manual', B.manual], ['off', B.svcoff]], s.off ? 'off' : s.auto ? 'auto' : 'manual', true)}</span>` + (s.acct ? `<span class="acct">${pick(B.logon, `svcuser|${id}`, [...new Set([s.acct, ...names().filter(u => w.users[u].service)])].map(u => [u, u]), s.acct)}${btn(B.svcpw, `svcpw|${id}`)}</span>` : '') + '</li>'; })) + (keys.length ? '' : note(B.nosvc)));
    },
    disk() {
      const [m, choose] = machine(servers()), s = w.srv[m];
      if (!up(w, m)) return choose + note(B.noconnect, 'bad');
      return choose + Object.keys(s.vol).map(d => { const v = s.vol[d]; return sec(named('disk', `${B.volume} ${d}:`), bar(v.used, v.size) + (v.junk.length ? lines(v.junk.map((j, i) => li(`${B.junk[j.id]}, ${j.gb} GB`, '', btn(B.del, `clean|${m}|${d}|${i}`)))) : '') + (v.spare ? row(btn(B.grow(v.spare), `grow|${m}|${d}`)) : '')); }).join('') +
        (w.raid && w.raid[m] ? sec(B.raid, lines(w.raid[m].map((x, i) => li(named('disk', `${B.slot} ${i}`), good(x === 'ok', B.healthy, B.failed), btn(B.swap, `swap|${m}|${i}`)))), B.raidSub) : '');
    },
    tm() {
      const [m, choose] = machine([...pcs(), ...servers()]), b = box(m);
      if (w.srv[m] ? !up(w, m) : dead(m)) return choose + note(B.noconnect, 'bad');
      const list = [['System', 2, 4], ['explorer.exe', 1, 6], ['svchost.exe', 2, 9], ['MsMpEng.exe', 3, 8], ...(w.pcs[m] ? [['outlook.exe', 2, 11], ['chrome.exe', 4, 14]] : [['lsass.exe', 1, 5]])]; if (b.hog) list.splice(3, 0, [b.hog, 88, 34]);
      const sum = n => Math.min(100, list.reduce((s, x) => s + x[n], 0));
      const heat = n => ` class="heat${n >= 60 ? ' hot' : n >= 10 ? ' mild' : ''}"`;
      return choose + `<table class="plain-t tm"><tr><th>${B.process}</th><th><b class="sum${sum(1) < 90 ? '' : ' shut'}">${sum(1)} %</b>CPU</th><th><b class="sum">${sum(2)} %</b>RAM</th><th></th></tr>${list.map(p => `<tr><td>${named('app', esc(p[0]))}</td><td${heat(p[1])}>${p[1]} %</td><td${heat(p[2])}>${p[2]} %</td><td>${btn(B.endtask, `kill|${m}|${p[0]}`)}</td></tr>`).join('')}</table>`;
    },
    ev() {
      const [m, choose] = machine([...servers(), ...pcs()]), list = Sys.events(w, m); if (dead(m)) return choose + note(B.noconnect, 'bad');
      return choose + (list.length ? `<ol class="events">${list.map(e => `<li class="${e.l}"><b>${Win.icon(e.src === 'Security' ? e.id === 4771 ? 'lock' : 'key' : { crit: 'bad', err: 'bad', warn: 'warn' }[e.l] || 'note', 16)}<span>${e.src === 'Security' ? B.audit[e.id === 4771 ? 'bad' : 'ok'] : B.lvl[e.l]}</span></b><span>${esc(e.src)}${e.id ? `, ${B.eventid} ${e.id}` : ''}</span><p>${esc(E.ev[e.key](e.a))}</p></li>`).join('')}</ol>` : note(B.noevents, 'ok'));
    },
    pc() {
      const [m, choose] = machine(pcs()), p = w.pcs[m], v = p.vol.C;
      const screen = !p.on ? B.scrOff : p.lock ? B.scrLock(p.lock.id) : p.virus ? B.scrVirus : p.bad ? B.scrBad : p.hog ? B.scrSlow : free(v) < 1 ? B.scrFull : !p.trust && p.joined ? B.scrTrust : B.scrOk;
      const see = (text, how) => `<div class="scr ${how}"><span class="sr">${B.screen}: </span><p>${how === 'black' ? '' : Win.icon({ virus: 'lock', '': 'good' }[how] || 'warn', 22)}<span>${text}</span></p></div>`, how = !p.on || p.lock ? 'black' : p.virus ? 'virus' : p.bad || p.hog || free(v) < 1 || (!p.trust && p.joined) ? 'bad' : '';
      if (p.on && dead(m)) return choose + see(E.hw.see[HW.look(p).code], 'black') + note(B.noconnect, 'bad') + `<p class="dim">${E.hw.gothere}</p>`;
      if (real()) { const far = w.lan.pc[m], left = pcs().filter(x => !w.pcs[x].joined).length; return sec(E.two.all, (left ? row(btn(E.two.allBtn, 'joinall', 'main')) : note(E.two.allDone, 'ok')), left ? E.two.allSub(left) : '') + choose + see(p.joined ? screen : E.two.screen, p.joined ? how : 'bad') + facts([[B.domain, p.joined ? Sys.DOM : B.nodomain], [B.connection, good(!far, E.two.way, far ? E.code[far[1]][0] : '')]]) + row(btn(p.joined ? B.repair : B.joindom, 'rejoin|' + m)); }
      if (!p.on) return choose + see(screen, 'black') + row(btn(B.wake, 'wake|' + m, 'main')) + `<p class="dim">${B.wakeSub}</p>`;
      return choose + see(screen, how) + facts([[B.domain, p.joined ? Sys.DOM : B.nodomain], [B.clock, p.skew ? `<b class="shut">${B.skew(p.skew)}</b>` : B.clockok], [B.dns1, p.dns || B.byDhcp], p.cut && [B.cable, `<b class="shut">${B.cutoff}</b>`]]) +
        sec(B.connection, `<div class="fs">${inp(B.dnsfix, `pcs|${m}|dns`)}</div>` + row(btn(B.autodns, 'autodns|' + m), btn(B.synctime, 'sync|' + m), p.cut ? btn(B.replug, 'plug|' + m, 'main') : btn(B.unplug, 'cut|' + m))) + sec(B.domain, row(btn(p.joined ? B.repair : B.joindom, 'rejoin|' + m)), B.domainSub) +
        sec(`${B.volume} C:`, bar(v.used, v.size) + lines(v.junk.map((j, i) => li(`${B.junk[j.id]}, ${j.gb} GB`, '', btn(B.del, `clean|${m}|C|${i}`))))) + (p.bad ? sec(B.updates, lines([li(B.upd.print, B.yesterday, btn(B.uninstall, 'rollback|' + m))])) : '') + sec(B.lastresort, row(btn(B.wipe, 'wipe|' + m)), B.wipeSub);
    },
    pr() {
      const p = w.prn, s = p.srv;
      return facts([[B.printer, 'PR-1'], [B.server, w.srv[s].name], [B.state, p.paused ? `<b class="shut">${B.pausedP}</b>` : good(Sys.runs(w, s, 'spool'), B.ready, B.noanswer)], [B.driver, p.driver === 'ok' ? 'Office Laser v4' : `<b class="shut">${B.wrongdriver}</b>`]]) + row(p.paused ? btn(B.resume, 'unpause', 'main') : '', btn(B.newdriver, 'driver')) + `<div class="fs">${inp(B.prnip, 'prn|ip')}</div>` +
        sec(B.jobs, p.stuck ? lines([li(`${esc(p.stuck)}, 1,8 GB`, `<b class="shut">${B.joberror}</b>`, btn(B.canceljob, 'dequeue', 'main')), li(B.morejobs(p.jobs), B.waits)]) : note(B.nojobs, 'ok'));
    },
    ca() {
      const c = w.srv.web1 && w.srv.web1.cert; if (!c) return note(B.empty);
      return facts([[B.name, 'intranet.' + Sys.DOM], [B.server, 'WEB1'], [B.valid, good(c.ok, B.validok, B.validold)], [B.inuse, good(c.bound, B.yes, B.no)]]) + row(btn(B.renew, 'renew', c.ok ? '' : 'main'), btn(B.bind, 'bind', c.ok && !c.bound ? 'main' : '')) + `<p class="dim">${B.certSub}</p>`;
    },
    hv() {
      const v = w.vm[ui.vm] ? ui.vm : Object.keys(w.vm)[0], x = w.vm[v];
      return hosts().map(h => sec(named('srv', w.srv[h].name + (w.srv[h].on ? '' : ', ' + B.off)), `${bar(Sys.load(w, h), w.srv[h].ram, 'GB RAM')}${bar(w.srv[h].vol.V.used, w.srv[h].vol.V.size, 'GB ' + B.storage)}<div class="chips icons">${Object.keys(w.vm).filter(y => w.vm[y].host === h).map(y => nav(w.srv[y].name, 'vm|' + y, y === v, w.srv[y].on ? '' : B.off, 'pc')).join('')}</div>`)).join('') +
        `<h3>${w.srv[v].name}</h3>${facts([[B.state, good(up(w, v), B.on, w.srv[v].on ? B.noanswer : B.off)], [B.checkpoint, x.snap ? B.snapsize(x.snap) : B.none], [B.purpose, x.test ? B.testvm : B.realvm]])}` + row(w.srv[v].on ? btn(B.shutdown, 'off|' + v) : btn(B.poweron, 'on|' + v, 'main'), x.snap ? btn(B.merge, 'merge|' + v) : '') + `<div class="fs">${inp(B.ram, `vm|${v}|ram`)}${sel(B.vlan, `vm|${v}|vlan`, [[10, B.vlan10], [20, B.vlan20]])}${pick(B.movevm, 'vmove|' + v, hosts().map(h => [h, w.srv[h].name]), x.host)}</div>${tick(B.ha, `vm|${v}|ha`)}`;
    },
    bk() {
      const b = w.bk; return facts([[B.lastrun, good(b.last === 'ok', B.bkok, B.bkfail[b.last] || B.bkfail.src)], [B.lasttest, b.tested ? B.tested : `<b class="shut">${B.untested}</b>`]]) + row(btn(B.runnow, 'backup', 'main'), btn(B.testrestore, 'testrestore')) + sec(B.sources, `<div class="ticks">${Object.keys(b.src).map(s => tick(w.srv[s].name, `bk|src|${s}`)).join('')}</div>`) + `<div class="ticks">${tick(B.nightly, 'bk|on')}${tick(B.offline, 'bk|offline')}</div>` +
        (b.sets.length ? sec(B.restorehead, lines(b.sets.map((s, i) => li(B.setname[s.at], '', btn(B.restore, 'restore|' + i)))), B.restoreSub) : '');
    },
    up() {
      const u = w.up, left = servers().filter(s => !w.srv[s].patched);
      return sec(B.updates, lines([li(B.upd.dec, good(u.dec.ok, B.approved, B.waiting), btn(B.approve, 'approve|dec', u.dec.ok ? '' : 'main', u.dec.ok), btn(B.decline, 'decline|dec')), li(B.upd.print, u.print.no ? B.declined : u.print.ok ? `<b class="shut">${B.approved}</b>` : B.waiting, btn(B.approve, 'approve|print', '', u.print.ok), btn(B.decline, 'decline|print'))])) +
        sec(B.srvstate, lines(servers().map(s => li(named('srv', w.srv[s].name), good(w.srv[s].patched, B.uptodate, B.missing), w.srv[s].patched ? '' : btn(B.install, 'patch|' + s)))) + (left.length ? row(btn(B.installall, 'patchall', 'main')) : ''));
    },
    ts() {
      const people = names().filter(u => w.users[u].service || u === 'adm-it').map(u => [u, u]);
      return Object.keys(w.tasks).map(k => { const t = w.tasks[k]; return sec(B.task[k] || k, facts([[B.server, w.srv[t.srv].name], [B.state, good(t.on, B.enabled, B.off)], [B.lastrun, good(t.ok, B.taskok, B.taskfail)], [B.does, B.taskdoes[k] || '']]) + row(t.on ? btn(B.disable, 'taskoff|' + k) : btn(B.enable, 'taskon|' + k, 'main'), btn(B.remove, 'taskdel|' + k)) + pick(B.runas, 'taskacct|' + k, [...people.some(p => p[0] === t.acct) ? [] : [[t.acct, t.acct]], ...people], t.acct)); }).join('');
    },
    cl() {
      const u = w.users[ui.user] && PEOPLE[ui.user] ? ui.user : L.pcs.find(x => w.users[x]) || 'kim', U = w.users[u], list = names().filter(x => PEOPLE[x] && w.pcs[x]);
      return `<label class="f"><span>${B.person}</span><select data-go="user">${opts([...new Set([u, ...list])].map(x => [x, w.users[x].name]), u)}</select></label>` + sec(B.mailbox, facts([[B.sessions, U.session ? `<b class="shut">${B.foreign}</b>` : B.ownsession], [B.rules, U.rule ? `<b class="shut">${B.fwdrule}</b>` : B.none], [B.boxsize, U.mbox ? `<b class="shut">${B.used(50, 50)} GB</b>` : B.used(12, 50) + ' GB']]) + row(btn(B.revoke, 'revoke|' + u, U.session ? 'main' : ''), U.rule ? btn(B.delrule, 'delrule|' + u, 'main') : '', U.mbox ? btn(B.archive, 'archive|' + u, 'main') : '')) +
        (w.scope ? sec(B.license, tick(B.haslic, `users|${u}|lic`) + (U.mfa ? note(B.mfaon, 'ok') : note(B.mfaoff, 'bad') + row(btn(B.setmfa, 'mfa|' + u, 'main')))) + sec(B.syncHead, facts([[B.syncstate, good(Sys.runs(w, 'web1', 'sync'), B.running, B.stopped)]]) + `<div class="ticks">${Object.keys(w.scope).map(d => tick(d, 'scope|' + d)).join('')}</div>`, B.syncSub) + sec(B.tenant, tick(B.legacy, 'legacy') + (w.spf ? note(B.spfok, 'ok') : note(B.spfbad, 'bad') + row(btn(B.setspf, 'spf', 'main')))) : '') +
        sec(B.phish, w.mailblock ? note(B.blocked, 'ok') : (w.phish ? note(B.phishMail) : '') + row(btn(B.blockmail, 'blockmail')));
    },
    rp() {
      const list = Object.keys(w.srv).filter(s => w.srv[s].roles.includes('ad') && !w.srv[s].bare && !w.srv[s].gone), r = Sys.split(w);
      return list.map(s => sec(named('srv', w.srv[s].name), facts([[B.state, good(up(w, s), B.on, B.noanswer)], [B.fsmo, w.holder === s ? B.yes : B.no], [B.clock, w.srv[s].skew ? `<b class="shut">${B.skew(w.srv[s].skew)}</b>` : B.clockok]]) + row(w.srv[s].skew ? btn(B.synctime, 'dctime|' + s) : '', w.holder === s ? '' : btn(B.seize, 'seize|' + s), btn(B.metadata, 'metadata|' + s)))).join('') +
        sec(B.replication, note(list.length < 2 ? B.onedc : r ? B.repl[r] : B.replok, r || list.length < 2 ? 'bad' : 'ok') + facts([[B.sitelink, good(w.repl !== false, B.on, B.off)]]) + (w.repl === false ? row(btn(B.replon, 'replon', 'main')) : '')) + sec(B.timesrc, facts([[B.source, w.time === 'ntp' ? B.ntp : `<b class="shut">${B.cmos}</b>`]]) + (w.time === 'ntp' ? '' : row(btn(B.setntp, 'ntp', 'main'))), B.timeSub) +
        sec(B.sites, facts([['10.0.0.0/24', B.hq], ['10.0.1.0/24', w.sites.branch ? B.branch : `<b class="shut">${B.nosite}</b>`]]) + (w.sites.branch ? '' : row(btn(B.addsubnet, 'subnet', 'main'))));
    },
    /* The technician stands in front of the PC: first safety, then the parts. While the case is closed, only some of them can be seen */
    hw() {
      const H = E.hw, [m, choose] = machine(L.pcs.some(u => w.pcs[u]) ? L.pcs.filter(u => w.pcs[u]) : pcs()), pc = w.pcs[m], h = HW.of(pc), c = HW.look(pc), runs = HW.running(pc), op = (...x) => 'hw' + x[0] + ['', m, ...x.slice(1)].join('|');
      const parts = h.open ? Object.keys(H.part) : ['power', 'screen', 'mem', 'disk', ...(h.time ? [] : ['bat'])], now = parts.includes(ui.part) ? ui.part : 'power', fix = (ok, label, ...x) => ok ? '' : btn(label, op(...x), 'main');
      const step = (done, label, name) => `<li>${done ? `<p class="chk on"><i>✓</i>${label}</p>` : `<button type="button" class="chk" data-op="${op(name)}"><i></i>${label}</button>`}</li>`, tested = /^mem/.test(h.test) ? note(H[h.test], h.test === 'memok' ? 'ok' : 'bad') : '';
      const PART = {
        power: () => lines([li(H.cable, good(!h.pulled && !h.loose, H.in, h.pulled ? H.out : H.loose), fix(!h.loose, H.push, 'push')), li(H.switch, good(h.sw, 'I', '0'), btn(h.sw ? H.to0 : H.to1, op('switch'), h.sw ? '' : 'main')), h.open ? li(H.tester, /^psu/.test(h.test) ? good(h.test === 'psuok', H.psuok, H.psubad) : '', btn(H.measure, op('volt'))) : '']) + (h.open ? row(btn(H.newpsu, op('new', 'psu'))) : ''),
        screen: () => lines([li(H.part.screen, `<b>${h.port === 'card' ? H.atcard : H.atboard}</b>`, h.port === 'card' ? btn(H.toboard, op('port', 'board')) : btn(H.tocard, op('port', 'card')))]),
        board: () => lines(['p24', 'p8', 'btn'].map(k => li(H[k], good(h[k], H.in, H.loose), fix(h[k], H.plug, 'plug', k)))),
        cpu: () => !h.cpu ? note(H.nocpu) + row(btn(H.putcpu, op('cpu'), 'main')) : note(H.cpuin) + lines(h.cool ? [li(H.cooler, `<b>${H.mounted}</b>`), li(H.fan, good(h.fan, H.in, H.loose), fix(h.fan, H.plug, 'plug', 'fan')), li(H.cooling, good(!h.dust, H.clean, H.dusty), fix(!h.dust, H.blow, 'clean')), runs ? li(H.temp, good(!h.dust, '46 °C', '98 °C')) : ''] : [li(H.paste, `<b>${h.paste ? H.pasted : H.none}</b>`, h.paste ? '' : btn(H.putpaste, op('paste'))), li(H.cooler, `<b>${H.nocooler}</b>`, btn(H.putcool, op('cool')))]),
        mem: () => (h.open ? lines(h.mem.map((x, i) => li(`${H.slot(i + 1)}: ${x ? H.stick(x.id, x.gb) : H.empty}`, x ? good(x.seat, H.seated, H.high) : '', ...(x ? [fix(x.seat, H.pushin, 'seat', 'mem', i), btn(H.take, op('take', i))] : [pick(`${H.put}, ${H.slot(i + 1)}`, op('put', i), [...h.tray.map(t => [t.id, H.table(t.id)]), ...Object.entries(H.fresh)], undefined, true)])))) + (h.tray.length ? `<p class="dim">${H.ontable(h.tray.map(t => H.stick(t.id, t.gb)))}</p>` : '') : '') +
          (runs ? facts([[H.total, HW.total(h) + ' GB'], [H.pair, HW.parts(h).pair ? H.side : H.single]]) + row(btn(H.testmem, op('memtest'))) + tested : ''),
        gpu: () => !h.gpu ? note(H.nocard) + row(btn(H.newcard, op('new', 'gpu'))) : lines([li(H.card, good(h.gpu.seat, H.seated, H.high), fix(h.gpu.seat, H.pushin, 'seat', 'gpu')), li(H.cardpower, good(h.gpu.power, H.in, H.loose), fix(h.gpu.power, H.plug, 'plug', 'gpu'))]),
        disk: () => (!h.ssd ? note(H.nossd) : lines([h.open ? li(H.ssd, h.ssd.state === 'empty' && h.ssd.seat ? `<b>${H.blank}</b>` : good(h.ssd.seat, H.seated, H.up), fix(h.ssd.seat, H.screw, 'seat', 'ssd')) : '', runs ? li(H.health, good(h.ssd.state === 'ok', H.fine, H.worn), h.saved ? '' : btn(H.copy, op('copy'))) : '', h.hdd && h.open ? li(H.hdd, good(h.hdd.data, H.in, H.loose), fix(h.hdd.data, H.plug, 'plug', 'data')) : ''])) +
          (h.saved ? note(H.saved, 'ok') : '') + (c.code === 'hwnodisk' && h.ssd && h.ssd.seat ? row(btn(H.image, op('image'), 'main')) : '') + (h.open ? row(btn(H.newssd, op('new', 'ssd'))) : !runs ? note(H.see[c.code]) : ''),
        bat: () => lines([h.open ? li(H.cell, good(h.bat, H.cellok, H.cellbad), btn(H.newcell, op('new', 'bat'), h.bat ? '' : 'main')) : '', li(H.clock, good(h.time, H.right, H.wrong), h.time ? '' : btn(H.setclock, op('clock'), 'main'))])
      };
      return `<div class="hw">${choose}<div class="hwpic">${View.draw(pc, now, H)}</div><div class="hwr"><div class="hwstate">` + facts([[H.screen, H.see[c.code]], pc.on && [H.hear, c.beep ? H.beep[c.beep] : c.fans ? H.turning : H.silent], h.open && [H.lamp, c.lamp ? `<b class="shut">${H.lamps[c.lamp]}</b>` : H.none], h.open && [H.light, c.board ? H.on : H.dark]]) + (h.pulled || !pc.on || c.code === 'hwdead' ? row(btn(H.start, op('start'), 'main')) : '') +
        `</div>${sec(H.safety, `<ul class="safe">${step(h.pulled, H.off, 'off')}${step(h.earth, H.earth, 'earth')}${step(h.open, H.open, 'open')}</ul>`)}${sec(H.choose, `<div class="chips">${parts.map(p => nav(H.part[p], 'part|' + p, p === now)).join('')}</div><div class="onepart">${PART[now]()}</div>`, h.open ? '' : H.openfirst)}` +
        sec(H.manual, facts(H.codes), H.manualSub) + '</div></div>';
    }
  };
  const ICON = { ms: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', sm: 'M4 4h16v6H4zM4 14h16v6H4zM7 7h.1M7 17h.1', ad: 'M12 4a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM5 20a7 7 0 0 1 14 0', gp: 'M5 4h14v16H5zM8 9l1.500 1.500L12 8M8 15l1.500 1.500L12 14M14 9h3M14 15h3', dns: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18', dhcp: 'M4 7h16v10H4zM8 10v4M12 10v4M16 10v4', fs: 'M3 6h7l2 2h9v11H3z', pr: 'M6 9V4h12v5M4 9h16v8H4zM7 14h10v6H7z', svc: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 3v3M12 18v3M3 12h3M18 12h3', disk: 'M4 6c0-3 16-3 16 0v12c0 3-16 3-16 0zM4 6c0 3 16 3 16 0M4 12c0 3 16 3 16 0', tm: 'M3 12h4l3-7 4 14 3-7h4', ev: 'M5 3h14v18H5zM8 8h8M8 12h8M8 16h5', pc: 'M3 5h18v11H3zM9 20h6M12 16v4', ca: 'M12 3l7 3v6c0 5-4 8-7 9-3-1-7-4-7-9V6z', ps: 'M3 5h18v14H3zM7 9l3 3-3 3M12 15h5', hw: 'M6 3h12v18H6zM9 7h6M9 10h6M12 15a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3z', hv: 'M3 4h12v9H3zM9 11h12v9H9z', bk: 'M4 12a8 8 0 1 0 3-6M4 4v4h4M12 8v4l3 2', up: 'M12 20V8M7 12l5-5 5 5M5 4h14', ts: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4l3 2', cl: 'M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11-1 4.500 4.500 0 0 0 1 9z', rp: 'M4 5h6v6H4zM14 13h6v6h-6zM12 7h5v4M12 17H7v-4', sh: 'M3 5h18v14H3zM7 15h4M7 9l2 2-2 2' };

  const sign = t => `<svg class="wi ln" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="${ICON[t]}"/></svg>`, WEB = { ms: 'admin.microsoft.com', cl: 'admin.microsoft.com' };
  /* back, forward, help. The cloud opens in a browser, so it has an address */
  const tools = (o, now) => `<div class="tools">${[['back', B.back, 'back', o.past], ['fwd', B.fwd, 'fwd', o.next]].map(([k, name, to, n]) => `<button type="button" data-ui="${to}" aria-label="${name}" ${n ? '' : 'disabled'}>${Win.icon(k, 18)}</button>`).join('')}${o.exam ? '' : `<button type="button" data-view="help" aria-label="${o.t.tabs ? o.t.tabs.help : '?'}">${Win.icon('help', 18)}</button>`}<p>${WEB[now] ? Win.icon('lock', 15) + WEB[now] : E.tool[now][1]}</p></div>`;

  const setup = o => { E = o.t.sys; B = E.b; w = o.w; ui = o.ui; L = o.L; };
  const toolNow = (L, ui) => L.tools.includes(ui.tool) ? ui.tool : L.tools[0];
  function html(o) {
    setup(o); const now = toolNow(L, ui), term = now === 'ps' || now === 'sh';
    return `<div class="adm"><div class="apps${L.tools.length > 10 ? ' many' : ''}" role="tablist" aria-label="${B.tools}">${L.tools.map(t => `<button role="tab" type="button" data-tool="${t}" aria-selected="${t === now}">${sign(t)}<span>${E.tool[t][0]}</span></button>`).join('')}</div>` +
      `<div class="tool ${now === 'hw' ? '' : 'wnd'} a-${now}"><div class="winbar wtitle">${sign(now)}<h3 class="wname">${E.real[now] || E.tool[now][0]}</h3><span class="wbtns off">${['min', 'max', 'x'].map(k => `<i>${Win.icon(k, k === 'max' ? 12 : 15)}</i>`).join('')}</span></div>${now === 'hw' ? '' : tools(o, now)}<p class="msg note ${ui.msg ? ui.msg[0] : ''}" role="status">${ui.msg ? esc(ui.msg[1]) : ''}</p>` + (term ? `<div class="term"><pre id="out" tabindex="0"></pre><form data-form="cmd"><label for="cmd">${now === 'ps' ? 'PS C:\\&gt;' : 'admin@lx1:~$'}</label><input id="cmd" aria-label="${B.command}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"><button>${B.enter}</button></form></div><div class="quick">${(L.only ? [now === 'ps' ? 'Get-Help' : 'help'] : E.quick[now]).map(c => `<button type="button" data-quick="${esc(c)}">${esc(c)}</button>`).join('')}${L.only ? `<button type="button" data-term="up">${E.only.up}</button>${now === 'ps' ? `<button type="button" data-term="tab" aria-label="${E.only.tabSay}">${E.only.tab}</button>` : ''}` : ''}</div>` : `<div tabindex="-1" class="work t-${now}">${TOOL[now]()}</div>`) + '</div></div>';
  }
  /* Runs "operation|a|b" with the values of a form or a list. Returns the name of a mistake, or nothing */
  function run(w, op, ...more) {
    const [name, ...args] = op.split('|'); if (name === 'grantnew') return Sys.ops.grant(w, args[0], args[1], more[0], 'read');
    return Sys.ops[name](w, ...args, ...more);
  }
  /* What the player reads after working on a PC, and the sound the PC makes when it is switched on. Other operations return nothing */
  function told(t, w, op) {
    const [name, u, x] = op.split('|'), H = t.sys.hw, say = t.sys.say, v = ['start', 'mode', 'svcpw', 'svcuser'].includes(name) ? (w.srv[u] || w.pcs[u]).svc[x] : null;
    /* half of the repair is done: say what is still missing */
    if (name === 'start' && v && !v.auto) return { text: say.manual }; if (name === 'mode' && v && v.auto && !v.on) return { text: say.still }; if ((name === 'svcpw' || name === 'svcuser') && v && !v.on) return { text: say.nowstart }; if (name === 'krbtgt') return { text: w.krb < 2 ? t.sys.say.krb1 : t.sys.say.krb2 };
    if (t.sys.ms.did[name]) return { text: t.sys.ms.did[name] }; if (!H.did[name] && name !== 'hwstart') return null; if (name !== 'hwstart') return { text: H.did[name] };
    const c = HW.look(w.pcs[u]); return { text: c.code ? H.started(H.see[c.code]) + (c.beep ? ` ${H.hear}: ${H.beep[c.beep]}.` : '') : w.pcs[u].hw.open ? H.started(H.see['']) : H.runs, sound: c.beep ? 'beep' + c.beep : '' };
  }
  /* Fields: DNS records are stored directly under their name */
  const set = (w, path, v) => path.startsWith('dns|rec|') ? Sys.ops.record(w, path.split('|')[2], v) : Sys.set(w, path, v);
  const Console = { html, run, told, set, toolNow, TOOLS: Object.keys(TOOL).concat('ps', 'sh'), draw(o, t) { setup(o); return TOOL[t](); } };
  if (node) module.exports = Console; else root.Console = Console;
})(typeof globalThis !== 'undefined' ? globalThis : this);
