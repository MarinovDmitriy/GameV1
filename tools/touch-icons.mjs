// NODE_PATH=$(npm root -g) node tools/touch-icons.mjs <outdir>  → <name>.png 512x512, transparent; then python -I tools/pipeline/py/touch_icons.py <outdir>
import { createRequire } from 'node:module'; import { writeFileSync, mkdirSync } from 'node:fs'; import { resolve } from 'node:path'; import { build } from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright'), out = resolve(process.argv[2]); mkdirSync(out, { recursive: true });
const res = await build({ entryPoints: ['tools/touch-icons.entry.js'], bundle: true, format: 'iife', write: false, target: 'es2022', loader: { '.glb': 'base64', '.webp': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.ktx2': 'dataurl', '.woff2': 'dataurl' } });
writeFileSync(`${out}/p.html`, `<!doctype html><body style="margin:0"><script>${res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script></body>`);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] }), p = await b.newPage({ viewport: { width: 512, height: 512 } }); p.on('pageerror', (e) => console.log('ERR', String(e.stack).slice(0, 400)));
await p.goto('file://' + `${out}/p.html`); await p.waitForFunction(() => window.__ready(), null, { timeout: 60000 }); await p.waitForTimeout(400);
for (const n of await p.evaluate(() => window.__icons)) writeFileSync(`${out}/${n}.png`, Buffer.from((await p.evaluate((n) => window.__icon(n), n)).split(',')[1], 'base64'));
await b.close();
