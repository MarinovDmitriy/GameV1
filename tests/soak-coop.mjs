// Two drunk bots, host and client, through every boss: node tests/soak-coop.mjs [shard] [of] [seconds]. Looks for errors on either side, NaN, and bosses or cards the partner is left alone with.
import { createRequire } from 'node:module'; import { resolve } from 'node:path';
const require = createRequire(import.meta.url), { chromium } = require('playwright'), { PeerServer } = require('peer');
const [shard, of, secs] = [+(process.argv[2] ?? 0), +(process.argv[3] ?? 1), +(process.argv[4] ?? 6)];
const PORT = 9900 + (process.pid % 700), server = PeerServer({ port: PORT, path: '/', host: '127.0.0.1' });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--disable-features=WebRtcHideLocalIpsWithMdns'] });
const errs = new Map(), note = (s) => { if (!errs.has(s)) console.log('  !', s.slice(0, 700)); errs.set(s, (errs.get(s) ?? 0) + 1); }; let at = 'boot';
async function open(name, q = '') {
  const p = await (await b.newContext({ viewport: { width: 320, height: 180 } })).newPage();
  p.on('pageerror', (e) => note(`[${name} · ${at}] ${(e.stack ?? String(e)).split('\n').slice(0, 5).join(' < ')}`)); p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && /error|FSM|Cannot|undefined|NaN/i.test(m.text()) && !/WebSocket|net::|favicon|GL Driver/.test(m.text())) note(`[${name} · ${at}] console: ${m.text().slice(0, 400)}`); });
  await p.goto('file://' + resolve('docs/index.html') + `?peer=127.0.0.1:${PORT}${q}`); await p.waitForFunction(() => window.__SAYO?.loop.fps > 0, null, { timeout: 60000 });
  await p.evaluate((seed) => {
    const G = window.__SAYO; let s = seed; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647), rr = G.renderer.render.bind(G.renderer); let f = 0; G.renderer.render = (...a) => { if (++f % 40 < 2) rr(...a); };
    G.input.state.mode = 'kbm'; const B = window.__bot = { on: false, k: {}, bad: [] }, st = G.input.state, mv = [0, 1], P0 = { fire: 0.85, jump: 0.06, dash: 0.05, wave: 0.04, sande: 0.03, relic: 0.06, cycle: 0.03, use: 0.1, interact: 0.15 };
    for (const k in P0) { let v = st[k]; Object.defineProperty(st, k, { configurable: true, get: () => (B.on && G.fsm.state === 'playing' ? !!B.k[k] : v), set(x) { v = x; } }); } { let v = st.move; Object.defineProperty(st, 'move', { configurable: true, get: () => (B.on ? mv : v), set(x) { v = x; } }); }
    setInterval(() => { for (const k in P0) B.k[k] = R() < P0[k]; if (R() < 0.2) { mv[0] = R() * 2 - 1; mv[1] = R() * 2 - 1; } const P = G.player;
      if (B.on && G.fsm.state === 'playing') { const m = G.mobs.list.filter((m) => m.active && !m.hidden && m.state !== 'dead' && (m.boss || R() < 0.5)).sort((a, c) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(c.x - P.x, c.z - P.z))[0]; if (m) { P.yaw = Math.atan2(P.x - m.x, P.z - m.z); P.pitch = Math.atan2(m.y + m.height * 0.6 - P.y - 1.6, Math.hypot(P.x - m.x, P.z - m.z)); } if (!G.coop.localDead) G.run.hp = Math.max(G.run.hp, 30); }
      if (G.fsm.state === 'levelup') document.querySelectorAll('#cards.on .card')[Math.floor(R() * 3)]?.click(); if (G.fsm.state === 'pause') G.fsm.go('playing'); if (B.on && G.fsm.state === 'playing' && R() < 0.004) G.fsm.go('pause'); if (G.fsm.state === 'spin') { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter' })); setTimeout(() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Enter' })), 60); }
      for (const [n, o] of [['player', P], ['run', G.run], ...G.mobs.list.filter((m) => m.active).map((m) => [m.type ?? m.bossId ?? 'mob', m])]) for (const k of ['x', 'y', 'z', 'hp', 'yaw', 'maxHp']) if (typeof o[k] === 'number' && !Number.isFinite(o[k]) && B.bad.length < 20) B.bad.push(`${n}.${k} = ${o[k]}`); }, 110);
  }, name === 'host' ? 77 + shard : 991 + shard); return p;
}
const H = await open('host'); await H.evaluate(() => { window.__SAYO.coop.host(); }); await H.waitForFunction(() => window.__SAYO.coop.net?.status === 'hosting');
const code = await H.evaluate(() => window.__SAYO.coop.net.code), C = await open('client', `&join=${code}`); await C.keyboard.press('KeyE'); await H.waitForFunction(() => window.__SAYO.coop.connected, null, { timeout: 30000 });
await H.evaluate(() => { window.__SAYO.coop.begin('requiem'); }); await C.waitForFunction(() => window.__SAYO.fsm.state === 'playing', null, { timeout: 30000 });
const both = (fn, a) => Promise.all([H, C].map((p) => p.evaluate(fn, a))), sleep = (t) => new Promise((r) => setTimeout(r, t)), n = await H.evaluate(() => window.__SAYO.BOSSES.length), ids = await H.evaluate(() => window.__SAYO.BOSSES.map((x) => x.id));
const free = (p) => p.waitForFunction(() => !window.__SAYO.holding && window.__SAYO.fsm.state === 'playing' && !document.querySelector('#arr.on'), null, { timeout: 20000 }).catch(async () => note(`[${at}] stuck: ${await p.evaluate(() => { const G = window.__SAYO; return JSON.stringify([G.coop.isHost, G.fsm.state, G.holding, G.rewards.length, G.coop.localDead, G.run.pendingLevels, document.querySelector('#spin')?.className, document.querySelector('#spin .hint')?.textContent, document.querySelector('#cards')?.className, G.input.state.fire, G.input.state.confirm, Math.round(G.loop.fps), G.t]); })}`));
for (let i = shard; i < n; i += of) {
  at = ids[i]; const t0 = Date.now(); await both(() => { window.__bot.on = false; }); await Promise.all([free(H), free(C)]);
  await both((i) => { const G = window.__SAYO, r = G.run, W = G.WEAPONS, by = (s) => Object.keys(W).filter((k) => W[k].slot === s), k = G.coop.isHost ? 0 : 5; for (const s of [1, 2]) { const L = by(s); r.loadout[s] = L[(i * 3 + k) % L.length]; r.owned[s] = [r.loadout[s], L[(i * 5 + k + 1) % L.length]]; } r.slot = 1 + (i + k) % 3; r.relic = ['judgement', 'chalice', 'censer', 'tincture', 'missiles', 'singular', 'opus', 'blink'][(i + k) % 8]; r.relicCd = 0; window.__bot.on = true; }, i);
  if (process.env.LOC !== '0' && i > shard) { await H.evaluate((l) => window.__SAYO.gotoLoc(l, 1000 + l), i % 8); await sleep(1500); await Promise.all([free(H), free(C)]); }
  await H.evaluate(({ i, pack }) => { const G = window.__SAYO; G.bell.here = pack ? 1 : 0; for (let q = 0; q < 8; q++) G.spawnMob(['ghoul', 'champion', 'acolyte', 'juggernaut'][q % 4], G.player.x + 6 + q % 3, G.player.z + 5, q % 3 ? {} : { elite: 1 }); G.summonBoss(i); }, { i, pack: i % 3 === 1 });
  if (!(await C.waitForFunction(() => window.__SAYO.bell.boss, null, { timeout: 8000 }).then(() => 1, () => 0))) note(`[${at}] the client never saw the boss`);
  // every move of every boss present, first in phase 1, then red
  for (const ph of [1, 2]) {
    if (ph === 2) { await H.evaluate(() => { const G = window.__SAYO, b = G.bell; for (const o of [b.boss, ...b.pack]) if (o) { o.m.invuln = false; o.m.hp = Math.min(o.m.hp, o.m.maxHp * 0.45); } }); await sleep(2600); }
    const list = await H.evaluate((ph) => { const b = window.__SAYO.bell.boss; return b ? (ph === 1 ? b.cfg.moves : b.cfg.rage) : []; }, ph);
    for (let q = 0; q < list.length; q++) { await H.evaluate(({ q, ph }) => { const b = window.__SAYO.bell; for (const o of [b.boss, ...b.pack]) if (o && !(o.turn > 0)) { const L = ph === 1 ? o.cfg.moves : o.cfg.rage; if (o.move && o.mt < 1.2) { o.next = L[q % L.length]; continue; } o.cd = 0; o.next = L[q % L.length]; } }, { q, ph }); await sleep(secs * 300); }
  }
  await H.evaluate(() => { const G = window.__SAYO; for (const m of G.mobs.list) if (m.active && m.boss) { m.invuln = false; G.damage(m.i, 1e15); } }); await sleep(2500);
  await H.evaluate(() => { const G = window.__SAYO; for (const m of G.mobs.list) if (m.active && m.boss && m.state !== 'dead') { m.invuln = false; G.damage(m.i, 1e15); } });
  const s = await both(() => { const B = window.__bot; return { bad: B.bad.splice(0), st: window.__SAYO.fsm.state, boss: !!window.__SAYO.bell.boss, dead: window.__SAYO.coop.localDead, err: (localStorage.getItem('sayo-last-error') ?? '').slice(0, 300), conn: window.__SAYO.coop.connected }; });
  for (const x of s) for (const y of new Set(x.bad)) note(`[${at}] ${y}`); console.log(at, ((Date.now() - t0) / 1000).toFixed(0) + 's', JSON.stringify(s.map((x) => [x.st, x.boss, x.dead, x.conn]))); if (!s[0].conn) { note('connection lost'); break; }
}
// the host walks out in the middle of a fight: the partner lands on the title, nothing goes on underneath
await free(C); await H.evaluate(() => window.__SAYO.coop.leave()); const out = await C.waitForFunction(() => window.__SAYO.fsm.state === 'title' && document.querySelector('#menu-title.on') && /HOST HAS LEFT/.test(document.getElementById('menu-title').textContent), null, { timeout: 20000 }).then(() => 1, () => 0);
if (!out) note('the host left, the partner is stuck: ' + await C.evaluate(() => window.__SAYO.fsm.state)); else console.log('host gone → title');
console.log(errs.size ? `SOAK FAIL ${errs.size}` : 'SOAK OK'); await b.close(); server.close?.(); process.exit(errs.size ? 1 : 0);
