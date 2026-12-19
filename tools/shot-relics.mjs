// Relics + shrines check: every relic fired into a crowd, every shrine used. Screenshots in tests/out/relics/.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
mkdirSync('tests/out/relics', { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
await page.goto('file://' + resolve('docs/index.html')); await page.waitForFunction(() => window.__SAYO);
await page.evaluate(() => { const S = window.__SAYO; S.startRun('requiem'); S.setGod(true); S.player.x = 0; S.player.z = 8; S.player.yaw = 0; });
const out = {};
const crowd = () => page.evaluate(() => { const S = window.__SAYO; for (let i = 0; i < 24; i++) { const m = S.spawnMob(i % 3 ? 'ghoul' : 'juggernaut', -6 + (i % 6) * 2.4, -4 - Math.floor(i / 6) * 2.4); if (m) { m.state = 'move'; m.spawnT = 0; } } });
for (const id of ['judgement', 'chalice', 'censer', 'tincture', 'missiles', 'singular', 'opus', 'blink']) {
  await page.evaluate(() => { const S = window.__SAYO; for (const m of S.mobs.list) if (m.active) S.mobs.kill(m); S.player.x = 0; S.player.z = 2; S.run.hp = 50; S.run.pendingLevels = 0; S.run.xp = 0; S.cards.hide(); S.fsm.go('playing'); });
  await crowd(); await page.waitForTimeout(300);
  const k0 = await page.evaluate(() => window.__SAYO.run.kills + window.__SAYO.run.damageDealt);
  await page.evaluate((id) => { const S = window.__SAYO; S.giveRelic(id); S.run.relicCd = 0; S.useRelic(); }, id);
  await page.evaluate(() => { const S = window.__SAYO; S.run.pendingLevels = 0; S.cards.hide(); S.fsm.go('playing'); }); await page.waitForTimeout(id === 'singular' ? 2000 : 900);
  await page.screenshot({ path: `tests/out/relics/${id}.png` });
  await page.waitForTimeout(id === 'singular' ? 2600 : 600);
  out[id] = await page.evaluate((k0) => { const S = window.__SAYO; return { dmg: Math.round(S.run.damageDealt + S.run.kills - k0), hp: Math.round(S.run.hp), cd: Math.round(S.run.relicCd), buff: { ...S.run.buff } }; }, k0);
}
// shrines
await page.evaluate(() => { const S = window.__SAYO; for (const m of S.mobs.list) if (m.active) S.mobs.kill(m); S.run.hp = 100;
  ['chance', 'combat', 'mountain', 'relic'].forEach((t, i) => S.spawnShrine(t, -12 + i * 8, -6)); S.player.x = 0; S.player.z = 6; S.player.yaw = 0; S.player.pitch = 0.1; });
await page.waitForTimeout(700); await page.screenshot({ path: 'tests/out/relics/shrines.png' });
out.shrines = await page.evaluate(() => { const S = window.__SAYO, r = {};
  for (const s of S.shrines.list) { const before = { cards: S.run.picks.length, hp: Math.round(S.run.hp), relic: S.run.relic, mobs: S.mobs.alive, mountain: S.bell.mountain ?? 0 };
    for (let k = 0; k < (s.type === 'chance' ? 6 : 1); k++) if (s.state === 'idle') S.useShrine(s);
    r[s.type] = { before, after: { cards: S.run.picks.length, hp: Math.round(S.run.hp), relic: S.run.relic, mobs: S.mobs.alive, mountain: S.bell.mountain ?? 0 }, state: s.state, holds: s.relic }; }
  return r; });
await page.evaluate(() => { const S = window.__SAYO; for (const m of S.mobs.list) if (m.active && m.elite) S.damage(m.i, 1e9); });
await page.waitForTimeout(800);
out.combatChest = await page.evaluate(() => window.__SAYO.reliq.list.length);
console.log(JSON.stringify(out, null, 0)); console.log('errors', errs);
await browser.close();
