// Headless smoke test: loads dist/index.html, checks errors, state, rendering, fps. Saves screenshot.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'); // preinstalled globally
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
mkdirSync('tests/out', { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto('file://' + resolve('dist/index.html'));
await page.waitForFunction(() => window.__SAYO, null, { timeout: 15000 });
const s0 = await page.evaluate(() => window.__SAYO.fsm.state);
await page.keyboard.press('Space');
await page.waitForTimeout(2500);
const info = await page.evaluate(() => ({ state: window.__SAYO.fsm.state, t: window.__SAYO.t, fps: window.__SAYO.loop.fps, calls: window.__SAYO.renderer.info.render.calls }));
await page.screenshot({ path: 'tests/out/smoke.png' });
const lum = await page.evaluate(() => {
  const S = window.__SAYO; S.renderer.render(S.scene, S.camera);
  const c = S.renderer.domElement; const g = document.createElement('canvas'); g.width = 64; g.height = 36;
  const x = g.getContext('2d'); x.drawImage(c, 0, 0, 64, 36); const d = x.getImageData(0, 0, 64, 36).data;
  let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return s / (d.length / 4) / 3;
});
await browser.close();
const fail = [];
if (errors.length) fail.push('console errors: ' + errors.join(' | '));
if (s0 !== 'title') fail.push('initial state ' + s0);
if (info.state !== 'playing') fail.push('did not enter playing: ' + info.state);
if (!(info.t > 1)) fail.push('sim time not advancing: ' + info.t);
if (!(lum > 2)) fail.push('scene looks black, lum=' + lum);
console.log(JSON.stringify({ ...info, lum: +lum.toFixed(1), errors: errors.length }));
if (fail.length) { console.error('SMOKE FAIL\n' + fail.join('\n')); process.exit(1); }
console.log('SMOKE OK — screenshot tests/out/smoke.png');
