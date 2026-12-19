// Headless accelerated run with the real game modules (no rendering): director, mobs + AI, hitscan combat,
// skills, XP, level-up picks, elites, reliquary. A perfect-aim, non-dodging bot (god mode by default) —
// used to compare economy telemetry against tools/sim.py.  Usage: node tools/headless-run.mjs [minutes] [seed] [--mortal]
import { makeRng } from '../src/core/rng.js';
import { makeRun, tickRun, addXp, levelUp, hurt, passives, maxHp } from '../src/progression/run.js';
import { killXp } from '../src/progression/xp.js';
import { makeOffer, applyCard, rollCard } from '../src/progression/cards.js';
import { chestChance, spin } from '../src/progression/reliquary.js';
import { makeMobs } from '../src/enemies/mobs.js';
import { makeDirector, tickDirector } from '../src/enemies/director.js';
import { makeAffixes, assignAffix, tickAffixes, onElitHitPlayer, onEliteDeath } from '../src/enemies/affixes.js';
import { makeCombat, tickCombat, damageMob, IMPLEMENTED_CARDS } from '../src/combat/combat.js';
import { makeSkills, tickSkills } from '../src/combat/skills.js';
import { WEAPONS } from '../src/data/weapons.js';
import { makeWorld } from '../src/world/collision.js';
import { makeHazards, tickHazards, resetHazards } from '../src/enemies/hazards.js';
import { spawnBoss, tickBoss } from '../src/enemies/bossAI.js';
import { makeBell, tickBell } from '../src/world/bell.js';

const MIN = +(process.argv[2] ?? 20), SEED = +(process.argv[3] ?? 1), GOD = !process.argv.includes('--mortal'), STRAFE = process.argv.includes('--strafe');
const world = makeWorld([], 60);   // open 120 m arena (economy check; geometry only slows pathing)
const run = makeRun('requiem', SEED), rng = makeRng(SEED), mobs = makeMobs(), dir = makeDirector(), cb = makeCombat(), sk = makeSkills(), af = makeAffixes();
const player = { x: 4, y: 0, z: 20, yaw: 0, pitch: 0, dash: { iframes: 0 }, onGround: true };
const hz = makeHazards(), bell = makeBell(), bossLog = []; let bossStart = 0, bossHp0 = 0, bossDmg = 0;
let later = [], hpLost = 0, deathAt = null;
const ctx = { run, rng, mobs, world, eye: { x: 0, y: 1.65, z: 0 }, yaw: 0, pitch: 0, later: (t, fn) => later.push({ t, fn }),
  onKill(m) { if (m.affix) onEliteDeath(af, m); orbsXp += killXp(m.cost, run.C); if (run.t - (run.lastChestT ?? 0) > 600 || rng.next() < chestChance(m.cost, run.C, run.stats.luck ?? 0) + (m.elite ? 0.01 : 0)) { run.lastChestT = run.t; openChest(); } } };
let orbsXp = 0;
const allowed = new Set(IMPLEMENTED_CARDS);
function openChest() {
  run.chests++; const r = spin(rng, run.stage, false, run.loadout);
  if (r.equip) run.loadout[WEAPONS[r.weapon].slot] = r.weapon;
  else { const c = rollCard(rng, r.consolation, run.stats, run.stacks, new Set(), allowed); applyCard(run.stats, run.stacks, c); }
}
const hurtPlayer = (d) => { const t = hurt(run, d, rng, false); hpLost += t; if (GOD) run.hp = maxHp(run); return t; };
const mctx = { player, world, events: { onHitPlayer(m, d) { hurtPlayer(d); if (m.affix) onElitHitPlayer(af, m, { run }); }, beam() {}, slam() {} },
  damageMob: (m, d, o) => damageMob(ctx, m, d, o), telegraph() {} };
const dctx = { alive: () => mobs.alive, elitesEnabled: true, world, player, yaw: 0, half: 60, spawn: (t, x, z, o) => { const m = mobs.spawn(t, x, z, run, rng, o); if (m && o.elite) assignAffix(m, o.elite, rng); } };
const sctx = { run, player, mobs, damageMob: (m, d, o) => damageMob(ctx, m, d, o), setWorldScale() {} };
const actx = { run, player, mobs, hurtPlayer };
const bctx = { run, rng, player, world, mobs, hazards: hz, half: 60, fx: null, setDark() {}, eclipse: false, spawnMob: (t, x, z, o = {}) => dctx.spawn(t, x, z, o) };
const hctx = { player, world, fx: null, hurt: (d) => { const k = hurtPlayer(d); bossDmg += k; }, slow: (x) => { run.slowT = Math.max(run.slowT ?? 0, x); } };
const bellCtx = { rng, run, player, groundY: () => 0, eclipse: false,
  spawnBoss: (i, x, z) => { const b = spawnBoss(bctx, i, x, z); bossStart = run.t; bossHp0 = b.m.maxHp; bossDmg = 0; return b; },
  onClear: (b) => { run.stage++; resetHazards(hz); bossLog.push({ boss: b.def.id + (b.def.loop ? '+' + b.def.loop : ''), at: (bossStart / 60).toFixed(1), ttk: Math.round(run.t - bossStart), lvl: run.level, hp: Math.round(bossHp0), hazDmg: Math.round(bossDmg) }); } };
const dt = 1 / 60, rows = [];
const best = () => { let b = null, bd = 1e9; for (const m of mobs.list) if (m.active && m.state !== 'dead' && m.state !== 'spawn') { const d = Math.hypot(m.x - player.x, m.z - player.z); if (d < bd) { bd = d; b = m; } } return [b, bd]; };
for (let step = 0; step < MIN * 60 * 60; step++) {
  tickRun(run, dt); passives(run, dt, !STRAFE);
  if (STRAFE) { const a = run.t * 7.5 / 22; player.x = Math.sin(a) * 22; player.z = Math.cos(a) * 22; }   // kite a 22 m circle at run speed
  // bot: best weapon = slot 3 if owned, melee if a target is very close, aim perfectly
  let [t, d] = best();
  if (bell.boss && bell.boss.m.state !== 'dead' && !bell.boss.m.hidden && !bell.boss.m.invuln) { t = bell.boss.m; }
  const want = d < 3 ? 2 : run.loadout[3] ? 3 : 1; if (run.loadout[want]) run.slot = want;
  if (t) { const dx = t.x - player.x, dz = t.z - player.z, dy = t.y + t.height * 0.55 - 1.65; player.yaw = Math.atan2(-dx, -dz); player.pitch = Math.atan2(dy, Math.hypot(dx, dz)); }
  ctx.eye.x = player.x; ctx.eye.z = player.z; ctx.yaw = player.yaw; ctx.pitch = player.pitch;
  tickCombat(cb, dt, { fire: !!t, cycle: false }, ctx);
  tickSkills(sk, dt, { wave: true, sande: false }, sctx);
  dctx.yaw = player.yaw; dctx.creditMul = () => (bell.phase === 'tolling' && bell.holdT > 0 ? 2 : 1); tickDirector(dir, dt, run, rng, dctx);
  mobs.update(dt, mctx); tickAffixes(af, dt, actx);
  tickBell(bell, dt, bellCtx); if (bell.boss) tickBoss(bell.boss, dt, bctx); tickHazards(hz, dt, hctx);
  if (bell.boss && run.t - bossStart > 0 && (run.t - bossStart) % 60 < dt) { const m = bell.boss.m; console.log("  boss", bell.boss.def.id, Math.round(run.t - bossStart) + "s", (m.hp / m.maxHp * 100).toFixed(0) + "%", "d=" + Math.hypot(m.x - player.x, m.z - player.z).toFixed(0), "y=" + m.y.toFixed(1), "mv=" + bell.boss.move, m.invuln ? "INVULN" : "", m.hidden ? "HIDDEN" : ""); }
  for (let i = later.length - 1; i >= 0; i--) if ((later[i].t -= dt) <= 0) { const f = later[i].fn; later.splice(i, 1); f(); }
  // orbs fly in within ~2.5 s; model as immediate pickup
  if (orbsXp) { addXp(run, orbsXp); orbsXp = 0; }
  while (run.pendingLevels > 0) { const o = makeOffer(rng, run.stats, run.stacks, { allowed, cursed: false }); applyCard(run.stats, run.stacks, o[rng.int(0, 2)]); levelUp(run); }
  if (!GOD && run.hp <= 0) { deathAt = run.t; break; }
  if (step % (5 * 3600) === 5 * 3600 - 1) rows.push({ min: Math.round(run.t / 60), kills: run.kills, lvl: run.level, C: +run.C.toFixed(2), alive: mobs.alive, elites: run.elites, chests: run.chests, loadout: Object.values(run.loadout).join('/'), hpLostPerMin: Math.round(hpLost / (run.t / 60)) });
}
console.table(rows);
console.table(bossLog);
if (bell.boss) console.log('boss alive at end:', bell.boss.def.id, 'hp', (bell.boss.m.hp / bell.boss.m.maxHp * 100).toFixed(0) + '%', 'for', Math.round(run.t - bossStart), 's');
if (deathAt) console.log('DIED at', (deathAt / 60).toFixed(1), 'min, kills', run.kills, 'level', run.level);
