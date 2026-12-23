// How hard is the Grinning Mask? Plays the event headless with the real combat, for builds of different strength.
// The bot is human-ish: it needs a moment to change targets, fires part of the time, and circles at run speed. node tools/wager-sim.mjs [tries]
import { makeRng } from '../src/core/rng.js'; import { makeRun, tickRun, hurt, passives, maxHp } from '../src/progression/run.js'; import { makeOffer, applyCard } from '../src/progression/cards.js';
import { makeMobs } from '../src/enemies/mobs.js'; import { makeDirector, tickDirector } from '../src/enemies/director.js'; import { makeAffixes, assignAffix, tickAffixes, onElitHitPlayer } from '../src/enemies/affixes.js';
import { makeCombat, tickCombat, damageMob, IMPLEMENTED_CARDS } from '../src/combat/combat.js'; import { makeWorld } from '../src/world/collision.js'; import { WEAPONS } from '../src/data/weapons.js'; import { ELITES } from '../src/data/balance.js';
import { WAGER, startWager, tickWager, wagerKill, wagerWave } from '../src/progression/wager.js';
const TRIES = +(process.argv[2] ?? 6), allowed = new Set(IMPLEMENTED_CARDS), BUILDS = { 'early  (4 min, 10 cards)': [4, 0, 10, 0.5, 0], 'middle (15 min, 35 cards)': [15, 3, 35, 1.3, 0], 'late   (35 min, 80 cards)': [35, 7, 80, 2.6, 0], 'monster(35 min, 110 cards, x3 dmg)': [35, 7, 110, 4, 2] };
for (const [name, [min, stage, cards, pace, extra]] of Object.entries(BUILDS)) {
  const out = [];
  for (let k = 0; k < TRIES; k++) {
    const seed = 11 + k * 7, run = makeRun('requiem', seed), rng = makeRng(seed), mobs = makeMobs(), dir = makeDirector(), cb = makeCombat(), af = makeAffixes(), world = makeWorld([], 45); run.t = min * 60; run.stage = stage; run.level = Math.round(6 + cards * 0.55); run.pace = pace; run.C = 0; tickRun(run, 0.01);
    for (let i = 0; i < cards; i++) { const o = makeOffer(rng, run.stats, run.stacks, { allowed, cursed: false }); const p = o[rng.int(0, o.length - 1)]; applyCard(run.stats, run.stacks, p); ((run.cardRar ??= {})[p.id] ??= {})[p.rarity] = (run.cardRar[p.id][p.rarity] ?? 0) + 1; }
    const P = { x: 0, y: 0, z: 18, yaw: 0, pitch: 0, dash: { iframes: 0 }, onGround: true }; let later = [], took = 0, lag = 0, tgt = null; run.hp = maxHp(run);
    const ctx = { run, rng, mobs, world, eye: { x: 0, y: 1.65, z: 0 }, yaw: 0, pitch: 0, later: (t, fn) => later.push({ t, fn }), onKill() { run.kills++; wagerKill(run); }, onHit() {} };
    const dmg = (m, d, o) => damageMob(ctx, m, d * (1 + extra), o), hit = (d) => { took += hurt(run, d, rng, P.dash.iframes > 0); };
    const mctx = { player: P, world, events: { onHitPlayer(m, d) { hit(d); if (m.affix) onElitHitPlayer(af, m, { run }); }, beam() {}, slam() {} }, damageMob: dmg, telegraph() {} };
    const spawn = (t, x, z, o = {}) => { if (!o.elite && rng.next() < WAGER.elites) o = { ...o, elite: 1, hpMul: ELITES.t1.hp * WAGER.eliteHp * (o.hpMul ?? 1), dmgMul: ELITES.t1.dmg * (o.dmgMul ?? WAGER.dmgMul) }; const m = mobs.spawn(t, x, z, run, rng, { ...o, hpMul: (o.hpMul ?? 1) / (1 + extra) }); if (m && o.elite) assignAffix(m, o.elite, rng); };
    const dctx = { alive: () => mobs.alive, elitesEnabled: true, world, player: P, yaw: 0, half: 45, spawn, creditMul: () => 1 }, dt = 1 / 60;
    const W = startWager(run, rng); if (!W) continue; let end = null, dashT = 0, t = 0;
    while (end === null && run.hp > 0) {
      t += dt; tickRun(run, dt); passives(run, dt, false); const a = t * 7.5 / 18; P.x = Math.sin(a) * 18; P.z = Math.cos(a) * 18; P.dash.iframes -= dt;
      if ((dashT -= dt) <= 0 && mobs.near(P.x, P.z, 3).some((m) => m.active && m.state !== 'dead')) { dashT = 2.5; P.dash.iframes = 0.3; }
      if (!tgt || !tgt.active || tgt.state === 'dead') { lag = lag > 0 ? lag - dt : lag; if (lag <= 0) { let bd = 1e9; tgt = null; for (const m of mobs.list) if (m.active && m.state !== 'dead' && m.state !== 'spawn') { const d = Math.hypot(m.x - P.x, m.z - P.z); if (d < bd) { bd = d; tgt = m; } } lag = 0.22; } }
      const T = tgt && tgt.active && tgt.state !== 'dead' ? tgt : null;
      if (T) { const dx = T.x - P.x, dz = T.z - P.z; P.yaw = ctx.yaw = Math.atan2(-dx, -dz) + Math.sin(t * 5) * 0.03; P.pitch = ctx.pitch = Math.atan2(T.y + T.height * 0.55 - 1.65, Math.hypot(dx, dz)); }
      ctx.eye.x = P.x; ctx.eye.z = P.z; tickCombat(cb, dt, { fire: !!T && t > WAGER.read, cycle: false }, ctx); tickDirector(dir, dt, run, rng, dctx); mobs.update(dt, mctx); tickAffixes(af, dt, { run, player: P, mobs, hurtPlayer: hit });
      if ((W.beat -= dt) <= 0) { W.beat = WAGER.beat; for (const w of wagerWave(run, rng)) if (mobs.alive < 160) { const b = rng.next() * 6.283, r = 12 + rng.next() * 14; spawn(w.type, P.x + Math.sin(b) * r, P.z + Math.cos(b) * r, w); } }
      for (let i = later.length - 1; i >= 0; i--) if ((later[i].t -= dt) <= 0) { const f = later[i].fn; later.splice(i, 1); f(); }
      end = tickWager(run, dt);
    }
    out.push({ win: end === true, dead: run.hp <= 0, t, n: W.n / W.need, need: W.need, gun: W.id, took: took / maxHp(run), fury: W.fury });
  }
  const av = (f) => out.reduce((s, o) => s + f(o), 0) / out.length;
  console.log(name.padEnd(36), `won ${out.filter((o) => o.win).length}/${out.length}  died ${out.filter((o) => o.dead).length}  need ${out[0].need}  progress ${(av((o) => o.n) * 100).toFixed(0)}%  time ${av((o) => o.t).toFixed(0)}s  damage taken ${(av((o) => o.took) * 100).toFixed(0)}% of max hp  fury ${av((o) => o.fury).toFixed(1)}`);
}
