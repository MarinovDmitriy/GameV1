// Damage meter of the Trials. Pure.
export const STEP = 0.25, WINDOW = 5, REST = 3;

/** Damage meter: `dps` over the last five seconds, `avg` since the first hit; starts over after three quiet seconds. */
export function makeMeter() {
  const b = new Float64Array(WINDOW / STEP); let i = 0, at = 0, quiet = 1e9;
  const M = { total: 0, time: 0, best: 0, top: 0, dps: 0, avg: 0, live: false,
    hit(d) { if (!M.live) { b.fill(0); i = 0; at = 0; M.total = M.time = M.best = M.top = 0; M.live = true; } quiet = 0; b[i] += d; M.total += d; M.top = Math.max(M.top, d); },
    tick(dt) {
      if (!M.live) return; quiet += dt; if (quiet > REST) { M.live = false; return; }   // the last reading stays up
      M.time += dt; at += dt; let s = 0; for (const x of b) s += x;
      M.dps = s / Math.max(1, Math.min(WINDOW, M.time)); M.avg = M.total / Math.max(1, M.time); if (M.time >= 2) M.best = Math.max(M.best, M.dps);
      while (at >= STEP) { at -= STEP; i = (i + 1) % b.length; b[i] = 0; }
    } };
  return M;
}
