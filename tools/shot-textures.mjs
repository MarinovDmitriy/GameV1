// Texture preview + timing + in-game arena shots.
//   NODE_PATH=$(npm root -g) node tools/shot-textures.mjs [outDir=tests/out/tex] [--src path/to/textures.js] [--no-game]
// 1) bundles textures.js alone, times each generator in Chromium (min of 7 runs), writes swatches.png
// 2) loads docs/index.html (run `npm run build` first) and saves arena shots like the smoke test.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright');

const args = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf(n); return i >= 0 ? args.splice(i, 2)[1] : null; };
const src = resolve(flag('--src') || 'src/world/textures.js');
const noGame = args.includes('--no-game'); if (noGame) args.splice(args.indexOf('--no-game'), 1);
const OUT = args[0] || 'tests/out/tex';
mkdirSync(OUT, { recursive: true });
const ROOT = resolve('.');

const entry = `
import * as T from ${JSON.stringify(src)};
const names = ['floorTexture','masonryTexture','frescoTexture','glowTexture','stainedGlassTexture','roseWindowTexture','bannerTexture','runeRingTexture'];
const times = {}; const out = {};
// force the (possibly deferred) canvas raster so timings are honest
function flush(v) { const ts = v.isTexture ? [v] : Object.values(v); for (const t of ts) if (t?.image?.getContext) t.image.getContext('2d').getImageData(0, 0, 1, 1); }
function mean(im) { const d = im.getContext('2d').getImageData(0, 0, im.width, im.height).data; let s = 0, a = 0; for (let i = 0; i < d.length; i += 4) { const w = d[i + 3] / 255; s += (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) * w; a += w; } return +(s / Math.max(a, 1)).toFixed(1); }
for (const n of names) {
  if (!T[n]) continue; const ts = [];
  for (let r = 0; r < 7; r++) { const t0 = performance.now(); out[n] = T[n](); flush(out[n]); ts.push(performance.now() - t0); }
  ts.sort((a, b) => a - b); times[n] = +ts[0].toFixed(1);
}
// arena-relevant extra maps (if present)
for (const n of ['floorMaps','masonryMaps']) if (T[n]) { const ts = []; for (let r = 0; r < 7; r++) { const t0 = performance.now(); out[n] = T[n](); flush(out[n]); ts.push(performance.now() - t0); } ts.sort((a,b)=>a-b); times[n] = +ts[0].toFixed(1); }
window.__times = times;
const imgs = [];
for (const [n, v] of Object.entries(out)) {
  if (v.isTexture) imgs.push([n, v.image]);
  else for (const [k, t] of Object.entries(v)) if (t && t.isTexture) imgs.push([n + '.' + k, t.image]);
}
window.__means = Object.fromEntries(imgs.filter(([, im]) => im.getContext).map(([n, im]) => [n, mean(im)]));
const cell = 300, cols = 5, rows = Math.ceil(imgs.length / cols);
const cv = document.createElement('canvas'); cv.width = cols * cell; cv.height = rows * (cell + 20);
const x = cv.getContext('2d'); x.fillStyle = '#333'; x.fillRect(0, 0, cv.width, cv.height);
imgs.forEach(([n, im], i) => {
  const cx = (i % cols) * cell, cy = Math.floor(i / cols) * (cell + 20);
  const s = Math.min((cell - 10) / im.width, (cell - 10) / im.height);
  x.drawImage(im, cx + 5, cy + 5, im.width * s, im.height * s);
  x.fillStyle = '#fff'; x.font = '14px sans-serif'; x.fillText(n + ' ' + im.width + 'x' + im.height, cx + 5, cy + cell + 12);
});
document.body.appendChild(cv); for (const [n, im] of imgs) if (im.getContext) { im.dataset.n = n; im.style.display = 'none'; document.body.appendChild(im); } window.__ready = true;
`;
const res = await build({
  stdin: { contents: entry, resolveDir: ROOT, loader: 'js' }, bundle: true, format: 'iife', write: false, target: 'es2022',
  nodePaths: [resolve('node_modules')],
  plugins: [{ name: 'rng', setup(b) { b.onResolve({ filter: /core\/rng\.js$/ }, () => ({ path: resolve(ROOT, 'src/core/rng.js') })); } }],
});
const html = `${OUT}/swatch.html`;
writeFileSync(html, `<!doctype html><html><body style="margin:0;background:#000"><script>${res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script></body></html>`);

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
{
  const p = await browser.newPage({ viewport: { width: 1500, height: 1000 } });
  p.on('pageerror', (e) => errors.push(String(e)));
  await p.goto('file://' + resolve(html));
  await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  const times = await p.evaluate(() => window.__times);
  const arena = (times.floorMaps ?? times.floorTexture) + (times.masonryMaps ?? times.masonryTexture) + times.frescoTexture;   // what buildArena() generates
  console.log('mean sRGB luminance:', JSON.stringify(await p.evaluate(() => window.__means)));
  console.log('texture ms (min of 7):', JSON.stringify(times), ' arena total:', arena.toFixed(1), 'ms');
  if (process.env.TEX_FULL) for (const [n, url] of await p.evaluate(() => [...document.querySelectorAll('canvas')].slice(1).map((c) => [c.dataset.n, c.toDataURL()]))) writeFileSync(`${OUT}/full-${n}.png`, Buffer.from(url.split(',')[1], 'base64'));
  const box = await p.evaluate(() => { const c = document.querySelector('canvas'); return { width: c.width, height: c.height }; });
  await p.setViewportSize(box); await p.screenshot({ path: `${OUT}/swatches.png` });
  await p.close();
}
if (!noGame) {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  p.on('pageerror', (e) => errors.push(String(e)));
  await p.goto('file://' + resolve('docs/index.html'));
  await p.waitForFunction(() => window.__SAYO);
  await p.evaluate(() => { const G = window.__SAYO; G.startRun(); G.setGod(true); G.director.credits = -1e12; });
  const shots = [['03-center', 0, 16, 0, 0.05], ['04-north', 0, 40, 0, 0.25], ['05-ceiling', -20, 0, -Math.PI / 2, 0.75], ['06-corner', -38, -38, Math.PI * 1.75, 0.1], ['08-statues', 30, 20, -Math.PI / 2, 0.1], ['09-dais', 18, 18, Math.PI / 4, -0.15], ['12-floor', 10, 30, 0.4, -0.6], ['13-wall', 0, -50, 0, 0.15]];
  let maxCalls = 0;
  for (const [n, x, z, yaw, pitch] of shots) {
    await p.evaluate(([x, z, yaw, pitch]) => { const P = window.__SAYO.player; Object.assign(P, { x, y: 0, z, yaw, pitch, vx: 0, vz: 0 }); }, [x, z, yaw, pitch]);
    await p.waitForTimeout(900);
    maxCalls = Math.max(maxCalls, await p.evaluate(() => window.__SAYO.renderer.info.render.calls));
    await p.screenshot({ path: `${OUT}/${n}.png` });
  }
  const mem = await p.evaluate(() => window.__SAYO.renderer.info.memory);
  console.log('max draw calls', maxCalls, 'gpu memory', JSON.stringify(mem));
  await p.close();
}
await browser.close();
if (errors.length) { console.error('PAGE ERRORS:\n' + errors.join('\n')); process.exit(1); }
console.log('wrote', OUT);
