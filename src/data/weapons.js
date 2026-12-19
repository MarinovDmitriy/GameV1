// slot: 1 revolvers / 2 melee / 3 heavy. All hitscan. dps reference values from DESIGN.md
export const WEAPONS = {
  sayo:      { name: 'SaYo',       slot: 1, tier: 0, kind: 'ray',    dmg: 30, rate: 4,   mag: 9,  spread: 0.6 },
  katana:    { name: 'Katana',     slot: 2, tier: 0, kind: 'melee',  dmg: 45, rate: 2.5, mag: 4,  arc: 100, range: 3.2, finisher: { mul: 2.4, arc: 70, line: 9, dash: 6, name: 'IAIDO' }, heavy: { kind: 'cleave', mul: 2.6, line: 8 } },
  shotgun:   { name: 'Gravecaller',slot: 3, tier: 1, kind: 'pellets',dmg: 14, rate: 1.4, mag: 6,  pellets: 8, spread: 5 },
  smg:       { name: 'Rattler',    slot: 3, tier: 1, kind: 'ray',    dmg: 12, rate: 14,  mag: 40, spread: 2.2 },
  rifle:     { name: 'Iron Psalm', slot: 3, tier: 2, kind: 'ray',    dmg: 28, rate: 9,   mag: 30, spread: 1.0, pierce: 1 },
  waveblade: { name: 'Wave Blade', slot: 2, tier: 2, kind: 'melee',  dmg: 70, rate: 2.2, mag: 4,  arc: 110, range: 3.6, wave: { dmg: 0.6, range: 22, width: 2.5 }, finisher: { mul: 1.8, arc: 360, range: 1, waves: 3, name: 'TIDEBREAK' }, heavy: { kind: 'spin', mul: 2.4 } },
  skullmg:   { name: 'Ossuary',    slot: 3, tier: 3, kind: 'ray',    dmg: 34, rate: 12,  mag: 100,spread: 1.6, pierce: 1 },
  flamer:    { name: 'Dragonmaw',  slot: 3, tier: 3, kind: 'cone',   dmg: 25, rate: 12,  mag: 60, coneDeg: 28, range: 9 },
  victoria:  { name: 'Victoria',   slot: 3, tier: 4, kind: 'ray',    dmg: 70, rate: 10,  mag: 45, spread: 0.5, splash: { r: 3.5, mul: 0.6 }, verdict: { every: 8, mul: 3, r: 5 } },
  sayonara:  { name: 'SAYONARA',   slot: 1, tier: 4, kind: 'ray',    dmg: 60, rate: 12,  mag: 30, spread: 0, dual: true, pierce: 1 },
  // ---- v0.8 arsenal
  // Gravemaul: slow overhead slam; the head hits the arc, then a ground shockwave rolls out in front of you
  maul:      { name: 'Gravemaul',  slot: 2, tier: 1, kind: 'melee',  dmg: 95, rate: 1.15, mag: 4, arc: 130, range: 3.8, quake: { dmg: 0.55, r: 5.5, ahead: 2.6, delay: 0.16 }, finisher: { mul: 2.2, arc: 200, range: 0.5, quake: true, name: 'SUNDER' }, heavy: { kind: 'cleave', mul: 2.8, line: 7 } },
  // Bolt Thrower: heavy crossbow quarrels that punch through a line of enemies
  crossbow:  { name: 'Bolt Thrower', slot: 3, tier: 1, kind: 'ray',  dmg: 44, rate: 3.2, mag: 8,  spread: 0.25, pierce: 2, tracer: 0xd8c8a0 },
  // Censer Arc: a lightning beam that leaps from enemy to enemy (falloff per jump)
  censer:    { name: 'Censer Arc', slot: 3, tier: 2, kind: 'chain',  dmg: 24, rate: 8,   mag: 32, range: 34, chain: { jumps: 4, range: 7.5, falloff: 0.72 }, tracer: 0x9fe0ff },
  // Runebreaker: rune-shell hand cannon; every shot detonates where it lands (enemy or wall)
  runecannon:{ name: 'Runebreaker', slot: 3, tier: 3, kind: 'ray',  dmg: 250, rate: 1.35, mag: 6, spread: 0.2, blast: { r: 4.8, mul: 0.6 }, tracer: 0xc090ff },
  // Soul Reaper: a wide reaping arc; each soul cut mends you, each kill sends a wisp after the next victim
  reaper:    { name: 'Soul Reaper', slot: 2, tier: 3, kind: 'melee', dmg: 130, rate: 2.0, mag: 4, arc: 170, range: 4.6, reap: { heal: 1.2, healCap: 8, wisp: 0.6 }, finisher: { mul: 1.9, arc: 360, range: 1.6, name: 'HARVEST' }, heavy: { kind: 'spin', mul: 2.5 } },
  // ---- Blade arsenal II
  // Twin Daggers: dual-wield, hands alternate; quick stabs, finisher = a flurry of extra cuts on everything in front
  daggers:   { name: 'Twin Fangs',  slot: 2, tier: 1, kind: 'melee', dmg: 24, rate: 6.0, mag: 4, arc: 90, range: 2.9, dual: true, finisher: { mul: 1.3, arc: 110, flurry: 5, flurryMul: 0.55, name: 'THOUSAND CUTS' }, heavy: { kind: 'spin', mul: 2.2 } },
  // Twin Katanas: dual-wield cross slashes; finisher = blink through the line, an X-cut detonates behind you
  twinkatana:{ name: 'Gemini Edge', slot: 2, tier: 2, kind: 'melee', dmg: 52, rate: 4.0, mag: 4, arc: 125, range: 3.4, dual: true, finisher: { mul: 2.0, arc: 90, line: 10, dash: 8, xcut: 1.4, name: 'CROSS REQUIEM' }, heavy: { kind: 'cleave', mul: 2.4, line: 9 } },
  // Nocturne: T4 black-and-gold greatsword; finisher splits the ground in a 16 m rift, then the rift erupts
  nocturne:  { name: 'Nocturne',    slot: 2, tier: 4, kind: 'melee', dmg: 250, rate: 2.0, mag: 4, arc: 165, range: 5.0, finisher: { mul: 3.0, arc: 120, line: 16, lineW: 2.2, rift: { delay: 0.28, r: 6.5, mul: 1.6 }, name: 'LAST RITES' }, heavy: { kind: 'cleave', mul: 3.0, line: 12 } },
  // Requiem: organ-pipe gatling; the rotor spins up while you hold the trigger (rate ×0.3 -> ×1 over spinT s)
  organ:     { name: 'Requiem',    slot: 3, tier: 4, kind: 'ray',    dmg: 30, rate: 24,  mag: 120, spread: 1.3, pierce: 1, spin: { min: 0.3, t: 1.1 }, tracer: 0xff8a70 },
};
export const START_LOADOUT = { 1: 'sayo', 2: 'katana', 3: null };
export const TIER_POOL = { 1: ['shotgun', 'smg', 'crossbow', 'maul', 'daggers'], 2: ['rifle', 'waveblade', 'censer', 'twinkatana'], 3: ['skullmg', 'flamer', 'runecannon', 'reaper'], 4: ['victoria', 'sayonara', 'organ', 'nocturne'] };
// Magazine = ramp: each consecutive shot in one magazine +rampPerShot dmg; instant cosmetic cycle at the end.
export const MAG_RAMP = { perShot: 0.02 };
// Blade style: combo resets after comboWindow s; every 3rd strike is the weapon's finisher (default: a 360° spin);
// a lunge closes up to lungeReach m onto the target; guardT s of damage reduction after each swing (base + Iron Stance).
export const MELEE = { comboWindow: 1.1, lungeReach: 4.5, guardT: 0.6, baseGuard: 0.2, baseMove: 0.1, leech: 0.03, leechCap: 0.035, finisher: { mul: 1.8, arc: 360, range: 1.2, name: 'WHIRL' },
  // hold fire past `tap` s after a strike to charge; full after `t` more s; release = heavy (spin 360° or forward cleave + ground line)
  heavy: { tap: 0.2, t: 0.4, mul: 2.6, spinRange: 1.2, cleaveArc: 150, cleaveRange: 1.4, lineW: 2.4, lineMul: 0.7, cdK: 1.5 },
  // attack during / right after a dash: slash along the whole dash path
  dashStrike: { mul: 1.6, width: 2.1, window: 0.3, extend: 2.2 },
  // attack in the air above minH m: slam down, AoE on landing (+bonus per metre fallen)
  plunge: { minH: 1.6, vy: -36, mul: 2.2, r: 4.8, perM: 0.12, maxBonus: 1.0, rPerM: 0.25 },
  // hitstop (ms) on a connecting hit
  hitstop: { strike: 55, finisher: 110, heavy: 120, dash: 70, plunge: 130, fast: 32 } };
