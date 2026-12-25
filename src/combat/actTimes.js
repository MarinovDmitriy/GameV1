// When what happens in the acts of worldActs.js: pure numbers, so that they can be tested.
const ease = (x) => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
export const ACT = { wings: 1.95, ring: 2.50, rest: 3.2, wait: 0.02 };
export function wingsAt(t) { return { here: ease(t / 0.24) * (1 - ease((t - 1.42) / 0.46)), open: ease((t - 0.04) / 0.32), shut: ease((t - 0.98) / 0.30), down: ease((t - 0.52) / 0.16) }; }
export function ringAt(t) { return { rise: 1.4 * ease(t / 0.55) * (1 - ease((t - 2.02) / 0.13)), rate: 2.1 + 2.4 * ease((t - 0.5) / 0.8), lit: ease((t - 0.08) / 0.35) * (1 - ease((t - 2.02) / 0.10)) }; }
/** CUT: how fast a shot ends a scene. FLY: how long after a verdict she tears loose, how long she stays out, how long the way home is. */
export const CUT = 0.13, FLY = { wait: 0.30, last: 2.0, home: 0.62 };
