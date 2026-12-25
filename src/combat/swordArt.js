// The Procession: the art of The Unburied. It takes Sandevistan's place while the sword is one of the two weapons carried.
// The blade cuts one arc over the hunter's head; along that arc its copies step out one by one, and each goes by itself for the nearest enemy.
// Pure logic + ctx.show (combat/melee/swarm.js draws it); the partner's machine runs the same steps without the damage.
import { WEAPONS } from '../data/weapons.js';
import { hitDamage, targetMul } from '../progression/run.js';
import { feudMul, feudOf, oathOf } from './feud.js';
import { rayBlocked, groundAt } from '../world/collision.js';

export const ARTS = {
  procession: { name: 'The Procession', icon: '<svg viewBox="0 0 100 100"><g fill="url(#hgBone)"><path id="ps" d="M50 60l-5-10V18l5-10 5 10v32z"/><path d="M39 50h22v-5H39zM48 62h4v-3h-4z"/></g><g fill="url(#hgBone)" opacity=".62"><g transform="rotate(-42 50 84)"><path d="M50 58l-4-8V22l4-9 4 9v28z"/><path d="M41 50h18v-4H41z"/></g><g transform="rotate(42 50 84)"><path d="M50 58l-4-8V22l4-9 4 9v28z"/><path d="M41 50h18v-4H41z"/></g></g><g fill="url(#hgBone)" opacity=".34"><g transform="rotate(-78 50 84)"><path d="M50 58l-4-8V24l4-8 4 8v26z"/></g><g transform="rotate(78 50 84)"><path d="M50 58l-4-8V24l4-8 4 8v26z"/></g></g><path d="M12 84a38 38 0 0 1 76 0" fill="none" stroke="#c8142a" stroke-width="3" stroke-linecap="round"/></svg>',
    brief: 'One arc, nine swords, and each finds its own', cd: 20, n: [9, 13, 17], at: [0, 35, 70], mul: 1.2, splash: 1.9, range: 28, last: 5 },
};
/** The art of the weapons at hand: { ...ARTS[id], id, w, slot } or null. */
export function weaponArt(run) { for (const s in run.loadout) { const w = WEAPONS[run.loadout[s]]; if (w?.art) return { ...ARTS[w.art], id: w.art, w, slot: +s }; } return null; }
export const artStage = (run, A) => { const F = Math.max(feudOf(run), oathOf(run)); return F >= A.at[2] ? 2 : F >= A.at[1] ? 1 : 0; };
/** How many step out: the feud brings more, and every second a card would add to Sandevistan brings two. */
export const artCount = (run, A) => A.n[artStage(run, A)] + 2 * Math.round(run.stats.sandeTime ?? 0);

export const CROWN = { sweep: 0.6, from: 0.12, loose: 0.86, step: 0.075 };   // s: the blade's way over the head, the first copy, the first departure, and from one to the next
export const flightTime = (d) => 0.42 + Math.min(d, 30) * 0.013;

/** The steps both machines run. o = { n, last, later(t, fn), show, pick(i) → mob | null, ahead(i) → {x,y,z}, hit(mob, i, p), tough() → mob | null, final(mob, p), eye() → {x,y,z} } */
export function processionSteps(o) {
  const crown = o.show?.crown(o.n), mid = (m) => ({ x: m.x, y: m.y + (m.height ?? 2) * 0.55, z: m.z });
  for (let i = 0; i < o.n; i++) o.later(CROWN.loose + CROWN.step * i, () => {
    const m = o.pick(i), p = m ? mid(m) : o.ahead(i), e = o.eye(), T = flightTime(Math.hypot(p.x - e.x, p.z - e.z)); o.show?.loose(crown, i, p, T, m);
    o.later(T, () => { const q = m && m.active ? mid(m) : p; o.show?.land(crown, i, q, !!m); if (m) o.hit?.(m, i, q); });
  });
  if (o.last) o.later(CROWN.loose + CROWN.step * o.n + 0.12, () => { const m = o.tough(); if (!m) return; const p = { x: m.x, y: m.y, z: m.z }; o.show?.fall(p, 0.42); o.later(0.42, () => { o.show?.crash(p); o.final?.(m, p); }); });
}

const alive = (m) => m.active && m.state !== 'dead' && m.state !== 'spawn' && !m.hidden;
/** Picks the nearest one in sight, but does not send them all at the same throat while there are others. */
export function hunterOf({ mobs, world, eye, range }) {
  const sent = new Map();
  const seen = (m, e) => { if (!world) return true; const dx = m.x - e.x, dy = m.y + (m.height ?? 2) * 0.6 - e.y, dz = m.z - e.z, L = Math.hypot(dx, dy, dz) || 1; return rayBlocked(world, e.x, e.y, e.z, dx / L, dy / L, dz / L, L) >= L - 0.6; };
  return {
    pick() {
      const e = eye(), L = []; for (const m of mobs.near(e.x, e.z, range)) { if (!alive(m)) continue; const d = Math.hypot(m.x - e.x, m.z - e.z); if (d <= range) L.push([d + (sent.get(m) ?? 0) * (m.boss ? 2.5 : 6), m]); }
      L.sort((a, b) => a[0] - b[0]); for (const [, m] of L.slice(0, 12)) if (seen(m, e)) { sent.set(m, (sent.get(m) ?? 0) + 1); return m; } return null;
    },
    tough() { const e = eye(); let b = null; for (const m of mobs.near(e.x, e.z, range)) if (alive(m) && Math.hypot(m.x - e.x, m.z - e.z) <= range && (!b || m.hp > b.hp) && seen(m, e)) b = m; return b; },
  };
}

// ctx: { run, rng, player, eye, yaw(), mobs, world, damageMob(m, dmg, opts), later(t, fn), show }
export function callProcession(ctx) {
  const { run, player: P } = ctx, A = weaponArt(run); if (!A) return false; const w = A.w, n = artCount(run, A), last = artStage(run, A) === 2, H = hunterOf({ mobs: ctx.mobs, world: ctx.world, eye: () => ctx.eye, range: A.range });
  const strike = (p, r, mul, first) => { for (const m of [...ctx.mobs.near(p.x, p.z, r + 2)]) {
    if (!alive(m) || (m !== first && (Math.hypot(m.x - p.x, m.z - p.z) > r + m.radius || Math.abs(m.y - p.y) > 4))) continue;
    const { dmg, crit } = hitDamage(run, w, ctx.rng); ctx.damageMob(m, dmg * mul * (m === first ? 1 : 0.5) * targetMul(run, m, Math.hypot(m.x - P.x, m.z - P.z)) * feudMul(run, w, m.boss || !!m.linkTo), { crit, proc: 0.4, weapon: w, x: m.x, y: m.y + m.height * 0.6, z: m.z });
  } };
  processionSteps({ n, last, later: ctx.later, show: ctx.show, pick: H.pick, tough: H.tough, eye: () => ctx.eye, ahead: (i) => aheadOf(ctx.world, P, ctx.yaw(), i, n), hit: (m, i, p) => strike(p, A.splash, A.mul, m), final: (m, p) => strike(p, 4.5, A.last, m) });
  return true;
}
/** Nobody there: they go into the floor in a line before the hunter. */
export function aheadOf(world, P, yaw, i, n) {
  const a = yaw + (i / Math.max(1, n - 1) - 0.5) * 0.9, dx = -Math.sin(a), dz = -Math.cos(a), want = 7 + (i % 3) * 2.2, d = world ? Math.min(want, Math.max(1.5, rayBlocked(world, P.x, P.y + 1.2, P.z, dx, 0, dz, want) - 0.5)) : want, x = P.x + dx * d, z = P.z + dz * d;
  return { x, y: world ? groundAt(world, x, z, 0.4, P.y + 0.6) : P.y, z };
}
