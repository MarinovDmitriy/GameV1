// Hide: every body in the pit wears armour, and raw damage alone does not get through it. Armour A lets 100/(100+A) of a blow in.
//   m.arm  what it was born with · m.flay  the share of it one hunter's first cut takes off (never stacks) · m.torn  what bullets have ripped away since
// Torn past zero the flesh lies open and takes a little MORE than full damage. State lives on the mob, so co-op hunters strip the same hide.
import { ARMOR } from '../data/balance.js';

export const NO_ARMOR = { arm: 0, flay: 0, torn: 0, bare: false };
const diffK = (run) => ARMOR.diff[run.difficulty] ?? 1;
const grow = (run) => 1 + ARMOR.perLevel * Math.max(0, run.mobLevel - 1);
export const mobArmor = (run, type, elite) => Math.min(ARMOR.cap * diffK(run), ((ARMOR.mob[type] ?? 0) + (elite ? ARMOR.elite : 0)) * grow(run) * diffK(run));
export const bossArmor = (run) => Math.min(ARMOR.bossCap, ARMOR.boss * grow(run)) * diffK(run);
/** Armour left on a body right now, `pen`: the share the attacker walks through. Below zero it is raw meat. */
export function armorNow(m, pen = 0) {
  if (!(m.arm > 0)) return 0;
  const a = Math.max(ARMOR.floor, m.arm * (1 - (m.flay ?? 0)) - (m.torn ?? 0)); return a > 0 ? a * (1 - Math.min(ARMOR.penCap, pen)) : a;
}
export const armorMul = (a) => (a >= 0 ? 100 / (100 + a) : 2 - 100 / (100 - a));
/** 1 = whole hide, 0 = none left (for the bar and for the fortitude of a boss). */
export const hideLeft = (m) => (m.arm > 0 ? Math.max(0, Math.min(1, armorNow(m) / m.arm)) : 0);
export const isBare = (m) => m.arm > 0 && armorNow(m) <= 0;
export const penOf = (run, w) => (run.stats.cursed_naked ? 1 : (run.stats.pen ?? 0) + (w?.pen ?? 0));
export const tearOf = (run, w) => (run.stats.tear ?? 0) + (w?.tear ?? 0);

/** Rips armour off. Returns true the moment the last of it goes. */
export function strip(m, tear = 0, flay = 0) {
  if (!(m.arm > 0) || !(tear > 0 || flay > 0)) return false;
  const was = armorNow(m) > 0;
  if (flay > (m.flay ?? 0)) m.flay = Math.min(ARMOR.flayCap, flay);
  if (tear > 0) m.torn = Math.min(m.arm - ARMOR.floor, (m.torn ?? 0) + tear);
  if (was && armorNow(m) <= 0) { m.bare = true; return true; }
  return false;
}
