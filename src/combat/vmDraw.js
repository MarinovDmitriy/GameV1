// How a Condemned weapon comes into the hands, one way each (viewmodelLayer.js, st.wake), what it does when it is looked at, and how it stirs when left alone.
// f(k, o, t): k 0..1 through the piece; o.p metres and o.r radians are added to the pose of the weapon and must be back at nothing at both ends of `idle`
// pieces and at k = 1. beats: [k, jolt, feed]: jaws, ribs and shards answer to jolt, the light in the hollows to feed (vmTime.js).
const cl = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), ez = (x) => { x = cl(x); return x * x * (3 - 2 * x); }, bump = (k, c, w) => Math.exp(-(((k - c) / w) ** 2)), out = (k, a = 0, b = 1) => 1 - (1 - cl((k - a) / (b - a))) ** 3, sin = Math.sin;
const chomp = (k, c) => bump(k, c - 0.035, 0.035) - 1.5 * bump(k, c + 0.03, 0.03);
export const DRAW = {
  // a bell: it swings on the wrist and tolls three times, each time lower
  carillon: { T: 1.35, soul: 0.62, beats: [[0.16, 1.1, 0.5], [0.44, 0.8, 0.3], [0.70, 0.5, 0.2]], f(k, o) { const a = (1 - k) ** 1.4 * Math.cos(k * 11.2) * (1 - bump(k, 0, 0.05)); o.r.z += 0.85 * a; o.r.y += 0.25 * a; o.p.x += 0.045 * a; o.p.y += 0.03 * Math.abs(a); o.r.x += 0.16 * bump(k, 0.16, 0.05) + 0.11 * bump(k, 0.44, 0.05); } },
  // it bites its way up to you
  skullmg: { T: 1.0, soul: 0.62, beats: [[0.20, 1.6, 0.3], [0.42, 1.6, 0.3], [0.66, 2.2, 0.7]], f(k, o) { const b = chomp(k, 0.20) + chomp(k, 0.42) + 1.5 * chomp(k, 0.66); o.r.x += 0.20 * b; o.p.z += 0.045 * b; o.p.y += 0.012 * b; o.r.z += 0.40 * ez(k * 5) * (1 - ez((k - 0.6) / 0.3)) + 0.05 * b; o.r.y += 0.2 * ez(k * 5) * (1 - ez((k - 0.6) / 0.3)); } },
  // raised like a cross, the wings open, then it is levelled at the world
  autodafe: { T: 1.45, soul: 0.62, beats: [[0.30, 1.5, 0.4], [0.38, 1.7, 0.5], [0.46, 1.7, 0.4], [0.80, 0.6, 0.1]], f(k, o, t) { const u = (k < 0.02 ? 1 : 1 - ez((k - 0.58) / 0.24)); o.r.x += 1.05 * u - 0.10 * bump(k, 0.84, 0.05); o.p.y += -0.10 * (1 - out(k, 0, 0.32)) + 0.05 * u; o.p.x -= 0.10 * u; o.p.z += 0.05 * u; o.r.z += 0.02 * u * sin(t * 47) * bump(k, 0.42, 0.14); } },
  // a hilt with nothing on it; then the night comes back to it, piece by piece
  nocturne: { T: 1.15, soul: 0.62, beats: [[0.02, 6.5, 0.1], [0.62, 0.4, 0.8]], hold: (k) => 6.5 * (1 - ez(k / 0.6)), f(k, o, t) { o.r.x -= 0.22 * (1 - ez(k / 0.5)); o.r.z += 0.25 * sin(Math.PI * cl(k / 0.75)); o.p.y += 0.02 * sin(Math.PI * cl(k / 0.75)); o.p.x += 0.003 * bump(k, 0.62, 0.05) * sin(t * 71); o.r.x += 0.12 * bump(k, 0.65, 0.05); } },
  // the scythe reaps the air before it lets itself be held
  reaper: { T: 1.0, soul: 0.62, beats: [[0.42, 1.2, 0.3], [0.78, 0.8, 0.4]], f(k, o) { const e = ez(k / 0.8); o.r.z += -1.9 * (1 - e); o.p.y += 0.05 * sin(Math.PI * cl(k / 0.8)); o.p.x -= 0.10 * sin(Math.PI * cl(k / 0.8)); o.p.z -= 0.06 * sin(Math.PI * cl(k / 0.8)); o.r.x += 0.14 * bump(k, 0.84, 0.06); } },
  // it is dropped into the hands from above: too heavy, it sinks, spits, and is hauled up
  doomsday: { T: 1.35, soul: 0.62, beats: [[0.24, 2.4, 0.9], [0.62, 0.7, 0.2]], f(k, o, t) { const d = 1 - cl(k / 0.24); o.p.y += 0.42 * d * d - 0.115 * bump(k, 0.31, 0.09) - 0.03 * bump(k, 0.52, 0.09); o.r.x += -0.30 * d - 0.24 * bump(k, 0.33, 0.10) + 0.09 * bump(k, 0.66, 0.12); o.r.z += 0.22 * d - 0.14 * bump(k, 0.36, 0.10); o.p.x += 0.004 * sin(t * 61) * bump(k, 0.27, 0.07); } },
  // one throat after another until all of them hold the note
  organ: { T: 1.5, soul: 0.62, beats: [[0.12, 0.5, 0.1], [0.24, 0.7, 0.15], [0.35, 0.9, 0.2], [0.45, 1.2, 0.3], [0.54, 1.7, 0.6], [0.62, 1.7, 0.4], [0.70, 1.5, 0.3]], f(k, o, t) { const n = cl(k / 0.6) * (1 - ez((k - 0.74) / 0.12)), s = ez(k / 0.18) * (1 - ez((k - 0.74) / 0.22)); o.r.z += 0.42 * s + 0.018 * n * n * sin(t * 57); o.r.y += 0.30 * s; o.r.x += 0.10 * s + 0.016 * n * n * sin(t * 43 + 1); o.p.x -= 0.05 * s; o.p.y += 0.02 * s + 0.03 * n * n; } },
  // the angel brings it: it hangs under the wings and is let go
  victoria: { T: 1.05, soul: 0.70, beats: [[0.56, 1.4, 0.7]], f(k, o, t) { const h = 1 - ez((k - 0.38) / 0.16); o.p.y += 0.075 * h * ez(k / 0.2) - 0.03 * bump(k, 0.60, 0.05); o.r.x += 0.30 * h - 0.14 * bump(k, 0.61, 0.06); o.r.z += 0.16 * h * sin(t * 2.6); o.r.y += 0.10 * h * sin(t * 1.9 + 1); } },
  // he has only just been cut in two
  sayonara: { T: 1.1, soul: 0.66, beats: [[0.12, 1.6, 0.8], [0.90, 1.0, 0.2]], f(k, o, t) { o.p.y -= 0.03 * bump(k, 0.12, 0.10); o.r.x += 0.10 * bump(k, 0.14, 0.09) - 0.05 * bump(k, 0.92, 0.05); o.p.x += 0.003 * sin(t * 67) * bump(k, 0.12, 0.08); } },
};
/** Left alone it does not lie still: a small part of its own movement now and then. */
export const STIR = { every: 11, f: { carillon: (k, o) => { o.r.z += 0.10 * sin(k * 12.57) * (1 - k); }, skullmg: (k, o) => { const b = chomp(k, 0.35) + chomp(k, 0.62); o.r.x += 0.06 * b; o.p.z += 0.012 * b; }, autodafe: (k, o) => { o.r.x += 0.07 * sin(Math.PI * k); }, nocturne: (k, o) => { o.r.z += 0.06 * sin(Math.PI * k); }, reaper: (k, o) => { o.r.z += 0.09 * sin(6.283 * k) * (1 - k); }, doomsday: (k, o, t) => { o.p.y -= 0.014 * sin(Math.PI * k); o.r.x += 0.006 * sin(t * 53) * sin(Math.PI * k); }, organ: (k, o, t) => { o.r.z += (0.05 + 0.006 * sin(t * 57)) * sin(Math.PI * k); }, victoria: (k, o) => { o.r.z += 0.05 * sin(Math.PI * k); }, sayonara: (k, o) => { o.r.x += 0.05 * bump(k, 0.4, 0.12); } }, T: 1.3, beat: 0.4 };
