// Pictures of every skin for the strip and the collection, taken in the game itself: node tools/skins/thumbs.mjs <out dir> [place,...|all] [suffix: only .g, .x]; then thumbs.py packs them
import { createRequire } from 'node:module'; import { writeFileSync, mkdirSync } from 'node:fs'; import { resolve } from 'node:path';
import { GUNS_OF, skinsOf } from '../../src/progression/skins.js';
const { chromium } = createRequire(import.meta.url)('playwright'), out = resolve(process.argv[2]); mkdirSync(out, { recursive: true }); const W = 480, H = 270;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] }), p = await b.newPage({ viewport: { width: W, height: H } }); p.on('pageerror', (e) => console.log('ERR', String(e).slice(0, 300)));
await p.goto('file://' + resolve('docs/index.html')); await p.waitForFunction(() => window.__SAYO?.loop.fps > 0, null, { timeout: 60000 }); await p.keyboard.press('Enter'); await p.waitForTimeout(500);
await p.evaluate(async ([w, h]) => { const S = window.__SAYO; S.openTable(); S.table.update = () => false; S.showcase.row(false); S.showcase.show('sayo'); await new Promise((r) => setTimeout(r, 1500)); S.renderer.setPixelRatio(1); S.renderer.setSize(w, h, false); window.__done = S.renderer.render; }, [W, H]);
await p.evaluate(async (L) => { const V = window.__SAYO.showcase; for (const id of L) { V.show(id.split('.')[0], true, id); for (let i = 0; i < 2; i++) V.update(0.6, 1.8); } await new Promise((r) => setTimeout(r, 1500)); }, [...Object.values(GUNS_OF).map((g) => g[0] + '.a'), 'carillon.g']);   // every relief is loaded before the first picture
for (const place of (process.argv[3] && process.argv[3] !== 'all' ? process.argv[3].split(',') : Object.keys(GUNS_OF))) for (const gun of GUNS_OF[place]) for (const sk of ['', ...skinsOf(gun).map((s) => s.id)]) {
  if (process.argv[4] && !sk.endsWith('.' + process.argv[4])) continue;
  if (skinsOf(gun).find((x) => x.id === sk && (x.body || x.shell))) { await p.evaluate(([gun, sk]) => { window.__SAYO.showcase.show(gun, true, sk); }, [gun, sk]); await p.waitForTimeout(6000); }   // a body of its own comes in a file of its own
  const r = await p.evaluate(([gun, sk, w, h]) => { const S = window.__SAYO, V = S.showcase, R = S.renderer; V.show(gun, true, sk || null); for (let i = 0; i < 3; i++) V.update(0.6, w / h); if (sk.endsWith('.y') && gun === 'unburied') for (let i = 0; i < 100; i++) V.update(0.05, w / h);   /* he takes his time to come near */ return V.photo(R, w, h, 0.42); }, [gun, sk, W, H]);
  r.forEach((d, i) => writeFileSync(`${out}/${gun}${sk ? '.' + sk.split('.')[1] : ''}_${i}.png`, Buffer.from(d.split(',')[1], 'base64')));
}
await b.close();
