// First-person arms for the viewmodels: realistic hands in black fingerless gloves, long leather coat sleeves with
// gold-piped cuffs (src/assets/weapons/arms.glb, built by tools/pipeline/py/fps_arms.py).
// One skinned mesh in the viewmodel scene (camera space). Every frame each arm is posed by a two-bone IK whose elbow is the
// most natural one for that hand (armFit.js): the shoulder stays beside the camera, the wrist goes to the weapon's grip socket (so the hands ride every recoil
// kick, pump stroke, inspect flourish and swing), the hand takes the socket's orientation, the forearm rolls with it.
// Fingers = an authored grip pose (armPoses.js: trigger hand / fore-end hand / fist) + small per-weapon curls `k`.
//
// HOW TO ADD A WEAPON: author p/f/b/c for each hand in GRIPS (rough is fine), then
//   NODE_PATH=$(npm root -g) node tools/arms-fingers.mjs <id> && node tools/arms-apply.mjs <id>
// which seats the hand on the real surface and bakes p, f, b, k; look at it with tools/arms-check.mjs <id>.
import { coatable } from '../net/coatLook.js';
import * as THREE from 'three';
import { gltfLoader } from '../core/gltf.js';
import { assetBuffer } from '../core/assets.js';
import { POSES } from './armPoses.js';
import { armFit, easeFit, keepFit, layFit } from './armFit.js';
import armsGlb from '../assets/weapons/arms.glb';

export const ARM_SCALE = { gun: 1.12, melee: 1.0 };   // the guns are drawn ~1.5x life size; the arms follow
// shoulders beside and below the eye; the elbow poles point down and slightly out, so forearms rise from the bottom corners
const SHOULDER = { R: new THREE.Vector3(0.3, -0.42, 0.1), L: new THREE.Vector3(-0.26, -0.44, 0.06) };
const POLE = { R: new THREE.Vector3(0.45, -1.0, 0.1).normalize(), L: new THREE.Vector3(-0.45, -1.0, 0.1).normalize() };
// blades: shoulders at their natural height, elbows out to the side: the whole arm throws the cut
export const MELEE_ARM = { sh: { R: new THREE.Vector3(0.25, -0.3, 0.12), L: new THREE.Vector3(-0.25, -0.3, 0.12) },
  pole: { R: new THREE.Vector3(0.75, -1, 0).normalize(), L: new THREE.Vector3(-0.75, -1, 0).normalize() } };
export const BONE = [0.27, 0.27];   // upper arm, forearm at blade scale
export const FINGERS = ['thumb', 'point', 'middle', 'ring', 'pink'];

// Per-weapon grip sockets, in the weapon model's own space (forward = -Z, y up, origin near the shooting hand):
// p = wrist position, f = finger direction (wrist -> knuckles, flat hand), b = back-of-hand normal,
// c = base pose: 'pistol' (trigger hand), 'fore' (support hand under a fore-end), 'fist' (hilt, vertical foregrip),
// k = extra curl per finger joint (rad, + = close; thumb: [sweep, bend, bend], thumbAbd = opposition) solved on the surface.
export const GRIPS = {
  sayo:      { R: { p: [0.0244, -0.0564, 0.1157], f: [0.071, -0.079, -0.994], b: [0.995, 0.079, 0.065], c: 'pistol', k: { thumb: [-0.05, 0, 0], point: [0.21, 0.185, 0.005], middle: [0, 0, 0], ring: [0.09, 0, 0], pink: [0.24, 0.15, 0], thumbAbd: -0.03 } } },
  sayonara:  { dual: true, R: { p: [0.0453, -0.0195, 0.1625], f: [-0.012, -0.073, -0.997], b: [0.984, 0.174, -0.025], c: 'pistol', k: { thumb: [-0.335, -0.35, -0.11], point: [0.18, 0.03, 0], middle: [-0.18, -0.4, -0.265], ring: [-0.3, -0.4, -0.145], pink: [-0.3, -0.37, -0.235], thumbAbd: 0.35 } } },
  shotgun:   { R: { p: [0.0268, -0.0183, 0.1174], f: [0.061, -0.012, -0.998], b: [0.979, 0.196, 0.057], c: 'pistol', k: { thumb: [-0.14, -0.06, 0], point: [0.045, 0, 0], middle: [-0.165, 0, 0], ring: [-0.24, 0.09, 0], pink: [0, 0.03, 0], thumbAbd: 0.17 } }, L: { p: [-0.0576, 0.0151, -0.0725], f: [0.6, 0.014, -0.8], b: [-0.454, -0.817, -0.355], c: 'fore', k: { thumb: [-0.12, 0.03, 0], point: [-0.285, -0.2, -0.14], middle: [-0.27, -0.23, -0.11], ring: [0.15, -0.14, -0.155], pink: [0.6, 0.185, -0.04], thumbAbd: 0.35 } } },
  smg:       { R: { p: [0.0425, -0.0267, 0.1809], f: [0.003, -0.033, -0.999], b: [0.981, 0.194, -0.003], c: 'pistol', k: { thumb: [-0.305, 0, 0], point: [0.33, 0, 0], middle: [-0.195, -0.2, -0.08], ring: [-0.21, -0.155, -0.02], pink: [-0.06, -0.34, -0.22], thumbAbd: 0.32 } }, L: { p: [-0.0558, 0.0088, -0.0806], f: [0.069, -0.034, -0.997], b: [-0.996, -0.059, -0.067], c: 'fist', k: { thumb: [-0.35, 0, 0], point: [0, -0.34, -0.175], middle: [0.06, -0.4, -0.385], ring: [-0.135, -0.4, -0.205], pink: [-0.15, -0.4, -0.16], thumbAbd: 0 } } },
  rifle:     { R: { p: [0.0541, 0.0117, 0.1066], f: [-0.173, -0.119, -0.978], b: [0.975, 0.118, -0.187], c: 'pistol', k: { thumb: [0.26, 0.22, 0.19], point: [-0.18, -0.025, -0.01], middle: [-0.6, -0.355, 0.005], ring: [-0.3, -0.09, 0], pink: [-0.45, -0.26, -0.05], thumbAbd: -0.23 } }, L: { p: [-0.0506, -0.0524, -0.074], f: [0.657, 0.047, -0.753], b: [-0.235, -0.936, -0.264], c: 'fore', k: { thumb: [-0.2, 0, 0], point: [-0.24, -0.25, -0.28], middle: [-0.45, -0.4, -0.16], ring: [-0.06, -0.17, -0.05], pink: [0.09, -0.215, -0.02], thumbAbd: 0.305 } } },
  skullmg:   { R: { p: [0.0487, -0.0237, 0.1367], f: [-0.182, -0.18, -0.967], b: [0.983, -0.031, -0.179], c: 'pistol', k: { thumb: [-0.35, 0, 0], point: [0.015, 0.12, 0], middle: [-0.195, 0, 0], ring: [0, -0.05, -0.02], pink: [0.12, 0.09, 0], thumbAbd: 0.275 } }, L: { p: [-0.0706, -0.0088, -0.1617], f: [0.476, -0.141, -0.868], b: [-0.507, -0.851, -0.14], c: 'fore', k: { thumb: [0.35, 0, 0], point: [0.48, 0.185, 0.02], middle: [0.54, 0.26, 0.08], ring: [0.36, 0.6, 0.15], pink: [0.585, 0.655, 0.045], thumbAbd: 0.56 } } },
  victoria:  { R: { p: [0.0387, -0.0417, 0.1764], f: [0.021, 0.005, -1], b: [0.977, 0.21, 0.021], c: 'pistol', k: { thumb: [0, -0.35, -0.035], point: [0, -0.2, -0.005], middle: [-0.42, -0.185, -0.02], ring: [-0.18, -0.2, -0.005], pink: [0.015, -0.265, -0.265], thumbAbd: 0.35 } }, L: { p: [-0.0675, -0.0495, -0.1558], f: [0.505, 0.004, -0.863], b: [-0.474, -0.834, -0.282], c: 'fore', k: { thumb: [0.305, 0.045, 0], point: [-0.285, -0.415, -0.205], middle: [-0.45, -0.48, -0.36], ring: [-0.3, -0.28, -0.22], pink: [-0.105, -0.125, -0.065], thumbAbd: 0.35 } } },
  crossbow:  { R: { p: [0.0618, 0.0136, 0.18], f: [-0.138, -0.233, -0.963], b: [0.959, 0.212, -0.188], c: 'pistol', k: { thumb: [-0.35, -0.35, -0.215], point: [-0.15, -0.28, -0.16], middle: [-0.3, -0.2, -0.095], ring: [-0.12, -0.2, -0.08], pink: [0.015, -0.14, -0.02], thumbAbd: 0 } }, L: { p: [-0.0577, -0.008, -0.1005], f: [0.55, 0.08, -0.832], b: [-0.45, -0.811, -0.375], c: 'fore', k: { thumb: [0.245, -0.08, -0.005], point: [-0.15, 0, 0], middle: [-0.06, 0, 0], ring: [0.12, 0.045, 0], pink: [0.57, 0.245, 0.005], thumbAbd: 0.29 } } },
  censer:    { R: { p: [0.0621, -0.0061, 0.1816], f: [-0.102, -0.123, -0.987], b: [0.976, 0.179, -0.123], c: 'pistol', k: { thumb: [-0.29, 0, 0], point: [0, -0.4, -0.145], middle: [0, -0.4, -0.16], ring: [0.105, -0.355, -0.19], pink: [0.225, -0.11, -0.11], thumbAbd: -0.32 } }, L: { p: [-0.064, -0.0009, -0.1034], f: [0.58, 0.018, -0.814], b: [-0.482, -0.799, -0.361], c: 'fore', k: { thumb: [0.35, -0.2, -0.005], point: [-0.105, 0, 0], middle: [-0.075, 0, 0], ring: [0.24, -0.02, -0.125], pink: [0.57, 0.2, 0.14], thumbAbd: 0.26 } } },
  runecannon:{ R: { p: [0.0545, -0.04, 0.0939], f: [-0.164, 0.009, -0.986], b: [0.979, 0.127, -0.162], c: 'pistol', k: { thumb: [0.245, 0.34, 0.04], point: [0.15, -0.2, -0.11], middle: [-0.06, -0.54, -0.3], ring: [-0.21, -0.46, -0.115], pink: [-0.075, -0.525, -0.255], thumbAbd: -0.26 } } },
  // blades (melee/models.js space: grip at the origin, blade +Y, edge -Z)
  katana:    { melee: true, R: { p: [0.0358, 0.0314, 0.1155], f: [0.004, 0.038, -0.999], b: [0.999, 0.034, 0.005], c: 'fist', k: { thumb: [0.11, 0.16, 0.01], point: [0.135, 0, 0], middle: [0.06, 0, 0], ring: [0.03, 0, 0], pink: [0.09, 0.015, 0], thumbAbd: 0 } } },
  waveblade: { melee: true, R: { p: [0.0483, -0.0001, 0.1093], f: [-0.053, 0.083, -0.995], b: [0.996, 0.078, -0.047], c: 'fist', k: { thumb: [-0.245, -0.35, -0.08], point: [0.075, -0.08, -0.02], middle: [0.135, -0.2, -0.02], ring: [0.15, -0.14, -0.005], pink: [0.255, -0.2, -0.08], thumbAbd: 0.26 } } },
  daggers:   { melee: true, dual: true, R: { p: [0.0458, 0.0138, 0.1242], f: [-0.088, 0.011, -0.996], b: [0.996, 0.005, -0.088], c: 'fist', k: { thumb: [-0.35, -0.275, -0.005], point: [0.045, 0, 0], middle: [0.105, -0.155, -0.02], ring: [0.15, -0.2, -0.005], pink: [0.12, -0.08, -0.065], thumbAbd: 0.35 } } },
  twinkatana:{ melee: true, dual: true, R: { p: [0.039, -0.013, 0.1294], f: [0.003, 0.06, -0.998], b: [0.997, 0.075, 0.008], c: 'fist', k: { thumb: [0.23, 0.4, 0.055], point: [-0.18, 0.075, 0.09], middle: [-0.12, 0, 0], ring: [-0.285, 0.075, 0], pink: [-0.225, -0.015, -0.045], thumbAbd: 0.06 } } },
  organ:     { R: { p: [0.0325, -0.0423, 0.1667], f: [0.06, 0.03, -0.998], b: [0.988, 0.143, 0.064], c: 'pistol', k: { thumb: [-0.32, -0.09, 0], point: [0.3, 0, 0], middle: [-0.15, -0.185, -0.005], ring: [-0.18, -0.11, -0.005], pink: [0, -0.2, -0.14], thumbAbd: 0.215 } }, L: { p: [-0.0645, -0.0117, -0.2545], f: [0.601, 0.016, -0.799], b: [-0.281, -0.932, -0.23], c: 'fore', k: { thumb: [0.38, -0.14, -0.14], point: [-0.39, -0.34, -0.085], middle: [-0.45, -0.4, -0.28], ring: [-0.18, -0.245, -0.08], pink: [0.36, 0.17, 0.14], thumbAbd: 0.335 } } },
  maul:      { melee: true, R: { p: [0.0438, 0.0662, 0.1281], f: [-0.03, 0, -1], b: [0.997, 0.069, -0.03], c: 'fist', k: { thumb: [0.32, 0.37, -0.005], point: [-0.105, 0.03, 0], middle: [-0.195, 0, 0], ring: [-0.33, 0, 0.06], pink: [-0.27, -0.08, -0.08], thumbAbd: 0.09 } }, L: { sh: [-0.32, -0.62, -0.02], p: [-0.0345, -0.1615, 0.1142], f: [-0.013, 0.005, -1], b: [-0.998, 0.059, 0.013], c: 'fist', k: { thumb: [-0.32, 0, 0], point: [0.18, 0.08, 0.005], middle: [0.12, 0, 0], ring: [0.075, 0, 0], pink: [0.03, 0, 0], thumbAbd: -0.045 } } },
  nocturne:  { melee: true, R: { p: [0.0343, 0.0778, 0.0879], f: [-0.017, 0.105, -0.994], b: [0.999, 0.05, -0.011], c: 'fist', k: { thumb: [-0.26, 0, 0], point: [-0.06, 0, 0], middle: [-0.12, -0.015, 0], ring: [-0.12, 0, 0], pink: [-0.03, -0.08, -0.035], thumbAbd: -0.35 } }, L: { sh: [-0.32, -0.62, -0.02], p: [-0.028, -0.0176, 0.09], f: [-0.034, 0.085, -0.996], b: [-0.993, 0.113, 0.043], c: 'fist', k: { thumb: [0.185, 0.385, 0.01], point: [-0.03, 0.03, 0.06], middle: [-0.045, 0, 0], ring: [-0.12, 0, 0], pink: [0, -0.08, -0.005], thumbAbd: -0.26 } } },
  vesper:    { R: { p: [0.0376, -0.0225, 0.1625], f: [0.034, -0.041, -0.999], b: [0.974, 0.225, 0.023], c: 'pistol', k: { thumb: [-0.35, -0.06, 0], point: [0.12, 0.015, 0], middle: [-0.15, -0.2, -0.11], ring: [-0.09, -0.2, -0.14], pink: [0.12, -0.37, -0.22], thumbAbd: 0.29 } }, L: { p: [-0.0716, 0.0105, -0.114], f: [0.665, -0.079, -0.743], b: [-0.305, -0.937, -0.173], c: 'fore', k: { thumb: [0.35, -0.35, -0.185], point: [-0.435, -0.2, -0.065], middle: [-0.57, -0.2, -0.005], ring: [-0.15, -0.2, -0.11], pink: [0, -0.185, -0.035], thumbAbd: 0.47 } } },
  absolver:  { R: { p: [0.021, -0.0286, 0.1745], f: [0.06, -0.04, -0.997], b: [0.992, 0.117, 0.055], c: 'pistol', k: { thumb: [0.11, 0.37, -0.005], point: [0.27, 0.2, 0.005], middle: [-0.18, -0.4, -0.16], ring: [-0.135, -0.4, -0.04], pink: [0.045, -0.495, -0.27], thumbAbd: -0.215 } }, L: { p: [-0.0797, 0.0316, -0.0898], f: [0.531, 0.104, -0.841], b: [-0.261, -0.924, -0.279], c: 'fore', k: { thumb: [0.395, 0, 0], point: [0.03, 0, 0], middle: [0.06, 0, 0], ring: [0.03, 0, 0], pink: [0.09, 0, 0], thumbAbd: 0.105 } } },
  reaper:    { melee: true, R: { p: [0.0471, 0.0012, 0.112], f: [-0.022, 0.082, -0.996], b: [0.993, 0.117, -0.012], c: 'fist', k: { thumb: [-0.23, -0.35, -0.14], point: [0.045, -0.125, -0.02], middle: [0.09, -0.26, -0.08], ring: [0.015, -0.2, -0.02], pink: [0, -0.2, -0.08], thumbAbd: 0.275 } }, L: { p: [-0.0457, -0.202, 0.1278], f: [0.003, -0.039, -0.999], b: [-0.995, 0.104, -0.007], c: 'fist', k: { thumb: [0.41, 0.22, 0.07], point: [-0.15, -0.08, -0.065], middle: [-0.15, -0.2, -0.14], ring: [-0.33, -0.2, -0.035], pink: [-0.255, -0.32, -0.02], thumbAbd: 0.35 } } },
  // v0.16 arsenal
  rail:      { R: { p: [0.0559, -0.0383, 0.1709], f: [-0.109, 0.076, -0.991], b: [0.985, 0.141, -0.097], c: 'pistol', k: { thumb: [0.35, 0.13, 0.205], point: [-0.3, -0.23, -0.005], middle: [-0.615, -0.385, 0.005], ring: [-0.6, -0.17, -0.005], pink: [-0.6, -0.45, 0], thumbAbd: -0.2 } }, L: { p: [-0.0607, -0.0737, -0.1684], f: [0.562, 0.046, -0.826], b: [-0.358, -0.887, -0.293], c: 'fore', k: { thumb: [0.38, -0.23, -0.005], point: [-0.27, -0.2, -0.005], middle: [-0.24, -0.32, -0.02], ring: [0.15, -0.2, -0.005], pink: [0.36, -0.12, 0], thumbAbd: 0.41 } } },
  beam:      { R: { p: [0.0382, -0.0402, 0.1699], f: [0.032, 0.158, -0.987], b: [0.974, 0.216, 0.066], c: 'pistol', k: { thumb: [0, -0.35, -0.125], point: [0, -0.4, -0.085], middle: [-0.255, -0.2, -0.005], ring: [-0.15, -0.17, -0.02], pink: [-0.42, -0.29, -0.05], thumbAbd: 0.35 } }, L: { p: [-0.116, -0.11, -0.0908], f: [0.615, -0.339, -0.712], b: [-0.656, -0.721, -0.223], c: 'fore', k: { thumb: [0.35, 0, 0.09], point: [0.12, 0.48, 0.12], middle: [0.33, 0.2, 0.005], ring: [0.63, 0.05, 0.08], pink: [0.69, -0.21, -0.09], thumbAbd: 0.47 } } },
  harpoon:   { R: { p: [0.0451, -0.0334, 0.1749], f: [0.003, 0.037, -0.999], b: [0.982, 0.188, 0.01], c: 'pistol', k: { thumb: [0.26, 0.4, -0.005], point: [0.18, -0.08, -0.02], middle: [-0.45, -0.34, -0.13], ring: [-0.36, -0.26, -0.08], pink: [-0.15, -0.4, -0.22], thumbAbd: -0.23 } }, L: { p: [-0.0769, -0.0204, -0.1503], f: [0.691, -0.032, -0.722], b: [-0.381, -0.865, -0.326], c: 'fore', k: { thumb: [0.26, 0.075, 0], point: [-0.3, -0.2, -0.035], middle: [-0.435, -0.215, -0.125], ring: [-0.03, -0.2, -0.095], pink: [0.15, -0.2, -0.14], thumbAbd: 0.12 } } },
  flail:     { melee: true, R: { p: [0.042, 0.0019, 0.1149], f: [0.03, 0.071, -0.997], b: [0.997, 0.069, 0.035], c: 'fist', k: { thumb: [-0.165, -0.065, -0.185], point: [-0.285, -0.215, -0.11], middle: [-0.135, -0.28, -0.28], ring: [-0.285, -0.215, -0.11], pink: [-0.15, -0.4, -0.13], thumbAbd: -0.335 } } },
  chakram:   { melee: true, dual: true, R: { p: [0.0427, -0.0152, 0.0952], f: [-0.043, 0.016, -0.999], b: [0.992, 0.123, -0.041], c: 'fist', k: { thumb: [-0.23, -0.35, -0.14], point: [0.075, -0.14, -0.035], middle: [0.06, -0.2, -0.125], ring: [0.015, -0.2, -0.035], pink: [0.075, -0.2, -0.17], thumbAbd: 0.335 } } },
  carillon:  { R: { p: [0.0317, -0.0288, 0.1672], f: [0.102, -0.016, -0.995], b: [0.967, 0.234, 0.096], c: 'pistol', k: { thumb: [-0.23, -0.35, -0.08], point: [0.15, 0.215, 0.005], middle: [-0.18, -0.385, -0.25], ring: [-0.12, -0.28, -0.28], pink: [0.015, -0.4, -0.16], thumbAbd: 0.335 } } },
  hexnail:   { R: { p: [0.038, -0.0346, 0.1532], f: [0.043, 0.013, -0.999], b: [0.965, 0.258, 0.045], c: 'pistol', k: { thumb: [-0.23, -0.35, -0.08], point: [0.15, -0.02, -0.005], middle: [-0.15, -0.4, -0.235], ring: [-0.18, -0.4, -0.175], pink: [0, -0.215, -0.125], thumbAbd: 0.35 } } },
  cinder:    { R: { p: [0.0642, -0.0099, 0.1823], f: [-0.193, -0.179, -0.965], b: [0.979, 0.035, -0.202], c: 'pistol', k: { thumb: [-0.275, 0, 0], point: [-0.12, -0.2, -0.125], middle: [-0.285, -0.215, -0.005], ring: [-0.165, -0.09, 0], pink: [0.075, -0.015, 0], thumbAbd: -0.335 } }, L: { on: 'slide', p: [-0.0612, -0.0439, -0.1708], f: [0.601, 0.045, -0.798], b: [-0.28, -0.923, -0.263], c: 'fore', k: { thumb: [0.365, -0.23, -0.005], point: [-0.39, -0.215, -0.035], middle: [-0.33, -0.2, -0.125], ring: [0, -0.08, -0.14], pink: [0.21, 0, -0.045], thumbAbd: 0.38 } } },
  midwife:   { R: { p: [0.0386, -0.0294, 0.169], f: [0.027, -0.01, -1], b: [0.969, 0.248, 0.023], c: 'pistol', k: { thumb: [-0.015, -0.335, -0.08], point: [0.15, -0.17, -0.17], middle: [-0.09, -0.4, -0.025], ring: [-0.015, -0.37, -0.145], pink: [0.12, -0.4, -0.295], thumbAbd: 0.32 } }, L: { p: [-0.0368, -0.0571, -0.1216], f: [-0.01, 0.063, -0.998], b: [-1, 0.006, 0.01], c: 'fist', k: { thumb: [-0.255, -0.005, -0.005], point: [-0.15, -0.125, -0.005], middle: [0, -0.2, -0.005], ring: [-0.15, -0.03, 0.03], pink: [-0.075, -0.02, -0.08], thumbAbd: -0.35 } } },
  sunday:    { R: { p: [0.0434, -0.0495, 0.1744], f: [0.007, 0.07, -0.998], b: [0.976, 0.216, 0.022], c: 'pistol', k: { thumb: [0.59, 0.175, -0.065], point: [0.255, -0.11, -0.005], middle: [-0.3, -0.28, -0.22], ring: [-0.3, -0.2, -0.065], pink: [0.015, -0.4, -0.19], thumbAbd: -0.23 } }, L: { p: [-0.042, -0.0368, -0.1472], f: [-0.042, 0.048, -0.998], b: [-0.99, 0.132, 0.048], c: 'fist', k: { thumb: [0.35, 0.16, 0.205], point: [-0.6, -0.4, -0.055], middle: [-0.3, -0.4, -0.145], ring: [-0.27, -0.4, -0.115], pink: [-0.24, -0.37, -0.16], thumbAbd: -0.23 } } },
  widow:     { R: { p: [0.0373, -0.0356, 0.1748], f: [0.065, 0.013, -0.998], b: [0.955, 0.289, 0.066], c: 'pistol', k: { thumb: [0.215, 0.4, -0.02], point: [0.15, -0.17, -0.005], middle: [-0.45, -0.265, -0.25], ring: [-0.15, -0.4, -0.145], pink: [-0.15, -0.28, -0.295], thumbAbd: -0.29 } }, L: { p: [-0.0643, -0.0182, -0.1395], f: [0.611, 0.08, -0.788], b: [-0.317, -0.887, -0.336], c: 'fore', k: { thumb: [0.11, 0, 0], point: [-0.45, -0.4, -0.19], middle: [-0.45, -0.68, -0.23], ring: [-0.15, -0.4, -0.265], pink: [-0.15, -0.23, -0.08], thumbAbd: 0.12 } } },
  locust:    { R: { p: [0.053, -0.0293, 0.1687], f: [-0.07, 0.008, -0.997], b: [0.961, 0.27, -0.066], c: 'pistol', k: { thumb: [-0.09, -0.35, -0.005], point: [-0.15, -0.08, -0.14], middle: [-0.285, -0.4, -0.16], ring: [-0.255, -0.28, -0.25], pink: [-0.6, -0.125, -0.065], thumbAbd: 0.35 } }, L: { p: [-0.0492, -0.04, -0.0601], f: [0.095, -0.026, -0.995], b: [-0.986, 0.134, -0.098], c: 'fist', k: { thumb: [0.23, 0.4, -0.05], point: [-0.39, -0.045, 0], middle: [-0.15, -0.17, -0.005], ring: [-0.18, -0.155, -0.005], pink: [-0.24, -0.2, -0.095], thumbAbd: -0.26 } } },
  butcher:   { R: { p: [0.0596, -0.0329, 0.1647], f: [-0.131, 0.027, -0.991], b: [0.986, 0.112, -0.127], c: 'pistol', k: { thumb: [0.08, 0.31, 0.1], point: [-0.3, 0, 0], middle: [-0.3, -0.26, -0.005], ring: [-0.3, -0.52, -0.22], pink: [-0.285, -0.355, -0.07], thumbAbd: -0.2 } }, L: { p: [-0.0782, -0.03, -0.1768], f: [0.767, 0.031, -0.641], b: [-0.169, -0.954, -0.248], c: 'fore', k: { thumb: [0.23, -0.23, -0.275], point: [-0.075, -0.2, -0.02], middle: [-0.18, -0.2, -0.02], ring: [0, -0.08, -0.14], pink: [0.12, -0.2, -0.125], thumbAbd: 0.35 } } },
  martyr:    { R: { p: [0.0353, 0.0106, 0.1892], f: [0.038, -0.21, -0.977], b: [0.981, 0.192, -0.003], c: 'pistol', k: { thumb: [0.12, -0.23, -0.23], point: [0, 0, 0], middle: [0.21, 0, 0], ring: [0.33, 0.03, 0], pink: [0.645, 0.075, 0], thumbAbd: 0.075 } }, L: { p: [-0.0685, -0.0223, -0.0463], f: [0.745, 0.026, -0.667], b: [-0.19, -0.95, -0.249], c: 'fore', k: { thumb: [0, 0, -0.015], point: [-0.015, 0, 0], middle: [-0.045, 0, 0], ring: [0.165, -0.12, 0], pink: [0.165, -0.14, -0.005], thumbAbd: 0.41 } } },
  pallbearer:{ R: { p: [0.028, -0.0387, 0.1768], f: [0.104, 0.041, -0.994], b: [0.976, 0.189, 0.11], c: 'pistol', k: { thumb: [-0.065, 0, 0], point: [0.105, 0.005, 0.005], middle: [0, 0, 0], ring: [0, 0, 0], pink: [0, 0, 0], thumbAbd: 0 } }, L: { p: [-0.0634, -0.0279, -0.0945], f: [0.536, 0.097, -0.839], b: [-0.416, -0.834, -0.362], c: 'fore', k: { thumb: [0.045, 0, 0], point: [0.345, 0, 0], middle: [0.24, 0, 0], ring: [-0.495, -0.14, -0.005], pink: [-0.09, 0, 0], thumbAbd: 0.305 } } },
  digger:    { R: { p: [0.0598, -0.0309, 0.1651], f: [-0.089, -0.002, -0.996], b: [0.983, 0.159, -0.088], c: 'pistol', k: { thumb: [0.215, 0.4, -0.005], point: [0.135, -0.155, -0.125], middle: [-0.555, -0.43, -0.25], ring: [-0.6, -0.43, -0.205], pink: [-0.45, -0.6, -0.345], thumbAbd: -0.275 } }, L: { p: [-0.0809, -0.1321, -0.1102], f: [0.698, -0.019, -0.716], b: [-0.426, -0.815, -0.392], c: 'fore', k: { thumb: [-0.35, 0, 0], point: [-0.285, -0.4, -0.1], middle: [-0.3, -0.6, -0.315], ring: [-0.15, -0.37, -0.1], pink: [0, -0.28, -0.16], thumbAbd: 0.38 } } },
  autodafe:  { R: { p: [0.0544, -0.043, 0.1657], f: [-0.085, -0.004, -0.996], b: [0.988, 0.13, -0.085], c: 'pistol', k: { thumb: [0.215, 0.4, -0.02], point: [0.135, -0.125, -0.125], middle: [-0.3, -0.4, -0.175], ring: [-0.375, -0.28, -0.145], pink: [-0.21, -0.43, -0.25], thumbAbd: -0.29 } }, L: { p: [-0.0634, -0.0298, -0.1145], f: [0.661, 0.009, -0.75], b: [-0.262, -0.934, -0.242], c: 'fore', k: { thumb: [0.14, 0, 0], point: [-0.315, -0.065, 0.01], middle: [-0.42, -0.03, 0.045], ring: [-0.045, 0, 0.015], pink: [0.15, 0.12, 0], thumbAbd: 0 } } },
  stormcrow: { R: { p: [0.0719, -0.0398, 0.1744], f: [-0.075, 0.064, -0.995], b: [0.963, 0.264, -0.056], c: 'pistol', k: { thumb: [-0.195, -0.215, -0.035], point: [-0.015, -0.015, 0], middle: [0.3, 0.6, 0.06], ring: [0.255, 0.6, -0.24], pink: [0.465, 0.6, -0.075], thumbAbd: -0.47 } }, L: { p: [-0.0804, -0.0342, -0.1487], f: [0.762, 0.036, -0.647], b: [-0.279, -0.883, -0.378], c: 'fore', k: { thumb: [0.03, 0, 0], point: [-0.24, -0.34, -0.055], middle: [-0.42, -0.34, 0.005], ring: [-0.15, -0.2, -0.095], pink: [0.045, -0.015, -0.03], thumbAbd: 0.015 } } },
  doomsday:  { R: { p: [0.0629, -0.0402, 0.1806], f: [-0.035, 0.024, -0.999], b: [0.957, 0.287, -0.026], c: 'pistol', k: { thumb: [0.47, 0.1, 0.04], point: [-0.15, -0.2, -0.005], middle: [-0.285, -0.305, -0.005], ring: [-0.135, -0.31, -0.025], pink: [-0.045, -0.12, 0], thumbAbd: -0.23 } }, L: { p: [-0.0715, -0.0697, -0.0529], f: [0.599, -0.019, -0.8], b: [-0.348, -0.907, -0.238], c: 'fore', k: { thumb: [0.06, 0.06, 0], point: [-0.27, -0.095, -0.05], middle: [-0.36, -0.245, -0.14], ring: [0, -0.2, -0.155], pink: [0.33, -0.08, -0.05], thumbAbd: 0.56 } } },
};

const GHOST = { p: [-0.06, -0.3, 0.05], f: [0.62, 0.42, -0.66], b: [-0.6, -0.7, -0.38], c: 'fist' };
let TPL = null;
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
// hinge axes in the right hand's bind-aligned bone frames (fingers -X, back +Y, thumb +Z)
const HINGE = new THREE.Vector3(0, 0, 1), THUMB = [new THREE.Vector3(0, -1, 0), new THREE.Vector3(0.4, -0.88, -0.2).normalize(), new THREE.Vector3(0.45, -0.85, -0.25).normalize()];
const SLACK = 0.17, PALM = 0.11;   // rad; wrist to the middle of the closed fist
const THUMB_L = THUMB.map((a) => new THREE.Vector3(a.x, -a.y, -a.z));
const OPPOSE = new THREE.Vector3(0.5, 0, 0.77).normalize();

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

/** Grip of a blade in the blade's own space, as armFit wants it: wrist, fingers, back, thumb. k = scale of the model. */
export function gripFrame(id, side, k = 1) {
  const G = GRIPS[id], L = side === 'L', own = L && G.L, g = own ? G.L : G.R, m = L && !own ? -1 : 1, mv = (v, s = 1) => new THREE.Vector3(v[0] * m * s, v[1] * s, v[2] * s);
  const q = new THREE.Quaternion().setFromRotationMatrix(basis(mv(g.f), mv(g.b), new THREE.Matrix4())).multiply(HAND_OFF[side]), X = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(q);
  return { T: mv(g.p, k), F: X(L ? 1 : -1, 0, 0), B: X(0, 1, 0), U: X(0, 0, 1), S: g.sh ? new THREE.Vector3(...g.sh) : MELEE_ARM.sh[side], pole: MELEE_ARM.pole[side], side: L ? -1 : 1, off: !!own, l1: BONE[0], l2: BONE[1] };
}
/** Start parsing the arms GLB (inlined asset); `onReady` fires once. */
export function loadArms(onReady) {
  if (typeof document === 'undefined' || TPL) return;
  assetBuffer(armsGlb).then((buf) => gltfLoader().parse(buf, '', (gltf) => {
    TPL = gltf; onReady?.();
  }, (e) => console.warn('arms glb', e))).catch((e) => console.warn('arms glb', e));
}

/** Arms rig instance for the viewmodel scene. `attach(cur, id)` binds sockets of a viewmodel; `update()` poses. */
export function makeArms(scene, env) {
  let rig = null, bones = null, rest = null, sockets = { R: null, L: null };
  let coat = null; const coats = [];   // the hunter's coat (progression/wardrobe.js) on his own sleeves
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
      o.material = new THREE.MeshPhysicalMaterial({ name: m.name, map: m.map, normalMap: m.normalMap, color: m.color, metalness: 0, roughnessMap: m.roughnessMap, envMap: env, ...L }); if (/glove|sleeve/.test(m.name)) { const f = coatable(o.material, false); coats.push(f); f(coat); }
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
  const tq = new THREE.Quaternion(), qW = new THREE.Quaternion();
  const sockM = new THREE.Matrix4(), sockQ = new THREE.Quaternion(), ss = new THREE.Vector3(), ax = new THREE.Vector3();
  const fa = new THREE.Vector3();
  const sh = new THREE.Vector3(), rootInv = new THREE.Matrix4();
  const aim = (b, from, to, goal) => { tq.setFromUnitVectors(_v.subVectors(to, from).normalize(), _w.subVectors(goal, from).normalize()); b.getWorldQuaternion(_q); setWorldQ(b, _q.premultiply(tq)); };
  const twistOf = (q, axis) => { const d = q.x * axis.x + q.y * axis.y + q.z * axis.z; let a = 2 * Math.atan2(d, q.w); if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI; return a; };

  let fresh = true, spread = 0; const laid = [0, 0, 0, 0, 0, 0];   // the right forearm, for the left one to keep clear of
  function solve(s, sock, dt) {
    const A = bones[`${s}_arm`], B = bones[`${s}_elbow`], C = bones[`${s}_wrist`];
    const melee = sock.userData.melee, SH = sock.userData.sh ?? (melee ? MELEE_ARM.sh : SHOULDER)[s], PL = (melee ? MELEE_ARM.pole : POLE)[s];
    rootInv.copy(A.parent.matrixWorld).invert();
    sh.copy(SH); if (spread) sh.x += (s === 'R' ? 1 : -1) * spread * 0.6;      // hands held wider: the shoulders open with them
    A.position.copy(sh).applyMatrix4(rootInv);
    A.quaternion.copy(rest.get(A).q); B.quaternion.copy(rest.get(B).q); C.quaternion.copy(rest.get(C).q);
    A.updateMatrixWorld(true);
    A.getWorldPosition(pA); B.getWorldPosition(pB); C.getWorldPosition(pC);
    const l1 = pA.distanceTo(pB), l2 = pB.distanceTo(pC);
    sock.updateWorldMatrix(true, false);
    sock.matrixWorld.decompose(T, sockQ, ss);
    qW.copy(sockQ).multiply(HAND_OFF[s]);
    const u = sock.userData, o = u.fit ??= { T: [0, 0, 0], F: [0, 0, 0], B: [0, 0, 0], U: [0, 0, 0], S: [0, 0, 0], side: s === 'R' ? 1 : -1, l1, l2, pole: PL, keep: 0.9 };
    if (u.off && !o.axis) { o.axis = [0, 1, 0]; o.centre = [0, 0, 0]; o.turn = 2.2; }   // the off hand of a two-hander turns on the haft
    if (u.off) { sock.parent.getWorldQuaternion(_q); _v.set(0, 1, 0).applyQuaternion(_q).toArray(o.axis); sock.parent.localToWorld(_v.set(0, sock.position.y, 0)).toArray(o.centre); }
    T.toArray(o.T); sh.toArray(o.S); fa.set(s === 'R' ? -1 : 1, 0, 0).applyQuaternion(qW).toArray(o.F); fa.set(0, 1, 0).applyQuaternion(qW).toArray(o.B); fa.set(0, 0, 1).applyQuaternion(qW).toArray(o.U);
    if (fresh || o.T[1] < -0.42) o.px = undefined;   // out of sight below the frame: nothing to smooth, come up in the right pose
    o.oth = s === 'L' && sockets.R ? laid : null;
    const r = easeFit(o, armFit(o, true), o.q ? o.q.angleTo(qW) : 0, dt); keepFit(o, r); (o.q ??= new THREE.Quaternion()).copy(qW); if (s === 'R') layFit(o, r, laid); fa.set(-r.x, -r.y, -r.z);      // wrist -> elbow
    if (r.th) { tq.setFromAxisAngle(ax.fromArray(o.axis), r.th); T.sub(_v.fromArray(o.centre)).applyQuaternion(tq).add(_v); qW.premultiply(tq); }
    if (melee) {      // at the end of its range the hilt settles diagonally in the fist: the hand turns a few degrees over it, the blade does not move
      ax.set(0, 0, 1).applyQuaternion(qW); const dev = Math.asin(Math.max(-1, Math.min(1, ax.dot(fa)))), give = Math.sign(dev) * Math.min(SLACK, Math.max(0, Math.abs(dev) - (dev < 0 ? 0.56 : 0.36)));
      if (give) { _v.set(s === 'R' ? -PALM : PALM, 0, 0).applyQuaternion(qW); T.add(_v); tq.setFromAxisAngle(ax.set(0, 1, 0).applyQuaternion(qW), (s === 'R' ? -1 : 1) * give); qW.premultiply(tq); T.sub(_v.applyQuaternion(tq)); }
    }
    E.copy(T).addScaledVector(fa, l2); pA.copy(sh).sub(E).normalize().multiplyScalar(l1).add(E);
    A.position.copy(_v.copy(pA).applyMatrix4(rootInv)); A.updateMatrixWorld(true);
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
      const op = sock.userData.open; if (op && sock.userData.spin) {      // whirling round the trigger finger: that one stays, the rest let go, the thumb lifts
        if (fn === 'thumb') b.quaternion.multiply(_q.setFromAxisAngle(s === 'R' ? THUMB[j] : THUMB_L[j], -op * [0.55, 0.45, 0.3][j])); else if (fn !== 'point') b.quaternion.multiply(_q.setFromAxisAngle(HINGE, (s === 'R' ? -1 : 1) * op * [0.95, 1.0, 0.5][j]));
      } else if (op && fn !== 'thumb') b.quaternion.multiply(_q.setFromAxisAngle(HINGE, (s === 'R' ? -1 : 1) * op * [0.55, 0.8, 0.4][j]));   // thrown weapon: the fist opens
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
          // the hands belong to the pair of hands, not to the steel: a revolver can whirl round the finger while the fist waits for it
          cur.hands[right].updateWorldMatrix(true, true); cur.hands[1 - right].updateWorldMatrix(true, true);
          for (const [k, i] of [['R', right], ['L', 1 - right]]) { cur.armSockets[k].userData.body = roots[i]; cur.hands[i].attach(cur.armSockets[k]); }
        } else {
          const r = cur.pivot.children[0];
          if (G.R) cur.armSockets.R = makeSocket(r, G.R, 'R');
          if (!G.L) { cur.armSockets.L = makeSocket(r, { ...GHOST, k: {} }, 'L'); cur.armSockets.L.userData.ghost = true; }   // a one-hander's other hand: only there while it loads (vmReload.js)
          if (G.L) { cur.armSockets.L = makeSocket(r, G.L, 'L'); if (G.L.on && cur[G.L.on]) { r.updateWorldMatrix(true, true); cur[G.L.on].attach(cur.armSockets.L); } }   // on: the hand rides a moving part
        }
      }
      sockets = cur.armSockets; fresh = true;
      root.scale.setScalar(G.melee ? ARM_SCALE.melee : ARM_SCALE.gun);
      root.visible = true;
    },
    set spread(v) { spread = v; },
    get ready() { return !!TPL; },
    /** Pose both arms onto the current sockets (call after the viewmodel group has been animated). */
    update(dt = 1 / 60) {
      if (!root.visible || !rig) return;
      root.updateMatrixWorld(true);
      for (const s of ['R', 'L']) {
        const sock = sockets[s];
        const A = bones[`${s}_arm`];
        if (!sock || sock.userData.ghost && !sock.userData.show) { A.scale.setScalar(1e-4); if (sock?.userData.fit) sock.userData.fit.px = undefined; continue; }
        A.scale.setScalar(1);
        solve(s, sock, dt);
      }
      fresh = false;
    },
    wear(c) { coat = c; for (const f of coats) f(c); },
    squeeze,   // 0..1 trigger pull per hand
    set visible(v) { root.visible = v && !!(sockets.R || sockets.L); },
    root,
    get _dbg() { return { bones, rest, meshes, FINGERS }; },   // tools/arms-solve.js
  };
}
