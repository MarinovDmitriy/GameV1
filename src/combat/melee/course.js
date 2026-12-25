// Where the flying sword goes when it is sent through somebody: a curve in the world, laid once per order through knots and read back by time.
// Every style is a list of knots; targets may walk on after the order is out, the curve is dragged along with them.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), smooth = (x) => x * x * (3 - 2 * x), UP = V(0, 1, 0);
const a = V(), b = V(), c = V(), t0 = V(), n0 = V(), n1 = V(), m = new THREE.Matrix4(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion();
export const STEP = 1 / 90;

/** Styles that go through a single throat, and those that want several. */
export const LONE = ['hook', 'dive', 'drill', 'loop', 'rise', 'fang'], CHAIN = ['serpent', 'bolt', 'rings', 'needle'];
// lean: how far the blade stands off its own path (rad): the wider, the broader the band it leaves; whirl: turns a second about its flat; roll: turns a second about its length; hard: corners instead of curves
const LOOK = { hook: { lean: 0.95 }, dive: { lean: 0.15 }, drill: { lean: 0, roll: 3 }, loop: { lean: 1.05 }, rise: { lean: 0.6 }, fang: { lean: 0.2, hard: 0.35 }, serpent: { lean: 0.8 }, bolt: { lean: 0.12, hard: 0.3 }, rings: { lean: 1.1 }, needle: { lean: 0, roll: 2, hard: 0.5 } };

/**
 * from = { p, v }: where the middle of the blade is and how fast; goals = [Vector3]: what it passes through, in this order (the same one may come twice);
 * o = { eye, size: length of the blade out there, pace, rnd }. → { style, T, hits: [seconds, one per goal], at(t, out), shift(i, Vector3) }
 */
export function makeCourse(style, from, goals, { eye = V(), size = 2, pace = 1, rnd = Math.random } = {}) {
  const S = LOOK[style] ?? LOOK.serpent, K = [{ p: from.p.clone(), g: -1 }], side0 = rnd() < 0.5 ? -1 : 1, reach = Math.max(...goals.map((g) => g.distanceTo(eye))), far = reach > 5, A = Math.min(3.4, 0.55 * size + 0.5) + 0.2 * Math.max(0, reach - 6), lean = far && style !== 'drill' ? Math.max(S.lean, 0.75) : S.lean, floor = Math.min(eye.y - 1.35, ...goals.map((g) => g.y - 0.4));
  const put = (p, g = -1) => { p.y = Math.max(floor, p.y); K.push({ p, g }); }, last = () => K[K.length - 1].p;
  const across = (d, up = 0) => { c.copy(d); c.y = 0; if (c.lengthSq() < 1e-4) c.set(0, 0, -1); c.normalize(); return V(-c.z, up, c.x).normalize(); };   // to the side of the way it goes
  function lone(g, p, L) {
    const s = across(V().subVectors(g, eye)), e = V().subVectors(p, g), k = e.dot(s), w = Math.abs(k) > 0.3 * A ? Math.sign(k) : side0, near = L < 1.7 * A;   // from the side it is on already
    const by = (x, up, back = 0) => V().copy(g).addScaledVector(s, w * A * x).addScaledVector(UP, A * up).addScaledVector(b.subVectors(g, eye).setY(0).normalize(), A * back), way = (q, x, up) => { if (!near) put(V().copy(p).lerp(g, q).addScaledVector(s, w * A * x).addScaledVector(UP, A * up)); };
    if (style === 'dive') { way(0.55, 0.45, 0.8); put(by(0.25, 1.35)); put(g.clone(), 0); put(by(-0.75, -0.2, 0.2)); put(by(-1.15, 0.55)); }
    else if (style === 'rise') { way(0.55, 0.6, -0.1); put(by(0.75, -0.5)); put(g.clone(), 0); put(by(-0.45, 1.1)); put(by(0.35, 1.35)); }
    else if (style === 'fang') { way(0.5, 0.7, 0.7); put(by(0.8, 0.85)); put(g.clone(), 0); put(by(-0.8, -0.3, 0.3)); put(by(-1.0, 0.5)); put(g.clone()); put(by(0.9, 0.1)); }   // two bites, crosswise
    else if (style === 'drill') { const u = V().subVectors(g, p).normalize(), r = 0.42 * A, x = across(u), y = V().crossVectors(x, u); for (const [q, f] of near ? [[0.4, 0]] : [[0.22, 0], [0.45, 2.2], [0.7, 4.4]]) put(V().copy(p).lerp(g, q).addScaledVector(x, w * r * Math.cos(f)).addScaledVector(y, r * Math.sin(f))); put(g.clone(), 0); put(by(-0.6, 0.35, 0.6)); put(by(-1.0, 0.7)); }   // a corkscrew, wide enough to be seen as one
    else if (style === 'loop') { way(0.55, 0.9, 0.1); put(by(0.9, 0.05)); put(g.clone(), 0); put(by(-0.85, 0.1, 0.3)); put(by(-0.5, 0.85)); put(by(0.45, 0.8)); put(by(0.9, 0.05, 0.3)); put(g.clone()); put(by(-0.9, -0.1)); }   // an eight lying on its side, with them in the knot
    else { way(0.5, 1.05, 0.35); put(by(1.05, 0.1, 0.45)); put(g.clone(), 0); put(by(-1.0, 0.15, -0.2)); put(by(-1.15, 0.7)); }
  }
  goals.forEach((g, i) => {
    const w = i % 2 ? -side0 : side0, p = last().clone(), d = V().subVectors(g, p), L = d.length(), same = i > 0 && goals[i - 1] === g, s = across(same || L < 0.5 ? a.subVectors(g, eye) : d, (rnd() - 0.4) * 0.5), at = (k, side, up = 0) => V().copy(p).lerp(g, k).addScaledVector(s, side).addScaledVector(UP, up);
    // Along the line of sight nothing seems to move: whatever is far away is gone through from the side, and gone through again.
    if (goals.length === 1 && (far || style === 'drill' || style === 'fang')) { lone(g, p, L); return; }
    if (same) {   // again through the same one: out in a petal and back from another side
      const f = i * 2.4 + side0, o = V(Math.cos(f), 0.55 + 0.45 * Math.sin(f * 1.7), Math.sin(f)), e = V(Math.cos(f + 1.1), 0.8, Math.sin(f + 1.1)); { put(V().copy(g).addScaledVector(o, A * 1.25)); put(V().copy(g).addScaledVector(e, A * 1.35)); }
    } else if (style === 'serpent') put(at(0.5, w * Math.min(A * 0.8, 0.5 + L * 0.3), w * side0 > 0 ? 0.9 + 0.55 * A : -0.7));   // over them and under them in turn: an S that lies flat at the height of the eye is only a line
    else if (style === 'bolt') { put(at(0.36, w * A * 0.55, 0.7 + 0.5 * A)); put(at(0.66, -w * A * 0.5, -0.5)); }
    else if (style === 'needle') put(at(0.5, w * 0.55 * A, 0.12 * L));
    else if (style === 'rings' && i > 0) put(at(0.5, w * 0.7, 0.4));
    else if (style === 'hook') { put(at(0.55, w * A * 1.1, 1.3)); put(at(1.0, w * A * 0.85, 1.0).addScaledVector(d.clone().setY(0).normalize(), A * 0.85)); }   // past them, and back in from behind
    else if (style === 'dive') put(at(0.72, w * 0.5, Math.max(2.4, A * 1.3)));
    else if (style === 'rise') { put(at(0.8, w * 0.6, -0.9)); }
    else if (style === 'loop') { put(at(0.6, w * A, 0.5)); }
    put(g.clone(), i);
    if (style === 'rings' || style === 'loop') {   // and once round
      const r = Math.max(1.3, A * 0.8), tilt = 0.75 * r * (rnd() < 0.5 ? -1 : 1); b.subVectors(g, p).setY(0); if (b.lengthSq() < 0.1) b.subVectors(g, eye).setY(0); b.normalize(); const f = Math.atan2(b.z, b.x); for (const x of style === 'loop' ? [0.35, 1.15, 1.95, 2.7] : [0.35, 1.25, 2.15]) put(V(g.x + Math.cos(f + w * x * 2) * r, g.y + 0.45 * r + Math.sin(x * 2) * tilt, g.z + Math.sin(f + w * x * 2) * r));
    }
  });
  if (K[K.length - 1].g >= 0 || goals.length > 1) { const g = goals[goals.length - 1], d = V().subVectors(last(), K[K.length - 2].p).normalize(); d.y = style === 'dive' ? 0.25 : Math.max(d.y, 0.1); if (style === 'drill' || style === 'needle' || style === 'dive') put(V().copy(g).addScaledVector(d, A * 0.8)); else put(V().copy(g).addScaledVector(d, A * 0.7).addScaledVector(UP, 0.6)); }   // never a dead stop inside them
  // times: by length, faster over the long legs
  let t = 0; K[0].t = 0; for (let i = 1; i < K.length; i++) { const L = K[i].p.distanceTo(K[i - 1].p); t += pace * Math.max(0.05, Math.min(0.19, 0.045 + L * 0.0125)); K[i].t = t; }
  { const h = K.findIndex((k) => k.g === 0), q = K[h].t, m = Math.max(q > 0 ? 0 : 1, Math.min(q, 0.43 * pace)); if (goals.length === 1 && q > m) { for (let i = 1; i < K.length; i++) K[i].t = i <= h ? K[i].t * m / q : K[i].t - q + m; t = K[K.length - 1].t; } }   // however roundabout the way, the blow is on time
  const T = t, hits = goals.map((_, i) => K.find((k) => k.g === i).t), hard = goals.length === 1 ? 1 : S.hard ?? 1;
  // speeds in the knots
  K.forEach((k, i) => { const p = K[i - 1], n = K[i + 1]; k.v = p && n ? V().subVectors(n.p, p.p).multiplyScalar(hard / (n.t - p.t)) : p ? V().subVectors(k.p, p.p).multiplyScalar(0.7 / (k.t - p.t)) : V().copy(from.v ?? V()).clampLength(0, 26); });
  const N = Math.ceil(T / STEP) + 1, P = new Float32Array(N * 3), Q = new Float32Array(N * 4), pos = (tt, out) => { let i = 0; while (i < K.length - 2 && tt > K[i + 1].t) i++; const A0 = K[i], B0 = K[i + 1], h = B0.t - A0.t, u = clamp01((tt - A0.t) / h), u2 = u * u, u3 = u2 * u; return out.copy(A0.p).multiplyScalar(2 * u3 - 3 * u2 + 1).addScaledVector(A0.v, (u3 - 2 * u2 + u) * h).addScaledVector(B0.p, 3 * u2 - 2 * u3).addScaledVector(B0.v, (u3 - u2) * h); };
  // a frame carried along the curve without a twist of its own, so no turn of the path can flip the blade
  let prev = null; const W = hard < 0.5 ? 0.035 : 0.012;
  for (let j = 0; j < N; j++) {
    const tt = Math.min(T, j * STEP); pos(tt, a); a.toArray(P, j * 3); pos(Math.min(T, tt + W), t0).sub(pos(Math.max(0, tt - W), c)); if (t0.lengthSq() < 1e-8) t0.copy(prev ?? b.set(0, 0, -1)); t0.normalize();
    if (!prev) { n0.copy(UP).addScaledVector(t0, -t0.y); if (n0.lengthSq() < 0.05) n0.set(0, 0, 1).addScaledVector(t0, -t0.z); n0.normalize(); prev = V().copy(t0); } else { q0.setFromUnitVectors(prev, t0); n0.applyQuaternion(q0); n0.addScaledVector(t0, -n0.dot(t0)).normalize(); prev.copy(t0); }
    b.crossVectors(t0, n0); const l = lean * side0 * smooth(clamp01(tt / 0.12)); c.copy(t0).multiplyScalar(Math.cos(l)).addScaledVector(b, Math.sin(l)); if (far) { pos(tt, a).sub(eye).normalize(); c.addScaledVector(a, -0.72 * c.dot(a) * smooth(clamp01(tt / 0.2))).normalize(); }   // turned broadside to the one who watches
    c.negate(); n1.copy(n0); if (far && !S.roll) n1.addScaledVector(pos(tt, a).sub(eye).normalize(), -2.4 * smooth(clamp01(tt / 0.2))).normalize();   // and its flat to him: the edge leads, the band is as wide as it can be
    a.crossVectors(n1, c).normalize(); b.crossVectors(c, a); m.makeBasis(a, b, c); q1.setFromRotationMatrix(m);
    if (S.roll) q1.multiply(q0.setFromAxisAngle(a.set(0, 0, 1), S.roll * 2 * Math.PI * tt * smooth(clamp01(tt / 0.1))));
    q1.toArray(Q, j * 4);
  }
  for (let it = 0; it < 4; it++) for (let j = 1; j < N - 1; j++) { q0.fromArray(Q, j * 4 - 4); q1.fromArray(Q, j * 4 + 4); q0.slerp(q1, 0.5); q1.fromArray(Q, j * 4).slerp(q0, 0.6).toArray(Q, j * 4); }   // sharp corners of the path, never of the wrist
  const D = goals.map(() => V()), G = K.filter((k) => k.g >= 0);
  const pull = (tt, out) => { let i = 0; while (i < G.length - 1 && tt > G[i].t) i++; const g = G[i]; if (i === 0) return out.addScaledVector(D[0], clamp01(tt / g.t)); if (tt >= g.t) return out.add(D[g.g]); const p = G[i - 1], u = (tt - p.t) / (g.t - p.t); return out.addScaledVector(D[p.g], 1 - u).addScaledVector(D[g.g], u); };
  return {
    style, T, hits, line: lean < 0.3, n: goals.length,
    shift(i, d) { D[i].copy(d); },
    /** out = { p: the middle of the blade, q }. */
    at(tt, out) { const x = clamp01(tt / T) * T / STEP, j = Math.min(N - 2, Math.floor(x)), f = Math.min(1, x - j); a.fromArray(P, j * 3); out.p.fromArray(P, j * 3 + 3).sub(a).multiplyScalar(f).add(a); q0.fromArray(Q, j * 4); q1.fromArray(Q, j * 4 + 4); out.q.slerpQuaternions(q0, q1, f); pull(tt, out.p); return out; },
  };
}
