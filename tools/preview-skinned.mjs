// Film strips of every skinned mob (walk / attack / death), side-on over a 0.5 m grid:
//   NODE_PATH=$(npm root -g) node tools/preview-skinned.mjs [typeRegex] → tests/out/skinned2/<type>_<kind>.png (frames in a row)
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { build } from 'esbuild';
import { MOVE_HIT, MOVE_BEAT, MOVE_RELEASE } from '../src/enemies/bossPose.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = process.env.OUT ?? 'tests/out/skinned2'   /* OUT=dir: several runs side by side */; mkdirSync(OUT, { recursive: true });
const only = process.argv[2] ? new RegExp(process.argv[2]) : null;
// GLB='witch=/path/new.glb,…' films a candidate model in place of src/assets/mobs/witch.glb
const SWAP = Object.fromEntries((process.env.GLB ?? '').split(',').filter(Boolean).map((x) => x.split('=')));
const swap = { name: 'swap', setup(b) { b.onResolve({ filter: /mobs\/\w+\.glb$/ }, (a) => { const n = a.path.match(/(\w+)\.glb$/)[1]; return SWAP[n] ? { path: resolve(SWAP[n]) } : undefined; }); } };
const res = await build({ plugins: [swap], entryPoints: ['tools/preview-skinned.entry.js'], bundle: true, format: 'iife', write: false, target: 'es2022',
  loader: { '.glb': 'base64', '.webp': 'dataurl', '.png': 'dataurl' } });
writeFileSync(`${OUT}/index.html`, `<!doctype html><html><body style="margin:0;background:#000">\n<script>${res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script></body></html>`);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 480, height: 320 } });
if (process.env.CLIPS) await page.addInitScript(() => { globalThis.__allClips = true; });
const errs = []; page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); });
await page.goto('file://' + resolve(`${OUT}/index.html`));
await page.waitForFunction(() => window.__ready && window.__ready() >= 20, null, { timeout: 180000 }).catch(() => {});
const types = (await page.evaluate(() => window.__types())).filter((t) => !only || only.test(t));
const VIEW = process.env.VIEW;
const strip = (files, out) => execFileSync('python3', ['-c', `import sys\nfrom PIL import Image\nfs=sys.argv[2:]\nims=[Image.open(f) for f in fs]\nW=Image.new('RGB',(192*len(ims),160))\nfor i,im in enumerate(ims): W.paste(im.resize((240,160)).crop((24,0,216,160)),(i*192,0))\nW.save(sys.argv[1])`, out, ...files]);
if (process.env.MOVES) {   // MOVES=all | a,b : every boss move as it runs in the game, 10 frames -> <type>_clip_<move>.png
  const ph = +(process.env.PHASE ?? 1);
  for (const type of types.filter((t) => t.startsWith('boss_'))) {
    const id = type.slice(5), all = await page.evaluate((i) => window.__moves(i), id);
    for (const mv of process.env.MOVES === 'all' ? all : process.env.MOVES.split(',')) {
      const bt = MOVE_BEAT[mv], len = MOVE_RELEASE[mv] ? MOVE_RELEASE[mv][ph - 1] + 0.6 : (MOVE_HIT[mv] ?? 1) + (bt ? bt[0] * (bt[ph] - 1) : 0) + 0.7, files = [], seen = [];
      await page.evaluate(([i, m, p, l]) => window.__setupMove(i, m, p, l), [id, mv, ph, len]);
      for (let f = 0; f < 10; f++) {
        await page.evaluate((d) => { for (let i = 0; i < 4; i++) window.__step(d / 4); }, f === 0 ? 0.004 : len / 10);
        const p = `${OUT}/_c${f}.png`; await page.screenshot({ path: p }); files.push(p); seen.push(await page.evaluate(() => window.__shown()));
      }
      strip(files, `${OUT}/${type}_clip_${mv}.png`); console.log(id, mv, len.toFixed(2), seen.join(' '));
    }
  }
  console.log(errs.length ? 'ERRORS ' + [...new Set(errs)].filter((e) => !/ReadPixels/.test(e)).slice(0, 6).join(' | ') : 'no page errors');
  await browser.close(); process.exit(0);
}
if (process.env.CLIPS) {   // CLIPS=all | a,b,c : strip of 8 frames over each raw clip -> <type>_clip_<name>.png
  for (const type of types) {
    const names = process.env.CLIPS === 'all' ? await page.evaluate((t) => window.__clips(t), type) : process.env.CLIPS.split(',');
    for (const cl of names) {
      const dur = await page.evaluate(([t, c]) => window.__setupClip(t, c), [type, cl]); if (!dur) continue;
      await page.evaluate(() => { const sub = 4; for (let i = 0; i < sub; i++) window.__step(-1e-9); });
      const CAM = process.env.CAM ? JSON.parse(process.env.CAM) : null;   // CAM='[[px,py,pz],[lx,ly,lz]]' in body heights: close-up 2×4 sheet
      if (CAM) {
        const files = [];
        for (let f = 0; f < 8; f++) {
          await page.evaluate((d) => { const sub = 4; for (let i = 0; i < sub; i++) window.__step(d / sub); }, f === 0 ? 0.0001 : dur / 8);
          await page.evaluate((c) => window.__cam(c[0], c[1]), CAM);
          const p = `${OUT}/_c${f}.png`; await page.screenshot({ path: p }); files.push(p);
        }
        execFileSync('python3', ['-c', `import sys\nfrom PIL import Image\nfs=sys.argv[2:]\nims=[Image.open(f) for f in fs]\nW=Image.new('RGB',(1920,540))\nfor i,im in enumerate(ims): W.paste(im.resize((480,270)),((i%4)*480,(i//4)*270))\nW.save(sys.argv[1])`, `${OUT}/${type}_zoom_${cl}.png`, ...files]);
        continue;
      }
      const files = [];
      for (let f = 0; f < 8; f++) {
        await page.evaluate((d) => { const sub = 4; for (let i = 0; i < sub; i++) window.__step(d / sub); }, f === 0 ? 0.0001 : dur / 8);
        const p = `${OUT}/_c${f}.png`; await page.screenshot({ path: p }); files.push(p);
      }
      execFileSync('python3', ['-c', `import sys\nfrom PIL import Image\nfs=sys.argv[2:]\nims=[Image.open(f) for f in fs]\nW=Image.new('RGB',(240*len(ims),160))\nfor i,im in enumerate(ims): W.paste(im.resize((240,160)),(i*240,0))\nW.save(sys.argv[1])`, `${OUT}/${type}_clip_${cl}.png`, ...files]);
    }
    console.log('clips', type);
  }
  console.log(errs.length ? 'ERRORS ' + [...new Set(errs)].slice(0, 6).join(' | ') : 'no page errors');
  await browser.close(); process.exit(0);
}
const KINDS = VIEW ? { stand: [4, 0.4], atk: [6, 0.2] } : { walk: [8, 0.1], atk: [10, 0.16], die: [10, 0.3] };
for (const type of types) {
  for (const [kind, [n, dt]] of Object.entries(KINDS)) {
    await page.evaluate(([t, k, v]) => window.__setup(t, k, v), [type, kind, VIEW]);
    const files = [];
    for (let f = 0; f < n; f++) {
      await page.evaluate((d) => { const sub = 4; for (let i = 0; i < sub; i++) window.__step(d / sub); }, f === 0 ? 0.0001 : dt);
      const p = `${OUT}/_${type}_${kind}_${f}.png`; await page.screenshot({ path: p }); files.push(p);
    }
    execFileSync('python3', ['-c', `import sys\nfrom PIL import Image\nfs=sys.argv[2:]\nims=[Image.open(f) for f in fs]\nW=Image.new('RGB',(240*len(ims),160))\nfor i,im in enumerate(ims): W.paste(im.resize((240,160)),(i*240,0))\nW.save(sys.argv[1])`, `${OUT}/${type}_${kind}${VIEW ? '_' + VIEW : ''}.png`, ...files]);
  }
  console.log('done', type);
}
console.log(errs.length ? 'ERRORS ' + [...new Set(errs)].slice(0, 6).join(' | ') : 'no page errors');
await browser.close();
