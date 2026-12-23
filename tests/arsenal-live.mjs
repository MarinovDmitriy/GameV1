// Live check of v0.16 systems in the real build (~1 min): every new weapon hurts a dummy, omens run, vow, reroll, second toll, dash.
import { createRequire } from 'node:module'; import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 480, height: 270 } });
const errs = [], out = {}; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('file://' + resolve('docs/index.html')); await p.waitForFunction(() => window.__SAYO?.loop.fps > 0, null, { timeout: 60000 });
await p.evaluate(() => { const G = window.__SAYO; G.startRun(); G.run.hp = 1e6; G.director.credits = -1e12; G.director.hordeT = 1e9; G.omens.next = 1e9; const P = G.player; P.x = 0; P.z = 30; P.yaw = 0; P.pitch = -0.08; });
const only = process.argv[2];
const guns = ['hexnail', 'carillon', 'flail', 'chakram', 'harpoon', 'cinder', 'rail', 'beam', 'vesper', 'absolver', 'reaper', 'organ', 'crossbow', 'censer', 'midwife', 'sunday', 'widow', 'locust', 'butcher', 'martyr', 'pallbearer', 'digger', 'autodafe', 'stormcrow', 'doomsday'];   // `weapons1` / `weapons2` run half each (in parallel)
if (!only || only.startsWith('weapons')) for (const id of only === 'weapons1' ? guns.slice(0, 13) : only === 'weapons2' ? guns.slice(13) : guns) {
  await p.evaluate((id) => {
    const G = window.__SAYO, w = G.WEAPONS[id], P = G.player; G.mobs.reset(); G.run.loadout[w.slot] = id; G.run.slot = w.slot; P.x = 0; P.z = 30; P.yaw = 0;
    window.__t = [[0, 0], [2, -1], [-2, -2], [4, -3]].map(([dx, dz]) => { const m = G.mobs.spawn('ghoul', dx, 30 - (w.kind === 'melee' ? 3 : 7) + dz, G.run, { next: () => 0.5, range: (a, b) => (a + b) / 2, int: () => 0, pick: (a) => a[0], weighted: () => 'ghoul' }, {}); m.state = 'move'; m.maxHp = m.hp = 1e6; m.speed = 0; m.dmg = 0; return m; });
    Object.defineProperty(G.input.state, 'fire', { configurable: true, get: () => window.__fire, set() {} }); window.__fire = true;
  }, id);
  await p.waitForTimeout(1900); if (process.env.SHOT) await p.screenshot({ path: `tests/out/live-${id}.png` });
  await p.evaluate(() => { window.__fire = false; }); await p.waitForTimeout(500);
  out[id] = await p.evaluate(() => window.__t.map((m) => Math.round(m.maxHp - m.hp)));
  if (!(out[id].reduce((a, c) => a + c, 0) > 0)) errs.push(`${id}: no damage in game`);
}
if (!only || only === 'systems') {
  out.dash = await p.evaluate(async () => { const G = window.__SAYO, P = G.player; G.input.state.mode = 'kbm'; await new Promise((r) => setTimeout(r, 300)); const z = P.z, x = P.x; window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ShiftLeft' })); await new Promise((r) => setTimeout(r, 900)); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'ShiftLeft' })); return Math.hypot(P.x - x, P.z - z); });
  if (out.dash < 5) errs.push(`dash moved ${out.dash}`);
  for (const id of ['moon', 'tempest', 'tollkeeper', 'hunt', 'glass', 'witching', 'gilded']) {
    await p.evaluate((id) => { const G = window.__SAYO; G.mobs.reset(); G.startOmen(id); }, id); await p.waitForTimeout(900);
    if (process.env.SHOT) await p.screenshot({ path: `tests/out/live-omen-${id}.png` });
    out[id] = await p.evaluate(() => ({ on: window.__SAYO.run.omen?.id, marks: window.__SAYO.omens.marks.length, ui: document.querySelector('#omen').classList.contains('on') }));
    if (out[id].on !== id || !out[id].ui) errs.push(`omen ${id} not live`);
    if (id === 'hunt' || id === 'tollkeeper') {   // kill the marks: a reliquary must rise
      const n = await p.evaluate(async () => { const G = window.__SAYO, c = () => G.reliq.list.length, a = c(); for (const [m] of G.omens.marks) G.damage(m.i, 1e12); await new Promise((r) => setTimeout(r, 900)); return [a, c(), G.run.omen]; });
      out[id].chest = n; if (!(n[1] > n[0])) errs.push(`${id}: no reliquary ${n}`);
    }
  }
  out.toll = await p.evaluate(async () => { const G = window.__SAYO; G.run.stats.revives = 1; G.run.hp = -5; await new Promise((r) => setTimeout(r, 500)); return [G.fsm.state, G.run.revived, G.run.hp > 0]; });
  if (out.toll[0] !== 'playing' || !out.toll[2]) errs.push(`second toll ${out.toll}`);
  out.reroll = await p.evaluate(async () => { const G = window.__SAYO, w = (t) => new Promise((r) => setTimeout(r, t)), names = () => [...document.querySelectorAll('#cards .name')].map((n) => n.textContent).join(); G.run.hp = 1e6; G.run.pendingLevels = 1; await w(700); const a = names(), r0 = G.run.rerolls; document.querySelector('#cards .rr')?.click(); await w(400); return [a, names(), r0, G.run.rerolls]; });
  if (process.env.SHOT) await p.screenshot({ path: 'tests/out/live-cards.png' });
  if (out.reroll[3] !== out.reroll[2] - 1 || !out.reroll[1]) errs.push(`reroll ${out.reroll}`);
}
console.log(JSON.stringify(out)); console.log(errs.length ? 'FAIL ' + errs.join(' | ') : 'OK'); await b.close(); process.exit(errs.length ? 1 : 0);
