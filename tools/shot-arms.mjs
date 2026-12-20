// In-game viewmodel + arms shots: every gun at rest (1280x720) -> tests/out/arms/<id>.png (+ side view with VM_SIDE=1)
// Run: NODE_PATH=$(npm root -g) node tools/shot-arms.mjs [id ...]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = resolve('tests/out/arms'); mkdirSync(out, { recursive: true });
const ALL = ['sayo', 'sayonara', 'shotgun', 'smg', 'rifle', 'skullmg', 'flamer', 'victoria', 'crossbow', 'censer', 'runecannon', 'organ'];
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ALL;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); });
await p.goto('file://' + resolve('docs/index.html'));
await p.waitForFunction(() => window.__SAYO && window.__VM);
await p.evaluate(() => { const G = window.__SAYO; G.startRun(); G.run.hp = 1e6; G.setGod?.(true); G.director.credits = -1e12; const P = G.player; P.x = 0; P.z = 40; P.yaw = 0; P.pitch = -0.05; });
await p.waitForTimeout(1500);
for (const id of ids) {
  await p.evaluate((id) => { const G = window.__SAYO; G.mobs.list.length = 0; const slot = ['sayo', 'sayonara'].includes(id) ? 1 : 3; G.run.loadout[slot] = id; G.run.slot = slot; }, id);
  await p.waitForFunction((id) => window.__VM.cur && window.__VM.cur.group.name === 'vm-' + id, id, { timeout: 10000 });
  await p.evaluate(() => { const V = window.__VM; V.st.insT = -1; V.st.insW = 0; });
  await p.waitForTimeout(900);
  await p.screenshot({ path: `${out}/${id}.png` });
  if (process.env.FIRE) {
    for (let i = 0; i < 3; i++) { await p.evaluate(() => window.__VM.api.shot({ rate: 6 })); await p.waitForTimeout(120); }
    await p.evaluate(() => new Promise((r) => { const V = window.__VM; V.api.shot({ rate: 6 }); requestAnimationFrame(() => requestAnimationFrame(() => { window.__fz = V.api.update; V.api.update = () => {}; r(); })); }));
    await p.waitForTimeout(100);
    await p.screenshot({ path: `${out}/${id}_fire.png` });
    await p.evaluate(() => { window.__VM.api.update = window.__fz; });
  }
  if (process.env.VM_SIDE) {
    await p.evaluate(() => { const V = window.__VM, c = V.api.camera; window.__cp = c.position.clone(); c.position.set(0.9, -0.2, -0.45); c.lookAt(0.2, -0.35, -0.5); window.__fz = V.api.update; });
    await p.waitForTimeout(150);
    await p.screenshot({ path: `${out}/${id}_side.png` });
    await p.evaluate(() => { const c = window.__VM.api.camera; c.position.copy(window.__cp); c.rotation.set(0, 0, 0); });
  }
}
console.log(errs.slice(0, 8).join('\n'));
await b.close();
