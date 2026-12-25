import { CHEST, SPIN_TABLES } from '../data/balance.js';
import { TIER_POOL, WEAPONS } from '../data/weapons.js';
import { bondFamily } from './bonds.js';
import { covCount } from './covenants.js';
// The reliquary listens to your build: a weapon of a family you hold cards of is likelier (×2.8 at three cards, ×4 at five)
export const affinity = (id, stacks) => 1 + 0.6 * Math.min(5, stacks && bondFamily(id) ? covCount(stacks, bondFamily(id)) : 0);
export const chestChance = (mobCost, C, luck = 0) => {
  const p = mobCost / (CHEST.X * (1 + CHEST.cPer * C));
  return 1 - (1 - p) ** (1 + luck);
};
export function spinTable(stage, boss) {
  const t = { ...(boss ? SPIN_TABLES.boss : SPIN_TABLES.random) };
  if (stage < SPIN_TABLES.unlockT3Stage) t[3] = 0;
  if (stage < SPIN_TABLES.unlockT4Stage) t[4] = 0;
  if (stage < SPIN_TABLES.unlockT5Stage) t[5] = 0;
  return t;
}
// Returns { tier, weapon, equip, consolation }. v0.11: weapons first, never a duplicate.
// Candidates = weapons of unlocked tiers you don't own yet. Upgrades (a higher tier than the one in your hand)
// are preferred; the tier roll is re-weighted over tiers that still hold an upgrade. Only when nothing new
// is left does the reel pay out a consolation card (and a lower-tier newcomer goes to the inventory).
export function spin(rng, stage, boss, loadout, owned = null, stacks = null) {
  const table = spinTable(stage, boss);
  const have = new Set(Object.values(loadout).filter(Boolean));
  if (owned) for (const k in owned) for (const id of owned[k]) have.add(id);
  const isUp = (id) => { const w = WEAPONS[id], cur = loadout[w.slot]; return !cur || w.tier > WEAPONS[cur].tier; };
  const fresh = (t) => (TIER_POOL[t] ?? []).filter((id) => !have.has(id));
  const pickFrom = (filter) => {
    const w = {}; for (const t in table) if (table[t] > 0 && fresh(t).some(filter)) w[t] = table[t];
    if (!Object.keys(w).length) return null;
    const tier = Number(rng.weighted(w)); return { tier, weapon: rng.weighted(Object.fromEntries(fresh(tier).filter(filter).map((id) => [id, affinity(id, stacks)]))) };
  };
  const cons = (t) => TIER_CARD[t];
  let r = pickFrom(isUp);
  if (r) return { ...r, equip: true, consolation: cons(r.tier) };
  r = pickFrom(() => true);
  if (r) return { ...r, equip: false, consolation: cons(r.tier) };
  // everything owned: re-roll an owned weapon purely for the consolation rarity
  const tier = Number(rng.weighted(table));
  return { tier, weapon: rng.pick(TIER_POOL[tier]), equip: false, consolation: cons(tier) };
}

/** What a 777 holds: 'relic' (chests only), 'gun' (on loan until the vigil ends) or 'card' (its rarity is the tier of the reels). */
export const REEL = { relic: 0.14, gun: 0.3, bossGun: 0.35 };
export function reel(rng, boss) { const x = rng.next(), r = boss ? 0 : REEL.relic; return x < r ? 'relic' : x < r + (boss ? REEL.bossGun : REEL.gun) ? 'gun' : 'card'; }
export const TIER_CARD = ['white', 'white', 'blue', 'purple', 'gold', 'gold'];
