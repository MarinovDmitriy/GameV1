// Scanned / modelled set-dressing loaded once at boot (dead oaks, the weeping angel) and stamped into a location
// as instanced meshes. A location built before they finish loading falls back to its procedural props.
// Geometry and materials are cloned per build (the location's dispose() frees its own copies); textures are shared.
import * as THREE from 'three';
import { gltfLoader } from '../core/gltf.js';
import { GFX } from '../core/gfx.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { assetBuffer } from '../core/assets.js';
import oakBare from '../assets/env/oak_bare.glb';
import oakBent from '../assets/env/oak_bent.glb';
import angel from '../assets/env/angel.glb';
import ruins from '../assets/env/ruins.glb';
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
import merchant from '../assets/env/mask.glb';
import coffin from '../assets/env/coffin.glb';
import throne from '../assets/env/throne.glb';
import coven from '../assets/env/coven.glb';
import gazer from '../assets/env/gazer.glb';
import weeper from '../assets/env/weeper.glb';

const SRC = {
  oakBare, oakBent, angel,
  ruins,    // kit: broken masonry pieces, 'ruins:<piece>' (tools/pipeline/gt/ruincut.mjs)
  merchant, // the Bloodmoon Mask (tools/pipeline/py/mask.py)
  coffin,   // kit: 'coffin:body|lid|chainL|chainR', the reliquary (tools/pipeline/py/coffin.py)
  gazer, weeper,   // the flying eyes (tools/pipeline/py/eye.py)
  coven,    // kit: 'coven:idol|seraph|beast', AO in vertex colours, 1 m tall (tools/pipeline/py/coven_idols.py)
  throne,   // kit: 'throne:throne|cloth|eye|hanger|candelabra' (tools/pipeline/gt/throneprep.mjs)
};
const cache = {};
let started = false;

export function loadGlbProps() {
  if (started) return; started = true;
  for (const [k, url] of Object.entries(SRC)) {
    assetBuffer(url).then((buf) => gltfLoader(GFX.texMax).setMeshoptDecoder(MeshoptDecoder).parse(buf, '', (gltf) => {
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
        kitPart(k, o, { g, m });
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

// ---- kits: one GLB holding many props that share an atlas; each node named kit_<piece> is cached as '<key>:<piece>'
function kitPart(k, o, part) {
  let a = o; while (a && !a.name.startsWith('kit_')) a = a.parent;
  if (a) (cache[`${k}:${a.name.slice(4)}`] ??= []).push(part);
}
export const glbAllReady = () => Object.keys(SRC).every((k) => !!cache[k]);

// Like stamp(), for set pieces: frustum-culled as a group (so stamp clusters that are close together), optional
// environment map for metals, and the GPU copies of the textures are released with the location (big atlases).
export function stampKit(kit, k, matrices, { tint = 0xffffff, emissive = null, rough = null, metal = null, env = null, envI = 1, only = null } = {}) {
  const parts = cache[k]; if (!parts || !matrices.length) return false;
  parts.forEach(({ g, m }, i) => {
    if (only && !only.includes(i)) return;
    const mat = m.clone(); mat.color.multiply(new THREE.Color(tint));
    if (emissive) { mat.emissive = new THREE.Color(emissive[0]); mat.emissiveIntensity = emissive[1]; mat.emissiveMap = mat.map; }
    if (rough != null) mat.roughness = rough; if (metal != null) mat.metalness = metal;
    if (env) { mat.envMap = env; mat.envMapIntensity = envI; }
    for (const t of [m.map, m.normalMap, m.roughnessMap, m.metalnessMap]) if (t) kit.tex(t);
    const im = new THREE.InstancedMesh(g.clone(), mat, matrices.length);
    matrices.forEach((mx, j) => im.setMatrixAt(j, mx));
    im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); kit.obj(im);
  });
  return true;
}
// --- St Pancras crypt scan (brick vaults, metres; cut by tools/pipeline/py/scan_cut.py) + the dwarf-king monument (1 m tall: scale = height)
import cryptTomb from '../assets/env/crypt_tomb.glb';
import cryptApse from '../assets/env/crypt_apse.glb';
import cryptTablets from '../assets/env/crypt_tablets.glb';
import warrior from '../assets/env/warrior.glb';
import skull from '../assets/env/skull.glb';
import femur from '../assets/env/femur.glb';
Object.assign(SRC, { cryptTomb, cryptApse, cryptTablets, warrior, skull, femur });
// --- the church modules (Monastery Nave): bay pieces cut from the supplied church by tools/pipeline/py/church_cut.py
const CHURCH = { chPier, chBay, chNaveVault, chNaveArch, chAisleVault, chAisleArch, chAisleWall, chAislePier, chApse, chAltar, chCross, chPew, chChandelier, chGlassB };
// decimated twins for far bays (church_cut.py --lod=0.28, the nave bay 0.65: its window heads must stay round)
import chPierLo from '../assets/env/ch_pier_lo.glb';
import chBayLo from '../assets/env/ch_bay_lo.glb';
import chNaveVaultLo from '../assets/env/ch_navevault_lo.glb';
import chNaveArchLo from '../assets/env/ch_navearch_lo.glb';
import chAisleVaultLo from '../assets/env/ch_aislevault_lo.glb';
import chAisleArchLo from '../assets/env/ch_aislearch_lo.glb';
import chAisleWallLo from '../assets/env/ch_aislewall_lo.glb';
import chAislePierLo from '../assets/env/ch_aislepier_lo.glb';
import chPewLo from '../assets/env/ch_pew_lo.glb';
import chChandelierLo from '../assets/env/ch_chandelier_lo.glb';
import angelLo from '../assets/env/angel_lo.glb';
Object.assign(CHURCH, { chPierLo, chBayLo, chNaveVaultLo, chNaveArchLo, chAisleVaultLo, chAisleArchLo, chAisleWallLo, chAislePierLo, chPewLo, chChandelierLo });
export const CHURCH_KEYS = Object.keys(CHURCH);
Object.assign(SRC, CHURCH, { angelLo });
// Raw parts of a prop ([{ g, m }], shared — clone before use); null until it is loaded.
export const glbParts = (k) => cache[k] ?? null;
// Run cb once every key is loaded (polls; `alive()` false cancels, e.g. the location was disposed first).
export function whenGlb(keys, cb, alive = () => true) {
  if (keys.every(glbReady)) { cb(); return; }
  const poll = () => { if (!alive()) return; if (keys.every(glbReady)) cb(); else setTimeout(poll, 60); };
  setTimeout(poll, 60);
}
