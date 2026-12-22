// pack a converted gun: textures -> webp (max size), dedup/prune, quantize + meshopt
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, textureCompress, dedup, weld, quantize, meshopt, simplify } from '@gltf-transform/functions';
import sharp from 'sharp';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const [src, out, size = '1024', ratio = '1', small = '', smallSize = '512'] = process.argv.slice(2);
const doc = await io.read(src);
await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
// KEEP_UV=1: keep UVs on untextured parts (the game puts its own PBR sets on them)
const steps = [prune({ keepAttributes: !!process.env.KEEP_UV }), dedup(), weld()];
if (+ratio < 1) steps.push(simplify({ simplifier: MeshoptSimplifier, ratio: +ratio, error: +(process.env.ERR ?? 0.0008) }));
if (small) steps.push(textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [+smallSize, +smallSize], quality: 86, pattern: new RegExp(small) }));
steps.push(textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [+size, +size], quality: 86 }), quantize(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await doc.transform(...steps);
const tris = doc.getRoot().listMeshes().reduce((n, m) => n + m.listPrimitives().reduce((k, p) => k + (p.getIndices()?.getCount() ?? 0) / 3, 0), 0);
console.log('tris', tris, 'textures', doc.getRoot().listTextures().map((t) => t.getName() + ' ' + t.getSize()).join(', '));
await io.write(out, doc);
