// Renders boss set A + Bell shrine screenshots: NODE_PATH=$(npm root -g) node tools/preview-bosses-a.mjs
// Writes tests/out/bosses-a/<id>.png, <id>-anim.png (parts posed), <id>-side.png, proj.png, sheet.png. Exit 1 on page errors / over budget.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright');

const OUT = 'tests/out/bosses-a';
mkdirSync(OUT, { recursive: true });
const res = await build({ entryPoints: ['tools/preview-bosses-a.entry.js'], bundle: true, format: 'iife', write: false, target: 'es2022' });
const js = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
writeFileSync(`${OUT}/index.html`, `<!doctype html><html><body style="margin:0;background:#000">\n<script>${js}</script></body></html>`);

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/GL Driver Message|GPU stall/.test(m.text())) errors.push(m.type() + ': ' + m.text()); });
await page.goto('file://' + resolve(`${OUT}/index.html`));
await page.waitForFunction(() => window.__ready || false, null, { timeout: 30000 }).catch(() => {});
if (errors.length) { console.error('PAGE ERRORS:\n' + errors.join('\n')); await browser.close(); process.exit(1); }

const BUDGET = { bishop: 5000, matriarch: 5000, penitent: 5000, bellwarden: 5000, moths: 5000, bell: 3000, glaive: 600, moth: 200 };
const MAT_BUDGET = 6;
const stats = await page.evaluate(() => window.__stats);
const over = [];
for (const [id, s] of Object.entries(stats)) {
  console.log(`${id.padEnd(11)} tris=${String(s.tris).padStart(5)} (≤${BUDGET[id]}) mats=${s.mats}` + (s.height ? ` h=${s.height} r=${s.radius}` : '') + (s.bbox ? ` bbox=${JSON.stringify(s.bbox)}` : '') + (s.size ? ` size=${JSON.stringify(s.size)}` : '') + (s.bellBox ? ` bellY=${s.bellBox}` : '') + (s.parts ? ` parts=${s.parts.join(',')}` : ''));
  if (s.tris > BUDGET[id]) over.push(`${id}: ${s.tris} tris > ${BUDGET[id]}`);
  if (s.mats > MAT_BUDGET) over.push(`${id}: ${s.mats} materials > ${MAT_BUDGET}`);
  if (s.badPart) over.push(`${id}: part ${s.badPart} not inside group`);
}
const shots = await page.evaluate(() => window.__shots);
const only = process.argv.slice(2);
for (const name of shots) {
  if (only.length && !only.some((o) => name.startsWith(o))) continue;
  await page.evaluate((n) => window.__shot(n), name);
  const file = `${OUT}/${name.replace(':', '-')}.png`;
  await page.screenshot({ path: file });
  console.log('wrote', file);
}
await browser.close();
if (errors.length) { console.error('PAGE ERRORS:\n' + errors.join('\n')); process.exit(1); }
if (over.length) { console.error('OVER BUDGET:\n' + over.join('\n')); process.exit(1); }
