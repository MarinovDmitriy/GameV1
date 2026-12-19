// RoR2-style combat director: earns credits, picks the next spawn card first, waits until affordable.
// Spawns outside a minimum radius and outside the player's frontal view cone, never inside geometry.
import { DIRECTOR, ELITES } from '../data/balance.js';
import { MOBS } from '../data/enemies.js';
import { groundAt, pushOut } from '../world/collision.js';

export const MAX_ALIVE = 260;

export function makeDirector() {
  return { credits: 0, next: null, spawned: 0, wait: 0 };
}

export function creditRate(C) { return DIRECTOR.creditK * (1 + DIRECTOR.creditPerC * C); }

export function pickCard(rng, stage) {
  const w = {}; for (const [k, d] of Object.entries(MOBS)) if (stage >= d.fromStage) w[k] = d.weight;
  return rng.weighted(w);
}

export function findSpawnPoint(rng, world, player, yaw, half) {
  const cone = (DIRECTOR.frontConeDeg * Math.PI) / 180;
  for (let tries = 0; tries < 24; tries++) {
    const a = rng.range(0, Math.PI * 2), r = rng.range(DIRECTOR.minSpawnRadius, DIRECTOR.maxSpawnRadius);
    const x = player.x + Math.sin(a) * r, z = player.z + Math.cos(a) * r;
    if (Math.abs(x) > half - 3 || Math.abs(z) > half - 3) continue;
    // angle between camera forward (-sin yaw, -cos yaw) and direction to point
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), dx = (x - player.x) / r, dz = (z - player.z) / r;
    if (Math.acos(Math.max(-1, Math.min(1, fx * dx + fz * dz))) < cone && tries < 20) continue;
    let blocked = false;
    for (const c of world.near(x, z, 2)) if (c.top > 0.6 && pushOut(c, x, z, 1.4)) { blocked = true; break; }
    if (blocked) continue;
    return { x, z, y: groundAt(world, x, z, 1, 0.5) };
  }
  return null;
}

// Advance the director; calls spawn(type, x, z, opts) for each spawn. Returns number spawned this tick.
export function tickDirector(dir, dt, run, rng, ctx) {
  dir.credits += creditRate(run.C) * dt * (ctx.creditMul?.() ?? 1);
  // RoR2-style waves every 3-5 s: same total credits, but they pool, so elites (x6 cost) become affordable as C grows.
  if ((dir.wait -= dt) > 0) return 0;
  dir.wait = rng.range(3, 5);
  let n = 0;
  while (n < 30) {
    if (!dir.next) dir.next = pickCard(rng, run.stage);
    const base = MOBS[dir.next].cost;
    if (dir.credits < base) break;
    if (ctx.alive() >= MAX_ALIVE) { dir.credits = Math.min(dir.credits, base * 40); break; }   // bank, but cap the bank
    let opts = {};
    if (ctx.elitesEnabled) {
      if (run.stage >= ELITES.t2.fromStage && dir.credits >= base * ELITES.t2.cost && rng.next() < ELITES.t2.chance) opts = { elite: 2, hpMul: ELITES.t2.hp, dmgMul: ELITES.t2.dmg, costMul: ELITES.t2.cost };
      else if (dir.credits >= base * ELITES.t1.cost && rng.next() < ELITES.t1.chance) opts = { elite: 1, hpMul: ELITES.t1.hp, dmgMul: ELITES.t1.dmg, costMul: ELITES.t1.cost };
    }
    const p = findSpawnPoint(rng, ctx.world, ctx.player, ctx.yaw, ctx.half);
    if (!p) break;
    dir.credits -= base * (opts.costMul ?? 1);
    ctx.spawn(dir.next, p.x, p.z, opts); dir.next = null; dir.spawned++; n++;
  }
  return n;
}
