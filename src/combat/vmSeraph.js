// VICTORIA "She Never Looks Away": a seraph that was made to be a gun. It does not watch the enemy, it watches the one who holds it.
//   the creature  one eye and six wings that grow out of it. It hangs in a hollow in the middle of the weapon, touches nothing and carries it. With two it covers its face, with two it flies, with two it holds the magazine and does not want to give it away;
//   the weapon    black strands that flow from the muzzle to the shoulder; eight windows along the barrel, each round that lands lights one, the eighth is VERDICT;
//   the light     rose glass in the windows and in the magazine (it goes down with the rounds).
// Cast by tools/skins/seraph.py, worn on the nodes of the old gun. A few numbers are counted here once a frame (makeRig), the graphics card bends everything else.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { assetBuffer } from '../core/assets.js';
import { gltfLoader } from '../core/gltf.js';
import { loadHeart } from './vmHeart.js';
import { grungeTexture } from './vmNoir.js';
import { NOISE, BUMP } from './vmMoon.js';
import { SKIN } from './vmTime.js';
import seraphGlb from '../assets/skins/seraph.glb';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), KIND = { metal: 0, horn: 1, name: 2, glass: 3 }, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
let KIT = null, wait = null;
export function loadSeraph() { return (wait ??= loadHeart().then(() => typeof document === 'undefined' ? Promise.resolve(null) : assetBuffer(seraphGlb).then((b) => new Promise((ok, no) => gltfLoader().parse(b, '', ok, no))).then((r) => { const K = {}; r.scene.updateMatrixWorld(true); r.scene.traverse((o) => { if (o.isMesh) K[o.name.replace(/_\d+$/, '')] = tag(o); }); return (KIT = { body: mergeGeometries(['frame', 'grip', 'barrel'].map((n) => K[n])), mag: K.mag, trigger: K.trigger, glass: K.glass, magglass: K.magglass, eye: ball(), lids: lids(), bare: lids(false), wings: feathers(SMALL) }); }).catch((e) => { console.warn('seraph glb', e); wait = null; return null; }))); }
export const seraphReady = () => !!KIT;
function tag(o) {
  const g = o.geometry.clone(), k = KIND[o.material.name] ?? 0, n = g.attributes.position.count, c = g.attributes.color, C = new Float32Array(n * 3); g.applyMatrix4(o.matrixWorld); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'color', ...(k === 3 ? ['uv'] : [])].includes(a)) g.deleteAttribute(a);
  for (let i = 0; i < n; i++) { C[i * 3] = c ? c.getX(i) : 1; C[i * 3 + 1] = c ? c.getY(i) : 0; C[i * 3 + 2] = c ? c.getZ(i) : 0; } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); if (k !== 3) g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(n).fill(k), 1)); return g;
}

// ---- where things are (the same numbers as in seraph.py) ----------------------------------------------------------------------------
const E = V(), TI = 0.27, RB = 0.0260, OUT = V(0, Math.sin(TI), Math.cos(TI)), UPR = V(0, Math.cos(TI), -Math.sin(TI));
/** The middle of the hollow in the space of the gun, and how much bigger than her own measure (RB) she is there. */
const HOME = V(0, 0.0960, -0.0780), KG = 0.0350 / RB, AHEAD = V(0, 0.09, -8);
function rng(s) { return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/** The ball: aD = the way out of it. */
function ball() { const g = new THREE.SphereGeometry(RB, 36, 24); g.deleteAttribute('uv'); return g; }

/** Two lids and their lashes as numbers. aL: which (1 upper, -1 lower), round the ball from corner to corner, from the rim back 0..1, lash length (0: skin). */
function lids(lash = true) {
  const L = [], S = [], I = [], n = 40, m = 12, r = rng(5);
  for (const e of [1, -1]) { const b = L.length / 4; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { L.push(e, (i / n * 2 - 1) * 1.53, (j / m) ** 1.5, 0); S.push(0, 0); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = b + i * (m + 1) + j; if (e > 0) I.push(a, a + m + 1, a + 1, a + 1, a + m + 1, a + m + 2); else I.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1); } }
  if (lash) for (const e of [1, -1]) for (let i = 0, N = e > 0 ? 17 : 11; i < N; i++) { const az = ((i + 0.5) / N * 2 - 1) * 1.15 + (r() - 0.5) * 0.05, len = (e > 0 ? 0.0125 : 0.0065) * (0.75 + 0.45 * r()) * (1 - 0.30 * Math.abs(az)), b = L.length / 4; for (let k = 0; k <= 5; k++) for (let j = 0; j < 3; j++) { L.push(e, az, k / 5, len); S.push(j / 3 * TAU, 0); } for (let k = 0; k < 5; k++) for (let j = 0; j < 3; j++) { const a = b + k * 3 + j, c = b + k * 3 + (j + 1) % 3; I.push(a, c, a + 3, c, c + 3, a + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('aL', new THREE.Float32BufferAttribute(L, 4)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 2)); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(L.length / 4 * 3), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(L.length / 4 * 3).fill(0.577), 3)); g.setIndex(I); return g;
}

/** Every feather of the weapon in one mesh. position: in a wing (across, over, along) in metres from its root.
 *  aF: wing 0..5 (upper, middle, lower pair), place along the arm 0..3, angle to the hand when folded, angle to the arm when open.  aG: off the plane, across -1..1, along 0..1, seed.  aH: kind (0 vane, 1 one with an eye, 2 down, 3 the limb), length, width. */
function feathers(big = 1) {
  const P = [], N = [], F = [], G = [], H = [], I = [], r = rng(11);
  const width = (t, k) => (k === 0 ? Math.min(1, 0.30 + t * 5) * Math.max(0, 1 - Math.max(0, (t - 0.60) / 0.40) ** 2.3) ** 0.75 : Math.min(1, 0.45 + t * 3.2) * Math.max(0, 1 - Math.max(0, (t - 0.45) / 0.55) ** 2.6) ** 0.55);
  function vane(f, off, kind, L, wl, wt, n, mid, put, bend = 0) {   // put(x, y, z) → [place, normal] when the feather is laid at once
    const seed = r(), b = P.length / 3, X = mid ? [-1, -0.5, 0, 0.5, 1] : [-1, 0, 1], c = X.length, notch = kind < 2 && n > 6 ? [1 + Math.floor(n * (0.45 + 0.4 * r())), r() < 0.5 ? -1 : 1, 1 + Math.floor(n * (0.30 + 0.5 * r())), r() < 0.5 ? -1 : 1] : [];
    for (let i = 0; i <= n; i++) { const t = i / n, w = width(t, kind === 2 ? 1 : wl === wt ? 1 : 0); for (const u of X) { let q = w * (u < 0 ? wl : wt) * Math.abs(u); if (Math.abs(u) === 1 && (i === notch[0] && u === notch[1] || i === notch[2] && u === notch[3])) q *= 0.66; const x = Math.sign(u) * q, y = 0.20 * Math.abs(x) + (u === 0 ? 0.00035 * (1 - t) : 0), z = L * t * (1 - 0.018 * Math.abs(u)); let a = [x, y, z], m = [u ? -Math.sign(u) * 0.34 : 0, 0.94, 0]; if (put) [a, m] = put(x, -y, z); P.push(...a); N.push(...m); F.push(...f); G.push(off, u, t, seed); H.push(kind, L, put ? bend : (wl + wt) / 2); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < c - 1; j++) { const a = b + i * c + j; I.push(a, a + 1, a + c, a + 1, a + c + 1, a + c); }
  }
  for (let w = 0; w < 6; w++) {
    const k = (w < 2 ? 1 : w < 4 ? 0.90 : 0.78) * big, D = Math.PI / 180;
    for (let i = 0; i < 10; i++) { const u = i / 9; vane([w, 2.98 - 0.95 * u, (1.0 + 5.5 * u) * D, (5 + 52 * u ** 0.9) * D], 0.0002 + 0.00042 * i, 0, k * (0.128 + 0.026 * Math.sin(0.5 + 2.6 * u) - 0.020 * u), k * 0.0052, k * 0.0118, 9, true); }
    for (let i = 0; i < 9; i++) { const u = i / 8; vane([w, 1.96 - 0.98 * u, (7.5 + 5.5 * u) * D, (56 + 12 * u) * D], 0.0046 + 0.00034 * i, 0, k * (0.100 - 0.022 * u), k * 0.0082, k * 0.0118, 9, true); }
    for (let i = 0; i < 4; i++) { const u = i / 3; vane([w, 0.92 - 0.62 * u, (13 + 3 * u) * D, (66 + 4 * u) * D], 0.0078 + 0.0003 * i, 0, k * (0.072 - 0.016 * u), k * 0.0090, k * 0.0110, 7, true); }
    for (let i = 0; i < 9; i++) { const u = i / 8; vane([w, 2.94 - 0.92 * u, (1.5 + 6 * u) * D, (8 + 51 * u) * D], 0.0056 + 0.0003 * i, 1, k * (0.050 + 0.012 * Math.sin(3 * u)), k * 0.0062, k * 0.0062, 6, true); }
    for (let i = 0; i < 9; i++) { const u = i / 8; vane([w, 1.95 - 1.05 * u, (8 + 6 * u) * D, (58 + 13 * u) * D], 0.0092 + 0.0003 * i, 1, k * (0.053 - 0.006 * u), k * 0.0070, k * 0.0070, 6, true); }
    for (let i = 0; i < 15; i++) { const u = i / 14; vane([w, 2.92 - 2.80 * u, (2 + 11 * u) * D, (12 + 74 * u) * D], 0.0112 + 0.00012 * i, 2, k * (0.032 + 0.004 * u), k * 0.0062, k * 0.0062, 5, false); }
    for (const row of [0, 1]) for (let i = 0; i < 13; i++) { const u = (i + row * 0.5) / 13; vane([w, 2.96 - 3.0 * u, (3 + 11 * u) * D, (16 + 62 * u) * D], 0.0126 + 0.0010 * row + 0.0001 * i, 2, k * (0.0205 - 0.0035 * row + 0.006 * u), k * 0.0052, k * 0.0052, 4, false); }
    for (let i = 0; i < 15; i++) { const u = i / 14; vane([w, 2.92 - 2.35 * u, (1.5 + 11 * u) * D, (9 + 74 * u) * D], -0.0014 - 0.00010 * i, 1, k * (0.046 - 0.002 * u), k * 0.0070, k * 0.0070, 5, false); }      // the side that faces you when it opens
    for (const row of [0, 1]) for (let i = 0; i < 12; i++) { const u = (i + row * 0.5) / 12; vane([w, 2.94 - 3.0 * u, (2 + 11 * u) * D, (14 + 66 * u) * D], -0.0032 - 0.0012 * row - 0.0001 * i, 2, k * (0.025 - 0.005 * row + 0.006 * u), k * 0.0056, k * 0.0048, 4, false); }
    const b = P.length / 3, n = 26; for (let i = 0; i <= n; i++) for (let j = 0; j < 8; j++) { const s = i / n * 3, a = j / 8 * TAU, R = k * (0.0092 - 0.0023 * s) * (i === n ? 0.2 : 1); P.push(Math.cos(a) * R, Math.sin(a) * R, 0); N.push(Math.cos(a), Math.sin(a), 0); F.push(w, s, 0, 0); G.push(0, a / Math.PI - 1, s / 3, 0.5); H.push(3, 0, 0); if (i < n) { const q = b + i * 8 + j, z = b + i * 8 + (j + 1) % 8; I.push(q, z, q + 8, z, z + 8, q + 8); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(F, 4)); g.setAttribute('aG', new THREE.Float32BufferAttribute(G, 4)); g.setAttribute('aH', new THREE.Float32BufferAttribute(H, 3)); g.setIndex(I); return g;
}

// ---- how it stands ---------------------------------------------------------------------------------------------------------------------
// Poses of the left wings: the way of the three bones and of the normal of the wing. The right ones are the mirror. cross(normal, bone) points to the trailing edge.
// All of it is counted from the middle of the eye, z toward the one who looks.
const SMALL = 0.57, n3 = (x, y, z) => V(x, y, z).normalize(), ROOT = [V(-0.0190, 0.0235, -0.0070), V(-0.0300, 0.0015, -0.0070), V(-0.0215, -0.0215, -0.0070)], BONE = [[0.052, 0.056, 0.042], [0.046, 0.050, 0.038], [0.050, 0.056, 0.040]].map((b) => b.map((x) => x * SMALL));
const POSES = [
  { fold: [n3(-0.62, 0.52, 0.42), n3(-0.30, 0.10, -0.85), n3(-0.34, -0.10, 1), n3(0.50, 0.66, 0.55)], open: [n3(-0.60, 0.78, 0.10), n3(-0.42, 0.91, -0.04), n3(-0.34, 0.93, 0.10), n3(0.10, 0.12, 1)], hide: [n3(-0.42, 0.04, 0.90), n3(0.46, 0.02, 0.62), n3(0.97, -0.12, 0.08), n3(0.02, 0.16, -1)], shut: [n3(-0.62, 0.34, 0.70), n3(-0.06, -0.42, 0.95), n3(0.62, -0.74, 0.30), n3(0.90, -0.30, -0.05)] },
  { fold: [n3(-0.70, 0.10, 0.60), n3(-0.22, 0.02, -0.90), n3(-0.16, -0.16, 1), n3(0.76, 0.28, 0.58)], open: [n3(-0.92, 0.34, 0.12), n3(-0.95, 0.26, 0.02), n3(-0.97, 0.10, 0.12), n3(-0.05, -0.20, 1)], hide: [n3(-0.70, -0.10, 0.60), n3(-0.40, 0.10, 0.90), n3(0.60, 0.30, 0.60), n3(0.30, 0.10, -1)], shut: [n3(-0.72, -0.40, 0.58), n3(-0.14, -0.62, 0.80), n3(0.60, -0.70, 0.34), n3(0.90, 0.20, -0.20)] },
  { fold: [n3(-0.60, -0.50, 0.60), n3(-0.16, 0.30, -0.80), n3(-0.06, -0.72, 0.66), n3(-0.72, 0.05, -0.69)], open: [n3(-0.78, -0.62, 0.12), n3(-0.62, -0.78, -0.06), n3(-0.40, -0.92, 0.04), n3(-0.10, 0.05, -1)], hide: [n3(-0.60, -0.50, 0.60), n3(-0.16, 0.30, -0.80), n3(-0.06, -0.72, 0.66), n3(-1, 0.05, 0.05)], shut: [n3(-0.60, -0.60, 0.52), n3(-0.10, -0.80, 0.60), n3(0.40, -0.90, 0.20), n3(-0.90, 0.10, 0.10)] },
];
/** How far each pair answers to the two numbers of a scene: upper, lower. */
const PAIR = [[1, 0], [0.5, 0.5], [0, 1]], REACH = [0.55, 0.90, 1.25];
/** Everything that is counted once a frame: six wings, a gaze, two lids, eight lights. One for each room it hangs in. */
function makeRig() {
  const U = { uJ: { value: Array.from({ length: 24 }, () => V()) }, uN: { value: Array.from({ length: 6 }, () => V(1, 0, 0)) }, uW: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, uAim: { value: new THREE.Vector4(0, 0, 1, 0) }, uSac: { value: new THREE.Vector2() }, uLid: { value: new THREE.Vector2(0.7, 0.7) }, uPupil: { value: 0.4 }, uPet: { value: 0 }, uBlaze: { value: 0 }, uMag: { value: 1 }, uStreak: { value: 0 }, uTear: { value: 0 }, uCar: { value: 0 } };
  const S = { n: 0, open: [0, 0, 0, 0, 0, 0], vel: [0, 0, 0, 0, 0, 0], hide: 0, bl: 1, blT: 2, sacT: 0, lid: 0.8, driven: -9, t: 0, rounds: 1, last: 99, clasp: 0, cp: V(), cq: V(), pet: 0, look: 0, idle: 0, you: false, gzT: 4, free: false, fit: 2, fitN: 0, pin: 0, wide: 0, up: 0, dn: 0, lidB: 0.8, bx: V(), bv: V(), roll: 0, rv: 0, stroke: 0, stroke2: 0, air: 0, ball: new THREE.Matrix4().makeScale(KG, KG, KG).setPosition(HOME), body: new THREE.Matrix4().makeScale(KG, KG, KG).setPosition(HOME) }, d = V(), q = V(), nn = V(), d2 = new THREE.Matrix4(), tgt = V(), X = V(), Y = V();
  const way = (P, i, o, h, sx, out) => { out.copy(P.fold[i]).lerp(P.open[i], clamp(o, 0, 1.15)); if (h > 0) out.lerp(P.hide[i], h); if (S.shut > 0) out.lerp(P.shut[i], S.shut); out.x *= sx; if (i < 3) { const u = P === POSES[0] ? S.stroke * 0.85 - S.air * 0.52 : (P === POSES[1] ? S.stroke * 0.55 : S.stroke2 * 0.50); out.y += u * REACH[i]; } return out.normalize(); };      // a stroke of the wing goes from the root outward (stage.beat, beat2)
  /** n: streak 0..30, shot / verdict: seconds since, petals: how many are lit, wake: 0..1 while it is being drawn (else -1), look: likewise while it is looked at, carry: { p, k, wrap, fresh } of the magazine. */
  function drive(dt, { n = 0, shot = 9, verdict = 99, petals = 0, wake = -1, look = -1, carry = null, stage = null, curse = 0, hunger = 0 } = {}) {
    const t = (S.t += dt), kill = SKIN.kill.value, sk = SKIN.shot.value; S.driven = SKIN.time.value; S.n = damp(S.n, n / 30, 5, dt); const k = S.n, vr = verdict < 0.9 ? Math.exp(-verdict * 4.2) * Math.min(1, verdict * 22) : 0;
    if (shot < S.last) S.fresh = true; if (shot < S.last) S.rounds = Math.max(0, S.rounds - 0.02); S.last = shot; if (carry?.fresh) S.rounds = 1;
    // how wide, and is the face covered: with two it covers its face, with two it holds
    let up = (S.free ? 0.06 : 0.26) + 0.58 * k ** 1.15 + 0.42 * vr + 0.30 * kill * (0.4 + 0.6 * k), lo = (S.free ? 0.05 : 0.30) + 0.55 * k ** 1.1 + 0.36 * vr + 0.34 * kill * (0.4 + 0.6 * k), hide = 0, lid = (S.free ? 0.66 : 0.90) + (S.free ? 0.26 : 0.18) * k + 0.30 * vr, pu = 0.62 - 0.46 * k + 0.5 * hunger + (curse && Math.sin(t * 2.1) + Math.sin(t * 5.7) > 1.35 ? 0.10 * curse * Math.sin(t * 37) : 0), eyes = k; if (curse && (t * (0.35 + 0.13 * curse)) % 1 < 0.05 + 0.01 * curse) lid = 0.06;   /* cursed: it blinks more often, and the pupil will not keep still */
    if (wake >= 0) { const w = wake; hide = 1 - ease((w - 0.34) / 0.16); const o = ease((w - 0.36) / 0.16) * (1 - ease((w - 0.70) / 0.26)), fl = Math.sin(clamp((w - 0.50) / 0.30) * TAU * 1.5) * 0.16 * o; up = Math.max(up, 0.95 * o + fl); lo = Math.max(lo, w < 0.36 ? 0.10 : 0.95 * o - fl); lid = w < 0.44 ? 0 : 1.12; pu = w < 0.60 ? 0.95 : pu; eyes = Math.max(eyes, o); }
    if (look >= 0) { const w = look, o = ease((w - 0.14) / 0.12) * (1 - ease((w - 0.40) / 0.08)) + ease((w - 0.66) / 0.06) * (1 - ease((w - 0.86) / 0.12)), h = ease((w - 0.42) / 0.10) * (1 - ease((w - 0.62) / 0.07)); hide = Math.max(hide, h); up = Math.max(up, 0.85 * o + 0.05 * Math.sin(t * 5) * o); lo = Math.max(lo, 0.90 * o); lid = w > 0.44 && w < 0.64 ? 0.05 : Math.max(lid, 0.78 + 0.35 * o); pu = w >= 0.64 ? 0.98 - 0.80 * ease((w - 0.72) / 0.14) : pu; eyes = Math.max(eyes, o); }
    if (stage?.on) { hide = 0; S.shut = stage.shut ?? 0; up = stage.up; if (stage.lo >= 0) lo = stage.lo; lid = stage.lid; if (stage.pupil >= 0) pu = stage.pupil; eyes = Math.max(eyes, 0.9 * Math.min(1, stage.up)); }      // out of the hands (vmStage.js)
    S.hide = damp(S.hide, hide, 16, dt); const cl = carry ? carry.k : 0; S.clasp = damp(S.clasp, cl, cl > S.clasp ? 13 : 9, dt); if (carry) S.cp.copy(carry.p); S.wrap = damp(S.wrap ?? 0, carry ? carry.wrap : 0, 16, dt);
    // she is not well. Every so often something runs through her: the gaze leaps, the pupil shuts to a point, one lid jumps, the wings start
    const mad = S.free ? 0 : clamp(0.22 + 0.42 * k + 0.13 * curse + 0.3 * hunger); if (mad) { S.fit -= dt; if (S.fit <= 0) { S.fitN = S.fitN > 0 ? S.fitN - 1 : Math.random() < 0.35 + 0.4 * mad ? 1 + (Math.random() * 3 | 0) : 0; S.fit = S.fitN ? 0.05 + Math.random() * 0.13 : (0.7 + Math.random() * 3.4) * (1.25 - mad); const a = 0.20 + 0.42 * mad; U.uSac.value.set((Math.random() - 0.5) * 2 * a, (Math.random() - 0.5) * 1.3 * a); S.sacT = 0.12 + Math.random() * 0.4; if (Math.random() < 0.65) S.pin = 1; if (Math.random() < 0.5) S[Math.random() < 0.5 ? 'up' : 'dn'] = (Math.random() < 0.6 ? 0.55 : -0.35) * (0.5 + mad); S.rv += (Math.random() - 0.5) * 5 * mad; S.bv.x += (Math.random() - 0.5) * 0.10 * mad; S.bv.y += (Math.random() - 0.5) * 0.10 * mad; for (let w = 0; w < 6; w++) S.vel[w] += (Math.random() - 0.35) * 3.4 * mad; } }
    if (S.fresh) { S.fresh = false; S.pin = 1; S.bv.z += 0.30; S.bv.y -= 0.06 + 0.05 * Math.random(); S.rv += (Math.random() - 0.5) * 3; } if (kill > 0.9 && !S.ate) { S.ate = true; S.pin = 1.3; S.up = 0.25; } else if (kill < 0.5) S.ate = false;
    S.up *= Math.exp(-11 * dt); S.dn *= Math.exp(-9 * dt); const pinned = S.pin; S.pin = Math.max(0, S.pin - dt * 5.5); if (pinned > 0 && !S.pin) S.wide = 0.30 + 0.2 * mad; S.wide *= Math.exp(-3.2 * dt);
    { const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n; for (let i = 0; i < n; i++) { S.bv.addScaledVector(S.bx, -190 * h).multiplyScalar(Math.exp(-11 * h)); S.bx.addScaledVector(S.bv, h); S.rv = (S.rv - S.roll * 170 * h) * Math.exp(-9 * h); S.roll += S.rv * h; } S.bx.clampLength(0, 0.0075); S.roll = clamp(S.roll, -0.3, 0.3); }
    S.stroke = damp(S.stroke, stage?.beat ?? 0, 22, dt); S.stroke2 = damp(S.stroke2, stage?.beat2 ?? 0, 22, dt); S.air = damp(S.air, stage?.air ?? 0, 8, dt);
    const flare = 0.075 * sk;
    if (carry) q.copy(S.cp).applyMatrix4(d2.copy(S.body).invert()); else q.set(0, -0.08, -0.03); S.cq.copy(q);
    for (let w = 0; w < 6; w++) {
      const pr = w >> 1, lower = pr > 1 ? 1 : 0, sx = w & 1 ? 1 : -1, P = POSES[pr], want = (PAIR[pr][0] * up + PAIR[pr][1] * lo) * (1 - S.hide * (pr ? 0 : 1)) + flare + 0.012 * Math.sin(t * 1.5 + pr * 1.1 + w * 0.2), m = Math.max(1, Math.ceil(dt / 0.012)), h = dt / m;
      for (let i = 0; i < m; i++) { S.vel[w] += ((want - S.open[w]) * 210 - S.vel[w] * 21) * h; S.open[w] += S.vel[w] * h; }
      const o = clamp(S.open[w], 0, 1.2), J = U.uJ.value, b = w * 4, hd = pr ? 0 : S.hide, c = lower ? ease(S.clasp) : 0, L = BONE[pr], N = way(P, 3, ease(o / 0.42), hd, 1, U.uN.value[w]); if (sx > 0) { N.y *= -1; N.z *= -1; }
      J[b].copy(ROOT[pr]); J[b].x *= -sx; J[b].z += sx > 0 ? -0.004 * hd : 0; for (let i = 0; i < 3; i++) J[b + i + 1].copy(J[b + i]).addScaledVector(way(P, i, o, hd, -sx, d), L[i]);
      if (c > 0.001) {   // the lower pair has the magazine between its palms; if it is far the arms grow long
        const wr = S.wrap; tgt.copy(S.cq); tgt.x += sx * (0.0230 - 0.0080 * wr); tgt.y += 0.030 - 0.010 * wr; tgt.z += 0.012; q.copy(tgt).sub(J[b]); const far = q.length(), R = L[0] + L[1], k1 = Math.max(1, far / (R * 0.94)), a = L[0] * k1, e = L[1] * k1; q.divideScalar(far || 1); const ca = clamp((a * a + far * far - e * e) / (2 * a * far), -1, 1), sa = Math.sqrt(1 - ca * ca); X.set(sx, 0.15, 0.35).addScaledVector(q, -(sx * q.x + 0.15 * q.y + 0.35 * q.z)).normalize();
        d.copy(J[b]).addScaledVector(q, ca * a).addScaledVector(X, sa * a); J[b + 1].lerp(d, c); J[b + 2].lerp(tgt, c); Y.set(-sx * (0.16 + 0.22 * wr), -0.94, -0.26).normalize(); d.copy(tgt).addScaledVector(Y, L[2] * 1.1); J[b + 3].lerp(d, c); nn.set(0.80, 0.05 * sx, 0.60 * sx).normalize(); N.lerp(nn, c).normalize();
      }
      U.uW.value[w].set(clamp(Math.max(o, 0.80 * hd, 0.42 * c)), lower ? -c * (0.5 + 1.1 * S.wrap) : -0.10 * hd, clamp(S.vel[w] * 0.05, -0.35, 0.35) + 0.05 * sk, pr ? 0 : hd);
    }
    // she never looks away
    S.blT -= dt; if (S.blT <= 0 && verdict > 1) { S.bl = 0; S.blT = Math.random() < 0.2 ? 0.30 : (2.2 + Math.random() * 4.5) * (S.free ? 1 : 1 + 6 * k ** 4); } S.bl = Math.min(1, S.bl + dt / 0.26); const shut = Math.sin(Math.PI * ease(S.bl)); S.lid = damp(S.lid, lid * (shot < 0.10 ? 0.82 : 1), 14, dt); S.lidB = damp(S.lidB, lid, 9, dt); U.uLid.value.set(clamp(S.lid + S.up * Math.min(1, S.lid * 2), 0, 1.35) * (1 - 0.97 * shut), clamp(S.lidB + S.dn * Math.min(1, S.lidB * 2), 0, 1.5) * (1 - 0.90 * Math.sin(Math.PI * ease(clamp(S.bl * 1.15 - 0.15)))));
    S.sacT -= dt; if (S.sacT <= 0) { S.sacT = 0.4 + Math.random() * 2.2; const f = S.free ? 0.10 * (1 - 0.7 * k) : 0.05 + 0.10 * mad; U.uSac.value.set((Math.random() - 0.5) * f, (Math.random() - 0.5) * f); }
    { const A = U.uAim.value; U.uCar.value = damp(U.uCar.value, carry ? Math.min(1, carry.k * 2) : 0, 12, dt); S.gzT -= dt; if (S.gzT <= 0) { S.you = !S.you; S.gzT = S.you ? 1.6 + Math.random() * 2.2 : 6 + Math.random() * 9; } if (shot < 2.5 || carry) { S.you = false; S.gzT = Math.max(S.gzT, 3); }
      const seen = S.free ? !carry : S.you || look >= 0 || wake >= 0 || stage?.you; tgt.copy(carry ? S.cp : AHEAD); if (!S.free) tgt.applyMatrix4(d2.copy(S.ball).invert()); if (!seen) A.set(tgt.x, tgt.y, tgt.z, A.w); A.w = damp(A.w, seen ? 0 : S.free ? 1 : 0.62, seen ? 2.6 : 11, dt); }
    { const want = clamp(pu + S.wide + 0.05 * Math.sin(t * 0.9) + 0.02 * Math.sin(t * 5.1) + (mad ? 0.03 * mad * Math.sin(t * 31) * Math.sin(t * 2.3) : 0)), to = S.pin > 0 ? -Math.min(1, S.pin * 1.6) * (S.free ? 0 : 0.95) : want; U.uPupil.value = damp(U.uPupil.value, to, S.pin > 0 ? 55 : pu > 0.9 ? 9 : 7, dt); }      // it shuts at once and opens slowly
    U.uPet.value = damp(U.uPet.value, petals, petals < U.uPet.value ? 9 : 26, dt); U.uBlaze.value = Math.max(vr, damp(U.uBlaze.value, 0, 3.2, dt)); U.uMag.value = damp(U.uMag.value, S.rounds, 7, dt); U.uStreak.value = damp(U.uStreak.value, clamp(Math.max(eyes, 0.6 * kill)), 5, dt); U.uTear.value = damp(U.uTear.value, clamp(0.25 + 0.6 * k + 0.5 * kill), 1.2, dt);
  }
  /** Before a part of her is drawn on a gun: where she hangs in the hollow. The ball, the lids and the wings are ONE body and turn together, so a wing never comes out of the eye; what looks round is only the iris behind the lids (GAZE).
   *  She turns to whoever looks, but no further than the wings stay clear of the gun; from the front she turns right round. */
  const mi = new THREE.Matrix4(), eye = V(), eu = new THREE.Euler(0, 0, 0, 'YXZ'), qb = new THREE.Quaternion(), at = V(), sc = V(KG, KG, KG), back = new THREE.Matrix4().makeBasis(V(1), UPR, OUT).transpose(), PI = Math.PI;
  function seat(o, camera, ball) {
    const gun = o.parent.matrixWorld, D = o.userData; eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(mi.copy(gun).invert()).sub(HOME); const t = S.t, yaw = Math.atan2(eye.x, eye.z), pit = Math.atan2(eye.y, Math.hypot(eye.x, eye.z)), far = Math.abs(yaw), dt = Math.min(0.1, Math.abs(t - (D.t ?? -9))); D.t = t;
    if (far > 2.0) D.front = true; else if (far < 1.2) D.front = false; const rel = D.front ? yaw - PI * Math.sign(yaw) : yaw, want = (D.front ? PI * (D.y < 0 ? -1 : 1) : 0) + clamp(0.86 * rel, -0.85, 0.85); D.y = D.y === undefined || dt > 0.09 ? want : damp(D.y, want, 14, dt);
    at.copy(HOME).add(S.bx); at.y += 0.0014 * Math.sin(t * 1.7); at.x += 0.0008 * Math.sin(t * 1.1 + 1); at.z += 0.0008 * Math.sin(t * 0.83);
    eu.set(-clamp(0.7 * pit, -0.55, 0.55) - 5 * S.bx.y, D.y + 6 * S.bx.x, S.roll * 0.6 + 0.02 * Math.sin(t * 1.3)); const m = ball ? S.ball : S.body; m.compose(at, qb.setFromEuler(eu), sc); if (ball) m.multiply(back); o.matrixWorld.multiplyMatrices(gun, m);
  }
  /** Nobody drives it (the hall, the hand of another player): it lives by the common clock. */
  function idle(show) { const t = SKIN.time.value, dt = Math.min(0.05, t - S.idle); if (!(dt > 0)) return; S.idle = t; if (t - S.driven < 0.3 && S.by === 'hand') return; S.by = 'air'; const T = t % 13; drive(dt, { n: show ? 15 - 15 * Math.cos(t * 0.48) : 10, look: show && T > 4 && T < 10 ? (T - 4) / 6 : -1, petals: show ? (t * 1.4) % 9 | 0 : 0 }); S.rounds = 1; }
  return { U, S, idle, seat, own: 'called', draw: { T: 2.3, beats: [], f() {} }, /** at you or ahead (tests and pictures) */ stare(on) { S.you = on; S.gzT = 9; }, drive(dt, o) { S.by = 'hand'; drive(dt, o); } };
}

// ---- what it is made of -----------------------------------------------------------------------------------------------------------------
/** The lamps of the place are orange; on her they lose most of it. */
const VEIL = (keep, gain = 1) => ['#include <opaque_fragment>', `{ vec3 em = totalEmissiveRadiance, l = outgoingLight - em; float y = dot(l, vec3(0.30, 0.52, 0.18)); outgoingLight = mix(y * vec3(1.05, 0.95, 1.01), l, ${keep.toFixed(2)}) * ${gain.toFixed(2)} + em; }\n#include <opaque_fragment>`];
/** A normal that changes from pixel to pixel is a rough surface, not a row of sparks. */
const CALM = '#include <lights_physical_fragment>\n{ vec3 dn = max(abs(dFdx(normal)), abs(dFdy(normal))); float rr = min(max(max(dn.x, dn.y), dn.z), 1.0); material.roughness = min(1.0, sqrt(material.roughness * material.roughness + rr * rr * 1.6)); }\n';
const EYEDIR = '(inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz';
function ironMaterial(env, U) {   // black iron with rose in its grain, and black horn
  const m = new THREE.MeshPhysicalMaterial({ name: 'seraph', vertexColors: true, roughness: 0.4, metalness: 0.9, envMap: env, envMapIntensity: 2.5, clearcoat: 0.35, clearcoatRoughness: 0.28 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aK; varying float vK; varying vec3 vOb, vOn, vEy;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvOb = position; vOn = normal; vK = aK; vEy = ${EYEDIR} - position;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vK; varying vec3 vOb, vOn, vEy; uniform float uKill, uStreak, uBlaze, uTear; ${NOISE}`).replace('#include <color_fragment>', '')
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      vec3 hGlow = vec3(0.0); float mBump = 0.0, hCoat = 1.0; {
        vec3 on = normalize(vOn), e = normalize(vEy), g = tri(vOb * 7.0, on), h = tri(vOb * 29.0 + 0.3, on), b = tri(vOb * 2.7 + 0.6, on); float ao = vColor.r, dirt = vColor.g, ridge = vColor.b, px = length(fwidth(vOb)), near = 1.0 - smoothstep(0.00015, 0.00065, px), face = clamp(dot(on, e), 0.0, 1.0); vec3 c; float r, mt = 0.94;
        float deep = smoothstep(0.62, 0.22, ao), wear = smoothstep(0.52, 1.0, ridge + 0.14 * (h.r - 0.5)) * smoothstep(0.32, 0.62, g.r * 0.75 + h.g * 0.25);
        if (vK < 0.5 || vK > 1.5) {
          // folded a hundred times: the layers show as thin lines, and in them the violet
          float f = (g.r * 1.5 + b.g * 2.6 + 0.35 * h.b) * 9.0, w = fwidth(f), ln = abs(fract(f) - 0.5) * 2.0, gr = smoothstep(0.55 - w, 0.95 + w, ln) * (1.0 - smoothstep(0.25, 0.9, w));
          c = mix(vec3(0.050, 0.044, 0.049), vec3(0.125, 0.112, 0.122), smoothstep(0.35, 0.65, b.r)); c = mix(c, vec3(0.165, 0.040, 0.075), 0.60 * gr * smoothstep(0.36, 0.66, g.b)); c = mix(c, vec3(0.36, 0.32, 0.34), 0.50 * wear * smoothstep(0.75, 1.0, ridge));
          r = 0.36 + 0.24 * h.g - 0.12 * wear + 0.14 * (1.0 - gr) * smoothstep(0.4, 0.7, b.b); mBump = (0.10 * gr + 0.60 * g.g + 0.25 * b.b) * near; hCoat = 0.5;
          float rust = smoothstep(0.52, 0.30, ao) * smoothstep(0.35, 0.6, g.r + 0.3 * dirt); c = mix(c * 0.55, vec3(0.006, 0.004, 0.009), 0.8 * rust); r = mix(r, 0.55, rust);
        } else {   // black horn, polished: deep and wet along the back, brushed in the hollows; where hands and years have rubbed it there is grey, and the light that crosses it is a little rose
          float br = tri(vOb * vec3(34.0, 34.0, 2.2), on).r, old = smoothstep(0.80, 0.30, ao + 0.22 * (g.r - 0.5)), spot = smoothstep(0.60, 0.74, h.g * 0.55 + b.r * 0.45); c = mix(vec3(0.085, 0.076, 0.083), vec3(0.185, 0.165, 0.178), smoothstep(0.35, 0.65, b.g)); c = mix(c, vec3(0.210, 0.060, 0.105), 0.40 * smoothstep(0.46, 0.68, b.b + 0.25 * (g.g - 0.5))); c = mix(c, vec3(0.008, 0.006, 0.008), 0.9 * old); c = mix(c, vec3(0.032, 0.027, 0.030), 0.6 * spot); c = mix(c, vec3(0.480, 0.420, 0.440), 0.45 * wear * smoothstep(0.7, 1.0, ridge)); float tipd = max(smoothstep(-0.600, -0.660, vOb.z), smoothstep(0.135, 0.160, vOb.y)); c = mix(c, vec3(0.330, 0.045, 0.110), 0.75 * tipd);   /* the points are dipped in rose */
          r = 0.19 + 0.12 * br + 0.22 * spot + 0.30 * old - 0.08 * wear; mt = mix(1.0, 0.4, old); mBump = (0.12 * br + 0.20 * spot + 0.08 * g.g) * near; hCoat = 0.25;
        }
        diffuseColor.rgb = c * (0.30 + 0.70 * ao); roughnessFactor = clamp(r, 0.08, 1.0); metalnessFactor = mt;
      }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + BUMP('0.00030')).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += hGlow;')
      .replace('#include <lights_physical_fragment>', CALM + 'material.clearcoat *= hCoat;').replace(...VEIL(0.16, 1.2));
  };
  m.customProgramCacheKey = () => 'seraph2'; return m;
}
function glassMaterial(env, U) {   // pot metal glass, leaded, with a small steady light behind it
  const m = new THREE.MeshPhysicalMaterial({ name: 'seraphglass', vertexColors: true, roughness: 0.14, metalness: 0, envMap: env, envMapIntensity: 1.6, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ; varying vec3 vOb, vOn, vEy;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvOb = position; vOn = normal; vQ = uv; vEy = ${EYEDIR} - position;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vQ; varying vec3 vOb, vOn, vEy; uniform float uKill, uStreak, uBlaze, uPet, uMag, uShot, uCar; ${NOISE}`).replace('#include <color_fragment>', '')
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      vec3 hGlow = vec3(0.0); float mBump = 0.0; {
        vec3 on = normalize(vOn), e = normalize(vEy); float L = vColor.r * 16.0, sd = vColor.g, px = length(fwidth(vOb)); vec2 p = L > 9.5 ? vec2(vQ.x, vQ.y) : abs(on.x) > 0.6 ? vOb.zy * 105.0 : vQ * vec2(1.1, 1.7); p += sd * 7.0; vec2 c0 = floor(p), id = c0; float a = 9.0, b = 9.0; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = c0 + vec2(float(i), float(j)); float d = length(g + 0.15 + 0.7 * mh2(g) - p); if (d < a) { b = a; a = d; id = g; } else if (d < b) b = d; }
        float hue = mh(id + 3.7), lead = 1.0 - smoothstep(0.05, 0.05 + max(0.06, 1.5 * length(fwidth(p))), b - a), seedy = texture2D(uGr, vOb.zy * 24.0 + vOb.x * 9.0 + hue).r;
        vec3 tint = hue < 0.55 ? mix(vec3(0.46, 0.045, 0.170), vec3(0.62, 0.110, 0.270), hue / 0.55) : hue < 0.80 ? vec3(0.42, 0.030, 0.110) : hue < 0.93 ? vec3(0.30, 0.030, 0.160) : vec3(0.60, 0.200, 0.270);
        // the flame stands behind the pane, so it slides under the glass when you move
        vec3 s = vOb - e * 0.012; float on1 = 1.0, fl = 0.86 + 0.14 * sin(uT * 7.0 + sd * 40.0) * sin(uT * 3.1 + sd * 17.0), core;
        if (L < 8.5) { core = 0.35 + 0.65 * (1.0 - vQ.x * vQ.x) * smoothstep(1.0, 0.1, vQ.y); on1 = 0.80 + 1.9 * smoothstep(8.1 - L, 8.9 - L, uPet) + 1.9 * uBlaze; fl = 1.0; }
        else if (L < 9.5) { float lv = -0.080 + 0.090 * uMag; core = 0.10 + 0.90 * smoothstep(lv + 0.010, lv - 0.010, s.y + 0.0012 * sin(s.z * 300.0 + uT * 2.0)) * (0.55 + 0.45 * seedy); on1 = 0.85 + 1.1 * uCar * uMag; }
        else { core = 0.5 + 0.5 * sin(vOb.z * 60.0 + uT * 1.7 + 2.0 * seedy); core = 0.35 + 0.65 * core * core; on1 = 0.30 + 0.55 * uStreak + 0.8 * uShot + 0.7 * uBlaze; lead = 0.0; }
        vec3 lit = tint * (0.45 + 0.75 * seedy) * core * on1 * fl; lit *= 1.0 - 0.45 * smoothstep(0.75, 1.0, abs(vQ.x)) * step(L, 9.5); hGlow = lit * (1.0 - lead) * 0.85; diffuseColor.rgb = mix(tint * 0.05, vec3(0.012, 0.011, 0.014), lead); roughnessFactor = mix(0.10 + 0.12 * seedy, 0.45, lead); metalnessFactor = 0.6 * lead; mBump = (0.18 * (1.0 - smoothstep(0.0, 0.24, b - a)) + 0.5 * texture2D(uGr, vOb.zy * 11.0 + vOb.x * 9.0).g) * (1.0 - smoothstep(0.0002, 0.0007, px));
      }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + BUMP('0.00035')).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += hGlow;').replace('#include <lights_physical_fragment>', CALM).replace(...VEIL(0.08, 0.9));
  };
  m.customProgramCacheKey = () => 'seraphglass2'; return m;
}
function featherMaterial(env, U) {   // deep rose with barbs that catch the light, burnt black at the ends
  const m = new THREE.MeshPhysicalMaterial({ name: 'seraphwing', roughness: 0.42, metalness: 0.8, specularIntensity: 0.35, envMap: env, envMapIntensity: 1.9, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aF, aG; attribute vec3 aH; varying vec3 vA, vEy, vDr, vSd; varying vec4 vF; uniform vec3 uJ[24], uN[6]; uniform vec4 uW[6]; uniform float uT, uShot, uKill, uStreak, uBlaze;
      vec3 turn(vec3 v, float a, vec3 n) { return v * cos(a) + cross(n, v) * sin(a); }`)
      .replace('#include <beginnormal_vertex>', `
      vec3 fP, fN, fD, fS; int wi = int(aF.x + 0.5);
      {
        int b = wi * 4; vec4 W = uW[wi]; vec3 N0 = uN[wi], t0 = normalize(uJ[b + 1] - uJ[b]), t1 = normalize(uJ[b + 2] - uJ[b + 1]), t2 = normalize(uJ[b + 3] - uJ[b + 2]); float s = aF.y; vec3 rt = s < 1.0 ? mix(uJ[b], uJ[b + 1], s) : s < 2.0 ? mix(uJ[b + 1], uJ[b + 2], s - 1.0) : mix(uJ[b + 2], uJ[b + 3], s - 2.0);
        vec3 T = s < 1.0 ? mix(t0, t1, 0.5 * smoothstep(0.55, 1.0, s)) : s < 2.0 ? mix(mix(t0, t1, 0.5 + 0.5 * smoothstep(1.0, 1.45, s)), t2, 0.5 * smoothstep(1.55, 2.0, s)) : mix(t1, t2, 0.5 + 0.5 * smoothstep(2.0, 2.45, s)); T = normalize(T + N0 * 1e-4);
        float sg = (wi == 0 || wi == 2 || wi == 4) ? -1.0 : 1.0, o = W.x; vec3 N = normalize(N0 - T * dot(N0, T));
        if (aH.x > 2.5) { fD = T; fS = cross(N, T); fN = normalize(fS * normal.x + N * normal.y); fP = rt + fS * position.x + N * position.y; }
        else {
          vec3 Nh = normalize(N0 - t2 * dot(N0, t2)), dc = turn(t2, aF.z, Nh), dq = turn(T, aF.w + 0.04 * sin(aG.w * 40.0), N); fD = normalize(mix(dc, dq, smoothstep(0.0, 1.0, o)) + 1e-4 * N); vec3 Nf = normalize(mix(Nh, N, o)); Nf = normalize(Nf - fD * dot(Nf, fD)); fS = cross(Nf, fD);
          float z = position.z, k = z / aH.y, L = aH.y, off = aG.x * (1.0 - 0.45 * o), fly = 0.010 * sin(uT * 1.9 + aG.w * 9.0 + aF.y) * k * k * L * 2.0 + 0.006 * uShot * sin(uT * 70.0 + aG.w * 40.0) * k * k;
          float bow = (0.16 * o + 0.035) * k * k * L * -1.0 + W.z * k * k * L * 0.9 + sg * W.y * k * k * L * 0.75 + fly, slope = ((0.32 * o + 0.07) * -k + W.z * 1.8 * k + sg * W.y * 1.5 * k), side = aG.x > 0.0 ? 1.0 : -1.0;
          vec3 up = Nf * sg; fP = rt + fS * position.x + fD * z + up * (off + bow) + Nf * sg * side * position.y * 0.55 + fD * (-0.004); fN = normalize(up * normal.y * side + fS * normal.x * 0.6 - fD * slope * side * 0.8);
        }
      }
      vec3 objectNormal = fN; vA = aH; vF = vec4(aG.yzw, aF.x); vDr = fD; vSd = fS; vEy = ${EYEDIR} - fP;`).replace('#include <begin_vertex>', 'vec3 transformed = fP;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vA, vEy, vDr, vSd; varying vec4 vF; uniform float uKill, uStreak, uBlaze; uniform vec4 uAim; ${NOISE}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      vec3 hGlow = vec3(0.0), hTint = vec3(1.0); float hB = 0.0, hAo = 1.0; {
        float u = vF.x, t = vF.y, sd = vF.z, au = abs(u), k = vA.x, L = max(vA.y, 0.01); vec3 e = normalize(vEy), d = normalize(vDr), s = normalize(vSd), n = normalize(cross(d, s)); float fa = abs(dot(n, e));
        // barbs leave the shaft at a slant; where two of them have let go of each other there is a slit
        float W = 0.0075, q = (t * L - au * W * 1.35) / 0.00105, w = fwidth(q), st = 0.5 + 0.5 * cos(q * 6.2832), vis = (1.0 - smoothstep(0.18, 0.50, w)) * step(k, 2.5); vec3 g = texture2D(uGr, vec2(q * 0.021, au * 0.05 + sd)).rgb, big = texture2D(uGr, vec2(t * L * 5.0 + sd * 3.0, u * 0.09 + sd)).rgb; float slit = smoothstep(0.70, 0.86, g.r + 0.16 * au) * smoothstep(0.18, 0.5, au); st = mix(0.5, st, vis);
        float shaft = 1.0 - smoothstep(0.035, 0.035 + max(0.03, 1.5 * fwidth(u)), au * (0.6 + 0.9 * t)), down = smoothstep(0.24, 0.04, t);
        // colour by the way it is looked at: along the barbs it is dead black, across them it burns
        vec3 bd = normalize(d + s * sign(u) * 0.75), h = normalize(e + vec3(-0.25, 0.85, 0.30)); float al = dot(bd, h), an = sqrt(max(0.0, 1.0 - al * al)), sh = pow(an, 7.0), hu = clamp(1.25 * (1.0 - fa) + 0.45 * (big.r - 0.5) + 0.12 * u, 0.0, 1.0);
        vec3 ir = mix(vec3(0.520, 0.060, 0.190), vec3(0.720, 0.120, 0.310), smoothstep(0.1, 0.55, hu)); ir = mix(ir, vec3(0.640, 0.220, 0.340), 0.6 * smoothstep(0.62, 1.0, hu)); vec3 c = ir * (0.46 + 0.62 * sh) * (0.50 + 0.70 * st) * (0.55 + 0.80 * big.g); float black = k > 2.5 ? 0.0 : smoothstep(0.62, 0.92, t + 0.16 * (big.r - 0.5) + 0.06 * au * step(u, 0.0)) * (k < 0.5 ? 1.0 : k < 1.5 ? 0.75 : 0.30); c *= 1.0 - 0.35 * smoothstep(0.45, 1.0, au) * step(u, 0.0) - 0.20 * smoothstep(0.7, 1.0, au);
        float str = au * 0.8 + 0.25 * sin(t * 5.0 + sd * 9.0) - 0.30, gl = exp(-str * str * 26.0) * smoothstep(0.10, 0.45, t); c *= 0.62 + 0.80 * fract(sd * 13.7); c += ir * 0.65 * gl * (0.35 + 0.9 * st) * (0.4 + big.g) * step(k, 1.5); c = mix(c, vec3(0.0075, 0.0045, 0.0060) * (0.6 + 0.9 * st) + ir * 0.10 * sh * sh, black); hTint = mix(ir / dot(ir, vec3(0.30, 0.52, 0.18)), vec3(1.05, 0.97, 1.0), black);
        if (k > 2.5) { vec2 m = vec2(abs(u) * 4.0, t * 26.0); float ro = floor(m.y), x = abs(fract(m.x + 0.5 * mod(ro, 2.0)) - 0.5) * 2.0, y = fract(m.y) + 0.45 * x * x, e2 = smoothstep(0.55, 1.0, y) * (1.0 - smoothstep(1.0, 1.06, y)); c = ir * (0.30 + 0.75 * e2) * (0.5 + big.g); hB = 0.0; }
        if (k > 1.5) c *= 0.62 + 0.50 * smoothstep(0.45, 1.0, t); c *= 1.0 - 0.70 * slit; c = mix(c, vec3(0.300, 0.120, 0.165) * (0.6 + 0.9 * g.g), 0.6 * down); c *= mix(0.42, 1.0, smoothstep(0.0, 0.34, t)); c = mix(c, vec3(0.055, 0.012, 0.024) * (1.0 - 0.65 * t), 0.70 * shaft * step(k, 2.5));
        c *= 1.0 - 0.45 * smoothstep(0.80, 1.0, au) * step(k, 2.5); float bl = step(0.84, sd) * smoothstep(0.52, 0.66, big.b + 0.35 * t) * step(k, 1.5); c = mix(c, vec3(0.040, 0.0015, 0.004), 0.9 * bl); 
        hAo = k < 2.5 ? mix(0.40, 1.0, smoothstep(0.0, 0.45, t)) * mix(1.0, 0.50, smoothstep(0.55, 1.0, t) * step(k, 0.5)) * (1.0 - 0.40 * smoothstep(0.2, 1.0, -u)) : 0.6;
        roughnessFactor = mix(0.30 + 0.24 * (1.0 - st) + 0.18 * g.b, 0.14, 0.7 * bl); metalnessFactor = 0.45 * (1.0 - bl) * (1.0 - 0.5 * down); hB = (0.75 * st * vis + 1.2 * shaft - 0.9 * slit);
        // the feathers are full of eyes. They open one after another as the rounds land
        if (k > 0.5 && k < 1.5) { vec2 p = vec2(u * 0.0062, (t - 0.70) * L) / 0.0060; p.y *= 0.72; float want = smoothstep(0.15 + 0.62 * fract(sd * 7.3), 0.34 + 0.62 * fract(sd * 7.3), uStreak), bk = smoothstep(0.0, 0.09, abs(fract(uT * 0.13 + sd * 5.0) - 0.5)), op = want * bk, rr = length(p * vec2(1.0, 0.85)), al2 = 1.0 - p.y * p.y * 0.95, lid = abs(p.x) - 0.62 * op * max(al2, 0.0), aa = max(fwidth(p.x), 0.02);
          float ring = smoothstep(1.18, 1.02, rr) * smoothstep(0.80, 0.96, rr); c = mix(c, vec3(0.012, 0.005, 0.008) * (0.6 + 0.6 * st), 0.60 * ring); c = mix(c, vec3(0.0045, 0.003, 0.006), 0.88 * smoothstep(0.96, 0.80, rr)); float seam = (1.0 - smoothstep(0.03, 0.03 + aa * 1.5, abs(lid))) * step(abs(p.y), 0.98); c = mix(c, vec3(0.30, 0.060, 0.120), 0.7 * seam);
          float in_ = (1.0 - smoothstep(-aa, aa, lid)) * step(abs(p.y), 0.99) * step(0.02, op); if (in_ > 0.0) { vec2 lk = vec2(dot(e, s), dot(e, d)) * 0.30; vec2 z = p - lk; float ri = length(z), an2 = atan(z.y, z.x), ir2 = 1.0 - smoothstep(0.40, 0.46, ri), pu = 1.0 - smoothstep(0.13, 0.13 + aa * 2.0, length(z * vec2(1.7, 0.75))); vec3 y = mix(vec3(0.155, 0.110, 0.125), vec3(0.10, 0.02, 0.035), smoothstep(0.55, 1.0, abs(p.y))); y = mix(y, mix(vec3(0.62, 0.13, 0.30), vec3(0.17, 0.012, 0.055), smoothstep(0.12, 0.42, ri)) * (0.75 + 0.25 * sin(an2 * 13.0)), ir2) * (1.0 - pu); y += vec3(0.42, 0.36, 0.38) * smoothstep(0.10, 0.05, length(z - vec2(-0.14, 0.17))); c = mix(c, y, in_); hGlow = y * in_ * 0.30; roughnessFactor = mix(roughnessFactor, 0.10, in_); metalnessFactor *= 1.0 - in_; hB *= 1.0 - in_; } }
        diffuseColor.rgb = c;
      }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 vp = -vViewPosition, sX = dFdx(vp), sY = dFdy(vp), r1 = cross(sY, normal), r2 = cross(normal, sX); float dt2 = dot(sX, r1) * faceDirection; vec3 gr = sign(dt2) * (dFdx(hB) * r1 + dFdy(hB) * r2) * 0.00022; normal = normalize(abs(dt2) * normal - gr); }')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += hGlow;').replace('#include <lights_physical_fragment>', CALM).replace('#include <opaque_fragment>', '{ vec3 em = totalEmissiveRadiance, l = outgoingLight - em; float y = dot(l, vec3(0.30, 0.52, 0.18)); outgoingLight = mix(y * mix(vec3(1.0, 0.95, 1.0), hTint, 0.62), l, 0.22) * 2.30 * hAo + em; }\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'seraphwing2'; return m;
}
const GAZE = `uniform vec4 uAim; uniform vec2 uSac; const vec3 EC = vec3(${E.x.toFixed(4)}, ${E.y.toFixed(4)}, ${E.z.toFixed(4)}), FO = vec3(0.0, ${OUT.y.toFixed(5)}, ${OUT.z.toFixed(5)}), FU = vec3(0.0, ${UPR.y.toFixed(5)}, ${UPR.z.toFixed(5)});
  vec3 gaze(vec3 cam) { vec3 g = normalize(cam - EC); g = normalize(mix(g, normalize(uAim.xyz - EC), uAim.w) + vec3(uSac.x, 0.0, 0.0) + FU * uSac.y); float c = dot(g, FO); vec3 p = g - FO * c; float a = min(acos(clamp(c, -1.0, 1.0)), 0.60); return normalize(FO * cos(a) + normalize(p + 1e-5) * sin(a)); }`;
function eyeMaterial(env, U) {
  const m = new THREE.MeshPhysicalMaterial({ name: 'serapheye', color: 0xffffff, roughness: 0.22, metalness: 0, envMap: env, envMapIntensity: 1.25, clearcoat: 1, clearcoatRoughness: 0.03 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vD, vG, vEy; ${GAZE}`).replace('#include <begin_vertex>', `vec3 cam = ${EYEDIR}; vG = gaze(cam); vD = normal; float cg = dot(normal, vG); vec3 transformed = position * (1.0 + 0.060 * smoothstep(0.80, 0.985, cg)) + EC; vEy = cam - transformed;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vD, vG, vEy; uniform float uPupil, uKill, uStreak, uBlaze, uPet; uniform vec2 uLid; float rim(float e, float az) { float c = max(cos(az * 0.985), 0.0), k = az / 1.53; return e > 0.0 ? -0.10 + 0.84 * uLid.x * pow(c, 0.42) * (1.0 + 0.16 * k) + 0.09 * k : -0.10 - 0.43 * uLid.y * pow(c, 0.60) * (1.0 + 0.10 * k) + 0.09 * k; } ${NOISE}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      vec3 hGlow = vec3(0.0); {
        vec3 d = normalize(vD), g = normalize(vG), e = normalize(vEy), u = normalize(cross(vec3(0.0, 1.0, 0.0), g)), v = cross(g, u); const float IR = 0.510; vec2 q = vec2(dot(d, u), dot(d, v)); float fr = step(0.0, dot(d, g)), r = length(q) / IR; vec2 l = vec2(dot(e, u), dot(e, v)); 
        // the white of it: old, wet, with a bruise round the iris, veins that branch out of the corners
        float a = atan(q.y, q.x), big = texture2D(uGr, d.xy * 0.34 + 0.2).b; vec3 sc = mix(vec3(0.400, 0.315, 0.325), vec3(0.230, 0.085, 0.105), smoothstep(1.0, 1.95, r + 0.7 * (big - 0.5))); sc = mix(sc, vec3(0.210, 0.060, 0.090), 0.7 * smoothstep(1.26, 0.98, r));
        vec2 vp = vec2(a * 2.4, r * 1.7); vp += 0.55 * (texture2D(uGr, vp * 0.10).rg - 0.5); vec2 c1 = cell(vp * vec2(2.2, 1.2)), c2 = cell(vp * vec2(5.1, 2.4) + 3.0); float w1 = fwidth(vp.x) * 2.0, v1 = (1.0 - smoothstep(0.012, 0.06 + w1, c1.x)) * smoothstep(1.05, 1.6, r), v2 = (1.0 - smoothstep(0.01, 0.07 + 2.0 * w1, c2.x)) * smoothstep(1.15, 1.9, r); sc = mix(sc, vec3(0.150, 0.004, 0.018), clamp(0.80 * v1 + 0.45 * v2, 0.0, 1.0) * (0.7 + 0.3 * uKill));
        // the iris lies deep behind the cornea: two layers of fibres and a torn collar
        vec2 qi = q / IR - l * 0.17 * (1.0 - 0.55 * r * r), qj = q / IR - l * 0.24; float ri = length(qi), ai = atan(qi.y, qi.x), rj = length(qj), aj = atan(qj.y, qj.x); float f1 = texture2D(uGr, vec2(ai * 0.95493 * 1.0, ri * 0.10 + 0.13)).r, f2 = texture2D(uGr, vec2(aj * 0.95493 * 2.0 + 0.4, rj * 0.16)).g, th = 0.5 + 0.5 * sin(ai * 46.0 + 7.0 * f1 + 3.0 * sin(ri * 9.0)), px = fwidth(ai * 46.0); th = mix(mix(th, smoothstep(0.25, 0.75, texture2D(uGr, vec2(ai * 0.95493 * 3.0, ri * 0.05 + 0.4)).b), 0.65), 0.5, smoothstep(1.5, 3.2, px));
        // the pupil: round in the dark, a lancet when it has found somebody
        float pk = clamp(uPupil, 0.0, 1.0), pin = clamp(-uPupil, 0.0, 1.0), wx = mix(mix(0.050, 0.60, pk * pk), 0.040, pin), wy = mix(mix(0.72, 0.62, pk), 0.15, pin), yy = clamp(abs(qi.y) / wy, 0.0, 1.0), half_ = wx * mix(1.0 - yy * yy, sqrt(1.0 - yy * yy), pk), pd = (abs(qi.x) - half_) + 0.030 * (texture2D(uGr, qi * 0.8 + 0.1).g - 0.5), aa = max(fwidth(qi.x) * 1.2, 0.012), pu = (1.0 - smoothstep(-aa, aa + 0.02, pd)) * step(abs(qi.y), wy), collar = smoothstep(0.17, 0.02, pd) * step(0.0, pd + 0.02);
        // strands of muscle over a black ground, torn open in places; pale where the pupil has rubbed it, nearly black at the edge
        float n1 = texture2D(uGr, vec2(ai * 0.95493 * 2.0, ri * 0.055 + 0.21)).r, n2 = texture2D(uGr, vec2(ai * 0.95493 * 5.0 + 0.3, ri * 0.09 + 0.55)).g, n3 = texture2D(uGr, vec2(aj * 0.95493, rj * 0.30 + 0.7)).b, wv = texture2D(uGr, qi * 0.45 + 0.3).r, st = smoothstep(0.30, 0.72, 0.55 * n1 + 0.45 * n2), hole = smoothstep(0.56, 0.40, n3) * smoothstep(0.30, 0.48, ri) * smoothstep(0.92, 0.70, ri), edge = ri + 0.09 * (wv - 0.5);
        vec3 ic = mix(vec3(0.230, 0.010, 0.066), vec3(0.900, 0.125, 0.340), st * (0.35 + 0.65 * n2)); ic = mix(ic, vec3(0.760, 0.330, 0.430) * (0.35 + 1.0 * st), 0.80 * smoothstep(0.62, 0.30, edge) * (0.35 + 0.65 * n1)); ic *= 1.0 - 0.45 * hole; ic += vec3(0.360, 0.110, 0.170) * collar * (0.3 + 0.9 * st); ic = mix(ic, vec3(0.34, 0.014, 0.060), smoothstep(0.62, 0.78, n3 + 0.12 * uKill) * 0.55 * (1.0 - hole)); ic = mix(ic, vec3(0.012, 0.002, 0.006), smoothstep(0.74, 0.99, edge));
        { float cw = mod(atan(qi.x, qi.y) / 6.28318 * 8.0 + 8.0, 8.0), kk = floor(cw) + 1.0, sg = smoothstep(0.0, 0.14, fract(cw)) * smoothstep(1.0, 0.86, fract(cw)); ic += vec3(0.70, 0.30, 0.42) * sg * smoothstep(0.075, 0.015, abs(ri - 0.86)) * (0.75 * smoothstep(kk - 0.9, kk - 0.1, uPet) + 1.6 * uBlaze) * (0.4 + 0.8 * st); }      // the rounds that have landed: eight arcs at the rim
        ic *= 0.70 + 0.75 * smoothstep(-0.8, 0.9, dot(qi, -normalize(l + vec2(0.001, 0.35)))); ic *= 1.0 - pu; float in_ = (1.0 - smoothstep(0.965, 1.035, r)) * fr; vec3 c = mix(sc, ic, in_);
        // the lids throw a shadow and keep a line of water
        float ph = atan(d.y * FUY + d.z * FUZ, d.y * FOY + d.z * FOZ), az = asin(clamp(d.x, -1.0, 1.0)), hi = rim(1.0, az), lo = rim(-1.0, az); float wet = smoothstep(0.030, 0.012, ph - lo) * smoothstep(-0.004, 0.006, ph - lo); c *= mix(0.10, 1.0, smoothstep(-0.02, 0.36, hi - ph)) * mix(0.34, 1.0, smoothstep(0.0, 0.22, ph - lo)); c *= mix(0.22, 1.0, smoothstep(1.30, 0.62, abs(az))); c += vec3(0.10, 0.085, 0.11) * wet;
        hGlow = ic * in_ * (0.30 + 0.35 * uStreak + 0.7 * uBlaze) * mix(0.35, 1.0, smoothstep(0.0, 0.3, hi - ph)); diffuseColor.rgb = c * 0.92; roughnessFactor = mix(0.24, 0.08, in_);
      }`.replace(/FUY/g, UPR.y.toFixed(5)).replace(/FUZ/g, UPR.z.toFixed(5)).replace(/FOY/g, OUT.y.toFixed(5)).replace(/FOZ/g, OUT.z.toFixed(5)))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += hGlow;').replace(...VEIL(0.34, 1.05));
  };
  m.customProgramCacheKey = () => 'serapheye2'; return m;
}
function lidMaterial(env, U) {   // black skin with a raw rose edge. It is not opened, it is dragged back over the ball
  const m = new THREE.MeshPhysicalMaterial({ name: 'seraphlid', roughness: 0.5, metalness: 0, envMap: env, envMapIntensity: 1.0, clearcoat: 0.6, clearcoatRoughness: 0.25, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aL; attribute vec2 aS; varying vec4 vL; varying vec2 vR; uniform vec2 uLid; uniform float uT; ${GAZE}
      vec3 on3(float az, float ph, float r) { float ca = cos(az); return EC + r * (vec3(sin(az), 0.0, 0.0) + FU * ca * sin(ph) + FO * ca * cos(ph)); }
      float rim(float e, float az) { float c = max(cos(az * 0.985), 0.0), k = az / 1.53; return e > 0.0 ? -0.10 + 0.84 * uLid.x * pow(c, 0.42) * (1.0 + 0.16 * k) + 0.09 * k : -0.10 - 0.43 * uLid.y * pow(c, 0.60) * (1.0 + 0.10 * k) + 0.09 * k; }
      vec3 lid(float e, float az, float v) { float r0 = rim(e, az), back = e > 0.0 ? 2.0 : -1.75, ph = mix(r0, back, v), op = e > 0.0 ? uLid.x : uLid.y, s = abs(ph - r0), th = smoothstep(0.0, 0.05, s), fold = e > 0.0 ? exp(-pow((s - 0.17) / 0.105, 2.0)) * (0.35 + 0.65 * clamp(op, 0.0, 1.0)) * 0.0021 - exp(-pow((s - 0.36) / 0.055, 2.0)) * 0.0011 + exp(-pow((s - 0.50) / 0.09, 2.0)) * 0.0009 : exp(-pow((s - 0.15) / 0.10, 2.0)) * 0.0013 - exp(-pow((s - 0.31) / 0.05, 2.0)) * 0.0006;
        float wr = 0.00018 * sin(s * 62.0 + 3.0 * sin(az * 5.0)) * smoothstep(0.10, 0.3, s); return on3(az, ph, 0.0264 + 0.0022 * th + (fold + wr) * cos(az * 0.9) + 0.0005 * smoothstep(0.6, 1.2, s)); }`)
      .replace('#include <beginnormal_vertex>', `vec3 h0, objectNormal; vL = aL; float e1 = aL.x; if (aL.w == 0.0) { h0 = lid(e1, aL.y, aL.z); vec3 hx = lid(e1, aL.y + 0.02, aL.z) - lid(e1, aL.y - 0.02, aL.z), hy = lid(e1, aL.y, aL.z + 0.008) - lid(e1, aL.y, max(aL.z - 0.008, 0.0)); objectNormal = normalize(cross(hx, hy) * e1); if (dot(objectNormal, h0 - EC) < -0.2) objectNormal = -objectNormal; vR = vec2(abs(mix(rim(e1, aL.y), e1 > 0.0 ? 2.0 : -1.75, aL.z) - rim(e1, aL.y)), aL.y); }
        else { float ph = rim(e1, aL.y); vec3 b0 = on3(aL.y, ph + 0.05 * e1, 0.0283), n = normalize(b0 - EC), up = normalize(on3(aL.y, ph + 0.1 * e1, 0.03) - on3(aL.y, ph, 0.03)), sd = normalize(cross(n, up)); float k = aL.z, L = aL.w; vec3 dr = normalize(n + vec3(sin(aL.y) * 0.5, 0.0, 0.0)); vec3 q = b0 + dr * L * (k - 0.35 * k * k) + up * L * (-0.10 * k + 0.62 * k * k); float R = 0.00042 * (1.0 - 0.92 * k); vec3 o = sd * cos(aS.x) + up * sin(aS.x); h0 = q + o * R; objectNormal = o; vR = vec2(0.0); }`)
      .replace('#include <begin_vertex>', 'vec3 transformed = h0;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vL; varying vec2 vR; uniform float uKill, uTear; ${NOISE}`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float hB = 0.0, hCoat = 1.0; { float s = vR.x, az = vR.y; if (vL.w > 0.0) { diffuseColor.rgb = vec3(0.010, 0.007, 0.012); roughnessFactor = 0.35; hCoat = 0.6; } else { vec3 g = texture2D(uGr, vec2(az * 0.34, s * 0.30 + 0.2 * vL.x)).rgb, f = texture2D(uGr, vec2(az * 1.3, s * 1.5)).rgb; float px = fwidth(s) + fwidth(az), wr = (0.5 + 0.5 * sin(s * 88.0 + 5.0 * sin(az * 4.0) + 6.0 * g.r)) * smoothstep(0.08, 0.25, s) * (1.0 - smoothstep(0.012, 0.045, px)); vec2 cr = cell(vec2(az * 6.0, s * 7.0) + g.rg * 1.4); float vn = (1.0 - smoothstep(0.02, 0.09 + 3.0 * px, cr.x)) * smoothstep(0.35, 0.60, g.b);
        vec3 c = mix(vec3(0.016, 0.011, 0.014), vec3(0.044, 0.030, 0.036), smoothstep(0.35, 0.65, g.g)); c = mix(c, vec3(0.075, 0.012, 0.028), 0.55 * vn); c *= 0.60 + 0.55 * wr; c = mix(c, vec3(0.420, 0.055, 0.130), smoothstep(0.055, 0.018, s)); c = mix(c, vec3(0.030, 0.002, 0.006), 0.7 * smoothstep(0.44, 0.78, g.r + 0.35 * smoothstep(0.30, 0.0, s) * (vL.x < 0.0 ? 1.0 + 0.4 * uTear : 0.55))); c *= mix(1.0, 0.30, smoothstep(0.30, 0.75, s)) * mix(0.35, 1.0, smoothstep(1.50, 1.05, abs(az)));
        roughnessFactor = mix(0.16, 0.50, smoothstep(0.02, 0.14, s)) + 0.12 * f.g; hCoat = mix(1.6, 0.45, smoothstep(0.03, 0.16, s)); diffuseColor.rgb = c; hB = 0.8 * wr + 0.5 * f.r * (1.0 - smoothstep(0.012, 0.045, px)) + 0.5 * vn; } }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 vp = -vViewPosition, sX = dFdx(vp), sY = dFdy(vp), r1 = cross(sY, normal), r2 = cross(normal, sX); float dt2 = dot(sX, r1) * faceDirection; normal = normalize(abs(dt2) * normal - sign(dt2) * (dFdx(hB) * r1 + dFdy(hB) * r2) * 0.00028); }')
      .replace('#include <lights_physical_fragment>', CALM + 'material.clearcoat *= hCoat;').replace(...VEIL(0.36, 1.1));
  };
  m.customProgramCacheKey = () => 'seraphlid2'; return m;
}

const mats = new Map();
function matsOf(env) { let M = mats.get(env ?? 0); if (M) return M; const rig = makeRig(), U = { uGr: { value: grungeTexture() }, uT: SKIN.time, uKill: SKIN.kill, uShot: SKIN.shot, ...rig.U }; M = { rig, iron: ironMaterial(env, U), glass: glassMaterial(env, U), wing: featherMaterial(env, U), eye: eyeMaterial(env, U), lid: lidMaterial(env, U) }; mats.set(env ?? 0, M); return M; }
/** Grows over one gun (the parent of the node `mag`). Returns what was added; userData.rig of the gun is what the hand drives. */
export function growSeraph(gun, side, env) {
  const K = KIT, M = matsOf(env), out = [], put = (g, m, to = gun) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.userData.noSkin = o.userData.shell = true; to.add(o); out.push(o); return o; }, mag = gun.getObjectByName('mag'), tr = gun.getObjectByName('trigger');
  put(K.body, M.iron); put(K.glass, M.glass); put(K.mag, M.iron, mag); put(K.magglass, M.glass, mag); put(K.trigger, M.iron, tr); for (const [o, ball] of [[put(K.eye, M.eye), true], [put(K.bare, M.lid), true], [put(K.wings, M.wing), false]]) { o.scale.setScalar(KG); o.position.copy(HOME); o.updateMatrix(); o.matrixAutoUpdate = false; o.onBeforeRender = (r, sc, cam) => { if (!ball) M.rig.idle(M.rig.S.by !== 'hand'); M.rig.seat(o, cam, ball); }; } gun.userData.rig = M.rig; return out;
}
/** She herself, without the gun: one eye with its lids and, if asked for, the six wings. A rig of its own. gone: 0..1, how much of her is not there. For what she does in the world (worldActs.js) and for the eye on a hand (vmPresence.js). */
export function makeSeraphActor(env, { wings = true, big = 1 } = {}) {
  const rig = makeRig(); rig.S.free = true; const gone = { value: 0 }, U = { uGr: { value: grungeTexture() }, uT: SKIN.time, uKill: { value: 0 }, uShot: { value: 0 }, ...rig.U }, group = new THREE.Group();
  const put = (g, m) => { const own = m.onBeforeCompile, key = m.customProgramCacheKey; m.onBeforeCompile = (sh, r) => { own.call(m, sh, r); sh.uniforms.uGone = gone; sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float uGone;\nvoid main() { if (uGone > 0.0) { vec2 c = floor(gl_FragCoord.xy); if (fract(52.9829189 * fract(dot(c, vec2(0.06711056, 0.00583715)))) < uGone) discard; }'); }; m.customProgramCacheKey = () => `${key.call(m)}ghost`; const o = new THREE.Mesh(g, m); o.frustumCulled = false; group.add(o); return o; };
  put(KIT.eye, eyeMaterial(env, U)); put(KIT.lids, lidMaterial(env, U)); if (wings) put(KIT.wings, featherMaterial(env, U)); group.scale.setScalar(big); return { group, rig, gone, E: new THREE.Vector3() };
}
