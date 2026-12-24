// Boss brains. One boss alive at a time; it lives in the mob pool (mobs.spawnCustom) so every player weapon,
// proc, DoT, aim assist and damage number works on it unchanged. Multi-part bosses (Choir heads, Wyrm body)
// are extra pool entities with `linkTo` = master (shared HP).
// Every attack is telegraphed through hazards.js.
// Phase 2 (PHASE2): at half health the boss stops, untouchable, and gathers blood (`turn` s), bursts, then opens with its signature move.
// After that: faster, harder, most moves double up, attacks chain, `rage` moves join the bag, walkers leave burning blood behind.
import { bossArmor, hideLeft, strip, armorNow } from '../combat/armor.js';
import { BOSSES } from '../data/bosses.js';
import { BELL, ARMOR } from '../data/balance.js';
import { omenK } from '../progression/omens.js';
import { mobHpMul, mobDmgMul } from '../progression/difficulty.js';
import { groundAt, resolve } from '../world/collision.js';
import { addRing, addLine, addShock, addSweep, addProj, addPool } from './hazards.js';
import { WALK_CAST, aimAt, mindOf, press, rollLead, slip, watch } from './bossMind.js';
import { signatureMoves } from './bossMoves.js';
import { NEW_CFG, NEW_HEAVY, newMoves } from './newBosses.js';

// hit capsule + locomotion per boss (heights match the models in bossMeshesA/B)
export const BOSS_CFG = {
  bishop:     { height: 4.5, radius: 1.2, loco: 'float', hover: 1.0, speed: 3.0, keep: [11, 22], moves: ['lanceMarch', 'holyBeams', 'orbs', 'requiem', 'halo'], rage: ['bloodCage', 'thorns'], sig: 'requiem' },
  matriarch:  { height: 4.5, radius: 2.3, loco: 'walk', speed: 5.2, keep: [3.6, 5], moves: ['leapSlam', 'brood', 'swipe', 'gravebloom', 'cleave'], rage: ['thorns', 'crescents'], sig: 'gravebloom' },
  penitent:   { height: 5.6, radius: 1.7, loco: 'walk', speed: 2.4, keep: [0, 5], moves: ['shockwave', 'eyeLaser', 'stomp', 'chainWell', 'furnace'], rage: ['bloodWheel', 'lanceMarch'], sig: 'furnace' },
  bellwarden: { height: 4.0, radius: 1.1, loco: 'walk', speed: 4.6, keep: [0, 4], moves: ['glaiveDash', 'boomerang', 'swipe', 'bellDrop', 'crossCut', 'crescents'], rage: ['bloodCage', 'bloodWheel'], sig: 'bellDrop' },
  moths:      { height: 3.8, radius: 1.4, loco: 'fly', hover: 6.5, speed: 5.0, keep: [12, 24], moves: ['mothSwarm', 'darkPatches', 'dive', 'spiral', 'canon'], rage: ['bloodCage', 'lanceMarch'], sig: 'spiral' },
  choir:      { height: 2.6, radius: 1.4, loco: 'heads', hover: 4.0, speed: 3.0, keep: [10, 20], moves: ['crossBeams', 'harmony', 'orbs', 'canon', 'requiem'], rage: ['lanceMarch', 'thorns'], sig: 'canon' },
  wyrm:       { height: 3.0, radius: 1.6, loco: 'wyrm', speed: 9.0, keep: [0, 0], moves: ['burrow', 'arcLeap', 'garden', 'coil'], rage: ['thorns', 'crescents'], sig: 'garden' },
  // The Iron Stalker: a six-legged clockwork scorpion (Fab "Iron Stalker", clips authored in tools/blender/stalker_anim.py)
  stalker:    { height: 4.2, radius: 2.0, loco: 'walk', speed: 5.0, keep: [0, 7], moves: ['tailSting', 'swipe', 'leapSlam', 'glaiveDash', 'shockwave', 'mortar', 'cleave'], rage: ['crescents', 'bloodWheel'], sig: 'mortar' },
  verdigris:  { height: 3.9, radius: 1.1, loco: 'walk', speed: 3.2, keep: [9, 18], moves: ['flasks', 'poisonPools', 'orbs', 'gasLanes', 'gravebloom'], rage: ['bloodCage', 'thorns'], sig: 'gasLanes' },
  unlit:      { height: 4.8, radius: 1.1, loco: 'walk', speed: 4.2, keep: [0, 4], moves: ['douse', 'teleportStrike', 'swipe', 'voidWell', 'umbral'], rage: ['crescents', 'bloodCage'], sig: 'umbral' },
  herald:     { height: 5.4, radius: 1.4, loco: 'float', hover: 1.4, speed: 3.6, keep: [9, 20],
    moves: ['holyBeams', 'leapSlam', 'shockwave', 'eyeLaser', 'boomerang', 'mothSwarm', 'flasks', 'teleportStrike', 'requiem', 'bellDrop', 'canon', 'voidWell', 'cleave'], rage: ['bloodCage', 'thorns', 'bloodWheel', 'lanceMarch'], sig: 'requiem' },
  ...NEW_CFG,
};
const WYRM_SEGMENTS = 9, SEG_GAP = 2.4, SCALE = 1.25;   // SCALE = BOSS_SCALE in bossRender

// Moves that own the arena: in a pack only one boss at a time may use one
export const HEAVY = new Set(['requiem', 'canon', 'halo', 'harmony', 'chainWell', 'voidWell', 'bellDrop', 'furnace', 'umbral', 'thorns', 'lanceMarch', 'bloodCage', 'bloodWheel', ...NEW_HEAVY]);
export const PHASE2 = { at: 0.5, turn: 2.6, dmg: 1.2, packDmg: 1.08, speed: 1.3, cd: 0.52, chain: 0.4, blood: 1.3 };
const CD = [1.5, 1.1];   // rest between attacks: base + random
// Fortitude: a bucket of 5% refilling maxHp/minT per s (+ a half-rate overflow bucket): a fight lasts ≥ ~minT/1.5 s however hard you hit.
// The hide holds it shut: with all armour torn off it refills (1 + bare) times faster. A boss of a pack is melted sooner, there are others behind it.
export const BOSS_FORT = { minT: { vigil: 75, requiem: 160, damnation: 235, perdition: 290, grave: 340 }, cap: 0.05, bare: 0.6, pack: { 1: 1, 2: 0.7, 4: 0.55, 6: 0.48, 8: 0.42 } };
export function refillFort(m, dt, run, n = 1) {
  const cap = m.fortCap = m.maxHp * BOSS_FORT.cap, per = m.maxHp / ((BOSS_FORT.minT[run.difficulty] ?? 160) * (BOSS_FORT.pack[n] ?? 0.42)) * (1 + BOSS_FORT.bare * (1 - hideLeft(m))) * dt;
  m.fort = Math.min(cap, (m.fort ?? cap) + per); m.fort2 = Math.min(cap * 0.6, (m.fort2 ?? cap * 0.6) + per * 0.5);
}

// Every Bell boss is tougher than the one before it: a Grand boss (×2 HP) used to be followed by a weaker ordinary one.
export const BOSS_STEP = 1.12;
export function bossHpAfter(run, hp) { const v = Math.max(hp, (run.bossPeak ?? 0) * BOSS_STEP); run.bossPeak = v; return v; }
export function bossForIndex(i) { const b = BOSSES[i % BOSSES.length]; return { ...b, loop: Math.floor(i / BOSSES.length) }; }

// ctx: { run, rng, player, world, mobs, hazards, half, spawnMob(type,x,z,opts), fx, setDark(k), eclipse }
export function spawnBoss(ctx, index, x, z) {
  const { run, mobs } = ctx, def = bossForIndex(index), cfg = BOSS_CFG[def.id];
  const lvl = run.mobLevel, loopMul = 1 + 0.6 * def.loop;
  const maxHp = BELL.bossHpBase * BELL.bossHpMul * mobHpMul(lvl) * loopMul * 1.4 ** (ctx.eclipse ?? 0) * (ctx.hpMul ?? 1);
  const y = groundAt(ctx.world, x, z, cfg.radius, 30);
  const m = mobs.spawnCustom({ boss: true, bossId: def.id, x, y, z, maxHp, dmg: 26 * mobDmgMul(lvl) * omenK(run, 'bossDmg') * (1 + 0.25 * def.loop), radius: cfg.radius * SCALE, height: cfg.height * SCALE,
    cost: 600 * (1 + def.loop), speed: cfg.speed, invuln: true, arm: bossArmor(run) });
  const b = { def, cfg, m, parts: [], t: 0, cd: 2.2, move: null, mt: 0, mv: {}, phase: 1, intro: 1.6, cx: x, cz: z, trail: [], darkT: 0, glaiveOut: false, last: '' };
  if (def.id === 'choir') for (let i = 1; i < 3; i++) b.parts.push(mobs.spawnCustom({ boss: true, part: true, bossId: 'choir', linkTo: m, maxHp: 1, hp: 1, radius: cfg.radius * SCALE, height: cfg.height * SCALE, x, y, z, headIndex: i, variant: i }));
  if (def.id === 'wyrm') for (let i = 0; i < WYRM_SEGMENTS; i++) b.parts.push(mobs.spawnCustom({ boss: true, part: true, bossId: 'wyrm', linkTo: m, maxHp: 1, hp: 1, radius: 1.15 * SCALE, height: 2.3 * SCALE, x, y, z, segIndex: i }));
  m.headIndex = 0;
  if (cfg.loco === 'wyrm') { b.hd = angTo(x, z, ctx.player.x, ctx.player.z); m.yaw = b.hd; b.g0 = y; for (let i = 0; i < 90; i++) b.trail.push({ x, y: y - 5 - i * 0.3, z, g: y }); m.y = y - 5; }   // it comes out of the floor
  return b;
}

const angTo = (ax, az, bx, bz) => Math.atan2(bx - ax, bz - az);
const clampArena = (b, ctx, p) => { const H = ctx.half - 4; p.x = Math.max(-H, Math.min(H, p.x)); p.z = Math.max(-H, Math.min(H, p.z)); };

// No boss walks, floats, flies, leaps or strikes through stone. Whatever moved it this step, the last word belongs to the walls (only the Wyrm under the floor is free).
export const wallR = (m) => Math.min(m.radius * 0.95, 2.2);
function barrier(b, ctx) {
  const { m, cfg } = b; if (!ctx.world) return;
  if (cfg.loco === 'wyrm') { if (!m.hidden && m.y > ground(ctx, m.x, m.z) - 1) hold(ctx, m, 1.6); return; }
  if (cfg.loco === 'heads') { const c = { x: b.cx, y: m.y, z: b.cz, height: 1 }; hold(ctx, c, 1); b.cx = c.x; b.cz = c.z; for (const e of b.parts) if (e.active && e.state !== 'dead') hold(ctx, e, wallR(e)); }
  hold(ctx, m, wallR(m));
}
function hold(ctx, e, r) { const p = { x: e.x, y: e.y, z: e.z }; resolve(ctx.world, p, r, Math.max(2, (e.height ?? 2) * 0.8)); if (Number.isFinite(p.x + p.z)) { e.x = p.x; e.z = p.z; } }

export function tickBoss(b, dt, ctx) { const r = think(b, dt, ctx); if (r === 'alive') barrier(b, ctx); return r; }
function think(b, dt, ctx0) {
  const real = ctx0.player, ctx = b.see ??= Object.create(ctx0, { player: { value: real, writable: true } }); ctx.player = real;
  const { m, cfg } = b, P = ctx.player, h = ctx.hazards;
  if (m.state === 'dead' || !m.active) { for (const p of b.parts) if (p.active && p.state !== 'dead') ctx.mobs.kill(p); return 'dead'; }
  b.t += dt;
  if (b.intro > 0) { b.intro -= dt; if (b.intro <= 0) m.invuln = false; if (cfg.loco === 'wyrm') { emerge(b, ctx, dt); syncParts(b, ctx, dt); return 'alive'; } }
  refillFort(m, dt, ctx.run, b.n);
  if (b.phase === 1) { m.gate = m.maxHp * PHASE2.at; if (m.hp <= m.gate + 1e-6) turnRed(b, ctx, h); }
  if (b.turn > 0) {   // gathering blood: stands still and cannot be hurt
    if ((b.turn -= dt) <= 0) { m.invuln = false; if (!(b.n > 1)) addShock(h, m.x, ground(ctx, m.x, m.z), m.z, 30, 13, m.dmg * 0.8, { color: 0xff1c2c }); }
    if (cfg.loco === 'float' || cfg.loco === 'fly') m.y += (ground(ctx, m.x, m.z) + cfg.hover + 1.2 - m.y) * Math.min(1, dt * 2); else if (cfg.loco !== 'heads') m.y = ground(ctx, m.x, m.z);
    syncParts(b, ctx, dt); return 'alive';
  }
  if (b.phase === 2 && (cfg.loco === 'walk' || cfg.loco === 'wyrm') && !m.hidden && (b.bloodT = (b.bloodT ?? 0) - dt) <= 0) {
    b.bloodT = PHASE2.blood * (b.n > 1 ? 2 : 1); addPool(h, m.x, ground(ctx, m.x, m.z), m.z, 1.7, 4, m.dmg * 0.3, { color: 0xc00a18 });
  }
  if (b.darkT > 0) { b.darkT -= dt; ctx.setDark?.(b.darkT > 0 ? 1 : 0); }

  // ---- locomotion (only when no move is controlling the body)
  const dx = P.x - m.x, dz = P.z - m.z, dist = Math.hypot(dx, dz) || 1e-6;
  const aim = watch(b, ctx, dt), cast = b.move && WALK_CAST.has(b.move) && !b.mv.noFace;   // `aim` is what the moves see as the player
  if (!b.move || b.mv.free || cast) { slip(b, ctx); locomote(b, ctx, dt, dx / dist, dz / dist, dist, cast && !b.mv.free ? mindOf(ctx).walk[b.phase === 2 ? 1 : 0] * (b.n > 1 ? 0.6 : 1) : 1); }
  press(b, ctx, dt, h, dist, ground);
  if (!b.mv.noFace && !(cfg.loco === 'wyrm' && (!b.move || b.mv.free))) m.yaw = turn(m.yaw, angTo(m.x, m.z, P.x, P.z), dt * 3);

  // ---- move scheduler
  if (!b.move && b.intro <= 0 && (b.cd -= dt) <= 0 && ctx.busy?.(b)) b.cd = 0.3 + ctx.rng.next() * 0.4;   // enough of them are striking already
  if (!b.move && b.intro <= 0 && b.cd <= 0) {
    // shuffle bag: every move shows up once per cycle (no 4× the same attack), melee swipe only when close
    if (!b.bag?.length) { b.bag = b.phase === 2 ? [...cfg.moves, ...cfg.rage] : [...cfg.moves]; for (let i = b.bag.length - 1; i > 0; i--) { const j = Math.floor(ctx.rng.next() * (i + 1)); [b.bag[i], b.bag[j]] = [b.bag[j], b.bag[i]]; } if (b.bag[b.bag.length - 1] === b.last) b.bag.unshift(b.bag.pop()); }
    let k = b.bag.pop();
    if (k === 'swipe' && dist > cfg.radius + 5) { k = b.bag.pop() ?? cfg.moves.find((x) => x !== 'swipe'); }
    if (HEAVY.has(k) && ctx.crowded?.(b)) k = cfg.moves.find((x) => !HEAVY.has(x) && x !== b.last && (x !== 'swipe' || dist < cfg.radius + 5)) ?? cfg.moves[0];
    else if (b.next) { b.bag.unshift(k); k = b.next; b.next = null; }
    b.move = k; b.last = k; b.mt = 0; b.mv = {}; rollLead(b, ctx); aimAt(b, ctx);
  }
  if (b.move) {
    b.mt += dt;
    ctx.player = aim; const over = MOVES[b.move](b, ctx, dt, h); ctx.player = real;
    if (over) { b.move = null; b.mv = {}; const red = b.phase === 2, chain = red && !b.chained && !(b.n > 1) && ctx.rng.next() < PHASE2.chain; b.chained = chain;
      b.cd = chain ? 0.25 : (CD[0] + ctx.rng.next() * CD[1]) * (red ? PHASE2.cd : 1) * (b.def.loop ? 0.85 : 1) * (b.pace ?? 1); }
  }
  syncParts(b, ctx, dt);
  return 'alive';
}

// Half health: whatever it was doing stops, it gathers blood, and the second phase begins.
function turnRed(b, ctx, h) {
  strip(b.m, Math.max(0, armorNow(b.m)) * ARMOR.phase2);   // the hide splits as it turns
  const { m, cfg } = b, pack = b.n > 1;
  b.phase = 2; m.gate = null; m.hp = Math.max(m.hp, 1); b.turn = PHASE2.turn; m.invuln = true; m.hidden = false; b.glaiveOut = false;
  b.move = null; b.mv = {}; b.mt = 0; b.bag = null; b.cd = 0.5; b.next = cfg.sig; m.vx = m.vz = 0;
  m.dmg *= pack ? PHASE2.packDmg : PHASE2.dmg; b.quick = PHASE2.speed;
  addRing(h, cfg.loco === 'heads' ? b.cx : m.x, ground(ctx, m.x, m.z), cfg.loco === 'heads' ? b.cz : m.z, pack ? 7 : 11, PHASE2.turn - 0.05, m.dmg * 1.2, { color: 0xff1c2c, vis: 'bone' });
}

function turn(a, target, k) { let d = target - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * Math.min(1, k); }

function locomote(b, ctx, dt, nx, nz, dist, k = 1) {
  const { m } = b, cfg = b.quick || k !== 1 || b.burst > 0 ? { ...b.cfg, speed: b.cfg.speed * (b.quick ?? 1) * k * (b.burst > 0 ? 2.1 : 1) } : b.cfg, [kmin, kmax] = cfg.loco !== 'wyrm' && ctx.waits?.(b) ? [Math.max(14, cfg.keep[0]), Math.max(21, cfg.keep[1])] : cfg.keep;   // a crowd of bosses: two press you, the rest hold a ring and wait
  const radial = dist < kmin ? -1 : dist > kmax ? 1 : 0, strafe = Math.sin(b.t * 0.6) * 0.6;
  let vx = (nx * radial - nz * strafe) * cfg.speed, vz = (nz * radial + nx * strafe) * cfg.speed;
  if (b.slipK > 0) { b.slipK -= dt; const q = Math.max(9, cfg.speed * 2.4) * b.slipS; vx = -nz * q; vz = nx * q; }
  if (cfg.loco === 'wyrm') {   // it cannot step sideways: it steers, weaves on the way in and circles you when it is close
    const near = 1 - Math.min(1, Math.max(0, (dist - 7) / 7)), side = (b.side ??= ctx.rng.next() < 0.5 ? -1 : 1), want = Math.atan2(nx, nz) + Math.sin(b.t * 1.4) * 0.55 * (1 - near) + side * near * 1.45;
    const d = Math.atan2(Math.sin(want - b.hd), Math.cos(want - b.hd)), rate = 2.3 * (b.quick ?? 1) * dt; b.hd += Math.max(-rate, Math.min(rate, d)); m.yaw = b.hd;
    vx = Math.sin(b.hd) * cfg.speed * 0.75; vz = Math.cos(b.hd) * cfg.speed * 0.75;
  }
  if (cfg.loco === 'heads') { b.cx += (nx * radial - nz * strafe) * cfg.speed * dt; b.cz += (nz * radial + nx * strafe) * cfg.speed * dt; const p = { x: b.cx, z: b.cz }; clampArena(b, ctx, p); b.cx = p.x; b.cz = p.z; return; }
  if (b.around > 0 && cfg.loco !== 'wyrm') { b.around -= dt; vx = -nz * b.side * cfg.speed + nx * cfg.speed * 0.25; vz = nx * b.side * cfg.speed + nz * cfg.speed * 0.25; }   // a pillar in the way: go round it
  const p = { x: m.x + vx * dt, y: m.y, z: m.z + vz * dt }, fx = p.x, fz = p.z;
  resolve(ctx.world, p, cfg.loco === 'wyrm' ? 1.6 : wallR(m), Math.max(2, m.height * 0.8));
  if (cfg.loco !== 'wyrm' && Math.hypot(p.x - fx, p.z - fz) > Math.hypot(vx, vz) * dt * 0.5) { if (!(b.around > 0)) { const s = (p.x - fx) * -nz + (p.z - fz) * nx; b.side = b.around != null && ctx.rng.next() < 0.3 ? -(b.side ?? 1) : s < 0 ? -1 : 1; } b.around = 0.7; }
  clampArena(b, ctx, p);
  if (cfg.loco === 'wyrm' && Math.hypot(p.x - m.x, p.z - m.z) < cfg.speed * 0.3 * dt) { b.side = -(b.side ?? 1); b.hd += b.side * 3 * dt; }   // nose against a wall: turn away
  if (b.n > 1 && cfg.loco !== 'heads') for (const o of ctx.others?.(b) ?? []) { const ox = p.x - o.m.x, oz = p.z - o.m.z, D = Math.hypot(ox, oz) || 0.01, R = (m.radius + o.m.radius) * 1.35 + 0.6; if (D < R) { const k = Math.min(R - D, 5 * dt) / D; p.x += ox * k; p.z += oz * k; } }   // shoulder to shoulder, not inside each other
  m.x = p.x; m.z = p.z;
  const g = groundAt(ctx.world, m.x, m.z, Math.min(m.radius, 1.2), m.y + 1);
  if (cfg.loco === 'float') m.y += (g + cfg.hover + Math.sin(b.t * 1.3) * 0.35 - m.y) * Math.min(1, dt * 3);
  else if (cfg.loco === 'fly') m.y += (g + cfg.hover + Math.sin(b.t * 2.1) * 0.6 - m.y) * Math.min(1, dt * 2);
  else m.y = g;
}

// Choir heads orbit their centre; Wyrm segments follow the head's trail.
function syncParts(b, ctx, dt) {
  const { m } = b;
  if (b.cfg.loco === 'heads') {
    const spin = b.mv.headSpin ?? (b.t * 0.5), R = b.mv.headR ?? 4.2, g = groundAt(ctx.world, b.cx, b.cz, 1, 20);
    [m, ...b.parts].forEach((e, i) => {
      if (b.mv.headPos?.[i]) { const q = b.mv.headPos[i]; e.x += (q.x - e.x) * Math.min(1, dt * 4); e.z += (q.z - e.z) * Math.min(1, dt * 4); }
      else { const a = spin + i * 2.094; e.x = b.cx + Math.sin(a) * R; e.z = b.cz + Math.cos(a) * R; }
      e.y = g + b.cfg.hover + Math.sin(b.t * 1.7 + i * 2) * 0.4;
      e.yaw = angTo(e.x, e.z, ctx.player.x, ctx.player.z); e.hidden = false;
    });
  }
  if (b.cfg.loco === 'wyrm') {
    const T0 = b.trail[1], g = ground(ctx, m.x, m.z), now = { x: m.x, y: m.y, z: m.z, g };   // the trail grows by distance, not by time: a resting wyrm keeps its length
    if (T0 && Math.hypot(m.x - T0.x, m.y - T0.y, m.z - T0.z) < 0.12) b.trail[0] = now; else b.trail.unshift(now); if (b.trail.length > 420) b.trail.length = 420;
    let acc = 0, ti = 0;
    for (let i = 0; i < b.parts.length; i++) {
      const want = SEG_GAP * (i + 1);
      while (ti < b.trail.length - 1 && acc < want) { acc += Math.hypot(b.trail[ti + 1].x - b.trail[ti].x, b.trail[ti + 1].y - b.trail[ti].y, b.trail[ti + 1].z - b.trail[ti].z); ti++; }
      const q = b.trail[ti] ?? m, s = b.parts[i], nq = b.trail[Math.max(0, ti - 1)] ?? m;
      s.x = q.x; s.y = q.y; s.z = q.z; s.yaw = angTo(q.x, q.z, nq.x, nq.z); s.hidden = q.y < (q.g ?? 0) - 2.2;
    }
  }
}

// ---- helpers used by moves
const ground = (ctx, x, z) => groundAt(ctx.world, x, z, 0.5, 30);
function lane(ctx, h, ox, oy, oz, ang, len, width, delay, dmg, color) {
  addLine(h, ox, oy, oz, ox + Math.sin(ang) * len, 1.0, oz + Math.cos(ang) * len, width, delay, dmg, { color });
}
function spawnAround(ctx, type, cx, cz, n, r, opts = {}) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + ctx.rng.next() * 0.3, x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r;
    if (Math.abs(x) < ctx.half - 3 && Math.abs(z) < ctx.half - 3) ctx.spawnMob(type, x, z, opts);
  }
}
function dash(b, ctx, dt, mv, speed) {   // straight dash toward mv.tx,mv.tz (used by glaiveDash / dive)
  const { m } = b, dx = mv.tx - m.x, dz = mv.tz - m.z, d = Math.hypot(dx, dz);
  if (d < 0.5) return true;
  const s = Math.min(d, speed * dt), p = { x: m.x + dx / d * s, y: m.y, z: m.z + dz / d * s };
  resolve(ctx.world, p, wallR(m), 2); clampArena(b, ctx, p); const got = Math.hypot(p.x - m.x, p.z - m.z); m.x = p.x; m.z = p.z; if (got < s * 0.3 && (mv.jam = (mv.jam ?? 0) + dt) > 0.15) { mv.jam = 0; return true; }   // it ran into stone: the rush ends there
  m.y += ((mv.ty ?? ground(ctx, m.x, m.z)) - m.y) * Math.min(1, dt * 8);
  ctx.fx?.emit(m.x, m.y + 1.5, m.z, 0, 0, 0, 1.2, 0xffffff, 0.2, { a: 0.4 });
  return false;
}
const lerp = (a, b, k) => a + (b - a) * k;
// The wyrm arrives: a mound swells, then it breaks the floor and comes down in front of the hole
function emerge(b, ctx) {
  const { m } = b, k = 1 - Math.max(0, b.intro) / 1.6; if (k < 0.3) { m.hidden = true; return; }
  const q = (k - 0.3) / 0.7, p = { x: m.x, z: m.z }; b.ox ??= m.x; b.oz ??= m.z; p.x = b.ox + Math.sin(b.hd) * q * q * 7; p.z = b.oz + Math.cos(b.hd) * q * q * 7; p.y = ground(ctx, p.x, p.z); resolve(ctx.world, p, 1.6, 2); clampArena(b, ctx, p); m.x = p.x; m.z = p.z;
  const g = ground(ctx, m.x, m.z); m.y = q >= 1 ? g : g - 5 * (1 - q) ** 2 + Math.sin(Math.min(1, q * 1.02) * Math.PI) * 5.5; m.hidden = m.y < g - 2;
}

// Each move: (b, ctx, dt, h) → true when finished. b.mt = time in move, b.mv = scratch.
const MOVES = {
  swipe(b, ctx, dt, h) {
    const { m } = b, mv = b.mv;
    if (!mv.set) { mv.set = 1; addRing(h, m.x, m.y, m.z, m.radius + Math.max(2.6, m.height * 0.5), 0.75, m.dmg); }
    return b.mt > 1.1;
  },
  stomp(b, ctx, dt, h) {
    const { m } = b, mv = b.mv;
    if (!mv.set) { mv.set = 1; addRing(h, m.x, m.y, m.z, 8, 1.0, m.dmg * 1.2, { jumpable: true }); if (b.phase === 2) addShock(h, m.x, m.y, m.z, 22, 10, m.dmg * 0.8); }
    return b.mt > 1.4;
  },
  holyBeams(b, ctx, dt, h) {
    const P = ctx.player, mv = b.mv, n = b.phase === 2 ? 6 : 4;
    mv.n = mv.n ?? 0;
    while (mv.n < n && b.mt > mv.n * 0.28) {
      const a = ctx.rng.next() * Math.PI, off = (ctx.rng.next() - 0.5) * 3, cx = P.x + Math.cos(a) * off, cz = P.z - Math.sin(a) * off;
      addLine(h, cx - Math.sin(a) * 30, 1.0, cz - Math.cos(a) * 30, cx + Math.sin(a) * 30, 1.0, cz + Math.cos(a) * 30, 1.2, 1.25, b.m.dmg, { color: 0xffe9a0 });
      mv.n++;
    }
    return b.mt > n * 0.28 + 1.4;
  },
  orbs(b, ctx, dt, h) {
    const { m } = b, mv = b.mv, n = b.phase === 2 ? 7 : 5;
    mv.n = mv.n ?? 0;
    const src = b.cfg.loco === 'heads' ? [m, ...b.parts] : [m];
    while (mv.n < n && b.mt > mv.n * 0.15) {
      const s = src[mv.n % src.length], a = ctx.rng.next() * 6.283;
      addProj(h, { kind: 'orb', x: s.x, y: s.y + s.height * 0.7, z: s.z, vx: Math.sin(a) * 4, vy: 4, vz: Math.cos(a) * 4, homing: 1.1, r: 0.55, life: 6, hp: 1, dmg: m.dmg * 0.45, color: 0xffd27a });
      mv.n++;
    }
    return b.mt > n * 0.15 + 0.6;
  },
  leapSlam(b, ctx, dt, h) {
    const { m } = b, mv = b.mv, P = ctx.player;
    if (!mv.set) { mv.set = 1; mv.free = false; mv.sx = m.x; mv.sz = m.z; mv.sy = m.y; mv.tx = P.x; mv.tz = P.z; mv.ty = ground(ctx, P.x, P.z); addRing(h, mv.tx, mv.ty, mv.tz, 6, 1.5, m.dmg * 1.3, { jumpable: false }); }
    if (b.mt < 0.4) return false;   // crouch
    const k = Math.min(1, (b.mt - 0.4) / 1.1);
    m.x = lerp(mv.sx, mv.tx, k); m.z = lerp(mv.sz, mv.tz, k); m.y = lerp(mv.sy, mv.ty, k) + Math.sin(k * Math.PI) * 9;
    if (k >= 1 && !mv.landed) { mv.landed = 1; if (b.phase === 2) addShock(h, m.x, m.y, m.z, 18, 11, m.dmg * 0.7); }
    return b.mt > 1.9;
  },
  // Iron Stalker: the tail whips over its head and spears the ground along a line toward you (phase 2: a fan of three)
  tailSting(b, ctx, dt, h) {
    const { m } = b, mv = b.mv, P = ctx.player;
    if (!mv.set) {
      mv.set = 1; mv.noFace = true; const a = angTo(m.x, m.z, P.x, P.z); m.yaw = a;
      const fan = b.phase === 2 ? [-0.32, 0, 0.32] : [0];
      for (const d of fan) lane(ctx, h, m.x + Math.sin(a + d) * 2, m.y, m.z + Math.cos(a + d) * 2, a + d, 15, 1.6, 0.72, m.dmg * 1.25, 0xff5a2a);
    }
    if (b.mt > 0.75 && !mv.hit) { mv.hit = 1; const a = m.yaw, x = m.x + Math.sin(a) * 6, z = m.z + Math.cos(a) * 6; ctx.fx?.blast(x, m.y, z, 2.4, 0xff6a30); }
    return b.mt > 1.5;
  },
  brood(b, ctx) {
    if (!b.mv.set) { b.mv.set = 1; spawnAround(ctx, 'ghoul', b.m.x, b.m.z, b.phase === 2 ? 7 : 5, 4); ctx.fx?.blast(b.m.x, b.m.y, b.m.z, 4, 0x7dff8a); }
    return b.mt > 0.9;
  },
  shockwave(b, ctx, dt, h) {
    const { m } = b, mv = b.mv;
    if (b.mt > 0.9 && !mv.a) { mv.a = 1; addShock(h, m.x, m.y, m.z, 34, 12, m.dmg); ctx.fx?.blast(m.x, m.y, m.z, 5, 0xff7a30); }
    if (b.phase === 2 && b.mt > 1.6 && !mv.b) { mv.b = 1; addShock(h, m.x, m.y, m.z, 34, 14, m.dmg); }
    if (!mv.w) { mv.w = 1; addRing(h, m.x, ground(ctx, m.x, m.z), m.z, 4, 0.9, m.dmg * 0.5); }
    return b.mt > 2.0;
  },
  eyeLaser(b, ctx, dt, h) {
    const { m } = b, mv = b.mv, P = ctx.player;
    if (!mv.set) {
      mv.set = 1; mv.noFace = true; const a = angTo(m.x, m.z, P.x, P.z), dir = ctx.rng.next() < 0.5 ? 1 : -1, span = b.phase === 2 ? 1.5 : 1.0;
      addSweep(h, { yaw0: a - span * dir, yaw1: a + span * dir, len: 45, dur: 2.6, dmg: m.dmg * 0.7, beamY: 1.0, color: 0xff2a2a, org: 'eye:' + m.i,
        getOrigin: () => ({ x: m.x + Math.sin(m.yaw) * 0.8, y: m.y + m.height * 0.86, z: m.z + Math.cos(m.yaw) * 0.8 }) });
      mv.a0 = a - span * dir; mv.a1 = a + span * dir;
    }
    const k = Math.max(0, Math.min(1, (b.mt - 0.9) / 2.6)); m.yaw = mv.a0 + (mv.a1 - mv.a0) * k;
    return b.mt > 3.6;
  },
  glaiveDash(b, ctx, dt, h) {
    const { m } = b, mv = b.mv, P = ctx.player;
    if (!mv.set) {
      mv.set = 1; mv.noFace = true; const a = angTo(m.x, m.z, P.x, P.z), L = Math.min(26, Math.hypot(P.x - m.x, P.z - m.z) + 6);
      mv.tx = m.x + Math.sin(a) * L; mv.tz = m.z + Math.cos(a) * L; m.yaw = a;
      addLine(h, m.x, 1.0, m.z, mv.tx, 1.0, mv.tz, 1.7, 0.85, m.dmg * 1.2, { color: 0xffd35a });
    }
    if (b.mt > 0.85 && !mv.done) mv.done = dash(b, ctx, dt, mv, 60);
    if (mv.done && b.phase === 2 && !mv.second) { mv.second = 1; mv.done = false; mv.set = 0; b.mt = 0; return false; }
    return !!mv.done && b.mt > 1.2;
  },
  boomerang(b, ctx, dt, h) {
    const { m } = b, mv = b.mv, P = ctx.player;
    if (!mv.aim) { mv.aim = 1; const a = angTo(m.x, m.z, P.x, P.z); addLine(h, m.x, 1.0, m.z, m.x + Math.sin(a) * 30, 1.0, m.z + Math.cos(a) * 30, 0.01, 0.45, 0); }   // aim flash while the arm goes back
    if (!mv.set && b.mt > 0.45) {
      mv.set = 1; b.glaiveOut = true;
      const throws = b.phase === 2 || b.def.id === 'herald' ? [-0.35, 0.35] : [0];
      for (const off of throws) {
        const a = angTo(m.x, m.z, P.x, P.z) + off, L = Math.hypot(P.x - m.x, P.z - m.z) + 8;
        const ox = m.x, oz = m.z, tx = ox + Math.sin(a) * L, tz = oz + Math.cos(a) * L;
        addProj(h, { kind: 'glaive', x: ox, y: 1.3, z: oz, r: 1.3, pierce: true, life: 9, dmg: m.dmg * 0.8, color: 0xffd35a, spin: 14,
          boom: { ox, oz, tx, tz }, home: 'boss', getHome: () => m });
      }
    }
    if (b.mt > 2.75) b.glaiveOut = false;
    return b.mt > 3.05;
  },
  mothSwarm(b, ctx, dt, h) {
    const { m } = b, mv = b.mv, n = b.phase === 2 ? 10 : 7;
    mv.n = mv.n ?? 0;
    while (mv.n < n && b.mt > mv.n * 0.18) {
      const a = (mv.n / n) * 6.283;
      addProj(h, { kind: 'moth', x: m.x + Math.sin(a) * 2, y: m.y + 3, z: m.z + Math.cos(a) * 2, vx: Math.sin(a) * 5, vy: 1.5, vz: Math.cos(a) * 5, homing: 1.5, r: 0.45, life: 8, hp: 1, dmg: m.dmg * 0.4, color: 0xc9a0ff });
      mv.n++;
    }
    return b.mt > n * 0.18 + 0.5;
  },
  darkPatches(b, ctx, dt, h) {
    if (!b.mv.set) {
      b.mv.set = 1; const P = ctx.player, n = b.phase === 2 ? 6 : 4;
      for (let i = 0; i < n; i++) {
        const a = ctx.rng.next() * 6.283, r = i === 0 ? 0 : 3 + ctx.rng.next() * 6, x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r, y = ground(ctx, x, z), dmg = b.m.dmg;
        addRing(h, x, y, z, 3.2, 0.9, 0, { color: 0x6a2aa0, onBoom: () => addPool(h, x, y, z, 3.2, 8, dmg * 0.45, { slow: 0.8, color: 0x5a2a8a }) });
      }
    }
    return b.mt > 1.0;
  },
  dive(b, ctx, dt, h) {
    const { m } = b, mv = b.mv, P = ctx.player;
    if (!mv.set) { mv.set = 1; mv.noFace = true; const a = angTo(m.x, m.z, P.x, P.z), L = Math.hypot(P.x - m.x, P.z - m.z) + 6; mv.tx = m.x + Math.sin(a) * L; mv.tz = m.z + Math.cos(a) * L; mv.ty = 0.6; m.yaw = a;
      addLine(h, m.x, 1.0, m.z, mv.tx, 1.0, mv.tz, 2.4, 1.0, m.dmg * 1.1, { color: 0xc9a0ff }); }
    if (b.mt > 1.0 && !mv.done) mv.done = dash(b, ctx, dt, mv, 45);
    return !!mv.done && b.mt > 1.6;
  },
  crossBeams(b, ctx, dt, h) {
    const mv = b.mv, heads = [b.m, ...b.parts], P = ctx.player, rounds = b.phase === 2 ? 2 : 1;
    mv.n = mv.n ?? 0;
    while (mv.n < 3 * rounds && b.mt > mv.n * 0.4) {
      const s = heads[mv.n % 3], a = angTo(s.x, s.z, P.x, P.z);
      addLine(h, s.x, s.y + 1.2, s.z, s.x + Math.sin(a) * 45, 1.0, s.z + Math.cos(a) * 45, 1.1, 1.0, b.m.dmg * 0.8, { color: 0xfff3c0 });
      mv.n++;
    }
    return b.mt > 3 * rounds * 0.4 + 1.2;
  },
  harmony(b, ctx, dt, h) {
    const mv = b.mv;
    if (!mv.set) {
      mv.set = 1; mv.free = false; mv.headR = 2.2;
      const span = b.phase === 2 ? 3.6 : 2.4, dir = ctx.rng.next() < 0.5 ? 1 : -1;
      for (let i = 0; i < 3; i++) addSweep(h, { yaw0: i * 2.094, yaw1: i * 2.094 + span * dir, len: 34, dur: 4.0, warn: 1.1, dmg: b.m.dmg * 0.6, beamY: 1.0, color: 0xfff3c0, org: 'center:' + b.m.i,
        getOrigin: () => ({ x: b.cx, y: b.m.y + 1.2, z: b.cz }) });
    }
    mv.headSpin = b.t * 0.5;
    return b.mt > 5.3;
  },
  // Wyrm: arches, dives through the floor (the body pours in after the head), runs under it as a mound, breaks out where you stood
  burrow(b, ctx, dt, h) {
    const { m } = b, mv = b.mv, P = ctx.player, DIVE = 0.8, RUN = 1.9, OUT = 2.9, END = 4.0;
    mv.noFace = true;
    if (!mv.set) { mv.set = 1; b.hd = angTo(m.x, m.z, P.x, P.z); mv.sx = m.x; mv.sz = m.z; mv.sy = m.y; }
    const step = (d) => { const p = { x: m.x + Math.sin(b.hd) * d, z: m.z + Math.cos(b.hd) * d }; if (mv.out) { p.y = ground(ctx, p.x, p.z); resolve(ctx.world, p, 1.6, 2); } clampArena(b, ctx, p); m.x = p.x; m.z = p.z; }, g = ground(ctx, m.x, m.z);   // out in the open it goes round walls and pillars
    m.yaw = turn(m.yaw, b.hd, dt * 8);
    if (b.mt < DIVE) { const k = b.mt / DIVE; step(7 * dt); m.y = mv.sy + Math.sin(Math.min(1, k * 1.25) * Math.PI) * 2.6 - Math.max(0, k - 0.6) / 0.4 * 5.5; m.hidden = m.y < g - 2; return false; }
    // under the floor it never stops: it rushes in and circles its prey, so the whole body is dragged down after it
    const prowl = (x, z) => { const d = Math.hypot(x - m.x, z - m.z), to = angTo(m.x, m.z, x, z); b.hd = d > 5 ? to : to + 1.5 * Math.min(1, Math.max(-0.2, (5.6 - d) / 2.2)); step(24 * dt); m.y = lerp(m.y, ground(ctx, m.x, m.z) - 5.5, Math.min(1, dt * 8)); m.hidden = m.invuln = true; };
    if (b.mt < RUN) { prowl(P.x, P.z); return false; }
    if (!mv.ring) { mv.ring = 1; mv.tx = P.x; mv.tz = P.z; addRing(h, P.x, ground(ctx, P.x, P.z), P.z, 4.6, OUT - RUN, m.dmg * 1.3); }
    if (b.mt < OUT) { prowl(mv.tx, mv.tz); return false; }
    if (!mv.out) { mv.out = 1; m.x = mv.tx; m.z = mv.tz; b.hd = angTo(m.x, m.z, P.x, P.z) + (Math.hypot(P.x - m.x, P.z - m.z) < 2 ? ctx.rng.next() * 6.283 : 0); m.yaw = b.hd; }
    const k = Math.min(1, (b.mt - OUT) / (END - OUT)); step(k * 13 * dt); const q = ground(ctx, m.x, m.z);
    m.y = q - 4 * Math.max(0, 1 - k * 5) + Math.sin(k * Math.PI) * 8.5; m.hidden = m.y < q - 2; m.invuln = m.hidden;
    if (k < 1) return false;
    m.y = q; m.hidden = m.invuln = false; return true;
  },
  arcLeap(b, ctx, dt, h) {
    const { m } = b, mv = b.mv, P = ctx.player, G0 = 0.35;
    if (!mv.set) { mv.set = 1; mv.noFace = true; mv.sx = m.x; mv.sz = m.z; mv.sy = m.y; mv.tx = P.x; mv.tz = P.z; mv.ty = ground(ctx, P.x, P.z); b.hd = angTo(m.x, m.z, P.x, P.z); addRing(h, mv.tx, mv.ty, mv.tz, 5.2, 1.8, m.dmg * 1.3); }
    m.yaw = turn(m.yaw, b.hd, dt * 9);
    if (b.mt < G0) return false;   // gathers itself
    const k = Math.min(1, (b.mt - G0) / (1.8 - G0));
    m.x = lerp(mv.sx, mv.tx, k); m.z = lerp(mv.sz, mv.tz, k); m.y = lerp(mv.sy, mv.ty, k) + Math.sin(k * Math.PI) * 11;
    if (k >= 1 && !mv.landed) { mv.landed = 1; if (b.phase === 2) addShock(h, m.x, m.y, m.z, 20, 12, m.dmg * 0.7); }
    return b.mt > 2.4;
  },
  flasks(b, ctx, dt, h) {
    const { m } = b, mv = b.mv, P = ctx.player, n = b.phase === 2 ? 5 : 3;
    mv.n = mv.n ?? 0;
    while (mv.n < n && b.mt > 0.3 + mv.n * 0.3) {
      const T = 1.15, g = 16, spread = mv.n === 0 ? 0 : 2.8, a = ctx.rng.next() * 6.283;
      const tx = P.x + Math.sin(a) * spread, tz = P.z + Math.cos(a) * spread, ty = ground(ctx, tx, tz), sy = m.y + m.height * 0.6, dmg = m.dmg;
      addProj(h, { kind: 'flask', x: m.x, y: sy, z: m.z, vx: (tx - m.x) / T, vy: (ty - sy + 0.5 * g * T * T) / T, vz: (tz - m.z) / T, gravity: g, groundY: ty, r: 0.3, life: T + 0.3, dmg: 0, color: 0x7dff4a });
      addRing(h, tx, ty, tz, 3.0, T, dmg * 0.6, { color: 0x7dff4a, onBoom: () => addPool(h, tx, ty, tz, 3.0, 6, dmg * 0.5) });
      mv.n++;
    }
    return b.mt > 0.3 + n * 0.3 + 1.2;
  },
  poisonPools(b, ctx, dt, h) {
    if (!b.mv.set) {
      b.mv.set = 1; const { m } = b, n = b.phase === 2 ? 5 : 3;
      for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + ctx.rng.next(), x = m.x + Math.sin(a) * 5, z = m.z + Math.cos(a) * 5, y = ground(ctx, x, z), dmg = m.dmg;
        addRing(h, x, y, z, 4.2, 1.0, 0, { color: 0x7dff4a, onBoom: () => addPool(h, x, y, z, 4.2, 10, dmg * 0.4) }); }
    }
    return b.mt > 1.2;
  },
  douse(b, ctx) {
    if (!b.mv.set) { b.mv.set = 1; b.darkT = 12; ctx.setDark?.(1); ctx.fx?.blast(b.m.x, b.m.y + 3, b.m.z, 6, 0x9fc0ff); }
    return b.mt > 1.0;
  },
  teleportStrike(b, ctx, dt, h) {
    const { m } = b, mv = b.mv, P = ctx.player, reps = b.phase === 2 ? 2 : 1;
    mv.i = mv.i ?? 0;
    const t = b.mt - mv.i * 1.7;
    if (t < 0.01 && !mv['v' + mv.i]) { mv['v' + mv.i] = 1; m.hidden = true; m.invuln = true; ctx.fx?.puff(m.x, m.y, m.z, m.height, 0x0a0a14); }
    if (t > 0.6 && !mv['a' + mv.i]) {
      mv['a' + mv.i] = 1; const back = Math.atan2(-Math.sin(P.yaw), -Math.cos(P.yaw)) + Math.PI;   // behind the player's view
      m.x = P.x + Math.sin(back) * 3.2; m.z = P.z + Math.cos(back) * 3.2; m.y = P.y ?? 0; hold(ctx, m, wallR(m)); m.y = groundAt(ctx.world, m.x, m.z, 0.5, (P.y ?? 0) + 1); m.hidden = false; m.invuln = false;
      addRing(h, m.x, m.y, m.z, 5.2, 0.85, m.dmg * 1.4);
    }
    if (t > 1.7) { mv.i++; if (mv.i >= reps) return true; }
    return false;
  },
};
Object.assign(MOVES, signatureMoves({ ground, angTo, clampArena }), newMoves({ ground, angTo, clampArena, dash }));
export const MOVE_NAMES = Object.keys(MOVES);
