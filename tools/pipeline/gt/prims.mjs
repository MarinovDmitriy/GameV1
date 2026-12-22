import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(process.argv[2]);
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) console.log(m.getName(), p.getMaterial()?.getName(), p.listSemantics().map((s) => s + ':' + p.getAttribute(s).getArray().constructor.name + (p.getAttribute(s).getNormalized() ? 'N' : '')).join(' '), p.getIndices()?.getCount());
