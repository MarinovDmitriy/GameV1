// Enemy attack primitives used by bosses (pure logic, no Three.js). Everything is telegraphed first:
//   ring   — ground circle fills up, then detonates (leave it or jump if `jumpable`)
//   line   — beam lane flickers, locks, then fires (side-step)
//   shock  — expanding ground ring travelling outward (jump over it)
//   sweep  — rotating beam around a pivot at chest height (jump or hide behind cover)
//   proj   — projectile (optional homing / gravity arc / shootable by the player); `kind` picks the model
//   pool   — lingering ground area: damage over time (+ optional slow, or a pull toward its centre)
//   cone   — wide cleave in front of the attacker (get beside or behind it)
//   nova   — the whole field burns except a few sanctuaries (get into the light)
// Everything is drawn from this state by attackRender.js; `h.vis` holds short-lived local visuals (fired beams, spikes, fallen bells).
// Flags: ring.inner (a ring with a safe middle), ring.vis ('bone' | 'lance' | 'bell' | 'meteor'), shock.gaps (a tall wall with doors),
// foe (the attack also takes this share of max HP from the horde).
import { rayBlocked } from '../world/collision.js';

export const HAZARD_KINDS = ['rings', 'lines', 'shocks', 'sweeps', 'projs', 'pools', 'cones', 'novas'];
export function makeHazards() { return { rings: [], lines: [], shocks: [], sweeps: [], projs: [], pools: [], cones: [], novas: [], vis: [], nextId: 0, onAdd: null, onShot: null }; }
export function resetHazards(h) { for (const k of HAZARD_KINDS) h[k].length = 0; h.vis.length = 0; }
// Every hazard gets an id; co-op hosts mirror new hazards to the client through h.onAdd(kind, obj).
function put(h, kind, o) { o.id = ++h.nextId; h[kind].push(o); h.onAdd?.(kind, o); return o; }
/** A hazard as it goes over the wire: no functions, short numbers, lists stay lists. */
export function plainHazard(o) {
  const val = (v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : Array.isArray(v) ? v.map(val) : v && typeof v === 'object' ? { ...v } : v), out = {};
  for (const k in o) if (typeof o[k] !== 'function') out[k] = val(o[k]);
  return out;
}
// Client side of co-op: recreate a hazard sent by the host (functions such as onBoom / getOrigin are not sent).
export function mirrorHazard(h, kind, o, originOf) {
  if (!HAZARD_KINDS.includes(kind)) return;
  if (kind === 'sweeps' && o.org && originOf) o.getOrigin = () => originOf(o.org);
  if (o.home && originOf) o.getHome = () => originOf(o.home);
  h[kind].push(o);
}

export const addRing = (h, x, y, z, r, delay, dmg, o = {}) => put(h, 'rings', { x, y, z, r, t: delay, max: delay, dmg, jumpable: !!o.jumpable, cover: !!o.cover, color: o.color, onBoom: o.onBoom, inner: o.inner ?? 0, vis: o.vis ?? '', foe: o.foe ?? 0, who: o.who });
export const addLine = (h, ax, ay, az, bx, by, bz, width, delay, dmg, o = {}) => put(h, 'lines', { ax, ay, az, bx, by, bz, width, t: delay, max: delay, dmg, color: o.color ?? 0xffe9a0, onBoom: o.onBoom, foe: o.foe ?? 0, who: o.who });
export const addShock = (h, x, y, z, maxR, speed, dmg, o = {}) => put(h, 'shocks', { x, y, z, r: 0.5, maxR, speed, dmg, hit: false, color: o.color ?? 0xff7a30, gaps: o.gaps ?? 0, gapYaw: o.gapYaw ?? 0, gapHalf: o.gapHalf ?? 0.3, foe: o.foe ?? 0, who: o.who });
export const addSweep = (h, s) => put(h, 'sweeps', { t: 0, hitCd: 0, warn: 0.9, ...s });   // {x,y,z, yaw0, yaw1, len, dur, dmg, color, getOrigin?}
export const addProj = (h, p) => put(h, 'projs', { life: 6, r: 0.6, homing: 0, gravity: 0, hp: 0, spin: 0, age: 0, ...p });
export const addPool = (h, x, y, z, r, life, dps, o = {}) => put(h, 'pools', { x, y, z, r, t: life, max: life, dps, slow: o.slow ?? 0, pull: o.pull ?? 0, tick: 0, color: o.color ?? 0x7dff4a, who: o.who });
export const addCone = (h, x, y, z, yaw, half, r, delay, dmg, o = {}) => put(h, 'cones', { x, y, z, yaw, half, r, t: delay, max: delay, dmg, color: o.color ?? 0xff5a30 });
/** safe: [[x, z, r], ...] */
export const addNova = (h, x, y, z, R, safe, delay, dmg, o = {}) => put(h, 'novas', { x, y, z, r: R, safe, t: delay, max: delay, dmg, color: o.color ?? 0xff3040 });
export const angDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const show = (h, o) => { if (h.vis.length < 160) h.vis.push({ ...o, max: o.t }); };

const burstProj = (p, fx, n) => { if (p.kind === 'globe') fx?.globe?.(p.x, p.y, p.z); else fx?.sparks(p.x, p.y, p.z, p.color ?? 0xffffff, n, 4); };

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
/** Doors of a tall wave: `gaps` of them, evenly spread from gapYaw. */
export function inGap(s, a) { for (let i = 0; i < s.gaps; i++) if (angDiff(a, s.gapYaw + (i / s.gaps) * Math.PI * 2) < s.gapHalf) return true; return false; }
export function tickHazards(h, dt, ctx) {
  const { player: P, fx } = ctx, px = P.x, py = P.y, pz = P.z, onGround = P.onGround !== false && py < 0.05 + (P.groundY ?? 0) + 0.35;
  for (let i = h.vis.length - 1; i >= 0; i--) if ((h.vis[i].t -= dt) <= 0) h.vis.splice(i, 1);
  // rings
  for (let i = h.rings.length - 1; i >= 0; i--) {
    const r = h.rings[i]; r.t -= dt;
    if (r.t > 0) continue;
    const c = r.color ?? 0xff6a30;
    h.rings.splice(i, 1); r.onBoom?.();
    if (r.inner) for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283, d = (r.inner + r.r) / 2; fx?.sparks(r.x + Math.sin(a) * d, r.y + 0.3, r.z + Math.cos(a) * d, c, 4, 7); }
    else fx?.blast(r.x, r.y, r.z, r.r, c);
    if (r.vis === 'bone') show(h, { k: 'bone', x: r.x, y: r.y, z: r.z, r: r.r, inner: r.inner, color: c, t: 0.75 });
    else if (r.vis === 'bell') show(h, { k: 'bell', x: r.x, y: r.y, z: r.z, r: r.r, color: c, t: 1.1 });
    else if (r.vis === 'lance') show(h, { k: 'beam', ax: r.x, ay: r.y, az: r.z, bx: r.x, by: r.y + 34, bz: r.z, r: Math.min(2.2, r.r * 0.42), color: c, t: 0.45 });
    else if (r.inner) show(h, { k: 'flash', x: r.x, y: r.y, z: r.z, r: r.r, inner: r.inner, color: c, t: 0.35 });
    if (r.foe) ctx.foes?.((m) => Math.hypot(m.x - r.x, m.z - r.z) < r.r + m.radius, r.foe);
    const pd = Math.hypot(px - r.x, pz - r.z);
    if (r.dmg > 0 && pd < r.r && pd >= r.inner && (!r.jumpable || py - r.y < 0.9) && py - r.y < 4 && !(r.cover && ringCovered(ctx.world, r, px, py, pz))) ctx.hurt(r.dmg, 'ring', r.who);
  }
  // beam lanes
  for (let i = h.lines.length - 1; i >= 0; i--) {
    const l = h.lines[i]; l.t -= dt;
    if (l.t > 0) continue;
    h.lines.splice(i, 1); l.onBoom?.(); if (l.width < 0.1) continue;
    // cover stops beam lanes: cut the lane at the first wall / pillar
    const lx = l.bx - l.ax, ly = l.by - l.ay, lz = l.bz - l.az, LL = Math.hypot(lx, ly, lz) || 1;
    const cut = ctx.world ? rayBlocked(ctx.world, l.ax, l.ay, l.az, lx / LL, ly / LL, lz / LL, LL) / LL : 1;
    const ex = l.ax + lx * cut, ey = l.ay + ly * cut, ez = l.az + lz * cut;
    show(h, { k: 'beam', ax: l.ax, ay: l.ay, az: l.az, bx: ex, by: ey, bz: ez, r: l.width * 0.8, color: l.color, t: 0.42 });
    fx?.sparks(ex, ey, ez, l.color, 10, 7);
    if (l.foe) ctx.foes?.((m) => segDist(m.x, l.ay, m.z, l.ax, l.ay, l.az, ex, l.ay, ez) < l.width + m.radius, l.foe);
    if (segDist(px, py + 1, pz, l.ax, l.ay, l.az, ex, ey, ez) < l.width && ((px - l.ax) * lx + (py + 1 - l.ay) * ly + (pz - l.az) * lz) / LL < cut * LL - 0.3) ctx.hurt(l.dmg, 'beam', l.who);
  }
  // shockwaves
  for (let i = h.shocks.length - 1; i >= 0; i--) {
    const s = h.shocks[i], prev = s.r; s.r += s.speed * dt;
    if (Math.random() < dt * 30) { const a = Math.random() * 6.283; fx?.emit(s.x + Math.cos(a) * s.r, s.y + 0.2, s.z + Math.sin(a) * s.r, 0, 2, 0, 0.4, s.color, 0.3, { a: 0.8 }); }
    const d = Math.hypot(px - s.x, pz - s.z);
    if (!s.hit && d >= prev - 0.6 && d <= s.r + 0.6 && py - s.y < (s.gaps ? 3.4 : 0.7)) {
      if (!s.gaps || !inGap(s, Math.atan2(px - s.x, pz - s.z))) { s.hit = true; ctx.hurt(s.dmg, 'shock', s.who); }
    }
    if (s.foe) ctx.foes?.((m) => { const q = Math.hypot(m.x - s.x, m.z - s.z); return q >= prev && q < s.r; }, s.foe);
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
    s.now = { x: o.x, y: o.y, z: o.z, bx: warn ? ex : bx, by: ey, bz: warn ? ez : bz, warn };   // for the renderer
    if (!warn) {
      if (Math.random() < dt * 30) fx?.sparks(bx, ey, bz, s.color ?? 0xff3030, 3, 5);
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
        h.projs.splice(i, 1); p.onImpact?.(p); burstProj(p, fx, 8); continue;
      }
    }
    const hitP = Math.hypot(px - p.x, py + 1 - p.y, pz - p.z) < p.r + 0.5;
    const ground = p.gravity && p.y <= (p.groundY ?? 0) + 0.1;
    if (hitP || ground || p.life <= 0) {
      if (hitP && !p.pierce) ctx.hurt(p.dmg, p.kind, p.who);
      else if (hitP && p.pierce && !(p.hitT > p.age - 0.5)) { p.hitT = p.age; ctx.hurt(p.dmg, p.kind); }
      if (!p.pierce || ground || p.life <= 0) { h.projs.splice(i, 1); p.onImpact?.(p); burstProj(p, fx, 6); }
    }
  }
  // pools
  for (let i = h.pools.length - 1; i >= 0; i--) {
    const o = h.pools[i]; o.t -= dt; o.tick -= dt;
    if (Math.random() < dt * o.r * 3) { const a = Math.random() * 6.283, rr = Math.sqrt(Math.random()) * o.r; fx?.emit(o.x + Math.cos(a) * rr, o.y + 0.1, o.z + Math.sin(a) * rr, 0, 0.8, 0, 0.45, o.color, 0.7, { grow: 1, a: 0.6 }); }
    if (o.pull) {
      const dx = o.x - px, dz = o.z - pz, d = Math.hypot(dx, dz);
      if (d < o.r && d > 0.6) ctx.pull?.(dx / d * o.pull * dt, dz / d * o.pull * dt);
      if (Math.random() < dt * 40) { const a = Math.random() * 6.283; fx?.emit(o.x + Math.cos(a) * o.r, o.y + 0.4 + Math.random() * 2, o.z + Math.sin(a) * o.r, -Math.cos(a) * o.r * 1.6, 0, -Math.sin(a) * o.r * 1.6, 0.3, o.color, 0.6, { drag: 0.4, a: 0.9 }); }
    }
    if (o.dps && o.tick <= 0 && Math.hypot(px - o.x, pz - o.z) < o.r && py - o.y < 0.8) { o.tick = 0.5; ctx.hurt(o.dps * 0.5, 'pool', o.who); if (o.slow) ctx.slow?.(o.slow); }
    if (o.t <= 0) h.pools.splice(i, 1);
  }
  // cleaves
  for (let i = h.cones.length - 1; i >= 0; i--) {
    const c = h.cones[i]; if ((c.t -= dt) > 0) continue;
    h.cones.splice(i, 1); show(h, { k: 'cone', x: c.x, y: c.y, z: c.z, yaw: c.yaw, half: c.half, r: c.r, color: c.color, t: 0.3 });
    for (let k = 0; k < 26; k++) { const a = c.yaw + (Math.random() * 2 - 1) * c.half, v = c.r * (1.2 + Math.random()); fx?.emit(c.x + Math.sin(a) * 1.5, c.y + 0.4 + Math.random() * 1.2, c.z + Math.cos(a) * 1.5, Math.sin(a) * v, 0.6, Math.cos(a) * v, 0.45, c.color, 0.45, { drag: 1.5, a: 0.9 }); }
    const d = Math.hypot(px - c.x, pz - c.z);
    if (d < c.r && py - c.y < 3 && (d < 1 || angDiff(Math.atan2(px - c.x, pz - c.z), c.yaw) < c.half)) ctx.hurt(c.dmg, 'cone');
  }
  // the whole field
  for (let i = h.novas.length - 1; i >= 0; i--) {
    const n = h.novas[i]; if ((n.t -= dt) > 0) continue;
    h.novas.splice(i, 1);
    const free = (x, z) => n.safe.some(([sx, sz, sr]) => Math.hypot(x - sx, z - sz) < sr);
    for (let k = 0; k < 26; k++) { const a = Math.random() * 6.283, d = 3 + Math.sqrt(Math.random()) * 24, x = px + Math.sin(a) * d, z = pz + Math.cos(a) * d; if (!free(x, z)) show(h, { k: 'beam', ax: x, ay: n.y, az: z, bx: x, by: n.y + 34, bz: z, r: 0.8, color: n.color, t: 0.35 + Math.random() * 0.4 }); }
    show(h, { k: 'flash', x: n.x, y: n.y, z: n.z, r: n.r, inner: 0, color: n.color, t: 0.4 });
    if (Math.hypot(px - n.x, pz - n.z) < n.r && !free(px, pz)) ctx.hurt(n.dmg, 'nova');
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
  if (bi >= 0) { const p = h.projs[bi]; p.hp -= dmg; if (p.hp <= 0) { h.projs.splice(bi, 1); h.onShot?.(p); if (p.kind === 'globe') burstProj(p, fx); else fx?.puff(p.x, p.y - 0.3, p.z, 0.6, p.color ?? 0xc9a0ff); } }
  return best;
}
