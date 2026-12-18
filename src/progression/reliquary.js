import { CHEST, SPIN_TABLES } from '../data/balance.js';
import { TIER_POOL, WEAPONS } from '../data/weapons.js';
export const chestChance = (mobCost, C, luck = 0) => {
  const p = mobCost / (CHEST.X * (1 + CHEST.cPer * C));
  return 1 - (1 - p) ** (1 + luck);
};
export function spinTable(stage, boss) {
  const t = { ...(boss ? SPIN_TABLES.boss : SPIN_TABLES.random) };
  if (stage < SPIN_TABLES.unlockT3Stage) t[3] = 0;
  if (stage < SPIN_TABLES.unlockT4Stage) t[4] = 0;
  return t;
}
// Returns { tier, weapon, equip:boolean } — equip false => consolation card of tier rarity
export function spin(rng, stage, boss, loadout) {
  const tier = Number(rng.weighted(spinTable(stage, boss)));
  let weapon = rng.pick(TIER_POOL[tier]);
  if (weapon === 'waveblade' && loadout[2] === 'waveblade') weapon = 'rifle';
  const w = WEAPONS[weapon], cur = loadout[w.slot];
  const equip = cur !== weapon && (!cur || WEAPONS[cur].tier < w.tier);
  return { tier, weapon, equip, consolation: ['white', 'white', 'blue', 'purple', 'gold'][tier] };
}
