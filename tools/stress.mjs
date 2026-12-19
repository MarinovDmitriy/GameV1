// Stress: 300 live mobs around the player. Reports draw calls, triangles and CPU cost of one sim step.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 640, height: 360 } });
const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
await p.goto('file://' + resolve('docs/index.html'));
await p.waitForFunction(() => window.__SAYO);
await p.evaluate(() => { const G = window.__SAYO; G.startRun(); G.run.hp = 1e9; G.director.credits = -1e12;
  for (let i = 0; i < 300; i++) { const a = i * 2.399, r = 10 + (i % 30); const t = ['ghoul', 'acolyte', 'juggernaut', 'warden'][i % 4]; const m = G.spawnMob(t, Math.sin(a) * r, Math.cos(a) * r); } });
await p.waitForTimeout(4000);
const r = await p.evaluate(() => { const G = window.__SAYO, i = G.renderer.info.render;
  const t0 = performance.now(); for (let k = 0; k < 60; k++) G.mobs.update(1 / 60, { player: G.player, world: G.arena.world, events: { onHitPlayer() {}, beam() {}, slam() {} }, damageMob() {}, telegraph() {} });
  return { alive: G.mobs.alive, calls: i.calls, tris: i.triangles, msPerStep: ((performance.now() - t0) / 60).toFixed(2), fps: G.loop.fps.toFixed(0) }; });
console.log(JSON.stringify(r), 'errors', errs);
await p.screenshot({ path: 'tests/out/stress.png' });
await b.close();
