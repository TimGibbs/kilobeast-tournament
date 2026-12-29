import * as B from './beasts.js';
import { R, arc, flat, mix, ramp } from './drills.js';
const { put, grp, rbox, cyl } = B;
const REACH = [1.9, 2.3, 3, 3.7]; // from the attacker to the target, for each distance
const SHOWN = .6, TRIED = 1.5, DONE = 2.3, LANDS = .1; // the three strikes, and how long after each one it lands
function lesson(g, s, move, colors) {
    const big = move.slot === 'b', far = REACH[move.band], goal = far / 2 + .25, mark = goal - far, red = flat(0xd8433b), white = flat(0xfffaf0), wood = flat(0x8a5a38);
    // a target on a post. It is made in two halves, because a big hit splits it
    const stand = grp(g, goal, 0, 0), board = grp(stand, 0, 1.3, 0);
    put(stand, rbox(.9, .14, .9, .05), wood, 0, .07, 0);
    put(stand, cyl(.07, .08, 1.1, 8), wood, 0, .55, 0);
    board.rotation.y = -R + .6;
    const halves = [0, 1].map(i => { const h = grp(board); [[.68, red], [.5, white], [.32, red], [.15, white]].forEach(([r, m], j) => put(h, new B.T.CylinderGeometry(r, r, .1, 28, 1, false, i * Math.PI, Math.PI), m, 0, 0, j * .03, 1, [R, 0, 0])); return h; });
    const step = Math.max(-.9, Math.min(far - 1.3, move.step / 36)), lunge = move.band ? 0 : .55, seat = { x: mix(mark, goal, .72), z: -2.4 }; // where the one who is not trying it stands and watches
    const throwAt = (from, y, color) => { if (move.band)
        s.shot(from + .5, 1.2, .1, goal + (y > 2 ? 1.6 : 0), y, y > 2 ? -.8 : 0, color, big, move.kind); };
    // the one on the mark: it winds up, strikes at a moment, and the move carries it along if it is that kind of move
    const turn = (t, from, at, carry) => ({ act: t < from ? 'idle' : t < at ? 'wind' : 'strike', x: mark + lunge * arc((t - at) / .3) + carry * ramp(at + .02, at + .2, t), turn: R - .15 });
    const watch = () => ({ act: 'idle', x: seat.x, z: seat.z, turn: -.5 });
    return (t, hit) => {
        if (hit(SHOWN))
            throwAt(mark, 1.3, colors.coach);
        if (hit(TRIED))
            throwAt(mark, 3, colors.own);
        if (hit(DONE))
            throwAt(mark, 1.3, colors.own);
        if (hit(SHOWN + LANDS))
            s.burst(goal - .1, 1.3, .2, colors.coach, 12, 4);
        if (hit(TRIED + (move.band ? LANDS : .04)))
            s.burst(move.band ? goal + 1.6 : mark + .8, move.band ? 3 : .3, move.band ? -.8 : .3, 0xe6e2d8, 9, 2.5);
        for (const at of [1.95, 2.1])
            if (hit(at))
                s.ring(mark, 1.1, .7, colors.own);
        if (hit(DONE + LANDS)) {
            s.burst(goal, 1.3, .2, colors.own, big ? 34 : 22, big ? 7 : 5, big ? .2 : .14);
            s.ring(goal, 1.3, .5, 0xffffff);
            if (move.sap)
                s.shot(goal, 1.3, .1, mark + step, 1.2, .1, 0xffe08a, false, 'L');
        }
        // the target: it wobbles for the trainer, and does not survive the last hit
        const shown = Math.max(0, t - SHOWN - LANDS), end = Math.max(0, t - DONE - LANDS), wobble = shown && !end ? Math.sin(shown * 26) * Math.exp(-shown * 7) * .35 : 0;
        stand.rotation.z = -wobble;
        if (end && move.tag === 'knock') {
            stand.rotation.z = -R * ramp(0, .22, end);
            stand.position.x = goal + 1.1 * ramp(0, .3, end);
        }
        else if (end && big)
            halves.forEach((h, i) => { const d = i ? 1 : -1; h.position.set(0, Math.max(-1.05, .5 * end * 3 - 9 * end * end + d * .1), d * 2.2 * Math.min(end, .4)); h.rotation.set(d * end * 4 * (end < .4 ? 1 : .4 / end), 0, d * .3); });
        else if (end)
            board.rotation.y = -R + .6 + 26 * ramp(0, .65, end) * (s.calm ? .1 : 1);
        // they change places between the demonstration and the first try
        const swap = ramp(.85, 1.15, t), moving = swap > 0 && swap < 1;
        const coach = t < .85 ? turn(t, .2, SHOWN, step * (1 - ramp(.75, .85, t))) : moving ? { act: 'walk', x: mix(mark, seat.x, swap) - arc(swap) * 1.3, z: seat.z * swap, turn: R * 1.6 } : t > TRIED + .12 && t < 1.9 ? { ...watch(), act: 'no' } : t > DONE + .2 ? { ...watch(), act: 'cheer', turn: 0 } : watch();
        if (t < .85)
            return { ...watch(), coach };
        if (moving)
            return { act: 'walk', x: mix(seat.x, mark, swap) + arc(swap) * .5, z: seat.z * (1 - swap), turn: -R * 1.1, coach };
        if (t > TRIED + .16 && t < 1.88)
            return { act: 'no', x: mark, turn: .5, coach }; // that was not it
        if (t < 1.88)
            return { ...turn(t, 1.18, TRIED, 0), roll: t > TRIED ? .18 * arc((t - TRIED) / .16) : 0, coach };
        return t > DONE + .3 ? { act: 'cheer', x: mark + step, turn: .3, coach } : { ...turn(t, 1.9, DONE, step), coach };
    };
}
export { lesson };
