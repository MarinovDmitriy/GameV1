// The bosses of v0.25, made from sculpts (tools/pipeline/py/sculpt_*.py). Everything the game keys by boss id or by move for them lives
// here and is spread into the tables of bossAI, bossMoves, bossPose, bossAura and main. Pure (no three.js).
import { addRing, addLine, addShock, addProj, addCone } from './hazards.js';

// face: where the face is on the idle model, in metres of the drawn size: y = height above the feet, z = forward of the centre, r = half its height
export const NEW_BOSSES = [
  { id: 'stag', name: 'The Antlered Dark', moves: ['hunt', 'leapSlam'], line: 'Run. I have not eaten since the last bell.', face: { y: 4.76, z: 2.64, r: 0.75 } },
  { id: 'widow', name: 'The Veiled Widow', moves: ['dirge', 'orbs'], line: 'I wore this veil for him. Now I wear it for you.', face: { y: 4.79, z: 0.24, r: 0.45 } },
  { id: 'sixfold', name: 'The Sixfold Saint', moves: ['sixHands', 'halo'], line: 'Six hands to hold you still. None to pray for you.', face: { y: 5.55, z: 0.4, r: 0.35 } },
  { id: 'count', name: 'The Last Count', moves: ['swarm', 'teleportStrike'], line: 'You are the first warm thing in this house for years.', face: { y: 4.53, z: 0.78, r: 0.4 } },
  { id: 'horn', name: 'The Crescent Horn', moves: ['crescentFan', 'leapSlam'], line: 'Kneel, or I will fold you.', face: { y: 4.84, z: 0.73, r: 0.55 } },
  { id: 'wing', name: 'The Scarlet Fallen', moves: ['bloodSpiral', 'dive'], line: 'Heaven bled when it dropped me. Your turn.', face: { y: 4.83, z: 1.23, r: 0.5 } },
  { id: 'duke', name: 'The Drummer Duke', moves: ['drums', 'cleave'], line: 'Hear it? That is your heart, keeping my time.', face: { y: 5.0, z: 0.2, r: 0.5 } },
  { id: 'clutch', name: 'The Clutching Hunger', moves: ['grasp', 'stomp'], line: 'So little meat. I will be gentle with the bones.', face: { y: 3.64, z: 2.59, r: 0.6 } },
  { id: 'hunter', name: 'The Grey Huntsman', moves: ['volley', 'lanceMarch'], line: 'I count to six. You never hear the seventh.', face: { y: 4.16, z: 0.24, r: 0.35 } },
  { id: 'tyrant', name: 'The Twin-Tailed Tyrant', moves: ['tailScythe', 'leapSlam'], line: 'I was the end of better worlds than yours.', face: { y: 3.95, z: 3.05, r: 0.7 } },
];
export const NEW_CFG = {
  stag:    { height: 4.8, radius: 1.7, loco: 'walk', speed: 4.8, keep: [0, 5], moves: ['hunt', 'leapSlam', 'swipe', 'stomp', 'cleave'], rage: ['thorns', 'crescents'], sig: 'hunt' },
  widow:   { height: 4.6, radius: 1.0, loco: 'float', hover: 0.5, speed: 3.6, keep: [9, 19], moves: ['dirge', 'orbs', 'gravebloom', 'voidWell', 'crescents'], rage: ['bloodCage', 'thorns'], sig: 'dirge' },
  sixfold: { height: 5.0, radius: 1.2, loco: 'float', hover: 0.05, speed: 3.0, keep: [6, 15], moves: ['sixHands', 'halo', 'orbs', 'crossCut', 'umbral'], rage: ['bloodWheel', 'lanceMarch'], sig: 'sixHands' },
  count:   { height: 4.4, radius: 1.0, loco: 'walk', speed: 4.0, keep: [6, 15], moves: ['swarm', 'teleportStrike', 'crescents', 'gravebloom', 'crossCut'], rage: ['bloodCage', 'umbral'], sig: 'swarm' },
  horn:    { height: 5.0, radius: 1.5, loco: 'walk', speed: 4.4, keep: [0, 6], moves: ['crescentFan', 'leapSlam', 'cleave', 'stomp', 'shockwave'], rage: ['thorns', 'bloodWheel'], sig: 'crescentFan' },
  wing:    { height: 4.8, radius: 1.3, loco: 'walk', speed: 4.6, keep: [5, 14], moves: ['bloodSpiral', 'dive', 'crossCut', 'crescents', 'orbs'], rage: ['lanceMarch', 'gravebloom'], sig: 'bloodSpiral' },
  duke:    { height: 4.8, radius: 1.3, loco: 'walk', speed: 4.2, keep: [0, 7], moves: ['drums', 'cleave', 'leapSlam', 'crossCut', 'stomp'], rage: ['crescents', 'thorns'], sig: 'drums' },
  clutch:  { height: 4.4, radius: 1.9, loco: 'walk', speed: 4.0, keep: [0, 6], moves: ['grasp', 'swipe', 'stomp', 'leapSlam', 'shockwave'], rage: ['voidWell', 'thorns'], sig: 'grasp' },
  hunter:  { height: 4.2, radius: 1.0, loco: 'walk', speed: 4.4, keep: [10, 22], moves: ['volley', 'lanceMarch', 'crossCut', 'orbs', 'gravebloom'], rage: ['bloodCage', 'halo'], sig: 'volley' },
  tyrant:  { height: 4.6, radius: 1.8, loco: 'walk', speed: 4.6, keep: [0, 6], moves: ['tailScythe', 'leapSlam', 'cleave', 'swipe', 'crescents'], rage: ['bloodWheel', 'shockwave'], sig: 'tailScythe' },
};
export const NEW_TINT = { stag: 0xff5a24, widow: 0xb070ff, sixfold: 0xffd9b0, count: 0xff2438, horn: 0xffa040, wing: 0xff3a1c, duke: 0xe0304a, clutch: 0xa8e040, hunter: 0xc8d4ff, tyrant: 0xff6a20 };
export const NEW_BODY = { stag: 2.3, widow: 1.0, sixfold: 1.3, count: 1.0, horn: 1.6, wing: 1.4, duke: 1.3, clutch: 2.6, hunter: 1.0, tyrant: 2.6 };
export const NEW_HEAVY = ['dirge', 'sixHands', 'swarm', 'crescentFan', 'bloodSpiral', 'drums', 'grasp', 'volley', 'tailScythe'];

export const NEW_CALL = { hunt: 'OUT OF ITS PATH', dirge: 'STAND BETWEEN THE RAYS', sixHands: 'STAY INSIDE, THEN RUN', swarm: 'FIND THE GAP IN THE SWARM', crescentFan: 'STEP WHERE IT STRUCK', bloodSpiral: 'RUN WITH THE SPIRAL', drums: 'JUMP TO THE DRUMS', grasp: 'LEAVE THROUGH A CORNER', volley: 'NEVER STAND STILL', tailScythe: 'CROSS TO THE OTHER SIDE' };
export const NEW_HIT = { hunt: 0.95, dirge: 1.15, swarm: 0.8, crescentFan: 1.15, drums: 0.95, volley: 0.95, tailScythe: 1.2 };
export const NEW_BEAT = { hunt: [1.6, 2, 3], dirge: [1.05, 3, 4], swarm: [1.5, 3, 4], crescentFan: [1.05, 3, 4], drums: [0.85, 4, 6], volley: [0.7, 4, 6], tailScythe: [1.15, 3, 4] };
export const NEW_RELEASE = { sixHands: [3.35, 3.35], bloodSpiral: [2.9, 2.9], grasp: [2.0, 3.7] };

export function newMoves({ ground, angTo, clampArena, dash }) {
  return {
    // The beast runs you down: a wide lane is burnt into the floor, it goes through it, and bone breaks out along the lane behind it
    hunt(b, ctx, dt, h) {
      const { m, mv } = b, P = ctx.player, n = b.phase === 2 ? 3 : 2; mv.n ??= -1; mv.noFace = true;
      const k = Math.min(n - 1, Math.floor(b.mt / 1.6)), t = b.mt - k * 1.6;
      if (k > mv.n) {
        mv.n = k; const a = angTo(m.x, m.z, P.x, P.z), len = Math.min(26, Math.hypot(P.x - m.x, P.z - m.z) + 8), p = { x: m.x + Math.sin(a) * len, z: m.z + Math.cos(a) * len }; clampArena(b, ctx, p);
        m.yaw = a; mv.tx = p.x; mv.tz = p.z; const y = ground(ctx, m.x, m.z), L = Math.hypot(p.x - m.x, p.z - m.z), x0 = m.x, z0 = m.z;
        addLine(h, x0, y + 1, z0, p.x, ground(ctx, p.x, p.z) + 1, p.z, 2.3, 0.95, m.dmg * 1.2, { color: 0xff5a24 });
        for (let d = 4; d < L; d += 4.2) { const x = x0 + Math.sin(a) * d, z = z0 + Math.cos(a) * d; addRing(h, x, ground(ctx, x, z), z, 2.2, 1.35 + d * 0.012, m.dmg * 0.7, { vis: 'bone', color: 0xff5a24 }); }
      }
      if (t > 0.8 && t < 1.45) dash(b, ctx, dt, mv, 46);
      return b.mt > n * 1.6 + 0.3;
    },
    // The crystal sings: a star of rays round her, then the star turned by half a step, and again
    dirge(b, ctx, dt, h) {
      const { m, mv } = b, P = ctx.player, n = b.phase === 2 ? 4 : 3, R = b.phase === 2 ? 11 : 9; mv.n ??= 0; mv.a ??= angTo(m.x, m.z, P.x, P.z); mv.free = false;
      while (mv.n < n && b.mt > mv.n * 1.05) {
        const y = ground(ctx, P.x, P.z) + 1;
        for (let i = 0; i < R; i++) { const a = mv.a + (i + (mv.n % 2) * 0.5) / R * 6.283; addLine(h, m.x + Math.sin(a) * 1.5, y, m.z + Math.cos(a) * 1.5, m.x + Math.sin(a) * 30, y, m.z + Math.cos(a) * 30, 1.3, 1.15, m.dmg, { color: 0xb070ff }); }
        mv.n++;
      }
      return b.mt > (n - 1) * 1.05 + 1.6;
    },
    // Six palms come down round you one after another; the seventh blow is for whoever is still in the middle
    sixHands(b, ctx, dt, h) {
      const { m, mv } = b, P = ctx.player;
      if (!mv.set) {
        mv.set = 1; const a0 = ctx.rng.next() * 6.283, d = ctx.rng.next() < 0.5 ? 1 : -1, y = ground(ctx, P.x, P.z), x0 = P.x, z0 = P.z, c = 0xffd9b0;
        for (let i = 0; i < 6; i++) { const a = a0 + d * i * 1.0472, x = x0 + Math.sin(a) * 6.6, z = z0 + Math.cos(a) * 6.6; addRing(h, x, ground(ctx, x, z), z, 3.5, 1.0 + i * 0.3, m.dmg, { vis: 'lance', color: c }); }
        addRing(h, x0, y, z0, 5.2, 3.35, m.dmg * 1.3, { vis: 'lance', color: 0xff3a30, onBoom: () => { if (b.phase === 2) addShock(h, x0, y, z0, 22, 11, m.dmg * 0.7, { color: c }); } });
      }
      return b.mt > 3.8;
    },
    // Bats pour out of the coat in walls that cross the hall; every wall has one hole, never in the same place twice (they can be shot, too)
    swarm(b, ctx, dt, h) {
      const { m, mv } = b, P = ctx.player, n = b.phase === 2 ? 4 : 3; mv.n ??= 0; mv.g ??= 6;
      while (mv.n < n && b.mt > 0.8 + mv.n * 1.5) {
        const a = angTo(m.x, m.z, P.x, P.z), y = ground(ctx, P.x, P.z) + 1.1, sx = Math.cos(a), sz = -Math.sin(a), v = b.phase === 2 ? 10 : 8.5; let g = 4 + Math.floor(ctx.rng.next() * 6); if (g === mv.g) g = g > 6 ? g - 3 : g + 3; mv.g = g;
        for (let i = 0; i < 14; i++) {
          if (i === g || i === g + 1) continue;
          const o = (i - 6.5) * 1.75; addProj(h, { kind: 'moth', x: m.x + sx * o + Math.sin(a) * 2, y: y + (i % 2) * 0.35, z: m.z + sz * o + Math.cos(a) * 2, vx: Math.sin(a) * v, vy: 0, vz: Math.cos(a) * v, r: 0.6, life: 4.2, hp: 1, dmg: m.dmg * 0.7, color: 0xff2438 });
        }
        mv.n++;
      }
      return b.mt > 0.8 + (n - 1) * 1.5 + 1.0;
    },
    // Four horns of fire on the floor, then the four sectors between them, and again: the safe place is where it has just burnt
    crescentFan(b, ctx, dt, h) {
      const { m, mv } = b, P = ctx.player, n = b.phase === 2 ? 4 : 3; mv.n ??= 0; mv.a ??= angTo(m.x, m.z, P.x, P.z); mv.noFace = true;
      while (mv.n < n && b.mt > mv.n * 1.05) { const y = ground(ctx, m.x, m.z); for (let i = 0; i < 4; i++) addCone(h, m.x, y, m.z, mv.a + i * 1.5708 + (mv.n % 2) * 0.7854, 0.39, 20, 1.15, m.dmg * 1.1, { color: 0xffa040 }); mv.n++; }
      return b.mt > (n - 1) * 1.05 + 1.6;
    },
    // Blood falls along the arms of a spiral that winds outwards from him
    bloodSpiral(b, ctx, dt, h) {
      const { m, mv } = b;
      if (!mv.set) {
        mv.set = 1; const arms = b.phase === 2 ? 3 : 2, a0 = ctx.rng.next() * 6.283, d = ctx.rng.next() < 0.5 ? 1 : -1;
        for (let k = 0; k < arms; k++) for (let i = 0; i < 13; i++) { const a = a0 + k * 6.283 / arms + d * i * 0.36, r = 3 + i * 1.55, x = m.x + Math.sin(a) * r, z = m.z + Math.cos(a) * r; addRing(h, x, ground(ctx, x, z), z, 2.3, 1.1 + i * 0.15, m.dmg, { vis: 'bone', color: 0xff3a1c }); }
      }
      return b.mt > 3.3;
    },
    // He beats the floor left and right in time: every beat sends a wave from that side, to be jumped
    drums(b, ctx, dt, h) {
      const { m, mv } = b, n = b.phase === 2 ? 6 : 4; mv.n ??= 0; mv.noFace = true;
      while (mv.n < n && b.mt > mv.n * 0.85) {
        const s = mv.n % 2 ? 1 : -1, x = m.x + Math.cos(m.yaw) * 5 * s, z = m.z - Math.sin(m.yaw) * 5 * s, y = ground(ctx, x, z);
        addRing(h, x, y, z, 3, 0.95, m.dmg, { color: 0xe0304a, onBoom: () => addShock(h, x, y, z, 26, 12, m.dmg * 0.7, { color: 0xe0304a }) }); mv.n++;
      }
      return b.mt > (n - 1) * 0.85 + 1.6;
    },
    // Claws come up through the floor and close on you from four sides; in the second phase the corners close after them
    grasp(b, ctx, dt, h) {
      const { m, mv } = b, P = ctx.player, n = b.phase === 2 ? 2 : 1; mv.n ??= 0;
      while (mv.n < n && b.mt > mv.n * 1.7) {
        const a0 = m.yaw + mv.n * 0.7854, x0 = P.x, z0 = P.z;
        for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { const a = a0 + i * 1.5708, r = 13 - k * 3.1, x = x0 + Math.sin(a) * r, z = z0 + Math.cos(a) * r; addRing(h, x, ground(ctx, x, z), z, 1.9, 0.9 + k * 0.27, m.dmg, { vis: 'bone', color: 0xa8e040 }); }
        addRing(h, x0, ground(ctx, x0, z0), z0, 3.4, 2.0, m.dmg * 1.3, { vis: 'bone', color: 0xa8e040 }); mv.n++;
      }
      return b.mt > (n - 1) * 1.7 + 2.6;
    },
    // Shot after shot, each on a wide burning line at where you stand, and the bullet bursts there a moment later
    volley(b, ctx, dt, h) {
      const { m, mv } = b, P = ctx.player, n = b.phase === 2 ? 6 : 4; mv.n ??= 0;
      while (mv.n < n && b.mt > mv.n * 0.7) {
        const a = angTo(m.x, m.z, P.x, P.z), y = ground(ctx, P.x, P.z), d = Math.hypot(P.x - m.x, P.z - m.z) + 9, x = P.x, z = P.z;
        addLine(h, m.x + Math.sin(a) * 1.5, y + 1, m.z + Math.cos(a) * 1.5, m.x + Math.sin(a) * d, y + 1, m.z + Math.cos(a) * d, 1.5, 0.95, m.dmg, { color: 0xc8d4ff }); addRing(h, x, y, z, 2.8, 1.3, m.dmg * 0.7, { color: 0xc8d4ff }); mv.n++;
      }
      return b.mt > (n - 1) * 0.7 + 1.5;
    },
    // The two tails mow one half of the floor, then the other; the line between the halves always passes next to you
    tailScythe(b, ctx, dt, h) {
      const { m, mv } = b, P = ctx.player, n = b.phase === 2 ? 4 : 3; mv.n ??= 0; mv.s ??= ctx.rng.next() < 0.5 ? 1 : -1; mv.noFace = true;
      while (mv.n < n && b.mt > mv.n * 1.15) { const s = mv.n % 2 ? -mv.s : mv.s; mv.a ??= angTo(m.x, m.z, P.x, P.z); addCone(h, m.x, ground(ctx, m.x, m.z), m.z, mv.a + s * 1.35, 1.45, 15, 1.2, m.dmg * 1.2, { color: 0xff6a20 }); mv.n++; }
      const k = Math.floor((b.mt - 0.7) / 1.15), u = Math.min(1, (b.mt - 0.7 - k * 1.15) / 0.5);   // a full turn that ends on the hit whips the tails round
      if (k >= 0 && k < n) m.yaw = mv.a + (k % 2 ? -mv.s : mv.s) * 6.283 * u * u * (3 - 2 * u);
      return b.mt > (n - 1) * 1.15 + 1.7;
    },
  };
}
