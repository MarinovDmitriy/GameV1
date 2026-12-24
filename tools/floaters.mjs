// Finds scenery that hangs in the air: node tools/floaters.mjs [first] [last] [seed]. Everything solid is put into a grid of 0.2 m cells; a clump of cells that is
// connected to neither the floor nor anything standing on it is printed (x, z, underside above the floor, size, materials).
import { createRequire } from 'node:module'; import { resolve } from 'node:path'; const { chromium } = createRequire(import.meta.url)('playwright');
const [a, z, seed] = [+(process.argv[2] ?? 0), +(process.argv[3] ?? 7), +(process.argv[4] ?? 1337)], b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 200, height: 120 } }); p.on('pageerror', (e) => console.log('ERR', String(e).slice(0, 200)));
await p.goto('file://' + resolve('docs/index.html')); await p.waitForFunction(() => window.__SAYO?.loop.fps > 0, null, { timeout: 60000 }); await p.evaluate(() => { window.__SAYO.renderer.render = () => {}; window.__SAYO.startRun('requiem'); });
for (let i = a; i <= z; i++) {
  const r = await p.evaluate(async ([i, seed]) => {
    const S = window.__SAYO; S.gotoLoc(i, seed); await new Promise((r) => setTimeout(r, 1500)); const A = S.arena, H = Math.ceil(A.world.half + 2), C = 0.2, N = Math.ceil(2 * H / C), Y0 = -1, YN = 85, g = new Uint8Array(N * N * YN), names = [''], v = [[], [], []];
    A.group.updateMatrixWorld(true); const T = A.group.matrixWorld.clone(); let tris = 0;
    A.group.traverse((o) => {
      if (!o.isMesh || !o.visible || o.material.blending === 2 || /glow|flame|fog|beam|dust|sky|water|smoke/i.test(o.material.name + o.name)) return; if (o.material.transparent && !(o.material.alphaTest > 0)) return;
      let id = names.indexOf(o.material.name || o.name || '?'); if (id < 0) id = names.push(o.material.name || o.name || '?') - 1; const P = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : P.count, reps = o.isInstancedMesh ? o.count : 1, M = o.matrixWorld;
      for (let q = 0; q < reps; q++) { if (o.isInstancedMesh) { o.getMatrixAt(q, T); T.premultiply(M); } else T.copy(M); const e = T.elements;
        for (let t = 0; t < n; t += 3) { tris++; for (let k = 0; k < 3; k++) { const j = I ? I.getX(t + k) : t + k, x = P.getX(j), y = P.getY(j), w = P.getZ(j); v[k][0] = e[0] * x + e[4] * y + e[8] * w + e[12]; v[k][1] = e[1] * x + e[5] * y + e[9] * w + e[13]; v[k][2] = e[2] * x + e[6] * y + e[10] * w + e[14]; }
          const L = Math.max(...[[0, 1], [0, 2], [1, 2]].map(([s, u]) => Math.hypot(v[s][0] - v[u][0], v[s][1] - v[u][1], v[s][2] - v[u][2]))), K = Math.min(400, Math.max(1, Math.ceil(L / 0.15)));
          for (let s = 0; s <= K; s++) for (let u = 0; u <= K - s; u++) { const f = s / K, h = u / K, w = 1 - f - h, X = Math.floor((v[0][0] * w + v[1][0] * f + v[2][0] * h + H) / C), Y = Math.floor((v[0][1] * w + v[1][1] * f + v[2][1] * h - Y0) / C), Z = Math.floor((v[0][2] * w + v[1][2] * f + v[2][2] * h + H) / C); if (X >= 0 && Z >= 0 && X < N && Z < N && Y >= 0 && Y < YN) g[(Y * N + Z) * N + X] = id; } } }
    });
    // flood from the floor level (and from above the grid: vaults, chains) over 26 neighbours
    const st = new Int32Array(N * N * 12); let top = 0; const seen = new Uint8Array(g.length), push = (q) => { if (g[q] && !seen[q]) { seen[q] = 1; st[top++] = q; } }, D = []; for (let y = -1; y < 2; y++) for (let w = -1; w < 2; w++) for (let x = -1; x < 2; x++) if (x || y || w) D.push((y * N + w) * N + x);
    const flood = (cb) => { while (top) { const q = st[--top]; cb?.(q); if (top > st.length - 40) throw new Error('stack'); for (const d of D) { const k = q + d; if (k >= 0 && k < g.length) push(k); } } };
    const lay = (y) => { for (let q = y * N * N; q < (y + 1) * N * N; q++) push(q); flood(); }; for (let y = 0; y <= Math.floor((0.1 - Y0) / C); y++) lay(y); lay(YN - 1);
    const out = []; for (let q = 0; q < g.length; q++) if (g[q] && !seen[q]) { let n = 0; const lo = [1e9, 1e9, 1e9], hi = [-1, -1, -1], ms = {}; push(q); flood((k) => { n++; const c = [k % N, Math.floor(k / N / N), Math.floor(k / N) % N]; for (let j = 0; j < 3; j++) { lo[j] = Math.min(lo[j], c[j]); hi[j] = Math.max(hi[j], c[j]); } ms[names[g[k]]] = (ms[names[g[k]]] ?? 0) + 1; });
      const cx = (lo[0] + hi[0] + 1) / 2 * C - H, cz = (lo[2] + hi[2] + 1) / 2 * C - H; if (n >= 4 && Math.max(Math.abs(cx), Math.abs(cz)) < A.world.half) out.push([+cx.toFixed(1), +cz.toFixed(1), +(lo[1] * C + Y0).toFixed(1), (hi[0] - lo[0] + 1) * C, (hi[1] - lo[1] + 1) * C, (hi[2] - lo[2] + 1) * C, n, Object.entries(ms).sort((a, b) => b[1] - a[1]).slice(0, 2).map((q) => q[0]).join('/')].map((q) => (typeof q === 'number' ? +q.toFixed(1) : q))); }
    out.sort((a, b) => b[6] - a[6]); return { tris, n: out.length, out: out.slice(0, 40) };
  }, [i, seed]).catch((e) => ({ err: String(e).slice(0, 200) }));
  console.log(`== ${i} tris ${r.tris} floating ${r.n} ${r.err ?? ''}`); for (const o of r.out ?? []) console.log('  ', o.join('  '));
}
await b.close();
