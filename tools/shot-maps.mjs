// Visit every location in a live run (god mode): arrival screenshot with the legend on screen, then 8 s of play —
// checks mobs spawn on walkable ground, the player stays on the map, no page errors. NODE_PATH=$(npm root -g) node tools/shot-maps.mjs
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
mkdirSync('tests/out/maps', { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
await page.goto('file://' + resolve('docs/index.html')); await page.waitForFunction(() => window.__SAYO);
await page.evaluate(() => { const S = window.__SAYO; S.startRun('requiem'); S.setGod(true); S.input.state.mode = 'kbm'; });
await page.waitForTimeout(4000);
await page.screenshot({ path: 'tests/out/maps/0-start.png' });
const n = await page.evaluate(() => window.__SAYO.LOCATIONS.length);
let bad = 0;
for (let i = 1; i <= n; i++) {
  const li = i % n;
  await page.evaluate((li) => { const S = window.__SAYO; S.run.pendingLevels = 0; S.rewards.length = 0; S.gotoLoc(li); }, li);
  await page.waitForTimeout(4200);
  await page.screenshot({ path: `tests/out/maps/${li}-arrive.png` });
  await page.evaluate(() => { const S = window.__SAYO; S.grantXp(0); S.run.t += 300; });   // more pressure
  for (let k = 0; k < 4; k++) { await page.waitForTimeout(2000); await page.evaluate(() => { const S = window.__SAYO; S.run.pendingLevels = 0; S.cards.hide(); S.spinUi.hide(); if (S.fsm.state !== 'playing') S.fsm.go('playing'); }); }
  const r = await page.evaluate(() => { const S = window.__SAYO, h = S.arena.world.half; const ms = S.mobs.list.filter((m) => m.active);
    return { name: S.arena.name, mobs: ms.length, outside: ms.filter((m) => Math.abs(m.x) > h || Math.abs(m.z) > h).length, airborne: ms.filter((m) => m.y > 6 && m.type !== 'wraith').length, px: Math.round(S.player.x), pz: Math.round(S.player.z), py: +S.player.y.toFixed(2) }; });
  await page.screenshot({ path: `tests/out/maps/${li}-fight.png` });
  console.log(JSON.stringify(r)); if (r.outside || r.airborne) bad++;
}
console.log(errs.length ? 'ERRORS ' + errs.slice(0, 5).join(' | ') : 'no page errors');
await browser.close();
process.exit(errs.length || bad ? 1 : 0);
