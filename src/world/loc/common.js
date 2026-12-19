// Shared location pieces: material sets built from the generated art, animated fire, water, sky dome, scatter placement.
import * as THREE from 'three';
import { M } from './kit.js';
import { reliefPanel, reliefFrieze, frescoAtlas, envTex, skyTex, waterNormal, canvas, fbm, shaftTex, glowTex } from './art.js';
import { makeRng } from '../../core/rng.js';

// Relief / fresco materials for a theme (all textures registered with the kit for disposal).
export function artMaterials(kit, theme, { env, frescoGlow = 0.55, frescoTint = 0xffffff, reliefTint = 0xffffff, seed = 1 } = {}) {
  const P = reliefPanel(theme, seed + 7), F = reliefFrieze(theme, seed + 11), A = frescoAtlas(theme, seed + 21);
  for (const t of [P.map, P.normalMap, P.ormMap, F.map, F.normalMap, F.ormMap, A.map, A.normalMap, A.ormMap]) kit.tex(t);
  // Phong, not Standard: these cover most of the screen (walls, vault) — gold glints via the gilding specular map
  const relief = (s, tint) => new THREE.MeshPhongMaterial({ map: s.map, normalMap: s.normalMap, normalScale: new THREE.Vector2(1.4, 1.4), specularMap: s.ormMap, specular: 0xffc070, shininess: 28, color: tint });
  const fresco = new THREE.MeshLambertMaterial({ map: A.map, normalMap: A.normalMap, normalScale: new THREE.Vector2(1.2, 1.2), emissiveMap: A.map, emissive: new THREE.Color(frescoTint).multiplyScalar(frescoGlow), color: frescoTint, fog: false });
  return { relief: relief(P, reliefTint), frieze: relief(F, reliefTint), fresco };
}
export function env(kit, o) { return kit.tex(envTex(o)); }

export const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, ...o });
export function shaftMat(kit, color, opacity = 0.16) { return new THREE.MeshBasicMaterial({ map: kit.tex(shaftTex()), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }); }

// Animated additive fire: flame cones get wobbled in the vertex shader (time uniform updated on render).
export function fireMat(color = 0xff7a1a, opacity = 0.85) {
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
  const u = { uT: { value: 0 } };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uT = u.uT;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', /* glsl */`#include <begin_vertex>
      { vec4 wp = modelMatrix * vec4( transformed, 1.0 ); float k = clamp( position.y + 0.5, 0.0, 1.0 );
        float ph = wp.x * 1.7 + wp.z * 2.3;
        transformed.x += sin( uT * 9.0 + ph ) * 0.12 * k; transformed.z += cos( uT * 7.0 + ph * 1.3 ) * 0.12 * k;
        transformed.y *= 0.85 + 0.25 * sin( uT * 11.0 + ph * 3.1 ); }`);
  };
  m.customProgramCacheKey = () => 'locfire';
  m.userData.tick = (t) => { u.uT.value = t; };
  return m;
}
// Any mesh whose material has userData.tick gets it called each frame it renders (no main-loop wiring needed).
export function autoTick(mesh) {
  const t0 = performance.now();
  mesh.onBeforeRender = () => { const t = (performance.now() - t0) / 1000; for (const m of [].concat(mesh.material)) m.userData.tick?.(t); };
  return mesh;
}

// Flames for a fire spot (cluster of cones) into the fire batch
export function addFire(kit, mat, rng, x, y, z, s = 1) {
  const cone = new THREE.ConeGeometry(0.5, 1, 5);
  for (let f = 0; f < 4; f++) { const a = f * 1.7 + rng.next(), r = f ? 0.35 * s : 0, h = (f ? rng.range(0.5, 0.8) : 1.0) * s;
    kit.add(mat, cone, M(x + Math.cos(a) * r, y + h / 2, z + Math.sin(a) * r, rng.next() * 3, (f ? 0.45 : 0.6) * s, h, (f ? 0.45 : 0.6) * s, rng.range(-0.15, 0.15), rng.range(-0.15, 0.15))); }
  cone.dispose();
}

// Water sheet: pools defined by a noise mask over the whole floor, scrolling ripple normals, env reflections.
export function water(kit, H, { color = 0x0a2a2a, env: e, y = 0.05, cover = 0.5, seed = 4, emissive = 0x021412 } = {}) {
  const S = 256, rng = makeRng(seed), N = fbm(S, S, 5, 3, rng), [c, x] = canvas(S), img = x.createImageData(S, S);
  for (let i = 0; i < S * S; i++) { const edge = Math.min(i % S, S - 1 - (i % S), (i / S) | 0, S - 1 - ((i / S) | 0)) / 8; const v = Math.max(0, Math.min(1, (N[i] - (1 - cover)) * 9)) * Math.min(1, edge); img.data.set([v * 255, v * 255, v * 255, 255], i * 4); }
  x.putImageData(img, 0, 0);
  const alpha = kit.tex(new THREE.CanvasTexture(c)), nrm = kit.tex(waterNormal(seed));
  nrm.repeat.set(H / 6, H / 6);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.1, metalness: 0.1, transparent: true, alphaMap: alpha, normalMap: nrm, normalScale: new THREE.Vector2(0.25, 0.25), envMap: e, envMapIntensity: 0.7, emissive, depthWrite: false });
  const t0 = performance.now();
  mat.userData.tick = (t) => { nrm.offset.set(t * 0.012, t * 0.008); };
  const g = new THREE.PlaneGeometry(2 * H, 2 * H);
  const mesh = kit.mesh(g, mat, M(0, y, 0, 0, 1, 1, 1, -Math.PI / 2), 'water'); mesh.renderOrder = 1;
  autoTick(mesh);
  return { mesh, mask: (px, pz) => { const u = Math.floor((px / (2 * H) + 0.5) * S), v = Math.floor((pz / (2 * H) + 0.5) * S); if (u < 0 || v < 0 || u >= S || v >= S) return 0; return img.data[(v * S + u) * 4] / 255; }, t0 };
}

// Sky dome that follows the camera (so it never hits the far plane); unlit, behind everything.
export function skyDome(kit, opts) {
  const t = kit.tex(skyTex(opts));
  const mat = new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false });
  const mesh = kit.mesh(new THREE.SphereGeometry(200, 32, 16), mat, null, 'sky'); mesh.renderOrder = -10;
  mesh.onBeforeRender = (r, s, cam) => { mesh.position.copy(cam.position); mesh.updateMatrixWorld(); };
  return mesh;
}

// Find a free floor spot: random in [-R,R]², off the centre, away from occupied zones.
export function freeSpot(kit, rng, R, r, minCenter = 12, tries = 200) {
  for (let k = 0; k < tries; k++) { const x = rng.range(-R, R), z = rng.range(-R, R); if (Math.hypot(x, z) < minCenter) continue; if (kit.free(x, z, r)) return [x, z]; }
  return null;
}

// Moon disc + halo as children of the sky dome, in a fixed world direction (dir normalised), so it sits above a roof hole.
export function moon(kit, sky, dir, { color = 0xffffff, glow = 0xffffff, size = 14, glowSize = 70 } = {}) {
  const d = new THREE.Vector3(...dir).normalize().multiplyScalar(180);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(size, 32), new THREE.MeshBasicMaterial({ color, fog: false, depthWrite: false }));
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(glowSize, glowSize), new THREE.MeshBasicMaterial({ map: kit.tex(glowTex(glow)), transparent: true, blending: THREE.AdditiveBlending, fog: false, depthWrite: false }));
  for (const m of [halo, disc]) { m.position.copy(d); m.lookAt(0, 0, 0); m.renderOrder = -9; sky.add(m); }
  return disc;
}
