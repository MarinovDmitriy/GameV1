// The Unburied: a sword that is not held. The cursed hand gives the order (two fingers straight, the others folded) and the
// blade obeys a moment later. Everything is a pure function of time between two poses, so a cut can be asked for again at any
// time (the ribbon does it), and a new order always starts from wherever hand and steel are now.
// Space: the viewmodel group (camera space, metres). Blade: tip -Z, flat faces ±Y, guard at the origin.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => x * x * x * (x * (6 * x - 15) + 10), out3 = (x) => 1 - (1 - x) ** 3;
const _x = V(0, 0, 0), _y = V(0, 0, 0), _z = V(0, 0, 0), _m = new THREE.Matrix4();
/** Orientation with -Z along d and +Y as near to n as possible. */
export function aimQuat(d, n, out) {
  _z.copy(d).normalize().negate(); _y.copy(n).addScaledVector(_z, -n.dot(_z));
  if (_y.lengthSq() < 1e-6) _y.set(Math.abs(_z.y) < 0.9 ? 0 : 1, Math.abs(_z.y) < 0.9 ? 1 : 0, 0).addScaledVector(_z, -(Math.abs(_z.y) < 0.9 ? _z.y : _z.x));
  _y.normalize(); _x.crossVectors(_y, _z); return out.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
}
const pose = (p, d, n) => ({ p: V(...p), q: aimQuat(V(...d), V(...n), new THREE.Quaternion()) });

// ---------------------------------------------------------------- the cuts
// A cut is a turn in one plane: u(a) = fwd·cos a + side·sin a, the guard on a small circle round c, the tip on a big one. The
// plane's normal is the flat of the blade, so the edge leads all the way and there is no axis to flip.
// at(k): 0 = the edge starts to move, 1 = it is through; a little past 1 is the follow-through.
const tU = V(0, 0, 0), tF = new THREE.Quaternion(), AXZ = V(0, 0, 1);
const arc = (c, r, side, fwd, a0, a1) => {
  const C = V(...c), f = V(...fwd).normalize(), s = V(...side); s.addScaledVector(f, -s.dot(f)).normalize(); const n = V(0, 0, 0).crossVectors(f, s).normalize();
  return (k, o) => { const a = a0 + (a1 - a0) * k; tU.copy(f).multiplyScalar(Math.cos(a)).addScaledVector(s, Math.sin(a)); o.p.copy(C).addScaledVector(tU, r); aimQuat(tU, n, o.q); return o; };
};
// A thrust runs down a line and turns once about itself on the way.
const line = (a, b, n, turn) => { const A = V(...a), B = V(...b), q = aimQuat(tU.subVectors(B, A), V(...n), new THREE.Quaternion()); return (k, o) => { o.p.lerpVectors(A, B, k); o.q.copy(q).multiply(tF.setFromAxisAngle(AXZ, turn * Math.min(1, k))); return o; }; };
export const CUTS = {
  slash: { at: arc([0.16, -0.30, -0.80], 0.28, [0.82, 0.57, 0], [-0.10, 0.10, -1], 1.5, -1.25), hit: 0.5,       // right shoulder → left hip
    wind: pose([0.27, -0.16, -0.42], [0.45, 0.85, -0.28], [0.80, -0.30, 0.45]), snap: pose([0.18, -0.25, -0.47], [-0.62, -0.10, -0.78], [0.05, 0.98, -0.16]) },
  back: { at: arc([-0.02, -0.34, -0.84], 0.28, [-0.92, -0.20, 0], [0.04, 0.16, -1], 1.4, -1.35), hit: 0.5,      // left hip → up to the right
    wind: pose([0.10, -0.26, -0.45], [-0.75, 0.10, -0.65], [0.10, 0.98, 0.05]), snap: pose([0.29, -0.17, -0.45], [0.42, 0.60, -0.68], [0.70, 0.10, 0.70]) },
  pierce: { at: line([0.46, -0.16, -0.46], [0.03, -0.07, -2.15], [0.3, 0.9, 0.2], Math.PI), hit: 0.6, line: true,
    wind: pose([0.17, -0.27, -0.36], [0.02, 0.62, -0.78], [0.75, 0.45, 0.45]), snap: pose([0.13, -0.22, -0.58], [-0.10, 0.12, -0.99], [0.45, 0.88, 0.10]) },
  cleave: { at: arc([0.24, -0.22, -0.86], 0.26, [0.20, 1, 0], [-0.08, 0, -1], 1.75, -0.75), hit: 0.62,           // from above, straight down
    wind: pose([0.25, -0.10, -0.42], [0.05, 0.98, 0.10], [0.70, 0.0, 0.70]), snap: pose([0.20, -0.29, -0.48], [-0.12, -0.35, -0.93], [0.35, 0.86, -0.36]) },
  sweep: { at: arc([0.06, -0.36, -0.76], 0.30, [1, 0.06, 0], [0, 0.05, -1], 1.7, -1.55), hit: 0.5,                 // flat, right to left, on the run
    wind: pose([0.27, -0.22, -0.42], [0.60, 0.45, -0.66], [0.70, 0.20, 0.65]), snap: pose([0.16, -0.27, -0.46], [-0.72, 0.02, -0.69], [0.05, 0.99, 0.0]) },
  dive: { at: line([0.20, 0.52, -1.25], [0.08, -0.62, -1.42], [0.2, 0.1, 1], 0), hit: 0.7, line: true,             // over the head, then straight down with the fall
    wind: pose([0.26, -0.10, -0.42], [0.05, 0.99, -0.10], [0.70, 0.05, 0.70]), snap: pose([0.20, -0.28, -0.46], [-0.10, -0.55, -0.83], [0.40, 0.76, -0.50]) },
};
export const PHASE = { wind: 0.18, cut: 0.14, rest: 0.35 };   // s, at the weapon's own pace
const LEAD = 0.035;                                             // the hand is this much ahead of the steel
const HAND = pose([0.205, -0.265, -0.47], [-0.22, 0.74, -0.64], [0.62, 0.40, 0.60]), HAND_LOW = pose([0.24, -0.50, -0.26], [0.0, 0.5, -0.86], [0.8, 0.5, 0.1]);
const HANG = pose([0.52, -0.17, -1.06], [-0.20, 0.82, -0.54], [0.05, 0.50, 0.86]), BEHIND = pose([0.85, 0.62, 0.35], [-0.35, 0.10, -0.93], [0.5, 0.8, 0.3]);
const SUMMON = 0.62;

export const ECHOES = 3;   // copies that follow the blade once it has killed enough (combat/feud.js)
export function makeFlyer(hand, sword, bones, echo = null) {
  const A = { t: 0, act: null, glow: 0.3, contact: -1, sprint: 0, charge: 0 };
  const tQ = new THREE.Quaternion(), dQ = new THREE.Quaternion(), u = V(0, 0, 0), v = V(0, 0, 0);
  const hp = pose([0, 0, 0], [0, 0, -1], [0, 1, 0]), sp = pose([0, 0, 0], [0, 0, -1], [0, 1, 0]), from = { h: pose([0, 0, 0], [0, 0, -1], [0, 1, 0]), s: pose([0, 0, 0], [0, 0, -1], [0, 1, 0]) };
  const mix = (a, b, k, o) => { o.p.lerpVectors(a.p, b.p, k); o.q.slerpQuaternions(a.q, b.q, k); return o; };
  const idleS = { p: V(0, 0, 0), q: new THREE.Quaternion() }, idleH = { p: V(0, 0, 0), q: new THREE.Quaternion() }, k0 = { p: V(0, 0, 0), q: new THREE.Quaternion() };
  /** Where both hang when nothing is asked of them: a slow figure of eight, a lazy roll. */
  function idle(t) {
    const s = A.sprint;
    idleS.p.copy(HANG.p); idleS.p.x += Math.sin(t * 1.1) * 0.022 + 0.05 * s; idleS.p.y += Math.sin(t * 2.2) * 0.014 - 0.07 * s; idleS.p.z += Math.cos(t * 0.8) * 0.02 + 0.10 * s;
    idleS.q.copy(HANG.q).multiply(dQ.setFromAxisAngle(AXZ, Math.sin(t * 0.9) * 0.09));
    idleH.p.copy(HAND.p); idleH.p.y += Math.sin(t * 1.6 - 0.5) * 0.004 - 0.03 * s; idleH.q.copy(HAND.q).multiply(dQ.setFromAxisAngle(AXZ, Math.sin(t * 0.9 - 0.4) * 0.03));
    if (A.charge > 0.001) {   // held back for the heavy cut: both already where it starts, trembling
      const c = smooth(clamp01(A.charge)), j = A.charge > 0.95 ? 0.004 : 0.0015; CUTS.cleave.at(0, k0); if (Math.abs(k0.q.dot(idleS.q)) < Math.abs(tQ.copy(k0.q).multiply(half()).dot(idleS.q))) k0.q.copy(tQ);
      idleS.p.lerp(k0.p, c); idleS.q.slerp(k0.q, c); idleS.p.x += Math.sin(t * 71) * j * c; idleS.p.y += Math.cos(t * 83) * j * c; idleH.p.lerp(CUTS.cleave.wind.p, c); idleH.q.slerp(CUTS.cleave.wind.q, c);
    }
  }
  const half = () => dQ.setFromAxisAngle(AXZ, Math.PI), cutAt = (a, k, o) => { a.at(k, o); if (a.flip) o.q.multiply(half()); return o; };
  /** The steel at second t of the present order. */
  function steel(t, o) {
    const a = A.act; if (!a) { o.p.copy(idleS.p); o.q.copy(idleS.q); return o; }
    if (a.name === 'summon') { const k = clamp01(t / SUMMON), e = k < 0.72 ? 1.06 * (1 - 2 ** (-9 * k / 0.72)) : 1 + 0.06 * (1 - smooth((k - 0.72) / 0.28)); mix(from.s, idleS, Math.min(1, e), o); o.p.z -= Math.max(0, e - 1) * 1.6; return o; }
    const [T1, T2, T3] = a.T;
    if (t < T1) return mix(from.s, cutAt(a, 0, k0), smooth(clamp01(t / T1)), o);
    if (t < T2) { const k = (t - T1) / (T2 - T1); return cutAt(a, 0.35 * k + 0.65 * (k * k * (3 - 2 * k)), o); }
    const k = clamp01((t - T2) / (T3 - T2)); cutAt(a, 1 + 0.06 * out3(clamp01(k / 0.35)), k0);
    return mix(k0, idleS, smooth(clamp01((k - 0.12) / 0.88)), o);
  }
  function palm(t, o) {
    const a = A.act; if (!a) { o.p.copy(idleH.p); o.q.copy(idleH.q); return o; }
    if (a.name === 'summon') { const k = clamp01(t / SUMMON); mix(from.h, idleH, out3(clamp01(k / 0.8)), o); o.q.multiply(dQ.setFromAxisAngle(_x.set(1, 0, 0), 0.5 * Math.sin(Math.PI * clamp01(k / 0.75)))); return o; }
    const [T1, T2, T3] = a.T; t += LEAD;
    if (t < T1) return mix(from.h, a.wind, smooth(clamp01(t / T1)), o);
    if (t < T2) return mix(a.wind, a.snap, smooth((t - T1) / (T2 - T1)), o);
    return mix(a.snap, idleH, smooth(clamp01(((t - T2) / (T3 - T2) - 0.15) / 0.85)), o);
  }
  /** An order given in the middle of another can bring the steel across the hand: it goes round it. */
  const hA = V(0, 0, 0), hD = V(0, 0, 0), bA = V(0, 0, 0), bD = V(0, 0, 0), CLEAR = 0.115;
  function apart() {
    hA.copy(hp.p); hD.set(0, 0, -0.19).applyQuaternion(hp.q); bA.set(0, 0, 0.42).applyQuaternion(sp.q).add(sp.p); bD.set(0, 0, -1.42).applyQuaternion(sp.q); u.subVectors(hA, bA);
    const a = hD.dot(hD), e = bD.dot(bD), f = bD.dot(u), c = hD.dot(u), b = hD.dot(bD), den = a * e - b * b; let s = den > 1e-7 ? clamp01((b * f - c * e) / den) : 0, k = (b * s + f) / e;
    if (k < 0) { k = 0; s = clamp01(-c / a); } else if (k > 1) { k = 1; s = clamp01((b - c) / a); }
    u.copy(bA).addScaledVector(bD, k).sub(hA).addScaledVector(hD, -s); const d = u.length(); if (d >= CLEAR) return; if (d < 1e-4) u.set(0, 0, -1); else u.divideScalar(d); sp.p.addScaledVector(u, CLEAR - d);
  }
  // ---------------------------------------------------------------- chains: every link that has a bone is a weight on a string
  const chains = [];
  for (let c = 0; bones[`c${c}_0`]; c++) {
    const b = []; for (let i = 0; bones[`c${c}_${i}`]; i++) b.push(bones[`c${c}_${i}`]);
    const at = []; { const w = V(0, 0, 0); for (const o of b) at.push(w.add(o.position).clone()); }
    at.push(at[at.length - 1].clone().multiplyScalar(2).sub(at[at.length - 2]));
    chains.push({ b, at, dir: b.map((_, i) => at[i + 1].clone().sub(at[i]).normalize()), len: b.map((_, i) => at[i + 1].distanceTo(at[i])), P: at.map(() => V(0, 0, 0)), O: at.map(() => V(0, 0, 0)), fresh: true });
  }
  const inv = new THREE.Quaternion(), par = new THREE.Quaternion(), pin = V(0, 0, 0), last = V(0, 0, 0);
  function swing(dt) {
    const n = Math.max(1, Math.min(6, Math.ceil(dt * 120))), s = dt / n; inv.copy(sp.q).invert();
    for (const c of chains) {
      pin.copy(c.at[0]).applyQuaternion(sp.q).add(sp.p); const { P, O } = c;
      if (c.fresh || pin.distanceToSquared(P[0]) > 1) { c.fresh = false; for (let i = 0; i < P.length; i++) { P[i].copy(c.at[i]).applyQuaternion(sp.q).add(sp.p); O[i].copy(P[i]); } }
      last.copy(P[0]);
      for (let k = 1; k <= n; k++) {
        P[0].lerpVectors(last, pin, k / n);
        for (let i = 1; i < P.length; i++) { u.subVectors(P[i], O[i]).multiplyScalar(0.982); O[i].copy(P[i]); P[i].add(u); P[i].y -= 6 * s * s; }
        for (let it = 0; it < 5; it++) for (let i = 1; i < P.length; i++) { u.subVectors(P[i], P[i - 1]); const l = u.length() || 1e-6, e = (l - c.len[i - 1]) / l; if (i === 1) P[i].addScaledVector(u, -e); else { P[i].addScaledVector(u, -e * 0.5); P[i - 1].addScaledVector(u, e * 0.5); } }
      }
      par.identity();
      for (let i = 0; i < c.b.length; i++) { u.subVectors(P[i + 1], P[i]).applyQuaternion(inv).normalize(); tQ.setFromUnitVectors(c.dir[i], u); c.b[i].quaternion.copy(par.invert()).multiply(tQ); par.copy(tQ); }   // the turn wanted in the blade's space, less what the link before it already did
    }
  }
  // ---------------------------------------------------------------- echoes: each chases a place beside the blade, the outer ones later
  const E = Array.from({ length: ECHOES }, (_, i) => ({ p: V(0, 0, 0), q: new THREE.Quaternion(), k: 0, off: V([0.10, -0.10, 0.17][i], -0.08 - 0.04 * i, 0.12 + 0.08 * i), roll: new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), [-0.09, 0.09, -0.17][i]) })), eM = new THREE.Matrix4(), eS = V(0, 0, 0);
  let want = 0;
  function follow(dt) {
    let n = 0; for (let i = 0; i < ECHOES; i++) {
      const e = E[i], on = i < want ? 1 : 0; if (!on && e.k < 0.01) { e.k = 0; continue; }
      u.copy(e.off).applyQuaternion(sp.q).add(sp.p); tQ.copy(sp.q).multiply(e.roll); const r = 1 - Math.exp(-dt * (22 - 5 * i)); if (e.k === 0) { e.p.copy(u); e.q.copy(tQ); } else { e.p.lerp(u, r); e.q.slerp(tQ, r); }
      e.k += (on - e.k) * (1 - Math.exp(-dt * 3)); if (echo) { eS.set(e.k, e.k, 0.9).multiplyScalar(0.82); echo.setMatrixAt(n, eM.compose(e.p, e.q, eS)); } n++;
    }
    if (echo) { echo.count = n; echo.visible = n > 0; if (n) echo.instanceMatrix.needsUpdate = true; }
  }
  const begin = (act) => { from.h.p.copy(hp.p); from.h.q.copy(hp.q); from.s.p.copy(sp.p); from.s.q.copy(sp.q); A.act = act; act.t = 0; };
  const show = () => { hand.position.copy(hp.p); hand.quaternion.copy(hp.q); sword.position.copy(sp.p); sword.quaternion.copy(sp.q); };
  return {
    chains, echoes: E, set count(n) { want = Math.max(0, Math.min(ECHOES, n | 0)); }, get glow() { return A.glow; }, get act() { return A.act; }, hand: hp, blade: sp,
    get contact() { return A.contact >= 0 && A.act ? A.contact - A.act.t : -1; },
    summon() { idle(A.t); hp.p.copy(HAND_LOW.p); hp.q.copy(HAND_LOW.q); sp.p.copy(BEHIND.p); sp.q.copy(BEHIND.q); for (const c of chains) c.fresh = true; for (const e of E) e.k = 0; begin({ name: 'summon', end: SUMMON }); A.contact = -1; show(); },
    /** k = pace (1 = as authored). Returns the seconds until the steel is through the middle of its arc. */
    strike(name = 'slash', k = 1, hold = false, quick = 1) {
      const D = CUTS[name], T1 = PHASE.wind * k * quick, T2 = T1 + PHASE.cut * k, T3 = T2 + PHASE.rest * k; begin({ name, at: D.at, line: !!D.line, wind: D.wind, snap: D.snap, T: [T1, T2, T3], end: T3, flip: false, hold });
      D.at(0, k0); const near = Math.abs(k0.q.dot(sp.q)); A.act.flip = Math.abs(tQ.copy(k0.q).multiply(half()).dot(sp.q)) > near;   // both edges cut: the nearer one
      return A.contact = T1 + (T2 - T1) * D.hit;
    },
    update(dt, sprint = 0, charge = 0) {
      A.t += dt; A.sprint = sprint; A.charge = charge; idle(A.t); const a = A.act; let heat = 0.28 + 0.10 * Math.sin(A.t * 1.9);
      if (a) { a.t += dt; if (a.hold) a.t = Math.min(a.t, a.T[0]); steel(a.t, sp); palm(a.t, hp); heat = a.name === 'summon' ? 1 - 0.7 * clamp01(a.t / a.end) : a.t < a.T[1] ? 1 : 1 - 0.7 * clamp01((a.t - a.T[1]) / (a.T[2] - a.T[1])); if (a.t >= a.end) A.act = null; }
      else { steel(0, sp); palm(0, hp); } heat = Math.max(heat, charge);
      if (a?.name !== 'summon') apart(); A.glow += (heat - A.glow) * (1 - Math.exp(-dt * 12)); swing(dt); show(); follow(dt);
    },
    /** Ribbon: tip and inner edge over the last `win` seconds of the cut; 0 = nothing to draw, else its strength. */
    trail(tr, TN, win, g) {
      const a = A.act; if (!a?.at) return 0; const t1 = Math.min(a.t, a.T[1]), t0 = Math.max(a.T[0], t1 - win), f = 1 - clamp01((a.t - a.T[1]) / 0.13); if (t1 - t0 < 0.004 || f <= 0) return 0;
      for (let j = 0; j < TN; j++) { steel(t1 - (t1 - t0) * j / (TN - 1), k1); if (a.line) { u.set(0.10, 0, -0.1); v.set(-0.10, 0, -0.1); u.applyQuaternion(k1.q).add(k1.p).applyMatrix4(g.matrix); v.applyQuaternion(k1.q).add(k1.p).applyMatrix4(g.matrix); } else { u.set(0, 0, -1.02).applyQuaternion(k1.q).add(k1.p).applyMatrix4(g.matrix); v.set(0, 0, -0.45).applyQuaternion(k1.q).add(k1.p).applyMatrix4(g.matrix); } if (u.z > -0.16) u.z = -0.16; if (v.z > -0.16) v.z = -0.16; tr.pos[j * 6] = u.x; tr.pos[j * 6 + 1] = u.y; tr.pos[j * 6 + 2] = u.z; tr.pos[j * 6 + 3] = v.x; tr.pos[j * 6 + 4] = v.y; tr.pos[j * 6 + 5] = v.z; }
      return f;
    },
  };
}
const k1 = { p: V(0, 0, 0), q: new THREE.Quaternion() };
