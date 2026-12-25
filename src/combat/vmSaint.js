// AUTODAFE "The Saint Who Would Not Burn": a carved saint chained along his stake. The stake is what you hold; he is what you fire. Everything about him is charcoal but the face.
//   his palms are folded round the mouth of the gun; the heat walks under his crust; the longer you fire, the lighter it gets, and then he raises his head and looks at you. He is calm. That is what is wrong;
//   afterwards the ash falls off him in flakes and he goes back to sleep. The reload: he opens his palms, lets the ash run out, breathes in, the fire comes up from his feet to his hands, and they close on it.
// The body: tools/skins/saint.py, on the nodes of the old rifle.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { grungeTexture } from './vmNoir.js';
import { NOISE } from './vmMoon.js'; import { BUMP } from './vmHigan.js'; import { FOG, EMBER } from './vmFurnace.js';
import { SKIN } from './vmTime.js'; import { loadCast, kind } from './vmCast.js';
import glb from '../assets/skins/saint.glb';

const V = (x, y, z) => new THREE.Vector3(x, y, z), { sin, cos, exp, PI, max, min } = Math, c01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), sm = (x) => x * x * (3 - 2 * x), seg = (k, a, b) => sm(c01((k - a) / (b - a)));
// ---- the numbers of saint.py
const NECK = V(-0.0020, 0.0700, -0.1130), WRIST = V(0.0092, 0.0480, -0.3620), EYE = V(0.0080, 0.0335, 0.0122), COAL = V(0, 0.0480, -0.3860);
const REST = [0.13, -0.10, 0.05], LOOKS = [-0.10, -0.40, -0.04];      // his head: asleep, and at you (x, y, z)

let KIT = null, wait = null;
export const loadSaint = () => (wait ??= loadCast(glb).then((K) => K && (KIT = build(K))).catch((e) => { console.warn('saint glb', e); wait = null; return null; }));
export const saintReady = () => !!KIT;
function build(K) {      // aK: 0 charcoal, 1 the head, 2 iron, 3 halo, 4 limewood gone brown (arms, hands, feet), 5 the coal.   aH: on the head 0 hair, 1 face, 2 the eyes; elsewhere how much of it the fire has had
  const how = (g, f) => { const P = g.attributes.position, H = new Float32Array(P.count); for (let i = 0; i < P.count; i++) H[i] = f(P.getX(i), P.getY(i), P.getZ(i)); g.setAttribute('aH', new THREE.BufferAttribute(H, 1)); return g; }, k = (n, v, f = () => 1) => how(kind(K[n], v), f);
  k('robe', 0); k('stake', 4, (x, y, z) => (y < -0.012 ? 0.42 : 0.62 + 0.3 * c01((-0.24 - z) / 0.08) + 0.16 * sin(z * 31))); k('iron', 2); k('trigger', 2); k('halo', 3); k('arms', 4, (x, y, z) => 0.30 + 0.60 * c01((-0.20 - z) / 0.16) + 0.25 * c01((z + 0.15) / 0.04)); k('feet', 4, (x, y) => 0.95 - 0.35 * c01((y - 0.05) / 0.02)); k('hand', 4.3, (x, y, z) => 0.44 + 0.60 * c01((-0.020 - z) / 0.035)); K.coal.translate(COAL.x, COAL.y, COAL.z); k('coal', 5); K.trigger.translate(0, -0.002, 0.002);
  const N = K.head.attributes.normal; let i = 0; k('head', 1, (x, y, z) => { const a = Math.abs(x), n = N.getZ(i++), front = 0.0560 - 0.020 * (a / 0.018) ** 1.7, e = Math.hypot(a - EYE.x, y - EYE.y, z - EYE.z); if (e < 0.00590 && z > EYE.z + 0.001) return 2; return y < front + 0.0005 && z > 0.0035 - 0.35 * max(0, 0.030 - y) && a < 0.0178 || y < 0.016 && a < 0.0125 && n > -0.3 ? 1 : 0; }); k('lids', 1, () => 3);
  const mirror = (g) => { const m = g.clone(); for (const n of ['position', 'normal']) { const a = m.attributes[n]; for (let j = 0; j < a.count; j++) a.setX(j, -a.getX(j)); } const I = m.index.array; for (let j = 0; j < I.length; j += 3) { const q = I[j]; I[j] = I[j + 1]; I[j + 1] = q; } return m; };
  return { body: mergeGeometries([K.robe, K.arms, K.feet, K.stake, K.iron, K.trigger, K.halo, K.coal]), head: K.head, lids: K.lids, left: K.hand, right: kind(mirror(K.hand), 4.4), ash: flakes(K.robe, K.arms) };
}
/** Flakes of ash, all of them one mesh: aS = where in its fall, how fast, how big, which it is; aO = what it comes off. The first of them come off him, the rest run out of his palms. */
const NA = 64, NB = 72;
function flakes(robe, arms) {
  let sd = 11; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, n = NA + NB, P = [], N = [], O = [], S = [], I = [], C = 5;
  for (let i = 0; i < n; i++) {
    const own = i < NA, G = R() < 0.72 ? robe : arms, A = G.attributes.position, Q = G.attributes.normal; let j = 0; do j = R() * A.count | 0; while (Q.getY(j) < -0.1); const o = own ? [A.getX(j), A.getY(j), A.getZ(j)] : [(R() - 0.5) * 0.020, 0.046 + (R() - 0.5) * 0.012, -0.402 + R() * 0.036], s = [R(), 0.6 + 0.6 * R(), own ? 0.0016 + 0.0036 * R() ** 2 : 0.0012 + 0.0032 * R() ** 2, own ? R() : 1 + R()], b = P.length / 3;
    for (let c = 0; c < C; c++) { const a = c / C * 6.283 + R(), r = 0.55 + 0.6 * R(); P.push(cos(a) * r, sin(a) * r, (R() - 0.5) * 0.5); N.push(0, 0, 1); O.push(...o); S.push(...s); } for (let c = 1; c < C - 1; c++) I.push(b, b + c, b + c + 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aO', new THREE.Float32BufferAttribute(O, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 4)); g.setIndex(I); return g;
}
/** Charcoal, drawn once: R the cracks between big plates, G between small ones, B a number for each big plate, A for each small one. Cells of a net, their sides pulled square as wood breaks when it burns. */
let CHAR = null;
function charTexture() {
  if (CHAR) return CHAR; const W = 512, D = new Uint8Array(W * W * 4), h = (x, y, s) => { const q = sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return q - Math.floor(q); };
  const cells = (n, s) => { const px = new Float32Array(n * n), py = px.slice(), id = px.slice(); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x; px[i] = 0.5 + 0.74 * (h(x, y, s) - 0.5) + (y % 2) * 0.42; py[i] = 0.5 + 0.56 * (h(x, y, s + 1) - 0.5); id[i] = h(x, y, s + 2); }
    return (u, v, o) => { u *= n; v *= n; const X = Math.floor(u), Y = Math.floor(v); let a = 9, b = 9, w = 0; for (let j = -1; j < 2; j++) for (let i = -2; i < 2; i++) { const cx = (X + i + n) % n, cy = (Y + j + n) % n, k = cy * n + cx, dx = Math.abs(X + i + px[k] - u), dy = Math.abs(Y + j + py[k] - v), d = 0.5 * max(dx, dy) + 0.5 * Math.hypot(dx, dy); if (d < a) { b = a; a = d; w = id[k]; } else if (d < b) b = d; } o[0] = b - a; o[1] = w; }; };
  const A = cells(12, 1), B = cells(30, 7), o = [0, 0], T = 2 * PI; for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { let u = x / W, v = y / W; const du = 0.012 * sin(T * (v * 3 + 0.3 * sin(T * u * 2))) + 0.006 * sin(T * (v * 9 + u * 2)), dv = 0.010 * sin(T * (u * 4 + 0.2 * sin(T * v))) + 0.005 * sin(T * (u * 11 - v * 3)); u = (u + du + 1) % 1; v = (v + dv + 1) % 1; const i = (y * W + x) * 4; A(u, v, o); D[i] = 255 * (1 - c01(o[0] / 0.26)) ** 1.5; D[i + 2] = 255 * o[1]; B(u, v, o); D[i + 1] = 255 * (1 - c01(o[0] / 0.32)) ** 1.5; D[i + 3] = 255 * o[1]; }
  const t = new THREE.DataTexture(D, W, W); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return (CHAR = t);
}

// ---- how he bears it --------------------------------------------------------------------------------------------------------------------
/** How he comes: carried upright as in a procession, two steps, then lowered over your arm. Low and to the right: the middle of the picture stays free. */
const step2 = (k, c) => exp(-(((k - c) / 0.045) ** 2)), CARRIED = { T: 1.35, soul: 0.62, beats: [[0.26, 1.0, 0.2], [0.46, 1.0, 0.2], [0.80, 1.3, 0.4]], f(k, o, t) { const u = 1 - seg(k, 0.50, 0.78), up = seg(k, 0, 0.22), s = step2(k, 0.26) - step2(k, 0.46); o.r.x += 0.52 * u - 0.07 * step2(k, 0.82); o.r.z += -0.10 * u + 0.05 * s; o.r.y -= 0.10 * u; o.p.x += 0.075 * u + 0.010 * s; o.p.y += -0.20 * (1 - up) - 0.055 * u - 0.012 * (step2(k, 0.26) + step2(k, 0.46)) - 0.012 * step2(k, 0.82); o.p.z += 0.02 * u; } };
function makeRig() {
  const U = { uHeat: { value: 0 }, uAsh: { value: 0 }, uPour: { value: 0 }, uCoal: { value: 0.6 }, uWave: { value: new THREE.Vector2(9, 0) }, uBreath: { value: 0 }, uDown: { value: V(0, -1, 0) }, uPale: { value: 0 } };
  const S = { heat: 0, last: 99, up: 0, lid: 0, pale: 0, ash: 0, kick: 0, open: 0, driven: -9, idle: 0, by: '', hx: REST[0], hy: REST[1], hz: REST[2], dead: 0 }, parts = new Set();
  function drive(dt, o) {
    const s = S, t = SKIN.time.value; dt = min(dt, 0.05); s.driven = t; const ago = o.shot ?? 99, rl = o.rl ?? -1; if (ago < s.last - 0.02 || ago < 0.03 && s.last > 0.06) { s.heat = min(1, s.heat + 0.085 * (1 - 0.5 * s.heat)); s.kick = 1; } s.last = ago; s.kick *= exp(-dt * 16); if (ago > 0.35) s.heat = max(0, s.heat - dt * 0.22);
    const look = o.look >= 0 ? seg(o.look, 0.16, 0.34) * (1 - seg(o.look, 0.78, 0.94)) : 0, br = 0.5 + 0.5 * sin(t * 1.15);
    // the reload
    let open = 0, pour = 0, coal = 1, wave = 9, wk = 0, inhale = 0, dead = 0; if (rl >= 0) { open = seg(rl, 0.09, 0.25) * (1 - seg(rl, 0.79, 0.90)); pour = seg(rl, 0.17, 0.24) * (1 - seg(rl, 0.42, 0.52)); dead = seg(rl, 0.06, 0.26) * (1 - seg(rl, 0.52, 0.80)); coal = 1 - seg(rl, 0.08, 0.24) + seg(rl, 0.70, 0.78) * (1 + 0.8 * (1 - seg(rl, 0.80, 0.98))); wave = 0.46 - 0.88 * c01((rl - 0.48) / 0.27) ** 1.25; wk = seg(rl, 0.46, 0.52) * (1 - seg(rl, 0.74, 0.86)); inhale = seg(rl, 0.44, 0.66) * (1 - seg(rl, 0.74, 0.92)); s.heat = max(0, s.heat - dt * 1.4 * seg(rl, 0.05, 0.2)); }
    if (o.wake >= 0) { const k = seg(o.wake, 0.15, 0.95); coal *= 0.15 + 0.85 * k; wave = 0.46 - 0.88 * k; wk = max(wk, 0.7 * (1 - seg(o.wake, 0.95, 1.4))); }
    s.dead = dead; s.ash = max(s.ash - dt * 0.42, 0); if (ago > 0.30 && ago < 0.45) s.ash = max(s.ash, s.pale); const ps = ago < 0.35 ? s.heat : s.pale; s.pale += (ps - s.pale) * (1 - exp(-dt * 4)); if (ago > 0.8) s.pale = max(0, s.pale - dt * 0.34); if (rl > 0.2) s.pale = max(0, s.pale - dt * 1.2);
    // he looks up. The eyes open after the head and close after it
    const wants = max(look, ago < 1.9 ? seg(s.heat, 0.30, 0.55) : 0, 0.55 * inhale); s.up += (wants - s.up) * (1 - exp(-dt * (wants > s.up ? 3.2 : 1.5))); const eyes = rl >= 0 ? 0 : max(look > 0.5 ? 1 : 0, ago < 3.2 && s.heat > 0.12 ? seg(s.up, 0.80, 0.90) : 0); s.lid += (eyes - s.lid) * (1 - exp(-dt * (eyes > s.lid ? 2.6 : 3.4)));
    const u = sm(c01(s.up)), bow = seg(rl, 0.10, 0.28) * (1 - seg(rl, 0.42, 0.6)) * (rl >= 0 ? 1 : 0); s.hx = REST[0] + (LOOKS[0] - REST[0]) * u + 0.010 * sin(t * 1.15) + 0.10 * bow - 0.10 * inhale - 0.012 * s.kick; s.hy = REST[1] + (LOOKS[1] - REST[1]) * u * (1 - 0.6 * inhale); s.hz = REST[2] + (LOOKS[2] - REST[2]) * u; if (S.by === 'hand') { s.hy -= 0.52 * look * u; s.hz -= 0.34 * look * u; s.hx -= 0.10 * look * u; }      // turned over in the hand, he turns to keep you in sight
    s.open += (open - s.open) * (rl >= 0 ? 1 : 1 - exp(-dt * 12)); U.uHeat.value = max(0, s.heat * (1 - dead)); U.uPale.value = s.pale; U.uAsh.value = s.ash; U.uPour.value = pour; U.uCoal.value = coal * (0.50 + 0.10 * br + 0.45 * s.heat + 0.40 * s.kick) + 0.12 * SKIN.kill.value; U.uWave.value.set(wave, wk); U.uBreath.value = 0.45 * br + 1.6 * inhale; const q = s.open;
    for (const p of parts) { p.head.rotation.set(s.hx, s.hy, s.hz); p.lids.rotation.x = -0.44 * s.lid; const a = 0.52 * q + 0.055 * s.kick + 0.010 * br, r = 0.95 * q, d = -0.16 * q; p.left.rotation.set(d, a, r); p.right.rotation.set(d, -a, -r); }
  }
  function idle(show) { const t = SKIN.time.value, dt = min(0.05, t - S.idle); if (!(dt > 0)) return; S.idle = t; if (t - S.driven < 0.3 && S.by === 'hand') return; S.by = 'air'; const T = t % 18; drive(dt, { shot: show ? (T > 5 && T < 8 ? (T - 5) % 0.1 : T >= 8 ? T - 8 : 99) : 99, look: show && T > 12.5 ? (T - 12.5) / 5.5 : -1 }); }
  return { U, S, parts, own: 'ashes', look: 5.2, draw: CARRIED, idle, drive(dt, o) { S.by = 'hand'; drive(dt, o); } };
}

// ---- what he is made of -----------------------------------------------------------------------------------------------------------------
function woodMaterial(env, U) {
  const m = new THREE.MeshPhysicalMaterial({ name: 'saintwood', vertexColors: true, roughness: 0.6, metalness: 0, envMap: env, envMapIntensity: 1.0, clearcoat: 0.08, clearcoatRoughness: 0.4 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aK, aH; uniform float uBreath; varying float vK, vH; varying vec3 vOb, vOn;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvOb = position; vOn = normal; vK = aK; vH = aH; if (aH > 2.5) { vH = 1.0; vOb += vec3(0.0, ${EYE.y.toFixed(4)}, ${EYE.z.toFixed(4)}); } if (aK < 0.5) { float q = (position.z + 0.050) / 0.045; transformed += vec3(normal.x, max(normal.y, 0.0), 0.0) * 0.0016 * uBreath * exp(-q * q) * smoothstep(0.030, 0.055, position.y); }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vK, vH; varying vec3 vOb, vOn; uniform float uHeat, uCoal, uPale; uniform vec2 uWave; uniform sampler2D uCh; ${NOISE}\n${FOG}\n${EMBER.replace('uniform float uFire;', '')}
      /** The crust, laid on from three sides; the plates are longer along the grain (z). */
      vec4 crust(vec3 p, vec3 n) { vec3 w = pow(abs(n), vec3(5.0)); w /= w.x + w.y + w.z; return texture2D(uCh, p.zy * vec2(7.0, 11.0)) * w.x + texture2D(uCh, p.zx * vec2(7.0, 11.0) + 0.37) * w.y + texture2D(uCh, p.yx * 11.0 + 0.71) * w.z; }`)
      .replace('#include <color_fragment>', '')
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      vec3 hGlow = vec3(0.0); float mBump = 0.0, hCoat = 0.2; { vec3 on = normalize(vOn); bool isHead = vK > 0.5 && vK < 1.5, isLimb = vK > 3.5 && vK < 4.5; vec3 gp = isHead ? vOb.xzy : vOb; vec3 gn = isHead ? on.xzy : on; vec3 g = tri(vOb * 7.0, on), h = tri(vOb * 31.0 + 0.3, on), b = tri(vOb * 2.6 + 0.6, on); float ao = vColor.r, dirt = vColor.g, ridge = vColor.b, r = 0.6, mt = 0.0, px = length(fwidth(vOb)), fine = 1.0 - smoothstep(0.00020, 0.00085, px); vec3 c = vec3(0.02);
        // the heat that walks: slow, one place at a time, never all of him
        float walk = fog2(vec3(vOb.x * 13.0, vOb.y * 13.0, vOb.z * 9.0 + uT * 0.16) + vec3(0.0, uT * 0.05, 0.0)), warm = smoothstep(0.52, 0.74, walk), wv = uWave.y * exp(-pow((vOb.z - uWave.x) / 0.050, 2.0)), hot = warm * 0.80 + uHeat * (0.42 + 0.60 * walk) + 1.45 * wv;
        float grain = tri(vec3(gp.xy * 42.0, gp.z * 5.0), gn).g;
        vec4 k = crust(gp, gn); float wd = fog2(vOb * 85.0), big = smoothstep(0.38 + 0.50 * wd, 1.02, k.r), small = smoothstep(0.50 + 0.35 * wd, 1.0, k.g) * mix(0.25, 1.0, fine), crack = max(big, 0.60 * small), pl = k.b;
        // charcoal: black that shines like slate where a plate lies to the light, ash along the crests
        vec3 coal = mix(vec3(0.0080, 0.0076, 0.0080), vec3(0.0235, 0.0220, 0.0220), pl * 0.65 + 0.35 * k.a); float coalR = 0.56 + 0.24 * k.a + 0.12 * h.g, ash = smoothstep(0.42, 0.80, 0.55 * ridge + 0.30 * h.r + 0.25 * g.g + 0.10 * smoothstep(0.3, 1.0, on.y)); coal = mix(coal, vec3(0.074, 0.069, 0.066), 0.80 * ash); coalR = mix(coalR, 0.92, 0.7 * ash);
        // under fire: the plates go grey, then pale at their edges, and it shows through them
        float pale = smoothstep(0.15, 0.95, uPale * (0.55 + 0.6 * walk + 0.4 * pl)); coal = mix(coal, vec3(0.098, 0.092, 0.088), 0.70 * pale * (0.4 + 0.6 * smoothstep(0.2, 0.75, k.g + 0.4 * ridge)) * (1.0 - big)); coalR = mix(coalR, 0.95, pale); coal *= 1.0 - 0.85 * crack;
        float burnt = 1.0;
        if (vK < 0.5) { float bare = smoothstep(0.56, 0.66, fog2(vOb * vec3(44.0, 44.0, 17.0) + 7.0) + 0.10 * (ridge - 0.4)); c = mix(coal, mix(vec3(0.040, 0.0205, 0.0125), vec3(0.098, 0.054, 0.032), 0.6 * grain + 0.4 * h.r) * (1.0 - 0.6 * big), bare); r = mix(coalR, 0.60, bare); mBump += 0.5 * grain * bare; burnt = 1.0 - 0.7 * bare; }
        else if (isHead) {   // the face: limewood, thin old paint on it, soot from below; it has not taken
          float face = smoothstep(0.35, 0.75, vH), eye = smoothstep(1.55, 1.80, vH); vec3 wood = mix(vec3(0.100, 0.057, 0.034), vec3(0.205, 0.130, 0.082), grain * 0.7 + 0.3 * h.r); float paint = smoothstep(0.42, 0.50, 0.58 * fog2(vOb * 62.0 + 4.0) + 0.42 * fog2(vOb * 210.0) + 0.10 * on.z - 0.25 * dirt - 0.03), craq = smoothstep(0.55, 0.98, texture2D(uCh, vOb.xy * 26.0).g) * fine; vec3 skin = mix(vec3(0.350, 0.258, 0.190), vec3(0.450, 0.350, 0.265), h.g) ; vec2 ck = (vec2(abs(vOb.x), vOb.y) - vec2(0.0112, 0.0225)) / vec2(0.0062, 0.0055); skin = mix(skin, vec3(0.265, 0.120, 0.085), 0.55 * exp(-dot(ck, ck))); vec2 lp = (vec2(vOb.x, vOb.y - 0.0165) / vec2(0.0072, 0.0027)); float lip = smoothstep(1.3, 0.7, dot(lp, lp)) * smoothstep(0.012, 0.016, vOb.z); skin = mix(skin, vec3(0.175, 0.060, 0.046), 0.75 * lip);
          vec3 f = mix(wood, skin * (1.0 - 0.45 * craq), 0.88 * paint); float soot = smoothstep(0.018, -0.006, vOb.y + 0.012 * (g.g - 0.5)) + smoothstep(0.40, 1.0, smoothstep(0.046, 0.058, vOb.y) + 0.5 * (g.b - 0.4)) * 0.75; soot = clamp(soot + 0.55 * smoothstep(0.55, 0.75, b.g + 0.3 * h.g), 0.0, 0.92); f = mix(f, vec3(0.018, 0.013, 0.011), soot);
          float brow = smoothstep(0.0019, 0.0009, abs(vOb.y - 0.0398 - 0.0012 * sin(abs(vOb.x) * 260.0))) * smoothstep(0.0022, 0.0045, abs(vOb.x)) * smoothstep(0.0150, 0.0125, abs(vOb.x)); f = mix(f, vec3(0.030, 0.018, 0.013), 0.55 * brow * paint);
          vec2 ey = vec2(abs(vOb.x) - ${EYE.x.toFixed(4)}, vOb.y - ${EYE.y.toFixed(4)} + 0.0003); float er = length(ey); vec3 ec = mix(vec3(0.300, 0.255, 0.205), vec3(0.120, 0.055, 0.040), smoothstep(0.0030, 0.0058, er) * 0.8); ec = mix(ec, mix(vec3(0.060, 0.038, 0.022), vec3(0.012, 0.008, 0.006), smoothstep(0.0021, 0.0025, er)), smoothstep(0.0027, 0.0024, er)); ec = mix(ec, vec3(0.002), smoothstep(0.0013, 0.0010, er)); ec *= 1.0 - 0.5 * craq;
          vec3 hair = mix(vec3(0.0120, 0.0085, 0.0070), vec3(0.052, 0.030, 0.018), 0.7 * ridge + 0.3 * grain); float gild = smoothstep(0.55, 0.80, 0.7 * ridge + 0.5 * g.r) * smoothstep(0.42, 0.6, b.r); hair = mix(hair, vec3(0.190, 0.105, 0.030), 0.7 * gild); hair = mix(hair, coal, smoothstep(0.012, -0.008, vOb.y));
          c = mix(hair, f, face); c = mix(c, ec, eye); r = mix(mix(0.60, 0.42, gild), 0.56 - 0.10 * paint + 0.3 * soot, face); r = mix(r, 0.16, eye); mt = 0.65 * gild * (1.0 - face); hCoat = mix(0.12, 0.9, eye); burnt = 0.0; mBump = mix(0.8 * grain, 0.35 * grain - 0.7 * craq * paint + 0.35 * paint, face) * (1.0 - eye); crack = 0.0;
          float deep = smoothstep(0.42, 0.16, ao) * smoothstep(0.006, 0.012, vOb.z) * smoothstep(-0.0010, -0.0030, vOb.x) * smoothstep(-0.0125, -0.0100, vOb.x) * (1.0 - eye); c *= 1.0 - 0.9 * deep; hGlow = ember(0.34 + 0.75 * uHeat + 0.55 * wv) * deep * 0.8; }
        else if (vK < 2.5) {   // iron: black from the forge, brown where the wet got at it, bright where it rubs
          float rust = smoothstep(0.46, 0.66, b.g * 0.5 + h.g * 0.45 + 0.2 * dirt), rub = smoothstep(0.55, 0.95, ridge) * smoothstep(0.35, 0.6, h.r); c = mix(vec3(0.021, 0.020, 0.021), vec3(0.052, 0.025, 0.0140), 0.8 * rust); c = mix(c, vec3(0.155, 0.142, 0.132), 0.7 * rub); r = mix(mix(0.50, 0.85, rust), 0.34, rub); mt = mix(0.75, 0.15, rust * (1.0 - rub)); mBump = 0.7 * fog(vOb * 900.0) * fine + 0.5 * rust * h.g; burnt = 0.0; crack = 0.0; hGlow = ember(0.45 * uHeat * walk * smoothstep(0.6, 0.2, ao)) * 0.5; }
        else if (vK < 3.5) {   // the halo: gesso and leaf over a board, most of it gone
          vec2 q = vOb.xy - vec2(0.0060, 0.0990); float rr = length(q), edge = smoothstep(0.0405, 0.0490, rr) + smoothstep(0.045, 0.004, vOb.y - 0.058) * 0.9, leaf = smoothstep(0.47, 0.60, 0.5 * g.r + 0.35 * h.g + 0.32 * ridge - 0.42 * edge + 0.24 - 0.3 * dirt) * step(0.0, on.z + 0.4), red = smoothstep(0.40, 0.50, 0.5 * g.r + 0.35 * h.g + 0.32 * ridge - 0.42 * edge + 0.16) * (1.0 - leaf); c = coal; c = mix(c, vec3(0.060, 0.022, 0.014), 0.8 * red); c = mix(c, mix(vec3(0.165, 0.092, 0.028), vec3(0.300, 0.185, 0.068), h.r), leaf); r = mix(coalR, 0.36 + 0.25 * h.g, leaf); mt = 0.85 * leaf; burnt = 1.0 - max(leaf, red); crack *= burnt; mBump = 0.5 * leaf + 0.3 * grain; float rimh = smoothstep(0.0445, 0.0490, rr + 0.004 * (walk - 0.5)); hGlow = ember((0.30 + 0.85 * uHeat + 0.3 * wv) * rimh * smoothstep(0.40, 0.66, walk)) * burnt * 0.9; }
        else if (isLimb) {   // his arms, hands, feet: brown wood, further out it is coal
          float had = clamp(vH + 0.75 * (fog2(vOb * 48.0) - 0.5) + 0.20 * (g.r - 0.5), 0.0, 1.2); burnt = smoothstep(0.42, 0.62, had); vec3 wood = mix(vec3(0.050, 0.027, 0.0170), vec3(0.128, 0.076, 0.046), 0.65 * grain + 0.35 * h.r); wood = mix(wood, vec3(0.022, 0.0130, 0.0095), smoothstep(0.24, 0.50, had)); c = mix(wood, coal, burnt); r = mix(0.56, coalR, burnt); crack *= burnt; mBump = 0.7 * grain * (1.0 - burnt); }
        else { c = vec3(0.010, 0.007, 0.006); r = 0.95; hGlow = ember(uCoal * (0.95 + 0.65 * fog(vOb * 520.0)) ) * (0.35 + 0.65 * smoothstep(0.35, 0.65, fog(vOb * 300.0 + uT * 0.4))); burnt = 0.0; crack = 0.0; }
        // light comes only out of the depth of a crack
        float seam = max(big * big, 0.55 * small * small * fine) * (vK > 2.5 && vK < 3.5 ? 0.4 : 1.0); hGlow += ember(1.25 * hot * (0.35 + 1.1 * fog2(vOb * 140.0 + 3.0))) * seam * burnt * (0.35 + 0.65 * smoothstep(0.25, 0.75, ao)); float sm_ = smoothstep(0.55, 0.95, pl + 0.55 * (walk - 0.5)); float rimg = 0.12 + 0.88 * smoothstep(0.02, 0.60, k.r) , mot = fog2(vOb * 190.0); if (vK > 2.5 && vK < 3.5) burnt *= 0.35; hGlow += ember(uHeat * (0.08 + 0.78 * sm_) * smoothstep(0.40, 0.70, walk) + wv * (0.40 + 0.55 * sm_)) * burnt * (1.0 - big) * rimg * (0.25 + 1.1 * mot) * 0.75;
        if (vK > 4.2 && isLimb) { float sd = vK > 4.35 ? -1.0 : 1.0; vec3 q = vOb - vec3(sd * 0.0092, 0.0, -0.0240); float nr = exp(-dot(q, q) / 0.00042); hGlow += ember(uCoal * 1.25) * nr * smoothstep(-0.25, 0.75, dot(on, -normalize(q * vec3(1.0, 1.0, 0.6)))) * (0.25 + 0.75 * ao) * (1.0 - 0.6 * crack); } hGlow += ember(0.9 * hot) * smoothstep(0.34, 0.08, ao) * burnt * 0.5;
        mBump += burnt * (vK < 0.5 ? 0.65 : 1.0) * (1.0 - 1.25 * crack + 0.45 * pl * (1.0 - crack) + 0.22 * h.g * fine); diffuseColor.rgb = c * (0.10 + 0.90 * ao * mix(1.0, 1.25 * ao + 0.1, vK < 0.5 ? 1.0 : 0.0)); roughnessFactor = clamp(r, 0.05, 1.0); metalnessFactor = mt; hCoat *= mix(1.0, 0.7, burnt); }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + BUMP('0.00042', '0.55')).replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= hCoat * 2.0;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += hGlow;');
  };
  m.customProgramCacheKey = () => 'saintwood1'; return m;
}
function ashMaterial(env, U) {
  const m = new THREE.MeshStandardMaterial({ name: 'saintash', roughness: 0.95, metalness: 0, envMap: env, envMapIntensity: 0.8, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 aO; attribute vec4 aS; uniform float uT, uAsh, uPour; uniform vec3 uDown; varying float vL, vS;
      vec3 turn(vec3 v, vec3 a, float w) { return v * cos(w) + cross(a, v) * sin(w) + a * dot(a, v) * (1.0 - cos(w)); }`)
      .replace('#include <beginnormal_vertex>', 'float own = step(aS.w, 1.0), life = fract(uT * mix(1.55, 0.62, own) * aS.y + aS.x), gate = mix(smoothstep(aS.w - 1.0, aS.w - 0.8, uPour * 1.2), smoothstep(aS.w, aS.w + 0.2, uAsh * 1.2), own); vec3 ax = normalize(vec3(sin(aS.x * 40.0), cos(aS.y * 50.0), sin(aS.w * 70.0) + 0.1)); float wa = aS.x * 6.0 + uT * (2.0 + 5.0 * aS.y); vec3 objectNormal = turn(vec3(0.0, 0.0, 1.0), ax, wa);')
      .replace('#include <begin_vertex>', `float z = aS.z * gate * smoothstep(0.0, 0.07, life) * (1.0 - smoothstep(0.72, 1.0, life)), t1 = life / aS.y; vec3 side = normalize(cross(uDown, vec3(0.31, 0.12, 0.94))), fwd = cross(side, uDown);
        vec3 transformed = aO + uDown * mix(0.060 * t1 + 0.26 * t1 * t1, 0.012 * t1 + 0.085 * t1 * t1, own) + side * (sin(t1 * 5.0 + aS.x * 20.0) * 0.010 * life * mix(0.5, 1.0, own) + (aS.y - 0.9) * 0.05 * life) + fwd * (cos(t1 * 4.0 + aS.w * 20.0) * 0.008 * life) + turn(position * z, ax, wa); vL = life; vS = aS.w;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vL, vS; ${EMBER.replace('uniform float uFire;', '')}`).replace('#include <color_fragment>', 'float q = fract(vS * 17.0); diffuseColor.rgb = mix(vec3(0.030, 0.027, 0.026), vec3(0.150, 0.138, 0.130), q * q);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += ember(1.05 * smoothstep(0.42, 0.0, vL)) * step(0.62, fract(vS * 31.0));');
  };
  m.customProgramCacheKey = () => 'saintash1'; return m;
}

const mats = new Map(), DN = V(0, -1, 0), MI = new THREE.Matrix4();
function matsOf(env) { let M = mats.get(env ?? 0); if (M) return M; const rig = makeRig(), U = { uGr: { value: grungeTexture() }, uCh: { value: charTexture() }, uT: SKIN.time, ...rig.U }; M = { rig, wood: woodMaterial(env, U), ash: ashMaterial(env, U) }; mats.set(env ?? 0, M); return M; }
/** Grows over one gun (the parent of the node `muzzle`). Returns what was added; userData.rig of the gun is what the hand drives. */
export function growSaint(gun, side, env) {
  const K = KIT, M = matsOf(env), out = [], put = (g, m, to = gun) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.userData.noSkin = o.userData.shell = true; to.add(o); out.push(o); return o; };
  const body = put(K.body, M.wood), head = put(K.head, M.wood), lids = put(K.lids, M.wood, head), left = put(K.left, M.wood), right = put(K.right, M.wood), ash = put(K.ash, M.ash); head.position.copy(NECK); lids.position.set(0, EYE.y, EYE.z); left.position.set(-WRIST.x, WRIST.y, WRIST.z); right.position.copy(WRIST); head.rotation.order = 'YXZ';
  body.onBeforeRender = () => M.rig.idle(M.rig.S.by !== 'hand'); ash.onBeforeRender = () => { MI.copy(ash.matrixWorld).invert(); M.rig.U.uDown.value.copy(DN).transformDirection(MI); };
  for (const p of M.rig.parts) if (!p.head.parent) M.rig.parts.delete(p); M.rig.parts.add({ head, lids, left, right }); gun.userData.rig = M.rig; return out;
}
