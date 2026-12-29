/* The command line of a managed switch, as Cisco IOS has it. Words may be shortened as long as only one fits, ? shows what can follow.
   The settings live in world.ios[switch]; sync() turns them into the VLANs of the ports, with which net.js works.
   A port in access mode belongs to one network. A port in trunk mode carries the networks of its list, and only those that the switch knows. */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, Net = node ? require('./net.js') : root.Net;
  const NAMES = { office: 'Office', cams: 'Cameras', guest: 'Visitors', phones: 'Phones', servers: 'Servers', payroll: 'Payroll' }, UP = 9, POE = 4;
  const no = p => p === 'up' ? UP : +p, key = n => +n === UP ? 'up' : String(n), short = p => 'Gi0/' + no(p), long = p => 'GigabitEthernet0/' + no(p), sorted = l => [...new Set(l)].sort((a, b) => a - b);
  const portsOf = (w, dev) => Object.keys(w.ports).filter(p => w.ports[p].dev === dev && w.ports[p].kind === 'switch').map(p => p.split('.')[1]).sort((a, b) => no(a) - no(b));

  /* ===== The settings ===== */
  /* A switch that has worked with buttons so far gets its settings as commands. desc = names of the ports */
  function adopt(w, dev, name, desc) {
    const vlans = { 1: 'default' }, ports = {}; w.vlans.forEach(([v, z]) => { vlans[v] = NAMES[z] || z; });
    for (const p of portsOf(w, dev)) { const x = w.ports[dev + '.' + p], tags = x.tagged || [], trunk = p === 'up' || !!tags.length; ports[p] = { mode: trunk ? 'trunk' : 'access', access: trunk ? 1 : x.vlan || 1, native: trunk ? x.vlan || 1 : 1, allowed: trunk ? sorted([x.vlan, ...tags].filter(Boolean)) : null, desc: (desc || {})[p] || '' }; }
    (w.ios = w.ios || {})[dev] = { name, vlans, ports, vty: ['ssh'], saved: '' }; sync(w); keep(w, dev); return w;
  }
  function sync(w) {
    for (const dev in w.ios) {
      const c = w.ios[dev], known = v => c.vlans[v] !== undefined;
      for (const p in c.ports) {
        const x = c.ports[p], port = w.ports[dev + '.' + p], pass = v => known(v) && (!x.allowed || x.allowed.includes(v)); if (!port) continue;
        if (x.mode === 'trunk') Object.assign(port, { vlan: pass(x.native) ? x.native : null, tagged: Object.keys(c.vlans).map(Number).filter(v => v !== x.native && pass(v)) }); else Object.assign(port, { vlan: known(x.access) ? x.access : null, tagged: [] });
      }
    }
    return w;
  }
  const ranges = list => { const out = []; for (const v of sorted(list)) { const r = out[out.length - 1]; if (r && v === r[1] + 1) r[1] = v; else out.push([v, v]); } return out.map(([a, b]) => a === b ? a : a + (b === a + 1 ? ',' : '-') + b).join(','); };
  function portText(w, dev, p) {
    const x = w.ios[dev].ports[p], port = w.ports[dev + '.' + p], out = ['interface ' + long(p)];
    if (x.desc) out.push(' description ' + x.desc); if (x.access !== 1) out.push(' switchport access vlan ' + x.access); if (x.native !== 1) out.push(' switchport trunk native vlan ' + x.native); if (x.allowed) out.push(' switchport trunk allowed vlan ' + (ranges(x.allowed) || 'none'));
    out.push(' switchport mode ' + x.mode); if (port.off && !port.err) out.push(' shutdown'); if (port.poe === false && no(p) <= POE) out.push(' power inline never'); return out;
  }
  function config(w, dev) {
    const c = w.ios[dev], out = ['hostname ' + c.name, '!']; for (const v in c.vlans) if (+v !== 1) out.push('vlan ' + v, ' name ' + c.vlans[v], '!');
    for (const p in c.ports) out.push(...portText(w, dev, p), '!'); return [...out, 'line vty 0 15', ' transport input ' + c.vty.join(' '), '!', 'end'].join('\n');
  }
  const keep = (w, dev) => { w.ios[dev].saved = config(w, dev); }, saved = (w, dev) => w.ios[dev].saved === config(w, dev);

  /* ===== The grammar. Words in capitals stand for a value ===== */
  const SHOW = ['show vlan brief', 'show interfaces status', 'show interfaces trunk', 'show mac address-table', 'show power inline'], CONFIG = ['interface gigabitEthernet PORT', 'interface range gigabitEthernet PORTS', 'vlan VLAN', 'no vlan VLAN', 'hostname NAME', 'line vty NUMBER NUMBER', 'exit', 'end'];
  const EXEC = ['show running-config', 'show running-config interface gigabitEthernet PORT', 'show startup-config'], GRAMMAR = {
    user: ['enable', ...SHOW, 'exit'], exec: ['configure terminal', 'copy running-config startup-config', 'write memory', 'write', ...SHOW, ...EXEC, 'disable', 'exit'], config: CONFIG,
    if: ['switchport mode access', 'switchport mode trunk', 'switchport access vlan VLAN', 'switchport trunk native vlan VLAN', 'switchport trunk allowed vlan LIST', 'switchport trunk allowed vlan add LIST', 'switchport trunk allowed vlan remove LIST', 'switchport trunk allowed vlan all', 'shutdown', 'no shutdown', 'power inline auto', 'power inline never', 'description TEXT', 'no description', ...CONFIG],
    vlan: ['name NAME', ...CONFIG], line: ['transport input ssh', 'transport input telnet', 'transport input telnet ssh', 'transport input all', ...CONFIG]
  };
  for (const m of ['config', 'if', 'vlan', 'line']) GRAMMAR[m] = [...GRAMMAR[m], ...SHOW.map(c => 'do ' + c), ...EXEC.map(c => 'do ' + c), 'do copy running-config startup-config', 'do write memory', 'do write'];
  const LIST = /^\d+(-\d+)?(,\d+(-\d+)?)*$/, VALUE = {
    PORT: (s, o) => /^0\/\d+$/.test(s) && o.w.ports[o.dev + '.' + key(s.slice(2))] !== undefined, VLAN: s => /^\d+$/.test(s) && +s >= 1 && +s <= 4094, NUMBER: s => /^\d+$/.test(s) && +s <= 15, NAME: s => s.length <= 32, LIST: s => LIST.test(s) && s.split(/[,-]/).every(n => +n >= 1 && +n <= 4094)
  }, REST = ['TEXT', 'PORTS'], isValue = t => /^[A-Z]+$/.test(t);
  const spread = s => s.split(',').flatMap(r => { const [a, b] = r.split('-').map(Number); return b ? Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i) : [a]; });
  /* 0/3 - 6 or 0/3,0/5. Returns the ports, or nothing if one of them doesn't exist */
  function portList(text, o) {
    const out = []; for (const part of text.replace(/\s+/g, '').split(',')) { const m = /^(?:[a-z]+)?0\/(\d+)(?:-(\d+))?$/i.exec(part); if (!m) return null; for (let n = +m[1]; n <= +(m[2] || m[1]); n++) out.push(key(n)); }
    return out.length && out.every(p => o.w.ports[o.dev + '.' + p]) ? out : null;
  }
  /* The words with their places. gi0/7 is written without a space, but it is a word and a number */
  const split = line => [...line.matchAll(/\S+/g)].flatMap(m => { const x = /^([a-z]+)(0\/\S*)$/i.exec(m[0]); return x ? [{ s: x[1], at: m.index }, { s: x[2], at: m.index + x[1].length }] : [{ s: m[0], at: m.index }]; });
  /* Returns { rule, args } or { bad: invalid | ambiguous | incomplete, at }. next = what could follow, for ? */
  function parse(line, mode, o) {
    const words = split(line); let left = GRAMMAR[mode].map(r => r.split(' ')); const args = [];
    for (let i = 0; i < words.length; i++) {
      const s = words[i].s, l = s.toLowerCase(), hit = [...new Set(left.map(r => r[i]).filter(t => t && !isValue(t) && t.toLowerCase().startsWith(l)))], same = hit.filter(t => t.toLowerCase() === l), word = same[0] || hit[0];
      if (!same.length && hit.length > 1) return { bad: 'ambiguous', at: words[i].at };
      if (word) { left = left.filter(r => r[i] === word); continue; }
      const rest = left.filter(r => REST.includes(r[i])); if (rest.length) { const text = line.slice(words[i].at).trim(); if (rest[0][i] === 'PORTS') { const p = portList(text, o); if (!p) return { bad: 'invalid', at: words[i].at }; args.push(p); } else args.push(text); return { rule: rest[0].join(' '), args }; }
      left = left.filter(r => r[i] && isValue(r[i]) && VALUE[r[i]](s, o)); if (!left.length) return { bad: 'invalid', at: words[i].at }; args.push(s);
    }
    const done = left.find(r => r.length === words.length); return done ? { rule: done.join(' '), args } : { bad: 'incomplete', next: left.map(r => r[words.length]) };
  }

  /* ===== What the switch shows ===== */
  const pad = (s, n) => String(s).padEnd(n), cut = (s, n) => String(s).slice(0, n - 1).padEnd(n), wrap = (list, n) => { const out = []; for (let i = 0; i < list.length; i += n) out.push(list.slice(i, i + n).join(', ')); return out.length ? out : ['']; };
  const LOOK = {
    'show vlan brief'({ w, dev, narrow }) {
      const c = w.ios[dev], line = (a, b, s, p) => (pad(a, 5) + cut(b, 12) + pad(s, 10) + p).trimEnd(), out = [line('VLAN', 'Name', 'Status', 'Ports'), line('----', '-----------', '---------', narrow ? '------------' : '--------------------------')];
      for (const v in c.vlans) { const mine = Object.keys(c.ports).filter(p => c.ports[p].mode === 'access' && c.ports[p].access === +v).map(short); wrap(mine, narrow ? 2 : 4).forEach((p, i) => out.push(line(i ? '' : v, i ? '' : c.vlans[v], i ? '' : 'active', p))); } return out;
    },
    'show interfaces status'({ w, dev, narrow }) {
      const c = w.ios[dev], line = (...a) => (pad(a[0], narrow ? 6 : 7) + cut(a[1], narrow ? 10 : 13) + pad(a[2], 13) + pad(a[3], 6) + a[4]).trimEnd(), out = [line('Port', 'Name', 'Status', 'Vlan', 'Speed')];
      for (const p in c.ports) { const x = c.ports[p], port = w.ports[dev + '.' + p], l = Net.link(w, dev + '.' + p); out.push(line(short(p), x.desc, port.err ? 'err-disabled' : port.off ? 'disabled' : l.up ? 'connected' : 'notconnect', x.mode === 'trunk' ? 'trunk' : x.access, l.up ? 'a-' + l.speed : 'auto')); } return out;
    },
    'show interfaces trunk'({ w, dev }) {
      const c = w.ios[dev], on = Object.keys(c.ports).filter(p => c.ports[p].mode === 'trunk' && Net.link(w, dev + '.' + p).up), row = (a, b) => pad(a, 10) + b, all = p => c.ports[p].allowed ? ranges(c.ports[p].allowed) || 'none' : '1-4094'; if (!on.length) return [];
      return ['Port      Mode   Status     Native vlan', ...on.map(p => row(short(p), 'on     trunking   ' + c.ports[p].native)), '', row('Port', 'Vlans allowed on trunk'), ...on.map(p => row(short(p), all(p))), '', row('Port', 'Vlans allowed and active'), ...on.map(p => { const x = w.ports[dev + '.' + p]; return row(short(p), ranges([x.vlan, ...x.tagged].filter(Boolean)) || 'none'); })];
    },
    'show mac address-table': ({ w, dev }) => ['Vlan  Mac Address       Type      Ports', '----  --------------    -------   -----', ...Net.macTable(w, dev).sort((a, b) => a.vlan - b.vlan || (a.mac < b.mac ? -1 : 1)).map(m => String(m.vlan).padStart(4) + '  ' + pad(m.mac.toLowerCase().replace(/-/g, '').replace(/(.{4})(.{4})(.{4})/, '$1.$2.$3'), 18) + pad('DYNAMIC', 10) + short(m.port.split('.')[1]))],
    'show power inline'({ w, dev }) {
      const line = (...a) => (pad(a[0], 11) + pad(a[1], 8) + pad(a[2], 7) + a[3]).trimEnd(), own = Object.keys(w.ios[dev].ports).filter(p => no(p) <= POE && w.ports[dev + '.' + p].poe !== undefined);
      return [line('Interface', 'Admin', 'Oper', 'Device'), line('---------', '------', '-----', '------'), ...own.map(p => { const id = dev + '.' + p, l = Net.link(w, id), far = l.up && w.ports[l.far], on = !!far && far.needs === 'poe'; return line(short(p), w.ports[id].poe ? 'auto' : 'never', on ? 'on' : 'off', on ? 'AP' : 'n/a'); })];
    },
    'show running-config': ({ w, dev }) => ['Building configuration...', '', ...config(w, dev).split('\n')], 'show running-config interface gigabitEthernet PORT': ({ w, dev }, p) => ['Building configuration...', '', ...portText(w, dev, key(p.slice(2))), 'end'],
    'show startup-config': ({ w, dev }) => w.ios[dev].saved ? w.ios[dev].saved.split('\n') : ['startup-config is not present']
  };
  /* ===== What the commands change. s = the session: mode, chosen ports, chosen VLAN ===== */
  const each = (o, fn) => o.s.ifs.forEach(p => fn(o.w.ios[o.dev].ports[p], o.w.ports[o.dev + '.' + p], p));
  const newVlan = (o, v) => { const c = o.w.ios[o.dev]; if (c.vlans[v] === undefined) { c.vlans[v] = 'VLAN' + String(v).padStart(4, '0'); return true; } return false; }, list = (x, all) => x.allowed || all, EVERY = Array.from({ length: 4094 }, (_, i) => i + 1);
  const copy = o => { keep(o.w, o.dev); return ['Building configuration...', '[OK]']; }, input = (...l) => o => { o.w.ios[o.dev].vty = l; };
  const DO = {
    enable: o => { o.s.mode = 'exec'; }, disable: o => { o.s.mode = 'user'; }, 'configure terminal': o => { o.s.mode = 'config'; return ['Enter configuration commands, one per line.  End with CNTL/Z.']; },
    exit: o => { o.s.mode = { config: 'exec', if: 'config', vlan: 'config', line: 'config' }[o.s.mode] || 'user'; }, end: o => { o.s.mode = 'exec'; }, 'copy running-config startup-config': o => ['Destination filename [startup-config]?', ...copy(o)], 'write memory': copy, write: copy,
    'interface gigabitEthernet PORT': (o, p) => Object.assign(o.s, { mode: 'if', ifs: [key(p.slice(2))], many: false }) && [], 'interface range gigabitEthernet PORTS': (o, p) => Object.assign(o.s, { mode: 'if', ifs: p, many: true }) && [],
    'vlan VLAN': (o, v) => { newVlan(o, +v); Object.assign(o.s, { mode: 'vlan', vlan: +v }); }, 'no vlan VLAN': (o, v) => { if (+v === 1) return ['%Default VLAN 1 may not be deleted.']; delete o.w.ios[o.dev].vlans[+v]; if (['vlan'].includes(o.s.mode)) o.s.mode = 'config'; },
    'hostname NAME': (o, n) => { o.w.ios[o.dev].name = n; }, 'line vty NUMBER NUMBER': o => { o.s.mode = 'line'; }, 'name NAME': (o, n) => { o.w.ios[o.dev].vlans[o.s.vlan] = n; }, 'transport input ssh': input('ssh'), 'transport input telnet': input('telnet'), 'transport input telnet ssh': input('telnet', 'ssh'), 'transport input all': input('telnet', 'ssh'),
    'switchport mode access': o => each(o, x => { x.mode = 'access'; }), 'switchport mode trunk': o => each(o, x => { x.mode = 'trunk'; }), 'switchport access vlan VLAN': (o, v) => { const made = newVlan(o, +v); each(o, x => { x.access = +v; }); return made ? ['% Access VLAN does not exist. Creating vlan ' + v] : []; },
    'switchport trunk native vlan VLAN': (o, v) => each(o, x => { x.native = +v; }), 'switchport trunk allowed vlan LIST': (o, l) => each(o, x => { x.allowed = sorted(spread(l)); }), 'switchport trunk allowed vlan add LIST': (o, l) => each(o, x => { if (x.allowed) x.allowed = sorted([...x.allowed, ...spread(l)]); }),
    'switchport trunk allowed vlan remove LIST': (o, l) => { const out = spread(l); each(o, x => { x.allowed = list(x, EVERY).filter(v => !out.includes(v)); }); }, 'switchport trunk allowed vlan all': o => each(o, x => { x.allowed = null; }),
    /* a port that the switch itself has blocked must first be switched off, then on again */ shutdown: o => each(o, (x, p) => { p.off = true; delete p.err; }), 'no shutdown': o => each(o, (x, p) => { if (!p.err) p.off = false; }),
    'power inline auto': (o, v) => power(o, true), 'power inline never': o => power(o, false), 'description TEXT': (o, t) => each(o, x => { x.desc = t.slice(0, 40); }), 'no description': o => each(o, x => { x.desc = ''; })
  };
  function power(o, on) { let bad = false; each(o, (x, p, n) => { if (no(n) <= POE && p.poe !== undefined) p.poe = on; else bad = true; }); return bad ? [o.t.nopoe] : []; }

  const start = () => ({ mode: 'user', ifs: [], vlan: 0, many: false }), SIGN = { user: '>', exec: '#', config: '(config)#', if: '(config-if)#', vlan: '(config-vlan)#', line: '(config-line)#' };
  const prompt = (w, dev, s) => w.ios[dev].name + (s.mode === 'if' && s.many ? '(config-if-range)#' : SIGN[s.mode]);
  /* Why a command isn't known here: it belongs to another mode */
  function tip(line, o) {
    const fits = m => { const r = parse(line, m, o); return !r.bad || r.bad === 'incomplete'; }, inside = ['config', 'if', 'vlan', 'line'].includes(o.s.mode);
    if (inside && fits('exec')) return o.t.tip.do; if (inside && o.s.mode !== 'if' && fits('if')) return o.t.tip.if; if (inside) return ''; if (o.s.mode === 'user' && fits('exec')) return o.t.tip.enable; return ['if', 'config', 'vlan', 'line'].some(fits) ? o.s.mode === 'user' ? o.t.tip.both : o.t.tip.config : '';
  }
  /* What can follow: every word once, with an explanation */
  function question(line, o) {
    const text = line.slice(0, line.lastIndexOf('?')), open = text && !/\s$/.test(text), words = split(text), part = open ? words.pop().s.toLowerCase() : '', before = words.map(x => x.s).join(' ');
    let left = GRAMMAR[o.s.mode].map(r => r.split(' ')); if (before) { const r = parse(before, o.s.mode, o); if (r.bad && r.bad !== 'incomplete') return null; left = left.filter(g => { const p = parse(before, o.s.mode, o), n = words.length; return g.length >= n && words.every((x, i) => isValue(g[i]) ? !REST.includes(g[i]) && VALUE[g[i]](x.s, o) : g[i].toLowerCase().startsWith(x.s.toLowerCase())) && (!!p); }); }
    const n = words.length, room = o.narrow ? 11 : 20, next = [...new Set(left.map(g => g[n] || '<cr>'))].filter(x => !part || x.toLowerCase().startsWith(part)), H = o.t.help; if (!next.length) return null;
    return next.sort((a, b) => (a === '<cr>') - (b === '<cr>') || (a < b ? -1 : 1)).map(x => '  ' + pad(isValue(x) ? H.value[x][0] : x, room - 1) + ' ' + (isValue(x) ? H.value[x][1] : H.word[x] || '')).map(s => s.trimEnd());
  }
  /* One line that was typed. Returns { out: lines, changed, clear }. t = texts (T.nw.ios), narrow = little room */
  function run(w, dev, s, line, t, narrow) {
    const o = { w, dev, s, t, narrow }, text = line.replace(/\s+$/, ''), at = prompt(w, dev, s).length; if (!text.trim()) return { out: [] };
    const invalid = n => { const more = tip(text, o); return { bad: true, out: [' '.repeat(at + 1 + n) + '^', "% Invalid input detected at '^' marker.", ...(more ? [more] : [])] }; };
    if (/\?$/.test(text)) { const list = question(line.replace(/\s+$/, ''), o); return list ? { out: list } : { bad: true, out: [t.nohelp] }; }
    const r = parse(text, s.mode, o); if (r.bad === 'ambiguous') return { bad: true, out: [`% Ambiguous command:  "${text.trim()}"`] }; if (r.bad === 'incomplete') return { bad: true, out: ['% Incomplete command.'] }; if (r.bad) return invalid(r.at);
    const rule = r.rule.replace(/^do /, ''), look = LOOK[rule]; if (look) return { out: look(o, ...r.args) };
    const was = JSON.stringify([w.ios[dev], portsOf(w, dev).map(p => w.ports[dev + '.' + p])]), out = DO[rule](o, ...r.args) || []; sync(w);
    return { out, changed: was !== JSON.stringify([w.ios[dev], portsOf(w, dev).map(p => w.ports[dev + '.' + p])]) };
  }
  /* The Tab key: the rest of the last word, if only one fits */
  function complete(w, dev, s, line, t) {
    const words = split(line), part = words.length && !/\s$/.test(line) ? words[words.length - 1] : null; if (!part) return ''; const o = { w, dev, s, t }, list = question(line + '?', o) || [], hits = list.map(x => x.trim().split(' ')[0]).filter(x => x.toLowerCase().startsWith(part.s.toLowerCase()));
    return hits.length === 1 ? line.slice(0, part.at) + hits[0] + ' ' : '';
  }
  /* The commands of a solution, typed one after the other */
  function type(w, dev, lines, t) { const s = { ...start(), mode: 'exec' }; return lines.map(l => run(w, dev, s, l, t || { tip: {}, help: { word: {}, value: {} } })); }

  const Ios = { adopt, sync, config, keep, saved, parse, run, complete, start, prompt, type, short, long, ranges, GRAMMAR, isValue, UP };
  if (node) module.exports = Ios; else root.Ios = Ios;
})(typeof globalThis !== 'undefined' ? globalThis : this);
