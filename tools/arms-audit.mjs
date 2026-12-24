// Anatomy audit of the first-person arms: every action of every weapon, 240 steps a second, joints measured on the skeleton.
//   NODE_PATH=$(npm root -g) node tools/arms-audit.mjs [id ...]            → table of worst values, list of offenders, tests/out/arms/audit.json
//   VERBOSE=1 (every action)   ONLY=s0,heavy (some actions)   STRIPS=dir (contact sheets fp + side)   PLACE='{"gun":{...}}'   ASPECT=0.6   HZ=60 (step like the game)
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';

/** What a living arm can do (degrees, cm). whip / rollWhip / pop: how much more the forearm swings, rolls, travels in one drawn frame than the hand itself. */
export const LIMIT = { flex: 80, ext: 75, ulnar: 42, radial: 30, pron: 100, elbowMax: 176, elbowMin: 28, grip: 0.5, steel: 3.2, cross: 6, near: 9, whip: 12, rollWhip: 25, pop: 9 };
const { chromium } = createRequire(import.meta.url)('playwright'), OUT = 'tests/out/arms'; mkdirSync(OUT, { recursive: true });
const res = await build({ entryPoints: ['tools/arms-audit.entry.js'], bundle: true, format: 'iife', write: false, target: 'es2022', loader: { '.glb': 'base64', '.webp': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.ktx2': 'dataurl' } });
writeFileSync(`${OUT}/audit.html`, `<!doctype html><html><body style="margin:0;background:#222">\n<script>${res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script></body></html>`);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 480, height: 270 } }); p.on('pageerror', (e) => console.log('ERR', String(e)));
await p.goto('file://' + resolve(`${OUT}/audit.html`) + `?hz=${process.env.HZ ?? 240}`); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 }); await p.waitForTimeout(2500);
const ids = process.argv.slice(2).length ? process.argv.slice(2) : await p.evaluate(() => Object.keys(window.__WEAPONS));
const only = process.env.ONLY?.split(','), place = process.env.PLACE ? JSON.parse(process.env.PLACE) : null, f0 = (x) => x.toFixed(0).padStart(5), all = {}, bad = [];
if (place) await p.evaluate((o) => window.__L.setPlace(o), place);
console.log('weapon     action     arm | flex(+palm)  dev(+thumb)  pron(+)      elbow     side       | whip roll  pop  | grip steel near stump');
for (const id of ids) {
  const acts = await p.evaluate((id) => window.__acts(id), id); all[id] = {};
  for (const a of Object.keys(acts)) {
    if (only && !only.includes(a)) continue;
    const rows = await p.evaluate(([id, a]) => window.__audit(id, a), [id, a]);
    { const X = rows.filter((r) => r.cross !== undefined && (r.R.vis || r.L.vis)); let m = 99, t = 0; for (let i = 2; i < X.length; i++) { const v = Math.max(X[i].cross, X[i - 1].cross, X[i - 2].cross); if (v < m) { m = v; t = X[i].t; } } if (X.length) { all[id][`${a}.cross`] = m; if (m < LIMIT.cross) bad.push([id, a, '+', [`arms through each other ${m.toFixed(1)}@${t.toFixed(2)}`]]); } }
    for (const s of ['R', 'L']) {
      const J = rows.filter((r) => r[s]).map((r) => ({ t: r.t, ...r[s] })); if (!J.length) continue;
      // the worst value HELD for 3 steps (12 ms) while the arm is on the screen: a flash inside one drawn frame is not a pose
      const win = +(process.env.HZ ?? 240) >= 200 ? 3 : 1, mm = (k, F = () => true) => { let lo = Infinity, hi = -Infinity, tl = 0, th = 0; for (let i = 0; i + win <= J.length; i++) { let a = Infinity, b = -Infinity, ok = true; for (let d = 0; d < win; d++) { const r = J[i + d]; if (!r.vis || !F(r)) { ok = false; break; } a = Math.min(a, r[k]); b = Math.max(b, r[k]); } if (!ok) continue; if (b < lo) { lo = b; tl = J[i].t; } if (a > hi) { hi = a; th = J[i].t; } } return { lo, hi, tl, th }; };
      const firm = (r) => r.sure > 0.35;   // a straight arm has no hinge to measure the roll against
      for (const r of J) { r.whip = r.dF - r.dH; r.rollWhip = Math.abs(r.dRoll) - r.dH; r.pop = r.dE - r.dW - (r.dH * Math.PI / 180) * 26; }
      const m = { flex: mm('flex'), dev: mm('dev'), pron: mm('pron', firm), elbow: mm('elbow'), side: mm('side', (r) => r.off > 4), dF: mm('dF'), whip: mm('whip'), rollWhip: mm('rollWhip'), pop: mm('pop'), grip: mm('grip'), near: mm('near'), steel: J[0].steel !== undefined ? mm('steel') : null, stump: J.reduce((n, r) => n + (r.vis ? r.stump : 0), 0) / J.length };
      all[id][`${a}.${s}`] = m;
      const B = [], T = (v, l, name, t) => { if (v > l) B.push(`${name} ${v.toFixed(0)}@${t.toFixed(2)}`); };
      T(m.flex.hi, LIMIT.flex, 'flexion', m.flex.th); T(-m.flex.lo, LIMIT.ext, 'extension', m.flex.tl); T(m.dev.hi, LIMIT.radial, 'radial', m.dev.th); T(-m.dev.lo, LIMIT.ulnar, 'ulnar', m.dev.tl);
      T(m.pron.hi, LIMIT.pron, 'pronation', m.pron.th); T(-m.pron.lo, LIMIT.pron, 'supination', m.pron.tl); T(m.elbow.hi, LIMIT.elbowMax, 'elbow straight', m.elbow.th); T(-m.elbow.lo, -LIMIT.elbowMin, 'elbow folded', m.elbow.tl);
      T(m.grip.hi, LIMIT.grip, 'off grip', m.grip.th); T(m.whip.hi, LIMIT.whip, 'forearm whip', m.whip.th); T(m.rollWhip.hi, LIMIT.rollWhip, 'roll whip', m.rollWhip.th); T(m.pop.hi, LIMIT.pop, 'POP', m.pop.th);
      T(Math.max(m.side.hi, -m.side.lo), 125, 'elbow over', m.side.hi > -m.side.lo ? m.side.th : m.side.tl); T(-m.near.lo, -LIMIT.near, 'arm in the face', m.near.tl); if (m.steel) T(-m.steel.lo, -LIMIT.steel, 'steel in sleeve', m.steel.tl); if (m.stump > 0) B.push(`stump ${(m.stump * 100).toFixed(0)}%`);
      if (B.length) bad.push([id, a, s, B]);
      if (process.env.VERBOSE) console.log(`${id.padEnd(10)} ${a.padEnd(10)} ${s}   |${f0(m.flex.lo)}..${f0(m.flex.hi)} ${f0(m.dev.lo)}..${f0(m.dev.hi)} ${f0(m.pron.lo)}..${f0(m.pron.hi)} ${f0(m.elbow.lo)}..${f0(m.elbow.hi)} ${f0(m.side.lo)}..${f0(m.side.hi)} |${f0(m.whip.hi)}${f0(m.rollWhip.hi)}${f0(m.pop.hi)} | ${m.grip.hi.toFixed(1)} ${m.steel ? m.steel.lo.toFixed(1) : '-'} ${m.near.lo.toFixed(0)} ${(m.stump * 100).toFixed(0)}%`);
    }
  }
}
writeFileSync(`${OUT}/audit.json`, JSON.stringify(all));
const tally = {}; for (const [, , , B] of bad) for (const x of B) { const k = x.replace(/ -?[\d.]+(@.*|%)$/, ''); tally[k] = (tally[k] ?? 0) + 1; }
console.log(`\nOFFENDERS ${bad.length} of ${Object.values(all).reduce((n, o) => n + Object.keys(o).length, 0)} arm-actions`, JSON.stringify(tally)); for (const [id, a, s, B] of bad) console.log(`  ${id.padEnd(10)} ${a.padEnd(10)} ${s}  ${B.join(' · ')}`);
if (process.env.STRIPS) {
  mkdirSync(process.env.STRIPS, { recursive: true });
  const N = +(process.env.N ?? 12);
  for (const id of ids) { const acts = await p.evaluate((id) => window.__acts(id), id); for (const a of Object.keys(acts)) { if (only ? !only.includes(a) : a === 'rest') continue;
    const T = +(process.env.LEN ?? Math.min(acts[a], 0.9)), t0 = +(process.env.T0 ?? 0), times = Array.from({ length: N }, (_, i) => t0 + (T - t0) * (i + 0.5) / N);
    for (const v of (process.env.VIEWS ?? 'fp,side').split(',')) { const u = await p.evaluate(([id, a, t, v, o]) => window.__strip(id, a, t, v, o), [id, a, times, v, { place, asp: process.env.ASPECT ? +process.env.ASPECT : undefined, cols: +(process.env.COLS ?? 6) }]); writeFileSync(`${process.env.STRIPS}/${id}_${a}_${v}${process.env.SUF ?? ''}.jpg`, Buffer.from(u.split(',')[1], 'base64')); } } }
}
await b.close();
