// Arms/viewmodel stand (bundled by tools/preview-arms.mjs): the real viewmodel layer, rendered alone.
import * as THREE from 'three';
import { makeViewmodelLayer } from '../src/combat/viewmodelLayer.js';
import { GRIPS, CURL } from '../src/combat/vmArms.js';
const W = 800, H = 450;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setClearColor(0x3a3640);
document.body.appendChild(renderer.domElement);
const L = makeViewmodelLayer();
const P = { onGround: true, speedNow: 0, bobT: 0 };
const cam = new THREE.PerspectiveCamera(55, W / H, 0.01, 20);
window.__L = L;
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
