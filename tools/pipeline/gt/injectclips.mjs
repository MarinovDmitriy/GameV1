// Put retargeted clips into a game mob GLB without touching its meshes or textures. Blender keeps the rest pose of our own
// exports, so channels are matched by node name. usage:
//   node injectclips.mjs <game.glb> <retargeted.glb> <out.glb> <keep: clip,clip…> <add: new=src[@from-to],…  (seconds)>
import { NodeIO, VertexLayout } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune } from '@gltf-transform/functions';
const [, , base, src, out, keepS, addS] = process.argv;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).setVertexLayout(VertexLayout.SEPARATE);   // the game reads attribute.array directly: interleaved buffers would shred the mesh
const D = await io.read(base), R = await io.read(src), root = D.getRoot(), buf = root.listBuffers()[0];
const keep = new Set(keepS.split(',')), nodes = new Map(root.listNodes().map((n) => [n.getName(), n])), srcA = new Map(R.getRoot().listAnimations().map((a) => [a.getName(), a]));
for (const a of root.listAnimations()) if (!keep.has(a.getName())) a.dispose();
const times = new Map();   // one input accessor per distinct time array
const timeAcc = (arr) => { const k = arr.join(); if (!times.has(k)) times.set(k, D.createAccessor().setType('SCALAR').setArray(new Float32Array(arr)).setBuffer(buf)); return times.get(k); };
for (const item of addS.split(',')) {
  const [name, rest] = item.split('='), [from, rng] = rest.split('@'), A = srcA.get(from); if (!A) throw new Error('no clip ' + from);
  const [t0, t1] = rng ? rng.split('-').map(Number) : [0, 1e9], N = D.createAnimation(name); let lost = 0;
  for (const c of A.listChannels()) {
    const path = c.getTargetPath(), node = nodes.get(c.getTargetNode()?.getName()); if (!node) { lost++; continue; } if (path === 'scale') continue;
    const s = c.getSampler(), T = s.getInput().getArray(), V = s.getOutput(), n = V.getElementSize();
    let I = []; for (let i = 0; i < T.length; i++) if (T[i] >= t0 - 1e-3 && T[i] <= t1 + 1e-3) I.push(i); if (!I.length) I = [0];
    const vals = I.map((i) => V.getElement(i, [])), flat = vals.every((v) => v.every((x, k) => Math.abs(x - vals[0][k]) < 1e-5));
    if (flat) {   // a constant channel equal to the rest pose is not needed at all
      const r = path === 'rotation' ? node.getRotation() : node.getTranslation(), v = vals[0], same = path === 'rotation' ? 1 - Math.abs(v.reduce((q, x, k) => q + x * r[k], 0)) < 1e-6 : v.every((x, k) => Math.abs(x - r[k]) < 1e-5);
      if (same) continue; I = [I[0]]; vals.length = 1;
    }
    const acc = D.createAccessor().setBuffer(buf).setType(V.getType()), f = new Float32Array(vals.length * n); vals.forEach((v, i) => f.set(v, i * n));
    if (path === 'rotation') acc.setArray(Int16Array.from(f, (x) => Math.round(Math.max(-1, Math.min(1, x)) * 32767))).setNormalized(true); else acc.setArray(f);
    const ns = D.createAnimationSampler().setInput(timeAcc(I.map((i) => +(T[i] - T[I[0]]).toFixed(5)))).setOutput(acc).setInterpolation('LINEAR');
    N.addSampler(ns).addChannel(D.createAnimationChannel().setSampler(ns).setTargetNode(node).setTargetPath(path));
  }
  if (lost) console.log(name, 'channels without a node:', lost);
}
await D.transform(prune({ keepLeaves: true, keepAttributes: true, keepIndices: true, keepSolidTextures: true }));
await io.write(out, D);
console.log(out, root.listAnimations().map((a) => a.getName() + ':' + Math.max(...a.listSamplers().map((s) => s.getInput().getMax([])[0])).toFixed(2)).join(' '));
