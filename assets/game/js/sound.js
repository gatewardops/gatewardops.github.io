/* Short quiet sounds, made by the browser itself. No sound files. Starts with the first click, because browsers don't allow it earlier */
(function (root) {
  'use strict';
  let ctx = null;
  const Sound = { on: true, play(name) { if (!Sound.on || !kinds[name]) return; try { ctx = ctx || new AudioContext(); if (ctx.state !== 'running') Promise.resolve(ctx.resume()).catch(() => {}); /* an iPhone also says "interrupted", for example after a call. Firefox reports an error if the page is left meanwhile */ kinds[name](ctx.currentTime + .01); Sound.last = name; } catch (e) { /* no sound card */ } } };

  function tone(at, from, to, length, volume, type) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + length);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(volume, at + .006); g.gain.exponentialRampToValueAtTime(0.0001, at + length);
    o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + length + .02);
  }
  function click(at, pitch, length, volume) {
    const n = Math.ceil(ctx.sampleRate * length), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 4;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = b; f.type = 'bandpass'; f.frequency.value = pitch; f.Q.value = 1.2; g.gain.value = volume;
    s.connect(f).connect(g).connect(ctx.destination); s.start(at);
  }
  const beeps = (t, short) => { tone(t + .2, 1000, 1000, .7, .06, 'square'); for (let i = 0; i < short; i++) tone(t + 1.05 + i * .3, 1000, 1000, .16, .06, 'square'); };
  const kinds = {
    plug(t) { click(t, 2600, .03, .5); click(t + .045, 1500, .045, .6); },
    unplug(t) { click(t, 1300, .04, .45); },
    link(t) { tone(t + .14, 880, 880, .09, .07); tone(t + .24, 1318, 1318, .16, .07); },
    lost(t) { tone(t, 220, 120, .16, .09, 'triangle'); },
    storm(t) { for (let i = 0; i < 6; i++) tone(t + i * .07, 520, 480, .05, .05, 'square'); },
    ring(t) { for (let i = 0; i < 8; i++) tone(t + .15 + i * .05 + (i > 3 ? .12 : 0), i % 2 ? 1175 : 988, i % 2 ? 1175 : 988, .05, .05); },
    /* the beep codes of the board in hw.js: one long, then two or three short ones */
    beepmem(t) { beeps(t, 2); },
    beepvga(t) { beeps(t, 3); },
    crimp(t) { click(t, 900, .07, .7); click(t + .11, 2200, .03, .5); },
    win(t) { [523, 659, 784, 1047].forEach((f, i) => tone(t + i * .11, f, f, .24, .07)); }
  };
  root.Sound = Sound;
})(globalThis);
