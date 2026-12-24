// World-space effects of the v0.16 arsenal and statuses: Monstrance beam, Longinus lance, Corvid Rings in flight, Leviathan chain,
// burning / shackled bodies. Spread into main's combatFx; call `weaponFxUpdate(dt, mobs, player)` once per rendered frame.
import * as THREE from 'three';
import * as meleeModels from './melee/models.js';

export function makeWeaponFx({ fx, vm, scene, camera, rig, hud, getPlayer }) {
  const muzzle = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const eye = () => rig.eye ?? camera.position;
  const getMuzzle = () => { camera.updateMatrixWorld(); vm.muzzleWorld(camera, muzzle); return muzzle; };
  // --- beam: two additive tubes stretched from the muzzle to the hit point
  const tube = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true); tube.translate(0, 0.5, 0);
  const mat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const core = new THREE.Mesh(tube, mat(0xd03a14, 0.9)), halo = new THREE.Mesh(tube, mat(0x8a1408, 0.35));
  const beam = new THREE.Group(); beam.add(core, halo); beam.visible = false; beam.frustumCulled = core.frustumCulled = halo.frustumCulled = false; scene.add(beam);
  let beamT = 0, beamLen = 0, beamFocus = 0, beamHit = false, time = 0;
  // --- rings in flight
  const rings = [];
  const ringMesh = () => {
    const m = meleeModels.buildRingMesh?.(); if (m) return m;
    return new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.05, 6, 28).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xb8bcc8, metalness: 0.9, roughness: 0.25, emissive: 0x300008 }));
  };
  const pool = [];
  return {
    railCharge(k) { vm.setCharge?.(k); if (k > 0.98 && Math.random() < 0.4) { const m = getMuzzle(); fx.emit(m.x, m.y, m.z, (Math.random() - 0.5) * 2, Math.random() * 2, (Math.random() - 0.5) * 2, 0.07, 0xffe0a0, 0.25, { a: 0.9 }); } },
    focus(k, firing) { vm.setFocus?.(k, firing); beamFocus = k; },
    beam(d, len, k, hit) { beamT = 0.1; beamLen = len; beamFocus = k; beamHit = hit; },
    lance(d, len, k, hit) {   // Longinus: a gold-white line that hangs in the air, wider the longer it was charged
      const m = getMuzzle(), e = eye(), L = Math.min(len, 90), x = e.x + d[0] * L, y = e.y + d[1] * L, z = e.z + d[2] * L;
      for (let i = 0; i < 2 + Math.round(4 * k); i++) { const j = 0.03 * i; fx.line(m.x + j, m.y - j, m.z, x + j * 3, y - j, z, i % 2 ? 0xffb040 : 0xfff2d0, 0.18 + 0.3 * k); }
      for (let i = 2; i < 26; i++) { const t = i * 1.6; fx.emit(e.x + d[0] * t, e.y + d[1] * t - 0.05, e.z + d[2] * t, (Math.random() - 0.5) * 1.5, Math.random() * 1.5, (Math.random() - 0.5) * 1.5, 0.08 + 0.1 * k, i % 3 ? 0xffc860 : 0xffffff, 0.5 + 0.4 * k, { drag: 2, a: 0.9 }); }
      const p = getPlayer(); if (p) p.fovKick = Math.max(p.fovKick, 3 + 6 * k);
      if (hit) hud.hitmarker(k > 0.95);
    },
    chain(m) {   // Leviathan: iron links from the muzzle to the body, dragged taut
      const s = getMuzzle(), ty = m.y + m.height * 0.55, n = Math.min(26, Math.ceil(Math.hypot(m.x - s.x, m.z - s.z) * 1.6));
      fx.line(s.x, s.y, s.z, m.x, ty, m.z, 0x9aa0a8, 0.28);
      for (let i = 1; i < n; i++) { const t = i / n; fx.emit(s.x + (m.x - s.x) * t, s.y + (ty - s.y) * t - Math.sin(t * Math.PI) * 0.12, s.z + (m.z - s.z) * t, 0, -0.4, 0, 0.07, i % 2 ? 0xc8ccd4 : 0x5a5e66, 0.3, { a: 0.95 }); }
      fx.sparks(m.x, ty, m.z, 0xffd0a0, 6, 5);
    },
    shackle(m) { for (let i = 0; i < 10; i++) { const t = (i / 10) * 6.283, r = m.radius + 0.35; fx.emit(m.x + Math.cos(t) * r, m.y + 0.25, m.z + Math.sin(t) * r, 0, 0.6, 0, 0.12, i % 2 ? 0xb0b6c0 : 0xffd890, 0.8, { a: 0.9 }); } },
    ringThrow(x, y, z, ex, ez, t, hand) {
      const mesh = pool.pop() ?? ringMesh(); mesh.visible = true; scene.add(mesh); const r = getPlayer(), s = hand ? -0.35 : 0.35, yaw = r?.yaw ?? 0;
      rings.push({ mesh, x: x + Math.cos(yaw) * s, z: z - Math.sin(yaw) * s, y, ex, ez, t: 0, T: t });
    },
    weaponFxReset() { for (const r of rings) { scene.remove(r.mesh); pool.push(r.mesh); } rings.length = 0; beam.visible = false; beamT = 0; },
    weaponFxUpdate(dt, mobs, cam) {
      time += dt;
      const e = eye();
      if ((beamT -= dt) > 0) {
        camera.getWorldDirection(b); getMuzzle(); a.copy(muzzle);
        b.multiplyScalar(beamLen).add(e); const x = b.x, y = b.y, z = b.z; b.sub(a); const L = b.length();
        beam.position.copy(a); beam.quaternion.setFromUnitVectors(up, b.normalize()); beam.visible = true;
        const w = 0.012 + 0.03 * beamFocus + 0.004 * Math.sin(time * 60);
        core.scale.set(w, L, w); halo.scale.set(w * 3.2, L, w * 3.2); halo.material.opacity = 0.22 + 0.25 * beamFocus;
        halo.material.color.setHSL(0.03 - 0.03 * beamFocus, 0.95, 0.3 + 0.08 * beamFocus);
        if (beamHit) { fx.emit(x, y, z, (Math.random() - 0.5) * 3, 1 + Math.random() * 3, (Math.random() - 0.5) * 3, 0.12 + 0.12 * beamFocus, Math.random() < 0.4 ? 0xffffff : 0xffb040, 0.3, { g: -6, a: 0.9 }); }
      } else beam.visible = false;
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i], P = getPlayer(); r.t += dt;
        const k = r.t / r.T; let x, z, y = r.y;
        if (k < 1) { const q = 1 - (1 - k) ** 2; x = r.x + (r.ex - r.x) * q; z = r.z + (r.ez - r.z) * q; }
        else { const q = Math.min(1, k - 1) ** 1.6; x = r.ex + (P.x - r.ex) * q; z = r.ez + (P.z - r.ez) * q; y = r.y + (P.y + 1.2 - r.y) * q; }
        r.mesh.position.set(x, y, z); r.mesh.rotation.y += dt * 34;
        fx.emit(x, y, z, 0, 0.2, 0, 0.16, k < 1 ? 0xffe0e6 : 0xd01830, 0.2, { a: 0.6 });
        if (k >= 2) { scene.remove(r.mesh); pool.push(r.mesh); rings.splice(i, 1); }
      }
      let budget = 8;    // flames on burning bodies: at most 8 new sprites a frame, the pool is shared with everything else
      for (const m of mobs.list) {
        if (budget <= 0) break;
        if (!m.active || m.state === 'dead' || m.hidden || !(m.burnT > 0)) continue;
        if (Math.random() > 0.2 + 0.08 * m.burnN || Math.hypot(m.x - e.x, m.z - e.z) > 45) continue;
        budget--; const t = Math.random() * 6.283, r = m.radius * 0.7;
        fx.emit(m.x + Math.cos(t) * r, m.y + Math.random() * m.height * 0.8, m.z + Math.sin(t) * r, 0, 1.6 + Math.random(), 0, 0.2 + 0.02 * m.burnN, Math.random() < 0.35 ? 0xffd060 : 0xff5a10, 0.4, { grow: -0.6, a: 0.75 });
      }
    },
  };
}
