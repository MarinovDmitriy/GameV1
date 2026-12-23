// The bosses of v0.25, made from sculpts (tools/pipeline/py/sculpt_*.py). Everything the game keys by boss id or by move for them lives
// here and is spread into the tables of bossAI, bossMoves, bossPose, bossAura and main. Pure (no three.js).
import { addRing, addLine, addShock, addProj, addCone } from './hazards.js';

// face: where the face is on the idle model, in metres of the drawn size: y = height above the feet, z = forward of the centre, r = half its height
export const NEW_BOSSES = [
  { id: 'stag', name: 'The Antlered Dark', moves: ['hunt', 'leapSlam'], line: 'Run. I have not eaten since the last bell.', face: { y: 4.55, z: 2.35, r: 0.75 } },
  { id: 'widow', name: 'The Veiled Widow', moves: ['dirge', 'orbs'], line: 'I wore this veil for him. Now I wear it for you.', face: { y: 5.0, z: 0.45, r: 0.45 } },
  { id: 'sixfold', name: 'The Sixfold Saint', moves: ['sixHands', 'halo'], line: 'Six hands to hold you still. None to pray for you.', face: { y: 5.55, z: 0.4, r: 0.35 } },
];
export const NEW_CFG = {
  stag:    { height: 4.8, radius: 1.7, loco: 'walk', speed: 4.8, keep: [0, 5], moves: ['hunt', 'leapSlam', 'swipe', 'stomp', 'cleave'], rage: ['thorns', 'crescents'], sig: 'hunt' },
  widow:   { height: 4.6, radius: 1.0, loco: 'float', hover: 0.5, speed: 3.6, keep: [9, 19], moves: ['dirge', 'orbs', 'gravebloom', 'voidWell', 'crescents'], rage: ['bloodCage', 'thorns'], sig: 'dirge' },
  sixfold: { height: 5.0, radius: 1.2, loco: 'float', hover: 0.05, speed: 3.0, keep: [6, 15], moves: ['sixHands', 'halo', 'orbs', 'crossCut', 'umbral'], rage: ['bloodWheel', 'lanceMarch'], sig: 'sixHands' },
};
export const NEW_TINT = { stag: 0xff5a24, widow: 0xb070ff, sixfold: 0xffd9b0 };
export const NEW_BODY = { stag: 2.3, widow: 1.0, sixfold: 1.3 };
export const NEW_HEAVY = ['dirge', 'sixHands'];

export const NEW_CALL = { hunt: 'OUT OF ITS PATH', dirge: 'STAND BETWEEN THE RAYS', sixHands: 'STAY INSIDE, THEN RUN' };
export const NEW_HIT = { hunt: 0.95, dirge: 1.15 };
export const NEW_BEAT = { hunt: [1.6, 2, 3], dirge: [1.05, 3, 4] };
export const NEW_RELEASE = { sixHands: [3.35, 3.35] };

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
  };
}
