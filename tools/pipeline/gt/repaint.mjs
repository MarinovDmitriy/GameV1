import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import sharp from 'sharp'; import { readFileSync } from 'node:fs'; import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
await MeshoptEncoder.ready; await MeshoptDecoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const [glb, dir] = process.argv.slice(2), doc = await io.read(glb), T = doc.getRoot().listTextures();
for (let i = 0; i < 3; i++) T[i].setImage(await sharp(`${dir}/rc_${i}n.png`).webp({ quality: 88 }).toBuffer()).setMimeType('image/webp');
console.log(T.slice(0, 3).map(t => t.getName())); await io.write(glb, doc);
