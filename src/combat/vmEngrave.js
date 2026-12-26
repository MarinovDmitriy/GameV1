// The names of the two signature guns are cut into them, not laid on top. SAYONARA: a knife through black lacquer into the red ground under it; blood stands in the cuts, one letter
// after another with the petals (judged.petals), runs over the lip when a letter is full, and the farewell drains it. VICTORIA: chased into the steel with a graver as part of its
// scrollwork, the cuts bright, the bottoms black; far down in them something violet wakes from the first letter to the last while she is fed (judged.n); in VIOLENCE all of it is awake, and what lies above 8 is how much of that is left.
// There is no geometry and no picture to ship: the strokes below are baked once into a height field, and `carve` cuts it into whatever material the flank already has.
import * as THREE from 'three';
import { judged, JUDGE, DUEL } from './judge.js';
import { SKIN } from './vmTime.js';

/** How far along the word (0..8 letters) the blood or the light has come. show: raised by the inspect, the whole name wakes while it is written. */
export const ENGRAVE = { victoria: { value: 0 }, sayonara: { value: 0 }, show: 0 };
/** Every frame, from the hands or from the hall. idle: in the hall the names wake and sleep by themselves. */
export function tickEngrave(dt, idle = false) {
  const breath = idle ? 0.5 - 0.5 * Math.cos(SKIN.time.value * 0.5) : 0, want = { victoria: Math.max(breath, ENGRAVE.show, judged.rage > 0 ? 1 + Math.min(1, judged.rage / JUDGE.rage) / 8 : judged.n / JUDGE.full), sayonara: Math.max(breath, ENGRAVE.show, judged.petals / DUEL.max) };
  for (const k in want) { const u = ENGRAVE[k], to = want[k] * 8; u.value += (to - u.value) * (1 - Math.exp(-dt * (to < u.value ? 2.6 : 6))); if (Math.abs(to - u.value) < 0.002) u.value = to; }
}

// ---- the strokes: [half width, how it swells ('k' knife, 'g' graver, 'e' even), x, y, x, y, …]; a letter stands on 0 and is 10 high ------------------------------------------------
const KNIFE = {
  S: [6.6, [0.62, 'k', 6.5, 8.0, 4.7, 9.9, 2.0, 9.4, 1.0, 7.4, 1.7, 6.0], [0.74, 'k', 1.0, 6.9, 3.4, 5.4, 5.9, 3.5], [0.62, 'k', 6.0, 4.3, 5.9, 1.8, 3.6, -0.1, 0.2, 1.7]],
  A: [7.4, [0.50, 'k', 4.3, 10.5, 2.5, 5.0, 0.1, -0.5], [0.78, 'k', 3.4, 10.1, 5.2, 5.2, 7.5, -0.6], [0.40, 'k', 1.0, 3.0, 6.9, 3.7]],
  Y: [7.2, [0.66, 'k', 0.1, 10.2, 1.9, 7.6, 3.9, 4.6], [0.72, 'k', 7.4, 10.5, 4.0, 5.0, 3.2, 2.4, 3.0, -0.7]],
  O: [7.4, [0.74, 'k', 4.6, 10.3, 1.4, 8.4, 0.4, 5.0, 1.5, 1.6, 3.6, -0.1], [0.70, 'k', 2.4, 0.4, 5.6, 0.7, 7.2, 4.6, 6.2, 8.2, 3.2, 10.1]],
  N: [7.0, [0.56, 'k', 1.1, -0.6, 1.2, 10.3], [0.78, 'k', 0.5, 10.4, 3.4, 5.2, 6.4, -0.3], [0.52, 'k', 6.2, 10.7, 6.1, -0.2]],
  R: [7.2, [0.72, 'k', 1.2, 10.5, 1.1, -0.7], [0.62, 'k', 0.4, 9.7, 4.2, 10.0, 6.0, 7.8, 4.4, 5.6, 1.0, 4.7], [0.72, 'k', 2.4, 5.3, 4.6, 2.8, 7.4, -0.7]],
}, sf = (x, y, w = 1.35) => [0.24, 'g', x - w, y, x + w, y];
const GRAVER = {
  V: [8.6, [0.76, 'e', 1.2, 10, 4.5, 0], [0.30, 'e', 7.7, 10, 4.4, 0], sf(1.1, 10.1, 1.6), sf(7.6, 10.1, 1.3)],
  I: [2.8, [0.76, 'e', 1.4, 10, 1.4, 0], sf(1.4, 10.1), sf(1.4, -0.1)],
  C: [7.2, [0.80, 'g', 6.9, 8.3, 5.4, 9.8, 3.4, 9.8, 1.4, 8.0, 0.8, 5.0, 1.6, 2.0, 3.6, 0.1, 5.8, 0.3, 7.2, 1.9], [0.30, 'k', 6.9, 7.0, 6.8, 10.3]],
  T: [7.6, [0.76, 'e', 3.8, 10, 3.8, 0], [0.30, 'e', 0.1, 10, 7.5, 10], [0.34, 'k', -0.1, 7.7, 0.15, 10.3], [0.34, 'k', 7.7, 7.7, 7.45, 10.3], sf(3.8, -0.1)],
  O: [8.2, [0.82, 'g', 4.4, 10.1, 2.0, 9.0, 0.8, 5.0, 2.0, 1.0, 4.4, -0.1], [0.82, 'g', 3.8, -0.1, 6.2, 1.0, 7.4, 5.0, 6.2, 9.0, 3.8, 10.1]],
  R: [7.9, [0.76, 'e', 1.5, 10, 1.5, 0], [0.62, 'g', 1.2, 10, 4.2, 9.9, 5.9, 7.7, 4.4, 5.4, 1.4, 5.0], [0.66, 'g', 3.4, 5.1, 5.2, 2.6, 6.9, 0.3, 8.6, 0.1], sf(1.4, 10.1), sf(1.4, -0.1)],
  A: [8.4, [0.30, 'e', 4.2, 10.4, 1.0, 0], [0.76, 'e', 4.0, 10.4, 7.3, 0], [0.24, 'e', 2.2, 3.5, 5.9, 3.5], sf(1.0, -0.1, 1.2), sf(7.4, -0.1, 1.4)],
};
const curl = (cx, cy, r, a0, turns, w, end = 0.18) => { const q = [w, 'g'], n = Math.ceil(Math.abs(turns) * 9); for (let i = 0; i <= n; i++) { const k = i / n, a = a0 + turns * 2 * Math.PI * k, R = r * (1 - (1 - end) * k); q.push(cx + Math.cos(a) * R, cy + Math.sin(a) * R); } return q; };
const leaf = (x, y, a, l, w = 0.62) => [w, 'k', x, y, x + Math.cos(a) * l * 0.5 - Math.sin(a) * l * 0.13, y + Math.sin(a) * l * 0.5 + Math.cos(a) * l * 0.13, x + Math.cos(a) * l, y + Math.sin(a) * l];
/** The scrollwork the name grows out of, in millimetres of the panel: a stem that rolls up three times, with leaves, and hairlines that hold the word. */
function scroll() {
  const S = [], P = Math.PI;
  S.push([0.42, 'g', 57, 12.4, 50, 17.0, 42, 16.4, 34, 9.6, 26, 7.4, 18, 12.0, 10, 14.6, 3, 11.4]);
  S.push(curl(45, 11.2, 5.2, P * 0.55, -1.55, 0.44), curl(29.5, 13.6, 5.6, -P * 0.5, 1.5, 0.44), curl(13.5, 9.2, 4.2, P * 0.42, -1.4, 0.38));
  for (const [x, y, a, l, w] of [[51, 17, 2.3, 7, 0.7], [48, 17.2, 2.75, 5.5, 0.5], [38, 13.4, -2.0, 8, 0.7], [36, 11.6, -2.45, 7, 0.55], [23, 8.8, 2.1, 7.5, 0.66], [20.5, 10.4, 2.55, 6.5, 0.5], [7, 14.2, 2.7, 6, 0.5], [6, 12.6, -2.7, 6, 0.5], [54, 14.6, -1.9, 6, 0.55], [33.5, 19.0, 0.5, 5, 0.4], [41, 6.3, -0.4, 5, 0.4]]) S.push(leaf(x, y, a, l, w));
  S.push([0.17, 'g', 60, 24.0, 110, 24.0, 168, 24.0], [0.17, 'g', 60, 1.4, 110, 1.4, 168, 1.4]);
  S.push([0.40, 'g', 164.5, 5.2, 169.5, 5.0, 172.8, 8.4, 171.0, 12.2, 168.2, 11.2, 169.4, 9.0], leaf(170, 14, 1.35, 7, 0.55), leaf(172, 13, 1.0, 5, 0.42));
  return S;
}
/** size: the panel in millimetres; at: where the word stands in it, sx sy: a unit of the letters; most: half width that is cut to the full depth. */
export const WORDS = {
  sayonara: { word: 'SAYONARA', font: KNIFE, size: [156, 22.4], at: [2.6, 1.6], sx: 2.18, sy: 1.86, gap: 1.35, slip: 0.16, most: 1.55, extra: () => [] },
  victoria: { word: 'VICTORIA', font: GRAVER, size: [186, 25.4], at: [60, 4.2], sx: 1.72, sy: 1.70, gap: 1.05, slip: 0, most: 1.35, extra: scroll },
};
const SWELL = { k: (t) => Math.min(1, t / 0.16) ** 0.7 * (0.72 + 0.28 * Math.min(1, t / 0.5)) * Math.min(1, (1 - t) / 0.42) ** 0.8, g: (t) => 0.22 + 0.78 * Math.sin(Math.PI * t) ** 1.2, e: () => 1 };
const spline = (p, t) => { const n = p.length - 1, x = Math.min(n - 1e-6, t * n), i = Math.floor(x), f = x - i, at = (j) => p[Math.max(0, Math.min(n, j))], [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; return [0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f)); };
/**
 * Bakes a word. → { data: RGBA8 W×H, bounds: right edge (0..1 of the panel) of each letter, boxes }
 * R depth of the cut 0..1, G a run of blood under the lip (1 at the lip, less the further down), B letter, A how near the closest cut is (1 at the lip, 0 two and a half millimetres off).
 */
export function bake(id, W = 1024, H = 160) {
  const D = WORDS[id], [mx, my] = D.size, kx = W / mx, ky = H / my, near = new Float32Array(W * H).fill(-9), S = [], bounds = [], boxes = [], rnd = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(id === 'sayonara' ? 911 : 77);
  let x = D.at[0]; for (const ch of D.word) {
    const [w, ...L] = D.font[ch], j = () => (rnd() - 0.5) * 2 * D.slip, dy = j() * 1.2, tilt = j() * 0.25; for (const s of L) { const q = [s[0] * (D.slip ? 0.92 + rnd() * 0.18 : 1) * (D.sx + D.sy) / 2, s[1]]; for (let i = 2; i < s.length; i += 2) q.push(x + (s[i] + j() + tilt * (s[i + 1] - 5)) * D.sx, D.at[1] + (s[i + 1] + dy + j()) * D.sy); S.push(q); }
    boxes.push([x, x + w * D.sx]); x += (w + D.gap) * D.sx; bounds.push((x - D.gap * D.sx / 2) / mx);
  }
  bounds[7] = 1; S.push(...D.extra());
  for (const s of S) {
    const p = []; for (let i = 2; i < s.length; i += 2) p.push([s[i], s[i + 1]]); let len = 0; for (let i = 1; i < p.length; i++) len += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    const n = Math.max(3, Math.ceil(len / 0.55)), q = Array.from({ length: n + 1 }, (_, i) => [...spline(p, i / n), s[0] * SWELL[s[1]](i / n)]);
    for (let i = 0; i < n; i++) { const [ax, ay, aw] = q[i], [bx, by, bw] = q[i + 1], R = Math.max(aw, bw) + 2.6, l2 = (bx - ax) ** 2 + (by - ay) ** 2 || 1e-9;
      for (let v = Math.max(0, Math.floor((Math.min(ay, by) - R) * ky)); v <= Math.min(H - 1, (Math.max(ay, by) + R) * ky); v++) for (let u = Math.max(0, Math.floor((Math.min(ax, bx) - R) * kx)); u <= Math.min(W - 1, (Math.max(ax, bx) + R) * kx); u++) {
        const X = (u + 0.5) / kx, Y = (v + 0.5) / ky, t = Math.max(0, Math.min(1, ((X - ax) * (bx - ax) + (Y - ay) * (by - ay)) / l2)), d = aw + (bw - aw) * t - Math.hypot(X - ax - (bx - ax) * t, Y - ay - (by - ay) * t), o = v * W + u; if (d > near[o]) near[o] = d;
      } }
  }
  const data = new Uint8Array(W * H * 4), run = new Float32Array(W * H);
  if (id === 'sayonara') boxes.forEach(([a, b], k) => {   // where it spills: under the lowest cut of some column of the letter
    for (let r = 0; r < (k % 3 === 1 ? 1 : 2); r++) { const X = a + (b - a) * (0.12 + 0.76 * rnd()), u = Math.round(X * kx); let v = 0; while (v < H && near[v * W + u] < 0.1) v++; if (v >= H || v < 6) continue; const long = Math.min(v, Math.round((3.5 + rnd() * 9) * ky)), w = 0.30 + 0.22 * rnd(); let c = u; for (let i = -4; i < long; i++) { const f = Math.max(0, i) / long; c += (rnd() - 0.5) * 0.35; const hw = (w * (1 - 0.45 * f) + (f > 0.86 ? 0.22 * Math.sin((f - 0.86) / 0.14 * Math.PI) : 0)) * kx; for (let e = -5; e <= 5; e++) { const y = (v - i) * W + Math.round(c) + e; if (v - i >= 0 && v - i < H && y >= 0) run[y] = Math.max(run[y], (1 - 0.85 * f) * Math.max(0, Math.min(1, hw + 0.5 - Math.abs(Math.round(c) + e - c)))); } } }
  });
  for (let i = 0; i < W * H; i++) { const d = near[i], u = (i % W + 0.5) / W; let k = 0; while (k < 7 && u > bounds[k]) k++; data[i * 4] = Math.round(255 * Math.max(0, Math.min(1, d / D.most))); data[i * 4 + 1] = Math.round(255 * run[i]); data[i * 4 + 2] = k * 32; data[i * 4 + 3] = Math.round(255 * Math.max(0, Math.min(1, 1 + d / 2.5))); }
  return { data, W, H, bounds, boxes };
}
const TEX = {};
/** The baked panel of a word as a texture (see bake for the channels) with { size (mm), bounds }. For anyone who wants to cut the name into a body of their own. */
export function engraving(id) {
  if (TEX[id]) return TEX[id]; const B = bake(id), t = new THREE.DataTexture(B.data, B.W, B.H, THREE.RGBAFormat); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return (TEX[id] = { t, size: WORDS[id].size, bounds: B.bounds });
}

// ---- the cut -----------------------------------------------------------------------------------
/** Where the panel lies on a gun: z of its muzzle end, y of its foot, how far from the middle the flank must be (metres), scale. */
export const PLACES = { sayonara: { z: -0.2560, y: 0.0275, x: 0.0165, k: 1 }, higan: { z: -0.2520, y: 0.0237, x: 0.0165, k: 0.985 }, headsman: { z: -0.2522, y: 0.0248, x: 0.0165, k: 0.88 }, victoria: { z: -0.1945, y: 0.0600, x: 0.0165, k: 1 } };
const HEAD = `uniform sampler2D uCutT; uniform float uCutW, uCutTime, uCutB[8]; uniform vec4 uCutP; uniform vec2 uCutS;
  float cutH(vec2 q){ q = fract(q * vec2(0.1031, 0.1130)); q += dot(q, q.yx + 33.33); return fract((q.x + q.y) * q.x); }
  float cutN(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); return mix(mix(cutH(i), cutH(i + vec2(1, 0)), f.x), mix(cutH(i + vec2(0, 1)), cutH(i + vec2(1, 1)), f.x), f.y); }`;
const CUT = (id, P, where, old) => `
  float cutCoat = 1.0; vec3 cutGlow = vec3(0.0); float cutIn = 0.0, cutBare = 0.0;
  { vec3 cP = ${P}; float cS = cP.x < 0.0 ? 1.0 : -1.0; vec2 mm = vec2(cS > 0.0 ? cP.z - uCutP.x : uCutP.x + uCutS.x * uCutP.w * 0.001 - cP.z, cP.y - uCutP.y) * 1000.0 / uCutP.w, uv = mm / uCutS;
    vec3 pX = dFdx(-vViewPosition), pY = dFdy(-vViewPosition), oX = dFdx(cP), oY = dFdy(cP); vec2 mX = dFdx(mm), mY = dFdy(mm); vec3 oN = cross(oX, oY); float flat1 = abs(oN.x) / (length(oN) + 1e-12);
    if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0 && abs(cP.x) > uCutP.z && flat1 > 0.55 ${where}) {
      float dt = mX.x * mY.y - mY.x * mX.y; dt = abs(dt) < 1e-9 ? 1e-9 : dt; vec3 tU = normalize((pX * mY.y - pY * mX.y) / dt), tV = normalize((pY * mX.x - pX * mY.x) / dt), V1 = normalize(vViewPosition), N0 = normalize(vNormal) * faceDirection;
      float px = max(length(mX), length(mY)), deep = ${id === 'sayonara' ? '1.35' : '1.05'}; vec2 par = -vec2(dot(V1, tU), dot(V1, tV)) / max(0.42, dot(V1, N0)) * deep / uCutS;   // the walls hide each other: a short march into the cut
      vec2 q = uv; float lay = 0.0, h = 0.0, h0 = 0.0; for (int i = 0; i < 6; i++) { h0 = h; h = textureGrad(uCutT, q, mX / uCutS, mY / uCutS).r; if (h <= lay) break; lay += 0.1667; q = uv + par * lay; }
      vec4 T = textureGrad(uCutT, q, mX / uCutS, mY / uCutS), T1 = textureGrad(uCutT, uv, mX / uCutS, mY / uCutS); vec2 e = vec2(max(0.16, px * 0.6), 0.0);
      vec2 sl = vec2(textureGrad(uCutT, q + e.xy / uCutS, mX / uCutS, mY / uCutS).r - textureGrad(uCutT, q - e.xy / uCutS, mX / uCutS, mY / uCutS).r, textureGrad(uCutT, q + e.yx / uCutS, mX / uCutS, mY / uCutS).r - textureGrad(uCutT, q - e.yx / uCutS, mX / uCutS, mY / uCutS).r) / (2.0 * e.x) * deep; float far = smoothstep(0.30, 0.95, px); sl *= 1.0 - 0.8 * far;   // from afar only the tone of the cut is left, nothing that could sparkle
      float k = 0.0; for (int i = 0; i < 7; i++) k += step(uCutB[i], uv.x); float lit = clamp(uCutW - k, 0.0, 1.0), cut = smoothstep(0.02, 0.16, T.r), gr = cutN(mm * 1.7) * 0.6 + cutN(mm * 5.1) * 0.4, hand = cutN(mm * vec2(0.35, 0.8) + 4.0);
      float lum = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)), pale = smoothstep(0.055, 0.15, lum);
      // what lies round the cut: a little dirt and shadow, and the lip, rubbed by years of thumbs
      float lipW = max(0.17, px * 0.9), off = (1.0 - T1.a) * 2.5, lip = (1.0 - cut) * (1.0 - smoothstep(0.0, lipW + 0.22 * gr, off)) * smoothstep(0.25, 0.6, gr * 0.6 + hand * 0.5), halo = (1.0 - cut) * T1.a * T1.a, calm = smoothstep(0.0, 0.55, T1.a) * (1.0 - cut); normal = normalize(mix(normal, N0, 0.85 * calm)); roughnessFactor = mix(roughnessFactor, max(roughnessFactor, 0.42), calm);   // the smith dressed the ground flat before he cut
      ${old ? `
      // iron that was cut long ago and never cleaned: on black iron the walls are the raw steel under the soot, on whitewash they are the iron under the lime; what ran into the bottom has dried there. Nothing here gives light
      vec3 steel = mix(vec3(0.195, 0.192, 0.195), vec3(0.050, 0.038, 0.032), pale) * (0.70 + 0.50 * gr); float stain = smoothstep(0.02, 0.10, T1.g) * (1.0 - cut) * (0.35 + 0.45 * hand); diffuseColor.rgb *= 1.0 - 0.55 * halo; diffuseColor.rgb = mix(diffuseColor.rgb, mix(steel, vec3(0.105, 0.062, 0.042), pale), (0.80 - 0.15 * pale) * lip); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.034, 0.0085, 0.0065), stain);
      float lv = mix(0.52, 0.36, lit), pool = smoothstep(lv - 0.12, lv + 0.10, T.r + 0.16 * (gr - 0.5)) * cut; vec3 dried = mix(vec3(0.070, 0.0090, 0.0070), vec3(0.022, 0.0036, 0.0032), smoothstep(0.35, 0.70, gr)); vec3 c = mix(steel, dried, pool * (1.0 - 0.35 * far * (1.0 - pale)));
      cutIn = max(cut, stain); diffuseColor.rgb = mix(diffuseColor.rgb, c, cut); metalnessFactor = mix(metalnessFactor * (1.0 - 0.7 * lip), 0.45 * (1.0 - pool) * (1.0 - pale), cutIn); roughnessFactor = mix(roughnessFactor, mix(0.50, mix(0.72, 0.34, lit), pool), cutIn); cutCoat = 1.0 - 0.95 * max(cut, calm);
      normal = normalize(mix(normal, N0, cut) + (tU * sl.x + tV * sl.y) * 1.05 * cut * (1.0 - 0.7 * pool));` : id === 'sayonara' ? `
      diffuseColor.rgb *= 1.0 - 0.62 * halo; cutCoat = 1.0 - 0.6 * calm; diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.20, 0.085, 0.05), vec3(0.085, 0.022, 0.014), pale), 0.85 * lip); roughnessFactor = mix(roughnessFactor, 0.42, lip); metalnessFactor *= 1.0 - 0.8 * lip;
      // black lacquer over red: the wall of the cut shows the layers
      float flake = smoothstep(0.55, 0.8, gr); vec3 wall = mix(vec3(0.115, 0.022, 0.015), vec3(0.030, 0.006, 0.005), smoothstep(0.10, 0.75, T.r)); wall = mix(wall, vec3(0.012, 0.004, 0.004), 0.7 * flake); wall *= mix(1.25, 0.4, pale);
      // the blood finds its level; it creeps, clots, and has a skin
      float run = cutN(vec2(mm.x * 0.55 + uCutTime * 0.10, mm.y * 0.42 + uCutTime * 0.34)), run2 = cutN(vec2(mm.x * 1.5 - uCutTime * 0.12, mm.y * 0.9 + uCutTime * 0.62) + run * 1.7), lv = 1.0 - mix(0.10, 1.02, lit) - 0.05 * (run - 0.5), pool = smoothstep(lv - 0.03, lv + 0.05 + 0.10 * (1.0 - lit), T.r) * cut, men = pool * (1.0 - smoothstep(0.0, 0.22, T.r - lv)) * lit;
      float dry = (1.0 - lit) * 0.75; float body = clamp(T.r - lv, 0.0, 1.0); vec3 blood = mix(vec3(0.25, 0.007, 0.009), vec3(0.030, 0.0004, 0.0012), smoothstep(0.0, 0.55, body + 0.22 * (run2 - 0.4))); blood = mix(blood, vec3(0.018, 0.0006, 0.001), 0.6 * smoothstep(0.62, 0.8, run2 * 0.6 + gr * 0.4)); blood = mix(blood, vec3(0.022, 0.0035, 0.003), dry);
      // full to the lip, it goes over
      float gone = smoothstep(0.80, 1.0, lit) * 1.2, spill = smoothstep(0.02, 0.10, T1.g) * smoothstep(1.0 - gone, 1.08 - gone, T1.g) * (1.0 - cut), wet = max(pool, spill);
      vec3 c = mix(wall, blood, pool); c *= 1.0 + far * mix(0.4, 0.75, lit); cutIn = max(cut, spill); diffuseColor.rgb = mix(mix(diffuseColor.rgb, c, cut), vec3(0.11, 0.002, 0.005), spill); metalnessFactor *= 1.0 - cutIn; roughnessFactor = mix(roughnessFactor, mix(0.62, mix(0.07, 0.45, dry), wet), cutIn);
      vec2 rip = vec2(cutN(mm * vec2(0.8, 0.35) + vec2(0.0, uCutTime * 0.30)) - 0.5, cutN(mm * vec2(0.5, 0.4) + vec2(5.3, uCutTime * 0.26)) - 0.5) * 0.36 * wet * (1.0 - far) - sl * 0.16 * pool; vec2 nn = mix(sl * 1.15 * cut, vec2(0.0), pool * (1.0 - 0.5 * dry)) + rip;
      normal = normalize(normal * mix(1.0, 0.0, cut) + N0 * cut + tU * nn.x + tV * nn.y); normal = normalize(normal - (tU * sl.x + tV * sl.y) * men * 0.8); cutCoat *= mix(1.0, 0.0, cut * (1.0 - pool)); cutGlow = blood * (0.25 + 0.55 * run2) * pool * lit * 0.55 + vec3(0.075, 0.003, 0.004) * men * 0.45;` : `
      diffuseColor.rgb *= 1.0 - 0.55 * halo; roughnessFactor = min(1.0, roughnessFactor + 0.2 * halo);
      { cutBare = smoothstep(56.5, 57.5, mm.x) * smoothstep(185.0, 184.0, mm.x) * smoothstep(1.2, 1.6, mm.y) * smoothstep(24.2, 23.8, mm.y); float red = cutBare * smoothstep(1.6, 2.6, diffuseColor.r / (max(diffuseColor.g, diffuseColor.b) + 0.004)), mat = 0.75 + 0.5 * step(0.5, cutH(floor(mm * 3.3))) * (1.0 - smoothstep(0.08, 0.25, px)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.011, 0.010, 0.014) * mat, red); }   // a painted stripe stops at the panel: the name lies in bare, matted steel
      // bright cut: the graver leaves clean steel; on a pale or gilded coat the same cut is rubbed with black
      vec3 bright = mix(vec3(0.50, 0.47, 0.56), vec3(0.055, 0.042, 0.065), pale); float tool = 0.5 + 0.5 * sin((mm.x + mm.y * 0.6) * 9.0 + 5.0 * gr) * (1.0 - smoothstep(0.06, 0.2, px)); lip *= 0.45 + 0.55 * smoothstep(0.35, 0.65, hand); diffuseColor.rgb = mix(diffuseColor.rgb, bright * 0.8, 0.8 * lip); metalnessFactor = mix(metalnessFactor, 1.0, lip * (1.0 - pale)); roughnessFactor = mix(roughnessFactor, 0.30, lip);
      float bot = smoothstep(0.42, 0.74, T.r) * (1.0 - 0.75 * far); vec3 wall = bright * (0.55 + 0.45 * tool) * (0.72 + 0.4 * hand), c = mix(wall, vec3(0.006, 0.004, 0.010), bot); cutIn = cut;
      diffuseColor.rgb = mix(diffuseColor.rgb, c, cut); metalnessFactor = mix(metalnessFactor, (1.0 - bot) * (1.0 - 0.7 * pale), cut); roughnessFactor = mix(roughnessFactor, mix(0.26, 0.55, bot), cut);
      normal = normalize(mix(normal, N0, cut) + (tU * sl.x + tV * sl.y) * 1.05 * cut); cutCoat = 1.0 - cut;
      // far down: smoke turning over, violet, only where the cut is deepest
      vec2 w1 = vec2(cutN(mm * 0.22 + vec2(uCutTime * 0.11, 2.0)), cutN(mm * 0.22 + vec2(7.0, -uCutTime * 0.09))); float sm = cutN(mm * 0.5 + w1 * 4.0 + uCutTime * 0.06), vein = pow(1.0 - abs(sm * 2.0 - 1.0), 4.0), wake = 0.10 + 0.90 * lit * lit * (3.0 - 2.0 * lit), in1 = smoothstep(0.62, 1.0, T.r + 0.25 * (sm - 0.5)); in1 *= in1;
      cutGlow = (vec3(0.085, 0.012, 0.24) * (0.10 + 1.5 * sm * sm) + vec3(0.22, 0.10, 0.38) * vein * (0.10 + 0.90 * lit)) * in1 * cut * wake * (0.92 + 0.08 * sin(uCutTime * 1.7 + mm.x * 0.05)) * mix(1.0, 1.7, lit) * (1.0 + 1.2 * far) * (1.0 + 1.5 * clamp(uCutW - 8.0, 0.0, 1.0)); cutGlow += c * (0.035 + 0.05 * far) * (1.0 - bot) * cut;`}
    } }`;
/**
 * Cuts the name `id` into the material m (any Mesh*Material of three; its own look stays, the cut takes the colour under it into account).
 * place: PLACES or { z, y, x, k }; pos: the varying (vec3) that holds the place in weapon space; where: a further GLSL condition, `&& …`; old: a cut with dried blood in it that never gives light. Call after everything else that patches m.
 */
export function carve(m, id, { place = PLACES[id], pos = 'vNP', where = '', old = false } = {}) {
  const E = engraving(id), prev = m.onBeforeCompile, key = m.customProgramCacheKey, U = { uCutT: { value: E.t }, uCutW: ENGRAVE[id], uCutTime: SKIN.time, uCutB: { value: E.bounds }, uCutS: { value: new THREE.Vector2(...E.size) }, uCutP: { value: new THREE.Vector4(place.z, place.y, place.x, place.k ?? 1) } };
  m.onBeforeCompile = function (sh, r) {
    prev?.call(this, sh, r); Object.assign(sh.uniforms, U);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${HEAD}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${CUT(id, pos, where, old)}`)
      .replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\n#ifdef USE_CLEARCOAT\n clearcoatNormal = normalize(mix(clearcoatNormal, normal, cutIn));\n#endif')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance = totalEmissiveRadiance * (1.0 - max(cutIn, cutBare)) + cutGlow;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\n material.clearcoat *= cutCoat;\n#endif');
  };
  m.customProgramCacheKey = function () { return `${key.call(this)}|cut-${id}-${pos}${where}${old ? '-old' : ''}`; }; return m;
}
