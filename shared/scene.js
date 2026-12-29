// The places in the game: the pasture, the town and the arena. Owns the renderer, camera and effects.
import * as KB from '../rules/index.js';
import * as B from './beasts.js';
import { DRILL_SHOW, BEATS } from './drills.js';
import { lesson } from './teach.js';
import { DOORS, makeTown } from './town.js';
const { T, put, grp, rbox, tube, M, hsl, BALL, CUBE, cyl, canvasTex } = B;
const V = (x, y, z) => new T.Vector3(x, y, z), C = (x) => new T.Color(x);
let R, cam, canvas, world, ranch, arena, town = null, sun, hemi, mode = 'ranch', home = 'ranch', inside = null, rig = null, rivalRig = null, coach = null, coachIs = null, bout = null, fx = [], prop = null, onFrame = null, lastW = 0, lastH = 0;
const look = T && V(0, 1, 0), camAt = T && V(0, 3, 9), want = T && { p: V(0, 3, 9), l: V(0, 1, 0) };
let shake = 0, time = 0, job = null, wander = { x: 0, z: 0, tx: 0, tz: 0, wait: 2 }, calm = false, asleep = false;
function sky(top, mid, low) {
    const g = new T.SphereGeometry(90, 24, 16), m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: C(top) }, b: { value: C(mid) }, c: { value: C(low) } },
        vertexShader: 'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float h;uniform vec3 a,b,c;void main(){vec3 k=mix(c,b,smoothstep(-.05,.2,h));gl_FragColor=vec4(mix(k,a,smoothstep(.15,.75,h)),1.);}' });
    return new T.Mesh(g, m);
}
/* ---------- pasture ---------- */
function makeRanch() {
    const g = new T.Group(), r = KB.rngFrom(4);
    g.add(sky(0x2f8fd0, 0x9fdcec, 0xfdf0c4));
    const grass = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#6fae3f'; c.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) {
        c.strokeStyle = ['#5c9b34', '#83c24c', '#93cc58', '#4f8c30'][i % 4];
        c.globalAlpha = .55;
        c.lineWidth = 2;
        const x = r() * w, y = r() * h;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + (r() - .5) * 6, y - 5 - r() * 9);
        c.stroke();
    } }, [16, 16]);
    const geo = new T.PlaneGeometry(150, 150, 70, 70), P = geo.attributes.position;
    for (let i = 0; i < P.count; i++) {
        const x = P.getX(i), y = P.getY(i), d = Math.hypot(x, y);
        P.setZ(i, Math.max(0, d - 10) * .06 * (1 + Math.sin(x * .19) * Math.cos(y * .23)) + Math.max(0, d - 26) * .1);
    }
    geo.computeVertexNormals();
    const ground = new T.Mesh(geo, M(C(0xffffff), { map: grass, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    g.add(ground);
    const dirt = canvasTex(256, 256, (c, w, h) => { const s = c.createRadialGradient(128, 128, 40, 128, 128, 126); s.addColorStop(0, 'rgba(214,176,112,1)'); s.addColorStop(.72, 'rgba(204,164,100,.95)'); s.addColorStop(1, 'rgba(190,160,90,0)'); c.fillStyle = s; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) {
        c.fillStyle = i % 2 ? 'rgba(120,84,44,.25)' : 'rgba(255,235,190,.3)';
        const a = r() * 7, d = r() * 95;
        c.fillRect(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 2 + r() * 4, 2 + r() * 2);
    } });
    const yard = new T.Mesh(new T.CircleGeometry(4.9, 40), new T.MeshStandardMaterial({ map: dirt, transparent: true, roughness: 1, depthWrite: false }));
    yard.rotation.x = -Math.PI / 2;
    yard.position.set(0, .02, .3);
    yard.receiveShadow = true;
    g.add(yard);
    // the barn is one enormous manila folder
    const man = M(C(0xf0bd4f), { roughness: .85, map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) {
            c.fillStyle = i % 2 ? 'rgba(160,110,30,.10)' : 'rgba(255,255,255,.35)';
            c.fillRect(r() * w, r() * h, 10 + r() * 30, 1.5);
        } }) }), paper = M(C(0xfffaf0), { roughness: .95 }), inkM = M(C(0x24424d)), red = M(C(0xd8433b), { roughness: .6 });
    const barn = g.userData.barn = grp(g, -5.6, 0, -7.6);
    barn.rotation.y = .42;
    const back = put(barn, rbox(7.4, 5, .22, .12), man, 0, 2.5, -1.5);
    back.rotation.x = -.12;
    put(barn, rbox(2.6, 1, .22, .12), man, -2.2, 5.05, -1.82, 1, [-.12, 0, 0]);
    for (let i = 0; i < 4; i++)
        put(barn, rbox(6.7, 4.6, .06, .04), paper, (i % 2) * .2 - .1, 2.6 + i * .06, -1.05 + i * .28, 1, [-.08 + i * .03, 0, (i - 1.5) * .012]);
    const front = grp(barn, 0, 0, .8);
    front.rotation.x = .2;
    for (const s of [-1, 1])
        put(front, rbox(2.75, 3.9, .22, .12), man, s * 2.32, 1.95, 0);
    put(front, rbox(2.2, 1.5, .22, .12), man, 0, 3.15, 0);
    put(front, rbox(1.95, 2.4, .1, .06), M(C(0x3a2a20)), 0, 1.2, -.16);
    put(front, rbox(2.5, .8, .06, .05), paper, -2.1, 3.1, .15);
    for (let i = 0; i < 2; i++)
        put(front, CUBE, inkM, -2.1, 3.24 - i * .24, .2, [1.8 - i * .6, .07, .02]);
    put(front, cyl(.42, .42, .06, 28), red, 2.6, 2.9, .15, 1, [Math.PI / 2, 0, 0]);
    // pencil fence
    const wood = [0xf2b632, 0xe2574c, 0x3f8fc4, 0x57a65a].map(c => M(C(c), { roughness: .5 })), tip = M(C(0xf0d6a8)), lead = M(C(0x333340));
    for (let i = 0; i < 30; i++) {
        const a = Math.PI * (.06 + i / 29 * .88) + Math.PI, x = Math.cos(a) * 11.2, z = Math.sin(a) * 9.4 + 1.6;
        if (Math.hypot(x + 5.2, z + 7) < 3.6)
            continue;
        const f = grp(g, x, 0, z);
        f.rotation.z = (r() - .5) * .08;
        put(f, cyl(.13, .13, 1.25, 6), wood[i % 4], 0, .6, 0);
        put(f, cyl(.03, .13, .28, 6), tip, 0, 1.36, 0);
        put(f, cyl(.005, .035, .08, 6), lead, 0, 1.53, 0);
    }
    for (const h of [.45, .95]) {
        const pts = [];
        for (let i = 0; i <= 16; i++) {
            const a = Math.PI * (1.52 + i / 16 * .42);
            pts.push(V(Math.cos(a) * 11.2, h, Math.sin(a) * 9.4 + 1.6));
        }
        put(g, tube(pts, [.05, .05], 40, 6), M(C(0xb98a4a)));
    }
    // directory trees: trunks that branch, folders for leaves
    const bark = M(C(0x8a5a38), { roughness: 1 }), leaf = [0x4fa34a, 0x6dbb4f, 0x3a8c55, 0x97c94e].map(c => M(C(c), { roughness: .8 })), fold = new T.Group();
    put(fold, rbox(.9, .64, .1, .05), leaf[0]);
    const tree = (x, z, s) => {
        const t = grp(g, x, Math.max(0, Math.hypot(x, z) - 10) * .05, z);
        t.scale.setScalar(s);
        put(t, tube([V(0, -.3, 0), V(.08, 1.2, 0), V(-.05, 2.4, .05), V(0, 3.4, 0)], [.36, .22, .17, .08], 12, 8), bark);
        for (let i = 0; i < 26; i++) {
            const a = r() * 6.28, h = 1.9 + r() * 2.6, d = (1.7 - Math.abs(h - 3.1) * .75) * (.55 + r() * .5), lf = grp(t, Math.cos(a) * d, h, Math.sin(a) * d);
            lf.rotation.set((r() - .5) * .8, -a + Math.PI / 2, (r() - .5) * .5);
            const m = leaf[Math.floor(r() * 4)];
            put(lf, rbox(1, .7, .1, .05), m);
            put(lf, rbox(.38, .16, .1, .04), m, -.28, .4, 0);
        }
        return t;
    };
    tree(6.6, -6.2, 1.15);
    tree(9.6, -2.6, .9);
    tree(-11.4, -3.6, 1);
    tree(1.6, -13, 1.5);
    tree(13.5, -11, 1.6);
    tree(-15, -13, 1.7);
    // odds and ends: recycling bin, mailbox, floppy stepping stones
    const bin = grp(g, 6.5, 0, -5.4);
    put(bin, cyl(.62, .46, 1.15, 18), M(C(0x7fa6b5), { metalness: .3, roughness: .45 }), 0, .58, 0);
    put(bin, new T.TorusGeometry(.62, .06, 8, 28), M(C(0x5c8494), { metalness: .4, roughness: .4 }), 0, 1.15, 0, 1, [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 4; i++)
        put(bin, new T.IcosahedronGeometry(.26, 0), paper, Math.cos(i * 1.7) * .26, 1.18 + (i % 2) * .14, Math.sin(i * 1.7) * .26);
    const post = grp(g, -3.9, 0, -2.9);
    post.rotation.y = .5;
    put(post, cyl(.07, .08, 1.2, 8), bark, 0, .6, 0);
    put(post, rbox(.62, .46, .9, .16), M(C(0x3f8fc4)), 0, 1.35, 0);
    put(post, rbox(.07, .42, .12, .03), red, .36, 1.62, -.1);
    const fl = canvasTex(128, 128, (c, w) => { c.fillStyle = '#35506b'; c.fillRect(0, 0, w, w); c.fillStyle = '#cdd6dd'; c.fillRect(30, 0, 68, 44); c.fillStyle = '#35506b'; c.fillRect(74, 8, 14, 28); c.fillStyle = '#f7f1df'; c.fillRect(20, 62, 88, 66); c.fillStyle = '#c96a5a'; for (let i = 0; i < 4; i++)
        c.fillRect(28, 74 + i * 13, 72, 3); });
    for (let i = 0; i < 5; i++) {
        const m = put(g, new T.BoxGeometry(.85, .08, .85), M(C(0xffffff), { map: fl, roughness: .5 }), 5.6 + i * .55, .04, 1 + i * 1.15, 1, [0, r() * .8, 0]);
        m.castShadow = false;
    }
    for (let i = 0; i < 70; i++) {
        const a = r() * 6.28, d = 5.6 + r() * 9, x = Math.cos(a) * d, z = Math.sin(a) * d * .8;
        const f = grp(g, x, Math.max(0, Math.hypot(x, z) - 10) * .06, z), col = M(C([0xffffff, 0xffd84d, 0xff8aa0, 0x9ed1ff][i % 4]));
        const st = put(f, cyl(.018, .018, .28, 4), leaf[0], 0, .14, 0);
        st.castShadow = false;
        for (const [u, v] of [[0, .09], [.09, 0], [-.09, 0], [0, -.09], [0, 0]]) {
            const q = put(f, CUBE, u || v ? col : leaf[3], u, .3 + v, 0, .085);
            q.castShadow = false;
        }
    }
    // cloud storage
    g.userData.clouds = [];
    const cm = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xbcd8e6, emissiveIntensity: .35, fog: false });
    for (let i = 0; i < 7; i++) {
        const c = grp(g, -46 + i * 15 + r() * 6, 15 + r() * 12, -48 - r() * 14);
        for (let j = 0; j < 5; j++)
            put(c, BALL, cm, (j - 2) * 2.3, [0, 1.1, 1.7, .8, 0][j], 0, [2.4, [1.5, 2.2, 2.6, 2, 1.4][j], 1.6]).castShadow = false;
        put(c, rbox(12, 2, 2.4, .9), cm, 0, -.9, 0).castShadow = false;
        g.userData.clouds.push(c);
    }
    return g;
}
/* ---------- buildings ----------
   What a keeper has built. Each one grows with its level, from 1 to 3. */
const PLOTS = { shed: [0, -6.7, .1], yard: [-3.5, -3, .5], hall: [2.6, -6.4, -.15], pond: [3.1, -2.7, -.1], nursery: [4.5, -5, -.35], statue: [-1.9, -4.8, .2], pool: [.6, -4.6, 0], ring: [5.4, -8.9, -.3], frame: [.4, -9.4, .15] };
const RAISE = {
    shed(g, n) {
        const shell = M(C(0x46627f), { roughness: .5 }), trim = M(C(0xcdd6dd), { metalness: .3, roughness: .4 }), glow = M(C(0x7f9cf0), { emissive: C(0x5a78e0), emissiveIntensity: .5 }), w = 1.9 + n * .3;
        put(g, rbox(w, .16, 1.7, .07), trim, 0, .08, 0);
        put(g, rbox(w, 1.6, .14, .07), shell, 0, .84, -.74, 1, [.12, 0, 0]);
        put(g, rbox(w, .14, 1.9, .06), shell, 0, 1.68, .02, 1, [.24, 0, 0]);
        for (const s of [-1, 1])
            put(g, rbox(.12, 1.5, .12, .04), trim, s * (w / 2 - .12), .8, .68);
        put(g, rbox(w - .5, .24, 1, .1), M(C(0xf2d684), { roughness: 1 }), 0, .26, .05);
        put(g, BALL, M(C(0xfffaf0)), -w * .22, .44, -.2, [.34, .15, .26]);
        const moon = put(g, new T.TorusGeometry(.24, .08, 8, 20, 4), glow, 0, 2.15, .1);
        moon.rotation.z = .9;
        for (let i = 0; i < n; i++)
            put(g, BALL, glow, (i - (n - 1) / 2) * .26, 1.44, .92, .07);
    },
    yard(g, n) {
        const cols = [0xd8553b, 0x3f8fc4, 0x57a65a];
        for (let i = 0; i < n; i++)
            put(g, rbox(2 - i * .16, .16, 1.4 - i * .1, .06), M(C(cols[i]), { roughness: 1 }), i * .06, .1 + i * .17, 0, 1, [0, i * .16, 0]);
        const m = grp(g, .1, .02 + n * .17, .1), pale = M(C(0xfffaf0), { roughness: .35 });
        put(m, BALL, pale, 0, .1, 0, [.26, .2, .4]);
        put(m, CUBE, M(C(0x24424d)), 0, .29, .16, [.03, .03, .2]);
        put(m, tube([V(0, .12, .36), V(.2, .05, .7), V(.7, -.1, .75)], [.03, .03, .03], 14, 6), M(C(0x24424d)));
    },
    hall(g, n) {
        const wood = M(C(0x9a6a3e), { roughness: .9 }), cover = M(C(0x8d5bc4), { roughness: .6 }), page = M(C(0xfffaf0), { roughness: .95 }), books = [0xd8433b, 0x3f8fc4, 0xf2b632, 0x57a65a].map(c => M(C(c))), r = KB.rngFrom(3);
        put(g, rbox(2.3, .14, 1.3, .05), wood, 0, .07, 0);
        for (const s of [-1, 1])
            put(g, rbox(.14, 1.7, 1.2, .04), wood, s * 1.05, .9, 0);
        put(g, rbox(2.1, 1.7, .1, .04), wood, 0, .9, -.5);
        for (let f = 0; f < 3; f++) {
            put(g, rbox(2.1, .08, .9, .03), wood, 0, .16 + f * .54, -.05);
            if (f < n)
                for (let x = -.88; x < .85;) {
                    const w = .1 + r() * .1, h = .3 + r() * .14;
                    put(g, rbox(w, h, .5, .02), books[Math.floor(r() * 4)], x + w / 2, .2 + f * .54 + h / 2, 0);
                    x += w + .015;
                }
        }
        for (const s of [-1, 1]) {
            put(g, rbox(1.5, .09, 1.6, .04), cover, s * .64, 2.1, 0, 1, [0, 0, -s * .5]);
            put(g, rbox(1.4, .1, 1.5, .04), page, s * .62, 2.02, 0, 1, [0, 0, -s * .5]);
        }
    },
    pond(g, n) {
        const w = 1.7 + n * .35, d = 1.1 + n * .25;
        put(g, rbox(w + .3, .24, d + .3, .1), M(C(0x35404c), { roughness: .5 }), 0, .1, 0);
        put(g, rbox(w, .06, d, .03), new T.MeshStandardMaterial({ color: 0x1b6f9c, roughness: .06, metalness: .25, emissive: 0x0f5f8c, emissiveIntensity: .45 }), 0, .22, 0);
        const logo = put(g, rbox(.42, .05, .24, .02), M(C(0xffe08a), { emissive: C(0xffc83a), emissiveIntensity: .5 }), 0, .28, 0);
        logo.castShadow = false;
        g.userData.drift = { o: logo, x: w / 2 - .26, z: d / 2 - .17 };
        const pad = M(C(0x4fa34a)), pink = M(C(0xff8aa0));
        for (let i = 0; i < n + 1; i++) {
            const x = Math.cos(i * 2.2 + .5) * w * .36, z = Math.sin(i * 2.2 + .5) * d * .33;
            put(g, cyl(.17, .17, .03, 14), pad, x, .27, z);
            if (i < n)
                put(g, new T.OctahedronGeometry(.09), pink, x, .34, z);
        }
        for (let i = 0; i < 2 + n; i++) {
            const x = -w / 2 - .22 + (i % 2) * .1, z = -d / 2 + i * .26;
            put(g, cyl(.025, .03, .8 + (i % 3) * .2, 6), pad, x, .45, z);
            put(g, cyl(.05, .05, .22, 8), M(C(0x8a5a38)), x, .86 + (i % 3) * .1, z);
        }
    },
    frame(g) {
        const cols = [0xd8553b, 0xf2b632, 0x3f8fc4, 0x57a65a].map(c => M(C(c), { flatShading: true }));
        g.scale.setScalar(1.25);
        [[0, 0, 4], [-1.1, 0, 3], [1.1, 0, 2], [.1, -.9, 1]].forEach(([x, z, h], i) => { for (let y = 0; y < h; y++)
            put(g, new T.CylinderGeometry(.52, .68, .92, 6), cols[(i + y) % 4], x, .46 + y * .92, z, 1, [0, y * .5 + i, 0]); });
        put(g, cyl(.04, .04, 1, 6), M(C(0xfffaf0)), 0, 4.1, 0);
        put(g, rbox(.6, .36, .04, .01), M(C(0xd8433b)), .32, 4.4, 0);
    },
    ring(g) {
        const rope = [0xd8433b, 0xfffaf0, 0x3f8fc4].map(c => M(C(c), { roughness: .6 }));
        g.scale.setScalar(1.15);
        put(g, rbox(3.2, .6, 3, .08), M(C(0x35506b)), 0, .3, 0);
        put(g, rbox(3, .06, 2.8, .03), M(C(0xf2e6c8), { roughness: 1 }), 0, .62, 0);
        for (const x of [-1.4, 1.4])
            for (const z of [-1.3, 1.3]) {
                put(g, cyl(.09, .09, 1.7, 10), M(C(x * z > 0 ? 0xd8433b : 0x3f8fc4)), x, 1.4, z);
                put(g, BALL, M(C(0xf0b93a)), x, 2.3, z, .13);
            }
        rope.forEach((m, i) => { const y = 1.1 + i * .38; for (const z of [-1.3, 1.3])
            put(g, cyl(.035, .035, 2.8, 6), m, 0, y, z, 1, [0, 0, Math.PI / 2]); for (const x of [-1.4, 1.4])
            put(g, cyl(.035, .035, 2.6, 6), m, x, y, 0, 1, [Math.PI / 2, 0, 0]); });
    },
    pool(g) {
        const tile = M(C(0xdfeef2), { roughness: .4 });
        put(g, cyl(1.5, 1.6, .34, 32), tile, 0, .14, 0, [1, 1, .72]);
        put(g, cyl(1.32, 1.32, .05, 32), new T.MeshStandardMaterial({ color: 0x1a7fc0, roughness: .04, metalness: .2, emissive: 0x0b5f9c, emissiveIntensity: .35 }), 0, .31, 0, [1, 1, .7]);
        for (const s of [-1, 1])
            put(g, tube([V(s * .16, .2, .1), V(s * .16, .95, 0), V(s * .16, .95, .3), V(s * .16, .3, .42)], [.035, .035, .035, .035], 18, 7), M(C(0xc9cdd8), { metalness: .7, roughness: .25 }), -1.05, 0, .1, 1, [0, .6, 0]);
        const duck = grp(g, .5, .38, .1);
        put(duck, BALL, M(C(0xffd84d)), 0, .04, 0, [.2, .14, .15]);
        put(duck, BALL, M(C(0xffd84d)), .12, .2, 0, .1);
        put(duck, new T.ConeGeometry(.04, .1, 6), M(C(0xf2812b)), .23, .19, 0, 1, [0, 0, -Math.PI / 2]);
    },
    nursery(g, n) {
        const box = M(C(0x2f3b48), { roughness: .5 }), vent = M(C(0x55687a), { metalness: .3, roughness: .4 }), nest = M(C(0xc79a55), { roughness: 1 }), on = M(C(0x7fd34f), { emissive: C(0x7fd34f), emissiveIntensity: .8 }), warm = M(C(0xff9a3a), { emissive: C(0xff7a1a), emissiveIntensity: .7 });
        for (let i = 0; i < n; i++) {
            put(g, rbox(1.4, .46, 1.1, .06), box, 0, .25 + i * .48, 0);
            for (let j = 0; j < 4; j++)
                put(g, CUBE, vent, -.3 + j * .16, .25 + i * .48, .56, [.09, .24, .03]);
            put(g, BALL, on, .42, .32 + i * .48, .56, .05);
            put(g, BALL, warm, .56, .32 + i * .48, .56, .05);
        }
        const top = grp(g, 0, n * .48 + .06, 0);
        for (let i = 0; i < 3; i++)
            put(top, new T.TorusGeometry(.5 - i * .03, .1, 7, 18), nest, 0, .04 + i * .09, 0, 1, [Math.PI / 2, 0, i]);
        for (let i = 0; i < n; i++)
            put(top, BALL, M(C([0xfffaf0, 0xbfe3ea, 0xffd9b0][i]), { roughness: .5 }), Math.cos(i * 2.1) * (n > 1 ? .2 : 0), .26, Math.sin(i * 2.1) * (n > 1 ? .2 : 0), [.18, .25, .18]);
    },
};
// A golden cup on a floppy-disk plinth, for the first root champion, with a star for each one since
function statue(g, wins) {
    const gold = M(C(0xf0b93a), { metalness: .7, roughness: .25 }), dark = M(C(0x24424d));
    put(g, rbox(1.1, .5, 1.1, .08), dark, 0, .25, 0);
    put(g, rbox(.7, .16, .06, .02), M(C(0xfffaf0)), 0, .28, .56);
    put(g, cyl(.3, .38, .12, 20), gold, 0, .56, 0);
    put(g, cyl(.08, .12, .4, 12), gold, 0, .8, 0);
    put(g, cyl(.46, .2, .6, 22), gold, 0, 1.26, 0);
    for (const s of [-1, 1])
        put(g, new T.TorusGeometry(.2, .05, 8, 18), gold, s * .48, 1.3, 0);
    for (let i = 1; i < Math.min(wins, 6); i++)
        put(g, new T.OctahedronGeometry(.09), gold, (i - 3) * .22, 1.75, 0);
}
let works = null, worksKey = '';
function setRanch(r, champion) {
    const key = JSON.stringify([r, champion]);
    if (key === worksKey)
        return;
    worksKey = key;
    if (works) {
        ranch.remove(works);
        works.traverse(o => { const m = o; if (!m.isMesh)
            return; if (m.geometry !== BALL && m.geometry !== CUBE)
            m.geometry.dispose(); m.material.dispose(); });
    }
    works = new T.Group();
    ranch.add(works);
    works.userData.at = {};
    const plot = (k) => { const [x, z, turn] = PLOTS[k], g = grp(works, x, 0, z); g.rotation.y = turn; works.userData.at[k] = g; return g; };
    for (const k of KB.BUILDING_KEYS) {
        const n = KB.levelOf(r, k);
        if (n && k !== 'barn')
            RAISE[k](plot(k), n);
    }
    ranch.userData.barn.scale.setScalar(1 + .16 * KB.levelOf(r, 'barn'));
    if (champion)
        statue(plot('statue'), champion);
}
function showBuilding(k) { const [x, z] = k === 'barn' ? [-4.4, -5] : PLOTS[k]; burst(x, 1, z, 0xffe08a, 26, 6, .18); if (rig)
    react('cheer', 1.4); }
/* ---------- arena ---------- */
function makeArena() {
    const g = new T.Group(), r = KB.rngFrom(9);
    g.add(sky(0x151335, 0x4a2a66, 0xf08a5d));
    const floor = canvasTex(1024, 512, (c, w, h) => { c.fillStyle = '#d9bd8c'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) {
        c.fillStyle = i % 2 ? 'rgba(120,80,40,.13)' : 'rgba(255,240,205,.22)';
        c.fillRect(r() * w, r() * h, 3 + r() * 14, 2 + r() * 3);
    } c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 7; c.strokeRect(26, 26, w - 52, h - 52); c.beginPath(); c.moveTo(w / 2, 26); c.lineTo(w / 2, h - 26); c.stroke(); c.beginPath(); c.arc(w / 2, h / 2, 96, 0, 7); c.stroke(); c.lineWidth = 3; for (let i = 1; i < 10; i++) {
        const x = w * i / 10;
        c.beginPath();
        c.moveTo(x, h - 26);
        c.lineTo(x, h - 58);
        c.moveTo(x, 26);
        c.lineTo(x, 58);
        c.stroke();
    } });
    const base = new T.Mesh(new T.CircleGeometry(60, 40), M(C(0x3b2748), { roughness: 1 }));
    base.rotation.x = -Math.PI / 2;
    base.position.y = -.62;
    base.receiveShadow = true;
    g.add(base);
    put(g, rbox(23, 1, 10.4, .3), M(C(0x8a5f78)), 0, -.72, 0);
    const top = new T.Mesh(new T.PlaneGeometry(22.2, 9.6), M(C(0xffffff), { map: floor, roughness: .95 }));
    top.rotation.x = -Math.PI / 2;
    top.position.y = .03;
    top.receiveShadow = true;
    g.add(top);
    // stands full of cursors, folders and nobodies
    const tier = M(C(0x6b3f63), { roughness: 1 }), n = 330, body = new T.InstancedMesh(new T.SphereGeometry(.34, 10, 8), new T.MeshStandardMaterial({ roughness: .9 }), n), eyesI = new T.InstancedMesh(new T.SphereGeometry(.07, 6, 6), new T.MeshBasicMaterial({ color: 0xffffff }), n * 2), o = new T.Object3D();
    let k = 0;
    const seats = [];
    for (let t = 0; t < 5; t++) {
        const rad = 15.6 + t * 1.7, y = .35 + t * 1.12, wall = new T.Mesh(new T.CylinderGeometry(rad, rad, 1.3, 64, 1, true), new T.MeshStandardMaterial({ color: C(t % 2 ? 0x7a4668 : 0x693c60).convertSRGBToLinear(), side: T.BackSide, roughness: 1 }));
        wall.position.set(0, y - .65, 1.2);
        g.add(wall);
        const step = new T.Mesh(new T.RingGeometry(rad, rad + 1.75, 64, 1, 0, Math.PI), tier);
        step.rotation.x = -Math.PI / 2;
        step.position.set(0, y, 1.2);
        step.receiveShadow = true;
        g.add(step);
        const per = n / 5;
        for (let i = 0; i < per; i++) {
            const a = Math.PI * (.62 + (i + r() * .5) / per * .76), d = 16.4 + t * 1.7, x = Math.sin(a) * d * 1, z = Math.cos(a) * d + 1.2;
            seats.push([x, .75 + t * 1.12, z, .8 + r() * .5, r() * 6, a]);
            body.setColorAt(k, hsl(r() * 360, .5, .62));
            k++;
        }
    }
    g.add(body);
    g.add(eyesI);
    g.userData.crowd = (tm, hype) => { seats.forEach((s, i) => { const h = Math.abs(Math.sin(tm * (3 + hype * 6) + s[4])) * (.05 + hype * .55); o.position.set(s[0], s[1] + h, s[2]); o.scale.set(s[3], s[3] * 1.15, s[3]); o.rotation.set(0, s[5] + Math.PI, 0); o.updateMatrix(); body.setMatrixAt(i, o.matrix); const m = o.matrix; for (const e of [0, 1]) {
        const v = V(e ? .12 : -.12, .1, .3).applyMatrix4(m);
        const q = new T.Matrix4().makeTranslation(v.x, v.y, v.z);
        eyesI.setMatrixAt(i * 2 + e, q);
    } }); body.instanceMatrix.needsUpdate = eyesI.instanceMatrix.needsUpdate = true; };
    g.userData.crowd(0, 0);
    // banners, posts and lamps
    const lamp = new T.MeshBasicMaterial({ color: 0xfff2c8 }), pole = M(C(0x2c2140));
    for (const s of [-1, 1])
        for (const z of [-4.4]) {
            const p = grp(g, s * 11.8, -.5, z);
            put(p, cyl(.14, .2, 8.4, 10), pole, 0, 4.2, 0);
            put(p, rbox(2.4, 1.2, .3, .1), pole, -s * .3, 8.4, .1, 1, [.35, 0, 0]);
            for (let i = 0; i < 6; i++)
                put(p, BALL, lamp, -s * .3 - .8 + (i % 3) * .8, 8.15 + Math.floor(i / 3) * .5, .34, .2).castShadow = false;
        }
    g.userData.banners = [];
    for (let i = -2; i <= 2; i++) {
        const m = M(C(0xe5533d), { side: T.DoubleSide, emissive: C(0x401010), emissiveIntensity: .4 }), b = put(g, new T.PlaneGeometry(1.8, 3.2, 1, 6), m, i * 5.2, 7.6 - Math.abs(i) * .35, -13.6 + Math.abs(i) * 1.1);
        g.userData.banners.push(m);
        put(b, CUBE, M(C(0xffd884)), 0, .3, .03, [.75, .55, .04]);
        put(b, CUBE, M(C(0xffd884)), -.2, .64, .03, [.34, .16, .04]);
    }
    // a firewall at each end, where the rules stop anyone backing off. It glows while someone has their back to it.
    g.userData.walls = [-1, 1].map(s => {
        const w = grp(g, s * 10, 0, 0), brick = [0xc8452f, 0xe0673a, 0xf08c3c].map(c => M(C(c), { roughness: .8, emissive: C(0xff7a1a), emissiveIntensity: 0 }));
        for (let row = 0; row < 4; row++)
            for (let i = 0; i < 9; i++)
                put(w, rbox(.42, .36, .98, .05), brick[(i * 2 + row) % 3], 0, .22 + row * .39, (i - 4) * 1.03 + (row % 2 ? .25 : -.25));
        put(w, rbox(.56, .14, 9.8, .05), M(C(0x2c2140)), 0, 1.74, 0);
        return { g: w, brick, heat: 0 };
    });
    g.visible = false;
    return g;
}
const RANK_HUES = [0x5aa04a, 0x3f8fc4, 0x8d5bc4, 0xe08a2e, 0xd8433b, 0x24242e];
/* ---------- props for the other weeks ---------- */
const PROPS = {
    rest() { return { sleep: 1 }; },
    lesson(g) { const d = grp(g, 0, 0, 1.9); put(d, cyl(.1, .14, 1, 8), M(C(0x8a5a38)), 0, .5, 0); put(d, rbox(.9, 1, .5, .18), M(C(0xf0bd4f)), 0, 1.3, 0); put(d, cyl(.26, .26, .06, 24), M(C(0xd8433b)), 0, 1.3, -.27, 1, [Math.PI / 2, 0, 0]); return { hit: 1, up: (t, h) => d.rotation.x = h * .5 }; },
    explore(g) {
        const f = [0xf2c25a, 0x7fb3d6, 0xd98a72].map(c => M(C(c))), lids = [];
        for (let i = 0; i < 7; i++) {
            const a = i / 7 * 6.283, o = grp(g, Math.cos(a) * 3.2, 0, Math.sin(a) * 3.2);
            o.rotation.y = -a;
            put(o, rbox(.12, .8, 1.1, .05), f[i % 3], -.1, .42, 0);
            put(o, rbox(.12, .16, .4, .04), f[i % 3], -.1, .88, -.28);
            lids.push(put(o, rbox(.1, .7, 1.1, .05), f[i % 3], .1, .36, 0));
        }
        const star = put(g, new T.OctahedronGeometry(.24), M(C(0xffe08a), { emissive: C(0xffc83a), emissiveIntensity: .7 }), 0, -1, 0);
        return { run: .9, up: t => { lids.forEach((l, i) => { l.rotation.z = -.15 - Math.max(0, Math.sin(t * 1.7 - i * .9)) * .6; }); if (t > 1.4)
                star.position.set(0, .5 + (t - 1.4) * 1.8, 0); star.rotation.y = t * 5; } };
    },
    eat(g) { put(g, cyl(.5, .34, .24, 20), M(C(0xd8433b)), 0, .12, 1.35); for (let i = 0; i < 9; i++)
        put(g, rbox(.17, .17, .17, .03), M(hsl(i * 47, .65, .6)), Math.cos(i * 2.4) * .24, .28 + (i % 3) * .07, 1.35 + Math.sin(i * 2.4) * .24); return { eat: 1 }; },
};
/* ---------- effects ---------- */
function burst(x, y, z, color, n = 10, sp = 4, size = .13) {
    const m = new T.MeshBasicMaterial({ color, transparent: true });
    for (let i = 0; i < n; i++) {
        const o = new T.Mesh(CUBE, m);
        o.scale.setScalar(size * (.5 + Math.random()));
        o.position.set(x, y, z);
        world.add(o);
        const a = Math.random() * 6.28, u = Math.random() * 2 - .6;
        fx.push({ o, v: V(Math.cos(a) * sp, u * sp, Math.sin(a) * sp * .7), life: .5, max: .5, spin: 1, m: i ? null : m });
    }
}
function shot(from, to, color, big, kind) { const g = new T.Group(), m = new T.MeshBasicMaterial({ color }), w = new T.MeshBasicMaterial({ color: 0xffffff }); const a = new T.Mesh(kind === 'F' ? new T.IcosahedronGeometry(1, 0) : new T.TorusGeometry(.8, .3, 8, 18), m), c = new T.Mesh(BALL, w); c.scale.setScalar(.45); g.add(a, c); g.scale.setScalar(big ? .5 : .26); g.position.copy(from); world.add(g); fx.push({ o: g, life: .2, max: .2, spin: 14, shot: { from: from.clone(), to: to.clone() } }); }
function ringFx(x, y, z, color) { const m = new T.MeshBasicMaterial({ color, transparent: true, side: T.DoubleSide }), o = new T.Mesh(new T.RingGeometry(.8, 1, 32), m); o.position.set(x, y, z); world.add(o); fx.push({ o, life: .35, max: .35, grow: 6, m }); }
function stepFx(dt) { fx = fx.filter(f => { f.life -= dt; const k = 1 - f.life / f.max; if (f.life <= 0) {
    world.remove(f.o);
    return false;
} if (f.shot) {
    f.o.position.lerpVectors(f.shot.from, f.shot.to, k);
    f.o.position.y += Math.sin(k * 3.14) * .5;
} if (f.v) {
    f.v.y -= 11 * dt;
    f.o.position.addScaledVector(f.v, dt);
} if (f.spin) {
    f.o.rotation.x += dt * f.spin * 6;
    f.o.rotation.y += dt * f.spin * 5;
} if (f.grow)
    f.o.scale.setScalar(1 + k * f.grow * .4); if (f.m)
    f.m.opacity = 1 - k * k; return true; }); }
/* ---------- running it ---------- */
const worldX = (f) => f.x * (cam.aspect < .8 ? .085 : .165) + (f.i ? .55 : -.55); // tall phone screens stand the fighters closer together
function init(cv) {
    canvas = cv;
    R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
    R.outputEncoding = T.sRGBEncoding;
    R.shadowMap.enabled = true;
    R.shadowMap.type = T.PCFSoftShadowMap;
    world = new T.Scene();
    cam = new T.PerspectiveCamera(38, 1, .1, 200);
    hemi = new T.HemisphereLight(0xffffff, 0x6b7a50, .75);
    world.add(hemi);
    sun = new T.DirectionalLight(0xfff0d0, 1.0);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1536, 1536);
    Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 12, bottom: -10, near: 1, far: 50 });
    sun.shadow.bias = -.0006;
    sun.shadow.normalBias = .03;
    world.add(sun, sun.target);
    ranch = makeRanch();
    arena = makeArena();
    world.add(ranch, arena);
    calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    go('ranch');
    let last = performance.now();
    const loop = (n) => { const dt = Math.min(.05, (n - last) / 1000); last = n; if (!Stage.paused)
        tick(dt); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
}
function go(m) {
    if (m === 'town' && !town) {
        town = makeTown(sky(0x2f8fd0, 0x9fdcec, 0xfdf0c4));
        world.add(town);
    }
    mode = m;
    ranch.visible = m === 'ranch';
    arena.visible = m === 'arena';
    if (town)
        town.visible = m === 'town';
    world.fog = m === 'arena' ? new T.Fog(0x4a2a66, 60, 160) : new T.Fog(0xcdebe6, 30, 85);
    hemi.color.set(m === 'arena' ? 0xe4d4ff : 0xffffff);
    hemi.groundColor.set(m === 'arena' ? 0x6b4640 : 0x78904e);
    hemi.intensity = m === 'arena' ? .68 : .72;
    sun.color.set(m === 'arena' ? 0xffe0b8 : 0xfff0d0);
    sun.position.set(m === 'arena' ? 3 : 7, m === 'arena' ? 13 : 12, 9);
}
// Where the player is when nobody is fighting. In town that can be at one of the doors. The creature comes along.
function visit(place, page = '', rank = 0) {
    const door = page in DOORS ? page : null, moved = place !== home;
    if (!moved && door === inside)
        return;
    home = place;
    inside = door;
    if (bout)
        return;
    if (moved) {
        go(place);
        if (place === 'arena')
            hue(rank);
    }
    if (rig && !job) {
        const [x, z] = beside();
        if (moved) {
            rig.root.position.set(0, 0, .4);
            rig.root.rotation.y = .15;
        }
        wander = { x: 0, z: .4, tx: moved && !door ? 0 : x, tz: moved && !door ? .4 : z, wait: 3 };
    }
    coachIn();
    if (moved) {
        tick(0);
        Stage.snapCam();
    }
}
// The trainer stands by the door of their hall while you are at it. Their body is made the first time you call.
function coachIn() {
    const here = mode === 'town' && inside === 'trainer';
    if (here && !coach && coachIs) {
        coach = B.build(coachIs);
        world.add(coach.root);
    }
    if (coach) {
        coach.root.visible = here;
        coach.root.position.set(DOORS.trainer.x - .95, 0, DOORS.trainer.z + 2);
        coach.root.rotation.set(0, .5, 0);
        B.setAct(coach, 'idle');
    }
}
const beside = () => inside ? [DOORS[inside].x * .92 + 1.95, DOORS[inside].z + 2] : [0, .4]; // where it waits while you are at a door
const hue = (rank) => arena.userData.banners.forEach((m) => m.color.set(RANK_HUES[rank]).convertSRGBToLinear());
// The door under a point on the screen, if there is one.
function doorAt(x, y) {
    if (mode !== 'town' || !town)
        return null;
    cam.updateMatrixWorld();
    town.updateMatrixWorld();
    const b = canvas.getBoundingClientRect(), ray = new T.Raycaster();
    ray.setFromCamera(new T.Vector2((x - b.left) / b.width * 2 - 1, 1 - (y - b.top) / b.height * 2), cam);
    let o = ray.intersectObjects(Object.values(town.userData.doors), true)[0]?.object ?? null;
    while (o && !o.userData.door)
        o = o.parent;
    return o?.userData.door ?? null;
}
function setBeast(b) { if (rig)
    B.dispose(rig); rig = null; clearProp(); if (b) {
    rig = B.build(b);
    world.add(rig.root);
    wander = { x: 0, z: .4, tx: 0, tz: .4, wait: 2 };
} }
function clearProp() { if (prop) {
    world.remove(prop.g);
    prop.g.traverse(o => { const m = o; if (m.isMesh && m.geometry !== BALL && m.geometry !== CUBE)
        m.geometry.dispose(); });
    prop = null;
} }
const isDrill = (k) => k in DRILL_SHOW;
const YARD = { x: 0, z: 0 }, LESSON = { x: DOORS.trainer.x + .5, z: DOORS.trainer.z + 5 }; // the middle of what is going on: in the yard, or in front of the trainer's hall
function perform(kind, secs, move) {
    return new Promise(res => {
        clearProp();
        const g = new T.Group(), at = kind === 'study' ? LESSON : YARD;
        g.position.set(at.x, 0, at.z);
        world.add(g);
        const sparks = { calm, hover: rig.hover, burst: (x, y, z, ...a) => burst(at.x + x, y, at.z + z, ...a), ring: (x, y, z, c) => ringFx(at.x + x, y, at.z + z, c),
            shot: (x, y, z, tx, ty, tz, c, big, how) => shot(V(at.x + x, y, at.z + z), V(at.x + tx, ty, at.z + tz), c, big, how) };
        prop = Object.assign({ kind, g, t: 0, h: 0, secs }, isDrill(kind) ? { routine: DRILL_SHOW[kind](g, sparks) } : kind === 'study' ? { room: 2.35 + move.band * .25, routine: lesson(g, sparks, move, { own: rig.pal.accent, coach: (coach || rig).pal.accent }) } : PROPS[kind](g));
        wander.x = wander.z = wander.tx = wander.tz = 0;
        job = { left: secs, end: () => { clearProp(); job = null; coachIn(); B.setAct(rig, 'idle'); rig.root.position.y = rig.root.rotation.x = rig.root.rotation.z = 0; res(); } };
    });
}
function drillStep(p, r, dt) {
    const was = p.t;
    p.t += dt;
    const at = (t) => t / p.secs * BEATS, now = at(p.t), q = p.routine(Math.min(BEATS, now), t => at(was) < t && now >= t), k = p.t < .3 ? Math.min(1, dt * 12) : 1; // they walk in from wherever they were
    hold(r, q, p.g.position, k, dt);
    if (coach && q.coach)
        hold(coach, q.coach, p.g.position, k, dt);
    return q.fast || 1;
}
function hold(r, q, mid, k, dt) {
    const g = r.root;
    g.position.x += (mid.x + (q.x || 0) - g.position.x) * k;
    g.position.z += (mid.z + (q.z || 0) - g.position.z) * k;
    g.position.y = q.y || 0;
    let t = (q.turn || 0) - g.rotation.y;
    t = Math.atan2(Math.sin(t), Math.cos(t));
    g.rotation.order = 'YXZ';
    g.rotation.set(q.lean || 0, g.rotation.y + t * Math.min(1, dt * 16), q.roll || 0);
    B.setAct(r, q.act);
}
// How much room each week needs on either side of its middle. Tall screens are filled by looking from higher up and from one side.
const ROOM = { rest: 1.9, eat: 1.9, lesson: 2.1, explore: 3.3, laps: 3 };
function film(p, x, z) {
    const { x: mx, z: mz } = p.g.position, tall = cam.aspect < .9, follow = p.routine ? .2 : p.run ? .1 : .5, away = Math.max(tall ? 9 : 8.2, (p.room || ROOM[p.kind] || 2.7) / (Math.tan(cam.fov * Math.PI / 360) * cam.aspect)), round = p.kind === 'study' ? -.3 : tall ? .5 : .08, up = tall ? .36 : .17, cx = mx + (x - mx) * follow, cz = mz + (z - mz) * follow;
    want.l.set(cx, 1.2, cz);
    want.p.set(cx + Math.sin(round) * Math.cos(up) * away, 1.2 + Math.sin(up) * away, cz + Math.cos(round) * Math.cos(up) * away);
}
function skip() { if (job)
    job.end(); }
function react(act, secs = 1.6) { if (rig) {
    B.setAct(rig, act, true);
    wander.wait = secs + 1;
    wander.hold = secs;
} }
function startBout(b, rivalB, rank) {
    bout = b;
    clearProp();
    go('arena');
    hue(rank);
    rivalRig = B.build(rivalB);
    world.add(rivalRig.root);
    for (const r of [rig, rivalRig])
        B.setAct(r, 'idle', true);
    arena.userData.hype = .2;
    placeBout(1);
}
function endBout() { bout = null; if (rivalRig)
    B.dispose(rivalRig); rivalRig = null; go(home); if (rig) {
    rig.root.rotation.y = 0;
    if (home === 'arena')
        rig.root.position.set(0, 0, .4);
    B.setAct(rig, 'idle', true);
} }
function placeBout(k) { bout.f.forEach((f, i) => { const r = (i ? rivalRig : rig), x = worldX(f); r.root.position.x += (x - r.root.position.x) * k; r.root.position.z = 0; r.root.position.y = 0; r.root.rotation.y = i ? -Math.PI / 2 + .38 : Math.PI / 2 - .38; }); }
function placeWalls(dt) {
    arena.userData.walls.forEach((w, i) => {
        const f = bout?.f[i];
        w.g.position.x = worldX({ x: i ? KB.WALL : -KB.WALL, i }) + (i ? 1.35 : -1.35);
        w.heat += ((f && bout.cornered(f) ? 1 : 0) - w.heat) * Math.min(1, dt * 8);
        for (const m of w.brick)
            m.emissiveIntensity = w.heat * .7;
    });
}
function boutEvent(e) {
    if (!rig || !rivalRig)
        return;
    const second = 'i' in e && e.i, r = second ? rivalRig : rig, o = second ? rig : rivalRig;
    if (e.e === 'wind') {
        B.setAct(r, 'wind', true);
        return;
    }
    if (e.e === 'hit' || e.e === 'miss') {
        B.setAct(r, 'strike', true);
        const big = e.t.slot === 'b', a = r.root.position, b = o.root.position, col = r.pal.accent, y = 1.15;
        if (e.t.band > 0)
            shot(V(a.x, y, .3), V(b.x, e.e === 'hit' ? y : 2.7, .3), col, big, e.t.kind);
        if (e.e === 'hit') {
            o.pend = { at: e.t.band > 0 ? .17 : .08, e, big, col, y };
            arena.userData.hype = Math.min(1, arena.userData.hype + (big ? .5 : .15));
        }
        return;
    }
    if (e.e === 'shove') {
        B.setAct(r, 'strike', true);
        B.setAct(o, 'hurt', true);
        burst((rig.root.position.x + rivalRig.root.position.x) / 2, 1, .3, 0xffffff, 6, 3);
        return;
    }
    if (e.e === 'end' && e.w === KB.DRAW) {
        rig.done = rivalRig.done = true;
        setTimeout(() => { if (bout)
            for (const r of [rig, rivalRig])
                B.setAct(r, 'no', true); }, 260);
        return;
    }
    if (e.e === 'end') {
        const w = e.w ? rivalRig : rig, l = e.w ? rig : rivalRig;
        l.done = w.done = true;
        setTimeout(() => { if (!bout)
            return; B.setAct(w, 'cheer', true); B.setAct(l, e.how === 'KO' ? 'ko' : 'no', true); }, 260);
        arena.userData.hype = 1;
    }
}
function tick(dt) {
    time += dt;
    let fast = 1;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (w && h && (w !== lastW || h !== lastH)) {
        lastW = w;
        lastH = h;
        const was = Math.max(1, 1.25 / cam.aspect);
        R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
        R.setSize(w, h, false);
        cam.aspect = w / h;
        cam.updateProjectionMatrix();
        camAt.sub(look).multiplyScalar(Math.max(1, 1.25 / cam.aspect) / was).add(look);
    } // the picture may change shape, but nothing in it jumps in size
    if (onFrame)
        onFrame(dt);
    if (mode === 'arena')
        placeWalls(dt);
    const wide = cam.aspect, narrow = Math.max(1, 1.25 / wide);
    if (mode === 'arena' && bout && rig && rivalRig) {
        const pair = [rig, rivalRig];
        placeBout(Math.min(1, dt * 14));
        const xs = [rig.root.position.x, rivalRig.root.position.x], mid = (xs[0] + xs[1]) / 2, gap = xs[1] - xs[0], d = Math.max(7.6, (gap + 4.2) / (2 * Math.tan(cam.fov * Math.PI / 360) * wide) + 1.5);
        want.p.set(mid * .92, 1.9 + d * .15, d);
        want.l.set(mid, 1.35, 0);
        bout.f.forEach((f, i) => {
            const r = pair[i];
            if (r.pend && (r.pend.at -= dt) <= 0) {
                const { e, big, col, y } = r.pend;
                r.pend = null;
                r.flash = e.covered ? .25 : .55;
                if (!r.done)
                    B.setAct(r, e.covered ? 'cover' : 'hurt', true);
                burst(r.root.position.x, y, .5, e.covered ? 0xbfe6ff : col, big ? 18 : 8, big ? 6 : 4, big ? .2 : .13);
                if (e.covered || big)
                    ringFx(r.root.position.x, y, .8, e.covered ? 0xbfe6ff : 0xffffff);
                if (!calm)
                    shake = Math.max(shake, big && !e.covered ? .32 : .08);
            }
            if (!r.done) {
                const busy = (r.act === 'strike' || r.act === 'hurt') && r.at < .4;
                if (f.wind) {
                    if (r.act !== 'wind')
                        B.setAct(r, 'wind');
                }
                else if (!busy)
                    B.setAct(r, f.act === 3 ? 'cover' : f.stun ? 'idle' : f.act === 0 ? 'walk' : f.act === 1 ? 'back' : 'idle');
            }
        });
        arena.userData.hype *= 1 - dt * .7;
        arena.userData.crowd(time, calm ? 0 : arena.userData.hype);
    }
    else {
        if (rig) {
            const g = rig.root;
            if (job && prop?.routine) {
                fast = drillStep(prop, rig, dt);
                job.left -= dt;
                if (job.left <= 0)
                    job.end();
            }
            else if (job && prop) {
                prop.t += dt;
                prop.h = Math.max(0, prop.h - dt * 5);
                const p = prop, ti = p.t;
                if (p.up)
                    p.up(ti, p.h);
                let act = 'train', tx = 0, tz = 0, ry = 0;
                if (p.run) {
                    const a = ti * 1.9 * p.run;
                    tx = Math.cos(a) * 2.3;
                    tz = Math.sin(a) * 2.3;
                    ry = -a;
                }
                if (p.hit) {
                    act = rig.act === 'strike' && rig.at < .42 ? 'strike' : 'wind';
                    if (rig.act === 'wind' && rig.at > .34) {
                        act = 'strike';
                        p.h = 1;
                        burst(g.position.x + .1, 1.1, 1.9, 0xffe08a, 6, 3);
                    }
                }
                if (p.sleep)
                    act = 'sleep';
                if (p.eat)
                    act = 'eat';
                if (!p.run)
                    ry = 1.2;
                g.position.x += (tx - g.position.x) * Math.min(1, dt * 9);
                g.position.z += (tz - g.position.z) * Math.min(1, dt * 9);
                g.rotation.y = ry;
                p.g.rotation.y = p.run ? 0 : 1.2;
                B.setAct(rig, act);
                job.left -= dt;
                if (job.left <= 0)
                    job.end();
            }
            else {
                const q = wander;
                q.wait -= dt;
                if (q.hold && q.hold > 0)
                    q.hold -= dt;
                else {
                    const dx = q.tx - g.position.x, dz = q.tz - g.position.z, d = Math.hypot(dx, dz);
                    if (asleep)
                        B.setAct(rig, 'sleep');
                    else if (d > .08) {
                        B.setAct(rig, 'walk');
                        g.position.x += dx / d * dt * 1.3;
                        g.position.z += dz / d * dt * 1.3;
                        let t = Math.atan2(dx, dz) - g.rotation.y;
                        t = Math.atan2(Math.sin(t), Math.cos(t));
                        g.rotation.y += t * Math.min(1, dt * 6);
                    }
                    else {
                        B.setAct(rig, 'idle');
                        let t = .15 - g.rotation.y;
                        t = Math.atan2(Math.sin(t), Math.cos(t));
                        g.rotation.y += t * Math.min(1, dt * 3);
                        if (q.wait <= 0) {
                            q.wait = 3 + Math.random() * 5;
                            const [x, z] = beside();
                            q.tx = inside ? x + (Math.random() - .5) * .5 : (Math.random() - .5) * 4;
                            q.tz = inside ? z : -.6 + Math.random() * 2;
                        }
                    }
                }
            }
            const k = g.position;
            want.p.set(k.x * .35 + .6, 2.6, 7.8 * narrow + .8);
            want.l.set(k.x * .5, 1.35, 0);
            if (Stage.low) {
                if (wide < .9) {
                    want.l.y = -1.1;
                    want.p.y = 2.4;
                    want.p.z += 2.5;
                    if (Stage.close) {
                        want.l.y = -.6;
                        want.p.z *= .62;
                    }
                }
                else {
                    const aside = Stage.close ? 2.1 : 1.5;
                    want.l.x += aside;
                    want.p.x += aside;
                }
            }
        }
        else {
            want.p.set(Math.sin(time * .08) * 2.4, 3.2, 11.5 * narrow);
            want.l.set(-.6, 1.9, -2);
        }
        if (mode === 'arena') {
            want.p.set(.8, 2.5, 9.4 * narrow);
            want.l.set(0, 2, 0);
            arena.userData.hype *= 1 - dt * .7;
            arena.userData.crowd(time, 0);
        }
        if (mode === 'town') {
            const d = inside && DOORS[inside];
            if (d) {
                want.p.set(d.x * .8 + .8, 2.6, d.z + 8.4 * narrow);
                want.l.set(d.x + .75, 1.95, d.z);
            }
            else {
                want.p.set(0, 4.3, 12.2 * narrow);
                want.l.set(0, 1.75, -2);
            }
        }
        if (job && prop && rig)
            film(prop, rig.root.position.x, rig.root.position.z);
        ranch.userData.clouds.forEach((c, i) => { c.position.x += dt * (.25 + i * .04); if (c.position.x > 62)
            c.position.x = -62; });
        const d = works?.userData.at.pond?.userData.drift, bounce = (v) => Math.abs(v % 4 - 2) - 1;
        if (d && !calm)
            d.o.position.set(bounce(time * .31) * d.x, .28, bounce(time * .43) * d.z);
    }
    const e = Math.min(1, dt * 4.5);
    camAt.lerp(want.p, e);
    look.lerp(want.l, e);
    cam.position.copy(camAt);
    if (shake > .003) {
        cam.position.x += (Math.random() - .5) * shake;
        cam.position.y += (Math.random() - .5) * shake;
        shake *= Math.pow(.004, dt);
    }
    cam.lookAt(look);
    if (rig)
        B.animate(rig, dt * fast);
    if (rivalRig)
        B.animate(rivalRig, dt);
    if (coach?.root.visible)
        B.animate(coach, dt);
    stepFx(dt);
    if (!Stage.dry)
        R.render(world, cam);
}
// where a fighter is on screen, for floating numbers
function screenOf(i, up = 2.3) { const r = i ? rivalRig : rig; if (!r)
    return [0, 0]; const v = V(r.root.position.x, up, 0).project(cam); return [(v.x + 1) / 2 * canvas.clientWidth, (1 - v.y) / 2 * canvas.clientHeight]; }
// small still pictures for lists
let snapR = null;
const snaps = {};
function portrait(b) {
    const key = b.id + b.seed;
    if (snaps[key])
        return snaps[key];
    const s = new T.Scene();
    s.add(new T.HemisphereLight(0xffffff, 0x99805a, .85));
    const d = new T.DirectionalLight(0xfff0d8, 1.1);
    d.position.set(3, 6, 6);
    s.add(d);
    const r = B.build(b);
    r.root.rotation.y = .5;
    r.root.traverse(o => { o.receiveShadow = false; });
    s.add(r.root);
    for (let i = 0; i < 6; i++)
        B.animate(r, .03);
    if (!snapR) {
        snapR = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
        snapR.setSize(200, 200);
        snapR.outputEncoding = T.sRGBEncoding;
    }
    const c = new T.PerspectiveCamera(30, 1, .1, 40), f = r.hover || 0;
    c.position.set(0, 1.7 + f * .7, 6.6);
    c.lookAt(0, 1.2 + f * .7, 0);
    snapR.render(s, c);
    snaps[key] = snapR.domElement.toDataURL('image/png');
    B.dispose(r);
    return snaps[key];
}
export const Stage = { init, go, visit, doorAt, setBeast, setRanch, showBuilding, perform, skip, react, startBout, endBout, boutEvent, screenOf, portrait, tick, burst, set onFrame(f) { onFrame = f; }, set asleep(v) { asleep = v; }, get rig() { return rig; }, set coach(b) { coachIs = b; }, get coachRig() { return coach; }, get busy() { return !!job; }, paused: false, dry: false, low: false, close: false, snapCam() { camAt.copy(want.p); look.copy(want.l); } };
