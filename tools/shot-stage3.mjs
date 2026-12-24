// Stage 3 visual check: Sandevistan overlay + elite bar, flamethrower, vampiric wave, Wave Blade.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on('pageerror', (e) => errs.push(String(e.stack ?? e)));
await p.addInitScript(() => {
  const pad = { id: 'Virtual DualSense', index: 0, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })) };
  window.__pad = pad; window.__btn = (i, v) => { pad.buttons[i].pressed = v; pad.buttons[i].value = v ? 1 : 0; };
  navigator.getGamepads = () => [pad, null, null, null];
});
await p.goto('file://' + resolve('docs/index.html'));
await p.waitForFunction(() => window.__SAYO);
await p.evaluate(() => { window.__btn(0, true); }); await p.waitForTimeout(200); await p.evaluate(() => window.__btn(0, false)); await p.waitForTimeout(400);
await p.evaluate(() => { const G = window.__SAYO; G.startRun(); G.run.hp = 1e6; G.director.credits = -1e12; });
const setup = (weapon, lineup) => p.evaluate(([weapon, lineup]) => {
  const G = window.__SAYO, P = G.player; G.mobs.reset(); G.run.hp = 1e6;
  P.x = 0; P.z = 40; P.y = 0; P.yaw = 0; P.pitch = -0.04;
  if (weapon) { const s = G.WEAPONS[weapon].slot; G.run.loadout[s] = weapon; G.run.slot = s; }
  for (const [t, x, z, elite] of lineup) { const m = G.spawnMob(t, x, z, elite ? { elite: 1, hpMul: 4, dmgMul: 2, costMul: 6 } : {}); m.state = 'move'; m.spawnT = 0; if (elite) { m.affix = elite; m.eliteColor = { ashen: '#ff5a1f', stormbound: '#57b8ff', rimebound: '#bff4ff' }[elite]; m.shield = m.shieldMax = elite === 'stormbound' ? m.maxHp * 0.5 : 0; } }
}, [weapon, lineup]);
// 1) Sandevistan + elites
await setup(null, [['juggernaut', 0, 26, 'stormbound'], ['ghoul', -5, 28, 'ashen'], ['ghoul', 5, 27, 'rimebound'], ['acolyte', 3, 22]]);
await p.evaluate(() => { window.__btn(4, true); window.__btn(5, true); }); await p.waitForTimeout(300); await p.evaluate(() => { window.__btn(4, false); window.__btn(5, false); });
await p.waitForTimeout(1500); await p.screenshot({ path: 'tests/out/s3-sande.png' });
const live = await p.evaluate(() => window.__SAYO.skills.sandeT > 0 && window.__SAYO.loop.worldScale);
// 2) flamethrower
await setup('flamer', [['ghoul', -2, 33], ['ghoul', 2, 34], ['juggernaut', 0, 31]]);
await p.evaluate(() => window.__SAYO.combat && (window.__SAYO.combat.swap = 0));
await p.waitForTimeout(300);
await p.evaluate(() => window.__btn(7, true)); await p.waitForTimeout(900); await p.screenshot({ path: 'tests/out/s3-flamer.png' }); await p.evaluate(() => window.__btn(7, false));
// 3) vampiric wave
await setup(null, Array.from({ length: 10 }, (_, i) => ['ghoul', Math.sin(i) * 9, 40 + Math.cos(i) * 9]));
await p.waitForTimeout(400);
await p.evaluate(() => { window.__SAYO.player.pitch = -0.45; window.__btn(5, true); }); await p.waitForTimeout(250); await p.evaluate(() => window.__btn(5, false));
await p.waitForTimeout(150); await p.screenshot({ path: 'tests/out/s3-wave.png' });
// 4) Victoria
await setup('victoria', [['juggernaut', 0, 25], ['ghoul', -3, 28]]);
await p.waitForTimeout(400); await p.evaluate(() => window.__btn(7, true)); await p.waitForTimeout(700); await p.screenshot({ path: 'tests/out/s3-victoria.png' }); await p.evaluate(() => window.__btn(7, false));
console.log('sande live/worldScale', live, 'errors', errs);
await b.close();
