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
const FAMILY_HUE = { dogear: 28, pixmoth: 312, subwoof: 258, reeltail: 158, brackrab: 8, zipodillo: 204, tabulisk: 46, daemote: 186, kilokoo: 78 };
// a theme brings its own paint: hue, saturation, lightness, accent, and how much the accent glows
const THEME_PAINT = { scifi: [200, .16, .7, [176, 1, .5], .9], spooky: [268, .3, .3, [88, .85, .55], .7], knight: [216, .1, .55, [354, .75, .46], 0], frost: [198, .55, .74, [222, .75, .6], .25], volcanic: [12, .22, .2, [22, 1, .52], 1], pirate: [352, .58, .36, [44, .85, .54], 0] };
function palette(b) {
    const sub = KB.subOf(b), paint = THEME_PAINT[sub], j = (b.seed % 97) / 97, h = (paint ? paint[0] : FAMILY_HUE[sub]) + (j - .5) * (paint ? 18 : 56), S = b.strain;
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
        p.metal = sub === 'knight';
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
/* ---------- subtype dress: a feature borrowed from another creature, or a theme's costume ----------
   Head tops and backs sit in different places on each body: [x, y, z, size] and [x, y, z, size, how far it faces backwards]. */
const TOP = { dogear: [0, .46, .02, .8], pixmoth: [0, .34, 0, .82], subwoof: [0, .33, 0, 1], reeltail: [0, .36, .02, .8], brackrab: [0, .27, -.38, 1.05], zipodillo: [0, .42, 0, .72], tabulisk: [0, .43, .02, 1.05], daemote: [0, .47, 0, .95], kilokoo: [0, .4, -.04, .8] };
const BACK = { dogear: [0, .5, -.35, .8, 0], pixmoth: [0, -.05, -.34, .7, 1], subwoof: [0, .66, -.3, 1, 0], reeltail: [0, .3, -.36, .85, .75], brackrab: [0, .46, -.32, .85, .5], zipodillo: [0, .7, -.42, .8, .35], tabulisk: [0, .42, -.5, 1, 1], daemote: [0, .12, -.46, .85, 1], kilokoo: [0, .18, -.5, .75, .8] };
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
function dispose(rig) { rig.root.parent && rig.root.parent.remove(rig.root); rig.root.traverse(o => { if (isMesh(o)) {
    if (o.geometry !== BALL && o.geometry !== CUBE)
        o.geometry.dispose();
    if (o.material.map)
        o.material.map.dispose();
    o.material.dispose();
} }); }
export { T, build, animate, setAct, dispose, canvasTex, put, grp, rbox, tube, BALL, CUBE, cyl, M, hsl };
