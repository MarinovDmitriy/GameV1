// Preview harness for the Reliquary 777 chest (3D) and the slot-machine spin UI.
import * as THREE from 'three';
import { makeReliquaries } from '../src/world/reliquary3d.js';
import { makeSpinUi } from '../src/ui/spinUi.js';
import { loadGlbProps, glbReady } from '../src/world/glbProps.js';
import { pbrMaterial } from '../src/world/pbr.js';

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.25;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.domElement.style.cssText = 'position:absolute;inset:0';
document.body.appendChild(renderer.domElement);
const ui = document.createElement('div'); ui.style.cssText = 'position:absolute;inset:0;pointer-events:none';
document.body.appendChild(ui);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0d0b12);
scene.fog = new THREE.FogExp2(0x15111c, 0.012);
scene.add(new THREE.HemisphereLight(0x6a5a9a, 0x1a1418, 1.6));
const warm = new THREE.PointLight(0xffa048, 30, 16); warm.position.set(-2.5, 2.8, 2.5); scene.add(warm);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), pbrMaterial('floor', { color: 0x7c7a86, worldUV: true }));
floor.rotation.x = -Math.PI / 2; scene.add(floor);
const camera = new THREE.PerspectiveCamera(75, 16 / 9, 0.05, 500);

const rel = makeReliquaries(scene);
loadGlbProps();
const chests = [rel.spawn(0, 0, -0.4, 0.3)];
for (let i = 0; i < 60; i++) rel.update(1 / 60);

// triangle count of one chest (every mesh in its group, beam + burst included)
let tris = 0;
chests[0].root.traverse((o) => { if (o.isMesh) { const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
const mats = new Set(); chests[0].root.traverse((o) => { if (o.isMesh) mats.add(o.material); });
window.__tris = tris; window.__mats = mats.size;

const spin = makeSpinUi(ui);
const RESULTS = {
  t1: { tier: 1, weaponName: 'Sayo', weaponSlot: 1, equip: true, consolation: null },
  t2: { tier: 2, weaponName: 'Waveblade', weaponSlot: 2, equip: false, consolation: { name: 'Quick Hands', rarity: 'blue', desc: '+12% fire rate' } },
  t3: { tier: 3, weaponName: 'Skull MG', weaponSlot: 3, equip: true, consolation: null },
  t4: { tier: 4, weaponName: 'Sayonara', weaponSlot: 3, equip: true, consolation: null },
};
const NOINP = { confirm: false, fire: false, back: false };

function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); renderer.domElement.style.width = w + 'px'; renderer.domElement.style.height = h + 'px'; camera.aspect = w / h; camera.updateProjectionMatrix(); }

window.__shot = (name, arg) => {
  resize();
  spin.hide();
  let rT = 0;
  if ((name === 'near' || name === 'close' || name === 'far') && (rel.list.length !== 1 || rel.list[0].state !== 'idle')) {
    rel.reset(); [[0, -0.4, 0.3]].forEach(([x, z, y]) => rel.spawn(x, 0, z, y));
    for (let i = 0; i < 200; i++) rel.update(1 / 60);
  }
  if (arg === 'knock') { rel.list[0].knock = -0.05; rel.update(1 / 60); }
  if (name === 'mid') { camera.position.set(1, 1.65, 14.6); camera.lookAt(0, 1.4, 0); }
  if (name === 'near') { camera.position.set(0.6, 1.65, 3.6); camera.lookAt(0, 0.5, -0.2); }
  else if (name === 'close') { camera.position.set(0.5, 1.45, 1.7); camera.lookAt(0, 0.65, -0.4); }
  else if (name === 'far') { camera.position.set(4, 1.65, 30); camera.lookAt(0, 3, 0); }
  else if (name === 'opening') {
    rel.reset(); const c = rel.spawn(0, 0, -0.4, 0.3); for (let i = 0; i < 120; i++) rel.update(1 / 60);
    rel.open(c); for (let i = 0; i < Math.round((arg ?? 0.35) * 60); i++) rel.update(1 / 60);
    camera.position.set(0.6, 1.65, 2.3); camera.lookAt(0, 0.8, -0.4);
  } else if (name === 'spawning') {
    rel.reset(); rel.spawn(0, 0, -0.4, 0); for (let i = 0; i < Math.round((arg ?? 0.2) * 60); i++) rel.update(1 / 60);
    camera.position.set(0.6, 1.65, 2.3); camera.lookAt(0, 0.8, -0.4);
  } else if (name.startsWith('spin')) {
    const [, key, at] = name.split(':');
    camera.position.set(0.6, 1.65, 3.6); camera.lookAt(0, 0.5, -0.2);
    spin.show(RESULTS[key], () => {});
    const T = +(at ?? 3.2);
    for (let i = 0; i < Math.round(T * 60); i++) spin.update(1 / 60, NOINP, false);
  }
  renderer.render(scene, camera);
  return true;
};
window.__calls = () => renderer.info.render.calls;
(function wait() { if (glbReady('coffin')) { for (let i = 0; i < 200; i++) rel.update(1 / 60); window.__ready = true; } else setTimeout(wait, 50); })();
