// How a tournament looks: tables, brackets, matches and the winner. The game and the tournament page both use this
// file and cup.css, so they always match. It only draws what the first `shown` matches have settled.
import * as K from '../rules/index.js';
import * as Cup from '../rules/cup.js';
import { Stage } from './scene.js';
export const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pic = (b) => { let src = ''; try {
    src = Stage.portrait(b);
}
catch { } return src ? `<img class="pic" alt="" src="${src}">` : '<span class="pic"></span>'; }; // no 3D: a plain square
const keeper = (b) => b.keeper ? `kept by ${esc(b.keeper)}` : '', named = (b) => `${esc(b.name)}${b.keeper ? `<small>${keeper(b)}</small>` : ''}`, letter = (g) => String.fromCharCode(65 + g);
const sign = (n) => `${n > 0 ? '+' : ''}${n}`;
function tables({ cup, beasts, shown, me, through = 2 }) {
    if (!cup.groups)
        return '';
    const many = cup.groups.length > 1, swiss = cup.format === 'swiss';
    return `<div class="tables">${cup.groups.map((ids, g) => { const over = !cup.matches.some(m => m.group === g && m.no >= shown); return `<section class="sheet"><h3>${many ? 'Group ' + letter(g) : 'Table'}</h3><table><thead><tr><th scope="col">Creature</th>${[['W', 'Won'], ['D', 'Drawn'], ['L', 'Lost'], ['Health', 'Health'], ['Points', 'Points']].map(([t, n]) => `<th scope="col" aria-label="${n}">${t}</th>`).join('')}</tr></thead><tbody>${Cup.tableOf(cup, g, shown).map((r, i) => `<tr class="${over && i < (many ? through : 1) ? 'through' : ''}${r.id === me ? ' me' : ''}"><td><div class="who"><b class="place">${r.place + 1}${r.level > 1 ? '=' : ''}</b>${pic(beasts[r.id])}<span>${named(beasts[r.id])}</span></div></td><td>${r.won}</td><td>${r.drawn}</td><td>${r.lost}</td><td>${sign(r.margin)}</td><td>${sign(r.points)}</td></tr>`).join('')}</tbody></table></section>`; }).join('')}</div>
  <p class="note">A win is 1 point, a draw 0 and a loss -1. ${swiss ? "Level creatures are split by their opponents' points, then by health." : 'Level creatures are split by the matches between them, then by health.'} Health is what they had left at the end of each bout, minus what the other had. If that is level too, there is a play-off for ${many ? through > 1 ? 'the places in the knockout' : 'the place in the final' : 'first and second place'}. Creatures further down share a place.${swiss && beasts.length % 2 ? ' Sitting out a round counts as a win.' : ''}</p>`;
}
function rounds({ cup, beasts, shown, me, games = 1, replay }) {
    const next = cup.matches[shown], empty = '<div class="side"><span class="blank"></span><span class="fine">To be decided</span></div>';
    const side = (m, i, out) => { const won = out && m.winner === i, drew = out && m.winner === null; return `<div class="side ${drew ? 'drew' : out ? won ? 'won' : 'lost' : ''}${i === me ? ' me' : ''}">${pic(beasts[i])}<span>${named(beasts[i])}</span>${out ? `<i>${games > 1 && !m.bye ? m.score[m.a === i ? 0 : 1] : drew ? 'Draw' : won ? 'Won' : ''}</i>` : ''}</div>`; };
    const card = (m) => {
        const [a, b] = m.from.map(no => no < shown);
        if (m.bye)
            return `<div class="match bye">${a ? side(m, m.a, false) : empty}<p class="fine">${cup.rounds[m.round].stage === 'league' ? 'Sits this round out' : 'Goes straight through'}</p></div>`;
        const out = m.no < shown;
        return `<div class="match ${m === next ? 'next' : ''}">${a ? side(m, m.a, out) : empty}${b ? side(m, m.b, out) : empty}${out && replay ? `<button class="replay" data-do="replay:${m.no}" aria-label="Watch ${esc(beasts[m.a].name)} against ${esc(beasts[m.b].name)} again">Watch again</button>` : ''}</div>`;
    };
    // a play-off stays hidden until the matches that made it necessary are out
    const seen = cup.rounds.map(r => ({ ...r, list: r.list.filter(m => !m.playoff || m.from[0] < shown) })).filter(r => r.list.length), stages = ['league', 'knockout'].map(s => [s, seen.filter(r => r.stage === s)]).filter(([, l]) => l.length);
    return stages.map(([s, l]) => `${stages.length > 1 ? `<h2 class="part">${s === 'league' ? 'Group matches' : 'Knockout'}</h2>` : ''}<div class="bracket ${s}" tabindex="0" aria-label="${s === 'league' ? 'Matches' : 'Bracket'}">${l.map(r => `<section class="round"><h3>${r.name}</h3><div>${r.list.map(card).join('')}</div></section>`).join('')}</div>`).join('');
}
const winner = (b, line) => `<div class="champ">${pic(b)}<div><p>${line}</p><h2>${esc(b.name)}</h2><p>${K.kindName(b)}${b.keeper ? ', ' + keeper(b) : ''}</p></div></div>`;
// "round 2 of group A", "the final"
const where = (cup, m) => { const r = cup.rounds[m.round]; return `${r.stage === 'league' && !m.playoff ? '' : 'the '}${r.name.toLowerCase()}${r.stage === 'league' && cup.groups && cup.groups.length > 1 ? ` of group ${letter(m.group)}` : ''}`; };
// How many matches there are, as far as anyone can tell yet
const total = (cup, shown) => cup.matches.filter(m => !m.playoff || m.from[0] < shown).length;
const board = (o) => tables(o) + rounds(o);
export { pic, keeper, winner, where, total, board };
