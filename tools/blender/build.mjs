// Builds the Blender weapon assets into src/assets/weapons/:
//   <blender-python> tools/blender/<id>.py <tmp>  -> <id>.glb + <id>_ao.png + <id>_nrm.png
//   gltfpack (meshopt compression + quantization, named nodes/materials and UVs kept: -kv -vtf, or the baked maps are lost) -> <id>.glb
//   sharp -> <id>_ao.webp, <id>_nrm.webp
// Run: BLENDER_PY=/path/to/python-with-bpy node tools/blender/build.mjs [victoria sayonara ...]
// (gltfpack comes from npx unless GLTFPACK points at a binary.)
import { execFileSync } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['victoria', 'sayonara', 'rail', 'beam', 'harpoon', 'cinder', 'carillon', 'hexnail', 'flail', 'chakram'];
const py = process.env.BLENDER_PY ?? 'python3';
const tmp = resolve(tmpdir(), 'lastbell-weapons'); mkdirSync(tmp, { recursive: true });
const out = resolve(root, 'src/assets/weapons'); mkdirSync(out, { recursive: true });
const pack = (i, o) => process.env.GLTFPACK
  ? execFileSync(process.env.GLTFPACK, ['-i', i, '-o', o, '-cc', '-kn', '-km', '-kv', '-vtf'], { stdio: 'inherit' })
  : execFileSync('npx', ['--yes', 'gltfpack@1.3.0', '-i', i, '-o', o, '-cc', '-kn', '-km', '-kv', '-vtf'], { stdio: 'inherit' });
const kb = (f) => `${(statSync(f).size / 1024).toFixed(0)} KB`;
for (const id of ids) {
  const t = Date.now();
  execFileSync(py, [resolve(root, `tools/blender/${id}.py`), tmp], { stdio: ['ignore', 'inherit', 'inherit'] });
  console.log(`${id}: blender ${((Date.now() - t) / 1000).toFixed(1)}s`);
  pack(resolve(tmp, `${id}.glb`), resolve(out, `${id}.glb`));
  await sharp(resolve(tmp, `${id}_ao.png`)).greyscale().webp({ quality: 82 }).toFile(resolve(out, `${id}_ao.webp`));
  await sharp(resolve(tmp, `${id}_nrm.png`)).webp({ quality: 88 }).toFile(resolve(out, `${id}_nrm.webp`));
  for (const f of [`${id}.glb`, `${id}_ao.webp`, `${id}_nrm.webp`]) console.log(`  ${f} ${kb(resolve(out, f))}`);
}
