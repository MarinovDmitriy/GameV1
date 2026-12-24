// The two signature Condemned. VICTORIA keeps a creature: an eye flayed out of an angel, with six wings of knives, lids of iron and the end of its own spine.
// It sits on the left of the weapon and judges the hand (state.n, the streak): bored it turns away, pleased it opens and burns, on a VERDICT it strikes the air.
// Looked at (state.look, or drawn), it tears itself off, hangs before the face, opens, and goes back. SAYONARA is one man in two pistols: half a face on each,
// a thread of blood between them, lilies that open with his petals; looked at, the halves are put together. Both work in the hands and in the hall.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Growth, V3, basis, kit, loadGrowthKit, material, tube } from './vmGrowth.js';
import { eyeMaterial } from './vmEye.js';
import { feather } from './vmCondemned.js';

const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), bump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
const I4 = () => new THREE.Matrix4(), UP = V3(0, 1, 0);
/** One mesh sculpted by f(G, put), in the material m. */
export function piece(f, m, seed = 3) { const G = new Growth(null, seed), q = {}; f(G, (g, M, o) => G.put(q, g, M ?? I4(), o), q); const mesh = new THREE.Mesh(mergeGeometries(G.parts.get(q)), m); mesh.frustumCulled = false; mesh.userData.noSkin = true; return mesh; }

// ---- the angel ---------------------------------------------------------------------------------
const R = 0.030;   // the ball, metres in weapon space
export function makeAngel(env, { few = false } = {}) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); root.userData.noSkin = true;
  const side = [0, 1].map(() => ({ fold: { value: 1 }, burn: { value: 0 } })), mats = side.map((u) => material(env, u)), still = material(env, side[0]); mats.forEach((m) => { m.side = THREE.DoubleSide; });
  const { m: em, U } = eyeMaterial(env), ball = new THREE.Mesh(new THREE.SphereGeometry(R, 40, 28), em); ball.userData.noSkin = true; body.add(ball);   // it looks along +z
  // what the eye still sits in: raw meat, black cords, a crown of nails behind it, the last of a spine under it
  const flesh = piece((G, put, q) => {
    for (const e of [1, -1]) for (let i = 0; i < 9; i++) {   // the ring of muscle that used to close it: strands from corner to corner
      const h = 0.62 + i * 0.115, P = []; for (let j = 0; j <= 8; j++) { const a = Math.PI * j / 8, x = -Math.cos(a), s = Math.sin(a), b = h * s, r = R * (1.045 + 0.05 * Math.sin(i * 2.4 + j) * s + 0.012 * i); P.push(V3(x * r * (1.02 + 0.07 * (1 - s)), e * Math.sin(b) * r * Math.sqrt(1 - x * x * 0.62), Math.cos(b) * r * Math.sqrt(Math.max(0.02, 1 - x * x)) + 0.001)); }
      put(tube(P, (k) => (0.0011 + 0.0017 * Math.sin(Math.PI * k)) * (1 + 0.18 * Math.sin(k * 29 + i * 5)), 6), null, { c: [0x2e0a08, 0x451410, 0x1c0807][i % 3], r: 0.24, k: 'throb', amp: 0.02, pivot: V3() }); }
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283 + 0.3, c = Math.cos(a), s = Math.sin(a); put(new THREE.CylinderGeometry(0.0009, 0.0004, 0.017, 5), basis(V3(c, s, 0.75), V3(0, 0, 1)).setPosition(c * R * 1.12, s * R * 1.0, 0.007), { c: 0x3a322c, m: 1, r: 0.35 }); }   // pinned back with nails
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + 0.2 * G.r(), c = Math.cos(a), s = Math.sin(a), r = 0.036 + 0.006 * G.r(); put(tube([V3(c * r, s * r * 0.8, 0.008), V3(c * r * 1.25, s * r * 1.1, -0.012), V3(c * 0.028, s * 0.026, -0.034), V3(c * 0.008, s * 0.008, -0.052)], (k) => 0.0042 * (1 - 0.45 * k) * (1 + 0.2 * Math.sin(k * 20 + i)), 6), null, { c: i % 3 ? 0x2a0808 : 0x120a0c, r: 0.22 }); }
    for (let i = 0; i < 6; i++) { const s = 0.027 - 0.0026 * i, y = -0.040 - 0.0125 * i, z = -0.030 + 0.004 * i * i * 0.6; put(kit.vert, basis(V3(0, 0.35 + 0.1 * i, -1), V3(0, -1, 0)).setPosition(0, y, z).scale(V3(s, s, s)), { c: 0x9a8a6e, r: 0.42, k: 'hang', amp: 0.7, pivot: V3(0, -0.035, -0.03), phase: 0 }); }
    for (let i = 0; i < 7; i++) { const a = -1.57 + (i - 3) * 0.22, L = 0.07 + 0.05 * G.r(), p = V3(Math.cos(a) * 0.022, Math.sin(a) * 0.03, -0.034); put(tube([V3(0, 0, 0), V3(0.06, 0.35, 0.05), V3(-0.05, 0.7, 0.08), V3(0.05, 1, 0)], (k) => 0.026 * (1 - k) + 0.004, 5), basis(V3(Math.cos(a) * 0.5, -1, -0.15), V3(0, 0, 1)).setPosition(p).scale(V3(L, L, L)), { c: 0x3a0406, r: 0.18, k: 'wisp', amp: L * 0.3 }); }
  }, still);
  body.add(flesh);
  const halo = piece((G, put) => {
    put(new THREE.TorusGeometry(0.066, 0.0017, 6, 48), null, { c: 0x3a322a, m: 1, r: 0.35 }); put(new THREE.TorusGeometry(0.058, 0.001, 5, 48), null, { c: 0x5a1010, m: 0.4, r: 0.3 });
    for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, d = V3(Math.cos(a), Math.sin(a), 0), L = (i % 3 ? 0.018 : 0.034) * (0.85 + 0.3 * G.r()); put(new THREE.CylinderGeometry(0.0004, 0.0017, L, 5), basis(d, V3(0, 0, 1)).setPosition(d.clone().multiplyScalar(0.062 + L / 2)), { c: 0x2a2420, m: 1, r: 0.36 }); }
  }, still, 9);
  halo.position.z = -0.034; body.add(halo);
  // iron lids: half shells that ride over the ball, their edges are teeth
  const lids = [1, -1].map((e) => { const o = piece((G, put) => {
    const g = new THREE.SphereGeometry(R * 1.2, 26, 9, 0, Math.PI * 2, 0, Math.PI / 2 - 0.06); if (e < 0) g.rotateX(Math.PI); put(g, null, { c: 0x2c2622, m: 1, r: 0.38 }); const inner = new THREE.SphereGeometry(R * 1.13, 22, 8, 0, Math.PI * 2, 0, Math.PI / 2 - 0.06); if (e < 0) inner.rotateX(Math.PI); put(inner, null, { c: 0x120a0a, m: 0.6, r: 0.6 });
    for (let i = 0; i < 11; i++) { const a = 0.35 + i / 10 * 2.44, d = V3(Math.cos(a), 0, Math.sin(a)), L = 0.0075 + 0.004 * (i % 2); put(new THREE.ConeGeometry(0.0019, L, 5).translate(0, L / 2, 0), basis(V3(0, -e, 0).addScaledVector(d, 0.12), d).setPosition(d.clone().multiplyScalar(R * 1.17).add(V3(0, e * 0.002, 0))), { c: 0x4a4036, m: 1, r: 0.3 }); }
    for (let i = 0; i < 5; i++) { const a = 0.6 + i * 0.48, b = 0.75, d = V3(Math.cos(a) * Math.cos(b), e * Math.sin(b), Math.sin(a) * Math.cos(b)); put(new THREE.SphereGeometry(0.0021, 6, 5), I4().setPosition(d.multiplyScalar(R * 1.2)), { c: 0x5a4c3e, m: 1, r: 0.3 }); }
  }, mats[0], 5); body.add(o); return o; });
  // six wings. Each is an arm and a hand of bone, with a fan of knives; fold closes the fans, the joints are turned here
  const wing = (e, scale, row) => {
    const u = side[e > 0 ? 1 : 0], m = mats[e > 0 ? 1 : 0], A = 0.085 * scale, B = 0.10 * scale, arm = new THREE.Group(), hand = new THREE.Group(); hand.position.x = e * A; arm.add(hand);
    const blade = (put, x, th, L, w, z, c) => { const d = V3(e * Math.cos(th), Math.sin(th), 0); put(feather(), basis(d, V3(0, 0, 1)).setPosition(e * x, 0, z).scale(V3(L * w, L, L * 0.12)), { c: c ? 0x1a0c0c : 0x0b090a, c2: c ? 0x4a120e : 0x2a2627, m: 0.85, r: 0.3, g: 1, k: 'fan', amp: e * (0.12 + 0.9 * (0.05 - th)), axis: V3(0, 0, 1), pivot: V3(e * x, 0, z), phase: x * 30 }); };
    arm.add(piece((G, put) => { put(tube([V3(0, 0, 0), V3(e * A * 0.5, 0.008 * scale, 0), V3(e * A, 0, 0)], (k) => 0.0056 * scale * (1.25 - 0.9 * Math.sin(Math.PI * k) * 0.5), 7), null, { c: 0x7a6a50, r: 0.4 }); for (let i = 0; i < 4; i++) put(tube([V3(e * A * 0.05, -0.004, 0.003), V3(e * A * (0.3 + 0.1 * i), (0.006 - 0.005 * i) * scale, 0.004), V3(e * A * 0.95, 0.002, 0.002)], 0.0019 * scale, 5), null, { c: 0x4a0e0c, r: 0.2 });
      for (let i = 0; i < 7; i++) blade(put, A * (0.12 + 0.13 * i), -1.62 + 0.05 * i, 0.105 * scale * (0.8 + 0.05 * i), 0.13, -0.002 - 0.0004 * i, 0); for (let i = 0; i < 6; i++) blade(put, A * (0.15 + 0.15 * i), -1.5 + 0.04 * i, 0.055 * scale, 0.17, 0.003, 1); }, m, 11 + row));
    hand.add(piece((G, put) => { put(tube([V3(0, 0, 0), V3(e * B * 0.5, 0.005 * scale, 0), V3(e * B, -0.002, 0)], (k) => 0.0046 * scale * (1.2 - 0.95 * k), 7), null, { c: 0x7a6a50, r: 0.4 }); put(new THREE.ConeGeometry(0.0028 * scale, 0.026 * scale, 5).translate(0, 0.013 * scale, 0), basis(V3(e * 0.4, 1, 0.3), V3(0, 0, 1)).setPosition(e * 0.004, 0, 0), { c: 0x2a2420, r: 0.35, m: 0.6 });
      for (let i = 0; i < 9; i++) { const k = i / 8; blade(put, B * (0.05 + 0.95 * k), -1.42 + 1.32 * k ** 1.25, 0.175 * scale * (0.72 + 0.42 * Math.sin(0.6 + 1.9 * k)), 0.105, -0.002 - 0.0005 * i, 0); } for (let i = 0; i < 6; i++) blade(put, B * (0.1 + 0.14 * i), -1.35 + 0.14 * i, 0.06 * scale, 0.16, 0.003, 1); }, m, 21 + row));
    body.add(arm); return { e, row, arm, hand, u };
  };
  const wings = []; for (const e of [-1, 1]) { wings.push(wing(e, 1, 0)); if (!few) { wings.push(wing(e, 0.8, 1)); wings.push(wing(e, 0.72, 2)); } }
  // where a wing is at open o (0 lies along the back .. 1 spread wide)
  const REST = [[0.032, 0.010, -0.016], [0.026, 0.026, -0.022], [0.024, -0.018, -0.022]];
  const S = { open: 0, burn: 0, lid: 0, off: 0, seen: 0, flight: -1, len: 3.4, flap: 0, n: 0, last: 99, sac: V3(), sacT: 0, pupil: 0.3, wake: 0 };
  const pq = new THREE.Quaternion(), hq = new THREE.Quaternion(), tq = new THREE.Quaternion(), pp = V3(), hp = V3(), v = V3(), w = V3(), M = I4(), sc = V3();
  const face = (from, to, out) => out.setFromRotationMatrix(M.lookAt(to, from, UP));   // +z toward `to`
  return {
    root, S, side,
    /** It takes off, shows itself and returns (sec long); land(), on a shot, has it off the sight within a quarter of a second. */
    fly(sec = 3.4) { S.flight = 0; S.len = sec; }, land() { if (S.flight >= 0 && S.len > 1) { S.flight = Math.max(S.flight, 0.78); S.len = 1; } },
    /** gun: matrix of the weapon root in the space of `root`'s parent; eye: where the player's eye is there; hover: { p, s } the place before the face; n: streak 0..30 or null; verdict: seconds since the last one; shot: likewise. */
    update(t, dt, { gun, eye, hover, n = 14, verdict = 99, shot = 99, perch = [-0.062, 0.096, -0.208] }) {
      if (S.flight >= 0) { S.flight += dt / S.len; if (S.flight >= 1) S.flight = -1; }
      const F = S.flight, air = F < 0 ? 0 : ease(F / 0.16) * (1 - ease((F - 0.8) / 0.2)), show = F < 0 ? 0 : ease((F - 0.13) / 0.2) * (1 - ease((F - 0.74) / 0.16)), gaze = F < 0 ? 0 : ease((F - 0.36) / 0.05) * (1 - ease((F - 0.8) / 0.08));
      S.n = damp(S.n, n, 5, dt); const bored = clamp((8 - S.n) / 6), glad = clamp((S.n - 18) / 8), hit = verdict < 1.1 ? Math.sin(Math.PI * ease(verdict / 1.1)) : 0;
      S.open = damp(S.open, Math.max(show, 0.10 + 0.34 * glad - 0.1 * bored + 0.55 * hit), show > S.open ? 9 : 7, dt); S.burn = damp(S.burn, clamp(Math.max(gaze * 0.95, glad * 0.8, hit * 1.1)), 6, dt); S.lid = damp(S.lid, F >= 0 && F < 0.36 ? 0 : Math.max(gaze, 0.62 - 0.42 * bored + 0.3 * glad + hit * 0.3) * (shot < 0.12 ? 0.75 : 1), gaze > 0.3 ? 30 : 11, dt);
      // the body: on its perch, or in the air
      gun.decompose(pp, pq, sc); const k = sc.x; pp.set(perch[0], perch[1], perch[2]).applyMatrix4(gun); w.copy(eye); v.set(-1, 0.25, -1.4).applyQuaternion(pq).add(pp); w.lerp(v, clamp(bored + (shot < 0.5 ? 0.25 : 0))); face(pp, w, tq); hq.copy(pq).slerp(tq, 0.85);
      hp.set(hover.p.x + Math.sin(t * 1.1) * 0.006, hover.p.y + Math.sin(t * 1.7) * 0.007 + Math.sin(t * 5.2) * 0.004 * show, hover.p.z + 0.05 * bump(F, 0.40, 0.05)); face(hp, eye, tq); tq.multiply(new THREE.Quaternion().setFromAxisAngle(v.set(0, 0, 1), 0.10 * Math.sin(t * 0.9) + 0.35 * bump(F, 0.2, 0.08)));
      const arc = Math.sin(Math.PI * air) * 0.06; root.position.copy(pp).lerp(hp, air); root.position.y += arc; root.quaternion.copy(hq).slerp(tq, air); root.scale.setScalar(k * (0.86 + (hover.s / k - 0.86) * air)); const tremble = F >= 0 && F < 0.1 ? 0.0022 : shot < 0.1 ? 0.0014 : 0; if (tremble) root.position.add(v.set(Math.sin(t * 91), Math.sin(t * 77 + 1), Math.sin(t * 83 + 2)).multiplyScalar(tremble));
      halo.rotation.z = t * (0.25 + 1.4 * S.burn); halo.scale.setScalar(0.55 + 0.6 * S.open + 0.08 * S.burn);
      lids.forEach((o, i) => { o.rotation.x = (i ? 1 : -1) * (0.02 + 1.12 * S.lid); });
      const beat = Math.sin(t * (2.4 + 3 * show)) * (0.05 + 0.10 * show) + hit * 0.5 * Math.sin(verdict * 9);
      for (const q of wings) {   // on the perch the right wing keeps closed: it would cover the sight
        const o = clamp(S.open * (q.e > 0 ? 0.35 + 0.65 * Math.max(air, 0) : 1) + 0.02 * Math.sin(t * 1.7 + q.row)), [x, y, z] = REST[q.row], b = beat * (q.row === 1 ? 0.8 : 1), c = 1 - o;
        q.arm.position.set(q.e * x, y, z); const up = [0.42, 1.12, -0.62][q.row], dn = [-1.25, -1.05, -1.42][q.row]; q.arm.rotation.set(0, q.e * (c * 0.95 - 0.12 * o + b * 0.6), q.e * (dn * c + up * o + b)); q.hand.rotation.set(0, q.e * (-c * 0.35 + b * 0.5), q.e * (-0.85 * c + [-0.35, 0.05, -0.25][q.row] * o - b * 0.6)); if (!q.row) q.u.fold.value = c;
        if (!q.row) q.u.burn.value = S.burn;
      }
      // the eye itself
      S.sacT -= dt; if (S.sacT <= 0) { S.sacT = 0.3 + Math.random() * (gaze ? 0.5 : 1.6); S.sac.set((Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.2, 0); } if (gaze > 0.5) S.sac.multiplyScalar(0.9);
      ball.rotation.x = damp(ball.rotation.x, -S.sac.y, 24, dt); ball.rotation.y = damp(ball.rotation.y, S.sac.x, 24, dt); S.pupil = damp(S.pupil, F >= 0.34 && F < 0.42 ? 0.95 : gaze ? 0.12 + 0.06 * Math.sin(t * 6) : shot < 0.3 ? 0.03 : 0.3, 9, dt); U.uPupil.value = clamp(S.pupil); U.uRage.value = clamp(S.burn); U.uT.value = t;
    },
  };
}

// ---- the pair ----------------------------------------------------------------------------------
const TH = 22, TS = 5;
export function makePair(env) {
  const own = { fold: { value: 0 }, burn: { value: 0 } }, m = material(env, own); m.side = THREE.DoubleSide;
  // half of one face each: cut down the middle, the cut is raw
  const half = (e) => piece((G, put) => {
    const g = (kit.face.index ? kit.face.toNonIndexed() : kit.face.clone()), P = g.attributes.position, keep = [], names = Object.keys(g.attributes), out = {}; for (const n of names) out[n] = [];
    for (let i = 0; i < P.count; i += 3) { const x = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3; if (x * e > 0) keep.push(i, i + 1, i + 2); } for (const n of names) { const a = g.attributes[n], s = a.itemSize; for (const i of keep) for (let c = 0; c < s; c++) out[n].push(c === 0 ? a.getX(i) : c === 1 ? a.getY(i) : c === 2 ? a.getZ(i) : a.getW(i)); }
    const h = new THREE.BufferGeometry(); for (const n of names) h.setAttribute(n, new THREE.Float32BufferAttribute(out[n], g.attributes[n].itemSize)); const p = h.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) * e < 0) p.setX(i, 0); put(h, null, { c: 0xb0a494, r: 0.26 });
    for (let i = 0; i < 9; i++) { const y = -0.42 + i * 0.105; put(tube([V3(e * 0.004, y, -0.12 - 0.1 * Math.cos(y * 3)), V3(e * 0.03, y - 0.05, -0.17 - 0.1 * Math.cos(y * 3)), V3(e * 0.05, y - 0.16 - 0.1 * G.r(), -0.14 - 0.1 * Math.cos(y * 3))], (k) => 0.016 * (1 - 0.6 * k), 5), null, { c: 0x4a0408, r: 0.12 }); }   // it bleeds where it was cut
    const M = I4().makeTranslation(e * 0.155, 0.045, -0.12); put(new THREE.SphereGeometry(0.052, 10, 8), M, { c: 0xc01018, g: 1.1, k: 'throb', amp: 0.2 }); { const back = new THREE.SphereGeometry(0.29, 10, 10, e > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI).scale(1.0, 1.35, 0.45); put(back, null, { c: 0x080304, r: 0.7 }); } for (let i = 0; i < 6; i++) put(tube([V3(e * (0.05 + 0.04 * i), -0.25 + 0.03 * i, 0.02), V3(e * (0.06 + 0.035 * i), -0.42, 0.03), V3(e * (0.05 + 0.03 * i), -0.62, 0.0 - 0.05 * (i % 2)), V3(e * 0.02 * i, -0.8, 0.02)], (k) => 0.030 * (1 - 0.3 * k) * (1 + 0.15 * Math.sin(k * 21 + i)), 6), null, { c: i % 2 ? 0x2a0808 : 0x120a0a, r: 0.24 });
  }, m, 31 + e);
  const faces = [half(-1), half(1)];   // [on the left pistol, on the right one]
  // the thread: one bent tube, rebuilt by hand every frame, with drops running along it
  const tg = new THREE.BufferGeometry(), tp = new Float32Array(TH * TS * 3), tn = new Float32Array(TH * TS * 3), ti = []; for (let i = 0; i < TH - 1; i++) for (let j = 0; j < TS; j++) { const a = i * TS + j, b = i * TS + (j + 1) % TS; ti.push(a, b, a + TS, b, b + TS, a + TS); } tg.setIndex(ti); tg.setAttribute('position', new THREE.BufferAttribute(tp, 3).setUsage(THREE.DynamicDrawUsage)); tg.setAttribute('normal', new THREE.BufferAttribute(tn, 3).setUsage(THREE.DynamicDrawUsage));
  const wet = new THREE.MeshStandardMaterial({ color: 0x5a0408, roughness: 0.12, metalness: 0, envMap: env ?? null, envMapIntensity: 1.2 }), thread = new THREE.Mesh(tg, wet); thread.frustumCulled = false; thread.userData.noSkin = true; const beads = [0, 1, 2].map(() => { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 9, 7), wet); b.userData.noSkin = true; b.frustumCulled = false; return b; });
  const root = new THREE.Group(); root.userData.noSkin = true; root.add(thread, ...beads); const S = { sag: 0.10, sagV: 0, sway: 0, swayV: 0, join: 0 }, a = V3(), b = V3(), c = V3(), d = V3(), n = V3(), at = (k, o) => { o.copy(a).lerp(b, k); const h = 4 * k * (1 - k); o.y -= S.sag * h; o.z += S.sway * h; return o; };
  return {
    faces, root, S, own,
    /** A, B: where the thread is tied on the left and on the right pistol, in the space of root's parent. */
    update(t, dt, A, B, { shot = 99, join = 0, thick = 1 }) {
      dt = Math.min(dt, 0.05);   // the spring must not blow up on a long frame
      a.copy(A); b.copy(B); const L = a.distanceTo(b), want = clamp(0.30 - L * 0.32, 0.03, 0.16) * (1 - 0.7 * join); S.sagV += ((want - S.sag) * 90 - S.sagV * 6 + (shot < 0.05 ? 5 : 0)) * dt; S.sag += S.sagV * dt; S.swayV += (-S.sway * 60 - S.swayV * 4 + Math.sin(t * 1.3) * 0.4) * dt; S.sway += S.swayV * dt;
      for (let i = 0; i < TH; i++) { const k = i / (TH - 1); at(k, c); at(Math.min(1, k + 0.02), d).sub(at(Math.max(0, k - 0.02), n)).normalize(); const r = thick * (0.0011 + 0.0007 * Math.exp(-14 * Math.min(k, 1 - k)) + 0.0004 * Math.sin(k * 40 - t * 5)); n.set(-d.y, d.x, 0).normalize(); const bx = d.y * n.z - d.z * n.y, by = d.z * n.x - d.x * n.z, bz = d.x * n.y - d.y * n.x; for (let j = 0; j < TS; j++) { const q = j / TS * 6.283, cs = Math.cos(q), sn = Math.sin(q), o = (i * TS + j) * 3; tn[o] = n.x * cs + bx * sn; tn[o + 1] = n.y * cs + by * sn; tn[o + 2] = n.z * cs + bz * sn; tp[o] = c.x + tn[o] * r; tp[o + 1] = c.y + tn[o + 1] * r; tp[o + 2] = c.z + tn[o + 2] * r; } }
      tg.attributes.position.needsUpdate = tg.attributes.normal.needsUpdate = true; beads.forEach((o, i) => { const k = (t * (0.16 + 0.03 * i) + i * 0.37) % 1; at(i % 2 ? 1 - k : k, o.position); const s = thick * 0.0026 * Math.sin(Math.PI * k); o.scale.set(s, s * 1.5, s); });
    },
  };
}
export { loadGrowthKit };
export const ready = () => !!kit;
