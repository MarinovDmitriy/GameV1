// Saved vigil, profile and viewmodel sliders on the real build: play → reload the page → continue where you were.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright'); mkdirSync('tests/out', { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } }), errs = [], fail = [];
p.on('pageerror', (e) => errs.push(String(e))); p.on('dialog', (d) => d.accept('Dmitry <b>'));
const G = (f, a) => p.evaluate(f, a), wait = (ms) => p.waitForTimeout(ms), ok = (c, n, i = '') => { console.log(`  ${c ? '✓' : '✗'} ${n} ${c ? '' : i}`); if (!c) fail.push(n); };
const until = (f, a, t = 30000) => p.waitForFunction(f, a, { timeout: t }).then(() => true, () => false);
const boot = async () => { await p.waitForFunction(() => window.__SAYO?.loop.fps > 0, null, { timeout: 90000 }); await G(() => { const R = window.__SAYO.renderer; window.__draw = R.render; R.render = () => {}; }); await enter(); await wait(500); };
// held like a finger does: an instant tap falls between two frames of the software renderer
const esc = async () => { await p.keyboard.down('Escape'); await wait(350); await p.keyboard.up('Escape'); await wait(350); };
const enter = async () => { await p.keyboard.down('Enter'); await wait(350); await p.keyboard.up('Enter'); await wait(350); };
const item = (menu, re) => G(([m, r]) => { const e = [...document.querySelectorAll(`#menu-${m} .item`)].find((x) => new RegExp(r).test(x.textContent)); e?.click(); return !!e; }, [menu, re]);
const shot = async (n) => { await G(() => { const R = window.__SAYO.renderer, g = R.getContext(), px = new Uint8Array(4); R.render = (...q) => { window.__draw.apply(R, q); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); }; }); await wait(1500);   // wait for every frame: unsynced, the page queues dozens of them and the software GPU chews on them for half a minute
  await p.screenshot({ path: `tests/out/${n}.png` }); await G(() => { window.__SAYO.renderer.render = () => {}; }); };
const snap = () => G(() => { const S = window.__SAYO, r = S.run; return { loc: r.loc, seed: S.locSeed, lvl: r.level, stage: r.stage, t: Math.floor(r.t), picks: r.picks, stats: r.stats, owned: r.owned, load: r.loadout, relic: r.relic, kills: r.kills, vow: r.vow, x: Math.round(S.player.x), z: Math.round(S.player.z), chests: S.reliq?.list.length }; });

await p.goto('file://' + resolve('docs/index.html')); await boot();
ok(!(await G(() => /Continue/.test(document.getElementById('menu-title').textContent))), 'a new player sees no Continue');
await G(() => { const S = window.__SAYO; S.startRun('damnation'); S.setGod(true); });
await G(() => { const S = window.__SAYO; S.gotoLoc(3, 77); S.director.credits = -1e12; S.takeCard({ id: 'sin', rarity: 'blue', value: 0.2, name: 'Sin', card: {} }); const r = S.run; r.owned[1].push('rail'); r.relic = 'opus'; S.equipWeapon(1, 'rail'); r.stage = 2; r.level = 9; r.kills = 321; r.t = 700; S.player.x = 10; S.player.z = 30; });
await wait(300); await until(() => !window.__SAYO.holding); await wait(800); await G(() => window.__SAYO.saveRun()); const A = await snap();
await p.reload(); await boot();
const label = await G(() => document.querySelector('#menu-title .item').textContent); ok(/Continue.*Damnation.*Frozen Cloister.*Lv 9.*11:4/.test(label), 'title offers the saved vigil', label);
await shot('20-title-continue');
await item('title', 'Continue'); ok(await until(() => window.__SAYO.fsm.state === 'playing' && !window.__SAYO.holding), 'Continue starts playing');
const B = await snap(); for (const k of ['loc', 'seed', 'lvl', 'stage', 'picks', 'stats', 'owned', 'load', 'relic', 'kills', 'vow']) ok(JSON.stringify(A[k]) === JSON.stringify(B[k]), `restored: ${k}`, JSON.stringify([A[k], B[k]]));
ok(Math.abs(A.x - B.x) < 3 && Math.abs(A.z - B.z) < 3 && B.t >= A.t && B.t < A.t + 5, 'restored: place and clock', JSON.stringify([A, B]));

// a boss fight is never saved: quitting returns to before it
await G(() => { window.__SAYO.saveRun(); window.__SAYO.summonBoss(0); }); await wait(600); const before = await G(() => localStorage.getItem('lastbell.save.v1')); await G(() => window.__SAYO.saveRun());
ok(before === await G(() => localStorage.getItem('lastbell.save.v1')), 'the save stays from before the Bell');
await esc(); await until(() => window.__SAYO.fsm.state === 'pause', null, 5000); ok(await item('pause', 'Save & Quit.*before the Bell'), 'pause offers Save & Quit'); await wait(400);
ok(await G(() => window.__SAYO.fsm.state === 'title' && JSON.parse(localStorage.getItem('lastbell.history.v1') || '[]').length === 0), 'back on the title, nothing written to the history yet');
await enter(); await wait(500); await item('title', 'Continue'); await until(() => window.__SAYO.fsm.state === 'playing' && !window.__SAYO.holding); ok(!(await G(() => window.__SAYO.bell.boss)), 'the boss is not there after Continue');

// viewmodel: sliders move the view camera, persist, and never the weapon itself
await esc(); await until(() => window.__SAYO.fsm.state === 'pause', null, 5000); await item('pause', 'Settings'); await wait(300); await item('settings', 'Weapon'); await wait(700);
await shot('21-viewmodel');
const bar = await p.locator('#menu-viewmodel .item', { hasText: 'Left' }).locator('.sl').boundingBox();
await p.mouse.move(bar.x + bar.width / 2, bar.y + 10); await p.mouse.down(); await p.mouse.move(bar.x + bar.width * 0.9, bar.y + 10, { steps: 4 }); await p.mouse.up();
const vm = await G(() => ({ s: JSON.parse(localStorage.getItem('lastbell.settings.v1')).vm, cam: window.__SAYO.vm.camera.position.toArray(), kind: window.__SAYO.vm.kind }));
ok(Math.abs(vm.s[vm.kind].x - 8) < 0.6 && Math.abs(vm.cam[0] + vm.s[vm.kind].x / 100) < 1e-6, 'dragging a slider moves and stores the framing', JSON.stringify(vm));
// pairs: a set of their own. The offset of the single weapons does not touch them, and their own slider keeps them symmetrical
await G(() => { const S = window.__SAYO; S.run.loadout[1] = 'sayonara'; S.run.slot = 1; }); await esc(); await wait(300); await item('settings', 'Weapon'); await wait(900);
const pair = () => G(() => { const v = window.__VM.cur; return { kind: window.__SAYO.vm.kind, cam: window.__SAYO.vm.camera.position.x, x: v.hands.map((h) => h.position.x), vm: JSON.parse(localStorage.getItem('lastbell.settings.v1')).vm, t: document.getElementById('menu-viewmodel').innerText }; });
const p0 = await pair(); ok(p0.kind === 'dual' && Math.abs(p0.cam) < 1e-9 && Math.abs(p0.x[0] + p0.x[1]) < 0.02 && /PAIRS/i.test(p0.t) && /Apart/i.test(p0.t), 'a pair ignores the offset of the single weapons', JSON.stringify(p0)); await shot('21-viewmodel-pair');
const pb = await p.locator('#menu-viewmodel .item', { hasText: 'Apart' }).locator('.sl').boundingBox(); await p.mouse.move(pb.x + pb.width / 2, pb.y + 10); await p.mouse.down(); await p.mouse.move(pb.x + pb.width * 0.8, pb.y + 10, { steps: 4 }); await p.mouse.up(); await wait(200);
const p1 = await pair(); ok(p1.vm.dual.x > 4 && p1.vm[vm.kind].x === vm.s[vm.kind].x && Math.abs(p1.x[0] + p1.x[1]) < 0.02 && Math.abs(p1.x[0]) > Math.abs(p0.x[0]) + 0.03, 'its own slider moves both hands apart and leaves the other sets alone', JSON.stringify(p1));
await esc(); await esc(); await esc(); ok(await G(() => window.__SAYO.fsm.state === 'playing' && !window.__SAYO.holding), 'Esc walks back out of the menus');

// frames between two steps: bodies are drawn in between and the mouse shows at once, the simulation keeps its own numbers
const flow = await G(async () => { const t0 = performance.now(); let n = 0, last = t0; while (n < 5 && performance.now() - t0 < 30000) { await new Promise((r) => requestAnimationFrame(r)); const t = performance.now(); n = t - last < 150 ? n + 1 : 0; last = t; } return [n, Math.round(performance.now() - t0)]; }); console.log('  flowing again after', flow.join(' frames, ms '));   // the screenshots above really drew: let the software GPU empty its queue first
const f = await G(async () => { const S = window.__SAYO, R = S.renderer, r0 = R.render, seen = []; S.player.vy = 0;
  R.render = (sc, c) => { if (sc === S.scene) seen.push([c.position.x, S.player.x, c.rotation.y]); };
  const t0 = performance.now(); while (performance.now() - t0 < 1200 || (seen.length < 6 && performance.now() - t0 < 25000)) { S.player.x += 0; await new Promise((r) => setTimeout(r, 30)); }
  R.render = r0; return { n: seen.length, ms: Math.round(performance.now() - t0), nan: seen.some((v) => v.some(Number.isNaN)), clean: Math.abs(S.player.yaw) < 1e4 }; });
console.log('  frames', JSON.stringify(f)); ok(f.n > 5 && !f.nan && f.clean, 'interpolated frames are sane', JSON.stringify(f));

// death ends the vigil; the profile remembers it
await G(() => { const S = window.__SAYO; if (S.fsm.state === 'pause') S.menus?.close?.(); S.gameOver ? S.gameOver() : (S.setGod(false), S.run.hp = 0); }); if (!(await until(() => window.__SAYO.fsm.state === 'gameover', null, 4000))) await G(() => { window.__SAYO.fsm.go('playing'); window.__SAYO.setGod(false); window.__SAYO.run.hp = 0; });
ok(await until(() => window.__SAYO.fsm.state === 'gameover', null, 8000) && !(await G(() => localStorage.getItem('lastbell.save.v1'))), 'death clears the save', await G(() => JSON.stringify([window.__SAYO.fsm.state, window.__SAYO.run.hp, document.querySelector('#ui .menu.on')?.id, (localStorage.getItem('lastbell.save.v1') || '').length])));
await item('gameover', 'Title'); await wait(400); await enter(); await wait(500); await item('title', 'Profile'); await wait(400); await item('profile', 'Change Name'); await wait(300);
const prof = await G(() => document.getElementById('menu-profile').innerText.toUpperCase()); ok(/DMITRY B/.test(prof) && !/<B>/.test(prof) && /LONGEST/.test(prof), 'profile shows the name and totals', prof.slice(0, 300));
await shot('22-profile');
await item('profile', 'Run History'); await wait(300); await esc(); await wait(400); ok(await G(() => document.getElementById('menu-profile').classList.contains('on')), 'history returns to the profile');
// starting over buries a saved vigil properly
await G(() => { const S = window.__SAYO; S.startRun('vigil'); S.setGod(true); S.run.t = 60; }); await wait(400); await G(() => { window.__SAYO.saveRun(); }); await p.reload(); await boot(); const n0 = await G(() => JSON.parse(localStorage.getItem('lastbell.history.v1')).length); await G(() => window.__SAYO.startRun('vigil'));
ok(await G(() => JSON.parse(localStorage.getItem('lastbell.history.v1')).length) === n0 + 1, 'a new vigil files the old one as abandoned');
ok(!errs.length, 'no page errors', errs.join(' | ')); await b.close();
if (fail.length) { console.error('SAVE FAIL\n - ' + fail.join('\n - ')); process.exit(1); } console.log('SAVE OK');
