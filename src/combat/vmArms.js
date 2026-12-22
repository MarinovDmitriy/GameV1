// First-person arms for the viewmodels: realistic hands in black fingerless gloves, long leather coat sleeves with
// gold-piped cuffs (src/assets/weapons/arms.glb, built by tools/pipeline/py/fps_arms.py).
// One skinned mesh in the viewmodel scene (camera space). Every frame each arm is posed by an analytic two-bone IK:
// the shoulder stays fixed beside the camera, the wrist goes to the weapon's grip socket (so the hands ride every recoil
// kick, pump stroke, inspect flourish and swing), the hand takes the socket's orientation, the forearm rolls with it.
// Fingers = an authored grip pose (armPoses.js: trigger hand / fore-end hand / fist) + small per-weapon curls `k`.
//
// HOW TO ADD A WEAPON: author p/f/b/c for each hand in GRIPS (rough is fine), then
//   NODE_PATH=$(npm root -g) node tools/arms-fingers.mjs <id> && node tools/arms-apply.mjs <id>
// which seats the hand on the real surface and bakes p, f, b, k; look at it with tools/arms-check.mjs <id>.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { assetBuffer } from '../core/assets.js';
import { POSES } from './armPoses.js';
import armsGlb from '../assets/weapons/arms.glb';

export const ARM_SCALE = { gun: 1.12, melee: 1.0 };   // the guns are drawn ~1.5x life size; the arms follow
// shoulders beside and below the eye; the elbow poles point down and slightly out, so forearms rise from the bottom corners
const SHOULDER = { R: new THREE.Vector3(0.3, -0.42, 0.1), L: new THREE.Vector3(-0.26, -0.44, 0.06) };
const POLE = { R: new THREE.Vector3(0.45, -1.0, 0.1).normalize(), L: new THREE.Vector3(-0.45, -1.0, 0.1).normalize() };
// blades: shoulders at their natural height, elbows out to the side: the whole arm throws the cut
export const MELEE_ARM = { sh: { R: new THREE.Vector3(0.25, -0.3, 0.12), L: new THREE.Vector3(-0.25, -0.3, 0.12) },
  pole: { R: new THREE.Vector3(0.75, -1, 0).normalize(), L: new THREE.Vector3(-0.75, -1, 0).normalize() } };
export const FINGERS = ['thumb', 'point', 'middle', 'ring', 'pink'];

// Per-weapon grip sockets, in the weapon model's own space (forward = -Z, y up, origin near the shooting hand):
// p = wrist position, f = finger direction (wrist -> knuckles, flat hand), b = back-of-hand normal,
// c = base pose: 'pistol' (trigger hand), 'fore' (support hand under a fore-end), 'fist' (hilt, vertical foregrip),
// k = extra curl per finger joint (rad, + = close; thumb: [sweep, bend, bend], thumbAbd = opposition) solved on the surface.
export const GRIPS = {
  sayo:      { R: { p: [0.0244, -0.0564, 0.1157], f: [0.071, -0.079, -0.994], b: [0.995, 0.079, 0.065], c: 'pistol', k: { thumb: [-0.05, 0, 0], point: [0.21, 0.185, 0.005], middle: [0, 0, 0], ring: [0.09, 0, 0], pink: [0.24, 0.15, 0], thumbAbd: -0.03 } } },
  sayonara:  { dual: true, R: { p: [0.0474, -0.0411, 0.1659], f: [-0.011, -0.007, -1], b: [0.979, 0.204, -0.012], c: 'pistol', k: { thumb: [0.6, 0.04, 0.025], point: [0.33, -0.03, 0], middle: [-0.135, -0.585, -0.12], ring: [-0.12, -0.52, -0.19], pink: [-0.15, -0.4, -0.145], thumbAbd: -0.32 } } },
  shotgun:   { R: { p: [0.0268, -0.0183, 0.1174], f: [0.061, -0.012, -0.998], b: [0.979, 0.196, 0.057], c: 'pistol', k: { thumb: [-0.14, -0.06, 0], point: [0.045, 0, 0], middle: [-0.165, 0, 0], ring: [-0.24, 0.09, 0], pink: [0, 0.03, 0], thumbAbd: 0.17 } }, L: { p: [-0.0576, 0.0151, -0.0725], f: [0.6, 0.014, -0.8], b: [-0.454, -0.817, -0.355], c: 'fore', k: { thumb: [-0.12, 0.03, 0], point: [-0.285, -0.2, -0.14], middle: [-0.27, -0.23, -0.11], ring: [0.15, -0.14, -0.155], pink: [0.6, 0.185, -0.04], thumbAbd: 0.35 } } },
  smg:       { R: { p: [0.0404, -0.0705, 0.1199], f: [0.022, 0.093, -0.995], b: [0.977, 0.211, 0.042], c: 'pistol', k: { thumb: [0.47, 0.16, -0.035], point: [0.195, -0.005, -0.005], middle: [-0.345, -0.26, -0.005], ring: [-0.075, -0.2, -0.26], pink: [0.03, -0.4, -0.115], thumbAbd: -0.275 } }, L: { p: [-0.0506, -0.0468, -0.181], f: [0.051, -0.001, -0.999], b: [-0.99, 0.134, -0.051], c: 'fist', k: { thumb: [0.17, 0.37, 0.01], point: [-0.45, -0.28, -0.07], middle: [-0.18, -0.4, -0.175], ring: [-0.12, -0.4, -0.16], pink: [-0.27, -0.28, -0.16], thumbAbd: -0.23 } } },
  rifle:     { R: { p: [0.0541, 0.0117, 0.1066], f: [-0.173, -0.119, -0.978], b: [0.975, 0.118, -0.187], c: 'pistol', k: { thumb: [0.26, 0.22, 0.19], point: [-0.18, -0.025, -0.01], middle: [-0.6, -0.355, 0.005], ring: [-0.3, -0.09, 0], pink: [-0.45, -0.26, -0.05], thumbAbd: -0.23 } }, L: { p: [-0.0506, -0.0524, -0.074], f: [0.657, 0.047, -0.753], b: [-0.235, -0.936, -0.264], c: 'fore', k: { thumb: [-0.2, 0, 0], point: [-0.24, -0.25, -0.28], middle: [-0.45, -0.4, -0.16], ring: [-0.06, -0.17, -0.05], pink: [0.09, -0.215, -0.02], thumbAbd: 0.305 } } },
  skullmg:   { R: { p: [0.0487, -0.0237, 0.1367], f: [-0.182, -0.18, -0.967], b: [0.983, -0.031, -0.179], c: 'pistol', k: { thumb: [-0.35, 0, 0], point: [0.015, 0.12, 0], middle: [-0.195, 0, 0], ring: [0, -0.05, -0.02], pink: [0.12, 0.09, 0], thumbAbd: 0.275 } }, L: { p: [-0.0706, -0.0088, -0.1617], f: [0.476, -0.141, -0.868], b: [-0.507, -0.851, -0.14], c: 'fore', k: { thumb: [0.35, 0, 0], point: [0.48, 0.185, 0.02], middle: [0.54, 0.26, 0.08], ring: [0.36, 0.6, 0.15], pink: [0.585, 0.655, 0.045], thumbAbd: 0.56 } } },
  flamer:    { R: { p: [0.0362, -0.0373, 0.177], f: [0.082, 0.07, -0.994], b: [0.965, 0.243, 0.096], c: 'pistol', k: { thumb: [-0.23, -0.23, -0.11], point: [0.12, 0.05, 0.05], middle: [-0.3, -0.4, -0.16], ring: [-0.285, -0.4, -0.04], pink: [-0.06, -0.54, -0.33], thumbAbd: 0.35 } }, L: { p: [-0.063, -0.1063, -0.0731], f: [0.74, 0.098, -0.666], b: [-0.152, -0.94, -0.306], c: 'fore', k: { thumb: [0.15, 0.045, 0], point: [-0.165, -0.385, -0.1], middle: [-0.33, -0.4, -0.145], ring: [0, -0.4, -0.28], pink: [0, -0.28, -0.205], thumbAbd: 0.075 } } },
  victoria:  { R: { p: [0.0374, -0.0446, 0.1766], f: [0.071, 0.028, -0.997], b: [0.969, 0.234, 0.076], c: 'pistol', k: { thumb: [-0.245, -0.215, -0.17], point: [0.09, 0.095, 0.005], middle: [-0.18, -0.43, -0.22], ring: [-0.18, -0.4, -0.28], pink: [-0.135, -0.4, -0.22], thumbAbd: 0.35 } }, L: { p: [-0.0628, 0.0018, -0.1224], f: [0.673, 0.038, -0.738], b: [-0.228, -0.94, -0.256], c: 'fore', k: { thumb: [0.06, -0.23, -0.005], point: [-0.27, -0.23, -0.125], middle: [-0.39, -0.32, -0.035], ring: [0.15, -0.4, -0.28], pink: [0.27, -0.4, -0.28], thumbAbd: 0.26 } } },
  crossbow:  { R: { p: [0.0428, -0.0325, 0.1729], f: [0.025, 0.064, -0.998], b: [0.969, 0.244, 0.04], c: 'pistol', k: { thumb: [-0.23, -0.32, -0.005], point: [0.33, 0.105, 0], middle: [-0.06, -0.415, -0.25], ring: [-0.15, -0.4, -0.28], pink: [0.09, -0.54, -0.375], thumbAbd: 0.35 } }, L: { p: [-0.0695, 0.0039, -0.0682], f: [0.697, 0.024, -0.716], b: [-0.293, -0.902, -0.316], c: 'fore', k: { thumb: [0.26, 0.105, 0], point: [-0.165, -0.09, 0], middle: [-0.15, -0.2, -0.005], ring: [0.15, -0.185, -0.005], pink: [0.15, -0.08, -0.14], thumbAbd: 0.105 } } },
  censer:    { R: { p: [0.0395, -0.0329, 0.1769], f: [0.047, -0.003, -0.999], b: [0.976, 0.213, 0.045], c: 'pistol', k: { thumb: [-0.23, -0.23, -0.275], point: [0.285, -0.005, -0.02], middle: [-0.165, -0.4, -0.28], ring: [-0.3, -0.37, -0.085], pink: [-0.135, -0.465, -0.27], thumbAbd: 0.35 } }, L: { p: [-0.0689, 0.0008, -0.1123], f: [0.645, 0.155, -0.748], b: [-0.223, -0.899, -0.378], c: 'fore', k: { thumb: [0.35, 0, 0], point: [-0.33, 0, 0], middle: [-0.105, 0, 0], ring: [0.135, 0, 0], pink: [0.21, 0.015, 0], thumbAbd: 0.365 } } },
  runecannon:{ R: { p: [0.0498, -0.0211, 0.0971], f: [-0.125, -0.104, -0.987], b: [0.974, 0.179, -0.142], c: 'pistol', k: { thumb: [0.56, 0.1, -0.05], point: [0.15, -0.16, -0.115], middle: [-0.3, -0.4, -0.145], ring: [-0.3, -0.4, -0.25], pink: [-0.15, -0.6, -0.27], thumbAbd: -0.29 } }, L: { p: [-0.048, -0.0227, -0.17], f: [0.704, 0.072, -0.707], b: [-0.246, -0.909, -0.337], c: 'fore', k: { thumb: [0.06, 0, 0], point: [-0.18, -0.14, -0.035], middle: [-0.3, -0.2, -0.125], ring: [0, -0.2, -0.05], pink: [0.15, -0.2, -0.05], thumbAbd: 0.03 } } },
  // blades (melee/models.js space: grip at the origin, blade +Y, edge -Z)
  katana:    { melee: true, R: { p: [0.0358, 0.0314, 0.1155], f: [0.004, 0.038, -0.999], b: [0.999, 0.034, 0.005], c: 'fist', k: { thumb: [0.11, 0.16, 0.01], point: [0.135, 0, 0], middle: [0.06, 0, 0], ring: [0.03, 0, 0], pink: [0.09, 0.015, 0], thumbAbd: 0 } } },
  waveblade: { melee: true, R: { p: [0.0483, -0.0001, 0.1093], f: [-0.053, 0.083, -0.995], b: [0.996, 0.078, -0.047], c: 'fist', k: { thumb: [-0.245, -0.35, -0.08], point: [0.075, -0.08, -0.02], middle: [0.135, -0.2, -0.02], ring: [0.15, -0.14, -0.005], pink: [0.255, -0.2, -0.08], thumbAbd: 0.26 } } },
  daggers:   { melee: true, dual: true, R: { p: [0.0458, 0.0138, 0.1242], f: [-0.088, 0.011, -0.996], b: [0.996, 0.005, -0.088], c: 'fist', k: { thumb: [-0.35, -0.275, -0.005], point: [0.045, 0, 0], middle: [0.105, -0.155, -0.02], ring: [0.15, -0.2, -0.005], pink: [0.12, -0.08, -0.065], thumbAbd: 0.35 } } },
  twinkatana:{ melee: true, dual: true, R: { p: [0.039, -0.013, 0.1294], f: [0.003, 0.06, -0.998], b: [0.997, 0.075, 0.008], c: 'fist', k: { thumb: [0.23, 0.4, 0.055], point: [-0.18, 0.075, 0.09], middle: [-0.12, 0, 0], ring: [-0.285, 0.075, 0], pink: [-0.225, -0.015, -0.045], thumbAbd: 0.06 } } },
  organ:     { R: { p: [0.0416, -0.0432, 0.1758], f: [0.043, 0.053, -0.998], b: [0.975, 0.217, 0.053], c: 'pistol', k: { thumb: [0.335, 0.28, 0.055], point: [0.135, 0, 0], middle: [-0.105, -0.4, -0.37], ring: [-0.255, -0.325, -0.145], pink: [-0.15, -0.4, -0.175], thumbAbd: -0.29 } }, L: { p: [-0.0722, -0.0272, -0.039], f: [0.668, 0.078, -0.74], b: [-0.189, -0.944, -0.27], c: 'fore', k: { thumb: [0.06, -0.045, 0], point: [-0.45, -0.4, -0.1], middle: [-0.6, -0.57, 0.015], ring: [-0.3, -0.4, -0.13], pink: [-0.135, -0.295, -0.145], thumbAbd: 0.29 } } },
  maul:      { melee: true, R: { p: [0.0438, 0.0662, 0.1281], f: [-0.03, 0, -1], b: [0.997, 0.069, -0.03], c: 'fist', k: { thumb: [0.32, 0.37, -0.005], point: [-0.105, 0.03, 0], middle: [-0.195, 0, 0], ring: [-0.33, 0, 0.06], pink: [-0.27, -0.08, -0.08], thumbAbd: 0.09 } }, L: { sh: [-0.32, -0.62, -0.02], p: [-0.0345, -0.1615, 0.1142], f: [-0.013, 0.005, -1], b: [-0.998, 0.059, 0.013], c: 'fist', k: { thumb: [-0.32, 0, 0], point: [0.18, 0.08, 0.005], middle: [0.12, 0, 0], ring: [0.075, 0, 0], pink: [0.03, 0, 0], thumbAbd: -0.045 } } },
  nocturne:  { melee: true, R: { p: [0.0343, 0.0778, 0.0879], f: [-0.017, 0.105, -0.994], b: [0.999, 0.05, -0.011], c: 'fist', k: { thumb: [-0.26, 0, 0], point: [-0.06, 0, 0], middle: [-0.12, -0.015, 0], ring: [-0.12, 0, 0], pink: [-0.03, -0.08, -0.035], thumbAbd: -0.35 } }, L: { sh: [-0.32, -0.62, -0.02], p: [-0.028, -0.0176, 0.09], f: [-0.034, 0.085, -0.996], b: [-0.993, 0.113, 0.043], c: 'fist', k: { thumb: [0.185, 0.385, 0.01], point: [-0.03, 0.03, 0.06], middle: [-0.045, 0, 0], ring: [-0.12, 0, 0], pink: [0, -0.08, -0.005], thumbAbd: -0.26 } } },
  // v0.16 arsenal
  rail:      { R: { p: [0.0406, -0.0302, 0.1763], f: [0.051, 0.052, -0.997], b: [0.982, 0.181, 0.06], c: 'pistol', k: { thumb: [-0.15, -0.2, -0.005], point: [0.135, 0.26, 0.005], middle: [-0.33, -0.28, -0.25], ring: [-0.24, -0.32, -0.08], pink: [-0.12, -0.4, -0.16], thumbAbd: 0.425 } }, L: { p: [-0.0664, -0.0278, -0.1358], f: [0.666, 0.04, -0.745], b: [-0.304, -0.897, -0.321], c: 'fore', k: { thumb: [0.23, 0.135, 0], point: [-0.12, -0.015, 0], middle: [-0.12, -0.045, 0], ring: [0.18, -0.095, -0.005], pink: [0.3, -0.08, -0.14], thumbAbd: 0.12 } } },
  beam:      { R: { p: [0.0384, -0.0259, 0.1775], f: [0.065, 0.025, -0.998], b: [0.983, 0.172, 0.068], c: 'pistol', k: { thumb: [0.26, 0.4, -0.005], point: [0.3, 0.015, 0], middle: [-0.3, -0.4, -0.07], ring: [-0.375, -0.26, -0.02], pink: [-0.135, -0.415, -0.265], thumbAbd: -0.26 } }, L: { p: [-0.0596, 0.0009, -0.1159], f: [0.614, 0.034, -0.788], b: [-0.323, -0.901, -0.29], c: 'fore', k: { thumb: [0, 0, 0], point: [-0.135, -0.08, -0.005], middle: [-0.165, -0.14, -0.005], ring: [0.3, -0.2, -0.065], pink: [0.3, -0.08, -0.08], thumbAbd: 0.35 } } },
  harpoon:   { R: { p: [0.0451, -0.0334, 0.1749], f: [0.003, 0.037, -0.999], b: [0.982, 0.188, 0.01], c: 'pistol', k: { thumb: [0.26, 0.4, -0.005], point: [0.18, -0.08, -0.02], middle: [-0.45, -0.34, -0.13], ring: [-0.36, -0.26, -0.08], pink: [-0.15, -0.4, -0.22], thumbAbd: -0.23 } }, L: { p: [-0.0769, -0.0204, -0.1503], f: [0.691, -0.032, -0.722], b: [-0.381, -0.865, -0.326], c: 'fore', k: { thumb: [0.26, 0.075, 0], point: [-0.3, -0.2, -0.035], middle: [-0.435, -0.215, -0.125], ring: [-0.03, -0.2, -0.095], pink: [0.15, -0.2, -0.14], thumbAbd: 0.12 } } },
  flail:     { melee: true, R: { p: [0.042, 0.0019, 0.1149], f: [0.03, 0.071, -0.997], b: [0.997, 0.069, 0.035], c: 'fist', k: { thumb: [-0.165, -0.065, -0.185], point: [-0.285, -0.215, -0.11], middle: [-0.135, -0.28, -0.28], ring: [-0.285, -0.215, -0.11], pink: [-0.15, -0.4, -0.13], thumbAbd: -0.335 } } },
  chakram:   { melee: true, dual: true, R: { p: [0.0427, -0.0152, 0.0952], f: [-0.043, 0.016, -0.999], b: [0.992, 0.123, -0.041], c: 'fist', k: { thumb: [-0.23, -0.35, -0.14], point: [0.075, -0.14, -0.035], middle: [0.06, -0.2, -0.125], ring: [0.015, -0.2, -0.035], pink: [0.075, -0.2, -0.17], thumbAbd: 0.335 } } },
  carillon:  { R: { p: [0.0317, -0.0288, 0.1672], f: [0.102, -0.016, -0.995], b: [0.967, 0.234, 0.096], c: 'pistol', k: { thumb: [-0.23, -0.35, -0.08], point: [0.15, 0.215, 0.005], middle: [-0.18, -0.385, -0.25], ring: [-0.12, -0.28, -0.28], pink: [0.015, -0.4, -0.16], thumbAbd: 0.335 } } },
  hexnail:   { R: { p: [0.039, -0.0273, 0.1537], f: [0.026, -0.067, -0.997], b: [0.984, 0.176, 0.014], c: 'pistol', k: { thumb: [0.2, 0.4, -0.005], point: [0.15, 0.2, 0.005], middle: [-0.24, -0.4, -0.16], ring: [-0.15, -0.4, -0.085], pink: [0, -0.4, -0.325], thumbAbd: -0.29 } } },
  cinder:    { R: { p: [0.0504, -0.0375, 0.175], f: [-0.031, 0.04, -0.999], b: [0.998, 0.059, -0.028], c: 'pistol', k: { thumb: [0.53, 0.025, 0.01], point: [0.255, 0, 0], middle: [-0.27, -0.4, -0.16], ring: [-0.15, -0.34, -0.16], pink: [0.06, -0.4, -0.4], thumbAbd: -0.23 } }, L: { on: 'slide', p: [-0.0593, -0.0392, -0.1033], f: [0.669, 0.06, -0.741], b: [-0.201, -0.945, -0.258], c: 'fore', k: { thumb: [0.2, 0.135, 0], point: [-0.24, -0.2, -0.035], middle: [-0.3, -0.28, -0.115], ring: [0.015, -0.14, -0.035], pink: [0.27, 0, -0.015], thumbAbd: 0.12 } } },
};

let TPL = null;
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
// hinge axes in the right hand's bind-aligned bone frames (fingers -X, back +Y, thumb +Z)
const HINGE = new THREE.Vector3(0, 0, 1), THUMB = [new THREE.Vector3(0, -1, 0), new THREE.Vector3(0.4, -0.88, -0.2).normalize(), new THREE.Vector3(0.45, -0.85, -0.25).normalize()];
const OPPOSE = new THREE.Vector3(0.5, 0, 0.77).normalize();

const WRIST_MAX = 0.8;   // rad
const _dq = new THREE.Quaternion();
/** Local joint quaternions of one hand: base pose c + curls k → { finger: [q1, q2, q3] }, mirrored for the left. */
export function fingerQuats(c, k, side, out = {}, only = null) {
  const base = POSES[c] ?? POSES.pistol, dq = _dq;
  for (const fn of only ? [only] : FINGERS) {
    const a = k?.[fn] ?? [0, 0, 0]; out[fn] ??= [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()];
    for (let j = 0; j < 3; j++) {
      const q = out[fn][j].fromArray(base[fn][j]).multiply(dq.setFromAxisAngle(fn === 'thumb' ? THUMB[j] : HINGE, a[j] ?? 0));
      if (j === 0 && fn === 'thumb' && k?.thumbAbd) q.multiply(dq.setFromAxisAngle(OPPOSE, k.thumbAbd));
      if (side === 'L') { q.y = -q.y; q.z = -q.z; }
    }
  }
  return out;
}

export function basis(f, b, out) {   // orthonormal frame from a finger direction and a back-of-hand normal
  const x = _v.copy(f).normalize(), y = _w.copy(b);
  y.addScaledVector(x, -y.dot(x)).normalize();
  const z = new THREE.Vector3().crossVectors(x, y);
  return out.makeBasis(x, y, z);
}
// wrist bone orientation of a socket frame: the bone's own hand axes are fingers = -X (right) / +X (left), back = +Y
const HAND_OFF = { R: new THREE.Quaternion().setFromRotationMatrix(basis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Matrix4())).invert(),
  L: new THREE.Quaternion().setFromRotationMatrix(basis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Matrix4())).invert() };

/** Start parsing the arms GLB (inlined asset); `onReady` fires once. */
export function loadArms(onReady) {
  if (typeof document === 'undefined' || TPL) return;
  assetBuffer(armsGlb).then((buf) => new GLTFLoader().parse(buf, '', (gltf) => {
    TPL = gltf; onReady?.();
  }, (e) => console.warn('arms glb', e))).catch((e) => console.warn('arms glb', e));
}

/** Arms rig instance for the viewmodel scene. `attach(cur, id)` binds sockets of a viewmodel; `update()` poses. */
export function makeArms(scene, env) {
  let rig = null, bones = null, rest = null, sockets = { R: null, L: null };
  const meshes = [], squeeze = { R: 0, L: 0 };
  const root = new THREE.Group(); root.rotation.y = Math.PI; root.scale.setScalar(ARM_SCALE.gun); scene.add(root);
  root.visible = false;

  function build() {
    if (rig || !TPL) return;
    rig = TPL.scene; root.add(rig);
    const LOOK = {
      skin: { roughness: 1, sheen: 0.35, sheenColor: new THREE.Color(0x7a3a30), sheenRoughness: 0.5, envMapIntensity: 0.55 },
      glove: { roughness: 0.8, clearcoat: 0.25, clearcoatRoughness: 0.45, envMapIntensity: 0.9 },
      sleeve: { roughness: 1.0, clearcoat: 0.35, clearcoatRoughness: 0.35, envMapIntensity: 0.9 },
      gold: { roughness: 0.3, metalness: 1, envMapIntensity: 2.6 },
    };
    rig.traverse((o) => {
      if (!o.isSkinnedMesh) return;
      meshes.push(o); o.frustumCulled = false;
      const m = o.material, L = LOOK[m.name] ?? {};
      o.material = new THREE.MeshPhysicalMaterial({ name: m.name, map: m.map, normalMap: m.normalMap, color: m.color, metalness: 0, roughnessMap: m.roughnessMap, envMap: env, ...L });
      for (const t of [o.material.map, o.material.normalMap]) if (t) t.anisotropy = 4;
    });
    bones = {};
    meshes[0].skeleton.bones.forEach((b) => { bones[b.name] = b; });
    rest = new Map(meshes[0].skeleton.bones.map((b) => [b, { q: b.quaternion.clone(), p: b.position.clone() }]));
  }

  function setWorldQ(b, qw) {
    b.parent.getWorldQuaternion(_q2).invert();
    b.quaternion.copy(_q2.multiply(qw));
    b.updateMatrixWorld(true);
  }
  const pA = new THREE.Vector3(), pB = new THREE.Vector3(), pC = new THREE.Vector3(), T = new THREE.Vector3(), E = new THREE.Vector3();
  const dir = new THREE.Vector3(), pv = new THREE.Vector3(), tq = new THREE.Quaternion(), qW = new THREE.Quaternion();
  const sockM = new THREE.Matrix4(), sockQ = new THREE.Quaternion(), ss = new THREE.Vector3(), ax = new THREE.Vector3();
  const fa = new THREE.Vector3(), nat = new THREE.Vector3(), hx = new THREE.Vector3();
  const sh = new THREE.Vector3(), rootInv = new THREE.Matrix4();
  const aim = (b, from, to, goal) => { tq.setFromUnitVectors(_v.subVectors(to, from).normalize(), _w.subVectors(goal, from).normalize()); b.getWorldQuaternion(_q); setWorldQ(b, _q.premultiply(tq)); };
  const twistOf = (q, axis) => { const d = q.x * axis.x + q.y * axis.y + q.z * axis.z; let a = 2 * Math.atan2(d, q.w); if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI; return a; };

  function solve(s, sock) {
    const A = bones[`${s}_arm`], B = bones[`${s}_elbow`], C = bones[`${s}_wrist`];
    const melee = sock.userData.melee, SH = sock.userData.sh ?? (melee ? MELEE_ARM.sh : SHOULDER)[s], PL = (melee ? MELEE_ARM.pole : POLE)[s];
    rootInv.copy(A.parent.matrixWorld).invert();
    A.position.copy(sh.copy(SH)).applyMatrix4(rootInv);
    A.quaternion.copy(rest.get(A).q); B.quaternion.copy(rest.get(B).q); C.quaternion.copy(rest.get(C).q);
    A.updateMatrixWorld(true);
    A.getWorldPosition(pA); B.getWorldPosition(pB); C.getWorldPosition(pC);
    const l1 = pA.distanceTo(pB), l2 = pB.distanceTo(pC);
    sock.updateWorldMatrix(true, false);
    sock.matrixWorld.decompose(T, sockQ, ss);
    qW.copy(sockQ).multiply(HAND_OFF[s]);
    // out of reach: the shoulder follows (the hand must never leave the weapon)
    dir.subVectors(T, pA); let d = dir.length(); dir.divideScalar(d || 1);
    const reach = (l1 + l2) * 0.985;
    if (d > reach) { pA.addScaledVector(dir, d - reach); A.position.copy(_v.copy(pA).applyMatrix4(rootInv)); A.updateMatrixWorld(true); d = reach; }
    d = Math.max(d, Math.abs(l1 - l2) + 0.02);
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    pv.copy(PL).addScaledVector(dir, -PL.dot(dir)).normalize();
    E.copy(pA).addScaledVector(dir, a).addScaledVector(pv, h);
    // The wrist only bends so far: past WRIST_MAX the forearm swings round behind the hand and takes the elbow (and the
    // shoulder, always off screen) with it, so the arm drives the blade instead of a broken wrist.
    fa.subVectors(E, T).normalize(); nat.set(s === 'R' ? 1 : -1, 0, 0).applyQuaternion(qW);
    const bend = fa.angleTo(nat), lim = Math.max(sock.userData.off ? 1.35 : WRIST_MAX, bend - 0.5);   // the off hand of a two-hander turns on the haft
    if (bend > lim) {
      hx.crossVectors(fa, nat); if (hx.lengthSq() < 1e-8) hx.set(1, 0, 0);
      fa.applyAxisAngle(hx.normalize(), bend - lim);
      E.copy(T).addScaledVector(fa, l2);
      pA.copy(SH).sub(E).normalize().multiplyScalar(l1).add(E);
      A.position.copy(_v.copy(pA).applyMatrix4(rootInv)); A.updateMatrixWorld(true);
    }
    B.getWorldPosition(pB); aim(A, pA, pB, E);
    B.getWorldPosition(pB); C.getWorldPosition(pC); aim(B, pB, pC, T);
    // the forearm rolls with the hand (radius over ulna); the upper arm takes the same roll,
    // so the sleeve never wrings at the elbow
    B.getWorldQuaternion(_q); tq.copy(_q).invert().multiply(qW); ax.copy(C.position).normalize();
    const tw = twistOf(tq, ax);
    A.quaternion.multiply(tq.setFromAxisAngle(_v.copy(B.position).normalize(), tw)); A.updateMatrixWorld(true);
    B.quaternion.copy(rest.get(B).q); B.updateMatrixWorld(true); C.getWorldPosition(pC); B.getWorldPosition(pB); aim(B, pB, pC, T);
    B.getWorldQuaternion(_q); tq.copy(_q).invert().multiply(qW);
    B.quaternion.multiply(tq.setFromAxisAngle(ax, twistOf(tq, ax))); B.updateMatrixWorld(true);
    setWorldQ(C, _q.copy(qW));
    // fingers
    const fq = sock.userData.fq, sq = squeeze[s];
    for (const fn of FINGERS) for (let j = 0; j < 3; j++) {
      const b = bones[`${s}_${fn}${j + 1}`]; b.quaternion.copy(fq[fn][j]);
      const op = sock.userData.open; if (op && fn !== 'thumb') b.quaternion.multiply(_q.setFromAxisAngle(HINGE, (s === 'R' ? -1 : 1) * op * [0.55, 0.8, 0.4][j]));   // thrown weapon: the fist opens
      if (sq && fn === 'point' && j > 0) b.quaternion.multiply(_q.setFromAxisAngle(HINGE, (s === 'R' ? 1 : -1) * sq * 0.22));
    }
    C.updateMatrixWorld(true);
  }

  function makeSocket(parent, g, side, melee = false) {
    const o = new THREE.Object3D();
    o.position.fromArray(g.p);
    o.quaternion.setFromRotationMatrix(basis(new THREE.Vector3().fromArray(g.f), new THREE.Vector3().fromArray(g.b), sockM));
    o.userData = { melee, c: g.c, k: g.k, fq: fingerQuats(g.c, g.k, side), sh: g.sh ? new THREE.Vector3().fromArray(g.sh) : null };
    parent.add(o);
    return o;
  }
  // mirror a right-hand socket for the left gun of a dual pair
  const MIRROR = (g) => ({ ...g, p: [-g.p[0], g.p[1], g.p[2]], f: [-g.f[0], g.f[1], g.f[2]], b: [-g.b[0], g.b[1], g.b[2]], sh: g.sh && [-g.sh[0], g.sh[1], g.sh[2]] });

  return {
    /** Bind (or unbind with null) a viewmodel; sockets are created once per viewmodel and cached on it. */
    attach(cur, id) {
      build();
      sockets = { R: null, L: null };
      const G = GRIPS[id];
      if (!cur || !G || !rig || (cur.kind !== 'gun' && cur.kind !== 'melee')) { root.visible = false; return; }
      if (!cur.armSockets) {
        cur.armSockets = { R: null, L: null };
        if (G.melee) {
          // sockets live on the animated hand object (not the possibly mirrored model), positions scaled like the model
          const sc = (g, k) => ({ ...g, p: g.p.map((v) => v * k) });
          const b0 = cur.blades[0], k0 = Math.abs(b0.model.scale.y);
          cur.armSockets.R = makeSocket(b0.obj, sc(G.R, k0), 'R', true);
          if (G.dual && cur.blades[1]) cur.armSockets.L = makeSocket(cur.blades[1].obj, sc(MIRROR(G.R), Math.abs(cur.blades[1].model.scale.y)), 'L', true);
          else if (G.L) cur.armSockets.L = makeSocket(b0.obj, sc(G.L, k0), 'L', true), cur.armSockets.L.userData.off = true;
        } else if (G.dual && cur.hands) {
          // hands[0] = the right-hand gun (side 1 is placed at -x... see buildViewmodel): pick by screen side
          const roots = cur.hands.map((h) => h.children[0]);
          const right = cur.hands[0].position.x > cur.hands[1].position.x ? 0 : 1;
          cur.armSockets.R = makeSocket(roots[right], G.R, 'R');
          cur.armSockets.L = makeSocket(roots[1 - right], MIRROR(G.R), 'L');
        } else {
          const r = cur.pivot.children[0];
          if (G.R) cur.armSockets.R = makeSocket(r, G.R, 'R');
          if (G.L) { cur.armSockets.L = makeSocket(r, G.L, 'L'); if (G.L.on && cur[G.L.on]) { r.updateWorldMatrix(true, true); cur[G.L.on].attach(cur.armSockets.L); } }   // on: the hand rides a moving part
        }
      }
      sockets = cur.armSockets;
      root.scale.setScalar(G.melee ? ARM_SCALE.melee : ARM_SCALE.gun);
      root.visible = true;
    },
    get ready() { return !!TPL; },
    /** Pose both arms onto the current sockets (call after the viewmodel group has been animated). */
    update() {
      if (!root.visible || !rig) return;
      root.updateMatrixWorld(true);
      for (const s of ['R', 'L']) {
        const sock = sockets[s];
        const A = bones[`${s}_arm`];
        if (!sock) { A.scale.setScalar(1e-4); continue; }
        A.scale.setScalar(1);
        solve(s, sock);
      }
    },
    squeeze,   // 0..1 trigger pull per hand
    set visible(v) { root.visible = v && !!(sockets.R || sockets.L); },
    root,
    get _dbg() { return { bones, rest, meshes, FINGERS }; },   // tools/arms-solve.js
  };
}
