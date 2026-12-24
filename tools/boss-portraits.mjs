// Full-body portraits of every boss (three-quarter, neutral floor, game renderer): NODE_PATH=$(npm root -g) node tools/boss-portraits.mjs [idRegex] -> tests/out/bossp/<id>.png
import { createRequire } from 'node:module'; import { mkdirSync, writeFileSync } from 'node:fs'; import { resolve } from 'node:path'; import { build } from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright'), OUT = process.env.OUT ?? 'tests/out/bossp', only = new RegExp(process.argv[2] ?? '.'); mkdirSync(OUT, { recursive: true });
const res = await build({ entryPoints: ['tools/preview-skinned.entry.js'], bundle: true, format: 'iife', write: false, target: 'es2022', loader: { '.glb': 'base64', '.webp': 'dataurl', '.png': 'dataurl' } });
writeFileSync(`${OUT}/index.html`, `<!doctype html><html><body style="margin:0;background:#000">\n<script>${res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script></body></html>`);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 480, height: 320 } }); p.on('pageerror', (e) => console.log('ERR', String(e).slice(0, 200)));
await p.goto('file://' + resolve(OUT, 'index.html')); let n = -1; for (let i = 0; i < 40; i++) { const k = await p.evaluate(() => window.__ready()); if (k === n && k > 5) break; n = k; await p.waitForTimeout(700); }
for (const t of (await p.evaluate(() => window.__types())).filter((t) => t.startsWith('boss_') && only.test(t.slice(5)))) {
  await p.evaluate((t) => { window.__setup(t, 'stand', 'front'); window.__cam([0, 0.6, 1.75], [0, 0.5, 0]); window.__step(0.03); }, t);
  await p.locator('canvas').screenshot({ path: `${OUT}/${t.slice(5)}.png` });
}
await b.close();
