// Browser side of tools/shot-melee.mjs: drives the real viewmodel layer + melee animation with a fixed clock
// and captures frame strips of each blade action (combo strikes, finisher, heavy, dash-strike, plunge).
import * as THREE from 'three';
import { makeViewmodelLayer } from '../src/combat/viewmodelLayer.js';
import { WEAPONS } from '../src/data/weapons.js';
import { glbTemplate } from '../src/combat/vmGlb.js';
window.glbReady = (ids) => ids.every((id) => id === 'reaper' || glbTemplate(id));

const W = 480, H = 270;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.25;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.autoClear = false;
document.body.appendChild(renderer.domElement);
// backdrop: dark gothic gradient so additive trails read like in game
const bg = new THREE.Scene(); const bgCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
bg.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: 'varying vec2 v; void main(){ vec3 a = vec3(0.05,0.045,0.07), b = vec3(0.16,0.12,0.14); float f = smoothstep(0.0, 1.0, v.y); gl_FragColor = vec4(mix(b, a, f) * (1.0 - 0.4 * length(v - 0.5)), 1.0); }', depthWrite: false })));
const vm = makeViewmodelLayer();
const player = { speedNow: 0, onGround: true, bobT: 0, landKick: 0 };
const strips = {}; let maxCalls = 0, maxTris = 0;
const step = (dt) => vm.update(dt, player, 0, 0, W / H);
const run = (secs, dt = 1 / 120) => { for (let t = 0; t < secs - 1e-9; t += dt) step(dt); };
function snap(strip, label) {
  renderer.info.reset(); renderer.clear(); renderer.render(bg, bgCam); renderer.clearDepth(); renderer.render(vm.scene, vm.camera);
  const i = renderer.info.render; maxCalls = Math.max(maxCalls, i.calls); maxTris = Math.max(maxTris, i.triangles);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); g.drawImage(renderer.domElement, 0, 0);
  const cam = vm.melee.cam;
  // camera roll indicator (horizon line) + crosshair
  g.save(); g.translate(W / 2, H / 2); g.rotate(-cam.r); g.strokeStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.moveTo(-40, cam.p * 300); g.lineTo(40, cam.p * 300); g.stroke(); g.restore();
  g.fillStyle = '#ff2a2a'; g.fillRect(W / 2 - 1, H / 2 - 1, 3, 3);
  g.fillStyle = '#e8e0ff'; g.font = '13px monospace'; g.fillText(label, 6, 16);
  (strips[strip] ??= []).push(c);
}
// play an action and snap at the given times (s after the trigger)
function action(strip, info, times, tag) {
  vm.melee.strike(info); if (info.hit) vm.melee.hitstop(info.hs ?? 60);
  let t = 0;
  for (const at of times) { run(at - t); t = at; snap(strip, `${tag} ${(at * 1000) | 0}ms`); }
}
window.runAll = (ids) => {
  for (const id of ids) {
    const w = { id, ...WEAPONS[id] };
    vm.equip(id); run(0.08); snap(`${id}-draw`, `${id} draw 80ms`); run(0.14); snap(`${id}-draw`, `draw 220ms`); run(0.8); snap(`${id}-draw`, 'idle');
    const D = Math.max(0.22, Math.min(0.95, 1.18 / w.rate));
    const ts = [0.08, 0.18, 0.26, 0.32, 0.4, 0.55].map((k) => k * D);
    let hand = 1;
    for (let c = 0; c < 2; c++) { action(`${id}-combo`, { mode: 'strike', combo: c, hand, hit: true, weapon: w }, ts, `strike${c + 1}`); hand ^= 1; run(0.5); }
    const fd = D * (w.finisher && ['spin', 'cleave'].includes({ katana: 'iai', waveblade: 'spin', reaper: 'spin', maul: 'cleave', nocturne: 'cleave' }[id]) ? 1.7 : 1.45);
    action(`${id}-fin`, { mode: 'strike', combo: 2, fin: true, hand, hit: true, hs: 110, weapon: w }, [0.15, 0.3, 0.38, 0.45, 0.55, 0.75].map((k) => k * fd), 'finisher');
    run(0.8);
    if (id === 'daggers') { for (let k = 0; k < 4; k++) { vm.melee.strike({ mode: 'flurry', k }); run(0.055); } snap(`${id}-fin`, 'flurry'); run(0.5); }
    // heavy: charge then release
    vm.melee.setCharge(0.5); run(0.15); vm.melee.setCharge(1); run(0.25); snap(`${id}-heavy`, 'charged');
    vm.melee.setCharge(0);
    action(`${id}-heavy`, { mode: 'heavy', heavy: w.heavy?.kind, hit: true, hs: 120, weapon: w }, [0.1, 0.2, 0.28, 0.36, 0.5], 'heavy');
    run(0.8);
    action(`${id}-dash`, { mode: 'dash', hit: true, hs: 70, weapon: w }, [0.06, 0.1, 0.14, 0.2], 'dash');
    run(0.6);
    action(`${id}-plunge`, { mode: 'plunge', hit: false, weapon: w }, [0.12, 0.3], 'plunge air');
    action(`${id}-plunge`, { mode: 'plungeLand', hit: true, hs: 130, weapon: w }, [0.06, 0.12, 0.3], 'land');
    run(0.8);
  }
  return { maxCalls, maxTris, strips: Object.keys(strips) };
};
window.strip = (name, cols = 6) => {
  const fr = strips[name], n = fr.length, cw = W / 2, ch = H / 2, rows = Math.ceil(n / cols);
  const c = document.createElement('canvas'); c.width = cw * Math.min(cols, n); c.height = ch * rows;
  const g = c.getContext('2d');
  fr.forEach((f, i) => g.drawImage(f, (i % cols) * cw, Math.floor(i / cols) * ch, cw, ch));
  return c.toDataURL('image/png');
};
window.frame = (name, i) => strips[name][i].toDataURL('image/png');
window.ready = true;
// model showcase: every blade laid across the screen, edge down, at the given ids (one sheet)
window.showcase = (ids) => {
  for (const id of ids) {
    vm.equip(id); run(1.2);
    const cur = vm.scene.getObjectByName(`vm-${id}`);
    const L = { daggers: 0.5, twinkatana: 0.8, nocturne: 1.35, maul: 0.95, reaper: 1.1 }[id] ?? 0.95;
    const Y = new THREE.Vector3(1, 0.12, 0.25).normalize(), X = new THREE.Vector3(0.12, 0.05, 1).normalize(), Z = new THREE.Vector3().crossVectors(X, Y).normalize(); X.crossVectors(Y, Z);
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
    cur.children.forEach((o, i) => { o.position.set(-L * 0.42, 0.06 - i * 0.14, -L * 0.62); o.quaternion.copy(q); });
    renderer.clear(); renderer.render(bg, bgCam); renderer.clearDepth(); renderer.render(vm.scene, vm.camera);
    const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(renderer.domElement, 0, 0);
    c.getContext('2d').fillStyle = '#fff'; c.getContext('2d').fillText(id, 6, 14);
    (strips.showcase ??= []).push(c);
    vm.equip('katana' === id ? 'maul' : 'katana'); run(0.5);
  }
  const cols = 2, rows = Math.ceil(ids.length / cols), out = document.createElement('canvas'); out.width = W * cols; out.height = H * rows;
  strips.showcase.forEach((f, i) => out.getContext('2d').drawImage(f, (i % cols) * W, Math.floor(i / cols) * H));
  strips.showcase = [];
  return out.toDataURL('image/png');
};
