// How hard is a pack? node tools/pack-bench.mjs [difficulty] [src dir]. Blows a minute and damage (in blows of one boss) on a player who circles, and on one who dodges what is telegraphed under their feet.
import { resolve } from 'node:path'; import { pathToFileURL } from 'node:url';
const diff = process.argv[2] ?? 'requiem', root = resolve(process.argv[3] ?? 'src'), I = (f) => import(pathToFileURL(root + '/' + f).href);
const { makeRng } = await I('core/rng.js'), { makeWorld } = await I('world/collision.js'), { makeMobs } = await I('enemies/mobs.js'), { makeRun } = await I('progression/run.js'), H = await I('enemies/hazards.js'), { spawnBoss, tickBoss, HEAVY } = await I('enemies/bossAI.js');
const DT = 1 / 60;
function fight(n, seed, dodge, sec = 60) {
  const world = makeWorld([], 80), run = makeRun(diff, 1), mobs = makeMobs(), hazards = H.makeHazards(), P = { x: 0, y: 0, z: 20, yaw: 0, onGround: true, radius: 0.4, dash: { iframes: 0 } }, L = [];
  const ctx = { run, rng: makeRng(seed), get player() { return P; }, world, mobs, hazards, half: 80, spawnMob() {}, fx: null, setDark() {}, eclipse: 0, others: (b) => L.filter((o) => o !== b && !o.m.hidden && o.m.state !== 'dead'),
    waits(b) { if (L.length < 3) return false; const d = (o) => Math.hypot(o.m.x - P.x, o.m.z - P.z) - (o.press ? 3 : 0); b.press = L.filter((o) => o !== b && o.cfg.keep[1] < 9 && d(o) < d(b)).length < 2; return !b.press; },
    busy: (b) => L.length > 3 && L.filter((o) => o !== b && o.move).length >= 3, crowded: (b) => L.some((o) => o !== b && o.move && HEAVY.has(o.move)) };
  for (let k = 0; k < n; k++) { const s = k / n * 6.283, b = spawnBoss(ctx, (seed + k) % 21, Math.sin(s) * (9 + n), Math.cos(s) * (9 + n)); b.pace = 1 + 0.4 * (n - 1); b.cd += k * 1.1; b.k = k; b.n = n; b.intro = 0; L.push(b); }
  let hits = 0, dmg = 0, safe = 0, dash = 0, cool = 0, dx = 0, dz = 0, cost = 0; const base = L[0].m.dmg;
  for (let t = 0; t < sec; t += DT) {
    let vx = Math.cos(t * 0.5) * 8, vz = -Math.sin(t * 0.5) * 8; cool -= DT; dash -= DT;
    if (dodge) { let bad = null; for (const r of hazards.rings) if (r.t < 0.45 && Math.hypot(P.x - r.x, P.z - r.z) < r.r + 0.5) bad = [P.x - r.x, P.z - r.z]; for (const l of hazards.lines ?? []) { if (!(l.t < 0.45)) continue; const ex = l.bx - l.ax, ez = l.bz - l.az, q = Math.max(0, Math.min(1, ((P.x - l.ax) * ex + (P.z - l.az) * ez) / (ex * ex + ez * ez || 1))), ox = P.x - l.ax - ex * q, oz = P.z - l.az - ez * q; if (Math.hypot(ox, oz) < (l.w ?? 1.2) + 0.6) bad = [ox || ez, oz || -ex]; }
      if (bad && cool <= 0) { const D = Math.hypot(...bad) || 1; dx = bad[0] / D; dz = bad[1] / D; dash = 0.2; cool = 1.1; } if (bad && dash <= 0) { const D = Math.hypot(...bad) || 1; vx = bad[0] / D * 9; vz = bad[1] / D * 9; } }
    if (dash > 0) { vx = dx * 30; vz = dz * 30; } P.dash.iframes = Math.max(0, dash); P.x = Math.max(-60, Math.min(60, P.x + vx * DT)); P.z = Math.max(-60, Math.min(60, P.z + vz * DT));
    const c0 = performance.now(); for (const b of L) tickBoss(b, DT, ctx); H.tickHazards(hazards, DT, { player: P, world, fx: null, hurt(d) { if (safe <= 0 && dash <= 0) { hits++; dmg += d / base; safe = 0.6; } }, slow() {} }); cost += performance.now() - c0; safe -= DT;
  }
  return [hits / sec * 60, dmg / sec * 60, cost / (sec / DT)];
}
for (const n of [1, 2, 4, 6, 8]) { const R = [0, 1].map((d) => { const a = [0, 0, 0]; for (let s = 1; s <= 8; s++) fight(n, s * 3, d).forEach((v, i) => { a[i] += v / 8; }); return a; }); console.log(`${diff} ×${n}: circles ${R[0][0].toFixed(1)} hits, ${R[0][1].toFixed(1)} blows/min · dodges ${R[1][0].toFixed(1)} hits, ${R[1][1].toFixed(1)} blows/min · ${R[0][2].toFixed(3)} ms/step`); }
