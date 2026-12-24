// Far model of a skinned mob: node tools/make-lod.mjs src/assets/mobs/witch.glb src/assets/mobs/witch_lod.glb 2400 [Staff,…  parts to keep whole]
// Edge collapse by quadric error (Garland-Heckbert) over all parts welded together by position, so nothing tears at UV seams or between
// materials. A vertex only ever moves onto another original vertex: skin weights, normals and UVs stay real ones. No textures and no clips in the result.
import { readFileSync, writeFileSync } from 'node:fs';
const [src, dst, want = '2400', keep = ''] = process.argv.slice(2), whole = keep ? new RegExp(keep.replace(/,/g, '|')) : null;
const buf = readFileSync(src), jl = buf.readUInt32LE(12), J = JSON.parse(buf.subarray(20, 20 + jl)), bin = buf.subarray(20 + jl + 8);
const CT = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const read = (i) => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], T = CT[a.componentType], n = NC[a.type], st = v.byteStride ?? n * T.BYTES_PER_ELEMENT, o = (v.byteOffset ?? 0) + (a.byteOffset ?? 0), out = new T(a.count * n);
  for (let k = 0; k < a.count; k++) out.set(new T(bin.buffer.slice(bin.byteOffset + o + k * st, bin.byteOffset + o + k * st + n * T.BYTES_PER_ELEMENT)), k * n); return out; };
const mi = J.meshes.findIndex((_, i) => J.nodes.some((n) => n.mesh === i && n.skin !== undefined)), prims = J.meshes[mi].primitives.map((p) => ({ mat: p.material, name: J.materials[p.material].name, idx: read(p.indices), at: Object.fromEntries(['POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0'].map((k) => [k, read(p.attributes[k])])) }));
// weld
const P = [], W = [], wedge = [], byKey = new Map(), H = Math.max(...prims.map((p) => { let a = 1e9, b = -1e9; for (let i = 0; i < p.at.POSITION.length; i++) { a = Math.min(a, p.at.POSITION[i]); b = Math.max(b, p.at.POSITION[i]); } return b - a; }));
const skinOf = (p, i) => { const m = new Map(); for (let k = 0; k < 4; k++) { const w = p.at.WEIGHTS_0[i * 4 + k]; if (w > 0) m.set(p.at.JOINTS_0[i * 4 + k], (m.get(p.at.JOINTS_0[i * 4 + k]) ?? 0) + w); } return m; };
prims.forEach((p, pi) => { p.v = []; for (let i = 0; i < p.at.POSITION.length / 3; i++) { const q = [0, 1, 2].map((k) => p.at.POSITION[i * 3 + k]), key = q.map((x) => Math.round(x / H * 2e4)).join(); let v = byKey.get(key); if (v === undefined) { byKey.set(key, v = P.length); P.push(q); W.push(skinOf(p, i)); wedge.push([]); } p.v.push(v); wedge[v].push([pi, i]); } });
const T = [], TP = [], TC = [], dead = [], vt = P.map(() => new Set()), sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
prims.forEach((p, pi) => { for (let i = 0; i < p.idx.length; i += 3) { const c = [p.idx[i], p.idx[i + 1], p.idx[i + 2]], t = c.map((x) => p.v[x]); if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue; T.push(t); TC.push(c); TP.push(pi); for (const v of t) vt[v].add(T.length - 1); } });
const nrm = (a, b, c) => cross(sub(b, a), sub(c, a)), Q = P.map(() => new Float64Array(10));
const plane = (q, n, p, w) => { const d = -dot(n, p), a = [n[0], n[1], n[2], d]; let k = 0; for (let i = 0; i < 4; i++) for (let j = i; j < 4; j++) q[k++] += a[i] * a[j] * w; };
const err = (q, p) => { const a = [p[0], p[1], p[2], 1]; let k = 0, s = 0; for (let i = 0; i < 4; i++) for (let j = i; j < 4; j++) s += (i === j ? 1 : 2) * a[i] * a[j] * q[k++]; return Math.max(0, s); };
T.forEach((t) => { const [a, b, c] = t.map((v) => P[v]), n = nrm(a, b, c), l = Math.hypot(...n); if (l < 1e-14) return; const u = n.map((x) => x / l); for (const v of t) plane(Q[v], u, P[v], l / 6); });
const edgeT = (a, b) => [...vt[a]].filter((t) => vt[b].has(t));
T.forEach((t) => { for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3]; if (edgeT(a, b).length === 1) { const e = sub(P[b], P[a]), m = cross(e, nrm(...t.map((v) => P[v]))), l = Math.hypot(...m); if (l > 1e-14) for (const v of [a, b]) plane(Q[v], m.map((x) => x / l), P[a], dot(e, e) * 2); } } });
// loose parts: the tiny ones (rivets, teeth, chain links) may go completely, the others never vanish
const small = new Uint8Array(P.length); { const seen = new Uint8Array(P.length); for (let v = 0; v < P.length; v++) if (!seen[v]) { const q = [v], all = []; seen[v] = 1; while (q.length) { const x = q.pop(); all.push(x); for (const t of vt[x]) for (const y of T[t]) if (!seen[y]) { seen[y] = 1; q.push(y); } }
  const d = [0, 1, 2].map((k) => { const c = all.map((x) => P[x][k]); return Math.max(...c) - Math.min(...c); }); if (Math.hypot(...d) < H * 0.045) for (const x of all) small[x] = 1; } }
const skinD = (a, b) => { let d = 0; for (const [j, w] of W[a]) d += Math.abs(w - (W[b].get(j) ?? 0)); for (const [j, w] of W[b]) if (!W[a].has(j)) d += w; return d; };
const uv = (pi, i) => [prims[pi].at.TEXCOORD_0[i * 2], prims[pi].at.TEXCOORD_0[i * 2 + 1]];
/** The vertex of part pi at v that continues the corner i: nearest in UV, facing the same way. */
const wedgeAt = (v, pi, i) => { let b = -1, bd = Infinity; const u = uv(pi, i), N = prims[pi].at.NORMAL; for (const [q, k] of wedge[v]) if (q === pi) { const w = uv(pi, k), d = Math.hypot(w[0] - u[0], w[1] - u[1]) + 0.05 * (1 - N[i * 3] * N[k * 3] - N[i * 3 + 1] * N[k * 3 + 1] - N[i * 3 + 2] * N[k * 3 + 2]); if (d < bd) { bd = d; b = k; } } return [b, bd]; };
const cost = (u, v) => {   // u onto v; Infinity: not allowed
  let uvd = 0; const shared = edgeT(u, v); if (!shared.length || (!small[u] && vt[u].size + vt[v].size - 2 * shared.length < 2)) return Infinity;
  for (const t of vt[u]) { const k = T[t].indexOf(u); if (whole?.test(prims[TP[t]].name)) return Infinity; const [w, d] = wedgeAt(v, TP[t], TC[t][k]); if (w < 0) return Infinity; uvd = Math.max(uvd, d);
    if (T[t].includes(v)) continue; const o = T[t].map((x) => P[x]), n0 = nrm(...o); o[k] = P[v]; const n1 = nrm(...o), l = Math.hypot(...n0) * Math.hypot(...n1); if (!small[u] && (l < 1e-16 || dot(n0, n1) < l * 0.2)) return Infinity; }
  const nu = new Set(), sh = new Set(); for (const t of vt[u]) for (const x of T[t]) nu.add(x); for (const t of vt[v]) for (const x of T[t]) if (x !== u && x !== v && nu.has(x)) sh.add(x); if (!small[u] && sh.size > shared.length) return Infinity;   // would pinch the surface
  const l2 = dot(sub(P[u], P[v]), sub(P[u], P[v])); return err(Q[u], P[v]) + err(Q[v], P[v]) + l2 * l2 * 0.02 + l2 * H * H * 1e-4 * (0.2 + skinD(u, v) + uvd * 2);
};
// binary heap of [cost, u, v, stamp]
const heap = [], stamp = new Uint32Array(P.length); const push = (e) => { let i = heap.length; heap.push(e); while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[i], heap[c]] = [heap[c], heap[i]]; i = c; } } return r; };
const offer = (u) => { let b = Infinity, bv = -1; for (const t of vt[u]) for (const v of T[t]) if (v !== u) { const c = cost(u, v); if (c < b) { b = c; bv = v; } } if (bv >= 0) push([b, u, bv, stamp[u]]); };
for (let u = 0; u < P.length; u++) offer(u);
let left = T.length; const n0 = left;
while (left > +want && heap.length) {
  const [, u, v, s] = pop(); if (s !== stamp[u] || !vt[u].size) continue; const c = cost(u, v); if (c === Infinity) { offer(u); continue; }
  const ring = new Set(); for (const t of vt[u]) for (const x of T[t]) ring.add(x);
  for (const t of [...vt[u]]) { if (T[t].includes(v)) { dead[t] = true; left--; for (const x of T[t]) vt[x].delete(t); } else { const k = T[t].indexOf(u); TC[t][k] = wedgeAt(v, TP[t], TC[t][k])[0]; T[t][k] = v; vt[v].add(t); } }
  vt[u].clear(); for (let i = 0; i < 10; i++) Q[v][i] += Q[u][i]; ring.delete(u); for (const x of ring) { stamp[x]++; offer(x); }
}
// write: the same nodes and skin, the materials by name only
const views = [], acc = [], parts = []; let off = 0; const add = (arr, type, target, mm) => { const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength); while (off % 4) { parts.push(Buffer.alloc(1)); off++; } views.push({ buffer: 0, byteOffset: off, byteLength: b.length, ...(target ? { target } : {}) }); parts.push(b); off += b.length;
  const a = { bufferView: views.length - 1, componentType: +Object.keys(CT).find((k) => arr instanceof CT[k]), count: arr.length / NC[type], type }; if (mm) { a.min = [1e9, 1e9, 1e9]; a.max = [-1e9, -1e9, -1e9]; arr.forEach((x, i) => { a.min[i % 3] = Math.min(a.min[i % 3], x); a.max[i % 3] = Math.max(a.max[i % 3], x); }); } acc.push(a); return acc.length - 1; };
const mats = [], out = [];
prims.forEach((p, pi) => {
  const map = new Map(), idx = []; T.forEach((_, t) => { if (!dead[t] && TP[t] === pi) for (const c of TC[t]) { if (!map.has(c)) map.set(c, map.size); idx.push(map.get(c)); } }); if (!idx.length) return;
  const attributes = {}; for (const [k, n, type] of [['POSITION', 3, 'VEC3'], ['NORMAL', 3, 'VEC3'], ['TEXCOORD_0', 2, 'VEC2'], ['JOINTS_0', 4, 'VEC4'], ['WEIGHTS_0', 4, 'VEC4']]) { const a = new p.at[k].constructor(map.size * n); for (const [c, i] of map) a.set(p.at[k].subarray(c * n, c * n + n), i * n); attributes[k] = add(a, type, 34962, k === 'POSITION'); }
  mats.push({ name: p.name }); out.push({ attributes, indices: add(new Uint16Array(idx), 'SCALAR', 34963), material: mats.length - 1 }); console.log(p.name, p.idx.length / 3, '→', idx.length / 3);
});
const si = J.nodes.find((n) => n.mesh === mi).skin, skin = { ...J.skins[si], inverseBindMatrices: add(read(J.skins[si].inverseBindMatrices), 'MAT4') };
const nodes = J.nodes.map((n) => { const m = { ...n }; if (m.mesh !== undefined) { if (m.mesh === mi) { m.mesh = 0; m.skin = 0; } else { delete m.mesh; delete m.skin; } } return m; });
const js = JSON.stringify({ asset: { version: '2.0', generator: 'make-lod' }, scene: J.scene ?? 0, scenes: J.scenes, nodes, meshes: [{ name: J.meshes[mi].name, primitives: out }], skins: [skin], materials: mats, accessors: acc, bufferViews: views, buffers: [{ byteLength: off }] });
const jb = Buffer.from(js + ' '.repeat((4 - Buffer.byteLength(js) % 4) % 4)), bb = Buffer.concat([...parts, Buffer.alloc((4 - off % 4) % 4)]), h = Buffer.alloc(20), h2 = Buffer.alloc(8);
h.writeUInt32LE(0x46546c67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + jb.length + bb.length, 8); h.writeUInt32LE(jb.length, 12); h.writeUInt32LE(0x4e4f534a, 16); h2.writeUInt32LE(bb.length, 0); h2.writeUInt32LE(0x004e4942, 4);
writeFileSync(dst, Buffer.concat([h, jb, h2, bb])); console.log(src, n0, '→', left, 'triangles', ((28 + jb.length + bb.length) / 1024).toFixed(0) + ' kB');
