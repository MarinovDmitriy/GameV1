// Portal check: boss #1 normal, boss #2 grand (HP x2) -> portal opens -> interact -> new location, run keeps going.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
mkdirSync('tests/out/portal', { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
await page.goto('file://' + resolve('docs/index.html')); await page.waitForFunction(() => window.__SAYO);
await page.evaluate(() => { const S = window.__SAYO; S.startRun('requiem'); S.setGod(true); S.input.state.mode = 'kbm'; });
const out = {};
const killBoss = () => page.evaluate(() => { const S = window.__SAYO, b = S.bell.boss; for (const e of [b.m, ...b.parts]) if (e.active) S.mobs.kill(e); });
const calm = () => page.evaluate(() => { const S = window.__SAYO; S.run.pendingLevels = 0; S.rewards.length = 0; S.cards.hide(); S.spinUi.hide(); S.fsm.go('playing'); });
for (let k = 0; k < 2; k++) {
  await page.evaluate(() => window.__SAYO.summonBoss(null)); await page.waitForTimeout(600);
  out['boss' + k] = await page.evaluate(() => { const b = window.__SAYO.bell.boss; return { name: b.def.name, grand: !!b.grand, hp: Math.round(b.m.maxHp), affix: b.m.affix ?? null }; });
  await killBoss(); await page.waitForTimeout(2600); await calm();
}
await page.waitForTimeout(2200);
out.portal = await page.evaluate(() => window.__SAYO.portal);
console.log(JSON.stringify(out)); if (!out.portal) { console.log(await page.evaluate(() => JSON.stringify({ bell: { ...window.__SAYO.bell, boss: !!window.__SAYO.bell.boss }, st: window.__SAYO.fsm.state }))); process.exit(1); }
await page.evaluate(() => { const S = window.__SAYO, p = S.portal; S.player.x = p.x; S.player.z = p.z + 8; S.player.yaw = 0; S.player.pitch = 0.05; });
await page.waitForTimeout(900); await page.screenshot({ path: 'tests/out/portal/portal.png' });
const stage = await page.evaluate(() => window.__SAYO.run.stage);
await page.evaluate(() => { const S = window.__SAYO, p = S.portal; S.player.x = p.x; S.player.z = p.z + 1.5; });
await page.waitForTimeout(300); out.prompt = await page.evaluate(() => document.body.innerText.match(/ENTER THE PORTAL[^\n]*/)?.[0] ?? null); await page.keyboard.down('KeyF'); await page.waitForTimeout(120); await page.keyboard.up('KeyF'); await page.waitForTimeout(1500);
out.after = await page.evaluate(() => { const S = window.__SAYO; return { name: S.arena.name, half: S.arena.world.half, loc: S.run.loc, visited: S.run.locsVisited, portal: S.portal, bossIndex: S.bell.bossIndex, here: S.bell.here, stage: S.run.stage, mobs: S.mobs.alive, x: Math.round(S.player.x), z: Math.round(S.player.z) }; });
out.stageKept = out.after.stage === stage;
await page.screenshot({ path: 'tests/out/portal/arrived.png' });
out.errs = errs;
console.log(JSON.stringify(out, null, 1));
await browser.close();
