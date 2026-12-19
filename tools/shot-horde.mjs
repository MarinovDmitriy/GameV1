// Horde + combo check: force a horde, then mow it down; screenshots in tests/out/horde/.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
mkdirSync('tests/out/horde', { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
await page.goto('file://' + resolve('docs/index.html')); await page.waitForFunction(() => window.__SAYO);
await page.evaluate(() => { const S = window.__SAYO; S.startRun('requiem'); S.setGod(true); S.player.x = 0; S.player.z = 0; });
await page.waitForTimeout(500);
const before = await page.evaluate(() => window.__SAYO.mobs.alive);
await page.evaluate(() => { window.__SAYO.director.hordeT = 0; });
await page.waitForTimeout(700);
const after = await page.evaluate(() => ({ alive: window.__SAYO.mobs.alive, banner: document.body.innerText.includes('THE HORDE') }));
await page.waitForTimeout(2500); await page.screenshot({ path: 'tests/out/horde/horde.png' });
// mow down: kill alive mobs one by one fast
for (let k = 0; k < 40; k++) { await page.evaluate(() => { const S = window.__SAYO; const m = S.mobs.list.find((o) => o.active && o.state !== 'dead' && o.state !== 'spawn'); if (m) S.damage(m.i, 1e7); S.run.pendingLevels = 0; S.cards.hide(); if (S.fsm.state !== 'playing') S.fsm.go('playing'); }); await page.waitForTimeout(60); }
await page.screenshot({ path: 'tests/out/horde/combo.png' });
const combo = await page.evaluate(() => ({ best: window.__SAYO.run.bestCombo, text: document.body.innerText.match(/×\d+\s*\n?\s*[A-Z]+/)?.[0] }));
console.log(JSON.stringify({ before, after, combo, errs }));
await browser.close();
