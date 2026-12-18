// slot: 1 revolvers / 2 melee / 3 heavy. All hitscan. dps reference values from DESIGN.md
export const WEAPONS = {
  nosferatu: { name: 'Nosferatu',  slot: 1, tier: 0, kind: 'ray',    dmg: 30, rate: 4,   mag: 9,  spread: 0.6 },
  katana:    { name: 'Katana',     slot: 2, tier: 0, kind: 'melee',  dmg: 45, rate: 2.5, mag: 4,  arc: 100, range: 3.2 },
  shotgun:   { name: 'Gravecaller',slot: 3, tier: 1, kind: 'pellets',dmg: 14, rate: 1.4, mag: 6,  pellets: 8, spread: 5 },
  smg:       { name: 'Rattler',    slot: 3, tier: 1, kind: 'ray',    dmg: 12, rate: 14,  mag: 40, spread: 2.2 },
  rifle:     { name: 'Iron Psalm', slot: 3, tier: 2, kind: 'ray',    dmg: 28, rate: 9,   mag: 30, spread: 1.0 },
  waveblade: { name: 'Wave Blade', slot: 2, tier: 2, kind: 'melee',  dmg: 70, rate: 2.2, mag: 4,  arc: 110, range: 3.6, wave: { dmg: 0.6, range: 22, width: 2.5 } },
  skullmg:   { name: 'Ossuary',    slot: 3, tier: 3, kind: 'ray',    dmg: 34, rate: 12,  mag: 100,spread: 1.6, pierce: 1 },
  flamer:    { name: 'Dragonmaw',  slot: 3, tier: 3, kind: 'cone',   dmg: 25, rate: 12,  mag: 60, coneDeg: 28, range: 9 },
  victoria:  { name: 'Victoria',   slot: 3, tier: 4, kind: 'ray',    dmg: 55, rate: 10,  mag: 45, spread: 0.5, splash: { r: 3, mul: 0.4 } },
  sayonara:  { name: 'SAYONARA',   slot: 1, tier: 4, kind: 'ray',    dmg: 60, rate: 12,  mag: 30, spread: 0, dual: true, pierce: 1 },
};
export const START_LOADOUT = { 1: 'nosferatu', 2: 'katana', 3: null };
export const TIER_POOL = { 1: ['shotgun', 'smg'], 2: ['rifle', 'waveblade'], 3: ['skullmg', 'flamer'], 4: ['victoria', 'sayonara'] };
// Magazine = ramp: each consecutive shot in one magazine +rampPerShot dmg; instant cosmetic cycle at the end.
export const MAG_RAMP = { perShot: 0.02 };
