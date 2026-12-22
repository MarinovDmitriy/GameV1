// Preview harness for src/world/locations.js (bundled by tools/shot-locations.mjs). Renders like the game:
// ACES tone mapping at exposure 1.25 × palette.exposure, 80° FOV camera at eye height.
import * as THREE from 'three';
import { LOCATIONS, buildLocation } from '../src/world/locations.js';
import { buildLighting } from '../src/world/lighting.js';
import { loadGlbProps, glbAllReady } from '../src/world/glbProps.js';
const NOGLB = location.search.includes('noglb');   // --noglb: look at the procedural fallbacks
if (!NOGLB) loadGlbProps();

const W = 1280, H = 720;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.setPixelRatio(1);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(80, W / H, 0.05, 300);
let loc = null, light = null;

// a few stand-in "enemies" + XP orbs so contrast against the level can be judged
const mobMat = new THREE.MeshStandardMaterial({ color: 0x6a5a50, roughness: 0.7, emissive: 0x200808 });
const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff3020 });
const orbMat = new THREE.MeshBasicMaterial({ color: 0x7af0ff });
const actors = new THREE.Group(); scene.add(actors);
for (let k = 0; k < 6; k++) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 1.0, 4, 8), mobMat); m.position.set(-5 + k * 2, 0.95, -10 - (k % 2) * 3); actors.add(m);
  const e = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), eyeMat); e.position.set(m.position.x, 1.6, m.position.z + 0.4); actors.add(e);
  const o = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), orbMat); o.position.set(-4 + k * 1.6, 0.5, -6); actors.add(o);
}

// mobs steer straight at the player: from every free cell of an 8 m grid, does a beeline (sliding along walls) arrive?
window.__locs = LOCATIONS.map((l) => l.id);
window.__build = (id, seed = 1337) => {
  if (loc) { loc.dispose(); light.dispose(); }
  const t0 = performance.now();
  loc = buildLocation(scene, id, seed);
  const t1 = performance.now();
  light = buildLighting(scene, loc.torchSpots, loc.candleSpots, loc.lightingPalette);
  renderer.toneMappingExposure = 1.25 * (loc.lightingPalette.exposure ?? 1);
  return { ms: +(t1 - t0).toFixed(0), colliders: loc.colliders.length, torches: loc.torchSpots.length, candles: loc.candleSpots.length, bellSpots: loc.bellSpots, spawn: loc.spawnPoint };
};
window.__dispose = () => { if (loc) { loc.dispose(); light.dispose(); loc = light = null; } };
window.__view = (x, y, z, yaw, pitch, actorsAt) => {
  camera.position.set(x, y, z); camera.rotation.set(pitch, yaw, 0, 'YXZ');
  if (actorsAt) { actors.visible = true; actors.position.set(x - Math.sin(yaw) * 2, 0, z - Math.cos(yaw) * 2); actors.rotation.y = yaw; } else actors.visible = false;
  for (let i = 0; i < 30; i++) light?.update(1 / 30, x, z);
  renderer.info.reset(); renderer.render(scene, camera);
  const r = renderer.info.render; return { calls: r.calls, tris: r.triangles };
};
window.__mem = () => ({ ...renderer.info.memory, programs: renderer.info.programs.length });
renderer.info.autoReset = false;
const waitProps = () => (NOGLB || glbAllReady() ? (window.__ready = true) : setTimeout(waitProps, 100));
waitProps();
// per-mesh render cost (SwiftShader-relative): time a frame with each top-level mesh hidden
window.__profile = (x, y, z, yaw, pitch) => {
  camera.position.set(x, y, z); camera.rotation.set(pitch, yaw, 0, 'YXZ'); actors.visible = false;
  const gl = renderer.getContext(), px = new Uint8Array(4);
  const time = () => { let best = 1e9; for (let k = 0; k < 3; k++) { const t0 = performance.now(); renderer.render(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); best = Math.min(best, performance.now() - t0); } return best; };
  time(); const base = time(), out = [];
  const all = []; scene.traverse((o) => { if ((o.isMesh || o.isPoints) && o.visible) all.push(o); });
  for (const o of all) { o.visible = false; const t = time(); o.visible = true; const m = [].concat(o.material)[0]; out.push([+(base - t).toFixed(1), o.name || m.type, m.map?.image?.width ?? '', o.geometry.attributes.position.count]); }
  out.sort((a, b) => b[0] - a[0]); return { base: +base.toFixed(1), top: out.slice(0, 12) };
};
window.__meshes = () => { const out = []; loc.group.traverse((o) => { if (o.isMesh) { const m = o.material; out.push([o.geometry.attributes.position.count, o.name, m.type, m.color?.getHexString(), m.map?.image?.width ?? '']); } }); return out.sort((a, b) => b[0] - a[0]).slice(0, 12); };
// Pathing check: flood-fill floor cells (1 m grid) reachable from spawn for a 0.7 m-radius walker;
// anything floor-level but unreachable is a closed pocket enemies could never path into.
import { sidestep } from '../src/enemies/steer.js';
import { pushOut, groundAt, resolve } from '../src/world/collision.js';
// walk a straight line with the game's own collision (0.4 m body, no jumping): where does it end up, how high?
window.__walk = (x0, z0, x1, z1) => {
  const p = { x: x0, y: groundAt(loc.world, x0, z0, 0.4, 0), z: z0 }, n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.1 * 1.6); let top = p.y;
  for (let i = 0; i < n; i++) { const d = Math.hypot(x1 - p.x, z1 - p.z); if (d < 0.2) break; p.x += (x1 - p.x) / d * 0.1; p.z += (z1 - p.z) / d * 0.1; resolve(loc.world, p, 0.4, 1.8); p.y = groundAt(loc.world, p.x, p.z, 0.4, p.y); top = Math.max(top, p.y); }
  return { x: +p.x.toFixed(1), z: +p.z.toFixed(1), y: +p.y.toFixed(2), top: +top.toFixed(2), left: +Math.hypot(x1 - p.x, z1 - p.z).toFixed(1) };
};
window.__reach = () => {
  const w = loc.world, H = w.half, N = 2 * H, free = new Uint8Array(N * N), seen = new Uint8Array(N * N);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x = -H + i + 0.5, z = -H + j + 0.5; let ok = Math.abs(x) < H - 1 && Math.abs(z) < H - 1;
    if (ok) for (const c of w.near(x, z, 1)) if (c.top > 0.55 && (c.bottom ?? 0) < 1.8 && pushOut(c, x, z, 0.7)) { ok = false; break; }
    free[i * N + j] = ok ? 1 : 0;
  }
  const si = Math.floor(loc.spawnPoint.x + H), sj = Math.floor(loc.spawnPoint.z + H), q = [si * N + sj]; seen[q[0]] = 1;
  while (q.length) { const k = q.pop(), i = (k / N) | 0, j = k % N; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= N || jj >= N) continue; const kk = ii * N + jj; if (free[kk] && !seen[kk]) { seen[kk] = 1; q.push(kk); } } }
  let tot = 0, got = 0; const lost = [];
  for (let k = 0; k < N * N; k++) if (free[k]) { tot++; if (seen[k]) got++; else if (lost.length < 12) lost.push([((k / N) | 0) - H, (k % N) - H]); }
  return { free: tot, reachable: got, pockets: tot - got, sample: lost };
};
window.__scene = scene;
import * as T_ from 'three'; window.__THREE = T_;

// Chase check: n walkers spawned like the director does run straight at a player standing at (px, pz) with the mobs'
// own rules (radius 0.5, leap when stuck below): how many arrive within `secs`, and where the rest got stuck.
import { findSpawnPoint } from '../src/enemies/director.js';
import { makeRng } from '../src/core/rng.js';
window.__chase = (px, pz, { n = 200, secs = 30, speed = 5, leap = 9, r = 0.5, h = 1.7 } = {}) => {
  const w = loc.world, rng = makeRng(5); const py = groundAt(w, px, pz, 0.4, 30), pl = { x: px, y: py, z: pz }; for (let k = 0; k < 8; k++) resolve(w, pl, 0.4, 1.8); px = pl.x; pz = pl.z;
  let got = 0, spawned = 0; const lost = [], dt = 1 / 30;
  for (let i = 0; i < n; i++) {
    const p = findSpawnPoint(rng, w, { x: px, z: pz }, 0, w.half); if (!p) continue; spawned++;
    const m = { ...p, vx: 0, vz: 0, vy: 0, stuck: 0 }, wob = rng.range(-0.5, 0.5); let ok = false;
    for (let t = 0; t < secs; t += dt) {
      const dx = px - m.x, dz = pz - m.z, d = Math.hypot(dx, dz) || 1; if (d < 1.9 && Math.abs(py - m.y) < 1.8) { ok = true; break; }
      m.i = i; const a = Math.sin(t * 1.1 + i) * wob; let nx = (dx * Math.cos(a) - dz * Math.sin(a)) / d, nz = (dz * Math.cos(a) + dx * Math.sin(a)) / d;   // the crowd jostles
      if (m.y < py - 0.8 && d < 8 && m.stuck > 0.8 && m.vy === 0) { m.vy = leap; m.vx = nx * 6; m.vz = nz * 6; m.stuck = 0; }
      const sd = sidestep(m, nx, nz, d, py, 1.9, dt); if (sd) [nx, nz] = sd;
      const k = Math.min(1, dt * 6); m.vx += (nx * speed - m.vx) * k; m.vz += (nz * speed - m.vz) * k;
      const ox = m.x, oz = m.z; m.x += m.vx * dt; m.z += m.vz * dt; m.vy -= 22 * dt; m.y += m.vy * dt;
      resolve(w, m, r, h); const g = groundAt(w, m.x, m.z, r, m.y); if (m.y <= g) { m.y = g; m.vy = 0; }
      m.stuck = Math.hypot(m.x - ox, m.z - oz) / dt < speed * 0.25 ? m.stuck + dt : Math.max(0, m.stuck - dt);
    }
    if (ok) got++; else lost.push([Math.round(m.x), Math.round(m.z), +m.y.toFixed(1)]);
  }
  return { at: [+px.toFixed(1), +py.toFixed(2), +pz.toFixed(1)], spawned, got, lost: lost.slice(0, 14) };
};
window.__near = (x, z, r = 1.2) => [...loc.world.near(x, z, r)].map((c) => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, typeof v === 'number' ? +v.toFixed(2) : v])));

// Frame cost of a view, best of n (ms, SwiftShader): the whole frame, and with overrideMaterial = vertex work + bare fill only.
window.__bench = (x, y, z, yaw, pitch, n = 5) => {
  const v = window.__view(x, y, z, yaw, pitch), gl = renderer.getContext(), px = new Uint8Array(4);
  const best = () => { let b = 1e9; for (let k = 0; k < n; k++) { const t0 = performance.now(); renderer.render(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); b = Math.min(b, performance.now() - t0); } return Math.round(b); };
  const ms = best(); scene.overrideMaterial = new THREE.MeshBasicMaterial({ color: 0x808080 }); const bare = best(); scene.overrideMaterial = null;
  return { ms, bare, ...v };
};
