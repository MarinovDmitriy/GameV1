// Weapon icon stand (bundled by tools/icons.mjs): each weapon model alone, side view, normals + alpha, orthographic.
import * as THREE from 'three';
import { makeViewmodelLayer } from '../src/combat/viewmodelLayer.js';
const S = 512, TOP = new Set(['crossbow']);   // seen from above: the bow limbs are the silhouette
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setSize(S, S); renderer.setClearColor(0x000000, 0);
document.body.appendChild(renderer.domElement);
const L = makeViewmodelLayer();
const P = { onGround: true, speedNow: 0, bobT: 0 };
window.__equip = (id) => { L.equip(id); for (let i = 0; i < 30; i++) L.update(1 / 60, P, 0, 0, 1); return !!window.__VM.cur?.glb || (id === 'unburied' ? window.__VM.cur?.fly.chains.length > 0 : window.__VM.cur?.kind === 'melee'); };
window.__icon = (id, melee) => {
  L.equip(id); for (let i = 0; i < 5; i++) L.update(1 / 60, P, 0, 0, 1);
  const c = window.__VM.cur;
  const src = melee ? c.blades[0].model : (c.hands ? c.hands[0].children[0] : c.pivot.children[0]);
  const obj = id === 'unburied' ? new THREE.Group() : src.clone(true); if (id === 'unburied') { const q = new THREE.Group(); c.group.traverse((m) => { if (m.isSkinnedMesh) q.add(new THREE.Mesh(m.geometry, m.material)); }); q.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, -1, 0))); obj.add(q); }   // the flying sword: a stiff copy, tip up
  obj.position.set(0, 0, 0); obj.rotation.set(0, 0, 0); obj.scale.set(Math.abs(obj.scale.x), Math.abs(obj.scale.y), Math.abs(obj.scale.z));
  if (c.chain) {   // Penance: lay chain and head out hanging from the (horizontal) handle
    const S0 = obj.scale.x, dy = 0.45, dz = -0.89, p = 0.0246, tip = 0.262;
    for (let i = 0; i < 5; i++) { const l = c.chain.links[i].clone(true); l.scale.setScalar(1); l.position.set(0, tip + dy * p * (i + 0.5), dz * p * (i + 0.5)); l.rotation.set(Math.atan2(dz, dy), i % 2 ? Math.PI / 2 : 0, 0, 'XYZ'); obj.add(l); }
    const h = c.chain.head.clone(true); h.scale.setScalar(1); h.position.set(0, tip + dy * p * 5, dz * p * 5); h.rotation.set(Math.atan2(dz, dy) + Math.PI, 0, 0); obj.add(h); void S0;
  }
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
