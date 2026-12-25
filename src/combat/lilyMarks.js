// SAYONARA's petals on the bodies he is saying goodbye to: a spider lily grows out of the chest petal by petal and turns its face to the hunter.
// One InstancedMesh, no allocation per frame. Marks come from judge.js (Map body → { n }).
import * as THREE from 'three';
const MAX = 240, FULL = 15;
export function makeLilyMarks(scene) {
  const L = 0.42, g = new THREE.PlaneGeometry(0.062, L, 2, 12), p = g.attributes.position, col = new Float32Array(p.count * 3);   // long and narrow: up out of the heart, over, and curled back on itself
  for (let i = 0; i < p.count; i++) {
    const k = p.getY(i) / L + 0.5, a = k * k * 3.6, mid = Math.abs(p.getX(i)) < 1e-4, w = Math.sin(Math.PI * Math.min(1, 0.06 + k * 0.92)) * (1 + 0.16 * Math.sin(k * 31));
    p.setXYZ(i, p.getX(i) * w, 0.02 + 0.30 * Math.sin(Math.min(a, 1.9)) * (0.35 + 0.65 * k), 0.03 + 0.17 * k - 0.16 * (1 - Math.cos(a)) - (mid ? 0.012 * w : 0));
    const c = mid ? 0.45 : 1, r = 0.06 + 0.94 * Math.min(1, k * 1.7); col.set([0.50 * r * c, 0.012 * r, 0.030 * r], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0x160002, roughness: 0.34, side: THREE.DoubleSide }), MAX); mesh.frustumCulled = false; mesh.count = 0; mesh.visible = false; scene.add(mesh);
  const O = new THREE.Object3D(), H = new THREE.Object3D(), Q = new THREE.Quaternion(), T = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), Xa = new THREE.Vector3(1, 0, 0);
  return { mesh, reset() { mesh.count = 0; mesh.visible = false; },
    update(t, marks, cam) {
      let i = 0;
      for (const [m, k] of marks.map) {
        if (k.n < 1 || !m.active) continue; const dx = cam.x - m.x, dz = cam.z - m.z, d = Math.hypot(dx, dz) || 1, r = (m.radius ?? 0.5) * 0.9, s = Math.min(2.6, 0.55 + (m.height ?? 1.8) * 0.22) * (0.8 + 0.2 * k.n / FULL);
        H.position.set(m.x + dx / d * r, m.y + (m.height ?? 1.8) * 0.72, m.z + dz / d * r); H.lookAt(cam.x, cam.y, cam.z);
        for (let j = 0; j < k.n && i < MAX; j++) {
          const in2 = j >= 8, a = in2 ? (j - 8) / 7 * 6.283 + 0.4 : j / 8 * 6.283, young = k.n - j < 1.5 ? 0.75 : 1;
          Q.setFromAxisAngle(Z, a + 0.05 * Math.sin(t * 1.7 + j) + 0.22 * Math.sin(j * 7.3)); T.setFromAxisAngle(Xa, 0.28 * Math.sin(j * 4.1) + (in2 ? 0.55 : 0)); Q.multiply(T); O.quaternion.copy(H.quaternion).multiply(Q); O.position.copy(H.position); O.scale.setScalar(s * young * (in2 ? 0.68 : 1) * (1 + 0.04 * Math.sin(t * 2.4 + j * 1.3))); O.updateMatrix(); mesh.setMatrixAt(i++, O.matrix);
        }
      }
      mesh.count = i; mesh.visible = i > 0; if (i) mesh.instanceMatrix.needsUpdate = true;
    } };
}
