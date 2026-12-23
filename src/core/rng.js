// Seeded RNG (mulberry32) — deterministic runs for tests and replays.
export function makeRng(seed = Date.now() >>> 0) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    state: () => a,   // makeRng(state()) goes on exactly from here
    range: (lo, hi) => lo + (hi - lo) * next(),
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    weighted(obj) { // {key: weight}
      let total = 0; for (const k in obj) total += obj[k];
      let r = next() * total;
      for (const k in obj) { r -= obj[k]; if (r < 0) return k; }
      return Object.keys(obj).pop();
    },
  };
}
