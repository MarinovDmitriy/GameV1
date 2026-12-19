// Blade style check: 3-strike combo with the weapon finisher, lunge onto targets, guard. Screens in tests/out/melee/.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
mkdirSync('tests/out/melee', { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
await page.goto('file://' + resolve('docs/index.html')); await page.waitForFunction(() => window.__SAYO);
const out = {};
for (const wid of ['katana', 'waveblade', 'maul', 'reaper']) {
  await page.evaluate((wid) => { const S = window.__SAYO; S.startRun('requiem'); S.setGod(true); S.input.state.mode = 'kbm'; S.director.hordeT = 1e9; S.director.credits = -1e9;
    S.run.loadout[2] = wid; S.run.slot = 2; Object.assign(S.player, { x: 0, z: 12, yaw: 0, pitch: -0.05 });
    for (let i = 0; i < 14; i++) { const m = S.spawnMob('ghoul', -3 + (i % 5) * 1.5, 6 - Math.floor(i / 5) * 2.2); if (m) { m.state = 'move'; m.spawnT = 0; m.speed = 0; m.maxHp = m.hp = 1e6; } } }, wid);
  await page.waitForTimeout(500);
  const z0 = await page.evaluate(() => window.__SAYO.player.z), d0 = await page.evaluate(() => window.__SAYO.run.damageDealt);
  await page.evaluate(() => { const S = window.__SAYO; window.__seen = []; let last = -1; window.__poll = setInterval(() => { const c = S.combat.combo; if (c !== last) { window.__seen.push(c); last = c; } }, 5); });
  await page.mouse.down(); await page.waitForTimeout(1300); await page.screenshot({ path: `tests/out/melee/${wid}-combo.png` }); await page.waitForTimeout(1000); await page.mouse.up();
  const combos = await page.evaluate(() => { clearInterval(window.__poll); return window.__seen; });
  out[wid] = await page.evaluate(({ z0, d0 }) => { const S = window.__SAYO; return { moved: +(z0 - S.player.z).toFixed(1), dmg: Math.round(S.run.damageDealt - d0), guard: S.run.guardT > S.run.t - 1, move: +(S.player ? 0 : 0) }; }, { z0, d0 });
  out[wid].combos = combos;
}
out.errs = errs; console.log(JSON.stringify(out));
await browser.close();
