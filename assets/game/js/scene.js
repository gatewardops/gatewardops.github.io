/* The pictures: rooms, floor plan and network cabinet. Draws only, decides nothing. use(level) chooses the positions of all ports. */
(function (root) {
  'use strict';
  // port: x, y, direction in which the cable leaves. Loose plugs: x, y, direction of the cable, turn of the plug
  let POS = {}, REST = {}, L = null, X = {};
  const TEAM = { pc1: 80, pc2: 212, pc3: 344 }, SLOTS = { 1: [280], 2: [150, 400], 3: [95, 280, 465], 4: [80, 212, 344, 484] }, SPARE = { 2: [80, 340, 110], 3: [44, 214, 384, 90] };
  const SOCKETS = { reception: ['06', '07'], team: ['03', '04'] }, two = n => String(n).padStart(2, '0'), wireless = id => id === 'lap' || id === 'guest';
  function use(level) {
    if (L === level) return;
    L = level; POS = { 'router.lan': [488, 64, 0, 1], 'sw.up': [488, 282, 0, -1] }; X = {}; const r = level.room;
    const cables = Object.keys(level.world().cables).filter(c => ['blue', 'yellow', 'red', 'green'].includes(c));
    REST = { 'desk.a': [500, 472, -1, 0, 90], 'desk.b': [300, 472, 1, 0, -90], 'pc1.a': [60, 472, 1, 0, -90], 'pc1.b': [210, 472, -1, 0, 90], 'link.a': [330, 472, 1, 0, -90], 'link.b': [490, 472, -1, 0, 90] };
    const sp = SPARE[cables.length]; cables.forEach((c, i) => { const y = level.scene === 'floor' ? 500 : 436; REST[c + '.a'] = [sp[i], y, 0, 1, 0]; REST[c + '.b'] = [sp[i] + (sp[3] || sp[2]), y, 0, 1, 0]; });
    if (level.scene === 'floor') {
      POS['router.lan'] = [488, 48, 0, 1]; ['sa', 'sb', 'sc'].forEach((d, i) => { POS[d + '.u1'] = [420, 218 + i * 88, 0, -1]; POS[d + '.u2'] = [488, 218 + i * 88, 0, 1]; }); return;
    }
    for (let i = 1; i <= 8; i++) { POS['panel.0' + i] = [62 + (i - 1) * 56, 164, 0, 1]; POS['sw.' + i] = [62 + (i - 1) * 52, 282, 0, -1]; }
    if (level.server) POS['srv.eth'] = [170, 64, 0, 1];
    if (level.scene === 'reception') Object.assign(POS, { 'pc.eth': [348, 224, 0, 1], 'wall.06': [466, 338, 0, 1], 'wall.07': [516, 338, 0, 1] });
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

  const tape = (x, y, t) => `<g class="tape"><rect x="${x}" y="${y}" width="${t.length * 8.2 + 18}" height="24"/><text x="${x + 9}" y="${y + 17}">${t}</text></g>`;
  const led = (x, y, state) => `<circle class="led ${state}" cx="${x}" cy="${y}" r="5"/>`;
  function jack(id, label, target) {
    const [x, y] = POS[id];
    return `<g class="port${target ? ' target' : ''}" data-port="${id}" role="button" tabindex="0" aria-label="${label}"><rect class="hit" x="${x - 26}" y="${y - 28}" width="52" height="56"/>` +
      `<path class="hole" d="M${x - 17} ${y - 14}h34v28h-9v5h-16v-5h-9z"/><path class="pins" d="${[-10, -7, -4, -1, 2, 5, 8, 11].map(d => `M${x + d - .5} ${y - 13}v8`).join('')}"/></g>`;
  }
  const shell = '<rect class="shell" x="-12" y="-13" width="24" height="25" rx="2"/>', hit = '<rect class="hit" x="-26" y="-26" width="52" height="56"/>';
  function plug(id, side, x, y, turn, o) {
    const body = o.bare
      ? `<path class="bare" d="M0 14 L-9 -10 M0 14 L-3 -13 M0 14 L4 -13 M0 14 L10 -9"/><rect class="boot c-${id}" x="-6" y="8" width="12" height="16" rx="2"/>`
      : `<g${o.bad ? ' transform="rotate(9)"' : ''}>${shell}<path class="gold" d="${[-8, -5, -2, 1, 4, 7].map(d => `M${d} -12v7`).join('')}"/><rect class="boot c-${id}" x="-9" y="8" width="18" height="17" rx="3"/>${o.bad ? '<path class="crack" d="M-12 -4 l7 3 -4 5 9 2 -3 6 M12 -9 l-6 6 5 4"/>' : ''}</g>`;
    return `<g class="plug${o.held ? ' held' : ''}" data-plug="${id}.${side}" role="button" tabindex="0" aria-label="${o.label}" transform="translate(${x} ${y}) rotate(${turn})">${hit}${body}</g>`;
  }

  /* o: { t, world, held: 'blue.a'|null, light: port => 'on'|'slow'|'storm'|'', portName, status: {pc: {ok, text}}, host } */
  function cables(o, scene) {
    const { world: w, t } = o;
    let lines = '', plugs = '';
    for (const id in w.cables) {
      const c = w.cables[id];
      if (c.locked) {
        if (!POS[c.a] || !POS[c.b] || portScene(c.a) !== scene || portScene(c.b) !== scene) continue;
        lines += `<path class="cable fixed" d="${id === 'uplink' ? 'M488 282 C 536 236 536 116 488 64' : curve(POS[c.a], POS[c.b])}"/>`;
        for (const p of [c.a, c.b]) plugs += `<g class="plug fixed" data-locked="${c.who}" transform="translate(${POS[p][0]} ${POS[p][1]}) rotate(${POS[p][3] < 0 ? 180 : 0})">${hit}${shell}<rect class="boot" x="-9" y="8" width="18" height="17" rx="3"/></g>`;
        continue;
      }
      if (sceneOf(id) !== scene) continue;
      lines += `<path class="cable c-${id}" data-cable="${id}" d="${curve(spot(w, id, 'a'), spot(w, id, 'b'))}"/>`;
      for (const s of ['a', 'b']) {
        const p = c[s], [x, y] = spot(w, id, s), turn = p ? (POS[p][3] < 0 ? 180 : 0) : REST[id + '.' + s][4], e = c.ends[s];
        plugs += plug(id, s, x, y, turn, { bad: e.bad, bare: !e.wires, held: o.held === id + '.' + s, label: t.room.plug(t.room.cable[id], p && o.portName(p)) + (e.bad ? ', ' + t.room.crushed : !e.wires ? ', ' + t.room.cut : '') });
        if (e.bad || !e.wires) plugs += `<text class="note" x="${p ? x + 24 : x}" y="${p ? y + 5 : y + 34}" text-anchor="${p ? 'start' : 'middle'}">${e.bad ? t.room.crushed : t.room.cut}</text>`;
      }
    }
    return lines + plugs + '<path class="drag"/>';
  }
  const jacks = (o, ids) => ids.map(id => jack(id, o.portName(id) + ', ' + (Net.cableAt(o.world, id) ? o.t.room.used : o.t.room.free), o.held && sceneOf(o.held.split('.')[0]) === portScene(id) && !Net.cableAt(o.world, id))).join('');
  const ground = '<rect class="floor" x="-600" y="428" width="1760" height="600"/><path class="edge" d="M-600 428H1160"/>';
  const outlet = (x, nums, label) => `<g class="outlet"><rect x="${x}" y="288" width="110" height="84" rx="4"/>${nums.map(n => `<text x="${POS['wall.' + n][0]}" y="309" text-anchor="middle">${n}</text>`).join('')}</g><text class="small" x="${x + 55}" y="278" text-anchor="middle">${label}</text>`;

  function reception(o) {
    const t = o.t.room, s = o.status.pc;
    return `${ground}${tape(18, 18, t.desk)}
      <g class="wood"><rect x="18" y="262" width="400" height="14"/><rect x="32" y="276" width="10" height="166"/><rect x="394" y="276" width="10" height="166"/></g>
      <g class="gear"><rect x="128" y="236" width="54" height="8"/><rect x="146" y="206" width="18" height="32"/><rect x="60" y="250" width="150" height="10" rx="3"/></g>
      <g class="chair"><path d="M96 306q-14 40 6 74M104 384h92q10 0 10 10t-10 10h-92q-10 0-10-10t10-10zM150 404v34M106 456l44-18 44 18M150 438v18"/><circle cx="106" cy="460" r="4"/><circle cx="150" cy="462" r="4"/><circle cx="194" cy="460" r="4"/></g>
      <g class="monitor" data-open="pc" role="button" tabindex="0" aria-label="${t.openPc}"><rect class="case" x="30" y="66" width="250" height="142" rx="6"/><rect class="screen" x="39" y="75" width="232" height="124"/>
        <g class="globe ${s.ok ? 'good' : 'fault'}" transform="translate(155 116)"><circle r="22"/><path d="M-22 0H22M0-22C-14-10-14 10 0 22C14 10 14-10 0-22"/>${s.ok ? '' : '<path class="x" d="M8 8l16 16M24 8L8 24"/>'}</g>
        <text x="155" y="164" text-anchor="middle">${s.text}</text><text class="open" x="155" y="186" text-anchor="middle">${t.open}</text></g>
      <g class="tower"><rect x="298" y="70" width="100" height="192" rx="4"/><circle cx="348" cy="116" r="28"/><circle cx="348" cy="116" r="9"/><path d="M314 162h30M314 172h30M354 162h30M354 172h30"/></g>
      ${led(384, 208, o.light('pc.eth'))}<text class="small" x="318" y="200" text-anchor="middle">LAN</text>
      ${outlet(436, SOCKETS.reception, t.toWall)}${jacks(o, ['pc.eth', 'wall.06', 'wall.07'])}${cables(o, 'room')}`;
  }

  function team(o) {
    const t = o.t.room, n = [1, 2, 3, 4, 5, 6];
    return `${ground}${tape(18, 14, t.team)}
      <g class="wood"><rect x="8" y="202" width="544" height="13"/><rect x="18" y="215" width="10" height="227"/><rect x="532" y="215" width="10" height="227"/></g>
      ${Object.keys(TEAM).map(p => {
        const x = TEAM[p], s = o.status[p];
        return `<g class="monitor${o.host === p ? ' chosen' : ''}" data-open="${p}" role="button" tabindex="0" aria-label="${o.t.dev[p]}: ${s.text}. ${t.open}"><rect class="case" x="${x - 60}" y="50" width="120" height="82" rx="5"/><rect class="screen" x="${x - 54}" y="56" width="108" height="70"/>
          <text x="${x}" y="77" text-anchor="middle">${o.t.dev[p]}</text><text class="state ${s.ok ? 'good' : 'fault'}" x="${x}" y="96" text-anchor="middle">${s.text}</text><text class="open" x="${x}" y="116" text-anchor="middle">${t.open}</text></g>
          <g class="gear"><rect x="${x - 7}" y="132" width="14" height="10"/></g><g class="tower"><rect x="${x - 60}" y="142" width="120" height="60" rx="3"/></g><text class="small" x="${x - 32}" y="177" text-anchor="middle">LAN</text>${led(x + 51, 156, o.light(p + '.eth'))}`;
      }).join('')}
      <g class="tower"><rect x="452" y="104" width="64" height="22"/><rect x="424" y="122" width="122" height="80" rx="4"/><path d="M438 134h40"/></g><text class="small" x="484" y="94" text-anchor="middle">${t.printer}</text><text class="small" x="458" y="177" text-anchor="middle">LAN</text>${led(535, 134, o.light('printer.eth'))}
      <text class="small" x="42" y="391">${t.ds}</text><g class="unit"><rect x="24" y="288" width="364" height="84" rx="4"/>${n.map(i => `<text x="${POS['ds.' + i][0] - 7}" y="364" text-anchor="middle">${i}</text>`).join('')}</g>${n.map(i => led(POS['ds.' + i][0] + 8, 359, o.light('ds.' + i))).join('')}
      ${outlet(428, SOCKETS.team, t.toWall)}${jacks(o, ['pc1.eth', ...n.map(i => 'ds.' + i), 'wall.03', 'wall.04'])}${cables(o, 'room')}`;
  }

  /* ===== Rooms of tickets 3 to 10, put together from single devices ===== */
  const bars = (x, y, ok) => `<g class="bars ${ok ? 'good' : 'fault'}">${[0, 1, 2, 3].map(i => `<rect x="${x + i * 7}" y="${y - 4 - i * 4}" width="5" height="${4 + i * 4}"/>`).join('')}</g>`;
  function device(o, id) {
    const t = o.t.room, x = X[id], s = o.status[id], name = o.t.dev[id], sub = L.room.sub && L.room.sub[id];
    if (id === 'printer') return `<g class="tower"><rect x="${x - 32}" y="104" width="64" height="22"/><rect x="${x - 60}" y="122" width="122" height="80" rx="4"/><path d="M${x - 46} 134h40"/></g><text class="small" x="${x}" y="94" text-anchor="middle">${t.printer}</text><text class="small" x="${x - 26}" y="177" text-anchor="middle">LAN</text>${led(x + 51, 134, o.light('printer.eth'))}`;
    const words = (y, gap) => `<text x="${x}" y="${y}" text-anchor="middle">${name}${sub ? ', ' + o.t.zone[sub] : ''}</text><text class="state ${s.ok ? 'good' : 'fault'}" x="${x}" y="${y + gap}" text-anchor="middle">${s.text}</text><text class="open" x="${x}" y="${y + gap * 2 + 1}" text-anchor="middle">${t.open}</text>`;
    const open = body => `<g class="monitor${o.host === id ? ' chosen' : ''}${sub ? ' long' : ''}" data-open="${id}" role="button" tabindex="0" aria-label="${name}: ${s.text}. ${t.open}">${body}</g>`;
    if (id === 'phone') return open(`<rect class="case" x="${x - 60}" y="64" width="120" height="138" rx="10"/><rect class="screen" x="${x - 52}" y="72" width="104" height="66" rx="3"/><path class="handset" d="M${x - 46} 194v-34q0-10 10-10h4q8 0 8 10v34"/>${words(91, 18)}`) + `<text class="small onhole" x="${x - 6}" y="166" text-anchor="middle">LAN</text>${led(x + 51, 150, o.light('phone.eth'))}`;
    if (id === 'guest') return open(`<rect class="case" x="${x - 56}" y="58" width="112" height="144" rx="12"/><rect class="screen" x="${x - 49}" y="70" width="98" height="118" rx="3"/>${bars(x - 13, 92, s.radio)}${words(116, 19)}`);
    if (id === 'lap') return open(`<rect class="case" x="${x - 60}" y="66" width="120" height="110" rx="6"/><rect class="screen" x="${x - 54}" y="72" width="108" height="98"/>${bars(x - 13, 94, s.radio)}${words(116, 19)}`) + `<g class="tower"><path class="base" d="M${x - 60} 178h120l10 22q0 2-2 2h-136q-2 0-2-2z"/><path d="M${x - 50} 186h100M${x - 54} 193h108"/></g>`;
    return open(`<rect class="case" x="${x - 60}" y="50" width="120" height="82" rx="5"/><rect class="screen" x="${x - 54}" y="56" width="108" height="70"/>${words(77, 19)}`) +
      `<g class="gear"><rect x="${x - 7}" y="132" width="14" height="10"/></g><g class="tower"><rect x="${x - 60}" y="142" width="120" height="60" rx="3"/></g><text class="small" x="${x - 32}" y="177" text-anchor="middle">LAN</text>${led(x + 51, 156, o.light(id + '.eth'))}`;
  }
  function office(o) {
    const t = o.t.room, r = L.room, d = r.hub, n = Array.from({ length: r.ports || 0 }, (_, i) => i + 1), wired = r.items.filter(id => !wireless(id));
    const hub = !d ? '' : `<text class="small" x="42" y="391">${t[d]}</text><g class="unit"><rect x="24" y="288" width="364" height="84" rx="4"/>${n.map(i => `<text x="${POS[d + '.' + i][0] - 7}" y="364" text-anchor="middle">${i}</text>`).join('')}</g>${n.map(i => led(POS[d + '.' + i][0] + 8, 359, o.light(d + '.' + i))).join('')}`;
    const line = d !== 'r2' ? '' : `<g class="outlet"><rect x="428" y="288" width="110" height="84" rx="4"/></g><path class="cable fixed" d="M330 330 C 330 420 483 420 483 340"/><path class="hole" d="M313 316h34v28h-9v5h-16v-5h-9z"/><path class="hole" d="M466 326h34v28h-9v5h-16v-5h-9z"/>${led(358, 330, o.line ? 'on' : '')}<text class="small" x="330" y="307" text-anchor="middle">${t.net}</text><text class="small" x="483" y="278" text-anchor="middle">${t.line}</text>`;
    const walls = d ? '' : wired.map((id, i) => { const x = X[id] + 26; return `<g class="outlet"><rect x="${x - 50}" y="296" width="78" height="76" rx="4"/><text x="${x - 34}" y="345" text-anchor="middle">${r.sockets[i]}</text></g>`; }).join('') + `<text class="small" x="${X[wired[0]] + 14}" y="286" text-anchor="end">${wired.length > 1 ? t.toWall : t.oneWall}</text>`;
    const sky = !r.ap ? '' : `<g class="ap ${o.light('ap.eth') ? 'live' : ''}"><path d="M247 34a40 40 0 0 0 66 0M255 30a28 28 0 0 0 50 0"/><ellipse cx="280" cy="17" rx="32" ry="10"/>${led(280, 17, o.light('ap.eth'))}</g><text class="small" x="324" y="23">${t.ap}</text>`;
    return `${ground}${tape(18, 14, t[r.title])}${sky}
      <g class="wood"><rect x="8" y="202" width="544" height="13"/><rect x="18" y="215" width="10" height="227"/><rect x="532" y="215" width="10" height="227"/></g>
      ${r.items.map(id => device(o, id)).join('')}${hub}${line}${walls}${d === 'f2' ? outlet(428, r.sockets, t.toWall) : ''}
      ${jacks(o, d === 'f2' ? [...n.map(i => 'f2.' + i), 'wall.03', 'wall.04'] : [])}${cables(o, 'room')}`;
  }

  /* ===== Floor plan and cabinet of the project ===== */
  const zoneClass = v => 'v' + v;
  function floor(o) {
    const t = o.t.room, zones = [['sales', 10, 30, 540, 13, 41], ['support', 10, 204, 318, 7, 44], ['accounts', 340, 204, 210, 5, 41]];
    const box = ([z, x, y, w, cols, step]) => {
      const pcs = L.pcs.filter(p => L.zones[p] === z), ok = pcs.filter(p => o.status[p].ok).length;
      return `<rect class="zone" x="${x}" y="${y}" width="${w}" height="160" rx="4"/><text x="${x + 10}" y="${y + 21}">${o.t.zone[z]}</text><text class="state ${ok === pcs.length ? 'good' : 'fault'}" x="${x + w - 10}" y="${y + 21}" text-anchor="end">${t.count(ok, pcs.length)}</text>` + pcs.map((p, i) => {
        const px = x + 24 + (i % cols) * step, py = y + 58 + Math.floor(i / cols) * 64, s = o.status[p];
        return `<g class="desk ${s.ok ? 'good' : s.light ? 'half' : 'off'}${o.host === p ? ' chosen' : ''}" data-open="${p}" role="button" tabindex="0" aria-label="PC ${+p.slice(1)}: ${s.text}"><rect class="hit" x="${px - 20}" y="${py - 22}" width="40" height="60"/><rect class="top" x="${px - 17}" y="${py + 12}" width="34" height="6"/><rect class="tv" x="${px - 14}" y="${py - 14}" width="28" height="20" rx="2"/><path d="M${px} ${py + 6}v6"/><text x="${px}" y="${py + 33}" text-anchor="middle">${+p.slice(1)}</text></g>`;
      }).join('');
    };
    const air = (id, x) => { const s = o.status[id]; return `<g class="monitor${o.host === id ? ' chosen' : ''}" data-open="${id}" role="button" tabindex="0" aria-label="${o.t.dev[id]}: ${s.text}. ${t.open}"><rect class="case" x="${x}" y="384" width="150" height="104" rx="8"/><rect class="screen" x="${x + 7}" y="391" width="136" height="90" rx="2"/>${bars(x + 62, 413, s.radio)}<text x="${x + 75}" y="433" text-anchor="middle">${o.t.dev[id]}</text><text class="state ${s.ok ? 'good' : 'fault'}" x="${x + 75}" y="452" text-anchor="middle">${s.text}</text><text class="open" x="${x + 75}" y="472" text-anchor="middle">${t.open}</text></g>`; };
    const live = !!o.light('srv.eth');
    return `${zones.map(box).join('')}${air('lap', 10)}${air('guest', 178)}
      <g class="tower"><rect x="352" y="384" width="198" height="104" rx="4"/><path d="M366 402h60M366 412h60M366 422h60"/></g>${led(530, 402, o.light('srv.eth'))}<text x="366" y="452">${t.srv}</text><text class="state ${live ? 'good' : 'fault'}" x="366" y="473">${live ? t.linked : t.unlinked}</text>`;
  }
  function bigRack(o) {
    const t = o.t.room, w = o.world, have = w.have, zone = b => L.BLOCKS.find(x => x[0] === b)[1], color = z => zoneClass(L.NETS.find(n => n[0] === z)[1]), cell = (x, y, c, on) => `<rect class="cell ${c}${on ? ' lit' : ''}" x="${x}" y="${y}" width="13" height="13" rx="1.500"/>`;
    const slot = (y, h, name) => `<rect class="slot" x="40" y="${y}" width="500" height="${h}" rx="3"/><text class="small" x="290" y="${y + h / 2 + 5}" text-anchor="middle">${name}, ${t.empty}</text>`;
    let i = 0, panel = '', mid = {};
    L.BLOCKS.forEach(([b, z]) => { const s = L.SOCKETS[b]; s.forEach(no => { const x = 52 + (i % 27) * 17.700, y = 108 + Math.floor(i / 27) * 20; panel += cell(x, y, color(z), o.on('panel.' + no)); if (no === s[Math.floor(s.length / 2)]) mid[b] = [x + 6, y + 13]; i++; }); });
    const rows = L.SWITCHES.map((d, k) => {
      const y = 180 + k * 88;
      if (k >= have.sw) return slot(y, 72, t.sw + ' ' + 'ABC'[k]);
      return `<g class="unit"><rect x="40" y="${y}" width="500" height="72" rx="3"/><text x="54" y="${y + 41}">${'ABC'[k]}</text></g>` + Array.from({ length: 24 }, (_, j) => { const p = d + '.' + (j + 1), used = !!Net.cableAt(w, p); return cell(82 + Math.floor(j / 2) * 24, y + 16 + (j % 2) * 24, used ? zoneClass(w.ports[p].vlan) : 'none', used && o.light(p)); }).join('') +
        `<text x="392" y="${y + 41}" text-anchor="middle">1</text><text x="460" y="${y + 41}" text-anchor="middle">2</text>${led(436, y + 61, o.light(d + '.u1'))}${led(504, y + 61, o.light(d + '.u2'))}` + (k ? '' : `<text class="small" x="380" y="${y + 13}" text-anchor="middle">${t.uplinks}</text>`);
    }).join('');
    const bundles = L.BLOCKS.filter(([b]) => w.patch[b] && L.SWITCHES.indexOf(w.patch[b]) < have.sw).map(([b, z], n) => { const y = 180 + L.SWITCHES.indexOf(w.patch[b]) * 88 + 14 + n * 7, x = 30 - n * 3; const d = `M${mid[b][0]} ${mid[b][1]} V${152 + n * 2} H${x + 8} Q${x} ${152 + n * 2} ${x} ${162 + n * 2} V${y - 6} Q${x} ${y} ${x + 6} ${y} H40`; return `<path class="bundle under" d="${d}"/><path class="bundle ${color(z)}" d="${d}"/>`; }).join('');
    const legend = L.NETS.map(([z, v], k) => `<rect class="cell v${v} lit" x="${12 + k * 108}" y="448" width="13" height="13" rx="1.500"/><text class="small" x="${30 + k * 108}" y="460">${o.t.zone[z]}</text>`).join('');
    return `${have.router ? `<g class="unit"><rect x="40" y="18" width="500" height="60" rx="3"/><text x="56" y="54">${t.router}</text></g><path class="cable fixed" d="M400 48 V-6"/><path class="hole" d="M383 34h34v28h-9v5h-16v-5h-9z"/><text class="small" x="376" y="53" text-anchor="end">${t.net}</text><text class="small" x="464" y="53" text-anchor="end">LAN</text>${led(516, 34, o.light('router.lan'))}` : slot(18, 60, t.router)}
      <g class="unit"><rect x="40" y="96" width="500" height="48" rx="3"/></g>${panel}<text class="small" x="42" y="92">${t.panel}</text>${rows}${bundles}${legend}<text class="small" x="280" y="482" text-anchor="middle">${t.spare}</text>
      ${jacks(o, [...(have.router ? ['router.lan'] : []), ...L.SWITCHES.slice(0, have.sw).flatMap(d => [d + '.u1', d + '.u2'])])}${cables(o, 'rack')}`;
  }

  function rack(o) {
    const t = o.t.room, n = [1, 2, 3, 4, 5, 6, 7, 8];
    const P = o.world.ports, own = !!(o.world.ios || {}).sw, tags = !own && ((L.admin && L.admin.sw && L.admin.sw.includes('matrix')) || n.some(i => P['sw.' + i].vlan !== (i < 7 ? 10 : 20))), power = n.filter(i => P['sw.' + i].poe);
    const strip = tags ? `<g class="vlan">${[...n, 'up'].map(i => { const p = P['sw.' + i], x = POS['sw.' + i][0], more = (p.tagged || []).length; return `<rect class="${p.off ? 'none' : 'v' + p.vlan}" x="${x - 22}" y="336" width="44" height="18" rx="2"/><text x="${x}" y="349.500" text-anchor="middle">${p.off ? t.off : (p.vlan || '') + (more ? '+T' : '')}</text>`; }).join('')}</g>`
      : `<g class="vlan"><rect class="v10" x="36" y="336" width="308" height="18"/><rect class="v20" x="349" y="336" width="104" height="18"/><text x="190" y="349.500" text-anchor="middle">${t.office}</text><text x="401" y="349.500" text-anchor="middle">${t.cams}</text></g>`, below = own ? '' : strip;      // own = a switch with a command line keeps its networks to itself: show vlan brief
    const poe = power.length ? power.map(i => `<rect class="poe" x="${POS['sw.' + i][0] - 22}" y="252" width="44" height="4"/>`).join('') + `<text class="small oncab poetext" x="30" y="248">PoE</text>` : '';
    return `<g class="rackground">${ground}</g><rect class="cabinet" x="12" y="24" width="536" height="350" rx="4"/>${tape(18, 0, t.rack)}
      ${L.server ? `<g class="unit"><rect x="28" y="34" width="190" height="62" rx="3"/><text x="44" y="71">${t.srv}</text></g>${led(202, 48, o.light('srv.eth'))}<g class="unit"><rect x="226" y="34" width="306" height="62" rx="3"/><text x="240" y="71">${t.router}</text></g>` : `<g class="unit"><rect x="28" y="34" width="504" height="62" rx="3"/><text x="44" y="71">${t.router}</text></g>`}
      <g data-locked="wan"><path class="cable fixed" d="M400 64 V8"/><path class="hole" d="M383 50h34v28h-9v5h-16v-5h-9z"/><rect class="hit" x="374" y="30" width="52" height="62"/></g><text class="small" x="376" y="69" text-anchor="end">${t.net}</text><text class="small" x="464" y="69" text-anchor="end">LAN</text>${led(426, 52, 'on')}
      <g class="unit"><rect x="28" y="116" width="504" height="76" rx="3"/>${n.map(i => `<text x="${POS['panel.0' + i][0]}" y="138" text-anchor="middle">0${i}</text>`).join('')}</g>
      <g class="unit"><rect x="28" y="252" width="504" height="108" rx="3"/>${n.map(i => `<text x="${POS['sw.' + i][0] - 6}" y="327" text-anchor="middle">${i}</text>`).join('')}<text x="482" y="327" text-anchor="middle">UP</text></g>
      <text class="small oncab" x="32" y="111">${t.panel}</text><text class="small${tags ? ' oncab' : ''}" x="${tags ? 457 : 494}" y="${tags ? 247 : 350}" text-anchor="middle">${t.sw}</text>
      ${n.map(i => led(POS['sw.' + i][0] + 10, 322, o.light('sw.' + i))).join('')}${led(504, 322, o.light('sw.up'))}
      ${below}${poe}
      <text class="small" x="265" y="402" text-anchor="middle">${t.spare}</text><path class="hook" d="M60 412H470"/>
      ${jacks(o, [...n.map(i => 'panel.0' + i), ...n.map(i => 'sw.' + i), ...(L.server ? ['srv.eth'] : [])])}${cables(o, 'rack')}`;
  }

  /* Both pictures of the ticket. big = height of the drawing area */
  root.Scene = { use, room: o => ({ reception, team, floor }[L.scene] || office)(o), rack: o => L.scene === 'floor' ? bigRack(o) : rack(o), pos: p => POS[p], curve, spot, sceneOf, portScene, height: () => L.scene === 'floor' ? 540 : 520 };
})(globalThis);
