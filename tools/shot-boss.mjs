// In-game boss check: summon each boss (BOSSES index) in front of the player and film it from a few angles.
//   NODE_PATH=$(npm root -g) node tools/shot-boss.mjs [index ...]   -> tests/out/boss/<id>_<n>.png
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = resolve('tests/out/boss'); mkdirSync(out, { recursive: true });
await 0;
const ids = process.argv.slice(2).length ? process.argv.slice(2).map(Number) : [4, 5, 6];
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 960, height: 540 } });
const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('file://' + resolve('docs/index.html'));
await p.waitForFunction(() => window.__SAYO && window.__VM);
await p.evaluate(([D, A]) => { window.__D = D; window.__A = A; }, [+(process.env.D ?? 0), +(process.env.A ?? 0)]);
for (const idx of ids) {
  await p.evaluate(() => { const G = window.__SAYO; G.startRun(); G.setGod(true); G.director.credits = -1e12; G.director.hordeT = 1e9; const P = G.player; P.x = 0; P.z = 30; P.yaw = 0; P.pitch = 0.05; });
  await p.waitForTimeout(1200);
  await p.evaluate((i) => window.__SAYO.summonBoss(i), idx);
  await p.waitForFunction(() => !!window.__SAYO.bell.boss, null, { timeout: 30000 }).catch(() => {});
  const id = await p.evaluate(() => window.__SAYO.bell.boss?.def?.id ?? window.__SAYO.bell.boss?.id ?? 'boss');
  for (let k = 0; k < 4; k++) {
    await p.waitForTimeout(k ? 1800 : 3500);
    await p.evaluate(() => { const G = window.__SAYO, B = G.bell.boss, m = B?.m ?? B?.master; if (!m) return; const P = G.player; G.cards?.hide?.(); if (G.fsm.state !== 'playing') G.fsm.go('playing'); const D = +(window.__D ?? 0); if (D) { const a = (window.__A ?? 0) + m.yaw; P.x = m.x + Math.sin(a) * D; P.z = m.z + Math.cos(a) * D; } const dx = m.x - P.x, dz = m.z - P.z; P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2((m.y + (m.height ?? 4) * 0.5) - (P.y + 1.65), Math.hypot(dx, dz)); });
    await p.waitForTimeout(150);
    await p.screenshot({ path: `${out}/${id}_${k}.png` });
  }
}
console.log(errs.slice(0, 8).join('\n') || 'no errors');
await b.close();
