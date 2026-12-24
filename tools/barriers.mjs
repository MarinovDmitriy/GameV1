// Finds scenery one can see at chest height but walk through: node tools/barriers.mjs [first] [last]. Prints clumps (x, z, size, material) per place.
import { createRequire } from 'node:module'; import { resolve } from 'node:path'; const { chromium } = createRequire(import.meta.url)('playwright');
const [a, z] = [+(process.argv[2] ?? 0), +(process.argv[3] ?? 7)], b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 200, height: 120 } }); p.on('pageerror', (e) => console.log('ERR', String(e).slice(0, 200)));
await p.goto('file://' + resolve('docs/index.html')); await p.waitForFunction(() => window.__SAYO?.loop.fps > 0, null, { timeout: 60000 }); await p.evaluate(() => { window.__SAYO.renderer.render = () => {}; window.__SAYO.startRun('requiem'); });
for (let i = a; i <= z; i++) {
  const r = await p.evaluate(async (i) => {
    const S = window.__SAYO; S.gotoLoc(i, 1337); await new Promise((r) => setTimeout(r, 1500)); const A = S.arena, W = A.world, C = 0.25, H = W.half, hit = new Map(), LO = 0.9, HI = 1.8;
    const ground = (x, y) => { let g = 0; for (const c of W.near(x, y, 0.1)) { const inn = c.type === 'box' ? x > c.minX && x < c.maxX && y > c.minZ && y < c.maxZ : Math.hypot(x - c.x, y - c.z) < c.r; if (inn && c.top > g && c.top < 6) g = c.top; } return g; };
    const solid = (x, y, e) => { for (const c of W.near(x, y, e + 0.1)) if (c.top > 1.2 && (c.bottom ?? 0) < 1.5) { const d = c.type === 'box' ? Math.hypot(Math.max(c.minX - x, 0, x - c.maxX), Math.max(c.minZ - y, 0, y - c.maxZ)) : Math.max(0, Math.hypot(x - c.x, y - c.z) - c.r); if (d < e) return true; } return false; };
    const V = S.player.constructor, v = [[], [], []];
    A.group.updateMatrixWorld(true); A.group.traverse((o) => {
      if (!o.isMesh || !o.visible || o.material.transparent || o.material.blending === 2) return; const P = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : P.count, reps = o.isInstancedMesh ? o.count : 1, M = o.matrixWorld.clone(), T = M.clone();
      for (let q = 0; q < reps; q++) { if (o.isInstancedMesh) { o.getMatrixAt(q, T); T.premultiply(M); } const e = T.elements;
        for (let t = 0; t < n; t += 3) { let y0 = 1e9, y1 = -1e9; for (let k = 0; k < 3; k++) { const j = I ? I.getX(t + k) : t + k, x = P.getX(j), y = P.getY(j), w = P.getZ(j); v[k][0] = e[0] * x + e[4] * y + e[8] * w + e[12]; v[k][1] = e[1] * x + e[5] * y + e[9] * w + e[13]; v[k][2] = e[2] * x + e[6] * y + e[10] * w + e[14]; y0 = Math.min(y0, v[k][1]); y1 = Math.max(y1, v[k][1]); }
          if (y1 < LO || y0 > HI) continue; const L = Math.max(Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1], v[0][2] - v[1][2]), Math.hypot(v[0][0] - v[2][0], v[0][1] - v[2][1], v[0][2] - v[2][2]), Math.hypot(v[2][0] - v[1][0], v[2][1] - v[1][1], v[2][2] - v[1][2])), N = Math.min(60, Math.ceil(L / 0.2));
          for (let i1 = 0; i1 <= N; i1++) for (let i2 = 0; i2 <= N - i1; i2++) { const u = i1 / N, w = i2 / N, s = 1 - u - w, y = v[0][1] * s + v[1][1] * u + v[2][1] * w; if (y < LO || y > HI) continue; const x = v[0][0] * s + v[1][0] * u + v[2][0] * w, zz = v[0][2] * s + v[1][2] * u + v[2][2] * w; if (Math.abs(x) > H - 1 || Math.abs(zz) > H - 1) continue; const key = Math.round(x / C) + ',' + Math.round(zz / C); if (!hit.has(key)) hit.set(key, o.material.name || o.name || o.material.type); } } } });
    const open = new Map(); for (const [k, m] of hit) { const [x, y] = k.split(',').map((q) => q * C); if (!solid(x, y, 0.3) && ground(x, y) < 0.3) open.set(k, m); }
    const out = []; while (open.size) { const [k0] = open.keys(), st = [k0]; let n = 0, X0 = 1e9, X1 = -1e9, Z0 = 1e9, Z1 = -1e9; const ms = {}; while (st.length) { const k = st.pop(); if (!open.has(k)) continue; ms[open.get(k)] = (ms[open.get(k)] ?? 0) + 1; open.delete(k); n++; const [x, y] = k.split(',').map(Number); X0 = Math.min(X0, x); X1 = Math.max(X1, x); Z0 = Math.min(Z0, y); Z1 = Math.max(Z1, y); for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) st.push((x + dx) + ',' + (y + dz)); }
      if (n >= 5) out.push([+((X0 + X1) / 2 * C).toFixed(1), +((Z0 + Z1) / 2 * C).toFixed(1), +((X1 - X0 + 1) * C).toFixed(1), +((Z1 - Z0 + 1) * C).toFixed(1), n, Object.entries(ms).sort((a, b) => b[1] - a[1]).map((q) => q[0]).slice(0, 2).join('/')]); }
    return { name: A.name ?? i, seen: hit.size, half: H, out: out.sort((a, b) => b[4] - a[4]) };
  }, i); console.log(`${i} ${r.name}: ${r.seen} cells, ${r.out.length} open clumps (half ${r.half})`); for (const o of r.out.slice(0, 22)) console.log('   ', o.join('  '));
}
await b.close();
