// Ossuary Wyrm: the motion as numbers (no three.js, unit-tested). Everything follows from the distance crawled and from the state a
// co-op client also has: move, time in the move, phase. wyrm.js turns it into bones.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export const STRIDE = 3, LAG = 0.1;   // metres of crawl per step of a rib; steps between neighbours (ten vertebrae share one wave, it runs from tail to head)
/** Girth along the body, 0 neck … 1 tail tip. */
export const girth = (k) => (0.82 + 0.18 * ss(0, 0.18, k)) * (1 - 0.72 * ss(0.45, 1, k));

const FOOT = { z: 0, h: 0, down: false };
/** Claw of rib i: z = place along the body relative to its hip, h = 0..1 lift. While it is down, z runs back exactly as fast as the body
 *  goes forward, so the claw stands still on the floor. Small tail ribs reach less and hurry more. g: girth in metres. */
export function footAt(walk, i, side, g) {
  const a = Math.min(0.72 * g, STRIDE * 0.36), duty = 2 * a / STRIDE; let u = walk / STRIDE + i * LAG + (side < 0 ? 0.5 : 0); u -= Math.floor(u);
  FOOT.down = u < duty;
  if (FOOT.down) { FOOT.z = a - u * STRIDE; FOOT.h = 0; } else { const q = (u - duty) / (1 - duty); FOOT.z = -a + 2 * a * (q * q * (3 - 2 * q)); FOOT.h = Math.sin(q * Math.PI); }
  return FOOT;
}
/** The wave of the legs in the body: rises over planted ribs, −1..1. */
export const heave = (walk, i) => Math.sin(6.2832 * (walk / STRIDE + i * LAG));

/** Moves in which it rears up and slams its skull down: the moments of the blows. */
export function slams(move, red) {
  if (move === 'garden') return G1;
  if (move === 'thorns') return red ? T2 : T1;
  if (move === 'crescents') return red ? C2 : C1;
  return null;
}
const G1 = [0.8], T1 = [0, 1, 2, 3].map((k) => 1.25 + k * 0.7), T2 = [0, 1, 2, 3].map((k) => 1.25 + k * 0.55), C1 = [0, 1, 2].map((k) => 0.65 + k * 0.6), C2 = [0, 1, 2, 3, 4].map((k) => 0.65 + k * 0.6);
export const FALL = 0.17, TURN = 2.6;   // the skull needs this long from the top to the floor
const POSE = { up: 0, back: 0, side: 0, gape: 0, shake: 0, hit: -1, age: 1e9 };
/** Rearing at a moment of a move. up: 0 lying … 1 full height, below 0 pressed to the floor; back: the head drawn back, below 0 thrown forward;
 *  side: −1..1 to which hand it leans; gape: the jaw; shake; hit: index of the last blow, age: seconds since it. turnT: time in the phase change or −1. */
export function rearing(move, mt, red, turnT = -1) {
  const P = POSE; P.up = P.back = P.side = P.gape = P.shake = 0; P.hit = -1; P.age = 1e9;
  if (turnT >= 0) {   // coils down, climbs in three heaves, screams, and comes down with the blast
    const f = clamp((turnT - (TURN - FALL)) / FALL, 0, 1), up = ss(0.35, 0.8, turnT) * 0.45 + ss(0.85, 1.25, turnT) * 0.3 + ss(1.3, 1.65, turnT) * 0.25;
    P.up = (up - 0.12 * ss(0, 0.2, turnT) * (1 - ss(0.3, 0.5, turnT))) * (1 - f ** 2.2) - 0.22 * ss(0.8, 1, f); P.back = up * (1 - 1.5 * f); P.gape = ss(1.25, 1.7, turnT); P.shake = ss(0.4, 1.8, turnT) * (1 - f); return P;
  }
  if (move === 'arcLeap') {   // gathers itself, springs, and bites the floor where it lands
    if (mt < 0.35) { const k = ss(0, 0.27, mt) * (1 - ss(0.27, 0.35, mt)); P.up = -0.2 * k; P.back = k; P.gape = 0.5 * k; }
    else if (mt >= 1.8) { P.hit = 0; P.age = mt - 1.8; }
    return P;
  }
  if (move === 'coil') { if (mt >= 2.65) { P.hit = 0; P.age = mt - 2.65; } P.gape = mt < 1.9 ? 0.35 : mt < 2.6 ? 1 : 0; return P; }
  const hits = slams(move, red); if (!hits) return P;
  let k = 0; while (k < hits.length && mt >= hits[k]) k++;
  if (k) { P.hit = k - 1; P.age = mt - hits[k - 1]; const d = 1 - ss(0.1, 0.5, P.age); P.up = -0.22 * d; P.back = -0.5 * d; }   // it lies where it struck, then gathers again
  if (k === hits.length) return P;
  const from = k ? hits[k - 1] + 0.12 : 0, T = hits[k] - from, u = mt - from, f = clamp((mt - hits[k] + FALL) / FALL, 0, 1), top = k ? 0.72 : 1;
  const dip = k ? 0 : ss(0, 0.13 * T, u) * (1 - ss(0.13 * T, 0.32 * T, u)), rise = ss(0.14 * T * (k ? 0 : 1), 0.66 * T, u), hang = ss(0.6 * T, T - FALL, u);
  P.up = (P.up - 0.1 * dip) * (1 - rise) + top * rise * (1 - f ** 2.2) - 0.22 * ss(0.75, 1, f); P.back = P.back * (1 - rise) + 0.3 * dip + rise * (0.7 + 0.3 * hang) * (1 - f) - 0.5 * f;
  P.gape = rise * (0.45 + 0.55 * hang); if (move === 'crescents') P.side = (k % 2 ? 1 : -1) * rise * (1 - 2 * f);
  return P;
}
/** The shock of a blow runs down the body as a hump: height at s metres behind the skull, age seconds after the blow (peak about 1). */
export const ripple = (age, s) => { if (age > 1.2) return 0; const d = (s - 1.5 - 20 * age) / 1.9; return Math.exp(-age * 1.9 - d * d); };
/** The skull after a blow: rebounds and settles. */
export const jolt = (age) => (age > 0.9 ? 0 : Math.exp(-age * 6.5) * Math.sin(age * 19));

const rnd = (n) => { const v = Math.sin(n * 91.7 + 17.3) * 43758.5453; return v - Math.floor(v); };
const LIFE = { look: 0, sweep: 0, cock: 0, chatter: 0 };
/** What the skull does by itself at time t. look: 1 stares at its prey … 0 searches; sweep −1..1; cock: a sudden tilt of the head; chatter 0..1: the teeth. */
export function headLife(t, red) {
  const n = Math.floor(t / 1.7), u = t / 1.7 - n, w = red ? 1.1 : 2.9, c = Math.floor(t / w), q = t - c * w;
  LIFE.look = 1 - 0.85 * ss(4.6, 5.3, t % 8.2) * (1 - ss(7.3, 7.7, t % 8.2)); LIFE.sweep = Math.sin(t * 1.35) * 0.75 + Math.sin(t * 3.1) * 0.25;
  const a = rnd(n) < (red ? 0.8 : 0.5) ? rnd(n + 40) * 2 - 1 : 0, b = rnd(n - 1) < (red ? 0.8 : 0.5) ? rnd(n + 39) * 2 - 1 : 0; LIFE.cock = b + (a - b) * ss(0, 0.07, u);   // snaps, then holds
  LIFE.chatter = q < 0.42 ? Math.max(0, Math.sin(q * 45)) * (1 - q / 0.5) : 0;
  return LIFE;
}
/** Death: how much of the body still hangs together (1 … 0, the tail goes first, the skull last) and how high the front rears in its last breath. */
export const FALLS = 1.25;
export const holds = (t) => 1 - clamp((t - 0.12) / (FALLS - 0.12), 0, 1) ** 0.8;
export const agony = (t) => ss(0, 0.45, t);
