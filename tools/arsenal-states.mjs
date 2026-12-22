// Film strip of a weapon's first-person states (moving parts, recoil, swings):
//   NODE_PATH=$(npm root -g) node tools/arsenal-states.mjs <id> [step ...]  → tests/out/arsenal/film_<id>.png
// step = action@frames[/shots]:  idle@60 shot@4 charge0.5@10 focus1@30 strike@6 fin@6 heavy@6   (each step adds a frame of the strip; +n = n more frames)
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { build } from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = 'tests/out/arsenal'; mkdirSync(OUT, { recursive: true });
const res = await build({ entryPoints: ['tools/preview-arms.entry.js'], bundle: true, format: 'iife', write: false, target: 'es2022',
  loader: { '.glb': 'base64', '.webp': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.ktx2': 'dataurl' } });
writeFileSync(`${OUT}/film.html`, `<!doctype html><html><body style="margin:0">\n<script>${res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script></body></html>`);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 800, height: 450 } });
page.on('pageerror', (e) => console.log('ERR', String(e)));
await page.goto('file://' + resolve(`${OUT}/film.html`)); await page.waitForFunction(() => window.__ready, null, { timeout: 60000 }); await page.waitForTimeout(3000);
const id = process.argv[2], steps = process.argv.slice(3), files = [];
const { WEAPONS } = await import(resolve('src/data/weapons.js'));
await page.evaluate((id) => window.__filmStart(id), id);
for (const s of steps.length ? steps : ['idle@60', 'shot@2', '+3', '+5', '+10', '+20']) {
  let [act, n] = s.startsWith('+') ? ['', s.slice(1)] : s.split('@'); n = +(n ?? 1);
  await page.evaluate(([a, n, w]) => window.__film(a, n, w), [act, n, WEAPONS[id]]);
  const f = `${OUT}/_f${files.length}.png`; await page.screenshot({ path: f }); files.push(f);
}
await browser.close();
execFileSync('python3', ['-c', `import sys\nfrom PIL import Image,ImageDraw\nfs=sys.argv[3:]\nL=sys.argv[2].split('|')\nn=(len(fs)+2)//3\nW=Image.new('RGB',(2010,377*n))\nfor i,f in enumerate(fs):\n  im=Image.open(f).convert('RGB').resize((670,377));ImageDraw.Draw(im).text((6,4),L[i],fill=(255,255,0));W.paste(im,((i%3)*670,(i//3)*377))\nW.save(sys.argv[1])`, `${OUT}/film_${id}.png`, (steps.length ? steps : ['idle', 'shot', '+3', '+5', '+10', '+20']).join('|'), ...files]);
