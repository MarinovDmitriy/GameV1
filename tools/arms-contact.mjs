// Hand-on-gun contact report: NODE_PATH=$(npm root -g) node tools/arms-contact.mjs [id ...]
// Prints cm from palm / finger joints to the nearest gun surface for both hands. Fingers > ~2.5 cm = in the air.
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
if (process.env.GRIP) for (const [id, side, g, curl] of JSON.parse(process.env.GRIP)) await page.evaluate((a) => window.__grip(...a), [id, side, g, curl]);
const ALL = ['sayo', 'sayonara', 'shotgun', 'smg', 'rifle', 'skullmg', 'flamer', 'victoria', 'crossbow', 'censer', 'runecannon', 'organ'];
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ALL;
for (const id of ids) console.log(id.padEnd(11), JSON.stringify(await page.evaluate((id) => window.__contact(id), id)));
if (process.env.SHOTS) for (const id of ids) for (const v of process.env.SHOTS.split(",")) { const HV = { lL: [-1, 0.2, 0.2, "L"], lU: [0.2, -1, 0.1, "L"], lF: [0.1, 0.1, -1, "L"], hR: [1, 0.2, 0.2], hU: [0.2, -1, -0.2], hL: [-1, 0.2, 0.2] }; await page.evaluate(([id, a]) => window.__hand(id, ...a), [id, HV[v]]); await page.screenshot({ path: `${OUT}/c_${id}_${v}.png` }); }
await browser.close();
