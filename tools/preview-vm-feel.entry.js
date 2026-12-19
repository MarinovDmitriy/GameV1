// Browser side of tools/preview-vm-feel.mjs: drives the real viewmodel layer (makeViewmodelLayer)
// through scripted shot()/cycle()/swap() calls and captures frames for a contact sheet.
import * as THREE from 'three';
import { makeViewmodelLayer } from '../src/combat/viewmodelLayer.js';
import { WEAPONS } from '../src/data/weapons.js';

const W = 640, H = 360;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.25;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.autoClear = false;
renderer.setClearColor(0x1a1620);
document.body.appendChild(renderer.domElement);
const vm = makeViewmodelLayer();
const player = { speedNow: 0, onGround: true, bobT: 0, landKick: 0 };
const frames = [];
let calls = 0, maxCalls = 0;
function step(dt) { vm.update(dt, player, 0, 0, W / H); }
function snap(label) {
  renderer.info.reset(); renderer.clear(); renderer.render(vm.scene, vm.camera);
  calls = renderer.info.render.calls; maxCalls = Math.max(maxCalls, calls);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); g.drawImage(renderer.domElement, 0, 0);
  g.fillStyle = '#ff2a2a'; g.fillRect(W / 2 - 1, H / 2 - 1, 3, 3);
  g.fillStyle = '#e8e0ff'; g.font = '15px monospace'; g.fillText(`${label}  calls=${calls}`, 8, 20);
  frames.push(c);
}
const run = (secs, dt = 1 / 60) => { for (let t = 0; t < secs; t += dt) step(dt); };
// fire `n` shots at the weapon's rate, then advance `after` seconds and snap
function fire(w, n, after, label) {
  const iv = 1 / w.rate;
  for (let i = 0; i < n; i++) { vm.shot(w); if (i < n - 1) run(iv); }
  run(after); snap(label);
}
window.runAll = (ids) => {
  const stats = {};
  for (const id of ids) {
    const w = { id, ...WEAPONS[id] };
    vm.equip(id); run(1.2); snap(`${id} rest`);
    const rest = calls;
    if (w.kind === 'melee') {
      vm.shot(w); run(0.06); snap(`${id} swing a`);
      run(0.06); snap(`${id} swing b`);
      run(0.5); vm.shot(w); run(0.09); snap(`${id} swing back`);
    } else if (id === 'flamer') {
      fire(w, 12, 0.0, `${id} firing`); run(0.12); snap(`${id} pilot`);
    } else {
      fire(w, 1, 1 / 60, `${id} shot +1f`);
      run(0.04); snap(`${id} +3f`);
      if (w.rate > 5) { run(0.6); fire(w, 16, 1 / 60, `${id} burst x16`); }
      else { run(0.1); snap(`${id} +0.2s`); }
    }
    run(1); vm.cycle(); run(0.15); snap(`${id} cycle`);
    stats[id] = { rest, max: maxCalls }; maxCalls = 0;
  }
  // swap lower/raise + walk bob + landing
  vm.equip('victoria'); run(1); vm.swap(); vm.equip('sayonara'); run(0.06); snap('swap lower'); run(0.12); snap('swap raise');
  player.speedNow = 7.5; for (let i = 0; i < 40; i++) { player.bobT += 1 / 60 * 7.5 * 1.35; step(1 / 60); } snap('walk bob');
  player.speedNow = 0; player.onGround = false; run(0.3); player.onGround = true; player.landKick = 0.12; step(1 / 60); run(0.08); snap('landing dip');
  return stats;
};
window.sheet = (cols) => {
  const cw = W / 2, ch = H / 2, c = document.createElement('canvas');
  c.width = cols * cw; c.height = Math.ceil(frames.length / cols) * ch;
  const g = c.getContext('2d');
  frames.forEach((f, i) => g.drawImage(f, (i % cols) * cw, Math.floor(i / cols) * ch, cw, ch));
  return c.toDataURL('image/png');
};
window.frame = (i) => frames[i].toDataURL('image/png');
window.frameCount = () => frames.length;
window.ready = true;
