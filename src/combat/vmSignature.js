// The two signature Condemned. VICTORIA keeps a creature: an eye flayed out of an angel, with six wings of knives, lids of iron and the end of its own spine.
// It sits on the left of the weapon and judges the hand (state.n, the streak): bored it turns away, pleased it opens and burns, on a VERDICT it strikes the air.
// Looked at (state.look, or drawn), it tears itself off, hangs before the face, opens, and goes back. SAYONARA is one demon in two pistols: half a head on each,
// threads of blood between them, lilies that open with his petals; looked at, the halves tear loose, meet, and are parted again. Both work in the hands and in the hall.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Growth, V3, basis, kit, loadGrowthKit, material, tube } from './vmGrowth.js';
import { eyeMaterial } from './vmEye.js';
import { feather, petal } from './vmCondemned.js';
import { SKIN } from './vmTime.js';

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
  const S = { open: 0, burn: 0, lid: 0, off: 0, seen: 0, flight: -1, len: 3.4, flap: 0, n: 0, last: 99, sac: V3(), sacT: 0, pupil: 0.3, wake: 0, watch: 0, watchT: 2, on: 1, peek: -1, peekT: 6, bl: 1, blT: 2 };
  const pq = new THREE.Quaternion(), hq = new THREE.Quaternion(), tq = new THREE.Quaternion(), pp = V3(), hp = V3(), v = V3(), w = V3(), M = I4(), sc = V3();
  const face = (from, to, out) => out.setFromRotationMatrix(M.lookAt(to, from, UP));   // +z toward `to`
  return {
    root, S, side,
    /** It takes off, shows itself and returns (sec long); land(), on a shot, has it off the sight within a quarter of a second. */
    fly(sec = 3.4) { S.flight = 0; S.len = sec; }, land() { if (S.flight >= 0 && S.len > 1) { S.flight = Math.max(S.flight, 0.78); S.len = 1; } },
    /** gun: matrix of the weapon root in the space of `root`'s parent; eye: where the player's eye is there; hover: { p, s } the place before the face; n: streak 0..30 or null; verdict: seconds since the last one; shot: likewise. */
    update(t, dt, { gun, eye, hover, n = 14, verdict = 99, shot = 99, perch = [-0.062, 0.096, -0.208], carry = null }) {
      if (carry) S.peek = Math.max(S.peek, 0.3);
      if (S.flight >= 0) { S.flight += dt / S.len; if (S.flight >= 1) S.flight = -1; }
      const F = S.flight, air = F < 0 ? 0 : ease(F / 0.16) * (1 - ease((F - 0.8) / 0.2)), show = F < 0 ? 0 : ease((F - 0.13) / 0.2) * (1 - ease((F - 0.74) / 0.16)), gaze = F < 0 ? 0 : ease((F - 0.36) / 0.05) * (1 - ease((F - 0.8) / 0.08));
      S.n = damp(S.n, n, 5, dt); const bored = clamp((8 - S.n) / 6), glad = clamp((S.n - 18) / 8), hit = verdict < 1.1 ? Math.sin(Math.PI * ease(verdict / 1.1)) : 0;
      // on the perch it is awake: it stares, looks away, stares again, blinks, and now and then lifts itself off to see your face
      const calm = F < 0 && shot > 2.5, fed = clamp(SKIN.kill.value); S.watchT -= dt; if (S.watchT <= 0) { S.on = S.on ? 0 : 1; S.watchT = S.on ? 1.6 + Math.random() * 2.6 : 0.7 + Math.random() * (0.8 + 1.6 * bored); } S.watch = damp(S.watch, S.on, 10, dt);
      S.blT -= dt; if (S.blT <= 0) { S.bl = 0; S.blT = Math.random() < 0.3 ? 0.32 : 1.6 + Math.random() * 3; } S.bl = Math.min(1, S.bl + dt / 0.24); const blink = Math.sin(Math.PI * S.bl);
      if (S.peek < 0) { S.peekT = calm ? S.peekT - dt : Math.max(S.peekT, 3); if (S.peekT <= 0) { S.peek = 0; S.peekT = 8 + Math.random() * 7; } } else { S.peek += dt / 3.0; if (S.peek >= 1 || !calm) S.peek = -1; }
      S.up = damp(S.up ?? 0, S.peek < 0 ? 0 : ease(S.peek / 0.18) * (1 - ease((S.peek - 0.78) / 0.22)), S.peek < 0 ? 8 : 30, dt); const up1 = S.up;
      S.open = damp(S.open, Math.max(show, 0.55 * up1, 0.10 + 0.34 * glad - 0.1 * bored + 0.55 * hit), show > S.open ? 9 : 7, dt); S.burn = damp(S.burn, clamp(Math.max(gaze * 0.95, glad * 0.8, hit * 1.1, fed * 0.8, 0.25 * up1)), 6, dt); S.lid = damp(S.lid, F >= 0 && F < 0.36 ? 0 : Math.max(gaze, (0.62 - 0.22 * bored * (1 - S.watch) + 0.3 * glad + hit * 0.3 + 0.25 * up1 + 0.25 * fed) * (1 - 0.95 * blink)) * (shot < 0.12 ? 0.75 : 1), gaze > 0.3 ? 30 : S.bl < 1 ? 40 : 11, dt);
      // the body: on its perch, or in the air
      gun.decompose(pp, pq, sc); const k = sc.x; pp.set(perch[0], perch[1], perch[2]); S.carry = damp(S.carry ?? 0, carry ? 1 : 0, carry ? 14 : 8, dt); if (carry) S.held = (S.held ??= V3()).copy(carry.p).add(v.set(-0.045, 0.085, 0.01)); if (S.carry > 0.002 && S.held) pp.lerp(S.held, S.carry); pp.applyMatrix4(gun); w.copy(eye); v.set(-1, 0.25, -1.4).applyQuaternion(pq).add(pp); w.lerp(v, clamp((1 - S.watch) * (0.45 + 0.4 * bored) + (shot < 0.5 ? 0.35 : 0)) * (1 - up1)); pp.addScaledVector(v.set(-0.35, 1, 0.45).applyQuaternion(pq), 0.034 * k * up1 + 0.0015 * k * Math.sin(t * 2.3)); pp.y += 0.004 * k * Math.sin(t * 6.1) * up1; face(pp, w, tq); hq.copy(pq).slerp(tq, 0.93); if (up1 > 0.01) hq.multiply(new THREE.Quaternion().setFromAxisAngle(v.set(0, 0, 1), 0.55 * up1 * Math.sin((S.peek < 0 ? 0 : S.peek) * 9.5)));
      hp.set(hover.p.x + Math.sin(t * 1.1) * 0.006, hover.p.y + Math.sin(t * 1.7) * 0.007 + Math.sin(t * 5.2) * 0.004 * show, hover.p.z + 0.05 * bump(F, 0.40, 0.05)); face(hp, eye, tq); tq.multiply(new THREE.Quaternion().setFromAxisAngle(v.set(0, 0, 1), 0.10 * Math.sin(t * 0.9) + 0.35 * bump(F, 0.2, 0.08)));
      const arc = Math.sin(Math.PI * air) * 0.06; root.position.copy(pp).lerp(hp, air); root.position.y += arc; root.quaternion.copy(hq).slerp(tq, air); root.scale.setScalar(k * (0.98 + (hover.s / k - 0.98) * air)); const tremble = F >= 0 && F < 0.1 ? 0.0022 : shot < 0.1 ? 0.0014 : 0; if (tremble) root.position.add(v.set(Math.sin(t * 91), Math.sin(t * 77 + 1), Math.sin(t * 83 + 2)).multiplyScalar(tremble));
      halo.rotation.z = t * (0.25 + 1.4 * S.burn); halo.scale.setScalar(0.55 + 0.6 * S.open + 0.08 * S.burn);
      lids.forEach((o, i) => { o.rotation.x = (i ? 1 : -1) * (0.02 + 1.12 * S.lid); });
      const beat = Math.sin(t * (2.4 + 3 * show)) * (0.05 + 0.10 * show + 0.16 * up1) + hit * 0.5 * Math.sin(verdict * 9);
      for (const q of wings) {   // on the perch the right wing keeps closed: it would cover the sight
        const o = clamp(S.open * (q.e > 0 ? 0.35 + 0.65 * Math.max(air, 0.5 * up1) : 1) + 0.02 * Math.sin(t * 1.7 + q.row)), [x, y, z] = REST[q.row], b = beat * (q.row === 1 ? 0.8 : 1), c = 1 - o;
        q.arm.position.set(q.e * x, y, z); const up = [0.42, 1.12, -0.62][q.row], dn = [-1.25, -1.05, -1.42][q.row]; q.arm.rotation.set(0, q.e * (c * 0.95 - 0.12 * o + b * 0.6), q.e * (dn * c + up * o + b)); q.hand.rotation.set(0, q.e * (-c * 0.35 + b * 0.5), q.e * (-0.85 * c + [-0.35, 0.05, -0.25][q.row] * o - b * 0.6)); q.arm.scale.setScalar(0.5 + 0.5 * ease(Math.max(air, S.open * 1.3 - 0.2))); if (!q.row) q.u.fold.value = c;   // folded small: it must not cut the sleeve of the hand under it
        if (!q.row) q.u.burn.value = S.burn;
      }
      // the eye itself
      S.sacT -= dt; if (S.sacT <= 0) { S.sacT = 0.3 + Math.random() * (gaze ? 0.5 : 1.6); S.sac.set((Math.random() - 0.5) * 0.62, (Math.random() - 0.5) * 0.36, 0); } if (gaze > 0.5) S.sac.multiplyScalar(0.9);
      ball.rotation.x = damp(ball.rotation.x, -S.sac.y, 24, dt); ball.rotation.y = damp(ball.rotation.y, S.sac.x, 24, dt); S.pupil = damp(S.pupil, F >= 0.34 && F < 0.42 ? 0.95 : gaze ? 0.12 + 0.06 * Math.sin(t * 6) : shot < 0.3 ? 0.03 : 0.3 + 0.35 * up1 + 0.10 * Math.sin(t * 0.8) - 0.18 * fed, 9, dt); U.uPupil.value = clamp(S.pupil); U.uRage.value = clamp(S.burn); U.uT.value = t;
    },
  };
}

// ---- the pair ----------------------------------------------------------------------------------
const TH = 22, TS = 5;
/** A wet thread between two points: one bent tube, rebuilt by hand every frame, on a spring. */
export function strand(mat, want0, seed) {
  const g = new THREE.BufferGeometry(), P = new Float32Array(TH * TS * 3), N = new Float32Array(TH * TS * 3), I = []; for (let i = 0; i < TH - 1; i++) for (let j = 0; j < TS; j++) { const a = i * TS + j, b = i * TS + (j + 1) % TS; I.push(a, b, a + TS, b, b + TS, a + TS); } g.setIndex(I); g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3).setUsage(THREE.DynamicDrawUsage));
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.userData.noSkin = true; const s = { sag: want0, sagV: 0, sway: 0, swayV: 0 }, a = V3(), b = V3(), c = V3(), d = V3(), n = V3(), at = (k, o) => { o.copy(a).lerp(b, k); const h = 4 * k * (1 - k); o.y -= s.sag * h; o.z += s.sway * h; return o; };
  return { mesh, at, set(A, B, want, thick, t, dt, kick) {
    mesh.visible = thick > 0.02; a.copy(A); b.copy(B); s.sagV += ((want - s.sag) * 90 - s.sagV * 6 + (kick ? 5 : 0)) * dt; s.sag += s.sagV * dt; s.swayV += (-s.sway * 60 - s.swayV * 4 + Math.sin(t * 1.3 + seed) * 0.4) * dt; s.sway += s.swayV * dt; if (!mesh.visible) return;
    for (let i = 0; i < TH; i++) { const k = i / (TH - 1); at(k, c); at(Math.min(1, k + 0.02), d).sub(at(Math.max(0, k - 0.02), n)).normalize(); const r = thick * (0.0011 + 0.0007 * Math.exp(-14 * Math.min(k, 1 - k)) + 0.0004 * Math.sin(k * 40 - t * 5 + seed)); n.set(-d.y, d.x, 0).normalize(); const bx = d.y * n.z - d.z * n.y, by = d.z * n.x - d.x * n.z, bz = d.x * n.y - d.y * n.x; for (let j = 0; j < TS; j++) { const q = j / TS * 6.283, cs = Math.cos(q), sn = Math.sin(q), o = (i * TS + j) * 3; N[o] = n.x * cs + bx * sn; N[o + 1] = n.y * cs + by * sn; N[o + 2] = n.z * cs + bz * sn; P[o] = c.x + N[o] * r; P[o + 1] = c.y + N[o + 1] * r; P[o + 2] = c.z + N[o + 2] * r; } }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; } };
}
/** One side (e) of a sculpt: cut down the middle, the cut is straight. */
function cutHalf(src, e) {
  const g = src.index ? src.toNonIndexed() : src.clone(), P = g.attributes.position, keep = [], h = new THREE.BufferGeometry(); for (let i = 0; i < P.count; i += 3) if ((P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) * e > 0) keep.push(i, i + 1, i + 2);
  for (const n of Object.keys(g.attributes)) { const a = g.attributes[n], s = a.itemSize, out = new Float32Array(keep.length * s); keep.forEach((i, k) => { for (let c = 0; c < s; c++) out[k * s + c] = a.getComponent(i, c); }); h.setAttribute(n, new THREE.BufferAttribute(out, s)); } const p = h.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) * e < 0) p.setX(i, 0); return h;
}
/** The face of the cut: the outline the sculpt has at x = 0, filled, darker to the middle. */
function section(src, e) {
  const C = [0.13, 0.13], NB = 40, R = new Float32Array(NB), P = src.attributes.position; for (let i = 0; i < P.count; i++) { if (Math.abs(P.getX(i)) > 0.03) continue; const y = P.getY(i) - C[0], z = P.getZ(i) - C[1], b = Math.floor((Math.atan2(y, z) / 6.2832 + 1) * NB) % NB; R[b] = Math.max(R[b], Math.hypot(y, z)); }
  for (let i = 0; i < NB; i++) if (!R[i]) R[i] = R[(i + NB - 1) % NB] || 0.26; const V = [], K = [], add = (i, k) => { const a = (i + 0.5) / NB * 6.2832, r = Math.min(R[(i + NB) % NB], 0.40) * k * 0.965; V.push(0, C[0] + Math.sin(a) * r, C[1] + Math.cos(a) * r); const g = k > 0.93 ? 1 : k > 0.85 ? 0.55 : 0.42 + 0.3 * Math.abs(Math.sin(i * 1.9 + k * 9)); K.push(g, g, g); }, L = [0, 0.35, 0.62, 0.86, 0.94, 1];
  for (let l = 0; l < 5; l++) for (let i = 0; i < NB; i++) { const q = e > 0 ? [[i, l], [i + 1, l + 1], [i, l + 1], [i, l], [i + 1, l], [i + 1, l + 1]] : [[i, l], [i, l + 1], [i + 1, l + 1], [i, l], [i + 1, l + 1], [i + 1, l]]; for (const [a, b] of q) add(a, L[b]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.computeVertexNormals(); return g;
}
const SEAT = [0.010, 0.128, 0.004], SEAT_S = 0.112, HINGE = -0.07;
export function makePair(env, { few = false } = {}) {
  const own = { fold: { value: 0 }, burn: { value: 0 } }, m = material(env, own); m.side = THREE.DoubleSide; const root = new THREE.Group(); root.userData.noSkin = true; const { m: em, U } = eyeMaterial(env);
  // half a demon each: a horn, an eye, three fangs; the cut is raw and it still bleeds
  const half = (e) => {
    const g = new THREE.Group(), jaw = new THREE.Group(), hair = new THREE.Group(); jaw.position.set(0, HINGE, 0); hair.position.set(0, 0.24, 0.10); g.add(jaw, hair);
    g.add(piece((G, put, q) => {
      put(cutHalf(kit.oniface, e), null, { c: 0xc4b498, r: 0.22 }); put(cutHalf(kit.oniup, e), null, { c: 0x8a6226, m: 1, r: 0.26 }); put(cutHalf(kit.onihorn, e), null, { c: 0x2a1c16, c2: 0x0a0607, m: 0.35, r: 0.28 });
      put(section(kit.oniface, e), null, { c: 0x6a1210, r: 0.18, k: 'throb', amp: 0.008 });   // what a cut head looks like from inside: a rim of bone, folds, a throat
      for (let i = 0; i < 6; i++) { const R = 0.075 + 0.036 * i, a0 = -0.35 - 0.1 * (i % 2), a1 = 3.35 + 0.12 * (i % 3), P = []; for (let j = 0; j <= 12; j++) { const a = a0 + (a1 - a0) * j / 12, r = R + 0.013 * Math.sin(j * 2.3 + i * 1.7); P.push(V3(-e * (0.004 + 0.006 * Math.sin(j * 1.7 + i)), 0.17 + r * Math.sin(a) * 0.98, 0.15 - r * Math.cos(a) * 1.05)); } put(tube(P, (k) => 0.017 * (1 + 0.2 * Math.sin(k * 31 + i)), 6), null, { c: i % 2 ? 0x5a1c1a : 0x431014, r: 0.17 }); }
      for (let i = 0; i < 5; i++) put(tube([V3(-e * 0.005, 0.06 - 0.02 * i, 0.30 - 0.02 * i), V3(-e * 0.012, 0.01 - 0.028 * i, 0.10), V3(-e * 0.004, -0.02 - 0.02 * i, -0.12 + 0.03 * i)], (k) => 0.014 * (1 + 0.25 * Math.sin(k * 23 + i)), 5), null, { c: [0x2a0708, 0x5a100e][i % 2], r: 0.15 });
      for (let i = 0; i < 7; i++) { const y = 0.42 - i * 0.075, z = -0.20 - 0.14 * Math.sin(i * 0.5); put(tube([V3(0, y, z), V3(-e * 0.012, y - 0.07, z - 0.02), V3(-e * 0.006, y - 0.16 - 0.14 * G.r(), z + 0.01)], (k) => 0.013 * (1 - 0.55 * k + 0.5 * Math.exp(-(((k - 0.92) / 0.06) ** 2))), 5), null, { c: 0x4a0307, r: 0.1 }); }   // it runs down the edge
      put(new THREE.SphereGeometry(1, 14, 10, e > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI).scale(0.27, 0.33, 0.33), I4().makeTranslation(0, 0.13, 0.13), { c: 0x080304, r: 0.8 });
      for (let i = 0; i < 8; i++) put(tube([V3(e * (0.03 + 0.030 * i), -0.02, 0.10), V3(e * (0.05 + 0.028 * i), -0.30, 0.13 - 0.02 * (i % 3)), V3(e * (0.05 + 0.022 * i), -0.60, 0.10), V3(e * (0.02 + 0.02 * i), -0.78 - 0.24 * G.r(), 0.02 + 0.03 * (i % 2))], (k) => 0.030 * (1 - 0.30 * k) * Math.sqrt(1 - k ** 5) * (1 + 0.16 * Math.sin(k * 21 + i)) + 0.001, 6), null, { c: [0x2a0808, 0x120a0a, 0x4a100e][i % 3], r: 0.22 });   // the neck: cords that go on into the frame
      for (let i = 0; i < 4; i++) put(kit.vert, basis(V3(0, 1, 0.1), V3(0, 0, -1)).setPosition(e * 0.02, -0.28 - 0.17 * i, 0.20 - 0.03 * i).scale(V3(0.24, 0.24, 0.24)), { c: 0x8a7a5e, r: 0.42 });
      if (kit.oniface) for (const [x, y, w, l] of [[0.33, 0.62, 0.10, 0.36], [0.30, 0.50, 0.075, 0.27]]) G.paper({ q, p: V3(e * x, y, -0.02), n: V3(e * 0.5, 0, -0.85), d: V3(e, 0, 0) }, w, l);   // names, tied to the horn
      put(new THREE.TorusGeometry(0.062, 0.012, 6, 16), I4().makeRotationZ(-e * 0.7).multiply(I4().makeRotationX(1.4)).setPosition(e * 0.215, 0.485, -0.052), { c: 0x6a0a10, r: 0.5 });
    }, m, 31 + e));
    jaw.add(piece((G, put) => { const D = I4().makeTranslation(0, -HINGE, 0); put(cutHalf(kit.onijaw, e), D, { c: 0xb4a286, r: 0.24 }); put(cutHalf(kit.onilow, e), D, { c: 0x8a6226, m: 1, r: 0.26 }); put(cutHalf(kit.onitongue, e), D, { c: 0x5a060c, r: 0.12 }); for (let i = 0; i < 4; i++) put(tube([V3(e * (0.27 - 0.02 * i), 0.05, 0.02 + 0.05 * i), V3(e * (0.25 - 0.02 * i), -0.08, 0.0 + 0.04 * i), V3(e * (0.21 - 0.02 * i), -0.22, -0.06 + 0.03 * i)], 0.017, 5), null, { c: 0x4a0a0c, r: 0.2 }); }, m, 41 + e));
    hair.add(piece((G, put) => { for (let i = 0; i < (few ? 12 : 34); i++) { const a = -0.5 + 2.0 * G.r(), s = 0.10 + 0.9 * G.r(), p = V3(e * 0.31 * s, 0.24 * Math.cos(a) * (1.2 - s * 0.7), 0.05 + 0.26 * Math.sin(a) + 0.05), L = 0.7 + 0.75 * G.r(), d = V3(e * (0.15 + 0.5 * s), 0.20 + 0.45 * G.r() - 0.3 * s, 0.9); put(tube([V3(0, 0, 0), V3(0.05, 0.3, 0.10), V3(-0.04, 0.65, 0.05), V3(0.03, 1, -0.10)], (k) => 0.0145 * (1 - k * k) + 0.002, 4), basis(d, V3(0, 1, 0)).setPosition(p).scale(V3(L, L, L)), { c: 0x060405, c2: i % 4 ? 0x0c0708 : 0x3a060a, r: 0.4, k: 'wisp', amp: 0.16 * L }); } }, m, 51 + e));
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.098, 24, 18), em); ball.position.set(e * 0.150, 0.070, -0.172); ball.userData.noSkin = true; ball.frustumCulled = false; g.add(ball); root.add(g); return { e, g, jaw, hair, ball, open: 0.1, bite: 9 };
  };
  const H = [half(1), half(-1)];   // [of the left pistol, of the right one]
  // what opens behind him while he is whole: a wreath of the flower that grows where people part
  const wo = { fold: { value: 1 }, burn: { value: 0 } }, wm = material(env, wo); wm.side = THREE.DoubleSide; const wreath = piece((G, put) => { const n = few ? 7 : 11; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + 0.2, c = V3(Math.cos(a) * 0.62, 0.14 + Math.sin(a) * 0.62, 0.22), up = V3(Math.cos(a), Math.sin(a), -0.55).normalize(), s = 0.24 + 0.07 * (i % 2);
      put(tube([V3(Math.cos(a) * 0.2, 0.14 + Math.sin(a) * 0.2, 0.25), V3(Math.cos(a + 0.2) * 0.42, 0.14 + Math.sin(a + 0.2) * 0.42, 0.27), c], (k) => 0.016 * (1 - 0.4 * k), 5), null, { c: 0x140c08, r: 0.5 });
      for (let j = 0; j < 7; j++) { const w = j / 7 * 6.283 + G.r() * 0.3, B = basis(up, V3(0.3, 0.1, 1)), out = V3(Math.cos(w), 0, Math.sin(w)).applyMatrix4(B).normalize(), ax = V3().crossVectors(up, out).normalize(), M = I4().makeBasis(ax, up, out).setPosition(c).scale(V3(s, s, s)); put(petal(), M, { c: 0x40020a, c2: 0x8a0c14, r: 0.35, k: 'petal', amp: 1.6 + 0.5 * G.r(), axis: ax, pivot: c, phase: j }); if (j < 5) put(tube([V3(0, 0, 0), V3(0, 0.6, 0.55), V3(0, 1.35, 0.75 + 0.2 * G.r())], (k) => 0.018 * (k > 0.93 ? 2.6 : 1), 4), M, { c: 0x5a0810, c2: 0x8a3020, r: 0.4, k: 'petal', amp: 0.7, axis: ax, pivot: c, phase: j + 3 }); } } }, wm, 61);
  wreath.visible = false; root.add(wreath);
  const wet = new THREE.MeshStandardMaterial({ color: 0x5a0408, roughness: 0.12, metalness: 0, envMap: env ?? null, envMapIntensity: 1.2 }), T = [strand(wet, 0.1, 0), strand(wet, 0.13, 2.4), strand(wet, 0.05, 1), strand(wet, 0.05, 4)], beads = [0, 1, 2].map(() => { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 9, 7), wet); b.userData.noSkin = true; b.frustumCulled = false; return b; }); root.add(...T.map((q) => q.mesh), ...beads);
  const S = { flight: -1, len: 3.6, n: 0, burn: 0, join: 0, slam: 0, sac: V3(), sacT: 0, pupil: 0.3 }, A = V3(), B = V3(), v = V3(), w = V3(), p0 = V3(), p1 = V3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), tq = new THREE.Quaternion(), sc = V3(), M = I4(), W = [V3(), V3()], look = (from, to, out) => out.setFromRotationMatrix(M.lookAt(from, to, UP));   // -z toward `to`
  return {
    root, S, own, halves: H,
    /** The halves leave the pistols, meet before the face, and are parted again (sec long). land(): back on the frames within a quarter of a second. */
    fly(sec = 3.6) { S.flight = 0; S.len = sec; S.slam = 0; }, land() { if (S.flight >= 0 && S.len > 1) { S.flight = Math.max(S.flight, 0.80); S.len = 1; } },
    /** guns: matrices of the [left, right] pistol in the space of root's parent; eye, hover: as for the angel; n: petals held 0..1; shots: seconds since the last shot of each. */
    update(t, dt, { guns, eye, hover = null, n = 0.4, shots = [99, 99], thick = 1 }) {
      dt = Math.min(dt, 0.05); if (S.flight >= 0) { S.flight += dt / S.len; if (S.flight >= 1) S.flight = -1; }   // a spring must not blow up on a long frame
      // at rest the halves talk to each other, and laugh when something dies
      if (S.flight < 0) { S.talkT = (S.talkT ?? 5) - dt; if (S.talkT <= 0) S.talkT = 6 + Math.random() * 7; } S.talk = damp(S.talk ?? 0, Math.max(clamp(SKIN.kill.value * 1.3), S.flight < 0 && S.talkT < 2 && Math.min(...shots) > 2 ? 1 : 0), 7, dt);
      const F = hover ? S.flight : -1, air = F < 0 ? 0 : ease(F / 0.17) * (1 - ease((F - 0.81) / 0.19)), join = F < 0 ? 0 : clamp((F - 0.31) / 0.05) ** 3 * (1 - ease((F - 0.73) / 0.05)), roar = F < 0 ? 0 : ease((F - 0.37) / 0.05) * (1 - ease((F - 0.70) / 0.06));
      if (join > 0.95 && !S.slam) S.slam = 1; S.join = join; S.n = damp(S.n, n, 5, dt); S.burn = damp(S.burn, clamp(Math.max(roar, (S.n - 0.55) * 1.6)), 6, dt); own.burn.value = S.burn;
      wreath.visible = join > 0.5; wo.fold.value = damp(wo.fold.value, join > 0.95 && F < 0.70 ? 0.08 : 1, join > 0.95 ? 5 : 9, dt);
      S.sacT -= dt; if (S.sacT <= 0) { S.sacT = 0.25 + Math.random() * 1.5; S.sac.set((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.3, 0); } if (join > 0.5) S.sac.multiplyScalar(0.85);
      H.forEach((h, i) => {
        const side = i ? 1 : -1, shot = shots[i], k0 = shot < 0.5 ? Math.exp(-shot * 13) : 0; guns[i].decompose(p0, q0, sc); const k = sc.x; v.set(side * SEAT[0], SEAT[1] + 0.006 * k0, SEAT[2] + 0.016 * k0).applyMatrix4(guns[i]);
        look(v, eye, q1); tq.setFromAxisAngle(UP, Math.PI); q0.multiply(tq); q0.slerp(q1, 0.62); tq.setFromAxisAngle(w.set(1, 0, 0), -0.10 + 0.5 * k0 + 0.03 * Math.sin(t * 1.3 + i)); q0.multiply(tq); tq.setFromAxisAngle(UP, side * -0.42 * S.talk * (1 - air)); q0.multiply(tq); tq.setFromAxisAngle(w.set(0, 0, 1), side * (0.16 + 0.05 * Math.sin(t * 0.9 + i * 2) + 0.12 * S.talk * Math.sin(t * 5.3 + i * 2))); q0.multiply(tq);
        let s = k * SEAT_S; if (air > 0) {   // they circle one another, look into each other's cut, and slam shut
          const gap = (1 - join) * (0.085 + 0.035 * Math.sin(Math.PI * clamp(F / 0.31))) * (F > 0.5 ? 1.4 : 1); w.copy(hover.p); look(w, eye, q1); p1.set(-side * gap, 0.012 * Math.sin(t * 2.1 + i * 2) * (1 - join) + 0.004 * Math.sin(t * 1.6), join * 0.0 + (1 - join) * side * 0.02).applyQuaternion(q1).add(w); tq.setFromAxisAngle(UP, -side * (1 - join) * 0.62); q1.multiply(tq); tq.setFromAxisAngle(w.set(1, 0, 0), 0.16 * roar); q1.multiply(tq);
          if (roar > 0) p1.add(w.set(Math.sin(t * 71), Math.sin(t * 83 + 1), 0).multiplyScalar(0.0016 * roar)); if (join > 0) p1.addScaledVector(w.set(0, 0, -1).applyQuaternion(q1), 0.05 * bump(F, 0.40, 0.04)); v.lerp(p1, air); v.y += Math.sin(Math.PI * air) * 0.05; q0.slerp(q1, air); s += (hover.s * 0.150 - s) * air; }
        if (F >= 0 && F < 0.1) v.add(w.set(Math.sin(t * 91 + i), Math.sin(t * 77), 0).multiplyScalar(0.002)); h.g.position.copy(v); h.g.quaternion.copy(q0); h.g.scale.setScalar(s);
        const want = Math.max(roar * (0.62 + 0.05 * Math.sin(t * 31)), 0.05 + 0.24 * S.n + 0.03 * Math.sin(t * 1.9 + i), S.talk > 0 ? S.talk * (0.20 + 0.18 * Math.sin(t * 17 + i * 1.6)) : 0, shot < 0.09 ? 0.62 : 0, F >= 0 && F < 0.30 ? 0.22 : 0); h.open = damp(h.open, want, want > h.open ? 40 : 13, dt); h.jaw.rotation.x = -h.open + 0.30;   // sculpted open: 0.30 shuts it
        const up = Math.max(roar, 0.6 * S.n); h.hair.rotation.x = 0.35 - 0.75 * up; h.hair.scale.setScalar(0.85 + 0.35 * up); h.ball.rotation.set(-S.sac.y, Math.PI + S.sac.x, 0); W[i].set(0, -0.55, 0.05).applyMatrix4(M.compose(v, q0, sc.setScalar(s)));
        if (join > 0.5 && !i) { wreath.position.copy(p1); wreath.quaternion.copy(q1); wreath.scale.setScalar(s * (0.6 + 0.4 * join)); }
      });
      S.pupil = damp(S.pupil, roar ? 0.08 + 0.05 * Math.sin(t * 7) : Math.min(...shots) < 0.3 ? 0.04 : 0.35 - 0.2 * S.n, 9, dt); U.uPupil.value = clamp(S.pupil); U.uRage.value = clamp(0.25 + S.burn); U.uT.value = t;
      A.set(0, -0.022, -0.143).applyMatrix4(guns[0]); B.set(0, -0.022, -0.143).applyMatrix4(guns[1]); const L = A.distanceTo(B), sag = clamp(0.30 - L * 0.32, 0.03, 0.16), kick = Math.min(...shots) < 0.05; T[0].set(A, B, sag, thick, t, dt, kick); T[1].set(A, B, sag * 1.35 + 0.012, few ? 0 : thick * 0.6, t, dt, kick);
      for (let i = 0; i < 2; i++) { v.set(0, 0.03, 0.0).applyMatrix4(guns[i]); T[2 + i].set(v, W[i], 0.012, thick * 1.3 * clamp(air * 3), t, dt, false); }
      beads.forEach((o, i) => { const k = (t * (0.16 + 0.03 * i) + i * 0.37) % 1; T[0].at(i % 2 ? 1 - k : k, o.position); const s = thick * 0.0026 * Math.sin(Math.PI * k); o.scale.set(s, s * 1.5, s); });
    },
  };
}
export { loadGrowthKit };
export const ready = () => !!kit;
