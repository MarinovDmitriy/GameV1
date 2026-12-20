// Arms stand: NODE_PATH=$(npm root -g) node tools/preview-arms.mjs id[,id] [views=fp,back,side,top] -> tests/out/arms/st_<id>_<view>.png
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
page.on('console', (m) => { if (m.type() === 'error') console.log('CON', m.text()); });
await page.goto('file://' + resolve(`${OUT}/index.html`)); await page.waitForFunction(() => window.__ready, null, { timeout: 60000 });
await page.waitForTimeout(2500);
if (process.env.SIDE) await page.evaluate(() => { window.__SIDE = 1; });
if (process.env.GRIP) for (const [id, side, g, curl] of JSON.parse(process.env.GRIP)) await page.evaluate((a) => window.__grip(...a), [id, side, g, curl]);
const ids = (process.argv[2] || 'sayo').split(','), views = (process.argv[3] || 'fp,back,side,top').split(',');
const HV = { hR: [1, 0.2, 0.2], hL: [-1, 0.2, 0.2], hB: [0.2, 0.3, 1], hU: [0.2, -1, -0.2], hF: [0.1, 0.1, -1], hT: [0.05, 1, 0.1], lR: [1, 0.2, 0.2, 'L'], lL: [-1, 0.2, 0.2, 'L'], lU: [0.2, -1, 0.1, 'L'], lT: [0, 1, 0.1, 'L'] };
for (const id of ids) for (const v of views) {
  if (/^s[0-9.]+(f?)$/.test(v)) await page.evaluate(([id, t, f]) => window.__swing(id, t, 0, f), [id, parseFloat(v.slice(1)), v.endsWith('f')]);
  else if (HV[v]) await page.evaluate(([id, a]) => window.__hand(id, ...a), [id, HV[v]]);
  else await page.evaluate(([id, v]) => window.__show(id, v), [id, v]);
  await page.screenshot({ path: `${OUT}/st_${id}_${v}.png` });
  if (/^s/.test(v)) console.log(id, v, JSON.stringify(await page.evaluate(() => window.__tip)));
}
await browser.close();
