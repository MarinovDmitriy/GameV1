// The Ossuary Wyrm in its real AI and renderer, filmed from outside (tools/preview-wyrm.mjs).
import * as THREE from 'three';
import { makeWyrm } from '../src/enemies/wyrm.js';
import { makeFx } from '../src/combat/fx.js';
import { spawnBoss, tickBoss } from '../src/enemies/bossAI.js';
import { makeHazards, tickHazards } from '../src/enemies/hazards.js';
import { makeMobs } from '../src/enemies/mobs.js';
import { makeWorld } from '../src/world/collision.js';
import { makeRng } from '../src/core/rng.js';
import { makeRun } from '../src/progression/run.js';
const W = 640, H = 360, R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
R.setSize(W, H); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.3; document.body.appendChild(R.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x24212c); scene.add(new THREE.HemisphereLight(0xa8a0c8, 0x3a2c22, 1.6));
const sun = new THREE.DirectionalLight(0xffd8b0, 2.4); sun.position.set(-12, 18, 14); scene.add(sun); const back = new THREE.DirectionalLight(0x7080ff, 1.2); back.position.set(10, 8, -16); scene.add(back);
scene.add(new THREE.GridHelper(120, 60, 0x8a7a50, 0x4a4654)); const fl = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0x3c3842 })); fl.rotation.x = -Math.PI / 2; fl.position.y = -0.01; scene.add(fl);
const cam = new THREE.PerspectiveCamera(42, W / H, 0.1, 400), fx = makeFx(scene), wy = makeWyrm(scene, { fx, ground: () => 0 });
let S = null, view = null;
window.__ready = () => wy.ready;
window.__setup = (move, phase, warm, v) => {
  const run = makeRun('requiem', 3), rng = makeRng(3), mobs = makeMobs(), hz = makeHazards(), player = { x: 0, y: 0, z: 12, yaw: 0, onGround: true, dash: { iframes: 0 } };
  const ctx = { run, rng, player, world: makeWorld([], 60), mobs, hazards: hz, half: 60, fx: null, setDark() {}, spawnMob() {} }; wy.reset(); view = v;
  const b = spawnBoss(ctx, 6, 0, -6); S = { b, ctx, hz, player }; if (move === 'intro') return; b.cd = 1e9; for (let i = 0; i < warm * 60; i++) sim(1 / 60);
  if (phase === 2) { b.phase = 2; b.quick = 1.3; }
  if (move === 'death') { mobs.kill(b.m); return; } if (move === 'turn') { b.m.hp = b.m.maxHp * 0.4; return; } if (move !== 'crawl') { b.move = move; b.mt = 0; b.mv = {}; }
};
const sim = (dt) => { const { b, ctx, hz, player } = S; if (b.m.state === 'dead') b.m.dieT -= dt; if (tickBoss(b, dt, ctx) !== 'dead') tickHazards(hz, dt, { player, world: ctx.world, fx: null, hurt() {}, slow() {} }); wy.update(dt, b.m.state === 'dead' && b.m.dieT < 0 ? null : b); fx.update?.(dt); };
window.__step = (d) => {
  const n = Math.max(1, Math.round(d * 60)); for (let i = 0; i < n; i++) sim(d / n); const m = S.b.m, a = view ?? { a: 1.2, d: 26, h: 8, y: 2.5 };
  const p = S.b.parts, cx = a.head ? m.x : (m.x + p[4].x) / 2, cz = a.head ? m.z : (m.z + p[4].z) / 2; if (!S.c || !a.fix) S.c = [cx, cz]; const yaw = a.rel ? m.yaw + a.a : a.a;
  cam.position.set(S.c[0] + Math.sin(yaw) * a.d, a.h, S.c[1] + Math.cos(yaw) * a.d); cam.lookAt(S.c[0], a.y + (a.head ? Math.max(0, m.y) : 0), S.c[1]); R.render(scene, cam); return R.info.render.triangles;
};
window.__bench = () => { window.__setup('crawl', 1, 3, null); const t = performance.now(); for (let i = 0; i < 600; i++) wy.update(1 / 60, S.b); return (performance.now() - t) / 600; };   // ms of CPU per frame
