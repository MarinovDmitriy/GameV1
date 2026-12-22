// Model-space side view of weapons (0.05 grid, red = origin axes; +Z to the left... muzzle on the right is -Z): read trigger / grip points off it.
//   NODE_PATH=$(npm root -g) node tools/arms-ortho.mjs id [id ...]  → tests/out/arms/ortho_<id>.png
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = 'tests/out/arms'; mkdirSync(OUT, { recursive: true });
const res = await build({ entryPoints: ['tools/preview-arms.entry.js'], bundle: true, format: 'iife', write: false, target: 'es2022', loader: { '.glb': 'base64', '.webp': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.ktx2': 'dataurl' } });
writeFileSync(`${OUT}/ortho.html`, `<!doctype html><html><body style="margin:0">\n<script>${res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script></body></html>`);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 800, height: 450 } }); page.on('pageerror', (e) => console.log('ERR', String(e)));
await page.goto('file://' + resolve(`${OUT}/ortho.html`)); await page.waitForFunction(() => window.__ready); await page.waitForTimeout(3000);
for (const id of process.argv.slice(2)) { await page.evaluate((id) => window.__ortho(id), id); await page.screenshot({ path: `${OUT}/ortho_${id}.png` }); }
await browser.close();
