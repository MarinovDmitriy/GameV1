// SAYONARA "See You in the Next One": the flower and the leaf of the spider lily, which never see each other. Two revolvers that grew instead of being made.
// The body (tools/skins/higan.py) hangs on the nodes of the old pistol, so the grip, the recoil and the reload stay what they were. Everything that moves by itself moves on the graphics card.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { assetBuffer } from '../core/assets.js';
import { gltfLoader } from '../core/gltf.js';
import { grungeTexture } from './vmNoir.js';
import { NOISE } from './vmMoon.js'; import { strand } from './vmSignature.js';
import { SKIN } from './vmTime.js'; import { carve, PLACES } from './vmEngrave.js';
import { makeFlight, hang, seg, lin, bump } from './vmFlight.js'; import { SHOW, fit } from './vmShow.js';
import higanGlb from '../assets/skins/higan.glb';

/** Relief out of mBump: never steep, and gone where a pixel is wider than the grain, so nothing sparkles. */
export const BUMP = (amp, most = '0.5') => `{ vec3 vp = -vViewPosition, sX = dFdx(vp), sY = dFdy(vp), r1 = cross(sY, normal), r2 = cross(normal, sX); float dt2 = dot(sX, r1) * faceDirection, wd = length(fwidth(vOb)), am = ${amp} * length(sX) / (length(dFdx(vOb)) + 1e-7) * (1.0 - smoothstep(0.00018, 0.00075, wd)); vec3 gr = sign(dt2) * (dFdx(mBump) * r1 + dFdy(mBump) * r2) * am / max(abs(dt2), 1e-12); float gl = length(gr); gr *= ${most} / (${most} + gl); normal = normalize(normal - gr); }`;
const V = (x, y, z) => new THREE.Vector3(x, y, z), KIND = { cord: 0, stem: 1, lacquer: 2, mask: 3, tooth: 4, horn: 5 };
let KIT = null, wait = null;
export function loadHigan() { return (wait ??= typeof document === 'undefined' ? Promise.resolve(null) : assetBuffer(higanGlb).then((b) => new Promise((ok, no) => gltfLoader().parse(b, '', ok, no))).then((r) => { const K = {}; r.scene.updateMatrixWorld(true); r.scene.traverse((o) => { if (o.isMesh) K[o.name.replace(/_\d+$/, '')] = tag(o); }); return (KIT = build(K)); }).catch((e) => { console.warn('higan glb', e); wait = null; return null; })); }
export const higanReady = () => !!KIT;
function tag(o) { const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); const n = g.attributes.position.count, k = KIND[o.material.name] ?? 1; const c = g.attributes.color, C = new Float32Array(n * 3); for (let i = 0; i < n; i++) { C[i * 3] = c ? c.getX(i) : 1; C[i * 3 + 1] = c ? c.getY(i) : 0; C[i * 3 + 2] = c ? c.getZ(i) : 0; } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(n).fill(k), 1)); return g; }
function build(K) {
  const M = (...n) => mergeGeometries(n.map((x) => K[x]));
  return { body: [M('grip', 'stems', 'plate', 'face', 'teeth', 'horns'), M('grip', 'stems', 'plate', 'faceB', 'hornB')], jaw: M('jaw', 'teethJ'), husk: K.husk, bulb: K.bulb, vein: K.vein, trigger: K.trigger, eye: [eyes([1]), eyes([-1, 1])], flower: lily(), leaves: leaves() };
}
/** Two balls behind the sockets of the mask. aS: which. */
function eyes(L) { return mergeGeometries(L.map((e) => { const g = new THREE.SphereGeometry(0.0062, 18, 12); g.translate(e * 0.0084, 0.0906, 0.0385); g.deleteAttribute('uv'); g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(Array.from({ length: g.attributes.position.count }, () => [e * 0.0084, 0.0906, 0.0385]).flat()), 3)); return g; })); }
/** A lily as numbers: the graphics card bends it. aP: along 0..1, across -1..1, the angle round the stem, 0 petal / 1 stamen. One unit = the length of a petal. */
function lily() {
  const P = [], I = [], add = (a, n, m, kind) => { const b = P.length / 4; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) P.push(i / n, j / m * 2 - 1, a, kind); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = b + i * (m + 1) + j; I.push(q, q + 1, q + m + 1, q + 1, q + m + 2, q + m + 1); } };
  for (let i = 0; i < 6; i++) add(i / 6 * 2 * Math.PI, 16, 4, 0); for (let i = 0; i < 7; i++) add((i + 0.37) / 7 * 2 * Math.PI, 14, 3, 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('aP', new THREE.Float32BufferAttribute(P, 4)); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(P.length / 4 * 3), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(P.length / 4 * 3).fill(0.577), 3)); g.setIndex(I); return g;
}
/** The other brother has only leaves: straps that come out of the throat and lie back along the barrel. */
function leaves() {
  const P = [], N = [], C = [], K = [], I = [], L = [[70, 0.155, 0.018, -0.170], [118, 0.120, 0.026, -0.150], [20, 0.115, 0.030, -0.160], [160, 0.135, 0.014, -0.185], [-20, 0.100, 0.022, -0.200], [95, 0.090, 0.036, -0.215], [200, 0.090, 0.024, -0.225]], up = V(0, 1, 0), t = V(0, 0, 0), q = V(0, 0, 0), s = V(0, 0, 0), n = V(0, 0, 0);
  L.forEach(([a, len, lift, z0], l) => { const w = a * Math.PI / 180, o = V(Math.cos(w), Math.sin(w), 0), at = (k, r) => r.set(o.x * (0.0165 + lift * Math.sin(k * 2.5) * (1 - 0.25 * k)), 0.063 + o.y * (0.0185 + lift * Math.sin(k * 2.5)) - 0.030 * k * k * (l % 2 ? 1.4 : 0.8), z0 - len * k + 0.012 * Math.sin(k * 3 + l)), b = P.length / 3, n0 = 16; for (let i = 0; i <= n0; i++) { const k = i / n0; at(k, q); at(Math.min(1, k + 0.02), t).sub(at(Math.max(0, k - 0.02), n)).normalize(); s.crossVectors(t, o).normalize(); n.crossVectors(s, t).normalize(); const W = 0.0042 * Math.min(1, k * 9 + 0.35) * (1 - k ** 3.2); for (let j = -1; j <= 1; j++) { P.push(q.x + s.x * W * j + n.x * Math.abs(j) * W * 0.45, q.y + s.y * W * j + n.y * Math.abs(j) * W * 0.45, q.z + s.z * W * j); N.push(n.x - s.x * j * 0.4, n.y - s.y * j * 0.4, n.z - s.z * j * 0.4); C.push(0.9, k, j ? 0.7 : 0); K.push(6 + Math.min(0.99, k)); } if (i < n0) for (let j = 0; j < 2; j++) { const x = b + i * 3 + j; I.push(x, x + 1, x + 3, x + 1, x + 4, x + 3); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); return g;
}

/** What the pair knows. part: 1 at the farewell, dies away: the flower falls apart, and for that long the other one blooms. */
export const HIGAN = { fill: { value: 1 }, part: { value: 0 } };
const PASS = (v, extra = '') => (sh, U) => { Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute float aK; varying float vK; varying vec3 vOb, vOn; uniform float uT, uShot; ${extra}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvOb = position; vOn = normal; vK = aK; ${v}`); };
function grown(env, U) {   // everything that does not bleed: cord, stem, lacquer, mask, gold, horn, leaf
  const m = new THREE.MeshPhysicalMaterial({ name: 'higan', vertexColors: true, roughness: 0.4, metalness: 0, envMap: env, envMapIntensity: 1.7, clearcoat: 0.6, clearcoatRoughness: 0.16, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    PASS('if (aK > 5.9) { float k = aK - 6.0; transformed += vec3(sin(uT * 1.1 + position.x * 90.0), sin(uT * 1.4 + position.z * 40.0), 0.0) * 0.0035 * k * k + vec3(0.0, 0.010, 0.004) * uShot * k * k; }')(sh, U);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vK; varying vec3 vOb, vOn; uniform float uKill, uFold; ${NOISE}`).replace('#include <color_fragment>', '')
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      vec3 hGlow = vec3(0.0); float mBump = 0.0, hCoat = 1.0; {
        vec3 on = normalize(vOn), g = tri(vOb * 9.0, on), h = tri(vOb * 34.0 + 0.3, on), b = tri(vOb * 3.1 + 0.6, on); float ao = vColor.r, dirt = vColor.g, ridge = vColor.b; vec3 c; float r, mt = 0.0;
        // the blood that has run down everything and dried in every corner
        float old = smoothstep(0.62, 0.30, ao) * smoothstep(0.35, 0.6, g.r + 0.25 * dirt), wet = smoothstep(0.56, 0.66, b.g + 0.10 * dirt);
        if (vK < 0.5) { float th = 0.5 + 0.5 * sin((vOb.y * 0.93 - vOb.z * 0.36) * 5200.0); c = mix(vec3(0.010, 0.007, 0.008), vec3(0.055, 0.040, 0.042), ridge * (0.5 + 0.5 * th)); c = mix(c, vec3(0.050, 0.003, 0.006), 0.75 * smoothstep(0.45, 0.7, g.g)); r = 0.62 - 0.25 * wet; mBump = 0.35 * th + 0.4 * h.g; hCoat = 0.10; }
        else if (vK < 1.5) { float fib = tri(vec3(vOb.xy * 60.0, vOb.z * 7.0), on).g; c = mix(vec3(0.0045, 0.0060, 0.0040), vec3(0.026, 0.033, 0.018), smoothstep(0.35, 0.65, fib) * ao); c = mix(c, vec3(0.105, 0.098, 0.056), 0.55 * ridge * smoothstep(0.4, 0.6, h.r)); c = mix(c, vec3(0.036, 0.0015, 0.003), 0.55 * smoothstep(0.5, 0.62, g.b)); r = 0.30 + 0.22 * fib - 0.14 * wet; mBump = 0.9 * fib + 0.5 * h.g; hCoat = 0.35 + 0.6 * wet; }
        else if (vK < 2.5) { vec2 cr = cell(vOb.zy * vec2(95.0, 130.0) + g.rg * 0.7); float chip = smoothstep(0.55, 0.9, ridge) * smoothstep(0.45, 0.6, h.r); c = mix(vec3(0.0040, 0.0025, 0.0030), vec3(0.030, 0.002, 0.004), smoothstep(0.55, 0.75, g.g)); float ck = (1.0 - smoothstep(0.0, 0.05, cr.x)) * smoothstep(0.45, 0.6, b.r); c = mix(c, vec3(0.070, 0.006, 0.006), max(chip, 0.5 * ck)); r = 0.10 + 0.4 * max(chip, ck) + 0.12 * smoothstep(0.5, 0.7, h.g); mBump = -0.6 * ck - 0.5 * chip; }
        else if (vK < 3.5) {   // gofun: shell white over wood, rubbed, cracked, and red where it was painted by hand
          vec2 cr = cell(vOb.xy * vec2(330.0, 290.0) + g.rg * 1.3); float ck = (1.0 - smoothstep(0.0, 0.07, cr.x)) * smoothstep(0.38, 0.58, b.g); c = mix(vec3(0.21, 0.175, 0.135), vec3(0.36, 0.315, 0.25), ridge * 0.6 + 0.4 * h.r); c *= 0.30 + 0.70 * ao; c = mix(c, vec3(0.085, 0.004, 0.006), 0.92 * smoothstep(0.60, 0.34, ao)); c = mix(c, vec3(0.012, 0.006, 0.005), 0.8 * ck);
          float run = smoothstep(0.62, 0.74, texture2D(uGr, vec2(vOb.x * 26.0, vOb.y * 3.0)).r) * smoothstep(0.5, 0.9, on.z); c = mix(c, vec3(0.060, 0.002, 0.004), run); r = 0.34 + 0.25 * ck - 0.18 * run; mBump = -0.9 * ck; hCoat = 0.45; }
        else if (vK < 4.5) { c = mix(vec3(0.035, 0.018, 0.010), vec3(0.62, 0.40, 0.16), ao * (0.5 + 0.5 * ridge)); mt = 0.9; r = 0.34 + 0.2 * h.g; hCoat = 0.2; }
        else if (vK < 5.5) { float ri = tri(vOb * vec3(14.0, 14.0, 60.0), on).r; c = mix(vec3(0.007, 0.005, 0.005), vec3(0.060, 0.040, 0.030), 0.6 * ridge + 0.25 * smoothstep(0.5, 0.7, ri)); c = mix(c, vec3(0.070, 0.003, 0.005), smoothstep(0.012, 0.036, vOb.z)); r = 0.30 + 0.2 * ri; mBump = ri; hCoat = 0.5; }
        else { float k = vK - 6.0; float st = 0.5 + 0.5 * sin(ridge * 26.0 + g.g * 2.0); c = mix(vec3(0.0045, 0.0075, 0.0048), vec3(0.020, 0.029, 0.015), 0.6 * st + 0.4 * h.r); c = mix(c, vec3(0.060, 0.005, 0.006), smoothstep(0.65, 1.0, k + 0.25 * (g.r - 0.5))); r = 0.42 + 0.2 * h.g; hCoat = 0.35; }
        if (vK < 1.5 || vK > 2.5) c = mix(c, vec3(0.022, 0.001, 0.002), 0.7 * old * step(0.5, abs(vK - 4.0)));
        diffuseColor.rgb = c * (0.35 + 0.65 * ao); roughnessFactor = clamp(r, 0.05, 1.0); metalnessFactor = mt;
      }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + BUMP('0.00020'))
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= hCoat;');
  };
  m.customProgramCacheKey = () => 'higan1'; return carve(m, 'sayonara', { place: PLACES.higan, pos: 'vOb', where: '&& vK > 1.5 && vK < 2.5' });   // his name, cut into the lacquer of the plate
}
function bloodGlass(env, U, vein) {   // a skin full of blood. The level keeps level whatever the hand does; something in there turns over in its sleep
  const m = new THREE.MeshPhysicalMaterial({ name: vein ? 'higanvein' : 'higanbulb', vertexColors: true, roughness: 0.10, metalness: 0, envMap: env, envMapIntensity: 1.9, clearcoat: 1, clearcoatRoughness: 0.05 });
  m.onBeforeCompile = (sh) => {
    PASS('vUp = (vec4(0.0, 1.0, 0.0, 0.0) * modelMatrix).xyz; vEy = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz - position;', 'varying vec3 vUp, vEy;')(sh, U);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n#define VEIN ${vein ? 1 : 0}\nvarying float vK; varying vec3 vOb, vOn, vUp, vEy; uniform float uKill, uFold, uFill, uShot; ${NOISE}`).replace('#include <color_fragment>', '')
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      vec3 hGlow = vec3(0.0); float mBump = 0.0; {
        vec3 on = normalize(vOn), e = normalize(vEy), up = normalize(vUp), g = tri(vOb * 11.0, on), h = tri(vOb * 40.0, on); float face = clamp(dot(on, e), 0.0, 1.0), ao = vColor.r;
        // threads in the skin
        vec3 tw = abs(on); vec2 fl = tw.x > tw.y ? vOb.zy : vOb.zx; float n1 = texture2D(uGr, fl * vec2(9.0, 26.0) + 0.2).g, n2 = texture2D(uGr, fl * vec2(4.0, 13.0) + 0.7).r, th = (1.0 - smoothstep(0.012, 0.05, abs(n1 - 0.5))) * smoothstep(0.35, 0.6, n2) * smoothstep(0.02, 0.2, abs(tw.x - tw.y));
        #if VEIN
          float run = 0.5 + 0.5 * sin(vOb.z * 95.0 + uT * 5.2 + 1.6 * sin(vOb.z * 41.0 - uT * 1.7)), full = 1.0, line = 0.0; vec3 deep = mix(vec3(0.020, 0.0006, 0.0015), vec3(0.135, 0.004, 0.008), pow(run, 2.0) * (0.45 + 0.55 * uKill + 0.35 * uShot));
        #else
          float lv = dot(vOb, up) + 0.0012 * sin(vOb.z * 160.0 + uT * 3.1) + 0.0010 * sin(vOb.x * 210.0 - uT * 2.3) + 0.004 * uShot * sin(vOb.z * 90.0 + uT * 40.0), top = mix(-0.0215, 0.0205, uFill), full = smoothstep(0.0009, -0.0009, lv - top), line = exp(-pow((lv - top) / 0.0011, 2.0));
          vec3 deep = mix(vec3(0.014, 0.0004, 0.0012), vec3(0.120, 0.003, 0.007), pow(face, 1.6) * (0.55 + 0.45 * smoothstep(0.35, 0.65, texture2D(uGr, vOb.zy * 7.0 + vec2(uT * 0.02, sin(uT * 0.3) * 0.04)).r)));
          // the eye that drifts up to the skin, looks and sinks again
          float sl = floor(uT / 7.0), ph = fract(uT / 7.0), near = smoothstep(0.10, 0.32, ph) * smoothstep(0.95, 0.70, ph); vec3 s = vOb - e * 0.012; vec2 q = vec2(s.z - 0.022 * sin(sl * 2.1) - 0.004 * sin(uT * 0.5), dot(s, normalize(cross(e, vec3(0.0, 0.0, 1.0)))) - 0.004 * sin(sl * 3.7)) / 0.0098;
          float lid = 0.62 * smoothstep(0.30, 0.42, ph) * (1.0 - smoothstep(0.66, 0.70, ph)) * (0.6 + 0.4 * (1.0 - uFold)), alm = 1.0 - smoothstep(-0.05, 0.07, abs(q.y) - lid * (1.0 - q.x * q.x)), iris = 1.0 - smoothstep(0.34, 0.40, length(q - vec2(0.18 * sin(uT * 1.3), 0.0))), pup = 1.0 - smoothstep(0.10, 0.14, length((q - vec2(0.18 * sin(uT * 1.3), 0.0)) * vec2(1.7, 0.8)));
          vec3 look = mix(vec3(0.26, 0.17, 0.13) * (0.55 + 0.45 * (1.0 - smoothstep(0.4, 1.0, abs(q.x)))), vec3(0.16, 0.055, 0.010), iris) * (1.0 - pup); deep = mix(deep, mix(vec3(0.006, 0.0002, 0.0005), look * 0.55, alm), near * full * (1.0 - smoothstep(0.85, 1.25, length(q * vec2(0.9, 1.25)))) * 0.94);
        #endif
        vec3 dry = vec3(0.016, 0.004, 0.004) * (0.5 + 0.9 * h.r) + vec3(0.030, 0.0012, 0.002) * smoothstep(0.5, 0.65, g.g);   // the empty part: a stained skin
        vec3 c = mix(dry, deep, full); c = mix(c, vec3(0.012, 0.0004, 0.001), 0.8 * th); c += vec3(0.10, 0.006, 0.008) * line * (1.0 - th);
        diffuseColor.rgb = c * 0.35 * (0.4 + 0.6 * ao); hGlow = c * full * (0.55 + 0.35 * uKill) * (0.4 + 0.6 * ao) + vec3(0.030, 0.001, 0.002) * pow(1.0 - face, 3.0); roughnessFactor = 0.09 + 0.10 * h.g + 0.16 * (1.0 - full); metalnessFactor = 0.0; mBump = 0.9 * th;
      }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + BUMP('0.00016', '0.3')).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += hGlow;');
  };
  m.customProgramCacheKey = () => 'higanblood' + (vein ? 1 : 0); return m;
}
function lilyMaterial(env, U) {   // uL: open (1) or not, withered (1), seed, size
  const m = new THREE.MeshPhysicalMaterial({ name: 'higanlily', roughness: 0.36, metalness: 0, envMap: env, envMapIntensity: 1.0, side: THREE.DoubleSide, clearcoat: 0.35, clearcoatRoughness: 0.3, sheen: 0.5, sheenColor: new THREE.Color(0x8a1018), sheenRoughness: 0.5 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aP; varying vec4 vP; varying float vO; uniform vec4 uL; uniform float uT, uShot, uKill, uFold, uPart;
      float open1(float a) { float want = mix(1.0 - uFold / 0.88, uPart, uL.x); want = mix(want, want * (1.0 - uPart), 1.0 - uL.x); float q = fract(a * 0.7 + uL.z * 0.37); return smoothstep(q * 0.45, q * 0.45 + 0.55, clamp(want, 0.0, 1.0)); }   // one after another
      vec3 bend(vec4 p, float o) {   // an arc of even curvature, in closed form
        float s = sin(p.z * 5.0 + uL.z), br = 0.05 * sin(uT * 1.2 + p.z * 3.0 + uL.z), a, b, l, w; vec3 rd = vec3(cos(p.z), sin(p.z), 0.0), tg = vec3(-rd.y, rd.x, 0.0);
        if (p.w < 0.5) { a = mix(0.20, 0.62, o) + 0.05 * s; b = mix(-0.42, 3.35 + 0.35 * s, o) + br * o + 0.55 * uShot * o; l = 1.0; w = 0.105 * pow(max(0.0, sin(3.1416 * min(1.0, 0.06 + p.x * 0.95))), 0.75) * mix(0.75, 1.0, o); }
        else { a = mix(0.10, 0.95, o) + 0.06 * s; b = mix(0.05, -0.95 + 0.2 * s, o) + br * 0.7 * o; l = mix(0.72, 1.62 + 0.12 * s, o); w = 0.0125 * (1.0 - 0.35 * p.x) + 0.020 * smoothstep(0.945, 0.965, p.x) * (1.0 - smoothstep(0.985, 1.0, p.x)); }
        float t = a + b * p.x; vec2 c = abs(b) < 0.001 ? vec2(sin(a), cos(a)) * p.x : vec2(cos(a) - cos(t), sin(t) - sin(a)) / b; vec2 n = vec2(cos(t), -sin(t));
        float wave = p.w < 0.5 ? 0.030 * sin(p.x * 30.0 + p.z * 7.0) * p.y * p.y * p.x * o : 0.0, cup = p.w < 0.5 ? 0.030 * (p.y * p.y) * (1.0 - 0.6 * p.x) : 0.0;
        vec3 q = rd * (c.x * l + (p.w < 0.5 ? 0.13 : 0.05)) + vec3(0.0, 0.0, -c.y * l) + tg * w * p.y; q += (rd * n.x + vec3(0.0, 0.0, -n.y)) * (cup + wave) * -1.0; if (p.w > 0.5) q += (rd * n.x + vec3(0.0, 0.0, -n.y)) * w * (1.0 - p.y * p.y) * 1.2; q.y -= 0.10 * p.x * p.x * uL.y; return q; }`)
      .replace('#include <beginnormal_vertex>', 'float o1 = open1(aP.z); vec3 h0 = bend(aP, o1), hx = bend(aP + vec4(0.02, 0.0, 0.0, 0.0), o1) - h0, hy = bend(aP + vec4(0.0, 0.05, 0.0, 0.0), o1) - h0, objectNormal = normalize(cross(hy, hx) + vec3(0.0, 0.0, 1e-9)); vP = aP; vO = o1;')
      .replace('#include <begin_vertex>', 'vec3 transformed = h0;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vP; varying float vO; uniform vec4 uL; uniform float uKill; uniform sampler2D uGr;')
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      vec3 hGlow = vec3(0.0); { float n = texture2D(uGr, vP.xy * vec2(0.9, 0.12) + vP.z).r, mid = exp(-abs(vP.y) * 7.0), rib = 0.5 + 0.5 * sin(vP.y * 24.0); vec3 c;
        if (vP.w < 0.5) { c = mix(vec3(0.30, 0.006, 0.012), vec3(0.095, 0.001, 0.005), smoothstep(0.1, 0.9, vP.x + 0.3 * (n - 0.5))); c *= 0.72 + 0.28 * rib; c = mix(c, vec3(0.030, 0.0005, 0.002), 0.6 * mid); c = mix(c, vec3(0.016, 0.0008, 0.0015), smoothstep(0.80, 1.0, vP.x)); }
        else { c = mix(vec3(0.24, 0.005, 0.010), vec3(0.34, 0.020, 0.020), vP.x); c = mix(c, vec3(0.30, 0.19, 0.055), smoothstep(0.945, 0.955, vP.x)); }
        c = mix(c, mix(vec3(0.026, 0.012, 0.008), vec3(0.062, 0.030, 0.017), n) * (0.7 + 0.3 * rib), uL.y * (1.0 - 0.9 * vO)); diffuseColor.rgb = c; roughnessFactor = mix(0.30, 0.75, uL.y * (1.0 - vO)); hGlow = c * (0.10 + 0.25 * uKill) * (1.0 - 0.7 * uL.y); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += hGlow;');
  };
  m.customProgramCacheKey = () => 'higanlily1'; return m;
}
function eyeMaterial(U) {   // it does not blink. Old gold, a slit, and it finds the one who holds it
  return new THREE.ShaderMaterial({ name: 'higaneye', uniforms: U, vertexShader: 'attribute vec3 aC; varying vec3 vN, vE; void main() { vN = position - aC; vE = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz - aC; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT, uKill, uFold; varying vec3 vN, vE; float h(float n) { return fract(sin(n * 91.7) * 4375.5); }
      void main() { vec3 n = normalize(vN), e = normalize(vE); float s = floor(uT * 0.9), k = step(0.62, h(s)); e = normalize(e + k * vec3(h(s + 3.0) - 0.5, (h(s + 7.0) - 0.5) * 0.6, 0.0) * 0.9); vec3 u = normalize(cross(vec3(0.0, 1.0, 0.0), e)), v = cross(e, u); vec2 q = vec2(dot(n, u), dot(n, v)); float r = length(q), a = atan(q.y, q.x), fr = step(0.0, dot(n, e));
        float ir = (1.0 - smoothstep(0.50, 0.56, r)) * fr, w = mix(0.15, 0.055, 1.0 - uFold), pu = (1.0 - smoothstep(0.85, 1.15, length(q / vec2(w, 0.40)))) * fr, fib = 0.6 + 0.4 * sin(a * 23.0 + 3.0 * sin(a * 7.0));
        vec3 c = vec3(0.115, 0.062, 0.040) * (1.0 - 0.6 * smoothstep(0.5, 1.0, r)); c = mix(c, vec3(0.14, 0.006, 0.006), smoothstep(0.55, 0.95, sin(a * 11.0 + r * 9.0)) * 0.7); c = mix(c, mix(vec3(0.62, 0.30, 0.045), vec3(0.30, 0.035, 0.008), smoothstep(0.12, 0.5, r)) * fib, ir); c *= 1.0 - pu; c *= 0.75 + 0.5 * uKill; c += vec3(0.42, 0.36, 0.30) * smoothstep(0.985, 0.996, dot(n, normalize(e + vec3(-0.35, 0.45, 0.0)))); gl_FragColor = vec4(c, 1.0); #include <colorspace_fragment>\n }`.replace(' #include', '\n#include') });
}
const mats = new Map();
function matsOf(env) { let M = mats.get(env ?? 0); if (M) return M; const U = { uGr: { value: grungeTexture() }, uT: SKIN.time, uKill: SKIN.kill, uShot: SKIN.shot, uFold: SKIN.fold, uFill: HIGAN.fill, uPart: HIGAN.part }, lilyOf = (w, y, seed) => lilyMaterial(env, { ...U, uL: { value: new THREE.Vector4(w, y, seed, 1) } }); M = { grown: grown(env, U), bulb: bloodGlass(env, U, false), vein: bloodGlass(env, U, true), eye: eyeMaterial(U), lily: [0, 1.7, 3.9].map((s) => lilyOf(0, 0, s)), dead: [0.6, 2.9].map((s) => lilyOf(1, 1, s)) }; mats.set(env ?? 0, M); return M; }
const Z = V(0, 0, -1);
/** Grows over one pistol (the parent of the node `cylinder`). side: 0 the leaf, 1 the flower. Returns what was added, so it can be taken off. */
export function growHigan(gun, side, env) {
  const K = KIT, M = matsOf(env), out = [], node = (n) => gun.getObjectByName(n), put = (g, m, to = gun) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.userData.noSkin = o.userData.shell = true; to.add(o); out.push(o); return o; };
  put(K.body[1 - side], M.grown); put(K.vein, M.vein); put(K.bulb, M.bulb, node('cylinder')); put(K.husk, M.grown, node('cylinder')); put(K.jaw, M.grown, node('hammer')); put(K.trigger, M.grown, node('trigger')); put(K.eye[side], M.eye);
  const bloom = (m, p, d, s) => { const o = put(K.flower, m); o.position.set(...p); o.quaternion.setFromUnitVectors(Z, V(...d).normalize()); o.scale.setScalar(s); };
  if (side) { bloom(M.lily[0], [0, 0.0690, -0.338], [0, 0.10, -1], 0.074); bloom(M.lily[1], [0.013, 0.082, -0.288], [0.75, 0.62, -0.5], 0.036); bloom(M.lily[2], [-0.014, 0.080, -0.255], [-0.85, 0.5, -0.35], 0.030); }
  else { put(K.leaves, M.grown); bloom(M.dead[0], [0, 0.0690, -0.338], [0, 0.0, -1], 0.060); bloom(M.dead[1], [-0.0080, 0.0910, 0.0385], [-0.55, 0.42, 0.72], 0.025); }
  return out;
}

/** What is between the two: the thread they drink from each other by, and what falls off the flower when it has said its goodbye. */
const MUZ = V(0, 0.0690, -0.358), hP = V(0, 0, 0), hQ = new THREE.Quaternion();
/** They bloom at different times and never see each other. In the air: whenever one of them turns round, the other has already looked away; only the farewell brings them mouth to mouth. */
const SCORE = {
  bye(h, sd, k, o) {
    const leaf = h === 0, S = Math.sin; o.w = seg(k, 0.045, 0.225) * (1 - lin(k, 0.755, 0.925) ** 2.1); o.arc = k < 0.5 ? 0.05 : 0.03; const kiss = seg(k, 0.24, 0.45), apart = seg(k, 0.55, 0.78), shy = 0.030 * bump(k, 0.40, 0.05), recoil = 0.045 * seg(k, 0.495, 0.53) * (1 - seg(k, 0.53, 0.72));
    hang(o.p, o.q, MUZ, sd * (0.150 - 0.128 * kiss + shy + recoil + 0.10 * apart), -0.150 - 0.010 * kiss - 0.05 * apart + 0.006 * S(k * 14 + h * 2), -1.14, sd * (1.26 - 0.10 * kiss - 0.55 * apart), 0.12 + 0.08 * kiss - 0.08 * apart, sd * (0.10 - 0.16 * kiss));
    const e = seg(k, 0.05, 0.18) * (1 - seg(k, 0.76, 0.88)), cup = seg(k, 0.28, 0.46) * (1 - seg(k, 0.72, 0.84)); o.hp.set(sd * (0.050 * e - 0.045 * cup), -0.115 * e - 0.020 * cup - 0.012 * bump(k, 0.56, 0.03), 0.02 * e - 0.05 * cup); o.hr.set(0.22 * cup, 0, -sd * 0.95 * cup); o.sign = k < 0.055 || k > 0.905 ? 'grip' : k > 0.74 ? 'palm' : leaf || k < 0.24 ? 'loose' : 'bloom'; if (k > 0.52 && k < 0.74) o.sign = 'bloom';      // the palms are held out under them, and what falls falls there
  },
  look(h, sd, t, o) {
    const d = h ? 0.10 : 0, u = lin(t - d, 0.10, 0.86), e = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u), S = SHOW.sayonara, hit = S.big[0] + 0.05, back = lin(t, 3.78, 4.20), f = fit('sayonara', t + h * 0.02), on = t > S.strike[0] ? 1 : 0; o.whirl = 4 * Math.PI * e * (h ? -1 : 1); if (Math.abs(o.whirl) > 12.56) o.whirl = 0; o.out = seg(u, 0.02, 0.16) * (1 - seg(t, 1.0, 1.2)); o.w = seg(t - d, 0.80, 1.22) * (1 - back ** 2.1); o.arc = 0.04;
    // she turns to him and he looks away; he turns to her and she has gone round already; then both at once
    const a = seg(t, 1.20, 1.55) * (1 - seg(t, 1.66, 1.98)), b = seg(t, 1.66, 1.98) * (1 - seg(t, 2.12, 2.44)), mine = h ? a : b, other = h ? b : a, meet = seg(t, 2.16, 2.62), kiss = seg(t, 2.60, hit), open = seg(t, 3.45, 3.95), ro = 0.05 * seg(t, hit, hit + 0.07) * (1 - seg(t, hit + 0.07, 3.6));
    hang(o.p, o.q, V0, sd * (0.185 + 0.035 * other - 0.010 * mine), -0.215 + 0.012 * Math.sin(t * 2.2 + h * 2) - 0.02 * other, -0.88, sd * (0.30 + 0.75 * other - 0.95 * mine), 0.16, sd * (0.10 * other - 0.06 * mine));
    hang(hP, hQ, MUZ, sd * (0.115 - 0.092 * kiss + ro + 0.06 * open) + 0.006 * f[0] * on, -0.150 - 0.010 * kiss + 0.006 * f[1] * on + 0.004 * Math.sin(t * 1.9 + h), -1.14, sd * (1.22 - 0.06 * kiss - 0.3 * open), 0.12 + 0.08 * kiss - 0.06 * open, sd * (0.10 - 0.16 * kiss) + 0.04 * f[2] * on); o.p.lerp(hP, meet); o.q.slerp(hQ, meet);
    const away = seg(t, 0.92, 1.25) * (1 - seg(t, 3.72, 4.0)), up = Math.sin(Math.PI * lin(t, 0, 0.95)), cup = seg(t, 2.30, 2.75) * (1 - seg(t, 3.70, 3.98)), say = mine * (1 - meet); o.hp.set(sd * (0.055 * away - 0.045 * cup), 0.05 * up - 0.105 * away - 0.030 * cup + 0.03 * say - 0.012 * bump(t, hit + 0.12, 0.08), 0.02 * away - 0.05 * cup); o.hr.set(0.16 * up + 0.22 * cup + 0.15 * say, 0, sd * (0.10 * up - 0.95 * cup - 0.35 * say));
    o.sign = t > 0.86 + d && t < 4.13 ? (t > 3.75 ? 'palm' : cup > 0.3 ? 'bloom' : say > 0.3 ? 'orchid' : 'loose') : t >= 4.13 || o.out < 0.05 ? 'grip' : null;
  },
};
const V0 = V(0, 0.050, -0.04);
export function makeHiganPair(env) {
  const root = new THREE.Group(), wet = new THREE.MeshPhysicalMaterial({ color: 0x3a0206, roughness: 0.16, metalness: 0, envMap: env, envMapIntensity: 1.6, clearcoat: 1, clearcoatRoughness: 0.06 }), tie = strand(wet, 0.10, 1.3), kiss = strand(wet, 0.02, 4.1), N = 16;
  const pg = new THREE.PlaneGeometry(0.0085, 0.034, 1, 5), pp = pg.attributes.position; for (let i = 0; i < pp.count; i++) { const k = pp.getY(i) / 0.034 + 0.5; pp.setX(i, pp.getX(i) * Math.sin(Math.PI * Math.min(1, 0.12 + k * 0.86))); pp.setZ(i, 0.016 * k * k); } pg.computeVertexNormals();
  const fall = new THREE.InstancedMesh(pg, new THREE.MeshPhysicalMaterial({ color: 0x7a0410, roughness: 0.4, side: THREE.DoubleSide, envMap: env, envMapIntensity: 0.9 }), N); fall.frustumCulled = false; fall.userData.noSkin = true; const F = Array.from({ length: N }, () => ({ t: 9, p: V(0, 0, 0), v: V(0, 0, 0), r: Math.random() * 6 })), O = new THREE.Object3D(), A = V(0, 0, 0), B = V(0, 0, 0);
  root.add(tie.mesh, kiss.mesh, fall); let was = 0, fill = 1;
  let gone = false; const fly = makeFlight();
  return { root, fly, /** it opens for the one who is looking, and has been wasted when he is done */ ripe: (t) => seg(t, 1.0, 2.5) * (t < SHOW.sayonara.big[0] + 0.05 ? 1 : 0), score: (h, sd, k, o, name) => SCORE[name]?.(h, sd, k, o), /** guns: matrices of the leaf and the flower; rl: reload 0..1 or -1; load: rounds left 0..1; petals 0..15 */
    update(t, dt, { guns, rl, load, petals, look, jolt }) {
      const want = rl < 0 ? load : load * (1 - seg(rl, 0.14, 0.32)) + seg(rl, 0.48, 0.86); fill += (want - fill) * (1 - Math.exp(-dt * (rl < 0 ? 9 : 16))); HIGAN.fill.value = fill;
      const beat = rl >= 0.5 && rl < 0.9 || look >= SHOW.sayonara.big[0] + 0.05 && look < 3.6; let lost = was - petals; was = petals; if (beat && !gone) { gone = true; lost = Math.max(lost, 12); jolt?.(1.4); } else if (!beat && gone && rl < 0.3 && look < 2) { gone = false; } HIGAN.part.value *= Math.exp(-dt * 0.75); if (lost >= 6) { HIGAN.part.value = 1; let n = Math.min(N, 4 + petals + lost); for (const f of F) if (n-- > 0) { f.t = -0.03 * n; f.p.set((Math.random() - 0.5) * 0.05, 0.069 + (Math.random() - 0.5) * 0.05, -0.36).applyMatrix4(guns[1]); f.v.set((Math.random() - 0.5) * 0.35, 0.10 + Math.random() * 0.25, -0.15 - Math.random() * 0.25); } }
      A.set(0, 0.012, -0.135).applyMatrix4(guns[0]); B.set(0, 0.012, -0.135).applyMatrix4(guns[1]); tie.set(A, B, 0.05 + 0.10 * A.distanceTo(B), 0.95, t, dt, false);
      const drink = look >= 0 ? seg(look, 2.45, 2.75) * (1 - seg(look, 3.40, 3.70)) : rl < 0 ? 0 : seg(rl, 0.26, 0.42) * (1 - seg(rl, 0.62, 0.74)); if (drink > 0.02) { A.set(0, 0.069, -0.352).applyMatrix4(guns[0]); B.set(0, 0.069, -0.352).applyMatrix4(guns[1]); } kiss.set(A, B, 0.012, drink * 1.7, t, dt, false);
      let on = false; F.forEach((f, i) => { f.t += dt; const k = f.t / 1.5; if (k < 1) { on = true; if (f.t > 0) { f.v.y -= 0.62 * dt; f.v.multiplyScalar(Math.exp(-dt * 1.5)); f.p.addScaledVector(f.v, dt); f.p.x += Math.sin(t * 5 + f.r) * 0.10 * dt; } O.position.copy(f.p); O.rotation.set(t * 2.1 + f.r, f.r * 3, t * 3.3 + f.r); O.scale.setScalar(f.t < 0 ? 0 : 1 - Math.max(0, (k - 0.75) * 4)); } else O.scale.setScalar(0); O.updateMatrix(); fall.setMatrixAt(i, O.matrix); }); fall.visible = on; if (on) fall.instanceMatrix.needsUpdate = true;
    } };
}
