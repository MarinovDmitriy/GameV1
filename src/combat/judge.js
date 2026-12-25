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

// SAYONARA is a duel, not a stream: he wants the head. A body shot is a scratch; every head gives a petal, a miss tears two off.
// The last round of the drum is the farewell: it carries all the petals at once, goes through everyone if there are enough, and has to land. Then the drum is empty again.
export const DUEL = { body: 0.13, petal: 0.7, max: 15, pierceAt: 8, head: 0.24 };
export const petalsOf = (run) => run.petals ?? 0;
export const farewellMul = (n) => Math.max(1, DUEL.petal * n);
/** Is this height on the body its head? Small things are mostly head, a singer of the Choir is all face, on the Wyrm only its skull counts. */
export function isHead(m, y) {
  if (m.linkTo && m.bossId === 'wyrm') return false; if (m.bossId === 'wyrm') return true;
  return y >= m.y + m.height * (1 - (m.bossId === 'choir' ? 0.45 : m.height < 1.5 ? 0.42 : DUEL.head));
}
/** r: 1 head, 0 body, -1 miss */
export function duel(run, r) { run.petals = Math.max(0, Math.min(DUEL.max, petalsOf(run) + (r > 0 ? 1 : r < 0 ? -2 : 0))); return run.petals; }
