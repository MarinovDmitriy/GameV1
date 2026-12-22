// Split the throne-room model into props (one GLB, a node per prop, origin = centre of the base):
//   node throneprep.mjs <scene.gltf> <out.glb>
import fs from 'node:fs';
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { quantize, meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const [src, out] = process.argv.slice(2), io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const S = await io.read(src), byName = {};
for (const n of S.getRoot().listNodes()) if (n.getMesh()) byName[n.getName()] = n;
// prop: parts = [source node, triangle budget, texture size]; half: keep only x > 0 (the source holds a mirrored pair)
const PROPS = [
  { name: 'throne', parts: [['Object_7', 4000, 1024], ['Object_8', 100, 1024], ['Object_9', 300, 256], ['Object_10', 1500, 256], ['Object_12', 23000, 512]] },
  { name: 'cloth', half: true, lum: true, parts: [['Object_18', 3000, 1024]] },
  { name: 'eye', half: true, parts: [['Object_19', 1200, 1024]] },
  { name: 'hanger', half: true, parts: [['Object_21', 2600, 512]] },
  { name: 'candelabra', half: true, parts: [['Object_27', 4500, 1024], ['Object_29', 900, 256], ['Object_30', 300, 256]] },
];
const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene(), mats = new Map();
async function material(m, size, lum) {
  if (mats.has(m)) return mats.get(m);
  const tex = async (t, l) => { if (!t) return null; let s = sharp(Buffer.from(t.getImage())).removeAlpha().resize(size, size); if (l) s = s.greyscale().linear(5.2, -60).blur(0.6).toColourspace('srgb'); return doc.createTexture(m.getName()).setImage(new Uint8Array(await s.webp({ quality: 88 }).toBuffer())).setMimeType('image/webp'); };
  const r = doc.createMaterial(m.getName()).setBaseColorFactor(m.getBaseColorFactor()).setMetallicFactor(m.getMetallicFactor()).setRoughnessFactor(m.getRoughnessFactor())
    .setBaseColorTexture(await tex(m.getBaseColorTexture(), lum)).setNormalTexture(await tex(m.getNormalTexture())).setMetallicRoughnessTexture(await tex(m.getMetallicRoughnessTexture())).setNormalScale(m.getNormalScale());
  mats.set(m, r); return r;
}
for (const p of PROPS) {
  const L = []; let lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9];
  for (const [nn, tris, size] of p.parts) {
    const node = byName[nn], M = node.getWorldMatrix(), pr = node.getMesh().listPrimitives()[0], P = pr.getAttribute('POSITION'), N = pr.getAttribute('NORMAL'), U = pr.getAttribute('TEXCOORD_0'), I = pr.getIndices().getArray();
    const n = P.getCount(), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), v = [], X = (a, w) => [0, 1, 2].map((r) => M[r] * a[0] + M[4 + r] * a[1] + M[8 + r] * a[2] + (w ? M[12 + r] : 0));
    for (let i = 0; i < n; i++) { pos.set(X(P.getElement(i, v), 1), i * 3); const q = X(N.getElement(i, v), 0), l = Math.hypot(...q) || 1; nor.set(q.map((c) => c / l), i * 3); }
    let idx = []; for (let t = 0; t < I.length; t += 3) if (!p.half || pos[I[t] * 3] + pos[I[t + 1] * 3] + pos[I[t + 2] * 3] > 0) idx.push(I[t], I[t + 1], I[t + 2]);
    // weld + simplify
    const map = new Map(), re = [], src2 = []; for (const i of idx) { const k = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], ...U.getElement(i, v).slice(0, 2)].map((c) => Math.round(c * 2e4)).join() + [0, 1, 2].map((c) => Math.round(nor[i * 3 + c] * 8)).join(); let id = map.get(k); if (id == null) { map.set(k, id = src2.length); src2.push(i); } re.push(id); }
    const wp = new Float32Array(src2.length * 3), at = new Float32Array(src2.length * 5), wn = new Float32Array(src2.length * 3), wu = new Float32Array(src2.length * 2);
    src2.forEach((i, k) => { for (let c = 0; c < 3; c++) { wp[k * 3 + c] = pos[i * 3 + c]; wn[k * 3 + c] = nor[i * 3 + c]; at[k * 5 + 2 + c] = nor[i * 3 + c] * 0.3; } const u = U.getElement(i, v); wu[k * 2] = u[0]; wu[k * 2 + 1] = u[1]; at[k * 5] = u[0] * 0.6; at[k * 5 + 1] = u[1] * 0.6; });
    let J = Uint32Array.from(re), e = 0; const full = J.length / 3;
    if (full > tris) { [J, e] = MeshoptSimplifier.simplifyWithAttributes(J, wp, 3, at, 5, [1, 1, 1, 1, 1], null, tris * 3, 0.05, []); if (J.length / 3 > tris * 1.5) [J, e] = MeshoptSimplifier.simplifySloppy(J, wp, 3, null, tris * 3, 0.05); }
    for (const i of J) for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], wp[i * 3 + c]); hi[c] = Math.max(hi[c], wp[i * 3 + c]); }
    console.log(p.name, nn, full, '->', J.length / 3, e.toFixed(4)); L.push({ wp, wn, wu, J, mat: await material(pr.getMaterial(), size, p.lum) });
  }
  const c = [(lo[0] + hi[0]) / 2, lo[1], p.name === 'throne' ? 0 : (lo[2] + hi[2]) / 2], mesh = doc.createMesh(p.name);
  if (p.name !== 'throne') { const main = L[0]; let a = 9e9, b = -9e9, d = 9e9, f = -9e9; for (const i of main.J) { a = Math.min(a, main.wp[i * 3]); b = Math.max(b, main.wp[i * 3]); d = Math.min(d, main.wp[i * 3 + 2]); f = Math.max(f, main.wp[i * 3 + 2]); } c[0] = (a + b) / 2; c[2] = (d + f) / 2; }
  // banner parts share one frame: x of the cloth centre, y = 0 at the cloth hem
  if (['cloth', 'eye', 'hanger'].includes(p.name)) { c[0] = 1.44; c[1] = 0.07; c[2] = -0.13; }
  const A = (t, arr) => doc.createAccessor().setType(t).setArray(arr).setBuffer(buf);
  for (const q of L) { const [rm, n] = MeshoptEncoder.reorderMesh(q.J, true, true), a = new Float32Array(n * 3), b = new Float32Array(n * 3), u = new Float32Array(n * 2); rm.forEach((r, k) => { if (r === 0xffffffff) return; for (let i = 0; i < 3; i++) { a[r * 3 + i] = q.wp[k * 3 + i] - c[i]; b[r * 3 + i] = q.wn[k * 3 + i]; } u[r * 2] = q.wu[k * 2]; u[r * 2 + 1] = q.wu[k * 2 + 1]; });
    mesh.addPrimitive(doc.createPrimitive().setAttribute('POSITION', A('VEC3', a)).setAttribute('NORMAL', A('VEC3', b)).setAttribute('TEXCOORD_0', A('VEC2', u)).setIndices(A('SCALAR', q.J)).setMaterial(q.mat)); }
  scene.addChild(doc.createNode('kit_' + p.name).setMesh(mesh)); console.log('  size', lo.map((v, i) => (hi[i] - v).toFixed(2)).join(' x '), 'origin', c.map((v) => v.toFixed(2)).join());
}
await doc.transform(quantize({ quantizePosition: 14, quantizeTexcoord: 14 }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await io.write(out, doc); console.log((fs.statSync(out).size / 1048576).toFixed(2), 'MB');
