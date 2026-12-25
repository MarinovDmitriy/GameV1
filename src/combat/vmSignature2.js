// The second pair of signature Condemned. VICTORIA has an audience: dead hands in torn cuffs that sit on her, drum their fingers, and applaud a hand that does not miss.
// Looked at, they cover a face, and take themselves away from it. SAYONARA is haunted: on either pistol sits one drowned woman behind her hair, the same one twice.
// His petals part the hair; looked at, she comes up out of both, puts her foreheads together to say goodbye, and then sees you.
// Same interface as the angel and the pair in vmSignature.js; sculpted by tools/skins/ghost.py.
import * as THREE from 'three';
import { V3, basis, kit, material, tube } from './vmGrowth.js';
import { eyeMaterial } from './vmEye.js';
import { petal } from './vmCondemned.js';
import { piece, makeAngel, makePair, strand } from './vmSignature.js';
import { SKIN } from './vmTime.js';

const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), span = (x, a, b, c, d) => ease((x - a) / (b - a)) * (1 - ease((x - c) / (d - c)));
const UP = V3(0, 1, 0), X = V3(1, 0, 0), Z = V3(0, 0, 1), Q = () => new THREE.Quaternion(), HINGE = V3(0, -0.13, 0.10);

/** Her face: one unit tall, looks along -z. o: { c, c2 skin, lip, few }. jaw(a) opens it, a in radians. */
function woman(m, em, o) {
  const g = new THREE.Group(), jaw = new THREE.Group(), eyes = []; jaw.position.copy(HINGE); g.add(jaw);
  g.add(piece((G, put) => {
    put(kit.ghostface, null, { c: o.c, c2: o.c2, r: o.r ?? 0.3, k: 'skin' }); put(new THREE.SphereGeometry(1, 18, 12).scale(0.262, 0.36, 0.25), new THREE.Matrix4().makeTranslation(0, 0.03, 0.02), { c: 0x050203, r: 0.95 });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = s * (0.10 + 0.030 * i), L = 0.16 + 0.10 * G.r(); put(tube([V3(x, 0.028, -0.232 + 0.012 * i), V3(x + s * 0.012, -0.05, -0.222 + 0.022 * i), V3(x + s * 0.004, 0.02 - L, -0.200 + 0.045 * i)], (k) => 0.0050 * (1 - 0.6 * k), 5), null, { c: o.tear, r: 0.12 }); }   // what ran from the eyes
    for (const s of [-1, 1]) { const P = [[0.0, -0.206, -0.258], [0.07, -0.203, -0.246], [0.15, -0.186, -0.205], [0.23, -0.142, -0.135], [0.295, -0.085, -0.045]].map(([x, y, z]) => V3(s * x, y, z)); put(tube(P, (k) => 0.0055 * (1 - 0.4 * k) * (1 + 0.3 * Math.sin(k * 40)), 5), null, { c: o.lip, r: 0.16 }); }   // the edge of the cut
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const k = 0.35 + i * 0.17, x = s * (0.30 * k), y = -0.21 + 0.13 * k * k, z = -0.262 + 0.225 * k * k; put(tube([V3(x, y + 0.028, z + 0.004), V3(x * 1.02, y - 0.01, z - 0.012), V3(x * 1.03, y - 0.045 - 0.05 * G.r(), z + 0.004)], () => 0.0034, 4), null, { c: 0x080506, r: 0.6 }); }   // it was sewn up once
  }, m, o.seed));
  jaw.add(piece((G, put) => { const D = new THREE.Matrix4().makeTranslation(-HINGE.x, -HINGE.y, -HINGE.z); put(kit.ghostjaw, D, { c: o.c, c2: o.c, r: o.r ?? 0.3, k: 'skin' }); put(new THREE.SphereGeometry(1, 14, 8, 0, 6.2832, 1.5, 1.6).scale(0.17, 0.20, 0.20), D.clone().multiply(new THREE.Matrix4().makeTranslation(0, -0.20, -0.02)), { c: 0x0a0204, r: 0.5 });
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) put(tube([V3(s * (0.05 + 0.055 * i), -0.215 + 0.013 * i * i, -0.245 + 0.045 * i), V3(s * (0.055 + 0.055 * i), -0.30 - 0.05 * G.r(), -0.250 + 0.05 * i)], (k) => 0.0052 * (1 - 0.7 * k), 5), D, { c: o.lip, r: 0.12 }); }, m, o.seed + 1));
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.058, 22, 16), em); b.position.set(s * 0.125, 0.058, -0.158); b.userData.noSkin = true; b.frustumCulled = false; g.add(b); eyes.push(b); }
  return { g, jaw, eyes, look(x, y) { for (const b of eyes) b.rotation.set(-y, Math.PI + x, 0); }, open(a) { jaw.rotation.x = -a; } };
}
const toward = (from, to, out, M) => out.setFromRotationMatrix(M.lookAt(from, to, UP));   // -z to `to`

// ---- the audience --------------------------------------------------------------------------------
// where a hand sits (never on her name, z -0.10 .. 0.02): place on the weapon, where its fingers point, where its palm looks, size
const SEATS = [[[-0.052, 0.040, -0.170], [0.25, 0.75, -0.6], [1, 0.2, 0.1]], [[-0.040, 0.004, 0.125], [0.1, 0.9, -0.35], [1, 0.15, 0.15]], [[-0.046, 0.052, -0.265], [0.35, 0.85, 0.2], [1, 0.1, 0]], [[-0.042, 0.035, -0.350], [0.3, 0.8, -0.5], [1, 0.1, 0]],
  [[0.046, 0.045, -0.115], [-0.3, 0.8, -0.5], [-1, 0.2, 0.1]], [[0.044, 0.048, -0.245], [-0.35, 0.85, 0.2], [-1, 0.1, 0]], [[0.044, 0.040, -0.180], [-0.3, 0.85, 0.1], [-1, 0.1, 0]], [[0.042, 0.030, -0.340], [-0.3, 0.8, -0.5], [-1, 0.1, 0]]];
export function makeOvation(env, { few = false } = {}) {
  const root = new THREE.Group(), own = { fold: { value: 0 }, burn: { value: 0 } }, m = material(env, own); m.side = THREE.DoubleSide; root.userData.noSkin = true; const { m: em, U } = eyeMaterial(env, 1), M = new THREE.Matrix4();
  const cuff = (put, G) => { for (let i = 0; i < 2; i++) put(new THREE.CylinderGeometry(0.088 - 0.012 * i, 0.112 - 0.02 * i, 0.10, 14, 1, true), new THREE.Matrix4().makeTranslation(0.01, -0.36 - 0.03 * i, 0.014), { c: i ? 0x8d8272 : 0x120a16, r: i ? 0.7 : 0.45 }); put(new THREE.SphereGeometry(0.018, 8, 6), new THREE.Matrix4().makeTranslation(0.02, -0.35, 0.115), { c: 0x9a7436, m: 1, r: 0.25 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + G.r(), x = 0.01 + Math.cos(a) * 0.10, z = 0.014 + Math.sin(a) * 0.10, L = 0.18 + 0.22 * G.r(); put(tube([V3(0, 0, 0), V3(0.05, 0.4, 0.03), V3(-0.04, 0.75, -0.02), V3(0.03, 1, 0.04)], (k) => 0.05 * (1 - k) + 0.01, 4), basis(V3(0.1 * Math.cos(a), -1, 0.1 * Math.sin(a)), Z).setPosition(x, -0.40, z).scale(V3(L, L, L)), { c: 0x120a16, c2: 0x2a0a18, r: 0.6, k: 'wisp', amp: 0.05 }); } };
  const mesh = [0, 1].map((v) => piece((G, put) => { put(kit.ghosthand, null, { c: 0x33181c, c2: v ? 0xb4aeb2 : 0x948c96, r: 0.36, k: 'skin' }); cuff(put, G); }, m, 61 + v));
  const hands = SEATS.slice(0, few ? 6 : 8).map(([p, f, n], i) => { const g = new THREE.Group(), q = mesh[i % 2].clone(); q.userData = { noSkin: true }; q.frustumCulled = false; const s = n[0] > 0 ? 1 : -1; q.scale.x = s; g.add(q); root.add(g); return { g, s, i, p: V3(...p), q: Q().setFromRotationMatrix(basis(V3(...f).normalize(), V3(...n).normalize().negate())), pos: V3(), rot: Q(), hop: 9, tap: 0, tapT: i * 0.7, to: i }; });
  const face = woman(m, em, { c: 0xd0c6b8, c2: 0xe6ded2, lip: 0x7a0a12, tear: 0x16080c, r: 0.2, seed: 71 }); root.add(face.g);
  face.g.add(piece((G, put) => {   // a clown's ruff, and what is left of a wig
    for (let r = 0; r < 2; r++) for (let i = 0; i < (few ? 12 : 20); i++) { const n = few ? 12 : 20, a = i / n * 6.283 + r * 0.16, d = V3(Math.cos(a), Math.sin(a) * 0.9, 0.12 + 0.2 * r), c = V3(Math.cos(a) * 0.20, -0.16 + Math.sin(a) * 0.33, 0.13 + 0.05 * r), L = (0.40 - 0.08 * r) * (0.85 + 0.3 * G.r()); put(petal(), basis(d, V3(0, 0, i % 2 ? 1 : 0.55)).setPosition(c).scale(V3(L * 1.3, L, L)), { c: r ? 0x1a0c22 : 0x0c070e, c2: r ? 0x5a4a5e : 0x3a1428, r: 0.55, k: 'wisp', amp: 0.02 }); }
    for (let i = 0; i < (few ? 8 : 18); i++) { const a = (i / (few ? 8 : 18) - 0.5) * 2.5, p = V3(Math.sin(a) * 0.29, 0.10 + Math.cos(a) * 0.38, 0.0), L = 0.30 + 0.35 * G.r(); put(tube([V3(0, 0, 0), V3(0.12, 0.35, -0.05), V3(-0.06, 0.7, 0.12), V3(0.10, 1, 0.10)], (k) => 0.024 * (1 - k) + 0.004, 5), basis(V3(Math.sin(a), Math.cos(a) * 0.7, 0.5), Z).setPosition(p).scale(V3(L, L, L)), { c: 0x0a0607, c2: 0x2a0e14, r: 0.4, k: 'wisp', amp: 0.05 }); }
  }, m, 75)); face.g.visible = false;
  const S = { flight: -1, len: 3.8, n: 0, clap: 0, t: 0, mood: 0, slam: 0, sac: V3(), sacT: 0, last: 0, busy: 0 }, pp = V3(), hp = V3(), v = V3(), w = V3(), c = V3(), pq = Q(), cq = Q(), tq = Q(), hq = Q(), sc = V3(), eq = Q();
  return {
    root, S, hands, face,
    fly(sec = 3.8) { S.flight = 0; S.len = Math.max(0.9, sec); }, land() { if (S.flight >= 0 && S.len > 1) { S.flight = Math.max(S.flight, 0.84); S.len = 1; } },
    update(t, dt, { gun, eye, hover, n = 14, verdict = 99, shot = 99, carry = null }) {
      dt = Math.min(dt, 0.05); if (S.flight >= 0) { S.flight += dt / S.len; if (S.flight >= 1) S.flight = -1; } const F = S.flight; S.carry = damp(S.carry ?? 0, carry ? 1 : 0, carry ? 14 : 7, dt); if (carry) (S.held ??= V3()).copy(carry.p);
      const air = F < 0 ? 0 : span(F, 0, 0.17, 0.84, 1), shown = F < 0 ? 0 : span(F, 0.15, 0.24, 0.78, 0.87), bare = F < 0 ? 0 : span(F, 0.36, 0.42, 0.74, 0.80), cry = F < 0 ? 0 : span(F, 0.45, 0.60, 0.68, 0.76);
      S.n = damp(S.n, n, 5, dt); const glad = clamp((S.n - 7) / 16), hit = verdict < 0.9 ? Math.sin(Math.PI * ease(verdict / 0.9)) : 0, fed = clamp(SKIN.kill.value);
      S.clap = damp(S.clap, Math.max(glad, hit, 0.7 * fed), 6, dt); S.t += dt * (7 + 13 * S.clap + 6 * hit); own.burn.value = damp(own.burn.value, clamp(0.8 * hit + 0.5 * cry), 6, dt);
      gun.decompose(pp, pq, sc); const k = sc.x, H = k * 0.076; toward(hover.p, eye, cq, M); hp.copy(hover.p);
      hands.forEach((h, i) => {
        // sitting: the fingers drum, now and then one gets up and settles again
        h.hop += dt * 2.2; if (h.hop > 1 && (h.tapT -= dt) < 0) { h.tapT = 1.5 + Math.random() * 5; h.tap = 1; if (Math.random() < 0.35) h.hop = 0; } h.tap = Math.max(0, h.tap - dt * 0.9);
        const drum = h.tap > 0 ? 0.13 * Math.max(0, Math.sin(h.tap * 26 + i)) : 0, hop = h.hop < 1 ? Math.sin(Math.PI * h.hop) : 0;
        v.copy(h.p); v.x -= h.s * 0.022 * hop; v.y += 0.018 * hop + 0.002 * Math.sin(t * 1.1 + i * 2); hq.copy(h.q); tq.setFromAxisAngle(X, -0.10 - drum - 0.5 * hop + (shot < 0.12 ? 0.16 : 0)); hq.multiply(tq); tq.setFromAxisAngle(Z, 0.10 * Math.sin(t * 0.7 + i * 1.9) + 0.7 * hop * (i % 2 ? 1 : -1)); hq.multiply(tq);
        // the applause: two and two they leave the weapon on its left, where they hide nothing
        const a = clamp(S.clap * 1.7 - 0.35 * (i >> 1)) * (h.i < 4 || hit > 0.05 ? 1 : 0.0), e = ease(a); if (e > 0.001) {
          const j = i >> 1, sd = i % 2 ? 1 : -1, gap = 0.014 + 0.034 * Math.abs(Math.sin(S.t * (hit > 0.2 ? 1 : 0.86 + 0.07 * j) + (hit > 0.2 ? 0 : j * 1.3))); w.set(-0.150 - 0.030 * (j % 2) + sd * gap, 0.028 + 0.066 * (j % 2) + 0.010 * Math.sin(t * 2 + j), -0.120 - 0.070 * j); v.lerp(w, e);
          M.copy(basis(w.set(-sd * 0.12, 1, -0.25).normalize(), c.set(sd, 0, 0.0))); tq.setFromRotationMatrix(M); hq.slerp(tq, e); }
        if (i < 4 && S.carry > 0.004 && S.held) {   // four of them bring the magazine, like a coffin
          const cx = i % 2 ? 1 : -1, cz = i < 2 ? -1 : 1; w.copy(S.held).add(c.set(cx * 0.026, -0.030 + 0.004 * Math.sin(t * 13 + i * 2), cz * 0.018)); v.lerp(w, S.carry); tq.setFromRotationMatrix(basis(w.set(-cx * 0.25, 1, 0).normalize(), c.set(cx, 0, 0))); hq.slerp(tq, S.carry); }
        v.applyMatrix4(gun); hq.premultiply(pq); let s = H;
        if (air > 0) {   // over the face: fingers inward from all sides, backs to you; then away, open, and applauding
          const N = hands.length, an = (i + 0.5) / N * 6.283 + 0.25, cs = Math.cos(an), sn = Math.sin(an), S1 = hover.s * 0.070, shut = 1 - bare, R = shut * (0.062 + 0.012 * (i % 2)) + bare * (0.135 + 0.012 * Math.sin(t * 3 + i)), clap = bare * Math.abs(Math.sin(t * 9 + (i % 2) * 0.5)) * 0.35;
          w.set(cs * R * hover.s, sn * R * hover.s * 0.96 - 0.004, (-0.040 - 0.006 * (i % 3)) * hover.s * shut - 0.012 * bare).applyQuaternion(cq).add(hp); if (shut > 0.5 && F > 0.24) w.addScaledVector(UP, 0.0016 * Math.sin(t * 47 + i));
          M.copy(basis(v0.set(-cs * shut + cs * bare, -sn * shut + sn * bare, 0.25 * shut).normalize(), v1.set(0, 0, shut > 0.5 ? -1 : 1))); tq.setFromRotationMatrix(M); tq.premultiply(cq); eq.setFromAxisAngle(X, -clap); tq.multiply(eq); v.lerp(w, air); v.y += Math.sin(Math.PI * air) * 0.03 * (i % 3); hq.slerp(tq, air); s += (S1 * 1.25 - s) * air; }
        h.g.position.copy(v); h.g.quaternion.copy(hq); h.g.scale.setScalar(s);
      });
      face.g.visible = shown > 0.01; if (face.g.visible) {
        S.sacT -= dt; if (S.sacT <= 0) { S.sacT = 0.2 + Math.random() * 0.8; S.sac.set((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.3, 0); } if (bare > 0.5) S.sac.multiplyScalar(0.8);
        face.g.position.copy(hp); if (cry) face.g.position.add(w.set(Math.sin(t * 67), Math.sin(t * 79 + 1), 0).multiplyScalar(0.0011 * cry)); tq.setFromAxisAngle(Z, 0.16 * Math.sin(t * 0.8) + 0.42 * ease((F - 0.50) / 0.16)); face.g.quaternion.copy(cq).multiply(tq); face.g.scale.setScalar(hover.s * 0.150 * (0.35 + 0.65 * shown) * (1 + 0.10 * cry));
        face.look(S.sac.x, S.sac.y); face.open(0.02 + 0.50 * cry + 0.03 * cry * Math.sin(t * 31)); U.uPupil.value = clamp(0.5 - 0.44 * bare + 0.04 * Math.sin(t * 6)); U.uRage.value = 0.15 + 0.5 * cry; U.uT.value = t; }
    },
  };
}
const v0 = V3(), v1 = V3();

// ---- the drowned ---------------------------------------------------------------------------------
const SEAT = [0, 0.106, 0.012], SEAT_S = 0.098;
export function makeDrowned(env, { few = false } = {}) {
  const root = new THREE.Group(), own = { fold: { value: 0 }, burn: { value: 0 } }, m = material(env, own); m.side = THREE.DoubleSide; root.userData.noSkin = true; const { m: em, U } = eyeMaterial(env, 1), M = new THREE.Matrix4();
  const lock = (G, put, p, d, L, r, amp, bow) => put(tube([V3(0, 0, 0), V3(bow * 0.10, 0.32, 0.05), V3(-bow * 0.05, 0.68, 0.02), V3(bow * 0.05, 1, -0.05)], (k) => r * (1 - k * k) / L + 0.002, 4), basis(d, V3(0, 0, -1)).setPosition(p).scale(V3(L, L, L)), { c: 0x050506, c2: G.r() < 0.2 ? 0x1a2224 : 0x0a0b0d, r: 0.22, k: 'wisp', amp: amp * L });
  const one = (e) => {
    const f = woman(m, em, { c: 0x48626c, c2: 0x74909a, lip: 0x1e0a10, tear: 0x06080a, r: 0.16, seed: 91 + e }), back = new THREE.Group(), veil = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(0, 0.40, -0.02); f.g.add(g); return { s, g }; }); back.position.set(0, 0.20, 0.08); f.g.add(back);
    back.add(piece((G, put) => { put(new THREE.SphereGeometry(1, 20, 14).scale(0.338, 0.450, 0.36), new THREE.Matrix4().makeTranslation(0, -0.10, 0.09), { c: 0x060607, r: 0.3 });
      for (let i = 0; i < (few ? 16 : 40); i++) { const a = (G.r() - 0.5) * 4.4, y = 0.26 * G.r(), p = V3(Math.sin(a) * 0.30, y - 0.02, 0.05 + 0.28 * Math.cos(a) * (Math.abs(a) < 1.6 ? 1 : 0.3)); lock(G, put, p, V3(Math.sin(a) * 0.35, -1, 0.25 * Math.cos(a) + 0.12).normalize(), 0.75 + 0.75 * G.r(), 0.026, 0.10, G.r() - 0.5); } }, m, 101 + e));
    for (const h of veil) h.g.add(piece((G, put) => { const n = few ? 7 : 15, C = new THREE.SphereGeometry(1, 14, 10, h.s > 0 ? Math.PI / 2 - 0.12 : -Math.PI / 2 - 0.12, Math.PI + 0.24, 0, 0.98).scale(0.336, 0.456, 0.405); put(C, new THREE.Matrix4().makeTranslation(0, -0.30, 0.12), { c: 0x050506, r: 0.2 }); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = h.s * (0.008 + 0.29 * u), z = -0.255 * Math.sqrt(Math.max(0, 1 - (u * 0.93) ** 2)) - 0.02; put(tube([V3(h.s * 0.004, 0.158, 0.11), V3(x * 0.6, 0.115, -0.08), V3(x * 0.92, -0.03, z - 0.01), V3(x, -0.24, z - 0.035), V3(x * 1.02, -0.52, z - 0.03), V3(x * (0.86 + 0.1 * G.r()), -0.80 - 0.28 * G.r(), z * 0.7)], (k) => 0.0165 * (1 - 0.75 * k * k) * (1 + 0.2 * Math.sin(k * 23 + i)), 5), null, { c: 0x050506, c2: 0x0b0c0e, r: 0.2 }); } }, m, 111 + e + h.s));
    root.add(f.g); return { ...f, back, veil, part: 0, mouth: 0 };
  };
  const H = [one(1), one(-1)], hairM = new THREE.MeshStandardMaterial({ color: 0x060607, roughness: 0.22, metalness: 0, envMap: env ?? null, envMapIntensity: 1.3 }), T = [strand(hairM, 0.1, 0), strand(hairM, 0.13, 2.4), strand(hairM, 0.16, 4.1), strand(hairM, 0.05, 1), strand(hairM, 0.05, 3)]; for (const s of T) root.add(s.mesh);
  const S = { flight: -1, len: 4, n: 0, burn: 0, join: 0, slam: 0, sac: V3(), sacT: 0, talk: 0, talkT: 5 }, A = V3(), B = V3(), v = V3(), w = V3(), p0 = V3(), p1 = V3(), q0 = Q(), q1 = Q(), tq = Q(), turn = Q().setFromAxisAngle(UP, Math.PI), sc = V3(), W = [V3(), V3()], out = V3();
  return {
    root, S, own, halves: H,
    fly(sec = 4) { S.flight = 0; S.len = Math.max(0.9, sec); S.slam = 0; }, land() { if (S.flight >= 0 && S.len > 1) { S.flight = Math.max(S.flight, 0.84); S.len = 1; } },
    update(t, dt, { guns, eye, hover = null, n = 0.4, shots = [99, 99], thick = 1 }) {
      dt = Math.min(dt, 0.05); if (S.flight >= 0) { S.flight += dt / S.len; if (S.flight >= 1) S.flight = -1; } const F = hover ? S.flight : -1;
      const air = F < 0 ? 0 : span(F, 0, 0.18, 0.84, 1), near = F < 0 ? 0 : span(F, 0.20, 0.34, 0.70, 0.80), seen = F < 0 ? 0 : ease((F - 0.48) / 0.035) * (1 - ease((F - 0.72) / 0.08)), cry = F < 0 ? 0 : span(F, 0.49, 0.56, 0.68, 0.75);
      if (near > 0.97 && !S.slam) S.slam = 1; S.join = near * 0.8; S.n = damp(S.n, n, 5, dt); own.burn.value = damp(own.burn.value, 0.6 * cry, 6, dt); const calm = S.flight < 0 && Math.min(...shots) > 2;
      S.talkT -= dt; if (S.talkT <= 0) S.talkT = 6 + Math.random() * 8; S.talk = damp(S.talk, Math.max(clamp(SKIN.kill.value * 1.2), calm && S.talkT < 1.8 ? 1 : 0), 6, dt);
      S.sacT -= dt; if (S.sacT <= 0) { S.sacT = 0.4 + Math.random() * 1.6; S.sac.set((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.3, 0); } if (seen > 0.5) S.sac.multiplyScalar(0.8);
      H.forEach((h, i) => {
        const side = i ? 1 : -1, shot = shots[i], k0 = shot < 0.5 ? Math.exp(-shot * 13) : 0; guns[i].decompose(p0, q0, sc); const k = sc.x; v.set(SEAT[0], SEAT[1] + 0.005 * k0, SEAT[2] + 0.014 * k0).applyMatrix4(guns[i]);
        // she sits with her back to the barrel and looks up at the one who holds her
        toward(v, eye, q1, M); q0.multiply(turn).slerp(q1, 0.7); tq.setFromAxisAngle(X, 0.16 - 0.12 * S.n + 0.4 * k0 + 0.03 * Math.sin(t * 1.1 + i)); q0.multiply(tq); tq.setFromAxisAngle(Z, side * (0.20 + 0.06 * Math.sin(t * 0.7 + i * 2)) + 0.35 * S.talk * Math.sin(t * 1.9 + i)); q0.multiply(tq);
        let s = k * SEAT_S; if (air > 0) {
          const gap = 0.150 - 0.103 * near + 0.052 * seen; toward(hover.p, eye, q1, M); p1.set(-side * gap * -1, 0.010 * Math.sin(t * 1.4 + i * 2) * (1 - near) + 0.002 * Math.sin(t * 1.7), 0).multiplyScalar(hover.s).applyQuaternion(q1).add(hover.p);
          tq.setFromAxisAngle(UP, side * (1 - seen) * 1.32 * ease(air * 1.2) - side * 0.16 * seen); q1.multiply(tq); tq.setFromAxisAngle(X, 0.10 * near * (1 - seen)); q1.multiply(tq); tq.setFromAxisAngle(Z, side * 0.26 * seen); q1.multiply(tq);
          if (cry) p1.add(w.set(Math.sin(t * 71 + i), Math.sin(t * 83 + 1), 0).multiplyScalar(0.0013 * cry)); v.lerp(p1, air); v.y += Math.sin(Math.PI * air) * 0.045; q0.slerp(q1, air); s += (hover.s * 0.138 - s) * air; }
        h.g.position.copy(v); h.g.quaternion.copy(q0); h.g.scale.setScalar(s);
        h.part = damp(h.part, Math.max(seen * 1.05, near * 0.62, 0.10 + 0.62 * S.n, 0.55 * S.talk, 0.5 * k0), 9, dt); h.mouth = damp(h.mouth, Math.max(cry * (0.62 + 0.04 * Math.sin(t * 33 + i)), 0.09 * S.n, S.talk * (0.12 + 0.10 * Math.sin(t * 15 + i * 1.6)), shot < 0.08 ? 0.45 : 0), 22, dt);
        for (const q of h.veil) { const e = h.part; q.g.rotation.set(0.10 * Math.sin(t * 1.2 + i) * (1 - e) - 0.10 * e - 0.8 * cry, -q.s * 0.62 * e, q.s * (0.03 + 0.24 * e + 0.55 * cry)); } h.back.rotation.x = -0.10 - 0.06 * Math.sin(t * 0.9 + i) - 0.35 * near * (1 - cry) - 1.15 * cry; h.back.scale.set(1 + 0.25 * cry, 1, 1 + 0.25 * cry);
        h.look(S.sac.x, S.sac.y); h.open(h.mouth); W[i].set(0, 0.10, 0.42).applyMatrix4(M.compose(v, q0, sc.setScalar(s)));
      });
      U.uPupil.value = damp(U.uPupil.value, seen ? 0.05 : 0.6 - 0.4 * S.n, 9, dt); U.uRage.value = 0.1 + 0.4 * cry; U.uT.value = t;
      A.set(0, -0.022, -0.143).applyMatrix4(guns[0]); B.set(0, -0.022, -0.143).applyMatrix4(guns[1]); const L = A.distanceTo(B), sag = clamp(0.30 - L * 0.32, 0.03, 0.16), kick = Math.min(...shots) < 0.05; for (let i = 0; i < 3; i++) T[i].set(A, B, sag * (1 + 0.28 * i) + 0.006 * i, few && i ? 0 : thick * (0.85 - 0.2 * i), t, dt, kick);
      for (let i = 0; i < 2; i++) { out.set(0, 0.03, 0.01).applyMatrix4(guns[i]); T[3 + i].set(out, W[i], 0.02, thick * 1.5 * clamp(air * 3), t, dt, false); }
    },
  };
}

const MAKE = { angel: makeAngel, pair: makePair, ovation: makeOvation, drowned: makeDrowned };
/** The creature of a signature skin. kind: how it is driven, 'angel' (one weapon) or 'pair' (both pistols). */
export function makeCreature(name, env, o) { const c = MAKE[name](env, o); c.kind = name === 'pair' || name === 'drowned' ? 'pair' : 'angel'; return c; }
