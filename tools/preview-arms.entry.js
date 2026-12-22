// Arms/viewmodel stand (bundled by tools/preview-arms.mjs): the real viewmodel layer, rendered alone.
import * as THREE from 'three';
import { makeViewmodelLayer } from '../src/combat/viewmodelLayer.js';
import { GRIPS, CURL } from '../src/combat/vmArms.js';
import { MeshBVH, acceleratedRaycast } from 'three-mesh-bvh';
const W = 800, H = 450;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setClearColor(0x3a3640);
document.body.appendChild(renderer.domElement);
const L = makeViewmodelLayer();
const P = { onGround: true, speedNow: 0, bobT: 0 };
const cam = new THREE.PerspectiveCamera(55, W / H, 0.01, 20);
window.__L = L; window.__GRIPS = GRIPS;
window.__show = (id, view, t = 1.2) => {
  L.equip(id);
  for (let i = 0; i < Math.round(t * 60); i++) L.update(1 / 60, P, 0, 0, W / H);
  const V = { fp: null, back: [0.15, 0.2, 0.75], side: [1.1, -0.2, -0.4], top: [0.2, 1.1, -0.35], front: [0.25, -0.15, -1.5], under: [0.5, -1.0, -0.3] }[view];
  if (!V) { L.camera.aspect = W / H; L.camera.updateProjectionMatrix(); renderer.render(L.scene, L.camera); return; }
  cam.position.set(...V); cam.lookAt(0.18, -0.32, -0.45); renderer.render(L.scene, cam);
};
window.__hand = (id, dirx, diry, dirz, side = 'R', dist = 0.32) => {
  L.equip(id);
  for (let i = 0; i < 72; i++) L.update(1 / 60, P, 0, 0, W / H);
  let w = null; L.scene.traverse((o) => { if (o.isBone && o.name === side + '_wrist') w = o; });
  const c = w.getWorldPosition(new THREE.Vector3()), m = L.scene.getObjectByName ? null : null;
  let mid = null; L.scene.traverse((o) => { if (o.isBone && o.name === side + '_middle2') mid = o; });
  const t = mid.getWorldPosition(new THREE.Vector3()).lerp(c, 0.4);
  cam.position.copy(t).add(new THREE.Vector3(dirx, diry, dirz).normalize().multiplyScalar(dist)); cam.lookAt(t); renderer.render(L.scene, cam);
};
window.__grip = (id, side, g, curl) => {
  Object.assign(GRIPS[id][side], g); if (curl) Object.assign(CURL[GRIPS[id][side].c], curl);
  L.equip(id); L.update(1 / 60, P, 0, 0, W / H);
  const V = window.__VM, c = V.cur;
  if (c?.armSockets) { for (const k of ['R', 'L']) c.armSockets[k]?.removeFromParent(); c.armSockets = null; }
  V.arms.attach(c, id);
};
window.__swing = (id, t, combo = 0, fin = false, mode = 'strike') => {
  L.equip(id); for (let i = 0; i < 80; i++) L.update(1 / 60, P, 0, 0, W / H);
  L.melee.strike({ mode, combo, fin, hit: true, hand: 0, weapon: { rate: 2.5 } });
  for (let i = 0; i < Math.round(t * 60); i++) L.update(1 / 60, P, 0, 0, W / H);
  { const c = window.__VM.cur, b = c.blades[0], t = b.tip.getWorldPosition(new THREE.Vector3()), q = b.base.getWorldPosition(new THREE.Vector3()); window.__tip = [t, q].map((v) => [v.x, v.y, v.z].map((x) => +x.toFixed(2))); }
  if (window.__SIDE) { cam.position.set(1.2, 0.2, 0.3); cam.lookAt(0.1, -0.1, -0.5); renderer.render(L.scene, cam); return; }
  L.camera.aspect = W / H; L.camera.updateProjectionMatrix(); renderer.render(L.scene, L.camera);
};
window.__ready = true;
// ---- contact metrics (tools/arms-contact.mjs, tools/arms-opt.mjs)
window.__contactRaw = (side) => {
  const c = window.__VM.cur, meshes = [];
  c.group.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh && o.visible) meshes.push(o); });
  if (window.__trisFor !== c) {
    const tris = []; for (const o of meshes) { const g = o.geometry, pos = g.attributes.position, idx = g.index, n = idx ? idx.count : pos.count;
      const v = (k) => new THREE.Vector3().fromBufferAttribute(pos, idx ? idx.getX(k) : k).applyMatrix4(o.matrixWorld);
      for (let k = 0; k < n; k += 3) tris.push([v(k), v(k + 1), v(k + 2)]); }
    window.__tris = tris; window.__trisFor = c;
  }
  const tri = new THREE.Triangle(), q = new THREE.Vector3(), tris = window.__tris;
  const bones = {}; L.scene.traverse((o) => { if (o.isBone) bones[o.name] = o; });
  const Wp = (n) => bones[n]?.getWorldPosition(new THREE.Vector3());
  const dist = (p) => { let best = 1e9; for (const t of tris) { tri.set(t[0], t[1], t[2]); tri.closestPointToPoint(p, q); const d = q.distanceToSquared(p); if (d < best) best = d; } return Math.sqrt(best); };
  const ray = new THREE.Raycaster(); let inside = 0;
  if (!Wp(side + '_wrist')) return null;
  const r = { palm: dist(Wp(side + '_wrist').lerp(Wp(side + '_middle1'), 0.85)) };
  for (const [f, k] of [['thumb', 'thumb'], ['point', 'index'], ['middle', 'middle'], ['ring', 'ring']]) {
    const p = Wp(`${side}_${f}3`); if (!p) continue; r[k] = dist(p);
    ray.set(p, new THREE.Vector3(0.3, 1, 0.2).normalize()); const n1 = ray.intersectObjects(meshes, false).length;
    ray.set(p, new THREE.Vector3(-0.2, -1, 0.3).normalize()); const n2 = ray.intersectObjects(meshes, false).length;
    if (n1 % 2 === 1 && n2 % 2 === 1) inside++;
  }
  r.inside = inside; return r;
};
window.__contact = (id) => {
  L.equip(id); for (let i = 0; i < 90; i++) L.update(1 / 60, P, 0, 0, W / H);
  L.scene.updateMatrixWorld(true);
  const out = {};
  for (const s of ['R', 'L']) { const r = window.__contactRaw(s); if (r) out[s] = Object.fromEntries(Object.entries(r).map(([k, v]) => [k, k === 'inside' ? v : +(v * 100).toFixed(1)])); }
  return out;
};
window.__opt = (id, side, opts = {}) => {
  const G0 = JSON.parse(JSON.stringify(GRIPS[id][side]));
  const score = () => {
    L.update(1 / 60, P, 0, 0, W / H); L.update(1 / 60, P, 0, 0, W / H); L.scene.updateMatrixWorld(true);
    const r = window.__contactRaw(side);
    let sc = 0;
    for (const k of ['thumb', 'middle', 'ring', 'index']) if (r[k] != null) sc += Math.max(0, r[k] - 0.012) * (k === 'thumb' ? 0.6 : 1);
    sc += Math.max(0, r.palm - 0.02) * 1.5 + r.inside * 0.03;
    return { sc, r };
  };
  const frames = opts.frames ?? [[G0.f, G0.b]], curls = opts.curls ?? [G0.c];
  const st = opts.step ?? 0.015, R = opts.range ?? 2;
  let best = null;
  for (const [f, b] of frames) for (const c of curls) for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) for (let k = -1; k <= 1; k++) {
    const g = { ...G0, f, b, c, p: [G0.p[0] + i * st, G0.p[1] + j * st, G0.p[2] + k * st * 1.5] };
    window.__grip(id, side, g);
    const { sc, r } = score();
    if (!best || sc < best.sc) best = { sc, g: JSON.parse(JSON.stringify(g)), r };
  }
  window.__grip(id, side, best.g);
  return best;
};
// ---- finger wrap solver (tools/arms-fingers.mjs): curl each finger until it meets the gun surface, never through it.
// All joints of a finger curl together (ratio per joint) until a segment touches; the joints past that segment keep
// curling on their own (so the finger wraps the shape), each stopping at contact. Thickness: rays run along each
// phalanx offset by the finger radius on the palm side and both flanks; the tip is a short ray forward.
window.__wrap = (id, side, opts = {}) => {
  const V = window.__VM, arms = V.arms; L.equip(id); for (let i = 0; i < 90; i++) L.update(1 / 60, P, 0, 0, W / H);
  L.scene.updateMatrixWorld(true);
  const { bones, rest, FINGERS } = arms._dbg, s = side;
  const wrist = bones[`${s}_wrist`]; if (!wrist || wrist.parent.scale?.x < 0.01 || bones[`${s}_arm`].scale.x < 0.01) return null;
  const W0 = wrist.getWorldPosition(new THREE.Vector3());
  // gun triangles near the hand → one mesh to raycast
  const pos = [];
  V.cur.group.traverse((o) => { if (!o.isMesh || o.isSkinnedMesh || !o.visible) return; const g = o.geometry, pa = g.attributes.position, idx = g.index, n = idx ? idx.count : pa.count;
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let k = 0; k < n; k += 3) { a.fromBufferAttribute(pa, idx ? idx.getX(k) : k).applyMatrix4(o.matrixWorld); b.fromBufferAttribute(pa, idx ? idx.getX(k + 1) : k + 1).applyMatrix4(o.matrixWorld); c.fromBufferAttribute(pa, idx ? idx.getX(k + 2) : k + 2).applyMatrix4(o.matrixWorld);
      if (a.distanceTo(W0) < 0.45 || b.distanceTo(W0) < 0.45 || c.distanceTo(W0) < 0.45) pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); } });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const gun = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  geo.boundsTree = new MeshBVH(geo); gun.raycast = acceleratedRaycast;
  const cpt = {};   // closest point scratch
  const dSurf = (p) => (geo.boundsTree.closestPointToPoint(p, cpt, 0, 0.05) ? cpt.distance : 0.05);
  const ray = new THREE.Raycaster(); ray.firstHitOnly = true;
  const R = (opts.r ?? 0.0085) * 1.45, out = {};   // finger radius (arms are drawn 1.45× life size)
  const Wp = (n) => bones[n].getWorldPosition(new THREE.Vector3());
  const back = () => { const wr = Wp(`${s}_wrist`), f = Wp(`${s}_middle1`).sub(wr).normalize(), k = Wp(`${s}_point1`).sub(Wp(`${s}_pink1`)).normalize(); return new THREE.Vector3().crossVectors(f, k).multiplyScalar(s === 'R' ? 1 : -1).normalize(); };
  const set = (fn, ang) => { for (let j = 1; j <= 3; j++) { const b = bones[`${s}_${fn}${j}`], r = rest.get(b); b.quaternion.copy(r.q).multiply(new THREE.Quaternion().setFromAxisAngle(r.ax, ang[j - 1])); if (j === 1 && ang[3]) b.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(r.sp, ang[3] * (s === 'R' ? 1 : -1))); } bones[`${s}_${fn}1`].updateMatrixWorld(true); };
  const hitSeg = (fn, from) => {   // first segment index (1..3) of the finger from `from` on that touches the gun, else 0
    const palm = back().negate();
    for (let j = from; j <= 3; j++) {
      const a = Wp(`${s}_${fn}${j}`), b = Wp(`${s}_${fn}${j + 1}`), d = b.clone().sub(a), len = d.length(); d.normalize();
      const n = palm.clone().addScaledVector(d, -palm.dot(d)).normalize(), t = new THREE.Vector3().crossVectors(d, n);
      for (const off of [n.clone().multiplyScalar(R), t.clone().multiplyScalar(R * 0.8), t.clone().multiplyScalar(-R * 0.8), n.clone().multiplyScalar(-R * 0.5), new THREE.Vector3()]) {
        ray.set(a.clone().add(off), d); ray.far = len + (j === 3 ? R : 0);
        if (ray.intersectObject(gun, false).length) return j;
      }
    }
    return 0;
  };
  // 1) seat the palm ON the gun: slide the socket out along the back of the hand until the knuckles and the palm
  //    pad are outside the gun, then back in until the pad is within a skin's thickness of it
  const sock = V.cur.armSockets?.[s], G = GRIPS[id][s] ?? (s === 'L' && GRIPS[id].dual ? GRIPS[id].R : null);
  const inside = (p) => { let odd = 0; for (const d of [[0.31, 1, 0.17], [-0.2, -1, 0.33], [1, 0.1, -0.3]]) { ray.set(p, new THREE.Vector3(...d).normalize()); ray.far = 2; ray.firstHitOnly = false; const n = ray.intersectObject(gun, false).length; ray.firstHitOnly = true; if (n % 2) odd++; } return odd >= 2; };
  const near = (p, r) => { for (const d of [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]) { ray.set(p, new THREE.Vector3(...d)); ray.far = r; if (ray.intersectObject(gun, false).length) return true; } return false; };
  const probes = () => { const wr = Wp(`${s}_wrist`), palm = back().negate(); const pts = ['point', 'middle', 'ring', 'pink'].map((f) => Wp(`${s}_${f}1`).addScaledVector(palm, R * 0.6));
    pts.push(wr.clone().lerp(Wp(`${s}_middle1`), 0.55).addScaledVector(palm, R * 1.1), wr.clone().lerp(Wp(`${s}_pink1`), 0.5).addScaledVector(palm, R * 1.1), Wp(`${s}_thumb1`).lerp(Wp(`${s}_thumb2`), 0.5), Wp(`${s}_thumb2`)); return pts; };
  const repose = () => { for (let i = 0; i < 2; i++) L.update(1 / 60, P, 0, 0, W / H); L.scene.updateMatrixWorld(true); };
  let moved = 0;
  if (sock && !opts.noSeat) {
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(sock.quaternion), p0 = sock.position.clone(), st = 0.002 / Math.max(1e-6, sock.parent.getWorldScale(new THREE.Vector3()).x) ;
    let k = 0; while (k < 60 && probes().some(inside)) { k++; sock.position.copy(p0).addScaledVector(up, st * k); repose(); }
    if (k === 0) { while (k > -25 && !probes().slice(4).some((p) => near(p, R * 0.9))) { k--; sock.position.copy(p0).addScaledVector(up, st * k); repose(); if (probes().some(inside)) { k++; sock.position.copy(p0).addScaledVector(up, st * k); repose(); break; } } }
    moved = k * 2;
    const sc = G ? sock.position.length() / Math.max(1e-9, Math.hypot(...p0.toArray())) * Math.hypot(...G.p) / Math.max(1e-9, sock.position.length()) : 1;
    out.p = sock.position.toArray().map((v) => +(v * (G ? Math.hypot(...G.p) / p0.length() : 1)).toFixed(4)); void sc;
  }
  // 2) fingers: per finger, search the three joint angles minimising  penetration (hard) + pad-to-surface gaps + a
  //    little preference for a natural curl ratio. Coarse grid, then a finer pass round the best.
  const RANGE = { point: [[-0.25, 1.5], [0, 1.75], [0, 1.2]], middle: [[-0.25, 1.5], [0, 1.75], [0, 1.2]], ring: [[-0.25, 1.5], [0, 1.75], [0, 1.2]], pink: [[-0.25, 1.5], [0, 1.7], [0, 1.2]], thumb: [[-0.5, 0.9], [-0.3, 0.9], [0, 0.8]] };
  const report = {};
  const segPen = (fn, j, palm) => {
    const a = Wp(`${s}_${fn}${j}`), b = Wp(`${s}_${fn}${j + 1}`), d = b.clone().sub(a), len = d.length(); d.normalize();
    const n = palm.clone().addScaledVector(d, -palm.dot(d)).normalize(), t = new THREE.Vector3().crossVectors(d, n);
    let hits = 0;
    for (const off of [n.clone().multiplyScalar(R * 0.85), t.clone().multiplyScalar(R * 0.75), t.clone().multiplyScalar(-R * 0.75), n.clone().multiplyScalar(-R * 0.6), new THREE.Vector3()]) {
      ray.set(a.clone().add(off), d); ray.far = len + (j === 3 ? R * 0.8 : 0); if (ray.intersectObject(gun, false).length) hits++;
    }
    const pad = a.clone().lerp(b, 0.6).addScaledVector(n, R);   // the fleshy side of the phalanx
    return { hits, gap: Math.max(0, dSurf(pad) - 0.0025) };
  };
  const energy = (fn, ang) => {
    set(fn, ang); const palm = back().negate(); let e = 0, pen = 0;
    for (let j = 1; j <= 3; j++) { const r = segPen(fn, j, palm); pen += r.hits; e += r.gap * [0.6, 1.0, 1.2][j - 1] * (fn === 'thumb' ? 0.7 : 1) * 40; }
    e += pen * 4 + 0.35 * (ang[1] - 1.1 * ang[0]) ** 2 * (fn === 'thumb' ? 0.3 : 1) + 0.3 * (ang[2] - 0.65 * ang[1]) ** 2 + 1.5 * Math.max(0, -ang[0]) ** 2 + 0.01 * (ang[0] + ang[1] + ang[2]);
    if (prev && fn !== 'thumb') e += 0.8 * ((ang[0] - prev[0]) ** 2 + (ang[1] - prev[1]) ** 2 + 0.5 * (ang[2] - prev[2]) ** 2);   // fingers move together
    return { e, pen };
  };
  let abd = 0, prev = null;
  for (const fn of ['thumb', 'middle', 'point', 'ring', 'pink']) {
    const Rg = RANGE[fn]; let best = null;
    const scan = (c, st) => {
      for (let a0 = c ? c[0] - st[0] * 2 : Rg[0][0]; a0 <= (c ? c[0] + st[0] * 2 : Rg[0][1]) + 1e-6; a0 += st[0])
        for (let a1 = c ? c[1] - st[1] * 2 : Rg[1][0]; a1 <= (c ? c[1] + st[1] * 2 : Rg[1][1]) + 1e-6; a1 += st[1])
          for (let a2 = c ? c[2] - st[2] * 2 : Rg[2][0]; a2 <= (c ? c[2] + st[2] * 2 : Rg[2][1]) + 1e-6; a2 += st[2]) {
            const ang = [a0, a1, a2].map((v, i) => Math.min(Rg[i][1], Math.max(Rg[i][0], v)));
            const r = energy(fn, [...ang, abd]); if (!best || r.e < best.e) best = { ...r, ang };
          }
    };
    let bestAll = null;
    for (const ab of fn === 'thumb' ? [0, -0.25, 0.25, -0.5, 0.5, -0.75, 0.75] : [0]) {
      best = null; abd = ab;
      const e0 = energy; void e0;
      scan(null, [0.1, 0.125, 0.15]); scan(best.ang, [0.04, 0.05, 0.06]);
      const e = best.e + Math.abs(ab) * 0.15; if (!bestAll || e < bestAll.e) bestAll = { ...best, e, ab };
    }
    best = bestAll; const fin = [...best.ang, best.ab];
    set(fn, fin); if (fn !== 'thumb' && fn !== 'point') prev = best.ang; if (fn === 'middle') prev = best.ang; out[fn] = best.ang.map((v) => +v.toFixed(3)); if (fn === 'thumb' && best.ab) out.thumbAbd = best.ab; report[fn] = `pen${best.pen} e${best.e.toFixed(2)}`;
  }
  if (sock) sock.userData.k = { spread: 0, ...out };
  geo.dispose();
  return { k: out, report: { ...report, seatMm: moved }, tris: pos.length / 9 };
};

window.__handNoEquip = (id, dirx, diry, dirz, side = 'R', dist = 0.3) => {
  for (let i = 0; i < 3; i++) L.update(1 / 60, P, 0, 0, W / H);
  let w = null, mid = null; L.scene.traverse((o) => { if (o.isBone && o.name === side + '_wrist') w = o; if (o.isBone && o.name === side + '_middle2') mid = o; });
  const t = mid.getWorldPosition(new THREE.Vector3()).lerp(w.getWorldPosition(new THREE.Vector3()), 0.4);
  cam.position.copy(t).add(new THREE.Vector3(dirx, diry, dirz).normalize().multiplyScalar(dist)); cam.lookAt(t); renderer.render(L.scene, cam);
};
window.__fp = () => { for (let i = 0; i < 90; i++) L.update(1 / 60, P, 0, 0, W / H); L.camera.aspect = W / H; L.camera.updateProjectionMatrix(); renderer.render(L.scene, L.camera); };

window.__nudge = (id, side, mm) => { const sock = window.__VM.cur.armSockets?.[side]; if (!sock) return null;
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(sock.quaternion), st = 0.001 / Math.max(1e-6, sock.parent.getWorldScale(new THREE.Vector3()).x);
  sock.position.addScaledVector(up, st * mm); return sock.position.toArray(); };
