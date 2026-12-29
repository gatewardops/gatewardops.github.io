/* The pages of "More networking" under Devices: the command line of a switch, port forwarding and IPv6, plus the borders of divided networks.
   They are added to the pages of devices.js and work in the same way. The commands themselves are in ios.js */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, Net = node ? require('./net.js') : root.Net, D = node ? require('./devices.js') : root.Devices, Ios = node ? require('./ios.js') : root.Ios;
  const { esc, field, check, note, button } = D.parts, U = o => o.t.nw, ifs = (o, dev) => o.w.hosts[dev].ifs, title = (o, f) => `<h4>${o.t.zone[f.zone]}<i>VLAN ${f.tag || 10}</i></h4>`;

  /* ===== The command line ===== */
  /* Buttons for the way into and out of a mode, and for looking. What repairs a fault has to be typed. Ends with a space or a slash: it is only written into the line */
  const QUICK = { user: ['enable'], exec: ['show vlan brief', 'show interfaces status', 'show interfaces trunk', 'configure terminal'], config: ['interface gi0/', 'do show vlan brief', 'do show interfaces status', 'end'], if: ['interface gi0/', 'do show vlan brief', 'do show interfaces status', 'end'], vlan: ['do show vlan brief', 'exit', 'end'], line: ['exit', 'end'] };
  const lines = out => out.map(l => Array.isArray(l) ? `<b>${esc(l[0])}</b> ${esc(l[1])}` : esc(l)).join('\n');
  function cli(o, dev) {
    const s = o.session(dev), N = U(o), at = Ios.prompt(o.w, dev, s);
    return [N.cli, `<p class="dim">${N.cliSub}</p><div class="term ios"><pre id="out" tabindex="0" aria-label="${N.out}">${lines(s.out)}</pre><form data-form="ios"><label for="cmd">${esc(at)}</label><input id="cmd" aria-label="${o.t.pc.cmdLabel}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"><button>${o.t.pc.run}</button></form></div>` +
      `<div class="quick">${QUICK[s.mode].map(c => button(esc(c.trim()), `data-ios="${esc(c)}"`)).join('')}${button('?', `data-ios="?" aria-label="${N.ask}" title="${N.ask}"`)}${button('Tab', `data-iokey="tab" aria-label="${N.tab}" title="${N.tab}"`)}${button('↑', `data-iokey="up" aria-label="${N.last}" title="${N.last}"`)}</div>`];
  }

  /* ===== Port forwarding ===== */
  const filled = f => +f.port > 0 && Net.num(f.to) > 0;
  function publish(o, dev) {
    const N = U(o), A = o.t.adm, list = o.w.hosts[dev].forwards;
    return [N.publish, `<p class="dim">${N.publishSub}</p>` + list.map((f, i) => { const at = `hosts|${dev}|forwards|${i}|`; return `<div class="net"><div class="line"><h4>${N.entry(i + 1)}</h4>${button(N.remove, `data-drop="${dev}|${i}" aria-label="${N.remove}: ${N.entry(i + 1)}"`)}</div><div class="fs">${field(o, N.fromPort, at + 'port')}${field(o, N.to, at + 'to')}${field(o, N.inner, at + 'inner', { hint: N.same })}</div>${note(o, `publish ${dev} ${i}`)}</div>`; }).join('') +
      (list.length ? '' : `<p>${N.closed}</p>`) + `<div class="line">${button(N.add, `data-publish="${dev}"`)}</div>`];
  }

  /* ===== IPv6 ===== */
  const six = (o, dev) => [U(o).six, `<p class="dim">${U(o).sixSub((o.w.isp6 || {})[dev])}</p>` + ifs(o, dev).map((f, i) => !f.v6 ? '' : `<div class="net">${title(o, f)}${check(o, U(o).ra, `hosts|${dev}|ifs|${i}|v6|on`)}<div class="fs one">${field(o, U(o).sixNet, `hosts|${dev}|ifs|${i}|v6|net`, { text: true })}</div>${note(o, `six ${dev} ${i}`)}</div>`).join('') + `<div class="net"><h4>${U(o).wall}</h4>${check(o, U(o).wallOn, `hosts|${dev}|wall6`)}${note(o, 'wall6 ' + dev)}</div>`];

  /* ===== Messages that follow from the state ===== */
  const span = f => { if (!Net.maskOk(f.mask) || Net.num(f.ip) < 0) return null; const size = 2 ** (32 - Net.bits(f.mask)), a = (Net.num(f.ip) & Net.num(f.mask)) >>> 0; return [a, a + size - 1, size]; };
  const NOTES = {
    publish(o, dev, i) {
      const N = U(o), f = o.w.hosts[dev].forwards[i]; if (!f || !filled(f)) return ['', N.fill]; const first = o.w.hosts[dev].forwards.findIndex(x => +x.port === +f.port); if (first !== +i) return ['bad', N.twice(first + 1)];
      const r = Net.outside(o.w, dev, +f.port), at = Object.keys(o.w.hosts).find(h => o.w.hosts[h] === r.host); return r.ok ? ['', N.reach(o.t.dev[at] || at, +(f.inner || f.port))] : ['bad', N.fail[r.code]];
    },
    six(o, dev, i) {
      const N = U(o), f = ifs(o, dev)[i], other = ifs(o, dev).find(x => x !== f && x.v6 && x.v6.net === f.v6.net);
      return !f.v6.on ? ['bad', N.raOff] : other ? ['bad', N.sixTwice(o.t.zone[other.zone])] : !Net.six.within(f.v6.net, (o.w.isp6 || {})[dev]) ? ['bad', N.sixOut] : ['ok', N.sixOk(f.v6.net)];
    },
    wall6: (o, dev) => o.w.hosts[dev].wall6 ? ['ok', U(o).wallOk] : ['bad', U(o).wallBad],
    cut(o, dev, i) {
      const N = U(o), list = ifs(o, dev), f = list[i], a = span(f); if (!a) return ['', ''];
      const hit = list.find(x => { const b = x !== f && span(x); return b && a[0] <= b[1] && b[0] <= a[1]; }), p = f.pool, out = p.on && ![p.from, p.to].every(x => Net.num(x) >= a[0] && Net.num(x) <= a[1]), text = N.span(Net.text(a[0]), Net.text(a[1]), a[2] - 2);
      return hit ? ['bad', text + ' ' + N.clash(o.t.zone[hit.zone])] : out ? ['bad', text + ' ' + N.poolOut] : ['ok', text];
    }
  };
  D.add({ cli, publish, six }, NOTES);
  const NwView = { lines, QUICK };
  if (node) module.exports = NwView; else root.NwView = NwView;
})(typeof globalThis !== 'undefined' ? globalThis : this);
