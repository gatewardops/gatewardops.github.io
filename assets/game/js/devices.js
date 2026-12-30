/* The pages of routers, switches, access points and servers, plus shopping list and patch panel of the project.
   html(o, dev) draws all sections of a device. A field knows its place in the world (data-cfg), set() checks the text and stores it.
   sync() writes the current values and messages into the open page without drawing it again, so that the keyboard keeps its place. */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, Net = node ? require('./net.js') : root.Net, Kit = node ? require('./kit.js') : root.Kit;
  const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const { R, C, P, S, T, rim, box, grille, screw } = node ? require('./art.js') : root.Art, win = () => node ? require('./win.js') : root.Win;   // win.js is read after this file
  const MASKS = [16, 22, 23, 24, 25, 26, 27, 28, 29, 30].map(b => [b, Net.text((0xffffffff << (32 - b)) >>> 0)]);
  const read = (w, path) => path.split('|').reduce((x, k) => x && x[k], w);
  let id = 0; const more = {};      // more: messages of nw-view.js

  /* o: { t: texts, w: world, level } */
  const field = (o, label, path, more) => `<label class="f"><span>${label}</span><input data-cfg="${esc(path)}" value="${esc(read(o.w, path))}" placeholder="${esc((more || {}).hint)}" ${(more || {}).text ? '' : 'inputmode="decimal"'} ${(more || {}).off ? 'disabled' : ''} autocomplete="off" autocapitalize="off" spellcheck="false"><small class="err"></small></label>`;
  const pick = (label, path, list, now, off) => `<label class="f"><span>${label}</span><select data-cfg="${esc(path)}" ${off ? 'disabled' : ''}>${list.map(([v, text]) => `<option value="${esc(v)}" ${String(v) === String(now === undefined || now === null ? '' : now) ? 'selected' : ''} ${v === '' && path.endsWith('mask') ? 'disabled' : ''}>${esc(text)}</option>`).join('')}</select><small class="err"></small></label>`;
  function mask(o, label, path, off) {
    const now = read(o.w, path) || '', list = MASKS.map(([b, m]) => [m, `${m} /${b}`]);
    if (!now) list.unshift(['', o.t.adm.maskPick]); else if (!list.some(x => x[0] === now)) list.unshift([now, now]);
    return pick(label, path, list, now, off);
  }
  const check = (o, label, path) => `<label class="pick"><input type="checkbox" data-cfg="${esc(path)}" ${read(o.w, path) ? 'checked' : ''}>${label}</label>`;
  const note = (o, name) => { const [cls, text] = notes(o, name); return `<p class="note ${cls}" data-note="${esc(name)}">${text}</p>`; };
  const button = (label, attr, main) => `<button type="button" ${attr}${main ? ' class="main"' : ''}>${label}</button>`;
  const line = (text, state, good, btn) => `<li><span>${text}</span><b class="${good ? 'free' : 'shut'}">${state}</b>${btn}</li>`;
  const vlans = o => o.w.vlans.map(([v, z]) => [v, `${v} ${o.t.zone[z]}`]);
  const zone = (o, z) => o.t.zone[z];
  const portText = p => p === 'up' ? 'UP' : p;

  /* Messages that follow from the state: [class, text] */
  function notes(o, name) {
    const A = o.t.adm, w = o.w, [kind, a, b] = name.split(' '); if (more[kind]) return more[kind](o, a, b);
    if (kind === 'wan') return Net.online(w, a) ? ['ok', A.wanOk] : ['bad', A.wanBad];
    if (kind === 'vpn') { const t = Net.tunnel(w, a); return t.up ? ['ok', A.vpnOk] : ['bad', A.vpnBad[t.why]]; }
    if (kind === 'login') return Kit.strong(w.sets.router.pass) ? ['ok', A.loginOk] : ['bad', A.loginBad];
    if (kind === 'ap') return Net.link(w, w.aps[a].port).up ? ['ok', A.wifiOk] : ['bad', A.wifiBad];
    if (kind === 'save') return w.sets.sw.saved === o.level.saved(w) ? ['ok', A.saveOk] : ['bad', A.saveBad];
    if (kind === 'relay') { const f = w.hosts.router.ifs.find(x => x.zone === a).pool; return f.on ? ['ok', A.relayOk(f.from, f.to)] : f.relay ? ['bad', A.relayBad] : ['', '']; }
    if (kind === 'net') { const f = o.level.netFaults && o.level.netFaults(w)[a], need = o.level.netFaults && o.level.NETS.find(n => n[0] === a)[2]; return !f || f === 'empty' ? ['', ''] : ['bad', f === 'small' ? A.netFault.small(need) : A.netFault[f]]; }
    return ['', b || ''];
  }

  const sections = {
    ip(o, dev) {
      const A = o.t.adm, f = o.w.hosts[dev].ifs[0], at = `hosts|${dev}|ifs|0|`, auto = f.mode === 'dhcp';
      const radio = (v, label) => `<label class="pick"><input type="radio" name="cfgmode" value="${v}" data-cfg="${at}mode" ${f.mode === v ? 'checked' : ''}>${label}</label>`;
      return [A.ip, radio('dhcp', A.auto) + radio('static', A.fixed) + `<div class="fs">${field(o, A.address, at + 'ip', { off: auto })}${mask(o, A.mask, at + 'mask', auto)}${field(o, A.gateway, at + 'gw', { off: auto })}${field(o, A.dnsPc, at + 'dns', { off: auto })}</div>` + (auto ? `<p class="dim">${o.t.pc.now}: ${Net.conf(o.w, dev).ip || '–'}</p>` : '')];
    },
    nets(o, dev) {
      const A = o.t.adm, big = !!o.level.NETS;
      return [A.nets, o.w.hosts[dev].ifs.map((f, i) => {
        const at = `hosts|${dev}|ifs|${i}|`, need = big && o.level.NETS.find(n => n[0] === f.zone)[2];
        return `<div class="net"><h4>${zone(o, f.zone)}${f.tag || o.w.hosts[dev].ifs.length > 1 ? `<i>VLAN ${f.tag || 10}</i>` : ''}${need ? `<i>${A.devices(need)}</i>` : ''}</h4><div class="fs">${field(o, A.address, at + 'ip')}${mask(o, A.mask, at + 'mask')}</div>${note(o, o.level.cuts ? `cut ${dev} ${i}` : 'net ' + f.zone)}` +
          (big && f.zone === 'servers' ? '' : (o.level.relay || []).includes(f.zone) ? `<div class="fs one">${field(o, A.relay, at + 'pool|relay')}</div>${note(o, 'relay ' + f.zone)}` : `${check(o, A.dhcp, at + 'pool|on')}<div class="fs">${field(o, A.from, at + 'pool|from')}${field(o, A.to, at + 'pool|to')}${big ? '' : field(o, A.gw, at + 'pool|gw', { hint: A.dnsOwn }) + field(o, A.dns, at + 'pool|dns', { hint: A.dnsOwn })}</div>`) + '</div>';
      }).join('')];
    },
    rules(o, dev) {
      const A = o.t.adm, list = o.w.hosts[dev].rules;
      return [A.rules, `<p class="dim">${A.rulesSub}</p><ol class="fw">` + list.map((r, i) => {
        const open = r.act === 'allow', name = `${zone(o, r.from)} → ${zone(o, r.to)}, ${r.port === 'any' ? A.all : r.port === 'ad' ? A.adPorts : A.port + ' ' + r.port}`;
        return `<li><span>${name}</span><b class="${open ? 'free' : 'shut'}">${open ? A.allowed : A.blocked}</b><span class="btns">${button(open ? A.block : A.allow, `data-rule="${dev}|${i}" aria-label="${open ? A.block : A.allow}: ${name}"`)}` +
          (list.length > 1 ? button('↑', `data-move="${dev}|${i}|-1" class="sq" aria-label="${A.up}: ${name}" ${i ? '' : 'disabled'}`) + button('↓', `data-move="${dev}|${i}|1" class="sq" aria-label="${A.down}: ${name}" ${i < list.length - 1 ? '' : 'disabled'}`) : '') + '</span></li>';
      }).join('') + '</ol>'];
    },
    names: (o, dev) => [o.t.adm.names, `<p class="dim">${o.t.adm.namesSub}</p><div class="fs">${Object.keys(o.w.hosts[dev].names).map(n => field(o, n, `hosts|${dev}|names|${n}`)).join('')}</div>`],
    wan: (o, dev) => [o.t.adm.wan, note(o, 'wan ' + dev) + `<div class="fs">${field(o, o.t.adm.address, `hosts|${dev}|wan|ip`)}${mask(o, o.t.adm.mask, `hosts|${dev}|wan|mask`)}${field(o, o.t.adm.wanGw, `hosts|${dev}|wan|gw`)}</div>`],
    vpn: (o, dev) => [o.t.adm.vpn, note(o, 'vpn ' + dev) + `<div class="fs">${field(o, o.t.adm.peer, `hosts|${dev}|vpn|peer`)}${field(o, o.t.adm.key, `hosts|${dev}|vpn|key`, { text: true })}${field(o, o.t.adm.remote, `hosts|${dev}|vpn|net`)}${mask(o, o.t.adm.mask, `hosts|${dev}|vpn|mask`)}</div>`],
    forwards: (o, dev) => [o.t.adm.forwards, '<ul class="fw">' + o.w.hosts[dev].forwards.map((f, i) => line(o.t.adm.forward(f.port, f.to), f.on ? o.t.adm.open : o.t.adm.closed, !f.on, button(f.on ? o.t.adm.close : o.t.adm.reopen, `data-toggle="hosts|${dev}|forwards|${i}|on"`))).join('') + '</ul>'],
    login: o => [o.t.adm.login, `<div class="fs one">${field(o, o.t.adm.pass, 'sets|router|pass', { text: true })}</div>${note(o, 'login')}`],
    matrix(o, dev) {
      const A = o.t.adm, w = o.w, list = w.vlans, rows = [];
      if (o.level.BLOCKS) {
        if (!w.have.sw || o.level.SWITCHES.indexOf(dev) >= w.have.sw) return [A.matrix, `<p>${A.first}</p>`];
        o.level.BLOCKS.filter(([b]) => w.patch[b] === dev).forEach(([b, , n]) => rows.push(['groups|' + b, `${A.group[b]}<small>${A.sockets(n)}</small>`, w.groups[b], A.group[b]]));
        ['u1', 'u2'].forEach((u, i) => rows.push([`ports|${dev}.${u}`, A.uplink(i + 1), w.ports[dev + '.' + u], A.uplink(i + 1)]));
      } else Object.keys(w.ports).filter(p => w.ports[p].dev === dev).forEach(p => { const n = portText(p.split('.')[1]); rows.push(['ports|' + p, n + (Net.link(w, p).up ? '<i class="live" title="' + A.lit + '"></i>' : ''), w.ports[p], A.matrixPort + ' ' + n]); });
      return [A.matrix, `<p class="dim">${A.matrixSub}</p><table class="matrix"><tr><th scope="col">${A.matrixPort}</th>${list.map(([v, z]) => `<th scope="col">${v}<small>${zone(o, z)}</small></th>`).join('')}</tr>` + rows.map(([key, label, p, plain]) => `<tr><th scope="row">${label}</th>${list.map(([v, z]) => { const is = p.vlan === v ? 'U' : (p.tagged || []).includes(v) ? 'T' : ''; return `<td><button type="button" data-cell="${key}|${v}" class="c${is} v${v}" aria-label="${plain}, VLAN ${v} ${zone(o, z)}: ${A.cell[is]}">${is || '–'}</button></td>`; }).join('')}</tr>`).join('') + '</table>'];
    },
    macs: (o, dev) => [o.t.adm.macs, `<p class="dim">${o.t.adm.macsSub}</p><table class="plain-t"><tr><th scope="col">${o.t.adm.matrixPort}</th><th scope="col">VLAN</th><th scope="col">${o.t.adm.mac}</th></tr>${Net.macTable(o.w, dev).map(m => ({ ...m, n: portText(m.port.split('.')[1]) })).sort((a, b) => (a.n > b.n) - (a.n < b.n)).map(m => `<tr><td>${m.n}</td><td>${m.vlan}</td><td class="mono">${m.mac}</td></tr>`).join('')}</table>`],
    poe: (o, dev) => [o.t.adm.poe, '<ul class="fw">' + [1, 2, 3, 4].map(n => { const p = o.w.ports[dev + '.' + n]; return line(`${o.t.adm.matrixPort} ${n}`, p.poe ? o.t.adm.poeOn : o.t.adm.poeOff, p.poe, button(p.poe ? o.t.adm.turnOff : o.t.adm.turnOn, `data-toggle="ports|${dev}.${n}|poe" aria-label="${p.poe ? o.t.adm.turnOff : o.t.adm.turnOn}: ${o.t.adm.matrixPort} ${n}"`)); }).join('') + '</ul>'],
    onoff: (o, dev) => [o.t.adm.onoff, '<ul class="fw">' + [1, 2, 3, 4, 5, 6, 7, 8].map(n => { const p = o.w.ports[dev + '.' + n], A = o.t.adm, up = Net.link(o.w, dev + '.' + n).up; return line(`${A.matrixPort} ${n}`, p.off ? A.off : up ? A.lit : A.dark, !p.off && up, button(p.off ? A.turnOn : A.turnOff, `data-toggle="ports|${dev}.${n}|off" aria-label="${p.off ? A.turnOn : A.turnOff}: ${A.matrixPort} ${n}"`)); }).join('') + '</ul>'],
    telnet: o => { const on = o.w.sets.sw.telnet, A = o.t.adm; return [A.telnet, `<div class="line"><p class="note ${on ? 'bad' : 'ok'}">${on ? A.telnetOn : A.telnetOff}</p>${button(on ? A.turnOff : A.turnOn, 'data-toggle="sets|sw|telnet"')}</div>`]; },
    save: o => [o.t.adm.save, `<div class="line">${note(o, 'save')}${button(o.t.adm.saveBtn, 'data-keep="sw"', true)}</div>`],
    wifi: (o, dev) => [o.t.adm.wifi, note(o, 'ap ' + dev) + o.w.aps[dev].nets.map((n, i) => `<div class="net"><h4>${esc(n.ssid)}</h4>${check(o, o.t.adm.wifiOn, `aps|${dev}|nets|${i}|on`)}<div class="fs ap">${field(o, o.t.adm.pass, `aps|${dev}|nets|${i}|key`, { text: true })}${pick(o.t.adm.untagged, `aps|${dev}|nets|${i}|vlan`, vlans(o), n.vlan)}</div></div>`).join('')],
    services: (o, dev) => [o.t.adm.services, '<ul class="fw">' + o.w.hosts[dev].services.map((s, i) => line(`${o.t.adm.service[s.id]}, ${o.t.adm.port} ${s.port}`, s.on ? o.t.adm.runs : o.t.adm.stopped, s.on, button(s.on ? o.t.adm.stop : o.t.adm.start, `data-toggle="hosts|${dev}|services|${i}|on" aria-label="${s.on ? o.t.adm.stop : o.t.adm.start}: ${o.t.adm.service[s.id]}"`))).join('') + '</ul>'],
    cert: (o, dev) => { const old = o.w.hosts[dev].cert === 'old'; return [o.t.adm.cert, `<div class="line"><p class="note ${old ? 'bad' : 'ok'}">${old ? o.t.adm.certBad : o.t.adm.certOk}</p>${old ? button(o.t.adm.renew, `data-renew="${dev}"`, true) : ''}</div>`]; },
    shop(o) {
      const A = o.t.adm, w = o.w, l = o.level, money = n => n.toLocaleString(document.documentElement.lang === 'de' ? 'de-DE' : 'en-GB'), sum = l.SHOP.reduce((s, [k, p]) => s + p * w.order[k], 0), done = !!w.have.sw;
      return [A.shop, `<p class="dim">${A.shopSub(l.count || 53, money(l.BUDGET))}</p><ul class="shop">` + l.SHOP.map(([k, p]) => `<li><span><b>${A.item[k][0]}</b><small>${A.item[k][1]}</small></span><em>${money(p)} ${A.each}</em><span class="btns">${button('−', `data-buy="${k}|-1" class="sq" aria-label="${A.item[k][0]}: ${A.less}" ${done || !w.order[k] ? 'disabled' : ''}`)}<output>${w.order[k]}</output>${button('+', `data-buy="${k}|1" class="sq" aria-label="${A.item[k][0]}: ${A.more}" ${done || w.order[k] > 8 ? 'disabled' : ''}`)}</span></li>`).join('') +
        `</ul><div class="line"><p><b>${A.total}: <span class="${sum > l.BUDGET ? 'shut' : ''}">${money(sum)}</span></b></p>${done ? '' : button(A.order, 'data-order="1"', true)}</div><p class="note ${done ? 'ok' : 'bad'}" role="status">${done ? A.delivered : o.why ? A.why[o.why] : ''}</p>`];
    },
    patch(o) {
      const A = o.t.adm, w = o.w, l = o.level;
      if (!w.have.sw) return [A.patch, `<p>${A.first}</p>`];
      const list = [['', A.none], ...l.SWITCHES.slice(0, w.have.sw).map(s => [s, o.t.dev[s]])];
      return [A.patch, `<p class="dim">${A.patchSub}</p><div class="fs">${l.BLOCKS.map(([b, , n]) => pick(`${A.group[b]} (${A.sockets(n)})`, 'patch|' + b, list, w.patch[b])).join('')}</div>` + l.SWITCHES.slice(0, w.have.sw).map(s => `<p>${A.usage(o.t.dev[s], w.used[s])}</p>`).join('') + l.BLOCKS.filter(([b]) => w.left[b]).map(([b]) => `<p class="note bad">${A.group[b]}: ${A.left(w.left[b])}</p>`).join('')];
    }
  };

  /* The front of the device with its real lamps, as a small picture: green = connected, yellow = slow. Switches show every port they have */
  const ICON = { sw: 'net', sa: 'net', sb: 'net', sc: 'net', f2: 'net', ap: 'wifi', ap1: 'wifi', srv: 'srv', shop: 'page', panel: 'list' };
  function front(o, dev) {
    const h = o.w.hosts[dev], light = p => o.light ? o.light(p) : '', ports = Object.keys(o.w.ports).filter(p => p.split('.')[0] === dev && !p.endsWith('.in')).map(p => [p, p.split('.')[1]]), many = ports.length > 12;
    const led = (x, y, state, w = 9) => `<rect class="led ${state}" x="${x - w / 2}" y="${y - 2.5}" width="${w}" height="5" rx="1"/>`, up = t => t === 'eth' ? 'LAN' : t.toUpperCase();
    const port = (x, y, state, name, k = 1) => R(x - 13 * k, y, 26 * k, 21 * k, 'frame', rim()) + P(`M${x - 10 * k} ${y + 3 * k}h${20 * k}v${10 * k}h${-4 * k}v${4 * k}h${-12 * k}v${-4 * k}h${-4 * k}z`, 'hole') + (state ? R(x - 6 * k, y + 5 * k, 12 * k, 12 * k, '#dfe8ee', rim('soft', .7)) : '') + (name === undefined ? '' : T(x, y + 33, name, '', 'middle'));
    if (dev === 'shop' || dev === 'panel') return '';
    let out, wide = 400;
    if (ICON[dev] === 'wifi') { const on = o.w.aps && o.w.aps[dev] ? light(o.w.aps[dev].port) : ''; out = S('M150 41q50 24 100 0', 'soft', 1) + P('M136 20q0 30 64 30t64 -30z', 'devside', rim()) + `<ellipse cx="200" cy="20" rx="64" ry="13" fill="var(--d-dev)" ${rim()}/><ellipse cx="200" cy="19" rx="40" ry="7.500" fill="var(--d-devtop)" ${rim('soft', .7)}/>` + led(200, 40, on, 16) + (on ? `<path class="air" d="M118 14q-14 14 0 30M104 8q-20 20 0 42M282 14q14 14 0 30M296 8q20 20 0 42"/>` : ''); }
    else if (h && !h.router) { const eth = ports[0]; out = box(8, 10, 376, 50, 'black', 7) + [0, 1, 2, 3].map(i => R(22 + i * 50, 17, 44, 36, 'blacktop', rim()) + grille(27 + i * 50, 20, 26, 28) + R(57 + i * 50, 22, 4, 26, 'soft', rim())).join('') + grille(232, 18, 60, 34) + (eth ? port(330, 20, light(eth[0]), undefined, 1.1) + led(330, 52, light(eth[0])) : '') + led(364, 24, 'on') + led(364, 36, 'on') + C(364, 48, 4, 'blacktop', rim('soft', 1)); }
    else if (many) { const usual = ports.filter(([, n]) => !/^u/.test(n)), row = n => (n - 1) % 2; out = box(8, 10, 376, 54, 'dev', 7) + led(24, 24, 'on') + grille(16, 34, 34, 24) + usual.map(([p, n]) => { const x = 70 + Math.floor((n - 1) / 2) * 21.5, y = 23 + row(+n) * 19; return port(x, y, light(p), undefined, .72) + led(x, row(+n) ? 60.5 : 19.5, light(p), 7); }).join('') + ports.filter(([, n]) => /^u/.test(n)).map(([p, n], i) => port(338 + i * 28, 29, light(p), up(n), .85) + led(338 + i * 28, 24, light(p))).join(''); }
    else {
      const wan = h && h.router, list = wan ? [['', 'WAN', Net.online(o.w, dev) ? 'on' : ''], ...ports.map(([p, n]) => [p, up(n), light(p)])] : ports.map(([p, n]) => [p, up(n), light(p)]), gap = Math.min(40, 304 / list.length), from = 374 - gap * list.length + gap / 2;
      out = box(8, 12, 376, 54, 'dev', 7) + led(24, 26, 'on') + (wan ? led(38, 26, list[0][2]) + led(52, 26, 'on') : '') + grille(18, 36, Math.max(30, from - gap / 2 - 30), 26) + list.map(([, n, s], i) => port(from + i * gap, 28, s, n) + led(from + i * gap, 22, s)).join('');
    }
    return `<svg viewBox="0 0 ${wide} 70" aria-hidden="true">${out}</svg>`;
  }

  function html(o, dev) {
    const all = Object.keys(o.level.admin);
    const { icon, win: frame } = win(), pic = front(o, dev), ic = d => ICON[d] || 'net';
    return `<div class="dev"><div class="apps devs" role="group">${all.map(d => button(icon(ic(d), 17) + o.t.dev[d], `data-dev="${d}" aria-pressed="${d === dev}"`)).join('')}</div>` + frame(ic(dev), o.t.dev[dev], `${pic && `<div class="tools"><p>${icon('lock', 14)}${o.t.adm.sub}</p></div><div class="front">${pic}</div>`}<div class="work">` +
      o.level.admin[dev].map(s => { const [title, body] = sections[s](o, dev), h = 'sec-' + ++id; return `<section class="sec s-${s}" aria-labelledby="${h}"><h3 id="${h}">${title}</h3>${body}</section>`; }).join('') + '</div>', { cls: 'full' }) + '</div>';
  }
  /* The firewall rules alone, for the login page of the router in ticket 2 */
  const rules = (o, dev) => sections.rules(o, dev)[1];

  /* Stores one field. Returns nothing, or the name of the mistake (texts: pc.err, adm.short) */
  function set(w, path, raw) {
    const keys = path.split('|'), last = keys.pop(), box = keys.reduce((x, k) => x[k], w), v = typeof raw === 'string' ? raw.trim() : raw, pool = keys[keys.length - 1] === 'pool', name = keys[keys.length - 1] === 'names';
    if (typeof v === 'boolean') { box[last] = v; return; }
    if (last === 'vlan') { box[last] = +v; return; }
    if (last === 'mode') { Object.assign(box, { mode: v, dnsMode: v }); return; }
    if (keys.includes('v6') && last === 'net') { const n = Net.six.net(v.replace(/\/64$/, '')); if (!n) return 'six'; box.net = n; return; }
    if (keys[2] === 'forwards' && last !== 'to') { if (v !== '' && !(/^\d{1,5}$/.test(v) && +v > 0 && +v < 65536)) return 'port'; box[last] = v === '' ? '' : +v; return; }
    if (last === 'mask') { if (box.ip && Net.check(box.ip, v) !== 'ok') return Net.check(box.ip, v); box.mask = v; return; }
    if (last === 'key' && path.startsWith('aps') && v.length < 8) return 'short';
    if (['key', 'pass'].includes(last) || path.startsWith('patch')) { box[last] = v; return; }
    if (v === '' && ['gw', 'dns', 'relay'].includes(last)) { box[last] = ''; return; }
    if (Net.num(v) < 0) return last === 'gw' || last === 'dns' ? last : 'ip';
    if (last === 'ip' && !name) {
      if (Net.maskOk(box.mask) && Net.check(v, box.mask) !== 'ok') return Net.check(v, box.mask);
      const p = box.pool, m = Net.num(box.mask);                                              // the DHCP range moves to the new network
      if (p && m > 0 && Net.same(p.from, box.ip, box.mask) && !Net.same(v, box.ip, box.mask)) ['from', 'to'].forEach(k => { p[k] = Net.text(((Net.num(v) & m) | (Net.num(p[k]) & ~m)) >>> 0); });
      if (p && p.gw === box.ip) p.gw = v;
    }
    box[last] = v;
    if (pool && !box.gw) delete box.gw;
  }
  /* Next state of a VLAN on a port: not carried, with a tag, without a tag. Only one network can be without a tag */
  function cell(w, key) {
    const [kind, name, v] = key.split('|'), p = w[kind][name], n = +v, tags = p.tagged || [];
    if (p.vlan === n) p.vlan = null; else if (tags.includes(n)) { p.tagged = tags.filter(x => x !== n); p.vlan = n; } else p.tagged = [...tags, n];
  }
  function sync(o, box) {
    box.querySelectorAll('[data-cfg]').forEach(e => {
      if (e.type === 'radio' || e.classList.contains('wrong')) return;
      const v = read(o.w, e.dataset.cfg);
      if (e.type === 'checkbox') e.checked = !!v; else if (e.value !== String(v === undefined || v === null ? '' : v)) e.value = v === undefined || v === null ? '' : v;
    });
    box.querySelectorAll('[data-note]').forEach(e => { const [c, t] = notes(o, e.dataset.note); e.className = 'note ' + c; e.textContent = t; });
    const pic = box.querySelector('.dev .front'), now = box.querySelector('[data-dev][aria-pressed=true]'); if (pic && now) { const fresh = front(o, now.dataset.dev); if (pic.dataset.now !== fresh) { pic.dataset.now = fresh; pic.innerHTML = fresh; } }
  }

  const add = (pages, texts) => { Object.assign(sections, pages); Object.assign(more, texts); };
  const Devices = { html, rules, set, cell, sync, read, add, parts: { esc, field, check, note, button } };
  if (node) module.exports = Devices; else root.Devices = Devices;
})(typeof globalThis !== 'undefined' ? globalThis : this);
