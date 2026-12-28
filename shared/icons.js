// Small pictures that stand in for words on moves. They take the colour of the text around them. Decoration only: give screen readers the words.
const icon = (inside) => `<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">${inside}</svg>`;
export const AIM = icon('<path d="M8 .5v4M8 11.5v4M.5 8h4M11.5 8h4" stroke="currentColor" stroke-width="2"/><circle cx="8" cy="8" r="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="8" cy="8" r="1.6" fill="currentColor"/>');
export const CHARGE = icon('<path d="M9.8.5 2.6 9.2h4.6L6.2 15.5l7.2-8.9H8.7z" fill="currentColor"/>');
// The chance to hit and the charge a move costs, on its button in a bout.
export const odds = (hit, cost) => `<span class="odds" role="img" aria-label="${hit}% to hit, ${cost} charge"><span>${AIM}${hit}%</span><span>${CHARGE}${cost}</span></span>`;
