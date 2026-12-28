// The tournament page: collecting creature files, showing the bracket and playing bouts back in the arena.
// Rules live in rules/, the knockout in cup.js, and the creatures and arena in shared/.
{
const K = KB, $ = id => document.getElementById(id), body = document.body, KEY = 'kilobeast-tournament-1';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// T: name, games per match, beasts entered, turned away, and once drawn: seed, cup (all results) and shown (how many matches are out)
const blank = () => ({ name: '', games: 1, beasts: [], turned: [], cup: null, shown: 0, guest: false, rules: K.RULES });
let T = blank(), canWatch = false, busy = false;

/* ---------- small parts ---------- */
let toastT; const toast = m => { $('toast').textContent = m; $('toast').className = 'on'; clearTimeout(toastT); toastT = setTimeout(() => $('toast').className = '', 3200); };
let modalDone = null; const ask = html => new Promise(res => { modalDone = v => { modalDone = null; $('modal').hidden = true; res(v); }; $('card').innerHTML = html; $('modal').hidden = false; $('card').querySelector('[data-ok]').focus({ preventScroll: true }); });
const pic = b => { let src = ''; if (canWatch) try { src = Stage.portrait(b); } catch { } return src ? `<img class="pic" alt="" src="${src}">` : '<span class="pic"></span>'; };
const keeper = b => b.keeper ? `kept by ${esc(b.keeper)}` : '', plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
function store() { try { localStorage.setItem(KEY, JSON.stringify({ name: T.name, games: T.games, cards: T.beasts.map(b => K.toCard(b)), seed: T.seed, official: T.cup && T.cup.official, shown: T.shown, guest: T.guest, rules: T.rules })); } catch { } }
function restore() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY)); if (!v) return; const t = Object.assign(blank(), { name: String(v.name), games: v.games, beasts: v.cards.map(K.fromCard) });
    if (v.official) Object.assign(t, Cup.fromRecord({ k: 1, z: v.rules, n: v.name, g: v.games, s: v.seed, c: v.cards, r: v.official }), { guest: v.guest, shown: v.shown }), t.cup = Cup.playCup(t);
    else if (v.rules !== K.RULES) return; T = t;
  } catch { }
}

/* ---------- pages ---------- */
function draw() { $('main').innerHTML = T.cup ? bracketPage() : setupPage(); body.dataset.view = T.cup ? 'bracket' : 'setup'; }
function setupPage() {
  const n = T.beasts.length;
  return `<section class="sheet"><h2>Who is entering?</h2><p>Ask everyone for their creature file. They can save one from the Beast page in Kilobeast. Add between 2 and ${Cup.MAX}. The files stay on this device.</p>
    <div class="row"><button class="btn" data-do="pick">Add creature files</button>${n ? '' : '<button class="btn alt" data-do="pick">Open a results file</button>'}</div>
    ${T.turned.length ? `<div class="turned" role="alert"><b>Turned away</b><ul>${T.turned.map(t => `<li><b>${esc(t.who)}.</b> ${esc(t.why)}</li>`).join('')}</ul></div>` : ''}
    ${n ? `<h3>${plural(n, 'creature')} entered</h3><div class="entrants">${T.beasts.map((b, i) => `<div class="entrant">${pic(b)}<div><b>${esc(b.name)}</b><p class="fine">${K.kindName(b)}, rank ${K.RANKS[b.rank]}${b.keeper ? ', ' + keeper(b) : ''}</p></div><button class="x" data-do="drop:${i}" aria-label="Remove ${esc(b.name)}">Remove</button></div>`).join('')}</div>` : ''}</section>
    ${n ? `<section class="sheet"><h2>Set it up</h2><div class="settings"><label class="fine">Tournament name<input type="text" id="nameIn" maxlength="40" value="${esc(T.name)}" placeholder="The Friday cup" autocomplete="off"></label>
    <label class="fine">Each match is<select id="gamesIn">${[[1, 'One bout'], [3, 'Best of three'], [5, 'Best of five']].map(([g, t]) => `<option value="${g}" ${T.games === g ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
    <p class="fine">It is a knockout with a random draw. Creatures fight on their own, and everyone arrives rested.</p><div class="row"><button class="btn" data-do="start" ${n < 2 ? 'disabled' : ''}>Draw the bracket</button>${n < 2 ? '<span class="fine">Add one more creature first.</span>' : ''}</div></section>` : ''}`;
}
function bracketPage() {
  const { rounds, matches, champion } = T.cup, done = T.shown >= matches.length, next = matches[T.shown], total = rounds.length;
  const side = (m, i, out) => { // a place stays blank until the match that fills it has been shown
    if (i === null) return ''; const b = T.beasts[i], won = out && m.winner === i; return `<div class="side ${out ? won ? 'won' : 'lost' : ''}">${pic(b)}<span>${esc(b.name)}${b.keeper ? `<small>${keeper(b)}</small>` : ''}</span>${out ? `<i>${T.games > 1 ? m.score[m.a === i ? 0 : 1] : won ? 'Won' : ''}</i>` : ''}</div>`; };
  const empty = '<div class="side"><span class="blank"></span><span class="fine">To be decided</span></div>', known = (r, k) => { const f = rounds[r - 1][k]; return f.bye || f.no < T.shown; };
  const card = (m, r, k) => {
    if (m.bye) return `<div class="match bye">${side(m, m.a, false)}<p class="fine">Goes straight through</p></div>`;
    const out = m.no < T.shown, a = !r || known(r, k * 2), b = !r || known(r, k * 2 + 1); return `<div class="match ${m === next ? 'next' : ''}">${a ? side(m, m.a, out) : empty}${b ? side(m, m.b, out) : empty}${out && canWatch ? `<button class="replay" data-do="replay:${m.no}" aria-label="Watch ${esc(T.beasts[m.a].name)} against ${esc(T.beasts[m.b].name)} again">Watch again</button>` : ''}</div>`; };
  const C = T.beasts[champion], [a, b] = next ? [T.beasts[next.a], T.beasts[next.b]] : [];
  return `<section class="sheet">${done ? `<div class="champ">${pic(C)}<div><p>${esc(T.name || 'The tournament')} is won by</p><h2>${esc(C.name)}</h2><p>${K.kindName(C)}${C.keeper ? ', ' + keeper(C) : ''}</p></div></div>`
    : `<h2>${esc(T.name || 'The tournament')}</h2><p>Next, in ${(next.round < total - 3 ? '' : 'the ') + Cup.roundName(next.round, total).toLowerCase()}: <b>${esc(a.name)}</b> against <b>${esc(b.name)}</b>.</p>`}
    ${T.rules !== K.RULES ? '<p class="tip warn">This was played under older rules. The results stand, but bouts you watch may go differently.</p>' : ''}
    <div class="row">${done ? '' : `${canWatch ? '<button class="btn" data-do="watch">Watch the next match</button>' : ''}<button class="btn alt" data-do="reveal">Just show the result</button><button class="btn alt" data-do="all">Show every result</button>`}
    <button class="btn ${done && !T.guest ? '' : 'alt'}" data-do="save">Save the results file</button><button class="btn alt" data-do="leave">${T.guest ? 'Close' : 'Start another'}</button></div>
    <p class="fine">${T.guest ? 'These are the results the host saved. You can watch every bout here.' : 'Send the results file to everyone who entered. They can open it on this page and watch the same bouts, without seeing the results first.'}</p>${canWatch ? '' : '<p class="fine">This browser has 3D graphics turned off, so bouts cannot be shown. Results still work.</p>'}</section>
    <div class="bracket" tabindex="0" aria-label="Bracket">${rounds.map((r, i) => `<section class="round"><h3>${Cup.roundName(i, total)}</h3><div>${r.map((m, k) => card(m, i, k)).join('')}</div></section>`).join('')}</div>`;
}

/* ---------- files ---------- */
async function addFiles(files) {
  if (busy || !files.length) return; if (body.dataset.view === 'fight') return; busy = true; const turned = []; let added = 0;
  try {
    for (const f of files) {
      let who = f.name; const no = why => turned.push({ who, why });
      try {
        if (f.size > 262144) { no('This is not a Kilobeast file.'); continue; }
        const bytes = new Uint8Array(await f.arrayBuffer()), { kind, value } = await K.unseal(bytes);
        if (kind === 'tournament') { if (files.length > 1 || T.beasts.length) { no('This is a results file. Open it by itself, with no creatures entered.'); continue; } const r = Cup.fromRecord(value); T = Object.assign(blank(), r, { guest: true }); T.cup = Cup.playCup(T); store(); draw(); scrollTo(0, 0); return; }
        if (T.cup) { no('The draw is already made. Start another tournament to add creatures.'); continue; }
        const { beast: b, rules } = await K.openCreature(bytes); who = `${b.name} (${f.name})`;
        if (rules !== K.RULES) { no(`It was saved under rules ${rules}, and this tournament uses ${K.RULES}. Ask its keeper to save the file again.`); continue; }
        const wrong = K.checkBeast(b); if (wrong.length) { no(wrong.join(' ')); continue; }
        const card = JSON.stringify(K.toCard(b)); if (T.beasts.some(o => JSON.stringify(K.toCard(o)) === card)) { no('It is already entered.'); continue; }
        if (T.beasts.length >= Cup.MAX) { no(`The tournament is full at ${Cup.MAX}.`); continue; }
        T.beasts.push(b); added++;
      } catch (e) { no(e.message); }
    }
    if (T.cup) { if (turned.length) toast(turned[0].why); return; }
    T.turned = turned; store(); draw(); if (added) toast(`${plural(added, 'creature')} entered.`);
  } finally { busy = false; }
}
async function saveResults() {
  try { const url = URL.createObjectURL(new Blob([await K.seal('tournament', Cup.toRecord({ ...T, official: T.cup.official }))], { type: 'application/octet-stream' })), a = document.createElement('a'); a.href = url; a.download = K.fileNameFor(T.name || 'Kilobeast tournament', '.kilocup'); body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); toast(`Saved ${a.download}.`); } catch (e) { toast(e.message); }
}

/* ---------- watching a bout ---------- */
let show = null, speed = 1, acc = 0, uiT = 0, onEnd = null;
const bar = (f, r) => `<div class="bar ${r}"><div><span>${esc(f.m.name)}</span><span>${f.hp}</span></div><i><b style="width:${f.hp / f.max * 100}%"></b></i><i class="c"><b style="width:${f.charge}%"></b></i></div>`;
function drawBars() { const o = show.bout, [a, b] = o.f; $('bars').innerHTML = bar(a, '') + `<div class="t">${Math.max(0, Math.ceil(K.BOUT - o.t))}</div>` + bar(b, 'r'); }
function drawControls() { $('controls').innerHTML = `<div class="under">${[1, 2, 4].map(s => `<button data-sp="${s}" aria-pressed="${speed === s}">${s}x</button>`).join('')}<button data-sp="0">Skip to the result</button></div>`; }
function floatText(i, t, cls) { const [x, y] = Stage.screenOf(i), b = document.createElement('b'); b.textContent = t; b.className = cls || ''; b.style.left = x + (Math.random() - .5) * 30 + 'px'; b.style.top = y + 'px'; $('floaters').append(b); setTimeout(() => b.remove(), 1000); }
function watchGame(m, g) {
  return new Promise(res => {
    show = Cup.boutOf(T.beasts, m, g); acc = -1.2; onEnd = res; body.dataset.view = 'fight'; $('fight').hidden = false; $('feed').textContent = m.games.length > 1 ? `Bout ${g + 1} of the match` : Cup.roundName(m.round, T.cup.rounds.length);
    Stage.paused = false; Stage.setBeast(show.left); Stage.startBout(show.bout, show.right, Math.min(5, m.round)); Stage.tick(0); Stage.snapCam(); drawBars(); drawControls();
  });
}
function stepShow(dt) {
  if (!show) return; const o = show.bout; if (!o.over) { acc += dt * (acc < 0 ? 1 : speed); let n = 0; while (acc >= K.DT && !o.over && n++ < 12) { acc -= K.DT; o.step(); } }
  for (const e of o.events.splice(0)) { Stage.boutEvent(e);
    if (e.e === 'wind') $('feed').textContent = `${o.f[e.i].m.name}: ${e.t.name}`; if (e.e === 'miss') floatText(1 - e.i, 'Miss', 'soft'); if (e.e === 'hit') setTimeout(() => { if (show && show.bout === o) floatText(1 - e.i, e.d + (e.crit ? '!' : ''), e.crit ? 'crit' : e.covered ? 'soft' : ''); }, e.t.band ? 170 : 80);
    if (e.e === 'end') { $('feed').textContent = `${e.how === 'KO' ? 'Knockout' : "Time's up"}. ${o.f[e.w].m.name} wins.`; setTimeout(() => { if (!show || show.bout !== o) return; show = null; Stage.endBout(); Stage.paused = true; $('fight').hidden = true; $('floaters').innerHTML = ''; onEnd(); }, 2300); } }
  uiT += dt; if (uiT > .1) { uiT = 0; drawBars(); }
}
async function watchMatch(m) {
  if (busy) return; busy = true; const score = [0, 0], names = [T.beasts[m.a].name, T.beasts[m.b].name].map(esc);
  for (let g = 0; g < m.games.length; g++) {
    await watchGame(m, g); const r = m.games[g]; score[r.w]++; const last = g === m.games.length - 1;
    const v = await ask(`<h2>${names[r.w]} ${last && m.games.length > 1 ? 'wins the match' : 'wins'}</h2>${T.games > 1 ? `<p>${names[0]} ${score[0]}, ${names[1]} ${score[1]}.</p>` : ''}${r.differs ? '<p>This device scored that bout differently. The host\'s result is the one that counts.</p>' : ''}<div class="row"><button class="btn" data-ok="1">${last ? 'Back to the bracket' : 'Next bout'}</button>${last ? '' : '<button class="btn alt" data-ok="">Skip to the end of the match</button>'}</div>`); if (!v) break;
  }
  if (m.no === T.shown) T.shown++; store(); draw(); busy = false;
}

/* ---------- input ---------- */
const DO = {
  pick() { $('filePick').value = ''; $('filePick').click(); }, drop(i) { T.beasts.splice(+i, 1); store(); draw(); },
  start() { if (T.beasts.length < 2) return; T.seed = crypto.getRandomValues(new Uint32Array(1))[0]; T.turned = []; T.rules = K.RULES; delete T.official; T.shown = 0; T.cup = Cup.playCup(T); store(); draw(); scrollTo(0, 0); },
  watch: () => watchMatch(T.cup.matches[T.shown]), replay: n => watchMatch(T.cup.matches[+n]), reveal() { T.shown++; store(); draw(); }, all() { T.shown = T.cup.matches.length; store(); draw(); }, save: saveResults,
  async leave() {
    if (T.guest) { T = blank(); store(); return draw(); }
    const v = await ask('<h2>Start another tournament?</h2><p>This bracket closes. Save the results file first if you want to keep it.</p><div class="row"><button class="btn" data-ok="same">Same creatures, new draw</button><button class="btn alt" data-ok="new">Start empty</button><button class="btn alt" data-ok="">Go back</button></div>');
    if (!v) return; T = v === 'same' ? Object.assign(blank(), { name: T.name, games: T.games, beasts: T.beasts }) : blank(); store(); draw();
  },
};
addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t || t.disabled) return; const d = t.dataset; if (d.ok !== undefined && modalDone) return modalDone(d.ok);
  if (d.sp !== undefined && show) { if (d.sp !== '0') speed = +d.sp; else if (!show.bout.over) { show.bout.run(); show.bout.events = show.bout.events.slice(-1); drawBars(); } return drawControls(); }
  if (d.do) { const [f, a] = d.do.split(':'); DO[f](a); }
});
addEventListener('input', e => { if (e.target.id === 'nameIn') { T.name = e.target.value; store(); } }); addEventListener('change', e => { if (e.target.id === 'gamesIn') { T.games = +e.target.value; store(); } if (e.target.id === 'filePick') addFiles([...e.target.files]); });
let drag = 0; const over = on => body.classList.toggle('dragging', on); addEventListener('dragenter', e => { e.preventDefault(); drag++; over(true); }); addEventListener('dragleave', () => { if (--drag <= 0) over(false); }); addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => { e.preventDefault(); drag = 0; over(false); addFiles([...e.dataTransfer.files]); });

/* ---------- start ---------- */
try { Stage.init($('stage')); Stage.paused = true; Stage.onFrame = stepShow; canWatch = true; } catch { } // no 3D: the tournament still runs
restore(); draw();
window.Runner = { get T() { return T; }, get show() { return show; } };
}
