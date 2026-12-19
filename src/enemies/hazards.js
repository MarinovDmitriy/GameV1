// Enemy attack primitives used by bosses (pure logic, no Three.js). Everything is telegraphed first:
//   ring   — ground circle fills up, then detonates (leave it or jump if `jumpable`)
//   line   — beam lane flickers, locks, then fires (side-step)
//   shock  — expanding ground ring travelling outward (jump over it)
//   sweep  — rotating beam around a pivot at chest height (jump or hide behind cover)
//   proj   — projectile (optional homing / gravity arc / shootable by the player); `kind` picks the model
//   pool   — lingering ground area: damage over time (+ optional slow)
import { rayBlocked } from '../world/collision.js';

export const HAZARD_KINDS = ['rings', 'lines', 'shocks', 'sweeps', 'projs', 'pools'];
export function makeHazards() { return { rings: [], lines: [], shocks: [], sweeps: [], projs: [], pools: [], nextId: 0, onAdd: null, onShot: null }; }
export function resetHazards(h) { for (const k of HAZARD_KINDS) h[k].length = 0; }
// Every hazard gets an id; co-op hosts mirror new hazards to the client through h.onAdd(kind, obj).
function put(h, kind, o) { o.id = ++h.nextId; h[kind].push(o); h.onAdd?.(kind, o); return o; }
// Client side of co-op: recreate a hazard sent by the host (functions such as onBoom / getOrigin are not sent).
export function mirrorHazard(h, kind, o, originOf) {
  if (!HAZARD_KINDS.includes(kind)) return;
  if (kind === 'sweeps' && o.org && originOf) o.getOrigin = () => originOf(o.org);
  if (o.home && originOf) o.getHome = () => originOf(o.home);
  h[kind].push(o);
}

export const addRing = (h, x, y, z, r, delay, dmg, o = {}) => put(h, 'rings', { x, y, z, r, t: delay, max: delay, dmg, jumpable: !!o.jumpable, cover: !!o.cover, color: o.color, onBoom: o.onBoom });
export const addLine = (h, ax, ay, az, bx, by, bz, width, delay, dmg, o = {}) => put(h, 'lines', { ax, ay, az, bx, by, bz, width, t: delay, max: delay, dmg, color: o.color ?? 0xffe9a0 });
export const addShock = (h, x, y, z, maxR, speed, dmg, o = {}) => put(h, 'shocks', { x, y, z, r: 0.5, maxR, speed, dmg, hit: false, color: o.color ?? 0xff7a30 });
export const addSweep = (h, s) => put(h, 'sweeps', { t: 0, hitCd: 0, warn: 0.9, ...s });   // {x,y,z, yaw0, yaw1, len, dur, dmg, color, getOrigin?}
export const addProj = (h, p) => put(h, 'projs', { life: 6, r: 0.6, homing: 0, gravity: 0, hp: 0, spin: 0, age: 0, ...p });
export const addPool = (h, x, y, z, r, life, dps, o = {}) => put(h, 'pools', { x, y, z, r, t: life, max: life, dps, slow: o.slow ?? 0, tick: 0, color: o.color ?? 0x7dff4a });

function segDist(px, py, pz, ax, ay, az, bx, by, bz) {
  const abx = bx - ax, aby = by - ay, abz = bz - az, L2 = abx * abx + aby * aby + abz * abz || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby + (pz - az) * abz) / L2));
  return Math.hypot(px - ax - abx * t, py - ay - aby * t, pz - az - abz * t);
}

// ctx: { player, world, hurt(dmg, kind), fx, slow(seconds) }
// cover-respecting splash (plague flasks): a wall between the burst point and the player's chest stops it
function ringCovered(world, r, px, py, pz) {
  if (!world) return false;
  const ox = r.x, oy = r.y + 0.6, oz = r.z, dx = px - ox, dy = py + 1 - oy, dz = pz - oz, d = Math.hypot(dx, dy, dz);
  return d > 0.3 && rayBlocked(world, ox, oy, oz, dx / d, dy / d, dz / d, d) < d - 0.05;
}
export function tickHazards(h, dt, ctx) {
  const { player: P, fx } = ctx, px = P.x, py = P.y, pz = P.z, onGround = P.onGround !== false && py < 0.05 + (P.groundY ?? 0) + 0.35;
  // rings
  for (let i = h.rings.length - 1; i >= 0; i--) {
    const r = h.rings[i]; r.t -= dt;
    fx?.telegraph(r.x, r.y, r.z, r.r, 1 - Math.max(0, r.t) / r.max);
    if (r.t > 0) continue;
    h.rings.splice(i, 1); fx?.blast(r.x, r.y, r.z, r.r, r.color ?? 0xff6a30); r.onBoom?.();
    if (r.dmg > 0 && Math.hypot(px - r.x, pz - r.z) < r.r && (!r.jumpable || py - r.y < 0.9) && py - r.y < 4 && !(r.cover && ringCovered(ctx.world, r, px, py, pz))) ctx.hurt(r.dmg, 'ring');
  }
  // beam lanes
  for (let i = h.lines.length - 1; i >= 0; i--) {
    const l = h.lines[i]; l.t -= dt;
    if (l.t > 0) { fx?.aimLine(l.ax, l.ay, l.az, l.bx, l.by, l.bz, 1 - l.t / l.max); continue; }
    h.lines.splice(i, 1);
    // cover stops beam lanes: cut the lane at the first wall / pillar
    const lx = l.bx - l.ax, ly = l.by - l.ay, lz = l.bz - l.az, LL = Math.hypot(lx, ly, lz) || 1;
    const cut = ctx.world ? rayBlocked(ctx.world, l.ax, l.ay, l.az, lx / LL, ly / LL, lz / LL, LL) / LL : 1;
    const ex = l.ax + lx * cut, ey = l.ay + ly * cut, ez = l.az + lz * cut;
    fx?.line(l.ax, l.ay, l.az, ex, ey, ez, l.color, 0.3); fx?.line(l.ax, l.ay + 0.15, l.az, ex, ey + 0.15, ez, l.color, 0.3);
    if (segDist(px, py + 1, pz, l.ax, l.ay, l.az, ex, ey, ez) < l.width && ((px - l.ax) * lx + (py + 1 - l.ay) * ly + (pz - l.az) * lz) / LL < cut * LL - 0.3) ctx.hurt(l.dmg, 'beam');
  }
  // shockwaves
  for (let i = h.shocks.length - 1; i >= 0; i--) {
    const s = h.shocks[i], prev = s.r; s.r += s.speed * dt;
    fx?.telegraph(s.x, s.y, s.z, s.r, 1);
    if (Math.random() < dt * 30) { const a = Math.random() * 6.283; fx?.emit(s.x + Math.cos(a) * s.r, s.y + 0.2, s.z + Math.sin(a) * s.r, 0, 2, 0, 0.4, s.color, 0.3, { a: 0.8 }); }
    const d = Math.hypot(px - s.x, pz - s.z);
    if (!s.hit && d >= prev - 0.6 && d <= s.r + 0.6 && py - s.y < 0.7) { s.hit = true; ctx.hurt(s.dmg, 'shock'); }
    if (s.r >= s.maxR) h.shocks.splice(i, 1);
  }
  // sweeping beams
  for (let i = h.sweeps.length - 1; i >= 0; i--) {
    const s = h.sweeps[i]; s.t += dt; s.hitCd -= dt;
    const o = s.getOrigin ? s.getOrigin() : s, warn = s.t < s.warn;
    const k = warn ? 0 : Math.min(1, (s.t - s.warn) / s.dur), yaw = s.yaw0 + (s.yaw1 - s.yaw0) * k;
    const ex = o.x + Math.sin(yaw) * s.len, ez = o.z + Math.cos(yaw) * s.len, ey = s.beamY ?? 1.0;
    const len = rayBlocked(ctx.world, o.x, ey, o.z, Math.sin(yaw), 0, Math.cos(yaw), s.len);
    const bx = o.x + Math.sin(yaw) * len, bz = o.z + Math.cos(yaw) * len;
    if (warn) fx?.aimLine(o.x, o.y, o.z, ex, ey, ez, s.t / s.warn);
    else {
      fx?.line(o.x, o.y, o.z, bx, ey, bz, s.color ?? 0xff3030, 0.05);
      if (s.hitCd <= 0 && segDist(px, py + 0.6, pz, o.x, ey, o.z, bx, ey, bz) < 0.7 && py < ey) { s.hitCd = 0.5; ctx.hurt(s.dmg, 'laser'); }
    }
    if (s.t >= s.warn + s.dur) h.sweeps.splice(i, 1);
  }
  // projectiles
  for (let i = h.projs.length - 1; i >= 0; i--) {
    const p = h.projs[i]; p.age += dt; p.life -= dt;
    if (p.boom) {   // boomerang: out to (tx,tz) in 1.1 s, then back to its thrower (getHome) — data only, so co-op can mirror it
      const B = p.boom, T = 1.1, t = p.age, H = p.getHome?.() ?? { x: B.ox, z: B.oz };
      if (t < T) { const k = Math.sin((t / T) * Math.PI / 2); p.x = B.ox + (B.tx - B.ox) * k; p.z = B.oz + (B.tz - B.oz) * k; }
      else { const k = Math.min(1, (t - T) / T), e = 1 - Math.cos(k * Math.PI / 2); p.x = B.tx + (H.x - B.tx) * e; p.z = B.tz + (H.z - B.tz) * e; if (k >= 1) { h.projs.splice(i, 1); continue; } }
      p.y = 1.3;
    } else if (p.path) {   // scripted path: p.path(p, dt) moves it, returns true when finished
      if (p.path(p, dt)) { h.projs.splice(i, 1); continue; }
    } else {
      if (p.homing) {
        let T = P; if (ctx.targets) { let bd = 1e18; for (const o of ctx.targets) { const d = (o.x - p.x) ** 2 + (o.z - p.z) ** 2; if (d < bd) { bd = d; T = o; } } }
        const tx = T.x - p.x, ty = T.y + 1.1 - p.y, tz = T.z - p.z, L = Math.hypot(tx, ty, tz) || 1, sp = Math.hypot(p.vx, p.vy, p.vz);
        const k = Math.min(1, p.homing * dt);
        p.vx += (tx / L * sp - p.vx) * k; p.vy += (ty / L * sp - p.vy) * k; p.vz += (tz / L * sp - p.vz) * k;
      }
      const ox = p.x, oy = p.y, oz = p.z;
      p.vy -= p.gravity * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      // projectiles break on walls and pillars (cover works)
      const mx = p.x - ox, my = p.y - oy, mz = p.z - oz, md = Math.hypot(mx, my, mz);
      if (ctx.world && md > 1e-4 && rayBlocked(ctx.world, ox, oy, oz, mx / md, my / md, mz / md, md + p.r * 0.5) < md + p.r * 0.5) {
        h.projs.splice(i, 1); p.onImpact?.(p); fx?.sparks(p.x, p.y, p.z, p.color ?? 0xffffff, 8, 4); continue;
      }
    }
    const hitP = Math.hypot(px - p.x, py + 1 - p.y, pz - p.z) < p.r + 0.5;
    const ground = p.gravity && p.y <= (p.groundY ?? 0) + 0.1;
    if (hitP || ground || p.life <= 0) {
      if (hitP && !p.pierce) ctx.hurt(p.dmg, p.kind);
      else if (hitP && p.pierce && !(p.hitT > p.age - 0.5)) { p.hitT = p.age; ctx.hurt(p.dmg, p.kind); }
      if (!p.pierce || ground || p.life <= 0) { h.projs.splice(i, 1); p.onImpact?.(p); fx?.sparks(p.x, p.y, p.z, p.color ?? 0xffffff, 6, 4); }
    }
  }
  // pools
  for (let i = h.pools.length - 1; i >= 0; i--) {
    const o = h.pools[i]; o.t -= dt; o.tick -= dt;
    if (Math.random() < dt * o.r * 3) { const a = Math.random() * 6.283, rr = Math.sqrt(Math.random()) * o.r; fx?.emit(o.x + Math.cos(a) * rr, o.y + 0.1, o.z + Math.sin(a) * rr, 0, 0.8, 0, 0.45, o.color, 0.7, { grow: 1, a: 0.6 }); }
    if (o.tick <= 0 && Math.hypot(px - o.x, pz - o.z) < o.r && py - o.y < 0.8) { o.tick = 0.5; ctx.hurt(o.dps * 0.5, 'pool'); if (o.slow) ctx.slow?.(o.slow); }
    if (o.t <= 0) h.pools.splice(i, 1);
  }
}

// Player hitscan vs shootable projectiles (moths, flasks). Returns distance of the hit or -1. Destroys on 0 hp.
export function shootHazards(h, ox, oy, oz, dx, dy, dz, maxD, dmg, fx) {
  let best = -1, bi = -1;
  for (let i = 0; i < h.projs.length; i++) {
    const p = h.projs[i]; if (!p.hp) continue;
    const lx = p.x - ox, ly = p.y - oy, lz = p.z - oz, t = lx * dx + ly * dy + lz * dz;
    if (t < 0 || t > maxD) continue;
    const d2 = lx * lx + ly * ly + lz * lz - t * t, rr = (p.r + 0.35) ** 2;
    if (d2 < rr && (best < 0 || t < best)) { best = t; bi = i; }
  }
  if (bi >= 0) { const p = h.projs[bi]; p.hp -= dmg; if (p.hp <= 0) { h.projs.splice(bi, 1); h.onShot?.(p); fx?.puff(p.x, p.y - 0.3, p.z, 0.6, p.color ?? 0xc9a0ff); } }
  return best;
}
