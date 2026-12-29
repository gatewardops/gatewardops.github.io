/* For play.py: finds out which button, field or form of the open tool leads to the end of a step. It only looks at what is drawn, just like a player.
   next(stepId) returns the next thing to do as { do, sel, value(s) }, 'done', or null if the tools offer no way. */
window.Solver = (() => {
  const box = document.createElement('div'), leaves = (v, at, out) => { if (v && typeof v === 'object') for (const k in v) leaves(v[k], at + '|' + k, out); else out.set(at, v); return out; };
  const far = (w, goal) => { const a = leaves(w, '', new Map()); let n = 0; for (const [k, v] of goal) { if (!a.has(k)) n++; else if (a.get(k) !== v) n++; a.delete(k); } return n + a.size; };
  const read = (w, p) => p.split('|').reduce((x, k) => x && x[k], w), q = s => String(s).replace(/["\\]/g, '\\$&');
  /* names a player would type: what the step is about, and whatever is new in the solved company */
  const fresh = (w, goal) => { const have = leaves(w, '', new Map()), out = []; for (const [k, v] of leaves(goal, '', new Map())) if (have.get(k) !== v) { if (typeof v === 'string' && v) out.push(v); if (!have.has(k)) out.push(...k.split('|').filter(x => x && !(x in w) && !/^\d+$/.test(x)).slice(0, 2)); } return out; };
  /* in the cloud, the help section has already opened the right page for the right person */ const near = L => L.size === 0;
  function moves(w, ui, L, s, goal) {
    const t = Texts[document.documentElement.lang], out = [], said = [...new Set([...Object.values(s.p), ...Object.values(s.f)].filter(x => typeof x === 'string' && x).flatMap(x => [x, ...x.split(' ')]).concat(fresh(w, goal)))].slice(0, 30); box.innerHTML = Console.html({ t, w, L, ui: { ...ui, msg: null } });
    const add = (go, step) => out.push({ go, step });
    box.querySelectorAll('.work button[data-op]:not(:disabled)').forEach(b => add(x => Console.run(x, b.dataset.op), { do: 'click', sel: `.work [data-op="${q(b.dataset.op)}"]`, op: b.dataset.op }));
    box.querySelectorAll('select[data-pick]').forEach(b => [...b.options].filter(o => o.value && !o.defaultSelected).forEach(o => add(x => Console.run(x, b.dataset.pick, o.value), { do: 'choose', sel: `.work [data-pick="${q(b.dataset.pick)}"]`, value: o.value, op: b.dataset.pick })));
    box.querySelectorAll('[data-cfg]').forEach(b => { const p = b.dataset.cfg, sel = `.work [data-cfg="${q(p)}"]`, set = (v, how) => add(x => Console.set(x, p, v), { do: how, sel, value: v });
      if (b.type === 'checkbox') set(!b.checked, 'tick'); else if (b.tagName === 'SELECT') [...b.options].filter(o => !o.defaultSelected).forEach(o => set(o.value, 'choose')); else { const v = p.startsWith('dns|rec|') ? goal.dns.rec[p.split('|')[2]] : read(goal, p); if (v !== undefined && String(v) !== b.value) set(String(v), 'type'); } });
    box.querySelectorAll('form[data-form=op]').forEach(f => { const fields = [...f.querySelectorAll('[name]')], lists = fields.map(e => e.tagName === 'SELECT' ? [...e.options].map(o => o.value).filter(Boolean) : said);
      const all = lists.reduce((a, l) => a.flatMap(x => l.map(y => [...x, y])), [[]]).slice(0, 900), op = f.dataset.run; for (const v of all) add(x => Console.run(x, op, ...v), { do: 'fill', sel: `.work form[data-run="${q(op)}"]`, names: fields.map(e => [e.name, e.tagName]), value: v, op }); });
    /* a person who has to work must not be switched off */ for (let i = out.length; i--;) if (/^(disable|remove)\|/.test(out[i].step.op || '') && L.pcs.includes(out[i].step.op.split('|')[1])) out.splice(i, 1);
    if (near(L)) return out;
    const nav = (list, sel, back) => add(null, { do: 'click', sel, ui: list, back });
    box.querySelectorAll('.work [data-ui]').forEach(b => { if (!b.dataset.tool && b.getAttribute('aria-pressed') !== 'true') nav(b.dataset.ui.split(';').map(x => { const i = x.indexOf('|'); return [x.slice(0, i), x.slice(i + 1)]; }), `.work [data-ui="${q(b.dataset.ui)}"]`); });
    box.querySelectorAll('select[data-go]').forEach(b => [...b.options].filter(o => !o.defaultSelected).forEach(o => add(null, { do: 'choose', sel: `.work select[data-go="${b.dataset.go}"]`, value: o.value, ui: [[b.dataset.go, o.value]] })));
    return out;
  }
  function plan(id, max = 500) {
    const S = Game.state, L = Game.level, s = L.steps.find(x => x.id === id); if (s.done(S.w)) return 'done';
    const target = Sys.clone(S.w); s.solve(target); const goal = leaves(target, '', new Map()), key = (w, ui) => JSON.stringify([w, ui]), start = { w: Sys.clone(S.w), ui: { ...S.ui, msg: null }, path: [], cost: 0 }, open = [start], seen = new Set([key(start.w, start.ui)]); start.far = far(start.w, goal); const fine = w => SysLevels.works(L, w).filter(x => x.ok).length, before = fine(S.w);
    for (let n = 0; open.length && n < max; n++) {
      open.sort((a, b) => a.far + a.cost - b.far - b.cost); const at = open.shift();
      for (const m of moves(at.w, at.ui, L, s, target)) {
        const w = Sys.clone(at.w), ui = { ...at.ui }; if (m.go) { if (m.go(w)) continue; } else for (const [k, v] of m.step.ui) ui[k] = v;
        const k = key(w, ui); if (seen.has(k)) continue; seen.add(k); const node = { w, ui, path: [...at.path, m.step], cost: at.cost + (m.go ? .5 : 1), far: far(w, goal) };
        /* nobody who could work may be worse off */ if (s.done(w) && fine(w) >= before) return node.path; open.push(node);
      }
    }
    return null;
  }
  /* In front of an open PC the way is known: safety, the part, the repair, switch on. The search above would need too long for so many steps */
  function inside(id) {
    const S = Game.state, s = Game.level.steps.find(x => x.id === id); if (s.done(S.w)) return 'done';
    const u = s.p.u, pc = S.w.pcs[u], h = HW.of(pc), k = s.k, bad = h.mem.findIndex(m => m && !m.ok), high = h.mem.findIndex(m => m && !m.seat), free = HW.SLOTS.find(i => !h.mem[i]), START = ['', 'start'], fresh = i => ['mem', 'put|' + i, true, 'new'];
    const todo = {
      hwcable: () => !h.sw ? ['power', 'switch'] : h.loose ? ['power', 'push'] : START, hwport: () => ['screen', 'port|card'], hwmem: () => high >= 0 ? ['mem', 'seat|mem|' + high, true] : START, hwmore: () => free !== undefined ? fresh(free) : START,
      hwram: () => bad >= 0 ? HW.running(pc) && !h.test ? ['mem', 'memtest'] : ['mem', 'take|' + bad, true] : free !== undefined ? fresh(free) : START, hbmem: () => free !== undefined ? fresh(free) : START,
      hwgpu: () => !h.gpu.seat ? ['gpu', 'seat|gpu', true] : !h.gpu.power ? ['gpu', 'plug|gpu', true] : START, hwdust: () => h.dust ? ['cpu', 'clean', true] : START, hwbat: () => !h.bat ? ['bat', 'new|bat', true] : h.pulled ? START : ['bat', 'clock'],
      hwdisk: () => !h.ssd.seat ? ['disk', 'seat|ssd', true] : START, hwdata: () => !h.hdd.data ? ['disk', 'plug|data', true] : START, hwpsu: () => !h.psu ? ['power', h.test === 'psubad' ? 'new|psu' : 'volt', true] : START,
      hwssd: () => h.ssd.state === 'worn' ? !h.saved ? ['disk', 'copy'] : ['disk', 'new|ssd', true] : h.pulled ? START : ['disk', 'image'], hwcard: () => !h.gpu ? ['gpu', 'new|gpu', true] : !h.gpu.power ? ['gpu', 'plug|gpu', true] : h.port !== 'card' ? ['screen', 'port|card'] : START,
      hbcpu: () => ['cpu', 'cpu', true], hbcool: () => h.fan ? START : ['cpu', h.cool ? 'plug|fan' : h.paste ? 'cool' : 'paste', true], hbssd: () => ['disk', 'new|ssd', true], hbwin: () => h.pulled ? START : ['disk', 'image']
    }[k] || (() => { const p = k.slice(2), part = p === 'fan' ? 'cpu' : 'board'; return !h[p] ? [part, 'plug|' + p, true] : START; });
    const [part, op, open, value] = todo(), click = name => { const [a, ...more] = name.split('|'), full = ['hw' + a, u, ...more].join('|'); return { do: 'click', sel: `.work [data-op="${full}"]`, op: full }; };
    if (open) for (const [ok, name] of [[h.pulled, 'off'], [h.earth, 'earth'], [h.open, 'open']]) if (!ok) return click(name);
    if (part && S.ui.part !== part) return { do: 'click', sel: `.hwr [data-ui="part|${part}"]` };
    const m = click(op); return value ? { do: 'choose', sel: `.work [data-pick="${m.op}"]`, value, op: m.op } : m;
  }
  return { plan, next: id => { if (Game.level.steps.find(x => x.id === id).tool === 'hw') return inside(id); const p = plan(id); return p && p !== 'done' ? p[0] : p; } };
})();
