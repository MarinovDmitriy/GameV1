// Weapon icons: side-view outline of each model. NODE_PATH=$(npm root -g) node tools/icons.mjs [id ...]
// -> tests/out/icons/raw_<id>.png (normals+alpha), then tools/icons_outline.py makes src/assets/icons/<id>.png
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = 'tests/out/icons'; mkdirSync(OUT, { recursive: true });
const res = await build({ entryPoints: ['tools/icons.entry.js'], bundle: true, format: 'iife', write: false, target: 'es2022',
  loader: { '.glb': 'base64', '.webp': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.ktx2': 'dataurl' } });
writeFileSync(`${OUT}/index.html`, `<!doctype html><html><body style="margin:0;background:transparent">\n<script>${res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script></body></html>`);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 512, height: 512 } });
page.on('pageerror', (e) => console.log('ERR', String(e)));
await page.goto('file://' + resolve(`${OUT}/index.html`)); await page.waitForFunction(() => window.__ready, null, { timeout: 60000 });
const { WEAPONS } = await import(resolve('src/data/weapons.js'));
const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(WEAPONS);
for (const id of ids) {
  const melee = WEAPONS[id].kind === 'melee';
  for (let i = 0; i < 40; i++) { if (await page.evaluate((id) => window.__equip(id), id)) break; await page.waitForTimeout(250); }
  await page.waitForTimeout(400);
  const sz = await page.evaluate(([id, m]) => window.__icon(id, m), [id, melee]);
  await page.locator('canvas').screenshot({ path: `${OUT}/raw_${id}.png`, omitBackground: true });
  console.log(id, sz);
}
await browser.close();
