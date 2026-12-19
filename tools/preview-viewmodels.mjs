// Viewmodel preview harness: bundles the entry, renders every weapon in headless
// Chromium (SwiftShader) and writes tests/out/vm/<id>.png + sheet.png.
// Run: NODE_PATH=$(npm root -g) node tools/preview-viewmodels.mjs [id ...]   (VM_FOV=70 to preview another FOV)
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, 'tests/out/vm');
mkdirSync(out, { recursive: true });

await build({
  entryPoints: [resolve(root, 'tools/preview-viewmodels.entry.js')], bundle: true, format: 'iife',
  outfile: resolve(out, 'bundle.js'), target: 'es2022', logLevel: 'warning',
});
writeFileSync(resolve(out, 'index.html'),
  '<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#0d0b12}</style></head>' +
  `<body><script>window.VM_FOV=${Number(process.env.VM_FOV) || 80}</script><script src="bundle.js"></script></body></html>`);

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
const fail = async (msg) => { console.error(`FAIL: ${msg}`); await browser.close(); process.exit(1); };

await page.goto(pathToFileURL(resolve(out, 'index.html')).href);
await page.waitForFunction(() => window.ready === true, null, { timeout: 60000 }).catch(() => {});
if (errors.length) await fail(errors.join('\n'));

const ids = process.argv.slice(2).length ? process.argv.slice(2) : await page.evaluate(() => window.VM_IDS);
const problems = [];
for (const id of ids) {
  const r = await page.evaluate((i) => window.renderVM(i), id);
  if (errors.length) await fail(`${id}: ${errors.join('\n')}`);
  writeFileSync(resolve(out, `${id}.png`), Buffer.from(r.png.split(',')[1], 'base64'));
  console.log(`${id.padEnd(10)} tris=${String(r.tris).padStart(5)} (model ${r.geoTris})  mats=${r.materials}  coverage=${(r.coverage * 100).toFixed(1)}%  ` +
    `centre=${r.centerClear ? 'clear' : 'BLOCKED'}  kind=${r.kind} muzzles=${r.muzzles}${r.hands ? ` hands=${r.hands}` : ''}`);
  if (Math.max(r.tris, r.geoTris) > 60000) problems.push(`${id}: ${Math.max(r.tris, r.geoTris)} triangles > 60000`);
  if (r.materials > 16) problems.push(`${id}: ${r.materials} materials > 16`);
  if (r.coverage > 0.35) problems.push(`${id}: covers ${(r.coverage * 100).toFixed(1)}% of the screen`);
  if (!r.centerClear) problems.push(`${id}: crosshair blocked`);
}
if (!process.argv.slice(2).length) {
  const sheet = await page.evaluate(() => window.makeSheet());
  writeFileSync(resolve(out, 'sheet.png'), Buffer.from(sheet.split(',')[1], 'base64'));
  console.log(`sheet: ${resolve(out, 'sheet.png')}`);
}
await browser.close();
if (problems.length) { console.error('FAIL:\n  ' + problems.join('\n  ')); process.exit(1); }
console.log('OK');
