// Anatomy audit of the first-person arms (bundled by tools/arms-audit.mjs): plays every action of a weapon at 240 Hz on the
// real viewmodel layer and reads the joints of both arms off the skeleton after every step.
import * as THREE from 'three';
import { WEAPONS } from '../src/data/weapons.js';
import { makeViewmodelLayer } from '../src/combat/viewmodelLayer.js';
import { GRIPS } from '../src/combat/vmArms.js';

const HZ = +(new URLSearchParams(location.search).get('hz') ?? 240), W = 480, H = 270, DEG = 180 / Math.PI;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setClearColor(0x3a3640);
document.body.appendChild(renderer.domElement);
let seed = 7; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);   // the same shake every time
const L = makeViewmodelLayer(), P = { onGround: true, speedNow: 0, bobT: 0 }, side3 = new THREE.PerspectiveCamera(50, W / H, 0.01, 20);
let asp = W / H; window.__L = L; window.__GRIPS = GRIPS; window.__WEAPONS = WEAPONS;

const V = () => new THREE.Vector3(), a = V(), e = V(), w = V(), g = V(), u = V(), f = V(), hinge = V(), back = V(), v = V(), n = V(), c = V(), t1 = V(), t2 = V(), q = new THREE.Quaternion();
/** Shortest distance between segments p1q1 and p2q2. */
function segDist(p1, q1, p2, q2) {
  const d1 = q1.clone().sub(p1), d2 = q2.clone().sub(p2), r = p1.clone().sub(p2), A = d1.dot(d1), E = d2.dot(d2), F = d2.dot(r), C = d1.dot(r), B = d1.dot(d2), D = A * E - B * B;
  let s = D > 1e-9 ? Math.min(1, Math.max(0, (B * F - C * E) / D)) : 0, t = (B * s + F) / E;
  if (t < 0) { t = 0; s = Math.min(1, Math.max(0, -C / A)); } else if (t > 1) { t = 1; s = Math.min(1, Math.max(0, (B - C) / A)); }
  return d1.multiplyScalar(s).add(p1).distanceTo(d2.multiplyScalar(t).add(p2));
}
/** Joints of one arm in degrees and centimetres; null when the arm is not in use. */
function joints(s) {
  const V0 = window.__VM, A = V0.arms, bones = A._dbg.bones, sock = V0.cur.armSockets?.[s]; if (!A.root.visible || !sock || !bones) return null;
  const R = s === 'R', C = bones[`${s}_wrist`], B = bones[`${s}_elbow`];
  bones[`${s}_arm`].getWorldPosition(a); B.getWorldPosition(e); C.getWorldPosition(w); sock.getWorldPosition(g); C.getWorldQuaternion(q);
  u.subVectors(e, a).normalize(); f.subVectors(w, e).normalize();
  v.copy(f).applyQuaternion(q.clone().invert());                      // the forearm in the hand's frame (fingers ∓X, back +Y, thumb +Z)
  const fin = R ? -v.x : v.x, flex = Math.atan2(v.y, fin) * DEG, dev = Math.asin(Math.max(-1, Math.min(1, -v.z))) * DEG;
  const elbow = 180 - u.angleTo(f) * DEG;
  // pronation (+) / supination (-): the back of the hand against the hinge of the elbow, thumb up = 0
  hinge.crossVectors(u, f); if (!R) hinge.negate(); const sure = hinge.length(); hinge.normalize(); back.set(0, 1, 0).applyQuaternion(q); back.addScaledVector(f, -back.dot(f)).normalize();
  let pron = Math.atan2(n.crossVectors(back, hinge).dot(f), back.dot(hinge)) * DEG; if (!R) pron = -pron;
  // elbow side: where the elbow stands off the shoulder-wrist line; 0 = straight down, + = out, 180 = over the arm
  c.subVectors(w, a).normalize(); n.subVectors(e, a); n.addScaledVector(c, -n.dot(c)); const off = n.length(); n.normalize();
  const dn = t1.set(0, -1, 0).addScaledVector(c, c.y).normalize(), out = t2.crossVectors(c, dn).multiplyScalar(R ? -1 : 1); if (out.x * (R ? 1 : -1) < 0 && Math.abs(out.x) > 0.3) out.negate();
  const sideA = Math.atan2(n.dot(out), n.dot(dn)) * DEG;
  // forearm roll in the world: swing-free frame carried along by the caller
  B.getWorldQuaternion(q);
  return { flex, dev, bend: Math.acos(Math.max(-1, Math.min(1, fin))) * DEG, elbow, pron, sure, side: sideA, off: off * 100, grip: gripGap(sock) * 100, sh: a.distanceTo(sock.userData._sh0 ?? a) * 100, a: a.clone(), e: e.clone(), w: w.clone(), f: f.clone(), qB: q.clone(), qC: C.getWorldQuaternion(new THREE.Quaternion()) };
}
/** Wrist to socket; the off hand of a two-hander may turn about the haft, so there only the distance from it and the place along it count. */
function gripGap(sock) {
  if (sock.userData.melee) {   // the middle of the fist on the hilt (the hand may tilt over it)
    const s = sock === window.__VM.cur.armSockets.R ? 'R' : 'L', x = s === 'R' ? -0.11 : 0.11, hand = V().set(x, 0, 0).applyQuaternion(window.__VM.arms._dbg.bones[`${s}_wrist`].getWorldQuaternion(new THREE.Quaternion())).add(w);
    const off = sock.userData.off, on = V().set(0.11, 0, 0).applyQuaternion(sock.getWorldQuaternion(new THREE.Quaternion())).add(g), p = sock.parent.worldToLocal(hand.clone()), k = sock.parent.worldToLocal(on.clone());
    return off ? Math.hypot(p.y - k.y, Math.hypot(p.x, p.z) - Math.hypot(k.x, k.z)) : hand.distanceTo(on);
  }
  if (!sock.userData.off) return w.distanceTo(g);
  const p = sock.parent.worldToLocal(w.clone()), k = sock.position; return Math.hypot(p.y - k.y, Math.hypot(p.x, p.z) - Math.hypot(k.x, k.z));
}
window.__bones = () => { const b = window.__VM.arms._dbg.bones, P = (n) => b[n].getWorldPosition(V()); return [P('R_arm').distanceTo(P('R_elbow')), P('R_elbow').distanceTo(P('R_wrist'))]; };
const swingRoll = (q0, q1, f0, f1) => { const sw = new THREE.Quaternion().setFromUnitVectors(f0, f1), d = q1.clone().multiply(sw.multiply(q0).invert()); let r = 2 * Math.atan2(d.x * f1.x + d.y * f1.y + d.z * f1.z, d.w); if (r > Math.PI) r -= 2 * Math.PI; if (r < -Math.PI) r += 2 * Math.PI; return r * DEG; };
const inView = (p) => { const x = p.clone().project(L.camera); return p.clone().sub(L.camera.position).z < -0.02 && Math.abs(x.x) < 1 && Math.abs(x.y) < 1; };

function settle(n = 100) { for (let i = 0; i < n; i++) L.update(1 / 60, P, 0, 0, asp); }
/** The actions of a weapon: name → { len, ev: [[t, fn]] }. */
export function actions(id) {
  const wp = WEAPONS[id], A = {}, st = window.__VM.st, S = (o) => () => L.melee.strike({ mode: 'strike', combo: 0, fin: false, hand: 1, hit: true, weapon: wp, ...o });
  A.rest = { len: 0.5, ev: [] }; A.run = { len: 1, ev: [], run: true };
  A.swap = { len: 0.8, pre: () => { L.equip(id === 'sayo' ? 'smg' : 'sayo'); settle(60); }, ev: [[0, () => { L.equip(id); }]] };
  A.reswap = { len: 0.7, ev: [[0, () => L.swap()]] };
  if (wp.kind === 'melee') {
    const hands = wp.dual ? [0, 1] : [1], N = wp.mag ?? 3, gap = 1 / wp.rate;
    for (const h of hands) for (let c = 0; c < 2; c++) A[`s${c}${wp.dual ? 'RL'[h ^ 1] : ''}`] = { len: 0.8, ev: [[0, S({ combo: c, hand: h })]] };
    A.fin = { len: 1.3, ev: [[0, S({ combo: N - 1, fin: true })]] };
    for (const [n, k] of [['combo', 1], ['comboFast', 1.8]]) A[n] = { len: gap / k * N * 2 + 0.9, ev: Array.from({ length: N * 2 }, (_, i) => [i * gap / k, S({ combo: i % N, fin: i % N === N - 1, hand: i & 1, weapon: { ...wp, rate: wp.rate * k } })]) };
    A.heavy = { len: 1.6, ev: [[0, () => L.melee.setCharge(0.01)], ...Array.from({ length: 24 }, (_, i) => [0.02 * i, () => L.melee.setCharge(i / 23)]), [0.6, () => { L.melee.setCharge(0); S({ mode: 'heavy' })(); }]] };
    A.dash = { len: 0.8, ev: [[0, S({ mode: 'dash' })]] };
    A.dashIn = { len: 1, ev: [[0, S({ combo: 0 })], [0.12, S({ mode: 'dash' })]] };
    A.plunge = { len: 1.4, ev: [[0, S({ mode: 'plunge' })], [0.4, S({ mode: 'plungeLand' })]] };
    if (wp.finisher?.flurry) A.flurry = { len: 1.1, ev: [[0, S({ fin: true })], ...Array.from({ length: 5 }, (_, k) => [0.1 + k * 0.06, S({ mode: 'flurry', k })])] };
  } else {
    A.inspect = { len: 1.7, ev: [[0, () => { L.newRun(); }]] };
    A.shot = { len: 0.9, ev: [[0, () => L.shot(wp)]] };
    const n = Math.max(4, Math.min(24, Math.round(wp.rate * 1.5))); A.burst = { len: n / wp.rate + 0.8, ev: Array.from({ length: n }, (_, i) => [i / wp.rate, () => L.shot(wp, i + 1)]) };
    if (wp.mag && wp.reload) { const w2 = { ...wp, id }, T = wp.shells ? wp.reload * Math.min(3, wp.mag) : wp.reload, n0 = wp.shells ? wp.mag - Math.min(3, wp.mag) : 0; A.reload = { len: T + 0.5, ev: [[0, () => L.reload(w2, T, n0, wp.mag)], [T, () => L.reloadDone()]] }; }
    if (wp.kind === 'rail') A.charge = { len: 1.8, ev: [...Array.from({ length: 60 }, (_, i) => [i / 60, () => L.setCharge(i / 59)]), [1.02, () => { L.setCharge(0); L.shot(wp); }]] };
    if (wp.kind === 'beam') A.focus = { len: 1.6, ev: [...Array.from({ length: 30 }, (_, i) => [i / 30, () => L.setFocus(i / 30, true)]), [1, () => L.setFocus(0, false)]] };
  }
  void st; return A;
}
function start(id, name) {
  seed = 7; L.equip(id); settle(); const st = window.__VM.st; st.insT = -1; st.insW = 0; settle(20);
  const cur = window.__VM.cur; L.scene.updateMatrixWorld(true); L.camera.updateMatrixWorld(true);
  const A = actions(id)[name]; A.pre?.(); void cur; return { A, k: 0, t: 0 };
}
function step(R, dt) {
  while (R.k < R.A.ev.length && R.A.ev[R.k][0] <= R.t + 1e-6) R.A.ev[R.k++][1]();
  if (R.A.run) { P.speedNow = 7.5 + 3 * Math.min(1, R.t); P.bobT = R.t * 11; } else { P.speedNow = 0; P.bobT = 0; }
  L.update(dt, P, 0, 0, asp); L.scene.updateMatrixWorld(true); R.t += dt;
}
/** Every step of one action: the raw numbers, per arm. */
window.__audit = (id, name) => {
  const R = start(id, name), rows = [], past = { R: [], L: [] }, F = HZ / 60;
  const N = Math.round(R.A.len * HZ), out = { R: null, L: null };
  for (let i = 0; i < N; i++) {
    step(R, 1 / HZ); const cur = window.__VM.cur; if (window.__VM.arms.root.visible === false) continue;
    const J = { R: joints('R'), L: joints('L') }, row = { t: R.t };
    for (const s of ['R', 'L']) {
      const j = J[s]; if (!j) { past[s].length = 0; continue; }
      const H = past[s]; if (H.length > F) H.shift(); const p = H[0], r = row[s] = { flex: j.flex, dev: j.dev, elbow: j.elbow, pron: j.pron, sure: j.sure, side: j.side, off: j.off, grip: j.grip };
      // change over one drawn frame (1/60 s): the forearm's swing, its roll, the hand's own turn and travel, the travel of the elbow
      r.dF = p ? p.f.angleTo(j.f) * DEG : 0; r.dRoll = p ? swingRoll(p.qB, j.qB, p.f, j.f) : 0; r.dH = p ? 2 * Math.acos(Math.min(1, Math.abs(p.qC.dot(j.qC)))) * DEG : 0;
      r.dE = p ? p.e.distanceTo(j.e) * 100 : 0; r.dW = p ? p.w.distanceTo(j.w) * 100 : 0;
      r.x = j.w.x * 100; r.y = j.w.y * 100; r.z = j.w.z * 100; r.sx = j.a.x * 100; r.sy = j.a.y * 100; r.sz = j.a.z * 100; r.ex = j.e.x * 100; r.ey = j.e.y * 100; r.ez = j.e.z * 100;
      r.stump = inView(j.a) ? 1 : 0; r.vis = [-0.4, 0, 0.3, 0.6].some((k) => inView(j.w.clone().lerp(j.e, k)));   // from the knuckles to the middle of the forearm
      const cam = L.camera.position, k = new THREE.Line3(j.e, j.w).closestPointToPoint(cam, true, V()); r.near = k.z - cam.z < -0.01 ? k.distanceTo(cam) * 100 : 99;
      // steel through sleeve: the blades against this forearm (a hand's breadth from the wrist to the elbow)
      if (cur.kind === 'melee') { let m = 99; const w0 = j.w.clone().lerp(j.e, 0.2); for (const b of cur.blades) { if (b.model.children[0]?.visible === false) continue; const p0 = b.base.getWorldPosition(V()), p1 = b.tip.getWorldPosition(V()); m = Math.min(m, segDist(p0, p1, w0, j.e) * 100); } r.steel = m; }
      H.push(j);
    }
    if (J.R && J.L) row.cross = segDist(J.R.w, J.R.e, J.L.w, J.L.e) * 100;
    rows.push(row);
  }
  void out; if (window.__VM.cur?.kind === 'melee') L.melee.setCharge(0); return rows;
};
window.__acts = (id) => { L.equip(id); settle(60); return Object.fromEntries(Object.entries(actions(id)).map(([k, v]) => [k, v.len])); };
/** Frames of one action at given times, drawn side by side; view: fp | side | top. */
window.__strip = (id, name, times, view = 'fp', o = {}) => {
  const cv = document.createElement('canvas'), cols = o.cols ?? 6; cv.width = W * cols; cv.height = H * Math.ceil(times.length / cols); const g2 = cv.getContext('2d'); g2.font = '16px sans-serif';
  asp = o.asp ?? W / H; if (o.place) L.setPlace(o.place); const R = start(id, name); let i = 0;
  for (const [k, t] of times.entries()) {
    for (; i < Math.round(t * HZ); i++) step(R, 1 / HZ);
    let cam = L.camera;
    if (view !== 'fp') { cam = side3; cam.position.set(...(view === 'side' ? [1.5, 0.1, -0.1] : [0.1, 1.4, 0.35])); cam.lookAt(0.0, -0.2, -0.3); cam.aspect = W / H; cam.updateProjectionMatrix(); }
    const vw = Math.min(W, H * asp), vh = vw / asp; renderer.setViewport((W - vw) / 2, (H - vh) / 2, vw, vh); renderer.setScissorTest(false); renderer.clear(); renderer.render(L.scene, cam);
    const x = (k % cols) * W, y = Math.floor(k / cols) * H; g2.drawImage(renderer.domElement, x, y, W, H); g2.fillStyle = '#fff'; g2.fillText(`${id} ${name} ${t.toFixed(2)}`, x + 6, y + 18); g2.strokeStyle = '#777'; g2.strokeRect(x, y, W, H);
    if (view === 'fp') { g2.fillStyle = '#0f0'; g2.fillRect(x + W / 2 - 1, y + H / 2 - 1, 3, 3); }
  }
  asp = W / H; if (o.place) L.setPlace(null); L.melee.setCharge(0); return cv.toDataURL('image/jpeg', 0.88);
};
window.__ready = true;
