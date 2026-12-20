// Skinned-mob animation check: for each type, spawn one in front of the camera, film it walking in, attacking and
// dying; prints the baked clip strides (m/s at scale 1) and the locomotion playback rate it actually used.
//   NODE_PATH=$(npm root -g) node tools/shot-skinned.mjs [typeRegex]   → tests/out/skinned/<type>_<phase>.png
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = 'tests/out/skinned'; mkdirSync(OUT, { recursive: true });
const only = process.argv[2] ? new RegExp(process.argv[2]) : null;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 640, height: 400 } });
const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && /skinned/.test(m.text()))) errs.push(m.text()); });
await page.goto('file://' + resolve('docs/index.html')); await page.waitForFunction(() => window.__SAYO);
await page.evaluate(() => { const S = window.__SAYO; S.startRun('requiem'); S.setGod(true); });
await page.waitForFunction(() => { const T = window.__SAYO.skinned._types; return ['juggernaut', 'priest', 'flayed', 'wraith', 'ghoul', 'imp', 'shieldbearer', 'acolyte', 'boss_unlit', 'boss_penitent', 'boss_herald'].every((k) => T[k]); }, null, { timeout: 120000 });
const quiet = () => page.evaluate(() => { const S = window.__SAYO; S.director.credits = -1e9; S.director.hordeT = 1e9; S.run.pendingLevels = 0; S.cards?.hide?.(); if (S.fsm.state !== 'playing') S.fsm.go('playing'); });
const strides = await page.evaluate(() => {
  const out = {};
  for (const [k, T] of Object.entries(window.__SAYO.skinned._types)) {
    const c = T.cfg, f = c.height / c.bakeH * (c.girth ?? 1), mv = c.move;
    const one = (n) => { const cl = T.baked.clips[n]; return cl ? +(cl.stride * f).toFixed(2) : null; };
    out[k] = { run: [mv.run[0], one(mv.run[0]), mv.run[1]], sprint: [mv.sprint[0], one(mv.sprint[0]), mv.sprint[1]] };
  }
  return out;
});
console.log('STRIDES (clip, measured m/s, config m/s):'); for (const [k, v] of Object.entries(strides)) console.log(' ', k.padEnd(16), JSON.stringify(v));
if (process.env.STRIDES_ONLY) { await browser.close(); process.exit(0); }
const slip = {};
const types = ['ghoul', 'imp', 'juggernaut', 'flayed', 'bloater', 'champion', 'shieldbearer', 'warden', 'acolyte', 'priest', 'wraith'].filter((t) => !only || only.test(t));
for (const type of types) {
  await page.evaluate((type) => {
    const S = window.__SAYO;
    for (const m of S.mobs.list) if (m.active && !m.boss) S.mobs.release(m);
    S.player.x = 0; S.player.z = 0; S.player.yaw = 0; S.player.pitch = -0.08;
    const m = S.spawnMob(type, 3.5, -26, type === 'champion' ? { elite: null } : {});
    m.yaw = Math.PI; window.__m = m;
  }, type);
  await quiet(); await page.waitForTimeout(900);
  // foot slip in the world: planted feet should stand still while the body moves
  const rec = await page.evaluate(() => new Promise((res) => {
    const S = window.__SAYO, m = window.__m, out = [], t0 = performance.now();
    const tick = () => { const f = S.skinned.debugFeet(m); if (f && m.state === 'move') out.push({ t: performance.now() / 1000, f, spd: Math.hypot(m.vx, m.vz), x: m.x, z: m.z });
      if (performance.now() - t0 < 2500) requestAnimationFrame(tick); else res(out); };
    requestAnimationFrame(tick);
  }));
  // per frame pair: the lower foot is the planted one; median of its world speed vs median body speed
  const fs = [], bs = [], minY = (rec[0]?.f ?? []).map((_, k) => Math.min(...rec.map((r) => r.f[k][1])));
  for (let i = 0; i + 1 < rec.length; i++) {
    const a = rec[i], b = rec[i + 1], dt = b.t - a.t; if (dt <= 0.005 || dt > 0.2) continue;
    const lo = (k) => a.f[k][1] + b.f[k][1] - 2 * minY[k];   // height above that foot's own lowest point
    let j = 0; for (let k = 1; k < a.f.length; k++) if (lo(k) < lo(j)) j = k;
    fs.push(Math.hypot(b.f[j][0] - a.f[j][0], b.f[j][2] - a.f[j][2]) / dt); bs.push(Math.hypot(b.x - a.x, b.z - a.z) / dt);
  }
  const med = (v) => { const q = [...v].sort((x, y) => x - y); return q.length ? +q[Math.floor(q.length / 2)].toFixed(2) : null; };
  slip[type] = { footSlip: med(fs), bodySpd: med(bs), n: fs.length };
  for (let k = 0; k < 3; k++) { await quiet(); await page.waitForTimeout(450); await page.screenshot({ path: `${OUT}/${type}_walk${k}.png` }); }
  const rate = await page.evaluate(() => { const S = window.__SAYO, m = window.__m; return { spd: +Math.hypot(m.vx, m.vz).toFixed(2), state: m.state }; });
  // let it reach the player and swing (god mode)
  let shots = 0;
  for (let k = 0; k < 60 && shots < 4; k++) {
    await quiet(); await page.waitForTimeout(100);
    const st = await page.evaluate(() => window.__m.state);
    if (st === 'windup' || st === 'recover') {
      // step the camera back (the swing keeps playing) so the whole body is in frame
      if (shots === 0) await page.evaluate(() => { const S = window.__SAYO, m = window.__m; const dx = S.player.x - m.x, dz = S.player.z - m.z, L = Math.hypot(dx, dz) || 1;
        S.player.x = m.x + dx / L * 6.5; S.player.z = m.z + dz / L * 6.5; S.player.yaw = Math.atan2(dx / L, dz / L); });
      await page.screenshot({ path: `${OUT}/${type}_atk${shots}.png` }); shots++; await page.waitForTimeout(120);
    }
  }
  await page.evaluate(() => { const S = window.__SAYO, m = window.__m; S.player.x = m.x - 0.0; S.player.z = m.z + 7; S.player.yaw = 0; window.__m.cd = 99; });
  await page.waitForTimeout(200);
  await page.evaluate(() => { const S = window.__SAYO; S.damage(window.__m.i, 1e7); });
  for (let k = 0; k < 4; k++) { await page.waitForTimeout(k === 0 ? 120 : 420); await page.screenshot({ path: `${OUT}/${type}_die${k}.png` }); }
  console.log(type, JSON.stringify(rate), 'atkShots', shots, 'SLIP', JSON.stringify(slip[type]));
}
console.log(errs.length ? 'ERRORS ' + errs.slice(0, 8).join(' | ') : 'no page errors');
await browser.close();
