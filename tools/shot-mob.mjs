// Close-up of skinned mob types in game (props / materials check): NODE_PATH=$(npm root -g) node tools/shot-mob.mjs type [type ...]
// -> tests/out/mob/<type>_<view>.png ; views: front (mob faces you), side, back. Env D = distance (default 4).
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = resolve('tests/out/mob'); mkdirSync(out, { recursive: true });
const types = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 800, height: 500 } });
const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error' || /mob detail/.test(m.text())) errs.push(m.text()); });
await p.goto('file://' + resolve('docs/index.html'));
await p.waitForFunction(() => window.__SAYO && window.__VM);
await p.evaluate(() => { const G = window.__SAYO; G.startRun(); G.setGod(true); G.director.credits = -1e12; G.director.hordeT = 1e9; G.run.loadout[1] = null; });
await p.waitForFunction((ts) => ts.every((t) => window.__SAYO.skinned._types[t]), types, { timeout: 120000 });
const D = +(process.env.D ?? 4);
for (const t of types) {
  for (const [view, a] of [['front', 0], ['side', Math.PI / 2], ['back', Math.PI]]) {
    await p.evaluate(([t, a, D]) => {
      const G = window.__SAYO, P = G.player; G.mobs.list.forEach((m) => { if (m.active && !m.boss) m.active = false; });
      P.x = 0; P.z = 40; P.yaw = 0; P.pitch = -0.12;
      const m = G.spawnMob(t, 0, 40 - D, {}); m.state = 'move'; m.spawnT = 0; m.speed = 0; m.yaw = a; m.frozen = 1; window.__m = m;
    }, [t, a, D]);
    for (let i = 0; i < 6; i++) { await p.evaluate(([a, D]) => { const m = window.__m; m.x = 0; m.z = 40 - D; m.vx = m.vz = 0; m.yaw = a; m.state = 'move'; m.t = 0; m.cd = 9; }, [a, D]); await p.waitForTimeout(120); }
    await p.screenshot({ path: `${out}/${t}_${view}.png` });
  }
}
console.log(errs.slice(0, 8).join('\n') || 'no errors');
await b.close();
