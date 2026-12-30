/* Draws the open PC: screen, wall socket and power cable on the left, the case with board, memory, cards and disks on the right.
   Only what a technician can see is drawn: a module that sits crooked, a plug that hangs loose, dust, lamps. A broken part looks like a healthy one.
   What is wrong and can be seen has a red outline. A click on a part opens it in the list next to the drawing (data-part).
   For the keyboard and for screen readers that list is enough, so the drawing is hidden from them. */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, HW = node ? require('./hw.js') : root.HW, { R, C, P, S, T, rim, box, screw, way } = node ? require('./art.js') : root.Art;
  const RED = rim('bad', 3), red = ok => ok ? rim() : RED, under = (x, y, w, h, d = 4) => R(x + d, y + d + 1, w, h, '#000', 'opacity=".28" rx="2"'), range = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  /* A cable like in the rooms: shadow, edge, colour, shine. off = its plug hangs loose */
  const cord = (d, off, thin) => `<g class="cord${off ? ' off' : ''}${thin ? ' thin' : ''}">${['shade', 'edge', 'cable', 'shine'].map(k => `<path class="${k}" d="${d}"/>`).join('')}</g>`;
  const label = (x, y, t, a = 'middle') => T(x, y, t, 'on', a);

  /* A fan: frame, seven blades, hub */
  function fan(x, y, r, on) {
    const at = (k, a) => `${(x + r * k * Math.cos(a)).toFixed(1)} ${(y + r * k * Math.sin(a)).toFixed(1)}`;
    const blades = range(7, i => { const a = i * Math.PI * 2 / 7; return `M${at(.26, a)}Q${at(.62, a - .16)} ${at(.93, a + .12)}A${r * .93} ${r * .93} 0 0 1 ${at(.93, a + .72)}Q${at(.6, a + .46)} ${at(.26, a + .62)}Z`; });
    return C(x, y, r, 'hole', rim('soft', 1.4)) + `<g class="fan${on ? ' turn' : ''}" style="transform-origin:${x}px ${y}px">${P(blades, 'blade', rim('line', .7))}</g>` + C(x, y, r * .3, 'black', rim('soft', 1)) + C(x, y, r * .13, 'blacktop');
  }
  /* A plug on the board: in its socket, or hanging on its cable next to it. n = pins across, m = pins down */
  function plug(x, y, w, h, n, m, ok, dx, dy) {
    const pins = (x, y, c) => range(n * m, i => R(x + w / n * (i % n + .5) - 1.5, y + h / m * (Math.floor(i / n) + .5) - 1.5, 3, 3, c));
    return R(x - 1, y - 1, w + 2, h + 2, ok ? 'black' : 'white', rim()) + (ok ? R(x, y, w, h, 'blacktop') + pins(x, y, 'hole') : pins(x, y, '#b58a22') + under(x + dx, y + dy, w, h) + R(x + dx, y + dy, w, h, 'blacktop', RED + ' rx="1.5"') + pins(x + dx, y + dy, 'hole'));
  }
  const slit = (x, y, w, h) => R(x, y, w, h, 'black', rim('soft', 1)) + (w > h ? R(x + 3, y + h / 2 - 1.5, w - 6, 3, 'hole') : R(x + w / 2 - 1.5, y + 3, 3, h - 6, 'hole'));
  const chips = (x, y, w, h, n, gap) => range(n, i => w < h ? R(x + 2.5, y + 5 + i * gap, w - 5, gap - 4, '#15191c', 'rx="1"') : R(x + 5 + i * gap, y + 3, gap - 4, h - 6, '#15191c', 'rx="1"'));

  /* What the screen shows, as a small picture */
  function screen(code, on) {
    const good = ['', 'hwslow', 'hwhot'].includes(code), rows = n => S(range(n, i => `M28 ${40 + i * 12}h${[70, 56, 78][i]}`), '#dfe6e9', 3), fill = !on ? 'hole' : good ? 'sky' : code === 'hwblue' ? '#1c5fb8' : '#050708';
    const inside = !on ? P('M15 19h40l-34 66h-6z', '#fff', 'opacity=".07"') : good ? P('M15 70q28 -22 56 -8t56 -12v39h-112z', 'hill') + R(15, 81, 112, 8, 'bar') + [18, 26, 34].map((x, i) => R(x, 83, 5, 4, ['#4fa3e0', '#ffd21f', '#8fa3ae'][i])).join('') + R(46, 30, 54, 34, 'white', rim('soft')) + R(46, 30, 54, 7, 'desktop') + S('M52 45h34M52 51h40M52 57h26', 'soft', 2)
      : code === 'hwblue' ? S('M30 34v4M30 44v4M44 32q-6 9 0 18', '#fff', 3.4, 'stroke-linecap="round"') + S('M28 62h72M28 69h58M28 76h40', '#fff', 2, 'opacity=".8"') : ['hwfan', 'hwtime', 'hwnodisk', 'hwgpup'].includes(code) ? rows(3) : code === 'hwnosig' ? R(43, 42, 56, 22, '#2b343a', rim('#8c9aa3', 1)) + S('M51 53h40', '#dfe6e9', 3) : '';
    return P('M60 96h22v12h-22z', 'blackside', rim()) + P('M44 114l8 -7h38l8 7z', 'blacktop', rim()) + R(44, 113, 54, 4, 'blackside', rim()) + box(10, 14, 122, 82, 'black', 5, 'rx="2"') + R(15, 19, 112, 70, fill) + inside + C(122, 92.5, 1.6, on ? '#3ddc84' : 'ledoff');
  }
  /* A socket for the screen: DisplayPort, with or without its plug */
  const jack = (y, used) => R(148, y, 11, 22, 'metal', rim()) + (used ? R(145, y + 3, 11, 16, 'blacktop', rim() + ' rx="1.5"') : R(150, y + 4, 5, 14, 'hole'));

  function draw(pc, sel, H) {
    const h = HW.of(pc), c = HW.look(pc), D = H.draw, part = (id, area, body, out = '') => `<g data-part="${id}" class="part${out && ' out'}${sel === id ? ' sel' : ''}"><rect x="${area[0]}" y="${area[1]}" width="${area[2]}" height="${area[3]}" rx="3" class="touch"/>${body}</g>`;
    const video = h.port === 'card' ? 262 : 84, live = !h.pulled && !h.loose, over = (id, [x, y, w, d]) => sel === id ? `<rect x="${x}" y="${y}" width="${w}" height="${d}" rx="3" class="mark"/>` : '';
    let out = P('M0 458h640v14h-640z', 'floor') + S('M0 458h640', 'line', 1) + R(0, 117, 146, 7, 'wood', rim()) + P('M0 124h146v5h-146z', '#000', 'opacity=".14"');
    /* the case: outside, inside */
    out += P('M158 458h480l-9 8h-486z', '#000', 'opacity=".22"') + box(150, 14, 480, 444, 'cab', 8, 'rx="2"') + R(157, 20, 466, 432, 'cabin', rim()) + P('M157 20h466v7h-459v425h-7z', '#000', 'opacity=".35"');
    /* outside: screen, its cable */
    out += part('screen', [4, 5, 138, 114], cord(way([[104, 92], [104, 106], [146, 106], [146, video], [152, video]], 7), 0, 1) + screen(c.code, pc.on), 1);
    if (h.open) {
      /* the board: sockets at the back, lines, coolers, small parts */
      out += under(170, 24, 320, 292, 6) + R(170, 24, 320, 292, 'pcb', rim('line', 1.2) + ' rx="3"');
      out += S('M200 196h110M206 201h96M320 60v120M448 62v52M452 62v46M334 226h110M196 270h170M440 190v36M444 190v40M330 30v16h-8M236 190v36M240 190v36', 'trace', 1.2) + [[179, 306], [481, 306], [481, 33]].map(([x, y]) => screw(x, y)).join('');
      out += [[64, 34], [102, 26], [132, 46]].map(([y, d], i) => box(166, y, 22, d, 'metal', 4) + (i === 1 ? R(170, y + 5, 14, 5, '#2f7de0') + R(170, y + 15, 14, 5, '#2f7de0') : i === 2 ? R(170, y + 6, 14, 14, 'hole') + C(174, y + 34, 3, '#2f7de0') + C(182, y + 34, 3, '#1f9d4d') : R(171, y + 7, 10, 20, 'hole'))).join('');
      out += box(236, 30, 76, 16, 'metal', 4) + S(range(9, i => `M${243 + i * 8} 32v12`), 'soft', 1.4) + slit(180, 210, 74, 9) + R(268, 206, 15, 15, '#15191c', rim('soft', .8)) + [294, 304, 314].map(x => C(x, 213, 4, 'metaltop', rim('soft', 1)) + P(`M${x - 4} 213a4 4 0 0 0 8 0z`, 'black')).join('');
      const lamp = (k, i) => `<circle cx="470" cy="${40 + i * 15}" r="4.5" class="lamp${c.lamp === k ? ' on' : ''}"/>`, n = ['cpu', 'dram', 'vga', 'boot'].indexOf(c.lamp);
      out += ['cpu', 'dram', 'vga', 'boot'].map(lamp).join('') + (c.lamp ? S(`M476 ${40 + n * 15}h20`, 'bad', 2) + R(496, 27 + n * 15, H.lamps[c.lamp].length * 13.5 + 14, 27, '#fff', rim('bad', 2) + ' rx="3"') + T(503, 47 + n * 15, H.lamps[c.lamp], 'lampname') : '') + `<circle cx="470" cy="293" r="5" class="lamp${c.board ? ' green' : ''}"/>`;
      /* processor, cooler, fan */
      const turn = c.fans && h.fan;
      out += part('cpu', [196, 54, 122, 136], (h.cool ? under(202, 60, 104, 104, 6) + box(202, 60, 104, 104, 'metal', 6) + S(range(12, i => `M${208 + i * 8.4} 62v100`), 'soft', 1.3, 'opacity=".55"') + (h.dust ? R(202, 60, 104, 104, 'dust', 'opacity=".55"') : '') + fan(254, 112, 45, turn)
          + (h.dust ? S('M214 74q8 -6 16 0t14 -2M268 68q8 6 20 0M210 100q8 6 6 16M292 98q-8 8 0 18M212 146q10 -8 20 0t18 2M262 152q10 -8 30 -2M232 96q10 -8 18 -2M258 124q10 8 20 0', 'dust', 6, 'stroke-linecap="round"') + S('M216 78q8 -6 12 0M272 72q8 4 14 0M216 148q8 -6 14 0M266 154q8 -6 18 -2', 'dusttop', 2.4, 'stroke-linecap="round"') : '')
          + (h.fan ? cord('M300 78H315', 0, 1) + plug(312, 72, 9, 13, 1, 3, 1) : plug(312, 72, 9, 13, 1, 3, 1).replace(/d-black\b/g, 'd-white') + cord('M300 78q22 8 15 32', 1, 1) + R(310, 108, 10, 14, 'blacktop', RED))
        : R(212, 72, 80, 80, 'metal', rim()) + (h.cpu ? R(220, 80, 64, 64, '#1f6b46', rim()) + box(226, 87, 52, 50, 'metaltop', 0) + (h.paste ? P('M252 105q9 -3 10 6t-8 9q-12 1 -11 -7t9 -8z', '#9aa3a8', rim('soft', 1)) : S('M234 98h28M234 104h20', 'soft', 2)) : R(220, 80, 64, 64, 'black', rim()) + S(range(12, i => `M224 ${85 + i * 5}h56`), '#d8a52c', 1.8, 'stroke-dasharray="1.8 3"')) + P('M222 142v-9l9 9z', '#d8a52c') + S('M298 70v84h-10', 'soft', 3)) + label(254, 185, D.cpu));
      /* memory: the clips of a slot stand open when nothing sits in it properly */
      out += part('mem', [326, 34, 118, 190], h.mem.map((m, i) => {
        const x = 334 + i * 27, clip = m && m.seat ? 0 : 5, card = more => R(x, 50, 15, 130, 'ram', more) + chips(x, 50, 15, 130, 7, 17.5);
        return R(x - 1, 48, 17, 134, 'black', rim('soft', 1)) + R(x + 6, 54, 3, 122, 'hole') + R(x + 1, 44 - clip, 13, 5 + clip, 'white', rim('soft', .8) + ' rx="1.5"') + R(x + 1, 179, 13, 5, 'white', rim('soft', .8) + ' rx="1.5"') + (!m ? '' : m.seat ? card(rim()) : `<g transform="rotate(5 ${x + 7} 116) translate(0 -9)">${under(x, 50, 15, 130, 3)}${card(RED)}</g>`) + label(x + 7, 201, i + 1);
      }).join('') + label(382, 222, D.mem));
      /* graphics card, SSD, battery */
      const slot = slit(180, 246, 254, 9), card = more => box(180, 234, 254, 30, 'black', 5, more) + R(174, 230, 6, 38, 'metal', rim()) + S('M330 241h78M330 247h78M330 253h78M330 259h78', 'soft', 1.6);
      out += part('gpu', [172, 228, 268, 42], (h.gpu ? h.gpu.seat ? under(180, 234, 254, 32) + card('') : slot + `<g transform="rotate(-2.4 180 250)">${card(RED)}</g>` : slot) + label(190, h.gpu ? 256 : 241, D.gpu, 'start'));
      const ssd = more => R(180, 280, 118, 22, 'black', more) + R(180, 282, 5, 18, '#d8a52c') + R(192, 283, 24, 16, '#15191c', rim('soft', .7)) + R(221, 283, 24, 16, '#15191c', rim('soft', .7)) + R(250, 283, 38, 16, '#e9eef1') + S('M254 288h28M254 293h20', '#7d8a92', 1.6);
      out += part('disk', [172, 273, 196, 38], R(176, 278, 9, 26, 'black', rim('soft', 1)) + (h.ssd ? h.ssd.seat ? under(180, 280, 118, 22, 3) + ssd(rim()) + screw(299, 291) : screw(299, 291) + `<g transform="rotate(-7 180 302)">${under(180, 280, 118, 22, 5)}${ssd(RED)}</g>` : `<rect x="186" y="280" width="112" height="22" fill="none" ${rim('soft', 1.2)} stroke-dasharray="5 4"/>` + screw(299, 291)) + label(310, 299, D.ssd, 'start'));
      out += part('bat', [382, 274, 42, 38], C(404, 294, 15, '#000', 'opacity=".3"') + C(403, 292, 15, 'black', rim('soft', 1)) + C(403, 292, 12.5, '#d9dfe2', rim('#7d8a92', 1)) + S('M398 292h10M403 287v10', '#46535b', 2.2));
      /* cables inside: they come from the power supply */
      out += part('board', [448, 108, 38, 180], cord(h.p24 ? way([[392, 366], [512, 366], [512, 148], [478, 148]], 16) : way([[392, 366], [512, 366], [512, 148], [505, 148]], 7), !h.p24) + plug(461, 116, 18, 64, 2, 8, h.p24, 32, 0)
        + cord(way([[176, 346], [163, 346], [163, 38], h.p8 ? [190, 38] : [166, 26]], 7), !h.p8) + plug(192, 30, 34, 15, 4, 2, h.p8, -34, -8) + cord(h.btn ? way([[478, 267], [610, 267], [610, 236]], 9) : 'M520 276q36 14 78 4q12 -8 12 -44', !h.btn, 1) + plug(461, 259, 18, 15, 3, 2, h.btn, 44, 10));
      out += `<g data-part="board" class="part"><rect x="190" y="26" width="38" height="24" class="touch"/></g>`;
      if (h.gpu) out += part('gpu', [418, 238, 20, 22], cord(way(h.gpu.power ? [[392, 388], [447, 388], [447, 250], [432, 250]] : [[392, 388], [447, 388], [447, 284]], 9), !h.gpu.power) + plug(418, 242, 15, 15, 2, 3, h.gpu.power, 22, 28));
      if (h.hdd) out += part('disk', [517, 94, 106, 56], cord(h.hdd.data ? way([[566, 140], [566, 206], [478, 206]], 12) : 'M566 140V188', !h.hdd.data, 1) + under(520, 98, 100, 46) + R(520, 98, 100, 46, 'metal', rim()) + [[526, 104], [614, 104], [526, 138], [614, 138]].map(([x, y]) => C(x, y, 2, 'soft')).join('') + T(570, 127, D.hdd, 'hdd', 'middle') + plug(461, 196, 18, 20, 1, 4, h.hdd.data, 96, -8));
    } else out += under(166, 26, 424, 290, 5) + R(166, 26, 424, 290, 'metal', rim('line', 1.2) + ' rx="2"') + S('M168 28h420M168 28v286', 'metaltop', 2) + [[176, 36], [580, 36], [176, 306], [580, 306]].map(([x, y]) => screw(x, y)).join('') + R(560, 140, 14, 62, 'metalside', rim() + ' rx="6"') + S(range(9, i => `M${230 + i * 14} 262v30`), 'soft', 4, 'stroke-linecap="round"') + T(378, 178, H.closed, 'large', 'middle');
    /* sockets for the screen, front button, power supply, power cable */
    out += jack(73, h.port === 'board') + (h.gpu ? jack(251, h.port === 'card') : '') + box(594, 204, 32, 44, 'cab', 0) + C(610, 226, 11, 'metalside', rim()) + `<circle cx="610" cy="225" r="8.5" class="button${c.fans ? ' on' : ''}"/>` + S('M610 220v5M606.500 222a5 5 0 1 0 7 0', c.fans ? '#14181b' : 'line', 1.6);
    out += part('power', [152, 328, 246, 126], under(168, 334, 224, 116, 5) + box(168, 336, 222, 114, 'black', 5) + screw(176, 440) + screw(382, 440) + R(175, 343, 22, 32, 'hole', rim('soft', 1) + ' rx="2"') + R(178, h.sw ? 346 : 358, 16, 14, 'blacktop', 'opacity=".9"') + T(186, 366, h.sw ? 'I' : '0', 'sw' + (h.sw ? '' : ' off'), 'middle') + fan(229, 402, 32, c.fans) + S('M197 402h64M229 370v64', 'soft', 1.2) + `<circle cx="229" cy="402" r="20" fill="none" ${rim('soft', 1.2)}/>` + R(166, 397, 11, 24, 'hole', rim('soft', 1.2)) + label(268, 409, D.power, 'start'));
    const wall = box(14, 380, 56, 56, 'white', 3, 'rx="3"') + C(42, 408, 21, 'whiteside', rim('soft', 1)) + C(42, 408, 16, 'black', rim()) + C(42, 408, 9, 'blacktop', rim());
    out += part('power', [8, 370, 138, 84], wall + (live ? cord('M46 408H160') + R(152, 399, 18, 20, 'blacktop', rim() + ' rx="2"') : cord('M46 408H96q18 0 18 20v4', h.loose) + R(104, 432, 20, 17, 'blacktop', (h.loose ? RED : rim()) + ' rx="2"') + R(110, 446, 8, 3, 'hole')), 1);
    return `<svg viewBox="0 0 640 472" class="pcpic" aria-hidden="true">${out}${h.open ? { cpu: over('cpu', [196, 54, 122, 136]), mem: over('mem', [326, 34, 118, 190]), gpu: over('gpu', [172, 228, 268, 42]), disk: over('disk', [172, 273, 196, 38]) + (h.hdd ? over('disk', [517, 94, 106, 56]) : ''), bat: over('bat', [382, 274, 42, 38]), board: over('board', [448, 108, 38, 180]) }[sel] || '' : ''}${over('power', [152, 328, 246, 126])}</svg>`;
  }
  const View = { draw };
  if (node) module.exports = View; else root.HwView = View;
})(typeof globalThis !== 'undefined' ? globalThis : this);
