// Menu screenshots: title (before/after press), difficulty, settings, pause -> tests/out/menu/*.png
// Run: NODE_PATH=$(npm root -g) node tools/shot-menu.mjs
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = resolve('tests/out/menu'); mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const W = +(process.env.W ?? 1280), H = +(process.env.H ?? 720);
const p = await b.newPage({ viewport: { width: W, height: H } });
p.on('pageerror', (e) => console.log('ERR', String(e)));
await p.goto('file://' + resolve('docs/index.html')); await p.waitForFunction(() => window.__SAYO?.fsm, null, { timeout: 60000 }); await p.waitForTimeout(2500);
await p.screenshot({ path: `${out}/title0.png` });
for (let i = 0; i < 10; i++) { await p.mouse.click(W / 2, H * 0.85); await p.waitForTimeout(400); if (await p.evaluate(() => document.querySelectorAll('#menu-title .item').length > 0 && !document.querySelector('#menu-title.press'))) break; }
await p.waitForTimeout(800); await p.screenshot({ path: `${out}/title1.png` });
await p.evaluate(() => window.__SAYO.menus.open('difficulty')); await p.waitForTimeout(600); await p.screenshot({ path: `${out}/difficulty.png` });
await p.evaluate(() => window.__SAYO.menus.open('credits')); await p.waitForTimeout(600); await p.screenshot({ path: `${out}/credits.png` });
await b.close();
