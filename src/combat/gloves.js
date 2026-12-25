// Gloves that clap where there is nobody. One instanced mesh; where a pair stands, how far it is out of the ground and how far apart its hands are is worked out by the
// vertex shader from a few uniforms, so a ring of them costs one draw call and nothing per frame. Used in the world (worldActs.js) and at the edge of sight (vmPresence.js).
import * as THREE from 'three';
import { gloveGeometry } from './vmOvation.js';

const hash = (n) => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
/** n pairs in a ring. U: uRise 0..1.4 (above 1 the late ones are up as well), uClap (runs: every whole number is a clap), uApart, uRing (radius), uSize, uSink (how deep they go), uWay (which way a single pair looks) */
export function makeGloves(n, env) {
  const g = new THREE.InstancedBufferGeometry(), src = gloveGeometry(); g.index = src.index; for (const k of ['position', 'normal', 'color']) g.setAttribute(k, src.attributes[k]);
  const A = new Float32Array(n * 2 * 4); for (let i = 0; i < n; i++) for (const s of [0, 1]) A.set([i / n * Math.PI * 2 + (hash(i) - 0.5) * 0.35, s ? 1 : -1, hash(i + 11), 0.82 + 0.40 * hash(i + 5)], (i * 2 + s) * 4);
  g.setAttribute('aI', new THREE.InstancedBufferAttribute(A, 4)); g.instanceCount = n * 2;
  const U = { uRise: { value: 0 }, uClap: { value: 0 }, uApart: { value: 1 }, uRing: { value: 1 }, uSize: { value: 1 }, uSink: { value: 1 }, uWay: { value: 0 }, uStand: { value: 0 }, uLone: { value: n === 1 ? 1 : 0 } };
  const m = new THREE.MeshPhysicalMaterial({ name: 'gloves', vertexColors: true, roughness: 0.55, metalness: 0, envMap: env, envMapIntensity: 1.1, clearcoat: 0.10, clearcoatRoughness: 0.4, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aI; uniform float uRise, uClap, uApart, uRing, uSize, uSink, uWay, uLone, uStand; varying vec4 vG; varying vec3 vOb;`).replace('#include <beginnormal_vertex>', `
      float up = smoothstep(0.0, 1.0, (uRise - 0.35 * aI.z * (1.0 - uLone)) * 1.15), ph = uClap * mix(0.86 + 0.28 * aI.z, 1.0, uLone) + aI.z * 7.0 * (1.0 - uLone), gap = pow(abs(sin(ph * 3.14159)), 0.8) * uApart, q = aI.y;
      vec3 p = position, n = normal; vOb = position; float cuff = max(-p.y, 0.0); p.y = p.y < 0.0 ? p.y * 9.0 : p.y; p.xz *= 1.0 + 6.0 * cuff + 0.10 * sin(p.y * 260.0 + aI.z * 9.0) * smoothstep(0.0, 0.004, cuff);
      p.x *= -q; n.x *= -q; float sg = -q, y = p.y - 0.012, cu = 0.30 - 0.16 * (1.0 - gap); if (y > 0.0) { float a = cu * y / 0.022, R = 0.022 / max(cu, 0.001), x = p.x * sg; p.y = 0.012 + (R - x) * sin(a); p.x = sg * (R - (R - x) * cos(a)); float nx = n.x * sg; n = vec3(sg * (nx * cos(a) + n.y * sin(a)), n.y * cos(a) - nx * sin(a), n.z); }
      float ti = mix(0.06 + 0.55 * gap, -0.12 - 0.20 * gap, smoothstep(0.0, 0.030, -p.y)) * q, c = cos(ti), s = sin(ti); p = vec3(p.x * c + p.y * s, p.y * c - p.x * s, p.z); n = vec3(n.x * c + n.y * s, n.y * c - n.x * s, n.z); p.x += q * (0.0042 + 0.0150 * gap);
      float le = 0.16 + 0.22 * up, cl = cos(le), sl = sin(le); p = vec3(p.x, p.y * cl - p.z * sl, p.z * cl + p.y * sl); n = vec3(n.x, n.y * cl - n.z * sl, n.z * cl + n.y * sl);      // they lean in
      p *= uSize * aI.w; p.y += (uStand * (0.7 + 0.6 * aI.z) - uSink * (1.0 - up)) * aI.w; float an = mix(aI.x, 0.0, uLone) + uWay, ca = cos(an), sa = sin(an); p.z -= uRing * (0.92 + 0.22 * aI.z); p = vec3(p.x * ca + p.z * sa, p.y, p.z * ca - p.x * sa); n = vec3(n.x * ca + n.z * sa, n.y, n.z * ca - n.x * sa);
      vG = vec4(aI.z, position.y, up, float(gl_InstanceID)); vec3 objectNormal = n;`).replace('#include <begin_vertex>', 'vec3 transformed = p;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vG; varying vec3 vOb; uniform float uLone;').replace('#include <color_fragment>', `{
      float sd = fract(vG.x * 7.31), ao = vColor.r, ridge = vColor.b, fa = clamp(abs(dot(normalize(vNormal), normalize(vViewPosition))), 0.0, 1.0); vec3 a = sd < 0.4 ? vec3(0.052, 0.022, 0.070) : sd < 0.75 ? vec3(0.082, 0.014, 0.030) : vec3(0.030, 0.025, 0.032);
      float fold = 0.5 + 0.5 * sin(vOb.y * 900.0 + 6.0 * sin(vOb.x * 400.0)); vec3 c = a * (0.75 + 0.35 * fold * smoothstep(0.002, -0.004, vOb.y)) + a * 1.7 * pow(1.0 - fa, 2.0); c = mix(c, vec3(0.085, 0.060, 0.052), 0.40 * smoothstep(0.60, 1.0, ridge)); diffuseColor.rgb = c * (0.35 + 0.65 * ao) * (1.0 + 0.7 * uLone); }`);
  };
  m.customProgramCacheKey = () => 'gloves2'; const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.visible = false; return { mesh, U };
}
