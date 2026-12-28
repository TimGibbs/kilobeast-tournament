import * as KB from '../rules/index.js';
// three.js comes from its own script tag. When that is blocked T is undefined, and only drawing fails: the tournament page still runs.
const T = globalThis.THREE, V = (x, y, z) => new T.Vector3(x, y, z);
let cut = {}, cutPal = null;
// Runs some building work with a cut. Anything built after it is plain again.
function withCut(c, p, work) { const was = cut, wasPal = cutPal; cut = c; cutPal = p; try {
    return work();
}
finally {
    cut = was;
    cutPal = wasPal;
} }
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
const mix = (a, b, t) => a.clone().lerp(b, t);
const coated = new WeakMap(); // textures that carry a coat, and what glows in them
function M(color, o = {}) {
    if (cut.facet)
        o = { ...o, flatShading: true };
    if (o.map && coated.has(o.map)) {
        const lit = coated.get(o.map);
        o = { ...o, ...cut.skin, ...(lit ? { emissiveMap: lit } : {}) };
    }
    color = color.clone().convertSRGBToLinear();
    if (o.emissive)
        o = Object.assign({}, o, { emissive: o.emissive.clone().convertSRGBToLinear() });
    return new T.MeshStandardMaterial(Object.assign({ color, roughness: .72, metalness: 0 }, o));
}
// Fills a canvas with a colour, or with the subtype's coat in that colour. The type's own marks can go on top.
function ground(g, w, h, base, spot, seed) {
    g.fillStyle = css(base);
    g.fillRect(0, 0, w, h);
    if (!cut.coat)
        return;
    g.save();
    g.lineCap = g.lineJoin = 'round';
    cut.coat({ g, w, h, base, spot, r: KB.rngFrom(seed), p: cutPal });
    g.restore();
}
function coatTex(base, spot, seed, marks) {
    const wrap = (t) => { t.wrapS = t.wrapT = T.RepeatWrapping; return t; }, { coat, glow } = cut;
    const t = canvasTex(256, 256, (g, w, h) => { ground(g, w, h, base, spot, seed); marks?.(g, w, h); });
    if (!coat)
        return t;
    coated.set(wrap(t), glow ? wrap(canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#1c1c1c'; g.fillRect(0, 0, w, h); g.lineCap = g.lineJoin = 'round'; glow({ g, w, h, base, spot, r: KB.rngFrom(seed), p: cutPal }); })) : null);
    return t;
}
// a part that is one plain colour, unless the subtype has a coat for it
const plain = (base, spot, seed, o = {}) => cut.coat ? M(new T.Color(0xffffff), { ...o, map: coatTex(base, spot, seed) }) : M(base, o);
// soft dappled hide: gives plain shapes a painted look
function hide(base, spot, seed, kind) {
    if (cut.coat)
        return coatTex(base, spot, seed);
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
    const m = new T.Mesh(cut.ball && geo === BALL ? cut.ball : geo, mat);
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
// Fewer sides cut the corners off a circle, so it is made a little wider to keep its bulk. Four sides stand square.
const few = (n) => { const k = cut.sides && cut.sides < n ? cut.sides : n; return { n: k, wide: k < n ? 1 + .5 / k : 1, turn: k === 4 && k < n ? Math.PI / 4 : 0 }; };
const cyl = (a, b, h, sides = 20) => { const { n, wide, turn } = few(sides); return new T.CylinderGeometry(a * wide, b * wide, h, n, 1, false, turn); };
// box with softened edges
function rbox(w, h, d, soft = .08) {
    const r = cut.round ? Math.min(soft * cut.round, Math.min(w, h, d) * .42) : soft;
    const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r;
    s.absarc(x, y, r, 0, Math.PI / 2, false);
    s.absarc(-x, y, r, Math.PI / 2, Math.PI, false);
    s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5, false);
    s.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2, false);
    const g = new T.ExtrudeGeometry(s, { depth: Math.max(.01, d - r * 1.4), bevelEnabled: true, bevelThickness: r * .7, bevelSize: r * .5, bevelSegments: cut.facet ? 1 : 2, curveSegments: cut.facet ? 2 : 4 });
    g.center();
    if (r !== soft)
        g.scale((w + soft) / (w + r), (h + soft) / (h + r), 1);
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv; // project the texture once onto each face
    for (let i = 0; i < P.count; i++) {
        const nx = Math.abs(N.getX(i)), ny = Math.abs(N.getY(i)), nz = Math.abs(N.getZ(i)), a = nx > ny && nx > nz ? P.getZ(i) / d : P.getX(i) / w, c = ny >= nx && ny > nz ? P.getZ(i) / d : P.getY(i) / h;
        U.setXY(i, a * .94 + .5, c * .94 + .5);
    }
    return g;
}
// tapered tube through points
function tube(pts, rad, seg = 18, sides = 10) {
    const { n, wide, turn } = few(sides);
    const c = new T.CatmullRomCurve3(pts), fr = c.computeFrenetFrames(seg, false), P = [], U = [], I = [];
    for (let i = 0; i <= seg; i++) {
        const t = i / seg, p = c.getPointAt(t), f = t * (rad.length - 1), k = Math.min(rad.length - 2, Math.floor(f)), r = (rad[k] + (rad[k + 1] - rad[k]) * (f - k)) * wide;
        for (let j = 0; j <= n; j++) {
            const a = j / n * Math.PI * 2 + turn, q = p.clone().addScaledVector(fr.normals[i], Math.cos(a) * r).addScaledVector(fr.binormals[i], Math.sin(a) * r);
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
function lathe(prof, sides = 28) { const { n, wide, turn } = few(sides); return new T.LatheGeometry(new T.CatmullRomCurve3(prof.map(p => V(p[0] * wide, p[1], 0))).getPoints(26).map(p => new T.Vector2(Math.max(0, p.x), p.y)), n, turn); }
function flat(points, depth = .05) { const s = new T.Shape(); points.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); return new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: .015, bevelSize: .015, bevelSegments: 1 }); }
const DBL = T && { side: T.DoubleSide };
export { T, V, canvasTex, hsl, css, mix, M, hide, ground, coatTex, plain, withCut, put, grp, BALL, CUBE, cyl, rbox, tube, lathe, flat, DBL };
