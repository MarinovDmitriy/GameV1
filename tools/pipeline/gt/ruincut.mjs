// Cut a big ruin model into anonymous broken-masonry pieces (one GLB, one shared atlas, a named node per piece).
//   node ruincut.mjs <scene.gltf> <repo root> <out.glb> [boxes.js]
// Every cut is a jagged break (noise-warped plane) closed with a brick cap; the unused third of the atlas is cropped
// and the tile left free by the discarded parts is refilled with the game's own brick (used by the caps).
import fs from 'node:fs';
import path from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { quantize, meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import earcut from 'earcut';
const [src, repo, out, boxesOut] = process.argv.slice(2), dir = path.dirname(src);
await MeshoptEncoder.ready; await MeshoptSimplifier.ready; sharp.cache(false);
const lim = { limitInputPixels: false };

// ---- pieces: box = [x0, x1, y1, z0, z1] in metres of the source; jag = how rough the breaks are; tris = budget
const PIECES = JSON.parse(fs.readFileSync(new URL('./ruincut.json', import.meta.url)));

// ---- source triangles (metres)
const g = JSON.parse(fs.readFileSync(src)), bin = fs.readFileSync(path.join(dir, g.buffers[0].uri));
const acc = (i) => {
  const a = g.accessors[i], v = g.bufferViews[a.bufferView], n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], o = [], sz = a.componentType === 5123 ? 2 : 4, st = v.byteStride ?? n * sz, b0 = (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
  for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) { const p = b0 + k * st + c * sz; o.push(a.componentType === 5126 ? bin.readFloatLE(p) : a.componentType === 5125 ? bin.readUInt32LE(p) : bin.readUInt16LE(p)); }
  return o;
};
const T = [];   // triangle = [v, v, v], v = [x, y, z, u, v, nx, ny, nz]
for (const m of g.meshes) for (const p of m.primitives) {
  const P = acc(p.attributes.POSITION), U = acc(p.attributes.TEXCOORD_0), N = acc(p.attributes.NORMAL), I = acc(p.indices);
  const V = (i) => [P[i * 3] / 100, P[i * 3 + 1] / 100, P[i * 3 + 2] / 100, U[i * 2], U[i * 2 + 1], N[i * 3], N[i * 3 + 1], N[i * 3 + 2]];
  for (let t = 0; t < I.length; t += 3) T.push([V(I[t]), V(I[t + 1]), V(I[t + 2])]);
}

// ---- break surface noise
const h2 = (x, y, s) => { const q = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return q - Math.floor(q); };
const vn = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, k = y - j, a = f * f * (3 - 2 * f), b = k * k * (3 - 2 * k); return (h2(i, j, s) * (1 - a) + h2(i + 1, j, s) * a) * (1 - b) + (h2(i, j + 1, s) * (1 - a) + h2(i + 1, j + 1, s) * a) * b; };
const jagOf = (amp, s) => (p, q) => amp * ((vn(p * 0.45, q * 0.45, s) - 0.5) * 1.5 + (vn(p * 1.6, q * 1.6, s + 3) - 0.5) * 0.6 + (h2(Math.floor(p / 0.32), Math.floor(q / 0.18), s) - 0.5) * 0.28);
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const key = (p) => `${Math.round(p[0] * 5e3)},${Math.round(p[1] * 5e3)},${Math.round(p[2] * 5e3)}`;

function cut(tris, ax, sg, val, amp, seed) {
  const o1 = ax === 0 ? 2 : 0, o2 = ax === 1 ? 2 : 1, J = jagOf(amp, seed), D = (p) => sg * (p[ax] + J(p[o1], p[o2]) - val), band = amp + 0.4;
  const fine = [];
  const split = (t, d) => {
    let best = -1, bl = 0.34; for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3], l = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (l > bl) { bl = l; best = k; } }
    const ds = t.map((p) => sg * (p[ax] - val)), lo = Math.min(...ds), hi = Math.max(...ds);
    if (lo > band) return; if (best < 0 || d > 14 || hi < -band) { fine.push(t); return; }
    const a = t[best], b = t[(best + 1) % 3], c = t[(best + 2) % 3], m = lerp(a, b, 0.5); split([a, m, c], d + 1); split([m, b, c], d + 1);
  };
  for (const t of tris) split(t, 0);
  const res = [], next = new Map(), pts = new Map();
  for (const t of fine) {
    const d = t.map(D); if (d.every((v) => v <= 0)) { res.push(t); continue; } if (d.every((v) => v > 0)) continue;
    const poly = [], cutP = [];
    for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3], da = d[k], db = d[(k + 1) % 3]; if (da <= 0) poly.push(a); if ((da <= 0) !== (db <= 0)) { const m = lerp(a, b, da / (da - db)); poly.push(m); cutP.push([m, da <= 0]); } }
    for (let k = 1; k + 1 < poly.length; k++) res.push([poly[0], poly[k], poly[k + 1]]);
    if (cutP.length === 2) { const ex = cutP.find((c) => c[1])[0], en = cutP.find((c) => !c[1])[0], a = key(ex), b = key(en); if (a !== b) { pts.set(a, ex); pts.set(b, en); if (!next.has(b)) next.set(b, []); next.get(b).push(a); } }
  }
  // chain the open edge into loops, cap them
  const loops = [];
  while (next.size) {
    const s = next.keys().next().value, loop = []; let c = s;
    while (next.has(c)) { loop.push(pts.get(c)); const l = next.get(c), n = l.pop(); if (!l.length) next.delete(c); c = n; if (c === s) break; }
    if (loop.length >= 3) loops.push(loop);
  }
  const area = (l) => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[o1] * q[o2] - q[o1] * p[o2]; }, 0) / 2;
  const inside = (p, l) => { let r = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][o2] > p[o2]) !== (l[j][o2] > p[o2]) && p[o1] < (l[j][o1] - l[i][o1]) * (p[o2] - l[i][o2]) / (l[j][o2] - l[i][o2]) + l[i][o1]) r = !r; return r; };
  loops.sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
  const outer = []; for (const l of loops) { if (Math.abs(area(l)) < 0.004) continue; const h = outer.find((o) => Math.sign(area(o.l)) !== Math.sign(area(l)) && inside(l[0], o.l)); if (h) h.h.push(l); else outer.push({ l, h: [] }); }
  const W = (p, q) => { const v = [0, 0, 0, 0.36 + ((p + 60) % 10) * 0.028, 0.69 + ((q + 60) % 10) * 0.028, 0, 0, 0]; v[o1] = p; v[o2] = q; v[ax] = val - J(p, q); return v; };
  let caps = 0;
  for (const { l, h } of outer) {
    const flat = [], hs = [], all = []; for (const r of [l, ...h]) { if (all.length) hs.push(all.length); for (const p of r) { flat.push(p[o1], p[o2]); all.push(p); } }
    const id = earcut(flat, hs), qs = [], minU = Math.min(...l.map((p) => p[o1])), minV = Math.min(...l.map((p) => p[o2]));
    const emit = (a, b, c, d) => {
      const E = [[a, b], [b, c], [c, a]].map(([x, y]) => Math.hypot(x[o1] - y[o1], x[o2] - y[o2])), k = E.indexOf(Math.max(...E));
      if (E[k] > 0.4 && d < 9) { const [x, y, z] = [[a, b, c], [b, c, a], [c, a, b]][k], m = W((x[o1] + y[o1]) / 2, (x[o2] + y[o2]) / 2); emit(x, m, z, d + 1); emit(m, y, z, d + 1); return; }
      qs.push([a, b, c]);
    };
    for (let k = 0; k < id.length; k += 3) emit(all[id[k]], all[id[k + 1]], all[id[k + 2]], 0);
    for (const q of qs) {
      const v = q.map((p) => { const r = p.slice(); r[3] = 0.345 + Math.min(11, p[o1] - minU) * 0.028; r[4] = 0.678 + Math.min(11, p[o2] - minV) * 0.028; return r; });
      const [a, b, c] = v, e = [0, 1, 2].map((i) => b[i] - a[i]), f = [0, 1, 2].map((i) => c[i] - a[i]); let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      const L = Math.hypot(...n) || 1; let flip = n[ax] * sg < 0; n = n.map((x) => (flip ? -x : x) / L); for (const r of v) { r[5] = n[0]; r[6] = n[1]; r[7] = n[2]; } res.push(flip ? [a, c, b] : v); caps++;
    }
  }
  return res;
}

// collision boxes [x0, x1, z0, z1, bottom, top]: 0.5 m footprint cells × height bands, merged greedily; window openings
// wider than a cell stay open, so shots pass through them and sills can be vaulted
const BANDS = [[-0.3, 1], [1, 2], [2, 3], [3, 4], [4, 6], [6, 40]], CELL = 0.5, BOXES = {};
function boxes(P, I, lo, hi) {
  const nx = Math.ceil((hi[0] - lo[0]) / CELL), nz = Math.ceil((hi[2] - lo[2]) / CELL), cells = new Map();
  for (let t = 0; t < I.length; t += 3) {
    const V = (o) => [P[o], P[o + 1], P[o + 2]], A = V(I[t] * 3), B = V(I[t + 1] * 3), C = V(I[t + 2] * 3), D = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), n = Math.max(1, Math.ceil(Math.max(D(A, B), D(A, C), D(B, C)) / 0.15));
    for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) { const p = A.map((v, k) => v + (B[k] - v) * i / n + (C[k] - v) * j / n), x = Math.min(nx - 1, Math.floor((p[0] - lo[0]) / CELL)), z = Math.min(nz - 1, Math.floor((p[2] - lo[2]) / CELL)), k = x * 4096 + z; let e = cells.get(k); if (!e) cells.set(k, e = new Set()); e.add(Math.floor(p[1] / 0.25)); }
  }
  const mask = new Map(); for (const [k, e] of cells) { let m = 0; BANDS.forEach(([y0, y1], i) => { let n = 0; const top = Math.min(y1, hi[1]); for (let y = Math.floor(y0 / 0.25); y < top / 0.25; y++) if (e.has(y)) n++; if (n >= (i === 5 ? 6 : (Math.min(y1, y0 + 2) - Math.max(0, y0)) / 0.25 * 0.4)) m |= 1 << i; }); if (m) mask.set(k, m); }
  const res = [];
  for (let x = 0; x < nx; x++) for (let z = 0; z < nz; z++) {
    const m = mask.get(x * 4096 + z); if (!m) continue; let w = 1, d = 1;
    const ok = (x0, x1, z0, z1) => { for (let i = x0; i < x1; i++) for (let j = z0; j < z1; j++) if (mask.get(i * 4096 + j) !== m) return false; return true; };
    const growX = () => { while (ok(x + w, x + w + 1, z, z + d)) w++; }, growZ = () => { while (ok(x, x + w, z + d, z + d + 1)) d++; }; if (nx > nz) { growX(); growZ(); } else { growZ(); growX(); }
    for (let i = x; i < x + w; i++) for (let j = z; j < z + d; j++) mask.delete(i * 4096 + j);
    for (let b = 0; b < 6; b++) if (m & (1 << b)) { let e = b; while (e < 5 && m & (1 << (e + 1))) e++; const y0 = b ? BANDS[b][0] : 0, y1 = e === 5 ? hi[1] : Math.min(hi[1], BANDS[e][1]); if (y0 < 6 && w * d > 1) res.push([lo[0] + x * CELL, lo[0] + (x + w) * CELL, lo[2] + z * CELL, lo[2] + (z + d) * CELL, y0, y1].map((v) => +v.toFixed(2))); b = e; }
  }
  return res;
}

const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene();
const img = async (pipeline, name) => doc.createTexture(name).setImage(new Uint8Array(await pipeline.toBuffer())).setMimeType('image/webp');
// atlas: keep the left two thirds, refill the bottom-middle tile with brick, darken nothing (tint is the map's job)
const tile = Math.round(8192 / 3), t0 = 8192 - tile, rep = 737;
const brick = async (f, dim) => { const one = await sharp(`${repo}/src/assets/tex/brick_${f}.webp`).resize(rep, rep).modulate(dim ? { brightness: dim } : {}).png().toBuffer(), c = []; for (let i = 0; i * rep < tile; i++) for (let j = 0; j * rep < tile; j++) c.push({ input: one, left: i * rep, top: j * rep }); return sharp({ create: { width: rep * 4, height: rep * 4, channels: 3, background: '#000' } }).composite(c).png().toBuffer().then((b) => sharp(b).extract({ left: 0, top: 0, width: tile, height: tile }).png().toBuffer()); };
const atlas = async (file, f, w, q, dim) => { const b = await brick(f, dim), full = await sharp(path.join(dir, file), lim).removeAlpha().composite([{ input: b, left: tile, top: t0 }]).png({ compressionLevel: 1 }).toBuffer(); return sharp(full, lim).extract({ left: 0, top: 0, width: 5461, height: 8192 }).resize(w, Math.round(w * 1.5)).webp({ quality: q }); };
const tx = (n) => g.images.find((i) => i.uri.includes(n)).uri;
const mat = doc.createMaterial('ruin').setBaseColorTexture(await img(await atlas(tx('BaseColor'), 'alb', 2730, 86, 0.8), 'ruin_base')).setNormalTexture(await img(await atlas(tx('Normal'), 'nrm', 2048, 84), 'ruin_nrm'))
  .setMetallicRoughnessTexture(await img(await atlas(tx('ORM'), 'arm', 1024, 84), 'ruin_orm')).setMetallicFactor(0).setRoughnessFactor(1);

for (const [i, p] of PIECES.entries()) {
  const [x0, x1, y1, z0, z1] = p.box, jag = p.jag ?? 0.8, m = 2.2;
  let t = T.filter((q) => Math.min(q[0][0], q[1][0], q[2][0]) < x1 + m && Math.max(q[0][0], q[1][0], q[2][0]) > x0 - m && Math.min(q[0][2], q[1][2], q[2][2]) < z1 + m && Math.max(q[0][2], q[1][2], q[2][2]) > z0 - m && Math.min(q[0][1], q[1][1], q[2][1]) < y1 + m);
  const sides = [[0, 1, x1], [0, -1, x0], [2, 1, z1], [2, -1, z0], [1, 1, y1]]; if (p.y0 != null) sides.push([1, -1, p.y0]);
  sides.forEach(([a, s, v], k) => { t = cut(t, a, s, v, (a === 1 && s > 0 ? p.jagTop ?? jag * 2 : (p.clean ?? []).includes(k) ? 0.02 : jag), i * 7 + k); });
  // drop the crumbs a jagged cut leaves hanging in the air (small islands)
  { const par = new Map(), f = (k) => { while (par.get(k) !== k) k = par.get(k); return k; }; for (const q of t) { const k = q.map(key); for (const a of k) if (!par.has(a)) par.set(a, a); par.set(f(k[0]), f(k[1])); par.set(f(k[1]), f(k[2])); }
    const bb = new Map(); for (const q of t) { const r = f(key(q[0])), b = bb.get(r) ?? [9e9, 9e9, 9e9, -9e9, -9e9, -9e9]; for (const v of q) for (let c = 0; c < 3; c++) { b[c] = Math.min(b[c], v[c]); b[c + 3] = Math.max(b[c + 3], v[c]); } bb.set(r, b); }
    t = t.filter((q) => { const b = bb.get(f(key(q[0]))); return Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) > (p.crumb ?? 1.6); }); }
  // weld, simplify
  const map = new Map(), pos = [], uv = [], nor = [], idx = [];
  for (const q of t) for (const v of q) { const k = v.map((c, j) => Math.round(c * (j < 3 ? 2e3 : j < 5 ? 2e4 : 40))).join(); let id = map.get(k); if (id == null) { map.set(k, id = pos.length / 3); pos.push(v[0], v[1], v[2]); uv.push(v[3] * 1.5, v[4]); const L = Math.hypot(v[5], v[6], v[7]) || 1; nor.push(v[5] / L, v[6] / L, v[7] / L); } idx.push(id); }
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let k = 0; k < pos.length; k++) { lo[k % 3] = Math.min(lo[k % 3], pos[k]); hi[k % 3] = Math.max(hi[k % 3], pos[k]); }
  const cx = (lo[0] + hi[0]) / 2, cz = (lo[2] + hi[2]) / 2, cy = p.y0 != null ? lo[1] : 0; for (let k = 0; k < pos.length; k += 3) { pos[k] -= cx; pos[k + 1] -= cy; pos[k + 2] -= cz; }
  const P = new Float32Array(pos), at = new Float32Array(pos.length / 3 * 5); for (let k = 0; k < pos.length / 3; k++) at.set([uv[k * 2] * 6, uv[k * 2 + 1] * 6, nor[k * 3] * 0.5, nor[k * 3 + 1] * 0.5, nor[k * 3 + 2] * 0.5], k * 5);
  let I = Uint32Array.from(idx), e = 0; const target = (p.tris ?? 9000) * 3;
  if (I.length > target) [I, e] = MeshoptSimplifier.simplifyWithAttributes(I, P, 3, at, 5, [1, 1, 1, 1, 1], null, target, p.err ?? 0.02, []);
  const [remap, n] = MeshoptEncoder.reorderMesh(I, true, true), rP = new Float32Array(n * 3), rN = new Float32Array(n * 3), rU = new Float32Array(n * 2);
  for (let k = 0; k < remap.length; k++) { const r = remap[k]; if (r === 0xffffffff) continue; for (let c = 0; c < 3; c++) { rP[r * 3 + c] = P[k * 3 + c]; rN[r * 3 + c] = nor[k * 3 + c]; } rU[r * 2] = uv[k * 2]; rU[r * 2 + 1] = uv[k * 2 + 1]; }
  BOXES[p.name] = boxes(P, I, [lo[0] - cx, lo[1] - cy, lo[2] - cz], [hi[0] - cx, hi[1] - cy, hi[2] - cz]);
  const A = (type, arr) => doc.createAccessor().setType(type).setArray(arr).setBuffer(buf);
  const prim = doc.createPrimitive().setAttribute('POSITION', A('VEC3', rP)).setAttribute('NORMAL', A('VEC3', rN)).setAttribute('TEXCOORD_0', A('VEC2', rU)).setIndices(A('SCALAR', I)).setMaterial(mat);
  scene.addChild(doc.createNode('kit_' + p.name).setMesh(doc.createMesh(p.name).addPrimitive(prim)));
  console.log(p.name.padEnd(10), 'tris', idx.length / 3, '->', I.length / 3, 'boxes', BOXES[p.name].length, 'size', lo.map((v, k) => (hi[k] - v).toFixed(1)).join(' x '));
}
await doc.transform(quantize({ quantizePosition: 14, quantizeTexcoord: 14 }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder }).write(out, doc);
console.log('written', out, (fs.statSync(out).size / 1048576).toFixed(1), 'MB');
if (boxesOut) fs.writeFileSync(boxesOut, `// Collision boxes of the ruin pieces, piece-local metres: [x0, x1, z0, z1, bottom, top]. Baked by tools/pipeline/gt/ruincut.mjs.\nexport const RUIN_BOXES = {\n${Object.entries(BOXES).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`).join('\n')}\n};\n`);
