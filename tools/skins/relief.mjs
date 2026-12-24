// Draws the raw relief tiles for weapon skins: node tools/skins/relief.mjs <out dir>. Next step: tools/skins/pack.py
import { build } from 'esbuild'; import { writeFileSync, mkdirSync } from 'node:fs'; import { resolve } from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'), out = resolve(process.argv[2]); mkdirSync(out, { recursive: true });
await build({ entryPoints: [resolve('tools/skins/relief.page.js')], bundle: true, outdir: out, loader: { '.glb': 'file' }, format: 'iife', logLevel: 'error' });
writeFileSync(out + '/p.html', '<body><script src="relief.page.js"></script>');
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] }), p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', String(e).slice(0, 300)));
await p.goto('file://' + out + '/p.html'); await p.waitForFunction(() => window.READY);
for (const n of process.argv[3]?.split(',') ?? (await p.evaluate(() => window.SETS))) { const r = await p.evaluate((k) => window.draw(k), n); r.forEach((d, i) => writeFileSync(`${out}/${n}_${i ? 'h' : 'n'}.png`, Buffer.from(d.split(',')[1], 'base64'))); console.log(n); }
await b.close();
