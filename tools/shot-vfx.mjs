// VFX check: ground burst (old rings), blood on hits, blood-eye allies -> tests/out/vfx/*.png
// Run: NODE_PATH=$(npm root -g) node tools/shot-vfx.mjs
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = resolve('tests/out/vfx'); mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('file://' + resolve('docs/index.html'));
await p.waitForFunction(() => window.__SAYO && window.__VM);
await p.evaluate(() => { const G = window.__SAYO; G.startRun(); G.run.hp = 1e6; G.setGod?.(true); G.director.credits = -1e12; const P = G.player; P.x = 0; P.z = 40; P.yaw = 0; P.pitch = -0.25; });
await p.waitForTimeout(1500);
// slow the fx clock 6x so SwiftShader's slow frames do not skip the short-lived bursts
await p.evaluate(() => { const f = window.__SAYO.fx, u = f.update.bind(f); f.update = (dt) => u(dt * (window.__fxk ?? 1)); });
const slow = (k) => p.evaluate((k) => { window.__fxk = k; }, k);
const freeze = () => p.evaluate(() => { const G = window.__SAYO; G.loop.timeScale = 0; });
// 1) bursts: gold, crimson, cold
await slow(0.12);
for (const [n, c] of [['gold', 0xffd77a], ['red', 0xd01822], ['cold', 0x7fd8ff]]) {
  await p.evaluate(([c, L]) => { const G = window.__SAYO; G.fx.ring(0, G.player.y + 0.1, 33, 1, c, L, 4); }, [c, +(process.env.L ?? 0.45)]);
  await p.waitForTimeout(250); await p.screenshot({ path: `${out}/burst_${n}.png` });
  await p.waitForTimeout(900);
}
// 2) blood on hits
await slow(1);
await p.evaluate(() => { const G = window.__SAYO; for (let i = 0; i < 3; i++) G.spawnMob('ghoul', -2 + i * 2, 34, { }); });
await p.waitForTimeout(400);
for (let k = 0; k < 4; k++) { await p.evaluate(() => { const G = window.__SAYO; G.mobs.list.forEach((m, i) => m.active && G.damage(i, 20)); }); await p.waitForTimeout(90); }
await p.screenshot({ path: `${out}/blood_hits.png` });
await p.waitForTimeout(800); await p.screenshot({ path: `${out}/blood_floor.png` });
// 3) eyes
await p.evaluate(() => { const G = window.__SAYO; const P = G.player; for (let i = 0; i < 3; i++) G.ghosts.push({ x: P.x, y: P.y + 2, z: P.z, t: 15, cd: 5, a: i * 2 }); P.pitch = 0.2; });
await p.waitForTimeout(1200); await p.screenshot({ path: `${out}/eyes.png` });
await p.evaluate(() => { const G = window.__SAYO; const P = G.player; G.ghosts.forEach((g, i) => { g.a = -Math.PI / 2 + (i - 1) * 0.35; }); P.pitch = 0.3; });
await p.waitForTimeout(500); await p.screenshot({ path: `${out}/eyes2.png` });
console.log(errs.slice(0, 8).join('\n') || 'no errors');
await b.close();
