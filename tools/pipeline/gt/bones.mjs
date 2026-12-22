import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(process.argv[2]);
const re = new RegExp(process.argv[3] ?? '.', 'i');
for (const s of doc.getRoot().listSkins()) console.log(s.listJoints().map((j) => j.getName()).filter((n) => re.test(n)).join(' '));
