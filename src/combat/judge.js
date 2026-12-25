// Victoria judges the hand that holds her (Vika's idea): every round that lands in a row makes her hit harder, from next to nothing to the best gun there is.
// Every magazine (50 rounds) starts from nothing again, hit or miss, so the peak is a moment and not a state: no endless top damage on a boss.
// The base is very low. A miss halves the streak: a slip is forgiven, spraying is not. On average the streak settles near 2 at 50% accuracy, 5 at 70%, 11 at 85%.
// A boss is as wide as a door, so only the middle of its body adds to the streak; its edge neither adds nor breaks it.
export const JUDGE = { base: 0.1, max: 1.5, curve: 1.35, full: 30, core: 0.5, verdict: 8 };
/** What the viewmodel reads: the streak of the local hand. */
export const judged = { n: 0, petals: 0, load: 1 };   // load: how full the magazine in the hand is, 0..1

export const judgeMul = (n) => JUDGE.base + (JUDGE.max - JUDGE.base) * Math.min(1, n / JUDGE.full) ** JUDGE.curve;
export const streakOf = (run) => run.streak ?? 0;
/** 1 = lands, 0 = grazes a boss, -1 = miss. dir = ray, m = the first body it met (null: none). */
export function landed(eye, dir, m) {
  if (!m) return -1; if (!m.boss) return 1;
  const a = Math.hypot(dir[0], dir[2]); if (a < 1e-4) return 1;
  return Math.abs((m.x - eye.x) * dir[2] - (m.z - eye.z) * dir[0]) / a <= m.radius * JUDGE.core ? 1 : 0;
}
export function newMag(run) { judged.n = run.streak = 0; }
export function judge(run, r) { const n = streakOf(run); judged.n = run.streak = r > 0 ? Math.min(JUDGE.full, n + 1) : r < 0 ? n >> 1 : n; return run.streak; }

// SAYONARA says goodbye. A round is a scratch, but every hit plants a petal on the one it struck; the reload tears them all off at once, and that is what kills.
// A flower is in full bloom at DUEL.max petals. For DUEL.ripe more hits it stands, after that every hit knocks one off again: who empties the drum into one body has nothing left to say.
// A miss tears two off the last one struck; left alone they wither. Whoever dies with petals on hands a share of them to the nearest: see you in the next one.
// The second press of the reload on the beat (reload.js) makes the goodbye heavier.
export const DUEL = { body: 0.3, bye: 18, curve: 1.6, max: 15, ripe: 6, keep: 3, wither: 0.15, miss: 2, pass: 0.6, near: 7, beat: 1.25 };
export const petalsOf = (run) => run.petals ?? 0;
/** What n petals do when they are torn off, in rounds of this gun. */
export const farewellMul = (n) => DUEL.bye * (Math.min(n, DUEL.max) / DUEL.max) ** DUEL.curve;
/** The flowers of one hunter: marks = Map(body → { n, over, t, gen }). */
export const makeMarks = () => ({ map: new Map(), last: null });
const alive = (m, k) => m.active && m.state !== 'dead' && (m.gen ?? 0) === k.gen;
export function plant(M, m, n = 1) {
  m = m.linkTo ?? m; let k = M.map.get(m); if (!k || !alive(m, k)) M.map.set(m, k = { n: 0, over: 0, t: 0, gen: m.gen ?? 0, x: m.x, z: m.z }); M.last = m; k.t = 0;
  for (; n > 0; n--) if (k.n < DUEL.max && !k.over) k.n++; else if (++k.over > DUEL.ripe) k.n = Math.max(0, k.n - 1); return k.n;
}
export function slip(M) { const k = M.map.get(M.last); if (k) k.n = Math.max(0, k.n - DUEL.miss); }
/** One step. held: a reload is running, nothing withers. */
export function tickMarks(M, dt, held, bodies) {
  for (const [m, k] of M.map) {
    if (!alive(m, k)) { M.map.delete(m); const n = Math.floor(k.n * DUEL.pass); let to = null, d0 = DUEL.near; if (n) for (const o of bodies) { if (o === m || !o.active || o.state === 'dead' || o.state === 'spawn' || o.hidden || o.linkTo) continue; const d = Math.hypot(o.x - k.x, o.z - k.z); if (d < d0) { d0 = d; to = o; } } if (to) { const q = M.map.get(to); if (!q || q.n < DUEL.max) plant(M, to, Math.min(n, DUEL.max - (q?.n ?? 0))); } continue; }
    k.x = m.x; k.z = m.z; if (!held) { k.t += dt; while (k.t > DUEL.keep + DUEL.wither && k.n > 0) { k.t -= DUEL.wither; k.n--; } } if (k.n <= 0 && !(M.last === m && k.t < DUEL.keep)) M.map.delete(m);
  }
  if (M.last && !M.map.has(M.last)) { M.last = null; for (const [m, k] of M.map) if (!M.last || k.n > M.map.get(M.last).n) M.last = m; }
  return M.map.get(M.last)?.n ?? 0;
}
