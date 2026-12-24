// Headless smoke test with a virtual standard-mapping gamepad (DualSense layout).
// Plays the real build: title -> start -> walk -> jump -> dash -> pause/resume. Saves screenshots to tests/out.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
mkdirSync('tests/out', { recursive: true });

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
// Input checks run at 640x360: CPU SwiftShader renders 1280x720 at ~8 FPS, which drops taps between frames.
// Parts are independent: `node tests/smoke.mjs play|menu|sandbox` runs one (so they can go in parallel), no argument runs all.
const part = process.argv[2], want = (p) => !part || part === p;
const errors = [], fail = []; let maxCalls = 0, maxTris = 0, fps = 0;
const check = (cond, msg) => { if (!cond) fail.push(msg); };

if (want('play')) {
const page = await browser.newPage({ viewport: { width: 400, height: 225 } });
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.addInitScript(() => {
  const pad = { id: 'Virtual DualSense (STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard', timestamp: 0,
    axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, touched: false, value: 0 })) };
  window.__pad = pad;
  window.__btn = (i, v) => { pad.buttons[i].pressed = v; pad.buttons[i].value = v ? 1 : 0; };
  // precise in-page button timeline: [[ms, down], ...]
  window.__seq = (i, seq) => new Promise((res) => { seq.forEach(([t, v]) => setTimeout(() => window.__btn(i, v), t)); setTimeout(res, seq[seq.length - 1][0] + 30); });
  navigator.getGamepads = () => [pad, null, null, null];
});
const B = { CROSS: 0, CIRCLE: 1, L1: 4, R1: 5, OPTIONS: 9 };
// held for at least 2 drawn frames: at 6 FPS (software rendering) a 90 ms press falls between two frames and is never seen
const press = (i, ms = 90) => page.evaluate(async ([i, ms]) => {
  const hold = async () => { const t = performance.now(); for (let n = 0; n < 2 || performance.now() - t < ms; n++) await new Promise((r) => requestAnimationFrame(r)); };
  window.__btn(i, true); await hold(); window.__btn(i, false); await hold();
}, [i, ms]);
const axes = (a) => page.evaluate((a) => { window.__pad.axes = a; }, a);
const P = () => page.evaluate(() => { const p = window.__SAYO.player; return { x: p.x, y: p.y, z: p.z, yaw: p.yaw, g: p.onGround, ch: p.dash.charges, st: window.__SAYO.fsm.state, mode: window.__SAYO.input.state.mode }; });

await page.goto('file://' + resolve('docs/index.html'));
await page.waitForFunction(() => window.__SAYO, null, { timeout: 60000 });
await page.waitForFunction(() => window.__SAYO.loop.fps > 0, null, { timeout: 60000 });   // boot preloader → game init → first frames
await page.waitForTimeout(800);
check((await P()).st === 'title', 'not on title');

await press(B.CROSS);               // "press any button"
await page.waitForTimeout(350);
await press(B.CROSS);               // "Begin the Vigil"
await page.waitForTimeout(350);
await press(B.CROSS);               // difficulty: Requiem (default)
await page.waitForTimeout(300);
let s = await P();
check(s.st === 'playing', 'did not start run: ' + s.st);
check(s.mode === 'gamepad', 'mode not gamepad: ' + s.mode);
const z0 = s.z;

await axes([0, -1, 0, 0]); await page.waitForTimeout(1500); await axes([0, 0, 0, 0]); await page.waitForTimeout(300);
s = await P(); check(z0 - s.z > 4, `walk forward failed dz=${(z0 - s.z).toFixed(2)}`);

await page.evaluate(() => window.__btn(0, true));
let maxY = 0; for (let i = 0; i < 6; i++) { await page.waitForTimeout(60); maxY = Math.max(maxY, (await P()).y); }
await page.evaluate(() => window.__btn(0, false)); await page.waitForTimeout(900);
s = await P(); check(maxY > 0.6 && s.g, `jump failed maxY=${maxY.toFixed(2)} ground=${s.g}`);

const zd = s.z;
// double tap L1; a slow software-rendered frame (>110 ms) can swallow a tap, so retry (the game itself polls every frame)
for (let k = 0; k < 4; k++) {
  await page.evaluate(async () => {   // frame-synced taps. At 6 FPS in software two taps can never fit the 260 ms window, so drawing (only drawing) is off meanwhile
    const frame = () => new Promise((r) => requestAnimationFrame(r)), R = window.__SAYO.renderer, draw = R.render; R.render = () => {};
    try { await frame(); await frame(); for (const v of [true, false, true, false]) { window.__btn(4, v); await frame(); } await new Promise((r) => setTimeout(r, 250)); } finally { R.render = draw; }
  });
  if ((await P()).ch === 0) break;
  await page.waitForTimeout(400);
}
s = await P(); check(zd - s.z > 5, `dash failed dz=${(zd - s.z).toFixed(2)}`); check(s.ch === 0, 'dash charge not used');

await axes([0, 0, 1, 0]); await page.waitForTimeout(400);
for (let i = 0; i < 12 && (await P()).yaw > -0.3; i++) await page.waitForTimeout(250);   // a slow software-rendered frame can eat the whole 400 ms
await axes([0, 0, 0, 0]);
const yawAfter = (await P()).yaw; check(yawAfter < -0.3, `look right failed yaw=${yawAfter.toFixed(2)}`);

await press(B.OPTIONS); s = await P(); check(s.st === 'pause', 'pause failed: ' + s.st);
await page.waitForTimeout(350); await press(B.CIRCLE); await page.waitForTimeout(300); s = await P(); check(s.st === 'playing', 'resume failed: ' + s.st);

// Inventory on D-pad up (the DualSense touchpad isn't exposed by every browser), closes on ○
await press(12, 150); await page.waitForTimeout(300);
check(await page.evaluate(() => document.getElementById('inv')?.classList.contains('on')), 'inventory did not open on D-pad up');
await press(B.CIRCLE, 150); await page.waitForTimeout(300);
check(await page.evaluate(() => !document.getElementById('inv')?.classList.contains('on') && window.__SAYO.fsm.state === 'playing'), 'inventory did not close on circle');
// Keyboard + mouse mode: W walks forward
await page.evaluate(() => { window.__SAYO.input.state.mode = 'kbm'; const p = window.__SAYO.player; Object.assign(p, { x: 30, y: 0, z: 20, yaw: 0, vx: 0, vz: 0 }); });
await page.keyboard.down('KeyW'); await page.waitForTimeout(800); await page.keyboard.up('KeyW');
s = await P(); check(20 - s.z > 2, `kbm walk failed dz=${(20 - s.z).toFixed(2)}`);
await page.evaluate(() => { const p = window.__SAYO.player; Object.assign(p, { x: 30, y: 0, z: 20, yaw: 0, vx: 0, vz: 0 }); p.dash.charges = p.dash.max; });
await page.keyboard.down('ShiftLeft'); await page.waitForTimeout(150); await page.keyboard.up('ShiftLeft'); await page.waitForTimeout(400);
s = await P(); check(20 - s.z > 6, `kbm dash failed dz=${(20 - s.z).toFixed(2)}`);
// controls screen opens from pause and closes with Esc
await page.evaluate(() => window.__SAYO.fsm.go('pause')); await page.waitForTimeout(350);
await page.evaluate(() => [...document.querySelectorAll('#menu-pause .item')].find((n) => n.textContent.trim() === 'Controls').click()); await page.waitForTimeout(300);
await page.setViewportSize({ width: 1280, height: 720 }); await page.waitForTimeout(300);
await page.screenshot({ path: 'tests/out/10-controls.png' });
check(await page.evaluate(() => document.getElementById('menu-controls').classList.contains('on')), 'controls screen did not open');
await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.getElementById('menu-controls').classList.contains('on'), null, { timeout: 4000 }).catch(() => {});   // one 720p software frame can take longer than 300 ms
check(!(await page.evaluate(() => document.getElementById('menu-controls').classList.contains('on'))), 'controls screen did not close');
await page.evaluate(() => window.__SAYO.fsm.go('playing'));
await page.evaluate(() => { window.__SAYO.input.state.mode = 'gamepad'; });
// Trials menu (pause → Trials → Ring It Now) summons a boss through the real Bell flow
await page.evaluate(() => { window.__SAYO.setGod(true); window.__SAYO.fsm.go('pause'); }); await page.waitForTimeout(350);
const pick = (menu, text) => page.evaluate(([m, t]) => [...document.querySelectorAll(`#menu-${m} .item`)].find((e) => e.textContent.includes(t)).click(), [menu, text]);
await pick('pause', 'Trials'); await page.waitForTimeout(350); await pick('trials', 'Ring It Now'); await page.waitForTimeout(350);
check(await page.evaluate(() => !window.__SAYO.run.tested && !window.__SAYO.bell.boss), 'trials act before they are allowed to');
await pick('trialask', 'Give this vigil'); await page.waitForTimeout(500); check(await page.evaluate(() => window.__SAYO.run.tested === true), 'the vigil is not marked as tested');
const tr = await page.evaluate(() => ({ st: window.__SAYO.fsm.state, boss: window.__SAYO.bell.boss?.def.id, phase: window.__SAYO.bell.phase }));
check(tr.st === 'playing' && tr.boss === 'bishop' && tr.phase === 'tolling', 'trials summon failed: ' + JSON.stringify(tr));
await page.evaluate(() => { const G = window.__SAYO; G.startRun(); G.setGod(true); G.director.credits = -1e12; G.input.state.mode = 'gamepad'; }); await page.waitForTimeout(300);   // clean arena for the scenic shots


// Scenic shots for visual review + render budget (full size)
await page.setViewportSize({ width: 1280, height: 720 });
const shots = [['03-center', 0, 1.65, 16, 0, 0.05], ['04-north', 0, 0, 40, 0, 0.25], ['05-ceiling', -20, 0, 0, -Math.PI / 2, 0.75], ['06-corner', -38, 0, -38, Math.PI * 0.75 + Math.PI, 0.1], ['08-statues', 30, 0, 20, -Math.PI / 2, 0.1], ['09-dais', 18, 0, 18, Math.PI / 4, -0.15], ['11-boss', 0, 0, 30, 0, 0.1]];
for (const [name, x, y, z, yaw, pitch] of shots) {
  await page.evaluate(([x, y, z, yaw, pitch]) => { const p = window.__SAYO.player; Object.assign(p, { x, y: 0, z, yaw, pitch, vx: 0, vz: 0 }); }, [x, y, z, yaw, pitch]);
  if (name === '11-boss') { await page.evaluate(() => { window.__SAYO.summonBoss(9); window.__SAYO.bell.boss.cd = 99; }); await page.waitForTimeout(1800); }
  await page.waitForTimeout(700);
  const i = await page.evaluate(() => window.__SAYO.renderer.info.render);
  maxCalls = Math.max(maxCalls, i.calls); maxTris = Math.max(maxTris, i.triangles);
  await page.screenshot({ path: `tests/out/${name}.png` });
}
check(maxCalls <= 160, `draw calls ${maxCalls} > 160 (world + viewmodel, whole frame)`); check(maxTris <= 750000, `tris ${maxTris} > 750k`);
fps = await page.evaluate(() => window.__SAYO.loop.fps);

await page.close();
}

// Real mouse clicks on menus (KB+M player): title -> Settings -> change value -> Back -> Begin
if (want('menu')) {
const mp = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const mErr = []; mp.on('pageerror', (e) => mErr.push(String(e)));
await mp.goto('file://' + resolve('docs/index.html')); await mp.waitForFunction(() => window.__SAYO?.fsm, null, { timeout: 60000 }); await mp.waitForTimeout(1500);
const clickItem = async (menu, text) => { let b = null; for (let k = 0; k < 8 && !b; k++) { b = await mp.evaluate(([menu, text]) => {   // in-page lookup: Playwright's own stability wait takes 5 s+ when the CPU renders the game
    const el = [...document.querySelectorAll(`#menu-${menu} .item`)].find((n) => n.textContent.toLowerCase().includes(text.toLowerCase())); if (!el) return null;
    const list = el.closest('.list'); if (el.offsetTop < list.scrollTop || el.offsetTop + el.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = el.offsetTop - 20;
    const r = el.getBoundingClientRect(); return r.width ? { x: r.x, y: r.y, width: r.width, height: r.height } : null; }, [menu, text]); if (!b) await mp.waitForTimeout(300); } if (!b) throw new Error(`menu ${menu}: errs=${mErr.slice(0, 3).join(" / ")} no item ${text}; state=${await mp.evaluate(() => window.__SAYO.fsm.state)} items=${await mp.evaluate((m) => document.querySelector('#menu-' + m)?.innerText, menu)}`); await mp.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await mp.waitForTimeout(80); await mp.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await mp.waitForTimeout(350); };
for (let k = 0; k < 12 && (await mp.locator('#menu-title .item').count()) < 2; k++) { await mp.mouse.click(640, 600); await mp.waitForTimeout(800); }   // "press any button" (retry: the first click can land before input is live)
// wait until the title menu stops re-rendering (asset parse callbacks can rebuild it a few times after the first input)
await mp.evaluate(() => new Promise((res) => { let last = performance.now(); const el = document.querySelector('#menu-title');
  const mo = new MutationObserver(() => { last = performance.now(); }); mo.observe(el, { childList: true, subtree: true });
  const t0 = performance.now(); const iv = setInterval(() => { if (performance.now() - last > 1200 || performance.now() - t0 > 20000) { clearInterval(iv); mo.disconnect(); res(); } }, 100); }));
await clickItem('title', 'Settings');
check(await mp.evaluate(() => window.__SAYO.fsm.state) === 'settings', 'mouse: settings did not open');
const fov0 = await mp.evaluate(() => window.__SAYO.camera.fov);
await clickItem('settings', 'Field of View');
const fovTxt = await mp.locator('#menu-settings .item', { hasText: 'Field of View' }).innerText();
check(!fovTxt.includes('80'), 'mouse: FOV value did not change: ' + fovTxt);
const fovItem = mp.locator('#menu-settings .item', { hasText: 'Field of View' });
const clickArrow = async (dir) => { const b = await fovItem.locator(`.arr[data-dir="${dir}"]`).boundingBox(); await mp.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await mp.waitForTimeout(250); };
const fovA = await mp.evaluate(() => JSON.parse(localStorage.getItem('lastbell.settings.v1')).fov);
await clickArrow(-1); await clickArrow(-1);
const fovB = await mp.evaluate(() => JSON.parse(localStorage.getItem('lastbell.settings.v1')).fov);
await clickArrow(1);
const fovC = await mp.evaluate(() => JSON.parse(localStorage.getItem('lastbell.settings.v1')).fov);
check(fovB === fovA - 10 && fovC === fovA - 5, `mouse arrows: fov ${fovA} -> ${fovB} -> ${fovC}`);
await clickItem('settings', 'Back');
check(await mp.evaluate(() => window.__SAYO.fsm.state) === 'title', 'mouse: back failed');
await clickItem('title', 'Begin');
await clickItem('difficulty', 'Requiem');
check(await mp.evaluate(() => window.__SAYO.fsm.state) === 'playing', 'mouse: start failed');
check(!mErr.length, 'mouse page errors: ' + mErr.join(' | '));
await mp.close();
}

// Sandboxed viewer: getGamepads() throws SecurityError -> game must survive and stay playable on keyboard
if (want('sandbox')) {
const sb = await browser.newPage({ viewport: { width: 640, height: 300 } });
const sbErr = []; sb.on('pageerror', (e) => sbErr.push(String(e)));
await sb.addInitScript(() => { navigator.getGamepads = () => { throw new DOMException('Access to the feature "gamepad" is disallowed by permissions policy.', 'SecurityError'); }; });
await sb.goto('file://' + resolve('docs/index.html')); await sb.waitForTimeout(600);
await sb.waitForFunction(() => window.__SAYO, null, { timeout: 60000 });
// keyboard only: "press any key", then "Begin the Vigil". Retry until the run starts (slow CPU rendering drops key edges).
for (let i = 0; i < 12 && (await sb.evaluate(() => window.__SAYO.fsm.state)) !== 'playing'; i++) { await sb.keyboard.press('Enter'); await sb.waitForTimeout(500); }
const sbState = await sb.evaluate(() => ({ st: window.__SAYO.fsm.state, blocked: window.__SAYO.input.state.padBlocked }));
await sb.screenshot({ path: 'tests/out/07-sandbox-short-screen.png' });
check(!sbErr.length, 'sandbox errors: ' + sbErr.join(' | '));
check(sbState.blocked && sbState.st === 'playing', 'sandbox not playable: ' + JSON.stringify(sbState));
}
await browser.close();
if (errors.length) fail.push('console errors: ' + errors.join(' | '));
console.log(JSON.stringify({ maxCalls, maxTris, fpsSwiftShader: +fps.toFixed(1), errors: errors.length }));
if (fail.length) { console.error('SMOKE FAIL\n - ' + fail.join('\n - ')); process.exit(1); }
console.log((part ? part + ': ' : '') + 'SMOKE OK — screenshots in tests/out/');
