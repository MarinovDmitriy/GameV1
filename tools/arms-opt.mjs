// Grip optimiser: NODE_PATH=$(npm root -g) node tools/arms-opt.mjs id:side[,id:side...]  (env FRAMES=json, CURLS=a,b)
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = 'tests/out/arms'; mkdirSync(OUT, { recursive: true });
const res = await build({ entryPoints: ['tools/preview-arms.entry.js'], bundle: true, format: 'iife', write: false, target: 'es2022',
  loader: { '.glb': 'base64', '.webp': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.ktx2': 'dataurl' } });
writeFileSync(`${OUT}/index.html`, `<!doctype html><html><body style="margin:0">\n<script>${res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script></body></html>`);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 800, height: 450 } });
page.on('pageerror', (e) => console.log('ERR', String(e)));
await page.goto('file://' + resolve(`${OUT}/index.html`)); await page.waitForFunction(() => window.__ready, null, { timeout: 60000 });
await page.waitForTimeout(3000);
const opts = { frames: process.env.FRAMES ? JSON.parse(process.env.FRAMES) : undefined, curls: process.env.CURLS ? process.env.CURLS.split(',') : undefined, range: +(process.env.RANGE ?? 2), step: +(process.env.STEP ?? 0.015) };
for (const t of process.argv[2].split(',')) {
  const [id, side] = t.split(':');
  await page.evaluate((id) => { window.__contact(id); }, id);
  const before = await page.evaluate(([id, side]) => window.__contactRaw(side), [id, side]);
  const r = await page.evaluate(([id, side, o]) => window.__opt(id, side, o), [id, side, opts]);
  const fmt = (o) => Object.entries(o).map(([k, v]) => `${k}:${k === 'inside' ? v : (v * 100).toFixed(1)}`).join(' ');
  (globalThis.__res ??= {})[t] = r.g; writeFileSync('tests/out/arms/opt.json', JSON.stringify(globalThis.__res));
  console.log(`${id}:${side}  before ${fmt(before)}\n   after ${fmt(r.r)}  sc ${r.sc.toFixed(3)}\n   ${JSON.stringify(r.g)}`);
  for (const v of ['fp', 'side', 'under']) { await page.evaluate(([id, v]) => window.__show(id, v, 0.05), [id, v]); await page.screenshot({ path: `${OUT}/opt_${id}_${side}_${v}.png` }); }
}
await browser.close();
