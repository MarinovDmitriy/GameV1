// The hand that writes over the view when a signature gun is looked at: letters as strokes of a pen (nothing here is a font), a pen with ink, a brush with blood that runs dry.
// Everything is drawn onto the canvas as it happens and never drawn again, so a frame costs only what was written in it.
export const mulberry = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// ---- letters: [advance, path, path…]. A path that begins with 1 goes on from the letter before it; 0 lifts the pen; 2 is put in when the word is done (dots and bars). x-height 1, foot 0
const G = {
  V: [1.62, [0, -0.52, 1.50, -0.62, 1.86, -0.28, 2.16, 0.12, 2.12, 0.34, 1.62, 0.42, 0.90, 0.50, 0.30, 0.62, 0.0, 0.86, 0.52, 1.18, 1.32, 1.50, 2.02, 1.86, 2.36, 2.16, 2.26, 2.12, 2.02]],
  S: [1.18, [0, -0.62, 0.22, -0.22, 0.08, 0.34, 0.56, 0.86, 1.44, 1.10, 2.14, 0.92, 2.42, 0.58, 2.22, 0.50, 1.76, 0.78, 1.26, 0.98, 0.72, 0.74, 0.12, 0.24, -0.10, -0.18, 0.12, -0.12, 0.46, 0.14, 0.44]],
  i: [0.58, [1, 0.14, 0.42, 0.27, 0.96, 0.25, 0.42, 0.33, 0.04, 0.46, 0.05, 0.58, 0.24], [2, 0.40, 1.50, 0.45, 1.44]],
  c: [0.74, [1, 0.22, 0.42, 0.52, 0.86, 0.56, 0.76, 0.44, 0.98, 0.18, 0.80, 0.08, 0.40, 0.20, 0.04, 0.46, 0.02, 0.74, 0.26]],
  t: [0.60, [1, 0.16, 0.52, 0.32, 1.62, 0.26, 0.80, 0.28, 0.18, 0.38, 0.0, 0.52, 0.08, 0.60, 0.24], [2, -0.06, 1.06, 0.26, 1.13, 0.66, 1.10]],
  o: [0.84, [1, 0.20, 0.50, 0.46, 0.94, 0.20, 0.78, 0.08, 0.42, 0.18, 0.06, 0.42, 0.02, 0.64, 0.30, 0.64, 0.70, 0.46, 0.95, 0.44, 0.78, 0.62, 0.72, 0.84, 0.80]],
  r: [0.72, [1, 0.12, 0.86, 0.20, 1.10, 0.28, 0.92, 0.48, 0.90, 0.46, 0.50, 0.48, 0.10, 0.58, 0.02, 0.72, 0.24]],
  a: [0.94, [1, 0.28, 0.70, 0.60, 0.92, 0.36, 0.97, 0.12, 0.68, 0.08, 0.28, 0.22, 0.02, 0.42, 0.16, 0.66, 0.92, 0.60, 0.40, 0.66, 0.06, 0.78, 0.04, 0.94, 0.24]],
  y: [0.92, [1, 0.12, 0.70, 0.24, 0.94, 0.20, 0.50, 0.28, 0.12, 0.44, 0.14, 0.62, 0.54, 0.72, 0.94, 0.62, 0.30, 0.46, -0.62, 0.20, -1.04, 0.0, -0.84, 0.18, -0.46, 0.60, -0.06, 0.92, 0.24]],
  n: [0.98, [1, 0.10, 0.70, 0.20, 0.96, 0.18, 0.44, 0.15, 0.03, 0.24, 0.52, 0.44, 0.92, 0.60, 0.88, 0.62, 0.42, 0.68, 0.05, 0.82, 0.04, 0.98, 0.24]],
  e: [0.70, [1, 0.24, 0.36, 0.48, 0.66, 0.44, 0.96, 0.24, 0.90, 0.10, 0.52, 0.18, 0.08, 0.42, 0.0, 0.70, 0.24]],
  u: [0.98, [1, 0.12, 0.70, 0.22, 0.94, 0.18, 0.44, 0.24, 0.05, 0.42, 0.06, 0.60, 0.46, 0.70, 0.94, 0.64, 0.44, 0.68, 0.06, 0.82, 0.04, 0.98, 0.24]],
  s: [0.70, [1, 0.20, 0.56, 0.38, 1.02, 0.42, 0.72, 0.52, 0.36, 0.38, 0.02, 0.14, 0.06, 0.30, 0.0, 0.70, 0.24]],
  ' ': [0.62],
};
// the other hand: [width, stroke…], a letter 10 high and as wide as it needs, hacked
const X = {
  V: [7, [0.2, 10, 1.8, 5.6, 3.5, 0.2], [6.9, 10.4, 5.0, 5.0, 3.2, -0.4]], I: [2.4, [1.3, 10.3, 1.0, 5.2, 1.3, -0.3]],
  O: [7.4, [4.6, 10.1, 1.6, 9.2, 0.4, 5.0, 1.8, 0.8, 4.4, 0.0, 7.0, 3.0, 6.8, 7.6, 4.2, 10.0, 2.0, 8.6, 1.0, 5.6]], L: [5.6, [1.0, 10.4, 0.7, 5.0, 0.8, -0.1], [0.3, 0.3, 3.0, 0.0, 6.0, 0.8]],
  E: [5.6, [0.9, 10.2, 0.7, 5.0, 0.9, -0.3], [0.3, 9.6, 3.0, 9.8, 5.7, 10.3], [0.5, 5.4, 2.6, 5.2, 4.9, 5.7], [0.4, 0.2, 3.0, 0.0, 5.9, 0.7]],
  N: [6.8, [0.8, -0.4, 0.7, 5.0, 0.9, 10.2], [0.6, 10.2, 3.4, 5.2, 6.0, 0.0], [6.0, -0.4, 6.1, 5.0, 6.3, 10.6]], C: [6.2, [6.2, 8.4, 4.2, 10.2, 1.6, 8.8, 0.4, 5.0, 1.4, 1.2, 3.8, -0.2, 6.4, 1.8]],
  H: [6.6, [0.9, 10.4, 0.8, 5.0, 0.6, -0.4], [6.0, 10.2, 6.2, 5.2, 6.0, -0.6], [0.4, 5.0, 3.4, 5.5, 6.6, 5.0]], ' ': [3.2],
};
const spline = (p, t, k) => { const n = p.length - 1, x = Math.min(n - 1e-6, Math.max(0, t * n)), i = Math.floor(x), f = x - i, at = (j) => p[Math.max(0, Math.min(n, j))][k], a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f); };
/** Points about `step` px apart along a path of [x, y] through all its points. */
export function sample(p, step) { const q = [], n = p.length - 1; for (let i = 0; i < n; i++) { const l = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]), m = Math.max(1, Math.ceil(l * 1.15 / step)); for (let j = 0; j < m; j++) { const t = (i + j / m) / n; q.push({ x: spline(p, t, 0), y: spline(p, t, 1) }); } } q.push({ x: p[n][0], y: p[n][1] }); return q; }
export const widthOf = (word, set = G) => [...word].reduce((w, c) => w + (set[c] ?? G.a)[0], 0);

/** A word in the fine hand → strokes of samples {x, y, w (half width), c (time it costs)}. x, y: the foot of the first letter, u: px of an x-height. tail: a flourish after the last letter. */
export function handwrite(word, x, y, u, rnd, { step = 1.4, slant = 0.42, thick = 0.105, thin = 0.026, tail = null } = {}) {
  const paths = [], late = []; let X0 = 0, run = null; const j = (k = 0.022) => (rnd() - 0.5) * 2 * k;
  [...word].forEach((ch, li) => {
    const [adv, ...P] = G[ch], dy = li ? j(0.035) : 0, sc = 1 + (li ? j(0.05) : 0), at = []; for (const p of P) { const q = []; for (let i = 1; i < p.length; i += 2) { const gx = X0 + p[i] + j(), gy = p[i + 1] * sc + dy + j(); q.push([x + (gx + gy * slant) * u, y - gy * u]); } if (p[0] === 1 && run) run.push(...q); else if (p[0] === 2) late.push(q); else { run = q; paths.push(run); } at.push(q); }
    if (ch === ' ') run = null; else if (ch >= 'A' && ch <= 'Z') run = null; if (P.length && !run && ch !== ' ' && !(ch >= 'A' && ch <= 'Z')) run = at[0]; X0 += adv * (1 + j(0.02));
  });
  if (tail && run) for (let i = 0; i < tail.length; i += 2) run.push([x + (X0 + tail[i] + tail[i + 1] * slant) * u, y - tail[i + 1] * u]);
  return [...paths, ...late].filter((p) => p.length > 1).map((p) => {
    const q = sample(p, step), n = q.length; let w = thin; const ph = rnd() * 9;
    q.forEach((s, i) => { const a = q[Math.max(0, i - 2)], b = q[Math.min(n - 1, i + 2)], dx = b.x - a.x, dyy = b.y - a.y, l = Math.hypot(dx, dyy) || 1, down = Math.max(0, (dyy / l - 0.05) / 0.95), want = thin + (thick - thin) * down ** 1.15; w += (want - w) * Math.min(1, step / u * 9); const e = Math.min(1, (i + 1) / 5, (n - i) / 9); s.w = Math.max(0.55, w * u * (0.92 + 0.14 * Math.sin(i * step / u * 2.1 + ph)) * (0.35 + 0.65 * e)); const p0 = q[Math.max(0, i - 4)], p1 = q[Math.min(n - 1, i + 4)], bend = Math.abs(Math.atan2((p1.y - s.y) * (s.x - p0.x) - (p1.x - s.x) * (s.y - p0.y), (p1.x - s.x) * (s.x - p0.x) + (p1.y - s.y) * (s.y - p0.y))); s.c = 0.55 + 0.5 * down + 0.9 * Math.min(1.4, bend); });
    q[0].c += 9 * u / 60; return q;   // the pen has to get there
  });
}
/** A path of the brush → samples {x, y, nx, ny, w, load}. load runs out along the stroke. */
export function stroke(p, w, rnd, { step = 3, load = 1, dry = 0.7, wob = 0 } = {}) {
  const q = sample(p, step), n = q.length, ph = rnd() * 9, ph2 = rnd() * 9;
  q.forEach((s, i) => { const k = i / (n - 1), a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1; s.nx = -(b.y - a.y) / l; s.ny = (b.x - a.x) / l; s.k = k; s.w = w * (0.80 + 0.22 * Math.sin(k * 5 + ph) + 0.22 * Math.min(1, k * 7) - 0.34 * k ** 3 + 0.12 * Math.sin(i * step * 0.05 + ph2)); s.load = load * (1 - dry * k ** 1.25); s.c = 1; if (wob) { s.x += s.nx * Math.sin(i * step * 0.021 + ph) * wob; s.y += s.ny * Math.sin(i * step * 0.021 + ph) * wob; } });
  return q;
}
/** A word in the other hand: strokes of the brush, letter after letter. box: [x, y, w, h] it is hacked into. */
export function hack(word, [bx, by, bw, bh], rnd, w, step) {
  const L = [...word], gap = word === 'VIOLENCE' ? 1.5 : 2.3, tot = L.reduce((a, c) => a + X[c][0] + gap, -gap), kx = bw / tot, ky = bh / 10, out = []; let x = bx;
  L.forEach((ch, li) => {
    const [lw, ...P] = X[ch], r = (rnd() - 0.5) * 0.24, s = 0.84 + rnd() * 0.36, dy = (li % 2 ? 0.7 : -0.7) * rnd() + (rnd() - 0.5) * 0.9, cx = x + lw * kx / 2, cy = by + bh / 2;
    for (const p of P) { const q = []; for (let i = 0; i < p.length; i += 2) { const px = (p[i] - lw / 2 + (rnd() - 0.5) * 0.5) * kx, py = -(p[i + 1] - 5 + dy + (rnd() - 0.5) * 0.6) * ky * s; q.push([cx + px * Math.cos(r) - py * Math.sin(r), cy + px * Math.sin(r) + py * Math.cos(r)]); } out.push(Object.assign(stroke(q, w * (0.80 + rnd() * 0.5), rnd, { step, load: 1.16 + rnd() * 0.2, dry: 0.42 + rnd() * 0.42 }), { li }));
      if (rnd() < 0.38) { const a = rnd() * 6.28, d = w * (0.6 + rnd() * 0.8); out.push(Object.assign(stroke(q.map(([X1, Y1]) => [X1 + Math.cos(a) * d + (rnd() - 0.5) * w, Y1 + Math.sin(a) * d + (rnd() - 0.5) * w * 2]), w * (0.45 + rnd() * 0.4), rnd, { step, load: 0.82 + rnd() * 0.2, dry: 0.7 }), { li, again: true })); } }   // once is not enough
    x += (lw + gap) * kx;
  });
  return out;
}

// ---- ink ---------------------------------------------------------------------------------------
export const INK = {
  victoria: { edge: 'rgba(16,4,34,0.62)', body: [[76, 34, 146], [112, 60, 188], [146, 98, 214]], sheen: 'rgba(222,198,255,0.55)' },
  'victoria.x': { edge: 'rgba(10,3,24,0.85)', stain: 'rgba(7,2,16,0.085)', body: [[118, 82, 182], [160, 126, 220], [204, 182, 248]], sheen: 'rgba(240,228,255,0.6)' },   // written over her own violet feathers: paler, in a stain of dark
  sayonara: { edge: 'rgba(28,4,4,0.66)', body: [[142, 98, 40], [184, 136, 62], [212, 168, 92]], sheen: 'rgba(255,232,186,0.55)' },
};
/** Lays the samples a..b of a pen stroke: a dark wet edge under it, the ink pooling and thinning, a sheen on the thick parts. */
export function layInk(g, q, a, b, C, px) {
  g.globalCompositeOperation = 'destination-over'; g.fillStyle = C.edge; for (let i = a; i < b; i += 2) { const s = q[i]; g.beginPath(); g.arc(s.x + 0.5 * px, s.y + 0.9 * px, s.w + 1.1 * px, 0, 6.2832); g.fill(); }
  if (C.stain) { g.fillStyle = C.stain; for (let i = a; i < b; i += 4) { const s = q[i]; for (const r of [5, 10, 17]) { g.beginPath(); g.arc(s.x, s.y + 2 * px, s.w + r * px, 0, 6.2832); g.fill(); } } }
  g.globalCompositeOperation = 'source-over';
  for (let i = a; i < b; i++) { const s = q[i], t = 1 + 0.9 * Math.sin(i * 0.031 + q.length) + 0.35 * Math.sin(i * 0.17), m = Math.max(0, Math.min(1.999, t)), c = C.body[m | 0], d = C.body[(m | 0) + 1], f = m % 1; g.fillStyle = `rgb(${c.map((v, k) => (v + (d[k] - v) * f) | 0).join()})`; g.beginPath(); g.arc(s.x, s.y, s.w, 0, 6.2832); g.fill(); }
  g.fillStyle = C.sheen; for (let i = Math.max(0, a - 9); i < b - 9; i++) { const s = q[i]; if (s.w > 2.1 * px) { g.beginPath(); g.arc(s.x - s.w * 0.30, s.y - s.w * 0.22, s.w * 0.20, 0, 6.2832); g.fill(); } }
}
// ---- blood -------------------------------------------------------------------------------------
const RED = ['rgb(44,2,4)', 'rgb(68,3,7)', 'rgb(92,4,9)', 'rgb(116,7,12)', 'rgb(140,12,16)'], vn = (x, s) => { const i = Math.floor(x), f = x - i, h = (n) => { const v = Math.sin(n * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); }, u = f * f * (3 - 2 * f); return h(i) + (h(i + 1) - h(i)) * u; };
/** Lays the samples a..b of a brush stroke: every hair of the brush has its own blood and runs out at its own time. */
export function layBlood(g, q, a, b, px, hairs = 13) {
  q.seed ??= q.length * 1.37 + q[0].x * 0.11; const S = q.seed; a = Math.max(1, a);
  // thin blood pressed out to the sides: a stain wider than the brush, see-through, torn at its border
  g.lineCap = 'butt'; g.globalCompositeOperation = 'destination-over'; for (let i = a; i < b; i++) { const s = q[i], o = q[i - 1], l = s.load - 0.45; if (l <= 0) continue; g.strokeStyle = `rgba(58,2,5,${(0.62 * Math.min(1, l * 1.6)).toFixed(2)})`; const f = (vn(i * 0.055, S + 31) - 0.5) * s.w * 0.6; g.lineWidth = s.w * (1.55 + 0.95 * vn(i * 0.07, S + 41)); g.beginPath(); g.moveTo(o.x + o.nx * f, o.y + o.ny * f); g.lineTo(s.x + s.nx * f, s.y + s.ny * f); g.stroke(); }
  g.globalCompositeOperation = 'source-over'; g.lineCap = 'round';
  for (let h = 0; h < hairs; h++) {
    const u = (h + 0.5 + (vn(h * 3.1, S) - 0.5) * 0.7) / hairs * 2 - 1, side = Math.abs(u), shy = vn(h * 1.7, S) * 0.55 + side * side * 0.42, from = 6 * vn(h * 2.3, S + 2) * side;
    for (let i = a; i < b; i++) {
      if (i < from) continue; const s = q[i], o = q[i - 1], d = i * 0.045, wet = s.load * 1.12 - shy - (0.22 + 0.75 * (1 - Math.min(1, s.load))) * vn(d * 2.2 + h * 5, S + h); if (wet <= 0) continue;
      const off = u * s.w, off0 = u * o.w, tone = vn(d * 0.8 + h * 0.31, S + 11) * 2.6 + vn(d * 0.21, S + h * 3) * 2.3 - 0.5 * side + 0.7 * (1 - Math.min(1, wet * 2)) - 0.35; g.strokeStyle = RED[Math.max(0, Math.min(4, tone | 0))];
      g.lineWidth = Math.max(0.6 * px, s.w * 2 / hairs * (0.45 + 1.35 * Math.min(1, wet * 1.8))); g.beginPath(); g.moveTo(o.x + o.nx * off0, o.y + o.ny * off0); g.lineTo(s.x + s.nx * off, s.y + s.ny * off); g.stroke();
    }
  }
  // where it lies thick it is wet: broken glints on one shoulder of the stroke
  g.lineCap = 'butt'; for (let i = a; i < b; i++) { const s = q[i], o = q[i - 1], sg = s.nx + s.ny > 0 ? -1 : 1, v = vn(i * 0.11, S + 21); if (s.load < 0.75 || v < 0.62) continue; g.strokeStyle = `rgba(222,96,82,${(0.62 * (v - 0.62) * 2.6 * Math.min(1, s.load)).toFixed(3)})`; g.lineWidth = Math.max(0.7 * px, s.w * (0.06 + 0.08 * v)); const f = s.w * (0.30 + 0.34 * vn(i * 0.03, S + 5)) * sg; g.beginPath(); g.moveTo(o.x + o.nx * f, o.y + o.ny * f); g.lineTo(s.x + s.nx * f, s.y + s.ny * f); g.stroke(); }
}
/** The brush is slammed down: a torn blot with splashes round it. */
export function blot(g, x, y, r, px, rnd) {
  g.globalCompositeOperation = 'source-over'; const n = 22, ph = rnd() * 9, L = Array.from({ length: n }, (_, i) => r * (0.72 + 0.34 * Math.sin(i * 1.9 + ph) * rnd() + (rnd() < 0.16 ? 0.35 + 0.6 * rnd() : 0))); g.fillStyle = RED[1 + (rnd() * 2 | 0)]; g.beginPath();
  for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, b = (i + 0.5) / n * 6.2832, k = L[i % n], m = (k + L[(i + 1) % n]) / 2 * 0.86; if (i) g.quadraticCurveTo(x + Math.cos(a) * k, y + Math.sin(a) * k, x + Math.cos(b) * m, y + Math.sin(b) * m); else g.moveTo(x + Math.cos(b) * m, y + Math.sin(b) * m); } g.fill();
  g.strokeStyle = 'rgba(222,96,82,0.32)'; g.lineWidth = Math.max(0.7 * px, r * 0.09); g.beginPath(); g.arc(x, y, r * 0.52, 3.6, 4.4 + rnd() * 0.5); g.stroke();
}
/** Drops thrown off the brush from (x, y) along (dx, dy). */
export function spatter(g, x, y, dx, dy, n, size, px, rnd) {
  g.globalCompositeOperation = 'source-over'; const l = Math.hypot(dx, dy) || 1, ax = dx / l, ay = dy / l;
  for (let i = 0; i < n; i++) { const f = rnd() ** 1.8, far = size * (0.6 + 9 * f), sp = (rnd() - 0.5) * far * 0.7, r = Math.max(0.45 * px, size * 0.20 * rnd() ** 3.4 * (1.3 - f)), X = x + ax * far - ay * sp, Y = y + ay * far + ax * sp, st = 1 + 2.2 * f * rnd(); g.fillStyle = RED[1 + (rnd() * 3 | 0)]; g.beginPath(); g.ellipse(X, Y, r * st, r, Math.atan2(ay, ax) + (rnd() - 0.5) * 0.5, 0, 6.2832); g.fill(); }
}
/** One run of blood. Steps itself; false when it has stopped and dried. */
export function drip(x, y, w, len, rnd) { return { x, y, w, y0: y, len, v: (1.3 + rnd() * 1.7) * len, ph: rnd() * 9, wait: rnd() * 0.22, t: 0, slow: 0.35 + rnd() * 0.5 }; }
export function runDrip(g, d, dt, px) {
  if ((d.wait -= dt) > 0) return true; d.t += dt; const k = Math.min(1, (d.y - d.y0) / d.len), hang = 0.35 + 0.65 * Math.abs(Math.sin(d.t * 3.1 + d.ph)), y1 = d.y + d.v * dt * hang * (1.02 - k) ** d.slow, x1 = d.x + Math.sin(y1 * 0.035 / px + d.ph) * 0.35 * px * hang, w = d.w * (1 - 0.42 * k);
  g.globalCompositeOperation = 'source-over'; g.lineCap = 'round'; g.strokeStyle = RED[k < 0.5 ? 2 : 1]; g.lineWidth = w * 2; g.beginPath(); g.moveTo(d.x, d.y - 1); g.lineTo(x1, y1); g.stroke(); g.lineCap = 'butt'; g.strokeStyle = 'rgba(206,74,64,0.34)'; g.lineWidth = Math.max(0.5 * px, w * 0.34); g.beginPath(); g.moveTo(d.x - w * 0.45, d.y - w); g.lineTo(x1 - w * 0.45, y1 - w); g.stroke(); d.x = x1; d.y = y1;
  if (k > 0.965 || d.t > 1.7) { g.fillStyle = RED[2]; g.beginPath(); g.ellipse(d.x, d.y, w * 1.28, w * 1.75, 0, 0, 6.2832); g.fill(); g.fillStyle = 'rgba(224,104,90,0.42)'; g.beginPath(); g.ellipse(d.x - w * 0.42, d.y - w * 0.3, w * 0.24, w * 0.5, 0.2, 0, 6.2832); g.fill(); return false; } return true;
}
