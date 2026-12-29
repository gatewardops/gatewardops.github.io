/* The tool "Microsoft 365": five pages, as in the real admin centers. Draws only, the rules are in ms.js.
   h = the parts of console.js (buttons, lists, facts), w = world, ui = what is open, L = level, E = texts. Texts of these pages: E.ms */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, MS = node ? require('./ms.js') : root.MS;
  function html(h, w, ui, L, E) {
    const { btn, nav, pick, facts, sec, row, note, lines, li, good, bar, esc, opts } = h, M = E.ms, C = w.ms, now = MS.PAGES.includes(ui.part) ? ui.part : 'people', red = t => `<b class="shut">${t}</b>`;
    const all = Object.keys(w.pcs), people = [...L.pcs, ...all.filter(x => !L.pcs.includes(x))], u = people.includes(ui.user) ? ui.user : people[0], U = w.users[u], name = x => esc(w.users[x].name), F = U.name.split(' ')[0], list = l => l.map(name).join(', ') || M.none, others = not => all.filter(x => !not.includes(x) && w.users[x].on).map(x => [x, w.users[x].name]);
    const person = `<label class="f"><span>${E.b.person}</span><select data-go="user">${opts(people.map(x => [x, w.users[x].name]), u)}</select></label>`, main = ok => ok ? 'main' : '', cols = (a, b) => `<div class="mscols"><div>${a}</div><div>${run()}${b}</div></div>`;
    /* The written rule for an emergency, with ticks for what is done */
    function run() {
      if (!L.run) return ''; const [k, who] = L.run;
      return `<section class="sec msrun"><h4>${M.run[k][0](w.users[who].name.split(' ')[0])}</h4><ol>${MS.RUN[k](w, who).map(([x, done]) => `<li class="${done ? 'done' : ''}"><i>${done ? '✓' : ''}</i><span>${M.run[k][1][x]}</span></li>`).join('')}</ol></section>`;
    }
    const PAGE = {
      people() {
        const way = (x, i) => li(`<b>${M.app}</b> ${x.lost ? M.way.lost : x.alien ? M.way.alien : x.fresh ? M.way.fresh : M.way.ok}`, x.lost ? red(M.lost) : x.alien ? red(M.foreign) : good(true, M.works), btn(M.del, `msdel|${u}|${i}`, main(x.lost || x.alien)));
        const ways = [li(`<b>${M.pw}</b> ${U.stolen ? M.pwstolen : U.pw === 'bad' ? M.pwbad : M.pwset}`, U.stolen ? red(M.stolen) : U.pw === 'bad' ? red(M.wrong) : '', btn(M.reset, 'msreset|' + u, main(U.stolen || U.pw === 'bad'))), ...U.ways.map(way), li(`<b>${M.tap}</b> ${U.tap ? M.tapyes : M.none}`, U.tap ? good(true, M.ready) : '', U.tap ? '' : btn(M.maketap, 'mstap|' + u))];
        const dev = (d, i) => {
          const pc = d.kind === 'pc', bad = pc && (d.enc ? d.upd ? '' : M.oldwin : M.opendisk);
          return li(`<b>${pc ? M.laptop(d.name) : d.fresh ? M.newphone(F) : M.phone(F)}</b> ${d.gone ? M.cleaned : d.lost ? M.seen[d.lost] : bad || (pc && !d.good ? M.recheck : pc ? '' : M.private)}`, d.gone ? '' : d.lost ? red(M.risk[d.lost]) : good(d.good !== false, M.fit, M.unfit),
            ...(d.gone ? [] : d.lost ? [btn(M.retire, `msgone|${u}|${i}`, 'main'), btn(M.wipe, `mswipe|${u}|${i}`)] : pc ? [d.enc ? '' : btn(M.enc, `msenc|${u}|${i}`, 'main'), d.upd ? '' : btn(M.upd, `msupd|${u}|${i}`, 'main'), d.good ? '' : btn(M.sync, `mssync|${u}|${i}`)] : []));
        };
        const licence = U.lic ? `${M.assigned}` : red(M.none);
        return person + cols(
          sec(M.really(F), lines([li(M.number(101 + all.indexOf(u)), U.met ? good(true, M.called) : '', U.met ? '' : btn(M.call, 'mscall|' + u))]), M.reallySub) + sec(M.ways, lines(ways) + (MS.own(U) ? '' : row(btn(M.set, 'msset|' + u, main(U.tap))))) + sec(M.devices, lines(U.dev.map(dev))),
          sec(M.account, facts([[M.signin, good(U.on, M.allowed, M.blocked)], [M.sessions, U.open ? red(M.open[U.open]) : U.on ? M.open.own : M.open.none], [M.role, U.role === 'global' ? red(M.roles.global) : M.roles[U.role]]]) + row(btn(M.close, 'msclose|' + u, main(U.open)), U.on ? btn(M.block, 'msblock|' + u) : btn(M.let, 'mslet|' + u))) +
          sec(M.licence, facts([['Business Premium', licence], [M.free, MS.room(w)]]) + pick(M.loc, 'msloc|' + u, MS.PLACES.map(c => [c, M.country[c]]), U.loc || undefined) + row(btn(U.lic ? M.takelic : M.givelic, 'mslic|' + u, main(!U.lic && U.on)))) +
          sec('OneDrive', U.drive.bad ? note(M.toolong, 'bad') + row(btn(M.shorten, 'msname|' + u, 'main')) : facts([[M.drive, M.synced], U.drive.to && [M.access, name(U.drive.to)]]) + (U.on ? '' : pick(M.driveto, 'msdrive|' + u, others([u]), U.drive.to || undefined)))
        );
      },
      log() {
        const rows = MS.signins(w, people.filter(x => L.pcs.includes(x) || x === u)), trips = all.filter(x => w.users[x].trip);
        return cols(
          sec(M.signins, `<ol class="events">${rows.map(x => `<li class="${x.at === 'alien' ? 'warn' : x.code ? 'err' : 'info'}"><b>${x.code ? M.refused : M.success}</b><span>${name(x.u)}${x.code ? `, ${M.code} ${x.code}` : ''}</span><p>${M.from[x.at]}. ${M.result[x.code]}${x.rule ? ` ${M.byrule}: ${M.rule[x.rule]}.` : ''}</p></li>`).join('')}</ol>`, M.signinsSub),
          sec(M.rules, Object.keys(C.rule).map(r => pick(M.rule[r], 'msrule|' + r, ['on', 'report', 'off'].map(v => [v, M.state[v]]), C.rule[r])).join(''), M.rulesSub) +
          sec(M.trips, lines(trips.map(x => li(name(x), '', btn(M.back, 'mstrip|' + x)))) + pick(M.addtrip, 'mstrip', others(trips)), M.tripsSub)
        );
      },
      mail() {
        const info = ui.mbox === 'info', b = C.box.info, X = U.box, chips = `<div class="chips">${nav(M.ofperson, 'mbox|', !info)}${nav('info@', 'mbox|info', info)}</div>`;
        const right = (l, head, sub) => sec(head, lines(b[l].map(x => li(name(x), '', btn(E.b.take, `mstake|info|${l}|${x}`)))) + pick(M.addperson, `msgive|info|${l}`, others(b[l])), sub);
        const held = sec(M.held, C.held.length ? lines(C.held.map((m, i) => li(`<b>${M.mails[m.id][0]}</b> ${M.to} ${name(m.to)}. ${M.mails[m.id][1]}`, '', btn(M.release, 'msfree|' + i), btn(M.del, 'mskill|' + i)))) : note(M.heldnone, 'ok'), M.heldSub);
        const dns = sec(M.domain, lines(['spf', 'dkim', 'dmarc'].map(k => li(`<b>${k.toUpperCase()}</b> ${M.dns[k]}`, good(C.dns[k], M.there, M.missing), C.dns[k] ? '' : btn(M.publish, 'msdns|' + k, 'main')))), M.domainSub);
        return chips + (info ? cols(sec('info@', facts([[M.kind, M.shared], [M.direct, b.login ? red(M.allowed) : M.blocked]]) + (b.login ? row(btn(M.block, 'mslogin|info', 'main')) : '')) + right('full', M.fullacc, M.fullSub) + right('send', M.sendas, M.sendSub), held + dns) : person + cols(
          sec(M.box(F), facts([[M.kind, X.shared ? M.shared : M.ownbox], [M.size, bar(X.used, 100)], [M.archive, X.arch ? M.on : M.off], [M.fwd, X.fwd ? red(M.fwdto) : M.none], [M.sending, good(!U.limit, M.allowed, M.limited)], X.full.length && [M.access, list(X.full)]]) +
            row(MS.full(U) || !X.arch ? btn(M.setarch, 'msarch|' + u, main(MS.full(U))) : '', X.fwd ? btn(M.delfwd, 'msfwd|' + u, 'main') : '', U.limit ? btn(M.unlimit, 'mslimit|' + u, main(!MS.dirty(w, u))) : '', X.shared ? '' : btn(M.convert, 'msshared|' + u))) + (X.shared || !U.on ? sec(M.access, lines(X.full.map(x => li(name(x), '', btn(E.b.take, `msunheir|${u}|${x}`)))) + pick(M.addperson, 'msheir|' + u, others([u, ...X.full]))) : '') +
          sec(M.trace, lines(MS.trace(w, u).map(([m, s]) => li(`<b>${M.mails[m][0]}</b> ${M.way2[s][1]}`, good(['sent', 'here'].includes(s), M.way2[s][0], M.way2[s][0])))), M.traceSub), held + dns));
      },
      files() {
        const t = C.team[ui.team] ? ui.team : C.team[U.ou] ? U.ou : Object.keys(C.team)[0], X = C.team[t];
        return `<div class="chips">${Object.keys(C.team).map(x => nav(E.dept(x), 'team|' + x, x === t)).join('')}</div>` + cols(
          sec(M.team(E.dept(t)), facts([[M.owner, X.own.length ? list(X.own) : red(M.noowner)], [M.guests, X.guests.length ? M.guestin : M.none]]) + lines(X.in.map(x => li(name(x), '', btn(E.b.take, `msleave|${t}|${x}`)))) + pick(M.addmember, 'msjoin|' + t, others(X.in)) + pick(M.setowner, 'msown|' + t, X.in.filter(x => w.users[x].on).map(x => [x, w.users[x].name]), X.own[0]) + pick(M.invite, 'msguest|' + t, [['work', M.guest.work], ['home', M.guest.home]])),
          sec(M.library, facts([[E.b.state, good(!X.lib, M.lib[''], M.lib[X.lib])]]) + (X.lib === 'old' ? `<h4>${M.versions}</h4>` + lines(['yesterday', 'month'].map(v => li(M.ver[v], '', btn(M.restore, `msver|${t}|${v}`)))) : '')) + sec(M.bin, X.bin.length ? lines(X.bin.map((x, i) => li(`<b>${M.binned[x.id]}</b> ${E.b.days(x.days)}`, '', btn(M.restore, `msback|${t}|${i}`)))) : note(E.b.empty), M.binSub) +
          sec(M.links, C.link.map((l, i) => pick(`${M.file[l.id]}, ${E.dept(l.team)}`, 'mslink|' + i, MS.WHO.map(v => [v, M.who[v]]), l.to)).join(''), M.linksSub)
        );
      },
      firm() {
        const role = all.filter(x => w.users[x].role).concat(MS.EMERGENCY);
        return cols(
          sec(M.health, lines(['mail', 'teams', 'files', 'id'].map(k => li(`<b>${M.service[k]}</b>${C.health === k ? ' ' + M.incident : ''}`, good(C.health !== k, M.healthy, M.broken), C.health === k ? btn(M.tell, 'mstell', 'main') : ''))), M.healthSub) +
          sec(M.admins, role.map(x => pick(name(x), 'msrole|' + x, ['', 'helpdesk', 'global'].map(r => [r || 'none', M.roles[r]]), w.users[x].role || 'none')).join(''), M.adminsSub) + sec(M.licences, facts([[M.bought, C.seats], [M.used, MS.used(w)], [M.free, MS.room(w)]]) + row(btn(M.buy, 'msbuy'))),
          sec(M.sharing, pick(M.sharingWho, 'msshare', MS.SHARE.map(v => [v, M.share[v]]), C.share), M.sharingSub) + sec(M.apps, lines(C.app.map((a, i) => li(`<b>${M.apps2[a.id][0]}</b> ${M.apps2[a.id][1]}${a.who ? ` ${M.allowedby} ${name(a.who)}.` : ''}`, '', btn(M.stop, 'msapp|' + i)))) + pick(M.consent, 'msallow', MS.ASK.map(v => [v, M.ask[v]]), C.consent), M.appsSub)
        );
      }
    };
    return `<div class="chips mspages">${MS.PAGES.map(p => nav(M.page[p], 'part|' + p, p === now)).join('')}</div><p class="dim">${M.where[now]}</p>${PAGE[now]()}`;
  }
  const MsView = { html };
  if (node) module.exports = MsView; else root.MsView = MsView;
})(typeof globalThis !== 'undefined' ? globalThis : this);
