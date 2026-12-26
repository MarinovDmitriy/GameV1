// When what happens in the acts of worldActs.js: pure numbers, so that they can be tested.
const ease = (x) => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
export const ACT = { wings: 1.95, ring: 2.50, wait: 0.02 };
export function wingsAt(t) { return { here: ease(t / 0.24) * (1 - ease((t - 1.42) / 0.46)), open: ease((t - 0.04) / 0.32), shut: ease((t - 0.98) / 0.30), down: ease((t - 0.52) / 0.16) }; }
export function ringAt(t) { return { rise: 1.4 * ease(t / 0.55) * (1 - ease((t - 2.02) / 0.13)), rate: 2.1 + 2.4 * ease((t - 0.5) / 0.8), lit: ease((t - 0.08) / 0.35) * (1 - ease((t - 2.02) / 0.10)) }; }
/** Is a kill with this many seconds of VIOLENCE left its last one, as far as one can tell? */
export const lastKill = (rage) => rage > 0 && rage < 1.0;
/** CUT: how fast a shot ends a scene. FLY: home: how long the way back is, lead: the hands have her this long after she was called, again: with less of VIOLENCE left than this it is not worth letting go once more. */
export const CUT = 0.13, FLY = { home: 0.62, lead: 0.42, again: 1.2 };
/** What she does, by the seconds of VIOLENCE left: 'out' (tear loose), 'home' (be called back), 'turn' (she was on her way and there is more to kill) or null. out: is she loose, back: seconds since she was called, or -1. */
export const flight = (rage, out, back) => (!out ? (rage > FLY.again ? 'out' : null) : back < 0 ? (rage <= FLY.lead ? 'home' : null) : rage > FLY.lead + 0.45 && back < 0.3 ? 'turn' : null);
/** The headsman of "After You" (hangman.js). t: since he began to rise, c: since the blade was let go (-1: not yet), gone: since he was called off for nothing (-1: no).
 *  here, rise, lift (the arm with the rope), offer (the other one), look, bow: 0..1. drop: is the arm on its way down; fall: how far, it goes a little past 1 and comes back once, an arm has weight; blow, nod, sinks: what that does to his back, his head and his knees, each later than the one before. */
export const HANG = { stay: 2.6, all: 2.25, rest: 6 };
const thud = (t, a, k) => (t <= 0 ? 0 : t < a ? ease(t / a) : Math.exp(-(t - a) * k) * (1 + (t - a) * k));
export function hangmanAt(t, c, gone) {
  const f = c < 0 ? 0 : (c - 0.004) / 0.094, s = c - 0.098, out = gone >= 0 ? ease(gone / 0.35) : ease((c - 1.62) / 0.58);
  return { here: ease(t / 0.34) * (1 - out), rise: ease(t / 0.55) * (1 - 0.35 * out), lift: ease((t - 0.10) / 0.40), drop: c > 0 ? 1 : 0, fall: f <= 0 ? 0 : f < 1 ? f ** 1.9 : 1 + 0.075 * Math.exp(-s * 5.5) * Math.sin(s * 13), offer: ease((t - 0.22) / 0.36) * (1 - ease((c - 0.72) / 0.55)), blow: c < 0 ? 0 : thud(c - 0.05, 0.13, 6), nod: c < 0 ? 0 : thud(c - 0.10, 0.16, 7), sinks: c < 0 ? 0 : 0.35 * thud(c - 0.08, 0.14, 7), look: ease((c - 0.42) / 0.42), bow: ease((c - 0.92) / 0.68) };
}
/** Whom he comes for: the one who carries most and stands in sight. marks: body → { n }. Null when the goodbye is too small for him. fx, fz: where one looks. */
export function hangmanFor(marks, x, z, fx, fz, least = 8) {
  let sum = 0, best = null, w = -1e9; for (const [m, k] of marks) { if (!m.active || m.state === 'dead') continue; sum += k.n * (m.boss || m.elite ? 2 : 1); const dx = m.x - x, dz = m.z - z, d = Math.hypot(dx, dz) || 1; if (d < 2.6 || d > 34 || (dx * fx + dz * fz) / d < 0.62) continue; const v = k.n + (m.boss ? 20 : m.elite ? 6 : 0) - d * 0.25; if (v > w) { w = v; best = m; } } return sum >= least ? best : null;
}
