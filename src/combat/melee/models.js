// Blade viewmodels (Blade style II): katana, twin fangs, gemini edge, wave blade, gravemaul, soul reaper, Nocturne.
// Model space: grip at the origin (the hand), blade along +Y, edge toward -Z, flats facing ±X. Each blade is merged
// per material (4-7 draw calls). Relief work (vines, bands, studs, collars) is real geometry, never painted neon.
import * as THREE from 'three';
import { clone as skinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { makeFlyer, ECHOES } from './flying.js';
import { echoGeometry, echoMaterial } from './swarm.js';
import { glbTemplate } from '../vmGlb.js';
import { bladeGeo, lathe, olathe, slab, plate, ellipse, box, tube, taper, torus, gem, studs, vine, add, marker, mergeByMaterial, mm } from './geo.js';

export const MELEE_IDS = ['unburied', 'katana', 'daggers', 'twinkatana', 'waveblade', 'maul', 'nocturne', 'flail', 'chakram', 'reaper'];

// ---- shared parts
function ricassoBands(m, y, w, d, matName = 'gold') { add(m, box(w, d, y, y + 0.006, 0.0015), matName); }
function wrapGrip(m, y0, y1, r, matName, sx = 0.82) {
  const g = olathe([[r * 0.92, y0], [r, y0 + 0.01], [r * 0.96, (y0 + y1) / 2], [r, y1 - 0.01], [r * 0.94, y1]], sx, 1, 18);
  return add(m, g, matName);
}
function collar(m, y, r, h, matName = 'gold', sx = 0.86) {
  add(m, olathe([[r * 0.9, y - h / 2], [r, y - h * 0.3], [r * 1.04, y], [r, y + h * 0.3], [r * 0.9, y + h / 2]], sx, 1, 20), matName);
}

// ---------------------------------------------------------------- Katana "Hollow Moon" (T0)
// black mirror blade with a chrome hamon bevel, gold habaki, openwork tsuba with gold rim, black ito over crimson.
function katanaParts(m, o = {}) {
  const L = o.L ?? 0.66, flat = o.flat ?? 0x121218, wrap = o.wrap ?? 'wrapBlack';
  add(m, bladeGeo({ L, y0: 0.045, N: 48, tip: 0.88, bevel: 0.34, flat, edgeCol: o.edgeCol ?? 0xf4f6fb, spine: o.spine ?? 0x2a2a34,
    w: (t) => 0.03 - 0.008 * t, th: (t) => 0.0042 - 0.0016 * t, curve: (t) => 0.03 * t * t }), 'blade');
  // gold relief: horimono vine near the habaki on both flats
  for (const s of [-1, 1]) add(m, vine(0.07, 0.2, 0.004, 0.004, s, 0.0042, 0.0011, 2), 'gold');
  // habaki
  add(m, slab([[0.018, 0.012], [0.018, 0.05], [-0.015, 0.05], [-0.015, 0.012]], 0.012, 0.002), 'gold');
  // seppa + tsuba (rounded square, crescent openwork) + gold rim
  for (const y of [0.004, 0.034]) add(m, plate(ellipse(0.019, 0.027, 20), y, y + 0.004, 0.001), 'gold');
  const holes = [];
  for (const s of [-1, 1]) { holes.push(ellipse(0.006, 0.011, 12).map(([x, z]) => [x + s * 0.025, z])); holes.push(ellipse(0.004, 0.004, 8).map(([x, z]) => [x + s * 0.014, z + 0.028])); }
  add(m, plate(ellipse(0.042, 0.048, 32, 3.2), 0.008, 0.032, 0.003, holes), o.tsuba ?? 'blackSteel');
  add(m, plate(ellipse(0.044, 0.05, 32, 3.2), 0.012, 0.028, 0.0015, [ellipse(0.04, 0.046, 32, 3.2)]), 'gold');
  // tsuka: fuchi, wrap, menuki, kashira, sageo knot
  collar(m, -0.002, 0.017, 0.012, 'blackSteel');
  wrapGrip(m, -0.235, -0.008, 0.0165, wrap);
  for (const s of [-1, 1]) { const mn = add(m, new THREE.SphereGeometry(0.0075, 12, 8), 'gold', s * 0.0128, -0.12 + s * 0.022, 0); mn.scale.set(0.35, 1.9, 0.75); }
  add(m, olathe([[0.0168, -0.258], [0.0172, -0.248], [0.017, -0.236], [0.0, -0.262]].sort((a, b) => a[1] - b[1]), 0.86, 1, 18), 'blackSteel');
  add(m, olathe([[0.0001, -0.264], [0.012, -0.262], [0.0172, -0.254], [0.0174, -0.236]], 0.86, 1, 18), 'gold');
  add(m, torus(0.006, 0.0022, 6, 14), 'crimson', 0, -0.268, 0).rotation.x = Math.PI / 2;
  add(m, tube([[0, -0.268, 0.004], [0.004, -0.29, 0.012], [-0.002, -0.32, 0.02]], 0.0022, 10, 5), 'crimson');
  return { tip: marker(m, 0, 0.045 + L, 0.03 - 0.004), base: marker(m, 0, 0.12, 0.0) };
}
function buildKatana() {
  const m = new THREE.Group(); const r = katanaParts(m);
  return { hands: [{ model: m, ...r }] };
}

// ---------------------------------------------------------------- Twin Fangs (T1): a pair of noir parrying daggers
function fang(m, side) {
  const L = 0.27;
  // broad leaf blade, double edged, crimson-lacquered fuller inlay recessed in the flats
  add(m, bladeGeo({ L, y0: 0.03, N: 30, tip: 0.72, bevel: 0.2, double: true, flat: 0x101016, edgeCol: 0xf2f4fa,
    w: (t) => 0.034 * (1 - 0.35 * t) + 0.01 * Math.sin(t * Math.PI) , th: (t) => 0.0048 - 0.0018 * t }), 'blade');
  for (const s of [-1, 1]) {
    add(m, taper([[s * 0.0044, 0.045, 0], [s * 0.0038, 0.15, 0], [s * 0.003, 0.22, 0]], 0.0024, 0.0006, 16, 5), 'crimson');
    add(m, vine(0.04, 0.12, 0, 0.006, s, 0.0045, 0.001, 1.5), 'gold');
  }
  // forward-swept quillons (S-shaped), gold, with a central block and a crimson cabochon
  add(m, tube([[0, 0.02, 0], [0.03, 0.026, -0.006], [0.05, 0.04, -0.016], [0.056, 0.058, -0.012]], 0.0045, 20, 7), 'gold');
  add(m, tube([[0, 0.02, 0], [-0.03, 0.014, 0.006], [-0.046, 0.0, 0.016], [-0.05, -0.016, 0.012]], 0.0045, 20, 7), 'gold');
  add(m, new THREE.SphereGeometry(0.0065, 10, 8), 'gold', 0.056, 0.06, -0.012); add(m, new THREE.SphereGeometry(0.0065, 10, 8), 'gold', -0.05, -0.018, 0.012);
  add(m, box(0.022, 0.016, 0.008, 0.032, 0.004), 'blackSteel');
  for (const s of [-1, 1]) add(m, gem(0.0045, 1.2), 'glowRed', s * 0.009, 0.02, 0).scale.set(0.5, 1, 1);
  // leather-wrapped grip, gold rings, ring pommel (thumb ring)
  wrapGrip(m, -0.1, 0.006, 0.0135, 'leather', 0.9);
  for (const y of [-0.004, -0.05, -0.098]) collar(m, y, 0.0145, 0.006, 'gold', 0.9);
  add(m, torus(0.016, 0.0042, 10, 24), 'blackSteel', 0, -0.122, 0).rotation.y = Math.PI / 2;
  add(m, torus(0.016, 0.0016, 6, 24), 'gold', 0.0042, -0.122, 0).rotation.y = Math.PI / 2;
  void side;
  return { tip: marker(m, 0, 0.03 + L, 0), base: marker(m, 0, 0.07, 0) };
}
function buildDaggers() {
  const hands = [];
  for (const side of [1, -1]) { const m = new THREE.Group(); hands.push({ model: m, ...fang(m, side) }); }
  return { hands };
}

// ---------------------------------------------------------------- Gemini Edge (T2): wakizashi pair — white moon (right), black sun (left)
function buildTwinKatana() {
  const a = new THREE.Group(), b = new THREE.Group();
  const ra = katanaParts(a, { L: 0.5, flat: 0x9aa0ac, edgeCol: 0xffffff, spine: 0x50545e, wrap: 'wrapRed', tsuba: 'gold' });
  const rb = katanaParts(b, { L: 0.5, flat: 0x0e0e12, edgeCol: 0xffd890, spine: 0x2a2224, wrap: 'wrapBlack' });
  return { hands: [{ model: a, ...ra }, { model: b, ...rb }] };
}

// ---------------------------------------------------------------- Wave Blade (T2): blued tide-sword, wave edge, brass wings, ice core
function buildWaveblade() {
  const m = new THREE.Group(), L = 0.74;
  add(m, bladeGeo({ L, y0: 0.06, N: 80, tip: 0.86, bevel: 0.3, flat: 0x1c2a4a, edgeCol: 0xe8f4ff, spine: 0x2c3a5c,
    w: (t) => 0.058 - 0.018 * t, th: (t) => 0.0052 - 0.0018 * t, curve: (t) => 0.03 * t * t,
    edgeWave: (t) => 0.0045 * Math.sin(t * Math.PI * 2 * 6.5) * Math.min(1, t * 6) }), 'blade');
  for (const s of [-1, 1]) {   // recessed ice core channel (deep-set glow) framed by chrome rails
    add(m, taper([[s * 0.0053, 0.08, 0.012], [s * 0.0048, 0.36, 0.016], [s * 0.004, 0.6, 0.026]], 0.0018, 0.0007, 24, 5), 'glowIce');
    add(m, vine(0.075, 0.3, 0.004, 0.007, s, 0.0055, 0.0012, 2.5), 'oldGold');
  }
  // winged guard: profile slabs (u toward the edge is +)
  add(m, slab([[0.03, 0.0], [0.05, 0.03], ['q', 0.08, 0.05, 0.11, 0.11], [0.06, 0.07], ['q', 0.03, 0.06, 0.0, 0.07], ['q', -0.03, 0.06, -0.06, 0.07], [-0.1, 0.1], ['q', -0.07, 0.05, -0.04, 0.03], [-0.03, 0.0]], 0.024, 0.005, null, 3, 10), 'oldGold');
  add(m, box(0.03, 0.07, 0.0, 0.06, 0.006), 'blued');
  for (const s of [-1, 1]) add(m, gem(0.01, 1.3), 'glowIce', s * 0.016, 0.032, 0).scale.set(0.45, 1, 1);
  wrapGrip(m, -0.27, -0.006, 0.0165, 'leather');
  for (const y of [-0.012, -0.1, -0.18, -0.262]) collar(m, y, 0.0175, 0.008, 'oldGold');
  add(m, lathe([[0.0001, -0.34], [0.006, -0.33], [0.016, -0.305], [0.021, -0.288], [0.019, -0.276], [0.012, -0.268]], 16), 'oldGold');
  add(m, gem(0.009, 1.1), 'glowIce', 0, -0.29, 0);
  return { hands: [{ model: m, tip: marker(m, 0, 0.06 + L, 0.022), base: marker(m, 0, 0.16, 0) }] };
}

// ---------------------------------------------------------------- Gravemaul (T1): black iron great-hammer, gold bands, ember seams
function buildMaul() {
  const m = new THREE.Group();
  // haft: lacquered black ash, leather grip, iron langets up to the head
  add(m, lathe([[0.0001, -0.3], [0.012, -0.296], [0.02, -0.282], [0.02, -0.268], [0.0155, -0.258], [0.0145, 0.5]], 16), 'lacquer');
  wrapGrip(m, -0.255, -0.02, 0.0168, 'leather', 1);
  for (const y of [-0.26, -0.015, 0.18, 0.34]) collar(m, y, 0.0185, 0.012, 'gold', 1);
  for (const s of [-1, 1]) add(m, box(0.004, 0.012, 0.36, 0.5, 0.0015), 'blackSteel', s * 0.016, 0, 0);
  // head (long axis along Z: striking face toward -Z / the edge side), bevelled forged block with gold bands
  const hy0 = 0.47, hy1 = 0.6, hc = (hy0 + hy1) / 2;
  const head = new THREE.Group(); head.position.set(0, hc, 0); m.add(head);
  const blk = plate([[-0.04, -0.075], [0.04, -0.075], [0.046, -0.06], [0.046, 0.06], [0.04, 0.075], [-0.04, 0.075], [-0.046, 0.06], [-0.046, -0.06]], -0.065, 0.065, 0.008);
  add(head, blk, 'blackSteel');
  for (const z of [-0.05, 0.05]) add(head, plate(ellipse(0.05, 0.008, 16, 3), -0.068, 0.068, 0.002), 'gold', 0, 0, z);
  // striking face: octagonal boss toward -Z, back spike toward +Z
  const face = new THREE.CylinderGeometry(0.058, 0.064, 0.028, 8); face.rotateX(Math.PI / 2); face.rotateZ(Math.PI / 8);
  add(head, face, 'blackSteel', 0, 0, -0.088);
  const face2 = new THREE.CylinderGeometry(0.046, 0.058, 0.01, 8); face2.rotateX(Math.PI / 2); face2.rotateZ(Math.PI / 8);
  add(head, face2, 'chrome', 0, 0, -0.106);
  add(head, taper([[0, 0, 0.07], [0, 0.01, 0.12], [0, 0.03, 0.16]], 0.022, 0.002, 12, 8), 'blackSteel');
  // ember seams (deep-set) + gold relief cross on both cheeks
  for (const s of [-1, 1]) {
    add(head, tube([[s * 0.0465, -0.05, -0.04], [s * 0.0465, -0.02, -0.01], [s * 0.0465, -0.03, 0.02], [s * 0.0465, 0.01, 0.04]], 0.0018, 16, 4), 'glowEmber');
    add(head, box(0.006, 0.01, -0.045, 0.045, 0.002), 'gold', s * 0.047, 0, 0);
    add(head, plate(ellipse(0.022, 0.004, 8), -0.003, 0.003, 0.001), 'gold', s * 0.047, 0.012, 0).rotation.z = Math.PI / 2;
    studs(head, 6, 0.0001, 0, 0.0035, 'gold');   // (rivets merged into the centre)
    for (const [yy, zz] of [[0.055, 0.055], [-0.055, 0.055], [0.055, -0.055], [-0.055, -0.055]]) add(head, new THREE.SphereGeometry(0.004, 8, 6), 'gold', s * 0.046, yy, zz);
  }
  add(m, olathe([[0.0001, -0.31], [0.01, -0.305]], 1, 1, 8), 'gold');
  return { hands: [{ model: m, tip: marker(m, 0, hc, -0.11), base: marker(m, 0, hc - 0.05, -0.02) }], heavy: true };
}

// ---------------------------------------------------------------- Soul Reaper (T3): void-steel scythe, ivory vertebrae, violet edge core
function buildReaper() {
  const m = new THREE.Group();
  add(m, lathe([[0.0001, -0.36], [0.01, -0.355], [0.0135, -0.34], [0.013, 0.62], [0.016, 0.64]], 16), 'blackSteel');
  wrapGrip(m, -0.25, -0.02, 0.0158, 'wrapBlack', 1);
  for (let i = 0; i < 6; i++) add(m, lathe([[0.012, -0.007], [0.019, -0.004], [0.022, 0], [0.019, 0.004], [0.012, 0.007]], 16), 'bone', 0, 0.04 + i * 0.09, 0);
  add(m, taper([[0, -0.355, 0], [0, -0.4, 0.004], [0, -0.43, 0.014]], 0.009, 0.001, 10, 6), 'bone');
  // head collar + skull-ish knuckle
  add(m, lathe([[0.013, 0.62], [0.026, 0.63], [0.028, 0.66], [0.022, 0.7], [0.0001, 0.71]], 18), 'gold');
  add(m, new THREE.SphereGeometry(0.024, 14, 10), 'bone', 0, 0.68, 0.012).scale.set(0.9, 1, 1.15);
  for (const s of [-1, 1]) add(m, new THREE.SphereGeometry(0.0055, 8, 6), 'glowViolet', s * 0.01, 0.684, -0.008);
  // blade: lofted, sweeping forward-left and drooping. Build it along +Y then rotate so it hangs off the top.
  const bl = new THREE.Group(); bl.position.set(0, 0.665, 0); m.add(bl);
  add(bl, bladeGeo({ L: 0.6, y0: 0.0, N: 44, tip: 0.74, bevel: 0.3, flat: 0x1a1226, edgeCol: 0xeee6ff, spine: 0x2a1e40,
    w: (t) => 0.09 - 0.045 * t, th: (t) => 0.0055 - 0.002 * t, curve: (t) => 0.16 * t * t }), 'blade');
  for (const s of [-1, 1]) {
    add(bl, taper([[s * 0.0056, 0.02, -0.02], [s * 0.0052, 0.25, -0.004], [s * 0.004, 0.46, 0.04]], 0.0016, 0.0005, 20, 5), 'glowViolet');
    add(bl, vine(0.03, 0.2, 0.01, 0.01, s, 0.0056, 0.0012, 1.5), 'gold');
  }
  bl.rotation.set(-Math.PI / 2 + 0.25, 0, 0);   // blade points toward -Z (forward), edge facing down... then droop
  bl.rotateZ(0);
  bl.updateMatrix();
  const tipL = new THREE.Vector3(0, 0.6, 0.16 * 0.88).applyMatrix4(bl.matrix), midL = new THREE.Vector3(0, 0.22, 0.01).applyMatrix4(bl.matrix);
  void midL;
  return { hands: [{ model: m, tip: marker(m, tipL.x, tipL.y, tipL.z), base: marker(m, 0, 0.6, 0) }], heavy: true };
}

// ---------------------------------------------------------------- Nocturne (T4): black mirror greatsword with gold relief and a crimson heart
function buildNocturne() {
  const m = new THREE.Group(), L = 0.92;
  add(m, bladeGeo({ L, y0: 0.07, N: 56, tip: 0.84, bevel: 0.16, double: true, flat: 0x0b0b0f, edgeCol: 0xf2e6d6,
    w: (t) => 0.105 - 0.03 * t + 0.012 * Math.exp(-((t - 0.08) ** 2) / 0.004), th: (t) => 0.0078 - 0.0028 * t }), 'blade');
  for (const s of [-1, 1]) {
    // crimson heart channel, deep-set, framed by raised gold rails and a filigree vine on each side
    add(m, taper([[s * 0.0076, 0.1, 0], [s * 0.0068, 0.5, 0], [s * 0.0058, 0.82, 0]], 0.0034, 0.0008, 30, 6), 'glowRed');
    for (const z of [-0.011, 0.011]) add(m, taper([[s * 0.0078, 0.1, z], [s * 0.007, 0.5, z * 0.8], [s * 0.006, 0.8, z * 0.4]], 0.0017, 0.0009, 30, 5), 'gold');
    add(m, vine(0.1, 0.36, -0.03, 0.006, s, 0.0074, 0.0013, 3), 'gold');
    add(m, vine(0.1, 0.36, 0.03, 0.006, s, 0.0074, 0.0013, 3), 'gold');
  }
  // ricasso collar + massive crossguard (wings sweeping toward the blade) with a crimson gem
  add(m, box(0.03, 0.11, 0.055, 0.085, 0.005), 'gold');
  add(m, slab([[0.0, -0.005], [0.07, 0.0], ['q', 0.13, 0.01, 0.17, 0.07], [0.13, 0.05], ['q', 0.08, 0.03, 0.04, 0.05], [0.0, 0.06], [-0.04, 0.05], ['q', -0.08, 0.03, -0.13, 0.05], [-0.17, 0.07], ['q', -0.13, 0.01, -0.07, 0.0]], 0.03, 0.006, null, 3, 10), 'blackSteel');
  add(m, slab([[0.0, 0.004], [0.07, 0.009], ['q', 0.125, 0.018, 0.158, 0.064], [0.13, 0.054], ['q', 0.08, 0.034, 0.0, 0.05], ['q', -0.08, 0.034, -0.13, 0.054], [-0.158, 0.064], ['q', -0.125, 0.018, -0.07, 0.009]], 0.034, 0.002, null, 2, 10), 'gold');
  for (const s of [-1, 1]) { add(m, gem(0.012, 1.2), 'glowRed', s * 0.017, 0.03, 0).scale.set(0.5, 1, 1); add(m, torus(0.014, 0.0025, 6, 18), 'gold', s * 0.017, 0.03, 0).rotation.y = Math.PI / 2; }
  add(m, new THREE.SphereGeometry(0.009, 10, 8), 'gold', 0, 0.07, 0.17); add(m, new THREE.SphereGeometry(0.009, 10, 8), 'gold', 0, 0.07, -0.17);
  // long two-hand grip: black wrap, gold rings, pommel with a crimson heart in a gold cage
  wrapGrip(m, -0.33, -0.006, 0.018, 'wrapBlack', 0.86);
  for (const y of [-0.012, -0.11, -0.22, -0.325]) collar(m, y, 0.0195, 0.01, 'gold');
  add(m, lathe([[0.0001, -0.42], [0.012, -0.412], [0.026, -0.39], [0.028, -0.372], [0.02, -0.348], [0.014, -0.336]], 18), 'blackSteel');
  add(m, gem(0.011, 1.2), 'glowRed', 0, -0.376, 0);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; add(m, tube([[0, -0.352, 0], [Math.cos(a) * 0.024, -0.368, Math.sin(a) * 0.024], [Math.cos(a) * 0.022, -0.392, Math.sin(a) * 0.022], [0, -0.42, 0]], 0.0026, 12, 5), 'gold'); }
  return { hands: [{ model: m, tip: marker(m, 0, 0.07 + L, 0), base: marker(m, 0, 0.24, 0) }], heavy: true };
}

// ---------------------------------------------------------------- v0.16 stand-ins (the Blender models replace them once parsed)
function buildFlail() {
  const m = new THREE.Group(); wrapGrip(m, -0.11, 0.07, 0.016, 'leather'); add(m, lathe([[0.0001, 0.07], [0.0135, 0.075], [0.013, 0.24], [0.0001, 0.25]], 16), 'lacquer');
  return { hands: [{ model: m, tip: marker(m, 0, 0.262, 0), base: marker(m, 0, 0.1, 0) }], heavy: true };
}
function ringParts(m) {
  const C = 0.094; add(m, torus(0.112, 0.008, 8, 48), 'blackSteel', 0, 0, -C).rotation.y = Math.PI / 2; wrapGrip(m, -0.06, 0.06, 0.014, 'leather');
  for (let i = 0; i < 9; i++) { const a = -2.06 + 4.12 * i / 8, r = 0.112; add(m, taper([[0, Math.sin(a) * r, -C - Math.cos(a) * r], [0, Math.sin(a + 0.35) * (r + 0.07), -C - Math.cos(a + 0.35) * (r + 0.07)]], 0.008, 0.001, 6, 5), 'blackSteel'); }
  return { tip: marker(m, 0, 0.13, -C - 0.11), base: marker(m, 0, 0.03, -C) };
}
function buildChakram() { return { hands: [0, 1].map(() => { const m = new THREE.Group(); return { model: m, ...ringParts(m) }; }) }; }

/**
 * World mesh of a thrown Corvid Ring: a Group lying FLAT (ring plane = XZ, spin it with rotation.y), centred on its own
 * centre, `size` = outer diameter in metres incl. feathers. Geometry and materials are shared with the viewmodel: move /
 * scale / hide the group freely, never dispose it. Works before the GLB is parsed (plain stand-in).
 */
export function buildRingMesh(size = 1.1) {
  const g = new THREE.Group(), inner = new THREE.Group(), tpl = glbTemplate('chakram'); g.add(inner); g.name = 'corvid-ring';
  if (tpl) { const c = tpl.scene.clone(true); const o = c.getObjectByName('centre'); c.updateMatrixWorld(true); const v = o ? o.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(0, 0, -0.094); c.position.sub(v); inner.add(c); }
  else { const m = new THREE.Group(); ringParts(m); mergeByMaterial(m); m.position.z = 0.094; inner.add(m); }
  inner.rotation.z = Math.PI / 2; inner.scale.setScalar(size / 0.36);
  return g;
}

const SCALE = { daggers: 1.3 };
const BUILD = { katana: buildKatana, daggers: buildDaggers, twinkatana: buildTwinKatana, waveblade: buildWaveblade, maul: buildMaul, reaper: buildReaper, nocturne: buildNocturne, flail: buildFlail, chakram: buildChakram };

/** Build a melee viewmodel: { group, kind: 'melee', id, blades: [{ obj, model, tip, base }] }. obj = the animated hand. */
// v0.15: asset blades (ASSETS.md; tools convert_gun.py → GLB in this same space: grip at the origin, blade +Y, edge -Z,
// empties 'tip'/'base'). Until a GLB is parsed the procedural model stands in; the layer rebuilds on load.
const GLB_SCALE = { reaper: 1.0, daggers: 0.9, nocturne: 1.3, flail: 1.1, chakram: 1.15 };
function glbHands(id, n) {
  const tpl = glbTemplate(id); if (!tpl) return null;
  const hands = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.Group(), c = tpl.scene.clone(true); m.add(c); c.updateMatrixWorld(true);
    const at = (name, fb) => { const o = c.getObjectByName(name); return o ? o.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(...fb); };
    const t = at('tip', [0, 0.7, 0]), bs = at('base', [0, 0.12, 0]);
    const ce = c.getObjectByName('centre');
    hands.push({ model: m, tip: marker(m, t.x, t.y, t.z), base: marker(m, bs.x, bs.y, bs.z), glb: true, centre: ce ? ce.getWorldPosition(new THREE.Vector3()) : null });
  }
  return hands;
}
/** The Unburied: the hand and the sword are two things (melee/flying.js). blades[0].obj is the hand. */
function buildFlying(id) {
  const group = new THREE.Group(), hand = new THREE.Group(), sword = new THREE.Group(), bones = {}; group.name = `vm-${id}`; group.add(hand, sword);
  const tpl = glbTemplate(id); if (tpl) { const c = skinned(tpl.scene); sword.add(c); c.traverse((o) => { if (o.isBone) bones[o.name] = o; }); }
  const env = Object.values(tpl?.set.mats ?? {})[0]?.envMap ?? null, echo = new THREE.InstancedMesh(new THREE.BufferGeometry(), echoMaterial({ envMap: env, envMapIntensity: 0.9, metalness: 0.8 }), ECHOES); echo.frustumCulled = false; echo.visible = false; echo.count = 0; group.add(echo); echoGeometry((g) => { echo.geometry = g; });
  const model = new THREE.Group(); hand.add(model);
  return { group, kind: 'melee', id, blades: [{ obj: hand, model, tip: marker(model, 0, 0, -0.2), base: marker(model, 0, 0, 0), centre: new THREE.Vector3() }], fly: makeFlyer(hand, sword, bones, echo) };
}
export function buildMeleeViewmodel(id) {
  if (id === 'unburied') return buildFlying(id);
  const b = BUILD[id](), group = new THREE.Group(); group.name = `vm-${id}`;
  const gh = glbHands(id, b.hands.length); if (gh) b.hands = gh;
  const hands = b.hands.map((h, i) => {
    if (!h.glb) mergeByMaterial(h.model);
    const obj = new THREE.Group(); obj.add(h.model); group.add(obj);
    h.model.scale.setScalar((h.glb ? GLB_SCALE[id] : SCALE[id]) ?? 1);
    if (b.hands.length > 1 && i === 1) h.model.scale.x *= -1;   // mirror the off-hand blade
    return { obj, model: h.model, tip: h.tip, base: h.base, centre: h.centre ?? new THREE.Vector3(0, 0, -0.094) };
  });
  const out = { group, kind: 'melee', id, blades: hands, heavy: !!b.heavy };
  if (id === 'flail' && b.hands[0].glb) {   // chain + head live in the group, simulated by melee/arsenal.js
    const c = hands[0].model.children[0], S = GLB_SCALE.flail, link = c.getObjectByName('link'), head = c.getObjectByName('head'), links = [];
    link.removeFromParent(); head.removeFromParent();
    for (let i = 0; i < 9; i++) { const o = link.clone(true); group.add(o); links.push(o); }
    const hang = new THREE.Group(); head.position.set(0, 0, 0); hang.add(head); hang.scale.setScalar(S); group.add(hang);
    const coal = []; head.traverse((o) => { if (o.isMesh && o.material.name === 'coal') { o.material = o.material.clone(); coal.push(o.material); } });
    out.chain = { links, head: hang, headSpin: head, coal, scale: S, pitch: 0.0246 * S, group };
  }
  return out;
}
void mm; void ricassoBands;
