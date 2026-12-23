// Making a location cheap to draw. Three independent things:
//  split()    big static meshes and instanced crowds are cut into square cells with their own bounds, so what is behind the player is never sent to the GPU
//  slim()     fewer triangles for heavy props (Settings → Graphics → Model Detail)
//  paint()    "Painted" light: torches live in one small top-down picture of the place, and materials read it instead of adding up lamps per pixel
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
import { GFX } from '../core/gfx.js';

let simplifier = null; MeshoptSimplifier.ready.then(() => { simplifier = MeshoptSimplifier; }, () => {});
const cell = () => ((GFX.models ?? 1) < 1 ? 34 : 24), tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;

const slimmed = new WeakMap();
/** A lighter twin of a geometry (cached), or the geometry itself when there is nothing to win. */
export function slim(geo, keep = GFX.models ?? 1) {
  if (keep >= 1 || !simplifier || tris(geo) < 90 || geo.morphAttributes?.position) return geo;
  if (slimmed.has(geo)) return slimmed.get(geo);
  const g = geo.index ? geo.clone() : mergeVertices(geo, 1e-4), P = g.attributes.position;
  if (P.isInterleavedBufferAttribute || !(P.array instanceof Float32Array)) return geo;
  const idx = g.index.array instanceof Uint32Array ? g.index.array : new Uint32Array(g.index.array);
  const [out] = simplifier.simplify(idx, P.array, P.itemSize, Math.max(36, Math.floor(idx.length * keep / 3) * 3), 0.06);
  if (out.length < 12 || out.length > idx.length * 0.92) { g.dispose(); slimmed.set(geo, geo); return geo; }
  g.setIndex(new THREE.BufferAttribute(P.count > 65535 ? out : new Uint16Array(out), 1)); g.clearGroups(); g.computeBoundingSphere();
  slimmed.set(geo, g); return g;
}

const c = new THREE.Vector3(), mx = new THREE.Matrix4();
const cellOf = (x, z, w = cell()) => `${Math.floor(x / w)},${Math.floor(z / w)}`;
function splitInstances(o) {
  const cells = new Map(), w = tris(o.geometry) * o.count > 9000 ? cell() : cell() * 2; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
  for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, mx); c.copy(o.geometry.boundingSphere.center).applyMatrix4(mx); const k = cellOf(c.x, c.z, w); (cells.get(k) ?? cells.set(k, []).get(k)).push(i); }
  const out = []; let size = 0;
  for (const list of cells.values()) {
    const im = new THREE.InstancedMesh(o.geometry, o.material, list.length);
    list.forEach((i, j) => { o.getMatrixAt(i, mx); im.setMatrixAt(j, mx); size = Math.max(size, mx.getMaxScaleOnAxis()); });
    im.computeBoundingSphere(); out.push(im);
  }
  const r = o.geometry.boundingSphere.radius * size; for (const im of out) im.userData.small = r < 0.8 ? r : 0;   // rubble and bones: not worth drawing from across the map
  return out;
}
function splitMesh(o) {
  const g = o.geometry, P = g.attributes.position, I = g.index.array, cells = new Map(), w = cell();
  for (let i = 0; i < I.length; i += 3) { const a = I[i], b = I[i + 1], d = I[i + 2], k = cellOf((P.getX(a) + P.getX(b) + P.getX(d)) / 3, (P.getZ(a) + P.getZ(b) + P.getZ(d)) / 3, w); (cells.get(k) ?? cells.set(k, []).get(k)).push(a, b, d); }
  if (cells.size < 2) return [];
  // small neighbours are not worth a draw call each: they ride with one leftover piece
  const parts = [], rest = [], few = Math.min(900, I.length / cells.size / 2); for (const l of cells.values()) if (l.length < few) { for (const v of l) rest.push(v); } else parts.push(l);
  if (rest.length) parts.push(rest); if (parts.length < 2) return [];
  return parts.map((l) => {
    const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]);   // the vertices are shared, only the index differs
    h.setIndex(new THREE.BufferAttribute(P.count > 65535 ? new Uint32Array(l) : new Uint16Array(l), 1));
    const box = new THREE.Box3(); for (const v of l) box.expandByPoint(c.fromBufferAttribute(P, v)); h.boundingBox = box; h.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    return new THREE.Mesh(h, o.material);
  });
}
const still = (o) => o.visible && !Array.isArray(o.material) && !o.material.transparent && !o.children.length && o.onBeforeRender === THREE.Object3D.prototype.onBeforeRender && !o.userData.live;
/** Cut the finished location up. Returns what the new pieces replaced, for disposal. */
export function split(group) {
  const old = [];
  for (const o of [...group.children]) {
    if (!o.isMesh || o.isBatchedMesh || o.isSkinnedMesh || !still(o)) continue;
    const g0 = o.geometry; let list = [];
    if (o.isInstancedMesh) {
      if (o.instanceMatrix.usage === THREE.DynamicDrawUsage || o.instanceColor || Object.values(g0.attributes).some((a) => a.isInstancedBufferAttribute)) continue;
      const g = slim(g0); if (g !== g0) { o.geometry = g; old.push(g0); }
      if (o.count > 3 && tris(g) * o.count > 1500) list = splitInstances(o); else { o.computeBoundingSphere(); o.frustumCulled = true; }
    } else if (g0.index && tris(g0) > 2500 && o.matrix.equals(new THREE.Matrix4())) list = splitMesh(o);
    if (list.length < 2) continue;
    for (const n of list) { n.name = o.name; n.renderOrder = o.renderOrder; n.matrixAutoUpdate = false; group.add(n); }
    group.remove(o); if (o.isInstancedMesh) o.dispose();
  }
  return old;
}
/** Per frame: rubble far away is a pixel or two; skip it. */
export function makeFarCull(group) {
  const list = group.children.filter((o) => o.userData.small);
  return (x, z) => { const K = (GFX.models ?? 1) < 1 ? 190 : 300; for (const o of list) { const s = o.boundingSphere, far = Math.max(22, o.userData.small * K); o.visible = Math.hypot(s.center.x - x, s.center.z - z) - s.radius < far; } };
}

// ---- painted light
const N = 128, U = { uTorchMap: { value: null }, uTorchBox: { value: new THREE.Vector4(-80, -80, 1 / 160, 0) }, uTorchCol: { value: new THREE.Color() } };
/** Paint the torches: R = how much light, G/B = which way it comes from (xz), A = height of its middle. */
export function paintTorches(spots, torch, half) {
  const d = new Float32Array(N * N * 4), S = half * 2, R = torch.range;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i + 0.5) / N * S - half, z = (j + 0.5) / N * S - half; let s = 0, dx = 0, dz = 0, y = 0;
    for (const t of spots) {
      const tx = t.x + t.nx * 0.6, tz = t.z + t.nz * 0.6, ax = tx - x, az = tz - z, q = ax * ax + az * az; if (q > R * R) continue;
      const l = Math.sqrt(q + 4.5), w = (Math.max(0, 1 - (q / (R * R)) ** 2) ** 2) / l ** 1.6; s += w; dx += w * ax / l; dz += w * az / l; y += w * t.y;
    }
    const k = (j * N + i) * 4; d[k] = Math.min(0.62, s); if (s > 0) { d[k + 1] = dx / s; d[k + 2] = dz / s; d[k + 3] = y / s; }
  }
  const h = new Uint16Array(d.length); for (let i = 0; i < d.length; i++) h[i] = THREE.DataUtils.toHalfFloat(d[i]);
  U.uTorchMap.value?.dispose(); const t = new THREE.DataTexture(h, N, N, THREE.RGBAFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  U.uTorchMap.value = t; U.uTorchBox.value.set(-half, -half, 1 / S, 0); U.uTorchCol.value.set(torch.color).multiplyScalar(torch.intensity);
}
export const setTorchGlow = (k, torch) => U.uTorchCol.value.set(torch.color).multiplyScalar(torch.intensity * k);
const done = new WeakSet(), DEFAULT_KEY = THREE.Material.prototype.customProgramCacheKey;
function patch(m) {
  if (done.has(m)) return; done.add(m);
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey, tag = key === DEFAULT_KEY ? prev.toString() : null;
  m.onBeforeCompile = function (sh, r) {
    prev.call(this, sh, r); Object.assign(sh.uniforms, U);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
        void RE_Direct_Flat( const in IncidentLight L, const in vec3 p, const in vec3 n, const in vec3 v, const in vec3 cn, const in PhysicalMaterial m, inout ReflectedLight r ) { r.directDiffuse += saturate( dot( n, L.direction ) ) * L.color * BRDF_Lambert( m.diffuseColor ); }
        void RE_Indirect_Flat( const in vec3 irr, const in vec3 p, const in vec3 n, const in vec3 v, const in vec3 cn, const in PhysicalMaterial m, inout ReflectedLight r ) { r.indirectDiffuse += irr * BRDF_Lambert( m.diffuseColor ); }
        #undef RE_Direct
        #define RE_Direct RE_Direct_Flat
        #undef RE_IndirectDiffuse
        #define RE_IndirectDiffuse RE_Indirect_Flat
        #undef RE_IndirectSpecular`)
      .replace('void main() {', 'uniform sampler2D uTorchMap; uniform vec4 uTorchBox; uniform vec3 uTorchCol;\nvoid main() {')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec3 tw = cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz, tn = ( vec4( normal, 0.0 ) * viewMatrix ).xyz;
          vec4 tt = texture2D( uTorchMap, ( tw.xz - uTorchBox.xy ) * uTorchBox.z ); float ty = tt.a - tw.y;
          reflectedLight.indirectDiffuse += BRDF_Lambert( diffuseColor.rgb ) * uTorchCol * tt.r * ( 0.5 + 0.5 * dot( tn, normalize( vec3( tt.g, ty * 0.2, tt.b ) + 1e-4 ) ) ) / ( 1.0 + 0.03 * ty * ty ); }`);
  };
  m.customProgramCacheKey = function () { return `${tag ?? key.call(this)}|torch`; };
  m.needsUpdate = true;
}
/** Every lit material under `root` reads the painted torches from now on. Safe to call again when more models arrive. */
export function paint(root) { root.traverse((o) => { for (const m of [].concat(o.material ?? [])) if (m && (m.isMeshStandardMaterial || m.isMeshLambertMaterial)) patch(m); }); }
