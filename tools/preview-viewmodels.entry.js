// Browser side of the viewmodel preview harness (bundled by tools/preview-viewmodels.mjs).
import * as THREE from 'three';
import { buildViewmodel, VIEWMODEL_IDS } from '../src/combat/viewmodels.js';

const W = 1280, H = 720;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const camera = new THREE.PerspectiveCamera(window.VM_FOV || 80, W / H, 0.05, 50);
const BG = new THREE.Color(0x0d0b12);

function makeScene() {
  const scene = new THREE.Scene();
  scene.background = BG;
  scene.add(new THREE.HemisphereLight(0x8a80b0, 0x2a2018, 1.5));
  const dir = new THREE.DirectionalLight(0x9aa4d8, 0.9);
  dir.position.set(-1, 2, 1); // matches src/combat/viewmodelLayer.js
  scene.add(dir);
  const pt = new THREE.PointLight(0xffa048, 1.2, 3, 1.5);
  pt.position.set(0.5, 0.1, -0.2);
  scene.add(pt);
  return scene;
}

function shot(withCross = true) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.drawImage(renderer.domElement, 0, 0);
  if (withCross) { g.fillStyle = '#ff2a2a'; g.beginPath(); g.arc(W / 2, H / 2, 3, 0, Math.PI * 2); g.fill(); }
  return c;
}

window.VM_IDS = VIEWMODEL_IDS;
window.renderVM = (id) => {
  const scene = makeScene();
  const vm = buildViewmodel(id);
  scene.add(vm.group);
  renderer.render(scene, camera);
  const tris = renderer.info.render.triangles;
  const mats = new Set();
  let geoTris = 0; // full model, independent of frustum culling
  vm.group.traverse((o) => {
    if (!o.isMesh) return;
    mats.add(o.material);
    geoTris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
  });
  // screen coverage = share of pixels that are not background
  const c = shot(false), d = c.getContext('2d').getImageData(0, 0, W, H).data;
  let n = 0; const bg = [13, 11, 18];
  for (let i = 0; i < d.length; i += 16) if (Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) > 12) n++;
  const coverage = n / (d.length / 16);
  // is the crosshair centre clear?
  const ci = ((H / 2) * W + W / 2) * 4;
  const centerClear = Math.abs(d[ci] - bg[0]) + Math.abs(d[ci + 1] - bg[1]) + Math.abs(d[ci + 2] - bg[2]) <= 12;
  const png = shot(true).toDataURL('image/png');
  window.__shots = window.__shots || {}; window.__shots[id] = png;
  return { id, tris, geoTris, materials: mats.size, coverage, centerClear, kind: vm.kind, muzzles: vm.muzzles.length, hands: vm.hands ? vm.hands.length : 0, png };
};

window.makeSheet = async () => {
  const cols = 5, cw = 512, ch = 288, ids = VIEWMODEL_IDS;
  const c = document.createElement('canvas'); c.width = cols * cw; c.height = Math.ceil(ids.length / cols) * ch;
  const g = c.getContext('2d');
  for (let i = 0; i < ids.length; i++) {
    const img = new Image(); img.src = window.__shots[ids[i]]; await img.decode();
    const x = (i % cols) * cw, y = Math.floor(i / cols) * ch;
    g.drawImage(img, x, y, cw, ch);
    g.fillStyle = '#e8e0ff'; g.font = '18px monospace'; g.fillText(ids[i], x + 10, y + 24);
    g.strokeStyle = '#333'; g.strokeRect(x, y, cw, ch);
  }
  return c.toDataURL('image/png');
};
window.ready = true;
