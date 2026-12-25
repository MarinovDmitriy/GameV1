// Big pictures of the hands on their grips, lit evenly: NODE_PATH=$(npm root -g) node tools/arms-closeup.mjs <outdir> id[:L] ...   (outside | inside | first person)
import { createRequire } from 'node:module'; import { writeFileSync, mkdirSync } from 'node:fs'; import { resolve } from 'node:path'; import { build } from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright'), [OUT, ...ids] = process.argv.slice(2); mkdirSync(OUT, { recursive: true });
const r = await build({ entryPoints: ['tools/preview-arms.entry.js'], bundle: true, format: 'iife', write: false, target: 'es2022', loader: { '.glb': 'base64', '.webp': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.ktx2': 'dataurl' } });
const page_ = `${OUT}/p${process.pid}.html`; writeFileSync(page_, `<!doctype html><body style="margin:0"><script>${r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script>`);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] }), p = await b.newPage({ viewport: { width: 800, height: 450 } }); p.on('pageerror', (e) => console.log('ERR', String(e)));
await p.goto('file://' + resolve(page_)); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 }); await p.waitForTimeout(2500); await p.evaluate(() => window.__lamp());
for (const x of ids) { const [id, s = 'R'] = x.split(':'), m = s === 'R' ? 1 : -1; let k = 0; for (const d of [[m, 0.25, 0.1], [-m, 0.05, -0.35], [-0.5 * m, -0.5, -0.8]]) { await p.evaluate(([id, d, s]) => window.__hand(id, ...d, s, 0.27), [id, d, s]); await p.screenshot({ path: `${OUT}/${id}_${s}_${k++}.png` }); } }
await b.close();
