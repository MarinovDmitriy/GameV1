// Weapon-feel preview: scripted shots through the real viewmodel layer -> tests/out/vm-feel.png (+ per-frame PNGs)
// Run: NODE_PATH=$(npm root -g) node tools/preview-vm-feel.mjs [id ...]
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, 'tests/out/vmfeel');
mkdirSync(out, { recursive: true });
await build({ entryPoints: [resolve(root, 'tools/preview-vm-feel.entry.js')], bundle: true, format: 'iife', outfile: resolve(out, 'bundle.js'), target: 'es2022', logLevel: 'warning' });
writeFileSync(resolve(out, 'index.html'), '<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0"><script src="bundle.js"></script></body></html>');
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 640, height: 360 } });
const errs = []; p.on('pageerror', (e) => errs.push(String(e.stack ?? e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(pathToFileURL(resolve(out, 'index.html')).href);
await p.waitForFunction(() => window.ready === true, null, { timeout: 60000 }).catch(() => {});
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['sayo', 'sayonara', 'katana', 'waveblade', 'shotgun', 'smg', 'rifle', 'skullmg', 'flamer', 'victoria'];
const stats = await p.evaluate((ids) => window.runAll(ids), ids);
console.log(JSON.stringify(stats));
writeFileSync(resolve(root, 'tests/out/vm-feel.png'), Buffer.from((await p.evaluate(() => window.sheet(5))).split(',')[1], 'base64'));
const n = await p.evaluate(() => window.frameCount());
for (let i = 0; i < n; i++) writeFileSync(resolve(out, `f${String(i).padStart(2, '0')}.png`), Buffer.from((await p.evaluate((i) => window.frame(i), i)).split(',')[1], 'base64'));
console.log('frames', n, 'errors', errs);
await b.close();
