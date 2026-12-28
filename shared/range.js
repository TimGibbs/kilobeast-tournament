// A distance drawn as four boxes, touching on the left and far on the right. The filled ones are where something works.
// The game, the tournament page and the wiki all use this. The look is in style.css, and screen readers get the words.
import { BANDS } from '../rules/engine.js';
const named = (l) => l.map(b => BANDS[b].toLowerCase()).join(' and ');
// `here` underlines the box where the two creatures are standing now.
export function range(at, here, cls = '') {
    const on = [at].flat(), label = `${on.length ? named(on) : 'no'} range${here === undefined ? '' : `, now at ${named([here])}`}`.replace(/^./, c => c.toUpperCase());
    return `<span class="range${cls && ' ' + cls}" role="img" aria-label="${label}" title="${label}">${BANDS.map((_, b) => `<i class="${on.includes(b) ? 'on' : ''}${b === here ? ' here' : ''}"></i>`).join('')}</span>`;
}
// The row at the top of a bout: how far apart the two are.
export const distance = (band) => range(band, undefined, 'now');
