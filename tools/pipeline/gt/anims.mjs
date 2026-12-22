import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(process.argv[2]);
console.log(doc.getRoot().listAnimations().map((a) => { let d = 0; for (const s of a.listSamplers()) d = Math.max(d, s.getInput().getMax([])[0]); return a.getName() + ':' + d.toFixed(2); }).join('  '));
console.log(doc.getRoot().listMaterials().map((m) => m.getName()).join(', '));
