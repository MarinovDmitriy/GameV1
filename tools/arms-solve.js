// Hand-on-weapon solver (runs in the arms stand page, driven by tools/arms-fingers.mjs).
// The weapon near the hand is voxelised (surface + flood fill from outside, so overlapping / open kitbash meshes still
// have a proper inside) and turned into a signed distance field; the hand is its real skin: every vertex that belongs to
// one phalanx (or the palm) is a sample point. The search moves the wrist (6 DOF around the authored socket) with quick
// finger curls around the authored pose, then refines the best poses. Nothing may sink into the weapon; palm and
// finger pads should touch it; the pose should stay close to the authored one.
import * as THREE from 'three';
import { POSES } from '../src/combat/armPoses.js';
import { fingerQuats } from '../src/combat/vmArms.js';
const FN = ['point', 'middle', 'ring', 'pink', 'thumb'];

/** Signed distance field (metres) of world-space triangles inside the box centre ± half. */
export function makeSdf(tris, c, half, h) {
  const n = Math.ceil((half * 2) / h) + 1, N = n * n * n, o = [c.x - half, c.y - half, c.z - half];
  const solid = new Uint8Array(N), id = (x, y, z) => x + n * (y + n * z);
  for (let t = 0; t < tris.length; t += 9) {   // surface voxels: sample the triangle denser than the grid
    const ax = tris[t], ay = tris[t + 1], az = tris[t + 2], bx = tris[t + 3] - ax, by = tris[t + 4] - ay, bz = tris[t + 5] - az, cx = tris[t + 6] - ax, cy = tris[t + 7] - ay, cz = tris[t + 8] - az;
    const L = Math.max(Math.hypot(bx, by, bz), Math.hypot(cx, cy, cz), Math.hypot(bx - cx, by - cy, bz - cz)), m = Math.min(500, Math.max(1, Math.ceil(L / (h * 0.7))));
    for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) {
      const u = i / m, v = j / m, x = Math.round((ax + bx * u + cx * v - o[0]) / h), y = Math.round((ay + by * u + cy * v - o[1]) / h), z = Math.round((az + bz * u + cz * v - o[2]) / h);
      if (x >= 0 && y >= 0 && z >= 0 && x < n && y < n && z < n) solid[id(x, y, z)] = 1;
    }
  }
  // flood fill the outside from the x and y walls (the z walls are cut by barrel and stock)
  const out = new Uint8Array(N), st = new Int32Array(N); let sp = 0;
  const push = (i) => { if (!solid[i] && !out[i]) { out[i] = 1; st[sp++] = i; } };
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { push(id(0, a, b)); push(id(n - 1, a, b)); push(id(a, 0, b)); push(id(a, n - 1, b)); }
  while (sp) { const i = st[--sp], x = i % n, y = ((i / n) | 0) % n, z = (i / (n * n)) | 0; if (x) push(i - 1); if (x < n - 1) push(i + 1); if (y) push(i - n); if (y < n - 1) push(i + n); if (z) push(i - n * n); if (z < n - 1) push(i + n * n); }
  const edt = (toOut) => {   // squared distance (cells) to the nearest outside (or solid) cell — Felzenszwalb, 3 passes
    const f = new Float32Array(N); for (let i = 0; i < N; i++) f[i] = (out[i] === 1) === toOut ? 0 : 1e9;
    const g = new Float64Array(n), v = new Int32Array(n), zz = new Float64Array(n + 1);
    const pass = (s0, s1) => {
      for (let q = 0; q < n; q++) g[q] = f[s0 + q * s1];
      let k = 0; v[0] = 0; zz[0] = -Infinity; zz[1] = Infinity;
      for (let q = 1; q < n; q++) { let s; do { const p = v[k]; s = (g[q] + q * q - (g[p] + p * p)) / (2 * q - 2 * p); } while (s <= zz[k] && --k > -1); k++; v[k] = q; zz[k] = s; zz[k + 1] = Infinity; }
      k = 0; for (let q = 0; q < n; q++) { while (zz[k + 1] < q) k++; f[s0 + q * s1] = (q - v[k]) ** 2 + g[v[k]]; }
    };
    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) pass(id(0, a, b), 1);
    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) pass(id(a, 0, b), n);
    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) pass(id(a, b, 0), n * n);
    return f;
  };
  const dS = edt(false), dO = edt(true), d = new Float32Array(N);
  for (let i = 0; i < N; i++) d[i] = out[i] ? (Math.sqrt(dS[i]) - 0.5) * h : -(Math.sqrt(dO[i]) - 0.5) * h;
  return (x, y, z) => {   // trilinear
    let fx = (x - o[0]) / h, fy = (y - o[1]) / h, fz = (z - o[2]) / h;
    if (!(fx >= 0 && fy >= 0 && fz >= 0 && fx < n - 1 && fy < n - 1 && fz < n - 1)) return 0.1;
    const ix = fx | 0, iy = fy | 0, iz = fz | 0; fx -= ix; fy -= iy; fz -= iz; const i = id(ix, iy, iz), N2 = n * n;
    const a = d[i] + (d[i + 1] - d[i]) * fx, b = d[i + n] + (d[i + n + 1] - d[i + n]) * fx, e = d[i + N2] + (d[i + N2 + 1] - d[i + N2]) * fx, g = d[i + N2 + n] + (d[i + N2 + n + 1] - d[i + N2 + n]) * fx;
    const p = a + (b - a) * fy; return p + (e + (g - e) * fy - p) * fz;
  };
}

/** Skin samples of one hand: points + normals (bone-local, flat [x y z nx ny nz ...]) per bone. */
export function handSamples(meshes, side) {
  const out = {}, v = new THREE.Vector3(), nv = new THREE.Vector3(), seen = {};
  for (const mesh of meshes) { if (!mesh.visible) continue;
    if (mesh.material.name !== 'hand' && mesh.material.name !== 'bare') continue;
    const g = mesh.geometry, P = g.attributes.position, Nn = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, bones = mesh.skeleton.bones, inv = mesh.skeleton.boneInverses;
    for (let i = 0; i < P.count; i++) {
      let bk = 0, bw = 0; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; bk = si.getComponent(i, k); } }
      let nm = bones[bk].name; if (!nm.startsWith(side + '_') || bw < 0.5 || /arm|elbow/.test(nm)) continue;
      v.fromBufferAttribute(P, i); nv.fromBufferAttribute(Nn, i);
      if (nm.endsWith('h')) { nm = nm[nm.length - 2] === '1' ? side + '_wrist' : nm.slice(0, -2) + (nm[nm.length - 2] - 1); bk = bones.findIndex((b) => b.name === nm); }   // a joint's own bone: count it with the piece before it
      if (/palm/.test(nm)) { nm = side + '_wrist'; bk = bones.findIndex((b) => b.name === nm); }
      if (nm.endsWith('4')) { nm = nm.slice(0, -1) + '3'; bk = bones.findIndex((b) => b.name === nm); }   // finger tips
      v.applyMatrix4(inv[bk]); nv.transformDirection(inv[bk]);
      const key = nm.slice(2), kk = key + [v.x, v.y, v.z].map((x) => Math.round(x * 220)).join(); if (seen[kk]) continue; seen[kk] = 1;
      (out[key] ??= []).push(v.x, v.y, v.z, nv.x, nv.y, nv.z);
    }
  }
  return out;
}

/**
 * W = the hand's starting world matrix (wrist bone), base = pose name. Returns { k, W, rep }.
 * opts: range [f, back, knuckle] metres of the position scan, n steps each way, maxRot, wPos/wRot prior weights, iters, fixed.
 */
export function solveHand({ tris, meshes, bones, rest, side, W, base, trigger, opts = {} }) {
  const S = handSamples(meshes, side), sgn = side === 'R' ? 1 : -1;
  const c0 = new THREE.Vector3(), q0 = new THREE.Quaternion(), s0 = new THREE.Vector3(); W.decompose(c0, q0, s0);
  const sdf = makeSdf(tris, c0, 0.33, opts.voxel ?? 0.0034);
  const F = new THREE.Vector3(-sgn, 0, 0), UP = new THREE.Vector3(0, 1, 0), KN = new THREE.Vector3(0, 0, 1);   // hand axes in the wrist frame
  const J = {}; for (const fn of FN) J[fn] = [1, 2, 3].map((j) => ({ p: ((b) => (/palm/.test(b.parent.name) ? rest.get(b).p.clone().add(rest.get(b.parent).p) : rest.get(b).p))(bones[`${side}_${fn}${j}`]), S: S[fn + j] ?? [] }));
  const M = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()], L = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1), fq = {};
  void POSES;
  const quats = (fn, a) => { const k = { [fn]: a }; if (fn === 'thumb') k.thumbAbd = a[3] ?? 0; return fingerQuats(base, k, side, fq, fn)[fn]; };
  const pose = (Wm, fn, a) => { const Q = quats(fn, a); for (let j = 0; j < 3; j++) M[j].multiplyMatrices(j ? M[j - 1] : Wm, L.compose(J[fn][j].p, Q[j], one)); };
  const TOL = 0.0025;   // the voxel surface is fat by about half a voxel and skin gives a little
  const seg = (Mj, pts) => {   // one phalanx: deepest sink (mm) and smallest gap (mm)
    const e = Mj.elements; let pen = 0, gap = 1;
    for (let i = 0; i < pts.length; i += 6) { const x = pts[i], y = pts[i + 1], z = pts[i + 2], d = sdf(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]); if (-d > pen) pen = -d; if (d < gap) gap = d; }
    return [Math.max(0, pen - TOL) * 1000, Math.min(40, Math.max(0, gap - 0.0015) * 1000)];
  };
  const obst = [];   // the thumb must not run through the fingers already posed: their bones as capsules
  const segD = (x, y, z, o) => { const dx = o[3] - o[0], dy = o[4] - o[1], dz = o[5] - o[2]; let t = ((x - o[0]) * dx + (y - o[1]) * dy + (z - o[2]) * dz) / (dx * dx + dy * dy + dz * dz); t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.hypot(o[0] + dx * t - x, o[1] + dy * t - y, o[2] + dz * t - z); };
  const TIP = Object.fromEntries(FN.map((fn) => [fn, rest.get(bones[`${side}_${fn}4`]).p]));
  const A = new THREE.Vector3(), B = new THREE.Vector3();
  const caps = (Wm, fn, a) => { pose(Wm, fn, a); return [0, 1, 2].map((j) => { A.setFromMatrixPosition(M[j]); if (j < 2) B.setFromMatrixPosition(M[j + 1]); else B.copy(TIP[fn]).applyMatrix4(M[2]); return [A.x, A.y, A.z, B.x, B.y, B.z]; }); };
  const fingerE = (Wm, fn, a, prev) => {
    pose(Wm, fn, a); let e = 0, pen = 0, gs = 0; const g = [];
    for (let j = 0; j < 3; j++) { const [p, gp] = seg(M[j], J[fn][j].S); pen = Math.max(pen, p); g.push(gp); gs += gp * [0.4, 1, 1.2][j]; e += p * 0.5 + p * p * 0.05; }
    const isT = fn === 'thumb';
    e += gs * (isT ? 0.03 : fn === 'point' ? 0.025 : 0.05);
    e += (isT ? 0.8 : 0.9) * (a[0] ** 2 + a[1] ** 2 + a[2] ** 2) + 0.8 * (a[3] ?? 0) ** 2;
    if (isT) for (let j = 1; j < 3; j++) {
      A.setFromMatrixPosition(M[j]); if (j === 1) B.setFromMatrixPosition(M[2]); else B.copy(TIP.thumb).applyMatrix4(M[2]);
      for (const t of [0.3, 0.65, 1]) for (const o of obst) { const m = 0.019 * s0.x - segD(A.x + (B.x - A.x) * t, A.y + (B.y - A.y) * t, A.z + (B.z - A.z) * t, o); if (m > 0) { e += m * 350; pen = Math.max(pen, m * 1000 - 3); } }
    } else if (prev) e += 0.9 * ((a[0] - prev[0]) ** 2 + 0.7 * (a[1] - prev[1]) ** 2 + 0.4 * (a[2] - prev[2]) ** 2);   // fingers move together
    return { e, pen, g };
  };
  const LIM = { thumb: [[-0.6, 0.6], [-0.6, 0.7], [-0.6, 0.8], [-0.6, 0.6]], f: [[-0.8, 0.8], [-1.0, 0.7], [-0.8, 0.6]] };
  const clampA = (fn, a) => a.map((v, i) => { const l = (fn === 'thumb' ? LIM.thumb : LIM.f)[i]; return v < l[0] ? l[0] : v > l[1] ? l[1] : v; });
  const solveFinger = (Wm, fn, prev, fine) => {
    let best = null; const tryA = (a) => { a = clampA(fn, a); const r = fingerE(Wm, fn, a, prev); if (!best || r.e < best.e - 1e-6) best = { ...r, a }; };
    if (fn === 'thumb') for (const a3 of [-0.35, 0, 0.35]) for (const a0 of [-0.35, 0, 0.35]) for (const a1 of [-0.35, 0, 0.4]) tryA([a0, a1, a1, a3]);
    else for (let a0 = -0.6; a0 <= 0.61; a0 += fine ? 0.15 : 0.3) for (let a1 = -0.8; a1 <= 0.61; a1 += fine ? 0.2 : 0.35) tryA([a0, a1, a1 * 0.7]);
    for (let st = 0.12; st > (fine ? 0.01 : 0.05); st *= 0.5) for (let it = 0; it < (fine ? 6 : 2); it++) { const e0 = best.e; for (let i = 0; i < (fn === 'thumb' ? 4 : 3); i++) for (const sg of [-1, 1]) { const a = best.a.slice(); a[i] += sg * st; tryA(a); } if (best.e > e0 - 1e-4) break; }
    return best;
  };
  // palm: no wrist-bone skin may sink; the skin that faces the palm side should lie on the weapon
  const palmPts = S.wrist, isPad = new Uint8Array(palmPts.length); for (let i = 0; i < palmPts.length; i += 6) isPad[i] = palmPts[i + 4] < -0.4 && palmPts[i] * -sgn > 0.05 ? 1 : 0;
  const palmE = (Wm) => {
    const e = Wm.elements; let pen = 0, sum = 0; const gs = [];
    for (let i = 0; i < palmPts.length; i += 6) { const x = palmPts[i], y = palmPts[i + 1], z = palmPts[i + 2], d = sdf(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]); if (-d > pen) pen = -d; if (isPad[i]) gs.push(Math.max(0, d) * 1000); }
    gs.sort((a, b) => a - b); const n = Math.max(3, (gs.length * 0.4) | 0); for (let i = 0; i < n; i++) sum += Math.min(40, gs[i]);
    pen = Math.max(0, pen - TOL) * 1000; return { pen, gap: sum / n, e: pen * 0.8 + pen * pen * 0.08 + (sum / n) * 0.2 };
  };
  const handE = (Wm, fine, cut = 1e9) => {
    const P0 = palmE(Wm); let e = P0.e; if (e > cut) return null;
    if (trigger) { caps(Wm, 'point', [0, 0, 0]); const t = A.copy(TIP.point).applyMatrix4(M[2]).distanceTo(trigger) * 1000; e += Math.min(80, Math.max(0, t - 12)) * (opts.wTrig ?? 0.07); if (e > cut) return null; }
    const res = {}; let prev = null; obst.length = 0;
    for (const fn of ['middle', 'ring', 'pink', 'point', 'thumb']) {
      if (fn === 'point') prev = base === 'pistol' ? null : res.middle.a;
      if (fn === 'thumb') for (const o of ['point', 'middle', 'ring']) obst.push(...caps(Wm, o, res[o].a));
      const r = solveFinger(Wm, fn, prev, fine); res[fn] = r; prev = r.a; e += r.e; if (e > cut) return null;
    }
    return { e, res, palm: P0 };
  };
  // d: offsets along the hand's own axes (fingers, back, knuckle line) + tilts about them
  const build = (d) => { const Q = q0.clone(), t = new THREE.Quaternion(); Q.multiply(t.setFromAxisAngle(F, d[3])).multiply(t.setFromAxisAngle(UP, d[4])).multiply(t.setFromAxisAngle(KN, d[5]));
    const p = F.clone().multiplyScalar(d[0]).addScaledVector(UP, d[1]).addScaledVector(KN, d[2]).applyQuaternion(q0); return new THREE.Matrix4().compose(p.add(c0), Q, s0); };
  const wPos = opts.wPos ?? 1, wRot = opts.wRot ?? 1;
  const prior = (d) => wPos * 40 * Math.max(0, Math.hypot(d[0], d[1], d[2]) - 0.01) + wRot * 5 * (d[3] ** 2 + d[4] ** 2 + d[5] ** 2);
  const evalD = (d, fine, cut) => { const pr = prior(d), r = handE(build(d), fine, cut - pr); if (!r) return null; r.e += pr; r.d = d; return r; };
  let pool = [], evals = 0; const R = opts.range ?? [0.05, 0.04, 0.05], n = opts.n ?? [3, 3, 3], mr = opts.maxRot ?? 0.4;
  const rndOf = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647) * 2 - 1; };
  if (!opts.fixed) {
    for (let i = -n[0]; i <= n[0]; i++) for (let j = -n[1]; j <= n[1]; j++) for (let k = -n[2]; k <= n[2]; k++) { evals++; const r = evalD([(i / Math.max(1, n[0])) * R[0], (j / Math.max(1, n[1])) * R[1], (k / Math.max(1, n[2])) * R[2], 0, 0, 0], false, pool.length >= 5 ? pool[4].e : 1e9); if (r) { pool.push(r); pool.sort((a, b) => a.e - b.e); if (pool.length > 5) pool.length = 5; } }
    const rnd = rndOf(7);
    pool = pool.map((b) => { let sp = 0.012, sr = 0.2; for (let it = 0; it < (opts.iters ?? 200); it++) { const d = b.d.map((v, i) => v + rnd() * (i < 3 ? sp : sr) * (rnd() > 0 ? 1 : 0.2)); for (let i = 3; i < 6; i++) d[i] = Math.max(-mr, Math.min(mr, d[i])); evals++; const r = evalD(d, false, b.e); if (r && r.e < b.e) b = r; else { sp = Math.max(0.0015, sp * 0.985); sr = Math.max(0.03, sr * 0.985); } } return b; }).sort((a, b) => a.e - b.e);
  } else pool = [{ d: [0, 0, 0, 0, 0, 0] }];
  let best = null;
  for (const b of pool.slice(0, 2)) {
    let x = evalD(b.d, true, 1e9), sp = 0.004, sr = 0.05; const rnd = rndOf(11);
    if (!opts.fixed) for (let it = 0; it < 50; it++) { const d = x.d.map((v, i) => v + rnd() * (i < 3 ? sp : sr)); const r = evalD(d, true, x.e); if (r && r.e < x.e) x = r; else { sp *= 0.96; sr *= 0.96; } }
    if (!best || x.e < best.e) best = x;
  }
  const k = {}; for (const fn of ['thumb', 'point', 'middle', 'ring', 'pink']) k[fn] = best.res[fn].a.slice(0, 3).map((v) => +v.toFixed(3)); k.thumbAbd = +(best.res.thumb.a[3] ?? 0).toFixed(3);
  const rep = { e: +best.e.toFixed(2), palm: `${best.palm.pen.toFixed(1)}|${best.palm.gap.toFixed(0)}`, moved: best.d.map((v, i) => Math.round(v * (i < 3 ? 1000 : 57.3))).join() };
  for (const fn of FN) rep[fn] = `${best.res[fn].pen.toFixed(1)}|${best.res[fn].g.map((v) => v.toFixed(0)).join('/')}`;
  return { k, rep, evals, W: build(best.d) };
}

/** Measure the hand as it is posed now: per part "deepest sink mm (> 0 = inside) | gap mm" of each joint. */
export function measureHand({ tris, meshes, bones, side }) {
  const S = handSamples(meshes, side), c = new THREE.Vector3().setFromMatrixPosition(bones[`${side}_wrist`].matrixWorld), sdf = makeSdf(tris, c, 0.33, 0.0034), v = new THREE.Vector3(), rep = {}; let worst = 0;
  for (const nm of Object.keys(S).sort()) {
    const b = bones[`${side}_${nm}`].matrixWorld, pts = S[nm]; let pen = 0, gap = 1;
    for (let i = 0; i < pts.length; i += 6) { v.set(pts[i], pts[i + 1], pts[i + 2]).applyMatrix4(b); const d = sdf(v.x, v.y, v.z); pen = Math.max(pen, -d); gap = Math.min(gap, d); }
    pen = Math.max(0, pen - 0.0025) * 1000; worst = Math.max(worst, pen);
    (rep[nm.replace(/\d$/, '')] ??= []).push(pen > 0 ? 'IN' + pen.toFixed(1) : (Math.max(0, gap) * 1000).toFixed(0));
  }
  return { worst: +worst.toFixed(1), ...Object.fromEntries(Object.entries(rep).map(([k, a]) => [k, a.join('/')])) };
}
