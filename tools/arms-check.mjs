// Close-ups of the BAKED hands (GRIPS as shipped, nothing solved) of every weapon + penetration report:
//   NODE_PATH=$(npm root -g) node tools/arms-check.mjs [id ...]  → tests/out/arms/check_<id>.png
//   (right hand: outside / inside / below / behind · left hand: the same · first person)
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { build } from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = 'tests/out/arms'; mkdirSync(OUT, { recursive: true });
const res = await build({ entryPoints: ['tools/preview-arms.entry.js'], bundle: true, format: 'iife', write: false, target: 'es2022',
  loader: { '.glb': 'base64', '.webp': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.ktx2': 'dataurl' } });
writeFileSync(`${OUT}/check.html`, `<!doctype html><html><body style="margin:0">\n<script>${res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script></body></html>`);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 800, height: 450 } });
page.on('pageerror', (e) => console.log('ERR', String(e)));
await page.goto('file://' + resolve(`${OUT}/check.html`)); await page.waitForFunction(() => window.__ready, null, { timeout: 60000 });
await page.waitForTimeout(3000);
const ids = process.argv.slice(2).length ? process.argv.slice(2) : await page.evaluate(() => Object.keys(window.__GRIPS));
for (const id of ids) {
  const files = [];
  for (const s of ['R', 'L']) {
    const r = await page.evaluate(([id, s]) => window.__measure(id, s), [id, s]); if (!r) continue;
    console.log(id.padEnd(11), s, JSON.stringify(r));
    const m = s === 'R' ? 1 : -1;
    for (const [n, d] of Object.entries({ out: [m, 0.2, 0.2], in: [-m, 0.25, 0.1], low: [0.2 * m, -1, 0.1], rear: [0.35 * m, 0.45, 1] })) {
      const p = `${OUT}/_chk_${s}_${n}.png`; await page.evaluate(([id, d, s]) => window.__handNoEquip(id, ...d, s), [id, d, s]); await page.screenshot({ path: p }); files.push(p);
    }
  }
  await page.evaluate(() => window.__fp()); await page.screenshot({ path: `${OUT}/_chk_fp.png` }); files.push(`${OUT}/_chk_fp.png`);
  execFileSync('python3', ['-c', `import sys\nfrom PIL import Image\nfs=sys.argv[2:]\nn=(len(fs)+3)//4\nW=Image.new('RGB',(2000,281*n))\nfor i,f in enumerate(fs): W.paste(Image.open(f).convert('RGB').resize((500,281)),((i%4)*500,(i//4)*281))\nW.save(sys.argv[1])`, `${OUT}/check_${id}.png`, ...files]);
}
await browser.close();
