// A drunk bot plays random builds: node tests/soak.mjs <shard> <of> [seconds per place]. Every place, every boss, weapons, relics, modifiers and cards at random.
// It looks for page errors, NaN, health out of range, bodies outside the map, screens nobody can leave, and things that pile up.
import { createRequire } from 'node:module'; import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const [shard, of, secs] = [+(process.argv[2] ?? 0), +(process.argv[3] ?? 1), +(process.argv[4] ?? 9)];
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--js-flags=--expose-gc'] });
const p = await b.newPage({ viewport: { width: 320, height: 180 } }); const errs = new Map(), note = (s) => errs.set(s, (errs.get(s) ?? 0) + 1); let at = 'boot';
p.on('pageerror', (e) => note(`[${at}] ${e.stack?.split('\n').slice(0, 3).join(' < ') ?? e}`)); p.on('console', (m) => { if (m.type() === 'error') note(`[${at}] console: ${m.text().slice(0, 200)}`); });
await p.goto('file://' + resolve('docs/index.html')); await p.waitForFunction(() => window.__SAYO?.loop.fps > 0, null, { timeout: 60000 });
await p.evaluate((seed) => {
  const G = window.__SAYO; let s = seed * 7919 + 1; const R = window.__R = () => ((s = (s * 16807) % 2147483647) / 2147483647), B = window.__bot = { on: false, bad: [], k: {} };
  const st = G.input.state, def = (k, f) => { let v = st[k]; Object.defineProperty(st, k, { configurable: true, get: () => (B.on ? f() : v), set(x) { v = x; } }); };
  for (const [k, q] of [['fire', 0.85], ['jump', 0.06], ['dash', 0.05], ['wave', 0.04], ['sande', 0.02], ['relic', 0.05], ['cycle', 0.02], ['use', 0.1]]) def(k, () => B.k[k] && G.fsm.state === 'playing'), B.k[k] = false, B[`p_${k}`] = q;
  const rr = G.renderer.render.bind(G.renderer); let fr = 0; G.renderer.render = (...a) => { if (++fr % 16 < 2) rr(...a); };   // software GL: draw one frame in eight, play them all
  const mv = [0, 1]; def('move', () => mv);
  const poke = () => { for (const k in B.k) B.k[k] = R() < B[`p_${k}`]; if (R() < 0.2) { mv[0] = R() * 2 - 1; mv[1] = R() * 2 - 1; }
    if (B.on && G.fsm.state === 'playing') { const P = G.player, m = G.mobs.list.filter((m) => m.active && !m.hidden && m.state !== 'dead' && m.state !== 'spawn').sort((a, c) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(c.x - P.x, c.z - P.z))[0]; if (m) { P.yaw = Math.atan2(P.x - m.x, P.z - m.z); P.pitch = Math.atan2(m.y + m.height * 0.6 - P.y - 1.6, Math.hypot(P.x - m.x, P.z - m.z)); } G.run.hp = Math.max(G.run.hp, 5); G.run.stats.revives = 0; }
    if (G.fsm.state === 'levelup') document.querySelectorAll('#cards.on .card')[Math.floor(R() * 3)]?.click(); if (G.fsm.state === 'spin') { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter' })); setTimeout(() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Enter' })), 60); } };
  setInterval(poke, 110);
  let stuck = 0, last = '';
  setInterval(() => { if (!B.on) { stuck = 0; return; } const bad = (x) => { if (B.bad.length < 40) B.bad.push(x); }, fin = (o, ks, n) => { for (const k of ks) if (typeof o[k] === 'number' && !Number.isFinite(o[k])) bad(`${n}.${k} = ${o[k]}`); };
    const r = G.run, P = G.player, H = G.arena.world.half; fin(P, ['x', 'y', 'z', 'vy', 'yaw', 'pitch'], 'player'); fin(r, ['hp', 'xp', 'level', 'barrier', 'relicCd', 'damageDealt', 'kills', 'gold', 't'], 'run'); for (const k in r.stats) if (typeof r.stats[k] === 'number' && Number.isNaN(r.stats[k])) bad(`stats.${k} NaN`);
    if (r.barrier < 0 || r.relicCd < 0) bad(`negative barrier ${r.barrier} / relicCd ${r.relicCd}`); if (Math.abs(P.x) > H + 3 || Math.abs(P.z) > H + 3 || P.y < -12) bad(`player outside: ${P.x.toFixed(0)} ${P.y.toFixed(0)} ${P.z.toFixed(0)} of ${H}`);
    for (const m of G.mobs.list) if (m.active) { fin(m, ['x', 'y', 'z', 'hp', 'maxHp', 'yaw', 'speed', 'dmg'], m.type ?? 'mob'); if (m.state !== 'dead' && (Math.abs(m.x) > H + 25 || Math.abs(m.z) > H + 25 || m.y < -40)) bad(`${m.type ?? 'boss'} ${m.boss ? 'boss' : ''} outside: ${m.x.toFixed(0)} ${m.y.toFixed(0)} ${m.z.toFixed(0)} of ${H} (${m.state})`); if (m.hp > m.maxHp * 1.001) bad(`${m.type} hp ${m.hp} > ${m.maxHp}`); }
    for (const k in G.hazards) if (Array.isArray(G.hazards[k]) && G.hazards[k].length > 600) bad(`hazards.${k}: ${G.hazards[k].length}`);
    const now = G.fsm.state; if (now !== 'playing' && now === last) { if (++stuck > 60) { bad(`stuck in ${now}`); stuck = 0; } } else stuck = 0; last = now; }, 250);
}, shard + 1);
const mem = [], bosses = await p.evaluate(() => window.__SAYO.BOSSES.map((x) => x.id)), places = await p.evaluate(() => window.__SAYO.LOCATIONS.length), jobs = [];
for (let i = 0; i < bosses.length; i++) if (i % of === shard) jobs.push(i);
for (const bi of jobs) {
  at = `${bosses[bi]} @ place ${bi % places}`;
  const info = await p.evaluate(async ({ bi, places }) => {
    const G = window.__SAYO, B = window.__bot, R = window.__R, pick = (a) => a[Math.floor(R() * a.length)]; B.on = false; if (G.fsm.state !== 'playing') G.fsm.go?.('playing');
    G.startRun(pick(['vigil', 'requiem', 'damnation', 'perdition', 'grave'])); const r = G.run, W = G.WEAPONS, by = (s) => Object.keys(W).filter((k) => W[k].slot === s); r.level = 1 + Math.floor(R() * 40);
    G.gotoLoc(bi % places, 1 + bi); for (const s of [1, 2, 3]) { r.owned[s] = [pick(by(s)), pick(by(s))]; r.loadout[s] = r.owned[s][0]; } r.slot = 1 + Math.floor(R() * 3); if (R() < 0.5) r.slot = 3;
    r.pendingLevels = 4; r.temper = { [r.loadout[3]]: Math.floor(R() * 4) }; r.pacts = []; const ids = ['crowns', 'glass', 'legion', 'powder']; if (R() < 0.7) r.pacts.push(pick(ids));
    for (const id of ['judgement', 'chalice', 'censer', 'tincture', 'missiles', 'singular', 'opus', 'blink']) if (R() < 0.2) r.relic = id; r.relic ??= 'blink'; return [r.loadout, r.relic, r.pacts].map((x) => JSON.stringify(x)).join(' ');
  }, { bi, places });
  await p.waitForFunction(() => !window.__SAYO.holding && window.__SAYO.fsm.state === 'playing' && !document.querySelector('#arr.on'), null, { timeout: 25000 }).catch(() => note(`[${at}] never let go of the arrival`));
  await p.evaluate((bi) => { const G = window.__SAYO; window.__bot.on = true; for (let i = 0; i < 14; i++) { const a = i * 0.45, P = G.player; G.spawnMob(['ghoul', 'champion', 'juggernaut'][i % 3], P.x + Math.sin(a) * 9, P.z + Math.cos(a) * 9, {}); } G.summonBoss(bi); }, bi);
  await p.waitForTimeout(secs * 1000);
  await p.evaluate(() => { const G = window.__SAYO; for (const m of G.mobs.list) if (m.active && m.boss) { m.hp = Math.min(m.hp, m.maxHp * 0.45); m.invuln = false; } }); await p.waitForTimeout(secs * 350);   // the second act
  const real = await p.evaluate(() => { const r = window.__SAYO.run; return { dealt: Math.round(r.damageDealt), kills: r.kills, slots: Object.values(r.dmgBySlot).map(Math.round), lvl: r.level, cards: r.picks.length }; });
  await p.evaluate(() => { const G = window.__SAYO; for (const m of G.mobs.list) if (m.active && m.boss) { m.invuln = false; G.damage(m.i, 1e15); } }); await p.waitForTimeout(1300);
  const s = await p.evaluate(() => { const G = window.__SAYO, B = window.__bot; B.on = false; const bad = B.bad.splice(0), i = G.renderer.info; window.gc?.(); return { bad, fps: Math.round(G.loop.fps), geo: i.memory.geometries, tex: i.memory.textures, prog: i.programs.length, heap: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1e6), dmg: G.run.damageDealt, st: G.fsm.state, dom: document.querySelectorAll('*').length }; });
  for (const x of new Set(s.bad)) note(`[${at}] ${x}`); if (!(real.dealt > 0)) note(`[${at}] no damage dealt ${info}`);
  mem.push([s.geo, s.tex, s.heap, s.dom]); console.log(at, info, JSON.stringify({ ...s, bad: s.bad.length, dmg: undefined }), JSON.stringify(real));
}
console.log('memory [geometries, textures, heap MB, DOM nodes]:', mem[0], '->', mem.at(-1));
for (const [e, n] of errs) console.log(`×${n} ${e}`); console.log(errs.size ? `SOAK FAIL ${errs.size}` : 'SOAK OK'); await b.close(); process.exit(errs.size ? 1 : 0);
