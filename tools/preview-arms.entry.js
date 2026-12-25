// Arms/viewmodel stand (bundled by tools/preview-arms.mjs): the real viewmodel layer, rendered alone.
import * as THREE from 'three';
import { WEAPONS } from '../src/data/weapons.js';
import { makeViewmodelLayer } from '../src/combat/viewmodelLayer.js';
import { GRIPS, ARM_SCALE } from '../src/combat/vmArms.js';
import { solveHand, measureHand } from './arms-solve.js';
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
window.__grip = (id, side, g) => {
  GRIPS[id][side] = { ...GRIPS[id][side], ...g };
  L.equip(id); L.update(1 / 60, P, 0, 0, W / H);
  const V = window.__VM, c = V.cur;
  if (c?.armSockets) { for (const k of ['R', 'L']) c.armSockets[k]?.removeFromParent(); c.armSockets = null; }
  V.arms.attach(c, id);
};
/** One frame t seconds into a melee action: mode strike | heavy | dash | plunge | plungeLand | equip | rest. */
window.__swing = (id, t, combo = 0, fin = false, mode = 'strike', aspect = W / H) => {
  if (mode === 'equip') L.equip('sayo');
  L.equip(id); if (mode !== 'equip') for (let i = 0; i < 150; i++) L.update(1 / 60, P, 0, 0, aspect);
  if (mode !== 'rest' && mode !== 'equip') L.melee.strike({ mode, combo, fin, hit: true, hand: 0, weapon: { rate: WEAPONS[id].rate } });
  for (let i = 0; i < Math.round(t * 60); i++) L.update(1 / 60, P, 0, 0, aspect);
  if (window.__SIDE) { cam.position.set(1.2, 0.2, 0.3); cam.lookAt(0.1, -0.1, -0.5); cam.aspect = aspect; cam.updateProjectionMatrix(); renderer.setScissorTest(false); renderer.clear(); renderer.render(L.scene, cam); return; }
  L.camera.aspect = aspect; L.camera.updateProjectionMatrix(); renderer.setScissorTest(false); renderer.clear(); renderer.render(L.scene, L.camera);
};
window.__ready = true;
// ---- hand solver (tools/arms-fingers.mjs, tools/arms-check.mjs)
const settle = (n = 100) => { for (let i = 0; i < n; i++) L.update(1 / 60, P, 0, 0, W / H); L.scene.updateMatrixWorld(true); };
function trisNear(c, r = 0.5) {   // world-space triangles of the weapon near a point
  const pos = [], a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
  window.__VM.cur.group.traverse((o) => { if (!o.isMesh || o.isSkinnedMesh || !o.visible || o.material?.blending === THREE.AdditiveBlending) return; const g = o.geometry, pa = g.attributes.position, ix = g.index, n = ix ? ix.count : pa.count;
    for (let k = 0; k < n; k += 3) { a.fromBufferAttribute(pa, ix ? ix.getX(k) : k).applyMatrix4(o.matrixWorld); b.fromBufferAttribute(pa, ix ? ix.getX(k + 1) : k + 1).applyMatrix4(o.matrixWorld); d.fromBufferAttribute(pa, ix ? ix.getX(k + 2) : k + 2).applyMatrix4(o.matrixWorld);
      if (Math.min(a.distanceTo(c), b.distanceTo(c), d.distanceTo(c)) < r || a.distanceTo(b) > r) pos.push(a.x, a.y, a.z, b.x, b.y, b.z, d.x, d.y, d.z); } });
  return pos;
}
const wristOf = (s) => { const A = window.__VM.arms, { bones } = A._dbg, w = bones?.[`${s}_wrist`]; return A.root.visible && w && bones[`${s}_arm`].scale.x > 0.01 && window.__VM.cur.armSockets?.[s] ? w : null; };
/** Authored hand placement round a landmark (model space): trig = trigger blade, fore = underside of the fore-end where the
 *  palm goes, fist = centre of the handle (vertical = true). Returns a GRIPS entry in the right pose, still unsolved. */
window.__seed = (id, s, h) => {
  L.equip(id); settle(20); const m = GRIPS[id].melee, c = window.__VM.cur, node = m ? c.blades[0].model : GRIPS[id].dual ? c.hands[0].children[0] : c.pivot.children[0];
  const K = (m ? ARM_SCALE.melee : ARM_SCALE.gun) / Math.abs(node.getWorldScale(new THREE.Vector3()).y), sg = s === 'R' ? 1 : -1;
  const at = (t, o) => t.map((v, i) => +(v + o[i] * K).toFixed(4));
  if (h.trig) return { p: at(h.trig, [0.032 * sg, -0.04, 0.187]), f: [0.07 * sg, -0.01, -1], b: [0.97 * sg, 0.25, 0.07], c: 'pistol', ...h.g };
  if (h.fore) return { p: at(h.fore, [-0.06, -0.035, 0.095]), f: [0.59, 0.08, -0.8], b: [-0.36, -0.87, -0.35], c: 'fore', ...h.g };
  return { p: at(h.fist, [0.036 * sg, 0.0, 0.125]), f: [0, 0, -1], b: [1 * sg, 0, 0], c: 'fist', ...h.g };
};
/** Solve one hand of a weapon; returns GRIPS-ready { p, f, b, k } + a report. trig = trigger point in model space. */
window.__solve = (id, s, opts = {}) => {
  L.equip(id); settle(); const w = wristOf(s); if (!w) return null;
  const { bones, rest, meshes } = window.__VM.arms._dbg, sock = window.__VM.cur.armSockets[s], G = GRIPS[id][s];
  const c = new THREE.Vector3().setFromMatrixPosition(w.matrixWorld), par = sock.userData.body ?? sock.parent;
  const trigger = opts.trig ? par.localToWorld(new THREE.Vector3(...opts.trig)) : null;
  const r = solveHand({ tris: trisNear(c), meshes, bones, rest, side: s, W: w.matrixWorld.clone(), base: G.c, trigger, opts });
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(); r.W.decompose(p, q, sc); par.worldToLocal(p);
  const pq = par.getWorldQuaternion(new THREE.Quaternion()).invert(), dirOf = (v) => new THREE.Vector3(...v).applyQuaternion(q).applyQuaternion(pq).toArray().map((x) => +x.toFixed(3));
  const k0 = GRIPS[id].melee ? Math.abs(window.__VM.cur.blades[0].model.scale.y) : 1;
  const out = { p: p.toArray().map((v) => +(v / k0).toFixed(4)), f: dirOf([s === 'R' ? -1 : 1, 0, 0]), b: dirOf([0, 1, 0]), k: r.k };
  window.__grip(id, s, out); settle(5);
  return { grip: out, rep: r.rep, evals: r.evals };
};
window.__measure = (id, s) => { L.equip(id); settle(); const w = wristOf(s); if (!w) return null; const { bones, meshes } = window.__VM.arms._dbg; return measureHand({ tris: trisNear(new THREE.Vector3().setFromMatrixPosition(w.matrixWorld)), meshes, bones, side: s }); };

window.__handNoEquip = (id, dirx, diry, dirz, side = 'R', dist = 0.3) => {
  for (let i = 0; i < 3; i++) L.update(1 / 60, P, 0, 0, W / H);
  let w = null, mid = null; L.scene.traverse((o) => { if (o.isBone && o.name === side + '_wrist') w = o; if (o.isBone && o.name === side + '_middle2') mid = o; });
  const t = mid.getWorldPosition(new THREE.Vector3()).lerp(w.getWorldPosition(new THREE.Vector3()), 0.4);
  cam.position.copy(t).add(new THREE.Vector3(dirx, diry, dirz).normalize().multiplyScalar(dist)); cam.lookAt(t); renderer.render(L.scene, cam);
};
window.__fp = () => { for (let i = 0; i < 90; i++) L.update(1 / 60, P, 0, 0, W / H); L.camera.aspect = W / H; L.camera.updateProjectionMatrix(); renderer.render(L.scene, L.camera); };

/** Orthographic side view (from the left, -X) of a weapon in its own model space with a 0.05 grid: to read off grip / trigger points. */
window.__ortho = (id, z0 = -0.45, z1 = 0.25, front = false) => {
  L.equip(id); settle(); const cur = window.__VM.cur, m = cur.kind === 'melee' ? cur.blades[0].model : cur.hands ? cur.hands[0].children[0] : cur.pivot.children[0];
  const sc = new THREE.Scene(), g = new THREE.Group(); sc.add(new THREE.HemisphereLight(0xffffff, 0x888888, 3)); sc.background = new THREE.Color(0x9098a8);
  const inv = m.matrixWorld.clone().invert(); m.traverse((o) => { if (o.isMesh && o.material?.blending !== THREE.AdditiveBlending) { const c = new THREE.Mesh(o.geometry, new THREE.MeshNormalMaterial({ side: THREE.DoubleSide })); c.matrixAutoUpdate = false; c.matrix.multiplyMatrices(inv, o.matrixWorld); g.add(c); } }); sc.add(g);
  const w = z1 - z0, h = (w * H) / W, yc = cur.kind === 'melee' ? 0.1 : 0, pts = [];
  for (let v = -2; v <= 2; v += 0.05) { pts.push(front ? v : -1, -2, front ? 1 : v, front ? v : -1, 2, front ? 1 : v, front ? -2 : -1, v, front ? 1 : -2, front ? 2 : -1, v, front ? 1 : 2); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); sc.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x202020 })));
  const ax = new THREE.BufferGeometry(); ax.setAttribute('position', new THREE.Float32BufferAttribute(front ? [0, -2, 1.1, 0, 2, 1.1, -2, 0, 1.1, 2, 0, 1.1] : [-1.1, -2, 0, -1.1, 2, 0, -1.1, 0, -2, -1.1, 0, 2], 3)); sc.add(new THREE.LineSegments(ax, new THREE.LineBasicMaterial({ color: 0xff0000 })));
  const oc = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0.01, 10);
  if (front) { oc.position.set(0, yc, 3); oc.lookAt(0, yc, 0); } else { oc.position.set(-3, yc, (z0 + z1) / 2); oc.lookAt(0, yc, (z0 + z1) / 2); }
  renderer.render(sc, oc);
};
/** Gun t seconds after a shot (n shots at the weapon's rate before it). */
window.__fire = (id, t, n = 1, aspect = W / H) => {
  L.equip(id); settle(); for (let i = 0; i < 150; i++) L.update(1 / 60, P, 0, 0, aspect);
  const w = WEAPONS[id], gap = Math.max(1, Math.round(60 / w.rate));
  for (let k = 0; k < n; k++) { L.shot(w); for (let i = 0; i < (k < n - 1 ? gap : Math.round(t * 60)); i++) L.update(1 / 60, P, 0, 0, aspect); }
  L.camera.aspect = aspect; L.camera.updateProjectionMatrix(); renderer.setScissorTest(false); renderer.clear(); renderer.render(L.scene, L.camera);
};
/** Try a framing live: p = grip position, r = rotation, fov (vm camera); renders first person at the given aspect. */
window.__frame = (id, o = {}, aspect = W / H) => {
  L.equip(id); settle(); window.__VM.st.insT = -1; const c = window.__VM.cur;
  if (o.p) c.basePos.set(...o.p); if (o.r) c.pivot.rotation.set(...o.r); if (o.fov) { L.camera.fov = o.fov; }
  for (let i = 0; i < 30; i++) L.update(1 / 60, P, 0, 0, aspect);
  if (o.fov) L.camera.fov = o.fov; L.camera.aspect = aspect; L.camera.updateProjectionMatrix();
  renderer.setScissorTest(false); renderer.clear(); renderer.render(L.scene, L.camera);
};
// film strips of weapon states (tools/arsenal-states.mjs)
window.__filmStart = (id) => { L.equip(id); settle(); window.__VM.st.insT = -1; window.__charge = 0; window.__beam = -1; };
window.__film = (act, n, w) => {
  const m = /^([a-z]+)([\d.]*)$/.exec(act), k = m?.[2] ? +m[2] : 1, a = m?.[1];
  if (a === 'charge') window.__charge = k; if (a === 'release') { window.__charge = 0; L.shot(w); } if (a === 'shot') L.shot(w);
  if (a === 'focus') window.__beam = k; if (a === 'stop') window.__beam = -1;
  const S = (o) => L.melee.strike({ mode: 'strike', combo: 0, fin: false, hand: 1, hit: false, weapon: w, ...o });
  if (a === 'strike') S({ combo: k - 1, hand: (k & 1) }); if (a === 'fin') S({ fin: true }); if (a === 'heavy') S({ mode: 'heavy' }); if (a === 'dash') S({ mode: 'dash' });
  for (let i = 0; i < n; i++) {
    if (window.__charge) L.setCharge(window.__charge); else L.setCharge(0);
    if (window.__beam >= 0) { L.setFocus(window.__beam, true); if (i % 4 === 0) L.shot(w); } else L.setFocus(0, false);
    L.update(1 / 60, P, 0, 0, W / H);
  }
  L.camera.aspect = W / H; L.camera.updateProjectionMatrix(); renderer.render(L.scene, L.camera);
};

/** The gun by itself under the game's own light: tools/gun-beauty.mjs */
window.__beauty = (id, dx, dy, dz, dist = 0.75, cy = 0.03, cz = -0.2) => {
  L.equip(id); settle(); window.__VM.st.insT = -1; settle(10);
  const cur = window.__VM.cur, m = cur.hands ? cur.hands[0].children[0] : cur.pivot.children[0], hid = [];
  L.scene.traverse((o) => { if (o.isSkinnedMesh && o.visible) { o.visible = false; hid.push(o); } }); if (cur.hands) { cur.hands[1].visible = false; }
  const c = m.localToWorld(new THREE.Vector3(0, cy, cz)), d = new THREE.Vector3(dx, dy, dz).normalize().transformDirection(m.matrixWorld);
  cam.fov = 40; cam.aspect = W / H; cam.updateProjectionMatrix(); cam.position.copy(c).addScaledVector(d, dist * 1.45); cam.lookAt(c); renderer.render(L.scene, cam);
  for (const o of hid) o.visible = true; if (cur.hands) cur.hands[1].visible = true;
};
window.__lamp = () => { for (const [x, y, z, k] of [[1, 1, 1, 1.6], [-1, 0.6, 0.6, 1.6], [0, -1, -0.6, 1.0]]) { const l = new THREE.DirectionalLight(0xffffff, k); l.position.set(x, y, z); L.scene.add(l); } };
