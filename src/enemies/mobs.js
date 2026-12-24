// Mob simulation (no Three.js): pooled entities, archetype AI with readable telegraphs, separation, terrain.
// Telegraphs are always dodgeable:
//   claw    (ghoul, imp, shieldbearer) — crouch + claws back, then a short lunge
//   slam    (juggernaut, warden, bastion) — ground ring fills: jump or leave the circle
//   cleave  (champion, elite-only ghoul) — cleaver raised over the shoulder, then a wide frontal arc
//   beam    (acolyte) — aim line tracks, locks, fires (cover cuts it)
//   lob     (priest) — target ring on the ground, flask arcs in and leaves a plague pool (walls stop the flask)
//   burst   (bloater) — swells and glows, then explodes; also bursts ~0.4 s after it is killed; hurts other mobs too
//   ram     (gazer, flies) — circles, rears back shaking and glowing, then charges through you and past; a wall stuns it
//   volley  (weeper, flies) — keeps its distance, swells, then spits three slow globes of blood
//   dive    (wraith) — hovers, phases out (untargetable) and back, rears up, then dives along a locked line
// Shieldbearers block ~90% of non-DoT damage from attackers inside their front arc and turn slowly: flank or dash round.
import { omenK } from '../progression/omens.js';
import { BELL, ELITE_CAP, GUARD } from '../data/balance.js';
import { sidestep } from './steer.js';
import { NO_ARMOR, mobArmor, bossArmor, armorMul } from '../combat/armor.js';
import { MOBS } from '../data/enemies.js';
import { mobHpMul, mobDmgMul } from '../progression/difficulty.js';
import { groundAt, resolve, rayBlocked } from '../world/collision.js';
import { addProj, addRing, addPool } from './hazards.js';

export const MAX_MOBS = 400;
export const AI = {
  ghoul:        { mode: 'claw', reach: 1.7, windup: 0.38, recover: 0.7, hitRange: 2.3, leap: 9, lunge: 5, done: 0.35 },
  imp:          { mode: 'claw', reach: 1.3, windup: 0.28, recover: 0.6, hitRange: 1.9, leap: 10, lunge: 6, done: 0.3, weave: 0.7 },
  shieldbearer: { mode: 'claw', reach: 2.2, windup: 0.62, recover: 1.0, hitRange: 2.8, leap: 6, lunge: 3, done: 0.5, turn: 1.7, slamR: 4.2 },
  flayed:       { mode: 'claw', reach: 2.0, windup: 0.42, recover: 0.65, hitRange: 2.6, leap: 9, lunge: 5, done: 0.35, frenzy: 0.5 },
  champion:     { mode: 'cleave', reach: 3.0, windup: 0.8, recover: 0.9, cleaveR: 4.2, arc: 1.2, leap: 9, lunge: 4, done: 0.55 },
  juggernaut:   { mode: 'slam', reach: 3.0, windup: 0.85, recover: 1.2, slamR: 3.6, leap: 7, done: 0.6 },
  warden:       { mode: 'slam', reach: 3.6, windup: 1.0, recover: 1.0, slamR: 5.0, leap: 8, done: 0.6 },
  bloater:      { mode: 'burst', reach: 2.6, windup: 0.95, blastR: 4.5, leap: 5, deathFuse: 0.42, mobDmg: 4 },
  acolyte:      { mode: 'beam', keepMin: 13, keepMax: 24, windup: 1.15, lock: 0.55, maxShooters: 2, recover: 3.6, beamWidth: 0.85, range: 30 },
  priest:       { mode: 'lob', keepMin: 11, keepMax: 21, windup: 0.85, recover: 3.0, range: 26, flight: 1.15, splashR: 3.2, poolT: 3.5 },
  wraith:       { mode: 'dive', hover: 0.7, dive: 11, windup: 0.6, diveT: 0.55, diveSpeed: 19, recover: 1.2, phaseOn: 2.8, phaseOff: 1.3, hitR: 1.3 },
  gazer:        { mode: 'ram', fly: true, hover: 1.25, orbit: 8, range: 14, windup: 0.75, lock: 0.25, dashSpeed: 21, over: 6, recover: 2.2, stun: 1.5, hitR: 1.15, maxAt: 2 },
  weeper:       { mode: 'volley', fly: true, hover: 1.7, keepMin: 12, keepMax: 20, range: 24, windup: 1.1, shots: 3, gap: 0.24, fan: 0.17, shotSpeed: 9.5, shotR: 0.42, recover: 3.4, maxAt: 2 },
};
const BREATH = { r: 1.35, v: 5 };   // m, m/s: room made around a player who has just dashed
// Boss fortitude (bossAI) must not survive in the pool: a ghoul reusing a dead boss's slot would take 2% damage forever
const NO_FORT = { gate: null, fort: undefined, fort2: undefined, fortCap: undefined, dr: 0, ...NO_ARMOR };
export const HEIGHT = { ghoul: 1.7, acolyte: 2.4, juggernaut: 3.2, warden: 4.6, imp: 1.09, bloater: 2.1, wraith: 2.2, shieldbearer: 2.5, priest: 2.4, champion: 2.3, flayed: 2.35, gazer: 1.16, weeper: 1.24 };
const FLASK = 0x9dff3a;

// Shieldbearer guard: share of damage that gets through from an attacker at (sx, sz). Exported for absorb() and tests.
export function guardMul(m, sx, sz) {
  if (m.type !== 'shieldbearer' || sx == null || m.state === 'spawn') return 1;
  const dx = sx - m.x, dz = sz - m.z, L = Math.hypot(dx, dz) || 1;
  const front = (dx * Math.sin(m.yaw) + dz * Math.cos(m.yaw)) / L;   // cos of the angle off its facing
  if (front < 0.42) return 1;                                         // ~±65° frontal arc
  m.blockT = 1; return m.elite ? GUARD.elite : GUARD.normal;
}

// Weapon / card statuses. burn: stacks × dps, jumps to neighbours when the host dies; root: pinned in place;
// brand: +damage taken per stack (Penance); nails: Hexnail counter.
export const NO_STATUS = { burnT: 0, burnN: 0, burnPer: 0, burnR: 0, burnW: null, rootT: 0, brand: 0, brandT: 0, brandPer: 0, nails: 0 };
function tickStatus(m, dt, ctx) {
  if (m.brandT > 0 && (m.brandT -= dt) <= 0) m.brand = 0;
  if (!(m.burnT > 0)) return false;
  m.burnT -= dt; ctx.damageMob(m, m.burnN * m.burnPer * dt, { dot: true, dt, weapon: m.burnW });
  if (m.burnT <= 0) m.burnN = 0;
  return true;
}

export function makeMobs() {
  const list = Array.from({ length: MAX_MOBS }, (_, i) => ({ i, active: false }));
  const free = list.map((_, i) => MAX_MOBS - 1 - i);
  const grid = new Map(); const CELL = 4;
  const key = (x, z) => ((Math.floor(x / CELL) + 64) << 8) | (Math.floor(z / CELL) + 64);
  const api = {
    list, alive: 0, gen: 0,
    spawn(type, x, z, run, rng, opts = {}) {
      if (opts.elite && MOBS[type].eliteForm && rng.next() < 0.6) type = MOBS[type].eliteForm;   // elite-only archetypes
      const i = free.pop(); if (i === undefined) return null;
      const d = MOBS[type], m = list[i], lvl = run.mobLevel;
      const pack = d.pack && !opts.packMember ? rng.int(d.pack[0], d.pack[1]) : 1;
      const scale = opts.scale ?? rng.range(0.88, 1.15);
      Object.assign(m, {
        active: true, type, x, y: 0, z, vx: 0, vy: 0, vz: 0, yaw: rng.range(0, 6.28),
        maxHp: d.hp * mobHpMul(lvl) * (opts.hpMul ?? 1) * (run.mobHpK ?? 1) * omenK(run, 'mobHp'), dmg: d.dmg * mobDmgMul(lvl) * (opts.dmgMul ?? 1) * omenK(run, 'mobDmg'),
        cost: d.cost * (opts.costMul ?? 1) / pack, speed: d.speed * rng.range(0.92, 1.08) * omenK(run, 'mobSpeed'), radius: d.radius * scale, height: HEIGHT[type] * scale,
        scale, variant: rng.int(0, 2), accent: rng.int(0, 2), tint: rng.range(0.75, 1.1), elite: opts.elite ?? null, boss: !!opts.boss,
        state: 'spawn', t: 0, cd: rng.range(0.2, 1.2), spawnT: 0.6, hitFlash: 0, dieT: 0, stuck: 0, side: 0, sideN: 0, sideS: 1, sideFree: 0, sideD: 0, lastD: 1e9,
        aimX: 0, aimY: 0, aimZ: 0, strafe: rng.next() < 0.5 ? 1 : -1, bleed: 0, bleedDps: 0, bomb: 0,
        custom: false, linkTo: null, hidden: false, invuln: false, part: false, affix: null, shield: 0, shieldMax: 0, flee: false, thief: false, ...NO_FORT, ...NO_STATUS,
      });
      m.arm = mobArmor(run, type, !!opts.elite);
      if (opts.elite) m.maxHp = Math.min(m.maxHp, BELL.bossHpBase * BELL.bossHpMul * ELITE_CAP * mobHpMul(lvl) * (run.mobHpK ?? 1) * armorMul(m.arm) / armorMul(bossArmor(run)));
      m.hp = m.maxHp; m.gen = ++api.gen; api.alive++;
      m.diving = false; m.frenzy = false; m.burst = false; m.phT = rng.range(0, 2); m.blockT = 0; m.bastion = false; m.hp0 = m.hp;
      if (type === 'shieldbearer' && opts.elite) { m.bastion = true; m.variant = 3; }   // elite form: Bastion (bash + shockwave)
      if (type === 'champion') m.variant = rng.int(0, 1);
      if (type === 'wraith') m.y = 1;
      m.gy = undefined; m.lift = 0; m.shots = 0; m.stunT = 0;
      if (AI[type]?.fly) { m.y = 3.2; m.gy = 0; }   // they come out of the air
      // packs (imps): the card's cost is split across the pack, members fan out around the leader
      for (let k = 1; k < pack; k++) {
        const a = rng.range(0, 6.283), r = rng.range(0.8, 2.2);
        api.spawn(type, x + Math.sin(a) * r, z + Math.cos(a) * r, run, rng, { packMember: true, packN: pack, costMul: (opts.costMul ?? 1), hpMul: opts.horde ? opts.hpMul : 1, horde: opts.horde });
      }
      if (opts.packMember) m.cost = d.cost * (opts.costMul ?? 1) / opts.packN;
      return m;
    },
    // Bosses and boss parts: AI is driven by bossAI.js; `linkTo` parts forward damage to their master.
    spawnCustom(props) {
      const i = free.pop(); if (i === undefined) return null;
      const m = list[i];
      Object.assign(m, { active: true, type: 'boss', x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, scale: 1, variant: 0, accent: 0, tint: 1,
        elite: null, affix: null, state: 'move', t: 0, cd: 0, spawnT: 0, hitFlash: 0, dieT: 0, stuck: 0, side: 0, sideN: 0, sideS: 1, sideFree: 0, sideD: 0, bleed: 0, bleedDps: 0, shield: 0, shieldMax: 0, flee: false, thief: false, ...NO_FORT, ...NO_STATUS,
        warded: 0, linkTo: null, hidden: false, custom: true, cost: 0, dmg: 0, gy: undefined }, props);
      m.hp = props.hp ?? m.maxHp; m.invuln = !!props.invuln; m.boss = !!props.boss; m.part = !!props.part; m.gen = ++api.gen; api.alive++;   // pooled objects keep stale fields
      return m;
    },
    // co-op client: the host owns the pool; mirror its entity at the same index.
    setRemote(i, props) {
      const m = list[i]; if (!m) return null;
      if (!m.active) { const k = free.indexOf(i); if (k >= 0) free.splice(k, 1); api.alive++; }
      Object.assign(m, { active: true, vx: 0, vy: 0, vz: 0, t: 0, spawnT: 0.6, hitFlash: 0, dieT: 0, bleed: 0, bleedDps: 0, shield: 0, shieldMax: 0,
        hidden: false, invuln: false, linkTo: null, custom: false, boss: false, part: false, affix: null, elite: null, state: 'spawn', gy: undefined, ...NO_FORT, ...NO_STATUS }, props);
      m.hp = props.hp ?? m.maxHp; m.tx = m.x; m.ty = m.y; m.tz = m.z; m.tyaw = m.yaw;
      return m;
    },
    kill(m) { if (m.dummy) { m.hp = m.maxHp; return; } m.state = 'dead'; m.dieT = m.custom ? 1.2 : m.type === 'bloater' && !m.burst ? AI.bloater.deathFuse : 0.28; m.hp = 0; m.hidden = false; },
    release(m) { m.active = false; m.dummy = null; free.push(m.i); api.alive--; },
    reset() { for (const m of list) { m.active = false; m.dummy = null; } free.length = 0; for (let i = MAX_MOBS - 1; i >= 0; i--) free.push(i); api.alive = 0; },
    near(x, z, r, out = []) {
      out.length = 0;
      for (let cx = Math.floor((x - r) / CELL); cx <= Math.floor((x + r) / CELL); cx++)
        for (let cz = Math.floor((z - r) / CELL); cz <= Math.floor((z + r) / CELL); cz++) {
          const b = grid.get(((cx + 64) << 8) | (cz + 64)); if (b) for (const m of b) out.push(m);
        }
      return out;
    },
    // co-op client: no AI here — ease mirrored enemies toward the host's latest snapshot (tx/ty/tz/tyaw).
    remoteTick(dt, ctx) {
      grid.clear();
      for (const m of list) if (m.active && m.state !== 'dead' && !m.hidden) { const k = key(m.x, m.z); (grid.get(k) ?? grid.set(k, []).get(k)).push(m); }
      const k = Math.min(1, dt * 12);
      for (const m of list) {
        if (!m.active) continue;
        m.hitFlash = Math.max(0, m.hitFlash - dt * 6); m.netAge = (m.netAge ?? 0) + dt;
        if (m.state === 'dead') { m.dieT -= dt; if (m.dieT <= 0) api.release(m); continue; }
        if (m.bleed > 0) { m.bleed -= dt; ctx.damageMob(m, m.bleedDps * dt, { dot: true, dt }); }
        tickStatus(m, dt, ctx);
        const ox = m.x, oz = m.z;
        if (Math.hypot(m.tx - m.x, m.tz - m.z) > 6) { m.x = m.tx; m.y = m.ty; m.z = m.tz; }
        else { m.x += (m.tx - m.x) * k; m.y += (m.ty - m.y) * k; m.z += (m.tz - m.z) * k; }
        m.vx = (m.x - ox) / Math.max(dt, 1e-4); m.vz = (m.z - oz) / Math.max(dt, 1e-4);
        let dy = m.tyaw - m.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); m.yaw += dy * k;
        if (AI[m.type]?.fly && ctx.world) m.gy = groundAt(ctx.world, m.x, m.z, m.radius, m.y + 1.5);
        m.t += dt; if (m.state === 'spawn') m.spawnT -= dt;
      }
    },
    // events: { onHitPlayer(m, dmg, kind), telegraphs: array filled each tick for rendering }
    update(dt, ctx) {
      const { player, world, events } = ctx;
      grid.clear();
      let shooters = 0; const attackers = { gazer: 0, weeper: 0 };   // acolytes charging right now: volleys are capped so a crowd can't snipe you mid-air
      for (const m of list) if (m.active && m.state !== 'dead' && !m.hidden) { const k = key(m.x, m.z); (grid.get(k) ?? grid.set(k, []).get(k)).push(m); if (m.type === 'acolyte' && m.state === 'windup') shooters++; if (m.type in attackers && (m.state === 'windup' || m.diving || m.shots > 0)) attackers[m.type]++; }
      const tmp = [];
      for (const m of list) {
        if (!m.active) continue;
        m.hitFlash = Math.max(0, m.hitFlash - dt * 6);
        if (m.part && m.linkTo && m.state !== 'dead' && (m.linkTo.state === 'dead' || !m.linkTo.active || !m.linkTo.boss)) api.kill(m);   // a singer or a vertebra never outlives its master
        if (m.state === 'dead') {
          m.dieT -= dt;
          if (m.type === 'bloater' && !m.burst && m.dieT <= 0.05) burst(m, ctx, 0.7);   // killed: bursts after a short fuse
          if (m.dieT <= 0) api.release(m);
          continue;
        }
        if (m.bleed > 0) { m.bleed -= dt; ctx.damageMob(m, m.bleedDps * dt, { dot: true, dt }); if (m.state === 'dead') continue; }
        if (tickStatus(m, dt, ctx) && m.state === 'dead') continue;
        if (m.custom) continue;   // boss / boss part: moved by bossAI
        const P = ctx.targetFor ? ctx.targetFor(m) : player;   // co-op: nearest living player
        if (m.state === 'spawn') { m.spawnT -= dt; if (m.spawnT <= 0) m.state = 'move'; continue; }
        const ai = AI[m.type], dx = P.x - m.x, dz = P.z - m.z, dist = Math.hypot(dx, dz) || 1e-6;
        const nx = dx / dist, nz = dz / dist;
        m.cd -= dt; m.t += dt; m.blockT = Math.max(0, (m.blockT ?? 0) - dt * 4);
        let wantX = 0, wantZ = 0, face = Math.atan2(dx, dz);
        const rooted = m.rootT > 0;
        if (rooted) { m.rootT -= dt; m.cd = Math.max(m.cd, 0.25); if (m.state !== 'move') { m.state = 'move'; m.t = 0; m.diving = false; } m.shots = 0; }   // pinned / hauled: the attack is broken off
        if (m.flee) { m.cd = 1; if (m.state !== 'move') { m.state = 'move'; m.t = 0; } }   // the Tollkeeper never fights, it runs

        if (ai.mode === 'beam' || ai.mode === 'lob') {   // ranged: keep distance, strafe, fire with line of sight
          if (m.state === 'move') {
            const radial = dist < ai.keepMin ? -1 : dist > ai.keepMax ? 1 : 0;
            if (m.t > 3) { m.t = 0; if (Math.random() < 0.35) m.strafe *= -1; }
            wantX = nx * radial + -nz * m.strafe * 0.7; wantZ = nz * radial + nx * m.strafe * 0.7;
            if (m.cd <= 0 && (!ai.maxShooters || shooters < ai.maxShooters) && dist < ai.range && rayBlocked(world, m.x, m.y + 2, m.z, dx, (P.y + 1.4) - (m.y + 2), dz, 1) >= 1 && (ai.mode === 'beam' || ctx.hazards)) {
              m.state = 'windup'; m.t = 0; if (ai.maxShooters) shooters++;
            }
          } else if (m.state === 'windup') {
            if (ai.mode === 'beam') {
              if (m.t < ai.windup - ai.lock) { m.aimX = P.x; m.aimY = P.y + 1.1; m.aimZ = P.z; }   // tracks, then locks
              if (m.t >= ai.windup) { // fire along the locked line
                const sx = m.x, sy = m.y + 2, sz = m.z, ex = m.aimX - sx, ey = m.aimY - sy, ez = m.aimZ - sz, L = Math.hypot(ex, ey, ez) || 1;
                const len = Math.min(rayBlocked(world, sx, sy, sz, ex / L, ey / L, ez / L, 60), 60);
                const d = distPointSeg(P.x, P.y + 1, P.z, sx, sy, sz, sx + ex / L * len, sy + ey / L * len, sz + ez / L * len);
                events.beam?.(sx, sy, sz, sx + ex / L * len, sy + ey / L * len, sz + ez / L * len);
                // only if the player is on the beam before it hits cover (hugging the far side of a wall is safe)
                const along = ((P.x - sx) * ex + (P.y + 1 - sy) * ey + (P.z - sz) * ez) / L;
                if (d < ai.beamWidth && along < len - 0.3) events.onHitPlayer(m, m.dmg, 'beam', P);
                m.state = 'recover'; m.t = 0; m.cd = ai.recover + Math.random();
              }
              face = Math.atan2(m.aimX - m.x, m.aimZ - m.z);
            } else {
              if (m.t < ai.windup * 0.5) { m.aimX = P.x; m.aimY = P.y; m.aimZ = P.z; }
              if (m.t >= ai.windup) { lob(m, ctx, ai); m.state = 'recover'; m.t = 0; m.cd = ai.recover + Math.random(); }
              face = Math.atan2(m.aimX - m.x, m.aimZ - m.z);
            }
          } else if (m.state === 'recover' && m.t > 0.5) m.state = 'move';
        } else if (ai.fly) {
          [wantX, wantZ, face] = flyAI(m, dt, ctx, ai, P, dx, dz, dist, attackers);
        } else if (ai.mode === 'dive') {
          // hover, phase out/in, rear up, dive along a locked line
          if (m.state === 'move') {
            m.phT += dt;
            const cyc = ai.phaseOn + ai.phaseOff, ph = m.phT % cyc;
            m.hidden = ph > ai.phaseOn;
            const want = dist > ai.dive * 0.8 ? 1 : dist < ai.dive * 0.45 ? -0.6 : 0;
            const weave = Math.sin(m.phT * 1.7 + m.i) * 0.8;
            wantX = nx * want - nz * weave; wantZ = nz * want + nx * weave;
            if (!m.hidden && m.cd <= 0 && dist < ai.dive && rayBlocked(world, m.x, m.y + 1, m.z, dx, (P.y + 1) - (m.y + 1), dz, 1) >= 1) {
              m.state = 'windup'; m.t = 0;
            }
          } else if (m.state === 'windup') {
            m.hidden = false;
            if (m.t < ai.windup * 0.7) { m.aimX = P.x; m.aimY = P.y + 1; m.aimZ = P.z; }
            wantX = -nx * 0.4; wantZ = -nz * 0.4;   // rears back
            face = Math.atan2(m.aimX - m.x, m.aimZ - m.z);
            if (m.t >= ai.windup) {
              const ex = m.aimX - m.x, ez = m.aimZ - m.z, L = Math.hypot(ex, ez) || 1, over = 3;   // overshoots the locked point
              m.diveX = ex / L; m.diveZ = ez / L; m.diveLen = L + over; m.diveY = m.aimY - 0.6;
              m.state = 'recover'; m.t = 0; m.diving = true; m.hitDone = false; m.cd = ai.recover + 1.5 + Math.random();
            }
          } else if (m.state === 'recover') {
            if (m.diving) {
              face = Math.atan2(m.diveX, m.diveZ);
              if (!m.hitDone && Math.hypot(P.x - m.x, P.y + 1 - (m.y + 0.8), P.z - m.z) < ai.hitR) { m.hitDone = true; events.onHitPlayer(m, m.dmg, 'dive', P); }
              if (m.t > ai.diveT) m.diving = false;
            } else if (m.t > ai.diveT + 0.65) m.state = 'move';
          }
        } else {
          if (m.state === 'move') {
            wantX = nx; wantZ = nz;
            const sd = sidestep(m, nx, nz, dist, P.y, ai.reach ?? 2, dt); if (sd) { [wantX, wantZ] = sd; face = Math.atan2(wantX, wantZ); }
            if (ai.weave) { const w = Math.sin(m.t * 5 + m.i * 1.3) * ai.weave * Math.min(1, dist / 6); wantX -= nz * w; wantZ += nx * w; }
            const dy = P.y - m.y;
            if (dist < ai.reach && Math.abs(dy) < 2.2 && m.cd <= 0) { m.state = 'windup'; m.t = 0; m.aimX = P.x; m.aimZ = P.z; }
            // stuck below a raised player → leap (RoR-style)
            if (m.y < P.y - 0.8 && dist < 8 && m.stuck > 0.8 && m.vy === 0) { m.vy = ai.leap; m.vx = nx * 6; m.vz = nz * 6; m.stuck = 0; }
          } else if (m.state === 'windup') {
            if (ai.mode !== 'slam' && m.t < ai.windup * 0.6) { m.aimX = P.x; m.aimZ = P.z; }
            const slams = ai.mode === 'slam' || m.bastion, R = ai.mode === 'burst' ? ai.blastR : ai.mode === 'cleave' ? ai.cleaveR : ai.slamR;
            if (m.t >= ai.windup) {
              if (ai.mode === 'burst') { burst(m, ctx, 1); api.kill(m); continue; }
              if (ai.mode === 'claw') {
                if (Math.hypot(P.x - m.x, P.z - m.z) < ai.hitRange && Math.abs(P.y - m.y) < 1.8) events.onHitPlayer(m, m.dmg, 'claw', P);
                m.vx += nx * ai.lunge; m.vz += nz * ai.lunge;  // lunge
              }
              if (ai.mode === 'cleave') {   // wide frontal arc
                const fx = Math.sin(m.yaw), fz = Math.cos(m.yaw), cosA = (dx * fx + dz * fz) / dist;
                if (dist < ai.cleaveR && cosA > Math.cos(ai.arc) && Math.abs(P.y - m.y) < 2) events.onHitPlayer(m, m.dmg, 'cleave', P);
                m.vx += fx * ai.lunge; m.vz += fz * ai.lunge;
                events.slam?.(m.x + fx * 1.8, m.y, m.z + fz * 1.8, 1.6);
              }
              if (slams) {
                events.slam?.(m.x, m.y, m.z, ai.slamR);
                if (Math.hypot(P.x - m.x, P.z - m.z) < ai.slamR && P.y - m.y < 0.9) events.onHitPlayer(m, m.dmg, 'slam', P);
              }
              m.state = 'recover'; m.t = 0; m.cd = ai.recover;
            } else if (slams || ai.mode === 'burst' || ai.mode === 'cleave') ctx.telegraph?.(m, m.t / ai.windup, R);
            if (ai.mode !== 'burst') face = m.t < ai.windup * 0.6 ? face : Math.atan2(m.aimX - m.x, m.aimZ - m.z);
          } else if (m.state === 'recover' && m.t > ai.done) m.state = 'move';
        }

        if (rooted) { wantX = 0; wantZ = 0; }
        else if (m.flee) {   // away from the hunter, sliding along the walls instead of into the corner
          const w = Math.sin(m.t * 1.3 + m.i) * 0.7, H = world.half - 6;
          wantX = -nx - nz * w - (m.x > H ? 2 : m.x < -H ? -2 : 0); wantZ = -nz + nx * w - (m.z > H ? 2 : m.z < -H ? -2 : 0);
          face = Math.atan2(wantX, wantZ);
        }
        // separation
        let sx = 0, sz = 0;
        for (const o of api.near(m.x, m.z, 2.5, tmp)) {
          if (o === m) continue;
          const ox = m.x - o.x, oz = m.z - o.z, d2 = ox * ox + oz * oz, rr = m.radius + o.radius;
          if (d2 < rr * rr && d2 > 1e-6) { const d = Math.sqrt(d2), f = (rr - d) / rr; sx += ox / d * f; sz += oz / d * f; }
        }
        if (ai.frenzy && !m.frenzy && m.hp < m.maxHp * ai.frenzy) { m.frenzy = true; events.frenzy?.(m); }   // Nailbound: half dead → sprints
        const sp = m.state === 'move' ? m.speed * (m.hidden ? 1.4 : 1) * (m.frenzy ? 1.7 : 1) : m.state === 'windup' ? (ai.mode === 'burst' ? 0 : 0.15) * m.speed : 0.4 * m.speed;
        let tx = wantX * sp + sx * 4, tz = wantZ * sp + sz * 4, acc = Math.min(1, dt * 6);
        if (m.diving && ai.fly) { tx = m.diveX * ai.dashSpeed; tz = m.diveZ * ai.dashSpeed; acc = Math.min(1, dt * 14); }
        else if (m.diving) { tx = m.diveX * ai.diveSpeed; tz = m.diveZ * ai.diveSpeed; acc = Math.min(1, dt * 14); }
        m.vx += (tx - m.vx) * acc; m.vz += (tz - m.vz) * acc;
        const ox = m.x, oz = m.z;
        m.x += m.vx * dt; m.z += m.vz * dt;
        // personal space: bodies never overlap the player (after a dash-cut through a crowd the camera used to end up
        // inside a mob). The mob is moved, not the player, so this can never pin you against a wall.
        if (P && !m.diving) {
          const qx = m.x - P.x, qz = m.z - P.z, qd = Math.hypot(qx, qz), rr = (P.radius ?? 0.4) + m.radius * 0.85;
          if (qd < rr && Math.abs(P.y - m.y) < m.height * 0.9) {
            const k = qd > 1e-4 ? rr / qd : 0; if (k) { m.x = P.x + qx * k; m.z = P.z + qz * k; } else { m.x = P.x + rr; }
          }
          // a dash that ends inside a pack: small bodies slide aside (never faster than BREATH.v) until there is room to see
          if ((P.breathT ?? 0) > 0 && !m.boss && m.radius < 0.7 && m.state !== 'dead') {
            const bx = m.x - P.x, bz = m.z - P.z, bd = Math.hypot(bx, bz), room = BREATH.r + m.radius;
            if (bd < room && bd > 1e-4 && Math.abs(P.y - m.y) < m.height * 0.9) {
              const s = Math.min(room - bd, BREATH.v * dt) / bd, vr = (m.vx * bx + m.vz * bz) / bd;
              m.x += bx * s; m.z += bz * s; if (vr < 0) { m.vx -= bx / bd * vr; m.vz -= bz / bd * vr; }   // and stop pressing in
            }
          }
        }
        // terrain
        if (ai.fly) flyMove(m, dt, ctx, ai, P, ox, oz);
        else if (ai.mode === 'dive') {   // hovering: floats over low cover, sinks to chest height while diving
          const g = groundAt(world, m.x, m.z, m.radius, m.y + 2);
          const want = m.diving ? Math.max(g + 0.2, m.diveY) : m.state === 'windup' ? g + ai.hover + 0.6 : g + ai.hover + Math.sin(m.t * 2 + m.i) * 0.25;
          m.y += (want - m.y) * Math.min(1, dt * (m.diving ? 6 : 3)); m.vy = 0;
          const pos = { x: m.x, y: m.y, z: m.z }; resolve(world, pos, m.radius, m.height * 0.6); m.x = pos.x; m.z = pos.z;
        } else {
          m.vy -= 22 * dt; m.y += m.vy * dt;
          const pos = { x: m.x, y: m.y, z: m.z }; resolve(world, pos, m.radius, m.height); m.x = pos.x; m.z = pos.z;
          const g = groundAt(world, m.x, m.z, m.radius, m.y);
          if (m.y <= g) { m.y = g; m.vy = 0; }
        }
        const progress = Math.hypot(m.x - ox, m.z - oz) / dt;
        m.stuck = m.state === 'move' && progress < m.speed * 0.25 ? m.stuck + dt : Math.max(0, m.stuck - dt);
        let dyaw = face - m.yaw; dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw));
        if (ai.turn) m.yaw += Math.max(-ai.turn * dt, Math.min(ai.turn * dt, dyaw));   // slow turner (shieldbearer): flank it
        else m.yaw += dyaw * Math.min(1, dt * 8);
      }
    },
  };

  // ---- flying eyes. Heights are measured from the target, so they stay within reach of a blade wherever you stand.
  function flyAI(m, dt, ctx, ai, P, dx, dz, dist, attackers) {
    const nx = dx / dist, nz = dz / dist, cy = m.y + m.height * 0.5, turn = Math.atan2(dx, dz);
    if (m.state === 'move') {
      let wx, wz;
      const far = ai.mode === 'ram' ? ai.range : ai.keepMax, sees = dist < ai.range && rayBlocked(ctx.world, m.x, cy, m.z, dx, P.y + 1 - cy, dz, 1) >= 1;
      if (dist > far || !sees) { const s = sidestep(m, nx, nz, dist, m.y, 2, dt); [wx, wz] = s ?? [nx, nz]; }   // round the walls, like everyone else
      else {
        const r = ai.mode === 'ram' ? Math.max(-1, Math.min(1, (dist - ai.orbit) / 3)) : dist < ai.keepMin ? -1 : 0;
        if (m.stuck > 0.35) { m.strafe *= -1; m.stuck = 0; m.lift = 1.5; }   // against something: turn round and rise
        wx = nx * r - nz * m.strafe * 0.8; wz = nz * r + nx * m.strafe * 0.8;
      }
      if (m.cd <= 0 && sees && dist > (ai.mode === 'ram' ? 3.5 : 5) && attackers[m.type] < ai.maxAt && (ai.mode === 'ram' || ctx.hazards)) { m.state = 'windup'; m.t = 0; attackers[m.type]++; }
      return [wx, wz, turn];
    }
    if (m.state === 'windup') {
      if (ai.mode === 'volley' || m.t < ai.windup - ai.lock) { m.aimX = P.x; m.aimY = P.y + 1; m.aimZ = P.z; }
      const f = Math.atan2(m.aimX - m.x, m.aimZ - m.z);
      if (m.t >= ai.windup) {
        m.state = 'recover'; m.t = 0; m.cd = ai.recover + Math.random() * 1.2;
        if (ai.mode === 'volley') { m.shots = ai.shots; m.shotT = 0; }
        else {
          const ex = m.aimX - m.x, ey = m.aimY - cy, ez = m.aimZ - m.z, L = Math.hypot(ex, ey, ez) || 1;
          m.diveX = ex / L; m.diveY = ey / L; m.diveZ = ez / L; m.dashT = Math.min(1.3, (L + ai.over) / ai.dashSpeed); m.diving = true; m.hitDone = false; m.stunT = 0;
        }
      }
      return [-nx * 3, -nz * 3, f];   // rears back
    }
    // recover: the charge itself, the volley itself, or getting over it
    if (m.diving) {
      if (!m.hitDone && Math.hypot(P.x - m.x, P.y + 1 - cy, P.z - m.z) < ai.hitR) { m.hitDone = true; ctx.events.onHitPlayer(m, m.dmg, 'ram', P); }
      if (m.t > m.dashT) { m.diving = false; m.stunT = 0.45; }
      return [0, 0, Math.atan2(m.diveX, m.diveZ)];
    }
    if (m.shots > 0) { if ((m.shotT -= dt) <= 0) { globe(m, ctx, ai, P); m.shots--; m.shotT = ai.gap; } } else if ((m.stunT -= dt) <= 0 && m.t > 0.7) { m.state = 'move'; m.t = 0; }
    return [0, 0, m.stunT > 0.5 ? m.yaw : turn];
  }
  function flyMove(m, dt, ctx, ai, P, ox, oz) {
    const { world, events } = ctx, g = m.gy = groundAt(world, m.x, m.z, m.radius, m.y + 1.5);
    m.lift = Math.max(0, m.lift - dt);
    if (m.diving) m.y = Math.max(g + 0.12, m.y + m.diveY * ai.dashSpeed * dt);
    else {
      const down = m.state === 'recover' && m.stunT > 0.5, want = down ? g + 0.35 : Math.max(g + 0.7, P.y + ai.hover + (m.state === 'windup' ? 0.35 : Math.sin(m.t * 1.8 + m.i) * 0.3) + (m.lift > 0 ? 3 : 0));
      m.y += Math.max(-7 * dt, Math.min(6 * dt, (want - m.y) * Math.min(1, dt * 3.5)));
    }
    m.vy = 0;
    const px = m.x, pz = m.z, pos = { x: m.x, y: m.y, z: m.z }; resolve(world, pos, m.radius, m.height); m.x = pos.x; m.z = pos.z;
    if (m.diving && (m.x - px) * m.diveX + (m.z - pz) * m.diveZ < -0.4 * Math.hypot(px - ox, pz - oz)) {   // met a wall head on
      m.diving = false; m.stunT = ai.stun; m.t = 0; m.vx = -m.diveX * 4; m.vz = -m.diveZ * 4; events.bonk?.(m.x + m.diveX * m.radius, m.y + m.height * 0.5, m.z + m.diveZ * m.radius);
    }
  }
  function globe(m, ctx, ai, P) {
    const n = ai.shots - m.shots, yaw = Math.atan2(P.x - m.x, P.z - m.z) + (n === 0 ? 0 : n === 1 ? -ai.fan : ai.fan), f = m.radius * 1.1;
    const x = m.x + Math.sin(yaw) * f, y = m.y + m.height * 0.45, z = m.z + Math.cos(yaw) * f, d = Math.max(2, Math.hypot(P.x - x, P.z - z)), up = Math.max(-0.7, Math.min(0.7, (P.y + 1 - y) / d)), v = ai.shotSpeed / Math.hypot(1, up);
    addProj(ctx.hazards, { x, y, z, vx: Math.sin(yaw) * v, vy: up * v, vz: Math.cos(yaw) * v, r: ai.shotR, dmg: m.dmg, kind: 'globe', color: 0xff3a18, life: 3.6, hp: 1, who: `${MOBS[m.type].name}` });
  }

  // Bloater blast: player (if not behind cover) and every mob in range. Fires an `events.slam` fx (mirrored in co-op).
  function burst(m, ctx, mul) {
    if (m.burst) return; m.burst = true;
    const ai = AI.bloater, R = ai.blastR, cy = m.y + 1;
    (ctx.events.explode ?? ctx.events.slam)?.(m.x, m.y, m.z, R);
    const P = ctx.targetFor ? ctx.targetFor(m) : ctx.player;
    const dx = P.x - m.x, dy = P.y + 1 - cy, dz = P.z - m.z, d = Math.hypot(dx, dy, dz);
    if (d < R && (d < 0.01 || rayBlocked(ctx.world, m.x, cy, m.z, dx / d, dy / d, dz / d, d) >= d - 0.05)) ctx.events.onHitPlayer(m, m.dmg * mul, 'burst', P);
    for (const o of api.near(m.x, m.z, R + 1.5)) {
      if (o === m || o.custom || o.state === 'dead' || o.state === 'spawn') continue;
      const od = Math.hypot(o.x - m.x, o.z - m.z);
      if (od < R + o.radius) ctx.damageMob?.(o, m.dmg * ai.mobDmg * (1 - 0.5 * od / (R + o.radius)), { proc: 0, x: o.x, y: o.y + 1, z: o.z });
    }
  }
  // Priest: lob a plague flask at the locked point. Ground ring shows where it lands; the flask itself does the damage
  // (so walls that stop the flask stop the splash), then leaves a plague pool.
  function lob(m, ctx, ai) {
    const h = ctx.hazards; if (!h) return;
    const sx = m.x + Math.sin(m.yaw) * 0.6, sy = m.y + 2.1, sz = m.z + Math.cos(m.yaw) * 0.6, T = ai.flight, g = 16;
    const gy = groundAt(ctx.world, m.aimX, m.aimZ, 0.5, m.aimY + 0.5);
    const vx = (m.aimX - sx) / T, vz = (m.aimZ - sz) / T, vy = (gy - sy + 0.5 * g * T * T) / T;
    const tel = addRing(h, m.aimX, gy, m.aimZ, ai.splashR, T, 0, { color: FLASK });
    const dmg = m.dmg, R = ai.splashR, poolT = ai.poolT;
    addProj(h, { x: sx, y: sy, z: sz, vx, vy, vz, gravity: g, groundY: gy, r: 0.35, dmg: dmg * 0.5, kind: 'flask', color: FLASK, life: T + 1,
      onImpact: (p) => {
        const k = h.rings.indexOf(tel); if (k >= 0) h.rings.splice(k, 1);
        if (p.y > gy + 1.2) return;   // shattered on cover mid-flight: no splash behind the wall
        const y = Math.max(gy, p.y - 0.3);
        addRing(h, p.x, y, p.z, R, 0.03, dmg, { color: FLASK, cover: true });
        addPool(h, p.x, y, p.z, R * 0.8, poolT, dmg * 0.35, { color: FLASK, slow: 0.6 });
      } });
  }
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
