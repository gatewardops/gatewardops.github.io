/* What the page shows around the tools in the company levels: calls, the seven stages, handbook, texts of a level. Also the glossary for all levels.
   Returns HTML or texts, changes nothing. T = texts of one language, L = level, w = world */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, Sys = node ? require('./sys.js') : root.Sys, X = node ? require('./sys-levels.js') : root.SysLevels, Cmds = node ? require('./cmds.js') : root.Cmds, { PEOPLE } = Sys;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const name = (T, u) => u === 'cust' ? T.sys.cust : PEOPLE[u] ? Sys.first(u) : u, needName = (T, n) => T.sys.need[n.split(':')[0]], server = (w, m) => w.srv[m] ? w.srv[m].name : m;

  /* ----- texts of a level, from the texts of its faults ----- */
  function steps(T, L) {
    const E = T.sys, out = {};
    for (const s of L.steps) {
      const [title, hint, lines, was, learn, order] = E.kind[s.k](s.f, E.b), tool = E.tool[s.tool][0], at = s.ui.m && (s.f.M || s.f.PC || String(s.ui.m).toUpperCase());
      const cmds = s.kind.ps && L.tools.includes('ps') ? [].concat(s.kind.ps(s.p, s.f)).map(c => esc(c.replace('{PC}', s.f.PC).replace('{IP}', s.f.IP))) : [], code = c => `<code>${c}</code>`;
      const solution = s.k === 'b_dhcp' ? lines : s.tool === 'ms' ? [E.ms.go(E.ms.page[s.ui.part], s.ui.mbox === 'info' ? 'info@' : s.ui.user ? PEOPLE[s.ui.user][0] : '', s.ui.team && T.sys.dept(s.ui.team)), ...lines] : s.tool === 'ps' && s.kind.tool !== 'ps' ? [E.open(tool), ...cmds.map(code)] : [at && ['sm', 'svc', 'tm', 'disk', 'pc', 'hw'].includes(s.tool) ? E.openAt(tool, at) : E.open(tool), ...(s.tool === 'sh' ? lines.map(x => /^(sudo |df|du|ls|cat )/.test(x) ? code(x) : x) : lines), ...(cmds.length ? [s.tool === 'ps' ? cmds.map(code).join(' ') : E.orPs(cmds.map(code).join(', '))] : [])];
      out[s.id] = { title, hint: L.only && s.kind.look ? E.only.look(code(esc(Cmds.look(s)))) : hint, solution, was, learn, order: order || title };
    }
    return out;
  }
  /* The handbook describes the company as it should be: it is read from the solved level */
  function plan(T, L) {
    const H = T.sys.book, w = X.solved(L), d = w.dhcp, list = Object.keys(w.srv).filter(s => !w.srv[s].gone), rows = [], add = (k, v) => rows.push([k, v]), br = a => a.join('<br>');
    if (w.ms) return cloudPlan(T, L, w);
    if (L.only) add(...T.sys.only.book); if (w.bare) add(H.newdom, H.newdomText);
    add(H.domain, Sys.DOM); add(H.servers, br(list.map(s => `${w.srv[s].name}, ${w.srv[s].ip}: ${w.srv[s].roles.map(r => T.sys.b.role[r]).join(', ') || 'Test'}`)));
    const by = {}; for (const u in w.users) if (PEOPLE[u] && w.users[u].on && !w.users[u].deleted) (by[w.users[u].ou] = by[w.users[u].ou] || []).push(w.users[u].name);
    add(H.people, br(Object.keys(by).filter(g => by[g].length).map(g => `${T.sys.dept(g)}: ${by[g].join(', ')}`)));
    add(H.path, br(Object.keys(w.shares).map(s => w.dfs ? `\\\\${Sys.DOM}\\files\\${s}` : `\\\\${w.srv[w.shares[s].srv].name}\\${s}`))); add(H.rights, H.rightsText);
    add(H.dhcp, `${d.from} ${T.sys.b.to.toLowerCase()} ${d.to}`); add(H.opts, [d.gw, d.dns1, d.dns2].filter(Boolean).join(', ')); if (!w.bare) add(H.printer, H.printerText(w.srv[w.prn.srv].name));
    if (w.size > 1) { add(H.intranet, H.intranetText); const acc = []; for (const s in w.srv) for (const k in w.srv[s].svc) if (w.srv[s].svc[k].acct) acc.push(`${w.srv[s].svc[k].acct}: ${Sys.SERVICE[k]}, ${w.srv[s].name}`); if (w.tasks) acc.push('svc-task: ' + T.sys.tool.ts[0]); add(H.svc, br(acc)); }
    add(H.security, H.securityText); if (w.vm) { add(H.hosts, H.hostsText); add(H.backup, H.backupText); } if (w.lx) { add(H.cloud, H.cloudText); add(H.linux, H.linuxText); }
    if (L.tools.includes('hw')) { const B = T.sys.hw.book; add(B.beeps, br(T.sys.hw.codes.map(([a, b]) => `${a}: ${b}`))); add(B.mem, B.memText); add(B.power, B.powerText); add(B.card, B.cardText); add(B.disks, B.disksText); }
    return rows;
  }
  /* The company that works only in the cloud */
  function cloudPlan(T, L, w) {
    const H = T.sys.book, B = T.sys.ms.book, by = {}, br = a => a.join('<br>'); Object.keys(w.pcs).forEach((u, i) => { if (w.users[u].on) (by[w.users[u].ou] = by[w.users[u].ou] || []).push(`${w.users[u].name}, ${101 + i}`); });
    return [[B.firm, B.firmText], [H.people, br(Object.keys(by).map(g => `${T.sys.dept(g)}: ${by[g].join('; ')}`))], ...B.rows, ...['lost', 'left', 'stolen'].map(k => [T.sys.ms.run[k][2], `<ol>${Object.values(T.sys.ms.run[k][1]).map(x => `<li>${x}</li>`).join('')}</ol>`])];
  }
  const cache = {};
  function texts(T, L) {
    if (L.full) return T.tickets[L.id];      // the project with two sides
    const id = [L.id, L.seed, L.rank, T.lang].join('|'); if (cache[id]) return cache[id];
    const M = T.sys.menu, t = L.card ? L.card(T) : L.id === 'rnd' ? [M.randomTitle(L.seed), M.randomTopics + ', ' + M.randomLevel[L.rank], M.randomStory(L.steps.length), M.randomQuote] : T.sys.level[L.id];
    if (['rnd', 'day'].includes(L.id)) for (const k in cache) if (k.startsWith(L.id + '|')) delete cache[k];
    const out = { title: t[0], topics: t[1], story: t[2], quote: t[3], steps: steps(T, L), get plan() { return this.rows = this.rows || plan(T, L); } };
    return cache[id] = out;
  }

  /* ----- one need of one person on its way through the seven stages ----- */
  const shown = (x, need) => (x.tests.find(t => t.id === need) || x.tests.find(t => !t.ok && t.r === x.bad) || x.tests.find(t => t.id.startsWith('share')) || x.tests[0]).r;
  const stops = u => u === 'cust' ? ['pc', 'dns', 'srv'] : ['pc', 'dhcp', 'dns', 'dc', 'srv'];
  const trail = (u, r) => { const all = stops(u), end = r.ok ? r.at === 'dc' ? 'dc' : 'srv' : { 1: 'pc', 2: u === 'cust' ? 'pc' : 'dhcp', 3: 'dns', 4: 'dc', 5: 'dc' }[r.stage] || 'srv'; return all.slice(0, all.indexOf(end) + 1); };
  const endName = (T, w, r) => { const k = r.need.split(':')[0], S = T.sys.strip; if (w.ms) return T.sys.ms.at[{ mail: 'mail', box: 'mail', teams: 'teams', own: 'teams', guest: 'teams', files: 'files', sync: 'files' }[k] || 'firm']; if (k === 'internet') return S.net; if (k === 'mail') return S.cloud; if (w.srv[r.at]) return w.srv[r.at].name; return k === 'shop' ? 'LX1' : k === 'intranet' ? 'WEB1' : k === 'print' ? w.srv[w.prn.srv].name : w.shares[r.need.slice(6)] ? w.srv[w.shares[r.need.slice(6)].srv].name : S.srv; };
  function path(T, w, all, u, need) {
    const x = all.find(y => y.pc === u), r = shown(x, need), done = trail(u, r), S = w.ms ? { ...T.sys.strip, ...T.sys.ms.strip } : T.sys.strip;
    return { who: all.map(y => `<button data-host="${y.pc}" aria-pressed="${y.pc === u}" class="${y.ok ? 'ok' : 'bad'}">${name(T, y.pc)} <i>${y.ok ? '✓' : '✕'}</i></button>`).join(''), strip: stops(u).map((d, i) => (i ? `<i class="${done.includes(d) ? '' : 'gap'}"></i>` : '') + `<span data-st="${d}"><b></b>${d === 'pc' ? (w.pcs[u] ? w.pcs[u].name : T.sys.cust) : d === 'srv' ? endName(T, w, r) : S[d]}</span>`).join('') + '<em class="dot"></em>' };
  }
  function stages(T, w, all, u, need, sel) {
    const E = w.ms ? { ...T.sys, ...T.sys.ms.stages } : T.sys, x = all.find(y => y.pc === u), r = shown(x, need), i = sel !== null ? sel : r.ok ? 6 : r.stage - 1, state = n => r.ok || n + 1 < r.stage ? 'ok' : n + 1 === r.stage ? 'bad' : 'wait', text = n => ({ ok: E.stageOk[n], bad: r.code && E.code[r.code][0], wait: E.stageWait }[state(n)]);
    return `<div class="layers">${E.stage.map((s, n) => `<button class="layer ${state(n)}" data-layer="${n}" aria-pressed="${sel === n}" title="${s}: ${text(n)}" aria-label="${n + 1} ${s}: ${text(n)}, ${T.osi.state[state(n)]}"><b>${n + 1}</b><span>${s}</span><small>${text(n)}</small><i>${{ ok: '✓', bad: '✕', wait: '·' }[state(n)]}</i></button>`).join('')}</div>` +
      `<div class="detail${sel === null ? ' auto' : ''}"><h3>${i + 1} ${E.stage[i]}</h3><p>${E.stageWhat[i]}</p><dl><dt>${E.stageTools}</dt><dd>${E.stageCheck[i]}</dd><dt>${E.stageHead}</dt><dd>${name(T, u)}, ${needName(T, r.need)}: ${state(i) === 'bad' ? E.code[r.code][1] : text(i)}</dd></dl><button class="close" data-close="1">${T.osi.close}</button></div>`;
  }

  /* ----- calls and work orders ----- */
  const said = (T, x, L) => !x.bad ? T.sys.works : L && L.special === 'silent' ? T.sys.rule.silentNo : T.sys.code[x.bad.code][2];
  const late = (L, closed) => L.steps.filter(s => { const i = closed.indexOf(s.id); return i >= 0 ? i + 1 > s.p.due : closed.length >= s.p.due; });
  /* The deadline of a call in a few words, and the call that comes next */
  const deadline = (T, L, closed, s) => late(L, closed).includes(s) ? T.sys.due.late : closed.includes(s.id) ? T.sys.due.ok : T.sys.due.by(s.p.due, L.steps.length);
  function nextCall(T, L, closed, s) {
    const D = T.sys.due, c = X.call(L, s), order = texts(T, L).steps[s.id].order, on = closed.includes(s.id);
    return `<b>${D.next}: ${s.p.all ? D.all : name(T, c.u)}</b><p>${on ? D.rest + ' ' + order : `${c.code ? T.sys.code[c.code][2] : order}<br>${D.limit}: ${deadline(T, L, closed, s)}`}</p>`;
  }
  function calls(T, L, w, all, u, need, closed, used) {
    const E = T.sys, t = texts(T, L), D = E.due, R = E.rule, orders = L.steps.filter(s => s.strict && !s.p.due && s.here(w)), miss = L.special === 'calls' ? late(L, closed) : [], head = (h, p) => `<h2>${h}</h2><p class="dim">${p}</p>`; let out = '';
    if (L.waves) out += head(R.round(w.wave + 1, L.waves.length), L.more(w) ? R.roundSub : R.roundLast);
    if (L.only) out += `<div class="cmdbox"><h2>${E.only.head}</h2><p><b>${used || 0}</b> ${E.only.so(L.medal)}</p><p class="dim">${E.only.rule}</p></div>`;
    if (L.limit) out += head(R.window(w.n, L.limit), R.windowSub);
    if (L.special === 'silent') out += head(R.silent, R.silentSub);
    if (L.special === 'calls') out += `<h2>${D.head}</h2><p class="dim">${D.sub}</p><ol class="dues">${L.steps.map(s => { const c = X.call(L, s), i = closed.includes(s.id), bad = miss.includes(s); return `<li class="${i && s.done(w) ? 'done' : ''}"><div><b>${s.p.all ? D.all : name(T, c.u)}</b><p>${c.code ? E.code[c.code][2] : t.steps[s.id].order}</p>${i && !s.done(w) ? `<p class="dim">${D.rest} ${t.steps[s.id].order}</p>` : ''}</div><span class="${bad ? 'shut' : i ? 'free' : ''}">${bad ? D.late : i ? '✓ ' + D.ok : D.by(s.p.due, L.steps.length)}</span></li>`; }).join('')}</ol>`;
    out += `<h2>${L.special === 'silent' ? R.silentWho : E.people}</h2>${L.full ? `<p class="dim">${E.two.speak}</p>` : ''}<ul class="calls">${all.map(x => {
      const on = x.pc === u, r = shown(x, need);
      return `<li class="${x.ok ? 'done' : ''}"><button class="head" data-host="${x.pc}" aria-expanded="${on}"><span>${name(T, x.pc)}${PEOPLE[x.pc] ? `<small>${E.dept((w.users[x.pc] || {}).ou || PEOPLE[x.pc][1])}${w.pcs[x.pc] ? ', ' + w.pcs[x.pc].name : ''}</small>` : ''}</span><em>${said(T, x, L)}</em><i>${x.ok ? '✓' : '✕'}</i></button>` +
        (on ? `<div class="chips" role="group" aria-label="${E.look}">${x.tests.map(y => `<button data-need="${y.id}" aria-pressed="${y.r === r}" class="${y.ok ? 'ok' : 'bad'}">${needName(T, y.id)} <i>${y.ok ? '✓' : '✕'}</i></button>`).join('')}</div>` : '') + '</li>';
    }).join('')}</ul>`;
    if (orders.length || L.special !== 'calls') out += `<h2>${E.orders}</h2>` + (orders.length ? `<p class="dim">${E.ordersSub}</p><ul class="orders">${orders.map(s => `<li class="${s.done(w) ? 'done' : ''}"><i>${s.done(w) ? '✓' : ''}</i><span>${t.steps[s.id].order}</span></li>`).join('')}</ul>` : `<p class="dim">${E.noorders}</p>`);
    return `<div class="callsview">${out}</div>`;
  }
  function gap(T, L, w, g) {
    if (g.step) return texts(T, L).steps[g.id].order; if (g.wave) return T.sys.rule.wait;
    if (g.x) { const a = w.srv[g.x.a] ? w.srv[g.x.a].name : w.users[g.x.a] ? w.users[g.x.a].name : g.x.a; return T.sys.excess[g.x.id](a, g.x.b); }
    return T.sys.reply.chaos(server(w, g.c.m), name(T, g.c.u), needName(T, g.c.n || g.c.r.need));
  }
  function diagnosis(T, L, w, all, u, need) {
    const x = all.find(y => y.pc === u), r = shown(x, need), bad = all.filter(y => !y.ok), E = T.sys; if (bad.length && L.special === 'silent') return E.rule.silentSub;
    if (!bad.length) { const open = X.gaps(L, w); return open.length ? `${E.state.gaps}</p><ul>${open.map(g => `<li>${gap(T, L, w, g)}</li>`).join('')}</ul><p>` : E.state.all; }
    if (x.ok) return `${E.works} ${bad.map(y => name(T, y.pc)).join(', ')}: ${E.code[bad[0].bad.code][1]}`;
    return `${needName(T, (r.ok ? x.bad : r).need)}: ${E.code[(r.ok ? x.bad : r).code][1]}`;
  }

  /* ----- glossary ----- */
  function words(T, open) { const M = T.sys.menu; return `<details class="words"${open ? ' open' : ''}><summary><h3>${M.words}</h3></summary><p class="dim">${M.wordsSub}</p><label class="sr" for="find">${M.search}</label><input id="find" type="search" placeholder="${M.search}" autocomplete="off"><dl>${T.sys.words.slice().sort((a, b) => a[0].localeCompare(b[0], T.lang2)).map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl><p class="none" hidden>${M.nothing}</p></details>`; }
  function find(box, text) { const q = text.trim().toLowerCase(); let n = 0; box.querySelectorAll('dl > div').forEach(d => { const hit = d.textContent.toLowerCase().includes(q); d.hidden = !hit; n += hit; }); box.querySelector('.none').hidden = n > 0; }

  /* The texts of any level, also of the network levels */
  const textsOf = (T, L) => L.sys ? texts(T, L) : T.tickets[L.id];

  const Desk = { texts, textsOf, name, needName, shown, stops, trail, path, stages, calls, gap, diagnosis, late, deadline, nextCall, said, words, find };
  if (node) module.exports = Desk; else root.Desk = Desk;
})(typeof globalThis !== 'undefined' ? globalThis : this);
