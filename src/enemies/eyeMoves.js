// Curves of the flying eyes' attack tells (drawn by eyeMobs.js), all on the simulation's own clock.
/** The gazer's charge for the share u of its wind-up: rears back (0 … 1), hangs there without a tremor for the last fifth. */
export const rear = (u) => { const x = Math.min(1, Math.max(0, u / 0.6)); return 1 - (1 - x) ** 3; };
/** The weeper fills in three gulps, each one overshoots and sinks back a little. 0 … 1 for the share u of its wind-up. */
export const gulp = (u) => { let g = 0; for (let i = 0; i < 3; i++) { const x = (u - i * 0.3) / 0.25; if (x > 0) g += 0.333 * (1 - Math.exp(-3.5 * x) * Math.cos(4 * x)); } return g; };
/** How hard a spat globe still throws the weeper back, t seconds after the first of n shots that come every gap seconds. */
export const spit = (t, n, gap) => { const i = Math.min(n - 1, Math.floor(t / gap)); return i < 0 ? 0 : Math.exp(-9 * (t - i * gap)); };
