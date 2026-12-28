// How a subtype changes the body itself. Each one has a coat (the pattern painted on every hide), a cut (the shapes the
// body is made from), a build (its proportions), feet, and something on the end of the tail.
// The hat and what is carried on the back come after this, in dress() in beasts.ts.
import * as KB from '../rules/index.js';
import { T, V, css, mix, M, put, grp, BALL, CUBE, cyl, rbox, tube, flat, withCut, DBL } from './shapes.js';
const lookOf = (b) => { const s = KB.subOf(b); return s === 'halloween' ? KB.COSTUMES[b.fam] : s; };
const color = (hex) => new T.Color(hex), WHITE = T && color(0xffffff), BLACK = T && color(0x000000);
/* ---------- coats ---------- */
const fill = (a, c) => { a.g.fillStyle = css(c); a.g.fillRect(0, 0, a.w, a.h); };
const pen = (a, c, wide) => { a.g.strokeStyle = css(c); a.g.lineWidth = wide; };
const line = (a, ...pts) => { a.g.beginPath(); pts.forEach((p, i) => i ? a.g.lineTo(...p) : a.g.moveTo(...p)); a.g.stroke(); };
const blob = (a, x, y, rx, ry = rx, turn = 0) => { a.g.beginPath(); a.g.ellipse(x, y, rx, ry, turn, 0, 7); a.g.fill(); };
const ring = (a, x, y, r) => { a.g.beginPath(); a.g.arc(x, y, r, 0, 7); a.g.stroke(); };
const write = (a, words, n, size, font) => { for (let i = 0; i < n; i++) {
    a.g.font = `700 ${Math.round(size * (.7 + a.r() * .7))}px ${font}`;
    a.g.fillText(words[Math.floor(a.r() * words.length)], a.r() * a.w - 10, a.r() * a.h);
} };
// Splits that wander across the whole canvas and branch, for lava and for ice.
const cracks = (a, c, wide) => { for (let i = 0; i < 9; i++) {
    let x = a.r() * a.w, y = a.r() * a.h, dir = a.r() * 6.283;
    const pts = [[x, y]];
    for (let k = 0; k < 6; k++) {
        dir += (a.r() - .5) * 1.7;
        const l = 16 + a.r() * 26;
        pts.push([x += Math.cos(dir) * l, y += Math.sin(dir) * l]);
    }
    pen(a, c, wide * (.6 + a.r() * .8));
    line(a, ...pts);
    const [bx, by] = pts[3];
    line(a, [bx, by], [bx + (a.r() - .5) * 70, by + (a.r() - .5) * 70]);
} };
const COAT = {
    dogear(a) { fill(a, mix(a.base, WHITE, .5)); pen(a, mix(a.spot, a.base, .3), 3); for (let y = 16; y < a.h; y += 32)
        line(a, [0, y], [a.w, y]); a.g.fillStyle = css(a.spot); for (let y = 22; y < a.h; y += 32)
        for (let x = 8; x < a.w - 40;) {
            const l = 14 + a.r() * 34;
            if (a.r() < .72)
                a.g.fillRect(x, y, l, 9);
            x += l + 10;
        } },
    pixmoth(a) { const n = 32, tones = [a.base, a.base, a.spot, mix(a.base, WHITE, .4), a.p.accent]; fill(a, mix(a.spot, BLACK, .4)); for (let x = 0; x < a.w; x += n)
        for (let y = 0; y < a.h; y += n) {
            a.g.fillStyle = css(tones[Math.floor(a.r() ** 1.5 * 5)]);
            a.g.fillRect(x + 2, y + 2, n - 4, n - 4);
        } },
    subwoof(a) { for (let i = 0; i < 700; i++) {
        const x = a.r() * a.w, y = a.r() * a.h;
        pen(a, a.r() < .6 ? a.spot : mix(a.base, WHITE, .3), 5);
        line(a, [x, y], [x + (a.r() - .5) * 12, y + 18 + a.r() * 16]);
    } for (let i = 0; i < 8; i++) {
        const l = 2 + Math.floor(a.r() * 5);
        a.g.fillStyle = css(a.p.accent);
        for (let k = 0; k < l; k++)
            a.g.fillRect(i * 32 + 5, 200 - k * 15, 22, 10);
    } },
    reeltail(a) { for (let i = 0; i < 50; i++) {
        a.g.fillStyle = css(i % 3 ? a.spot : mix(a.base, WHITE, .3));
        blob(a, a.r() * a.w, a.r() * a.h, 6 + a.r() * 8, 4 + a.r() * 5);
    } for (const y of [40, 168]) {
        a.g.fillStyle = '#17161d';
        a.g.fillRect(0, y, a.w, 48);
        a.g.fillStyle = css(a.p.paper);
        for (let x = 4; x < a.w; x += 32) {
            a.g.fillRect(x, y + 5, 14, 9);
            a.g.fillRect(x, y + 34, 14, 9);
        }
    } },
    brackrab(a) { a.g.globalAlpha = .4; for (let i = 0; i < 160; i++) {
        a.g.fillStyle = css(a.spot);
        blob(a, a.r() * a.w, a.r() * a.h, 2 + a.r() * 3);
    } a.g.globalAlpha = 1; for (let y = 8; y < a.h; y += 32) {
        let x = [0, 24, 48, 24][(y >> 5) % 4] + 8;
        while (x < a.w - 40) {
            const l = 16 + a.r() * 40;
            a.g.fillStyle = css(a.r() < .25 ? a.p.accent : a.spot);
            a.g.fillRect(x, y, l, 11);
            x += l + 10;
            if (a.r() < .3)
                break;
        }
    } a.g.fillStyle = css(mix(a.spot, BLACK, .3)); write(a, ['{', '}', '};'], 9, 54, 'monospace'); },
    zipodillo(a) { a.g.globalAlpha = .2; for (let i = 0; i < a.w; i += 8) {
        a.g.fillStyle = i % 16 ? '#000' : '#fff';
        a.g.fillRect(i, 0, 4, a.h);
        a.g.fillRect(0, i, a.w, 4);
    } a.g.globalAlpha = 1; for (let y = 0; y < a.h; y += 64) {
        a.g.fillStyle = css(a.spot);
        a.g.fillRect(0, y, a.w, 9);
        pen(a, mix(a.base, WHITE, .6), 3);
        a.g.setLineDash([10, 9]);
        line(a, [0, y + 18], [a.w, y + 18]);
        a.g.setLineDash([]);
    } a.g.fillStyle = css(a.spot); a.g.fillRect(112, 0, 32, a.h); a.g.fillStyle = '#e3b75a'; for (let y = 0; y < a.h; y += 16) {
        a.g.fillRect(114, y, 17, 7);
        a.g.fillRect(125, y + 8, 17, 7);
    } },
    tabulisk(a) { const n = 64, tones = [a.base, mix(a.base, WHITE, .35), mix(a.base, a.spot, .5)]; for (let x = 0; x < 4; x++)
        for (let y = 0; y < 4; y++) {
            a.g.fillStyle = css(a.r() < .1 ? a.p.accent : tones[(x + y * 2) % 3]);
            a.g.fillRect(x * n, y * n, n, n);
            pen(a, mix(a.spot, BLACK, .35), 5);
            a.g.strokeRect(x * n, y * n, n, n);
            a.g.fillStyle = css(mix(a.spot, BLACK, .45));
            a.g.font = '700 30px monospace';
            a.g.fillText('' + Math.floor(10 + a.r() * 89), x * n + 14, y * n + 43);
        } },
    daemote(a) { a.g.globalAlpha = .55; for (let i = 0; i < 16; i++) {
        a.g.fillStyle = css(a.spot);
        blob(a, a.r() * a.w, a.r() * a.h, 10 + a.r() * 22, 8 + a.r() * 12, a.r() * 3);
    } a.g.globalAlpha = 1; circuits(a, a.p.accent); },
    kilokoo(a) { for (let y = -8, row = 0; y < a.h; y += 24, row++)
        for (let x = (row % 2) * 16; x <= a.w; x += 32) {
            a.g.fillStyle = css(mix(a.base, row % 3 ? a.spot : WHITE, .12 + a.r() * .3));
            blob(a, x, y, 17, 25);
            pen(a, a.spot, 2.5);
            a.g.beginPath();
            a.g.ellipse(x, y, 17, 25, 0, 0, Math.PI);
            a.g.stroke();
        } a.g.fillStyle = css(a.p.accent); for (let i = 0; i < 14; i++)
        blob(a, a.r() * a.w, a.r() * a.h, 3 + a.r() * 3); },
    polygoat(a) { const n = 64; for (let x = 0; x < a.w; x += n)
        for (let y = 0; y < a.h; y += n)
            for (const up of [0, 1]) {
                a.g.fillStyle = css(mix(a.base, a.r() < .5 ? a.spot : WHITE, a.r() * .45));
                a.g.beginPath();
                a.g.moveTo(x, y + n);
                a.g.lineTo(x + n, y);
                a.g.lineTo(x + n * up, y + n * up);
                a.g.closePath();
                a.g.fill();
                pen(a, a.p.accent, 2.5);
                a.g.stroke();
            } },
    fontelope(a) { fill(a, mix(a.base, WHITE, .35)); a.g.fillStyle = css(mix(a.spot, BLACK, .3)); write(a, ['a', 'e', 'g', 'k', 'Q', 'R', '&', 's', '¶'], 38, 46, 'Georgia, serif'); a.g.fillStyle = css(a.p.accent); write(a, ['A', '?', 'f'], 6, 60, 'Georgia, serif'); },
    hyperlynx(a) { for (let i = 0; i < 26; i++) {
        const x = a.r() * a.w, y = a.r() * a.h, s = 9 + a.r() * 9;
        a.g.fillStyle = css(mix(a.base, a.spot, .35));
        blob(a, x, y, s, s * .8);
        pen(a, a.spot, 6);
        a.g.beginPath();
        a.g.arc(x, y, s, a.r() * 6, a.r() * 3 + 9);
        a.g.stroke();
    } pen(a, a.p.accent, 5); for (let i = 0; i < 9; i++) {
        const x = a.r() * a.w, y = a.r() * a.h;
        line(a, [x, y], [x + 24 + a.r() * 30, y]);
    } },
    loadstool(a) { for (let i = 0; i < 17; i++) {
        const x = (i * 97 + a.r() * 40) % a.w, y = (i * 61 + a.r() * 40) % a.h, s = 9 + a.r() * 19;
        a.g.fillStyle = css(mix(a.base, a.spot, .6));
        blob(a, x + 2, y + 4, s + 2, s);
        a.g.fillStyle = css(mix(a.p.paper, WHITE, .4));
        blob(a, x, y, s, s * .9);
    } },
    inboxer(a) { fill(a, mix(a.base, color(0xc79a62), .55)); a.g.fillStyle = 'rgba(70,40,10,.16)'; for (let x = 0; x < a.w; x += 11)
        a.g.fillRect(x, 0, 4, a.h); a.g.fillStyle = css(mix(a.p.paper, a.base, .15)); a.g.fillRect(0, 104, a.w, 34); a.g.fillStyle = css(a.p.accent); a.g.fillRect(20, 34, 52, 44); a.g.fillStyle = css(a.p.paper); a.g.fillRect(27, 41, 38, 30); pen(a, a.p.ink, 5); a.g.strokeRect(150, 170, 74, 52); line(a, [150, 170], [187, 202], [224, 170]); for (const x of [40, 70])
        line(a, [x, 214], [x, 166], [x - 11, 180], [x, 166], [x + 11, 180]); },
    cachalot(a) { const s = a.g.createLinearGradient(0, 0, 0, a.h); s.addColorStop(0, css(mix(a.base, WHITE, .75))); s.addColorStop(.35, css(mix(a.base, WHITE, .6))); s.addColorStop(.5, css(a.base)); s.addColorStop(.85, css(mix(a.base, a.spot, .6))); s.addColorStop(1, css(mix(a.base, WHITE, .75))); a.g.fillStyle = s; a.g.fillRect(0, 0, a.w, a.h); pen(a, a.spot, 3); for (let y = 160; y < 250; y += 15)
        line(a, [0, y], [a.w, y]); a.g.fillStyle = css(mix(a.base, WHITE, .7)); for (let i = 0; i < 15; i++)
        blob(a, a.r() * a.w, 20 + a.r() * 110, 3 + a.r() * 8, 2 + a.r() * 4); },
    scifi(a) { pen(a, mix(a.base, a.spot, .7), 4); for (let i = 0; i < 11; i++) {
        const x = Math.floor(a.r() * 8) * 32, y = Math.floor(a.r() * 8) * 32;
        a.g.fillStyle = css(mix(a.base, a.r() < .5 ? WHITE : a.spot, .22));
        const w = 32 + Math.floor(a.r() * 3) * 32, h = 32 + Math.floor(a.r() * 2) * 32;
        a.g.fillRect(x, y, w, h);
        a.g.strokeRect(x, y, w, h);
    } circuits(a, a.p.accent); },
    spooky(a) { a.g.globalAlpha = .5; for (let i = 0; i < 12; i++) {
        let x = a.r() * a.w;
        const pts = [];
        for (let y = 0; y <= a.h; y += 32)
            pts.push([x += (a.r() - .5) * 34, y]);
        pen(a, i % 2 ? mix(a.base, WHITE, .4) : a.spot, 6 + a.r() * 14);
        line(a, ...pts);
    } a.g.globalAlpha = 1; stares(a, a.p.accent); },
    knight(a) { const n = 64; for (let y = 0; y < a.h; y += n)
        for (let x = 0; x < a.w; x += n) {
            const o = (y / n) % 2 * 32, s = a.g.createLinearGradient(0, y, 0, y + n);
            s.addColorStop(0, css(mix(a.base, WHITE, .4)));
            s.addColorStop(1, css(mix(a.base, a.spot, .45)));
            a.g.fillStyle = s;
            for (const k of [0, -a.w]) {
                a.g.fillRect(x + o + k, y, n, n);
                pen(a, mix(a.spot, BLACK, .3), 5);
                a.g.strokeRect(x + o + k, y, n, n);
            }
        } a.g.fillStyle = '#e3b75a'; for (let y = 10; y < a.h; y += n)
        for (let x = 12; x < a.w; x += 32)
            blob(a, x, y + 2, 5); },
    frost(a) { const s = a.g.createLinearGradient(0, 0, 0, a.h); s.addColorStop(0, css(a.base)); s.addColorStop(.5, css(mix(a.base, WHITE, .55))); s.addColorStop(1, css(a.base)); a.g.fillStyle = s; a.g.fillRect(0, 0, a.w, a.h); cracks(a, mix(a.spot, color(0x3f8fd0), .6), 3); pen(a, WHITE, 3); for (let i = 0; i < 9; i++) {
        const x = a.r() * a.w, y = a.r() * a.h, l = 9 + a.r() * 12;
        for (let k = 0; k < 3; k++) {
            const c = Math.cos(k * 1.047) * l, d = Math.sin(k * 1.047) * l;
            line(a, [x - c, y - d], [x + c, y + d]);
        }
    } },
    volcanic(a) { for (let i = 0; i < 60; i++) {
        a.g.fillStyle = css(mix(a.base, i % 2 ? BLACK : WHITE, .08 + a.r() * .22));
        blob(a, a.r() * a.w, a.r() * a.h, 8 + a.r() * 18, 6 + a.r() * 12, a.r() * 3);
    } },
    pirate(a) { a.g.fillStyle = css(mix(a.p.paper, WHITE, .3)); for (let y = 0; y < a.h; y += 64)
        a.g.fillRect(0, y, a.w, 32); for (let i = 0; i < 3; i++) {
        const x = 20 + a.r() * 170, y = 20 + a.r() * 170;
        a.g.fillStyle = css(mix(a.spot, color(0x8a5a38), .5));
        a.g.fillRect(x, y, 46, 42);
        pen(a, a.p.paper, 4);
        a.g.setLineDash([8, 7]);
        a.g.strokeRect(x + 4, y + 4, 38, 34);
        a.g.setLineDash([]);
    } },
    clockwork(a) { for (let i = 0; i < 9; i++) {
        const x = (i * 89) % a.w, y = (i * 67 + 20) % a.h, s = 16 + a.r() * 24;
        pen(a, i % 2 ? a.spot : color(0xe3b75a), 7);
        ring(a, x, y, s);
        ring(a, x, y, s * .3);
        for (let k = 0; k < 10; k++) {
            const c = Math.cos(k * .628), d = Math.sin(k * .628);
            line(a, [x + c * s, y + d * s], [x + c * (s + 8), y + d * (s + 8)]);
        }
    } pen(a, mix(a.spot, BLACK, .3), 5); a.g.strokeRect(0, 0, a.w, a.h); a.g.fillStyle = css(mix(a.base, WHITE, .6)); for (let i = 16; i < a.w; i += 32) {
        blob(a, i, 10, 4);
        blob(a, i, a.h - 10, 4);
    } },
    overgrown(a) { const bark = mix(a.base, color(0x6b4a2c), .45); fill(a, bark); for (let i = 0; i < 26; i++) {
        let x = a.r() * a.w;
        const pts = [];
        for (let y = 0; y <= a.h; y += 32)
            pts.push([x += (a.r() - .5) * 16, y]);
        pen(a, mix(bark, i % 3 ? BLACK : WHITE, .3), 2 + a.r() * 4);
        line(a, ...pts);
    } for (let i = 0; i < 80; i++) {
        a.g.fillStyle = css(mix(color(0x5fae45), i % 2 ? a.base : BLACK, a.r() * .4));
        blob(a, a.r() * a.w, a.r() * a.h, 11, 5, a.r() * 3);
    } a.g.fillStyle = css(a.p.accent); for (let i = 0; i < 7; i++)
        blob(a, a.r() * a.w, a.r() * a.h, 5); },
    arcade(a) { const n = 16; for (let x = 0; x < a.w; x += n)
        for (let y = 0; y < a.h; y += n)
            if (a.r() < .4) {
                a.g.fillStyle = css(mix(a.base, a.r() < .5 ? a.spot : WHITE, .3));
                a.g.fillRect(x, y, n, n);
            } invaders(a, a.p.accent); },
    candy(a) { a.g.lineCap = 'butt'; for (let i = -256; i < 512; i += 64) {
        pen(a, mix(a.base, WHITE, .8), 24);
        line(a, [i, a.h + 8], [i + a.h + 16, -8]);
        pen(a, a.p.accent, 6);
        line(a, [i + 26, a.h + 8], [i + a.h + 42, -8]);
    } },
    gilded(a) { for (let i = 0; i < 90; i++) {
        a.g.globalAlpha = .4;
        a.g.fillStyle = css(mix(a.base, i % 2 ? WHITE : a.spot, .5));
        blob(a, a.r() * a.w, a.r() * a.h, 7 + a.r() * 7);
    } a.g.globalAlpha = 1; pen(a, mix(a.spot, color(0x7a4a10), .5), 5); for (let x = 32; x < a.w; x += 64)
        for (let y = 32; y < a.h; y += 64) {
            for (const s of [-1, 1]) {
                a.g.beginPath();
                a.g.arc(x + s * 13, y, 13, s < 0 ? 0 : Math.PI, s < 0 ? 4.7 : 7.85);
                a.g.stroke();
            }
            a.g.fillStyle = css(a.p.accent);
            blob(a, x, y - 20, 5);
        } },
    gooey(a) { for (let i = 0; i < 26; i++) {
        const x = a.r() * a.w, y = a.r() * a.h, s = 5 + a.r() * 15;
        a.g.fillStyle = css(mix(a.base, WHITE, .3));
        blob(a, x, y, s);
        a.g.fillStyle = css(mix(a.base, a.spot, .35));
        blob(a, x + 1.5, y + 2, s * .8);
        a.g.fillStyle = '#fff';
        blob(a, x - s * .35, y - s * .4, s * .2);
    } a.g.fillStyle = css(a.spot); for (let x = 0; x < a.w; x += 32) {
        const l = 20 + a.r() * 50;
        a.g.fillRect(x + 4, 0, 24, l);
        blob(a, x + 16, l, 12);
    } },
    ghost(a) { for (let i = 0; i < 9; i++) {
        const x = i * 28 + 8, s = a.g.createLinearGradient(x - 13, 0, x + 13, 0);
        s.addColorStop(0, 'rgba(70,80,130,0)');
        s.addColorStop(.6, 'rgba(70,80,130,.4)');
        s.addColorStop(1, 'rgba(70,80,130,0)');
        a.g.fillStyle = s;
        a.g.fillRect(x - 13, 0, 26, a.h);
    } },
    witch(a) { a.g.fillStyle = css(a.p.accent); for (let i = 0; i < 15; i++) {
        const x = a.r() * a.w, y = a.r() * a.h, s = 6 + a.r() * 9;
        if (i % 3) {
            a.g.beginPath();
            for (let k = 0; k < 10; k++) {
                const q = k % 2 ? s * .45 : s, t = k * .628;
                a.g.lineTo(x + Math.sin(t) * q, y - Math.cos(t) * q);
            }
            a.g.fill();
        }
        else {
            a.g.beginPath();
            a.g.arc(x, y, s * 1.3, .6, 5.2);
            a.g.arc(x + s * .6, y - s * .1, s, 4.9, .9, true);
            a.g.fill();
        }
    } },
    pumpkin(a) { for (let x = 0; x < a.w; x += 32) {
        const s = a.g.createLinearGradient(x, 0, x + 32, 0);
        s.addColorStop(0, css(mix(a.spot, BLACK, .1)));
        s.addColorStop(.3, css(a.base));
        s.addColorStop(.6, css(mix(a.base, WHITE, .25)));
        s.addColorStop(1, css(mix(a.spot, BLACK, .1)));
        a.g.fillStyle = s;
        a.g.fillRect(x, 0, 33, a.h);
    } },
    vampire(a) { a.g.fillStyle = css(a.p.accent); for (let y = 24; y < a.h; y += 64)
        for (let x = (y >> 6) % 2 * 42 + 22; x < a.w; x += 84) {
            a.g.beginPath();
            [[0, 5], [-7, 0], [-14, 7], [-24, -7], [-9, -7], [-5, -13], [0, -7], [5, -13], [9, -7], [24, -7], [14, 7], [7, 0]].forEach(([u, v]) => a.g.lineTo(x + u, y + v));
            a.g.fill();
        } },
    mummy(a) { for (let y = -20; y < a.h + 20; y += 22) {
        const lean = (a.r() - .5) * 26, c = mix(a.base, a.r() < .5 ? WHITE : color(0x8a7347), a.r() * .3);
        a.g.fillStyle = css(c);
        a.g.beginPath();
        a.g.moveTo(0, y);
        a.g.lineTo(a.w, y + lean);
        a.g.lineTo(a.w, y + lean + 25);
        a.g.lineTo(0, y + 25);
        a.g.fill();
        pen(a, color(0x7d683f), 3.5);
        line(a, [0, y], [a.w, y + lean]);
    } },
    skeleton(a) { a.g.fillStyle = '#f6efdc'; pen(a, color(0xf6efdc), 12); a.g.fillRect(118, 0, 20, a.h); for (let y = 20; y < a.h; y += 42) {
        blob(a, 128, y, 19, 13);
        for (const s of [-1, 1]) {
            a.g.beginPath();
            a.g.moveTo(128, y);
            a.g.quadraticCurveTo(128 + s * 70, y - 14, 128 + s * 112, y + 22);
            a.g.stroke();
        }
    } },
    stitched(a) { const n = 86, tones = [a.base, mix(a.base, WHITE, .28), mix(a.base, a.spot, .5), mix(a.base, a.p.accent, .4)]; for (let x = 0; x < 3; x++)
        for (let y = 0; y < 3; y++) {
            a.g.fillStyle = css(tones[Math.floor(a.r() * 4)]);
            a.g.fillRect(x * n, y * n, n, n);
        } pen(a, color(0x17161d), 4); for (let i = 0; i < 3; i++) {
        const k = i * n;
        line(a, [k, 0], [k, a.h]);
        line(a, [0, k], [a.w, k]);
        for (let t = 8; t < a.w; t += 20) {
            line(a, [k - 10, t], [k + 10, t]);
            line(a, [t, k - 10], [t, k + 10]);
        }
    } },
};
// The marks that shine. A coat and its glow draw them with the same dice, so they land in the same places.
function circuits(a, c) { const spots = [[32, 40], [160, 64], [96, 136], [208, 176], [40, 208]]; pen(a, c, 5); a.g.fillStyle = css(c); for (const [x, y] of spots) {
    line(a, [x, y], [x + 28, y], [x + 44, y + 18], [x + 44, y + 40]);
    blob(a, x, y, 7);
    blob(a, x + 44, y + 40, 5);
} }
function stares(a, c) { a.g.fillStyle = css(c); for (const [x, y, s] of [[46, 60, 1], [168, 40, .7], [120, 140, .9], [214, 196, 1], [60, 214, .7]])
    for (const e of [-1, 1]) {
        a.g.beginPath();
        a.g.ellipse(x + e * 13 * s, y, 8 * s, 11 * s, e * .5, 0, 7);
        a.g.fill();
    } }
function invaders(a, c) { a.g.fillStyle = css(c); for (const [X, Y] of [[24, 24], [152, 40], [72, 144], [184, 176]])
    ['0100010', '0011100', '0110110', '1111111', '1011101', '0101010'].forEach((row, y) => [...row].forEach((on, x) => { if (on === '1')
        a.g.fillRect(X + x * 8, Y + y * 8, 8, 8); })); }
const GLOW = { daemote: a => circuits(a, WHITE), scifi: a => circuits(a, WHITE), spooky: a => stares(a, WHITE), arcade: a => invaders(a, WHITE), volcanic: a => cracks(a, WHITE, 7) };
/* ---------- cuts ---------- */
// a ball made of little cubes
function voxels(n) {
    const P = [], N = [], U = [], one = new T.BoxGeometry(2 / n, 2 / n, 2 / n).toNonIndexed(), at = one.attributes, within = (x, y, z) => Math.hypot(...[x, y, z].map(k => (k + .5) * 2 / n - 1)) < 1.02;
    for (let x = 0; x < n; x++)
        for (let y = 0; y < n; y++)
            for (let z = 0; z < n; z++) {
                if (!within(x, y, z))
                    continue;
                const c = [x, y, z].map(k => (k + .5) * 2 / n - 1);
                for (let i = 0; i < at.position.count; i += 6) {
                    const nx = at.normal.getX(i), ny = at.normal.getY(i), nz = at.normal.getZ(i);
                    if (within(x + nx, y + ny, z + nz))
                        continue; // only the faces that show
                    for (let k = i; k < i + 6; k++) {
                        const px = at.position.getX(k) + c[0], py = at.position.getY(k) + c[1], pz = at.position.getZ(k) + c[2];
                        P.push(px, py, pz);
                        N.push(nx, ny, nz);
                        U.push((nx ? pz : px) / 2 + .5, (ny ? pz : py) / 2 + .5);
                    }
                }
            }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
    return g;
}
const made = {}, once = (key, make) => made[key] ||= make(); // shared by every body, like BALL
const isShared = (g) => g === BALL || g === CUBE || Object.values(made).includes(g);
const CUT = {
    dogear: () => ({ round: .3, sides: 7, facet: true, ball: once('fold', () => new T.SphereGeometry(1.04, 9, 7)), skin: { roughness: .95 } }),
    pixmoth: () => ({ round: .5, skin: { roughness: .4 } }),
    tabulisk: () => ({ round: .3, sides: 4, facet: true, ball: once('block', () => rbox(1.72, 1.72, 1.72, .22)) }),
    daemote: () => ({ skin: { roughness: .25 } }),
    polygoat: () => ({ round: 2.6, sides: 5, facet: true, ball: once('gem', () => new T.IcosahedronGeometry(1.06, 1)) }),
    inboxer: () => ({ round: .25, sides: 4, facet: true, ball: once('box', () => rbox(1.7, 1.7, 1.7, .1)), skin: { roughness: .95 } }),
    cachalot: () => ({ round: 3, skin: { roughness: .3 } }),
    scifi: () => ({ round: .6, skin: { roughness: .3, metalness: .35 } }),
    knight: () => ({ round: .6, skin: { roughness: .32, metalness: .55 } }),
    frost: () => ({ round: 2.4, sides: 6, facet: true, ball: once('shard', () => new T.IcosahedronGeometry(1.06, 1)), skin: { roughness: .12, metalness: .1 } }),
    volcanic: () => ({ round: 2.2, sides: 7, facet: true, ball: once('rock', () => { const g = new T.IcosahedronGeometry(1.03, 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) {
            const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + Math.sin(x * 9 + y * 5) * Math.cos(z * 8 - y * 4) * .07;
            P.setXYZ(i, x * k, y * k, z * k);
        } return g; }), skin: { roughness: 1 } }),
    clockwork: () => ({ round: 1.6, sides: 10, facet: true, ball: once('barrel', () => new T.SphereGeometry(1.03, 12, 9)), skin: { roughness: .35, metalness: .5 } }),
    arcade: () => ({ round: .2, sides: 4, facet: true, ball: once('voxel', () => voxels(7)) }),
    subwoof: () => ({ round: 2 }), kilokoo: () => ({ round: 3 }), loadstool: () => ({ round: 3 }), ghost: () => ({ round: 2.5 }), pumpkin: () => ({ round: 3 }),
    candy: () => ({ round: 3, skin: { roughness: .15 } }),
    gilded: () => ({ skin: { roughness: .22, metalness: .65 } }),
    gooey: () => ({ round: 4, skin: { roughness: .04, transparent: true, opacity: .88 } }),
};
// The way this creature's subtype makes a body. A pure creature has the plain way of its type.
function blendOf(b, p) {
    if (KB.isPure(b))
        return {};
    const k = lookOf(b), glow = GLOW[k], c = { coat: COAT[k], glow, ...CUT[k]?.() };
    if (glow)
        c.skin = { ...c.skin, emissive: p.accent, emissiveIntensity: k === 'volcanic' ? 1 : .8 };
    return c;
}
const SHAPE = {
    dogear: [.94, .97, 1.04, 1, .92, 1.08, 1], pixmoth: [.86, .95, .94, 1.08, .8, 1.1, .9], subwoof: [1.16, 1.04, 1.06, 1.02, 1.28, .9, 1.2], reeltail: [.88, 1, 1.14, .96, .95, 1.06, .95],
    brackrab: [1.24, .86, 1, .95, .95, .85, 1.3], zipodillo: [1.14, 1.08, 1.08, .9, 1.2, .8, 1], tabulisk: [1.1, 1.05, 1.05, 1.02, 1.2, .94, 1.15], daemote: [.92, .98, .94, 1.16, .86, .92, 1.05],
    kilokoo: [1.12, 1.16, 1.06, 1, .72, .95, .9], polygoat: [1.08, 1.02, 1.1, .95, 1.05, 1, 1.05], fontelope: [.84, .97, 1, .92, .78, 1.32, .95], hyperlynx: [.88, .95, 1.1, .98, .95, 1.22, 1],
    loadstool: [1.16, 1.1, 1.1, 1.1, 1.12, .74, .9], inboxer: [1.08, 1.06, 1, 1, 1.1, .94, 1.3], cachalot: [1.16, 1.04, 1.16, 1.1, 1, .78, 1.15],
    scifi: [.95, 1, 1, 1.04, 1.1, 1.05, 1.05], spooky: [.86, 1.06, .94, 1.1, .75, 1.12, 1.1], knight: [1.12, 1.04, 1.04, .96, 1.2, .98, 1.15], frost: [1.08, 1.04, 1.04, 1, 1.15, .96, 1.1],
    volcanic: [1.18, 1.06, 1.08, .94, 1.3, .9, 1.25], pirate: [1, 1.02, 1, 1.02, .95, 1.08, 1.08], clockwork: [1.04, 1, 1, 1, .85, 1.1, 1], overgrown: [1.1, 1.1, 1.06, 1, 1.2, 1, 1.1],
    arcade: [1.04, 1, 1, 1.12, 1.1, .88, 1.1], candy: [1.1, 1.06, 1.04, 1.1, .95, .88, 1], gilded: [1.14, 1.08, 1.08, .96, 1.1, .9, 1.1], gooey: [1.18, .88, 1.14, 1.06, 1.25, .8, 1.1],
    ghost: [1.1, 1.08, 1.08, 1.08, 1, .85, 1], witch: [.9, 1.02, .96, 1.04, .8, 1.14, 1.05], pumpkin: [1.2, 1.04, 1.12, 1.06, .95, .86, 1], vampire: [.92, 1.06, .95, 1, .88, 1.12, 1.05], mummy: [1.04, 1.02, 1.02, 1.04, 1.14, 1, 1.12], skeleton: [.82, 1, 1, 1.08, .74, 1.08, 1], stitched: [1.14, 1.08, 1, 1.04, 1.24, 1, 1.25],
};
const points = (g, see) => {
    g.updateWorldMatrix(true, true);
    const back = g.matrixWorld.clone().invert(), v = new T.Vector3();
    g.traverse(o => { const m = o; if (!m.isMesh)
        return; const P = m.geometry.attributes.position, to = back.clone().multiply(m.matrixWorld); for (let i = 0; i < P.count; i++)
        see(v.fromBufferAttribute(P, i).applyMatrix4(to)); });
};
const lowest = (l) => { let low = 0; points(l, v => { low = Math.min(low, v.y); }); return low; };
// Changes the proportions, and keeps the feet on the ground. Gives back how far the body was stretched each way.
function reshape(rig, b) {
    if (KB.isPure(b))
        return V(1, 1, 1);
    const [x, y, z, head, thick, tall, arm] = SHAPE[lookOf(b)], B = rig.body, by = V(x, y, z), was = Math.min(...rig.legs.map(l => l.position.y + lowest(l) * l.scale.y));
    const trunk = new T.Group();
    for (const o of [...B.children])
        if (o.isMesh)
            trunk.add(o);
        else
            o.position.multiply(by);
    trunk.scale.copy(by);
    B.add(trunk);
    rig.head.scale.multiplyScalar(head);
    for (const l of rig.legs)
        l.scale.multiply(V(thick, tall, thick));
    if (!rig.hover && rig.legs.length)
        B.position.y += was - Math.min(...rig.legs.map(l => l.position.y + lowest(l) * l.scale.y));
    // long arms stop short of the ground
    const floor = rig.hover ? -9 : Math.min(...rig.legs.map(l => l.position.y + lowest(l) * l.scale.y)) + .08;
    for (const a of rig.arms) {
        const down = lowest(a);
        a.scale.multiplyScalar(down * arm + a.position.y < floor ? (floor - a.position.y) / down : arm);
    }
    return by;
}
/* ---------- feet and tails ----------
   Feet are drawn on a foot one unit from middle to side, standing on y = 0 and facing +z. "up" is how far the leg goes on above.
   Tails grow along -z from the end of the type's own tail. */
const BODY_TAIL = { pixmoth: [-.62, -.22, -.6], brackrab: [.02, -.62, .2], loadstool: [-.24, -.42, .35] }; // types with no tail of their own get a short one
const FLAT = T && [Math.PI / 2, 0, 0], cuff = (g, m, y, rad = 1, thick = .22) => put(g, new T.TorusGeometry(rad, thick, 8, 20), m, 0, y, 0, 1, FLAT);
const claws = (g, m, n, long = .8) => { for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * (1.7 / n);
    put(g, new T.ConeGeometry(.24, long, 7), m, x, .24, 1.35, 1, [Math.PI / 2 + .15, 0, -x * .25]);
} };
const paw = (g, m) => put(g, BALL, m, 0, .5, .2, [1.15, .55, 1.4]);
const chain = (g, n, a, c, s = .1) => { for (let i = 0; i < n; i++)
    put(g, new T.TorusGeometry(s, s * .3, 8, 16), i % 2 ? c : a, 0, 0, -s * (.8 + i * 1.7), [1, 1, 1], i % 2 ? FLAT : [0, Math.PI / 2, 0]); return -s * (.8 + n * 1.7); };
const FEET = {
    dogear(g, k, up) { put(g, cyl(.8, 1.25, 1.1, 4), k.white, 0, .55, .1, [1, 1, 1.25], [0, Math.PI / 4, 0]); put(g, flat([[-.8, 0], [.8, 0], [0, .9]], .06), k.acc, 0, .1, 1.05, 1, [-.35, 0, 0]); put(g, cyl(1.15, .85, .2, 4), k.dark, 0, Math.min(1.2, up), 0, 1, [0, Math.PI / 4, 0]); },
    pixmoth(g, k) { [k.main, k.acc, k.light, k.dark, k.acc, k.light].forEach((m, i) => put(g, CUBE, m, (i % 3 - 1) * .8, .4, i < 3 ? 1 : .2, [.72, .72, .72])); for (let i = 0; i < 8; i++)
        put(g, BALL, k.white, Math.cos(i * .785) * .8, 1.15, Math.sin(i * .785) * .8, .42); },
    subwoof(g, k) { paw(g, k.main); cuff(g, k.black, .14, 1.15, .16).scale.set(1, 1.2, 1); for (let i = 0; i < 9; i++)
        put(g, new T.ConeGeometry(.42, 1.1, 6), i % 2 ? k.main : k.dark, Math.sin(i * .698) * .9, 1.05, Math.cos(i * .698) * .9, 1, [Math.PI - Math.cos(i * .698) * .35, 0, -Math.sin(i * .698) * .35]); claws(g, k.metal, 3, .5); },
    reeltail(g, k, up) { paw(g, k.main); claws(g, k.white, 3); const y = Math.min(1.7, up); put(g, cyl(1.02, 1.02, .75, 14), k.black, 0, y, 0); for (let i = 0; i < 10; i++)
        for (const e of [-.25, .25])
            put(g, CUBE, k.white, Math.cos(i * .628) * 1.02, y + e, Math.sin(i * .628) * 1.02, [.16, .14, .16], [0, -i * .628, 0]); },
    brackrab(g, k) { for (const s of [-1, 1])
        put(g, tube([V(s * .3, .9, .1), V(s * 1.25, .7, .5), V(s * 1.0, .3, 1.3), V(s * .25, .22, 1.8)], [.45, .42, .3, .06], 14, 9), k.dark); cuff(g, k.acc, 1.0, .75, .2); },
    zipodillo(g, k, up) { paw(g, k.dark); claws(g, k.light, 4, .7); for (let i = 0; i < 2; i++)
        cuff(g, i ? k.main : k.dark, Math.min(1.1 + i * .55, up), 1.05 - i * .1, .3); for (let i = 0; i < 5; i++)
        put(g, CUBE, k.brass, i % 2 ? .12 : -.12, .7 + i * .22, 1.25 - i * .06, [.3, .13, .25]); },
    tabulisk(g, k) { put(g, rbox(2.3, .95, 2.7, .12), k.main, 0, .48, .2); put(g, rbox(2.4, .3, 2.8, .1), k.dark, 0, .15, .2); for (const s of [-1, 0, 1])
        put(g, rbox(.6, .45, .4, .06), s ? k.light : k.acc, s * .74, .42, 1.55); },
    daemote(g, k, up) { for (const s of [-1, 1])
        put(g, tube([V(s * .4, .9, -.2), V(s * .6, .5, .7), V(s * .35, .12, 1.75)], [.55, .5, .06], 10, 9), k.dark); put(g, new T.ConeGeometry(.3, .9, 7), k.dark, 0, .4, -.95, 1, [-1.7, 0, 0]); cuff(g, k.acc, Math.min(1.25, up), 1, .12); },
    kilokoo(g, k) { const beak = M(color(0xf2a233), { roughness: .4 }); for (const a of [-.55, 0, .55, Math.PI])
        put(g, tube([V(0, .4, 0), V(Math.sin(a) * 1, .3, Math.cos(a) * 1), V(Math.sin(a) * 1.9, .1, Math.cos(a) * 1.9)], [.42, .32, .06], 9, 8), beak); for (let i = 0; i < 8; i++)
        put(g, BALL, i % 2 ? k.main : k.light, Math.sin(i * .785) * .65, 1.15, Math.cos(i * .785) * .65, [.42, .62, .42]); },
    polygoat(g, k) { const m = M(k.p.dark, { flatShading: true }), c = M(k.p.accent, { flatShading: true }); for (const s of [-1, 1])
        put(g, cyl(.5, .72, 1, 4), m, s * .55, .5, .3, [1, 1, 1.5], [0, Math.PI / 4, 0]); for (let i = 0; i < 6; i++)
        put(g, new T.TetrahedronGeometry(.6), i % 2 ? c : k.light, Math.sin(i * 1.047) * .75, 1.2, Math.cos(i * 1.047) * .75, 1, [i, i * 2, 0]); },
    fontelope(g, k) { put(g, rbox(2.9, .42, 2.3, .1), k.black, 0, .21, .1); put(g, cyl(.62, 1.15, .6, 18), k.black, 0, .68, 0); put(g, rbox(2.9, .12, .3, .04), k.acc, 0, .5, 1.1); },
    hyperlynx(g, k, up) { paw(g, k.light); for (const s of [-1, 0, 1])
        put(g, BALL, k.light, s * .62, .42, 1.25, [.42, .4, .45]); for (let i = 0; i < 8; i++)
        put(g, new T.TorusGeometry(.36, .1, 8, 14), i % 2 ? k.acc : k.metal, Math.sin(i * .785) * 1.0, Math.min(1.3, up), Math.cos(i * .785) * 1.0, 1, [i % 2 ? Math.PI / 2 : 0, i % 2 ? 0 : i * .785, i % 2 ? i * .785 : 0]); },
    loadstool(g, k) { put(g, new T.SphereGeometry(1.45, 22, 9, 0, 6.283, 0, 1.55), k.acc, 0, 0, .15, [1, .82, 1.15]); for (let i = 0; i < 7; i++)
        put(g, BALL, k.white, Math.sin(i * .9 - 1.8) * 1.0, .72, Math.cos(i * .9 - 1.8) * 1.15 + .15, [.24, .2, .24]); cuff(g, k.white, 1.25, .75, .24); },
    inboxer(g, k, up) { put(g, BALL, k.acc, 0, .6, .3, [1.15, .65, 1.45]); put(g, rbox(2.4, .24, 3, .08), k.white, 0, .12, .25); const y = Math.min(1.5, up); put(g, cyl(1, 1.02, .9, 16), k.acc, 0, y - .1, 0); cuff(g, k.white, y + .4, 1, .16); for (let i = 0; i < 3; i++)
        put(g, CUBE, k.white, 0, .95 + i * .25, 1.12 - i * .05, [.8, .1, .16], [0, 0, i % 2 ? .25 : -.25]); },
    cachalot(g, k) { for (const s of [-1, 0, 1])
        put(g, BALL, k.dark, s * .75, .2, .9, [.55, .18, 1.3], [0, s * .45, 0]); put(g, BALL, k.main, 0, .5, .1, [1.05, .55, 1.1]); },
    scifi(g, k, up) { put(g, rbox(2.3, .9, 2.9, .25), k.metal, 0, .55, .25); put(g, rbox(2.4, .2, 3, .08), k.acc, 0, .1, .25); put(g, cyl(.95, 1.1, 1, 16), k.light, 0, Math.min(1.35, up), 0); cuff(g, k.acc, Math.min(1.75, up + .4), .98, .1); },
    spooky(g, k, up) { for (let i = 0; i < 9; i++) {
        const a = i * .698;
        put(g, new T.ConeGeometry(.42, 1.5 + (i % 3) * .3, 6), i % 3 ? k.dark : k.main, Math.sin(a) * .85, Math.min(.95, up), Math.cos(a) * .85, 1, [Math.PI - Math.cos(a) * .3, 0, -Math.sin(a) * .3]);
    } for (const s of [-1, 0, 1])
        put(g, BALL, k.acc, s * .6, .22, 1.2, [.2, .2, .45]); },
    knight(g, k, up) { put(g, new T.ConeGeometry(1.15, 2.6, 14), k.metal, 0, .4, .8, [1, 1, .55], [Math.PI / 2, 0, 0]); for (let i = 0; i < 3; i++)
        put(g, cyl(1.1 - i * .07, 1.24 - i * .07, .5, 18), k.metal, 0, .35 + i * .42, 0); cuff(g, k.brass, Math.min(1.55, up), 1.0, .13); put(g, BALL, k.acc, 0, Math.min(1.5, up), 1, .28); },
    frost(g, k) { const ice = M(color(0xc9efff), { roughness: .06, transparent: true, opacity: .86, flatShading: true, emissive: color(0x2f86c4), emissiveIntensity: .25 }); for (let i = 0; i < 9; i++) {
        const a = i * .698, h = 1.1 + (i * 5 % 4) * .4;
        put(g, cyl(0, .42, h, 5), ice, Math.sin(a) * 1.0, h * .42, Math.cos(a) * 1.0 + .15, 1, [Math.cos(a) * .4, 0, -Math.sin(a) * .4]);
    } put(g, BALL, k.white, 0, .25, .2, [1.25, .3, 1.4]); },
    volcanic(g, k) { const rock = M(color(0x3a2b2b), { roughness: 1, flatShading: true }); put(g, cyl(1.2, 1.4, .2, 9), k.acc, 0, .1, .1); for (let i = 0; i < 8; i++)
        put(g, new T.DodecahedronGeometry(.6 + (i % 3) * .1), i === 5 ? k.acc : rock, Math.sin(i * .785) * .85, .7 + (i % 2) * .3, Math.cos(i * .785) * .95 + .1, 1, [i, i * 2, 0]); },
    pirate(g, k, up, i) {
        if (i === 1) {
            g.parent.children.forEach(o => { if (o !== g)
                o.visible = false; });
            put(g, cyl(.72, .42, up + 1.2, 12), k.wood, 0, (up + 1.2) / 2, 0);
            cuff(g, k.brass, .3, .48, .12);
            cuff(g, k.black, up * .8, .75, .2);
            return;
        } // one of its legs is a peg
        put(g, BALL, k.black, 0, .5, .35, [1.1, .55, 1.5]);
        put(g, rbox(2.2, .2, 2.9, .06), k.wood, 0, .1, .3);
        const y = Math.min(1.5, up);
        put(g, cyl(1.2, .95, 1.1, 16), k.black, 0, y - .1, 0);
        cuff(g, k.black, y + .45, 1.2, .2);
        put(g, rbox(.8, .6, .2, .08), k.brass, 0, .85, 1.25, 1, [-.5, 0, 0]);
    },
    clockwork(g, k, up) { put(g, new T.SphereGeometry(1.15, 18, 9, 0, 6.283, 0, 1.6), k.brass, 0, 0, .1, [1, .75, 1.2]); const y = Math.min(1.4, up); put(g, cyl(1.02, 1.02, .34, 18), k.brass, 0, y, 0); for (let i = 0; i < 10; i++)
        put(g, rbox(.36, .34, .36, .05), k.brass, Math.cos(i * .628) * 1.12, y, Math.sin(i * .628) * 1.12, 1, [0, -i * .628, 0]); cuff(g, k.dark, y + .35, .8, .16); put(g, BALL, k.acc, 0, .5, 1.35, .24); },
    overgrown(g, k) { const leafy = M(color(0x5fae45), { roughness: .8 }), root = M(color(0x6b4a2c), { roughness: 1 }); for (let i = 0; i < 6; i++) {
        const a = i * 1.047 + .3, l = 1.7 + (i % 2) * .5;
        put(g, tube([V(Math.sin(a) * .5, 1.3, Math.cos(a) * .5), V(Math.sin(a) * 1, .45, Math.cos(a) * 1), V(Math.sin(a + .2) * l, .08, Math.cos(a + .2) * l)], [.45, .36, .07], 10, 7), root);
    } for (let i = 0; i < 6; i++)
        put(g, BALL, leafy, Math.sin(i * 1.05) * 1, 1.15 + (i % 2) * .3, Math.cos(i * 1.05) * 1, [.36, .12, .6], [.4, i * 1.05, 0]); put(g, BALL, k.acc, .5, 1.35, .9, .3); },
    arcade(g, k) { const red = M(color(0xe0353a), { roughness: .3 }); [[0, .3, .4, 2.4, .6, 3, k.black], [0, .85, .2, 2.1, .6, 2.2, red], [0, 1.4, -.1, 1.7, .55, 1.5, red], [0, .8, 1.5, 1.4, .5, .6, k.white], [0, 1.8, -.1, 1.9, .3, 1.7, k.acc]].forEach(([x, y, z, w, h, d, m]) => put(g, CUBE, m, x, y, z, [w, h, d])); },
    candy(g, k) { const pink = M(color(0xff8fb8), { roughness: .2 }); put(g, new T.SphereGeometry(1.25, 20, 9, 0, 6.283, 0, 1.6), k.acc, 0, 0, .15, [1, .85, 1.2]); for (let i = 0; i < 3; i++)
        cuff(g, i % 2 ? k.white : pink, 1.0 + i * .32, 1 - i * .08, .24); for (let i = 0; i < 10; i++)
        put(g, CUBE, i % 2 ? k.white : pink, Math.sin(i * 2.4) * .8, .75, Math.cos(i * 2.4) * .95 + .2, [.12, .12, .34], [i, i * 2, 0]); },
    gilded(g, k, up) { const gold = M(color(0xf4bd3c), { metalness: .8, roughness: .2 }); put(g, new T.SphereGeometry(1.2, 20, 9, 0, 6.283, 0, 1.6), gold, 0, 0, .15, [1, .6, 1.25]); claws(g, gold, 3, 1); const y = Math.min(1.5, up); put(g, cyl(1.12, .95, .7, 18), gold, 0, y, 0); for (let i = 0; i < 6; i++)
        put(g, new T.OctahedronGeometry(.26), i % 2 ? k.acc : k.white, Math.sin(i * 1.047) * 1.08, y, Math.cos(i * 1.047) * 1.08); },
    gooey(g, k, up) { const goo = M(k.p.main, { transparent: true, opacity: .8, roughness: .04, emissive: k.p.main, emissiveIntensity: .2 }); put(g, BALL, goo, 0, .12, .2, [1.9, .16, 1.9]); put(g, BALL, goo, 0, .4, .15, [1.35, .5, 1.45]); for (let i = 0; i < 5; i++)
        put(g, BALL, goo, Math.sin(i * 1.4) * 1.75, .14, Math.cos(i * 1.4) * 1.75 + .2, [.5, .17, .5]); for (let i = 0; i < 4; i++)
        put(g, BALL, goo, Math.sin(i * 1.57 + .5) * .85, Math.min(1.4, up), Math.cos(i * 1.57 + .5) * .85, [.3, .6, .3]); },
    ghost(g, _k, up) { const cloth = M(color(0xf4f1ff), { roughness: 1, ...DBL }); put(g, new T.CylinderGeometry(.85, 1.6, Math.min(2.2, up + .8), 18, 1, true), cloth, 0, Math.min(2.2, up + .8) / 2 + .1, .1); for (let i = 0; i < 9; i++)
        put(g, BALL, cloth, Math.sin(i * .698) * 1.5, .3, Math.cos(i * .698) * 1.5 + .1, [.52, .3 + (i % 2) * .16, .52]); },
    witch(g, k, up) { put(g, tube([V(0, .5, -.6), V(0, .45, .7), V(0, .5, 1.7), V(0, 1.1, 2.1), V(0, 1.35, 1.75)], [1, .85, .42, .2, .1], 18, 12), k.black, 0, .12, 0, [1, .72, 1]); put(g, BALL, k.acc, 0, 1.35, 1.7, .22); for (let i = 0; i < 3; i++)
        cuff(g, i % 2 ? k.black : k.acc, Math.min(1.1 + i * .42, up + i * .1), .92, .22); put(g, rbox(.8, .6, .2, .08), k.brass, 0, .95, .85, 1, [-.6, 0, 0]); },
    pumpkin(g) { const skin = M(color(0xf07c1c), { roughness: .5 }), leafy = M(color(0x4f8a35)), glow = M(color(0xffd23c), { emissive: color(0xffb01c), emissiveIntensity: .9 }); for (let i = 0; i < 9; i++)
        put(g, BALL, skin, Math.sin(i * .698) * .72, .72, Math.cos(i * .698) * .72 + .15, [.68, .74, .68]); for (const s of [-1, 1])
        put(g, flat([[-.28, -.2], [.28, -.2], [0, .3]], .2), glow, s * .5, .85, 1.35); put(g, flat([[-.7, .1], [-.2, -.08], [0, .1], [.2, -.08], [.7, .1], [.3, -.3], [-.3, -.3]], .2), glow, 0, .5, 1.38); for (let i = 0; i < 5; i++)
        put(g, BALL, leafy, Math.sin(i * 1.257) * .75, 1.42, Math.cos(i * 1.257) * .75, [.45, .1, .32], [0, i * 1.257, 0]); },
    vampire(g, k, up) { put(g, BALL, k.black, 0, .5, .5, [.95, .5, 1.7]); put(g, rbox(1.9, .18, 2.9, .06), k.acc, 0, .09, .45); const y = Math.min(1.5, up); put(g, cyl(1.05, .9, 1.1, 16), k.white, 0, y - .1, 0); for (let i = 0; i < 3; i++)
        put(g, BALL, k.black, .2, y - .45 + i * .35, 1, .14); cuff(g, k.acc, y + .5, 1, .14); },
    mummy(g, _k, up) { const linen = M(color(0xe9dcb8), { roughness: 1 }); put(g, BALL, linen, 0, .5, .25, [1.1, .52, 1.4]); for (let i = 0; i < 5; i++) {
        const c = put(g, new T.TorusGeometry(1.02 - i * .03, .2, 6, 18), linen, 0, Math.min(.75 + i * .36, up + .5), 0, 1, [Math.PI / 2 + (i % 2 ? .22 : -.2), i % 2 ? .15 : -.12, 0]);
        c.scale.z = 1.2;
    } for (let i = 0; i < 2; i++)
        put(g, new T.TorusGeometry(.75, .2, 6, 18), linen, 0, .5, .6 + i * .5, [1.3, .75, 1], [0, i ? .2 : -.15, 0]); put(g, rbox(.4, .08, 1.5, .03), linen, 1.1, .1, -.6, 1, [0, -.5, 0]); },
    skeleton(g, k, up) { const bone = M(color(0xf6efdc), { roughness: .6 }); put(g, BALL, bone, 0, .5, -.3, [.72, .5, .6]); for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * .5;
        put(g, tube([V(x * .6, .5, -.1), V(x, .42, .7), V(x * 1.15, .2, 1.6)], [.2, .14, .19], 9, 7), bone);
    } for (const s of [-1, 1])
        put(g, BALL, bone, s * .3, up * .95, .95, .34); put(g, cyl(.2, .2, up * .7, 8), bone, 0, up * .55, .95); put(g, BALL, k.black, 0, .55, .28, .16); },
    stitched(g, k, up) { put(g, rbox(2.5, 1.1, 3.1, .3), k.black, 0, .75, .3); put(g, rbox(2.6, .35, 3.2, .08), k.dark, 0, .18, .3); const y = Math.min(1.6, up); put(g, cyl(1.1, 1.15, .8, 14), k.black, 0, y, 0); for (const s of [-1, 1]) {
        put(g, cyl(.2, .2, .7, 8), k.metal, s * 1.3, y, 0, 1, [0, 0, Math.PI / 2]);
        put(g, cyl(.38, .38, .24, 6), k.metal, s * 1.6, y, 0, 1, [0, 0, Math.PI / 2]);
    } for (let i = 0; i < 3; i++)
        put(g, CUBE, k.white, 0, 1.32, .5 + i * .4, [.8, .1, .12]); },
};
const flame = (g, m, s = 1) => put(g, tube([V(0, 0, .04), V(0, .04 * s, -.14 * s), V(0, .02, -.28 * s), V(0, .12 * s, -.46 * s)], [.05 * s, .13 * s, .09 * s, .005], 14, 10), m);
const TIPS = {
    dogear(g, k) { for (let i = -2; i <= 2; i++) {
        const f = grp(g);
        f.rotation.y = i * .38;
        put(f, flat([[-.09, 0], [.09, 0], [.13, .42], [0, .52], [-.13, .42]], .02), i % 2 ? k.acc : k.white, 0, 0, 0, 1, [-Math.PI / 2, 0, 0]);
    } },
    pixmoth(g, k) { const m = [k.main, k.acc, k.light, k.dark]; for (let x = -2; x <= 2; x++)
        for (let z = 0; z < 4; z++)
            if (Math.abs(x) <= [0, 2, 2, 1][z])
                put(g, rbox(.13, .05, .13, .02), m[(x * x + z) % 4], x * .14, 0, -.06 - z * .14); },
    subwoof(g, k) { put(g, cyl(.1, .1, .26, 14), k.black, 0, 0, -.12, 1, FLAT); put(g, cyl(.05, .05, .2, 12), k.brass, 0, 0, -.33, 1, FLAT); put(g, cyl(.054, .054, .03, 12), k.black, 0, 0, -.35, 1, FLAT); put(g, new T.SphereGeometry(.06, 12, 8), k.brass, 0, 0, -.45); },
    reeltail(g, k, rig) { let q = g; for (let i = 0; i < 4; i++) {
        put(q, rbox(.05, .28, .25, .015), k.black, 0, 0, -.12);
        put(q, CUBE, i % 2 ? k.acc : k.light, 0, 0, -.12, [.07, .15, .17]);
        for (const y of [-.11, .11])
            for (const z of [-.05, -.18])
                put(q, CUBE, k.white, 0, y, z, [.07, .035, .05]);
        q = grp(q, 0, 0, -.24);
        q.rotation.x = [.35, .5, .6, 0][i];
        rig.sway.push([q, 0]);
    } },
    brackrab(g, k) { for (const s of [-1, 1])
        put(g, tube([V(0, 0, 0), V(s * .2, 0, -.1), V(s * .19, .02, -.32), V(s * .03, .04, -.46)], [.07, .09, .08, .012], 16, 9), k.dark); put(g, BALL, k.acc, 0, 0, -.02, .1); },
    zipodillo(g, k) { put(g, rbox(.18, .13, .22, .04), k.brass, 0, 0, -.08); put(g, new T.TorusGeometry(.12, .035, 8, 20), k.brass, 0, 0, -.3, [1, 1.4, 1], FLAT); put(g, rbox(.12, .04, .26, .02), k.main, 0, 0, -.5); },
    tabulisk(g, k) { put(g, rbox(.26, .26, .26, .03), k.light, 0, 0, -.1); put(g, rbox(.2, .2, .2, .03), k.main, .03, .05, -.34); put(g, rbox(.15, .15, .15, .03), k.acc, -.02, .1, -.53); },
    daemote(g, k) { put(g, flat([[-.2, .1], [0, .02], [.2, .1], [0, .46]], .05), k.acc, 0, 0, 0, 1, [-Math.PI / 2, 0, 0]); put(g, new T.TorusGeometry(.09, .025, 8, 18), k.dark, 0, 0, -.02); },
    kilokoo(g, k) { for (let i = -2; i <= 2; i++)
        put(g, BALL, i % 2 ? k.dark : i ? k.main : k.acc, Math.sin(i * .35) * .3, 0, -.26 + Math.abs(i) * .03, [.085, .03, .3], [0, i * .35, 0]); },
    polygoat(g, k) { const f = (c) => M(c, { flatShading: true }); put(g, new T.OctahedronGeometry(.2), f(k.p.accent), 0, .02, -.14, [.9, .9, 1.5]); for (const s of [-1, 1])
        put(g, new T.TetrahedronGeometry(.13), f(k.p.dark), s * .14, 0, -.06, 1, [s, 1, 0]); },
    fontelope(g, k) { put(g, flat([[-.03, 0], [.03, 0], [.13, .26], [0, .52], [-.13, .26]], .03), k.black, 0, 0, 0, 1, [-Math.PI / 2, 0, 0]); put(g, cyl(.035, .035, .08, 10), k.acc, 0, .02, -.26); put(g, cyl(.075, .06, .14, 12), k.brass, 0, .01, .02, 1, FLAT); }, // a pen nib
    hyperlynx(g, k) { const z = chain(g, 4, k.metal, k.acc); put(g, new T.OctahedronGeometry(.1), k.acc, 0, 0, z - .06); },
    loadstool(g, k) { put(g, cyl(.05, .08, .2, 10), k.white, 0, 0, -.08, 1, FLAT); put(g, new T.SphereGeometry(.2, 18, 8, 0, 6.283, 0, 1.6), k.acc, 0, 0, -.14, 1, [-Math.PI / 2, 0, 0]); for (let i = 0; i < 5; i++)
        put(g, BALL, k.white, Math.cos(i * 1.257) * .12, Math.sin(i * 1.257) * .12, -.29, .035); },
    inboxer(g, k) { put(g, cyl(.09, .09, .1, 14), k.white, 0, 0, -.03, 1, FLAT); put(g, BALL, k.acc, 0, .01, -.21, [.18, .16, .19]); put(g, BALL, k.acc, .15, .03, -.15, [.07, .07, .1]); },
    cachalot(g, k) { for (const s of [-1, 1])
        put(g, BALL, k.dark, s * .21, .02, -.15, [.27, .045, .14], [0, s * .5, s * .15]); put(g, BALL, k.main, 0, 0, -.03, [.09, .08, .14]); },
    scifi(g, k, rig) { put(g, cyl(.11, .16, .2, 16), k.metal, 0, 0, -.08, 1, FLAT); put(g, new T.TorusGeometry(.15, .025, 8, 20), k.acc, 0, 0, -.17); rig.flicker.push(put(g, new T.ConeGeometry(.1, .32, 12), k.acc, 0, 0, -.34, 1, [-Math.PI / 2, 0, 0])); },
    spooky(g, k, rig) { rig.flicker.push(flame(g, k.acc, 1.1)); },
    knight(g, k) { put(g, BALL, k.metal, 0, 0, -.15, .15); for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, -1]])
        put(g, new T.ConeGeometry(.05, .15, 8), k.brass, x * .19, y * .19, -.15 + z * .19, 1, [z ? -Math.PI / 2 : y < 0 ? Math.PI : 0, 0, -x * Math.PI / 2]); put(g, cyl(.06, .06, .1, 12), k.brass, 0, 0, 0, 1, FLAT); },
    frost(g, k) { const ice = M(color(0xc9efff), { roughness: .06, transparent: true, opacity: .86, flatShading: true, emissive: color(0x2f86c4), emissiveIntensity: .25 }); for (const [x, y, h] of [[0, 0, .55], [.4, .1, .38], [-.4, .1, .38], [0, .5, .34], [0, -.45, .3]]) {
        const f = grp(g);
        f.rotation.set(-Math.PI / 2 + y, 0, 0);
        f.rotation.z = -x;
        put(f, cyl(0, .075, h, 5), ice, 0, h / 2, 0);
    } put(g, BALL, k.white, 0, 0, 0, .1); },
    volcanic(g, k, rig) { put(g, new T.DodecahedronGeometry(.13), M(color(0x3a2b2b), { roughness: 1, flatShading: true }), 0, 0, -.03); rig.flicker.push(flame(g, k.acc, 1.2)); },
    pirate(g, k) { put(g, cyl(.08, .1, .13, 14), k.wood, 0, 0, -.03, 1, FLAT); put(g, tube([V(0, 0, -.08), V(0, -.02, -.22), V(0, .06, -.38), V(0, .21, -.36), V(0, .23, -.22)], [.035, .035, .035, .03, .006], 20, 9), k.metal); },
    clockwork(g, k) { put(g, cyl(.03, .03, .26, 8), k.brass, 0, 0, -.1, 1, FLAT); put(g, cyl(.17, .17, .05, 24), k.brass, 0, 0, -.34); put(g, cyl(.13, .13, .06, 24), k.white, 0, 0, -.34); put(g, CUBE, k.black, 0, .035, -.38, [.02, .02, .09]); put(g, CUBE, k.black, .03, .035, -.34, [.07, .02, .02]); }, // a pendulum with a clock in it
    overgrown(g, k) { const leafy = M(color(0x5fae45), { roughness: .8 }); put(g, tube([V(0, 0, .05), V(.04, .05, -.12), V(0, .1, -.26)], [.05, .04, .03], 8, 7), leafy); for (let i = 0; i < 6; i++)
        put(g, BALL, k.acc, Math.cos(i * 1.047) * .12, .1 + Math.sin(i * 1.047) * .12, -.28, [.085, .085, .035]); put(g, BALL, k.brass, 0, .1, -.31, .06); for (const s of [-1, 1])
        put(g, BALL, leafy, s * .13, .03, -.08, [.14, .03, .07], [0, s * .5, 0]); },
    arcade(g, k) { put(g, rbox(.24, .24, .1, .03), k.black, 0, 0, -.02); put(g, cyl(.03, .03, .26, 10), k.metal, 0, 0, -.18, 1, FLAT); put(g, BALL, M(color(0xe0353a), { roughness: .2 }), 0, 0, -.36, .12); },
    candy(g, k) { const pink = M(color(0xff8fb8), { roughness: .2 }); for (let i = 0; i < 7; i++) {
        const a = i * .55;
        put(g, BALL, i % 2 ? k.white : pink, 0, .13 - Math.cos(a) * .13 + (i > 3 ? .02 : 0), -.06 - Math.sin(a * .8) * .3, .085 - i * .003);
    } put(g, BALL, k.acc, 0, 0, .02, .1); },
    gilded(g, k) { const gold = M(color(0xf4bd3c), { metalness: .8, roughness: .2 }); for (let i = 0; i < 4; i++)
        put(g, new T.ConeGeometry(.04, .2, 6), gold, Math.cos(i * 1.571) * .1, Math.sin(i * 1.571) * .1, -.1, 1, [-Math.PI / 2, 0, 0]); put(g, new T.TorusGeometry(.1, .035, 8, 18), gold, 0, 0, -.01); put(g, new T.OctahedronGeometry(.13), k.acc, 0, 0, -.2, [1, 1, 1.3]); },
    gooey(g, k) { const goo = M(k.p.main, { transparent: true, opacity: .8, roughness: .04, emissive: k.p.main, emissiveIntensity: .2 }); put(g, BALL, goo, 0, 0, 0, .13); put(g, BALL, goo, 0, -.04, -.17, [.09, .09, .11]); put(g, BALL, goo, 0, -.06, -.36, [.14, .15, .14]); put(g, BALL, k.acc, .03, -.05, -.35, .05); },
    ghost(g) { const cloth = M(color(0xf4f1ff), { roughness: 1, ...DBL }); put(g, new T.CylinderGeometry(.09, .21, .36, 14, 1, true), cloth, 0, 0, -.14, 1, [Math.PI / 2, 0, 0]); for (let i = 0; i < 7; i++)
        put(g, BALL, cloth, Math.cos(i * .898) * .19, Math.sin(i * .898) * .19, -.32, [.08, .08, .07 + (i % 2) * .05]); },
    witch(g, k) { const straw = M(color(0xd2a048)); for (let i = 0; i < 11; i++)
        put(g, new T.ConeGeometry(.045, .46, 5), straw, Math.cos(i * .571) * .08, Math.sin(i * .571) * .08, -.24, 1, [Math.PI / 2 + Math.sin(i * .571) * .25, 0, -Math.cos(i * .571) * .25]); put(g, new T.TorusGeometry(.08, .03, 8, 16), k.acc, 0, 0, -.06); },
    pumpkin(g) { const skin = M(color(0xf07c1c), { roughness: .5 }), leafy = M(color(0x4f8a35)); for (let i = 0; i < 8; i++)
        put(g, BALL, skin, Math.cos(i * .785) * .09, Math.sin(i * .785) * .09, -.2, [.1, .1, .15]); put(g, tube([V(0, 0, .06), V(0, .02, -.04), V(0, 0, -.1)], [.04, .035, .05], 6, 7), leafy); for (const s of [-1, 1])
        put(g, BALL, leafy, s * .1, .03, -.05, [.12, .025, .07], [0, s * .4, 0]); },
    vampire(g, k) { put(g, BALL, k.black, 0, 0, -.12, [.07, .06, .13]); for (const s of [-1, 1]) {
        put(g, flat([[0, .06], [s * .16, .2], [s * .36, .08], [s * .3, -.03], [s * .2, .02], [s * .12, -.06], [0, -.03]], .02), k.black, 0, 0, -.14, 1, [-Math.PI / 2, 0, 0]);
        put(g, new T.ConeGeometry(.025, .07, 6), k.black, s * .04, .03, -.25, 1, [-Math.PI / 2, 0, 0]);
        put(g, BALL, k.acc, s * .03, .05, -.2, .018);
    } },
    mummy(g, _k, rig) { const linen = M(color(0xe9dcb8), { roughness: 1 }); for (const s of [-1, 1]) {
        let q = grp(g, s * .05, 0, 0);
        q.rotation.x = s * .3;
        for (let i = 0; i < 3; i++) {
            put(q, rbox(.11, .025, .2, .01), linen, 0, 0, -.09);
            q = grp(q, 0, 0, -.18);
            q.rotation.x = s * .35;
            rig.sway.push([q, 0]);
        }
    } put(g, BALL, linen, 0, 0, 0, .11); },
    skeleton(g) { const bone = M(color(0xf6efdc), { roughness: .6 }); for (let i = 0; i < 4; i++) {
        put(g, BALL, bone, 0, 0, -.05 - i * .13, [.075 - i * .01, .075 - i * .01, .05]);
        for (const s of [-1, 1])
            put(g, new T.ConeGeometry(.022, .1, 6), bone, s * (.09 - i * .01), 0, -.05 - i * .13, 1, [0, 0, -s * Math.PI / 2]);
    } put(g, new T.ConeGeometry(.045, .16, 8), bone, 0, 0, -.58, 1, [-Math.PI / 2, 0, 0]); },
    stitched(g, k) { put(g, cyl(.13, .13, .16, 14), k.main, 0, 0, -.06, 1, FLAT); for (let i = 0; i < 7; i++)
        put(g, CUBE, k.black, Math.cos(i * .898) * .13, Math.sin(i * .898) * .13, -.06, [.03, .03, .12]); put(g, cyl(.05, .05, .24, 10), k.metal, 0, 0, -.2, 1, FLAT); put(g, cyl(.1, .1, .07, 6), k.metal, 0, 0, -.33, 1, FLAT); },
};
// Puts the subtype's feet on the type's legs, and its tail on the end of the type's tail.
const limbs = (rig, p, b) => { if (!KB.isPure(b))
    withCut({ ball: once('small', () => new T.SphereGeometry(1, 16, 11)) }, p, () => grow(rig, p, b)); }; // small parts need fewer triangles
function grow(rig, p, b) {
    const look = lookOf(b), B = rig.body;
    rig.sway ||= [];
    rig.flicker ||= [];
    const k = { p, main: M(p.main), dark: M(p.dark), light: M(p.light), acc: M(p.accent, { roughness: .35, emissive: p.accent, emissiveIntensity: .15 + (p.shine || 0) * .7 }), metal: M(color(0xc3c9d4), { metalness: .7, roughness: .28 }), brass: M(color(0xe3b75a), { metalness: .75, roughness: .3 }), black: M(color(0x17161d), { roughness: .5 }), white: M(color(0xfffaf0)), wood: M(color(0x8a5a38), { roughness: .9 }) };
    rig.legs.forEach((l, i) => {
        const low = lowest(l), box = new T.Box3();
        points(l, v => { if (v.y < low + .1)
            box.expandByPoint(v); });
        for (const o of [...l.children]) {
            const all = new T.Box3();
            points(o, v => { all.expandByPoint(v.applyMatrix4(o.matrix)); });
            if (all.max.y < low * .4)
                l.remove(o);
        } // the type's own feet make way
        const mid = box.getCenter(V(0, 0, 0)), r = Math.min(.24, Math.abs(l.position.x) * .68, Math.max(.075, (box.max.x - box.min.x) / 2)), rest = lowest(l), g = grp(l, mid.x, low, Math.max(mid.z - r * .3, box.max.z - r * 1.9));
        g.scale.setScalar(r);
        FEET[look](g, k, -low / r * .62, i);
        if (rest > low + .06) {
            const post = rest - low + .08, m = put(g, cyl(.85, .8, post / r, 12), k.main, 0, post / r / 2, 0);
            m.position.x = -mid.x / r;
            m.position.z = -g.position.z / r;
            m.visible = !(look === 'pirate' && i === 1);
        } // an ankle, where the old foot was part of the leg
        g.position.y -= lowest(g) * r; // nothing sticks into the ground
    });
    const own = BODY_TAIL[b.fam];
    if (own) {
        const [y, z, lean] = own, q = grp(B, 0, y, z);
        q.rotation.x = lean;
        put(q, tube([V(0, 0, .12), V(0, 0, -.14), V(0, .03, -.34)], [.15, .11, .06], 10, 10), k.main);
        rig.tail.push(q);
    }
    const end = rig.tail.at(-1);
    if (!end)
        return;
    let back = 0;
    points(end, v => { back = Math.min(back, v.z); });
    const box = new T.Box3();
    points(end, v => { if (v.z < back + .03)
        box.expandByPoint(v); });
    const mid = box.getCenter(V(0, 0, 0)), g = grp(end, mid.x, mid.y, back + .04);
    g.scale.setScalar(b.fam === 'polygoat' || b.fam === 'fontelope' || b.fam === 'inboxer' ? 1 : 1.2);
    TIPS[look](g, k, rig);
}
export { blendOf, reshape, limbs, isShared };
