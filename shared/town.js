// The town: one street, with a building for each thing to do there. It is only built the first time somebody visits.
import * as KB from '../rules/index.js';
import { T, V, canvasTex, M, put, grp, BALL, CUBE, cyl, rbox, tube, lathe } from './shapes.js';
export const DOORS = {
    shop: { x: -4.9, z: -2.7, turn: .34, name: 'Shop' }, trainer: { x: -1.7, z: -3.9, turn: .1, name: 'Trainer' },
    hatchery: { x: 1.7, z: -3.9, turn: -.1, name: 'Hatchery' }, archive: { x: 4.9, z: -2.7, turn: -.34, name: 'Archive' },
};
const C = (x) => new T.Color(x);
function sign(g, text, x, y, z) {
    const face = canvasTex(512, 128, (c, w, h) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, w, h); c.fillStyle = '#1d3540'; c.font = '84px "Titan One","Arial Black",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, h / 2 + 5, w - 36); });
    const b = grp(g, x, y, z);
    put(b, rbox(2.3, .66, .14, .06), M(C(0x1d3540), { roughness: .6 }));
    const f = new T.Mesh(new T.PlaneGeometry(2.14, .53), new T.MeshBasicMaterial({ map: face }));
    f.position.z = .09;
    b.add(f);
}
const BUILD = {
    shop(g) {
        const card = M(C(0xc99a5e), { roughness: 1 }), dark = M(C(0x6d4a2a), { roughness: 1 }), tape = M(C(0xe8d3a4), { roughness: .5 }), red = M(C(0xcf3b33)), white = M(C(0xfffaf0));
        put(g, rbox(2.7, 2.5, 2, .06), card, 0, 1.25, 0);
        put(g, CUBE, tape, 0, 2.51, 0, [.3, .03, 2]);
        for (const s of [-1, 1])
            put(g, rbox(1, .07, 2, .03), card, s * 1.7, 2.86, 0, 1, [0, 0, s * .75]);
        put(g, CUBE, dark, 0, .95, 1.0, [2, 1.3, .06]);
        put(g, rbox(2.3, .5, .5, .06), tape, 0, .3, 1.2);
        for (let i = 0; i < 8; i++) {
            const a = grp(g, -1.225 + i * .35, 1.86, 1.36);
            a.rotation.x = .5;
            put(a, CUBE, i % 2 ? white : red, 0, 0, 0, [.35, .06, .95]);
            put(a, cyl(.175, .175, .06, 14), i % 2 ? white : red, 0, 0, .47);
        }
        [0xd8553b, 0x3f8fc4, 0xf2b632, 0x57a65a].forEach((c, i) => put(g, i % 2 ? BALL : CUBE, M(C(c)), -.75 + i * .5, .68, 1.2, i % 2 ? .15 : .25));
        sign(g, DOORS.shop.name, 0, 3.05, .75);
    },
    trainer(g) {
        const wall = M(C(0x3f7fb0), { roughness: .8 }), trim = M(C(0xfffaf0)), roof = M(C(0x274b66), { roughness: .7 }), iron = M(C(0x39424d), { metalness: .5, roughness: .4 }), red = M(C(0xd8433b));
        put(g, rbox(2.6, 2.1, 2, .08), wall, 0, 1.05, 0);
        put(g, rbox(2.9, .24, 2.3, .08), roof, 0, 2.2, 0);
        put(g, rbox(1, 1.45, .1, .06), M(C(0x20303c)), 0, .74, 1);
        for (const s of [-1, 1])
            put(g, cyl(.11, .13, 2.1, 12), trim, s * .72, 1.05, 1.12);
        const bar = grp(g, 0, 3.42, 0);
        put(bar, cyl(.08, .08, 2.3, 12), iron, 0, 0, 0, 1, [0, 0, Math.PI / 2]);
        for (const s of [-1, 1]) {
            put(bar, cyl(.42, .42, .22, 22), red, s * .86, 0, 0, 1, [0, 0, Math.PI / 2]);
            put(bar, cyl(.29, .29, .2, 22), iron, s * 1.08, 0, 0, 1, [0, 0, Math.PI / 2]);
        }
        const aim = grp(g, 1.22, 0, 1.45);
        aim.rotation.y = -.25;
        put(aim, cyl(.05, .05, .9, 8), M(C(0x8a5a38)), 0, .45, 0);
        [[.38, red], [.26, trim], [.13, red]].forEach(([r, m], i) => put(aim, cyl(r, r, .06, 24), m, 0, 1.05, .03 + i * .03, 1, [Math.PI / 2, 0, 0]));
        sign(g, DOORS.trainer.name, 0, 2.66, .95);
    },
    hatchery(g) {
        const shell = M(C(0xffffff), { roughness: .5, map: canvasTex(256, 256, (c, w, h) => { const r = KB.rngFrom(21); c.fillStyle = '#fff3d6'; c.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) {
                c.fillStyle = ['#7fc4b8', '#f2c25a', '#f0a58c'][i % 3];
                c.beginPath();
                c.arc(r() * w, r() * h, 4 + r() * 9, 0, 7);
                c.fill();
            } }) }), straw = [0xd9ad5c, 0xc79a4a].map(c => M(C(c), { roughness: 1 }));
        put(g, lathe([[0, 0], [.95, .25], [1.32, 1.1], [1.08, 2.2], [.55, 3], [0, 3.25]], 30), shell, 0, .1, 0, [1, 1, .85]);
        for (let i = 0; i < 3; i++)
            put(g, new T.TorusGeometry(1.32 - i * .05, .2, 8, 30), straw[i % 2], 0, .16 + i * .2, 0, [1, .88, 1], [Math.PI / 2, 0, i]);
        put(g, cyl(.52, .52, .12, 26), M(C(0x8a5a38)), 0, .95, 1.03, 1, [Math.PI / 2, 0, 0]);
        put(g, cyl(.42, .42, .12, 26), M(C(0xffd98a), { emissive: C(0xffb03a), emissiveIntensity: .45 }), 0, .95, 1.07, 1, [Math.PI / 2, 0, 0]);
        sign(g, DOORS.hatchery.name, 0, 1.98, 1.12);
    },
    archive(g) {
        const steel = M(C(0x6f9a80), { metalness: .25, roughness: .5 }), front = M(C(0x86b396), { metalness: .2, roughness: .5 }), pull = M(C(0xe3e8ea), { metalness: .6, roughness: .3 }), paper = M(C(0xfffaf0)), tabs = [0xf2c25a, 0xd98a72, 0x7fb3d6].map(c => M(C(c)));
        put(g, rbox(2.3, 3.1, 1.9, .06), steel, 0, 1.55, 0);
        for (let i = 0; i < 3; i++) {
            const d = grp(g, 0, .56 + i * .98, i === 1 ? 1.45 : .98);
            put(d, rbox(2.06, .86, .1, .05), front);
            put(d, rbox(.7, .1, .12, .04), pull, 0, -.08, .1);
            put(d, CUBE, paper, 0, .2, .06, [.6, .2, .02]);
            if (i === 1) {
                put(d, CUBE, steel, 0, -.34, -.3, [1.94, .06, .6]);
                for (const s of [-1, 1])
                    put(d, CUBE, steel, s * .97, -.06, -.3, [.04, .6, .6]);
                for (let j = 0; j < 5; j++)
                    put(d, rbox(1.7, .74, .05, .02), tabs[j % 3], (j % 2) * .08, .16, -.1 - j * .1);
            }
        }
        sign(g, DOORS.archive.name, 0, 3.4, .4);
    },
};
export function makeTown(sky) {
    const g = new T.Group(), r = KB.rngFrom(12);
    g.add(sky);
    g.userData.doors = {};
    const grass = new T.Mesh(new T.CircleGeometry(90, 40), M(C(0x7db84a), { roughness: 1 }));
    grass.rotation.x = -Math.PI / 2;
    grass.receiveShadow = true;
    g.add(grass);
    // the street is paved with the keys of old keyboards
    const keys = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#b7a98d'; c.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++)
        for (let x = 0; x < 8; x++) {
            c.fillStyle = ['#efe6d0', '#e6dbc0', '#f4edda'][Math.floor(r() * 3)];
            c.fillRect(x * 64 + 4, y * 64 + 4, 56, 56);
            c.fillStyle = 'rgba(255,255,255,.55)';
            c.fillRect(x * 64 + 10, y * 64 + 8, 44, 40);
            c.fillStyle = 'rgba(80,70,50,.35)';
            c.font = '700 22px sans-serif';
            c.fillText(String.fromCharCode(65 + Math.floor(r() * 26)), x * 64 + 16, y * 64 + 34);
        } }, [5, 5]);
    const street = new T.Mesh(new T.CircleGeometry(9.5, 48), M(C(0xffffff), { map: keys, roughness: .9 }));
    street.rotation.x = -Math.PI / 2;
    street.scale.y = .62;
    street.position.set(0, .02, .4);
    street.receiveShadow = true;
    g.add(street);
    for (const k of Object.keys(DOORS)) {
        const { x, z, turn } = DOORS[k], b = g.userData.doors[k] = grp(g, x, 0, z);
        b.rotation.y = turn;
        b.userData.door = k;
        BUILD[k](b);
    }
    // hedges, lamps and hills behind
    const hedge = [0x4fa34a, 0x3a8c55, 0x6dbb4f].map(c => M(C(c), { roughness: 1 }));
    for (let i = 0; i < 26; i++) {
        const a = Math.PI * (1.04 + i / 25 * .92);
        put(g, BALL, hedge[i % 3], Math.cos(a) * 10.5, .5, Math.sin(a) * 6.6 + .4, [1 + r() * .4, .9 + r() * .7, .9]);
    }
    for (let i = 0; i < 7; i++)
        put(g, BALL, hedge[(i + 1) % 3], -36 + i * 12, -2, -30 - r() * 8, [11, 6 + r() * 4, 6]).castShadow = false;
    const pole = M(C(0x2c4a58)), glow = M(C(0xfff2c8), { emissive: C(0xffd98a), emissiveIntensity: .5 });
    for (const s of [-1, 1]) {
        put(g, tube([V(s * 3.3, 0, -1.7), V(s * 3.3, 1.4, -1.7), V(s * 3.3, 2.5, -1.7)], [.09, .06, .05], 8, 8), pole);
        put(g, BALL, glow, s * 3.3, 2.65, -1.7, .2);
    }
    return g;
}
