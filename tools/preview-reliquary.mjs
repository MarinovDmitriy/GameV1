// Renders Reliquary 777 chest + spin UI screenshots: NODE_PATH=$(npm root -g) node tools/preview-reliquary.mjs [shot names]
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright');

const OUT = 'tests/out/reliquary';
const BUDGET = 26000, MAX_MATS = 8;
mkdirSync(OUT, { recursive: true });
const res = await build({ entryPoints: ['tools/preview-reliquary.entry.js'], bundle: true, format: 'iife', write: false, target: 'es2022', outdir: OUT, publicPath: './', loader: Object.fromEntries(['.webp', '.glb', '.png', '.jpg', '.bin', '.ktx2', '.woff2'].map((e) => [e, 'file'])) });
for (const f of res.outputFiles) if (!f.path.endsWith('.js')) writeFileSync(f.path, f.contents);
const js = res.outputFiles.find((f) => f.path.endsWith('.js')).text.replace(/<\/script/gi, '<\\/script');
writeFileSync(`${OUT}/index.html`, `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;background:#000;overflow:hidden">\n<script>${js}</script></body></html>`);

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/GL Driver Message|GPU stall/.test(m.text())) errors.push(m.type() + ': ' + m.text()); });
await page.goto('file://' + resolve(`${OUT}/index.html`));
await page.waitForFunction(() => window.__ready || false, null, { timeout: 30000 }).catch(() => {});
const fail = async (msg) => { console.error(msg); await browser.close(); process.exit(1); };
if (errors.length) await fail('PAGE ERRORS:\n' + errors.join('\n'));

const { tris, mats } = await page.evaluate(() => ({ tris: window.__tris, mats: window.__mats }));
console.log(`chest triangles=${tris} (budget ${BUDGET}), materials=${mats} (max ${MAX_MATS})`);

const SHOTS = [
  ['near', 'near'], ['knock', 'near', 'knock'], ['mid', 'mid'], ['open-first', 'opening', 0.14], ['close', 'close'], ['far', 'far'], ['spawning', 'spawning', 0.22], ['opening', 'opening', 0.3], ['opening-late', 'opening', 1.3],
  ['spin-t1-equip', 'spin:t1'], ['spin-t2-consolation', 'spin:t2'], ['spin-t4-jackpot', 'spin:t4:2.6'], ['spin-t4-settled', 'spin:t4:4'],
  ['spin-t3-reeling', 'spin:t3:1.25'],
  ['spin-t2-consolation-640', 'spin:t2', null, [640, 360]], ['spin-t4-jackpot-640', 'spin:t4:3.4', null, [640, 360]],
  ['near-640', 'near', null, [640, 360]], ['opening-mid', 'opening', 0.8],
];
const only = process.argv.slice(2);
for (const [file, name, arg, vp] of SHOTS.filter((x) => !only.length || only.includes(x[0]))) {
  await page.setViewportSize(vp ? { width: vp[0], height: vp[1] } : { width: 1280, height: 720 });
  await page.evaluate(([n, a]) => window.__shot(n, a), [name, arg]);
  await page.screenshot({ path: `${OUT}/${file}.png` });
  console.log('wrote', `${OUT}/${file}.png`);
}
await browser.close();
if (errors.length) { console.error('PAGE ERRORS:\n' + errors.join('\n')); process.exit(1); }
if (tris > BUDGET) { console.error(`OVER BUDGET: ${tris} > ${BUDGET}`); process.exit(1); }
if (mats > MAX_MATS) { console.error(`TOO MANY MATERIALS: ${mats} > ${MAX_MATS}`); process.exit(1); }
