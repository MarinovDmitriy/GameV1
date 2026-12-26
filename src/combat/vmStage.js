// The gun is let go of. Three things may take VICTORIA out of the hands, and all three are played here: the look at her (V), the flight for as long as VIOLENCE lasts, and her way of loading.
//   score    a score (SCORES) says where the gun is and where the hands are, in the space of the eye, second by second; it changes nothing but what is seen;
//   hands    a hand is either on the gun (w = 0: the grip it always had) or somewhere of its own (w = 1). Between the two it travels, it is never pulled along;
//   cut      a shot, a reload, a swap: whatever was going on is left within CUT seconds, from the very place it had come to. Nothing jumps.
// Called once a frame after everything else has moved the gun, before the arms are solved. No allocation per frame.
import * as THREE from 'three';
import { basis, fingerQuats, FINGERS } from './vmArms.js';
import { CUT, FLY, flight } from './actTimes.js';
import { makeAirLid } from './vmAirLid.js';
import { makeHeart, heartReady } from './vmHeart.js';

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
  clutch: ['open', { thumb: [-0.16, 0.14, 0.12], point: [0.42, 0.50, 0.28], middle: [0.46, 0.54, 0.30], ring: [0.50, 0.56, 0.30], pink: [0.52, 0.56, 0.30] }],      // round something the size of a fist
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
  // Nobody holds the gun. The eye carries it, and the eye obeys because its heart lies in your right hand (vmHeart.js). It has never agreed to that: it leans away, it tears at the hand, it lets go of nothing by itself; the fist answers.
  const AIR = { x: new V3(), v: new V3(), at: new V3(), on: false }, HT = { size: 0, linked: 0, fist: 0, swell: 0, row: 0, hunger: 0, taut: 0 }, KEEP = [0.35, 0.10, 0.10, 0.14, 0.20], grip5 = [0, 0, 0, 0, 0];
  const mix = (a, b, k) => a + (b - a) * k, LX = -0.300, LY = -0.560, LZ = -0.360, RX = 0.128, RY = -0.240, RZ = -0.425;
  /** Where she hangs: right of the hand that calls her, late behind it, with a weight of her own. e: how stirred she is (0 resting, 1 VIOLENCE). */
  function hang(dt, e, dx = 0, dy = 0, dz = 0, rz = 0, ry = 0, rx = 0) {
    const t = S.air = (S.air ?? 0) + dt, n = max(1, Math.ceil(dt / 0.012)), h = dt / n; u.set(B.at.x + 0.022, B.at.y + 0.034 + 0.004 * sin(t * 1.45), B.at.z + 0.030); if (!AIR.on || AIR.at.distanceTo(u) > 0.5) { AIR.on = true; AIR.x.copy(u); AIR.v.set(0, 0, 0); } AIR.at.copy(u);
    for (let i = 0; i < n; i++) { AIR.v.addScaledVector(w3.copy(u).sub(AIR.x), 130 * h).multiplyScalar(exp(-13 * h)); AIR.x.addScaledVector(AIR.v, h); } w3.copy(AIR.x).sub(u); if (w3.length() > 0.06) AIR.x.copy(u).add(w3.setLength(0.06));
    G.k = 1; pose(AIR.x.x + dx + 0.002 * sin(t * 0.9), AIR.x.y + dy + e * 0.006 * sin(t * 8.2), AIR.x.z + dz, -0.05 + rz + 0.025 * sin(t * 0.8) - 1.6 * AIR.v.x * 0.12, 0.05 + ry + 0.02 * sin(t * 0.63 + 1), rx + 0.020 * sin(t * 1.45 + 0.8) + 0.10 * AIR.v.y); return t;
  }
  /** The left hand is not needed: it hangs out of sight until something has to be done with it (the draw, the magazine, the flick). */
  function sign(dt, t) { const L = H.L; L.w = L.f = 1; put(L, LX, LY + 0.004 * sin(t * 1.45), LZ, 0.30, 0.40, -0.86, -0.70, 0.66, 0.10); if (!S.busy) shape(L, 'L', 'sign', 0, dt); }
  /** The right hand keeps the heart. x..z: moved by; fist 0..1; roll: how far the palm turns up. */
  function keep(dt, t, x = 0, y = 0, z = 0, fist = 0, roll = 0, lift = 0) {
    const R = H.R, j = S.J, q1 = j ? 0.0028 * j.stage / 5 : 0, tr = q1 * (sin(t * 43) + 0.6 * sin(t * 67 + 1)); R.w = R.f = 1; put(R, RX + x + 0.002 * sin(t * 0.85 + 1) + tr, RY + y + S.low + 0.004 * sin(t * 1.45 + 0.9) + 0.6 * tr, RZ + z, -0.36, 0.52 + lift, -0.74, 0.42 - 0.30 * roll, -0.70, -0.52 - 0.16 * roll); for (let i = 0; i < 5; i++) grip5[i] = KEEP[i] + fist * (i ? 0.44 : 0.20); if (S.name !== 'draw') shape(R, 'R', 'clutch', grip5, dt, 30);
    HT.size = 1; HT.linked = 1; HT.fist = max(fist, 0.55 * S.kick); HT.swell = 0; HT.taut = 0.12; HT.row = j ? min(1, j.n / 100) : 0; HT.hunger = j ? j.hunger : 0;
  }
  /** What goes on between the two of them. a: the eye leans away from the hand, 0..1; sq: the fist answers; rev: it tears at the hand (judge.js, tickHeart); bit: it was not squeezed in time. */
  /** threat: it has misbehaved, so the hand lifts the heart before its eye and closes on it, twice; the eye shrinks. */
  const FEUD = { a: 0, sq: 0, up: 0, fear: 0, rev: 0, bit: 0, next: 5, t: 9, side: 1 };
  function feud(dt) {
    const f = FEUD, j = S.J, st = j ? j.stage / 5 : 0; f.t += dt; if (f.t > f.next) { f.t = 0; f.next = (6.5 - 3.6 * st) * (0.7 + 0.6 * Math.random()); f.side = Math.random() < 0.5 ? 1 : -1; } const amp = 0.30 + 0.70 * st; f.a = S.kick > 0.05 ? f.a * exp(-9 * dt) : amp * seg(f.t, 0, 0.55) * (1 - seg(f.t, 0.95, 1.12));
    if (j) { if (S.bow0 === undefined || j.bow < S.bow0 || j.bit < S.bit0) { S.bow0 = j.bow; S.bit0 = j.bit; } if (j.bow > S.bow0) { S.bow0 = j.bow; S.bowT = 0; } if (j.bit > S.bit0) { S.bit0 = j.bit; S.bitT = 0; } }
    S.bowT = (S.bowT ?? 9) + dt; const busy = S.kick > 0.05 ? 0.35 : 1, h = S.bowT < 2 ? S.bowT : f.t - 0.88, h1 = h < 0 || h > 2 ? 9 : h, grip = max(seg(h1, 0.16, 0.24) * (1 - seg(h1, 0.40, 0.52)) * 0.75, seg(h1, 0.56, 0.63) * (1 - seg(h1, 1.02, 1.30))) * (h1 < 2 ? 1 : 0); f.busy = (f.busy ?? 1) + (busy - (f.busy ?? 1)) * (1 - exp(-10 * dt)); f.up = seg(h1, 0, 0.18) * (1 - seg(h1, 1.05, 1.45)) * f.busy; f.fear = seg(h1, 0.18, 0.26) * (1 - seg(h1, 1.15, 1.70)) * f.busy; S.bitT = (S.bitT ?? 9) + dt; const on = j && j.pull > 0; f.rev += ((on ? 1 : 0) - f.rev) * (1 - exp(-(on ? 9 : 16) * dt)); f.sq = max(grip * f.busy, S.bowT < 1 ? seg(S.bowT, 0, 0.06) * (1 - seg(S.bowT, 0.45, 0.85)) : 0); f.bit = S.bitT < 1.6 ? seg(S.bitT, 0, 0.05) * (1 - seg(S.bitT, 0.8, 1.5)) : 0; return f;
  }
  /** left: seconds of the flight she has in her (ascent.js). A stroke is quick down and slow up, the gun rises on it, the lower pairs come after the upper one; in the last second she tires and beats out of time. It is the heart that is carried: the arm hangs on it. */
  function seraphHold(dt, left) {
    const up = left > 0, e = S.up = (S.up ?? 0) + ((up ? 1 : 0) - (S.up ?? 0)) * (1 - exp(-7 * dt)), tired = up ? seg(1.1 - left, 0, 0.9) : 0; if (up) { S.fell = 0; S.beat = (S.beat ?? 0) + dt * (6.6 + 5.5 * tired); } else S.fell = min(9, (S.fell ?? 9) + dt);
    const p = S.beat ?? 0, wing = (a) => sin(a + 0.55 * sin(a)), a = wing(p), b = wing(p - 0.75), limp = tired * 0.16 * sin(p * 2.7 + 1), fall = S.fell < 0.9 ? 1 - seg(S.fell, 0.42, 0.56) : 0, shut = S.fell < 0.95 ? hump(S.fell, 0.66, 0.20) : 0, shake = tired * 0.0022 * sin(p * 9.1);
    const f = feud(dt), r = f.rev, w = f.a * (1 - r) * (1 - e), up1 = f.up * (1 - e), fear = f.fear * (1 - r) * (1 - e), gr = f.sq * f.up * (sin(S.air * 61) + 0.5 * sin(S.air * 97)) * 0.0016, th = r * (sin(S.air * 47) + 0.6 * sin(S.air * 71 + 2)) * 0.0050, bit = f.bit, T0 = S.bowT < 1 ? hump(S.bowT, 0.05, 0.09) : 0;
    const t = hang(dt, 0.3 * e, shake + 0.026 * w - 0.050 * r + th + 0.02 * bit + 0.020 * fear, -0.013 * a * e - 0.010 * fall * (1 - e) + 0.014 * w + 0.030 * r - 0.045 * T0 - 0.02 * bit - 0.016 * fear, -0.012 * w + 0.6 * th - 0.020 * fear, 0.03 * b * e - 0.10 * w * f.side - 0.24 * r + 0.10 * T0, -0.16 * w + 0.78 * r - 0.25 * bit, 0.06 * w + 0.12 * r - 0.22 * T0 + 0.18 * bit - 0.12 * fear);
    sign(dt, t); keep(dt, t, 0.010 * w + 0.030 * r + 1.6 * th + gr + 0.012 * up1 + 0.05 * bit, 0.050 * e + 0.012 * b * e + 0.020 * w + 0.045 * r + 1.4 * th + gr + 0.058 * up1 - 0.010 * f.sq - 0.05 * bit, -0.02 * r - 0.03 * up1, max(f.sq, 0.25 * r) - 0.9 * bit, 0.35 * r, 0.15 * e);
    HT.swell = max(r, 0.25 * w); HT.taut = max(e, r, 0.85 * w, HT.taut, bit);
    X.on = e > 0.02 || S.fell < 0.95 || r > 0.03 || bit > 0.03 || w > 0.04 || f.sq > 0.05 || fear > 0.03; X.beat = a * e * (1 - 0.25 * tired); X.beat2 = b * e; X.air = e; if (!X.on) return; const q9 = max(r, 0.7 * w), fl = sin(S.air * 31) * r;
    X.up = max(0.26 + 0.62 * e + 0.12 * a * e + limp * e, up ? 0 : 1.12 * fall, 0.26 + 0.75 * q9 + 0.16 * fl) * (1 - shut) * (1 - 0.7 * max(f.sq, bit)); X.lo = max(0.14 + 0.66 * e + 0.12 * b * e - limp * e, up ? 0 : 0.80 * fall, 0.14 + 0.80 * q9 - 0.16 * fl) * (1 - 0.8 * shut) * (1 - 0.7 * max(f.sq, bit)); X.lid = (0.85 + 0.2 * e + 0.2 * fall + 0.32 * r) * (1 - 0.95 * shut) * (1 - 0.60 * f.sq) * (1 - 0.93 * bit); X.up *= 1 - 0.85 * fear; X.lo *= 1 - 0.85 * fear; X.pupil = r > 0.2 || fear > 0.4 ? 0.04 : up ? -1 : fall > 0.5 ? 0.05 : -1; X.you = r > 0.25 || w > 0.5 * (0.3 + st5());
  }
  const st5 = () => (S.J ? S.J.stage / 5 : 0);
  /** In VIOLENCE she only spreads and trembles. */
  function seraphFly(t, back, dt) { const e = seg(t, 0.04, 0.34) * (1 - (back < 0 ? 0 : seg(back, 0.05, 0.40))), f = feud(dt), r = f.rev, T = hang(dt, e, 0.012 * e - 0.05 * r, 0.012 * e, -0.030 * e, -0.2 * r, 0.7 * r), bob = sin(T * 8.2) * e; sign(dt, T); keep(dt, T, 0.02 * r, 0.02 * e + 0.03 * r + 0.003 * sin(T * 40) * r, 0, max(f.sq, 0.2 * e)); HT.taut = max(0.6 * e, r); HT.swell = r; X.on = true; X.up = 0.12 + 0.42 * e + 0.13 * bob + 0.3 * r; X.lo = 0.12 + 0.70 * e - 0.15 * bob; X.lid = 1; X.pupil = r > 0.2 ? 0.04 : 0.16; X.flap = bob; X.you = r > 0.25; }
  /** A lid opens in the air and she crawls out of it, with nobody's hand on her. Then the hand goes in under the lid, takes hold, is dragged about, and tears the heart out. From there on she obeys. k: 0..1. */
  const TEAR = [ // [k, right hand x, y, z, pull 0..1 towards you, the gun is dragged x, y, turned z]
    [0.26, 0.10, -0.46, -0.34, 0, 0, 0, 0], [0.34, 0.03, -0.27, -0.42, 0, 0, 0, 0], [0.415, 0, 0, 0, 0, 0, 0.012, -0.05], [0.47, 0, 0, 0, 0.55, -0.022, -0.030, 0.16], [0.52, 0, 0, 0, 0.05, 0.030, 0.034, -0.26], [0.57, 0, 0, 0, 0.75, -0.034, -0.040, 0.24], [0.61, 0, 0, 0, 0.20, 0.034, 0.026, -0.30], [0.67, 0, 0, 0, 1, -0.030, -0.030, 0.20], [0.72, 0, 0, 0, 1, 0.050, 0.030, -0.24], [0.80, 0, 0, 0, 1, 0.012, -0.034, 0.05], [1, 0, 0, 0, 1, 0, 0, 0]];
  function seraphDraw(k, T, dt, cur, fx) {
    const t = k * T, sw = seg(k, 0.03, 0.17), out = seg(k, 0.14, 0.31), home = seg(k, 0.80, 0.98), bx = B.at.x + 0.022, by = B.at.y + 0.034, bz = B.at.z + 0.030; track(TEAR, k, row); const in_ = seg(k, 0.335, 0.415), rip = seg(k, 0.675, 0.735), held = in_ * (1 - rip), mad = seg(k, 0.41, 0.45) * (1 - seg(k, 0.74, 0.80)), sh = mad * (sin(t * 67) + 0.6 * sin(t * 101 + 1)) * 0.0040;
    rift.set(k < 0.03 || k > 0.42 ? -1 : -1.05 + 2.5 * seg(k, 0.035, 0.18), seg(k, 0.10, 0.22) * (1 - seg(k, 0.29, 0.41)), dt); S.size = max(0.02, 0.26 * seg(k, 0.12, 0.17) + 0.74 * seg(k, 0.17, 0.32));
    const gx = mix(0.105, bx, home) + row[4] + sh, gy = mix(-0.030, by + S.low * home, home) + row[5] + sh, gz = mix(-0.84 + 0.31 * out, bz, home) - 0.035 * rip * (1 - home) + 0.022 * row[3] * held; G.k = 1; pose(gx, (k < 0.12 ? -3 : 0) + gy, gz, -0.05 + row[6], 0.05 + 0.30 * (1 - home) - 0.25 * rip * (1 - home), 0.10 * (1 - home) - 0.30 * hump(k, 0.735, 0.03) + 0.34 * hump(k, 0.84, 0.05)); AIR.on = false; S.air ??= 0;
    // the hand in the eye goes wherever the eye goes; what it pulls is only a finger long, then all at once an arm's length
    const E = eyeAt(cur, gx, gy, gz), hx = E.x - 0.030 - 0.022 * row[3], hy = E.y - 0.052 - 0.020 * row[3], hz = E.z + 0.105 + 0.020 * row[3], back = seg(k, 0.685, 0.79), R = H.R; sign(dt, t); keep(dt, t);
    { const x = mix(mix(row[0], hx, in_), RX, back), y = mix(mix(row[1], hy, in_), RY + S.low + 0.045 * arc(k, 0.70, 0.97), back), z = mix(mix(row[2], hz, in_), RZ, back), b = back; put(R, x, y, z, mix(0.16, -0.36, b), mix(0.52, 0.52, b), mix(-0.84, -0.74, b), mix(0.55, 0.42, b), mix(-0.58, -0.70, b), mix(-0.52, -0.52, b)); R.w = R.f = 1; const cr = seg(k, 0.80, 0.84) * (1 - seg(k, 0.92, 1)), g5 = k < 0.40 ? -0.10 : 0.16 + 0.10 * mad + 0.22 * cr; for (let i = 0; i < 5; i++) grip5[i] = g5 + (k < 0.40 ? 0 : KEEP[i] * back); shape(R, 'R', 'clutch', grip5, dt, 26); HT.fist = cr; }
    HT.size = seg(k, 0.665, 0.715); HT.linked = seg(k, 0.655, 0.69); HT.taut = 1 - seg(k, 0.82, 0.92); HT.swell = 0.8 * rip * (1 - seg(k, 0.79, 0.84));
    // the left one draws the line, then holds her by the barrel, for she would be gone
    const L = H.L, hold = seg(k, 0.25, 0.35) * (1 - seg(k, 0.76, 0.90)); if (k < 0.30) put(L, -0.420 + 0.055 * seg(k, 0, 0.04) + 0.330 * sw, -0.115 + 0.03 * sin(PI * sw) - 0.05 * (1 - seg(k, 0, 0.04)), -0.480, 0.80, 0.26, -0.50, -0.30, 0.90, 0.12); L.w = L.f = 1 - hold; if (k < 0.02) shape(L, 'L', 'sign');
    const fl = sin(t * 27) * mad; X.on = true; X.you = k < 0.78; X.lid = k < 0.17 ? 0.04 : mix(mix(1.02, 1.32, mad), 0.35, hump(k, 0.83, 0.05)); X.pupil = k < 0.38 ? 0.85 - 0.6 * seg(k, 0.25, 0.35) : k < 0.80 ? 0.02 : 0.5; X.up = 0.08 + 0.42 * seg(k, 0.22, 0.32) * (1 - mad) * (1 - rip) + 0.92 * mad + 0.20 * fl - 0.2 * home; X.lo = 0.06 + 0.35 * seg(k, 0.24, 0.34) * (1 - mad) * (1 - rip) + 0.88 * mad - 0.22 * fl; X.up = max(0.03, X.up); X.lo = max(0.03, X.lo);
    const at = (a, j) => { if (S.was < a && k >= a) fx.jolt(j); }; at(0.415, 1.3); at(0.47, 0.8); at(0.57, 0.9); at(0.695, 2.4); at(0.82, 0.9); if (S.was < 0.695 && k >= 0.695) fx.pulse?.(0.012, 0.05, 0.04); S.was = k;
  }
  /** Where the eye will be when the gun stands at x, y, z: the middle it is posed by is close under it. */
  const EYE = new V3(0, 0.0960, -0.0780), eyeP = new V3();
  function eyeAt(cur, x, y, z) { eyeP.copy(EYE).sub(v.set(0, 0.070, 0)).multiplyScalar(S.size * (cur.pivot.children[0].scale.x || 1)).applyQuaternion(q.setFromEuler(G.r)); eyeP.x += x; eyeP.y += y; eyeP.z += z; return eyeP; }
  /** You look at what you took from her. She is shown it, it is flicked before her eye, she comes for it, and the fist has the last word. t: seconds. */
  const GUNLOOK = [[0.10, 0, 0, 0, 0, 0, 0], [0.75, 0.050, 0.030, -0.05, -0.06, 0.62, 0.02], [1.80, 0.056, 0.034, -0.05, -0.10, 0.66, 0.04], [1.90, 0.074, 0.046, -0.07, -0.26, 0.60, -0.08], [2.15, 0.058, 0.036, -0.05, -0.10, 0.68, 0.03], [2.27, 0.082, 0.050, -0.08, -0.30, 0.58, -0.10], [2.62, 0.066, 0.040, -0.06, -0.16, 0.74, 0.02], [2.90, 0.078, 0.052, -0.09, -0.24, 0.84, -0.10], [3.12, -0.030, 0.026, -0.05, 0.12, 0.98, 0.26], [3.36, -0.036, 0.018, -0.05, 0.16, 0.90, 0.30], [3.52, -0.010, -0.030, -0.05, 0.05, 0.60, -0.34], [4.10, 0.004, -0.024, -0.04, 0, 0.34, -0.30], [4.75, 0.002, 0.004, -0.01, 0, 0.08, 0.02], [5.3, 0, 0, 0, 0, 0, 0]];
  const HANDLOOK = [[0.05, 0, 0, 0, 0, 0], [0.80, -0.062, 0.074, -0.02, 0.55, 0], [1.35, -0.066, 0.080, -0.02, 0.10, 0], [1.88, -0.064, 0.078, -0.02, 0.60, 0], [2.60, -0.060, 0.080, -0.02, 0.45, 0], [3.00, -0.056, 0.082, -0.02, 0.45, 0], [3.16, 0.010, -0.020, 0.03, 0.10, 0.2], [3.36, -0.004, 0.004, 0.02, 0.05, 0.3], [3.50, -0.040, 0.050, -0.01, 0.10, 1], [4.05, -0.044, 0.054, -0.01, 0.15, 1], [4.40, -0.030, 0.034, 0, 0.10, 0.2], [5.1, 0, 0, 0, 0, 0]];
  function seraphLook(t, dt, cur, fx) {
    track(GUNLOOK, t, row); const go = hump(t, 3.02, 0.20), beg = seg(t, 0.8, 1.2) * (1 - seg(t, 2.6, 2.85)), sh = beg * 0.0016 * sin(t * 39) + go * 0.004 * sin(t * 71), g0 = row[0], g1 = row[1], g2 = row[2], g3 = row[3], g4 = row[4], g5 = row[5]; hang(dt, 0, g0 + sh, g1 + sh, g2, g3, g4, g5); const T = S.air;
    track(HANDLOOK, t, row); const fist = row[4]; keep(dt, T, row[0], row[1], row[2], fist, row[3], 0.25 * seg(t, 0.3, 0.8) * (1 - seg(t, 3.0, 3.2))); HT.taut = max(0.3, seg(t, 2.7, 3.0) * (1 - seg(t, 3.5, 4.2))); const n1 = hump(t, 1.90, 0.07), n2 = hump(t, 2.27, 0.07); HT.swell = max(n1, n2, 0.6 * go);
    // the left hand comes over and flicks it, twice: the bent finger springs out
    const at = seg(t, 1.25, 1.72) * (1 - seg(t, 2.42, 2.85)), cock = max(seg(t, 1.60, 1.84) * (1 - seg(t, 1.86, 1.89)), seg(t, 2.02, 2.21) * (1 - seg(t, 2.23, 2.26))), bow = seg(t, 3.45, 3.7) * (1 - seg(t, 4.2, 4.8)); S.busy = at > 0.3; sign(dt, T); S.busy = false; const L = H.L, hx = hp0.x - 0.208 + 0.014 * (n1 + n2), hy = hp0.y - 0.050, hz = hp0.z + 0.085;
    put(L, mix(LX, hx, at), mix(LY, hy, at), mix(LZ, hz, at), mix(0.46, 0.80, at), mix(0.52, 0.36, at), mix(-0.70, -0.46, at), mix(-0.66, -0.40, at), mix(0.60, 0.40, at), mix(0.44, 0.82, at)); if (at > 0.3) { five[0] = 0.25 * cock; five[1] = 1.0 * cock; five[2] = 0.25 + 0.2 * cock; five[3] = 0.45; five[4] = 0.5; shape(L, 'L', 'lead', five, dt, cock > 0.02 ? 16 : 60); }
    X.on = true; X.you = t < 0.9 || t > 3.6; const fl = sin(t * 29); X.up = 0.18 + 0.30 * beg + 0.45 * (n1 + n2) + 0.85 * seg(t, 2.65, 2.95) * (1 - seg(t, 3.42, 3.52)) + 0.18 * fl * go - 0.14 * bow; X.lo = 0.14 + 0.25 * beg + 0.40 * (n1 + n2) + 0.90 * seg(t, 2.70, 3.02) * (1 - seg(t, 3.42, 3.52)) - 0.18 * fl * go - 0.10 * bow; X.lid = 0.90 + 0.12 * beg + 0.28 * go - 0.80 * (n1 + n2) - 0.62 * bow; X.pupil = 0.62 - 0.40 * beg - 0.55 * go + 0.2 * bow; X.up = max(0.02, X.up); X.lo = max(0.02, X.lo);
    const j = (a, k) => { if (S.was < a && t >= a) fx.jolt(k); }; j(1.88, 0.8); j(2.25, 0.9); j(3.04, 1.0); j(3.48, 1.5);
  }
  /** Loading is a fight. The left hand takes the magazine, the wings will not give it: three times it comes a little and is dragged back, gun, hand and all. Then the right hand closes round the heart, the wings let go, and the rest is quick. k: 0..1 of the reload.
   *  Asleep she only clings to it a little; near the end of her hunger she throws it at you. */
  const MG = { c: new V3(), r: new THREE.Euler(), hold: 0, wrap: 0, on: false, fresh: false };
  const EASY = [[0, 0, 0, 0, 0], [0.12, 0, 0, 0, 0], [0.22, 0, -0.022, -0.004, 0], [0.28, 0, -0.012, -0.002, 0], [0.38, 0, -0.050, -0.010, 0.02], [0.46, -0.004, -0.150, -0.020, 0.10], [0.535, -0.080, -0.270, 0.020, 0.50], [0.585, -0.200, -0.400, 0.060, 1.1]], HARD = [[0, 0, 0, 0, 0], [0.09, 0, 0, 0, 0], [0.145, 0, -0.030, -0.006, 0.02], [0.185, 0, -0.004, 0, -0.04], [0.245, 0, -0.044, -0.008, 0.03], [0.29, 0, -0.006, -0.001, -0.06], [0.355, 0, -0.060, -0.011, 0.05], [0.405, 0, -0.050, -0.010, -0.03], [0.44, 0, -0.056, -0.010, 0.02], [0.485, -0.004, -0.170, -0.020, 0.14], [0.54, -0.080, -0.280, 0.020, 0.55], [0.585, -0.200, -0.400, 0.060, 1.1]];
  const NEW = [[0.60, -0.170, -0.400, 0.080, 0.70], [0.69, -0.050, -0.230, 0.030, 0.30], [0.75, -0.008, -0.135, 0.010, 0.08], [0.79, -0.010, -0.120, 0.008, 0.10], [0.845, 0, 0, 0, 0]];
  const GHARD = [[0, 0, 0, 0, 0, 0, 0], [0.09, -0.028, 0.026, -0.006, -0.14, 0.26, 0.10], [0.145, -0.040, -0.004, 0, -0.06, 0.22, 0.02], [0.195, -0.006, 0.060, -0.03, -0.32, 0.38, 0.20], [0.245, -0.046, -0.012, 0, -0.04, 0.20, 0], [0.30, 0.004, 0.074, -0.04, -0.40, 0.44, 0.26], [0.355, -0.052, -0.020, 0.01, 0, 0.18, -0.04], [0.405, -0.030, 0.022, -0.01, -0.20, 0.32, 0.12], [0.435, -0.034, 0.012, -0.01, -0.16, 0.30, 0.10], [0.485, -0.030, 0.050, -0.02, -0.24, 0.26, 0.22], [0.60, -0.026, 0.018, -0.01, -0.16, 0.24, 0.10], [0.72, -0.028, 0.024, -0.01, -0.18, 0.24, 0.12], [0.775, -0.002, 0.048, -0.02, -0.34, 0.34, 0.20], [0.82, -0.028, 0.012, 0, -0.14, 0.22, 0.08], [0.845, -0.028, 0.034, 0, -0.14, 0.20, 0.12], [0.875, -0.020, 0.012, 0, -0.10, 0.14, 0.02], [1, 0, 0, 0, 0, 0, 0]];
  const GEASY = [[0, 0, 0, 0, 0, 0, 0], [0.12, -0.026, 0.022, -0.005, -0.14, 0.24, 0.10], [0.22, -0.032, 0.006, 0, -0.10, 0.22, 0.05], [0.29, -0.022, 0.030, -0.01, -0.18, 0.26, 0.12], [0.38, -0.034, 0.004, 0, -0.10, 0.22, 0.04], [0.47, -0.026, 0.034, -0.01, -0.18, 0.24, 0.14], [0.70, -0.026, 0.022, -0.01, -0.16, 0.24, 0.10], [0.80, -0.028, 0.014, 0, -0.14, 0.22, 0.08], [0.845, -0.026, 0.032, 0, -0.14, 0.20, 0.12], [0.875, -0.020, 0.012, 0, -0.10, 0.14, 0.02], [1, 0, 0, 0, 0, 0, 0]], rowB = new Float64Array(8), gA = new V3(...[0.25, 0.25, -0.93]), gB = new V3(-0.95, 0.15, -0.25);
  const two = (A, Z, t, m, res) => { track(A, t, row); track(Z, t, rowB); for (let j = 0; j < m; j++) row[j] = mix(row[j], rowB[j], res); };
  function seraphLoad(k, T, dt, cur, fx) {
    const t = k * T, st = min(1, (S.curse ?? 0) / 3), hungry = seg(S.hunger ?? 0, 0.6, 0.9), res = (0.25 + 0.75 * st) * (1 - 0.7 * hungry), L = cur.rl, fight = seg(k, 0.09, 0.14) * (1 - seg(k, 0.435, 0.46)), sh = res * fight * (sin(t * 67) + 0.6 * sin(t * 103 + 1)) * 0.0022;
    two(GEASY, GHARD, k, 6, res); { const c = seg(k, 0, 0.10) * (1 - seg(k, 0.87, 1)); hang(dt, 0, row[0] + sh - 0.045 * c, row[1] + sh + 0.030 * c, row[2] - 0.03 * c, row[3], row[4], row[5]); } const T1 = S.air;
    // the fist: a warning at every tug, and then all of it
    const sq = max(seg(k, 0.415, 0.445) * (1 - seg(k, 0.52, 0.62)), 0.35 * hump(k, 0.80, 0.03)) * (0.45 + 0.55 * res), up = seg(k, 0.03, 0.12) * (1 - seg(k, 0.86, 1)); keep(dt, T1, 0.085 * up + 1.2 * sh - 0.006 * sq, 0.022 * up + 1.2 * sh - 0.012 * sq, 0.050 * up, sq, 0.35 * up); HT.taut = max(0.15, 0.9 * res * fight, 0.6 * sq); HT.swell = 0.7 * res * fight * (1 - sq);
    // the left hand and the magazine are one thing as long as it has it
    const far = k > 0.585 && k < 0.60, w = seg(k, 0.0, 0.085) * (1 - seg(k, 0.872, 0.985)); if (k < 0.60) two(EASY, HARD, k, 4, res); else track(NEW, k, row); MG.x = row[0]; MG.y = row[1]; MG.z = row[2]; MG.a = row[3]; MG.gone = k >= 0.575 && k < 0.61;
    S.busy = L?.node && w > 0.12; sign(dt, T1); S.busy = false; if (L?.node) { const h = H.L, X0 = h.p.x, Y0 = h.p.y, Z0 = h.p.z; S.grab = w; q2.copy(h.q); (S.gp ??= new V3()).set(X0, Y0, Z0); (S.gq ??= new Q4()).copy(q2); const op = max(1 - seg(k, 0.06, 0.09), seg(k, 0.55, 0.575) * (1 - seg(k, 0.60, 0.63)), seg(k, 0.862, 0.885)); for (let i = 0; i < 5; i++) grip5[i] = (i ? 0.92 : 0.42) * (1 - 0.75 * op); if (w > 0.12) shape(h, 'L', 'clutch', grip5, dt, 28); } else S.grab = 0;
    const bob = sin(t * 23) * fight * res; MG.hold = k < 0.5 ? seg(k, 0.0, 0.07) * (1 - seg(k, 0.445, 0.475)) * (0.35 + 0.65 * res) : 0; MG.wrap = 0.4 + 0.6 * res; MG.on = k < 0.52; MG.fresh = k >= 0.60; X.on = true; X.you = fight > 0.5 && res > 0.5 && k > 0.17; const dodge = hump(k, 0.775, 0.03) * res;
    X.up = 0.16 + 0.80 * res * fight + 0.14 * bob - 0.12 * sq + 0.55 * dodge; X.lo = 0.12 + 0.55 * res * fight - 0.10 * bob - 0.10 * sq + 0.45 * dodge; X.lid = 0.86 + 0.34 * res * fight - 0.66 * sq * (k < 0.7 ? 1 : 0.4) - 0.4 * hump(k, 0.850, 0.025); X.pupil = 0.5 - 0.44 * res * fight + 0.35 * hungry; X.up = max(0.02, X.up); X.lo = max(0.02, X.lo);
    const at = (a, j) => { if (S.kwas < a && k >= a) fx.jolt(j); }; at(0.145, 0.7 * res); at(0.195, 1.1 * res); at(0.30, 1.4 * res); at(0.445, 1.2 * res); at(0.485, 1.0); at(0.842, 1.9); S.kwas = k;
  }
  /** Moves the magazine and the hand that has it, now that the gun stands where it should. */
  function magazine(cur, piece) {
    const L = cur.rl; if (!L?.node || !piece) return; w3.set(MG.x, MG.y, MG.z); piece(w3, MG.r.set(-0.5 * MG.a, 0.25 * MG.a, 0.9 * MG.a), !MG.gone); MG.c.set(MG.x, MG.y, MG.z).add(L.c);
    const h = H.L, w = S.grab; if (!(w > 0.001)) return; onGun(cur, h, MG.c.x - 0.050, MG.c.y - 0.022 - 0.02 * (1 - w), MG.c.z + 0.085, gA, gB); h.lies = false; h.p.lerpVectors(S.gp, h.p, w); h.q.slerpQuaternions(S.gq, q.copy(h.q), w); const o = arc(w, 0, 1) * 0.03; h.p.x -= o; h.p.y -= o * 0.6;
  }
  /** After the arms are solved: the heart lies where the palm really is. */
  const hp0 = new V3(), hp1 = new V3(), hn = new V3(), hq0 = new Q4(), he = new V3(), hu = new V3(), hf = new V3(), hm = new THREE.Matrix4(); let core = null;
  function heartNow(cur, dt) {
    if (S.name === null || !SCORES[S.key]?.heart || !(HT.size > 0) || !heartReady()) { core?.hide(); return; } const D = arms._dbg?.bones, W = D?.R_wrist, A = D?.R_middle1, I = D?.R_point1, P = D?.R_pink1; if (!A || !arms.shown) { core?.hide(); return; } core ??= makeHeart(root, S.env?.() ?? null);
    W.getWorldPosition(hp0); A.getWorldPosition(hp1); I.getWorldPosition(hu); P.getWorldPosition(hf); hf.sub(hu); hn.subVectors(hp1, hp0); const len = hn.length(); hn.cross(hf).normalize(); if (hn.dot(he.set(0, 1, 0).applyQuaternion(H.R.q)) > 0) hn.negate();      // out of the palm
    hp0.lerp(hp1, 0.98).addScaledVector(hn, 0.030 + 0.004 * HT.swell); hu.copy(hn).multiplyScalar(0.55).add(he.set(-0.10, 0.75, -0.15)).normalize(); hf.set(-0.25, 0.15, 0.95).addScaledVector(hu, -hu.dot(he.set(-0.25, 0.15, 0.95))).normalize(); he.crossVectors(hu, hf); hq0.setFromRotationMatrix(hm.makeBasis(he, hu, hf));
    he.copy(cur.pivot.children[0].localToWorld(he.copy(EYE))); he.y -= 0.019; he.z -= 0.012; core.set(dt, hp0, hq0, he, HT);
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

  const SCORES = { 'victoria.x': { look: seraphLook, fly: seraphFly, load: seraphLoad, hold: seraphHold, draw: seraphDraw, heart: true, c: [0, 0.070, 0] }, 'victoria.y': { look: ovationLook, fly: ovationFly, load: ovationLoad, c: [0, 0.050, -0.040] }, victoria: { look: plainLook, c: [0, 0.040, -0.120] } };
  function settle(cur) { for (const s of ['R', 'L']) { const o = cur?.armSockets?.[s], h = o?.userData.home; H[s].w = H[s].f = 0; if (h) { o.position.copy(h.p); o.quaternion.copy(h.q); o.userData.fq = h.fq; } } S.live = false; S.size = 1; rift.off(); AIR.on = false; X.on = false; X.beat = X.beat2 = X.air = 0; X.hang = X.late = X.play = 0; }
  const copyF = (a, b) => { for (const f of FINGERS) for (let j = 0; j < 3; j++) a[f][j].copy(b[f][j]); };
  return {
    X, S, H, HT, SCORES, get core() { return core; }, has: (id, what) => !!SCORES[id]?.[what], get flying() { return S.fly.on; }, get live() { return S.live; },
    /** The magazine that is being fought over: what the wings of the gun itself reach for (drive() of vmSeraph.js). */ carry(o) { if (!S.live || S.name !== 'load' || !S.cur?.rl?.node || !MG.on) return null; o.p.copy(MG.c); o.k = MG.hold; o.wrap = MG.wrap; o.fresh = MG.fresh; return o; },
    /** VIOLENCE has begun: the next flight starts with the tug. */ loose() { S.tug = true; },
    land() { const f = S.fly; f.on = false; f.back = -1; },
    /** key: the score, o: { look: second of the look or -1, load: 0..1 or -1, T: seconds the reload takes, shot: seconds since the last one, w: how much of the look is left (it is being cut), fx } */
    update(cur, g, dt, key, o) {
      if (cur !== S.cur) { if (S.cur) settle(S.cur); S.cur = cur; S.name = null; this.land(); S.cut = 9; S.come = 0; } S.come += dt; const P = SCORES[key]; if (!P || !cur.armSockets || !cur.pivot?.children[0]) { if (S.live) settle(cur); S.name = null; return; }
      const f = S.fly; if (o.look >= 0 || o.load >= 0 && P.load || !(o.rage > 0) && f.back < 0) this.land();
      else if (P.fly) { const c = flight(o.rage, f.on, f.back); if (c === 'out') { f.on = true; f.back = -1; f.t = S.come < 0.5 ? 1 : S.tug ? 0 : 0.06; S.tug = false; } else if (c === 'home') f.back = 0; else if (c === 'turn') { f.back = -1; f.t = max(f.t, 0.42); S.cut = 0; snap(); } }   // drawn while VIOLENCE goes on she is loose already
      S.shotNow = o.shot < S.lastShot; S.lastShot = o.shot; if (S.shotNow) S.kick = 1; S.kick *= exp(-14 * dt);
      S.low = o.low ?? 0; S.curse = o.curse; S.hunger = o.hunger; S.J = o.judged ?? null; S.verdict = o.verdict ?? 99; S.key = key; if (!(o.wake >= 0)) S.woke = false; else if (S.shotNow || o.load >= 0) S.woke = true;
      const name = o.wake >= 0 && P.draw && !S.woke ? 'draw' : o.load >= 0 && P.load ? 'load' : o.look >= 0 && P.look ? 'look' : f.on ? 'fly' : P.hold ? 'hold' : null; if (name !== S.name) { if (S.live) { S.cut = 0; snap(); } S.was = -1; S.kwas = -1; S.name = name; if (name !== 'look') S.t = 0; PV.fill(0); }
      if (!name && S.cut > CUT) { if (S.live) settle(cur); return; } if (!S.live) for (const s of ['R', 'L']) { const u2 = cur.armSockets[s]; if (u2) copyF(H[s].fq, home(u2).fq); }
      S.live = true; g.updateWorldMatrix(true, true); const r = cur.pivot.children[0]; B.p.copy(g.position); B.q.copy(g.quaternion); B.at.copy(r.localToWorld(v.fromArray(P.c))); G.at.copy(B.at).sub(B.p).applyQuaternion(q.copy(B.q).invert()); G.k = 0; G.tilt = 0; X.on = false; X.you = false; X.lift = 0; S.size = 1; HT.size = 0; if (name !== 'draw') rift.off(); H.R.w = H.L.w = 0; H.R.f = H.L.f = 0;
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
    /** After the arms: where the finger tips have come to. */ after(cur, dt) { heartNow(cur, dt); if (S.live && X.play > 0) tips(cur); else if (X.keys[0].y || X.keys[7].y) for (const k of X.keys) k.y = 0; },
    stop() { core?.hide(); if (S.live && S.cur) settle(S.cur); this.land(); S.name = null; S.cut = 9; },
  };
  function snap() { S0.gp.copy(F.gp); S0.gq.copy(F.gq); for (const s of ['R', 'L']) { S0[s].p.copy(F[s].p); S0[s].q.copy(F[s].q); copyF(S0[s].fq, F[s].fq); } }
  /** The hands that lie on the gun are placed again, now that it stands where it should. */
  function relay(cur) { for (const s of ['R', 'L']) { const h = H[s]; if (h.w > 0 && h.lies) onGun(cur, h, h.gx, h.gy, h.gz, h.gf, h.gb); } }
}
