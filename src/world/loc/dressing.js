// Set dressing shared by the open-air and the industrial maps: wind-blown grass, light pooled on the floor, hanged dead.
import * as THREE from 'three';
import { autoTick } from './common.js';
import { parts, M } from './kit.js';
import { glowTex } from './art.js';

/** Light spilled on the floor: additive radial pools [[x, y, z, width, depth?, yaw?], ...] in one draw call. The dynamic
 *  light budget is eight lamps; these keep every other fire on the map looking lit. */
export function lightPools(kit, list, color = 0xff7a24, opacity = 0.35) {
  if (!list.length) return null;
  const g = parts(list.map(([x, y, z, w, d = w, yaw = 0]) => [new THREE.PlaneGeometry(1, 1), M(x, y, z, yaw, w, d, 1, -Math.PI / 2)]));
  const m = new THREE.MeshBasicMaterial({ map: kit.tex(glowTex(0xffffff)), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const o = kit.mesh(g, m, null, 'pools'); o.renderOrder = 2; return o;
}

/** Tufts of dead grass leaning in the wind. at(i) -> [x, y, z, size] or null. One instanced draw call per 32 m tile, so
 *  tiles behind the camera are culled. */
export function grass(kit, n, at, { root = 0x1c140c, tip = 0x9a7a48, wind = 0.16 } = {}) {
  const pos = [], h = [], rng = kit.rng;
  for (let b = 0; b < 8; b++) {
    const a = b / 8 * 6.28 + rng.range(-0.3, 0.3), lean = rng.range(0.12, 0.5), H = rng.range(0.55, 1), w = 0.02, c = Math.cos(a), s = Math.sin(a), r0 = rng.range(0, 0.1);
    const P = (k, side) => { const out = r0 + lean * k * k, ww = w * (1 - k) * side; pos.push(c * out - s * ww, H * k, s * out + c * ww); h.push(k); };
    P(0, -1); P(0, 1); P(0.55, 1); P(0, -1); P(0.55, 1); P(0.55, -1); P(0.55, -1); P(0.55, 1); P(1, 0);
  }
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }), U = { uT: { value: 0 } };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uT = U.uT;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aH; uniform float uT; varying float vH_;')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3( 0.0, 1.0, 0.0 );')   // lit like the ground it grows from
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vH_ = aH; vec3 iw = vec3( instanceMatrix[3] ); float g_ = sin( uT * 1.3 + iw.x * 0.21 + iw.z * 0.17 ) + 0.5 * sin( uT * 3.1 + iw.x * 0.9 );
        transformed.x += ${wind.toFixed(2)} * aH * aH * g_; transformed.z += ${(wind * 0.5).toFixed(2)} * aH * aH * g_;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH_;')
      .replace('#include <color_fragment>', `#include <color_fragment>\n diffuseColor.rgb *= mix( vec3( ${new THREE.Color(root).toArray().map((v) => v.toFixed(3))} ), vec3( ${new THREE.Color(tip).toArray().map((v) => v.toFixed(3))} ), vH_ );`);
  };
  mat.customProgramCacheKey = () => 'grass' + root + tip + wind;
  mat.userData.tick = (t) => { U.uT.value = t; };
  const tiles = new Map();
  for (let i = 0; i < n; i++) { const p = at(i); if (!p) continue; const k = Math.floor(p[0] / 32) + ',' + Math.floor(p[2] / 32); if (!tiles.has(k)) tiles.set(k, []); tiles.get(k).push(p); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('aH', new THREE.Float32BufferAttribute(h, 1));
  let first = true;
  for (const list of tiles.values()) {
    const im = new THREE.InstancedMesh(g, mat, list.length);
    list.forEach(([x, y, z, s], i) => im.setMatrixAt(i, M(x, y, z, rng.next() * 6.28, s * rng.range(0.9, 1.5), s, s * rng.range(0.9, 1.5))));
    im.computeBoundingSphere(); kit.obj(im); if (first) { autoTick(im); first = false; }
  }
}

/** A hanged figure in a tied shroud, feet at y = 0, about 1.9 m tall: hooded head bowed to one side, bound arms, bare feet. */
export function shroud(rng) {
  const lean = rng.range(-0.06, 0.06), side = rng.next() < 0.5 ? -1 : 1;
  const body = new THREE.LatheGeometry([[0.05, 0.16], [0.17, 0.2], [0.15, 0.45], [0.2, 0.8], [0.24, 1.15], [0.27, 1.4], [0.2, 1.54], [0.08, 1.6]].map(([x, y]) => new THREE.Vector2(x, y)), 9);
  const p = body.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.13 * Math.sin(a * 4 + p.getY(i) * 3); p.setX(i, p.getX(i) * k * 1.12); p.setZ(i, p.getZ(i) * k * 0.78); }
  body.computeVertexNormals();
  return {
    shroud: parts([[body, M(0, 0, 0, 0, 1, 1, 1, 0, lean)], [new THREE.SphereGeometry(0.15, 9, 7), M(side * 0.07, 1.69, 0.05, 0, 1, 1.25, 1.05, 0.35, side * 0.35)]]),
    rope: parts([[new THREE.TorusGeometry(0.255, 0.025, 4, 10), M(0, 1.1, 0, 0, 1.08, 0.8, 1, Math.PI / 2)], [new THREE.TorusGeometry(0.18, 0.022, 4, 10), M(0, 0.5, 0, 0, 1.1, 0.8, 1, Math.PI / 2)], [new THREE.TorusGeometry(0.1, 0.03, 4, 8), M(0, 1.6, 0, 0, 1, 1, 1, Math.PI / 2)]]),
    bone: parts([-1, 1].map((s) => [new THREE.SphereGeometry(0.06, 6, 5), M(s * 0.07, 0.09, 0.03, 0, 0.9, 1.9, 1.1, 0.5)])),
  };
}
