// Seat the first-person hands on a weapon: NODE_PATH=$(npm root -g) node tools/arms-fingers.mjs [id ...]
// Reads a landmark per hand from HINT (or, without one, starts from the weapon's current GRIPS entry), places the authored
// grip pose there and solves wrist + finger curls against the weapon's surface (tools/arms-solve.js).
// KEEP=1: do not start again from the landmark, only settle the present grip (the hand got a new skin)
// Writes tests/out/arms/fingers.json { id: { R: { p, f, b, c, k }, L } } → bake it with tools/arms-apply.mjs, look at it
// with tools/arms-check.mjs. Landmarks are model-space points: read them off tools/arms-ortho.mjs <id>.
//   trig = the trigger blade · fore = underside of the fore-end where the palm lies · fist = centre of a handle
//   opt  = solver options (range [along fingers, palm normal, knuckle line], n, maxRot, wPos, wRot, wTrig)
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync, existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright');
const HINT = {
  sayo:      { R: { trig: [0, -0.036, -0.042] } },
  sayonara:  { R: { trig: [0, 0, 0] } },
  shotgun:   { R: { trig: [0, 0.013, -0.041] }, L: { fore: [0, 0.047, -0.15] } },
  smg:       { R: { trig: [0, 0, 0] }, L: { fist: [0, -0.005, -0.19] } },
  rifle:     { R: { trig: [0, 0.02, -0.037] }, L: { fore: [0, -0.02, -0.15] } },
  skullmg:   { R: { trig: [0, -0.017, -0.008] }, L: { fore: [0, -0.002, -0.18] } },
  victoria:  { R: { trig: [0, 0, 0] }, L: { fore: [0, -0.02, -0.24] } },
  crossbow:  { R: { trig: [0, 0, 0] }, L: { fore: [0, 0.027, -0.2] } },
  censer:    { R: { trig: [0, 0, 0] }, L: { fore: [0, 0.027, -0.2] } },
  runecannon:{ R: { trig: [0, -0.01, -0.045] }, L: { fore: [0, 0.008, -0.24] } },
  organ:     { R: { trig: [0, 0, 0] }, L: { fore: [0, 0.0185, -0.33] } },
  katana:    { R: { fist: [0, 0.035, 0] } },
  waveblade: { R: { fist: [0, 0.0, 0] } },
  daggers:   { R: { fist: [0, 0.0, 0] } },
  twinkatana:{ R: { fist: [0, 0.0, 0] } },
  maul:      { R: { fist: [0, 0.06, 0] }, L: { fist: [0, -0.16, 0] } },
  nocturne:  { R: { fist: [0, 0.075, 0] }, L: { fist: [0, -0.01, 0] } },
  vesper:    { R: { trig: [0, 0, 0] }, L: { fore: [0, 0.035, -0.19] } },
  absolver:  { R: { trig: [0, 0, 0] }, L: { fore: [0, 0.024, -0.17] } },
  reaper:    { R: { fist: [0, 0, 0] }, L: { fist: [0, -0.2, 0] } },
  // v0.16 arsenal
  rail:      { R: { trig: [0, 0, 0] }, L: { fore: [0, -0.033, -0.25] } },
  beam:      { R: { trig: [0, 0, 0] }, L: { fore: [0, -0.07, -0.18] } },
  flail:     { R: { fist: [0, 0, 0] } },
  chakram:   { R: { fist: [0, 0, 0] } },
  carillon:  { R: { trig: [0, 0, 0.002] } },
  hexnail:   { R: { trig: [0, -0.002, 0] } },
  cinder:    { R: { trig: [0, 0, 0] }, L: { fore: [0, -0.008, -0.25] } },
  harpoon:   { R: { trig: [0, 0.011, 0.004] }, L: { fore: [0, 0.012, -0.24] } },
  // v0.28 collection
  midwife:   { R: { trig: [0, 0, 0] }, L: { fist: [0, -0.06, -0.231] } },
  sunday:    { R: { trig: [0, 0, 0] }, L: { fist: [0, -0.035, -0.26] } },
  widow:     { R: { trig: [0, 0, 0] }, L: { fore: [0, 0.022, -0.21] } },
  locust:    { R: { trig: [0, -0.002, 0.003] }, L: { fist: [0, -0.04, -0.165] } },
  butcher:   { R: { trig: [0, 0, 0] }, L: { fore: [0, 0.004, -0.262], opt: { range: [0.02, 0.04, 0.03] } } },
  martyr:    { R: { trig: [0, 0, 0] }, L: { fore: [0, 0.008, -0.145] } },
  pallbearer:{ R: { trig: [0, 0, 0] }, L: { fore: [0, 0.002, -0.18] } },
  digger:    { R: { trig: [0, 0, 0.004] }, L: { fore: [0, -0.108, -0.18] } },
  autodafe:  { R: { trig: [0, 0, 0] }, L: { fore: [0, -0.007, -0.2] } },
  stormcrow: { R: { trig: [0, -0.003, 0.004] }, L: { fore: [0, 0.004, -0.235] } },
  doomsday:  { R: { trig: [0, 0, 0] }, L: { fore: [0, -0.039, -0.125] } },
};
const OUT = 'tests/out/arms'; mkdirSync(OUT, { recursive: true });
const res = await build({ entryPoints: ['tools/preview-arms.entry.js'], bundle: true, format: 'iife', write: false, target: 'es2022',
  loader: { '.glb': 'base64', '.webp': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.ktx2': 'dataurl' } });
writeFileSync(`${OUT}/${process.env.JSON ?? "index"}.html`, `<!doctype html><html><body style="margin:0">\n<script>${res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script></body></html>`);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 800, height: 450 } });
page.on('pageerror', (e) => console.log('ERR', String(e)));
await page.goto('file://' + resolve(`${OUT}/${process.env.JSON ?? "index"}.html`)); await page.waitForFunction(() => window.__ready, null, { timeout: 60000 });
await page.waitForTimeout(3000);
await page.evaluate(() => { for (const g of Object.values(window.__GRIPS)) if (g.L) delete g.L.on; });   // solve in the weapon's own space (a hand on a moving part is re-parented at rest)
const file = `${OUT}/${process.env.JSON ?? "fingers"}.json`, all = existsSync(file) ? JSON.parse(readFileSync(file)) : {};
const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(HINT);
for (const id of ids) {
  const h = HINT[id] ?? {}, sides = await page.evaluate((id) => Object.keys(window.__GRIPS[id]).filter((k) => k === 'R' || k === 'L'), id); all[id] = {};
  for (const s of process.env.KEEP ? sides : new Set([...sides, ...Object.keys(h)])) {
    const t0 = Date.now(); let c;
    if (h[s] && !process.env.KEEP) c = await page.evaluate(([id, s, h]) => { const g = window.__seed(id, s, h); window.__grip(id, s, g); return g.c; }, [id, s, h[s]]);
    else c = await page.evaluate(([id, s]) => window.__GRIPS[id][s].c, [id, s]);
    const r = await page.evaluate(([id, s, o]) => window.__solve(id, s, o), [id, s, { trig: h[s]?.trig, ...h[s]?.opt }]); if (!r) { console.log(id, s, 'no hand'); continue; }
    all[id][s] = { p: r.grip.p, f: r.grip.f, b: r.grip.b, c, k: r.grip.k };
    console.log(id.padEnd(11), s, JSON.stringify(r.rep), `${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  writeFileSync(file, JSON.stringify(all, null, 1));
}
await browser.close();
