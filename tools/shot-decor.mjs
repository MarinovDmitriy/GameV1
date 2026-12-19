import { createRequire } from 'node:module';
import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
await p.goto('file://' + resolve('docs/index.html'));
await p.waitForFunction(() => window.__SAYO);
await p.evaluate(() => { const G = window.__SAYO; G.startRun(); G.director.credits = -1e9; });
const shots = [['statue', 25, -51.5, 0, 0.12], ['dais', 1, 12, -0.74, -0.4]];
for (const [n, x, z, yaw, pitch] of shots) {
  await p.evaluate(([x, z, yaw, pitch]) => { const P = window.__SAYO.player; P.x = x; P.z = z; P.y = 0; P.yaw = yaw; P.pitch = pitch; P.vx = P.vz = 0; }, [x, z, yaw, pitch]);
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `tests/out/fix-${n}.png` });
}
console.log('errors', errs);
await b.close();
