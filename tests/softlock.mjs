// Anti-softlock checklist, played on the real build (see tests/CHECKLIST.md). Exit 1 on any failure.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 640, height: 360 } });
const errs = [], fail = [], ok = [];
p.on('pageerror', (e) => errs.push(String(e.stack ?? e)));
await p.addInitScript(() => {
  const pad = { id: 'Virtual DualSense', index: 0, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })) };
  window.__pad = pad; window.__padOn = true; window.__btn = (i, v) => { pad.buttons[i].pressed = v; pad.buttons[i].value = v ? 1 : 0; };
  navigator.getGamepads = () => [window.__padOn ? pad : null, null, null, null];
  let hidden = false; Object.defineProperty(document, 'hidden', { get: () => hidden }); window.__hide = (v) => { hidden = v; document.dispatchEvent(new Event('visibilitychange')); };
});
await p.goto('file://' + resolve('docs/index.html'));
await p.waitForFunction(() => window.__SAYO);
const G = (fn, arg) => p.evaluate(fn, arg);
const st = () => G(() => window.__SAYO.fsm.state);
const check = (cond, name, info = '') => (cond ? ok : fail).push(name + (cond ? '' : ' — ' + info));
const wait = (ms) => p.waitForTimeout(ms);
async function until(pred, ms = 8000, arg) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await G(pred, arg)) return true; await wait(150); } return false; }
async function confirmThrough(states, max = 30) {   // press ✕ until the state leaves `states`
  for (let i = 0; i < max && states.includes(await st()); i++) { await G(() => window.__btn(0, true)); await wait(120); await G(() => window.__btn(0, false)); await wait(350); }
}
const fresh = (diff = 'requiem') => G((d) => { const S = window.__SAYO; S.startRun(d); S.setGod(true); S.director.credits = -1e12; S.input.state.mode = 'gamepad'; }, diff);
const killBoss = () => G(() => { const S = window.__SAYO, m = S.bell.boss.m; m.invuln = false; S.mobs.kill(m); });

await G(() => { window.__SAYO.renderer.render = () => {}; });   // state logic only: at 5 FPS in software the in-game delays outlast the waits
await G(() => window.__btn(0, true)); await wait(150); await G(() => window.__btn(0, false)); await wait(300);

// 1. difficulty menu starts the chosen difficulty
await G(() => window.__SAYO.menus.open('difficulty')); await wait(200);
await G(() => document.querySelectorAll('#menu-difficulty .item')[3].click()); await wait(400);
check((await G(() => window.__SAYO.run.difficulty)) === 'damnation' && (await st()) === 'playing', 'difficulty select starts Damnation');

// 2. boss dies during Sandevistan → spin → tribute → playing, world speed restored afterwards
await fresh(); await G(() => { window.__SAYO.summonBoss(0); });
await G(() => { window.__btn(4, true); window.__btn(5, true); }); await wait(250); await G(() => { window.__btn(4, false); window.__btn(5, false); });
const sandeOn = await G(() => window.__SAYO.skills.sandeT > 0);
await killBoss(); const tk = Date.now();
check(await until(() => window.__SAYO.fsm.state === 'spin', 12000), `boss kill during Sandevistan opens the spin (${((Date.now() - tk) / 1000).toFixed(1)} s)`, 'state ' + (await st()));
await confirmThrough(['spin']); await confirmThrough(['levelup']);
check((await st()) === 'playing', 'rewards chain returns to play', await st());
await G(() => { window.__SAYO.skills.sandeT = 0.01; }); await wait(600);
check(sandeOn && (await G(() => window.__SAYO.loop.worldScale)) === 1, 'world speed back to 1 after Sandevistan', JSON.stringify({ sandeOn }));
check((await G(() => window.__SAYO.run.stage)) === 1 && (await G(() => window.__SAYO.rewards.length)) === 0, 'stage advanced, reward queue empty');

// 3. boss dies while a level-up is pending → cards first, then spin, then tribute
await fresh(); await G(() => { window.__SAYO.summonBoss(1); });
await G(() => { const S = window.__SAYO; S.grantXp(5000); }); await killBoss();
check(await until(() => window.__SAYO.fsm.state === 'levelup'), 'level-up opens first');
await confirmThrough(['levelup']);
check(await until(() => window.__SAYO.fsm.state === 'spin', 10000), 'then the boss spin', await st());
await confirmThrough(['spin']); await confirmThrough(['levelup']);
check((await st()) === 'playing' && (await G(() => window.__SAYO.rewards.length)) === 0, 'level-up + boss rewards resolve to play', await st());

// 4. death with rewards queued and darkness on → game over → clean restart
await fresh(); await G(() => { window.__SAYO.summonBoss(8); const b = window.__SAYO.bell.boss; b.darkT = 10; window.__SAYO.lighting.setDark(1); });
await killBoss(); await G(() => { const S = window.__SAYO; S.run.t = 60; S.setGod(false); S.run.hp = 0; });
check(await until(() => window.__SAYO.fsm.state === 'gameover'), 'death with rewards queued → game over', await st());
const goText = await G(() => document.querySelector('#menu-gameover')?.innerText ?? '');
check(/SURVIVED/.test(goText) && /TOP HIT/.test(goText), 'game over shows run stats', goText.slice(0, 80));
await G(() => document.querySelectorAll('#menu-gameover .item')[0].click()); await wait(500);
const clean = await G(() => { const S = window.__SAYO; return { st: S.fsm.state, rw: S.rewards.length, bell: S.bell.phase, boss: !!S.bell.boss, ws: S.loop.worldScale, haz: Object.values(S.hazards).filter(Array.isArray).reduce((a, v) => a + v.length, 0), t: S.run.t }; });
await wait(1500); const dark = await G(() => window.__SAYO.lighting.dark);
check(clean.st === 'playing' && clean.rw === 0 && clean.bell === 'idle' && !clean.boss && clean.ws === 1 && clean.haz === 0 && dark < 0.3, 'restart is clean', JSON.stringify({ ...clean, dark }));

// 5. history saved (game over) and abandon also saves; overlay opens and closes
const n1 = await G(() => JSON.parse(localStorage.getItem('lastbell.history.v1') || '[]').length);
await G(() => { window.__SAYO.run.t = 30; window.__SAYO.fsm.go('pause'); }); await wait(200);
await G(() => [...document.querySelectorAll('#menu-pause .item')].find((e) => /Abandon/.test(e.textContent)).click()); await wait(400);
const hist = await G(() => JSON.parse(localStorage.getItem('lastbell.history.v1') || '[]'));
check(n1 >= 1 && hist.length === n1 + 1 && hist[0].outcome === 'abandoned', 'history: game over + abandon saved', JSON.stringify({ n1, n: hist.length, o: hist[0]?.outcome }));
check((await st()) === 'title', 'abandon returns to title');
await G(() => [...document.querySelectorAll('#menu-title .item')].find((e) => /History/.test(e.textContent)).click()); await wait(300);
check(await G(() => document.getElementById('menu-history').classList.contains('on') && /RUN HISTORY/.test(document.getElementById('menu-history').innerText)), 'history overlay opens');
await p.screenshot({ path: 'tests/out/12-history.png' });
await G(() => window.__btn(1, true)); await wait(350); await G(() => window.__btn(1, false)); await wait(400);
check(!(await G(() => document.getElementById('menu-history').classList.contains('on'))), 'history overlay closes with ○', JSON.stringify(await G(() => [window.__SAYO.input.state.mode, window.__SAYO.input.state.padConnected, window.__SAYO.fsm.state, window.__padOn])));

// 6. auto-pause: tab hidden, gamepad unplugged
await fresh(); await wait(300);
await G(() => window.__hide(true)); await wait(200);
check((await st()) === 'pause', 'tab hidden → pause', await st());
await G(() => { window.__hide(false); window.__SAYO.fsm.go('playing'); }); await wait(300);
await G(() => { window.__padOn = false; }); await wait(600);
check((await st()) === 'pause', 'gamepad unplugged → pause', await st());
await G(() => { window.__padOn = true; });

// 7. Trials summon while a boss lives replaces it without rewards
await fresh(); await G(() => window.__SAYO.summonBoss(2)); await wait(300); await G(() => window.__SAYO.summonBoss(3)); await wait(1500);
check((await G(() => [window.__SAYO.bell.boss?.def.id, window.__SAYO.rewards.length, window.__SAYO.run.stage].join())) === 'bellwarden,0,0', 'trials re-summon: no reward, no stage');

// 7b. Vika's report: after one practice boss every later Bell of the last place called a single boss, and practice kills opened the portal early
await fresh(); await G(() => { const S = window.__SAYO; S.gotoLoc(7, 5); S.summonBoss(2); }); await wait(300); const here0 = await G(() => window.__SAYO.bell.here); await killBoss(); await until(() => !window.__SAYO.bell.boss, 6000);
check((await G(() => { const B = window.__SAYO.bell; return [B.here, !!B.trial].join(); })) === `${here0},false`, 'a practice boss neither counts nor sticks'); 
await G(() => { const S = window.__SAYO; S.rewards.length = 0; S.run.pendingLevels = 0; S.summonBoss(null); }); await wait(400); check((await G(() => window.__SAYO.bell.pack.length)) === 1, 'the first Bell of the last place calls two'); await G(() => { window.__SAYO.bell.here = 2; window.__SAYO.summonBoss(null); }); await wait(400); check((await G(() => window.__SAYO.bell.pack.length)) === 5, 'the third calls six');

// 7c. the hall and the arsenal: they open from the menus, a box pays out once and before it moves, a coat goes on, the choice reaches the run, a boss pays coins, a trial does not
const hallBtn = (t) => G((t) => { const b = [...document.querySelectorAll('#hall .b')].find((n) => n.textContent.startsWith(t)); b?.click(); return !!b; }, t), hallMode = () => G(() => window.__SAYO.hall.mode);
await G(() => { const S = window.__SAYO; if (S.fsm.state === 'playing') S.fsm.go('pause'); S.fsm.go('title'); S.wallet.souls = 600; S.wallet.coins = 160; S.openHall(); }); await wait(600); check((await G(() => window.__SAYO.hall.open && !window.__SAYO.menus.active)), 'the hall opens over the title');
await hallBtn('Open it'); await wait(400); const won = await G(() => window.__SAYO.wallet.guns.at(-1)); check(won && (await G(() => window.__SAYO.wallet.souls)) < 1, 'the iron box takes its price and gives a gun', won); check(await G(() => JSON.parse(localStorage.getItem('lastbell.wallet.v1')).guns.length === 1), 'what was won is on the disk before the wire stops');
const reveal = async () => { for (let i = 0; i < 30 && (await hallMode()) === 'spin'; i++) { await G(() => document.getElementById('hall').click()); await wait(300); } await wait(400); }; await reveal(); check((await hallMode()) === 'look', 'the reveal hands you the thing', await hallMode()); await hallBtn('Take it with you'); await hallBtn('Back'); await wait(300);
{ const five = await G(() => { const S = window.__SAYO, w = S.wallet; window.__kept = [...w.guns]; w.guns = Object.keys(S.WEAPONS).filter((g) => S.WEAPONS[g].tier !== 5 || g === 'victoria'); w.souls = 1e5; S.hall.show(0); return w.guns.length; }); await wait(400); await hallBtn('Open it'); await reveal(); const g5 = await G(() => window.__SAYO.wallet.guns.at(-1));
  check(five > 30 && ['sayonara', 'unburied'].includes(g5) && (await hallMode()) === 'look', 'a weapon of the fifth tier comes out of the iron box too', `${g5} ${await hallMode()}`); await hallBtn('Back'); await G(() => { window.__SAYO.wallet.guns = window.__kept; window.__SAYO.wallet.souls = 0; window.__SAYO.hall.show(0); }); await wait(300); }
await G(() => document.querySelectorAll('#hall [data-d]')[2].click()); await wait(300); await hallBtn('Open it'); await reveal(); await hallBtn('Wear it'); check(await G(() => { const w = window.__SAYO.wallet, id = w.skins.at(-1); return !!id && w.wear[id.split('.')[0]] === id; }), 'a coat is won and worn'); await hallBtn('Back'); await wait(300);
await G(() => { window.__SAYO.wallet.coins = 100; }); await hallBtn('Open ten'); await wait(500); for (let i = 0; i < 12 && !(await G(() => [...document.querySelectorAll('#hall .b')].some((n) => n.textContent === 'Back'))); i++) { await G(() => document.querySelector('#hall .fl')?.click()); await wait(400); } check((await G(() => window.__SAYO.wallet.log.length)) === 11, 'ten boxes give ten things'); await hallBtn('Back'); await wait(300);
await G(() => window.__SAYO.hall.show(1)); await wait(500); const purse = () => G(() => window.__SAYO.wallet.coins + window.__SAYO.wallet.souls), had = await purse(), unlit = () => G(() => document.getElementById('scare').classList.contains('on'));
for (const k of ['lunge', 'stare', 'peek', 'nothing']) { await G((k) => window.__SAYO.hall.scare(k), k); const on = await unlit(); check(on && await until(() => !document.getElementById('scare').classList.contains('on'), 9000), `the lamp goes out (${k}) and comes back`); }
await G(() => window.__SAYO.hall.scare('stare')); await G(() => document.getElementById('scare').click()); check(!(await unlit()) && (await purse()) === had && (await hallMode()) === 'browse', 'a blind press in the dark ends it and buys nothing');
await G(() => document.querySelector('#hall [data-x]').click()); await wait(400); check((await G(() => window.__SAYO.menus.active)) === 'title', 'the hall lets you leave'); await G(() => { window.__SAYO.wallet.coins = 0; window.__SAYO.openTable('difficulty'); }); await wait(500); check(await G(() => window.__SAYO.table.open), 'the arsenal opens');
await G(() => [...document.querySelectorAll('#tbl .tab')].find((t) => t.textContent === 'Leave').click()); await wait(400); check((await G(() => window.__SAYO.menus.active)) === 'difficulty', 'leaving goes back where you came from');
await fresh(); check(await G((id) => Object.values(window.__SAYO.run.loadout).includes(id), won), 'the gun you chose is in your hands', won); await G(() => window.__SAYO.summonBoss(0)); await wait(300); await killBoss(); check(await until(() => window.__SAYO.wallet.coins === 1, 6000), 'the first place pays one coin');
await fresh(); await G(() => { const S = window.__SAYO; S.run.tested = true; S.summonBoss(0); }); await wait(300); await killBoss(); await wait(800); check((await G(() => window.__SAYO.wallet.coins)) === 1, 'a trial pays nothing');

// 8. v0.18 systems in the running game: the summoner's own eyes, the Press of Flesh, a union, a stolen crown, every omen
const take = (id, rarity, n = 1) => G(([id, rarity, n]) => { const S = window.__SAYO, c = S.CARDS.find((k) => k.id === id); for (let i = 0; i < n; i++) S.takeCard({ id, name: c.name, rarity, value: c.v[rarity], card: c }); }, [id, rarity, n]);
await fresh(); await take('mask', 'blue'); check(await until(() => window.__SAYO.ghosts.length > 0, 9000), 'a summoner opens an eye by himself');
await take('sin', 'blue', 2);
const press = await G(() => { const S = window.__SAYO; let s; for (let i = 0; i < 40 && s?.type !== 'press'; i++) s = S.spawnShrine('press'); if (s.type !== 'press') return null; const sum = () => Object.values(S.run.cardRar).reduce((a, r) => a + (r[s.press.rarity] ?? 0), 0), a = sum(), g = s.gifts; S.useShrine(s); return { a, b: sum(), g: s.gifts - g }; });
check(press && press.a === press.b && press.g === 1, 'the Press trades one card for one', JSON.stringify(press));
await take('pact', 'white', 3); await take('hymn', 'white', 3); check(await G(() => window.__SAYO.run.unions.includes('communion')), 'a union is forged');
const crown = await G(() => { const S = window.__SAYO, P = S.player; for (let i = 0; i < 160 && !S.run.bless; i++) { const m = S.mobs.spawn('ghoul', P.x + 6, P.z, S.run, S.rng, { elite: 1 }); S.assignAffix(m, 1, S.rng); S.mobs.kill(m); S.sharedKill(m); m.active = false; } return S.run.bless?.name; });
check(/Crown of/.test(crown ?? ''), 'a crown is torn from an elite', String(crown));
for (const id of await G(() => Object.keys(window.__SAYO.OMENS))) { await G((id) => { window.__SAYO.director.credits = 60; window.__SAYO.startOmen(id); }, id); await wait(250); }
check((await st()) === 'playing' || (await st()) === 'levelup', 'every omen starts and ticks', await st());

// 9. every errand can be finished, every rite runs to its end and leaves nothing behind
for (const id of await G(() => Object.keys(window.__SAYO.QUESTS))) {
  await fresh(); await G(() => { const S = window.__SAYO; S.run.riteIn = S.run.questIn = S.run.merchIn = 1e9; S.omens.next = 1e9; });
  await G((id) => { const S = window.__SAYO, s = S.spawnShrine('quest'); s.quest = id; S.useShrine(s); }, id);
  let done = false;
  for (let i = 0; i < 90 && !(done = await G(() => window.__SAYO.run.questsDone > 0)); i++) {
    await G(() => { const S = window.__SAYO, Q = S.run.quest; if (!Q) return; const z = Q.pts.find((p) => p.k < 1); if (z) { S.player.x = z.x; S.player.z = z.z; S.player.y = z.y; if (z.k > 0) z.k = Math.max(z.k, 0.97); } for (const m of S.mobs.list) if (m.active && m.state !== 'dead') { S.mobs.kill(m); S.combatFx.kill?.(m); } if (Q.need) S.questKill(); });
    await wait(120);
  }
  check(done, `errand '${id}' can be finished`, JSON.stringify(await G(() => { const Q = window.__SAYO.run.quest; return Q && { step: Q.step, n: Q.n, need: Q.need, k: Q.pts.map((p) => +p.k.toFixed(2)) }; })));
}

// 10. the Grinning Mask: won, lost, cut short by death; the borrowed gun never sticks where it should not
const hold = () => G(() => { const S = window.__SAYO; return [S.run.wager?.id ?? '-', S.run.loadout[1] ?? '-', S.run.owned[1].join('+') || '-', S.run.slot].join(); });
await fresh(); const mine = await G(() => window.__SAYO.run.loadout[1]), lent = mine === 'rifle' ? 'smg' : 'rifle';   // the first gun came out of the iron box by chance: the Mask must lend another
await G((lent) => window.__SAYO.startWager(lent), lent); await wait(300); check((await hold()) === `${lent},${lent},${mine},1`, 'the Mask puts its gun in your hands', await hold());
await G(() => { const W = window.__SAYO.run.wager; W.n = W.need; }); check(await until(() => !window.__SAYO.run.wager, 4000) && (await hold()) === `-,${lent},${mine}+${lent},1`, 'won: the gun is yours', await hold());
await fresh(); await G((lent) => { window.__SAYO.startWager(lent); window.__SAYO.run.wager.t = 0.05; }, lent); check(await until(() => !window.__SAYO.run.wager, 4000) && (await hold()) === `-,${mine},${mine},1`, 'lost: the gun is taken back', await hold());
await fresh(); await G(() => { const S = window.__SAYO; S.startWager('rifle'); S.setGod(false); S.run.hp = 0; S.run.stats.revives = 0; }); await wait(1500); await fresh(); check((await hold()) === `-,${mine},${mine},1`, 'a death mid-wager leaves nothing for the next run', await hold());

// 11. the signature Condemned: drawn, looked at (V), fired, put away, taken off again. The gun itself is the creature (vmShell.js)
const shells = () => G(() => { let n = 0; window.__VM.cur?.group.traverse((o) => { if (o.userData.shell) n++; }); return n; });
for (const id of ['victoria.x', 'victoria.y', 'sayonara.x', 'sayonara.y', 'doomsday.x', 'autodafe.x']) { const g = id.slice(0, -2), k = await G((g) => window.__SAYO.WEAPONS[g].slot, g), o = k === 2 ? 1 : 2;
  await fresh(); await G(([g, id]) => { const S = window.__SAYO, w = S.wallet; if (!w.skins.includes(id)) w.skins.push(id); w.wear[g] = id; const k = S.WEAPONS[g].slot; S.run.loadout[k] = g; S.run.slot = k; S.vm.redress(); }, [g, id]); const grown = (g) => { let n = 0; window.__VM.cur?.group.traverse((o) => { if (o.userData.shell) n++; }); return window.__VM.api.current === g && n > 2; };
  check(await until(grown, 20000, g), `${id}: it has grown in the place of the gun`);
  await G((o) => { window.__SAYO.run.slot = o; }, o); await until((g) => window.__VM.api.current !== g && window.__VM.cur, 8000, g); await G((k) => { window.__SAYO.run.slot = k; }, k); check(await until(grown, 8000, g), `${id}: put away and drawn again, it comes back`);
  if (g !== 'sayonara') { const J = () => G(() => { let r; window.__VM.cur.group.traverse((o) => { r ??= o.userData.rig; }); return r && r.S.driven; }); const a = await J(); await wait(400); const b2 = await J(); check(a > 0 && b2 > a, `${id}: it is awake`, `${a} ${b2}`); }
  if (id === 'victoria.y') { const R = () => G(() => { let r; window.__VM.cur.group.traverse((o) => { r ??= o.userData.rig; }); return [r?.own, r?.S.hold.every((v) => v >= 0 && v <= 1)]; }); const [own, ok] = await R(); check(own === 'prompted' && ok, `${id}: the prompter is under the stage, her arms are in the box`, `${own} ${ok}`); }
  if (g === 'sayonara') {   // the farewell in the air: they leave the hands, and whatever cuts it short brings them back
    const air = () => window.__VM.cur.tie?.fly?.flying, home = () => { const c = window.__VM.cur; return !c.tie.fly.flying && c.whirl.every((w) => w.o.position.distanceTo(w.p0) < 1e-6 && Math.abs(w.o.quaternion.w) > 0.999999); }; await until(() => !(window.__VM.st.insT > -1), 15000);
    const load = () => G(() => { const S = window.__SAYO, w = { ...S.WEAPONS.sayonara, id: 'sayonara' }; window.__VM.api.reload(w, w.reload, 0, w.mag); });
    await load(); check(await until(air, 6000), `${id}: at the farewell they leave the hands`); await G(() => window.__VM.api.reloadStop()); check(await until(home, 8000), `${id}: cut short, they are back in the palms`);
    await load(); await until(air, 6000); await G(() => { window.__SAYO.run.slot = 2; }); await until((g) => window.__VM.api.current !== g && window.__VM.cur, 8000, g); await G(() => { window.__SAYO.run.slot = 1; }); await until(grown, 8000, g); check(await until(() => !(window.__VM.st.insT > -1), 15000) && await until(home, 8000), `${id}: the weapon changed in the middle of it, nothing is left hanging`);
  }
  await until(() => !(window.__VM.st.insT > -1), 15000); await G(() => { window.__SAYO.input.state.mode = 'kbm'; }); await p.keyboard.press('KeyV', { delay: 120 }); check(await until(() => window.__VM.st.insT > -1, 4000), `${id}: V looks at it`);
  await G(() => window.__VM.api.shot(window.__SAYO.WEAPONS[window.__VM.api.current], 1)); check(await until(() => !(window.__VM.st.insT > -1), 8000), `${id}: a shot ends the look`);
  if (g === 'victoria') {   // the Cursed Eye lets her go and holds the hand; when it sleeps she is in the hands and can be put away
    const flying = () => window.__SAYO.vm.stage.flying; await G(() => { const S = window.__SAYO; S.run.streak = 85; S.run.eyeT = 0; S.vm.violence(); S.__eye = setInterval(() => { S.run.eyeT = 0; S.run.hp = 100; }, 50); }); check(await until(flying, 5000), `${id}: the eye holds, she tears loose`);
    await G((o) => { window.__SAYO.run.slot = o; }, o); await wait(1500); check(await G((o) => window.__SAYO.run.slot === o && window.__VM.api.current !== 'victoria', o), `${id}: on a row she can be put away`); check(await until(() => window.__SAYO.judged.away > 0.03 && window.__SAYO.eyeNoise.mesh.visible, 5000), `${id}: and the eyes come`); await G((k) => { window.__SAYO.run.slot = k; }, k); await until(grown, 8000, g); check(await G(() => { const e = document.querySelector('#hud .vit'); return document.querySelector('#hud').classList.contains('eye3') && +getComputedStyle(e).opacity < 0.05; }), `${id}: the interface is gone`);
    await G(() => { window.__SAYO.run.streak = 10; }); check(await until((air) => { const T = window.__SAYO.vm.stage; return !T.flying && (air ? T.S.name === 'hold' && window.__VM.cur.group.scale.x === 1 : !T.live); }, 15000, id === 'victoria.x'), `${id}: it sleeps, ${id === 'victoria.x' ? 'she hangs by the hand again, she is never held' : 'the hands have her'}`); check(await until(() => !document.querySelector('#hud').classList.contains('eye2') && +getComputedStyle(document.querySelector('#hud .vit')).opacity > 0.9, 5000), `${id}: the interface is back`);
    await G((o) => { clearInterval(window.__SAYO.__eye); window.__SAYO.run.streak = 0; window.__SAYO.run.slot = o; }, o); check(await until((g) => window.__VM.api.current !== g && !window.__SAYO.vm.stage.live, 6000, g), `${id}: put away, nothing flies`); await G((k) => { window.__SAYO.run.slot = k; }, k); await until(grown, 8000, g);
  }
  await G((g) => { const S = window.__SAYO; delete S.wallet.wear[g]; S.vm.redress(); }, g); check((await shells()) === 0, `${id}: taken off, nothing is left of it`);
}

// the others: something comes out of the weapon when it is looked at, and a shot sends it home
for (const g of ['carillon', 'skullmg', 'nocturne', 'reaper', 'organ']) {
  await fresh(); await G((g) => { const S = window.__SAYO, w = S.wallet, k = S.WEAPONS[g].slot; if (!w.skins.includes(g + '.x')) w.skins.push(g + '.x'); w.wear[g] = g + '.x'; S.run.loadout[k] = g; S.run.slot = k; }, g);
  check(await until((g) => window.__VM.api.current === g && window.__VM.cur?.soul?.kind === 'fam', 20000, g), `${g}.x: it is inhabited`); await until(() => !(window.__VM.st.insT > -1) && window.__VM.cur.soul.S.flight < 0, 15000);
  await G(() => window.__VM.api.inspect()); const out = await until(() => window.__VM.cur.soul.root.visible, 4000); await G(() => window.__VM.api.shot(window.__SAYO.WEAPONS[window.__VM.api.current], 1)); check(out && await until(() => !window.__VM.cur.soul.root.visible, 8000), `${g}.x: it comes out, and a shot sends it back`);
}

await b.close();
console.log(ok.map((x) => '  ✓ ' + x).join('\n'));
if (errs.length) fail.push('page errors: ' + errs.slice(0, 3).join(' | '));
if (fail.length) { console.error('SOFTLOCK FAIL\n - ' + fail.join('\n - ')); process.exit(1); }
console.log(`SOFTLOCK OK — ${ok.length} checks`);
