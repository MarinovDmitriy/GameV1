// "They Are Closer" writes. A cut does not flash and go: it leaves a stroke of a brush in the air, and the stroke is a hole.
//   the brush  - heavy where it is set down, thinner the faster it goes, dry at the end; drops of it fly on (small tears);
//   the depth  - behind every stroke lies the same place, with stars that have nearly gone out: it is found by the ray, not painted on (P in HOLE);
//   the cloth  - the world round it is stuff, and it is drawn in over the edge in folds (SKIRT, a copy of the screen: worldCopy.js);
//   the sign   - the strokes of one combo belong together, joined by a hair where the brush was not lifted. They wait ajar, and with the last blow the whole
//                sign stands open at once, and it is seen who is behind all of it;
//   the end    - it is laced up from both ends and held from inside: it gives by jerks (tug()), and only just.
// Strokes hang in the world, a little behind what was cut, so nobody who is still alive is hidden by them. Looks only; nothing is allocated while it writes.
import * as THREE from 'three';
import { WORLD, BEND, mayWarp, grabWorld } from '../worldCopy.js';
import { GFX } from '../../core/gfx.js';
import { EYES, FACES, faceUniforms, loadRift, riftReady, tug } from '../vmRift.js';

const V = () => new THREE.Vector3(), clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const N = 128, COLS = 5, ACROSS = [-1, -0.42, 0, 0.42, 1], DROPS = 14, NV = N * COLS + DROPS * 4;
/** seconds. A stroke alone: HOLD open, then SHUT; the sign: FLARE, SIGN open, then SHUTALL. */
export const INK = { hold: 0.75, shut: 1.10, sign: 0.62, shutAll: 1.35, scar: 0.30, together: 0.70, ajar: 0.50 };
const WIDTH = 0.140, BEHIND = 0.55;   // half of the widest stroke at a metre's distance; how far behind the cut it hangs

const VERT = `attribute vec3 aTan; attribute vec4 aD; attribute vec2 aE; uniform float uT, uReach, uNear, uFloor; uniform vec3 uShift; varying vec3 vW; varying vec4 vD; varying vec2 vX, vSide; varying float vPx, vM, vKind;
  void main() {   // aD: way along, half width, when it was cut, across -1..1; aE: along (drops), which drop (0: the stroke itself)
    vec4 mv = modelViewMatrix * vec4(position + uShift, 1.0); vec3 tv = mat3(modelViewMatrix) * aTan; vec2 tp = tv.xy * -mv.z + mv.xy * tv.z; float tl = length(tp); tp = tl > 1e-5 ? tp / tl : vec2(1.0, 0.0); vec2 sd = vec2(-tp.y, tp.x); float drop = step(0.5, aE.y);
    vM = aD.y * mix(uReach, 2.6, drop); vX = vec2(aD.w * vM, aE.x * aD.y * 4.2); mv.xy += sd * vX.x + tp * vX.y * drop; vSide = sd; vD = vec4(aD.xyz, 0.0); vKind = aE.y; vPx = projectionMatrix[1][1] * 0.5 / max(0.05, -mv.z); vW = cameraPosition + transpose(mat3(viewMatrix)) * mv.xyz;
    float dn = cameraPosition.y - vW.y, hi = cameraPosition.y - uFloor; mv.xyz *= min(uNear, dn > 0.01 && hi > 0.0 ? 0.97 * hi / dn : 1.0); gl_Position = projectionMatrix * mv; }   /* what would hang under the floor is drawn nearer along its own ray: the same place on the screen, and nothing is cut off */`;
// The shape. in_: metres inside the hole (dry fibres and all); env: the same without the fibres; both are asked for by the cloth and by the hole.
const SHAPE = `precision highp float; varying vec3 vW; varying vec4 vD; varying vec2 vX, vSide; varying float vPx, vM, vKind; uniform float uT, uOpen, uSeed, uS0, uS1, uLt, uLift, uPinch, uWide, uFade; uniform sampler2D uGr; ${BEND}
  float px; float env, in_, dry, opn, wide;
  void shape() { px = 1.0 / (vPx * uRes.y); float s = vD.x, p = max(vD.y, 1e-4), age = uT - vD.z, sg = vX.x < 0.0 ? -1.0 : 1.0; float pop = smoothstep(0.0, 0.10, age) * (1.0 + 0.22 * exp(-pow((age - 0.13) / 0.06, 2.0)));
    if (vKind > 0.5) { float n = texture2D(uGr, vec2(vKind * 0.137 + uSeed, atan(vX.y, vX.x) * 0.09)).r - 0.5; opn = clamp(uOpen, 0.0, 1.2) * pop; wide = p * opn; dry = 0.0; float tl = vX.y / p; env = in_ = p * (0.92 + 0.9 * n) * opn - length(vec2(vX.x * (1.0 + 0.55 * max(0.0, -tl)), vX.y * (tl > 0.0 ? 0.62 : 0.34))); return; }
    float a = (s - uS0) / (1.5 * uWide), q = clamp((uS1 - s) / uLt, 0.0, 1.0), entry = a < 0.0 ? 0.0 : sqrt(min(a, 1.0)) * (1.0 + 0.62 * exp(-pow((a - 1.0) / 0.75, 2.0)) * (1.0 + 0.45 * sg)), tail = mix(1.0, pow(q, 0.85), uLift), e = abs(2.0 * clamp((s - uS0) / max(0.1, uS1 - uS0), 0.0, 1.0) - 1.0);
    float n1 = texture2D(uGr, vec2(s * 0.16 + uSeed, 0.23 * sg + uSeed * 3.0)).r - 0.5; dry = clamp(uLift * smoothstep(0.92, 0.05, q) + 0.45 * n1, 0.0, 1.0) * step(0.0, a);
    float o = clamp(uOpen * 1.45 - 0.45 * e * e, 0.0, 1.25); o = mix(o, uOpen, step(0.999, uOpen)); opn = o * pop; float lace = mix(1.0, 0.30 + 0.70 * pow(abs(sin(3.14159 * s / (1.9 * uWide) + uSeed)), 0.6), uPinch);
    float b0 = p * (a < 0.0 ? 0.05 : max(0.02, entry * tail * (1.0 + 1.1 * n1))) * opn; wide = b0 * (0.4 + 0.6 * lace);
    #ifndef CLOTH   /* it lies under the hole and asks only how wide it is */
    if (abs(vX.x) > b0 * 1.6 + 0.02) discard; float n2 = textureLod(uGr, vec2((s - 1.8 * abs(vX.x)) * 0.55 / (4.0 * uWide) + uSeed * 2.0, 0.31 * sg), 1.0).g - 0.5;   /* the frayed hairs lie the way the brush went */ float w = b0 * (1.0 + (0.35 + 0.5 * dry) * n2) * lace; env = w - abs(vX.x); in_ = env;
    float y = vX.x / p; float f = textureLod(uGr, vec2(s * 0.030 + uSeed * 5.0, y * 0.20 + uSeed), 0.5).b * 0.62 + textureLod(uGr, vec2(s * 0.055, y * 0.48 + uSeed), 0.0).g * 0.38, th = mix(0.05, 0.585, dry); in_ = min(in_, (f - th) * p * 1.6);   /* the hairs of the brush part */
    #endif
  }`;
const SKIRT = `${SHAPE}
  void main() { shape(); float drop = step(0.5, vKind), out_ = max(0.0, drop > 0.5 ? -env : abs(vX.x) - wide), R = max(1e-3, drop > 0.5 ? 1.6 * vD.y : vM - wide); float u = clamp(out_ / R, 0.0, 1.0), amt = clamp(wide / max(vD.y, 1e-4), 0.0, 1.2); if (u >= 0.999 || amt < 0.004) discard; vec2 tg = vec2(vSide.y, -vSide.x), dr = vSide * (vX.x < 0.0 ? -1.0 : 1.0); if (vKind > 0.5) dr = normalize(vSide * vX.x + tg * vX.y + 1e-5);
    float k = 1.0 - u, f = 0.62 * R * pow(k, 1.6) * min(1.0, amt * 1.25), s1 = vKind > 0.5 ? atan(vX.y, vX.x) * 0.35 : vD.x;
    #ifdef FEW
    float fold = 0.5, slope = 0.0;
    #else
    float sx = s1 * 0.11 / max(0.25, uWide) + uSeed, sy = 0.17 + 0.02 * u + (vX.x < 0.0 ? 0.4 : 0.0), fold = textureLod(uGr, vec2(sx, sy), 2.0).r, slope = fold - textureLod(uGr, vec2(sx + 0.010, sy), 2.0).r; fold = mix(fold, 0.5, drop); slope *= 1.0 - drop;
    #endif
    float g = k * k * min(1.0, amt * 1.3); vec2 off = (dr * f * (0.80 + 0.40 * fold) + tg * (fold - 0.5) * R * 0.55 * g) * vPx; off *= min(1.0, 0.17 / max(1e-4, length(off))); float sh = clamp(1.0 + slope * 7.0 * g, 0.45, 1.5) * (1.0 - 0.62 * pow(k, 4.0) * min(1.0, amt * 1.5));
    float al = smoothstep(1.0, 0.70, u) * smoothstep(0.0, 0.10, amt) * uFade; if (uWarp > 0.5) gl_FragColor = vec4(worldAt(off) * sh * al, al); else gl_FragColor = vec4(vec3(0.0), 0.42 * pow(k, 5.0) * amt * uFade); }`;
const HOLE = `${SHAPE} ${FACES} uniform vec3 uO, uR, uU, uF; uniform vec4 uGuest, uGuest2; uniform float uGone;
  vec2 hh(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
  void main() { shape(); float al = smoothstep(-0.8 * px, 0.8 * px, in_), rim = smoothstep(2.6 * px, 0.4 * px, abs(in_)); float w0 = clamp((abs(vX.x) + env) / max(vD.y, 1e-4), 0.0, 1.0);
    // the thread it is laced up with
    float st = 0.95 * uWide, ph = fract(vD.x / st + uSeed) - 0.5, thr = vKind > 0.5 ? 0.0 : uPinch * smoothstep(1.5 * px, 0.4 * px, abs(ph * st + vX.x * 0.55) - 0.0035) * step(abs(vX.x), vD.y * 0.55 * w0 + 0.03) * smoothstep(0.02, 0.12, w0) * smoothstep(0.0, 0.3, vD.x - uS0);
    if (al < 0.004 && rim < 0.004 && thr < 0.004) discard;
    vec3 dir = normalize(vW - cameraPosition); float df = max(0.12, dot(dir, uF)), d0 = dot(cameraPosition - uO, uF); vec3 rel = cameraPosition - uO;
    #define P(Z) (vec2(dot(rel, uR), dot(rel, uU)) + vec2(dot(dir, uR), dot(dir, uU)) * ((Z) - d0) / df)
    vec2 p1 = P(9.0), p2 = P(30.0); float c1 = texture2D(uGr, p1 * 0.040 + uSeed * 0.0).r, c2 = texture2D(uGr, p1 * 0.115 + 0.3).g, c3 = texture2D(uGr, p2 * 0.021 + 0.6).b, cl = smoothstep(0.34, 0.66, c1 * 0.6 + c2 * 0.4);
    vec3 c = vec3(0.044, 0.038, 0.060) + vec3(0.270, 0.240, 0.350) * cl * (0.25 + 0.9 * c3) + vec3(0.260, 0.060, 0.055) * smoothstep(0.50, 0.70, c3 * 0.7 + c1 * 0.3) * (0.25 + 0.75 * c2);
    { vec2 q = p2 * 0.62, i = floor(q), h = hh(i); vec2 d = (fract(q) - 0.25 - 0.5 * h) / 0.62; float ap = 30.0 * px / max(0.5, distance(vW, cameraPosition)), r = length(d) / max(0.030 + 0.050 * h.y * h.x, ap * 0.75); c += vec3(0.72, 0.64, 0.60) * step(0.30, h.x) * smoothstep(1.0, 0.35, r) * (0.45 + 0.75 * h.y) * (0.55 + 0.45 * sin(uT * (0.8 + 3.0 * h.y) + h.x * 50.0));
    #ifndef FEW
      q = p1 * 5.2 + 7.0; i = floor(q); h = hh(i); d = (fract(q) - 0.25 - 0.5 * h) / 5.2; ap = 9.0 * px / max(0.5, distance(vW, cameraPosition)); r = length(d) / max(0.006, ap * 0.65); c += vec3(0.42, 0.36, 0.38) * step(0.55, h.y) * smoothstep(1.0, 0.3, r) * (0.3 + 0.7 * h.x);
    #endif
    }
    // whoever stands behind the whole sign
    if (uGuest.w > 0.004) { vec2 g = (P(uGuest.z) - uGuest.xy) / uGuest2.x; vec4 fc = litFace(vec2(g.x / 0.738, -g.y) + 0.5, uGuest2.y, uGuest2.z); c = mix(c, pow(max(fc.rgb, 0.0) * 0.70, vec3(0.4545)), fc.a * uGuest.w); }
    // the brink: the cloth goes over it and down
    float lip = min(0.30 * vD.y, 0.055), k = 1.0 - clamp(in_ / max(lip, 1e-4), 0.0, 1.0); vec2 dr = vSide * (vX.x < 0.0 ? -1.0 : 1.0); if (uWarp > 0.5) c = mix(c, worldAt(dr * (1.92 * vD.y - (1.0 - k) * lip * 5.0) * vPx) * 0.42, k * k * 0.85); else c *= 1.0 - 0.6 * k;
    float up = 0.5 + 0.5 * dr.y; c = mix(c, vec3(0.42, 0.37, 0.355), rim * (0.10 + 0.50 * up) * (0.45 + 0.55 * texture2D(uGr, vec2(vD.x * 0.7, uSeed)).g)); al = max(al * mix(0.97, 0.90, uGone), rim * 0.75);
    c = mix(c, vec3(0.30, 0.22, 0.19), thr * (1.0 - 0.3 * k)); al = max(al, thr * 0.9); al *= uFade; gl_FragColor = vec4(c * al, al); }`;

// While the sign stands open he leans on what is left of the world between its strokes: his face comes through it as through a sheet. Nothing is painted here, the world is only bent and creased.
const PRESS = `varying vec2 vP; ${BEND} ${FACES} uniform float uK, uWho, uSt;
  void main() { vec2 q = vP; float k = uSt - floor(uSt), row = floor(uSt), E = 0.0130; vec3 h = faceAt(q, uWho, row, k); vec2 d = vec2(faceAt(q + vec2(E, 0.0), uWho, row, k).r - h.r, faceAt(q + vec2(0.0, E), uWho, row, k).r - h.r) / E;
    float in_ = smoothstep(0.09, 0.27, h.r) * smoothstep(0.0, 0.10, min(min(q.x, 1.0 - q.x), min(q.y, 1.0 - q.y))), a = uK * in_; if (a < 0.004 || uWarp < 0.5) discard; vec3 N = normalize(vec3(-d.x / 0.738, d.y, 0.62)); float up = dot(N, vec3(-0.52, 0.62, 0.59)), sh = 0.16 + 1.22 * smoothstep(-0.45, 1.0, up);
    vec3 c = worldAt(-N.xy * 0.045 * uK - (q - 0.5) * vec2(1.0, -1.0) * 0.05 * uK) ; sh *= (1.0 - 0.88 * h.g) * (1.0 - 0.35 * h.b); a = smoothstep(0.0, 0.6, a); sh = mix(1.0, sh, a); c *= sh * 0.45 * a; c += a * 0.06 * pow(max(0.0, dot(N, vec3(-0.36, 0.42, 0.83))), 18.0); gl_FragColor = vec4(c, min(1.0, sh * (1.0 - 0.45 * a))); }`;

export function makeInk(scene, { prep = null, room = null, floor = null, rnd = Math.random } = {}) {
  const few = (GFX.texMax ?? 4096) < 1024, POOL = few ? 4 : 7, clock = { value: 0 }, pool = []; let ready = false, onSign = null, press = null, pt = 9, ground = 0, seen = -1;
  const X = new THREE.Matrix4(), T = V(), P = V(), D = V(), A = V(), B = V();
  function build() {
    if (ready || !riftReady() || typeof document === 'undefined') return ready; ready = true; const F = faceUniforms(), idx = [];
    for (let i = 0; i < N - 1; i++) for (let j = 0; j < COLS - 1; j++) { const a = i * COLS + j; idx.push(a, a + 1, a + COLS, a + 1, a + COLS + 1, a + COLS); } const RI = idx.length; for (let i = 0; i < DROPS; i++) { const a = N * COLS + i * 4; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const aE = new Float32Array(NV * 2); for (let i = 0; i < DROPS; i++) for (let j = 0; j < 4; j++) { const a = N * COLS + i * 4 + j; aE[a * 2] = j < 2 ? -1 : 1; aE[a * 2 + 1] = i + 1; } const E = new THREE.BufferAttribute(aE, 2), I = new THREE.BufferAttribute(new Uint16Array(idx), 1);
    for (let i = 0; i < POOL; i++) {
      const g = new THREE.BufferGeometry(), at = (n, k) => { const a = new THREE.BufferAttribute(new Float32Array(NV * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }; const pos = at('position', 3), tan = at('aTan', 3), d = at('aD', 4); g.setAttribute('aE', E); g.setIndex(I);
      for (let n = 0; n < N; n++) for (let j = 0; j < COLS; j++) d.array[(n * COLS + j) * 4 + 3] = ACROSS[j]; for (let n = 0; n < DROPS; n++) for (let j = 0; j < 4; j++) d.array[(N * COLS + n * 4 + j) * 4 + 3] = j % 2 ? 1 : -1;
      const U = { ...WORLD, ...F, uT: clock, uReach: { value: 3.1 }, uFloor: { value: -99 }, uShift: { value: V() }, uOpen: { value: 0 }, uSeed: { value: 0 }, uS0: { value: 0 }, uS1: { value: 1 }, uLt: { value: 1 }, uLift: { value: 0 }, uPinch: { value: 0 }, uWide: { value: 0.2 }, uFade: { value: 1 }, uGone: { value: 0 }, uO: { value: V() }, uR: { value: V() }, uU: { value: V() }, uF: { value: V() }, uGuest: { value: new THREE.Vector4() }, uGuest2: { value: new THREE.Vector4(4, 0, 1, 0) }, uGaze: { value: new THREE.Vector2() } };
      const mk = (name, frag, order) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ name, uniforms: { ...U, uNear: { value: order < 7 ? 0.92 : 0.95 }, uReach: { value: order > 6 ? 2.5 : few ? 2.5 : 3.1 } }, defines: { ...(few ? { FEW: 1 } : {}), ...(order < 7 ? { CLOTH: 1 } : {}) }, vertexShader: VERT, fragmentShader: frag, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); m.frustumCulled = false; m.visible = false; m.renderOrder = order; scene.add(m); prep?.(m); return m; };
      const cloth = mk('inkcloth', SKIRT, 6), hole = mk('inkhole', HOLE, 7); cloth.onBeforeRender = (r) => { grabWorld(r); };
      pool.push({ g, U, pos, tan, d, RI, cloth, hole, on: false, n: 0, s: 0, step: 0.05, open: 0, from: 1, state: '', t: 0, group: 0, eye: V(), pr: 0, lifted: 0, wide: 0.2, room: 99 });
    }
    if (!few) { press = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ name: 'inkpress', uniforms: { ...WORLD, ...F, uK: { value: 0 }, uWho: { value: 0 }, uSt: { value: 1 }, uGaze: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 vP; void main() { vP = vec2(uv.x, 1.0 - uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform sampler2D uGr; ${PRESS}`, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })); press.frustumCulled = false; press.visible = false; press.renderOrder = 6.5; press.onBeforeRender = (r) => { grabWorld(r); }; scene.add(press); prep?.(press); }
    return true;
  }
  const show = (k, on) => { k.on = on; k.cloth.visible = k.hole.visible = on; };
  const put = (k, i, p, pr, birth) => { const { pos, d } = k; for (let j = 0; j < COLS; j++) { const a = i * COLS + j; pos.array[a * 3] = p.x; pos.array[a * 3 + 1] = p.y; pos.array[a * 3 + 2] = p.z; d.array[a * 4] = k.s; d.array[a * 4 + 1] = pr; d.array[a * 4 + 2] = birth; } };
  const at = (k, i, o) => o.fromArray(k.pos.array, clamp(i, 0, k.n - 1) * COLS * 3);
  const bend = (k, i) => { at(k, i + 1, A).sub(at(k, i - 1, B)); if (A.lengthSq() < 1e-10) A.set(1, 0, 0); A.normalize(); for (let j = 0; j < COLS; j++) { const a = (i * COLS + j) * 3; k.tan.array[a] = A.x; k.tan.array[a + 1] = A.y; k.tan.array[a + 2] = A.z; } };
  const dirty = (k) => { k.pos.needsUpdate = k.tan.needsUpdate = k.d.needsUpdate = true; k.g.setDrawRange(0, Math.max(0, k.n - 1) * (COLS - 1) * 6); };
  let cur = null, act = null, group = 0, last = -9, sign = null, fresh = true, px = 0, wasT = -9; const was = V();   // cur: the stroke being written
  /** Two marks become one: a long way is only marked further apart. */
  function thin(k) { const m = k.n >> 1; for (let i = 0; i < m; i++) { k.pos.array.copyWithin(i * COLS * 3, i * 2 * COLS * 3, (i * 2 + 1) * COLS * 3); k.d.array.copyWithin(i * COLS * 4, i * 2 * COLS * 4, (i * 2 + 1) * COLS * 4); } k.n = m; k.step *= 2; k.s = k.d.array[(m - 1) * COLS * 4]; for (let i = 0; i < m; i++) bend(k, i); }
  function start(a, eye) {
    const together = !fresh && clock.value - last < INK.together && sign && !sign.done; if (!together) { group++; for (const k of pool) if (k.on && k.group !== group) k.haste = 1.6; sign = { id: group, done: false, n: 0 }; }
    let k = pool.find((q) => !q.on); if (!k) { k = pool[0]; for (const q of pool) if (q.group < k.group || (q.group === k.group && q.born < k.born)) k = q; }
    k.on = true; k.born = clock.value; k.group = group; k.n = 0; k.s = 0; k.step = 0.045; k.open = 1; k.state = 'draw'; k.t = 0; k.haste = 1; k.lifted = 0; k.act = a; k.hair = together && sign.n > 0; k.set = false; k.wide = 0.05; k.fin = false; sign.n++; k.room = 99; k.pr = 0;
    const U = k.U; U.uSeed.value = rnd() * 7; U.uOpen.value = 1; U.uLift.value = U.uPinch.value = U.uGone.value = 0; U.uFade.value = 1; U.uS0.value = 0; U.uGuest.value.set(0, 0, 0, 0); U.uFloor.value = floor?.() ?? -99; U.uShift.value.set(0, 0, 0); k.eye.copy(eye.p); D.set(0, 0, -1).applyQuaternion(eye.q); D.y *= 0.4; D.normalize(); U.uF.value.copy(D); U.uR.value.set(-D.z, 0, D.x).normalize(); U.uU.value.crossVectors(U.uR.value, D); U.uO.value.copy(eye.p).addScaledVector(D, 4);
    k.view = (k.view ??= V()).copy(D); if (room) { const h = Math.hypot(D.x, D.z) || 1; k.room = room(eye.p, D.x / h, D.z / h, 9); } fresh = false; return k;
  }
  /** One mark of the edge, 240 a second (flying.js). u: the point, v: further in, both in the world; t: second of the order. */
  function mark(u, v, a, t, eye) {
    P.lerpVectors(u, v, 0.22); const speed = P.distanceTo(was) * 240; was.copy(P);
    const T1 = a?.T?.[0] ?? 9, T2 = a?.T?.[1] ?? 0, on = a && a.T && !a.hold && a.name !== 'summon' && t < T2 + 0.07; if (!on) { if (cur) lift(); return; } if (cur && cur.act !== a) lift(); const down = t >= T1 * 0.92;
    if (!cur) { if (!down && !(clock.value - last < 0.42 && sign && !sign.done)) return; if (a === act) return; act = a; cur = start(a, eye); px = -1; } const k = cur;
    D.subVectors(P, eye.p); const far = Math.max(0.01, D.length()); D.divideScalar(far); let m = far + BEHIND; if (!a.course) { const c = Math.max(0.2, D.dot(k.view)); m = Math.min(m, Math.max(1.2, (k.room - 0.22) / c)); } if (floor && D.y < -0.02) { if (seen !== clock.value) { seen = clock.value; ground = floor(); } m = Math.min(m, Math.max(0.9, (eye.p.y - ground - 0.05) / -D.y)); } P.copy(eye.p).addScaledVector(D, m);
    const slow = 1 / (1 + (speed / (9 * far)) ** 2), want = down ? WIDTH * clamp(far, 1.4, 8) * (0.50 + 0.55 * slow) * smooth((far - 0.8) / 1.0) * (1 - smooth((t - T2) / 0.07) * 0.7) : 0.006 * far; if (px < 0 || (down && !k.set)) px = want; px += (want - px) * (down ? 0.07 : 0.3);
    if (down && !k.set) { k.set = true; k.U.uS0.value = k.s; k.wide = WIDTH * clamp(far, 1.4, 8); } const pr = (down ? Math.max(px, 0.25 * want) : px) * Math.min(1, m / (far + BEHIND));   // drawn nearer, it is drawn smaller: the same on the screen
    if (k.n) { at(k, k.n - 1, T); } if (!k.n) { put(k, 0, P, pr, clock.value); k.n = 1; put(k, 1, P, pr, clock.value); k.n = 2; k.anchor = (k.anchor ??= V()).copy(P); return; }
    const L = k.anchor.distanceTo(P); k.s = k.d.array[(k.n - 2) * COLS * 4] + L; put(k, k.n - 1, P, pr, clock.value); if (L >= k.step) { k.anchor.copy(P); if (k.n >= N) thin(k); put(k, k.n, P, pr, clock.value); k.n++; bend(k, k.n - 3 < 0 ? 0 : k.n - 3); } if (k.n > 1) { bend(k, k.n - 2); bend(k, k.n - 1); } k.moved = true;
  }
  function lift() {   // the brush leaves the air: what was still wet on it flies on
    const k = cur; cur = null; if (!k) return; last = clock.value; const len = k.s - k.U.uS0.value; if (!k.set || k.n < 7 || len < 0.7) { show(k, false); sign.n--; return; }
    k.state = 'wait'; k.t = 0; k.lifted = clock.value; k.fin = !!k.act?.fin; k.U.uLt.value = Math.min(len * 0.55, 14 * k.wide); let q = 0;
    for (let i = 0; i < DROPS; i++) { const end = i < 9, f = end ? 1 - 0.30 * rnd() ** 2 : 0.05 + 0.3 * rnd(), j = Math.min(k.n - 2, Math.floor(f * (k.n - 1))); at(k, j + 1, A).sub(at(k, j, B)).normalize(); T.copy(A); D.copy(B).sub(k.U.uO.value).addScaledVector(k.view, 4).normalize(); A.crossVectors(T, D).normalize(); const w = k.wide, along = end ? w * (0.4 + 5.5 * rnd() ** 1.5) : w * (rnd() - 0.6) * 2, side = w * (end ? 1.3 + 0.10 * along / w : 2.4) * (rnd() - 0.5) * 2, sz = w * (0.05 + 0.17 * rnd() ** 2.5); B.addScaledVector(T, along).addScaledVector(A, side); if (floor) B.y = Math.max(B.y, floor() + 0.05); T.addScaledVector(A, 0.5 * (rnd() - 0.5)).normalize();
      for (let c = 0; c < 4; c++) { const a = N * COLS + q * 4 + c; k.pos.array.set([B.x, B.y, B.z], a * 3); k.tan.array.set([T.x, T.y, T.z], a * 3); k.d.array[a * 4] = 0; k.d.array[a * 4 + 1] = sz; k.d.array[a * 4 + 2] = clock.value + 0.02 + 0.05 * rnd() + 0.012 * along / w; } q++; }
    for (let i = k.n; i < N; i++) { k.d.array[i * COLS * 4 + 1] = 0; } for (let i = k.n; i < N; i++) for (let j = 0; j < COLS; j++) { const a = i * COLS + j, b = (k.n - 1) * COLS + j; k.pos.array.copyWithin(a * 3, b * 3, b * 3 + 3); k.d.array[a * 4] = k.s; k.d.array[a * 4 + 1] = 0; }   // what was not written lies folded in the last point, so stroke and drops are one draw
    dirty(k); k.g.setDrawRange(0, Infinity);
    if (k.fin && sign && !sign.done) { sign.done = true; sign.t = 0; stand(k); onSign?.(sign.n); }
  }
  /** The whole sign, and who is behind it: one head as large as all the strokes together, seen through every one of them. */
  function stand(k) {
    const U0 = k.U; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const inn = (q) => q.on && q.group === k.group && q.set; const who = [1, 2, 4][Math.floor(rnd() * 3)];
    for (const q of pool) if (inn(q)) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < q.n; i += 4) { at(q, i, A).sub(U0.uO.value); const x = clamp(A.dot(U0.uR.value), -5, 5), y = clamp(A.dot(U0.uU.value), -4, 4); a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); } q.cx = (a + b) / 2; q.cy = (c + d) / 2; x0 = Math.min(x0, a); x1 = Math.max(x1, b); y0 = Math.min(y0, c); y1 = Math.max(y1, d); }
    const cx = clamp((x0 + x1) / 2, -1.6, 1.6), cy = clamp((y0 + y1) / 2, -0.6, 0.9), size = clamp(Math.max(x1 - x0, y1 - y0) * 1.2, 5.6, 6.8); sign.who = who;
    // they are drawn together: strokes that were cut apart become one character
    for (const q of pool) if (inn(q)) { (q.pull ??= V()).copy(U0.uR.value).multiplyScalar((cx - q.cx) * 0.62).addScaledVector(U0.uU.value, (cy - q.cy) * 0.45); }
    // one of his eyes is where the ink is widest, near the middle
    let best = -1; for (const q of pool) if (inn(q)) for (let i = 4; i < q.n - 4; i += 3) { at(q, i, A).add(q.pull); B.copy(A).sub(U0.uO.value); const x = B.dot(U0.uR.value) - cx, y = B.dot(U0.uU.value) - cy - 0.3, w = q.d.array[i * COLS * 4 + 1] / q.wide * Math.exp(-(x * x + y * y) / 1.6); if (w > best) { best = w; T.copy(A); } }
    const Z = 2.4, eyes = EYES.filter((e) => e[0] === who), e = eyes[Math.floor(rnd() * eyes.length)]; T.sub(k.eye); const f = T.dot(U0.uF.value) || 1; B.copy(k.eye).sub(U0.uO.value); T.multiplyScalar((Z - B.dot(U0.uF.value)) / f).add(B); const gx = clamp(T.dot(U0.uR.value) - (e[1] - 0.5) * 0.738 * size, cx - 0.9, cx + 0.9), gy = clamp(T.dot(U0.uU.value) + (e[2] - 0.5) * size, cy - 0.5, cy + 0.5);
    for (const q of pool) if (inn(q)) { q.state = 'sign'; q.t = 0; q.from = q.open; const U = q.U; for (const n of ['uO', 'uR', 'uU', 'uF']) U[n].value.copy(U0[n].value); U.uGuest.value.set(gx, gy, Z, 0); U.uGuest2.value.set(size, who, 1, 0); }
    if (press) { const u = press.material.uniforms; P.copy(U0.uO.value).addScaledVector(U0.uF.value, Z).addScaledVector(U0.uR.value, gx).addScaledVector(U0.uU.value, gy).sub(k.eye); const l = P.length(), free = room ? room(k.eye, U0.uF.value.x, U0.uF.value.z, 12) - 0.35 : 12, m = clamp(free / l, 0.25, 1); press.position.copy(k.eye).addScaledVector(P, m); X.makeBasis(U0.uR.value, U0.uU.value, T.crossVectors(U0.uR.value, U0.uU.value)); press.quaternion.setFromRotationMatrix(X); press.scale.set(size * 0.738 * m, size * m, 1); u.uWho.value = who; pt = 0; }
  }
  function update(dt) {
    if (!ready) return; clock.value += dt; const now = clock.value; if (cur && now - cur.born > 4) lift(); if (cur?.moved) { cur.moved = false; dirty(cur); cur.U.uS1.value = cur.s; cur.U.uWide.value = cur.wide; }
    if (!cur && sign && !sign.done && now - last > INK.together) { sign.done = true; for (const k of pool) if (k.on && k.group === sign.id && k.state === 'wait') { k.state = 'shut'; k.t = 0; k.from = k.open; } }
    for (const k of pool) { if (!k.on) continue; k.t += dt * (k.state === 'draw' ? 1 : k.haste); const U = k.U; if (!k.cloth.visible && k.n > 3) show(k, true); if (k.lifted) U.uLift.value = smooth((now - k.lifted) / 0.12);
      if (k.state === 'wait') { const alone = k.group === sign?.id && sign.n < 2 && !cur; k.open = k.t < 0.16 ? 1 : damp(k.open, alone ? 0.86 : INK.ajar + 0.03 * Math.sin(now * 11 + k.born * 9), 5, dt); if (sign?.id !== k.group) { k.state = 'shut'; k.t = 0; k.from = k.open; } }
      else if (k.state === 'sign') { const f = smooth(k.t / 0.09); k.open = k.from + (1.16 - k.from) * f - 0.14 * smooth((k.t - 0.10) / 0.25) + 0.012 * Math.sin(now * 37) * smooth((k.t - 0.3) / 0.2); U.uShift.value.copy(k.pull).multiplyScalar(smooth(k.t / 0.11) + 0.10 * Math.sin(Math.PI * clamp((k.t - 0.11) / 0.16))); U.uGuest.value.w = 0.92 * smooth((k.t - 0.04) / 0.16); U.uGuest2.value.z = 1 + 1.9 * smooth((k.t - 0.24) / 0.16); U.uGuest2.value.x *= 1 + 0.10 * dt; U.uGaze.value.set(0.12 * Math.sin(now * 23), 0.10 * Math.sin(now * 17)); if (k.t > INK.sign) { k.state = 'shut'; k.all = true; k.t = 0; k.from = k.open; } }
      else if (k.state === 'shut') { const L = k.all ? INK.shutAll : INK.shut, u = clamp(k.t / L); k.open = k.from * tug(u, k.all ? 5 : 4); U.uPinch.value = smooth(u / 0.16) * (1 - smooth((u - 0.94) / 0.06)); U.uGuest.value.w *= u > 0.5 ? Math.exp(-7 * dt) : 1; U.uGuest2.value.z = Math.max(1, U.uGuest2.value.z); if (u >= 1) { k.state = 'scar'; k.t = 0; k.all = false; } }
      else if (k.state === 'scar') { k.open = 0.045; U.uFade.value = 1 - smooth(k.t / INK.scar); U.uPinch.value = 0; if (k.t > INK.scar) show(k, false); }
      U.uOpen.value = k.open; U.uS1.value = k.s; }
    if (press) { pt += dt; const u = press.material.uniforms, k = smooth((pt - 0.05) / 0.22) * (pt < INK.sign ? 1 : tug(clamp((pt - INK.sign) / 0.55), 2)); press.visible = pt < INK.sign + 0.55 && k > 0.01; u.uK.value = k * (1 + 0.05 * Math.sin(now * 31)); u.uSt.value = 1 + 1.9 * smooth((pt - 0.22) / 0.20); }
  }
  return {
    pool, mark, update, build, lift, get on() { return ready && mayWarp(); }, get busy() { return pool.some((k) => k.on); }, clock, get sign() { return sign; },
    /** Gets the faces and the shaders ahead of the first cut. */ wake() { loadRift().then((K) => K && build()); },
    /** fn(strokes): the whole sign has just been thrown open. */ onSign(fn) { onSign = fn; },
    reset() { cur = act = sign = null; last = -9; fresh = true; for (const k of pool) show(k, false); pt = 9; if (press) press.visible = false; },
  };
}
