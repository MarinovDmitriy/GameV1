// The gun is let go of. Three things may take VICTORIA out of the hands, and all three are played here: the look at her (V), the flight for as long as VIOLENCE lasts, and her way of loading.
//   score    a score (SCORES) says where the gun is and where the hands are, in the space of the eye, second by second; it changes nothing but what is seen;
//   hands    a hand is either on the gun (w = 0: the grip it always had) or somewhere of its own (w = 1). Between the two it travels, it is never pulled along;
//   cut      a shot, a reload, a swap: whatever was going on is left within CUT seconds, from the very place it had come to. Nothing jumps.
// Called once a frame after everything else has moved the gun, before the arms are solved. No allocation per frame.
import * as THREE from 'three';
import { basis, fingerQuats, FINGERS } from './vmArms.js';
import { CUT, FLY, flight } from './actTimes.js';

const V3 = THREE.Vector3, Q4 = THREE.Quaternion, { sin, cos, min, max, exp, PI, floor, abs } = Math, TAU = PI * 2;
const cl = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), ez = (x) => { x = cl(x); return x * x * (3 - 2 * x); }, seg = (t, a, b) => ez((t - a) / (b - a)), hump = (t, c, w) => exp(-(((t - c) / w) ** 2)), arc = (t, a, b) => sin(PI * cl((t - a) / (b - a)));
const XX = new V3(1, 0, 0);
/** A way through points that does not stop at them. K: rows [second, ...values]; out: the values at t. */
export function track(K, t, out) {
  const n = K.length, m = K[0].length - 1; if (t <= K[0][0]) { for (let j = 0; j < m; j++) out[j] = K[0][j + 1]; return out; } if (t >= K[n - 1][0]) { for (let j = 0; j < m; j++) out[j] = K[n - 1][j + 1]; return out; }
  let i = 0; while (t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], p = K[max(0, i - 1)], q = K[min(n - 1, i + 2)], h = b[0] - a[0], u = (t - a[0]) / h, u2 = u * u, u3 = u2 * u;
  for (let j = 1; j <= m; j++) { const s = (b[j] - a[j]) / h, sa = i ? (a[j] - p[j]) / (a[0] - p[0]) : 0, sb = i + 2 < n ? (q[j] - b[j]) / (q[0] - b[0]) : 0, lim = (x) => (x * s <= 0 ? 0 : Math.sign(x) * min(abs(x), 3 * abs(s))), ma = lim((sa + s) / 2), mb = lim((sb + s) / 2); out[j - 1] = (2 * u3 - 3 * u2 + 1) * a[j] + (u3 - 2 * u2 + u) * h * ma + (3 * u2 - 2 * u3) * b[j] + (u3 - u2) * h * mb; } return out;
}

const HOLD = { // what the fingers do when they hold nothing. [base pose, curls]
  wait: ['open', { thumb: [0.05, 0.10, 0.05], point: [0.10, 0.20, 0.12], middle: [0.17, 0.27, 0.15], ring: [0.25, 0.33, 0.18], pink: [0.30, 0.38, 0.20] }],
  lead: ['open', { thumb: [0.05, 0.06, 0], point: [-0.06, 0.04, 0.03], middle: [0.02, 0.09, 0.05], ring: [0.10, 0.16, 0.08], pink: [0.08, 0.14, 0.08] }],
  keys: ['open', { thumb: [0.10, 0.16, 0.05], point: [0.05, 0.40, 0.24], middle: [0.05, 0.42, 0.26], ring: [0.05, 0.40, 0.24], pink: [0.05, 0.34, 0.20] }],
  rap: ['fist', { thumb: [0, 0, 0], point: [0.02, 0.05, 0], middle: [0.02, 0.05, 0], ring: [0.05, 0.08, 0], pink: [0.05, 0.08, 0] }],
};
const NOTE = [0, 1, 2, 3, 4], KEY0 = -0.1405, STEP = 0.00755;
/** What the left hand plays while she is looked at: [second, finger, how hard]. The run before it is played by dragging. */
const TUNE = [[1.62, 4, 0.8], [1.74, 3, 0.7], [1.86, 2, 0.8], [1.98, 1, 0.9], [2.10, 3, 0.7], [2.19, 1, 0.8], [2.28, 4, 0.7], [2.37, 2, 0.9]], LAST = 2.64;

export function makeStage(root, arms) {
  const hand = () => ({ w: 0, p: new V3(), q: new Q4(), fq: fingerQuats('open', {}, 'R'), f: 1, lies: false, gx: 0, gy: 0, gz: 0, gf: new V3(), gb: new V3() }), H = { R: hand(), L: hand() }, F = { gp: new V3(), gq: new Q4(), R: { p: new V3(), q: new Q4(), fq: fingerQuats('open', {}, 'R') }, L: { p: new V3(), q: new Q4(), fq: fingerQuats('open', {}, 'L') } }, S0 = { gp: new V3(), gq: new Q4(), R: { p: new V3(), q: new Q4(), fq: fingerQuats('open', {}, 'R') }, L: { p: new V3(), q: new Q4(), fq: fingerQuats('open', {}, 'L') } };
  const G = { k: 0, tilt: 0, c: new V3(), r: new THREE.Euler(0, 0, 0, 'ZYX'), at: new V3() }, B = { p: new V3(), q: new Q4(), at: new V3() };      // where the gun is wanted: k how much, c the place of its middle, r how it is turned; B: where the hands would have it
  const S = { cur: null, name: null, t: 0, cut: 9, live: false, come: 9, tug: false, fly: { on: false, t: 0, back: -1 }, note: 0, press: new Float32Array(10), lastShot: -9, kick: 0, fnd: 0, hit: 0 };
  const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), M3 = new THREE.Matrix4(), v = new V3(), u = new V3(), w3 = new V3(), q = new Q4(), q2 = new Q4(), one = new V3(1, 1, 1), sc = new V3(), row = new Float64Array(8), scratch = { thumb: [0, 0, 0], point: [0, 0, 0], middle: [0, 0, 0], ring: [0, 0, 0], pink: [0, 0, 0] };
  /** What the creature on the gun is told: see drive() of vmSeraph.js and vmOvation.js. */
  const X = { on: false, up: 0, lo: 0, lid: 1, pupil: 0.4, flap: 0, act: 0, rate: 1, hang: 0, crowd: 0, late: 0, play: 0, keys: Array.from({ length: 10 }, () => new THREE.Vector2(9, 0)) };
  const face = (o, f, b) => o.setFromRotationMatrix(face3(f, b)), z3 = new V3(), y3 = new V3(), x3 = new V3(), face3 = (f, b) => { x3.copy(f).normalize(); y3.copy(b).addScaledVector(x3, -b.dot(x3)).normalize(); z3.crossVectors(x3, y3); return M3.makeBasis(x3, y3, z3); };
  function shape(h, s, name, add = 0, dt = 0, rate = 16) {      // the fingers go to a pose one after another; add: curled further, all of them or [five]
    const [c, k] = HOLD[name]; for (let i = 0; i < 5; i++) { const n = FINGERS[i], a = typeof add === 'number' ? add : add[i], o = scratch[n], e = k[n]; o[0] = e[0] + a * 0.9; o[1] = e[1] + a * 0.55; o[2] = e[2] + a * 0.35; }
    fingerQuats(c, scratch, s, tmpF[s]); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) h.fq[FINGERS[i]][j].slerp(tmpF[s][FINGERS[i]][j], dt ? 1 - exp(-(rate - 1.6 * i - 1.2 * j) * dt) : 1);
  }
  const tmpF = { R: fingerQuats('open', {}, 'R'), L: fingerQuats('open', {}, 'L') };
  function home(sock) { const s = sock.userData; return (s.home ??= { p: sock.position.clone(), q: sock.quaternion.clone(), fq: s.fq, own: Object.fromEntries(FINGERS.map((f) => [f, s.fq[f].map((x) => x.clone())])) }); }
  /** A place given in the space of the gun model, for a hand. */
  function onGun(cur, h, x, y, z, f, b) { const r = cur.pivot.children[0]; r.getWorldQuaternion(q2); h.p.copy(r.localToWorld(v.set(x, y, z))); u.copy(f).applyQuaternion(q2); w3.copy(b).applyQuaternion(q2); face(h.q, u, w3); h.gx = x; h.gy = y; h.gz = z; h.gf.copy(f); h.gb.copy(b); h.lies = true; }
  const put = (h, x, y, z, fx, fy, fz, bx, by, bz) => { h.lies = false; h.p.set(x, y, z); u.set(fx, fy, fz); w3.set(bx, by, bz); face(h.q, u, w3); };
  const pose = (x, y, z, rz, ry, rx) => { G.c.set(x, y, z); G.r.set(rx, ry, rz); };
  const dip = (d, k = 1) => (d < 0 ? 0 : k * exp(-d * 6.5) * sin(d * 13));      // what a falling weight does to two arms

  // ---- "She Never Looks Away" ----------------------------------------------------------------------------------------------------------
  const TOSS = [[0.40, 0, 0.030, 0, 0, 0.10, 0], [0.58, -0.09, 0.150, -0.14, 1.7, 1.05, 0], [0.80, -0.19, 0.195, -0.20, 5.3, 1.38, 0], [1.02, -0.22, 0.095, -0.18, TAU + 0.14, 1.30, 0], [1.26, -0.22, 0.125, -0.17, TAU - 0.05, 1.18, 0], [1.75, -0.22, 0.110, -0.10, TAU + 0.10, 0.80, 0.04], [2.20, -0.22, 0.105, 0.02, TAU - 0.17, 0.14, -0.03], [2.62, -0.22, 0.110, 0.13, TAU + 0.19, 0.02, -0.02], [2.90, -0.22, 0.100, 0.20, TAU + 0.04, 0, 0], [3.70, -0.22, 0.108, 0.17, TAU - 0.07, -0.02, 0], [4.15, -0.17, 0.130, 0.06, TAU, 0.05, 0], [4.42, -0.06, 0.150, 0.01, TAU, 0.04, 0.03], [4.52, -0.02, 0.125, 0, TAU, 0.02, 0.02], [4.68, 0, 0, 0, TAU, 0, 0]];
  function seraphLook(t, dt, cur, fx) {
    const g0 = -0.042 * hump(t, 0.24, 0.10) + 0.030 * seg(t, 0.30, 0.41) * (1 - seg(t, 0.41, 0.42)); track(TOSS, t, row); const wing = seg(t, 0.78, 0.92) * (1 - seg(t, 4.16, 4.34)), bob = sin((t - 0.86) * 7.4) * wing;
    const drop = dip(t - 4.67, 0.070), sh = seg(t, 2.70, 2.74) * exp(-max(0, t - 2.74) * 2.2); G.k = t < 5.45 ? 1 : 0; pose(B.at.x + (t < 0.40 ? 0 : row[0]) + 0.004 * sh * sin(t * 71), B.at.y + (t < 0.40 ? g0 : row[1]) + 0.010 * bob - drop + 0.004 * sh * sin(t * 83), B.at.z + (t < 0.40 ? 0 : row[2]) + 0.30 * drop, t < 0.40 ? -0.05 * hump(t, 0.24, 0.10) : row[3] - 0.10 * drop, t < 0.40 ? 0.12 * seg(t, 0.28, 0.40) : row[4], t < 0.40 ? 0.12 * hump(t, 0.24, 0.10) : row[5] - 1.1 * drop);
    X.on = true; X.up = max(0.10, 1.02 * wing) + 0.17 * bob; X.lo = max(0.08, 0.98 * wing) - 0.14 * bob; X.flap = bob; X.lid = t < 0.78 ? 0.25 : 0.80 + 0.45 * hump(t, 2.95, 0.35) + 0.15 * seg(t, 1.9, 2.4) - 0.45 * hump(t, 2.25, 0.16) - 0.8 * hump(t, 3.95, 0.09); X.pupil = t < 1.2 ? 0.85 : 0.85 - 0.70 * seg(t, 1.9, 2.55) - 0.12 * seg(t, 2.8, 2.9) + 0.5 * seg(t, 4.0, 4.4);
    // the hands: they have thrown her, they stay open, they flinch, they come up to take her
    const up = seg(t, 4.22, 4.58), fl = hump(t, 2.86, 0.16), i = sin(t * 1.9) * 0.004, L = H.L, R = H.R; R.w = seg(t, 0.40, 0.54) * (1 - seg(t, 4.60, 4.70)); L.w = seg(t, 0.385, 0.64) * (1 - seg(t, 4.58, 4.70)); put(R, 0.215 - 0.01 * up, -0.245 + 0.045 * up - 0.030 * fl + i, -0.455 + 0.05 * fl, -0.34, 0.30 - 0.2 * up, -0.92, 0.30, -0.90, -0.35); put(L, -0.125 + 0.105 * up, -0.262 + 0.055 * up - 0.034 * fl - i, -0.50 - 0.08 * up + 0.05 * fl, 0.42, 0.34 - 0.2 * up, -0.84, -0.28, -0.90, -0.33);
    shape(R, 'R', 'wait', 0.10 * sin(t * 1.3) * 0.4 - 0.22 * fl - 0.12 * up, dt); shape(L, 'L', 'wait', 0.10 * sin(t * 1.3 + 1) * 0.4 - 0.22 * fl - 0.12 * up, dt); R.f = L.f = seg(t, 0.36, 0.46) * (1 - seg(t, 4.58, 4.72));
    if (S.was < 0.41 && t >= 0.41) fx.jolt(0.6); if (S.was < 0.86 && t >= 0.86) fx.jolt(1.0); if (S.was < 2.72 && t >= 2.72) fx.jolt(1.6); if (S.was < 4.67 && t >= 4.67) fx.jolt(1.3);
  }
  /** In VIOLENCE. t: seconds since she began to pull, back: since she was called home (-1: not yet). */
  function seraphFly(t, back, dt, cur, fx) {
    const T = FLY.home, out = seg(t, 0.10, 0.42), over = hump(t, 0.34, 0.10), b = back < 0 ? 0 : seg(back, 0.10, 0.40), k = out * (1 - b), hop = back < 0 ? 0 : hump(back, 0.12, 0.09), drop = back < 0 ? 0 : dip(back - 0.38, 0.055), bob = sin(t * 8.2) * k, tug = hump(t, 0.07, 0.05) * (1 - out);
    G.k = 1; pose(B.at.x + 0.070 * k + 0.020 * over + 0.003 * sin(t * 2.3) * k, B.at.y + 0.012 * k + 0.030 * over + 0.045 * hop + 0.007 * bob - drop + 0.012 * tug, B.at.z - 0.27 * k + 0.014 * tug + S.kick * 0.045 * k + 0.25 * drop, -0.10 * k + 0.05 * sin(t * 1.9) * k + 0.18 * over, 0.10 * k, (0.05 + 0.05 * S.kick) * k - 0.9 * drop + 0.05 * tug);
    X.on = true; X.up = 0.12 + 0.42 * k + 0.13 * bob + 0.25 * over; X.lo = 0.12 + 0.78 * k - 0.15 * bob; X.lid = 1; X.pupil = 0.16; X.flap = bob;
    const w = seg(t, 0.12, 0.28) * (1 - (back < 0 ? 0 : seg(back, 0.32, 0.41))), R = H.R, L = H.L, sw = sin(t * 1.4) * 0.006, call = back < 0 ? 0 : seg(back, 0.02, 0.26), p = S.kick; R.w = w; L.w = seg(t, 0.10, 0.38) * (1 - (back < 0 ? 0 : seg(back, 0.26, 0.42))); R.f = seg(t, 0.10, 0.22) * (1 - (back < 0 ? 0 : seg(back, 0.32, 0.46))); L.f = R.f;
    put(R, 0.120 + sw + 0.085 * call, -0.262 + 0.4 * sw + 0.02 * call, -0.455 - 0.012 * p - 0.025 * call, -0.12, 0.60 - 0.45 * call, -0.78, 0.05 + 0.2 * call, 0.62 - 1.45 * call, 0.62 - 0.9 * call); put(L, -0.12 + 0.10 * call, -0.385 + 0.155 * call, -0.44 - 0.10 * call, 0.42, 0.30, -0.86, -0.28, -0.90, -0.33);
    shape(R, 'R', call > 0.5 ? 'wait' : 'lead', call > 0.5 ? 0 : 0.16 * p, dt, 22); shape(L, 'L', 'wait', 0, dt);
  }
  /** She loads herself; the hands wait under her. k: 0..1 of the reload. */
  function seraphLoad(k, T, dt, cur, fx) {
    const t = k * T, a = min(0.14, 0.24 / T), o = seg(k, 0.02, 0.02 + a), b = seg(k, 0.86, 0.95), up = o * (1 - b), d = (k - 0.945) * T, drop = d > 0 ? dip(d, 0.045) : 0, bob = sin(t * 7.6) * up;
    G.k = 1; pose(B.at.x - 0.015 * up, B.at.y + 0.066 * up + 0.006 * bob + 0.03 * hump(k, 0.84, 0.03) - drop, B.at.z - 0.05 * up + 0.2 * drop, 0.05 * sin(t * 2.1) * up, 0.05 * up, 0.03 * up - 0.8 * drop); X.on = true; X.up = 0.10 + 0.72 * up + 0.15 * bob; X.lo = -1; X.lid = 0.9; X.pupil = -1; X.flap = bob;
    const w = seg(k, 0.03, 0.03 + a * 0.6) * (1 - seg(k, 0.885, 0.945)), rise = seg(k, 0.74, 0.88), R = H.R, L = H.L; R.w = L.w = w; R.f = L.f = seg(k, 0.02, 0.10) * (1 - seg(k, 0.90, 0.98)); put(R, 0.262 - 0.054 * rise, -0.310 + 0.092 * rise + 0.004 * sin(t * 2), -0.455, -0.34, 0.26, -0.92, 0.30, -0.90, -0.35); put(L, -0.118 + 0.128 * rise, -0.325 + 0.095 * rise + 0.004 * sin(t * 2 + 1), -0.48 - 0.08 * rise, 0.42, 0.30, -0.86, -0.28, -0.90, -0.33); shape(R, 'R', 'wait', -0.10 * rise, dt); shape(L, 'L', 'wait', -0.10 * rise, dt);
  }

  // ---- "A Standing Ovation" --------------------------------------------------------------------------------------------------------------
  /** A hand over the keys of its flank: z the key under its middle finger, lift how high. The finger tips are looked up where they really are (tips), and the keys go down under them. */
  const REACH = { x: 0.2300, y: 0.0930, key: 0.0362, over: 0.0085 };
  function over(cur, h, s, z, lift, away = 0, yaw = 0.01) { const sg = s === 'L' ? -1 : 1, c = cos(yaw), n = sin(yaw); onGun(cur, h, sg * (0.0186 + (REACH.x - 0.0186) * c + 0.05 * away), REACH.y + lift, z - 0.012 + (REACH.x - 0.0186) * n, v2.set(-sg * c, -0.12, -n), v3.set(-sg * 0.12 * c, 0.99, -0.12 * n)); }
  const PV = new Float32Array(10);
  function fingersDown(dt) { for (let i = 0; i < 10; i++) { const want = PV[i], to = want > S.press[i] ? 42 : 13; S.press[i] += (want - S.press[i]) * (1 - exp(-to * dt)); PV[i] = max(0, want - dt * 7); } }
  const five = [0, 0, 0, 0, 0], bent = new Float32Array(10);
  /** Each finger is bent until its tip is where it belongs: on the key when it plays, a little over it when not. Read off last frame's bones, so it holds for every pair of hands. */
  function curl(s, h, lift) { const o = s === 'L' ? 5 : 0; for (let i = 0; i < 5; i++) { const T = S.tip?.[s + i]; if (i && T) { const want = REACH.key + REACH.over * (1 - S.press[i + o]) - 0.0021 * S.press[i + o] + lift, k = h.w > 0.98 ? 0.42 : 0; bent[i + o] = cl(bent[i + o] + cl((T.y - want) / 0.10, -0.12, 0.12) * k, -0.35, 0.8); } five[i] = i ? bent[i + o] : 0.10 * S.press[o]; } return five; }
  function tips(cur) {      // where the ends of the fingers are, along the row of keys
    const D = arms._dbg?.bones; if (!D) return; const r = cur.pivot.children[0]; for (const s of ['R', 'L']) for (let i = 0; i < 5; i++) { const n = FINGERS[i], a = D[`${s}_${n}2`], b = D[`${s}_${n}3`], o = X.keys[i + (s === 'L' ? 5 : 0)]; if (!a || !b) continue; a.getWorldPosition(v); b.getWorldPosition(u); w3.copy(u).sub(v).multiplyScalar(0.85).add(u); r.worldToLocal(w3); o.x = w3.z; o.y = S.press[i + (s === 'L' ? 5 : 0)] * (H[s].w > 0.5 ? 1 : 0); S.tip ??= {}; (S.tip[s + i] ??= new V3()).copy(w3); }
  }
  const strike = (fx, i, k) => { PV[i] = k; S.note++; X.note = S.note; fx.jolt(0.35 + 0.25 * k); };
  const PIANO = [[0, 0, 0, 0, 0, 0, 0], [0.55, -0.150, 0.022, 0.02, 0.30, 0.86, 0.10], [1.50, -0.160, 0.030, 0.04, 0.26, 0.94, 0.12], [2.55, -0.150, 0.028, 0.05, 0.30, 0.90, 0.10], [2.80, -0.150, 0.030, 0.05, 0.22, 0.82, 0.10], [4.30, -0.170, 0.036, 0.09, 0.16, 0.70, 0.08], [4.95, -0.10, 0.004, 0.04, 0.12, 0.40, 0.05], [5.55, 0, 0, 0, 0, 0, 0]], HAND = [[0.88, -0.150, 0.012], [0.98, -0.140, 0], [1.42, -0.040, 0], [1.52, -0.050, 0.022], [1.60, -0.092, 0.004], [2.02, -0.078, 0.004], [2.40, -0.060, 0.004], [2.52, -0.066, 0.046], [2.62, -0.076, 0], [3.30, -0.076, 0], [3.55, -0.074, 0.020]];
  function ovationLook(t, dt, cur, fx) {
    track(PIANO, t, row); G.tilt = 0.17 * seg(t, 0.1, 0.8) * (1 - seg(t, 2.6, 3.3)); const hit = hump(t, LAST + 0.05, 0.06); G.k = 1; pose(B.at.x + row[0], B.at.y + row[1] - 0.014 * hit, B.at.z + row[2], row[3], row[4], row[5] - 0.05 * hit);
    X.on = true; X.act = seg(t, 0.55, 0.95) * (1 - seg(t, 4.9, 5.4)); X.rate = t > 1.0 && t < LAST ? 2.6 + 1.1 * seg(t, 1.5, 2.4) : 0.7; X.hang = seg(t, LAST, LAST + 0.16) * (1 - seg(t, 4.55, 5.05)); X.crowd = 0; X.late = arc(t, 4.55, 5.75); X.lateGap = 1 - hump(t, 5.10, 0.055); X.play = seg(t, 0.4, 0.6) * (1 - seg(t, 5.2, 5.5));
    if (t > 0.98 && t < 1.42) { PV[7] = 1; PV[6] = 0.85; if (floor((t - 0.98) / 0.032) !== floor((S.was - 0.98) / 0.032)) { S.note++; X.note = S.note; } } for (const [a, i, k] of TUNE) if (S.was < a && t >= a) strike(fx, 5 + i, k); if (t > LAST && t < 3.25) { for (let i = 5; i < 10; i++) PV[i] = 1; if (S.was < LAST) { S.note++; X.note = S.note; fx.jolt(1.6); } } if (S.was < 5.10 && t >= 5.10) fx.jolt(0.5);
    const L = H.L; H.R.w = H.R.f = 0; track(HAND, t, row); const off = seg(t, 0.30, 0.52), w = seg(t, 0.36, 0.86) * (1 - seg(t, 3.62, 4.25)); L.w = w; L.f = off * (1 - seg(t, 3.85, 4.30)); over(cur, L, 'L', row[0], row[1] + 0.030 * arc(t, 0.36, 0.90) + 0.035 * arc(t, 3.55, 4.25) - 0.004 * S.press[7], 0.7 * (arc(t, 0.36, 0.90) + arc(t, 3.55, 4.25))); shape(L, 'L', 'keys', curl('L', L, row[1]), dt, 60);
  }
  /** In VIOLENCE: she floats under the sight and is played with both hands. Every shot is a key under a finger. */
  const FLYO = [2, 7, 1, 8, 3, 6, 2, 9, 4, 7, 1, 6];
  function ovationFly(t, back, dt, cur, fx) {
    const out = seg(t, 0.05, 0.42), b = back < 0 ? 0 : seg(back, 0.10, 0.42), k = out * (1 - b), drop = back < 0 ? 0 : dip(back - 0.40, 0.045), hop = back < 0 ? 0 : hump(back, 0.14, 0.09), bob = sin(t * 2.6) * k;
    G.k = 1; pose(B.at.x + 0.010 * k, B.at.y - 0.110 * k + 0.004 * bob + 0.03 * hop - drop, B.at.z - 0.19 * k + 0.030 * S.kick * k, 0.012 * bob, -0.02 * k, (-0.095 + 0.03 * S.kick) * k - 0.8 * drop); X.on = true; X.act = k; X.rate = 2.2; X.hang = 0; X.crowd = k; X.late = 0; X.play = k; X.lift = k;
    if (S.shotNow && k > 0.6) { const i = FLYO[S.fnd = (S.fnd + 1) % FLYO.length]; PV[i] = 1; S.note++; X.note = S.note; }
    const w = seg(t, 0.12, 0.38) * (1 - (back < 0 ? 0 : seg(back, 0.24, 0.42)));
    for (const s of ['R', 'L']) { const h = H[s], o = s === 'L' ? 5 : 0, wander = 0.022 * sin(t * (s === 'L' ? 1.7 : 1.3) + o); h.w = w; h.f = seg(t, 0.08, 0.22) * (1 - (back < 0 ? 0 : seg(back, 0.30, 0.46))); over(cur, h, s, (s === 'L' ? -0.085 : -0.060) + wander, 0.012 * arc(t, 0.10, 0.44) - 0.003 * S.press[o + 2] + 0.004 * (1 - max(S.press[o + 1], S.press[o + 2], S.press[o + 3])), arc(t, 0.12, 0.40) + arc(back, 0.22, 0.44), 0.62); shape(h, s, 'keys', curl(s, h, 0), dt, 60); }
  }
  /** Three knocks on the case and the prompter comes; when he has pushed the new one up, the palm sends it home. MP: the middle of the magazine. */
  function ovationLoad(k, T, dt, cur, fx) {
    const L = H.L, w = seg(k, 0.01, 0.05) * (1 - seg(k, 0.88, 0.985)), kn = hump(k, 0.075, 0.012) + hump(k, 0.115, 0.012) + hump(k, 0.160, 0.014), go = seg(k, 0.17, 0.34), palm = seg(k, 0.60, 0.735), sl = seg(k, 0.745, 0.80) * (1 - seg(k, 0.83, 0.90)); G.k = 0; X.on = false; H.R.w = H.R.f = 0; L.w = w; L.f = seg(k, 0.01, 0.05) * (1 - seg(k, 0.92, 0.995));
    // knuckles on the flank, then out of the way, then the flat of the hand under the magazine
    const a = 1 - go; onGun(cur, L, -0.150 - 0.05 * go * (1 - palm) - 0.10 * seg(k, 0.85, 0.93) + 0.018 * kn * a + 0.105 * palm, 0.055 - 0.165 * go - 0.150 * palm + 0.056 * sl, -0.200 + 0.02 * go + 0.135 * palm, v2.set(0.90 * a + 0.55 * go, -0.05 * a + 0.30 * go, -0.42 * a - 0.75 * go), v3.set(-0.40 * a - 0.10 * go, 0.30 * a - 0.95 * go, -0.85 * a - 0.20 * go)); shape(L, 'L', go > 0.5 ? 'lead' : 'rap', 0, dt, 26);
    for (const [c, j] of [[0.075, 0.5], [0.115, 0.5], [0.160, 0.8], [0.795, 1.2]]) if (S.kwas < c && k >= c) { fx.jolt(j); fx.pulse(0.002, c > 0.5 ? 0.05 : 0, c > 0.5 ? 0 : 0.012); } S.kwas = k;
  }
  const v2 = new V3(), v3 = new V3();

  // ---- the plain gun: thrown once round, and caught ---------------------------------------------------------------------------------------
  const FLIP = [[0.30, 0, 0.020, 0, 0, 0, 0], [0.48, -0.06, 0.190, -0.12, 1.9, 0.75, 0], [0.70, -0.08, 0.200, -0.14, 5.0, 0.75, 0], [0.92, 0, 0, 0, TAU, 0, 0]];
  function plainLook(t, dt, cur, fx) {
    const w = seg(t, 0.30, 0.36) * (1 - seg(t, 0.86, 0.94)), drop = dip(t - 0.92, 0.055); if (t > 1.7) { G.k = 0; H.R.w = H.L.w = H.R.f = H.L.f = 0; return; } track(FLIP, t, row); G.k = 1; const g0 = -0.035 * hump(t, 0.17, 0.08); pose(B.at.x + (t < 0.30 ? 0 : row[0]), B.at.y + (t < 0.30 ? g0 + 0.020 * seg(t, 0.22, 0.30) : row[1]) - drop, B.at.z + (t < 0.30 ? 0 : row[2]) + 0.2 * drop, t < 0.30 ? 0 : row[3], t < 0.30 ? 0 : row[4], (t < 0.30 ? 0.10 * hump(t, 0.17, 0.08) : 0) - 0.9 * drop);
    const up = seg(t, 0.62, 0.88), R = H.R, L = H.L; R.w = L.w = w; R.f = L.f = seg(t, 0.27, 0.36) * (1 - seg(t, 0.85, 0.97)); put(R, 0.225 - 0.02 * up, -0.292 + 0.087 * up, -0.455, -0.30, 0.25, -0.92, 0.45, -0.85, -0.3); put(L, -0.075 + 0.075 * up, -0.318 + 0.103 * up, -0.56, 0.42, 0.25, -0.86, -0.28, -0.90, -0.33); shape(R, 'R', 'wait', -0.1 * up, dt, 24); shape(L, 'L', 'wait', -0.1 * up, dt, 24); if (S.was < 0.92 && t >= 0.92) fx.jolt(0.8);
  }

  const SCORES = { 'victoria.x': { look: seraphLook, fly: seraphFly, load: seraphLoad, c: [0, 0.070, 0] }, 'victoria.y': { look: ovationLook, fly: ovationFly, load: ovationLoad, c: [0, 0.050, -0.040] }, victoria: { look: plainLook, c: [0, 0.040, -0.120] } };
  function settle(cur) { for (const s of ['R', 'L']) { const o = cur?.armSockets?.[s], h = o?.userData.home; H[s].w = H[s].f = 0; if (h) { o.position.copy(h.p); o.quaternion.copy(h.q); o.userData.fq = h.fq; } } S.live = false; X.on = false; X.hang = X.late = X.play = 0; }
  const copyF = (a, b) => { for (const f of FINGERS) for (let j = 0; j < 3; j++) a[f][j].copy(b[f][j]); };
  return {
    X, S, H, SCORES, has: (id, what) => !!SCORES[id]?.[what], get flying() { return S.fly.on; }, get live() { return S.live; },
    /** VIOLENCE has begun: the next flight starts with the tug. */ loose() { S.tug = true; },
    land() { const f = S.fly; f.on = false; f.back = -1; },
    /** key: the score, o: { look: second of the look or -1, load: 0..1 or -1, T: seconds the reload takes, shot: seconds since the last one, w: how much of the look is left (it is being cut), fx } */
    update(cur, g, dt, key, o) {
      if (cur !== S.cur) { if (S.cur) settle(S.cur); S.cur = cur; S.name = null; this.land(); S.cut = 9; S.come = 0; } S.come += dt; const P = SCORES[key]; if (!P || !cur.armSockets) { if (S.live) settle(cur); S.name = null; return; }
      const f = S.fly; if (o.look >= 0 || o.load >= 0 && P.load || !(o.rage > 0) && f.back < 0) this.land();
      else if (P.fly) { const c = flight(o.rage, f.on, f.back); if (c === 'out') { f.on = true; f.back = -1; f.t = S.come < 0.5 ? 1 : S.tug ? 0 : 0.06; S.tug = false; } else if (c === 'home') f.back = 0; else if (c === 'turn') { f.back = -1; f.t = max(f.t, 0.42); S.cut = 0; snap(); } }   // drawn while VIOLENCE goes on she is loose already
      S.shotNow = o.shot < S.lastShot; S.lastShot = o.shot; if (S.shotNow) S.kick = 1; S.kick *= exp(-14 * dt);
      const name = o.load >= 0 && P.load ? 'load' : o.look >= 0 && P.look ? 'look' : f.on ? 'fly' : null; if (name !== S.name) { if (S.live) { S.cut = 0; snap(); } S.was = -1; S.kwas = -1; S.name = name; if (name !== 'look') S.t = 0; PV.fill(0); }
      if (!name && S.cut > CUT) { if (S.live) settle(cur); return; } if (!S.live) for (const s of ['R', 'L']) { const u2 = cur.armSockets[s]; if (u2) copyF(H[s].fq, home(u2).fq); }
      S.live = true; g.updateWorldMatrix(true, true); const r = cur.pivot.children[0]; B.p.copy(g.position); B.q.copy(g.quaternion); B.at.copy(r.localToWorld(v.fromArray(P.c))); G.at.copy(B.at).sub(B.p).applyQuaternion(q.copy(B.q).invert()); G.k = 0; G.tilt = 0; X.on = false; X.lift = 0; H.R.w = H.L.w = 0; H.R.f = H.L.f = 0;
      const aim = () => { if (!G.k) return; g.quaternion.setFromEuler(G.r).multiply(B.q); if (G.tilt) g.quaternion.premultiply(q.setFromAxisAngle(XX, G.tilt)); g.position.copy(G.c).sub(u.copy(G.at).applyQuaternion(g.quaternion)); g.updateWorldMatrix(true, true); };
      const run = () => { if (name === 'look') P.look(o.look, dt, cur, o.fx); else if (name === 'load') P.load(o.load, o.T, dt, cur, o.fx); else if (name === 'fly') { P.fly(f.t, f.back, dt, cur, o.fx); const c = 0.30 * (1 - ez(min(1, S.come / 0.32))); if (c > 0) for (const s of ['R', 'L']) if (!H[s].lies) H[s].p.y -= c; } }; fingersDown(dt); run(); aim(); relay(cur);
      if (name === 'look') S.was = o.look; if (name === 'fly') { f.t += dt; if (f.back >= 0) { f.back += dt; if (f.back > FLY.home + 0.25) this.land(); } }
      const e = S.cut < CUT ? ez((S.cut += dt) / CUT) : 1; if (e < 1) { g.position.lerpVectors(S0.gp, g.position, e); g.quaternion.slerpQuaternions(S0.gq, q.copy(g.quaternion), e); g.updateWorldMatrix(true, true); } F.gp.copy(g.position); F.gq.copy(g.quaternion);
      for (const s of ['R', 'L']) {
        const sock = cur.armSockets[s]; if (!sock || sock.userData.ghost) continue; const h = H[s], hm = home(sock), Z = F[s], W = S0[s]; M.multiplyMatrices(sock.parent.matrixWorld, M2.compose(hm.p, hm.q, one)).decompose(Z.p, Z.q, sc); Z.p.lerp(h.p, h.w); Z.q.slerp(h.q, h.w); for (const n of FINGERS) for (let j = 0; j < 3; j++) { const a = Z.fq[n][j].copy(hm.fq[n][j]); a.slerp(h.fq[n][j], h.f); if (e < 1) a.slerpQuaternions(W.fq[n][j], q.copy(a), e); hm.own[n][j].copy(a); }
        if (e < 1) { Z.p.lerpVectors(W.p, Z.p, e); Z.q.slerpQuaternions(W.q, q.copy(Z.q), e); }
        M.compose(Z.p, Z.q, one); M2.copy(sock.parent.matrixWorld).invert().multiply(M).decompose(sock.position, sock.quaternion, sc); sock.userData.fq = hm.own;
      }
    },
    /** After the arms: where the finger tips have come to. */ after(cur) { if (S.live && X.play > 0) tips(cur); else if (X.keys[0].y || X.keys[7].y) for (const k of X.keys) k.y = 0; },
    stop() { if (S.live && S.cur) settle(S.cur); this.land(); S.name = null; S.cut = 9; },
  };
  function snap() { S0.gp.copy(F.gp); S0.gq.copy(F.gq); for (const s of ['R', 'L']) { S0[s].p.copy(F[s].p); S0[s].q.copy(F[s].q); copyF(S0[s].fq, F[s].fq); } }
  /** The hands that lie on the gun are placed again, now that it stands where it should. */
  function relay(cur) { for (const s of ['R', 'L']) { const h = H[s]; if (h.w > 0 && h.lies) onGun(cur, h, h.gx, h.gy, h.gz, h.gf, h.gb); } }
}
