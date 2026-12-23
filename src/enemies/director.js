// RoR2-style combat director: earns credits, picks the next spawn card first, waits until affordable.
// Spawns outside a minimum radius and outside the player's frontal view cone, never inside geometry.
import { DIRECTOR, ELITES } from '../data/balance.js';
import { MOBS } from '../data/enemies.js';
import { groundAt, pushOut } from '../world/collision.js';

export const MAX_ALIVE = 260;
export const ACOLYTE_CAP = 8;   // mages alive at once; extra picks become ghouls
export const FLYER_CAP = 6;     // flying eyes alive at once, both kinds together
const FULL = (id, n) => (id === 'acolyte' ? n(id) >= ACOLYTE_CAP : (id === 'gazer' || id === 'weeper') && n('gazer') + n('weeper') >= FLYER_CAP);
// Horde: every few minutes a ring of weak fodder pours in from all sides at once. Pure spectacle + XP piñata.
export const HORDE = { first: 140, every: [150, 210], base: 22, perC: 3, max: 64, hpMul: 0.6, costMul: 0.6 };

export function makeDirector() {
  return { credits: 0, next: null, spawned: 0, wait: 0 };
}

/** Every new place is a little more crowded than the last. */
export const crowd = (run) => 1 + DIRECTOR.perPlace * (run.locsVisited ?? 0);
export function creditRate(C) { return DIRECTOR.creditK * (1 + DIRECTOR.creditPerC * C); }

export function pickCard(rng, stage) {
  const w = {}; for (const [k, d] of Object.entries(MOBS)) if (stage >= d.fromStage && !d.eliteOnly && d.weight > 0) w[k] = d.weight;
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
    // climb the stepped ground under the point (hill tiers, stairs), then refuse anything taller than a step around it
    let g = 0; for (let k = 0; k < 40; k++) { const n = groundAt(world, x, z, 1, g); if (n <= g) break; g = n; }
    let blocked = false;
    for (const c of world.near(x, z, 2)) if (c.top > g + 0.6 && (c.bottom ?? 0) < g + 2 && pushOut(c, x, z, 1.4)) { blocked = true; break; }
    if (blocked) continue;
    return { x, z, y: g };
  }
  return null;
}

// Advance the director; calls spawn(type, x, z, opts) for each spawn. Returns number spawned this tick.
export function tickDirector(dir, dt, run, rng, ctx) {
  dir.credits += creditRate(run.C) * crowd(run) * dt * (ctx.creditMul?.() ?? 1);
  dir.hordeT = (dir.hordeT ?? HORDE.first) - dt;
  if (dir.hordeT <= 0) {
    if (ctx.hordeOk?.() ?? true) { dir.hordeT = rng.range(HORDE.every[0], HORDE.every[1]); spawnHorde(run, rng, ctx); }
    else dir.hordeT = 10;   // boss up: try again a bit later
  }
  // RoR2-style waves every 3-5 s: same total credits, but they pool, so elites (x6 cost) become affordable as C grows.
  if ((dir.wait -= dt) > 0) return 0;
  dir.wait = rng.range(3, 5);
  let n = 0;
  while (n < 30) {
    if (!dir.next) { dir.next = pickCard(rng, run.stage); if (FULL(dir.next, (t) => ctx.countType?.(t) ?? 0)) dir.next = 'ghoul'; }
    const base = MOBS[dir.next].cost;
    if (dir.credits < base) break;
    if (ctx.alive() >= (ctx.maxAlive ?? MAX_ALIVE)) { dir.credits = Math.min(dir.credits, base * 40); break; }   // bank, but cap the bank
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

export function spawnHorde(run, rng, ctx) {
  const n = Math.min(HORDE.max, Math.round((HORDE.base + HORDE.perC * run.C) * crowd(run)), (ctx.maxAlive ?? MAX_ALIVE) - ctx.alive());
  if (n <= 0) return 0;
  const P = ctx.player, H = ctx.half - 3, a0 = rng.next() * Math.PI * 2;
  let made = 0;
  for (let i = 0; i < n * 2 && made < n; i++) {
    const a = a0 + (i / n) * Math.PI * 2 + rng.range(-0.1, 0.1), r = rng.range(20, 30);
    const x = Math.max(-H, Math.min(H, P.x + Math.sin(a) * r)), z = Math.max(-H, Math.min(H, P.z + Math.cos(a) * r));
    let blocked = false;
    for (const c of ctx.world.near(x, z, 2)) if (c.top > 0.6 && pushOut(c, x, z, 1)) { blocked = true; break; }
    if (blocked) continue;
    const roll = rng.next(), type = run.stage >= 2 && roll < 0.08 ? 'juggernaut' : roll < 0.3 ? 'imp' : roll < 0.36 ? 'bloater' : 'ghoul';
    ctx.spawn(type, x, z, { hpMul: HORDE.hpMul, costMul: HORDE.costMul, horde: true, ...(type === 'imp' ? { packMember: true, packN: 6 } : {}) }); made++;
  }
  ctx.onHorde?.(made);
  return made;
}
