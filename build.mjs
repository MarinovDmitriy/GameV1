// Bundles src/main.js and inlines it into one self-contained dist/index.html
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';

const res = await build({
  entryPoints: ['src/main.js'], bundle: true, format: 'iife', minify: true,
  target: 'es2022', write: false, legalComments: 'none',
  loader: { '.glb': 'base64', '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl' },
});
const js = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = readFileSync('src/index.template.html', 'utf8').replace('/*__BUNDLE__*/', () => js);
mkdirSync('docs', { recursive: true });
writeFileSync('docs/index.html', html); writeFileSync('docs/.nojekyll', '');
// PWA: "Add to Home screen" launches fullscreen, landscape, no browser bars
for (const n of [192, 512]) copyFileSync(`src/assets/icon-${n}.png`, `docs/icon-${n}.png`);
writeFileSync('docs/manifest.webmanifest', JSON.stringify({
  name: 'Last Bell', short_name: 'Last Bell', start_url: './', scope: './', display: 'fullscreen', orientation: 'landscape',
  background_color: '#050407', theme_color: '#050407',
  icons: [192, 512].map((n) => ({ src: `icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose: 'any maskable' })),
}, null, 1));
console.log(`docs/index.html  ${(html.length / 1024).toFixed(0)} KB`);
