/* The Command Prompt of the simulated PC. run() returns the steps to print; the answers come from net.js. */
(function (root) {
  'use strict';
  const Net = typeof module !== 'undefined' && module.exports ? require('./net.js') : root.Net;

  function run(w, id, t, input) {
    const words = input.trim().split(/\s+/), cmd = (words[0] || '').toLowerCase().replace(/\.exe$/, ''), args = words.slice(1);
    const arg = args.filter(a => !/^[-/]/.test(a))[0], flag = (args.find(a => /^[-/]/.test(a)) || '').slice(1).toLowerCase();
    const say = (text, more) => ({ text, ...more }), f = w.hosts[id].ifs[0];
    const learn = r => { if (r.ok && r.nextMac) { w.arp = w.arp || {}; (w.arp[id] = w.arp[id] || {})[r.hops[0]] = r.nextMac; }; return r; };
    if (!cmd) return [];
    if (cmd === 'help' || cmd === '?') return [say(t.help)];
    if (cmd === 'cls' || cmd === 'clear') return [{ clear: true }];

    if (cmd === 'ipconfig') {
      const show = all => {
        const c = Net.conf(w, id), F = t.f, out = [t.ipTitle, '', w.ports[f.port].kind === 'radio' ? t.wifi : t.adapter, ''], row = (label, v) => out.push('   ' + label + (v ? ' ' + v : ''));
        if (c.src === 'down') row(...F.media);
        if (all) { row(F.mac, c.mac); row(F.dhcp, f.mode === 'dhcp' ? t.yes : t.no); }
        if (c.src !== 'down') {
          const s = w.six ? Net.conf6(w, id) : {}; if (s.ip) row(F.six, s.ip); if (s.local) row(F.local, s.local + '%12');
          if (c.ip) { row(c.src === 'auto' || c.src === 'dup' ? F.auto : F.ip, c.ip); row(F.mask, c.mask); }
          if (s.gw) { row(F.gw, s.gw + '%12'); if (c.gw) out.push(' '.repeat(F.gw.length + 4) + c.gw); } else row(F.gw, c.gw);
          if (all && c.server) row(F.server, c.server);
          if (all) row(F.dns, c.dns);
        }
        return out.join('\n');
      };
      if (flag === 'flushdns') return [say(t.flushed)];
      if (flag === 'renew' || flag === 'release') {
        if (!Net.link(w, f.port).up) return [say(t.noMedia, { trail: [id], ok: false })];
        if (f.mode !== 'dhcp') return [say(t.noRenew)];
        f.released = flag === 'release'; delete f.lease;
        const c = Net.conf(w, id), way = Net.trail(w, f.port), from = c.server && Net.segment(w, f.port).nics.map(k => Net.iface(w, k)).find(x => x.ip === c.server);
        if (from && from.pool.quick) f.lease = { ip: c.ip, mask: c.mask, gw: c.gw, dns: from.ip, server: c.server };   // a wrong DHCP server: the PC keeps this address, even when that server is gone
        if (c.src === 'auto') return [say(t.noServer, { trail: way, ok: false })];
        return [say(show(false), flag === 'renew' ? { trail: way, ok: true } : {})];
      }
      return [say(show(flag === 'all'))];
    }

    if (cmd === 'arp') {
      const near = Net.segment(w, f.port).nics, list = Object.entries((w.arp || {})[id] || {}).filter(([, m]) => near.some(p => p !== f.port && Net.iface(w, p).mac === m));
      return [say(list.length ? t.arpHead(Net.conf(w, id).ip) + '\n' + list.map(([ip, m]) => '  ' + ip.padEnd(22) + m.toLowerCase().padEnd(22) + t.dynamic).join('\n') : t.arpNone)];
    }

    if (cmd === 'ping' || cmd === 'tracert' || cmd === 'nslookup') {
      if (!arg) return [say(t.usage(cmd))];
      const d = Net.resolve(w, id, arg);
      if (cmd === 'nslookup') {
        if (Net.num(arg) >= 0 || d.typed) return [say(t.nx(arg))];
        if (d.code === 'nodns' || d.code === 'down') return [say(t.nsNone, { trail: [id], ok: false })];
        const head = `${t.server}:  UnKnown\n${t.addr}:  ${d.server}\n\n`;
        if (d.code === 'dnsdown') return [say(head + t.nsTimeout, { trail: d.trail, ok: false })];
        return [say(head + (d.ok ? `${t.nonAuth}\n${t.name}:     ${arg}\n${t.addr}:  ${d.ip}` : t.nx(arg)), { trail: d.trail, ok: true })];
      }
      if (!d.ok) return [say(cmd === 'ping' ? t.noHost(arg) : t.traceNo(arg), { trail: d.trail, ok: d.code === 'nxdomain' })];
      /* Windows only asks for an IPv6 address if the PC has a full one itself */
      if (d.six && (flag === '4' || (!d.typed && Net.conf6(w, id).src !== 'auto')) || (!d.six && flag === '6')) return [say(cmd === 'ping' ? t.noHost(arg) : t.traceNo(arg), { trail: d.trail || [id], ok: true })];
      const r = d.six ? Net.send6(w, id, d.ip) : learn(Net.send(w, id, d.ip)), label = d.typed || d.ip === arg ? arg : `${arg} [${d.ip}]`, dead = ['down', 'noip', 'noroute', 'off6', 'only6'].includes(r.code);
      if (cmd === 'ping') {
        const line = r.ok ? d.six ? t.reply6(d.ip, r.ms) : t.reply(d.ip, r.ms, r.ttl) : dead ? t.general : r.code === 'arp' ? d.six ? t.unreachable6 : t.unreachable(r.from) : t.timeout;
        // Windows counts "Destination host unreachable" as received, because this PC answers itself
        return [say(t.ping(label)), ...[1, 2, 3, 4].map(() => say(line, { trail: r.trail, ok: r.ok })), say('\n' + t.stats(d.ip, r.ok || (r.code === 'arp' && !d.six) ? 4 : 0))];
      }
      const hop = (n, ms, ip) => String(n).padStart(3) + `    ${ms}    ${ms}    ${ms}  ${ip}`, lost = n => String(n).padStart(3) + '     *        *        *     ' + t.timeout;
      const out = [say(t.trace(label) + '\n')];
      if (dead) return [...out, say(t.traceFail, { trail: r.trail, ok: false })];
      if (r.code === 'arp') return [...out, say('  1  ' + (d.six ? t.unreachable6 : t.traceBad(r.from)), { trail: r.trail, ok: false }), say('\n' + t.traceEnd)];
      if (r.ok) return [...out, ...r.hops.map((ip, i) => say(hop(i + 1, i ? (r.ms ? '14 ms' : '<1 ms') : '<1 ms', ip), i ? {} : { trail: r.trail, ok: true })), say('\n' + t.traceEnd)];
      const gw = d.six ? Net.six.net(r.from) + '1' : Net.conf(w, id).gw, first = r.code !== 'storm' && !!gw && (d.six ? Net.send6 : Net.send)(w, id, gw).ok;
      return [...out, ...[1, 2, 3, 4].map(n => say(n === 1 && first ? hop(1, '<1 ms', gw) : lost(n), n === 1 ? { trail: r.trail, ok: false } : {})), say('\n' + t.traceStop)];
    }
    return [say(t.unknown(words[0]))];
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = run; else root.runCommand = run;
})(typeof globalThis !== 'undefined' ? globalThis : this);
