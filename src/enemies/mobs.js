// Mob simulation (no Three.js): pooled entities, archetype AI with readable telegraphs, separation, terrain.
// Telegraphs are always dodgeable: ghoul lunge (lean + eye flare), acolyte beam (aim line locks before firing),
// juggernaut/warden slam (ground ring — jump or leave the circle).
import { MOBS } from '../data/enemies.js';
import { mobHpMul, mobDmgMul } from '../progression/difficulty.js';
import { groundAt, resolve, rayBlocked } from '../world/collision.js';

export const MAX_MOBS = 400;
const AI = {
  ghoul:      { reach: 1.7, windup: 0.38, recover: 0.7, hitRange: 2.3, leap: 9 },
  acolyte:    { keepMin: 13, keepMax: 24, windup: 0.95, lock: 0.3, recover: 2.2, beamWidth: 0.85, range: 30 },
  juggernaut: { reach: 3.0, windup: 0.85, recover: 1.2, slamR: 3.6, leap: 7 },
  warden:     { reach: 3.6, windup: 1.0, recover: 1.0, slamR: 5.0, leap: 8 },
};
const HEIGHT = { ghoul: 1.7, acolyte: 2.4, juggernaut: 3.2, warden: 4.6 };

export function makeMobs() {
  const list = Array.from({ length: MAX_MOBS }, (_, i) => ({ i, active: false }));
  const free = list.map((_, i) => MAX_MOBS - 1 - i);
  const grid = new Map(); const CELL = 4;
  const key = (x, z) => ((Math.floor(x / CELL) + 64) << 8) | (Math.floor(z / CELL) + 64);
  const api = {
    list, alive: 0,
    spawn(type, x, z, run, rng, opts = {}) {
      const i = free.pop(); if (i === undefined) return null;
      const d = MOBS[type], m = list[i], lvl = run.mobLevel;
      const scale = opts.scale ?? rng.range(0.88, 1.15);
      Object.assign(m, {
        active: true, type, x, y: 0, z, vx: 0, vy: 0, vz: 0, yaw: rng.range(0, 6.28),
        maxHp: d.hp * mobHpMul(lvl) * (opts.hpMul ?? 1), dmg: d.dmg * mobDmgMul(lvl) * (opts.dmgMul ?? 1),
        cost: d.cost * (opts.costMul ?? 1), speed: d.speed * rng.range(0.92, 1.08), radius: d.radius * scale, height: HEIGHT[type] * scale,
        scale, variant: rng.int(0, 2), accent: rng.int(0, 2), tint: rng.range(0.75, 1.1), elite: opts.elite ?? null, boss: !!opts.boss,
        state: 'spawn', t: 0, cd: rng.range(0.2, 1.2), spawnT: 0.6, hitFlash: 0, dieT: 0, stuck: 0, lastD: 1e9,
        aimX: 0, aimY: 0, aimZ: 0, strafe: rng.next() < 0.5 ? 1 : -1, bleed: 0, bleedDps: 0, bomb: 0,
        custom: false, linkTo: null, hidden: false, invuln: false, part: false, affix: null, shield: 0, shieldMax: 0,
      });
      m.hp = m.maxHp; api.alive++;
      return m;
    },
    // Bosses and boss parts: AI is driven by bossAI.js; `linkTo` parts forward damage to their master.
    spawnCustom(props) {
      const i = free.pop(); if (i === undefined) return null;
      const m = list[i];
      Object.assign(m, { active: true, type: 'boss', x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, scale: 1, variant: 0, accent: 0, tint: 1,
        elite: null, affix: null, state: 'move', t: 0, cd: 0, spawnT: 0, hitFlash: 0, dieT: 0, stuck: 0, bleed: 0, bleedDps: 0, shield: 0, shieldMax: 0,
        warded: 0, linkTo: null, hidden: false, custom: true, cost: 0, dmg: 0 }, props);
      m.hp = props.hp ?? m.maxHp; m.invuln = !!props.invuln; m.boss = !!props.boss; m.part = !!props.part; api.alive++;   // pooled objects keep stale fields
      return m;
    },
    kill(m) { m.state = 'dead'; m.dieT = m.custom ? 1.2 : 0.28; m.hp = 0; },
    release(m) { m.active = false; free.push(m.i); api.alive--; },
    reset() { for (const m of list) m.active = false; free.length = 0; for (let i = MAX_MOBS - 1; i >= 0; i--) free.push(i); api.alive = 0; },
    near(x, z, r, out = []) {
      out.length = 0;
      for (let cx = Math.floor((x - r) / CELL); cx <= Math.floor((x + r) / CELL); cx++)
        for (let cz = Math.floor((z - r) / CELL); cz <= Math.floor((z + r) / CELL); cz++) {
          const b = grid.get(((cx + 64) << 8) | (cz + 64)); if (b) for (const m of b) out.push(m);
        }
      return out;
    },
    // events: { onHitPlayer(m, dmg, kind), telegraphs: array filled each tick for rendering }
    update(dt, ctx) {
      const { player, world, events } = ctx;
      grid.clear();
      for (const m of list) if (m.active && m.state !== 'dead' && !m.hidden) { const k = key(m.x, m.z); (grid.get(k) ?? grid.set(k, []).get(k)).push(m); }
      const tmp = [];
      for (const m of list) {
        if (!m.active) continue;
        m.hitFlash = Math.max(0, m.hitFlash - dt * 6);
        if (m.state === 'dead') { m.dieT -= dt; if (m.dieT <= 0) api.release(m); continue; }
        if (m.bleed > 0) { m.bleed -= dt; ctx.damageMob(m, m.bleedDps * dt, { dot: true }); if (m.state === 'dead') continue; }
        if (m.custom) continue;   // boss / boss part: moved by bossAI
        if (m.state === 'spawn') { m.spawnT -= dt; if (m.spawnT <= 0) m.state = 'move'; continue; }
        const ai = AI[m.type], dx = player.x - m.x, dz = player.z - m.z, dist = Math.hypot(dx, dz) || 1e-6;
        const nx = dx / dist, nz = dz / dist;
        m.cd -= dt; m.t += dt;
        let wantX = 0, wantZ = 0, face = Math.atan2(dx, dz);

        if (m.type === 'acolyte') {
          if (m.state === 'move') {
            const radial = dist < ai.keepMin ? -1 : dist > ai.keepMax ? 1 : 0;
            if (m.t > 3) { m.t = 0; if (Math.random() < 0.35) m.strafe *= -1; }
            wantX = nx * radial + -nz * m.strafe * 0.7; wantZ = nz * radial + nx * m.strafe * 0.7;
            if (m.cd <= 0 && dist < ai.range && rayBlocked(world, m.x, m.y + 2, m.z, dx, (player.y + 1.4) - (m.y + 2), dz, 1) >= 1) {
              m.state = 'windup'; m.t = 0;
            }
          } else if (m.state === 'windup') {
            if (m.t < ai.windup - ai.lock) { m.aimX = player.x; m.aimY = player.y + 1.1; m.aimZ = player.z; }   // tracks, then locks
            if (m.t >= ai.windup) { // fire along the locked line
              const sx = m.x, sy = m.y + 2, sz = m.z, ex = m.aimX - sx, ey = m.aimY - sy, ez = m.aimZ - sz, L = Math.hypot(ex, ey, ez) || 1;
              const len = Math.min(rayBlocked(world, sx, sy, sz, ex / L, ey / L, ez / L, 60), 60);
              const d = distPointSeg(player.x, player.y + 1, player.z, sx, sy, sz, sx + ex / L * len, sy + ey / L * len, sz + ez / L * len);
              events.beam?.(sx, sy, sz, sx + ex / L * len, sy + ey / L * len, sz + ez / L * len);
              if (d < ai.beamWidth) events.onHitPlayer(m, m.dmg, 'beam');
              m.state = 'recover'; m.t = 0; m.cd = ai.recover + Math.random();
            }
            face = Math.atan2(m.aimX - m.x, m.aimZ - m.z);
          } else if (m.state === 'recover' && m.t > 0.5) m.state = 'move';
        } else {
          if (m.state === 'move') {
            wantX = nx; wantZ = nz;
            const dy = player.y - m.y;
            if (dist < ai.reach && Math.abs(dy) < 2.2 && m.cd <= 0) { m.state = 'windup'; m.t = 0; m.aimX = player.x; m.aimZ = player.z; }
            // stuck below a raised player → leap (RoR-style)
            if (m.y < player.y - 0.8 && dist < 8 && m.stuck > 0.8 && m.vy === 0) { m.vy = ai.leap; m.vx = nx * 6; m.vz = nz * 6; m.stuck = 0; }
          } else if (m.state === 'windup') {
            if (m.type === 'ghoul' && m.t < ai.windup * 0.6) { m.aimX = player.x; m.aimZ = player.z; }
            if (m.t >= ai.windup) {
              if (m.type === 'ghoul') {
                if (Math.hypot(player.x - m.x, player.z - m.z) < ai.hitRange && Math.abs(player.y - m.y) < 1.8) events.onHitPlayer(m, m.dmg, 'claw');
                m.vx += nx * 5; m.vz += nz * 5;  // lunge
              } else {
                events.slam?.(m.x, m.y, m.z, ai.slamR);
                if (Math.hypot(player.x - m.x, player.z - m.z) < ai.slamR && player.y - m.y < 0.9) events.onHitPlayer(m, m.dmg, 'slam');
              }
              m.state = 'recover'; m.t = 0; m.cd = ai.recover;
            } else if (m.type !== 'ghoul') ctx.telegraph?.(m, m.t / ai.windup, ai.slamR);
          } else if (m.state === 'recover' && m.t > (m.type === 'ghoul' ? 0.35 : 0.6)) m.state = 'move';
        }

        // separation
        let sx = 0, sz = 0;
        for (const o of api.near(m.x, m.z, 2.5, tmp)) {
          if (o === m) continue;
          const ox = m.x - o.x, oz = m.z - o.z, d2 = ox * ox + oz * oz, rr = m.radius + o.radius;
          if (d2 < rr * rr && d2 > 1e-6) { const d = Math.sqrt(d2), f = (rr - d) / rr; sx += ox / d * f; sz += oz / d * f; }
        }
        const sp = m.state === 'move' ? m.speed * (m.type === 'acolyte' ? 1 : 1) : m.state === 'windup' ? 0.15 * m.speed : 0.4 * m.speed;
        const tx = wantX * sp + sx * 4, tz = wantZ * sp + sz * 4, acc = Math.min(1, dt * 6);
        m.vx += (tx - m.vx) * acc; m.vz += (tz - m.vz) * acc;
        const ox = m.x, oz = m.z;
        m.x += m.vx * dt; m.z += m.vz * dt;
        // terrain
        m.vy -= 22 * dt; m.y += m.vy * dt;
        const pos = { x: m.x, y: m.y, z: m.z }; resolve(world, pos, m.radius, m.height); m.x = pos.x; m.z = pos.z;
        const g = groundAt(world, m.x, m.z, m.radius, m.y);
        if (m.y <= g) { m.y = g; m.vy = 0; }
        if (m.type === 'acolyte') m.y = Math.max(m.y, g);
        const progress = Math.hypot(m.x - ox, m.z - oz) / dt;
        m.stuck = m.state === 'move' && progress < m.speed * 0.25 ? m.stuck + dt : Math.max(0, m.stuck - dt);
        let dyaw = face - m.yaw; dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw)); m.yaw += dyaw * Math.min(1, dt * 8);
      }
    },
  };
  return api;
}

export function distPointSeg(px, py, pz, ax, ay, az, bx, by, bz) {
  const abx = bx - ax, aby = by - ay, abz = bz - az, l2 = abx * abx + aby * aby + abz * abz;
  let t = l2 ? ((px - ax) * abx + (py - ay) * aby + (pz - az) * abz) / l2 : 0; t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - ax - abx * t, py - ay - aby * t, pz - az - abz * t);
}

// Ray vs vertical capsule (mob body). Returns distance along ray or -1.
export function rayMob(ox, oy, oz, dx, dy, dz, m, pad = 0) {
  const r = m.radius * 1.05 + pad, y0 = m.y + r * 0.6, y1 = m.y + m.height - r * 0.4;
  // closest approach between ray and vertical segment x=m.x,z=m.z, y∈[y0,y1]
  const wx = ox - m.x, wz = oz - m.z, a = dx * dx + dz * dz;
  let t;
  if (a < 1e-9) t = 0; else t = -(wx * dx + wz * dz) / a;
  if (t < 0) return -1;
  const cx = ox + dx * t - m.x, cz = oz + dz * t - m.z, d2 = cx * cx + cz * cz;
  if (d2 > r * r) return -1;
  const back = Math.sqrt((r * r - d2) / Math.max(a, 1e-9)), tin = Math.max(0, t - back);
  const y = oy + dy * tin;
  if (y < y0 - r || y > y1 + r) {
    // check exit point too (ray steep through capsule)
    const tout = t + back, y2 = oy + dy * tout;
    if ((y < y0 - r && y2 < y0 - r) || (y > y1 + r && y2 > y1 + r)) return -1;
  }
  return tin;
}
