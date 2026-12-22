// Film strips of the melee actions / gunfire in first person (viewmodel only): one row per action, frames left to right.
//   NODE_PATH=$(npm root -g) node tools/shot-swings.mjs katana [action ...]    actions: rest s0 s1 s2 heavy dash plunge equip | fire burst (guns)
//   ASPECT=2.1667 (19.5:9)  SIDE=1 (camera on the right)  → tests/out/arms/swing_<id>.png
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';

const { chromium } = createRequire(import.meta.url)('playwright');
const [id = 'katana', ...acts] = process.argv.slice(2), asp = +(process.env.ASPECT ?? 16 / 9);
const ACT = { rest: ['strike', 0, false], s0: ['strike', 0, false], s1: ['strike', 1, false], s2: ['strike', 2, true], heavy: ['heavy', 0, false], dash: ['dash', 0, false], plunge: ['plungeLand', 0, false], equip: ['equip', 0, false], fire: ['fire', 1, false], burst: ['fire', 6, false] };
const list = acts.length ? acts : Object.keys(ACT).filter((a) => a !== 'rest');
const N = +(process.env.N ?? 8), LEN = { s0: 0.5, s1: 0.5, s2: 0.7, heavy: 0.6, dash: 0.42, plunge: 0.5, equip: 0.42, rest: 0.1, fire: 0.45, burst: 0.3 };
mkdirSync('tests/out/arms', { recursive: true });
const out = await build({ entryPoints: ['tools/preview-arms.entry.js'], bundle: true, format: 'iife', write: false, target: 'es2022', loader: { '.glb': 'base64', '.webp': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.ktx2': 'dataurl' } });
writeFileSync('tests/out/arms/swing.html', `<!doctype html><html><body style="margin:0;background:#222">\n<script>${out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script></body></html>`);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const W = 400, H = Math.round(W / asp), p = await b.newPage({ viewport: { width: W, height: H } });
p.on('pageerror', (e) => console.log(String(e)));
await p.goto('file://' + resolve('tests/out/arms/swing.html'));
await p.waitForFunction(() => window.__ready); await p.waitForTimeout(2500);
const url = await p.evaluate(async ({ id, list, ACT, N, LEN, W, H, asp, side }) => {
  window.__SIDE = side; const src = document.querySelector('canvas'), c = document.createElement('canvas'); c.width = W * 4; c.height = H * Math.ceil(N / 4) * list.length; const g = c.getContext('2d');
  g.font = '14px sans-serif'; let r = 0;
  for (const a of list) { const [mode, combo, fin] = ACT[a];
    for (let i = 0; i < N; i++) { const t = a === 'rest' ? 0 : (LEN[a] * (i + 0.6)) / N; if (mode === 'fire') window.__fire(id, t, combo, asp); else window.__swing(id, t, combo, fin, a === 'rest' ? 'rest' : mode, asp);
      const x = (i % 4) * W, y = (r + Math.floor(i / 4)) * H; g.drawImage(src, x, y, W, H); g.fillStyle = '#fff'; g.fillText(`${a} ${t.toFixed(2)}`, x + 6, y + 16); g.strokeStyle = '#777'; g.strokeRect(x, y, W, H); g.fillStyle = '#0f0'; g.fillRect(x + W / 2 - 1, y + H / 2 - 1, 3, 3); }
    r += Math.ceil(N / 4); }
  return c.toDataURL('image/png');
}, { id, list, ACT, N, LEN, W, H, asp, side: !!process.env.SIDE });
writeFileSync(`tests/out/arms/swing_${id}.png`, Buffer.from(url.split(',')[1], 'base64'));
await b.close();
