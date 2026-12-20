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
window.__ready = true;
