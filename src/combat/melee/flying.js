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
// { D: metres to the middle of the cut, S: size of the blade out there (a spirit's sword grows as it goes), L: how far a line may run }.
const tU = V(0, 0, 0), tF = new THREE.Quaternion(), AXZ = V(0, 0, 1);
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
const drop = (h, z, n) => (k, o, e) => { o.s = e.S; o.p.set(0.05 * e.D, h * e.S * (1 - k) - 0.35 * k, -e.D * z); aimQuat(tU.set(-0.04, -1, 0.10), V(...n), o.q); return o; };
const FROM = {   // the hand: where it is drawn back to, and where the order leaves it
  r: [pose([0.27, -0.16, -0.42], [0.45, 0.85, -0.28], [0.80, -0.30, 0.45]), pose([0.18, -0.25, -0.47], [-0.62, -0.10, -0.78], [0.05, 0.98, -0.16])],
  l: [pose([0.10, -0.26, -0.45], [-0.75, 0.10, -0.65], [0.10, 0.98, 0.05]), pose([0.29, -0.17, -0.45], [0.42, 0.60, -0.68], [0.70, 0.10, 0.70])],
  up: [pose([0.25, -0.10, -0.42], [0.05, 0.98, 0.10], [0.70, 0.0, 0.70]), pose([0.20, -0.29, -0.48], [-0.12, -0.35, -0.93], [0.35, 0.86, -0.36])],
  low: [pose([0.22, -0.31, -0.44], [0.05, -0.25, -0.97], [0.30, 0.92, -0.22]), pose([0.24, -0.13, -0.46], [0.02, 0.97, -0.22], [0.72, 0.06, 0.69])],
  jab: [pose([0.21, -0.25, -0.38], [-0.05, 0.42, -0.90], [0.62, 0.62, 0.45]), pose([0.13, -0.20, -0.60], [-0.12, 0.10, -0.99], [0.30, 0.94, 0.12])],
  flick: [pose([0.12, -0.23, -0.45], [-0.60, 0.45, -0.66], [0.15, 0.85, 0.35]), pose([0.32, -0.20, -0.46], [0.50, 0.35, -0.79], [0.55, 0.45, 0.60])],
  sky: [pose([0.085, -0.22, -0.47], [-0.06, 0.96, -0.26], [0.93, 0.12, 0.30]), pose([0.33, -0.08, -0.47], [0.42, 0.84, -0.34], [0.30, 0.30, 0.90])],   // both hands: palms together, then apart over the head
  push: [pose([0.17, -0.27, -0.36], [0.02, 0.62, -0.78], [0.75, 0.45, 0.45]), pose([0.13, -0.22, -0.58], [-0.10, 0.12, -0.99], [0.45, 0.88, 0.10])],
};
// from / to: the side the steel starts on and ends on, so that one cut can grow out of the last. pace: [wind, cut, rest] against PHASE.
// cam: how the blow pulls the head, [roll, pitch, yaw, fov].
// sign: what the fingers do while the hand draws back and when it lets go (vmArms.js SIGNS); both: the other hand helps.
const SIGN = { r: ['orchid', 'seal'], l: ['loose', 'palm'], up: ['palm', 'seal'], low: ['claw', 'orchid'], push: ['fist', 'palm'], jab: ['snap', 'seal'], flick: ['orchid', 'loose'], sky: ['seal', 'palm'] };
const cut = (at, hit, hand, from, to, cam, o = {}) => ({ at, hit, wind: FROM[hand][0], snap: FROM[hand][1], sign: SIGN[hand], from, to, cam, pace: [1, 1, 1], ...o });
// Small ones. A peck goes in and is out again; two flicks or a broken cut are two short arcs with the turn of the wrist between them.
const peck = (a, n, back) => { const A = V(...a), B = V(0, 0, 0), q = new THREE.Quaternion(); return (k, o, e) => { B.set(0, -0.10 * e.D, -e.D - 0.35 * e.S); aimQuat(tU.subVectors(B, A), V(...n), q); const u = k < 0.5 ? smooth(k * 2) : 1 - back * smooth(Math.min(1, k * 2 - 1)); o.p.lerpVectors(A, B, u); o.q.copy(q); o.s = 1 + (e.S - 1) * Math.min(1, k * 2.5); return o; }; };
const twice = (one, two) => { const x = { p: V(0, 0, 0), q: new THREE.Quaternion(), s: 1 }, y = { p: V(0, 0, 0), q: new THREE.Quaternion(), s: 1 }; return (k, o, e) => { one(Math.min(1.1, k / 0.46), x, e); two(Math.max(-0.1, (k - 0.54) / 0.46), y, e); const m = smooth(clamp01((k - 0.40) / 0.20)); o.p.lerpVectors(x.p, y.p, m); o.q.slerpQuaternions(x.q, y.q, m); o.s = e.S; return o; }; };
export const CUTS = {
  slash: cut(arc([0.10, 0.05], 0.5, [0.80, 0.60, 0], [-0.42, 0.56, -1], 1.45, -1.5), 0.5, 'r', 'R', 'L', [0.05, 0.03, 0.05, 2]),              // right shoulder to left hip
  back: cut(arc([-0.10, 0.05], 0.5, [-0.86, -0.50, 0], [-0.35, 0.62, -1], 1.45, -1.45), 0.5, 'l', 'L', 'R', [-0.05, -0.03, -0.05, 2]),        // left hip, up to the right
  reap: cut(arc([0.05, -0.35], 0.6, [1, 0.10, 0], [0, 0.52, -1], 1.55, -1.6), 0.5, 'r', 'R', 'L', [0.03, 0.01, 0.08, 2]),               // flat, waist high, right to left
  scythe: cut(arc([-0.05, -0.35], 0.6, [-1, 0.14, 0], [0, 0.52, -1], 1.55, -1.6), 0.5, 'l', 'L', 'R', [-0.03, 0.01, -0.08, 2]),          // and the same way home
  gallows: cut(arc([-0.10, 0.05], 0.5, [-0.72, 0.69, 0], [0.46, 0.50, -1], 1.45, -1.45), 0.5, 'up', 'L', 'R', [-0.05, 0.04, -0.04, 2.5]),    // left shoulder to right hip
  exhume: cut(arc([0.25, 0.10], 0.5, [0.45, -0.89, 0], [0.66, 0.33, -1], 1.45, -1.40), 0.48, 'low', 'R', 'L', [0.03, -0.07, 0.02, 2.5]),        // out of the ground, upwards
  hatchet: cut(arc([0.30, 0], 0.5, [0.22, 0.97, 0], [-0.55, 0.05, -1], 1.5, -1.0), 0.6, 'up', 'any', 'R', [0.02, 0.09, 0, 3], { pace: [1.15, 0.9, 1] }),   // overhead
  raven: cut(disc([0.18, 1, 0.12], 0.22, -0.25, 3), 0.45, 'push', 'any', 'R', [0.03, 0.02, 0.05, 2], { pace: [0.6, 2.2, 0.9], disc: true }),            // a wheel, out and back
  // the short ones, so that the big ones have something to stand beside
  beak: cut(peck([1.05, -0.45, -1.5], [0.35, 0.9, 0.2], 0.55), 0.5, 'jab', 'any', 'R', [0, 0.03, 0, 2], { line: true, pace: [0.7, 1.5, 0.8] }),
  poke: cut(peck([-1.05, 0.35, -1.5], [-0.5, 0.8, 0.2], 0.85), 0.5, 'jab', 'any', 'L', [0, 0.03, -0.02, 2], { line: true, pace: [0.8, 1.5, 0.8] }),
  pendulum: cut(arc([0.05, 0.05], 0.45, [0.42, 0.90, 0], [-0.45, 0.25, -1], -1.3, 1.2), 0.55, 'low', 'any', 'R', [0.03, -0.05, 0, 2], { pace: [0.8, 1.1, 0.9] }),
  roll: cut(twice(arc([0.05, 0.12], 0.45, [0.96, 0.28, 0], [-0.2, 0.6, -1], 1.0, -1.0), arc([0, -0.12], 0.45, [0.96, -0.28, 0], [0.2, 0.6, -1], -1.0, 1.0)), 0.25, 'flick', 'R', 'R', [0.03, 0, 0.05, 2], { pace: [0.8, 2.1, 0.9] }),
  cross: cut(twice(arc([0, 0.10], 0.45, [-0.72, 0.69, 0], [0.46, 0.50, -1], 1.2, 0.0), arc([0, 0], 0.45, [-0.72, 0.69, 0], [0.46, 0.50, -1], 0.0, -1.35)), 0.75, 'flick', 'L', 'R', [-0.04, 0.05, -0.03, 2.5], { pace: [0.9, 1.7, 1] }),
  scoop: cut(arc([-0.20, 0.10], 0.5, [-0.55, -0.84, 0], [-0.62, 0.36, -1], 1.4, -1.40), 0.5, 'l', 'L', 'R', [-0.04, -0.05, -0.04, 2]),
  // the third strikes
  pierce: cut(thrust([0.46, -0.16, -0.7], [0.3, 0.9, 0.2], 2 * Math.PI), 0.5, 'push', 'any', 'R', [0, 0.04, 0, 5], { line: true, pace: [1.1, 1.1, 1.1] }),
  millstone: cut(disc([-0.75, 0.66, 0.1], 0.10, 0.05, 5), 0.45, 'r', 'any', 'R', [0.06, 0.03, 0.04, 4], { pace: [0.8, 2.6, 1], disc: true, both: true }),              // the wheel on its edge, all the way down the line
  verdict: cut(arc([0.25, 0.25], 0.45, [0.22, 0.97, 0], [0, 0, -1], 1.45, -0.7 - 2 * Math.PI), 0.42, 'up', 'any', 'R', [0.03, 0.10, 0, 5], { pace: [1, 2.3, 1.1], disc: true, away: 1.75 }),   // over the top, all the way round and through again
  guillotine: cut(drop(1.9, 1.15, [0, 0.1, 1]), 0.85, 'sky', 'any', 'R', [0, 0.13, 0, 5], { both: true, pace: [1.3, 0.9, 1.2], line: true }),
  // orders of their own: the art, the dash, the fall
  crown: cut(arc([0, -0.55], 0.5, [1, 0, 0], [0, 1, -0.28], 1.85, -1.85), 0.5, 'up', 'any', 'L', [0.10, -0.05, 0.04, 6], { pace: [0.8, 2.63, 1.5], away: 1.75, wind: FROM.sky[0], snap: FROM.sky[1], sign: SIGN.sky, both: true }),   // the art: once over the whole sky, right to left; the others step out along it
  sweep: cut(arc([0, -0.45], 0.7, [1, 0.04, 0], [0, 0.42, -1], 1.75, -1.75), 0.5, 'r', 'R', 'L', [0.04, 0, 0.10, 3], { pace: [0.6, 1.1, 1] }),
  dive: cut(drop(1.0, 0.9, [0, 0.1, 1]), 0.8, 'up', 'any', 'R', [0, 0.12, 0, 5], { line: true }),
};
export const COMBO = ['slash', 'back', 'reap', 'scythe', 'gallows', 'exhume', 'hatchet', 'raven', 'beak', 'poke', 'pendulum', 'roll', 'cross', 'scoop'], FINISH = ['pierce', 'millstone', 'verdict', 'guillotine'];
export const SHORT = ['beak', 'poke', 'pendulum', 'roll', 'cross'];   // small on purpose
export const PHASE = { wind: 0.15, cut: 0.19, rest: 0.55 };   // s, at the weapon's own pace
const LEAD = 0.085, ARM = 30;                                             // the hand is this much ahead of the steel
const HAND = pose([0.205, -0.265, -0.47], [-0.22, 0.74, -0.64], [0.62, 0.40, 0.60]), HAND_LOW = pose([0.24, -0.50, -0.26], [0.0, 0.5, -0.86], [0.8, 0.5, 0.1]);
const HANG = pose([0.80, -0.26, -1.72], [-0.20, 0.82, -0.54], [0.05, 0.50, 0.86]), BEHIND = pose([0.85, 0.62, 0.35], [-0.35, 0.10, -0.93], [0.5, 0.8, 0.3]);
const SUMMON = 0.62, HOME = 0.95;   // s: the way back to the hand, with the whirl

export function makeFlyer(hand, sword, bones) {
  const REST = { D: 3.2, S: 1.6, L: 5 }, A = { end: 'R', past: [], t: 0, act: null, glow: 0.3, contact: -1, sprint: 0, charge: 0 };
  const tQ = new THREE.Quaternion(), dQ = new THREE.Quaternion(), u = V(0, 0, 0), v = V(0, 0, 0);
  const hp = pose([0, 0, 0], [0, 0, -1], [0, 1, 0]), sp = pose([0, 0, 0], [0, 0, -1], [0, 1, 0]), from = { w: pose([0, 0, 0], [0, 0, -1], [0, 1, 0]), h: pose([0, 0, 0], [0, 0, -1], [0, 1, 0]), s: pose([0, 0, 0], [0, 0, -1], [0, 1, 0]) };
  // The eye: where it is in the world, how it is turned, and what a metre to the side at a metre's distance comes to under the hands' own lens.
  // Whatever is sent at somebody is kept in the world and laid under the hands' camera again every frame: the hunter may turn away from it.
  const eye = { p: V(0, 0, 0), q: new THREE.Quaternion(), i: new THREE.Quaternion(), k: 1 }, vA = V(0, 0, 0), vB = V(0, 0, 0), vN = V(0, 0, 0);
  const inP = (w, o) => { o.copy(w).sub(eye.p).applyQuaternion(eye.i); o.x *= eye.k; o.y *= eye.k; return o; }, outP = (m, o) => { o.copy(m); o.x /= eye.k; o.y /= eye.k; return o.applyQuaternion(eye.q).add(eye.p); };
  const lay = (f, a, o) => { vA.set(0, 0, -a.s).applyQuaternion(a.q).add(a.p); vN.set(0, 0.1 * a.s, 0).applyQuaternion(a.q).add(a.p); f(a.p, vB); f(vA, vA); f(vN, vN); vN.sub(vB); o.p.copy(vB); vA.sub(vB); o.s = vA.length(); aimQuat(vA, vN, o.q); return o; };
  const inn = (a, o) => lay(inP, a, o), outw = (a, o) => lay(outP, a, o), w0 = pose([0, 0, 0], [0, 0, -1], [0, 1, 0]), w1 = pose([0, 0, 0], [0, 0, -1], [0, 1, 0]);
  const mix = (a, b, k, o) => { o.p.lerpVectors(a.p, b.p, k); o.q.slerpQuaternions(a.q, b.q, k); o.s = a.s + (b.s - a.s) * k; return o; };
  const idleS = { s: 1, p: V(0, 0, 0), q: new THREE.Quaternion() }, idleH = { s: 1, p: V(0, 0, 0), q: new THREE.Quaternion() }, k0 = { s: 1, p: V(0, 0, 0), q: new THREE.Quaternion() };
  /** Where both hang when nothing is asked of them: a slow figure of eight, a lazy roll. */
  function idle(t) {
    const s = A.sprint;
    idleS.s = 1; idleS.p.copy(HANG.p); idleS.p.x += Math.sin(t * 1.1) * 0.022 + 0.05 * s; idleS.p.y += Math.sin(t * 2.2) * 0.014 - 0.07 * s; idleS.p.z += Math.cos(t * 0.8) * 0.02 + 0.10 * s;
    idleS.q.copy(HANG.q).multiply(dQ.setFromAxisAngle(AXZ, Math.sin(t * 0.9) * 0.09));
    idleH.p.copy(HAND.p); idleH.p.y += Math.sin(t * 1.6 - 0.5) * 0.004 - 0.03 * s; idleH.q.copy(HAND.q).multiply(dQ.setFromAxisAngle(AXZ, Math.sin(t * 0.9 - 0.4) * 0.03));
    if (A.charge > 0.001) {   // held back for the heavy cut: both already where it starts, trembling
      const c = smooth(clamp01(A.charge)), j = A.charge > 0.95 ? 0.004 : 0.0015; CUTS.gallows.at(0, k0, REST); if (Math.abs(k0.q.dot(idleS.q)) < Math.abs(tQ.copy(k0.q).multiply(half()).dot(idleS.q))) k0.q.copy(tQ);
      idleS.p.lerp(k0.p, c); idleS.q.slerp(k0.q, c); idleS.s = 1 + (k0.s - 1) * c; idleS.p.x += Math.sin(t * 71) * j * c; idleS.p.y += Math.cos(t * 83) * j * c; idleH.p.lerp(CUTS.gallows.wind.p, c); idleH.q.slerp(CUTS.gallows.wind.q, c);
    }
  }
  const half = () => dQ.setFromAxisAngle(AXZ, Math.PI), cutAt = (a, k, o) => {
    a.at(k, o, a.e); const F = a.aim; if (F) { vA.set(0, 0, -o.s).applyQuaternion(o.q).add(o.p); vN.set(0, 0.1 * o.s, 0).applyQuaternion(o.q).add(o.p); vB.copy(o.p); for (const p of [vA, vN, vB]) { p.x /= eye.k; p.y /= eye.k; p.applyQuaternion(F.q).add(F.p).add(F.d); inP(p, p); } vN.sub(vB); vA.sub(vB); o.p.copy(vB); o.s = vA.length(); aimQuat(vA, vN, o.q); }
    if (a.flip) o.q.multiply(half()); return o; };
  /** On the way home it is whirled round its own middle, like a stick by one that is pleased with himself, and stops in its place by the hand. */
  const MID = 0.42, TWIRL = 2, whirl = (k, dir, o) => { const s = clamp01((k - 0.20) / 0.80); if (s <= 0 || s >= 1) return o; const an = dir * TWIRL * 2 * Math.PI * smooth(s); vA.set(0, 0, -MID * o.s).applyQuaternion(o.q).add(o.p); o.q.multiply(dQ.setFromAxisAngle(_y.set(0, 1, 0), an)); o.p.copy(vA).sub(vB.set(0, 0, -MID * o.s).applyQuaternion(o.q)); return o; };
  const goes = (a, t, o) => { a.course.at(t, o); o.s = a.size; vA.set(0, 0, 0.5 * o.s).applyQuaternion(o.q); o.p.add(vA); inn(o, o); return o; };
  /** The steel at second t of the present order. */
  function steel(t, o) {
    const a = A.act; if (!a) { o.p.copy(idleS.p); o.q.copy(idleS.q); o.s = idleS.s; return o; }
    if (a.name === 'summon') { const k = clamp01(t / SUMMON), e = k < 0.72 ? 1.06 * (1 - 2 ** (-9 * k / 0.72)) : 1 + 0.06 * (1 - smooth((k - 0.72) / 0.28)); mix(from.s, idleS, Math.min(1, e), o); o.p.z -= Math.max(0, e - 1) * 1.6; return o; }
    const [T1, T2, T3] = a.T, fs = inn(from.w, w0);
    if (a.course) {
      if (t < T2) { goes(a, t, o); const k = smooth(clamp01(t / 0.13)); if (k < 1) { vA.set(0, 0, -0.5 * o.s).applyQuaternion(o.q).add(o.p); o.q.slerpQuaternions(fs.q, o.q, k); o.s = fs.s + (o.s - fs.s) * k; o.p.copy(vA).sub(vB.set(0, 0, -0.5 * o.s).applyQuaternion(o.q)); } return o; }
      const k = clamp01((t - T2) / (T3 - T2)), h = 0.07; goes(a, T2, k0); goes(a, T2 - 0.02, w1); vA.subVectors(k0.p, w1.p).divideScalar(0.02).clampLength(0, 14); k0.p.addScaledVector(vA, h * (1 - Math.exp(-(t - T2) / h)));   // carried on a little by its own weight
      return whirl(k, a.dir, mix(k0, idleS, smooth(clamp01(k / 0.72)), o));
    }
    if (t < T1) { const k = t / T1, e = smooth(clamp01(k)); mix(fs, cutAt(a, 0, k0), e, o); return o; }
    if (t < T2) { const k = (t - T1) / (T2 - T1); return cutAt(a, a.disc ? 0.6 * k + 0.4 * k * k * (3 - 2 * k) : 0.2 * k + 0.8 * k * k * (3 - 2 * k), o); }   // slow to start, all of its weight in the middle
    const k = clamp01((t - T2) / (T3 - T2)); cutAt(a, a.line || a.disc ? 1 + 0.02 * out3(clamp01(k / 0.4)) : 1 + 0.16 * out3(clamp01(k / 0.5)), k0);   // the weight carries it on
    return a.twirl ? whirl(k, a.dir, mix(k0, idleS, smooth(clamp01((k - 0.16) / 0.60)), o)) : mix(k0, idleS, smooth(clamp01((k - 0.14) / 0.86)), o);
  }
  function palm(t, o) {
    const a = A.act; if (!a) { o.p.copy(idleH.p); o.q.copy(idleH.q); return o; }
    if (a.name === 'summon') { const k = clamp01(t / SUMMON); mix(from.h, idleH, out3(clamp01(k / 0.8)), o); o.q.multiply(dQ.setFromAxisAngle(_x.set(1, 0, 0), 0.5 * Math.sin(Math.PI * clamp01(k / 0.75)))); return o; }
    const T1 = Math.max(a.T[0], 0.15), T2 = Math.max(a.T[1], T1 + 0.17), T3 = Math.max(a.T[2], T2 + 0.3); t += LEAD;   // flesh is slower than the steel
    if (t < T1) return mix(from.h, a.wind, smooth(clamp01(t / T1)), o);
    if (t < T2) return mix(a.wind, a.snap, smooth((t - T1) / (T2 - T1)), o);
    return mix(a.snap, idleH, smooth(clamp01(((t - T2) / (T3 - T2) - 0.15) / 0.85)), o);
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
  function flesh(dt) { if (!hold.on) { hold.on = true; hold.p.copy(hp.p); hold.q.copy(hp.q); } hp.p.copy(pull(hold.p, hp.p, hold.v, ARM, dt)); hp.q.copy(turn(hold.q, hp.q, hold.w, ARM, dt)); }
  // the other hand: only there when an order takes both
  const off = { p: V(-0.24, -0.62, -0.22), q: new THREE.Quaternion(), k: 0, sign: 'loose' }, offT = pose([0, 0, 0], [0, 0, -1], [0, 1, 0]);
  const flipX = (a, o) => { o.p.set(-a.p.x, a.p.y, a.p.z); o.q.set(a.q.x, -a.q.y, -a.q.z, a.q.w); return o; };
  function other(dt) {
    const a = A.act, on = !!a?.both && a.t < a.T[1] + 0.22, f = 1 - Math.exp(-dt * (on ? 16 : 9)); off.k += ((on ? 1 : 0) - off.k) * f; if (!on && off.k < 0.02) { off.k = 0; off.p.set(-0.24, -0.62, -0.22); offV.set(0, 0, 0); offW.set(0, 0, 0); return; }
    if (on) { flipX(a.t < a.T[0] ? a.wind : a.snap, offT); if (a.course) { offT.p.x -= 0.07 * tr.x; offT.p.y += 0.06 * tr.y; } if (off.k < 0.2 && offW.lengthSq() === 0) off.q.copy(offT.q); turn(off.q, offT.q, offW, 24, dt); pull(off.p, offT.p, offV, 24, dt); off.sign = a.sign[a.t < a.T[0] ? 0 : 1]; }
    else { offT.p.set(-0.24, -0.62, -0.22); pull(off.p, offT.p, offV, 14, dt); off.sign = 'loose'; }
  }
  const signNow = () => { const a = A.act; if (!a) return A.sprint > 0.5 ? 'loose' : 'seal'; if (a.name === 'summon') return a.t < 0.3 ? 'claw' : 'seal'; return a.t < a.T[0] ? a.sign[0] : a.t < a.T[1] + 0.16 ? a.sign[1] : a.twirl && a.t < a.T[2] - 0.16 ? 'one' : 'seal'; };
  const hA = V(0, 0, 0), hD = V(0, 0, 0), bA = V(0, 0, 0), bD = V(0, 0, 0), CLEAR = 0.115;
  function apart() {
    hA.copy(hp.p); hD.set(0, 0, -0.19).applyQuaternion(hp.q); bA.set(0, 0, 0.42 * sp.s).applyQuaternion(sp.q).add(sp.p); bD.set(0, 0, -1.42 * sp.s).applyQuaternion(sp.q); u.subVectors(hA, bA);
    const a = hD.dot(hD), e = bD.dot(bD), f = bD.dot(u), c = hD.dot(u), b = hD.dot(bD), den = a * e - b * b; let s = den > 1e-7 ? clamp01((b * f - c * e) / den) : 0, k = (b * s + f) / e;
    if (k < 0) { k = 0; s = clamp01(-c / a); } else if (k > 1) { k = 1; s = clamp01((b - c) / a); }
    u.copy(bA).addScaledVector(bD, k).sub(hA).addScaledVector(hD, -s); const d = u.length(); if (d >= CLEAR) return; if (d < 1e-4) u.set(0, 0, -1); else u.divideScalar(d); sp.p.addScaledVector(u, CLEAR - d);
  }
  // ---------------------------------------------------------------- chains: every link that has a bone is a weight on a string
  const WN = 240, wakeU = Array.from({ length: WN }, () => V(0, 0, 0)), wakeV = wakeU.map(() => V(0, 0, 0)), wT = pose([0, 0, 0], [0, 0, -1], [0, 1, 0]), was = V(0, 0, 0), wa = V(0, 0, 0), wb = V(0, 0, 0); let wakeAt = 0, wakeN = 0, wakeAcc = 0, wakeK = 0, cross = 0, wide = 0;
  /** The path of the edge, 240 marks a second, kept from one order to the next. */
  function remember(dt) {
    wakeAcc += Math.min(dt, 0.12); const t = A.act ? A.act.t : 0; let far = 0;
    while (wakeAcc >= 1 / 240) {
      wakeAcc -= 1 / 240; if (A.act) steel(Math.max(0, t - wakeAcc), wT); else { wT.p.copy(sp.p); wT.q.copy(sp.q); wT.s = sp.s; }
      cross += ((A.act?.line ? 1 : 0) - cross) * 0.12; wakeAt = (wakeAt + 1) % WN; wakeN = Math.min(WN, wakeN + 1); const a = wa, b = wb;
      a.set(0.16 * cross, 0, -1.02 + 0.5 * cross).multiplyScalar(wT.s).applyQuaternion(wT.q).add(wT.p); b.set(-0.16 * cross, 0, -0.30 - 0.22 * cross).multiplyScalar(wT.s).applyQuaternion(wT.q).add(wT.p); if (wakeN > 1) { const sp1 = a.distanceTo(was) * 240; far = Math.max(far, sp1); wide += (clamp01((sp1 - 2) / 16) * (A.act?.at && t - wakeAcc < A.act.T[0] ? 0.3 : 1) - wide) * 0.22; b.lerpVectors(a, b, wide); } was.copy(a); outP(a, wakeU[wakeAt]); outP(b, wakeV[wakeAt]);   // a slow blade leaves no more than a thread, so the band begins and ends in a point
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
  const begin = (act) => { from.h.p.copy(hp.p); from.h.q.copy(hp.q); from.s.p.copy(sp.p); from.s.q.copy(sp.q); from.s.s = sp.s; outw(from.s, from.w); A.act = act; act.t = 0; };
  const show = () => { hand.position.copy(hp.p); hand.quaternion.copy(hp.q); sword.position.copy(sp.p); sword.quaternion.copy(sp.q); sword.scale.setScalar(sp.s); };
  return {
    chains, off, get sign() { return signNow(); },
    /** Where the hunter looks from: position, turn, and the sideways ratio of the two lenses. Without it everything is in the hands' own space. */
    see(p, q, k) { eye.p.copy(p); eye.q.copy(q); eye.i.copy(q).invert(); eye.k = k; }, get eye() { return eye; },
    /** How much longer the wake hangs: a way through many is seen as a whole. */
    get span() { return A.span ?? 1; }, get glow() { return A.glow; }, get act() { return A.act; }, hand: hp, blade: sp,
    get contact() { return A.contact >= 0 && A.act ? A.contact - A.act.t : -1; },
    summon() { idle(A.t); hp.p.copy(HAND_LOW.p); hp.q.copy(HAND_LOW.q); sp.p.copy(BEHIND.p); sp.q.copy(BEHIND.q); sp.s = 1; A.end = 'R'; for (const c of chains) c.fresh = true; wakeN = 0; wakeK = 0; begin({ name: 'summon', end: SUMMON }); A.contact = -1; show(); },
    /** The next of the ordinary cuts: it begins where the last one ended and is none of the last three. */
    next(fin = false, roll = Math.random()) { const L = (fin ? FINISH : COMBO).filter((n) => !A.past.includes(n) && (CUTS[n].from === 'any' || CUTS[n].from === (A.act?.at ? A.end : 'R'))), n = L[Math.floor(roll * L.length) % L.length] ?? (fin ? 'pierce' : A.end === 'L' && A.act?.at ? 'back' : 'slash'); A.past.push(n); if (A.past.length > 3) A.past.shift(); return n; },
    /** k = pace (1 = as authored); dist = metres to what it is sent at; reach = the furthest it may go. Returns the seconds until the steel is through the middle of its arc. */
    strike(name = 'slash', k = 1, { hold = false, quick = 1, dist = 4.5, reach = 6.5, at = null, live = null } = {}) {
      if (at) dist = Math.hypot(at.x - eye.p.x, at.y - eye.p.y, at.z - eye.p.z);
      const C = CUTS[name], P = C.pace, T1 = PHASE.wind * P[0] * k * quick, T2 = T1 + PHASE.cut * P[1] * k, T3 = T2 + Math.max(PHASE.rest * P[2] * k, hold || quick < 1 ? 0 : HOME), d = Math.max(3, Math.min(dist, reach)), S = Math.min(4, 1.55 + 0.2 * d), D = Math.max(2.4, d - S * 0.72, S * (C.away ?? 0));
      const aim = at ? { p: eye.p.clone(), q: new THREE.Quaternion().setFromRotationMatrix(_m.lookAt(eye.p, vA.set(at.x, at.y, at.z), vB.set(0, 1, 0))), d: V(0, 0, 0), at: V(at.x, at.y, at.z), live } : null;
      begin({ name, aim, twirl: !hold && quick === 1, dir: C.to === 'L' ? -1 : 1, sign: C.sign, both: !!C.both, at: C.at, e: { D, S, L: Math.max(3.5, reach - S) }, line: !!C.line, disc: !!C.disc, cam: C.cam, wind: C.wind, snap: C.snap, T: [T1, T2, T3], end: T3, flip: false, hold }); A.end = C.to;
      C.at(0, k0, A.act.e); const near = Math.abs(k0.q.dot(sp.q)); A.act.flip = Math.abs(tQ.copy(k0.q).multiply(half()).dot(sp.q)) > near;   // both edges cut: the nearer one
      return A.contact = T1 + (T2 - T1) * C.hit;
    },
    /** Sent through somebody and on: goals = [{ x, y, z, live() → {x,y,z} | null }]. Returns the seconds at which it is in each of them. */
    hunt(style, goals, k = 1, { both = false, rnd = Math.random } = {}) {
      outw(sp, w0); const mid = V(0, 0, -0.5 * w0.s).applyQuaternion(w0.q).add(w0.p), v = V(0, 0, 0); if (A.act && wakeN > 6) { const i = (wakeAt - 5 + WN) % WN; v.subVectors(wakeU[wakeAt], wakeU[i]).multiplyScalar(48); }
      const seen = new Map(), G = goals.map((g) => { const id = g.id ?? g; if (!seen.has(id)) seen.set(id, V(g.x, g.y, g.z)); return seen.get(id); }), far = Math.max(...G.map((g) => g.distanceTo(eye.p))), S = Math.min(3.2, 1.35 + 0.16 * far), size = S * (0.45 + 0.55 / eye.k);
      const c = makeCourse(style, { p: mid, v }, G, { eye: eye.p, size, pace: k, rnd }), dir = rnd() < 0.5 ? -1 : 1, hd = { drill: 'push', needle: 'push', fang: 'jab', bolt: 'flick', dive: 'up', rise: 'low', hook: 'l', loop: 'flick' }[style] ?? 'r', H = both ? FROM.sky : FROM[hd];
      begin({ name: style, course: c, goals, was: G, size, line: c.line, disc: !c.line, cam: [0.03 * dir, 0.02, 0.03 * dir, both ? 5 : 2.5], wind: H[0], snap: H[1], sign: both ? SIGN.sky : SIGN[hd], both, twirl: true, dir, T: [Math.min(0.12, c.hits[0] * 0.5), c.T, c.T + HOME], end: c.T + HOME }); A.end = 'R'; A.contact = c.hits[0]; return c.hits;
    },
    update(dt, sprint = 0, charge = 0) {
      { const a = A.act; if (a?.course) a.goals.forEach((g, i) => { const p = g.live?.(); if (p) a.course.shift(i, vA.set(p.x, p.y, p.z).sub(a.was[i])); }); else if (a?.aim?.live && a.t < a.T[1]) { const p = a.aim.live(); if (p) a.aim.d.set(p.x, p.y, p.z).sub(a.aim.at); } }
      A.t += dt; A.sprint = sprint; A.charge = charge; idle(A.t); const a = A.act; let heat = 0.28 + 0.10 * Math.sin(A.t * 1.9);
      if (a) { a.t += dt; if (a.hold) a.t = Math.min(a.t, a.T[0]); steel(a.t, sp); palm(a.t, hp); heat = a.name === 'summon' ? 1 - 0.7 * clamp01(a.t / a.end) : a.t < a.T[1] ? 1 : 1 - 0.7 * clamp01((a.t - a.T[1]) / (a.T[2] - a.T[1])); if (a.t >= a.end) A.act = null; }
      else { steel(0, sp); palm(0, hp); } heat = Math.max(heat, charge);
      A.span = (A.span ?? 1) + ((a?.course && a.t < a.T[1] + 0.15 ? 2 : 1) - (A.span ?? 1)) * (1 - Math.exp(-dt * 7)); trace(dt); flesh(dt); other(dt); if (a?.name !== 'summon') apart(); A.glow += (heat - A.glow) * (1 - Math.exp(-dt * 12)); swing(dt); show(); remember(dt);
    },
    /** Fills a ribbon with the last `win` seconds of the path (a second at most), its edges moved out by `fat`; returns how strongly it shows. */
    trail(tr, TN, win, g, fat = 0) {
      const n = Math.min(wakeN - 1, Math.round(win * 240)); if (n < 4 || wakeK < 0.02) return 0;
      for (let j = 0; j < TN; j++) {
        const x = n * j / (TN - 1), i = Math.floor(x), f = x - i, i0 = (wakeAt - i + WN) % WN, i1 = (wakeAt - Math.min(n, i + 1) + WN) % WN;
        inP(u.lerpVectors(wakeU[i0], wakeU[i1], f), u); inP(v.lerpVectors(wakeV[i0], wakeV[i1], f), v); const w = fat * (0.4 + j / TN); hD.subVectors(u, v); u.addScaledVector(hD, w * 0.5); v.addScaledVector(hD, -w);
        u.applyMatrix4(g.matrix); v.applyMatrix4(g.matrix); if (u.z > -0.16) u.z = -0.16; if (v.z > -0.16) v.z = -0.16;
        tr.pos[j * 6] = u.x; tr.pos[j * 6 + 1] = u.y; tr.pos[j * 6 + 2] = u.z; tr.pos[j * 6 + 3] = v.x; tr.pos[j * 6 + 4] = v.y; tr.pos[j * 6 + 5] = v.z;
      }
      return wakeK;
    },
  };
}
