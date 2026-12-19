// Preview of boss set B (Choir, Wyrm, Verdigris, Unlit King, Herald) lit like the arena.
import * as THREE from 'three';
import { BOSS_MESH_B, buildBossB, buildWyrmSegment, buildFlask, buildHeadOrb } from '../src/enemies/bossMeshesB.js';

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(1280, 720);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.25;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0d0b12);
scene.fog = new THREE.FogExp2(0x15111c, 0.012);
scene.add(new THREE.HemisphereLight(0x8a80b0, 0x2a2018, 1.5));
const moon = new THREE.DirectionalLight(0x9aa4d8, 0.9); moon.position.set(-25, 50, 15); scene.add(moon);
const fill = new THREE.DirectionalLight(0x6a3a2a, 0.35); fill.position.set(30, 10, -20); scene.add(fill);
const torch = new THREE.PointLight(0xffa048, 40, 18, 1.6); scene.add(torch);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0x2a2830, roughness: 0.95 }));
floor.rotation.x = -Math.PI / 2; scene.add(floor);
// a few dark pillars behind for context
const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1e1c24, roughness: 0.9, flatShading: true });
for (let i = -3; i <= 3; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 14, 8), pillarMat); p.position.set(i * 7, 7, -14); scene.add(p); }
const camera = new THREE.PerspectiveCamera(80, 16 / 9, 0.05, 500);

const ids = Object.keys(BOSS_MESH_B);
const stats = {}, bosses = {};
function count(obj) {
  let tris = 0; const mats = new Set();
  obj.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => mats.add(m));
  });
  return { tris, mats: mats.size };
}
const checkParts = (id, parts) => {
  const missing = [];
  for (const [k, v] of Object.entries(parts)) {
    for (const o of Array.isArray(v) ? v : [v]) {
      if (!o || !o.isObject3D) { missing.push(k); continue; }
      let p = o; while (p && p !== bosses[id].group) p = p.parent;
      if (!p) missing.push(k + '(not in group)');
    }
  }
  return missing;
};
for (const id of ids) {
  const b = buildBossB(id); bosses[id] = b; scene.add(b.group);
  const c = count(b.group);
  stats[id] = { ...c, height: b.height, radius: b.radius, parts: Object.keys(b.parts), missing: [] };
  stats[id].missing = checkParts(id, b.parts);
  const bb = new THREE.Box3().setFromObject(b.group); stats[id].bbox = [bb.min.toArray().map((v) => +v.toFixed(2)), bb.max.toArray().map((v) => +v.toFixed(2))];
}
// wyrm body: 8 segments in a curve behind the head
const segs = [];
const seg0 = buildWyrmSegment();
stats.wyrmSegment = count(seg0);
// head reared up, nose down; body rises out of the floor toward it
const WYRM_POSE = { y: 2.2, rx: 0.25 };
bosses.wyrm.group.position.y = WYRM_POSE.y; bosses.wyrm.group.rotation.x = WYRM_POSE.rx; bosses.wyrm.group.updateMatrixWorld(true);
let prev = bosses.wyrm.group.localToWorld(new THREE.Vector3(0, 0.9, -2.2));
for (let i = 0; i < 8; i++) {
  const s = i === 0 ? seg0 : buildWyrmSegment();
  const p = new THREE.Vector3(2.0 * Math.sin(i * 0.55), Math.max(1.1, prev.y - 0.25 - i * 0.12), prev.z - 1.45);
  s.position.copy(p); s.lookAt(prev); prev = p; segs.push(s); scene.add(s);
}
stats.wyrmWith8 = { tris: stats.wyrm.tris + 8 * stats.wyrmSegment.tris, mats: stats.wyrm.mats };
// projectiles
const flask = buildFlask(); stats.flask = count(flask);
const orb = buildHeadOrb(); stats.orb = count(orb);
const props = new THREE.Group();
flask.position.set(-0.9, 1.4, 0); props.add(flask);
orb.position.set(0.3, 1.4, 0); props.add(orb);
const orb2 = buildHeadOrb(); orb2.userData.tintMats[0].color.set(0xff3030); orb2.position.set(1.3, 1.4, 0); props.add(orb2);
const orb3 = buildHeadOrb(); orb3.userData.tintMats[0].color.set(0xb866ff); orb3.position.set(2.3, 1.4, 0); props.add(orb3);
scene.add(props);

function show(only) {
  for (const id of ids) bosses[id].group.visible = only.includes(id);
  segs.forEach((s) => (s.visible = only.includes('wyrm')));
  props.visible = only.includes('props');
}
function resetPose() {
  for (const id of ids) { const g = bosses[id].group; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); }
  bosses.wyrm.group.position.y = WYRM_POSE.y; bosses.wyrm.group.rotation.x = WYRM_POSE.rx;
  bosses.herald.parts.phase2.visible = false; bosses.wyrm.parts.jaw.rotation.x = 0.3;
}
function frameBoss(id, mode) {
  const h = bosses[id].height;
  if (id === 'wyrm') {
    if (mode === 'close') { camera.position.set(4.5, 2.6, 7); camera.lookAt(0, 3.0, 0.5); }
    else { camera.position.set(4, 1.65, 13); camera.lookAt(0, 2.6, -4); }
  } else if (mode === 'face') {
    camera.position.set(1.2, h * 0.8, 5); camera.lookAt(0, h * 0.78, 0);
  } else if (mode === 'back') {
    camera.position.set(h * 0.9, h * 0.55, -h * 1.1); camera.lookAt(0, h * 0.55, 0);
  } else if (mode === 'close') {
    const d = h * 0.95 + 2; camera.position.set(-d * 0.45, Math.min(h * 0.6, 3.2), d * 0.85); camera.lookAt(0, h * 0.55, 0);
  } else { camera.position.set(0, 1.65, 14); camera.lookAt(0, h * 0.45, 0); }
  torch.position.set(camera.position.x * 0.4 - 3, 2.8, 4);
}
function sizeTo(w, h) { renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }

window.__stats = stats;
window.__shot = (name) => {
  resetPose(); sizeTo(1280, 720); renderer.setScissorTest(false); renderer.setViewport(0, 0, 1280, 720);
  const [id, mode] = name.split('-');
  if (ids.includes(id)) {
    show([id]); if (mode === 'p2') bosses.herald.parts.phase2.visible = true;
    if (id === 'wyrm' && mode === 'close') bosses.wyrm.parts.jaw.rotation.x = 0.7;
    frameBoss(id, mode === 'p2' ? 'far' : mode);
  } else if (name === 'props') {
    show(['props']); camera.position.set(0.7, 1.65, 3.4); camera.lookAt(0.7, 1.4, 0); torch.position.set(-1, 2.5, 2);
  } else if (name === 'lineup') {
    show(ids); const xs = [-14, -7, 0, 7, 14];
    ids.forEach((id, i) => { const g = bosses[id].group; g.position.set(xs[i], 0, -Math.abs(xs[i]) * 0.3); g.rotation.y = -xs[i] * 0.035; });
    segs.forEach((s) => (s.visible = false));
    camera.position.set(0, 1.65, 17); camera.lookAt(0, 3.4, 0); torch.position.set(-3, 2.8, 6);
  }
  renderer.render(scene, camera);
  return true;
};
// contact sheet: 3×3 grid
window.__contact = () => {
  const W = 1920, H = 1080, tw = W / 3, th = H / 3;
  sizeTo(W, H); renderer.setScissorTest(true); renderer.setClearColor(0x000000); renderer.clear();
  const tiles = ['choir', 'wyrm', 'verdigris', 'unlit', 'herald', 'herald-p2', 'wyrm-close', 'unlit-close', 'props'];
  tiles.forEach((t, i) => {
    const x = (i % 3) * tw, y = H - (Math.floor(i / 3) + 1) * th;
    resetPose();
    const [id, mode] = t.split('-');
    if (ids.includes(id)) { show([id]); if (mode === 'p2') bosses.herald.parts.phase2.visible = true; if (t === 'wyrm-close') bosses.wyrm.parts.jaw.rotation.x = 0.7; frameBoss(id, mode === 'p2' ? 'far' : mode); }
    else { show(['props']); camera.position.set(0.7, 1.65, 3.4); camera.lookAt(0.7, 1.4, 0); torch.position.set(-1, 2.5, 2); }
    camera.aspect = tw / th; camera.updateProjectionMatrix();
    renderer.setViewport(x, y, tw, th); renderer.setScissor(x, y, tw, th); renderer.render(scene, camera);
  });
  renderer.setScissorTest(false);
  return true;
};
window.__ready = true;
