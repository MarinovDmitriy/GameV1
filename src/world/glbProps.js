// Scanned / modelled set-dressing loaded once at boot (dead oaks, the weeping angel) and stamped into a location
// as instanced meshes. A location built before they finish loading falls back to its procedural props.
// Geometry and materials are cloned per build (the location's dispose() frees its own copies); textures are shared.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { assetBuffer } from '../core/assets.js';
import oakBare from '../assets/env/oak_bare.glb';
import oakBent from '../assets/env/oak_bent.glb';
import angel from '../assets/env/angel.glb';
import chPier from '../assets/env/ch_pier.glb';
import chBay from '../assets/env/ch_bay.glb';
import chNaveVault from '../assets/env/ch_navevault.glb';
import chNaveArch from '../assets/env/ch_navearch.glb';
import chAisleVault from '../assets/env/ch_aislevault.glb';
import chAisleArch from '../assets/env/ch_aislearch.glb';
import chAisleWall from '../assets/env/ch_aislewall.glb';
import chAislePier from '../assets/env/ch_aislepier.glb';
import chApse from '../assets/env/ch_apse.glb';
import chAltar from '../assets/env/ch_altar.glb';
import chCross from '../assets/env/ch_cross.glb';
import chPew from '../assets/env/ch_pew.glb';
import chChandelier from '../assets/env/ch_chandelier.glb';
import chGlassB from '../assets/env/ch_glassb.glb';

const SRC = { oakBare, oakBent, angel };
const cache = {};
let started = false;

export function loadGlbProps() {
  if (started) return; started = true;
  for (const [k, url] of Object.entries(SRC)) {
    assetBuffer(url).then((buf) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(buf, '', (gltf) => {
      const parts = [];
      gltf.scene.updateMatrixWorld(true);
      gltf.scene.traverse((o) => {
        if (!o.isMesh) return;
        // meshopt-quantized attributes are normalized ints: unpack to float before baking the node transform
        const g = new THREE.BufferGeometry();
        for (const [name, a] of Object.entries(o.geometry.attributes)) {
          const f = new Float32Array(a.count * a.itemSize);
          for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) f[i * a.itemSize + c] = a.getComponent(i, c);
          g.setAttribute(name, new THREE.BufferAttribute(f, a.itemSize));
        }
        if (o.geometry.index) g.setIndex(o.geometry.index.clone());
        g.applyMatrix4(o.matrixWorld);
        const m = o.material; m.side = THREE.FrontSide;
        if (m.alphaTest > 0 || m.transparent) { m.transparent = false; m.alphaTest = 0.45; m.side = THREE.DoubleSide; m.alphaToCoverage = false; }
        if (m.map) m.map.anisotropy = 4;
        parts.push({ g, m });
      });
      cache[k] = parts;
    })).catch(() => {});
  }
}
export const glbReady = (k) => !!cache[k];

// Stamp prop `k` at the given matrices. tint: multiply the colour; emissive: [hex, intensity] (keeps it legible in the dark).
export function stamp(kit, k, matrices, { tint = 0xffffff, emissive = null, rough = null } = {}) {
  const parts = cache[k]; if (!parts || !matrices.length) return false;
  for (const { g, m } of parts) {
    const mat = m.clone(); mat.color.multiply(new THREE.Color(tint));
    if (emissive) { mat.emissive = new THREE.Color(emissive[0]); mat.emissiveIntensity = emissive[1]; if (mat.map) mat.emissiveMap = mat.map; }
    if (rough != null) mat.roughness = rough;
    const im = new THREE.InstancedMesh(g.clone(), mat, matrices.length);
    matrices.forEach((mx, i) => im.setMatrixAt(i, mx));
    im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.frustumCulled = false;
    kit.obj(im);
  }
  return true;
}

// --- the church modules (Monastery Nave): bay pieces cut from the supplied church by tools/pipeline/py/church_cut.py
const CHURCH = { chPier, chBay, chNaveVault, chNaveArch, chAisleVault, chAisleArch, chAisleWall, chAislePier, chApse, chAltar, chCross, chPew, chChandelier, chGlassB };
export const CHURCH_KEYS = Object.keys(CHURCH);
Object.assign(SRC, CHURCH);
// Raw parts of a prop ([{ g, m }], shared — clone before use); null until it is loaded.
export const glbParts = (k) => cache[k] ?? null;
// Run cb once every key is loaded (polls; `alive()` false cancels, e.g. the location was disposed first).
export function whenGlb(keys, cb, alive = () => true) {
  if (keys.every(glbReady)) { cb(); return; }
  const poll = () => { if (!alive()) return; if (keys.every(glbReady)) cb(); else setTimeout(poll, 60); };
  setTimeout(poll, 60);
}
