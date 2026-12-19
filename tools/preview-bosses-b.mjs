// Renders boss set B screenshots: NODE_PATH=$(npm root -g) node tools/preview-bosses-b.mjs
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright');

const OUT = 'tests/out/bosses-b';
mkdirSync(OUT, { recursive: true });
const res = await build({ entryPoints: ['tools/preview-bosses-b.entry.js'], bundle: true, format: 'iife', write: false, target: 'es2022' });
const js = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
writeFileSync(`${OUT}/index.html`, `<!doctype html><html><body style="margin:0;background:#000">\n<script>${js}</script></body></html>`);

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/GL Driver Message|GPU stall/.test(m.text())) errors.push(m.type() + ': ' + m.text()); });
await page.goto('file://' + resolve(`${OUT}/index.html`));
await page.waitForFunction(() => window.__ready || false, null, { timeout: 60000 }).catch(() => {});
if (errors.length) { console.error('PAGE ERRORS:\n' + errors.join('\n')); await browser.close(); process.exit(1); }

const TRI_BUDGET = 5000, MAT_BUDGET = 6;
const stats = await page.evaluate(() => window.__stats);
const over = [];
for (const [id, s] of Object.entries(stats)) {
  console.log(`${id.padEnd(13)} tris=${String(s.tris).padStart(5)} mats=${s.mats}` + (s.height ? `  h=${s.height} r=${s.radius} bbox=${JSON.stringify(s.bbox)} parts=[${s.parts.join(', ')}]` : ''));
  if (s.tris > TRI_BUDGET && id !== 'wyrmSegment') over.push(`${id}: ${s.tris} tris > ${TRI_BUDGET}`);
  if (s.mats > MAT_BUDGET) over.push(`${id}: ${s.mats} materials > ${MAT_BUDGET}`);
  if (s.missing?.length) over.push(`${id}: bad parts ${s.missing.join(', ')}`);
}
const shots = ['choir', 'choir-close', 'wyrm', 'wyrm-close', 'verdigris', 'verdigris-close', 'verdigris-back', 'unlit', 'unlit-close', 'herald', 'herald-close', 'herald-back', 'herald-face', 'unlit-face', 'verdigris-face', 'herald-p2', 'props', 'lineup'];
for (const name of shots) {
  await page.evaluate((n) => window.__shot(n), name);
  await page.screenshot({ path: `${OUT}/${name}.png` });
  console.log('wrote', `${OUT}/${name}.png`);
}
await page.setViewportSize({ width: 1920, height: 1080 });
await page.evaluate(() => window.__contact());
await page.screenshot({ path: `${OUT}/contact.png` });
console.log('wrote', `${OUT}/contact.png`);
await browser.close();
if (errors.length) { console.error('PAGE ERRORS:\n' + errors.join('\n')); process.exit(1); }
if (over.length) { console.error('OVER BUDGET / INVALID:\n' + over.join('\n')); process.exit(1); }
