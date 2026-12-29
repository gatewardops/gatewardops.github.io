/* The backup file for the progress: levels, stars, times and the results of the practice, nothing else. pack() makes the file, read() checks a file, merge() keeps the better result of each level.
   A file can come from anywhere, so read() only takes known levels and plain numbers from it. */
(function (root) {
  'use strict';
  const Skill = typeof module !== 'undefined' && module.exports ? require('./skill.js') : root.Skill;
  const APP = 'it-career', V = 1, whole = (x, max) => Number.isInteger(x) && x >= 0 && x <= max;
  const better = (a, b) => [a.solutions - b.solutions, a.hints - b.hints, a.time - b.time].find(x => x) < 0;   // is a better than b?
  const clean = b => { if (!b || typeof b !== 'object' || !whole(b.time, 1e7) || !whole(b.hints, 999) || !whole(b.solutions, 999)) return null; const out = { time: b.time, hints: b.hints, solutions: b.solutions }; if (whole(b.exam, 1e7) && b.exam) out.exam = b.exam; for (const k of ['call', 'note', 'medal']) if (b[k] === 1) out[k] = 1; return out; };
  const day = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const isDay = s => { if (!/^\d{4}-\d\d-\d\d$/.test(s)) return false; const [y, m, d] = s.split('-').map(Number), x = new Date(y, m - 1, d); return x.getMonth() === m - 1 && x.getDate() === d; };
  const only = (solved, ids) => { const out = {}; for (const id of ids) { const b = solved && Object.prototype.hasOwnProperty.call(solved, id) ? clean(solved[id]) : null; if (b) out[id] = b; } return out; };
  const pack = (solved, ids, date, skill) => JSON.stringify({ app: APP, v: V, date, solved: only(solved, ids), ...(skill ? { skill: Skill.pack(skill) } : {}) }, null, 1);
  function read(text, ids) { let o = null; try { o = JSON.parse(text); } catch (e) { return null; } if (!o || o.app !== APP || o.v !== V || !o.solved || typeof o.solved !== 'object') return null; return { date: isDay(o.date) ? o.date : '', solved: only(o.solved, ids), skill: Skill.clean(o.skill) }; }   // skill is null in files from before the practice
  function merge(mine, theirs) {
    const solved = { ...mine }; let n = 0;
    for (const id in theirs) {
      const a = mine[id], b = theirs[id], win = !a || better(b, a), out = { ...(win ? b : a) }, exam = Math.min((a && a.exam) || Infinity, b.exam || Infinity);
      if (exam < Infinity) out.exam = exam; else delete out.exam; for (const k of ['call', 'note', 'medal']) if ((a && a[k]) || b[k]) out[k] = 1;
      if (JSON.stringify(clean(out)) !== JSON.stringify(a && clean(a))) n++; solved[id] = out;
    }
    return { solved, better: n };
  }
  const Keep = { pack, read, merge, better, day, isDay };
  if (typeof module !== 'undefined' && module.exports) module.exports = Keep; else root.Keep = Keep;
})(typeof globalThis !== 'undefined' ? globalThis : this);
