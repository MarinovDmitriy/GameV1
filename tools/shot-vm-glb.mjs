// In-game shots of the Blender viewmodels (Victoria, SAYONARA): rest, mid-fire, inspect, engraving close-up,
// 1280x720 @1x -> tests/out/vm-glb/<prefix><id>-<shot>.png, plus viewmodel draw calls / triangles.
// Run: NODE_PATH=$(npm root -g) node tools/shot-vm-glb.mjs [path/to/index.html] [prefix]
// (the "before" set is made by building git HEAD elsewhere and passing its index.html with prefix "before-";
//  that build needs window.__VM exposed the same way viewmodelLayer.js does it now.)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const html = resolve(process.argv[2] ?? 'docs/index.html'), prefix = process.argv[3] ?? '';
const out = resolve('tests/out/vm-glb'); mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
await p.goto('file://' + html);
await p.waitForFunction(() => window.__SAYO && window.__VM);
await p.evaluate(() => { const G = window.__SAYO; G.startRun(); G.run.hp = 1e6; G.setGod?.(true); G.director.credits = -1e12; const P = G.player; P.x = 0; P.z = 40; P.yaw = 0; P.pitch = -0.05; });
await p.waitForTimeout(1500);
// gun-space engraving centres (x, y, u) -> node to look at
const PLATE = { victoria: [-0.024, 0.0615, 0.035], sayonara: [-0.016, 0.044, 0.235] };
const stats = {};
for (const id of ['victoria', 'sayonara']) {
  await p.evaluate((id) => { const G = window.__SAYO; G.mobs.list.length = 0; const slot = id === 'sayonara' ? 1 : 3; G.run.loadout[slot] = id; G.run.slot = slot; }, id);
  // inspect: wait for the raise, then freeze the flourish clock at the showy moment
  await p.waitForFunction(() => window.__VM.cur && window.__VM.api.current === window.__VM.cur.group.name.slice(3), null, { timeout: 10000 });
  await p.waitForTimeout(700);
  const hasInspect = await p.evaluate((id) => { const V = window.__VM; if (!('insT' in V.st)) return false; V.st.insW = 1; V.st.insSkip = false; V.st.insT = id === 'sayonara' ? 0.42 : 0.5; return true; }, id);
  if (hasInspect) { await p.waitForTimeout(60); await p.screenshot({ path: `${out}/${prefix}${id}-inspect.png` }); }
  await p.evaluate(() => { const V = window.__VM; if ('insT' in V.st) { V.st.insT = -1; V.st.insW = 0; } });
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `${out}/${prefix}${id}-rest.png` });
  stats[id] = await p.evaluate(() => {
    const G = window.__SAYO, V = window.__VM, r = G.renderer;
    r.info.reset(); r.render(V.api.scene, V.api.camera);
    const vm = { calls: r.info.render.calls, tris: r.info.render.triangles };
    return { vm, glb: !!V.cur.glb };
  });
  // mid-fire: a short burst, shoot the frame with the flash up
  for (let i = 0; i < 5; i++) { await p.evaluate(() => window.__VM.api.shot({ rate: 6 })); await p.waitForTimeout(110); }
  // fire, let one frame pose the flash + recoil, then hold that frame still for the capture
  await p.evaluate(() => new Promise((r) => { const V = window.__VM; V.api.shot({ rate: 6 }); requestAnimationFrame(() => requestAnimationFrame(() => {
    window.__freeze = V.api.update; V.api.update = () => {}; r(); })); }));
  await p.waitForTimeout(150);
  await p.screenshot({ path: `${out}/${prefix}${id}-fire.png` });
  await p.evaluate(() => { window.__VM.api.update = window.__freeze; });
  await p.waitForTimeout(450);
  await p.screenshot({ path: `${out}/${prefix}${id}-smoke.png` });
  await p.waitForTimeout(1500);
  // engraving close-up: zoom the viewmodel camera onto the plate (right-hand gun for the pair)
  await p.evaluate(([id, pl]) => {
    const V = window.__VM, c = V.cur, cam = V.api.camera;
    const root = c.hands ? c.hands[1].children[0] : c.pivot.children[0];
    c.group.updateMatrixWorld(true);
    const THREEv = root.position.constructor, v = new THREEv(pl[0], pl[1], -pl[2]).applyMatrix4(root.matrixWorld).project(cam);
    const W = 1280, H = 720, z = 3.2, w = W / z, h = H / z;
    const px = (v.x * 0.5 + 0.5) * W, py = (-v.y * 0.5 + 0.5) * H;
    cam.setViewOffset(W, H, px - w / 2, py - h / 2, w, h);
    window.__freeze = V.api.update; V.api.update = () => {};   // hold still for the close-up
  }, [id, PLATE[id]]);
  await p.waitForTimeout(200);
  await p.screenshot({ path: `${out}/${prefix}${id}-engraving.png` });
  await p.evaluate(() => { const V = window.__VM; V.api.camera.clearViewOffset(); V.api.update = window.__freeze; });
}
stats.frame = await p.evaluate(() => { const r = window.__SAYO.renderer; return { calls: r.info.render.calls, tris: r.info.render.triangles }; });
console.log(JSON.stringify(stats), 'errors', errs);
await b.close();
