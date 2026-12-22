import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, textureCompress, dedup, resample, weld, quantize, meshopt } from '@gltf-transform/functions';
import sharp from 'sharp';
import { MeshoptEncoder } from 'meshoptimizer';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const [src, out] = process.argv.slice(2);
const doc = await io.read(src);
const root = doc.getRoot();
for (const n of root.listNodes()) {
  const m = n.getMesh();
  if (m && !n.getSkin()) { console.log('drop mesh', n.getName(), m.getName()); n.setMesh(null); }
  if (/Icosphere/.test(n.getName())) n.dispose();
}
for (const t of root.listTextures()) if (/M4_|Bullet/.test(t.getName() + t.getURI())) t.dispose();
await doc.transform(prune({ keepLeaves: true }), dedup(), resample(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 88 }));
for (const n of root.listNodes()) if (n.getSkin() || n.getMesh()) console.log('keep', n.getName());
console.log('anims', root.listAnimations().map((a) => a.getName()), 'tex', root.listTextures().map((t) => t.getName() + ':' + t.getMimeType()));
await io.write(out, doc);
