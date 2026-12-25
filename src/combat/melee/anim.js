// Blade animation (Blade style II): hand-authored keyframe poses per strike, eased, with anticipation -> strike ->
// follow-through -> recovery; per-weapon combo sets + finishers, heavy charge/release, dash-strike, plunge;
// idle stance + breathing, sprint carry, sheath draw; hitstop freeze at contact; camera roll/kick; additive
// ribbon trails with a white-hot core (sampled analytically, smooth at any frame rate); impact flash + sparks.
// Pose = blade-hand position (camera space) + orientation built from the blade direction d and the arm behind it.
import { WORLD, BEND, grabWorld } from '../worldCopy.js';
import { LONE } from './course.js';
import { dusk, DUSK } from '../dusk.js';
import { noiseTexture } from '../impacts.js';
import * as THREE from 'three';
import { buildMeleeViewmodel, MELEE_IDS } from './models.js';
import { gripFrame } from '../vmArms.js';
import { feudNow } from '../feud.js';
import { SKINS, wakeOf } from '../../progression/skins.js';
import { armFit, layFit } from '../armFit.js';
import { SOLVED } from './solved.js';   // keys of every swing fitted to the arm (tools/swing-solve.mjs)
import { ARSENAL_SHAPES, ARSENAL_CAM, ARSENAL_SPEC, makeFlailSim, makeRingHand } from './arsenal.js';   // Penance, Corvid Rings

export { MELEE_IDS };
export const isMeleeId = (id) => MELEE_IDS.includes(id);
export { buildMeleeViewmodel };

// ---------------------------------------------------------------- easing
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const EASE = {
  lin: (x) => x,
  in: (x) => x * x * x,                          // accelerate into the cut
  out: (x) => 1 - (1 - x) ** 3,
  out5: (x) => 1 - (1 - x) ** 5,                 // snap then hang (strike arrival)
  inOut: (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2),
  back: (x) => { const s = 1.7; x -= 1; return x * x * ((s + 1) * x + s) + 1; },
};

// ---------------------------------------------------------------- pose helpers
export const mir = (v) => [-v[0], v[1], v[2]];

// key: { t, p, d, ease, trail?, hit?, cam? }   (t = fraction of the action's duration)
// The first key of a played sequence is always the hand's current pose; 'REST' as last key = the live rest pose.
const K = (t, p, d, ease = 'inOut', o = {}) => ({ t, p, d, ease, ...o });

// ---------------------------------------------------------------- strike library (right hand)
// Camera space, metres: the fist stays on screen through the whole cut (frame half-height = 0.58 * depth). Only hand
// position and blade direction are authored; the roll about the blade comes from the arm (armQuat): the wrist stays
// natural and the edge leads the cut as far as the wrist allows.
const REST = (ease = 'inOut') => K(1, 'REST', null, ease);
export const SHAPES = {
  // kesa-giri: over the right shoulder down to the left hip
  slashDown: () => [
    K(0.17, [0.32, 0.03, -0.44], [0.42, 0.82, 0.4], 'out'),
    K(0.26, [0.17, -0.06, -0.6], [-0.2, 0.42, -0.88], 'in', { trail: 1, hit: 1 }),
    K(0.35, [-0.13, -0.21, -0.58], [-0.82, -0.42, -0.38], 'out5', { trail: 1 }),
    K(0.52, [-0.2, -0.24, -0.52], [-0.88, -0.46, 0.05], 'out', { trail: 1 }),
    REST(),
  ],
  // backhand rising: left hip up to the right
  slashUp: () => [
    K(0.16, [-0.14, -0.2, -0.5], [-0.93, -0.25, 0.1], 'out'),
    K(0.26, [0.08, -0.15, -0.62], [-0.15, 0.2, -0.96], 'in', { trail: 1, hit: 1 }),
    K(0.35, [0.29, -0.03, -0.55], [0.62, 0.72, -0.32], 'out5', { trail: 1 }),
    K(0.52, [0.32, 0.01, -0.52], [0.58, 0.8, 0.12], 'out', { trail: 1 }),
    REST(),
  ],
  horizR2L: () => [
    K(0.17, [0.36, -0.1, -0.42], [0.82, 0.4, 0.4], 'out'),
    K(0.26, [0.14, -0.13, -0.61], [0.0, 0.1, -1], 'in', { trail: 1, hit: 1 }),
    K(0.35, [-0.17, -0.16, -0.55], [-0.95, 0.0, -0.3], 'out5', { trail: 1 }),
    K(0.52, [-0.23, -0.18, -0.49], [-0.95, -0.02, 0.2], 'out', { trail: 1 }),
    REST(),
  ],
  horizL2R: () => [
    K(0.17, [-0.17, -0.15, -0.48], [-0.95, 0.12, 0.2], 'out'),
    K(0.26, [0.08, -0.14, -0.62], [-0.05, 0.1, -1], 'in', { trail: 1, hit: 1 }),
    K(0.35, [0.32, -0.1, -0.53], [0.92, 0.25, -0.28], 'out5', { trail: 1 }),
    K(0.52, [0.36, -0.08, -0.48], [0.85, 0.42, 0.2], 'out', { trail: 1 }),
    REST(),
  ],
  overhead: () => [
    K(0.2, [0.19, 0.08, -0.46], [0.25, 0.78, 0.55], 'inOut'),
    K(0.3, [0.14, 0.05, -0.57], [0.0, 0.8, -0.6], 'in', { trail: 1, hit: 1 }),
    K(0.38, [0.08, -0.14, -0.6], [-0.62, -0.42, -0.66], 'out5', { trail: 1 }),
    K(0.44, [0.07, -0.16, -0.59], [-0.64, -0.5, -0.58], 'out', { trail: 1, judder: 1 }),
    K(0.6, [0.08, -0.19, -0.56], [-0.66, -0.5, -0.56], 'out'),
    REST(),
  ],
  thrust: () => [
    K(0.2, [0.3, -0.24, -0.36], [0.05, 0.78, -0.62], 'out'),
    K(0.34, [0.08, -0.2, -0.67], [-0.26, 0.58, -0.77], 'out5', { trail: 1, hit: 1 }),
    K(0.5, [0.06, -0.18, -0.65], [-0.32, 0.62, -0.72], 'out', { trail: 1 }),
    REST(),
  ],
  // two passes: right -> left, a fast wind over the head, right -> left again deeper
  spin: () => [
    K(0.13, [0.36, -0.08, -0.4], [0.82, 0.38, 0.42], 'out'),
    K(0.21, [0.1, -0.13, -0.62], [0.0, 0.06, -1], 'in', { trail: 1, hit: 1 }),
    K(0.28, [-0.2, -0.14, -0.52], [-0.95, 0.05, -0.2], 'lin', { trail: 1 }),
    K(0.35, [-0.02, 0.08, -0.46], [-0.4, 0.8, 0.45], 'lin', { trail: 1 }),
    K(0.42, [0.32, 0.0, -0.44], [0.8, 0.5, 0.3], 'lin', { trail: 1 }),
    K(0.5, [0.1, -0.14, -0.62], [0.0, -0.02, -1], 'lin', { trail: 1 }),
    K(0.59, [-0.2, -0.19, -0.54], [-0.95, -0.18, -0.2], 'out5', { trail: 1 }),
    K(0.72, [-0.25, -0.21, -0.49], [-0.93, -0.2, 0.15], 'out', { trail: 1 }),
    REST(),
  ],
  // iaido: blade drawn back at the left hip, then one long cut left -> forward -> right, chiburi flick
  iai: () => [
    K(0.22, [-0.15, -0.19, -0.46], [-0.9, -0.12, 0.4], 'inOut'),
    K(0.3, [-0.06, -0.17, -0.56], [-0.85, 0.02, -0.5], 'in', { trail: 1 }),
    K(0.35, [0.1, -0.14, -0.64], [0.0, 0.1, -1], 'lin', { trail: 1, hit: 1 }),
    K(0.42, [0.34, -0.08, -0.52], [0.93, 0.28, -0.22], 'out5', { trail: 1 }),
    K(0.56, [0.37, -0.05, -0.47], [0.8, 0.55, 0.2], 'out', { trail: 1 }),
    K(0.72, [0.31, -0.16, -0.54], [0.85, -0.2, -0.48], 'inOut'),
    REST(),
  ],
  // big committed cleave
  cleave: () => [
    K(0.33, [0.2, 0.1, -0.46], [0.27, 0.76, 0.58], 'inOut'),
    K(0.42, [0.15, 0.07, -0.58], [0.02, 0.8, -0.6], 'in', { trail: 1, hit: 1 }),
    K(0.49, [0.07, -0.14, -0.62], [-0.62, -0.44, -0.65], 'out5', { trail: 1 }),
    K(0.56, [0.06, -0.17, -0.61], [-0.64, -0.54, -0.55], 'out', { trail: 1, judder: 1 }),
    K(0.75, [0.07, -0.19, -0.57], [-0.66, -0.52, -0.54], 'out'),
    REST(),
  ],
  dash: () => [
    K(0.1, [0.37, -0.15, -0.42], [0.92, 0.2, 0.3], 'out'),
    K(0.22, [0.1, -0.17, -0.64], [0.0, 0.03, -1], 'in', { trail: 1, hit: 1 }),
    K(0.32, [-0.2, -0.19, -0.55], [-0.95, -0.02, -0.28], 'out5', { trail: 1 }),
    K(0.52, [-0.26, -0.21, -0.49], [-0.94, -0.05, 0.2], 'out', { trail: 1 }),
    REST(),
  ],
  plungeAir: () => [
    K(0.5, [0.17, 0.08, -0.46], [0.08, 0.85, 0.5], 'out'),
    K(1, [0.18, 0.11, -0.43], [0.15, 0.76, 0.62], 'inOut'),
  ],
  plungeLand: () => [
    K(0.1, [0.14, 0.05, -0.6], [0.0, 0.8, -0.58], 'in', { trail: 1 }),
    K(0.17, [0.08, -0.14, -0.62], [-0.6, -0.48, -0.64], 'out5', { trail: 1, hit: 1 }),
    K(0.26, [0.07, -0.17, -0.61], [-0.62, -0.56, -0.55], 'out', { trail: 1, judder: 1 }),
    K(0.5, [0.08, -0.19, -0.57], [-0.64, -0.54, -0.54], 'out'),
    REST(),
  ],
  // draw: the fist rises from below the frame, blade swinging up into the guard
  equip: () => [
    K(0.0, [0.26, -0.75, -0.34], [0.35, 0.3, -0.88], 'lin'),
    K(0.5, [0.3, -0.12, -0.46], [0.45, 0.85, 0.2], 'out', { trail: 1 }),
    REST('back'),
  ],
  // one quick stab with a twist (dagger flurry)
  stab: () => [
    K(0.25, [0.26, -0.24, -0.38], [0.0, 0.72, -0.7], 'out'),
    K(0.5, [0.06, -0.2, -0.7], [-0.2, 0.56, -0.8], 'out5', { trail: 1, hit: 1 }),
    REST(),
  ],
};

// Blade orientation from the arm: +Y = d; of all the turns about the blade take the one an arm can really hold (armFit), with the
// edge (-Z) as close to the way of the cut as that allows. The hand grips the blade in one way only, so this decides the wrist.
const _T = new THREE.Vector3(), _D = new THREE.Vector3(), _q0 = new THREE.Quaternion(), _q1 = new THREE.Quaternion(), _w = new THREE.Vector3(), _n = new THREE.Vector3(), _o = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
/** Everything armFit needs about one hand on this blade: grip frames in blade space (+ the off hand of a two-hander). */
export function makeHold(id, side, k) {
  const L = side < 0 ? 'L' : 'R', g = [gripFrame(id, L, k)]; if (side > 0) { const l = gripFrame(id, 'L', k); if (l.off) g.push(l); }
  return g.map((h) => ({ h, o: { T: [0, 0, 0], F: [0, 0, 0], B: [0, 0, 0], U: [0, 0, 0], S: h.S.toArray(), side: h.side, l1: h.l1, l2: h.l2, pole: h.pole, ...(h.off ? { axis: [0, 1, 0], centre: [0, 0, 0], turn: 2.2 } : {}) } }));
}
const _laid = [0, 0, 0, 0, 0, 0];
/** Price of holding the blade at P with orientation q. */
export function holdPrice(hold, P, q, quick) {
  let J = 0;
  for (const { h, o } of hold) {
    o.oth = h.off ? _laid : null;
    _T.copy(h.T).applyQuaternion(q); o.T[0] = P[0] + _T.x; o.T[1] = P[1] + _T.y; o.T[2] = P[2] + _T.z;
    _T.copy(h.F).applyQuaternion(q).toArray(o.F); _T.copy(h.B).applyQuaternion(q).toArray(o.B); _T.copy(h.U).applyQuaternion(q).toArray(o.U);
    if (o.axis) { UP.toArray(o.axis); _T.set(o.axis[0], o.axis[1], o.axis[2]).applyQuaternion(q).toArray(o.axis); o.centre[0] = P[0] + o.axis[0] * h.T.y; o.centre[1] = P[1] + o.axis[1] * h.T.y; o.centre[2] = P[2] + o.axis[2] * h.T.y; }
    const r = armFit(o, quick); J += r.J * (h.off ? 0.6 : 1); o.px = r.x; o.py = r.y; o.pz = r.z; o.pt = r.th; if (!h.off) layFit(o, r, _laid);
  }
  return J;
}
/** want = direction the edge should lead to (its length = how much it matters); prev = orientation of the key before. */
export function armQuat(hold, P, d, want, prev, out = new THREE.Quaternion()) {
  _D.set(d[0], d[1], d[2]).normalize(); _q0.setFromUnitVectors(UP, _D);
  _w.copy(want).addScaledVector(_D, -want.dot(_D)); const wl = Math.min(1, _w.length()); if (wl > 1e-4) _w.normalize();
  for (const { o } of hold) o.px = undefined;
  const at = (a) => {
    _q1.setFromAxisAngle(_D, a).multiply(_q0); let J = holdPrice(hold, P, _q1, true);
    J += 1.1 * wl * (1 - _w.dot(_n.set(0, 0, -1).applyQuaternion(_q1)));
    if (prev) { _o.set(0, 1, 0).applyQuaternion(prev); const extra = prev.angleTo(_q1) - Math.acos(Math.max(-1, Math.min(1, _o.dot(_D)))); J += 0.35 * extra * extra; }
    return J;
  };
  let bJ = Infinity, bA = 0; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, J = at(a); if (J < bJ) { bJ = J; bA = a; } }
  for (let st = 0.2; st > 0.03; st *= 0.5) for (const s of [1, -1]) { const J = at(bA + s * st); if (J < bJ) { bJ = J; bA += s * st; } }
  out.setFromAxisAngle(_D, bA).multiply(_q0); out.cost = bJ; return out;
}

// Pose along a key list at time t (Catmull-Rom positions, splined orientation, eased per segment); returns the segment.
const QS = [null, null, null, null], QW = [0, 0, 0, 0], QSG = [1, 1, 1, 1];
export function sampleKeys(ks, t, outP, outQ, restP, restQ) {
  const n = ks.length;
  const P = (k) => (k.rest ? restP : k.p), Q = (k) => (k.rest ? restQ : k.q);
  if (t <= 0) { outP.copy(P(ks[0])); outQ.copy(Q(ks[0])); return -1; }
  let i = 0; while (i < n - 2 && t > ks[i + 1].t) i++;
  const a = ks[i], b = ks[i + 1];
  const u = clamp01((t - a.t) / Math.max(1e-4, b.t - a.t)), e = (EASE[b.ease] ?? EASE.inOut)(u);
  const p0 = P(ks[Math.max(0, i - 1)]), p1 = P(a), p2 = P(b), p3 = P(ks[Math.min(n - 1, i + 2)]);
  // centripetal-ish Catmull-Rom (tension 0.5)
  const e2 = e * e, e3 = e2 * e;
  outP.set(0, 0, 0)
    .addScaledVector(p0, -0.5 * e3 + e2 - 0.5 * e)
    .addScaledVector(p1, 1.5 * e3 - 2.5 * e2 + 1)
    .addScaledVector(p2, -1.5 * e3 + 2 * e2 + 0.5 * e)
    .addScaledVector(p3, 0.5 * e3 - 0.5 * e2);
  // orientation: the same spline on sign-aligned quaternions, so the tip draws one smooth arc through the keys
  const qs = QS, w = QW;
  qs[0] = Q(ks[Math.max(0, i - 1)]); qs[1] = Q(a); qs[2] = Q(b); qs[3] = Q(ks[Math.min(n - 1, i + 2)]);
  w[0] = -0.5 * e3 + e2 - 0.5 * e; w[1] = 1.5 * e3 - 2.5 * e2 + 1; w[2] = -1.5 * e3 + 2 * e2 + 0.5 * e; w[3] = 0.5 * e3 - 0.5 * e2;
  let x = 0, y = 0, z = 0, ww = 0; const sg = QSG;
  sg[0] = qs[0].dot(qs[1]) < 0 ? -1 : 1; sg[2] = qs[1].dot(qs[2]) < 0 ? -1 : 1; sg[3] = qs[2].dot(qs[3]) < 0 ? -sg[2] : sg[2];
  for (let j = 0; j < 4; j++) { const m = w[j] * sg[j]; x += qs[j].x * m; y += qs[j].y * m; z += qs[j].z * m; ww += qs[j].w * m; }
  outQ.set(x, y, z, ww).normalize();
  return i;
}

// camera reaction at contact: roll (rad, + = follow a right->left cut), pitch kick, yaw nudge, fov punch
const CAM = {
  slashDown: [0.045, -0.02, 0.01, 1.5], slashUp: [-0.04, 0.018, -0.01, 1.2], horizR2L: [0.03, -0.006, 0.022, 1.2], horizL2R: [-0.03, -0.006, -0.022, 1.2],
  overhead: [0.0, -0.05, 0, 2], thrust: [0.0, -0.012, 0, 2.4], spin: [0.07, -0.01, 0.03, 3], iai: [-0.05, -0.01, -0.03, 4], cleave: [0.0, -0.085, 0, 4],
  dash: [0.05, -0.01, 0.02, 4], plungeLand: [0.0, -0.1, 0, 5], stab: [0.0, -0.01, 0, 0.8], plungeAir: [0, 0.03, 0, 0], equip: [0, 0, 0, 0],
};

// ---------------------------------------------------------------- per-weapon specs
// rest: hand position + blade direction; charge (spin|cleave); set: combo shapes; fin; heavy; off: key offset; dur: strike length ×1/rate
const R = (p, d) => ({ p, d });
export const SPEC = {
  unburied: { rest: R([0.2, -0.2, -0.5], [0, 0.6, -0.8]), set: ['slashDown'], fin: 'slashDown', heavy: 'cleave', trail: [0x7a0a14, 0xd8a050], width: 1.2 },
  katana: { rest: R([0.25, -0.2, -0.56], [-0.26, 0.88, -0.4]),
    set: ['slashDown', 'slashUp'], fin: 'iai', heavy: 'cleave', trail: [0xc01024, 0xffe0d8], width: 1 },
  daggers: { dual: true, rest: R([0.23, -0.18, -0.5], [-0.22, 0.86, -0.46]),
    set: ['thrust', 'horizR2L'], fin: 'slashDown', heavy: 'spin', trail: [0xb00c1e, 0xffc8c0], width: 0.8 },
  twinkatana: { dual: true, rest: R([0.27, -0.21, -0.56], [0.05, 0.9, -0.42]),
    set: ['slashDown', 'slashDown'], fin: 'slashDown', heavy: 'cleave', trail: [0xb40c1c, 0xffd0c0], trailB: [0x5a0610, 0xffb070], width: 1 },
  waveblade: { rest: R([0.27, -0.21, -0.56], [-0.24, 0.88, -0.4]),
    set: ['horizR2L', 'slashUp'], fin: 'cleave', heavy: 'cleave', trail: [0x8a1a2c, 0xffd8d0], width: 1.15 },
  maul: { big: true, rest: R([0.2, -0.13, -0.56], [0.42, 0.85, -0.3]),
    set: ['overhead', 'horizR2L'], fin: 'cleave', heavy: 'cleave', trail: [0x8a2410, 0xffb070], width: 1.3, off: [0, 0.03, 0], durK: 1.0 },
  reaper: { big: true, rest: R([0.25, -0.2, -0.56], [-0.12, 0.93, -0.33]),
    set: ['horizR2L', 'horizL2R'], fin: 'spin', heavy: 'spin', trail: [0x9c0a18, 0xffd8c8], width: 1.4, off: [0, 0, 0] },
  nocturne: { big: true, rest: R([0.2, -0.14, -0.58], [0.4, 0.84, -0.36]),
    set: ['slashDown', 'horizL2R'], fin: 'cleave', heavy: 'cleave', trail: [0xa80a1a, 0xffc070], width: 1.6, off: [0, 0.03, -0.02] },
};
Object.assign(SHAPES, ARSENAL_SHAPES); Object.assign(CAM, ARSENAL_CAM); Object.assign(SPEC, ARSENAL_SPEC);
export const CHARGE = { spin: R([0.36, -0.1, -0.42], [0.85, 0.35, 0.4]), cleave: R([0.22, 0.12, -0.42], [0.24, 0.72, 0.65]) };

export const chargeOf = (sp) => sp.chargeAs ?? (sp.heavy === 'spin' ? 'spin' : 'cleave'), REST_EDGE = [-0.75, 0.1, -0.65];   // at rest the flat of the blade is half turned to the eye
export const pairX = (x) => (x < 0.075 ? 0.075 + (x - 0.075) * 0.12 : x);   // a pair crosses blades, not wrists: each fist stays on its own side
/** Every shape a weapon can be asked for. */
export const shapesOf = (id) => { const s = SPEC[id]; return [...new Set([...s.set, s.fin, s.heavy, 'dash', 'plungeAir', 'plungeLand', 'equip', ...(id === 'daggers' ? ['stab'] : [])])]; };
const solvedQ = (k, side) => new THREE.Quaternion(k[3], k[4] * side, k[5] * side, k[6]);   // mirrored across x for the left hand

// ---------------------------------------------------------------- textures
// The bite of the blade: a torn bloom of light, uneven splinters, no two alike once it is turned (never a neat star or cross).
function biteTex() {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), m = S / 2; let n = 5; const r = () => ((n = (n * 16807) % 2147483647) / 2147483647);
  g.globalCompositeOperation = 'lighter';
  const rg = g.createRadialGradient(m, m, 0, m, m, m * 0.8); rg.addColorStop(0, 'rgba(255,255,255,0.8)'); rg.addColorStop(0.18, 'rgba(255,255,255,0.28)'); rg.addColorStop(0.5, 'rgba(255,255,255,0.06)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rg; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 26; i++) {
    const a = r() * 6.283, l0 = m * (0.06 + 0.2 * r()), l1 = l0 + m * (0.12 + 0.55 * r() * r()), w = 0.4 + 1.1 * r();
    g.save(); g.translate(m, m); g.rotate(a); const gr = g.createLinearGradient(l0, 0, l1, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.3, `rgba(255,255,255,${0.35 + 0.5 * r()})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(l0, 0); g.lineTo((l0 + l1) / 2, w); g.lineTo(l1, 0); g.lineTo((l0 + l1) / 2, -w); g.fill(); g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------------------------------------------------------------- trail ribbon
const TN = 112;
/** Whose wake it is: what kind of a trail a body of its own leaves (uThr). */
export const THREAD = { moon: 1, rift: 2 };
const trailVS = `attribute vec2 aT; varying vec2 vT; varying float vZ; void main(){ vT = aT; vec4 mv = modelViewMatrix * vec4(position,1.0); vZ = -mv.z; gl_Position = projectionMatrix * mv; }`;
// The wake of the blade: a sheet of blood mist drawn out into fibres. Bright only at the very edge and only for a moment;
// behind it the sheet darkens, tears along the fibres and is gone. Premultiplied: matter in front of light.
const trailFS = `${BEND} uniform vec3 uCol; uniform vec3 uCore; uniform float uK; uniform float uSeed; uniform float uHaze; uniform float uThr; uniform float uClk; uniform float uWin; uniform sampler2D uN; varying vec2 vT; varying float vZ;
vec3 h3(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
// Stars that hang where the sword has been (p.x is the second it was there). Measured on the screen, so they are round however far the sheet is drawn out.
float sky(vec2 p, float dens, float big){
  vec2 c = floor(p), dx = dFdx(p), dy = dFdy(p); vec3 h = h3(c + big * 31.0); float det = dx.x * dy.y - dx.y * dy.x; if (h.x > dens || abs(det) < 1e-9) return 0.0;
  vec2 d = p - c - 0.5 - (h.yz - 0.5) * 0.6, s = vec2(dy.y * d.x - dy.x * d.y, dx.x * d.y - dx.y * d.x) / det; float room = 1.0 / sqrt(abs(det)), r = length(s), size = (0.55 + 0.75 * h.y) * (1.0 + 0.7 * big), tw = 0.45 + 0.55 * sin(uClk * (3.0 + 6.0 * h.z) + h.y * 40.0);
  float g = 1.0 - smoothstep(size, size + 1.1, r); vec2 a = abs(s); g += big * 0.7 * (exp(-a.x * 1.1) * exp(-a.y * 0.24) + exp(-a.y * 1.1) * exp(-a.x * 0.24)); return g * tw * smoothstep(2.0, 6.0, room); }
void main(){
  float age = vT.x, v = vT.y;                       // v: 0 = tip edge, 1 = inner edge
  float n1 = texture2D(uN, vec2(v * 2.6 + uSeed, age * 0.42 + uSeed * 3.1)).r, n2 = texture2D(uN, vec2(v * 7.5 + uSeed * 5.0, age * 0.8 - uSeed)).g;
  float fib = n1 * 0.62 + n2 * 0.38;
  if (uHaze > 0.0) {                                // the wake of the flying sword. 1: a sheet of its own colour one can see through; 2: black haze that rolls off behind it
    float q1 = texture2D(uN, vec2(v * 0.8 + uSeed, age * 0.9 - uSeed * 2.0)).r, side = smoothstep(0.0, 0.10 + 0.25 * q1, v) * (1.0 - smoothstep(0.45 + 0.4 * q1, 1.0, v)), nz = smoothstep(0.3, 0.9, vZ);
    if (uThr > 1.5) {                               // the rift's: the air it has been through is broken. It stands open, somebody is in it, and it is pressed shut by jerks
      if (uHaze < 1.5) { gl_FragColor = vec4(0.0); return; }
      float x = uClk - age * uWin, u1 = x * 26.0, i1 = floor(u1), f1 = u1 - i1; vec3 ha = h3(vec2(i1, uSeed * 9.0)), hb = h3(vec2(i1 + 1.0, uSeed * 9.0)); vec2 w = mix(ha.xy, hb.xy, f1);
      float ph = clamp((age - 0.34) / 0.60, 0.0, 1.0) * 4.0, st = floor(ph), sf = ph - st, jerk = (st + smoothstep(0.0, 0.30, sf) - 0.22 * smoothstep(0.35, 0.95, sf) * step(st, 2.5)) / 4.0, shut = 1.0 - clamp(jerk, 0.0, 1.0), wide = 0.25 * smoothstep(0.0, 0.07, age) * shut * min(1.0, uK * 1.4), mid = 0.45, in_ = min(v - mid + wide * (0.45 + 0.95 * w.x), mid + wide * (0.45 + 0.95 * w.y) - v), fw = max(fwidth(v), 0.003), fade = (1.0 - smoothstep(0.88, 1.0, age)) * min(1.0, uK * 1.6); vec2 gr = vec2(dFdx(in_), dFdy(in_)); gr /= max(length(gr), 1e-5);
      float gap = smoothstep(0.0, fw * 1.4, in_) * smoothstep(0.0, 0.05, wide), d1 = texture2D(uN, vec2(x * 0.7, v * 0.7 + uSeed), 1.0).r, d2 = texture2D(uN, vec2(x * 2.2, v * 1.8)).g; vec3 c = vec3(0.0030, 0.0016, 0.0024) + vec3(0.085, 0.010, 0.009) * smoothstep(0.46, 0.72, d1 * 0.65 + d2 * 0.35); c += vec3(0.022, 0.016, 0.050) * smoothstep(0.40, 0.75, d2 * 0.6 + (1.0 - d1) * 0.4); c += vec3(0.74, 0.62, 0.60) * (sky(vec2(x * 70.0 + 3.0, v * 8.0), 0.45, 0.0) + sky(vec2(x * 120.0, v * 14.0), 0.42, 0.0) * 0.6 + sky(vec2(x * 210.0 + 9.0, v * 24.0), 0.40, 0.0) * 0.35); c *= smoothstep(-0.01, 0.09, in_);
      // two eyes, a good way off, that go along with it
      { vec2 e = vec2(fract(x * 1.9 + uSeed) - 0.5, v - mid) ; float who = floor(x * 1.9 + uSeed), on = step(0.55, h3(vec2(who, 3.0)).x) * smoothstep(0.09, 0.16, wide) * smoothstep(0.08, 0.2, age); vec2 ex = vec2((abs(e.x) - 0.030) * 11.0, e.y * 5.2); float r = length(ex * vec2(1.0, 1.5)); c = mix(c, vec3(0.30, 0.25, 0.20) * smoothstep(0.03, 0.09, length(ex)), smoothstep(0.24, 0.17, r) * on * gap); }
      // the panes along it, thrown out and drawn in again
      float pw = (0.10 + 0.20 * ha.z) * smoothstep(0.0, 0.08, age) * (0.35 + 0.65 * shut), out_ = -in_, tri_ = pw * (1.0 - abs(f1 - 0.5) * 1.7), pane = smoothstep(0.004, 0.004 + fw, out_) * smoothstep(tri_ + fw, tri_, out_) * step(0.25, ha.z) * (1.0 - smoothstep(0.75, 0.97, age)); float bend = exp(-max(out_, 0.0) * 11.0) * step(0.0, out_) * smoothstep(0.0, 0.06, wide) * smoothstep(0.0, 0.06, min(v, 1.0 - v)); vec3 gl = mix(vec3(0.020, 0.017, 0.021), vec3(0.120, 0.098, 0.098), smoothstep(0.55, 0.95, abs(f1 - 0.5) * 2.0 + 0.4 * ha.x)) * (0.5 + d2);
      if (uWarp > 0.5) gl = worldAt((ha.xy - 0.5) * 0.16 * shut + gr * 0.03) * (0.42 + 0.5 * ha.z) + gl * 0.7;   /* a pane is a piece of the world that has slipped */ float line = smoothstep(fw * 2.2, 0.0, abs(in_)) * smoothstep(0.0, 0.03, wide + 0.02); c = mix(c * gap, gl, pane * (1.0 - gap)); c += vec3(0.200, 0.150, 0.145) * line * (0.4 + 0.6 * ha.y) * (0.4 + 0.6 * shut);
      float al = clamp(max(max(gap * 0.96, pane * 0.92), line * 0.8), 0.0, 0.96) * fade; vec4 o = vec4(c * fade, al) * nz; if (uWarp > 0.5) { float b = smoothstep(0.02, 0.20, bend) * fade; vec3 wd = worldAt(gr * 0.075 * bend * fade); wd *= 1.0 - 0.30 * bend; o = vec4(o.rgb + wd * b * (1.0 - o.a), o.a + b * (1.0 - o.a)); } gl_FragColor = o; return;   /* and at the brink the world itself is drawn in */
    }
    if (uHaze > 1.5 && uThr > 0.0) {                // the moon's: a torn strip of night sky, hung in the air behind it
      float x = uClk - age * uWin, c1 = texture2D(uN, vec2(x * 0.30, v * 0.35 + uSeed), 2.0).r, c2 = texture2D(uN, vec2(x * 0.9 + 0.3, v * 0.8), 2.0).g, c = c1 * 0.65 + c2 * 0.35, life = pow(1.0 - age, 0.8) * smoothstep(0.0, 0.05, age) * uK;
      float rim = smoothstep(0.0, 0.16 + 0.22 * c1, v) * (1.0 - smoothstep(0.60 + 0.25 * c2, 1.0, v)), body = rim * smoothstep(age * 0.9 - 0.30, age * 0.9 + 0.12, c + 0.15) * life, cloud = smoothstep(0.42, 0.72, c) * (0.55 + 0.45 * sin(v * 5.0 + c1 * 7.0));
      vec3 night = mix(vec3(0.010, 0.014, 0.036), vec3(0.092, 0.115, 0.240), cloud) + vec3(0.050, 0.028, 0.085) * smoothstep(0.45, 0.70, c2);
      float st = sky(vec2(x * 120.0, v * 14.0), 0.62, 0.0) * 0.62 + sky(vec2(x * 70.0 + 3.0, v * 8.0), 0.60, 0.0) * 0.9 + sky(vec2(x * 30.0 + 7.0, v * 4.0), 0.42, 1.0); st *= smoothstep(0.05, 0.4, rim) * life;
      gl_FragColor = vec4(night * body + vec3(0.66, 0.73, 0.88) * st, clamp(body * 0.80 + st * 0.4, 0.0, 0.92)) * nz; return;
    }
    if (uHaze > 1.5) { float s = side * smoothstep(0.02, 0.2, age) * pow(1.0 - age, 1.1) * (0.35 + 0.65 * smoothstep(0.30, 0.62, q1 * 0.65 + n2 * 0.35)) * uK; gl_FragColor = vec4(uCol * 0.05 * s, s * 0.62) * nz; return; }
    float edge = 1.0 - smoothstep(0.0, 0.05 + 0.04 * n2, v), s = (1.0 - smoothstep(0.15, 0.95, v)) * smoothstep(age * 1.05 - 0.35, age * 1.05 + 0.1, fib) * pow(1.0 - age, 1.2) * uK, w = edge * pow(1.0 - age, 2.2) * uK;
    if (uThr > 0.0) {                               // the moon's: ink let into water, and one bright thread inside it that is the last to go
      float at = 0.20 + 0.16 * (texture2D(uN, vec2(uSeed, age * 0.55 - uSeed)).r - 0.5) + 0.05 * sin(age * 15.0 + uSeed * 9.0), d = abs(v - at), fw = max(fwidth(v), 0.004), th = (1.0 - smoothstep(0.55 * fw, 0.55 * fw + 0.009, d)) * (0.40 + 0.60 * smoothstep(0.42, 0.66, texture2D(uN, vec2(age * 1.9 + uSeed, 0.31)).g)) * smoothstep(0.0, 0.04, age) * pow(1.0 - age, 0.7) * uK, ink = smoothstep(0.0, 0.07, age) * clamp(s * (0.45 + 0.55 * smoothstep(0.35, 0.65, n1)), 0.0, 1.0);
      gl_FragColor = vec4(uCol * (ink * 0.85 + w * 0.8) + vec3(0.38, 0.44, 0.55) * th * uThr, clamp(ink * 0.62 + w * 0.3 + th * 0.4, 0.0, 0.8)) * nz; return;
    }
    gl_FragColor = vec4(uCol * (s * (0.35 + 0.65 * fib) + w * 0.9), clamp(s * 0.42 + w * 0.35, 0.0, 0.7)) * nz; return;
  }
  float reach = 0.42 + 0.5 * n1;                    // ragged inner border
  float sheet = (1.0 - smoothstep(reach - 0.3, reach, v)) * smoothstep(0.0, 0.03, v + 0.012);
  float torn = smoothstep(age * 1.15 - 0.22, age * 1.15 + 0.06, fib);
  float a = sheet * torn * pow(1.0 - age, 0.8) * uK;
  float lip = (1.0 - smoothstep(0.0, 0.055 + 0.05 * n2, v));
  float hot = lip * pow(1.0 - age, 5.0), wet = lip * pow(1.0 - age, 1.4) * torn;
  vec3 c = uCol * (0.3 + 1.1 * fib * fib) * a + uCol * wet * 0.8 * uK + uCore * hot * 0.6 * uK;
  float near = smoothstep(0.3, 0.55, vZ);           // fades out next to the camera: a cut passing behind the eye must not paint the screen
  gl_FragColor = vec4(c, clamp(a * 0.72 + wet * 0.3, 0.0, 0.85)) * near;
}`;
let trailNoise = null;
function makeTrail(scene) {
  const pos = new Float32Array(TN * 2 * 3), at = new Float32Array(TN * 2 * 2), idx = [];
  for (let i = 0; i < TN; i++) { at[i * 4] = i / (TN - 1); at[i * 4 + 1] = 0; at[i * 4 + 2] = i / (TN - 1); at[i * 4 + 3] = 1; }
  for (let i = 0; i < TN - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aT', new THREE.BufferAttribute(at, 2)); g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({ vertexShader: trailVS, fragmentShader: trailFS, uniforms: { uCol: { value: new THREE.Color() }, uCore: { value: new THREE.Color() }, uK: { value: 1 }, uSeed: { value: 0 }, uHaze: { value: 0 }, uThr: { value: 0 }, uClk: { value: 0 }, uWin: { value: 1 }, uN: { value: trailNoise ??= noiseTexture() }, ...WORLD },
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, toneMapped: false, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 4; scene.add(mesh); mesh.onBeforeRender = (r) => { if (mat.uniforms.uThr.value > 1.5 && mat.uniforms.uHaze.value > 1.5) grabWorld(r); };
  return { mesh, pos, mat, g };
}

// ---------------------------------------------------------------- the layer
export function makeMeleeAnim(scene) {
  const hasDom = typeof document !== 'undefined';
  const trails = [makeTrail(scene), makeTrail(scene)];
  const flashMat = new THREE.SpriteMaterial({ map: hasDom ? biteTex() : null, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true });
  const flash = new THREE.Sprite(flashMat); flash.visible = false; flash.renderOrder = 5; scene.add(flash);
  const gleam = new THREE.Sprite(flashMat.clone()); gleam.visible = false; gleam.renderOrder = 5; scene.add(gleam);
  // sparks (one Points draw)
  const NS = 40, sPos = new Float32Array(NS * 3), sCol = new Float32Array(NS * 3), sp = Array.from({ length: NS }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), c: new THREE.Color() }));
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(sPos, 3).setUsage(THREE.DynamicDrawUsage));
  sg.setAttribute('color', new THREE.BufferAttribute(sCol, 3).setUsage(THREE.DynamicDrawUsage));
  const sparks = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.012, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false }));
  sparks.frustumCulled = false; sparks.visible = false; sparks.renderOrder = 5; scene.add(sparks);
  let sNext = 0;

  const S = { cur: null, spec: null, t: 0, charge: 0, chargeShown: 0, hsT: 0, hsPend: 0, hsAt: -1, flashT: 0, gleamT: 0,
    cam: { r: 0, p: 0, y: 0, vr: 0, vp: 0, vy: 0, fov: 0 }, sprintK: 0, rate: 2.5, rateMap: {} };
  const tmpC = new THREE.Color(), tmpP = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), restP = new THREE.Vector3(), restQ = new THREE.Quaternion();
  const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3(), qA = new THREE.Quaternion(), qB = new THREE.Quaternion();
  const AX_X = new THREE.Vector3(1, 0, 0), _want = new THREE.Vector3();

  // ---- hand state
  function mkHand(i) { return { i, aside: 0, hold: null, chargeP: null, restQ: new THREE.Quaternion(), chargeQ: new THREE.Quaternion(), p: new THREE.Vector3(), q: new THREE.Quaternion(), seq: null, tipL: new THREE.Vector3(), baseL: new THREE.Vector3() }; }
  const hands = [mkHand(0), mkHand(1)];

  function restPose(h, outP, outQ) {
    const sp = S.spec, side = h.i === 1 ? -1 : 1;
    const base = sp.rest;
    const ch = S.chargeShown, cp = ch > 0;
    const tp = (v) => (side < 0 ? mir(v) : v);
    const k = S.sprintK;
    // v0.11: running keeps the blade IN VIEW — a lowered, slightly dipped guard instead of the old over-the-shoulder
    // carry (its blade pointed back past the camera and read as the sword "flying away").
    const P0 = tp(base.p);
    outP.set(P0[0] + 0.02 * side * k, P0[1] - 0.06 * k, P0[2] + 0.03 * k);
    outQ.copy(h.restQ);
    if (k > 0.01) outQ.premultiply(qB.setFromAxisAngle(AX_X, -0.2 * k));
    if (cp) {
      outP.lerp(h.chargeP, ch); outQ.slerp(h.chargeQ, ch);
      if (ch >= 1) { outP.x += Math.sin(S.t * 90) * 0.003; outP.y += Math.cos(S.t * 77) * 0.003; }
      else { outP.x += Math.sin(S.t * 60) * 0.0015 * ch; }
    }
    // breathing: slow rise + a lazy blade sway (two hands out of phase)
    const br = S.t * (sp.big ? 1.2 : 1.6) + h.i * 1.9;
    outP.y += Math.sin(br) * 0.005 * (1 - k); outP.x += Math.sin(br * 0.5) * 0.002;
    qA.setFromAxisAngle(vA.set(0, 0, 1), Math.sin(br * 0.7) * 0.02 * (1 - k)); outQ.premultiply(qA);
  }
  // Keep the blade in frame (v0.15): project the blade's middle into the vm camera (VM_FOV.melee, 16:9); if a keyframe
  // carries it past the screen edge (follow-throughs that ended below/left of the frame), slide the hand back in with a
  // soft knee. Applied to the live pose and to the trail samples alike, so the ribbon stays glued to the steel.
  const TAN = Math.tan((60 / 2) * Math.PI / 180), ASP = 1.6, gInvQ = new THREE.Quaternion(), fM = new THREE.Vector3(), fD = new THREE.Vector3();
  const soft = (x, lim) => (x > lim ? (x - lim) * 0.85 : x < -lim ? (x + lim) * 0.85 : 0);
  let spread = 0;   // the player's own distance between the hands of a pair; none of it left where the fists meet
  function keepInFrame(h, P, Q, g) {
    if (spread) { const sd = h.i === 1 ? -1 : 1; P.x += sd * spread * clamp01((P.x * sd - 0.04) / 0.16); }
    fM.copy(h.baseL).lerp(h.tipL, 0.4).applyQuaternion(Q).add(P).applyMatrix4(g.matrix);
    const d = Math.max(0.2, -fM.z), nx = fM.x / (d * TAN * ASP), ny = fM.y / (d * TAN);
    const up = h.seq?.name === 'equip' ? clamp01((P.y + 0.45) / 0.25) : 1;   // drawn from below the frame: not hauled up to the eye while still in the sheath
    const ex = soft(nx, 1.05) * up, ey = up * (ny < -0.62 ? (ny + 0.62) * 0.85 : ny > 0.8 ? (ny - 0.8) * 0.85 : 0);
    if (!ex && !ey) return;
    fD.set(-ex * d * TAN * ASP, -ey * d * TAN, 0).applyQuaternion(gInvQ.copy(g.quaternion).invert());
    P.add(fD);
  }
  function offsetP(p) { const o = S.spec.off; return o ? [p[0] + o[0], p[1] + o[1], p[2] + o[2]] : p; }

  // Build a playable sequence for hand h from a shape: { keys:[{t(sec),p:V3,q:Quat|null,ease,...}], dur, start, name }
  function play(h, name, dur, side, opts = {}) {
    const keys = SHAPES[name]();
    const tp = (v) => (side < 0 ? mir(v) : v);
    const seq = { name, dur, t: -(opts.delay ?? 0), keys: [], hold: !!opts.hold, cam: CAM[name], contact: -1, hit: !!opts.hit, big: !!opts.big, camDone: false, hsDone: false };
    seq.keys.push({ t: 0, p: h.p.clone(), q: h.q.clone(), ease: 'lin' });
    const tips = keys.map((k) => k.d && new THREE.Vector3(...tp(k.d)).normalize()), start = new THREE.Vector3(0, 1, 0).applyQuaternion(h.restQ);
    let prevQ = h.restQ;
    for (let ki = 0; ki < keys.length; ki++) {
      const k = keys[ki];
      if (k.p === 'REST') { seq.keys.push({ t: k.t * dur, rest: true, ease: k.ease }); continue; }
      const P = offsetP(tp(k.p)), d = tp(k.d); P[1] += opts.dy ?? 0;
      if (S.cur.blades.length > 1) P[0] = pairX(P[0] * side) * side;
      const sk = SOLVED[S.cur.id]?.[name]?.[ki]; let q;
      if (sk) { P[0] = sk[0] * side; P[1] = sk[1] + (opts.dy ?? 0); P[2] = sk[2]; q = solvedQ(sk, side); }
      else {   // not solved offline yet: the best turn of the blade for this key alone
        // where the blade is heading at this key (wind-up keys look ahead to the cut)
        const before = ki > 0 && k.trail ? tips[ki - 1] ?? start : tips[ki], after = tips[ki + 1] ?? tips[ki];
        q = armQuat(h.hold, P, d, _want.subVectors(k.trail && !keys[ki + 1]?.trail ? tips[ki] : after, before).multiplyScalar(k.trail ? 1.6 : 0.5), prevQ); prevQ = q;
      }
      seq.keys.push({ t: k.t * dur, p: new THREE.Vector3(P[0], P[1], P[2]), q, ease: k.ease, trail: !!k.trail, judder: !!k.judder });
      if (k.hit && seq.contact < 0) seq.contact = k.t * dur;
    }
    // trail window: from the key before the first trail key to the last trail key (+ fade)
    const ti = seq.keys.findIndex((k) => k.trail);
    seq.trail0 = ti > 0 ? seq.keys[ti - 1].t : 0;
    seq.trail1 = Math.max(...seq.keys.filter((k) => k.trail).map((k) => k.t), seq.trail0);
    if (opts.skip) seq.t = Math.max(seq.t, seq.keys[1].t * opts.skip);
    h.seq = seq;
    return seq;
  }
  // Evaluate hand pose at local sequence time t
  function evalSeq(h, seq, t, outP, outQ) {
    const i = sampleKeys(seq.keys, t, outP, outQ, restP, restQ); if (i < 0) return;
    const a = seq.keys[i], b = seq.keys[i + 1], u = clamp01((t - a.t) / Math.max(1e-4, b.t - a.t));
    // both hands cutting at once: past the middle the right arm goes over, the left under and nearer (never one through the other)
    if (seq.big && S.cur.blades.length > 1) { const k = clamp01((0.2 - outP.x * (h.i ? -1 : 1)) / 0.16), c = k * k * (3 - 2 * k); outP.y += (h.i ? -0.06 : 0.035) * c; outP.z += (h.i ? 0.05 : -0.03) * c; }
    if (b.judder && u > 0.0) { const j = (1 - u) * 0.012 * (seq.big ? 1.6 : 1); outP.y += Math.sin(u * 40) * j; outP.x += Math.sin(u * 53) * j * 0.5; }
  }

  function durFor(mul = 1) { return Math.max(0.22, Math.min(0.95, (1.18 / S.rate) * (S.spec.durK ?? 1))) * mul; }

  // world -> trail sample of the blade (tip, inner point) at hand pose (p, q), in scene space via the group matrix
  function bladePts(h, p, q, g, outTip, outIn, wk) {
    outTip.copy(h.tipL).multiplyScalar(1.06).applyQuaternion(q).add(p).applyMatrix4(g.matrix);
    // inner edge of the ribbon: between the base marker and the tip (wider ribbon for heavier blades)
    outIn.copy(h.baseL).lerp(h.tipL, Math.max(0.05, 0.25 - 0.18 * (wk - 1))).applyQuaternion(q).add(p).applyMatrix4(g.matrix);
  }

  function spark(p, v, col, life) {
    const s = sp[sNext]; sNext = (sNext + 1) % NS;
    s.p.copy(p); s.v.copy(v); dusk(s.c.setHex(col), DUSK.small); s.life = life; s.max = life;
  }
  function impact(h, seq) {
    // flash at the blade's middle, pulled toward the crosshair (that's where the cut reads)
    const g = S.cur.group;
    evalSeq(h, seq, seq.contact, tmpP, tmpQ);
    vB.copy(h.baseL).lerp(h.tipL, 0.6).applyQuaternion(tmpQ).add(tmpP).applyMatrix4(g.matrix);
    vB.lerp(vC.set(0, -0.02, -0.6), 0.45);
    flash.position.copy(vB); S.flashT = 0.8; flashMat.color.setHex(0xff8a78); flashMat.rotation = Math.random() * 6.28;
    const big = seq.big;
    for (let i = 0; i < (big ? 22 : 12); i++) {
      const a = Math.random() * Math.PI * 2, s = 0.6 + Math.random() * (big ? 2.2 : 1.4);
      vA.set(Math.cos(a) * s, Math.sin(a) * s * 0.8 + 0.3, (Math.random() - 0.3) * s * 0.5);
      spark(vB, vA, i % 4 === 0 ? 0xffd8b0 : i % 2 ? 0xc01020 : 0x700810, 0.18 + Math.random() * 0.2);
    }
  }

  /** Tells the flyer where the hunter looks from (viewmodelLayer.js gives the eye). */
  function look() { const e = S.eye?.(); if (e) S.cur.fly.see(e.p, e.q, e.k); }
  // At somebody: a big stroke right at him, or a flight through him (and the next one, and on the third strike everybody near); never the same twice in a row.
  const PASS = { two: ['serpent', 'needle'], many: ['serpent', 'bolt', 'rings', 'needle'] }, ways = [];
  function order(f, info, k, o) {
    const G = info.goals ?? [], far = info.dist > 4.6; if (!G.length) return info.ahead ? f.hunt(any(['hook', 'loop', 'drill', 'rise']), [info.ahead], k) : f.strike(f.next(info.fin), k, o);   // nobody there: it goes out all the same, where he looks
    const r = Math.random(); function any(L) { const q = L.filter((x) => !ways.includes(x)), n = (q.length ? q : L)[Math.floor(Math.random() * (q.length || L.length))]; ways.push(n); if (ways.length > 3) ways.shift(); return n; }
    if (r < (far ? 0 : info.fin ? 0.4 : 0.45)) return f.strike(f.next(info.fin), k, { ...o, at: G[0], live: G[0].live });
    if (info.fin) return G.length > 1 ? f.hunt(any(PASS.many), G, k) : f.hunt(any(['loop', 'fang', 'hook', 'dive']), G, k * 1.1, { both: true });
    return G.length > 1 && r < 0.72 ? f.hunt(any(PASS.two), G.slice(0, 2), k * 0.95) : f.hunt(any(LONE), G.slice(0, 1), k * 0.95);
  }

  function trailColors(h) {
    const sp = S.spec, c = h.i === 1 && sp.trailB ? sp.trailB : sp.trail;
    trails[h.i].mat.uniforms.uSeed.value = Math.random(); trails[h.i].mat.uniforms.uCol.value.setHex(c[0]); trails[h.i].mat.uniforms.uCore.value.copy(dusk(tmpC.setHex(c[1])));
  }

  return {
    get cam() { return S.cam; }, /** The strokes the rift leaves in the world (riftInk.js). */ set ink(o) { S.ink = o; }, set eye(fn) { S.eye = fn; },
    /** What the flying sword is doing now (flying.js CUTS). */
    get cut() { return S.cur?.fly?.act?.name ?? null; },
    set spread(v) { spread = v; },
    equip(cur) {
      for (const tr of trails) tr.mesh.visible = false;
      flash.visible = false; gleam.visible = false; sparks.visible = false;
      if (!cur || cur.kind !== 'melee') { S.cur = null; return; }
      S.cur = cur; S.spec = SPEC[cur.id]; S.charge = S.chargeShown = 0; S.hsT = 0; S.hsPend = 0;
      S.rate = S.rateMap[cur.id] ?? 2.5;
      trails.forEach((t, i) => { t.mat.uniforms.uHaze.value = cur.fly ? i + 1 : 0; t.mesh.renderOrder = cur.fly && i ? 3 : 4; });
      if (cur.fly) { cur.fly.summon(); S.hit = -1; for (const t of trails) t.mat.uniforms.uSeed.value = Math.random(); return; }
      cur.group.updateMatrixWorld(true);
      if (cur.id === 'chakram') for (const b of cur.blades) (b.ring ??= makeRingHand(b)).cancel();
      cur.blades.forEach((ch, i) => {
        const h = hands[i];
        // tip/base in hand space (the model sits under the hand object, maybe mirrored)
        ch.model.updateMatrix(); ch.tip.updateMatrix(); ch.base.updateMatrix();
        h.tipL.copy(ch.tip.position).applyMatrix4(ch.model.matrix); h.baseL.copy(ch.base.position).applyMatrix4(ch.model.matrix);
        // how this hand holds this blade at rest and charged; the keys of the swings are solved on first use and kept
        const side = i === 1 ? -1 : 1, tp = (v) => (side < 0 ? mir(v) : v), mem = (ch.holds ??= {});
        if (!mem.hold) {
          mem.hold = makeHold(cur.id, side, Math.abs(ch.model.scale.y)); const so = SOLVED[cur.id];
          mem.restQ = so?.rest ? solvedQ(so.rest[0], side) : armQuat(mem.hold, tp(S.spec.rest.p), tp(S.spec.rest.d), _want.fromArray(tp(S.spec.rest.e ?? REST_EDGE)), null);
          const c = CHARGE[chargeOf(S.spec)]; mem.chargeP = so?.charge ? new THREE.Vector3(so.charge[0][0] * side, so.charge[0][1], so.charge[0][2]) : new THREE.Vector3(...offsetP(tp(c.p)));
          mem.chargeQ = so?.charge ? solvedQ(so.charge[0], side) : armQuat(mem.hold, offsetP(tp(c.p)), tp(c.d), _want.set(0, 0, -0.3), mem.restQ);
          mem.drawQ = armQuat(mem.hold, tp(SHAPES.equip()[0].p), tp(SHAPES.equip()[0].d), _want.set(0, 0, -0.3), mem.restQ);
        }
        h.hold = mem.hold; h.chargeP = mem.chargeP; h.restQ.copy(mem.restQ); h.chargeQ.copy(mem.chargeQ);
        restPose(h, h.p, h.q);
        // start in the sheath pose so the draw plays
        const P = side < 0 ? mir(SHAPES.equip()[0].p) : SHAPES.equip()[0].p;
        h.p.set(P[0], P[1], P[2]); h.q.copy(mem.drawQ);
        ch.obj.position.copy(h.p); ch.obj.quaternion.copy(h.q);   // already there on the very first frame, not at the eye
        play(h, 'equip', 0.42 + i * 0.06, side);
        h.seq.keys.splice(0, 1); h.seq.keys[0].t = 0;
      });
      if (cur.chain) { cur.chain.tipL = hands[0].tipL; (cur.chain.sim ??= makeFlailSim(cur.chain)).reset(); }
    },
    setRate(id, rate) { S.rateMap[id] = rate; if (S.cur?.id === id) S.rate = rate; },
    setCharge(k) { S.charge = k; },
    /** Returns the seconds until the current strike's blade connects (the world freeze starts then). */
    hitstop(ms) {
      if (S.cur?.fly) { const d = Math.max(0, S.cur.fly.contact); S.hsPend = Math.max(S.hsPend, ms / 1000); S.hsAt = d; return d; }
      const h = hands.find((x) => x.seq && x.seq.contact >= 0 && x.seq.t <= x.seq.contact + 0.02) ?? null;
      const delay = h ? Math.max(0, h.seq.contact - h.seq.t) : 0;
      S.hsPend = Math.max(S.hsPend, ms / 1000); S.hsAt = delay;
      return delay;
    },
    // info from combat: { mode, combo, fin, heavy, hand, hit, k, weapon }
    strike(info) {
      if (!S.cur) return;
      const sp = S.spec, dual = !!sp.dual, mode = info.mode;
      if (info.weapon?.rate) { S.rate = info.weapon.rate; S.rateMap[S.cur.id] = S.rate; }
if (S.cur.fly) {   // the order goes out at once; what it cuts is counted when the steel gets there (combat.js), so the time is handed back
        const f = S.cur.fly, k = Math.min(1, 1.8 / S.rate), o = { dist: info.dist, reach: info.reach }; look();
        if (mode === 'plunge') return f.strike('dive', 1, { hold: true, dist: 3 }); if (mode === 'plungeLand') return f.strike('dive', 0.9, { quick: 0.25, dist: 3 });
        if (mode === 'art') return f.strike('crown', 1, { dist: 4, reach: 9 }); if (mode === 'send') { const T = info.dash ? f.strike('sweep', k, o) : order(f, info, k, o); if (f.act) f.act.fin = !!info.fin; return T; } if (mode === 'hunt') return f.hunt(info.style, info.goals, 1, { both: true }); return;
      }
      const main = dual ? (info.hand ? 0 : 1) : 0;     // combat toggles hand 1,0,1,0 -> right, left, right...
      const sideOf = (i) => (i === 1 ? -1 : 1);
      const go = (i, name, dur, o = {}) => { const h = hands[i]; const seq = play(h, name, dur, sideOf(i), { hit: info.hit, ...o }); trailColors(h); return seq; };
      if (mode === 'charged') { S.gleamT = 1; return; }
      if (mode === 'uncharge') return;
      if (mode === 'strike') {
        if (info.fin) {
          const n = sp.fin;
          if (n === 'toss') { go(0, n, sp.tossDur, { big: true }); go(1, n, sp.tossDur, { big: true, delay: 0.03 }); for (const b of S.cur.blades) b.ring?.cast(info.weapon?.thrown?.back); }
          else if (dual) { go(0, n, durFor(1.25), { big: true }); go(1, n, durFor(1.25), { big: true, delay: 0.03, dy: -0.05 }); }
          else go(0, n, durFor(sp.finK ?? (n === 'spin' || n === 'cleave' ? 1.7 : 1.45)), { big: true });
        } else {
          const n = sp.set[info.combo % sp.set.length];
          go(main, n, n === 'toss' ? sp.tossDur : durFor(1)); if (n === 'toss') S.cur.blades[main].ring?.cast(info.weapon?.thrown?.back);
        }
      } else if (mode === 'heavy') {
        const n = sp.heavy, d = n === 'spin' ? 0.62 : 0.72;
        go(0, n, d, { big: true, skip: 0.75 }); if (dual) go(1, n, d, { big: true, skip: 0.75, delay: 0.05, dy: -0.07 });
        S.chargeShown = 0; for (const b of S.cur.blades) b.ring?.cancel();
      } else if (mode === 'dash') {
        go(0, 'dash', 0.42, { big: true, dy: dual ? 0.05 : 0 }); if (dual) go(1, 'dash', 0.42, { big: true, delay: 0.04, dy: -0.07 });
      } else if (mode === 'plunge') {
        go(0, 'plungeAir', 0.22, { hold: true, hit: false }); if (dual) go(1, 'plungeAir', 0.22, { hold: true, hit: false });
      } else if (mode === 'plungeLand') {
        go(0, 'plungeLand', 0.55, { big: true }); if (dual) go(1, 'plungeLand', 0.55, { big: true });
      } else if (mode === 'flurry') {
        if (dual) go(info.k % 2 ? 1 : 0, 'stab', 0.16, { hit: true });
      }
    },
    update(cur, g, dt, p, swapK = 0) {
      if (!S.cur || cur !== S.cur) return;
      // hitstop: the blade freezes in the target for the freeze window (starting at contact)
      let adt = dt;
      if (S.hsPend > 0) {
        if (S.hsAt > 0) S.hsAt -= dt;
        else { S.hsT = S.hsPend; S.hsPend = 0; }
      }
      if (S.hsT > 0) { S.hsT -= dt; adt = dt * 0.06; }
      S.t += dt;
      // sprint carry (on the ground, fast), charge pose easing
      const spd = p?.onGround ? clamp01(((p.speedNow ?? 0) - 6.5) / 3) : 0;
      S.sprintK += (spd - S.sprintK) * Math.min(1, dt * 6);
      S.chargeShown += (S.charge - S.chargeShown) * Math.min(1, dt * (S.charge > S.chargeShown ? 14 : 20));
      g.updateMatrix();
      if (S.cur.fly) {
        const f = S.cur.fly, was = f.contact; f.frame(S.cur.basePos ?? g.position, S.cur.baseRot ?? g.rotation, g); look(); const ink = S.ink && SKINS[S.cur.skin]?.body === 'rift' && S.ink.on ? S.ink : null; f.quill = ink?.mark ?? null; f.update(adt, S.sprintK, S.chargeShown);
        if (was > 0 && f.contact <= 0 && f.act?.cam) { const c = f.act.cam; S.cam.vr += c[0] * 26; S.cam.vp += c[1] * 26; S.cam.vy += c[2] * 26; S.cam.fov = Math.max(S.cam.fov, c[3]); }   // the blow pulls the head after it
        const col = wakeOf(S.cur.skin); for (let i = 0; i < 2; i++) { const tr = trails[i], sky = i && SKINS[S.cur.skin]?.body, win = Math.min(0.99, (sky ? 0.72 : i ? 0.46 : 0.26) * f.span), k = f.trail(tr, TN, win, f.still, sky ? 0.9 : i ? 0.35 : 0); tr.mat.uniforms.uClk.value = (tr.mat.uniforms.uClk.value + adt) % 600; tr.mat.uniforms.uWin.value = win; if (k) { tr.g.attributes.position.needsUpdate = true; tr.mat.uniforms.uK.value = k; tr.mat.uniforms.uCol.value.setHex(col); tr.mat.uniforms.uThr.value = THREAD[SKINS[S.cur.skin]?.body] ?? 0; } tr.mesh.visible = k > 0 && !ink; }
      } else for (let i = 0; i < S.cur.blades.length; i++) {
        const h = hands[i], obj = S.cur.blades[i].obj, seq = h.seq;
        // a pair: while one hand cuts across, the other tucks out of its way
        const o = S.cur.blades.length > 1 ? hands[1 - i].seq : null;
        h.aside += ((o && (!seq || seq.t > seq.trail1) && o.contact >= 0 && o.t < o.trail1 ? 1 : 0) - h.aside) * (1 - Math.exp(-dt * 14));
        restPose(h, restP, restQ);
        const sd = i === 1 ? -1 : 1; restP.x += sd * 0.07 * h.aside; restP.y -= 0.07 * h.aside; restP.z += 0.06 * h.aside;
        if (seq) {
          const t0 = seq.t; seq.t += adt;
          const end = seq.keys[seq.keys.length - 1].t;
          if (seq.t >= 0) {
            evalSeq(h, seq, Math.min(seq.t, end), h.p, h.q);
            // contact moment: camera reaction + impact flash
            if (seq.contact >= 0 && t0 < seq.contact && seq.t >= seq.contact) {
              const c = seq.cam;
              if (c && !(i === 1 && S.cur.blades.length > 1 && hands[0].seq?.contact >= 0 && hands[0].seq?.t >= 0)) {
                const s = i === 1 ? -1 : 1, k = seq.big ? 1.6 : 1;
                S.cam.vr += c[0] * s * 22 * k; S.cam.vp += c[1] * 22 * k; S.cam.vy += c[2] * s * 22 * k; S.cam.fov = Math.max(S.cam.fov, c[3] * k);
              }
              if (seq.hit) impact(h, seq);
            }
          }
          if (seq.t >= end && !seq.hold) h.seq = null;
          // trail
          const tr = trails[i];
          const T1 = Math.min(seq.t, seq.trail1), fade = clamp01(1 - (seq.t - seq.trail1) / 0.12);
          if (seq.t > seq.trail0 && fade > 0 && seq.trail1 > seq.trail0) {
            const win = seq.big ? 0.13 : 0.075, T0 = Math.max(seq.trail0, T1 - win);
            if (T1 - T0 > 0.004) {
              const wk = S.spec.width ?? 1;
              for (let j = 0; j < TN; j++) {
                const ts = T1 - (T1 - T0) * (j / (TN - 1));
                evalSeq(h, seq, ts, tmpP, tmpQ); keepInFrame(h, tmpP, tmpQ, g);
                bladePts(h, tmpP, tmpQ, g, vA, vB, wk);
                if (vA.z > -0.16) vA.z = -0.16; if (vB.z > -0.16) vB.z = -0.16;   // never project through the eye
                tr.pos[j * 6] = vA.x; tr.pos[j * 6 + 1] = vA.y; tr.pos[j * 6 + 2] = vA.z;
                tr.pos[j * 6 + 3] = vB.x; tr.pos[j * 6 + 4] = vB.y; tr.pos[j * 6 + 5] = vB.z;
              }
              tr.g.attributes.position.needsUpdate = true; tr.mat.uniforms.uK.value = fade * (seq.big ? 1.25 : 1); tr.mesh.visible = true;
            } else tr.mesh.visible = false;
          } else tr.mesh.visible = false;
        } else {
          // rest: ease toward the live rest pose (no pops after interrupts)
          const k = 1 - Math.exp(-dt * 16);
          h.p.lerp(restP, k); h.q.slerp(restQ, k);
          trails[i].mesh.visible = false;
        }
        obj.position.copy(h.p); obj.quaternion.copy(h.q);
        keepInFrame(h, obj.position, obj.quaternion, g);
        const ring = S.cur.blades[i].ring;
        if (ring && ring.update(adt, S.cur.armSockets?.[i ? 'L' : 'R'])) { S.gleamT = Math.max(S.gleamT, 0.5); S.cam.vr += (i ? 1 : -1) * 0.12; S.cam.vp -= 0.1; }
      }
      const sim = S.cur.chain?.sim;
      if (sim) {
        const sq = hands[0].seq, ob = S.cur.blades[0].obj, swing = sq && sq.name !== 'equip' && sq.trail1 > 0 ? clamp01((sq.t - sq.trail0 * 0.55) / 0.06) * clamp01(1 - (sq.t - sq.trail1) / 0.1) : 0;
        sim.step(ob.position, ob.quaternion, Math.max(1e-4, adt), Math.max(swing, S.chargeShown * 0.8), g);
        const tr = trails[0], f = clamp01((sim.swing - 0.1) / 0.5), n = f > 0 && swing > 0 ? sim.trail(tr, TN, sq.big ? 0.24 : 0.18, g) : 0;
        if (n) { tr.g.attributes.position.needsUpdate = true; tr.mat.uniforms.uK.value = f; }
        tr.mesh.visible = n > 0;
      }
      if (!S.cur.fly) for (let i = S.cur.blades.length; i < 2; i++) trails[i].mesh.visible = false;
      void swapK;
      // camera spring
      const C = S.cam; let n = Math.ceil(dt / (1 / 120)); const hh = dt / Math.max(1, n);
      while (n-- > 0) { C.vr += (-170 * C.r - 15 * C.vr) * hh; C.r += C.vr * hh; C.vp += (-200 * C.p - 17 * C.vp) * hh; C.p += C.vp * hh; C.vy += (-170 * C.y - 15 * C.vy) * hh; C.y += C.vy * hh; }
      C.fov = Math.max(0, C.fov - dt * 22);
      // impact flash + sparks
      if (S.flashT > 0) {
        S.flashT = Math.max(0, S.flashT - dt * (S.hsT > 0 ? 2.5 : 7));
        const k = S.flashT, s = 0.05 + (1 - k) * 0.16;
        flash.scale.set(s * 1.6, s, 1); flashMat.color.setRGB(0.55 * k, 0.09 * k, 0.05 * k); flash.visible = k > 0.02;
      } else flash.visible = false;
      let any = false;
      for (let i = 0; i < NS; i++) {
        const s = sp[i];
        if (s.life > 0) { s.life -= dt; s.v.y -= 3 * dt; s.v.multiplyScalar(1 - dt * 3); s.p.addScaledVector(s.v, dt * (S.hsT > 0 ? 0.15 : 1)); any = true; }
        const k = Math.max(0, s.life / (s.max || 1));
        sPos[i * 3] = s.p.x; sPos[i * 3 + 1] = s.p.y; sPos[i * 3 + 2] = s.p.z;
        sCol[i * 3] = s.c.r * k * 1.5; sCol[i * 3 + 1] = s.c.g * k * 1.5; sCol[i * 3 + 2] = s.c.b * k * 1.5;
      }
      sg.attributes.position.needsUpdate = true; sg.attributes.color.needsUpdate = true; sparks.visible = any;
      // charge gleam at the tip
      const ready = S.chargeShown > 0.98;
      if (ready || S.gleamT > 0) {
        S.gleamT = Math.max(0, S.gleamT - dt * 2.5);
        const h = hands[0]; vA.copy(h.tipL).multiplyScalar(0.9).applyQuaternion(h.q).add(h.p).applyMatrix4(g.matrix);
        gleam.position.copy(vA);
        const pulse = 0.6 + 0.4 * Math.sin(S.t * 18), s = 0.06 + S.gleamT * 0.14 + (ready ? 0.02 * pulse : 0);
        gleam.scale.set(s, s, 1); gleam.material.rotation += dt * 3;
        const c = S.spec.trail[0]; gleam.material.color.setHex(c).multiplyScalar(0.7 + S.gleamT * 0.6); gleam.visible = true;
      } else gleam.visible = false;
    },
    /** Add the strike camera reaction (roll toward the cut, pitch kick) after the rig has placed the camera. */
    applyCamera(camera) {
      if (!S.cur) return 0;
      camera.rotation.z += S.cam.r; camera.rotation.x += S.cam.p; camera.rotation.y += S.cam.y;
      return S.cam.fov;
    },
  };
}
