// Downloads the CC0 PBR textures used by the arena from Poly Haven and bakes web-sized maps into src/assets/tex/.
//   node tools/fetch-textures.mjs [downloadDir=$TMPDIR/lastbell-tex]
//   (behind an HTTPS proxy prefix NODE_USE_ENV_PROXY=1 so Node's fetch uses it)
// Per set: <name>_alb.webp (sRGB albedo, desaturated), <name>_nrm.webp (OpenGL normal), <name>_arm.webp (R=AO, G=roughness, B=metal).
// Needs network access to api.polyhaven.com + dl.polyhaven.org and the `sharp` dev dependency.
import { mkdirSync, existsSync, writeFileSync, statSync, renameSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import sharp from 'sharp';

const DL = resolve(process.argv.slice(2).find((a) => !a.startsWith('--')) || join(tmpdir(), 'lastbell-tex'));
const OUT = resolve('src/assets/tex');
// name: output prefix, id: Poly Haven asset, size: px, sat: albedo saturation, rot: degrees (wood grain along U), q: WebP quality.
// Metres-per-tile and material tints live in src/world/pbr.js / arena.js.
const SETS = [
  { name: 'floor', id: 'large_grey_tiles', size: 1024, sat: 0.55, q: 78 },
  { name: 'wall', id: 'rock_wall_08', size: 1024, sat: 0.5, q: 78 },
  { name: 'slab', id: 'medieval_blocks_03', size: 1024, sat: 0.45, q: 78 },
  { name: 'wood', id: 'rough_wood', size: 512, sat: 0.8, rot: 90, q: 80 },
  // location sets (src/world/locations.js); nsize: normal/ARM resolution when smaller than the albedo
  { name: 'cloif', id: 'monastery_stone_floor', size: 1024, nsize: 512, sat: 0.5, q: 74 },   // cloister flagstones (snow overlay in shader)
  { name: 'brick', id: 'church_bricks_03', size: 1024, nsize: 512, sat: 0.6, q: 74 },        // cathedral walls
  { name: 'marb', id: 'checkered_pavement_tiles', size: 1024, nsize: 512, sat: 0.4, q: 74 }, // cathedral floor
  { name: 'moss', id: 'mossy_cobblestone', size: 1024, nsize: 512, sat: 0.6, q: 74 },        // ossuary floor (wet cobbles)
  { name: 'slate', id: 'castle_wall_slates', size: 1024, nsize: 512, sat: 0.5, q: 74 },      // cloister walls / ossuary masonry
];
const FORCE = process.argv.includes('--force');
const MAPS = { alb: 'Diffuse', nrm: 'nor_gl', arm: 'arm' };

mkdirSync(OUT, { recursive: true });
const lic = ['# Arena textures', '', 'All textures are CC0 (public domain) from [Poly Haven](https://polyhaven.com), downscaled/re-encoded by `tools/fetch-textures.mjs`.', '',
  '| file prefix | asset | author(s) | license |', '|---|---|---|---|'];
let total = 0;
for (const s of SETS) {
  const info = await (await fetch(`https://api.polyhaven.com/info/${s.id}`)).json();
  const done = !FORCE && Object.keys(MAPS).every((suf) => existsSync(join(OUT, `${s.name}_${suf}.webp`)));
  const files = done ? null : await (await fetch(`https://api.polyhaven.com/files/${s.id}`)).json();
  const dir = join(DL, s.id); mkdirSync(dir, { recursive: true });
  if (done) { for (const suf of Object.keys(MAPS)) total += statSync(join(OUT, `${s.name}_${suf}.webp`)).size; lic.push(`| \`${s.name}_*\` | [${info.name}](https://polyhaven.com/a/${s.id}) | ${Object.keys(info.authors).join(', ')} | CC0 1.0 |`); console.log(`${s.name}: kept`); continue; }
  for (const [suffix, key] of Object.entries(MAPS)) {
    const src = files[key]['1k'].jpg.url, local = join(dir, `${key}.jpg`);
    if (!existsSync(local)) {
      const r = await fetch(src); if (!r.ok) throw new Error(`${src}: ${r.status}`);
      writeFileSync(local, Buffer.from(await r.arrayBuffer()));
    }
    let img = sharp(local);
    if (s.rot) img = img.rotate(s.rot);
    const sz = suffix === 'alb' ? s.size : (s.nsize || s.size);
    img = img.resize(sz, sz, { kernel: 'lanczos3' });
    if (suffix === 'alb') img = img.modulate({ saturation: s.sat });
    const out = join(OUT, `${s.name}_${suffix}.webp`);
    // normals/ARM are data, not colour: keep them a bit higher quality and never chroma-subsample the normal
    await img.webp({ quality: suffix === 'alb' ? s.q : s.q + 4, smartSubsample: true, effort: 6 }).toFile(out);
    total += statSync(out).size;
  }
  // rotating the image by 90° swaps the normal map's X/Y axes; fix the green/red channels so lighting stays right
  if (s.rot === 90) {
    const out = join(OUT, `${s.name}_nrm.webp`);
    const { data, info: im } = await sharp(out).raw().toBuffer({ resolveWithObject: true });
    for (let i = 0; i < data.length; i += im.channels) { const r = data[i], g = data[i + 1]; data[i] = g; data[i + 1] = 255 - r; }   // CW rotation: (x, y) -> (y, -x)
    await sharp(data, { raw: im }).webp({ quality: s.q + 4, effort: 6 }).toFile(out + '.tmp');
    renameSync(out + '.tmp', out);
  }
  lic.push(`| \`${s.name}_*\` | [${info.name}](https://polyhaven.com/a/${s.id}) | ${Object.keys(info.authors).join(', ')} | CC0 1.0 |`);
  console.log(`${s.name}: ${s.id}`);
}
writeFileSync(join(OUT, 'LICENSES.md'), lic.join('\n') + '\n');
console.log(`wrote ${OUT}  total ${(total / 1024).toFixed(0)} KB`);
