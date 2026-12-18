import * as THREE from 'three';
import { makeEvents } from './core/events.js';
import { makeFsm, S } from './core/fsm.js';
import { makeLoop } from './core/loop.js';
import { makeInput } from './input/input.js';
import { buildArena } from './world/arena.js';
import { buildLighting } from './world/lighting.js';

const VERSION = '0.0.1-skeleton';
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(80, innerWidth / innerHeight, 0.05, 400);
camera.position.set(0, 1.65, 20);
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

const events = makeEvents();
const fsm = makeFsm(events);
const input = makeInput(renderer.domElement);
const world = { ...buildArena(scene), ...buildLighting(scene) };

// Title screen (Stage 6 will replace with full menus)
const ui = document.getElementById('ui');
ui.innerHTML = `<div class="screen" id="title" style="background:radial-gradient(#0000,#000c)">
  <div style="font-size:72px;letter-spacing:.3em;font-weight:200">SaYo</div>
  <div style="opacity:.7;margin-top:12px">Press any button</div>
  <div style="opacity:.35;margin-top:40px;font-size:12px">${VERSION}</div></div>`;
events.on('state', ({ next }) => { document.getElementById('title').style.display = next === S.TITLE ? 'flex' : 'none'; });

let t = 0;
const loop = makeLoop({
  update(dt, wdt) {
    input.poll(dt);
    if (fsm.state === S.TITLE && input.state.anyPressed) fsm.go(S.PLAYING);
    if (fsm.simulating) t += wdt;
  },
  render() {
    camera.position.x = Math.sin(t * 0.2) * 20; camera.position.z = Math.cos(t * 0.2) * 20;
    camera.lookAt(0, 4, 0);
    renderer.render(scene, camera);
  },
});
loop.start();

// Debug/test hook (used by tests/smoke.mjs)
window.__SAYO = { VERSION, fsm, input, loop, scene, camera, renderer, get t() { return t; } };
