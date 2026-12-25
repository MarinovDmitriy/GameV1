// Unions: two cards carried far enough grow into one another (Vampire Survivors' evolutions, paid in ordinary stats).
// Needs `at` copies of BOTH; granted once, kept for the run (run.unions). Shown in the inventory and on the cards that lead to them.
export const UNION_AT = 3;
export const UNIONS = {
  communion: { name: 'Red Communion',     cards: ['pact', 'hymn'],          color: '#e0283c', text: 'Vampiric Wave repeats twice more, +40% radius', give: { waveEcho: 2, waveRadius: 0.4 } },
  saints:    { name: 'Pyre of Saints',    cards: ['lantern', 'cinderbrand'], color: '#ff7a2a', text: 'Kills explode for +250%, +25% chance to ignite', give: { killBlast: 2.5, burnChance: 0.25 } },
  storm:     { name: 'Storm Choir',       cards: ['spark', 'litany'],       color: '#8fd8ff', text: '+20% chance to chain lightning, every 9th hit strikes for +600%', give: { chainChance: 0.2, ninth: 6 } },
  butcher:   { name: "Butcher's Hour",    cards: ['eye', 'guillotine'],     color: '#ffd77a', text: '+80% crit damage, elites are executed below 13% more health', give: { critDmg: 0.8, execute: 0.13 } },
  argus:     { name: 'Argus',             cards: ['mask', 'cruelgaze'],     color: '#ff5a8a', text: '+1 blood-eye, bolts burst 1.5 m wide, struck foes take 10% more from you', give: { minionMax: 1, minionBlast: 1.5, minionMark: 0.1 } },
  maiden:    { name: 'Iron Maiden',       cards: ['boneplate', 'boneward'], color: '#e8dcc0', text: '+40 armor, kills grant 20 more barrier', give: { armor: 40, barrierOnKill: 20 } },
  skinned:   { name: 'Skinned Alive',     cards: ['coffinnail', 'firstcut'], color: '#c8663a', text: 'The first cut flays 20% more, every hit tears 2 more armor off', give: { flay: 0.2, tear: 2 } },
  whirling:  { name: 'The Whirling Dead', cards: ['cleave', 'bloodedge'],   color: '#c9d4e0', text: '+50% blade range and arc, blades heal 3.5% of their damage', give: { meleeReach: 0.5, meleeLeech: 0.035 } },
  gravewind: { name: 'Grave Wind',        cards: ['wraith', 'momentum'],    color: '#a878ff', text: '+1 Dash charge, +80% damage for 2 s after a dash', give: { dashCharges: 1, dashDmg: 0.8 } },
};
export const unionsOf = (cardId) => Object.keys(UNIONS).filter((k) => UNIONS[k].cards.includes(cardId));
/** After a pick: forge every union whose two halves are ready. Returns the new ids. */
export function updateUnions(run) {
  const out = []; run.unions ??= [];
  for (const id in UNIONS) {
    if (run.unions.includes(id) || !UNIONS[id].cards.every((c) => (run.stacks[c] ?? 0) >= UNION_AT)) continue;
    run.unions.push(id); out.push(id);
    for (const k in UNIONS[id].give) run.stats[k] = (run.stats[k] ?? 0) + UNIONS[id].give[k];
  }
  return out;
}
/** What the pair looks like from one of its cards: { id, mine, other, n } for the nearest union, or null. */
export function unionHint(stacks, cardId, done = []) {
  const id = unionsOf(cardId).find((k) => !done.includes(k)); if (!id) return null;
  const other = UNIONS[id].cards.find((c) => c !== cardId); return (stacks[other] ?? 0) > 0 ? { id, other, mine: (stacks[cardId] ?? 0), n: stacks[other] } : null;
}
