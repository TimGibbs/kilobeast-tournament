// What a keeper builds up over many creatures: the types that will come out for them, the subtypes they can merge in,
// the buildings in the pasture, the items to add to a merge and the shop.
// Everything here is kept in the save. None of it changes how a bout plays out.
// `text` and `does` are what the game says: a hint, with no numbers in it. `exact` is what the wiki says, where that differs.
import { ANY_THEME, FAMILIES, FAM_KEYS, ITEMS, LOAD, RANKS, STUDY_COST, THEMES, clamp, mergeSubs, pick, practise, subName, subOf } from './engine.js';
const own = (s) => [...(s.beast ? [s.beast] : []), ...s.archive.filter(b => !b.guest)]; // visitors were raised by somebody else
const topRank = (l) => Math.max(-1, ...l.map(b => b.rank)), rank = (r) => RANKS.indexOf(r), yes = (v) => v ? 1 : 0;
const GOALS = [
    { fam: 'reeltail', text: 'It lives for the big finish. Show it that you can win the whole thing.', exact: 'Win a cup or an exam.', need: 1, have: s => yes(own(s).some(b => b.cups > 0)) },
    { fam: 'tabulisk', text: 'It keeps score. Win plenty of bouts that count, with as many creatures as you like.', exact: 'Win 20 bouts in cups and exams, counting all your creatures.', need: 20, have: s => s.won || 0 },
    { fam: 'brackrab', text: 'It likes things done properly. Climb a fair way up the ranks.', exact: 'Reach rank C.', need: 1, have: s => yes(s.best >= rank('C')) },
    { fam: 'zipodillo', text: 'It keeps things safe. Let a creature that has moved up in rank retire to your archive.', exact: 'Move a creature of rank D or higher to the archive.', need: 1, have: s => yes(topRank(s.archive.filter(b => !b.guest)) >= rank('D')) },
    { fam: 'hyperlynx', text: 'It is drawn to anything linked. Make one creature out of two.', exact: 'Hatch a creature by merging two others.', need: 1, have: s => yes(own(s).some(b => b.parents)) },
    { fam: 'loadstool', text: 'It has all the time in the world. Raise a creature to a ripe old age.', exact: 'Raise a creature until it is 90 weeks old.', need: 90, have: s => Math.max(0, ...own(s).map(b => b.age)) },
    { fam: 'polygoat', text: 'It looks up to climbers. Take a merged creature high up the ranks.', exact: 'Take a merged creature to rank B.', need: 1, have: s => yes(topRank(own(s).filter(b => b.parents)) >= rank('B')) },
    { fam: 'fontelope', text: 'It has high standards. Get within sight of the very top rank.', exact: 'Reach rank A.', need: 1, have: s => yes(s.best >= rank('A')) },
    { fam: 'inboxer', text: 'It is waiting for the post. Something sealed, added to a merge, would bring it out.', exact: 'Use a sealed envelope in a merge.', need: 1, have: () => 0 },
    { fam: 'cachalot', text: 'It is listening for a message from the sea. Add one to a merge.', exact: 'Use a message in a bottle in a merge.', need: 1, have: () => 0 },
];
const goalFor = (k) => GOALS.find(g => g.fam === k);
const isOpen = (s, k) => !goalFor(k) || !!s.open?.includes(k);
// Opens every type that has been earned since last time, and says which.
function openEarned(s) {
    const now = GOALS.filter(g => !isOpen(s, g.fam) && g.have(s) >= g.need).map(g => g.fam);
    s.open = [...(s.open || []), ...now];
    return now;
}
// Merging can lead with a visitor of a type that is still locked. Then it opens too. Says whether that was news.
function openBy(s, k) { if (isOpen(s, k))
    return false; s.open = [...(s.open || []), k]; return true; }
const EXTRAS = {
    card: { name: 'Memory card', text: 'The new creature starts out steadier', exact: 'The new creature starts with 5 more composure', rank: 0, apply: b => { b.composure += 5; } },
    blanket: { name: 'Baby blanket', text: 'The new creature trusts you sooner', exact: 'The new creature starts with 20 more bond', rank: 0, apply: b => { b.bond = clamp(b.bond + 20, 0, 100); } },
    token: { name: 'Arcade token', text: 'Turns the new creature into something out of an arcade', exact: 'Makes the subtype Arcade', theme: 'arcade', win: 'robin', rank: rank('E') },
    key: { name: 'Winding key', text: 'Makes the new creature tick', exact: 'Makes the subtype Clockwork', theme: 'clockwork', win: 'groups', rank: rank('D') },
    gold: { name: 'Gold bar', text: 'Gives the new creature a very expensive finish', exact: 'Makes the subtype Gilded', theme: 'gilded', win: 'swiss', rank: rank('B') },
    seed: { name: 'Strange seed', text: 'Something will grow all over the new creature', exact: 'Makes the subtype Overgrown', theme: 'overgrown', rank: rank('E') },
    goo: { name: 'Jar of goo', text: 'The new creature will not quite hold its shape', exact: 'Makes the subtype Gooey', theme: 'gooey', rank: rank('D') },
    sugar: { name: 'Sugar cube', text: 'Makes the new creature sweet all the way through', exact: 'Makes the subtype Candy', theme: 'candy', rank: rank('C') },
    envelope: { name: 'Sealed envelope', text: 'Whoever is inside is itching for a fight, and would come out as the new creature', exact: 'Makes the new creature an Inboxer', fam: 'inboxer', win: 'knockout', rank: rank('C') },
    bottle: { name: 'Message in a bottle', text: 'Something enormous is calling from inside, and would come out as the new creature', exact: 'Makes the new creature a Cachalot', fam: 'cachalot', win: 'any', rank: rank('A') },
    lantern: { name: "Jack-o'-lantern", text: 'Puts the new creature in fancy dress', exact: 'Makes the subtype Halloween', theme: 'halloween', month: 9, rank: rank('E') },
};
const EXTRA_KEYS = Object.keys(EXTRAS);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], monthOf = (week) => Math.floor((week - 1) / 4) % 12;
const CUP_NAMES = { robin: 'a round robin', knockout: 'a knockout', groups: 'a groups and final cup', swiss: 'a Swiss cup', any: 'any open cup' };
const howToGet = ({ win, month, rank }) => month !== undefined ? `Found while exploring in ${MONTHS[month]}` : win ? `Win ${CUP_NAMES[win]}${rank ? ` at rank ${RANKS[rank]} or higher` : ''}` : `Found while exploring${rank ? `, once you have reached rank ${RANKS[rank]}` : ''}`;
// The same for the game, as a hint. The wiki has the ranks and the month.
const CLIMBED = ['', ', once you have climbed a little', ', once you have climbed a fair way', ', once you have climbed a long way'];
const hintToGet = ({ win, month, rank }) => month !== undefined ? 'Found while exploring, at the time of year you would expect' : `${win ? `A prize for winning ${CUP_NAMES[win]}` : 'Found while exploring'}${CLIMBED[Math.min(rank, 3)]}`;
const extrasOf = (s, k) => s.extras?.[k] || 0;
const knows = (s, k) => !THEMES[k].earned || !!s.themes?.includes(k);
const spent = (s, k) => { const { fam, theme } = EXTRAS[k]; return !!(fam && isOpen(s, fam)) || !!(theme && knows(s, theme)); }; // what it opens is open already
function addExtra(s, k, n = 1) { s.extras = { ...s.extras, [k]: Math.max(0, extrasOf(s, k) + n) }; }
// What winning an open cup brings, at most one at a time.
const wanted = (s, k) => !extrasOf(s, k) && !spent(s, k);
function cupGift(s, cup, at) {
    const k = EXTRA_KEYS.find(k => { const { win, rank } = EXTRAS[k]; return (win === 'any' || win === cup) && at >= rank && wanted(s, k); }) || null;
    if (k)
        addExtra(s, k);
    return k;
}
// What only turns up in one month is there for certain, and comes before anything else.
const inSeason = (s) => EXTRA_KEYS.filter(k => EXTRAS[k].month === monthOf(s.week) && wanted(s, k));
const rareFinds = (s) => { const now = inSeason(s); return now.length ? now : EXTRA_KEYS.filter(k => { const { win, month, rank, theme, fam } = EXTRAS[k]; return !win && month === undefined && (theme || fam) && s.best >= rank && wanted(s, k); }); };
const rareChance = (s) => inSeason(s).length ? 1 : rareFinds(s).length ? Math.min(1, .1 + .05 * (s.dry || 0)) : 0;
function explore(s, r = Math.random) {
    if (r() < rareChance(s)) {
        s.dry = 0;
        const extra = pick(rareFinds(s), r);
        addExtra(s, extra);
        return { extra };
    }
    s.dry = (s.dry || 0) + 1;
    const roll = r();
    if (roll < .25) {
        const extra = pick(EXTRA_KEYS.filter(k => EXTRAS[k].apply), r);
        addExtra(s, extra);
        return { extra };
    }
    if (roll < .6) {
        const item = pick(Object.keys(ITEMS).filter(k => !ITEMS[k].max && !ITEMS[k].season), r);
        s.items[item] = (s.items[item] || 0) + 1;
        return { item };
    }
    const cash = 60 + 10 * Math.floor(r() * 13);
    s.cash += cash;
    return { cash };
}
// The type and the subtypes a merge can have, with an item or without. Subtypes that have been opened are always on offer.
function mergeChoice(s, a, b, k) {
    const { fam = a.fam, theme } = k ? EXTRAS[k] : {};
    return { fam, subs: theme ? [theme] : [...new Set([...mergeSubs(a, b), fam, ...(s.themes || [])])] };
}
// Notes a subtype the keeper had not had before. Says whether that was news.
function learnTheme(s, b) { const t = ANY_THEME.find(k => k === subOf(b)); if (!t || knows(s, t))
    return false; s.themes = [...(s.themes || []), t]; return true; }
/* ---------- the shop ---------- */
// It always has the everyday items, and a few more for each season. One special a month is either an everyday item for
// less, or something for a merge that is not sold otherwise. There is only one of it. What opens a type or a subtype is never for sale.
// The special is found from the month, so nothing has to be kept but when the last one was bought.
const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'], seasonOf = (week) => SEASONS[Math.floor((monthOf(week) + 10) % 12 / 3)]; // spring starts in March
const ITEM_KEYS = Object.keys(ITEMS), EVERYDAY = ITEM_KEYS.filter(k => !ITEMS[k].season), inShop = (week) => ITEM_KEYS.filter(k => ITEMS[k].season === seasonOf(week));
const SPECIALS = [{ item: 'gel', cost: 80 }, { extra: 'blanket', cost: 350 }, { item: 'bell', cost: 150 }, { item: 'tape', cost: 600 }, { extra: 'card', cost: 350 }, { item: 'tune', cost: 90 }].map(o => 'item' in o ? { ...o, was: ITEMS[o.item].cost } : o);
const monthsIn = (week) => Math.floor((week - 1) / 4);
// Every special comes round in turn. Adding the year keeps the same one from landing in the same month every year.
const special = (s) => { const m = monthsIn(s.week); return SPECIALS[(s.cupSeed + m + Math.floor(m / 12)) % SPECIALS.length]; };
const specialLeft = (s) => s.dealAt === undefined || monthsIn(s.dealAt) !== monthsIn(s.week);
// Buys an item off the shelf, or this month's special. Says whether that worked.
function buy(s, k) {
    const o = k === 'special' ? special(s) : { item: k, cost: ITEMS[k].cost };
    if (s.cash < o.cost || (k === 'special' ? !specialLeft(s) : !EVERYDAY.includes(k) && !inShop(s.week).includes(k)))
        return false;
    s.cash -= o.cost;
    if (k === 'special')
        s.dealAt = s.week;
    if ('item' in o)
        s.items[o.item] = (s.items[o.item] || 0) + 1;
    else
        addExtra(s, o.extra);
    return true;
}
// Something the keeper could still open but has nothing for, for the shopkeeper to talk about. A different one each month.
const rumour = (s) => { const l = EXTRA_KEYS.filter(k => !EXTRAS[k].apply && wanted(s, k)); return l[monthsIn(s.week) % l.length]; };
const LEVELS = [{ cost: 1200, rank: rank('D') }, { cost: 3600, rank: rank('C') }, { cost: 9000, rank: rank('A') }];
const SIZES = ['', 'Small', 'Medium', 'Large', 'Huge'], FIRST_ROOM = 2; // a new barn has room for anything up to medium
const MORE = ['', 'a little', 'a good deal', 'far'];
const BUILDINGS = {
    barn: { name: 'Bigger barn', text: 'Higher doors and a much stronger floor.', does: n => `Room for ${SIZES[FIRST_ROOM + n].toLowerCase()} creatures`, levels: [{ cost: 1600, rank: rank('D') }, { cost: 5000, rank: rank('C') }] },
    shed: { name: 'Sleep mode shed', text: 'Somewhere dark and quiet to rest.', does: n => `Rest clears ${MORE[n]} more fatigue`, exact: n => `Rest takes ${6 * n} more off fatigue`, levels: LEVELS },
    yard: { name: 'Crash mats', text: 'Soft landings for hard drills.', does: n => `Drills are ${MORE[n]} less tiring, heavy ones most of all`, exact: n => `Light drills tire it ${n} less, heavy drills ${2 * n} less`, levels: LEVELS },
    hall: { name: 'Reading room', text: 'Somewhere quiet to go over what the trainer said.', does: n => `The trainer charges ${MORE[n]} less, and lessons and spars less tiring`, exact: n => `The trainer charges ${50 * n} cr less. Lessons and spars tire it ${2 * n} less`, levels: LEVELS },
    pond: { name: 'Screensaver pond', text: 'Nobody can stay cross while watching it.', does: n => `Stress fades ${MORE[n]} faster`, exact: n => `Stress goes down ${n} more every week`, levels: LEVELS },
    nursery: { name: 'Warm nursery', text: 'New creatures hatch on top of a running server.', does: n => `Hatchlings trust you ${MORE[n]} more from the start`, exact: n => `Hatchlings start with ${8 * n} more bond`, levels: LEVELS },
    frame: { name: 'Climbing frame', text: 'Somewhere high to stand and look down on people.', does: () => trains('frame'), levels: [{ cost: 1400, rank: rank('D') }] },
    ring: { name: 'Boxing ring', text: 'Four posts and a bell. The bell is mostly for show.', does: () => trains('ring'), levels: [{ cost: 1400, rank: rank('D') }] },
    pool: { name: 'Deep pool', text: 'Nobody has found the bottom yet.', does: () => trains('pool'), levels: [{ cost: 1800, rank: rank('D') }] },
};
const BUILDING_KEYS = Object.keys(BUILDINGS);
const usersOf = (k) => Object.keys(FAMILIES).filter(f => FAMILIES[f].needs === k), FACILITIES = BUILDING_KEYS.filter(k => usersOf(k).length);
const trains = (k) => `Lets ${usersOf(k).map(f => subName(f) + 's').join(' and ')} do drills`;
const levelOf = (r, k) => clamp(r?.[k] || 0, 0, BUILDINGS[k].levels.length);
const nextLevel = (s, k) => BUILDINGS[k].levels[levelOf(s.ranch, k)]; // none once it is finished
// Nothing can be built until the builder calls, for one month twice a year. They only stop at a ranch that has won a cup
// or an exam in the last half year, and take one job a visit. The visit is found from the week, so nothing has to be kept but the last job.
const VISITS = [2, 8], HALF_YEAR = 24;
const visiting = (week) => VISITS.includes(monthOf(week)), sameVisit = (a, b) => visiting(a) && visiting(b) && Math.abs(a - b) < 4;
function nextVisit(week) { let w = week + 1; while (!visiting(w) || visiting(w - 1))
    w++; return { month: MONTHS[monthOf(w)], weeks: w - week }; }
const inForm = (s) => s.wonAt !== undefined && s.week - s.wonAt <= HALF_YEAR;
const builder = (s) => !visiting(s.week) ? 'away' : s.builtAt !== undefined && sameVisit(s.builtAt, s.week) ? 'done' : inForm(s) ? 'open' : 'passing';
// What the builder would do for this keeper now, whether or not they can pay for it.
const offers = (s) => builder(s) === 'open' ? BUILDING_KEYS.filter(k => { const n = nextLevel(s, k); return !!n && s.best >= n.rank; }) : [];
const canBuild = (s, k) => offers(s).includes(k) && s.cash >= nextLevel(s, k).cost;
function build(s, k) { if (!canBuild(s, k))
    return false; s.cash -= nextLevel(s, k).cost; s.ranch = { ...s.ranch, [k]: levelOf(s.ranch, k) + 1 }; s.builtAt = s.week; return true; }
// Whether a creature fits in the barn, and whether it has what it needs for drills. The strain can make it a size bigger or smaller.
const sizeOf = (b) => clamp(FAMILIES[b.fam].size + (b.strain === 'vast' ? 1 : b.strain === 'tiny' ? -1 : 0), 1, SIZES.length - 1);
const roomIn = (r) => FIRST_ROOM + levelOf(r, 'barn'), fits = (r, b) => sizeOf(b) <= roomIn(r);
const missing = (r, b) => { const k = FAMILIES[b.fam].needs; return k && !levelOf(r, k) ? k : null; };
function loadsAt(r) {
    const less = (k, n) => [LOAD[k][0] - n, LOAD[k][1]], yard = levelOf(r, 'yard'), hall = levelOf(r, 'hall');
    return { ...LOAD, rest: less('rest', 6 * levelOf(r, 'shed')), light: less('light', yard), heavy: less('heavy', 2 * yard), lesson: less('lesson', 2 * hall), spar: less('spar', 2 * hall) };
}
const studyCost = (r) => STUDY_COST - 50 * levelOf(r, 'hall');
const calm = (b, r, weeks = 1) => { b.stress = Math.max(0, b.stress - weeks * levelOf(r, 'pond')); };
const welcomeHatchling = (b, r) => { b.bond = clamp(b.bond + 8 * levelOf(r, 'nursery'), 0, 100); };
/* ---------- saves from before any of this ---------- */
// Whoever was already playing had all of the first eight types, so they keep them.
function catchUp(s) {
    if (!s.open) {
        s.open = [...FAM_KEYS];
        s.won = own(s).reduce((n, b) => n + b.wins, 0);
        s.best = Math.max(s.best || 0, topRank(own(s)));
    }
    s.won ??= 0;
    s.ranch ??= {};
    if (s.wonAt === undefined && own(s).some(b => b.cups > 0))
        s.wonAt = s.week; // when it was is not known, so be kind
    if (!s.themes) { // from before creatures had sizes and needs: whoever they raised still fits, and can still train
        s.themes = [];
        const barn = Math.max(0, ...own(s).map(b => sizeOf(b) - FIRST_ROOM));
        if (barn > levelOf(s.ranch, 'barn'))
            s.ranch.barn = barn;
        for (const b of own(s)) {
            const k = missing(s.ranch, b);
            if (k)
                s.ranch[k] = 1;
        }
    }
    // nobody counted how often it threw its moves, so go by its bouts
    for (const b of own(s))
        if (!b.used)
            practise(b, Object.fromEntries(b.techs.map(i => [i, 3 * (b.wins + b.losses + (b.draws || 0))])));
    s.extras ??= {};
    return s;
}
export { MONTHS, monthOf, GOALS, goalFor, isOpen, openEarned, openBy, EXTRAS, EXTRA_KEYS, howToGet, hintToGet, extrasOf, knows, addExtra, rareFinds, rareChance, explore, cupGift, mergeChoice, learnTheme, SEASONS, seasonOf, ITEM_KEYS, EVERYDAY, inShop, SPECIALS, special, specialLeft, buy, rumour, BUILDINGS, BUILDING_KEYS, FACILITIES, LEVELS, SIZES, FIRST_ROOM, sizeOf, roomIn, fits, missing, levelOf, nextLevel, VISITS, HALF_YEAR, visiting, nextVisit, inForm, builder, offers, canBuild, build, loadsAt, studyCost, calm, welcomeHatchling, catchUp };
