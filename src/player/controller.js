// Kinematic FPS controller: accel/friction, jump with coyote time + buffer, extra air jumps,
// camera-direction dash with charges, i-frames and substepped collision. No Three.js here (testable).
import { PLAYER } from '../data/balance.js';
import { groundAt, resolve } from '../world/collision.js';
import { FLIGHT } from '../combat/ascent.js';

export function makePlayer(spawn) {
  return {
    x: spawn.x, y: spawn.y, z: spawn.z, vx: 0, vy: 0, vz: 0,
    yaw: 0, pitch: 0, onGround: false, coyote: 0, jumpBuf: 0, airJumps: 0,
    dash: { charges: 1, max: 1, cd: 0, t: 0, dx: 0, dz: 0, dy: 0, iframes: 0 },
    hp: PLAYER.baseHp, maxHp: PLAYER.baseHp,
    speedNow: 0, fovKick: 0, bobT: 0, landKick: 0,
  };
}

const ACC_GROUND = 70, ACC_AIR = 20, FRICTION = 12, HEIGHT = 1.8;

export function updatePlayer(p, input, world, dt, stats = {}, cdMul = 1) {
  const pitchLim = 1.48;
  p.yaw -= input.look[0]; p.pitch = Math.max(-pitchLim, Math.min(pitchLim, p.pitch - input.look[1]));

  // --- dash charges (RoR-style: recharge one at a time)
  const d = p.dash; d.max = 1 + (stats.dashCharges ?? 0);
  if (d.charges < d.max) { d.cd -= dt; if (d.cd <= 0) { d.charges++; d.cd = d.charges < d.max ? PLAYER.dash.cd * cdMul : 0; } }
  if (input.dash && d.charges > 0 && d.t <= 0) {
    // The stick/WASD vector decides the way, relative to the camera. In the air (or looking well up) forward means where you LOOK,
    // in 3D: W + eyes up climbs, W + eyes down dives, A / D stay level. On the ground it is horizontal. No input = camera forward.
    const cp = Math.cos(p.pitch), sp = Math.sin(p.pitch), [mx, my] = input.move, ml = Math.hypot(mx, my);
    let fx, fz, fy;
    if (ml > 0.2) { const s0 = Math.sin(p.yaw), c0 = Math.cos(p.yaw), ux = mx / ml, uy = my / ml; const fly = !p.onGround || (uy > 0.5 && p.pitch > 0.6), k = fly ? cp : 1; fx = ux * c0 - uy * s0 * k; fz = -ux * s0 - uy * c0 * k; fy = fly ? uy * sp : 0; }
    else { fx = -Math.sin(p.yaw) * cp; fz = -Math.cos(p.yaw) * cp; fy = sp; }
    if (p.onGround && fy < 0) { const L = Math.hypot(fx, fz) || 1; fx /= L; fz /= L; fy = 0; }
    d.dx = fx; d.dz = fz; d.dy = fy; d.t = PLAYER.dash.time; d.iframes = PLAYER.dash.iframes;
    if (d.charges === d.max) d.cd = PLAYER.dash.cd * cdMul;
    d.charges--; p.fovKick = PLAYER.dash.fovKick; p.dashStarted = true; d.id = (d.id ?? 0) + 1;
  }
  d.iframes = Math.max(0, d.iframes - dt);
  p.breathT = Math.max(0, (p.breathT ?? 0) - dt);   // just out of a dash: the crowd gives way (mobs.js)

  // --- desired velocity from stick (relative to yaw)
  const speed = PLAYER.moveSpeed * (1 + (stats.movePct ?? 0));
  const [mx, my] = input.move, s = Math.sin(p.yaw), c = Math.cos(p.yaw);
  const wx = (mx * c - my * s) * speed, wz = (-mx * s - my * c) * speed;

  const air = p.air;   // VICTORIA's flight (ascent.js): steered by the look; then straight down
  if (air) { air.t += dt; p.onGround = false; p.jumpBuf = 0; }
  if (air && (air.mode === 'drop' || d.t <= 0)) {
    if (air.mode === 'drop') { d.t = 0; const k = Math.exp(-4 * dt); p.vx *= k; p.vz *= k; p.vy = -FLIGHT.drop * Math.min(1, 0.25 + air.t * 5); }
    else {
      const cp = Math.cos(p.pitch), sp = Math.sin(p.pitch), V = FLIGHT.speed * (1 + 0.5 * (stats.movePct ?? 0)), g = groundAt(world, p.x, p.z, PLAYER.radius, p.y), k = 1 - Math.exp(-5.5 * dt), room = Math.min(1, Math.max(0, (g + FLIGHT.top - p.y) / 1.5));
      let ty = my * sp * V + (input.jumpHeld ? 5 : 0) + Math.sin(air.t * 2.6) * 0.35; if (air.t < FLIGHT.rise) ty = Math.max(ty, FLIGHT.lift); if (ty > 0) ty *= room;
      p.vx += ((mx * c - my * s * cp) * V - p.vx) * k; p.vz += ((-mx * s - my * c * cp) * V - p.vz) * k; p.vy += (ty - p.vy) * (1 - Math.exp(-(air.t < FLIGHT.rise ? 14 : 5.5) * dt)); if (p.y < g + 0.6 && p.vy < 0) p.vy = Math.max(p.vy, (g + 0.6 - p.y) * 4);
    }
  } else if (d.t > 0) {
    const v = PLAYER.dash.dist / PLAYER.dash.time;
    p.vx = d.dx * v; p.vz = d.dz * v; p.vy = d.dy * v; d.t -= dt;
    if (d.t <= 0) { p.breathT = 0.5; p.vx = d.dx * speed * 1.25; p.vz = d.dz * speed * 1.25; p.vy = d.dy > 0 ? d.dy * PLAYER.jumpVel * 0.9 : 0; }   // carry momentum out
  } else {
    const acc = p.onGround ? ACC_GROUND : ACC_AIR;
    p.vx += clampMag(wx - p.vx, acc * dt); p.vz += clampMag(wz - p.vz, acc * dt);
    if (p.onGround && Math.hypot(mx, my) < 0.05) { const f = Math.max(0, 1 - FRICTION * dt); p.vx *= f; p.vz *= f; }
  }

  // --- jump (buffer + coyote + extra air jumps)
  p.jumpBuf = input.jump ? 0.12 : Math.max(0, p.jumpBuf - dt);
  if (air) p.jumpBuf = 0;
  p.coyote = p.onGround ? 0.1 : Math.max(0, p.coyote - dt);
  if (p.jumpBuf > 0) {
    if (p.coyote > 0) { p.vy = PLAYER.jumpVel; p.coyote = 0; p.jumpBuf = 0; p.onGround = false; }
    else if (p.airJumps < (stats.extraJumps ?? 0)) { p.vy = PLAYER.jumpVel * 0.9; p.airJumps++; p.jumpBuf = 0; }
  }
  if (d.t <= 0 && !air) p.vy -= PLAYER.gravity * dt * (p.vy < 0 ? 1.25 : (input.jumpHeld ? 1 : 1.6)); // short hop on release

  // --- integrate with substeps (dash is fast)
  const steps = Math.max(1, Math.ceil(Math.hypot(p.vx, p.vz, air ? p.vy : 0) * dt / 0.3));
  const h = dt / steps, wasGround = p.onGround, fallV = p.vy;
  for (let i = 0; i < steps; i++) {
    p.x += p.vx * h; p.z += p.vz * h; p.y += p.vy * h;
    resolve(world, p, PLAYER.radius, HEIGHT);
    const g = groundAt(world, p.x, p.z, PLAYER.radius, p.y);
    if (p.y <= g + 1e-4 && p.vy <= 0) {
      // smooth step-up on stairs instead of a hard snap
      p.y = g; p.vy = 0; p.onGround = true; p.airJumps = 0;
    } else if (p.y > g + 0.05) p.onGround = false;
  }
  p.landedV = p.onGround && !wasGround ? fallV : 0;
  if (p.onGround && !wasGround && fallV < -6) p.landKick = Math.min(0.12, -fallV * 0.012);

  p.speedNow = Math.hypot(p.vx, p.vz);
  p.fovKick += (0 - p.fovKick) * Math.min(1, dt * 7);
  p.landKick += (0 - p.landKick) * Math.min(1, dt * 10);
  if (p.onGround) p.bobT += dt * p.speedNow * 1.35;
}

function clampMag(v, m) { return Math.max(-m, Math.min(m, v)); }
