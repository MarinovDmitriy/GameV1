// The gun is let go of. Three things may take VICTORIA out of the hands, and all three are played here: the look at her (V), the flight for as long as VIOLENCE lasts, and her way of loading.
//   score    a score (SCORES) says where the gun is and where the hands are, in the space of the eye, second by second; it changes nothing but what is seen;
//   hands    a hand is either on the gun (w = 0: the grip it always had) or somewhere of its own (w = 1). Between the two it travels, it is never pulled along;
//   cut      a shot, a reload, a swap: whatever was going on is left within CUT seconds, from the very place it had come to. Nothing jumps.
// Called once a frame after everything else has moved the gun, before the arms are solved. No allocation per frame.
import * as THREE from 'three';
import { basis, fingerQuats, FINGERS } from './vmArms.js';
import { CUT, FLY, flight } from './actTimes.js';
import { makeAirLid } from './vmAirLid.js';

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
  sign: ['seal', { thumb: [0, 0, 0], point: [-0.03, 0.04, 0.03], middle: [0.05, 0.10, 0.06], ring: [0.2, 0.3, 0.1], pink: [0.08, 0.16, 0.06] }],      // two fingers out, the rest shut
  keys: ['open', { thumb: [0.10, 0.16, 0.05], point: [0.05, 0.40, 0.24], middle: [0.05, 0.42, 0.26], ring: [0.05, 0.40, 0.24], pink: [0.05, 0.34, 0.20] }],
  rap: ['fist', { thumb: [0, 0, 0], point: [0.02, 0.05, 0], middle: [0.02, 0.05, 0], ring: [0.05, 0.08, 0], pink: [0.05, 0.08, 0] }],
};
const NOTE = [0, 1, 2, 3, 4], KEY0 = -0.1405, STEP = 0.00755;
/** What the left hand plays while she is looked at: [second, finger, how hard]. The run before it is played by dragging. */
const TUNE = [[1.62, 4, 0.8], [1.74, 3, 0.7], [1.86, 2, 0.8], [1.98, 1, 0.9], [2.10, 3, 0.7], [2.19, 1, 0.8], [2.28, 4, 0.7], [2.37, 2, 0.9]], LAST = 2.64;

export function makeStage(root, arms) {
  const rift = makeAirLid(root);
  const hand = () => ({ w: 0, p: new V3(), q: new Q4(), fq: fingerQuats('open', {}, 'R'), f: 1, lies: false, gx: 0, gy: 0, gz: 0, gf: new V3(), gb: new V3() }), H = { R: hand(), L: hand() }, F = { gp: new V3(), gq: new Q4(), R: { p: new V3(), q: new Q4(), fq: fingerQuats('open', {}, 'R') }, L: { p: new V3(), q: new Q4(), fq: fingerQuats('open', {}, 'L') } }, S0 = { gp: new V3(), gq: new Q4(), R: { p: new V3(), q: new Q4(), fq: fingerQuats('open', {}, 'R') }, L: { p: new V3(), q: new Q4(), fq: fingerQuats('open', {}, 'L') } };
  const G = { k: 0, tilt: 0, c: new V3(), r: new THREE.Euler(0, 0, 0, 'ZYX'), at: new V3() }, B = { p: new V3(), q: new Q4(), at: new V3() };      // where the gun is wanted: k how much, c the place of its middle, r how it is turned; B: where the hands would have it
  const S = { cur: null, name: null, t: 0, cut: 9, live: false, come: 9, tug: false, fly: { on: false, t: 0, back: -1 }, note: 0, press: new Float32Array(10), lastShot: -9, kick: 0, fnd: 0, hit: 0 };
  const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), M3 = new THREE.Matrix4(), v = new V3(), u = new V3(), w3 = new V3(), q = new Q4(), q2 = new Q4(), one = new V3(1, 1, 1), sc = new V3(), row = new Float64Array(8), scratch = { thumb: [0, 0, 0], point: [0, 0, 0], middle: [0, 0, 0], ring: [0, 0, 0], pink: [0, 0, 0] };
  /** What the creature on the gun is told: see drive() of vmSeraph.js and vmOvation.js. */
  const X = { on: false, up: 0, lo: 0, lid: 1, pupil: 0.4, flap: 0, beat: 0, beat2: 0, air: 0, act: 0, rate: 1, hang: 0, crowd: 0, late: 0, play: 0, keys: Array.from({ length: 10 }, () => new THREE.Vector2(9, 0)) };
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
  /** She is never held. Where she hangs: right of the hand that calls her, late behind it, with a weight of her own. e: how stirred she is (0 resting, 1 VIOLENCE). */
  const AIR = { x: new V3(), v: new V3(), at: new V3(), on: false };
  function hang(dt, e, dx = 0, dy = 0, dz = 0, rz = 0, ry = 0, rx = 0) {
    const t = S.air = (S.air ?? 0) + dt, n = max(1, Math.ceil(dt / 0.012)), h = dt / n; u.set(B.at.x + 0.010, B.at.y + 0.030 + 0.004 * sin(t * 1.45), B.at.z + 0.045); if (!AIR.on || AIR.at.distanceTo(u) > 0.5) { AIR.on = true; AIR.x.copy(u); AIR.v.set(0, 0, 0); } AIR.at.copy(u);
    for (let i = 0; i < n; i++) { AIR.v.addScaledVector(w3.copy(u).sub(AIR.x), 130 * h).multiplyScalar(exp(-13 * h)); AIR.x.addScaledVector(AIR.v, h); } w3.copy(AIR.x).sub(u); if (w3.length() > 0.06) AIR.x.copy(u).add(w3.setLength(0.06));
    const k = S.kick; G.k = 1; pose(AIR.x.x + dx + 0.002 * sin(t * 0.9), AIR.x.y + dy + e * 0.006 * sin(t * 8.2), AIR.x.z + dz, -0.05 + rz + 0.025 * sin(t * 0.8) - 1.6 * AIR.v.x * 0.12, 0.05 + ry + 0.02 * sin(t * 0.63 + 1), rx + 0.020 * sin(t * 1.45 + 0.8) + 0.10 * AIR.v.y); return t;
  }
  /** The hand that calls: two fingers out. It does not move when she fires. The other one hangs. */
  function sign(dt, t, x = 0, y = 0, z = 0, fx = 0, fy = 0, fz = 0) { const L = H.L, R = H.R; L.w = L.f = R.w = R.f = 1; put(L, -0.088 + x + 0.0015 * sin(t * 1.1), -0.205 + y + 0.0025 * sin(t * 1.45 + 0.5), -0.430 + z, 0.42 + fx, 0.62 + fy, -0.66 + fz, -0.62, 0.62, 0.48); put(R, 0.30, -0.52, -0.30, 0.0, -0.2, -0.98, 0.6, 0.75, -0.2); shape(L, 'L', 'sign', 0, dt); shape(R, 'R', 'wait', 0.25, dt); }
  /** left: seconds of the flight she has in her (ascent.js). A stroke is quick down and slow up, the gun rises on it, the lower pairs come after the upper one; in the last second she tires and beats out of time. Then she streams behind the fall and shuts her face for a moment. */
  function seraphHold(dt, left) {
    const up = left > 0, e = S.up = (S.up ?? 0) + ((up ? 1 : 0) - (S.up ?? 0)) * (1 - exp(-7 * dt)), tired = up ? seg(1.1 - left, 0, 0.9) : 0; if (up) { S.fell = 0; S.beat = (S.beat ?? 0) + dt * (6.6 + 5.5 * tired); } else S.fell = min(9, (S.fell ?? 9) + dt);
    const p = S.beat ?? 0, wing = (a) => sin(a + 0.55 * sin(a)), a = wing(p), b = wing(p - 0.75), limp = tired * 0.16 * sin(p * 2.7 + 1), fall = S.fell < 0.9 ? 1 - seg(S.fell, 0.42, 0.56) : 0, shut = S.fell < 0.95 ? hump(S.fell, 0.66, 0.20) : 0, shake = tired * 0.0022 * sin(p * 9.1);
    const t = hang(dt, 0.3 * e, shake, -0.013 * a * e - 0.010 * fall * (1 - e), 0, 0.03 * b * e); sign(dt, t, 0, 0.012 * e - S.low, 0); X.on = e > 0.02 || S.fell < 0.95; X.beat = a * e * (1 - 0.25 * tired); X.beat2 = b * e; X.air = e; if (!X.on) return;
    X.up = max(0.26 + 0.62 * e + 0.12 * a * e + limp * e, up ? 0 : 1.12 * fall) * (1 - shut); X.lo = max(0.14 + 0.66 * e + 0.12 * b * e - limp * e, up ? 0 : 0.80 * fall) * (1 - 0.8 * shut); X.lid = (0.85 + 0.2 * e + 0.2 * fall) * (1 - 0.95 * shut); X.pupil = up ? -1 : fall > 0.5 ? 0.05 : -1;
  }
  /** In VIOLENCE she only spreads and trembles. */
  function seraphFly(t, back, dt) { const e = seg(t, 0.04, 0.34) * (1 - (back < 0 ? 0 : seg(back, 0.05, 0.40))), T = hang(dt, e, 0.012 * e, 0.012 * e, -0.030 * e), bob = sin(T * 8.2) * e; sign(dt, T, 0, 0.010 * e, -0.015 * e); X.on = true; X.up = 0.12 + 0.42 * e + 0.13 * bob; X.lo = 0.12 + 0.70 * e - 0.15 * bob; X.lid = 1; X.pupil = 0.16; X.flap = bob; }
  /** Two fingers draw a line through the air, the line is an eyelid, and she crawls out of it. t: 0..1. */
  function seraphDraw(k, T, dt, cur, fx) {
    const t = k * T, sw = seg(k, 0.10, 0.40), out = seg(k, 0.40, 0.76), home = seg(k, 0.60, 0.94), bx = B.at.x + 0.010, by = B.at.y + 0.030 + S.low, bz = B.at.z + 0.045, crawl = out + 0.035 * sin(k * 58) * out * (1 - out) * 2;
    rift.set(k < 0.10 || k > 0.92 ? -1 : -1.05 + 2.5 * seg(k, 0.11, 0.42), seg(k, 0.26, 0.50) * (1 - seg(k, 0.72, 0.90)), dt); S.size = max(0.02, 0.26 * seg(k, 0.36, 0.44) + 0.74 * seg(k, 0.46, 0.80));
    G.k = 1; pose(0.085 + (bx - 0.085) * home, (k < 0.37 ? -3 : 0) - 0.050 + (by + 0.050) * home + 0.018 * arc(k, 0.62, 0.96), -0.80 + (bz + 0.80) * crawl, -0.05 + 0.55 * (1 - home) * sin(k * 21) * out, 0.05 + 0.22 * (1 - home), 0.30 * (1 - home) - 0.20 * hump(k, 0.70, 0.07)); AIR.on = false; S.air ??= 0;
    X.on = true; X.lid = k < 0.50 ? 0.04 : 1.12 - 0.2 * home; X.pupil = 0.95 - 0.6 * seg(k, 0.60, 0.85); X.up = 0.05 + 0.95 * seg(k, 0.66, 0.80) * (1 - seg(k, 0.84, 1)) ; X.lo = 0.04 + 0.90 * seg(k, 0.68, 0.82) * (1 - seg(k, 0.84, 1)); X.you = true;
    const b = seg(k, 0.50, 0.86), tr = 0.0025 * sin(t * 60) * hump(k, 0.52, 0.09); sign(dt, t); put(H.L, mix(-0.420 + 0.055 * seg(k, 0, 0.1) + 0.335 * sw, -0.088, b) + tr, mix(-0.105 + 0.022 * sin(PI * sw), -0.205, b) - 0.05 * (1 - seg(k, 0, 0.10)), mix(-0.440, -0.430, b), mix(0.86, 0.42, b), mix(0.22, 0.62, b), mix(-0.46, -0.66, b), mix(-0.26, -0.62, b), mix(0.92, 0.62, b), mix(0.10, 0.48, b)); if (k < 0.02) shape(H.L, 'L', 'sign');
    if (S.was < 0.52 && k >= 0.52) fx.jolt(0.8); if (S.was < 0.72 && k >= 0.72) fx.jolt(1.4); S.was = k;
  }
  const mix = (a, b, k) => a + (b - a) * k;
  /** Round you, a long look into the face, and the beak at your temple, until two fingers move it away. t: seconds. */
  const ROUND = [[0.30, 0, 0, 0, 0, 0, 0], [0.62, 0.20, 0.06, 0.02, -0.35, -1.0, 0.05], [0.92, 0.36, 0.04, 0.26, -0.30, -2.6, 0], [1.22, 0.05, 0.02, 0.86, 0, -4.4, 0], [1.52, -0.62, 0.04, 0.34, 0.25, -5.9, 0], [1.86, -0.36, 0.055, -0.10, 0.45, -5.75, 0.25], [2.20, -0.150, 0.030, 0.015, 0.654, -5.478, 0.471], [2.75, -0.140, 0.036, 0.055, 0.70, -5.46, 0.48], [3.15, -0.150, 0.028, 0.050, 0.50, -5.46, 0.45], [3.50, -0.34, 0.06, -0.06, 0.20, -4.3, 0.12], [3.85, -0.430, 0.075, 0.060, 0.02, -2.72, 0.02], [4.12, -0.418, 0.070, 0.085, 0.00, -2.66, 0.02], [4.42, -0.412, 0.070, 0.092, 0.02, -2.65, 0.03], [4.66, -0.44, 0.075, 0.03, 0.10, -3.6, 0.05], [4.95, -0.26, 0.07, -0.12, 0.22, -5.2, 0.05], [5.45, 0, 0, 0, 0, -TAU, 0]];
  function seraphLook(t, dt, cur, fx) {
    track(ROUND, t, row); const face_ = seg(t, 1.95, 2.25) * (1 - seg(t, 3.15, 3.45)), gun = seg(t, 3.55, 3.95) * (1 - seg(t, 4.50, 4.66)), sway = sin(t * 1.45) * 0.004, go = seg(t, 0.28, 0.40) * (1 - seg(t, 1.60, 2.0)) + seg(t, 4.52, 4.70) * (1 - seg(t, 5.0, 5.4)), bob = sin(t * 8.6) * go;
    G.k = 1; AIR.on = false; pose(B.at.x + 0.010 + row[0] + 0.0012 * gun * sin(t * 33), B.at.y + 0.030 + row[1] + sway + 0.008 * bob, B.at.z + 0.045 + row[2], -0.05 * (1 - face_) + row[3] + 0.09 * face_ * sin((t - 2.2) * 2.4), 0.05 + row[4], row[5]);
    X.on = true; X.you = true; X.up = 0.10 + 0.75 * go + 0.22 * face_ + 0.16 * bob; X.lo = 0.10 + 0.55 * go + 0.55 * face_ - 0.14 * bob; X.lid = 0.85 + 0.30 * face_ - 0.95 * hump(t, 2.86, 0.075) - 0.35 * gun + 0.3 * hump(t, 4.58, 0.08); X.pupil = 0.75 - 0.62 * seg(t, 2.25, 2.80) + 0.35 * hump(t, 2.95, 0.10) + 0.4 * seg(t, 4.5, 4.7);
    // the hand sinks when she comes near, then comes up from below and moves the beak away, without haste
    const low = seg(t, 1.7, 2.1) * (1 - seg(t, 3.95, 4.32)), at = seg(t, 3.98, 4.36) * (1 - seg(t, 4.74, 5.25)), push = seg(t, 4.44, 4.68); sign(dt, t); put(H.L, mix(-0.088 - 0.02 * low, -0.205 - 0.095 * push, at), mix(-0.205 - 0.110 * low, -0.165 + 0.012 * push, at) + 0.0025 * sin(t * 1.45 + 0.5), mix(-0.430, -0.330 - 0.030 * push, at), mix(0.42, 0.10 - 0.50 * push, at), mix(0.62, 0.86, at), mix(-0.66, -0.42, at), mix(-0.62, -0.62, at), mix(0.62, 0.22, at), mix(0.48, 0.72, at));
    if (S.was < 0.34 && t >= 0.34) fx.jolt(0.9); if (S.was < 4.48 && t >= 4.48) fx.jolt(0.9);
  }
  /** She is told to, and how gladly she does it depends on how awake the eye is. k: 0..1 of the reload.
   *  The hand draws a circle, clockwise, and she has to turn after it: the empty one is thrown out at you. Two fingers up, a full one flies, and she snaps it out of the air right over them.
   *  Asleep she is lazy and late; the more she sees the harder she pulls the other way; near the end of her hunger she dives for the food. */
  const MG = { a: new V3(), b: new V3(), r: new THREE.Euler(), p: new V3(), c: new V3(), out: 0, hold: 0, wrap: 0, on: false, fresh: false };
  function seraphLoad(k, T, dt, cur, fx) {
    const t = k * T, st = min(1, (S.curse ?? 0) / 4), hungry = seg(S.hunger ?? 0, 0.55, 0.85), res = st * (1 - 0.8 * hungry), lazy = 1 - min(1, st * 4), bx = B.at.x + 0.010, by = B.at.y + 0.030, bz = B.at.z + 0.045;
    const c = seg(k, 0.05, 0.31), late = 0.035 + 0.045 * lazy + 0.02 * res, turn0 = seg(k, 0.05 + late, 0.33 + 0.4 * late), stick = res * 0.20 * hump(k, 0.17, 0.05), turn = cl(turn0 - stick, 0, 1), fight = res * seg(k, 0.06, 0.13) * (1 - seg(k, 0.30, 0.40)), pull = fight + 0.75 * res * hump(k, 0.56, 0.06), sh = pull * (sin(t * 71) + 0.6 * sin(t * 113 + 1)) * 0.0045;
    // the circle: from the sign, over the right, down, and up again on the left
    const a = TAU * c, rr = 0.072, wait = seg(k, 0.33, 0.44) * (1 - seg(k, 0.50, 0.62)), flick = seg(k, 0.50, 0.625) * (1 - seg(k, 0.84, 0.98)), bite = hump(k, 0.755, 0.022); sign(dt, t);
    put(H.L, -0.088 + rr * sin(a) + 0.018 * flick + 0.030 * pull + sh, -0.205 - rr * (1 - cos(a)) - 0.120 * wait + 0.050 * flick - 0.022 * bite + 0.6 * sh, -0.430 + 0.02 * wait, 0.42 + 0.34 * sin(a) + 0.10 * pull, 0.62 - 0.55 * (1 - cos(a)) * 0.5 - 0.45 * wait + 0.22 * flick, -0.66, -0.62 + 0.3 * sin(a), 0.62, 0.48);
    // where the full one waits for her: over the two fingers. The well of the gun has to come there.
    const at = seg(k, 0.60 - 0.20 * hungry, 0.735) * (1 - seg(k, 0.80, 0.97)), lunge = at * (1 + 0.10 * bite), tip = MG.b.set(-0.030, -0.045 - 0.055 * hungry, -0.500), L = cur.rl;
    const wx = tip.x + 0.028, wy = tip.y + 0.150, wz = tip.z + 0.120, gap = 0.055 * (1 - seg(k, 0.715, 0.755)); G.k = 1; AIR.on = false; const spin = -TAU * turn, back = 0.050 * hump(k, 0.375, 0.035);
    pose(mix(bx + 0.085 * pull + sh * 1.6, wx, lunge), mix(by + 0.045 * turn0 * (1 - turn0) * 4 + 0.035 * pull + 0.012 * lazy * sin(t * 3) + sh, wy + gap - 0.018 * bite, lunge) , mix(bz - 0.055 * sin(PI * turn) - back, wz, lunge), -0.05 + spin + 0.25 * pull + 0.10 * lunge, 0.05 - 0.30 * pull + 0.22 * lunge, -0.34 * hump(k, 0.345, 0.05) - 0.16 * lunge + 0.22 * hump(k, 0.70, 0.03) - 0.24 * bite);
    X.on = true; X.lid = mix(0.88 - 0.50 * lazy * (1 - seg(k, 0.62, 0.72)), 1.12, max(hungry, pull)) - 0.55 * bite; X.pupil = mix(0.55, 0.12, max(st, 0)) + 0.5 * hungry * (1 - bite); const bob = sin(t * (8 + 9 * pull)); X.up = 0.12 + 0.80 * pull + 0.30 * at + 0.35 * hungry * at + 0.14 * bob * (pull + 0.4 * at); X.lo = 0.10 + 0.62 * pull + 0.34 * at - 0.12 * bob * (pull + 0.4 * at); X.you = pull > 0.35;
    // the empty one is hers. The lower pair of wings shuts over it and drags it back each time it has come out a little; at last it is torn away
    const drag = seg(k, 0.10, 0.325), tug = res * (0.30 + 0.55 * abs(sin(t * 13)) ** 0.6) * (1 - seg(k, 0.27, 0.33)); MG.out = k < 0.45 ? 0.058 * drag * (1 - tug) + 0.4 * sh : 0; MG.hold = k < 0.5 ? seg(k, 0.02, 0.10) * (1 - seg(k, 0.345, 0.40)) : seg(k, 0.655, 0.735) * (1 - seg(k, 0.84, 0.94)); MG.wrap = k < 0.5 ? 0.35 + 0.65 * res : 1; MG.on = k < 0.42 || k > 0.55 && k < 0.95; MG.fresh = k >= 0.55;
    // the magazines. In the air they belong to the view, in the well to the gun.
    S.mag = null; if (!L?.node) return; const K0 = 0.335, f = cl((k - K0) * T / min(0.44, 0.17 * T)), n = cl((k - 0.55) / 0.175);
    if (k >= K0 && k < 0.55) { S.mag = 'old'; MG.k = f; } else if (k >= 0.55 && k < 0.755) { S.mag = 'new'; const e = 1 - (1 - n) ** 2.2; MG.p.set(tip.x - 0.015 * (1 - n), mix(-0.46, tip.y + 0.012 * sin(PI * n), e), tip.z + 0.05 * (1 - e)); MG.r.set(0.9 * (1 - e) - 0.16 * at, 5.2 * (1 - e) + 0.22 * at, -0.5 * (1 - e)); MG.w = seg(k, 0.715, 0.755); }
    if (S.kwas < K0 && k >= K0) { fx.jolt(1.2); fx.pulse(0.006, 0.03, 0.02); } if (S.kwas < 0.75 && k >= 0.75) { fx.jolt(1.8); } S.kwas = k;
  }
  /** Moves the magazine, now that the gun stands where it should. */
  function magazine(cur, piece) {
    const L = cur.rl; if (!L?.node || !piece) return; if (!S.mag) { piece(MG.c.set(0, -0.981 * MG.out, -0.196 * MG.out), MG.r.set(0.5 * MG.out * sin(S.t * 40), 0, 0), true); MG.c.add(L.c); S.out = false; return; } const r = L.root, inv = q.copy(r.getWorldQuaternion(q)).invert();
    if (S.mag === 'old') { r.localToWorld(u.copy(MG.c)); if (!S.out) { S.out = true; MG.a.copy(u); } const f = MG.k; w3.set(mix(MG.a.x, -0.015, f), mix(MG.a.y, -0.215, f) + 0.10 * sin(PI * min(1, f * 1.15)) * (1 - 0.5 * f), mix(MG.a.z, 0.02, f ** 1.5)); r.worldToLocal(w3).sub(L.c); piece(w3, MG.r.set(7.5 * f, 0.6 * f, 2.2 * f), f < 0.93); if (f < 0.4) MG.c.copy(w3).add(L.c); return; }
    S.out = false; r.worldToLocal(w3.copy(MG.p)).sub(L.c).multiplyScalar(1 - MG.w); q2.setFromEuler(MG.r).premultiply(inv).slerp(QI, MG.w); MG.c.copy(w3).add(L.c); piece(w3, MG.r.setFromQuaternion(q2), true);
  }
  const QI = new Q4();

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

  const SCORES = { 'victoria.x': { look: seraphLook, fly: seraphFly, load: seraphLoad, hold: seraphHold, draw: seraphDraw, c: [0, 0.070, 0] }, 'victoria.y': { look: ovationLook, fly: ovationFly, load: ovationLoad, c: [0, 0.050, -0.040] }, victoria: { look: plainLook, c: [0, 0.040, -0.120] } };
  function settle(cur) { for (const s of ['R', 'L']) { const o = cur?.armSockets?.[s], h = o?.userData.home; H[s].w = H[s].f = 0; if (h) { o.position.copy(h.p); o.quaternion.copy(h.q); o.userData.fq = h.fq; } } S.live = false; S.size = 1; rift.off(); AIR.on = false; X.on = false; X.beat = X.beat2 = X.air = 0; X.hang = X.late = X.play = 0; }
  const copyF = (a, b) => { for (const f of FINGERS) for (let j = 0; j < 3; j++) a[f][j].copy(b[f][j]); };
  return {
    X, S, H, SCORES, has: (id, what) => !!SCORES[id]?.[what], get flying() { return S.fly.on; }, get live() { return S.live; },
    /** The magazine that is being fought over: what the wings of the gun itself reach for (drive() of vmSeraph.js). */ carry(o) { if (!S.live || S.name !== 'load' || !S.cur?.rl?.node || !MG.on) return null; o.p.copy(MG.c); o.k = MG.hold; o.wrap = MG.wrap; o.fresh = MG.fresh; return o; },
    /** VIOLENCE has begun: the next flight starts with the tug. */ loose() { S.tug = true; },
    land() { const f = S.fly; f.on = false; f.back = -1; },
    /** key: the score, o: { look: second of the look or -1, load: 0..1 or -1, T: seconds the reload takes, shot: seconds since the last one, w: how much of the look is left (it is being cut), fx } */
    update(cur, g, dt, key, o) {
      if (cur !== S.cur) { if (S.cur) settle(S.cur); S.cur = cur; S.name = null; this.land(); S.cut = 9; S.come = 0; } S.come += dt; const P = SCORES[key]; if (!P || !cur.armSockets || !cur.pivot?.children[0]) { if (S.live) settle(cur); S.name = null; return; }
      const f = S.fly; if (o.look >= 0 || o.load >= 0 && P.load || !(o.rage > 0) && f.back < 0) this.land();
      else if (P.fly) { const c = flight(o.rage, f.on, f.back); if (c === 'out') { f.on = true; f.back = -1; f.t = S.come < 0.5 ? 1 : S.tug ? 0 : 0.06; S.tug = false; } else if (c === 'home') f.back = 0; else if (c === 'turn') { f.back = -1; f.t = max(f.t, 0.42); S.cut = 0; snap(); } }   // drawn while VIOLENCE goes on she is loose already
      S.shotNow = o.shot < S.lastShot; S.lastShot = o.shot; if (S.shotNow) S.kick = 1; S.kick *= exp(-14 * dt);
      S.low = o.low ?? 0; S.curse = o.curse; S.hunger = o.hunger; if (!(o.wake >= 0)) S.woke = false; else if (S.shotNow || o.load >= 0) S.woke = true;
      const name = o.wake >= 0 && P.draw && !S.woke ? 'draw' : o.load >= 0 && P.load ? 'load' : o.look >= 0 && P.look ? 'look' : f.on ? 'fly' : P.hold ? 'hold' : null; if (name !== S.name) { if (S.live) { S.cut = 0; snap(); } S.was = -1; S.kwas = -1; S.name = name; if (name !== 'look') S.t = 0; PV.fill(0); }
      if (!name && S.cut > CUT) { if (S.live) settle(cur); return; } if (!S.live) for (const s of ['R', 'L']) { const u2 = cur.armSockets[s]; if (u2) copyF(H[s].fq, home(u2).fq); }
      S.live = true; g.updateWorldMatrix(true, true); const r = cur.pivot.children[0]; B.p.copy(g.position); B.q.copy(g.quaternion); B.at.copy(r.localToWorld(v.fromArray(P.c))); G.at.copy(B.at).sub(B.p).applyQuaternion(q.copy(B.q).invert()); G.k = 0; G.tilt = 0; X.on = false; X.you = false; X.lift = 0; S.size = 1; S.mag = null; if (name !== 'draw') rift.off(); H.R.w = H.L.w = 0; H.R.f = H.L.f = 0;
      const aim = () => { if (!G.k) return; g.quaternion.setFromEuler(G.r).multiply(B.q); if (G.tilt) g.quaternion.premultiply(q.setFromAxisAngle(XX, G.tilt)); g.position.copy(G.c).sub(u.copy(G.at).multiplyScalar(S.size).applyQuaternion(g.quaternion)); g.updateWorldMatrix(true, true); };
      const run = () => { if (name !== 'hold') X.beat = X.beat2 = X.air = 0; if (name === 'draw') P.draw(o.wake, o.drawT, dt, cur, o.fx); else if (name === 'look') P.look(o.look, dt, cur, o.fx); else if (name === 'hold') P.hold(dt, o.aloft); else if (name === 'load') P.load(o.load, o.T, dt, cur, o.fx); else if (name === 'fly') { P.fly(f.t, f.back, dt, cur, o.fx); const c = 0.30 * (1 - ez(min(1, S.come / 0.32))); if (c > 0) for (const s of ['R', 'L']) if (!H[s].lies) H[s].p.y -= c; } }; fingersDown(dt); run(); if (P.draw && g.scale.x !== S.size) g.scale.setScalar(S.size); aim(); relay(cur); if (P.draw && name === 'load') magazine(cur, o.piece);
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
