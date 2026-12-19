// The partner, as seen by the other player: a hooded hunter in a long coat with a floating crimson sigil overhead.
import * as THREE from 'three';

export function makeAvatar(scene) {
  const g = new THREE.Group(); g.visible = false;
  const coat = new THREE.MeshStandardMaterial({ color: 0x4a3540, roughness: 0.8, flatShading: true, emissive: 0x24101a });
  const trim = new THREE.MeshStandardMaterial({ color: 0xc0283a, roughness: 0.5, flatShading: true, emissive: 0x7a0c18 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x8a8f9a, roughness: 0.35, metalness: 0.8, flatShading: true });
  const glow = new THREE.MeshBasicMaterial({ color: 0xff3048 });
  const add = (geo, mat, x, y, z, parent = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  add(new THREE.ConeGeometry(0.5, 1.25, 7), coat, 0, 0.62, 0);                       // coat skirt
  add(new THREE.CylinderGeometry(0.26, 0.36, 0.6, 7), coat, 0, 1.32, 0);             // torso
  add(new THREE.CylinderGeometry(0.4, 0.4, 0.06, 7), trim, 0, 1.02, 0);              // sash
  add(new THREE.CylinderGeometry(0.52, 0.52, 0.05, 7), trim, 0, 0.04, 0);            // coat hem
  add(new THREE.BoxGeometry(0.06, 0.62, 0.02), trim, 0, 1.32, -0.33);                // chest stripe
  const head = new THREE.Group(); head.position.set(0, 1.72, 0); g.add(head);
  add(new THREE.ConeGeometry(0.27, 0.56, 6), coat, 0, 0.06, 0.02, head);             // hood
  add(new THREE.BoxGeometry(0.08, 0.03, 0.02), glow, -0.07, -0.02, -0.2, head);     // eyes
  add(new THREE.BoxGeometry(0.08, 0.03, 0.02), glow, 0.07, -0.02, -0.2, head);
  const arm = new THREE.Group(); arm.position.set(0.3, 1.45, 0); g.add(arm);
  add(new THREE.CylinderGeometry(0.07, 0.07, 0.55, 5), coat, 0, -0.2, -0.1, arm).rotation.x = 1.1;
  add(new THREE.BoxGeometry(0.09, 0.14, 0.55), metal, 0, -0.32, -0.45, arm);          // gun
  const sigil = add(new THREE.OctahedronGeometry(0.22), glow, 0, 2.45, 0);
  const ring = add(new THREE.TorusGeometry(0.55, 0.025, 4, 24), glow, 0, 0.05, 0); ring.rotation.x = Math.PI / 2;
  scene.add(g);
  const s = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, t: 0, dead: null };
  return {
    group: g,
    // target pose comes from the network; smooth towards it every frame
    update(dt, P) {
      if (!P || !P.present) { g.visible = false; return; }
      g.visible = true; s.t += dt;
      const k = Math.min(1, dt * 14);
      if (Math.hypot(P.x - s.x, P.z - s.z) > 8) Object.assign(s, { x: P.x, y: P.y, z: P.z });
      s.x += (P.x - s.x) * k; s.y += (P.y - s.y) * k; s.z += (P.z - s.z) * k;
      let dy = P.yaw - s.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); s.yaw += dy * k; s.pitch += (P.pitch - s.pitch) * k;
      g.position.set(s.x, s.y, s.z); g.rotation.y = s.yaw;
      head.rotation.x = s.pitch * 0.6; arm.rotation.x = s.pitch + (P.firing ? Math.sin(s.t * 40) * 0.05 : 0);
      sigil.rotation.y = s.t * 2; sigil.position.y = 2.45 + Math.sin(s.t * 2.5) * 0.08;
      const dead = !P.alive;
      if (dead !== s.dead) {
        s.dead = dead;
        for (const mt of [coat, trim, metal, glow]) { mt.transparent = dead; mt.opacity = dead ? 0.35 : 1; }
        glow.color.setHex(dead ? 0x8a8f9a : 0xff3048); ring.visible = dead;
      }
    },
  };
}
