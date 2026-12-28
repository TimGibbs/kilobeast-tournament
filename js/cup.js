// The knockout itself: the draw, the byes and every bout. No page code in here, so it can be tested in Node.
// The same creatures and seed always give the same tournament. The host's results are the official ones.
(function (root) {
'use strict';
const KB = typeof module !== 'undefined' && module.exports ? Object.assign(require('../../rules/engine.js'), require('../../rules/creature-file.js')) : root.KB;
const { rngFrom, Bout } = KB, MAX = 64;

// Places in the bracket, as entrant numbers. Empty places (null) are spread out so that no match has two of them.
function drawPlaces(n, seed) {
  const r = rngFrom(seed), order = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  let spots = [0]; while (spots.length < n) { const top = spots.length * 2 - 1; spots = spots.flatMap(s => [s, top - s]); }
  return spots.map(s => s < n ? order[s] : null);
}
// One game of a match. Sides swap from game to game, because the left side wins a dead heat.
function boutOf(beasts, m, g) {
  const seed = (m.seed + Math.imul(g + 1, 2654435761)) >>> 0, flip = (m.seed + g) % 2 === 1, [l, r] = flip ? [m.b, m.a] : [m.a, m.b];
  return { flip, left: beasts[l], right: beasts[r], bout: new Bout(beasts[l], beasts[r], { rand: rngFrom(seed) }) };
}
/* official: winners already decided, one list per match (0 for the first creature, 1 for the second). They always stand,
   and a match says so when this device scored a game differently. Matches come back in the order they are played. */
function playCup({ beasts, seed, games = 1, official }) {
  const matches = [], rounds = []; let field = drawPlaces(beasts.length, seed), round = 0; const need = Math.floor(games / 2) + 1;
  while (field.length > 1) {
    const list = [], next = [];
    for (let i = 0; i < field.length; i += 2) {
      const [a, b] = [field[i], field[i + 1]]; if (a === null || b === null) { const w = a === null ? b : a; list.push({ round, bye: true, a: w, b: null, winner: w }); next.push(w); continue; }
      const no = matches.length, m = { no, round, a, b, seed: (seed ^ Math.imul(no + 1, 1597334677)) >>> 0, games: [], score: [0, 0] }, told = official && official[no];
      while (Math.max(...m.score) < need) {
        const g = m.games.length, { flip, bout } = boutOf(beasts, m, g), end = bout.run(), mine = flip ? 1 - end.w : end.w, w = told && told[g] !== undefined ? told[g] : mine;
        m.games.push({ w, how: end.how, hp: flip ? [bout.f[1].hp, bout.f[0].hp] : [bout.f[0].hp, bout.f[1].hp], differs: w !== mine }); m.score[w]++;
      }
      m.winner = m.score[0] > m.score[1] ? a : b; matches.push(m); list.push(m); next.push(m.winner);
    }
    rounds.push(list); field = next; round++;
  }
  return { rounds, matches, champion: field[0], official: matches.map(m => m.games.map(g => g.w)) };
}
const roundName = (i, total) => ['Final', 'Semi-finals', 'Quarter-finals'][total - 1 - i] || `Round ${i + 1}`;

/* A results file: everything needed to show the bracket and replay the bouts somewhere else. */
const toRecord = t => ({ k: 1, z: KB.RULES, n: t.name, g: t.games, s: t.seed, c: t.beasts.map(b => KB.toCard(b)), r: t.official });
function fromRecord(v) {
  const bad = () => { throw Error('This file is damaged or has been edited.'); };
  if (!v || v.k !== 1 || ![1, 3, 5].includes(v.g) || !Number.isInteger(v.s) || !Array.isArray(v.c) || v.c.length < 2 || v.c.length > MAX || !Array.isArray(v.r) || v.r.length !== v.c.length - 1) bad();
  if (!v.r.every(m => Array.isArray(m) && m.length <= v.g && m.every(w => w === 0 || w === 1))) bad();
  try { return { name: String(v.n || '').slice(0, 40), games: v.g, seed: v.s >>> 0, beasts: v.c.map(KB.fromCard), official: v.r, rules: String(v.z) }; } catch { return bad(); }
}
const api = { MAX, drawPlaces, boutOf, playCup, roundName, toRecord, fromRecord };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Cup = api;
})(typeof self !== 'undefined' ? self : this);
