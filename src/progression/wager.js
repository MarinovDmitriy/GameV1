// The Grinning Mask: a sudden challenge. It presses a random gun into your hands, the horde goes mad, and the gun is yours if you
// lived and paid enough bodies for it. Pure logic; run.wager is plain data (saved with the run). In co-op the host decides when it
// comes, and each player then has a gun, a count and an outcome of their own.
import { WEAPONS } from '../data/weapons.js';
import { spinTable } from './reliquary.js';
import { CARDS } from '../data/cards.js';

export const WAGER = { first: 170, every: 45, chance: 0.22, rest: 260, t: 75, read: 3, need: 50, perStage: 5, max: 120, coop: 0.65, elites: 0.3, eliteHp: 0.6, hpMul: 0.8, dmgMul: 1.25, silence: 5, wave: [4, 7], beat: 0.45, fresh: 0.75 };
const owned = (run, id) => run.loadout[WEAPONS[id].slot] === id || (run.owned[WEAPONS[id].slot] ?? []).includes(id);

/** Any firearm of the tiers this stage may hold; three times in four one you do not own yet. */
export function wagerGun(run, rng) {
  const tiers = spinTable(run.stage, false), all = Object.keys(WEAPONS).filter((id) => { const w = WEAPONS[id]; return w.kind !== 'melee' && w.slot !== 2 && w.tier > 0 && tiers[w.tier] > 0; });
  const fresh = all.filter((id) => !owned(run, id));
  return rng.pick(fresh.length && rng.next() < WAGER.fresh ? fresh : all);
}
export const wagerNeed = (run) => Math.round(Math.min(WAGER.max, WAGER.need + WAGER.perStage * run.stage) * (run.coop ? WAGER.coop : 1));
export function startWager(run, rng, id = wagerGun(run, rng)) {
  const slot = WEAPONS[id].slot, off = silence(run, rng), W = run.wager = { id, slot, prev: run.loadout[slot] ?? null, from: run.slot, fresh: !owned(run, id), t: WAGER.t, n: 0, need: wagerNeed(run), beat: WAGER.read, off };
  holdWager(run); return W;
}
// Five of your cards fall silent while it lasts (all copies of each). What a stat gains meanwhile is kept when they wake.
const cap = (c, v) => (c.cap != null ? Math.min(c.cap, v) : v);
function silence(run, rng) {
  const pool = CARDS.filter((c) => run.stacks[c.id] > 0 && typeof run.stats[c.stat] === 'number' && run.stats[c.stat] > 0 && c.id !== 'secondtoll' && c.id !== 'chalice'), off = [];
  while (pool.length && off.length < WAGER.silence) {
    const c = pool.splice(rng.int(0, pool.length - 1), 1)[0], had = run.stats[c.stat]; let mine = 0, keep = 1;
    for (const r in run.cardRar[c.id] ?? {}) { const n = run.cardRar[c.id][r], v = c.v[r] ?? 0; mine += n * v; keep *= (1 - v) ** n; }
    const left = c.stack === 'mul' ? Math.max(0, 1 - (1 - had) / keep) : Math.max(0, had - mine);
    off.push({ id: c.id, had, left }); run.stats[c.stat] = left;
  }
  return off;
}
function unsilence(run, off) {
  for (const o of [...(off ?? [])].reverse()) { const c = CARDS.find((k) => k.id === o.id); if (!c) continue; const now = run.stats[c.stat] ?? 0; run.stats[c.stat] = c.stack === 'mul' ? 1 - (1 - o.had) * (1 - now) / (1 - o.left) : cap(c, o.had + now - o.left); }
}
/** The Mask does not let go: whatever tried to change hands meanwhile waits until it is over. */
export function holdWager(run) {
  const W = run.wager; if (!W) return;
  if (run.loadout[W.slot] !== W.id) { W.prev = run.loadout[W.slot]; run.loadout[W.slot] = W.id; }
  run.slot = W.slot;
}
export function wagerKill(run) { const W = run.wager; if (W && W.n < W.need) W.n++; }
/** Is it over? true: won, false: lost, null: still on. */
export function tickWager(run, dt) { const W = run.wager; if (!W) return null; holdWager(run); W.t -= dt; return W.n >= W.need ? true : W.t <= 0 ? false : null; }
/** Settle it. A new gun won stays in the hand and in the inventory; otherwise your own comes back. Returns { kept }. */
export function endWager(run, won) {
  const W = run.wager; unsilence(run, W.off); run.wager = null; run.wagerIn = WAGER.rest;
  if (won && W.fresh) { (run.owned[W.slot] ??= []).push(W.id); return { W, kept: true }; }
  run.loadout[W.slot] = W.prev; run.slot = run.loadout[W.from] ? W.from : 1; return { W, kept: false };
}
/** Time and luck: true when it should come now. ok: nothing else is going on. */
export function wagerDue(run, dt, rng, ok) {
  if (run.wager || (run.wagerIn -= dt) > 0) return false;
  if (!ok) { run.wagerIn = 6; return false; }
  run.wagerIn = WAGER.every; return rng.next() < WAGER.chance;
}
