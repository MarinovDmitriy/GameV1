// Single source of truth for numbers. Mirrors DESIGN.md; tools/sim.py must agree.
// souls / coins: what the same body and the same Bell pay (wallet.js)
export const DIFFICULTIES = {
  vigil:     { id: 'vigil',     name: 'Vigil',     D: 1, souls: 0.6, coins: 0.5 },
  requiem:   { id: 'requiem',   name: 'Requiem',   D: 2, souls: 1, coins: 1 },
  damnation: { id: 'damnation', name: 'Damnation', D: 3, souls: 1.35, coins: 1.5 },
  perdition: { id: 'perdition', name: 'Perdition', D: 5, souls: 1.8, coins: 2 },
  grave:     { id: 'grave',     name: 'Open Grave', D: 8, souls: 2.5, coins: 3 },
};
export const SCALING = {
  timeK: 0.0506, stageMul: 1.15, levelPerCoeff: 0.33,
  mobHpPerLevel: 0.30, mobDmgPerLevel: 0.20,
  playerDmgPerLevel: 0.03, playerHpPerLevel: 0.04,
};
export const LABELS = [
  // stretched over the whole road (eight places, 18 Bells): the last one belongs to the last place
  [1.0, 'Dusk'], [1.7, 'Nightfall'], [2.8, 'Vespers'], [4.5, 'Compline'], [7.3, 'Penance'],
  [12, 'Inquisition'], [19, 'THE BELL TOLLS'], [30, 'IT SEES YOU'], [46, 'NO ABSOLUTION'],
];
export const DIRECTOR = { creditK: 10, creditPerC: 0.4, minSpawnRadius: 18, maxSpawnRadius: 45, frontConeDeg: 70, perPlace: 0.06 };
export const ELITES = { t1: { hp: 4, dmg: 2, cost: 6, chance: 0.3 }, t2: { hp: 18, dmg: 6, cost: 36, chance: 0.3, fromStage: 5 } };
// No elite outlives a boss: HP stops at this share of an ordinary Bell boss, and an elite's tower shield lets more through.
export const ELITE_CAP = 0.45, GUARD = { normal: 0.1, elite: 0.4 };
// Armour (src/combat/armor.js): 100 lets half a blow in. `floor`: how far below zero a flayed body can be torn; `phase2`: share of what is left that bursts off when a boss turns
export const ARMOR = {
  mob: { imp: 0, ghoul: 12, acolyte: 8, bloater: 0, juggernaut: 60, wraith: 0, shieldbearer: 45, warden: 70, flayed: 35, priest: 15, gazer: 20, weeper: 10, champion: 30 },
  elite: 25, boss: 60, perLevel: 0.035, cap: 120, bossCap: 160, diff: { vigil: 0.45, requiem: 1, damnation: 1.6, perdition: 2, grave: 2.4 }, floor: -25, flayCap: 0.6, penCap: 1, phase2: 0.4,
};
export const XP = { base: 150, growth: 1.12 };
export const CHEST = { X: 5200, cPer: 0.4, elite: 0.01, pity: 420, gap: 110 };   // elites +1%; never two random ones within `gap` s (a third of that under The Gilded Hour / Avarice); none for 7 min → next kill drops one
export const SPIN_TABLES = {
  random: { 1: 45, 2: 32, 3: 17, 4: 4.6, 5: 1.4 },   // v0.11: richer reels
  boss:   { 1: 15, 2: 35, 3: 35, 4: 11.5, 5: 3.5 },
  unlockT3Stage: 1, unlockT4Stage: 3, unlockT5Stage: 4,
};
export const RARITY = {
  order: ['white', 'blue', 'purple', 'gold'],
  weights: { white: 62, blue: 27, purple: 9, gold: 2 },
  bossWeights: { purple: 80, gold: 20 },
  cursedChance: 0.04,             // chance that one offered slot is replaced by a Cursed card
  color: { white: '#d8d4cc', blue: '#4f8dff', purple: '#a24dff', gold: '#ffb52e', cursed: '#3fd8c8' },
};
// The Bell comes a minute in; its boss wears armour (share of damage ignored) that falls a step per minute of waiting. At 0 it tolls on its own.
// Co-op: lift a fallen partner. Costs `cost` of the giver's max HP (they must have more than that), the partner rises with `rise`.
export const RAISE = { cost: 0.8, rise: 0.2, hold: 2, reach: 2.6 };
export const BELL = { appearAfter: 60, reappear: 60, holdout: 60, armour: [0.8, 0.6, 0.4, 0.2, 0], armourStep: 60, autoRingAfter: 240, pack: [2, 4, 6, 8], packHp: { 1: 1, 2: 0.7, 4: 0.6, 6: 0.6, 8: 0.6 }, fightMobs: 0.25, bounty: 90, bossHpBase: 2100, bossHpMul: 8 };
export const PLAYER = {
  baseHp: 100, moveSpeed: 7.5, jumpVel: 7.2, gravity: 22, eyeHeight: 1.65, radius: 0.4,
  dash: { dist: 12, time: 0.2, cd: 3, iframes: 0.22, fovKick: 12, doubleTapMs: 260 },
  wave: { radius: 15, healPerHitPct: 0.014, cd: 12 },
  sande: { slow: 0.4, duration: 8, cd: 40 },
  cdFloor: 0.30,
};
export const INPUT = { deadzone: 0.13, lookCurve: 2.0, lookSpeedYaw: 3.2, lookSpeedPitch: 2.4, chordMs: 70, confirmHoldGuardMs: 250 };

/** The colour of a weapon's tier, the same in every menu: heirloom, common, rare, cursed, unholy, signature. The fifth is the only cold one, so nobody takes it for a cursed one. */
export const TIER_C = ['#a89a86', '#d8cbb2', '#8a6ad8', '#d8202c', '#ffae3a', '#86d0ff'];
