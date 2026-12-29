/* The inside of a PC: power supply, plugs, memory, disks, fan, battery. Knows nothing about the screen or about texts.
   look(pc) says what happens when somebody presses the power button: the first thing that stops the start, the beeps, the lamps on the board.
   A PC only gets the part "hw" when a ticket needs it. Without it, the inside of the PC is healthy.
   Safety is a rule here, not advice: nobody can touch a part before the PC has no power, is open, and the hand has touched bare metal.
   good = what was right the last time the PC was running. A repair only counts when the PC has been switched on after it. */
(function (root) {
  'use strict';
  const SLOTS = [1, 3], WANT = 32;                                                 // two modules belong in slots 2 and 4. The rest of the company expects 32 GB
  const stick = (id, more) => ({ id, gb: 16, seat: true, ok: true, ...more });
  const standard = () => ({
    loose: false, sw: true, pulled: false, open: false, earth: false,              // power cable, switch at the back, and how far the technician is
    psu: true, p24: true, p8: true, btn: true, cpu: true, paste: true, cool: true, fan: true, dust: false,
    mem: [null, stick('A'), null, stick('B')], tray: [], gpu: null, port: 'board', ssd: { seat: true, state: 'ok' }, hdd: null,
    bat: true, time: true, saved: false, test: '', good: null
  });
  const of = pc => pc.hw || standard(), own = pc => pc.hw = pc.hw || standard();
  const total = h => h.mem.reduce((n, m) => n + (m && m.seat ? m.gb : 0), 0), built = h => h.cpu && h.cool && h.mem.some(Boolean) && !!h.ssd;

  /* Everything that can be right or wrong, one by one */
  const parts = h => ({
    power: !h.loose && h.sw, psu: h.psu, p24: h.p24, p8: h.p8, btn: h.btn, cpu: h.cpu, cool: h.cool, fan: h.fan, dust: !h.dust, port: h.port === (h.gpu ? 'card' : 'board'),
    seat: h.mem.some(Boolean) && h.mem.every(m => !m || m.seat), full: total(h) >= WANT, ram: h.mem.every(m => !m || m.ok), pair: h.mem.every((m, i) => !!m === SLOTS.includes(i)),
    gpuseat: !h.gpu || h.gpu.seat, gpupow: !h.gpu || h.gpu.power, card: !!h.gpu && h.gpu.seat && h.gpu.power, disk: !!h.ssd && h.ssd.seat, ssd: !!h.ssd && h.ssd.state === 'ok', data: !h.hdd || h.hdd.data, bat: h.bat && h.time
  });

  /* What happens after pressing the button. board = the little light on the board, which only needs power. Nothing in code = Windows starts and stays */
  const RUNS = ['hwblue', 'hwhot', 'hwslow'];                                      // Windows starts, but something is wrong
  function look(pc) {
    const h = of(pc), board = !h.pulled && !h.loose && h.sw && h.psu && h.p24, r = (code, more) => ({ code, board, fans: false, lamp: '', beep: '', ...more }), on = { fans: true };
    if (!pc.on) return r(built(h) ? 'pcoff' : 'hwparts');
    if (!board || !h.btn) return r('hwdead');
    if (!h.cpu || !h.p8) return r('hwnocpu', { ...on, lamp: 'cpu' });
    if (!parts(h).seat) return r('hwbeep', { ...on, lamp: 'dram', beep: 'mem' });
    if (h.gpu && !h.gpu.seat) return r('hwnovga', { ...on, lamp: 'vga', beep: 'vga' });
    if (!parts(h).port) return r('hwnosig', on);
    if (h.gpu && !h.gpu.power) return r('hwgpup', on);
    if (!h.fan) return r('hwfan', on);
    if (!h.time) return r('hwtime', on);
    if (!h.ssd || !h.ssd.seat || h.ssd.state === 'empty') return r('hwnodisk', { ...on, lamp: 'boot' });
    if (!parts(h).ram) return r('hwblue', on);
    if (h.dust) return r('hwhot', on);
    return r(h.ssd.state === 'worn' ? 'hwslow' : '', on);
  }
  /* A module was taken out and nothing came back: the PC runs, but with half of its memory */
  const missing = pc => !!pc.hw && total(pc.hw) < WANT;
  const running = pc => { const c = look(pc).code; return !c || RUNS.includes(c); };

  /* ===== What a technician can do. Nothing = it worked, otherwise the name of the reason ===== */
  /* Notes what is right while the PC is on, and closes the case when everything runs. With half of the memory it stays open: somebody is testing */
  const seen = pc => { const h = pc.hw; if (!pc.on) return; h.good = parts(h); if (!look(pc).code && !missing(pc)) h.open = h.earth = false; };
  /* Inside the case: first safety */
  const inside = fn => (w, u, ...more) => { const pc = w.pcs[u], h = own(pc), stop = !h.pulled ? 'hwlive' : !h.open ? 'hwclosed' : !h.earth ? 'hwstatic' : fn(h, ...more); if (stop) return stop; h.test = fn.test ? fn.test(h) : ''; };
  const outside = fn => (w, u, ...more) => { const pc = w.pcs[u], h = own(pc), stop = fn(h, pc, ...more); if (stop) return stop; seen(pc); };
  const PLUG = { p24: h => { h.p24 = true; }, p8: h => { h.p8 = true; }, btn: h => { h.btn = true; }, fan: h => { if (!h.cool) return 'hwnofan'; h.fan = true; }, gpu: h => { if (!h.gpu) return 'hwnocard'; h.gpu.power = true; }, data: h => { if (h.hdd) h.hdd.data = true; } };
  const letter = h => { const used = [...h.mem, ...h.tray].filter(Boolean).map(m => m.id); return [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].find(c => !used.includes(c)) || 'Z'; };
  const volt = () => {}; volt.test = h => h.psu ? 'psuok' : 'psubad';
  const NEW = {
    psu(h) { if (h.psu) return 'hwgood'; h.psu = h.p24 = h.p8 = true; if (h.gpu) h.gpu.power = true; }, bat(h) { if (h.bat) return 'hwgood'; h.bat = true; h.time = false; },
    ssd(h) { if (h.ssd && h.ssd.state === 'ok') return 'hwgood'; if (h.ssd && h.ssd.state === 'worn' && !h.saved) return 'hwsave'; h.ssd = { seat: true, state: 'empty' }; },
    gpu(h) { if (h.gpu) return 'hwgood'; h.gpu = { seat: true, power: false }; }
  };
  const ops = {
    hwoff: (w, u) => { const pc = w.pcs[u], h = own(pc); pc.on = false; h.pulled = true; h.loose = false; h.test = ''; if (!h.bat) h.time = false; },
    hwearth: (w, u) => { own(w.pcs[u]).earth = true; }, hwopen: (w, u) => { const h = own(w.pcs[u]); if (!h.pulled) return 'hwlive'; h.open = true; },
    /* Plugs the cable in and presses the button. As long as something is wrong, the case stays open, so that the lamps can be seen */
    hwstart: (w, u) => { const pc = w.pcs[u], h = own(pc); if (h.cpu && !h.cool) return 'hwnocool'; h.pulled = false; h.test = ''; pc.on = true; seen(pc); },
    hwpush: outside((h, pc) => { h.loose = false; pc.on = true; }), hwswitch: outside(h => { h.sw = !h.sw; }), hwport: outside((h, pc, to) => { if (to === 'card' && !h.gpu) return 'hwnocard'; h.port = to; }),
    hwplug: inside((h, what) => PLUG[what](h)), hwseat: inside((h, what, i) => { const x = what === 'mem' ? h.mem[+i] : h[what]; if (x) x.seat = true; }), hwclean: inside(h => { h.dust = false; }), hwvolt: inside(volt), hwnew: inside((h, what) => NEW[what](h)),
    hwtake: inside((h, i) => { if (!h.mem[+i]) return; h.tray.push({ ...h.mem[+i], seat: true }); h.mem[+i] = null; }),
    hwput: inside((h, i, what) => {
      if (what === 'ddr4') return 'hwnotch'; if (what === 'so') return 'hwshort'; if (h.mem[+i]) return 'hwfull'; const at = h.tray.findIndex(m => m.id === what);
      h.mem[+i] = at < 0 ? stick(letter(h)) : h.tray.splice(at, 1)[0];
    }),
    hwcpu: inside(h => { if (h.cool) return 'hwcoolon'; h.cpu = true; }), hwpaste: inside(h => { if (!h.cpu) return 'hwcpufirst'; h.paste = true; }), hwcool: inside(h => { if (!h.cpu) return 'hwcpufirst'; if (!h.paste) return 'hwnopaste'; h.cool = true; }),
    /* With a running PC */
    hwmemtest: (w, u) => { const pc = w.pcs[u]; if (!running(pc)) return 'hwnotrun'; const h = own(pc); h.test = h.mem.some(m => m && !m.ok) ? 'membad' : 'memok'; },
    hwcopy: outside((h, pc) => { if (!running(pc)) return 'hwnotrun'; h.saved = true; }), hwclock: outside((h, pc) => { if (!running(pc) && !['hwtime', 'hwnodisk'].includes(look(pc).code)) return 'hwnotrun'; h.time = true; }),
    hwimage: outside((h, pc) => { if (look(pc).code !== 'hwnodisk' || !h.ssd || !h.ssd.seat) return 'hwnotrun'; h.ssd.state = 'ok'; Object.assign(pc, { lock: null, virus: false, hog: '', bad: false, joined: true, trust: true, skew: 0 }); pc.vol.C.used = Math.min(pc.vol.C.used, 90); })
  };

  /* ===== The faults: which parts belong to them, how they break, how they are repaired. now = a new PC: every part counts at once, before the first start. alone = only this part is missing (practice): then the PC has to run at the end ===== */
  const card = h => { h.gpu = h.gpu || { seat: true, power: true }; h.port = 'card'; };
  const FAULT = {
    hwcable: [['power'], (h, p) => { if (p.v === 'switch') h.sw = false; else h.loose = true; }, h => { h.loose = false; h.sw = true; }],
    hwport: [['port'], h => { card(h); h.port = 'board'; }, h => { h.port = h.gpu ? 'card' : 'board'; }],
    hwmem: [['seat', 'full'], (h, p) => { h.mem[p.n - 1].seat = false; }, h => { h.mem.forEach(m => { if (m) m.seat = true; }); refill(h); }],
    hwram: [['ram', 'full'], (h, p) => { h.mem[p.n - 1].ok = false; }, h => { h.mem = h.mem.map(m => m && !m.ok ? null : m); refill(h); }],
    hwmore: [['full', 'pair'], h => { h.mem = [null, stick('A'), null, null]; }, h => { refill(h); }],
    hwbtn: [['btn'], h => { h.btn = false; }, h => { h.btn = true; }], hwp24: [['p24'], h => { h.p24 = false; }, h => { h.p24 = true; }], hwp8: [['p8'], h => { h.p8 = false; }, h => { h.p8 = true; }],
    hwgpu: [['gpuseat', 'gpupow'], (h, p) => { card(h); h.gpu[p.v === 'seat' ? 'seat' : 'power'] = false; }, h => { h.gpu.seat = h.gpu.power = true; }],
    hwfan: [['fan'], h => { h.fan = false; }, h => { h.fan = true; }], hwdust: [['dust'], h => { h.dust = true; }, h => { h.dust = false; }],
    hwbat: [['bat'], h => { h.bat = h.time = false; }, h => { h.bat = h.time = true; }], hwdisk: [['disk'], h => { h.ssd.seat = false; }, h => { h.ssd.seat = true; }],
    hwdata: [['data'], h => { h.hdd = { data: false }; }, h => { h.hdd.data = true; }], hwpsu: [['psu'], h => { h.psu = false; }, h => { h.psu = true; }],
    hwssd: [['ssd', 'disk'], h => { h.ssd.state = 'worn'; }, h => { h.ssd = { seat: true, state: 'ok' }; h.saved = true; }],
    hwcard: [['card', 'port'], h => { h.gpu = null; h.port = 'board'; h.box = true; }, h => { h.gpu = { seat: true, power: true }; h.port = 'card'; }],
    hbcpu: [['cpu'], h => { h.cpu = h.paste = h.cool = h.fan = false; }, h => { h.cpu = true; }],
    hbcool: [['cool', 'fan'], h => { h.paste = h.cool = h.fan = false; }, h => { if (h.cpu) h.paste = h.cool = h.fan = true; }],
    hbmem: [['seat', 'full', 'pair'], h => { h.mem = [null, null, null, null]; }, h => { refill(h); }],
    hbssd: [['disk'], h => { h.ssd = null; }, h => { h.ssd = { seat: true, state: h.ssd ? h.ssd.state : 'empty' }; }],
    hbwin: [['ssd'], h => { if (h.ssd) h.ssd.state = 'empty'; }, h => { if (h.ssd && h.ssd.seat) h.ssd.state = 'ok'; }]
  };
  /* Two healthy modules in slots 2 and 4 */
  function refill(h) { const have = [...h.mem.filter(Boolean), ...h.tray.filter(m => m.ok)]; h.tray = h.tray.filter(m => !m.ok); h.mem = [null, null, null, null]; SLOTS.forEach(i => { h.mem[i] = have.shift() || stick(letter(h)); }); }
  const start = pc => { const h = pc.hw; pc.on = true; h.pulled = h.open = h.earth = false; h.test = ''; h.good = parts(h); };
  const breaks = (w, k, p) => { const pc = w.pcs[p.u], h = own(pc); FAULT[k][1](h, p); if (p.now) { pc.on = false; h.pulled = h.open = true; } h.good = parts(h); };
  const done = (w, k, p) => { const h = of(w.pcs[p.u]), now = parts(h); return FAULT[k][0].every(x => now[x] && ((p.now && !p.alone) || !h.good || h.good[x])); };
  function repair(w, k, p) { const pc = w.pcs[p.u], h = own(pc); FAULT[k][2](h, p); if (!p.now) start(pc); else { const g = h.good = parts(h); if (built(h) && ['p24', 'p8', 'btn', 'fan', 'seat', 'disk'].every(x => g[x])) start(pc); } }

  const HW = { SLOTS, WANT, RUNS, FAULT, standard, of, parts, look, running, total, built, ops, breaks, done, repair, missing };
  if (typeof module !== 'undefined' && module.exports) module.exports = HW; else root.HW = HW;
})(typeof globalThis !== 'undefined' ? globalThis : this);
