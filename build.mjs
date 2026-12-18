// Bundles src/main.js and inlines it into one self-contained dist/index.html
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const res = await build({
  entryPoints: ['src/main.js'], bundle: true, format: 'iife', minify: true,
  target: 'es2022', write: false, legalComments: 'none',
  loader: { '.glb': 'base64', '.png': 'dataurl' },
});
const js = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = readFileSync('src/index.template.html', 'utf8').replace('/*__BUNDLE__*/', () => js);
mkdirSync('docs', { recursive: true });
writeFileSync('docs/index.html', html); writeFileSync('docs/.nojekyll', '');
console.log(`docs/index.html  ${(html.length / 1024).toFixed(0)} KB`);
