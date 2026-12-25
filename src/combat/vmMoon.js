// "The Moon They Never Buried": the first Condemned of The Unburied. Nothing of the bare sword is left but its place in the air.
//   the blade  - seven shards of black glass, every one of them flies the sword's own path a little later than the one before (flying.js: past),
//                so the blade bends like a whip in a cut, crawls like a snake through a crowd and is shut again the moment it lands;
//                deep in each lies one phase of the moon, seen through the broken faces;
//   the hand   - a dead forearm with exactly five fingers round an eclipse. It opens when it is sent and closes when it strikes;
//   the shroud - three torn strips and a silver thread from the elbow to the lotus over the hunter's finger (makeLotus: grey while nobody has died).
// Sculpted by tools/skins/moon.py. Space: tip -Z, flat +-Y, guard at the origin. Looks only.
import * as THREE from 'three';
import { assetBuffer } from '../core/assets.js';
import { gltfLoader } from '../core/gltf.js';
import { grungeTexture } from './vmNoir.js';
import { SKIN } from './vmTime.js';
import moonGlb from '../assets/skins/moon.glb';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), TAU = Math.PI * 2;
const AXX = V(1, 0, 0), AXY = V(0, 1, 0), AXZ = V(0, 0, 1);
export const INK = 0x1b2f63, SILVER = 0x9aa6bd;

let KIT = null, wait = null;
/** The sculpted parts: { name: { g: geometry, p: its place } }. */
export function loadMoon() { return (wait ??= typeof document === 'undefined' ? Promise.resolve(null) : assetBuffer(moonGlb).then((b) => new Promise((ok, no) => gltfLoader().parse(b, '', ok, no))).then((r) => { const K = {}; r.scene.traverse((o) => { if (o.isMesh) K[o.name.replace(/_\d+$/, '')] = { g: o.geometry, p: o.position.clone() }; }); return (KIT = K); }).catch((e) => { console.warn('moon glb', e); return null; })); }
export const moonReady = () => !!KIT;

export const NOISE = `
  uniform sampler2D uGr; uniform float uT;
  float mh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } vec2 mh2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
  vec3 tri(vec3 p, vec3 n) { vec3 w = pow(abs(n), vec3(4.0)); w /= w.x + w.y + w.z; return texture2D(uGr, p.zy).rgb * w.x + texture2D(uGr, p.zx).rgb * w.y + texture2D(uGr, p.xy).rgb * w.z; }
  vec2 cell(vec2 x) { vec2 n = floor(x), f = fract(x); float a = 8.0, b = 8.0; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), r = g + mh2(n + g) - f; float d = dot(r, r); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return vec2(sqrt(b) - sqrt(a), a); }`;
export const BUMP = (amp) => `{ vec3 vp = -vViewPosition, sX = dFdx(vp), sY = dFdy(vp), r1 = cross(sY, normal), r2 = cross(normal, sX); float dt2 = dot(sX, r1) * faceDirection, am = ${amp} * length(sX) / (length(dFdx(vOb)) + 1e-7); vec3 gr = sign(dt2) * (dFdx(mBump) * r1 + dFdy(mBump) * r2) * am; normal = normalize(abs(dt2) * normal - gr); }`;
/** By moonlight: whatever colour the lamps have, on these things little of it is left. */
const MOONLIT = (keep, gain = 1) => ['#include <opaque_fragment>', `{ vec3 em = totalEmissiveRadiance, l = outgoingLight - em; float y = dot(l, vec3(0.30, 0.50, 0.20)); outgoingLight = (mix(y * vec3(0.90, 0.98, 1.16), l, ${keep.toFixed(2)})) * ${gain.toFixed(2)} + em; }\n#include <opaque_fragment>`];
/** A phase of the moon on a disc: q in its radii, a = 0 new .. pi full .. 2 pi new. */
export const PHASE_GLSL = `
  float phase(vec2 q, float a) { float r2 = dot(q, q); if (r2 > 1.0) return 0.0; vec3 n = vec3(q, sqrt(1.0 - r2)); float l = dot(n, vec3(sin(a), 0.0, -cos(a))); return smoothstep(-0.03, 0.22, l) * (0.45 + 0.55 * max(l, 0.0)) * smoothstep(1.0, 0.90, r2); }
  // seas, highlands, bowls with rays: what is seen of it with the bare eye
  float lunar(sampler2D t, vec2 k, float s) { vec2 b = k * (1.0 + 0.22 * dot(k, k)); float m = texture2D(t, b * 0.055 + s, 3.0).r * 0.65 + texture2D(t, b * 0.12 + s * 1.7, 2.5).g * 0.35, f = texture2D(t, b * 0.21 + s, 1.5).g; float sea = smoothstep(0.38, 0.58, m); return (0.30 + 0.70 * sea) * (0.72 + 0.56 * min(f, 0.62)); }`;

function glassMaterial(env, U) {
  const m = new THREE.MeshPhysicalMaterial({ name: 'moonglass', color: 0x050608, roughness: 0.09, metalness: 0, envMap: env, envMapIntensity: 3.2, specularIntensity: 1, ior: 1.52, clearcoat: 0 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aM; varying vec3 vOb, vOn, vEye; varying vec4 vM;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvOb = position; vOn = normal; vM = aM; { mat3 r = mat3(modelViewMatrix) * mat3(bindMatrixInverse * boneMatX * bindMatrix); vEye = mvPosition.xyz * r; }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vOb, vOn, vEye; varying vec4 vM; uniform float uOpen, uFed, uKill, uPhase; ${NOISE} ${PHASE_GLSL}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      vec3 mGlow = vec3(0.0); float mBump = 0.0; {
        vec3 g = tri(vOb * 2.3, vOn), h = tri(vOb * 9.0 + 0.3, vOn), on = normalize(vOn), d = normalize(vEye); vec3 c = vOb - vec3(vM.w, 0.0, vM.x);   // c: place in the shard
        // broken over and over: the faces are smooth as water, the ridges between them are thin enough to let the night through
        float thin = smoothstep(0.62, 1.0, vColor.b), cutFace = smoothstep(0.55, 0.9, abs(on.z)) * smoothstep(0.035, 0.06, abs(c.z));
        roughnessFactor = 0.05 + 0.16 * smoothstep(0.5, 0.8, g.g) + 0.30 * cutFace + 0.10 * smoothstep(0.55, 0.8, h.r); mBump = 0.30 * sin(length(c.xz - vec2(0.07, 0.03)) * 330.0 + g.r * 5.0) * smoothstep(0.35, 0.6, g.b);
        vec3 body = mix(vec3(0.0022, 0.0026, 0.0042), vec3(0.007, 0.009, 0.016), smoothstep(0.35, 0.75, g.r)); diffuseColor.rgb = mix(body, vec3(0.060, 0.072, 0.105), 0.45 * thin * smoothstep(0.35, 0.65, g.g));
        // looked into: bent at the face, down to the middle of the blade and below it
        vec3 e = normalize(d - on * 0.95); float side = e.y < 0.0 ? 1.0 : -1.0; vec2 q = c.xz + e.xz * (abs(c.y) + 0.030) / max(0.45, abs(e.y)), s = c.xz + e.xz * (abs(c.y) + 0.090) / max(0.40, abs(e.y));
        vec2 k = vec2(q.x * side, -q.y) / (0.044 * vM.z); float lit = phase(k, vM.y + uPhase), ash = smoothstep(1.0, 0.7, dot(k, k)) * 0.012;
        mGlow += vec3(0.50, 0.58, 0.74) * (lit * lunar(uGr, k, vM.y * 0.37) + ash) * (0.13 + 0.14 * uFed + 0.30 * uOpen + 0.25 * uKill) * (0.75 + 0.25 * step(0.2, h.b)) * (1.0 - cutFace);
        for (int i = 0; i < 2; i++) { vec2 w = (s + float(i) * 0.31) * (95.0 + 60.0 * float(i)), id = floor(w); float r = mh(id + vM.y), tw = 0.55 + 0.45 * sin(uT * (0.6 + r) + r * 40.0); mGlow += vec3(0.42, 0.50, 0.72) * step(0.955, r) * smoothstep(0.30, 0.02, length(fract(w) - 0.5 + 0.3 * (mh2(id) - 0.5))) * tw * 0.24 * (1.0 - step(dot(k, k), 1.0)); }
        float mist = smoothstep(0.42, 0.75, texture2D(uGr, s * 3.1 + vec2(uT * 0.006, 0.0)).b); mGlow += vec3(0.011, 0.015, 0.028) * mist * (0.4 + 0.9 * uFed);
        // where it is broken the light has not gone out yet
        mGlow += vec3(0.10, 0.17, 0.36) * cutFace * (0.10 + 0.9 * uOpen + 0.5 * uKill) * (0.45 + 0.55 * h.g) + vec3(0.045, 0.062, 0.105) * thin * smoothstep(0.35, 0.7, g.g) * (0.30 + 0.70 * uKill);
      }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + BUMP('0.0007'))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += mGlow;').replace(...MOONLIT(0.30, 1.35));
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '');
  };
  m.vertexColors = true; m.customProgramCacheKey = () => 'moonglass1'; return m;
}
function boneMaterial(env, U) {   // aM.x: 0 bone, 1 silver, 2 shroud
  const m = new THREE.MeshPhysicalMaterial({ name: 'moonbone', color: 0xffffff, roughness: 0.6, metalness: 0, envMap: env, envMapIntensity: 1.15, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aM; varying vec3 vOb, vOn; varying vec4 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOb = position; vOn = normal; vM = aM;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vOb, vOn; varying vec4 vM; uniform float uFed, uKill; ${NOISE}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      vec3 mGlow = vec3(0.0); float mBump = 0.0; {
        vec3 on = normalize(vOn), g = tri(vOb * 4.0, on), f = tri(vOb * 19.0 + 0.4, on); float hollow = 1.0 - smoothstep(0.30, 0.92, vColor.r), ridge = smoothstep(0.55, 1.0, vColor.b);
        if (vM.x < 0.5) {   // bone that has lain in the ground: grain along it, pores at the joints, old blood where nobody could wipe it
          float an = atan(vOb.y, vOb.x); vec3 fib = tri(vec3(vOb.xy * 62.0, vOb.z * 7.0), on), fin = tri(vec3(vOb.xy * 130.0, vOb.z * 13.0), on); vec2 ck = cell(vec2(vOb.z * 34.0 + g.r, (vOb.x + vOb.y * 0.7) * 170.0 + 2.0 * g.g)), po = cell(vec2(vOb.z * 520.0, (vOb.x + vOb.y * 0.8) * 520.0));
          float px = length(fwidth(vOb)), far = smoothstep(0.0009, 0.0030, px), crack = (1.0 - smoothstep(0.0, 0.10 + 40.0 * px, ck.x)) * smoothstep(0.50, 0.66, g.b), pore = (1.0 - smoothstep(0.02, 0.14, po.y)) * smoothstep(0.45, 0.65, f.g) * (1.0 - far);
          float stain = smoothstep(0.40, 0.72, g.r * 0.55 + 0.45 * f.b + 0.35 * hollow), blood = smoothstep(0.72, 0.92, g.b * 0.6 + 0.4 * f.r + 0.34 * hollow);
          vec3 c = mix(vec3(0.60, 0.54, 0.43), vec3(0.27, 0.205, 0.145), stain * 0.85); c *= 0.62 + 0.75 * fib.g * (0.55 + 0.45 * fin.r); c = mix(c, vec3(0.74, 0.70, 0.60), ridge * 0.40 * (1.0 - stain)); c = mix(c, vec3(0.055, 0.010, 0.010), blood * 0.85); c = mix(c, vec3(0.022, 0.014, 0.010), max(hollow * 0.80, max(crack * 0.9, pore * 0.65)));
          diffuseColor.rgb = c; roughnessFactor = clamp(0.60 + 0.24 * fib.b - 0.20 * ridge - 0.28 * blood + 0.15 * hollow, 0.28, 1.0); metalnessFactor = 0.0; mBump = -1.5 * crack - 0.9 * pore + 0.75 * fib.g + 0.45 * fin.r - 0.4 * blood;
        } else if (vM.x < 1.5) {   // silver nobody has polished since: black in the bowls, bare on every lip
          float tar = smoothstep(0.32, 0.70, g.g * 0.6 + f.r * 0.35 + 0.45 * hollow), scr = 0.6 * smoothstep(0.62, 0.86, tri(vec3(vOb.x * 7.0 + vOb.z * 30.0, vOb.y * 7.0, vOb.z * 5.0 - vOb.x * 26.0), on).g);
          diffuseColor.rgb = mix(vec3(0.36, 0.38, 0.43), vec3(0.035, 0.038, 0.050), clamp(tar * 0.9 + hollow * 0.5, 0.0, 1.0)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.65, 0.72), max(ridge * 0.6, scr * 0.35)); metalnessFactor = 1.0 - 0.45 * tar; roughnessFactor = clamp(0.24 + 0.34 * tar + 0.22 * f.g - 0.10 * ridge, 0.14, 0.9); mBump = (0.8 * g.g + 0.35 * f.g) * (1.0 - smoothstep(0.0006, 0.0025, length(fwidth(vOb))));
        } else {   // the shroud wound round the arm
          float w = sin(vM.y * 420.0) * sin(vM.z * 420.0), fold = 0.5 + 0.5 * sin(vM.z * 34.0 + 3.0 * g.r + vM.y * 3.0); diffuseColor.rgb = mix(vec3(0.034, 0.037, 0.052), vec3(0.120, 0.120, 0.135), 0.35 * f.g + 0.35 * fold); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.050, 0.010, 0.012), smoothstep(0.55, 0.75, g.b)); roughnessFactor = 0.95; metalnessFactor = 0.0; mBump = 1.6 * fold + 0.25 * w + 0.6 * f.r; if (f.b * 0.5 + g.g * 0.5 < 0.10 + 0.30 * smoothstep(0.70, 1.0, abs(vM.w))) discard;
        }
        diffuseColor.rgb *= 0.55 + 0.45 * vColor.r;
      }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + BUMP('0.00055')).replace('#include <color_fragment>', '').replace(...MOONLIT(0.38, 1.25));
  };
  m.vertexColors = true; m.customProgramCacheKey = () => 'moonbone1'; return m;
}
const eclipseMaterial = (U) => new THREE.ShaderMaterial({ name: 'eclipse', uniforms: U, vertexShader: 'varying vec3 vN, vP, vO; void main() { vO = position; vN = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * p; }',
  fragmentShader: `varying vec3 vN, vP, vO; uniform float uCrown; ${NOISE} void main() { float f = 1.0 - abs(dot(normalize(vN), normalize(vP))); vec3 g = tri(vO * 7.0, normalize(vO)); float rim = pow(f, 5.0) * (0.5 + 0.6 * g.r); gl_FragColor = vec4(vec3(0.0012, 0.0014, 0.0022) + vec3(0.004, 0.005, 0.009) * g.g + vec3(0.42, 0.50, 0.68) * rim * (0.22 + 0.55 * uCrown), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n} ` });
/** The crown of an eclipse: long uneven threads of light round a hole; never a glow, never white. */
/** A moon in the air, one an instance: aPh = its phase and how much of it is there. The dark side is there too, black against the sky. */
export const moonDiscMaterial = () => new THREE.ShaderMaterial({ name: 'moondisc', transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uGr: { value: grungeTexture() } },
  vertexShader: 'attribute vec2 aPh; varying vec2 vU, vP; void main() { vU = uv * 2.0 - 1.0; vP = aPh; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec2 vU, vP; uniform sampler2D uGr; ${PHASE_GLSL} void main() { float r = length(vU); if (r > 1.0) discard; vec2 k = vU / 0.86; float d = smoothstep(1.0, 0.97, length(k)), l = phase(k, vP.x) * lunar(uGr, k, 0.37), h = pow(max(0.0, 1.0 - max(0.0, r - 0.84) / 0.16), 2.5) * (1.0 - d); gl_FragColor = vec4(vec3(0.30, 0.35, 0.45) * l * d + vec3(0.02, 0.035, 0.08) * h, d * 0.86 + h * 0.3) * vP.y;\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
export const crownMaterial = (U, o = {}) => new THREE.ShaderMaterial({ name: 'crown', transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uHole: { value: 0.42 }, uDark: { value: 0 }, ...U, ...o }, vertexShader: 'varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec2 vU; uniform float uCrown, uHole, uDark; ${NOISE} void main() { float r = length(vU), a = atan(vU.y, vU.x); if (r > 1.0) discard; float x = (r - uHole) / (1.0 - uHole); vec2 p = vec2(a * 0.95493, 0.0); float n = texture2D(uGr, vec2(a / 6.28318 * 3.0, r * 0.10 - uT * 0.010)).r, m = texture2D(uGr, vec2(a / 6.28318 * 11.0, r * 0.22 + uT * 0.008)).g, L = 0.18 + 0.82 * smoothstep(0.32, 0.74, n);
    float ray = pow(max(0.0, 1.0 - max(x, 0.0) / L), 2.4) * (0.35 + 0.9 * smoothstep(0.35, 0.8, m)), lip = exp(-pow(x / 0.018, 2.0)), on = smoothstep(-0.02, 0.012, x), s = (ray * 0.42 + lip * 0.60) * on * uCrown; float dark = uDark * (1.0 - smoothstep(-0.012, 0.0, x)) + uDark * 0.55 * pow(max(0.0, 1.0 - max(x, 0.0)), 2.0) * on; vec3 c = mix(vec3(0.62, 0.70, 0.86), vec3(0.12, 0.20, 0.46), smoothstep(0.0, 0.55, x)) * s; gl_FragColor = vec4(c, clamp(dark + 0.35 * s, 0.0, 1.0));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });

/** One skinned mesh of stiff parts: list = [geometry, place, bone number, [x, y, z, w] of aM or a function of the vertex]. */
export function weld(list, bones, mat) {
  let n = 0, k = 0; for (const [g] of list) { n += g.attributes.position.count; k += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), M = new Float32Array(n * 4), SI = new Uint8Array(n * 4), SW = new Float32Array(n * 4), I = n > 65535 ? new Uint32Array(k) : new Uint16Array(k); let a = 0, b = 0; const v = V();
  for (const [g, at, bone, aM] of list) { const c = g.attributes.position.count, col = g.attributes.color, w = typeof aM === 'function' ? aM : null; for (let i = 0; i < c; i++) { const j = a + i; v.fromBufferAttribute(g.attributes.position, i).add(at); v.toArray(P, j * 3); v.fromBufferAttribute(g.attributes.normal, i).toArray(N, j * 3); if (col) { C[j * 3] = col.getX(i); C[j * 3 + 1] = col.getY(i); C[j * 3 + 2] = col.getZ(i); } else C.fill(1, j * 3, j * 3 + 3); M.set(w ? w(i) : aM, j * 4); SI[j * 4] = bone; SW[j * 4] = 1; } if (g.index) for (let i = 0; i < g.index.count; i++) I[b + i] = g.index.getX(i) + a; else for (let i = 0; i < c; i++) I[b + i] = a + i; b += g.index ? g.index.count : c; a += c; }
  const G = new THREE.BufferGeometry(); for (const [name, arr, s] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['aM', M, 4], ['skinIndex', SI, 4], ['skinWeight', SW, 4]]) G.setAttribute(name, new THREE.BufferAttribute(arr, s)); G.setIndex(new THREE.BufferAttribute(I, 1));
  const m = new THREE.SkinnedMesh(G, mat); m.frustumCulled = false; m.userData.noSkin = true; m.bind(new THREE.Skeleton(bones), new THREE.Matrix4()); return m;
}
const FING = ['thumb', 'point', 'middle', 'ring', 'pink'], AZ = { thumb: -128, point: -52, middle: -14, ring: 25, pink: 62 };
/** The shroud wound round the forearm: a flat band in a rising coil, its edges lifting. */
function wrapGeometry(turns = 5.2, z0 = 0.172, z1 = 0.345) {
  const n = 120, w = 4, P = [], M = [], I = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= w; j++) { const k = i / n, s = j / w - 0.5, a = k * turns * TAU, z = z0 + (z1 - z0) * k + s * 0.040 * (0.8 + 0.3 * Math.sin(i * 0.9)), sag = 0.0035 * Math.sin(a * 2.3 + 1) + 0.004 * Math.abs(s) * 2 + 0.0024 * (i % 24) / 24, rx = 0.0315 + sag, ry = 0.0155 + sag; P.push(-0.001 + Math.cos(a) * rx, 0.000 + Math.sin(a) * ry, z); M.push([2, k * turns * 0.16, s * 0.04, s * 2]); if (i < n && j < w) { const o = i * (w + 1) + j; I.push(o, o + w + 1, o + 1, o + 1, o + w + 1, o + w + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return [g, (i) => M[i]];
}

// ---- cloth and thread: bands that are laid anew every frame -------------------------------------------------------------------------
const clothMaterial = (env, U) => { const m = new THREE.MeshStandardMaterial({ name: 'shroud', color: 0xffffff, roughness: 0.93, metalness: 0, envMap: env, envMapIntensity: 0.9, side: THREE.DoubleSide, alphaTest: 0.5 });
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aU; varying vec3 vC;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = aU;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vC; ${NOISE}`).replace('#include <map_fragment>', `
      float cBump = 0.0; { vec2 p = vec2(vC.x * 0.075, vC.y * 0.55) + vC.z * 0.37; vec3 g = texture2D(uGr, p).rgb, f = texture2D(uGr, p * vec2(2.6, 2.6) + 0.2).rgb, th = texture2D(uGr, vec2(vC.x * 1.7, vC.y * 0.22) + vC.z).rgb; float e = abs(vC.x), hole = g.b * 0.62 + f.g * 0.30, wearK = 0.18 + 0.30 * vC.y * vC.y;
        diffuseColor.a = step(e, 0.93 - 0.42 * (f.r * 0.6 + g.g * 0.4) * (0.35 + vC.y)) * step(wearK, hole + 0.10) * step(vC.y, 0.80 + 0.34 * th.r); float weave = 0.86 + 0.14 * sin(vC.x * 190.0) * sin(vC.y * 900.0);
        diffuseColor.rgb = mix(vec3(0.030, 0.034, 0.050), vec3(0.155, 0.155, 0.170), 0.55 * f.g + 0.25 * (1.0 - vC.y)) * weave; float fo = vC.x * 7.0 + 2.6 * g.r + 1.5 * sin(vC.y * 5.0 + vC.z), fd = 0.5 + 0.5 * sin(fo); diffuseColor.rgb *= 0.35 + 0.85 * fd; cBump = fd * 1.5 + 0.5 * f.g; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.055, 0.010, 0.013), smoothstep(0.52, 0.72, g.r) * 0.85); diffuseColor.rgb *= 0.55 + 0.45 * smoothstep(0.93, 0.60, e); }`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 vp = -vViewPosition, sX = dFdx(vp), sY = dFdy(vp), r1 = cross(sY, normal), r2 = cross(normal, sX); float d2 = dot(sX, r1) * faceDirection; normal = normalize(abs(d2) * normal - sign(d2) * 0.011 * (dFdx(cBump) * r1 + dFdy(cBump) * r2)); }`).replace(...MOONLIT(0.25, 1.1)); };
  m.customProgramCacheKey = () => 'shroud1'; return m; };
const threadMaterial = (U) => new THREE.ShaderMaterial({ name: 'moonthread', transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: U, vertexShader: 'attribute vec2 aS; varying vec2 vS; void main() { vS = aS; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec2 vS; uniform float uT, uKill, uThread; void main() { float w = 1.0 - vS.y * vS.y, run = pow(0.5 + 0.5 * sin(vS.x * 9.0 - uT * 2.6), 14.0); gl_FragColor = vec4(mix(vec3(0.13, 0.17, 0.26), vec3(0.50, 0.57, 0.70), 0.25 + 0.60 * run + 0.3 * uKill), smoothstep(0.0, 0.5, w) * uThread * (0.50 + 0.35 * run));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
/** A strip of night. aS.x runs from the hand to the point, aS.y across. It lies through the glass, so the shards stand in it and hide what is behind them. */
const auraMaterial = (U) => new THREE.ShaderMaterial({ name: 'moonaura', transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: U,
  vertexShader: 'attribute vec2 aS; varying vec2 vS; varying float vD; void main() { vS = aS; vec4 m = modelViewMatrix * vec4(position, 1.0); vD = -m.z; gl_Position = projectionMatrix * m; }',
  fragmentShader: `varying vec2 vS; varying float vD; uniform float uOpen, uFed, uKill; ${NOISE}
  // one layer of stars: a cell, a point somewhere in it that wanders and goes in and out; the few big ones have four rays
  float stars(vec2 p, float dens, float big) { vec2 c = floor(p), f = fract(p) - 0.5; float h = mh(c + big * 17.0); if (h > dens) return 0.0; vec2 o = (mh2(c + 3.1) - 0.5) * 0.62 + 0.09 * vec2(sin(uT * 0.9 + h * 40.0), cos(uT * 0.7 + h * 63.0)), d = f - o; float px = max(length(fwidth(p)) * 0.6, 0.012), r = length(d), tw = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uT * (1.2 + 2.6 * fract(h * 91.0)) + h * 170.0), 2.0), s = (1.0 - smoothstep(px * 0.5, px * 1.7 + 0.022 * big, r)) + 0.16 * exp(-r * 13.0);
    vec2 a = abs(d); s += big * 0.75 * (exp(-a.x * 60.0) * exp(-a.y * 13.0) + exp(-a.y * 60.0) * exp(-a.x * 13.0)); return s * tw * smoothstep(0.5, 0.36, max(abs(f.x), abs(f.y))) * (1.0 - 0.85 * smoothstep(0.045, 0.16, px)); }   // far away they thin out instead of boiling
  void main() { float v = vS.y, x = vS.x; vec2 p = vec2(x * 1.0, v * 0.165);
    vec3 g = texture2D(uGr, p * vec2(0.55, 1.3) + vec2(-uT * 0.012, uT * 0.004)).rgb, f = texture2D(uGr, p * vec2(1.6, 3.4) + vec2(-uT * 0.030, 0.4 + 0.02 * g.r)).rgb; float n = 0.6 * g.r + 0.4 * f.g, ends = smoothstep(0.0, 0.14, x) * smoothstep(1.0, 0.80, x), away = 1.0 - smoothstep(0.10, 1.0, abs(v) + 0.55 * (0.55 - n)), m = away * away * ends * (0.45 + 0.9 * smoothstep(0.35, 0.68, n));
    float sheen = 0.5 + 0.5 * sin(x * 11.0 - uT * 0.9 + 5.0 * g.g + v * 2.0); vec2 q = p + vec2(-uT * 0.016, 0.0); float st = stars(q * 24.0, 0.40, 0.0) * 0.70 + stars(q * 12.0 + 5.3, 0.28, 1.0) + stars(q * 44.0 + 2.0, 0.42, 0.0) * 0.38; st *= smoothstep(0.02, 0.35, away * ends); float live = 0.75 + 0.35 * uFed + 0.35 * uOpen + 0.4 * uKill, near = smoothstep(0.25, 0.7, vD);
    vec3 c = mix(vec3(0.026, 0.031, 0.050), vec3(0.200, 0.212, 0.238), sheen * smoothstep(0.38, 0.66, n)) * m * live + vec3(0.62, 0.68, 0.80) * st * live * 0.8; gl_FragColor = vec4(c, clamp(m * 0.50 + st * 0.3, 0.0, 0.8)) * near;
#include <tonemapping_fragment>
#include <colorspace_fragment>
  }` });
function band(n, cols, attr, size, mat) { const g = new THREE.BufferGeometry(), I = []; for (let i = 0; i < n - 1; i++) for (let j = 0; j < cols - 1; j++) { const o = i * cols + j; I.push(o, o + cols, o + 1, o + 1, o + cols, o + cols + 1); } return { g, I, n, cols, attr, size, mat }; }
/** Several bands in one mesh. */
export function bands(count, n, cols, uvOf, uvN, name, mat) {
  const g = new THREE.BufferGeometry(), I = [], U = [], one = n * cols, P = new Float32Array(count * one * 3), N = new Float32Array(count * one * 3); for (let b = 0; b < count; b++) { for (let i = 0; i < n; i++) for (let j = 0; j < cols; j++) { U.push(...uvOf(i / (n - 1), j / (cols - 1) * 2 - 1, b)); if (i < n - 1 && j < cols - 1) { const o = b * one + i * cols + j; I.push(o, o + cols, o + 1, o + 1, o + cols, o + cols + 1); } } }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute(name, new THREE.Float32BufferAttribute(U, uvN)); g.setIndex(I); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.userData.noSkin = true; return { mesh: m, P, N, one, n, cols, done() { g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; } };
}

/** env: the room's reflections. few: for the partner and for weak machines. */
/** A sword that goes nowhere, for makeMoon().update where nobody fights: it hangs, breathes, and what falls behind it falls. */
export const stillFlyer = () => { const blade = { p: V(), q: Q(), s: 1 }; return { blade, act: null, contact: 0, lookAt: 0, past: (_, o) => { o.p.copy(blade.p); o.q.copy(blade.q); o.s = blade.s; return o; } }; };
export function makeMoon(env, { few = false } = {}) {
  const K = KIT, U = { uGr: { value: grungeTexture() }, uT: SKIN.time, uOpen: { value: 0 }, uFed: { value: 0 }, uKill: SKIN.kill, uPhase: { value: 0 }, uCrown: { value: 0.4 }, uThread: { value: 1 } };
  const root = new THREE.Group(), hilt = new THREE.Group(), loose = new THREE.Group(); root.name = 'moon'; root.add(hilt); root.userData.noSkin = true;   // loose: cloth and thread, laid in the space the sword flies in
  // the glass
  const Z = [], X = [], sb = []; for (let i = 0; i < 7; i++) { const b = new THREE.Bone(); sb.push(b); Z.push(K[`shard${i}`].p.z); X.push(K[`shard${i}`].p.x); root.add(b); }
  const glass = weld(Z.map((z, i) => [K[`shard${i}`].g, K[`shard${i}`].p, i, [z, TAU * (i + 1) / 8, 0.36 + 0.16 * Math.min(1, (6.6 - i) / 5), X[i]]]), sb, glassMaterial(env, U)); root.add(glass); const phaseOf = (i) => TAU * (i + 1) / 8;
  // the hand
  const hb = [new THREE.Bone()], fingers = []; hilt.add(hb[0]); const L = [[K.wrist.g, K.wrist.p, 0, [0, 0, 0, 0]], [K.forearm.g, K.forearm.p, 0, [0, 0, 0, 0]], [K.crescent.g, K.crescent.p, 0, [1, 0, 0, 0]]];
  FING.forEach((f, k) => { const w = AZ[f] * Math.PI / 180, axis = V(Math.cos(w), -Math.sin(w), 0), J = []; for (let j = 1; K[f + j]; j++) { const b = new THREE.Bone(), p = K[f + j].p; b.position.copy(p); hb.push(b); hilt.add(b); J.push({ b, p }); L.push([K[f + j].g, p, hb.length - 1, [0, 0, 0, 0]]); } fingers.push({ f, axis, J, a: 0, v: 0, tap: 0, k }); });
  const horn = new THREE.Bone(); hilt.add(horn); horn.position.copy(K.horn.p); hb.push(horn); L.push([K.horn.g, K.horn.p, hb.length - 1, [1, 0, 0, 0]]);
  const [wg, wm] = wrapGeometry(); L.push([wg, V(), 0, wm]); const boneMat = boneMaterial(env, U); hilt.updateMatrixWorld(true);
  // the parts are modelled in place: a bone at p turns them about p
  const hand = weld(L, hb, boneMat); hand.skeleton.boneInverses.forEach((m, i) => m.makeTranslation(hb[i].position).invert()); hilt.add(hand);
  glass.skeleton.boneInverses.forEach((m, i) => m.makeTranslation(X[i], 0, Z[i]).invert());
  const moon = new THREE.Mesh(K.moon.g, eclipseMaterial(U)), crown = new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.29), crownMaterial(U, { uHole: { value: 0.405 } })); moon.position.copy(K.moon.p); hilt.add(moon, crown); for (const m of [moon, crown]) { m.userData.noSkin = true; m.frustumCulled = false; } crown.renderOrder = 2;
  // the shroud and the thread
  const CN = few ? 9 : 14, cloth = bands(3, CN, 5, (v, u, b) => [u, v, b], 3, 'aU', clothMaterial(env, U)), ANCH = [V(0.006, -0.010, 0.335), V(-0.022, 0.006, 0.300), V(0.012, 0.004, 0.440)], LEN = [0.62, 0.44, 0.50], WID = [0.105, 0.075, 0.066];
  const strip = ANCH.map((a, b) => ({ P: Array.from({ length: CN }, () => V()), O: Array.from({ length: CN }, () => V()), fresh: true, seg: LEN[b] / (CN - 1), s: V(1, 0, 0) }));
  const TN = 28, thread = bands(2, TN, 2, (v, u) => [v * 6, u], 2, 'aS', threadMaterial(U)); const AN = few ? 18 : 30, aura = bands(1, AN, few ? 3 : 5, (v, u) => [v, u], 2, 'aS', auraMaterial(U)); loose.add(aura.mesh, cloth.mesh, thread.mesh); aura.mesh.renderOrder = 1; thread.mesh.renderOrder = 3;
  // splinters that go with it, and rise out of whatever it has cut
  const S = { lag: 0.02, lead: 0, open: 0, gap: 0, grip: 0, look: 0, crown: 0.4, t: 0, clench: 0, fed: 0, stray: -1, strayT: 2, strayK: 0, was: 0, kind: 'moon', apart: 0 };
  const a = { p: V(), q: Q(), s: 1 }, iq = Q(), v = V(), w = V(), u = V(), q = Q(), q2 = Q(), side = V(), dir = V(), prev = V(), M = new THREE.Matrix4(), rel = (o) => { o.p.sub(S.sp.p).applyQuaternion(iq).divideScalar(S.sp.s); o.q.premultiply(iq); o.s /= S.sp.s; return o; };
  const spin = Array.from({ length: 7 }, (_, i) => ({ a: 0, v: 0, e: Math.sin(i * 12.9898) * 0.5 })), rest = { p: V(), q: Q() };
  /** Lays bands. eye: where it is looked at from, in the space of `loose`. */
  function lay(B, b, n, at, half, eye, tw = 0) { for (let i = 0; i < n; i++) { const p = at(i, v); at(Math.min(n - 1, i + 1), dir); at(Math.max(0, i - 1), prev); dir.sub(prev); side.crossVectors(dir, w.subVectors(eye, p)); const l = side.length(); if (l < 1e-9) side.set(1, 0, 0); else side.divideScalar(l); if (tw) side.applyAxisAngle(dir.normalize(), tw * Math.sin(i * 0.55 + b * 2 + S.t * 0.7)); u.crossVectors(side, dir).normalize(); const h = half(i / (n - 1)); for (let j = 0; j < B.cols; j++) { const k = (j / (B.cols - 1) * 2 - 1), o = (b * B.one + i * B.cols + j) * 3, bow = tw ? 0.22 * h * (k * k - 0.4) + 0.10 * h * Math.sin(k * 5 + i * 0.7) : 0; for (let c = 0; c < 3; c++) { const e = c === 0 ? 'x' : c === 1 ? 'y' : 'z'; B.P[o + c] = p[e] + side[e] * h * k + u[e] * bow; B.N[o + c] = u[e] - side[e] * 0.5 * k * (tw ? 1 : 0); } } } }
  return {
    root, loose, S, U, shards: sb, phaseOf, kind: 'moon', hilt, fingers,
    dispose() { root.removeFromParent(); loose.removeFromParent(); },
    /** fly: the flyer; fed: the feud 0..1; lotus: where the thread ends (space of `loose`) or null; eye: in the space of `loose`. */
    update(t, dt, { fly, fed = 0, lotus = null, eye }) {
      dt = Math.min(dt, 0.05); S.t = t; const sp = fly.blade, A = fly.act; S.sp = sp; iq.copy(sp.q).invert(); S.fed = damp(S.fed, fed, 2.5, dt); U.uFed.value = S.fed;
      // ---- what it is doing: how late the pieces come, who goes first, how wide the fingers stand
      let lag = 0.045, lead = 0, gap = 0.0035 + 0.0030 * Math.sin(t * 1.25), grip = 0.10 + 0.05 * Math.sin(t * 1.25 + 0.6), crownK = 0.30 + 0.10 * Math.sin(t * 0.8), open = 0.16 + 0.10 * Math.sin(t * 1.25);
      if (A && A.name !== 'summon' && A.T && A.ring) {   // it goes round: the pieces are strung along the circle, and the noose closes
        const x = A.t, T1 = A.T[0], T2 = A.T[1], near = Math.exp(-(((x - A.beat) / 0.05) ** 2)), k = clamp((x - T1) / (T2 - T1)); lead = 1; lag = x < T1 ? 0.10 : x < T2 ? 0.20 * (1 - 0.85 * near) : 0.05; gap = x < T2 ? 0.016 * (1 - near) : 0.012; grip = x < T2 ? 0.95 - 1.25 * near - 0.2 * k : 0.25; open = x < T2 ? 1 : 0.5; crownK = 0.9 + 0.6 * near;
      } else if (A && A.name !== 'summon' && A.T) {
        const x = A.t, T1 = A.T[0], T2 = A.T[1], hit = fly.contact, near = Math.exp(-(((x - A.beat) / 0.045) ** 2));
        if (A.course) { lead = 1; let h = 0; for (const c of A.course.hits) h = Math.max(h, Math.exp(-(((x - c) / 0.05) ** 2))); lag = x < T2 ? 0.105 * (1 - 0.8 * h) : 0.05; grip = x < T2 ? 0.75 - 1.0 * h : 0.2; gap = x < T2 ? 0.022 * (1 - h) : 0.01; open = 0.9; crownK = 0.7 + 0.5 * h; }
        else if (x < T1) { lag = 0.06; grip = 0.85 * smooth(x / T1); gap = 0.012; open = 0.6; }
        else if (x < T2) { const k = (x - T1) / (T2 - T1); lag = A.line ? 0.05 * (1 - k) : 0.060 * (1 - 0.92 * near) * (hit > 0 || A.disc ? 1 : 0.55); lead = A.line ? 1 : 0; grip = 0.9 - 1.25 * near - 0.4 * smooth(k * 1.5); gap = 0.020 * (1 - near); open = 1; crownK = 0.75 + 0.6 * near; }
        else { const k = (x - T2) / (A.T[2] - T2); lag = 0.05; gap = 0.014 * (1 - k); grip = 0.30 * (1 - k); open = 0.6 * (1 - k); }
        if (A.name === 'crown') { gap = 0.045; open = 1; crownK = 1.4; }
      }
      S.lag = damp(S.lag, lag, lag < S.lag ? 38 : 16, dt); S.lead = damp(S.lead, lead, 14, dt); S.gap = damp(S.gap, gap, gap < S.gap ? 30 : 10, dt); S.open = damp(S.open, open, 9, dt); S.crown = damp(S.crown, crownK, 10, dt);
      // ---- the look: they leave the blade and go round the hand as the month goes round
      const LK = fly.lookAt ?? 0, ap = smooth((LK - 2.75) / 0.9) * (1 - smooth((LK - 5.35) / 0.55)), full = Math.sin(Math.PI * clamp((LK - 3.3) / 2.3)); S.apart = ap; if (LK > 0) { grip = damp(0, 0, 1, 1) + 1.15 * smooth((LK - 2.6) / 0.6) * (1 - smooth((LK - 5.75) / 0.18)) - 0.25 * smooth((LK - 5.8) / 0.1) * (1 - smooth((LK - 6.1) / 0.4)); S.crown = damp(S.crown, 0.4 + 0.9 * full, 8, dt); S.open = Math.max(S.open, ap); }
      U.uOpen.value = S.open; U.uCrown.value = S.crown * (0.8 + 0.4 * S.fed) + 0.35 * SKIN.kill.value; U.uPhase.value = ap * t * 0.0;
      // ---- the pieces
      if ((S.strayT -= dt) < 0) { S.stray = S.stray < 0 ? Math.floor(Math.random() * 6) + 1 : -1; S.strayT = S.stray < 0 ? 2.5 + Math.random() * 4 : 1.1; }
      const last = fly.past(S.lag * S.lead, a); rel(last); hilt.position.copy(last.p); hilt.quaternion.copy(last.q); hilt.scale.setScalar(last.s); const burst = SKIN.kill.value * 0.5;
      for (let i = 0; i < 7; i++) {
        const b = sb[i], f = (i + 1) / 7, sn = spin[i], late = S.lag * (S.lead * (1 - f) + (1 - S.lead) * f); rel(fly.past(late, a)); const z = Z[i] - S.gap * (i + 1) - 0.004 * burst * i;
        const str = i === S.stray && !A && !LK ? 1 : 0; sn.k = damp(sn.k ?? 0, str, str ? 3 : 13, dt); sn.a = damp(sn.a, (S.gap - 0.004) * 9 * sn.e, 12, dt);
        v.set(X[i] * (1 + 9 * S.gap) + 0.050 * sn.k * (i % 2 ? -1 : 1) + burst * 0.020 * sn.e, 0.018 * sn.k + burst * 0.016 * Math.cos(i * 2.4) + 0.0022 * Math.sin(t * 1.1 + i * 1.3), z - 0.02 * sn.k); b.position.copy(v).multiplyScalar(a.s).applyQuaternion(a.q).add(a.p); b.quaternion.copy(a.q).multiply(q.setFromAxisAngle(AXZ, sn.a + 0.45 * sn.k * Math.sin(t * 2 + i) + 0.030 * Math.sin(t * 0.9 + i * 1.1))).multiply(q.setFromAxisAngle(AXX, 0.35 * sn.k + 0.6 * sn.a * 0.5)); b.scale.setScalar(a.s);
        if (ap > 0) {   // one after the other, the first of them last to come home
          const k = smooth(clamp(ap * 1.9 - 0.9 * (i / 6))), an = -TAU * i / 7 + 0.85 * (LK - 2.8) + 1.9, R = 0.455 + 0.012 * Math.sin(t * 1.7 + i); rest.p.set(Math.cos(an) * R, 0.055 + 0.05 * Math.sin(an + 0.6), -0.045 - Math.sin(an) * R); rest.q.setFromAxisAngle(AXY, -(an - Math.PI / 2) + 0).multiply(q.setFromAxisAngle(AXZ, 0.35 * Math.sin(t * 1.3 + i * 1.9))); const arc = Math.sin(Math.PI * k); b.position.lerp(rest.p, k); b.position.y += 0.24 * arc; b.quaternion.slerp(rest.q, k); b.scale.setScalar(1 + 0.12 * k);
        }
      }
      // ---- five fingers: they breathe, one of them taps, they let go and they close
      for (const F of fingers) {
        if ((F.tapT = (F.tapT ?? F.k) - dt) < 0) { F.tapT = 1.5 + Math.random() * 6; F.tap = 1; } F.tap = Math.max(0, F.tap - dt * 2.6); const want = grip + 0.05 * Math.sin(t * 1.7 + F.k * 1.1) + (A || LK ? 0 : 0.26 * Math.max(0, Math.sin(F.tap * Math.PI * 3)) * (F.tap > 0 ? 1 : 0)); F.v += ((want - F.a) * 420 - F.v * 26) * dt; F.a = clamp(F.a + F.v * dt, -0.30, 1.35);
        q2.identity(); const bend = [0.42, 0.40, 0.34]; F.J.forEach((j, i) => { if (i === 0) j.b.position.copy(j.p); else { const o = F.J[i - 1]; v.subVectors(j.p, o.p).applyQuaternion(o.b.quaternion); j.b.position.copy(o.b.position).add(v); } q2.multiply(q.setFromAxisAngle(F.axis, F.a * bend[i] * (F.f === 'thumb' ? 0.8 : 1))); j.b.quaternion.copy(q2); });
      }
      horn.position.copy(K.horn.p); horn.position.x += 0.012 + 0.006 * Math.sin(t * 0.9) + 0.03 * S.gap / 0.02; horn.position.z -= 0.006 + 0.4 * S.gap; horn.position.y += 0.004 * Math.sin(t * 1.3); horn.quaternion.setFromAxisAngle(AXY, 0.10 * Math.sin(t * 0.7) - 3 * S.gap).multiply(q.setFromAxisAngle(AXX, 0.16 * Math.sin(t * 0.55 + 1)));
      moon.position.copy(K.moon.p); moon.position.y += 0.0016 * Math.sin(t * 1.9); moon.scale.setScalar(1 + 0.012 * Math.sin(t * 2.4) - 0.03 * clamp(-F0(fingers) * 3)); moon.rotation.y = t * 0.1;
      // the crown always faces the eye
      v.copy(moon.position).multiplyScalar(hilt.scale.x).applyQuaternion(hilt.quaternion).add(hilt.position).multiplyScalar(sp.s).applyQuaternion(sp.q).add(sp.p); w.subVectors(eye, v).normalize(); M.lookAt(eye, v, AXY); q.setFromRotationMatrix(M); crown.position.copy(moon.position); crown.quaternion.copy(hilt.quaternion).invert().multiply(q2.copy(iq)).multiply(q);
      // ---- cloth: weights on strings, in the space the sword flies in
      const n = Math.max(1, Math.min(5, Math.ceil(dt * 120))), h = dt / n, flow = (S.flow ??= V()).set(0, 0, 2.6).applyQuaternion(sp.q); flow.x += 0.7; flow.z -= 0.5; const inLoose = (p, o) => o.copy(p).multiplyScalar(hilt.scale.x).applyQuaternion(hilt.quaternion).add(hilt.position).multiplyScalar(sp.s).applyQuaternion(sp.q).add(sp.p);
      strip.forEach((s, b) => {
        const pin = inLoose(ANCH[b], s.pin ??= V()), { P, O } = s, seg = s.seg * sp.s; if (s.fresh || pin.distanceToSquared(P[0]) > 6.25) { s.fresh = false; for (let i = 0; i < CN; i++) { P[i].copy(pin); P[i].y -= seg * i; O[i].copy(P[i]); } }
        s.last = (s.last ?? V()).copy(P[0]); for (let k = 1; k <= n; k++) { P[0].lerpVectors(s.last, pin, k / n); for (let i = 1; i < CN; i++) { u.subVectors(P[i], O[i]).multiplyScalar(0.955); O[i].copy(P[i]); P[i].add(u); const y = i / CN; P[i].addScaledVector(flow, h * h); P[i].y -= 0.5 * h * h; P[i].x += (0.75 * Math.sin(t * 1.3 + i * 0.5 + b * 2.1) + 0.35 * Math.sin(t * 2.9 + i * 0.9)) * y * h * h * 1.6; P[i].z += 0.6 * Math.cos(t * 1.1 + i * 0.6 + b) * y * h * h * 1.6; } for (let it = 0; it < 6; it++) for (let i = 1; i < CN; i++) { u.subVectors(P[i], P[i - 1]); const l = u.length() || 1e-6, e = (l - seg) / l; if (i === 1) P[i].addScaledVector(u, -e); else { P[i].addScaledVector(u, -e * 0.5); P[i - 1].addScaledVector(u, e * 0.5); } if (i > 1) { u.subVectors(P[i], P[i - 2]); const m = u.length() || 1e-6; if (m < 1.8 * seg) P[i].addScaledVector(u, 0.45 * (1.8 * seg - m) / m); } } /* linen does not fold like paper: it bends, wide */ }
        const at = (i, o) => o.copy(P[i]); lay(cloth, b, CN, at, (x) => 0.5 * WID[b] * sp.s * (0.45 + 0.75 * Math.sin(Math.min(1, x * 1.5) * 1.57)) * (1 - 0.35 * x), eye, 0.9);
      }); cloth.done();
      // ---- the thread: through the moon and every shard to the point; and home, from the elbow to the flower
      const inRoot = (p, o) => o.copy(p).multiplyScalar(sp.s).applyQuaternion(sp.q).add(sp.p), PT = S.pt ??= Array.from({ length: 9 }, () => V()); inLoose(v.copy(moon.position).setZ(moon.position.z - 0.062), PT[0]); for (let i = 0; i < 7; i++) inRoot(sb[i].position, PT[i + 1]); PT[8].copy(PT[7]).lerp(v.set(-X[6], 0, -0.24).applyQuaternion(sb[6].quaternion).add(sb[6].position).multiplyScalar(sp.s).applyQuaternion(sp.q).add(sp.p), 0.9); const cat = (A0, x, o) => { const m = A0.length - 1, i = Math.min(m - 1, Math.floor(x * m)), f = x * m - i, p0 = A0[Math.max(0, i - 1)], p1 = A0[i], p2 = A0[i + 1], p3 = A0[Math.min(m, i + 2)], f2 = f * f, f3 = f2 * f; for (const c of ['x', 'y', 'z']) o[c] = p1[c] + 0.5 * ((p2[c] - p0[c]) * f + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * f2 + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * f3); return o; };
      const wid = (z) => 0.00075 * Math.max(0.5, Math.abs(z)); lay(thread, 0, TN, (i, o) => cat(PT, i / (TN - 1), o), () => wid(sp.p.z) * 1.4, eye); const E0 = inLoose(v.set(0.009, -0.004, 0.452), S.e0 ??= V());
      // ---- the night round the glass: a haze that goes with every shard, and small stars adrift in it
      const PA = S.pa ??= Array.from({ length: 9 }, () => V());  for (let i = 0; i < 7; i++) inRoot(v.set(-X[i] * (1 - ap), 0, 0).applyQuaternion(sb[i].quaternion).add(sb[i].position), PA[i + 1]); u.subVectors(PA[1], PA[2]).multiplyScalar(0.6).add(PA[1]); inRoot(v.set(0, 0, -0.10 - S.gap), PA[0]).lerp(u, S.apart); u.subVectors(PA[7], PA[6]).multiplyScalar(0.6).add(PA[7]); PA[8].copy(PT[8]).lerp(u, S.apart); lay(aura, 0, AN, (i, o) => cat(PA, i / (AN - 1), o), (x) => 0.165 * sp.s * (1 + 0.25 * S.open) * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, 0.22 + x * 0.78))), eye); aura.done();
      const EN = S.en ??= V(), d = lotus ? E0.distanceTo(lotus) : 9; EN.copy(lotus ?? E0); U.uThread.value = damp(U.uThread.value, 1, 6, dt); S.tie = damp(S.tie ?? 0, lotus && d < 3.2 ? 1 : 0, 9, dt); const sag = Math.max(0.02, 0.30 - 0.12 * d) * S.tie;
      lay(thread, 1, TN, (i, o) => { const x = i / (TN - 1); o.lerpVectors(EN, E0, x * S.tie); const k = Math.sin(Math.PI * x); o.y -= sag * k * (1 + 0.15 * Math.sin(t * 1.1)); o.x += 0.020 * k * Math.sin(t * 0.9 + x * 6); o.z += 0.05 * k * Math.sin(t * 0.6 + x * 4); return o; }, (x) => 0.0008 * (1 + 0.6 * x), eye); thread.done();
    },
    fresh() { for (const s of strip) s.fresh = true; },
  };
}
const F0 = (L) => { let m = 9; for (const f of L) m = Math.min(m, f.a); return Math.min(0, m); };

// ---- the lotus ---------------------------------------------------------------------------------------------------------------------
// A dead grey flower over the forefinger of the hunter. It rides beside the finger, parallel to it and touching nothing. What the sword kills opens it:
// 0 = shut, ash, a petal or two hanging; 100 = wide open, turquoise, breathing, with threads of light, drifting pollen and petals of its own in orbit.
const RINGS = [   // petals, length, half width, closed, open (radians off the axis), curl closed, curl open, cup, lift, turn
  [8, 1.00, 0.34, 0.62, 1.42, 0.55, -0.55, 0.32, 0.00, 0], [8, 0.92, 0.31, 0.40, 1.02, 0.35, -0.35, 0.36, 0.03, 0.39], [7, 0.78, 0.27, 0.24, 0.68, 0.10, -0.15, 0.40, 0.06, 0.2], [6, 0.60, 0.21, 0.12, 0.42, -0.10, 0.10, 0.42, 0.08, 0.5]];
export function makeLotus(env, { few = false } = {}) {
  const U = { uGr: { value: grungeTexture() }, uT: SKIN.time, uO: { value: 0 }, uK: { value: 0 }, uBeat: { value: 0 }, uSt: { value: V(0, 0, 0) } }, P = [], A = [], B = [], C = [], I = [], NU = few ? 6 : 9, NV = few ? 2 : 4; let id = 0; const h1 = (n) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
  const petal = (an, r, loose = 0) => { const o = P.length / 3; for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { P.push(i / NU, j / NV * 2 - 1, 0); A.push(an, r[1] * (0.93 + 0.14 * h1(id)), r[2], h1(id + 0.5)); B.push(r[3] + 0.10 * (h1(id + 7) - 0.5), r[4] + 0.16 * (h1(id + 9) - 0.5), r[5], r[6]); C.push(r[7], r[8], loose); if (i < NU && j < NV) { const q = o + i * (NV + 1) + j; I.push(q, q + NV + 1, q + 1, q + 1, q + NV + 1, q + NV + 2); } } id++; };
  RINGS.forEach((r) => { for (let k = 0; k < r[0]; k++) petal((k + (h1(id) - 0.5) * 0.22) / r[0] * TAU + r[9], r); }); for (let k = 0; k < (few ? 0 : 5); k++) petal(k / 5 * TAU, [0, 0.42, 0.15, 1.2, 1.2, 0.8, 0.8, 0.45, 0], 1 + k);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(P.length), 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('aB', new THREE.Float32BufferAttribute(B, 4)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
  const m = new THREE.MeshPhysicalMaterial({ name: 'lotus', color: 0xffffff, roughness: 0.62, metalness: 0, envMap: env, envMapIntensity: 1.0, side: THREE.DoubleSide, sheen: 0 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U); const HEAD = `attribute vec4 aA, aB; attribute vec3 aC; uniform float uO, uT, uK; varying vec4 vL; varying float vId;
      // a petal is an arc: it leaves the heart at one angle and bends evenly to its point; across it is a shallow bowl
      void petal(out vec3 p, out vec3 n) { float u = position.x, v = position.y, o = clamp(uO * 1.25 - 0.25 * aA.w, 0.0, 1.0); float br = sin(uT * 1.5 + aA.w * 1.4) * (0.012 + 0.055 * uK), droop = step(0.86, aA.w) * (1.0 - uK) * 0.75;
        float a0 = mix(aB.x, aB.y, o) + br + droop, c = mix(aB.z, aB.w, o) + 0.5 * droop; if (abs(c) < 0.02) c = 0.02; float L = aA.y * mix(0.86, 1.0, uK), t = a0 + c * u, r = (cos(a0) - cos(t)) / c * L, h = (sin(t) - sin(a0)) / c * L;
        float w = aA.z * (0.20 * (1.0 - u) + pow(max(0.0, sin(3.14159 * pow(u, 0.72))), 0.85)) * (1.0 - 0.10 * (1.0 - uK) * sin(u * 19.0 + aA.w * 40.0) * abs(v)); float cup = aC.x * w * v * v * mix(1.5, 1.0, o); vec2 T = vec2(sin(t), cos(t)), N = vec2(-cos(t), sin(t));
        float fold = 0.020 * exp(-v * v * 40.0) * (1.0 - u); vec2 m = vec2(0.055 + r, aC.y + h) + N * (cup - fold); float ca = cos(aA.x), sa = sin(aA.x), x = v * w; p = vec3(m.x * ca - x * sa, m.y, m.x * sa + x * ca); vec2 nn = N; float k = -2.0 * aC.x * v; vec3 q = normalize(vec3(nn.x, nn.y, k)); n = vec3(q.x * ca - q.z * sa, q.y, q.x * sa + q.z * ca);
        if (aC.z > 0.5) { float s = smoothstep(0.55, 0.95, uK), a = uT * (0.35 + 0.05 * aC.z) + aC.z * 1.2566, tw = uT * 0.8 + aC.z * 2.0; vec3 l = p * s; float ct = cos(tw), st = sin(tw); l = vec3(l.x, l.y * ct - l.z * st, l.y * st + l.z * ct); n = vec3(n.x, n.y * ct - n.z * st, n.y * st + n.z * ct); p = l + s * vec3(cos(a) * 1.25, 0.35 + 0.18 * sin(a * 2.0 + aC.z), sin(a) * 1.25); if (s < 0.001) p = vec3(0.0); }
        vL = vec4(u, v, aA.w, aA.y); vId = aC.z; }`;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${HEAD}`).replace('#include <beginnormal_vertex>', 'vec3 lp, objectNormal; petal(lp, objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed = lp;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vL; varying float vId; uniform float uK, uBeat; ${NOISE}`).replace('#include <map_fragment>', `
      vec3 lG; { float u = vL.x, v = vL.y; vec3 g = texture2D(uGr, vec2(u * 0.35, v * 0.22) + vL.z * 7.1).rgb, f = texture2D(uGr, vec2(u * 0.9, v * 0.8) + vL.z * 3.3).rgb; float fan = v / (0.25 + 0.9 * u), vein = pow(abs(cos(fan * 9.0 + 0.6 * (g.r - 0.5))), 22.0) * smoothstep(1.0, 0.25, u) * smoothstep(0.25, 0.65, f.r + 0.15), mid = exp(-v * v * 260.0) * (1.0 - u * 0.7), tip = smoothstep(0.55, 1.0, u), edge = smoothstep(0.70, 1.0, abs(v));
        // what is still ash turns from the heart outwards
        float live = smoothstep(0.0, 0.30, uK * 1.35 - 0.45 * u - 0.20 * f.g + 0.10); if (f.b * 0.55 + g.g * 0.45 < 0.27 * (1.0 - live) && u > 0.35) discard;
        vec3 ash = mix(vec3(0.200, 0.195, 0.190), vec3(0.070, 0.064, 0.062), smoothstep(0.35, 0.75, g.r * 0.6 + f.g * 0.4)); ash = mix(ash, vec3(0.030, 0.022, 0.019), max(edge * 0.75 * f.r, max(vein * 0.55, tip * 0.45))); vec3 sea = mix(vec3(0.006, 0.066, 0.085), vec3(0.085, 0.330, 0.320), smoothstep(0.1, 1.0, u + 0.3 * (f.g - 0.5))); sea = mix(sea, vec3(0.42, 0.66, 0.62), 0.45 * tip * edge + 0.25 * tip); sea *= 0.72 + 0.5 * f.r;
        diffuseColor.rgb = mix(ash, sea, live); float run = 0.5 + 0.5 * sin(u * 7.0 - uT * 2.2 + vL.z * 6.0); lG = vec3(0.030, 0.300, 0.290) * live * uK * ((vein * 0.38 + mid * 0.75) * (0.35 + 0.65 * run) + 0.42 * (1.0 - u) * (1.0 - u) + 0.35 * uBeat * (1.0 - 0.5 * u)); }`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += lG;').replace(...MOONLIT(0.45, 1.15));
  }; m.customProgramCacheKey = () => 'lotus1';
  const root = new THREE.Group(), flower = new THREE.Mesh(g, m); root.name = 'lotus'; root.add(flower);
  // the heart: the seed head, stamens that stand up as it wakes, pollen that leaves it
  const seed = new THREE.LatheGeometry([[0, 0.02], [0.05, 0.02], [0.095, 0.17], [0.112, 0.20], [0.100, 0.215], [0, 0.205]].map(([x, y]) => new THREE.Vector2(x, y)), 14), sm = new THREE.MeshStandardMaterial({ name: 'lotusheart', color: 0x4a4640, roughness: 0.75, envMap: env, emissive: 0x0c5a54, emissiveIntensity: 0 }), heart = new THREE.Mesh(seed, sm); root.add(heart);
  const NS = few ? 0 : 22, sg = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0035, 0.006, 1, 4).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ name: 'stamen', color: 0x6a7a74, roughness: 0.5, envMap: env, emissive: 0x2a8f84, emissiveIntensity: 0 }), Math.max(1, NS)), bead = new THREE.InstancedMesh(new THREE.SphereGeometry(0.014, 6, 5), sg.material, Math.max(1, NS)); if (NS) root.add(sg, bead);
  const NM = few ? 0 : 16, mote = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ name: 'pollen', transparent: true, depthWrite: false, uniforms: { uK: U.uK }, vertexShader: 'varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; vec4 p = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); p.xy += position.xy * length(vec3(modelViewMatrix * instanceMatrix * vec4(1.0, 0.0, 0.0, 0.0))); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec2 vU; uniform float uK; void main() { float r = length(vU); if (r > 1.0) discard; gl_FragColor = vec4(vec3(0.10, 0.50, 0.46), pow(1.0 - r, 1.6) * 0.75 * smoothstep(0.35, 0.8, uK));\n#include <colorspace_fragment>\n}' }), Math.max(1, NM)); if (NM) root.add(mote); mote.renderOrder = 3;
  root.traverse((o) => { o.frustumCulled = false; o.userData.noSkin = true; }); const M = new THREE.Matrix4(), q = Q(), p = V(), s = V(), d = V(), S = { k: 0, o: 0.02, beat: 0, on: false, p: V(), v: V(), q: Q(), was: 0 };
  return {
    root, U, S, size: 0.0255,
    /** at: beside the finger, up: away from its back, along: the way it points; k: the feud 0..1. It rides with the finger: only a breath of its own on top. */
    update(t, dt, { at, up, along, k = 0, scale = 1 }) {
      dt = Math.min(dt, 0.05); if (k > S.was + 0.004) S.beat = 1; S.was = k; S.beat *= Math.exp(-dt * 4.5); S.k = damp(S.k, k, k > S.k ? 3.2 : 1.4, dt); S.o = damp(S.o, 0.06 + 0.94 * smooth(S.k * 1.15) + 0.05 * S.beat, 3, dt); U.uK.value = S.k; U.uO.value = clamp(S.o); U.uBeat.value = S.beat;
      d.copy(along).addScaledVector(up, -along.dot(up)).normalize(); p.crossVectors(up, d); M.makeBasis(p, up, d); q.setFromRotationMatrix(M); root.quaternion.copy(q); root.rotateY(t * (0.10 + 0.20 * S.k)); root.position.copy(at).addScaledVector(up, 0.0011 * Math.sin(t * 1.5)); root.scale.setScalar(this.size * scale * (0.80 + 0.26 * S.k + 0.07 * S.beat + 0.022 * S.k * Math.sin(t * 1.5)));
      sm.emissiveIntensity = 0.9 * S.k * S.k + 0.6 * S.beat * S.k; sg.material.emissiveIntensity = 0.8 * S.k; const w = smooth((S.k - 0.18) / 0.4);
      for (let i = 0; i < NS; i++) { const a = i / NS * TAU * 3.0 + i, r = 0.10 + 0.025 * (i % 3), len = (0.10 + 0.17 * w) * (0.85 + 0.25 * ((i * 7) % 5) / 5), tilt = 0.18 + 0.50 * w * (0.6 + 0.4 * ((i * 3) % 4) / 4) + 0.05 * Math.sin(t * 1.9 + i); d.set(Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)); q.setFromUnitVectors(AXY, d); p.set(Math.cos(a) * r, 0.09, Math.sin(a) * r); sg.setMatrixAt(i, M.compose(p, q, s.set(1, len, 1))); p.addScaledVector(d, len); bead.setMatrixAt(i, M.compose(p, q, s.setScalar(0.5 + 0.5 * w))); } if (NS) sg.instanceMatrix.needsUpdate = bead.instanceMatrix.needsUpdate = true;
      if (NM) { mote.visible = S.k > 0.35; if (mote.visible) { for (let i = 0; i < NM; i++) { const f = (t * (0.16 + 0.05 * (i % 4)) + i * 0.618) % 1, a = i * 2.4 + f * 2.2, r = 0.10 + 0.75 * f; p.set(Math.cos(a) * r, 0.25 + 1.35 * f, Math.sin(a) * r); mote.setMatrixAt(i, M.compose(p, q.identity(), s.setScalar(0.034 * Math.sin(Math.PI * f) + 0.0001))); } mote.instanceMatrix.needsUpdate = true; } }
    },
  };
}
