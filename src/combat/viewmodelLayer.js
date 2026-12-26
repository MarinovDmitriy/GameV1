// First-person weapon layer: own scene + camera (never clips into walls), procedural animation.
// Per-weapon feel: spring recoil (kick/rise/roll), layered muzzle flash (barrel tongue + front burst +
// lingering smoke, tier-coloured), revolver hammer + cylinder index, shotgun pump, bolt cycling with
// ejected casings, barrel heat (smg/ossuary), pilot flicker + nozzle glow, blade slashes that
// holster/draw with overshoot, idle breathing,
// figure-eight walk bob, look-lag sway, landing dip.
// Cost: the weapon is merged per material (~8-14 draw calls); effects add at most +4 at once
// (flash sprites, smoke, casings, heat shell). No per-frame allocations.
import { tickEngrave, ENGRAVE } from './vmEngrave.js'; import { SHOW, showOf, waking, poseOne, posePair, spinPair } from './vmShow.js';
const SPIN = { a: 0, open: 0, lift: 0 };
import * as THREE from 'three';
import { buildViewmodel, buildGlbViewmodel, mat, envTex, VM_FOV } from './viewmodels.js';
import { tickBlood } from './vmNoir.js';
import { dress, tickSkins, feedSkin, jolt, SKIN } from './vmSkin.js';
import { GFX } from '../core/gfx.js';
import { loadGrowthKit, ready } from './vmSignature.js';
import { makeCreature } from './vmSignature2.js';
import { makeStage } from './vmStage.js';
import { makePresence } from './vmPresence.js';
import { hasFamiliar, makeFamiliar } from './vmFamiliars.js';
import { SKINS } from '../progression/skins.js';
import { loadWeaponGlbs, glbTemplate } from './vmGlb.js';
import { makeEyes } from './vmEye.js';
import { BODY } from './vmBody.js'; import { SHELL } from './vmShell.js';
import { judged, JUDGE } from './judge.js'; import { makeGuest, headsmanReady, loadHeadsman } from './vmHeadsman.js';
import { DRAW, STIR } from './vmDraw.js';
import { dusk } from './dusk.js';
import { makeArms, loadArms } from './vmArms.js';
import { resetPairGrip } from './pairGrip.js';
import { canLilyScare } from './sayonaraBloom.js';
import { makeReload, prepare, rigOf } from './vmReload.js';
import { makeArsenalAnim } from './vmArsenal.js';   // moving parts of the v0.16 guns
import { makeMeleeAnim, isMeleeId, buildMeleeViewmodel } from './melee/anim.js';   // Blade style II (own module)

// kick = push back (z), rise = barrel pitch up (rad), up = lift (y), roll = rad (sign alternates/random),
// jit = random yaw/roll jitter, k/c = spring stiffness/damping (lower k = heavier, slower recovery),
// flash: tongue colour, burst: front-burst colour (tier language), size, stretch along barrel, light,
// heat per shot, mass: idle/bob/sway weight (1 = pistol), casing: ejected casing scale (0 = none).
const FEEL = {
  sayo:     { kick: 0.07,  rise: 0.2,   up: 0.014, roll: 0.06, jit: 0.01,  k: 150, c: 14, flash: 0xff2a36, burst: 0xff5a40, size: 0.2,  stretch: 1.7, light: 0.9, heat: 0, mass: 0.8 },
  sayonara: { kick: 0.08,  rise: 0.24,  up: 0.016, roll: 0.08, jit: 0.01,  k: 170, c: 15, flash: 0xff2030, burst: 0xffc050, size: 0.24, stretch: 1.8, light: 0.8, heat: 0.07, mass: 0.9 },
  shotgun:  { kick: 0.13,  rise: 0.36,  up: 0.022, roll: 0.07, jit: 0.02,  k: 95,  c: 11, flash: 0xff7a1e, burst: 0xffb050, size: 0.36, stretch: 1.35, light: 2.2, heat: 0, mass: 1.5, casing: 1.3 },
  smg:      { kick: 0.02,  rise: 0.035, up: 0.004, roll: 0.0,  jit: 0.035, k: 320, c: 24, flash: 0xffa040, burst: 0xffd080, size: 0.14, stretch: 1.6, light: 0.45, heat: 0.05, mass: 1.1, casing: 0.6 },
  rifle:    { kick: 0.034, rise: 0.08,  up: 0.006, roll: 0.02, jit: 0.015, k: 240, c: 21, flash: 0xffb070, burst: 0xffd8a8, size: 0.17, stretch: 2.2, light: 0.55, heat: 0, mass: 1.3, casing: 0.75 },
  skullmg:  { kick: 0.026, rise: 0.045, up: 0.005, roll: 0.0,  jit: 0.04,  k: 290, c: 23, flash: 0xff5a28, burst: 0xc02018, size: 0.2,  stretch: 1.7, light: 0.55, heat: 0.045, mass: 1.6, casing: 0.8 },
  victoria: { kick: 0.03,  rise: 0.09,  up: 0.006, roll: 0.035, jit: 0.012, k: 190, c: 17, flash: 0xffb048, burst: 0xff3040, size: 0.22, stretch: 2.0, light: 0.8, heat: 0.035, mass: 1.4, casing: 0.75 },
  crossbow: { kick: 0.05,  rise: 0.1,   up: 0.01,  roll: 0.03, jit: 0.01,  k: 170, c: 15, flash: 0, size: 0.12, stretch: 1, light: 0, heat: 0, mass: 1.2 },
  censer:   { kick: 0.014, rise: 0.025, up: 0.003, roll: 0.0,  jit: 0.03,  k: 300, c: 22, flash: 0xff5a40, burst: 0xffc0a0, size: 0.15, stretch: 1.3, light: 0.7, heat: 0, mass: 1.3 },
  runecannon:{ kick: 0.16, rise: 0.48,  up: 0.03,  roll: 0.09, jit: 0.02,  k: 80,  c: 10, flash: 0xff2a20, burst: 0xff9060, size: 0.44, stretch: 1.4, light: 2.6, heat: 0, mass: 1.6 },
  organ:    { kick: 0.016, rise: 0.028, up: 0.003, roll: 0.0,  jit: 0.035, k: 330, c: 24, flash: 0xff5030, burst: 0xffc050, size: 0.17, stretch: 1.6, light: 0.5, heat: 0.025, mass: 2.0, casing: 0.6 },
  vesper:   { kick: 0.018, rise: 0.03,  up: 0.003, roll: 0.0,  jit: 0.022, k: 330, c: 25, flash: 0xff4a28, burst: 0xffa070, size: 0.1,  stretch: 1.3, light: 0.3, heat: 0.03, mass: 1.1, casing: 0.6 },
  absolver: { kick: 0.036, rise: 0.085, up: 0.007, roll: 0.02, jit: 0.018, k: 225, c: 20, flash: 0xff6a30, burst: 0xffb080, size: 0.19, stretch: 2.0, light: 0.65, heat: 0.03, mass: 1.35, casing: 0.8 },
  // v0.16 arsenal
  rail:     { kick: 0.15,  rise: 0.3,   up: 0.02,  roll: 0.05, jit: 0.01,  k: 90,  c: 12, flash: 0xffd890, burst: 0xfff0c8, size: 0.34, stretch: 2.8, light: 2.2, heat: 0, mass: 1.6 },
  beam:     { kick: 0,     rise: 0,     up: 0,     roll: 0.0,  jit: 0,     k: 320, c: 24, flash: 0, size: 0, stretch: 1, light: 0, heat: 0, mass: 1.5 },
  harpoon:  { kick: 0.14,  rise: 0.26,  up: 0.018, roll: 0.06, jit: 0.015, k: 95,  c: 12, flash: 0xc8b8a0, burst: 0xffc070, size: 0.24, stretch: 1.5, light: 1.1, heat: 0, mass: 1.7 },
  cinder:   { kick: 0.15,  rise: 0.36,  up: 0.024, roll: 0.07, jit: 0.02,  k: 90,  c: 11, flash: 0xff6a14, burst: 0xffa030, size: 0.46, stretch: 1.25, light: 2.8, heat: 0, mass: 1.6 },
  hexnail:  { kick: 0.075, rise: 0.21,  up: 0.014, roll: 0.06, jit: 0.012, k: 150, c: 14, flash: 0xff2040, burst: 0xff6a80, size: 0.2,  stretch: 1.6, light: 0.9, heat: 0, mass: 0.9 },
  carillon: { kick: 0.09,  rise: 0.26,  up: 0.016, roll: 0.05, jit: 0.01,  k: 130, c: 13, flash: 0xffd070, burst: 0xfff0c0, size: 0.24, stretch: 1.9, light: 1.1, heat: 0, mass: 1.0 },
  // v0.28: the idle collection
  midwife:  { kick: 0.02,  rise: 0.035, up: 0.004, roll: 0.0,  jit: 0.024, k: 320, c: 24, flash: 0xff5a40, burst: 0xffb090, size: 0.13, stretch: 1.5, light: 0.4, heat: 0.03, mass: 1.0, casing: 0.6 },
  sunday:   { kick: 0.026, rise: 0.045, up: 0.005, roll: 0.0,  jit: 0.03,  k: 300, c: 23, flash: 0xffa848, burst: 0xffd080, size: 0.17, stretch: 1.6, light: 0.5, heat: 0.04, mass: 1.3, casing: 0.7 },
  widow:    { kick: 0.03,  rise: 0.06,  up: 0.005, roll: 0.01, jit: 0.014, k: 270, c: 23, flash: 0xffa060, burst: 0xff4038, size: 0.16, stretch: 2.0, light: 0.5, heat: 0.02, mass: 1.15, casing: 0.75 },
  locust:   { kick: 0.02,  rise: 0.035, up: 0.004, roll: 0.0,  jit: 0.03,  k: 320, c: 24, flash: 0xff7038, burst: 0xffc070, size: 0.15, stretch: 1.4, light: 0.45, heat: 0.03, mass: 1.2, casing: 0.7 },
  butcher:  { kick: 0.13,  rise: 0.34,  up: 0.022, roll: 0.07, jit: 0.02,  k: 100, c: 11, flash: 0xff6a24, burst: 0xffa050, size: 0.38, stretch: 1.3, light: 2.2, heat: 0, mass: 1.6, casing: 1.3 },
  martyr:   { kick: 0.17,  rise: 0.42,  up: 0.026, roll: 0.07, jit: 0.012, k: 85,  c: 11, flash: 0xff2a20, burst: 0xffb070, size: 0.42, stretch: 2.2, light: 2.4, heat: 0, mass: 1.5 },
  pallbearer:{ kick: 0.028, rise: 0.045, up: 0.005, roll: 0.0, jit: 0.035, k: 290, c: 23, flash: 0xffa050, burst: 0xffe0b0, size: 0.22, stretch: 1.8, light: 0.6, heat: 0.03, mass: 2.0, casing: 0.85 },
  digger:   { kick: 0.03,  rise: 0.055, up: 0.005, roll: 0.01, jit: 0.02,  k: 280, c: 23, flash: 0xff8a48, burst: 0xffc890, size: 0.17, stretch: 1.7, light: 0.5, heat: 0.02, mass: 1.3, casing: 0.8 },
  autodafe: { kick: 0.03,  rise: 0.055, up: 0.005, roll: 0.0,  jit: 0.026, k: 280, c: 23, flash: 0xff6a18, burst: 0xffa030, size: 0.22, stretch: 1.5, light: 0.8, heat: 0.04, mass: 1.4, casing: 0.8 },
  stormcrow:{ kick: 0.03,  rise: 0.05,  up: 0.005, roll: 0.0,  jit: 0.018, k: 290, c: 24, flash: 0xffc0a0, burst: 0xfff0e0, size: 0.17, stretch: 2.2, light: 0.7, heat: 0.02, mass: 1.35, casing: 0 },
  doomsday: { kick: 0.2,   rise: 0.5,   up: 0.032, roll: 0.1,  jit: 0.02,  k: 70,  c: 9.5, flash: 0xff5a20, burst: 0xffa050, size: 0.6, stretch: 1.3, light: 3.2, heat: 0, mass: 2.2 },
  maul:     { kick: 0, rise: 0, up: 0, roll: 0, jit: 0, k: 200, c: 20, flash: 0, mass: 1.8 },
  reaper:   { kick: 0, rise: 0, up: 0, roll: 0, jit: 0, k: 200, c: 20, flash: 0, mass: 1.4 },
  unburied: { kick: 0, rise: 0, up: 0, roll: 0, jit: 0, k: 200, c: 20, flash: 0, mass: 0.6 },
  katana:   { kick: 0, rise: 0, up: 0, roll: 0, jit: 0, k: 200, c: 20, flash: 0, mass: 0.9 },
  waveblade:{ kick: 0, rise: 0, up: 0, roll: 0, jit: 0, k: 200, c: 20, flash: 0, mass: 1.3 },
};
const HEAT_COL = { smg: [1.0, 0.32, 0.06], skullmg: [1.0, 0.3, 0.12], organ: [1.0, 0.18, 0.12], sunday: [1.0, 0.3, 0.06], pallbearer: [1.0, 0.26, 0.08] };
const NCH = 5;                 // recoil channels: 0 z-back, 1 y-up, 2 pitch, 3 roll, 4 yaw
const LOWER_T = 0.09, RAISE_K = 5.2;
const NCASE = 14;
const NWISP = 28;              // muzzle smoke wisps after a burst (one Points draw)
const ease3 = (x) => x * x * (3 - 2 * x);
const INSPECT_T = { victoria: 1.35, sayonara: 1.25 };   // first-draw-per-run flourish (Blender viewmodels)

// Muzzle-flash tongue: white-hot core at 30% width, long forward tongue (+x), short back stub and side petals.
// Greyscale so one SpriteMaterial can be tinted per weapon.
function flashTexture() {
  const W = 256, H = 128;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), cx = W * 0.3, cy = H / 2;
  g.globalCompositeOperation = 'lighter';
  const ray = (ang, len, wid, a) => {
    g.save(); g.translate(cx, cy); g.rotate(ang);
    const gr = g.createLinearGradient(0, 0, len, 0);
    gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(0.55, `rgba(255,255,255,${a * 0.45})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, -wid); g.quadraticCurveTo(len * 0.35, -wid * 0.9, len, 0); g.quadraticCurveTo(len * 0.35, wid * 0.9, 0, wid); g.closePath(); g.fill();
    g.restore();
  };
  ray(0, W * 0.68, 20, 0.95);
  ray(0.0, W * 0.5, 9, 0.9);
  for (const s of [-1, 1]) { ray(s * 0.55, W * 0.32, 8, 0.7); ray(s * 1.35, W * 0.17, 7, 0.55); ray(s * 2.5, W * 0.12, 6, 0.4); }
  ray(Math.PI, W * 0.14, 10, 0.5);
  const rg = g.createRadialGradient(cx, cy, 0, cx, cy, 44);
  rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.35, 'rgba(255,255,255,0.75)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rg; g.fillRect(0, 0, W, H);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// Front burst: star of jagged petals around a hot core (seen down the barrel axis).
function burstTexture() {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), m = S / 2;
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + (i % 2) * 0.2, len = (i % 2 ? 0.62 : 0.95) * m, w = i % 2 ? 6 : 9;
    g.save(); g.translate(m, m); g.rotate(a);
    const gr = g.createLinearGradient(0, 0, len, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, -w); g.lineTo(len, 0); g.lineTo(0, w); g.closePath(); g.fill(); g.restore();
  }
  const rg = g.createRadialGradient(m, m, 0, m, m, m * 0.5);
  rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.4, 'rgba(255,255,255,0.6)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rg; g.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function smokeTexture() {
  const S = 64, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  for (let i = 0; i < 7; i++) {
    const x = S / 2 + Math.cos(i * 2.4) * 9, y = S / 2 + Math.sin(i * 2.4) * 7, r = 14 + (i % 3) * 5;
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, 'rgba(200,190,185,0.35)'); rg.addColorStop(1, 'rgba(200,190,185,0)');
    g.fillStyle = rg; g.fillRect(0, 0, S, S);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Player's own framing (Settings → Viewmodel). The viewmodel CAMERA moves, never the weapon: gun, arms, blade trails and muzzle fx
// shift together, so no setting can pull the fingers off the grip. x right, y up, z away (cm); fov: degrees on top of the weapon's lens.
export const VM_RANGE = { x: [-10, 10, 0.5], y: [-8, 6, 0.5], z: [-6, 12, 0.5], fov: [-10, 18, 1] };
export const VM_PRESETS = {
  classic: { name: 'Classic', x: 0, y: 0, z: 0, fov: 0 }, low: { name: 'Low Profile', x: 2, y: -3.5, z: 2, fov: 4 },
  far: { name: 'At Arm\'s Length', x: 1, y: -1, z: 7, fov: 8 }, centre: { name: 'Centred', x: -6, y: -1.5, z: 2, fov: 2 }, close: { name: 'Up Close', x: -1, y: 1, z: -3, fov: -6 },
};
// Pairs (one thing in each hand) have a set of their own: x is not a shift but how far apart the hands are, so no setting can make a pair lopsided.
export const VM_DUAL_PRESETS = {
  classic: { name: 'Classic', x: 0, y: 0, z: 0, fov: 0 }, low: { name: 'Low Profile', x: 1, y: -3.5, z: 2, fov: 4 },
  far: { name: 'At Arm\'s Length', x: 1, y: -1, z: 7, fov: 8 }, centre: { name: 'Close Together', x: -5, y: -1, z: 2, fov: 2 }, close: { name: 'Wide Open', x: 6, y: 0.5, z: 0, fov: 6 },
};
export const vmPlace = (o) => Object.fromEntries(Object.entries(VM_RANGE).map(([k, [lo, hi]]) => [k, Number.isFinite(o?.[k]) ? Math.max(lo, Math.min(hi, o[k])) : 0]));

const smooth = (x) => x * x * (3 - 2 * x);
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const backOut = (x) => { const s = 1.6; x -= 1; return x * x * ((s + 1) * x + s) + 1; };

export function makeViewmodelLayer() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(VM_FOV.gun, 1, 0.01, 40);
  const hasDom = typeof document !== 'undefined';
  // torch-lit rig: cool fill from above, warm key from the lower right (the torch in your hand side),
  // a cold rim from behind-left so silhouettes separate from the dark arena
  scene.add(new THREE.HemisphereLight(0x8a80b0, 0x2a2018, 1.1));
  const key = new THREE.DirectionalLight(0xb0b4e0, 1.1); key.position.set(-1, 2, 1); scene.add(key);
  const rim = new THREE.DirectionalLight(0x8090ff, 0.9); rim.position.set(-0.6, 0.6, -1.5); scene.add(rim);
  const warm = new THREE.PointLight(0xffa048, 1.6, 3, 1.5); warm.position.set(0.55, 0.05, -0.15); scene.add(warm);
  const flashLight = new THREE.PointLight(0xffc070, 0, 0.9, 2); scene.add(flashLight);
  const root = new THREE.Group(); scene.add(root);
  const mel = makeMeleeAnim(scene);
  const eyeLook = new THREE.Vector3();
  const arms = makeArms(scene, hasDom ? envTex() : null);
  const ars = makeArsenalAnim(scene), rel = makeReload(scene);
  const place = { gun: vmPlace(), melee: vmPlace(), dual: vmPlace(), bob: 1 };
  const isPair = () => (cur?.hands?.length ?? cur?.blades?.length ?? 1) > 1, kindOf = () => (isPair() ? 'dual' : cur?.kind === 'melee' ? 'melee' : 'gun');
  const applyPlace = () => {
    const pair = isPair(), V = place[kindOf()], asp = camera.aspect; camera.position.set(pair ? 0 : -V.x / 100, -V.y / 100, V.z / 100);
    // a tall screen (phone held upright): a wider lens until the hands fit, a pair also draws together
    const fov = (VM_FOV[cur?.kind] ?? VM_FOV.gun) + V.fov, need = 2 * THREE.MathUtils.radToDeg(Math.atan(0.5 / asp)); camera.fov = Math.max(fov, Math.min(88, need));
    spread = pair ? V.x / 100 - 0.04 * clamp01((1.1 - asp) / 0.6) : 0; mel.spread = arms.spread = spread; camera.updateProjectionMatrix();
  };
  let spread = 0; const cache = {}; let cur = null, curId = null, pendingId = null, feel = FEEL.sayo;

  // muzzle flash: barrel tongue + front burst (additive), smoke puff (normal blend)
  const flashMat = new THREE.SpriteMaterial({ map: hasDom ? flashTexture() : null, color: 0xffffff,
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  const flash = new THREE.Sprite(flashMat); flash.center.set(0.3, 0.5); flash.visible = false; flash.renderOrder = 3; scene.add(flash);
  const burstMat = new THREE.SpriteMaterial({ map: hasDom ? burstTexture() : null, color: 0xffffff,
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  const burst = new THREE.Sprite(burstMat); burst.visible = false; burst.renderOrder = 3; scene.add(burst);
  const smokeMat = new THREE.SpriteMaterial({ map: hasDom ? smokeTexture() : null, color: 0xffffff, depthWrite: false, transparent: true, opacity: 0 });
  const smoke = new THREE.Sprite(smokeMat); smoke.visible = false; smoke.renderOrder = 2; scene.add(smoke);
  // ejected casings (one instanced draw)
  const caseGeo = new THREE.CylinderGeometry(0.0045, 0.0045, 0.022, 10); caseGeo.rotateX(Math.PI / 2);
  const cases = new THREE.InstancedMesh(caseGeo, mat('brass'), NCASE);
  cases.frustumCulled = false; cases.visible = false; cases.renderOrder = 1; scene.add(cases);
  const cs = Array.from({ length: NCASE }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3(), s: 1 }));
  let caseIdx = 0;
  const caseM = new THREE.Matrix4(), caseQ = new THREE.Quaternion(), caseS = new THREE.Vector3(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < NCASE; i++) cases.setMatrixAt(i, ZERO);
  // barrel heat / nozzle glow shell (geometry comes from the weapon; one shared material)
  const heatMat = new THREE.MeshBasicMaterial({ color: 0x000000, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
  // smoke wisps: soft curling puffs that leave the muzzle once a burst ends (vm-scene space, one draw)
  const wispPos = new Float32Array(NWISP * 3), wispA = new Float32Array(NWISP), wispS = new Float32Array(NWISP);
  const wv = Array.from({ length: NWISP }, () => ({ age: 1, life: 1, vx: 0, vy: 0, vz: 0, ph: 0 }));
  const wispGeo = new THREE.BufferGeometry();
  wispGeo.setAttribute('position', new THREE.BufferAttribute(wispPos, 3).setUsage(THREE.DynamicDrawUsage));
  wispGeo.setAttribute('aA', new THREE.BufferAttribute(wispA, 1).setUsage(THREE.DynamicDrawUsage));
  wispGeo.setAttribute('aS', new THREE.BufferAttribute(wispS, 1).setUsage(THREE.DynamicDrawUsage));
  const wispMat = new THREE.ShaderMaterial({
    uniforms: { map: { value: hasDom ? smokeMat.map : null }, uScale: { value: 600 } },
    vertexShader: 'attribute float aA; attribute float aS; uniform float uScale; varying float vA;\n' +
      'void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aS * uScale / -mv.z; vA = aA; }',
    fragmentShader: 'uniform sampler2D map; varying float vA;\n' +
      'void main() { vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(t.rgb * vec3(0.95, 0.9, 0.88), t.a * vA * 2.6); }',
    transparent: true, depthWrite: false,
  });
  const wisps = new THREE.Points(wispGeo, wispMat);
  wisps.frustumCulled = false; wisps.visible = false; wisps.renderOrder = 2; scene.add(wisps);
  const dbs = new THREE.Vector2();
  wisps.onBeforeRender = (r) => { r.getDrawingBufferSize(dbs); wispMat.uniforms.uScale.value = dbs.y / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)); };
  let wispIdx = 0;
  const inspected = new Set();

  const st = { swing: 0, swingDir: 1, swap: 0, lower: 0, flashF: 0, hand: 0, swayX: 0, swayY: 0, rollV: 0, t: 0,
    heat: 0, firing: 0, pump: -1, pumpDelay: 0, airK: 0, bolt: 0, boltRate: 8, smokeT: 0, ejectDelay: -1,
    reload: 0, reloadRate: 3, charge: 1, chargeRate: 1, rotV: 0, pend: [0, 0], pendV: [0, 0],
    insT: -1, insW: 0, insSkip: false, burst: 0, lastShot: -9, wispT: 0, wispE: 0 };
  const LOOK = new Float64Array(6), LOOKB = new Float64Array(6), LOOKV = new Float64Array(6);   // the plain look at a gun: where it should be, where it is, how fast
  // recoil springs: one set per hand (dual revolvers kick independently)
  const rp = [new Float32Array(NCH), new Float32Array(NCH)], rv = [new Float32Array(NCH), new Float32Array(NCH)];
  const hammerT = [0, 0], drumA = [0, 0], drumTo = [0, 0];
  const tmp = new THREE.Vector3(), tmpB = new THREE.Vector3();
  const flashCol = new THREE.Color(), heatCol = new THREE.Color();

  function resetFx() {
    for (let h = 0; h < 2; h++) { rp[h].fill(0); rv[h].fill(0); hammerT[h] = 0; }
    st.heat = 0; st.firing = 0; st.flashF = 0; st.pump = -1; st.hand = 0; st.bolt = 0; st.ejectDelay = -1;
    st.reload = 0; st.charge = 1; st.rotV = 0; st.pend[0] = st.pend[1] = st.pendV[0] = st.pendV[1] = 0;
    st.insT = -1; st.insW = 0; st.inviteAt = -9; st.lilyScare = false; st.lilySting = -9; st.burst = 0; st.wispT = 0;
    flash.visible = false; burst.visible = false; flashLight.intensity = 0;
  }
  function doEquip(id) {
    rel.stop(); stage.stop(); if (cur?.flies) cur.tie.fly.rest(ctxOf(cur));
    if (cur) { resetPairGrip(cur); root.remove(cur.group); if (cur.soul) root.remove(cur.soul.root); if (cur.tie) root.remove(cur.tie.root); }
    cur = cache[id];
    if (!cur) {
      const tpl = glbTemplate(id);
      cur = cache[id] = isMeleeId(id) ? buildMeleeViewmodel(id) : tpl ? buildGlbViewmodel(id, tpl) : buildViewmodel(id);
      if (cur.glb) prepare(cur, id);
      cur.basePos = cur.group.position.clone(); cur.baseRot = cur.group.rotation.clone();
      if (cur.hands) { cur.handPos = cur.hands.map((h) => h.position.clone()); cur.handRot = cur.hands.map((h) => h.rotation.clone()); }
      if (cur.slide) cur.slide0 = { o: cur.slide, p0: cur.slide.position.clone(), q0: cur.slide.quaternion.clone() };   // at rest: the hand on it is measured there (pairGrip.js seatGrip)
      if (cur.hands && cur.glb) cur.whirl = cur.hands.map((h, i) => {      // the finger in the guard: the axis of the gunslinger's whirl
        const o = h.children[0], t = cur.glb.triggers[i]; if (!t) return null;
        h.updateMatrixWorld(true); const c = new THREE.Box3().setFromObject(t).getCenter(new THREE.Vector3()); return { o, p0: o.position.clone(), c: h.worldToLocal(c), out: Math.sign(h.position.x) || 1 };
      });
      if (cur.heatGeo) { cur.heat = new THREE.Mesh(cur.heatGeo, heatMat); cur.heat.visible = false; cur.heat.renderOrder = 1; cur.heatAt.add(cur.heat); }
      if (cur.bolts) cur.boltZ = cur.bolts.map((b) => b.position.z);
      if (cur.quarrel) cur.quarrelZ = cur.quarrel.position.z;
      if (cur.charge) {   // own material clone so the charge glow doesn't touch the shared glow material
        const cm = new Map();
        cur.charge.traverse((o) => { if (o.isMesh) { if (!cm.has(o.material)) cm.set(o.material, o.material.clone()); o.material = cm.get(o.material); } });
        cur.chargeMats = [...cm.values()];
      }
      if (cur.gems?.length) for (const o of cur.gems) o.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); o.userData.mat = m.material; o.userData.k = 0; } });
      if (cur.glb && id === 'victoria') cur.eyes = makeEyes(cur.pivot, hasDom ? envTex() : null);
      if (cur.pilot) {   // own material clone so the flicker doesn't touch the shared glow material
        cur.pilotMat = null;
        cur.pilot.traverse((o) => { if (o.isMesh) { cur.pilotMat = cur.pilotMat ?? o.material.clone(); o.material = cur.pilotMat; } });
        if (cur.pilotMat) { cur.pilotMat.blending = THREE.AdditiveBlending; cur.pilotMat.transparent = true; cur.pilotMat.depthWrite = false; }
      }
    }
    curId = id; feel = FEEL[id] ?? FEEL.sayo; applyPlace(); root.add(cur.group); if (cur.soul) root.add(cur.soul.root); if (cur.tie) root.add(cur.tie.root); st.swap = 1; resetFx(); mel.equip(cur); arms.attach(cur, id); ars.equip(cur); dressUp(); awake(st.living);
    if (cur.glb && !inspected.has(id)) startInspect(id);
  }
  let skinOf = () => null, onSkin = null, scaresOn = () => true, onScare = () => {}, lastScare = -75;
  function dressUp() { const s = SKINS[skinOf(curId)] ?? null; if (!cur) return; st.living = s?.r === 'condemned'; onSkin?.(s, curId); for (const seal of cur.seals ?? []) if (seal) seal.mesh.visible = !s; for (const bloom of cur.blooms ?? []) bloom.setVisible(!s); if (cur.skin === s?.id) return; cur.skin = s?.id; dress(cur.group, s?.body ? null : s, isMeleeId(curId), curId); ensoul(s); embody(s); between(s); }
  // The Condemned of the flying sword are not worn over it, they stand in its place (vmMoon.js). The lotus belongs to the hand and stays there whatever the hand holds
  const moons = {}, charms = {}; let moon = null, lotus = null, bloom = () => -1, charmOf = () => 'moon'; const few = () => GFX.particles != null && GFX.particles < 0.6;
  function embody(s) {
    const F = cur?.fly; if (!F) return; if (moon?.of && moon.kind !== s?.body) { moon.dispose(); moon.of = null; F.style = null; } const B = BODY[s?.body]; if (!B?.ready() || !hasDom) { if (moon?.of === F) { moon.dispose(); moon.of = null; F.style = null; } for (const c of F.sword.children) c.visible = true; if (B && hasDom) B.load().then((K) => { if (K && cur?.fly === F && cur.skin === s.id) embody(s); }); return; }
    moon = moons[s.body] ??= B.make(envTex(), { few: few() }); if (moon.of === F) return; for (const c of F.sword.children) c.visible = false; moon.of = F; F.style = s.body; F.sword.add(moon.root); cur.group.add(moon.loose); moon.fresh();
  }
  const lA = new THREE.Vector3(), lB = new THREE.Vector3(), lC = new THREE.Vector3(), lU = new THREE.Vector3(), lD = new THREE.Vector3(), lE = new THREE.Vector3(), lM = new THREE.Matrix4();
  /** After the arms have settled: the flower beside the finger, then the blade with its thread. */
  // what lives between two pistols that grew (vmShell.js)
  const pairs = {};
  function between(s) { const c = cur; if (c.tie) { root.remove(c.tie.root); c.tie.fly?.rest(ctxOf(c)); c.tie = null; } c.flies = false; const S = SHELL[s?.shell]; c.bleeds = !!S?.pair && !!c.hands; c.dry = !!S?.clear; if (!c.bleeds || !c.glb || !hasDom) return; if (!S.ready()) { S.load().then((k) => { if (k && cur === c && c.skin === s.id) between(s); }); return; } c.tie = pairs[s.shell] ??= S.pair(envTex()); c.flies = !!c.tie.fly; root.add(c.tie.root); }
  const FLY = { hands: null, handPos: null, whirl: null, socks: null, root, kick: (h, b, u) => RFX.kick(h, b, u), jolt: (k) => RFX.jolt(k) }, ctxOf = (c) => { FLY.hands = c.hands; FLY.handPos = c.handPos; FLY.whirl = c.whirl; FLY.socks = c.armSockets; return FLY; };
  const TIE = { wake: -1, guns: null, rl: -1, load: 1, petals: 0 };
  function tickTie(dt) {
    TIE.wake = st.wake > 0 ? st.wake0 - st.wake : -1; if (cur.flies) { const look = st.insT > 0 && !st.insSkip && !rel.on, on = rel.on && rel.at < 0.999; cur.tie.fly.update(ctxOf(cur), dt, on ? 'bye' : look ? 'look' : TIE.wake >= 0 ? 'draw' : '', on ? rel.at : look ? st.insT : Math.max(0, TIE.wake), on ? Math.max(1, 1.5 / rel.span) : 1, cur.tie.score); }
    root.updateWorldMatrix(true, true); rootI.copy(root.matrixWorld).invert(); for (let h = 0; h < 2; h++) pairM[h].multiplyMatrices(rootI, cur.hands[h].children[0].matrixWorld);
    const ripe = st.insT > 0 && !st.insSkip && cur.tie.ripe ? cur.tie.ripe(st.insT) : 0; SKIN.fold.value += (0.88 * (1 - Math.max(ripe, judged.petals / 15)) - SKIN.fold.value) * (1 - Math.exp(-dt * 6)); TIE.guns = pairM; TIE.rl = rel.at; TIE.load = judged.load; TIE.petals = judged.petals; TIE.look = st.insT > 0 && !st.insSkip && !rel.on ? st.insT : -1; TIE.span = rel.span; TIE.jolt = RFX.jolt; TIE.kick = RFX.kick; TIE.still = st.t - (st.lastShot ?? -9); cur.tie.update(st.t, dt, TIE);
  }
  let guestOn = () => false, guest = null;      // he who waits while another weapon is out (vmHeadsman.js)
  function tickGuest(dt) { const on = hasDom && !few() && guestOn() && !cur?.flies; if (on && !guest) { if (!headsmanReady()) { loadHeadsman(); return; } guest = makeGuest(envTex()); scene.add(guest.root); } guest?.update(st.t, dt, on && st.t - (st.lastShot ?? -9) > 1.2, camera.aspect); }
  function tickMoon(dt) {
    const k = bloom(), B = arms._dbg.bones, kind = charmOf() ?? 'moon', Y = BODY[kind], on = k >= 0 && Y.ready() && B && arms.shown; if (k >= 0 && !Y.ready() && hasDom) Y.load(); if (lotus && lotus !== charms[kind]) lotus.root.visible = false; if (on) lotus = charms[kind] ??= Y.charm(envTex(), { few: few() });
    if (on) { if (!lotus.root.parent) scene.add(lotus.root); B.R_point1.getWorldPosition(lA); B.R_point2.getWorldPosition(lB); B.R_wrist.getWorldPosition(lC); B.R_pink1.getWorldPosition(lE); lD.subVectors(lB, lA).normalize(); lU.subVectors(lE, lC).cross(lD).normalize(); lU.addScaledVector(lD, -lU.dot(lD)).normalize(); if (cur?.fly) lA.lerp(lB, 0.52).addScaledVector(lU, 0.0185); else { camera.getWorldPosition(lE).sub(lA).normalize(); lU.multiplyScalar(0.35).addScaledVector(lD, -0.25).addScaledVector(lE, 0.35); lU.y += 0.9; lU.normalize(); lA.addScaledVector(lU, 0.052); } /* over a gun it stands higher: the steel must not hide it */ lotus.update(st.t, dt, { at: lA, up: lU, along: lD, k }); }
    if (lotus) lotus.root.visible = !!on;
    if (moon?.of && cur?.fly === moon.of) { const S = cur.fly.still; moon.loose.position.copy(S.cp); moon.loose.quaternion.copy(S.cq); cur.group.updateMatrixWorld(true); lM.copy(moon.loose.matrixWorld).invert(); camera.getWorldPosition(lE).applyMatrix4(lM); if (on) lB.copy(lotus.eye ?? lA).applyMatrix4(lM); moon.update(st.t, dt, { fly: cur.fly, fed: Math.max(0, k), lotus: on ? lB : null, eye: lE }); }
  }
  // the two signature weapons have a creature of their own (vmSignature.js), the other Condemned something that comes out to perform (vmFamiliars.js). Each is built once
  const souls = {};
  function soulOf(id, s) { const few = GFX.particles != null && GFX.particles < 0.6, k = `${s.id}${few ? '-' : ''}`; if (souls[k]) return souls[k]; const o = s.creature ? makeCreature(s.creature, envTex(), { few }) : makeFamiliar(id, envTex(), { few }); o.kind ??= 'fam'; return (souls[k] = o); }
  /** Builds what lives in these weapons before it is needed: at the start of a run, not in the middle of a fight. */
  function foresee(ids, renderer) { compiler = renderer; if (hasDom) ids.forEach((id, i) => { const s = SKINS[skinOf(id)]; const B = BODY[s?.body]; if (B) { B.load().then((K) => { if (!K) return; const o = moons[s.body] ??= B.make(envTex(), { few: few() }), c = charms[s.body] ??= B.charm(envTex(), { few: few() }); renderer?.compile?.(o.root, camera, scene); renderer?.compile?.(o.loose, camera, scene); renderer?.compile?.(c.root, camera, scene); }); return; } if (SHELL[s?.shell]) { SHELL[s.shell].load(); return; } if (s?.r === 'condemned') setTimeout(() => loadGrowthKit().then(() => { if (!ready() || !s.creature && !hasFamiliar(id)) return; const o = soulOf(id, s); renderer?.compile?.(o.root, camera, scene); }), 200 + 250 * i); }); }
  function ensoul(s) {
    const c = cur; if (c.soul) { root.remove(c.soul.root); for (const f of c.soul.faces ?? []) f.removeFromParent(); c.soul = null; } const fam = s?.r === 'condemned' && !s.creature && !s.shell && hasFamiliar(curId); if (!fam && (!s?.creature || !c.glb) || !hasDom) return;
    if (!ready()) { loadGrowthKit().then(() => { if (cur === c && c.skin === s.id && !c.soul) ensoul(s); }); return; }
    c.soul = soulOf(curId, s); root.add(c.soul.root);
    if (c.soul.fly && st.insT > -1) c.soul.fly();
  }
  const presence = makePresence(scene, camera, arms, { env: () => (hasDom ? envTex() : null), few: () => GFX.particles != null && GFX.particles < 0.6, prep: (o) => { const v = o.visible; o.visible = true; compiler?.compile?.(o, camera, scene); o.visible = v; } }), BY = { calm: true, looked: false }, eyeDir = new THREE.Vector3(); let compiler = null, kept = () => null, mainEye = null;
  const DRAWN = 2.3, stage = makeStage(root, arms), ON = { look: -1, load: -1, T: 1, shot: 9, rage: 0, fx: null }; stage.S.env = () => (hasDom ? envTex() : null);
  const CARRY = { p: new THREE.Vector3(), k: 0 }, RIG = {};
  const pairM = [new THREE.Matrix4(), new THREE.Matrix4()], gunM = new THREE.Matrix4(), rootI = new THREE.Matrix4(), eyeAt = new THREE.Vector3(), tieA = new THREE.Vector3(), tieB = new THREE.Vector3(), HOVER = { p: new THREE.Vector3(), s: 1.15 };
  function tickSoul(dt) {
    const o = cur.soul; root.updateWorldMatrix(true, true); rootI.copy(root.matrixWorld).invert();
    if (o.kind === 'fam') { if (o.S.flight < 0) { o.root.visible = false; return; } if (!o.node?.parent) cur.group.traverse((q) => { if (q.userData.growth) o.node = q.parent; }); gunM.multiplyMatrices(rootI, (o.node ?? cur.group).matrixWorld); camera.getWorldPosition(eyeAt); const look = st.insT > -1; HOVER.s = look ? 1.15 : 0.72; HOVER.p.set(look ? -0.01 : -0.12, look ? 0.035 : -0.085, -0.50).add(eyeAt).applyMatrix4(rootI); eyeAt.applyMatrix4(rootI); o.update(st.t, dt, { gun: gunM, eye: eyeAt, hover: HOVER }); return; }
    HOVER.s = 1.15; if (o.kind === 'angel') { gunM.multiplyMatrices(rootI, cur.pivot.children[0].matrixWorld); camera.getWorldPosition(eyeAt); HOVER.p.set(-0.02, 0.035, -0.46).add(eyeAt).applyMatrix4(rootI); eyeAt.applyMatrix4(rootI); o.update(st.t, dt, { gun: gunM, eye: eyeAt, hover: HOVER, n: judged.n, verdict: st.t - (st.verdictT ?? -99), shot: st.t - (st.lastShot ?? -9), carry: rel.carried(CARRY) }); return; }
    const L = cur.handPos[0].x < 0 ? 0 : 1, ago = (h) => st.t - (st.shotAt?.[h] ?? -9); [L, 1 - L].forEach((h, i) => pairM[i].multiplyMatrices(rootI, cur.hands[h].children[0].matrixWorld)); camera.getWorldPosition(eyeAt); HOVER.p.set(0, 0.02, -0.50).add(eyeAt).applyMatrix4(rootI); eyeAt.applyMatrix4(rootI);
    SKIN.fold.value += (0.88 * (1 - judged.petals / 15) - SKIN.fold.value) * (1 - Math.exp(-dt * 6)); o.update(st.t, dt, { guns: pairM, eye: eyeAt, hover: HOVER, n: judged.petals / 15, shots: [ago(L), ago(1 - L)] }); st.join = o.S.join; if (o.S.slam === 1) { o.S.slam = 2; jolt(1.2); feedSkin(0.8); }
  }
  const OFF = { p: new THREE.Vector3(), r: new THREE.Vector3() };
  /** The first draw of a Condemned weapon: st.wake runs 1 → 0. */
  const drawOf = () => rigOf(cur)?.draw ?? (cur?.flies ? cur.tie.draw : null) ?? DRAW[curId];      // a shell may have a way of its own
  function awake(on) { st.wake = st.wake0 = on && DRAW[curId] ? 1 : 0; st.stir = 0; st.ready = 0; }
  function playDraw(D, k0, k, w, g) {
    if (k0 <= 0 && D.soul != null && cur.soul) { cur.soul.fly(D.T / (1 - D.soul)); cur.soul.S.flight = D.soul; cur.soul.S.slam = 2; }
    OFF.p.set(0, 0, 0); OFF.r.set(0, 0, 0); D.f(k, OFF, st.t); g.position.addScaledVector(OFF.p, w); g.rotation.x += OFF.r.x * w; g.rotation.y += OFF.r.y * w; g.rotation.z += OFF.r.z * w; if (D.hold && w >= 1) jolt(D.hold(k)); for (const [b, j, f] of D.beats) if (k0 < b && k >= b) { jolt(j); feedSkin(f); }
  }
  function startInspect(id, show = false) { if (cur?.skin === 'victoria.x' && !show) return;      /* the way she is called is a flourish already */   // show: looked at on purpose, one of the two signature guns (vmShow.js)
    if (cur.fly) { cur.fly.inspect(); return; }
    inspected.add(id);
    st.lilyScare = id === "sayonara" && canLilyScare({enabled:scaresOn(),manual:show,base:!cur.skin,ready:!!cur.blooms,now:st.t,last:lastScare,random:Math.random()}); st.lilySting = -9;
    st.insT = show ? 0 : -0.12; st.insW = 1; st.insSkip = false; st.show = show ? showOf(id, cur.skin) : null;           // starts as the raise settles
    if (cur.soul?.fly) cur.soul.fly(show ? SHOW[st.show].T - 0.4 : undefined);
    if (id === 'sayonara' && !cur.soul && !show) for (let h = 0; h < 2; h++) drumTo[h] += Math.PI * 4;
  }
  // Blender models replace the procedural stand-in as soon as they are parsed (a few frames after startup)
  if (hasDom) {
    loadWeaponGlbs(envTex(), (id) => {
      if (!cache[id]) return;
      delete cache[id];
      if (curId === id) { const sw = st.swap; doEquip(id); st.swap = sw; }
    });
  }
  if (hasDom) loadArms(() => { if (cur) arms.attach(cur, curId); });
  /** now: no lowering of what is in the hand (the sword is called by its art). */
  function equip(id, now = false) {
    if (now && cur && id !== curId) { pendingId = null; st.lower = 0; doEquip(id); st.swap = 0; return; }
    if (id === (pendingId ?? curId)) return;
    if (!cur) { doEquip(id); return; }
    if (pendingId == null) st.lower = 0;
    pendingId = id;                      // lower the current weapon first, then swap meshes and raise (see update)
  }
  // v0.11 (Apex-like): recoil is a VELOCITY impulse into a near-critically damped spring — the gun travels back/up
  // over ~1/ω s and settles without the old instant snap or wobble; random jitter is much smaller.
  const E = Math.E;
  function kick(h, w) {
    const f = feel, p = rp[h], v = rv[h], j = (Math.random() - 0.5) * 2, om = Math.sqrt(f.k);
    const rateK = Math.min(1, 6 / Math.max(1, w?.rate ?? 4));  // fast guns: less per-shot displacement
    // v0.11.1: impulses used to stack in VELOCITY during fast fire (only displacement was capped) → the gun flew up.
    // Now velocity is capped too: from any state the spring can never overshoot `cap`. Rise/lift −25%.
    const imp = (i, amt, cap) => { const vmax = Math.max(0, cap - p[i]) * om * E; v[i] = Math.min(Math.max(v[i], 0) + amt * om * E, vmax); };
    const RISE = 0.75;
    imp(0, f.kick, f.kick * 2.2);
    imp(1, f.up * RISE, f.up * RISE * 2.0);
    imp(2, f.rise * RISE * (0.9 + Math.random() * 0.2), f.rise * RISE * (1.4 + rateK));
    const lim = (x, m) => Math.max(-m, Math.min(m, x));
    v[3] = lim(v[3] + (f.roll * 0.5 * (cur.hands ? (h === 0 ? -1 : 1) : 1) + f.jit * 0.3 * j) * om * E, (f.roll + f.jit) * om * E);
    v[4] = lim(v[4] + f.jit * 0.3 * (Math.random() - 0.5) * 2 * om * E, f.jit * om * E);
  }
  function stepSprings(dt) {
    const k = feel.k, c = Math.max(feel.c, 1.8 * Math.sqrt(k));   // ≥0.9 of critical damping: no bounce
    let n = Math.ceil(dt / (1 / 120)); const h = dt / n;
    while (n-- > 0) for (let s = 0; s < 2; s++) { const p = rp[s], v = rv[s]; for (let i = 0; i < NCH; i++) { v[i] += (-k * p[i] - c * v[i]) * h; p[i] += v[i] * h; } }
  }
  function applyRecoil(obj, s, sx = 1) {
    const p = rp[s];
    obj.position.z += p[0]; obj.position.y += p[1];
    obj.rotation.x += p[2]; obj.rotation.z += p[3] * sx; obj.rotation.y += p[4];
  }
  // extra shove from moving parts (the lance slamming home, a pump stroke): a small velocity impulse on the main spring
  function applyRecoilPulse(back, rise = 0, roll = 0) { const v = rv[0], om = Math.sqrt(feel.k) * E; v[0] += back * om; v[2] += rise * om; v[3] += roll * om; }
  const RFX = { pulse: applyRecoilPulse, kick(h, back, rise) { const v = rv[h], om = Math.sqrt(feel.k) * E; v[0] += back * om; v[2] += rise * om; }, jolt(k) { if (st.living) jolt(k); },
    rack(k) { for (let i = 0; i < cur.bolts.length; i++) cur.bolts[i].position.z = Math.max(cur.bolts[i].position.z, cur.boltZ[i] + (cur.boltTravel ?? 0.03) * k); },
    casing(at, s) { const c = cs[caseIdx]; caseIdx = (caseIdx + 1) % NCASE; c.p.copy(at); c.v.set((Math.random() - 0.5) * 0.3, -0.1 - Math.random() * 0.2, 0.05 + Math.random() * 0.15); c.r.set(Math.random() * 6, Math.random() * 6, 0); c.w.set(8 + Math.random() * 10, 4 * (Math.random() - 0.5), 8 * (Math.random() - 0.5)); c.life = 0.8; c.s = s; } };
  ON.fx = RFX;
  function ejectCase() {
    if (!cur?.eject || !feel.casing) return;
    const c = cs[caseIdx]; caseIdx = (caseIdx + 1) % NCASE;
    cur.group.updateMatrixWorld(true);
    cur.eject.getWorldPosition(c.p);
    c.v.set(0.7 + Math.random() * 0.35, 0.75 + Math.random() * 0.35, 0.15 + Math.random() * 0.2);
    c.r.set(Math.random() * 6, Math.random() * 6, 0); c.w.set(18 + Math.random() * 10, 6 * (Math.random() - 0.5), 10 * (Math.random() - 0.5));
    c.life = 0.5; c.s = feel.casing;
  }
  function updateCases(dt) {
    let any = false;
    for (let i = 0; i < NCASE; i++) {
      const c = cs[i];
      if (c.life <= 0) continue;
      c.life -= dt;
      if (c.life <= 0) { cases.setMatrixAt(i, ZERO); continue; }
      any = true;
      c.v.y -= 6 * dt; c.p.addScaledVector(c.v, dt);
      c.r.x += c.w.x * dt; c.r.y += c.w.y * dt; c.r.z += c.w.z * dt;
      caseQ.setFromEuler(c.r); caseS.setScalar(c.s);
      caseM.compose(c.p, caseQ, caseS); cases.setMatrixAt(i, caseM);
    }
    cases.instanceMatrix.needsUpdate = true; cases.visible = any;
  }

  // The prize of a 777 goes to the GPU a picture at a time while the reels turn: all at once it was a stutter as the machine opened.
  function warmUp(id, renderer) {
    const tpl = glbTemplate(id), todo = new Set(); if (!tpl || cache[id] || !renderer?.initTexture) return;
    (tpl.scene ?? tpl.group ?? tpl).traverse?.((o) => { for (const m of [o.material].flat()) if (m) for (const k in m) if (m[k]?.isTexture && m[k].image) todo.add(m[k]); });
    const L = [...todo], next = () => { const t = L.shift(); if (!t) return; renderer.initTexture(t); setTimeout(next, 45); }; setTimeout(next, 120);
  }
  const api = {
    scene, camera, equip, warmUp, foresee, melee: mel,
    /** fn(gun) → the skin id worn on it, or null. Call redress() after the choice changes. */
    skins(fn, on) { skinOf = fn; onSkin = on; dressUp(); }, redress: () => dressUp(), /** fn() → the feud 0..1 while a sword with a lotus is one of the two weapons carried, else -1 */ lotus(fn, kind) { bloom = fn; if (kind) charmOf = kind; }, /** fn() → whether the pair of the headsman waits in the other holster */ guest(fn) { guestOn = fn; }, get guests() { return guest; }, get moon() { return moon; }, /** The sword is on its way: at somebody, not at the hand. */ get flying() { return !!(cur?.fly && cur.fly.act); }, get flower() { return lotus; }, jolt: (k) => { if (st.living) jolt(k); },
    /** The eye of the world: what the flying sword is laid under (melee/flying.js). */
    set eye(cam) { mainEye = cam; const e = { p: cam.position, q: cam.quaternion, k: 1 }; mel.eye = () => { e.k = Math.tan(camera.fov * Math.PI / 360) / Math.tan(cam.fov * Math.PI / 360); return e; }; },
    /** Player framing: { gun, melee, dual: {x,y,z,fov}, bob }. */
    setPlace(o) { place.gun = vmPlace(o?.gun); place.melee = vmPlace(o?.melee); place.dual = vmPlace(o?.dual); place.bob = Number.isFinite(o?.bob) ? Math.max(0, Math.min(1.5, o.bob)) : 1; applyPlace(); },
    get kind() { return kindOf(); },
    get current() { return pendingId ?? curId; },
    /** A coat of the wardrobe on the sleeves, or null. */
    wear(c) { arms.wear(c); },
    hands(id) { arms.hands(id); },   // which hands he wears: a row of handFx.js, null his own
    /** The hand turns it over to look: key V. */
    get looking() { return st.insT > -1 && !st.insSkip; },
    inspect() { if (!cur || pendingId != null || st.insT > -1) return null; const show = !!(cur.glb && SHOW[curId] && !rel.on && st.firing <= 0); startInspect(curId, show); return show && cur.skin !== 'victoria.x' ? st.show : null; },      /* she needs no name written over her */   // → the gun whose name is to be written over the view (ui/inscription.js)
    /** New run: the first draw of each Blender weapon plays its inspect flourish again. */
    newRun() {
      stage.stop(); presence.hide();
      inspected.clear();
      if (cur?.glb && pendingId == null) startInspect(curId);
    },
    /** VIOLENCE begins: her Condemned tear loose (vmStage.js), every other VICTORIA gives one heavy jerk in the hands that hold her. */
    violence() { if (!cur || pendingId != null) return; st.vioT = st.t; if (st.living && stage.has(cur.skin, 'fly')) stage.loose(); else applyRecoilPulse(0.075, -0.10, 0.16); jolt(1.6); },
    scares(enabled, fx) { scaresOn = enabled; onScare = fx; },
    invitation() { if (curId === 'sayonara' && cur?.hands && pendingId == null && !rel.on && st.t - (st.inviteAt ?? -9) >= 0.7) { st.inviteAt = st.t; if (st.insT > -1) st.insSkip = true; } },
    shot(weapon, count = 0) {
      if (!cur || pendingId != null) return;
      if (weapon?.verdict) { const e = weapon.verdict.every, q = weapon.judge && (judged.stage >= 5 || judged.aloft > 0) ? Math.ceil(e / 2) : e; st.gem = Math.round((count % q || q) * e / q); }   // in VIOLENCE they fill twice as fast
      if (weapon?.judge && st.gem === weapon.verdict.every) st.verdictT = st.t;
      cur.soul?.land?.(); if (st.insT > -1) st.insSkip = true;     // firing skips the inspect flourish
      if (cur.flies && cur.tie.fly.flying) cur.tie.fly.rest(ctxOf(cur));      // it is fired from the hand: whoever hung in the air is in the palm in this very frame, the recoil covers it
      if (st.t - st.lastShot > 0.6) st.burst = 0;
      st.burst++; st.lastShot = st.t; if (st.living) jolt(1); st.wake = Math.min(st.wake ?? 0, 0.12);
      if (cur.kind === 'melee') return;   // blades animate from melee events (mel.strike)
      const dual = !!cur.hands;
      if (dual) st.hand = (st.hand + 1) % cur.muzzles.length; else st.hand = 0; (st.shotAt ??= [])[st.hand] = st.t;
      kick(dual ? st.hand : 0, weapon);
      if (cur.hammers?.[st.hand]) { hammerT[st.hand] = 1; drumTo[st.hand] += cur.drumStep ?? Math.PI / 3; }
      if (cur.arsenal) ars.shot(weapon);
      if (cur.pump) { st.pumpDelay = 0.11; }
      if (cur.bolts) { st.bolt = 1; st.boltRate = Math.max(6, (weapon?.rate ?? 8) * 1.25); ejectCase(); }
      if (cur.string) { st.reload = 1; st.reloadRate = Math.max(2, (weapon?.rate ?? 3) * 1.15); }
      if (cur.charge) { st.charge = 0; st.chargeRate = Math.max(0.8, (weapon?.rate ?? 1) * 1.1); }
      if (cur.rotor) { st.rotV = Math.min(34, st.rotV + 3.2); if (Math.random() < 0.5) ejectCase(); }
      if (cur.swingers) { st.pendV[0] -= 2.2 + Math.random(); st.pendV[1] += (Math.random() - 0.5) * 3; }
      st.heat = Math.min(1, st.heat + feel.heat); st.firing = 0.12;
      if (feel.flash) { st.flashF = 2; st.smokeT = 1; }
    },
    /** Longinus: charge 0..1, every frame while the trigger is held (0 = idle). */
    setCharge(k) { ars.setCharge(k); },
    /** Monstrance: beam heat 0..1; `firing` keeps the sun open. */
    setFocus(k, firing) { ars.setFocus(k, firing); },
    /** The hands start loading: T seconds, `from` rounds still in, M the full magazine. */
    reload(weapon, T, from, M) {
      if (!cur || pendingId != null) return; st.insSkip = st.insT > -1; st.wake = Math.min(st.wake ?? 0, 0.12); rel.start(cur, curId, T, from, M, st.living, weapon);
      if (st.living && cur.soul && cur.soul.S.flight >= 0) cur.soul.land?.(); if (cur.soul?.kind === 'pair') cur.soul.S.talkT = 1.5;   // the halves mutter while they are fed
    },
    /** She has broken loose and floats before the hands (vmStage.js). */ get loose() { return stage.flying; }, get stage() { return stage; }, get bones() { return arms._dbg.bones; }, get presence() { return presence; }, get env() { return hasDom ? envTex() : null; }, /** fn() → the skin of a VICTORIA that is carried but not held, or null (vmPresence.js) */ kept(fn) { kept = fn; },
    reloadStop() { rel.stop(); }, reloadDone() { rel.done(); }, reloadJam(t) { rel.jam(t); }, shellIn() {},
    swap() { if (cur && pendingId == null) { pendingId = curId; st.lower = 0; } },
    // world-space muzzle position for tracers: muzzle in vm-camera space mapped onto the main camera
    muzzleWorld(mainCam, out) {
      const mz = cur?.muzzles?.[st.hand] ?? cur?.group;
      if (!mz) return out.copy(mainCam.position);
      mz.getWorldPosition(tmp).sub(camera.position);   // vm camera space (the camera only ever shifts, never turns)
      // v0.11: the vm camera has its own FOV, so map by SCREEN position (not raw view coords): take the muzzle's
      // NDC under the vm camera and place a point at the same NDC / same depth under the main camera.
      const d = Math.max(0.05, -tmp.z);
      const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2), tm = Math.tan(THREE.MathUtils.degToRad(mainCam.fov) / 2);
      const nx = tmp.x / (d * tv * camera.aspect), ny = tmp.y / (d * tv);
      tmp.set(nx * d * tm * mainCam.aspect, ny * d * tm, -d);
      return out.copy(tmp).applyMatrix4(mainCam.matrixWorld);
    },
    update(dt, p, lookDX, lookDY, aspect) {
      if (camera.aspect !== aspect) { camera.aspect = aspect; applyPlace(); }
      if (!cur) return;
      dt = Math.min(dt, 0.05);
      st.t += dt;
      // swap: lower the old weapon, then swap meshes and raise the new one
      if (pendingId != null) {
        st.lower += dt / LOWER_T;
        if (st.lower >= 1) { const id = pendingId; pendingId = null; st.lower = 0; if (id !== curId) doEquip(id); else { st.swap = 1; resetFx(); awake(st.living); } }
      }
      st.swap = Math.max(0, st.swap - dt * RAISE_K);
      st.firing = Math.max(0, st.firing - dt);
      st.heat = Math.max(0, st.heat - dt * (st.firing > 0 ? 0.12 : 0.55));
      stepSprings(dt);
      // the turn of the head drags the weapon after it on a spring: the same at 60 and at 144 frames, and it settles instead of stopping
      const M = feel.mass ?? 1, per = Math.min(3, (1 / 60) / Math.max(1e-3, dt)), wS = 15 / Math.sqrt(M), tX = Math.max(-0.35, Math.min(0.35, -lookDX * 0.9 * per)), tY = Math.max(-0.35, Math.min(0.35, lookDY * 0.9 * per));
      for (let i = 0, n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; i < n; i++) { st.swayVX = (st.swayVX ?? 0) + ((tX - st.swayX) * wS * wS - 1.35 * wS * (st.swayVX ?? 0)) * h; st.swayX += st.swayVX * h; st.swayVY = (st.swayVY ?? 0) + ((tY - st.swayY) * wS * wS - 1.35 * wS * (st.swayVY ?? 0)) * h; st.swayY += st.swayVY * h; }
      st.rollV += (tX * 0.67 - st.rollV) * (1 - Math.exp(-dt * 6));
      st.bobK = (st.bobK ?? 0) + ((p.onGround ? Math.min(1, p.speedNow / 7.5) : 0) - (st.bobK ?? 0)) * (1 - Math.exp(-dt * 9)); const bobA = st.bobK * place.bob;   // a jump lets the steps die away, it does not cut them off
      st.airK += ((p.onGround ? 0 : 1) - st.airK) * (1 - Math.exp(-dt * 8));
      st.landK = (st.landK ?? 0) + ((p.landKick ?? 0) - (st.landK ?? 0)) * (1 - Math.exp(-dt * 28)); const land = st.landK, idle = 1 - bobA, step = Math.sin(p.bobT ?? 0) ** 2;   // step: the foot comes down round, not in a corner
      const g = cur.group;
      // draw: rise from below with a tilt and a small overshoot; holster: drop and tip away
      const lowerE = pendingId != null ? smooth(clamp01(st.lower)) : 0, rs = 1 - st.swap, raiseE = 1 - backOut(rs);
      const swapY = lowerE * 0.32 + raiseE * 0.34, swapP = lowerE * 0.6 + raiseE * 0.5;
      // idle breathing (slow figure) + figure-eight walk bob, heavier weapons move slower and lower
      const br = st.t * (1.6 / Math.sqrt(M)), bobT = p.bobT ?? 0, bk = bobA / Math.sqrt(M);
      g.position.set(
        cur.basePos.x + Math.cos(bobT) * 0.016 * bk + st.swayX * 0.05 + Math.sin(br * 0.5) * 0.003 * idle,
        cur.basePos.y + (step - 0.5) * 0.018 * bk + st.swayY * 0.04 - st.airK * 0.02 - land * 0.3 - swapY + Math.sin(br) * 0.0042 * idle,
        cur.basePos.z + Math.sin(bobT * 2) * 0.004 * bk);
      g.rotation.set(cur.baseRot.x - swapP - land * 0.6 + Math.sin(br + 0.7) * 0.008 * idle + st.airK * 0.03 + step * 0.012 * bk,
        cur.baseRot.y + st.swayX * 0.15 + Math.sin(br * 0.5 + 1) * 0.004 * idle,
        cur.baseRot.z + Math.cos(bobT) * 0.024 * bk + raiseE * 0.3 + lowerE * 0.22 + st.rollV * 0.05);

      // gentle idle sway (Blender guns: slow weight shift on top of the breathing)
      if (cur.glb) { g.rotation.z += Math.sin(br * 0.37) * 0.012 * idle; g.position.x += Math.sin(br * 0.29 + 1) * 0.004 * idle; g.rotation.y += Math.sin(br * 0.23) * 0.006 * idle; }
      // a Condemned weapon comes into the hands in a way of its own, does it again when it is looked at, and stirs when it is left alone (vmDraw.js)
      { const D = st.living ? drawOf() : null; if (D) {
        if (st.wake > 0) playDraw(D, st.wake0 - st.wake, st.wake0 - (st.wake = Math.max(0, st.wake - dt / D.T)), Math.min(1, st.wake / 0.12), g);
        const quiet = st.wake <= 0 && st.insT <= -1 && st.swap <= 0 && pendingId == null && st.t - (st.lastShot ?? -9) > 4; st.stir = quiet && !rel.on ? (st.stir ?? 0) + dt : 0; if (st.stir > STIR.every) { const k0 = (st.stir - dt - STIR.every) / STIR.T, k = (st.stir - STIR.every) / STIR.T; if (k >= 1) st.stir = -Math.random() * 6; else { OFF.p.set(0, 0, 0); OFF.r.set(0, 0, 0); STIR.f[curId]?.(k, OFF, st.t); g.position.add(OFF.p); g.rotation.x += OFF.r.x; g.rotation.y += OFF.r.y; g.rotation.z += OFF.r.z; if (k0 < STIR.beat && k >= STIR.beat) jolt(0.8); } }
      } }
      // inspect flourish
      let insK = -1, insW = 0, plainLook = false;
      if (st.insT > -1) {
        st.insT += dt;
        if (st.insSkip) st.insW -= dt * 9;
        const D = st.living && !(cur.soul && cur.soul.kind !== 'fam') ? drawOf() : null, T0 = st.living && rigOf(cur)?.look ? rigOf(cur).look : D ? (cur.soul ? 3.9 : D.T + 1.5) : cur.soul ? (cur.soul.kind === 'pair' ? 3.6 : 3) : INSPECT_T[curId] ?? 2.7, T = st.show ? SHOW[st.show].T : cur.flies ? SHOW[curId].T : T0;
        if (st.insW <= 0 || st.insT >= T) { st.insT = -1; st.insW = 0; }
        else if (st.insT > 0) { insK = st.insT / T; insW = st.insW; }
      }
      const showT = st.show && insK >= 0 ? st.insT : -1, posed = showT >= 0 && !(cur.soul && cur.soul.kind !== 'fam'); ENGRAVE.show = showT >= 0 && !st.insSkip ? waking(st.show, showT) : 0;
      if (posed && !cur.hands) { if (st.show === curId) poseOne(curId, showT, g, insW); }
      else if (insK >= 0 && !cur.hands) {     // Victoria: tilt the left flank to the eye, rack the bolt, tap the mag
        const own = st.living && !(cur.soul && cur.soul.kind !== 'fam') && !rigOf(cur)?.look && drawOf(); if (own) { const T = cur.soul ? 3.9 : own.T + 1.5, k0 = ((insK * T - dt) - 0.75) / own.T, k = (insK * T - 0.75) / own.T; if (k > 0 && k < 1) playDraw(own, Math.max(0.001, k0), k, 0.75 * insW * smooth(clamp01(k / 0.12)), g); }   // turned to the eye, it does its piece
        const plain = plainLook = !own && !(st.living && rigOf(cur)?.look) && cur.kind !== 'melee', tilt = smooth(clamp01(insK / 0.22)) * (1 - smooth(clamp01((insK - 0.74) / 0.26))) * insW;
        if (cur.kind === 'melee' && st.living) { g.position.x += 0.10 * tilt; g.position.y -= 0.13 * tilt; g.rotation.z -= 0.16 * tilt; }   // held aside: the arm must not hide what comes out of the blade
        else if (plain) {   // one flank, then over the back to the other, weighed in the hand on the way; the spring carries it past and home
          const back = smooth(clamp01((insK - 0.40) / 0.20)), l = tilt * (1 - back), q = tilt * back, over = Math.sin(Math.PI * clamp01((insK - 0.40) / 0.22)) * insW, seen = Math.sin(st.t * 1.7) * 0.03 * tilt;
          LOOK[0] = -0.12 * l - 0.02 * q; LOOK[1] = 0.07 * l + 0.055 * q + 0.018 * over; LOOK[2] = 0.06 * l + 0.03 * q; LOOK[3] = 0.14 * l + 0.16 * q + 0.10 * over; LOOK[4] = 0.62 * l - 0.40 * q + seen; LOOK[5] = 0.5 * l - 0.42 * q;
        } else { g.rotation.y += 0.62 * tilt; g.rotation.z += 0.5 * tilt; g.rotation.x += 0.14 * tilt; g.position.x -= 0.12 * tilt; g.position.y += 0.07 * tilt; g.position.z += 0.06 * tilt; }
        const tap = Math.max(0, Math.sin(clamp01((insK - 0.6) / 0.12) * Math.PI)) * insW;
        g.position.y += tap * 0.012; g.rotation.x -= tap * 0.05;
        if (cur.glb?.mag) cur.glb.mag.position.y = cur.glb.magY - Math.max(0, Math.sin(clamp01((insK - 0.56) / 0.08) * Math.PI)) * 0.006 * insW;
      }
      if (!plainLook) LOOK.fill(0); { let e = 0; const w = 15 / Math.sqrt(M); for (let i = 0; i < 6; i++) { for (let j = 0, n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; j < n; j++) { LOOKV[i] += ((LOOK[i] - LOOKB[i]) * w * w - 1.3 * w * LOOKV[i]) * h; LOOKB[i] += LOOKV[i] * h; } e += Math.abs(LOOKB[i]); } if (e > 1e-4) { g.position.x += LOOKB[0]; g.position.y += LOOKB[1]; g.position.z += LOOKB[2]; g.rotation.x += LOOKB[3]; g.rotation.y += LOOKB[4]; g.rotation.z += LOOKB[5]; } }
      arms.ichor = cur.fly ? cur.fly.glow : 0.22; if (cur.kind === 'melee') { mel.update(cur, g, dt, p, st.swap);
        if (cur.fly && cur.armSockets) {   // what the hands say, and the second one when it is called
          const F = cur.fly, L = cur.armSockets.L; cur.armSockets.R.userData.sign = F.sign; for (const k in cur.armSockets) { const u = cur.armSockets[k]?.userData; if (u) { u.alive = 1 + 2.4 * F.wave; u.clock = F.ripple + (k === 'L' ? 1.7 : 0); } } cur.offHand.position.copy(F.off.p); cur.offHand.quaternion.copy(F.off.q); if (L) { L.userData.sign = F.off.sign; L.userData.show = F.off.k > 0.02; }
        } }
      else {
        if (cur.hands) {     // dual: each hand kicks on its own spring set
          if (!cur.flies) resetPairGrip(cur); // every animation starts at the calibrated grip, even after an interrupted spin
          for (let h = 0; h < cur.hands.length; h++) {
            const hd = cur.hands[h]; hd.position.copy(cur.handPos[h]); hd.position.x += Math.sign(cur.handPos[h].x) * spread; hd.rotation.copy(cur.handRot[h]);
            applyRecoil(hd, h);
            const inviteAge = st.t - (st.inviteAt ?? -9);
            if (curId === 'sayonara' && inviteAge >= 0 && inviteAge < 0.65 && !rel.on && st.firing <= 0 && pendingId == null && st.swap <= 0 && (insK < 0 || st.insSkip)) {
              const k = Math.sin(Math.PI * inviteAge / 0.65) ** 2, side = Math.sign(cur.handPos[h].x);
              hd.position.y += 0.018 * k; hd.position.x += side * 0.014 * k; hd.rotation.z += side * 0.16 * k; hd.rotation.x += 0.14 * k;
            }
            hd.position.y += Math.sin(br + h * 1.9) * 0.002 * idle;   // hands breathe out of phase
            const wh = cur.whirl?.[h], sock = cur.armSockets?.[cur.handPos[h].x > 0 ? 'R' : 'L'];
            if (cur.flies) { /* the score plays it (vmFlight.js) */ }
            else if (cur.soul && insK >= 0 && !rel.on && !st.insSkip) {   // the halves have torn loose: the pistols sag apart, strain on the threads, and kick when the heads come home
              const j = smooth(clamp01(insK / 0.12)) * (1 - smooth(clamp01((insK - 0.80) / 0.16))) * Math.min(1, insW), sd = Math.sign(cur.handPos[h].x), q = st.join ?? 0, home = Math.exp(-(((insK - 0.985) / 0.02) ** 2));
              hd.position.x += sd * j * (0.035 + 0.02 * q); hd.position.y -= j * (0.045 + 0.02 * q) - 0.012 * home; hd.position.z += 0.03 * j + 0.02 * home; hd.rotation.y -= sd * 0.22 * j; hd.rotation.x += 0.20 * j + 0.16 * home + 0.006 * q * Math.sin(st.t * 47 + h * 2); hd.rotation.z -= sd * 0.30 * j;
            } else if (posed && !rel.on && !st.insSkip) {
              const sd = Math.sign(cur.handPos[h].x); posePair(curId, showT, hd, sd, insW);
              if (wh) { const S = spinPair(curId, showT, sd, SPIN), a = insW > 0.6 ? S.a : 0, c = Math.cos(a), s = Math.sin(a), y = wh.p0.y - wh.c.y, z = wh.p0.z - wh.c.z; hd.position.y += 0.020 * S.lift * insW; wh.o.rotation.x = a; wh.o.position.set(wh.p0.x - wh.out * 0.045 * S.open, wh.c.y + y * c - z * s, wh.c.z + y * s + z * c); if (sock) { sock.userData.open = S.open; sock.userData.spin = true; } }
            }
            else if (insK >= 0 && !rel.on && !st.insSkip) {   // SAYONARA: gunslinger's whirl round the trigger finger, one hand after the other; the fist opens and catches
              const kk = clamp01((insK - h * 0.13) / 0.8), e = kk < 0.5 ? 4 * kk ** 3 : 1 - (-2 * kk + 2) ** 3 / 2, lift = Math.sin(Math.PI * kk) * insW, op = smooth(clamp01((kk - 0.1) / 0.14)) * (1 - smooth(clamp01((kk - 0.78) / 0.16))) * insW;
              hd.position.y += lift * 0.07; hd.position.z += lift * 0.02; hd.rotation.z += lift * 0.3 * (hd.position.x > 0 ? 1 : -1); hd.rotation.x += lift * 0.12;
              if (wh) { const a = -Math.PI * 2 * e * insW, c = Math.cos(a), s = Math.sin(a), y = wh.p0.y - wh.c.y, z = wh.p0.z - wh.c.z; wh.o.rotation.x = a; wh.o.position.set(wh.p0.x - wh.out * 0.045 * op, wh.c.y + y * c - z * s, wh.c.z + y * s + z * c); }
              if (sock) { sock.userData.open = op; sock.userData.spin = true; }
            }
          }
        } else {
          applyRecoil(g, 0);
        }
        // revolver hammer (falls on the shot, re-cocks) + cylinder index
        if (cur.hammers) for (let h = 0; h < cur.hammers.length; h++) {
          hammerT[h] = Math.max(0, hammerT[h] - dt * 5.5);
          cur.hammers[h].rotation.x = -0.75 * smooth(clamp01(hammerT[h] / 0.55));
          if (hammerT[h] < 0.6) drumA[h] += (drumTo[h] - drumA[h]) * Math.min(1, dt * 22);
          if (drumA[h] > 64 * Math.PI) { drumA[h] -= 64 * Math.PI; drumTo[h] -= 64 * Math.PI; }
          cur.drums[h].rotation.z = drumA[h];
        }
        // bolt / charging handle: snaps back, rides forward
        if (cur.bolts) {
          st.bolt = Math.max(0, st.bolt - dt * st.boltRate);
          const b = st.bolt, k = b > 0.7 ? (1 - b) / 0.3 : b / 0.7;   // 0 -> 1 fast, 1 -> 0 slower
          let rack = 0;
          if (insK >= 0 && cur.glb && !posed) rack = (insK < 0.32 ? 0 : insK < 0.42 ? smooth((insK - 0.32) / 0.1) : insK < 0.5 ? 1 : Math.max(0, 1 - (insK - 0.5) / 0.03)) * insW;
          for (let i = 0; i < cur.bolts.length; i++) cur.bolts[i].position.z = cur.boltZ[i] + (cur.boltTravel ?? 0.03) * Math.max(smooth(clamp01(k)), rack);
        }
        // shotgun pump: slide back and forward after each shot (+ a small tilt of the whole gun), shell out at the back stroke
        if (cur.pump) {
          if (st.pumpDelay > 0) { st.pumpDelay -= dt; if (st.pumpDelay <= 0) { st.pump = 0; st.ejectDelay = 0.12; } }
          if (st.ejectDelay > 0) { st.ejectDelay -= dt; if (st.ejectDelay <= 0) ejectCase(); }
          if (st.pump >= 0) {
            st.pump += dt / 0.34;
            if (st.pump >= 1) st.pump = -1;
          }
          const s = st.pump >= 0 ? Math.sin(Math.PI * st.pump) : 0;
          cur.pump.position.z = s * 0.07; g.rotation.z += s * 0.16; g.rotation.x += s * 0.05; g.position.y -= s * 0.014;
        }
        // crossbow: string snaps straight on release, quarrel flies, crank winds the next one in
        if (cur.string) {
          st.reload = Math.max(0, st.reload - dt * st.reloadRate);
          const r = st.reload, snap = r > 0.85 ? (1 - r) / 0.15 : r > 0.3 ? 1 : r / 0.3;   // 0 drawn -> 1 slack
          cur.string.scale.z = 1 - 0.92 * smooth(clamp01(snap));
          const q = cur.quarrel, gone = r > 0.4;
          q.visible = !gone;
          q.position.z = cur.quarrelZ + (r > 0 && !gone ? (r / 0.4) * 0.12 : 0);   // slides in from the back
          if (cur.spinners) for (const sp of cur.spinners) sp.rotation.x -= dt * (r > 0 ? 22 : 0);
        }
        // charging crystal (Runebreaker): dims on the shot, swells back as the next shell charges
        if (cur.chargeMats) {
          st.charge = Math.min(1, st.charge + dt * st.chargeRate);
          const c = st.charge, pulse = c >= 1 ? 0.85 + 0.15 * Math.sin(st.t * 6) : 0.25 + c * 0.6;
          for (const m of cur.chargeMats) m.color.setScalar(pulse);
          cur.charge.scale.setScalar(0.7 + 0.3 * c + (c >= 1 ? 0.04 * Math.sin(st.t * 6) : 0));
          cur.charge.rotation.z += dt * (0.5 + 3 * c);
        }
        // Requiem rotor: spins up with every shot, coasts down
        if (cur.rotor) {
          st.rotV = Math.max(0, st.rotV - dt * (st.firing > 0 ? 4 : 14));
          cur.rotor.rotation.z += st.rotV * dt;
        }
        // hanging censer: damped pendulum, kicked by shots and dragged by the gun's own motion
        if (cur.swingers) {
          for (let i = 0; i < 2; i++) {
            const drive = i === 0 ? -st.swayY * 3 - rp[0][2] * 6 : st.swayX * 4;
            st.pendV[i] += (-28 * st.pend[i] - 2.2 * st.pendV[i] + drive) * dt;
            st.pend[i] += st.pendV[i] * dt;
          }
          for (const sw of cur.swingers) { sw.rotation.x = st.pend[0] * 0.6; sw.rotation.z = st.pend[1] * 0.5; if (!cur.hands) sw.rotation.y += dt * 0.6; }
        }
        // barrel heat / nozzle glow
        if (cur.heat) {
          const hk = st.heat, rgb = HEAT_COL[curId] ?? HEAT_COL.smg;
          if (hk > 0.02) {
            const k2 = hk * hk;
            heatCol.setRGB(rgb[0] * (0.25 + hk * 1.2), rgb[1] * (0.1 + k2 * 1.1), rgb[2] * (0.05 + k2 * k2 * 2.5));
            heatCol.multiplyScalar(0.9 * hk * (0.92 + Math.random() * 0.08));
            heatMat.color.copy(heatCol); cur.heat.visible = true;
          } else cur.heat.visible = false;
        }
        // Victoria's crown: a ruby lights with every round; at the eighth, VERDICT, all of them blaze and go out
        if (cur.gems?.length) for (let i = 0; i < cur.gems.length; i++) {
          const u = cur.gems[i].userData, all = st.gem >= cur.gems.length, on = i < (st.gem ?? 0) ? 1 : 0; if (!u.mat) continue;
          u.k += ((all ? 6 : on ? 2.2 : 0.18) - u.k) * Math.min(1, dt * (all || on ? 30 : 5)); u.mat.emissiveIntensity = u.k;
        }
        if (st.gem >= (cur.gems?.length || 99) && st.t - st.lastShot > 0.1) { st.gem = 0; st.verdictT = st.lastShot; }
        if (cur.eyes) { cur.group.updateMatrixWorld(); cur.eyes.update(st.t, dt, { look: camera.getWorldPosition(eyeLook), shot: st.t - (st.lastShot ?? -9), acc: 0.5 + 0.5 * Math.min(1, judged.n / JUDGE.full), curse: st.living ? judged.stage : 0, hunger: judged.hunger, rubies: st.gem ?? 0, verdict: st.t - (st.verdictT ?? -99) }); }
        // pilot light: constant flicker, brighter and longer while the stream runs
        if (cur.pilot) {
          const fl = 0.78 + 0.14 * Math.sin(st.t * 31) + 0.1 * Math.sin(st.t * 57 + 1.3) + Math.random() * 0.12, on = st.firing > 0 ? 1 : 0;
          cur.pilotMat.color.setScalar(fl * (1 + on * 0.6));
          cur.pilot.scale.set(0.9 + fl * 0.15, 0.9 + fl * 0.15, 0.8 + fl * 0.35 + on * 0.5);
          if (on) { g.position.x += (Math.random() - 0.5) * 0.002; g.position.y += (Math.random() - 0.5) * 0.002; }   // stream rumble
        }
      }
      if (insK < 0) st.join = 0; 
      tickBlood(dt); tickSkins(dt); tickEngrave(dt);
      { const d = st.t - (st.vioT ?? -9); if (d < 0.7 && !stage.flying) { const k = Math.exp(-7 * d) * Math.sin(17 * d); g.position.y -= 0.030 * k; g.position.z += 0.022 * k; g.rotation.x += 0.10 * k; g.rotation.z -= 0.13 * Math.exp(-6 * d) * Math.sin(23 * d); } }   // the jerk: down and back, a wrench to the side, gone within half a second
      ars.update(cur, g, dt, st, applyRecoilPulse);
      rel.update(cur, g, dt, st.t, RFX);
      ON.rage = st.living && pendingId == null ? judged.rage : 0; ON.look = showT >= 0 && !st.insSkip && pendingId == null ? showT : -1; ON.load = rel.on && st.living ? rel.at : -1; ON.T = rel.T; ON.shot = st.t - (st.lastShot ?? -9); ON.wake = st.wake > 0 && pendingId == null ? st.wake0 - st.wake : -1; if (ON.wake >= 0) ON.wake = Math.min(1, ON.wake); ON.drawT = DRAWN; ON.judged = judged; ON.verdict = st.t - (st.verdictT ?? -99); ON.low = swapY; ON.curse = judged.stage; ON.hunger = judged.hunger; ON.aloft = judged.aloft; if (ON.aloft > 0 && st.insT > -1) st.insSkip = true; ON.piece = rel.piece; stage.update(cur, g, dt, stage.has(cur.skin, 'look') ? cur.skin : curId, ON);
      if (cur.soul) tickSoul(dt); if (cur.tie) tickTie(dt);
      { const rig = st.living ? rigOf(cur) : null; if (rig) { RIG.n = Math.min(1, judged.n / JUDGE.full) * 30; RIG.hunger = judged.hunger; RIG.curse = judged.stage; RIG.shot = st.t - (st.lastShot ?? -9); RIG.verdict = st.t - (st.verdictT ?? -99); RIG.petals = st.gem ?? 0; RIG.wake = st.wake > 0 ? st.wake0 - st.wake : -1; RIG.stage = stage.live ? stage.X : null; RIG.look = insK >= 0 && insW > 0.5 && !(posed && stage.has(cur.skin, 'look')) ? insK : -1; RIG.carry = rel.clasped(CARRY) ?? stage.carry(CARRY); RIG.load = judged.load; RIG.rl = rel.at; rig.drive(dt, RIG); } }   // a gun that is alive itself (vmSeraph.js)
      if (cur.blooms && !cur.skin) {
        const t = st.t, age = t - (st.inviteAt ?? -9), cast = age >= 0 && age < .8 ? Math.sin(Math.PI * age / .8) : 0;
        const look = posed && !st.insSkip && !rel.on ? smooth(clamp01((showT-.6)/.5))*(1-smooth(clamp01((showT-3.75)/.7))) : 0;
        if (st.lilyScare && !scaresOn()) st.lilyScare = false;
        if (st.lilyScare && look > .1 && showT >= 2.48 && showT <= 2.76 && !st.insSkip && pendingId == null && st.firing <= 0) { st.lilyScare=false; lastScare=t; st.lilySting=t; onScare(); }
        const stingAge=t-(st.lilySting??-9), sting=scaresOn() && !st.insSkip && !rel.on && stingAge>=0 && stingAge<.48 ? Math.sin(Math.PI*clamp01(stingAge/.48)) : 0;
        const curl=st.lilyScare && !st.insSkip && !rel.on ? smooth(clamp01((showT-2.18)/.23)) : 0;
        const load=rel.on ? Math.sin(Math.PI*clamp01(rel.at)) : curl;
        for (const bloom of cur.blooms) bloom.update(dt,t,judged.petals,cast,load,look,sting);
      }
      if (cur.seals && !cur.skin) for (const seal of cur.seals) seal?.update(judged.petals, dt);
      if (cur.glb) {
        cur.glb.set.update(st.t, st.heat);
        const tr = cur.glb.triggers;
        for (let h = 0; h < tr.length; h++) if (tr[h]) tr[h].rotation.x = -0.42 * (cur.hands ? smooth(clamp01(hammerT[h] * 1.6)) : smooth(clamp01(st.firing / 0.08)));
      }
      if (cur.kind !== 'melee') {     // trigger finger
        const pull = smooth(clamp01(st.firing / 0.12)), left = cur.hands && st.hand !== (cur.hands[0].position.x > cur.hands[1].position.x ? 0 : 1);
        arms.squeeze.R = left ? 0 : pull; arms.squeeze.L = left ? pull : 0;
      } else arms.squeeze.R = arms.squeeze.L = 0;
      arms.update(dt); stage.after(cur, dt); tickMoon(dt); tickGuest(dt); BY.calm = st.t - (st.lastShot ?? -9) > 1.4 && !rel.on && !mel.busy && pendingId == null; BY.looked = st.insT >= 0 || !!mainEye && mainEye.getWorldDirection(eyeDir).y < -0.52; presence.update(dt, kept(), BY);
      updateCases(dt);
      // smoke wisps after a burst (or a few heavy shots): emit for a while from the muzzle(s), drift up and curl
      if (st.burst >= 3 && st.t - st.lastShot > 0.14 && feel.flash) { st.wispT = 1.3; st.burst = 0; }
      if (st.wispT > 0 && cur.muzzles?.length) {
        st.wispT -= dt; st.wispE -= dt;
        if (st.wispE <= 0) {
          st.wispE = 0.055;
          g.updateMatrixWorld(true);
          const n = cur.muzzles.length;
          for (let m = 0; m < n; m++) {
            const w = wv[wispIdx], o = wispIdx * 3; wispIdx = (wispIdx + 1) % NWISP;
            cur.muzzles[m].getWorldPosition(tmp);
            wispPos[o] = tmp.x; wispPos[o + 1] = tmp.y; wispPos[o + 2] = tmp.z;
            w.age = 0; w.life = 1.0 + Math.random() * 0.5; w.ph = Math.random() * 6.28;
            w.vx = (Math.random() - 0.5) * 0.02; w.vy = 0.05 + Math.random() * 0.04; w.vz = -0.01 - Math.random() * 0.02;
          }
        }
      }
      let anyW = false;
      for (let i = 0; i < NWISP; i++) {
        const w = wv[i], o = i * 3;
        if (w.age >= w.life) { wispA[i] = 0; continue; }
        w.age += dt; anyW = true;
        const a = w.age / w.life;
        wispPos[o] += (w.vx + Math.sin(w.age * 5 + w.ph) * 0.025) * dt; wispPos[o + 1] += w.vy * dt; wispPos[o + 2] += w.vz * dt;
        wispS[i] = 0.012 + a * 0.05; wispA[i] = Math.sin(Math.PI * a) * 0.2 * (1 - a * 0.4);
      }
      wisps.visible = anyW;
      if (anyW) { wispGeo.attributes.position.needsUpdate = true; wispGeo.attributes.aA.needsUpdate = true; wispGeo.attributes.aS.needsUpdate = true; }

      // muzzle flash: frame 1 full (tongue + burst), frame 2 shrunk, then gone; smoke lingers
      const mz = cur.muzzles?.[st.hand];
      if (st.flashF > 0 && mz) {
        g.updateMatrixWorld(true);
        mz.getWorldPosition(tmp); tmpB.set(0, 0, -0.1); mz.localToWorld(tmpB);
        // barrel direction projected to the view plane -> sprite rotation (sprites rotate in view space)
        const ax = tmp.x / -tmp.z, ay = tmp.y / -tmp.z, bx = tmpB.x / -tmpB.z, by = tmpB.y / -tmpB.z;
        const big = st.flashF === 2, sz = feel.size * (big ? 0.9 + Math.random() * 0.25 : 0.55);
        flashMat.rotation = Math.atan2(by - ay, bx - ax) + (Math.random() - 0.5) * 0.3;
        flash.scale.set(sz * feel.stretch, sz * (0.85 + Math.random() * 0.3), 1);
        flash.position.copy(tmp);
        dusk(flashCol.setHex(feel.flash), big ? 0.3 : 0.18); flashMat.color.copy(flashCol);
        flash.visible = true;
        const bs = sz * (big ? 0.62 : 0.4);
        burst.scale.set(bs, bs, 1); burstMat.rotation = Math.random() * 6.28;
        burst.position.copy(tmpB).sub(tmp).multiplyScalar(0.15).add(tmp);
        dusk(burstMat.color.setHex(feel.burst ?? feel.flash), big ? 0.24 : 0.14);
        burst.visible = true;
        smoke.position.copy(tmp);
        flashLight.color.setHex(feel.flash); flashLight.intensity = big ? feel.light * 0.4 : 0; flashLight.position.copy(tmp).multiplyScalar(0.92);
        st.flashF--;
      } else { flash.visible = false; burst.visible = false; flashLight.intensity = 0; }
      if (st.smokeT > 0) {
        st.smokeT = Math.max(0, st.smokeT - dt * 1.8);
        const k = 1 - st.smokeT;
        smoke.position.y += dt * 0.05; smoke.position.z -= dt * 0.04;
        const s = Math.min(0.2, feel.size || 0.2) * (0.5 + k * 1.1);
        smoke.scale.set(s, s, 1); smokeMat.rotation += dt * 0.6;
        smokeMat.opacity = Math.sin(Math.PI * Math.min(1, k * 1.4)) * 0.22;
        smoke.visible = smokeMat.opacity > 0.01;
      } else smoke.visible = false;
    },
  };
  if (hasDom) window.__VM = { api, st, arms, get cur() { return cur; } };   // debug / screenshot tools
  return api;
}
