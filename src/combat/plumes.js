// Single feathers that come down through the air: slowly, from side to side, turning over. All of the way is in the vertex shader; a burst only sets where and when.
import * as THREE from 'three';

const hash = (n) => { const s = Math.sin(n * 91.7 + 5.3) * 43758.5453; return s - Math.floor(s); };
export const FALL = 2.6;
export function makeFeathers(n, env, life = FALL) {
  const g = new THREE.InstancedBufferGeometry(), nx = 4, ny = 10, P = [], I = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { P.push(i / nx * 2 - 1, j / ny, 0); if (i < nx && j < ny) { const b = j * (nx + 1) + i; I.push(b, b + 1, b + nx + 1, b + 1, b + nx + 2, b + nx + 1); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3)); g.setIndex(I); const S = new Float32Array(n * 4); for (let i = 0; i < n; i++) S.set([hash(i), hash(i + 20), hash(i + 40), hash(i + 60)], i * 4); g.setAttribute('aS', new THREE.InstancedBufferAttribute(S, 4)); g.instanceCount = n;
  const U = { uAge: { value: 99 }, uLife: { value: life }, uWide: { value: 1 }, uLen: { value: 0.3 }, uDrop: { value: 1.6 } };
  const m = new THREE.MeshPhysicalMaterial({ name: 'plume', color: 0x120a1a, roughness: 0.45, metalness: 0.55, envMap: env, envMapIntensity: 1.5, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aS; uniform float uAge, uLife, uWide, uLen, uDrop; varying vec3 vP; mat3 rx(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); } mat3 ry(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); } mat3 rz(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }`).replace('#include <beginnormal_vertex>', `
      float k = clamp((uAge - 0.22 * aS.x) / uLife, 0.0, 1.0), on = step(0.001, k) * (1.0 - smoothstep(0.86, 1.0, k)), L = uLen * (0.65 + 0.6 * aS.y), w = 2.0 + 1.6 * aS.z, ph = aS.w * 6.283 + uAge * w, y = position.y;
      float wd = L * 0.125 * pow(sin(3.14159 * pow(clamp(y * 0.94 + 0.05, 0.0, 1.0), 0.72)), 0.55); vec3 p = vec3(position.x * wd * (position.x > 0.0 ? 1.15 : 0.8), (y - 0.5) * L, -abs(position.x) * wd * 0.35 + (y - 0.5) * (y - 0.5) * L * 0.5);
      mat3 M = ry(aS.x * 6.283 + 0.7 * sin(ph * 0.5)) * rx(1.25 + 0.55 * cos(ph)) * rz(0.6 * sin(ph) + aS.y * 6.0); vec3 objectNormal = M * normalize(vec3(position.x * 0.45, 0.0, 1.0)); vP = vec3(position.xy, aS.w);
      float an = aS.w * 6.283, r = uWide * (0.25 + 0.75 * aS.z) * (0.35 + 0.65 * sqrt(k)); vec3 fly = M * p * on + vec3(cos(an) * r + 0.35 * L * sin(ph) * 2.0, uWide * 0.55 * aS.y - uDrop * k * (0.75 + 0.35 * aS.x) + 0.12 * L * cos(ph * 2.0), sin(an) * r);`).replace('#include <begin_vertex>', 'vec3 transformed = fly;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <color_fragment>', `{ float u = abs(vP.x), q = (vP.y * 34.0 - u * 3.2) + vP.z * 7.0, fw = fwidth(q), st = mix(0.5 + 0.5 * cos(q * 6.2832), 0.5, smoothstep(0.2, 0.6, fw)); float slit = step(0.62, fract(sin(floor(q * 0.5) * 17.3 + step(0.0, vP.x) * 5.1) * 437.5)) * smoothstep(0.35, 0.9, u) * step(0.9, fract(q * 0.5) + 0.42); if (slit > 0.5 || (vP.y < 0.10 && u > 0.16)) discard;
      float sh_ = 1.0 - smoothstep(0.05, 0.12, u), down = smoothstep(0.24, 0.08, vP.y), fa = abs(dot(normalize(vNormal), normalize(vViewPosition))); diffuseColor.rgb = mix(vec3(0.020, 0.010, 0.030), vec3(0.150, 0.060, 0.230), pow(1.0 - fa, 1.5) * 0.8 + 0.20 * st); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.09, 0.12), 0.5 * down); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.16, 0.18), sh_ * 0.7); }`);
  };
  m.customProgramCacheKey = () => 'plume1'; const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.visible = false;
  return { mesh, U, /** r: how wide, len: how long a feather is */ burst(x, y, z, r, len, drop = 1.7) { mesh.position.set(x, y, z); U.uWide.value = r; U.uLen.value = len; U.uDrop.value = drop; U.uAge.value = 0; mesh.visible = true; }, update(dt) { if (!mesh.visible) return; U.uAge.value += dt; if (U.uAge.value > U.uLife.value + 0.3) mesh.visible = false; }, clear() { mesh.visible = false; } };
}
