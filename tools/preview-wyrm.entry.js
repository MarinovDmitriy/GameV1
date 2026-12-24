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
const cam = new THREE.PerspectiveCamera(42, W / H, 0.1, 400), fx = makeFx(scene), prey = new THREE.Vector3(), wy = makeWyrm(scene, { fx, ground: () => 0, prey });
let S = null, view = null;
window.__ready = () => wy.ready;
window.__setup = (move, phase, warm, v) => {
  const run = makeRun('requiem', 3), rng = makeRng(3), mobs = makeMobs(), hz = makeHazards(), player = { x: 0, y: 0, z: 12, yaw: 0, onGround: true, dash: { iframes: 0 } };
  const ctx = { run, rng, player, world: makeWorld([], 60), mobs, hazards: hz, half: 60, fx: null, setDark() {}, spawnMob() {} }; wy.reset(); view = v;
  const b = spawnBoss(ctx, 6, 0, -6); S = { b, ctx, hz, player }; if (move === 'intro') return; b.cd = 1e9; for (let i = 0; i < warm * 60; i++) sim(1 / 60);
  if (phase === 2) { b.phase = 2; b.quick = 1.3; }
  if (move === 'death') { mobs.kill(b.m); return; } if (move === 'turn') { b.m.hp = b.m.maxHp * 0.4; return; } if (move !== 'crawl') { b.move = move; b.mt = 0; b.mv = {}; }
};
const sim = (dt) => { const { b, ctx, hz, player } = S; if (b.m.state === 'dead') b.m.dieT -= dt; if (tickBoss(b, dt, ctx) !== 'dead') tickHazards(hz, dt, { player, world: ctx.world, fx: null, hurt() {}, slow() {} }); prey.set(player.x, 1.7, player.z); wy.update(dt, b.m.state === 'dead' && b.m.dieT < 0 ? null : b); fx.update?.(dt); };
window.__step = (d) => {
  const n = Math.max(1, Math.round(d * 60)); for (let i = 0; i < n; i++) sim(d / n); const m = S.b.m, a = view ?? { a: 1.2, d: 26, h: 8, y: 2.5 };
  const p = S.b.parts, cx = a.head ? m.x : (m.x + p[4].x) / 2, cz = a.head ? m.z : (m.z + p[4].z) / 2; if (!S.c || !a.fix) S.c = [cx, cz]; const yaw = a.rel ? m.yaw + a.a : a.a;
  if (a.eye) { const P = S.player; cam.position.set(P.x, 1.7, P.z); cam.lookAt(m.x, Math.max(1.6, Math.min(5, m.y + 1.6)), m.z); R.render(scene, cam); return R.info.render.triangles; }
  cam.position.set(S.c[0] + Math.sin(yaw) * a.d, a.h, S.c[1] + Math.cos(yaw) * a.d); cam.lookAt(S.c[0], a.y + (a.head ? Math.max(0, m.y) : 0), S.c[1]); R.render(scene, cam); return R.info.render.triangles;
};
window.__bench = () => { window.__setup('crawl', 1, 3, null); const t = performance.now(); for (let i = 0; i < 600; i++) wy.update(1 / 60, S.b); return (performance.now() - t) / 600; };   // ms of CPU per frame

/** Claws on the floor: how fast they slide while the wyrm crawls, in parts of its speed (median, 90th percentile), and how much a frame of the spine stutters. */
window.__slip = (phase = 1) => {
  window.__setup('crawl', phase, 5, null); const ims = []; scene.traverse((o) => { if (o.isInstancedMesh && o.geometry.attributes.position.count === 182) ims.push(o); });
  const tips = ims.map((o) => { const p = o.geometry.attributes.position; let j = 0; for (let i = 0; i < p.count; i++) if (p.getY(i) < p.getY(j)) j = i; return new THREE.Vector3().fromBufferAttribute(p, j); }), M = new THREE.Matrix4(), v = new THREE.Vector3(), prev = [], slip = [], sp = []; let px = S.b.m.x, pz = S.b.m.z;
  for (let f = 0; f < 180; f++) { sim(1 / 60); const d = Math.hypot(S.b.m.x - px, S.b.m.z - pz) * 60; px = S.b.m.x; pz = S.b.m.z; ims.forEach((o, k) => { for (let i = 2; i < o.count - 6; i++) { o.getMatrixAt(i, M); v.copy(tips[k]).applyMatrix4(M); const id = k * 99 + i, q = prev[id]; if (q && d > 1 && v.y < 0.14 && q[1] < 0.14) slip.push(Math.hypot(v.x - q[0], v.z - q[2]) * 60 / d); prev[id] = [v.x, v.y, v.z]; } }); }
  slip.sort((a, b) => a - b); return { n: slip.length, p25: slip[slip.length >> 2], p75: slip[Math.floor(slip.length * 0.75)], zero: slip.filter((x) => x === 0).length, med: slip[slip.length >> 1], p90: slip[Math.floor(slip.length * 0.9)] };
};
/** How far every visible hit capsule is from the nearest drawn vertebra (m), over crawl, dive, leap and coil.
 *  client: drawn from a co-op client's copy instead (positions 20 times a second, eased, no trail). */
window.__match = (client) => {
  window.__setup('crawl', 1, 2, null); let vert; scene.traverse((o) => { if (o.isInstancedMesh && o.geometry.attributes.position.count === 500) vert = o; });
  const { b, ctx, hz, player } = S, M = new THREE.Matrix4(), D = [], copy = (m) => ({ x: m.x, y: m.y, z: m.z, yaw: m.yaw, tx: m.x, ty: m.y, tz: m.z, tyaw: m.yaw, hitFlash: 0, active: true, state: 'move', maxHp: 1 }), all = (q) => [q.m, ...q.parts], c = client ? { ...b, m: copy(b.m), parts: b.parts.map(copy), mv: {}, trail: null } : b; let n = 0;
  if (client) wy.reset();
  for (const mv of ['burrow', null, 'arcLeap', 'coil', null]) { b.move = mv; b.mt = 0; b.mv = {}; for (let f = 0; f < 300; f++) {
    tickBoss(b, 1 / 60, ctx); tickHazards(hz, 1 / 60, { player, world: ctx.world, fx: null, hurt() {}, slow() {} });
    if (client) {
      if (n++ % 3 === 0) all(b).forEach((m, i) => { const e = all(c)[i]; e.tx = m.x; e.ty = m.y; e.tz = m.z; e.tyaw = m.yaw; });
      for (const e of all(c)) { const k = Math.hypot(e.tx - e.x, e.tz - e.z) > 6 ? 1 : 0.2; e.x += (e.tx - e.x) * k; e.y += (e.ty - e.y) * k; e.z += (e.tz - e.z) * k; e.yaw += Math.atan2(Math.sin(e.tyaw - e.yaw), Math.cos(e.tyaw - e.yaw)) * k; }
      c.move = b.move; c.mt = b.mt; c.intro = 0;
    }
    wy.update(1 / 60, c);
    for (const p of c.parts) { if (p.y < -0.5) continue; let best = 9; for (let i = 0; i < vert.count; i++) { vert.getMatrixAt(i, M); const e = M.elements; best = Math.min(best, Math.hypot(e[12] - p.x, e[14] - p.z) + Math.max(0, Math.abs(e[13] - p.y - 1.5) - 1.5)); } D.push(best); }
  } }
  D.sort((x, y) => x - y); return { med: +D[D.length >> 1].toFixed(2), p99: +D[Math.floor(D.length * 0.99)].toFixed(2), max: +D[D.length - 1].toFixed(2) };
};
