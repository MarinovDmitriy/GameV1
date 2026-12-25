// Victoria (Vika's gun). Nothing is ever taken from the hand that holds her: every round that lands and every kill fills her, a miss, a reload or a swap costs nothing.
// Full, she stops asking: VIOLENCE. For a few seconds she hits about twice as hard, needs no rounds, passes a VERDICT twice as often and lets less through to you; kills prolong it.
// Then she is empty and it starts over, so the peak is a moment and not a state: no endless top damage on a boss.
export const JUDGE = { base: 0.55, warm: 0.75, max: 1.05, full: 30, hit: 0.6, kill: 0.6, rage: 5, more: 0.2, most: 9, guard: 0.25 };
/** What the viewmodel reads: how full she is (0..30, running out during VIOLENCE), the seconds of VIOLENCE left. */
export const judged = { n: 0, rage: 0, petals: 0, load: 1 };   // load: how full the magazine in the hand is, 0..1

export const streakOf = (run) => run.streak ?? 0;
export const raging = (run) => (run.rage ?? 0) > 0;
export const judgeMul = (run) => raging(run) ? JUDGE.max : JUDGE.base + (JUDGE.warm - JUDGE.base) * Math.min(1, streakOf(run) / JUDGE.full);
/** Every how many rounds a VERDICT falls. */
export const verdictEvery = (run, w) => w.judge && raging(run) ? Math.ceil(w.verdict.every / 2) : w.verdict.every;
const show = (run) => { judged.n = streakOf(run); judged.rage = run.rage ?? 0; };
/** She is fed. Returns true when this was the drop that starts VIOLENCE. */
export function judge(run, kill = false) {
  if (raging(run)) { if (kill) { const d = Math.max(0, Math.min(JUDGE.more, JUDGE.most - (run.rageSum ?? JUDGE.rage))); run.rage += d; run.rageSum += d; } show(run); return false; }
  run.streak = Math.min(JUDGE.full, streakOf(run) + (kill ? JUDGE.kill : JUDGE.hit)); const on = run.streak > JUDGE.full - 1e-6;
  if (on) run.rage = run.rageSum = JUDGE.rage; show(run); return on;
}
/** One step: VIOLENCE runs out, and with it what she was fed. */
export function tickJudge(run, dt) { if (!raging(run)) return; run.rage = Math.max(0, run.rage - dt); run.streak = JUDGE.full * Math.min(1, run.rage / JUDGE.rage); show(run); }

// SAYONARA says goodbye. A round is a scratch, but every hit plants a petal on the one it struck; the reload tears them all off at once, and that is what kills.
// A flower is in full bloom at DUEL.max petals and stays so; a miss costs nothing, only one left alone withers. The goodbye bursts: those who stand close hear a share of it.
// Whoever dies with petals on hands a share of them to the nearest: see you in the next one.
// The second press of the reload on the beat (reload.js) makes the goodbye heavier.
export const DUEL = { body: 0.4, bye: 22, curve: 1.15, max: 15, keep: 4, wither: 0.15, pass: 0.6, near: 7, beat: 1.25, burst: 0.8, r: 4 };
/** Of her small bursts (every hit) and of VERDICT: main.js draws them as splinters and a line on the floor, never as a ball in front of the one she shoots at. */
export const HER = { hit: 0x5a2a9c, verdict: 0x8a5ae0 };
export const BYE_COLOR = 0x6a0a18;   // of the burst
export const petalsOf = (run) => run.petals ?? 0;
/** What n petals do when they are torn off, in rounds of this gun. */
export const farewellMul = (n) => DUEL.bye * (Math.min(n, DUEL.max) / DUEL.max) ** DUEL.curve;
/** The flowers of one hunter: marks = Map(body → { n, over, t, gen }). */
export const makeMarks = () => ({ map: new Map(), last: null });
const alive = (m, k) => m.active && m.state !== 'dead' && (m.gen ?? 0) === k.gen;
export function plant(M, m, n = 1) {
  m = m.linkTo ?? m; let k = M.map.get(m); if (!k || !alive(m, k)) M.map.set(m, k = { n: 0, t: 0, gen: m.gen ?? 0, x: m.x, z: m.z }); M.last = m; k.t = 0;
  return k.n = Math.min(DUEL.max, k.n + n);
}
/** One step. held: a reload is running, nothing withers. */
export function tickMarks(M, dt, held, bodies) {
  for (const [m, k] of M.map) {
    if (!alive(m, k)) { M.map.delete(m); const n = Math.floor(k.n * DUEL.pass); let to = null, d0 = DUEL.near; if (n) for (const o of bodies) { if (o === m || !o.active || o.state === 'dead' || o.state === 'spawn' || o.hidden || o.linkTo) continue; const d = Math.hypot(o.x - k.x, o.z - k.z); if (d < d0) { d0 = d; to = o; } } if (to) { const q = M.map.get(to); if (!q || q.n < DUEL.max) plant(M, to, Math.min(n, DUEL.max - (q?.n ?? 0))); } continue; }
    k.x = m.x; k.z = m.z; if (!held) { k.t += dt; while (k.t > DUEL.keep + DUEL.wither && k.n > 0) { k.t -= DUEL.wither; k.n--; } } if (k.n <= 0 && !(M.last === m && k.t < DUEL.keep)) M.map.delete(m);
  }
  if (M.last && !M.map.has(M.last)) { M.last = null; for (const [m, k] of M.map) if (!M.last || k.n > M.map.get(M.last).n) M.last = m; }
  return M.map.get(M.last)?.n ?? 0;
}
