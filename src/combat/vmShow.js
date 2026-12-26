// The two signature guns looked at on purpose: the beats of the show, one clock for the hands (viewmodelLayer.js) and for what is written over the view (ui/inscription.js). Seconds.
export const SHOW = {
  victoria: { T: 5.5, from: 0.95, write: [1.25, 2.15], again: [2.25, 2.85], strike: [3.15, 3.68], big: [3.76, 4.32], soak: [4.85, 5.45] },
  'victoria.x': { T: 5.5, write: [1.30, 2.05], again: [2.10, 2.60], strike: [2.72, 3.10], big: [3.14, 3.62], soak: [4.15, 4.75] },
  'victoria.y': { T: 5.8, write: [1.00, 1.75], again: [1.80, 2.40], strike: [2.66, 3.12], big: [3.20, 3.75], soak: [4.40, 5.00] },
  sayonara: { T: 4.6, write: [0.30, 1.20], again: [1.30, 2.10], strike: [2.42, 2.80], big: [2.90, 3.44], soak: [3.95, 4.55] },
  'sayonara.y': { T: 4.6, write: [0.30, 1.20], again: [1.30, 2.10], strike: [2.42, 2.80], big: [2.90, 3.44], soak: [3.95, 4.55] },   // the same clock, a third of the size (inscription.js: note)
};
/** Which show belongs to this gun in this skin. */
export const showOf = (gun, skin) => (SHOW[skin] ? skin : gun);
const cl = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), ez = (x) => { x = cl(x); return x * x * (3 - 2 * x); }, bump = (t, c, w) => Math.exp(-(((t - c) / w) ** 2)), sin = Math.sin;
/** How awake the name on the gun is during the show, 0..1: it fills as it is written. */
export const waking = (id, t) => { const S = SHOW[id]; return ez((t - S.write[0]) / (S.write[1] - S.write[0])) * (1 - ez((t - S.soak[0]) / 0.5)); };
/** The fit: the hands are thrown about while something is being crossed out, then shiver. → [side, up, twist] about -1..1 */
export function fit(id, t) {
  const S = SHOW[id], [a, b] = S.strike, on = ez((t - a) / 0.03) * (1 - ez((t - b) / 0.10)), hit = bump(t, S.big[0] + 0.05, 0.07), shiver = ez((t - b) / 0.1) * Math.exp(-Math.max(0, t - b) * 1.9);
  return [on * (sin(t * 47) + 0.6 * sin(t * 83 + 1)) * 0.6 + 0.16 * shiver * sin(t * 71), on * (sin(t * 59 + 2) * 0.7) - 1.2 * hit + 0.12 * shiver * sin(t * 63 + 1), on * (sin(t * 41 + 1) + 0.4 * sin(t * 97)) * 0.7 + 0.9 * hit + 0.14 * shiver * sin(t * 57)];
}
/** One gun held in both hands: the lettering is turned to the eye and kept there. g: Object3D, w: weight. */
export function poseOne(id, t, g, w) {
  const S = SHOW[id], k = ez((t - (S.from ?? 0)) / 0.42) * (1 - ez((t - S.soak[0] - 0.12) / 0.5)) * w, f = fit(id, t), breath = sin(t * 2.1) * 0.012, look = ez((t - S.again[0]) / 0.5) * 0.06;
  g.rotation.y += (0.80 + breath + look) * k + 0.050 * f[0] * w; g.rotation.z += (0.42 - look * 0.6) * k + 0.075 * f[2] * w; g.rotation.x += (0.16 + breath) * k + 0.045 * f[1] * w;
  g.position.x += -0.125 * k + 0.010 * f[0] * w; g.position.y += (0.066 + 0.004 * sin(t * 1.7)) * k + 0.010 * f[1] * w; g.position.z += 0.085 * k + 0.014 * Math.max(0, -f[1]) * w;
}
/** A pair: both are brought together and rolled so that the inner flanks can be read. sd: the side of this hand, -1 or 1. */
/** The turns round the trigger finger on the way into the show and out of it, one hand after the other. out: { a: angle, open: the fist } */
export function spinPair(id, t, sd, out) {
  const S = SHOW[id], d = sd > 0 ? 0 : 0.10, p = Math.min(1, Math.max(0, (t - 0.02 - d) / 0.40)), q = Math.min(1, Math.max(0, (t - S.soak[0] - 0.02 - d) / 0.50)), turn = (x) => 1 - (1 - x) ** 2.2, fist = (x, n) => ez(x / 0.14) * (1 - ez((x - n) / (1 - n)));
  out.a = -Math.PI * 2 * (turn(p) + 2 * turn(q)); out.open = Math.max(fist(p, 0.72), fist(q, 0.80)); out.lift = Math.sin(Math.PI * p) + Math.sin(Math.PI * q); return out;
}
export function posePair(id, t, h, sd, w) {
  const S = SHOW[id], k = ez((t - (sd > 0 ? 0.14 : 0.24)) / 0.42) * (1 - ez((t - S.soak[0] - 0.05) / 0.4)) * w, f = fit(id, t + sd * 0.013), br = sin(t * 2.2 + sd) * 0.012;
  h.position.x += (0.040 * k + 0.007 * f[0] * w) * sd; h.position.y += (0.062 + br * 0.4) * k + 0.009 * f[1] * w; h.position.z += 0.012 * k + 0.012 * Math.max(0, -f[1]) * w;
  h.rotation.y += sd * (0.46 * k) + 0.05 * f[0] * w; h.rotation.x += (0.10 + br) * k + 0.05 * f[1] * w; h.rotation.z += -sd * 0.10 * k + 0.09 * f[2] * w * sd;
}
