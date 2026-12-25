// The Unburied: a sword that is not held. The cursed hand gives the order (two fingers straight, the others folded) and the
// blade obeys a moment later. Everything is a pure function of time between two poses, so a cut can be asked for again at any
// time (the ribbon does it), and a new order always starts from wherever hand and steel are now.
// Space: the viewmodel group (camera space, metres). Blade: tip -Z, flat faces ±Y, guard at the origin.
import * as THREE from 'three';
import { pull, turn } from '../muscle.js';
import { makeCourse } from './course.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => x * x * x * (x * (6 * x - 15) + 10), out3 = (x) => 1 - (1 - x) ** 3;
const _x = V(0, 0, 0), _y = V(0, 0, 0), _z = V(0, 0, 0), _m = new THREE.Matrix4();
/** Orientation with -Z along d and +Y as near to n as possible. */
export function aimQuat(d, n, out) {
  _z.copy(d).normalize().negate(); _y.copy(n).addScaledVector(_z, -n.dot(_z));
  if (_y.lengthSq() < 1e-6) _y.set(Math.abs(_z.y) < 0.9 ? 0 : 1, Math.abs(_z.y) < 0.9 ? 1 : 0, 0).addScaledVector(_z, -(Math.abs(_z.y) < 0.9 ? _z.y : _z.x));
  _y.normalize(); _x.crossVectors(_y, _z); return out.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
}
const pose = (p, d, n) => ({ s: 1, p: V(...p), q: aimQuat(V(...d), V(...n), new THREE.Quaternion()) });

// ---------------------------------------------------------------- the cuts
// A cut is a turn in one plane: u(a) = fwd·cos a + side·sin a, the guard on a small circle round c, the tip on a big one. The
// plane's normal is the flat of the blade, so the edge leads all the way and there is no axis to flip.
// at(k, o, e): 0 = the edge starts to move, 1 = it is through; a little past 1 is the follow-through. e = where the order sends it:
// { D: metres to the middle of the cut, S: width of the path out there (the blade itself never grows), L: how far a line may run }.
const tU = V(0, 0, 0), tF = new THREE.Quaternion(), AXZ = V(0, 0, 1), AXX = V(1, 0, 0);
/** c: middle of the cut, [x, y] in metres off the line of sight; r: grip radius in blade sizes. */
const arc = (c, r, side, fwd, a0, a1) => {
  const f = V(...fwd).normalize(), s = V(...side); s.addScaledVector(f, -s.dot(f)).normalize(); const n = V(0, 0, 0).crossVectors(f, s).normalize();
  const low = n.y > 0.3 || (Math.abs(n.y) <= 0.3 && n.x < 0) ? -1 : 1;   // the plane is moved off the eye, downwards or to the right: a cut seen edge-on is a thread
  return (k, o, e) => { const a = a0 + (a1 - a0) * k; tU.copy(f).multiplyScalar(Math.cos(a)).addScaledVector(s, Math.sin(a)); o.s = e.S; o.p.set(c[0], c[1] - 0.06 * e.D, -e.D).addScaledVector(n, low * 0.20 * e.D).addScaledVector(tU, r * e.S); aimQuat(tU, n, o.q); return o; };
};
/** A wheel: out along the line and home again by the other side, spinning flat in its own plane. w: half width of the loop, by its length. */
const disc = (n0, w, y, turns) => {
  const n = V(...n0).normalize(), f = V(0, 0, -1).addScaledVector(n, n.z).normalize(), s = V(0, 0, 0).crossVectors(n, f);
  return (k, o, e) => { const c = Math.min(1, k), out = Math.sin(Math.PI * c), a = turns * 2 * Math.PI * k; tU.copy(f).multiplyScalar(Math.cos(a)).addScaledVector(s, Math.sin(a)); o.s = 1 + (e.S - 1) * Math.min(1, out * 1.6);
    o.p.set(0.5 * (1 - out) + w * e.D * Math.sin(2 * Math.PI * c), -0.3 * (1 - out) + (y - 0.05 * e.D) * out, -1.5 - (e.D * 1.25 - 1.5) * out).addScaledVector(tU, -0.35 * o.s); aimQuat(tU, n, o.q); return o; };
};
// A thrust runs down a line and turns about itself on the way.
const thrust = (a, n, turn) => { const A = V(...a), B = V(0, 0, 0), q = new THREE.Quaternion(); return (k, o, e) => { B.set(0, -0.12, -e.L); aimQuat(tU.subVectors(B, A), V(...n), q); o.p.lerpVectors(A, B, k); o.q.copy(q).multiply(tF.setFromAxisAngle(AXZ, turn * Math.min(1, k))); o.s = 1 + (e.S - 1) * Math.min(1, k * 1.5); return o; }; };
// The axe of the scaffold: it stands over the place, point down, and drops.
// From far above: it climbs over the place with the point to the sky, hangs there for a breath, tumbles and comes down with everything it weighs.
const fall = (h, lean, a0, a1) => { const n = V(1, 0, 0), m = V(0, 0, 0); return (k, o, e) => {
  const c = Math.min(1, k), d = c * c * (0.35 + 0.65 * c), far = e.D + 0.72 * e.S, a = a0 + (a1 - a0) * (0.25 * c + 0.75 * c * c); o.s = e.S * 1.12; n.set(Math.cos(lean), Math.sin(lean), 0);
  m.set(lean * 0.55 * far * (1 - d), h * (e.H ?? 0.84) * far * (1 - d) - 0.10 * far * d - 0.25 * (k - c), -far); tU.set(-Math.sin(lean) * Math.sin(a), Math.cos(lean) * Math.sin(a), -Math.cos(a)); aimQuat(tU, n, o.q); o.p.copy(m).addScaledVector(tU, -0.5 * o.s); return o; }; };
const drop = (h, z, n) => (k, o, e) => { o.s = e.S; o.p.set(0.05 * e.D, h * e.S * (1 - k) - 0.35 * k, -e.D * z); aimQuat(tU.set(-0.04, -1, 0.10), V(...n), o.q); return o; };
// ---------------------------------------------------------------- the hands
// A gesture is a line drawn through the air, not two poses: every hand has a list of places [when, where, fingers, back of the hand, what the fingers say].
// when: up to 1 = part of the time until the steel arrives, beyond it = seconds after. Between the places the hand never stops; the last one flows into rest.
const G1 = (...K) => K.map(([t, p, d, n, sign]) => ({ t, sign, ...pose(p, d, n) }));
const HANDS = {
  r: { R: G1([0.45, [0.31, -0.12, -0.42], [0.55, 0.80, -0.25], [0.75, -0.35, 0.50], 'bloom'], [1, [0.10, -0.19, -0.53], [-0.52, 0.18, -0.83], [0.10, 0.95, 0.25], 'seal'], [1.20, [0.03, -0.27, -0.49], [-0.80, -0.20, -0.55], [-0.10, 0.95, -0.25], 'loose'], [1.48, [0.16, -0.30, -0.45], [-0.20, 0.30, -0.93], [0.30, 0.88, 0.35], 'bloom'], [1.72, [0.29, -0.21, -0.43], [0.34, 0.70, -0.62], [0.70, 0.22, 0.68], 'orchid']) },   // drawn out like a veil, across, and scooped home from below
  l: { R: G1([0.45, [0.06, -0.26, -0.46], [-0.80, 0.18, -0.57], [0.10, 0.96, 0.20], 'loose'], [1, [0.28, -0.17, -0.51], [0.34, 0.52, -0.78], [0.55, 0.50, 0.66], 'palm'], [1.20, [0.37, -0.11, -0.43], [0.68, 0.64, -0.35], [0.42, -0.10, 0.90], 'orchid'], [1.48, [0.29, -0.23, -0.42], [0.10, 0.88, -0.45], [0.75, 0.20, 0.62], 'bloom'], [1.72, [0.17, -0.31, -0.46], [-0.18, 0.35, -0.92], [0.34, 0.87, 0.36], 'loose']) },   // the back of the hand opens a curtain
  up: { R: G1([0.55, [0.23, -0.05, -0.45], [0.05, 0.99, -0.05], [0.62, 0.0, 0.78], 'seal'], [1, [0.16, -0.31, -0.51], [-0.14, -0.28, -0.95], [0.32, 0.90, -0.28], 'seal'], [1.24, [0.25, -0.31, -0.45], [0.10, 0.05, -1.0], [0.50, 0.85, 0.10], 'loose'], [1.50, [0.30, -0.22, -0.42], [0.20, 0.85, -0.45], [0.75, 0.10, 0.65], 'orchid']) },
  low: { R: G1([0.40, [0.19, -0.37, -0.45], [-0.10, -0.28, -0.95], [0.30, 0.92, -0.20], 'claw'], [1, [0.24, -0.13, -0.49], [0.05, 0.96, -0.25], [0.72, 0.05, 0.69], 'orchid'], [1.22, [0.33, -0.08, -0.43], [0.52, 0.84, -0.10], [0.62, -0.30, 0.72], 'bloom'], [1.50, [0.28, -0.24, -0.44], [0.0, 0.75, -0.66], [0.70, 0.40, 0.58], 'orchid']) },
  push: { R: G1([0.45, [0.28, -0.29, -0.38], [0.20, 0.62, -0.75], [0.80, 0.40, 0.42], 'bloom'], [1, [0.12, -0.19, -0.60], [-0.10, 0.32, -0.94], [0.40, 0.86, 0.32], 'seal'], [1.22, [0.20, -0.12, -0.52], [0.22, 0.75, -0.62], [0.72, 0.15, 0.67], 'palm'], [1.50, [0.31, -0.20, -0.42], [0.45, 0.70, -0.55], [0.60, 0.10, 0.78], 'orchid']) },
  flick: { R: G1([0.35, [0.14, -0.25, -0.46], [-0.60, 0.40, -0.68], [0.20, 0.90, 0.35], 'orchid'], [0.75, [0.22, -0.12, -0.49], [0.05, 0.92, -0.38], [0.70, 0.20, 0.68], 'one'], [1.08, [0.34, -0.20, -0.46], [0.60, 0.35, -0.72], [0.50, 0.40, 0.76], 'bloom'], [1.34, [0.23, -0.29, -0.47], [-0.08, 0.10, -0.99], [0.35, 0.92, 0.10], 'palm']) },   // a ring drawn with the wrist
  // The gestures of the moon: every one of them is a circle, drawn with the wrist and finished by the fingers.
  moon: { R: G1([0.30, [0.33, -0.22, -0.43], [0.50, 0.62, -0.60], [0.62, 0.05, 0.78], 'bloom'], [0.62, [0.22, -0.06, -0.47], [-0.05, 0.99, -0.12], [0.62, 0.10, 0.78], 'orchid'], [1, [0.06, -0.19, -0.54], [-0.50, 0.30, -0.81], [0.28, 0.92, 0.27], 'seal'], [1.20, [0.13, -0.32, -0.49], [-0.12, 0.02, -0.99], [0.30, 0.94, 0.12], 'loose'], [1.46, [0.31, -0.25, -0.43], [0.42, 0.55, -0.72], [0.66, 0.25, 0.70], 'bloom'], [1.74, [0.25, -0.17, -0.45], [0.05, 0.90, -0.43], [0.72, 0.15, 0.67], 'orchid']) },
  ebb: { R: G1([0.30, [0.10, -0.31, -0.48], [-0.30, 0.10, -0.95], [0.20, 0.96, 0.18], 'loose'], [0.62, [0.04, -0.16, -0.50], [-0.52, 0.62, -0.58], [0.30, 0.55, 0.78], 'orchid'], [1, [0.22, -0.06, -0.52], [0.12, 0.90, -0.42], [0.66, 0.18, 0.73], 'seal'], [1.20, [0.35, -0.15, -0.45], [0.58, 0.62, -0.53], [0.55, 0.05, 0.83], 'bloom'], [1.46, [0.27, -0.30, -0.44], [0.12, 0.22, -0.97], [0.45, 0.86, 0.25], 'palm'], [1.74, [0.17, -0.25, -0.47], [-0.18, 0.62, -0.76], [0.55, 0.52, 0.66], 'orchid']) },
  tides: { R: G1([0.34, [0.27, -0.10, -0.47], [0.30, 0.90, -0.30], [0.58, 0.05, 0.81], 'bloom'], [0.70, [0.08, -0.08, -0.50], [-0.40, 0.88, -0.25], [0.45, 0.12, 0.88], 'orchid'], [1, [0.10, -0.24, -0.57], [-0.28, 0.25, -0.93], [0.30, 0.92, 0.25], 'seal'], [1.26, [0.32, -0.25, -0.46], [0.50, 0.30, -0.81], [0.52, 0.66, 0.54], 'palm'], [1.60, [0.35, -0.13, -0.43], [0.45, 0.80, -0.40], [0.60, 0.05, 0.80], 'bloom']),
    L: G1([0.34, [0.12, -0.32, -0.45], [-0.20, 0.10, -0.97], [0.20, 0.96, 0.18], 'loose'], [0.70, [0.31, -0.29, -0.44], [0.40, 0.35, -0.85], [0.50, 0.72, 0.48], 'palm'], [1, [0.27, -0.12, -0.47], [0.20, 0.92, -0.33], [0.62, 0.10, 0.78], 'orchid'], [1.26, [0.11, -0.16, -0.48], [-0.38, 0.80, -0.46], [0.42, 0.30, 0.86], 'bloom'], [1.60, [0.27, -0.31, -0.42], [0.25, 0.20, -0.95], [0.45, 0.86, 0.25], 'loose']) },   // one rises while the other sinks, round the same middle
  // The gestures of the rift: nothing is drawn, everything is got hold of and pulled.
  hook: { R: G1([0.34, [0.31, -0.08, -0.45], [0.30, 0.90, -0.32], [0.66, -0.10, 0.74], 'bloom'], [0.60, [0.25, -0.05, -0.53], [-0.02, 0.86, -0.51], [0.64, 0.38, 0.66], 'claw'], [1, [0.10, -0.24, -0.50], [-0.42, 0.42, -0.80], [0.40, 0.84, 0.36], 'claw'], [1.22, [0.07, -0.33, -0.43], [-0.40, 0.12, -0.91], [0.28, 0.93, 0.22], 'claw'], [1.52, [0.24, -0.27, -0.44], [0.05, 0.62, -0.78], [0.68, 0.45, 0.58], 'loose']) },   // the fingers go in and the whole arm comes back
  haul: { R: G1([0.34, [0.08, -0.33, -0.46], [-0.30, 0.05, -0.95], [0.25, 0.95, 0.15], 'loose'], [0.60, [0.05, -0.27, -0.53], [-0.44, 0.24, -0.86], [0.28, 0.91, 0.30], 'claw'], [1, [0.29, -0.11, -0.47], [0.22, 0.82, -0.53], [0.66, 0.20, 0.72], 'claw'], [1.22, [0.36, -0.08, -0.42], [0.46, 0.80, -0.38], [0.60, 0.02, 0.80], 'claw'], [1.52, [0.30, -0.23, -0.44], [0.16, 0.76, -0.63], [0.70, 0.35, 0.62], 'loose']) },   // out of the ground, by the hair
  sew: { R: G1([0.25, [0.12, -0.12, -0.50], [-0.40, 0.72, -0.56], [0.42, 0.34, 0.84], 'orchid'], [0.50, [0.14, -0.26, -0.55], [-0.26, 0.10, -0.96], [0.32, 0.92, 0.22], 'orchid'], [0.75, [0.22, -0.11, -0.51], [0.02, 0.84, -0.54], [0.62, 0.28, 0.73], 'orchid'], [1, [0.25, -0.25, -0.55], [0.08, 0.18, -0.98], [0.46, 0.86, 0.22], 'orchid'], [1.26, [0.37, -0.09, -0.41], [0.56, 0.78, -0.28], [0.52, -0.08, 0.85], 'orchid'], [1.56, [0.27, -0.25, -0.45], [0.05, 0.68, -0.73], [0.68, 0.40, 0.61], 'loose']) },   // in and out, and the thread drawn tight
  pry: { R: G1([0.40, [0.03, -0.14, -0.53], [-0.20, 0.72, -0.66], [0.72, 0.10, 0.69], 'claw'], [0.72, [0.05, -0.14, -0.55], [-0.12, 0.70, -0.70], [0.74, 0.12, 0.66], 'claw'], [1, [0.30, -0.10, -0.48], [0.34, 0.74, -0.58], [0.66, 0.06, 0.75], 'claw'], [1.24, [0.41, -0.13, -0.42], [0.62, 0.64, -0.45], [0.50, -0.10, 0.86], 'bloom'], [1.60, [0.33, -0.28, -0.42], [0.36, 0.40, -0.84], [0.55, 0.74, 0.38], 'loose']),
    L: G1([0.40, [0.03, -0.16, -0.50], [-0.20, 0.72, -0.66], [0.72, 0.10, 0.69], 'claw'], [0.72, [0.05, -0.16, -0.52], [-0.12, 0.70, -0.70], [0.74, 0.12, 0.66], 'claw'], [1, [0.30, -0.12, -0.46], [0.34, 0.74, -0.58], [0.66, 0.06, 0.75], 'claw'], [1.26, [0.41, -0.15, -0.42], [0.62, 0.64, -0.45], [0.50, -0.10, 0.86], 'bloom'], [1.62, [0.34, -0.32, -0.40], [0.36, 0.30, -0.88], [0.48, 0.82, 0.30], 'loose']) },   // both hands into one seam, and apart
  // Both hands. L is written as the right hand would do it and mirrored.
  gate: { R: G1([0.45, [-0.04, -0.17, -0.50], [-0.42, 0.88, -0.22], [0.42, 0.10, 0.90], 'seal'], [1, [0.19, -0.03, -0.49], [0.22, 0.96, -0.16], [0.50, -0.05, 0.86], 'orchid'], [1.24, [0.41, -0.10, -0.43], [0.76, 0.58, -0.28], [0.34, -0.45, 0.82], 'palm'], [1.58, [0.38, -0.28, -0.42], [0.55, 0.12, -0.82], [0.40, 0.90, 0.15], 'bloom']),
    L: G1([0.45, [-0.03, -0.20, -0.40], [-0.42, 0.88, -0.22], [0.42, 0.10, 0.90], 'seal'], [1, [0.19, -0.05, -0.47], [0.22, 0.96, -0.16], [0.50, -0.05, 0.86], 'orchid'], [1.26, [0.41, -0.12, -0.43], [0.76, 0.58, -0.28], [0.34, -0.45, 0.82], 'palm'], [1.60, [0.38, -0.30, -0.42], [0.55, 0.12, -0.82], [0.40, 0.90, 0.15], 'bloom']) },   // the wrists are crossed before the face, and the sky is opened
  pillar: { R: G1([0.40, [0.11, -0.06, -0.48], [-0.04, 0.99, -0.12], [0.78, 0.0, 0.62], 'seal'], [0.72, [0.12, -0.02, -0.48], [0.0, 0.99, 0.02], [0.78, 0.0, 0.62], 'seal'], [1, [0.11, -0.32, -0.55], [-0.10, -0.32, -0.94], [0.30, 0.90, -0.28], 'seal'], [1.32, [0.29, -0.30, -0.45], [0.30, 0.10, -0.95], [0.45, 0.88, 0.15], 'bloom']),
    L: G1([0.40, [-0.01, -0.20, -0.45], [-0.80, 0.45, -0.40], [0.10, 0.65, 0.75], 'loose'], [0.72, [-0.01, -0.16, -0.45], [-0.80, 0.45, -0.40], [0.10, 0.65, 0.75], 'loose'], [1, [0.15, -0.31, -0.50], [-0.15, 0.05, -0.99], [0.05, 0.99, 0.05], 'palm'], [1.34, [0.29, -0.31, -0.44], [0.30, 0.10, -0.95], [0.45, 0.88, 0.15], 'bloom']) },   // two fingers at the sky, the other hand under the wrist; both bring it down
  weave: { R: G1([0.50, [-0.02, -0.14, -0.49], [-0.62, -0.15, -0.77], [0.10, 0.93, 0.05], 'seal'], [1, [0.16, -0.16, -0.60], [0.0, 0.32, -0.95], [0.50, 0.82, 0.28], 'seal'], [1.26, [0.35, -0.09, -0.46], [0.62, 0.74, -0.25], [0.50, -0.20, 0.85], 'orchid'], [1.55, [0.32, -0.24, -0.43], [0.20, 0.70, -0.68], [0.65, 0.35, 0.68], 'bloom']),
    L: G1([0.50, [0.09, -0.27, -0.48], [-0.42, 0.22, -0.88], [-0.10, -0.90, -0.30], 'palm'], [1, [0.15, -0.25, -0.43], [-0.10, 0.45, -0.88], [0.20, -0.78, -0.45], 'palm'], [1.28, [0.33, -0.22, -0.42], [0.55, 0.45, -0.70], [0.60, 0.40, 0.69], 'orchid'], [1.58, [0.34, -0.34, -0.40], [0.40, 0.0, -0.92], [0.40, 0.90, 0.15], 'loose']) },   // written with two fingers on the open palm, then thrown
};
// Round and round: the point leads along a circle and the pieces of the blade follow each other on it (vmMoon.js). mid: middle, [x, y] off the line of
// sight; n: the axis of the ring; R0 → R1: how wide it starts and how tight it ends, by the distance; a: from where, turns: how far; then it is in the middle.
const ring = (mid, n0, R0, R1, a0, turns) => {
  const n = V(...n0).normalize(), f = V(0, 1, 0).addScaledVector(n, -n.y); if (f.lengthSq() < 0.01) f.set(0, 0, -1).addScaledVector(n, n.z); f.normalize(); const s = V(0, 0, 0).crossVectors(n, f), A = V(0, 0, 0), B = V(0, 0, 0);
  const spot = (k, e, o) => { const c = Math.max(-0.15, k), a = a0 + 2 * Math.PI * turns * c, r = e.D * (R0 + (R1 - R0) * smooth(clamp01(c))) * (1 + 0.10 * Math.max(0, c - 1)); return o.set(mid[0] * e.D, mid[1] * e.D, -e.D).addScaledVector(f, r * Math.cos(a)).addScaledVector(s, r * Math.sin(a)); };
  return (k, o, e) => { spot(k, e, A); spot(k + 0.012, e, B); tU.subVectors(B, A).normalize(); o.s = e.S * 0.92; aimQuat(tU, n, o.q); o.p.copy(A).addScaledVector(tU, -0.5 * o.s); return o; };
};
// It does not cut, it breaks open what is there: n times it catches, and n times it gives. k is only led along another clock, so every curve above can be torn.
const tear = (at, n, grip = 0.86) => (k, o, e) => at(k <= 0 || k >= 1 ? k : k - grip * Math.sin(2 * Math.PI * n * k) / (2 * Math.PI * n), o, e);
// The needle: over, under, over, from one side to the other, always with the point first.
const seam = (dir, waves, high) => { const A = V(0, 0, 0), B = V(0, 0, 0), n = V(0, 0, 0), spot = (k, e, o) => { const c = Math.max(-0.12, k), f = 2 * Math.PI * waves * c; return o.set(dir * (1 - 2 * c) * 0.62 * e.D, (high * Math.cos(f) - 0.05 + 0.10 * c) * e.D, -e.D * (1 + 0.20 * Math.sin(f))); };
  return (k, o, e) => { spot(k, e, A); spot(k + 0.012, e, B); tU.subVectors(B, A).normalize(); n.set(0, 0.25, 1); o.s = e.S * 0.92; aimQuat(tU, n, o.q); o.p.copy(A).addScaledVector(tU, -0.5 * o.s); return o; }; };
// It is put into them upright, stands there shaking while they are drawn to its mouth, turns, and is torn out sideways.
const maw = (side) => { const n = V(0, 0, 0), f = V(0, 0, 0); return (k, o, e) => { const c = clamp01(k), a = smooth(clamp01(c / 0.22)), h = smooth(clamp01((c - 0.24) / 0.10)) * (1 - smooth(clamp01((c - 0.66) / 0.08))), t = smooth(clamp01((c - 0.60) / 0.16)), out = smooth(clamp01((c - 0.70) / 0.30)) + 0.12 * Math.max(0, k - 1);
  f.set(0.10 * side * (1 - a) - side * 0.55 * out, -0.94 + 0.55 * out, -0.42 + 0.22 * a).normalize(); n.set(Math.sin(t * 1.35) * side, 0.1, Math.cos(t * 1.35)); o.s = e.S; aimQuat(f, n, o.q); o.p.set(side * (0.34 * (1 - a) - 0.95 * out) * e.D + 0.010 * h * Math.sin(k * 190), (0.62 - 0.40 * a + 0.34 * out) * e.D * 0.6 + 0.10 + 0.012 * h * Math.sin(k * 231), -e.D * (0.62 + 0.38 * a)).addScaledVector(f, -0.10 * o.s); return o; }; };
// from / to: the side the steel starts on and ends on, so that one cut can grow out of the last. pace: [wind, cut, rest] against PHASE.
// cam: how the blow pulls the head, [roll, pitch, yaw, fov].
const cut = (at, hit, hand, from, to, cam, o = {}) => ({ at, hit, hand: HANDS[hand], from, to, cam, pace: [1, 1, 1], ...o });
// Two arcs in one order, with the turn of the wrist between them.
const twice = (one, two) => { const x = { p: V(0, 0, 0), q: new THREE.Quaternion(), s: 1 }, y = { p: V(0, 0, 0), q: new THREE.Quaternion(), s: 1 }; return (k, o, e) => { one(Math.min(1.1, k / 0.46), x, e); two(Math.max(-0.1, (k - 0.54) / 0.46), y, e); const m = smooth(clamp01((k - 0.40) / 0.20)); o.p.lerpVectors(x.p, y.p, m); o.q.slerpQuaternions(x.q, y.q, m); o.s = e.S; return o; }; };
export const CUTS = {
  slash: cut(arc([0.10, 0.05], 0.5, [0.80, 0.60, 0], [-0.42, 0.56, -1], 1.45, -1.5), 0.5, 'r', 'R', 'L', [0.05, 0.03, 0.05, 2]),              // right shoulder to left hip
  back: cut(arc([-0.10, 0.05], 0.5, [-0.86, -0.50, 0], [-0.35, 0.62, -1], 1.45, -1.45), 0.5, 'l', 'L', 'R', [-0.05, -0.03, -0.05, 2]),        // left hip, up to the right
  reap: cut(arc([0.05, -0.35], 0.6, [1, 0.10, 0], [0, 0.52, -1], 1.55, -1.6), 0.5, 'r', 'R', 'L', [0.03, 0.01, 0.08, 2]),               // flat, waist high, right to left
  scythe: cut(arc([-0.05, -0.35], 0.6, [-1, 0.14, 0], [0, 0.52, -1], 1.55, -1.6), 0.5, 'l', 'L', 'R', [-0.03, 0.01, -0.08, 2]),          // and the same way home
  gallows: cut(arc([-0.10, 0.05], 0.5, [-0.72, 0.69, 0], [0.46, 0.50, -1], 1.45, -1.45), 0.5, 'up', 'L', 'R', [-0.05, 0.04, -0.04, 2.5]),    // left shoulder to right hip
  exhume: cut(arc([0.25, 0.10], 0.5, [0.45, -0.89, 0], [0.66, 0.33, -1], 1.45, -1.40), 0.48, 'low', 'R', 'L', [0.03, -0.07, 0.02, 2.5]),        // out of the ground, upwards
  hatchet: cut(fall(0.47, 0.62, 1.9, -0.55), 0.88, 'up', 'any', 'R', [0.02, 0.15, 0, 5], { pace: [2.1, 1.35, 1.1], line: false }),   // overhead: up first, high over them, then the whole weight
  raven: cut(disc([0.18, 1, 0.12], 0.22, -0.25, 3), 0.45, 'push', 'any', 'R', [0.03, 0.02, 0.05, 2], { pace: [0.6, 2.2, 0.9], disc: true }),            // a wheel, out and back
  pendulum: cut(arc([0.05, 0.05], 0.45, [0.42, 0.90, 0], [-0.45, 0.25, -1], -1.75, 1.6), 0.55, 'low', 'any', 'R', [0.03, -0.05, 0, 2], { pace: [0.8, 1.1, 0.9] }),
  roll: cut(twice(arc([0.05, 0.12], 0.45, [0.96, 0.28, 0], [-0.2, 0.6, -1], 1.55, -1.45), arc([0, -0.12], 0.45, [0.96, -0.28, 0], [0.2, 0.6, -1], -1.45, 1.55)), 0.25, 'flick', 'R', 'R', [0.03, 0, 0.05, 2], { pace: [0.8, 2.1, 0.9] }),
  cross: cut(twice(arc([0, 0.10], 0.45, [-0.72, 0.69, 0], [0.46, 0.50, -1], 1.6, -0.1), arc([0, 0], 0.45, [-0.72, 0.69, 0], [0.46, 0.50, -1], -0.1, -1.6)), 0.75, 'flick', 'L', 'R', [-0.04, 0.05, -0.03, 2.5], { pace: [0.9, 1.7, 1] }),
  scoop: cut(arc([-0.20, 0.10], 0.5, [-0.55, -0.84, 0], [-0.62, 0.36, -1], 1.4, -1.40), 0.5, 'l', 'L', 'R', [-0.04, -0.05, -0.04, 2]),
  // the third strikes
  pierce: cut(thrust([0.46, -0.16, -0.7], [0.3, 0.9, 0.2], 2 * Math.PI), 0.5, 'push', 'any', 'R', [0, 0.04, 0, 5], { line: true, pace: [1.1, 1.1, 1.1] }),
  millstone: cut(disc([-0.75, 0.66, 0.1], 0.10, 0.05, 5), 0.45, 'r', 'any', 'R', [0.06, 0.03, 0.04, 4], { pace: [0.8, 2.6, 1], disc: true, hand: HANDS.weave }),              // the wheel on its edge, all the way down the line
  verdict: cut(arc([0.25, 0.25], 0.45, [0.22, 0.97, 0], [0, 0, -1], 1.45, -0.7 - 2 * Math.PI), 0.42, 'up', 'any', 'R', [0.03, 0.10, 0, 5], { pace: [1, 2.3, 1.1], disc: true, away: 1.75 }),   // over the top, all the way round and through again
  guillotine: cut(fall(0.50, -0.42, 1.75, -0.6 - 2 * Math.PI), 0.9, 'sky', 'any', 'R', [0, 0.22, 0, 7], { hand: HANDS.pillar, pace: [2.9, 1.7, 1.2], disc: true }),   // the scaffold: higher still, over itself once, and through the floor
  // the moon's own (only with its Condemned): no edge is ever still, everything goes round
  halo: cut(ring([0, -0.02], [0.16, 1, 0.42], 0.52, 0.10, -1.2, 1.55), 0.93, 'moon', 'any', 'L', [0.04, 0.02, 0.07, 3], { pace: [0.8, 2.5, 1], ring: true }),          // a noose round the throat, drawn shut
  nimbus: cut(ring([0, 0.02], [-0.30, 0.22, 1], 0.50, 0.08, 0.6, -1.45), 0.93, 'ebb', 'any', 'R', [-0.05, 0.02, -0.06, 3], { pace: [0.8, 2.5, 1], ring: true }),      // the same, stood up before the eye
  crescent: cut(ring([-0.30, 0.06], [0.22, 0.30, 1], 0.60, 0.46, -2.5, 0.52), 0.55, 'moon', 'any', 'L', [0.06, 0.03, 0.06, 3], { pace: [0.9, 1.7, 1], ring: true }),   // one horn of the moon, from the sky to the floor
  gibbous: cut(ring([0.30, 0.02], [0.18, -0.26, 1], 0.60, 0.46, 0.75, -0.55), 0.55, 'ebb', 'any', 'R', [-0.06, -0.02, -0.06, 3], { pace: [0.9, 1.7, 1], ring: true }),
  totality: cut(ring([0, 0], [0.05, 0.10, 1], 0.66, 0.05, 1.6, 2.4), 0.94, 'moon', 'any', 'R', [0.05, 0.10, 0.03, 6], { hand: HANDS.tides, pace: [1.2, 4.2, 1.2], ring: true }),   // the third: twice round the whole of him, and shut
  // the rift's own (only with its Condemned): it catches, and it is torn on
  rip: cut(tear(arc([0.10, 0.05], 0.5, [0.74, 0.67, 0], [-0.44, 0.50, -1], 1.45, -1.5), 3), 0.5, 'hook', 'R', 'L', [0.07, 0.05, 0.06, 3], { pace: [1, 1.7, 1] }),              // shoulder to hip, in three goes
  wrench: cut(tear(arc([-0.10, 0], 0.5, [-0.90, -0.42, 0], [-0.32, 0.64, -1], 1.45, -1.45), 2), 0.5, 'haul', 'L', 'R', [-0.07, -0.04, -0.06, 3], { pace: [0.9, 1.45, 1] }),
  unseam: cut(tear(arc([0.08, 0.05], 0.5, [0.16, -0.98, 0], [0.95, 0.10, -1], 1.45, -1.42), 4), 0.5, 'haul', 'any', 'R', [0.03, -0.12, 0.02, 4], { pace: [1, 2.0, 1] }),       // from the belly up to the throat, tooth by tooth
  suture: cut(seam(1, 2, 0.24), 0.5, 'sew', 'R', 'L', [0.03, 0.03, 0.05, 2], { pace: [0.8, 2.3, 1], ring: true }),
  baste: cut(seam(-1, 1.5, 0.30), 0.5, 'sew', 'L', 'R', [-0.03, 0.03, -0.05, 2], { pace: [0.8, 1.9, 1], ring: true }),
  flay: cut(twice(tear(arc([0.05, 0.14], 0.45, [0.94, 0.34, 0], [-0.2, 0.6, -1], 1.55, -1.45), 2, 0.6), tear(arc([0, -0.14], 0.45, [0.94, -0.34, 0], [0.2, 0.6, -1], -1.45, 1.55), 2, 0.6)), 0.25, 'hook', 'R', 'R', [0.05, 0.02, 0.06, 3], { pace: [0.8, 2.4, 0.9] }),
  maw: cut(maw(1), 0.22, 'pry', 'any', 'L', [0.02, 0.10, 0, 6], { pace: [1.1, 4.2, 1.2] }),                       // the third: it is opened inside them
  vivisect: cut(tear(arc([0.05, 0.20], 0.45, [0.12, 0.99, 0], [0.90, 0.10, -1], 1.55, -1.35), 5, 0.92), 0.45, 'pry', 'any', 'R', [0.02, 0.16, 0, 6], { pace: [1.5, 3.0, 1.2] }),   // the other third: from the crown to the ground, and the two halves are pulled apart
  // orders of their own: the art, the dash, the fall
  crown: cut(arc([0, -0.55], 0.5, [1, 0, 0], [0, 1, -0.28], 1.85, -1.85), 0.5, 'up', 'any', 'L', [0.10, -0.05, 0.04, 6], { pace: [0.8, 2.63, 1.5], away: 1.75, hand: HANDS.gate }),   // the art: once over the whole sky, right to left; the others step out along it
  sweep: cut(arc([0, -0.45], 0.7, [1, 0.04, 0], [0, 0.42, -1], 1.75, -1.75), 0.5, 'r', 'R', 'L', [0.04, 0, 0.10, 3], { pace: [0.6, 1.1, 1] }),
  dive: cut(drop(1.7, 0.9, [0, 0.1, 1]), 0.8, 'up', 'any', 'R', [0, 0.12, 0, 5], { line: true }),
};
export const COMBO = ['slash', 'back', 'reap', 'scythe', 'gallows', 'exhume', 'hatchet', 'raven', 'pendulum', 'roll', 'cross', 'scoop'], FINISH = ['millstone', 'verdict', 'guillotine'];
/** With a body of its own the sword has a dance of its own (vmMoon.js). */
export const STYLE = { moon: { combo: ['halo', 'slash', 'crescent', 'back', 'nimbus', 'reap', 'gibbous', 'scythe', 'gallows', 'exhume', 'scoop', 'roll'], fin: ['totality', 'verdict', 'millstone'], homes: ['whirl', 'orbit', 'screw', 'settle', 'moonrise'], hands: { r: 'moon', l: 'ebb', flick: 'ebb', both: 'tides' }, look: 6.9 },
  rift: { combo: ['rip', 'wrench', 'suture', 'unseam', 'flay', 'baste', 'slash', 'back', 'gallows', 'exhume', 'scoop', 'cross'], fin: ['maw', 'vivisect', 'guillotine'], homes: ['limp', 'drag', 'flip', 'settle', 'screw'], hands: { r: 'hook', l: 'haul', flick: 'sew', up: 'hook', low: 'haul', both: 'pry' }, look: 7.2, scare: true } };
export const PHASE = { wind: 0.15, cut: 0.19, rest: 0.55 };   // s, at the weapon's own pace
const LEAD = 0.11, ARM = 21;                                             // the hand is this much ahead of the steel
const HAND = pose([0.205, -0.265, -0.47], [-0.22, 0.74, -0.64], [0.62, 0.40, 0.60]), HAND_LOW = pose([0.24, -0.50, -0.26], [0.0, 0.5, -0.86], [0.8, 0.5, 0.1]);
const HANG = pose([0.64, 0.19, -1.18], [-0.10, -0.90, -0.42], [-0.42, -0.36, 0.83]), BEHIND = pose([0.85, 0.62, 0.35], [-0.35, 0.10, -0.93], [0.5, 0.8, 0.3]);
const HANG_MOON = pose([0.52, 0.19, -1.32], [-0.34, -0.80, -0.50], [-0.36, -0.34, 0.86]), FACE = pose([-0.17, -0.17, -1.78], [0.02, 1, -0.06], [0.04, 0.08, 1]);   // the moon's: further off, the whole of it in sight
// the look: lying in the air over both open hands, then on end before the face
const FLAT = pose([-0.62, 0.02, -1.45], [0.97, 0.06, -0.10], [0.06, 0.30, 0.95]), TALL = pose([0.16, -0.36, -1.75], [0.03, 1, -0.05], [0.10, 0.05, 1]), BEAR = pose([0.21, -0.27, -0.52], [-0.40, 0.30, -0.86], [0.10, -0.92, -0.36]), LEAD_UP = pose([0.25, -0.20, -0.45], [-0.10, 0.96, -0.22], [0.75, 0.05, 0.62]), LOOK_T = 4.5;
const SUMMON = 0.62, HOME = 1.15;   // s: the way back to the hand, with the whirl

export function makeFlyer(hand, sword, bones) {
  const REST = { D: 3.2, S: 1.6, L: 5 }, A = { end: 'R', past: [], t: 0, act: null, glow: 0.3, contact: -1, sprint: 0, charge: 0, ease: 0 };
  const tQ = new THREE.Quaternion(), dQ = new THREE.Quaternion(), u = V(0, 0, 0), v = V(0, 0, 0);
  const hp = pose([0, 0, 0], [0, 0, -1], [0, 1, 0]), sp = pose([0, 0, 0], [0, 0, -1], [0, 1, 0]), from = { w: pose([0, 0, 0], [0, 0, -1], [0, 1, 0]), h: pose([0, 0, 0], [0, 0, -1], [0, 1, 0]), s: pose([0, 0, 0], [0, 0, -1], [0, 1, 0]) };
  // The eye: where it is in the world, how it is turned, and what a metre to the side at a metre's distance comes to under the hands' own lens.
  // Whatever is sent at somebody is kept in the world and laid under the hands' camera again every frame: the hunter may turn away from it.
  const eye = { p: V(0, 0, 0), q: new THREE.Quaternion(), i: new THREE.Quaternion(), k: 1 }, vA = V(0, 0, 0), vB = V(0, 0, 0), vN = V(0, 0, 0);
  const still = { matrix: new THREE.Matrix4(), i: new THREE.Matrix4(), cp: V(0, 0, 0), cq: new THREE.Quaternion() }, sM = new THREE.Matrix4(), sS = V(1, 1, 1);
  /** 1 on a clean run of the path, 0 where it turns on its heel at sample i (looked at 120 ms to either side): there the band closes to a point instead of folding over itself. */
  const flow = (i, n) => { const r = Math.min(28, i, n - i); if (r < 3) return 1; const a = wakeU[(wakeAt - i + r + WN) % WN], b = wakeU[(wakeAt - i + WN) % WN], c = wakeU[(wakeAt - i - r + 2 * WN) % WN], ax = a.x - b.x, ay = a.y - b.y, az = a.z - b.z, bx = b.x - c.x, by = b.y - c.y, bz = b.z - c.z, m = Math.sqrt((ax * ax + ay * ay + az * az) * (bx * bx + by * by + bz * bz)); return m < 1e-9 ? 1 : smooth(clamp01(((ax * bx + ay * by + az * bz) / m + 0.25) / 0.85)); };
  const inP = (w, o) => { o.copy(w).sub(eye.p).applyQuaternion(eye.i); o.x *= eye.k; o.y *= eye.k; return o.applyMatrix4(still.i); }, outP = (m, o) => { o.copy(m).applyMatrix4(still.matrix); o.x /= eye.k; o.y /= eye.k; return o.applyQuaternion(eye.q).add(eye.p); };
  const lay = (f, a, o) => { vA.set(0, 0, -a.s).applyQuaternion(a.q).add(a.p); vN.set(0, 0.1 * a.s, 0).applyQuaternion(a.q).add(a.p); f(a.p, vB); f(vA, vA); f(vN, vN); vN.sub(vB); o.p.copy(vB); vA.sub(vB); o.s = vA.length(); aimQuat(vA, vN, o.q); return o; };
  const inn = (a, o) => lay(inP, a, o), outw = (a, o) => lay(outP, a, o), w0 = pose([0, 0, 0], [0, 0, -1], [0, 1, 0]), w1 = pose([0, 0, 0], [0, 0, -1], [0, 1, 0]);
  const mix = (a, b, k, o) => { o.p.lerpVectors(a.p, b.p, k); o.q.slerpQuaternions(a.q, b.q, k); o.s = a.s + (b.s - a.s) * k; return o; };
  const idleS = { s: 1, p: V(0, 0, 0), q: new THREE.Quaternion() }, idleH = { s: 1, p: V(0, 0, 0), q: new THREE.Quaternion() }, k0 = { s: 1, p: V(0, 0, 0), q: new THREE.Quaternion() };
  /** Where both hang when nothing is asked of them: a slow figure of eight, a lazy roll. */
  function idle(t) {
    const s = A.sprint;
    const c9 = (A.ease % 9.5) / 9.5, turnK = smooth(clamp01((c9 - 0.70) / 0.26)), rise = Math.sin(Math.PI * clamp01((c9 - 0.70) / 0.26)) ** 2;   // now and then it turns once about itself, for its own pleasure
    const HG = ST ? HANG_MOON : HANG; idleS.s = 1; idleS.p.copy(HG.p); idleS.p.x += Math.sin(t * 0.9) * 0.026 + 0.05 * s; idleS.p.y += Math.sin(t * 1.8) * 0.020 + 0.05 * rise - 0.07 * s; idleS.p.z += Math.cos(t * 0.7) * 0.03 - 0.06 * rise + 0.06 * s;
    idleS.q.copy(HG.q).multiply(dQ.setFromAxisAngle(AXZ, 0.42 * Math.sin(t * 0.6) + 2 * Math.PI * turnK)).premultiply(dQ.setFromAxisAngle(AXZ, 0.075 * Math.sin(t * 0.9 + 0.6))).premultiply(dQ.setFromAxisAngle(AXX, 0.06 * Math.sin(t * 0.7 + 1.1)));
    idleH.p.copy(HAND.p); idleH.p.x += Math.sin(t * 0.8) * 0.010; idleH.p.y += Math.sin(t * 1.6 - 0.5) * 0.009 - 0.03 * s; idleH.q.copy(HAND.q).multiply(dQ.setFromAxisAngle(AXZ, Math.sin(t * 0.8 - 0.7) * 0.10)).multiply(dQ.setFromAxisAngle(AXX, Math.sin(t * 1.6 - 1.3) * 0.06));
    if (A.look > 0 && ST?.scare) {   // laid over the hands and turned round; stood up; and then nobody moves. What comes next is not the sword's doing (vmRift.js)
      const L = A.look, w = smooth(clamp01(L / 0.8)) * (1 - smooth(clamp01((L - 6.35) / 0.85))), b = smooth(clamp01((L - 1.45) / 0.9)), near = smooth(clamp01((L - 2.5) / 2.3)) * (1 - smooth(clamp01((L - 5.9) / 0.6))), F = A.flinch ?? 0, still_ = 1 - near;
      k0.p.copy(FLAT.p); k0.p.x += 0.14; k0.q.copy(FLAT.q).multiply(dQ.setFromAxisAngle(AXZ, 2 * Math.PI * smooth(clamp01((L - 0.35) / 1.25)))); tQ.copy(FACE.q).multiply(dQ.setFromAxisAngle(AXZ, 0.10 * Math.sin(L * 1.3) * still_)); k0.p.lerp(FACE.p, b); k0.p.x += 0.07 * near; k0.p.y -= 0.05 * near; k0.p.z += 0.62 * near - 0.10 * F; k0.q.slerp(tQ, b); k0.p.y += 0.010 * Math.sin(t * 2.1) * still_; idleS.p.lerp(k0.p, w); idleS.q.slerp(k0.q, w);
      idleH.p.lerp(BEAR.p, w * (1 - b)); idleH.q.slerp(BEAR.q, w * (1 - b)); vB.set(0.25 + 0.05 * near, -0.24 - 0.03 * near, -0.46 + 0.05 * near); vB.x += 0.05 * F; vB.y -= 0.03 * F; vB.z += 0.09 * F; idleH.p.lerp(vB, w * b); idleH.q.slerp(LEAD_UP.q, w * b).multiply(dQ.setFromAxisAngle(AXX, -0.30 * F * w * b));   // the hand comes closer by itself. Then it is pulled away
    } else if (A.look > 0 && ST) {   // laid over the hands; stood up before the eye, where it comes apart (vmMoon.js) and is made whole; and home
      const L = A.look, T = 2 * Math.PI, w = smooth(clamp01(L / 0.8)) * (1 - smooth(clamp01((L - 6.05) / 0.85))), b = smooth(clamp01((L - 1.75) / 0.85)), lift = smooth(clamp01((L - 5.55) / 0.2)) * (1 - smooth(clamp01((L - 5.8) / 0.4))); k0.p.copy(FLAT.p); k0.p.x += 0.14; k0.q.copy(FLAT.q).multiply(dQ.setFromAxisAngle(AXZ, 0.55 * Math.sin(1.7 * L)));
      tQ.copy(FACE.q).multiply(dQ.setFromAxisAngle(AXZ, 0.16 * Math.sin(L * 1.3) + T * smooth(clamp01((L - 5.7) / 0.75)))); k0.p.lerp(FACE.p, b); k0.q.slerp(tQ, b); k0.p.y += 0.012 * Math.sin(t * 2.1) - 0.32 * b * smooth(clamp01((L - 5.35) / 0.5)) + 0.02 * lift; idleS.p.lerp(k0.p, w); idleS.q.slerp(k0.q, w);
      idleH.p.lerp(BEAR.p, w * (1 - b)); idleH.q.slerp(BEAR.q, w * (1 - b)); const an = (L - 2.6) * 1.25; vB.set(0.24 + 0.045 * Math.cos(an), -0.235 + 0.05 * Math.sin(an), -0.46); idleH.p.lerp(vB, w * b); idleH.q.slerp(LEAD_UP.q, w * b).multiply(dQ.setFromAxisAngle(AXX, 0.16 * w * b * Math.sin(an)));   // the hand turns the month
    } else if (A.look > 0) {
      const L = A.look, a = smooth(clamp01(L / 0.7)), b = smooth(clamp01((L - 2.1) / 0.6)), c = smooth(clamp01((L - 3.7) / 0.8)), w = a * (1 - c), T = 2 * Math.PI; k0.p.copy(FLAT.p); k0.q.copy(FLAT.q).multiply(dQ.setFromAxisAngle(AXZ, T * smooth(clamp01((L - 0.6) / 1.5))));
      tQ.copy(TALL.q).multiply(dQ.setFromAxisAngle(AXZ, T * smooth(clamp01((L - 2.5) / 1.3)))); k0.p.lerp(TALL.p, b); k0.q.slerp(tQ, b); k0.p.y += 0.012 * Math.sin(t * 2.1); idleS.p.lerp(k0.p, w); idleS.q.slerp(k0.q, w); idleH.p.lerp(BEAR.p, w * (1 - b)); idleH.q.slerp(BEAR.q, w * (1 - b)); idleH.p.lerp(LEAD_UP.p, w * b); idleH.q.slerp(LEAD_UP.q, w * b);
    }
    if (A.charge > 0.001) {   // held back for the heavy cut: both already where it starts, trembling
      const c = smooth(clamp01(A.charge)), j = A.charge > 0.95 ? 0.004 : 0.0015; CUTS.gallows.at(0, k0, REST); if (Math.abs(k0.q.dot(idleS.q)) < Math.abs(tQ.copy(k0.q).multiply(half()).dot(idleS.q))) k0.q.copy(tQ);
      idleS.p.lerp(k0.p, c); idleS.q.slerp(k0.q, c); idleS.s = 1 + (k0.s - 1) * c; idleS.p.x += Math.sin(t * 71) * j * c; idleS.p.y += Math.cos(t * 83) * j * c; idleH.p.lerp(HANDS.up.R[0].p, c); idleH.q.slerp(HANDS.up.R[0].q, c);
    }
  }
  const half = () => dQ.setFromAxisAngle(AXZ, Math.PI), cutAt = (a, k, o) => {
    a.at(k, o, a.e); const F = a.aim; if (F) { vA.set(0, 0, -o.s).applyQuaternion(o.q).add(o.p); vN.set(0, 0.1 * o.s, 0).applyQuaternion(o.q).add(o.p); vB.copy(o.p); for (const p of [vA, vN, vB]) { p.applyMatrix4(still.matrix); p.x /= eye.k; p.y /= eye.k; p.applyQuaternion(F.q).add(F.p).add(F.d); inP(p, p); } vN.sub(vB); vA.sub(vB); o.p.copy(vB); o.s = vA.length(); aimQuat(vA, vN, o.q); }
    if (a.flip) o.q.multiply(half()); return o; };
  let ST = null;   // STYLE
  /** Six ways home. All of them end point down in its place beside the hand, and the last one is never repeated. s: 0..1 of the way, dir: which side it came from. */
  const MID = 0.42, HOMES = ['whirl', 'flip', 'orbit', 'toss', 'screw', 'settle'];
  const about = (axis, an, o) => { vA.set(0, 0, -MID * o.s).applyQuaternion(o.q).add(o.p); o.q.multiply(dQ.setFromAxisAngle(axis, an)); o.p.copy(vA).sub(vB.set(0, 0, -MID * o.s).applyQuaternion(o.q)); return o; }, AXY = V(0, 1, 0);
  const whirl = (k, a, o) => {
    const s = clamp01((k - 0.16) / 0.84); if (s <= 0 || s >= 1) return o; const e = smooth(s), b = Math.sin(Math.PI * s) ** 2, T = 2 * Math.PI, dir = a.dir; o.p.z -= 0.55 * b;
    switch (a.home) {
      case 'flip': o.p.y += 0.16 * b; return about(AXX, -2 * T * e, o);                                                                       // end over end
      case 'orbit': { const an = dir * T * e; o.p.x -= 0.30 * (1 - Math.cos(an)); o.p.z -= 0.34 * Math.sin(an) + 0.35 * b; return about(AXZ, T * e, o); }   // once round, upright
      case 'moonrise': { const an = T * e; o.p.x -= dir * 0.62 * Math.sin(an) * (1 - 0.3 * s); o.p.y -= 0.40 * b; o.p.z -= 0.55 * b; return about(AXZ, dir * T * e, about(AXY, dir * T * e, o)); }   // sets on one side and comes up on the other
      case 'limp': { const an = Math.sin(1.5 * T * s) * (1 - s) ** 1.4; o.p.y -= 0.34 * b; o.p.x += 0.10 * an * dir; return about(AXY, dir * 1.9 * an, about(AXX, 0.9 * b, o)); }   // brought home by the thread, hanging, like something that has given up
      case 'drag': { const j = b * 0.05 * Math.sin(9 * T * s); o.p.y -= 0.46 * b; o.p.z += 0.10 * Math.sin(5 * T * s) * b; return about(AXX, 0.75 * b + j, about(AXZ, dir * T * e, o)); }   // pulled along the floor, by fits
      case 'toss': o.p.y += 0.80 * b; return about(AXY, dir * T * e, o);                                                                       // thrown up, over, and point down again
      case 'screw': o.p.x += 0.16 * b * Math.sin(T * s); o.p.y += 0.20 * b; return about(AXZ, dir * 3 * T * e, o);                               // about its own length
      case 'settle': o.q.multiply(dQ.setFromAxisAngle(AXY, dir * 1.15 * Math.sin(1.5 * T * s) * (1 - s) ** 2 * smooth(Math.min(1, s * 3)))); return o;   // swings out like something hung on a chain
      default: return about(AXY, dir * 2 * T * e, o);
    }
  };
  // It is not fastened to the hunter. Whatever his body does the steel hears of late: it stays behind a jump, comes after a turn, leans into a run.
  const E = { on: false, p: V(0, 0, 0), q: new THREE.Quaternion(), v: V(0, 0, 0), yaw: 0, pit: 0, o: V(0, 0, 0), ov: V(0, 0, 0) }, eT = V(0, 0, 0), eU = new THREE.Euler();
  function heed(dt) {
    if (!E.on || dt <= 0) { if (!E.on) { E.on = true; E.p.copy(eye.p); E.q.copy(eye.q); } return; } const f = 1 - Math.exp(-dt * 9);
    eT.subVectors(eye.p, E.p).divideScalar(dt); if (eT.lengthSq() > 1600) eT.set(0, 0, 0); E.v.lerp(eT, f); E.p.copy(eye.p);
    eT.set(0, 0, -1).applyQuaternion(eye.q).applyQuaternion(E.q.invert()); const y = Math.atan2(eT.x, -eT.z) / dt, x = Math.asin(Math.max(-1, Math.min(1, eT.y))) / dt; E.q.copy(eye.q); E.yaw += (Math.max(-9, Math.min(9, y)) - E.yaw) * f; E.pit += (Math.max(-9, Math.min(9, x)) - E.pit) * f;
    const L = (v, m) => m * Math.tanh(v / m); eT.copy(E.v); const up = eT.y; eT.y = 0; eT.applyQuaternion(eye.i); eT.set(L(-0.045 * eT.x - 0.085 * E.yaw, 0.34), L(-0.075 * up - 0.07 * E.pit, 0.36), L(-0.035 * eT.z, 0.28)); pull(E.o, eT, E.ov, 8, dt);
  }
  const drift = (t, o) => { const a = A.act, w = a ? (a.name === 'summon' ? smooth(clamp01(t / a.end)) : a.T && !a.hold ? smooth(clamp01(((t - a.T[1]) / (a.T[2] - a.T[1]) - 0.25) / 0.75)) : 0) : 1; if (w > 0) { o.p.addScaledVector(E.o, w); o.q.premultiply(dQ.setFromEuler(eU.set(-0.7 * w * E.o.z, 0, 1.1 * w * E.o.x))); } return o; };
  const wasQ = new THREE.Quaternion();
  const goes = (a, t, o) => { a.course.at(t, o); o.s = a.size; vA.set(0, 0, 0.5 * o.s).applyQuaternion(o.q); o.p.add(vA); inn(o, o); return o; };
  const homing = (x) => 0.55 * (1 - (1 - x) ** 2) + 0.45 * smooth(x);   // called back, it does not stand there thinking about it
  /** The steel at second t of the present order. e.S and a course's size only say how wide the path is: the blade itself is always as long as in the hand, so one can see how far it has gone. */
  const steel = (t, o) => { path(t, o); vA.set(0, 0, (A.act && !A.act.course ? 0.62 : 0.5) * (1 - o.s)).applyQuaternion(o.q); o.p.add(vA); o.s = 1; return o; };   // shortened about the part that goes through them
  function path(t, o) {
    const a = A.act; if (!a) { o.p.copy(idleS.p); o.q.copy(idleS.q); o.s = idleS.s; return o; }
    if (a.name === 'summon') { const k = clamp01(t / SUMMON), e = k < 0.72 ? 1.06 * (1 - 2 ** (-9 * k / 0.72)) : 1 + 0.06 * (1 - smooth((k - 0.72) / 0.28)); mix(from.s, idleS, Math.min(1, e), o); o.p.z -= Math.max(0, e - 1) * 1.6; return o; }
    const [T1, T2, T3] = a.T, fs = inn(from.w, w0);
    if (a.course) {
      if (t < T2) { goes(a, t, o); const k = smooth(clamp01(t / 0.13)); if (k < 1) { vA.set(0, 0, -0.5 * o.s).applyQuaternion(o.q).add(o.p); o.q.slerpQuaternions(fs.q, o.q, k); o.s = fs.s + (o.s - fs.s) * k; o.p.copy(vA).sub(vB.set(0, 0, -0.5 * o.s).applyQuaternion(o.q)); } return o; }
      const k = clamp01((t - T2) / (T3 - T2)), h = 0.07; goes(a, T2, k0); goes(a, T2 - 0.02, w1); vA.subVectors(k0.p, w1.p).divideScalar(0.02).clampLength(0, 14); k0.p.addScaledVector(vA, h * (1 - Math.exp(-(t - T2) / h)));   // carried on a little by its own weight
      return whirl(k, a, mix(k0, idleS, homing(clamp01(k / 0.70)), o));
    }
    if (t < T1) { const k = t / T1, e = smooth(clamp01(k)); mix(fs, cutAt(a, 0, k0), e, o); return o; }
    if (t < T2) { const k = (t - T1) / (T2 - T1); return cutAt(a, a.disc ? 0.6 * k + 0.4 * k * k * (3 - 2 * k) : 0.2 * k + 0.8 * k * k * (3 - 2 * k), o); }   // slow to start, all of its weight in the middle
    const k = clamp01((t - T2) / (T3 - T2)); cutAt(a, a.line || a.disc ? 1 + 0.02 * out3(clamp01(k / 0.4)) : 1 + 0.16 * out3(clamp01(k / 0.5)), k0);   // the weight carries it on
    return a.twirl ? whirl(k, a, mix(k0, idleS, homing(clamp01((k - 0.06) / 0.66)), o)) : mix(k0, idleS, smooth(clamp01((k - 0.14) / 0.86)), o);
  }
  /** The line of a gesture at second t: from where the hand was, through its places, into rest. Places by a curve, the turn of the wrist evenly: the last smoothing is done by the arm itself. */
  const FADE = 0.42, when = (a, k) => (k <= 1 ? k * a.beat : a.beat + k - 1), cat = (p0, p1, p2, p3, u, o) => { const u2 = u * u, u3 = u2 * u; for (const c of ['x', 'y', 'z']) o[c] = p1[c] + 0.5 * ((p2[c] - p0[c]) * u + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * u2 + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * u3); return o; };
  function draw(a, K, t, start, rest, o) {
    const n = K.length, T = (i) => (i < 0 ? 0 : i < n ? when(a, K[i].t) : when(a, K[n - 1].t) + FADE), P = (i) => (i < 0 ? start : i < n ? K[i] : rest); let i = -1; while (i < n && t > T(i + 1)) i++;
    if (i >= n) { o.p.copy(rest.p); o.q.copy(rest.q); return o; } const u = clamp01((t - T(i)) / (T(i + 1) - T(i)));
    cat(P(Math.max(-1, i - 1)).p, P(i).p, P(i + 1).p, P(Math.min(n, i + 2)).p, u, o.p); o.q.slerpQuaternions(P(i).q, P(i + 1).q, i === n - 1 ? smooth(u) : u); return o;
  }
  const says = (a, K, t, rest) => { for (const k of K) if (t < when(a, k.t) - 0.02) return k.sign; return t < when(a, K[K.length - 1].t) + 0.12 ? K[K.length - 1].sign : rest; }, over = (a, K) => when(a, K[K.length - 1].t) + FADE;
  /** While the sword is led through many, both hands roll a ball of air between them, once for every turn of its way; then they let it go. */
  const ball = pose([0, 0, 0], [0, 0, -1], [0, 1, 0]), gD = V(0, 0, 0), gN = V(0, 0, 0), ROLL = 0.40;
  const RELEASE = { R: G1([0.02, [0.12, -0.16, -0.62], [-0.08, 0.66, -0.74], [0.25, 0.60, 0.76], 'palm'], [0.30, [0.38, -0.11, -0.45], [0.70, 0.64, -0.30], [0.40, -0.25, 0.88], 'orchid'], [0.62, [0.34, -0.27, -0.42], [0.35, 0.40, -0.85], [0.55, 0.75, 0.36], 'bloom']) };
  function rolling(t, side, o) {   // side 1: the right hand, on top first
    const f = Math.PI / 2 - Math.PI * 0.5 * (1 - Math.cos(Math.PI * t / ROLL)), y = Math.sin(f) * side, x = Math.sqrt(Math.max(0, 1 - y * y));   // over and under in turn, each on its own side
    o.p.set(0.035 + 0.115 * x, -0.20 + 0.105 * y, -0.50 - 0.03 * y); gN.set(0.55 * x, y, 0.28 + 0.25 * x).normalize(); gD.set(-0.62 + 0.35 * x, 0.12 + 0.25 * x, -0.78).normalize(); aimQuat(gD, gN, o.q); return o;
  }
  const led = (a, t, side, start, rest, o) => { const T = a.T[1]; if (t < T) { rolling(t, side, o); const k = smooth(clamp01(t / 0.22)); if (k < 1) { o.p.lerpVectors(start.p, o.p, k); o.q.slerpQuaternions(start.q, o.q, k); } return o; } rolling(T, side, ball); return draw({ beat: 1 }, RELEASE.R, t - T, ball, rest, o); };
  function palm(t, o) {
    const a = A.act; if (!a) { o.p.copy(idleH.p); o.q.copy(idleH.q); return o; }
    if (a.name === 'summon') { const k = clamp01(t / SUMMON); mix(from.h, idleH, out3(clamp01(k / 0.8)), o); o.q.multiply(dQ.setFromAxisAngle(_x.set(1, 0, 0), 0.5 * Math.sin(Math.PI * clamp01(k / 0.75)))); return o; }
    if (a.hold) t = Math.min(t, when(a, a.hand.R[0].t)); else t += LEAD;   // flesh is slower than the steel
    return a.ball ? led(a, t, 1, from.h, idleH, o) : draw(a, a.hand.R, t, from.h, idleH, o);
  }
  /** An order given in the middle of another can bring the steel across the hand: it goes round it. */
  /** The hand leads what it has sent: it leans after the sword wherever that is on the screen, and stirs the air while it comes home whirling. */
  const tr = { x: 0, y: 0, z: 0 }, tE = new THREE.Euler();
  function trace(dt) {
    const a = A.act, out = a?.at || a?.course, d = Math.max(0.6, sp.p.length()), want = out ? clamp01(a.t / 0.1) * (a.t < a.T[1] ? 1 : 0.6 * (1 - clamp01((a.t - a.T[1]) / (a.T[2] - a.T[1])))) : 0, f = 1 - Math.exp(-dt * 11), ahead = sp.p.z < -0.3 ? 1 : 0.3;
    const stir = a?.twirl && a.t > a.T[1] ? Math.sin(Math.PI * clamp01((a.t - a.T[1]) / (a.T[2] - a.T[1]))) : 0, an = (a?.t ?? 0) * 15 * (a?.dir ?? 1);
    tr.x += (want * ahead * Math.max(-0.8, Math.min(0.8, sp.p.x / d)) + 0.16 * stir * Math.cos(an) - tr.x) * f; tr.y += (want * ahead * Math.max(-0.6, Math.min(0.8, sp.p.y / d)) + 0.16 * stir * Math.sin(an) - tr.y) * f; tr.z += (want - tr.z) * f;
    hp.p.x += 0.085 * tr.x; hp.p.y += 0.075 * tr.y; hp.p.z -= 0.03 * tr.z; hp.q.premultiply(tQ.setFromEuler(tE.set(0.45 * tr.y, -0.5 * tr.x, 0)));
  }
  // the last word on both hands: an order that breaks into another moves the goal at once, never the hand
  const hold = { p: V(0, 0, 0), q: new THREE.Quaternion(), v: V(0, 0, 0), w: V(0, 0, 0), on: false }, offV = V(0, 0, 0), offW = V(0, 0, 0);
  // the wrist goes first and the fingers are drawn after it, like a brush: the faster the hand, the more it lies back against its own way
  const wv = V(0, 0, 0), wE = new THREE.Euler();
  let wave = 0, wclock = 0;   // how much the fingers ripple: more, the faster the hand goes
  function flesh(dt) { wave += (clamp01((hold.v.length() - 0.1) / 1.1) - wave) * (1 - Math.exp(-dt * 7)); wclock += dt * (1 + 3.2 * wave); wv.lerp(hold.v, 1 - Math.exp(-dt * 14)); const c = (x, m) => m * Math.tanh(x / m); hp.q.premultiply(tQ.setFromEuler(wE.set(c(-0.30 * wv.y, 0.52), c(0.25 * wv.x, 0.48), c(0.24 * wv.x, 0.42)))); if (!hold.on) { hold.on = true; hold.p.copy(hp.p); hold.q.copy(hp.q); } hp.p.copy(pull(hold.p, hp.p, hold.v, ARM, dt)); hp.q.copy(turn(hold.q, hp.q, hold.w, ARM, dt)); }
  // the other hand: only there when an order takes both
  const off = { p: V(-0.24, -0.62, -0.22), q: new THREE.Quaternion(), k: 0, sign: 'loose' }, offT = pose([0, 0, 0], [0, 0, -1], [0, 1, 0]);
  const flipX = (a, o) => { o.p.set(-a.p.x, a.p.y, a.p.z); o.q.set(a.q.x, -a.q.y, -a.q.z, a.q.w); return o; };
  const offS = pose([-0.10, -0.60, -0.24], [0, 0.3, -0.95], [0.6, 0.7, 0.3]); offS.p.x = 0.30; const offG = pose([0.30, -0.62, -0.24], [0.1, 0.1, -1], [0.5, 0.8, 0.2]);   // where it comes up from and sinks to again, as a right hand
  function other(dt) {
    const a = A.act, t = a ? a.t + (a.hold ? 0 : LEAD) : 0, bear = !a && A.look > 0 && A.look < 2.3, K = a?.hand?.L, on = bear || (!!a?.ball && t < a.T[1] + 0.62 + 0.2) || (!!K && t < over(a, K) - 0.12), f = 1 - Math.exp(-dt * (on ? 16 : 9)); off.k += ((on ? 1 : 0) - off.k) * f; if (!on && off.k < 0.02) { off.k = 0; off.p.set(-0.30, -0.62, -0.24); offV.set(0, 0, 0); offW.set(0, 0, 0); return; }
    if (on) {
      if (bear) flipX(BEAR, offT); else { flipX(a.ball ? led(a, t, -1, offS, offG, w1) : draw(a, K, t, offS, offG, w1), offT); if (a.course && !a.ball) { offT.p.x += 0.05 * tr.x; offT.p.y += 0.05 * tr.y; } }
      if (off.k < 0.2 && offW.lengthSq() === 0) off.q.copy(offT.q); turn(off.q, offT.q, offW, 19, dt); pull(off.p, offT.p, offV, 21, dt); off.sign = bear ? 'palm' : a.ball ? (t < a.T[1] ? 'bloom' : says({ beat: 1 }, RELEASE.R, t - a.T[1], 'loose')) : says(a, K, t, 'loose');
    } else { offT.p.set(-0.30, -0.62, -0.24); pull(off.p, offT.p, offV, 11, dt); off.sign = 'loose'; }
  }
  const signNow = () => { const a = A.act; if (!a) return A.look > 0 && A.look < (ST?.scare ? 6.3 : ST ? 6 : 3.9) ? (ST?.scare ? (A.look < 1.7 ? 'palm' : A.flinch > 0.05 ? 'claw' : A.look < 2.9 ? 'loose' : 'bloom') : ST && A.look > 2.2 ? (A.look < 5.4 ? 'bloom' : 'claw') : A.look < 2.3 ? 'palm' : 'seal') : A.sprint > 0.5 ? 'loose' : 'seal'; if (a.name === 'summon') return a.t < 0.3 ? 'claw' : 'seal'; const t = a.t + LEAD; if (a.ball) return t < a.T[1] ? 'bloom' : says({ beat: 1 }, RELEASE.R, t - a.T[1], 'seal'); return a.hold ? 'seal' : says(a, a.hand.R, t, 'seal'); };
  const hA = V(0, 0, 0), hD = V(0, 0, 0), bA = V(0, 0, 0), bD = V(0, 0, 0), CLEAR = 0.115;
  function apart() {
    hA.copy(hp.p); hD.set(0, 0, -0.19).applyQuaternion(hp.q); bA.set(0, 0, 0.42 * sp.s).applyQuaternion(sp.q).add(sp.p); bD.set(0, 0, -1.42 * sp.s).applyQuaternion(sp.q); u.subVectors(hA, bA);
    const a = hD.dot(hD), e = bD.dot(bD), f = bD.dot(u), c = hD.dot(u), b = hD.dot(bD), den = a * e - b * b; let s = den > 1e-7 ? clamp01((b * f - c * e) / den) : 0, k = (b * s + f) / e;
    if (k < 0) { k = 0; s = clamp01(-c / a); } else if (k > 1) { k = 1; s = clamp01((b - c) / a); }
    u.copy(bA).addScaledVector(bD, k).sub(hA).addScaledVector(hD, -s); const d = u.length(); if (d >= CLEAR) return; if (d < 1e-4) u.set(0, 0, -1); else u.divideScalar(d); sp.p.addScaledVector(u, CLEAR - d);
  }
  // ---------------------------------------------------------------- chains: every link that has a bone is a weight on a string
  const PN = 64, pastP = Array.from({ length: PN }, () => pose([0, 0, 0], [0, 0, -1], [0, 1, 0]));
  const WN = 240, wakeU = Array.from({ length: WN }, () => V(0, 0, 0)), wakeV = wakeU.map(() => V(0, 0, 0)), wT = pose([0, 0, 0], [0, 0, -1], [0, 1, 0]), was = V(0, 0, 0), wa = V(0, 0, 0), wb = V(0, 0, 0); let wakeAt = 0, wakeN = 0, pastN = 0, wakeAcc = 0, wakeK = 0, cross = 0, wide = 0;
  /** The path of the edge, 240 marks a second, kept from one order to the next. */
  let quill = null;   // fn(point, further in, order, second of it, eye): every mark of the edge, for whoever writes with it (riftInk.js)
  let slim = 0;   // in flight the band is a ribbon, not a curtain
  function remember(dt) {
    wakeAcc += Math.min(dt, 0.12); const t = A.act ? A.act.t : 0; let far = 0;
    while (wakeAcc >= 1 / 240) {
      wakeAcc -= 1 / 240; if (A.act) drift(Math.max(0, t - wakeAcc), steel(Math.max(0, t - wakeAcc), wT)); else { wT.p.copy(sp.p); wT.q.copy(sp.q); wT.s = sp.s; }
      { const m = pastP[pastN = (pastN + 1) % PN]; m.p.copy(wT.p); m.q.copy(wT.q); m.s = wT.s; }
      cross += ((A.act?.line || (A.act?.ring && A.act.t < A.act.T[1]) ? 1 : 0) - cross) * (A.act?.ring ? 0.25 : 0.12); slim += ((A.act?.course ? 1 : 0) - slim) * 0.05; wakeAt = (wakeAt + 1) % WN; wakeN = Math.min(WN, wakeN + 1); const a = wa, b = wb;
      a.set(0.16 * cross, 0, -1.02 + 0.5 * cross).multiplyScalar(wT.s).applyQuaternion(wT.q).add(wT.p); b.set(-0.16 * cross, 0, -0.30 - 0.22 * cross).multiplyScalar(wT.s).applyQuaternion(wT.q).add(wT.p); if (wakeN > 1) { const sp1 = a.distanceTo(was) * 240; far = Math.max(far, sp1); wide += (clamp01((sp1 - 2) / 16) * (A.act?.at && t - wakeAcc < A.act.T[0] ? 0.3 : 1) - wide) * 0.22; const w = wide * (1 - 0.5 * slim); tU.lerpVectors(a, b, 0.5 * cross); a.lerpVectors(tU, a, 1 - cross * (1 - w)); b.lerpVectors(a, b, w + (1 - w) * cross); if (cross > 0) b.lerpVectors(b, tU, cross * (1 - w)); } was.copy(a); outP(a, wakeU[wakeAt]); outP(b, wakeV[wakeAt]); quill?.(wakeU[wakeAt], wakeV[wakeAt], A.act, t - wakeAcc, eye);   // a slow blade leaves no more than a thread, so the band begins and ends in a point
    }
    const k = A.act?.name === 'summon' ? 0.5 : clamp01((far - 3) / 14); wakeK += (k - wakeK) * (1 - Math.exp(-dt * (k > wakeK ? 40 : 5.5)));
  }
  const chains = [];
  for (let c = 0; bones[`c${c}_0`]; c++) {
    const b = []; for (let i = 0; bones[`c${c}_${i}`]; i++) b.push(bones[`c${c}_${i}`]);
    const at = []; { const w = V(0, 0, 0); for (const o of b) at.push(w.add(o.position).clone()); }
    at.push(at[at.length - 1].clone().multiplyScalar(2).sub(at[at.length - 2]));
    chains.push({ b, at, dir: b.map((_, i) => at[i + 1].clone().sub(at[i]).normalize()), len: b.map((_, i) => at[i + 1].distanceTo(at[i])), P: at.map(() => V(0, 0, 0)), O: at.map(() => V(0, 0, 0)), fresh: true });
  }
  const inv = new THREE.Quaternion(), par = new THREE.Quaternion(), pin = V(0, 0, 0), last = V(0, 0, 0);
  function swing(dt) {
    const n = Math.max(1, Math.min(6, Math.ceil(dt * 120))), s = dt / n; inv.copy(sp.q).invert();
    for (const c of chains) {
      pin.copy(c.at[0]).multiplyScalar(sp.s).applyQuaternion(sp.q).add(sp.p); const { P, O } = c;
      if (c.fresh || pin.distanceToSquared(P[0]) > 9) { c.fresh = false; for (let i = 0; i < P.length; i++) { P[i].copy(c.at[i]).multiplyScalar(sp.s).applyQuaternion(sp.q).add(sp.p); O[i].copy(P[i]); } }
      last.copy(P[0]);
      for (let k = 1; k <= n; k++) {
        P[0].lerpVectors(last, pin, k / n);
        for (let i = 1; i < P.length; i++) { u.subVectors(P[i], O[i]).multiplyScalar(0.982); O[i].copy(P[i]); P[i].add(u); P[i].y -= 6 * s * s; }
        for (let it = 0; it < 5; it++) for (let i = 1; i < P.length; i++) { u.subVectors(P[i], P[i - 1]); const l = u.length() || 1e-6, e = (l - c.len[i - 1] * sp.s) / l; if (i === 1) P[i].addScaledVector(u, -e); else { P[i].addScaledVector(u, -e * 0.5); P[i - 1].addScaledVector(u, e * 0.5); } }
      }
      par.identity();
      for (let i = 0; i < c.b.length; i++) { u.subVectors(P[i + 1], P[i]).applyQuaternion(inv).normalize(); tQ.setFromUnitVectors(c.dir[i], u); c.b[i].quaternion.copy(par.invert()).multiply(tQ); par.copy(tQ); }   // the turn wanted in the blade's space, less what the link before it already did
    }
  }
  const begin = (act) => { from.h.p.copy(hp.p); from.h.q.copy(hp.q); from.s.p.copy(sp.p); from.s.q.copy(sp.q); from.s.s = sp.s; outw(from.s, from.w); A.act = act; act.t = 0; A.look = 0; A.wish = false; if (act.twirl) { const L = (ST?.homes ?? HOMES).filter((h) => h !== A.home); act.home = A.home = L[Math.floor(Math.random() * L.length)]; } };
  const show = () => { hand.position.copy(hp.p); hand.quaternion.copy(hp.q); sword.position.copy(sp.p).applyQuaternion(still.cq).add(still.cp); sword.quaternion.copy(still.cq).multiply(sp.q); sword.scale.setScalar(sp.s); };
  return {
    /** Something came out of it: the hand starts back. 0..1. */ set flinch(x) { A.flinch = x; },
    chains, off, sword, set quill(fn) { quill = fn; }, set style(n) { ST = STYLE[n] ?? null; }, get style() { return ST; }, get wave() { return wave; }, get ripple() { return wclock; }, get sign() { return signNow(); },
    /** Where the hunter looks from: position, turn, and the sideways ratio of the two lenses. Without it everything is in the hands' own space. */
    see(p, q, k) { eye.p.copy(p); eye.q.copy(q); eye.i.copy(q).invert(); eye.k = k; }, get eye() { return eye; },
    /** The hands' group is shaken by every step; the steel is not in it. p, r: where the group stands when nothing shakes it, g: where it is now. */
    frame(p, r, g) { still.matrix.compose(p, tQ.setFromEuler(r), sS); still.i.copy(still.matrix).invert(); sM.compose(g.position, g.quaternion, sS).invert().multiply(still.matrix).decompose(still.cp, still.cq, sS); sS.set(1, 1, 1); }, still,
    /** Held up to the eye: along the view, over both hands, once about itself; then upright; then home in one of its ways. */
    inspect() { if (A.act) A.wish = true; else if (!A.look) A.look = 1e-3; }, get looking() { return A.look > 0; },
    /** How much longer the wake hangs: a way through many is seen as a whole. */
    get span() { return A.span ?? 1; }, get glow() { return A.glow; }, get act() { return A.act; }, hand: hp, blade: sp,
    get contact() { return A.contact >= 0 && A.act ? A.contact - A.act.t : -1; },
    summon() { idle(A.t); hp.p.copy(HAND_LOW.p); hp.q.copy(HAND_LOW.q); sp.p.copy(BEHIND.p); sp.q.copy(BEHIND.q); sp.s = 1; A.end = 'R'; for (const c of chains) c.fresh = true; for (const m of pastP) { m.p.copy(sp.p); m.q.copy(sp.q); m.s = 1; } wakeN = 0; wakeK = 0; begin({ name: 'summon', end: SUMMON }); A.contact = -1; show(); },
    /** The next of the ordinary cuts: it begins where the last one ended and is none of the last three. */
    next(fin = false, roll = Math.random()) { const L = (fin ? ST?.fin ?? FINISH : ST?.combo ?? COMBO).filter((n) => !A.past.includes(n) && (CUTS[n].from === 'any' || CUTS[n].from === (A.act?.at ? A.end : 'R'))), n = L[Math.floor(roll * L.length) % L.length] ?? (fin ? 'verdict' : A.end === 'L' && A.act?.at ? 'back' : 'slash'); A.past.push(n); if (A.past.length > 3) A.past.shift(); return n; },
    /** k = pace (1 = as authored); dist = metres to what it is sent at; reach = the furthest it may go. Returns the seconds until the steel is through the middle of its arc. */
    strike(name = 'slash', k = 1, { hold = false, quick = 1, dist = 4.5, reach = 6.5, at = null, live = null } = {}) {
      if (at) dist = Math.hypot(at.x - eye.p.x, at.y - eye.p.y, at.z - eye.p.z);
      const C = CUTS[name], P = C.pace, T1 = PHASE.wind * P[0] * k * quick, T2 = T1 + PHASE.cut * P[1] * k, T3 = T2 + Math.max(PHASE.rest * P[2] * k, hold || quick < 1 ? 0 : HOME), d = Math.max(3, Math.min(dist, reach)), S = Math.min(4, 1.55 + 0.2 * d), D = Math.max(2.4, d - S * 0.72, S * (C.away ?? 0));
      const aim = at ? { p: eye.p.clone(), q: new THREE.Quaternion().setFromRotationMatrix(_m.lookAt(eye.p, vA.set(at.x, at.y, at.z), vB.set(0, 1, 0))), d: V(0, 0, 0), at: V(at.x, at.y, at.z), live } : null;
      begin({ name, aim, twirl: !hold && quick === 1, dir: C.to === 'L' ? -1 : 1, hand: C.hand, ring: !!C.ring, at: C.at, e: { D, S, H: 0.577 / eye.k, L: Math.max(3.5, reach - S) }, line: !!C.line, disc: !!C.disc, cam: C.cam, T: [T1, T2, T3], beat: Math.max(0.24, T1 + (T2 - T1) * C.hit), end: T3, flip: false, hold }); A.end = C.to;
      C.at(0, k0, A.act.e); const near = Math.abs(k0.q.dot(sp.q)); A.act.flip = Math.abs(tQ.copy(k0.q).multiply(half()).dot(sp.q)) > near;   // both edges cut: the nearer one
      return A.contact = T1 + (T2 - T1) * C.hit;
    },
    /** Sent through somebody and on: goals = [{ x, y, z, live() → {x,y,z} | null }]. Returns the seconds at which it is in each of them. */
    hunt(style, goals, k = 1, { both = false, rnd = Math.random } = {}) {
      outw(sp, w0); const mid = V(0, 0, -0.5 * w0.s).applyQuaternion(w0.q).add(w0.p), v = V(0, 0, 0); if (A.act && wakeN > 6) { const i = (wakeAt - 5 + WN) % WN; v.subVectors(wakeU[wakeAt], wakeU[i]).multiplyScalar(48); }
      const seen = new Map(), G = goals.map((g) => { const id = g.id ?? g; if (!seen.has(id)) seen.set(id, V(g.x, g.y, g.z)); return seen.get(id); }), far = Math.max(...G.map((g) => g.distanceTo(eye.p))), S = Math.min(5, 1.4 + 0.16 * far + 0.08 * Math.max(0, far - 6)), size = S * (0.45 + 0.55 / eye.k);
      const c = makeCourse(style, { p: mid, v }, G, { eye: eye.p, size, pace: k, rnd }), dir = rnd() < 0.5 ? -1 : 1, hd = { drill: 'push', needle: 'push', fang: 'flick', bolt: 'flick', dive: 'up', rise: 'low', hook: dir < 0 ? 'r' : 'l', loop: 'flick' }[style] ?? 'r', many = both && G.length > 2;
      begin({ name: style, course: c, goals, was: G, size, line: c.line, disc: !c.line, cam: [0.03 * dir, 0.02, 0.03 * dir, both ? 5 : 2.5], hand: both ? HANDS.weave : HANDS[ST?.hands[hd] ?? hd], ball: many, beat: Math.max(both ? 0.32 : 0.24, c.hits[0]), twirl: true, dir, T: [Math.min(0.12, c.hits[0] * 0.5), c.T, c.T + HOME], end: c.T + HOME }); A.end = 'R'; A.contact = c.hits[0]; return c.hits;
    },
    update(dt, sprint = 0, charge = 0) {
      { const a = A.act; if (a?.course) a.goals.forEach((g, i) => { const p = g.live?.(); if (p) a.course.shift(i, vA.set(p.x, p.y, p.z).sub(a.was[i])); }); else if (a?.aim?.live && a.t < a.T[1]) { const p = a.aim.live(); if (p) a.aim.d.set(p.x, p.y, p.z).sub(a.aim.at); } }
      heed(dt); if (A.look > 0 && (A.look += dt) > (ST?.look ?? LOOK_T)) A.look = 0; A.t += dt; if (!A.act && !A.look) A.ease += dt; A.sprint = sprint; A.charge = charge; idle(A.t); const a = A.act; let heat = 0.28 + 0.10 * Math.sin(A.t * 1.9);
      wasQ.copy(sp.q); if (a) { a.t += dt; if (a.hold) a.t = Math.min(a.t, a.T[0]); drift(a.t, steel(a.t, sp)); palm(a.t, hp); heat = a.name === 'summon' ? 1 - 0.7 * clamp01(a.t / a.end) : a.t < a.T[1] ? 1 : 1 - 0.7 * clamp01((a.t - a.T[1]) / (a.T[2] - a.T[1])); if (a.t >= a.end) { A.act = null; if (A.wish) { A.wish = false; A.look = 1e-3; } } }   // asked for while it was still on its way
      else { drift(0, steel(0, sp)); palm(0, hp); } heat = Math.max(heat, charge); if (a?.name !== 'summon' && dt > 0 && wasQ.angleTo(sp.q) > 100 * dt) sp.q.copy(wasQ.rotateTowards(sp.q, 100 * dt));   // two turns that meet head on: the shorter way is not taken in a single frame
      A.span = (A.span ?? 1) + ((a?.course && a.t < a.T[1] + 0.15 ? 2 : 1) - (A.span ?? 1)) * (1 - Math.exp(-dt * 7)); trace(dt); flesh(dt); other(dt); if (a?.name !== 'summon') apart(); A.glow += (heat - A.glow) * (1 - Math.exp(-dt * 12)); swing(dt); show(); remember(dt);
    },
    /** Where the steel was `sec` seconds ago (a quarter of a second at most), in the hands' own space: a blade in pieces flies its own path. */
    past(sec, o) { const x = Math.max(0, Math.min(PN - 2, sec * 240)); if (x <= 0) { o.p.copy(sp.p); o.q.copy(sp.q); o.s = sp.s; return o; } const i = Math.floor(x), a = i ? pastP[(pastN - i + 1 + PN) % PN] : sp, b = pastP[(pastN - i + PN) % PN]; return mix(a, b, x - i, o); },
    get lookAt() { return A.look; },
    /** Fills a ribbon with the last `win` seconds of the path (a second at most), its edges moved out by `fat`; returns how strongly it shows. */
    trail(tr, TN, win, g, fat = 0) {
      const n = Math.min(wakeN - 1, Math.round(win * 240)); if (n < 4 || wakeK < 0.02) return 0;
      for (let j = 0; j < TN; j++) {
        const x = n * j / (TN - 1), i = Math.floor(x), f = x - i, i0 = (wakeAt - i + WN) % WN, i1 = (wakeAt - Math.min(n, i + 1) + WN) % WN;
        inP(u.lerpVectors(wakeU[i0], wakeU[i1], f), u); inP(v.lerpVectors(wakeV[i0], wakeV[i1], f), v); const e = smooth(clamp01((j / (TN - 1) - 0.3) / 0.7)); if (cross > 0.02) { const m = tU.addVectors(u, v).multiplyScalar(0.5), q = cross * (1 - Math.min(1, j / (TN * 0.22)) * (1 - e)); u.lerp(m, q); v.lerp(m, q); } else v.lerp(u, 0.94 * e); v.lerp(u, 0.96 * (1 - flow(i, n))); const w = fat * (0.4 + j / TN) * (1 - 0.6 * e); hD.subVectors(u, v);   // it thins to a point behind, like a stroke of a brush
        u.addScaledVector(hD, w * 0.5); v.addScaledVector(hD, -w);
        u.applyMatrix4(g.matrix); v.applyMatrix4(g.matrix); if (u.z > -0.16) u.z = -0.16; if (v.z > -0.16) v.z = -0.16;
        tr.pos[j * 6] = u.x; tr.pos[j * 6 + 1] = u.y; tr.pos[j * 6 + 2] = u.z; tr.pos[j * 6 + 3] = v.x; tr.pos[j * 6 + 4] = v.y; tr.pos[j * 6 + 5] = v.z;
      }
      return wakeK;
    },
  };
}
