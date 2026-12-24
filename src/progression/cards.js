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
export const isFull = (c, stats, stacks) =>
  (c.capStacks != null && (stacks[c.id] ?? 0) >= c.capStacks) || (c.cap != null && (stats[c.stat] ?? 0) >= c.cap - 1e-6);
// Styles that are a side dish: their cards come up more rarely than the rest until you lean into them
export const STYLE_WEIGHT = { summon: 0.4 };
const weigh = (c, bias) => (STYLE_WEIGHT[c.style] ?? 1) + (c.style ? bias?.[c.style] ?? 0 : 0);
export function rollCard(rng, rarity, stats, stacks, exclude = new Set(), allowed = null, bias = null) {
  const open = (r, dupes = false) => CARDS.filter((c) => c.v[r] != null && (dupes || !exclude.has(c.id)) && !isFull(c, stats, stacks) && (!allowed || allowed.has(c.id)));
  // a capped card never comes back: when a rarity has nothing left, the nearest lower one is dealt instead
  let pool = open(rarity); const at = RARITY.order.indexOf(rarity);
  for (let i = at - 1; !pool.length && i >= 0; i--) if ((pool = open(RARITY.order[i])).length) rarity = RARITY.order[i];
  if (!pool.length) pool = open(rarity, true);
  if (!pool.length) { rarity = 'white'; pool = CARDS.filter((c) => c.id === 'vitality'); }
  // play-style bias: a blade main sees blade cards far more often (weight 1 + bias[style])
  const card = bias ? pool[+rng.weighted(Object.fromEntries(pool.map((c, i) => [i, weigh(c, bias)])))] : rng.pick(pool);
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
    const c = pool.length ? pool[+rng.weighted(Object.fromEntries(pool.map((k, j) => [j, weigh(k, bias)])))] : null; if (c) offer[rng.int(0, count - 1)] = { id: c.id, name: c.name, rarity: 'cursed', value: 1, card: c };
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
/** Cards the Press of Flesh may take: plain sums and products that never hit a ceiling (what is past a cap cannot be given back). */
export function sacrificial(run, rarity, except) {
  const out = [];
  for (const id in run.cardRar) { const c = CARDS.find((k) => k.id === id); if (!c || id === except || run.wager?.off?.some((o) => o.id === id) || !(run.cardRar[id][rarity] > 0) || c.v[rarity] == null || !(run.stacks[id] > 0)) continue; if (c.stack === 'flag' || (c.cap != null && (run.stats[c.stat] ?? 0) >= c.cap - 1e-6)) continue; out.push({ id, name: c.name, rarity, value: c.v[rarity], card: c }); }
  return out;
}
export function removeCard(run, pick) {
  const c = pick.card, s = run.stats, k = c.stat; run.stacks[pick.id]--; run.cardRar[pick.id][pick.rarity]--;
  s[k] = c.stack === 'mul' ? 1 - (1 - (s[k] ?? 0)) / (1 - pick.value) : Math.max(0, (s[k] ?? 0) - pick.value);
  const i = run.picks.lastIndexOf(pick.id); if (i >= 0) run.picks.splice(i, 1);
}
export const hyperbolic = (sum) => 1 - 1 / (1 + sum);
// Effective cooldown with floor (30% of base)
export const cooldown = (base, stats) => base * Math.max(PLAYER.cdFloor, (1 - (stats.cdr ?? 0)) * (stats.cursed_heresy ? 0.5 ** stats.cursed_heresy : 1));
