// Procedural canvas textures (no external assets). Generated once at boot.
// Floor and masonry are built per-pixel from a height field: albedo + tangent-space normal map
// (Sobel of the height) + roughness map, all seamless so they can tile on any surface.
import * as THREE from 'three';
import { makeRng } from '../core/rng.js';

function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: false })]; }

// Low-frequency value noise: random tiny canvas upscaled with smoothing (tileable via wrap draw).
function noiseLayer(ctx, size, cells, alpha, rng, mode = 'overlay') {
  const [n, nx] = canvas(cells);
  const img = nx.createImageData(cells, cells);
  for (let i = 0; i < cells * cells; i++) { const v = rng.next() * 255; img.data.set([v, v, v, 255], i * 4); }
  nx.putImageData(img, 0, 0);
  ctx.save(); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = mode;
  ctx.imageSmoothingEnabled = true;
  for (const ox of [-size, 0]) for (const oy of [-size, 0]) ctx.drawImage(n, ox + size / 2, oy + size / 2, size, size);
  ctx.drawImage(n, 0, 0, size, size);
  ctx.restore();
}
function finish(c, repeat = 1, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat);
  t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------------------------------------------------------------- per-pixel helpers
const smooth = (t) => t * t * (3 - 2 * t);
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const sstep = (a, b, v) => smooth(clamp01((v - a) / (b - a)));

// Seamless value noise on an S×S grid with cx×cy lattice cells (cells must divide nicely into the period).
function valueNoise(S, cx, cy, rng, out = new Float32Array(S * S), amp = 1) {
  const lat = new Float32Array(cx * cy); for (let i = 0; i < lat.length; i++) lat[i] = rng.next();
  const xi0 = new Int32Array(S), xi1 = new Int32Array(S), xt = new Float32Array(S);
  for (let x = 0; x < S; x++) { const f = (x * cx) / S, i = Math.floor(f); xi0[x] = i % cx; xi1[x] = (i + 1) % cx; xt[x] = smooth(f - i); }
  for (let y = 0; y < S; y++) {
    const f = (y * cy) / S, j = Math.floor(f), ty = smooth(f - j), r0 = (j % cy) * cx, r1 = ((j + 1) % cy) * cx, row = y * S;
    for (let x = 0; x < S; x++) {
      const t = xt[x], a = lat[r0 + xi0[x]], b = lat[r0 + xi1[x]], c = lat[r1 + xi0[x]], d = lat[r1 + xi1[x]];
      const top = a + (b - a) * t, bot = c + (d - c) * t;
      out[row + x] += (top + (bot - top) * ty) * amp;
    }
  }
  return out;
}
// Fractal sum normalised to ~0..1.
function fbm(S, cells, octaves, rng, gain = 0.5) {
  const out = new Float32Array(S * S); let amp = 1, tot = 0;
  for (let o = 0; o < octaves; o++) { valueNoise(S, cells << o, cells << o, rng, out, amp); tot += amp; amp *= gain; }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  return out;
}
// Low-frequency fbm computed on a small R×R grid and bilinearly upsampled (wrapping) to S×S: same look, ~1/16 the cost.
function fbmLow(S, cells, octaves, rng, R = 128, gain = 0.5) {
  const lo = fbm(R, cells, octaves, rng, gain), out = new Float32Array(S * S), k = R / S;
  const xi0 = new Int32Array(S), xi1 = new Int32Array(S), xt = new Float32Array(S);
  for (let x = 0; x < S; x++) { const f = x * k, i = Math.floor(f); xi0[x] = i % R; xi1[x] = (i + 1) % R; xt[x] = f - i; }
  for (let y = 0; y < S; y++) {
    const r0 = xi0[y] * R, r1 = xi1[y] * R, ty = xt[y], row = y * S;
    for (let x = 0; x < S; x++) {
      const t = xt[x], a = lo[r0 + xi0[x]], b = lo[r0 + xi1[x]], c = lo[r1 + xi0[x]], d = lo[r1 + xi1[x]];
      const top = a + (b - a) * t; out[row + x] = top + (c + (d - c) * t - top) * ty;
    }
  }
  return out;
}
const hash = (i) => { i = Math.imul(i ^ (i >>> 16), 0x45d9f3b); i = Math.imul(i ^ (i >>> 16), 0x45d9f3b); return ((i ^ (i >>> 16)) >>> 0) / 4294967296; };
// Tangent-space normal map from a wrapped height field (Sobel). Green = +V (three.js / OpenGL, flipY canvas).
function normalCanvas(S, h, strength) {
  const [c, x] = canvas(S), img = x.createImageData(S, S), d = img.data;
  for (let y = 0; y < S; y++) {
    const ym = ((y - 1 + S) % S) * S, y0 = y * S, yp = ((y + 1) % S) * S;
    for (let xx = 0; xx < S; xx++) {
      const xm = (xx - 1 + S) % S, xp = (xx + 1) % S;
      const dx = (h[ym + xp] + 2 * h[y0 + xp] + h[yp + xp]) - (h[ym + xm] + 2 * h[y0 + xm] + h[yp + xm]);
      const dy = (h[yp + xm] + 2 * h[yp + xx] + h[yp + xp]) - (h[ym + xm] + 2 * h[ym + xx] + h[ym + xp]);
      let nx = -dx * strength, ny = dy * strength; const inv = 1 / Math.sqrt(nx * nx + ny * ny + 1);
      const k = (y0 + xx) * 4;
      d[k] = (nx * inv * 0.5 + 0.5) * 255; d[k + 1] = (ny * inv * 0.5 + 0.5) * 255; d[k + 2] = (inv * 0.5 + 0.5) * 255; d[k + 3] = 255;
    }
  }
  x.putImageData(img, 0, 0); return c;
}
// Albedo (Float32 rgb 0..255, rescaled to a target mean luminance so overall scene brightness stays put) + roughness.
function albedoCanvas(S, rgb, targetMean) {
  let sum = 0; for (let i = 0; i < S * S; i++) sum += 0.2126 * rgb[i * 3] + 0.7152 * rgb[i * 3 + 1] + 0.0722 * rgb[i * 3 + 2];
  const k = targetMean / (sum / (S * S));
  const [c, x] = canvas(S), img = x.createImageData(S, S), d = img.data;
  for (let i = 0; i < S * S; i++) { d[i * 4] = rgb[i * 3] * k; d[i * 4 + 1] = rgb[i * 3 + 1] * k; d[i * 4 + 2] = rgb[i * 3 + 2] * k; d[i * 4 + 3] = 255; }
  x.putImageData(img, 0, 0); return c;
}
function greyCanvas(S, v) {   // v: 0..1 → all channels (roughnessMap reads G)
  const [c, x] = canvas(S), img = x.createImageData(S, S), d = img.data;
  for (let i = 0; i < S * S; i++) { const g = clamp01(v[i]) * 255; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = g; d[i * 4 + 3] = 255; }
  x.putImageData(img, 0, 0); return c;
}
// Draw a path at the 9 wrap offsets so strokes crossing the border stay seamless.
function wrapDraw(x, S, fn) { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { x.save(); x.translate(ox, oy); fn(); x.restore(); } }
function crackPath(x, rng, px, py, len, steps, branch) {
  x.beginPath(); x.moveTo(px, py); let a = rng.next() * Math.PI * 2;
  for (let s = 0; s < steps; s++) {
    a += rng.range(-0.8, 0.8); px += Math.cos(a) * len; py += Math.sin(a) * len; x.lineTo(px, py);
    if (branch && rng.next() < 0.3) { const bx = px, by = py; x.moveTo(bx, by); let b = a + rng.range(-1.6, 1.6), qx = bx, qy = by; for (let t = 0; t < 3; t++) { b += rng.range(-0.6, 0.6); qx += Math.cos(b) * len * 0.6; qy += Math.sin(b) * len * 0.6; x.lineTo(qx, qy); } x.moveTo(px, py); }
  }
  x.stroke();
}
function maskData(S, draw) { const [c, x] = canvas(S); x.fillStyle = '#000'; x.fillRect(0, 0, S, S); draw(x); return x.getImageData(0, 0, S, S).data; }

// ---------------------------------------------------------------- floor
// Octagon-and-dot basalt pavement (3×3 octagons per repeat with small diamond keystones at the corners),
// worn bevels, chipped edges, a few cracked slabs, a couple with faint carved runes, damp mortar sheen.
export function floorMaps(seed = 11) {
  const S = 512, N = 3, C = S / N, h2 = C / 2, cut = C * 0.72, rng = makeRng(seed);
  const grunge = fbmLow(S, 3, 4, rng), fine = fbm(S, 24, 2, rng), wob = fbmLow(S, 12, 2, rng, 256), damp = fbmLow(S, 3, 3, rng, 64, 0.55), chipN = fbm(S, 48, 1, rng);
  // per-stone params: 9 octagons + 9 diamonds
  const stone = []; for (let k = 0; k < N * N * 2; k++) stone.push({ shade: rng.range(0.82, 1.14), warm: rng.range(-1, 1), tx: rng.range(-1, 1) * 0.06, ty: rng.range(-1, 1) * 0.06, wear: rng.next() });
  const cracked = [rng.int(0, 8), rng.int(0, 8)], runed = (cracked[0] + 4) % 9;
  // masks: R = cracks, G = carved runes
  const mask = maskData(S, (x) => {
    x.lineCap = 'round'; x.lineJoin = 'round';
    for (const id of cracked) {
      const cx = (id % N) * C + h2 + rng.range(-20, 20), cy = Math.floor(id / N) * C + h2 + rng.range(-20, 20);
      x.strokeStyle = 'rgb(90,0,0)'; x.lineWidth = 4.5; wrapDraw(x, S, () => crackPath(x, makeRng(seed * 31 + id), cx, cy, 13, 7, true));
      x.strokeStyle = 'rgb(255,0,0)'; x.lineWidth = 1.6; wrapDraw(x, S, () => crackPath(x, makeRng(seed * 31 + id), cx, cy, 13, 7, true));
    }
    for (let k = 0; k < 3; k++) { x.strokeStyle = 'rgb(160,0,0)'; x.lineWidth = 1; const px = rng.next() * S, py = rng.next() * S; wrapDraw(x, S, () => crackPath(x, makeRng(seed + k * 7), px, py, 9, 4, false)); }
    // carved rune seal: double ring with angular glyph strokes
    const cx = (runed % N) * C + h2, cy = Math.floor(runed / N) * C + h2;
    x.strokeStyle = 'rgb(0,255,0)'; x.lineWidth = 2.5;
    x.beginPath(); x.arc(cx, cy, C * 0.3, 0, Math.PI * 2); x.stroke();
    x.lineWidth = 1.5; x.beginPath(); x.arc(cx, cy, C * 0.24, 0, Math.PI * 2); x.stroke();
    x.lineWidth = 2;
    for (let g = 0; g < 8; g++) {
      const a = (g / 8) * Math.PI * 2, gx = cx + Math.cos(a) * C * 0.27, gy = cy + Math.sin(a) * C * 0.27;
      x.save(); x.translate(gx, gy); x.rotate(a + Math.PI / 2); x.beginPath();
      const pts = [[-3, -5], [3, -5], [-3, 0], [3, 0], [-3, 5], [3, 5], [0, -5], [0, 5]];
      for (let s = 0; s < 3; s++) { const p = pts[rng.int(0, 7)], q = pts[rng.int(0, 7)]; x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); }
      x.moveTo(0, -5); x.lineTo(0, 5); x.stroke(); x.restore();
    }
    x.lineWidth = 2.5; x.beginPath();   // central bell sigil
    x.moveTo(cx, cy - 14); x.quadraticCurveTo(cx + 11, cy - 12, cx + 12, cy + 9); x.lineTo(cx - 12, cy + 9); x.quadraticCurveTo(cx - 11, cy - 12, cx, cy - 14); x.stroke();
  });

  const H = new Float32Array(S * S), rgb = new Float32Array(S * S * 3), R = new Float32Array(S * S);
  const g = 4.2, bev = 7;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, ci = Math.floor(x / C), cj = Math.floor(y / C);
    const du = x + 0.5 - (ci * C + h2), dv = y + 0.5 - (cj * C + h2), au = Math.abs(du), av = Math.abs(dv);
    let d, id, diamond = au + av > cut;
    if (diamond) { d = (au + av - cut) * Math.SQRT1_2; id = N * N + ((cj + (dv > 0 ? 1 : 0)) % N) * N + ((ci + (du > 0 ? 1 : 0)) % N); }
    else { d = Math.min(h2 - au, h2 - av, (cut - au - av) * Math.SQRT1_2); id = cj * N + ci; }
    d += (wob[i] - 0.5) * 4 - g / 2;                     // ragged, worn joints
    const st = stone[id], crack = mask[i * 4] / 255, rune = mask[i * 4 + 1] / 255;
    const wet = sstep(0.52, 0.72, damp[i]);
    let h, L, r;
    if (d < 0) {                                         // mortar / grit, damp
      h = 0.1 + fine[i] * 0.06 + sstep(-g, 0, d) * 0.06;
      L = 30 + fine[i] * 14 - wet * 6; r = 0.7 - wet * 0.2 + fine[i] * 0.1;
    } else {
      const b = 1 - (1 - clamp01(d / bev)) ** 2;         // rounded worn bevel
      const ldu = diamond ? 0 : du / C, ldv = diamond ? 0 : dv / C;
      const chip = d < 10 && chipN[i] > 0.62 ? (1 - d / 10) * sstep(0.62, 0.75, chipN[i]) : 0;
      h = 0.32 + 0.4 * b + ldu * st.tx * 4 + ldv * st.ty * 4 + (grunge[i] - 0.5) * 0.12 + fine[i] * 0.04 - crack * 0.3 - rune * 0.1 - chip * 0.3;
      const center = 1 - clamp01(Math.max(au, av) / h2);
      L = (diamond ? 44 : 60) * st.shade + (grunge[i] - 0.5) * 30 + (fine[i] - 0.5) * 12 + st.wear * center * 10;
      L *= 0.62 + 0.38 * b; L *= 1 - crack * 0.55 - rune * 0.16 - chip * 0.25; L *= 1 - wet * 0.14;
      r = 0.86 - st.wear * center * 0.16 + (grunge[i] - 0.5) * 0.12 - wet * 0.3 - crack * 0.25 - rune * 0.1;
    }
    H[i] = h; R[i] = r;
    const w = diamond ? -0.6 : st.warm;
    rgb[i * 3] = L * (1 + w * 0.035); rgb[i * 3 + 1] = L * 0.985; rgb[i * 3 + 2] = L * (1.06 - w * 0.03);
  }
  const map = finish(albedoCanvas(S, rgb, 61));
  const normalMap = finish(normalCanvas(S, H, 1.9), 1, false), roughnessMap = finish(greyCanvas(S, R), 1, false);
  return { map, normalMap, roughnessMap };
}
export function floorTexture(seed = 11) { return floorMaps(seed).map; }

// ---------------------------------------------------------------- masonry
// Rough dark granite ashlar, 8 courses per repeat; crisp bevels, pillowed faces, chipped arrises,
// granite flecks, vertical soot / moisture streaks (seamless), damp streaks are smoother.
export function masonryMaps(seed = 23) {
  const S = 512, rows = 8, rh = S / rows, rng = makeRng(seed);
  const grain = fbm(S, 32, 3, rng), lowN = fbmLow(S, 4, 3, rng, 64), wob = fbmLow(S, 16, 2, rng, 256), chipN = fbm(S, 64, 1, rng);
  const streak = new Float32Array(S * S); valueNoise(S, 24, 2, rng, streak, 0.55); valueNoise(S, 48, 3, rng, streak, 0.3); valueNoise(S, 96, 5, rng, streak, 0.15);
  // course layout: per row, brick start positions (wrapping) + per-brick params
  const course = [];
  for (let r = 0; r < rows; r++) {
    const off = rng.int(0, S - 1), starts = [0]; let cx = 0;
    while (S - cx > 124) { cx += rng.int(72, Math.min(124, S - cx - 72)); starts.push(cx); }
    course.push({ off, starts, b: starts.map(() => ({ g: rng.range(0.78, 1.2), warm: rng.range(-1, 1), pil: rng.range(0.04, 0.12), tilt: rng.range(-0.05, 0.05) })) });
  }
  const H = new Float32Array(S * S), rgb = new Float32Array(S * S * 3), R = new Float32Array(S * S);
  const g = 5, bev = 3.5, rad = 6;
  for (let y = 0; y < S; y++) {
    const row = Math.floor(y / rh), co = course[row], ly = y + 0.5 - row * rh;
    for (let x = 0; x < S; x++) {
      const i = y * S + x, xx = (x + co.off) % S; let k = co.starts.length - 1;
      while (k > 0 && co.starts[k] > xx) k--;
      const x0 = co.starts[k], x1 = k + 1 < co.starts.length ? co.starts[k + 1] : S, bw = x1 - x0, lx = xx + 0.5 - x0;
      const dx = Math.min(lx, bw - lx), dy = Math.min(ly, rh - ly);
      let d = dx < rad && dy < rad ? rad - Math.hypot(rad - dx, rad - dy) : Math.min(dx, dy);
      d += (wob[i] - 0.5) * 5 - g / 2;
      const bp = co.b[k], st = sstep(0.58, 0.82, streak[i]), soot = st * (0.6 + 0.4 * lowN[i]);
      const moist = sstep(0.62, 0.8, streak[(i + 97 * S + 211) % (S * S)]);
      let h, L, r;
      if (d < 0) {
        h = 0.08 + grain[i] * 0.06; L = 24 + grain[i] * 10; r = 0.95 - moist * 0.25;
      } else {
        const b = clamp01(d / bev), ux = lx / bw - 0.5, uy = ly / rh - 0.5;
        const pillow = (1 - 4 * ux * ux) * (1 - 4 * uy * uy);
        const chip = d < 8 && chipN[i] > 0.6 ? (1 - d / 8) * sstep(0.6, 0.72, chipN[i]) : 0;
        h = 0.3 + 0.35 * b + pillow * bp.pil * 2 + uy * bp.tilt * 2 + (grain[i] - 0.5) * 0.22 - chip * 0.35;
        const fl = hash(i + seed * 7919);
        L = 60 * bp.g + (grain[i] - 0.5) * 26 + (lowN[i] - 0.5) * 18 + (fl > 0.985 ? 22 : fl < 0.02 ? -14 : 0);
        L *= 0.7 + 0.3 * b; L *= 1 - chip * 0.3;
        L += (uy < -0.4 ? 5 : 0) * b - (uy > 0.4 ? 8 : 0);  // baked top-lit arris / soot-dark lower lip
        r = 0.9 + (grain[i] - 0.5) * 0.1 - moist * 0.35;
      }
      L *= 1 - soot * 0.36; L *= 1 - moist * 0.12;
      H[i] = h; R[i] = r;
      const w = d < 0 ? 0 : bp.warm;
      rgb[i * 3] = L * (1 + w * 0.03); rgb[i * 3 + 1] = L * (0.975 + w * 0.005); rgb[i * 3 + 2] = L * (1.04 - w * 0.03);
    }
  }
  const map = finish(albedoCanvas(S, rgb, 69));
  const normalMap = finish(normalCanvas(S, H, 1.8), 1, false), roughnessMap = finish(greyCanvas(S, R), 1, false);
  return { map, normalMap, roughnessMap };
}
export function masonryTexture(seed = 23) { return masonryMaps(seed).map; }

// ---------------------------------------------------------------- ceiling fresco
// 1024² over the whole 120 m vault: 8×8 bays (one per 15 m beam grid, 128 px each). Central 4×4 bays carry a
// great mandala with a bell sigil, the next ring haloed saints (heads toward the walls), the outer ring geometric
// rosettes; every bay framed by a painted border. Then aged: flaking to raw plaster, cracks, water stains,
// desaturated and faded by low-frequency noise.
export function frescoTexture(seed = 37) {
  const S = 1024, B = S / 8, rng = makeRng(seed), [c, x] = canvas(S);
  const base = x.createRadialGradient(S / 2, S / 2, 60, S / 2, S / 2, S * 0.72);
  base.addColorStop(0, '#52443a'); base.addColorStop(1, '#2a2220');
  x.fillStyle = base; x.fillRect(0, 0, S, S);
  const OCH = 'rgba(176,128,62,', IND = 'rgba(58,62,128,', CRI = 'rgba(138,40,40,', BONE = 'rgba(206,188,150,', UMB = 'rgba(28,20,18,';
  x.lineCap = 'round'; x.lineJoin = 'round';
  const star = (r0, r1, n, rot = 0) => { x.beginPath(); for (let k = 0; k <= n * 2; k++) { const a = (k / (n * 2)) * Math.PI * 2 + rot, r = k % 2 ? r0 : r1; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); };
  // bay frames + corner bosses
  for (let bi = 0; bi < 8; bi++) for (let bj = 0; bj < 8; bj++) {
    const ring = Math.max(Math.abs(bi - 3.5), Math.abs(bj - 3.5)) - 0.5;
    if (ring < 2) continue;
    const X = bi * B, Y = bj * B;
    x.fillStyle = (ring === 3 ? IND : CRI) + '0.16)'; x.fillRect(X + 10, Y + 10, B - 20, B - 20);
    x.strokeStyle = OCH + '0.45)'; x.lineWidth = 3; x.strokeRect(X + 12, Y + 12, B - 24, B - 24);
    x.strokeStyle = BONE + '0.18)'; x.lineWidth = 1.5; x.strokeRect(X + 18, Y + 18, B - 36, B - 36);
    // dog-tooth border (small triangles pointing inward)
    x.fillStyle = (ring === 3 ? CRI : IND) + '0.32)';
    for (let side = 0; side < 4; side++) {
      x.save(); x.translate(X + B / 2, Y + B / 2); x.rotate(side * Math.PI / 2);
      const e = B / 2 - 18, n = 9, s = (2 * e) / n; x.beginPath();
      for (let t = 0; t < n; t++) { const px = -e + t * s; x.moveTo(px, -e); x.lineTo(px + s, -e); x.lineTo(px + s / 2, -e + 6); }
      x.fill(); x.restore();
    }
    x.fillStyle = OCH + '0.5)'; for (const [px, py] of [[X + 12, Y + 12], [X + B - 12, Y + 12], [X + 12, Y + B - 12], [X + B - 12, Y + B - 12]]) { x.beginPath(); x.arc(px, py, 5, 0, Math.PI * 2); x.fill(); }
    x.save(); x.translate(X + B / 2, Y + B / 2);
    if (ring === 2) {
      // haloed saint, head toward the nearest wall
      const ox = bi - 3.5, oy = bj - 3.5; x.rotate(Math.abs(ox) > Math.abs(oy) ? (ox > 0 ? Math.PI / 2 : -Math.PI / 2) : (oy > 0 ? Math.PI : 0));
      x.fillStyle = OCH + '0.42)'; x.beginPath(); x.arc(0, -24, 20, 0, Math.PI * 2); x.fill();
      x.strokeStyle = BONE + '0.4)'; x.lineWidth = 2; x.beginPath(); x.arc(0, -24, 20, 0, Math.PI * 2); x.stroke();
      x.strokeStyle = OCH + '0.3)'; x.lineWidth = 1.5; for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; x.beginPath(); x.moveTo(Math.cos(a) * 22, -24 + Math.sin(a) * 22); x.lineTo(Math.cos(a) * 28, -24 + Math.sin(a) * 28); x.stroke(); }
      x.fillStyle = UMB + '0.55)'; x.beginPath(); x.ellipse(0, -24, 9, 11, 0, 0, Math.PI * 2); x.fill();
      const robe = (bi + bj) % 2 ? IND : CRI;
      x.fillStyle = robe + '0.45)'; x.beginPath(); x.moveTo(-10, -12); x.quadraticCurveTo(-16, 10, -24, 44); x.lineTo(24, 44); x.quadraticCurveTo(16, 10, 10, -12); x.closePath(); x.fill();
      x.strokeStyle = UMB + '0.35)'; x.lineWidth = 1.5; for (const fx of [-8, 0, 8]) { x.beginPath(); x.moveTo(fx * 0.6, -4); x.lineTo(fx * 1.6, 42); x.stroke(); }
      x.strokeStyle = BONE + '0.32)'; x.lineWidth = 3; x.beginPath(); x.moveTo(-12, 0); x.lineTo(0, 8); x.lineTo(12, 0); x.stroke();   // joined hands
      x.fillStyle = BONE + '0.25)'; x.fillRect(-1.5, -50, 3, 10);   // tiny cross above the halo
    } else {
      // geometric rosette: 8-point star in a circle with petals
      x.rotate(((bi + bj) % 2) * Math.PI / 8);
      x.strokeStyle = OCH + '0.42)'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 34, 0, Math.PI * 2); x.stroke();
      x.fillStyle = ((bi * 3 + bj) % 3 === 0 ? CRI : IND) + '0.4)'; star(14, 32, 8); x.fill();
      x.strokeStyle = BONE + '0.3)'; x.lineWidth = 1.5; star(14, 32, 8); x.stroke();
      x.fillStyle = OCH + '0.5)'; x.beginPath(); x.arc(0, 0, 8, 0, Math.PI * 2); x.fill();
    }
    x.restore();
  }
  // central mandala over the middle 4×4 bays, on a starry indigo field
  x.save(); x.translate(S / 2, S / 2);
  x.fillStyle = IND + '0.14)'; x.fillRect(-B * 2 + 10, -B * 2 + 10, B * 4 - 20, B * 4 - 20);
  x.strokeStyle = OCH + '0.4)'; x.lineWidth = 3; x.strokeRect(-B * 2 + 12, -B * 2 + 12, B * 4 - 24, B * 4 - 24);
  x.fillStyle = OCH + '0.45)';
  for (let k = 0; k < 140; k++) {
    const sx = rng.range(-B * 2 + 22, B * 2 - 22), sy = rng.range(-B * 2 + 22, B * 2 - 22); if (Math.hypot(sx, sy) < 248) continue;
    x.save(); x.translate(sx, sy); star(1.6, rng.range(4, 7), 4, rng.next()); x.fill(); x.restore();
  }
  x.scale(0.86, 0.86);   // keep the mandala's star rim inside the central bays
  x.fillStyle = IND + '0.2)'; x.beginPath(); x.arc(0, 0, 250, 0, Math.PI * 2); x.fill();
  const pal = [OCH, IND, CRI, BONE];
  for (let ring = 0; ring < 6; ring++) {
    const r = 46 + ring * 38, n = 8 + ring * 4, col = pal[ring % 3];
    x.strokeStyle = col + '0.45)'; x.lineWidth = ring === 5 ? 8 : 4; x.beginPath(); x.arc(0, 0, r, 0, Math.PI * 2); x.stroke();
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2; x.save(); x.rotate(a + (ring % 2) * Math.PI / n); x.translate(r + 19, 0);
      x.fillStyle = pal[(ring + k) % 4] + (ring % 2 ? '0.34)' : '0.26)');
      if (ring % 2) { x.beginPath(); x.ellipse(0, 0, 14, 7, 0, 0, Math.PI * 2); x.fill(); }
      else { x.beginPath(); x.moveTo(-14, 0); x.lineTo(0, -10); x.lineTo(14, 0); x.lineTo(0, 10); x.closePath(); x.fill(); }
      x.restore();
    }
  }
  x.strokeStyle = BONE + '0.3)'; x.lineWidth = 2; star(120, 232, 12); x.stroke();
  x.strokeStyle = OCH + '0.4)'; x.lineWidth = 3; star(250, 280, 24, Math.PI / 24); x.stroke();
  x.fillStyle = OCH + '0.5)'; x.beginPath(); x.arc(0, 0, 40, 0, Math.PI * 2); x.fill();
  x.fillStyle = UMB + '0.6)'; x.beginPath();   // bell sigil
  x.moveTo(0, -28); x.bezierCurveTo(18, -27, 16, 6, 24, 16); x.lineTo(-24, 16); x.bezierCurveTo(-16, 6, -18, -27, 0, -28); x.fill();
  x.beginPath(); x.arc(0, 22, 5, 0, Math.PI * 2); x.fill();
  x.restore();
  // outer meander along the walls
  x.strokeStyle = OCH + '0.35)'; x.lineWidth = 3;
  for (const [ax, ay, ux, uy] of [[0, 4, 1, 0], [0, S - 4, 1, 0], [4, 0, 0, 1], [S - 4, 0, 0, 1]]) {
    x.beginPath(); for (let t = 0; t < S; t += 16) { const k = (t / 16) % 2 ? 1 : -1; x.lineTo(ax + ux * t + uy * k * 3, ay + uy * t + ux * k * 3); } x.stroke();
  }
  // ageing: flaked patches (raw plaster with dark rims), water stains, cracks
  for (let k = 0; k < 90; k++) {
    const px = rng.next() * S, py = rng.next() * S, r = rng.range(4, 26);
    x.fillStyle = `rgba(112,92,70,${rng.range(0.12, 0.3)})`; x.beginPath();
    for (let s = 0; s < 9; s++) { const a = (s / 9) * Math.PI * 2, rr = r * rng.range(0.6, 1.2); x.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr); }
    x.closePath(); x.fill(); x.strokeStyle = 'rgba(20,14,12,0.22)'; x.lineWidth = 1.2; x.stroke();
  }
  for (let k = 0; k < 14; k++) {
    const px = rng.next() * S, py = rng.next() * S, r = rng.range(30, 110), g2 = x.createRadialGradient(px, py, r * 0.6, px, py, r);
    g2.addColorStop(0, 'rgba(30,22,16,0.18)'); g2.addColorStop(0.85, 'rgba(60,40,22,0.3)'); g2.addColorStop(1, 'rgba(30,22,16,0)');
    x.fillStyle = g2; x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
  }
  x.strokeStyle = 'rgba(12,9,8,0.42)'; x.lineWidth = 1.6;
  for (let k = 0; k < 18; k++) crackPath(x, rng, rng.next() * S, rng.next() * S, rng.range(20, 40), 8, true);
  // fade + desaturate per pixel (fade noise on a 256 grid, sampled per 4×4 block), rescaled to a target mean so
  // the vault keeps its brightness; the scale is estimated from a sparse pre-pass so the full pass runs once.
  const R = 256, fade = fbm(R, 6, 3, rng), img = x.getImageData(0, 0, S, S), d = img.data;
  const px = (i, f, kk, o) => {
    const k = i * 4, r = d[k], g = d[k + 1], b = d[k + 2], l = 0.3 * r + 0.59 * g + 0.11 * b;
    const sat = 0.72 - f * 0.3, mul = (0.9 + (hash(i) - 0.5) * 0.2 - f * 0.06) * kk, add = f * 10 * kk;
    const nr = (l + (r - l) * sat) * mul + add * 1.1, ng = (l + (g - l) * sat) * mul + add, nb = (l + (b - l) * sat) * mul + add * 0.8;
    if (o) { d[k] = nr; d[k + 1] = ng; d[k + 2] = nb; }
    return 0.2126 * nr + 0.7152 * ng + 0.0722 * nb;
  };
  const fAt = (x0, y0) => sstep(0.35, 0.75, fade[(y0 >> 2) * R + (x0 >> 2)]);
  let sum = 0, cnt = 0; for (let y = 1; y < S; y += 7) for (let x0 = 3; x0 < S; x0 += 7) { sum += px(y * S + x0, fAt(x0, y), 1, false); cnt++; }
  const kk = 48.5 / (sum / cnt);
  for (let y = 0; y < S; y++) for (let x0 = 0; x0 < S; x0++) px(y * S + x0, fAt(x0, y), kk, true);
  x.putImageData(img, 0, 0);
  return finish(c, 1);
}

// Soft additive torch halo: amber core → burnt orange → transparent, gaussian falloff with no hard rim.
export function glowTexture() {
  const S = 128, [c, x] = canvas(S), img = x.createImageData(S, S), d = img.data, e = Math.exp(-4.2);
  for (let y = 0; y < S; y++) for (let xx = 0; xx < S; xx++) {
    const r = Math.hypot(xx + 0.5 - S / 2, y + 0.5 - S / 2) / (S / 2), k = (y * S + xx) * 4;
    const a = r >= 1 ? 0 : (Math.exp(-r * r * 4.2) - e) / (1 - e) * (1 - r * r * r * r);
    const t = Math.min(1, r * 2.4);              // colour ramp along the radius
    d[k] = 255; d[k + 1] = 236 - t * 150; d[k + 2] = 196 - t * 180 < 12 ? 12 : 196 - t * 180;
    d[k + 3] = a * 235;   // integrated brightness ≈ the previous gradient halo
  }
  x.putImageData(img, 0, 0);
  return finish(c, 1);
}

// Stained glass for lancet windows: lead lines over jewel-toned panes.
export function stainedGlassTexture(seed = 51) {
  const W = 128, H = 384, rng = makeRng(seed), [c, x] = canvas(W, H);
  const pal = ['#8a1022', '#b8243a', '#24308a', '#3a1f7a', '#c08a20', '#6a1a6a', '#1d5a6a'];
  x.fillStyle = '#0a0608'; x.fillRect(0, 0, W, H);
  const cols = 3, rows = 10, cw = W / cols, rh = H / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    x.fillStyle = pal[rng.int(0, pal.length - 1)];
    x.globalAlpha = rng.range(0.55, 1); x.fillRect(i * cw + 2, j * rh + 2, cw - 4, rh - 4);
  }
  x.globalAlpha = 1;
  // central saint medallion
  x.fillStyle = '#e8c070'; x.beginPath(); x.arc(W / 2, H * 0.32, 26, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#2a1a30'; x.beginPath(); x.arc(W / 2, H * 0.32, 15, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#7a1a2a'; x.beginPath(); x.moveTo(W / 2 - 22, H * 0.4); x.lineTo(W / 2 + 22, H * 0.4); x.lineTo(W / 2 + 30, H * 0.72); x.lineTo(W / 2 - 30, H * 0.72); x.closePath(); x.fill();
  x.strokeStyle = '#050304'; x.lineWidth = 3;
  for (let i = 0; i <= cols; i++) { x.beginPath(); x.moveTo(i * cw, 0); x.lineTo(i * cw, H); x.stroke(); }
  for (let j = 0; j <= rows; j++) { x.beginPath(); x.moveTo(0, j * rh); x.lineTo(W, j * rh); x.stroke(); }
  noiseLayer(x, W, 8, 0.35, rng);
  return finish(c, 1);
}

// Rose window: radial petals.
export function roseWindowTexture() {
  const S = 512, [c, x] = canvas(S), cx = S / 2;
  x.fillStyle = '#060406'; x.fillRect(0, 0, S, S);
  const pal = ['#9a1428', '#2a3496', '#c8902a', '#4a2088', '#b02a4a'];
  for (let ring = 4; ring >= 0; ring--) {
    const r = 50 + ring * 50, n = 6 + ring * 4;
    for (let k = 0; k < n; k++) {
      const a0 = (k / n) * Math.PI * 2, a1 = ((k + 1) / n) * Math.PI * 2;
      x.fillStyle = pal[(k + ring) % pal.length]; x.beginPath(); x.moveTo(cx, cx); x.arc(cx, cx, r, a0, a1); x.closePath(); x.fill();
      x.strokeStyle = '#050304'; x.lineWidth = 4; x.stroke();
    }
  }
  x.fillStyle = '#f0c060'; x.beginPath(); x.arc(cx, cx, 30, 0, Math.PI * 2); x.fill();
  const t = finish(c, 1); return t;
}

// Tattered crimson banner with a bell sigil. Alpha-cut ragged bottom.
export function bannerTexture(seed = 77) {
  const W = 128, H = 384, rng = makeRng(seed), [c, x] = canvas(W, H);
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5a0a14'); g.addColorStop(1, '#2a0408');
  x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.lineTo(W, 0);
  let y = H * 0.82; x.lineTo(W, y);
  for (let px = W; px >= 0; px -= 8) x.lineTo(px, H * 0.78 + rng.range(0, H * 0.2) + (px === W / 2 ? 30 : 0));
  x.closePath(); x.fill();
  x.strokeStyle = '#b8902a'; x.lineWidth = 3; x.strokeRect(6, 6, W - 12, H * 0.72);
  // bell sigil
  x.fillStyle = '#d4a63a'; x.beginPath();
  x.moveTo(W / 2, 90); x.bezierCurveTo(W / 2 + 34, 92, W / 2 + 30, 160, W / 2 + 42, 175); x.lineTo(W / 2 - 42, 175); x.bezierCurveTo(W / 2 - 30, 160, W / 2 - 34, 92, W / 2, 90); x.fill();
  x.beginPath(); x.arc(W / 2, 186, 9, 0, Math.PI * 2); x.fill();
  x.fillRect(W / 2 - 3, 70, 6, 22);
  for (let k = 0; k < 40; k++) { x.fillStyle = 'rgba(0,0,0,0.25)'; x.beginPath(); x.arc(rng.next() * W, rng.next() * H, rng.range(2, 10), 0, Math.PI * 2); x.fill(); }
  const t = finish(c, 1); return t;
}

// Faint glowing rune ring for the floor around the dais.
export function runeRingTexture() {
  const S = 1024, [c, x] = canvas(S), cx = S / 2;
  x.clearRect(0, 0, S, S);
  x.strokeStyle = 'rgba(255,60,50,0.9)'; x.lineWidth = 6;
  x.beginPath(); x.arc(cx, cx, 470, 0, Math.PI * 2); x.stroke();
  x.beginPath(); x.arc(cx, cx, 400, 0, Math.PI * 2); x.stroke();
  x.font = 'bold 44px serif'; x.fillStyle = 'rgba(255,80,60,0.95)'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const glyphs = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
  for (let k = 0; k < 36; k++) {
    const a = (k / 36) * Math.PI * 2; x.save(); x.translate(cx + Math.cos(a) * 435, cx + Math.sin(a) * 435); x.rotate(a + Math.PI / 2);
    x.fillText(glyphs[k % glyphs.length], 0, 0); x.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
