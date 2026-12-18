import * as THREE from 'three';
// Stage 1: instanced torches + additive glow sprites, budget of <= 4 dynamic point lights.
export function buildLighting(scene) {
  scene.background = new THREE.Color(0x07060a);
  scene.fog = new THREE.FogExp2(0x07060a, 0.018);
  scene.add(new THREE.HemisphereLight(0x5a4f70, 0x0d0a08, 0.55));
  const key = new THREE.PointLight(0xff9a4a, 60, 40, 1.6); key.position.set(0, 8, 0); scene.add(key);
  return { key };
}
