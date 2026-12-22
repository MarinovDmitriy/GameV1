// Procedural art for the locations: carved reliefs and ceiling frescoes are painted as three canvases — HEIGHT
// (grey, soft-bevelled shapes), PAINT (rgba pigment) and GOLD (gilding mask) — then baked per pixel into
// albedo (stone × cavity AO × pigment), an OpenGL normal map (Sobel of height) and ORM (R = AO, G = roughness,
// B = metalness; R = gilding mask used as the specular map, so torch light glints off the gold).
// Themes: monastery (saints, vine scrolls, bell mandala), ossuary (skull walls, bone mosaics), cathedral (burnt
// murals of angels and fire), cloister (star map, zodiac, moon phases).
import * as THREE from 'three';
import { makeRng } from '../../core/rng.js';

const TAU = Math.PI * 2;
export function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; }
export function tex(c, { srgb = true, repeat = false, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const g = (v) => `rgb(${v},${v},${v})`;
const smooth = (t) => t * t * (3 - 2 * t);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// Seamless value noise S×S (cells | S), fractal sum normalised ~0..1
function vnoise(W, H, cx, cy, rng, out, amp) {
  const lat = new Float32Array(cx * cy); for (let i = 0; i < lat.length; i++) lat[i] = rng.next();
  for (let y = 0; y < H; y++) {
    const fy = (y * cy) / H, j = Math.floor(fy), ty = smooth(fy - j), r0 = (j % cy) * cx, r1 = ((j + 1) % cy) * cx;
    for (let x = 0; x < W; x++) {
      const fx = (x * cx) / W, i = Math.floor(fx), tx = smooth(fx - i), i0 = i % cx, i1 = (i + 1) % cx;
      const a = lat[r0 + i0], b = lat[r0 + i1], c = lat[r1 + i0], d = lat[r1 + i1];
      out[y * W + x] += (a + (b - a) * tx + ((c + (d - c) * tx) - (a + (b - a) * tx)) * ty) * amp;
    }
  }
}
export function fbm(W, H, cells, oct, rng) {
  const out = new Float32Array(W * H); let amp = 1, tot = 0;
  const cy = Math.max(1, Math.round(cells * H / W));
  for (let o = 0; o < oct; o++) { vnoise(W, H, cells << o, cy << o, rng, out, amp); tot += amp; amp *= 0.5; }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  return out;
}

// ------------------------------------------------------------------ painter
// Layered painter: h = height ctx, p = pigment ctx, gd = gold ctx. `raise(path, v, bevel)` draws a soft-edged raised
// shape: blurred wide pass then a crisp inner pass (rounded carving look).
function painter(W, H) {
  const [hc, h] = canvas(W, H), [pc, p] = canvas(W, H), [gc, gd] = canvas(W, H);
  h.fillStyle = g(110); h.fillRect(0, 0, W, H);
  for (const c of [h, p, gd]) { c.lineCap = 'round'; c.lineJoin = 'round'; }
  const P = {
    W, H, h, p, gd, hc, pc, gc,
    // fill current path on height ctx at grey v with blur b (then sharper core)
    // canvas filters are far too slow on big CPU canvases: draw crisp shapes; bake() smooths the height field in JS
    raise(path, v) { h.fillStyle = g(v - 22); path(h); h.fill(); h.fillStyle = g(v); path(h, 0.86); h.fill(); },
    flat(path, v) { h.fillStyle = g(v); path(h); h.fill(); },
    stroke(path, v, w) { h.strokeStyle = g(v); h.lineWidth = w; path(h); h.stroke(); },
    paint(path, col, fill = true, w = 2) { p.save(); if (fill) { p.fillStyle = col; path(p); p.fill(); } else { p.strokeStyle = col; p.lineWidth = w; path(p); p.stroke(); } p.restore(); },
    gold(path, a = 1, fill = true, w = 2) { gd.save(); if (fill) { gd.fillStyle = `rgba(255,255,255,${a})`; path(gd); gd.fill(); } else { gd.strokeStyle = `rgba(255,255,255,${a})`; gd.lineWidth = w; path(gd); gd.stroke(); } gd.restore(); },
  };
  return P;
}
// path helpers (return functions taking (ctx, k) where k shrinks the shape a little for the crisp pass)
const circ = (x, y, r) => (c, k = 1) => { c.beginPath(); c.arc(x, y, r * (k === 1 ? 1 : (r - 2) / r), 0, TAU); };
const ell = (x, y, rx, ry, rot = 0) => (c, k = 1) => { c.beginPath(); c.ellipse(x, y, Math.max(0.5, rx - (1 - k) * 8), Math.max(0.5, ry - (1 - k) * 8), rot, 0, TAU); };
const rect = (x, y, w, hh) => (c, k = 1) => { const d = (1 - k) * 6; c.beginPath(); c.rect(x + d, y + d, Math.max(1, w - 2 * d), Math.max(1, hh - 2 * d)); };
const poly = (pts) => (c) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
// pointed (lancet) arch opening: base at y0, springing at ys, apex ya
function lancetPath(cx, y0, w, ys, ya) {
  return (c, k = 1) => {
    const d = (1 - k) * 7, hw = w / 2 - d;
    c.beginPath(); c.moveTo(cx - hw, y0 - d); c.lineTo(cx - hw, ys);
    c.quadraticCurveTo(cx - hw, ys - (ys - ya) * 0.55, cx, ya + d); c.quadraticCurveTo(cx + hw, ys - (ys - ya) * 0.55, cx + hw, ys);
    c.lineTo(cx + hw, y0 - d); c.closePath();
  };
}
function starPath(x, y, r0, r1, n, rot = 0) { return (c) => { c.beginPath(); for (let k = 0; k <= n * 2; k++) { const a = (k / (n * 2)) * TAU + rot, r = k % 2 ? r0 : r1; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); }; }

// ---- figures
// robed, hooded saint (s ≈ full figure height) standing at (x, foot y): halo, face, mantle over robe, hands or book
function saint(P, x, y, s, { halo = true, robe = 'rgba(120,40,40,0.55)', mantle = null, book = false, face = 'rgba(206,176,146,0.85)' } = {}) {
  const u = s / 100, hy = y - 84 * u;
  mantle = mantle || robe.replace(/rgba\((\d+),(\d+),(\d+)/, (m, r, g2, b) => `rgba(${(r * 0.55) | 0},${(g2 * 0.55) | 0},${(b * 0.55) | 0}`);
  if (halo) {
    P.raise(circ(x, hy, 20 * u), 146); P.gold(circ(x, hy, 20 * u), 0.9);
    P.stroke(circ(x, hy, 17 * u), 128, 1.2 * u + 0.8); P.gold(circ(x, hy, 17 * u), 0.5, false, 1);
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; P.gold((c) => { c.beginPath(); c.moveTo(x + Math.cos(a) * 21 * u, hy + Math.sin(a) * 21 * u); c.lineTo(x + Math.cos(a) * 26 * u, hy + Math.sin(a) * 26 * u); }, 0.6, false, 1.2 * u + 0.5); }
  }
  const body = (c, k = 1) => { const d = (1 - k) * 3; c.beginPath(); c.moveTo(x - 16 * u + d, y - 70 * u); c.quadraticCurveTo(x - 21 * u + d, y - 35 * u, x - 27 * u + d, y);
    for (let t = -27; t <= 27; t += 9) c.quadraticCurveTo(x + (t + 4.5) * u, y + 3 * u, x + Math.min(27, t + 9) * u - (t + 9 >= 27 ? d : 0), y);
    c.quadraticCurveTo(x + 21 * u - d, y - 35 * u, x + 16 * u - d, y - 70 * u); c.quadraticCurveTo(x, y - 76 * u + d, x - 16 * u + d, y - 70 * u); c.closePath(); };
  P.raise(body, 168); P.paint(body, robe);
  for (const f of [-12, -5, 2, 9, 15]) P.stroke((c) => { c.beginPath(); c.moveTo(x + f * 0.7 * u, y - 40 * u); c.quadraticCurveTo(x + f * 1.25 * u, y - 18 * u, x + f * 1.6 * u, y - 1 * u); }, 146, 1.3 * u + 0.5);
  // mantle: draped from the shoulders, open in front
  const man = (c, k = 1) => { const d = (1 - k) * 2.5; c.beginPath(); c.moveTo(x - 17 * u + d, y - 71 * u); c.quadraticCurveTo(x - 25 * u + d, y - 40 * u, x - 22 * u + d, y - 20 * u);
    c.quadraticCurveTo(x - 12 * u, y - 24 * u + d, x - 5 * u - d, y - 44 * u); c.lineTo(x + 5 * u + d, y - 44 * u); c.quadraticCurveTo(x + 12 * u, y - 24 * u + d, x + 22 * u - d, y - 20 * u);
    c.quadraticCurveTo(x + 25 * u - d, y - 40 * u, x + 17 * u - d, y - 71 * u); c.quadraticCurveTo(x, y - 78 * u + d, x - 17 * u + d, y - 71 * u); c.closePath(); };
  P.raise(man, 184); P.paint(man, mantle);
  P.gold((c) => { c.beginPath(); c.moveTo(x - 22 * u, y - 20 * u); c.quadraticCurveTo(x - 12 * u, y - 24 * u, x - 5 * u, y - 44 * u); c.moveTo(x + 22 * u, y - 20 * u); c.quadraticCurveTo(x + 12 * u, y - 24 * u, x + 5 * u, y - 44 * u); }, 0.55, false, 1.6 * u + 0.5);
  for (const f of [-1, 1]) P.stroke((c) => { c.beginPath(); c.moveTo(x + f * 12 * u, y - 66 * u); c.quadraticCurveTo(x + f * 18 * u, y - 46 * u, x + f * 17 * u, y - 26 * u); }, 160, 1.2 * u + 0.5);
  // hood framing the face
  P.raise(ell(x, hy + 1 * u, 12 * u, 14.5 * u), 178); P.paint(ell(x, hy + 1 * u, 12 * u, 14.5 * u), mantle);
  P.raise(ell(x, hy + 2.5 * u, 7 * u, 9 * u), 200); P.paint(ell(x, hy + 2.5 * u, 7 * u, 9 * u), face);
  for (const sx of [-1, 1]) P.paint(ell(x + sx * 2.8 * u, hy + 1.2 * u, 1.5 * u, 0.7 * u), 'rgba(30,20,16,0.8)');
  P.paint((c) => { c.beginPath(); c.moveTo(x, hy + 1.5 * u); c.lineTo(x, hy + 5.5 * u); }, 'rgba(90,60,40,0.6)', false, 0.6 * u + 0.4);
  P.paint((c) => { c.beginPath(); c.moveTo(x - 2 * u, hy + 7.5 * u); c.lineTo(x + 2 * u, hy + 7.5 * u); }, 'rgba(90,40,30,0.6)', false, 0.6 * u + 0.4);
  // hands / book at the chest
  if (book) { const b = rect(x - 9 * u, y - 58 * u, 18 * u, 13 * u); P.raise(b, 204); P.paint(b, 'rgba(90,28,20,0.75)'); P.gold(b, 0.7, false, 1.2 * u + 0.5); P.gold(rect(x - 1 * u, y - 56 * u, 2 * u, 9 * u), 0.8); }
  else { P.raise(ell(x, y - 54 * u, 7 * u, 6 * u), 198); P.paint(ell(x, y - 54 * u, 6 * u, 5 * u), face); }
}
function wing(P, x, y, s, dir, v = 168) {
  const u = s / 100;
  const path = (c) => { c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + dir * 30 * u, y - 40 * u, x + dir * 52 * u, y - 52 * u, x + dir * 62 * u, y - 70 * u);
    c.bezierCurveTo(x + dir * 52 * u, y - 30 * u, x + dir * 40 * u, y + 10 * u, x + dir * 22 * u, y + 40 * u); c.closePath(); };
  P.raise(path, v, 3);
  for (let f = 0; f < 6; f++) { const t = f / 6; P.stroke((c) => { c.beginPath(); c.moveTo(x + dir * (8 + 10 * t) * u, y + (30 - 50 * t) * u); c.quadraticCurveTo(x + dir * (30 + 20 * t) * u, y - (10 + 30 * t) * u, x + dir * (40 + 20 * t) * u, y - (28 + 36 * t) * u); }, v - 30, 1.2 * u + 0.5); }
}
function angel(P, x, y, s, robe) { wing(P, x - 6 * s / 100, y - 66 * s / 100, s, -1); wing(P, x + 6 * s / 100, y - 66 * s / 100, s, 1); saint(P, x, y, s, { robe, halo: true }); }
function skull(P, x, y, r, v = 190, eye = 70) {
  P.raise((c, k = 1) => { c.beginPath(); c.ellipse(x, y - r * 0.15, r * (k === 1 ? 1 : 0.9), r * 0.92 * (k === 1 ? 1 : 0.9), 0, 0, TAU); }, v, Math.max(1, r * 0.18));
  P.raise((c, k = 1) => { c.beginPath(); c.ellipse(x, y + r * 0.62, r * 0.5 * (k === 1 ? 1 : 0.85), r * 0.32, 0, 0, TAU); }, v - 14, Math.max(0.8, r * 0.12));
  for (const sx of [-1, 1]) P.flat(ell(x + sx * r * 0.36, y + r * 0.08, r * 0.24, r * 0.27), eye, Math.max(0.6, r * 0.06));
  P.flat(poly([[x, y + r * 0.3], [x - r * 0.1, y + r * 0.5], [x + r * 0.1, y + r * 0.5]]), eye + 20, 0.6);
  P.stroke((c) => { c.beginPath(); for (let t = -2; t <= 2; t++) { c.moveTo(x + t * r * 0.13, y + r * 0.55); c.lineTo(x + t * r * 0.13, y + r * 0.82); } }, v - 50, Math.max(0.8, r * 0.05), 0.4);
}
function bone(P, x0, y0, x1, y1, r, v = 186) {
  const a = Math.atan2(y1 - y0, x1 - x0);
  P.stroke((c) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); }, v - 6, r * 1.1, Math.max(0.8, r * 0.25));
  for (const [x, y] of [[x0, y0], [x1, y1]]) for (const s of [-1, 1]) {
    const ox = Math.cos(a + Math.PI / 2) * r * 0.6 * s, oy = Math.sin(a + Math.PI / 2) * r * 0.6 * s;
    P.raise(circ(x + ox, y + oy, r * 0.78), v, Math.max(0.6, r * 0.2));
  }
}
function crack(P, rng, x, y, len, steps, w = 1.5) {
  let a = rng.next() * TAU;
  const pts = [[x, y]]; for (let s = 0; s < steps; s++) { a += rng.range(-0.9, 0.9); x += Math.cos(a) * len; y += Math.sin(a) * len; pts.push([x, y]); }
  const path = (c) => { c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); };
  P.stroke(path, 70, w); P.paint(path, 'rgba(14,10,8,0.45)', false, Math.max(1, w * 0.7));
}
function inscription(P, rng, x, y, w, size, v = 70) {
  const glyphs = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ✠ᛝ';
  P.h.save(); P.h.font = `bold ${size}px serif`; P.h.textBaseline = 'middle'; P.h.fillStyle = g(v);
  for (let cx = x; cx < x + w - size * 0.6; cx += size * 0.72) P.h.fillText(glyphs[rng.int(0, glyphs.length - 1)], cx, y);
  P.h.restore();
}

// Separable wrap-around box blur, `passes` times (3 passes ≈ gaussian). Edge wrap via a padded row buffer.
function blur(src, W, H, r, passes) {
  const a = Float32Array.from(src), n = 2 * r + 1, inv = 1 / n, row = new Float32Array(W + 2 * r + 2), acc = new Float32Array(W), tmp = new Float32Array(W * H);
  const wrapY = (y) => ((y % H) + H) % H;
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < H; y++) {   // horizontal: padded row + running sum
      const o = y * W; for (let k = 0; k < W + 2 * r + 1; k++) row[k] = a[o + ((k - r) % W + W) % W];
      let s = 0; for (let k = 0; k < n; k++) s += row[k];
      for (let x = 0; x < W; x++) { tmp[o + x] = s * inv; s += row[x + n] - row[x]; }
    }
    acc.fill(0);                    // vertical: per-column running sums, walked row by row (cache friendly)
    for (let k = -r; k <= r; k++) { const o = wrapY(k) * W; for (let x = 0; x < W; x++) acc[x] += tmp[o + x]; }
    for (let y = 0; y < H; y++) {
      const o = y * W, add = wrapY(y + r + 1) * W, sub = wrapY(y - r) * W;
      for (let x = 0; x < W; x++) { a[o + x] = acc[x] * inv; acc[x] += tmp[add + x] - tmp[sub + x]; }
    }
  }
  return a;
}
// Downsample by f (box average) — the wide AO reference is computed at low resolution.
function down(src, W, H, f) {
  const w = W / f | 0, h = H / f | 0, out = new Float32Array(w * h), k = 1 / (f * f);
  for (let y = 0; y < H; y++) { const oy = (y / f | 0) * w, r = y * W; for (let x = 0; x < W; x++) out[oy + (x / f | 0)] += src[r + x] * k; }
  return out;
}

// ------------------------------------------------------------------ bake
// heightStrength: normal map steepness. stone: [r,g,b] 0..1 base colour. tint: overall multiplier.
function bake(P, { stone = [0.5, 0.48, 0.46], strength = 5, rng, grime = 0.35, goldCol = [0.86, 0.64, 0.28], repeat = false, emissiveFloor = 0, aoK = 2.2 }) {
  const { W, H } = P;
  const hd = P.h.getImageData(0, 0, W, H).data, pd = P.p.getImageData(0, 0, W, H).data, gdd = P.gd.getImageData(0, 0, W, H).data;
  const h0 = new Float32Array(W * H); for (let i = 0; i < h0.length; i++) h0[i] = hd[i * 4] / 255;
  const hs = blur(h0, W, H, 2, 2), F = 4, hbw = W / F | 0, hbh = H / F | 0, hb = blur(down(hs, W, H, F), hbw, hbh, 2, 3);   // bevel-smoothed height; wide cavity reference at 1/4 res
  const NW = W, N = fbm(Math.min(W, 512), Math.min(H, 512) | 0, 6, 3, rng), NS = Math.min(W, 512), NH = Math.min(H, 512) | 0;
  const [ac, ax] = canvas(W, H), [nc, nx] = canvas(W, H), [oc, ox] = canvas(W, H);
  const A = ax.createImageData(W, H), Nn = nx.createImageData(W, H), O = ox.createImageData(W, H);
  const ad = A.data, nd = Nn.data, od = O.data;
  for (let y = 0; y < H; y++) {
    const ym = ((y - 1 + H) % H) * W, yp = ((y + 1) % H) * W, yr = y * W, ny = ((y * NH / H) | 0) * NS;
    for (let x = 0; x < W; x++) {
      const i = yr + x, k = i * 4;
      const xm = (x - 1 + W) % W, xp = (x + 1) % W;
      const hv = hs[i], dx = hs[yr + xp] - hs[yr + xm], dy = hs[yp + x] - hs[ym + x];
      // normal (OpenGL: +Y up in texture space = towards smaller y in canvas)
      let nxv = -dx * strength, nyv = dy * strength, nz = 1; const L = Math.hypot(nxv, nyv, nz); nxv /= L; nyv /= L; nz /= L;
      nd[k] = (nxv * 0.5 + 0.5) * 255; nd[k + 1] = (nyv * 0.5 + 0.5) * 255; nd[k + 2] = (nz * 0.5 + 0.5) * 255; nd[k + 3] = 255;
      const cav = hv - hb[(y / F | 0) * hbw + (x / F | 0)], ao = clamp(1 + cav * aoK, 0.25, 1.25);
      const n = N[ny + ((x * NS / W) | 0)];
      const grain = 1 + (n - 0.5) * grime * 2 + ((i * 2654435761 >>> 0) % 1000 / 1000 - 0.5) * 0.08;
      let r = stone[0] * grain, gg = stone[1] * grain, b = stone[2] * grain;
      const pa = pd[k + 3] / 255 * (0.6 + 0.4 * n);   // pigment worn by the same grime noise
      if (pa > 0) { r += (pd[k] / 255 - r) * pa; gg += (pd[k + 1] / 255 - gg) * pa; b += (pd[k + 2] / 255 - b) * pa; }
      const ga = gdd[k + 3] / 255 * clamp(1.25 - n * 0.6, 0, 1);
      if (ga > 0) { r += (goldCol[0] * (0.85 + 0.3 * n) - r) * ga; gg += (goldCol[1] * (0.85 + 0.3 * n) - gg) * ga; b += (goldCol[2] - b) * ga; }
      const lit = ao * (0.78 + 0.32 * hv) + emissiveFloor;
      ad[k] = clamp(r * lit * 255, 0, 255); ad[k + 1] = clamp(gg * lit * 255, 0, 255); ad[k + 2] = clamp(b * lit * 255, 0, 255); ad[k + 3] = 255;
      od[k] = ga * 255;   // R = gilding mask (Phong specularMap), AO is already baked into the albedo od[k + 1] = (0.9 - ga * 0.55 - cav * 0.3) * 255; od[k + 2] = ga * 150; od[k + 3] = 255;
    }
  }
  ax.putImageData(A, 0, 0); nx.putImageData(Nn, 0, 0); ox.putImageData(O, 0, 0);
  return { map: tex(ac, { repeat }), normalMap: tex(nc, { srgb: false, repeat }), ormMap: tex(oc, { srgb: false, repeat }), canvas: ac };
}

// ------------------------------------------------------------------ wall reliefs
// Panel: 512×1024 portrait, used in the wall bay between pilasters (~8 m × 16 m). Frieze: 1024×256 tiling band.
export function reliefPanel(theme, seed = 7) {
  const W = 512, H = 1024, rng = makeRng(seed), P = painter(W, H);
  // shared frame: pointed niche, sunk, with a moulded border
  const niche = lancetPath(W / 2, H - 150, 330, 420, 150);
  P.raise(lancetPath(W / 2, H - 120, 420, 420, 90), 150, 5);   // moulding
  P.flat(niche, 78, 3);                                        // recess
  const st = (theme) => ({ monastery: [0.46, 0.43, 0.42], ossuary: [0.5, 0.47, 0.4], cathedral: [0.42, 0.33, 0.29], cloister: [0.42, 0.45, 0.5] }[theme]);
  if (theme === 'monastery') {
    // trefoil in the arch head, saint with book, two kneeling acolytes, vine border, inscription below
    for (const [ox, oy] of [[0, 220], [-34, 262], [34, 262]]) { P.raise(circ(W / 2 + ox, oy, 30), 104, 2); P.flat(circ(W / 2 + ox, oy, 22), 72, 1.5); }
    P.paint((c) => { c.beginPath(); c.rect(100, 300, 312, 600); }, 'rgba(40,46,96,0.45)');   // faded lapis ground in the niche
    for (let k = 0; k < 40; k++) { const x = rng.range(110, 400), y = rng.range(320, 860); P.gold(starPath(x, y, 1.5, 5, 4, rng.next()), 0.55); }
    saint(P, W / 2, 860, 470, { robe: 'rgba(130,38,40,0.6)', book: true });
    for (const s of [-1, 1]) {
      const x = W / 2 + s * 118;
      P.raise(ell(x, 818, 30, 44), 160, 3); P.paint(ell(x, 818, 30, 44), 'rgba(60,60,120,0.5)'); P.raise(circ(x - s * 6, 762, 14), 168, 2);
      P.raise(circ(x - s * 6, 762, 20), 128, 2); P.gold(circ(x - s * 6, 762, 20), 0.5, false, 3);
    }
    // vine scroll up the moulding
    for (const s of [-1, 1]) for (let y = 860; y > 300; y -= 46) {
      const x = W / 2 + s * 192; P.stroke((c) => { c.beginPath(); c.arc(x, y, 14, 0, Math.PI * 1.5); }, 175, 4); P.raise(ell(x + s * 10, y - 16, 7, 4, 0.6 * s), 182, 1.2);
    }
    P.raise(rect(40, H - 112, W - 80, 64), 150, 3); inscription(P, rng, 64, H - 80, W - 120, 36, 60); P.gold(rect(46, H - 108, W - 92, 4), 0.7);
  } else if (theme === 'ossuary') {
    // whole panel packed with skull rows behind the niche; niche holds a crowned skull over crossed femurs
    const rows = [];
    for (let y = 40; y < H - 40; y += 46) for (let x = (Math.floor(y / 46) % 2) * 23 + 10; x < W; x += 46) rows.push([x, y]);
    // clear area for niche: draw skulls everywhere then re-sink the niche
    for (const [x, y] of rows) skull(P, x, y, 20 + rng.range(-2, 2), 176 + rng.int(-10, 10), 52);
    P.raise(lancetPath(W / 2, H - 120, 420, 420, 90), 140, 5); P.flat(niche, 70, 3);
    P.paint(niche, 'rgba(20,40,36,0.5)');
    // bone garland around the arch
    for (let t = 0; t <= 1; t += 1 / 18) {
      const a = Math.PI * (1 - t), x = W / 2 + Math.cos(a) * 190, y = 430 - Math.sin(a) * 300;
      bone(P, x - 10, y - 10, x + 10, y + 10, 5, 200);
    }
    bone(P, 170, 760, 342, 620, 16, 205); bone(P, 342, 760, 170, 620, 16, 205);
    skull(P, W / 2, 560, 66, 214, 40);
    P.raise(poly([[W / 2 - 60, 486], [W / 2 - 40, 440], [W / 2 - 18, 476], [W / 2, 428], [W / 2 + 18, 476], [W / 2 + 40, 440], [W / 2 + 60, 486]]), 200, 2);
    P.gold(poly([[W / 2 - 60, 486], [W / 2 - 40, 440], [W / 2 - 18, 476], [W / 2, 428], [W / 2 + 18, 476], [W / 2 + 40, 440], [W / 2 + 60, 486]]), 0.8);
    P.raise(rect(60, 820, W - 120, 60), 150, 3); inscription(P, rng, 80, 850, W - 150, 34, 60);
  } else if (theme === 'cathedral') {
    // burnt mural: warrior angel with sword under a sunburst, flames rising from below, char holes
    P.paint((c) => { c.beginPath(); c.rect(90, 150, 332, 760); }, 'rgba(120,40,24,0.5)');
    for (let k = 0; k < 24; k++) { const a = Math.PI * (1.08 + k / 23 * 0.84); P.gold((c) => { c.beginPath(); c.moveTo(W / 2, 330); c.lineTo(W / 2 + Math.cos(a) * 200, 330 + Math.sin(a) * 200); }, 0.55, false, 3); }
    angel(P, W / 2, 830, 420, 'rgba(160,140,120,0.45)');
    P.raise(poly([[W / 2 + 22, 640], [W / 2 + 30, 640], [W / 2 + 34, 380], [W / 2 + 26, 360], [W / 2 + 18, 380]]), 205, 1.5);
    P.gold(poly([[W / 2 + 22, 640], [W / 2 + 30, 640], [W / 2 + 34, 380], [W / 2 + 26, 360], [W / 2 + 18, 380]]), 0.7);
    P.raise(rect(W / 2 + 4, 630, 44, 9), 205, 1);
    for (let k = 0; k < 9; k++) { const x = 110 + k * 36; P.raise((c) => { c.beginPath(); c.moveTo(x - 18, 900); c.quadraticCurveTo(x - 10, 820, x + rng.range(-6, 6), 760 - rng.range(0, 60)); c.quadraticCurveTo(x + 6, 830, x + 18, 900); c.closePath(); }, 150, 2); P.paint((c) => { c.beginPath(); c.moveTo(x - 18, 900); c.quadraticCurveTo(x - 10, 820, x, 770); c.quadraticCurveTo(x + 6, 830, x + 18, 900); c.closePath(); }, 'rgba(200,80,20,0.6)'); }
    // char: big soot blooms + burnt-through holes showing brick
    for (let k = 0; k < 7; k++) { const x = rng.range(80, W - 80), y = rng.range(150, H - 150), r = rng.range(40, 110), gr = P.p.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(8,6,5,0.9)'); gr.addColorStop(1, 'rgba(8,6,5,0)'); P.p.fillStyle = gr; P.p.beginPath(); P.p.arc(x, y, r, 0, TAU); P.p.fill(); }
    for (let k = 0; k < 3; k++) { const x = rng.range(120, W - 120), y = rng.range(250, H - 250); const pts = []; for (let s = 0; s < 10; s++) { const a = s / 10 * TAU, r = rng.range(18, 44); pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } P.flat(poly(pts), 60, 2); P.paint(poly(pts), 'rgba(70,30,22,0.9)'); }
    P.raise(rect(40, H - 112, W - 80, 64), 140, 3); inscription(P, rng, 64, H - 80, W - 120, 36, 50);
  } else {
    // cloister: zodiac wheel with constellation, crescent moon above, frost rime
    P.paint((c) => { c.beginPath(); c.rect(100, 160, 312, 740); }, 'rgba(26,36,80,0.6)');
    const cx = W / 2, cy = 560;
    P.raise(circ(cx, cy, 170), 150, 4); P.flat(circ(cx, cy, 150), 96, 2); P.gold(circ(cx, cy, 170), 0.5, false, 6);
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; P.stroke((c) => { c.beginPath(); c.moveTo(cx + Math.cos(a) * 150, cy + Math.sin(a) * 150); c.lineTo(cx + Math.cos(a) * 170, cy + Math.sin(a) * 170); }, 90, 3); }
    for (let k = 0; k < 72; k++) { const a = k / 72 * TAU; P.stroke((c) => { c.beginPath(); c.moveTo(cx + Math.cos(a) * 140, cy + Math.sin(a) * 140); c.lineTo(cx + Math.cos(a) * 150, cy + Math.sin(a) * 150); }, 140, 1.5); }
    const pts = Array.from({ length: 7 }, () => [cx + rng.range(-100, 100), cy + rng.range(-100, 100)]);
    P.gold((c) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); }, 0.55, false, 2);
    for (const [x, y] of pts) { P.raise(starPath(x, y, 4, 12, 4), 200, 1); P.gold(starPath(x, y, 4, 12, 4), 0.95); }
    for (let k = 0; k < 60; k++) { const x = rng.range(110, 400), y = rng.range(180, 880); if (Math.hypot(x - cx, y - cy) < 175) continue; P.gold(circ(x, y, rng.range(1, 2.6)), 0.8); }
    // crescent
    P.raise(circ(cx, 290, 48), 196, 2); P.flat(circ(cx + 20, 280, 42), 96, 2); P.gold(circ(cx, 290, 48), 0.6);
    P.paint(circ(cx + 20, 280, 42), 'rgba(26,36,80,0.6)');
    P.raise(rect(40, H - 112, W - 80, 64), 150, 3); inscription(P, rng, 64, H - 80, W - 120, 36, 60);
  }
  // weathering cracks over everything
  for (let k = 0; k < 7; k++) crack(P, rng, rng.range(0, W), rng.range(0, H), rng.range(10, 22), 10, 1.4);
  return bake(P, { stone: st(theme), strength: 6, rng, goldCol: theme === 'ossuary' ? [0.6, 0.75, 0.62] : [0.86, 0.64, 0.28] });
}

export function reliefFrieze(theme, seed = 11) {
  const W = 1024, H = 256, rng = makeRng(seed), P = painter(W, H);
  const wrap = (fn) => { for (const o of [-W, 0, W]) fn(o); };
  // top and bottom mouldings with dog-tooth
  P.raise(rect(-20, 0, W + 40, 26), 165, 3); P.raise(rect(-20, H - 26, W + 40, 26), 165, 3);
  for (let x = 0; x < W; x += 32) { P.raise(poly([[x, 26], [x + 32, 26], [x + 16, 42]]), 150, 1.2); P.raise(poly([[x, H - 26], [x + 32, H - 26], [x + 16, H - 42]]), 150, 1.2); }
  const st = { monastery: [0.45, 0.42, 0.41], ossuary: [0.52, 0.49, 0.42], cathedral: [0.4, 0.31, 0.27], cloister: [0.4, 0.43, 0.49] }[theme];
  if (theme === 'monastery') {
    // blind arcade with saints alternating with rosettes; gilt inscription band
    for (let i = 0; i < 8; i++) wrap((o) => {
      const x = o + i * 128 + 64;
      P.flat(lancetPath(x, 218, 96, 110, 54), 80, 2); P.stroke(lancetPath(x, 218, 104, 108, 48), 160, 6, 2);
      if (i % 2) saint(P, x, 214, 150, { robe: i % 4 === 1 ? 'rgba(120,36,36,0.55)' : 'rgba(40,44,110,0.55)', book: i % 4 === 3 });
      else { P.raise(circ(x, 140, 34), 168, 2); P.raise(starPath(x, 140, 12, 30, 8, i), 196, 1.2); P.gold(circ(x, 140, 9), 0.9); P.paint(circ(x, 140, 30), 'rgba(110,30,34,0.35)'); }
      P.raise(rect(x + 56, 60, 14, 160), 170, 2);
    });
    P.gold(rect(0, 4, W, 6), 0.6);
  } else if (theme === 'ossuary') {
    for (let i = 0; i < 16; i++) wrap((o) => { const x = o + i * 64 + 32; skull(P, x, 88, 22, 196, 48); });
    for (let i = 0; i < 16; i++) wrap((o) => { const x = o + i * 64; bone(P, x + 6, 150, x + 58, 150, 9, 192); bone(P, x + 10, 186, x + 54, 202, 8, 182); });
    P.paint(rect(0, 26, W, H - 52), 'rgba(30,60,52,0.25)');
  } else if (theme === 'cathedral') {
    // procession of winged figures through flames, heavily charred
    for (let i = 0; i < 8; i++) wrap((o) => { const x = o + i * 128 + 64; if (i % 2) angel(P, x, 214, 130, 'rgba(170,120,80,0.4)'); else saint(P, x, 214, 150, { robe: 'rgba(140,40,24,0.5)' }); });
    for (let i = 0; i < 32; i++) wrap((o) => { const x = o + i * 32 + 16; P.raise((c) => { c.beginPath(); c.moveTo(x - 14, 228); c.quadraticCurveTo(x - 6, 200, x, 170 - (i % 3) * 12); c.quadraticCurveTo(x + 6, 200, x + 14, 228); c.closePath(); }, 150, 1.5); P.paint((c) => { c.beginPath(); c.moveTo(x - 14, 228); c.quadraticCurveTo(x - 6, 200, x, 175); c.quadraticCurveTo(x + 6, 200, x + 14, 228); c.closePath(); }, 'rgba(210,90,30,0.55)'); });
    for (let k = 0; k < 12; k++) { const x = rng.range(0, W), y = rng.range(40, 220), r = rng.range(30, 90), gr = P.p.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(6,5,4,0.92)'); gr.addColorStop(1, 'rgba(6,5,4,0)'); P.p.fillStyle = gr; P.p.beginPath(); P.p.arc(x, y, r, 0, TAU); P.p.fill(); }
  } else {
    // moon phases between star rosettes
    for (let i = 0; i < 8; i++) wrap((o) => {
      const x = o + i * 128 + 64, ph = (i / 8) * TAU;
      P.raise(circ(x, 128, 44), 140, 3); P.flat(circ(x, 128, 38), 100, 1.5);
      P.raise(circ(x, 128, 30), 196, 1.5); P.gold(circ(x, 128, 30), 0.7);
      P.flat(circ(x + Math.cos(ph) * 34, 128, 30), 100, 1.5); P.paint(circ(x + Math.cos(ph) * 34, 128, 30), 'rgba(26,36,80,0.7)');
      P.raise(starPath(x + 64, 128, 5, 16, 4), 190, 1); P.gold(starPath(x + 64, 128, 5, 16, 4), 0.9);
    });
    P.paint(rect(0, 26, W, H - 52), 'rgba(26,36,80,0.35)');
  }
  for (let k = 0; k < 6; k++) crack(P, rng, rng.range(0, W), rng.range(30, H - 30), rng.range(8, 16), 8, 1.2);
  return bake(P, { stone: st, strength: 5, rng, repeat: true, goldCol: theme === 'ossuary' ? [0.6, 0.75, 0.62] : [0.86, 0.64, 0.28] });
}

// ------------------------------------------------------------------ ceiling fresco atlas
// 2048² = 4×4 cells of 512. Cells 0..11: bay designs; cells 10,11,14,15 (bottom-right 2×2) form the central medallion.
// Vault UVs pick cells per bay (see shell.js). Albedo doubles as the emissive map so the vault reads in the dark.
export const ATLAS = { cells: 4, medallion: [2, 2] };   // medallion occupies cells cx 2..3, cy 2..3
export function frescoAtlas(theme, seed = 21) {
  const S = 1536, C = 384, U = C / 512, rng = makeRng(seed), P = painter(S, S);   // designs are authored in 512-unit cells
  P.h.fillStyle = g(120); P.h.fillRect(0, 0, S, S);
  const pal = {
    monastery: { ground: ['rgba(40,46,100,0.7)', 'rgba(110,34,36,0.6)', 'rgba(60,40,30,0.5)'], robe: ['rgba(130,36,40,0.7)', 'rgba(40,50,120,0.7)', 'rgba(70,90,60,0.6)'], stone: [0.52, 0.45, 0.38] },
    ossuary: { ground: ['rgba(18,40,40,0.7)', 'rgba(40,34,26,0.6)', 'rgba(14,30,34,0.7)'], robe: ['rgba(40,80,70,0.6)', 'rgba(70,60,40,0.6)'], stone: [0.5, 0.48, 0.4] },
    cathedral: { ground: ['rgba(110,26,18,0.75)', 'rgba(60,20,14,0.7)', 'rgba(140,60,20,0.6)'], robe: ['rgba(200,150,90,0.55)', 'rgba(150,40,30,0.6)'], stone: [0.42, 0.32, 0.27] },
    cloister: { ground: ['rgba(18,28,72,0.85)', 'rgba(24,34,84,0.85)', 'rgba(14,22,60,0.85)'], robe: ['rgba(60,70,130,0.6)'], stone: [0.42, 0.44, 0.5] },
  }[theme];
  const cell = (ci, cj, fn) => { for (const c of [P.h, P.p, P.gd]) { c.save(); c.translate(ci * C, cj * C); c.scale(U, U); c.beginPath(); c.rect(0, 0, 512, 512); c.clip(); } fn(); for (const c of [P.h, P.p, P.gd]) c.restore(); };
  const frame = (k) => {
    const C = 512;
    P.paint(rect(0, 0, C, C), pal.ground[k % pal.ground.length]);
    P.raise(rect(0, 0, C, 22), 170, 3); P.raise(rect(0, C - 22, C, 22), 170, 3); P.raise(rect(0, 0, 22, C), 170, 3); P.raise(rect(C - 22, 0, 22, C), 170, 3);
    P.gold(rect(22, 22, C - 44, 4), 0.7); P.gold(rect(22, C - 26, C - 44, 4), 0.7); P.gold(rect(22, 22, 4, C - 44), 0.7); P.gold(rect(C - 26, 22, 4, C - 44), 0.7);
    for (let t = 34; t < C - 34; t += 24) for (const [x, y, r] of [[t, 36, 0], [t, C - 36, Math.PI], [36, t, -Math.PI / 2], [C - 36, t, Math.PI / 2]]) { P.paint(starPath(x, y, 3, 8, 4, r), 'rgba(200,170,110,0.35)'); }
  };
  const designs = {
    monastery: [
      (k) => { frame(k); P.paint(ell(256, 256, 150, 220), 'rgba(200,160,80,0.25)'); P.gold(ell(256, 256, 150, 220), 0.6, false, 5); saint(P, 256, 430, 330, { robe: pal.robe[k % 3], book: k % 2 === 0 }); },
      (k) => { frame(k); for (let r = 0; r < 4; r++) { P.stroke(circ(256, 256, 60 + r * 50), 160, 6, 2); } P.raise(starPath(256, 256, 60, 180, 8, k), 170, 3); P.gold(starPath(256, 256, 40, 120, 8, k), 0.65); P.paint(starPath(256, 256, 60, 180, 8, k), pal.robe[k % 3]); P.raise(circ(256, 256, 34), 210, 2); P.gold(circ(256, 256, 34), 0.9); for (let a = 0; a < 16; a++) { const t = a / 16 * TAU; P.raise(ell(256 + Math.cos(t) * 205, 256 + Math.sin(t) * 205, 20, 10, t), 180, 1.5); P.paint(ell(256 + Math.cos(t) * 205, 256 + Math.sin(t) * 205, 20, 10, t), pal.robe[(a + k) % 3]); } },
      (k) => { frame(k); angel(P, 256, 450, 300, pal.robe[k % 3]); for (let n = 0; n < 30; n++) P.gold(starPath(rng.range(40, 470), rng.range(40, 200), 2, 7, 4), 0.7); },
      (k) => { frame(k); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + Math.PI / 4; P.raise(circ(256 + Math.cos(a) * 120, 256 + Math.sin(a) * 120, 70), 160, 3); P.paint(circ(256 + Math.cos(a) * 120, 256 + Math.sin(a) * 120, 64), pal.robe[(i + k) % 3]); P.gold(circ(256 + Math.cos(a) * 120, 256 + Math.sin(a) * 120, 70), 0.6, false, 4); P.raise(circ(256 + Math.cos(a) * 120, 256 + Math.sin(a) * 120, 22), 200, 2); } P.raise(starPath(256, 256, 20, 60, 4, Math.PI / 4), 205, 2); P.gold(starPath(256, 256, 20, 60, 4, Math.PI / 4), 0.85); },
    ],
    ossuary: [
      (k) => { frame(k); for (let r = 0; r < 3; r++) { const n = 10 + r * 6, R = 80 + r * 62; for (let i = 0; i < n; i++) { const a = i / n * TAU; skull(P, 256 + Math.cos(a) * R, 256 + Math.sin(a) * R, 16 - r * 1.5, 190, 50); } } skull(P, 256, 256, 46, 214, 40); },
      (k) => { frame(k); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; bone(P, 256 + Math.cos(a) * 50, 256 + Math.sin(a) * 50, 256 + Math.cos(a) * 200, 256 + Math.sin(a) * 200, 9, 190); } P.raise(circ(256, 256, 44), 200, 2); P.gold(circ(256, 256, 44), 0.5, false, 5); skull(P, 256, 256, 30, 220, 40); },
      (k) => { frame(k); for (let y = 60; y < 470; y += 40) for (let x = 60 + ((y / 40) % 2) * 20; x < 470; x += 40) skull(P, x, y, 15, 178 + rng.int(-8, 8), 50); P.flat(circ(256, 256, 90), 96, 3); P.paint(circ(256, 256, 90), 'rgba(10,26,24,0.8)'); bone(P, 196, 316, 316, 196, 12, 210); bone(P, 196, 196, 316, 316, 12, 210); },
      (k) => { frame(k); for (let i = 0; i < 6; i++) { const y = 70 + i * 74; for (let x = 50; x < 470; x += 64) bone(P, x, y, x + 50, y + (i % 2 ? 18 : -18), 8, 186); } P.raise(rect(196, 196, 120, 120), 170, 3); P.gold(rect(196, 196, 120, 120), 0.5, false, 4); skull(P, 256, 256, 34, 214, 40); },
    ],
    cathedral: [
      (k) => { frame(k); angel(P, 256, 460, 320, pal.robe[k % 2]); for (let n = 0; n < 7; n++) { const x = 60 + n * 65; P.paint((c) => { c.beginPath(); c.moveTo(x - 30, 512); c.quadraticCurveTo(x - 12, 420, x, 330 - rng.range(0, 60)); c.quadraticCurveTo(x + 12, 420, x + 30, 512); c.closePath(); }, 'rgba(230,110,30,0.55)'); } },
      (k) => { frame(k); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; P.gold((c) => { c.beginPath(); c.moveTo(256, 256); c.lineTo(256 + Math.cos(a) * 230, 256 + Math.sin(a) * 230); }, 0.6, false, i % 2 ? 3 : 7); } P.raise(circ(256, 256, 70), 200, 3); P.paint(circ(256, 256, 70), 'rgba(220,120,40,0.6)'); P.flat(ell(256, 256, 40, 18), 90, 2); P.raise(circ(256, 256, 14), 220, 1); P.paint(circ(256, 256, 14), 'rgba(20,6,4,0.9)'); },
      (k) => { frame(k); saint(P, 256, 450, 320, { robe: pal.robe[(k + 1) % 2] }); for (let i = 0; i < 3; i++) { const x = 90 + i * 166; P.raise((c) => { c.beginPath(); c.moveTo(x - 20, 120); c.lineTo(x + 30, 60); c.lineTo(x + 34, 70); c.lineTo(x - 14, 128); c.closePath(); }, 190, 1.5); P.gold((c) => { c.beginPath(); c.moveTo(x - 20, 120); c.lineTo(x + 30, 60); c.lineTo(x + 34, 70); c.lineTo(x - 14, 128); c.closePath(); }, 0.8); } },
      (k) => { frame(k); for (let r = 0; r < 3; r++) P.stroke(circ(256, 256, 80 + r * 60), 160, 8, 2); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; wing(P, 256 + Math.cos(a) * 40, 256 + Math.sin(a) * 40, 160, Math.cos(a) > 0 ? 1 : -1, 175); } P.raise(circ(256, 256, 40), 205, 2); P.gold(circ(256, 256, 40), 0.8); },
    ],
    cloister: [
      (k) => { frame(k); const pts = Array.from({ length: 9 }, () => [rng.range(70, 440), rng.range(70, 440)]); P.gold((c) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); }, 0.5, false, 2); for (const [x, y] of pts) { P.raise(starPath(x, y, 4, 13, 4), 205, 1); P.gold(starPath(x, y, 4, 13, 4), 0.95); } for (let n = 0; n < 120; n++) P.gold(circ(rng.range(30, 480), rng.range(30, 480), rng.range(0.8, 2.4)), rng.range(0.4, 0.9)); },
      (k) => { frame(k); P.stroke(circ(256, 256, 200), 170, 6, 2); P.stroke(circ(256, 256, 150), 160, 3, 1); P.gold(circ(256, 256, 200), 0.5, false, 4); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; P.stroke((c) => { c.beginPath(); c.moveTo(256 + Math.cos(a) * 150, 256 + Math.sin(a) * 150); c.lineTo(256 + Math.cos(a) * 200, 256 + Math.sin(a) * 200); }, 160, 3); P.raise(circ(256 + Math.cos(a + 0.26) * 175, 256 + Math.sin(a + 0.26) * 175, 9), 200, 1); P.gold(circ(256 + Math.cos(a + 0.26) * 175, 256 + Math.sin(a + 0.26) * 175, 9), 0.8); } P.raise(circ(256, 256, 60), 196, 2); P.gold(circ(256, 256, 60), 0.7); P.flat(circ(282, 246, 52), 100, 2); P.paint(circ(282, 246, 52), pal.ground[0]); },
      (k) => { frame(k); for (let r = 0; r < 5; r++) P.gold(ell(256, 256, 60 + r * 40, 30 + r * 22, k * 0.4), 0.45, false, 2); P.raise(circ(256, 256, 28), 210, 2); P.gold(circ(256, 256, 28), 0.95); for (let r = 0; r < 5; r++) { const a = rng.next() * TAU; P.raise(circ(256 + Math.cos(a) * (60 + r * 40), 256 + Math.sin(a) * (30 + r * 22), 8), 200, 1); P.paint(circ(256 + Math.cos(a) * (60 + r * 40), 256 + Math.sin(a) * (30 + r * 22), 8), 'rgba(160,170,210,0.8)'); } for (let n = 0; n < 80; n++) P.gold(circ(rng.range(30, 480), rng.range(30, 480), rng.range(0.8, 2)), 0.6); },
      (k) => { frame(k); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; P.raise(circ(256 + Math.cos(a) * 160, 256 + Math.sin(a) * 160, 34), 150, 2); P.raise(circ(256 + Math.cos(a) * 160, 256 + Math.sin(a) * 160, 26), 196, 1.5); P.gold(circ(256 + Math.cos(a) * 160, 256 + Math.sin(a) * 160, 26), 0.6); P.flat(circ(256 + Math.cos(a) * 160 + Math.cos(i / 8 * TAU) * 22, 256 + Math.sin(a) * 160, 24), 100, 1.5); P.paint(circ(256 + Math.cos(a) * 160 + Math.cos(i / 8 * TAU) * 22, 256 + Math.sin(a) * 160, 24), pal.ground[1]); } P.raise(starPath(256, 256, 30, 90, 8), 200, 2); P.gold(starPath(256, 256, 30, 90, 8), 0.85); },
    ],
  }[theme];
  // 12 bay cells (skip the 2×2 medallion block)
  let k = 0;
  for (let cj = 0; cj < 4; cj++) for (let ci = 0; ci < 4; ci++) {
    if (ci >= 2 && cj >= 2) continue;
    cell(ci, cj, () => designs[k % designs.length](k)); k++;
  }
  // central medallion (1024² over cells 2..3 × 2..3)
  for (const c of [P.h, P.p, P.gd]) { c.save(); c.translate(2 * C, 2 * C); c.scale(U, U); c.beginPath(); c.rect(0, 0, 1024, 1024); c.clip(); }
  const M = 512;
  P.paint(rect(0, 0, 1024, 1024), pal.ground[0]);
  for (let n = 0; n < 220; n++) { const x = rng.range(20, 1004), y = rng.range(20, 1004); if (Math.hypot(x - M, y - M) < 470) continue; P.gold(starPath(x, y, 1.5, rng.range(4, 8), 4, rng.next()), 0.6); }
  for (let ring = 0; ring < 6; ring++) {
    const r = 90 + ring * 66, n = 8 + ring * 4;
    P.stroke(circ(M, M, r), 170, ring === 5 ? 14 : 8, 2.5); P.gold(circ(M, M, r), 0.6, false, ring === 5 ? 5 : 3);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + (ring % 2) * Math.PI / n, x = M + Math.cos(a) * (r + 33), y = M + Math.sin(a) * (r + 33);
      if (theme === 'ossuary' && ring % 2 === 0) skull(P, x, y, 16, 196, 46);
      else if (theme === 'ossuary') bone(P, x - Math.cos(a) * 18, y - Math.sin(a) * 18, x + Math.cos(a) * 18, y + Math.sin(a) * 18, 7, 190);
      else if (theme === 'cloister' && ring % 2) { P.raise(starPath(x, y, 5, 16, 4, a), 205, 1.2); P.gold(starPath(x, y, 5, 16, 4, a), 0.9); }
      else { P.raise(ell(x, y, 22, 11, a), 176, 2); P.paint(ell(x, y, 22, 11, a), pal.robe[(i + ring) % pal.robe.length]); if ((i + ring) % 3 === 0) P.gold(ell(x, y, 22, 11, a), 0.7); }
    }
  }
  P.raise(starPath(M, M, 160, 300, 12), 150, 3); P.gold(starPath(M, M, 160, 300, 12), 0.35, false, 3);
  P.raise(circ(M, M, 80), 205, 3); P.gold(circ(M, M, 80), 0.9);
  if (theme === 'ossuary') skull(P, M, M, 60, 225, 40);
  else if (theme === 'cloister') { P.flat(circ(M + 34, M - 14, 70), 110, 2); P.paint(circ(M + 34, M - 14, 70), pal.ground[0]); P.gd.save(); P.gd.globalCompositeOperation = 'destination-out'; P.gd.beginPath(); P.gd.arc(M + 34, M - 14, 70, 0, TAU); P.gd.fill(); P.gd.restore(); }
  else {
    // bell sigil (the game's emblem)
    const bell = (c) => { c.beginPath(); c.moveTo(M, M - 52); c.bezierCurveTo(M + 34, M - 50, M + 30, M + 10, M + 46, M + 30); c.lineTo(M - 46, M + 30); c.bezierCurveTo(M - 30, M + 10, M - 34, M - 50, M, M - 52); c.closePath(); };
    P.raise(bell, 230, 2); P.paint(bell, 'rgba(30,20,16,0.85)'); P.gd.save(); P.gd.globalCompositeOperation = 'destination-out'; bell(P.gd); P.gd.fill(); P.gd.restore();
    P.raise(circ(M, M + 42, 10), 230, 1); P.paint(circ(M, M + 42, 10), 'rgba(30,20,16,0.85)');
  }
  for (const c of [P.h, P.p, P.gd]) c.restore();
  // ageing: flaking (plaster patches), water stains, cracks
  for (let n = 0; n < 90; n++) {
    const x = rng.next() * S, y = rng.next() * S, r = rng.range(5, 24), pts = [];
    for (let s = 0; s < 9; s++) { const a = (s / 9) * TAU, rr = r * rng.range(0.6, 1.2); pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
    P.flat(poly(pts), 104, 1); P.p.fillStyle = theme === 'cathedral' ? 'rgba(14,10,8,0.85)' : 'rgba(120,104,84,0.6)'; poly(pts)(P.p); P.p.fill();
    P.gd.save(); P.gd.globalCompositeOperation = 'destination-out'; poly(pts)(P.gd); P.gd.fill(); P.gd.restore();
  }
  for (let n = 0; n < 22; n++) crack(P, rng, rng.next() * S, rng.next() * S, rng.range(10, 24), 12, 1.5);
  if (theme === 'cathedral') for (let n = 0; n < 26; n++) { const x = rng.next() * S, y = rng.next() * S, r = rng.range(60, 220), gr = P.p.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(6,4,3,0.95)'); gr.addColorStop(0.6, 'rgba(10,6,4,0.6)'); gr.addColorStop(1, 'rgba(10,6,4,0)'); P.p.fillStyle = gr; P.p.beginPath(); P.p.arc(x, y, r, 0, TAU); P.p.fill(); }
  if (theme === 'ossuary') for (let n = 0; n < 30; n++) { const x = rng.next() * S, y = rng.next() * S, r = rng.range(40, 160), gr = P.p.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(30,70,56,0.5)'); gr.addColorStop(1, 'rgba(30,70,56,0)'); P.p.fillStyle = gr; P.p.beginPath(); P.p.arc(x, y, r, 0, TAU); P.p.fill(); }
  return bake(P, { stone: pal.stone, strength: 4, rng, grime: 0.4, goldCol: theme === 'ossuary' ? [0.62, 0.78, 0.66] : theme === 'cloister' ? [0.92, 0.8, 0.5] : [0.9, 0.66, 0.28], aoK: 1.8 });
}

// ------------------------------------------------------------------ misc textures
// Tinted soft glow (additive halos for flames of any colour).
export function glowTex(hex = 0xffa048) {
  const S = 128, [c, x] = canvas(S), img = x.createImageData(S, S), d = img.data, e = Math.exp(-4.2), col = new THREE.Color(hex);
  for (let y = 0; y < S; y++) for (let xx = 0; xx < S; xx++) {
    const r = Math.hypot(xx + 0.5 - S / 2, y + 0.5 - S / 2) / (S / 2), k = (y * S + xx) * 4;
    const a = r >= 1 ? 0 : (Math.exp(-r * r * 4.2) - e) / (1 - e) * (1 - r ** 4), t = Math.min(1, r * 2.4);
    d[k] = 255 * (col.r + (1 - col.r) * (1 - t) * 0.85); d[k + 1] = 255 * (col.g + (1 - col.g) * (1 - t) * 0.85); d[k + 2] = 255 * (col.b + (1 - col.b) * (1 - t) * 0.85); d[k + 3] = a * 235;
  }
  x.putImageData(img, 0, 0); return tex(c, { aniso: 1 });
}

// Sky for open roofs: inside-of-sphere equirect canvas — gradient, stars, moon disc + halo, cloud bands.
export function skyTex({ top = '#05060c', horizon = '#1a2240', moon = '#e8ecff', moonGlow = 'rgba(160,190,255,0.35)', moonAz = 0.3, moonEl = 0.55, clouds = 'rgba(30,36,60,0.5)', stars = 900, seed = 5, aurora = null } = {}) {
  const W = 2048, H = 1024, rng = makeRng(seed), [c, x] = canvas(W, H);
  const gr = x.createLinearGradient(0, 0, 0, H / 2); gr.addColorStop(0, top); gr.addColorStop(1, horizon); x.fillStyle = gr; x.fillRect(0, 0, W, H);
  for (let n = 0; n < stars; n++) { const y = Math.pow(rng.next(), 1.6) * H * 0.48, sx = rng.next() * W, r = rng.next() < 0.05 ? 1.6 : 0.8; x.fillStyle = `rgba(255,255,255,${rng.range(0.25, 1) * (1 - y / (H * 0.5))})`; x.fillRect(sx, y, r, r); }
  if (aurora) for (let b = 0; b < 3; b++) { x.save(); x.globalCompositeOperation = 'lighter'; for (let s = 0; s < W; s += 6) { const y = H * (0.2 + b * 0.05) + Math.sin(s * 0.004 + b) * 40 + Math.sin(s * 0.011) * 18, gg = x.createLinearGradient(0, y - 90, 0, y + 10); gg.addColorStop(0, 'rgba(0,0,0,0)'); gg.addColorStop(1, aurora); x.fillStyle = gg; x.fillRect(s, y - 90, 6, 100); } x.restore(); }
  for (let n = 0; n < 60; n++) { const y = rng.range(H * 0.18, H * 0.5), sx = rng.next() * W, w = rng.range(120, 420), h = rng.range(10, 34); const cg = x.createRadialGradient(sx, y, 0, sx, y, w); cg.addColorStop(0, clouds); cg.addColorStop(1, 'rgba(0,0,0,0)'); x.save(); x.scale(1, h / w); x.fillStyle = cg; x.beginPath(); x.arc(sx, y * w / h, w, 0, TAU); x.fill(); x.restore(); }
  const mx = moonAz * W, my = (0.5 - moonEl / Math.PI) * H, mr = 34;
  const hg = x.createRadialGradient(mx, my, mr * 0.8, mx, my, mr * 7); hg.addColorStop(0, moonGlow); hg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = hg; x.fillRect(mx - mr * 8, my - mr * 8, mr * 16, mr * 16);
  x.fillStyle = moon; x.beginPath(); x.arc(mx, my, mr, 0, TAU); x.fill();
  for (let n = 0; n < 9; n++) { x.fillStyle = 'rgba(0,0,0,0.12)'; x.beginPath(); x.arc(mx + rng.range(-20, 20), my + rng.range(-20, 20), rng.range(4, 12), 0, TAU); x.fill(); }
  x.fillStyle = '#000'; x.fillRect(0, H * 0.5, W, H * 0.5);
  return tex(c, { aniso: 1 });
}

// Tileable water ripple normal map (two octaves of soft rings) — scrolled in the water shader.
export function waterNormal(seed = 3) {
  const S = 256, rng = makeRng(seed), N = fbm(S, S, 8, 3, rng), [c, x] = canvas(S), img = x.createImageData(S, S), d = img.data;
  for (let y = 0; y < S; y++) for (let xx = 0; xx < S; xx++) {
    const i = y * S + xx, dx = N[y * S + (xx + 1) % S] - N[y * S + (xx - 1 + S) % S], dy = N[((y + 1) % S) * S + xx] - N[((y - 1 + S) % S) * S + xx];
    let nx = -dx * 10, ny = dy * 10, nz = 1; const L = Math.hypot(nx, ny, nz); d[i * 4] = (nx / L * 0.5 + 0.5) * 255; d[i * 4 + 1] = (ny / L * 0.5 + 0.5) * 255; d[i * 4 + 2] = (nz / L * 0.5 + 0.5) * 255; d[i * 4 + 3] = 255;
  }
  x.putImageData(img, 0, 0); return tex(c, { srgb: false, repeat: true, aniso: 4 });
}

// Small equirect environment for metals / gilding / wet floors (auto-PMREM'd by three when used as envMap).
export function envTex({ sky = '#1a1830', ground = '#0c0a08', spot = '#ffb060', spots = 10, seed = 9 } = {}) {
  const W = 256, H = 128, rng = makeRng(seed), [c, x] = canvas(W, H);
  const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, sky); gr.addColorStop(0.5, sky); gr.addColorStop(0.52, ground); gr.addColorStop(1, ground); x.fillStyle = gr; x.fillRect(0, 0, W, H);
  for (let n = 0; n < spots; n++) { const sx = rng.next() * W, sy = rng.range(H * 0.3, H * 0.5), r = rng.range(3, 8), sg = x.createRadialGradient(sx, sy, 0, sx, sy, r * 3); sg.addColorStop(0, spot); sg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = sg; x.fillRect(sx - r * 3, sy - r * 3, r * 6, r * 6); }
  const t = tex(c, { aniso: 1 }); t.mapping = THREE.EquirectangularReflectionMapping; return t;
}

// Stained glass with a figure for lancets (palette per location).
export function glassTex(pal, seed = 51, figure = true) {
  const W = 128, H = 384, rng = makeRng(seed), [c, x] = canvas(W, H);
  x.fillStyle = '#0a0608'; x.fillRect(0, 0, W, H);
  const cols = 3, rows = 10, cw = W / cols, rh = H / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { x.fillStyle = pal[rng.int(0, pal.length - 1)]; x.globalAlpha = rng.range(0.55, 1); x.fillRect(i * cw + 2, j * rh + 2, cw - 4, rh - 4); }
  x.globalAlpha = 1;
  if (figure) {
    x.fillStyle = '#e8c070'; x.beginPath(); x.arc(W / 2, H * 0.3, 26, 0, TAU); x.fill();
    x.fillStyle = '#2a1a30'; x.beginPath(); x.arc(W / 2, H * 0.3, 15, 0, TAU); x.fill();
    x.fillStyle = pal[0]; x.beginPath(); x.moveTo(W / 2 - 20, H * 0.38); x.lineTo(W / 2 + 20, H * 0.38); x.lineTo(W / 2 + 32, H * 0.74); x.lineTo(W / 2 - 32, H * 0.74); x.closePath(); x.fill();
  }
  x.strokeStyle = '#050304'; x.lineWidth = 3;
  for (let i = 0; i <= cols; i++) { x.beginPath(); x.moveTo(i * cw, 0); x.lineTo(i * cw, H); x.stroke(); }
  for (let j = 0; j <= rows; j++) { x.beginPath(); x.moveTo(0, j * rh); x.lineTo(W, j * rh); x.stroke(); }
  return tex(c, { aniso: 4 });
}

// Rose window (palette per location).
export function roseTex(pal) {
  const S = 512, [c, x] = canvas(S), cx = S / 2;
  x.fillStyle = '#060406'; x.fillRect(0, 0, S, S);
  for (let ring = 4; ring >= 0; ring--) {
    const r = 50 + ring * 50, n = 6 + ring * 4;
    for (let k = 0; k < n; k++) { const a0 = (k / n) * TAU, a1 = ((k + 1) / n) * TAU; x.fillStyle = pal[(k + ring) % pal.length]; x.beginPath(); x.moveTo(cx, cx); x.arc(cx, cx, r, a0, a1); x.closePath(); x.fill(); x.strokeStyle = '#050304'; x.lineWidth = 4; x.stroke(); }
  }
  x.fillStyle = '#f0c060'; x.beginPath(); x.arc(cx, cx, 30, 0, TAU); x.fill();
  return tex(c, { aniso: 4 });
}

// Banner (cloth colour + sigil colour), alpha-cut ragged hem.
export function bannerTex(cloth = ['#5a0a14', '#2a0408'], sigil = '#d4a63a', seed = 77, kind = 'bell') {
  const W = 128, H = 384, rng = makeRng(seed), [c, x] = canvas(W, H);
  const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, cloth[0]); gr.addColorStop(1, cloth[1]);
  x.fillStyle = gr; x.beginPath(); x.moveTo(0, 0); x.lineTo(W, 0); x.lineTo(W, H * 0.82);
  for (let px = W; px >= 0; px -= 8) x.lineTo(px, H * 0.78 + rng.range(0, H * 0.2) + (px === W / 2 ? 30 : 0));
  x.closePath(); x.fill();
  x.strokeStyle = sigil; x.lineWidth = 3; x.strokeRect(6, 6, W - 12, H * 0.72);
  x.fillStyle = sigil; x.beginPath();
  if (kind === 'skull') { x.ellipse(W / 2, 130, 30, 28, 0, 0, TAU); x.fill(); x.fillRect(W / 2 - 16, 150, 32, 22); x.fillStyle = cloth[1]; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(W / 2 + s * 11, 132, 8, 9, 0, 0, TAU); x.fill(); } }
  else if (kind === 'star') { for (let k = 0; k <= 16; k++) { const a = (k / 16) * TAU - Math.PI / 2, r = k % 2 ? 12 : 40; x.lineTo(W / 2 + Math.cos(a) * r, 140 + Math.sin(a) * r); } x.fill(); }
  else { x.moveTo(W / 2, 90); x.bezierCurveTo(W / 2 + 34, 92, W / 2 + 30, 160, W / 2 + 42, 175); x.lineTo(W / 2 - 42, 175); x.bezierCurveTo(W / 2 - 30, 160, W / 2 - 34, 92, W / 2, 90); x.fill(); x.beginPath(); x.arc(W / 2, 186, 9, 0, TAU); x.fill(); x.fillRect(W / 2 - 3, 70, 6, 22); }
  for (let k = 0; k < 40; k++) { x.fillStyle = 'rgba(0,0,0,0.25)'; x.beginPath(); x.arc(rng.next() * W, rng.next() * H, rng.range(2, 10), 0, TAU); x.fill(); }
  return tex(c, { aniso: 4 });
}

// Floor rune circle (colour per location).
export function runeTex(col = 'rgba(255,70,55,0.95)') {
  const S = 1024, [c, x] = canvas(S), cx = S / 2;
  x.strokeStyle = col; x.lineWidth = 6;
  x.beginPath(); x.arc(cx, cx, 470, 0, TAU); x.stroke(); x.beginPath(); x.arc(cx, cx, 400, 0, TAU); x.stroke();
  x.lineWidth = 2; x.beginPath(); for (let k = 0; k <= 7; k++) { const a = (k * 3 / 7) * TAU - Math.PI / 2; x.lineTo(cx + Math.cos(a) * 395, cx + Math.sin(a) * 395); } x.stroke();
  x.font = 'bold 44px serif'; x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle';
  const glyphs = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
  for (let k = 0; k < 36; k++) { const a = (k / 36) * TAU; x.save(); x.translate(cx + Math.cos(a) * 435, cx + Math.sin(a) * 435); x.rotate(a + Math.PI / 2); x.fillText(glyphs[k % glyphs.length], 0, 0); x.restore(); }
  return tex(c, { aniso: 4 });
}

// Vertical light-shaft gradient (additive planes under windows / roof holes).
export function shaftTex() {
  const [c, x] = canvas(64, 256);
  const gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,255,255,0.0)'); gr.addColorStop(0.15, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0.0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 256);
  const h = x.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, 'rgba(0,0,0,1)'); h.addColorStop(0.5, 'rgba(0,0,0,0)'); h.addColorStop(1, 'rgba(0,0,0,1)');
  x.globalCompositeOperation = 'destination-out'; x.fillStyle = h; x.fillRect(0, 0, 64, 256);
  return tex(c, { aniso: 1 });
}
