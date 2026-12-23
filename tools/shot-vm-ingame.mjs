// In-game viewmodel check: same scene, each weapon equipped, 1280x720 (VW / VH env: another size, e.g. 1560x720 = 19.5:9).
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['sayo', 'katana', 'victoria', 'sayonara'];
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: +(process.env.VW ?? 1280), height: +(process.env.VH ?? 720) } });
const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
await p.goto('file://' + resolve('docs/index.html'));
await p.waitForFunction(() => window.__SAYO);
if (process.env.NOHUD) await p.addStyleTag({ content: '#hud{display:none!important}' });
await p.evaluate(() => { const G = window.__SAYO; G.startRun(); G.run.hp = 1e6; G.director.credits = -1e12; const P = G.player; P.x = 0; P.z = 40; P.yaw = 0; P.pitch = -0.05; });
for (const id of ids) {
  await p.evaluate((id) => { const G = window.__SAYO, slot = G.WEAPONS?.[id]?.slot ?? 3; G.run.loadout[slot] = id; G.run.slot = slot; }, id);
  await p.waitForTimeout(+(process.env.WAIT ?? 1500));
  if (!process.env.INSPECT) { await p.evaluate(() => { const st = window.__VM.st; st.insT = -1; st.insW = 0; }); await p.waitForTimeout(700); }   // the resting hold, not the first-draw flourish
  await p.screenshot({ path: `tests/out/vm-ingame-${id}${process.env.SUF ?? ''}.png` });
}
console.log('errors', errs); await b.close();
