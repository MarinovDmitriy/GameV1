// The world is simulated at a fixed 60 Hz; the screen may run at 144 or 240. Between two steps everything is drawn where it
// would be by now: `mark` remembers positions before a step, `begin(k)` puts bodies k of the way to the new ones for the
// frame, `end` puts the real positions back, so the simulation never sees a blended value.
const lerpAngle = (a, b, k) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2; return a + d * k; };

export function makeInterp(keys = ['x', 'y', 'z'], angles = ['yaw'], jump = 2.5) {
  const all = [...keys, ...angles], n = all.length, was = new WeakMap(), swapped = [];
  return {
    mark(o) { let r = was.get(o); if (!r) was.set(o, r = { a: new Float64Array(n), b: new Float64Array(n) }); for (let i = 0; i < n; i++) r.a[i] = o[all[i]] ?? 0; },
    begin(o, k) {
      const r = was.get(o); if (!r) return;   // born this step: drawn where it is
      if (Math.abs(o.x - r.a[0]) > jump || Math.abs(o.y - r.a[1]) > jump || Math.abs(o.z - r.a[2]) > jump) return;   // teleported, or the slot has a new owner
      for (let i = 0; i < n; i++) { const key = all[i], v = o[key]; if (typeof v !== 'number') continue; r.b[i] = v; o[key] = i < keys.length ? r.a[i] + (v - r.a[i]) * k : lerpAngle(r.a[i], v, k); }
      swapped.push(o);
    },
    end() { for (const o of swapped) { const r = was.get(o); for (let i = 0; i < n; i++) if (typeof o[all[i]] === 'number') o[all[i]] = r.b[i]; } swapped.length = 0; },
  };
}
