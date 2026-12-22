// Card pool. v: value per rarity (missing rarity = card cannot roll at that rarity).
// stack: 'add' (sum), 'mul' (product of (1-v)), 'hyper' (1-1/(1+sum)), 'flag'.
// cap: max total (for add) or max stacks (for flag/count).
const W = 'white', B = 'blue', P = 'purple', G = 'gold';
const v = (w, b, p, g) => Object.fromEntries([[W, w], [B, b], [P, p], [G, g]].filter(([, x]) => x != null));

export const CARDS = [
  // --- core stats ---
  { id: 'slot1',    name: 'Slot I Damage',      stat: 'slotDmg1', v: v(.05, .10, .15, .30), stack: 'add', fmt: '+{p} damage to Slot I' },
  { id: 'slot2',    name: 'Slot II Damage',     stat: 'slotDmg2', v: v(.05, .10, .15, .30), stack: 'add', fmt: '+{p} damage to Slot II' },
  { id: 'slot3',    name: 'Slot III Damage',    stat: 'slotDmg3', v: v(.05, .10, .15, .30), stack: 'add', fmt: '+{p} damage to Slot III' },
  { id: 'hourglass',name: 'Hourglass',          stat: 'cdr',      v: v(.02, .05, .07, .10), stack: 'mul', fmt: '-{p} skill cooldowns' },
  { id: 'phantom',  name: 'Phantom Step',       stat: 'dashCharges', v: v(null, null, 1, null), stack: 'add', capStacks: 2, fmt: '+1 Dash charge' },
  { id: 'vitality', name: 'Vitality',           stat: 'flatHp',   v: v(10, 20, 35, 60),     stack: 'add', fmt: '+{n} base HP' },
  { id: 'ironvigil',name: 'Iron Vigil',         stat: 'hpPct',    v: v(.05, .10, .15, .25), stack: 'add', fmt: '+{p} max HP' },
  { id: 'litany',   name: 'Rapid Litany',       stat: 'fireRate', v: v(.04, .08, .12, .20), stack: 'add', fmt: '+{p} fire rate & swing speed' },
  { id: 'chamber',  name: 'Deep Chamber',       stat: 'magPct',   v: v(.10, .20, .30, .50), stack: 'add', fmt: '+{p} magazine size (longer damage ramp)' },
  { id: 'eye',      name: "Executioner's Eye",  stat: 'critChance', v: v(.03, .06, .09, .15), stack: 'add', fmt: '+{p} crit chance' },
  { id: 'guillotine',name: 'Guillotine',        stat: 'critDmg',  v: v(.10, .20, .30, .50), stack: 'add', fmt: '+{p} crit damage' },
  { id: 'sin',      name: 'Sin',                stat: 'dmgPct',   v: v(.03, .06, .09, .15), stack: 'add', fmt: '+{p} all damage' },
  { id: 'pact',     name: 'Blood Pact',         stat: 'leech',    v: v(.005, .01, .015, .03), stack: 'add', cap: .10, fmt: '{p} of damage dealt heals you' },
  { id: 'boneplate',name: 'Bone Plate',         stat: 'armor',    v: v(5, 10, 15, 25),      stack: 'add', fmt: '+{n} armor' },
  { id: 'tide',     name: 'Sanguine Tide',      stat: 'regen',    v: v(.3, .6, 1, 2),       stack: 'add', fmt: '+{n} HP/s regeneration' },
  { id: 'wraith',   name: 'Wraithwalk',         stat: 'movePct',  v: v(.03, .06, .09, .15), stack: 'add', cap: .60, fmt: '+{p} move speed' },
  { id: 'hymn',     name: 'Hymn of Hunger',     stat: 'waveRadius', v: v(.05, .10, .15, .25), stack: 'add', cap: 1.0, fmt: '+{p} Vampiric Wave radius' },
  { id: 'gravepull',name: 'Grave Pull',         stat: 'magnet',   v: v(.10, .20, .30, .50), stack: 'add', fmt: '+{p} XP pickup radius' },
  { id: 'ashes',    name: 'Ashes of the Fallen',stat: 'xpPct',    v: v(.03, .06, .09, .15), stack: 'add', fmt: '+{p} experience' },
  { id: 'harvest',  name: 'Bloody Harvest',     stat: 'healOnKill', v: v(null, 1, 2, 4),    stack: 'add', fmt: 'Kills heal {n} HP' },
  { id: 'frozen',   name: 'Frozen Hour',        stat: 'sandeTime', v: v(null, null, 1, 2),  stack: 'add', cap: 4, fmt: '+{n}s Sandevistan duration' },
  { id: 'rites',    name: 'Last Rites',         stat: 'lowHpDmg', v: v(null, null, .30, .60), stack: 'add', fmt: '+{p} damage below 25% HP' },
  { id: 'echo',     name: 'Cathedral Echo',     stat: 'waveEcho', v: v(null, null, null, 1), stack: 'add', capStacks: 3, fmt: 'Vampiric Wave repeats at 50% power' },
  // --- RoR2-inspired procs & conditionals ---
  { id: 'headsman', name: "Headsman's Mark",    stat: 'dmgVsHealthy', v: v(.10, .20, .30, .50), stack: 'add', fmt: '+{p} damage to enemies above 90% HP' },
  { id: 'closeq',   name: 'Close Quarters',     stat: 'dmgClose', v: v(.06, .12, .18, .30), stack: 'add', fmt: '+{p} damage to enemies within 10m' },
  { id: 'sanctified',name: 'Sanctified Rounds', stat: 'dmgBoss',  v: v(.08, .15, .25, .40), stack: 'add', fmt: '+{p} damage to bosses and Wardens' },
  { id: 'rosary',   name: 'Thorned Rosary',     stat: 'bleedChance', v: v(.03, .06, .09, .15), stack: 'add', fmt: '{p} chance to Bleed (240% over 3s)' },
  { id: 'spark',    name: "Heretic's Spark",    stat: 'chainChance', v: v(.06, .12, .18, .30), stack: 'add', fmt: '{p} chance to chain lightning to 3 enemies' },
  { id: 'lantern',  name: 'Pyre Lantern',       stat: 'killBlast', v: v(1.0, 1.5, 2.0, 3.0), stack: 'add', fmt: 'Kills explode for {p} damage' },
  { id: 'charm',    name: 'Grave Charm',        stat: 'bombChance', v: v(.05, .10, .15, .25), stack: 'add', fmt: '{p} chance to attach a bomb (180%)' },
  { id: 'spear',    name: 'Spectral Spear',     stat: 'spearChance', v: v(null, null, .05, .10), stack: 'add', fmt: '{p} chance to launch a homing spear (300%)' },
  { id: 'boneward', name: 'Bone Ward',          stat: 'barrierOnKill', v: v(5, 10, 15, 25), stack: 'add', fmt: 'Kills grant {n} barrier' },
  { id: 'saintward',name: "Saint's Ward",       stat: 'block',    v: v(.02, .04, .06, .10), stack: 'hyper', fmt: 'Chance to block damage (hyperbolic)' },
  { id: 'moss',     name: 'Grave Moss',         stat: 'stillHeal', v: v(.02, .04, .06, .10), stack: 'add', fmt: 'Stand still: heal {p} max HP/s' },
  { id: 'whip',     name: "Hunter's Haste",     stat: 'oocMove',  v: v(.10, .20, .30, .50), stack: 'add', fmt: '+{p} move speed out of combat' },
  // Blade style (slot II as a main weapon): offered more often the more of your damage comes from blades
  { id: 'dancer',   name: 'Bladedancer',        stat: 'meleeMove',  style: 'melee', v: v(.12, .22, .32, .5),  stack: 'add', cap: 1, fmt: '+{p} move speed while wielding a blade' },
  { id: 'bloodedge',name: 'Blooded Edge',       stat: 'meleeLeech', style: 'melee', v: v(.02, .035, .05, .1), stack: 'add', fmt: 'Blade hits heal {p} of damage dealt (max 5% HP per swing)' },
  { id: 'riposte',  name: 'Riposte',            stat: 'meleeDashCdr', style: 'melee', v: v(.3, .5, .8, 1.5), stack: 'add', fmt: 'Blade kills cut {n} s off your dash cooldown' },
  { id: 'cleave',   name: 'Wide Cleave',        stat: 'meleeReach', style: 'melee', v: v(.12, .2, .3, .5),  stack: 'add', cap: 1, fmt: '+{p} blade range and arc' },
  { id: 'rite',     name: "Executioner's Rite", stat: 'finisherDmg', style: 'melee', v: v(.4, .8, 1.2, 2.5), stack: 'add', fmt: 'Third-strike finisher deals +{p} damage' },
  { id: 'guard',    name: 'Iron Stance',        stat: 'meleeGuard', style: 'melee', v: v(.08, .14, .2, .32), stack: 'add', cap: .5, fmt: 'Take {p} less damage for 0.6 s after each swing' },
  { id: 'razor',    name: 'Razor Wake',         stat: 'dashBlade', v: v(1.5, 3, 5, 10),     stack: 'add', fmt: 'Dashing through enemies cuts them for {p} damage' },
  { id: 'skyfall',  name: 'Skyfall Hammer',     stat: 'slam',      v: v(3, 6, 10, 20),       stack: 'add', fmt: 'Landing from a height slams the ground for {p} damage' },
  { id: 'momentum', name: 'Wraith Momentum',    stat: 'dashDmg',   v: v(.2, .35, .5, 1),     stack: 'add', fmt: '+{p} damage for 2 s after dashing' },
  { id: 'feather',  name: 'Raven Feather',      stat: 'extraJumps', v: v(null, null, 1, null), stack: 'add', capStacks: 3, fmt: '+1 mid-air jump' },
  { id: 'chalice',  name: 'Blood Chalice',      stat: 'killMaxHp', v: v(null, 50, 100, 250), stack: 'add', fmt: 'Kills permanently add +1 max HP (up to {n})' },
  { id: 'writ',     name: "Executioner's Writ", stat: 'execute',  v: v(null, null, .13, .25), stack: 'hyper', fmt: 'Execute elites below {p} HP' },
  { id: 'aegis',    name: "Saint's Aegis",      stat: 'overheal', v: v(null, null, .5, 1.0), stack: 'add', fmt: 'Overhealing becomes barrier ({p})' },
  // --- v0.8: horde & relic cards ---
  { id: 'mantle',   name: "Berserker's Mantle", stat: 'mantle',   v: v(2, 3, 4, 6),         stack: 'add', fmt: 'Kill 4 within 1 s: +30% fire rate & move speed for {n}s' },
  { id: 'scythe',   name: "Harvester's Scythe", stat: 'critHeal', v: v(2, 4, 6, 10),        stack: 'add', fmt: 'Crits heal {n} HP' },
  { id: 'predator', name: 'Predatory Instinct', stat: 'predator', v: v(null, 2, 3, 5),       stack: 'add', fmt: 'Crits stack +8% fire rate (max {n} stacks, 3 s)' },
  { id: 'pyre',     name: 'Pyre Oil',           stat: 'killPool', v: v(.04, .08, .12, .2),  stack: 'add', fmt: '{p} chance: kills leave burning oil (3 s, 300%/s)' },
  { id: 'bands',    name: 'Twin Bands',         stat: 'bands',    v: v(null, null, 1, 2),   stack: 'add', fmt: 'Hits over 400%: fire & frost burst, 300% × {n} (10 s cooldown)' },
  { id: 'fuel',     name: 'Fuel Cell',          stat: 'relicCdr', v: v(.08, .12, .15, .25), stack: 'add', cap: 0.7, fmt: '-{p} relic cooldown' },
  { id: 'catalyst', name: 'Soul Catalyst',      stat: 'killCdr',  v: v(.15, .3, .45, .8),   stack: 'add', fmt: 'Kills take {n}s off the relic cooldown' },
  // --- gold-only legendaries ---
  { id: 'burstheart',name: 'Burst Heart',       stat: 'burstHeart', v: v(null, null, null, 1), stack: 'add', fmt: 'Crits Bleed. Bleeding enemies explode on death' },
  { id: 'daggers',  name: 'Funeral Daggers',    stat: 'daggers',  v: v(null, null, null, 3), stack: 'add', fmt: 'Kills launch {n} homing daggers (150%)' },
  { id: 'cannon',   name: 'Cathedral Cannon',   stat: 'hitBlast', v: v(null, null, null, .6), stack: 'add', fmt: 'All hits explode for {p} damage (4m)' },
  { id: 'mask',     name: 'Wailing Mask',       stat: 'ghostChance', v: v(null, null, null, .07), stack: 'add', fmt: '{p} chance on kill to raise a blood-eye that hunts for you' },
  { id: 'catseye',  name: "Black Cat's Eye",    stat: 'luck',     v: v(null, null, null, 1), stack: 'add', capStacks: 2, fmt: 'Luck +1: rarity and chest rolls roll twice, keep best' },
  { id: 'unholy',   name: 'Unholy Frenzy',      stat: 'eliteNoCd', v: v(null, null, null, 8), stack: 'add', fmt: 'Elite kills reset all cooldowns (once per {n}s, faster with stacks)' },
  { id: 'holywater',name: 'Holy Water',         stat: 'healMul',  v: v(null, null, null, 1.0), stack: 'add', fmt: '+{p} all healing' },
];

// Cursed (RoR2 Lunar analog): strong upside, real downside. Offered rarely, always optional.
export const CURSED = [
  { id: 'halo',    name: 'Shattered Halo',   fmt: 'x2 damage. x0.5 max HP.' },
  { id: 'shroud',  name: "Penitent's Shroud",fmt: 'All HP becomes a fast-regenerating shield. +50% max HP. No healing.' },
  { id: 'rot',     name: 'Rotting Chalice',  fmt: 'Healing x2, but applied over time (max 10% HP/s).' },
  { id: 'heresy',  name: "Heretic's Pact",   fmt: 'Cooldowns -50%. Skills auto-cast the moment they are ready.' },
  { id: 'gesture', name: 'Gesture of the Drowned', fmt: 'Relic cooldown -40%. Your relic fires itself the moment it is ready.' },
  { id: 'eclipse', name: 'Eclipse Eye',      fmt: 'The Bell comes 45% sooner (stacks). Bosses +40% HP per Eye.' },
];
