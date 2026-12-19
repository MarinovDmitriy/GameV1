// Auto-play bot: plays the real build for N seconds (aimbot + R2, picks cards, keeps moving).
// Verifies the stage-2 loop end to end: spawns -> hits -> kills -> orbs -> XP -> level-up card -> back to play.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
mkdirSync('tests/out', { recursive: true });
const SECS = +(process.argv[2] ?? 60), GOD = process.argv.includes('--god');
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e.stack ?? e)));
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
await page.addInitScript(() => {
  const pad = { id: 'Virtual DualSense (STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard', timestamp: 0,
    axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, touched: false, value: 0 })) };
  window.__pad = pad;
  window.__btn = (i, v) => { pad.buttons[i].pressed = v; pad.buttons[i].value = v ? 1 : 0; };
  navigator.getGamepads = () => [pad, null, null, null];
});
await page.goto('file://' + resolve('docs/index.html'));
await page.waitForFunction(() => window.__SAYO, null, { timeout: 15000 });
const tap = async (i) => { await page.evaluate((i) => window.__btn(i, true), i); await page.waitForTimeout(120); await page.evaluate((i) => window.__btn(i, false), i); await page.waitForTimeout(400); };
await tap(0); await tap(0);
await page.evaluate(({ GOD }) => {
  const G = window.__SAYO; let t = 0, cross = 0;
  window.__bot = { levelups: 0, maxAlive: 0, deaths: 0, minFps: 999 };
  setInterval(() => {
    t++; const st = G.fsm.state, p = G.player, run = G.run;
    if (GOD && run.hp < 50) run.hp = 1e4;
    if (st === 'levelup') { window.__btn(7, false); cross ^= 1; window.__btn(0, !!cross); return; }
    window.__btn(0, false);
    if (st !== 'playing' || window.__bot.frozen) { if (window.__bot.frozen) { window.__btn(7, false); window.__pad.axes = [0, 0, 0, 0]; } return; }
    window.__bot.maxAlive = Math.max(window.__bot.maxAlive, G.mobs.alive);
    if (t > 50) window.__bot.minFps = Math.min(window.__bot.minFps, G.loop.fps);
    let best = null, bd = 1e9;
    for (const m of G.mobs.list) if (m.active && m.state !== 'dead' && m.state !== 'spawn') { const d = Math.hypot(m.x - p.x, m.z - p.z); if (d < bd) { bd = d; best = m; } }
    if (best) {
      const dx = best.x - p.x, dz = best.z - p.z, dy = best.y + best.height * 0.55 - (p.y + 1.65);
      p.yaw = Math.atan2(-dx, -dz); p.pitch = Math.atan2(dy, Math.hypot(dx, dz));
      window.__btn(7, true);
      if (bd < 7 && G.run.loadout[2]) { /* melee if close: cycle handled by game */ }
    } else window.__btn(7, false);
    // strafe in circles so we don't just stand there
    window.__pad.axes = [Math.sin(t / 25), Math.cos(t / 25) * 0.6, 0, 0];
    if (t % 70 === 0) window.__btn(0, true); else if (t % 70 === 3) window.__btn(0, false);   // jump now and then
    if (t % 90 === 20) window.__btn(5, true); else if (t % 90 === 24) window.__btn(5, false);  // R1: Vampiric Wave
    if (t % 600 === 300) { window.__btn(4, true); window.__btn(5, true); } else if (t % 600 === 305) { window.__btn(4, false); window.__btn(5, false); }  // L1+R1: Sandevistan
    if (t % 45 === 0) { window.__btn(3, true); } else if (t % 45 === 2) window.__btn(3, false);   // △ cycle slots now and then
  }, 33);
  G.events?.on?.('state', () => {});
}, { GOD });
const t0 = Date.now(); let lastLv = 1, shot = 0;
while (Date.now() - t0 < SECS * 1000) {
  await page.waitForTimeout(2000);
  const s = await page.evaluate(() => { const G = window.__SAYO, r = G.run; return { st: G.fsm.state, t: r.t.toFixed(0), lv: r.level, k: r.kills, hp: Math.round(r.hp), alive: G.mobs.alive, orbs: G.orbs.list.filter((o) => o.active).length, fps: G.loop.fps.toFixed(0), picks: r.picks.join(','), mlv: r.mobLevel.toFixed(2) }; });
  console.log(JSON.stringify(s));
  if (s.lv > lastLv && shot < 1) { lastLv = s.lv; }
  if (s.st === 'gameover') break;
}
const bot = await page.evaluate(() => window.__bot);
console.log('BOT', JSON.stringify(bot));
// skills + reliquary flow
const sk = await page.evaluate(() => ({ wave: window.__SAYO.skills.waveCd, sande: window.__SAYO.skills.sandeCd + window.__SAYO.skills.sandeT, elites: window.__SAYO.run.elites, slow: window.__SAYO.loop.worldScale }));
console.log('SKILLS', JSON.stringify(sk));
await page.evaluate(() => { const G = window.__SAYO; window.__bot.frozen = true; window.__btn(7, false); if (G.fsm.state === 'gameover') G.startRun(); G.run.hp = 1e5; G.spawnChest(G.player.x + 1, G.player.z); });
await page.waitForTimeout(800);
await page.evaluate(() => window.__btn(2, true)); await page.waitForTimeout(150); await page.evaluate(() => window.__btn(2, false));
await page.waitForTimeout(1200);
const sp1 = await page.evaluate(() => window.__SAYO.fsm.state);
await page.screenshot({ path: 'tests/out/play-spin.png' });
await page.waitForTimeout(2500);
await page.evaluate(() => window.__btn(0, true)); await page.waitForTimeout(150); await page.evaluate(() => window.__btn(0, false));
await page.waitForTimeout(600);
const sp2 = await page.evaluate(() => ({ st: window.__SAYO.fsm.state, loadout: window.__SAYO.run.loadout, picks: window.__SAYO.run.picks.length, chests: window.__SAYO.run.chests }));
console.log('SPIN', sp1, JSON.stringify(sp2));
await page.evaluate(() => { window.__bot.frozen = false; });
// screenshots: lineup of mobs ~12-20 m ahead (world frozen), then the level-up card screen
await page.setViewportSize({ width: 1280, height: 720 });
await page.evaluate(() => { const G = window.__SAYO; if (G.fsm.state === 'gameover') G.startRun(); });
await page.waitForTimeout(800);
await page.evaluate(() => {
  const G = window.__SAYO, p = G.player; G.run.hp = 1e5; G.mobs.reset();
  p.x = 0; p.z = 40; p.yaw = 0; p.pitch = -0.05;   // looking toward -z
  const lineup = [['ghoul', -6, 27], ['acolyte', -2.5, 25], ['juggernaut', 2.5, 25], ['ghoul', 6, 28], ['acolyte', 0, 18], ['ghoul', -4, 12], ['juggernaut', 8, 14]];
  for (const [t, x, z] of lineup) { const m = G.spawnMob(t, x, z); m.state = 'move'; m.spawnT = 0; m.yaw = 0; }
  G.loop.worldScale = 0.0001; window.__bot.frozen = true;
});
await page.waitForTimeout(2500);
await page.screenshot({ path: 'tests/out/play-mobs.png' });
await page.evaluate(() => { const G = window.__SAYO; G.loop.worldScale = 1; G.grantXp(5000); });
await page.waitForTimeout(2500);
const st = await page.evaluate(() => window.__SAYO.fsm.state);
console.log('STATE after grantXp', st);
await page.screenshot({ path: 'tests/out/play-levelup.png' });
console.log('ERRORS', errors.filter((e) => !/GPU stall/.test(e)).length, errors.filter((e) => !/GPU stall/.test(e)).slice(0, 8).join('\n'));
await browser.close();
