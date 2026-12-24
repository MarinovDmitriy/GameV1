// Victoria judges the hand that holds her (Vika's idea): every round that lands in a row makes her hit harder, from next to nothing to the best gun there is.
// The base is very low. A miss halves the streak: a slip is forgiven, spraying is not. On average the streak settles near 2 at 50% accuracy, 5 at 70%, 11 at 85%.
// A boss is as wide as a door, so only the middle of its body adds to the streak; its edge neither adds nor breaks it.
export const JUDGE = { base: 0.15, max: 1.2, full: 30, core: 0.5, verdict: 8 };
/** What the viewmodel reads: the streak of the local hand. */
export const judged = { n: 0 };

export const judgeMul = (n) => JUDGE.base + (JUDGE.max - JUDGE.base) * Math.min(1, n / JUDGE.full);
export const streakOf = (run) => run.streak ?? 0;
/** 1 = lands, 0 = grazes a boss, -1 = miss. dir = ray, m = the first body it met (null: none). */
export function landed(eye, dir, m) {
  if (!m) return -1; if (!m.boss) return 1;
  const a = Math.hypot(dir[0], dir[2]); if (a < 1e-4) return 1;
  return Math.abs((m.x - eye.x) * dir[2] - (m.z - eye.z) * dir[0]) / a <= m.radius * JUDGE.core ? 1 : 0;
}
export function judge(run, r) { const n = streakOf(run); judged.n = run.streak = r > 0 ? Math.min(JUDGE.full, n + 1) : r < 0 ? n >> 1 : n; return run.streak; }
