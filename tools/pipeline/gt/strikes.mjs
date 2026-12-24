// Strikes for the sculpt bosses, keyed by hand: key poses in, clips out. No source animation: the body starts from its own idle stance, the pelvis leads, the
// spine follows, the arms come last; the feet stand (two-bone IK), coats, gowns and tails are simulated behind it. Runs after sculpt_anim.py, on its GLB.
//   node strikes.mjs <in.glb> <out.glb> <strikes/<boss>.mjs>
// The spec exports { base: idle clip, gust?: × of every G, clips: { name: { hit, from?: [clip, time], keys: [[t, pose], …], shake?: [t0, t1, deg], hold?: the last pose stays, late?: s added to the moment of the blow, aim?: false = leave the keys where they are, lead?, blaze?: [moments the widow's crystal flares] } }, dyn, drop: [clips] }.
// A pose holds any of (what is missing runs on between its neighbours; the first and the last key are the idle stance):
//   P [left, up, forward] pelvis, heights         H [lean, turn, tilt] pelvis, S the same for the spine on top of it, N for the head against the player's direction
//                                                 (degrees: lean + = forward, turn + = to its left, tilt + = to its right)
//   R, L, RB, LB, RC, LC [out, up, reach, elbow, wrist] an arm: out = degrees from straight ahead to its own side, up = degrees above the horizon (over 90 = behind the head),
//                                                 both in the frame of the chest; reach 0…1; elbow = turned outwards / up; wrist = bent in
//   FR, FL [left, up, forward, toe] a foot against its place in the idle, toe + = down
//   G [left, up, forward] a gust in the cloth      T [turn, curl] the tail: + = to its left, + = up; runs down the tail as a whip      W [fold, beat] the wings: fold −110 = spread wide, −250 = shut round him in front, + = folded behind; beat − = up
import { NodeIO, VertexLayout } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune } from '@gltf-transform/functions';
import { Matrix4, Object3D, Quaternion as Q, Vector3 as V } from 'three';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const [, , inF, outF, specF] = process.argv, spec = (await import(pathToFileURL(resolve(specF)))).default, FPS = 30, RAD = Math.PI / 180;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).setVertexLayout(VertexLayout.SEPARATE), D = await io.read(inF), root = D.getRoot(), buf = root.listBuffers()[0], skin = root.listSkins()[0];
const O = new Map(), top = new Object3D(), mk = (n, p) => { const o = new Object3D(); o.name = n.getName(); o.position.fromArray(n.getTranslation()); o.quaternion.fromArray(n.getRotation()); o.scale.fromArray(n.getScale()); p.add(o); O.set(n, o); for (const c of n.listChildren()) mk(c, o); };
for (const n of root.listScenes()[0].listChildren()) mk(n, top);
const J = skin.listJoints(), ib = skin.getInverseBindMatrices(), jo = J.map((n) => O.get(n)), B = Object.fromEntries(jo.map((o) => [o.name, o]));
const wq = (o) => o.getWorldQuaternion(new Q()), wp = (o) => o.getWorldPosition(new V()), upd = () => top.updateMatrixWorld(true);
const rest = Object.fromEntries(J.map((n, i) => { const m = new Matrix4().fromArray(ib.getElement(i, [])).invert(), p = new V(), q = new Q(); m.decompose(p, q, new V()); return [n.getName(), { p, q }]; }));
const setW = (o, q) => { o.quaternion.copy(wq(o.parent).invert().multiply(q)); o.updateMatrixWorld(true); }, turn = (o, q) => setW(o, q.clone().multiply(wq(o)));
const eul = ([a = 0, b = 0, c = 0]) => new Q().setFromAxisAngle(new V(0, 1, 0), b * RAD).multiply(new Q().setFromAxisAngle(new V(1, 0, 0), a * RAD)).multiply(new Q().setFromAxisAngle(new V(0, 0, 1), c * RAD));
const at = (s, u, rot) => { const T = s.getInput().getArray(), W = s.getOutput(), e = T.length - 1; if (u <= T[0]) return W.getElement(0, []); if (u >= T[e]) return W.getElement(e, []); let i = 1; while (T[i] < u) i++; const k = (u - T[i - 1]) / (T[i] - T[i - 1]), a = W.getElement(i - 1, []), b = W.getElement(i, []); return rot ? new Q().fromArray(a).slerp(new Q().fromArray(b), k).toArray() : a.map((x, q) => x + (b[q] - x) * k); };
const sampler = (name) => { const A = root.listAnimations().find((a) => a.getName() === name); if (!A) throw new Error('no clip ' + name); return A.listChannels().filter((c) => O.get(c.getTargetNode())).map((c) => [O.get(c.getTargetNode()), { rotation: 'quaternion', translation: 'position', scale: 'scale' }[c.getTargetPath()], c.getSampler()]); };
const play = (ch, t) => { for (const [o, k, s] of ch) o[k].fromArray(at(s, t, k === 'quaternion')); };
// the stance everything is measured from
play(sampler(spec.base), spec.at ?? 0); upd(); const base = Object.fromEntries(jo.map((o) => [o.name, { p: wp(o), q: wq(o), lp: o.position.clone(), lq: o.quaternion.clone(), s: o.scale.clone() }]));
const spine = ['spine_01', 'spine_02', 'spine_03'].filter((n) => B[n]), ARMS = {};
const UP = new V(0, 1, 0), dirOf = (sd, az, el) => new V(sd * Math.sin(az * RAD) * Math.cos(el * RAD), Math.sin(el * RAD), Math.cos(az * RAD) * Math.cos(el * RAD));
const R0 = new V(0, -0.5, 0.85).normalize(), poleOf = (sd, d, sw) => { const p = new V(sd * 0.45, -0.7, -0.45).applyQuaternion(new Q().setFromUnitVectors(R0, d)); p.addScaledVector(d, -p.dot(d)).normalize(); return p.applyAxisAngle(d, sd * sw * RAD); };
const frame = (y, pl) => { const a = y.clone().normalize(), z = pl.clone().addScaledVector(a, -pl.dot(a)).normalize(), x = a.clone().cross(z); return new Q().setFromRotationMatrix(new Matrix4().makeBasis(x, a, z)); };
for (const s of ['R', 'L']) for (const k of ['', 'B', 'C']) {
  const n = (b) => B[`${b}${k}_${s.toLowerCase()}`], U = n('upperarm'); if (!U) continue; const E = n('lowerarm'), H = n('hand'), sd = s === 'L' ? 1 : -1, a = base[U.name].p, b = base[E.name].p, c = base[H.name].p, la = a.distanceTo(b), lb = b.distanceTo(c), d = c.clone().sub(a), r = d.length() / (la + lb); d.normalize();
  let pl = b.clone().sub(a); pl.addScaledVector(d, -pl.dot(d)); if (pl.length() < 0.02 * la) pl = poleOf(sd, d, 0); pl.normalize(); const p0 = poleOf(sd, d, 0), sw = Math.atan2(p0.clone().cross(pl).dot(d), p0.dot(pl)) / RAD * sd;
  ARMS[s + k] = { U, E, H, C: n('clavicle'), sd, la, lb, fu: frame(b.clone().sub(a), pl).invert().multiply(base[U.name].q), fe: frame(c.clone().sub(b), pl).invert().multiply(base[E.name].q), hq: base[E.name].q.clone().invert().multiply(base[H.name].q), base: [Math.atan2(d.x * sd, d.z) / RAD, Math.asin(d.y) / RAD, r, sw, 0] };
}
const LEGS = B.thigh_l ? ['R', 'L'].map((s) => { const n = (b) => base[`${b}_${s.toLowerCase()}`]; const a = n('thigh').p, b = n('calf').p, c = n('foot').p, d = c.clone().sub(a).normalize(), pl = b.clone().sub(a); pl.addScaledVector(d, -pl.dot(d)).normalize(); return { s, T: B['thigh_' + s.toLowerCase()], K: B['calf_' + s.toLowerCase()], F: B['foot_' + s.toLowerCase()], la: a.distanceTo(b), lb: b.distanceTo(c), d, pl, c, q: n('foot').q }; }) : [];
// chains: what swings by itself
const tipOf = (o) => { const c = o.children.find((x) => rest[x.name]); return c ? rest[c.name].p : rest[o.name].p.clone().add(rest[o.name].p.clone().sub(rest[o.parent.name].p)); };
const DYN = spec.dyn ?? {}, kind = (n) => Object.keys(DYN).find((k) => n.startsWith(k)), chainN = jo.filter((o) => kind(o.name)); const roots = []; top.traverse((o) => { if (chainN.includes(o)) roots.push(o); });
const DEF = { P: [0, 0, 0], H: [0, 0, 0], S: [0, 0, 0], N: [0, 0, 0], FR: [0, 0, 0, 0], FL: [0, 0, 0, 0], G: [0, 0, 0], T: [0, 0], W: [0, 0] }; for (const k in ARMS) DEF[k] = ARMS[k].base;
const LEAD = { P: 0.05, H: 0.05, FR: 0.04, FL: 0.04, S: 0.025, N: 0.01, ...spec.lead };
function curve(T, Y) {   // monotone cubic: it never swings past a key by itself, overshoot is keyed
  const n = T.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((Y[i + 1] - Y[i]) / (T[i + 1] - T[i])); for (let i = 0; i < n; i++) { if (!i || i === n - 1) { m.push(0); continue; } const a = d[i - 1], b = d[i]; if (a * b <= 0) { m.push(0); continue; } const h0 = T[i] - T[i - 1], h1 = T[i + 1] - T[i], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; m.push((w1 + w2) / (w1 / a + w2 / b)); }
  return (t) => { if (t <= T[0]) return Y[0]; if (t >= T[n - 1]) return Y[n - 1]; let i = 0; while (t > T[i + 1]) i++; const h = T[i + 1] - T[i], u = (t - T[i]) / h, u2 = u * u, u3 = u2 * u; return Y[i] * (2 * u3 - 3 * u2 + 1) + h * m[i] * (u3 - 2 * u2 + u) + Y[i + 1] * (3 * u2 - 2 * u3) + h * m[i + 1] * (u3 - u2); };
}
const EV = {}; function evalOf(name) {
  if (EV[name]) return EV[name]; const c = spec.clips[name], K = c.keys, dur = K.at(-1)[0], f = {}, start = c.from ? evalOf(c.from[0]).at(c.from[1]) : {}, lead = { ...LEAD, ...c.lead };
  for (const ch in DEF) { const pts = K.filter((k) => k[1][ch]).map(([t, p]) => [t, DEF[ch].map((d, i) => p[ch][i] ?? d)]); if (!pts.length || pts[0][0] > 0) pts.unshift([0, start[ch] ?? DEF[ch]]); if (pts.at(-1)[0] < dur) pts.push([dur, c.hold ? pts.at(-1)[1] : DEF[ch]]); const T = pts.map((p) => p[0]); f[ch] = DEF[ch].map((_, i) => curve(T, pts.map((p) => p[1][i]))); }
  const raw = (t) => Object.fromEntries(Object.entries(f).map(([ch, g]) => { const u = Math.min(dur, t + Math.min(1, t / 0.15) * (lead[ch] ?? 0)); return [ch, g.map((h) => h(u))]; }));
  const E = EV[name] = { dur, by: 0, at: (t) => { const x = Math.min(1, Math.max(0, t) / Math.min(0.3, c.hit * 0.6)); return raw(Math.max(0, t - E.by * x * x * (3 - 2 * x))); } };
  if (c.aim !== false) for (let r = 0; r < 3; r++) { const [v, t] = peak(E, c); if (v) E.by += c.hit - 0.015 + (c.late ?? 0) - t; } return E;
}
function pose(p, t, c) {
  for (const o of jo) { o.position.copy(base[o.name].lp); o.quaternion.copy(base[o.name].lq); } upd(); const sh = c.shake && t > c.shake[0] && t < c.shake[1] ? c.shake[2] * ((t - c.shake[0]) / (c.shake[1] - c.shake[0])) ** 1.5 : 0, tr = (k) => sh * Math.sin(t * 57 + k * 2.1);
  const hip = B.pelvis, H = eul(p.H), pp = base.pelvis.p.clone().add(new V(...p.P)); hip.parent.worldToLocal(pp); hip.position.copy(pp); setW(hip, H.clone().multiply(base.pelvis.q));
  const st = eul([p.S[0] + tr(0), p.S[1], p.S[2]].map((x) => x / spine.length)), acc = H.clone();
  for (const n of spine) { acc.multiply(st); setW(B[n], acc.clone().multiply(base[n].q)); }
  const look = eul(p.N); setW(B.neck_01, look.clone().slerp(acc, 0.5).multiply(base.neck_01.q)); setW(B.head, look.clone().slerp(acc, 0.15).multiply(base.head.q));   // the head keeps to the player, the neck goes half the way
  for (const [k, A] of Object.entries(ARMS)) {
    const [az, el, re, sw, wr] = p[k], low = A.C.parent, F = wq(low).multiply(base[low.name].q.clone().invert());
    setW(A.C, F.clone().multiply(new Q().setFromAxisAngle(new V(0, 0, 1), A.sd * Math.min(24, Math.max(-6, (el - A.base[1]) * 0.17)) * RAD)).multiply(new Q().setFromAxisAngle(UP, A.sd * Math.max(-14, Math.min(12, (az - A.base[0]) * 0.12)) * RAD)).multiply(base[A.C.name].q));
    const d = dirOf(A.sd, az + tr(1) * 0.5, el + tr(k === 'R' ? 2 : 3)), pl = poleOf(A.sd, d, sw).applyQuaternion(F); d.applyQuaternion(F); const L = Math.min(0.998, Math.max(0.25, re)) * (A.la + A.lb), x = (A.la ** 2 - A.lb ** 2 + L * L) / (2 * L), e = d.clone().multiplyScalar(x).addScaledVector(pl, Math.sqrt(Math.max(0, A.la ** 2 - x * x)));
    setW(A.U, frame(e, pl).multiply(A.fu)); const fa = d.clone().multiplyScalar(L).sub(e); setW(A.E, frame(fa, pl).multiply(A.fe));
    setW(A.H, new Q().setFromAxisAngle(fa.clone().normalize().cross(pl).normalize(), wr * RAD).multiply(wq(A.E)).multiply(A.hq));
  }
  for (const n of jo) if (/^wing[lr]\d/.test(n.name)) { const sd = n.name[4] === 'l' ? 1 : -1, i = +n.name[5]; turn(n, new Q().setFromAxisAngle(new V(0, 1, 0).applyQuaternion(acc), sd * p.W[0] / 6 * RAD * (i < 4 ? 1.3 : 0.7)).multiply(new Q().setFromAxisAngle(new V(0, 0, 1).applyQuaternion(acc), sd * p.W[1] / 6 * RAD))); }
  upd();
}
function legs(p, drop) {
  let need = 0; const hip = B.pelvis; if (drop) { const w = wp(hip); w.y -= drop; hip.parent.worldToLocal(w); hip.position.copy(w); upd(); }
  const yaw = new Q().setFromAxisAngle(UP, p.H[1] * 0.5 * RAD);
  for (const g of LEGS) {
    const f = p['F' + g.s], E = g.c.clone().add(new V(f[0], f[1], f[2])).sub(wp(g.T)), mx = (g.la + g.lb) * 0.992, far = E.length(); if (far > mx && f[1] < 0.06) { const r = Math.hypot(E.x, E.z); need = Math.max(need, r < mx ? -E.y - Math.sqrt(mx * mx - r * r) : 0.05); }
    const L = Math.min(mx, Math.max(Math.abs(g.la - g.lb) + 0.01, far)), d = E.normalize(), pl = g.pl.clone().applyQuaternion(new Q().setFromUnitVectors(g.d, d)).applyQuaternion(yaw); pl.addScaledVector(d, -pl.dot(d)).normalize();
    const x = (g.la ** 2 - g.lb ** 2 + L * L) / (2 * L), kn = d.clone().multiplyScalar(x).addScaledVector(pl, Math.sqrt(Math.max(0, g.la ** 2 - x * x))), an = d.clone().multiplyScalar(L), bT = base[g.T.name], bK = base[g.K.name], bF = base[g.F.name];
    setW(g.T, frame(kn, pl).multiply(frame(bK.p.clone().sub(bT.p), g.pl).invert()).multiply(bT.q)); setW(g.K, frame(an.clone().sub(kn), pl).multiply(frame(bF.p.clone().sub(bK.p), g.pl).invert()).multiply(bK.q));
    setW(g.F, new Q().setFromAxisAngle(new V(1, 0, 0), (f[3] ?? 0) * RAD).multiply(g.q));
  }
  upd(); return need;
}
// the moment near the blow when the hands and feet are fastest: the keys are moved until it falls on the blow
function peak(e, c) { let pr = null, best = [0, 0]; for (let t = c.hit - 0.3; t < c.hit + 0.3; t += 1 / 60) { const p = e.at(t); pose(p, t, {}); legs(p, 0); const h = wp(B.pelvis), E = PEAK().map((o) => wp(o).sub(h)); if (pr) { const v = E.map((x, i) => x.distanceTo(pr[i])).sort((a, b) => b - a), w = v[0] + v[1]; if (w > best[0]) best = [w, t]; } pr = E; } return best; }
const PEAK = () => [...Object.values(ARMS).map((a) => a.H), ...LEGS.map((l) => l.F), B.head];
const st = new Map(); function swing(t, p, pAt) {   // one frame of the cloth and the tails, as in sculpt_anim.py
  for (const o of roots) {
    const D1 = DYN[kind(o.name)], seg = +(o.name.match(/\d+$/)?.[0] ?? 1), tq = wq(o.parent).multiply(rest[o.parent.name].q.clone().invert().multiply(rest[o.name].q)); if (/^gown/.test(o.name)) tq.slerp(rest[o.name].q, 0.45); else if (/^tail/.test(o.name)) tq.slerp(rest[o.name].q, 0.25);
    const head = wp(o), v0 = tipOf(o).clone().sub(rest[o.name].p), len = v0.length(), d0 = v0.clone().applyQuaternion(tq.clone().multiply(rest[o.name].q.clone().invert())).normalize(), dir = d0.clone(), ph = [...o.name.replace(/\d+$/, '')].reduce((a, c) => a + c.charCodeAt(0), 0) * 1.7, w = 2 * Math.PI * t / D1.per + ph - seg * 0.9;
    if (/^tail/.test(o.name)) { /* the axis is square to the way the body faces: one taken from the tail itself flips when it hangs straight down */ const [y, u] = pAt(Math.max(0, t - 0.03 * seg)).T; dir.applyAxisAngle(UP, y * RAD * 0.36); dir.applyAxisAngle(new V(-1, 0, 0).applyAxisAngle(UP, (y * 0.36 + p.H[1]) * RAD), -u * RAD * 0.3); }
    const wind = D1.wind * 0.6, gu = spec.gust ?? 1; dir.add(new V(Math.sin(w) * wind + gu * p.G[0] * (0.5 + 0.3 * seg), gu * p.G[1] * (0.4 + 0.3 * seg), 0.6 * Math.cos(w * 0.8) * wind + gu * p.G[2] * (0.5 + 0.3 * seg))).normalize();
    const tg = head.clone().addScaledVector(dir, len); let s = st.get(o); if (!s) st.set(o, s = [tg.clone(), tg.clone(), head.clone()]);
    if (D1.carry) { const mv = head.clone().sub(s[2]).multiplyScalar(D1.carry); s[0].add(mv); s[1].add(mv); } s[2] = head;   // links shorter than the way the body goes in a frame would be overtaken and flip
    for (let r = 0; r < 2; r++) { const nx = s[0].clone().add(s[0].clone().sub(s[1]).multiplyScalar(D1.damp)).add(tg.clone().sub(s[0]).multiplyScalar(D1.k)).sub(head).normalize().multiplyScalar(len).add(head); s[1] = s[0]; s[0] = nx; }
    const a = s[0].clone().sub(head).normalize(), an = a.angleTo(dir), lim = (D1.lim ?? 60) * RAD; if (an > lim) s[0] = head.clone().addScaledVector(dir.clone().lerp(a, lim / an).normalize(), len);
    if (s[0].y < (spec.floor ?? 0.012)) s[0].y = spec.floor ?? 0.012; setW(o, new Q().setFromUnitVectors(d0, s[0].clone().sub(head).normalize()).multiply(tq));
  }
}
const EXTR = [...Object.values(ARMS).map((a) => a.H), ...LEGS.map((l) => l.F), B.head, ...chainN.filter((o) => /tail/.test(o.name) && !o.children.some((c) => chainN.includes(c)))], done = [];
const still = B.crystal ? sampler(spec.base).filter(([o]) => /crystal|blaze/.test(o.name)) : null;
for (const [name, c] of Object.entries(spec.clips)) {
  const e = evalOf(name), N = Math.round(e.dur * FPS), need = [], rows = jo.map(() => [[], [], []]), sp = []; let prev = null; st.clear();
  for (let i = 0; i <= N; i++) { const p = e.at(i / FPS); pose(p, i / FPS, c); need.push(legs(p, 0)); }
  let K = need.map((_, i) => Math.max(...[-2, -1, 0, 1, 2].map((j) => need[Math.min(N, Math.max(0, i + j))]))); for (let r = 0; r < 3; r++) K = K.map((x, i) => (K[Math.max(0, i - 1)] + 2 * x + K[Math.min(N, i + 1)]) / 4);
  for (let i = -40; i <= N; i++) {
    const t = Math.max(0, i / FPS), p = e.at(t); pose(p, t, c); legs(p, K[Math.max(0, i)]); if (still) { play(still, t % 3); { let e = 0; for (const h of c.blaze ?? [c.hit]) e = Math.max(e, Math.exp(-(((t - h) / (t > h ? 0.16 : 0.42)) ** 2))); B.blaze.scale.setScalar(0.55 + 0.12 * Math.sin(t * 3.7) + 1.05 * e); } upd(); } swing(i / FPS, p, (u) => e.at(u)); if (i < 0) continue;
    const E = EXTR.map(wp), hp = wp(B.pelvis); E.forEach((x) => x.sub(hp)); if (prev) { const s = E.map((x, j) => [x.distanceTo(prev[j]) * FPS, EXTR[j].name]).sort((a, b) => b[0] - a[0]); sp.push([(s[0][0] + s[1][0]) / 2, i, s[0][1]]); } prev = E;
    jo.forEach((o, j) => { rows[j][0].push(o.position.toArray()); const q = o.quaternion.toArray(), l = rows[j][1].at(-1); rows[j][1].push(l && l.reduce((a, b, z) => a + b * q[z], 0) < 0 ? q.map((x) => -x) : q); rows[j][2].push(o.scale.toArray()); });
  }
  const time = D.createAccessor().setType('SCALAR').setBuffer(buf).setArray(Float32Array.from({ length: N + 1 }, (_, i) => i / FPS)), one = D.createAccessor().setType('SCALAR').setBuffer(buf).setArray(new Float32Array([0])), A = D.createAnimation(name + '~');
  jo.forEach((o, j) => { for (const r of [0, 1, 2]) {
    const R = rows[j][r], flat = R.every((x) => x.every((y, q) => Math.abs(y - R[0][q]) < 3e-5)); if (r !== 1 && !/^pelvis$|crystal|blaze/.test(o.name)) continue; if (r === 2 && flat) continue;
    const acc = D.createAccessor().setBuffer(buf).setType(r === 1 ? 'VEC4' : 'VEC3'), d = (flat ? [R[0]] : R).flat(); if (r === 1) acc.setArray(Int16Array.from(d, (x) => Math.round(Math.max(-1, Math.min(1, x)) * 32767))).setNormalized(true); else acc.setArray(Float32Array.from(d));
    const s = D.createAnimationSampler().setInput(flat ? one : time).setOutput(acc).setInterpolation('LINEAR'); A.addSampler(s).addChannel(D.createAnimationChannel().setTargetNode(J[j]).setTargetPath(['translation', 'rotation', 'scale'][r]).setSampler(s));
  } });
  done.push([A, name]); const near = sp.filter((s) => Math.abs(s[1] / FPS - c.hit) < 0.31).sort((a, b) => b[0] - a[0])[0];
  console.log(name.padEnd(10), 'dur', e.dur.toFixed(2), 'hit', c.hit, near ? `strikes at ${(near[1] / FPS).toFixed(2)} (${near[0].toFixed(1)} H/s ${near[2]})` : '', 'pelvis lowered', Math.max(...K).toFixed(3));
}
for (const a of root.listAnimations()) if ((spec.drop ?? []).includes(a.getName()) || spec.clips[a.getName()]) a.dispose();
for (const [A, n] of done) A.setName(n);
await D.transform(prune({ keepLeaves: true, keepAttributes: true, keepIndices: true, keepSolidTextures: true })); await io.write(outF, D);
