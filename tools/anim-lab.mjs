// Animation laboratory (page: anim-lab.entry.js, the game's own AI and renderer in fixed steps on an empty floor).
//   NODE_PATH=$(npm root -g) node tools/anim-lab.mjs walk [regex]      table: foot slip, steps/s, playback rate, lowest point of the feet
//   … strikes [regex]                                                  table: moment of the visual strike against the moment the blow lands
//   … film [regex]                                                     contact sheets walk / attack / death (bosses: both phases, OUT=dir)
//   … feet [regex]                                                    large strips of one stride, side / front / low at the soles against the floor grid (PHASE, OUT)
//   WAY=left|right|back for walk and feet: a boss circling the player or giving ground instead of coming on
//   CLIPS=a,b … clips ^type$                                          contact sheet of raw clips, spare ones included (FROM / TO seconds, N frames, A angle)
//   EVAL='js' before any mode: change __SK (configs) or __MANNER on the page
//   CLIP=a,b … speeds boss_choir                                      speed of the hands, weapon, head in every frame of a clip
//   DIST=5,9 … eye ^type$                                              the moments around the damage from the player's eye
//   CLIP=a T=0.5 BONES=arm … pose boss_choir                          where the bones are in one frame of a clip (for forge.js)
//   … info [regex]                                                     bones and clips of every rig
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { build } from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright');
const [mode = 'walk', rx = '.'] = process.argv.slice(2), only = new RegExp(rx), OUT = resolve(process.env.OUT ?? 'tests/out/anim'); mkdirSync(OUT, { recursive: true });
const res = await build({ entryPoints: ['tools/anim-lab.entry.js'], bundle: true, format: 'iife', write: false, target: 'es2022', loader: { '.glb': 'base64', '.webp': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.woff2': 'dataurl' } });
writeFileSync(`${OUT}/index.html`, `<!doctype html><html><body>\n<script>${res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script></body></html>`);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 320, height: 300 } }), errs = [];
page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (/error|warning/.test(m.type()) && !/ReadPixels|GPU stall/.test(m.text())) errs.push(m.text()); });
if (mode === 'clips' || process.env.ALLCLIPS) await page.addInitScript(() => { window.__allClips = true; });
await page.goto('file://' + resolve(`${OUT}/index.html`));
const need = await page.evaluate(() => window.__need); for (let i = 0; i < 120; i++) { if (await page.evaluate(() => window.__ready()) >= need) break; await page.waitForTimeout(500); }
if (process.env.EVAL) await page.evaluate(process.env.EVAL);
if (process.env.TRACE) await page.evaluate(() => { window.__trace = true; });   // strikes: every frame (time, clip t, previous clip t, fade, legs layer, legs yaw, hand speed, move t)
if (process.env.FAR) await page.evaluate(() => { window.__far = true; });
const mobs = (await page.evaluate(() => window.__mobs)).filter((t) => only.test(t)), bosses = (await page.evaluate(() => window.__bosses)).filter((t) => only.test(t) && t !== 'wyrm');
const f = (v, n = 2) => (v == null ? '   –' : v.toFixed(n)).padStart(6), row = (...a) => console.log(a.join(' '));
if (mode === 'info') console.log(JSON.stringify(Object.fromEntries(Object.entries(await page.evaluate(() => window.__info())).filter(([k]) => only.test(k)))));
if (mode === 'lang') for (const t of [...mobs, ...bosses]) row(t.padEnd(12), JSON.stringify(await page.evaluate(([t, b]) => window.__lang(t, { boss: b }), [t, bosses.includes(t)])));
if (mode === 'rigs') for (const r of await page.evaluate(() => window.__rigs())) row(...r);
if (mode === 'limbs') for (const r of await page.evaluate((r) => window.__limbs(r), rx)) row(...r);
if (mode === 'jr') for (const r of await page.evaluate((r) => window.__jr(r), rx)) row(...r);
if (mode === 'strides') for (const r of await page.evaluate(() => window.__strides())) if (only.test(r[0])) row(...r);
if (mode === 'pose') for (const r of await page.evaluate(([t, c, f, b]) => window.__pose(t, c, f, b), [rx, process.env.CLIP, +(process.env.T ?? 0), process.env.BONES ?? '.'])) row(...[r].flat());
if (mode === 'speeds') for (const cl of process.env.CLIP.split(',')) { const r = await page.evaluate(([t, c]) => window.__speeds(t, c), [rx, cl]); if (r) row(cl.padEnd(10), 'blow at', r.imp.toFixed(2), ' per 1/30 s:', r.v.join(' ')); }
if (mode === 'soles') for (const [i, q] of (await page.evaluate(([t, c]) => window.__soles(t, c), [rx, process.env.CLIP])).entries()) row(String(i).padStart(3), ...q.map((v) => v.map((x) => f(x, 3)).join('')));
if (process.env.WAY) await page.evaluate((w) => { window.__way = w; }, process.env.WAY);
if (mode === 'walk') {
  row('creature       case   clip        speed   slip%  step/s   rate  footY  plant%  on%   (slip% also counts a sole that skims; plant% only one that lies on the floor, on% = how often one does)');
  const line = (n, c, r) => r && row(n.padEnd(14), c.padEnd(6), r.clip.padEnd(9), f(r.spd), f(r.slip == null ? null : r.slip * 100, 0), f(r.sps, 1), f(r.rate), f(r.footY), f(r.plant == null ? null : r.plant * 100, 0), f(r.duty * 100, 0));
  for (const t of mobs.filter((x) => !/gazer|weeper/.test(x))) for (const [c, o] of [['', {}], ...(process.env.ALL ? [['slow', { slow: 0.35 }], ['fast', { fast: 1.7 }], ['chill', { fast: 0.55 }]] : [])]) line(t, c, await page.evaluate(([t, o]) => window.__walk(t, o), [t, o]));
  for (const t of bosses) for (const [c, o] of [['I', {}], ['II', { phase: 2 }]]) line(t, c, await page.evaluate(([t, o]) => window.__walk(t, { ...o, boss: true }), [t, o]));
}
if (mode === 'strikes') {
  row('creature       move            hits   pop  top   snap  offset of the visual strike from the planned blow, s (speed, heights/s; nearest hazard from it)');
  const line = (n, mv, r) => r && row(...(process.env.JUMPS ? [JSON.stringify(r.jumps), '\n'] : []), ...(r.trace.length ? [r.trace.join('\n'), '\n'] : []), ...(process.env.WIND ? [r.wind ? `still ${(r.wind[0] * 100).toFixed(0).padStart(3)}% mean ${r.wind[1].toFixed(2)} blow ${r.wind[2].toFixed(2)}s ` : 'no wind-up'.padEnd(34)] : []), n.padEnd(14), mv.padEnd(16), String(r.hits).padStart(3), f(r.pop, 1), f(r.top, 1), f(r.snap, 1), ' ', r.off.slice(0, 9).map((o) => (o ? `${o[0] >= 0 ? '+' : ''}${o[0].toFixed(2)}(${o[1].toFixed(1)};${o[2] ?? '–'})` : '–')).join(' '));
  if (only.test('wraith')) await page.evaluate(() => { window.__eye = 1; });
  const REACH = { acolyte: 16, priest: 15, wraith: 7, gazer: 9, weeper: 15 };
  for (const t of mobs) for (let s = 1; s <= +(process.env.N ?? 3); s++) line(t, '#' + s, await page.evaluate(([t, o]) => window.__strikes(t, o), [t, { dist: REACH[t] ?? 1.6, seed: s * 7, sec: 2.6 }]));
  for (const t of bosses) for (const ph of (process.env.PHASE ?? '1,2').split(',').map(Number)) for (const mv of [...await page.evaluate(([t, ph]) => window.__moves(t, ph), [t, ph]), ...(ph === 2 ? ['turn'] : [])]) line(`${t} ${ph}`, mv, await page.evaluate(([t, o]) => window.__strikes(t, o), [t, { boss: true, phase: mv === 'turn' ? 1 : ph, move: mv, dist: 8, sec: 6 }]));
}
const sheet = (rows, out, w = 200, h = 188) => execFileSync('python3', ['-c', `import sys, json
from PIL import Image, ImageDraw
R=json.loads(sys.stdin.read()); n=max(len(r[1]) for r in R); w,h=int(sys.argv[2]),int(sys.argv[3])
W=Image.new('RGB',(n*w,len(R)*h)); d=ImageDraw.Draw(W)
for j,(name,fs) in enumerate(R):
  for i,f in enumerate(fs): W.paste(Image.open(f).resize((w,h)),(i*w,j*h))
  d.text((4,j*h+3),name,fill=(255,230,120))
W.save(sys.argv[1], quality=88)`, out, String(w), String(h)], { input: JSON.stringify(rows) });
if (mode === 'feet') for (const t of [...mobs, ...bosses]) for (const ph of (process.env.PHASE ?? '1').split(',').map(Number)) {
  const boss = bosses.includes(t), rows = [];
  for (const [nm, v] of [['side', { a: Math.PI / 2, d: 1.65, up: 0.45, look: 0.45 }], ['front', { a: 0.35, d: 1.9, up: 0.6, look: 0.5 }], ['soles', { a: Math.PI / 2, d: 0.95, up: 0.16, look: 0.16 }]]) {
    await page.evaluate(([t, o]) => window.__spawn(t, o), [t, { boss, phase: ph, dist: 14 }]); await page.evaluate(() => window.__run(1.5, true)); const r = [];
    for (let i = 0; i < 9; i++) { await page.evaluate((s) => window.__run(s, true), +(process.env.STEP ?? 0.15)); await page.evaluate((v) => window.__shot(v), v); const p = `${OUT}/_e${rows.length}_${i}.png`; await page.screenshot({ path: p }); r.push(p); }
    rows.push([nm, r]);
  }
  sheet(rows, `${OUT}/feet_${t}_${ph}${process.env.WAY ? '_' + process.env.WAY : ''}.jpg`, 220, 206); console.log('feet', t, ph);
}
if (mode === 'clips') {
  const t = mobs[0], rows = [], n = +(process.env.N ?? 10);
  for (const c of process.env.CLIPS.split(',')) { const i = await page.evaluate(([t, c]) => window.__pose(t, c, 0), [t, c]); if (!i) { console.log('no clip', c); continue; } const a = +(process.env.FROM ?? 0), b = Math.min(i[0], +(process.env.TO ?? 99)), r = []; for (let k = 0; k < n; k++) { await page.evaluate(([t, c, x, v]) => { window.__pose(t, c, x); window.__shot(v); }, [t, c, a + (b - a) * k / (n - 1), { a: +(process.env.A ?? 0.75), d: +(process.env.D ?? 2.1) }]); const p = `${OUT}/_c${rows.length}_${k}.png`; await page.screenshot({ path: p }); r.push(p); } rows.push([`${c} ${a.toFixed(2)}-${b.toFixed(2)} imp ${i[1]?.toFixed(2)}`, r]); }
  sheet(rows, `${OUT}/clips_${t}.jpg`);
}
if (mode === 'eye') {   // DIST=8 SEEDS=3: the third of a second before and after a blow that is dealt on contact, from the player's eye (− / + = s from the damage)
  const rows = []; await page.evaluate(() => { window.__eye = 1; });
  for (const t of mobs) for (let s = 1; s <= +(process.env.SEEDS ?? 3); s++) for (const d of (process.env.DIST ?? '7').split(',').map(Number)) {
    const go = async () => { await page.evaluate(([t, o]) => window.__spawn(t, o), [t, { dist: d, seed: s * 7 }]); await page.evaluate(() => { window.__run(0.33); window.__set({ mob: { cd: 0 } }); }); }, now = () => page.evaluate(() => window.__state().t);
    await go(); let hit = null; for (let i = 0; i < 150 && hit === null; i++) { await page.evaluate(() => window.__run(1 / 60)); const e = await page.evaluate(() => window.__ev()); if (e.length) hit = e[0][0]; } if (hit === null) { console.log(t, 'seed', s, 'dist', d, 'no hit'); continue; }
    await go(); while (await now() < hit - 0.31) await page.evaluate(() => window.__run(1 / 60)); const r = [], log = [];
    for (let i = 0; i < 12; i++) { const p = `${OUT}/_e${rows.length}_${i}.png`; await page.evaluate(() => window.__shotEye()); await page.screenshot({ path: p }); r.push(p); const q = await page.evaluate(() => window.__state()); log.push(`${(q.t - hit).toFixed(2)}:${q.ct}`); await page.evaluate(() => window.__run(3 / 60)); }
    rows.push([`d ${d} hit at frame ${log.findIndex((x) => parseFloat(x) >= -0.005) + 1}`, r]); console.log(t, 'seed', s, 'dist', d, 'hit', hit.toFixed(2), 'clip time at', log.join(' '));
  }
  sheet(rows, `${OUT}/eye.jpg`);
}
if (mode === 'film') {
  let shotN = 0; const snap = async (view) => { await page.evaluate((v) => window.__shot(v), view); const p = `${OUT}/_f${shotN++ % 400}.png`; await page.screenshot({ path: p }); return p; };
  const run = (s, chase = false) => page.evaluate(([s, c]) => window.__run(s, c), [s, chase]), set = (o) => page.evaluate((o) => window.__set(o), o), spawn = (t, o) => page.evaluate(([t, o]) => window.__spawn(t, o), [t, o]);
  const strip = async (n, dt, view, chase) => { const r = []; for (let i = 0; i < n; i++) { await run(dt, chase); r.push(await snap(view)); } return r; };
  const N = +(process.env.FRAMES ?? 10), SEC = process.env.MOVES?.split(',');
  for (const t of mobs) {
    const rows = [], fly = /gazer|weeper/.test(t), wide = /bloater/.test(t) ? { d: 2.6 } : fly ? { d: 3.4, up: 0.9 } : {}, reach = { acolyte: 16, priest: 15, wraith: 7, gazer: 9, weeper: 15 }[t] ?? 1.6;
    await spawn(t, {}); await run(1, true); rows.push(['walk', await strip(N, 0.1, wide, true)]);
    await spawn(t, {}); await run(0.8, true); rows.push(['walk front', await strip(N, 0.1, { ...wide, a: 0.12 }, true)]);
    if (process.env.RAMP) for (const [f, g] of [[0.5, 1], [1, 0.5]]) { await spawn(t, { fast: f, dist: 40 }); await run(1.2, true); await page.evaluate((k) => window.__set({ mob: { speed: window.__speedOf() * k } }), g / f); rows.push([`gait change ${f} > ${g}`, await strip(14, 0.05, wide, true)]); }   // RAMP=1: from one gait into the other
    await spawn(t, { dist: 5 }); await page.evaluate(() => { const L = 0; window.__set({ mob: { rootT: 99 } }); }); await run(1); rows.push(['idle', await strip(N, 0.35, { ...wide, a: 0.3 })]);
    await spawn(t, { dist: reach }); await run(0.3); await set({ mob: { cd: 0 } }); rows.push(['attack', await strip(N, { warden: 0.17, acolyte: 0.18, priest: 0.15, champion: 0.14, juggernaut: 0.17, weeper: 0.17, bloater: 0.1 }[t] ?? 0.09, { ...wide, y: fly || t === 'wraith' ? undefined : 0, ...(t === 'wraith' ? { d: 2.8 } : {}) })]);
    await spawn(t, { dist: 5 }); await page.evaluate(() => window.__set({ mob: { rootT: 99 } })); await run(1); await page.evaluate(() => window.__hit()); rows.push(['hit', await strip(5, 0.05, { ...wide, a: 0.6 })]);
    await page.evaluate(() => window.__kill()); rows.push(['death', await strip(N, t === 'bloater' ? 0.045 : fly ? 0.09 : 0.2, { ...wide, still: true })]);
    sheet(rows, `${OUT}/${t}.jpg`); console.log('film', t);
  }
  for (const t of bosses) {
    const V = { d: 2.0, up: 0.8 };
    for (const ph of (process.env.PHASE ?? '1,2').split(',').map(Number)) {
      const rows = [], sp = async (o = {}) => { await spawn(t, { boss: true, phase: ph, dist: 14, ...o }); await run(0.5); };
      if (!SEC) { await sp(); await run(0.7, true); rows.push(['walk', await strip(N, 0.12, V, true)]); }
      const mv = SEC ?? (await page.evaluate(([t, ph]) => window.__moves(t, ph), [t, ph])).slice(0, 9);
      if (ph === 1 && !SEC) { await sp({ dist: 5 }); rows.push(['idle', await strip(N, 0.4, { ...V, a: 0.3 })]); }
      for (const k of mv) { await sp({ dist: 8 }); if (k === 'turn') { await sp({ dist: 8, phase: 1 }); await set({ mob: { hp: 1 } }); rows.push([k, await strip(N, +(process.env.STEP ?? 0.16), { ...V, a: 0.5 })]); continue; } if (k === 'death') { await page.evaluate(() => window.__kill()); rows.push([k, await strip(N, 0.3, { ...V, still: true })]); continue; } await set({ boss: { move: k, mt: 0, mv: {} } }); rows.push([k, await strip(N, +(process.env.STEP ?? 0.16), { ...V, a: 0.5 })]); }
      if (ph === 2 && !SEC) { await sp({ dist: 8, phase: 1 }); await set({ mob: { hp: 1 } }); rows.push(['turn', await strip(N, 0.3, { ...V, a: 0.5 })]); await sp({ dist: 8 }); await page.evaluate(() => window.__kill()); rows.push(['death', await strip(N, 0.3, { ...V, still: true })]); }
      sheet(rows, `${OUT}/${t}_${ph}.jpg`); console.log('film', t, ph);
    }
  }
}
console.log(errs.length ? 'ERRORS ' + [...new Set(errs)].slice(0, +(process.env.ERRS ?? 6)).join(' | ') : 'no page errors'); await browser.close();
