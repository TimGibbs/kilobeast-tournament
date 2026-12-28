// Could the game have produced this creature?
// Everything here is a generous limit: a creature that was really raised must always pass, however lucky it was.
// So it turns away the impossible, not the merely suspicious.
import { STATS, STAT_INFO, RANKS, clamp, newBeast, subOf, techOf, growthMul } from './engine.js';
/* Stats. drillPreview gives gain x stage x growth x (1.12 - stat / 620), so each stat can be turned back into the
   drill gain it must have cost. Heavy drills give 14 to one stat and 7 to a partner, light ones 9 to a single stat. */
const COST = [0];
for (let s = 0; s < 1000; s++)
    COST.push(COST[s] + 1 / clamp(1.12 - s / 620, .25, 1));
const cost = (from, to, mul) => to <= from ? 0 : (COST[Math.min(1000, Math.round(to))] - COST[Math.min(1000, Math.round(from))]) / mul;
function weeksFor([life, force, logic, aim, speed, guard]) {
    return (force + guard) / 14 + Math.max(0, life / 9 - (force + guard) / 18) + (logic + speed) / 14 + Math.max(0, aim / 9 - (logic + speed) / 18);
}
// What that many weeks can be worth: the prime of life at 1.3, the rest at 1.05, a well-loved beast's share of
// brilliant sessions, and room for a long lucky streak.
const TAPES = 15;
const worth = (weeks, span) => { const prime = .35 * (span + TAPES) + 1; return 1.16 * (1.3 * Math.min(weeks, prime) + 1.05 * Math.max(0, weeks - prime)) + 1.5 * Math.sqrt(Math.max(0, weeks)) + 2; };
// The best a parent of each generation could be: its highest single stat, and its total. Nobody can drill every week
// without rest, so the total is trimmed. It is still 40% above the best of thousands of simulated careers.
const LINE = [null], LONGEST = 138, most = (ok) => { let s = 1; while (s < 999 && ok(s + 1))
    s++; return s; };
function line(gen) {
    gen = Math.min(gen, 12);
    while (LINE.length <= gen) {
        const p = LINE[LINE.length - 1], up = p ? (p.top - 85) * .34 : 0, each = p ? (p.total - 510) * .34 / 6 : 0, w = worth(LONGEST + TAPES, LONGEST);
        LINE.push({ top: most(s => cost(Math.min(420, 175 + up), s, 1.32) / 14 <= w), total: .83 * 6 * most(s => weeksFor(Array(6).fill(cost(Math.min(420, 85 + each), s, 1.1))) <= w) });
    }
    return LINE[gen];
}
function drillWeeks(b, hatch) {
    const flat = { aim: 3, speed: 3, guard: 3 }, mul = STATS.map(k => growthMul(b, k)), from = STATS.map(k => hatch.stats[k]), to = STATS.map(k => b.stats[k] - (flat[k] || 0) * b.taught);
    const need = () => weeksFor(STATS.map((k, i) => cost(from[i], to[i], mul[i])));
    let now = need();
    if (b.gen > 1) { // hand out what its parents could have passed on, wherever it helps most
        const p = line(b.gen - 1), cap = from.map(v => Math.min(420, v + (p.top - 85) * .34)), STEP = 4;
        for (let left = (p.total - 510) * .34; left > 0 && now > 0; left -= STEP) {
            let best = -1, low = now;
            for (let i = 0; i < 6; i++)
                if (from[i] + STEP <= cap[i] && from[i] < to[i]) {
                    from[i] += STEP;
                    const v = need();
                    from[i] -= STEP;
                    if (v < low) {
                        low = v;
                        best = i;
                    }
                }
            if (best < 0)
                break;
            from[best] += STEP;
            now = low;
        }
    }
    return now;
}
/* Reasons a creature is impossible, in words a player can read. An empty list means it passes. */
function checkBeast(b) {
    const hatch = newBeast({ fam: b.fam, sub: subOf(b), strain: b.strain, seed: b.seed }), out = [], draws = b.draws || 0, bouts = b.wins + b.losses + draws, first = b.gen === 1;
    if (b.nature !== hatch.nature)
        out.push('Its temperament does not match how it hatched.');
    if (b.age > hatch.span + TAPES + 1)
        out.push('It is older than its kind can live.');
    // moves: the ones it hatched with, up to three from its parents, and study trips for the rest
    const extra = b.techs.filter(i => !hatch.techs.includes(i)), unready = extra.filter(i => { const t = techOf(b, i); return b.stats[t.needStat] < t.need - 3 * b.age; }), free = first ? 0 : 3;
    if (unready.length > free)
        out.push(`It knows ${techOf(b, unready[free]).name}, but was never strong enough to learn it.`);
    // rank and record: one cup every four weeks of three bouts, one exam every eight. A cup can be won with one bout
    // lost, or some drawn. Every other cup can go to play-offs, so allow three more bouts there. A draw can mean one more bout.
    if (bouts > 3 * (Math.floor(b.age / 4) + 1) + 3 * (Math.floor(b.age / 8) + 1) + draws || b.cups * 2 > b.wins + draws || b.rank * 3 > b.wins)
        out.push('Its win record is not possible at its age.');
    if (b.rank > b.cups || (b.rank && b.age < (b.rank - 1) * 8 + 1))
        out.push(`It could not have reached rank ${RANKS[b.rank]} yet.`);
    const spent = b.taught + 2 * Math.max(0, extra.length - free) + Math.ceil(bouts / 6), weeks = b.age - spent;
    if (weeks < 0)
        out.push('It has done more than fits in its age.');
    else if (drillWeeks(b, hatch) > worth(weeks, hatch.span)) {
        const top = STATS.slice().sort((x, y) => b.stats[y] - b.stats[x])[0];
        out.push(`Its stats are too high for its age and generation. The highest is ${STAT_INFO[top][0]}, at ${b.stats[top]}.`);
    }
    if (b.composure > hatch.composure + (first ? 0 : 24) + 4 * b.taught + 1.5 * Math.min(bouts, Math.floor(b.age / 4) + 1) + 5 * (b.age + 1) + 1)
        out.push('It is calmer than its training allows.');
    if (first && !b.taught && !bouts && b.w.some((v, i) => Math.abs(v - hatch.w[i]) > .03))
        out.push('It fights in a way that nobody taught it.');
    return out;
}
export { checkBeast };
