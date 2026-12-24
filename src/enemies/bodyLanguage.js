// Body language: what a creature does on top of its clip. Pure numbers (no three.js, no allocation per frame). For every creature near
// the camera drive() moves a few channels (chest, head, arms, whole body, belly) out of its state, bodyMatrices() turns them into five
// small matrices, and the vertex shader of skinnedMobs.js applies them after the skinning. It reads only what every machine has
// (state, speed, hit flash, boss move), so host, client and solo see the same thing.
export const CH = 21, POSE_W = 16;   // channels per creature; texels per creature in the pose texture (5 matrices × 3 rows + 1 spare)
const CP = 0, CY = 1, CR = 2, HP = 3, HY = 4, HR = 5, LP = 6, LY = 7, LR = 8, RP = 9, RY = 10, RR = 11;
export const RT = { pitch: 12, roll: 13, dy: 14, legs: 18, hang: 20 };   // the ones that go into the instance matrix: radians, radians, heights, radians
const BS = 15, BX = 16, BY = 17, BZ = 19;   // belly: size, swing sideways, stretch, swing forward

// lean: chest forward while moving · hunch: chest forward always · tilt: how far the neck hangs aside · tw: [head snaps per second, size]
// sp: [spasms of the whole body per second, size] · sway / twist: chest roll / yaw with the steps · limp: drop on every second step
// flail: loose arms · wind: how hard it cocks back and throws itself into a blow · arm: arms raised with it · hurt: how a hit bends it
// hang: floats as if hung by the neck: swings under its head after every start and stop, arms drift like a drowned man's
// plant: many legs on the floor: fits of the second phase do not tip the whole body
// shiver: constant tremble · stare: how much the head follows you · breath: size · float: tilts into its flight · rear: whole body back on the wind-up
const D = { lean: 0, hunch: 0, tilt: 0.12, tw: [0.4, 0.3], sp: [0.1, 0.5], sway: 0.05, twist: 0.05, limp: 0, flail: 0, wind: 0.25, arm: 0, hurt: 1, shiver: 0, stare: 0.8, breath: 0.03, float: 0, rear: 0, bob: 0, plant: 0, hang: 0 };
export const MANNER = {
  // --- the horde
  ghoul: { lean: 0.2, tilt: 0.35, tw: [0.9, 0.55], sp: [0.25, 1], sway: 0.1, twist: 0.12, limp: 0.035, flail: 0.35, wind: 0.42, arm: 0.3 },   // starved: head on a broken neck, arms trailing
  imp: { lean: 0.3, hunch: 0.12, tilt: 0.25, tw: [2.4, 0.5], sp: [0.5, 0.5], sway: 0.08, twist: 0.18, flail: 0.25, wind: 0.5, arm: 0.5, bob: 0.03 },   // a rat: never keeps its head still
  shieldbearer: { hunch: 0.2, tilt: 0.22, tw: [0.35, 0.4], sp: [0.15, 0.4], sway: 0.06, twist: 0.1, limp: 0.02, wind: 0.26, hurt: 0.45, rear: 0.06 },   // dead weight in plate
  acolyte: { lean: 0.2, hunch: 0.26, tilt: 0.55, tw: [0.55, 0.45], sp: [0.35, 0.7], sway: 0.03, twist: 0.04, flail: 0.08, wind: 0.4, arm: 0.25, stare: 1, float: 0.5 },   // head lies on the shoulder, eyes on you
  priest: { hunch: 0.5, lean: 0.1, tilt: 0.45, tw: [0.5, 0.6], sp: [0.3, 0.9], sway: 0.1, twist: 0.08, limp: 0.045, wind: 0.5, arm: 0.35, breath: 0.07 },   // coughs, drags a leg
  wraith: { tilt: 0.7, tw: [0.8, 0.8], sp: [0.2, 0.9], sway: 0, twist: 0, flail: 0.22, wind: 0.12, stare: 1, float: 1.3 },   // hangs like the drowned
  bloater: { lean: -0.1, tilt: 0.18, tw: [0.8, 0.35], sp: [0.4, 0.45], sway: 0.16, twist: 0.12, limp: 0.02, flail: 0, wind: 0, shiver: 0.01, breath: 0.05, belly: 1 },
  juggernaut: { hunch: 0.14, lean: 0.1, tilt: 0.1, tw: [0.25, 0.3], sp: [0.12, 0.6], sway: 0.12, twist: 0.12, wind: 0.34, hurt: 0.3, rear: 0.09, breath: 0.06 },
  flayed: { lean: 0.22, hunch: 0.08, tilt: 0.3, tw: [1.3, 0.6], sp: [0.9, 1.1], sway: 0.1, twist: 0.2, limp: 0.05, flail: 0.5, wind: 0.45, arm: 0.3, shiver: 0.01 },   // every step hurts
  champion: { lean: 0.16, tilt: 0.14, tw: [0.6, 0.35], sp: [0.2, 0.6], sway: 0.09, twist: 0.16, flail: 0.12, wind: 0.42, arm: 0.25, hurt: 0.7, breath: 0.06 },
  warden: { hunch: 0.12, tilt: 0.08, tw: [0.18, 0.55], sp: [0.06, 0.4], sway: 0.08, twist: 0.1, wind: 0.42, hurt: 0.2, rear: 0.14, breath: 0.04 },   // a statue that turns its head once, with a crack
  // --- the bosses
  bishop: { hunch: 0.1, tilt: 0.42, tw: [0.3, 0.55], sp: [0.18, 0.7], sway: 0, twist: 0, wind: 0.32, arm: 0.2, stare: 1, float: 0.8, hurt: 0.15, breath: 0.05 },
  matriarch: { tilt: 0.12, tw: [0.9, 0.35], sp: [0.4, 0.5], sway: 0.05, twist: 0.05, wind: 0.2, hurt: 0.12, rear: 0.16, stare: 0.5, breath: 0.05, bob: 0.008, plant: 1 },
  penitent: { hunch: 0.16, lean: 0.1, tilt: 0.2, tw: [0.35, 0.4], sp: [0.2, 0.5], sway: 0.12, twist: 0.12, limp: 0.03, wind: 0.32, hurt: 0.1, rear: 0.1, breath: 0.06 },
  bellwarden: { lean: 0.14, tilt: 0.12, tw: [0.3, 0.45], sp: [0.12, 0.6], sway: 0.05, twist: 0.12, wind: 0.34, hurt: 0.12, rear: 0.05, breath: 0.04 },
  moths: { tilt: 0.3, tw: [0.9, 0.5], sp: [0.35, 0.6], sway: 0, twist: 0, wind: 0.34, arm: 0.25, float: 1, hurt: 0.15, hang: 0.7 },
  choir: { tilt: 0.5, tw: [0.35, 0.6], sp: [0.15, 0.6], sway: 0, twist: 0, wind: 0.3, arm: 0.2, float: 0.8, stare: 1, hurt: 0.15, breath: 0.06, hang: 1 },
  stalker: { tw: [1.1, 0.25], sp: [0.5, 0.35], sway: 0, twist: 0, wind: 0, hurt: 0.1, rear: 0.13, stare: 0, bob: 0.006, plant: 0.8 },
  verdigris: { lean: 0.12, hunch: 0.06, tilt: 0.4, tw: [0.45, 0.6], sp: [0.4, 0.8], sway: 0.05, twist: 0.1, wind: 0.36, arm: 0.22, stare: 1, hurt: 0.15 },
  unlit: { lean: 0.14, hunch: 0.12, tilt: 0.24, tw: [0.35, 0.6], sp: [0.2, 0.7], sway: 0.08, twist: 0.14, wind: 0.36, arm: 0.2, hurt: 0.12, rear: 0.04, breath: 0.05 },
  herald: { hunch: 0.08, tilt: 0.3, tw: [0.3, 0.6], sp: [0.12, 0.6], sway: 0, twist: 0, wind: 0.36, arm: 0.15, float: 0.9, stare: 1, hurt: 0.12, breath: 0.04, hang: 0.6 },
  stag: { lean: 0.12, hunch: 0.1, tilt: 0.3, tw: [0.6, 0.45], sp: [0.35, 0.7], sway: 0.08, twist: 0.12, wind: 0.36, hurt: 0.12, rear: 0.08, breath: 0.07 },
  widow: { tilt: 0.6, tw: [0.25, 0.7], sp: [0.3, 0.7], sway: 0, twist: 0, wind: 0.34, arm: 0.15, float: 0.9, stare: 1, hurt: 0.15, breath: 0.06 },
  sixfold: { tilt: 0.45, tw: [0.3, 0.6], sp: [0.25, 0.6], sway: 0, twist: 0, wind: 0.3, arm: 0.12, float: 0.7, stare: 1, hurt: 0.12, breath: 0.05 },
  count: { lean: 0.08, tilt: 0.34, tw: [0.4, 0.7], sp: [0.15, 0.6], sway: 0.03, twist: 0.08, wind: 0.34, arm: 0.15, stare: 1, hurt: 0.15 },
  horn: { lean: 0.14, hunch: 0.14, tilt: 0.12, tw: [0.3, 0.35], sp: [0.15, 0.5], sway: 0.12, twist: 0.14, wind: 0.34, hurt: 0.1, rear: 0.09, breath: 0.07 },
  wing: { lean: 0.14, tilt: 0.4, tw: [0.9, 0.6], sp: [0.5, 0.8], sway: 0.07, twist: 0.12, wind: 0.4, arm: 0.25, hurt: 0.15, breath: 0.05 },
  duke: { lean: 0.06, tilt: 0.16, tw: [0.25, 0.5], sp: [0.12, 0.5], sway: 0.06, twist: 0.08, wind: 0.36, arm: 0.12, hurt: 0.1, rear: 0.05 },
  clutch: { hunch: 0.1, lean: 0.08, tilt: 0.2, tw: [0.5, 0.35], sp: [0.35, 0.6], sway: 0.12, twist: 0.12, wind: 0.32, hurt: 0.1, rear: 0.1, breath: 0.07 },
  hunter: { lean: 0.1, hunch: 0.06, tilt: 0.22, tw: [0.2, 0.5], sp: [0.1, 0.5], sway: 0.03, twist: 0.06, wind: 0.24, stare: 1, hurt: 0.15 },
  tyrant: { lean: 0.12, hunch: 0.08, tilt: 0.16, tw: [0.5, 0.4], sp: [0.3, 0.6], sway: 0.12, twist: 0.12, wind: 0.32, hurt: 0.1, rear: 0.1, breath: 0.07 },
};
for (const k in MANNER) MANNER[k] = { ...D, ...MANNER[k] };
export const DEFAULT = { ...D };

/** Which part of a swing to show `left` seconds before the blow. i = the moment of the blow in the clip, wind = the time there is for the
 *  wind-up. The last stretch runs at the speed `quick`, the time left over goes into the cocked pose before it: in fast, then it goes on
 *  deepening to the very end, it never stands still. */
export function windUp(left, i, wind, quick = 1.15) {
  if (left <= 0) return i - left;
  if (i >= wind) return Math.max(0, i - left);
  const f = Math.min(i, 0.3), tf = Math.min(wind * 0.8, f / quick);   // clip seconds of the blow itself, and how long they take
  if (left <= tf) return i - left * f / tf;
  const k = Math.min(1, Math.max(0, 1 - (left - tf) / Math.max(1e-3, wind - tf)));   // 0 → 1 over the wind-up
  return (i - f) * (0.62 * (1 - (1 - k) ** 2.4) + 0.38 * k);
}
/** The body in a blow, `u` seconds before it (negative: after), wu = length of the wind-up: 0 rest, about -0.8 coiled (deeper and deeper), -1.15 the
 *  last pull back, 1 at the blow, a little past it, then a slow heavy way back. */
export function swing(u, wu) {
  if (u > wu) return 0;
  if (u > 0) {
    const r = Math.min(0.17, wu * 0.28), p = Math.min(0.26, wu * 0.36), v = Math.max(u, r), k = 1 - v / wu, back = 0.58 * sm(k / 0.42) + 0.25 * k + 0.35 * sm((r + p - v) / p);
    if (u >= r) return -back; const q = 1 - u / r; return -back + (1 + back) * q * q;
  }
  const x = -u; if (x < 0.18) return 1 + 0.16 * Math.sin(x / 0.18 * Math.PI);
  return x < 2.4 ? Math.exp((0.18 - x) * 2.7) * Math.cos((x - 0.18) * 2.4) : 0;
}

/** Body memory of one creature. */
export const newBody = () => ({ ch: new Float32Array(CH), tw: 1, th: 0, hx: 0, hy: 0, hz: 0, tx: 0, ty: 0, tz: 0, sp: 2, cp: 0, cpv: 0, cr: 0, crv: 0, cy: 0, cyv: 0, fl: 0, tilt: 0, tiltT: 0, lk: 0, lp: 0, vf: 0, vs: 0, mv: 0, legs: 0, w: 0, wo: 0, wl: 0, ho: 0, tl: 0, pp: 0, pv: 0, qp: 0, qv: 0, by: 0, byv: 0, bx: 0, bxv: 0, bz: 0, bzv: 0, foot: 0, ovf: 0, t: 0 });
export function resetBody(B) { for (const k in B) if (typeof B[k] === 'number') B[k] = 0; B.ch.fill(0); B.tw = 0.3 + Math.random() * 2; B.sp = 1 + Math.random() * 3; B.tilt = Math.random() < 0.5 ? -1 : 1; B.t = Math.random() * 100; }

/** Seconds until a diver reaches you: ahead / side = you from where it is, along and across its flight, t since it took off. Somebody else's dive (you are
 *  not in its way): the usual moment. 0 = now, and it has missed or arrived at the latest after half a second. */
export function diveEta(ahead, side, t, speed, hitR) {
  if (t > 0.5) return 0; if (Math.abs(side) > 1.8 || ahead < -hitR) return Math.max(0, 0.32 - t);
  return Math.max(0, Math.hypot(Math.max(0, ahead), side) - hitR) / speed;
}
/** How full a bloater is, 0 … 1, for the share s of its wind-up: three heaves, each one bigger, each overshoots and settles. */
export function heave(s) {
  let g = 0; for (let i = 0; i < 3; i++) { const u = (s - HV[i]) / 0.2; if (u > 0) g += HW[i] * (1 - Math.exp(-3.2 * u) * Math.cos(4.2 * u)); }
  return g;
}
const HV = [0.02, 0.32, 0.62], HW = [0.2, 0.3, 0.5];

const rnd = () => Math.random() * 2 - 1, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sm = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
/** What drive() is told about this frame; one shared object, so nothing is allocated.
 *  left: seconds to the blow (negative after it, NaN: no blow) · wu: length of the wind-up · ph: phase of the steps · mv: 0 stands … 1 moves
 *  vf / vs: speed forward / to its left, 1 = its normal speed · legs: where the legs point from the chest · look / lookP: where you are from it
 *  hold: 0, or how far a long cast has come, 0 … 1 · mad: 0, or 1 in the second phase · flash: hit flash · amp: fades everything out with distance · swell: bloater 0…1 */
export const IN = { left: NaN, wu: 1, hold: 0, ph: 0, mv: 0, vf: 0, vs: 0, legs: 0, look: 0, lookP: 0, mad: 0, flash: 0, amp: 1, swell: 0, turn: 0 };
export function drive(B, M, o, dt) {
  const c = B.ch, t = (B.t += dt), mad = o.mad, k = (r) => 1 - Math.exp(-r * dt), big = M.hurt < 0.5 ? 0.6 : 1;
  B.mv += (o.mv - B.mv) * k(7); B.vf += (o.vf - B.vf) * k(5); B.vs += (o.vs - B.vs) * k(5); B.legs = o.legs;
  // the neck: snaps to a new angle at uneven moments, holds, lets go
  if ((B.tw -= dt * (1 + mad * 1.8)) <= 0) {
    const s = M.tw[1] * (0.45 + 0.75 * Math.random()) * (1 + mad * 0.5); B.tx = rnd() * s * 0.5; B.ty = rnd() * s; B.tz = rnd() * s * 1.1; B.th = 0.05 + Math.random() * 0.3;
    B.tw = Math.random() < 0.35 ? 0.09 + Math.random() * 0.1 : (0.3 + Math.random() * 1.6) / Math.max(0.05, M.tw[0]);   // often two or three in a row
  }
  B.th -= dt; const on = B.th > 0, hk = k(on ? 34 : 5);
  B.hx += ((on ? B.tx : 0) - B.hx) * hk; B.hy += ((on ? B.ty : 0) - B.hy) * hk; B.hz += ((on ? B.tz : 0) - B.hz) * hk;
  if ((B.tiltT -= dt) <= 0) { B.tiltT = 1.5 + Math.random() * 5; B.tilt = -B.tilt * (0.6 + 0.6 * Math.random()) || 1; B.tilt = clamp(B.tilt, -1.2, 1.2); }   // now and then the head falls onto the other shoulder
  // spasms and hits go into three springs of the chest
  if ((B.sp -= dt * (1 + mad * 1.6)) <= 0) { const s = M.sp[1] * (1 + mad * 0.4); B.cpv += rnd() * 3.2 * s; B.crv += rnd() * 3 * s; B.cyv += rnd() * 3.4 * s; B.sp = Math.random() < 0.3 ? 0.12 : (0.4 + Math.random() * 1.4) / Math.max(0.05, M.sp[0]); }
  if (o.flash > B.fl + 0.25) { const s = M.hurt * (0.7 + 0.6 * Math.random()); B.cpv -= 6.5 * s; B.crv += rnd() * 5 * s; B.cyv += rnd() * 7 * s; B.tz += rnd() * 0.5 * s; B.tx = -0.6 * s; B.th = Math.max(B.th, 0.09); }
  B.fl = o.flash;
  const h = Math.min(dt, 0.04), K = 150 * big, F = 13 * big;
  B.cpv += (-K * B.cp - F * B.cpv) * h; B.cp = clamp(B.cp + B.cpv * h, -0.6, 0.6); B.crv += (-K * B.cr - F * B.crv) * h; B.cr = clamp(B.cr + B.crv * h, -0.5, 0.5); B.cyv += (-K * B.cy - F * B.cyv) * h; B.cy = clamp(B.cy + B.cyv * h, -0.6, 0.6);
  // the blow (swing): it coils the whole time, weight going from foot to foot, trembles harder and harder, jerks back once more and lets go
  let w = o.left === o.left ? swing(o.left, o.wu) : 0; B.ho += (o.hold - B.ho) * k(o.hold > B.ho ? 6 : 9); B.tl += (B.tilt - B.tl) * k(3); const ho = B.ho;
  const src = o.left === o.left ? o.left : -9; if (src > B.wl + 0.05 || (src === -9 && B.wl !== -9)) B.wo = B.w - w; B.wl = src; B.wo *= Math.exp(-9 * dt); w = B.w = w + B.wo;   // a move that ends, or the next blow of a series: the swing dies away, it is not cut off
  const cock = Math.max(0, -w), hit = Math.max(0, w), ws = w * M.wind * (1 + mad * 0.3), back = Math.min(1, cock), tr = back * (0.006 + 0.02 * back * back) * Math.sin(t * 53) + 0.03 * back * Math.sin(t * 6.4), mv = B.mv, sn = Math.sin(o.ph), cs = Math.cos(o.ph), br = Math.sin(t * (1.5 + mad * 2.2) + B.tilt), still = 1 - mv, sh1 = still * Math.sin(t * 0.57), sh2 = still * Math.sin(t * 0.39 + 1.3);
  const thrash = mad * Math.min(1, 1.6 * Math.max(0, Math.sin(t * 1.9) * Math.sin(t * 0.83 + 1))), rock = mad * (0.6 + 0.4 * still), a = o.amp;   // second phase: fits of shaking the head like a dog, the body rocks, the arms claw at nothing
  const n1 = Math.sin(t * 9.7) + 0.7 * Math.sin(t * 15.1 + 2), n2 = Math.sin(t * 11.3 + 1) + 0.7 * Math.sin(t * 17.9), sh = (M.shiver + mad * 0.006 + o.swell * 0.05) * Math.sin(t * 61);
  // chest
  c[CP] = M.hunch + M.lean * mv * (1 + mad * 0.8) + mad * (0.12 + 0.05 * Math.sin(t * 2.7)) + B.cp + ws + tr + M.breath * br * (0.5 + 0.5 * still) + 0.35 * M.sway * mv * Math.cos(2 * o.ph);
  c[CY] = B.cy + M.twist * mv * cs * (1 + mad * 0.5) - B.legs * 0.72 + 0.35 * ws * B.tl + 0.06 * back * Math.sin(t * 2.1 + 1) + 0.09 * sh2;
  c[CR] = B.cr + M.sway * mv * sn * (1 + mad * 0.5) + sh + 0.07 * back * Math.sin(t * 2.9) + 0.06 * sh1 + rock * 0.09 * Math.sin(t * 3.1 + 0.8 * Math.sin(t * 1.3));
  // head
  const lp = clamp(o.lookP - c[CP] * 0.55, -0.6, 0.75), ly = clamp(o.look, -1.1, 1.1); B.lk += (ly - B.lk) * k(6); B.lp += (lp - B.lp) * k(6);
  const sniff = still * Math.max(0, Math.sin(t * 0.61 + B.tilt * 2)) ** 6;   // stands: lifts the muzzle and draws in your smell
  c[HP] = B.hx + B.lp * M.stare * 0.8 - sniff * (0.28 + 0.1 * Math.sin(t * 21)) - cock * 0.35 * (M.wind < 0 ? 1.6 : 1) + hit * 0.3 + thrash * 0.2 * n1;
  c[HY] = B.hy + B.lk * M.stare - B.legs * 0.28 + thrash * 0.45 * Math.sin(t * 23);
  c[HR] = B.hz + M.tilt * B.tilt * (0.55 + 0.45 * still) - c[CR] * 0.6 + thrash * 0.5 * Math.sin(t * 19 + 1);
  // arms: loose ones are thrown about by the steps, all of them rise with the wind-up and go down with the blow
  const cl = mad * 0.16 * (o.left === o.left ? 0.35 : 1), fa = M.flail * mv * (1 + mad * 0.5), up = M.arm * (hit * 0.5 - cock), sg = B.cpv * 0.02;
  c[LP] = fa * (0.45 * sn + 0.3 * n1) + up - sg - cl * (1 + 0.7 * n1); c[LY] = fa * 0.2 * n2; c[LR] = Math.abs(fa) * (0.35 + 0.22 * n2) + cock * M.arm * 0.4;
  c[RP] = fa * (-0.45 * sn + 0.3 * n2) + up - sg - cl * (1 + 0.7 * n2); c[RY] = -fa * 0.2 * n1; c[RR] = -Math.abs(fa) * (0.35 + 0.22 * n1) - cock * M.arm * 0.4;
  if (ho > 0.01) {   // a long cast: it breathes with the whole trunk, sways, the head sinks back, the arms climb, everything shakes harder toward the end
    const g = ho * (M.wind + 0.12) * 3.6, s1 = Math.sin(t * 2.3), s2 = Math.sin(t * 1.55 + 1), s3 = ho * ho * 0.016 * Math.sin(t * 47);
    c[CP] += g * (-0.09 + 0.09 * s1) + s3; c[CR] += g * 0.1 * s2; c[CY] += g * 0.08 * Math.sin(t * 1.1); c[HP] -= g * (0.2 * ho + 0.08 * s1) - 2 * s3; c[HR] += g * 0.16 * Math.sin(t * 1.9 + 2);
    c[LP] -= g * (0.12 + 0.13 * Math.sin(t * 2.3 - 0.9)); c[RP] -= g * (0.12 + 0.13 * Math.sin(t * 2.3 - 1.4)); c[LR] += g * 0.1 * (1 + s2); c[RR] -= g * 0.1 * (1 + s2);
  }
  // the whole body
  const drop = Math.max(0, sn);
  c[RT.pitch] = M.rear * (hit * 0.7 - cock) + M.float * 0.16 * B.vf + thrash * 0.05 * (1 - M.plant) * Math.sin(t * 13); c[RT.roll] = M.limp * 0.5 * mv * drop - M.float * 0.13 * B.vs + (M.float ? M.float * 0.03 * Math.sin(t * 0.9) : 0) + rock * 0.03 * (1 - M.plant) * Math.sin(t * 2.3);
  c[CP] += 2.2 * M.limp * mv * drop * drop; c[CR] += 1.6 * M.limp * mv * drop;   // a limp breaks in the back: dropping the whole body pushed its soles through the floor
  c[RT.dy] = M.bob * (1 - Math.abs(sn)) * mv + (M.float ? 0.012 * Math.sin(t * 1.1) : 0); c[RT.legs] = B.legs;
  c[RT.hang] = M.hang;
  if (M.hang) {   // two slow pendulums: they lag behind the flight and swing on after it; the arms and the head follow late
    const g = M.hang; B.pv += (-9 * (B.pp - 0.2 * M.float * B.vf) - 1.3 * B.pv) * h; B.pp = clamp(B.pp + B.pv * h, -0.3, 0.3); B.qv += (-9 * (B.qp + 0.18 * M.float * B.vs) - 1.3 * B.qv) * h; B.qp = clamp(B.qp + B.qv * h, -0.3, 0.3);
    c[RT.pitch] = M.rear * (hit * 0.7 - cock) + g * (B.pp + 0.05 * Math.sin(t * 0.83)); c[RT.roll] = g * (B.qp + 0.06 * Math.sin(t * 0.61 + B.tilt)) + rock * 0.03 * Math.sin(t * 2.3); c[RT.dy] = 0.014 * g * Math.sin(t * 1.1);
    const q = 1 - Math.min(1, back + hit); c[CP] -= g * 0.05 * B.pv; c[CR] -= g * (0.5 * B.qp + 0.06 * Math.sin(t * 0.61 + B.tilt - 0.9)); c[HR] += g * q * 0.16 * Math.sin(t * 0.47); c[HP] += g * q * 0.1 * Math.sin(t * 0.71 + 2);
    c[LP] += g * q * (0.22 * Math.sin(t * 0.79) - 0.07 * B.pv); c[RP] += g * q * (0.22 * Math.sin(t * 0.67 + 1.9) - 0.07 * B.pv); c[LR] += g * q * (0.12 * Math.sin(t * 0.53 + 1) + 0.06 * B.qv); c[RR] -= g * q * (0.12 * Math.sin(t * 0.59 + 2.6) - 0.06 * B.qv);
  }
  // belly: a sack of fluid that hangs from the ribs (bodyMatrices turns and stretches it about that edge, so it cannot come off). Every footfall
  // throws it down, the hips swing it a beat late, a stop or a blow sends it forward.
  if (M.belly) {
    const s = o.swell, left = sn > 0 ? 1 : 0, full = s > 0 ? heave(s) : 0, tight = 1 - 0.75 * Math.min(1, full);
    if (left !== B.foot) { B.foot = left; B.byv -= 1.25 * mv; B.bzv += 0.9 * mv; }
    B.byv += (-105 * B.by - 7 * B.byv - B.cpv * 0.25) * h; B.by = clamp(B.by + B.byv * h, -0.12, 0.09);
    B.bxv += (-52 * B.bx - 5 * B.bxv + 9 * mv * sn) * h; B.bx = clamp(B.bx + B.bxv * h, -0.24, 0.24);
    B.bzv += (-60 * B.bz - 5.5 * B.bzv - (B.vf - B.ovf) / Math.max(h, 1e-3) * 1.6 - B.cpv * 0.8) * h; B.bz = clamp(B.bz + B.bzv * h, -0.2, 0.22); B.ovf = B.vf;
    const gasp = still * Math.sin(t * 3.4 + Math.sin(t * 1.1));
    c[BS] = 1 + 0.6 * full + 0.03 * br + 0.05 * gasp + (s > 0 ? 0.018 * s * Math.sin(t * 47) : 0); c[BX] = B.bx * tight + 0.03 * sh1; c[BY] = B.by * tight; c[BZ] = (B.bz - 0.5 * c[CP]) * tight;   // stays plumb when the chest leans; drum-tight when full
    c[CP] -= 0.07 * gasp; c[HP] -= 0.14 * gasp;
    if (s > 0) { const q = sm((s - 0.45) / 0.25); c[CP] -= 0.16 * q; c[HP] -= 0.4 * q; c[HR] += 0.3 * Math.sin(t * 27) * s * s; c[LP] += q * 0.16 * n1; c[RP] += q * 0.16 * n2; c[LR] += q * (0.3 + 0.12 * n2); c[RR] -= q * (0.3 + 0.12 * n1); c[RT.roll] += 0.035 * Math.sin(t * 17) * q; }
  } else { c[BS] = 1; c[BX] = c[BY] = c[BZ] = 0; }
  if (a < 1) { for (let i = 0; i < CH; i++) c[i] *= a; c[BS] += 1 - a; }
  return c;
}

const R1 = new Float32Array(12), R2 = new Float32Array(12);
function rot(o, p, y, r, px, py, pz) {   // about the point: Ry · Rx · Rz, rows of a 3×4
  const cx = Math.cos(p), sx = Math.sin(p), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(r), sz = Math.sin(r);
  o[0] = cy * cz + sy * sx * sz; o[1] = -cy * sz + sy * sx * cz; o[2] = sy * cx; o[4] = cx * sz; o[5] = cx * cz; o[6] = -sx; o[8] = -sy * cz + cy * sx * sz; o[9] = sy * sz + cy * sx * cz; o[10] = cy * cx;
  o[3] = px - o[0] * px - o[1] * py - o[2] * pz; o[7] = py - o[4] * px - o[5] * py - o[6] * pz; o[11] = pz - o[8] * px - o[9] * py - o[10] * pz;
}
function mul(A, B, out, at) { for (let r = 0; r < 12; r += 4) { const a = A[r], b = A[r + 1], c = A[r + 2]; for (let i = 0; i < 4; i++) out[at + r + i] = a * B[i] + b * B[4 + i] + c * B[8 + i] + (i === 3 ? A[r + 3] : 0); } }
/** Channels → chest, head, left arm, right arm, belly. piv: chest, neck, left shoulder, right shoulder as they are this frame, xyz each, in
 *  units of the baked model (its height H). */
export function bodyMatrices(c, piv, H, out, at) {
  rot(R1, c[CP], c[CY], c[CR], piv[0], piv[1], piv[2]); for (let i = 0; i < 12; i++) out[at + i] = R1[i];
  rot(R2, c[HP], c[HY], c[HR], piv[3], piv[4], piv[5]); mul(R1, R2, out, at + 12);
  rot(R2, c[LP], c[LY], c[LR], piv[6], piv[7], piv[8]); mul(R1, R2, out, at + 24);
  rot(R2, c[RP], c[RY], c[RR], piv[9], piv[10], piv[11]); mul(R1, R2, out, at + 36);
  if (c[BS] === 1 && !c[BY]) { for (let i = 0; i < 12; i++) out[at + 48 + i] = R1[i]; return; }
  const s = c[BS], u = 1 + (s - 1) * 0.72, px = piv[0] + (piv[3] - piv[0]) * 0.62, py = piv[1] + (piv[4] - piv[1]) * 0.62, pz = piv[2] + (piv[5] - piv[2]) * 0.62 + 0.03 * H, sy = u - c[BY] * 2.2, sz = s + c[BY] * 1.1;   // hangs from the lower ribs
  rot(R2, -c[BZ], 0, c[BX], px, py, pz); for (let r = 0; r < 12; r += 4) { R2[r + 3] += R2[r] * px * (1 - u) + R2[r + 1] * py * (1 - sy) + R2[r + 2] * pz * (1 - sz); R2[r] *= u; R2[r + 1] *= sy; R2[r + 2] *= sz; }
  mul(R1, R2, out, at + 48);
}
