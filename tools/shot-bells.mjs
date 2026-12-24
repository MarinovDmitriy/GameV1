// Clean pictures for the books: every location without the HUD and its own Bell up close. NODE_PATH=$(npm root -g) node tools/shot-bells.mjs OUTDIR [from] [to]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = process.argv[2] ?? 'tests/out/bells', A = +(process.argv[3] ?? 0), Z = +(process.argv[4] ?? 7); mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 1200, height: 700 } }); p.on('pageerror', (e) => console.log('ERR', String(e).slice(0, 300)));
await p.goto('file://' + process.cwd() + '/docs/index.html'); await p.waitForFunction(() => window.__SAYO?.loop.fps > 0);
await p.evaluate(() => { const G = window.__SAYO; G.input.state.mode = 'gamepad'; G.startRun('requiem'); G.setGod(true); });
await p.waitForTimeout(2500);
await p.evaluate(() => { const c = [...document.querySelectorAll('canvas')].sort((a, b) => b.width - a.width)[0], st = document.createElement('style'); st.textContent = 'body *{visibility:hidden!important}canvas.keep{visibility:visible!important}'; document.head.append(st); c.classList.add('keep');
  const G = window.__SAYO; G.director.credits = -1e12; G.director.hordeT = 1e9; setInterval(() => { G.vm.scene.traverse((o) => { if (o.isMesh) o.layers.disableAll(); }); G.director.credits = -1e12; G.run.pendingLevels = 0; for (const m of G.mobs.list) if (m.active) G.mobs.release(m); if (window.__at) { const [x, y, z, yaw, pitch] = window.__at; G.player.x = x; G.player.z = z; if (y != null) G.player.y = y; G.player.vy = 0; G.player.yaw = yaw; G.player.pitch = pitch; } }, 8); });
for (let i = A; i <= Z; i++) {
  await p.evaluate((i) => { window.__at = null; const G = window.__SAYO; if (i !== 0 || G.arena.name !== G.LOCATIONS[0].name) G.gotoLoc(i); G.bell.t = -1e6; }, i); await p.waitForTimeout(1500);
  await p.evaluate(() => { const G = window.__SAYO; window.__at = [G.player.x, null, G.player.z, G.player.yaw, 0.12]; }); await p.waitForTimeout(700);
  await p.screenshot({ path: `${OUT}/map${i}.jpg`, quality: 92 });
  await p.evaluate(() => { const G = window.__SAYO, B = G.bell, s = G.arena.bellSpots[0], P = G.player; B.phase = 'ready'; B.t = 0; B.x = P.x - Math.sin(P.yaw) * 5.4; B.z = P.z - Math.cos(P.yaw) * 5.4; B.y = P.y; void s; window.__at = [P.x, null, P.z, P.yaw, 0.42]; }); await p.waitForTimeout(700);
  await p.screenshot({ path: `${OUT}/bell${i}.jpg`, quality: 92 });
  console.log(i, await p.evaluate(() => window.__SAYO.arena.name));
}
await b.close();
