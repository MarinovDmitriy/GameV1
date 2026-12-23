// Ossuary Wyrm: the look and the motion of its body. bossAI moves the head and nine hit capsules along its trail; here a spline
// runs through them and carries vertebrae, walking ribs and a cord of raw flesh. The model: tools/pipeline/py/wyrm.py.
import * as THREE from 'three';
import { gltfLoader } from '../core/gltf.js';
import { assetBuffer } from '../core/assets.js';
import { grungeTexture } from '../combat/vmNoir.js';
import wyrmGlb from '../assets/mobs/wyrm.glb';

const SC = 1.25, STEP = 0.78, MAX = 29, RINGS = 44, SIDES = 7, ROCKS = 96, SPINE = 1.5;   // SPINE: spine height above the floor, so rib claws touch it
const HINGE = [0, 1.28, -0.55];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** Girth along the body, 0 neck … 1 tail tip. */
export const girth = (k) => (0.82 + 0.18 * ss(0, 0.18, k)) * (1 - 0.72 * ss(0.45, 1, k));
/** Moves in which it rears up and slams its skull down: the moments of the blows. */
export function slams(move, red) {
  if (move === 'garden') return [0.8];
  if (move === 'thorns') return [1.25];
  if (move === 'coil') return [];
  if (move === 'crescents') return Array.from({ length: red ? 5 : 3 }, (_, i) => 0.65 + i * 0.6);
  return null;
}
/** 0 = lying, 1 = reared to full height. Rises before a blow, falls in a tenth of a second. */
export function rear(move, mt, red) {
  const hits = slams(move, red); if (!hits) return 0;
  for (let i = 0; i < hits.length; i++) if (mt < hits[i]) { const from = i ? hits[i - 1] + 0.12 : 0, d = 0.1; return ss(from, hits[i] - d - 0.08, mt) * (1 - ss(hits[i] - d, hits[i], mt)); }
  return 0;
}

function boneMaterial(name, stone = false) {
  const m = new THREE.MeshStandardMaterial({ name, vertexColors: !stone, color: stone ? 0x4a4248 : 0xffffff, roughness: 0.8, metalness: 0, flatShading: stone });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uGrunge = { value: grungeTexture() };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLP; varying vec3 vLN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLP = position; vLN = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uGrunge; varying vec3 vLP; varying vec3 vLN;
      vec3 tri(float s){ vec3 w = pow(abs(normalize(vLN)), vec3(4.0)); w /= w.x + w.y + w.z; return texture2D(uGrunge, vLP.zy * s).rgb * w.x + texture2D(uGrunge, vLP.zx * s + 0.37).rgb * w.y + texture2D(uGrunge, vLP.xy * s + 0.71).rgb * w.z; }`);
    if (!stone) sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `
      float ao = vColor.r; vec3 g1 = tri(0.42), g2 = tri(1.7);
      vec3 ivory = mix(vec3(0.17, 0.125, 0.075), vec3(0.4, 0.335, 0.235), smoothstep(0.25, 0.75, g1.b));   // old, unevenly yellowed
      ivory *= mix(0.7, 1.1, g2.r) * (1.0 - 0.45 * g2.g);
      vec3 pit = vec3(0.075, 0.022, 0.016);                                                             // what is left in the hollows
      diffuseColor.rgb = mix(pit, ivory, smoothstep(0.18, 0.86, ao + (g2.b - 0.5) * 0.25));
      float gore = smoothstep(0.58, 0.8, g1.b * 0.6 + g1.r * 0.5 + (1.0 - ao) * 0.35);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.07, 0.004, 0.004), gore * 0.8);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(0.62, 0.9, g2.r), 0.3, gore * 0.7);')
      .replace('#include <opaque_fragment>', 'float rimB = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 3.0);\n outgoingLight += diffuseColor.rgb * 0.18 + vec3(0.55, 0.2, 0.1) * rimB * 0.35 * ao;\n#include <opaque_fragment>');
    else sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= 0.45 + tri(0.9).b * 1.1;');
    // relief from the same texture (bump by screen-space derivatives)
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float hB = (tri(1.7).b * 0.6 + tri(4.1).r * 0.4) * 0.03; vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition), r1 = cross(dpy, normal), r2 = cross(normal, dpx); float dt = dot(dpx, r1);
        vec3 gr = sign(dt) * (dFdx(hB) * r1 + dFdy(hB) * r2); normal = normalize(abs(dt) * normal - gr); }`);
  };
  m.customProgramCacheKey = () => 'wyrm-' + (stone ? 'stone' : 'bone');
  return m;
}

function glowTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,0.9)'); r.addColorStop(0.3, 'rgba(255,255,255,0.28)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
const mirrored = (g) => {
  const o = g.clone(), p = o.attributes.position, n = o.attributes.normal, ix = o.index;
  for (let i = 0; i < p.count; i++) { p.setX(i, -p.getX(i)); n.setX(i, -n.getX(i)); }
  for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a); }
  return o;
};

/** ground(x, z, y): floor height. fx: particles + impacts (optional). */
export function makeWyrm(scene, { ground = () => 0, fx = null } = {}) {
  const root = new THREE.Group(); root.visible = false; scene.add(root);
  const bone = boneMaterial('wyrm-bone'), stone = boneMaterial('wyrm-stone', true);
  const flesh = new THREE.MeshStandardMaterial({ name: 'wyrm-flesh', color: 0x4c0a0c, roughness: 0.36, metalness: 0.05 });
  const ember = new THREE.MeshBasicMaterial({ color: 0xff3a12, toneMapped: false });
  const halo = new THREE.SpriteMaterial({ map: glowTexture(), color: 0xff3a12, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false });
  const parts = { head: null, jaw: null, vert: null, ribR: null, ribL: null };

  // the cord: a tube rebuilt every frame
  const cg = new THREE.BufferGeometry(), cp = new Float32Array(RINGS * SIDES * 3), cn = new Float32Array(RINGS * SIDES * 3), ci = [];
  for (let r = 0; r < RINGS - 1; r++) for (let s = 0; s < SIDES; s++) { const a = r * SIDES + s, b = r * SIDES + (s + 1) % SIDES; ci.push(a, a + SIDES, b, b, a + SIDES, b + SIDES); }
  cg.setAttribute('position', new THREE.BufferAttribute(cp, 3).setUsage(THREE.DynamicDrawUsage)); cg.setAttribute('normal', new THREE.BufferAttribute(cn, 3).setUsage(THREE.DynamicDrawUsage)); cg.setIndex(ci);
  const cord = new THREE.Mesh(cg, flesh); cord.frustumCulled = false; root.add(cord);

  // broken floor: a mound that runs above the buried wyrm, and slabs thrown when it breaks through
  const rg = new THREE.DodecahedronGeometry(1, 0); { const p = rg.attributes.position; for (let i = 0; i < p.count; i++) { const h = Math.sin(p.getX(i) * 7.1 + p.getY(i) * 3.3 + p.getZ(i) * 5.7); p.setXYZ(i, p.getX(i) * (1 + h * 0.18), p.getY(i) * 0.62, p.getZ(i) * (1 - h * 0.15)); } rg.computeVertexNormals(); }
  const rocks = new THREE.InstancedMesh(rg, stone, ROCKS); rocks.instanceMatrix.setUsage(THREE.DynamicDrawUsage); rocks.frustumCulled = false; rocks.count = 0; rocks.castShadow = true; scene.add(rocks);
  const live = [];
  const rock = (o) => { if (live.length >= ROCKS) live.shift(); live.push({ t: 0, vx: 0, vy: 0, vz: 0, wx: 0, wz: 0, rx: Math.random() * 6, ry: Math.random() * 6, rz: Math.random() * 6, fly: false, life: 1.6, ...o }); };

  assetBuffer(wyrmGlb).then((buf) => gltfLoader().parse(buf, '', (gltf) => {
    const G = {}; gltf.scene.updateMatrixWorld(true); gltf.scene.traverse((o) => { if (o.isMesh) for (const k of ['head', 'jaw', 'vert', 'rib']) if (o.name.startsWith(k)) G[k] = o.geometry; });
    const mesh = (g) => { const m = new THREE.Mesh(g, bone); m.castShadow = true; return m; }, inst = (g) => { const m = new THREE.InstancedMesh(g, bone, MAX); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = true; m.count = 0; root.add(m); return m; };
    parts.head = mesh(G.head); parts.jaw = mesh(G.jaw); parts.jaw.position.set(...HINGE); parts.head.add(parts.jaw); parts.head.rotation.order = 'YXZ'; root.add(parts.head);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), ember); e.position.set(s * 0.5, 1.74, 0.5); parts.head.add(e); const h = new THREE.Sprite(halo); h.position.set(s * 0.62, 1.74, 0.56); h.scale.setScalar(0.62); parts.head.add(h); }
    parts.vert = inst(G.vert); parts.ribR = inst(G.rib); parts.ribL = inst(mirrored(G.rib));
  }));

  const C = Array.from({ length: 12 }, () => new THREE.Vector3()), P = Array.from({ length: RINGS + 1 }, () => new THREE.Vector3());
  const T = new THREE.Vector3(), U = new THREE.Vector3(0, 1, 0), S = new THREE.Vector3(), W = new THREE.Vector3(), pu = new THREE.Vector3(0, 1, 0);
  const m4 = new THREE.Matrix4(), m5 = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), v = new THREE.Vector3(), sv = new THREE.Vector3();
  let t = 0, walk = 0, st = null, wreck = null, mound = 0;

  const cat = (a, b, c, d, k) => 0.5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k * k * k);
  function burst(x, y, z, n, power) {   // the floor gives way
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = 0.6 + Math.random() * 1.6, s = 0.12 + Math.random() ** 2 * 0.42, k = power * (0.35 + Math.random());
      rock({ x: x + Math.cos(a) * r, y: y + 0.1, z: z + Math.sin(a) * r, s, fly: true, vx: Math.cos(a) * k * 0.55, vz: Math.sin(a) * k * 0.55, vy: k * (1.1 - s), wx: (Math.random() - 0.5) * 14, wz: (Math.random() - 0.5) * 14, floor: y, life: 3 + Math.random() * 2 }); }
    if (!fx) return;
    fx.im.crack(x, y, z, 2.2 + power * 0.28, 0x7a2a10, 3.2); fx.im.wall(x, y, z, 0.8, 2.5 + power * 0.35, 1 + power * 0.22, 0xa08c78, 0.75, 0.95); fx.im.splash(x, y + 1.2, z, 1.6 + power * 0.18, 0x9a8672, 0.5, 2, 0.8);
  }

  function pose(b, dt, dead) {
    const { m } = b, red = b.phase === 2, mv = b.turn > 0 ? 'turn' : b.move, n = Math.min(C.length - 1, b.parts.length + 1);
    const gy = ground(m.x, m.z, Math.max(m.y, st?.gy ?? m.y) + 1.5), deep = m.y - gy;
    if (!st || st.b !== b) st = { b, x: m.x, y: m.y, z: m.z, gy, deep, jaw: 0, pitch: 0, air: 0, up: 0, slam: 0, side: b.parts.map(() => 0) };
    const moved = Math.hypot(m.x - st.x, m.z - st.z); walk += Math.min(moved, 1.5);
    // through the floor and back
    if (deep < -0.9 && st.deep >= -0.9) burst(m.x, gy, m.z, 16, 6); else if (deep > -0.9 && st.deep <= -0.9) burst(m.x, gy, m.z, 34, 11);
    if (deep > 2.4) st.air = 1; else if (st.air && deep < 0.5) { st.air = 0; if (deep > -0.9) burst(m.x, gy, m.z, 20, 7); }
    if (deep < -1.4 && (mound += moved) > 0.55) {
      mound = 0; for (let i = 0; i < 3; i++) { const a = Math.random() * 6.283, r = Math.random() * 1.1, s = 0.28 + Math.random() * 0.4; rock({ x: m.x + Math.cos(a) * r, y: gy, z: m.z + Math.sin(a) * r, s: s * (1.25 - r * 0.5), floor: gy, life: 1.5 + Math.random() * 0.7 }); }
      if (fx) { fx.im.crack(m.x, gy, m.z, 1.7, 0x5a1c0c, 1.8); fx.im.wall(m.x, gy, m.z, 0.5, 1.9, 0.8, 0xa08c78, 0.45, 0.8); }
    }
    b.parts.forEach((p, i) => { const s = p.y - gy > -0.9 ? 1 : -1; if (st.side[i] && s !== st.side[i] && Math.hypot(p.x - m.x, p.z - m.z) < 30) burst(p.x, gy, p.z, 2, 3); st.side[i] = s; });

    const up = mv === 'turn' ? ss(0, 0.8, 2.6 - b.turn) * (1 - ss(2.4, 2.6, 2.6 - b.turn)) : rear(mv, b.mt, red), rise = Math.max(up, st.up - dt * 9);
    if (st.up > 0.5 && up < 0.35 && mv !== 'turn' && deep > -0.5) st.slam = 1; if (st.slam && up < 0.05) { st.slam = 0; burst(m.x + Math.sin(m.yaw) * 2.5, gy, m.z + Math.cos(m.yaw) * 2.5, 9, 5); }
    st.up = rise;
    // control points: head, then the capsules; the front of the body is lifted when it rears
    for (let i = 0; i < n; i++) {
      const e = i ? b.parts[i - 1] : m, k = i / (n - 1), lift = rise * 3.1 * (1 - ss(0, 3.2, i)) - rise * 0.25 * ss(0, 2, i) * (1 - ss(2, 4, i));
      C[i].set(e.x, e.y + SPINE * SC * girth(k) + lift, e.z);
    }
    if (rise > 0.01) { C[0].x -= Math.sin(m.yaw) * rise * 1.4; C[0].z -= Math.cos(m.yaw) * rise * 1.4; }
    // even steps along the spline
    let len = 0; const L = []; { let px = C[0].x, py = C[0].y, pz = C[0].z; L.push([0, 0, px, py, pz]);
      for (let i = 0; i < n - 1; i++) { const a = C[Math.max(0, i - 1)], c = C[i], d = C[i + 1], f = C[Math.min(n - 1, i + 2)];
        for (let j = 1; j <= 8; j++) { const k = j / 8, x = cat(a.x, c.x, d.x, f.x, k), y = cat(a.y, c.y, d.y, f.y, k), z = cat(a.z, c.z, d.z, f.z, k); len += Math.hypot(x - px, y - py, z - pz); L.push([len, i + k, x, y, z]); px = x; py = y; pz = z; } } }
    let li = 0; const at = (s, out) => { while (li > 0 && L[li][0] > s) li--; while (li < L.length - 2 && L[li + 1][0] < s) li++; const A = L[li], B = L[li + 1], k = clamp((s - A[0]) / (B[0] - A[0] || 1), 0, 1); return out.set(A[2] + (B[2] - A[2]) * k, A[3] + (B[3] - A[3]) * k, A[4] + (B[4] - A[4]) * k); };

    // head
    const H = parts.head, dx = C[0].x - C[1].x, dy = C[0].y - C[1].y, dz = C[0].z - C[1].z, flat = Math.hypot(dx, dz), vy = (m.y - st.y) / Math.max(dt, 1e-3), hv = moved / Math.max(dt, 1e-3);
    const want = rise > 0.02 ? 0.75 * rise - 0.55 * (st.up > 0 && up < rise ? 1 : 0) : Math.abs(deep) > 0.6 || Math.abs(vy) > 3 ? Math.atan2(vy, Math.max(hv, 1.5)) : Math.atan2(dy, Math.max(flat, 0.5)) * 0.4;
    st.pitch += (clamp(want, -1.45, 1.45) - st.pitch) * Math.min(1, dt * 11);
    const wide = mv === 'turn' ? 0.75 : mv === 'burrow' ? (deep > -2 ? 0.8 : 0.1) : mv === 'arcLeap' ? 0.75 : mv === 'coil' ? 0.5 : rise > 0.1 ? 0.85 * rise : 0.1 + Math.sin(t * 2.1) * 0.05;
    st.jaw += (wide - st.jaw) * Math.min(1, dt * (wide < st.jaw ? 22 : 8));
    const hs = SC * (1 + 0.04 * m.hitFlash); H.scale.setScalar(hs); H.rotation.set(-st.pitch, m.yaw + Math.sin(t * 1.3) * 0.06, Math.sin(t * 0.9) * 0.05 + Math.sin(walk * 0.9) * 0.05);
    v.set(0, 1.4, -0.95).multiplyScalar(hs).applyEuler(H.rotation); at(0.95 * SC, T); H.position.copy(T).sub(v).add(v.set(0, Math.sin(t * 1.7) * 0.07, 0));   // the skull sits on the first vertebra
    parts.jaw.rotation.x = st.jaw;

    // spine, ribs
    const N = Math.min(MAX, Math.floor((len - 0.95 * SC) / STEP) + 1); pu.set(0, 1, 0);
    for (let i = 0; i < N; i++) {
      const s = 0.95 * SC + i * STEP, k = i / (MAX - 1), g = girth(k) * SC, ph = walk * 1.5 - i * 0.62;
      at(Math.max(0, s - 0.45), P[0]); at(Math.min(len, s + 0.45), P[1]); at(s, P[2]); T.subVectors(P[0], P[1]).normalize(); if (T.lengthSq() < 0.5) T.set(Math.sin(m.yaw), 0, Math.cos(m.yaw));
      const flatK = 1 - Math.abs(T.y); U.set(0, 1, 0).multiplyScalar(flatK).addScaledVector(pu, 0.15 + Math.abs(T.y)); U.addScaledVector(T, -U.dot(T)).normalize(); pu.copy(U); S.crossVectors(U, T).normalize();
      const wave = Math.sin(t * 1.6 - i * 0.45) * 0.09 + Math.sin(ph * 0.5) * 0.12 * ss(0, 4, i); W.copy(P[2]).addScaledVector(S, wave);
      m4.makeBasis(S, U, T); q.setFromRotationMatrix(m4).multiply(_q(e3.set(0, 0, wave * 0.8))); m4.compose(W, q, sv.setScalar(g)); parts.vert.setMatrixAt(i, m4);
      const lifted = clamp((W.y - g * SPINE - gy) / 2, 0, 1), rk = (i < 2 ? 0.55 : 1) * (0.75 + 0.25 * girth(k));   // short ribs at the neck
      for (const [im, sd] of [[parts.ribR, 1], [parts.ribL, -1]]) {
        const f = ph + (sd > 0 ? 0 : Math.PI), stepF = Math.sin(f) * 0.42 * (1 - lifted), high = Math.max(0, Math.cos(f)) * 0.3 * (1 - lifted), flail = lifted * (0.35 + 0.22 * Math.sin(t * 9 + i * 0.9 + sd));
        m5.makeRotationFromEuler(e3.set(0, sd * stepF, sd * (high * clamp(hv / 3, 0, 1) + flail + 0.03 * Math.sin(t * 2.2 - i * 0.3)))); m5.scale(v.setScalar(rk)); m5.setPosition(sd * 0.2, -0.02, 0); im.setMatrixAt(i, m5.premultiply(m4));
      }
    }
    for (const im of [parts.vert, parts.ribR, parts.ribL]) { im.count = N; im.instanceMatrix.needsUpdate = true; }

    // cord
    pu.set(0, 1, 0);
    for (let r = 0; r < RINGS; r++) {
      const s = 0.5 * SC + (r / (RINGS - 1)) * Math.max(0.5, len - 0.6 * SC), k = r / (RINGS - 1); at(Math.max(0, s - 0.3), P[0]); at(Math.min(len, s + 0.3), P[1]); at(s, P[2]); T.subVectors(P[0], P[1]).normalize();
      U.set(0, 1, 0).multiplyScalar(1 - Math.abs(T.y)).addScaledVector(pu, 0.15 + Math.abs(T.y)); U.addScaledVector(T, -U.dot(T)).normalize(); pu.copy(U); S.crossVectors(U, T);
      const rad = girth(k) * SC * (0.3 + 0.07 * Math.sin(s * 3.1) + 0.05 * Math.sin(t * 4 - s * 1.2)) * (r === 0 || r === RINGS - 1 ? 0.2 : 1);
      for (let j = 0; j < SIDES; j++) { const a = (j / SIDES) * 6.283, c = Math.cos(a), d = Math.sin(a), o = (r * SIDES + j) * 3, sag = -0.16 * SC * girth(k);
        cn[o] = S.x * c + U.x * d; cn[o + 1] = S.y * c + U.y * d; cn[o + 2] = S.z * c + U.z * d; cp[o] = P[2].x + cn[o] * rad + U.x * sag; cp[o + 1] = P[2].y + cn[o + 1] * rad + U.y * sag; cp[o + 2] = P[2].z + cn[o + 2] * rad + U.z * sag; }
    }
    cg.attributes.position.needsUpdate = cg.attributes.normal.needsUpdate = true;
    Object.assign(st, { x: m.x, y: m.y, z: m.z, gy: dead ? st.gy : gy, deep });
  }
  const _qq = new THREE.Quaternion(); function _q(e) { return _qq.setFromEuler(e); }

  // death: nothing holds the bones together any more
  function shatter() {
    const bits = [], add = (im, i) => { im.getMatrixAt(i, m4); const o = { im, i, p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3() }; m4.decompose(o.p, o.q, o.s); bits.push(o); };
    for (const im of [parts.vert, parts.ribR, parts.ribL]) for (let i = 0; i < im.count; i++) add(im, i);
    bits.push({ o: parts.head, p: parts.head.position.clone(), q: parts.head.quaternion.clone(), s: parts.head.scale.clone(), big: 0.5 });
    for (const o of bits) { const a = Math.random() * 6.283, k = o.o ? 0.6 : 1 + Math.random() * 3; o.v = new THREE.Vector3(Math.cos(a) * k, 1 + Math.random() * 4, Math.sin(a) * k); o.w = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(o.o ? 1.2 : 9); o.floor = Math.max(ground(o.p.x, o.p.z, st.gy + 2), st.gy - 3); o.lie = o.o ? -0.55 * SC : 0.12 + Math.random() * 0.15; }
    wreck = { bits, t: 0, b: st.b }; cord.visible = false; if (fx) for (let i = 0; i < 10; i++) { const o = bits[(i * 3) % bits.length].p; fx.blood(o.x, o.y, o.z, 9, 0, 0.6, 0, 5, st.gy); }
  }
  function tickWreck(dt) {
    wreck.t += dt; const sink = Math.max(0, wreck.t - 6.5) * 0.7;
    for (const o of wreck.bits) {
      if (!o.rest) { o.v.y -= 20 * dt; o.p.addScaledVector(o.v, dt); const a = o.w.length() * dt; if (a > 1e-5) o.q.premultiply(_qq.setFromAxisAngle(v.copy(o.w).normalize(), a));
        const y = o.floor + o.lie; if (o.p.y < y) { o.p.y = y; if (o.v.y < -3) { o.v.y *= -0.3; o.v.x *= 0.5; o.v.z *= 0.5; o.w.multiplyScalar(0.45); } else o.rest = 1; } }
      const y = o.p.y - sink; if (o.o) { o.o.position.set(o.p.x, y, o.p.z); o.o.quaternion.copy(o.q); } else { m4.compose(v.set(o.p.x, y, o.p.z), o.q, o.s); o.im.setMatrixAt(o.i, m4); o.im.instanceMatrix.needsUpdate = true; }
    }
    if (wreck.t > 9) { wreck = null; root.visible = false; st = null; }
  }

  return {
    root,
    materials: [bone, flesh],
    get ready() { return !!parts.vert; },
    /** b: the wyrm's bossAI state, or null when none is on the field. */
    update(dt, b, flash = null) {
      t += dt;
      if (b && parts.vert) {
        const dead = b.m.state === 'dead' || !b.m.active;
        if (dead) { if (st?.b === b && !wreck) shatter(); }
        else { if (wreck) { wreck = null; st = null; } root.visible = cord.visible = true; pose(b, dt, dead); if (flash) for (const m of [bone, flesh]) m.emissive.copy(flash); ember.color.set(b.phase === 2 ? 0xff1030 : 0xff3a12).multiplyScalar(1.6 + Math.sin(t * 5) * 0.4); halo.color.set(b.phase === 2 ? 0xff1030 : 0xff3a12); halo.opacity = 0.75 + Math.sin(t * 5) * 0.2; }
      } else if (!wreck) { root.visible = false; st = null; }
      if (wreck) { for (const m of [bone, flesh]) m.emissive.setRGB(0, 0, 0); ember.color.setRGB(0.05, 0.01, 0.01); halo.opacity = 0; tickWreck(dt); }
      let k = 0;
      for (let i = live.length - 1; i >= 0; i--) { const o = live[i]; o.t += dt; if (o.t > o.life) { live.splice(i, 1); continue; }
        if (o.fly && !o.rest) { o.vy -= 22 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.rx += o.wx * dt; o.rz += o.wz * dt; if (o.y < o.floor + o.s * 0.3 && o.vy < 0) { o.y = o.floor + o.s * 0.3; if (o.vy < -5) { o.vy *= -0.3; o.vx *= 0.5; o.vz *= 0.5; o.wx *= 0.5; o.wz *= 0.5; } else o.rest = 1; } }
        const sink = o.s * 1.5 * ss(o.life - 0.6, o.life, o.t), y = o.fly ? o.y - sink : o.floor - o.s * 0.9 + o.s * 1.0 * ss(0, 0.16, o.t) - sink;
        m4.compose(v.set(o.x, y, o.z), q.setFromEuler(e3.set(o.rx, o.ry, o.rz)), sv.setScalar(o.s)); rocks.setMatrixAt(k++, m4); }
      rocks.count = k; rocks.visible = k > 0; if (k) rocks.instanceMatrix.needsUpdate = true;
    },
    reset() { wreck = null; st = null; live.length = 0; rocks.count = 0; rocks.visible = root.visible = false; },
  };
}
