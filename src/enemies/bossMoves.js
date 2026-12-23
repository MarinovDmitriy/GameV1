// Signature moves (v0.18): big, readable patterns. Each has its own answer: step into the light, run to the boss, run away, find the door,
// keep moving, get behind it. T = helpers from bossAI. Same contract as MOVES: (b, ctx, dt, h) → true when finished.
import { addRing, addLine, addShock, addProj, addPool, addCone, addNova, addSweep } from './hazards.js';
import { NEW_CALL, NEW_TINT } from './newBosses.js';

/** What to do, shown under the boss's name while the move runs. */
export const MOVE_CALL = {
  requiem: 'STAND IN THE LIGHT', halo: 'IN, THEN OUT', gravebloom: 'KEEP RUNNING', cleave: 'GET BEHIND IT', chainWell: 'BREAK AWAY', furnace: 'RUN WITH THE FLAME',
  bellDrop: 'THE SKY IS FALLING · JUMP THE WAVES', crossCut: 'STEP BETWEEN THE CUTS', spiral: 'WEAVE THROUGH', canon: 'FIND THE DOOR', garden: 'STAND BETWEEN THE ROWS',
  coil: 'STAY CLOSE, THEN RUN', mortar: 'WATCH YOUR FEET', gasLanes: 'LEAVE THE LANES', voidWell: 'DO NOT BE DRAWN IN', umbral: 'STAND IN THE SQUARES',
  harmony: 'JUMP THE BEAMS', eyeLaser: 'JUMP THE BEAM', shockwave: 'JUMP', burrow: 'IT IS BENEATH YOU', teleportStrike: 'BEHIND YOU',
  thorns: 'STEP OVER, BEHIND THE THORNS', crescents: 'SIDESTEP THE CRESCENTS', lanceMarch: 'FIND THE GAP', bloodCage: 'CAGED · DODGE THE LANCES', bloodWheel: 'JUMP THE BLADES',
  leapSlam: 'IT LEAPS', arcLeap: 'IT LEAPS', glaiveDash: 'OUT OF ITS PATH', dive: 'OUT OF ITS PATH', tailSting: 'SIDESTEP', holyBeams: 'LEAVE THE LANES', crossBeams: 'LEAVE THE LANES', stomp: 'JUMP',
  orbs: 'SHOOT THEM DOWN', mothSwarm: 'SHOOT THEM DOWN', flasks: 'WATCH YOUR FEET', darkPatches: 'LEAVE THE DARK', poisonPools: 'KEEP AWAY', boomerang: 'IT COMES BACK', brood: 'IT CALLS ITS YOUNG', swipe: 'STEP BACK', ...NEW_CALL,
};
const TINT = { verdigris: 0x7dff4a, moths: 0xc9a0ff, unlit: 0x9a6bff, choir: 0xffe0a0, bishop: 0xffe0a0, bellwarden: 0xffc24a, wyrm: 0xd8c8a0, ...NEW_TINT };
const tint = (b, d = 0xff4a28) => TINT[b.def.id] ?? d;

export function signatureMoves({ ground, angTo, clampArena }) {
  const floor = (b, ctx) => ground(ctx, b.m.x, b.m.z);
  const near = (ctx, x, z, lo, hi, a0) => {   // an open spot lo..hi metres away, on about the same level
    const P = ctx.player, py = ground(ctx, P.x, P.z); let p = null;
    for (let i = 0; i < 14; i++) { const a = a0 + (i ? (ctx.rng.next() - 0.5) * 1.6 : 0), d = lo + ctx.rng.next() * (hi - lo); p = { x: x + Math.sin(a) * d, z: z + Math.cos(a) * d }; clampArena(null, ctx, p); if (Math.abs(ground(ctx, p.x, p.z) - py) < 1) break; }
    return p;
  };
  return {
    // Thorns close in on where you stood, the outer ring first: cross into the ring that has just gone
    thorns(b, ctx, dt, h) {
      const { m, mv } = b, P = ctx.player, W = [[20, 27], [13, 20], [6, 13], [0, 6]], step = b.phase === 2 ? 0.55 : 0.7;
      if (!mv.set) { mv.set = 1; mv.free = true; const y = ground(ctx, P.x, P.z); W.forEach(([i, r], k) => addRing(h, P.x, y, P.z, r, 1.25 + k * step, m.dmg * 1.1, { inner: i, vis: 'bone', color: 0xe01428 })); }
      return b.mt > 1.25 + 3 * step + 0.6;
    },
    // Tall crescents thrown one after another; each first shows its cone at the boss's feet
    crescents(b, ctx, dt, h) {
      const { m, mv } = b, P = ctx.player, n = b.phase === 2 ? 5 : 3; mv.n = mv.n ?? 0; mv.noFace = true; mv.shots ??= [];
      while (mv.n < n && b.mt > mv.n * 0.6) {
        const a = angTo(m.x, m.z, P.x, P.z); m.yaw = a;
        for (const o of b.phase === 2 && mv.n % 2 ? [-0.75, 0.75] : [0]) { addCone(h, m.x, floor(b, ctx), m.z, a + o, 0.42, 8, 0.65, m.dmg * 0.9, { color: 0xff1c2c }); mv.shots.push([b.mt + 0.65, a + o]); } mv.n++;
      }
      while (mv.shots.length && b.mt >= mv.shots[0][0]) { const [, a] = mv.shots.shift(); addShock(h, m.x, floor(b, ctx), m.z, 34, 17, m.dmg, { gaps: 1, gapYaw: a + Math.PI, gapHalf: Math.PI - 0.42, color: 0xff1c2c }); }
      return b.mt > n * 0.6 + 1.2;
    },
    // Rows of lances march across the floor; one place in every row stays empty
    lanceMarch(b, ctx, dt, h) {
      const { m, mv } = b, P = ctx.player, waves = b.phase === 2 ? 2 : 1; mv.n = mv.n ?? 0;
      while (mv.n < waves && b.mt > mv.n * 2.5) {
        const a = angTo(m.x, m.z, P.x, P.z) + mv.n * 1.5708, y = ground(ctx, P.x, P.z); let gap = Math.floor(ctx.rng.next() * 5) - 2;
        for (let r = 0; r < 6; r++) {
          for (let c = -3; c <= 3; c++) { if (c === gap) continue; const f = (r - 2) * 4.4, s = c * 4.4, x = P.x + Math.sin(a) * f + Math.cos(a) * s, z = P.z + Math.cos(a) * f - Math.sin(a) * s; if (Math.max(Math.abs(x), Math.abs(z)) < ctx.half - 1) addRing(h, x, y, z, 2.3, 1.2 + r * 0.3, m.dmg, { vis: 'lance', color: 0xff3a30 }); }
          gap = Math.max(-2, Math.min(2, gap + (ctx.rng.next() < 0.5 ? -1 : 1)));
        }
        mv.n++;
      }
      return b.mt > (waves - 1) * 2.5 + 3.4;
    },
    // A fence of burning blood round you, then lances through it
    bloodCage(b, ctx, dt, h) {
      const { m, mv } = b, P = ctx.player, n = b.phase === 2 ? 6 : 4;
      if (!mv.set) {
        mv.set = 1; mv.x = P.x; mv.z = P.z; mv.y = ground(ctx, P.x, P.z); mv.n = 0; const d = m.dmg;
        for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, x = mv.x + Math.sin(a) * 11, z = mv.z + Math.cos(a) * 11, y = ground(ctx, x, z); addRing(h, x, y, z, 2.3, 0.9, d * 0.5, { vis: 'bone', color: 0xc00a18, onBoom: () => addPool(h, x, y, z, 2.3, 1 + n * 0.75, d * 0.6, { color: 0xd00c1a }) }); }
      }
      while (mv.n < n && b.mt > 1.1 + mv.n * 0.75) {
        const a = ctx.rng.next() * 3.1416, y = mv.y + 1;
        for (const o of [-2.6, 2.6]) { const x = P.x + Math.cos(a) * (mv.n % 2 ? o : 0), z = P.z - Math.sin(a) * (mv.n % 2 ? o : 0); addLine(h, x - Math.sin(a) * 20, y, z - Math.cos(a) * 20, x + Math.sin(a) * 20, y, z + Math.cos(a) * 20, 1.2, 0.95, m.dmg, { color: 0xff1c2c }); if (!(mv.n % 2)) break; }
        mv.n++;
      }
      return b.mt > 1.1 + n * 0.75 + 0.9;
    },
    // Four blades of light turning round the boss, low enough to jump
    bloodWheel(b, ctx, dt, h) {
      const { m, mv } = b, red = b.phase === 2, dur = red ? 4.2 : 3.6;
      if (!mv.set) {
        mv.set = 1; mv.noFace = true; const d = ctx.rng.next() < 0.5 ? 1 : -1, a0 = ctx.rng.next() * 1.57, y = floor(b, ctx) + 1;
        for (let i = 0; i < 4; i++) addSweep(h, { yaw0: a0 + i * 1.5708, yaw1: a0 + i * 1.5708 + d * (red ? 4.6 : 3.2), len: 32, dur, warn: 1.1, dmg: m.dmg * 0.7, beamY: 1.0, color: 0xff1c2c, x: m.x, y, z: m.z });
      }
      return b.mt > 1.1 + dur + 0.3;
    },
    // Everything burns but the sanctuaries
    requiem(b, ctx, dt, h) {
      const { m, mv } = b, P = ctx.player, n = b.phase === 2 ? 2 : 3, T = b.phase === 2 ? 2.9 : 3.4;
      if (!mv.set) {
        mv.set = 1; const a0 = ctx.rng.next() * 6.283, safe = [];
        for (let i = 0; i < n; i++) { const p = near(ctx, P.x, P.z, 6, 10, a0 + (i / n) * 6.283); safe.push([p.x, p.z, 3.3]); }
        addNova(h, m.x, ground(ctx, P.x, P.z), m.z, 60, safe, T, m.dmg * 1.5);
      }
      return b.mt > T + 0.7;
    },
    // Rings around the boss with a safe middle: near, far, near
    halo(b, ctx, dt, h) {
      const { m, mv } = b, n = b.phase === 2 ? 4 : 3, y = floor(b, ctx); mv.n = mv.n ?? 0; mv.a = mv.a ?? (ctx.rng.next() < 0.5 ? 1 : 0);
      while (mv.n < n && b.mt > mv.n * 1.25) { const near1 = (mv.n + mv.a) % 2; addRing(h, m.x, y, m.z, near1 ? 10 : 26, 1.25, m.dmg * 1.1, { inner: near1 ? 0 : 10, color: tint(b) }); mv.n++; }
      return b.mt > n * 1.25 + 0.6;
    },
    // Eruptions that follow your footsteps
    gravebloom(b, ctx, dt, h) {
      const { m, mv } = b, P = ctx.player, n = b.phase === 2 ? 14 : 9; mv.n = mv.n ?? 0; mv.free = true;
      while (mv.n < n && b.mt > mv.n * 0.24) { addRing(h, P.x, ground(ctx, P.x, P.z), P.z, 2.3, 0.7, m.dmg * 0.8, { vis: 'bone', color: tint(b) }); mv.n++; }
      return b.mt > n * 0.24 + 0.9;
    },
    // Left, right, and the last one straight at you
    cleave(b, ctx, dt, h) {
      const { m, mv } = b, P = ctx.player, seq = b.phase === 2 ? [-0.75, 0.75, 0, 3.14] : [-0.75, 0.75, 0]; mv.n = mv.n ?? 0; mv.noFace = true;
      while (mv.n < seq.length && b.mt > mv.n * 0.75) {
        const a = angTo(m.x, m.z, P.x, P.z) + seq[mv.n]; m.yaw = a; addCone(h, m.x, floor(b, ctx), m.z, a, 0.95, 15, 0.95, m.dmg * 1.15, { color: tint(b) }); mv.n++;
      }
      return b.mt > seq.length * 0.75 + 0.7;
    },
    // Hooks drag you in, then the ground goes
    chainWell(b, ctx, dt, h) {
      const { m, mv } = b, T = 2.6;
      if (!mv.set) { mv.set = 1; const y = floor(b, ctx); addPool(h, m.x, y, m.z, 24, T, 0, { pull: b.phase === 2 ? 5.6 : 4.8, color: 0xa01820 }); addRing(h, m.x, y, m.z, 10, T, m.dmg * 1.5, { color: 0xff3a20, onBoom: () => addShock(h, m.x, y, m.z, 24, 11, m.dmg * 0.7) }); }
      return b.mt > T + 1.2;
    },
    // A cone of furnace breath turning round
    furnace(b, ctx, dt, h) {
      const { m, mv } = b, P = ctx.player, n = 9; mv.n = mv.n ?? 0; mv.noFace = true;
      if (mv.a === undefined) { mv.d = ctx.rng.next() < 0.5 ? 1 : -1; mv.a = angTo(m.x, m.z, P.x, P.z) - mv.d * 1.2; }
      while (mv.n < n && b.mt > mv.n * 0.32) { const a = mv.a + mv.d * mv.n * 0.62, y = floor(b, ctx); addCone(h, m.x, y, m.z, a, 0.36, 24, 0.9, m.dmg * 0.95, { color: 0xff7a24 }); if (b.phase === 2) addCone(h, m.x, y, m.z, a + Math.PI, 0.36, 24, 0.9, m.dmg * 0.95, { color: 0xff7a24 }); mv.n++; }
      m.yaw = mv.a + mv.d * Math.max(0, b.mt - 0.9) / 0.32 * 0.62;
      return b.mt > n * 0.32 + 1.0;
    },
    // Bells fall from the dark; each rings a wave out of the floor
    bellDrop(b, ctx, dt, h) {
      const { m, mv } = b, P = ctx.player, n = b.phase === 2 ? 5 : 3; mv.n = mv.n ?? 0; mv.free = true;
      while (mv.n < n && b.mt > mv.n * 0.85) { const x = P.x, z = P.z, y = ground(ctx, x, z), d = m.dmg; addRing(h, x, y, z, 3.8, 1.35, d * 1.3, { vis: 'bell', color: 0xffb03a, onBoom: () => addShock(h, x, y, z, 15, 9, d * 0.7, { color: 0xffb03a }) }); mv.n++; }
      return b.mt > n * 0.85 + 1.4;
    },
    // Crossed cuts through where you stand, three times
    crossCut(b, ctx, dt, h) {
      const { m, mv } = b, P = ctx.player, n = b.phase === 2 ? 4 : 3; mv.n = mv.n ?? 0;
      while (mv.n < n && b.mt > mv.n * 0.8) {
        const a0 = ctx.rng.next() * 3.1416, y = ground(ctx, P.x, P.z) + 1;
        for (const a of [a0, a0 + 1.5708]) addLine(h, P.x - Math.sin(a) * 17, y, P.z - Math.cos(a) * 17, P.x + Math.sin(a) * 17, y, P.z + Math.cos(a) * 17, 1.4, 0.9, m.dmg, { color: 0xffc24a });
        mv.n++;
      }
      return b.mt > n * 0.8 + 0.8;
    },
    // Two turning arms of shot
    spiral(b, ctx, dt, h) {
      const { m, mv } = b, n = b.phase === 2 ? 20 : 15; mv.n = mv.n ?? 0; mv.a = mv.a ?? ctx.rng.next() * 6.283; const y = floor(b, ctx) + 1.1;
      while (mv.n < n && b.mt > 0.5 + mv.n * 0.15) {
        for (const o of [0, Math.PI]) { const a = mv.a + o + mv.n * 0.42; addProj(h, { kind: b.def.id === 'moths' ? 'moth' : 'orb', x: m.x + Math.sin(a) * 1.5, y, z: m.z + Math.cos(a) * 1.5, vx: Math.sin(a) * 8.5, vy: 0, vz: Math.cos(a) * 8.5, r: 0.5, life: 4, hp: 1, dmg: m.dmg * 0.45, color: tint(b) }); }
        mv.n++;
      }
      return b.mt > n * 0.15 + 1.4;
    },
    // Tall waves of song: too high to jump, but each has doors
    canon(b, ctx, dt, h) {
      const { m, mv } = b, P = ctx.player, n = b.phase === 2 ? 4 : 3; mv.n = mv.n ?? 0; const cx = b.cfg.loco === 'heads' ? b.cx : m.x, cz = b.cfg.loco === 'heads' ? b.cz : m.z;
      while (mv.n < n && b.mt > 0.4 + mv.n * 1.45) { addShock(h, cx, ground(ctx, cx, cz), cz, 38, 9, m.dmg, { gaps: 4, gapYaw: angTo(cx, cz, P.x, P.z) + (ctx.rng.next() - 0.5) * 1.3, gapHalf: 0.3, color: tint(b, 0xffd080) }); mv.n++; }
      return b.mt > 0.4 + n * 1.45 + 1.4;
    },
    // Rows of bone racing outward
    garden(b, ctx, dt, h) {
      const { m, mv } = b, P = ctx.player;
      if (!mv.set) {
        mv.set = 1; mv.free = true; const n = b.phase === 2 ? 8 : 6, a0 = angTo(m.x, m.z, P.x, P.z);
        for (let s = 0; s < n; s++) for (let i = 0; i < 7; i++) { const a = a0 + (s / n) * 6.283, d = 4 + i * 3.9, x = m.x + Math.sin(a) * d, z = m.z + Math.cos(a) * d; if (Math.max(Math.abs(x), Math.abs(z)) < ctx.half - 1) addRing(h, x, ground(ctx, x, z), z, 2.1, 0.8 + i * 0.13, m.dmg, { vis: 'bone', color: tint(b) }); }
      }
      return b.mt > 2.4;
    },
    // The body closes round you: first the ring, then what is inside it
    coil(b, ctx, dt, h) {
      const { m, mv } = b, P = ctx.player;
      if (!mv.set) { mv.set = 1; mv.noFace = true; mv.a = angTo(P.x, P.z, m.x, m.z); mv.x = P.x; mv.z = P.z; mv.y = ground(ctx, P.x, P.z); addRing(h, mv.x, mv.y, mv.z, 15, 1.5, m.dmg * 1.2, { inner: 5, vis: 'bone', color: tint(b) }); }
      if (b.mt > 1.5 && !mv.two) { mv.two = 1; addRing(h, mv.x, mv.y, mv.z, 6, 1.15, m.dmg * 1.3, { vis: 'bone', color: 0xff5a30 }); }
      // the head races round the place (inside the outer ring), then lunges into the middle with the second blow
      const px = m.x, pz = m.z, lunge = b.mt > 2.2, R = lunge ? Math.max(0, 9.5 * (1 - (b.mt - 2.2) / 0.45)) : 9.5; if (!lunge) mv.a += dt * 2.5;
      const tx = mv.x + Math.sin(mv.a) * R, tz = mv.z + Math.cos(mv.a) * R, d = Math.hypot(tx - px, tz - pz) || 1, s = Math.min(d, 27 * dt), H = ctx.half - 4;
      m.x = Math.max(-H, Math.min(H, px + (tx - px) / d * s)); m.z = Math.max(-H, Math.min(H, pz + (tz - pz) / d * s)); m.y = ground(ctx, m.x, m.z) + (lunge && b.mt < 2.65 ? Math.sin((b.mt - 2.2) / 0.45 * Math.PI) * 2.6 : 0);
      if (Math.hypot(m.x - px, m.z - pz) > 0.02) { b.hd = angTo(px, pz, m.x, m.z); m.yaw = b.hd; }
      return b.mt > 3.2;
    },
    mortar(b, ctx, dt, h) {
      const { m, mv } = b, P = ctx.player, n = b.phase === 2 ? 20 : 13; mv.n = mv.n ?? 0;
      while (mv.n < n && b.mt > mv.n * 0.15) { const a = ctx.rng.next() * 6.283, d = mv.n % 4 ? 2 + ctx.rng.next() * 9 : 0, x = P.x + Math.sin(a) * d, z = P.z + Math.cos(a) * d; addRing(h, x, ground(ctx, x, z), z, 2.6, 1.2, m.dmg * 0.85, { vis: 'meteor', color: 0xff7a30 }); mv.n++; }
      return b.mt > n * 0.15 + 1.3;
    },
    // Three lanes of venom that stay wet
    gasLanes(b, ctx, dt, h) {
      const { m, mv } = b, P = ctx.player;
      if (!mv.set) {
        mv.set = 1; const a = angTo(m.x, m.z, P.x, P.z), d = m.dmg, n = b.phase === 2 ? 5 : 3, cx = P.x, cz = P.z;
        for (let i = 0; i < n; i++) {
          const o = (i - (n - 1) / 2) * 5.6, x = cx + Math.cos(a) * o, z = cz - Math.sin(a) * o, y = ground(ctx, x, z);
          addLine(h, x - Math.sin(a) * 13, y + 1, z - Math.cos(a) * 13, x + Math.sin(a) * 13, y + 1, z + Math.cos(a) * 13, 1.5, 1.1 + i * 0.08, d * 0.9, { color: 0x7dff4a,
            onBoom: () => { for (let k = -2; k <= 2; k++) { const px = x + Math.sin(a) * k * 4.6, pz = z + Math.cos(a) * k * 4.6; addPool(h, px, ground(ctx, px, pz), pz, 2.2, 5, d * 0.35, {}); } } });
        }
      }
      return b.mt > 2.2;
    },
    voidWell(b, ctx, dt, h) {
      const { m, mv } = b, P = ctx.player, T = 2.8;
      if (!mv.set) { mv.set = 1; mv.free = true; const p = near(ctx, P.x, P.z, 6, 8, ctx.rng.next() * 6.283), y = ground(ctx, p.x, p.z); addPool(h, p.x, y, p.z, 20, T, 0, { pull: 5.4, color: 0x5a2ab0 }); addRing(h, p.x, y, p.z, 7.5, T, m.dmg * 1.5, { color: 0x9a6bff, vis: 'lance' }); if (b.phase === 2) addRing(h, p.x, y, p.z, 20, T + 1.3, m.dmg, { inner: 9, color: 0x9a6bff }); }
      return b.mt > T + (b.phase === 2 ? 1.6 : 0.5);
    },
    // A grid of cuts, first one way, then across
    umbral(b, ctx, dt, h) {
      const { m, mv } = b, P = ctx.player, n = b.phase === 2 ? 3 : 2; mv.n = mv.n ?? 0; mv.a = mv.a ?? ctx.rng.next() * 3.1416;
      while (mv.n < n && b.mt > mv.n * 0.95) {
        const a = mv.a + mv.n * 1.5708, off = (ctx.rng.next() - 0.5) * 3, y = ground(ctx, P.x, P.z) + 1;
        for (let i = -2; i <= 2; i++) { const o = i * 5.4 + off, x = P.x + Math.cos(a) * o, z = P.z - Math.sin(a) * o; addLine(h, x - Math.sin(a) * 18, y, z - Math.cos(a) * 18, x + Math.sin(a) * 18, y, z + Math.cos(a) * 18, 1.3, 1.1, m.dmg, { color: 0x9a6bff }); }
        mv.n++;
      }
      return b.mt > n * 0.95 + 0.7;
    },
  };
}
