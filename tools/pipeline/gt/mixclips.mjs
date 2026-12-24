// Build new clips of a game mob GLB out of poses of the clips it already has: a wind-up that is held, a blow that lands at an exact moment.
//   node mixclips.mjs <in.glb> <out.glb> <spec.json>       spec: { "mix": { name: [key, key, …] }, "drop": [clips to throw out afterwards], "loop": [clips] }
// loop: a limb that ends its round somewhere else than it began (it would snap back every time) is led home, a little in every frame
// key = [t, clip, src, ease?, { bone: [x, y, z] degrees }?]: at t seconds the new clip shows the pose `clip` has at `src` seconds. Between two keys of
// the same clip that clip is played through (time bent by the ease of the second key), otherwise one pose turns into the other.
// ease: s soft (default) · i slow then fast (a blow) · o fast then slow (hauled up, then held) · l even
import { NodeIO, VertexLayout } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune } from '@gltf-transform/functions';
import { readFileSync } from 'node:fs';
const [, , base, out, specF] = process.argv, spec = JSON.parse(readFileSync(specF, 'utf8')), FPS = 30;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).setVertexLayout(VertexLayout.SEPARATE), D = await io.read(base), root = D.getRoot(), buf = root.listBuffers()[0];
const anims = new Map(root.listAnimations().map((a) => [a.getName(), a]));
const EASE = { s: (x) => x * x * (3 - 2 * x), i: (x) => x * x * x * 0.6 + x * x * 0.4, o: (x) => 1 - (1 - x) ** 3, l: (x) => x };
const slerp = (a, b, k) => { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; const s = d < 0 ? -1 : 1; d *= s; let u = 1 - k, v = k; if (d < 0.9995) { const th = Math.acos(d), n = Math.sin(th); u = Math.sin((1 - k) * th) / n; v = Math.sin(k * th) / n; } const q = a.map((x, i) => x * u + s * v * b[i]), L = Math.hypot(...q); return q.map((x) => x / L); };
const mulQ = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const euler = ([x, y, z]) => { const h = Math.PI / 360, q = (i, d) => { const r = [0, 0, 0, Math.cos(d * h)]; r[i] = Math.sin(d * h); return r; }; return mulQ(mulQ(q(1, y), q(0, x)), q(2, z)); };
const cache = new Map();   // clip → [{ node, path, T, V }]
const chans = (n) => { if (!cache.has(n)) { const a = anims.get(n); if (!a) throw new Error('no clip ' + n); cache.set(n, a.listChannels().filter((c) => c.getTargetNode() && c.getTargetPath() !== 'scale').map((c) => { const s = c.getSampler(), V = s.getOutput(); return { node: c.getTargetNode(), path: c.getTargetPath(), T: s.getInput().getArray(), V: Array.from({ length: V.getCount() }, (_, i) => V.getElement(i, [])) }; })); } return cache.get(n); };
const at = (c, t) => { const { T, V } = c; if (t <= T[0]) return V[0]; if (t >= T[T.length - 1]) return V[T.length - 1]; let i = 1; while (T[i] < t) i++; const k = (t - T[i - 1]) / (T[i] - T[i - 1]); return c.path === 'rotation' ? slerp(V[i - 1], V[i], k) : V[i - 1].map((x, q) => x + (V[i][q] - x) * k); };
const rest = (n, p) => (p === 'rotation' ? n.getRotation() : n.getTranslation());
for (const n of spec.loop ?? []) for (const c of anims.get(n).listChannels()) {
  if (c.getTargetPath() !== 'rotation') continue; const s = c.getSampler(), V = s.getOutput(), N = V.getCount(), T = s.getInput().getArray(); if (N < 3) continue; const a = V.getElement(0, []), b = V.getElement(N - 1, []), inv = [-b[0], -b[1], -b[2], b[3]]; let d = mulQ(inv, a); if (d[3] < 0) d = d.map((x) => -x); const deg = 2 * Math.acos(Math.min(1, d[3])) * 180 / Math.PI; if (deg < 1.5) continue;
  const o = new Int16Array(N * 4); let p = null; for (let i = 0; i < N; i++) { let q = mulQ(V.getElement(i, []), slerp([0, 0, 0, 1], d, (T[i] - T[0]) / (T[N - 1] - T[0]))); if (p && p.reduce((x, y, k) => x + y * q[k], 0) < 0) q = q.map((x) => -x); p = q; q.forEach((x, k) => { o[i * 4 + k] = Math.round(Math.max(-1, Math.min(1, x)) * 32767); }); }
  s.setOutput(D.createAccessor().setBuffer(buf).setType('VEC4').setArray(o).setNormalized(true)); console.log(n, 'closed', c.getTargetNode().getName(), deg.toFixed(1) + '°');
}
for (const [name, keys] of Object.entries(spec.mix ?? {})) {
  anims.get(name)?.dispose();
  const N = Math.round(keys[keys.length - 1][0] * FPS) + 1, tracks = new Map(), used = [...new Set(keys.map((k) => k[1]))];
  for (const u of used) for (const c of chans(u)) { const id = c.node.getName() + '|' + c.path; if (!tracks.has(id)) tracks.set(id, { node: c.node, path: c.path, src: {} }); tracks.get(id).src[u] = c; }
  const time = D.createAccessor().setType('SCALAR').setBuffer(buf).setArray(Float32Array.from({ length: N }, (_, i) => i / FPS)), one = D.createAccessor().setType('SCALAR').setBuffer(buf).setArray(new Float32Array([0])), A = D.createAnimation(name);
  for (const { node, path, src } of tracks.values()) {
    const val = (clip, t) => (src[clip] ? at(src[clip], t) : rest(node, path)), rows = [], mixV = path === 'rotation' ? slerp : (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
    const add = (k) => (path === 'rotation' && k[4]?.[node.getName()] ? euler(k[4][node.getName()]) : null), I = [0, 0, 0, 1], any = keys.some(add);
    for (let f = 0; f < N; f++) {
      const t = f / FPS; let i = 1; while (i < keys.length - 1 && keys[i][0] < t) i++; const a = keys[i - 1], b = keys[i], x = EASE[b[3] ?? 's'](Math.min(1, Math.max(0, (t - a[0]) / Math.max(1e-6, b[0] - a[0]))));
      let v = a[1] === b[1] && !b[5] ? val(a[1], a[2] + (b[2] - a[2]) * x) : mixV(val(a[1], a[2]), val(b[1], b[2]), x);
      if (any) v = mulQ(v, slerp(add(a) ?? I, add(b) ?? I, x)); rows.push(v);
    }
    const flat = rows.every((r) => r.every((x, q) => Math.abs(x - rows[0][q]) < 2e-5)), R = flat ? [rows[0]] : rows, n = R[0].length, d = new Float32Array(R.length * n); R.forEach((r, i) => d.set(r, i * n));
    const acc = D.createAccessor().setBuffer(buf).setType(n === 4 ? 'VEC4' : 'VEC3'); if (path === 'rotation') acc.setArray(Int16Array.from(d, (x) => Math.round(Math.max(-1, Math.min(1, x)) * 32767))).setNormalized(true); else acc.setArray(d);
    const s = D.createAnimationSampler().setInput(flat ? one : time).setOutput(acc).setInterpolation('LINEAR'); A.addSampler(s).addChannel(D.createAnimationChannel().setSampler(s).setTargetNode(node).setTargetPath(path));
  }
}
const drop = new Set(spec.drop ?? []); for (const a of root.listAnimations()) if (drop.has(a.getName())) a.dispose();
await D.transform(prune({ keepLeaves: true, keepAttributes: true, keepIndices: true, keepSolidTextures: true }));
await io.write(out, D);
console.log(out, root.listAnimations().map((a) => a.getName() + ':' + Math.max(...a.listSamplers().map((s) => s.getInput().getMax([])[0])).toFixed(2)).join(' '));
