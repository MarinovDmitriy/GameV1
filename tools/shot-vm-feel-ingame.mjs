// In-game weapon-feel check: each weapon held on R2 (virtual pad), mid-fire frames -> tests/out/vmfire-<id>-<n>.png
// Run: npm run build && NODE_PATH=$(npm root -g) node tools/shot-vm-feel-ingame.mjs [id ...]
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['sayo', 'sayonara', 'katana', 'waveblade', 'shotgun', 'smg', 'rifle', 'skullmg', 'flamer', 'victoria'];
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on('pageerror', (e) => errs.push(String(e.stack ?? e)));
await p.addInitScript(() => {
  const pad = { id: 'Virtual DualSense', index: 0, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })) };
  window.__btn = (i, v) => { pad.buttons[i].pressed = v; pad.buttons[i].value = v ? 1 : 0; };
  navigator.getGamepads = () => [pad, null, null, null];
});
await p.goto('file://' + resolve('docs/index.html'));
await p.waitForFunction(() => window.__SAYO);
await p.evaluate(() => { window.__btn(0, true); }); await p.waitForTimeout(200); await p.evaluate(() => window.__btn(0, false)); await p.waitForTimeout(400);
await p.evaluate(() => { const G = window.__SAYO; G.startRun(); G.setGod(true); G.run.hp = 1e6; G.director.credits = -1e12; });
for (const id of ids) {
  await p.evaluate((id) => {
    const G = window.__SAYO, P = G.player, slot = { sayo: 1, sayonara: 1, katana: 2, waveblade: 2 }[id] ?? 3;
    G.mobs.reset(); P.x = 0; P.z = 40; P.y = 0; P.yaw = 0; P.pitch = -0.05; G.run.loadout[slot] = id; G.run.slot = slot;
  }, id);
  await p.waitForTimeout(900);
  await p.screenshot({ path: `tests/out/vmfire-${id}-0rest.png` });
  await p.evaluate(() => window.__btn(7, true));
  for (let n = 1; n <= 3; n++) { await p.waitForTimeout(n === 1 ? 40 : 110); await p.screenshot({ path: `tests/out/vmfire-${id}-${n}.png` }); }
  await p.waitForTimeout(700); await p.screenshot({ path: `tests/out/vmfire-${id}-4hold.png` });
  await p.evaluate(() => window.__btn(7, false));
  const calls = await p.evaluate(() => window.__SAYO.renderer.info.render.calls);
  console.log(id, 'frame calls', calls);
}
console.log('errors', errs); await b.close();
