"""Every ticket with every page: does everything fit, is nothing cut off or on top of each other, is the text readable? Takes pictures.
python <kit>/helpers/browser.py run tests/looks.py pc|small|big|phone|turned|tiny de|en net1|net2|sys1|sys2|sys3|sys4 [picture folder]
turned = a phone held sideways, tiny = the smallest phones. check = the list for phones, ask = the interview training with every question, hw1 and hw2 = the ten hardware tickets with every part of every PC, closed and open, ms1 and ms2 = the ten cloud tickets with every page, every person and every team, ps1 and ps2 = the ten tickets with commands only and the longest answers of the window, net1 = the first ten tickets and the project, net2 = the 18 levels from the library, sys1 to sys4 = the company levels, talk = the call and the ticket note of all levels and the backup file, skill1 to skill4 = weak spots and practice tickets of every topic"""
import pathlib, sys
import engine
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
SIZE, LANG, PART = sys.argv[1:4]
OUT = pathlib.Path(sys.argv[4]) if len(sys.argv) > 4 else None
W, H = {'pc': (1366, 700), 'small': (1100, 620), 'big': (1920, 1000), 'phone': (375, 740), 'turned': (740, 360), 'tiny': (320, 568)}[SIZE]; TOUCH = SIZE in ('phone', 'turned', 'tiny')
THEME = 'day' if LANG == 'de' else 'night'
faults = checks = 0
MEASURE = r"""() => {
  const out = [], seen = e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  const real = REAL;   // not innerWidth: if a page is too wide, a phone makes its window wider, too
  if (document.documentElement.scrollWidth > real) out.push('page too wide by ' + (document.documentElement.scrollWidth - real));
  const holds = 'header, .tabs, .bar, .bar > div, #out, .big, .set, .who, .strip, .row, .acts, .layers, .ticket, .tickets li, .top, .head, .loose, .chart, .grid, #tool, .sec, .net, .fs, .fw, .shop, .matrix, .chips, .line, .facts, .page, .plan table, .adm, .apps, .work, .split, .tree, .obj, .mini, .ticks, .sv, .acct, .events li, .career > div, .chapter, .words, .levels, .callsview, .dues li, .orders li, .term, .talk, .talk section, .chat, .chat p, .asks, .areas, .choice, .choice label, .options, .exam, .keep, .keep .box, .keep .pair, .skills, .skills .box, .skills li, .skills .cols, .hw, .hwr, .hwstate, .onepart, .safe li, .chk, .mscols, .mscols > div, .msrun, .msrun li, .fw li';
  for (const e of document.querySelectorAll(holds)) if (seen(e) && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'table') out.push('cut off: ' + (e.id || e.className || e.tagName) + ' ' + (e.scrollWidth - e.clientWidth));
  const box = document.querySelector('#tool'); for (const e of document.querySelectorAll('#tool table, #room table')) if (seen(e)) if (e.offsetWidth > e.parentElement.clientWidth + 1) out.push('table too wide: ' + e.className + ' ' + (e.offsetWidth - e.parentElement.clientWidth));
  for (const e of document.querySelectorAll('button')) if (seen(e) && !e.closest('.layers') && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2)) out.push('button text too long: ' + e.textContent.trim().slice(0, 40));
  if (navigator.maxTouchPoints) for (const e of document.querySelectorAll('input:not([type=checkbox], [type=radio], [type=file]), select, textarea')) if (seen(e) && parseFloat(getComputedStyle(e).fontSize) < 16) out.push('an iPhone zooms in at this field: ' + (e.dataset.cfg || e.id || e.className));
  for (const e of document.querySelectorAll('.recs input')) if (seen(e) && e.scrollWidth > e.clientWidth + 1) out.push('address too long: ' + e.value);
  for (const e of document.querySelectorAll('.fs input')) if (seen(e) && e.scrollWidth > e.clientWidth + 1) out.push('field too short: ' + e.dataset.cfg);
  const said = [...document.querySelectorAll('#tool p')].filter(seen).map(e => e.textContent).filter(x => x.length > 40); said.forEach((x, i) => { if (said.indexOf(x) !== i) out.push('same text twice: ' + x.slice(0, 40)); });
  for (const e of document.querySelectorAll(innerWidth > 1230 ? '.layer small, .layer span' : innerWidth > 1050 ? '.layer span' : '.none')) if (seen(e) && e.scrollWidth > e.clientWidth + 1) out.push('layer text cut: ' + e.textContent);
  // the text of a drop-down list has to fit beside its arrow, tabs fill the row on phones, no empty gap above a page
  const pen = document.createElement('canvas').getContext('2d');
  for (const e of document.querySelectorAll('select')) if (seen(e) && e.selectedOptions[0]) { const c = getComputedStyle(e); pen.font = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`; const need = pen.measureText(e.selectedOptions[0].text).width + parseFloat(c.paddingLeft) + parseFloat(c.paddingRight) + 22; if (need > e.clientWidth) out.push('list text cut: ' + e.selectedOptions[0].text + ' ' + Math.round(need - e.clientWidth)); }
  const tabs = document.querySelector('#tabs'); if (seen(tabs) && innerWidth <= 1050) { if (tabs.offsetWidth < tabs.parentElement.clientWidth - 45) out.push('tabs do not fill the row'); if (seen(box) && box.getBoundingClientRect().top - tabs.getBoundingClientRect().bottom > 24 && !document.querySelector('#say').textContent) out.push('empty gap under the tabs'); }
  // the names of the stations must not touch each other
  const names = [...document.querySelectorAll('#strip span')].filter(seen).map(e => { const r = document.createRange(); r.selectNodeContents(e); return [e.textContent, r.getBoundingClientRect()]; }); names.forEach(([t, r], i) => { const n = names[i + 1]; if (n && r.right > n[1].left - 2 && Math.abs(r.top - n[1].top) < 8) out.push('stations touch: ' + t + ' / ' + n[0]); });
  // no label under a cable. A cable with a loose end may hang in front of something
  const hangs = l => { const c = l.dataset.cable && Game.state.w.cables[l.dataset.cable]; return c && !(c.a && c.b); };
  for (const line of document.querySelectorAll('path.cable')) if (seen(line) && !hangs(line)) { const m = line.getScreenCTM(), n = line.getTotalLength(), texts = [...line.ownerSVGElement.querySelectorAll('text')].map(t => [t.textContent, t.getBoundingClientRect()]);
    for (let d = 0; d <= n; d += 4) { const p = line.getPointAtLength(d).matrixTransform(m); for (const [t, r] of texts) if (p.x > r.left + 1 && p.x < r.right - 1 && p.y > r.top + r.height * .25 && p.y < r.bottom - r.height * .25) out.push('label under a cable: ' + t); } }
  // the exact place of a text in a drawing. getBoundingClientRect of Firefox only knows whole pixels
  const exact = t => { const b = t.getBBox(), m = t.getScreenCTM(), p = [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]].map(([x, y]) => new DOMPoint(x, y).matrixTransform(m)), xs = p.map(q => q.x), ys = p.map(q => q.y); return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) }; };
  // texts in the drawings: inside the picture, inside their screen, not on top of each other
  for (const svg of document.querySelectorAll('#scene, #rack, .pcpic')) {
    if (!seen(svg)) continue;
    const all = [...svg.querySelectorAll('text')].filter(t => t.textContent.trim()).map(t => ({ t: t.textContent, r: exact(t), e: t })), k = svg.getScreenCTM().a, s = svg.getBoundingClientRect();
    all.forEach((a, i) => {
      if (a.r.left < s.left - 1 || a.r.right > s.right + 1 || a.r.top < s.top - 1 || a.r.bottom > s.bottom + 1) out.push('outside the picture: ' + a.t);
      const m = a.e.closest('.monitor'), c = m && m.querySelector('.screen').getBoundingClientRect(); if (c && (a.r.left < c.left - 1 || a.r.right > c.right + 1)) out.push('wider than its screen: ' + a.t);
      all.slice(i + 1).forEach(b => { if (Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 2 * k && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 6 * k) out.push('texts overlap: ' + a.t + ' / ' + b.t); });
    });
  }
  // contrast of text on plain backgrounds
  const rgb = c => { const m = c.match(/[\d.]+/g).map(Number); return m.length < 4 ? [...m, 1] : m; }, lum = c => { const f = c.slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2] };
  const back = e => { for (; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c[3] > .95) return c; } return [255, 255, 255, 1]; };
  const bad = new Set();
  for (const e of document.querySelectorAll('body *:not(svg):not(svg *)')) { if (!seen(e) || e.disabled || ![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue; const a = lum(rgb(getComputedStyle(e).color)), b = lum(back(e)), r = (Math.max(a, b) + .05) / (Math.min(a, b) + .05); if (r < 4.5) bad.add((e.className || e.tagName) + ' "' + e.textContent.trim().slice(0, 18) + '" ' + r.toFixed(1)); }
  bad.forEach(x => out.push('hard to read: ' + x));
  // headings for screen readers: one h1 at the top, and no level is skipped on the way down
  const heads = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')].filter(e => seen(e) && e.textContent.trim()); if (!heads.length || heads[0].tagName !== 'H1' || heads.filter(e => e.tagName === 'H1').length !== 1) out.push('the page needs one h1 at the top');
  heads.forEach((e, i) => { if (i && +e.tagName[1] > +heads[i - 1].tagName[1] + 1) out.push('heading level skipped: ' + heads[i - 1].tagName + ' ' + heads[i - 1].textContent.trim().slice(0, 24) + ' > ' + e.tagName + ' ' + e.textContent.trim().slice(0, 24)); });
  if (/undefined|\[object|NaN/.test(document.body.innerText + [...document.querySelectorAll('svg text')].map(t => t.textContent).join())) out.push('a text is missing');
  return [...new Set(out)] }"""
# all pages of a ticket: start and end of the room, every device, every app, bench, longest help step, result
PAGES = r"""id => { Game.play(id, true); const S = Game.state, L = Game.level, out = ['room'], kinds = {}; if (L.repair) out.push('bench');
  for (const d in L.admin || {}) out.push('dev ' + d);
  for (const p of L.pcs) { S.host = p; Game.show('pc'); document.querySelectorAll('[data-app]').forEach(b => { const k = p.replace(/\d+/, '') + b.dataset.app; if (!kinds[k]) { kinds[k] = 1; out.push('pc ' + p + ' ' + b.dataset.app); } }); }
  for (const d in Game.state.w.ios || {}) out.push(...['show vlan brief', 'show interfaces status', 'show interfaces trunk', 'show running-config', 'show power inline', 'show mac address-table', '?', 'sw ?', 'conf t'].map((x, i) => 'ios ' + d + ' ' + i)); if (L.admin && Object.values(L.admin).flat().some(x => ['publish', 'six', 'nets'].includes(x))) out.push('done router');
  return [...out, 'help', 'solved', ...Object.keys(L.admin || {}).filter(() => id === 'p50').map(d => 'dev ' + d), 'win']; }"""
# company levels: calls, the place of every step in its tool, handbook, longest help step, solved, result. Level l48 also shows every tool and every kind of page
SYSPAGES = r"""id => { Game.play(id, true); const L = Game.level, out = ['calls', ...L.steps.map(s => 'step ' + s.id), 'plan', 'help', 'solved', 'win'];
  if (L.grade === 'hw') for (const u of L.pcs) out.push(...['power', 'screen', 'mem', 'disk'].map(x => `pc ${u} ${x} closed`), ...['power', 'screen', 'board', 'cpu', 'mem', 'gpu', 'disk', 'bat'].flatMap(x => [`pc ${u} ${x} open`, `pc ${u} ${x} live`]));
  if (L.grade === 'ms') for (const how of ['now', 'done']) out.push(...L.pcs.slice(0, 3).concat(L.run ? L.run[1] : []).flatMap(u => ['people', 'mail'].map(x => `cloud ${how} ${x} ${u}`)), ...['log', 'mail', 'firm'].map(x => `cloud ${how} ${x} info`), ...(id === 'm6' || id === 'm7' ? Object.keys(Game.state.w.ms.team) : ['Sales']).map(x => `cloud ${how} files ${x}`));
  if (id === 'm1') out.push(...Object.keys(Texts.en.sys.err).filter(k => k.startsWith('ms')).map(k => 'cloud bad ' + k), ...Object.keys(Texts.en.sys.ms.did).map(k => 'cloud ok ' + k));
  if (L.grade === 'ps') out.push(...L.steps.map((s, i) => 'typed ' + i), ...(id === 'k1' ? ['Get-Command', 'Get-Help', 'New-NetFirewallRule', 'Set-GPPermission', 'Get-WinEvent'].map(c => 'line ' + c) : []));
  if (id === 'l48') out.push(...L.tools.map(t => 'tool ' + t), ...['user|henry', 'ou|groups;group|Sales', 'ou|pcs;comp|' + L.pcs[0], 'ou|bin', 'ou|New', 'ou|root'].map(u => 'tool ad ' + u), 'tool gp ou|Sales', 'tool gp gpo|dSales'); return out; }"""
SYSSHOW = r"""([id, page]) => { const [view, a, b] = page.split(' '), pc = innerWidth > 1050; Game.play(id, true); const S = Game.state, L = Game.level, t = Texts[document.documentElement.lang], ui = u => Object.assign(S.ui, u);
  if (view === 'pc') { const [, , part, how] = page.split(' '); ui({ tool: 'hw', m: a, part }); if (how !== 'closed') ['hwoff', 'hwearth', 'hwopen', ...(how === 'live' ? ['hwstart'] : [])].forEach(o => Console.run(S.w, o + '|' + a)); if (how === 'live' && part === 'mem' && HW.running(S.w.pcs[a])) Console.run(S.w, 'hwmemtest|' + a); const op = how === 'live' ? 'hwstart' : 'hwopen', told = how === 'closed' ? null : Console.told(t, S.w, op + '|' + a); if (told) S.ui.msg = ['ok', told.text]; S.w.pcs[a].hw && (S.w.pcs[a].hw.open = how !== 'closed'); return Game.show(pc ? 'calls' : 'room'); }
  if (view === 'cloud') { const [, how, x, who] = page.split(' '); if (how === 'bad' || how === 'ok') ui({ tool: 'ms', part: 'people', user: L.pcs[0], msg: [how, how === 'bad' ? t.sys.err[x] : t.sys.ms.did[x]] }); else { if (how === 'done') L.steps.forEach(s => s.solve(S.w)); ui({ tool: 'ms', part: x, user: S.w.users[who] ? who : L.pcs[0], mbox: who === 'info' ? 'info' : '', team: who }); } return Game.show(pc ? 'calls' : 'room'); }
  if (view === 'typed' || view === 'line') { const s = L.steps[+a] || L.steps[0], sh = view === 'typed' ? s.tool : 'ps', line = view === 'typed' ? Cmds.look(s) : a === 'New-NetFirewallRule' || a === 'Set-GPPermission' ? 'Get-Help ' + a : a === 'Get-WinEvent' ? Cmds.example(a) : a; ui({ tool: sh }); S.term[sh] = Shell[sh](S.w, line, t.sys).out; S.cmds = 12; return Game.show(pc ? 'calls' : 'room'); }
  if (view === 'calls' || view === 'plan') return Game.show(view);
  if (view === 'step') { const s = L.steps.find(x => x.id === a); while (!s.here(S.w)) L.next(S.w, true); ui({ group: '', comp: '', gpo: '', ...s.ui, tool: s.tool }); if (s.p.u && L.pcs.includes(s.p.u)) S.host = s.p.u; return Game.show(pc ? 'calls' : 'room'); }
  if (view === 'tool') { ui({ tool: a, ...Object.fromEntries((b || '').split(';').filter(Boolean).map(x => x.split('|'))) }); if (a === 'ps' || a === 'sh') S.term[a] = Shell[a](S.w, a === 'ps' ? 'Get-ADUser -Filter *' : 'df -h', t.sys).out; return Game.show(pc ? 'calls' : 'room'); }
  if (view === 'help') { const x = Desk.texts(t, L).steps, long = Object.keys(x).sort((c, d) => x[d].solution.join().length - x[c].solution.join().length)[0]; S.open = long; S.help[long] = 2; return Game.show('help'); }
  L.steps.forEach(s => s.solve(S.w)); S.closed = L.steps.map(s => s.id); if (view === 'solved') return Game.show('calls');
  S.won = { time: 754 }; Game.show('win'); }"""
SHOW = r"""([id, page]) => { const S = Game.state, L = Game.level, c = S.w.cables, [view, a, b] = page.split(' '); S.won = null;
  if (view === 'room') { Game.play(id, true); return Game.show('room'); }
  if (view === 'bench') { const x = c[L.repair]; x.a = x.b = null; x.ends.b = { wires: null }; return Game.show('bench'); }
  if (view === 'dev') { S.dev = a; return Game.show('dev'); }
  if (view === 'done') { L.steps.forEach(s => s.solve(S.w)); S.dev = a; return Game.show('dev'); }
  if (view === 'ios') { S.dev = a; S.ios = {}; Game.show('dev'); const go = l => { document.querySelector('#cmd').value = l; document.querySelector('.ios button').click(); }; ({ 6: ['en', '?'], 7: ['en', 'conf t', 'int ran gi0/1-4', 'switchport ?'], 8: ['conf t', 'en', 'switchport mode access'] }[b] || ['en', ['show vlan brief', 'show interfaces status', 'show interfaces trunk', 'show running-config', 'show power inline', 'show mac address-table'][b]]).forEach(go); return; }
  if (view === 'pc') { S.host = a; S.app = b; Game.show('pc'); const P = S.pcs[a]; if (b === 'web') P.page = L.routerPage ? { ok: true, ip: '192.168.10.1', at: 'router', name: 'x' } : { ok: false, code: 'cert', step: 'tls', name: 'x' }; if (b === 'cmd') P.term = runCommand(S.w, a, Texts[document.documentElement.lang].cmd, 'ipconfig /all').map(x => x.text); return Game.show('pc'); }
  if (view === 'help') { const t = Texts[document.documentElement.lang].tickets[id].steps, long = Object.keys(t).sort((x, y) => t[y].solution.join().length - t[x].solution.join().length)[0]; S.open = long; S.help[long] = 2; return Game.show('help'); }
  L.steps.forEach(s => s.solve(S.w)); if (L.apply) L.apply(S.w);
  if (view === 'solved') { S.host = L.pcs[0]; S.open = null; return Game.show(innerWidth > 1050 ? 'help' : 'room'); }
  S.won = { time: 754, slow: true }; Game.show('win'); }"""
with sync_playwright() as p:
    b = engine.launch(p)
    ctx = b.new_context(**engine.options(viewport={'width': W, 'height': H}, is_mobile=TOUCH, has_touch=TOUCH, reduced_motion='reduce'))
    try:
        page = ctx.new_page(); page.set_default_timeout(12000 * engine.WAIT); errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.add_init_script(f"localStorage.setItem('ng-lang','{LANG}');localStorage.setItem('ng-theme','{THEME}');localStorage.setItem('ng-sound','off');localStorage.setItem('ng-talk','{"on" if PART[:4] == "talk" else "off"}')")
        page.goto((ROOT / 'index.html').as_uri()); page.evaluate('document.fonts.ready.then(() => 0)')
        def look(name):
            global faults, checks
            found = page.evaluate(MEASURE.replace('REAL', str(W)))
            if not TOUCH:
                over = page.evaluate("[...document.querySelectorAll('#scene, #rack')].filter(s => s.getClientRects().length).map(s => Math.round(Math.min(s.clientWidth / 560, s.clientHeight / 520) * 100))")
                if over and min(over) < 45: found.append(f'room very small {over}')
            checks += 1
            if errors: found.append('script: ' + errors.pop())
            if found: faults += 1; print('FAIL', SIZE, LANG, name, found[:6])
            if OUT: page.screenshot(path=str(OUT / f'{SIZE}-{LANG}-{name.replace(" ", "-").replace("|", "-").replace(";", "-")}.png'), full_page=TOUCH)
        look(f'menu {PART}')
        if PART[:3] != 'net': page.evaluate("document.querySelectorAll('details').forEach(d => { d.open = true; })"); look(f'menu open {PART}')
        IDS = r"""part => { if (part === 'net1') return Kit.levels.filter(l => !l.sys && !l.made).map(l => l.id); if (part === 'net2') return Kit.levels.filter(l => l.made && l.grade !== 'nw').map(l => l.id); if (part.startsWith('nw')) return NwKinds.list.map(l => l.id).filter((x, i) => i % 2 === part.slice(2) - 1);
          if (part.startsWith('hw')) return SysLevels.hard.map(l => l.id).filter((x, i) => i % 2 === part.slice(2) - 1);
          if (part.startsWith('ms')) return SysLevels.cloud.map(l => l.id).filter((x, i) => i % 2 === part.slice(2) - 1);
          if (part.startsWith('ps')) return SysLevels.shells.map(l => l.id).filter((x, i) => i % 2 === part.slice(2) - 1);
          return Order.path.filter(l => l.sys).sort((a, b) => b.steps.length - a.steps.length).filter((l, i) => (i % 8 < 4 ? i % 4 : 3 - i % 4) === part.slice(3) - 1).map(l => l.id); }"""
        if PART[:4] == 'talk':
            # every question of every level, then every step in the note. The longest texts are on the page at the same time
            TALK = r'''([id, what, n]) => { if (what === 'call') { Game.play(id, true); const t = Game.state.talk; if (!t) return 0; t.asked = t.list.slice(); t.pick = n ? t.areas[0] : t.job ? 'buy' : [...'pnas'].find(a => !t.areas.includes(a)) || 'p'; Game.render(); return 1; }
              if (!n) { Game.play(id, true); if (Game.state.talk) Game.state.talk.open = false; Game.level.steps.forEach(s => s.solve(Game.state.w)); Game.state.won = { time: 9 }; Game.state.view = Game.state.side = 'win'; }
              const s = Game.level.steps[n], S = Game.state; S.report = Talk.report(Game.level, n, false, s.id); S.report.shown = n % 2 === 0; Talk.parts(S.report).forEach(p => { S.report.pick[p] = p === 'msg' ? 'tech' : '1'; }); Game.render(); return Game.level.steps.length - n - 1; }'''
            ids = page.evaluate("Kit.levels.map(l => l.id)")[int(PART[4:]) - 1::4]
            for id in ids:
                if page.evaluate(TALK, [id, 'call', 0]): look(f'{id} call')
                n = 0
                while page.evaluate(TALK, [id, 'note', n]): look(f'{id} note {n}'); n += 1
                look(f'{id} note {n}')
            page.evaluate("Game.state.report.open = false; Game.state.report.shown = true; Game.render()"); look('result with call and note')
            page.evaluate("localStorage.setItem('ng-solved', JSON.stringify(Object.fromEntries(Kit.levels.map(l => [l.id, { time: 754, hints: 12, solutions: 3, exam: 812, call: 1, note: 1 }]))))"); page.reload()
            page.set_input_files('#file', {'name': 'x.json', 'mimeType': 'application/json', 'buffer': page.evaluate("Keep.pack(JSON.parse(localStorage.getItem('ng-solved')), Kit.levels.map(l => l.id), '2026-12-28')").encode()}); page.wait_for_selector('#keep .load'); look('backup')
        if PART == 'check':
            for n, list in enumerate(('[]', '["cable","type","sound"]', '["cable","type","sound","turn","read","back"]')): page.goto(page.url.split('#')[0]); page.evaluate('l => { localStorage.setItem("ng-check", l); location.hash = "#phone"; }', list); page.reload(); look(f'list {n}')
            page.click('[data-do=menu]'); page.evaluate('() => { Check.forgets = () => true; Game.menu(); }'); look('Safari')
        if PART == 'ask':
            # every question open and closed, judged and once more, and the result
            for i, id in enumerate(page.evaluate('Ask.ALL.map(q => q.id)')):
                for how in (['closed', 'open', 'again'] if i % 6 == 0 else ['open']):
                    page.evaluate("([id, how]) => { const all = Ask.ALL.map(q => q.id), list = [id, ...all.filter(x => x !== id).slice(0, 9)], at = how === 'again' ? 10 : 0; localStorage.setItem('ng-ask', JSON.stringify({ seen: {}, round: { list: at ? [...list, id] : list, at, res: '2'.repeat(at) + (how === 'closed' ? '' : '0'), open: how !== 'closed' } })); }", [id, how]); page.reload(); page.click('[data-train=on]')
                    if how != 'closed': page.evaluate("document.querySelector('.asking details').open = true")
                    look(f'question {id} {how}')
            page.click('[data-train=next]'); look('result good'); page.evaluate("localStorage.setItem('ng-ask', JSON.stringify({ seen: {}, round: { list: ['pcdead', 'beep', 'models', 'phish', 'unknown', 'gdpr', 'time', 'service', 'ransom', 'sharedbox'], at: 9, res: '0100101010', open: true } }))"); page.reload(); page.click('[data-train=on]'); page.click('[data-train=next]'); look('result weak')
        if PART[:5] == 'skill':
            page.evaluate("localStorage.setItem('ng-solved', JSON.stringify(Object.fromEntries(Kit.levels.map((l, i) => [l.id, { time: 60, hints: i % 3, solutions: i % 2 }]))))"); page.reload(); look('skills'); page.click('[data-topics]'); look('skills all')
            for t in page.evaluate('Skill.TOPICS')[int(PART[5:]) - 1::4]:
                page.evaluate("t => { const s = JSON.parse(localStorage.getItem('ng-solved')); localStorage.setItem('ng-skill', JSON.stringify(Skill.start({ topics: { [t]: { log: '012340', day: '' } }, again: { p50: { n: 1, due: '2026-01-02', day: '2026-01-01' }, c1: { n: 0, due: '2026-01-02', day: '2026-01-01' }, c2: { n: 0, due: '2099-01-02', day: '2026-01-01' } }, set: null }, s, '2026-12-28', [t], 11))); }", t); page.reload(); look(f'skills {t}')
                for n in range(page.evaluate("JSON.parse(localStorage.getItem('ng-skill')).set.list.length")):
                    page.click('.today button'); net = not page.evaluate('!!Game.level.sys')
                    for v in page.evaluate(PAGES if net else SYSPAGES, 'day'): page.evaluate(SHOW if net else SYSSHOW, ['day', v]); look(f'{t} {n} {v}')
                    page.evaluate("Game.play('day', true); Game.level.steps[0].solve(Game.state.w); Game.refresh()"); page.click('#ask'); page.wait_for_selector('.win .score'); look(f'{t} {n} result'); page.evaluate('Game.menu()')
                look(f'skills {t} done')
        for id in page.evaluate(IDS, PART) if PART[:3] in ('net', 'sys', 'hw1', 'hw2', 'ms1', 'ms2', 'ps1', 'ps2', 'nw1', 'nw2') else []:
            lan = PART[0] == 'n'
            done = set()
            for v in page.evaluate(PAGES if lan else SYSPAGES, id):
                page.evaluate(SHOW if lan else SYSSHOW, [id, v]); look(f'{id} {v}{" 2" if v in done else ""}'); done.add(v)
        page.evaluate('Game.menu()'); look(f'menu 2 {PART}')
    finally: ctx.close()
print(f'{SIZE} {LANG} {PART}: {checks} views, {faults} faults')
