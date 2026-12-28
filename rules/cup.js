// The tournament itself: the draw, the formats, the tables and every bout. No page code in here, so it can be tested in Node.
// The same creatures and seed always give the same tournament. The host's results are the official ones.
import { rngFrom, Bout, DRAW, RULES } from './engine.js';
import { toCard, fromCard } from './creature-file.js';
const MAX = 64;
// Places in the bracket, as entrant numbers. Empty places (null) are spread out so that no match has two of them.
function drawPlaces(n, seed) {
    const r = rngFrom(seed), order = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
    }
    let spots = [0];
    while (spots.length < n) {
        const top = spots.length * 2 - 1;
        spots = spots.flatMap(s => [s, top - s]);
    }
    return spots.map(s => s < n ? order[s] : null);
}
// One game of a match. Sides swap from game to game, so neither creature always starts on the left.
function boutOf(beasts, m, g) {
    const seed = (m.seed + Math.imul(g + 1, 2654435761)) >>> 0, flip = (m.seed + g) % 2 === 1, [l, r] = flip ? [m.b, m.a] : [m.a, m.b];
    return { flip, left: beasts[l], right: beasts[r], bout: new Bout(beasts[l], beasts[r], { rand: rngFrom(seed) }) };
}
/* ---------- formats ----------
   Up to 16 for a round robin: 64 creatures would mean 2,016 matches. */
const FORMATS = {
    knockout: { name: 'Knockout', text: 'Lose once and you are out.', min: 2, max: 64 },
    robin: { name: 'Round robin', text: 'Everyone meets everyone once, and the table decides.', min: 3, max: 16 },
    groups: { name: 'Groups, then knockout', text: 'Small round robin groups. The top two from each go into a knockout.', min: 6, max: 64 },
    swiss: { name: 'Swiss', text: 'A few rounds with nobody knocked out. Winners meet winners, and the table decides.', min: 4, max: 64 },
};
const swissRounds = (n) => Math.ceil(Math.log2(n)), groupCount = (n) => 2 ** Math.floor(Math.log2(n / 3)), pairs = (n) => n * (n - 1) / 2;
const groupSizes = (n) => { const g = groupCount(n); return Array.from({ length: g }, (_, i) => Math.floor((n + g - 1 - i) / g)); };
// Before any play-offs.
const matchCount = (format, n) => ({ knockout: n - 1, robin: pairs(n), swiss: swissRounds(n) * Math.floor(n / 2), groups: n < 6 ? 0 : groupSizes(n).reduce((s, k) => s + pairs(k), 0) + 2 * groupCount(n) - 1 })[format];
// Everyone meets everyone once. One place stays still while the rest turn round it; with an odd number, null sits out.
function circle(ids) {
    const l = ids.length % 2 ? [...ids, null] : ids.slice(), out = [];
    for (let r = 0; r < l.length - 1; r++) {
        out.push(Array.from({ length: l.length / 2 }, (_, i) => [l[i], l[l.length - 1 - i]]));
        l.splice(1, 0, l.pop());
    }
    return out;
}
/* A league table from the matches given. A win is 1 point, a draw 0 and a loss -1. Most points first. Level creatures are
   split by their points in the matches between them (in a Swiss, by their opponents' points), then by health left over, then by a play-off. Nothing is ever
   settled by chance: creatures with no play-off between them share a place. stage is 0 for the league, then 1, 2 and so
   on for its play-offs, which have a table of their own. */
function standings(ids, all, swiss, stage = 0) {
    const matches = all.filter(m => (m.playoff || 0) === stage), later = all.filter(m => (m.playoff || 0) > stage);
    const row = Object.fromEntries(ids.map((id, i) => [id, { id, draw: i, played: 0, won: 0, drawn: 0, lost: 0, points: 0, margin: 0, met: [], got: [], split: 0 }]));
    for (const m of matches) {
        if (m.bye) {
            if (swiss && row[m.a]) {
                row[m.a].won++;
                row[m.a].points++;
                row[m.a].rested = true;
            }
            continue;
        }
        for (const [me, foe, margin] of [[m.a, m.b, m.margin], [m.b, m.a, -m.margin]]) {
            const r = row[me], p = m.winner === null ? 0 : m.winner === me ? 1 : -1;
            r.played++;
            r[['lost', 'drawn', 'won'][p + 1]]++;
            r.points += p;
            r.margin += margin;
            r.met.push(foe);
            r.got.push(p);
        }
    }
    const rows = Object.values(row);
    for (const r of rows) {
        r.split = r.met.reduce((s, id, i) => s + (swiss ? row[id].points : row[id].points === r.points ? r.got[i] : 0), 0);
    }
    const ahead = (x, y) => y.points - x.points || y.split - x.split || y.margin - x.margin;
    rows.sort((x, y) => ahead(x, y) || x.draw - y.draw);
    return levels(rows, ahead).flatMap(l => {
        const who = l.list.map(r => r.id), po = later.filter(m => who.includes(m.a) && who.includes(m.b));
        if (l.list.length < 2 || !po.length)
            return l.list.map(r => ({ ...r, place: l.at, level: l.list.length }));
        return standings(who, po, false, Math.min(...po.map(m => m.playoff))).map(p => ({ ...row[p.id], place: l.at + p.place, level: p.level }));
    });
}
// Splits a sorted table into sets of level creatures, with the place each set starts at.
function levels(rows, ahead) { const out = []; rows.forEach((r, i) => { if (i && !ahead(rows[i - 1], r))
    out[out.length - 1].list.push(r);
else
    out.push({ at: i, list: [r] }); }); return out; }
// Pairs a Swiss round from the top of the table down, without repeating a match unless there is no other way.
function swissPairs(order, met) {
    let tries = 0;
    const go = (l, strict) => {
        if (!l.length)
            return [];
        const [a, ...rest] = l;
        for (const b of rest) {
            if (strict && (++tries > 20000 || met[a].includes(b)))
                continue;
            const more = go(rest.filter(x => x !== b), strict);
            if (more)
                return [[a, b], ...more];
        }
        return null;
    };
    return go(order, true) || go(order, false);
}
/* Plays the whole tournament. official and margins: results already decided, one entry per match. They always stand,
   and a game says so when this device scored it differently. official lists the winners (0 for the first creature,
   1 for the second, 2 for a draw); margins, used to split level creatures, are the first creature's health left minus the second's, in percent.
   Both can have gaps: the game fills in its player's bouts one at a time and leaves the rest to be played here.
   A match ends once nobody can catch up. League matches can be drawn. Knockout matches and play-offs (marked decide) go on until somebody leads.
   through is how many go on from each group, 1 or 2. Matches come back in the order they are played. from says which match has to be over before each side is known (-1: none). */
function playCup({ beasts, seed, games = 1, format = 'knockout', through = 2, official, margins }) {
    const matches = [], rounds = [], n = beasts.length;
    const open = (name, stage) => { rounds.push({ name, stage, list: [] }); return rounds.length - 1; };
    const rest = (round, a, from, extra) => { const m = { round, bye: true, a, b: null, winner: a, from: [from, from], ...extra }; rounds[round].list.push(m); return m; };
    const play = (round, a, b, from, extra) => {
        const no = matches.length, m = { no, round, a, b, from, seed: (seed ^ Math.imul(no + 1, 1597334677)) >>> 0, games: [], score: [0, 0], margin: 0, winner: null, ...extra }, told = official && official[no];
        for (;;) {
            const lead = Math.abs(m.score[0] - m.score[1]), left = games - m.games.length;
            if (left > 0 ? lead > left : lead || !m.decide)
                break;
            const g = m.games.length, { flip, bout } = boutOf(beasts, m, g), end = bout.run(), mine = flip && end.w !== DRAW ? 1 - end.w : end.w, w = told && told[g] !== undefined ? told[g] : mine, [x, y] = flip ? [bout.f[1], bout.f[0]] : bout.f;
            m.games.push({ w, how: end.how, hp: [x.hp, y.hp], differs: w !== mine });
            if (w !== DRAW)
                m.score[w]++;
            m.margin += Math.round(x.hp / x.max * 100) - Math.round(y.hp / y.max * 100);
        }
        if (margins && margins[no] !== undefined)
            m.margin = margins[no];
        m.winner = m.score[0] === m.score[1] ? null : m.score[0] > m.score[1] ? a : b;
        matches.push(m);
        rounds[round].list.push(m);
        return m;
    };
    const knockout = (field) => {
        const total = Math.log2(field.length);
        for (let i = 0; field.length > 1; i++) {
            const round = open(roundName(i, total), 'knockout'), next = [];
            for (let k = 0; k < field.length; k += 2) {
                const [x, y] = [field[k], field[k + 1]];
                if (!x || !y) {
                    next.push(x || y);
                    rest(round, (x || y).id, -1);
                }
                else {
                    const m = play(round, x.id, y.id, [x.from, y.from], { decide: true });
                    next.push({ id: m.winner, from: m.no });
                }
            }
            field = next;
        }
        return field[0].id;
    };
    /* Play-offs, for as long as creatures are level for one of the first `top` places in a group: everyone in the tie meets
       once, and if that leaves them level they go again. last: the match that ended each group, moved on as play-offs are added. */
    const settle = (top, last, swiss) => {
        for (let stage = 1;; stage++) {
            const ties = groups.flatMap((ids, group) => { const t = standings(ids, rounds.flatMap(r => r.list).filter(m => m.group === group), swiss), heads = t.filter((r, i) => r.level > 1 && r.place === i && i < top); return heads.map(h => ({ group, from: last[group], plan: circle(t.filter(r => r.place === h.place).map(r => r.id)) })); });
            if (!ties.length)
                return;
            for (let r = 0; r < Math.max(...ties.map(t => t.plan.length)); r++) {
                const round = open('Play-off', 'league');
                for (const { group, from, plan } of ties)
                    for (const [a, b] of plan[r] || [])
                        if (a !== null && b !== null)
                            last[group] = play(round, a, b, [from, from], { group, playoff: stage, decide: true }).no;
            }
        }
    };
    const places = drawPlaces(n, seed), order = places.filter(p => p !== null);
    let champion, groups = null;
    if (format === 'knockout')
        champion = knockout(places.map(id => id === null ? null : { id, from: -1 }));
    else if (format === 'swiss') {
        groups = [order];
        let last = -1;
        for (let r = 0; r < swissRounds(n); r++) {
            const round = open(`Round ${r + 1}`, 'league'), t = standings(order, rounds.flatMap(x => x.list), true), by = Object.fromEntries(t.map(x => [x.id, x])), line = order.slice().sort((x, y) => by[y].points - by[x].points || by[x].draw - by[y].draw);
            let out = null;
            if (n % 2) {
                out = line.slice().reverse().find(id => !by[id].rested);
                line.splice(line.indexOf(out), 1);
            }
            for (const [a, b] of swissPairs(line, Object.fromEntries(t.map(x => [x.id, x.met]))))
                play(round, a, b, [last, last], { group: 0 });
            if (out !== null)
                rest(round, out, last, { group: 0 });
            last = matches.length - 1;
        }
        settle(2, [last], true);
        champion = standings(order, rounds.flatMap(x => x.list), true)[0].id;
    }
    else {
        if (format === 'robin')
            groups = [order];
        else {
            const g = groupCount(n);
            groups = Array.from({ length: g }, (_, k) => order.filter((_, i) => i % g === k));
        }
        const plans = groups.map(circle), last = groups.map(() => -1);
        for (let r = 0; r < Math.max(...plans.map(p => p.length)); r++) {
            const round = open(`Round ${r + 1}`, 'league');
            plans.forEach((p, group) => (p[r] || []).forEach(([a, b]) => { if (a === null || b === null)
                rest(round, (a === null ? b : a), -1, { group });
            else
                last[group] = play(round, a, b, [-1, -1], { group }).no; }));
        }
        settle(format === 'groups' ? through : 2, last, false);
        const top = groups.map((ids, g) => standings(ids, matches.filter(m => m.group === g)).map(x => ({ id: x.id, from: last[g] })));
        if (format === 'robin')
            champion = top[0][0].id; // otherwise winners meet another group's runners-up, and group mates are in opposite halves
        else if (through === 1)
            champion = knockout(top.map(t => t[0]));
        else {
            const half = (s) => top.flatMap((_, g) => g % 2 ? [] : [top[g + s][0], top[g + 1 - s][1]]);
            champion = knockout([...half(0), ...half(1)]);
        }
    }
    return { format, rounds, matches, groups, champion, official: matches.map(m => m.games.map(g => g.w)), margins: matches.map(m => m.margin) };
}
// The table of one group once the first `shown` matches are out.
const tableOf = (cup, group, shown) => standings(cup.groups[group], cup.rounds.flatMap(r => r.list).filter(m => m.group === group && (m.bye ? m.from[0] < shown : m.no < shown)), cup.format === 'swiss');
/* A results file: everything needed to show the tournament and replay the bouts somewhere else.
   Files from before there were formats have no f or d, and are knockouts. */
const toRecord = (t) => ({ k: 1, z: t.rules || RULES, n: t.name, f: t.format || 'knockout', g: t.games, s: t.seed, c: t.beasts.map(b => toCard(b)), r: t.official, d: t.margins });
function fromRecord(value) {
    const v = value; // only a claim, like a creature's card: checked below
    const bad = () => { throw Error('This file is damaged or has been edited.'); }, f = (v && v.f === undefined ? 'knockout' : v && v.f);
    if (!v || v.k !== 1 || !Object.hasOwn(FORMATS, f) || ![1, 3, 5].includes(v.g) || !Number.isInteger(v.s) || !Array.isArray(v.c) || v.c.length < FORMATS[f].min || v.c.length > FORMATS[f].max || !Array.isArray(v.r) || v.r.length > 5000)
        bad();
    const least = matchCount(f, v.c.length);
    if (f === 'knockout' ? v.r.length !== least : v.r.length < least)
        bad(); // leagues can have play-offs on top
    if (!v.r.every(m => Array.isArray(m) && m.length <= v.g + 50 && m.every(w => w === 0 || w === 1 || w === DRAW)))
        bad();
    if (v.d === undefined ? f !== 'knockout' : !Array.isArray(v.d) || v.d.length !== v.r.length || !v.d.every(d => Number.isInteger(d) && Math.abs(d) <= 5500))
        bad();
    try {
        return { name: String(v.n || '').slice(0, 40), format: f, games: v.g, seed: v.s >>> 0, beasts: v.c.map(fromCard), official: v.r, margins: v.d, rules: String(v.z) };
    }
    catch {
        return bad();
    }
}
const roundName = (i, total) => ['Final', 'Semi-finals', 'Quarter-finals'][total - 1 - i] || `Round of ${2 ** (total - i)}`;
export { MAX, FORMATS, matchCount, groupSizes, swissRounds, drawPlaces, boutOf, playCup, standings, tableOf, toRecord, fromRecord };
