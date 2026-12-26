// Run state + all player-side combat math (pure, unit-tested).
import { isBare } from '../combat/armor.js'; import { curseOf, hurtOf } from '../combat/judge.js';
import { forge } from './bonds.js';
import { PLAYER, DIFFICULTIES } from '../data/balance.js';
import { START_LOADOUT, SLOTS, LIMIT, MELEE } from '../data/weapons.js';
import { coeff, mobLevel } from './difficulty.js';
import { xpToNext, playerDmgMul, playerHpMul } from './xp.js';
import { hyperbolic, cooldown } from './cards.js';
import { omenK, omenSum } from './omens.js';

export function makeRun(difficulty = 'requiem', seed = Date.now() >>> 0) {
  return {
    seed, difficulty, D: DIFFICULTIES[difficulty].D,
    t: 0, stage: 0, C: 1, mobLevel: 1,
    level: 1, xp: 0, pendingLevels: 0,
    stats: {}, stacks: {}, picks: [],
    hp: PLAYER.baseHp, barrier: 0, chaliceHp: 0,
    loadout: { ...START_LOADOUT }, slot: 1, cardRar: {}, unions: [], relic: null, relicCd: 0, huntCd: 0, bossPeak: 0, buff: {}, kill1s: [],
    owned: Object.fromEntries(SLOTS.map((s) => [s, [START_LOADOUT[s]]])),   // what you walked in with + what is on loan, per slot (inventory)
    kills: 0, killsByType: {}, topHit: 0, damageDealt: 0, dmgBySlot: {}, killsByWeapon: {}, guardT: -1,
    lastCombat: -99, lastHurt: -99,
    slowT: 0, blightT: 0, noCdT: 0, rotPool: 0, elites: 0, chests: 0, rerolls: 2, cov: {}, temper: {}, temperWins: {}, mag: {}, hotMag: 0, shotK: 1, bossDmg: {}, purse: { souls: 0, coins: 0 }, omen: null, vow: null, vowsKept: 0,
    pacts: [], rite: null, bless: null, quest: null, lastQuest: null, questsDone: 0, ritesWon: 0, riteIn: 40, questIn: 55, merchIn: 70, merchHere: 0, wager: null, wagerIn: 170,
  };
}

export function tickRun(run, dt) {
  run.t += dt;
  run.C = coeff(run.t, run.stage, run.D);
  run.mobLevel = mobLevel(run.C);
  for (const k in run.buff) run.buff[k] = Math.max(0, run.buff[k] - dt);
  if (run.bless && (run.bless.t -= dt) <= 0) run.bless = null;
  if (!(run.buff.pred > 0)) run.predator = 0;   // timed buffs (relics, Berserker's Mantle, Predator)
}

export const maxHp = (run) =>
  ((PLAYER.baseHp + (run.stats.flatHp ?? 0)) * playerHpMul(run.level) * (1 + (run.stats.hpPct ?? 0)) + run.chaliceHp)
  * 0.5 ** (run.stats.cursed_halo ?? 0) * (run.stats.cursed_shroud ? 1.5 : 1) * omenK(run, 'hp');

export function addXp(run, amount) {
  run.xp += amount * Math.max(0.1, 1 + (run.stats.xpPct ?? 0)) * 0.75 ** (run.stats.cursed_famine ?? 0) * omenK(run, 'xp');
  let gained = 0;
  while (run.xp >= xpToNext(run.level + gained)) { run.xp -= xpToNext(run.level + gained); gained++; }
  if (gained) { run.pendingLevels += gained; }
  return gained;
}
// Called when a level-up card is resolved: actually raise the level (HP scales up, keep HP ratio)
export function levelUp(run) {
  const before = maxHp(run); run.level++; run.pendingLevels--;
  run.hp = Math.min(maxHp(run), run.hp + (maxHp(run) - before));
}

// ---------- weapons
export const weaponOf = (run, slot = run.slot) => (run.loadout[slot] ? forge(run, run.loadout[slot]) : null);   // bonds + temper included
export const fireInterval = (run, w) => 1 / (w.rate * (1 + (run.stats.fireRate ?? 0) + (run.buff.opus > 0 ? 0.3 : 0) + (run.buff.mantle > 0 ? 0.3 : 0) + (run.predator ?? 0) * 0.08 + (run.buff.feast > 0 ? (run.feast ?? 0) * run.feastPer : 0)));
export const magSize = (run, w) => Math.max(1, Math.round(w.mag * (1 + (run.stats.magPct ?? 0) + (w.judge ? curseOf(run).mag : 0))));
export function critChance(run) { return 0.05 + (run.stats.critChance ?? 0) + (run.buff.censer > 0 ? 1 : 0); }

// A firearm is held to a limit: what the cards multiply it by counts in full up to LIMIT.free and ever less beyond it.
export const softCap = (k) => (k <= LIMIT.free ? k : LIMIT.free * (k / LIMIT.free) ** LIMIT.k);
// Damage for one hit (before enemy-specific conditionals).
export function hitDamage(run, w, rng, sure = false) {   // sure: a guaranteed crit
  const s = run.stats;
  let d = (1 + (s[w.slot === 2 ? 'slotDmg2' : 'slotDmg1'] ?? 0)) * (1 + (s.dmgPct ?? 0));
  if (run.buff.opus > 0) d *= 1.4;
  if (run.t < (run.dashBuffT ?? -1)) d *= 1 + (s.dashDmg ?? 0);
  if (s.swapDmg && run.t < (run.swapT ?? -1)) d *= 1 + s.swapDmg;   // Changing of the Guard
  d *= omenK(run, 'dmg');
  { const low = omenSum(run, 'low'); if (low) d *= 1 + low * Math.max(0, 1 - run.hp / maxHp(run)); }   // Martyr's Fever
  if (s.cursed_shepherd) d *= 0.6 ** s.cursed_shepherd;   // Shepherd's Oath: the eyes fight, you do not
  if (s.cursed_duel) d *= 1 + 0.6 * s.cursed_duel;
  if (run.hp / maxHp(run) < 0.25) d *= 1 + (s.lowHpDmg ?? 0);
  if (s.cursed_halo) d *= 2 ** s.cursed_halo;
  if (w.slot !== 2) d = softCap(d * (run.shotK ?? 1));   // shotK: what the magazine cards make of this round
  d *= w.dmg * playerDmgMul(run.level);
  const cc = critChance(run);
  const crit = rng.next() < Math.min(1, cc) || sure;
  if (crit) d *= 2 + (s.critDmg ?? 0) + Math.max(0, cc - 1);
  return { dmg: d, crit };
}
// Conditionals that depend on the target
export function targetMul(run, mob, dist) {
  const s = run.stats, a = mob.hp >= mob.maxHp * 0.9 ? s.dmgVsHealthy ?? 0 : 0, b = dist <= 10 ? s.dmgClose ?? 0 : 0, c = s.bareDmg && isBare(mob.linkTo ?? mob) ? s.bareDmg : 0, d = mob.boss || mob.type === 'warden' ? s.dmgBoss ?? 0 : 0;
  return run.slot === 1 ? 1 + a + b + c + d : (1 + a) * (1 + b) * (1 + c) * (1 + d);   // firearms: conditions add up; blades have to walk up to it, theirs multiply
}

// ---------- incoming damage. Returns damage actually taken by HP (0 if blocked/absorbed).
export function hurt(run, raw, rng, invulnerable = false) {
  if (invulnerable || raw <= 0) return 0;
  const s = run.stats;
  if (s.block && rng.next() < hyperbolic(s.block)) return 0;   // RoR Tougher Times style
  let d = raw * omenK(run, 'hurt') * 1.35 ** (s.cursed_naked ?? 0) * 100 / (100 + (s.armor ?? 0) + (s.minionWard ?? 0) * (run.eyesUp ?? 0));   // Last Look: every blood-eye beside you is a plate
  if (run.t < (run.guardT ?? -1)) d *= 1 - Math.min(0.6, MELEE.baseGuard + (s.meleeGuard ?? 0));   // blade guard window
  d *= 1 + hurtOf(run);   // VICTORIA's eye
  if (run.barrier > 0) { const a = Math.min(run.barrier, d); run.barrier -= a; d -= a; }
  run.hp -= d; run.lastHurt = run.t;
  return d;
}
export function heal(run, amount, direct = false) {
  if (run.aloft > 0) return;   // the flight of VICTORIA (ascent.js): nothing gives blood back up there
  if (amount <= 0 || (run.stats.cursed_shroud && !direct)) return;   // Penitent's Shroud: no healing at all
  if (!direct) amount *= (1 + (run.stats.healMul ?? 0)) * (run.blightT > 0 ? 0.5 : 1) * omenK(run, 'heal') * (run.wager ? 0.35 : 1);
  if (run.stats.cursed_rot && !direct) { run.rotPool += amount * 2; return; }   // Rotting Chalice: x2, but over time
  const mh = maxHp(run);
  const over = run.hp + amount - mh;
  run.hp = Math.min(mh, run.hp + amount);
  if (over > 0 && run.stats.overheal) run.barrier = Math.min(mh, run.barrier + over * run.stats.overheal);
}
// Per-tick passive effects: regen, Grave Moss, barrier decay
export function passives(run, dt, standingStill) {
  const s = run.stats;
  run.slowT = Math.max(0, run.slowT - dt); run.blightT = Math.max(0, run.blightT - dt); run.noCdT = Math.max(0, run.noCdT - dt);
  if (run.rotPool > 0 && !(run.aloft > 0)) { const a = Math.min(run.rotPool, maxHp(run) * 0.1 * dt); run.rotPool -= a; heal(run, a, true); }
  if (s.cursed_shroud && run.t - run.lastHurt > 2) heal(run, maxHp(run) * 0.15 * dt, true);   // shield-like fast regen
  { const drain = omenSum(run, 'drain'); if (drain) run.hp = Math.max(1, run.hp - maxHp(run) * drain * dt); }   // The Long Thirst never kills by itself
  if (s.regen) heal(run, s.regen * dt);
  if (s.stillHeal && standingStill) heal(run, maxHp(run) * s.stillHeal * dt);
  if (run.barrier > 0) run.barrier = Math.max(0, run.barrier - maxHp(run) * 0.04 * dt);   // RoR: barrier decays
}
export const outOfCombat = (run) => run.t - Math.max(run.lastCombat, run.lastHurt) > 1;
export const moveBonus = (run) => (1 + (run.stats.movePct ?? 0) + (weaponOf(run)?.kind === 'melee' ? MELEE.baseMove + (run.stats.meleeMove ?? 0) : 0) + (run.buff.mantle > 0 ? 0.3 : 0) - (run.slowT > 0 ? 0.5 : 0) + (run.stats.oocMove && outOfCombat(run) ? run.stats.oocMove : 0)) * omenK(run, 'move') - 1;   // Hunter's Haste is the last term
export const dashCooldownMul = (run) => cooldown(1, run.stats);
export { xpToNext };
