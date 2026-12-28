// The creature file format: a beast as a small shareable record, and the sealed .kilo file it travels in.
// Needs engine.js loaded first.
(function (root) {
'use strict';
const KB = typeof module !== 'undefined' && module.exports ? require('./engine.js') : root.KB;
const { RULES, NA, CELLS, STATS, STRAINS, NATURES, ANY_FAM, ANY_SUB, clamp, subOf, newBeast, techCount, equip } = KB;

/* ---------- the record ----------
   Everything a bout needs travels: type, subtype, stats, moves in use, instincts, composure and bond.
   So does what the rules check needs: age, generation, record and weeks of fight school.
   The file it came from does not. fromCard trusts nothing: every value is checked and clamped. */
const cleanText = (v, max) => (typeof v === 'string' ? v : '').replace(/\p{C}/gu, '').trim().slice(0, max);
function toCard(b, keeper = b.keeper) {
  return { k: 1, z: RULES, n: b.name, o: cleanText(keeper, 16), f: b.fam, u: subOf(b), x: b.strain, s: b.seed, t: b.nature, g: b.gen, r: b.rank, a: b.age, l: b.taught || 0, q: STATS.map(k => b.stats[k]), m: b.techs.slice(), e: b.use || {}, c: Math.round(b.composure), b: Math.round(b.bond), i: b.w.map(v => Math.round(v * 20)), v: [b.wins, b.losses, b.cups, ...(b.draws ? [b.draws] : [])] };
}
function fromCard(c) {
  const num = (v, a, z) => { if (typeof v !== 'number' || !isFinite(v)) throw Error('bad card'); return clamp(Math.round(v), a, z); };
  if (!c || c.k !== 1 || !ANY_FAM.includes(c.f) || !ANY_SUB.includes(c.u) || !STRAINS.hasOwnProperty(c.x) || !NATURES.hasOwnProperty(c.t) || ![c.q, c.m, c.i, c.v].every(Array.isArray) || c.q.length !== 6 || c.i.length !== CELLS * NA) throw Error('bad card');
  const b = newBeast({ fam: c.f, sub: c.u, strain: c.x, seed: num(c.s, 0, 4294967295), name: cleanText(c.n, 16) }); b.keeper = cleanText(c.o, 16); b.nature = c.t; b.gen = num(c.g, 1, 999); b.rank = num(c.r, 0, 5); b.age = num(c.a, 0, 400); b.taught = num(c.l, 0, 400);
  STATS.forEach((k, i) => b.stats[k] = num(c.q[i], 1, 999)); b.w = c.i.map(v => num(v, -90, 90) / 20); b.composure = num(c.c, 0, 100); b.bond = num(c.b, 0, 100); [b.wins, b.losses, b.cups, b.draws] = [0, 1, 2, 3].map(i => num(i === 3 && c.v[3] === undefined ? 0 : c.v[i], 0, 9999));
  b.techs = [...new Set(c.m.map(i => num(i, 0, techCount(b) - 1)))].sort((x, y) => x - y); if (!b.techs.length) b.techs = [2]; b.use = {}; for (const i of Object.values(c.e || {})) if (b.techs.includes(i)) equip(b, i); b.guest = true; return b;
}

/* ---------- the sealed file ----------
   KILO | format 1 | kind | 12-byte nonce | AES-GCM ciphertext, which also covers the first six bytes.
   The key has to ship with the game, so this stops casual editing and spots damage. It cannot stop someone
   who reads this source: that is what fair-play.js narrows down, and only a server could close.
   The nonce comes from the contents, so the same creature always makes the same file. */
const KIND = { creature: 1, tournament: 2 }, FORMAT = 1;
/* ---------- before a file is opened ----------
   screenFile looks only at the name and size, which the browser knows without reading anything. It gives the reason to
   refuse a file, in words for the player, or '' to go ahead. A pass proves nothing: unseal and fair-play.js still decide.
   The file's MIME type is left out, because browsers mostly guess it from the name.
   Real creatures are 670 to 952 bytes, and a results file with 64 creatures in it is about 62,000. */
const LIMITS = { creature: { ending: '.kilo', min: 256, max: 2048 }, tournament: { ending: '.kilocup', min: 256, max: 262144 } };
const HIDDEN = /[\p{Cc}\p{Bidi_Control}]/u; // characters that can make a name read as something else
const PROGRAM = /\.(exe|msi|scr|com|bat|cmd|ps1|vbs|js|jar|apk|dmg|pkg|app|sh|html?|svg|lnk)\s*\.[^.]*$/i; // like setup.exe.kilo
function screenFile({ name, size }, kinds = Object.keys(LIMITS)) {
  const kind = kinds.find(k => name.toLowerCase().endsWith(LIMITS[k].ending));
  if (!kind) return `This is not a Kilobeast file. The name should end in ${kinds.map(k => LIMITS[k].ending).join(' or ')}.`;
  if (HIDDEN.test(name)) return 'Its name has hidden characters in it, which can disguise what a file is.';
  if (PROGRAM.test(name)) return 'Its name looks like a program or web page in disguise.';
  if (size < LIMITS[kind].min) return 'It is too small to be a real Kilobeast file. It may be damaged.';
  if (size > LIMITS[kind].max) return `It is too big to be a real ${LIMITS[kind].ending} file.`;
  return '';
}

let keys = null;
function getKeys() {
  const C = globalThis.crypto && globalThis.crypto.subtle; if (!C) throw Error('Creature files need the secure version of this page. Open it with https at the start of the address.');
  return keys = keys || C.digest('SHA-256', new TextEncoder().encode('Something is living in your files.')).then(raw => Promise.all([C.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']), C.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])]));
}
async function seal(kind, value) {
  const [aes, mac] = await getKeys(), C = globalThis.crypto.subtle, head = Uint8Array.of(75, 73, 76, 79, FORMAT, KIND[kind]), text = new TextEncoder().encode(JSON.stringify(value));
  const iv = new Uint8Array(await C.sign('HMAC', mac, text)).slice(0, 12), body = new Uint8Array(await C.encrypt({ name: 'AES-GCM', iv, additionalData: head }, aes, text));
  const out = new Uint8Array(18 + body.length); out.set(head); out.set(iv, 6); out.set(body, 18); return out;
}
// Gives { kind, value }. The messages in here are shown to players as they are.
async function unseal(bytes) {
  if (bytes.length < 6 || bytes[0] !== 75 || bytes[1] !== 73 || bytes[2] !== 76 || bytes[3] !== 79) throw Error('This is not a Kilobeast file.');
  if (bytes[4] !== FORMAT) throw Error('This file was made by a newer version of Kilobeast. Reload the page and try again.');
  const kind = Object.keys(KIND).find(k => KIND[k] === bytes[5]), [aes] = await getKeys();
  try { if (!kind || bytes.length > LIMITS[kind].max) throw 0; const text = await globalThis.crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(6, 18), additionalData: bytes.slice(0, 6) }, aes, bytes.slice(18)); return { kind, value: JSON.parse(new TextDecoder().decode(text)) }; }
  catch { throw Error('This file is damaged or has been edited.'); }
}
const packCreature = (b, keeper) => seal('creature', toCard(b, keeper));
// Gives the beast and the rules version it was saved under.
async function openCreature(bytes) {
  const { kind, value } = await unseal(bytes); if (kind !== 'creature') throw Error('This is a tournament file, not a creature.');
  try { return { beast: fromCard(value), rules: String(value.z) }; } catch { throw Error('This file is damaged or has been edited.'); }
}
const fileNameFor = (name, ending) => (name.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'creature') + ending;

const api = { cleanText, toCard, fromCard, screenFile, seal, unseal, packCreature, openCreature, fileNameFor };
Object.assign(KB, api);
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : this);
