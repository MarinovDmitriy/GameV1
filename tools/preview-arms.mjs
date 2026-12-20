import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = 'tests/out/arms';
const res = await build({ entryPoints: ['tools/preview-arms.entry.js'], bundle: true, format: 'iife', write: false, target: 'es2022', loader: { '.glb': 'base64' } });
writeFileSync(`${OUT}/index.html`, `<!doctype html><html><body style="margin:0">\n<script>${res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script></body></html>`);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
page.on('pageerror', (e) => console.log('ERR', String(e)));
await page.goto('file://' + resolve(`${OUT}/index.html`)); await page.waitForFunction(() => window.__ready, null, { timeout: 60000 });
console.log((await page.evaluate(() => window.__names)).join(' '));
const shots = JSON.parse(process.argv[2] || '[["Fire",0],["Draw",0],["Draw",0.5],["Draw",1.0],["Holster",0.3],["Reload",1.5]]');
for (const [c, t] of shots) { const r = await page.evaluate(([c, t]) => window.__shot(c, t), [c, t]); console.log(c, t, JSON.stringify(r)); await page.screenshot({ path: `${OUT}/${c}_${t}.png` }); }
await browser.close();
