// Relics: one active item (RoR2 "Equipment"), fired with L2 / G, its own cooldown. Found at Relic Shrines and in some reliquaries.
// Pure logic + fx calls; damage goes through ctx.damageMob so on-hit cards and co-op routing work.
import { playerDmgMul } from './xp.js';
import { omenK } from './omens.js';
import { rayBlocked } from '../world/collision.js';

export const RELICS = {
  judgement: { name: 'Bell of Judgement', icon: '⚜', cd: 45, desc: 'A hammer-blow of sound: 2500% damage to everything within 12 m.' },
  chalice:   { name: 'Sanguine Grail',     icon: '⚱', cd: 40, desc: 'Drink deep: heal 60% max HP over 3 s.' },
  censer:    { name: 'Crimson Censer',    icon: '♨', cd: 50, desc: 'Every hit is a critical hit for 8 s.' },
  tincture:  { name: 'Hellfire Tincture', icon: '⚗', cd: 35, desc: 'Hurl five flasks ahead: pools of hellfire burn for 5 s.' },
  missiles:  { name: 'Choir of Spears',   icon: '⇶', cd: 40, desc: 'Sixteen homing spears, 400% damage each.' },
  singular:  { name: 'Hollow Star',       icon: '✺', cd: 45, desc: 'A collapsing star drags the horde together for 4 s, then implodes for 1000%.' },
  opus:      { name: 'Wraith Lantern',    icon: '♆', cd: 60, desc: 'For 8 s: +40% damage, +30% fire rate.' },
  blink:     { name: 'Recall Sigil',      icon: '⟿', cd: 18, desc: 'Step 18 m through the dark, untouchable; land with a 600% shockwave.' },
};
export const RELIC_IDS = Object.keys(RELICS);

export const relicCooldown = (run, id) => RELICS[id].cd * Math.max(0.3, 1 - (run.stats.relicCdr ?? 0)) * (run.stats.cursed_gesture ? 0.6 : 1);

/** Kills take seconds off the relic, but never more than leaves 30% of its base cooldown to sit out. */
export function shaveRelic(run, sec) { if (run.huntCd > 0) run.huntCd = Math.max(0, run.huntCd - sec * 0.5);   // the sword's own skill is short: half of it
  const k = Math.min(sec, run.relicCd, run.relicShave ?? 1e9); if (k <= 0) return; run.relicCd -= k; if (run.relicShave !== undefined) run.relicShave -= k; }

export function makeRelicState() { return { zones: [], stars: [], chaliceT: 0 }; }

const baseDmg = (run) => 30 * playerDmgMul(run.level) * (1 + (run.stats.dmgPct ?? 0)) * (run.stats.cursed_halo ? 2 ** run.stats.cursed_halo : 1);
const alive = (m) => m.active && m.state !== 'dead' && m.state !== 'spawn' && !m.hidden;

// ctx: { run, rng, player, eye, yaw, mobs, world, damageMob(m, dmg, opts), fx, later(t, fn), seeker(from, dmg, color), iframes(s) }
export function useRelic(st, ctx) {
  const { run, player: P, fx } = ctx, id = run.relic;
  if (!id || run.relicCd > 0) return false;
  run.relicCd = relicCooldown(run, id); run.relicShave = Math.max(0, run.relicCd - RELICS[id].cd * 0.3);
  const B = baseDmg(run), fx0 = -Math.sin(ctx.yaw), fz0 = -Math.cos(ctx.yaw);
  switch (id) {
    case 'judgement':
      for (const m of ctx.mobs.near(P.x, P.z, 13)) if (alive(m) && Math.hypot(m.x - P.x, m.z - P.z) < 12 + m.radius) ctx.damageMob(m, B * 25, { proc: 1, x: m.x, y: m.y + 1, z: m.z });
      fx?.ring(P.x, P.y + 0.2, P.z, 1, 0xffd77a, 0.7, 11); fx?.blast(P.x, P.y + 1, P.z, 5, 0xfff0b0); break;
    case 'chalice': st.chaliceT = 3; fx?.ring(P.x, P.y + 0.1, P.z, 0.6, 0xff2a48, 0.6, 3); break;
    case 'censer': run.buff.censer = 8; fx?.ring(P.x, P.y + 0.1, P.z, 0.6, 0xff5a3a, 0.5, 4); break;
    case 'opus': run.buff.opus = 8; fx?.ring(P.x, P.y + 0.1, P.z, 0.6, 0x9fe8ff, 0.5, 4); break;
    case 'tincture':
      for (let i = 0; i < 5; i++) {
        const a = (i - 2) * 0.32, d = 8 + (i % 2) * 4, dx = fx0 * Math.cos(a) - fz0 * Math.sin(a), dz = fz0 * Math.cos(a) + fx0 * Math.sin(a);
        const x = P.x + dx * d, z = P.z + dz * d;
        ctx.later(0.08 * i, () => { st.zones.push({ x, y: P.y, z, r: 3.5, t: 5, dps: B * 4, tick: 0 }); fx?.blast(x, P.y + 0.3, z, 3, 0xff6a20); });
      }
      break;
    case 'missiles':
      for (let i = 0; i < 16; i++) ctx.later(0.07 * i, () => ctx.seeker({ x: P.x, y: P.y + 1.6, z: P.z, height: 1 }, B * 4, 0xffe9a0));
      break;
    case 'singular': {
      let d = 14; d = Math.min(d, rayBlocked(ctx.world, P.x, P.y + 1, P.z, fx0, 0, fz0, d) - 1);
      st.stars.push({ x: P.x + fx0 * d, y: P.y + 1.5, z: P.z + fz0 * d, t: 4, dmg: B * 10 }); break;
    }
    case 'blink': {
      const d = Math.max(0, rayBlocked(ctx.world, P.x, P.y + 1, P.z, fx0, 0, fz0, 18) - 1);
      fx?.puff(P.x, P.y, P.z, 1.8, 0x5a2a8a);
      P.x += fx0 * d; P.z += fz0 * d; ctx.iframes(0.6);
      for (const m of ctx.mobs.near(P.x, P.z, 7)) if (alive(m) && Math.hypot(m.x - P.x, m.z - P.z) < 6 + m.radius) ctx.damageMob(m, B * 6, { proc: 0.5, x: m.x, y: m.y + 1, z: m.z });
      fx?.ring(P.x, P.y + 0.2, P.z, 1, 0xb07aff, 0.45, 5); break;
    }
  }
  return true;
}

export function tickRelics(st, dt, ctx) {
  const { run, fx } = ctx;
  run.relicCd = Math.max(0, run.relicCd - dt * omenK(run, 'cd'));
  if (run.stats.cursed_gesture && run.relic && run.relicCd <= 0 && !ctx.asleep) useRelic(st, ctx);   // Gesture of the Drowned
  if (st.chaliceT > 0) { st.chaliceT -= dt; ctx.heal(ctx.maxHp() * 0.2 * dt); }
  for (let i = st.zones.length - 1; i >= 0; i--) {
    const z = st.zones[i]; z.t -= dt; z.tick -= dt;
    if (Math.random() < dt * 14) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * z.r; fx?.emit(z.x + Math.cos(a) * r, z.y + 0.1, z.z + Math.sin(a) * r, 0, 2.2, 0, 0.35, Math.random() < 0.4 ? 0xffc040 : 0xff4a10, 0.6, { grow: 2, a: 0.8 }); }
    if (z.tick <= 0) { z.tick = 0.33; for (const m of ctx.mobs.near(z.x, z.z, z.r + 1)) if (alive(m) && Math.hypot(m.x - z.x, m.z - z.z) < z.r + m.radius) ctx.damageMob(m, z.dps * 0.33, { dot: true, proc: 0 }); }
    if (z.t <= 0) st.zones.splice(i, 1);
  }
  for (let i = st.stars.length - 1; i >= 0; i--) {
    const s = st.stars[i]; s.t -= dt;
    fx?.emit(s.x, s.y, s.z, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, 0.5, 0x9a5aff, 0.4, { a: 0.9 });
    for (const m of ctx.mobs.near(s.x, s.z, 17)) {
      if (!alive(m) || m.custom) continue;
      const dx = s.x - m.x, dz = s.z - m.z, d = Math.hypot(dx, dz); if (d < 0.8 || d > 16) continue;
      const k = Math.min(d - 0.6, 11 * dt); m.x += dx / d * k; m.z += dz / d * k;
    }
    if (s.t <= 0) {
      for (const m of ctx.mobs.near(s.x, s.z, 8)) if (alive(m) && Math.hypot(m.x - s.x, m.z - s.z) < 7 + m.radius) ctx.damageMob(m, s.dmg, { proc: 1, x: m.x, y: m.y + 1, z: m.z });
      fx?.blast(s.x, s.y, s.z, 7, 0xb07aff); fx?.ring(s.x, s.y - 1.2, s.z, 1, 0x9a5aff, 0.6, 7);
      st.stars.splice(i, 1);
    }
  }
}
