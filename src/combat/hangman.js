// SAYONARA "After You", out in the world: when many petals are about to say goodbye at once, the third one comes, whose hood the two of them only borrow.
// He rises out of the dark behind the one who carries most, takes the rope in one hand and with the other shows the way, politely. The blade falls when his hand does (blockMarks.js). Then he looks at you, bows, and is not there.
// The body: tools/skins/hangman.py. His clothes were draped by a cloth solver in three attitudes (arms down; one arm up and one offered; the bow); here nine bones carry them and what the cloth did there is laid on top, and what it does when he moves lags behind him.
// He stands behind the condemned and in the depth of the world, in the light of the hall and mostly dark: he never covers what can hurt you. One of him, made once, one draw, nothing per frame. Looks only.
import * as THREE from 'three';
import { SKIN } from './vmTime.js';
import { HANG, hangmanAt } from './actTimes.js';
import { gltfLoader } from '../core/gltf.js';
import { assetBuffer, assetUrl } from '../core/assets.js';
import glb from '../assets/skins/hangman.glb';
import paint from '../assets/skins/hangman_c.webp';
import relief from '../assets/skins/hangman_n.webp';

const { sin, exp, min, max, hypot, atan2, abs } = Math, HIGH = 2.05, clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
let BODY = null, wait = null;
export const loadHangman = () => (wait ??= typeof document === 'undefined' ? Promise.resolve(null) : assetBuffer(glb).then((b) => new Promise((ok, no) => gltfLoader().parse(b, '', ok, no))).then((r) => { let m = null; r.scene.traverse((o) => { if (o.isMesh) m = o; }); return (BODY = unpack(m)); }).catch((e) => { console.warn('hangman glb', e); wait = null; return null; }));
/** The file is shorts; here they become points again, and every attitude gets the normals of its own folds. */
function unpack(m) {
  const A = m.geometry.attributes, X = m.userData.q ? m.userData : m.parent.userData, n = A._pos.count, ix = m.geometry.index.array, J = A._jnt.array, W = A._wgt, K = A._knd, read = (a, k) => { const o = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) o[i * 3 + c] = a.array[i * 4 + c] / 32767 * k; return o; };
  const P = read(A._pos, X.q.POSITION), D = [read(A._dr, X.q._DR), read(A._dl, X.q._DL), read(A._db, X.q._DB)], uv = new Float32Array(n * 2); for (let i = 0; i < n * 2; i++) uv[i] = A._uv.array[i] / 32767 * X.q.uv;
  const same = new Map(), id = new Int32Array(n); for (let i = 0; i < n; i++) { const k = `${Math.round(P[i * 3] * 2e4)},${Math.round(P[i * 3 + 1] * 2e4)},${Math.round(P[i * 3 + 2] * 2e4)},${K.array[i * 4]}`; if (!same.has(k)) same.set(k, i); id[i] = same.get(k); }      // where the map is cut the cloth is not
  const shade = (p) => { const o = new Float32Array(n * 3); for (let t = 0; t < ix.length; t += 3) { const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (let k = 0; k < 3; k++) { const q = id[ix[t + k]] * 3; o[q] += x; o[q + 1] += y; o[q + 2] += z; } } for (let i = 0; i < n; i++) { const q = id[i] * 3, l = hypot(o[q], o[q + 1], o[q + 2]) || 1; if (id[i] === i) { o[q] /= l; o[q + 1] /= l; o[q + 2] /= l; } else { o[i * 3] = o[q]; o[i * 3 + 1] = o[q + 1]; o[i * 3 + 2] = o[q + 2]; } } return o; };
  const N = shade(P), rig = makeRig(X), B = rig.B, v = new THREE.Vector3(), s = new THREE.Vector3(), M = new THREE.Matrix4(), skin = (src, i, w) => { s.set(0, 0, 0); for (let k = 0; k < 4; k++) { const g = W.getComponent(i, k); if (g > 0) { v.set(src[i * 3], src[i * 3 + 1], src[i * 3 + 2]); if (w) v.applyMatrix4(B[J[i * 4 + k]]); else v.transformDirection(B[J[i * 4 + k]]); s.addScaledVector(v, g); } } return s; };
  const back = [], E = [0, 1, 2].map(() => new Float32Array(n * 3)); for (const [bow, on] of [[0, [0, 1]], [1, [2]]]) {      // the turned normal of the attitude itself, less what the bones alone would make of it
    rig.pose(1 - bow, 1 - bow, bow); B[9].identity(); if (bow) back[2] = B[7].clone().invert(); else { back[0] = B[4].clone().invert(); back[1] = B[7].clone().invert(); } const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { skin(P, i, true).toArray(p, i * 3); for (const d of on) for (let c = 0; c < 3; c++) p[i * 3 + c] += D[d][i * 3 + c]; } const f = shade(p); for (let i = 0; i < n; i++) { skin(N, i, false); const x = P[i * 3], h = clamp((x + 0.08) / 0.16, 0, 1), r = bow ? 1 : 1 - h * h * (3 - 2 * h); for (let c = 0; c < 3; c++) { const e = f[i * 3 + c] - s.getComponent(c); if (bow) E[2][i * 3 + c] = e; else { E[0][i * 3 + c] = e * r; E[1][i * 3 + c] = e * (1 - r); } } } }
  const T = new Float32Array(n * 3); for (let i = 0; i < n; i++) { let a = 0; for (let k = 0; k < 4; k++) { const j = J[i * 4 + k], g = W.getComponent(i, k); a += j > 2 && j < 6 ? g : j > 5 && j < 9 ? -g : 0; } T[i * 3] = K.array[i * 4]; T[i * 3 + 1] = K.array[i * 4 + 1] / 255; T[i * 3 + 2] = a; }      // what it is made of, how loose it hangs, on which arm
  const g = new THREE.BufferGeometry(), put = (k, a, c) => g.setAttribute(k, new THREE.BufferAttribute(a, c)); put('position', P, 3); put('normal', N, 3); put('uv', uv, 2); put('aJ', new Uint8Array(J), 4); g.setAttribute('aW', new THREE.BufferAttribute(new Uint8Array(W.array), 4, true)); put('aK', T, 3); ['dR', 'dL', 'dB'].forEach((k, i) => { put(k, D[i], 3); put('n' + k, E[i], 3); }); g.setIndex(new THREE.BufferAttribute(new Uint16Array(ix), 1)); return { geometry: g, rig, back };
}
/** Nine bones, each against its father, and between which attitudes they stand: up (his right arm), offer (the left), bow. The tenth is the rope. */
function makeRig(X) {
  const Q = (k) => X.poses[k].map((b) => ({ p: new THREE.Vector3(b[0], b[1], b[2]), q: new THREE.Quaternion(b[3], b[4], b[5], b[6]) })), R = Q('rest'), S = Q('side'), O = Q('offer'), L = Q('bow'), rest = X.joints.map((j) => new THREE.Vector3(...j)), B = Array.from({ length: 10 }, () => new THREE.Matrix4()), one = new THREE.Vector3(1, 1, 1), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), p = new THREE.Vector3(), t = new THREE.Vector3(), M = new THREE.Matrix4(), more = Array.from({ length: 9 }, () => new THREE.Quaternion());
  return { B, more, grip: new THREE.Vector3(...X.grip), rest,
    /** path 0: straight there, 1: out to the side and round, as an arm is lifted */
    pose(up, offer, bow, path = 1) {
      for (let i = 0; i < 9; i++) {
        const w = i < 3 ? (up + offer) / 2 : i < 6 ? up : offer; q.slerpQuaternions(R[i].q, O[i].q, w); p.lerpVectors(R[i].p, O[i].p, w); if (i > 2 && path > 0) { q.slerpQuaternions(R[i].q, S[i].q, w); q2.slerpQuaternions(S[i].q, O[i].q, w); q.slerp(q2, w); if (path < 1) { q2.slerpQuaternions(R[i].q, O[i].q, w); q.slerp(q2, 1 - path); } }
        if (bow > 0) { q.slerp(L[i].q, bow); p.lerp(L[i].p, bow); } q.multiply(more[i]); const f = X.par[i];      /* a skin matrix takes the joint at rest to where it is now */
        M.makeRotationFromQuaternion(q); t.copy(rest[i]).applyMatrix4(M); M.setPosition(p.x - t.x, p.y - t.y, p.z - t.z); if (f < 0) B[i].copy(M); else B[i].multiplyMatrices(B[f], M);
      }
    } };
}
const CUT = 0.42;
function makeMaterial(env, U, ready) {
  const load = new THREE.TextureLoader(), tex = (u, srgb) => { const t = load.load(assetUrl(u), ready); t.flipY = false; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const m = new THREE.MeshStandardMaterial({ name: 'hangman', color: new THREE.Color(0.82, 0.82, 0.82), map: tex(paint, true), normalMap: tex(relief), roughness: 1, metalness: 0, envMap: env, envMapIntensity: 1.0, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aJ, aW; attribute vec3 aK, dR, dL, dB, ndR, ndL, ndB; uniform mat4 uB[10]; uniform vec3 uK, uLag, uLagR, uLagL; uniform mat3 uTR, uTL, uTB; uniform float uT; varying vec3 vP; varying vec2 vK;`).replace('#include <beginnormal_vertex>', `
      mat4 mB = uB[int(aJ.x)] * aW.x + uB[int(aJ.y)] * aW.y + uB[int(aJ.z)] * aW.z + uB[int(aJ.w)] * aW.w; float aR = clamp(aK.z * 1.5, 0.0, 1.0), aL = clamp(-aK.z * 1.5, 0.0, 1.0); mat3 tR = uTR * aR + mat3(1.0 - aR), tL = uTL * aL + mat3(1.0 - aL), tB = uTB * aL + mat3(1.0 - aL); /* a sleeve keeps to its arm on the way from one attitude to the other */ vec3 objectNormal = mat3(mB) * normal + tR * ndR * uK.x + tL * ndL * uK.y + tB * ndB * uK.z;`).replace('#include <begin_vertex>', `
      vec3 transformed = (mB * vec4(position, 1.0)).xyz + tR * dR * uK.x + tL * dL * uK.y + tB * dB * uK.z; vK = vec2(aK.x, position.y);
      { float l = aK.y, r = clamp(aK.z, 0.0, 1.0), f = clamp(-aK.z, 0.0, 1.0); transformed += (uLag * (1.0 - r - f) + uLagR * r + uLagL * f) * l; /* the hem never quite rests */ float a = atan(transformed.x, transformed.z); transformed.xz += l * 0.022 * vec2(sin(uT * 1.5 + a * 3.0 + transformed.y * 3.0), sin(uT * 1.2 + a * 2.0 + transformed.y * 4.0 + 1.0)); }
      vP = transformed;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uHere, uT, uTop; varying vec3 vP; varying vec2 vK; float hh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float hn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hh(i), hh(i + vec2(1, 0)), f.x), mix(hh(i + vec2(0, 1)), hh(i + 1.0), f.x), f.y); }
      bool is(float k) { return abs(vK.x - k) < 0.5; }`).replace('#include <map_fragment>', `
      /* he does not grow pale, he comes apart into the dark: first the hem, last the shoulders, in tatters and in grain */
      { float t = hn(vP.xy * 9.0 + vP.z * 5.0) * 0.6 + hn(vP.xy * 31.0) * 0.4, a = uHere * 1.02; if (is(7.0)) a *= smoothstep(uTop, uTop - 1.6, vK.y); else a = min(a, uHere * smoothstep(-0.06, 0.46, vP.y + 0.34 * (t - 0.5))); if (a <= mix(hh(floor(gl_FragCoord.xy) + 0.5), t, 0.35) * 0.98 + 0.01) discard; }
      vec4 pt = vec4(0.012, 0.008, 0.007, 1.0); if (!is(4.0)) { pt = texture2D(map, vMapUv); if (pt.a < ${CUT} && vK.x < 2.5) discard; } if (is(0.0) || is(2.0)) pt.rgb = mix(pt.rgb, vec3(dot(pt.rgb, vec3(0.3, 0.6, 0.1))) * vec3(0.93, 0.94, 1.0), 0.55); diffuseColor.rgb *= pt.rgb; float wet = is(4.0) ? 0.0 : smoothstep(1.6, 3.4, pt.r / (pt.g + 0.006));`).replace('#include <roughnessmap_fragment>', `
      float roughnessFactor = is(4.0) ? 0.16 : is(1.0) ? 0.66 : is(3.0) ? 0.50 : is(5.0) ? 0.62 : 0.93; roughnessFactor = mix(roughnessFactor, 0.40, wet * 0.75);`).replace('#include <normal_fragment_maps>', `
      float fold = 1.0; if (!is(4.0)) { vec3 q = texture2D(normalMap, vNormalMapUv).xyz; fold = q.z; q.xy = q.xy * 2.0 - 1.0; q.z = sqrt(clamp(1.0 - dot(q.xy, q.xy), 0.02, 1.0)); normal = normalize(tbn * q); }`).replace('#include <opaque_fragment>', `
      float nv = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), k = mix(0.30, 1.0, fold); if (!gl_FrontFacing) k *= 0.16; /* the inside of a sleeve, of the cowl */ if (is(3.0)) k *= 0.16;
      outgoingLight = totalDiffuse * k * mix(0.45, 1.0, fold) + totalSpecular * k * fold; if (gl_FrontFacing && vK.x < 2.5) outgoingLight += irradiance * diffuseColor.rgb * pow(1.0 - nv, 2.5) * 0.60 * fold; /* what stands off the wool takes the light from behind */
      if (is(4.0)) { vec2 e = vMapUv; float r = length(e), lid = smoothstep(0.55, 0.25, e.y) * smoothstep(-0.95, -0.65, e.y); /* no more of them than is wet: a rim of white under the lid, and one light in each */ outgoingLight = vec3(0.022, 0.017, 0.014) * smoothstep(1.5, 0.9, r) * smoothstep(0.42, 0.60, r) * lid + vec3(0.50, 0.44, 0.38) * pow(clamp(dot(reflect(-normalize(vViewPosition), normal), normalize(vec3(-0.35, 0.45, 0.8))), 0.0, 1.0), 26.0) * lid; }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'hangman8'; return m;
}
const spring = (s, v, a, w, z, dt) => { for (let k = 0; k < 3; k++) { v[k] += (-w * w * s[k] - 2 * z * w * v[k] - a[k]) * dt; s[k] = clamp(s[k] + v[k] * dt, -0.42, 0.42); } };

/** h: { env() → the light the weapons are seen in, prep(object): compile it ahead, upload(texture): to the card before it is seen, ground(x, z, y) → the floor } */
export function makeHangman(scene, h) {
  let him = null, U = null, rig = null, asked = false; const S = { t: -1, c: -1, gone: -1, m: null, gen: 0, x: 0, y: 0, z: 0, ax: 0, az: 1, s: 1, r: 0.5, free: -99, clock: 0, fresh: true }, E = new THREE.Euler(0, 0, 0, 'YXZ'), v = new THREE.Vector3(), g = new THREE.Vector3(), wl = new THREE.Vector3(), MA = new THREE.Matrix4(), three = () => [0, 0, 0], F = { b: three(), bv: three(), r: three(), rv: three(), l: three(), lv: three(), a: three(), pr: three(), pl: three(), pb: three(), vr: three(), vl: three(), vb: three() };
  function build() {
    if (him) return true; if (typeof document === 'undefined') return false; if (!BODY) { if (!asked) { asked = true; loadHangman().then((k) => { asked = false; if (k) build(); }); } return false; } const env = h.env?.(); if (!env) return false; rig = BODY.rig;
    U = { uT: SKIN.time, uHere: { value: 0 }, uTop: { value: 3.3 }, uB: { value: rig.B }, uK: { value: new THREE.Vector3() }, uTR: { value: new THREE.Matrix3() }, uTL: { value: new THREE.Matrix3() }, uTB: { value: new THREE.Matrix3() }, uLag: { value: new THREE.Vector3() }, uLagR: { value: new THREE.Vector3() }, uLagL: { value: new THREE.Vector3() } };
    him = new THREE.Mesh(BODY.geometry, makeMaterial(env, U, h.upload)); him.frustumCulled = false; him.visible = false; him.name = 'hangman'; scene.add(him); h.prep?.(him); return true;
  }
  const over = () => { S.t = S.c = S.gone = -1; S.m = null; if (him) him.visible = false; };
  /** What hangs on a thing that moves: it stays behind, comes after, and goes a little too far. */
  function lag(p, pos, vel, s, sv, w, z, dt) { for (let k = 0; k < 3; k++) { const n = S.fresh ? 0 : (p.getComponent(k) - pos[k]) / dt; F.a[k] = clamp((n - vel[k]) / dt, -160, 160); vel[k] = n; pos[k] = p.getComponent(k); } if (S.fresh) { s.fill(0); sv.fill(0); return; } const n = Math.ceil(dt / 0.012); for (let i = 0; i < n; i++) spring(s, sv, F.a, w, z, dt / n); }
  /** A sleeve swings about the arm in it, it does not fly off along it. */ const along = (l, i) => { g.copy(rig.rest[i + 2]).applyMatrix4(rig.B[i + 1]).sub(v.copy(rig.rest[i + 1]).applyMatrix4(rig.B[i + 1])).normalize(); l.addScaledVector(g, -0.9 * l.dot(g)); };
  return { build, get dbg() { return { S, him, rig, U }; }, reset() { over(); S.free = -99; },
    /** The hands have let go of the pistols: he comes for m. */
    rise(m, eye) {
      if (!m || S.t >= 0 || S.clock < S.free || !build()) return false; const dx = m.x - eye.x, dz = m.z - eye.z, d = hypot(dx, dz) || 1; S.t = 0; S.c = S.gone = -1; S.m = m; S.gen = m.gen; S.x = m.x; S.z = m.z; S.y = h.ground?.(m.x, m.z, m.y) ?? m.y; S.ax = dx / d; S.az = dz / d; S.s = min(10, max(5.2, (m.height ?? 1.8) * 2.7)) / HIGH; S.r = m.radius ?? 0.5; S.fresh = true; return true;
    },
    /** The goodbye is said. */ fall() { if (S.t >= 0 && S.c < 0 && S.gone < 0) S.c = 0; },
    /** It will not be said. */ leave() { if (S.t >= 0 && S.c < 0 && S.gone < 0) S.gone = 0; },
    update(dt, eye) {
      S.clock += dt; if (S.t < 0) return; S.t += dt; if (S.c >= 0) S.c += dt; if (S.gone >= 0) S.gone += dt; if (S.c < 0 && S.gone < 0 && S.t > HANG.stay) S.gone = 0; if (S.c > HANG.all || S.gone > 0.36) { S.free = S.clock + (S.c > 0 ? HANG.rest : 1); over(); return; }
      const m = S.m, A = hangmanAt(S.t, S.c, S.gone), T = S.clock; if (m && S.c < 0 && m.active && m.gen === S.gen && m.state !== 'dead') { S.x = m.x; S.z = m.z; } const back = S.r + 0.66 * S.s + 0.25, px = S.x + S.ax * back, pz = S.z + S.az * back, py = S.y - 0.62 * S.s * (1 - A.rise) - 0.12 * S.s * A.sinks, far = hypot(eye.x - px, eye.z - pz) || 1;
      him.visible = true; him.position.set(px, py, pz); him.rotation.set(0, atan2(eye.x - px, eye.z - pz), 0); him.scale.set(S.s * 0.96, S.s * 1.08, S.s * 0.96); U.uHere.value = A.here;
      // he comes up bent and straightens; he breathes; the blow goes through him from the hand to the shoulder, to the back, to the head
      const q = rig.more, breath = sin(T * 1.5), up = A.lift * (1 - A.fall), L = A.look, B = A.bow, low = 1 - A.rise; q[0].setFromEuler(E.set(0.05 * low, 0, 0.012 * sin(T * 0.7))); q[1].setFromEuler(E.set(0.42 * low + 0.012 * breath + 0.15 * A.blow, 0.10 * A.blow, -0.07 * A.blow + 0.010 * sin(T * 0.7 + 1)));
      const down = clamp(atan2(py + 1.86 * S.s - eye.y, far), -0.2, 0.7); q[2].setFromEuler(E.set((0.30 * low + 0.20 + 0.16 * A.nod) * (1 - L) + (down * 0.75 - 0.05) * L * (1 - B) + 0.10 * B, 0.05 * sin(T * 0.6) * (1 - L), 0.09 * L * (1 - B)));      // before: down at the one it is about; after: at you
      q[3].setFromEuler(E.set(0, 0, 0)); rig.pose(up, A.offer, B, 1 - 0.75 * A.drop); U.uK.value.set(clamp(up, 0, 1.05), A.offer, B); U.uTR.value.setFromMatrix4(MA.multiplyMatrices(rig.B[4], BODY.back[0])); U.uTL.value.setFromMatrix4(MA.multiplyMatrices(rig.B[7], BODY.back[1])); U.uTB.value.setFromMatrix4(MA.multiplyMatrices(rig.B[7], BODY.back[2]));
      // the rope: it hangs from somewhere, he only holds it; when the blade goes, it goes
      g.copy(rig.grip).applyMatrix4(rig.B[5]); if (S.c < 0) wl.copy(g); else wl.y += dt * (1.5 + 30 * S.c); rig.B[9].makeRotationZ(S.c < 0 ? 0.012 * sin(T * 2.3) : 0.03 * sin(S.c * 40) * exp(-S.c * 5)); rig.B[9].setPosition(wl); if (up < 0.4 && S.c < 0 || S.c > 0.6) rig.B[9].makeScale(0, 0, 0);
      const d = max(dt, 1e-4); lag(v.set(0, 1.2, 0).applyMatrix4(rig.B[1]).setY(v.y + py / S.s), F.pb, F.vb, F.b, F.bv, 7.0, 0.30, d); lag(g, F.pr, F.vr, F.r, F.rv, 9.5, 0.30, d); lag(v.copy(rig.rest[8]).applyMatrix4(rig.B[8]), F.pl, F.vl, F.l, F.lv, 9.5, 0.34, d); S.fresh = false; U.uLag.value.fromArray(F.b); along(U.uLagR.value.fromArray(F.r), 3); along(U.uLagL.value.fromArray(F.l), 6);
    } };
}
