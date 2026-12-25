// The Unburied starts as a dull blade and is sharpened by what it kills. Three things, all of this vigil only:
//   the tally  - every `every` kills with it raise its damage for good (up to `max` marks);
//   the feud   - kills in a row, up to a hundred: the first `bite` of them add damage, all of them let it fly further; a pause lets it bleed away;
//   the oath   - when the Bell brings its master the feud stands still and is sworn against him: that much more damage to him and his kin
//                until he falls. Then half of it is left to go on with.
export const FEUD = { every: 10, per: 0.06, max: 40, top: 100, bite: 30, kill: 0.01, boss: 0.02, hold: 4, fade: 0.8, keep: 0.5, reach: 9.5, line: 9 };
export const FEUD_ID = 'unburied';

/** What the viewmodel reads: how sharp the local hunter's blade is. */
export const feudNow = { marks: 0 };
const cfg = (w) => ({ ...FEUD, ...(w?.feud ?? {}) });
export const feudKills = (run) => run.killsByWeapon?.[FEUD_ID] ?? 0;
export const marksOf = (run, w = null) => { const F = cfg(w); return Math.min(F.max, Math.floor(feudKills(run) / F.every)); };
export const feudOf = (run) => run.feudN ?? 0;
export const oathOf = (run) => run.oath ?? 0;
/** What the tally and the feud make of its damage; against a boss the oath comes on top. */
export function feudMul(run, w, boss = false) { const F = cfg(w); return (1 + F.per * marksOf(run, w)) * (1 + F.kill * Math.min(F.bite, feudOf(run))) * (boss ? 1 + F.boss * Math.min(F.bite, oathOf(run)) : 1); }
/** How far the feud lets it fly: metres on top of the weapon's range and of the third strike's line; the arc closes as it goes out. */
export function feudReach(run, w) { const k = Math.min(1, Math.max(feudOf(run), oathOf(run)) / FEUD.top); return { k, range: FEUD.reach * k, line: FEUD.line * k, arc: 1 - 0.6 * k }; }
export function feudKill(run, w) { run.feudN = Math.min(cfg(w).top, feudOf(run) + 1); run.feudT = run.t; }
/** armed: is the sword one of the two weapons at hand (it may sleep in its sheath, the feud goes on fading). */
export function tickFeud(run, dt) { feudNow.marks = marksOf(run); if (!run.feudN || oathOf(run)) return; if (run.t - (run.feudT ?? -99) > FEUD.hold) run.feudN = Math.max(0, run.feudN - (FEUD.fade + 0.03 * feudOf(run)) * dt); }
export function swearFeud(run) { if (!oathOf(run) && feudOf(run) >= 1) run.oath = Math.floor(feudOf(run)); return oathOf(run); }
export function endOath(run) { if (!oathOf(run)) return; run.oath = 0; run.feudN = Math.floor(feudOf(run) * FEUD.keep); run.feudT = run.t; }
