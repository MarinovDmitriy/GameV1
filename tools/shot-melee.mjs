// Blade style check.
// A) animation strips through the real viewmodel layer with a fixed clock -> tests/out/melee2/<weapon>-<action>.png
//    (draw/idle, combo strikes, finisher, heavy, dash-strike, plunge; half-size frames, one strip per action)
// B) in-game: mashed 3-strike combo, held heavy, dash-strike, plunge on a dummy pack -> damage + combo trace (JSON)
// Run: NODE_PATH=$(npm root -g) node tools/shot-melee.mjs [ids...] [--no-game] [--no-strips]
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { resolve, dirname } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, 'tests/out/melee2');
mkdirSync(out, { recursive: true });
const { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2), flags = new Set(args.filter((a) => a.startsWith('--')));
const ids = args.filter((a) => !a.startsWith('--'));
const IDS = ids.length ? ids : ['katana', 'daggers', 'twinkatana', 'waveblade', 'maul', 'reaper', 'nocturne'];
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const result = {};

if (!flags.has('--no-strips')) {
  await build({ entryPoints: [resolve(root, 'tools/preview-melee.entry.js')], bundle: true, format: 'iife', outfile: resolve(out, 'bundle.js'), target: 'es2022', logLevel: 'warning',
    loader: { '.glb': 'base64', '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl' } });
  writeFileSync(resolve(out, 'index.html'), '<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;background:#000"><script src="bundle.js"></script></body></html>');
  const p = await browser.newPage({ viewport: { width: 480, height: 270 } });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e.stack ?? e)));
  await p.goto(pathToFileURL(resolve(out, 'index.html')).href);
  await p.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
  await p.waitForFunction((ids) => window.glbReady(ids), IDS, { timeout: 60000 }).catch(() => {});
  const st = await p.evaluate((ids) => window.runAll(ids), IDS);
  for (const s of st.strips) writeFileSync(resolve(out, `${s}.png`), Buffer.from((await p.evaluate((s) => window.strip(s), s)).split(',')[1], 'base64'));
  writeFileSync(resolve(out, 'showcase.png'), Buffer.from((await p.evaluate((ids) => window.showcase(ids), IDS)).split(',')[1], 'base64'));
  result.strips = { maxCalls: st.maxCalls, maxTris: st.maxTris, n: st.strips.length, errs };
  await p.close();
}

if (!flags.has('--no-game')) {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto('file://' + resolve(root, 'docs/index.html')); await page.waitForFunction(() => window.__SAYO);
  const game = {};
  for (const wid of IDS) {
    await page.evaluate((wid) => { const S = window.__SAYO; S.startRun('requiem'); S.setGod(true); S.input.state.mode = 'kbm'; S.director.hordeT = 1e9; S.director.credits = -1e9;
      S.run.loadout[2] = wid; S.run.slot = 2; Object.assign(S.player, { x: 0, z: 8.5, yaw: 0, pitch: -0.05 });
      for (let i = 0; i < 14; i++) { const m = S.spawnMob('ghoul', -3 + (i % 5) * 1.5, 6 - Math.floor(i / 5) * 2.2); if (m) { m.state = 'move'; m.spawnT = 0; m.speed = 0; m.maxHp = m.hp = 1e6; } }
      window.__seen = []; window.__modes = []; let last = -1;
      clearInterval(window.__poll); window.__poll = setInterval(() => { const c = S.combat.combo; if (c !== last) { window.__seen.push(c); last = c; } }, 5); }, wid);
    await page.waitForTimeout(400);
    const d0 = await page.evaluate(() => window.__SAYO.run.damageDealt);
    for (let i = 0; i < 4; i++) { await page.mouse.down(); await page.waitForTimeout(60); await page.mouse.up(); await page.waitForTimeout(380); }
    if (wid === IDS[0]) await page.screenshot({ path: resolve(out, `ingame-${wid}.png`) });
    const d1 = await page.evaluate(() => window.__SAYO.run.damageDealt);
    await page.mouse.down(); await page.waitForTimeout(1100); await page.mouse.up(); await page.waitForTimeout(300);   // heavy
    const d2 = await page.evaluate(() => window.__SAYO.run.damageDealt);
    game[wid] = await page.evaluate(({ d0, d1, d2 }) => { clearInterval(window.__poll); const S = window.__SAYO; return { comboDmg: Math.round(d1 - d0), heavyDmg: Math.round(d2 - d1), combos: window.__seen, guard: S.run.guardT > S.run.t - 2 }; }, { d0, d1, d2 });
  }
  game.errs = errs; result.game = game;
  await page.close();
}
console.log(JSON.stringify(result));
await browser.close();
