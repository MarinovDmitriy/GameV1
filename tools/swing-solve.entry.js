// Fits the authored keys of the swings to a living arm (bundled for node by tools/swing-solve.mjs).
import * as THREE from 'three';
import { SHAPES, SPEC, CHARGE, REST_EDGE, chargeOf, shapesOf, makeHold, holdPrice, armQuat, sampleKeys, pairX } from '../src/combat/melee/anim.js';
import { keepFit } from '../src/combat/armFit.js';
void keepFit;
const V = (a) => new THREE.Vector3(...a), GLB_SCALE = { reaper: 1.0, daggers: 0.9, nocturne: 1.3, flail: 1.1, chakram: 1.15 }, UP = new THREE.Vector3(0, 1, 0);
const pack = (p, q) => [...p.toArray(), ...q.toArray()].map((v) => +v.toFixed(4));
/** Whole path of one shape: price of the arms on the way, whips of the forearm, faithfulness to the drawing. */
function pathPrice(hold, keys, rest, seg = 10) {
  const P = new THREE.Vector3(), Q = new THREE.Quaternion(), q0 = new THREE.Quaternion(); let J = 0, first = true; for (const { o } of hold) { o.px = undefined; o.keep = 0.9; }
  const last = hold.map(() => new THREE.Vector3());
  for (let i = 0; i < keys.length - 1; i++) for (let s = i ? 1 : 0; s <= seg; s++) {
    const t = keys[i].t + (keys[i + 1].t - keys[i].t) * s / seg; if (sampleKeys(keys, t, P, Q, rest.p, rest.q) < 0) { P.copy(keys[0].p); Q.copy(keys[0].q); }
    const v = P.y < -0.45 ? 0.1 : 1;                               // still below the frame
    J += v * Math.min(60, holdPrice(hold, P.toArray(), Q, !first));
    if (!first) { const dh = q0.angleTo(Q); hold.forEach(({ o }, k) => { const df = last[k].angleTo(_f.set(o.px, o.py, o.pz)); const x = df - dh * 0.9 - 0.08; if (x > 0) J += v * 14 * x * x + v * 3 * x; }); }
    hold.forEach(({ o }, k) => last[k].set(o.px, o.py, o.pz)); q0.copy(Q); first = false;
  }
  return J / seg;
}
const _f = new THREE.Vector3();
export function solve(id, only, log = () => {}) {
  const sp = SPEC[id], hold = makeHold(id, 1, GLB_SCALE[id] ?? 1), out = {}, off = sp.off ?? [0, 0, 0];
  const rest = { p: V(sp.rest.p), q: armQuat(hold, sp.rest.p, sp.rest.d, V(sp.rest.e ?? REST_EDGE), null).clone() };
  const c = CHARGE[chargeOf(sp)], cp = c.p.map((v, i) => v + off[i]); out.rest = [pack(rest.p, rest.q)]; out.charge = [pack(V(cp), armQuat(hold, cp, c.d, V([0, 0, -0.3]), rest.q))];
  for (const name of shapesOf(id)) {
    if (only && !only.includes(name)) continue;
    const src = SHAPES[name](), draw = name === 'equip', K = src.map((k) => (k.p === 'REST' ? { rest: true, t: k.t, ease: k.ease } : { t: k.t, ease: k.ease, src: k, P0: V(k.p.map((v, i) => v + off[i])), D0: V(k.d).normalize(), x: [0, 0, 0, 0, 0, 0] }));   // x: roll, tilt a, tilt b, shift
    if (sp.dual) for (const k of K) if (k.P0) k.P0.x = pairX(k.P0.x);
    const A = K.filter((k) => !k.rest); let prev = rest.q;
    const want = (i) => { const k = K[i], D = (j) => K[j]?.D0, before = i > 0 && k.src.trail ? D(i - 1) ?? k.D0 : k.D0, after = D(i + 1) ?? k.D0; return new THREE.Vector3().subVectors(k.src.trail && !K[i + 1]?.src?.trail ? k.D0 : after, before); };
    K.forEach((k, i) => {
      if (k.rest) return; k.W = want(i); const wl = Math.min(1, k.W.length()); if (wl > 1e-4) k.W.setLength(k.src.trail ? wl : wl * 0.3);
      k.base = armQuat(hold, k.P0.toArray(), k.D0.toArray(), k.W, prev, new THREE.Quaternion()).clone(); prev = k.base; k.p = new THREE.Vector3(); k.q = new THREE.Quaternion();
      k.A1 = new THREE.Vector3().crossVectors(k.D0, Math.abs(k.D0.y) < 0.8 ? UP : new THREE.Vector3(1, 0, 0)).normalize(); k.A2 = new THREE.Vector3().crossVectors(k.D0, k.A1);
    });
    const tq = new THREE.Quaternion(), pose = (k) => { const x = k.x; k.q.copy(k.base).premultiply(tq.setFromAxisAngle(k.D0, x[0])).premultiply(tq.setFromAxisAngle(k.A1, x[1])).premultiply(tq.setFromAxisAngle(k.A2, x[2])); k.p.copy(k.P0).add(_f.set(x[3], x[4], x[5])); if (sp.dual) k.p.x = Math.max(k.p.x, 0.06); };
    A.forEach(pose);
    const seq = draw ? K : [{ t: 0, p: rest.p, q: rest.q, ease: 'lin' }, ...K];
    const cost = () => {
      let J = pathPrice(hold, seq, rest);
      for (const k of A) { const w = k.src.hit ? 2 : 1, x = k.x; J += w * (0.5 * ((x[1] / 0.2) ** 2 + (x[2] / 0.2) ** 2) + 0.5 * ((x[3] / 0.045) ** 2 + (x[4] / 0.045) ** 2 + (x[5] / 0.05) ** 2)); J += 0.9 * k.W.length() * (1 - k.W.clone().normalize().dot(_f.set(0, 0, -1).applyQuaternion(k.q))); }
      return J;
    };
    let J = cost(); const J0 = J, lim = [9, 0.42, 0.42, 0.09, 0.09, 0.1];
    const tryAt = (k, j, v) => { const o = k.x[j]; if (Math.abs(v) > lim[j]) return false; k.x[j] = v; pose(k); const n = cost(); if (n < J - 1e-3) { J = n; return true; } k.x[j] = o; pose(k); return false; };
    // turn a run of neighbours together: the way out of a bad arrangement is seldom one key long
    const tryRun = (i, n, a) => { const R = A.slice(i, i + n), o = R.map((k) => k.x[0]); R.forEach((k) => { k.x[0] += a; pose(k); }); const c = cost(); if (c < J - 1e-3) { J = c; return; } R.forEach((k, m) => { k.x[0] = o[m]; pose(k); }); };
    for (let pass = 0; pass < 2; pass++) { for (const n of [A.length, 3, 2, 1]) for (let i = 0; i + n <= A.length; i++) for (let a = 1; a < 12; a++) tryRun(i, n, a * Math.PI / 6); }
    for (const st of [1, 1, 1, 0.5, 0.5, 0.25]) for (const k of A) for (let j = 0; j < 6; j++) { const d = [0.25, 0.14, 0.14, 0.03, 0.03, 0.03][j] * st; if (!tryAt(k, j, k.x[j] + d)) tryAt(k, j, k.x[j] - d); else tryAt(k, j, k.x[j] + d); }
    for (let i = 0; i < A.length; i++) for (const a of [-0.5, -0.25, 0.25, 0.5]) tryRun(i, 1, a);
    out[name] = A.map((k) => pack(k.p, k.q)); log(`${id} ${name}: ${J0.toFixed(1)} -> ${J.toFixed(1)}   shift ${Math.max(...A.map((k) => Math.hypot(k.x[3], k.x[4], k.x[5]) * 100)).toFixed(1)} cm, tilt ${(Math.max(...A.map((k) => Math.hypot(k.x[1], k.x[2]))) * 57.3).toFixed(0)}°`);
  }
  return out;
}
export const ids = Object.keys(SPEC);
