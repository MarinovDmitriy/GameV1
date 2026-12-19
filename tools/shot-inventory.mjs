// Inventory check: fake a mid-run build, open with the touchpad, navigate, equip, close.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
await page.addInitScript(() => {
  const pad = { id: 'Virtual DualSense', index: 0, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })) };
  window.__pad = pad; window.__btn = (i, v) => { pad.buttons[i].pressed = v; pad.buttons[i].value = v ? 1 : 0; };
  navigator.getGamepads = () => [pad, null, null, null];
});
const press = async (i) => { await page.evaluate((i) => window.__btn(i, true), i); await page.waitForTimeout(120); await page.evaluate((i) => window.__btn(i, false), i); await page.waitForTimeout(160); };
await page.goto('file://' + resolve('docs/index.html')); await page.waitForFunction(() => window.__SAYO);
await page.evaluate(() => { const S = window.__SAYO; S.startRun('requiem'); S.setGod(true); const r = S.run;
  r.owned[3] = ['shotgun', 'rifle', 'victoria']; r.owned[1].push('sayonara'); r.owned[2].push('waveblade'); r.loadout[3] = 'victoria';
  const add = (id, rar, n) => { for (let i = 0; i < n; i++) { r.stacks[id] = (r.stacks[id] ?? 0) + 1; r.picks.push(id); (r.cardRar[id] ??= {})[rar] = (r.cardRar[id][rar] ?? 0) + 1; } };
  add('sin', 'white', 4); add('sin', 'blue', 1); add('litany', 'purple', 2); add('slot3', 'gold', 1); add('vitality', 'white', 3); add('unholy', 'gold', 1); add('halo', 'cursed', 1); add('eye', 'blue', 3);
  r.stats.dmgPct = 0.18; r.stats.fireRate = 0.24; r.stats.slotDmg3 = 0.3; r.stats.flatHp = 30; r.stats.eliteNoCd = 8; r.stats.critChance = 0.18; });
await page.waitForTimeout(400);
await press(17);
const open = await page.evaluate(() => document.getElementById('inv').classList.contains('on'));
const t0 = await page.evaluate(() => window.__SAYO.t); await page.waitForTimeout(500);
const frozen = await page.evaluate((t) => window.__SAYO.t === t, t0);
await press(14); // left → slot II
await press(14); // slot I
await press(13); // down → second revolver (sayo, lower tier)
await page.screenshot({ path: 'tests/out/inventory.png' });
await press(0);  // equip
const eq = await page.evaluate(() => [window.__SAYO.run.loadout[1], window.__SAYO.run.slot]);
await press(13); await press(13); await press(15);
await page.screenshot({ path: 'tests/out/inventory-cards.png' });
await press(17);
const closed = await page.evaluate(() => !document.getElementById('inv').classList.contains('on') && window.__SAYO.fsm.state === 'playing');
console.log(JSON.stringify({ open, frozen, eq, closed, errs }));
await browser.close();
