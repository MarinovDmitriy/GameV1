// Stage 4 visual check: every boss summoned through the real Bell flow (Trials), screenshot mid-fight, then a kill → rewards.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on('pageerror', (e) => errs.push(String(e.stack ?? e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('file://' + resolve('docs/index.html'));
await p.waitForFunction(() => window.__SAYO);
await p.keyboard.press('Enter'); await p.waitForTimeout(300);
await p.evaluate(() => { const G = window.__SAYO; G.startRun(); G.setGod(true); G.director.credits = -1e12; });
const only = process.argv[2] ? process.argv[2].split(',').map(Number) : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const report = [];
for (const i of only) {
  await p.evaluate((i) => { const G = window.__SAYO, P = G.player; G.mobs.reset(); P.x = 0; P.z = 34; P.y = 0; P.yaw = 0; P.pitch = 0.12; G.summonBoss(i); G.director.credits = -1e12; }, i);
  await p.waitForTimeout(1200);
  await p.evaluate(() => { const b = window.__SAYO.bell.boss; b.intro = 0; b.m.invuln = false; b.cd = 0; if (b.def.id === 'unlit') b.bag = ['teleportStrike', 'douse']; });
  await p.waitForTimeout(i === 8 ? 4000 : 1500);
  await p.evaluate(() => { const G = window.__SAYO, P = G.player, m = G.bell.boss?.m; if (m) { P.yaw = Math.atan2(-(m.x - P.x), -(m.z - P.z)); P.pitch = 0.08; } });
  await p.waitForTimeout(250);
  await p.screenshot({ path: `tests/out/s4-boss-${i}.png` });
  report.push(await p.evaluate(() => { const G = window.__SAYO, b = G.bell.boss; const i = G.renderer.info.render; return b ? `${b.def.id} move=${b.move} hp=${b.m.hp.toFixed(0)} pos=${b.m.x.toFixed(1)},${b.m.y.toFixed(1)},${b.m.z.toFixed(1)} haz=${Object.entries(G.hazards).map(([k, v]) => k[0] + v.length).join('')} calls=${i.calls} tris=${(i.triangles / 1000).toFixed(0)}k` : 'no boss'; }));
}
// kill flow: shoot the boss to death → banner → spin → boss card
await p.evaluate(() => { const G = window.__SAYO, m = G.bell.boss.m; m.hp = 1; });
await p.evaluate(() => { const G = window.__SAYO, m = G.bell.boss.m; G.combat; m.hp = 0; m.invuln = false; });
await p.evaluate(() => { const G = window.__SAYO, b = G.bell.boss; G.mobs.kill(b.m); });
await p.waitForTimeout(800); await p.screenshot({ path: 'tests/out/s4-absolved.png' });
await p.waitForTimeout(2600);
const st1 = await p.evaluate(() => window.__SAYO.fsm.state);
await p.screenshot({ path: 'tests/out/s4-spin.png' });
for (let k = 0; k < 12 && (await p.evaluate(() => window.__SAYO.fsm.state)) === 'spin'; k++) { await p.keyboard.press('Enter'); await p.waitForTimeout(700); }
const st2 = await p.evaluate(() => window.__SAYO.fsm.state);
await p.screenshot({ path: 'tests/out/s4-tribute.png' });
for (let k = 0; k < 6 && (await p.evaluate(() => window.__SAYO.fsm.state)) === 'levelup'; k++) { await p.keyboard.press('Enter'); await p.waitForTimeout(600); }
const st3 = await p.evaluate(() => [window.__SAYO.fsm.state, window.__SAYO.run.stage, window.__SAYO.bell.phase, window.__SAYO.rewards.length]);
console.log(report.join('\n'));
console.log('after kill:', st1, '→', st2, '→', JSON.stringify(st3));
console.log('errors:', errs.length ? errs.slice(0, 5).join('\n') : 'none');
await b.close();
