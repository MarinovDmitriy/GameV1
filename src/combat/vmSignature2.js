// SAYONARA is haunted (the second Condemned of VICTORIA is a shell now, vmOvation.js): on either pistol sits one drowned woman behind her hair, the same one twice.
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

const MAKE = { angel: makeAngel, pair: makePair, drowned: makeDrowned };
/** The creature of a signature skin. kind: how it is driven, 'angel' (one weapon) or 'pair' (both pistols). */
export function makeCreature(name, env, o) { const c = MAKE[name](env, o); c.kind = name === 'pair' || name === 'drowned' ? 'pair' : 'angel'; return c; }
