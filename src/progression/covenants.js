// Covenants: every card belongs to one family. Holding 3 / 5 DIFFERENT cards of a family swears you to it and grants a one-time stat bonus.
// Bonuses are ordinary stats, so every system that reads run.stats (HUD, co-op, relics) picks them up for free.
export const COV_AT = [3, 5];
export const COVENANTS = {
  blood:  { name: 'Covenant of Blood',  color: '#e0283c', icon: '♆', cards: ['pact', 'harvest', 'tide', 'hymn', 'scythe', 'chalice', 'holywater', 'tithe', 'echo', 'bloodedge'],
    tiers: [{ give: { leech: .014, healMul: .25 }, text: '+1.4% lifesteal, +25% healing' }, { give: { waveEcho: 1, waveRadius: .3 }, text: 'Vampiric Wave repeats once more, +30% radius' }] },
  ash:    { name: 'Covenant of Ash',    color: '#ff7a2a', icon: '✹', cards: ['lantern', 'pyre', 'cinderbrand', 'charm', 'cannon', 'burstheart', 'bands'],
    tiers: [{ give: { burnChance: .10 }, text: '+10% chance to ignite' }, { give: { wildfire: 1, killBlast: 1 }, text: 'Wildfire: fire jumps to 8 bodies, 60% further. Kills explode for +100%' }] },
  storm:  { name: 'Covenant of Storm',  color: '#8fd8ff', icon: 'ϟ', cards: ['spark', 'ninth', 'predator', 'litany', 'mantle', 'spear'],
    tiers: [{ give: { chainChance: .10 }, text: '+10% chance to chain lightning' }, { give: { fireRate: .15, ninth: 2.5 }, text: '+15% fire rate, +250% Ninth Bell bolt' }] },
  steel:  { name: 'Covenant of Steel',  color: '#c9d4e0', icon: '⚔', cards: ['dancer', 'riposte', 'cleave', 'rite', 'guard', 'razor', 'guardchange', 'momentum', 'skyfall'],
    tiers: [{ give: { swapDmg: .20, dashDmg: .20 }, text: '+20% damage for 3 s after a weapon swap and 2 s after a dash' }, { give: { dashBlade: 5, dashCharges: 1 }, text: '+1 Dash charge; dashes cut for +500%' }] },
  bone:   { name: 'Covenant of Bone',   color: '#e8dcc0', icon: '⛨', cards: ['boneplate', 'boneward', 'saintward', 'vitality', 'ironvigil', 'aegis', 'secondtoll', 'shackle'],
    tiers: [{ give: { armor: 20 }, text: '+20 armor' }, { give: { hpPct: .25, barrierOnKill: 15 }, text: '+25% max HP, kills grant 15 barrier' }] },
  shadow: { name: 'Covenant of Shadow', color: '#a878ff', icon: '⧗', cards: ['phantom', 'wraith', 'feather', 'hourglass', 'frozen', 'fuel', 'catalyst', 'gravepull', 'unholy'],
    tiers: [{ give: { movePct: .10, cdr: .08 }, text: '+10% move speed, −8% skill cooldowns' }, { give: { sandeTime: 2, extraJumps: 1 }, text: '+2 s Sandevistan, +1 mid-air jump' }] },
  eye:    { name: 'Covenant of the Eye', color: '#ffd77a', icon: '◎', cards: ['eye', 'guillotine', 'headsman', 'writ', 'sanctified', 'closeq', 'catseye', 'sin', 'rites', 'rosary', 'daggers'],
    tiers: [{ give: { critChance: .08 }, text: '+8% crit chance' }, { give: { critDmg: .5, dmgBoss: .25 }, text: '+50% crit damage, +25% damage to bosses' }] },
  rust:   { name: 'Covenant of Rust',   color: '#c8663a', icon: '⟁', cards: ['coffinnail', 'firstcut', 'judas', 'leper', 'bonesaw', 'dirge', 'carcass'],
    tiers: [{ give: { tear: 1 }, text: 'every hit tears 1 more armor off' }, { give: { pen: .15, bareDmg: .20 }, text: 'ignore 15% of armor, +20% damage to foes with none left' }] },
  powder: { name: 'Covenant of Powder', color: '#c9a44a', icon: '⦿', cards: ['chamber', 'quickhands', 'thirdhand', 'lastwords', 'pockets', 'runpowder', 'miser', 'wrath', 'steady'],
    tiers: [{ give: { reloadSpeed: .20, magPct: .15 }, text: '+20% reload speed, +15% magazine size' }, { give: { freeRound: .12, lastRounds: .35 }, text: '12% of your shots cost no round, the last quarter of the magazine hits 35% harder' }] },
  brood:  { name: 'Covenant of the Brood', color: '#ff5a8a', icon: '◉', cards: ['mask', 'brood', 'cruelgaze', 'unblinking', 'longwatch', 'weeping', 'lastlook'],
    tiers: [{ give: { minionMark: .1 }, text: 'foes struck by blood-eyes take 10% more damage from you' }, { give: { minionDmg: .4, minionBlast: 1.5 }, text: '+40% blood-eye damage, bolts burst 1.5 m wider' }] },
};
export const familyOf = Object.fromEntries(Object.entries(COVENANTS).flatMap(([id, c]) => c.cards.map((k) => [k, id])));
export const covCount = (stacks, id) => COVENANTS[id].cards.reduce((n, k) => n + (stacks[k] > 0 ? 1 : 0), 0);

/** After a card pick: grant every newly reached tier. Returns [{id, tier}] for the banner. */
export function updateCovenants(run) {
  const out = []; run.cov ??= {};
  for (const id in COVENANTS) {
    const n = covCount(run.stacks, id);
    while ((run.cov[id] ?? 0) < COV_AT.length && n >= COV_AT[run.cov[id] ?? 0]) {
      const tier = run.cov[id] ?? 0, give = COVENANTS[id].tiers[tier].give;
      for (const k in give) run.stats[k] = k === 'cdr' ? 1 - (1 - (run.stats.cdr ?? 0)) * (1 - give[k]) : (run.stats[k] ?? 0) + give[k];
      run.cov[id] = tier + 1; out.push({ id, tier });
    }
  }
  return out;
}
