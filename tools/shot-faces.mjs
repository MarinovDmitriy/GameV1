// Boss faces for the pre-boss cutscene: the real in-game heads, lit from below on black, alpha kept.
//   NODE_PATH=$(npm root -g) node tools/shot-faces.mjs out px id[=height,forward,size,yaw,pitch,side,pose seconds] ...   -> out/<id>.png   (grade with tools/pipeline/py/face_post.py)
import { createRequire } from 'node:module'; import { mkdirSync, writeFileSync } from 'node:fs'; import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out, px, ...jobs] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 480, height: 270 } }); const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
await p.goto('file://' + resolve('docs/index.html')); await p.waitForFunction(() => window.__SAYO && window.__VM);
await p.evaluate(() => { const G = window.__SAYO; G.startRun(); G.setGod(true); G.director.credits = -1e12; G.director.hordeT = 1e9; G.run.wagerIn = 1e9; Object.assign(G.player, { x: 0, z: 30, yaw: 0 }); });
await p.waitForFunction(() => !window.__SAYO.holding && window.__SAYO.fsm.state === 'playing');
for (const j of jobs) {
  const [id, v = ''] = j.split('='), a = v.split(',').map((x) => (x === '' ? undefined : +x));
  await p.evaluate((id) => { const G = window.__SAYO; if (G.fsm.state !== 'playing') G.fsm.go('playing'); G.mobs.reset(); G.summonBoss(G.BOSSES.findIndex((k) => k.id === id)); }, id);
  await p.waitForFunction(() => window.__SAYO.bell.boss?.m.active && !(window.__SAYO.bell.boss.intro > 0), null, { timeout: 20000 }).catch(() => {});
  await p.waitForTimeout((a[6] ?? 1.2) * 1000);
  const r = await p.evaluate(([a, px]) => {
    const G = window.__SAYO, T = G.THREE, B = G.bell.boss, m = B.m, S = G.scene, R = G.renderer; G.fsm.go('paused');
    const [h = m.height * 0.86, f = 0.3, size = m.height * 0.42, yaw = 0.35, pitch = -0.12, side = 0] = a, my = m.yaw, dir = (t) => new T.Vector3(Math.sin(t), 0, Math.cos(t));
    const hid = []; for (const o of S.children) if ((o === G.arena.group || o.isLight || o.isPoints || (o.isGroup && o.getObjectByProperty('isLight', true))) && o.visible) { o.visible = false; hid.push(o); }
    const c = new T.Vector3(m.x, m.y + h, m.z).addScaledVector(dir(my), f).addScaledVector(dir(my + 1.5708), side), cam = new T.PerspectiveCamera(30, 1, 0.05, 100), D = size / 2 / Math.tan(15 * Math.PI / 180), vd = dir(my + yaw);
    cam.position.copy(c).addScaledVector(vd, D * Math.cos(pitch)); cam.position.y += D * Math.sin(pitch); cam.lookAt(c);
    const L = [], add = (col, I, t, y, d) => { const l = new T.PointLight(col, I * size * size, 0, 2); l.position.copy(c).addScaledVector(dir(my + t), d * size); l.position.y += y * size; S.add(l); L.push(l); };
    add(0xffc8a8, 7, yaw + 0.45, -1.15, 1.0); add(0xff1420, 16, my * 0 + 2.3, 0.5, 1.2); add(0xff1828, 9, -2.2, 0.7, 1.2); add(0x8fa8ff, 0.5, yaw - 0.6, 1.1, 1.2);
    const fog = S.fog, bg = S.background, en = S.environmentIntensity, ex = R.toneMappingExposure, ca = R.getClearAlpha(), cc = R.getClearColor(new T.Color()).clone(); S.fog = null; S.background = null; S.environmentIntensity = 0.02; R.toneMappingExposure = 1; R.setClearColor(0, 0);
    const rt = new T.WebGLRenderTarget(px, px, { samples: 4, colorSpace: T.SRGBColorSpace }); R.setRenderTarget(rt); R.clear(); R.render(S, cam); const buf = new Uint8Array(px * px * 4); R.readRenderTargetPixels(rt, 0, 0, px, px, buf); R.setRenderTarget(null); rt.dispose();
    for (const l of L) S.remove(l); for (const o of hid) o.visible = true; S.fog = fog; S.background = bg; S.environmentIntensity = en; R.toneMappingExposure = ex; R.setClearColor(cc, ca);
    const cv = document.createElement('canvas'); cv.width = cv.height = px; const g = cv.getContext('2d'), I = g.createImageData(px, px); for (let y = 0; y < px; y++) I.data.set(buf.subarray((px - 1 - y) * px * 4, (px - y) * px * 4), y * px * 4); g.putImageData(I, 0, 0); return { id: B.def.id, url: cv.toDataURL(), n: S.children.filter((o) => o.visible).map((o) => o.name || o.type).join() };
  }, [a, +px]).catch((e) => ({ err: String(e).slice(0, 300) }));
  if (r.err) { console.log(id, r.err); continue; } writeFileSync(`${out}/${id}.png`, Buffer.from(r.url.split(',')[1], 'base64')); console.log(id, r.id);
}
console.log(errs.slice(0, 4).join('\n') || 'no errors'); await b.close();
