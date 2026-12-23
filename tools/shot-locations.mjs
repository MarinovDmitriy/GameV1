// Location screenshots + budgets: NODE_PATH=$(npm root -g) node tools/shot-locations.mjs [locId|all] [--mem] [--noglb]
// Bundles tools/preview-locations.entry.js, renders several views per location into tests/out/locations/,
// prints build time, draw calls / triangles per view, and (with --mem, or by default for "all") runs a
// build → dispose → rebuild cycle checking renderer.info.memory stays flat.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright');

const OUT = 'tests/out/locations';
mkdirSync(OUT, { recursive: true });
const args = process.argv.slice(2), only = args.find((a) => !a.startsWith('--')) || 'all', memCheck = args.includes('--mem') || only === 'all';
const res = await build({ entryPoints: ['tools/preview-locations.entry.js'], bundle: true, format: 'iife', write: false, target: 'es2022', loader: { '.webp': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.glb': 'base64' } });
writeFileSync(`${OUT}/index.html`, `<!doctype html><html><body style="margin:0;background:#000"><script>${res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script></body></html>`);

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/GL Driver Message|GPU stall|Automatic fallback/.test(m.text())) errors.push(m.type() + ': ' + m.text()); });
await page.goto('file://' + resolve(`${OUT}/index.html`) + (args.includes('--noglb') ? '?noglb' : ''));
await page.waitForFunction(() => window.__ready, null, { timeout: 60000 });

// [name, x, y, z, yaw, pitch, actors?] — yaw 0 looks toward -z
const G = 1.8;
const VIEWS = {
  cathedral: [
    ['spawn', 0, 1.65, 34, 0, 0.12, true], ['nave', -2, 1.65, 58, 0.05, 0.18], ['choir', 6, 1.65, -36, 0.05, 0.14], ['onchoir', 8, 4.15, -58, Math.PI + 0.2, 0.05, true], ['mound', 30, 1.65, 12, -1.45, 0.06], ['gallery', 64, 6.15, -4, 1.2, -0.12],
    ['west', -20, 1.65, 28, 1.1, 0.06, true], ['crater', 10, 1.65, -8, 0.35, -0.12], ['south', 4, 1.65, -10, Math.PI + 0.3, 0.12], ['eastback', 70, 1.65, 70, 0.8, 0.08], ['nwcorner', -70, 1.65, -62, Math.PI * 1.25, 0.1], ['up', 0, 1.65, -8, 0.4, 0.7], ['top', 0, 120, 60, 0, -1.15],
  ],
  foundry: [
    ['spawn', 0, 1.65, 30, 0, 0.12, true], ['furnace', 12, 1.65, -46, -0.2, 0.05, true], ['pit', -14, 1.65, 12, -0.85, 0.12], ['runnel', 6, 1.65, -14, 0.25, -0.12], ['gallery', 46, 1.65, 34, -0.5, 0.1], ['back', 0, 1.65, -60, Math.PI, 0.08, true],
  ],
  hangedwood: [
    ['spawn', -6, 1.65, 34, 0, 0.08, true], ['gallows', 7, 4.6, 9, 0.6, 0.12], ['pyre', -10, 1.65, -15, 0, 0, true], ['chapel', 30, 2.2, 0, 0, 0.1], ['graves', 22, 1.65, 46, 0.1, 0.02], ['path', -26, 1.65, 32, -0.6, 0.08],
  ],
  ossuary: [
    ['wide', 0, 1.65, 60, 0, 0.06, true], ['ceiling', 10, 1.65, 30, 0.3, 0.7], ['props', 30, 1.65, 30, Math.PI * 0.25, -0.05, true], ['floor', 7, 1.65, 14, 0.5, -0.4],
    ['island', 1, 2.15, 19, 0, 0.12], ['causeway', 0, 2.15, 48, 0, 0.0], ['water', 14, 1.65, 34, 0.6, -0.1], ['apse', 0, 2.65, 62, Math.PI, 0.05], ['apse-in', 0, 2.75, 71, Math.PI, 0.02],
    ['tomb', 32, 2.65, 61, Math.PI, 0.05], ['tomb-in', 32, 2.75, 72, Math.PI - 0.5, -0.1], ['gallery', 66, 4.15, 66, Math.PI * 0.25, -0.08], ['podium', -40, 2.65, 68, Math.PI * 0.5, 0.08], ['corner', -52, 1.65, 52, Math.PI * 0.75, 0.05],
    ['q-ne', 28, 1.65, -28, -Math.PI * 0.25, 0], ['q-nw', -28, 1.65, -28, Math.PI * 0.25, 0], ['q-sw', -28, 1.65, 28, Math.PI * 0.75, 0], ['q-se', 28, 1.65, 28, -Math.PI * 0.75, 0], ['fall', 10, 1.65, -12, -0.5, 0.25], ['dome', 0, 2.15, 12, 0, 1.0],
  ],
  throne: [
    ['spawn', 0, 1.65, 40, 0, 0.12, true], ['door', 3, 1.65, 74, 0.02, 0.1], ['foot', 5, 1.65, -24, 0.08, 0.28], ['throne', -8, 6.65, -54, -0.45, 0.25], ['back', 2, 6.65, -58, Math.PI + 0.1, -0.05, true], ['tribunal', -24, 1.65, 22, 1.35, 0.08],
    ['tiers', 73, 5.15, 20, 1.2, -0.05, true], ['aisle', 46, 1.65, -34, Math.PI + 0.25, 0.1], ['up', -8, 1.65, 10, 0.5, 0.75], ['side', 30, 1.65, -52, 1.0, 0.15], ['corner', -72, 1.65, 72, -0.8, 0.12], ['south', -10, 1.65, 6, Math.PI - 0.2, 0.18],
  ],
  coven: [
    ['spawn', 0, 1.65, 47, 0, 0.2, true], ['centre', 4, 1.65, 12, 0.05, 0.22, true], ['altar', 5, 1.65, -40, 0.12, 0.42], ['corner', -40, 1.65, 34, Math.PI * 0.72, 0.12], ['south', -6, 1.65, 4, Math.PI - 0.15, 0.18], ['side', 30, 1.65, -10, -1.35, 0.14],
    ['up', 0, 1.65, 30, 0, 0.85], ['high', 66, 14, 66, Math.PI * 0.25, -0.2], ['ne', 34, 1.65, -34, -Math.PI * 0.25, 0.14], ['floor', 0, 9, 24, 0, -0.45],
  ],
  default: [
    ['wide', 0, 1.65, 60, 0, 0.06, true], ['ceiling', 10, 1.65, 30, 0.3, 0.95], ['wall', -50, 1.65, -56, Math.PI * 0.75, 0.12], ['props', 30, 1.65, 30, Math.PI * 0.25, -0.05, true],
    ['floor', 6, 1.65, 12, 0.5, -0.55], ['corner', -40, 1.65, 40, Math.PI * 1.75 - Math.PI, 0.05], ['back', 0, 1.65, -60, Math.PI, 0.08, true], ['high', 66, 4.65, 66, Math.PI * 0.25, -0.12],
  ],
};
// the great church: nave from the west door, choir, crossing, transept, the four halls, the galleries, the vault
VIEWS.monastery = [
  ['wide', 0, 1.65, 44, 0, 0.16, true], ['west', 2, 1.65, 74, 0, 0.2], ['choir', -3, 1.65, -40, 0, 0.2], ['altarfront', 1.6, 4.65, -57.6, 0.25, 0.0], ['altar', 6, 4.65, -57.6, 0.55, 0.12], ['crossing', 8, 1.65, 10, 0.7, 0.35], ['vault', 0, 1.65, 22, 0, 1.0],
  ['back', 0, 3.65, -54, Math.PI, 0.12, true], ['transept', -30, 1.65, 4, -Math.PI / 2, 0.14], ['tribune', 74, G + 1.65, 4, Math.PI / 2, 0.08], ['aisle', 19, 2.1, 76, 0.05, 0.08],
  ['angel', 18.5, 3.65, -49.5, -0.62, 0.05], ['organ', -60, 1.65, 3, Math.PI / 2, 0.22], ['stairs', 60, 1.65, 46, -Math.PI / 2, 0.02], ['door', 0, 1.65, 62, Math.PI, 0.3],
  ['breach', -44, 1.65, 34, Math.PI * 0.9, 0.2], ['breachin', -70, 1.65, 74, -0.8, 0.2], ['lady', 36, 1.65, -36, -0.68, 0.06], ['script', -43, 2.1, -29, 0.45, 0.04], ['font', 33, 1.65, 44, -1.75, 0.03], ['gallery', 75, G + 1.65, 76, 0.35, -0.08],
];
// climbs that must work without jumping: [from x, z, to x, z, height to reach]
const WALKS = {
  cathedral: [[33, 4, 64, 4, 4.5], [0, -44, 2, -62, 2.5], [38, -62, 20, -62, 2.5], [-50, -6, -50, -26, 3.25], [-46, 28, -46, 46, 2.75]],
  coven: [[11, -46, 11, -56.4, 3], [50, 10, 70, 10, 1], [10, 50, 10, 70, 1]],
  throne: [[0, -30, 0, -58, 5], [-30, -60, -12, -58, 5], [44, 5, 74, 7.5, 4], [-44, -15.4, -74, -15.4, 4]],
};
// the frozen cloister: court, arcade and column close-ups, the walk, the four quarters
VIEWS.cloister = [
  ['wide', 0, 1.65, 60, 0, 0.1, true], ['centre', 6, 1.65, 32, 0.18, 0.18], ['centre2', -4, 1.65, 21, -0.2, 0.3], ['sky', 10, 1.65, 30, 0.3, 0.8], ['floor', 6, 1.65, 20, 0.5, -0.45],
  ['arcade', 24, 1.65, 50, Math.PI * 0.94, 0.12], ['arcade2', 40, 1.65, 58, Math.PI * 1.3, 0.12], ['column', 27, 2.65, 62.5, Math.PI * 1.05, 0.05], ['walk', -56, 2.65, 72, -Math.PI / 2, 0.08], ['walk2', 72, 2.65, 40, 0.25, 0.25], ['vault', 30, 2.65, 72, 0.6, 0.9], ['corner', 71, 2.65, 71, 0.78, 0.0], ['niche', 45, 2.65, 70, Math.PI, 0.12],
  ['q-ne', 17, 1.65, -17, -Math.PI * 0.25, 0.05], ['q-nw', -18, 1.65, -24, Math.PI * 0.33, 0.02], ['q-sw', -17, 1.65, 20, Math.PI * 0.75, 0.05], ['q-se', 30, 1.65, 24, Math.PI * 1.15, 0.02], ['hilltop', 32, 4.65, -32, Math.PI * 0.75, -0.05], ['tower', -38, 1.65, 18, Math.PI, 0.16], ['sepulchre', 38, 2.15, 33, Math.PI, 0.0], ['back', 0, 1.65, -60, Math.PI, 0.08, true],
];
// where the player may stand while straight-line pursuers come from everywhere (real mob steering, see __chase)
const CHASE = {
  default: [[0, 5], [0, 40], [-35, -5], [35, 5]],
  monastery: [[0, 30], [0, 0], [0, -58], [20, 45], [45, 39], [75, 20], [75, 60], [74, 0], [-50, -45], [45, -42], [-58, 62], [-76, 30], [20, -66]],
  cathedral: [[0, 5], [0, 40], [-35, -5], [35, 5], [65, 4], [66, 17], [0, -60]], throne: [[0, 5], [0, 40], [-35, -5], [35, 5], [0, -57], [72, 10], [-60, 40]], coven: [[0, 0], [37, 15], [66, 12], [10, -57], [-60, 60], [0, 72]],
};
const ids = only === 'all' ? await page.evaluate(() => window.__locs) : [only];
for (const id of ids) {
  const info = await page.evaluate((id) => window.__build(id), id);
  await page.waitForTimeout(1500);   // PBR image decode
  const reach = await page.evaluate(() => window.__reach());
  console.log(`${id}: build ${info.ms} ms, pockets ${reach.pockets}/${reach.free} cells ${reach.pockets ? JSON.stringify(reach.sample) : ''}, colliders ${info.colliders}, torches ${info.torches}, candles ${info.candles}, spawn ${JSON.stringify(info.spawn)}`);
  for (const [x0, z0, x1, z1, h] of WALKS[id] ?? []) { const w = await page.evaluate((a) => window.__walk(...a), [x0, z0, x1, z1]), ok = w.left < 1 && w.y >= h - 0.3; console.log(`  climb (${x0},${z0}) -> (${x1},${z1}): y ${w.y} ${ok ? 'ok' : 'STUCK ' + JSON.stringify(w)}`); if (!ok) errors.push('climb failed in ' + id); }
  if (process.argv.includes('--chase')) for (const [x, z] of CHASE[id] ?? CHASE.default) console.log(`  chase (${x}, ${z}):`, JSON.stringify(await page.evaluate(([x, z]) => window.__chase(x, z), [x, z])));
  if (args.includes('--bench')) {   // frame cost of three views; --profile adds the cost of each mesh
    for (const [n, ...v] of [['nave', 0, 1.65, 34, 0, 0.1], ['transept', -30, 1.65, 4, -Math.PI / 2, 0.14], ['back', 0, 3.65, -54, Math.PI, 0.12]]) {
      console.log(`  bench ${n}:`, JSON.stringify(await page.evaluate((v) => window.__bench(...v), v)));
      if (args.includes('--profile')) console.log(JSON.stringify(await page.evaluate((v) => window.__profile(...v), v)).replaceAll('],[', ']\n['));
    }
    continue;
  }
  let maxCalls = 0, maxTris = 0;
  for (const [name, x, y, z, yaw, pitch, act] of VIEWS[id] ?? VIEWS.default) {
    const r = await page.evaluate((a) => window.__view(...a), [x, y, z, yaw, pitch, !!act]);
    maxCalls = Math.max(maxCalls, r.calls); maxTris = Math.max(maxTris, r.tris);
    await page.screenshot({ path: `${OUT}/${id}-${name}.png` });
  }
  if (args.includes('--meshes')) console.log(JSON.stringify(await page.evaluate(() => { const o = []; window.__scene.traverse((m) => { if (m.isMesh && m.geometry) { const g = m.geometry, t = (g.index ? g.index.count : g.attributes.position.count) / 3 * (m.isInstancedMesh ? m.count : 1); o.push([Math.round(t / 1000), m.count ?? 1, m.name || m.material.type, m.material.color?.getHexString()]); } }); return o.sort((a, b) => b[0] - a[0]).slice(0, 14); })));
  console.log(`  max draw calls ${maxCalls}, max tris ${(maxTris / 1000).toFixed(1)}k, memory ${JSON.stringify(await page.evaluate(() => window.__mem()))}`);
}
if (memCheck) {
  const seq = [];
  for (let c = 0; c < 3; c++) for (const id of ids) { await page.evaluate((id) => window.__build(id), id); await page.evaluate(() => window.__view(0, 1.65, 40, 0, 0.1)); seq.push([id, await page.evaluate(() => window.__mem())]); }
  await page.evaluate(() => window.__dispose()); await page.evaluate(() => window.__view(0, 1.65, 40, 0, 0.1));
  seq.push(['(empty)', await page.evaluate(() => window.__mem())]);
  for (const [id, m] of seq) console.log(`  mem after ${id.padEnd(10)} geometries ${m.geometries} textures ${m.textures} programs ${m.programs}`);
  const a = seq.slice(0, ids.length).map(([, m]) => m.geometries + '/' + m.textures).join(' '), b = seq.slice(ids.length * 2, ids.length * 3).map(([, m]) => m.geometries + '/' + m.textures).join(' ');
  console.log(a === b ? `MEMORY FLAT (cycle 1 == cycle 3: ${a})` : `MEMORY GROWS: ${a}  vs  ${b}`);
}
await browser.close();
if (errors.length) { console.error('PAGE ERRORS:\n' + [...new Set(errors)].slice(0, 20).join('\n')); process.exit(1); }
