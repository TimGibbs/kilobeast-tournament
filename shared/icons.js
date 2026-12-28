// Small pictures that stand in for words on moves. They take the colour of the text around them. Decoration only: give screen readers the words.
const icon = (inside) => `<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">${inside}</svg>`;
export const AIM = icon('<path d="M8 .5v4M8 11.5v4M.5 8h4M11.5 8h4" stroke="currentColor" stroke-width="2"/><circle cx="8" cy="8" r="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="8" cy="8" r="1.6" fill="currentColor"/>');
export const CHARGE = icon('<path d="M9.8.5 2.6 9.2h4.6L6.2 15.5l7.2-8.9H8.7z" fill="currentColor"/>');
// Moves that carry the one who throws them: closer to the foe, or away from it.
const CLOSER = icon('<path d="M1 8h9M6.5 3.5 11 8l-4.5 4.5M14 2v12" fill="none" stroke="currentColor" stroke-width="2.2"/>'), AWAY = icon('<path d="M15 8H6M9.5 3.5 5 8l4.5 4.5M2 2v12" fill="none" stroke="currentColor" stroke-width="2.2"/>');
export const stepText = (step) => step > 0 ? 'moves in' : step < 0 ? 'backs away' : '';
export const stepIcon = (step) => step ? step > 0 ? CLOSER : AWAY : '';
// The chance to hit and the charge a move costs, on its button in a bout.
export const odds = (hit, cost, step = 0) => `<span class="odds" role="img" aria-label="${hit}% to hit, ${cost} charge${step ? `, ${stepText(step)}` : ''}"><span>${AIM}${hit}%</span><span>${CHARGE}${cost}</span>${step ? `<span>${stepIcon(step)}</span>` : ''}</span>`;
