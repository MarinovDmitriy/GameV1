// Two hands: slot 1 firearms / 2 blades. One of each is chosen before the vigil. All hitscan. Every weapon has a trait of its own (see TRAIT for the player-facing text):
//   knell: the last round of the drum hits ×n · push: point-blank knockback · splinter: chance to hit neighbours
//   crescendo: +n damage per body already pierced · feast: kills speed up the gun · burn: stacking fire that jumps on death
//   farewell: more damage to the nearly dead · pin: roots what it hits
export const WEAPONS = {
  sayo:      { name: 'First Toll',       slot: 1, tier: 0, kind: 'ray',    dmg: 42, rate: 4,   mag: 9, reload: 1.15, spread: 0.6, knell: 3 },
  katana:    { name: 'Old Oath',     slot: 2, tier: 0, kind: 'melee',  dmg: 45, rate: 2.5, mag: 4,  arc: 100, range: 3.2, finisher: { mul: 2.4, arc: 70, line: 9, dash: 6, name: 'IAIDO' }, heavy: { kind: 'cleave', mul: 2.6, line: 8 } },
  shotgun:   { name: 'The Doorman',slot: 1, tier: 1, kind: 'pellets',dmg: 19, rate: 1.4, mag: 6, reload: 0.42, shells: true, pellets: 8, spread: 5, push: { d: 2.2, range: 9 } },
  smg:       { name: 'Rattler',    slot: 1, tier: 1, kind: 'ray',    dmg: 21, rate: 14,  mag: 40, reload: 1.5, spread: 2.2, splinter: { p: 0.25, n: 2, r: 4.5, mul: 0.6 } },
  rifle:     { name: 'Iron Psalm', slot: 1, tier: 2, kind: 'ray',    dmg: 46, rate: 9,   mag: 30, reload: 1.7, spread: 1.0, pierce: 2, crescendo: 0.4 },
  waveblade: { name: 'Riptide', slot: 2, tier: 2, kind: 'melee',  dmg: 70, rate: 2.2, mag: 4,  arc: 110, range: 3.6, wave: { dmg: 0.8, range: 30, width: 2.8, speed: 34, big: 1.5, fan: 0.24 }, finisher: { mul: 1.6, arc: 140, waves: 3, name: 'TIDEBREAK' }, heavy: { kind: 'cleave', mul: 2.4 } },
  skullmg:   { name: 'Glutton',    slot: 1, tier: 3, kind: 'ray',    dmg: 81, rate: 12,  mag: 100, reload: 2.8, spread: 1.6, pierce: 1, feast: { per: 0.04, max: 10, t: 4 } },
  victoria:  { name: 'Victoria',   slot: 1, tier: 5, kind: 'ray',    dmg: 145, rate: 10,  mag: 50, reload: 2, spread: 0.5, splash: { r: 3.5, mul: 0.6 }, verdict: { every: 8, mul: 3, r: 5 }, judge: true },
  sayonara:  { name: 'SAYONARA',   slot: 1, tier: 5, kind: 'ray',    dmg: 115, rate: 12,  mag: 30, reload: 1.5, spread: 0, dual: true, pierce: 2, farewell: { below: 0.3, mul: 1.4 }, duel: true },
  // ---- v0.8 arsenal
  // Gravemaul: slow overhead slam; the head hits the arc, then a ground shockwave rolls out in front of you
  maul:      { name: 'The Woodcutter',  slot: 2, tier: 1, kind: 'melee',  dmg: 95, rate: 1.15, mag: 4, arc: 130, range: 3.8, quake: { dmg: 0.55, r: 5.5, ahead: 2.6, delay: 0.16 }, finisher: { mul: 2.2, arc: 200, range: 0.5, quake: true, name: 'SUNDER' }, heavy: { kind: 'cleave', mul: 2.8, line: 7 } },
  // Bolt Thrower: heavy crossbow quarrels that punch through a line of enemies
  crossbow:  { name: 'Crucifier', slot: 1, tier: 1, kind: 'ray',  dmg: 64, rate: 3.2, mag: 8, reload: 1.7, spread: 0.25, pierce: 2, pin: 0.9, tracer: 0xd8c8a0 },
  // Censer Arc: a lightning beam that leaps from enemy to enemy (falloff per jump)
  censer:    { name: 'Lightning Rod', slot: 1, tier: 2, kind: 'chain',  dmg: 39, rate: 8,   mag: 32, reload: 1.7, range: 34, chain: { jumps: 4, range: 7.5, falloff: 0.72 }, tracer: 0xff6a4a },
  // Runebreaker: rune-shell hand cannon; every shot detonates where it lands (enemy or wall)
  runecannon:{ name: 'Bell Breaker', slot: 1, tier: 3, kind: 'ray',  dmg: 325, rate: 1.35, mag: 6, reload: 1.9, spread: 0.2, blast: { r: 4.8, mul: 0.6 }, tracer: 0xff4030 },
  // ---- Blade arsenal II
  // Twin Daggers: dual-wield, hands alternate; quick stabs, finisher = a flurry of extra cuts on everything in front
  daggers:   { name: 'Twin Fangs',  slot: 2, tier: 1, kind: 'melee', dmg: 24, rate: 6.0, mag: 4, arc: 90, range: 2.9, dual: true, finisher: { mul: 1.3, arc: 110, flurry: 5, flurryMul: 0.55, name: 'THOUSAND CUTS' }, heavy: { kind: 'spin', mul: 2.2 } },
  // Twin Katanas: dual-wield cross slashes; finisher = blink through the line, an X-cut detonates behind you
  twinkatana:{ name: 'Blood Twins', slot: 2, tier: 2, kind: 'melee', dmg: 52, rate: 4.0, mag: 4, arc: 125, range: 3.4, dual: true, finisher: { mul: 2.0, arc: 90, line: 10, dash: 8, xcut: 1.4, name: 'CROSS REQUIEM' }, heavy: { kind: 'cleave', mul: 2.4, line: 9 } },
  // Nocturne: T4 black-and-gold greatsword; finisher splits the ground in a 16 m rift, then the rift erupts
  nocturne:  { name: 'Nocturne',    slot: 2, tier: 4, kind: 'melee', dmg: 250, rate: 2.0, mag: 4, arc: 165, range: 5.0, finisher: { mul: 3.0, arc: 120, line: 16, lineW: 2.2, rift: { delay: 0.28, r: 6.5, mul: 1.6 }, name: 'LAST RITES' }, heavy: { kind: 'cleave', mul: 3.0, line: 12 } },
  // Requiem: organ-pipe gatling; the rotor spins up while you hold the trigger (rate ×0.3 -> ×1 over spinT s)
  organ:     { name: 'Dies Irae',    slot: 1, tier: 4, kind: 'ray',    dmg: 66, rate: 24,  mag: 120, reload: 3.1, spread: 1.3, pierce: 1, spin: { min: 0.3, t: 1.1 }, tracer: 0xff8a70 },
  // ---- v0.16 arsenal: every weapon asks for a different way to play
  // Hexnail: each hit drives a cursed nail; the 5th nail on one body detonates the hex (blast around it)
  hexnail:   { name: 'Hexnail',    slot: 1, tier: 2, kind: 'ray',    dmg: 49, rate: 5,   mag: 10, reload: 1.5, spread: 0.4, nails: { max: 5, mul: 3.5, r: 3.5 }, tracer: 0xff5a78 },
  // Carillon: the bullet rings from body to body, louder with every bounce
  carillon:  { name: 'Carillon',   slot: 1, tier: 3, kind: 'ray',    dmg: 115, rate: 4,   mag: 8, reload: 1.7, spread: 0.2, ricochet: { jumps: 3, range: 11, gain: 1.2 }, tracer: 0xffd890 },
  // Penance: chain flail, sweeps the full circle and drags the horde in; each hit brands (+8% damage taken per brand), the finisher burns the brands
  flail:     { name: 'Penance',    slot: 2, tier: 3, kind: 'melee',  dmg: 130, rate: 1.5, mag: 4, arc: 360, range: 5.2, pull: 2.6, brand: { max: 5, per: 0.08, t: 6 }, finisher: { mul: 1.6, arc: 360, range: 1.2, confess: 0.6, name: 'CONFESSION' } },
  // Corvid Rings: razor rings thrown down a line; they cut on the way out and again on the way back
  chakram:   { name: 'Corvid Rings', slot: 2, tier: 3, kind: 'melee', dmg: 85, rate: 2.2, mag: 4, arc: 100, range: 3.0, dual: true, thrown: { mul: 0.55, range: 18, width: 1.7, back: 0.34 }, finisher: { mul: 1.6, arc: 140, rings: 5, name: 'MURDER OF CROWS' } },
  // Leviathan: harpoon gun; the lance runs through the line and hauls everything on it to your feet (bosses: +60% damage instead)
  harpoon:   { name: 'Leviathan',  slot: 1, tier: 2, kind: 'ray',    dmg: 175, rate: 1.5, mag: 5, reload: 1.8, spread: 0, pierce: 3, haul: { to: 3.2, max: 22, boss: 1.6, root: 0.7 }, tracer: 0xd8d0c0 },
  // Cinderhail: scattergun loaded with embers; every pellet stacks fire, and the fire jumps when its host dies
  cinder:    { name: 'Cinderhail', slot: 1, tier: 2, kind: 'pellets', dmg: 18, rate: 1.5, mag: 6, reload: 0.4, shells: true, pellets: 8, spread: 6, burn: { mul: 0.5, max: 12, t: 3, spread: 5 }, tracer: 0xff8a30 },
  // ---- v0.21 arsenal
  // Vesper: suppressed SMG; the first hit on an untouched body is an ambush
  vesper:    { name: 'Vesper',     slot: 1, tier: 2, kind: 'ray',    dmg: 29, rate: 13,  mag: 30, reload: 1.45, spread: 1.4, ambush: { above: 0.9, mul: 2.5 }, tracer: 0xff6a50 },
  // Absolver: battle rifle; hits on one body in a row build a sentence, the 6th carries it out
  absolver:  { name: 'Absolver',   slot: 1, tier: 3, kind: 'ray',    dmg: 72, rate: 8.5, mag: 30, reload: 1.75, spread: 0.6, pierce: 1, nails: { max: 6, mul: 3.0, r: 2.6 }, tracer: 0xff4a38 },
  // Reaper: a scythe the dead climb; wide sweeps, the weak are harvested outright and every harvest heals
  reaper:    { name: 'The Reaper', slot: 2, tier: 3, kind: 'melee',  dmg: 150, rate: 1.55, mag: 4, arc: 200, range: 4.6, harvest: { below: 0.18, heal: 0.0072 }, finisher: { mul: 1.9, arc: 360, range: 1.4, name: 'HARVEST' }, heavy: { kind: 'spin', mul: 2.6 } },
  // Longinus: hold to charge, release to loose a lance through every body AND every wall on the line
  rail:      { name: 'Longinus',   slot: 1, tier: 3, kind: 'rail',   dmg: 200, rate: 2.6, mag: 5, reload: 1.8, charge: { t: 0.85, mul: 3.2 }, width: 0.35, range: 120, tracer: 0xff5a3a },
  // Monstrance: a held beam that burns hotter the longer it stays on the same body
  beam:      { name: 'Evil Eye', slot: 1, tier: 3, kind: 'beam',   dmg: 49, rate: 15,  mag: 90, reload: 2, range: 42, focus: { min: 0.6, max: 1.6, t: 2.2, keep: 0.35 }, tracer: 0xff3420 },
  // ---- v0.28 arsenal: the guns that had been lying idle
  // Midwife: MP40; what it bites is open to you, and what it kills feeds the brood
  midwife:   { name: 'The Midwife', slot: 1, tier: 1, kind: 'ray',   dmg: 23, rate: 12,  mag: 32, reload: 1.6, spread: 1.7, bite: { v: 0.06, t: 3 }, hatch: { every: 20 }, tracer: 0xff6a70 },
  // Black Sunday: drum gun; the first rounds after a weapon swap or a dash are the ones that matter
  sunday:    { name: 'Black Sunday', slot: 1, tier: 1, kind: 'ray',  dmg: 26, rate: 11,  mag: 50, reload: 2.2, spread: 2.0, opening: { n: 14, mul: 1.8 }, tracer: 0xffc070 },
  // Widowmaker: carbine; every 4th round is a sure crit
  widow:     { name: 'Widowmaker', slot: 1, tier: 2, kind: 'ray',    dmg: 43, rate: 8.5, mag: 28, reload: 1.6, spread: 0.7, sting: { every: 4 }, tracer: 0xff5a4a },
  // Locust: every 9th hit looses a homing locust
  locust:    { name: 'Locust',     slot: 1, tier: 2, kind: 'ray',    dmg: 28, rate: 13,  mag: 36, reload: 1.4, spread: 1.8, swarm: { every: 9, mul: 1.5 }, tracer: 0xffa060 },
  // Butcher: pump gun with a chainsaw for a bayonet; up close it drinks
  butcher:   { name: 'The Butcher', slot: 1, tier: 2, kind: 'pellets', dmg: 22, rate: 1.45, mag: 7, reload: 0.4, shells: true, pellets: 8, spread: 5.5, drink: { range: 6, heal: 0.00072, cap: 0.0072 }, tracer: 0xff9050 },
  // Martyr: a musket loaded with your own blood
  martyr:    { name: 'Martyr',     slot: 1, tier: 3, kind: 'ray',    dmg: 385, rate: 1.3, mag: 5, reload: 1.9, spread: 0, pierce: 2, tithe: { cost: 0.04, back: 0.04 }, tracer: 0xff2030 },
  // Pallbearer: heavy machine gun; every hit lays another plate of barrier on you
  pallbearer:{ name: 'Pallbearer', slot: 1, tier: 3, kind: 'ray',    dmg: 78, rate: 11,  mag: 100, reload: 3, spread: 1.7, plate: { hit: 0.006, cap: 0.2 }, tracer: 0xffc880 },
  // Gravedigger: bullpup with a spade; kills dig time out of your relic
  digger:    { name: 'Gravedigger', slot: 1, tier: 3, kind: 'ray',   dmg: 62, rate: 10,  mag: 36, reload: 1.8, spread: 1.1, skillCdr: 0.15, tracer: 0xffa878 },
  // Auto-da-Fe: feeds on fire, whoever lit it
  autodafe:  { name: 'Auto-da-Fé', slot: 1, tier: 3, kind: 'ray',    dmg: 66, rate: 10.5, mag: 60, reload: 2.3, spread: 1.5, vsBurn: 1.5, kindle: { every: 4, mul: 0.35, max: 10, t: 3, spread: 4 }, tracer: 0xff7a28 },
  // Stormcrow: every 14th hit calls down thunder
  stormcrow: { name: 'Stormcrow',  slot: 1, tier: 3, kind: 'ray',    dmg: 55, rate: 9.5, mag: 40, reload: 1.8, spread: 0.9, thunder: { every: 14, mul: 5, r: 3.5 }, tracer: 0xffe0d0 },
  // Doomsday: siege launcher; the blast throws bomblets
  doomsday:  { name: 'Doomsday',   slot: 1, tier: 4, kind: 'ray',    dmg: 665, rate: 1.05, mag: 4, reload: 2.4, spread: 0.2, blast: { r: 6, mul: 0.7 }, cluster: { n: 4, mul: 0.3, r: 3 }, tracer: 0xff5028 },
  // The Unburied: nobody holds it. Dull at first, sharpened by its own kills (combat/feud.js); reaches as far as it can fly
  unburied:  { name: 'The Unburied', slot: 2, tier: 5, kind: 'melee', dmg: 86, rate: 1.8, mag: 4, arc: 150, range: 12, send: 0.24, drink: 1.6, art: 'procession', hunt: 'serpent', feud: { every: 10 }, finisher: { mul: 2.2, arc: 60, line: 15, lineW: 1.6, name: 'NO GRAVE' }, heavy: { kind: 'cleave', mul: 2.8, line: 11 } },
};
export const START_LOADOUT = { 1: 'sayo', 2: 'katana' };
export const SLOTS = [1, 2];
export const TIER_POOL = { 1: ['shotgun', 'smg', 'crossbow', 'maul', 'daggers', 'midwife', 'sunday'], 2: ['rifle', 'waveblade', 'censer', 'twinkatana', 'hexnail', 'harpoon', 'cinder', 'vesper', 'widow', 'locust', 'butcher'], 3: ['skullmg', 'runecannon', 'carillon', 'flail', 'chakram', 'rail', 'beam', 'absolver', 'reaper', 'martyr', 'pallbearer', 'digger', 'autodafe', 'stormcrow'], 4: ['organ', 'nocturne', 'doomsday'], 5: ['victoria', 'sayonara', 'unburied'] };
// Firearms: the product of all card damage bonuses counts in full up to ×free, beyond that only to the power k (progression/run.js).
export const LIMIT = { free: 4.5, k: 0.5 };
// Blade style: combo resets after comboWindow s; every 3rd strike is the weapon's finisher (default: a 360° spin);
// a lunge closes up to lungeReach m onto the target; guardT s of damage reduction after each swing (base + Iron Stance).
export const MELEE = { comboWindow: 1.1, lungeReach: 4.5, guardT: 0.6, baseGuard: 0.2, baseMove: 0.1, leech: 0.018, leechCap: 0.021, finisher: { mul: 1.8, arc: 360, range: 1.2, name: 'WHIRL' },
  // hold fire past `tap` s after a strike to charge; full after `t` more s; release = heavy (spin 360° or forward cleave + ground line)
  heavy: { tap: 0.2, t: 0.4, mul: 2.6, spinRange: 1.2, cleaveArc: 150, cleaveRange: 1.4, lineW: 2.4, lineMul: 0.7, cdK: 1.5 },
  // attack during / right after a dash: slash along the whole dash path
  dashStrike: { mul: 1.6, width: 2.1, window: 0.3, extend: 2.2 },
  // attack in the air above minH m: slam down, AoE on landing (+bonus per metre fallen)
  plunge: { minH: 1.6, vy: -36, mul: 2.2, r: 4.8, perM: 0.12, maxBonus: 1.0, rPerM: 0.25 },
  // hitstop (ms) on a connecting hit
  hitstop: { strike: 55, finisher: 110, heavy: 120, dash: 70, plunge: 130, fast: 32 } };

// Player-facing one-liners (inventory, reel)
export const TRAIT = {
  sayo: 'Death knell: the last round of every drum hits for ×3.',
  sayonara: 'A round only scratches (×0.4), but plants a petal in everyone it goes through, up to 15. A miss costs nothing. Reloading tears them all out of everyone at once: up to ×22, and 80% of it bursts on those within 4 m. Press reload again on the beat: +25%. Farewell: +40% below 30% HP. The Last Invitation (R1/E): the healing wave adds 2 petals to up to 8 already marked enemies.',
  hexnail: 'Each hit drives a nail. The 5th on one body detonates the hex: 350% around it.',
  carillon: 'The bullet rings on to 3 more bodies within 11 m, +20% louder with every bounce.',
  katana: 'IAIDO: the third strike cuts a 9 m line.',
  daggers: 'THOUSAND CUTS: the third strike is a flurry of five.',
  maul: 'Every blow sends a shockwave out ahead; the third one is huge.',
  twinkatana: 'CROSS REQUIEM: the third strike leaves an X that detonates along 10 m.',
  waveblade: 'Every swing throws a flying crescent that cuts through all; the third throws three great ones.',
  flail: 'Full-circle swings drag the horde in and brand it (+8% damage taken, up to 5). CONFESSION burns the brands: +60% each.',
  chakram: 'Rings cut on the way out and again on the way back to wherever you are standing by then.',
  nocturne: 'LAST RITES: the third strike splits the ground for 16 m, and the rift erupts.',
  shotgun: 'Point-blank blasts throw the small ones back.',
  smg: 'One hit in four bursts into splinters that find two neighbours.',
  crossbow: 'Bolts run through three bodies and pin them to the floor.',
  rifle: 'Crescendo: goes through three bodies, +40% damage for each one behind.',
  censer: 'Lightning leaps to four more enemies.',
  harpoon: 'Runs four bodies through and hauls them to your feet, stunned. Bosses take +60% instead.',
  cinder: 'Every pellet stacks fire. When a burning body dies, the fire jumps.',
  skullmg: 'Feast: each kill speeds it up by 4%, up to +40%.',
  runecannon: 'Every shell detonates where it lands.',
  vesper: 'Ambush: ×2.5 on anything still above 90% HP.',
  absolver: 'Every hit adds to the sentence. The 6th on one body carries it out: 300% around it.',
  reaper: 'Harvest: whatever drops below 18% HP dies on the blade and gives you back 1.2% HP. Bosses are not wheat.',
  rail: 'Hold to charge, release to loose: up to ×3.2, through every body and every wall.',
  beam: 'The longer the beam stays on one body, the hotter it burns: ×0.6 to ×1.6.',
  victoria: 'THE CURSED EYE. Kills in a row wake it, and the row has no end; a miss, a reload or a swap never breaks it. 20: +15% damage, +40% harm to you. 40: +40%, +70% harm, every hit heals, no lower interface. 60: +50%, +110% harm, only the row is left on the screen, +55% magazine, faster reload, and hunger: 15 s without a kill is death, 35 s with another weapon in the hand. 80: +90%, +130% harm, you bleed. 100: +160%, +160% harm. Against a boss half of the bonus. THE HEART: from 20 on it tears at your hand while you fire. Press RELOAD in time and the next round is a VERDICT; too late and it bites. VERDICT: every 8th round, ×3 through the whole line. E: Cursed Flight, 4 s in the air for a quarter of your health or more, and a landing that breaks the ground.',
  midwife: 'What it bites takes 6% more damage from you. Every 20 kills with it hatch a blood-eye.',
  sunday: 'Opening: the first 14 rounds after a weapon swap or a dash hit for ×1.8.',
  widow: 'Every 4th round is a sure crit.',
  locust: 'Every 9th hit looses a locust that finds its own way: 150%.',
  butcher: 'Every pellet that lands within 6 m gives you back a little blood.',
  martyr: 'Loaded with you: each shot costs 4% of your current HP, never the last drop. A kill gives back 4% of the maximum.',
  pallbearer: 'Every hit lays a plate of barrier on you, up to 20% of max HP.',
  digger: 'Every kill takes 0.15 s off your relic.',
  autodafe: 'Every 4th round ignites. ×1.5 to anything that burns, whoever lit it.',
  stormcrow: 'Every 14th hit calls down thunder: ×5 across 3.5 m.',
  doomsday: 'The shell takes out 6 m and throws four bomblets around.',
  unburied: 'It is not held, it is sent: at the one you look at, wherever he stands, and it drinks deeper than any other. Every 10 kills with it sharpen it by 7% for the whole vigil, up to 40 times. Kills in a row feed the feud, up to 100: +1% damage for each of the first 30, and the longer it is the further the blade flies, from 12 to 18 m. When the Bell brings its master the feud is sworn against him: +2% damage to him for each. While you carry it, The Serpent stands in the place of your relic (L2 / G): the sword goes through five of them one after another for 120% and comes home, through seven from a feud of 35 and nine from 70, every 9 s. The Procession stands in the place of Sandevistan (L1 + R1 / Q): the sword comes to your hand and cuts one arc, nine copies step out along it, and each flies by itself at the nearest enemy for 120%. From a feud of 35 there are 13, from 70 there are 17, and a great one falls last.',
  organ: 'Spins up while you hold the trigger. Then it does not stop.',
};
