// "The Wound": the second Condemned of The Unburied. There is no blade. There is a cut in the air, somebody has sewn it, and there are people in it.
//   the skin   - a wet film over the cut. It is not drawn, it is worked out: a small height map (Film) is pushed from inside by heads and hands,
//                hangs between them like cloth and sinks back late when they let go. Wherever a face goes, the film goes with it;
//   the people - six different heads (tools/skins/wound_faces.py), four states each. A head has a mind (mind()): it lies deep, comes up, wakes, begs, screams,
//                is dragged off. Two palms belong to every head and do only what their owner does;
//   the scenes - what is in there is never a row of heads. One too big for the cut, of whom there is only an eye. Two who climb over each other. One who comes
//                crawling up from the point. Hands and nobody. Nobody, and then eyes (stage());
//   the weight - whatever is open is drawn shut by the thread, and somebody holds it: it gives by jerks (tug()), and only just;
//   the rifts  - the longer the feud, the more often a crack opens in the air beside the hunter, and something in it finds him;
//   the hands  - whole hands that come out past the edge, take hold of it and pull: the cut gives way where they pull;
//   the iron   - a surgeon's retractor whose arms turn as the cut opens, clamps hanging from the lips;
//   the thread - every stitch lies over whatever is under it; the feud snaps them one by one, and when it cools they are sewn again;
//   the look   - everybody goes quiet. One comes up with its eyes shut. It opens them. Not every time does it stay inside.
// Space: tip -Z, flat +-Y, guard at the origin. Looks only.
import * as THREE from 'three';
import { assetBuffer, assetUrl } from '../core/assets.js';
import { gltfLoader } from '../core/gltf.js';
import { grungeTexture } from './vmNoir.js';
import { SKIN } from './vmTime.js';
import { NOISE, weld, bands } from './vmMoon.js';
import woundGlb from '../assets/skins/wound.glb';
import woundMap from '../assets/skins/wound.webp';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), TAU = Math.PI * 2, rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
/** Relief out of mBump, with a limit to how steep it may get: flesh has no grain that sparkles. */
const BUMP = (amp, most = '0.55') => `{ vec3 vp = -vViewPosition, sX = dFdx(vp), sY = dFdy(vp), r1 = cross(sY, normal), r2 = cross(normal, sX); float dt2 = dot(sX, r1) * faceDirection, am = ${amp} * length(sX) / (length(dFdx(vOb)) + 1e-7); vec3 gr = sign(dt2) * (dFdx(mBump) * r1 + dFdy(mBump) * r2) * am / max(abs(dt2), 1e-12); float gl = length(gr); gr *= ${most} / (${most} + gl); normal = normalize(normal - gr); }`;
const AXX = V(1, 0, 0), AXY = V(0, 1, 0), AXZ = V(0, 0, 1);
export const GORE = 0x4a0a0e, WHO = 6, EYELESS = 3, SEWN = 4;

let KIT = null, wait = null;
/** The sculpted parts and the map of the heads. */
export function loadWound() {
  return (wait ??= typeof document === 'undefined' ? Promise.resolve(null) : Promise.all([assetBuffer(woundGlb).then((b) => new Promise((ok, no) => gltfLoader().parse(b, '', ok, no))), new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('wound map')); i.src = assetUrl(woundMap); })]).then(([r, im]) => {
    const K = {}; r.scene.traverse((o) => { if (o.isMesh) K[o.name.replace(/_\d+$/, '')] = { g: o.geometry, p: o.position.clone() }; });
    const c = document.createElement('canvas'), w = c.width = im.width, h = c.height = im.height, x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, w, h).data, a = new Uint16Array(w * h * 2); for (let i = 0; i < w * h; i++) { a[i * 2] = THREE.DataUtils.toHalfFloat((d[i * 4] * 256 + d[i * 4 + 1]) / 65520 * 0.5); a[i * 2 + 1] = THREE.DataUtils.toHalfFloat(d[i * 4 + 2] / 252); }
    const t = K.map = new THREE.DataTexture(a, w, h, THREE.RGFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return (KIT = K);
  }).catch((e) => { console.warn('wound', e); wait = null; return null; }));
}
export const woundReady = () => !!KIT;

// ---- the shape of the cut: said once for the steel of the machine and once for the hands ------------------------------------------------
export const Z0 = -0.060, LEN = 1.125, HX = 0.088, ZA = -0.03, ZB = -1.23; const PULLS = 4;
const prof = (t) => (t <= 0 || t >= 1 ? 0 : clamp(t / 0.10) ** 0.7 * (0.84 + 0.16 * Math.sin(clamp(t / 0.55) * Math.PI)) * (1 - clamp((t - 0.12) / 0.88) ** 1.9));
const rag = (t, s) => 0.10 * Math.sin(t * 31 + s * 1.7) + 0.07 * Math.sin(t * 67 + s * 4.1) + 0.04 * Math.sin(t * 141 + s);
const midOf = (t) => 0.007 * Math.sin(t * 5.2 + 0.6) * Math.min(1, prof(t) * 1.4);
const SHAPE = `
  uniform float uOpen; uniform vec4 uPull[${PULLS}];
  float prof(float t) { return t <= 0.0 || t >= 1.0 ? 0.0 : pow(clamp(t / 0.10, 0.0, 1.0), 0.7) * (0.84 + 0.16 * sin(clamp(t / 0.55, 0.0, 1.0) * 3.14159)) * (1.0 - pow(clamp((t - 0.12) / 0.88, 0.0, 1.0), 1.9)); }
  float rag(float t, float s) { return 0.10 * sin(t * 31.0 + s * 1.7) + 0.07 * sin(t * 67.0 + s * 4.1) + 0.04 * sin(t * 141.0 + s); }
  float midOf(float t) { return 0.007 * sin(t * 5.2 + 0.6) * min(1.0, prof(t) * 1.4); }
  float halfOf(float t, float s) { float w = prof(t) * uOpen * (1.0 + rag(t, s)); for (int i = 0; i < ${PULLS}; i++) { float d = (t - uPull[i].x) / uPull[i].w; w += uPull[i].y * (uPull[i].z == 0.0 || uPull[i].z == s ? 1.0 : 0.0) * exp(-d * d) * min(1.0, prof(t) * 1.8); } return w; }`;
const FILM = `uniform sampler2D uFilm; vec4 film(vec2 p) { return texture2D(uFilm, vec2(p.x / ${(2 * HX).toFixed(4)} + 0.5, (p.y - (${ZA.toFixed(4)})) / ${(ZB - ZA).toFixed(4)})); }`;

// ---- the film ---------------------------------------------------------------------------------------------------------------------------
// r: height off the middle plane (x16), g: how dark it is there, b: how hard something presses. A head or a hand is a cell of the map: uAt (x, z, size, turn), uSt (column, row, share of the next row, push)
const FACES = 3, PALMS = 6, EYES = 8, AX = '0.672';   // AX: how much narrower than tall the cell of a head is
const filmMaterial = (n, m) => new THREE.ShaderMaterial({ name: 'woundfilm', depthTest: false, depthWrite: false, uniforms: { uLast: { value: null }, uMap: { value: null }, uAt: { value: Array.from({ length: n + m }, () => new THREE.Vector4(0, 0, 1, 0)) }, uSt: { value: Array.from({ length: n + m }, () => new THREE.Vector4()) }, uPx: { value: new THREE.Vector2() }, uDt: { value: 0.016 }, uT: { value: 0 }, uFresh: { value: 1 } },
  vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `precision highp float; varying vec2 vU; uniform sampler2D uLast, uMap; uniform vec4 uAt[${n + m}], uSt[${n + m}]; uniform vec2 uPx; uniform float uDt, uT, uFresh;
  vec2 cellAt(vec2 q, float c, float r) { return texture2D(uMap, (vec2(c, r) + clamp(q, 0.004, 0.996)) / vec2(7.0, 4.0)).rg; }
  void main() {
    vec2 p = vec2((vU.x - 0.5) * ${(2 * HX).toFixed(4)}, ${ZA.toFixed(4)} + vU.y * ${(ZB - ZA).toFixed(4)}); float T = 0.0008 + 0.0009 * sin(p.y * 38.0 + uT * 0.7 + 2.0 * sin(p.x * 40.0)) + 0.0007 * sin(p.x * 95.0 - uT * 0.9 + p.y * 21.0), D = 0.0, on = 0.0;
    for (int i = 0; i < ${n + m}; i++) { vec4 a = uAt[i], s = uSt[i]; if (s.w <= 0.002) continue; vec2 d = (p - a.xy) / a.z; float c = cos(a.w), k = sin(a.w); vec2 q = vec2((c * d.x + k * d.y) / (i < ${n} ? ${AX} : 1.0), -(-k * d.x + c * d.y)) + 0.5; if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) continue;
      vec2 h = mix(cellAt(q, s.x, s.y), cellAt(q, s.x, min(3.0, s.y + 1.0)), s.z); float up = (h.r - 0.42 * (1.0 - s.w)) * min(a.z, 0.27) * 0.46; if (up > T) { T = up; D = h.g; on = smoothstep(0.0, 0.006, up); } }
    vec4 o = texture2D(uLast, vU); vec2 e = uPx * 3.2; vec4 l = texture2D(uLast, vU - vec2(e.x, 0.0)), r = texture2D(uLast, vU + vec2(e.x, 0.0)), b = texture2D(uLast, vU - vec2(0.0, e.y)), t = texture2D(uLast, vU + vec2(0.0, e.y));
    float mean = (l.r + r.r + b.r + t.r) / 64.0, h = max(T, mean - 0.115 * uDt - mean * 1.1 * uDt); h = mix(h, T, uFresh); float touch = on * smoothstep(0.0045, 0.0, h - T);
    float k = mix(1.0 - exp(-uDt * 16.0), 1.0, uFresh); gl_FragColor = vec4(clamp(h * 16.0, 0.0, 1.0), mix(o.g, D * smoothstep(0.010, 0.002, h - T), k), mix(o.b, touch, k), 1.0);
  }` });
function makeFilm(n, m, few) {
  const W = few ? 80 : 128, H = few ? 544 : 872, mat = filmMaterial(n, m), scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false; scene.add(quad); let A = null, B = null, due = 0, fresh = true;
  const U = mat.uniforms, out = { value: null }; U.uPx.value.set(1 / W, 1 / H); U.uMap.value = KIT.map;
  return { U, out, due(dt) { due = Math.min(0.05, due + dt); }, fresh() { fresh = true; },
    /** Once a frame, from inside the drawing of the sword (only there is a renderer at hand). */
    step(r) {
      if (!due && A) return; if (!A) { const half = r.extensions.has('EXT_color_buffer_half_float') || r.extensions.has('EXT_color_buffer_float'), o = { type: half ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }; A = new THREE.WebGLRenderTarget(W, H, o); B = new THREE.WebGLRenderTarget(W, H, o); }
      const was = r.getRenderTarget(), face = r.getActiveCubeFace(), mip = r.getActiveMipmapLevel(), auto = r.shadowMap.autoUpdate, clr = r.autoClear; r.shadowMap.autoUpdate = false; r.autoClear = false;
      const n2 = due > 0.022 ? 2 : 1; for (let i = 0; i < n2; i++) { U.uLast.value = A.texture; U.uDt.value = due / n2; U.uFresh.value = fresh ? 1 : 0; r.setRenderTarget(B); r.render(scene, cam); [A, B] = [B, A]; fresh = false; } due = 0; out.value = A.texture; r.setRenderTarget(was, face, mip); r.shadowMap.autoUpdate = auto; r.autoClear = clr;
    }, dispose() { A?.dispose(); B?.dispose(); A = B = null; fresh = true; } };
}

// ---- what it is made of --------------------------------------------------------------------------------------------------------------------
/** Out of the light nothing here has a colour but one, and that one is nearly black. */
const DARK = (keep, gain = 1) => ['#include <opaque_fragment>', `{ float y = dot(outgoingLight, vec3(0.34, 0.46, 0.20)); outgoingLight = mix(y * vec3(1.10, 0.93, 0.90), outgoingLight, ${keep.toFixed(2)}) * ${gain.toFixed(2)}; }\n#include <opaque_fragment>`];
// skin stretched wet over somebody. h: height, dk: inside a mouth or an eye, tc: pressed from below; p: place on the skin
const FLESH = `
  vec3 fleshBody(vec3 g, vec3 f, float h, float dk, float tc, float edge, float alive, out float rough, out float bump) {
    float vein = (1.0 - smoothstep(0.0, 0.085, abs(g.r - 0.50))) * smoothstep(0.36, 0.62, f.b), fine = 0.6 - 0.6 * smoothstep(0.0, 0.10, abs(f.g - 0.48)), up = smoothstep(0.001, 0.030, h);
    vec3 deep = mix(vec3(0.0075, 0.0010, 0.0018), vec3(0.034, 0.0035, 0.0050), smoothstep(0.35, 0.70, g.g)), skin = mix(vec3(0.060, 0.0075, 0.0085), vec3(0.330, 0.235, 0.190), smoothstep(0.10, 0.95, tc) * (0.25 + 0.75 * up)); vec3 c = mix(deep, skin, clamp(0.06 + 0.95 * up + 0.20 * tc, 0.0, 1.0)); float raw = smoothstep(0.50, 0.68, g.b * 0.6 + 0.4 * f.r); c = mix(c, vec3(0.115, 0.010, 0.010), 0.75 * raw * up);
    c = mix(c, vec3(0.050, 0.004, 0.012), 0.50 * vein * (0.4 + 0.6 * up)); c = mix(c, vec3(0.085, 0.006, 0.010), 0.35 * fine * up); c *= 0.62 + 0.62 * f.r; c = mix(c, vec3(0.0022, 0.0004, 0.0006), clamp(dk * 1.15, 0.0, 0.985)); c *= edge * (0.80 + 0.25 * alive);
    rough = clamp(0.62 + 0.25 * f.b - 0.26 * raw * up + 0.35 * dk, 0.34, 1.0); bump = 0.45 * f.g + 0.35 * g.g; return c; }`;
function skinMaterial(env, U) {
  const m = new THREE.MeshPhysicalMaterial({ name: 'woundskin', color: 0xffffff, roughness: 0.3, metalness: 0, envMap: env, envMapIntensity: 0.8, specularIntensity: 0.45, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n attribute vec3 aP; varying vec3 vP, vOb; varying float vE; ${SHAPE} ${FILM}`)
      .replace('#include <begin_vertex>', `float t = aP.y, sd = aP.x < 0.0 ? -1.0 : 1.0, hw = halfOf(t, sd), x = midOf(t) + aP.x * hw, z = ${Z0.toFixed(4)} - ${LEN.toFixed(4)} * t; float gap = hw * (1.0 - abs(aP.x)), hh = film(vec2(x, z)).r / 16.0, y = (0.0022 + hh) * smoothstep(-0.002, 0.016, gap) * smoothstep(0.0, 0.05, prof(t)); vE = gap; vP = vec3(x, z, aP.z); vec3 transformed = vec3(x, y * aP.z, z); vOb = transformed;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n varying vec3 vP, vOb; varying float vE; uniform float uKill, uFed, uHush; uniform mat3 normalMatrix; uniform vec4 uEye[${EYES}]; uniform vec2 uGaze; ${NOISE} ${FILM} ${FLESH} ${EYE}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float mBump = 0.0; vec2 hg; { vec2 p = vP.xy; vec4 a = film(p); float e = 0.0016; vec2 q = p * 3.1; vec3 g = texture2D(uGr, q + vec2(uT * 0.004, a.r * 0.10)).rgb, f = texture2D(uGr, p * 11.0 + 0.3).rgb;
        hg = vec2(film(p + vec2(e, 0.0)).r - film(p - vec2(e, 0.0)).r, film(p + vec2(0.0, e)).r - film(p - vec2(0.0, e)).r) / (32.0 * e); hg *= smoothstep(-0.002, 0.014, vE);
        float r; diffuseColor.rgb = fleshBody(g, f, a.r / 16.0, a.g, a.b, 0.18 + 0.82 * smoothstep(0.0, 0.016, vE), uKill + 0.5 * uFed, r, mBump); roughnessFactor = r;
        for (int i = 0; i < ${EYES}; i++) { vec4 ey = uEye[i]; if (ey.w < 0.02) continue; float fi = float(i), an = 1.57 + 0.9 * sin(fi * 2.4 + 0.6); vec2 d = (p - ey.xy) / ey.z; if (dot(d, d) > 2.2) continue; d = vec2(cos(an) * d.x + sin(an) * d.y, -sin(an) * d.x + cos(an) * d.y); vec2 gz = vec2(cos(an) * uGaze.x + sin(an) * uGaze.y, -sin(an) * uGaze.x + cos(an) * uGaze.y); vec4 o = eyeball(d, gz, ey.w, fi, f.g); diffuseColor.rgb = mix(diffuseColor.rgb, o.rgb, o.a); float ball = smoothstep(0.5, 0.95, o.a) * step(0.012, o.r + o.g); roughnessFactor = mix(roughnessFactor, 0.16, ball); hg = mix(hg, d * 0.9, ball); mBump *= 1.0 - ball; } }`)
      .replace('#include <normal_fragment_maps>', `{ vec3 n = normalize(vec3(-hg.x, vP.z, -hg.y)); normal = normalize(normalMatrix * n); }\n` + BUMP('0.00042')).replace(...DARK(0.80, 1.42)); };
  m.customProgramCacheKey = () => 'woundskin2'; return m;
}
// An eye in a crack. d: in its own radii, along the slit x; g: where it looks; o: how far it is open. No white in it that is white, and next to no iris: only that it has found you
const EYE = `vec4 eyeball(vec2 d, vec2 g, float o, float id, float n) {
  float lid = (1.0 - d.x * d.x) * (0.62 * o), e = lid - abs(d.y + 0.10 * (1.0 - o)), in_ = smoothstep(0.0, 0.07, e), rim = smoothstep(-0.34, -0.02, e) * step(abs(d.x), 1.25); vec2 q = d - g * 0.34; float r = length(q), a = atan(q.y, q.x), v = abs(sin(a * 5.0 + id + 3.0 * sin(r * 7.0 + id))) ;
  vec3 c = mix(vec3(0.215, 0.175, 0.135), vec3(0.150, 0.016, 0.014), smoothstep(0.90, 1.0, 1.0 - v * 0.55) * smoothstep(0.30, 0.95, r)); c = mix(c, vec3(0.090, 0.014, 0.012), 0.65 * smoothstep(0.35, 1.0, length(d)));
  c = mix(c, mix(vec3(0.070, 0.040, 0.026), vec3(0.165, 0.120, 0.080), 0.5 + 0.5 * sin(a * 23.0 + n * 6.0)), smoothstep(0.31, 0.27, r)); c = mix(c, vec3(0.006, 0.003, 0.003), max(smoothstep(0.105, 0.075, r), smoothstep(0.25, 0.30, r) * smoothstep(0.36, 0.31, r))); c *= 0.25 + 0.75 * smoothstep(0.0, 0.26, e);
  return vec4(mix(vec3(0.030, 0.0030, 0.0040), c, in_), max(in_, 0.92 * rim)); }`;
function lipMaterial(env, U) {
  const m = new THREE.MeshPhysicalMaterial({ name: 'woundlip', color: 0xffffff, roughness: 0.35, metalness: 0, envMap: env, envMapIntensity: 0.75, specularIntensity: 0.6, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n attribute vec3 aP; varying vec3 vP, vOb, vOn; varying float vFl; ${SHAPE}
      float flap(float t, float s) { float a = abs(sin(t * 17.0 + s * 2.0 + 1.6 * sin(t * 39.0 + s))), b = 0.5 + 0.5 * sin(t * 83.0 + s * 5.0 + 2.0 * sin(t * 29.0)); return 0.18 + 0.82 * a * a * (0.45 + 0.55 * b); }
      // in: the wet side of the cut, thick; out: what is left of the skin, thin as paper, torn into flaps, each of them bent its own way
      vec3 lip(float s, float t, float a) { float w = halfOf(clamp(t, 0.0, 1.0), s), k = (0.20 + 0.80 * smoothstep(1.04, 0.60, t)) * smoothstep(-0.050, 0.03, t), c = cos(a), q = sin(a), o = max(c, 0.0), fl = flap(t, s); float bend = 0.0085 * sin(t * 23.0 + s * 3.0) * o * o * fl;
        return vec3(midOf(t) + s * (w + (c > 0.0 ? (0.0060 + 0.0270 * fl) * pow(c, 1.25) : 0.0075 * c) * k + 0.0020 * k), (0.0078 * q * (1.0 - 0.80 * o) * (0.75 + 0.35 * sin(t * 57.0 + s)) + bend) * k, ${Z0.toFixed(4)} - ${LEN.toFixed(4)} * t - 0.010 * o * o * fl * sin(t * 31.0 + s) * k); }`)
      .replace('#include <beginnormal_vertex>', 'vec3 l0 = lip(aP.x, aP.y, aP.z), lt = lip(aP.x, aP.y + 0.002, aP.z) - l0, la = lip(aP.x, aP.y, aP.z + 0.10) - l0; vec3 objectNormal = normalize(cross(la, lt) * aP.x + 1e-9); vOn = objectNormal;').replace('#include <begin_vertex>', 'vec3 transformed = l0; vP = aP; vOb = l0; vFl = flap(aP.y, aP.x);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n varying vec3 vP, vOb, vOn; varying float vFl; uniform float uKill; ${NOISE}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float mBump = 0.0; { vec3 on = normalize(vOn), g = tri(vOb * 5.0, on), f = tri(vOb * 12.0 + 0.2, on), h = tri(vOb * 27.0, on); float c0 = cos(vP.z), in_ = smoothstep(0.25, -0.65, c0), out_ = smoothstep(0.10, 0.85, c0), tornK = 0.60 * f.g + 0.40 * h.r; if (c0 > 0.45 && tornK < (c0 - 0.45) * 0.92) discard;   // eaten away at the rim
        float fat = smoothstep(0.02, 0.16, c0) * smoothstep(0.42, 0.22, c0) * smoothstep(0.40, 0.62, h.g), fib = 0.5 + 0.5 * sin(vP.y * 540.0 + 14.0 * g.r + 5.0 * vP.z), raw = smoothstep(0.42, 0.62, g.g * 0.6 + f.r * 0.4);
        vec3 meat = mix(vec3(0.160, 0.011, 0.012), vec3(0.052, 0.0040, 0.0060), 0.55 * fib + 0.45 * g.b), hide = mix(vec3(0.040, 0.026, 0.026), vec3(0.120, 0.082, 0.070), smoothstep(0.40, 0.66, g.r)); hide = mix(hide, vec3(0.046, 0.0050, 0.0070), 0.85 * raw); hide *= 0.40 + 0.85 * f.b;
        vec3 c = mix(meat, hide, out_); c = mix(c, vec3(0.260, 0.185, 0.110), 0.45 * fat); c = mix(c, vec3(0.0060, 0.0016, 0.0020), smoothstep(0.10, 0.0, tornK - (c0 - 0.45) * 0.92) * step(0.45, c0)); c = mix(c, vec3(0.012, 0.0010, 0.0014), 0.7 * smoothstep(-0.70, -1.0, c0));
        diffuseColor.rgb = c; roughnessFactor = clamp(0.24 + 0.55 * out_ + 0.20 * h.b, 0.18, 0.95); mBump = 0.9 * fib * (1.0 - out_) + 0.9 * f.g + 0.5 * h.g; }`).replace('#include <normal_fragment_maps>', BUMP('0.00060')).replace(...DARK(0.80, 1.12)); };
  m.customProgramCacheKey = () => 'woundlip2'; return m;
}
function threadMaterial(env, U) {   // aP: which stitch, how far along 0..1, round the thread. Whole: over the skin from lip to lip, and back underneath. Snapped: two ends that hang and curl
  const m = new THREE.MeshStandardMaterial({ name: 'woundthread', color: 0xffffff, roughness: 0.55, metalness: 0, envMap: env, envMapIntensity: 0.7 });
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n attribute vec4 aP; varying vec3 vP; varying float vC; uniform float uT; uniform vec3 uDown; uniform float uCut[${STITCH}]; ${SHAPE} ${FILM}
      vec3 lane(float k, float s, float fc, float cut) { float t0 = ${ST0.toFixed(3)} + k * ${STD.toFixed(4)} + 0.010 * sin(k * 7.3), t1 = t0 + 0.016 + 0.007 * sin(k * 3.1); float side = s < 0.5 ? -1.0 : 1.0; vec3 a = vec3(midOf(t0) - halfOf(t0, -1.0) - 0.0165 * (0.35 + 0.65 * smoothstep(1.0, 0.6, t0)), 0.0, ${Z0.toFixed(4)} - ${LEN.toFixed(4)} * t0), b = vec3(midOf(t1) + halfOf(t1, 1.0) + 0.0165 * (0.35 + 0.65 * smoothstep(1.0, 0.6, t1)), 0.0, ${Z0.toFixed(4)} - ${LEN.toFixed(4)} * t1); vec3 p = mix(a, b, s);
        float skin = 0.0; for (int i = -1; i <= 1; i++) skin = max(skin, film(p.xz + vec2(float(i) * 0.007, 0.0)).r / 16.0); float over = 0.0125 * pow(max(0.0, sin(3.14159 * clamp(s * 1.02 - 0.01, 0.0, 1.0))), 0.30); p.y = fc * max(over, (skin + 0.0045) * smoothstep(0.0, 0.16, min(s, 1.0 - s)));
        float r = min(s, 1.0 - s) * 2.0; vec3 e = s < 0.5 ? a : b, d = normalize(uDown + vec3(side * 0.35, fc * 0.35, 0.0)); float L = 0.030 + 0.016 * fract(k * 0.37 + side * 0.2); vec3 q = e + vec3(0.0, fc * 0.010 * sin(min(1.0, r * 3.0) * 1.57), 0.0) + d * L * r + vec3(side * 0.010 * sin(r * 5.0 + k), fc * 0.006 * sin(r * 7.0 + k * 2.0), 0.006 * cos(r * 6.0 + k)) * r + 0.006 * r * r * vec3(sin(uT * 1.7 + k), 0.0, cos(uT * 1.3 + k * 2.0));
        return mix(p, q, cut); }`)
      .replace('#include <beginnormal_vertex>', 'float cu = uCut[int(aP.x + 0.5)], s0 = aP.y; vec3 c0 = lane(aP.x, s0, aP.w, cu), ct = normalize(lane(aP.x, s0 < 0.5 ? s0 + 0.01 : s0 - 0.01, aP.w, cu) - c0 + 1e-6) , cs = normalize(cross(ct, vec3(0.0, 1.0, 0.13))), cn = cross(cs, ct); vec3 objectNormal = cs * cos(aP.z) + cn * sin(aP.z);')
      .replace('#include <begin_vertex>', 'float fade = min(1.0, min(s0, 1.0 - s0) * 30.0 + 0.4) * (cu > 0.5 ? clamp((abs(s0 - 0.5) - 0.050) * 30.0, 0.0, 1.0) : 1.0); vec3 transformed = c0 + objectNormal * 0.00185 * fade; vP = aP.xyz; vC = cu;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n varying vec3 vP; varying float vC; ${NOISE}`).replace('#include <map_fragment>', 'float tw = 0.5 + 0.5 * sin(vP.y * 210.0 + vP.z * 2.0); vec3 gg = texture2D(uGr, vec2(vP.y * 0.7, vP.x * 0.31)).rgb; diffuseColor.rgb = mix(vec3(0.40, 0.012, 0.016), vec3(0.085, 0.004, 0.007), smoothstep(0.38, 0.62, gg.r)) * (0.45 + 0.75 * tw);').replace(...DARK(0.92, 1.1)); };
  m.customProgramCacheKey = () => 'woundthread1'; return m;
}
const STITCH = 12, ST0 = 0.115, STD = 0.068;
function ironMaterial(env, U) {   // aM.x: 0 iron, 1 rag
  const m = new THREE.MeshPhysicalMaterial({ name: 'woundiron', color: 0xffffff, roughness: 0.5, metalness: 1, envMap: env, envMapIntensity: 1.25, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aM; varying vec3 vOb, vOn; varying vec4 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOb = position; vOn = normal; vM = aM;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vOb, vOn; varying vec4 vM; uniform float uFed; ${NOISE}`).replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      float mBump = 0.0; { vec3 on = normalize(vOn), g = tri(vOb * 5.0 + vM.y, on), f = tri(vOb * 24.0 + 0.4, on); float hollow = 1.0 - smoothstep(0.30, 0.92, vColor.r), ridge = smoothstep(0.55, 1.0, vColor.b), near = smoothstep(0.03, -0.16, vOb.z) * step(vM.x, 0.5);
        float blood = smoothstep(0.66, 0.80, g.b * 0.62 + 0.38 * f.r + 0.30 * hollow + 0.20 * near + 0.05 * uFed), wet = smoothstep(0.70, 0.95, blood) * smoothstep(0.40, 0.60, g.r);
        if (vM.x < 0.5) { float rst = smoothstep(0.44, 0.66, g.g * 0.62 + 0.30 * f.g + 0.24 * hollow), pit = smoothstep(0.60, 0.78, f.b); vec3 c = mix(vec3(0.225, 0.215, 0.215), vec3(0.050, 0.030, 0.024), rst); c = mix(c, vec3(0.105, 0.048, 0.026), 0.55 * rst * smoothstep(0.45, 0.7, f.r)); c = mix(c, vec3(0.50, 0.48, 0.47), ridge * 0.55 * (1.0 - 0.6 * rst)); c = mix(c, vec3(0.012, 0.009, 0.009), max(hollow * 0.75, pit * 0.6)); metalnessFactor = 1.0 - 0.75 * rst; roughnessFactor = clamp(0.30 + 0.45 * rst + 0.18 * f.g - 0.10 * ridge, 0.2, 0.95); mBump = -1.2 * pit + 0.7 * f.g + 0.7 * rst;
          diffuseColor.rgb = mix(c, vec3(0.060, 0.0050, 0.0060), blood * 0.92); metalnessFactor *= 1.0 - blood; roughnessFactor = mix(roughnessFactor, 0.55 - 0.36 * wet, blood); }
        else { float w = sin(vOb.z * 1500.0) * sin(atan(vOb.y, vOb.x) * 46.0); vec3 c = mix(vec3(0.150, 0.118, 0.088), vec3(0.052, 0.036, 0.028), smoothstep(0.35, 0.65, g.g)); c = mix(c, vec3(0.074, 0.0060, 0.0065), smoothstep(0.40, 0.56, g.b * 0.6 + 0.4 * f.r)); diffuseColor.rgb = c * (0.72 + 0.5 * f.g) * (0.90 + 0.10 * w); metalnessFactor = 0.0; roughnessFactor = 0.92; mBump = 0.35 * w + 0.8 * f.r; }
        diffuseColor.rgb *= 0.45 + 0.55 * vColor.r; }`).replace('#include <normal_fragment_maps>', BUMP('0.00055')).replace('#include <color_fragment>', '').replace(...DARK(0.70, 1.15)); };
  m.vertexColors = true; m.customProgramCacheKey = () => 'woundiron1'; return m;
}
function handMaterial(env, U) {   // it is only there where it is out of the cut: what is still inside belongs to the film
  const m = new THREE.MeshPhysicalMaterial({ name: 'woundhand', color: 0xffffff, roughness: 0.4, metalness: 0, envMap: env, envMapIntensity: 0.9 }); const O = { uFace: { value: 1 } };
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U, O);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOb, vOn, vBl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOb = position; vOn = normal;').replace('#include <project_vertex>', '#include <project_vertex>\nvBl = (matrix4Of * vec4(transformed, 1.0)).xyz;').replace('varying vec3 vOb,', 'uniform mat4 matrix4Of; varying vec3 vOb,');
    sh.uniforms.matrix4Of = m.userData.of;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vOb, vOn, vBl; uniform float uFace; ${NOISE} ${SHAPE}`).replace('#include <clipping_planes_fragment>', `{ float t = (${Z0.toFixed(4)} - vBl.z) / ${LEN.toFixed(4)}, x = vBl.x - midOf(t), s = x < 0.0 ? -1.0 : 1.0; if (abs(x) < halfOf(t, s) + 0.006 && vBl.y * uFace < 0.0015) discard; }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float mBump = 0.0; { vec3 on = normalize(vOn), g = tri(vOb * 7.0, on), f = tri(vOb * 14.0, on); float tip = smoothstep(0.045, 0.075, vOb.x), raw = smoothstep(0.42, 0.60, g.g * 0.6 + 0.4 * f.r + 0.15 * tip); vec3 c = mix(vec3(0.235, 0.165, 0.140), vec3(0.075, 0.008, 0.009), raw); c = mix(c, vec3(0.042, 0.006, 0.012), 0.55 * (1.0 - smoothstep(0.0, 0.05, abs(g.r - 0.5)))); c *= 0.55 + 0.75 * f.g;
        diffuseColor.rgb = c; roughnessFactor = clamp(0.52 - 0.28 * raw + 0.2 * f.b, 0.18, 0.9); mBump = 0.9 * f.g + 0.7 * raw + 0.5 * g.b; }`).replace('#include <normal_fragment_maps>', BUMP('0.0007')).replace(...DARK(0.72, 1.12)); };
  m.userData.of = { value: new THREE.Matrix4() }; m.userData.O = O; m.customProgramCacheKey = () => 'woundhand1'; return m;
}
// ---- the one that comes out. Polar: r 0..1 is the head itself, 1..2 the skin it drags after it, back to the edges of the cut
function headMaterial(env, U) {
  const m = new THREE.MeshPhysicalMaterial({ name: 'woundhead', color: 0xffffff, roughness: 0.3, metalness: 0, envMap: env, envMapIntensity: 0.7, specularIntensity: 0.45, side: THREE.DoubleSide }); const O = { uMap: { value: KIT.map }, uWho: { value: new THREE.Vector3() }, uRoot: { value: new THREE.Vector4() }, uPose: { value: new THREE.Matrix4() }, uOut: { value: 0 } };
  const BI = `uniform sampler2D uMap; uniform vec3 uWho; vec2 bi(vec2 q, float r) { vec2 sz = vec2(1792.0, 1024.0), p = (vec2(uWho.x, r) + clamp(q, 0.012, 0.988)) / vec2(7.0, 4.0) * sz - 0.5, f = fract(p), i = floor(p); vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (-2.5 + 1.5 * f), w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (-0.5 + 0.5 * f); w0 = pow(1.0 - f, vec2(3.0)) / 6.0; w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0; w3 = f * f * f / 6.0; w2 = 1.0 - w0 - w1 - w3; vec2 a = w0 + w1, b = w2 + w3, x = i - 0.5 + w1 / a + 0.0, y = i + 1.5 + w3 / b; x = (x + 0.0) / sz; y = y / sz; vec2 h = 0.5 / sz; x += vec2(0.0); 
      return (texture2D(uMap, vec2(x.x, x.y) + 0.0 * h).rg * a.x * a.y + texture2D(uMap, vec2(y.x, x.y)).rg * b.x * a.y + texture2D(uMap, vec2(x.x, y.y)).rg * a.x * b.y + texture2D(uMap, y).rg * b.x * b.y); } vec2 mapAt(vec2 q) { return mix(bi(q, uWho.y), bi(q, min(3.0, uWho.y + 1.0)), uWho.z); }`;
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U, O);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n attribute vec3 aP; varying vec3 vQ, vOb; uniform vec4 uRoot; uniform mat4 uPose; uniform float uT; ${BI}`)
      .replace('#include <begin_vertex>', `float r = min(aP.x, 1.0), k = max(0.0, aP.x - 1.0), c = cos(aP.y), s = sin(aP.y); vec2 q = vec2(0.5 + c * (0.300 + 0.018 * sin(aP.y * 9.0) + 0.012 * sin(aP.y * 23.0)) * r, 0.47 - s * ((s > 0.0 ? 0.365 : 0.415) + 0.016 * sin(aP.y * 17.0)) * r); float h = mapAt(q).r; h = max(h, 0.07 * r * r); vQ = vec3(q, k); vec3 hd = (uPose * vec4((q.x - 0.5) * ${AX}, h * 0.92, (q.y - 0.5), 1.0)).xyz; vec3 rt = vec3(uRoot.x + c * uRoot.z, 0.001 * uRoot.w, uRoot.y - s * uRoot.w * -1.0); float pull = pow(k, 0.62); vec3 transformed = mix(hd, rt, pull); transformed += 0.012 * sin(aP.y * 13.0 + k * 3.0) * k * (1.0 - k) * normalize(vec3(c, 0.0, s)) * uPose[0].x * 0.0; vOb = transformed;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n varying vec3 vQ, vOb; uniform float uKill, uOut; uniform mat4 uPose; uniform mat3 normalMatrix; ${BI} ${NOISE} ${FLESH}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      if (vQ.z > 0.0) { float an = atan(vQ.y - 0.47, vQ.x - 0.5), s1 = 0.5 + 0.5 * sin(an * 19.0 + 3.0 * sin(an * 5.0) + 2.0 * vQ.z), s2 = 0.5 + 0.5 * sin(an * 43.0 + 1.7 + 3.0 * vQ.z); if (0.62 * s1 + 0.38 * s2 < smoothstep(0.03, 0.34, vQ.z) * 0.74) discard; }   // the skin it drags after it gives way in strips
      float mBump = 0.0; vec3 hn = vec3(0.0, 1.0, 0.0); { vec2 q = vQ.xy; vec2 a = mapAt(q); float e = 0.0032; hn = normalize(vec3(-(mapAt(q + vec2(e, 0.0)).r - mapAt(q - vec2(e, 0.0)).r) * 0.92 / (2.0 * e * ${AX}), 1.0, -(mapAt(q + vec2(0.0, e)).r - mapAt(q - vec2(0.0, e)).r) * 0.92 / (2.0 * e))); vec2 p = vQ.z > 0.0 ? vec2(atan(q.y - 0.5, q.x - 0.5) * 0.35, vQ.z * 0.5) : q * 0.62; vec3 g = texture2D(uGr, p).rgb, f = texture2D(uGr, p * 3.7 + 0.3).rgb, ff = texture2D(uGr, p * 11.0).rgb; float r;
        float on = 1.0 - smoothstep(0.0, 0.25, vQ.z); diffuseColor.rgb = fleshBody(g, mix(f, ff, 0.4), 0.006 + 0.030 * on * smoothstep(0.05, 0.36, a.r), a.g * on, on * smoothstep(0.10, 0.38, a.r), 1.0, 0.6, r, mBump); roughnessFactor = r; mBump += 0.8 * ff.g; if (vQ.z > 0.0) mBump += 1.4 * sin(atan(q.y - 0.5, q.x - 0.5) * 44.0 + 5.0 * g.r) * smoothstep(0.0, 0.3, vQ.z); }`)
      .replace('#include <normal_fragment_maps>', `if (vQ.z < 0.02) normal = normalize(normalMatrix * mat3(uPose) * hn); else { normal = normalize(cross(dFdx(-vViewPosition), dFdy(-vViewPosition))); normal = mix(normalize(normalMatrix * mat3(uPose) * hn), normal, smoothstep(0.02, 0.18, vQ.z)); normal = normalize(normal); }\n` + BUMP('0.0010')).replace(...DARK(0.80, 1.25)); };
  m.userData.O = O; m.customProgramCacheKey = () => 'woundhead1'; return m;
}

// ---- geometry whose places are worked out by the shaders above ------------------------------------------------------------------------------
function grid(list, name, size, cols, I) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(list.length / size * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(list.length / size * 3).fill(0.577), 3)); g.setAttribute(name, new THREE.Float32BufferAttribute(list, size)); g.setIndex(I); return g; }
const strip = (o, i, j, c, I, flip) => { const a = o + i * c + j; flip ? I.push(a, a + 1, a + c, a + 1, a + c + 1, a + c) : I.push(a, a + c, a + 1, a + 1, a + c, a + c + 1); };
function skinGeometry(n, c) { const P = [], I = []; for (const s of [1, -1]) { const o = P.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= c; j++) { P.push(j / c * 2 - 1, i / n, s); if (i < n && j < c) strip(o, i, j, c + 1, I, s > 0); } } return grid(P, 'aP', 3, c, I); }
function lipGeometry(n, c) { const P = [], I = []; for (const s of [1, -1]) { const o = P.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= c; j++) { P.push(s, -0.045 + 1.085 * i / n, j / c * TAU); if (i < n && j < c) strip(o, i, j, c + 1, I, s < 0); } } return grid(P, 'aP', 3, c, I); }
function threadGeometry(n, c) { const P = [], I = []; for (let k = 0; k < STITCH; k++) for (const f of [1, -1]) { const o = P.length / 4; for (let i = 0; i <= n; i++) for (let j = 0; j <= c; j++) { P.push(k, i / n, j / c * TAU, f); if (i < n && j < c) strip(o, i, j, c + 1, I, false); } } return grid(P, 'aP', 4, c, I); }
function headGeometry(few) { const P = [], I = [], R = few ? 40 : 60, K = 12, c = few ? 56 : 84; for (let i = 0; i <= R + K; i++) for (let j = 0; j <= c; j++) { P.push(i <= R ? i / R : 1 + (i - R) / K, j / c * TAU, 0); if (i < R + K && j < c) strip(0, i, j, c + 1, I, true); } return grid(P, 'aP', 3, c, I); }

// ---- the mind of a head ----------------------------------------------------------------------------------------------------------------------
/** Drawn shut by a thread while somebody holds it from inside: 1 = open .. 0 = shut, in n jerks. Every jerk gives a little back, and the last one is the fastest. */
export function tug(u, n = 4) { u = clamp(u); if (u >= 1) return 0; const f = u * n, i = Math.floor(f), k = f - i, last = i === n - 1; const from = 1 - (i / n) ** 1.25, to = 1 - ((i + 1) / n) ** 1.25, p = last ? clamp((k - 0.45) / 0.55) ** 3 : smooth(k / 0.34); return from + (to - from) * p + (last ? 0.05 * Math.sin(k * 60) * (1 - p) * smooth(k * 5) : 0.055 * Math.sin(Math.PI * clamp((k - 0.34) / 0.66))); }
// Who is in it, and how. Places along the cut are 0 (iron) .. 1 (point); sizes are of a whole head: the cut itself is hardly 0.12 wide, so anyone over 0.3 is only there in part.
export const SCENES = {
  giant: (r) => { const s = r() < 0.5 ? -1 : 1, size = 0.46 + 0.14 * r(); return { heads: [{ st: 0.30 + 0.16 * r(), x: s * 0.132 * size * 0.92, size, turn: (r() - 0.5) * 0.5, roam: 0.10 }], eyes: 1 }; },          // one eye of somebody who does not fit
  mouth: (r) => { const size = 0.40 + 0.12 * r(); return { heads: [{ st: 0.26 + 0.12 * r(), x: 0, size, turn: (r() - 0.5) * 0.7, roam: 0.03, mood: 'scream' }], eyes: 2 }; },
  climb: (r) => { const a = 0.24 + 0.10 * r(); return { heads: [{ st: a, x: 0.012, size: 0.27, turn: 0.5 + 0.5 * r(), roam: 0.03 }, { st: a + 0.27 + 0.05 * r(), x: -0.010, size: 0.17, turn: -(1.2 + 1.2 * r()), roam: 0.05, late: 0.7 }], palms: 1 }; },   // one is being used as a step
  crawl: (r) => ({ heads: [{ st: 0.80, x: 0, size: 0.14, turn: (r() - 0.5) * 0.9, to: { st: 0.30, size: 0.30 }, roam: 0.02 }], palms: 2, eyes: 1, T: 4.6 }),                                                         // from the point up to the iron, and it gets bigger
  side: (r) => { const s = r() < 0.5 ? -1 : 1; return { heads: [{ st: 0.36 + 0.10 * r(), x: s * 0.006, size: 0.225, turn: s * 1.57, roam: 0.09 }], palms: 1, eyes: 2 }; },                                          // dragged past, lying across
  hands: () => ({ heads: [], palms: 6, eyes: 0, T: 3.4 }),
  eyes: () => ({ heads: [], palms: 0, eyes: 8, T: 3.8 }),
};
const ORDER = Object.keys(SCENES);
/** The one who decides. next(r): the scene after this one, never the same twice and never two of its kind. */
export function stage() {
  const G = { name: '', t: 0, T: 0, S: { heads: [], eyes: 0, palms: 0 }, past: [], palms: [], eyes: [], leaving: false };
  G.next = (r = Math.random, name = null) => { const L = ORDER.filter((n) => !G.past.includes(n)); G.name = name ?? L[Math.floor(r() * L.length) % L.length]; G.past.push(G.name); if (G.past.length > 3) G.past.shift(); G.S = SCENES[G.name](r); G.t = 0; G.T = G.S.T ?? 3.2 + 2.6 * r(); G.leaving = false;
    G.palms = Array.from({ length: G.S.palms ?? 0 }, (_, i) => ({ st: (G.S.palms > 3 ? 0.10 + 0.135 * i : 0.62 + 0.12 * i) + 0.05 * r(), x: (r() - 0.5) * 0.05, size: 0.10 + 0.13 * r() * r(), turn: (r() - 0.5) * 2.6, on: 0.2 + r() * 1.2, beat: 0.7 + 1.6 * r(), sort: r() < 0.5 ? 0 : 1 }));
    G.eyes = Array.from({ length: G.S.eyes ?? 0 }, (_, i) => { const n = G.S.eyes, st = n > 3 ? 0.13 + 0.70 * (i + 0.6 * r()) / n : 0.56 + 0.14 * i + 0.06 * r(); return { st, x: (r() - 0.5) * 0.8, size: (0.017 + 0.024 * r() * r()) * (1 - 0.45 * st), on: 0.35 + 1.5 * r(), blink: 1 + 3 * r() }; }); return G; };
  return G;
}
const MOOD = { deep: [0.5, 2.2], rise: [0.7, 1.5], plead: [1.4, 3.2], scream: [0.8, 1.7], drag: [0.6, 1.1] }, NEXT = { deep: 'rise', rise: 'plead', plead: 'scream', scream: 'drag', drag: 'deep' };
/** o: { seat, who } */
export function mind(seat, who, r = Math.random) {
  const M = { seat, who, mood: 'deep', t: 0, T: 0.3 + r() * 2.5, push: 0, st: 0, x: 0, z: 0, turn: 0, tx: 0, tz: 0, tt: 0, up: 1, shake: 0, fear: 0, hands: [{ k: 0, st: 0, x: 0, z: 0, slip: 0, on: false }, { k: 0, st: 0, x: 0, z: 0, slip: 0, on: false }], freed: 0 };
  M.go = (mood) => { M.mood = mood; M.t = 0; const [a, b] = MOOD[mood]; M.T = a + (b - a) * r(); if (mood === 'rise') { M.tx = (r() - 0.5) * 0.022; M.tz = (r() - 0.5) * 0.05; M.tt = (r() - 0.5) * 0.75; M.x = M.tx * 2; M.z = M.tz; for (const h of M.hands) h.on = false; } if (mood === 'plead') { M.beat = 1.5 + r() * 2.2; M.how = r() < 0.5 ? 'pound' : 'claw'; } };
  return M;
}
/** hold: it is not its turn. calm: 0..1, how quiet it has been told to be; rage 0..1: the sword is striking; up: +1 when the crown of the head lies toward the hilt. */
export function think(M, dt, { calm = 0, rage = 0, up = 1, other = null, hold = false, r = Math.random } = {}) {
  if (hold) { if (M.mood === 'deep') M.t = 0; else if (M.mood !== 'drag') M.go('drag'); }
  M.t += dt * (1 + 1.6 * rage); if (M.t > M.T) { if (M.mood === 'drag') { M.who = other ? other(M.who) : M.who; } M.go(NEXT[M.mood]); if (M.mood === 'rise') M.up = r() < 0.82 ? up : -up; if (M.mood === 'drag' && !hold) M.go('plead'); }
  if (calm > 0.5 && M.mood !== 'deep' && M.mood !== 'drag') M.go('drag');
  const u = clamp(M.t / M.T), W = { deep: [0, 0, 3], rise: [0.30 + 0.62 * smooth(u), 0.9 * smooth(u * 1.4 - 0.35), 4], plead: [0.93 + 0.07 * Math.sin(M.t * 2.1), 1.1 + 0.8 * (0.5 + 0.5 * Math.sin(M.t * 3.1 + M.seat)), 6], scream: [1.06 + 0.05 * Math.sin(M.t * 31), 3, 13], drag: [0.75 * (1 - smooth(u * 1.15)), 2.5 - 1.5 * u, 6] }[M.mood];
  const k = 1 - calm; M.push = damp(M.push, W[0] * k, calm ? 3 : W[2], dt); M.st = damp(M.st, W[1], M.mood === 'scream' ? 16 : 7, dt); if (M.mood === 'deep') M.st = damp(M.st, 0, 5, dt);
  // it does not stand still: it searches along the film, throws itself from side to side, and when it is dragged off it is dragged away from the edge it was after
  const sw = M.mood === 'scream' ? 0.16 : 0.09; M.shake = damp(M.shake, M.mood === 'scream' ? 1 : 0.15 + 0.5 * rage, 8, dt); const tr = 0.0011 * M.shake; if (M.mood === 'plead' && r() < dt * 0.9) { M.tx = (r() - 0.5) * 0.024; M.tz = clamp(M.tz + (r() - 0.5) * 0.05, -0.035, 0.035); M.tt = (r() - 0.5) * 0.9; } if (M.mood === 'drag') { M.tz += M.up * -0.055 * dt; M.tt *= 1 - dt; }
  M.x = damp(M.x, M.tx, 3.2, dt) + tr * Math.sin(M.t * 47 + M.seat) * 0.5; M.z = damp(M.z, M.tz, 2.4, dt); M.turn = damp(M.turn, M.tt + sw * Math.sin(M.t * (M.mood === 'scream' ? 9 : 2.3)), 4, dt);
  // the hands: they are only up while the head is, and do what the head is doing
  M.hands.forEach((h, i) => {
    const want = M.mood === 'plead' || M.mood === 'scream' || (M.mood === 'rise' && u > 0.55) || (M.mood === 'drag' && u < 0.75); let p = 0; const b = M.t * (M.beat ?? 2) + i * 0.5;
    if (want) { if (!h.on) { h.on = true; h.x = (i ? 1 : -1) * (0.17 + 0.09 * r()); h.z = 0.40 + 0.14 * r(); h.slip = 0; } if (M.mood === 'plead' && M.how === 'pound') { p = 0.55 + 0.55 * Math.pow(Math.max(0, Math.sin(b * Math.PI)), 0.6); h.st = damp(h.st, 0.2, 8, dt); } else if (M.mood === 'plead') { const c = b * 0.55 % 1; p = c < 0.8 ? 1 : 0.55; h.st = damp(h.st, 1 + c * 1.1, 10, dt); h.slip = c < 0.8 ? 0.26 * smooth(c / 0.8) : damp(h.slip, 0, 14, dt); } else if (M.mood === 'scream') { p = 1.08; h.st = damp(h.st, 1.2 + 0.5 * i, 12, dt); h.slip = damp(h.slip, -0.10, 5, dt); } else if (M.mood === 'drag') { p = 1 - u; h.st = damp(h.st, 2.8, 8, dt); h.slip -= 0.32 * dt; } else p = 0.8; } else h.on = false;
    h.k = damp(h.k, p * k, p > h.k ? 15 : 7, dt);
  }); return M;
}
/** The frightened ones make room for the one just killed. */
export function drown(M, who) { M.who = who; M.go('scream'); M.T = 1.5; M.push = Math.max(M.push, 0.25); M.st = 2.4; M.tx = 0; M.tz = 0; M.x = 0; M.tt = (Math.random() - 0.5) * 0.5; }

/** env: the room's reflections. few: for the partner and for weak machines. */
export function makeWound(env, { few = false } = {}) {
  const K = KIT, nF = FACES, nP = few ? 4 : PALMS, film = makeFilm(nF, nP, few), pulls = Array.from({ length: PULLS }, () => new THREE.Vector4(0, 0, 0, 0.06)), cuts = new Float32Array(STITCH), eyes = Array.from({ length: EYES }, () => new THREE.Vector4()), gaze = new THREE.Vector2();
  const U = { uGr: { value: grungeTexture() }, uT: SKIN.time, uKill: SKIN.kill, uFed: { value: 0 }, uOpen: { value: 0.03 }, uPull: { value: pulls }, uFilm: film.out, uCut: { value: cuts }, uDown: { value: V(0, 0, 1) }, uHush: { value: 0 }, uEye: { value: eyes }, uGaze: { value: gaze } };
  const root = new THREE.Group(), loose = new THREE.Group(), hilt = new THREE.Group(); root.name = 'wound'; root.userData.noSkin = true; root.add(hilt);
  const add = (g, m, order = 0) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.userData.noSkin = true; o.renderOrder = order; root.add(o); return o; };
  const skin = add(skinGeometry(few ? 110 : 190, few ? 14 : 26), skinMaterial(env, U)), lips = add(lipGeometry(few ? 130 : 280, few ? 8 : 14), lipMaterial(env, U)), thread = add(threadGeometry(few ? 14 : 22, few ? 4 : 5), threadMaterial(env, U));
  // ---- the iron: two arms on one bolt
  const hb = [new THREE.Bone(), new THREE.Bone(), new THREE.Bone()]; const J0 = K.jaw.p; hb[1].position.copy(J0); hb[2].position.copy(J0); hilt.add(...hb); const mirror = K.jaw.g.clone(); { const f = (n) => { const a = mirror.attributes[n]; for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i)); }; f('position'); f('normal'); const ix = mirror.index.array; for (let i = 0; i < ix.length; i += 3) { const x = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = x; } }
  const iron = weld([[K.shank.g, K.shank.p, 0, [0, 0, 0, 0]], [K.rings.g, K.rings.p, 0, [0, 0.3, 0, 0]], [K.bow.g, K.bow.p, 0, [0, 0.6, 0, 0]], [K.rag.g, K.rag.p, 0, [1, 0, 0, 0]], [K.jaw.g, J0, 1, [0, 0.1, 0, 0]], [mirror, J0, 2, [0, 0.77, 0, 0]]], hb, ironMaterial(env, U)); iron.skeleton.boneInverses.forEach((m, i) => m.makeTranslation(hb[i].position).invert()); hilt.add(iron);
  // ---- the clamps on the lips
  const CL = few ? [[0.44, 1], [0.68, -1]] : [[0.31, -1], [0.45, 1], [0.60, -1], [0.79, 1]], cb = CL.map(() => new THREE.Bone()); cb.forEach((b) => root.add(b)); const clamps = weld(CL.map((_, i) => [K.clamp.g, V(), i, [0, i * 0.27, 0, 0]]), cb, iron.material); clamps.skeleton.boneInverses.forEach((m) => m.identity()); root.add(clamps); const hang = CL.map(() => ({ d: V(0, 0, 1), v: V() }));
  // ---- the hands that come out
  const HK = 0.60, claws = Array.from({ length: few ? 1 : 3 }, (_, i) => { const o = add(K.hand.g, handMaterial(env, U)); o.morphTargetInfluences = [0]; o.visible = false; return { o, m: o.material, s: i % 2 ? -1 : 1, f: 1, t: 0.5, at: 0, T: 1 + i * 1.7, mood: 'gone', out: 0, grip: 0, pull: 0 }; });
  // ---- the one that comes out, and what runs from the point
  const head = add(headGeometry(few), headMaterial(env, U), 1); head.visible = false; const HO = head.material.userData.O;
  const NB = few ? 6 : 14, drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), new THREE.MeshStandardMaterial({ name: 'woundblood', color: 0x2a0204, roughness: 0.12, metalness: 0, envMap: env, envMapIntensity: 1.1 }), NB); drops.frustumCulled = false; drops.userData.noSkin = true; loose.add(drops); const drip = Array.from({ length: NB }, () => ({ t: 9, p: V(), v: V(), s: 0 })); for (let i = 0; i < NB; i++) drops.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0));
  const TN = 30, home = bands(1, TN, 2, (v, u) => [v * 8, u], 2, 'aS', needleThread(U)); loose.add(home.mesh);
  skin.onBeforeRender = (r) => film.step(r);
  const minds = Array.from({ length: nF }, (_, i) => mind(i, [1, 0, 3][i])), play = stage(), spare = Array.from({ length: PALMS }, () => ({ k: 0, st: 0, slip: 0 })), other = (who) => { for (let i = 0; i < 9; i++) { const w = Math.floor(Math.random() * WHO); if (w !== who && !minds.some((m) => m.who === w)) return w; } return (who + 1) % WHO; };
  const S = { t: 0, fed: 0, open: 0.03, was: 0, turn: 0, kind: 'wound', look: 0, scare: false, shown: 0, star: 1, gape: 0, lag: 0.02, drip: 0, vel: V(), last: V(), k: 0 }, iq = Q(), v = V(), w = V(), u = V(), q = Q(), q2 = Q(), down = V(), M4 = new THREE.Matrix4(), side = V(), dir = V(), prev = V(), a = { p: V(), q: Q(), s: 1 }, snap = Array.from({ length: STITCH }, (_, i) => ({ v: 0, k: 0, o: (i * 7 + 3) % STITCH }));
  const halfOf = (t, s) => { let x = prof(t) * U.uOpen.value * (1 + rag(t, s)); for (const p of pulls) if (p.z === 0 || p.z === s) x += p.y * Math.exp(-(((t - p.x) / p.w) ** 2)) * Math.min(1, prof(t) * 1.8); return x; };
  const HA = { deep: 0 }; void HA;
  return {
    root, loose, S, U, minds, claws, film, head, kind: 'wound', halfOf,
    dispose() { root.removeFromParent(); loose.removeFromParent(); },
    /** Shows a moment of the look by hand (previews). */ scare(on) { S.scare = on; },
    /** fly: the flyer; fed: the feud 0..1; lotus: where the thread ends (space of `loose`) or null; eye: in the space of `loose`. */
    update(t, dt, { fly, fed = 0, lotus = null, eye }) {
      dt = Math.min(dt, 0.05); S.t = t; const sp = fly.blade, A = fly.act, LK = fly.lookAt ?? 0; S.fed = damp(S.fed, fed, 2.5, dt); U.uFed.value = S.fed; iq.copy(sp.q).invert(); down.set(0, -1, 0).applyQuaternion(iq); film.due(dt); film.U.uT.value = t % 600;
      // how fast it flies: whatever hangs from it hangs behind it
      if (dt > 0) { v.subVectors(sp.p, S.last).divideScalar(dt); if (v.length() > 60) v.set(0, 0, 0); S.vel.lerp(v, 1 - Math.exp(-14 * dt)); } S.last.copy(sp.p); w.copy(S.vel).multiplyScalar(-0.16).applyQuaternion(iq).add(down).normalize(); U.uDown.value.lerp(w, 1 - Math.exp(-9 * dt)).normalize();
      // ---- what it is doing
      const strike = A && A.name !== 'summon' && A.T, x = strike ? A.t : 0, near = strike ? (A.course ? A.course.hits.reduce((m, c) => Math.max(m, Math.exp(-(((x - c) / 0.07) ** 2))), 0) : Math.exp(-(((x - A.beat) / 0.07) ** 2))) : 0, rage = strike && x < A.T[1] + 0.25 ? 1 : 0;
      // ---- the look. 0 .. 1.9 it is shown; then quiet; one comes up asleep; it opens its eyes; and it either goes back, or it does not
      if (LK > 0 && !(S.look > 0)) { S.shown++; S.scare = S.shown === 1 || Math.random() < 0.40; S.star = [0, 1, 5, 2, 0, 1][Math.floor(Math.random() * 6)]; S.loomT = 0; } S.look = LK;
      const hush = smooth((LK - 1.75) / 0.6) * (1 - smooth((LK - 6.35) / 0.4)); U.uHush.value = hush; const rise = smooth((LK - 2.55) / 1.35), wake = LK > 4.15 ? smooth((LK - 4.15) / 0.12) : 0, L0 = 4.95, lunge = S.scare && LK > L0 ? smooth((LK - L0) / 0.10) * (1 - smooth((LK - (L0 + 0.62)) / 0.30)) : 0, sink = LK > 0 ? 1 - smooth((LK - (S.scare ? L0 + 0.55 : 5.5)) / 0.55) : 0;
      // ---- how far it stands open
      const breath = 0.0028 * Math.sin(t * 1.25) + 0.0012 * Math.sin(t * 2.9), want = 0.030 + 0.026 * S.fed + breath + (rage ? 0.018 : 0) + 0.014 * near + 0.010 * SKIN.kill.value + (LK > 0 ? 0.016 * smooth(LK / 0.8) * (1 - smooth((LK - 6.2) / 0.5)) : 0) + 0.020 * lunge; if (rage) { S.shut = 0; S.wide = Math.max(S.open, want); S.open = damp(S.open, want + 0.010, 19, dt); } else if ((S.shut ?? 1) < 1) { const g0 = tug(S.shut, 3); S.shut = Math.min(1, S.shut + dt / 0.85); const g1 = tug(S.shut, 3); S.open = want + (S.wide - want) * g1 - (S.shut > 0.98 ? 0.004 : 0); if (g0 - g1 > 0.035) S.jerk = 1; } else S.open = damp(S.open, want, want > S.open ? 15 : 5, dt); S.jerk = damp(S.jerk ?? 0, 0, 11, dt); U.uOpen.value = S.open;
      // ---- the people
      const kill = SKIN.kill.value; if (kill > S.was + 0.12 && !(LK > 0)) { if (play.t > 1.2 && !play.leaving) { play.leaving = true; play.gone = play.t - 0.45; S.call = ['mouth', 'giant', 'climb'][S.turn++ % 3]; } else for (const m of minds) if (m.push > 0.2) { m.go('scream'); m.T = 0.9; } } S.was = kill;
      const up = down.z < 0.15 ? 1 : -1; if (strike && !S.hit && near > 0.6) { S.hit = true; for (const m of minds) if (m.push > 0.2 || Math.random() < 0.5) { const T0 = m.T; m.go('scream'); m.T = Math.min(T0, 0.55); } } if (near < 0.2) S.hit = false;
      const At = film.U.uAt.value, St = film.U.uSt.value; play.t += dt; if (play.t > play.T && !play.leaving) { play.leaving = true; play.gone = play.t; } if (!play.name || play.leaving && play.t - play.gone > 0.75) { play.next(Math.random, S.call); S.call = null; for (let i = 0; i < 2; i++) { const h = play.S.heads[i], m = minds[i]; if (h) { m.who = i && minds[0].who === other(m.who) ? other(minds[0].who) : other(m.who); m.go('rise'); m.up = up; m.x = m.z = m.tx = m.tz = 0; m.turn = m.tt = 0; if (h.late) { m.go('deep'); m.T = h.late; } } } }
      minds.forEach((m, i) => { const h = i < 2 ? play.S.heads[i] : null; think(m, dt, { calm: hush, rage, up, other, hold: !h || play.leaving }); if (h) m.last = h; const H = h ?? m.last; if (!H) { St[i].w = 0; return; } const go = H.to ? smooth(play.t / play.T * 1.15) : 0, st = H.st + (H.to ? (H.to.st - H.st) * go : 0) + (H.roam ?? 0) * 0.5 * Math.sin(play.t * 0.55 + H.size * 40), size = H.size + (H.to ? (H.to.size - H.size) * go : 0), lurch = H.to ? 0.012 * Math.sin(play.t * 7) : 0;
        At[i].set(midOf(st) + H.x + m.x, Z0 - LEN * st + m.z + lurch, size, H.turn + m.turn * 0.6 + (m.up > 0 ? 0 : Math.PI)); const f = clamp(m.st, 0, 2.999); St[i].set(m.who, Math.floor(f), f % 1, clamp(m.push * (0.74 + 0.30 * clamp((S.open - 0.026) / 0.03)), 0, 1.1)); });
      // hands: those of a head stay with it, unless it is too big for them to be seen; the others are nobody's
      let pi = 0; for (let i = 0; i < 2 && !play.leaving; i++) { const h = play.S.heads[i], m = minds[i]; if (!h || h.size > 0.32) continue; for (const k of [0, 1]) { if (pi >= nP) break; const hd = m.hands[k], A0 = At[i], z = A0.z, c = Math.cos(A0.w), s = Math.sin(A0.w), hx = hd.x * z * 1.25, hz = -(hd.z + hd.slip) * z; At[nF + pi].set(clamp(A0.x + c * hx - s * hz, -0.05, 0.05), A0.y + s * hx + c * hz, z * 0.62, A0.w + (k ? -0.30 : 0.30) + 0.12 * Math.sin(t * 1.3 + k * 2)); const f = clamp(hd.st, 0, 2.999); St[nF + pi].set(6, Math.floor(f), f % 1, hd.k * 0.92); pi++; } }
      for (const [i, q] of play.palms.entries()) { if (pi >= nP || play.leaving) break; const sp0 = spare[pi], on = play.t > q.on, b = play.t * q.beat, c = b % 1; const p = !on ? 0 : q.sort ? (c < 0.75 ? 1 : 0.5) : 0.45 + 0.65 * Math.max(0, Math.sin(b * Math.PI)) ** 0.5; sp0.k = damp(sp0.k, p * (1 - hush), 14, dt); sp0.slip = q.sort ? 0.05 * smooth(c / 0.75) : 0; At[nF + pi].set(midOf(q.st) + q.x * (1 - q.st), Z0 - LEN * q.st + sp0.slip * (up > 0 ? -1 : 1), q.size, q.turn + (up > 0 ? 0 : Math.PI)); const f = clamp(q.sort ? 1 + c * 1.6 : 0.3 + rage, 0, 2.999); St[nF + pi].set(6, Math.floor(f), f % 1, sp0.k * 0.95); pi++; }
      for (; pi < PALMS; pi++) { if (pi >= nP) break; const w0 = St[nF + pi].w; St[nF + pi].w = w0 < 0.03 ? 0 : damp(w0, 0, 9, dt); spare[pi].k = 0; }
      // eyes: only where nobody else is. All of them look at the one who looks
      v.copy(eye).sub(sp.p).applyQuaternion(iq); { const f = v.y < 0 ? -1 : 1, l = Math.hypot(v.x, v.z) || 1, k = Math.min(1, l / (Math.abs(v.y) + 0.3)); S.jt = (S.jt ?? 0) - dt; if (S.jt < 0) { S.jt = 0.25 + Math.random() * 1.3; S.jx = rnd(0.35, -0.35); S.jz = rnd(0.35, -0.35); } void f; gaze.x = damp(gaze.x, v.x / l * k * 0.8 + S.jx, 26, dt); gaze.y = damp(gaze.y, v.z / l * k * 0.8 + S.jz, 26, dt); }
      for (let i = 0; i < EYES; i++) { const e = play.eyes[i], E1 = eyes[i]; let o = 0; if (e && !play.leaving && play.t > e.on) { const b = (play.t - e.on) % e.blink; o = (b < 0.07 && play.t - e.on > 0.5 ? 0.05 : 1) * (1 + 0.25 * rage) * (1 - hush); for (let j = 0; j < 2; j++) if (St[j].w > 0.05 && Math.abs(Z0 - LEN * e.st - At[j].y) < At[j].z * 0.55) o = 0; } if (e && E1.w < 0.03) E1.set(midOf(e.st) + e.x * Math.max(0, halfOf(e.st, 1) - e.size * 0.7), Z0 - LEN * e.st, e.size, E1.w); E1.w = damp(E1.w, o, o > E1.w ? 22 : 30, dt); }
      if (LK > 1.7) {   // the one
        const m = minds[2], k = rise * sink * (1 - smooth((lunge - 0.05) / 0.4)), st = 0.335; At[2].set(midOf(st), Z0 - LEN * st, 0.285 + 0.03 * rise, 0.03 * Math.sin(t * 0.8) + (up > 0 ? 0 : Math.PI)); const f = wake * (S.scare ? 1 : 1 + 1.4 * smooth((LK - 5.1) / 0.5)); St[2].set(S.star, Math.floor(Math.min(2.99, f)), Math.min(2.99, f) % 1, k * 1.02); if (LK < 6.4) { m.push = 0; m.who = S.star; m.mood = 'deep'; m.t = 0; } S.gape = damp(S.gape, 0.026 * rise * sink + 0.030 * lunge, 9, dt);
      } else S.gape = damp(S.gape, 0, 5, dt);
      pulls[3].set(0.335, S.gape, 0, 0.115);
      // ---- it comes out: straight at whoever is looking, screaming, and the skin of the cut comes with it
      if (lunge > 0.004) {
        head.visible = true; v.copy(eye).sub(sp.p).applyQuaternion(iq).divideScalar(sp.s); const st = 0.335, f = v.y < 0 ? -1 : 1; u.set(midOf(st), 0, Z0 - LEN * st); dir.subVectors(v, u); const far = dir.length(); dir.normalize(); const sh = lunge * 0.010; const go = Math.min(far * 0.56, 0.75) * lunge; side.copy(u).addScaledVector(dir, go); side.x += sh * Math.sin(t * 71); side.z += sh * Math.cos(t * 83); const size = 0.33 + 0.17 * lunge;
        // its face to the eye, its crown up
        w.copy(down).multiplyScalar(-1); w.addScaledVector(dir, -w.dot(dir)).normalize(); prev.crossVectors(dir, w.multiplyScalar(-1)); M4.makeBasis(prev, dir, w); M4.scale(u.set(size, size, size)); M4.setPosition(side); HO.uPose.value.copy(M4); HO.uWho.value.set(S.star, 2, clamp(lunge * 1.2) * (0.86 + 0.14 * Math.sin(t * 38))); HO.uRoot.value.set(midOf(st), Z0 - LEN * st, halfOf(st, 1) * 0.98, 0.15 * f); HO.uOut.value = lunge;
      } else head.visible = false; if (LK > 0 || S.flinch) fly.flinch = S.flinch = lunge;
      // ---- the hands at the edge
      claws.forEach((c, i) => {
        c.at += dt * (1 + rage); if (c.mood === 'gone') { c.o.visible = false; if (c.at > c.T && !(LK > 1.6 && LK < 6.6) && S.open > 0.036) { c.mood = 'reach'; c.at = 0; c.T = 0.55; c.t = clamp([0.30, 0.52, 0.42][i] + (Math.random() - 0.5) * 0.20, 0.24, 0.66); c.s = Math.random() < 0.5 ? -1 : 1; c.f = Math.random() < 0.6 ? 1 : -1; if (claws.some((d) => d !== c && d.mood !== 'gone' && Math.abs(d.t - c.t) < 0.17) || minds.some((m, j) => St[j].w > 0.15 && Math.abs(Z0 - LEN * c.t - At[j].y) < Math.min(0.12, At[j].z * 0.42))) c.mood = 'gone'; } }
        else if (c.mood === 'reach' && c.at > c.T) { c.mood = 'grip'; c.at = 0; c.T = 1.6 + Math.random() * 3; } else if (c.mood === 'grip' && (c.at > c.T || LK > 1.7 && LK < 6)) { c.mood = 'slip'; c.at = 0; c.T = 0.5; } else if (c.mood === 'slip' && c.at > c.T) { c.mood = 'gone'; c.at = 0; c.T = (0.6 + Math.random() * 3.2) * (1.4 - S.fed); }
        const on = c.mood !== 'gone'; c.out = damp(c.out, c.mood === 'reach' ? smooth(c.at / 0.4) : c.mood === 'grip' ? 1 : 0, c.mood === 'slip' ? 8 : 16, dt); c.grip = damp(c.grip, c.mood === 'grip' ? 1 : c.mood === 'slip' ? 0.7 : 0, 13, dt); c.pull = damp(c.pull, c.mood === 'grip' ? 0.6 + 0.4 * Math.sin(c.at * 2.4) + 0.12 * Math.sin(t * 37) : 0, 6, dt); pulls[i].set(c.t, 0.013 * c.pull, c.s, 0.055); if (!on) return;
        c.o.visible = c.out > 0.02; const h = halfOf(c.t, c.s), k = HK * (c.t > 0.5 ? 0.88 : 1); c.o.morphTargetInfluences[0] = clamp(c.grip + 0.05 * Math.sin(t * 29 + i) * c.pull); c.o.scale.set(k * c.s, k * c.f, k * (c.s * c.f > 0 ? 1 : -1)); c.o.position.set(midOf(c.t) + c.s * (h + 0.010 - 0.080 * (1 - c.out)), c.f * (0.0085 - 0.030 * (1 - c.out)), Z0 - LEN * c.t); c.o.quaternion.setFromAxisAngle(AXY, 0.22 * Math.sin(i * 2.4 + c.t * 9) + 0.10 * (1 - c.grip) * Math.sin(t * 5)); c.o.updateMatrix(); c.m.userData.of.value.copy(c.o.matrix); c.m.userData.O.uFace.value = c.f;
      });
      // ---- the stitches: snapped by the feud, one after another; a cooled feud sews them up
      const gone = Math.round(S.fed * (STITCH - 2)); snap.forEach((s, i) => { const to = s.o < gone ? 1 : 0; s.v += ((to - s.k) * (to ? 260 : 40) - s.v * (to ? 14 : 12)) * dt; s.k = clamp(s.k + s.v * dt, 0, 1.12); cuts[i] = s.k; });
      if (LK > 1.7) { const c = 0.335; for (let i = 0; i < STITCH; i++) { const ti = ST0 + i * STD; if (Math.abs(ti - c) < 0.105) cuts[i] = Math.max(cuts[i], smooth((LK - 2.6 - 0.32 * ((i * 5) % 4)) / 0.10) * (1 - smooth((LK - 6.1 - 0.1 * (i % 4)) / 0.35))); } }
      // ---- the iron: its arms go where the edges go
      const last = fly.past(0.016, a); last.p.sub(sp.p).applyQuaternion(iq).divideScalar(sp.s); last.q.premultiply(iq); hilt.position.copy(last.p).multiplyScalar(0.6); hilt.quaternion.identity().slerp(last.q, 0.6); const g = 0.5 * (halfOf(0.085, 1) + halfOf(0.085, -1)), an = clamp((g - 0.034) / 0.150, -0.20, 0.16) + 0.006 * Math.sin(t * 27) * (rage + S.gape * 20) - 0.05 * S.jerk; hb[1].quaternion.setFromAxisAngle(AXY, -an); hb[2].quaternion.setFromAxisAngle(AXY, an);
      // ---- the clamps swing
      CL.forEach(([ct, s], i) => { const h = hang[i]; w.copy(U.uDown.value).multiplyScalar(0.9); w.x += s * 0.95; w.normalize(); h.v.addScaledVector(u.subVectors(w, h.d), 190 * dt); if (S.jerk > 0.9) h.v.x += s * (3 + 2 * Math.random()); h.v.multiplyScalar(Math.exp(-7.5 * dt)); h.d.addScaledVector(h.v, dt).normalize(); if (h.d.x * s < 0.30) { h.d.x = 0.30 * s; h.d.normalize(); } cb[i].position.set(midOf(ct) + s * (halfOf(ct, s) + 0.0130 * (0.35 + 0.65 * smooth((1 - ct) / 0.4))), 0, Z0 - LEN * ct); cb[i].quaternion.setFromUnitVectors(AXX, h.d).multiply(q.setFromAxisAngle(AXX, 0.5 * Math.sin(i * 2.1) + Math.PI / 2 * (i % 2))); cb[i].scale.setScalar(0.92); });
      // ---- blood: from the lowest place there is
      S.drip -= dt * (1 + 2 * S.fed + 5 * rage); if (S.drip < 0) { S.drip = 0.35 + Math.random() * 0.8; const d = drip.find((d) => d.t > 1.2); if (d) { const ct = down.z < -0.2 ? 0.985 : 0.12 + Math.random() * 0.8, s = Math.random() < 0.5 ? -1 : 1; d.t = 0; d.p.set(midOf(ct) + s * (halfOf(ct, s) + 0.012), 0, Z0 - LEN * ct).multiplyScalar(sp.s).applyQuaternion(sp.q).add(sp.p); d.v.copy(S.vel).multiplyScalar(0.25); d.s = 0.0022 + Math.random() * 0.0024; } }
      drip.forEach((d, i) => { d.t += dt; if (d.t < 1.2) { d.v.y -= 3.4 * dt; d.p.addScaledVector(d.v, dt); const f = d.s * smooth(d.t / 0.12) * (1 - smooth((d.t - 0.9) / 0.3)); q.setFromUnitVectors(AXY, w.copy(d.v).addScaledVector(AXY, -0.01).normalize()); M4.compose(d.p, q, u.set(f, f * (1.3 + Math.min(3, d.v.length() * 0.9)), f)); } else M4.makeScale(0, 0, 0); drops.setMatrixAt(i, M4); }); drops.instanceMatrix.needsUpdate = true;
      // ---- the thread home: from the ring of the iron to the needle over the finger
      const E0 = (S.e0 ??= V()).set(0.042, 0, 0.455).applyQuaternion(hilt.quaternion).add(hilt.position).multiplyScalar(sp.s).applyQuaternion(sp.q).add(sp.p), d = lotus ? E0.distanceTo(lotus) : 9; S.tie = damp(S.tie ?? 0, lotus && d < 4.5 ? 1 : 0, 9, dt); home.mesh.visible = S.tie > 0.01; if (home.mesh.visible) { S.en = (S.en ??= V()).copy(lotus ?? S.en); const sag = Math.max(0.015, 0.26 - 0.10 * d); const at = (i, o) => { const x = i / (TN - 1); o.lerpVectors(S.en, E0, x * S.tie); const k = Math.sin(Math.PI * x); o.y -= sag * k * (1 + 0.12 * Math.sin(t * 1.1)); o.x += 0.018 * k * Math.sin(t * 0.9 + x * 6); o.z += 0.04 * k * Math.sin(t * 0.6 + x * 4); return o; };
        for (let i = 0; i < TN; i++) { at(i, v); at(Math.min(TN - 1, i + 1), dir); at(Math.max(0, i - 1), prev); dir.sub(prev); side.crossVectors(dir, w.subVectors(eye, v)); const l = side.length() || 1; side.divideScalar(l); const h = 0.00115 * (1 + 0.5 * i / TN); for (let j = 0; j < 2; j++) { const o = (i * 2 + j) * 3, s = j * 2 - 1; home.P[o] = v.x + side.x * h * s; home.P[o + 1] = v.y + side.y * h * s; home.P[o + 2] = v.z + side.z * h * s; } } home.done(); }
    },
    fresh() { film.fresh(); for (const d of drip) d.t = 9; S.vel.set(0, 0, 0); },
  };
}
const needleThread = (U) => new THREE.ShaderMaterial({ name: 'woundhome', side: THREE.DoubleSide, uniforms: { uT: U.uT, uKill: U.uKill }, vertexShader: 'attribute vec2 aS; varying vec2 vS; void main() { vS = aS; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'varying vec2 vS; uniform float uT, uKill; void main() { float tw = 0.5 + 0.5 * sin(vS.x * 60.0 + vS.y * 2.0), run = pow(0.5 + 0.5 * sin(vS.x * 3.0 - uT * 3.0), 10.0); gl_FragColor = vec4(vec3(0.115, 0.004, 0.006) * (0.35 + 0.8 * tw) * (1.0 - 0.5 * vS.y * vS.y) * (1.0 + 1.2 * run * (0.3 + uKill)), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });

/** The needle over the forefinger: where the first Condemned keeps a flower, this one keeps what it was sewn with. It turns by itself, and shudders at every death. */
export function makeNeedle(env) {
  const root = new THREE.Group(), U = { uGr: { value: grungeTexture() }, uT: SKIN.time, uFed: { value: 0 } }, b = new THREE.Bone(); root.name = 'needle'; root.userData.noSkin = true; root.add(b); const m = weld([[KIT.needle.g, V(), 0, [0, 0.2, 0, 0]]], [b], ironMaterial(env, U)); m.skeleton.boneInverses.forEach((x) => x.identity()); root.add(m); const X = V(), Y = V(), M = new THREE.Matrix4(), q = Q(); let was = 0;
  return { root, eye: V(), update(t, dt, { at, up, along, k = 0, scale = 1 }) { U.uFed.value = k; const kill = SKIN.kill.value, sh = kill > 0.05 ? 0.10 * kill * Math.sin(t * 60) : 0; was = kill; Y.copy(up); X.crossVectors(Y, along).normalize(); M.makeBasis(X, Y, q.identity() && along.clone().addScaledVector(Y, -along.dot(Y)).normalize().negate()); root.quaternion.setFromRotationMatrix(M).multiply(q.setFromAxisAngle(AXZ, 1.45 + 0.10 * Math.sin(t * 0.8))).multiply(q.setFromAxisAngle(AXY, 0.35 * Math.sin(t * 0.55) + sh)); root.position.copy(at).addScaledVector(up, 0.014 * scale + 0.0016 * Math.sin(t * 1.6)); root.scale.setScalar(0.62 * scale); this.eye.set(-0.0225, 0, -0.0195).multiplyScalar(0.62 * scale).applyQuaternion(root.quaternion).add(root.position); } };
}

// ---- the Procession of the wound -----------------------------------------------------------------------------------------------------------
/** One of the many: the iron, two torn lips, a film with three of them behind it. aK: 0 iron, 1 lip, 2 film. All in one mesh, the same turn as the sword. */
export function slitGeometry(iron) {
  const P = [], N = [], K = [], I = [], W = 1.45, H = (t, s) => prof(clamp(t)) * 0.044 * W * (1 + rag(t, s)), nT = 30, put = (x, y, z, a, b, c, k) => { P.push(x, y, z); N.push(a, b, c); K.push(k); };
  { const a = iron.attributes, ix = iron.index; for (let i = 0; i < a.position.count; i++) put(a.position.getX(i), a.position.getY(i), a.position.getZ(i), a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i), 0); if (ix) for (let i = 0; i < ix.count; i++) I.push(ix.getX(i)); else for (let i = 0; i < a.position.count; i++) I.push(i); }
  for (const s of [1, -1]) { const o = P.length / 3, c = 5; for (let i = 0; i <= nT; i++) for (let j = 0; j <= c; j++) { const t = i / nT, an = j / c * TAU, C = Math.cos(an), S = Math.sin(an), k = 0.25 + 0.75 * smooth((1.04 - t) / 0.42); put(midOf(t) + s * (H(t, s) + (C > 0 ? 0.024 * C * (1 + 0.5 * Math.max(0, Math.sin(t * 74 + s * 2)) ** 4) : 0.009 * C) * k), 0.011 * S * k, Z0 - LEN * t, s * C, S, 0, 1); if (i < nT && j < c) strip(o, i, j, c + 1, I, s < 0); } }
  for (const f of [1, -1]) { const o = P.length / 3, c = 8, n = 40; for (let i = 0; i <= n; i++) for (let j = 0; j <= c; j++) { const t = i / n, u = j / c * 2 - 1; put(midOf(t) + u * H(t, Math.sign(u) || 1), 0.0015 * f, Z0 - LEN * t, 0, f, 0, 2); if (i < n && j < c) strip(o, i, j, c + 1, I, f > 0); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); return g;
}
const HEAD_AT = `uniform sampler2D uMap; vec2 headAt(vec2 q, float who, float st) { q = clamp(q, 0.012, 0.988); float r = floor(st); return mix(texture2D(uMap, (vec2(who, r) + q) / vec2(7.0, 4.0)).rg, texture2D(uMap, (vec2(who, min(3.0, r + 1.0)) + q) / vec2(7.0, 4.0)).rg, st - r); }`;
export function slitMaterial(T) {   // aSeed: who is in this one
  const m = new THREE.MeshStandardMaterial({ name: 'slit', color: 0xffffff, roughness: 0.6, metalness: 0 });
  const IN = `${HEAD_AT} vec3 crowd(vec2 p, float seed) { vec3 o = vec3(0.0); for (int i = 0; i < 3; i++) { float f = float(i), who = mod(floor(seed * 6.0) + f * (seed > 0.5 ? 1.0 : 5.0), 6.0), size = 0.300 - 0.045 * f, z = ${Z0.toFixed(3)} - ${LEN.toFixed(3)} * (0.17 + 0.205 * f), a = 0.35 * sin(seed * 40.0 + f * 2.3 + uT * 0.9); vec2 d = (p - vec2(0.006 * sin(f * 9.0 + seed * 20.0), z)) / size; d = vec2(cos(a) * d.x + sin(a) * d.y, -sin(a) * d.x + cos(a) * d.y); vec2 q = vec2(d.x / ${AX}, -d.y) + 0.5; if (q.x <= 0.0 || q.y <= 0.0 || q.x >= 1.0 || q.y >= 1.0) continue; vec2 h = headAt(q, who, 1.0 + 1.95 * (0.5 + 0.5 * sin(uT * 2.6 + seed * 30.0 + f * 2.0))); h.x *= size * 0.62; if (h.x > o.x) o = vec3(h, f); } return o; }`;
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, { uT: T, uMap: { value: KIT.map } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute float aK, aSeed; varying float vK, vSeed; varying vec3 vOb; uniform float uT; ${IN}`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvK = aK; vSeed = aSeed; vOb = position; if (aK > 1.5) transformed.y += sign(position.y) * crowd(position.xz, aSeed).x;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vK, vSeed; varying vec3 vOb; uniform float uT; uniform mat3 normalMatrix; vec2 sTilt; ${IN}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      sTilt = vec2(0.0); if (vK > 1.5) { vec3 a = crowd(vOb.xz, vSeed); float e = 0.0042; sTilt = vec2(crowd(vOb.xz + vec2(e, 0.0), vSeed).x - crowd(vOb.xz - vec2(e, 0.0), vSeed).x, crowd(vOb.xz + vec2(0.0, e), vSeed).x - crowd(vOb.xz - vec2(0.0, e), vSeed).x) / (2.0 * e); float up = smoothstep(0.004, 0.050, a.x); diffuseColor.rgb = mix(mix(vec3(0.010, 0.0014, 0.0022), vec3(0.330, 0.225, 0.185), up), vec3(0.0015, 0.0003, 0.0004), min(0.98, a.y * 1.15)); roughnessFactor = 0.66; }
      else if (vK > 0.5) { float w = 0.5 + 0.5 * sin(vOb.z * 190.0 + 5.0 * sin(vOb.z * 41.0)); diffuseColor.rgb = mix(vec3(0.110, 0.010, 0.011), vec3(0.018, 0.005, 0.006), w); roughnessFactor = 0.42; } else { diffuseColor.rgb = mix(vec3(0.085, 0.072, 0.068), vec3(0.060, 0.010, 0.009), 0.5 + 0.5 * sin(vOb.z * 60.0 + vOb.x * 90.0)); roughnessFactor = 0.45; }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (vK > 1.5) { vec3 t = normalize(cross(vec3(0.0, 1.0, 0.0), normal) + 1e-5), bx = dFdx(-vViewPosition), by = dFdy(-vViewPosition); vec2 ox = dFdx(vOb.xz), oy = dFdy(vOb.xz); float det = ox.x * oy.y - ox.y * oy.x; if (abs(det) > 1e-12) { vec3 X = normalize((bx * oy.y - by * ox.y) / det), Z = normalize((by * ox.x - bx * oy.x) / det); vec3 fl = cross(Z, X); if (dot(fl, normal) < 0.0) fl = -fl; normal = normalize(fl - X * sTilt.x - Z * sTilt.y); } }'); };
  m.customProgramCacheKey = () => 'slit1'; return m;
}
/** The seam in the sky all of them come out of. Somebody is behind it, and only the eyes of them fit in. uTear 0..1: how far it has given; uFace 0..3: asleep .. screaming. */
export function seamMaterial(T) {
  const U = { uT: T, uTear: { value: 0 }, uFace: { value: 0 }, uWho: { value: 1 }, uMap: { value: null }, uGr: { value: grungeTexture() } };
  const m = new THREE.ShaderMaterial({ name: 'seam', transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, uniforms: U, vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vP; uniform float uT, uTear, uFace, uWho; uniform sampler2D uGr; ${HEAD_AT}
    float jag(float x, float s) { return 0.16 * sin(x * 13.0 + s) + 0.11 * sin(x * 29.0 + s * 3.0) + 0.07 * sin(x * 61.0 + s * 5.0); }
    float gape(float x, float s) { float a = abs(x) / 0.94; return a >= 1.0 ? 0.0 : pow(1.0 - pow(a, 1.7), 0.9) * (0.030 + 0.46 * uTear) * (1.0 + jag(x, s)); }
    vec2 behind(vec2 p) { vec2 q = vec2(p.x * 1.32 / (1.52 * ${AX}), -(p.y + 0.21 - 0.20 * uTear) / 1.52) + 0.5; q += 0.004 * vec2(sin(uT * 31.0), sin(uT * 37.0)) * smoothstep(1.6, 2.8, uFace); if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) return vec2(0.0); return headAt(q, uWho, uFace); }
    void main() {
      vec2 p = vP; float bow = 0.10 * (1.0 - p.x * p.x); p.y -= bow; vec3 g = texture2D(uGr, p * 0.42 + 0.2).rgb, f = texture2D(uGr, p * 1.7).rgb; float up = gape(p.x, 1.0), dn = gape(p.x, 4.0), in_ = min(up - p.y, p.y + dn), fw = fwidth(p.y) * 1.2, W = 0.052 * smoothstep(1.0, 0.7, abs(p.x)) * min(1.0, uTear * 6.0 + 0.4);
      float gap = smoothstep(0.0, fw, in_), lip = smoothstep(-W - fw, -W * 0.7, in_ + 0.02 * (f.g - 0.5)) * (1.0 - smoothstep(0.004, 0.020, in_));
      vec2 h = behind(p); float e = 0.013; vec2 d = vec2(behind(p + vec2(e, 0.0)).x - behind(p - vec2(e, 0.0)).x, behind(p + vec2(0.0, e)).x - behind(p - vec2(0.0, e)).x) * 1.52 * 0.95 / (2.0 * e); vec3 n = normalize(vec3(-d, 1.0));
      float l = 0.75 * max(0.0, dot(n, normalize(vec3(-0.45, 0.55, 0.55)))) + 0.22 * max(0.0, dot(n, normalize(vec3(0.8, -0.35, 0.3)))) + 0.05, body = smoothstep(0.02, 0.22, h.x);
      vec3 flesh = mix(vec3(0.175, 0.105, 0.085), vec3(0.120, 0.014, 0.014), smoothstep(0.45, 0.66, g.b * 0.6 + f.r * 0.4)) * (0.6 + 0.6 * f.g); vec3 c = mix(vec3(0.010, 0.0012, 0.0020) * (0.6 + g.g), flesh * l * 1.5, body); c = mix(c, vec3(0.0010, 0.0002, 0.0003), min(0.985, h.y * 1.1)); c *= smoothstep(0.0, 0.10, in_) * 0.88 + 0.12;
      vec3 raw = mix(vec3(0.078, 0.006, 0.007), vec3(0.022, 0.003, 0.004), smoothstep(-0.004, -W, in_)) * (0.5 + 0.9 * f.r) * (0.75 + 0.5 * sin(p.x * 120.0 + 8.0 * g.r)); c = mix(c, raw, lip);
      // what holds it: they go one after another as it gives
      float sx = p.x * 6.3 + 0.35 * sin(p.x * 9.0) + p.y * (0.5 + 0.5 * sin(floor(p.x * 6.3) * 2.1)), id = floor(sx), sf = abs(fract(sx) - 0.5), pop = step(0.12 + 0.62 * fract(sin(id * 12.9 + 3.0) * 43.7), uTear), over = max(0.0, -in_), run = mix(1.0, step(in_, 0.05), pop); float th = (1.0 - smoothstep(0.022, 0.022 + fwidth(sx) * 1.4, sf + 0.02 * sin(p.y * 30.0 + id) * pop)) * step(over, 0.085) * run * step(abs(p.x), 0.86);
      c = mix(c, vec3(0.095, 0.005, 0.008) * (0.55 + 0.6 * sin((p.y + sf * 0.4) * 160.0) * 0.5 + 0.3), th);
      float crack = smoothstep(0.050, 0.0, abs(g.r - 0.5)) * smoothstep(-0.34, -0.03, in_) * (1.0 - gap) * uTear, dark = smoothstep(-0.55, 0.0, in_) * smoothstep(1.0, 0.75, length(vP)) * uTear;
      float a = max(max(gap, lip), th); c = mix(vec3(0.030, 0.002, 0.004) * crack, c, a); gl_FragColor = vec4(c, max(a, max(0.62 * dark * dark, 0.7 * crack)));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  return m;
}
