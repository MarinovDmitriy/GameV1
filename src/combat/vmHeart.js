// The heart of the Cursed Eye ("She Never Looks Away"). It is torn out of the eye when she is drawn (vmStage.js) and stays in the right hand: whoever holds it is obeyed.
//   the heart  beats by itself, quicker with the row and with the hunger; the fist presses it at every shot; when it tears at the hand it swells, when the hunger is nearly over it goes black.
//   the cord   four strands from the arch of the heart to the eye. It hangs while there is peace, it is taut while they fight, and every beat runs along it into her.
// One draw call each; everything that moves is moved in the vertex shader. The model: tools/skins/heart.py.
import * as THREE from 'three';
import { assetBuffer } from '../core/assets.js';
import { gltfLoader } from '../core/gltf.js';
import glb from '../assets/skins/heart.glb';

const NOISE = `float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float mn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }`;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { exp, min, max, sin, PI } = Math, SIZE = 0.080, TOP = V(-0.02, 0.66, -0.01), damp = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt));
let GEO = null, wait = null;
export const loadHeart = () => (wait ??= typeof document === 'undefined' ? Promise.resolve(null) : assetBuffer(glb).then((b) => new Promise((ok, no) => gltfLoader().parse(b, '', ok, no))).then((r) => { r.scene.traverse((o) => { if (o.isMesh) GEO = o.geometry; }); return GEO; }).catch((e) => { console.warn('heart glb', e); wait = null; return null; }));
export const heartReady = () => !!GEO;

/** Where a beat has the muscle: the lower part closes first and turns a little, the ears answer. uBeat 0..1, uFist 0..1, uSwell 0..1. */
const MOVE = `
  float hy = p.y - 0.10, low = smoothstep(0.24, -0.25, p.y), ear = smoothstep(0.02, 0.24, p.y) * smoothstep(0.42, 0.30, p.y), top = smoothstep(0.30, 0.50, p.y);
  float k = 1.0 - 0.13 * uBeat * low + 0.10 * uBeat2 * ear + 0.17 * uSwell * (1.0 - top) * (0.75 + 0.25 * sin(p.x * 9.0 + p.y * 7.0 + uT * 21.0));
  float band = 0.5 + 0.5 * cos((p.y + 0.10 + 0.05 * p.x) * 27.0); k *= 1.0 - uFist * (1.0 - top) * (0.10 + 0.20 * band * smoothstep(0.32, 0.20, abs(p.y + 0.08)));
  p.xz *= k; p.y = 0.10 + hy * (1.0 - 0.07 * uBeat * low + 0.06 * uFist * low); float a = 0.16 * uBeat * low + 0.10 * uSwell * low * sin(uT * 33.0); p.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xz; p.x += 0.05 * top * sin(uT * 2.1 + p.y * 5.0) * (p.y - 0.4);`;

export function makeHeart(root, env) {
  const U = { uT: { value: 0 }, uBeat: { value: 0 }, uBeat2: { value: 0 }, uFist: { value: 0 }, uSwell: { value: 0 }, uRot: { value: 0 }, uRun: { value: 9 }, uP: { value: [V(), V(), V(), V()] }, uTaut: { value: 0 }, uThick: { value: 1 } };
  const flesh = new THREE.MeshPhysicalMaterial({ name: 'heart', vertexColors: true, roughness: 0.4, metalness: 0, envMap: env, envMapIntensity: 1.15, clearcoat: 0.55, clearcoatRoughness: 0.30, specularIntensity: 0.6 });
  flesh.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOb; uniform float uT, uBeat, uBeat2, uFist, uSwell;').replace('#include <begin_vertex>', `vec3 p = position; vOb = p; {${MOVE}}\nvec3 transformed = p;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vOb; uniform float uBeat, uFist, uSwell, uRot, uRun; ${NOISE}`).replace('#include <color_fragment>', `
      float ao = vColor.r, vein = smoothstep(0.25, 0.75, vColor.g), fat = vColor.b, n1 = mn(vOb.xy * 9.0 + vOb.z * 5.0), n2 = mn(vOb.yz * 23.0 + vOb.x * 17.0), str = 0.5 + 0.5 * sin((vOb.x * 0.8 + vOb.y * 0.55 + 0.05 * n1) * 95.0);
      vec3 c = mix(vec3(0.070, 0.008, 0.017), vec3(0.205, 0.024, 0.044), 0.45 * n1 + 0.35 * str + 0.25 * n2); c = mix(c, vec3(0.300, 0.170, 0.120), fat * 0.62 * smoothstep(0.30, 0.62, n2 + 0.25 * fat)); c = mix(c, vec3(0.055, 0.006, 0.030), vein * 0.85); c = mix(c, vec3(0.215, 0.085, 0.090), smoothstep(0.40, 0.62, vOb.y) * 0.5);
      float rot = uRot * smoothstep(1.15 - 1.3 * uRot, 1.3 - 1.0 * uRot, n1 * 0.6 + n2 * 0.4 + 0.45); c = mix(c, vec3(0.016, 0.010, 0.014), rot * 0.92); diffuseColor.rgb = c * (0.28 + 0.72 * ao) * (1.0 - 0.25 * uFist);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(0.34 + 0.25 * n2 - 0.10 * vein + 0.25 * rot, 0.12, 1.0);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
 { float hb = 0.55 * str + 0.8 * n2 - 0.7 * vein; vec3 vp = -vViewPosition, sX = dFdx(vp), sY = dFdy(vp), r1 = cross(sY, normal), r2 = cross(normal, sX); float dd = dot(sX, r1) * faceDirection; normal = normalize(abs(dd) * normal - 0.0011 * sign(dd) * (dFdx(hb) * r1 + dFdy(hb) * r2)); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float wave = exp(-pow((uRun * 2.1 - (0.55 - vOb.y)) / 0.22, 2.0)); totalEmissiveRadiance += vec3(0.30, 0.022, 0.080) * vein * (0.07 + 0.52 * wave + 0.45 * uSwell) * (1.0 - 0.8 * rot) + vec3(0.050, 0.002, 0.010) * uSwell * (0.4 + 0.6 * n1);`);
  };
  flesh.customProgramCacheKey = () => 'heart1';
  // the cord: x = along, y = round, z = which strand; all else in the shader
  const N = 40, R = 6, K = 4, at = new Float32Array((N + 1) * R * K * 3), ix = []; { let o = 0; for (let s = 0; s < K; s++) for (let i = 0; i <= N; i++) for (let j = 0; j < R; j++) { at[o++] = i / N; at[o++] = j / R * 2 * PI; at[o++] = s; } for (let s = 0; s < K; s++) for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const b = s * (N + 1) * R, a = b + i * R + j, c = b + i * R + (j + 1) % R; ix.push(a, a + R, c, c, a + R, c + R); } }
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(at, 3)); cg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(at.length).fill(0.577), 3)); cg.setIndex(ix);
  const gut = new THREE.MeshPhysicalMaterial({ name: 'heartcord', roughness: 0.32, metalness: 0, envMap: env, envMapIntensity: 1.5, clearcoat: 0.7, clearcoatRoughness: 0.25 });
  gut.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      varying vec3 vC; uniform vec3 uP[4]; uniform float uT, uTaut, uRun, uThick;
      vec3 bz(float t) { float s = 1.0 - t; return s * s * s * uP[0] + 3.0 * s * s * t * uP[1] + 3.0 * s * t * t * uP[2] + t * t * t * uP[3]; }
      vec3 dz(float t) { float s = 1.0 - t; return 3.0 * (s * s * (uP[1] - uP[0]) + 2.0 * s * t * (uP[2] - uP[1]) + t * t * (uP[3] - uP[2])); }`)
      .replace('#include <beginnormal_vertex>', `float t = position.x, s = position.z, main_ = step(s, 0.5); vec3 T = normalize(dz(t) + 1e-5), A = normalize(cross(T, vec3(0.31, 0.12, 0.94))), Bn = cross(T, A);
      float pulse = exp(-pow((uRun * 2.4 - 0.45 - t) / 0.085, 2.0)), ends = smoothstep(0.0, 0.10, t) * smoothstep(1.0, 0.90, t), r = uThick * mix(0.00125, 0.0032, main_) * (1.0 + 0.95 * pulse * main_ + 0.16 * sin(t * 46.0 + s * 2.0)) * (1.0 - 0.28 * uTaut), tw = t * (11.0 + 5.0 * s) + s * 2.1 + 0.6 * sin(uT * 0.7 + s), off = (1.0 - main_) * (0.0038 + 0.0045 * ends * (1.0 - 0.6 * uTaut) * (0.6 + 0.4 * sin(uT * 1.3 + s * 3.0 + t * 5.0)));
      vec3 dirR = A * cos(position.y) + Bn * sin(position.y), ctr = bz(t) + (A * cos(tw) + Bn * sin(tw)) * off + (A * sin(uT * 47.0 + t * 19.0) + Bn * sin(uT * 61.0 + t * 13.0)) * 0.0016 * uTaut * ends; vC = vec3(t, s, pulse); vec3 objectNormal = dirR;`)
      .replace('#include <begin_vertex>', 'vec3 transformed = ctr + dirR * r;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC; uniform float uTaut, uRot;').replace('#include <color_fragment>', 'float m0 = step(vC.y, 0.5); diffuseColor.rgb = mix(vec3(0.060, 0.008, 0.028), vec3(0.235, 0.030, 0.066), m0) * (0.7 + 0.3 * sin(vC.x * 120.0 + vC.y * 4.0)) * (1.0 - 0.7 * uRot);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.78, 0.085, 0.250) * vC.z * (0.25 + 0.75 * m0) + vec3(0.10, 0.008, 0.028) * uTaut;');
  };
  gut.customProgramCacheKey = () => 'heartcord1';
  const heart = new THREE.Mesh(GEO, flesh), cord = new THREE.Mesh(cg, gut); heart.name = 'heart'; cord.name = 'heartcord'; heart.frustumCulled = cord.frustumCulled = false; heart.visible = cord.visible = false; heart.scale.setScalar(SIZE); root.add(heart, cord);
  const S = { ph: 0, bits: 0 }, a = V(), d = V();
  return {
    heart, cord, U, S,
    /** p, q: where it lies; eye: where she hangs; o: { size 0..1, linked 0..1 cord, fist, swell, row 0..1, hunger 0..1, taut } */
    set(dt, p, q, eye, o) {
      heart.visible = o.size > 0.02; cord.visible = heart.visible && o.linked > 0.02; if (!heart.visible) return; heart.position.copy(p); heart.quaternion.copy(q); heart.scale.setScalar(SIZE * o.size);
      const rate = 1.05 + 0.9 * o.row + 2.3 * o.hunger ** 2 + 2.0 * o.swell; S.ph += dt * rate; if (S.ph >= 1) { S.ph -= Math.floor(S.ph); S.bits++; } const b = S.ph, kick = (t, w) => (t < 0 ? 0 : sin(PI * min(1, t / w)));      // one beat: the ears, then the body
      U.uT.value += dt; U.uBeat2.value = kick(b, 0.22) * (1 - 0.7 * o.fist); U.uBeat.value = kick(b - 0.14, 0.34) * (1 - 0.6 * o.fist); U.uRun.value = max(0, b - 0.14); U.uFist.value = damp(U.uFist.value, o.fist, 26, dt); U.uSwell.value = damp(U.uSwell.value, o.swell, 14, dt); U.uRot.value = damp(U.uRot.value, o.hunger > 0.45 ? min(1, (o.hunger - 0.45) / 0.5) : 0, 4, dt); U.uTaut.value = damp(U.uTaut.value, o.taut, 12, dt); U.uThick.value = o.linked;
      if (!cord.visible) return; const P = U.uP.value; heart.updateMatrixWorld(true); P[0].copy(TOP).applyMatrix4(heart.matrixWorld); P[3].copy(eye); d.subVectors(P[3], P[0]); const L = d.length(), sag = (1 - U.uTaut.value) * (0.10 + 0.22 * L); a.set(0, 1, 0).applyQuaternion(q); P[1].copy(P[0]).addScaledVector(a, 0.30 * L * (1 - 0.6 * U.uTaut.value)).addScaledVector(d, 0.12); P[1].z += 0.02; P[2].copy(P[0]).addScaledVector(d, 0.72); P[2].y -= sag * 0.55; P[2].z += 0.03 * (1 - U.uTaut.value);
    },
    hide() { heart.visible = cord.visible = false; },
  };
}
