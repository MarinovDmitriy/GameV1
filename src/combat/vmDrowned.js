// SAYONARA "She Never Left the Water": two pistols whose upper half is black ice, and one woman who is in either of them, never in both.
// Petals bring her to the glass and crack it. The reload pours the water from one into the other, and she goes with it. The body: tools/skins/drowned.py.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { assetBuffer } from '../core/assets.js';
import { gltfLoader } from '../core/gltf.js';
import { grungeTexture } from './vmNoir.js';
import { NOISE } from './vmMoon.js'; import { BUMP } from './vmHigan.js'; import { strand } from './vmSignature.js';
import { SKIN } from './vmTime.js'; import { carve, PLACES } from './vmEngrave.js';
import glb from '../assets/skins/drowned.glb';

const V = (x, y, z) => new THREE.Vector3(x, y, z), KIND = { hair: 0, iron: 1, flesh: 2, skin: 3, cloth: 4 }; let KIT = null, wait = null;
export const DROWN = { fill: { value: 1 }, here: [{ value: 0 }, { value: 1 }] };
export function loadDrowned() { return (wait ??= typeof document === 'undefined' ? Promise.resolve(null) : assetBuffer(glb).then((b) => new Promise((ok, no) => gltfLoader().parse(b, '', ok, no))).then((r) => { const K = {}; r.scene.updateMatrixWorld(true); r.scene.traverse((o) => { if (o.isMesh) K[o.name.replace(/_\d+$/, '')] = tag(o); }); return (KIT = build(K)); }).catch((e) => { console.warn('drowned glb', e); wait = null; return null; })); }
export const drownedReady = () => !!KIT;
function tag(o, kind) {
  const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
  const n = g.attributes.position.count, c = g.attributes.color, C = new Float32Array(n * 3); for (let i = 0; i < n; i++) { C[i * 3] = c ? c.getX(i) : 1; C[i * 3 + 1] = c ? c.getY(i) : 0; C[i * 3 + 2] = c ? c.getZ(i) : 0; }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(n).fill(kind ?? KIND[o.material.name] ?? 1), 1)); if (!g.index) g.setIndex([...Array(n).keys()]); return g;
}
const HC = V(0, 0.0640, -0.0080), HS = 0.0385;
/** From the space of the head in drowned.py (x right, y toward you, z up) to the gun. */
function ofHead(x, y, z) { const p = V(x, z, y), a = 0.20, b = -0.52; p.set(p.x * Math.cos(a) - p.y * Math.sin(a), p.x * Math.sin(a) + p.y * Math.cos(a), p.z); return V(p.x, p.y * Math.cos(b) - p.z * Math.sin(b), p.y * Math.sin(b) + p.z * Math.cos(b)).multiplyScalar(HS).add(HC); }
function build(K) {
  const eye = (e) => { const c = ofHead(e * 0.116, 0.176, 0.034), g = new THREE.SphereGeometry(0.0025, 14, 10); g.translate(c.x, c.y, c.z); g.deleteAttribute('uv'); g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(Array.from({ length: g.attributes.position.count }, () => [c.x, c.y, c.z]).flat()), 3)); return g; };
  K.hammer.attributes.aK.array.fill(2.5);
  return { body: mergeGeometries([K.grip, K.frame, K.chain]), fingers: K.fingers, hammer: K.hammer, trigger: K.trigger, ice: K.ice, sicles: K.sicles, she: mergeGeometries([K.head, K.body, K.hair]), eyes: mergeGeometries([eye(-1), eye(1)]) };
}
const SWIM = `vec3 swim(vec3 p) { float k = clamp((-0.022 - p.z) / 0.24, 0.0, 1.0); p.x += sin(p.z * 36.0 + uT * 1.4) * 0.0036 * k; p.y += cos(p.z * 27.0 + uT * 1.1) * 0.0028 * k; float near = 1.0 - uFold / 0.88;
  p.y += 0.0006 * near + 0.0008 * sin(uT * 0.7); p.z += 0.0065 * near - 0.0030 - 0.0055 * uShot - (1.0 - uHere) * 0.33; return p; }`;
function solid(env, U) {   // what is out here: hair on the grip, eaten iron, and the hand
  const m = new THREE.MeshPhysicalMaterial({ name: 'drownsolid', vertexColors: true, roughness: 0.5, metalness: 0, envMap: env, envMapIntensity: 1.5, clearcoat: 1, clearcoatRoughness: 0.12 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aK; varying float vK; varying vec3 vOb, vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOb = position; vOn = normal; vK = aK;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vK; varying vec3 vOb, vOn; ${NOISE}`).replace('#include <color_fragment>', '')
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      float mBump = 0.0, hCoat = 0.5; { vec3 on = normalize(vOn), g = tri(vOb * 9.0, on), h = tri(vOb * 34.0 + 0.3, on), b = tri(vOb * 3.1 + 0.6, on); float ao = vColor.r, dirt = vColor.g, ridge = vColor.b, r, mt = 0.0; vec3 c;
        if (vK < 0.5) { float s = 0.5 + 0.5 * sin((vOb.y * 0.93 - vOb.z * 0.30) * 3300.0 + 5.0 * g.r); c = mix(vec3(0.0030, 0.0030, 0.0036), vec3(0.030, 0.029, 0.032), ridge * (0.4 + 0.6 * s)); r = 0.34; mBump = 0.4 * s; hCoat = 0.35; }
        else if (vK < 1.5) {
          float rust = smoothstep(0.40, 0.62, 0.55 * g.g + 0.45 * h.r + 0.20 * dirt - 0.12 * ridge), scale = smoothstep(0.52, 0.66, h.g); c = mix(vec3(0.030, 0.034, 0.037), vec3(0.115, 0.120, 0.120), ridge); mt = 0.85 * (1.0 - rust); r = mix(0.34, 0.86, rust);
          c = mix(c, mix(vec3(0.026, 0.010, 0.006), vec3(0.135, 0.050, 0.018), scale * (0.4 + 0.6 * b.r)), rust); c = mix(c, vec3(0.010, 0.017, 0.013), 0.75 * smoothstep(0.55, 0.30, ao)); float fr = smoothstep(0.040, 0.054, vOb.y) * smoothstep(0.30, 0.95, 0.5 * h.r + 0.5 * g.b + 0.35 * ridge); c = mix(c, vec3(0.20, 0.26, 0.28), 0.5 * fr); r = mix(r, 0.6, fr); mt *= 1.0 - 0.8 * fr; mBump = 0.8 * rust * h.g + 0.5 * scale; hCoat = 0.22 * (1.0 - rust); }
        else {   // skin that has been in the water for a long time
          float vn = tri(vOb * vec3(22.0, 22.0, 9.0), on).g, v = 1.0 - smoothstep(0.012, 0.05, abs(vn - 0.5)); c = mix(vec3(0.155, 0.170, 0.150), vec3(0.330, 0.335, 0.300), 0.5 * ridge + 0.5 * h.r); c = mix(c, vec3(0.075, 0.095, 0.105), 0.55 * v); c = mix(c, vec3(0.100, 0.050, 0.070), 0.65 * smoothstep(0.55, 0.72, g.b)); c = mix(c, vec3(0.030, 0.020, 0.026), smoothstep(0.62, 0.28, ao));
          vec3 at = vOb + (vK > 2.2 ? vec3(0.0, 0.054, 0.027) : vec3(0.0)); float nail = smoothstep(0.0236, 0.0242, at.z) * smoothstep(0.35, 0.7, on.z); c = mix(c, mix(vec3(0.060, 0.050, 0.070), vec3(0.014, 0.008, 0.012), smoothstep(0.076, 0.074, at.y)), nail); r = 0.42 - 0.25 * nail; mBump = 0.5 * h.g * (1.0 - nail) + 0.25 * sin(at.z * 2600.0) * smoothstep(0.55, 0.75, h.b); hCoat = 0.75; }
        diffuseColor.rgb = c * (0.30 + 0.70 * ao); roughnessFactor = clamp(r, 0.05, 1.0); metalnessFactor = mt; }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + BUMP('0.00022')).replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= hCoat;');
  };
  m.customProgramCacheKey = () => 'drownsolid1'; return carve(m, 'sayonara', { place: PLACES.drowned, pos: 'vOb', where: '&& vK > 0.5 && vK < 1.5' });
}
const glv = (v) => `vec3(${v.x.toFixed(5)}, ${v.y.toFixed(5)}, ${v.z.toFixed(5)})`;
const MURK = 'vec3(0.0030, 0.0085, 0.0090)';
function sheMaterial(env, U) {   // seen through a hand's breadth of black water
  const m = new THREE.MeshStandardMaterial({ name: 'drownshe', vertexColors: true, roughness: 0.6, metalness: 0, envMap: env, envMapIntensity: 1.1, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute float aK; varying float vK; varying vec3 vOb, vOn, vAt; uniform float uT, uFold, uShot, uHere; ${SWIM}`).replace('#include <begin_vertex>', 'vec3 transformed = swim(position); vAt = transformed; vOb = position; vOn = normal; vK = aK;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vK; varying vec3 vOb, vOn, vAt; uniform float uFold, uHere; ${NOISE}
const vec3 EYEL = ${glv(ofHead(-0.116, 0.24, 0.030))}, EYER = ${glv(ofHead(0.116, 0.24, 0.030))};`).replace('#include <color_fragment>', '')
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      if (vAt.z < -0.318 || vAt.z > 0.024) discard; vec3 hGlow = vec3(0.0); { vec3 on = normalize(vOn), g = tri(vOb * 12.0, on), h = tri(vOb * 60.0, on); float ao = vColor.r, ridge = vColor.b, r = 0.6; vec3 c;
        if (vK < 0.5) { c = mix(vec3(0.0020, 0.0022, 0.0026), vec3(0.016, 0.018, 0.020), ridge); r = 0.4; }
        else if (vK < 3.5) { float vn = tri(vOb * 26.0, on).g, v = 1.0 - smoothstep(0.015, 0.06, abs(vn - 0.5)); c = mix(vec3(0.33, 0.37, 0.335), vec3(0.50, 0.53, 0.475), h.r); c = mix(c, vec3(0.11, 0.17, 0.19), 0.55 * v); c = mix(c, vec3(0.17, 0.10, 0.13), 0.5 * smoothstep(0.55, 0.72, g.b)); c = mix(c, vec3(0.020, 0.014, 0.020), smoothstep(0.60, 0.20, ao)); r = 0.45; float so = min(length((vOb - EYEL) * vec3(1.0, 0.85, 1.0)), length((vOb - EYER) * vec3(1.0, 0.85, 1.0))); c = mix(c, vec3(0.020, 0.012, 0.020), 0.93 * smoothstep(0.0052, 0.0028, so)); }
        else { c = mix(vec3(0.150, 0.170, 0.150), vec3(0.36, 0.385, 0.35), 0.5 + 0.5 * (ridge - 0.5) + 0.4 * (h.r - 0.5)); c = mix(c, vec3(0.050, 0.055, 0.035), 0.7 * smoothstep(0.48, 0.70, g.g)); }
        c *= 0.12 + 0.88 * ao; float near = 1.0 - uFold / 0.88, deep = 1.0 - exp(-max(0.0, min(0.0900 - vAt.y, 0.016 - vAt.z)) * mix(62.0, 24.0, near)); deep = max(deep, smoothstep(-0.10, -0.31, vAt.z) * 0.92); deep = max(deep, 1.0 - uHere); diffuseColor.rgb = mix(c, ${MURK}, deep); hGlow = c * (1.0 - deep) * vec3(0.10, 0.16, 0.17); roughnessFactor = r; metalnessFactor = 0.0; }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += hGlow;');
  };
  m.customProgramCacheKey = () => 'drownshe1'; return m;
}
function eyeMaterial(U) {   // milk over a grey iris; both of them on you
  return new THREE.ShaderMaterial({ name: 'drowneye', uniforms: U, vertexShader: `attribute vec3 aC; varying vec3 vN, vE; varying float vZ; uniform float uT, uFold, uShot, uHere; ${SWIM} void main() { vN = position - aC; vec3 c = swim(aC), p = c + vN; vZ = p.z; vE = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz - c; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform float uT, uFold, uHere; varying vec3 vN, vE; varying float vZ; void main() { if (vZ < -0.318) discard; vec3 n = normalize(vN), e = normalize(vE); float near = 1.0 - uFold / 0.88; e = normalize(e + (1.0 - near) * vec3(0.5 * sin(uT * 0.31), 0.9, -0.2)); float r = length(n - e * dot(n, e)), f = step(0.0, dot(n, e)), ir = (1.0 - smoothstep(0.44, 0.56, r)) * f, pu = (1.0 - smoothstep(mix(0.08, 0.13, near), mix(0.16, 0.19, near), r)) * f;
      vec3 c = mix(vec3(0.17, 0.185, 0.165), vec3(0.115, 0.145, 0.145), ir); c = mix(c, vec3(0.012, 0.018, 0.020), pu * mix(0.45, 0.95, near)); c *= mix(0.30, 0.95, near) * uHere; c += vec3(0.5) * smoothstep(0.985, 0.996, dot(n, normalize(normalize(vE) + vec3(-0.35, 0.5, 0.0)))) * uHere; gl_FragColor = vec4(c, 1.0); #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`.replace('; #include', ';\n#include') });
}
function iceMaterial(env, U, back) {   // back: the far wall, seen from inside: only darkness with a little light in it. front: what is between you and her
  const m = new THREE.MeshPhysicalMaterial({ name: back ? 'drownback' : 'drownice', vertexColors: true, roughness: 0.07, metalness: 0, envMap: env, envMapIntensity: back ? 0.5 : 2.2, clearcoat: back ? 0 : 1, clearcoatRoughness: 0.03, transparent: !back, side: back ? THREE.BackSide : THREE.FrontSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOb, vOn, vUp, vEy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOb = position; vOn = normal; vUp = (vec4(0.0, 1.0, 0.0, 0.0) * modelMatrix).xyz; vEy = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz - position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n#define BACK ${back ? 1 : 0}\nvarying vec3 vOb, vOn, vUp, vEy; uniform float uFold, uFill, uShot; ${NOISE}`).replace('#include <color_fragment>', '')
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      float hA = 1.0, mBump = 0.0; vec3 hGlow = vec3(0.0); { vec3 on = normalize(vOn), e = normalize(vEy), up = normalize(vUp), g = tri(vOb * 8.0, on), h = tri(vOb * 40.0, on); float near = 1.0 - uFold / 0.88, fr = pow(1.0 - clamp(abs(dot(on, e)), 0.0, 1.0), 3.0);
        vec3 q = vOb - vec3(0.0, 0.0665, 0.0); float lv = dot(q, up) - mix(-0.026, 0.021, uFill) + 0.0008 * sin(vOb.z * 150.0 + uT * 2.6) + 0.004 * uShot * sin(vOb.z * 80.0 + uT * 38.0), wet = smoothstep(0.0008, -0.0008, lv), line = exp(-pow(lv / 0.0010, 2.0));
        #if BACK
          diffuseColor.rgb = mix(vec3(0.020, 0.030, 0.032), ${MURK}, 0.35 + 0.65 * wet); hGlow = vec3(0.0015, 0.0045, 0.005) * (0.5 + h.r) + vec3(0.004, 0.010, 0.011) * line; roughnessFactor = 0.5;
        #else
          // flaws that lie in the ice, not on it: two layers, each deeper than the last; the cracks run out from where her palm is
          float cr = 0.0, fine = 1.0 - smoothstep(0.00014, 0.00060, length(fwidth(vOb))); vec3 pp = vOb; for (int i = 0; i < 2; i++) { pp -= e * 0.0040; vec3 a = abs(on); vec2 u = a.x > a.y ? pp.zy : pp.zx; vec2 c = cell(u * (i == 0 ? 62.0 : 120.0) + g.rg * 0.9 + float(i) * 3.1); float reach = mix(0.030, 0.30, near) , far = smoothstep(reach, reach * 0.4, length(pp - vec3(-0.008, 0.088, -0.036))); cr += (1.0 - smoothstep(0.0, i == 0 ? 0.030 : 0.045, c.x)) * far * (i == 0 ? 1.0 : 0.55); } cr *= mix(0.10, 1.0, fine) * (1.0 - 0.85 * smoothstep(0.022, 0.012, length((vOb - vec3(0.0, 0.066, 0.016)).xy)) * smoothstep(0.0, 0.010, vOb.z));
          float frost = smoothstep(0.55, 0.95, vColor.b) * 0.6 + smoothstep(0.45, 0.95, h.r) * 0.30 * fine + smoothstep(-0.27, -0.325, vOb.z) * (0.3 + 0.5 * h.g); frost += smoothstep(0.052, 0.040, vOb.y) * 0.5 * g.g; frost = clamp(frost * (1.0 - 0.35 * wet), 0.0, 1.0);
          vec3 c = mix(vec3(0.010, 0.020, 0.022), vec3(0.0025, 0.010, 0.011), wet); c = mix(c, vec3(0.34, 0.42, 0.44), 0.75 * frost); c = mix(c, vec3(0.42, 0.50, 0.52), clamp(cr, 0.0, 1.0) * 0.8); diffuseColor.rgb = c;
          hA = clamp(0.10 + 0.13 * wet + 0.45 * fr + 0.62 * frost + 0.60 * cr + 0.35 * line, 0.0, 0.96); roughnessFactor = 0.04 + 0.45 * frost; mBump = 0.7 * cr + 0.4 * h.g * frost + 0.10 * g.r;
        #endif
        metalnessFactor = 0.0; }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + BUMP('0.00020', '0.35')).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += hGlow;')
      .replace('#include <opaque_fragment>', back ? '#include <opaque_fragment>' : 'vec3 hS = reflectedLight.directSpecular + reflectedLight.indirectSpecular; diffuseColor.a = clamp(hA + dot(hS, vec3(0.30)), 0.0, 1.0);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'drownice' + (back ? 1 : 0); return m;
}
const mats = new Map();
function matsOf(env) { let M = mats.get(env ?? 0); if (M) return M; const U = { uGr: { value: grungeTexture() }, uT: SKIN.time, uKill: SKIN.kill, uShot: SKIN.shot, uFold: SKIN.fold, uFill: DROWN.fill }; M = { solid: solid(env, U), ice: iceMaterial(env, U, false), back: iceMaterial(env, U, true), she: [0, 1].map((i) => sheMaterial(env, { ...U, uHere: DROWN.here[i] })), eye: [0, 1].map((i) => eyeMaterial({ ...U, uHere: DROWN.here[i] })) }; mats.set(env ?? 0, M); return M; }
export function growDrowned(gun, side, env) {
  const K = KIT, M = matsOf(env), out = [], node = (n) => gun.getObjectByName(n), put = (g, m, to = gun, ro = 0) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.userData.noSkin = o.userData.shell = true; o.renderOrder = ro; to.add(o); out.push(o); return o; };
  put(K.body, M.solid); put(K.fingers, M.solid); put(K.hammer, M.solid, node('hammer')); put(K.trigger, M.solid, node('trigger')); put(K.ice, M.back); put(K.she, M.she[side]); put(K.eyes, M.eye[side]); put(K.ice, M.ice); put(K.sicles, M.ice); return out;
}
/** Between the two: her hair, frozen into both, and at the reload the water that goes over with her in it. */
export function makeDrownedPair(env) {
  const root = new THREE.Group(), hair = new THREE.MeshPhysicalMaterial({ color: 0x050506, roughness: 0.3, envMap: env, envMapIntensity: 1.3, clearcoat: 0.7, clearcoatRoughness: 0.2 }), water = new THREE.MeshPhysicalMaterial({ color: 0x071314, roughness: 0.04, envMap: env, envMapIntensity: 2.4, clearcoat: 1, clearcoatRoughness: 0.02 }), H = [0, 1, 2].map((i) => strand(hair, 0.10 + i * 0.02, 1.3 + i * 2.1)), pour = [strand(water, 0.02, 4.1), strand(water, 0.03, 6.2)], A = V(0, 0, 0), B = V(0, 0, 0);
  for (const h of [...H, ...pour]) root.add(h.mesh); let was = 0, fill = 1, at = 1, over = false; const seg = (k, a, b) => { k = Math.min(1, Math.max(0, (k - a) / (b - a))); return k * k * (3 - 2 * k); };
  return { root, update(t, dt, { guns, rl, load, petals }) {
    const want = rl < 0 ? load : load * (1 - seg(rl, 0.14, 0.32)) + seg(rl, 0.48, 0.86); fill += (want - fill) * (1 - Math.exp(-dt * (rl < 0 ? 9 : 16))); DROWN.fill.value = fill;
    if (was - petals >= 6 && rl < 0) at = 1 - at; was = petals; if (rl > 0.46 && !over) { over = true; at = 1 - at; } if (rl < 0) over = false;
    const a = DROWN.here[1 - at], b = DROWN.here[at]; a.value = Math.max(0, a.value - dt * 2.2); if (a.value < 0.35) b.value += (1 - b.value) * (1 - Math.exp(-dt * 4.5));
    H.forEach((h, i) => { A.set((i - 1) * 0.004, 0.018 + i * 0.002, -0.10 - i * 0.022).applyMatrix4(guns[0]); B.set((1 - i) * 0.004, 0.018, -0.115 - i * 0.017).applyMatrix4(guns[1]); h.set(A, B, 0.045 + i * 0.013 + 0.10 * A.distanceTo(B), 0.55 - i * 0.12, t, dt, false); });
    const go = rl < 0 ? 0 : seg(rl, 0.44, 0.52) * (1 - seg(rl, 0.84, 0.90)); pour.forEach((p, i) => { if (go > 0.02) { A.set(i * 0.004 - 0.002, 0.066 - i * 0.004, -0.315).applyMatrix4(guns[0]); B.set(0.002 - i * 0.004, 0.066 - i * 0.004, -0.315).applyMatrix4(guns[1]); } p.set(A, B, 0.012 + i * 0.008, go * (2.6 - i), t, dt, false); });
  } };
}
