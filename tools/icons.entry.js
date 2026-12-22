// Weapon icon stand (bundled by tools/icons.mjs): each weapon model alone, side view, normals + alpha, orthographic.
import * as THREE from 'three';
import { makeViewmodelLayer } from '../src/combat/viewmodelLayer.js';
const S = 512, TOP = new Set(['crossbow']);   // seen from above: the bow limbs are the silhouette
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setSize(S, S); renderer.setClearColor(0x000000, 0);
document.body.appendChild(renderer.domElement);
const L = makeViewmodelLayer();
const P = { onGround: true, speedNow: 0, bobT: 0 };
window.__equip = (id) => { L.equip(id); for (let i = 0; i < 30; i++) L.update(1 / 60, P, 0, 0, 1); return !!window.__VM.cur?.glb || window.__VM.cur?.kind === 'melee'; };
window.__icon = (id, melee) => {
  L.equip(id); for (let i = 0; i < 5; i++) L.update(1 / 60, P, 0, 0, 1);
  const c = window.__VM.cur;
  const src = melee ? c.blades[0].model : (c.hands ? c.hands[0].children[0] : c.pivot.children[0]);
  const obj = src.clone(true); obj.position.set(0, 0, 0); obj.rotation.set(0, 0, 0); obj.scale.set(Math.abs(obj.scale.x), Math.abs(obj.scale.y), Math.abs(obj.scale.z));
  const sc = new THREE.Scene(); sc.add(obj); obj.updateMatrixWorld(true);
  obj.traverse((o) => { if (o.isSkinnedMesh || (o.isMesh && (o.material?.blending === THREE.AdditiveBlending || o.material?.opacity < 0.5))) o.visible = false; });
  const box = new THREE.Box3(); obj.traverse((o) => { if (o.isMesh && o.visible) box.expandByObject(o); });
  const ctr = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
  const half = Math.max(sz.y, sz.z, sz.x) * 0.55;
  const cam = new THREE.OrthographicCamera(-half, half, half, -half, 0.001, 100);
  if (TOP.has(id)) { cam.position.set(ctr.x, ctr.y + 10, ctr.z); cam.up.set(-1, 0, 0); } else cam.position.set(ctr.x + 10, ctr.y, ctr.z);
  cam.lookAt(ctr);   // from +X: model forward (-Z) points right, blade +Y up
  sc.overrideMaterial = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });
  renderer.render(sc, cam);
  return [sz.x, sz.y, sz.z].map((v) => +v.toFixed(3));
};
window.__ready = true;
