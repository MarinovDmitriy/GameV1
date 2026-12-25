// DOOMSDAY "The Furnace Was a Womb": a cast iron stove on its side. Its ribs are iron, what is between them is skin, scorched and lit from behind, and behind it somebody lies curled up.
//   he breathes, turns over, sleeps badly; a shot is his back thrown against the skin; several shots, and a hand comes to feel the way out;
//   the reload opens the door: dark, nobody. Then something stirs up in the neck, crawls back, and the fire with it.
// The body: tools/skins/furnace.py, on the nodes of the old launcher. The skin moves on the graphics card: three shapes of it are baked (breath, back, hand) and mixed here.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { grungeTexture } from './vmNoir.js';
import { NOISE } from './vmMoon.js'; import { BUMP } from './vmHigan.js';
import { SKIN } from './vmTime.js'; import { loadCast, kind } from './vmCast.js';
import glb from '../assets/skins/furnace.glb';

const V = (x, y, z) => new THREE.Vector3(x, y, z), { sin, cos, exp, PI, max, min } = Math, c01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), sm = (x) => x * x * (3 - 2 * x), seg = (k, a, b) => sm(c01((k - a) / (b - a)));
// ---- the numbers of furnace.py
const _Z = [-0.420, -0.300, -0.262, -0.225, -0.175, -0.115, -0.055, 0.005, 0.050, 0.082, 0.112, 0.130], _R = [0.024, 0.0245, 0.0275, 0.0335, 0.0425, 0.0510, 0.0570, 0.0595, 0.0570, 0.0505, 0.0400, 0.0340], _A = [0.057, 0.057, 0.0585, 0.061, 0.064, 0.067, 0.0695, 0.0710, 0.0710, 0.0700, 0.0685, 0.0680];
const tab = (T, z) => { for (let i = 1; i < _Z.length; i++) if (z <= _Z[i]) return T[i - 1] + (T[i] - T[i - 1]) * c01((z - _Z[i - 1]) / (_Z[i] - _Z[i - 1])); return T[T.length - 1]; };
const RAD = PI / 180, BACK = 143 * RAD, HIMZ = 0.016, OUT = 0.0285, SHOVE = 0.0262, HAT = [150 * RAD, 0.0760], HTILT = 0.35, HOUT = 0.0062, S = 0.0250, HINGE = V(0.0480, 0, 0), RC = V(0, 0.0685, 0.1120), TILT = 0.16, DX = -0.0480;
const handFrame = (() => { const [t, z] = HAT, r = tab(_R, z), sl = (tab(_R, z + 0.004) - tab(_R, z - 0.004)) / 0.008, c = V(cos(t) * r, tab(_A, z) + sin(t) * r, z), n = V(cos(t), sin(t), -sl).normalize(), f = V(0, 0, 1).addScaledVector(n, -n.z).normalize(), s = n.clone().cross(f), F = f.clone().multiplyScalar(cos(HTILT)).addScaledVector(s, sin(HTILT)), W = s.multiplyScalar(cos(HTILT)).addScaledVector(f, -sin(HTILT)); return { c: c.addScaledVector(n, HOUT), n, f: F, s: W }; })();

let KIT = null, wait = null;
export const loadFurnace = () => (wait ??= loadCast(glb).then((K) => K && (KIT = build(K))).catch((e) => { console.warn('furnace glb', e); wait = null; return null; }));
export const furnaceReady = () => !!KIT;
function build(K) {
  for (const n in K) { if (n === 'skin') continue; const g = kind(K[n], n === 'grip' ? 1 : n === 'cord' ? 2 : 0), P = g.attributes.position, H = new Float32Array(P.count);   // aH: how near the fire this piece of iron is
    if (n === 'cage' || n === 'ring' || n === 'neck' || n === 'under') for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), s = Math.hypot(x, y - tab(_A, z)) - tab(_R, z); H[i] = z < -0.225 ? (s < -0.0015 ? 0.30 + 0.62 * c01((z + 0.405) / 0.10) : 0) : c01((0.0044 - s) / 0.0060); if (n === 'under') H[i] = max(H[i] * 0.4, c01((0.0172 - Math.abs(x)) / 0.003) * c01((0.040 - Math.abs(z + 0.121)) / 0.004) * c01((0.0105 - Math.abs(y + 0.002)) / 0.002)); if (n === 'cage' && z > -0.225 && s < 0.011) { const N = g.attributes.normal, d = -(N.getX(i) * x + N.getY(i) * (y - tab(_A, z))) / Math.hypot(x, y - tab(_A, z)); H[i] = max(H[i], c01((d - 0.35) / 0.4)); } if (n === 'ring') H[i] *= 0.55; }
    if (n === 'door' || n === 'wheel') for (let i = 0; i < P.count; i++) { const r = Math.hypot(P.getX(i) - (n === 'door' ? DX : 0), P.getY(i)); H[i] = n === 'door' ? 0.62 * c01((0.0325 - r) / 0.003) * c01((-0.0030 - P.getZ(i)) / 0.0015) + 0.4 * c01((0.0195 - r) / 0.002) * c01((0.0040 - P.getZ(i)) / 0.0022) : 0.75 * c01((0.0195 - r) / 0.002) * c01((-0.0002 - P.getZ(i)) / 0.0022); }
    g.setAttribute('aH', new THREE.BufferAttribute(H, 1)); }
  return { body: mergeGeometries([K.cage, K.ring, K.neck, K.under, K.grip, K.cord]), door: K.door, wheel: K.wheel, latch: K.latch, trigger: K.trigger, him: K.him, hand: K.hand, skin: K.skin };
}

// ---- how he lives ----------------------------------------------------------------------------------------------------------------------
function makeRig() {
  const U = { uFire: { value: 0.6 }, uPose: { value: new THREE.Vector4(0, 0, 0, 1) }, uPress: { value: new THREE.Vector3() }, uHandK: { value: 0 } }, S0 = { r: 0, last: 99, th: -1.2, thv: 0, want: -1.2, turnT: 3, back: 0, away: 0, hand: 0, fire: 0.6, here: 1, door: 0, latch: 0, wheel: 0, driven: -9, idle: 0, by: '', awake: 1, kick: 0 }, parts = new Set();
  function drive(dt, o) {
    const s = S0, t = SKIN.time.value; dt = min(dt, 0.05); s.driven = t; const ago = o.shot ?? 99; if (ago < s.last - 0.02 || (ago < 0.03 && s.last > 0.2)) { s.r = min(1, s.r + 0.30); s.kick = 1; } s.last = ago; s.r = max(0, s.r - dt * (ago < 2.2 ? 0.02 : 0.16)); const rl = o.rl ?? -1, look = o.look >= 0 ? seg(o.look, 0.10, 0.30) * (1 - seg(o.look, 0.80, 0.95)) : 0;
    // the reload: he is gone with the last of the fire; what comes back comes from the neck
    let here = 1, coal = 1, door = 0, latch = 0; if (rl >= 0) { here = 1 - seg(rl, 0.02, 0.15) + seg(rl, 0.52, 0.80); coal = 1 - 0.985 * seg(rl, 0.04, 0.26) + 0.12 * seg(rl, 0.46, 0.54) * (1 - 0.6 * seg(rl, 0.55, 0.58)) + 0.985 * seg(rl, 0.58, 0.84); latch = seg(rl, 0.06, 0.12) * (1 - 1.12 * seg(rl, 0.20, 0.30) + 0.12 * seg(rl, 0.30, 0.36)) + 0.9 * seg(rl, 0.775, 0.80) * (1 - seg(rl, 0.835, 0.87)); door = seg(rl, 0.12, 0.25) * (1 - c01((rl - 0.775) / 0.055) ** 2); }
    if (o.wake >= 0) { const k = seg(o.wake, 0.10, 0.85); here = min(here, 0.35 + 0.65 * k); coal *= 0.25 + 0.75 * k; }
    // the back
    const hit = ago < 0.05 ? sm(ago / 0.05) : exp(-max(0, ago - 0.11) * 6.5), lean = s.r * 0.42 * seg(ago, 0.50, 0.92) * (1 - seg(ago, 2.4, 4.5)), brace = max(hit, lean * (0.8 + 0.2 * sin(t * 9)), look * 0), want = brace * here; s.back += (want - s.back) * (1 - exp(-dt * (want > s.back ? 60 : 9))); const away = ago > 0.10 && ago < 6 ? seg(ago, 0.12, 0.34) * (1 - seg(ago, 0.45, 1.25 - 0.45 * s.r)) : 0; s.away += (away - s.away) * (1 - exp(-dt * 14));
    // he turns over: a while on one side, then on the other; under fire his back is always where the skin is
    s.turnT -= dt * (1 + 2.5 * s.r); if (s.turnT < 0) { s.turnT = 3.2 + Math.random() * 4.5; s.want = [-1.25, -0.55, -1.75, -1.0, 0.1, 2.35][Math.random() * 6 | 0]; } const goal = brace > 0.12 ? 0 : look > 0.05 ? 2.5 : s.want, k = brace > 0.12 ? 420 : look > 0.05 ? 16 : 5.5; s.thv += (k * (goal - s.th) - 2 * Math.sqrt(k) * 0.82 * s.thv) * dt; s.th += s.thv * dt;
    // the hand
    const feel = max(seg(s.r, 0.50, 0.85) * (1 - hit) * (0.62 + 0.38 * sin(t * 2.3)) * (ago < 7 ? 1 : 0), look * seg(o.look, 0.26, 0.42)); s.hand += (feel * here * (1 - s.away * 0.6) - s.hand) * (1 - exp(-dt * 5));
    const br = 0.5 + 0.5 * sin(t * (1.35 + 1.6 * s.r)); s.fire = coal * (0.70 + 0.07 * br + 0.24 * s.r + 0.30 * hit * exp(-max(0, ago - 0.05) * 3) + 0.10 * SKIN.kill.value) * (0.985 + 0.015 * sin(t * 17) * sin(t * 7.3)); 
    U.uFire.value = s.fire; const out = SHOVE * s.back + 0.0025 * br * here; U.uPose.value.set(s.th + 0.05 * sin(t * 0.7), HIMZ - 0.034 * s.away - 0.175 * (1 - here) + 0.0015 * br, out - 0.004 * s.away, here * (1 - 0.10 * s.away)); U.uPress.value.set((0.35 + 0.85 * br) * (0.25 + 0.75 * min(1, s.fire * 1.6)) + 0.6 * hit - 1.6 * door, s.back * s.back * (3 - 2 * s.back), s.hand * s.hand * (3 - 2 * s.hand)); U.uHandK.value = s.hand; s.door = door; s.latch = latch; s.wheel = 0.10 + 0.22 * br + 0.35 * s.r + 0.3 * hit;
    for (const p of parts) { p.door.rotation.y = 2.05 * door + 0.05 * hit * (rl < 0 ? 1 : 0) * 0; p.latch.rotation.z = -1.15 * latch - 0.10 * hit * sin(ago * 60) * exp(-ago * 6); p.wheel.rotation.z = s.wheel; }
  }
  function idle(show) { const s = S0, t = SKIN.time.value, dt = min(0.05, t - s.idle); if (!(dt > 0)) return; s.idle = t; if (t - s.driven < 0.3 && s.by === 'hand') return; s.by = 'air'; const T = t % 16; drive(dt, { shot: show ? (T > 6 && T < 10.2 ? (T - 6) % 1.4 : T >= 10.2 ? T - 8.8 : 99) : 99, look: show && T > 11.5 ? (T - 11.5) / 4.5 : -1 }); }
  return { U, S: S0, parts, own: 'stoke', look: 4.6, idle, drive(dt, o) { S0.by = 'hand'; drive(dt, o); } };
}

// ---- what it is made of -----------------------------------------------------------------------------------------------------------------
const VIEW = 'vEy = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz - transformed;';
/** The fire as a colour: from a dull red that is hardly there to old gold. It never gets white. */
/** Smooth noise that has no drips and no fibres in it, on a plane and in space. */
export const FOG = `float fh(vec3 p) { p = fract(p * vec3(0.1031, 0.1130, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
  float fog(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(fh(i), fh(i + vec3(1, 0, 0)), f.x), mix(fh(i + vec3(0, 1, 0)), fh(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(fh(i + vec3(0, 0, 1)), fh(i + vec3(1, 0, 1)), f.x), mix(fh(i + vec3(0, 1, 1)), fh(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
  float fog2(vec3 p) { return 0.64 * fog(p) + 0.36 * fog(p * 2.17 + 5.3); }`;
export const EMBER = `uniform float uFire; vec3 ember(float h) { h = max(h, 0.0); h = h / (1.0 + 0.32 * h * h); return vec3(0.68, 0.126, 0.0125) * h * h + vec3(0.050, 0.0045, 0.0008) * h + vec3(0.18, 0.095, 0.012) * h * h * h * h; }`;
function ironMaterial(env, U) {
  const m = new THREE.MeshPhysicalMaterial({ name: 'furnaceiron', vertexColors: true, roughness: 0.6, metalness: 0.7, envMap: env, envMapIntensity: 1.35, clearcoat: 0.25, clearcoatRoughness: 0.35 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aK, aH; varying float vK, vH; varying vec3 vOb, vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOb = position; vOn = normal; vK = aK; vH = aH;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vK, vH; varying vec3 vOb, vOn; uniform float uShot; ${NOISE}\n${FOG}\n${EMBER}`).replace('#include <color_fragment>', '')
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      vec3 hGlow = vec3(0.0); float mBump = 0.0, hCoat = 0.3, hSoot = 1.0; { vec3 on = normalize(vOn), g = tri(vOb * 7.0, on), h = tri(vOb * 31.0 + 0.3, on), b = tri(vOb * 2.6 + 0.6, on), f = tri(vOb * 74.0, on); float ao = vColor.r, dirt = vColor.g, ridge = vColor.b, r, mt; vec3 c;
        if (vK < 0.5) {   // grey iron: soot, scale that lifts in flakes, rust that has been burnt brown, edges rubbed by gloves
          float scale = smoothstep(0.50, 0.60, 0.6 * g.g + 0.4 * h.r), rust = smoothstep(0.50, 0.68, b.g * 0.6 + h.g * 0.35 + 0.18 * dirt), rub = smoothstep(0.45, 0.95, ridge) * smoothstep(0.36, 0.58, h.r + 0.2 * b.r); c = mix(vec3(0.0135, 0.0125, 0.0125), vec3(0.030, 0.028, 0.0275), h.g); c = mix(c, vec3(0.0090, 0.0080, 0.0080), 0.7 * scale); r = 0.52 + 0.20 * f.g - 0.06 * scale; mt = 0.62;
          c = mix(c, mix(vec3(0.026, 0.0115, 0.0070), vec3(0.062, 0.027, 0.0135), f.r), 0.75 * rust); mt *= 1.0 - 0.8 * rust; r = mix(r, 0.82, rust); c = mix(c, vec3(0.150, 0.135, 0.125), 0.75 * rub); r = mix(r, 0.34, rub); mt = mix(mt, 0.95, rub); float gA = fog(vOb * 1150.0), gB = fog(vOb * 430.0), pit = smoothstep(0.70, 0.86, fog(vOb * 300.0 + 9.0)); mBump = 0.70 * gA + 0.45 * gB - 0.9 * pit + 0.5 * scale * h.g; c *= 1.0 - 0.45 * pit; r += 0.10 * (gA - 0.5); hCoat = 0.22 * (1.0 - rust);
          float ash = smoothstep(0.35, 0.95, on.y) * smoothstep(0.40, 0.60, 0.5 * h.r + 0.5 * g.g + 0.10 * dirt - 0.15 * ridge) * (1.0 - vH); c = mix(c, vec3(0.115, 0.104, 0.097), 0.55 * ash); r = mix(r, 0.95, ash); mt *= 1.0 - 0.8 * ash;
          float temper = smoothstep(0.10, 0.75, vH); c = mix(c, vec3(0.036, 0.019, 0.017), 0.45 * temper * (1.0 - rub)); }
        else if (vK < 1.5) {   // the grip: wood that has been too near, wire that has gone blue
          float wire = smoothstep(0.35, 0.75, ridge + 0.35 * (ao - 0.6)); float gr = tri(vec3(vOb.xy * 55.0, vOb.z * 9.0), on).g; c = mix(vec3(0.0075, 0.0052, 0.0045), vec3(0.028, 0.0165, 0.0115), gr); c = mix(c, mix(vec3(0.040, 0.036, 0.038), vec3(0.135, 0.120, 0.115), smoothstep(0.7, 1.0, ridge)), wire); r = mix(0.62 - 0.2 * gr, 0.36 + 0.2 * h.g, wire); mt = 0.85 * wire; mBump = 0.6 * gr * (1.0 - wire) + 0.2 * f.g; hCoat = 0.25; }
        else {   // the cord: dried hard, in places still not
          float vn = tri(vOb * vec3(26.0, 26.0, 11.0), on).g, v = 1.0 - smoothstep(0.012, 0.06, abs(vn - 0.5)); c = mix(vec3(0.030, 0.0175, 0.0140), vec3(0.092, 0.058, 0.042), 0.55 * ridge + 0.45 * h.r); c = mix(c, vec3(0.028, 0.0075, 0.0070), 0.7 * v); c = mix(c, vec3(0.0095, 0.0070, 0.0065), smoothstep(0.50, 0.64, b.r + 0.25 * dirt)); r = 0.46 + 0.22 * h.g; mt = 0.0; mBump = 0.5 * v + 0.6 * f.g; hCoat = 0.30; }
        // the fire inside: iron next to it takes a colour of its own, first where the scale is thin
        float hot = vH * vH * (0.55 + 0.9 * (0.5 * g.r + 0.5 * h.g)) * uFire; hGlow = ember(1.05 * hot) * (0.55 + 0.45 * ao); 
        float in_ = vK < 0.5 ? vH : 0.0; hSoot = 1.0 - 0.82 * in_; c = mix(c, vec3(0.010, 0.0085, 0.0080), 0.75 * in_); r = mix(r, 0.9, in_); mt *= 1.0 - 0.7 * in_; hCoat *= 1.0 - in_;
        diffuseColor.rgb = c * (0.16 + 0.84 * ao); roughnessFactor = clamp(r, 0.05, 1.0); metalnessFactor = mt; }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + BUMP('0.00022', '0.40')).replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= hCoat;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += hGlow;').replace('#include <opaque_fragment>', 'outgoingLight = totalEmissiveRadiance + (outgoingLight - totalEmissiveRadiance) * hSoot;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'furnaceiron2'; return m;
}
/** What runs through the skin, drawn once: R vessels that fork, G hair-fine ones, B where it was burnt and closed again. Across: once round the belly, down: along it. */
let VEINS = null;
function veins() {
  if (VEINS) return VEINS; const N = 1024, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = N; g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; let sd = 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, line = (x, y, a, b, w, s) => { g.lineWidth = w; g.strokeStyle = s; for (const o of [-N, 0, N]) { if (Math.min(x, a) + o > N + 20 || Math.max(x, a) + o < -20) continue; g.beginPath(); g.moveTo(x + o, y); g.lineTo(a + o, b); g.stroke(); } };
  for (let i = 0; i < 70; i++) { const x = R() * N, y = R() * N, r = 14 + 70 * R() ** 2; for (const o of [-N, 0, N]) { const q = g.createRadialGradient(x + o, y, 0, x + o, y, r); q.addColorStop(0, `rgba(0,0,255,${0.25 + 0.4 * R()})`); q.addColorStop(0.7, 'rgba(0,0,255,0.12)'); q.addColorStop(1, 'rgba(0,0,255,0)'); g.fillStyle = q; g.fillRect(0, y - r, N, 2 * r); } }
  g.globalCompositeOperation = 'lighten';
  const grow = (x, y, a, w, n) => { const a0 = a; for (let i = 0; i < n; i++) { a += (R() - 0.5) * 0.55 + (a0 - a) * 0.10; const X = x + cos(a) * 6, Y = y + sin(a) * 6; if (w > 0.75) { line(x, y, X, Y, w * 2.6, 'rgba(255,0,0,0.16)'); line(x, y, X, Y, w, 'rgba(255,0,0,0.9)'); } else line(x, y, X, Y, max(0.8, w * 1.5), 'rgba(0,255,0,0.75)'); x = X; y = Y; w *= 0.988; if (R() < 0.085 && w > 0.42) grow(x, y, a + (R() < 0.5 ? -1 : 1) * (0.45 + 0.55 * R()), w * (0.55 + 0.25 * R()), n * 0.62 | 0); } };
  for (let i = 0; i < 7; i++) grow(R() * N, i % 2 ? N * 0.06 : N * 0.97, (i % 2 ? 1 : -1) * (PI / 2 + (R() - 0.5) * 0.9), 4.2 + 2.6 * R(), 120); for (let i = 0; i < 9; i++) grow(R() * N, R() * N, R() * 6.28, 1.6, 34);
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return (VEINS = t);
}
const MOVE = `attribute vec4 aA, aB; attribute vec4 aHd; uniform vec3 uPress; varying vec3 vOb, vOn, vEy; varying vec4 vC;`;
/** The skin. far: the other side of it, seen from within: the fire itself. */
function skinMaterial(env, U, far) {
  const m = new THREE.MeshPhysicalMaterial({ name: far ? 'furnacefire' : 'furnaceskin', roughness: 0.4, metalness: 0, envMap: env, envMapIntensity: far ? 0 : 0.40, clearcoat: far ? 0 : 0.12, clearcoatRoughness: 0.42, transparent: !far, side: far ? THREE.BackSide : THREE.FrontSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${MOVE} attribute vec3 color;`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(normal + 2.0 * (aA.xyz * uPress.x + aB.xyz * uPress.y + aHd.xyz * uPress.z));').replace('#include <begin_vertex>', `float hp = max(aB.w * uPress.y, aHd.w * uPress.z) * ${S.toFixed(4)}; vec3 transformed = position + normal * (aA.w * uPress.x * ${S.toFixed(4)} + hp); vOb = position; vOn = normal; vC = vec4(color, hp); ${VIEW}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n#define FAR ${far ? 1 : 0}\nvarying vec3 vOb, vOn, vEy; varying vec4 vC; uniform float uShot; uniform sampler2D uVe; ${NOISE}\n${FOG}\n${EMBER}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      vec3 hGlow = vec3(0.0); float hA = 1.0, mBump = 0.0; { vec3 on = normalize(vOn), e = normalize(vEy); float low = clamp((0.075 - vOb.y) / 0.055, 0.0, 1.0), rim = vC.r, along = smoothstep(-0.24, -0.15, vOb.z);
        #if FAR
          // coals below, and the air over them
          vec2 q = vOb.xz * 62.0; vec2 cl = cell(q + 0.4 * tri(vOb * 9.0, on).rg); float crack = 1.0 - smoothstep(0.02, 0.24, cl.x), body = smoothstep(0.25, 0.75, fog2(vOb * 46.0 + vec3(0.0, -uT * 0.32, uT * 0.12))), bed = smoothstep(0.62, 0.95, low); float cl2 = smoothstep(0.30, 0.72, fog2(vOb * 21.0 + vec3(0.0, -uT * 0.10, uT * 0.05))), h = mix(0.30 + 0.34 * body + 0.42 * cl2 + 0.42 * smoothstep(-0.1, 0.8, low + 0.25 * clamp((0.10 - vOb.y) * 14.0, 0.0, 1.0)), 0.58 + 0.72 * crack + 0.35 * body, bed) * mix(0.35, 1.0, along); h *= 1.10 * uFire * (0.90 + 0.10 * sin(uT * 3.1 + vOb.z * 40.0)); hGlow = ember(h * 1.08); hGlow = mix(hGlow, ember(uFire * 0.25), 0.72 * (1.0 - smoothstep(0.0, 0.25, rim)) * (1.0 - bed)); diffuseColor.rgb = vec3(0.008, 0.005, 0.004); roughnessFactor = 0.95;
        #else
          vec3 g = tri(vOb * 8.0, on), h = tri(vOb * 30.0 + 0.4, on), b = tri(vOb * 2.9, on); float fa = clamp(abs(dot(on, e)), 0.0, 1.0), px = length(fwidth(vOb)), fine = 1.0 - smoothstep(0.00016, 0.00070, px), out1 = clamp(vC.a / 0.010, 0.0, 1.0);
          vec2 u = vec2(atan(vOb.y - 0.070, vOb.x) * 0.058, vOb.z), w = u + 0.0065 * (tri(vOb * 5.0, on).rg - 0.5); vec4 vt = texture2D(uVe, vec2(u.x / 0.3644 + 0.5, (u.y + 0.235) / 0.345) + 0.010 * (tri(vOb * 5.0, on).rg - 0.5)); float vein = clamp(0.95 * vt.r + 0.34 * vt.g, 0.0, 1.0);
          // stretched it is thin and dry, slack it is thick; next to the iron it has burnt on
          float char_ = 1.0 - smoothstep(0.03, 0.26, rim + 0.34 * (fog2(vOb * 210.0) - 0.5) + 0.22 * (fog(vOb * 60.0) - 0.5)), scorch = smoothstep(0.10, 0.75, vt.b), pull = 0.5 + 0.5 * sin((u.x * 0.8 + u.y * 0.35) * 1500.0 + 9.0 * g.r); 
          vec3 c = mix(vec3(0.085, 0.036, 0.021), vec3(0.150, 0.078, 0.046), h.r); c = mix(c, vec3(0.040, 0.013, 0.009), 0.8 * vein); c = mix(c, vec3(0.028, 0.013, 0.009), 0.6 * scorch); c = mix(c, vec3(0.0085, 0.0062, 0.0055), char_); diffuseColor.rgb = c;
          float lit = (0.50 + 0.55 * low) * mix(0.45, 1.0, along) * (0.70 + 0.6 * g.g) * (1.0 - 0.72 * vein) * (1.0 - 0.45 * scorch) * (1.0 - char_) * (0.55 + 0.45 * smoothstep(0.05, 0.55, rim)); lit *= 1.0 - 0.30 * out1; hGlow = ember(0.80 * lit * uFire); hGlow += ember(uFire * 0.55) * smoothstep(0.55, 0.95, char_) * (1.0 - smoothstep(0.95, 1.0, char_)) * smoothstep(0.5, 0.65, h.b);
          hA = clamp(0.12 + 0.50 * vein + 0.30 * scorch + 0.26 * pow(1.0 - fa, 2.2) + char_ + 0.22 * out1, 0.0, 1.0); hA = clamp(hA, 0.0, 1.0); vec3 cr = tri(vOb * vec3(22.0, 22.0, 6.5) + 0.2, on), cr2 = tri(vOb * vec3(60.0, 60.0, 17.0), on); roughnessFactor = 0.46 + 0.28 * h.g + 0.30 * char_; mBump = 0.55 * vein + 0.9 * abs(cr.g - 0.5) * 2.0 + 0.5 * cr2.r + 0.25 * pull * fine * out1 + 0.9 * char_ * h.r;
        #endif
        metalnessFactor = 0.0; }`).replace('#include <metalnessmap_fragment>', 'float metalnessFactor0 = 0.0;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += hGlow;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfloat metalnessFactor = 0.0;');
    if (!far) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + BUMP('0.00020', '0.35')).replace('#include <opaque_fragment>', 'vec3 hS = reflectedLight.directSpecular + reflectedLight.indirectSpecular; diffuseColor.a = clamp(hA + dot(hS, vec3(0.18)), 0.0, 1.0);\n#include <opaque_fragment>');
  };
  const cut = m.onBeforeCompile; if (far) m.onBeforeCompile = (sh) => { cut(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = totalEmissiveRadiance + 0.12 * (outgoingLight - totalEmissiveRadiance);\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'furnaceskin' + (far ? 1 : 0); return m;
}
const g3 = (v) => `vec3(${v.x.toFixed(5)}, ${v.y.toFixed(5)}, ${v.z.toFixed(5)})`;
/** He, or his hand: a dark shape with the light behind it. The deeper he lies the more of him is lost in the glow. */
function himMaterial(env, U, hand) {
  const m = new THREE.MeshStandardMaterial({ name: hand ? 'furnacehand' : 'furnacehim', roughness: 0.7, metalness: 0, envMap: env, envMapIntensity: 0.25 }), H = handFrame;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 color; varying vec3 vC, vAt, vEy, vNg; uniform vec4 uPose; uniform float uHandK, uT;
      vec3 put(vec3 p, float w) { ${hand ? `return ${g3(H.s)} * p.x + ${g3(H.n)} * p.y + ${g3(H.f)} * p.z + w * (${g3(H.c)} - ${g3(H.n)} * 0.030 * (1.0 - uHandK));` : `if (w > 0.5) { float up = smoothstep(-0.02, 0.05, p.z); p.y += 0.0010 * sin(uT * 1.35) * (1.0 - abs(p.z) * 9.0); p.x += up * 0.0016 * sin(uT * 0.9); } float a = ${BACK.toFixed(5)} + uPose.x; vec2 o = vec2(cos(a), sin(a)); return vec3(o * p.y + vec2(o.y, -o.x) * p.x, p.z) + w * vec3(vec2(${cos(BACK).toFixed(5)}, ${sin(BACK).toFixed(5)}) * uPose.z, uPose.y) + vec3(0.0, w * 0.0700, 0.0);`} }`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = put(normal, 0.0);').replace('#include <begin_vertex>', `vec3 transformed = put(position, 1.0); vC = color; vAt = transformed; vNg = objectNormal; ${VIEW}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vC, vAt, vEy, vNg; uniform vec4 uPose; uniform float uHandK; ${NOISE}\n${FOG}\n${EMBER}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      vec3 hGlow; { vec3 on = normalize(vNg), e = normalize(vEy); if (vAt.z < -0.232${hand ? ' || uHandK < 0.04' : ' || uPose.w < 0.03'}) discard; float rr = length(vAt.xy - vec2(0.0, 0.0700)), deep = clamp((0.0575 - rr) / 0.050, 0.0, 1.0), low = clamp((0.075 - vAt.y) / 0.055, 0.0, 1.0), here = ${hand ? 'smoothstep(0.05, 0.45, uHandK)' : 'uPose.w'}; float under = clamp(-on.y * 0.6 + 0.4, 0.0, 1.0), edge = pow(1.0 - clamp(dot(on, e), 0.0, 1.0), 2.5);
        float back = 0.80 * uFire; float near = smoothstep(0.036, 0.056, rr); vec3 lit = ember(uFire * (0.02 + 0.30 * under * under * under + 0.80 * edge * (1.0 - 0.75 * near)) * (0.3 + 0.7 * vC.r)); hGlow = mix(lit, ember(back), clamp(0.16 * deep * deep + (1.0 - here), 0.0, 1.0)); diffuseColor.rgb = vec3(0.012, 0.0060, 0.0045) * vC.r * here; roughnessFactor = 0.65; }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += hGlow;');
  };
  m.customProgramCacheKey = () => 'furnacehim' + (hand ? 1 : 0); return m;
}

const mats = new Map();
function matsOf(env) { let M = mats.get(env ?? 0); if (M) return M; const rig = makeRig(), U = { uGr: { value: grungeTexture() }, uT: SKIN.time, uShot: SKIN.shot, uVe: { value: veins() }, ...rig.U }; M = { rig, iron: ironMaterial(env, U), fire: skinMaterial(env, U, true), skin: skinMaterial(env, U, false), him: himMaterial(env, U, false), hand: himMaterial(env, U, true) }; mats.set(env ?? 0, M); return M; }
/** Grows over one gun (the parent of the node `muzzle`). Returns what was added; userData.rig of the gun is what the hand drives. */
export function growFurnace(gun, side, env) {
  const K = KIT, M = matsOf(env), out = [], put = (g, m, to = gun, ro = 0) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.userData.noSkin = o.userData.shell = true; o.renderOrder = ro; to.add(o); out.push(o); return o; };
  put(K.body, M.iron); const tr = put(K.trigger, M.iron); tr.position.set(0, -0.004, 0.004); put(K.skin, M.fire); put(K.him, M.him); put(K.hand, M.hand); const w = put(K.skin, M.skin, gun, 2);
  const seat = new THREE.Group(), door = new THREE.Group(); seat.userData.shell = true; seat.position.copy(RC); seat.rotation.x = -TILT; door.position.set(HINGE.x, 0, 0.0062); gun.add(seat); seat.add(door); out.push(seat); put(K.door, M.iron, door); const wheel = put(K.wheel, M.iron, door), latch = put(K.latch, M.iron, door); wheel.position.set(DX, 0, 0.0052); latch.position.set(DX - 0.0425, 0.0010, 0.0062);
  for (const p of M.rig.parts) if (!p.seat.parent) M.rig.parts.delete(p); M.rig.parts.add({ seat, door, wheel, latch }); w.onBeforeRender = () => M.rig.idle(M.rig.S.by !== 'hand'); gun.userData.rig = M.rig; return out;
}
