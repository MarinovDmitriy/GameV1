// Renders enemy mesh line-up screenshots: NODE_PATH=$(npm root -g) node tools/preview-mobs.mjs
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright');

const OUT = 'tests/out/mobs';
mkdirSync(OUT, { recursive: true });
const res = await build({ entryPoints: ['tools/preview-mobs.entry.js'], bundle: true, format: 'iife', write: false, target: 'es2022' });
const js = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
writeFileSync(`${OUT}/index.html`, `<!doctype html><html><body style="margin:0;background:#000">\n<script>${js}</script></body></html>`);

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/GL Driver Message|GPU stall/.test(m.text())) errors.push(m.type() + ': ' + m.text()); });
await page.goto('file://' + resolve(`${OUT}/index.html`));
await page.waitForFunction(() => window.__ready || false, null, { timeout: 30000 }).catch(() => {});
if (errors.length) { console.error('PAGE ERRORS:\n' + errors.join('\n')); await browser.close(); process.exit(1); }

const BUDGET = { ghoul: 700, acolyte: 900, juggernaut: 1500, warden: 3000 };
const tris = await page.evaluate(() => window.__tris);
let over = [];
for (const [t, list] of Object.entries(tris)) {
  console.log(`${t.padEnd(11)} variants=${list.length} triangles=${list.join(' / ')}  (budget ${BUDGET[t]})`);
  list.forEach((n, v) => { if (n > BUDGET[t]) over.push(`${t}#${v}: ${n} > ${BUDGET[t]}`); });
}
for (const name of ['lineup', 'far', ...Object.keys(tris)]) {
  await page.evaluate((n) => window.__shot(n), name);
  await page.screenshot({ path: `${OUT}/${name}.png` });
  console.log('wrote', `${OUT}/${name}.png`);
}
await browser.close();
if (errors.length) { console.error('PAGE ERRORS:\n' + errors.join('\n')); process.exit(1); }
if (over.length) { console.error('OVER BUDGET:\n' + over.join('\n')); process.exit(1); }
