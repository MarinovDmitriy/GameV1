// Plant the feet of a run or a walk that skates: a sole on the floor goes back evenly and straight at the ground speed, whichever point of it touches
// (heel or ball), the legs are solved again to reach it, the pelvis comes down where they would be too short. The rest of the clip stays what it was.
//   node plantfeet.mjs <in.glb> <out.glb> <spec.json>
// spec: { "plant": { clip: { from?: source clip, v?: ground speed (heights / s, else the median of the clip), touch?: how near the floor a sole counts as down (heights),
//   min?: frames it stays down at least, drop?: crouch (heights), wide?: spacing of the feet ×, pose?: { bone: { x|y|z: [deg, swing, times per clip, phase] } } } }, "drop": [clips] }
// pose turns a bone about the axes of the model (x + = forward, y + = to its left, z + = to its right side down): deg + swing · cos(2π(times · p − phase)), p = 0…1 through the clip.
import { NodeIO, VertexLayout } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune } from '@gltf-transform/functions';
import { Object3D, Matrix4, Quaternion as Q, Vector3 as V } from 'three';
import { readFileSync } from 'node:fs';
const [, , base, out, specF] = process.argv, spec = JSON.parse(readFileSync(specF, 'utf8')), FPS = 30, TAU = Math.PI * 2;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).setVertexLayout(VertexLayout.SEPARATE), D = await io.read(base), root = D.getRoot(), buf = root.listBuffers()[0], skin = root.listSkins()[0];
const O = new Map(), top = new Object3D(), mk = (n, p) => { const o = new Object3D(); o.name = n.getName(); o.position.fromArray(n.getTranslation()); o.quaternion.fromArray(n.getRotation()); o.scale.fromArray(n.getScale()); p.add(o); O.set(n, o); for (const c of n.listChildren()) mk(c, o); };
for (const n of root.listScenes()[0].listChildren()) mk(n, top);
const J = skin.listJoints(), ib = skin.getInverseBindMatrices(), IB = J.map((_, i) => new Matrix4().fromArray(ib.getElement(i, []))), jo = J.map((n) => O.get(n)), find = (rx, l) => jo.filter((o) => rx.test(o.name) && !/twist|ik|end$/i.test(o.name) && (l === undefined || left(o.name) === l));
const left = (n) => /(^|[_.\s])l($|[_.\s])|left/i.test(n), pel = find(/pelvis|hips/i)[0], rest = jo.map((o) => [o.position.clone(), o.quaternion.clone()]);
const legs = [true, false].map((l) => { const foot = find(/foot/i, l)[0], calf = foot.parent, thigh = calf.parent; return { foot, calf, thigh }; });
// soles: the lowest vertex of the front and of the back half of every foot, held by the joint that moves it
const prim = root.listNodes().filter((n) => n.getSkin() === skin && n.getMesh()).flatMap((n) => n.getMesh().listPrimitives()); let lo = Infinity, hi = -Infinity;
for (const g of legs) {
  const own = new Set(); g.foot.traverse((o) => own.add(jo.indexOf(o))); const P = [], v = new V();
  for (const p of prim) { const ps = p.getAttribute('POSITION'), ji = p.getAttribute('JOINTS_0'), wt = p.getAttribute('WEIGHTS_0'); for (let i = 0; i < ps.getCount(); i++) { v.fromArray(ps.getElement(i, [])); lo = Math.min(lo, v.y); hi = Math.max(hi, v.y); const w = wt.getElement(i, []), k = w.indexOf(Math.max(...w)), j = ji.getElement(i, [])[k]; if (w[k] > 0.5 && own.has(j)) P.push([j, v.clone()]); } }
  const l = Math.min(...P.map((q) => q[1].y)), H = hi - lo, low = P.filter((q) => q[1].y < l + 0.03 * H), z0 = Math.min(...low.map((q) => q[1].z)), z1 = Math.max(...low.map((q) => q[1].z)), mid = (z0 + z1) / 2;
  g.sole = [(q) => q[1].z >= mid, (q) => q[1].z < mid].map((f) => low.filter(f).sort((a, b) => a[1].y - b[1].y)[0]).filter(Boolean).map(([j, p]) => ({ j, p: p.clone().applyMatrix4(IB[j]) }));
}
const wq = (o) => o.getWorldQuaternion(new Q()), wp = (o) => o.getWorldPosition(new V()), upd = () => top.updateMatrixWorld(true);
const turn = (o, q) => { const pq = wq(o.parent); o.quaternion.copy(pq.clone().invert().multiply(q).multiply(pq).multiply(o.quaternion)); o.updateMatrixWorld(true); };   // q in the space of the model
const pc = (a, k) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * k))]; };
const at = (s, u, rot) => { const T = s.getInput().getArray(), W = s.getOutput(); if (u <= T[0]) return W.getElement(0, []); const e = T.length - 1; if (u >= T[e]) return W.getElement(e, []); let i = 1; while (T[i] < u) i++; const k = (u - T[i - 1]) / (T[i] - T[i - 1]), a = W.getElement(i - 1, []), b = W.getElement(i, []); return rot ? new Q().fromArray(a).slerp(new Q().fromArray(b), k).toArray() : a.map((x, q) => x + (b[q] - x) * k); };
const H0 = hi - lo; const done = [];
for (const [name, g] of Object.entries(spec.plant)) {
  const A = root.listAnimations().find((a) => a.getName() === (g.from ?? name)); if (!A) throw new Error('no clip ' + name);
  const ch = A.listChannels().filter((c) => c.getTargetNode() && c.getTargetPath() !== 'scale').map((c) => [O.get(c.getTargetNode()), c.getTargetPath() === 'rotation', c.getSampler()]), dur = Math.max(...ch.map((c) => c[2].getInput().getMax([])[0])), N = Math.round(dur * FPS);
  const set = (u) => { jo.forEach((o, i) => { o.position.copy(rest[i][0]); o.quaternion.copy(rest[i][1]); }); for (const [o, r, s] of ch) (r ? o.quaternion : o.position).fromArray(at(s, u, r)); upd(); };
  set(0); const p0 = wp(pel), k = wp(jo.find((o) => /^head$/i.test(o.name)) ?? pel).y; set(dur); const drift = wp(pel).sub(p0); drift.y = 0; if (Math.hypot(drift.x, drift.z) < 0.02 * H0) drift.set(0, 0, 0); const H = H0;
  const move = (o, d) => { const w = wp(o).add(d); o.parent.worldToLocal(w); o.position.copy(w); o.updateMatrixWorld(true); };
  // 1. where the soles are
  const F = legs.map(() => []); const src = (i) => { set(i / N * dur); move(pel, drift.clone().multiplyScalar(-i / N)); };
  for (let i = 0; i < N; i++) { src(i); legs.forEach((l, s) => { const S = l.sole.map(({ j, p }) => p.clone().applyMatrix4(jo[j].matrixWorld)), a = wp(l.foot); if (g.wide) { const dx = (a.x - wp(pel).x) * (g.wide - 1); a.x += dx; S.forEach((q) => { q.x += dx; }); } F[s].push({ a, S, low: Math.min(...S.map((q) => q.y)) }); }); }
  const thr = (g.touch ?? 0.035) * H, stat = [], C = legs.map(() => []);
  const down = F.map((f) => { const fl = pc(f.map((q) => q.low), 0.06), D2 = f.map((q, i) => { const n = f[(i + 1) % N], b = f[(i + N - 1) % N]; return q.low < fl + thr && (n.S[0].z - b.S[0].z < 0 || n.S.at(-1).z - b.S.at(-1).z < 0); }); f.fl = fl; return D2; });
  const pairs = []; F.forEach((f, s) => { for (let i = 0; i < N; i++) { const n = (i + 1) % N; if (down[s][i] && down[s][n]) { const b = f[i].S.map((q, j) => [q.y + f[n].S[j].y, q.z - f[n].S[j].z]).sort((x, y) => x[0] - y[0])[0]; pairs.push(b[1] * FPS); } } });
  const v = g.v ? g.v * H : pc(pairs, 0.5);
  F.forEach((f, s) => {
    const d = down[s], runs = []; for (let i = 0; i < N; i++) if (d[i] && !d[(i + N - 1) % N]) { let n = 1; while (d[(i + n) % N] && n < N) n++; runs.push([i, n]); }
    const R = runs.filter((r) => r[1] >= 2).map(([i, n]) => { while (n < (g.min ?? 0)) { const a = f[(i + N - 1) % N].low, b = f[(i + n) % N].low; if (a < b) i = (i + N - 1) % N; n++; } return [i, n]; }), c = C[s] = Array(N).fill(null);
    for (const [i0, n] of R) {
      const cs = [new V()]; for (let j = 0; j + 1 < n; j++) { const a = f[(i0 + j) % N], b = f[(i0 + j + 1) % N], q = a.S.map((x, k) => [x.y - a.low + b.S[k].y - b.low, k]).sort((x, y) => x[0] - y[0])[0][1]; cs.push(new V(cs[j].x - (b.S[q].x - a.S[q].x), 0, cs[j].z - v / FPS - (b.S[q].z - a.S[q].z))); }
      const m = cs.reduce((a, b) => a.add(b), new V()).multiplyScalar(1 / n); cs.forEach((q, j) => { q.sub(m); q.y = -f[(i0 + j) % N].low; c[(i0 + j) % N] = q; });
    }
    stat.push(R.map((r) => r.join('+')).join(' '));
    for (const [i0, n] of R) {   // through the air the foot flows from one stance into the next, leaving and landing at the speed of the floor
      const a = (i0 + n - 1) % N; let len = 1; while (!c[(a + len) % N] && len < N) len++; if (len === 1) continue; const b = (a + len) % N, vel = (i, j) => c[j].clone().sub(c[i]), m0 = n > 1 ? vel((a + N - 1) % N, a).multiplyScalar(0.5 * Math.min(len, 5)) : new V(), m1 = c[(b + 1) % N] ? vel(b, (b + 1) % N).multiplyScalar(0.5 * Math.min(len, 5)) : new V();
      const T = []; for (let j = 1; j < len; j++) { const x = j / len, x2 = x * x, x3 = x2 * x, i = (a + j) % N, q = c[a].clone().multiplyScalar(2 * x3 - 3 * x2 + 1).addScaledVector(m0, x3 - 2 * x2 + x).addScaledVector(c[b], 3 * x2 - 2 * x3).addScaledVector(m1, x3 - x2); q.y = Math.max(q.y, -f[i].low + 0.03 * H * Math.sin(Math.PI * x)); T.push([i, q]); } for (const [i, q] of T) c[i] = q;
    }
    c.forEach((q, i) => { c[i] = q ?? new V(0, -f.fl, 0); });
  });
  // 2. how far the pelvis must come down so that every leg reaches
  const wide = legs.map((l) => { src(0); return [wp(l.thigh).distanceTo(wp(l.calf)), wp(l.calf).distanceTo(wp(l.foot))]; }), need = []; const crouch = (g.drop ?? 0) * H, fl = Math.min(...F.map((f) => f.fl));
  const posed = (i) => { src(i); for (const [b, ax] of Object.entries(g.pose ?? {})) { const o = jo.find((x) => x.name === b); if (!o) throw new Error('no bone ' + b); for (const a in ax) { const [deg, sw = 0, k = 1, ph = 0] = ax[a]; turn(o, new Q().setFromAxisAngle(new V(+(a === 'x'), +(a === 'y'), +(a === 'z')), (deg + sw * Math.cos(TAU * (k * i / N - ph))) * Math.PI / 180)); } } };
  for (let i = 0; i < N; i++) { posed(i); let dn = 0; legs.forEach((l, s) => { const h = wp(l.thigh); h.y -= fl + crouch; const t = F[s][i].a.clone().add(C[s][i]), mx = (wide[s][0] + wide[s][1]) * 0.985, r = Math.hypot(h.x - t.x, h.z - t.z); if (h.distanceTo(t) > mx) dn = Math.max(dn, h.y - t.y - Math.sqrt(Math.max(0, mx * mx - r * r))); }); need.push(dn); }
  let K = need.map((_, i) => Math.max(...[-1, 0, 1].map((j) => need[(i + j + N) % N]))); for (let r = 0; r < 2; r++) K = K.map((x, i) => (K[(i + N - 1) % N] + 2 * x + K[(i + 1) % N]) / 4);
  // 3. solve and write down
  const rows = jo.map(() => [[], []]); let miss = 0;
  for (let i = 0; i <= N; i++) {
    const f = i % N; posed(f); const keep = legs.map((l) => wq(l.foot)); move(pel, new V(0, -fl - crouch - K[f], 0));
    legs.forEach((l, s) => {
      const t = F[s][f].a.clone().add(C[s][f]), [la, lb] = wide[s], h = wp(l.thigh), k0 = wp(l.calf), a0 = wp(l.foot), u0 = a0.clone().sub(h).normalize(), E = t.clone().sub(h), L = Math.min(la + lb - 1e-4 * H, Math.max(Math.abs(la - lb) + 1e-3 * H, E.length())), u = E.clone().normalize(); miss = Math.max(miss, E.length() - la - lb);
      let pole = k0.clone().sub(h); pole.addScaledVector(u0, -pole.dot(u0)); if (pole.length() < 0.01 * H) pole.set(0, 0, 1); pole.applyQuaternion(new Q().setFromUnitVectors(u0, u)); pole.addScaledVector(u, -pole.dot(u)).normalize();
      const x = (la * la - lb * lb + L * L) / (2 * L), kn = h.clone().addScaledVector(u, x).addScaledVector(pole, Math.sqrt(Math.max(0, la * la - x * x))), an = h.clone().addScaledVector(u, L);
      turn(l.thigh, new Q().setFromUnitVectors(k0.clone().sub(h).normalize(), kn.clone().sub(h).normalize())); turn(l.calf, new Q().setFromUnitVectors(wp(l.foot).sub(wp(l.calf)).normalize(), an.clone().sub(wp(l.calf)).normalize())); turn(l.foot, keep[s].clone().multiply(wq(l.foot).invert()));
    });
    jo.forEach((o, j) => { rows[j][0].push(o.position.toArray()); const q = o.quaternion.toArray(), p = rows[j][1].at(-1); rows[j][1].push(p && p.reduce((a, b, z) => a + b * q[z], 0) < 0 ? q.map((x) => -x) : q); });
  }
  const time = D.createAccessor().setType('SCALAR').setBuffer(buf).setArray(Float32Array.from({ length: N + 1 }, (_, i) => i / FPS)), one = D.createAccessor().setType('SCALAR').setBuffer(buf).setArray(new Float32Array([0])), B = D.createAnimation(name);
  jo.forEach((o, j) => { for (const r of [0, 1]) { const R = rows[j][r], flat = R.every((x) => x.every((y, q) => Math.abs(y - R[0][q]) < 2e-5 * (r ? 1 : H))), W = flat ? [R[0]] : R; if (flat && !r && R[0].every((y, q) => Math.abs(y - rest[j][0].getComponent(q)) < 1e-5 * H)) continue; const acc = D.createAccessor().setBuffer(buf).setType(r ? 'VEC4' : 'VEC3'), d = W.flat(); if (r) acc.setArray(Int16Array.from(d, (x) => Math.round(x * 32767))).setNormalized(true); else acc.setArray(Float32Array.from(d)); const s = D.createAnimationSampler().setInput(flat ? one : time).setOutput(acc).setInterpolation('LINEAR'); B.addSampler(s).addChannel(D.createAnimationChannel().setSampler(s).setTargetNode(J[j]).setTargetPath(r ? 'rotation' : 'translation')); } });
  done.push([A, B, name]); const spread = (a) => [0.1, 0.5, 0.9].map((k) => (pc(a, k) / H).toFixed(2)).join('/');
  console.log(name, 'frames', N, 'v', (v / H).toFixed(3), 'H/s, was', spread(pairs), '· down', stat.map((s) => '[' + s + ']').join(' '), '· pelvis lowered by', (Math.max(...K) / H + (g.drop ?? 0)).toFixed(3), '· leg short by', (Math.max(0, miss) / H).toFixed(3));
}
for (const [A, , name] of done) if (A.getName() === name) A.dispose();
for (const a of root.listAnimations()) if ((spec.drop ?? []).includes(a.getName())) a.dispose();
await D.transform(prune({ keepLeaves: true, keepAttributes: true, keepIndices: true, keepSolidTextures: true })); await io.write(out, D);
