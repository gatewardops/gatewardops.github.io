/* The pictures: rooms, floor plan and network cabinet, drawn like models with a front, a top and a side. Draws only, decides nothing. use(level) chooses the positions of all ports.
   Colours: the variables --d-... in game.css, by day and by night. Everything above 0 and below 520 is only seen on tall screens, so nothing there may matter. */
(function (root) {
  'use strict';
  // port: x, y, direction in which the cable leaves. Loose plugs: x, y, direction of the cable, turn of the plug
  let POS = {}, REST = {}, L = null, X = {};
  const TEAM = { pc1: 80, pc2: 212, pc3: 344 }, SLOTS = { 1: [280], 2: [150, 400], 3: [95, 280, 465], 4: [80, 212, 344, 484] }, SPARE = { 2: [80, 340, 110], 3: [44, 214, 384, 90] };
  const SOCKETS = { reception: ['06', '07'], team: ['03', '04'] }, EIGHT = [1, 2, 3, 4, 5, 6, 7, 8], wireless = id => id === 'lap' || id === 'guest';
  function use(level) {
    if (L === level) return;
    L = level; POS = { 'router.lan': [488, 64, 0, 1], 'sw.up': [488, 282, 0, -1] }; X = {}; const r = level.room;
    const cables = Object.keys(level.world().cables).filter(c => ['blue', 'yellow', 'red', 'green'].includes(c));
    REST = { 'desk.a': [500, 472, -1, 0, 90], 'desk.b': [300, 472, 1, 0, -90], 'pc1.a': [60, 472, 1, 0, -90], 'pc1.b': [210, 472, -1, 0, 90], 'link.a': [330, 472, 1, 0, -90], 'link.b': [490, 472, -1, 0, 90] };
    const sp = SPARE[cables.length]; cables.forEach((c, i) => { const y = level.scene === 'floor' ? 500 : 430; REST[c + '.a'] = [sp[i], y, 0, 1, 0]; REST[c + '.b'] = [sp[i] + (sp[3] || sp[2]), y, 0, 1, 0]; });
    if (level.scene === 'floor') {
      POS['router.lan'] = [488, 48, 0, 1]; ['sa', 'sb', 'sc'].forEach((d, i) => { POS[d + '.u1'] = [420, 218 + i * 88, 0, -1]; POS[d + '.u2'] = [488, 218 + i * 88, 0, 1]; }); return;
    }
    for (let i = 1; i <= 8; i++) { POS['panel.0' + i] = [62 + (i - 1) * 56, 164, 0, 1]; POS['sw.' + i] = [62 + (i - 1) * 52, 282, 0, -1]; }
    if (level.server) POS['srv.eth'] = [170, 64, 0, 1];
    if (level.scene === 'reception') Object.assign(POS, { 'pc.eth': [322, 175, 0, 1], 'wall.06': [464, 341, 0, 1], 'wall.07': [518, 341, 0, 1] });
    if (level.scene === 'team') { for (const p in TEAM) POS[p + '.eth'] = [TEAM[p] + 26, 172, 0, 1]; POS['printer.eth'] = [506, 172, 0, 1]; }
    if (r) { X = {}; r.items.forEach((id, i) => { X[id] = SLOTS[r.items.length][i]; if (!wireless(id)) POS[id + '.eth'] = [X[id] + 26, 172, 0, 1]; }); }
    if (r && !r.hub) r.items.filter(id => !wireless(id)).forEach((id, i) => { POS['wall.' + r.sockets[i]] = [X[id] + 26, 340, 0, 1]; });
    if (level.scene === 'team' || (r && r.hub)) { const d = r ? r.hub : 'ds', n = r ? r.ports : 6; for (let i = 1; i <= n; i++) POS[d + '.' + i] = [60 + (i - 1) * 58, 324, 0, -1]; Object.assign(POS, { 'wall.03': [456, 340, 0, 1], 'wall.04': [510, 340, 0, 1] }); }
  }
  const sceneOf = id => ['desk', 'pc1', 'link'].includes(id) ? 'room' : 'rack';
  const portScene = p => /^(panel|sw|srv|router|sa|sb|sc)\./.test(p) ? 'rack' : 'room';

  const spot = (world, id, side) => { const p = world.cables[id][side]; return p ? POS[p] : REST[id + '.' + side]; };
  function curve(p, q) {
    const d = Math.hypot(p[0] - q[0], p[1] - q[1]), k = Math.max(30, Math.min(150, d * .45));
    return `M${p[0]} ${p[1]} C${p[0] + p[2] * k} ${p[1] + p[3] * k} ${q[0] + q[2] * k} ${q[1] + q[3] * k} ${q[0]} ${q[1]}`;
  }

  const { R, C, P, S, T, rim, box, grille, screw, fan } = root.Art, mid = 'middle';
  const tape = (x, y, t) => `<g class="tape">${R(x + 1.5, y + 2.5, t.length * 8.2 + 18, 24, '#000', 'opacity=".22"')}<rect x="${x}" y="${y}" width="${t.length * 8.2 + 18}" height="24"/><text x="${x + 9}" y="${y + 17}">${t}</text></g>`;
  const led = (x, y, state, w = 11, h = 6) => `<rect class="led ${state}" x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="1.500"/>`;
  /* an RJ45 port: metal frame, eight gold contacts, notch for the clip. It is upside down where the cable leaves upwards */
  const port = ([x, y, , way], frame = 'frame') => `<g transform="translate(${x} ${y})${way < 0 ? ' rotate(180)' : ''}">${R(-19, -18, 38, 38, frame, 'rx="2" ' + rim('line', 1.2))}<path class="hole" d="M-14.500 -13.500h29v20h-6.500v4h-4v4h-8v-4h-4v-4h-6.500z"/><path class="pins" d="${[-9.8, -7, -4.2, -1.4, 1.4, 4.2, 7, 9.8].map(d => `M${d} -13v9`).join('')}"/></g>`;
  const jack = (id, label, target) => { const [x, y] = POS[id]; return `<g class="port${target ? ' target' : ''}" data-port="${id}" role="button" tabindex="0" aria-label="${label}"><rect class="hit" x="${x - 26}" y="${y - 28}" width="52" height="56"/>${port(POS[id], /^(panel|wall)/.test(id) ? 'white' : 'frame')}</g>`; };
  /* a plug: clear plastic, the eight wires in the order of T568B, a rubber boot. bad = the plug is crushed, bare = there is none, the wires stick out */
  const WIRES = ['#f3a35c', '#ee7a12', '#79c98d', '#2166c9', '#8bb4ea', '#1f9d4d', '#c39a78', '#7a4a26'], hit = '<rect class="hit" x="-26" y="-26" width="52" height="56"/>';
  const boot = '<path class="boot" d="M-10 8.500h20l-2.500 14q-.5 5-5 5h-5q-4.500 0-5-5z"/><path class="ribs" d="M-8.500 14h17M-7.800 18h15.600M-7 22h14"/>', plugPic = bad => `<g${bad ? ' transform="rotate(7)"' : ''}><path class="shell" d="M-11 -13.500h22v23q0 2-2 2h-18q-2 0-2-2z"/>${WIRES.map((c, i) => S(`M${(-8.4 + i * 2.4).toFixed(1)} -6v14`, c, 1.7)).join('')}<path class="gold" d="${WIRES.map((c, i) => `M${(-8.4 + i * 2.4).toFixed(1)} -13v7`).join('')}"/>${boot}${bad ? '<path class="dent" d="M-11 -6l6 3-3.500 4.500 6.500 2.500-3 5.500h-4q-2 0-2-2z"/><path class="crack" d="M-12 -7l7 4-4 5 8 2.500-4 7M4 -13.500l3 6-3 3 4 5"/>' : ''}</g>`;
  const barePic = [[1, -9], [0, -12], [5, -4], [4, -1], [3, 2], [2, 5], [6, 9], [7, 12]].map(([w, x], i) => S(`M${x / 5} 9Q${x / 3} -2 ${x} ${-9 - (i % 3) * 2}`, WIRES[w], 2, 'stroke-linecap="round"')).join('') + '<path class="boot" d="M-5 8h10v20h-10z"/>';
  const line = (d, name, id = '') => ['shade', 'edge', 'cable', 'shine'].map(k => `<path class="${k} c-${name}"${id && ` data-cable="${id}"`} d="${d}"/>`).join('');
  const sign = (x, y, t, a) => { const w = t.length * 7.2 + 14; return `<g class="sign"><rect x="${a ? x - w / 2 : x}" y="${y - 16}" width="${w}" height="22" rx="3"/>${T(a ? x : x + w / 2, y, t, '', mid)}</g>`; };

  /* o: { t, world, held: 'blue.a'|null, light: port => 'on'|'slow'|'storm'|'', portName, status: {pc: {ok, text}}, host } */
  function cables(o, scene) {
    const { world: w, t } = o; let lines = '', plugs = '', notes = '';
    for (const id in w.cables) {
      const c = w.cables[id];
      if (c.locked) {
        if (!POS[c.a] || !POS[c.b] || portScene(c.a) !== scene || portScene(c.b) !== scene) continue;
        lines += line(id === 'uplink' ? 'M488 282 C 541 226 541 126 488 64' : curve(POS[c.a], POS[c.b]), 'fixed');
        for (const p of [c.a, c.b]) plugs += `<g class="plug fixed c-fixed" data-locked="${c.who}" transform="translate(${POS[p][0]} ${POS[p][1]}) rotate(${POS[p][3] < 0 ? 180 : 0})">${hit}${plugPic()}</g>`;
        continue;
      }
      if (sceneOf(id) !== scene) continue;
      lines += line(curve(spot(w, id, 'a'), spot(w, id, 'b')), id, id);
      for (const s of ['a', 'b']) {
        const p = c[s], key = id + '.' + s, [x, y] = spot(w, id, s), turn = p ? (POS[p][3] < 0 ? 180 : 0) : REST[key][4], e = c.ends[s], fault = e.bad ? t.room.crushed : e.wires ? '' : t.room.cut;
        plugs += `<g class="plug c-${id}${o.held === key ? ' held' : ''}" data-plug="${key}" role="button" tabindex="0" aria-label="${t.room.plug(t.room.cable[id], p && o.portName(p)) + (fault && ', ' + fault)}" transform="translate(${x} ${y}) rotate(${turn})">${hit}${e.wires ? plugPic(e.bad) : barePic}</g>`;
        if (fault) notes += p ? sign(x + 27, y + 4, fault) : sign(x, y + 38, fault, 1);
      }
    }
    return lines + plugs + notes + '<path class="drag"/>';
  }
  const jacks = (o, ids) => ids.map(id => jack(id, o.portName(id) + ', ' + (Net.cableAt(o.world, id) ? o.t.room.used : o.t.room.free), o.held && sceneOf(o.held.split('.')[0]) === portScene(id) && !Net.cableAt(o.world, id))).join('');

  /* ===== The room around the devices ===== */
  const ground = R(-600, -500, 1760, 940, 'wall') + R(-600, 430, 1760, 600, 'floor') + S([-3, -2, -1, 0, 1, 2, 3, 4, 5].map(i => `M${i * 130 + 90} 430L${i * 230 - 40} 760`).join('') + 'M-600 478H1160M-600 546H1160M-600 640H1160', 'tile', 1.2) + R(-600, 420, 1760, 12, 'skirt', rim('soft'));
  const duct = P('M-600 292l10 -7h1760v7z', 'platetop', rim('soft')) + R(-600, 292, 1760, 82, 'duct', rim('soft', 1)) + S('M-600 299H1160M-600 367H1160', 'tile', 1);
  const schuko = (x, used) => R(x - 27, 306, 54, 54, 'plate', 'rx="4" ' + rim('soft', 1.2)) + C(x, 333, 20, 'metal', rim('soft', 1.2)) + (used ? C(x, 333, 13, '#1b1f22') + C(x, 333, 7, '#33393d') : C(x - 7.5, 333, 2.7, 'hole') + C(x + 7.5, 333, 2.7, 'hole') + R(x - 2.5, 312.5, 5, 5, 'soft') + R(x - 2.5, 348.5, 5, 5, 'soft'));
  /* side = the number stands beside the port, because a cable comes from above */
  const plate = (x, w, nums, side) => R(x, 304, w, 60, 'plate', 'rx="4" ' + rim('soft', 1.2)) + nums.map(n => { const [px] = POS['wall.' + n], a = side ? px - 40 : px, b = side ? 334 : 313; return port(POS['wall.' + n], 'white') + R(a - 13, b - 8, 26, 16, 'white', 'rx="1.500" ' + rim('soft', 1)) + T(a, b + 5, n, 'onlabel', mid); }).join('');
  const desk = (x, w, y, legs) => legs.map(l => R(l, y + 12, 13, 442 - y, 'leg', rim()) + P(`M${l + 13} ${y + 12}l10 -8v${442 - y}l-10 8z`, 'legside', rim())).join('') + P(`M${x} ${y}l30 -24h${w - 60}l30 24z`, 'woodtop', rim('woodside')) + R(x, y, w, 12, 'wood', rim('woodside'));
  const shelf = (x, y) => [['#2f78c4', 0], ['#2f78c4', 1], ['#c93a32', 2], ['#5a666e', 3], ['#5a666e', 4]].map(([c, i]) => { const a = x + 24 + i * 25; return R(a, y - 74, 23, 74, c, rim()) + R(a + 4, y - 62, 15, 26, 'white') + C(a + 11.5, y - 14, 4.4, 'white') + C(a + 11.5, y - 14, 2.3, '#30383d'); }).join('') + P(`M${x} ${y}l14 -9h222l-14 9z`, 'woodtop', rim('woodside')) + R(x, y, 222, 10, 'wood', rim('woodside')) + plant(x + 190, y - 2);
  const plant = (x, y) => ['q-4 -34 -26 -42q2 32 26 42', 'q2 -40 24 -50q4 36 -24 50', 'q-6 -36 2 -62q12 32 -2 62'].map((d, i) => P(`M${x} ${y - 26}${d}`, ['#3f8f57', '#2f7a49', '#57a86f'][i])).join('') + P(`M${x - 18} ${y - 28}h36l-5 28h-26z`, 'white', rim('soft', 1.2));
  const window = (x, y) => box(x, y, 216, 112, 'white', 6) + [0, 1].map(i => R(x + 9 + i * 102, y + 9, 96, 94, 'sky', rim('soft')) + P(`M${x + 9 + i * 102} ${y + 84}q24 -20 48 -8t48 -10v37h-96z`, 'hill') + `<path fill="#fff" opacity=".55" d="M${x + 26 + i * 96} ${y + 42}q2 -10 13 -8q8 -11 18 -1q12 -1 11 9z"/>`).join('') + P(`M${x - 8} ${y + 112}h232l8 8h-248z`, 'whitetop', rim('soft'));
  const clock = (x, y) => C(x + 2, y + 3, 27, '#000', 'opacity=".18"') + C(x, y, 27, 'white', rim('line', 3)) + S([0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(a => { const s = Math.sin(a * Math.PI / 180), c = Math.cos(a * Math.PI / 180); return `M${(x + s * 19).toFixed(1)} ${(y - c * 19).toFixed(1)}L${(x + s * 22.5).toFixed(1)} ${(y - c * 22.5).toFixed(1)}`; }).join(''), '#14181b', 1.6) + S(`M${x} ${y}l-11 6M${x} ${y}l17 -7`, '#14181b', 2.4, 'stroke-linecap="round"');
  /* suspended ceiling with a lamp, in rooms with an access point */
  const ceiling = R(-600, -500, 1760, 506, 'ceil') + S([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6].map(i => `M${280 + i * 120} 6L${280 + i * 210} -330`).join('') + 'M-600 -34H1160M-600 -86H1160M-600 -156H1160M-600 -250H1160', 'tile', 1.2) + P('M64 -44h112l-24 -34h-112z', '#fffbe8', rim('soft')) + R(-600, 4, 1760, 5, 'skirt', rim('soft'));
  const chair = (x, y) => `<ellipse cx="${x}" cy="${y + 220}" rx="88" ry="10" fill="#000" opacity=".16"/>` + R(x - 6, y + 130, 12, 60, 'leg') + S(`M${x} ${y + 184}l-62 22M${x} ${y + 184}l62 22M${x} ${y + 184}v30M${x} ${y + 184}l-36 32M${x} ${y + 184}l36 32`, 'legside', 7, 'stroke-linecap="round"') + [-62, -36, 0, 36, 62].map(d => C(x + d, y + (Math.abs(d) > 40 ? 210 : 220), 6, '#14181b')).join('') +
    P(`M${x - 60} ${y + 124}l12 -12h112l-12 12z`, 'chairtop', rim()) + R(x - 60, y + 118, 120, 22, 'chair', 'rx="9" ' + rim()) + R(x - 8, y + 80, 16, 44, 'legside') + P(`M${x - 50} ${y + 6}q0 -10 10 -10h84q14 0 14 12v64l-8 10z`, 'chairside') + R(x - 54, y, 108, 92, 'chair', 'rx="16" ' + rim()) + R(x - 46, y + 8, 92, 76, 'none', `rx="11" ${rim('chairtop', 1.6)}`);

  /* ===== Devices on a desk ===== */
  const bars = (x, y, ok) => `<g class="bars ${ok ? 'good' : 'fault'}">${[0, 1, 2, 3].map(i => `<rect x="${x + i * 7}" y="${y - 4 - i * 4}" width="5" height="${4 + i * 4}"/>`).join('')}</g>`;
  const open = (o, id, label, body, more = '') => `<g class="monitor${o.host === id ? ' chosen' : ''}${more}" data-open="${id}" role="button" tabindex="0" aria-label="${label}">${body}</g>`;
  const words = (o, id, x, y, gap) => { const s = o.status[id], sub = L.room && L.room.sub && L.room.sub[id]; return T(x, y, o.t.dev[id] + (sub ? ', ' + o.t.zone[sub] : ''), '', mid) + T(x, y + gap, s.text, 'state ' + (s.ok ? 'good' : 'fault'), mid) + T(x, y + gap * 2, o.t.room.open, 'open', mid); };
  /* a screen with a desktop: taskbar with start button, and one window */
  const screen = (x, y, w, h, bar = 9) => R(x, y, w, h, 'desktop') + P(`M${x} ${y + h}l${w * .38} ${-h}h${w * .24}l${-w * .36} ${h}z`, '#fff', 'opacity=".14"') + R(x, y + h - bar, w, bar, 'bar') + [0, 1, 2, 3].map(i => R(x + 4 + (i % 2) * bar * .3 + (i > 1 ? 0 : 0), y + h - bar + 2 + Math.floor(i / 2) * bar * .3, bar * .26, bar * .26, '#fff')).join('') + [['#4b9be8', 0], ['#ffd21f', 1]].map(([c, i]) => R(x + 4 + bar * (1 + i), y + h - bar + 2, bar * .55, bar * .55, c, 'rx="1"')).join('') + S(`M${x + w - 5} ${y + h - bar / 2}h${-bar * 1.4}`, '#fff', 1.6, 'opacity=".8"');
  const win = (x, y, w, h, bar = 9) => R(x, y, w, h, 'var(--raised)', `class="screen" ${rim('line', 1)}`) + R(x, y, w, bar, 'title') + S(`M${x + w - 26} ${y + bar / 2}h4M${x + w - 17} ${y + bar / 2 - 2}h4v4h-4zM${x + w - 8} ${y + bar / 2 - 2}l4 4m0 -4l-4 4`, 'soft', 1);
  const monitor = (x, y, w, h) => P(`M${x} ${y}l7 -5h${w}l-7 5z`, 'blacktop', rim()) + P(`M${x + w} ${y}l7 -5v${h}l-7 5z`, 'blackside', rim()) + R(x, y, w, h, 'black', 'class="case" ' + rim());
  /* a small PC seen from behind, so its sockets are in view, with a screen on top */
  const smallPc = (o, id, x) => box(x - 60, 142, 120, 58, 'dev', 10) + R(x - 54, 148, 34, 15, 'black', 'rx="1.500" ' + rim()) + R(x - 50, 151, 14, 9, 'hole') + R(x - 32, 151, 8, 9, 'soft') + [0, 1].map(i => R(x - 15 + i * 13, 149, 10, 5, 'hole') + R(x - 14 + i * 13, 151.5, 8, 2, '#2f7de0')).join('') + grille(x - 54, 184, 60, 12) + T(x - 32, 180, 'LAN', 'small', mid) + port(POS[id + '.eth']) + led(x + 51, 149, o.light(id + '.eth'));
  const pcWithScreen = (o, id, x) => smallPc(o, id, x) + P(`M${x - 24} 140l8 -6h44l-8 6z`, 'blacktop', rim()) + R(x - 7, 128, 14, 8, 'blackside') + open(o, id, `${o.t.dev[id]}: ${o.status[id].text}. ${o.t.room.open}`, monitor(x - 60, 44, 120, 88) + screen(x - 55, 49, 110, 78, 8) + win(x - 54, 50, 108, 68, 8) + words(o, id, x, 74, 18), L.room && L.room.sub ? ' long' : '');
  const printer = (o, x) => T(x, 88, o.t.room.printer, 'small', mid) + P(`M${x - 34} 122l5 -26h58l5 26z`, 'white', rim('soft', 1)) + box(x - 60, 122, 120, 78, 'dev', 10) + R(x - 50, 130, 68, 9, 'hole', 'rx="1.500"') + P(`M${x - 44} 136h56l5 12h-66z`, 'white', rim('soft')) + R(x - 54, 188, 70, 8, 'metal', rim('soft')) + R(x + 24, 128, 14, 12, '#9fd3e6', rim('soft')) + T(x - 32, 180, 'LAN', 'small', mid) + port(POS['printer.eth']) + led(x + 50, 134, o.light('printer.eth'));
  function device(o, id) {
    const x = X[id], s = o.status[id], label = `${o.t.dev[id]}: ${s && s.text}. ${o.t.room.open}`;
    if (id === 'printer') return printer(o, x);
    /* desk telephone: handset on the left, display, keys, network socket */
    if (id === 'phone') return P(`M${x - 60} 200l8 -128h116l8 -6v128l-12 6z`, 'blackside', rim()) + open(o, id, label, P(`M${x - 60} 68l8 -6h120l-8 6z`, 'blacktop', rim()) + R(x - 60, 68, 120, 132, 'black', 'class="case" ' + rim()) + R(x - 53, 73, 106, 62, 'var(--raised)', 'class="screen" ' + rim()) + words(o, id, x, 91, 17) + P(`M${x - 55} 143q0 -5 6 -5h10q6 0 6 5l-2 9v28l2 11q0 6 -6 6h-10q-6 0 -6 -6l2 -11v-28z`, 'blacktop', rim('line', 1)) + [0, 1, 2, 3].map(r => [0, 1, 2].map(c => R(x - 26 + c * 9.5, 164 + r * 8.5, 7.5, 6, 'frame', 'rx="1"')).join('')).join('')) + T(x - 13, 155, 'LAN', 'small oncab', mid) + port(POS['phone.eth']) + led(x + 51, 145, o.light('phone.eth'));
    /* tablet of a visitor on a stand */
    if (id === 'guest') return P(`M${x - 28} 200l10 -20h50l14 20z`, 'legside', rim()) + open(o, id, label, P(`M${x - 48} 54h106q6 0 6 6v128l-8 6z`, 'blackside', rim()) + R(x - 56, 58, 112, 138, 'black', 'rx="9" class="case" ' + rim()) + C(x, 64.5, 2, 'soft') + R(x - 49, 70, 98, 116, 'var(--raised)', 'class="screen" rx="2"') + bars(x - 13, 92, s.radio) + words(o, id, x, 116, 19) + S(`M${x - 16} 180h32`, 'soft', 2.4, 'stroke-linecap="round"'));
    if (id === 'lap') return open(o, id, label, P(`M${x - 60} 66l6 -4h120l-6 4z`, 'blacktop', rim()) + P(`M${x + 60} 66l6 -4v110l-6 4z`, 'blackside', rim()) + R(x - 60, 66, 120, 110, 'black', 'class="case" rx="2" ' + rim()) + screen(x - 54, 71, 108, 100, 8) + win(x - 53, 72, 106, 90, 8) + bars(x - 13, 101, s.radio) + words(o, id, x, 120, 18)) + P(`M${x - 60} 178h120l13 20h-146z`, 'metal', rim()) + S([0, 1, 2].map(i => `M${x - 54 - i * 3} ${182 + i * 4}h${108 + i * 6}`).join(''), 'soft', 2.6, 'stroke-dasharray="6 2"') + R(x - 16, 193, 32, 4, 'dev', rim('soft', .6)) + R(x - 73, 198, 146, 4, 'devside', rim());
    return pcWithScreen(o, id, x);
  }
  /* a low cupboard with the small switch or the router of the branch */
  const cupboard = P('M10 376l18 -12h388l-18 12z', 'woodtop', rim('woodside')) + P('M398 376l18 -12v66l-18 12z', 'woodside', rim('woodside')) + R(10, 376, 388, 66, 'wood', rim('woodside')) + S('M204 382v54M16 382h376', 'woodside', 1) + C(192, 412, 3, 'frame', rim('woodside')) + C(216, 412, 3, 'frame', rim('woodside'));
  const hubPic = (o, d, count, name) => { const n = EIGHT.slice(0, count), w = name.length * 7.2 + 16; return cupboard + box(24, 296, 364, 76, 'dev', 12) + n.map(i => T(POS[d + '.' + i][0] - 8, 364, i, '', mid) + led(POS[d + '.' + i][0] + 9, 359, o.light(d + '.' + i))).join('') + R(34, 380, w, 20, 'white', 'rx="1.500" ' + rim('soft')) + T(34 + w / 2, 395, name, 'small onlabel', mid); };

  function reception(o) {
    const t = o.t.room, s = o.status.pc, x = 290, y = 44, g = [150, 104];
    return `${ground}${shelf(306, -18)}${duct}${schuko(66)}${schuko(124, 1)}${schuko(348, 1)}${plate(434, 114, SOCKETS.reception)}${T(491, 281, t.toWall, 'small', mid)}${S('M150 250C150 300 110 300 124 333M404 92C446 120 440 300 348 333', '#1b1f22', 5)}
      ${desk(12, 412, 262, [26, 394])}${P('M96 246l16 -11h92l-16 11z', 'blacktop') + R(96, 246, 92, 5, 'blackside') + P('M132 240v-46h24v46z', 'black') + P('M70 259l10 -7h120l-10 7z', 'black') + S('M80 254.500h110M77 257h110', 'soft', 1.2, 'stroke-dasharray="5 2"') + P('M210 259q2 -7 10 -7h6q2 5 -4 7z', 'black')}
      ${open(o, 'pc', t.openPc, monitor(24, 48, 252, 158) + screen(31, 55, 238, 135, 15) + win(66, 66, 168, 102, 12) + `<g class="globe" transform="translate(${g})"><circle r="19"/><path d="M-19 0h38M0 -19c-12 12-12 26 0 38c12-12 12-26 0-38"/></g><g class="mark ${s.ok ? 'good' : 'fault'}" transform="translate(${g[0] + 16} ${g[1] + 13})"><circle r="10"/><path d="${s.ok ? 'M-5 0l4 4 6 -8' : 'M-4 -4l8 8m0 -8l-8 8'}"/></g>` + T(150, 141, s.text, '', mid) + T(150, 160, t.open, 'open', mid))}
      ${towerBack(x, y)}${T(322, 148, 'LAN', 'small', mid)}${led(334, 153.5, o.light('pc.eth'), 9, 5)}${led(310, 153.5, o.light('pc.eth'), 9, 5)}
      ${chair(200, 300)}${jacks(o, ['pc.eth', 'wall.06', 'wall.07'])}${cables(o, 'room')}`;
  }
  /* the back of a PC: power supply, USB, sound, fan, slots. The LAN socket is drawn with the other ports */
  function towerBack(x, y) {
    return box(x, y, 122, 202, 'dev', 34) + R(x + 8, y + 8, 106, 46, 'soft', 'rx="2" ' + rim()) + fan(x + 38, y + 31, 19, 'frame') + R(x + 66, y + 18, 24, 17, 'hole', 'rx="2"') + R(x + 70, y + 21, 16, 11, '#2c3237') + R(x + 95, y + 18, 13, 17, '#c93a32', 'rx="1.500"') + S(`M${x + 101.5} ${y + 22}v9`, '#fff', 1.6) + R(x + 8, y + 60, 48, 130, 'metal', rim()) + [0, 1].map(i => [0, 1].map(j => R(x + 14 + i * 20, y + 65 + j * 11, 16, 8, 'hole') + R(x + 16 + i * 20, y + 69 + j * 11, 12, 3, '#2f7de0')).join('')).join('') + ['#5cc27b', '#4b9be8', '#f08bb0'].map((c, i) => C(x + 18 + i * 14, y + 177, 5, c, rim()) + C(x + 18 + i * 14, y + 177, 2, '#14181b')).join('') +
      fan(x + 88, y + 90, 26) + [0, 1, 2, 3].map(i => R(x + 62, y + 126 + i * 16, 52, 12, 'metal', rim())).join('') + [0, 1, 2].map(i => R(x + 66 + i * 14, y + 129, 11, 6, 'hole', 'rx="1"')).join('') + S([1, 2, 3].map(i => `M${x + 68} ${y + 132 + i * 16}h38`).join(''), 'soft', 2, 'stroke-dasharray="5 3"');
  }
  const team = o => { X = { ...TEAM, printer: 484 }; const t = o.t.room; return `${ground}${window(34, -140)}${shelf(306, -18)}${duct}${plate(428, 110, SOCKETS.team)}${T(483, 281, t.toWall, 'small', mid)}${desk(6, 548, 202, [20, 524])}${Object.keys(TEAM).map(p => pcWithScreen(o, p, TEAM[p])).join('')}${printer(o, 480)}${hubPic(o, 'ds', 6, t.ds)}${tape(18, 8, t.team)}${jacks(o, ['pc1.eth', ...EIGHT.slice(0, 6).map(i => 'ds.' + i), 'wall.03', 'wall.04'])}${cables(o, 'room')}`; };

  /* ===== Rooms put together from single devices ===== */
  function office(o) {
    const t = o.t.room, r = L.room, d = r.hub, wired = r.items.filter(id => !wireless(id)), look = [...r.title].reduce((n, c) => n + c.charCodeAt(0), 0) % 3;
    const dial = [330, 326, 0, 1], outside = [483, 340, 0, 1], walls = d === 'r2' ? plate(428, 110, []) + port(outside, 'white') + T(518, 281, t.line, 'small', 'end') : d ? plate(428, 110, r.sockets) + T(483, 281, t.toWall, 'small', mid) : wired.map((id, i) => plate(X[id] - 34, 86, [r.sockets[i]], true)).join('') + T(X[wired[0]] + 16, 281, wired.length > 1 ? t.toWall : t.oneWall, 'small', 'end');
    const net = d !== 'r2' ? '' : T(330, 303, t.net, 'small', mid) + port(dial) + led(364, 330, o.line ? 'on' : '') + line(curve(dial, outside), 'fixed') + [dial, outside].map(p => `<g class="plug fixed c-fixed" transform="translate(${p[0]} ${p[1]})">${plugPic()}</g>`).join('');
    const sky = !r.ap ? [window(34, -140) + shelf(306, -18), clock(486, -60) + window(180, -140), shelf(30, -18) + clock(420, -64)][look] : ceiling + `<g class="ap ${o.light('ap.eth') ? 'live' : ''}"><path class="wave" d="M247 40a40 40 0 0 0 66 0M257 34a28 28 0 0 0 46 0"/>${P('M244 14q0 18 36 18t36 -18z', 'devside', rim())}<ellipse cx="280" cy="14" rx="36" ry="9" ${rim()} fill="var(--d-dev)"/></g>${led(280, 25, o.light('ap.eth'), 14, 5)}${T(326, 26, t.ap, 'small')}`;
    return `${ground}${sky}${duct}${walls}${desk(6, 548, 202, [20, 524])}${r.items.map(id => device(o, id)).join('')}${d ? hubPic(o, d, r.ports, t[d]) : wired.filter(id => /^pc/.test(id)).map(id => chair(X[id], 392)).join('')}${net}${tape(18, 8, t[r.title])}
      ${jacks(o, d === 'f2' ? [...EIGHT.slice(0, r.ports).map(i => 'f2.' + i), 'wall.03', 'wall.04'] : [])}${d === 'r2' ? EIGHT.slice(0, r.ports).map(i => port(POS['r2.' + i])).join('') : ''}${cables(o, 'room')}`;
  }

  /* ===== Floor plan and cabinet of the project ===== */
  const zoneClass = v => 'v' + v;
  function floor(o) {
    const t = o.t.room, w = o.world, zones = [['sales', 10, 30, 534, 13, 41], ['support', 10, 204, 314, 7, 44], ['accounts', 340, 204, 204, 5, 41]];
    const place = ([z, x, y, w, cols, step]) => {
      const pcs = L.pcs.filter(p => L.zones[p] === z), ok = pcs.filter(p => o.status[p].ok).length;
      return box(x, y, w, 160, 'floor', 8) + R(x, y, w, 30, 'wall', rim()) + T(x + 10, y + 21, o.t.zone[z]) + T(x + w - 10, y + 21, t.count(ok, pcs.length), 'state ' + (ok === pcs.length ? 'good' : 'fault'), 'end') + pcs.map((p, i) => {
        const px = x + 24 + (i % cols) * step, py = y + 58 + Math.floor(i / cols) * 64, s = o.status[p];
        return `<g class="desk ${s.ok ? 'good' : s.light ? 'half' : 'off'}${o.host === p ? ' chosen' : ''}" data-open="${p}" role="button" tabindex="0" aria-label="PC ${+p.slice(1)}: ${s.text}"><rect class="hit" x="${px - 20}" y="${py - 22}" width="40" height="60"/>${P(`M${px - 18} ${py + 14}l5 -7h30l-4 7z`, 'woodtop', rim('woodside', .6))}${R(px - 18, py + 14, 31, 5, 'wood', rim('woodside', .6))}${R(px - 3, py + 4, 6, 7, 'blackside')}${P(`M${px - 14} ${py - 15}l3 -3h28v20l-3 3z`, 'blackside')}<rect class="tv" x="${px - 14}" y="${py - 15}" width="28" height="20" rx="1"/>${s.ready ? S(`M${px - 6} ${py - 5}l4 4l8 -8`, '#fff', 2.6) : ''}${T(px, py + 34, +p.slice(1), '', mid)}</g>`;
      }).join('');
    };
    const air = (id, x) => { const s = o.status[id]; return open(o, id, `${o.t.dev[id]}: ${s.text}. ${t.open}`, monitor(x, 388, 150, 100) + screen(x + 6, 394, 138, 88, 8) + win(x + 7, 395, 136, 78, 8) + bars(x + 62, 422, s.radio) + words(o, id, x + 75, 436, 16)); };
    const live = !L.racks && !!o.light('srv.eth'), bay = (x, y) => [0, 1, 2].map(i => R(x + i * 22, y, 18, 26, 'blacktop', rim()) + S(`M${x + 3 + i * 22} ${y + 21}h12`, 'soft', 2)).join('');
    const servers = !L.racks ? '' : `<g data-half="ad" role="button" tabindex="0" aria-label="${o.t.two.open}"><rect class="hit" x="352" y="380" width="200" height="116"/>` + L.racks.map((s, i) => { const y = 386 + i * 53, on = !!o.light(s + '.eth'); return box(352, y, 192, 49, 'black', 8) + bay(360, y + 11) + led(530, y + 12, o.light(s + '.eth')) + T(434, y + 22, o.t.dev[s], 'oncab') + T(434, y + 40, w.have.srv ? on ? t.linked : t.unlinked : t.empty, 'state small onblack ' + (on ? 'good' : 'fault')); }).join('') + '</g>';
    return ground.replace(/y="430"/, 'y="-500"').replace(/height="600"/, 'height="1600"') + zones.map(place).join('') + air('lap', 10) + air('guest', 178) + (servers || box(352, 388, 192, 100, 'black', 10) + [0, 1, 2, 3].map(i => R(362 + i * 28, 396, 24, 30, 'blacktop', rim()) + S(`M${366 + i * 28} 420h16`, 'soft', 2)).join('') + grille(484, 396, 30, 30) + led(530, 402, o.light('srv.eth')) + T(364, 454, t.srv, 'oncab') + T(364, 474, live ? t.linked : t.unlinked, 'state onblack ' + (live ? 'good' : 'fault')));
  }
  /* the cabinet itself: frame with a top and a side, rails with holes. Devices stand from 16 to 528 */
  const cabinet = (top, bot) => P(`M2 ${top}l26 -18h540l-26 18z`, 'cabtop', rim('cabin', 1)) + P(`M542 ${top}l26 -18v${bot - top}l-26 18z`, 'cabside', rim('cabin', 1)) + R(2, top, 540, bot - top, 'cab', rim('cabin', 2)) + R(28, top + 12, 488, bot - top - 24, 'cabin') + [8, 518].map(x => R(x, top + 12, 18, bot - top - 24, 'rail', rim('cabin', 1)) + S(`M${x < 20 ? 21 : 523} ${top + 18}V${bot - 14}`, 'hole', 6, 'stroke-dasharray="6 9.600"')).join('');
  const unit = (y, h, kind = 'dev', x = 16, w = 512) => box(x, y, w, h, kind, 12) + [y + 10, y + h - 10].map(v => screw(x + 9, v) + screw(x + w - 9, v)).join('');
  const fans = unit(-88, 72, 'black') + [120, 280, 440].map(x => fan(x, -52, 27)).join(''), brush = box(16, 199, 512, 28, 'black', 12) + S(`M40 213H505`, 'blacktop', 18, 'stroke-dasharray="2.200 3.500"');
  const ups = unit(520, 104, 'black') + R(196, 538, 150, 66, 'hole', 'rx="4" ' + rim('soft', 1.2)) + R(204, 546, 134, 50, '#bfe0ea', 'rx="2"') + [0, 1, 2, 3, 4].map(i => R(222 + i * 21, 556, 16, 30, '#17693a', 'rx="1"')).join('') + grille(44, 542, 128, 60) + C(400, 571, 17, 'hole', rim('soft', 1.5)) + S('M400 561v10M393 565a10 10 0 1 0 14 0', '#2fd673', 2.4);

  function bigRack(o) {
    const t = o.t.room, w = o.world, have = w.have, color = z => zoneClass(L.NETS.find(n => n[0] === z)[1]), cell = (x, y, c, on) => `<rect class="cell ${c}${on ? ' lit' : ''}" x="${x}" y="${y}" width="14" height="14" rx="1.500"/>`, holes = list => P(list.map(([x, y]) => `M${x + 3} ${y + 3}h8v5h-2v2.500h-4v-2.500h-2z`).join(''), 'hole');
    const slot = (y, h, name) => `<rect class="slot" x="40" y="${y}" width="476" height="${h}" rx="3"/>` + T(278, y + h / 2 + 5, `${name}, ${t.empty}`, 'small oncab', mid), dev = (y, h, kind) => box(34, y, 496, h, kind, 10);
    let i = 0, panel = '', middle = {}; const seen = [];
    L.BLOCKS.forEach(([b, z]) => { const s = L.SOCKETS[b]; s.forEach(no => { const x = 48 + (i % 27) * 17.7, y = 104 + Math.floor(i / 27) * 20; panel += cell(x, y, color(z), o.on('panel.' + no)); seen.push([x, y]); if (no === s[Math.floor(s.length / 2)]) middle[b] = [x + 7, y + 14]; i++; }); });
    const rows = L.SWITCHES.map((d, k) => {
      const y = 180 + k * 88, at = [];
      if (k >= have.sw) return slot(y, 72, t.sw + ' ' + 'ABC'[k]);
      return dev(y, 72) + T(50, y + 41, 'ABC'[k]) + Array.from({ length: 24 }, (_, j) => { const p = d + '.' + (j + 1), used = !!Net.cableAt(w, p), x = 78 + Math.floor(j / 2) * 24, cy = y + 16 + (j % 2) * 24; at.push([x, cy]); return cell(x, cy, used ? zoneClass(w.ports[p].vlan) : 'none', used && o.light(p)); }).join('') + holes(at) +
        T(391, y + 43, '1', '', mid) + T(459, y + 43, '2', '', mid) + led(446, y + 62, o.light(d + '.u1')) + led(514, y + 62, o.light(d + '.u2')) + (k ? '' : T(378, y + 13, t.uplinks, 'small', mid));
    }).join('');
    const bundles = L.BLOCKS.filter(([b]) => w.patch[b] && L.SWITCHES.indexOf(w.patch[b]) < have.sw).map(([b, z], n) => { const y = 180 + L.SWITCHES.indexOf(w.patch[b]) * 88 + 14 + n * 7, x = 30 - n * 3; const d = `M${middle[b][0]} ${middle[b][1]} V${152 + n * 2} H${x + 8} Q${x} ${152 + n * 2} ${x} ${162 + n * 2} V${y - 6} Q${x} ${y} ${x + 6} ${y} H36`; return `<path class="bundle under" d="${d}"/><path class="bundle ${color(z)}" d="${d}"/>`; }).join('');
    const legend = L.NETS.map(([z, v], k) => `<rect class="cell v${v} lit" x="${22 + k * 103}" y="447" width="13" height="13" rx="1.500"/>` + T(40 + k * 103, 459, o.t.zone[z], 'small')).join('');
    return `${ground}${cabinet(-104, 660)}${fans}${have.router ? dev(18, 60) + T(50, 54, t.router) + grille(110, 32, 90, 34) + line('M400 40V-150', 'fixed') + port([400, 48, 0, -1]) + `<g class="plug fixed c-fixed" transform="translate(400 48) rotate(180)">${plugPic()}</g>` + T(376, 53, t.net, 'small', 'end') + T(464, 53, 'LAN', 'small', 'end') + led(518, 34, o.light('router.lan')) : slot(18, 60, t.router)}
      ${dev(98, 46, 'metal')}${panel}${holes(seen)}${T(42, 91, t.panel, 'small oncab')}${rows}${bundles}${box(16, 436, 512, 130, 'metal', 12)}${legend}${T(272, 481, t.spare, 'small', mid)}${unit(580, 66, 'black')}
      ${jacks(o, [...(have.router ? ['router.lan'] : []), ...L.SWITCHES.slice(0, have.sw).flatMap(d => [d + '.u1', d + '.u2'])])}${cables(o, 'rack')}`;
  }

  function rack(o) {
    const t = o.t.room, n = EIGHT, ports = o.world.ports, own = !!(o.world.ios || {}).sw, tags = !own && ((L.admin && L.admin.sw && L.admin.sw.includes('matrix')) || n.some(i => ports['sw.' + i].vlan !== (i < 7 ? 10 : 20))), power = n.filter(i => ports['sw.' + i].poe);
    const strip = own ? '' : `<g class="vlan">${tags ? [...n, 'up'].map(i => { const p = ports['sw.' + i], x = POS['sw.' + i][0], more = (p.tagged || []).length; return `<rect class="${p.off ? 'none' : 'v' + p.vlan}" x="${x - 22}" y="336" width="44" height="18" rx="2"/>` + T(x, 349.5, p.off ? t.off : (p.vlan || '') + (more ? '+T' : ''), '', mid); }).join('')
      : `<rect class="v10" x="40" y="336" width="304" height="18" rx="2"/><rect class="v20" x="350" y="336" width="102" height="18" rx="2"/>${T(192, 349.5, t.office, '', mid)}${T(401, 349.5, t.cams, '', mid)}`}</g>`;      // own = a switch with a command line keeps its networks to itself: show vlan brief
    const poe = power.length ? power.map(i => `<rect class="poe" x="${POS['sw.' + i][0] - 22}" y="253" width="44" height="4"/>`).join('') + T(30, 241, 'PoE', 'small oncab poetext') : '';
    const lamps = (x, on) => led(x - 12, 40.5, on, 9, 5) + led(x + 12, 40.5, on, 9, 5), hooks = Object.keys(REST).filter(k => o.world.cables[k.slice(0, -2)] && sceneOf(k.slice(0, -2)) === 'rack').map(k => S(`M${REST[k][0]} 405v14`, 'line', 4, 'stroke-linecap="round"')).join('');
    return `${ground}${cabinet(-106, 648)}${fans}${unit(-10, 38)}${tape(44, 2, t.rack)}
      ${L.server ? unit(34, 62, 'black', 16, 200) + T(40, 71, t.srv, 'oncab') + [0, 1].map(i => R(96 + i * 24, 44, 20, 42, 'blacktop', rim()) + S(`M${100 + i * 24} 79h12`, 'soft', 2)).join('') + port(POS['srv.eth']) + lamps(170, o.light('srv.eth')) + unit(34, 62, 'dev', 224, 304) + T(244, 71, t.router) : unit(34, 62) + T(44, 71, t.router) + grille(108, 47, 110, 36) + [['on', 240], ['on', 254], ['', 268]].map(([s, x]) => led(x, 58, s, 8, 5)).join('') + R(234, 70, 38, 12, 'hole', 'rx="1.500"') + R(238, 73, 14, 3.5, '#2f7de0') + R(256, 73, 12, 3.5, '#2f7de0')}
      <g data-locked="wan">${line('M400 50V-150', 'fixed')}${port([400, 64, 0, -1])}<g class="plug fixed c-fixed" transform="translate(400 64) rotate(180)">${plugPic()}</g><rect class="hit" x="374" y="30" width="52" height="62"/></g>${T(376, 69, t.net, 'small', 'end')}${T(464, 69, 'LAN', 'small', 'end')}${lamps(400, 'on')}${port(POS['router.lan'])}${lamps(488, o.light('router.lan'))}
      ${unit(116, 76, 'metal')}${T(32, 107, t.panel, 'small oncab')}${R(40, 121, 446, 18, 'white', 'rx="1.500" ' + rim('soft', 1))}${n.map(i => T(POS['panel.0' + i][0], 135, '0' + i, 'onlabel', mid)).join('')}${brush}
      ${unit(252, 108)}${n.map(i => T(POS['sw.' + i][0] - 8, 327, i, '', mid)).join('')}${T(478, 327, 'UP', '', mid)}${T(tags ? 457 : 492, tags ? 241 : 350, t.sw, 'small' + (tags ? ' oncab' : ''), mid)}${port(POS['sw.up'])}
      ${n.map(i => led(POS['sw.' + i][0] + 9, 322, o.light('sw.' + i), 12, 7)).join('')}${led(504, 322, o.light('sw.up'), 12, 7)}${strip}${poe}
      ${unit(372, 134, 'metal')}${T(265, 394, t.spare, 'small', mid)}${hooks}${ups}
      ${jacks(o, [...n.map(i => 'panel.0' + i), ...n.map(i => 'sw.' + i), ...(L.server ? ['srv.eth'] : [])])}${cables(o, 'rack')}`;
  }

  /* Both pictures of the ticket. height = height of the drawing area */
  root.Scene = { use, room: o => ({ reception, team, floor }[L.scene] || office)(o), rack: o => L.scene === 'floor' ? bigRack(o) : rack(o), pos: p => POS[p], curve, spot, sceneOf, portScene, height: () => L.scene === 'floor' ? 540 : 520 };
})(globalThis);
