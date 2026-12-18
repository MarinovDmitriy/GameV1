// Preview line-up of all enemy types/variants, rendered exactly like the game will (InstancedMesh + instanceColor).
import * as THREE from 'three';
import { MOB_MESH, buildMobGeometry } from '../src/enemies/meshes.js';

const W = 1280, H = 720;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.setPixelRatio(1);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.25;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0d0b12);
scene.fog = new THREE.FogExp2(0x15111c, 0.012);
scene.add(new THREE.HemisphereLight(0x8a80b0, 0x2a2018, 1.5));
const sun = new THREE.DirectionalLight(0x9aa4d8, 0.9); sun.position.set(-8, 14, 6); scene.add(sun);
const torch = new THREE.PointLight(0xffa048, 38, 18); torch.position.set(-3, 2.6, 3.5); scene.add(torch);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0x2a2830, roughness: 0.95 }));
floor.rotation.x = -Math.PI / 2; scene.add(floor);
const camera = new THREE.PerspectiveCamera(80, W / H, 0.05, 500);

const bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85 });
const glowMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
const TINTS = [0xffffff, 0xd9c7b0, 0xb8c4d8, 0xc8b0c8];
const types = Object.keys(MOB_MESH);
const tris = {};
// Line-up on an arc around the lineup camera (all figures ~10 m away), each turned to face the camera.
const R = 10, CAM = new THREE.Vector3(0, 1.65, 10);
const items = [];
for (const t of Object.keys(MOB_MESH)) {
  tris[t] = [];
  for (let v = 0; v < MOB_MESH[t].variants; v++) {
    const g = buildMobGeometry(t, v); tris[t].push(g.triangles);
    const bb = g.body.boundingBox;
    items.push({ t, v, g, w: Math.max(bb.max.x - bb.min.x, MOB_MESH[t].radius * 2) + 0.25 });
  }
}
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0);
for (const it of items) {
  it.body = new THREE.InstancedMesh(it.g.body, bodyMat, 1); it.glow = new THREE.InstancedMesh(it.g.glow, glowMat, 1);
  it.body.setColorAt(0, col.setHex(TINTS[it.v % TINTS.length]));
  it.glow.setColorAt(0, col.setHex(MOB_MESH[it.t].accents[it.v % MOB_MESH[it.t].accents.length]));
  scene.add(it.body, it.glow);
}
const place = (it, x, z, yaw) => {
  m4.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(UP, yaw), new THREE.Vector3(1, 1, 1));
  for (const im of [it.body, it.glow]) { im.setMatrixAt(0, m4); im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); }
};
// 'arc': all figures ~R m from the lineup camera, facing it. 'line': straight row at z=0. only: show one type.
function layout(mode, only) {
  const list = items.filter((it) => !only || it.t === only);
  items.forEach((it) => { it.body.visible = it.glow.visible = list.includes(it); });
  if (mode === 'arc') {
    const arc = list.reduce((a, it) => a + it.w, 0) / R, span = Math.min(arc, 1.9), k = span / arc;
    let acc = -span / 2;
    for (const it of list) {
      const th = acc + (it.w * k / R) / 2; acc += it.w * k / R;
      place(it, Math.sin(th) * R, CAM.z - Math.cos(th) * R, -th + (it.v - 1) * 0.25);
    }
  } else {
    const total = list.reduce((a, it) => a + it.w, 0); let x = -total / 2;
    for (const it of list) { place(it, x + it.w / 2, 0, (it.v - 1) * 0.3); x += it.w; }
  }
}

window.__tris = tris;
window.__shot = (name) => {
  if (name === 'lineup') { layout('arc'); camera.position.copy(CAM); camera.lookAt(0, 1.9, 0); }
  else if (name === 'far') { layout('line'); camera.position.set(0, 1.65, 35); camera.lookAt(0, 1.6, 0); }
  else {
    layout('line', name);
    const h = MOB_MESH[name].height, d = h * 1.2 + 1.5;
    camera.position.set(-d * 0.3, Math.min(1.65, h * 0.75), d); camera.lookAt(0, h * 0.5, 0);
  }
  renderer.render(scene, camera);
  return true;
};
window.__ready = true;
