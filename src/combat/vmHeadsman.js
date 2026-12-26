// SAYONARA "After You": the executioner and the condemned. Both pistols are the same man: whoever has the hood on does it to the other, and after every farewell they change places.
// Everything both of them can be hangs on both guns, one mesh each; which of it is out, folded or on its way over is a handful of matrices. The body: tools/skins/headsman.py, the flight: vmFlight.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { assetBuffer, assetUrl } from '../core/assets.js'; import { GFX } from '../core/gfx.js';
import { gltfLoader } from '../core/gltf.js';
import { grungeTexture } from './vmNoir.js';
import { NOISE } from './vmMoon.js'; import { BUMP } from './vmHigan.js';
import { SKIN } from './vmTime.js'; import { carve, PLACES } from './vmEngrave.js';
import { makeFlight, seg, lin, bump } from './vmFlight.js'; import { SHOW, fit } from './vmShow.js';
import glb from '../assets/skins/headsman.glb';
import faceGlb from '../assets/skins/condemned.glb'; import faceMap from '../assets/skins/condemned.webp'; import faceRelief from '../assets/skins/condemned_n.webp'; import handMap from '../assets/skins/condemned_hand.webp'; import handRelief from '../assets/skins/condemned_hand_n.webp';      // a scan of a living head, two hands, and what was done to them: tools/skins/condemned.py

const V = (x, y, z) => new THREE.Vector3(x, y, z), KIND = { iron: 0, wood: 1, rope: 2, leather: 3, hand: 4, thread: 6, steel: 7, face: 8, eye: 9 }, B = { still: 0, leafR: 1, leafL: 2, pawR: 3, pawL: 4, rails: 5, blade: 6, head: 7, hood: 8, noose: 9 }, NB = 10;
const HS = 0.052, EYE = V(0.1265 * HS, 0.004 * HS, 0.2473 * HS), ER = 0.0575 * HS, THROAT = V(0, 0.067, -0.3205), AXLE = V(0, 0.015, -0.302), MOON = V(0, 0.015 - 0.1085, -0.302), HIGH = -0.058, LOW = -0.1029, SCALE = 1.36;
let KIT = null, wait = null;
const FACE = { uFace: { value: null }, uFaceN: { value: null }, uHand: { value: null }, uHandN: { value: null } };
const model = (u) => assetBuffer(u).then((b) => new Promise((ok, no) => gltfLoader().parse(b, '', ok, no))), sheet = (u, k, srgb) => { const i = new Image(); i.src = assetUrl(u); return i.decode().then(() => { let p = i; if ((GFX.gunTex ?? 2048) < 1024) { p = document.createElement('canvas'); p.width = i.width >> 1; p.height = i.height >> 1; p.getContext('2d').drawImage(i, 0, 0, p.width, p.height); } const t = new THREE.Texture(p); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; t.needsUpdate = true; FACE[k].value = t; }); };
export function loadHeadsman() { return (wait ??= typeof document === 'undefined' ? Promise.resolve(null) : Promise.all([model(glb), model(faceGlb), sheet(faceMap, 'uFace', true), sheet(faceRelief, 'uFaceN'), sheet(handMap, 'uHand', true), sheet(handRelief, 'uHandN')]).then((R) => { const K = {}; for (const r of R) if (r) { r.scene.updateMatrixWorld(true); r.scene.traverse((o) => { if (o.isMesh) K[o.name.replace(/_\d+$/, '')] = o; }); } return (KIT = build(K)); }).catch((e) => { console.warn('headsman glb', e); wait = null; return null; })); }
export const headsmanReady = () => !!KIT;
function tag(o, part, mirror) {
  const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'uv'].includes(k)) g.deleteAttribute(k);
  const n = g.attributes.position.count, c = g.attributes.color, C = new Float32Array(n * 3); for (let i = 0; i < n; i++) { C[i * 3] = c ? c.getX(i) : 1; C[i * 3 + 1] = c ? c.getY(i) : 0; C[i * 3 + 2] = c ? c.getZ(i) : 0; } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); if (!g.index) g.setIndex([...Array(n).keys()]);
  if (mirror) { const p = g.attributes.position, m = g.attributes.normal, I = g.index.array; for (let i = 0; i < n; i++) { p.setX(i, -p.getX(i)); m.setX(i, -m.getX(i)); if (o.material.name === 'hand') C[i * 3] *= -1; } for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } }
  return mark(g, KIND[o.material.name.replace(/\.\d+$/, '')] ?? 0, part);
}
function mark(g, kind, part) { const n = g.attributes.position.count, u = (kind === KIND.face || kind === KIND.hand) && g.attributes.uv, uv = new Float32Array(n * 2); if (u) for (let i = 0; i < n; i++) { uv[i * 2] = u.getX(i); uv[i * 2 + 1] = u.getY(i); } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(n).fill(kind), 1)); g.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(n).fill(part), 1)); return g; }
/** A rope along a line, laid of three: the wear of its strands is in the blue of the vertex. */
export function rope(at, n, r, lay, M = 9) {
  const P = [], N = [], C = [], I = [], q = V(), t = V(), u = V(), w = V(), a = V(); let len = 0; at(0, a);
  for (let i = 0; i <= n; i++) { const k = i / n; at(k, q); len += q.distanceTo(a); a.copy(q); at(Math.min(1, k + 1e-3), t); at(Math.max(0, k - 1e-3), w); t.sub(w).normalize(); u.set(0.2, 0.1, 1).cross(t).normalize(); w.crossVectors(t, u); for (let j = 0; j < M; j++) { const g = j / M * 2 * Math.PI, s = 0.5 + 0.5 * Math.cos(3 * g - len * lay), R = r * (0.84 + 0.22 * s), x = u.x * Math.cos(g) + w.x * Math.sin(g), y = u.y * Math.cos(g) + w.y * Math.sin(g), z = u.z * Math.cos(g) + w.z * Math.sin(g); P.push(q.x + x * R, q.y + y * R, q.z + z * R); N.push(x, y, z); C.push(0.35 + 0.65 * s, 0.2, s); } if (i < n) for (let j = 0; j < M; j++) { const b = i * M, e = (j + 1) % M; I.push(b + j, b + e, b + M + j, b + e, b + M + e, b + M + j); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
}
function build(K) {
  const eye = (e) => { const g = new THREE.SphereGeometry(ER, 20, 14); g.translate(EYE.x * e, EYE.y, EYE.z); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return mark(g, KIND.eye, B.head); };
  const loop = mark(rope((k, o) => { const a = 0.6 + k * 2 * Math.PI * 1.75; return o.set(Math.cos(a) * 0.0146, Math.sin(a) * 0.0146, -0.0070 + 0.0030 * k * 1.75); }, 96, 0.0016, 1300), KIND.rope, B.noose), knot = mark(rope((k, o) => { const a = k * 2 * Math.PI * 4; return o.set(0.0166 + Math.cos(a) * 0.0026, -0.0010 - 0.0120 * k, -0.0052 + Math.sin(a) * 0.0026); }, 56, 0.0014, 1500), KIND.rope, B.noose);
  const all = [tag(K.grip, 0), tag(K.frame, 0), tag(K.barrel, 0), tag(K.leaf, B.leafR), tag(K.irons, B.leafR), tag(K.leaf, B.leafL, true), tag(K.irons, B.leafL, true), tag(K.tired, B.pawR), tag(K.pulling, B.pawL, true), tag(K.rails, B.rails), tag(K.blade, B.blade), tag(K.face, B.head), tag(K.sewn, B.head), tag(K.hood, B.hood), tag(K.cord, B.hood), eye(-1), eye(1), loop, knot];
  const guest = [tag(K.face, B.head), tag(K.hood, B.hood), tag(K.cord, B.hood), eye(-1), eye(1)];
  return { hood: mergeGeometries([tag(K.hood, 0), tag(K.cord, 0)]), eyes: mergeGeometries([eye(-1), eye(1)]), guest: mergeGeometries(guest), rails: tag(K.rails, 0), blade: tag(K.blade, 0), body: mergeGeometries(all), drum: tag(K.drum, 0), trigger: tag(K.trigger, 0) };
}

/** The frame and the blade alone, for what falls out in the world (blockMarks.js). */
export const machine = () => (KIT ? { rails: KIT.rails, blade: KIT.blade } : null);
/** The hood and what looks out of it, for the one who wears it in the world (hangman.js) and for those it is left of (deathMarks.js). */
export const attire = () => (KIT ? { hood: KIT.hood, eyes: KIT.eyes } : null);

// ---- what the two of them know of each other
/** wear: which gun has the hood; q: how far the changing of places has gone, 0..1 */
export const MEN = { wear: 0, q: 0, of: [0, 1].map(() => ({ uB: { value: Array.from({ length: NB }, () => new THREE.Matrix4()) }, uRole: { value: 0 }, uX: { value: 0 }, uOver: { value: new THREE.Matrix4() }, uLift: { value: V(0, 0, 0) }, uGaze: { value: V(0, 0, 1) }, uFear: { value: 0 }, uTaut: { value: 0 } })) };
const E = new THREE.Euler(0, 0, 0, 'YXZ'), q0 = new THREE.Quaternion(), p0 = V(0, 0, 0), s0 = V(1, 1, 1), mA = new THREE.Matrix4(), mB = new THREE.Matrix4(), ONE = V(1, 1, 1), ZERO = 1e-4;
const put = (m, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => m.compose(p0.set(x, y, z), q0.setFromEuler(E.set(rx, ry, rz)), s0.setScalar(s));
const slam = (x) => { x = Math.min(1, Math.max(0, x)); return x < 0.78 ? (x / 0.78) ** 3 : 1 - 0.10 * Math.sin((x - 0.78) / 0.22 * Math.PI); };      // iron on iron: it comes back a little
const POSE = { nod: 0, turn: 0, lean: 0, blade: 0, fear: 0, strain: 0, fold: 0, wake: 1, swing: 0 }, MENS = [{ ...POSE }, { ...POSE }];
/** Where everything on gun h is. role: 1 the executioner; the other numbers 0..1 */
function lay(h, sd, t) {
  const U = MEN.of[h], M = U.uB.value, P = MENS[h], q = MEN.q, giver = h === MEN.wear, shut = giver ? slam(lin(q, 0.60, 0.88)) : (1 - seg(q, 0.12, 0.42)) * slam(lin(P.wake, 0.52, 0.72)), hand = giver ? seg(q, 0.86, 1) : (1 - lin(q, 0, 0.14)) * seg(P.wake, 0.70, 0.90), down = giver ? 1 - seg(q, 0.40, 0.66) : slam(lin(q, 0.64, 0.92)), rail = down * (1 - P.fold) * slam(lin(P.wake, 0.22, 0.50));
  U.uRole.value = giver ? 1 - seg(q, 0.30, 0.86) : seg(q, 0.22, 0.80); const f = P.fear, s1 = Math.sin(t * 61 + h * 2) * f, s2 = Math.sin(t * 47 + 1) * f, s3 = Math.sin(t * 73 + 2) * f;
  put(M[B.head], 0.00035 * s1, 0.080 + 0.0002 * s2 - 0.002 * P.nod, 0.036 + 0.0015 * P.strain, -0.30 + 0.10 * P.nod + 0.012 * s2, P.turn + 0.014 * s1, P.lean + 0.012 * s3); const under = giver ? 1 - seg(q, 0.10, 0.26) : seg(q, 0.64, 0.80); if (under > 0) M[B.head].multiply(put(mB, 0, 0.0026 * under, 0)).scale(s0.set(1 - 0.08 * under, 1 - 0.04 * under, 1 - 0.06 * under));      /* the hood is tight */
  for (const e of [1, -1]) {      // the boards: shut they stand out on either side, open they lie along his flanks
    const m = M[e > 0 ? B.leafR : B.leafL], a = (1 - shut) * 1.5708 + shut * (0.10 * P.strain * Math.sin(t * 9 + e)) * 0.25; put(m, e * (0.0185 + 0.0092 * (1 - shut) ** 0.7), 0.0605, 0.006 + 0.0006 * s1 * shut, 0, e * a, 0);
    const w = M[e > 0 ? B.pawR : B.pawL]; if (hand < 0.01) put(w, e * 0.008, 0.06, -0.01, 0, 0, 0, ZERO); else { const g = 0.0014 * P.strain; mA.copy(m); put(mB, e * 0.0245, 0.001 + 0.0003 * s2, -0.026 * (1 - hand) + g, 0.10 * P.strain + 0.05 * s1, e * 0.12 * P.strain, e * 0.06 * s3); mB.multiply(put(M[B.blade], e * -0.0245, -0.001, 0, 0, 0, 0)); mB.scale(s0.setScalar(0.55 + 0.45 * hand)); w.multiplyMatrices(mA, mB); }
  }
  put(M[B.rails], AXLE.x, AXLE.y, AXLE.z, -1.5708 * (1 - rail) - P.swing * rail); M[B.blade].copy(M[B.rails]).multiply(put(mB, 0, LOW + (HIGH - LOW) * P.blade, 0.0002 * s1));
  put(M[B.hood], 0, 0.0815, 0.0365 + 0.0015 * P.strain, -0.30 + 0.10 * P.nod, P.turn, P.lean); if (!giver) M[B.hood].scale(s0.setScalar(ZERO)); U.uX.value = giver ? lin(q, 0.02, 0.74) : 0;
  const n = M[B.noose]; put(n, THROAT.x, THROAT.y, THROAT.z, 0, 0, sd > 0 ? Math.PI - 0.5 : 0.5); if (giver) n.scale(s0.setScalar(ZERO)); U.uFear.value = f; U.uTaut.value = P.strain;
}
/** The noose goes the other way: off over the one muzzle, on over the other. a: whose it was. */
function noose(guns, a, b, q) {
  const x = lin(q, 0.10, 0.66); if (x <= 0 || x >= 1) { const w = x >= 1 ? b : a, o = 1 - w, M = MEN.of[w].uB.value[B.noose]; put(M, THROAT.x, THROAT.y, THROAT.z, 0, 0, SIDE[w] > 0 ? Math.PI - 0.5 : 0.5); MEN.of[o].uB.value[B.noose].scale(s0.setScalar(ZERO)); return; }
  const off = seg(x, 0, 0.32), on = seg(x, 0.68, 1), k = seg(x, 0.22, 0.78), wide = 1 + 0.45 * seg(x, 0, 0.12) * (1 - seg(x, 0.90, 1)), at = (w, z) => put(mB, 0, THROAT.y, THROAT.z - 0.062 * z, 0, 0, SIDE[w] > 0 ? Math.PI - 0.5 : 0.5).premultiply(guns[w]);
  at(a, off).decompose(nP, nQ, nS); at(b, 1 - on).decompose(p0, q0, s0); nP.lerp(p0, k); nP.y -= 0.10 * Math.sin(Math.PI * k); nQ.slerp(q0, k); mA.compose(nP, nQ, nS.multiplyScalar(wide)); mB.copy(guns[a]).invert(); MEN.of[a].uB.value[B.noose].multiplyMatrices(mB, mA); MEN.of[b].uB.value[B.noose].scale(s0.setScalar(ZERO));
}
const nP = V(0, 0, 0), nQ = new THREE.Quaternion(), nS = V(1, 1, 1), SIDE = [-1, 1];
const still = () => { for (let h = 0; h < 2; h++) { MENS[h].blade = h === MEN.wear ? 0.8 : 0; lay(h, SIDE[h], 0); } }; still();

// ---- the skin of it all
const VERT = `attribute float aK, aB; varying float vK, vB; varying vec3 vOb, vOn; uniform mat4 uB[${NB}]; uniform mat4 uOver; uniform vec3 uLift; uniform float uX, uT, uShot, uTaut, uFear; varying vec2 vFace;
  vec3 cloth(vec3 p) { float low = clamp((-0.012 - p.y) / 0.040, 0.0, 1.0), tip = clamp((-p.z - 0.018) / 0.05, 0.0, 1.0); return p + vec3(sin(uT * 1.3 + p.z * 90.0), 0.0, sin(uT * 1.7 + p.x * 120.0)) * 0.0011 * low + vec3(sin(uT * 0.9) * 0.0016, -0.0030 * uShot, 0.0) * tip; }
  float ss(float a, float b, float x) { x = clamp((x - a) / (b - a), 0.0, 1.0); return x * x * (3.0 - 2.0 * x); }
  // YANKED: a fist takes it by the crown, the hem still holds round the neck and it is drawn out long; the hem snaps loose, the empty hide whips across after the fist, opens, and is dragged down over the other one until it sits. w: how much of it is over there already
  vec4 haul(vec3 p) { float tip = clamp((-p.z - 0.018) / 0.05, 0.0, 1.0), hg = clamp(max((p.y + 0.052) / 0.084, tip * 0.8), 0.0, 1.0), lo = 1.0 - hg, up = ss(0.02, 0.22, uX), off = ss(0.24 + 0.03 * hg, 0.33, uX), k = ss(0.29 + 0.07 * lo, 0.62 + 0.07 * lo, uX), mid = 4.0 * k * (1.0 - k);
    float dn = pow(clamp((uX - 0.655 - 0.03 * hg) / 0.17, 0.0, 1.0), 2.2), after = clamp((uX - 0.84) / 0.16, 0.0, 1.0), sit = step(0.84, uX) * (1.0 - after) * (1.0 - after), taut = up * (1.0 - off), air = ss(0.27, 0.38, uX) * (1.0 - ss(0.60, 0.72, uX)), fist = ss(0.0, 0.10, uX) * (1.0 - ss(0.74, 0.86, uX)), top = ss(0.62, 1.0, hg);
    vec3 c = cloth(p); float an = atan(c.x, c.z + 0.003), pleat = sin(an * 9.0 + c.y * 60.0); c.xz *= 1.0 - 0.17 * taut * sin(3.1416 * hg) + 0.030 * taut * pleat * hg; c.xz *= 1.0 - air * (0.30 - 0.10 * pleat); c.xz *= 1.0 + 0.16 * lo * ss(0.58, 0.70, uX) * (1.0 - dn);
    c.xz = mix(c.xz, c.xz * (0.50 + 0.10 * pleat) + vec2(0.0, -0.004), fist * top); c.y += 0.012 * fist * top - 0.016 * air * lo - (0.011 * cos(after * 14.0) * lo + 0.002) * sit; c.xz *= 1.0 - 0.05 * sit * sin(3.1416 * hg);
    float a = mix(up * 0.55 * hg * hg, 1.0, off) + 0.26 * lo * sin(3.1416 * clamp((uX - 0.29) / 0.17, 0.0, 1.0)); return vec4((uB[${B.hood}] * vec4(c, 1.0)).xyz * (1.0 - k) + (uOver * vec4(c, 1.0)).xyz * k + uLift * a * (1.0 - dn) * (1.0 - 0.50 * mid), k); }
  mat3 bone() { return mat3(uB[int(aB + 0.5)]); }
  // what he bites with stands out and lets go; the lips pull at the thread
  vec3 alive(vec3 p) { return p + normal * ${HS.toFixed(3)} * color.r * uTaut * (0.012 + 0.010 * sin(uT * 2.7)) + vec3(0.0, ${HS.toFixed(3)} * color.g * uFear * 0.004 * sin(uT * 23.0 + p.x * 900.0), 0.0); }
  vec3 grasp(vec3 p) { return p + color * (0.85 * uTaut + 0.05 * sin(uT * 0.9 + aB * 2.0) + uFear * (0.10 + 0.05 * sin(uT * 31.0 + p.x * 260.0))); }      // colour of a hand: the way each point goes when the fist closes`;
function flesh(env, U) {
  const m = new THREE.MeshPhysicalMaterial({ name: 'headsman', vertexColors: true, roughness: 0.5, metalness: 0, envMap: env, envMapIntensity: 1.5, clearcoat: 1, clearcoatRoughness: 0.14, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${VERT}`).replace('#include <beginnormal_vertex>', `mat3 bn = bone(); if (uX > 0.0 && aB > ${B.hood - 0.5} && aB < ${B.hood + 0.5}) { float k = haul(position).w; bn = bn * (1.0 - k) + mat3(uOver) * k; } vec3 objectNormal = normalize(bn * normal);`)
      .replace('#include <begin_vertex>', `vOb = position; vOn = normal; vK = aK; vB = aB; vFace = uv; vec3 transformed; if (aB > ${B.hood - 0.5} && aB < ${B.hood + 0.5}) { if (uX > 0.0) transformed = haul(position).xyz; else transformed = (uB[${B.hood}] * vec4(cloth(position), 1.0)).xyz; } else transformed = (uB[int(aB + 0.5)] * vec4(abs(aK - ${KIND.face}.0) < 0.5 ? alive(position) : abs(aK - ${KIND.hand}.0) < 0.5 ? grasp(position) : position, 1.0)).xyz;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vK, vB; varying vec3 vOb, vOn; varying vec2 vFace; uniform mat3 normalMatrix; uniform mat4 uB[${NB}]; uniform sampler2D uFace, uFaceN, uHand, uHandN; uniform float uRole, uFear, uShot, uX; uniform vec3 uGaze; ${NOISE}`).replace('#include <color_fragment>', '')
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      float mBump = 0.0, hCoat = 0.5; vec3 hN = vec3(0.0); { vec3 on = normalize(vOn), g = tri(vOb * 9.0, on), h = tri(vOb * 34.0 + 0.3, on), b = tri(vOb * 3.1 + 0.6, on); float ao = vColor.r, dirt = vColor.g, ridge = vColor.b, r = 0.5, mt = 0.0; vec3 c;
        float line = (vOb.z + 0.35) / 0.46, role = smoothstep(-0.05, 0.05, uRole * 1.24 - 0.12 - line - 0.16 * (g.r - 0.5));      // soot creeps up the one, lime runs down the other
        if (vK < 0.5) {
          float own = step(vB, 0.5), black = mix(1.0, role, own), rust = smoothstep(0.50, 0.68, 0.55 * g.g + 0.45 * h.r + 0.20 * dirt - 0.10 * ridge), sc = smoothstep(0.50, 0.66, h.g);
          vec3 ir = mix(vec3(0.016, 0.0155, 0.017), vec3(0.120, 0.117, 0.118), smoothstep(0.52, 0.95, ridge) * (0.5 + 0.7 * h.r)); ir *= 0.55 + 0.9 * g.b; ir = mix(ir, vec3(0.040, 0.017, 0.009) * (0.5 + h.r), 0.55 * rust); ir = mix(ir, vec3(0.006, 0.005, 0.004), 0.85 * smoothstep(0.52, 0.28, ao)); float ri = mix(0.42 + 0.26 * h.g, 0.80, rust);
          // whitewash over iron: thick in the corners, gone on every edge, and it ran while it was wet
          float run = texture2D(uGr, vec2(vOb.z * 21.0 + vOb.x * 9.0, vOb.y * 2.6)).r, fl = tri(vOb * 80.0 + 0.7, on).b, off = smoothstep(0.58, 0.78, ridge * 0.72 + fl * 0.26 + 0.20 * (g.g - 0.5)), thin = smoothstep(0.40, 0.75, 0.5 * g.b + 0.5 * tri(vOb * vec3(13.0, 13.0, 3.0), on).r), chip = 0.60 * thin * smoothstep(0.42, 0.62, fl) + 0.22 * thin; vec3 wh = mix(vec3(0.200, 0.190, 0.168), vec3(0.365, 0.355, 0.325), 0.45 * run + 0.30 * h.b + 0.25 * fl); wh = mix(wh, vec3(0.135, 0.105, 0.070), 0.65 * smoothstep(0.55, 0.30, ao)); wh = mix(wh, vec3(0.170, 0.095, 0.050), 0.60 * smoothstep(0.56, 0.72, g.g) * smoothstep(0.35, 0.65, run)); float bare = max(off, chip) * (1.0 - 0.75 * step(abs(vOb.z + 0.1753), 0.078) * step(vOb.y, 0.047));
          vec3 pc = mix(wh, ir * 1.15, bare); c = mix(pc, ir, black); mt = mix(bare * 0.8 * (1.0 - rust), 0.86 * (1.0 - 0.8 * rust), black); r = mix(mix(0.78, ri, bare), ri, black); mBump = 0.7 * sc * black + (1.0 - black) * (0.8 * (1.0 - bare) + 0.4 * run + 0.25 * h.g); hCoat = mix(0.03, 0.20 * (1.0 - rust) * smoothstep(0.40, 0.65, b.r), black); }
        else if (vK < 1.5) { float fib = tri(vec3(vOb.x * 5.0, vOb.y * 70.0, vOb.z * 60.0), on).g, st = smoothstep(0.42, 0.62, g.r); c = mix(vec3(0.030, 0.021, 0.014), vec3(0.150, 0.112, 0.074), fib * 0.75 + 0.25 * h.r); c = mix(c, vec3(0.200, 0.180, 0.148), 0.55 * ridge * h.b); float hole = length(vOb.xy - vec2(sign(vOb.x) * 0.0245, 0.001)); c = mix(c, vec3(0.024, 0.014, 0.010), 0.8 * smoothstep(0.0150, 0.0092, hole) * (0.5 + 0.5 * st)); c *= 0.75 + 0.5 * g.b; r = 0.72 - 0.20 * smoothstep(0.0135, 0.0095, hole); mBump = 1.2 * fib + 0.4 * h.g; hCoat = 0.06; }
        else if (vK < 2.5) { float fib = tri(vOb * vec3(60.0, 110.0, 60.0), on).g, own = step(vB, 0.5), black = own * role; c = mix(vec3(0.060, 0.043, 0.024), vec3(0.275, 0.218, 0.140), 0.55 * ridge + 0.45 * fib); c = mix(c, vec3(0.090, 0.060, 0.034), 0.6 * smoothstep(0.45, 0.70, g.g)); c = mix(c, mix(vec3(0.0055, 0.0045, 0.0040), vec3(0.036, 0.028, 0.022), ridge * fib * 1.3), black); r = mix(0.88, 0.74 + 0.16 * fib, black); mBump = 1.1 * fib; hCoat = 0.0;
          if (own > 0.5) { float u = vOb.y * 0.95 - (vOb.z - 0.07) * 0.28, hide = step(-0.0668, u) * step(u, 0.0160), gn = tri(vOb * 70.0 + 0.2, on).r, worn = smoothstep(0.42, 0.95, ridge + 0.40 * (h.r - 0.5)), palm = smoothstep(0.42, 0.62, g.b);      // the strip: split hide, flesh side out, black from hands where they hold it and rubbed bare on every edge
            vec3 ra = mix(vec3(0.072, 0.046, 0.029), vec3(0.150, 0.102, 0.066), 0.55 * g.r + 0.45 * gn); ra = mix(ra, vec3(0.285, 0.222, 0.155), 0.75 * worn); ra = mix(ra, vec3(0.040, 0.025, 0.017), 0.65 * palm * (1.0 - worn)); vec3 bl = mix(vec3(0.0130, 0.0100, 0.0088), vec3(0.044, 0.033, 0.027), 0.5 * g.r + 0.5 * gn); bl = mix(bl, vec3(0.150, 0.108, 0.080), 0.75 * worn); vec3 st = mix(ra, bl, black); st *= 0.80 + 0.40 * h.b; st = mix(st, vec3(0.006, 0.0045, 0.004), 0.90 * smoothstep(0.66, 0.36, ao)); c = mix(c, st, hide); r = mix(r, 0.80 + 0.14 * gn - 0.10 * worn, hide); mBump = mix(mBump, 0.9 * gn + 0.5 * h.g, hide); } }
        else if (vK < 3.5) { vec2 cr = cell(vOb.xy * vec2(230.0, 210.0) + vOb.z * 120.0 + g.rg * 1.4); float gr = (1.0 - smoothstep(0.0, 0.30, cr.x)) * smoothstep(0.35, 0.6, h.b), worn = smoothstep(0.50, 0.92, ridge * 0.75 + 0.35 * h.r); c = mix(vec3(0.0105, 0.0078, 0.0068), vec3(0.040, 0.0275, 0.0210), 0.6 * g.r + 0.4 * h.b); c = mix(c, vec3(0.130, 0.090, 0.064), 0.75 * worn); c = mix(c, vec3(0.056, 0.047, 0.041), 0.45 * smoothstep(0.48, 0.70, b.g)); c = mix(c, vec3(0.006, 0.0045, 0.004), 0.5 * gr); float salt = smoothstep(0.64, 0.76, g.b) * h.b; c = mix(c, vec3(0.080, 0.070, 0.062), 0.45 * salt); r = 0.60 + 0.16 * h.g + 0.14 * worn; mBump = -0.35 * gr + 0.5 * h.g + 0.5 * tri(vOb * 90.0, on).r; hCoat = 0.035 * (1.0 - worn); if (!gl_FrontFacing) { c *= 0.45; hCoat = 0.0; } }
        else if (vK < 4.5) { vec3 re = texture2D(uHandN, vFace).rgb; c = texture2D(uHand, vFace).rgb; ao = 1.0; r = mix(0.74, 0.22, re.b); hCoat = re.b * re.b * 0.8;      // his hands, painted too; the grain runs along the sheet, for the two are bent differently
          vec3 px = dFdx(vOb), py = dFdy(vOb), l = on; vec2 ux = dFdx(vFace), uy = dFdy(vFace), t = re.rg * 2.0 - 1.0; float s = sign(ux.x * uy.y - ux.y * uy.x); vec3 a = (px * uy.y - py * ux.y) * s, d = (py * ux.x - px * uy.x) * s; a -= l * dot(a, l); d -= l * dot(d, l); a /= max(length(a), 1e-12); d /= max(length(d), 1e-12); float k = clamp(dot(a, d), -0.8, 0.8); t = (t - k * t.yx) / (1.0 - k * k);
          hN = normalize(normalMatrix * (mat3(uB[int(vB + 0.5)]) * (a * t.x + d * t.y + l * sqrt(max(0.04, 1.0 - dot(t, t)))))); }
        else if (vK < 6.5) { float tw = 0.5 + 0.5 * sin(vOb.y * 5200.0 + vOb.x * 2600.0); c = mix(vec3(0.010, 0.007, 0.006), vec3(0.085, 0.060, 0.044), tw * (0.3 + 0.9 * h.g)) * ao; r = 0.90; hCoat = 0.0; mBump = 0.8 * tw; }      // waxed, and wet through
        else if (vK < 7.5) {   // ground by hand, never cleaned; only the edge is
          float e = (vOb.x + 0.0232) * 0.34, ed = vOb.y - e, sm = tri(vOb * vec3(9.0, 60.0, 9.0), on).g; c = mix(vec3(0.150, 0.150, 0.154), vec3(0.400, 0.402, 0.410), 0.5 * sm + 0.3 * h.r); float st = smoothstep(0.48, 0.64, 0.6 * g.g + 0.4 * h.r); c = mix(c, vec3(0.042, 0.022, 0.015), 0.80 * st * smoothstep(0.003, 0.009, ed)); c = mix(c, vec3(0.018, 0.017, 0.018), 0.85 * smoothstep(0.0285, 0.0300, vOb.y)); c = mix(c, vec3(0.66, 0.67, 0.69), smoothstep(0.0070, 0.0050, ed) * (0.75 + 0.25 * sm)); mt = 0.92; r = mix(0.46 + 0.20 * sm, 0.68, st * smoothstep(0.004, 0.010, ed)); mBump = 0.5 * sm; hCoat = 0.15; }
        else if (vK < 8.5) { vec3 re = texture2D(uFaceN, vFace).rgb; c = texture2D(uFace, vFace).rgb; ao = 1.0; r = mix(0.74, 0.20, re.b); hCoat = re.b * re.b * 0.8;      // the man himself: he is painted, not computed
          c *= 1.0 - 0.92 * smoothstep(0.90, 1.0, uRole) * smoothstep(0.30, 0.05, uX) * (1.0 - smoothstep(0.0, 0.006, vOb.z) * smoothstep(-0.007, -0.003, vOb.y));      // no light comes under the hood but by the eyes
          vec2 t = re.rg * 2.0 - 1.0; vec3 l = on, a = normalize(cross(vec3(0.0, 1.0, 0.0), l)); mat3 bo = mat3(uB[${B.head}]); hN = normalize(normalMatrix * (bo * (a * t.x + cross(l, a) * t.y + l * sqrt(max(0.04, 1.0 - dot(t, t)))))); }
        else { vec3 n = normalize(vOb - vec3(sign(vOb.x) * ${EYE.x.toFixed(5)}, ${EYE.y.toFixed(5)}, ${EYE.z.toFixed(5)})), e = normalize(uGaze); float d = length(n - e), ir = 1.0 - smoothstep(0.42, 0.50, d), pu = 1.0 - smoothstep(mix(0.24, 0.15, uFear), mix(0.29, 0.19, uFear), d), an = atan(dot(n, vec3(0.0, 1.0, 0.0)), n.x); float w1 = abs(sin(an * 7.0 + 1.1 * sin(d * 13.0 + an * 3.0))), w2 = abs(sin(an * 15.0 + 1.6 * sin(d * 21.0 - an * 5.0))), ves = max(1.0 - smoothstep(0.02, 0.17, w1), 0.7 - 0.7 * smoothstep(0.02, 0.22, w2)) * smoothstep(0.50, 0.85, d); c = mix(vec3(0.250, 0.235, 0.215), vec3(0.220, 0.105, 0.088), 0.65 * smoothstep(0.35, 0.95, abs(n.x)) + 0.10); c = mix(c, vec3(0.150, 0.018, 0.015), 0.85 * ves); c = mix(c, mix(vec3(0.060, 0.075, 0.075), vec3(0.150, 0.170, 0.160), texture2D(uGr, vec2(an * 1.6, 0.3)).r) * (0.5 + d), ir); c = mix(c, vec3(0.004), pu); c = mix(c, vec3(0.012), 0.8 * smoothstep(0.38, 0.47, d) * ir); c *= mix(0.40, 0.92, smoothstep(0.50, 0.05, n.y)); r = 0.10; hCoat = 1.0; ao = 1.0; }
        diffuseColor.rgb = c * (0.30 + 0.70 * ao); roughnessFactor = clamp(r, 0.05, 1.0); metalnessFactor = mt; }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (dot(hN, hN) > 0.5) normal = nonPerturbedNormal = hN * faceDirection;\n' + BUMP('0.00022')).replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= hCoat;');
  };
  m.customProgramCacheKey = () => 'headsman4'; return carve(m, 'sayonara', { place: PLACES.headsman, old: true, pos: 'vOb', where: '&& vK < 0.5 && vB < 0.5' });
}
/** A rope the graphics card hangs: from uP0 to uP1, uSag deep, three strands. */
function cordOf(env) {
  const U = { uP0: { value: V(0, 0, 0) }, uP1: { value: V(0, 0, 0) }, uSag: { value: 0 }, uR: { value: 0.0024 }, uTwang: { value: 0 }, uLen: { value: 1 }, uT: SKIN.time }, N = 40, W = 8, P = [], I = []; for (let i = 0; i <= N; i++) for (let j = 0; j < W; j++) P.push(i / N, j / W * 2 * Math.PI, 0); for (let i = 0; i < N; i++) for (let j = 0; j < W; j++) { const a = i * W + j, b = i * W + (j + 1) % W; I.push(a, b, a + W, b, b + W, a + W); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(P.length).fill(0.577), 3)); g.setIndex(I);
  const m = new THREE.MeshStandardMaterial({ name: 'headrope', color: 0xffffff, roughness: 0.85, envMap: env, envMapIntensity: 0.9 });
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nuniform vec3 uP0, uP1; uniform float uSag, uR, uTwang, uLen, uT; varying vec2 vR;
    vec3 hang(float k) { float h = 4.0 * k * (1.0 - k); return mix(uP0, uP1, k) + vec3(0.0, -uSag * h, 0.0) + vec3(0.2, 1.0, 0.5) * uTwang * sin(uT * 95.0) * sin(k * 6.2832 * 1.5) + vec3(0.0, 0.0, uSag * 0.10 * h * sin(uT * 1.1)); }`)
    .replace('#include <beginnormal_vertex>', 'float rk = position.x; vec3 rt = normalize(hang(min(1.0, rk + 0.01)) - hang(max(0.0, rk - 0.01)) + vec3(1e-6)), ru = normalize(cross(vec3(0.03, 0.1, 1.0), rt)), rw = cross(rt, ru), objectNormal = ru * cos(position.y) + rw * sin(position.y); vR = vec2(rk * uLen, position.y);')
    .replace('#include <begin_vertex>', 'float rs = 0.5 + 0.5 * cos(3.0 * position.y - rk * uLen * 640.0); vec3 transformed = hang(rk) + objectNormal * uR * (0.86 + 0.18 * rs);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vR;').replace('#include <color_fragment>', 'float rs = 0.5 + 0.5 * cos(3.0 * vR.y - vR.x * 640.0), rf = 0.5 + 0.5 * sin(vR.x * 5200.0 + vR.y * 9.0); diffuseColor.rgb = mix(vec3(0.034, 0.025, 0.015), vec3(0.340, 0.280, 0.190), rs * (0.65 + 0.35 * rf)) * (0.75 + 0.25 * sin(vR.x * 37.0));'); };
  m.customProgramCacheKey = () => 'headrope1'; const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.userData.noSkin = true;
  return { mesh, set(a, b, sag, r, twang) { U.uP0.value.copy(a); U.uP1.value.copy(b); U.uSag.value = sag; U.uR.value = r; U.uTwang.value = twang; U.uLen.value = a.distanceTo(b) + 1.6 * sag; mesh.visible = r > 1e-4; } };
}
const mats = new Map();
const matsOf = (env) => { let M = mats.get(env ?? 0); if (!M) { const U = { uGr: { value: grungeTexture() }, uT: SKIN.time, uKill: SKIN.kill, uShot: SKIN.shot, uFold: SKIN.fold, ...FACE }; M = [0, 1].map((i) => flesh(env, { ...U, ...MEN.of[i] })); mats.set(env ?? 0, M); } return M; };
export function growHeadsman(gun, side, env) {
  const m = matsOf(env)[side], out = [], add = (g, to) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.userData.noSkin = o.userData.shell = true; to.add(o); out.push(o); }; add(KIT.body, gun); add(KIT.drum, gun.getObjectByName('cylinder')); add(KIT.trigger, gun.getObjectByName('trigger')); return out;
}

/** While something else is in the hands: the end of a rope comes creeping in at the lower corner, and after it a hood looks out, at what you are holding, at you, and goes back down. */
export function makeGuest(env) {
  const root = new THREE.Group(), U = { uB: { value: Array.from({ length: NB }, () => new THREE.Matrix4()) }, uRole: { value: 1 }, uX: { value: 0 }, uOver: { value: new THREE.Matrix4() }, uLift: { value: V(0, 0, 0) }, uGaze: { value: V(0, 0, 1) }, uFear: { value: 0 }, uTaut: { value: 0 } }, m = flesh(env, { uGr: { value: grungeTexture() }, uT: SKIN.time, uKill: SKIN.kill, uShot: SKIN.shot, uFold: SKIN.fold, ...FACE, ...U }), he = new THREE.Mesh(KIT.guest, m), cord = cordOf(env), a = V(0, 0, 0), b = V(0, 0, 0); he.frustumCulled = false; he.userData.noSkin = true; root.add(he, cord.mesh); root.visible = false; let wait = 7, at = -1, w = 0, gx = 0, gy = 0;
  return { root, /** now: come at once (previews) */ now() { wait = 0; at = 0; }, update(t, dt, on, asp) {
    if (at < 0) { wait -= on ? dt : 0; if (!on) wait = Math.max(wait, 5); if (wait < 0) at = 0; else if (w < 0.002) { root.visible = false; return; } } else { at += dt; if (at > 6.4 || !on) { at = -1; wait = 16 + Math.random() * 14; } }
    const rise = at < 0 ? 0 : seg(at, 1.5, 2.7) * (1 - seg(at, 5.1, 5.7)), come = at < 0 ? 0 : seg(at, 0, 1.6) * (1 - seg(at, 5.5, 6.3)); w += (Math.max(rise, come * 0.02) - w) * (1 - Math.exp(-dt * (at < 0 ? 12 : 9))); root.visible = true;
    const x = -0.366 * Math.min(1.9, asp), y = -0.42 + 0.078 * w + 0.004 * Math.sin(t * 1.3), l = at > 2.6 && at < 3.7 ? 1 : 0, g = 1 - Math.exp(-dt * 12); gx += ((l ? 0.55 : 0.18) - gx) * g; gy += ((l ? 0.05 : 0.30) - gy) * g; U.uGaze.value.set(gx, gy, 1).normalize(); const lean = -0.20 + 0.10 * w; put(U.uB.value[B.head], x, y, -0.80, 0.10, 0.35 + gx * 0.4, lean, 1.45); s0.set(0.93, 1, 0.97); U.uB.value[B.hood].copy(U.uB.value[B.head]); U.uB.value[B.head].scale(s0);
    const cr = at < 0 ? w * 20 : come, k = Math.min(1, cr), hump = 0.5 + 0.5 * Math.sin(at * 5.2); a.set(x - 0.06, -0.46, -0.72); b.set(x + 0.05 + 0.125 * k + 0.014 * hump * k, -0.352 - 0.10 * (1 - k) + 0.010 * Math.sin(at * 2.6), -0.72); cord.set(a, b, -0.030 - 0.022 * (1 - hump), k > 0.02 ? 0.0052 : 0, 0);
  } };
}

// ---- in the air. Two ways to stand: A, the throat of the one in the frame of the other, seen from the side; C, side by side with their backs to the hunter, face beside hood
const qH = new THREE.Quaternion(), w0 = V(0, 0, 0), SPOT = V(0, -0.300, -1.24);
function poseA(head, sd, o, sep, sway) { E.set(head ? -0.03 : 0.05 + 0.03 * sway, sd * (head ? 0.98 : 1.72 - 0.40 * sep), head ? 0 : sd * 0.05 * sway); o.q.setFromEuler(E); w0.copy(head ? MOON : THROAT).multiplyScalar(SCALE).applyQuaternion(o.q); o.p.copy(SPOT).sub(w0); o.p.x += (head ? sd : -sd) * 0.13; o.p.x += sd * (head ? 0.05 : 0.30) * sep; o.p.y += (head ? 0.02 : -0.05) * sep; }
function poseC(head, sd, o, turn, y = 0) { E.set(0.03, sd * turn, sd * (head ? -0.04 : 0.05)); qH.setFromEuler(E); w0.set(sd * 0.190, -0.236 + y, -0.76); }
const intoC = (o, k) => { o.p.lerp(w0, k); o.q.slerp(qH, k); };
let from = 0;
const SCORE = {
  bye(h, sd, k, o) {
    const head = h === from; o.w = seg(k, 0.045, 0.215) * (1 - lin(k, 0.775, 0.925) ** 2.1); o.arc = k < 0.5 ? 0.055 : 0.03; o.heavy = 1.15; poseA(head, sd, o, 1 - seg(k, 0.13, 0.25) + seg(k, 0.525, 0.60), head ? 0 : Math.sin(k * 60) * bump(k, 0.33, 0.07)); o.p.y -= (head ? 0.010 : 0.022) * bump(k, 0.515, 0.018);
    poseC(head, sd, o, head ? 0.25 : 0.28, -0.012 * bump(k, 0.80, 0.02) + (head ? 0.016 * bump(k, 0.600, 0.020) : -0.034 * bump(k, 0.756, 0.017))); /* he is pulled up by the hood; the other goes down under it */ intoC(o, seg(k, 0.535, 0.645));
    // the hands: one gives the word, the other will not look
    const e = seg(k, 0.05, 0.16) * (1 - seg(k, 0.74, 0.86)); o.hp.set(sd * 0.055 * e, -0.095 * e, 0.02 * e); o.sign = k < 0.055 || k > 0.905 ? 'grip' : 'loose';
    if (head) { const up = seg(k, 0.16, 0.34) * (1 - seg(k, 0.455, 0.495)), fall = seg(k, 0.45, 0.50) * (1 - seg(k, 0.60, 0.72)); o.hp.y += 0.085 * up - 0.02 * fall; o.hr.set(0.42 * up - 0.38 * fall, 0, -sd * 0.55 * (up + fall)); if (k > 0.055 && k < 0.60) o.sign = k > 0.15 ? 'palm' : 'loose'; }
    else { const off = seg(k, 0.18, 0.36) * (1 - seg(k, 0.66, 0.80)); o.hp.x += sd * 0.030 * off; o.hr.set(-0.10 * off, -sd * 0.55 * off, sd * 0.50 * off); if (k > 0.40 && k < 0.62) o.sign = 'fist'; }
    if (k > 0.66 && k <= 0.905) { o.sign = 'palm'; const c = seg(k, 0.68, 0.84) * (1 - seg(k, 0.90, 0.96)); o.hr.z += -sd * 0.35 * c; o.hr.x += 0.12 * c; }
  },
  draw(h, sd, k, o) {      // the one comes up by himself and pulls; the other hangs on the rope below, is hauled up to half, sinks back, and is torn out into the light
    const y1 = bump(k, 0.325, 0.045), y2 = bump(k, 0.545, 0.050), ring = k > 0.60 ? Math.exp(-(k - 0.60) * 13) * Math.sin((k - 0.60) * 44) : 0;
    if (h === MEN.wear) { const e = 1 - seg(k, -0.07, 0.22), set = seg(k, 0.23, 0.29) * (1 - seg(k, 0.60, 0.76)); /* he leans into it before each pull, and gives a little when the weight comes */
      o.hp.set(sd * (0.05 * e + 0.030 * y1 + 0.052 * y2), -0.30 * e - 0.012 * set + 0.030 * y1 + 0.050 * y2 - 0.014 * bump(k, 0.62, 0.03), 0.030 * y1 + 0.050 * y2); o.hr.set(-0.55 * e - 0.06 * set + 0.20 * y1 + 0.34 * y2, sd * -0.10 * (y1 + 1.4 * y2), -sd * (0.10 * y1 + 0.20 * y2)); }
    else { const e = 1 - 0.50 * seg(k, 0.300, 0.365) + 0.17 * seg(k, 0.385, 0.500) - 0.67 * seg(k, 0.520, 0.600), over = bump(k, 0.615, 0.035), hangs = Math.sin(k * 21) * e * seg(k, 0.30, 0.36);
      o.hp.set(-sd * (0.055 * over + 0.050 * e * seg(k, 0.28, 0.36)) + sd * 0.012 * hangs, -0.40 * e + 0.034 * over + 0.008 * ring, -0.035 * over); o.hr.set(-0.62 * e + 0.24 * over - 0.10 * ring, sd * (0.38 * e + 0.16 * over) + 0.05 * hangs, -sd * 0.42 * e + sd * 0.16 * ring + 0.07 * hangs); }
  },
  look(h, sd, t, o) {
    const head = h === MEN.wear, S = SHOW.sayonara, hit = S.big[0] + 0.05, f = fit('sayonara', t + h * 0.02), d = head ? 0 : 0.07, u = lin(t - d, 0.10, 0.86), e = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u), back = lin(t, 3.80, 4.20);
    o.whirl = -4 * Math.PI * e; if (o.whirl < -12.56) o.whirl = 0; o.out = seg(u, 0.02, 0.16) * (1 - seg(t, 1.0, 1.2)); o.w = seg(t - d, 0.80, 1.22) * (1 - back ** 2.1); o.arc = t < 2 ? 0.05 : 0.03; o.heavy = 1.1;
    const drag = seg(t, 1.86, 2.16), shy = seg(t, 1.42, 1.80) * (1 - drag); poseA(head, sd, o, 1 - seg(t, 2.02, 2.40), head ? 0 : f[2]); o.p.x += 0.010 * f[0] * (head ? 0.3 : 1); o.p.y += (0.008 * f[1] - (head ? 0.012 : 0.026) * bump(t, hit + 0.03, 0.05)) * (t > S.strike[0] ? 1 : 0);
    poseC(head, sd, o, head ? -0.42 * seg(t, 1.30, 1.65) - 0.10 : 0.16 + 0.55 * shy, 0.02 * Math.sin(t * 2.3 + h)); if (!head) w0.x += sd * 0.05 * shy; o.p.lerpVectors(w0, o.p, seg(t, 1.90, 2.34)); o.q.slerp(qH, 1 - seg(t, 1.90, 2.34));
    const away = seg(t, 0.92, 1.25) * (1 - seg(t, 3.72, 4.0)), up = 0.05 * Math.sin(Math.PI * lin(t, 0, 0.95)); o.hp.set(sd * 0.055 * away, up - 0.095 * away, 0.02 * away); o.hr.x = 0.16 * Math.sin(Math.PI * lin(t, 0, 0.95)); o.hr.z = sd * 0.10 * Math.sin(Math.PI * lin(t, 0, 0.95));
    if (t > 0.86 + d && t < 4.13) { o.sign = 'loose';
      if (head) { const call = seg(t, 1.50, 1.80) * (1 - seg(t, 2.15, 2.35)), lift = seg(t, 2.36, 2.72) * (1 - seg(t, 2.86, 2.93)), fall = seg(t, 2.86, 2.93) * (1 - seg(t, 3.5, 3.8)); o.hp.y += 0.05 * call + 0.095 * lift - 0.015 * fall; o.hr.x += 0.25 * call + 0.42 * lift - 0.36 * fall; o.hr.z += -sd * (0.35 * call + 0.55 * (lift + fall)); o.sign = call > 0.4 ? 'one' : lift + fall > 0.2 ? 'palm' : 'loose'; }
      else { const off = seg(t, 1.45, 1.85) * (1 - seg(t, 3.55, 3.9)); o.hp.x += sd * 0.03 * off; o.hr.y -= sd * 0.55 * off; o.hr.z += sd * 0.50 * off; if (t > S.strike[0] && t < 3.6) o.sign = 'fist'; }
      if (t > 3.75) { o.sign = 'palm'; o.hr.z -= sd * 0.35 * seg(t, 3.75, 4.05); } } else if (t >= 4.13 || o.out < 0.05) o.sign = 'grip';
  },
};
/** Between the two: the rope, the order of things, and the flight. */
export function makeHeadsmanPair(env) {
  const root = new THREE.Group(), tie = cordOf(env), drop = cordOf(env), tail = cordOf(env), fly = makeFlight(), a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0), d = V(0, 0, 0), qi = new THREE.Quaternion(), P = [0, 1].map(() => ({ blade: 0.1, bv: 0, turn: 0, tv: 0, gx: 0, gy: 0, look: 0, next: 0, wide: 0, swing: 0.34, sv: 0 })); root.add(tie.mesh, drop.mesh, tail.mesh);
  let was = -1, state = '', fell = false, shutAt = false, sag = 0.12, sagV = 0, last = 9;
  const ease = (p, k, v, to, w, dt, z = 1) => { for (let i = 0, n = Math.max(1, Math.ceil(dt * 120)), e = dt / n; i < n; i++) { p[v] += ((to - p[k]) * w * w - 2 * z * w * p[v]) * e; p[k] += p[v] * e; } };
  const end = () => { MEN.wear = 1 - MEN.wear; MEN.q = 0; };
  const begin = () => { if (MEN.q > 0.5) end(); MEN.q = 0; from = MEN.wear; };
  return { root, fly, draw: { T: 1.5, beats: [[0.32, 0.8, 0.1], [0.56, 1.5, 0.25], [0.80, 1.1, 0.15]], f(k, o, t) { o.r.x += 0.012 * bump(k, 0.325, 0.04) + 0.030 * bump(k, 0.56, 0.05); o.r.z += 0.02 * bump(k, 0.56, 0.06); } }, score: (h, sd, k, o, name) => { if (name === 'bye') { if (k < last) begin(); last = k; } else last = 9; SCORE[name](h, sd, k, o); }, update(t, dt, { guns, rl, petals, look, wake, still, jolt, kick }) {
    const n = petals / 15, on = rl >= 0 && rl < 0.999; if (on && was < 0) fell = shutAt = false;
    // changing places: driven by the farewell; cut short it goes on by itself to the nearer end
    if (on && from === MEN.wear) { MEN.q = lin(rl, 0.535, 0.865); if (MEN.q >= 1) end(); } else if (!on && MEN.q > 0) { if (was >= 0.5 || state === 'on') state = 'on'; MEN.q += dt * 3.6 * (MEN.q > 0.12 || rl >= 0.999 ? 1 : -1); if (MEN.q >= 1) { end(); state = ''; } else if (MEN.q <= 0) { MEN.q = 0; state = ''; } }
    else if (!on && rl >= 0.999 && was >= 0 && was < 0.5 && from === MEN.wear) MEN.q = 0.13;
    const S = SHOW.sayonara, hit = S.big[0] + 0.05, W = MEN.wear;
    for (let h = 0; h < 2; h++) {
      const p = P[h], m = MENS[h], sd = SIDE[h], head = h === W, inn = -sd; let up = 0.06 + 0.86 * n + 0.012 * Math.sin(t * 1.1), fear = (0.10 + 0.55 * n) * (1 - 0.0), turn = 0, gx = 0.0, gy = 0.05, free = true;
      if (on && h === from && MEN.q === 0 && rl < 0.54) { free = false; const w = seg(rl, 0.20, 0.38); up = rl < 0.455 ? Math.max(p.blade, w) + 0.0 * n : 0; if (rl < 0.455) p.blade += (1 - p.blade) * (1 - Math.exp(-dt * 14 * w)); else { const x = lin(rl, 0.455, 0.500); p.blade = x < 1 ? 1 - x * x : 0.028 * Math.exp(-(rl - 0.5) * 60) * Math.abs(Math.sin((rl - 0.5) * 190)); if (x >= 1 && !fell) { fell = true; jolt?.(1.5); kick?.(0, 0.006, -0.02); kick?.(1, 0.006, -0.02); SKIN.kill.value = Math.max(SKIN.kill.value, 0.2); } } p.bv = 0; }
      else if (look >= 0 && head && look > 2.2) { free = false; if (look < S.big[0] - 0.02) p.blade += (1 - p.blade) * (1 - Math.exp(-dt * 7)); else { const x = lin(look, S.big[0] - 0.02, hit); p.blade = x < 1 ? 1 - x * x : 0.020 * Math.exp(-(look - hit) * 30) * Math.abs(Math.sin((look - hit) * 95)); if (x >= 1 && !fell) { fell = true; jolt?.(1.6); } } p.bv = 0; if (look > 3.9) free = true; }
      if (look >= 0 && look < 1) fell = false; if (free) ease(p, 'blade', 'bv', head ? up : 0, 9, dt, 0.7); p.blade = Math.max(0, Math.min(1.02, p.blade));
      // his eyes: they keep going over to the other one, whatever he does
      p.next -= dt; if (p.next < 0) { const r = Math.random(); p.look = head ? (r < 0.6 ? 1 : 0) : r < 0.30 + 0.45 * n ? 1 : r < 0.75 ? 0 : 2; p.next = head ? 1.2 + Math.random() * 3 : p.look === 1 ? 0.35 + Math.random() * 0.9 : 0.25 + Math.random() * (1.4 - n); }
      if (p.look === 1) { gx = inn * 0.62; gy = 0.02; } else if (p.look === 2) { gx = -inn * 0.45; gy = -0.25; } turn = head ? 0.10 * inn * (p.look === 1 ? 1 : 0) : (0.16 * (p.look === 1 ? 1 : 0) - 0.06) * inn;
      if (on) { fear = head ? 0.05 : bump(rl, 0.42, 0.10) * 0.9 + 0.25; if (rl < 0.53) { gx = head ? 0.35 * inn : 0.45 * inn; gy = head ? -0.3 : 0.25; turn = head ? 0.30 * inn : (rl > 0.22 ? 1.2 : 0.2) * inn; } else { gx = 0.55 * inn; turn = 0.22 * inn; fear = 0.5; } }
      if (wake >= 0 && look < 0 && !on) { gx = (head ? 0.5 : wake < 0.62 ? 0.7 : 0.45) * inn; gy = head ? -0.35 * (1 - seg(wake, 0.55, 0.7)) : 0.3; fear = head ? 0.05 : 0.9 - 0.5 * seg(wake, 0.7, 1); turn = head ? 0.16 * inn : (0.55 * seg(wake, 0.30, 0.36) * (1 - seg(wake, 0.60, 0.75)) - 0.35 * bump(wake, 0.68, 0.05)) * inn; }      // by the throat, and his head goes last
      if (look >= 0) { if (look > 1.2 && look < 1.42) { gx = 0.7 * inn; turn = 0.25 * inn; } else if (look >= 1.42) { gx = head ? 0.6 * inn : (look < 1.9 ? -0.6 : look < 2.2 ? 0.7 : look < 2.8 ? 0.1 : 0.4) * inn; turn = head ? 0.22 * inn : (look < 1.9 ? -0.55 : look < 2.2 ? 0.28 : 1.2) * inn; if (look > hit + 0.25 && look < 3.9) { fear = head ? 0 : 0.16; } else if (!head) fear = 0.35 + 0.6 * seg(look, 1.8, 2.8); } }
      ease(p, 'turn', 'tv', turn, 15, dt, 0.75); const g = 1 - Math.exp(-dt * 34); p.gx += (gx - p.gx) * g; p.gy += (gy - p.gy) * g; m.fear += (fear - m.fear) * (1 - Math.exp(-dt * 8)); m.strain += ((head ? 0 : Math.max(n, on ? 0.9 : look > 1.9 ? 0.9 : 0)) - m.strain) * (1 - Math.exp(-dt * 5)); m.wake = wake < 0 || look >= 0 || rl >= 0 ? m.wake + (1 - m.wake) * (1 - Math.exp(-dt * 16)) : wake; m.fold = look >= 0 ? seg(look, 0, 0.16) * (1 - slam(lin(look, 0.90, 1.12))) : m.fold * Math.exp(-dt * 14); ease(p, 'swing', 'sv', (on && rl < 0.54) || (look > 1.85 && look < 3.75) ? 0 : 0.36 + 0.22 * SKIN.shot.value, 13, dt, 0.55); m.swing = p.swing;      /* the frame hangs back under the barrel, out of the line of sight; for the one under it it stands upright */ m.turn = p.turn; m.blade = p.blade; m.lean = -0.5 * p.turn * 0.4; m.nod = SKIN.shot.value * (still < 0.4 ? 0.9 : 0.4) + (head ? 1.3 * SKIN.kill.value * SKIN.kill.value - 1.7 * bump(MEN.q, 0.15, 0.06) : 0.35 * n + 2.2 * bump(MEN.q, 0.645, 0.035)); MEN.of[h].uGaze.value.set(p.gx - p.turn * 0.3, p.gy + 0.25, 1).normalize(); lay(h, sd, t);
    }
    if (MEN.q > 0) { if (!shutAt && MEN.q > 0.82) { shutAt = true; jolt?.(1.3); kick?.(W, 0.01, 0.02); }
      const U = MEN.of[W], o = 1 - W; mA.copy(guns[W]).invert(); mB.multiplyMatrices(mA, guns[o]); U.uOver.value.multiplyMatrices(mB, put(nM, 0, 0.0815, 0.0365 + 0.0015 * MENS[o].strain, -0.30 + 0.10 * MENS[o].nod, MENS[o].turn, MENS[o].lean)); U.uLift.value.set(0, 0.125, 0.03).transformDirection(mA).multiplyScalar(LIFT / SCALE); }
    noose(guns, 1 - W, W, MEN.q);
    // the ropes. The one between them runs from the wheel of the machine to the ring under his throat
    const q = MEN.q, x = seg(q, 0.16, 0.60), A = guns[W], C = guns[1 - W], si = SIDE[W]; a.set(-si * 0.006, 0.0085, -0.302).applyMatrix4(A); d.set(si * 0.021, 0.0150, -0.302).applyMatrix4(C); if (q > 0) { b.set(si * 0.006, 0.0085, -0.302).applyMatrix4(C); c.set(-si * 0.021, 0.0150, -0.302).applyMatrix4(A); d.lerp(c, x);
      const ux = lin(q, 0.02, 0.74), k = seg(ux, 0.342, 0.672), g = seg(q, 0.02, 0.14) * (1 - seg(q, 0.62, 0.78)); (q < 0.4 ? a : a.copy(b)); eW.set(0, -0.030, 0.012).applyMatrix4(MEN.of[W].uB.value[B.hood]).applyMatrix4(A); eO.set(0, -0.030, 0.012).applyMatrix4(MEN.of[W].uOver.value).applyMatrix4(A); eW.lerp(eO, k); eW.y += LIFT * seg(ux, 0.248, 0.33) * (1 - lin(ux, 0.663, 0.833) ** 2.2) * (1 - 2 * k * (1 - k)); a.lerp(eW, g); }      // the hood takes the end of the rope over with it
    const far = a.distanceTo(d), tight = wake >= 0 && !on && look < 0 ? 1 - seg(wake, 0.64, 0.84) : 0; if (tight > 0.5) { sag += (0.003 - sag) * (1 - Math.exp(-dt * 40)); sagV = 0; } const want = Math.max(0.004, (1 - tight) * (0.17 - 0.155 * Math.max(n, on ? 0.95 : look > 2 ? 0.95 : 0)) * Math.min(1, far / 0.35)) + 0.05 * Math.sin(Math.PI * q); for (let i = 0, k = Math.max(1, Math.ceil(dt * 120)), e = dt / k; i < k; i++) { sagV += ((want - sag) * 160 - sagV * 9) * e; sag += sagV * e; } tie.set(a, d, sag, 0.0031, 0.0010 * n * MENS[1 - W].fear);
    c.set(0, 0.0418, 0).applyMatrix4(MEN.of[W].uB.value[B.blade]).applyMatrix4(A); b.set(0, 0.0085, -0.302).applyMatrix4(A); drop.set(b, c, 0, q > 0.40 ? 0 : 0.0024, 0);
    b.set(0.0166, -0.012, -0.0052).applyMatrix4(MEN.of[q > 0 && q < 0.66 ? 1 - W : q >= 0.66 ? W : 1 - W].uB.value[B.noose]); { const w = q >= 0.66 ? W : 1 - W; b.applyMatrix4(guns[w]); } tail.set(b, d, 0.004, 0.0024, 0);
    was = rl;
  } };
}
const LIFT = 0.108, nM = new THREE.Matrix4(), eW = V(0, 0, 0), eO = V(0, 0, 0);
