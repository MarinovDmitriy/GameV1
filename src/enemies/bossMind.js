// The mind of a boss: what makes it hard besides health. (Vika: "they just stand there casting, I step left, I step right, dodged".)
//   1. it keeps moving while it casts;  2. it strikes where you are GOING, but not always, so running straight and stopping are both a gamble;
//   3. quick jabs between and over the big moves, two things to watch at once;  4. a wasted dash is punished;  5. it closes in, breaks the ring and, flayed, slips aside.
// Every one of these is telegraphed, and the big telegraphs keep their full length: harder to read, never unfair.
import { addRing, addProj } from './hazards.js';

export const MIND = {
  //            lead: chance to aim ahead, phase I / II · jab: seconds between quick strikes · walk: share of its speed while casting · punish: seconds it needs to answer a dash
  vigil:     { lead: [0.15, 0.3], jab: [6, 4.5], walk: [0.3, 0.45], punish: 0 },
  requiem:   { lead: [0.4, 0.6], jab: [3.6, 2.5], walk: [0.5, 0.7], punish: 0.45 },
  damnation: { lead: [0.5, 0.7], jab: [3, 2], walk: [0.6, 0.85], punish: 0.35 },
  perdition: { lead: [0.55, 0.75], jab: [2.6, 1.7], walk: [0.7, 0.95], punish: 0.3 },
  grave:     { lead: [0.6, 0.8], jab: [2.2, 1.4], walk: [0.8, 1], punish: 0.25 },
};
// moves that hit a place: these may be aimed ahead. The ones with a safe spot, a cage or a door stay where you are.
export const LEAD = new Set(['holyBeams', 'leapSlam', 'tailSting', 'glaiveDash', 'dive', 'crossBeams', 'flasks', 'boomerang', 'darkPatches', 'arcLeap', 'crossCut', 'crescents', 'mortar']);
// moves whose body is free to walk while the hands work
export const WALK_CAST = new Set(['holyBeams', 'orbs', 'mothSwarm', 'darkPatches', 'crossBeams', 'flasks', 'poisonPools', 'brood', 'douse', 'thorns', 'bloodCage', 'lanceMarch', 'boomerang']);
const VMAX = 11, NEAR = 5;

export const mindOf = (ctx) => MIND[ctx.run?.difficulty] ?? MIND.requiem;

/** Watches the player (positions only: the partner in co-op has no velocity here). Returns the aim (see aimAt): the player, or the place they are running to. */
export function watch(b, ctx, dt) {
  const P = ctx.player, s = b.eye ??= { x: P.x, z: P.z, vx: 0, vz: 0, dashed: 0, who: P }; b.aim ??= {};
  if (s.who !== P) { s.who = P; s.x = P.x; s.z = P.z; s.vx = s.vz = 0; }   // it turned to the other hunter
  let vx = (P.x - s.x) / dt, vz = (P.z - s.z) / dt; const v = Math.hypot(vx, vz); s.x = P.x; s.z = P.z; s.dashed -= dt;
  if (v > 60) { vx = vz = 0; } else if (v > VMAX) { if (v > 17) s.dashed = 0.35; vx *= VMAX / v; vz *= VMAX / v; }
  const k = Math.min(1, dt * 7); s.vx += (vx - s.vx) * k; s.vz += (vz - s.vz) * k;
  return aimAt(b, ctx);
}
export function aimAt(b, ctx) {
  const P = b.eye.who, s = b.eye, aim = b.aim; Object.assign(aim, P); const lead = b.move && LEAD.has(b.move) ? b.lead ?? 0 : 0, H = ctx.half - 4;
  aim.x = Math.max(-H, Math.min(H, P.x + s.vx * lead)); aim.z = Math.max(-H, Math.min(H, P.z + s.vz * lead)); return aim;
}
/** How far ahead this move will aim, in seconds: rolled once per move. */
export function rollLead(b, ctx) { const M = mindOf(ctx), p = M.lead[b.phase === 2 ? 1 : 0]; b.lead = b.n > 2 ? 0 : ctx.rng.next() < p ? 0.35 + ctx.rng.next() * 0.45 : 0; }

/** Quick strikes over everything else, and the answer to a dash. Not in a crowd: eight bosses are enough by themselves. */
export function press(b, ctx, dt, h, dist, ground) {
  const { m, cfg } = b, M = mindOf(ctx), two = b.phase === 2 ? 1 : 0; if (cfg.loco === 'wyrm' || m.hidden || m.invuln || b.intro > 0) return;
  if (b.burst > 0) b.burst -= dt;
  if (b.n > 2) return;
  if (M.punish && b.eye.dashed > 0 && !b.move && b.cd > M.punish && (b.punT ?? 0) <= b.t) { b.cd = M.punish; b.punT = b.t + 5; }   // you have just spent it
  if (b.jabW > 0) {   // the arm is already back
    ctx.fx?.emit(b.jx ?? m.x, m.y + m.height * 0.7, b.jz ?? m.z, 0, 0.6, 0, 0.5, 0x9a0a18, 0.2, { a: 0.8 });
    if ((b.jabW -= dt) <= 0) {
      const S = cfg.loco === 'heads' ? [m, ...b.parts][Math.floor(ctx.rng.next() * 3)] ?? m : m, P = ctx.player, y = S.y + S.height * 0.7, V = 19, D = Math.hypot(P.x - S.x, P.z - S.z) || 1, T = Math.min(1.1, D / V), lead = b.jabLead ? T * 0.85 : 0;
      const tx = P.x + b.eye.vx * lead, tz = P.z + b.eye.vz * lead, L = Math.hypot(tx - S.x, tz - S.z) || 1, a0 = Math.atan2(tx - S.x, tz - S.z);
      for (const d of two ? [-0.16, 0, 0.16] : [0]) addProj(h, { kind: 'orb', x: S.x, y, z: S.z, vx: Math.sin(a0 + d) * V, vy: ((P.y ?? 0) + 1.1 - y) / Math.max(0.2, L / V), vz: Math.cos(a0 + d) * V, homing: 0, r: 0.42, life: 2.2, hp: 1, dmg: m.dmg * 0.35, color: 0xc01428 });
    }
    return;
  }
  if ((b.jabT = (b.jabT ?? M.jab[0]) - dt) > 0) return;
  b.jabT = M.jab[two] * (0.75 + ctx.rng.next() * 0.5);
  if (dist < m.radius + NEAR && cfg.loco !== 'fly' && cfg.loco !== 'heads') addRing(h, m.x, ground(ctx, m.x, m.z), m.z, m.radius + 3.2, 0.6, m.dmg * 0.55, { color: 0xc01428 });   // too close: a short sweep around it
  else if (cfg.keep[1] < 9 && !b.move && !(b.around > 0)) b.burst = 0.75;   // a brawler does not throw, it comes
  else { b.jabW = 0.4; b.jabLead = ctx.rng.next() < M.lead[two] + 0.15; }
}
/** Flayed, it slips aside now and then instead of drifting along the same ring. */
export function slip(b, ctx) { if (b.phase !== 2 || b.n > 2 || (b.slipT ??= b.t + 3) > b.t) return; b.slipT = b.t + 3.5 + ctx.rng.next() * 3; b.slipS = ctx.rng.next() < 0.5 ? -1 : 1; b.slipK = 0.35; }
