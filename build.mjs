// Bundles src/main.js into docs/index.html + hashed asset files in docs/assets/ + a service worker (docs/sw.js).
// The JS stays inlined in index.html (one request for code); binary assets (GLB, textures) are separate files
// so the boot preloader can show real progress and the service worker can cache them across visits — an update
// only re-downloads files whose content hash changed.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, relative } from 'node:path';

const OUT = 'docs';
const res = await build({
  entryPoints: ['src/main.js'], bundle: true, format: 'iife', minify: true,
  target: 'es2022', write: false, legalComments: 'none', outdir: OUT, publicPath: './',
  assetNames: 'assets/[name]-[hash]',
  loader: { '.woff2': 'file', '.glb': 'file', '.png': 'file', '.jpg': 'file', '.webp': 'file', '.bin': 'file', '.ktx2': 'file' },
});
mkdirSync(`${OUT}/assets`, { recursive: true });
let js = '';
const assets = [];
for (const f of res.outputFiles) {
  const rel = relative(OUT, f.path).replace(/\\/g, '/');
  if (rel.endsWith('.js')) { js = f.text; continue; }
  mkdirSync(dirname(f.path), { recursive: true });
  writeFileSync(f.path, f.contents);
  assets.push({ u: `./${rel}`, s: f.contents.length });
}
// drop stale hashed files from earlier builds
const keep = new Set(assets.map((a) => a.u.replace('./assets/', '')));
for (const n of readdirSync(`${OUT}/assets`)) if (!keep.has(n)) rmSync(`${OUT}/assets/${n}`);

const total = assets.reduce((s, a) => s + a.s, 0);
const ver = createHash('sha1').update(js).update(JSON.stringify(assets)).digest('hex').slice(0, 10);
const safe = js.replace(/<\/script/gi, '<\\/script');
const html = readFileSync('src/index.template.html', 'utf8')
  .replace('/*__ASSETS__*/', () => `window.__ASSET_LIST=${JSON.stringify(assets)};window.__BUILD=${JSON.stringify(ver)};`)
  .replace('/*__BUNDLE__*/', () => safe);
writeFileSync(`${OUT}/index.html`, html); writeFileSync(`${OUT}/.nojekyll`, '');
writeFileSync(`${OUT}/sw.js`, readFileSync('src/sw.template.js', 'utf8')
  .replace('__VERSION__', ver).replace('/*__ASSETS__*/[]', JSON.stringify(assets.map((a) => a.u))));
// PWA: "Add to Home screen" launches fullscreen, landscape, no browser bars
for (const n of [192, 512]) copyFileSync(`src/assets/icon-${n}.png`, `${OUT}/icon-${n}.png`);
writeFileSync(`${OUT}/manifest.webmanifest`, JSON.stringify({
  name: 'Last Bell', short_name: 'Last Bell', start_url: './', scope: './', display: 'fullscreen', orientation: 'landscape',
  background_color: '#050407', theme_color: '#050407',
  icons: [192, 512].map((n) => ({ src: `icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose: 'any maskable' })),
}, null, 1));
if (existsSync(`${OUT}/assets`)) console.log(`docs/index.html  ${(html.length / 1024).toFixed(0)} KB  + ${assets.length} assets ${(total / 1048576).toFixed(1)} MB  (build ${ver})`);
