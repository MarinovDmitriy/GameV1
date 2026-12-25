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
