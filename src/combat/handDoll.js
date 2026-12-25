// A hand without its owner: the same mesh, bones and skins as the arms in first person (vmArms.js, vmHandSkin.js), cut off below the elbow and hung up by the stump.
// The butcher's table of the hall uses it: on the hooks, in the light, reaching out of the block. Only the right one, only down to the cut; it still has some opinions of its own.
import * as THREE from 'three';
import { makeHandWear } from './vmHandSkin.js';
import { FINGERS, fingerQuats, pristine } from './vmArms.js';

const CUT = -0.5585, MIDY = 1.3985, MIDZ = -0.0625;   // where the arm ends, and the middle of it there (rest pose, metres)
const only = new WeakMap();
/** The part of a skinned geometry that belongs to the right hand, below the cut. */
function half(g) { if (only.has(g)) return only.get(g); const P = g.attributes.position, I = g.index, o = []; for (let i = 0; i < I.count; i += 3) { const T = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; if (T.every((v) => P.getX(v) < CUT)) o.push(...T); } const q = g.clone(); q.setIndex(o); only.set(g, q); return q; }

let CAP = null;
function stump() {   // what the saw left: a rim of skin and fat, meat in bundles, two bones, one of them splintered
  if (CAP) return CAP; const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); let s = 11; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; g.fillStyle = '#1c0907'; g.fillRect(0, 0, N, N); const M = N / 2;
  const ring = (R, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * 6.2832, q = R * (1 + 0.03 * Math.sin(a * 5 + R) + 0.02 * Math.sin(a * 11)); g[i ? 'lineTo' : 'moveTo'](M + Math.cos(a) * q, M + Math.sin(a) * q); } g.stroke(); };
  for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 92, x = M + Math.cos(a) * d, y = M + Math.sin(a) * d, q = 9 + r() * 17, l = 26 + r() * 40; g.fillStyle = `rgb(${l + 34},${l * 0.34 | 0},${l * 0.28 | 0})`; g.beginPath(); g.ellipse(x, y, q, q * (0.5 + r() * 0.4), a, 0, 7); g.fill(); g.strokeStyle = 'rgba(150,104,84,.35)'; g.lineWidth = 1.4; g.stroke(); for (let k = 0; k < 5; k++) { g.strokeStyle = `rgba(${r() < 0.5 ? '20,5,5' : '150,70,58'},.4)`; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x + (r() - 0.5) * q, y + (r() - 0.5) * q); g.lineTo(x + (r() - 0.5) * q * 1.6, y + (r() - 0.5) * q * 1.6); g.stroke(); } }
  ring(104, 13, '#7d6440'); ring(112, 4, '#9c8258'); ring(120, 12, '#5b4038');
  for (const [x, y, q] of [[M - 40, M + 10, 25], [M + 38, M - 12, 21]]) { g.fillStyle = '#2a0f0c'; g.beginPath(); g.ellipse(x, y, q + 5, q + 3, 0.4, 0, 7); g.fill(); g.fillStyle = '#a39272'; g.beginPath(); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28, d = q * (0.86 + r() * 0.2); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.fill(); g.fillStyle = '#4a1c16'; g.beginPath(); g.ellipse(x + 1, y, q * 0.52, q * 0.46, 1, 0, 7); g.fill(); g.strokeStyle = '#5a4a34'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - q * 0.9, y); g.lineTo(x - q * 0.4, y - 5); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const G = new THREE.SphereGeometry(1, 26, 8, 0, 6.2832, 0, Math.PI / 2), p = G.attributes.position, u = G.attributes.uv; for (let i = 0; i < p.count; i++) { u.setXY(i, 0.5 + p.getX(i) * 0.49, 0.5 + p.getZ(i) * 0.49); const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z), a = Math.atan2(z, x); p.setY(i, p.getY(i) * 0.12 + 0.09 * Math.sin(x * 7 + 1) * Math.cos(z * 6) * (1 - d)); p.setX(i, x * (1 + 0.03 * Math.sin(a * 7) * d)); } G.computeVertexNormals();
  return (CAP = { g: G, m: new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.25, envMapIntensity: 0.8 }) });
}
let IRON = null; const iron = () => (IRON ??= new THREE.MeshStandardMaterial({ color: 0x4a4542, metalness: 1, roughness: 0.42, envMapIntensity: 1.5 }));
/** A meat hook with a few links of chain above it; its point comes out of the arm. */
export function meatHook(links = 5) {
  const o = new THREE.Group(), P = [[0, 0.2], [0, 0.12], [0.004, 0.07], [0.028, 0.035], [0.034, 0.0], [0.012, -0.026], [-0.018, -0.02], [-0.032, 0.006], [-0.03, 0.03]].map(([x, y]) => new THREE.Vector3(x, y, 0)), T = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 44, 0.0052, 9), p = T.attributes.position, c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { const k = Math.floor(i / 10) / 44; if (k > 0.86) { new THREE.CatmullRomCurve3(P).getPointAt(k, c); const s = 1 - (k - 0.86) / 0.14 * 0.93; p.setXYZ(i, c.x + (p.getX(i) - c.x) * s, c.y + (p.getY(i) - c.y) * s, c.z + (p.getZ(i) - c.z) * s); } } T.computeVertexNormals(); o.add(new THREE.Mesh(T, iron()));
  const l = new THREE.TorusGeometry(0.0145, 0.0042, 7, 16); l.scale(0.72, 1, 1); for (let i = 0; i < links; i++) { const q = new THREE.Mesh(l, iron()); q.position.y = 0.212 + i * 0.0225; q.rotation.y = i % 2 ? 1.45 : 0.1; o.add(q); } return o;
}

const Q = new THREE.Quaternion(), E = new THREE.Euler(), OPEN = { c: 'open', k: {} }, STATES = {
  slack: ['open', { thumb: [0.12, 0.14, 0.1], point: [0.14, 0.24, 0.14], middle: [0.24, 0.34, 0.18], ring: [0.32, 0.44, 0.22], pink: [0.36, 0.48, 0.24] }],
  flat: ['open', {}], point: ['fist', { thumb: [0.1, 0.1, 0], point: [-0.95, -1.15, -0.75], middle: [0.05, 0.1, 0], ring: [0.15, 0.2, 0.05], pink: [0.25, 0.3, 0.05] }], claw: ['open', { thumb: [0.15, 0.25, 0.2], point: [0.1, 0.72, 0.5], middle: [0.2, 0.86, 0.56], ring: [0.3, 0.92, 0.58], pink: [0.3, 0.84, 0.56] }], fist: ['fist', { point: [0.15, 0.2, 0.05], middle: [0.15, 0.2, 0.05], ring: [0.15, 0.2, 0.05], pink: [0.15, 0.2, 0.05] }],
};
const _s = {}; const state = (n) => (_s[n] ??= fingerQuats(STATES[n][0], STATES[n][1], 'R'));
/** → { root, put(id), pose(a, b, k, lag), hold(k), update(dt) } or null while the arms are still being parsed. The hand hangs from the origin, fingers down, its back to +z. */
export function makeHandDoll(env, { wrap = true, hook = false, simple = false } = {}) {
  const K = pristine(); if (!K) return null; const root = new THREE.Group(), body = new THREE.Group(), rig = K.bones.clone(true), all = []; const by = {}; rig.traverse((b) => { if (b.isBone) by[b.name] = b; }); for (const n of K.order) all.push(by[n]); by.L_arm.scale.setScalar(1e-4);
  const sk = new THREE.Skeleton(all, K.inverse), parts = {}; body.add(rig); for (const n of ['bare', 'bare_claw', 'bare_gold', 'bare_wrap']) { const o = new THREE.SkinnedMesh(K.parts[n].g, K.parts[n].m); o.frustumCulled = false; o.bind(sk, K.bind); body.add(o); parts[n] = o; }
  const wear = makeHandWear(parts, env), S = stump(), cap = new THREE.Mesh(S.g, S.m); cap.position.set(CUT - 0.034, MIDY, MIDZ); cap.rotation.z = -Math.PI / 2; const R0 = [0.0318, 0.026, 0.0368]; cap.scale.set(R0[0], 0.05, R0[2]); by.R_elbow.attach(cap);
  body.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0))); body.position.set(-MIDZ, -CUT, -MIDY); root.add(body); if (hook) { const h = meatHook(typeof hook === 'number' ? hook : 5); h.position.set(0, -0.03, 0); h.rotation.y = 0.5; h.scale.setScalar(1.25); root.add(h); }
  const cur = FINGERS.map(() => [0, 1, 2].map(() => new THREE.Quaternion())), w0 = by.R_wrist.quaternion.clone(); let t = Math.random() * 50, jerk = 0, jf = 0, next = 1 + Math.random() * 3; const api = {
    root, body, parts, bones: by, cap, alive: 1, bend: 0, side: 0,
    put(id, tint = null) { wear.put(id); parts.bare.material.color.setHex(tint ?? 0xffffff); for (const n in parts) { parts[n].geometry = half(parts[n].geometry); } if (simple || !wrap) parts.bare_wrap.visible = false; if (simple) parts.bare_gold.visible = false; },
    /** Between two states ('slack', 'flat', 'claw', 'fist'); lag: how much later the little finger is than the forefinger. */
    pose(a, b = a, k = 0, lag = 0) { const A = state(a), B = state(b); FINGERS.forEach((f, i) => { const q = Math.min(1, Math.max(0, k * (1 + lag) - lag * [0.5, 0, 0.33, 0.66, 1][i])); for (let j = 0; j < 3; j++) cur[i][j].copy(A[f][j]).slerp(B[f][j], q); }); api.lay(); },
    lay() { FINGERS.forEach((f, i) => { for (let j = 0; j < 3; j++) { const b = by[`R_${f}${j + 1}`], h = by[`R_${f}${j + 1}h`]; b.quaternion.copy(cur[i][j]); const a = api.alive * (0.05 * Math.sin(t * 1.3 - i * 0.7 - j * 0.5) + (i === jf ? jerk * [0.5, 0.75, 0.4][j] : jerk * 0.12)); if (i) b.quaternion.multiply(Q.setFromEuler(E.set(0, 0, a))); if (h) { h.quaternion.identity().slerp(b.quaternion, 0.5); h.scale.setScalar(1 / Math.max(0.8, Math.cos(Math.acos(Math.min(1, Math.abs(b.quaternion.w))) / 2))); } } }); by.R_wrist.quaternion.copy(w0).multiply(Q.setFromEuler(E.set(0, api.side + 0.03 * api.alive * Math.sin(t * 0.9), api.bend + 0.04 * api.alive * Math.sin(t * 1.1 + 1) + jerk * 0.1))); },
    /** A nerve that has not been told. */
    twitch(k = 1, f = 1 + Math.floor(Math.random() * 4)) { jerk = k; jf = f; },
    update(dt) { t += dt; next -= dt; if (next < 0) { next = 0.12 + Math.random() ** 2 * 5; if (api.alive > 0) api.twitch(0.5 + Math.random() * 0.7); } jerk *= Math.exp(-7 * dt); },
  };
  api.pose('slack'); return api;
}
