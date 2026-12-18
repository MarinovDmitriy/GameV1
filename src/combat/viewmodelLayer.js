// First-person weapon layer: own scene + camera (never clips into walls), procedural animation:
// bob & sway, recoil per shot, blade swings, magazine "cycle" flourish (zero downtime), swap lower/raise, muzzle flash.
import * as THREE from 'three';
import { buildViewmodel } from './viewmodels.js';
import { glowTexture } from '../world/textures.js';

export function makeViewmodelLayer() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(70, 1, 0.01, 10);
  scene.add(new THREE.HemisphereLight(0x8a80b0, 0x2a2018, 1.5));
  const key = new THREE.DirectionalLight(0x9aa4d8, 0.9); key.position.set(-1, 2, 1); scene.add(key);
  const warm = new THREE.PointLight(0xffa048, 1.2, 3, 1.5); warm.position.set(0.5, 0.1, -0.2); scene.add(warm);
  const flashLight = new THREE.PointLight(0xffc070, 0, 2.5, 2); scene.add(flashLight);
  const root = new THREE.Group(); scene.add(root);
  const cache = {}; let cur = null, curId = null;
  const flashMat = new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffd090, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  const flashes = [new THREE.Sprite(flashMat), new THREE.Sprite(flashMat.clone())];
  flashes.forEach((f) => { f.visible = false; f.scale.setScalar(0.22); scene.add(f); });

  const st = { recoil: 0, swing: 0, swingDir: 1, cycle: 0, swap: 0, flashT: 0, hand: 0, swayX: 0, swayY: 0 };
  const base = new THREE.Vector3(), tmp = new THREE.Vector3();

  function equip(id) {
    if (curId === id) return;
    if (cur) root.remove(cur.group);
    cur = cache[id] ?? (cache[id] = buildViewmodel(id));
    cur.basePos = cur.basePos ?? cur.group.position.clone();
    cur.baseRot = cur.baseRot ?? cur.group.rotation.clone();
    curId = id; root.add(cur.group); st.swap = 1;
  }
  return {
    scene, camera, equip,
    get current() { return curId; },
    shot(weapon) {
      if (!cur) return;
      if (cur.kind === 'blade') { st.swing = 1; st.swingDir = -st.swingDir; return; }
      st.recoil = Math.min(1.6, st.recoil + (weapon.kind === 'pellets' ? 1.4 : weapon.rate > 8 ? 0.45 : 1));
      st.hand = (st.hand + 1) % (cur.muzzles.length || 1);
      st.flashT = 0.05;
    },
    cycle() { st.cycle = 1; },
    swap() { st.swap = 1; },
    // world-space muzzle position for tracers: muzzle in vm-camera space mapped onto the main camera
    muzzleWorld(mainCam, out) {
      const mz = cur?.muzzles?.[st.hand] ?? cur?.group;
      if (!mz) return out.copy(mainCam.position);
      mz.getWorldPosition(tmp);                     // in vm scene == camera space (vm camera at origin)
      return out.copy(tmp).applyMatrix4(mainCam.matrixWorld);
    },
    update(dt, p, lookDX, lookDY, aspect) {
      if (camera.aspect !== aspect) { camera.aspect = aspect; camera.updateProjectionMatrix(); }
      if (!cur) return;
      st.recoil = Math.max(0, st.recoil - dt * 9); st.swing = Math.max(0, st.swing - dt * 5.5);
      st.cycle = Math.max(0, st.cycle - dt * 3.2); st.swap = Math.max(0, st.swap - dt * 5); st.flashT -= dt;
      st.swayX += (-lookDX * 0.9 - st.swayX) * Math.min(1, dt * 10); st.swayY += (lookDY * 0.9 - st.swayY) * Math.min(1, dt * 10);
      const bobA = p.onGround ? Math.min(1, p.speedNow / 7.5) : 0;
      const g = cur.group;
      base.copy(cur.basePos);
      g.position.set(base.x + Math.cos(p.bobT) * 0.012 * bobA + st.swayX * 0.05, base.y + Math.abs(Math.sin(p.bobT)) * 0.014 * bobA - st.swap * 0.35 + st.swayY * 0.04 - (p.onGround ? 0 : 0.02),
        base.z + st.recoil * 0.05);
      g.rotation.set(cur.baseRot.x + st.recoil * 0.09, cur.baseRot.y + st.swayX * 0.15, cur.baseRot.z);
      if (cur.kind === 'blade' && st.swing > 0) {
        const k = 1 - st.swing, arc = Math.sin(k * Math.PI);
        g.rotation.z += st.swingDir * (k - 0.5) * 2.2; g.rotation.x -= arc * 0.7; g.position.x -= st.swingDir * (k - 0.5) * 0.3; g.position.z -= arc * 0.1;
      }
      if (st.cycle > 0 && cur.kind === 'gun') g.rotation.z += Math.sin((1 - st.cycle) * Math.PI) * 0.35;   // flourish
      flashes.forEach((f, i) => {
        const mz = cur.muzzles?.[i];
        f.visible = st.flashT > 0 && !!mz && i === st.hand;
        if (f.visible) { mz.getWorldPosition(f.position); f.material.rotation = Math.random() * 6; f.scale.setScalar(0.16 + Math.random() * 0.1); }
      });
      flashLight.intensity = st.flashT > 0 ? 2.5 : 0; if (st.flashT > 0) flashLight.position.copy(flashes[st.hand].position);
    },
  };
}
