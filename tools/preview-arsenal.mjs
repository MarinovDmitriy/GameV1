// Weapon model stand: NODE_PATH=$(npm root -g) node tools/preview-arsenal.mjs id "name:dx,dy,dz[,zoom[,focus]]" ... -> tests/out/arsenal/<id>_<name>.png
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = 'tests/out/arsenal'; mkdirSync(OUT, { recursive: true });
const res = await build({ entryPoints: ['tools/preview-arsenal.entry.js'], bundle: true, format: 'iife', write: false, target: 'es2022',
  loader: { '.glb': 'base64', '.webp': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.ktx2': 'dataurl' } });
writeFileSync(`${OUT}/index.html`, `<!doctype html><html><body style="margin:0">\n<script>${res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script></body></html>`);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 560 } });
page.on('pageerror', (e) => console.log('ERR', String(e)));
await page.goto('file://' + resolve(`${OUT}/index.html`)); await page.waitForFunction(() => window.__ready, null, { timeout: 90000 }); await page.waitForTimeout(400);
const [id, ...vs] = process.argv.slice(2);
for (const v of vs.length ? vs : ['left:-1,0.18,0.1', 'q:-0.7,0.5,0.6', 'front:-0.6,0.25,-0.8']) {
  const [name, a] = v.split(':'), n = a.split(',').map(Number);
  console.log(name, JSON.stringify(await page.evaluate(([id, n, p]) => window.__view(id, n.slice(0, 3), n[3] ?? 1, n[4] ?? 0, p), [id, n, process.env.POST ? JSON.parse(process.env.POST) : null])));
  await page.screenshot({ path: `${OUT}/${id}_${name}.png` });
}
await browser.close();
