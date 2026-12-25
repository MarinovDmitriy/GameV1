// NODE_PATH=$(npm root -g) node tools/frame-time.mjs <folder that holds docs/> <label> <blade id>
// Compare builds by the fastest quarter of their frames, runs ~11 s apart: this cloud machine halves its CPU after ~13 s of full load.
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 640, height: 360 } }); await p.addInitScript(() => localStorage.setItem('lastbell.settings.v1', JSON.stringify({ gfx: { preset: 'phone' } })));
await p.goto('file://' + process.argv[2] + '/docs/index.html'); await p.waitForFunction(() => window.__SAYO?.loop.fps > 0, null, { timeout: 60000 }); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
const r = await p.evaluate((w) => new Promise((ok) => { const S = window.__SAYO; S.startRun('requiem'); S.setGod(true); S.director.credits=-1e12; S.equipWeapon(2,w); S.run.slot=2; const t0 = performance.now(); let l = t0, L = []; const f = () => { const t = performance.now(); if (t - t0 > 4500) L.push(t - l); l = t; if (t - t0 > 14000) { L.sort((a, b) => a - b); ok(`${L.length} frames, fastest quarter ${(L.slice(0, Math.ceil(L.length / 4)).reduce((a, b) => a + b, 0) / Math.ceil(L.length / 4)).toFixed(0)} ms, median ${L[L.length >> 1].toFixed(0)}`); } else requestAnimationFrame(f); }; requestAnimationFrame(f); }), process.argv[4]);
console.log(process.argv[3], r); process.exit(0);
