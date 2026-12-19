// The Grand Bell portal: opens where a location's grand boss falls. Step in (□ / F) to travel to the next location.
import * as THREE from 'three';

export const PORTAL = { grandAt: 2, radius: 3.2, grandHp: 2 };   // the 2nd boss of every location is the grand one

export function makePortalRender(scene) {
  const g = new THREE.Group(); g.visible = false; scene.add(g);
  const ringM = new THREE.MeshBasicMaterial({ color: 0xffd77a, toneMapped: false });
  const voidM = new THREE.MeshBasicMaterial({ color: 0x08020c, side: THREE.DoubleSide });
  const swirlM = new THREE.MeshBasicMaterial({ color: 0xb07aff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const beamM = new THREE.MeshBasicMaterial({ color: 0xffd77a, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.16, 6, 48), ringM); ring.position.y = 3; g.add(ring);
  const inner = new THREE.Mesh(new THREE.CircleGeometry(2.45, 40), voidM); inner.position.y = 3; g.add(inner);
  const swirls = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.RingGeometry(0.5 + i * 0.6, 0.75 + i * 0.6, 40, 1, 0, Math.PI * 1.3), swirlM); m.position.y = 3; m.position.z = 0.02 * (i + 1); g.add(m); return m; });
  const spikes = []; for (let i = 0; i < 8; i++) { const s = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.9, 4), ringM); const a = (i / 8) * Math.PI * 2; s.position.set(Math.cos(a) * 2.95, 3 + Math.sin(a) * 2.95, 0); s.rotation.z = a - Math.PI / 2; g.add(s); spikes.push(s); }
  const base = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 0.3, 10), new THREE.MeshStandardMaterial({ color: 0x2a2228, roughness: 0.8, flatShading: true })); base.position.y = 0.15; g.add(base);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 2.4, 40, 16, 1, true), beamM); beam.position.y = 20; g.add(beam);
  let t = 0;
  return {
    update(dt, p, camX, camZ) {
      g.visible = !!p; if (!p) return;
      t += dt; const k = Math.min(1, (p.t ?? 1) / 1.2);
      g.position.set(p.x, p.y, p.z); g.scale.setScalar(0.2 + 0.8 * k);
      g.rotation.y = Math.atan2(camX - p.x, camZ - p.z);   // always faces the viewer
      swirls.forEach((s, i) => { s.rotation.z = t * (1.2 + i * 0.7) * (i % 2 ? -1 : 1); });
      ring.rotation.z = t * 0.3; spikes.forEach((s, i) => { s.scale.setScalar(1 + 0.15 * Math.sin(t * 4 + i)); });
      beamM.opacity = 0.12 + 0.06 * Math.sin(t * 2);
    },
  };
}
