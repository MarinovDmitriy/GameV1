// Online co-op end-to-end: a local PeerJS signaling server and two browser contexts (host + client) on the real build.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const { PeerServer } = require('peer');
mkdirSync('tests/out', { recursive: true });

const PORT = 9200 + (process.pid % 700);   // two runs on one machine must not share a signaling server
const server = PeerServer({ port: PORT, path: '/', host: '127.0.0.1' });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files', '--disable-features=WebRtcHideLocalIpsWithMdns'] });
const fail = [], errors = [];
const check = (c, msg) => { if (!c) fail.push(msg); console.log(`${c ? 'ok  ' : 'FAIL'} ${msg}`); };
async function open(name, query = '') {
  const ctx = await browser.newContext({ viewport: { width: 480, height: 270 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${name}: ${e}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/WebSocket|net::|favicon/.test(m.text())) errors.push(`${name}: ${m.text()}`); });
  await page.goto('file://' + resolve('docs/index.html') + `?peer=127.0.0.1:${PORT}${query}`);
  await page.waitForFunction(() => window.__SAYO, null, { timeout: 60000 });
  await page.waitForFunction(() => window.__SAYO.loop.fps > 0, null, { timeout: 60000 });   // first frames (shader compile) block for seconds in software
  await page.evaluate(() => { window.__SAYO.renderer.render = () => {}; });   // this test is about the network: two software-rendered arenas starve it
  return page;
}
const dump = async (why) => { for (const p of [H, C].filter(Boolean)) console.log('state', why, await p.evaluate(() => { const S = window.__SAYO, c = S.coop, P = S.player; return JSON.stringify({ st: S.fsm.state, t: +S.run.t.toFixed(1), busy: c.remote.away, dead: c.localDead, alive: c.remote.alive, active: c.active, net: c.net?.status, conn: c.connected, rtt: Math.round(c.net?.rtt ?? -1), fps: Math.round(S.loop.fps), hold: S.holding, hp: Math.round(S.run.hp), lvl: S.run.level, pend: S.run.pendingLevels, rw: S.rewards.length, n: S.coop.remote.n, chests: S.reliq.list.length, boss: S.bell.boss?.def.id, omen: S.run.omen?.id, rite: S.run.rite?.id, hidden: document.hidden, focus: document.hasFocus(), at: [P.x, P.z].map(Math.round) }); }).catch((e) => String(e).slice(0, 80))); };
const until = (page, fn, arg, ms = 20000) => page.waitForFunction(fn, arg, { timeout: ms }).then(() => true, async () => { await dump(String(fn).slice(0, 90)); return false; });
let C = null; const H = await open('host');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// lobby
await H.evaluate(() => { window.__SAYO.coop.host(); });
check(await until(H, () => window.__SAYO.coop.net?.status === 'hosting'), 'host opened a vigil');
const code = await H.evaluate(() => window.__SAYO.coop.net.code);
C = await open('client', `&join=${code}`); await C.keyboard.press('KeyE');   // through the invite link, the way a friend does it
check(await until(H, () => window.__SAYO.coop.connected) && await until(C, () => window.__SAYO.coop.connected), `connected via code ${code}`);
await H.evaluate(() => window.__SAYO.coop.begin('requiem'));
check(await until(C, () => window.__SAYO.fsm.state === 'playing' && window.__SAYO.coop.isClient), 'client started with the host');
const seeds = await Promise.all([H, C].map((p) => p.evaluate(() => window.__SAYO.run.seed)));
check(seeds[0] === seeds[1], 'shared seed');
await H.evaluate(() => window.__SAYO.setGod(true)); await C.evaluate(() => window.__SAYO.setGod(true));
// a level-up on one side pauses both by design; nobody sits at these pages, so the hand of cards is waved away
for (const p of [H, C]) await p.evaluate(() => setInterval(() => { const S = window.__SAYO; if (S.fsm.state === 'levelup' && !window.__keepCards) { S.cards.hide(); S.run.pendingLevels = 0; S.fsm.go('playing'); } if (S.fsm.state === 'pause' && !window.__keepPause) S.fsm.go('playing'); }, 150));   // a starved headless browser drops the mouse lock, and the game rightly pauses

// poses
await C.evaluate(() => { window.__SAYO.player.x = 6; window.__SAYO.player.z = 3; });
check(await until(H, () => Math.abs(window.__SAYO.coop.remote.x - 6) < 0.5 && window.__SAYO.coop.remote.present), 'host sees the partner move');

// the partner is a moving body, not a statue: real steps, cadence tied to the speed stat, jumps, shots, cuts
check(await until(H, () => window.__SAYO.avatar?.rig), 'partner rig loaded');
const bones = () => H.evaluate(() => { const b = window.__SAYO.avatar.rig.bones; return ['thighR', 'shinL', 'footR', 'uarmL', 'spine', 'handR'].map((k) => b[k].quaternion.toArray()); });
const moved = (a, b) => a.map((q, i) => 2 * Math.acos(Math.min(1, Math.abs(q.reduce((s, v, j) => s + v * b[i][j], 0)))));
const spot = await C.evaluate(() => { const P = window.__SAYO.player; return { x: P.x, y: P.y, z: P.z }; });
async function cadenceAt(movePct, key = 'KeyW') {
  await C.evaluate(([m, p]) => { const S = window.__SAYO; S.run.stats.movePct = m; S.input.state.mode = 'kbm'; Object.assign(S.player, p, { yaw: 0, vx: 0, vz: 0 }); }, [movePct, spot]);
  await sleep(500); await C.keyboard.down(key); await sleep(450);
  const a = await bones(), r = await H.evaluate(() => new Promise((res) => { const S = window.__SAYO, st = S.avatar.rig.pose.state, A = S.avatar.state, c = st.cycles, t = performance.now(); let d = 0, x = A.x, z = A.z; const f = () => { d += Math.hypot(A.x - x, A.z - z); x = A.x; z = A.z; const T = (performance.now() - t) / 1000; if (T < 0.8) requestAnimationFrame(f); else res({ hz: (st.cycles - c) / T, v: d / T }); }; f(); }));
  const b = await bones(); await C.keyboard.up(key); return { ...r, turn: moved(a, b) };
}
let c0, c5, c1, side, rear; const paced = () => Math.abs(c5.hz / c0.hz - c5.v / c0.v) < 0.15 * c5.v / c0.v && Math.abs(c1.hz / c0.hz - c1.v / c0.v) < 0.15 * c1.v / c0.v && c1.hz > c5.hz * 1.15 && c5.hz > c0.hz * 1.25;
for (let i = 0; i < 3 && !(c0 && paced()); i++) { c0 = await cadenceAt(0); c5 = await cadenceAt(0.5); c1 = await cadenceAt(1); }   // 0.8 s windows on a busy machine: one hiccup spoils a try, a real fault spoils all three
side = await cadenceAt(0, 'KeyD'); rear = await cadenceAt(0, 'KeyS'); await C.evaluate(() => { window.__SAYO.run.stats.movePct = 0; });
console.log('     partner', [c0, c5, c1, side, rear].map((c) => `${c.v.toFixed(1)} m/s → ${c.hz.toFixed(2)} cycles/s, bones ${c.turn.map((t) => t.toFixed(2)).join(' ')}`).join('\n             '));
check(c0.hz > 1.5 && Math.max(...c0.turn.slice(0, 4)) > 0.1, 'the partner runs with moving legs and arms');
check(paced(), `cadence follows the speed stat (×${(c5.hz / c0.hz).toFixed(2)} at +50%, ×${(c1.hz / c0.hz).toFixed(2)} at +100%)`);
check([side, rear].every((c) => c.hz > 1 && Math.max(...c.turn.slice(0, 3)) > 0.08), 'strafing and backing step too');
await C.evaluate(() => { window.__SAYO.player.vy = 9; window.__SAYO.player.onGround = false; }); check(await until(H, () => window.__SAYO.avatar.rig.pose.state.air > 0.3), 'the jump shows');
await C.evaluate(() => { window.__SAYO.input.state.fire = true; window.__SAYO.run.slot = 1; });
await C.mouse.move(240, 135); await C.mouse.down(); check(await until(H, () => window.__SAYO.avatar.rig.pose.state.kick > 0.05), 'shots kick the partner\'s gun'); await C.mouse.up();
// what he wears and what is on his gun are seen on the other side
await C.evaluate(() => { const S = window.__SAYO, w = S.wallet; w.ward.push('c.murder'); w.dress.coat = 'c.murder'; w.skins.push('sayo.c'); w.wear.sayo = 'sayo.c'; });
check(await until(H, () => window.__SAYO.coop.remote.coat === 'c.murder' && window.__SAYO.coop.remote.skin === 'sayo.c'), "the partner's coat and the skin of the gun arrive");
await C.evaluate(() => { window.__SAYO.run.slot = 2; }); check(await until(H, () => window.__SAYO.coop.remote.weapon === 'katana'), 'the partner holds the blade');
await C.mouse.down(); check(await until(H, () => window.__SAYO.avatar.rig.pose.state.sw < 0.3), 'cuts swing'); await C.mouse.up(); await C.evaluate(() => { window.__SAYO.run.slot = 1; window.__SAYO.input.state.fire = false; });

// enemies replicate, client damage kills on the host, kill comes back
const mi = await H.evaluate(() => { const S = window.__SAYO; const m = S.spawnMob('juggernaut', 10, 10); return m.i; });
check(await until(C, (i) => window.__SAYO.mobs.list[i].active && Math.abs(window.__SAYO.mobs.list[i].x - 10) < 1, mi), 'enemy appears on the client');
await H.evaluate((i) => { const m = window.__SAYO.mobs.list[i]; m.x = 14; }, mi);
check(await until(C, (i) => Math.abs(window.__SAYO.mobs.list[i].x - 14) < 1.5, mi), 'enemy movement streams');
const k0 = await C.evaluate(() => window.__SAYO.run.kills), hk0 = await H.evaluate(() => window.__SAYO.run.kills);
await C.evaluate((i) => window.__SAYO.damage(i, 1e7), mi);
check(await until(H, (i) => window.__SAYO.mobs.list[i].state === 'dead' || !window.__SAYO.mobs.list[i].active, mi), 'client hit killed the enemy on the host');
check(await until(C, (k) => window.__SAYO.run.kills === k + 1, k0), 'client credited with its kill');
const hk1 = await H.evaluate(() => window.__SAYO.run.kills); check(hk1 === hk0, `host not credited (${hk0} → ${hk1})`);

// hits on the partner
const hp0 = await C.evaluate(() => { window.__SAYO.setGod(false); return window.__SAYO.run.hp; });
await H.evaluate(() => window.__SAYO.coop.send('hit', { dmg: 20, by: 'Test' }));
check(await until(C, (h) => window.__SAYO.run.hp < h, hp0), 'enemy hit on the partner lands on their side');
await C.evaluate(() => window.__SAYO.setGod(true));

// there is no pause in co-op: a menu, the settings, the inventory or a 777 stop nobody, and whoever has one open cannot be hurt, nor for a second after
for (const [P, Q, who] of [[C, H, 'client'], [H, C, 'host']]) for (const what of ['pause', 'inventory', 'spin']) {
  await Q.evaluate(() => window.__SAYO.setGod(true)); await P.evaluate((what) => { const S = window.__SAYO; S.setGod(false); S.run.pendingLevels = 0; S.run.xp = -1e9; S.run.hp = 60; window.__keepPause = true; if (what === 'pause') S.fsm.go('pause'); else if (what === 'inventory') S.openInventory(); else { S.fsm.go('spin'); S.spinUi.show({ tier: 4, weaponName: 'Test', weaponSlot: 1, equip: true }, () => S.fsm.go('playing')); } }, what);
  check(await until(Q, () => window.__SAYO.coop.remote.away || window.__SAYO.coop.remote.picking), `${who} · ${what}: the partner is told`);
  const T = () => Promise.all([P, Q].map((p) => p.evaluate(() => window.__SAYO.t))), a = await T(); await Q.evaluate(() => { for (let i = 0; i < 5; i++) window.__SAYO.coop.send('hit', { dmg: 50, by: 'Test' }); }); await sleep(700); const c = await T();
  check(c[0] > a[0] && c[1] > a[1], `${who} · ${what}: the world goes on for both`); const u = await P.evaluate(() => ({ hp: window.__SAYO.run.hp, st: window.__SAYO.fsm.state, by: window.__SAYO.run.lastHitBy })); check(u.hp >= 60 || (what === 'spin' && u.st === 'playing'), `${who} · ${what}: untouchable (${u.hp} hp, ${u.st}, ${u.by})`);   // on a starved machine the wheel may stop by itself before the blows are sent
  if (what === 'spin') { await P.evaluate(() => { window.__SAYO.input.state.mode = 'kbm'; }); await P.keyboard.press('Enter'); check(await until(P, () => window.__SAYO.fsm.state === 'playing', 1500), `${who} · one press skips the whole 777`); await P.evaluate(() => { window.__SAYO.input.state.mode = 'gamepad'; }); }
  const v = await P.evaluate(async (what) => { const S = window.__SAYO; window.__keepPause = false; if (what === 'pause') S.fsm.go('playing'); if (what === 'inventory') S.closeInventory(); const t = S.t; while (S.player.dash.iframes > 0.02 && S.t - t < 5) await new Promise((r) => setTimeout(r, 5)); return S.t - t; }, what);
  check(v > (what === 'spin' ? 0.3 : 0.8) && v < 1.6, `${who} · ${what}: safe for a second after (${v.toFixed(2)})`); check(await until(Q, () => !window.__SAYO.coop.remote.away && !window.__SAYO.coop.remote.picking), 'and the partner sees it end'); await P.evaluate(() => { window.__SAYO.run.xp = 0; });
}

// the host switches to another tab: no animation frames there, yet the world of both goes on
await H.evaluate(() => { const S = window.__SAYO; S.setGod(true); window.__raf = window.requestAnimationFrame; window.__q = []; window.requestAnimationFrame = (f) => { window.__q.push(f); return 0; }; Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
await sleep(400); const hid = await H.evaluate(() => window.__SAYO.t); await sleep(1500); const hid2 = await H.evaluate(() => window.__SAYO.t);
check(hid2 - hid > 0.9, `a hidden host keeps the world going (${(hid2 - hid).toFixed(2)} s in 1.5)`);
await H.evaluate(() => { delete document.hidden; window.requestAnimationFrame = window.__raf; for (const f of window.__q) window.requestAnimationFrame(f); document.dispatchEvent(new Event('visibilitychange')); window.__SAYO.fsm.go('playing'); }); await sleep(300);
check(await until(H, () => window.__SAYO.fsm.state === 'playing' && window.__SAYO.loop.fps > 0), 'and is back when the tab is');

// cards do not stop the world: the one who picks is untouchable, and for one second more
for (const [P, Q, who] of [[C, H, 'client'], [H, C, 'host']]) {
  await Q.evaluate(() => window.__SAYO.setGod(true)); await P.evaluate(() => { const S = window.__SAYO; window.__keepCards = true; S.setGod(false); S.run.hp = 60; S.run.pendingLevels = 1; S.run.xp = -1e9; });   // no second level in the middle of the measurement
  check(await until(P, () => window.__SAYO.fsm.state === 'levelup') && await until(Q, () => window.__SAYO.coop.remote.picking), `${who} picks a card, the partner is told`);
  await P.evaluate(() => { window.__SAYO.run.hp = 60; });   // the tick that opened them could still bite
  const a = await Promise.all([P, Q].map((p) => p.evaluate(() => window.__SAYO.t))); await Q.evaluate(() => { for (let i = 0; i < 5; i++) window.__SAYO.coop.send('hit', { dmg: 50, by: 'Test' }); }); await sleep(900);
  const c = await Promise.all([P, Q].map((p) => p.evaluate(() => window.__SAYO.t))); check(c[0] > a[0] && c[1] > a[1], `the world goes on for both while the ${who} picks`);
  const st = await P.evaluate(() => [window.__SAYO.run.hp, window.__SAYO.fsm.state, window.__SAYO.run.lastHitBy]); check(st[0] >= 60 && st[1] === 'levelup', `${who} cannot be hurt over the cards (${st.join(' ')})`);
  const t1 = await P.evaluate(async () => { const S = window.__SAYO; S.run.xp = 0; S.run.pendingLevels = Math.min(1, S.run.pendingLevels);   /* a second level gained meanwhile is not what is measured here */ document.querySelector('#cards .card').click(); const t = S.t, w = () => new Promise((r) => setTimeout(r, 10)); while (S.player.dash.iframes > 0.02 && S.t - t < 5) await w(); return [S.fsm.state, S.t - t]; });
  check(t1[0] === 'playing' && t1[1] > 0.8 && t1[1] < 1.4, `${who} stays safe for a second after the pick (${t1[1].toFixed(2)} s)`); check(await until(Q, () => !window.__SAYO.coop.remote.picking), 'and the partner sees it end'); await P.evaluate(() => { window.__keepCards = false; window.__SAYO.run.xp = 0; });
}
await C.evaluate(() => window.__SAYO.setGod(true)); await H.evaluate(() => { window.__SAYO.setGod(true); window.__SAYO.run.hp = window.__SAYO.maxHp(); });

// the client falls, wanders off as a spirit; the host pays 80% of their max HP over the body and the client rises where they fell with 20%
await C.evaluate(() => { const S = window.__SAYO; S.setGod(false); S.run.hp = 0; });
check(await until(H, () => window.__SAYO.coop.corpse && !window.__SAYO.coop.remote.alive), 'the body lies where the partner fell');
const body = await H.evaluate(() => window.__SAYO.coop.corpse);
await C.evaluate(() => { window.__SAYO.player.x += 9; });
await H.evaluate((c) => { const S = window.__SAYO; S.player.x = c.x + 1; S.player.z = c.z; S.player.y = c.y; S.run.hp = S.maxHp() * 0.7; }, body);
await H.evaluate(() => { window.__SAYO.input.state.mode = 'kbm'; }); await H.keyboard.down('KeyF'); await sleep(2600);
check(await H.evaluate(() => { const S = window.__SAYO; return !S.coop.remote.alive && S.run.hp / S.maxHp() > 0.6; }), 'a wounded giver cannot raise anyone');
await H.evaluate(() => { const S = window.__SAYO; S.run.hp = S.maxHp(); });
const raised = await until(C, () => !window.__SAYO.coop.localDead, null, 15000);
if (!raised) for (const p of [H, C]) console.log('state', await p.evaluate(() => { const S = window.__SAYO, P = S.player; return JSON.stringify({ st: S.fsm.state, t: S.run.t, busy: S.coop.remote.away, corpse: S.coop.corpse, at: [P.x, P.y, P.z], hp: S.run.hp, use: S.input.state.use, mode: S.input.state.mode, alive: S.coop.remote.alive, lvl: S.run.level, focus: document.hasFocus() }); }));
check(raised, 'the partner is raised'); await H.keyboard.up('KeyF');
const hk = await H.evaluate(() => window.__SAYO.run.hp / window.__SAYO.maxHp()), ck = await C.evaluate(() => { const S = window.__SAYO; return { hp: S.run.hp / S.maxHp(), x: S.player.x }; });
check(hk < 0.3 && ck.hp > 0.15 && ck.hp < 0.35 && Math.abs(ck.x - body.x) < 1.5, `the price is paid (giver ${hk.toFixed(2)}, risen ${ck.hp.toFixed(2)})`);
check(await until(H, () => window.__SAYO.coop.remote.alive), 'the host sees them stand');
await C.evaluate(() => window.__SAYO.setGod(true)); await H.evaluate(() => { const S = window.__SAYO; S.run.hp = S.maxHp(); });

// reliquary: host spawns, client claims → client spins
await H.evaluate(() => window.__SAYO.spawnChest(6, 6));
const seen = await until(C, () => window.__SAYO.reliq.list.length === 1);
if (!seen) for (const p of [H, C]) console.log('state', await p.evaluate(() => { const S = window.__SAYO; return JSON.stringify({ st: S.fsm.state, t: S.run.t, busy: S.coop.remote.away, dead: S.coop.localDead, chests: S.reliq.list.map((c) => [c.netId, c.state, c.x, c.z]), rtt: S.coop.net?.rtt, rewards: S.rewards.length, lvl: S.run.level, hp: S.run.hp, active: S.coop.active }); }));
check(seen, 'chest appears on the client');
await C.evaluate(() => window.__SAYO.coop.send('claim', window.__SAYO.reliq.list[0].netId));
check(await until(C, () => window.__SAYO.fsm.state === 'spin'), 'client won the chest and spins');
check(await until(H, () => window.__SAYO.reliq.list[0]?.state !== 'idle'), 'chest opened for the host too');
check(await until(H, () => window.__SAYO.fsm.state === 'spin'), 'a reliquary pays out to both (host spins too)');
for (const P of [C, H]) await P.evaluate(() => { window.__SAYO.spinUi.hide(); window.__SAYO.fsm.go('playing'); });

// the Grinning Mask: called by the host, each has a gun and a count of their own
for (const P of [C, H]) await P.evaluate(() => { const S = window.__SAYO; window.__keep = setInterval(() => { if (S.run.hp > 0) S.run.hp = S.maxHp(); }, 30); });   // the horde may not eat a bot before the Mask has called
await H.evaluate(() => window.__SAYO.startWager('rifle'));
check(await until(C, () => !!window.__SAYO.run.wager), 'the Mask comes to the partner too');
await H.evaluate(() => { const W = window.__SAYO.run.wager; W.n = W.need; });
check(await until(H, () => !window.__SAYO.run.wager && window.__SAYO.run.owned[1].includes('rifle')) && await C.evaluate(() => !!window.__SAYO.run.wager), 'each wins or loses alone');
await C.evaluate(() => { window.__SAYO.run.wager.t = 0.01; }); check(await until(C, () => !window.__SAYO.run.wager), 'and it lets the partner go'); for (const P of [C, H]) await P.evaluate(() => clearInterval(window.__keep));

// boss: summoned on the host, mirrored on the client with hazards
await H.evaluate(() => window.__SAYO.summonBoss(1));
check(await until(C, () => !!window.__SAYO.bell.boss?.def), 'boss mirrored on the client');
const names = await Promise.all([H, C].map((p) => p.evaluate(() => window.__SAYO.bell.boss?.def.name)));
check(names[0] === names[1], `same boss (${names[0]})`);
check(await until(C, () => window.__SAYO.hazards.rings.length + window.__SAYO.hazards.shocks.length + window.__SAYO.hazards.projs.length + window.__SAYO.hazards.sweeps.length + window.__SAYO.hazards.lines.length > 0, null, 20000), 'boss attacks mirrored to the client');
await C.screenshot({ path: 'tests/out/coop-client.png' });
await sleep(2200);
console.log(`host upstream in a boss fight ≈ ${((await H.evaluate(() => window.__SAYO.coop.net.stats.upRate)) / 1024).toFixed(1)} KB/s`);
// client dies, boss falls → client rises
await C.evaluate(() => { window.__SAYO.setGod(false); window.__SAYO.run.hp = 0; });
check(await until(H, () => window.__SAYO.coop.remote.alive === false), 'host sees partner fallen');
check(await until(H, () => window.__SAYO.avatar.rig.pose.state.dead === 1), 'the partner lies on the floor');
check(await H.evaluate(() => window.__SAYO.fsm.state === 'playing'), 'one death is not a wipe');
await C.evaluate(() => { const S = window.__SAYO; const b = S.bell.boss; S.damage(b.m.i, 1e12); });
check(await until(H, () => window.__SAYO.bell.boss?.phase === 2), 'no blow skips the second phase');
check(await until(C, () => window.__SAYO.bell.boss?.phase === 2 && window.__SAYO.bell.boss.show?.phase === 2), 'the partner sees the second phase');
check(await until(H, () => { const b = window.__SAYO.bell.boss; return b && !(b.turn > 0) && !b.m.invuln; }, null, 15000), 'the boss can be hurt again');
check(await until(C, () => !window.__SAYO.bell.boss?.m.invuln, null, 5000), 'the partner sees it can be hurt');   // the mirror runs a snapshot behind the host
await C.evaluate(() => { const S = window.__SAYO; const b = S.bell.boss; S.damage(b.m.i, 1e12); });
check(await until(C, () => !window.__SAYO.coop.localDead && window.__SAYO.run.hp > 0, null, 15000), 'boss kill revives the fallen partner');
check(await until(H, () => window.__SAYO.avatar.rig.pose.state.dead < 0.5), 'and gets back up');
check(await until(H, () => window.__SAYO.run.stage === 1) && await until(C, () => window.__SAYO.run.stage === 1), 'stage advanced on both');

// wipe: both fall → game over on both
await C.evaluate(() => { const S = window.__SAYO; S.rewards.length = 0; S.run.pendingLevels = 0; S.cards.hide(); S.fsm.go('playing'); S.run.hp = 0; });
await until(H, () => window.__SAYO.coop.remote.alive === false);
await H.evaluate(() => { const S = window.__SAYO; S.rewards.length = 0; S.run.pendingLevels = 0; S.cards.hide(); if (S.fsm.state !== 'playing') S.fsm.go('playing'); S.setGod(false); S.run.hp = 0; });
const go = await until(H, () => window.__SAYO.fsm.state === 'gameover') && await until(C, () => window.__SAYO.fsm.state === 'gameover');
if (!go) console.log('states', await Promise.all([H, C].map((p) => p.evaluate(() => { const S = window.__SAYO; return [S.fsm.state, S.run.hp, S.run.pendingLevels, S.rewards.length, S.coop.remote.away, S.coop.localDead, S.coop.remote.alive]; }))));
check(go, 'both fallen → game over for both');

const rate = await H.evaluate(() => window.__SAYO.coop.net?.stats?.upRate ?? 0);
console.log(`host upstream ≈ ${(rate / 1024).toFixed(1)} KB/s (after game over: idle)`);
// partner leaves: the host keeps playing solo
await H.evaluate(() => window.__SAYO.coop.begin('vigil'));
check(await until(C, () => window.__SAYO.fsm.state === 'playing' && window.__SAYO.run.difficulty === 'vigil'), 'Ring Again restarts both');
await C.evaluate(() => window.__SAYO.coop.leave());
check(await until(H, () => !window.__SAYO.coop.active), 'host notices the partner left');
await sleep(300);
check(await H.evaluate(() => window.__SAYO.fsm.state === 'playing'), 'host continues alone');

check(errors.length === 0, `no page errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
await browser.close(); server.close?.();
console.log(fail.length ? `COOP FAIL (${fail.length})` : 'COOP OK');
process.exit(fail.length ? 1 : 0);
