import * as THREE from 'three';
import { makeEvents } from './core/events.js';
import { makeFsm, S } from './core/fsm.js';
import { makeLoop } from './core/loop.js';
import { makeInput, PAD } from './input/input.js';
import { buildArena } from './world/arena.js';
import { buildLighting } from './world/lighting.js';
import { makePlayer, updatePlayer } from './player/controller.js';
import { makeCameraRig } from './player/camera.js';
import { makeMenus } from './ui/menus.js';
import { makeHud } from './ui/hud.js';
import { PLAYER } from './data/balance.js';

const VERSION = '0.1.1 — stage 1';
const PAD_BLOCKED = 'GAMEPAD BLOCKED BY THIS VIEWER — DOWNLOAD THE FILE AND OPEN IT IN CHROME / EDGE';

// ---------- settings (persisted)
const SETTINGS_KEY = 'sayo.settings.v1';
const settings = Object.assign({ inputMode: null, sensitivity: 1, fov: 80, damageNumbers: true, invertY: false }, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'));
const saveSettings = () => localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));

// ---------- renderer / scene
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.25;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(settings.fov, innerWidth / innerHeight, 0.05, 300);
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

const events = makeEvents();
const fsm = makeFsm(events);
const input = makeInput(renderer.domElement);
const arena = buildArena(scene);
const lighting = buildLighting(scene, arena.torchSpots);
const rig = makeCameraRig(camera); rig.baseFov = settings.fov;
let player = makePlayer(arena.spawnPoint);
const stats = {};
const applySettings = () => {
  input.state.sensitivity = settings.sensitivity; rig.baseFov = settings.fov;
  if (settings.inputMode) input.state.mode = settings.inputMode;
};
applySettings();

// ---------- UI
const ui = document.getElementById('ui');
const hud = makeHud(ui);
const menus = makeMenus(ui);
let settingsReturn = S.TITLE, titleReady = false;
const lockPointer = () => { if (input.state.mode === 'kbm' && document.pointerLockElement !== renderer.domElement) renderer.domElement.requestPointerLock?.()?.catch?.(() => {}); };

const titleMenu = menus.define('title', {
  title: '<h1>SaYo</h1>', sub: 'PRESS ANY BUTTON', ver: VERSION, hint: '',
  items: [
    { label: 'Begin the Vigil', action: () => startRun() },
    { label: 'Settings', action: () => { settingsReturn = S.TITLE; fsm.go(S.SETTINGS); } },
    { label: 'Run History', disabled: true },
  ],
});
menus.define('pause', {
  title: 'PAUSED', onBack: () => resume(),
  items: [
    { label: 'Resume', action: () => resume() },
    { label: 'Settings', action: () => { settingsReturn = S.PAUSE; fsm.go(S.SETTINGS); } },
    { label: 'Abandon Run', action: () => fsm.go(S.TITLE) },
  ],
});
menus.define('settings', {
  title: 'SETTINGS', onBack: () => fsm.go(settingsReturn), hint: '◂ ▸ — change · ○ / Esc — back',
  items: [
    { label: 'Controls', values: ['gamepad', 'kbm'], get: () => input.state.mode, set: (v) => { settings.inputMode = v; applySettings(); saveSettings(); }, format: (v) => (v === 'gamepad' ? 'Gamepad' : 'Keyboard + Mouse') },
    { label: 'Look Sensitivity', values: [0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.35, 1.5, 1.75, 2], get: () => settings.sensitivity, set: (v) => { settings.sensitivity = v; applySettings(); saveSettings(); }, format: (v) => v.toFixed(2) },
    { label: 'Field of View', values: [70, 75, 80, 85, 90, 95, 100, 105, 110], get: () => settings.fov, set: (v) => { settings.fov = v; applySettings(); saveSettings(); } },
    { label: 'Invert Y', values: [false, true], get: () => settings.invertY, set: (v) => { settings.invertY = v; saveSettings(); }, format: (v) => (v ? 'On' : 'Off') },
    { label: 'Damage Numbers', values: [true, false], get: () => settings.damageNumbers, set: (v) => { settings.damageNumbers = v; saveSettings(); }, format: (v) => (v ? 'On' : 'Off') },
    { label: 'Back', action: () => fsm.go(settingsReturn) },
  ],
});

events.on('state', ({ prev, next }) => {
  hud.show(next === S.PLAYING);
  if (next === S.TITLE) { titleReady = false; titleMenu.sub = 'PRESS ANY BUTTON'; menus.open('title'); document.exitPointerLock?.(); }
  else if (next === S.PAUSE) { menus.open('pause'); document.exitPointerLock?.(); }
  else if (next === S.SETTINGS) menus.open('settings');
  else if (next === S.PLAYING) { menus.close(); lockPointer(); }
  if (prev === S.SETTINGS && next === S.PAUSE) document.exitPointerLock?.();
});
menus.open('title');

function startRun() {
  player = makePlayer(arena.spawnPoint); rig.reset();
  for (const k in stats) delete stats[k];
  simTime = 0; loop.worldScale = 1;
  fsm.go(S.PLAYING);
}
function resume() { fsm.go(S.PLAYING); }

document.addEventListener('pointerlockchange', () => {
  if (fsm.state === S.PLAYING && input.state.mode === 'kbm' && !document.pointerLockElement) fsm.go(S.PAUSE);
});
addEventListener('keydown', (e) => { if (e.code === 'F3') { e.preventDefault(); hud.toggleDebug(); } });
let shareWas = false;

// ---------- main loop
let simTime = 0;
const loop = makeLoop({
  update(dt, wdt) {
    input.poll(dt);
    const inp = input.state, pad = input.getPad();
    const share = !!pad?.buttons[PAD.SHARE]?.pressed; if (share && !shareWas) hud.toggleDebug(); shareWas = share;

    if (fsm.state === S.TITLE && !titleReady) {
      if (input.state.padBlocked && titleMenu.sub !== PAD_BLOCKED) { titleMenu.sub = PAD_BLOCKED; menus.open('title'); }
      if (inp.anyPressed) {
        // First device used picks the default control mode (only if the player never chose one in Settings)
        if (!settings.inputMode) { inp.mode = pad && pad.buttons.some((b) => b.pressed) ? 'gamepad' : 'kbm'; }
        titleReady = true; titleMenu.sub = input.state.padBlocked ? PAD_BLOCKED : '';
        menus.open('title');
      }
      inp.anyPressed = false; return;
    }
    if (menus.active) { menus.update(inp, !!pad?.buttons[PAD.CROSS]?.pressed); return; }

    if (fsm.simulating) {
      if (inp.pause) { fsm.go(S.PAUSE); return; }
      if (settings.invertY) inp.look[1] = -inp.look[1];
      updatePlayer(player, inp, arena.world, dt, stats);   // player always at real time (Sandevistan slows only the world)
      simTime += wdt;
    }
  },
  render(dt) {
    if (fsm.state !== S.TITLE || titleReady) rig.update(player, dt);
    else { const a = performance.now() / 9000; camera.position.set(Math.sin(a) * 30, 9, Math.cos(a) * 30); camera.lookAt(0, 6, 0); }
    lighting.update(dt, camera.position.x, camera.position.z);
    hud.update(player, PLAYER.dash.cd, () => {
      const i = renderer.info.render;
      return `FPS ${loop.fps.toFixed(0)}  calls ${i.calls}  tris ${(i.triangles / 1000).toFixed(1)}k\npos ${player.x.toFixed(1)} ${player.y.toFixed(2)} ${player.z.toFixed(1)}  ground ${player.onGround}\nspeed ${player.speedNow.toFixed(1)}  mode ${input.state.mode}  pad ${input.state.padConnected ? 'yes' : 'no'}`;
    });
    renderer.render(scene, camera);
  },
});
loop.start();

// Debug/test hook (tests/smoke.mjs)
window.__SAYO = { VERSION, fsm, input, loop, scene, camera, renderer, arena, stats, menus, get player() { return player; }, get t() { return simTime; }, startRun };
