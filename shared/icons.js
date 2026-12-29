// Small pictures that stand in for words on moves. They take the colour of the text around them. Decoration only: give screen readers the words.
const icon = (inside) => `<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">${inside}</svg>`;
export const AIM = icon('<path d="M8 .5v4M8 11.5v4M.5 8h4M11.5 8h4" stroke="currentColor" stroke-width="2"/><circle cx="8" cy="8" r="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="8" cy="8" r="1.6" fill="currentColor"/>');
export const CHARGE = icon('<path d="M9.8.5 2.6 9.2h4.6L6.2 15.5l7.2-8.9H8.7z" fill="currentColor"/>');
export const POWER = icon('<path d="M8 .3 9.8 4.6 14 2.4 12 6.6 15.8 8.6 11.6 10 13 14.4 9.2 12 7.2 15.8 6 11.6 1.6 13 3.8 9.2.2 7.2 4.4 6 2.6 1.8 6.4 4.2z" fill="currentColor"/>');
// A blade, for how often a hit is critical, and a bolt going down, for the charge a hit takes from the foe.
export const CRITICAL = icon('<path d="M15.5.5 14 6.3 7.2 12 4 8.8 9.7 2z" fill="currentColor"/><path d="M2.6 7.6l5.8 5.8M4.6 11.4.9 15.1" stroke="currentColor" stroke-width="2.2"/>');
export const SAP = icon('<path d="M6.4.5.8 8.3h3.4L3.2 15.5 9.6 6.6H6.2L8.4.5z" fill="currentColor"/><path d="M12.6 3v10M9.8 9.8l2.8 3.4 2.8-3.4" fill="none" stroke="currentColor" stroke-width="2"/>');
// Moves that carry the one who throws them: closer to the foe, or away from it.
const CLOSER = icon('<path d="M1 8h9M6.5 3.5 11 8l-4.5 4.5M14 2v12" fill="none" stroke="currentColor" stroke-width="2.2"/>'), AWAY = icon('<path d="M15 8H6M9.5 3.5 5 8l4.5 4.5M2 2v12" fill="none" stroke="currentColor" stroke-width="2.2"/>');
export const stepText = (step) => step > 0 ? 'moves in' : step < 0 ? 'backs away' : '';
export const stepIcon = (step) => step ? step > 0 ? CLOSER : AWAY : '';
export const moveText = ({ pow, hit, cost, crit, sap }) => `${Math.round(pow)} power, ${hit}% to hit, ${cost} charge, ${crit}% critical${sap ? `, saps ${sap}` : ''}`;
export const moveStats = (t) => `<span class="stats" role="img" aria-label="${moveText(t)}"><span>${POWER}${Math.round(t.pow)}</span><span>${AIM}${t.hit}%</span><span>${CHARGE}${t.cost}</span><span>${CRITICAL}${t.crit}%</span>${t.sap ? `<span>${SAP}${t.sap}</span>` : ''}</span>`;
// The chance to hit and the charge a move costs, on its button in a bout.
export const odds = (hit, cost, step = 0) => `<span class="odds" role="img" aria-label="${hit}% to hit, ${cost} charge${step ? `, ${stepText(step)}` : ''}"><span>${AIM}${hit}%</span><span>${CHARGE}${cost}</span>${step ? `<span>${stepIcon(step)}</span>` : ''}</span>`;
