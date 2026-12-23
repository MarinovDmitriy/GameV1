// Card offering & stacking. Pure logic, no rendering.
import { CARDS, CURSED } from '../data/cards.js';
import { RARITY, PLAYER } from '../data/balance.js';

export function rollRarity(rng, { boss = false, luck = 0 } = {}) {
  const w = boss ? RARITY.bossWeights : RARITY.weights;
  let best = rng.weighted(w);
  for (let i = 0; i < luck; i++) {
    const r = rng.weighted(w);
    if (RARITY.order.indexOf(r) > RARITY.order.indexOf(best)) best = r;
  }
  return best;
}
// capStacks = max number of picks; cap = max total value
const capped = (c, stats, stacks) =>
  (c.capStacks != null && (stacks[c.id] ?? 0) >= c.capStacks) || (c.cap != null && (stats[c.stat] ?? 0) >= c.cap - 1e-6);
export function rollCard(rng, rarity, stats, stacks, exclude = new Set(), allowed = null, bias = null) {
  const open = (r, dupes = false) => CARDS.filter((c) => c.v[r] != null && (dupes || !exclude.has(c.id)) && !capped(c, stats, stacks) && (!allowed || allowed.has(c.id)));
  // a capped card never comes back: when a rarity has nothing left, the nearest lower one is dealt instead
  let pool = open(rarity); const at = RARITY.order.indexOf(rarity);
  for (let i = at - 1; !pool.length && i >= 0; i--) if ((pool = open(RARITY.order[i])).length) rarity = RARITY.order[i];
  if (!pool.length) pool = open(rarity, true);
  if (!pool.length) { rarity = 'white'; pool = CARDS.filter((c) => c.id === 'vitality'); }
  // play-style bias: a blade main sees blade cards far more often (weight 1 + bias[style])
  const card = bias ? pool[+rng.weighted(Object.fromEntries(pool.map((c, i) => [i, 1 + (c.style ? bias[c.style] ?? 0 : 0)])))] : rng.pick(pool);
  return { id: card.id, name: card.name, rarity, value: card.v[rarity], card };
}
export function makeOffer(rng, stats, stacks, { boss = false, luck = 0, count = 3, allowed = null, cursed = true, bias = null } = {}) {
  const offer = [], used = new Set();
  for (let i = 0; i < count; i++) {
    const c = rollCard(rng, rollRarity(rng, { boss, luck }), stats, stacks, used, allowed, bias);
    used.add(c.id); offer.push(c);
  }
  if (cursed && !boss && rng.next() < RARITY.cursedChance) {
    const pool = allowed ? CURSED.filter((k) => allowed.has(k.id)) : CURSED;
    const c = pool.length ? pool[+rng.weighted(Object.fromEntries(pool.map((k, j) => [j, 1 + (k.style ? bias?.[k.style] ?? 0 : 0)])))] : null; if (c) offer[rng.int(0, count - 1)] = { id: c.id, name: c.name, rarity: 'cursed', value: 1, card: c };
  }
  return offer;
}
export function applyCard(stats, stacks, pick) {
  const c = pick.card; stacks[pick.id] = (stacks[pick.id] ?? 0) + 1;
  if (pick.rarity === 'cursed') { stats['cursed_' + pick.id] = (stats['cursed_' + pick.id] ?? 0) + 1; return; }
  const k = c.stat, cur = stats[k] ?? 0;
  if (c.stack === 'mul') stats[k] = 1 - (1 - cur) * (1 - pick.value);           // stats.cdr = total reduction
  else stats[k] = c.cap != null ? Math.min(c.cap, cur + pick.value) : cur + pick.value;
}
export const hyperbolic = (sum) => 1 - 1 / (1 + sum);
// Effective cooldown with floor (30% of base)
export const cooldown = (base, stats) => base * Math.max(PLAYER.cdFloor, (1 - (stats.cdr ?? 0)) * (stats.cursed_heresy ? 0.5 ** stats.cursed_heresy : 1));
