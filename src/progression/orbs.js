// XP orbs: pooled, merged when the pool is full, magnet pull, one InstancedMesh draw call.
import * as THREE from 'three';

const MAX = 360, BASE_MAGNET = 4.5, PICK = 0.9, HOME_AFTER = 2.5;   // RoR-style: orbs fly to you on their own, magnet just makes it instant

export function makeOrbs(scene) {
  const list = Array.from({ length: MAX }, () => ({ active: false }));
  const geo = new THREE.OctahedronGeometry(0.26, 0);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), MAX);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
  mesh.frustumCulled = false; scene.add(mesh);
  const halo = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), MAX);
  halo.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3); halo.frustumCulled = false; scene.add(halo);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  let t = 0;
  return {
    list,
    drop(x, y, z, value) {
      let o = list.find((k) => !k.active);
      if (!o) { // merge into the nearest orb
        let best = null, bd = 1e9; for (const k of list) { const d = (k.x - x) ** 2 + (k.z - z) ** 2; if (d < bd) { bd = d; best = k; } }
        best.value += value; return;
      }
      Object.assign(o, { active: true, x, y: y + 0.6, z, vx: (Math.random() - 0.5) * 3, vy: 3 + Math.random() * 2, vz: (Math.random() - 0.5) * 3, value, pulled: false, age: 0, seed: Math.random() * 6 });
    },
    reset() { for (const o of list) o.active = false; },
    // returns xp collected this tick
    update(dt, player, magnetPct = 0) {
      t += dt; let got = 0; const R = BASE_MAGNET * (1 + magnetPct);
      for (const o of list) {
        if (!o.active) continue;
        o.age += dt;
        const dx = player.x - o.x, dy = player.y + 0.45 - o.y, dz = player.z - o.z, d = Math.hypot(dx, dy, dz);   // waist height: never flies into the camera
        if ((d < R && o.age > 0.35) || o.age > HOME_AFTER) o.pulled = true;
        if (o.pulled) {
          const sp = (d < R ? 9 : 14) + o.age * 6; o.x += dx / d * sp * dt; o.y += dy / d * sp * dt; o.z += dz / d * sp * dt;
          if (d < PICK) { got += o.value; o.active = false; }
        } else {
          o.vy -= 14 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.vx *= 0.96; o.vz *= 0.96;
          if (o.y < 0.45) { o.y = 0.45; o.vy = 0; }
        }
      }
      let i = 0;
      for (const o of list) {
        if (!o.active) continue;
        const big = o.value > 40, sc = big ? 1.6 : o.value > 12 ? 1.2 : 0.85;
        q.setFromEuler(e.set(0, t * 2 + o.seed, 0.3));
        m4.compose(v.set(o.x, o.y + (o.pulled ? 0 : Math.sin(t * 3 + o.seed) * 0.08), o.z), q, s.set(sc, sc * 1.3, sc));
        mesh.setMatrixAt(i, m4); mesh.setColorAt(i, big ? c.set(0x3ff0e0) : c.set(0x46ff8a)); halo.setMatrixAt(i, m4); halo.setColorAt(i, c); i++;
      }
      mesh.count = halo.count = i; mesh.instanceMatrix.needsUpdate = halo.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = halo.instanceColor.needsUpdate = true;
      return got;
    },
  };
}
