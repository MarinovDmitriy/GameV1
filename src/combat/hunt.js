// The flying sword sees. Who the hunter means (the one nearest to the sight, not the one nearest to him), who comes after that one,
// and The Serpent: the skill of The Unburied in the place of the relic, one long way through everybody and home.
import { WEAPONS } from '../data/weapons.js';
import { hitDamage, targetMul } from '../progression/run.js';
import { feudMul, feudOf, oathOf } from './feud.js';
import { rayBlocked } from '../world/collision.js';

/** cut: how wide a stroke bites round the one it was sent at (side: what the others get of it); through: the same for a flight through somebody; next: the second, third… on its way. */
export const FLY = { cone: 0.95, cut: 2.4, through: 1.2, side: 0.6, next: 0.75, hop: 9, lone: 2, many: 4 };
export const HUNTS = {
  serpent: { name: 'The Serpent', icon: '<svg viewBox="0 0 100 100"><path d="M22 84c30 4 46-10 30-24S26 38 44 24c10-8 22-8 32-4" fill="none" stroke="#c8142a" stroke-width="5" stroke-linecap="round" opacity=".85"/><path d="M90 12L70 14l-7 7 15 15 7-7z" fill="url(#hgBone)"/><path d="M58 20l21 21-4 4-21-21z" fill="url(#hgBone)"/><path d="M60 34l5 5-10 10-5-5z" fill="url(#hgBone)"/></svg>',
    brief: 'It goes through them one after another, and comes home', cd: 9, n: [5, 7, 9], at: [0, 35, 70], mul: 1.2, again: 0.5, range: 24, styles: ['serpent', 'bolt', 'rings'] },
};
export function weaponHunt(run) { for (const s in run.loadout) { const w = WEAPONS[run.loadout[s]]; if (w?.hunt) return { ...HUNTS[w.hunt], id: w.hunt, w, slot: +s }; } return null; }
export const huntCooldown = (run, H = weaponHunt(run)) => (H?.cd ?? 9) * Math.max(0.3, 1 - (run.stats.relicCdr ?? 0)) * (run.stats.cursed_gesture ? 0.6 : 1);
export const huntCount = (run, H) => { const F = Math.max(feudOf(run), oathOf(run)); return H.n[F >= H.at[2] ? 2 : F >= H.at[1] ? 1 : 0]; };

const alive = (m) => m.active !== false && m.state !== 'dead' && m.state !== 'spawn' && !m.hidden, mid = (m) => m.y + (m.height ?? 2) * 0.55;
const seen = (world, e, m) => { if (!world) return true; const dx = m.x - e.x, dy = mid(m) - e.y, dz = m.z - e.z, L = Math.hypot(dx, dy, dz) || 1; return rayBlocked(world, e.x, e.y, e.z, dx / L, dy / L, dz / L, L) >= L - 0.6 - (m.radius ?? 0); };
/** The one under the sight, or the nearest to it. c = { mobs, world, eye, yaw, pitch } */
export function aimAt({ mobs, world, eye, yaw, pitch }, reach) {
  const cp = Math.cos(pitch), vx = -Math.sin(yaw) * cp, vy = Math.sin(pitch), vz = -Math.cos(yaw) * cp, L = [];
  for (const m of mobs.near(eye.x, eye.z, reach + 3)) {
    if (!alive(m)) continue; const dx = m.x - eye.x, dz = m.z - eye.z, flat = Math.hypot(dx, dz); if (flat > reach + m.radius) continue;
    const low = m.y + 0.2, top = m.y + (m.height ?? 2), at = eye.y + vy / Math.max(0.2, cp) * flat, dy = Math.max(low, Math.min(top, at)) - eye.y, d = Math.hypot(dx, dy, dz) || 1;   // aimed at the feet or at the head it is the same one
    const a = Math.max(0, Math.acos(Math.max(-1, Math.min(1, (dx * vx + dy * vy + dz * vz) / d))) - Math.atan2(m.radius, d)); if (a > (flat < 3 ? 1.4 : FLY.cone)) continue; L.push([a * 14 + d * 0.35, m]);
  }
  L.sort((a, b) => a[0] - b[0]); for (const [, m] of L.slice(0, 10)) if (seen(world, eye, m)) return m; return null;
}
/** From one to the next, always the nearest that has not been yet. */
export function chainFrom({ mobs, world, eye }, first, n, reach) {
  const out = [first], pool = [...mobs.near(eye.x, eye.z, reach + 2)].filter((m) => m !== first && alive(m) && Math.hypot(m.x - eye.x, m.z - eye.z) <= reach + m.radius);
  while (out.length < n && pool.length) { const p = out[out.length - 1]; let b = -1, bd = FLY.hop; pool.forEach((m, i) => { const d = Math.hypot(m.x - p.x, m.z - p.z); if (d < bd) { bd = d; b = i; } }); if (b < 0) break; const m = pool.splice(b, 1)[0]; if (seen(world, eye, m)) out.push(m); }
  return out;
}
/** What the viewmodel flies at: a point that keeps up with the body until it falls. */
export const goalOf = (m) => ({ x: m.x, y: mid(m), z: m.z, id: m, live() { return alive(m) ? { x: m.x, y: mid(m), z: m.z } : null; } });

// ctx: { run, rng, player, eye, yaw(), pitch(), mobs, world, damageMob, later, send(goals, style) → [s] | undefined, bite(p, mob) }
export function callHunt(ctx) {
  const { run, player: P } = ctx, H = weaponHunt(run); if (!H) return null; const c = { mobs: ctx.mobs, world: ctx.world, eye: ctx.eye, yaw: ctx.yaw(), pitch: ctx.pitch() };
  const n = huntCount(run, H), first = aimAt(c, H.range); if (!first) return null;
  const L = chainFrom(c, first, n, H.range), k = L.length; while (L.length < n) L.push(L[L.length % k]);   // too few of them: round again
  if (k === 1) L.length = Math.min(L.length, 5);
  const style = H.styles[(run.huntN = (run.huntN ?? -1) + 1) % H.styles.length], times = ctx.send(L.map(goalOf), style) ?? L.map((_, i) => 0.25 + i * 0.16), met = new Set();
  times.forEach((t, i) => { const m = L[i], again = met.has(m); met.add(m); ctx.later(t, () => {
    if (!alive(m)) return; const { dmg, crit } = hitDamage(run, H.w, ctx.rng), p = { x: m.x, y: mid(m), z: m.z };
    ctx.damageMob(m, dmg * H.mul * (again ? H.again : 1) * targetMul(run, m, Math.hypot(m.x - P.x, m.z - P.z)) * feudMul(run, H.w, m.boss || !!m.linkTo), { crit, proc: 0.6, weapon: H.w, ...p }); ctx.bite?.(p, m);
  }); });
  return { style, times, n: k };
}
