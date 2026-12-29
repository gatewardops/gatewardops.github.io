/* Draws the open PC: screen, socket and cables on the left, the case with board, memory, cards and disks on the right.
   Only what a technician can see is drawn: a module that sits crooked, a plug that hangs loose, dust, lamps. A broken part looks like a healthy one.
   A click on a part opens it in the list next to the drawing (data-part). For the keyboard and for screen readers that list is enough, so the drawing is hidden from them. */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, HW = node ? require('./hw.js') : root.HW;
  const rect = (x, y, w, h, cls, more) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${cls || ''}" ${more || 'rx="3"'}/>`, line = (d, cls) => `<path d="${d}" class="cord ${cls || ''}"/>`, text = (x, y, t, cls) => `<text x="${x}" y="${y}" class="${cls || ''}">${t}</text>`;
  const fan = (x, y, r, on) => `<g class="fan${on ? ' turn' : ''}" style="transform-origin:${x}px ${y}px"><circle cx="${x}" cy="${y}" r="${r}"/>${[0, 45, 90, 135, 180, 225, 270, 315].map(a => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); return `<path d="M${(x + c * r * .27).toFixed(1)} ${(y + s * r * .27).toFixed(1)}L${(x + c * r * .92).toFixed(1)} ${(y + s * r * .92).toFixed(1)}"/>`; }).join('')}<circle cx="${x}" cy="${y}" r="${(r * .26).toFixed(1)}"/></g>`;
  /* A plug: in its socket, or red and hanging on its cable next to it */
  const plug = (x, y, w, h, ok, dx, dy) => rect(x, y, w, h, ok ? 'jack' : 'gap') + (ok ? '' : rect(x + dx, y + dy, w, h, 'crooked'));

  /* What the screen shows, as a small picture */
  function screen(code, on) {
    const x = 10, y = 14, w = 122, h = 82, rows = n => Array.from({ length: n }, (_, i) => `<path class="letters" d="M${x + 14} ${y + 24 + i * 13}h${[78, 62, 84][i]}"/>`).join('');
    const win = '<g class="logo">' + [[0, 0], [17, 0], [0, 17], [17, 17]].map(([a, b]) => `<rect x="${x + 45 + a}" y="${y + 25 + b}" width="14" height="14"/>`).join('') + '</g>';
    const inside = !on ? '' : ['', 'hwslow', 'hwhot'].includes(code) ? win : code === 'hwblue' ? `<text class="sad" x="${x + 44}" y="${y + 54}">:(</text>` : ['hwfan', 'hwtime', 'hwnodisk', 'hwgpup'].includes(code) ? rows(3) : code === 'hwnosig' ? rows(1) : '';
    return `<path class="stroke" d="M71 96v18M45 116h52"/>` + rect(x, y, w, h, 'glass ' + (!on ? '' : ['', 'hwslow', 'hwhot'].includes(code) ? 'light' : code === 'hwblue' ? 'blue' : ''), 'rx="4"') + inside;
  }

  function draw(pc, sel, H) {
    const h = HW.of(pc), c = HW.look(pc), D = H.draw, part = (id, box, body) => `<g data-part="${id}" class="part${sel === id ? ' sel' : ''}">${rect(...box, 'touch')}${body}</g>`;
    const video = h.port === 'card' ? 262 : 84, live = !h.pulled && !h.loose; let out = '';
    /* outside: screen, its cable, socket and power cable */
    out += part('screen', [4, 8, 134, 112], line(`M71 106H146V${video}H168`, 'video') + screen(c.code, pc.on));
    out += rect(150, 8, 484, 456, 'tower', 'rx="6"');
    if (h.open) {
      out += rect(170, 24, 320, 292, 'board');
      const lamp = (k, i) => `<circle cx="470" cy="${40 + i * 15}" r="4.5" class="lamp${c.lamp === k ? ' on' : ''}"/>`; out += '<g>' + ['cpu', 'dram', 'vga', 'boot'].map(lamp).join('') + (c.lamp ? text(498, 47 + ['cpu', 'dram', 'vga', 'boot'].indexOf(c.lamp) * 15, H.lamps[c.lamp], 'red') : '') + `<circle cx="470" cy="298" r="5" class="lamp${c.board ? ' green' : ''}"/></g>`;
      /* processor, cooler, fan */
      const turn = c.fans && h.fan;
      out += part('cpu', [196, 56, 116, 132], (h.cool ? rect(200, 60, 104, 104, h.dust ? 'dusty' : 'metal') + fan(252, 112, 43, turn) + (h.dust ? '<path class="dust" d="M216 78h14M238 70h20M272 84h16M212 104h10M284 112h12M222 140h18M256 150h22M240 122h8M264 98h10"/>' : '') + (h.fan ? line('M304 84h10') + rect(312, 78, 9, 13, 'jack') : line('M304 84q14 6 8 26', 'off') + rect(307, 108, 9, 13, 'crooked')) : rect(214, 74, 76, 76, h.cpu ? 'chip' : 'empty') + (h.cpu ? rect(224, 84, 56, 56, 'lid') + (h.paste ? '<circle cx="252" cy="112" r="7" class="paste"/>' : '') + '<path class="mark" d="M218 146v-9l9 9z"/>' : '<path class="mark" d="M218 146v-9l9 9z"/>')) + text(252, 184, D.cpu, 'mid'));
      /* memory */
      out += part('mem', [326, 40, 118, 184], h.mem.map((m, i) => { const x = 334 + i * 27; return rect(x, 52, 15, 128, 'empty') + (!m ? '' : m.seat ? rect(x, 52, 15, 128, 'module') : `<g transform="rotate(5 ${x + 7} 116)">${rect(x, 42, 15, 128, 'crooked')}</g>`) + text(x + 7, 199, i + 1, 'mid'); }).join('') + text(382, 219, D.mem, 'mid'));
      /* graphics card, SSD, battery */
      out += part('gpu', [176, 232, 262, 36], (h.gpu ? h.gpu.seat ? rect(180, 236, 254, 28, 'gcard') : `<g transform="rotate(-1.8 180 250)">${rect(180, 236, 254, 28, 'crooked')}</g>` : rect(180, 236, 254, 28, 'empty')) + text(190, 257, D.gpu, h.gpu ? h.gpu.seat ? 'on-card' : 'on-loose' : ''));
      out += part('disk', [176, 274, 190, 36], (h.ssd ? h.ssd.seat ? rect(180, 280, 118, 22, 'chip') : `<g transform="rotate(-6 180 302)">${rect(180, 280, 118, 22, 'crooked')}</g>` : rect(180, 280, 118, 22, 'empty')) + text(308, 298, D.ssd));
      out += part('bat', [380, 274, 46, 38], '<circle cx="403" cy="293" r="14" class="coin"/><path class="stroke" d="M398 293h10M403 288v10"/>');
      /* cables inside: they come from the power supply */
      out += part('board', [446, 108, 40, 180], line('M392 366H514V148H484', h.p24 ? '' : 'off') + plug(462, 118, 18, 60, h.p24, 32, 0) + line('M176 340H161V38H186', h.p8 ? '' : 'off') + plug(186, 31, 34, 14, h.p8, -30, -16) + line(h.btn ? 'M480 268H610V236' : 'M524 276q30 14 86 -8V236', h.btn ? 'thin' : 'thin off') + plug(462, 260, 18, 14, h.btn, 46, 10));
      out += `<g data-part="board" class="part">${rect(180, 26, 48, 24, 'touch')}</g>`;
      if (h.gpu) out += part('gpu', [416, 240, 20, 22], line('M392 384H446V250H436', h.gpu.power ? '' : 'off') + plug(420, 243, 14, 14, h.gpu.power, 20, 26));
      if (h.hdd) out += part('disk', [518, 96, 110, 52], rect(520, 98, 106, 46, 'metal') + text(573, 128, D.hdd, 'mid') + line(h.hdd.data ? 'M568 144V206H480' : 'M568 144V190', h.hdd.data ? '' : 'off') + rect(462, 196, 18, 20, h.hdd.data ? 'jack' : 'gap') + (h.hdd.data ? '' : rect(559, 188, 18, 20, 'crooked')));
    } else out += rect(172, 26, 440, 290, 'panel') + '<path class="stroke" d="M172 26l22 22M612 26l-22 22M172 316l22-22M612 316l-22-22"/>' + text(392, 180, H.closed, 'mid large');
    /* sockets for the screen, front button, power supply, power cable */
    out += rect(150, 74, 11, 20, h.port === 'board' ? 'jack' : 'gap') + (h.gpu ? rect(150, 252, 11, 20, h.port === 'card' ? 'jack' : 'gap') : '') + `<circle cx="610" cy="226" r="10" class="button${c.fans ? ' on' : ''}"/>`;
    out += part('power', [150, 330, 246, 126], rect(168, 334, 224, 116, 'supply') + rect(176, 344, 18, 30, 'rocker') + text(185, 366, h.sw ? 'I' : '0', 'mid sw' + (h.sw ? '' : ' off')) + fan(227, 398, 28, c.fans) + text(263, 405, D.power, 'on-supply'));
    out += part('power', [8, 372, 140, 84], rect(14, 380, 56, 56, 'socket') + '<circle cx="42" cy="408" r="18" class="ring"/>' + (live ? line('M50 408H168') + '<circle cx="36" cy="408" r="3" class="pin"/><circle cx="48" cy="408" r="3" class="pin"/>' + rect(160, 398, 12, 20, 'jack') : line('M50 408H96q18 0 18 22v8', h.loose ? 'off' : '') + rect(105, 434, 18, 14, h.loose ? 'crooked' : 'jack')));
    return `<svg viewBox="0 0 640 472" class="pcpic" aria-hidden="true">${out}</svg>`;
  }
  const View = { draw };
  if (node) module.exports = View; else root.HwView = View;
})(typeof globalThis !== 'undefined' ? globalThis : this);
