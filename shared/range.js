// A distance drawn as four boxes, far on the left and touching on the right. The filled ones are where something works.
// The game, the tournament page and the wiki all use this. The look is in style.css, and screen readers get the words.
import { BANDS, BAND_AT, TOUCH, WALL, bandOf } from '../rules/engine.js';
const named = (l) => l.map(b => BANDS[b].toLowerCase()).join(' and ');
// `here` underlines the box where the two creatures are standing now.
export function range(at, here, cls = '') {
    const on = [at].flat(), label = `${on.length ? named(on) : 'no'} range${here === undefined ? '' : `, now at ${named([here])}`}`.replace(/^./, c => c.toUpperCase());
    return `<span class="range${cls && ' ' + cls}" role="img" aria-label="${label}" title="${label}">${BANDS.map((_, b) => `<i class="${on.includes(b) ? 'on' : ''}${b === here ? ' here' : ''}"></i>`).reverse().join('')}</span>`;
}
// The row at the top of a bout: how far apart the two are. The needle moves with every step, so you can see how close the next box is.
export function distance(gap) {
    const band = bandOf(gap), ends = [TOUCH, ...BAND_AT, WALL * 2], along = (gap - ends[band]) / (ends[band + 1] - ends[band]);
    return range(band, undefined, 'now').replace('</span>', `<b style="left:${(100 - (band + Math.min(1, Math.max(0, along))) * 25).toFixed(1)}%"></b></span>`);
}
