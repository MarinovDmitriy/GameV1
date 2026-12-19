// Preview of boss set A + Bell shrine + projectiles, seen from the player's eye height (1.65 m) ~14 m away.
import * as THREE from 'three';
import { BOSS_MESH_A, buildBossA, buildBell, buildGlaive, buildMoth } from '../src/enemies/bossMeshesA.js';

const W = 1280, H = 720;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.setPixelRatio(1);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.25;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0d0b12);
scene.fog = new THREE.FogExp2(0x1a1224, 0.012);
scene.add(new THREE.HemisphereLight(0x8a80b0, 0x2a2018, 1.4));
const moon = new THREE.DirectionalLight(0x9aa4d8, 0.7); moon.position.set(-8, 14, 6); scene.add(moon);
const key = new THREE.PointLight(0xffa048, 45, 30, 1.6); key.position.set(-5, 4, 6); scene.add(key);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0x2a2830, roughness: 0.95 }));
floor.rotation.x = -Math.PI / 2; scene.add(floor);
const camera = new THREE.PerspectiveCamera(80, W / H, 0.05, 500);

const stats = {};
const count = (obj) => {
  let tris = 0; const mats = new Set();
  obj.traverse((o) => { if (o.isMesh) { const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; mats.add(o.material); } });
  return { tris, mats: mats.size };
};
const ids = Object.keys(BOSS_MESH_A);
const models = {};
for (const id of ids) {
  const m = buildBossA(id);
  const bb = new THREE.Box3().setFromObject(m.group);
  stats[id] = { ...count(m.group), height: m.height, radius: m.radius, bbox: [bb.min.toArray().map((v) => +v.toFixed(2)), bb.max.toArray().map((v) => +v.toFixed(2))], parts: Object.keys(m.parts) };
  for (const [k, p] of Object.entries(m.parts)) {
    let inside = false; p.traverseAncestors((a) => { if (a === m.group) inside = true; });
    if (!inside || !p.isObject3D) stats[id].badPart = k;
  }
  models[id] = m; scene.add(m.group);
}
const bell = buildBell(); scene.add(bell.group); models.bell = bell;
{ const bb = new THREE.Box3().setFromObject(bell.bell); stats.bell = { ...count(bell.group), height: bell.height, radius: bell.radius, bellBox: [bb.min.y.toFixed(2), bb.max.y.toFixed(2)] }; }
const glaive = buildGlaive(), moth = buildMoth();
stats.glaive = count(glaive); stats.moth = count(moth);
{ const bb = new THREE.Box3().setFromObject(glaive); stats.glaive.size = bb.getSize(new THREE.Vector3()).toArray().map((v) => +v.toFixed(2)); }
{ const bb = new THREE.Box3().setFromObject(moth); stats.moth.size = bb.getSize(new THREE.Vector3()).toArray().map((v) => +v.toFixed(2)); }
scene.add(glaive, moth);
window.__stats = stats;

const all = [...ids, 'bell'];
function reset() {
  for (const id of ids) { const m = models[id]; for (const p of Object.values(m.parts)) { p.rotation.set(0, 0, 0); } m.parts.body && (m.parts.body.position.y = 0); }
  bell.bell.rotation.set(0, 0, 0);
  glaive.visible = moth.visible = false;
}
function animate(id) {
  const P = models[id].parts;
  if (id === 'bishop') { P.body.position.y = 0.5; P.staff.rotation.z = -0.35; P.staff.rotation.x = 0.3; P.sigil.rotation.y = 0.8; P.sigil.rotation.z = 0.4; }
  if (id === 'matriarch') { P.armL.rotation.x = -1.1; P.armR.rotation.x = -1.1; P.armL.rotation.z = 0.3; P.armR.rotation.z = -0.3; P.head.rotation.x = -0.4; P.body.rotation.x = -0.15; }
  if (id === 'penitent') { P.torso.rotation.x = 0.25; P.fistL.rotation.x = -1.9; P.fistR.rotation.x = 0.4; P.fistR.rotation.z = -0.3; }
  if (id === 'bellwarden') { P.glaive.rotation.x = 0.9; P.glaive.rotation.z = -0.6; P.cape.rotation.x = -0.45; }
  if (id === 'moths') { P.wingL.rotation.z = 0.6; P.wingR.rotation.z = -0.6; P.wingL.rotation.y = -0.3; P.wingR.rotation.y = 0.3; }
  if (id === 'bell') bell.bell.rotation.x = 0.45;
}
function show(list) { for (const id of all) models[id].group.visible = list.includes(id); }

window.__shot = (name) => {
  reset();
  const [id, mode] = name.split(':');
  if (id === 'sheet') {
    show(all);
    const spacing = [9, 10, 11, 9, 11, 9]; let x = -(spacing.reduce((a, b) => a + b, 0) - spacing[0]) / 2 - 3;
    all.forEach((m, i) => { models[m].group.position.set(x, m === 'moths' ? 1.5 : 0, 0); models[m].group.rotation.y = 0.3; x += spacing[i + 1] ?? 0; });
    camera.position.set(0, 1.65, 34); camera.lookAt(0, 3.2, 0);
  } else if (id === 'proj') {
    show([]); glaive.visible = moth.visible = true;
    glaive.position.set(-0.9, 1.5, 0); glaive.rotation.set(0.5, 0.6, 0);
    moth.position.set(1.0, 1.5, 0.6); moth.rotation.set(0.6, -0.6, 0); moth.userData.wings[0].rotation.z = 0.3; moth.userData.wings[1].rotation.z = -0.3;
    camera.position.set(0, 1.65, 3.2); camera.lookAt(0, 1.5, 0);
  } else {
    show([id]);
    const g = models[id].group; g.position.set(0, id === 'moths' ? 1.8 : 0, 0); g.rotation.y = mode === 'side' ? 1.3 : 0.35;
    if (mode === 'anim') animate(id);
    const h = id === 'bell' ? 7 : BOSS_MESH_A[id].height;
    const d = mode === 'close' ? 8 : 14;
    camera.position.set(0, mode === 'close' ? h * 0.45 : 1.65, d); camera.lookAt(0, Math.max(1.65, h * 0.5 + (id === 'moths' ? 1.8 : 0) * 0.6), 0);
  }
  renderer.render(scene, camera);
  return true;
};
window.__shots = [...all.flatMap((id) => [id, id + ':anim', id + ':side', id + ':close']), 'proj', 'sheet'];
window.__ready = true;
