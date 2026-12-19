// Cheap torch lighting: instanced sconces + flames, ONE Points draw call for all glow halos,
// and a budget of 4 dynamic PointLights that track the torches nearest to the player (fade, no popping).
import * as THREE from 'three';
import { glowTexture } from './textures.js';

const LIGHTS = 4;

export function buildLighting(scene, torchSpots, candleSpots = []) {
  scene.background = new THREE.Color(0x0d0b12);
  scene.fog = new THREE.FogExp2(0x15111c, 0.012);              // violet haze: silhouettes stay readable
  const hemi = new THREE.HemisphereLight(0x8a80b0, 0x2a2018, 1.5); scene.add(hemi);
  const moon = new THREE.DirectionalLight(0x9aa4d8, 0.9); moon.position.set(-25, 50, 15); scene.add(moon);   // cold key → facet shading
  const fill = new THREE.DirectionalLight(0x6a3a2a, 0.35); fill.position.set(30, 10, -20); scene.add(fill);

  // sconces + flames
  const n = torchSpots.length;
  const sconce = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.08, 0.6, 5), new THREE.MeshStandardMaterial({ color: 0x1a1512, metalness: 0.6, roughness: 0.6, flatShading: true }), n);
  const flame = new THREE.InstancedMesh(new THREE.ConeGeometry(0.16, 0.5, 5), new THREE.MeshBasicMaterial({ color: 0xffb050 }), n);
  const m = new THREE.Matrix4();
  torchSpots.forEach((t, i) => {
    const hide = t.big ? 0 : 1;   // braziers draw their own bowl and fire
    sconce.setMatrixAt(i, m.makeTranslation(t.x, t.y - 0.3, t.z).scale(new THREE.Vector3(hide, hide, hide)));
    flame.setMatrixAt(i, m.makeTranslation(t.x, t.y + 0.2, t.z).scale(new THREE.Vector3(hide, hide, hide)));
  });
  scene.add(sconce, flame);

  // halos: one Points draw call
  const pos = new Float32Array(n * 3); torchSpots.forEach((t, i) => pos.set([t.x, t.y + 0.25, t.z], i * 3));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const halos = new THREE.Points(g, new THREE.PointsMaterial({ map: glowTexture(), size: 3.2, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  scene.add(halos);
  // candle flames: tiny glow points, one more draw call
  const cpos = new Float32Array(candleSpots.length * 3); candleSpots.forEach(([x, y, z], i) => cpos.set([x, y, z], i * 3));
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(cpos, 3));
  const candles = new THREE.Points(cg, new THREE.PointsMaterial({ map: halos.material.map, size: 0.55, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  scene.add(candles);

  // dynamic light budget
  const lights = Array.from({ length: LIGHTS }, () => { const l = new THREE.PointLight(0xffa048, 0, 18, 1.6); scene.add(l); return { l, spot: -1, w: 0 }; });
  let flick = 0, dark = 0, darkWant = 0;   // The Unlit King douses the torches: dark → 1
  function update(dt, px, pz) {
    flick += dt;
    dark += (darkWant - dark) * Math.min(1, dt * (darkWant > dark ? 3 : 0.8));
    const lit = 1 - 0.9 * dark;
    hemi.intensity = 1.5 * (1 - 0.55 * dark); moon.intensity = 0.9 * (1 - 0.5 * dark);
    halos.material.opacity = lit; candles.material.opacity = lit; flame.visible = dark < 0.6;
    scene.fog.density = 0.012 + 0.03 * dark;
    const order = torchSpots.map((t, i) => [i, (t.x - px) ** 2 + (t.z - pz) ** 2]).sort((a, b) => a[1] - b[1]).slice(0, LIGHTS).map((a) => a[0]);
    for (const L of lights) if (!order.includes(L.spot)) L.target = -1; else L.target = L.spot;
    for (const idx of order) if (!lights.some((L) => L.spot === idx)) { const free = lights.find((L) => L.target === -1 && L.w <= 0.02) ?? null; if (free) { free.spot = idx; free.target = idx; } }
    for (const L of lights) {
      const want = L.target === -1 || L.spot < 0 ? 0 : 1;
      L.w += (want - L.w) * Math.min(1, dt * 4);
      if (L.spot >= 0) { const t = torchSpots[L.spot]; L.l.position.set(t.x + t.nx * 0.6, t.y + 0.4, t.z + t.nz * 0.6); }
      const f = 1 + 0.08 * Math.sin(flick * 13 + L.spot) + 0.05 * Math.sin(flick * 29 + L.spot * 3);
      L.l.intensity = 38 * L.w * f * lit;
    }
    halos.material.size = 3.2 * (1 + 0.04 * Math.sin(flick * 11));
  }
  return { update, halos, setDark(k) { darkWant = k; }, get dark() { return dark; } };
}
