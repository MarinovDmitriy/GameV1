// Preview of all enemy types/variants rendered through the real game renderer (makeMobRender: instancing + pose shader),
// lit like src/world/lighting.js. Shots: line-up, far, and per-type animation strips (walk / telegraph / strike / fx).
import * as THREE from 'three';
import { MOB_MESH, buildMobGeometry } from '../src/enemies/meshes.js';
import { makeMobRender, ANIM } from '../src/enemies/mobRender.js';
import { HEIGHT } from '../src/enemies/mobs.js';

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
const sun = new THREE.DirectionalLight(0x9aa4d8, 0.9); sun.position.set(-25, 50, 15); scene.add(sun);
const fill = new THREE.DirectionalLight(0x6a3a2a, 0.35); fill.position.set(30, 10, -20); scene.add(fill);
const torch = new THREE.PointLight(0xffa048, 38, 18, 1.6); torch.position.set(-3, 2.6, 3.5); scene.add(torch);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0x3a3640, roughness: 0.95 }));
floor.rotation.x = -Math.PI / 2; scene.add(floor);
const wall = new THREE.Mesh(new THREE.PlaneGeometry(400, 40), new THREE.MeshStandardMaterial({ color: 0x4a4450, roughness: 0.95 }));
wall.position.set(0, 20, -14); scene.add(wall);
const camera = new THREE.PerspectiveCamera(80, W / H, 0.05, 500);

const render = makeMobRender(scene);
const list = Array.from({ length: 400 }, (_, i) => ({ i, active: false }));
const mobs = { list };
const H8 = HEIGHT;
const SPEED = Object.fromEntries(Object.entries(ANIM).map(([k, a]) => [k, a.speed]));
const tris = {};
for (const t of Object.keys(MOB_MESH)) { tris[t] = []; for (let v = 0; v < MOB_MESH[t].variants; v++) tris[t].push(buildMobGeometry(t, v).triangles); }

let n = 0;
function clear() { for (const m of list) m.active = false; n = 0; render._debug.corpses.length = 0; }
function mob(type, variant, x, z, yaw, o = {}) {
  const m = list[n++];
  Object.assign(m, { active: true, custom: false, hidden: false, type, variant, x, y: 0, z, yaw, vx: 0, vz: 0, state: 'move', t: 0, spawnT: 0, dieT: 0,
    hitFlash: 0, scale: 1, accent: variant, tint: 0.95, elite: null, eliteColor: null, height: H8[type], ...o });
  return m;
}
const walking = (m, k = 1) => { m.vx = Math.sin(m.yaw) * SPEED[m.type] * k; m.vz = Math.cos(m.yaw) * SPEED[m.type] * k; return m; };
function settle(post) {
  for (let k = 0; k < 40; k++) render.update(1 / 60, mobs);
  post?.();
  render.update(0, mobs);
}

// per-type strip: frames along x; each frame { pose fn }
function strip(type, frames, view = 'side') {
  clear();
  const w = { ghoul: 2.0, acolyte: 1.7, juggernaut: 3.4, warden: 3.6, imp: 1.1, bloater: 2.4, wraith: 2.0, shieldbearer: 2.6, priest: 2.0, champion: 2.8 }[type];
  const yaw = view === 'side' ? Math.PI / 2 - 0.35 : 0.5;
  const ms = frames.map((f, k) => { const m = mob(type, f.v ?? 0, (k - (frames.length - 1) / 2) * w, 0, yaw); f.set?.(m); return m; });
  settle(() => frames.forEach((f, k) => {
    if (f.ph != null) render._debug.phase[ms[k].i] = f.ph;
  }));
  // deaths: register corpses, then set their age
  const dead = frames.map((f, k) => [f, ms[k]]).filter(([f]) => f.die != null);
  if (dead.length) {
    dead.forEach(([, m]) => { m.state = 'dead'; });
    render.update(0, mobs);
    render._debug.corpses.forEach((c, k) => { c.t = dead[k][0].die; });
    render.update(0, mobs);
  }
  const total = frames.length * w, h = H8[type];
  camera.fov = 30; camera.updateProjectionMatrix();
  const d = Math.max(total / 2 / (Math.tan(camera.fov * Math.PI / 360) * W / H) * 1.02, h * 2.4);
  camera.position.set(0, h * 0.6, d); camera.lookAt(0, h * 0.42, 0);
}
const SHOTS = {};
for (const type of Object.keys(MOB_MESH)) {
  const W1 = ANIMW(type);
  SHOTS[type + '-walk'] = () => strip(type, [
    { set: (m) => {} }, ...[0, 1, 2, 3, 4, 5].map((k) => ({ ph: k * Math.PI / 3, set: (m) => walking(m) })),
  ]);
  SHOTS[type + '-act'] = () => strip(type, [
    { set: (m) => { m.state = 'windup'; m.t = W1 * 0.25; } },
    { set: (m) => { m.state = 'windup'; m.t = W1 * 0.6; } },
    { set: (m) => { m.state = 'windup'; m.t = W1 * 0.98; } },
    { set: (m) => { m.state = 'recover'; m.t = 0.05; } },
    { set: (m) => { m.state = 'recover'; m.t = 0.2; } },
    { set: (m) => { m.state = 'recover'; m.t = 0.45; } },
    { set: (m) => { m.hitFlash = 1; } },
  ], 'front');
  SHOTS[type + '-fx'] = () => strip(type, [
    { set: (m) => { m.state = 'spawn'; m.spawnT = 0.45; } },
    { set: (m) => { m.state = 'spawn'; m.spawnT = 0.2; } },
    { die: 0.15 }, { die: 0.4 }, { die: 0.7 }, { die: 0.95 },
    { set: (m) => { m.elite = 'x'; m.eliteColor = '#57b8ff'; } },
  ], 'front');
}
function ANIMW(type) { return ANIM[type].windup; }

function lineup(mode) {
  clear();
  const items = [];
  for (const t of Object.keys(MOB_MESH)) for (let v = 0; v < MOB_MESH[t].variants; v++) items.push({ t, v, w: MOB_MESH[t].radius * 2 + (t === 'warden' ? 1.4 : t === 'juggernaut' ? 1.3 : 0.55) });
  const total = items.reduce((a, it) => a + it.w, 0);
  if (mode === 'arc') {
    const R = 10, CAM = new THREE.Vector3(0, 1.65, 10), arc = total / R, span = Math.min(arc, 1.9), k = span / arc;
    let acc = -span / 2;
    for (const it of items) {
      const th = acc + (it.w * k / R) / 2; acc += it.w * k / R;
      const m = mob(it.t, it.v, Math.sin(th) * R, CAM.z - Math.cos(th) * R, -th + (it.v - 1) * 0.35);
      if (it.v === 1) walking(m, 0.7);
    }
    settle();
    camera.position.copy(CAM); camera.lookAt(0, 1.9, 0);
  } else {
    let x = -total / 2;
    for (const it of items) { const m = mob(it.t, it.v, x + it.w / 2, 0, (it.v - 1) * 0.3); x += it.w; walking(m, 0.8); }
    settle();
    camera.position.set(0, 1.65, Math.max(35, total * 0.62)); camera.lookAt(0, 1.6, 0);
  }
}
// crowd: many mobs at game distances, first-person eye height
function crowd() {
  clear();
  const types = ['ghoul', 'imp', 'imp', 'ghoul', 'acolyte', 'bloater', 'juggernaut', 'wraith', 'shieldbearer', 'imp', 'priest', 'ghoul', 'warden', 'champion'];
  for (let k = 0; k < 60; k++) {
    const a = k * 2.399, r = 5 + (k % 12) * 1.6, t = types[k % types.length];
    const m = mob(t, k % 3, Math.sin(a) * r * 1.4, -Math.abs(Math.cos(a)) * r - 2, Math.PI + Math.sin(a) * 0.4);
    walking(m, 0.9); if (k % 9 === 0) { m.state = 'windup'; m.t = 0.3; } if (k % 13 === 0) { m.elite = 'x'; m.eliteColor = '#ff5a1f'; }
  }
  settle();
  camera.position.set(0, 1.65, 4); camera.lookAt(0, 1.4, -10);
}

window.__tris = tris;
window.__shots = ['lineup', 'far', 'crowd', ...Object.keys(SHOTS)];
window.__shot = (name) => {
  camera.fov = 80; camera.updateProjectionMatrix();
  if (name === 'lineup') lineup('arc');
  else if (name === 'far') lineup('line');
  else if (name === 'crowd') crowd();
  else SHOTS[name]();
  renderer.render(scene, camera);
  return renderer.info.render.calls;
};
window.__ready = true;
// CPU cost of mobRender.update with 300 animated mobs (ms per call)
window.__bench = () => {
  clear();
  const types = Object.keys(MOB_MESH);
  for (let k = 0; k < 300; k++) { const m = mob(types[k % types.length], k % 3, (k % 20) * 3, -(k / 20 | 0) * 3, k); walking(m, 0.8); if (k % 7 === 0) { m.state = 'windup'; m.t = 0.2; } }
  for (let k = 0; k < 30; k++) render.update(1 / 60, mobs);
  const t0 = performance.now(); for (let k = 0; k < 300; k++) render.update(1 / 60, mobs);
  return ((performance.now() - t0) / 300).toFixed(3);
};
