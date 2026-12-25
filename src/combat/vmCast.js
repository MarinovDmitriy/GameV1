// Reads the bodies that tools/skins/bodykit.py writes: every mesh in the space of the gun, as plain floats, whatever it was packed in.
import * as THREE from 'three';
import { assetBuffer } from '../core/assets.js';
import { gltfLoader } from '../core/gltf.js';

/** → { name: BufferGeometry } with position, normal, color (light in the hollows, dirt, bare ridge) and whatever else was baked: `_b` becomes aB. */
export function loadCast(url) {
  if (typeof document === 'undefined') return Promise.resolve(null);
  return assetBuffer(url).then((b) => new Promise((ok, no) => gltfLoader().parse(b, '', ok, no))).then((r) => { const K = {}; r.scene.updateMatrixWorld(true); r.scene.traverse((o) => { if (o.isMesh) K[o.name] = plain(o); }); return K; });
}
function plain(o) {
  const g = new THREE.BufferGeometry(), v = new THREE.Vector3(), G = o.geometry, n = G.attributes.position.count;
  for (const k in G.attributes) { const a = G.attributes[k], s = a.itemSize, A = new Float32Array(n * s); for (let i = 0; i < n; i++) for (let j = 0; j < s; j++) A[i * s + j] = a.getComponent(i, j); if (k === 'position') for (let i = 0; i < n; i++) v.fromArray(A, i * 3).applyMatrix4(o.matrixWorld).toArray(A, i * 3); g.setAttribute(k[0] === '_' ? `a${k[1].toUpperCase()}${k.slice(2)}` : k, new THREE.BufferAttribute(A, s)); }
  g.setIndex(G.index); return g;
}
/** Marks every vertex of g with a kind. */
export function kind(g, k) { g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(k), 1)); return g; }
