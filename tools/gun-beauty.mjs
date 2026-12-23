// Portraits of guns without hands (left, right, front three-quarter, muzzle): NODE_PATH=$(npm root -g) node tools/gun-beauty.mjs id ... → tests/out/arms/gun_<id>_<n>.png
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = 'tests/out/arms'; mkdirSync(OUT, { recursive: true });
const res = await build({ entryPoints: ['tools/preview-arms.entry.js'], bundle: true, format: 'iife', write: false, target: 'es2022', loader: { '.glb': 'base64', '.webp': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.ktx2': 'dataurl' } });
writeFileSync(`${OUT}/beauty.html`, `<!doctype html><html><body style="margin:0">\n<script>${res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script></body></html>`);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 800, height: 450 } }); page.on('pageerror', (e) => console.log('ERR', String(e)));
await page.goto('file://' + resolve(`${OUT}/beauty.html`)); await page.waitForFunction(() => window.__ready); await page.waitForTimeout(3000);
const V = [[-1, 0.12, -0.15, 0.55], [1, 0.12, -0.15, 0.55], [-0.55, 0.3, -1], [-0.6, 0.45, 0.75], [-0.9, 0.3, -0.4, 0.24, 0.07, -0.42], [-1, 0.3, 0.3, 0.26, 0.07, 0.0]];
for (const id of process.argv.slice(2)) for (let i = 0; i < V.length; i++) { await page.evaluate(([id, v]) => window.__beauty(id, ...v), [id, V[i]]); await page.screenshot({ path: `${OUT}/gun_${id}_${i}.png` }); }
await browser.close();
