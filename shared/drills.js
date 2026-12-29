import * as B from './beasts.js';
const { T, put, grp, rbox, tube, M, hsl, BALL, CUBE, cyl } = B;
const BEATS = 3, R = Math.PI / 2;
const ramp = (from, to, t) => { const k = Math.min(1, Math.max(0, (t - from) / (to - from))); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => a + (b - a) * k, arc = (k) => Math.sin(Math.min(1, Math.max(0, k)) * Math.PI);
const flat = (c) => M(new T.Color(c)), lit = (c, i = .5) => M(new T.Color(c), { emissive: new T.Color(c), emissiveIntensity: i });
const range = (n) => [...Array(n).keys()];
// How far along a path of corners, at a steady pace: the place, and which way it is heading.
function along(path, k) {
    const legs = path.slice(1).map(([x, z], i) => Math.hypot(x - path[i][0], z - path[i][1]));
    let d = k * legs.reduce((a, b) => a + b, 0), i = 0;
    while (i < legs.length - 1 && d > legs[i])
        d -= legs[i++];
    const [a, b] = [path[i], path[i + 1]], f = Math.min(1, d / legs[i]);
    return { x: mix(a[0], b[0], f), z: mix(a[1], b[1], f), turn: Math.atan2(b[0] - a[0], b[1] - a[1]) };
}
const DRILL_SHOW = {
    // Two laps around a scatter of blocks. Each one it passes drops into its place, until they make a neat ring.
    laps(g, s) {
        const n = 14, start = Math.PI, order = [5, 11, 2, 8, 13, 0, 6, 10, 3, 12, 7, 1, 9, 4];
        const blocks = range(n).map(i => { const a = start - i / n * Math.PI * 2, j = order[i]; return { o: put(g, rbox(.5, .3, .42, .06), M(hsl(i / n * 330, .65, .56))), a, lap: i % 2, from: [Math.cos(j * 2.4) * (.3 + j * .07), Math.sin(j * 2.4) * (.3 + j * .07), j * 1.3] }; });
        return (t, hit) => {
            const laps = 2 * ramp(-.35, 2.75, t), a = start - (laps * Math.PI * 2);
            blocks.forEach((b, i) => { const k = Math.min(1, Math.max(0, (laps - b.lap - i / n) * 7)), e = ramp(0, 1, k); b.o.position.set(mix(b.from[0], Math.cos(b.a) * 1.45, e), .16 + arc(k) * .9, mix(b.from[1], Math.sin(b.a) * 1.45, e)); b.o.rotation.y = mix(b.from[2], -b.a + R, e); });
            if (hit(2.7))
                s.burst(0, .5, 0, 0xffe08a, 22, 5);
            return t < 2.7 ? { act: 'train', x: Math.cos(a) * 2.45, z: Math.sin(a) * 2.45, turn: Math.PI - a, roll: -.13, fast: 1.15 } : { act: 'cheer', x: Math.cos(a) * 2.45, z: Math.sin(a) * 2.45, turn: .3 };
        };
    },
    // Three runs at a wall of hot bricks. It cracks, it leans, it comes down.
    ram(g, s) {
        const cols = [0xd8553b, 0xc4452f, 0xe87a3c].map(c => lit(c, .2)), wall = grp(g, 1.85, 0, 0);
        wall.rotation.y = R - .5;
        const bricks = range(24).map(i => { const row = Math.floor(i / 4), x = (i % 4 - 1.5) * .64 + (row % 2 ? .14 : -.14), r = Math.sin(i * 12.9) * .5 + .5; return { o: put(wall, rbox(.6, .36, .42, .05), cols[(i + row) % 3], x, .2 + row * .38, 0), x, y: .2 + row * .38, r }; }), blows = [.55, 1.35, 2.2];
        return (t, hit) => {
            blows.forEach((at, i) => { if (hit(at)) {
                s.burst(1.1, 1.1, .5, i < 2 ? 0xffe08a : 0xff8a3c, i < 2 ? 10 : 30, i < 2 ? 4 : 7, i < 2 ? .13 : .2);
            } });
            const struck = blows.filter(at => t >= at).length, since = t - (blows[struck - 1] ?? 9);
            for (const b of bricks) {
                const f = Math.max(0, t - blows[2]) * 1.15;
                if (f) {
                    const y = b.y + (2.2 + b.r * 2.4) * f - 9 * f * f;
                    b.o.position.set(b.x * (1 + f * 1.2), Math.max(.18, y), (1.1 + b.y * 1.3 + b.r) * Math.min(f, .75) * .95);
                    if (y > .18)
                        b.o.rotation.set(f * 6 * b.r, f * 4, f * 5 * (b.r - .5));
                }
                else {
                    b.o.position.z = struck * .13 * b.r * b.y + arc(since / .3) * .22 * b.r;
                    b.o.rotation.z = struck * .12 * (b.r - .5);
                }
            }
            const next = blows.find(at => at > t), run = next === undefined ? 1 : ramp(next - .24, next, t), back = struck ? ramp(0, .32, since) : 1, far = [-1.1, -1.5, -2.1][Math.min(2, struck)];
            if (struck === 3)
                return since < .4 ? { act: 'strike', x: mix(-.1, .6, ramp(0, .4, since)), turn: R - .3 } : { act: 'cheer', x: .6, turn: .5 };
            return { act: struck && since < .32 ? 'back' : run > 0 ? run > .5 ? 'strike' : 'train' : 'wind', x: run > 0 ? mix(far, -.1, run) : mix(struck ? -.1 : -.8, far, back), turn: R - .3, lean: run * .15 };
        };
    },
    // A row of cards in the wrong order. It swaps two at a time until the colours run like a rainbow.
    index(g, s) {
        const hues = [0xd8433b, 0xf2812b, 0xf7d038, 0x57a65a, 0x35b5c9, 0x3a5fd0, 0x9a4fc4], n = hues.length, order = [4, 0, 6, 1, 3, 5, 2], cards = range(n).map(i => { const c = grp(g); put(c, rbox(.62, .84, .06, .03), flat(0xfffaf0)); put(c, CUBE, flat(hues[i]), 0, .2, .05, [.5, .3, .02]); for (const y of [-.08, -.22])
            put(c, CUBE, flat(0xb9b2a0), 0, y, .05, [.44, .05, .02]); return c; });
        const swaps = [], now = order.slice();
        for (let i = 0; i < n; i++) {
            const j = now.indexOf(i);
            if (j !== i) {
                swaps.push([i, j]);
                [now[i], now[j]] = [now[j], now[i]];
            }
        }
        const each = 2.1 / swaps.length, first = .3, at = (i) => (i - (n - 1) / 2) * .74;
        return (t, hit) => {
            const place = order.map((c, i) => ({ c, x: i, up: 0, near: 0 }));
            let look = 0, busy = false, hop = 0;
            swaps.forEach(([i, j], k) => { const e = Math.min(1, Math.max(0, (t - first - k * each) / (each * .72))); if (e <= 0)
                return; const a = place.find(p => p.x === i), b = place.find(p => p.x === j), m = ramp(0, 1, e); if (e < 1) {
                look = at(e < .5 ? j : i);
                busy = e < .7;
                hop = arc(e);
            } a.x = mix(i, j, m); b.x = mix(j, i, m); a.up = b.up = 0; a.near = arc(e) * .5; b.near = -arc(e) * .3; b.up = arc(e) * .55; });
            const done = t > first + 2.1;
            for (const p of place) {
                const wave = done ? arc((t - 2.4 - p.c * .045) / .3) : 0;
                cards[p.c].position.set(at(p.x), 3.2 - Math.abs(at(p.x)) * .1 + p.up * .5 + wave * .25 + (s.calm ? 0 : Math.sin(t * 5 + p.c) * .03), -.2 + p.near);
                cards[p.c].rotation.set(.08, wave * Math.PI, -at(p.x) * .05);
            }
            if (hit(2.45))
                s.burst(0, 3, .3, 0xffe08a, 22, 5);
            swaps.forEach((_, k) => { if (hit(first + k * each))
                s.burst(at(swaps[k][1]), 2.75, .2, 0xffffff, 4, 2, .09); });
            return done ? { act: 'cheer', turn: .1 } : { act: busy ? 'wind' : 'idle', turn: look * .45, x: look * .25, roll: busy ? -look * .05 : 0, y: hop * .32 };
        };
    },
    // The pointer will not keep still. It gets away twice, and then it does not.
    click(g, s) {
        const p = grp(g), shape = new T.Shape();
        [[0, 0], [0, -1], [.24, -.78], [.4, -1.12], [.55, -1.05], [.4, -.72], [.72, -.7]].forEach((q, i) => i ? shape.lineTo(...q) : shape.moveTo(...q));
        const geo = new T.ExtrudeGeometry(shape, { depth: .1, bevelSize: .03, bevelThickness: .03 });
        put(p, geo, flat(0xffffff), 0, 1.1, 0);
        put(p, geo, flat(0x20202a), -.05, 1.17, -.06, [1.14, 1.12, 1]);
        const spots = [[1.7, .5], [-1.8, .3], [1.1, .9]], from = [[-1.2, 0], [1.25, .4], [-1.4, .3]], lands = [.75, 1.6, 2.45];
        return (t, hit) => {
            const i = t < lands[0] ? 0 : t < lands[1] ? 1 : 2, won = t >= lands[2];
            lands.forEach((at, k) => { if (hit(at)) {
                s.burst(spots[k][0], .3, spots[k][1], k < 2 ? 0xe6cf9a : 0xffe08a, k < 2 ? 8 : 26, k < 2 ? 3 : 6);
                if (k > 1) {
                    s.ring(spots[k][0], .6, spots[k][1] + .4, 0xffffff);
                    s.ring(spots[k][0], .9, spots[k][1] + .4, 0xffe08a);
                }
            } });
            const flee = i ? ramp(lands[i - 1] - .12, lands[i - 1] + .22, t) : 1, was = spots[Math.max(0, i - 1)], [sx, sz] = spots[i], early = i < 2 ? ramp(lands[i] - .12, lands[i] + .22, t) : 0, to = spots[Math.min(2, i + 1)];
            let x = i ? mix(was[0], sx, flee) : sx, z = i ? mix(was[1], sz, flee) : sz;
            x = mix(x, to[0], early);
            z = mix(z, to[1], early);
            const fly = arc(early || flee) * (i || early ? 1.1 : 0);
            p.position.set(won ? sx + .95 : x, won ? .1 : .35 + fly + (s.calm ? 0 : Math.sin(t * 16) * .06), z + (won ? .5 : .2));
            p.rotation.z = won ? -1.1 : Math.sin(t * 11) * .16;
            p.scale.setScalar(.95);
            if (won)
                return { act: t < lands[2] + .15 ? 'strike' : 'cheer', x: sx, z: sz, turn: .3 };
            const at = lands[i], begin = i ? lands[i - 1] : 0, a = from[i], back = i ? spots[i - 1] : a, run = ramp(begin, at - .34, t), jump = Math.min(1, Math.max(0, (t - (at - .34)) / .34)), go = mix(run * .45, 1, jump), dir = Math.atan2(sx - back[0], sz - back[1]);
            return { act: jump > 0 ? 'strike' : t < begin + .1 ? 'idle' : 'train', x: mix(back[0], sx, go), z: mix(back[1], sz, go), y: arc(jump) * 1.05, turn: dir, lean: jump > 0 ? mix(-.35, .3, jump) : .1, fast: 1.2 };
        };
    },
    // A race along a loading bar. The bar gets off to a flying start, and sticks at 99%.
    race(g, s) {
        const long = 5.6, bar = grp(g, 0, .2, 1.25);
        put(bar, rbox(long + .2, .3, .5, .08), flat(0x24424d));
        const fill = put(bar, CUBE, lit(0x7fd34f, .4), 0, .06, 0, [1, .28, .36]), post = grp(g, 2.65, 0, -.55);
        put(post, cyl(.05, .05, 2.5, 8), flat(0xfffaf0), 0, 1.25, 0);
        range(12).forEach(i => put(post, CUBE, flat((i + Math.floor(i / 4)) % 2 ? 0x20202a : 0xffffff), -.18 - (i % 4) * .22, 2.35 - Math.floor(i / 4) * .22, 0, [.22, .22, .04]));
        const dash = range(8).map(i => put(g, CUBE, flat(0xfffaf0), 0, .3 + (i * .37 % 1.7), -1 - (i % 3) * .4, [.7, .035, .035]));
        return (t, hit) => {
            const f = .6 * ramp(.2, 1.1, t) + .37 * ramp(1, 1.9, t) + .03 * ramp(2.55, 2.75, t), w = Math.max(.01, f * long), x = mix(-2.5, 2.1, .3 * ramp(.3, 1.3, t) + .7 * ramp(1, 2.4, t)), go = ramp(.3, .6, t) * (1 - ramp(2.2, 2.4, t));
            fill.scale.x = w;
            fill.position.x = -long / 2 + w / 2;
            dash.forEach((d, i) => { d.position.x = 3 - ((t * (3.2 + i % 3) + i * .8) % 6); d.visible = go > .5 && !s.calm; });
            if (hit(.3))
                s.burst(-2.7, .2, 0, 0xe6cf9a, 10, 3);
            if (hit(2.35)) {
                s.burst(2.3, 1.5, .2, 0x7fd34f, 26, 6);
                s.ring(2.2, 1.2, .3, 0xffffff);
            }
            return t > 2.4 ? { act: 'cheer', x, turn: .4 } : { act: t < .3 ? 'wind' : 'train', x, turn: R - .15, lean: .16 * go, fast: 1 + go * .7 };
        };
    },
    // Envelopes come flying in from every height. It gets in front of each one, and they pile up beside it.
    packets(g, s) {
        const n = 5, env = range(n).map(i => { const e = grp(g); put(e, rbox(.74, .5, .09, .03), flat(0xfff6df)); put(e, new T.ConeGeometry(.27, .22, 3), flat([0xd8433b, 0x3f8fc4, 0x57a65a, 0xf2b632, 0x8d5bc4][i]), 0, .09, .06, [1.25, 1, .1], [Math.PI, 0, 0]); return e; }), lands = range(n).map(i => .55 + i * .45), side = [-1.1, .8, -.5, 1.2, 0], high = [.9, 1.9, .8, 1.7, 2.1];
        return (t, hit) => {
            env.forEach((e, i) => {
                const k = (t - lands[i] + .5) / .5, after = Math.min(1, Math.max(0, (t - lands[i]) / .35)), x = side[i], y = high[i];
                e.visible = k > 0;
                if (k < 1) {
                    e.position.set(mix(x * .3 + 2.4, x, k), mix(2.6, y, k) + arc(k) * .5, mix(5, .95, k));
                    e.rotation.set(t * 9, t * 7, 0);
                }
                else {
                    e.position.set(mix(x, 2.35, after), mix(y, .08 + i * .12, after) + arc(after) * .8, mix(.95, .55, after));
                    e.rotation.set(mix(0, -R, after), 0, after * (.2 * Math.sin(i * 5)));
                }
                if (hit(lands[i]))
                    s.burst(x, y, 1, 0xbfe6ff, 9, 4);
                if (i === n - 1 && hit(lands[i] + .02))
                    s.ring(x, y, 1, 0xffffff);
            });
            const i = lands.findIndex(at => t < at + .16);
            if (i < 0)
                return { act: 'cheer', x: side[n - 1], turn: .4 };
            const before = i ? side[i - 1] : 0, move = ramp(lands[i] - .27, lands[i] - .04, t), jump = (t - lands[i] + .2) / .36;
            return { act: move < .1 ? 'idle' : move < .8 ? 'walk' : 'cover', x: mix(before, side[i], move), y: high[i] > 1.4 ? arc(jump) * .65 : 0, turn: .35, roll: (before - side[i]) * .1 * arc(move), fast: 1.3 };
        };
    },
    // A sled of backups on a rope. It moves one heave at a time.
    haul(g, s) {
        const sled = grp(g), rope = put(g, cyl(.045, .045, 1, 6), flat(0xb98a4a));
        put(sled, rbox(1.7, .14, 1.15, .05), flat(0x8a5a38), 0, .2, 0);
        for (const z of [-.45, .45])
            put(sled, tube([new T.Vector3(-.85, .07, z), new T.Vector3(.7, .07, z), new T.Vector3(1.05, .36, z)], [.07, .07, .07], 12, 7), flat(0x5a4030));
        const load = [[-.4, .62, 0xc9a15f], [.4, .62, 0x8fb0bd], [0, 1.32, 0xd3785a]].map(([x, y, c]) => { const o = grp(sled, x, y, 0); put(o, rbox(.76, .68, .9, .07), flat(c)); put(o, rbox(.46, .3, .04, .02), flat(0xfffaf0), 0, .02, .46); return o; }), heaves = [.35, 1.0, 1.65, 2.25];
        return (t, hit) => {
            const moved = heaves.reduce((d, at) => d + ramp(at, at + .42, t) * .53, 0), i = heaves.findLastIndex(at => t >= at), k = i < 0 ? 0 : arc((t - heaves[i]) / .45), x = -.05 + moved + k * .1;
            sled.position.x = -2.65 + moved;
            load.forEach((o, j) => o.rotation.z = k * .07 * (j + 1));
            heaves.forEach(at => { if (hit(at))
                s.burst(x - .3, .15, .4, 0xe6cf9a, 8, 3); });
            const a = sled.position.x + 1, b = x - .35, up = .6 + s.hover * .8, len = Math.hypot(b - a, up);
            rope.scale.y = len;
            rope.position.set((a + b) / 2, .32 + up / 2, 0);
            rope.rotation.z = Math.atan2(up, b - a) - R;
            if (hit(2.72))
                s.burst(x, 1.6, .3, 0xffe08a, 20, 5);
            return t > 2.72 ? { act: 'cheer', x, turn: .5 } : { act: k > .05 ? 'train' : 'wind', x, turn: R - .1, lean: .1 + k * .24, fast: k > .05 ? .75 : 1 };
        };
    },
    // Low walls, one way through and a dead end that looks better. The arrows light up behind it.
    maze(g, s) {
        const hedge = flat(0x3f8fc4), wall = (x, z, w, d) => put(g, rbox(w, .42, d, .06), hedge, x, .2, z);
        wall(0, -1.75, 5.9, .16);
        wall(-2.05, 1.75, 1.6, .16);
        wall(.75, 1.75, 2.9, .16);
        wall(-1.5, .75, .16, 2);
        wall(0, -.85, .16, 1.8);
        wall(1.45, .75, .16, 2);
        wall(2.95, -.35, .16, 2.8);
        wall(-2.95, -.35, .16, 2.8);
        const flag = grp(g, 2.2, 0, 1.2);
        put(flag, cyl(.04, .04, 1.5, 6), flat(0xfffaf0), 0, .75, 0);
        put(flag, rbox(.62, .4, .04, .02), flat(0xd8433b), .32, 1.3, 0);
        const wrong = [[-2.25, 1.1], [-2.25, -1.05], [-.75, -1.05], [-.75, 1.1], [-.75, 1.35]], right = [[-.75, 1.35], [-.75, 1.1], [.72, 1.1], [.72, -1.05], [2.2, -1.05], [2.2, .75]];
        const marks = [[-2.25, 0, 2], [-1.5, -1.05, 1], [-.75, 0, 0], [0, 1.1, 1], [.72, 0, 2], [1.45, -1.05, 1], [2.2, -.2, 0]].map(([x, z, q], i) => { const off = flat(0x8fa7b0), on = lit(0xffd84d, .7), a = grp(g, x, .05, z); a.rotation.y = [0, R, Math.PI][q]; const parts = [put(a, rbox(.16, .05, .42, .02), off, 0, 0, -.12), put(a, new T.ConeGeometry(.24, .34, 3), off, 0, 0, .2, [1, 1, .3], [R, 0, 0])]; return { parts, off, on, at: [.22, .55, .85, 1.72, 2.02, 2.32, 2.55][i] }; });
        return (t, hit) => {
            for (const m of marks)
                for (const o of m.parts)
                    o.material = t > m.at ? m.on : m.off;
            if (hit(2.72))
                s.burst(2.2, 1.4, 1.1, 0xffe08a, 24, 5);
            if (hit(1.02))
                s.burst(-.75, .4, 1.6, 0xbfe6ff, 7, 3);
            if (t < 1.05)
                return { act: 'train', ...along(wrong, t / 1.05), fast: 1.2 };
            if (t < 1.5)
                return { act: 'no', x: -.75, z: 1.35, turn: 0 };
            if (t < 2.7)
                return { act: 'train', ...along(right, (t - 1.5) / 1.2), fast: 1.3 };
            return { act: 'cheer', x: 2.2, z: .75, turn: -.2 };
        };
    },
    // A running belt that keeps getting faster, with a dial that goes into the red.
    over(g, s) {
        const belt = grp(g);
        belt.rotation.y = -.35;
        put(belt, rbox(3.7, .24, 1.7, .08), flat(0x2f3b48), 0, .12, 0);
        const lines = range(6).map(() => put(belt, CUBE, lit(0xffb02e, .4), 0, .28, 0, [.12, .04, 1.4]));
        const post = grp(belt, 2, 0, -.6);
        put(post, cyl(.07, .09, 2, 8), flat(0x55687a), 0, 1, 0);
        const dial = grp(post, 0, 2.3, 0);
        dial.rotation.y = .3;
        put(dial, cyl(.62, .62, .1, 28), flat(0xfffaf0), 0, 0, 0, 1, [R, 0, 0]);
        range(9).forEach(i => { const a = Math.PI * (1.15 - i / 8 * 1.3); put(dial, CUBE, flat(i > 5 ? 0xd8433b : i > 3 ? 0xf2b632 : 0x57a65a), Math.cos(a) * .47, Math.sin(a) * .47, .07, [.13, .13, .02]); });
        const hand = grp(dial, 0, 0, .09);
        put(hand, CUBE, flat(0x20202a), .2, 0, 0, [.44, .06, .03]);
        const glow = [0xffb02e, 0xff6a00, 0xff3a1a].map(c => { const m = lit(c, .9); m.transparent = true; return { m, o: put(g, new T.TorusGeometry(1.35, .045, 8, 40), m, 0, .1, 0, 1, [R, 0, 0]) }; });
        let run = 0, last = 0;
        return (t, hit) => {
            const heat = ramp(.1, 2.3, t) * (1 - ramp(2.55, 2.75, t));
            run += (t - last) * (1 + heat * 6);
            last = t;
            lines.forEach((l, i) => l.position.x = 1.7 - ((run * .9 + i * .57) % 3.4));
            hand.rotation.z = Math.PI * (1.15 - 1.3 * heat) + (s.calm ? 0 : Math.sin(t * 60) * .05 * heat);
            glow.forEach(({ o, m }, i) => { const k = (run * .55 + i / 3) % 1; o.position.y = .25 + k * 2.4; o.visible = heat > .3 + i * .2; m.opacity = 1 - k; });
            for (const at of [1.2, 1.55, 1.85, 2.1, 2.3])
                if (hit(at))
                    s.burst(-1.2, .4, .5, 0xffb02e, 6, 4);
            if (hit(2.55)) {
                s.burst(0, 1.6, .2, 0xffffff, 30, 6, .2);
                s.ring(0, 1.2, .5, 0xff8a3c);
            }
            return t > 2.6 ? { act: 'cheer', y: .24, turn: .4 } : { act: 'train', y: .24, x: (s.calm ? 0 : Math.sin(t * 7) * .12) + heat * .2, turn: R - .35, lean: heat * .2, fast: .7 + heat * 1.8 };
        };
    },
    // It sits still while the ice creeps up around it, for as long as it can. Then it shakes the lot off.
    cold(g, s) {
        const ice = new T.MeshStandardMaterial({ color: 0xa9e4f5, transparent: true, opacity: .55, roughness: .1 }), pale = M(new T.Color(0xd8f5ff), { roughness: .1 }), block = put(g, rbox(3.1, 1, 2.5, .2), ice), out = 2.3;
        const snow = range(26).map(i => put(g, BALL, pale, 0, 0, 0, .035 + (i % 3) * .014)), shards = range(16).map(i => put(g, new T.OctahedronGeometry(.17 + (i % 4) * .06), i % 2 ? pale : ice)), frost = range(8).map(i => { const a = i / 8 * Math.PI * 2 + .3; return put(g, new T.OctahedronGeometry(.2 + (i % 3) * .1), pale, Math.cos(a) * 2, .15, Math.sin(a) * 1.7); });
        return (t, hit) => {
            const h = .25 + 1.35 * ramp(.1, out - .15, t), free = Math.max(0, t - out);
            block.visible = !free;
            block.scale.y = h;
            block.position.y = h / 2;
            frost.forEach((f, i) => f.scale.setScalar(ramp(i * .16, i * .16 + .7, t)));
            snow.forEach((f, i) => { const k = (t * .5 + i * .377) % 1; f.position.set(Math.sin(i * 7.7) * 2.6 + Math.sin(t * 3 + i) * .15, 3.6 * (1 - k), Math.cos(i * 4.3) * 1.8); f.visible = !free; });
            shards.forEach((o, i) => { const a = i * 2.4, f = free, sp = 2.4 + (i % 5) * .5; o.visible = !!f; o.position.set(Math.cos(a) * (.9 + sp * Math.min(f, .7)), Math.max(.12, .9 + (3 + i % 3) * f - 9 * f * f), Math.sin(a) * (.8 + sp * Math.min(f, .7))); o.rotation.set(f * 7 + i, i, f * 5); });
            if (hit(out))
                s.burst(0, 1, .4, 0xd8f5ff, 34, 7, .16);
            if (free)
                return { act: 'cheer', turn: .5 };
            const shiver = s.calm ? 0 : .02 + .05 * ramp(.5, out, t);
            return { act: t > out - .3 ? 'wind' : 'cover', y: -s.hover * .6 * ramp(0, .3, t), x: Math.sin(t * 70) * shiver, roll: Math.sin(t * 61) * shiver * .8, turn: 1 };
        };
    },
};
export { DRILL_SHOW, BEATS, R, ramp, mix, arc, flat };
