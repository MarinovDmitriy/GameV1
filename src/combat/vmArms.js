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
import { turn } from './muscle.js';
import { gltfLoader } from '../core/gltf.js';
import { assetBuffer } from '../core/assets.js';
import { POSES } from './armPoses.js';
import { armFit, easeFit, keepFit, layFit } from './armFit.js';
import { makeHandWear } from './vmHandSkin.js';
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
  sayo:      { R: { p: [0.0233, -0.0501, 0.1171], f: [0.044, -0.139, -0.989], b: [0.999, 0.011, 0.043], c: 'pistol', k: { thumb: [-0.065, -0.03, 0], point: [0.09, 0.17, 0.005], middle: [0.15, 0, 0], ring: [0.21, 0, 0], pink: [0.24, 0.12, 0], thumbAbd: 0 } } },
  sayonara:  { dual: true, R: { p: [0.05, -0.0244, 0.1619], f: [-0.118, -0.049, -0.992], b: [0.985, 0.118, -0.123], c: 'pistol', k: { thumb: [0.365, 0.265, 0.04], point: [0.015, 0, 0], middle: [-0.3, -0.23, -0.005], ring: [-0.42, -0.2, -0.005], pink: [-0.45, -0.2, -0.08], thumbAbd: -0.35 } } },
  shotgun:   { R: { p: [0.0202, -0.0092, 0.1153], f: [0.078, -0.051, -0.996], b: [0.984, 0.164, 0.069], c: 'pistol', k: { thumb: [-0.17, 0, 0], point: [-0.03, 0, 0], middle: [-0.165, 0.2, 0.14], ring: [-0.21, 0.2, 0.215], pink: [0, 0.075, 0.06], thumbAbd: 0.17 } }, L: { p: [-0.0678, 0.019, -0.0713], f: [0.688, -0.022, -0.725], b: [-0.494, -0.746, -0.446], c: 'fore', k: { thumb: [0, -0.23, -0.005], point: [-0.18, 0, 0], middle: [-0.03, 0, 0], ring: [0.3, -0.2, -0.17], pink: [0.45, -0.05, -0.05], thumbAbd: 0.26 } } },
  smg:       { R: { p: [0.0363, -0.029, 0.1781], f: [-0.012, -0.062, -0.998], b: [0.992, 0.126, -0.02], c: 'pistol', k: { thumb: [-0.29, 0, 0], point: [0.09, 0, 0], middle: [-0.21, 0.03, 0], ring: [-0.18, 0, 0.03], pink: [0.03, -0.14, 0.01], thumbAbd: 0.23 } }, L: { p: [-0.0477, 0.0072, -0.0791], f: [0.118, -0.161, -0.98], b: [-0.991, -0.086, -0.105], c: 'fist', k: { thumb: [-0.105, -0.125, -0.155], point: [-0.06, -0.075, 0], middle: [-0.12, -0.17, -0.02], ring: [-0.285, -0.075, 0], pink: [-0.09, -0.14, -0.005], thumbAbd: -0.35 } } },
  rifle:     { R: { p: [0.0444, 0.011, 0.103], f: [-0.157, -0.162, -0.974], b: [0.986, -0.078, -0.146], c: 'pistol', k: { thumb: [0.2, 0.4, 0.1], point: [0, 0, 0], middle: [-0.6, -0.17, 0.28], ring: [-0.45, 0.155, 0.11], pink: [-0.435, 0.045, 0.06], thumbAbd: -0.29 } }, L: { p: [-0.058, -0.047, -0.0772], f: [0.68, 0.034, -0.733], b: [-0.226, -0.941, -0.254], c: 'fore', k: { thumb: [-0.14, 0, 0], point: [-0.45, -0.37, -0.04], middle: [-0.54, -0.4, -0.04], ring: [-0.15, -0.17, -0.005], pink: [0, -0.14, -0.02], thumbAbd: 0.29 } } },
  skullmg:   { R: { p: [0.0415, -0.0185, 0.1347], f: [-0.212, -0.211, -0.954], b: [0.975, -0.111, -0.192], c: 'pistol', k: { thumb: [0.215, 0.4, -0.005], point: [-0.015, 0.005, 0.005], middle: [-0.075, 0.14, 0.155], ring: [0.135, 0.06, 0.045], pink: [0.45, 0.2, 0.02], thumbAbd: -0.26 } }, L: { p: [-0.0631, -0.0086, -0.172], f: [0.713, -0.067, -0.698], b: [-0.378, -0.875, -0.302], c: 'fore', k: { thumb: [0.015, 0, 0], point: [-0.3, -0.095, 0.04], middle: [-0.3, -0.155, 0.115], ring: [-0.06, -0.06, 0.03], pink: [0, -0.28, -0.25], thumbAbd: 0.155 } } },
  victoria:  { R: { p: [0.034, -0.0446, 0.1714], f: [0.017, 0.004, -1], b: [0.992, 0.122, 0.017], c: 'pistol', k: { thumb: [0.35, 0.28, 0.025], point: [0, -0.02, -0.02], middle: [-0.42, -0.03, 0], ring: [-0.12, -0.015, 0], pink: [0.21, -0.2, -0.005], thumbAbd: -0.32 } }, L: { p: [-0.0737, -0.0475, -0.1493], f: [0.589, -0.013, -0.808], b: [-0.372, -0.892, -0.257], c: 'fore', k: { thumb: [0.15, 0.19, 0.115], point: [-0.18, -0.4, -0.265], middle: [-0.3, -0.48, -0.195], ring: [-0.3, -0.4, -0.1], pink: [-0.15, -0.08, -0.095], thumbAbd: 0.35 } } },
  crossbow:  { R: { p: [0.0557, 0.0122, 0.1763], f: [-0.153, -0.27, -0.951], b: [0.984, 0.045, -0.171], c: 'pistol', k: { thumb: [-0.35, -0.35, -0.125], point: [0, -0.34, -0.205], middle: [-0.135, -0.14, -0.005], ring: [0.06, -0.2, -0.005], pink: [0.3, -0.125, -0.005], thumbAbd: 0 } }, L: { p: [-0.0647, -0.0029, -0.0987], f: [0.568, 0.037, -0.822], b: [-0.563, -0.712, -0.42], c: 'fore', k: { thumb: [0.215, -0.02, -0.005], point: [-0.27, 0.12, 0.09], middle: [0.015, 0.02, 0.005], ring: [0.3, 0, -0.03], pink: [0.465, 0.2, -0.01], thumbAbd: 0.2 } } },
  censer:    { R: { p: [0.0584, -0.0029, 0.1754], f: [-0.184, -0.172, -0.968], b: [0.977, 0.08, -0.2], c: 'pistol', k: { thumb: [-0.35, -0.35, -0.185], point: [-0.15, -0.28, -0.1], middle: [-0.03, -0.14, -0.005], ring: [0.12, -0.17, -0.14], pink: [0.36, 0.075, -0.045], thumbAbd: -0.2 } }, L: { p: [-0.0662, 0.0059, -0.1006], f: [0.634, -0.047, -0.772], b: [-0.517, -0.768, -0.378], c: 'fore', k: { thumb: [0.015, 0, 0], point: [0.075, 0.155, 0.035], middle: [0.135, 0, 0], ring: [0.3, 0.06, 0], pink: [0.51, 0.28, 0.16], thumbAbd: 0.32 } } },
  runecannon:{ R: { p: [0.0469, -0.0404, 0.092], f: [-0.129, 0.015, -0.992], b: [0.992, 0.014, -0.129], c: 'pistol', k: { thumb: [-0.305, 0, 0], point: [0.195, 0, 0], middle: [-0.03, -0.4, -0.19], ring: [-0.15, -0.28, -0.16], pink: [0, -0.4, -0.085], thumbAbd: -0.35 } } },
  // blades (melee/models.js space: grip at the origin, blade +Y, edge -Z)
  unburied:  { melee: true, R: { p: [0, 0, 0], f: [0, 0, -1], b: [0, 1, 0], c: 'seal', k: { thumb: [0, 0, 0], point: [0, 0, 0], middle: [0, 0, 0], ring: [0.2, 0.3, 0.1], pink: [0.2, 0.3, 0.1], thumbAbd: 0 } } },
  katana:    { melee: true, R: { p: [0.0333, 0.0229, 0.1213], f: [-0.031, 0.14, -0.99], b: [0.997, 0.071, -0.021], c: 'fist', k: { thumb: [0.155, 0.205, -0.005], point: [0.015, 0.275, 0.08], middle: [0.045, 0.14, 0.005], ring: [0.03, 0.2, 0.065], pink: [0.06, 0.17, 0.02], thumbAbd: -0.09 } } },
  waveblade: { melee: true, R: { p: [0.0432, 0.0085, 0.1108], f: [-0.069, 0.073, -0.995], b: [0.998, 0.005, -0.068], c: 'fist', k: { thumb: [0.23, 0.385, 0.01], point: [0.06, 0, 0], middle: [0.135, 0, 0], ring: [0.12, 0, 0], pink: [0.24, 0.045, 0], thumbAbd: -0.35 } } },
  daggers:   { melee: true, dual: true, R: { p: [0.0403, 0.0009, 0.1247], f: [-0.108, 0.026, -0.994], b: [0.987, -0.115, -0.111], c: 'fist', k: { thumb: [-0.35, -0.23, -0.08], point: [0.03, 0.03, -0.03], middle: [0.21, 0, -0.12], ring: [0.24, 0, -0.03], pink: [0.27, 0.075, -0.015], thumbAbd: 0.35 } } },
  twinkatana:{ melee: true, dual: true, R: { p: [0.0356, -0.0185, 0.1182], f: [-0.027, 0.113, -0.993], b: [0.999, 0.036, -0.023], c: 'fist', k: { thumb: [0.215, 0.385, 0.025], point: [-0.06, 0.215, 0.035], middle: [0.165, 0.125, 0.005], ring: [0.06, 0.17, 0.05], pink: [0.03, 0.125, 0.02], thumbAbd: -0.32 } } },
  organ:     { R: { p: [0.0285, -0.0456, 0.1652], f: [0.029, 0.041, -0.999], b: [0.998, 0.054, 0.031], c: 'pistol', k: { thumb: [0.23, 0.385, 0.01], point: [0.09, -0.02, -0.065], middle: [-0.21, -0.015, 0], ring: [-0.21, 0.08, 0.125], pink: [0.03, 0.06, 0.03], thumbAbd: -0.335 } }, L: { p: [-0.0628, -0.0102, -0.2577], f: [0.639, 0.015, -0.769], b: [-0.27, -0.932, -0.242], c: 'fore', k: { thumb: [0.35, -0.23, -0.155], point: [-0.36, -0.09, -0.03], middle: [-0.27, -0.22, -0.28], ring: [0, -0.28, -0.325], pink: [0.3, 0.03, -0.09], thumbAbd: 0.23 } } },
  maul:      { melee: true, R: { p: [0.0379, 0.0538, 0.1197], f: [-0.067, 0.036, -0.997], b: [0.994, 0.086, -0.064], c: 'fist', k: { thumb: [-0.23, -0.12, 0], point: [0.03, 0.305, 0.065], middle: [0.06, 0.2, 0.02], ring: [0.06, 0.2, 0.14], pink: [0.03, 0.08, 0.065], thumbAbd: -0.09 } }, L: { sh: [-0.32, -0.62, -0.02], p: [-0.1165, -0.1838, 0.0152], f: [0.911, -0.016, -0.412], b: [-0.41, 0.065, -0.91], c: 'fist', k: { thumb: [0.23, 0.4, -0.005], point: [0.24, 0.06, 0], middle: [0.21, 0, 0], ring: [0.165, 0, 0], pink: [0.21, 0.015, 0], thumbAbd: -0.35 } } },
  nocturne:  { melee: true, R: { p: [0.0276, 0.0774, 0.086], f: [-0.03, 0.048, -0.998], b: [0.999, 0.044, -0.028], c: 'fist', k: { thumb: [0.23, 0.4, -0.02], point: [0, 0.17, 0.11], middle: [0.225, 0.03, 0], ring: [0.06, 0.125, 0.035], pink: [0.09, 0.11, 0.065], thumbAbd: -0.35 } }, L: { sh: [-0.32, -0.62, -0.02], p: [-0.0946, -0.0193, 0.0099], f: [0.897, 0.137, -0.42], b: [-0.433, 0.077, -0.898], c: 'fist', k: { thumb: [0.215, 0.385, 0.025], point: [-0.195, 0.03, 0], middle: [0.15, -0.2, -0.005], ring: [0.12, -0.17, -0.14], pink: [0.15, -0.08, -0.155], thumbAbd: -0.32 } } },
  vesper:    { R: { p: [0.0307, -0.0242, 0.1694], f: [0.006, -0.053, -0.999], b: [0.997, 0.077, 0.002], c: 'pistol', k: { thumb: [-0.215, 0, 0], point: [-0.015, -0.005, -0.005], middle: [-0.36, -0.06, 0.09], ring: [-0.285, 0.06, 0.03], pink: [-0.15, 0, 0.015], thumbAbd: 0.26 } }, L: { p: [-0.0743, 0.0273, -0.1037], f: [0.784, -0.148, -0.603], b: [-0.251, -0.964, -0.09], c: 'fore', k: { thumb: [0.155, 0, 0], point: [-0.165, 0.015, 0], middle: [-0.15, -0.08, -0.02], ring: [0.15, -0.2, -0.125], pink: [0.15, -0.08, -0.155], thumbAbd: 0.075 } } },
  absolver:  { R: { p: [0.0191, -0.0384, 0.1684], f: [-0.012, 0.006, -1], b: [0.995, 0.095, -0.012], c: 'pistol', k: { thumb: [-0.35, -0.09, 0], point: [0.03, 0, 0], middle: [-0.15, -0.17, -0.005], ring: [-0.06, -0.12, 0], pink: [0.195, -0.2, -0.14], thumbAbd: 0.26 } }, L: { p: [-0.0945, -0.0146, -0.1172], f: [0.815, 0.052, -0.577], b: [-0.27, -0.847, -0.458], c: 'fore', k: { thumb: [-0.08, 0.01, -0.005], point: [0.045, 0, 0], middle: [0, -0.2, -0.005], ring: [0.15, -0.2, -0.125], pink: [0.42, 0.2, 0.095], thumbAbd: 0.045 } } },
  reaper:    { melee: true, R: { p: [0.0415, 0.0093, 0.1146], f: [-0.035, 0.112, -0.993], b: [0.999, 0.026, -0.032], c: 'fist', k: { thumb: [0.23, 0.385, 0.01], point: [-0.03, 0, 0], middle: [0, 0, 0], ring: [0.06, -0.045, 0], pink: [0.09, 0, -0.015], thumbAbd: -0.335 } }, L: { p: [-0.1097, -0.2032, 0.0559], f: [0.71, 0.018, -0.704], b: [-0.704, 0.037, -0.709], c: 'fist', k: { thumb: [0.23, 0.385, 0.01], point: [0.015, 0, 0], middle: [0.03, 0, 0], ring: [-0.045, 0, 0], pink: [0, -0.03, 0], thumbAbd: -0.35 } } },
  // v0.16 arsenal
  rail:      { R: { p: [0.0424, -0.0415, 0.1668], f: [-0.058, 0.074, -0.996], b: [0.998, 0.033, -0.056], c: 'pistol', k: { thumb: [0.215, 0.385, 0.025], point: [-0.15, -0.28, -0.265], middle: [-0.69, -0.02, -0.005], ring: [-0.39, 0, 0.165], pink: [-0.8, -0.41, 0.04], thumbAbd: -0.32 } }, L: { p: [-0.0637, -0.0681, -0.1614], f: [0.635, 0.037, -0.771], b: [-0.263, -0.929, -0.261], c: 'fore', k: { thumb: [0.32, -0.17, -0.125], point: [-0.24, -0.075, 0], middle: [-0.15, -0.2, -0.005], ring: [0.15, -0.08, -0.08], pink: [0.435, 0.065, -0.025], thumbAbd: 0.26 } } },
  beam:      { R: { p: [0.0312, -0.0447, 0.1669], f: [0.043, 0.207, -0.977], b: [0.982, 0.169, 0.079], c: 'pistol', k: { thumb: [0.09, -0.32, -0.305], point: [0, -0.34, 0.005], middle: [-0.24, -0.105, 0], ring: [-0.12, -0.045, 0], pink: [-0.36, -0.19, -0.04], thumbAbd: 0.23 } }, L: { p: [-0.0928, -0.1194, -0.1021], f: [0.643, -0.431, -0.633], b: [-0.683, -0.696, -0.22], c: 'fore', k: { thumb: [0.065, 0, 0], point: [-0.015, 0.17, 0.005], middle: [-0.15, 0.17, 0.02], ring: [0.15, 0, -0.015], pink: [0.3, 0, 0], thumbAbd: 0.5 } } },
  harpoon:   { R: { p: [0.044, -0.0382, 0.1729], f: [-0.051, 0.087, -0.995], b: [0.998, 0.046, -0.047], c: 'pistol', k: { thumb: [0, -0.23, -0.26], point: [-0.165, 0.175, 0.19], middle: [-0.48, -0.2, -0.005], ring: [-0.45, -0.14, -0.005], pink: [-0.285, -0.215, -0.095], thumbAbd: 0.35 } }, L: { p: [-0.0864, -0.0167, -0.152], f: [0.764, -0.066, -0.641], b: [-0.38, -0.849, -0.366], c: 'fore', k: { thumb: [0.185, 0, 0], point: [-0.285, -0.03, 0], middle: [-0.3, -0.08, -0.005], ring: [0, -0.17, -0.02], pink: [0.15, -0.2, -0.125], thumbAbd: 0.075 } } },
  flail:     { melee: true, R: { p: [0.035, 0.02, 0.1115], f: [0.017, 0.165, -0.986], b: [0.996, 0.086, 0.032], c: 'fist', k: { thumb: [0.215, 0.385, 0.025], point: [-0.36, -0.03, 0], middle: [-0.27, -0.075, 0], ring: [-0.255, -0.03, 0], pink: [-0.615, 0.23, 0.05], thumbAbd: -0.32 } } },
  chakram:   { melee: true, dual: true, R: { p: [0.0444, -0.0145, 0.0967], f: [-0.109, -0.02, -0.994], b: [0.991, 0.079, -0.11], c: 'fist', k: { thumb: [0.29, 0.34, 0.01], point: [0.015, -0.03, 0], middle: [0.075, -0.08, -0.02], ring: [-0.06, -0.03, 0], pink: [-0.03, -0.05, -0.005], thumbAbd: -0.335 } } },
  carillon:  { R: { p: [0.0369, -0.0249, 0.1678], f: [-0.021, -0.104, -0.994], b: [1, 0.018, -0.023], c: 'pistol', k: { thumb: [-0.12, -0.35, -0.005], point: [0.03, 0.14, 0.02], middle: [-0.375, -0.2, -0.005], ring: [-0.3, -0.08, -0.005], pink: [-0.045, -0.17, -0.17], thumbAbd: 0.35 } } },
  hexnail:   { R: { p: [0.0386, -0.035, 0.1489], f: [-0.017, 0.001, -1], b: [0.986, 0.163, -0.016], c: 'pistol', k: { thumb: [0.35, 0.28, 0.04], point: [0.09, 0.03, 0], middle: [-0.15, -0.2, -0.035], ring: [-0.285, -0.2, -0.005], pink: [0.015, -0.075, 0], thumbAbd: -0.35 } } },
  cinder:    { R: { p: [0.0538, -0.0124, 0.1816], f: [-0.138, -0.129, -0.982], b: [0.99, 0.007, -0.14], c: 'pistol', k: { thumb: [-0.26, 0, 0], point: [-0.27, 0.2, 0.02], middle: [-0.06, 0.045, 0], ring: [-0.18, 0.015, 0], pink: [0.165, 0.2, 0.005], thumbAbd: -0.35 } }, L: { on: 'slide', p: [-0.0598, -0.0464, -0.1682], f: [0.632, 0.106, -0.768], b: [-0.211, -0.93, -0.302], c: 'fore', k: { thumb: [0.32, 0, 0], point: [-0.45, -0.06, 0.09], middle: [-0.18, -0.2, -0.14], ring: [0.12, -0.2, -0.155], pink: [0.33, -0.015, -0.045], thumbAbd: 0.06 } } },
  midwife:   { R: { p: [0.0343, -0.0317, 0.1733], f: [0.002, -0.069, -0.998], b: [1, 0.006, 0.001], c: 'pistol', k: { thumb: [-0.2, -0.105, 0], point: [0.15, -0.2, -0.125], middle: [-0.21, -0.17, -0.02], ring: [-0.165, -0.075, 0], pink: [-0.12, -0.08, -0.065], thumbAbd: 0.35 } }, L: { p: [-0.0328, -0.0633, -0.1251], f: [0.026, -0.025, -0.999], b: [-0.999, 0.029, -0.027], c: 'fist', k: { thumb: [0.23, 0.4, -0.02], point: [-0.105, 0.14, 0.05], middle: [-0.045, 0.17, 0.005], ring: [-0.12, 0.185, 0.14], pink: [-0.12, 0.11, 0.035], thumbAbd: -0.35 } } },
  sunday:    { R: { p: [0.0462, -0.0523, 0.1692], f: [-0.081, 0.033, -0.996], b: [0.995, 0.064, -0.079], c: 'pistol', k: { thumb: [0.215, 0.4, -0.005], point: [0.03, -0.185, -0.02], middle: [-0.255, -0.185, -0.005], ring: [-0.135, -0.14, -0.005], pink: [0.03, -0.2, -0.005], thumbAbd: -0.335 } }, L: { p: [-0.0396, -0.0407, -0.1563], f: [0.017, -0.226, -0.974], b: [-0.999, -0.05, -0.005], c: 'fist', k: { thumb: [0.23, 0.385, 0.01], point: [-0.24, -0.185, -0.005], middle: [-0.09, -0.2, -0.005], ring: [-0.225, -0.2, -0.005], pink: [0.06, -0.28, -0.13], thumbAbd: -0.335 } } },
  widow:     { R: { p: [0.033, -0.0354, 0.1701], f: [0.051, 0.003, -0.999], b: [0.988, 0.146, 0.051], c: 'pistol', k: { thumb: [-0.09, -0.275, -0.29], point: [0, 0.09, 0], middle: [-0.39, -0.215, -0.05], ring: [-0.03, -0.355, -0.07], pink: [0.15, -0.4, -0.22], thumbAbd: 0.35 } }, L: { p: [-0.0646, -0.017, -0.1521], f: [0.637, 0.133, -0.759], b: [-0.192, -0.927, -0.323], c: 'fore', k: { thumb: [0.29, 0, 0], point: [-0.45, -0.505, 0.005], middle: [-0.6, -0.48, 0], ring: [-0.27, -0.28, -0.16], pink: [-0.225, -0.12, -0.03], thumbAbd: 0.09 } } },
  locust:    { R: { p: [0.0484, -0.0258, 0.1683], f: [-0.057, -0.012, -0.998], b: [0.959, 0.276, -0.058], c: 'pistol', k: { thumb: [-0.135, -0.17, -0.005], point: [-0.15, -0.08, -0.005], middle: [-0.255, -0.32, -0.005], ring: [-0.21, -0.4, -0.055], pink: [-0.675, -0.145, -0.01], thumbAbd: 0.35 } }, L: { p: [-0.0439, -0.0377, -0.0656], f: [0.09, -0.094, -0.992], b: [-0.994, 0.06, -0.096], c: 'fist', k: { thumb: [0.23, 0.4, -0.02], point: [-0.345, 0.125, 0.005], middle: [-0.03, 0.015, 0], ring: [-0.12, 0, 0.015], pink: [-0.015, -0.065, -0.065], thumbAbd: -0.335 } } },
  butcher:   { R: { p: [0.0452, -0.0338, 0.1934], f: [-0.136, 0.019, -0.99], b: [0.984, -0.117, -0.138], c: 'pistol', k: { thumb: [0.2, 0.4, -0.005], point: [-0.3, -0.08, -0.02], middle: [0.24, -0.125, -0.005], ring: [0.3, -0.2, -0.05], pink: [0.495, 0.135, -0.015], thumbAbd: -0.29 } }, L: { p: [-0.0805, -0.0257, -0.1717], f: [0.844, 0.025, -0.536], b: [-0.09, -0.978, -0.187], c: 'fore', k: { thumb: [0.275, 0, 0], point: [0.045, -0.03, 0], middle: [0, -0.2, -0.005], ring: [0.15, -0.2, -0.11], pink: [0.15, -0.185, -0.035], thumbAbd: 0.12 } } },
  martyr:    { R: { p: [0.032, 0.0214, 0.1882], f: [0.02, -0.294, -0.956], b: [0.997, 0.075, -0.003], c: 'pistol', k: { thumb: [0.09, -0.2, -0.17], point: [-0.015, 0, 0], middle: [0.27, 0, 0], ring: [0.285, 0, 0], pink: [0.72, 0.14, 0.005], thumbAbd: 0.075 } }, L: { p: [-0.071, -0.016, -0.042], f: [0.758, 0.122, -0.641], b: [-0.048, -0.969, -0.241], c: 'fore', k: { thumb: [0.245, 0, 0], point: [0.105, 0.075, 0], middle: [0.21, 0.2, 0.005], ring: [0.18, 0.075, 0], pink: [0.105, 0.03, 0], thumbAbd: 0.12 } } },
  pallbearer:{ R: { p: [0.0199, -0.0377, 0.1786], f: [0.095, 0.029, -0.995], b: [0.988, 0.122, 0.098], c: 'pistol', k: { thumb: [-0.08, 0, 0], point: [0, -0.05, -0.005], middle: [0, 0.045, 0], ring: [0.03, 0.03, 0], pink: [0.015, 0.015, 0], thumbAbd: 0 } }, L: { p: [-0.0636, -0.0432, -0.0847], f: [0.644, 0.076, -0.761], b: [-0.288, -0.898, -0.333], c: 'fore', k: { thumb: [-0.06, -0.08, -0.05], point: [-0.585, -0.2, -0.05], middle: [-0.57, -0.295, 0.005], ring: [-0.12, -0.2, -0.005], pink: [0.18, -0.2, -0.035], thumbAbd: 0.245 } } },
  digger:    { R: { p: [0.0574, -0.0387, 0.1652], f: [-0.127, 0.042, -0.991], b: [0.987, 0.104, -0.122], c: 'pistol', k: { thumb: [0.215, 0.385, 0.025], point: [-0.09, 0.03, 0], middle: [-0.57, -0.4, 0.005], ring: [-0.615, -0.495, 0], pink: [-0.6, -0.415, -0.22], thumbAbd: -0.32 } }, L: { p: [-0.0826, -0.1297, -0.104], f: [0.753, -0.016, -0.658], b: [-0.387, -0.82, -0.422], c: 'fore', k: { thumb: [0.215, 0.12, 0], point: [-0.3, -0.2, -0.08], middle: [-0.3, -0.4, -0.025], ring: [0, -0.4, -0.265], pink: [0, -0.2, -0.17], thumbAbd: 0.015 } } },
  autodafe:  { R: { p: [0.0527, -0.0475, 0.1584], f: [-0.141, 0.051, -0.989], b: [0.989, 0.052, -0.138], c: 'pistol', k: { thumb: [0.23, 0.4, -0.02], point: [-0.09, 0.2, 0.005], middle: [-0.435, -0.2, -0.005], ring: [-0.33, -0.2, 0.01], pink: [-0.18, -0.2, -0.185], thumbAbd: -0.35 } }, L: { p: [-0.0671, -0.031, -0.1174], f: [0.765, 0.041, -0.643], b: [-0.118, -0.972, -0.202], c: 'fore', k: { thumb: [0, 0, 0], point: [-0.42, 0, 0.105], middle: [-0.225, 0.005, 0.005], ring: [0.18, 0.12, 0], pink: [0.27, 0.045, 0], thumbAbd: 0.015 } } },
  stormcrow: { R: { p: [0.0643, -0.0586, 0.1767], f: [-0.103, -0.039, -0.994], b: [0.968, 0.225, -0.109], c: 'pistol', k: { thumb: [0.485, 0.145, 0.04], point: [0.15, 0, 0], middle: [-0.6, -0.4, -0.085], ring: [-0.66, -0.48, -0.03], pink: [-0.225, -0.2, -0.005], thumbAbd: -0.335 } }, L: { p: [-0.0901, -0.0301, -0.1433], f: [0.802, 0.057, -0.595], b: [-0.16, -0.939, -0.305], c: 'fore', k: { thumb: [0.12, -0.03, 0], point: [-0.45, -0.4, -0.04], middle: [-0.6, -0.37, 0.005], ring: [-0.3, -0.2, -0.005], pink: [-0.09, -0.08, 0.01], thumbAbd: 0.06 } } },
  doomsday:  { R: { p: [0.0618, -0.048, 0.1746], f: [-0.038, 0.065, -0.997], b: [0.954, 0.299, -0.017], c: 'pistol', k: { thumb: [0.425, 0.13, -0.005], point: [-0.15, -0.05, -0.02], middle: [-0.21, -0.06, 0], ring: [-0.18, -0.03, 0], pink: [-0.21, 0.03, 0.015], thumbAbd: -0.17 } }, L: { p: [-0.0677, -0.0605, -0.0624], f: [0.495, 0.015, -0.869], b: [-0.284, -0.942, -0.178], c: 'fore', k: { thumb: [0.26, 0.105, 0], point: [-0.3, -0.08, -0.14], middle: [-0.6, -0.08, -0.095], ring: [-0.33, -0.2, -0.14], pink: [0.03, 0.03, -0.045], thumbAbd: 0.59 } } },
};

// What the hand that commands the flying sword can say: per finger the pose it starts from and the curls on top. (melee/flying.js names them, every joint eases over.)
const all = (c, k) => Object.fromEntries(FINGERS.map((f) => [f, [c, k[f] ?? k.rest ?? [0, 0, 0]]])), SHUT = [0.2, 0.3, 0.1];
export const SIGNS = {
seal: { ...all('seal', {}), point: ['seal', [-0.03, 0.04, 0.03]], middle: ['seal', [0.05, 0.10, 0.06]], ring: ['seal', SHUT], pink: ['seal', [0.08, 0.16, 0.06]] },   // the sword fingers: one a little before the other, the little one not quite shut
  one: { ...all('fist', { rest: [0.1, 0.15, 0] }), point: ['open', [0.05, 0.08, 0.05]] },                         // one finger, stirring
  palm: all('open', { thumb: [0.05, 0.06, 0], point: [-0.08, 0.02, 0.02], middle: [-0.02, 0.07, 0.04], ring: [0.05, 0.13, 0.07], pink: [0.02, 0.10, 0.06] }),                                                              // pushed away with the whole hand
  claw: all('open', { thumb: [0.15, 0.25, 0.2], point: [0.14, 0.66, 0.48], middle: [0.26, 0.80, 0.55], ring: [0.36, 0.88, 0.58], pink: [0.34, 0.80, 0.55] }),                                      // torn out of the ground
  loose: all('open', { thumb: [0.1, 0.1, 0], point: [0.12, 0.22, 0.12], middle: [0.22, 0.32, 0.16], ring: [0.32, 0.42, 0.2], pink: [0.38, 0.46, 0.22] }),
  bloom: { ...all('open', { point: [0.26, 0.40, 0.18], middle: [0.18, 0.26, 0.12], ring: [0.05, 0.15, 0.08], pink: [-0.12, 0.04, 0.03] }), thumb: ['open', [0.22, 0.20, 0.10]] },   // opening from the little finger, like a dancer's
  orchid: { ...all('open', { point: [0.02, 0.12, 0.06], ring: [0.10, 0.20, 0.10], pink: [-0.08, 0.08, 0.05] }), thumb: ['fist', [0, 0, 0]], middle: ['fist', [0.25, -0.1, -0.1]] },
  snap: { ...all('fist', { rest: [-0.05, 0, 0] }), point: ['fist', [-0.25, -0.3, -0.2]], middle: ['fist', [0.1, -0.25, -0.2]] },
  fist: all('fist', { rest: [0.15, 0.2, 0.05] }),
};
const signQ = {};
function signOf(name, side) { return (signQ[name + side] ??= (() => { const o = {}; for (const f of FINGERS) fingerQuats(SIGNS[name][f][0], { [f]: SIGNS[name][f][1] }, side, o, f); return o; })()); }

const GHOST = { p: [-0.06, -0.3, 0.05], f: [0.62, 0.42, -0.66], b: [-0.6, -0.7, -0.38], c: 'fist' };
let TPL = null;
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
// hinge axes in the right hand's bind-aligned bone frames (fingers -X, back +Y, thumb +Z)
const HINGE = new THREE.Vector3(0, 0, 1), THUMB = [new THREE.Vector3(0, -1, 0), new THREE.Vector3(0.4, -0.88, -0.2).normalize(), new THREE.Vector3(0.45, -0.85, -0.25).normalize()];
const SLACK = 0.28, BEND = 1.12, TURN = 0.6, PALM = 0.11;   // rad; wrist to the middle of the closed fist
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
// the arms as they came, before anybody posed or dressed them: what the severed ones (handDoll.js) are made of
let RAW = null; function keep(scene) { const parts = {}; let one = null; scene.traverse((o) => { if (o.isSkinnedMesh) { parts[o.material.name] = { g: o.geometry, m: o.material }; one ??= o; } }); const top = new THREE.Group(); for (const b of one.skeleton.bones) if (!b.parent?.isBone) top.add(b.clone(true)); RAW = { parts, order: one.skeleton.bones.map((b) => b.name), inverse: one.skeleton.boneInverses, bind: one.bindMatrix.clone(), bones: top }; }
export const pristine = () => RAW;
/** Start parsing the arms GLB (inlined asset); `onReady` fires once. */
export function loadArms(onReady) {
  if (typeof document === 'undefined' || TPL) return;
  assetBuffer(armsGlb).then((buf) => gltfLoader().parse(buf, '', (gltf) => {
    TPL = gltf; keep(gltf.scene); onReady?.();
  }, (e) => console.warn('arms glb', e))).catch((e) => console.warn('arms glb', e));
}

/** Arms rig instance for the viewmodel scene. `attach(cur, id)` binds sockets of a viewmodel; `update()` poses. */
export function makeArms(scene, env) {
  let rig = null, bones = null, rest = null, sockets = { R: null, L: null };
  let coat = null; const coats = [];   // the hunter's coat (progression/wardrobe.js) on his own sleeves
  let dress = null, hand = null;   // the skin of the hands (handFx.js), null: the dead man's own
  const meshes = [], squeeze = { R: 0, L: 0 };
  const root = new THREE.Group(); root.rotation.y = Math.PI; root.scale.setScalar(ARM_SCALE.gun); scene.add(root);
  root.visible = false;

  const ICHOR = { value: 0.35 };   // how brightly the cracks burn, 0..1
  function ichor(m) {
    m.onBeforeCompile = (sh) => { sh.uniforms.uIchor = ICHOR; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uIchor;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(0.62, 0.22, 0.03) * smoothstep(0.35, 0.95, texture2D(metalnessMap, vMetalnessMapUv).b) * uIchor;'); };
    m.customProgramCacheKey = () => 'ichor';
  }

  function build() {
    if (rig || !TPL) return;
    rig = TPL.scene; root.add(rig);
    const LOOK = {
      // the dead hands (every weapon): black to the knuckles, golden blood in the cracks
      bare: { roughness: 1, metalness: 1, envMapIntensity: 0.9 },
      bare_claw: { roughness: 0.24, clearcoat: 0.6, clearcoatRoughness: 0.2, envMapIntensity: 1.1 },
      bare_gold: { roughness: 0.32, metalness: 1, envMapIntensity: 2.2 },
      bare_wrap: { roughness: 1, color: new THREE.Color(0x8a5a52), side: THREE.DoubleSide, envMapIntensity: 0.6 },
      bare_sleeve: { roughness: 1, side: THREE.DoubleSide, envMapIntensity: 0.9 },
      sleeve: { roughness: 1.0, clearcoat: 0.35, clearcoatRoughness: 0.35, envMapIntensity: 0.9 },
      gold: { roughness: 0.3, metalness: 1, envMapIntensity: 2.6 },
    };
    rig.traverse((o) => {
      if (!o.isSkinnedMesh) return;
      meshes.push(o); o.frustumCulled = false; o.userData.home = o.parent;
      const m = o.material, L = LOOK[m.name] ?? {};
      o.material = new THREE.MeshPhysicalMaterial({ name: m.name, map: m.map, normalMap: m.normalMap, color: m.color, metalness: 0, roughnessMap: m.roughnessMap, envMap: env, ...L }); if (m.name === 'bare') { o.material.metalnessMap = m.metalnessMap; ichor(o.material); } if (/sleeve/.test(m.name)) { const f = coatable(o.material, false); coats.push(f); f(coat); }
      for (const t of [o.material.map, o.material.normalMap]) if (t) t.anisotropy = 4;
    });
    bones = {};
    meshes[0].skeleton.bones.forEach((b) => { bones[b.name] = b; });
    rest = new Map(meshes[0].skeleton.bones.map((b) => [b, { q: b.quaternion.clone(), p: b.position.clone() }]));
    const part = Object.fromEntries(meshes.map((o) => [o.material.name, o])); if (part.bare && part.bare_claw && part.bare_gold && part.bare_wrap) { dress = makeHandWear(part, env); dress.put(hand); }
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
      // and past a comfortable bend of the wrist the fist rolls round the haft: the steel stays, the hand does not break
      _v.copy(fa).negate().applyQuaternion(_q.copy(qW).invert()); const bend = Math.atan2(_v.y, s === 'R' ? -_v.x : _v.x), over = Math.sign(bend) * Math.min(TURN, Math.max(0, Math.abs(bend) - BEND));
      if (over) { _v.set(s === 'R' ? -PALM : PALM, 0, 0).applyQuaternion(qW); T.add(_v); tq.setFromAxisAngle(ax.set(0, 0, 1).applyQuaternion(qW), (s === 'R' ? -1 : 1) * over); qW.premultiply(tq); T.sub(_v.applyQuaternion(tq)); }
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
    const fq = sock.userData.fq, sq = squeeze[s], say = sock.userData.sign;
    if (sock.userData.regrip) { sock.userData.regrip = false; fingerQuats(sock.userData.c, sock.userData.k, s, fq); if (sock.userData.fv) for (const f of sock.userData.fv) for (const v of f) v.set(0, 0, 0); }
    if (say && (SIGNS[say] || say === 'grip')) { const to = say === 'grip' ? sock.userData.hold ??= fingerQuats(sock.userData.c, sock.userData.k, s) : signOf(say, s), qk = sock.userData.rate ?? 1, fv = sock.userData.fv ??= FINGERS.map(() => [0, 1, 2].map(() => new THREE.Vector3())); FINGERS.forEach((fn, i) => { for (let j = 0; j < 3; j++) if (fresh) fq[fn][j].copy(to[fn][j]); else turn(fq[fn][j], to[fn][j], fv[i][j], (20 - 2.3 * i - 2.0 * j) * qk, dt); }); }   // a wave from the forefinger to the little one and from the knuckle to the claw   // the little finger is always the last to arrive
    const soft = sock.userData.soft ??= {}; if (say) for (const fn of FINGERS) { const to = SIGNS[say]?.[fn][0] !== 'open' ? 0.35 : 1; soft[fn] = soft[fn] === undefined || fresh ? to : soft[fn] + (to - soft[fn]) * (1 - Math.exp(-dt * 7)); }   // a folded finger ripples less
    for (const fn of FINGERS) for (let j = 0; j < 3; j++) {
      const b = bones[`${s}_${fn}${j + 1}`]; b.quaternion.copy(fq[fn][j]);
      const al = sock.userData.alive; if (al && fn !== 'thumb') b.quaternion.multiply(_q.setFromAxisAngle(HINGE, (s === 'R' ? 1 : -1) * al * (say ? soft[fn] : 1) * (0.055 + 0.02 * j) * Math.sin(sock.userData.clock * 1.35 - 0.62 * FINGERS.indexOf(fn) - 0.45 * j)));   // never quite still
      const op = sock.userData.open; if (op && sock.userData.spin) {      // whirling round the trigger finger: that one stays, the rest let go, the thumb lifts
        if (fn === 'thumb') b.quaternion.multiply(_q.setFromAxisAngle(s === 'R' ? THUMB[j] : THUMB_L[j], -op * [0.55, 0.45, 0.3][j])); else if (fn !== 'point') b.quaternion.multiply(_q.setFromAxisAngle(HINGE, (s === 'R' ? -1 : 1) * op * [0.95, 1.0, 0.5][j]));
      } else if (op && fn !== 'thumb') b.quaternion.multiply(_q.setFromAxisAngle(HINGE, (s === 'R' ? -1 : 1) * op * [0.55, 0.8, 0.4][j]));   // thrown weapon: the fist opens
      if (sq && fn === 'point' && j > 0) b.quaternion.multiply(_q.setFromAxisAngle(HINGE, (s === 'R' ? 1 : -1) * sq * 0.22));
      const h = bones[`${s}_${fn}${j + 1}h`]; h.quaternion.identity().slerp(b.quaternion, 0.5); h.scale.setScalar(1 / Math.max(0.8, Math.cos(Math.acos(Math.min(1, Math.abs(b.quaternion.w))) / 2)));   // the joint itself: half the turn, and as thick as before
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
          else if (cur.offHand) { cur.armSockets.L = makeSocket(cur.offHand, MIRROR(G.R), 'L', true); cur.armSockets.L.userData.ghost = true; }   // a hand of its own, there only when it is called
          else if (G.L) cur.armSockets.L = makeSocket(b0.obj, sc(G.L, k0), 'L', true), cur.armSockets.L.userData.off = true;
        } else if (G.dual && cur.hands) {
          // hands[0] = the right-hand gun (side 1 is placed at -x... see buildViewmodel): pick by screen side
          if (cur.whirl) for (const w of cur.whirl) if (w) { w.o.position.copy(w.p0); w.o.quaternion.identity(); }      // the arms may arrive while the pair is in the air: a grip is measured in the palm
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
    /** Glow of the golden blood on the bare hands, 0..1. */
    set ichor(v) { ICHOR.value = v; },
    set spread(v) { spread = v; },
    get ready() { return !!TPL; }, /** Is this hand there at all? */ has(s) { return !!sockets[s] && sockets[s].userData.show !== false; }, get shown() { return root.visible && !!sockets.R; },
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
    hands(id) { hand = id ?? null; dress?.put(hand); },
    squeeze,   // 0..1 trigger pull per hand
    set visible(v) { root.visible = v && !!(sockets.R || sockets.L); },
    root,
    get _dbg() { return { bones, rest, meshes, FINGERS }; },   // tools/arms-solve.js
  };
}
