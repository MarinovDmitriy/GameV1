// Blade animation (Blade style II): hand-authored keyframe poses per strike, eased, with anticipation -> strike ->
// follow-through -> recovery; per-weapon combo sets + finishers, heavy charge/release, dash-strike, plunge;
// idle stance + breathing, sprint carry, sheath draw; hitstop freeze at contact; camera roll/kick; additive
// ribbon trails with a white-hot core (sampled analytically, smooth at any frame rate); impact flash + sparks.
// Pose = blade-hand position (camera space) + orientation built from the blade direction d and the edge hint e.
import * as THREE from 'three';
import { buildMeleeViewmodel, MELEE_IDS } from './models.js';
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
const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _m = new THREE.Matrix4();
function quatFrom(d, e, out = new THREE.Quaternion()) {
  _y.set(d[0], d[1], d[2]).normalize();
  _z.set(-e[0], -e[1], -e[2]); _z.addScaledVector(_y, -_z.dot(_y));
  if (_z.lengthSq() < 1e-6) _z.set(0, 0, 1).addScaledVector(_y, -_y.z);
  _z.normalize(); _x.crossVectors(_y, _z);
  return out.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
}
const _q1 = new THREE.Quaternion(), _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3();
/** Minimal swing of q so that its blade axis (+Y) points along d: keeps the edge continuous through a cut. */
function swingTo(q, d, out = new THREE.Quaternion()) {
  _v1.set(0, 1, 0).applyQuaternion(q); _v2.set(d[0], d[1], d[2]).normalize();
  _q1.setFromUnitVectors(_v1, _v2);
  return out.copy(_q1).multiply(q);
}
const mir = (v) => [-v[0], v[1], v[2]];

// key: { t, p, d, e?, ease, trail?, hit?, cam? }   (t = fraction of the action's duration)
// The first key of a played sequence is always the hand's current pose; 'REST' as last key = the live rest pose.
const K = (t, p, d, ease = 'inOut', o = {}) => ({ t, p, d, ease, ...o });

// ---------------------------------------------------------------- strike library (right hand, katana scale)
const SHAPES = {
  // kesa-giri: top-right over the shoulder down to bottom-left
  slashDown: () => [
    K(0.16, [0.42, -0.06, -0.44], [0.42, 0.86, 0.18], 'inOut', { e: [-0.6, 0.3, -0.75] }),
    K(0.26, [0.16, -0.18, -0.62], [-0.35, 0.4, -0.85], 'in', { trail: 1, hit: 1 }),
    K(0.35, [-0.26, -0.3, -0.56], [-0.78, -0.55, -0.25], 'out5', { trail: 1 }),
    K(0.5, [-0.34, -0.38, -0.48], [-0.6, -0.78, 0.15], 'out', { trail: 1 }),
    K(1, 'REST', null, 'inOut'),
  ],
  // backhand rising: bottom-left up to top-right
  slashUp: () => [
    K(0.15, [-0.22, -0.32, -0.5], [-0.82, -0.42, -0.3], 'inOut', { e: [0.55, 0.6, -0.4] }),
    K(0.26, [0.12, -0.24, -0.64], [0.05, 0.35, -0.93], 'in', { trail: 1, hit: 1 }),
    K(0.35, [0.46, -0.02, -0.5], [0.68, 0.68, -0.2], 'out5', { trail: 1 }),
    K(0.5, [0.52, 0.04, -0.44], [0.5, 0.85, 0.15], 'out', { trail: 1 }),
    K(1, 'REST', null, 'inOut'),
  ],
  horizR2L: () => [
    K(0.16, [0.5, -0.18, -0.38], [0.95, 0.12, 0.25], 'inOut', { e: [-0.2, 0, -1] }),
    K(0.26, [0.1, -0.2, -0.64], [0.0, 0.08, -1], 'in', { trail: 1, hit: 1 }),
    K(0.35, [-0.36, -0.26, -0.48], [-0.95, -0.06, -0.2], 'out5', { trail: 1 }),
    K(0.5, [-0.42, -0.3, -0.4], [-0.85, -0.12, 0.45], 'out', { trail: 1 }),
    K(1, 'REST', null, 'inOut'),
  ],
  horizL2R: () => [
    K(0.16, [-0.3, -0.22, -0.42], [-0.95, 0.04, -0.1], 'inOut', { e: [0.2, 0, -1] }),
    K(0.26, [0.08, -0.2, -0.64], [0.0, 0.06, -1], 'in', { trail: 1, hit: 1 }),
    K(0.35, [0.5, -0.16, -0.46], [0.95, 0.12, -0.15], 'out5', { trail: 1 }),
    K(0.5, [0.55, -0.13, -0.38], [0.82, 0.22, 0.42], 'out', { trail: 1 }),
    K(1, 'REST', null, 'inOut'),
  ],
  overhead: () => [
    K(0.2, [0.28, 0.06, -0.4], [0.25, 0.7, 0.65], 'inOut', { e: [-0.2, 0.8, -0.6] }),
    K(0.3, [0.14, 0.0, -0.64], [-0.08, 0.8, -0.6], 'in', { trail: 1, hit: 1 }),
    K(0.38, [0.0, -0.28, -0.66], [-0.3, -0.5, -0.8], 'out5', { trail: 1 }),
    K(0.44, [0.0, -0.32, -0.64], [-0.32, -0.56, -0.76], 'out', { trail: 1, judder: 1 }),
    K(0.56, [0.04, -0.36, -0.58], [-0.2, -0.75, -0.6], 'out'),
    K(1, 'REST', null, 'inOut'),
  ],
  thrust: () => [
    K(0.2, [0.36, -0.26, -0.34], [-0.3, 0.32, -0.9], 'inOut', { e: [0, -1, 0] }),
    K(0.34, [0.1, -0.1, -0.7], [-0.25, 0.26, -0.93], 'out5', { trail: 1, hit: 1 }),
    K(0.5, [0.12, -0.12, -0.66], [-0.26, 0.28, -0.92], 'out', { trail: 1 }),
    K(1, 'REST', null, 'inOut'),
  ],
  // 360°: sweep across, around behind the camera, and through again
  spin: () => [
    K(0.12, [0.46, -0.24, -0.32], [0.9, -0.05, 0.45], 'inOut', { e: [0, 0, -1] }),
    K(0.22, [0.02, -0.22, -0.66], [0.0, 0.0, -1], 'in', { trail: 1, hit: 1 }),
    K(0.3, [-0.46, -0.24, -0.4], [-0.96, 0.0, 0.15], 'lin', { trail: 1 }),
    K(0.36, [-0.3, -0.26, 0.1], [0.0, 0.0, 1], 'lin', { trail: 1 }),
    K(0.42, [0.48, -0.24, -0.28], [0.95, 0.0, 0.2], 'lin', { trail: 1 }),
    K(0.5, [0.02, -0.24, -0.66], [0.0, -0.02, -1], 'lin', { trail: 1 }),
    K(0.6, [-0.44, -0.3, -0.44], [-0.92, -0.15, -0.1], 'out5', { trail: 1 }),
    K(0.72, [-0.46, -0.34, -0.38], [-0.8, -0.3, 0.4], 'out', { trail: 1 }),
    K(1, 'REST', null, 'inOut'),
  ],
  // iaido: blade at the left hip pointing back, then a 270° draw cut left -> forward -> right, chiburi flick
  iai: () => [
    K(0.22, [-0.2, -0.46, -0.3], [-0.3, -0.12, 0.95], 'inOut', { e: [1, 0, 0] }),
    K(0.3, [-0.08, -0.34, -0.56], [-0.97, 0.02, -0.15], 'in', { trail: 1 }),
    K(0.36, [0.16, -0.24, -0.68], [0.08, 0.1, -1], 'lin', { trail: 1, hit: 1 }),
    K(0.42, [0.55, -0.14, -0.45], [0.96, 0.16, -0.1], 'out5', { trail: 1 }),
    K(0.54, [0.6, -0.08, -0.35], [0.78, 0.4, 0.45], 'out', { trail: 1 }),
    K(0.72, [0.44, -0.32, -0.46], [0.7, -0.6, -0.3], 'inOut'),
    K(1, 'REST', null, 'inOut'),
  ],
  // big committed cleave (heavy / Nocturne LAST RITES / Gravemaul SUNDER)
  cleave: () => [
    K(0.34, [0.32, 0.1, -0.42], [0.3, 0.72, 0.62], 'inOut', { e: [-0.2, 0.8, -0.6] }),
    K(0.43, [0.16, 0.02, -0.68], [-0.1, 0.8, -0.6], 'in', { trail: 1, hit: 1 }),
    K(0.5, [-0.02, -0.3, -0.72], [-0.35, -0.5, -0.8], 'out5', { trail: 1 }),
    K(0.56, [-0.03, -0.34, -0.7], [-0.38, -0.56, -0.74], 'out', { trail: 1, judder: 1 }),
    K(0.74, [0.0, -0.38, -0.64], [-0.3, -0.7, -0.65], 'out'),
    K(1, 'REST', null, 'inOut'),
  ],
  dash: () => [
    K(0.1, [0.52, -0.3, -0.36], [0.96, -0.02, 0.28], 'out', { e: [-0.2, 0, -1] }),
    K(0.22, [0.08, -0.28, -0.7], [0.0, 0.0, -1], 'in', { trail: 1, hit: 1 }),
    K(0.32, [-0.44, -0.34, -0.5], [-0.96, -0.1, -0.2], 'out5', { trail: 1 }),
    K(0.5, [-0.48, -0.38, -0.4], [-0.82, -0.2, 0.45], 'out', { trail: 1 }),
    K(1, 'REST', null, 'inOut'),
  ],
  plungeAir: () => [
    K(0.5, [0.2, 0.0, -0.48], [0.05, 0.85, 0.5], 'out', { e: [-0.1, 0.6, -0.8] }),
    K(1, [0.26, 0.1, -0.44], [0.15, 0.8, 0.58], 'inOut'),
  ],
  plungeLand: () => [
    K(0.1, [0.14, 0.0, -0.66], [-0.05, 0.85, -0.52], 'in', { trail: 1 }),
    K(0.17, [0.04, -0.26, -0.72], [-0.28, -0.55, -0.79], 'out5', { trail: 1, hit: 1 }),
    K(0.26, [0.04, -0.3, -0.7], [-0.3, -0.6, -0.74], 'out', { trail: 1, judder: 1 }),
    K(0.48, [0.06, -0.34, -0.64], [-0.2, -0.7, -0.68], 'out'),
    K(1, 'REST', null, 'inOut'),
  ],
  // sheath draw / over-the-shoulder equip
  equip: () => [
    K(0.0, [0.22, -0.95, -0.32], [0.15, -0.85, 0.5], 'lin', { e: [0, 0.4, -1] }),
    K(0.42, [0.42, -0.12, -0.38], [0.5, 0.72, 0.45], 'out', { trail: 1 }),
    K(1, 'REST', null, 'back'),
  ],
  // camera-facing flourish used by the dagger flurry (one quick stab with a twist)
  stab: () => [
    K(0.25, [0.3, -0.28, -0.36], [-0.15, 0.2, -1], 'out', { e: [0, -1, 0] }),
    K(0.5, [0.05, -0.16, -0.86], [-0.05, 0.08, -1], 'out5', { trail: 1, hit: 1 }),
    K(1, 'REST', null, 'inOut'),
  ],
};
// camera reaction at contact: roll (rad, + = follow a right->left cut), pitch kick, yaw nudge, fov punch
const CAM = {
  slashDown: [0.045, -0.02, 0.01, 1.5], slashUp: [-0.04, 0.018, -0.01, 1.2], horizR2L: [0.03, -0.006, 0.022, 1.2], horizL2R: [-0.03, -0.006, -0.022, 1.2],
  overhead: [0.0, -0.05, 0, 2], thrust: [0.0, -0.012, 0, 2.4], spin: [0.07, -0.01, 0.03, 3], iai: [-0.05, -0.01, -0.03, 4], cleave: [0.0, -0.085, 0, 4],
  dash: [0.05, -0.01, 0.02, 4], plungeLand: [0.0, -0.1, 0, 5], stab: [0.0, -0.01, 0, 0.8], plungeAir: [0, 0.03, 0, 0], equip: [0, 0, 0, 0],
};

// ---------------------------------------------------------------- per-weapon specs
// rest: [p, d, e]; sprint; charge (spin|cleave); set: combo shapes; fin; heavy; off: key offset; dur: strike length ×1/rate
const R = (p, d, e) => ({ p, d, e });
const SPEC = {
  katana: { rest: R([0.3, -0.34, -0.5], [-0.22, 0.8, -0.56], [-0.4, 0.1, -0.9]), sprint: R([0.36, -0.42, -0.36], [0.3, 0.25, 0.92], [0, -1, 0.2]),
    set: ['slashDown', 'slashUp'], fin: 'iai', heavy: 'cleave', trail: [0xff2a48, 0xffffff], width: 1 },
  daggers: { dual: true, rest: R([0.27, -0.3, -0.46], [-0.18, 0.5, -0.85], [0, 0.8, 0.5]), sprint: R([0.3, -0.4, -0.34], [0.1, -0.6, 0.8], [0, -0.8, -0.6]),
    set: ['thrust', 'horizR2L'], fin: 'slashDown', heavy: 'spin', trail: [0xff1e3c, 0xffe0e6], width: 0.8 },
  twinkatana: { dual: true, rest: R([0.3, -0.33, -0.5], [-0.12, 0.72, -0.68], [-0.4, 0.1, -0.9]), sprint: R([0.36, -0.42, -0.36], [0.3, 0.25, 0.92], [0, -1, 0.2]),
    set: ['slashDown', 'slashDown'], fin: 'slashDown', heavy: 'cleave', trail: [0xc8d4ff, 0xffffff], trailB: [0xffa030, 0xfff0c0], width: 1 },
  waveblade: { rest: R([0.32, -0.36, -0.5], [-0.25, 0.76, -0.6], [-0.4, 0.1, -0.9]), sprint: R([0.38, -0.44, -0.36], [0.3, 0.22, 0.93], [0, -1, 0.2]),
    set: ['horizR2L', 'slashUp'], fin: 'spin', heavy: 'spin', trail: [0x3ab0ff, 0xe8f8ff], width: 1.15 },
  maul: { big: true, rest: R([0.3, -0.44, -0.44], [0.06, 0.85, 0.5], [0, 0.4, -0.92]), sprint: R([0.3, -0.46, -0.4], [0.1, 0.8, 0.6], [0, 0.6, -0.8]),
    set: ['overhead', 'horizR2L'], fin: 'cleave', heavy: 'cleave', trail: [0xff6a1a, 0xffe0b0], width: 1.3, off: [0, -0.04, 0.02], durK: 1.0 },
  reaper: { big: true, rest: R([0.3, -0.4, -0.5], [-0.12, 0.93, -0.33], [-1, 0, -0.2]), sprint: R([0.32, -0.46, -0.42], [0.1, 0.85, 0.5], [-1, 0, 0]),
    set: ['horizR2L', 'horizL2R'], fin: 'spin', heavy: 'spin', trail: [0x9040ff, 0xf0e0ff], width: 1.4, off: [0, -0.12, -0.04] },
  nocturne: { big: true, rest: R([0.24, -0.34, -0.6], [-0.16, 0.85, -0.5], [-0.4, 0.1, -0.9]), sprint: R([0.3, -0.48, -0.38], [0.2, 0.5, 0.84], [0, -1, 0.2]),
    set: ['slashDown', 'horizL2R'], fin: 'cleave', heavy: 'cleave', trail: [0xff1e3c, 0xffd890], width: 1.6, off: [0, -0.06, -0.06] },
};
Object.assign(SHAPES, ARSENAL_SHAPES); Object.assign(CAM, ARSENAL_CAM); Object.assign(SPEC, ARSENAL_SPEC);
const CHARGE = { spin: R([0.48, -0.25, -0.32], [0.9, -0.03, 0.45], [0, 0, -1]), cleave: R([0.34, 0.09, -0.43], [0.32, 0.72, 0.6], [-0.2, 0.8, -0.6]) };

// ---------------------------------------------------------------- textures
function starTex() {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), m = S / 2;
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + (i % 2) * 0.15, len = (i % 2 ? 0.5 : 0.96) * m, w = i % 2 ? 4 : 7;
    g.save(); g.translate(m, m); g.rotate(a);
    const gr = g.createLinearGradient(0, 0, len, 0); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, -w); g.lineTo(len, 0); g.lineTo(0, w); g.fill(); g.restore();
  }
  const rg = g.createRadialGradient(m, m, 0, m, m, m * 0.45); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rg; g.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------------------------------------------------------------- trail ribbon
const TN = 30;
const trailVS = `attribute vec2 aT; varying vec2 vT; void main(){ vT = aT; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const trailFS = `uniform vec3 uCol; uniform vec3 uCore; uniform float uK; varying vec2 vT;
void main(){
  float age = vT.x, v = vT.y;                       // v: 0 = tip edge, 1 = inner edge
  float life = pow(1.0 - age, 2.2) * uK;
  float body = pow(1.0 - v, 1.6) * (1.0 - smoothstep(0.85, 1.0, v));
  float core = (1.0 - smoothstep(0.0, 0.14, v)) * pow(1.0 - age, 4.0);
  float rim = (1.0 - smoothstep(0.0, 0.05, abs(v - 0.02))) * pow(1.0 - age, 1.5);
  vec3 c = uCol * body * life * 0.9 + uCore * (core * 1.4 + rim * 0.5) * uK;
  gl_FragColor = vec4(c, 1.0);
}`;
function makeTrail(scene) {
  const pos = new Float32Array(TN * 2 * 3), at = new Float32Array(TN * 2 * 2), idx = [];
  for (let i = 0; i < TN; i++) { at[i * 4] = i / (TN - 1); at[i * 4 + 1] = 0; at[i * 4 + 2] = i / (TN - 1); at[i * 4 + 3] = 1; }
  for (let i = 0; i < TN - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aT', new THREE.BufferAttribute(at, 2)); g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({ vertexShader: trailVS, fragmentShader: trailFS, uniforms: { uCol: { value: new THREE.Color() }, uCore: { value: new THREE.Color() }, uK: { value: 1 } },
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 4; scene.add(mesh);
  return { mesh, pos, mat, g };
}

// ---------------------------------------------------------------- the layer
export function makeMeleeAnim(scene) {
  const hasDom = typeof document !== 'undefined';
  const trails = [makeTrail(scene), makeTrail(scene)];
  const flashMat = new THREE.SpriteMaterial({ map: hasDom ? starTex() : null, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true });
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
  const tmpP = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), restP = new THREE.Vector3(), restQ = new THREE.Quaternion();
  const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3(), qA = new THREE.Quaternion(), qB = new THREE.Quaternion();
  const AX_X = new THREE.Vector3(1, 0, 0);

  // ---- hand state
  function mkHand(i) { return { i, p: new THREE.Vector3(), q: new THREE.Quaternion(), seq: null, tipL: new THREE.Vector3(), baseL: new THREE.Vector3() }; }
  const hands = [mkHand(0), mkHand(1)];

  function restPose(h, outP, outQ) {
    const sp = S.spec, side = h.i === 1 ? -1 : 1;
    const base = sp.rest;
    const ch = S.chargeShown, cp = ch > 0 ? CHARGE[S.spec.chargeAs ?? (S.spec.heavy === 'spin' ? 'spin' : 'cleave')] : null;
    const tp = (v) => (side < 0 ? mir(v) : v);
    const k = S.sprintK;
    // v0.11: running keeps the blade IN VIEW — a lowered, slightly dipped guard instead of the old over-the-shoulder
    // carry (its blade pointed back past the camera and read as the sword "flying away"). spec.sprint is unused now.
    const P0 = tp(base.p);
    outP.set(P0[0] + 0.02 * side * k, P0[1] - 0.06 * k, P0[2] + 0.03 * k);
    quatFrom(tp(base.d), tp(base.e), outQ);
    if (k > 0.01) outQ.premultiply(qB.setFromAxisAngle(AX_X, -0.28 * k));
    if (cp) {
      const cP = offsetP(tp(cp.p));
      outP.lerp(vC.set(cP[0], cP[1], cP[2]), ch); outQ.slerp(quatFrom(tp(cp.d), tp(cp.e), qB), ch);
      if (ch >= 1) { outP.x += Math.sin(S.t * 90) * 0.003; outP.y += Math.cos(S.t * 77) * 0.003; }
      else { outP.x += Math.sin(S.t * 60) * 0.0015 * ch; }
    }
    // breathing: slow rise + a lazy blade sway (two hands out of phase)
    const br = S.t * (sp.big ? 1.2 : 1.6) + h.i * 1.9;
    outP.y += Math.sin(br) * 0.005 * (1 - k); outP.x += Math.sin(br * 0.5) * 0.002;
    qA.setFromAxisAngle(vA.set(0, 0, 1), Math.sin(br * 0.7) * 0.02 * (1 - k)); outQ.premultiply(qA);
  }
  // Keep the blade in frame (v0.15): project the blade's middle into the vm camera (fov 70, 16:9); if a keyframe
  // carries it past the screen edge (follow-throughs that ended below/left of the frame), slide the hand back in with a
  // soft knee. Applied to the live pose and to the trail samples alike, so the ribbon stays glued to the steel.
  const TAN = Math.tan((70 / 2) * Math.PI / 180), ASP = 1.6, gInvQ = new THREE.Quaternion(), fM = new THREE.Vector3(), fD = new THREE.Vector3();
  const soft = (x, lim) => (x > lim ? (x - lim) * 0.85 : x < -lim ? (x + lim) * 0.85 : 0);
  function keepInFrame(h, P, Q, g) {
    fM.copy(h.baseL).lerp(h.tipL, 0.4).applyQuaternion(Q).add(P).applyMatrix4(g.matrix);
    const d = Math.max(0.2, -fM.z), nx = fM.x / (d * TAN * ASP), ny = fM.y / (d * TAN);
    const ex = soft(nx, 0.78), ey = ny < -0.62 ? (ny + 0.62) * 0.85 : ny > 0.8 ? (ny - 0.8) * 0.85 : 0;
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
    let prevQ = h.q;
    for (const k of keys) {
      if (k.p === 'REST') { seq.keys.push({ t: k.t * dur, rest: true, ease: k.ease }); continue; }
      const P = offsetP(tp(k.p)), d = tp(k.d);
      const q = k.e ? quatFrom(d, tp(k.e)) : swingTo(prevQ, d);
      prevQ = q;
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
  // Evaluate hand pose at local sequence time t (Catmull-Rom positions, slerped orientation, eased per segment)
  function evalSeq(h, seq, t, outP, outQ) {
    const ks = seq.keys, n = ks.length;
    const P = (k) => (k.rest ? restP : k.p), Q = (k) => (k.rest ? restQ : k.q);
    if (t <= 0) { outP.copy(P(ks[0])); outQ.copy(Q(ks[0])); return; }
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
    outQ.copy(Q(a)).slerp(Q(b), e);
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
    s.p.copy(p); s.v.copy(v); s.c.setHex(col); s.life = life; s.max = life;
  }
  function impact(h, seq) {
    // flash at the blade's middle, pulled toward the crosshair (that's where the cut reads)
    const g = S.cur.group;
    evalSeq(h, seq, seq.contact, tmpP, tmpQ);
    vB.copy(h.baseL).lerp(h.tipL, 0.6).applyQuaternion(tmpQ).add(tmpP).applyMatrix4(g.matrix);
    vB.lerp(vC.set(0, -0.02, -0.6), 0.45);
    flash.position.copy(vB); S.flashT = 1; flashMat.rotation = Math.random() * 6.28;
    const big = seq.big;
    for (let i = 0; i < (big ? 22 : 12); i++) {
      const a = Math.random() * Math.PI * 2, s = 0.6 + Math.random() * (big ? 2.2 : 1.4);
      vA.set(Math.cos(a) * s, Math.sin(a) * s * 0.8 + 0.3, (Math.random() - 0.3) * s * 0.5);
      spark(vB, vA, i % 3 === 0 ? 0xffffff : i % 3 === 1 ? 0xff2a40 : 0xff8090, 0.18 + Math.random() * 0.2);
    }
  }

  function trailColors(h) {
    const sp = S.spec, c = h.i === 1 && sp.trailB ? sp.trailB : sp.trail;
    trails[h.i].mat.uniforms.uCol.value.setHex(c[0]); trails[h.i].mat.uniforms.uCore.value.setHex(c[1]);
  }

  return {
    get cam() { return S.cam; },
    equip(cur) {
      for (const tr of trails) tr.mesh.visible = false;
      flash.visible = false; gleam.visible = false; sparks.visible = false;
      if (!cur || cur.kind !== 'melee') { S.cur = null; return; }
      S.cur = cur; S.spec = SPEC[cur.id]; S.charge = S.chargeShown = 0; S.hsT = 0; S.hsPend = 0;
      S.rate = S.rateMap[cur.id] ?? 2.5;
      cur.group.updateMatrixWorld(true);
      if (cur.id === 'chakram') for (const b of cur.blades) (b.ring ??= makeRingHand(b)).cancel();
      cur.blades.forEach((ch, i) => {
        const h = hands[i];
        // tip/base in hand space (the model sits under the hand object, maybe mirrored)
        ch.model.updateMatrix(); ch.tip.updateMatrix(); ch.base.updateMatrix();
        h.tipL.copy(ch.tip.position).applyMatrix4(ch.model.matrix); h.baseL.copy(ch.base.position).applyMatrix4(ch.model.matrix);
        restPose(h, h.p, h.q);
        // start in the sheath pose so the draw plays
        const side = i === 1 ? -1 : 1;
        const P = side < 0 ? mir(SHAPES.equip()[0].p) : SHAPES.equip()[0].p;
        h.p.set(P[0], P[1], P[2]); quatFrom(side < 0 ? mir([0.15, -0.85, 0.5]) : [0.15, -0.85, 0.5], [0, 0.4, -1], h.q);
        play(h, 'equip', 0.42 + i * 0.06, side);
        h.seq.keys.splice(0, 1); h.seq.keys[0].t = 0;
      });
      if (cur.chain) { cur.chain.tipL = hands[0].tipL; (cur.chain.sim ??= makeFlailSim(cur.chain)).reset(); }
    },
    setRate(id, rate) { S.rateMap[id] = rate; if (S.cur?.id === id) S.rate = rate; },
    setCharge(k) { S.charge = k; },
    /** Returns the seconds until the current strike's blade connects (the world freeze starts then). */
    hitstop(ms) {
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
      const main = dual ? (info.hand ? 0 : 1) : 0;     // combat toggles hand 1,0,1,0 -> right, left, right...
      const sideOf = (i) => (i === 1 ? -1 : 1);
      const go = (i, name, dur, o = {}) => { const h = hands[i]; const seq = play(h, name, dur, sideOf(i), { hit: info.hit, ...o }); trailColors(h); return seq; };
      if (mode === 'charged') { S.gleamT = 1; return; }
      if (mode === 'uncharge') return;
      if (mode === 'strike') {
        if (info.fin) {
          const n = sp.fin;
          if (n === 'toss') { go(0, n, sp.tossDur, { big: true }); go(1, n, sp.tossDur, { big: true, delay: 0.03 }); for (const b of S.cur.blades) b.ring?.cast(info.weapon?.thrown?.back); }
          else if (dual) { go(0, n, durFor(1.25), { big: true }); go(1, n, durFor(1.25), { big: true, delay: 0.03 }); }
          else go(0, n, durFor(sp.finK ?? (n === 'spin' || n === 'cleave' ? 1.7 : 1.45)), { big: true });
        } else {
          const n = sp.set[info.combo % sp.set.length];
          go(main, n, n === 'toss' ? sp.tossDur : durFor(1)); if (n === 'toss') S.cur.blades[main].ring?.cast(info.weapon?.thrown?.back);
        }
      } else if (mode === 'heavy') {
        const n = sp.heavy, d = n === 'spin' ? 0.62 : 0.72;
        go(0, n, d, { big: true, skip: 0.75 }); if (dual) go(1, n, d, { big: true, skip: 0.75, delay: 0.05 });
        S.chargeShown = 0; for (const b of S.cur.blades) b.ring?.cancel();
      } else if (mode === 'dash') {
        go(0, 'dash', 0.42, { big: true }); if (dual) go(1, 'dash', 0.42, { big: true, delay: 0.04 });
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
      for (let i = 0; i < S.cur.blades.length; i++) {
        const h = hands[i], obj = S.cur.blades[i].obj, seq = h.seq;
        restPose(h, restP, restQ);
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
      for (let i = S.cur.blades.length; i < 2; i++) trails[i].mesh.visible = false;
      void swapK;
      // camera spring
      const C = S.cam; let n = Math.ceil(dt / (1 / 120)); const hh = dt / Math.max(1, n);
      while (n-- > 0) { C.vr += (-170 * C.r - 15 * C.vr) * hh; C.r += C.vr * hh; C.vp += (-200 * C.p - 17 * C.vp) * hh; C.p += C.vp * hh; C.vy += (-170 * C.y - 15 * C.vy) * hh; C.y += C.vy * hh; }
      C.fov = Math.max(0, C.fov - dt * 22);
      // impact flash + sparks
      if (S.flashT > 0) {
        S.flashT = Math.max(0, S.flashT - dt * (S.hsT > 0 ? 2.5 : 7));
        const k = S.flashT, s = 0.05 + (1 - k) * 0.16;
        flash.scale.set(s * 1.6, s, 1); flashMat.color.setRGB(1.6 * k, 0.5 * k + 0.6 * k * k, 0.6 * k * k); flash.visible = k > 0.02;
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
        const c = S.spec.trail[0]; gleam.material.color.setHex(c).multiplyScalar(1.2 + S.gleamT * 2); gleam.visible = true;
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
