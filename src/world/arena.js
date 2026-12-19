// Procedural dark-fantasy monastery arena: walls with pilasters, octagonal columns,
// stepped daises, broken slabs (cover), corner platforms with stairs, ribbed fresco vault.
import * as THREE from 'three';
import { makeRng } from '../core/rng.js';
import { makeWorld } from './collision.js';
import { floorMaps, masonryMaps, frescoTexture } from './textures.js';
import { buildDecor } from './decor.js';

export const ARENA = { half: 60, wallH: 26, wallT: 2 };

export function buildArena(scene, seed = 1337) {
  const rng = makeRng(seed);
  const colliders = [], torchSpots = [], occupied = [], candleSpots = [];
  const H = ARENA.half, WH = ARENA.wallH;

  const tex = { floor: floorMaps(), mason: masonryMaps(), fresco: frescoTexture() };
  for (const t of Object.values(tex.floor)) t.repeat.set(H / 4, H / 4);
  // albedo + normal + roughness share one repeat; clones share the canvas source (one GPU upload each)
  const matStone = (rep = 1, tint = 0xffffff) => {
    const m = {}; for (const [k, t0] of Object.entries(tex.mason)) { const t = t0.clone(); t.needsUpdate = true; t.repeat.set(rep, rep); m[k] = t; }
    return new THREE.MeshStandardMaterial({ map: m.map, normalMap: m.normalMap, normalScale: new THREE.Vector2(1, 1), roughnessMap: m.roughnessMap, color: tint, roughness: 1, metalness: 0.02, flatShading: true });
  };
  const mStone = matStone(1), mDark = new THREE.MeshStandardMaterial({ color: 0x3a3542, roughness: 0.95, flatShading: true });
  const mSlab = matStone(0.5, 0xb8b0c4);
  const mBeam = new THREE.MeshStandardMaterial({ color: 0x3a2618, roughness: 1, flatShading: true });

  // ---- floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(H * 2, H * 2), new THREE.MeshStandardMaterial({ map: tex.floor.map, normalMap: tex.floor.normalMap, roughnessMap: tex.floor.roughnessMap, color: 0xd8d6e6, roughness: 1, metalness: 0.05 }));
  floor.rotation.x = -Math.PI / 2; floor.name = 'floor'; scene.add(floor);

  // ---- walls (4 boxes) with world-space UVs
  const wallMat = matStone(1);
  for (const [w, d, x, z] of [[H * 2, ARENA.wallT, 0, -H - 1], [H * 2, ARENA.wallT, 0, H + 1], [ARENA.wallT, H * 2, -H - 1, 0], [ARENA.wallT, H * 2, H + 1, 0]]) {
    const g = new THREE.BoxGeometry(w, WH, d); scaleUV(g, Math.max(w, d) / 8, WH / 8);
    const m = new THREE.Mesh(g, wallMat); m.position.set(x, WH / 2, z); scene.add(m);
  }

  // ---- pilasters along walls (instanced) + torch spots on them
  const pil = [];
  for (let k = -H + 10; k <= H - 10; k += 10) {
    pil.push([k, -H + 0.6, 0, 1], [k, H - 0.6, 0, -1], [-H + 0.6, k, 1, 0], [H - 0.6, k, -1, 0]);
  }
  const pilGeo = new THREE.BoxGeometry(1.8, WH, 1.2); scaleUV(pilGeo, 0.5, WH / 8);
  const pilMesh = new THREE.InstancedMesh(pilGeo, mStone, pil.length);
  pil.forEach(([x, z, nx, nz], i) => {
    const m4 = new THREE.Matrix4().makeRotationY(nx !== 0 ? Math.PI / 2 : 0).setPosition(x, WH / 2, z);
    pilMesh.setMatrixAt(i, m4);
    if (Math.floor(i / 4) % 2 === 0) torchSpots.push({ x: x + nx * 0.9 + (nz === 0 ? 0 : 0), z: z + nz * 0.9, y: 4.2, nx, nz });
  });
  scene.add(pilMesh);

  // ---- columns: inner ring of 6 + outer ring of 8, octagonal with plinth and capital
  const cols = [];
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + Math.PI / 6; cols.push([Math.cos(a) * 22, Math.sin(a) * 22, 1.5]); }
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + Math.PI / 8; cols.push([Math.cos(a) * 44, Math.sin(a) * 44, 1.7]); }
  const colGeo = new THREE.CylinderGeometry(1, 1, 1, 8); scaleUV(colGeo, 2, 4);
  const shaft = new THREE.InstancedMesh(colGeo, matStone(1), cols.length);
  const plinth = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mDark, cols.length * 2);
  cols.forEach(([x, z, r], i) => {
    shaft.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(x, WH / 2, z), new THREE.Quaternion(), new THREE.Vector3(r, WH, r)));
    plinth.setMatrixAt(i * 2, new THREE.Matrix4().compose(new THREE.Vector3(x, 0.6, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 8, 0)), new THREE.Vector3(r * 2.5, 1.2, r * 2.5)));
    plinth.setMatrixAt(i * 2 + 1, new THREE.Matrix4().compose(new THREE.Vector3(x, WH - 1.5, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 8, 0)), new THREE.Vector3(r * 2.6, 1.4, r * 2.6)));
    colliders.push({ type: 'cyl', x, z, r: r * 1.25, top: WH }); occupied.push([x, z, 5]);
    const len = Math.hypot(x, z), nx = -x / len, nz = -z / len;     // torch facing the center
    torchSpots.push({ x: x + nx * (r + 0.25), z: z + nz * (r + 0.25), y: 3.6, nx, nz });
  });
  scene.add(shaft, plinth);

  // ---- stepped geometry (all boxes → instanced, walkable tops)
  const boxes = [];
  const addBox = (cx, cz, w, d, h, y0 = 0, mat = 'slab') => {
    boxes.push({ cx, cz, w, d, h, y0, mat });
    colliders.push({ type: 'box', minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, top: y0 + h, bottom: y0 });
  };
  // central dais: 3 tiers (0.5 steps are walkable without jumping)
  addBox(0, 0, 14, 14, 0.5); addBox(0, 0, 10, 10, 1.0); addBox(0, 0, 6, 6, 1.5);
  // corner platforms (3 m) with stairs
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const px = sx * 49, pz = sz * 49;
    addBox(px, pz, 12, 12, 3);
    for (let s = 1; s <= 5; s++) addBox(px - sx * (6 + s * 0.9 - 0.45), pz, 0.9, 4, 3 - s * 0.5);
  }
  // broken slabs & crypt walls as cover (random, avoid columns and center)
  buildDecor(scene, { H, WH, stoneMat: mStone, darkMat: mDark, colliders, torchSpots, occupied, candleSpots });
  let tries = 0, placed = 0;
  while (placed < 12 && tries++ < 600) {
    const x = rng.range(-50, 50), z = rng.range(-50, 50);
    if (Math.hypot(x, z) < 12 || Math.abs(Math.abs(x) - 49) < 10 && Math.abs(Math.abs(z) - 49) < 10) continue;
    if (occupied.some(([ox, oz, r]) => Math.hypot(ox - x, oz - z) < r + 4)) continue;
    if (Math.abs(x) > 52 || Math.abs(z) > 52) continue;
    if (boxes.some((b) => Math.abs(b.cx - x) < b.w / 2 + 4 && Math.abs(b.cz - z) < b.d / 2 + 4)) continue;
    const kind = rng.next();
    if (kind < 0.4) { const w = rng.range(4, 7); addBox(x, z, w, w * rng.range(0.6, 1), 0.5); addBox(x, z, w * 0.6, w * 0.45, 1.0); } // stepped mound
    else if (kind < 0.75) { const along = rng.next() < 0.5; addBox(x, z, along ? rng.range(5, 9) : 1.0, along ? 1.0 : rng.range(5, 9), rng.range(1.4, 2.2), 0, 'stone'); } // crypt wall
    else addBox(x, z, rng.range(3, 5), rng.range(3, 5), rng.range(1.0, 1.8)); // slab block (jump up)
    placed++;
  }
  for (const mat of ['slab', 'stone']) {
    const list = boxes.filter((b) => b.mat === mat); if (!list.length) continue;
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat === 'slab' ? mSlab : mStone, list.length);
    list.forEach((b, i) => im.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(b.cx, b.y0 + b.h / 2, b.cz), new THREE.Quaternion(), new THREE.Vector3(b.w, b.h, b.d))));
    scene.add(im);
  }

  // ---- ceiling: fresco vault + heavy beams + stone ribs
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(H * 2, H * 2), new THREE.MeshBasicMaterial({ map: tex.fresco, color: 0xc8b6a4, fog: false }));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = WH; scene.add(ceil);
  const beams = [];
  for (let k = -H + 15; k < H; k += 15) beams.push([k, 0, 1.2, H * 2], [0, k, H * 2, 1.2]);
  const beamMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mBeam, beams.length);
  beams.forEach(([x, z, w, d], i) => beamMesh.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(x, WH - 0.6, z), new THREE.Quaternion(), new THREE.Vector3(w, 1.2, d))));
  scene.add(beamMesh);
  return { world: makeWorld(colliders, H), colliders, torchSpots, candleSpots, spawnPoint: { x: 4, y: 0, z: 20 } };
}

function scaleUV(geo, su, sv) {
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
}
