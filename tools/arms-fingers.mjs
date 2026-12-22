// Solve per-weapon finger angles against the gun surface: NODE_PATH=$(npm root -g) node tools/arms-fingers.mjs [id ...]
// Writes tests/out/arms/fingers.json ({ id: { R: k, L: k } }) and screenshots c_<id>_<view>.png with the solved hands.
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
const FORE = ['shotgun', 'rifle', 'skullmg', 'flamer', 'victoria', 'crossbow', 'censer', 'organ'];
const ALL = ['sayo', 'sayonara', 'shotgun', 'smg', 'rifle', 'skullmg', 'flamer', 'victoria', 'crossbow', 'censer', 'runecannon', 'organ', 'katana', 'waveblade', 'daggers', 'twinkatana'];
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ALL, all = {};
for (const id of ids) {
  all[id] = {};
  // support hand on a long gun: palm UNDER the fore-end (back of the hand down), fingers across it; started inside
  // the fore-end and seated down out of it by __wrap
  if (FORE.includes(id)) all[id].Lg = await page.evaluate((id) => { const G = window.__GRIPS[id].L; const g = { p: [0, G.p[1] + 0.05, G.p[2]], f: [0.55, -0.6, -0.45], b: [-0.75, -0.6, 0.05], c: 'wrap' }; window.__grip(id, 'L', g); return g; }, id);
  for (const s of ['R', 'L']) {
    let r = await page.evaluate(([id, s]) => window.__wrap(id, s), [id, s]); if (!r) continue;
    const pen = (r) => Object.values(r.report).filter((v) => typeof v === 'string' && !v.startsWith('pen0')).length;
    for (let k = 0; k < 8 && pen(r); k++) { await page.evaluate(([id, s]) => window.__nudge(id, s, 2), [id, s]); r = await page.evaluate(([id, s]) => window.__wrap(id, s, { noSeat: true }), [id, s]); r.report.seatMm += ' +' + (k + 1) * 2; }
    if (r.k.p == null) r.k.p = await page.evaluate(([id, s]) => { const so = window.__VM.cur.armSockets?.[s], G = window.__GRIPS[id][s] ?? window.__GRIPS[id].R; return so ? so.position.toArray() : null; }, [id, s]);
    all[id][s] = r.k; console.log(id.padEnd(11), s, JSON.stringify(r.report), 'tris', r.tris);
  }
  const HV = { hR: [1, 0.2, 0.2, 'R'], hU: [0.2, -1, 0.1, 'R'], lL: [-1, 0.2, 0.2, 'L'], lU: [0.2, -1, 0.1, 'L'] };
  for (const [v, a] of Object.entries(HV)) { if (!all[id][a[3]]) continue; await page.evaluate(([id, a]) => window.__handNoEquip(id, ...a), [id, a]); await page.screenshot({ path: `${OUT}/f_${id}_${v}.png` }); }
  await page.evaluate(() => window.__fp()); await page.screenshot({ path: `${OUT}/f_${id}_fp.png` });
}
writeFileSync(`${OUT}/fingers.json`, JSON.stringify(all, null, 1));
await browser.close();
