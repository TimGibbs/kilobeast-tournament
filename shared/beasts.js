import * as KB from '../rules/index.js';
// three.js comes from its own script tag. When that is blocked T is undefined, and only drawing fails: the tournament page still runs.
const T = globalThis.THREE, V = (x, y, z) => new T.Vector3(x, y, z);
/* ---------- paint ---------- */
function canvasTex(w, h, draw, rep) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding;
    t.anisotropy = 4;
    if (rep) {
        t.wrapS = t.wrapT = T.RepeatWrapping;
        t.repeat.set(rep[0], rep[1]);
    }
    return t;
}
const hsl = (h, s, l) => new T.Color().setHSL(((h % 360) + 360) % 360 / 360, s, l);
const css = (c) => '#' + c.getHexString();
const FAMILY_HUE = { dogear: 28, pixmoth: 312, subwoof: 258, reeltail: 158, brackrab: 8, zipodillo: 204, tabulisk: 46, daemote: 186, kilokoo: 78, polygoat: 142, fontelope: 336, hyperlynx: 222, loadstool: 352, inboxer: 32, cachalot: 208 };
const THEME_PAINT = { scifi: [200, .16, .7, [176, 1, .5], .9], spooky: [268, .3, .3, [88, .85, .55], .7], knight: [216, .1, .55, [354, .75, .46], 0], frost: [198, .55, .74, [222, .75, .6], .25], volcanic: [12, .22, .2, [22, 1, .52], 1], pirate: [352, .58, .36, [44, .85, .54], 0],
    clockwork: [28, .42, .44, [44, .7, .58], .1], overgrown: [104, .4, .36, [328, .75, .66], .1], arcade: [262, .5, .24, [56, 1, .55], .9], candy: [340, .8, .78, [172, .7, .5], .1], gilded: [44, .8, .52, [350, .75, .42], .1], gooey: [96, .8, .5, [286, .7, .6], .35], halloween: [26, .9, .5, [274, .6, .5], .2] };
// Halloween is a whole new skin, so its paint goes with the costume.
const COSTUME_PAINT = { ghost: [220, .25, .88, [26, .95, .55], .2], witch: [280, .42, .3, [104, .8, .5], .5], pumpkin: [25, .92, .5, [48, 1, .55], 1], vampire: [240, .16, .2, [352, .85, .44], .3], mummy: [42, .3, .74, [80, .9, .5], .8], skeleton: [250, .2, .12, [26, 1, .55], .8], stitched: [104, .32, .45, [276, .5, .48], .2] };
function palette(b) {
    const sub = KB.subOf(b), paint = sub === 'halloween' ? COSTUME_PAINT[KB.COSTUMES[b.fam]] : THEME_PAINT[sub], j = (b.seed % 97) / 97, h = (paint ? paint[0] : FAMILY_HUE[sub]) + (j - .5) * (paint ? 18 : 56), S = b.strain;
    let s = .62, l = .5;
    if (S === 'dense') {
        s = .7;
        l = .34;
    }
    if (S === 'sparse') {
        s = .42;
        l = .68;
    }
    if (S === 'legacy') {
        s = .3;
        l = .45;
    }
    if (S === 'tiny') {
        s = .78;
        l = .6;
    }
    if (S === 'vast') {
        s = .5;
        l = .38;
    }
    if (paint) {
        l = paint[2] + (l - .5) * .35;
        s = paint[1] * (S === 'legacy' ? .7 : 1);
    }
    const p = { h, main: hsl(h, s, l), dark: hsl(h + 14, s, l * .5), light: hsl(h - 14, s * .8, Math.min(.88, l + .28)), accent: hsl(h + 165, .8, .56), paper: hsl(h + 6, .35, .93), ink: hsl(h + 200, .35, .16), glow: 0 };
    if (paint) {
        p.accent = hsl(...paint[3]);
        p.shine = paint[4];
        p.metal = sub === 'knight' || sub === 'gilded' || sub === 'clockwork';
        if (sub === 'volcanic' || sub === 'spooky')
            p.paper = hsl(h, .2, .72);
    }
    if (S === 'legacy' && !paint) {
        p.light = hsl(44, .45, .74);
        p.paper = hsl(42, .5, .8);
        p.accent = hsl(88, .4, .42);
    }
    if (S === 'null')
        Object.assign(p, { main: hsl(240, .1, .1), dark: hsl(240, .1, .04), light: hsl(230, .15, .3), accent: hsl(190, .5, .95), paper: hsl(240, .1, .16), ink: hsl(190, .3, .9), glow: .5 });
    if (S === 'corrupt')
        Object.assign(p, { main: hsl(h, .9, .46), dark: hsl(h + 180, .8, .24), light: hsl(h + 120, .95, .62), accent: hsl(h + 60, 1, .55), glow: .16 });
    return p;
}
const mix = (a, b, t) => a.clone().lerp(b, t);
function M(color, o = {}) {
    color = color.clone().convertSRGBToLinear();
    if (o.emissive)
        o = Object.assign({}, o, { emissive: o.emissive.clone().convertSRGBToLinear() });
    return new T.MeshStandardMaterial(Object.assign({ color, roughness: .72, metalness: 0 }, o));
}
// soft dappled hide: gives plain shapes a painted look
function hide(base, spot, seed, kind) {
    const r = KB.rngFrom(seed);
    return canvasTex(256, 256, (g, w, h) => {
        g.fillStyle = css(base);
        g.fillRect(0, 0, w, h);
        const n = kind === 'fur' ? 1500 : 44;
        for (let i = 0; i < n; i++) {
            const x = r() * w, y = r() * h;
            g.globalAlpha = kind === 'fur' ? .2 : .5;
            g.fillStyle = g.strokeStyle = css(r() < .7 ? spot : mix(base, new T.Color(1, 1, 1), .35));
            if (kind === 'fur') {
                g.lineWidth = 1.5;
                g.beginPath();
                g.moveTo(x, y);
                g.lineTo(x + (r() - .5) * 6, y + 7 + r() * 9);
                g.stroke();
            }
            else {
                g.beginPath();
                g.ellipse(x, y, 4 + r() * 13, 3 + r() * 9, r() * 3, 0, 7);
                g.fill();
            }
        }
        g.globalAlpha = .35;
        const s = g.createLinearGradient(0, 0, 0, h);
        s.addColorStop(0, 'rgba(255,255,255,.5)');
        s.addColorStop(.5, 'rgba(255,255,255,0)');
        s.addColorStop(1, 'rgba(0,0,30,.6)');
        g.fillStyle = s;
        g.fillRect(0, 0, w, h);
    });
}
/* ---------- shapes ---------- */
function put(parent, geo, mat, x = 0, y = 0, z = 0, s, r) {
    const m = new T.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (s)
        Array.isArray(s) ? m.scale.set(...s) : m.scale.setScalar(s);
    if (r)
        m.rotation.set(...r);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
}
const grp = (parent, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g; };
const BALL = T && new T.SphereGeometry(1, 28, 20), CUBE = T && new T.BoxGeometry(1, 1, 1);
const cyl = (a, b, h, n = 20) => new T.CylinderGeometry(a, b, h, n);
// box with softened edges
function rbox(w, h, d, r = .08) {
    const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r;
    s.absarc(x, y, r, 0, Math.PI / 2, false);
    s.absarc(-x, y, r, Math.PI / 2, Math.PI, false);
    s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5, false);
    s.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2, false);
    const g = new T.ExtrudeGeometry(s, { depth: Math.max(.01, d - r * 1.4), bevelEnabled: true, bevelThickness: r * .7, bevelSize: r * .5, bevelSegments: 2, curveSegments: 4 });
    g.center();
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv; // project the texture once onto each face
    for (let i = 0; i < P.count; i++) {
        const nx = Math.abs(N.getX(i)), ny = Math.abs(N.getY(i)), nz = Math.abs(N.getZ(i)), a = nx > ny && nx > nz ? P.getZ(i) / d : P.getX(i) / w, c = ny >= nx && ny > nz ? P.getZ(i) / d : P.getY(i) / h;
        U.setXY(i, a * .94 + .5, c * .94 + .5);
    }
    return g;
}
// tapered tube through points
function tube(pts, rad, seg = 18, n = 10) {
    const c = new T.CatmullRomCurve3(pts), fr = c.computeFrenetFrames(seg, false), P = [], U = [], I = [];
    for (let i = 0; i <= seg; i++) {
        const t = i / seg, p = c.getPointAt(t), f = t * (rad.length - 1), k = Math.min(rad.length - 2, Math.floor(f)), r = rad[k] + (rad[k + 1] - rad[k]) * (f - k);
        for (let j = 0; j <= n; j++) {
            const a = j / n * Math.PI * 2, q = p.clone().addScaledVector(fr.normals[i], Math.cos(a) * r).addScaledVector(fr.binormals[i], Math.sin(a) * r);
            P.push(q.x, q.y, q.z);
            U.push(j / n, t * 2);
        }
    }
    for (let i = 0; i < seg; i++)
        for (let j = 0; j < n; j++) {
            const a = i * (n + 1) + j, b = a + n + 1;
            I.push(a, a + 1, b, b, a + 1, b + 1);
        }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
    g.setIndex(I);
    g.computeVertexNormals();
    return g;
}
function lathe(prof, n = 28) { return new T.LatheGeometry(new T.CatmullRomCurve3(prof.map(p => V(p[0], p[1], 0))).getPoints(26).map(p => new T.Vector2(Math.max(0, p.x), p.y)), n); }
function flat(points, depth = .05) { const s = new T.Shape(); points.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); return new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: .015, bevelSize: .015, bevelSegments: 1 }); }
const DBL = T && { side: T.DoubleSide };
function eyes(rig, head, x, y, z, r, p, o = {}) {
    const white = M(o.white || new T.Color(0xffffff), { roughness: .2, emissive: o.white || new T.Color(0xffffff), emissiveIntensity: .22 }), black = M(o.iris || p.ink, { roughness: .15 }), pup = M(new T.Color(0x08080e), { roughness: .1 }), shine = new T.MeshBasicMaterial({ color: 0xffffff });
    for (const s of [-1, 1]) {
        const e = grp(head, x * s, y, z);
        e.rotation.y = s * (o.turn ?? .25);
        e.rotation.x = o.pitch || 0;
        e.scale.setScalar(r);
        put(e, BALL, white, 0, 0, 0, [1, 1.12, .7]);
        put(e, BALL, black, -s * .12, -.04, .46, [.62, .74, .32]);
        put(e, BALL, pup, -s * .12, -.04, .62, [.36, .46, .22]);
        put(e, BALL, shine, .14, .3, .84, .15).castShadow = false;
        if (o.brow !== false) {
            const b = put(e, rbox(1.9, .42, .5, .14), M(p.dark), 0, 1.12, .36);
            b.rotation.z = s * (o.brow || .22);
        }
        rig.eyes.push(e);
    }
}
function leg(rig, parent, x, y, z, len, r, mat, footMat, foot = 1.35) {
    const g = grp(parent, x, y, z);
    put(g, tube([V(0, .06, 0), V(0, -len * .5, r * .35), V(0, -len + r * .4, 0)], [r * 1.25, r, r * .85], 8, 10), mat);
    put(g, BALL, footMat, 0, -len + r * .55, r * .5, [r * foot, r * .7, r * foot * 1.3]);
    rig.legs.push(g);
    return g;
}
const BUILD = {
    dogear(rig, p, b) {
        const page = canvasTex(256, 256, (g, w, h) => {
            g.fillStyle = css(p.paper);
            g.fillRect(0, 0, w, h);
            g.strokeStyle = css(mix(p.main, p.paper, .35));
            g.lineWidth = 3;
            for (let y = 18; y < h; y += 26) {
                g.beginPath();
                g.moveTo(0, y);
                g.lineTo(w, y);
                g.stroke();
            }
            g.fillStyle = css(p.ink);
            g.globalAlpha = .5;
            const r = KB.rngFrom(b.seed);
            for (let y = 28; y < h; y += 26) {
                let x = 14;
                while (x < w - 30) {
                    const l = 8 + r() * 26;
                    if (r() < .7)
                        g.fillRect(x, y, l, 6);
                    x += l + 8;
                }
            }
        });
        const paper = M(new T.Color(0xffffff), { map: page, flatShading: true, roughness: .9, ...DBL }), fold = M(p.main, { flatShading: true, ...DBL }), dark = M(p.dark, { flatShading: true, ...DBL });
        const B = rig.body = grp(rig.root, 0, .95, 0);
        const torso = put(B, cyl(.36, .6, 1.35, 6), paper, 0, .02, -.1, null, [Math.PI / 2 - .12, Math.PI / 6, 0]);
        torso.scale.x = .95;
        put(B, new T.ConeGeometry(.5, .75, 4), fold, 0, .02, .52, [1, 1, .7], [2.6, Math.PI / 4, 0]);
        put(B, flat([[-.42, 0], [.42, 0], [0, -.5]], .03), fold, 0, .5, -.5, 1, [-1.45, 0, 0]);
        for (const [x, z] of [[-.3, .42], [.3, .42], [-.32, -.55], [.32, -.55]]) {
            const g = grp(B, x, -.12, z);
            put(g, cyl(.17, .09, .8, 4), paper, 0, -.35, 0);
            put(g, cyl(.11, .13, .16, 4), dark, 0, -.74, .02);
            rig.legs.push(g);
        }
        const H = rig.head = grp(B, 0, .58, .66);
        put(H, cyl(.2, .34, .55, 5), paper, 0, -.3, -.12, null, [.5, 0, 0]);
        put(H, new T.OctahedronGeometry(.56), paper, 0, .14, 0, [1.08, .82, .86]);
        put(H, new T.ConeGeometry(.29, .72, 4), fold, 0, .02, .56, [1, 1, .74], [Math.PI / 2 + .1, Math.PI / 4, 0]);
        put(H, BALL, M(p.ink), 0, .02, .94, .085);
        for (const s of [-1, 1]) {
            const e = grp(H, s * .33, .4, -.04);
            e.rotation.z = -s * .28;
            put(e, flat([[-.26, -.05], [.26, -.05], [.26, .5], [.02, .8], [-.26, .8]], .04), paper, 0, 0, 0);
            const f = put(e, flat([[0, 0], [.27, 0], [0, .32]], .03), fold, 0, .49, .06);
            f.rotation.set(.25, 0, 0);
            if (s < 0)
                e.scale.x = -1;
            rig.ears.push(e);
        }
        eyes(rig, H, .26, .24, .34, .15, p, { turn: .5, iris: p.main });
        let q = grp(B, 0, .16, -.75);
        q.rotation.x = -.7;
        for (let i = 0; i < 4; i++) {
            rig.tail.push(q);
            const w = [.2, .3, .34, .22][i];
            put(q, cyl(w, [.12, .2, .3, .34][i], .42, 4), i === 3 ? fold : paper, 0, 0, -.2, [1, 1, .7], [-Math.PI / 2, Math.PI / 4, 0]);
            if (i < 3)
                q = grp(q, 0, 0, -.4), q.rotation.x = .28;
        }
    },
    pixmoth(rig, p, b) {
        rig.hover = .75;
        const fur = M(new T.Color(0xffffff), { map: hide(p.light, p.main, b.seed, 'fur'), roughness: 1 }), dark = M(p.dark, { map: null, roughness: 1 });
        const B = rig.body = grp(rig.root, 0, 1.0, 0);
        put(B, lathe([[0, -.78], [.22, -.62], [.34, -.3], [.4, .05], [.3, .32], [0, .42]]), fur, 0, 0, -.02, 1, [.3, 0, 0]);
        for (let i = 0; i < 3; i++)
            put(B, new T.TorusGeometry(.35 - i * .055, .05, 8, 24), dark, 0, -.14 - i * .19, -.06 - i * .05, 1, [Math.PI / 2 + .3, 0, 0]);
        const ruff = M(p.paper, { roughness: 1 });
        for (let i = 0; i < 16; i++) {
            const a = i / 16 * 6.283;
            put(B, BALL, ruff, Math.cos(a) * .34, .32 + Math.sin(i * 2.4) * .04, Math.sin(a) * .3, [.17, .15, .17]);
        }
        const H = rig.head = grp(B, 0, .66, .06);
        put(H, BALL, fur, 0, 0, 0, [.46, .4, .4]);
        eyes(rig, H, .24, .03, .28, .2, p, { turn: .5, white: p.accent.clone().lerp(new T.Color(1, 1, 1), .45), iris: p.dark, brow: false });
        put(H, new T.ConeGeometry(.07, .16, 10), dark, 0, -.13, .4, 1, [1.9, 0, 0]);
        for (const s of [-1, 1]) {
            const a = grp(H, s * .16, .32, .08);
            put(a, tube([V(0, 0, 0), V(s * .18, .34, .1), V(s * .5, .52, .2)], [.035, .028, .02], 12, 6), dark);
            for (let i = 1; i < 6; i++)
                put(a, CUBE, M(p.accent), s * (.06 + i * .085), .13 + i * .075 - i * i * .003, .05 + i * .03, [.13 - i * .012, .035, .035], [0, 0, s * -.5]);
            rig.ears.push(a);
        }
        for (const s of [-1, 1])
            for (const z of [.1, -.08]) {
                const g = grp(B, s * .2, -.18, z + .16);
                put(g, tube([V(0, 0, 0), V(s * .16, -.16, .12), V(s * .1, -.36, .16)], [.05, .04, .03], 8, 6), dark);
                rig.legs.push(g);
            }
        // mosaic wings: a picture sampled down to tiles
        const r = KB.rngFrom(b.seed ^ 77), tileGeo = rbox(.21, .21, .05, .03), inTop = (x, y) => y > -.2 && ((x - .85) ** 2) / .8 + ((y - .55) ** 2) / .5 < 1, inLow = (x, y) => y <= -.2 && ((x - .6) ** 2) / .34 + ((y + .52) ** 2) / .3 < 1;
        const cols = [p.main, p.light, p.dark, p.accent, p.paper], mats = cols.map(c => M(c, { roughness: .4, emissive: c, emissiveIntensity: .12 })), tiles = [];
        for (let x = 0; x < 9; x++)
            for (let y = -6; y < 7; y++) {
                const X = .13 + x * .22, Y = y * .22;
                if (!inTop(X, Y) && !inLow(X, Y))
                    continue;
                const eye = Math.hypot(X - 1.05, Y - .62), eye2 = Math.hypot(X - .66, Y + .56);
                tiles.push([X, Y, eye < .16 || eye2 < .13 ? 2 : eye < .34 || eye2 < .28 ? 3 : r() < .16 ? 4 : r() < .4 ? 1 : 0]);
            }
        for (const s of [-1, 1]) {
            const w = grp(B, s * .2, .12, -.2);
            w.userData.s = s;
            for (const [X, Y, c] of tiles)
                put(w, tileGeo, mats[c], s * X, Y, -Math.hypot(X, Y) * .08 + Math.sin(X * 3) * .04);
            rig.wings.push(w);
        }
    },
    subwoof(rig, p, b) {
        const fur = M(new T.Color(0xffffff), { map: hide(p.main, p.dark, b.seed, 'fur'), roughness: .95 }), dark = M(p.dark), light = M(p.light), metal = M(new T.Color(0xc9cdd8), { metalness: .7, roughness: .3 }), rubber = M(new T.Color(0x15151c), { roughness: .5 });
        const B = rig.body = grp(rig.root, 0, 1.0, 0);
        put(B, lathe([[0, -.85], [.44, -.78], [.6, -.3], [.74, .3], [.6, .72], [0, .86]]), fur, 0, 0, 0, [1, 1, .95], [Math.PI / 2, 0, 0]);
        const S = rig.cone = grp(B, 0, .02, .74); // chest speaker
        put(S, cyl(.6, .62, .14, 36), dark, 0, 0, 0, 1, [Math.PI / 2, 0, 0]);
        put(S, new T.TorusGeometry(.53, .06, 12, 36), metal, 0, 0, .08);
        put(S, new T.TorusGeometry(.42, .08, 12, 36), rubber, 0, 0, .08);
        rig.woof = grp(S, 0, 0, .04);
        put(rig.woof, new T.ConeGeometry(.4, .16, 32, 1, true), M(p.ink, { side: T.DoubleSide }), 0, 0, .02, 1, [-Math.PI / 2, 0, 0]);
        put(rig.woof, BALL, M(p.accent, { roughness: .25, emissive: p.accent, emissiveIntensity: .3 }), 0, 0, .03, [.18, .18, .11]);
        for (let i = 0; i < 6; i++) {
            const a = i / 6 * 6.283;
            put(S, BALL, metal, Math.cos(a) * .61, Math.sin(a) * .61, .08, .035);
        }
        for (const [x, z] of [[-.46, .42], [.46, .42], [-.42, -.5], [.42, -.5]])
            leg(rig, B, x, -.3, z, .68, .19, fur, dark, 1.3);
        const H = rig.head = grp(B, 0, .78, .46);
        put(H, rbox(.94, .72, .74, .26), fur);
        put(H, rbox(.58, .36, .52, .17), light, 0, -.16, .48);
        put(H, BALL, rubber, 0, .02, .77, [.15, .1, .09]);
        rig.jaw = grp(H, 0, -.32, .3);
        put(rig.jaw, rbox(.46, .12, .44, .06), dark, 0, 0, .14);
        eyes(rig, H, .24, .17, .36, .15, p, { turn: .15, brow: .3, iris: p.accent });
        const hb = put(H, new T.TorusGeometry(.52, .055, 10, 30, Math.PI), metal, 0, .1, -.02);
        hb.scale.y = .92;
        for (const s of [-1, 1]) {
            const e = grp(H, s * .52, .1, -.02);
            put(e, cyl(.22, .22, .17, 24), rubber, 0, 0, 0, 1, [0, 0, Math.PI / 2]);
            put(e, cyl(.14, .14, .2, 24), M(p.accent), 0, 0, 0, 1, [0, 0, Math.PI / 2]);
            const f = grp(e, s * .06, -.1, 0);
            put(f, tube([V(0, 0, 0), V(s * .13, -.24, 0), V(s * .08, -.56, .04)], [.12, .17, .06], 10, 8), fur);
            rig.ears.push(f);
        }
        let q = grp(B, 0, .3, -.75);
        q.rotation.x = .85;
        rig.tail.push(q);
        put(q, tube([V(0, 0, 0), V(0, .05, -.3), V(0, 0, -.6)], [.07, .05, .05], 10, 8), rubber);
        put(q, cyl(.07, .07, .2, 14), metal, 0, 0, -.68, 1, [Math.PI / 2, 0, 0]);
        put(q, cyl(.035, .035, .16, 12), M(new T.Color(0xe8c15a), { metalness: .8, roughness: .25 }), 0, 0, -.84, 1, [Math.PI / 2, 0, 0]);
    },
    reeltail(rig, p, b) {
        const skin = M(new T.Color(0xffffff), { map: hide(p.main, p.dark, b.seed), roughness: .55 }), belly = M(p.light, { roughness: .6 }), film = M(new T.Color(0x17161d), { roughness: .35 }), acc = M(p.accent);
        const B = rig.body = grp(rig.root, 0, 1.02, 0);
        put(B, tube([V(0, -.42, -.32), V(0, -.1, -.05), V(0, .38, .06), V(0, .78, .12)], [.02, .47, .5, .33, .24, .2], 22, 18), skin);
        put(B, BALL, belly, 0, -.02, .2, [.33, .47, .28], [-.15, 0, 0]);
        for (const s of [-1, 1]) {
            const g = grp(B, s * .32, -.24, -.06);
            put(g, BALL, skin, s * .04, -.06, .02, [.23, .33, .3]);
            put(g, tube([V(0, -.2, .06), V(0, -.46, -.06), V(0, -.68, .04)], [.14, .1, .1], 8, 8), skin);
            put(g, BALL, skin, 0, -.7, .16, [.16, .08, .28]);
            for (const t of [-1, 0, 1])
                put(g, new T.ConeGeometry(.045, .13, 8), belly, t * .09, -.71, .43, 1, [Math.PI / 2, 0, 0]);
            rig.legs.push(g);
            const a = grp(B, s * .36, .34, .12);
            put(a, tube([V(0, 0, 0), V(s * .16, -.2, .1), V(s * .06, -.34, .32)], [.1, .08, .06], 10, 8), skin);
            put(a, BALL, belly, s * .06, -.35, .36, .085);
            rig.arms.push(a);
        }
        const H = rig.head = grp(B, 0, .92, .16);
        put(H, BALL, skin, 0, .06, 0, [.42, .37, .42]);
        put(H, rbox(.52, .24, .58, .12), skin, 0, -.02, .36);
        rig.jaw = grp(H, 0, -.14, .12);
        put(rig.jaw, rbox(.46, .1, .56, .05), belly, 0, -.02, .24);
        for (const s of [-1, 1])
            put(H, BALL, M(p.ink), s * .12, .07, .64, .03);
        eyes(rig, H, .27, .24, .16, .19, p, { turn: .55, iris: p.accent, brow: .28 }); // lens rings round the eyes
        for (const e of rig.eyes)
            put(e, new T.TorusGeometry(1.05, .17, 10, 28), M(new T.Color(0x9aa0ad), { metalness: .75, roughness: .3 }), 0, 0, .12);
        for (let i = 0; i < 5; i++)
            put(H, new T.ConeGeometry(.09 - i * .008, .3 - i * .03, 4), acc, 0, .42 - i * .15 + (i ? .02 : 0), -.12 - i * .13, [.5, 1, 1.3], [-.5 - i * .22, 0, 0]);
        // film strip tail, one frame per segment
        const frame = canvasTex(128, 96, (g, w, h) => { g.fillStyle = '#17161d'; g.fillRect(0, 0, w, h); g.fillStyle = '#efe9d6'; for (let x = 6; x < w; x += 20) {
            g.fillRect(x, 5, 10, 9);
            g.fillRect(x, h - 14, 10, 9);
        } const s = g.createLinearGradient(0, 20, 0, 76); s.addColorStop(0, css(p.accent)); s.addColorStop(1, css(p.light)); g.fillStyle = s; g.fillRect(8, 20, w - 16, 56); g.fillStyle = css(p.dark); g.beginPath(); g.moveTo(8, 76); g.lineTo(44, 40); g.lineTo(70, 66); g.lineTo(90, 48); g.lineTo(120, 76); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(94, 34, 7, 0, 7); g.fill(); });
        const fm = M(new T.Color(0xffffff), { map: frame, roughness: .3, emissive: new T.Color(0xffffff), emissiveMap: frame, emissiveIntensity: .3 });
        let q = grp(B, 0, -.28, -.36);
        q.rotation.x = -.1;
        for (let i = 0; i < 7; i++) {
            rig.tail.push(q);
            const w = .34 - i * .012;
            const m = new T.Mesh(rbox(.07, w, .34, .02), film);
            m.position.z = -.17;
            m.castShadow = true;
            q.add(m);
            for (const s of [-1, 1]) {
                const f = new T.Mesh(new T.PlaneGeometry(.33, w), fm);
                f.position.set(s * .045, 0, -.17);
                f.rotation.y = s * Math.PI / 2;
                q.add(f);
            }
            if (i < 6) {
                q = grp(q, 0, 0, -.335);
                q.rotation.x = [.12, .3, .42, .5, .55, .55][i];
            }
        }
    },
    brackrab(rig, p, b) {
        const shell = M(new T.Color(0xffffff), { map: hide(p.main, p.dark, b.seed), roughness: .4 }), under = M(p.light), dark = M(p.dark, { roughness: .5 }), acc = M(p.accent, { emissive: p.accent, emissiveIntensity: .25 });
        const B = rig.body = grp(rig.root, 0, .82, 0);
        put(B, BALL, shell, 0, .06, 0, [.92, .5, .7]);
        put(B, BALL, under, 0, -.1, .06, [.8, .36, .62]);
        // indented lines of code on the back
        for (let i = 0; i < 4; i++) {
            const z = .28 - i * .2, y = .06 + .5 * Math.sqrt(Math.max(0, 1 - (z / .7) ** 2));
            let x = -.42 + [0, .14, .28, .06][i];
            for (const w of [[.24, .36], [.3, .16], [.18, .2], [.4, .12]][i]) {
                put(B, rbox(w, .07, .09, .03), i % 2 ? acc : under, x + w / 2, y - Math.abs(x + w / 2) ** 2 * .3 + .01, z, 1, [z * .9, 0, -(x + w / 2) * .55]);
                x += w + .06;
            }
        }
        for (const s of [-1, 1])
            for (let i = 0; i < 3; i++) {
                const g = grp(B, s * .66, -.08, .28 - i * .32);
                g.rotation.y = s * (.35 - i * .38);
                put(g, tube([V(0, 0, 0), V(s * .34, .18, 0), V(s * .56, -.3, 0), V(s * .6, -.74, 0)], [.1, .09, .07, .02], 14, 8), i % 2 ? dark : shell);
                rig.legs.push(g);
            }
        const H = rig.head = grp(B, 0, .3, .42);
        for (const s of [-1, 1])
            put(H, tube([V(s * .16, -.05, 0), V(s * .2, .2, .06), V(s * .22, .4, .1)], [.07, .055, .06], 8, 8), shell);
        eyes(rig, H, .22, .52, .1, .19, p, { turn: .12, iris: p.ink, brow: .25 });
        put(H, tube([V(-.17, -.17, .24), V(0, -.24, .29), V(.17, -.17, .24)], [.025, .03, .025], 8, 6), dark);
        // claws are curly braces
        const brace = tube([V(.34, .62, 0), V(.12, .58, 0), V(.08, .3, 0), V(.06, .12, 0), V(-.12, 0, 0), V(.06, -.12, 0), V(.08, -.3, 0), V(.12, -.58, 0), V(.34, -.62, 0)], [.05, .11, .13, .13, .15, .13, .13, .11, .05], 44, 12);
        for (const s of [-1, 1]) {
            const a = grp(B, s * .72, .05, .38);
            put(a, tube([V(0, 0, 0), V(s * .32, .02, .16), V(s * .42, .16, .4)], [.13, .11, .12], 10, 10), shell);
            const c = grp(a, s * .44, .3, .5);
            const m = put(c, brace, dark, 0, 0, 0, .74);
            m.rotation.set(0, s > 0 ? 0 : Math.PI, 0);
            m.position.x = s * -.02;
            const n = put(c, BALL, acc, -s * -.12, 0, 0, .09);
            n.visible = true;
            rig.arms.push(a);
        }
    },
    zipodillo(rig, p, b) {
        const hideM = M(new T.Color(0xffffff), { map: hide(p.light, p.main, b.seed), roughness: .7 }), dark = M(p.dark), brass = M(new T.Color(0xe3b75a), { metalness: .75, roughness: .3 }), canvasM = M(new T.Color(0xffffff), { map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = css(p.main); g.fillRect(0, 0, w, h); g.globalAlpha = .16; for (let i = 0; i < w; i += 4) {
                g.fillStyle = i % 8 ? '#000' : '#fff';
                g.fillRect(i, 0, 2, h);
                g.fillRect(0, i, w, 2);
            } }, [5, 3]), roughness: .95 });
        const B = rig.body = grp(rig.root, 0, .92, 0);
        put(B, BALL, hideM, 0, -.12, .02, [.62, .5, .84]);
        for (let i = 0; i < 5; i++) {
            const z = -.62 + i * .3, r = Math.sqrt(1 - (z / 1.12) ** 2);
            const s = put(B, new T.SphereGeometry(1, 28, 12, 0, 6.283, 0, 1.75), canvasM, 0, -.06, z * .92, [.8 * r, .86 * r, .25]);
            s.rotation.x = z * -.25;
            put(B, new T.TorusGeometry(.79 * r, .035, 8, 32, Math.PI), dark, 0, -.06, z * .92 + .16, [1, 1.07, 1]);
        }
        for (let i = 0; i < 17; i++) {
            const a = -1.12 + i * .14, z = Math.sin(a) * .92, y = -.06 + Math.cos(a) * .9;
            for (const s of [-1, 1])
                put(B, CUBE, brass, s * .055 + (i % 2 ? .02 : -.02), y, z, [.09, .05, .075], [a, 0, 0]);
        }
        const pull = rig.pull = grp(B, 0, .78, .52);
        put(pull, rbox(.2, .1, .22, .04), brass);
        const tab = grp(pull, 0, .02, .12);
        tab.rotation.x = .5;
        put(tab, new T.TorusGeometry(.1, .032, 8, 20), brass, 0, -.06, .1, [1, 1.5, 1], [Math.PI / 2, 0, 0]);
        for (const [x, z] of [[-.4, .42], [.4, .42], [-.4, -.42], [.4, -.42]])
            leg(rig, B, x, -.36, z, .52, .17, hideM, dark, 1.2);
        const H = rig.head = grp(B, 0, -.02, .86);
        put(H, BALL, hideM, 0, .06, .06, [.38, .36, .4]);
        put(H, tube([V(0, 0, .3), V(0, -.06, .56), V(0, -.02, .8)], [.22, .15, .09], 10, 12), hideM);
        put(H, BALL, dark, 0, 0, .83, [.09, .075, .06]);
        put(H, rbox(.6, .16, .4, .07), canvasM, 0, .36, -.02, 1, [.2, 0, 0]);
        eyes(rig, H, .22, .16, .32, .13, p, { turn: .4, iris: p.ink, brow: .15 });
        for (const s of [-1, 1]) {
            const e = grp(H, s * .26, .36, -.04);
            put(e, tube([V(0, 0, 0), V(s * .06, .2, 0), V(s * .12, .4, -.03)], [.09, .11, .02], 10, 8), hideM);
            rig.ears.push(e);
        }
        let q = grp(B, 0, -.2, -.84);
        q.rotation.x = -.25;
        for (let i = 0; i < 4; i++) {
            rig.tail.push(q);
            put(q, BALL, i % 2 ? canvasM : hideM, 0, 0, -.1, [.17 - i * .035, .17 - i * .035, .18]);
            if (i < 3) {
                q = grp(q, 0, 0, -.22);
                q.rotation.x = .2;
            }
        }
    },
    tabulisk(rig, p, b) {
        const r = KB.rngFrom(b.seed), cell = (c, txt) => M(new T.Color(0xffffff), { roughness: .75, map: canvasTex(96, 96, (g, w, h) => { g.fillStyle = css(c); g.fillRect(0, 0, w, h); g.strokeStyle = css(mix(c, p.ink, .45)); g.lineWidth = 5; g.strokeRect(2, 2, w - 4, h - 4); g.fillStyle = css(mix(c, p.ink, .75)); g.font = '700 34px monospace'; g.textAlign = 'right'; g.fillText(txt, w - 12, 60); }) });
        const mats = Array.from({ length: 9 }, (_, i) => cell([p.main, p.light, p.paper, p.main, p.light][i % 5], '' + Math.floor(r() * 99))), head = cell(p.dark, ''), acc = M(p.accent, { emissive: p.accent, emissiveIntensity: .35 }), box = rbox(.44, .44, .44, .05);
        const B = rig.body = grp(rig.root, 0, 1.12, 0);
        let k = 0;
        for (let y = 0; y < 3; y++)
            for (let x = -1; x < 2; x++)
                for (let z = 0; z < 2; z++) {
                    if (y === 0 && x !== 0 && z === 0 && r() < .5)
                        continue;
                    const c = put(B, box, r() < .07 ? acc : mats[k++ % 9], x * .46, -.42 + y * .46, -.23 + z * .46, 1, [0, 0, 0]);
                    c.position.x += (r() - .5) * .05;
                    c.position.z += (r() - .5) * .09;
                    rig.cells.push(c);
                }
        for (const s of [-1, 1]) {
            const g = grp(B, s * .4, -.62, 0);
            put(g, rbox(.38, .34, .4, .05), mats[k++ % 9], 0, -.14, 0);
            put(g, rbox(.48, .22, .62, .06), head, 0, -.39, .06);
            rig.legs.push(g);
            const a = grp(B, s * .92, .3, .02);
            put(a, rbox(.4, .4, .4, .05), head, 0, .06, 0);
            put(a, rbox(.32, .32, .32, .05), mats[k++ % 9], s * .06, -.34, .06);
            put(a, rbox(.5, .5, .5, .06), mats[k++ % 9], s * .08, -.78, .14);
            rig.arms.push(a);
        }
        const H = rig.head = grp(B, 0, 1.0, .1);
        put(H, rbox(.92, .56, .7, .07), mats[2]);
        put(H, rbox(1.04, .2, .8, .06), head, 0, .32, .02);
        for (let i = 0; i < 3; i++)
            put(H, rbox(.2, .16 + (i === 1 ? .16 : .06), .2, .03), acc, -.3 + i * .3, .48, -.06);
        eyes(rig, H, .23, .06, .33, .16, p, { turn: .02, iris: p.accent, brow: false });
        rig.jaw = grp(H, 0, -.24, .1);
        put(rig.jaw, rbox(.6, .13, .56, .04), head, 0, -.03, .06);
        let q = grp(B, 0, -.42, -.5);
        for (let i = 0; i < 4; i++) {
            rig.tail.push(q);
            const w = .36 - i * .07;
            put(q, rbox(w, w, w, .04), i === 3 ? acc : mats[(k + i) % 9], 0, 0, -.14);
            if (i < 3) {
                q = grp(q, 0, 0, -.34 + i * .05);
                q.rotation.x = .3;
            }
        }
    },
    daemote(rig, p, b) {
        rig.hover = .55;
        const skin = M(new T.Color(0xffffff), { map: hide(p.main, mix(p.main, p.dark, .5), b.seed), roughness: .35, emissive: p.main, emissiveIntensity: .12 }), dark = M(p.dark, { roughness: .45 }), acc = M(p.accent, { emissive: p.accent, emissiveIntensity: .5, roughness: .3 }), belly = M(p.light);
        const B = rig.body = grp(rig.root, 0, .92, 0);
        put(B, lathe([[0, -.95], [.07, -.8], [.2, -.55], [.42, -.22], [.5, .1], [.4, .42], [0, .56]]), skin);
        put(B, BALL, belly, 0, .02, .2, [.33, .36, .32]);
        const bt = put(B, new T.TorusGeometry(.13, .035, 10, 24, 5), acc, 0, .04, .53, 1, [0, 0, 2.2]);
        put(B, rbox(.05, .16, .05, .02), acc, 0, .16, .53);
        bt.castShadow = false; // power mark
        const H = rig.head = grp(B, 0, .7, .05);
        put(H, BALL, skin, 0, .08, 0, [.56, .46, .48]);
        eyes(rig, H, .23, .1, .37, .17, p, { turn: .3, white: p.paper, iris: p.accent, brow: .4 });
        put(H, tube([V(-.2, -.13, .42), V(0, -.2, .47), V(.23, -.08, .42)], [.02, .035, .02], 10, 6), dark);
        put(H, new T.ConeGeometry(.04, .1, 6), M(p.paper), .1, -.2, .45, 1, [Math.PI, 0, 0]);
        for (const s of [-1, 1]) {
            const h = grp(H, s * .33, .38, 0);
            put(h, tube([V(0, 0, 0), V(s * .16, .2, 0), V(s * .1, .46, .05)], [.12, .08, .012], 12, 10), dark);
            const e = grp(H, s * .5, .08, -.04);
            put(e, new T.ConeGeometry(.12, .5, 8), skin, s * .2, .06, 0, [1, 1, .5], [0, 0, -s * 1.25]);
            rig.ears.push(e);
            const a = grp(B, s * .44, .22, .06);
            put(a, tube([V(0, 0, 0), V(s * .22, -.1, .1), V(s * .26, -.02, .34)], [.09, .07, .06], 10, 8), skin);
            put(a, BALL, dark, s * .26, 0, .38, .12);
            for (const t of [-1, 0, 1])
                put(a, new T.ConeGeometry(.035, .13, 6), dark, s * .26 + t * .07, .03, .5, 1, [Math.PI / 2, 0, 0]);
            rig.arms.push(a);
        }
        const halo = rig.halo = grp(B, 0, .1, 0);
        put(halo, new T.TorusGeometry(.92, .035, 8, 44), acc, 0, 0, 0, 1, [Math.PI / 2, 0, 0]);
        for (let i = 0; i < 8; i++) {
            const a = i / 8 * 6.283;
            put(halo, rbox(.12, .1, .16, .03), dark, Math.cos(a) * .92, 0, Math.sin(a) * .92, 1, [0, -a, 0]);
        }
        halo.rotation.z = .22;
        let q = grp(B, 0, -.62, -.12);
        q.rotation.x = .3;
        rig.tail.push(q);
        put(q, tube([V(0, 0, 0), V(0, -.1, -.34), V(0, .16, -.62)], [.07, .05, .045], 12, 8), dark);
        put(q, rbox(.26, .2, .16, .05), dark, 0, .24, -.66);
        for (const s of [-1, 1])
            put(q, CUBE, M(new T.Color(0xd8dbe4), { metalness: .8, roughness: .25 }), s * .07, .41, -.66, [.035, .16, .06]);
    },
};
// The hidden one: a cuckoo still wearing the egg it was left in, in a nest of scraps from the file's real owner.
BUILD.kilokoo = (rig, p, b) => {
    const r = KB.rngFrom(b.seed), down = M(new T.Color(0xffffff), { map: hide(p.main, p.dark, b.seed, 'fur'), roughness: 1 }), belly = M(p.light, { roughness: 1 }), dark = M(p.dark, { roughness: .6 }), beak = M(new T.Color(0xf2a233), { roughness: .4 }), acc = M(p.accent, { emissive: p.accent, emissiveIntensity: .45, roughness: .3 });
    const speck = canvasTex(256, 128, (g, w, h) => { g.fillStyle = css(p.paper); g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) {
        g.globalAlpha = .35 + r() * .5;
        g.fillStyle = css(r() < .7 ? p.dark : p.accent);
        g.beginPath();
        g.ellipse(r() * w, r() * h, 1 + r() * 5, 1 + r() * 4, r() * 3, 0, 7);
        g.fill();
    } }), shell = M(new T.Color(0xffffff), { map: speck, roughness: .55, ...DBL });
    // eggshell with a broken rim: stretch every other rim point up or down
    const crack = (rad, high, from, to, up) => { const g = new T.SphereGeometry(rad, 22, 10, 0, Math.PI * 2, from, to - from), P = g.attributes.position, n = 23, row = up ? 10 : 0, jag = Array.from({ length: 22 }, (_, i) => (i % 2 ? 1 : -1) * (.05 + r() * .09)); for (let i = 0; i < n; i++) {
        const k = row * n + i;
        P.setY(k, P.getY(k) + jag[i % 22]);
    } g.scale(1, high, 1); g.computeVertexNormals(); return g; };
    const B = rig.body = grp(rig.root, 0, .98, 0);
    put(B, BALL, down, 0, .06, 0, [.56, .62, .54]);
    put(B, BALL, belly, 0, .14, .2, [.38, .42, .38]);
    put(B, crack(.7, 1.05, Math.PI * .5, Math.PI, false), shell, 0, -.02, 0);
    for (let i = 0; i < 3; i++) {
        const a = 1.1 + i * 2, y = -.24 - (i % 2) * .16, q = Math.sqrt(1 - (y / .74) ** 2) * .705;
        put(B, tube([V(Math.cos(a) * q, y + .14, Math.sin(a) * q), V(Math.cos(a + .14) * q * 1.01, y, Math.sin(a + .14) * q * 1.01), V(Math.cos(a - .04) * q * .97, y - .12, Math.sin(a - .04) * q * .97)], [.012, .02, .008], 8, 5), acc).castShadow = false;
    } // light in the cracks
    for (const s of [-1, 1]) {
        const g = grp(B, s * .27, -.52, .04);
        put(g, cyl(.055, .05, .42, 8), beak, 0, -.2, 0);
        for (const t of [-1, 0, 1])
            put(g, tube([V(0, -.4, 0), V(t * .1, -.41, .16), V(t * .15, -.43, .28)], [.05, .045, .015], 8, 6), beak);
        put(g, tube([V(0, -.4, 0), V(0, -.42, -.16)], [.045, .015], 5, 6), beak);
        rig.legs.push(g);
    }
    for (const s of [-1, 1]) {
        const a = grp(B, s * .5, .28, -.02);
        for (let i = 0; i < 4; i++)
            put(a, BALL, [down, dark, down, acc][i], s * (.06 + i * .05), -.12 - i * .1, -.04 - i * .07, [.09, .26 - i * .035, .16 - i * .02], [.35, 0, s * (.5 - i * .06)]);
        rig.arms.push(a);
    }
    const H = rig.head = grp(B, 0, .84, .08);
    put(H, BALL, down, 0, 0, 0, [.46, .42, .44]);
    for (const s of [-1, 1])
        put(H, BALL, belly, s * .24, -.12, .26, [.17, .13, .14]);
    put(H, new T.ConeGeometry(.17, .46, 12), beak, 0, -.04, .58, [1.15, 1, .75], [Math.PI / 2 + .12, 0, 0]);
    rig.jaw = grp(H, 0, -.13, .36);
    put(rig.jaw, new T.ConeGeometry(.12, .32, 10), M(new T.Color(0xd9822b), { roughness: .5 }), 0, -.02, .14, [1.15, 1, .5], [Math.PI / 2, 0, 0]);
    eyes(rig, H, .22, .12, .3, .17, p, { turn: .42, iris: p.accent, brow: false });
    rig.eyes[b.seed & 1].scale.setScalar(.25); // one eye never matches
    if (KB.isPure(b))
        put(H, crack(.47, 1, 0, Math.PI * .36, true), shell, .03, .1, -.05, 1, [-.16, 0, -.2]); // a cap of eggshell, unless its subtype brings a hat
    for (let i = 0; i < 3; i++) {
        const f = grp(H, (i - 1) * .06, .36, -.2);
        put(f, tube([V(0, 0, 0), V((i - 1) * .06, .16, -.1), V((i - 1) * .12, .22 + (i === 1 ? .1 : 0), -.26)], [.05, .045, .012], 8, 6), i === 1 ? acc : dark);
        rig.ears.push(f);
    }
    let q = grp(B, 0, .02, -.55);
    q.rotation.x = .25;
    for (let i = 0; i < 3; i++) {
        rig.tail.push(q);
        for (const s of [-1, 0, 1])
            put(q, BALL, (i + s) % 2 ? dark : down, s * .1, 0, -.16, [.085, .03, .22], [0, -s * .16, 0]);
        if (i < 2) {
            q = grp(q, 0, 0, -.26);
            q.rotation.x = .12;
        }
    }
};
// Built from as few triangles as it can get away with, with its wireframe showing.
BUILD.polygoat = (rig, p, b) => {
    const r = KB.rngFrom(b.seed), facet = (c) => M(c, { flatShading: true, roughness: .8 }), wool = [p.main, mix(p.main, p.light, .35), mix(p.main, p.dark, .3)].map(facet), pale = facet(p.light), dark = facet(p.dark), horn = facet(p.paper), wire = new T.LineBasicMaterial({ color: p.accent.clone().convertSRGBToLinear() });
    const edges = (m) => { const l = new T.LineSegments(new T.EdgesGeometry(m.geometry, 1), wire); l.scale.setScalar(1.012); m.add(l); return m; };
    const lump = (g, size, mat, x, y, z, s = [1, 1, 1]) => edges(put(g, new T.IcosahedronGeometry(size, 0), mat, x, y, z, s, [r() * .4, r() * 6, 0]));
    const B = rig.body = grp(rig.root, 0, 1.05, 0);
    lump(B, .62, wool[0], 0, .02, .26, [.95, .95, 1]);
    lump(B, .6, wool[1], 0, 0, -.34, [.95, .9, 1]);
    lump(B, .36, pale, 0, -.2, .58, [.9, 1.1, .8]);
    for (const [x, z] of [[-.32, .42], [.32, .42], [-.32, -.46], [.32, -.46]]) {
        const g = grp(B, x, -.3, z);
        put(g, cyl(.19, .11, .56, 5), wool[2], 0, -.2, 0);
        put(g, cyl(.13, .17, .22, 4), dark, 0, -.63, .02, 1, [0, Math.PI / 4, 0]);
        rig.legs.push(g);
    }
    const H = rig.head = grp(B, 0, .66, .72);
    put(H, cyl(.24, .36, .5, 5), wool[0], 0, -.26, -.2, 1, [.6, 0, 0]);
    edges(put(H, new T.DodecahedronGeometry(.4, 0), wool[1], 0, .06, 0, [.92, .95, .95]));
    edges(put(H, cyl(.17, .3, .46, 5), pale, 0, -.06, .4, [1, 1, .85], [Math.PI / 2 + .15, 0, 0]));
    put(H, new T.OctahedronGeometry(.09), dark, 0, 0, .64, [1.3, .8, .7]);
    put(H, new T.ConeGeometry(.12, .36, 4), horn, 0, -.38, .36, [1, 1, .8], [Math.PI - .15, Math.PI / 4, 0]); // beard
    eyes(rig, H, .22, .14, .29, .14, p, { turn: .5, iris: p.accent, brow: .3 });
    for (const s of [-1, 1]) {
        let q = grp(H, s * .2, .34, -.06);
        q.rotation.set(-.5, 0, -s * .3);
        for (let i = 0; i < 4; i++) {
            put(q, cyl(.105 - i * .026, .13 - i * .026, .24, 5), i % 2 ? pale : horn, 0, .1, 0);
            if (i < 3) {
                q = grp(q, 0, .2, 0);
                q.rotation.set(-.55, 0, -s * .12);
            }
        } // horns that sweep back
        const e = grp(H, s * .36, .1, -.06);
        put(e, new T.ConeGeometry(.11, .36, 4), wool[2], s * .14, -.05, 0, [1, 1, .5], [0, 0, -s * 1.9]);
        rig.ears.push(e);
    }
    const q = grp(B, 0, .3, -.86);
    rig.tail.push(q);
    put(q, new T.OctahedronGeometry(.17), pale, 0, .08, -.06, [.8, 1.3, .8], [-.5, 0, 0]);
};
// Ink and paper on long legs. Its antlers are a letter, and which one depends on the file.
BUILD.fontelope = (rig, p, b) => {
    const letters = canvasTex(256, 256, (g, w, h) => { const r = KB.rngFrom(b.seed); g.fillStyle = css(p.paper); g.fillRect(0, 0, w, h); g.fillStyle = css(p.main); for (let i = 0; i < 46; i++) {
        g.globalAlpha = .35 + r() * .55;
        g.font = `${r() < .5 ? 'italic ' : ''}700 ${16 + Math.floor(r() * 26)}px Georgia, serif`;
        g.fillText('aegkqrsy&RQ'[Math.floor(r() * 11)], r() * w, r() * h);
    } });
    const coat = M(new T.Color(0xffffff), { map: letters, roughness: .85 }), plain = M(p.paper, { roughness: .85 }), ink = M(p.ink, { roughness: .35 }), main = M(p.main, { roughness: .6 }), acc = M(p.accent, { roughness: .35, emissive: p.accent, emissiveIntensity: .2 });
    const B = rig.body = grp(rig.root, 0, 1.02, 0);
    put(B, lathe([[0, -.78], [.3, -.7], [.4, -.35], [.33, .1], [.42, .5], [0, .74]]), coat, 0, 0, -.02, [.92, 1, 1.02], [Math.PI / 2, 0, 0]);
    put(B, BALL, main, 0, .24, -.12, [.33, .2, .6]);
    for (const [x, z] of [[-.23, .44], [.23, .44], [-.23, -.5], [.23, -.5]]) {
        const g = grp(B, x, -.14, z);
        put(g, tube([V(0, .1, 0), V(0, -.28, z > 0 ? .03 : -.07), V(0, -.75, 0)], [.17, .085, .06], 12, 10), plain);
        put(g, tube([V(0, -.4, z > 0 ? .02 : -.04), V(0, -.75, 0)], [.08, .068], 5, 10), ink);
        put(g, rbox(.26, .07, .3, .03), ink, 0, -.82, .03);
        rig.legs.push(g);
    } // every foot has its serif
    const H = rig.head = grp(B, 0, .7, .64);
    put(H, tube([V(0, -.72, -.32), V(0, -.4, -.12), V(0, -.06, -.06)], [.32, .2, .17], 14, 14), coat);
    put(H, tube([V(0, -.62, -.02), V(0, -.38, .06), V(0, -.14, .08)], [.17, .1, .06], 10, 10), main);
    put(H, BALL, plain, 0, .06, 0, [.27, .27, .32]);
    put(H, lathe([[0, -.3], [.12, -.26], [.17, 0], [.22, .26], [0, .34]], 18), plain, 0, -.02, .3, [1, 1, .9], [-Math.PI / 2 + .22, 0, 0]);
    put(H, BALL, ink, 0, -.05, .58, [.1, .075, .07]);
    put(H, rbox(.12, .04, .5, .02), main, 0, .16, .28, 1, [.32, 0, 0]);
    eyes(rig, H, .19, .1, .17, .12, p, { turn: .75, iris: p.main, brow: false });
    for (const s of [-1, 1]) {
        const e = grp(H, s * .22, .16, -.1);
        put(e, BALL, plain, s * .2, .04, 0, [.24, .09, .05], [0, 0, s * .35]);
        put(e, BALL, main, s * .2, .04, .03, [.17, .05, .035], [0, 0, s * .35]);
        rig.ears.push(e);
    }
    // the antlers together make a capital: V, U, Y or H
    const shape = Math.floor(b.seed / 7) % 4, antlers = grp(H, 0, .24, -.1);
    antlers.rotation.x = -.18;
    antlers.scale.setScalar(.78);
    const serif = (g, x, y, w = .36) => put(g, rbox(w, .065, .13, .03), acc, x, y, 0);
    for (const s of [-1, 1]) {
        const path = [[V(s * .1, 0, 0), V(s * .24, .45, 0), V(s * .42, .98, 0)], [V(s * .1, 0, 0), V(s * .32, .2, 0), V(s * .37, .98, 0)], [V(s * .07, 0, 0), V(s * .08, .4, 0), V(s * .42, .98, 0)], [V(s * .16, 0, 0), V(s * .29, .3, 0), V(s * .3, .98, 0)]][shape];
        put(antlers, tube(path, s < 0 ? [.075, .085, .075] : [.05, .042, .035], 18, 10), ink);
        serif(antlers, path[2].x, 1.0); // one thick stroke and one thin, as a serif letter has
    }
    if (shape === 3)
        put(antlers, rbox(.62, .06, .08, .03), ink, 0, .55, 0);
    const q = grp(B, 0, .22, -.74);
    q.rotation.x = -.35;
    rig.tail.push(q);
    put(q, tube([V(0, 0, 0), V(0, .04, -.16), V(0, -.06, -.34)], [.07, .06, .03], 8, 8), plain);
    put(q, BALL, ink, 0, -.1, -.38, [.07, .12, .07]);
};
// A lynx that trails its own chain.
BUILD.hyperlynx = (rig, p, b) => {
    const fur = M(new T.Color(0xffffff), { map: hide(p.main, p.dark, b.seed), roughness: .9 }), pale = M(p.light, { roughness: .9 }), acc = M(p.accent, { roughness: .3, emissive: p.accent, emissiveIntensity: .25 }), steel = M(mix(p.light, new T.Color(0xc9d2de), .7), { metalness: .65, roughness: .3 });
    const B = rig.body = grp(rig.root, 0, .98, 0);
    put(B, lathe([[0, -.74], [.3, -.66], [.38, -.3], [.31, .1], [.42, .48], [0, .72]]), fur, 0, 0, 0, [.95, 1, 1], [Math.PI / 2, 0, 0]);
    put(B, BALL, pale, 0, -.06, .5, [.3, .34, .24]);
    for (const [x, z] of [[-.26, .42], [.26, .42], [-.28, -.44], [.28, -.44]])
        leg(rig, B, x, -.14, z, .8, z > 0 ? .12 : .14, fur, pale, 1.45);
    put(B, new T.TorusGeometry(.3, .055, 10, 26), acc, 0, .3, .5, 1, [.9, 0, 0]);
    const H = rig.head = grp(B, 0, .6, .6);
    put(H, BALL, fur, 0, .02, 0, [.44, .38, .38]);
    put(H, BALL, pale, 0, -.12, .28, [.2, .15, .17]);
    put(H, new T.OctahedronGeometry(.065), M(p.ink), 0, -.05, .45, [1.3, .8, .8]);
    for (const s of [-1, 1]) {
        put(H, flat([[0, .12], [.34, -.02], [.24, -.12], [.3, -.26], [0, -.24]], .05), pale, s * .3, -.04, .04, [s, 1, 1], [0, 0, -s * .1]); // ruff
        for (const y of [-.1, -.15])
            put(H, cyl(.007, .007, .36, 4), M(p.ink), s * .32, y, .34, 1, [0, 0, s * (1.45 + (y + .12) * 3)]);
        const e = grp(H, s * .25, .26, -.04);
        e.rotation.z = -s * .22;
        put(e, new T.ConeGeometry(.15, .42, 4), fur, 0, .14, 0, [1, 1, .55], [0, Math.PI / 4, 0]);
        put(e, new T.ConeGeometry(.03, .3, 5), M(p.ink), 0, .44, -.02, 1, [-.12, 0, 0]);
        rig.ears.push(e);
    }
    eyes(rig, H, .19, .08, .28, .13, p, { turn: .4, iris: p.accent, brow: .32 });
    let q = grp(B, 0, .14, -.68);
    q.rotation.x = .75;
    for (let i = 0; i < 6; i++) {
        rig.tail.push(q);
        const g = put(q, new T.TorusGeometry(.115, .036, 8, 18), i === 5 ? acc : steel, 0, 0, -.12, [.72, 1.25, 1], [Math.PI / 2, i % 2 ? Math.PI / 2 : 0, 0]);
        g.rotation.order = 'YXZ';
        g.rotation.set(Math.PI / 2, 0, 0);
        if (i % 2)
            g.rotation.set(0, Math.PI / 2, Math.PI / 2);
        if (i < 5) {
            q = grp(q, 0, 0, -.2);
            q.rotation.x = .14;
        }
    }
};
// A mushroom that waits. The ring over its cap is never finished.
BUILD.loadstool = (rig, p, b) => {
    const r = KB.rngFrom(b.seed), stem = M(new T.Color(0xffffff), { map: hide(p.paper, p.light, b.seed), roughness: .95 }), cap = M(p.main, { roughness: .45 }), gill = M(p.light, { roughness: 1 }), spot = M(p.paper, { roughness: .8 }), dark = M(p.dark);
    const B = rig.body = grp(rig.root, 0, .72, 0);
    put(B, lathe([[0, -.5], [.44, -.46], [.52, -.2], [.4, .2], [.33, .55], [0, .6]]), stem, 0, 0, 0);
    put(B, new T.TorusGeometry(.42, .07, 8, 28), gill, 0, .16, 0, [1, 1, .6], [Math.PI / 2, 0, 0]);
    for (const s of [-1, 1])
        leg(rig, B, s * .24, -.38, .06, .3, .13, stem, dark, 1.5);
    for (const s of [-1, 1]) {
        const a = grp(B, s * .42, .08, .06);
        put(a, tube([V(0, 0, 0), V(s * .16, -.12, .08), V(s * .18, -.3, .16)], [.075, .07, .09], 10, 8), stem);
        rig.arms.push(a);
    }
    const H = rig.head = grp(B, 0, .52, .02);
    eyes(rig, H, .16, -.14, .34, .13, p, { turn: .3, iris: p.main, brow: false });
    put(H, tube([V(-.08, -.34, .42), V(0, -.38, .44), V(.08, -.34, .42)], [.016, .02, .016], 8, 6), M(p.ink));
    put(H, lathe([[0, .72], [.3, .68], [.66, .42], [.86, .06], [.8, -.03], [.4, .02], [0, .04]], 36), cap);
    put(H, cyl(.78, .34, .1, 30), gill, 0, -.03, 0);
    for (let i = 0; i < 9; i++) {
        const a = i * 2.4 + r(), k = .3 + (i / 9) * .95, rad = Math.sin(k) * .84, y = Math.cos(k) * .69 + .02;
        put(H, BALL, spot, Math.cos(a) * rad, y, Math.sin(a) * rad, [.09 + r() * .06, .04, .09 + r() * .06], [Math.sin(a) * k, 0, -Math.cos(a) * k]);
    }
    rig.halo = grp(H, 0, 1.0, 0);
    for (let i = 0; i < 9; i++) {
        const a = i / 10 * 6.283, c = mix(p.dark, p.accent, i / 8);
        put(rig.halo, rbox(.08, .07, .17, .03), M(c, { emissive: c, emissiveIntensity: .2 + i * .08 }), Math.sin(a) * .34, 0, Math.cos(a) * .34, 1, [0, a, 0]).castShadow = false;
    }
    rig.ears.push(grp(H));
};
// A boxer, in the box it came in.
BUILD.inboxer = (rig, p, b) => {
    const card = canvasTex(256, 256, (g, w, h) => { const c = mix(p.main, new T.Color(0xc79a62), .5); g.fillStyle = css(c); g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(70,40,10,.12)'; for (let y = 0; y < h; y += 9)
        g.fillRect(0, y, w, 3); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(w * .43, 0, w * .14, h); g.strokeStyle = css(p.ink); g.lineWidth = 6; g.strokeRect(24, 150, 74, 52); g.beginPath(); g.moveTo(24, 150); g.lineTo(61, 182); g.lineTo(98, 150); g.stroke(); });
    const box = M(new T.Color(0xffffff), { map: card, roughness: .95, ...DBL }), fur = M(new T.Color(0xffffff), { map: hide(mix(p.main, p.dark, .35), p.dark, b.seed, 'fur'), roughness: .95 }), pale = M(p.paper, { roughness: .9 }), dark = M(p.dark), glove = M(p.accent, { roughness: .3 }), white = M(new T.Color(0xfffaf0));
    const B = rig.body = grp(rig.root, 0, 1.0, 0);
    put(B, rbox(1.14, .92, .92, .05), box, 0, -.06, 0);
    for (const s of [-1, 1]) {
        put(B, rbox(.44, .035, .9, .015), box, s * .74, .42, 0, 1, [0, 0, s * .45]);
        put(B, rbox(1.08, .035, .3, .015), box, 0, .44, s * .56, 1, [-s * .55, 0, 0]);
    }
    put(B, lathe([[0, 0], [.4, 0], [.42, .3], [.28, .55], [0, .6]]), fur, 0, .2, 0);
    put(B, BALL, pale, 0, .5, .24, [.2, .2, .14]);
    for (const s of [-1, 1])
        leg(rig, B, s * .3, -.42, .04, .56, .15, fur, dark, 1.45);
    for (const s of [-1, 1]) {
        const a = grp(B, s * .5, .46, .12);
        put(a, tube([V(0, 0, 0), V(s * .24, -.12, .12), V(s * .2, -.04, .42)], [.13, .11, .1], 12, 10), fur);
        put(a, cyl(.13, .13, .12, 16), white, s * .2, -.02, .44, 1, [Math.PI / 2, 0, 0]);
        put(a, BALL, glove, s * .18, .02, .62, [.21, .22, .23]);
        put(a, BALL, glove, s * .02, .08, .58, [.09, .1, .13]);
        rig.arms.push(a);
    }
    const H = rig.head = grp(B, 0, 1.02, .1);
    put(H, rbox(.66, .58, .54, .22), fur);
    put(H, rbox(.42, .3, .3, .13), pale, 0, -.12, .3);
    put(H, BALL, M(p.ink), 0, 0, .46, [.1, .07, .06]);
    for (const s of [-1, 1])
        put(H, BALL, pale, s * .11, -.19, .4, [.13, .12, .1]);
    rig.jaw = grp(H, 0, -.28, .2);
    put(rig.jaw, rbox(.34, .1, .3, .05), dark, 0, 0, .1);
    for (const s of [-1, 1])
        put(rig.jaw, new T.ConeGeometry(.03, .09, 6), white, s * .1, .07, .22);
    eyes(rig, H, .18, .12, .24, .12, p, { turn: .2, iris: p.accent, brow: .4 });
    for (const s of [-1, 1]) {
        const e = grp(H, s * .27, .25, -.06);
        put(e, flat([[0, 0], [.2, .04], [.16, -.2]], .05), dark, 0, 0, 0, [s, 1, 1]);
        rig.ears.push(e);
    }
    const q = grp(B, 0, .3, -.5);
    rig.tail.push(q);
    put(q, BALL, fur, 0, .04, -.05, [.08, .08, .14]);
};
// A whale the size of everything you forgot to delete. It swims through the air, and files show through its side.
BUILD.cachalot = (rig, p, b) => {
    rig.hover = .32;
    const r = KB.rngFrom(b.seed), skin = M(new T.Color(0xffffff), { map: hide(p.main, p.dark, b.seed), roughness: .55 }), pale = M(p.light, { roughness: .7 }), dark = M(p.dark, { roughness: .5 }), acc = M(p.accent, { roughness: .3, emissive: p.accent, emissiveIntensity: .35 }), white = M(new T.Color(0xfffaf0));
    const B = rig.body = grp(rig.root, 0, 1.12, 0);
    put(B, lathe([[0, -1.25], [.16, -1.2], [.36, -.7], [.56, -.1], [.6, .4], [0, .55]]), skin, 0, 0, -.1, [1, 1, 1], [Math.PI / 2, 0, 0]);
    put(B, BALL, pale, 0, -.2, .0, [.46, .42, .8]);
    for (let i = 0; i < 5; i++) {
        const x = (i - 2) * .16;
        put(B, tube([V(x, -.5, .5), V(x * 1.05, -.63, .0), V(x * .8, -.48, -.5)], [.012, .018, .01], 10, 5), dark).castShadow = false;
    }
    for (const s of [-1, 1]) {
        const a = grp(B, s * .5, -.2, .15);
        put(a, BALL, dark, s * .3, -.08, -.06, [.4, .07, .2], [0, s * .5, -s * .35]);
        rig.arms.push(a);
        for (let i = 0; i < 4; i++)
            put(B, rbox(.04, .17, .13, .015), i % 2 ? white : acc, s * (.55 - i * .035), .1 + (i % 2) * .1, .0 - i * .19, 1, [(r() - .5) * .8, s * (.1 + i * .05), 0]);
    } // what it swallowed
    const H = rig.head = grp(B, 0, .04, .5);
    put(H, rbox(1.14, .98, .96, .36), skin, 0, .1, .22);
    put(H, BALL, dark, 0, .59, .3, [.12, .03, .16]);
    rig.jaw = grp(H, 0, -.32, .1);
    put(rig.jaw, rbox(.86, .16, .9, .08), pale, 0, -.05, .24);
    for (let i = 0; i < 4; i++)
        for (const s of [-1, 1])
            put(rig.jaw, new T.ConeGeometry(.032, .1, 6), white, s * .34, .06, .06 + i * .19);
    eyes(rig, H, .36, .16, .62, .15, p, { turn: .5, iris: p.accent, brow: .1 });
    const spout = grp(H, 0, .6, .3);
    for (const s of [-1, 0, 1])
        put(spout, tube([V(0, 0, 0), V(s * .06, .24, 0), V(s * .24, .34 - Math.abs(s) * .08, 0)], [.05, .045, .015], 10, 7), acc).castShadow = false;
    rig.ears.push(spout);
    let q = grp(B, 0, .04, -1.2);
    q.rotation.x = .75;
    rig.tail.push(q);
    put(q, tube([V(0, 0, .16), V(0, .02, -.2), V(0, .06, -.46)], [.19, .14, .09], 10, 12), skin);
    q = grp(q, 0, .06, -.4);
    rig.tail.push(q);
    for (const s of [-1, 1])
        put(q, BALL, dark, s * .3, 0, -.12, [.38, .06, .2], [0, s * .5, s * .15]);
};
/* ---------- subtype dress: a feature borrowed from another creature, or a theme's costume ----------
   Head tops and backs sit in different places on each body: [x, y, z, size] and [x, y, z, size, how far it faces backwards]. */
const TOP = { dogear: [0, .46, .02, .8], pixmoth: [0, .34, 0, .82], subwoof: [0, .33, 0, 1], reeltail: [0, .36, .02, .8], brackrab: [0, .27, -.38, 1.05], zipodillo: [0, .42, 0, .72], tabulisk: [0, .43, .02, 1.05], daemote: [0, .47, 0, .95], kilokoo: [0, .4, -.04, .8], polygoat: [0, .36, -.1, .82], fontelope: [0, .3, -.08, .68], hyperlynx: [0, .34, -.06, .8], loadstool: [0, .72, 0, .8], inboxer: [0, .34, -.04, .85], cachalot: [0, .62, .22, .95] };
const BACK = { dogear: [0, .5, -.35, .8, 0], pixmoth: [0, -.05, -.34, .7, 1], subwoof: [0, .66, -.3, 1, 0], reeltail: [0, .3, -.36, .85, .75], brackrab: [0, .46, -.32, .85, .5], zipodillo: [0, .7, -.42, .8, .35], tabulisk: [0, .42, -.5, 1, 1], daemote: [0, .12, -.46, .85, 1], kilokoo: [0, .18, -.5, .75, .8], polygoat: [0, .6, -.3, .95, 0], fontelope: [0, .42, -.4, .75, 0], hyperlynx: [0, .42, -.3, .75, 0], loadstool: [0, .1, -.42, .7, 1], inboxer: [0, .1, -.5, .85, 1], cachalot: [0, .56, -.5, .85, .12] };
function dress(rig, p, b) {
    const sub = KB.subOf(b);
    if (sub === b.fam)
        return;
    const [hx, hy, hz, hs] = TOP[b.fam], [bx, by, bz, bs, up] = BACK[b.fam];
    const H = grp(b.fam === 'brackrab' ? rig.body : rig.head, hx, hy, hz), K = grp(rig.body, bx, by, bz);
    H.scale.setScalar(hs);
    K.scale.setScalar(bs);
    K.rotation.x = -up * Math.PI / 2; // in K, +y points out of the back
    const main = M(p.main), dark = M(p.dark), light = M(p.light), acc = M(p.accent, { roughness: .35, emissive: p.accent, emissiveIntensity: .15 + (p.shine || 0) * .7 }), metal = M(new T.Color(0xc3c9d4), { metalness: .7, roughness: .28 }), brass = M(new T.Color(0xe3b75a), { metalness: .75, roughness: .3 }), black = M(new T.Color(0x17161d), { roughness: .5 }), white = M(new T.Color(0xfffaf0));
    const sway = rig.sway = [], flicker = rig.flicker = [];
    const wear = {
        dogear() {
            for (const s of [-1, 1]) {
                const e = grp(H, s * .3, -.04, -.04);
                e.rotation.z = -s * .4;
                put(e, flat([[-.2, 0], [.2, 0], [.2, .42], [0, .66], [-.2, .66]], .04), white);
                for (let i = 0; i < 3; i++)
                    put(e, CUBE, dark, 0, .12 + i * .13, .06, [.24, .025, .02]);
                put(e, flat([[0, 0], [.22, 0], [0, .26]], .03), acc, 0, .41, .06);
                if (s < 0)
                    e.scale.x = -1;
            }
            for (let i = 0; i < 3; i++)
                put(K, rbox(.6, .035, .46, .02), i % 2 ? light : white, (i - 1) * .06, .06 + i * .07, 0, 1, [.06, i * .5 - .4, .05]);
        },
        pixmoth() {
            const mats = [main, light, acc, dark];
            for (const s of [-1, 1]) {
                const w = grp(K, s * .12, .08, 0);
                w.rotation.x = up * Math.PI / 2 - .25;
                for (let x = 0; x < 5; x++)
                    for (let y = 0; y < 5; y++) {
                        if (Math.hypot(x - 1.9, y - 2.2) > 2.5)
                            continue;
                        put(w, rbox(.17, .17, .05, .025), mats[Math.hypot(x - 2, y - 2) < 1.1 ? (x + y) % 2 ? 2 : 3 : (x + y) % 3 ? 0 : 1], s * (.1 + x * .18), .02 + y * .18, 0);
                    }
                sway.push([w, s]);
                put(H, tube([V(s * .1, -.05, .1), V(s * .2, .3, .2), V(s * .42, .46, .28)], [.03, .025, .045], 10, 6), dark);
            }
        },
        subwoof() {
            const band = put(H, new T.TorusGeometry(.5, .05, 10, 28, Math.PI), metal, 0, -.42, 0);
            band.scale.y = 1.06;
            for (const s of [-1, 1]) {
                put(H, cyl(.21, .21, .16, 22), black, s * .52, -.42, 0, 1, [0, 0, Math.PI / 2]);
                put(H, cyl(.13, .13, .2, 22), acc, s * .53, -.42, 0, 1, [0, 0, Math.PI / 2]);
            }
            put(K, cyl(.38, .42, .2, 28), dark, 0, .08, 0);
            put(K, new T.TorusGeometry(.34, .045, 10, 28), metal, 0, .19, 0, 1, [Math.PI / 2, 0, 0]);
            put(K, BALL, acc, 0, .18, 0, [.17, .09, .17]);
        },
        reeltail() {
            for (let i = 0; i < 4; i++)
                put(H, new T.ConeGeometry(.1 - i * .012, .32 - i * .04, 4), acc, 0, .1 - i * .09, .1 - i * .16, [.5, 1, 1.3], [-.25 - i * .3, 0, 0]);
            let q = grp(K, 0, .02, 0);
            q.rotation.x = up * Math.PI / 2 - .5;
            for (let i = 0; i < 5; i++) {
                put(q, rbox(.34, .05, .3, .02), black, 0, 0, -.15);
                put(q, CUBE, i % 2 ? acc : light, 0, .03, -.15, [.2, .02, .2]);
                for (const s of [-1, 1])
                    for (const z of [-.07, -.22])
                        put(q, CUBE, white, s * .135, .03, z, [.045, .02, .05]);
                sway.push([q, 0]);
                if (i < 4) {
                    q = grp(q, 0, 0, -.3);
                    q.rotation.x = [.5, .1, -.35, -.5][i];
                }
            }
        },
        brackrab() {
            const brace = tube([V(.2, .44, 0), V(.06, .4, 0), V(.03, .2, 0), V(-.09, .1, 0), V(.03, 0, 0), V(.06, -.2, 0), V(.2, -.24, 0)], [.03, .07, .075, .085, .075, .07, .03], 30, 10);
            for (const s of [-1, 1])
                put(H, brace, dark, s * .36, .2, -.04, 1, [0, s > 0 ? Math.PI : 0, 0]);
            [[-.22, .3], [.02, .38], [-.1, .2], [.14, .26]].forEach(([x, w], i) => put(K, rbox(w, .07, .09, .03), i % 2 ? acc : light, x + .06, .03, .24 - i * .16));
        },
        zipodillo() {
            for (let i = 0; i < 9; i++)
                for (const s of [-1, 1])
                    put(K, CUBE, brass, s * .055 + (i % 2 ? .02 : -.02), .04, .42 - i * .1, [.09, .06, .07]);
            for (const s of [-1, 1])
                put(K, rbox(.16, .05, .92, .02), dark, s * .17, .01, 0);
            put(K, rbox(.2, .11, .2, .04), brass, 0, .08, .44);
            put(K, new T.TorusGeometry(.09, .03, 8, 18), brass, 0, .1, .6, [1, 1.5, 1], [Math.PI / 2 - .4, 0, 0]);
            for (let i = 0; i < 3; i++)
                put(H, new T.TorusGeometry(.36 - i * .05, .06, 8, 22, Math.PI), i % 2 ? dark : main, 0, -.3 + i * .02, .16 - i * .15, [1, .95, 1.6]);
        },
        tabulisk() {
            const r = KB.rngFrom(b.seed), bx2 = rbox(.27, .27, .27, .03), num = (c) => M(new T.Color(0xffffff), { map: canvasTex(64, 64, (g, w) => { g.fillStyle = css(c); g.fillRect(0, 0, w, w); g.strokeStyle = g.fillStyle = css(p.ink); g.lineWidth = 4; g.strokeRect(2, 2, w - 4, w - 4); g.font = '700 28px monospace'; g.textAlign = 'center'; g.fillText('' + Math.floor(r() * 99), 32, 42); }) }), ms = [num(p.light), num(p.paper), num(p.main)];
            for (let x = -1; x < 2; x++) {
                put(H, bx2, x ? ms[(x + 1) % 3] : acc, x * .28, .1 + (x ? 0 : .1), -.02, .92);
                for (let z = -1; z < 2; z++)
                    if (r() < .85)
                        put(K, bx2, r() < .15 ? acc : ms[(x + z + 3) % 3], x * .28, .06 + r() * .14, z * .28);
            }
        },
        daemote() {
            for (const s of [-1, 1])
                put(H, tube([V(s * .26, -.12, 0), V(s * .44, .14, 0), V(s * .36, .44, .06)], [.13, .09, .012], 12, 10), dark);
            const o = rig.spin = grp(H, 0, .56, 0);
            put(o, new T.TorusGeometry(.36, .035, 8, 32), acc, 0, 0, 0, 1, [Math.PI / 2, 0, 0]);
            for (let i = 0; i < 6; i++)
                put(o, rbox(.1, .08, .12, .02), dark, Math.cos(i * 1.047) * .36, 0, Math.sin(i * 1.047) * .36, 1, [0, -i * 1.047, 0]);
        },
        kilokoo() {
            const r = KB.rngFrom(b.seed ^ 5), egg = M(new T.Color(0xffffff), { roughness: .55, ...DBL, map: canvasTex(128, 64, (g, w, h) => { g.fillStyle = css(p.paper); g.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) {
                    g.fillStyle = css(i % 4 ? p.dark : p.accent);
                    g.beginPath();
                    g.ellipse(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3, 0, 0, 7);
                    g.fill();
                } }) });
            const piece = (rad, to) => { const g = new T.SphereGeometry(rad, 18, 8, 0, 6.283, 0, to), P = g.attributes.position; for (let i = 0; i < 19; i++)
                P.setY(8 * 19 + i, P.getY(8 * 19 + i) + (i % 18 % 2 ? .07 : -.07)); g.computeVertexNormals(); return g; };
            put(H, piece(.44, 1.25), egg, 0, -.26, -.03, 1, [-.1, 0, .16]);
            put(K, piece(.46, 1.2), egg, 0, -.22, 0, [1, 1, 1.1]);
            for (const s of [-1, 0, 1]) {
                const f = grp(K, s * .14, .12, -.2);
                put(f, BALL, s ? dark : acc, 0, .05, -.26, [.085, .035, .3], [.25, 0, 0]);
                f.rotation.y = -s * .3;
                sway.push([f, 0]);
            }
        },
        polygoat() {
            const f = (c) => M(c, { flatShading: true }), a = f(p.dark), c = f(p.accent);
            for (const s of [-1, 1]) {
                let q = grp(H, s * .28, -.06, -.02);
                q.rotation.set(-.4, 0, -s * .4);
                for (let i = 0; i < 3; i++) {
                    put(q, cyl(.1 - i * .035, .135 - i * .035, .26, 5), i % 2 ? c : a, 0, .1, 0);
                    if (i < 2) {
                        q = grp(q, 0, .21, 0);
                        q.rotation.x = -.6;
                    }
                }
            }
            for (let i = 0; i < 4; i++)
                put(K, new T.TetrahedronGeometry(.24 - i * .025), i % 2 ? c : a, (i % 2 - .5) * .12, .08, .32 - i * .24, 1, [i, i * 1.7, .6]);
        },
        fontelope() {
            for (const s of [-1, 1]) {
                put(H, tube([V(s * .12, -.1, 0), V(s * .2, .24, 0), V(s * .36, .6, 0)], s < 0 ? [.07, .075, .065] : [.05, .04, .032], 14, 8), black);
                put(H, rbox(.3, .06, .12, .025), acc, s * .36, .62, 0);
            }
            const g = grp(K, 0, .02, 0);
            g.rotation.x = up * Math.PI / 2;
            for (const x of [.02, .17])
                put(g, rbox(.07, .72, .08, .025), black, x, .34, 0);
            put(g, rbox(.32, .07, .08, .025), black, .06, .7, 0);
            put(g, cyl(.19, .19, .09, 22), acc, -.08, .53, 0, 1, [Math.PI / 2, 0, 0]);
        },
        hyperlynx() {
            for (const s of [-1, 1]) {
                put(H, new T.ConeGeometry(.15, .4, 4), main, s * .3, .06, -.02, [1, 1, .55], [0, Math.PI / 4, -s * .25]);
                put(H, new T.ConeGeometry(.03, .28, 5), black, s * .37, .34, -.02, 1, [0, 0, -s * .25]);
            }
            for (let i = 0; i < 6; i++)
                put(K, new T.TorusGeometry(.12, .036, 8, 16), i % 2 ? acc : metal, Math.sin(i * 1.1) * .06, .08, .42 - i * .17, [1, 1.3, 1], i % 2 ? [Math.PI / 2, 0, 0] : [0, Math.PI / 2, Math.PI / 2]);
        },
        loadstool() {
            const top = (g, x, y, z, s) => { const m = grp(g, x, y, z); m.scale.setScalar(s); put(m, cyl(.1, .13, .34, 12), white, 0, .1, 0); put(m, new T.SphereGeometry(.36, 22, 8, 0, 6.283, 0, 1.5), acc, 0, .2, 0, [1, .8, 1]); for (let i = 0; i < 5; i++)
                put(m, BALL, white, Math.cos(i * 1.3) * .22, .4, Math.sin(i * 1.3) * .22, [.06, .03, .06]); return m; };
            top(H, 0, -.06, -.02, 1.15);
            for (let i = 0; i < 4; i++)
                top(K, [-.2, .18, 0, .1][i], 0, [.2, .08, -.2, -.42][i], [.6, .8, .7, .45][i]);
        },
        inboxer() {
            put(H, new T.TorusGeometry(.42, .075, 10, 30), acc, 0, -.12, -.02, [1.05, 1.05, 1.5], [Math.PI / 2, 0, 0]);
            const g = grp(K, 0, .14, 0);
            put(g, rbox(.66, .3, .52, .04), M(new T.Color(0xc79a62), { roughness: 1 }));
            put(g, rbox(.12, .32, .54, .02), light);
            put(g, rbox(.5, .03, .34, .01), white, .03, .18, 0, 1, [0, .3, 0]);
            put(g, cyl(.06, .06, .03, 14), acc, .03, .21, 0);
        },
        cachalot() {
            for (const s of [-1, 0, 1])
                put(H, tube([V(0, -.06, 0), V(s * .06, .28, 0), V(s * .28, .4 - Math.abs(s) * .1, 0)], [.06, .055, .015], 10, 8), acc);
            put(K, flat([[-.34, 0], [.3, 0], [.12, .24], [-.24, .5]], .07), dark, -.035, 0, 0, 1, [0, -Math.PI / 2, 0]);
            for (const s of [-1, 1])
                put(K, BALL, main, s * .4, -.02, -.1, [.28, .05, .15], [0, s * .5, -s * .3]);
        },
        clockwork() {
            const gear = (g, rad, m, y) => { put(g, cyl(rad, rad, .08, 20), m, 0, y, 0); for (let i = 0; i < 8; i++)
                put(g, rbox(.1, .08, .12, .02), m, Math.cos(i * .785) * rad * 1.08, y, Math.sin(i * .785) * rad * 1.08, 1, [0, -i * .785, 0]); };
            const o = rig.spin = grp(H, 0, .02, 0);
            gear(o, .36, brass, 0);
            gear(o, .22, dark, .1);
            put(o, BALL, acc, 0, .17, 0, .08);
            const w = grp(K, 0, .1, 0);
            put(w, cyl(.05, .05, .4, 10), brass, 0, .1, 0);
            for (const s of [-1, 1])
                put(w, new T.TorusGeometry(.15, .045, 8, 20), brass, s * .16, .4, 0);
            sway.push([w, 0]);
        },
        overgrown() {
            const leafy = M(new T.Color(0x5fae45), { roughness: .8 }), leaf = (g, x, y, z, a, s = 1) => put(g, BALL, leafy, x, y, z, [.12 * s, .035, .22 * s], [.4, a, 0]);
            for (let i = 0; i < 9; i++)
                leaf(H, Math.sin(i * .7) * .34, -.03 + (i % 2) * .05, Math.cos(i * .7) * .32, i * .7);
            put(H, tube([V(0, 0, 0), V(.03, .2, 0), V(-.02, .36, .02)], [.03, .025, .02], 8, 6), leafy);
            for (let i = 0; i < 6; i++)
                put(H, BALL, acc, Math.cos(i * 1.047) * .13, .42 + Math.sin(i * 1.047) * .13, .02, [.09, .09, .04]);
            put(H, BALL, brass, 0, .42, .05, .075);
            put(K, tube([V(-.1, .05, .5), V(.14, .1, .2), V(-.12, .1, -.1), V(.1, .05, -.42)], [.035, .045, .045, .02], 22, 6), dark);
            for (let i = 0; i < 8; i++)
                leaf(K, (i % 2 ? 1 : -1) * .16, .1, .42 - i * .12, i % 2 ? 1.2 : -1.2, .9);
            put(K, BALL, acc, .06, .18, 0, .09);
        },
        arcade() {
            put(H, rbox(.62, .16, .5, .06), black, 0, .02, 0);
            put(H, cyl(.035, .035, .36, 10), metal, 0, .24, 0, 1, [0, 0, -.14]);
            put(H, BALL, M(new T.Color(0xe0353a), { roughness: .2 }), .05, .46, 0, .13);
            for (const s of [-1, 1])
                put(H, cyl(.06, .06, .06, 14), acc, s * .21, .11, .13);
            const g = grp(K, 0, .12, 0);
            put(g, rbox(.8, .2, .66, .05), black);
            put(g, rbox(.66, .03, .52, .01), M(new T.Color(0x14243c), { roughness: .15 }), 0, .1, 0);
            ['0100010', '0011100', '0110110', '1111111', '1011101', '0101010'].forEach((row, y) => [...row].forEach((on, x) => { if (on === '1')
                put(g, CUBE, acc, (x - 3) * .075, .125, (y - 2.5) * .075, [.07, .02, .07]); }));
        },
        candy() {
            const pink = M(new T.Color(0xff8fb8), { roughness: .3 }), cream = M(new T.Color(0xfff3e2), { roughness: .4 });
            for (let i = 0; i < 4; i++)
                put(H, new T.TorusGeometry(.32 - i * .085, .1 - i * .01, 10, 24), i % 2 ? cream : pink, 0, -.02 + i * .12, 0, 1, [Math.PI / 2 + .06, 0, 0]);
            put(H, BALL, M(new T.Color(0xd8213b), { roughness: .15 }), 0, .46, 0, .11);
            for (let i = 0; i < 12; i++)
                put(H, CUBE, [acc, brass, white][i % 3], Math.cos(i * 2.4) * .3, .06 + (i % 3) * .1, Math.sin(i * 2.4) * .3, [.03, .03, .09], [i, i * 2, 0]);
            const g = grp(K, 0, 0, 0);
            g.rotation.x = up * Math.PI / 2 - .2;
            put(g, cyl(.03, .03, .62, 8), white, 0, .28, 0);
            for (let i = 0; i < 4; i++)
                put(g, new T.TorusGeometry(.27 - i * .075, .05, 10, 26), i % 2 ? cream : acc, 0, .82, 0);
            sway.push([g, 0]);
        },
        gilded() {
            const gold = M(new T.Color(0xf4bd3c), { metalness: .8, roughness: .2 });
            put(H, new T.CylinderGeometry(.38, .33, .2, 24, 1, true), M(new T.Color(0xf4bd3c), { metalness: .8, roughness: .2, ...DBL }), 0, .06, 0);
            for (let i = 0; i < 7; i++) {
                const a = i * .8976;
                put(H, new T.ConeGeometry(.1, .24, 4), gold, Math.cos(a) * .37, .24, Math.sin(a) * .37);
                put(H, BALL, i % 2 ? acc : white, Math.cos(a) * .38, .38, Math.sin(a) * .38, .045);
            }
            const r = KB.rngFrom(b.seed);
            for (let i = 0; i < 20; i++) {
                const a = r() * 6.283, d = r() * .4;
                put(K, cyl(.13, .13, .035, 16), gold, Math.cos(a) * d, .04 + (.4 - d) * .7 * r(), Math.sin(a) * d, 1, [r() - .5, 0, r() - .5]);
            }
        },
        gooey() {
            const goo = M(p.main, { transparent: true, opacity: .78, roughness: .05, emissive: p.main, emissiveIntensity: .25 });
            put(H, new T.SphereGeometry(.44, 24, 10, 0, 6.283, 0, 1.5), goo, 0, -.2, 0, [1.05, .85, 1.02]);
            put(K, BALL, goo, 0, 0, 0, [.46, .2, .5]);
            for (let i = 0; i < 8; i++) {
                const a = i * .785, l = .14 + (i * 7 % 5) * .05;
                put(H, tube([V(Math.cos(a) * .43, -.16, Math.sin(a) * .42), V(Math.cos(a) * .47, -.16 - l * .6, Math.sin(a) * .46), V(Math.cos(a) * .46, -.16 - l, Math.sin(a) * .45)], [.07, .05, .065], 8, 8), goo).castShadow = false;
                put(K, BALL, goo, Math.cos(a) * .42, -.03, Math.sin(a) * .46, [.12, .13, .12]);
            }
            for (let i = 0; i < 4; i++)
                put(i % 2 ? H : K, BALL, acc, (i - 1.5) * .12, .14 + (i % 2) * .04, .05, .05 + (i % 3) * .02);
        },
        halloween() {
            const pumpkin = M(new T.Color(0xf07c1c), { roughness: .5 }), lit = M(new T.Color(0xffd23c), { emissive: new T.Color(0xffb01c), emissiveIntensity: .9 }), leafy = M(new T.Color(0x4f8a35)), bone = M(new T.Color(0xf6efdc), { roughness: .6 }), cloth = M(new T.Color(0xf4f1ff), { roughness: 1, ...DBL }), linen = M(new T.Color(0xe9dcb8), { roughness: 1 }), hat = M(new T.Color(0x2b2038), { roughness: .8, ...DBL });
            const jack = (g, x, y, z, s, lean = 0) => {
                const o = grp(g, x, y, z);
                o.scale.setScalar(s);
                o.rotation.x = lean; // ribs, a stalk, and a face that is lit from the inside
                for (let i = 0; i < 9; i++) {
                    const a = i * .698;
                    put(o, BALL, pumpkin, Math.sin(a) * .17, 0, Math.cos(a) * .17, [.2, .3, .2]);
                }
                put(o, tube([V(0, .22, 0), V(.02, .36, 0), V(.1, .43, 0)], [.06, .045, .05], 8, 7), leafy);
                for (const e of [-1, 1])
                    put(o, flat([[-.075, -.05], [.075, -.05], [0, .09]], .05), lit, e * .13, .05, .335, 1, [0, e * .3, 0]);
                put(o, flat([[-.2, .03], [-.1, -.02], [-.06, .03], [0, -.03], [.06, .03], [.1, -.02], [.2, .03], [.1, -.1], [-.1, -.1]], .05), lit, 0, -.08, .335);
                return o;
            };
            const costume = {
                ghost() {
                    put(H, new T.SphereGeometry(.46, 26, 12, 0, 6.283, 0, 1.45), cloth, 0, -.24, -.06, [1.08, 1.05, 1.05]);
                    for (let i = 0; i < 11; i++) {
                        const a = i * .571;
                        put(H, tube([V(Math.sin(a) * .44, -.26, Math.cos(a) * .42 - .06), V(Math.sin(a) * .5, -.4 - (i % 3) * .05, Math.cos(a) * .47 - .06)], [.12, .07], 6, 8), cloth, 0, 0, 0);
                    }
                    for (const e of [-1, 1])
                        put(H, BALL, black, e * .15, .17, .2, [.07, .1, .05], [-.6, 0, 0]);
                    put(H, BALL, black, 0, .03, .38, [.05, .07, .04]);
                    put(K, new T.SphereGeometry(.5, 24, 10, 0, 6.283, 0, 1.5), cloth, 0, -.12, 0, [.95, .5, 1.1]);
                    for (let i = 0; i < 12; i++) {
                        const a = i * .5236;
                        put(K, BALL, cloth, Math.sin(a) * .46, -.14, Math.cos(a) * .52, [.14, .16 + (i % 2) * .06, .14]);
                    }
                    jack(K, 0, .28, 0, .5, up * Math.PI / 2);
                },
                witch() {
                    const o = grp(H, 0, .02, -.04);
                    o.rotation.set(-.14, 0, .1);
                    put(o, cyl(.62, .66, .045, 30), hat);
                    put(o, cyl(.22, .38, .36, 22), hat, 0, .19, 0);
                    put(o, cyl(.39, .4, .1, 22), acc, 0, .07, 0);
                    put(o, rbox(.17, .15, .05, .02), brass, 0, .08, .39);
                    const tip = grp(o, 0, .36, 0);
                    tip.rotation.z = -.4;
                    put(tip, cyl(.1, .22, .3, 18), hat, 0, .12, 0);
                    put(tip, new T.ConeGeometry(.1, .28, 14), hat, .05, .36, 0, 1, [0, 0, -.6]);
                    const g = grp(K, 0, .1, 0);
                    g.rotation.y = .35;
                    put(g, cyl(.035, .035, 1.2, 8), M(new T.Color(0x8a5a32)), 0, 0, .1, 1, [Math.PI / 2, 0, 0]);
                    for (let i = 0; i < 9; i++)
                        put(g, new T.ConeGeometry(.05, .5, 5), M(new T.Color(0xd2a048)), Math.cos(i * .7) * .07, Math.sin(i * .7) * .07, -.66, 1, [Math.PI / 2 + Math.sin(i * .7) * .2, 0, Math.cos(i * .7) * .2]);
                    put(g, new T.TorusGeometry(.09, .03, 8, 16), acc, 0, 0, -.46);
                },
                pumpkin() {
                    for (let i = 0; i < 9; i++) {
                        const a = i * .698;
                        put(H, BALL, pumpkin, Math.sin(a) * .22, -.06, Math.cos(a) * .22, [.2, .17, .24], [0, a, 0]);
                    }
                    put(H, tube([V(0, .06, 0), V(.02, .3, 0), V(.14, .42, .02)], [.1, .065, .08], 10, 8), leafy);
                    for (const e of [-1, 1])
                        put(H, BALL, leafy, e * .2, .13, .05, [.2, .035, .13], [0, e * .4, e * .25]);
                    jack(K, 0, .2, .1, .85, up * Math.PI / 2 - .1);
                    jack(K, .34, .08, -.28, .45, up * Math.PI / 2);
                    jack(K, -.34, .08, -.2, .4, up * Math.PI / 2);
                },
                vampire() {
                    put(H, new T.SphereGeometry(.42, 24, 10, 0, 6.283, 0, 1.4), black, 0, -.2, -.05, [1.02, .72, 1]);
                    put(H, flat([[-.2, 0], [.2, 0], [0, -.2]], .05), black, 0, -.05, .33, 1, [-.35, 0, 0]);
                    const red = M(p.accent, { roughness: .6, ...DBL }), cape = M(new T.Color(0x17141f), { roughness: .8, ...DBL }), g = grp(K, 0, 0, 0);
                    g.rotation.x = up * Math.PI / 2;
                    for (const e of [-1, 1]) {
                        put(g, flat([[0, 0], [.52, .1], [.44, .5], [.16, .28]], .03), red, 0, .1, .02, [e, 1, 1], [-.2, e * .5, 0]);
                        put(g, flat([[0, 0], [.56, .1], [.47, .55], [.15, .31]], .03), cape, 0, .1, -.03, [e, 1, 1], [-.2, e * .5, 0]);
                    }
                    const q = grp(g, 0, .14, -.06);
                    q.rotation.x = .5;
                    for (let i = -2; i <= 2; i++) {
                        put(q, flat([[-.16, 0], [.16, 0], [.26, -.86], [0, -.74], [-.26, -.86]], .03), cape, i * .22, 0, -Math.abs(i) * -.05, 1, [0, 0, i * .13]);
                        put(q, flat([[-.14, 0], [.14, 0], [.23, -.78], [0, -.68], [-.23, -.78]], .02), red, i * .22, 0, .04 + Math.abs(i) * .05, 1, [0, 0, i * .13]);
                    }
                    put(g, new T.OctahedronGeometry(.09), acc, 0, .2, .14);
                },
                mummy() {
                    for (let i = 0; i < 5; i++)
                        put(H, new T.TorusGeometry(.42 - i * i * .02, .065, 8, 28), linen, 0, -.16 + i * .085, -.03, [1.04, 1.04, 1], [Math.PI / 2 + (i % 2 ? .13 : -.1), (i % 2 ? .1 : -.12), 0]);
                    put(H, BALL, linen, 0, .1, -.03, [.33, .18, .33]);
                    for (let i = 0; i < 6; i++)
                        put(K, rbox(.86 - Math.abs(i - 2.5) * .08, .07, .17, .03), linen, 0, .02 + (i % 2) * .03, .4 - i * .16, 1, [0, i % 2 ? .2 : -.17, 0]);
                    for (const e of [-1, 1]) {
                        let q = grp(e < 0 ? H : K, e * .26, .06, -.32);
                        for (let i = 0; i < 3; i++) {
                            put(q, rbox(.13, .03, .24, .01), linen, 0, 0, -.11);
                            sway.push([q, 0]);
                            q = grp(q, 0, 0, -.22);
                            q.rotation.x = -.4;
                        }
                    }
                    put(H, BALL, acc, 0, .14, .32, [.09, .07, .05]);
                },
                skeleton() {
                    put(H, BALL, bone, 0, .02, -.02, [.37, .2, .36]);
                    for (const e of [-1, 1]) {
                        put(H, BALL, black, e * .14, .09, .22, [.085, .095, .06]);
                        put(H, BALL, acc, e * .14, .09, .27, .035);
                    }
                    put(H, new T.ConeGeometry(.04, .08, 3), black, 0, .01, .34);
                    for (let i = 0; i < 5; i++)
                        put(H, rbox(.055, .07, .04, .01), bone, (i - 2) * .07, -.09, .34 - Math.abs(i - 2) * .02);
                    for (let i = 0; i < 6; i++) {
                        const z = .44 - i * .17;
                        put(K, BALL, bone, 0, .08, z, [.085, .1, .075]);
                        if (i < 5)
                            for (const e of [-1, 1])
                                put(K, tube([V(0, .08, z), V(e * .28, .06, z - .02), V(e * (.48 - i * .03), -.16, z + .03)], [.04, .04, .025], 12, 7), bone);
                    }
                },
                stitched() {
                    put(H, rbox(.72, .2, .62, .06), black, 0, .02, -.02);
                    for (let i = 0; i < 6; i++)
                        put(H, new T.ConeGeometry(.07, .15, 4), black, (i - 2.5) * .125, -.1, .27, 1, [Math.PI, 0, 0]);
                    for (const e of [-1, 1]) {
                        put(H, cyl(.055, .055, .24, 10), metal, e * .44, -.3, -.04, 1, [0, 0, Math.PI / 2]);
                        put(H, cyl(.11, .11, .08, 6), metal, e * .56, -.3, -.04, 1, [0, 0, Math.PI / 2]);
                    }
                    put(K, rbox(.52, .05, .6, .02), acc, 0, .03, .02, 1, [0, .2, 0]);
                    for (let i = 0; i < 7; i++) {
                        put(K, rbox(.2, .05, .03, .01), black, .27, .07, .28 - i * .095, 1, [0, .2, 0]);
                        if (i < 6)
                            put(K, rbox(.2, .05, .03, .01), black, -.27, .07, .22 - i * .095, 1, [0, .2, 0]);
                    }
                    for (const e of [-1, 1]) {
                        put(K, cyl(.035, .05, .4, 8), metal, e * .14, .22, -.42);
                        put(K, BALL, lit, e * .14, .46, -.42, .08);
                    }
                },
            };
            costume[KB.COSTUMES[b.fam]]();
        },
        scifi() {
            put(H, new T.SphereGeometry(.4, 24, 10, 0, 6.283, 0, 1.25), metal, 0, -.24, -.02, [1.12, .8, 1.1]);
            put(H, new T.TorusGeometry(.42, .035, 8, 32), acc, 0, -.13, -.02, [1.1, 1.1, 1], [Math.PI / 2, 0, 0]);
            put(H, cyl(.018, .025, .4, 8), metal, .12, .22, -.05, 1, [0, 0, -.15]);
            flicker.push(put(H, BALL, acc, .155, .45, -.05, .08));
            for (const s of [-1, 1]) {
                const t = grp(K, s * .22, .16, 0);
                put(t, cyl(.15, .15, .55, 18), light, 0, 0, 0, 1, [Math.PI / 2, 0, 0]);
                put(t, BALL, acc, 0, 0, .27, [.15, .15, .1]);
                put(t, new T.TorusGeometry(.155, .025, 8, 20), metal, 0, 0, -.05);
                put(t, cyl(.17, .1, .13, 16), metal, 0, 0, -.33, 1, [Math.PI / 2, 0, 0]);
                flicker.push(put(t, new T.ConeGeometry(.1, .34, 12), acc, 0, 0, -.54, 1, [-Math.PI / 2, 0, 0]));
            }
            put(K, rbox(.3, .12, .4, .04), metal, 0, .08, 0);
        },
        spooky() {
            put(H, cyl(.62, .62, .045, 28), black, 0, -.04, -.02, [1, 1, .95], [-.1, 0, 0]);
            put(H, tube([V(0, -.05, -.02), V(0, .26, -.04), V(.06, .52, -.1), V(.24, .66, -.14)], [.37, .24, .13, .02], 16, 18), M(p.dark, { roughness: 1 }));
            put(H, new T.TorusGeometry(.34, .045, 8, 28), acc, 0, .04, -.02, 1, [Math.PI / 2 - .1, 0, 0]);
            for (let i = 0; i < 3; i++) {
                const w = grp(rig.body, [-.95, .95, .2][i], [.75, .5, 1.05][i], [-.3, -.45, -.85][i]);
                put(w, tube([V(0, -.13, 0), V(0, 0, 0), V(.03, .16, 0), V(-.03, .34, 0)], [.02, .12, .08, .01], 12, 10), acc).castShadow = false;
                for (const s of [-1, 1])
                    put(w, BALL, black, s * .045, .01, .11, [.022, .035, .02]);
                w.userData.float = w.position.y;
                flicker.push(w);
            }
        },
        knight() {
            put(H, new T.SphereGeometry(.46, 26, 12, 0, 6.283, 0, 1.45), metal, 0, -.36, -.03, [1.1, 1, 1.08]);
            put(H, rbox(.09, .1, .8, .03), brass, 0, .1, -.03);
            for (const s of [-1, 1])
                put(H, BALL, brass, s * .5, -.3, .04, .065);
            for (let i = 0; i < 6; i++)
                put(H, BALL, acc, 0, .26 - i * i * .018, .14 - i * .13, [.075, .17 - i * .012, .13], [-.3 - i * .16, 0, 0]);
            const s = new T.Shape();
            s.moveTo(-.34, .36);
            s.quadraticCurveTo(0, .46, .34, .36);
            s.quadraticCurveTo(.36, -.2, 0, -.5);
            s.quadraticCurveTo(-.36, -.2, -.34, .36);
            const d = grp(K, 0, .08, 0);
            d.rotation.x = -Math.PI / 2;
            put(d, new T.ExtrudeGeometry(s, { depth: .06, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }), acc);
            put(d, rbox(.1, .72, .04, .02), metal, 0, -.02, .11);
            put(d, rbox(.52, .1, .04, .02), metal, 0, .1, .11);
            put(d, BALL, brass, 0, .1, .13, [.1, .1, .05]);
        },
        frost() {
            const ice = M(new T.Color(0xc9efff), { roughness: .06, metalness: .1, transparent: true, opacity: .84, emissive: new T.Color(0x2f86c4), emissiveIntensity: .25, flatShading: true }), shard = (g, x, z, h, a, c) => put(g, cyl(0, .11, h, 5), ice, x, h * .36, z, 1, [a, 0, c]);
            for (const [x, h, c] of [[0, .75, 0], [.2, .56, -.35], [-.2, .56, .35], [.36, .38, -.7], [-.36, .38, .7]])
                shard(H, x, -.03, h, 0, c);
            for (let i = 0; i < 6; i++)
                put(H, BALL, white, Math.cos(i) * .36, -.05, Math.sin(i) * .32, [.13, .07, .13]);
            for (let i = 0; i < 7; i++)
                shard(K, Math.sin(i * 2.4) * .26, Math.cos(i * 2.4) * .28, .42 + (i % 3) * .2, Math.cos(i * 2.4) * .5, -Math.sin(i * 2.4) * .5);
        },
        volcanic() {
            const rock = M(new T.Color(0x3a2b2b), { roughness: 1, flatShading: true });
            put(K, new T.CylinderGeometry(.17, .5, .56, 9, 2), rock, 0, .2, 0);
            put(K, cyl(.15, .15, .05, 14), acc, 0, .48, 0);
            for (let i = 0; i < 4; i++) {
                const a = i * 1.6 + .4;
                put(K, tube([V(Math.cos(a) * .15, .49, Math.sin(a) * .15), V(Math.cos(a) * .32, .27, Math.sin(a) * .32), V(Math.cos(a + .2) * .48, .02, Math.sin(a + .2) * .48)], [.05, .05, .03], 10, 6), acc);
            }
            flicker.push(put(K, tube([V(0, .45, 0), V(.03, .62, 0), V(-.02, .84, .02)], [.12, .09, .01], 10, 8), acc));
            for (let i = 0; i < 6; i++)
                put(H, new T.DodecahedronGeometry(.13 + (i % 3) * .035), i % 3 === 1 ? acc : rock, (i - 2.5) * .13, Math.sin(i * 1.2) * .06, -.04 + (i % 2) * .1, 1, [i, i * 2, 0]);
        },
        pirate() {
            put(H, new T.SphereGeometry(.4, 22, 10, 0, 6.283, 0, 1.5), black, 0, -.08, -.02, [1, .85, .95]);
            for (let i = 0; i < 3; i++) {
                const f = grp(H, 0, 0, -.02);
                f.rotation.y = -(i * 2.094 + Math.PI / 2 + 1.047);
                put(f, tube([V(.2, -.02, -.62), V(.37, .16, -.28), V(.4, .2, 0), V(.37, .16, .28), V(.2, -.02, .62)], [.02, .1, .13, .1, .02], 18, 8), black);
                put(f, tube([V(.2, .02, -.62), V(.39, .29, -.26), V(.42, .34, 0), V(.39, .29, .26), V(.2, .02, .62)], [.015, .03, .03, .03, .015], 18, 6), brass);
            }
            const m = grp(K, 0, 0, 0);
            m.rotation.x = up * Math.PI / 2 - .12;
            put(m, cyl(.035, .045, 1.15, 8), M(new T.Color(0x8a5a38)), 0, .55, 0);
            const f = grp(m, 0, .86, 0);
            put(f, rbox(.03, .42, .6, .012), black, 0, 0, -.32);
            for (const s of [-1, 1]) {
                put(f, BALL, white, s * .02, .04, -.32, [.012, .1, .11]);
                for (const a of [.45, -.45])
                    put(f, CUBE, white, s * .022, -.09, -.32, [.012, .035, .28], [a, 0, 0]);
            }
            sway.push([f, 0]);
        },
    };
    wear[sub]();
}
const isMesh = (o) => o.isMesh;
function build(b) {
    const root = new T.Group(), rig = { root, legs: [], arms: [], wings: [], tail: [], ears: [], eyes: [], cells: [], hover: 0, t: (b.seed % 100) / 10, act: 'idle', at: 0, blink: 2, beast: b, flash: 0 }; // the rest is filled in below, and by the body's builder
    const p = rig.pal = palette(b);
    BUILD[b.fam](rig, p, b);
    dress(rig, p, b);
    const size = { tiny: .8, vast: 1.18 }[b.strain] || 1;
    rig.size = size * (.97 + (b.seed % 13) / 200);
    root.scale.setScalar(rig.size);
    rig.mats = new Set();
    root.traverse(o => { if (isMesh(o)) {
        rig.mats.add(o.material);
        if (p.glow && o.material.emissive && o.material.emissiveIntensity < .2 && !o.material.map) {
            o.material.emissive = p.accent.clone();
            o.material.emissiveIntensity = p.glow * .12;
        }
    } });
    for (const m of rig.mats)
        if (m.emissive)
            m.userData = { e: m.emissive.clone(), i: m.emissiveIntensity, map: m.emissiveMap };
    if (p.metal)
        for (const m of rig.mats)
            if (!m.map && m.metalness === 0 && !m.emissiveIntensity) {
                m.metalness = .4;
                m.roughness = .38;
            }
    if (b.strain === 'legacy') {
        const moss = M(hsl(92, .4, .34), { roughness: 1 }), r = KB.rngFrom(b.seed);
        for (let i = 0; i < 7; i++)
            put(rig.head, BALL, moss, (r() - .5) * .5, .32 + r() * .1, (r() - .5) * .4, [.09 + r() * .07, .05, .09 + r() * .07]);
    }
    rig.base = { body: rig.body.position.clone(), arms: rig.arms.map(a => a.rotation.clone()), legs: rig.legs.map(a => a.rotation.clone()), tail: rig.tail.map(a => a.rotation.clone()), head: rig.head.rotation.clone(), cells: rig.cells.map(c => c.position.clone()) };
    return rig;
}
const ease = (x) => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
const setAct = (rig, a, force) => { if (rig.act !== a || force) {
    rig.act = a;
    rig.at = 0;
} };
// one animator for every body: idle, walk, back, wind, strike, hurt, cover, ko, cheer, eat, sleep, train, no
function animate(rig, dt) {
    rig.t += dt;
    rig.at += dt;
    const t = rig.t, at = rig.at, a = rig.act, B = rig.body, b = rig.base, f = rig.hover;
    let y = 0, z = 0, rx = 0, rz = 0, ry = 0, sq = 1, hx = 0, hy = 0, hz = 0, legAmp = 0, legSp = 11, arm = 0, armOut = 0, wing = 6, wingAmp = .5, tail = .16, tsp = 2.6, jaw = 0, shut = false;
    const br = Math.sin(t * 2.4);
    y += f ? f + Math.sin(t * 2.1) * .1 : 0;
    sq = 1 + br * .012;
    hx = br * .03;
    hy = Math.sin(t * .7) * .16;
    hz = Math.sin(t * .43) * .05;
    arm = br * .06;
    if (f)
        wing = 9;
    if (a === 'walk' || a === 'back') {
        legAmp = .62;
        y += Math.abs(Math.sin(t * legSp)) * .07;
        rx = a === 'walk' ? .12 : -.1;
        arm = Math.sin(t * legSp) * .5;
        hy = 0;
        wing = 15;
    }
    if (a === 'train') {
        legAmp = .85;
        legSp = 15;
        y += Math.abs(Math.sin(t * 15)) * .16;
        rx = .16;
        arm = Math.sin(t * 15) * .8;
        wing = 20;
        tail = .3;
    }
    if (a === 'wind') {
        const k = ease(at / .28);
        rx = -.3 * k;
        z = -.28 * k;
        sq = 1 - .13 * k;
        arm = -1.1 * k;
        hx = -.18 * k;
        y += Math.sin(t * 46) * .014 * k;
        wing = 3;
        wingAmp = .9;
    }
    if (a === 'strike') {
        const k = at < .13 ? ease(at / .13) : 1 - ease((at - .13) / .3);
        rx = .42 * k;
        z = .85 * k;
        sq = 1 + .1 * k;
        arm = 1.7 * k;
        hx = .15 * k;
        jaw = .6 * k;
        wing = 26;
    }
    if (a === 'hurt') {
        const k = 1 - ease(at / .38);
        rx = -.42 * k;
        z = -.35 * k;
        rz = Math.sin(at * 40) * .1 * k;
        hx = -.4 * k;
        armOut = .8 * k;
        shut = k > .15;
    }
    if (a === 'cover') {
        const k = ease(at / .16);
        sq = 1 - .17 * k;
        rx = .2 * k;
        hx = .35 * k;
        armOut = -.25 * k;
        arm = 1.05 * k;
        wing = 2;
        wingAmp = 1.1;
        y -= f * .4 * k;
        tail = .04;
    }
    if (a === 'ko') {
        const k = ease(at / .55);
        rz = 1.42 * k;
        y = f * (1 - k) - .42 * k + Math.sin(Math.min(1, at / .55) * Math.PI) * .5;
        shut = true;
        tail = .02;
        arm = .5 * k;
        wing = .5;
        hy = 0;
    }
    if (a === 'cheer') {
        y += Math.abs(Math.sin(at * 7)) * .42;
        armOut = 1.1 + Math.sin(at * 14) * .25;
        hx = -.22;
        tail = .55;
        tsp = 13;
        jaw = .35;
        ry = Math.sin(at * 3.5) * .35;
    }
    if (a === 'eat') {
        hx = .42 + Math.sin(at * 11) * .16;
        rx = .14;
        jaw = .25 + Math.sin(at * 11) * .25;
        tail = .35;
        tsp = 8;
    }
    if (a === 'sleep') {
        sq = .8 + Math.sin(t * 1.5) * .025;
        hx = .4;
        hy = 0;
        hz = .16;
        shut = true;
        tail = .03;
        y -= f * .75;
        wing = .8;
        arm = .2;
    }
    if (a === 'no') {
        hy = Math.sin(at * 13) * .5;
        rx = -.06;
        tail = .05;
    }
    if (rig.walkTurn)
        ry += rig.walkTurn;
    B.position.set(b.body.x, b.body.y * (sq < 1 ? .35 + .65 * sq : 1) + y, b.body.z + z);
    B.rotation.set(rx, ry, rz);
    B.scale.set(1 + (1 - sq) * .5, sq, 1 + (1 - sq) * .5);
    rig.head.rotation.set(b.head.x + hx, hy, hz);
    rig.legs.forEach((l, i) => { const n = rig.legs.length, ph = n === 4 ? [0, Math.PI, Math.PI, 0][i] : i * Math.PI + (n === 6 ? Math.floor(i / 3) : 0); const s = Math.sin(t * legSp + ph) * legAmp; l.rotation.x = b.legs[i].x + (n === 6 ? s * .3 : s) + (f ? .3 + Math.sin(t * 2 + i) * .1 : 0) - rx * .7; if (n === 6)
        l.rotation.z = b.legs[i].z + Math.cos(t * legSp + ph) * legAmp * .25; });
    rig.arms.forEach((m, i) => { const s = i ? 1 : -1; m.rotation.set(b.arms[i].x - arm * (a === 'walk' || a === 'train' || a === 'back' ? s : 1), b.arms[i].y - s * armOut * -.1, b.arms[i].z + s * armOut); });
    rig.wings.forEach(w => { const s = w.userData.s; w.rotation.y = s * (.35 + Math.sin(t * wing) * wingAmp + (a === 'cover' ? -1.7 : 0)); w.rotation.z = s * Math.sin(t * wing + 1) * .08; });
    rig.tail.forEach((s, i) => { s.rotation.y = Math.sin(t * tsp - i * .6) * tail; s.rotation.x = b.tail[i].x + Math.sin(t * 1.7 - i * .5) * .05; });
    rig.ears.forEach((e, i) => { e.rotation.x = Math.sin(t * 2.2 + i * 1.3) * .07 - rx * .6 + (a === 'hurt' || a === 'cover' ? -.35 : 0); });
    if (rig.jaw)
        rig.jaw.rotation.x = jaw;
    if (rig.woof) {
        const s = 1 + Math.max(0, Math.sin(t * (a === 'wind' ? 40 : 7))) * (a === 'strike' ? .4 : .12);
        rig.woof.scale.set(1, 1, s * 1.6);
    }
    if (rig.halo)
        rig.halo.rotation.y += dt * (a === 'wind' ? 9 : 1.4);
    if (rig.spin)
        rig.spin.rotation.y += dt * 1.2;
    if (rig.sway)
        rig.sway.forEach(([o, s], i) => { o.rotation.y = s ? s * (-.25 + Math.sin(t * 8) * .4) : Math.sin(t * 3 - i * .7) * .18; });
    if (rig.flicker)
        rig.flicker.forEach((o, i) => { if (o.userData.float) {
            o.position.y = o.userData.float + Math.sin(t * 1.8 + i * 2) * .16;
            o.rotation.y = Math.sin(t + i) * .4;
        }
        else
            o.scale.setScalar((o.geometry === BALL ? .08 : 1) * (1 + Math.sin(t * 17 + i * 2) * .14)); });
    rig.cells.forEach((c, i) => { const e = a === 'wind' ? .07 : a === 'strike' || a === 'hurt' ? .12 * Math.max(0, 1 - at * 2.5) : .012; c.position.copy(b.cells[i]).multiplyScalar(1 + e * (1 + Math.sin(t * 5 + i))); });
    rig.blink -= dt;
    if (rig.blink < -.12)
        rig.blink = 1.5 + Math.random() * 4;
    const op = shut || rig.blink < 0 ? .1 : a === 'wind' ? .72 : 1;
    rig.eyes.forEach(e => e.scale.y = e.scale.x * op);
    if (rig.beast.strain === 'corrupt') {
        const g = Math.random() < .035 ? (Math.random() - .5) * .22 : 0;
        B.position.x += g;
        if (g)
            B.scale.x *= 1.15;
    }
    if (rig.flash > 0 || rig.lit) {
        rig.flash = Math.max(0, rig.flash - dt * 4);
        rig.lit = rig.flash > 0;
        for (const m of rig.mats)
            if (m.emissive && m.userData.e) {
                m.emissive.copy(m.userData.e).lerp(new T.Color(1, 1, 1), rig.flash);
                m.emissiveIntensity = m.userData.i + rig.flash * .8;
            }
    }
}
function dispose(rig) { rig.root.parent && rig.root.parent.remove(rig.root); rig.root.traverse(o => { if (o instanceof T.LineSegments) {
    o.geometry.dispose();
    o.material.dispose();
} if (isMesh(o)) {
    if (o.geometry !== BALL && o.geometry !== CUBE)
        o.geometry.dispose();
    if (o.material.map)
        o.material.map.dispose();
    o.material.dispose();
} }); }
export { T, build, animate, setAct, dispose, canvasTex, put, grp, rbox, tube, BALL, CUBE, cyl, M, hsl };
