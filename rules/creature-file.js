// The creature file format: a beast as a small shareable record. Needs engine.js loaded first.
(function (root) {
'use strict';
const KB = typeof module !== 'undefined' && module.exports ? require('./engine.js') : root.KB;
const { RULES, NA, CELLS, STATS, STRAINS, NATURES, FAM_KEYS, SUB_KEYS, clamp, subOf, newBeast, techCount, equip } = KB;

/* Everything a bout needs travels: type, subtype, stats, moves in use, instincts, composure and bond.
   The file it came from does not. fromCard trusts nothing: every value is checked and clamped. */
function toCard(b) {
  return { k: 1, z: RULES, n: b.name, f: b.fam, u: subOf(b), x: b.strain, s: b.seed, t: b.nature, g: b.gen, r: b.rank, a: b.age, q: STATS.map(k => b.stats[k]), m: b.techs.slice(), e: b.use || {}, c: Math.round(b.composure), b: Math.round(b.bond), i: b.w.map(v => Math.round(v * 20)), v: [b.wins, b.losses, b.cups] };
}
function fromCard(c) {
  const num = (v, a, z) => { if (typeof v !== 'number' || !isFinite(v)) throw Error('bad card'); return clamp(Math.round(v), a, z); };
  if (!c || c.k !== 1 || !FAM_KEYS.includes(c.f) || !SUB_KEYS.includes(c.u) || !STRAINS.hasOwnProperty(c.x) || !NATURES.hasOwnProperty(c.t) || ![c.q, c.m, c.i, c.v].every(Array.isArray) || c.q.length !== 6 || c.i.length !== CELLS * NA) throw Error('bad card');
  const b = newBeast({ fam: c.f, sub: c.u, strain: c.x, seed: num(c.s, 0, 4294967295), name: String(c.n).slice(0, 16) }); b.nature = c.t; b.gen = num(c.g, 1, 999); b.rank = num(c.r, 0, 5); b.age = num(c.a, 0, 400);
  STATS.forEach((k, i) => b.stats[k] = num(c.q[i], 1, 999)); b.w = c.i.map(v => num(v, -90, 90) / 20); b.composure = num(c.c, 0, 100); b.bond = num(c.b, 0, 100); [b.wins, b.losses, b.cups] = [0, 1, 2].map(i => num(c.v[i], 0, 9999));
  b.techs = [...new Set(c.m.map(i => num(i, 0, techCount(b) - 1)))].sort((x, y) => x - y); if (!b.techs.length) b.techs = [2]; b.use = {}; for (const i of Object.values(c.e || {})) if (b.techs.includes(i)) equip(b, i); b.guest = true; return b;
}

Object.assign(KB, { toCard, fromCard });
if (typeof module !== 'undefined' && module.exports) module.exports = { toCard, fromCard };
})(typeof self !== 'undefined' ? self : this);
