import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { getBounds } from '@gltf-transform/core';
import { MeshoptDecoder } from 'meshoptimizer';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
await MeshoptDecoder.ready;
const doc = await io.read(process.argv[2]);
for (const n of doc.getRoot().listNodes()) {
  const b = n.getMesh() ? getBounds(n) : null;
  console.log(n.getName(), n.getTranslation().map((x) => x.toFixed(3)).join(','), b ? 'min ' + b.min.map((x) => x.toFixed(3)) + ' max ' + b.max.map((x) => x.toFixed(3)) : '');
}
