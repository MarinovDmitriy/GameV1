// resample (drop redundant keys), prune, dedup — no compression extensions (game loader has no meshopt for mobs)
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { resample, prune, dedup } from '@gltf-transform/functions';
const [i, o] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(i);
await doc.transform(resample({ tolerance: 2e-4 }), dedup(), prune());
// the game merges every primitive into one geometry: all need TEXCOORD_0 and same-typed JOINTS_0; drop vertex colours
const buf = doc.getRoot().listBuffers()[0];
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
  const n = p.getAttribute('POSITION').getCount();
  if (!p.getAttribute('TEXCOORD_0')) p.setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(new Float32Array(n * 2)).setBuffer(buf));
  const j = p.getAttribute('JOINTS_0'); if (j && !(j.getArray() instanceof Uint16Array)) j.setArray(Uint16Array.from(j.getArray()));
  for (const s of p.listSemantics()) if (s.startsWith('COLOR_')) p.setAttribute(s, null);
}
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) console.log('pre', p.listSemantics().join(','));
await doc.transform(prune({ keepAttributes: true }));
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) console.log('post', p.listSemantics().join(','));
await io.write(o, doc);
