// Co-op partner avatar check (no network): fakes coop.remote. NODE_PATH=$(npm root -g) node tools/shot-partner.mjs
// -> tests/out/partner_<view>.png (front / side / back standing, run strip, fallen)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
mkdirSync(resolve('tests/out'), { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 700, height: 500 } });
const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('file://' + resolve('docs/index.html'));
await p.waitForFunction(() => window.__SAYO && window.__VM);
await p.evaluate(() => { const G = window.__SAYO; G.startRun(); G.setGod(true); G.director.credits = -1e12; G.director.hordeT = 1e9; window.__VM.group && (window.__VM.group.visible = false); });
await p.waitForTimeout(3000);
const pose = (o) => p.evaluate((o) => {
  const G = window.__SAYO, P = G.player; G.mobs.list.forEach((m) => { m.active = false; });
  P.x = 0; P.z = 30; P.yaw = 0; P.pitch = -0.22;
  G.coop.active = true; G.coop.remote = Object.assign(G.coop.remote ?? {}, { present: true, alive: true, x: 0, y: 0, z: 27.2, yaw: 0, pitch: 0, firing: false }, o);
}, o);
for (const [n, yaw] of [['front', 0], ['side', Math.PI / 2], ['back', Math.PI]]) { await pose({ yaw }); await p.waitForTimeout(700); await p.screenshot({ path: `tests/out/partner_${n}.png` }); }
// running across: move the target each frame
await pose({ yaw: Math.PI / 2, x: -0.8 });
for (let i = 0; i < 4; i++) {
  await p.evaluate((i) => { const r = window.__SAYO.coop.remote; r.x = -0.8 + i * 0.35; }, i); await p.waitForTimeout(160);
  await p.screenshot({ path: `tests/out/partner_run${i}.png` });
}
await pose({ alive: false }); await p.waitForTimeout(2500); await p.screenshot({ path: 'tests/out/partner_dead.png' });
console.log(errs.slice(0, 8).join('\n') || 'no errors');
await b.close();
