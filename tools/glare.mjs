// How much of the screen an effect burns out: every weapon beats the Penitent, the share of near-white pixels is compared with the calm picture.
// node tools/glare.mjs <outDir> ids…   → outDir/<id>_<n>.jpg and a table (worst frame, share of the screen brighter than 235 / 200)
import { createRequire } from 'node:module'; import { mkdirSync } from 'node:fs';
const { chromium } = createRequire('/usr/lib/')((process.env.NODE_PATH ?? '') + '/playwright');
const [out, ...ids] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.on('pageerror', (e) => console.log('ERR', String(e).slice(0, 200)));
await p.goto('file://' + process.cwd() + '/docs/index.html'); await p.waitForFunction(() => window.__SAYO?.loop.fps > 0, null, { timeout: 90000 });
await p.evaluate(() => { const S = window.__SAYO; S.startRun('requiem'); S.setGod(true); S.run.tested = S.run.peace = true; });
await p.waitForTimeout(1500); await p.evaluate(() => { window.__SAYO.input.state.mode = 'kbm'; }); await p.mouse.move(320, 180);
const luma = (buf) => p.evaluate(async (d) => { const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode(); const c = document.createElement('canvas'); c.width = 320; c.height = 180; const g = c.getContext('2d'); g.drawImage(i, 0, 0, 320, 180); const D = g.getImageData(0, 0, 320, 180).data; let a = 0, h = 0; for (let k = 0; k < D.length; k += 4) { const l = 0.2126 * D[k] + 0.7152 * D[k + 1] + 0.0722 * D[k + 2]; if (l > 235) a++; if (l > 200) h++; } return [a / 576, h / 576]; }, buf.toString('base64'));
for (const id of ids) {
  await p.evaluate((w) => { const S = window.__SAYO, W = S.WEAPONS[w], P = S.player; P.x = 0; P.z = 30; P.yaw = 0; P.pitch = -0.04; P.vx = P.vz = 0; S.run.slot = W.slot; S.run.loadout[W.slot] = w; S.vm.equip(w); S.trialDummy(W.kind === 'melee' ? 2.2 : 6); clearInterval(window.__t);
    window.__t = setInterval(() => { if (S.fsm.state === 'pause') S.fsm.go('playing'); P.x = 0; P.z = 30; P.yaw = 0; P.pitch = -0.04; }, 15); }, id);
  await p.waitForTimeout(700); const [a0, h0] = await luma(await p.screenshot()); let A = 0, H = 0, best = 0;
  await p.mouse.down();
  for (let k = 0; k < 9; k++) { await p.waitForTimeout(60); const s = await p.screenshot(), [a, h] = await luma(s); if (h - h0 >= H) { H = h - h0; best = s; } A = Math.max(A, a - a0); }
  await p.mouse.up(); if (best) (await import('node:fs')).writeFileSync(`${out}/${id}.png`, best);
  console.log(id.padEnd(12), `white +${A.toFixed(1)}%`, `bright +${H.toFixed(1)}%`);
}
await b.close();
