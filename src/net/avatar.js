// The partner, as seen by the other player: the huntress in the long coat, rigged (tools/pipeline/py/partner.py) and posed every frame by
// partnerPose.js: strides tied to the real speed, aim, recoil, cuts, jumps, dashes. She carries the weapon the partner really holds.
// A fallen partner is a body on the floor under a dark crimson mark; raised, she gets back up.
import * as THREE from 'three';
import { gltfLoader } from '../core/gltf.js';
import { assetBuffer } from '../core/assets.js';
import { WEAPONS } from '../data/weapons.js';
import { glbTemplate } from '../combat/vmGlb.js';
import { makePartnerPose, BONES } from './partnerPose.js';
import partnerGlb from '../assets/partner.glb';

const HEIGHT = 1.8;

// The held weapon in world size: geometry of the viewmodel's GLB with plain materials (the physical ones are for a gun 40 cm from the eye)
function makeHeld(parent) {
  const g = new THREE.Group(); parent.add(g); const made = {}; let id = null, cur = null;
  const plain = new Map(), matOf = (m) => { let q = plain.get(m); if (!q) plain.set(m, q = new THREE.MeshStandardMaterial({ map: m.map ?? null, color: m.color ?? 0x888888, metalness: Math.min(0.55, m.metalness ?? 0), roughness: Math.max(0.35, m.roughness ?? 0.5), emissive: m.emissive ?? 0, emissiveMap: m.emissiveMap ?? null, emissiveIntensity: Math.min(0.8, m.emissiveIntensity ?? 0) })); return q; };
  function build(w) {
    const W = WEAPONS[w], tpl = glbTemplate(w), blade = W.slot === 2, o = new THREE.Group(); o.userData.stub = !tpl;
    if (tpl) {
      const c = tpl.scene.clone(true); c.traverse((m) => { if (m.isMesh) { m.material = matOf(m.material); m.frustumCulled = false; m.castShadow = true; } }); c.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(c); c.scale.multiplyScalar(blade ? 0.92 / Math.max(0.2, b.max.y) : (W.slot === 1 ? 0.3 : 0.62) / Math.max(0.1, -b.min.z)); o.add(c);
    } else {
      const m = new THREE.MeshStandardMaterial({ color: blade ? 0xb8bcc8 : 0x2a2a30, metalness: 0.5, roughness: 0.4 }), L = blade ? 1 : W.slot === 1 ? 0.3 : 0.7;
      const q = new THREE.Mesh(new THREE.BoxGeometry(blade ? 0.015 : 0.04, blade ? L : 0.06, blade ? 0.05 : L), m); if (blade) q.position.y = L / 2 + 0.05; else q.position.set(0, 0.04, -L / 2 + 0.05); o.add(q);
    }
    return o;
  }
  return { g, set(w) {
    if (w === id && !(cur?.userData.stub && glbTemplate(w))) return;
    id = w; if (cur) g.remove(cur); if (!WEAPONS[w]) { cur = null; return; }
    if (!made[w] || (made[w].userData.stub && glbTemplate(w))) made[w] = build(w); cur = made[w]; g.add(cur);
  } };
}

export function makeAvatar(scene) {
  const g = new THREE.Group(); g.visible = false;
  const body = new THREE.Group(); g.add(body);
  const glow = new THREE.MeshBasicMaterial({ color: 0xff3048, transparent: true, opacity: 0.9, depthWrite: false });
  const sigil = new THREE.Mesh(new THREE.OctahedronGeometry(0.11), glow); sigil.position.y = 2.25; g.add(sigil);
  // over the fallen: a tall dim shaft and a ring on the floor, seen across a nave
  const mark = new THREE.MeshBasicMaterial({ color: 0xa00818, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.3, 5, 10, 1, true), mark); shaft.position.y = 2.5; shaft.visible = false; g.add(shaft);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 4, 32), glow); ring.rotation.x = Math.PI / 2; ring.position.y = 0.05; ring.visible = false; g.add(ring);
  // stand-in until the GLB arrives: a dark silhouette of the same size
  const stub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.4, HEIGHT, 8), new THREE.MeshStandardMaterial({ color: 0x2a2428, roughness: 0.9 }));
  stub.position.y = HEIGHT / 2; body.add(stub);
  const held = makeHeld(body), mats = []; let rig = null;
  assetBuffer(partnerGlb).then((buf) => gltfLoader().parse(buf, '', (gltf) => {
    const s = gltf.scene, bones = {}, rest = {}, q0 = {}; s.updateMatrixWorld(true);
    s.traverse((o) => {
      if (o.isBone && BONES.includes(o.name)) bones[o.name] = o;
      if (!o.isMesh) return;
      const m = o.material; m.side = THREE.FrontSide; m.transparent = false; m.metalness = Math.min(m.metalness, 0.4);
      if (m.map) { m.emissiveMap = m.map; m.emissive = new THREE.Color(0xb0a098); }   // readable in the dark naves
      mats.push(m); o.frustumCulled = false; o.castShadow = true;
    });
    for (const b of BONES) { rest[b] = bones[b].getWorldPosition(new THREE.Vector3()); q0[b] = bones[b].getWorldQuaternion(new THREE.Quaternion()); }
    const pq = (b) => (bones[b].parent.isBone ? null : bones[b].parent.getWorldQuaternion(new THREE.Quaternion()));
    rig = { bones, q0, rest, pose: makePartnerPose(rest), rootQ: pq('hips').invert(), rootM: bones.hips.parent.matrixWorld.clone().invert() };
    body.remove(stub); body.add(s);
  })).catch((e) => console.warn('partner', e));
  scene.add(g);
  const qw = {}; for (const b of BONES) qw[b] = new THREE.Quaternion(); const qi = new THREE.Quaternion();
  function apply() {   // model-space rotations → local bone quaternions
    const { bones, q0, pose, rootQ, rootM } = rig;
    for (const b of BONES) {
      qw[b].copy(pose.D[b]).multiply(q0[b]); const o = bones[b], p = o.parent;
      if (b === 'hips') { o.quaternion.copy(rootQ).multiply(qw[b]); o.position.copy(pose.P.hips).applyMatrix4(rootM); }
      else o.quaternion.copy(qi.copy(qw[p.name]).invert()).multiply(qw[b]);
    }
    held.g.position.copy(pose.weapon.p); held.g.quaternion.copy(pose.weapon.q);
  }
  const s = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, t: 0, alive: null, on: false, n: -1, nx: 0, ny: 0, nz: 0, vx: 0, vz: 0, age: 0, act: null, cast: null, stale: 0 };
  const snap = (P) => Object.assign(s, { x: P.x, y: P.y, z: P.z, nx: P.x, ny: P.y, nz: P.z, vx: 0, vz: 0, age: 0 });
  return {
    group: g, get rig() { return rig; }, state: s,
    // 20 poses a second arrive over the network: between them the partner is carried on along their last velocity, then eased
    update(dt, P) {
      if (!P || !P.present) { g.visible = false; s.on = false; return; }
      g.visible = true; s.t += dt;
      const alive = !!P.alive; if (!s.on || alive !== s.alive || Math.hypot(P.x - s.x, P.z - s.z) > 8) { snap(P); if (!s.on) { s.yaw = P.yaw; s.act = P.act; s.cast = P.cast; } }
      s.on = true; s.alive = alive; s.age += dt;
      const fresh = P.n !== undefined ? P.n !== s.n : P.x !== s.nx || P.z !== s.nz || s.age > 0.1;
      if (fresh) {
        const T = Math.max(0.03, Math.min(0.2, s.age)), k = 0.6; let vx = (P.x - s.nx) / T, vz = (P.z - s.nz) / T; const v = Math.hypot(vx, vz); if (v > 60) { vx = vz = 0; }
        s.vx += (vx - s.vx) * k; s.vz += (vz - s.vz) * k; if (v < 0.05) s.vx = s.vz = 0; Object.assign(s, { n: P.n, nx: P.x, ny: P.y, nz: P.z, age: 0 });
      }
      const ex = Math.min(s.age, 0.09), k = 1 - Math.exp(-dt * 13), px = s.x, pz = s.z;
      s.x += s.vx * dt; s.z += s.vz * dt; s.x += (s.nx + s.vx * ex - s.x) * k; s.z += (s.nz + s.vz * ex - s.z) * k; s.y += (P.y - s.y) * (1 - Math.exp(-dt * 18));
      if (s.age > 0.25) s.vx = s.vz = 0;   // silence on the line: stop, do not run off
      if (alive) { let dy = P.yaw - s.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); s.yaw += dy * k; s.pitch += (P.pitch - s.pitch) * k; if (P.weapon) s.weapon = P.weapon; }   // a body keeps lying the way it fell
      const mx = s.x - px, mz = s.z - pz, dist = Math.hypot(mx, mz), c = Math.cos(s.yaw), n = Math.sin(s.yaw), id = s.weapon ?? 'sayo', W = WEAPONS[id];
      const act = s.act !== undefined && P.act !== undefined && P.act !== s.act, cast = s.cast !== undefined && P.cast !== undefined && P.cast !== s.cast; s.act = P.act; s.cast = P.cast;
      g.position.set(s.x, s.y, s.z); g.rotation.y = s.yaw; held.set(id);
      if (rig && dt > 0) {
        rig.pose.step({ dt, dist, lx: (mx * c - mz * n) / dt, lz: (mx * n + mz * c) / dt, pitch: s.pitch, ground: P.onGround !== false, dash: !!P.dashing, dead: !alive, kind: W?.slot === 2 ? 'blade' : W?.slot === 3 ? 'heavy' : 'gun', act, cast, firing: !!P.firing });
        apply();
      }
      // the fall: knees first, then flat on the back; the same way up again
      const d = rig ? rig.pose.state.dead : alive ? 0 : 1, f = alive ? d * d * (3 - 2 * d) : d * d;
      body.rotation.x = f * 1.55; body.position.set(0, f * 0.06 - Math.sin(Math.min(1, d) * Math.PI) * (alive ? 0.36 : 0.12), -f * 0.75);
      const tint = P.sande && alive ? 0x3a9ab0 : 0xb0a098; for (const m of mats) if (m.emissiveMap) m.emissive.setHex(tint);
      const pulse = 0.5 + 0.5 * Math.sin(s.t * 2.4); sigil.rotation.y = s.t * 2; sigil.position.y = (alive ? 2.25 : 1.1) + Math.sin(s.t * 2.5) * 0.06; sigil.scale.setScalar(alive ? 1 : 1.7);
      glow.color.setHex(alive ? 0xff3048 : 0x8a0614); shaft.visible = ring.visible = !alive; mark.opacity = 0.08 + 0.07 * pulse; ring.scale.setScalar(1 + 0.08 * pulse);
    },
  };
}
