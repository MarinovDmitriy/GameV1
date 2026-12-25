// NODE_PATH=$(npm root -g) node tools/preview-hands.mjs <outdir> '<json list>'   {n name, gun, skin, hand: id | null, js: code first, close: [side, dir, d, fov, up, at] | none: first person, box: [x, y, w, h] cut out}
import { createRequire } from 'node:module'; import { writeFileSync, mkdirSync } from 'node:fs'; import { resolve } from 'node:path'; import { build } from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright'), out = resolve(process.argv[2]), steps = JSON.parse(process.argv[3]), [W, H] = (process.env.SIZE ?? '960x600').split('x').map(Number); mkdirSync(out, { recursive: true });
const res = await build({ entryPoints: ['tools/preview-hands.entry.js'], bundle: true, format: 'iife', write: false, target: 'es2022', loader: { '.glb': 'base64', '.webp': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.ktx2': 'dataurl', '.woff2': 'dataurl' } });
const page = `${out}/hands_${process.pid}.html`; writeFileSync(page, `<!doctype html><body style="margin:0"><script>${res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script></body>`);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] }), p = await b.newPage({ viewport: { width: W, height: H } }); let bad = 0; p.on('pageerror', (e) => { bad++; console.log('ERR', String(e.stack).slice(0, 600)); }); p.on('console', (m) => { if (/ERROR|shader|Shader|warn/i.test(m.text())) { bad++; console.log(m.text().slice(0, 1400)); } });
await p.goto(`file://${page}`); await p.waitForFunction(() => window.__has('sayo') && window.__has('katana'), null, { timeout: 60000 }); let was = '';
for (const s of steps) {
  const g = s.gun ?? 'sayo', k = `${g}.${s.skin ?? ''}`; if (k !== was) { was = k; await p.waitForFunction((q) => window.__has(q), g, { timeout: 30000 }); await p.evaluate(([a, c]) => window.__wear(a, c), [g, s.skin ? `${g}.${s.skin}` : null]); await p.waitForTimeout(300); }
  if (s.hand !== undefined) await p.evaluate((h) => window.__hands?.(h), s.hand); s.hand && await p.waitForTimeout(700); await p.evaluate(() => window.__run(0.3)); if (s.js) await p.evaluate(s.js);
  await p.evaluate((q) => (q.seen ? window.__seen() : q.close ? window.__close(...q.close) : window.__view()), s); await p.screenshot({ path: `${out}/${s.n}.png`, ...(s.box ? { clip: { x: s.box[0], y: s.box[1], width: s.box[2], height: s.box[3] } } : {}) });
}
await b.close(); process.exit(bad ? 1 : 0);
