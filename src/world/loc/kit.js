// Location builder kit: everything a location adds lives in one THREE.Group; static meshes are MERGED per material
// (one draw call per material for the whole level), colliders / occupied zones / torch & candle spots are collected,
// and dispose() frees every geometry, material and generated texture the location created (shared PBR images stay
// cached in pbr.js and are reused by the next build).
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeRng } from '../../core/rng.js';
import { split } from '../lean.js';

const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
// Matrix from position, yaw (and optional pitch/roll), scale.
export function M(x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) {
  return new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(sx, sy, sz));
}

// Normalise a geometry for merging: non-indexed, only position / normal / uv.
export function prep(geo) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  g.morphAttributes = {}; g.clearGroups();
  return g;
}
// Merge parts [geometry, matrix?] into one prepared geometry (props are authored this way).
export function parts(list) {
  const gs = list.filter(Boolean).map(([geo, m]) => { const g = prep(geo); if (m) g.applyMatrix4(m); geo.dispose(); return g; });
  const out = mergeGeometries(gs); gs.forEach((g) => g.dispose()); return out;
}

export function makeKit(scene, seed) {
  const group = new THREE.Group(); group.name = 'location'; scene.add(group);
  const texs = new Set(), batches = new Map(), extra = new Set(), temp = new Set(), late = new Set();
  const colliders = [], occupied = [], torchSpots = [], candleSpots = [];
  const rng = makeRng(seed);
  const kit = {
    group, rng, colliders, occupied, torchSpots, candleSpots,
    tex(t) { if (t) texs.add(t); return t; },
    // static geometry → merged per material at finish()
    add(mat, geo, m) { if (!geo) return; let b = batches.get(mat); if (!b) batches.set(mat, (b = [])); const g = geo.isPrepared ? geo.clone() : prep(geo); if (m) g.applyMatrix4(m); b.push(g); },
    addMany(mat, geo, ms) { const base = prep(geo); base.isPrepared = true; for (const m of ms) kit.add(mat, base, m); base.dispose(); },
    // prop = { matKey: geometry }; mats = { matKey: material }
    place(prop, mats, m) { for (const [k, geo] of Object.entries(prop)) if (geo && mats[k]) { geo.isPrepared = true; temp.add(geo); kit.add(mats[k], geo, m); } },
    mesh(geo, mat, m, name) { const o = new THREE.Mesh(geo, mat); if (m) o.applyMatrix4(m); if (name) o.name = name; group.add(o); return o; },
    obj(o) { group.add(o); return o; },
    // big background surfaces (floor, walls, vault) render after the props / piers / enemies that cover them,
    // so early depth rejection skips shading the hidden part (three sorts opaque by renderOrder, then material)
    late(...ms) { ms.forEach((m) => late.add(m)); },
    track(o) { extra.add(o); return o; },   // geometry/material not reachable from the group (kept for disposal)
    box(cx, cz, w, d, top, bottom = 0) { const c = { type: 'box', minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, top, bottom }; colliders.push(c); return c; },
    cyl(x, z, r, top, bottom = 0) { const c = { type: 'cyl', x, z, r, top, bottom }; colliders.push(c); return c; },
    occupy(x, z, r) { occupied.push([x, z, r]); },
    free(x, z, r) { return !occupied.some(([ox, oz, or]) => Math.hypot(ox - x, oz - z) < or + r); },
    // highest collider top under (x,z) (for putting candles / props on surfaces)
    surface(x, z) { let h = 0; for (const c of colliders) { const inside = c.type === 'box' ? x > c.minX + 0.05 && x < c.maxX - 0.05 && z > c.minZ + 0.05 && z < c.maxZ - 0.05 : Math.hypot(x - c.x, z - c.z) < c.r - 0.05; if (inside && (c.bottom ?? 0) <= h + 0.01 && c.top < 6) h = Math.max(h, c.top); } return h; },
    finish() {
      for (const [mat, list] of batches) {
        const merged = mergeGeometries(list); list.forEach((g) => g.dispose());
        const geo = mergeVertices(merged, 1e-4); merged.dispose();   // re-index: shared vertices run the vertex shader once
        geo.computeBoundingSphere(); const o = new THREE.Mesh(geo, mat); o.matrixAutoUpdate = false; if (late.has(mat)) o.renderOrder = 1; group.add(o);
      }
      batches.clear(); temp.forEach((g) => g.dispose()); temp.clear();
      group.traverse((o) => { if (o.isMesh || o.isPoints) { o.updateMatrix(); if (o.isMesh && late.has(o.material) && !o.material.transparent) o.renderOrder = Math.max(o.renderOrder, 1); } });
      split(group).forEach((g) => extra.add(g));
    },
    dispose() {
      group.removeFromParent();
      const geos = new Set(), mats = new Set();
      const collect = (o) => { if (o.geometry) geos.add(o.geometry); if (o.material) for (const m of [].concat(o.material)) mats.add(m); if (o.isGeometry || o.isBufferGeometry) geos.add(o); if (o.isMaterial) mats.add(o); if (o.isTexture) texs.add(o); };
      group.traverse(collect); extra.forEach(collect);
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
      for (const t of texs) t.dispose();
      for (const list of batches.values()) list.forEach((g) => g.dispose());
      geos.clear(); mats.clear(); texs.clear(); batches.clear(); extra.clear();
    },
  };
  return kit;
}
