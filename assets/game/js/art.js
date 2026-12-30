/* The parts all drawings are made of: rooms and cabinet (scene.js), open PC (hw-view.js), device pages (devices.js).
   c = the name of a colour (--d-... in game.css, by day and by night) or a colour. m = more attributes. */
(function (root) {
  'use strict';
  const col = c => /^[a-z]\w*$/.test(c) && c !== 'none' ? `var(--d-${c})` : c;
  const R = (x, y, w, h, c, m = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${col(c)}" ${m}/>`, C = (x, y, r, c, m = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${col(c)}" ${m}/>`, P = (d, c, m = '') => `<path d="${d}" fill="${col(c)}" ${m}/>`;
  const S = (d, c, w = 1.5, m = '') => `<path d="${d}" fill="none" stroke="${col(c)}" stroke-width="${w}" ${m}/>`, T = (x, y, t, c = '', a = '') => `<text ${c ? `class="${c}" ` : ''}x="${x}" y="${y}"${a ? ` text-anchor="${a}"` : ''}>${t}</text>`;
  const rim = (c = 'line', w = .8) => `stroke="${col(c)}" stroke-width="${w}" stroke-linejoin="round"`;
  /* a device: front, top and right side */
  const box = (x, y, w, h, kind = 'dev', d = 10, m = '') => P(`M${x} ${y}l${d} ${-d * .6}h${w}l${-d} ${d * .6}z`, kind + 'top', rim()) + P(`M${x + w} ${y}l${d} ${-d * .6}v${h}l${-d} ${d * .6}z`, kind + 'side', rim()) + R(x, y, w, h, kind, rim() + ' ' + m);
  const grille = (x, y, w, h, c = 'soft') => S(Array.from({ length: Math.floor(h / 6) }, (_, i) => `M${x} ${y + 3 + i * 6}h${w}`).join(''), c, 2.4, 'stroke-dasharray="4 3"'), screw = (x, y) => C(x, y, 3.2, 'frame', rim('soft', 1)) + S(`M${x - 1.8} ${y - 1.8}l3.600 3.600M${x + 1.8} ${y - 1.8}l-3.600 3.600`, 'soft', .9);
  const fan = (x, y, r, c = 'soft') => C(x, y, r, 'hole', rim(c, 1.2)) + S([.3, .55, .8].map(k => `M${x - r * k} ${y}a${r * k} ${r * k} 0 1 0 ${2 * r * k} 0a${r * k} ${r * k} 0 1 0 ${-2 * r * k} 0`).join('') + `M${x - r * .7} ${y - r * .7}l${r * 1.4} ${r * 1.4}m0 ${-r * 1.4}l${-r * 1.4} ${r * 1.4}`, c, 1.1);
  /* A way with round corners for a cable: [x, y], [x, y], ... */
  function way(points, r = 9) {
    let d = `M${points[0].join(' ')}`;
    for (let i = 1; i < points.length - 1; i++) {
      const [a, b, c] = [points[i - 1], points[i], points[i + 1]], to = p => { const l = Math.hypot(p[0] - b[0], p[1] - b[1]), k = Math.min(r, l / 2) / l; return `${+(b[0] + (p[0] - b[0]) * k).toFixed(1)} ${+(b[1] + (p[1] - b[1]) * k).toFixed(1)}`; };
      d += `L${to(a)}Q${b.join(' ')} ${to(c)}`;
    }
    return d + `L${points[points.length - 1].join(' ')}`;
  }
  const Art = { R, C, P, S, T, rim, box, grille, screw, fan, way };
  if (typeof module !== 'undefined' && module.exports) module.exports = Art; else root.Art = Art;
})(typeof globalThis !== 'undefined' ? globalThis : this);
