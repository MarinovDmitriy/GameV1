// Player combat: hitscan weapons (ray / pellets / cone / melee), magazines (reload.js), crits, on-hit & on-kill procs.
// No ballistics anywhere: every hit is resolved the instant the trigger fires.
import { roundsOf, setRounds, addShare, tickReload, sheathLoad, stopReload, spend, veinOpen } from './reload.js';
import { FLY, aimAt, chainFrom, goalOf } from './hunt.js';
import { feudMul, feudKill, feudReach, tickFeud } from './feud.js';
import { judged, judge, judgeMul, tickJudge, curseOf, feedEye, tickHeart, JUDGE, verdictEvery, HER, DUEL, BYE_COLOR, farewellMul, makeMarks, plant, tickMarks } from './judge.js';
import { makeWaves, throwWave, tickWaves } from './waveShots.js';
import { addBurst } from '../progression/history.js';
import { MELEE } from '../data/weapons.js';
import { shaveRelic } from '../progression/relics.js';
import { rayBlocked, groundAt } from '../world/collision.js';
import { rayMob } from '../enemies/mobs.js';
import { weaponOf, fireInterval, hitDamage, targetMul, heal, maxHp } from '../progression/run.js';
import { playerDmgMul } from '../progression/xp.js';
import { absorb } from '../enemies/affixes.js';
import { strip, penOf, tearOf } from './armor.js';

const DEG = Math.PI / 180;

export function makeCombat() {
  return { cool: 0, swap: 0, reload: null, dashSeen: -9, sinceShot: 9, shotCount: 0, lastSlot: 1, combo: 0, lastSwingT: -9, hand: 0, fireHeld: false, holdT: 0, charge: 0, buffer: 0, plunge: null, dashId: -1, dashLive: false, dashEndT: -9, dashUsed: true, waves: makeWaves(), marks: makeMarks(), bye: 0 };
}

export function viewDir(yaw, pitch) {
  const cp = Math.cos(pitch);
  return [-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp];
}
function spreadDir(d, deg, rng) {
  if (!deg) return d;
  const a = rng.range(0, Math.PI * 2), r = Math.sqrt(rng.next()) * Math.tan(deg * DEG);
  // build orthonormal basis around d
  const up = Math.abs(d[1]) < 0.99 ? [0, 1, 0] : [1, 0, 0];
  const rx = [up[1] * d[2] - up[2] * d[1], up[2] * d[0] - up[0] * d[2], up[0] * d[1] - up[1] * d[0]], rl = Math.hypot(...rx);
  rx[0] /= rl; rx[1] /= rl; rx[2] /= rl;
  const ux = [d[1] * rx[2] - d[2] * rx[1], d[2] * rx[0] - d[0] * rx[2], d[0] * rx[1] - d[1] * rx[0]];
  const v = [d[0] + (rx[0] * Math.cos(a) + ux[0] * Math.sin(a)) * r, d[1] + (rx[1] * Math.cos(a) + ux[1] * Math.sin(a)) * r, d[2] + (rx[2] * Math.cos(a) + ux[2] * Math.sin(a)) * r];
  const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l];
}

/** SAYONARA: every petal on every body is torn off at once. */
function goodbye(cb, ctx, w, k) {
  const all = [...cb.marks.map]; cb.marks.map.clear(); cb.marks.last = null; ctx.run.petals = 0;
  for (const [m, q] of all) if (q.n > 0 && m.active && m.state !== 'dead') {
    const { dmg, crit } = hitDamage(ctx.run, w, ctx.rng), y = m.y + m.height * 0.6; ctx.fx?.farewell?.(m, q.n, k > 1);
    const all = dmg * farewellMul(q.n) * k, x = m.x, z = m.z; damageMob(ctx, m, all * traitMul(w, m, 0, ctx.run), { crit, proc: 1, weapon: w, x, y, z });
    splash(ctx, x, y, z, DUEL.r, all * DUEL.burst, m, BYE_COLOR);   // those who stand close
  }
}
// ctx: { run, rng, mobs, world, eye:{x,y,z}, yaw, pitch, fx, onKill(m), cycleSlot }
export function tickCombat(cb, dt, input, ctx) {
  const { run } = ctx;
  cb.cool = Math.max(cb.cool - dt, -dt);   // no debt: a silent gun used to pay back every round it had not fired in one tick
  cb.swap -= dt; cb.sinceShot += dt; tickFeud(run, dt);
  if ((input.cycle || (input.slot && input.slot !== run.slot)) && !run.stats.cursed_duel && !run.wager) {   // Duellist's Oath seals the holster, and so does the Grinning Mask
    for (let k = 1; k <= 2; k++) { const s = ((run.slot - 1 + k) % 2) + 1; if (run.loadout[s]) { if (s !== run.slot) { run.slot = s; cb.swap = 0.22; stopReload(cb, ctx.fx); cb.railT = 0; run.swapT = run.t + 3; ctx.fx?.swap?.(s); } break; } }
  }
  if (cb.sent?.length) for (let i = 0; i < cb.sent.length; i++) { const s = cb.sent[i]; s.t -= dt; if (s.t > 0) continue; cb.sent.splice(i--, 1); if (run.hp > 0) meleeStrike(cb, s.w, ctx, s.mode, s.at); }
  if (cb.waves.list.length) tickWaves(cb.waves, dt, ctx.mobs, (v, m, L) => {
    const { dmg, crit } = hitDamage(run, v.weapon, ctx.rng), dd = dmg * v.mul * targetMul(run, m, L); damageMob(ctx, m, dd, { crit, proc: 0.7, weapon: v.weapon, x: m.x, y: m.y + m.height * 0.6, z: m.z }); leech(ctx, dd * 0.5, [m]); ctx.fx?.waveHit?.(v, m);
  }, (v) => ctx.fx?.waveEnd?.(v));
  if (cb.marks.map.size || run.petals) run.petals = tickMarks(cb.marks, dt, !!cb.reload, ctx.mobs.list);   // SAYONARA's flowers
  if (run.streak || run.rage) {   // VICTORIA's eye
    run.maxHpNow = maxHp(run); if (tickJudge(run, dt, { rest: !!ctx.eyeRest, boss: !!ctx.eyeBoss, prey: !ctx.eyeToll && ctx.mobs.list.some((m) => m.active && m.state !== 'dead' && !m.hidden) }) === 'starved') { run.hp = 0; run.lastHitBy = 'the hunger of the Cursed Eye'; ctx.fx?.starved?.(); return; }
  }
  const w = weaponOf(run); if (!w) return;
  if (cb.openId !== w.id || (run.dashT ?? -9) > (cb.openDash ?? -9)) { cb.open = w.opening?.n ?? 0; cb.openId = w.id; cb.openDash = run.dashT ?? -9; }   // Black Sunday: a swap or a dash opens it again
  let mute = false;
  if (w.judge) {      // the struggle for her heart: while it lasts the reload key belongs to it, and an empty magazine waits
    const was = run.heart?.on > 0, said = tickHeart(run, dt, { fired: cb.reload ? 9 : cb.sinceShot, squeeze: !!input.reload, rest: !!ctx.eyeRest }); if (said === 'bow') cb.shotCount = Math.ceil(cb.shotCount / verdictEvery(run, w)) * verdictEvery(run, w);
    if (said) ctx.fx?.heart?.(said); if (was || said) { input = { ...input, reload: false }; } mute = run.heart?.mute > 0;
  } else if (run.heart?.on) { run.heart.on = 0; run.heart.t = 0; judged.pull = 0; }
  const held = w.judge && run.heart?.on > 0 && roundsOf(run, w) < 1 ? true : tickReload(cb, dt, input, ctx, w) || mute;   // empty or in the middle of a reload
  if (cb.bye) { const k = cb.bye; cb.bye = 0; goodbye(cb, ctx, w, k); }
  if (cb.burst) { const e = ctx.eye; splash(ctx, e.x, e.y - 0.6, e.z, 6, w.dmg * (w.pellets ?? 1) * w.rate * 0.5 * playerDmgMul(run.level) * cb.burst, null, 0xb01018); ctx.fx?.reloadBlast?.(6); cb.burst = 0; }
  // spin-up weapons (Requiem): the rotor winds up while the trigger is held, winds down otherwise
  if (w.spin) cb.spin = Math.max(0, Math.min(1, (cb.spin ?? 0) + (input.fire && cb.swap <= 0 && !held ? dt / w.spin.t : -dt / (w.spin.t * (held ? 3 : 0.6)))));   // hands full of belt: the rotor coasts
  else cb.spin = 0;
  if (w.kind === 'melee') { sheathLoad(run, dt); tickMelee(cb, dt, input, ctx, w); return; }
  if (w.kind === 'rail') { if (held) { cb.railT = 0; cb.fireHeld = !!input.fire; ctx.fx?.railCharge?.(0); } else tickRail(cb, dt, input, ctx, w); return; }
  if (w.kind === 'beam') { if (!input.fire && !held) { cb.focus = Math.max(0, (cb.focus ?? 0) - dt * 1.5); cb.focusM = null; } ctx.fx?.focus?.(cb.focus ?? 0, !!input.fire && !held); }
  cb.fireHeld = !!input.fire;
  if (!input.fire || cb.cool > 0 || cb.swap > 0 || held) return;

  const interval = fireInterval(run, w) / (w.spin ? w.spin.min + (1 - w.spin.min) * cb.spin : 1);
  // fire possibly several times this tick at very high rates
  while (cb.cool <= 0) {
    cb.cool += interval;
    fireOnce(cb, w, ctx);
    cb.sinceShot = 0; cb.shotCount++;
    if (roundsOf(run, w) < 1 && !veinOpen(run)) break;   // the last one is out: nothing more until it is loaded
  }
}

/** A kill for the eye: what it gives back, and whether it wakes further. */
function fed(ctx) { const { run } = ctx, r = judge(run), k = curseOf(run).kill; if (k) heal(run, maxHp(run) * k); if (r.saved) heal(run, maxHp(run) * JUDGE.crumb); if (r.up) ctx.fx?.awake?.(r.up); if (r.saved) ctx.fx?.crumb?.(); }
function fireOnce(cb, w, ctx) {
  const { run, rng, mobs, world, eye, yaw, pitch } = ctx;
  const d = viewDir(yaw, pitch);
  const { left, k: magK } = spend(run, w, rng); run.shotK = magK;   // left: rounds that were in the gun, this one included
  ctx.fx?.shot?.(w, cb.shotCount);
  if (w.tithe) { run.hp = Math.max(1, run.hp * (1 - w.tithe.cost)); run.titheUp = true; }   // Martyr: the powder is you
  if (w.kind === 'ray' || w.kind === 'pellets') {
    const n = w.kind === 'pellets' ? w.pellets : 1, proc = w.kind === 'pellets' ? 0.5 : 1;
    const knell = w.knell && left === 1 ? w.knell : 1;   // SaYo: the last round of the drum
    const J = w.judge ? judgeMul(run) : 1, verdict = w.verdict && cb.shotCount % verdictEvery(run, w) === 0;   // Victoria: every Nth round is a golden lance through the whole line
    const sting = w.sting && cb.shotCount % w.sting.every === w.sting.every - 1, sure = !!sting || (knell > 1 && !!w.knellPierce);   // Widowmaker's needle, SaYo's awakened knell
    const open = w.opening && cb.open > 0 ? (cb.open--, w.opening.mul) : 1;
    for (let p = 0; p < n; p++) {
      const dir = spreadDir(d, w.spread, rng);
      let wallD = rayBlocked(world, eye.x, eye.y, eye.z, dir[0], dir[1], dir[2], 120);
      const pd = ctx.shootProj?.(eye, dir, wallD) ?? -1;   // shootable boss projectiles (moths, orbs) block the shot
      if (pd >= 0) wallD = pd;
      const hits = [];
      for (const m of mobs.list) if (m.active && m.state !== 'dead' && m.state !== 'spawn' && !m.hidden) {
        const t = rayMob(eye.x, eye.y, eye.z, dir[0], dir[1], dir[2], m); if (t >= 0 && t < wallD) hits.push([t, m]);
      }
      hits.sort((a, b) => a[0] - b[0]);
      if (w.judge && hits.length) { const sip = curseOf(run).sip; if (sip) heal(run, maxHp(run) * sip); }   // one sip a round, however many it goes through
      const pierce = verdict || (sting && w.sting.pierce) || (knell > 1 && w.knellPierce) ? 99 : 1 + (w.pierce ?? 0); let endD = wallD;
      for (let h = 0; h < Math.min(pierce, hits.length); h++) {
        const [t, m] = hits[h]; endD = t;
        const { dmg: dmg0, crit } = hitDamage(run, w, rng, sure), dmg = dmg0 * J * (w.duel ? DUEL.body : 1);
        if (w.duel) plant(cb.marks, m);   // in everyone it goes through
        const dd = dmg * targetMul(run, m, t) * (verdict ? w.verdict.mul : 1) * knell * open * traitMul(w, m, h, run);
        damageMob(ctx, m, dd, { crit, proc, weapon: w, x: eye.x + dir[0] * t, y: eye.y + dir[1] * t, z: eye.z + dir[2] * t });
        weaponHit(ctx, m, w, dmg, t, dir, cb);
        if (verdict && w.verdict.burn) ignite(m, dmg * w.verdict.burn, FIRE, w);
        if (w.ricochet && h === 0) ricochet(ctx, m, w);
        if (w.splash) splash(ctx, eye.x + dir[0] * t, eye.y + dir[1] * t, eye.z + dir[2] * t, w.splash.r, dmg * w.splash.mul, m, w.judge ? HER.hit : undefined);
      }
      if (hits.length > pierce - 1 && hits.length) endD = hits[Math.min(pierce, hits.length) - 1][0];
      ctx.fx?.tracer?.(dir, Math.min(endD, 120), hits.length > 0, verdict || knell > 1 ? 0xffe08a : sting ? 0xffffff : open > 1 ? 0xffe0a0 : w.tracer);
      if (verdict) {
        if (hits.length) ctx.fx?.judged?.(hits[0][1]);
        const L = Math.min(wallD, 120) - 0.3, bx = eye.x + dir[0] * L, by = eye.y + dir[1] * L, bz = eye.z + dir[2] * L;
        ctx.fx?.boltMuzzle?.(dir, L, 0xb48ae6);
        const { dmg } = hitDamage(run, w, rng);
        splash(ctx, bx, by, bz, w.verdict.r, dmg * J * w.verdict.mul, null, HER.verdict);
      }
      if (w.blast && endD < 120) {   // Runebreaker: the shell detonates wherever it lands (enemy or wall)
        const bx = eye.x + dir[0] * (endD - 0.3), by = eye.y + dir[1] * (endD - 0.3), bz = eye.z + dir[2] * (endD - 0.3);
        const { dmg } = hitDamage(run, w, rng);
        splash(ctx, bx, by, bz, w.blast.r, dmg * w.blast.mul, hits.length ? hits[0][1] : null, w.tracer ?? 0xc090ff, w.blast.burn ? { per: dmg * w.blast.burn, w } : null);
        if (w.cluster) for (let k = 0; k < w.cluster.n; k++) {   // Doomsday: bomblets hop out of the crater
          const a = (k + rng.next()) / w.cluster.n * 6.283, d = 2.2 + rng.next() * w.blast.r * 0.75, cx = bx + Math.sin(a) * d, cz = bz + Math.cos(a) * d, cy = groundAt(world, cx, cz, 0.4, by + 1);
          const go = () => splash(ctx, cx, cy + 0.4, cz, w.cluster.r, dmg * w.cluster.mul, null, 0xff8038);
          if (ctx.later) ctx.later(0.18 + k * 0.07, go); else go();
        }
      }
    }
  } else if (w.kind === 'chain') {
    // Censer Arc: hitscan bolt to the first enemy on the line, then leaps to the nearest unhit enemies
    const dir = spreadDir(d, w.spread ?? 0, rng);
    const wallD = Math.min(w.range ?? 40, rayBlocked(world, eye.x, eye.y, eye.z, dir[0], dir[1], dir[2], w.range ?? 40));
    let first = null, ft = wallD;
    for (const m of mobs.list) if (m.active && m.state !== 'dead' && m.state !== 'spawn' && !m.hidden) {
      const t = rayMob(eye.x, eye.y, eye.z, dir[0], dir[1], dir[2], m); if (t >= 0 && t < ft) { ft = t; first = m; }
    }
    if (first && ctx.fx?.boltMuzzle) ctx.fx.boltMuzzle(dir, ft, w.tracer); else ctx.fx?.tracer?.(dir, ft, !!first, w.tracer);
    if (first) {
      const C = w.chain, hit = new Set([first]);
      let cur = first, k = 1;
      for (let j = 0; j <= C.jumps && cur; j++) {
        const { dmg, crit } = hitDamage(run, w, rng);
        damageMob(ctx, cur, dmg * k * targetMul(run, cur, ft), { crit, proc: j ? 0.35 : 1, weapon: w, x: cur.x, y: cur.y + cur.height * 0.6, z: cur.z });
        if (j === C.jumps) break;
        let next = null, bd = C.range;
        for (const o of mobs.near(cur.x, cur.z, C.range + 1)) {
          if (hit.has(o) || o.state === 'dead' || o.state === 'spawn' || o.hidden) continue;
          const dd = Math.hypot(o.x - cur.x, o.z - cur.z); if (dd < bd) { bd = dd; next = o; }
        }
        if (!next) break;
        arcFx(ctx, cur, next, w.tracer ?? 0x9fe0ff, rng);
        hit.add(next); cur = next; k *= C.falloff;
      }
      if (C.home && cur !== first && alive(first)) {   // awakened Censer: the bolt comes home
        const { dmg, crit } = hitDamage(run, w, rng); arcFx(ctx, cur, first, 0xffffff, rng);
        damageMob(ctx, first, dmg * 0.8 * targetMul(run, first, ft), { crit, proc: 0.35, weapon: w, x: first.x, y: first.y + first.height * 0.6, z: first.z });
      }
    }
  } else if (w.kind === 'beam') {   // Monstrance: focus builds while the beam stays on one body
    const range = w.range, wallD = rayBlocked(world, eye.x, eye.y, eye.z, d[0], d[1], d[2], range);
    const pd = ctx.shootProj?.(eye, d, wallD) ?? -1;
    let best = null, bt = pd >= 0 ? pd : wallD;
    for (const m of mobs.list) if (alive(m)) { const t = rayMob(eye.x, eye.y, eye.z, d[0], d[1], d[2], m); if (t >= 0 && t < bt) { bt = t; best = m; } }
    const F = w.focus, body = best?.linkTo ?? best;
    if (body && body === cb.focusM) cb.focus = Math.min(1, (cb.focus ?? 0) + fireInterval(run, w) / F.t);
    else if (body) { cb.focus = (cb.focus ?? 0) * F.keep; cb.focusM = body; }
    else { cb.focus = Math.max(0, (cb.focus ?? 0) - 0.04); cb.focusM = null; }
    if (best) {
      const { dmg, crit } = hitDamage(run, w, rng);
      damageMob(ctx, best, dmg * (F.min + (F.max - F.min) * cb.focus) * targetMul(run, best, bt), { crit, proc: 0.35, weapon: w, x: eye.x + d[0] * bt, y: eye.y + d[1] * bt, z: eye.z + d[2] * bt });
    }
    if (best && F.drink && cb.focus >= 1) heal(run, maxHp(run) * F.drink);
    ctx.fx?.beam?.(d, Math.min(bt, range), cb.focus, !!best);
  } else if (w.kind === 'melee') meleeStrike(cb, w, ctx, 'strike');
}

// ---------------------------------------------------------------- weapon traits (v0.16)
// h = how many bodies the round has already gone through
const FIRE = { max: 10, t: 3, spread: 4 };
const traitMul = (w, m, h, run) => (w.crescendo ? 1 + w.crescendo * h : 1) * (w.farewell && m.hp < m.maxHp * w.farewell.below ? w.farewell.mul : 1) * (w.ambush && (m.hp >= m.maxHp * w.ambush.above || (w.ambush.dash && run.t - (run.dashT ?? -9) < w.ambush.dash)) ? w.ambush.mul : 1) * (w.vsBurn && (m.linkTo ?? m).burnT > 0 ? w.vsBurn : 1) * (w.pinned && m.rootT > 0 ? w.pinned : 1) * (w.haul && (m.boss || m.custom) ? w.haul.boss : 1);
const light = (m) => !m.custom && !m.boss && !m.linkTo;

/** Stack fire on a body: `per` = dps per stack. The strongest source sets the stack value. */
export function ignite(m, per, B, weapon = null) {
  if (m.linkTo) m = m.linkTo;
  if (!m.active || m.state === 'dead' || m.invuln) return;
  m.burnN = Math.min(B.max, (m.burnT > 0 ? m.burnN : 0) + 1); m.burnPer = Math.max(m.burnT > 0 ? m.burnPer : 0, per);
  m.burnT = B.t; m.burnR = B.spread ?? 4; m.burnW = weapon;
}
// Move a body by (dx, dz) metres through its own velocity (the AI damps velocity at 6/s, so v = 6·d), collisions included; root: s pinned.
function shove(ctx, m, dx, dz, root = 0) {
  if (!light(m)) return;
  if (ctx.remoteStatus) { ctx.remoteStatus(m, dx, dz, root); return; }   // co-op client: the host owns movement
  const k = (m.elite ? 0.6 : 1) * (m.type === 'juggernaut' || m.type === 'warden' ? 0.5 : 1);
  m.vx = dx * 6 * k; m.vz = dz * 6 * k; if (root) m.rootT = Math.max(m.rootT ?? 0, root);
}
export { shove };
/** Barrier laid on by a weapon: each hit adds `hit` of max HP, this source alone never lifts it past `cap`. */
function plate(run, p, n = 1) { const mh = maxHp(run), top = mh * p.cap; if (run.barrier < top) run.barrier = Math.min(top, run.barrier + mh * p.hit * n); }
function weaponHit(ctx, m, w, dmg, dist, dir, cb) {
  const { mobs, rng, eye, run } = ctx;
  if (w.burn) ignite(m, dmg * w.burn.mul, w.burn, w);
  if (w.kindle && cb.shotCount % w.kindle.every === 0) ignite(m, dmg * w.kindle.mul, w.kindle, w);   // Auto-da-Fé
  if (w.plate) plate(run, w.plate);
  if (w.bite) { const b = m.linkTo ?? m; if (!(b.markT > run.t && b.markG === b.gen && b.mark > w.bite.v)) { b.mark = w.bite.v; b.markT = run.t + w.bite.t; b.markG = b.gen; } }   // the Midwife never dulls a blood-eye's mark
  if (w.drink && dist < w.drink.range) {   // the Butcher: a budget per second, so a crowd is a meal and not immortality
    if (!(run.t - (run.drinkT ?? -9) < 1)) { run.drinkT = run.t; run.drinkN = 0; }
    if (run.drinkN < w.drink.cap) { run.drinkN += w.drink.heal; heal(run, maxHp(run) * w.drink.heal); }
  }
  if (w.swarm && (cb.swarmN = (cb.swarmN ?? 0) + 1) >= w.swarm.every) { cb.swarmN = 0; const d = dmg * w.swarm.mul, o = { x: m.x, y: m.y, z: m.z, height: m.height }; if (ctx.later) ctx.later(0.12, () => seeker(ctx, o, d, 0xffa040)); else seeker(ctx, o, d, 0xffa040); }   // Locust
  if (w.thunder && (cb.thunderN = (cb.thunderN ?? 0) + 1) >= w.thunder.every) {   // Stormcrow, awakened Requiem
    cb.thunderN = 0; ctx.fx?.zap?.(m.x, m.y + 14, m.z, m.x, m.y, m.z, 0xffe8d8); splash(ctx, m.x, m.y + 1, m.z, w.thunder.r, dmg * w.thunder.mul, null, 0xffd8c0);
  }
  if (w.pin) shove(ctx, m, 0, 0, w.pin);
  if (w.push && dist < w.push.range) { const L = Math.hypot(dir[0], dir[2]) || 1, k = w.push.d * (1 - dist / w.push.range); shove(ctx, m, dir[0] / L * k, dir[2] / L * k); }
  if (w.haul) {
    const dx = eye.x - m.x, dz = eye.z - m.z, L = Math.hypot(dx, dz) || 1, D = Math.max(0, Math.min(w.haul.max, L - w.haul.to));
    shove(ctx, m, dx / L * D, dz / L * D, w.haul.root);
    if (light(m)) ctx.fx?.chain?.(m);
  }
  if (w.nails && m.state !== 'dead') {
    const b = m.linkTo ?? m; b.nails = (b.nails ?? 0) + 1;
    if (b.nails >= w.nails.max) { b.nails = 0; splash(ctx, m.x, m.y + m.height * 0.5, m.z, w.nails.r, dmg * w.nails.mul, null, 0xff3058); if (w.nails.hatch && run.t >= (run.hatchT ?? 0)) { run.hatchT = run.t + w.nails.hatch; ctx.spawnGhost?.(m.x, m.y + 1.2, m.z); } }
  }
  if (w.splinter && rng.next() < w.splinter.p) {
    const S = w.splinter, near = mobs.near(m.x, m.z, S.r + 1).filter((o) => o !== m && alive(o) && Math.hypot(o.x - m.x, o.z - m.z) < S.r).slice(0, S.n);
    for (const o of near) { ctx.fx?.zap?.(m.x, m.y + m.height * 0.6, m.z, o.x, o.y + o.height * 0.6, o.z, 0xffd080); damageMob(ctx, o, dmg * S.mul * targetMul(run, o, dist), { proc: 0.2, weapon: w, x: o.x, y: o.y + 1, z: o.z }); }
  }
}
function ricochet(ctx, first, w) {   // Carillon: body to body, each time to the nearest one not yet rung
  const { run, rng, mobs } = ctx, R = w.ricochet, hit = new Set([first]);
  let cur = first, k = 1;
  for (let j = 0; j < R.jumps; j++) {
    let next = null, bd = R.range;
    for (const o of mobs.near(cur.x, cur.z, R.range + 1)) { if (hit.has(o) || !alive(o)) continue; const dd = Math.hypot(o.x - cur.x, o.z - cur.z); if (dd < bd) { bd = dd; next = o; } }
    if (!next) break;
    k *= R.gain; hit.add(next);
    const a = { x: cur.x, y: cur.y + cur.height * 0.6, z: cur.z }, b = next, { dmg, crit } = hitDamage(run, w, rng), kk = k;
    const go = () => { ctx.fx?.zap?.(a.x, a.y, a.z, b.x, b.y + b.height * 0.6, b.z, w.tracer); if (alive(b)) damageMob(ctx, b, dmg * kk * targetMul(run, b, bd), { crit, proc: 0.5, weapon: w, x: b.x, y: b.y + b.height * 0.6, z: b.z }); };
    if (ctx.later) ctx.later(0.05 * (j + 1), go); else go();
    cur = next;
  }
}
// Longinus: hold to charge, let go to loose. The lance ignores walls and hits everything on the line.
function tickRail(cb, dt, input, ctx, w) {
  const { run, rng, mobs, eye, yaw, pitch } = ctx, held = !!input.fire;
  if (held && cb.cool <= 0 && cb.swap <= 0) cb.railT = Math.min(w.charge.t, (cb.railT ?? 0) + Math.max(dt, 1e-4) * (1 / (w.rate * fireInterval(run, w))));
  const k = (cb.railT ?? 0) / w.charge.t;
  if (!held && cb.railT > 0) {
    const d = viewDir(yaw, pitch), mul = 1 + (w.charge.mul - 1) * k;
    cb.railT = 0; cb.cool = fireInterval(run, w); cb.sinceShot = 0; cb.shotCount++;
    run.shotK = spend(run, w, rng).k;
    ctx.fx?.shot?.(w, cb.shotCount);
    ctx.shootProj?.(eye, d, w.range);
    const wide = w.width * (1 + k);
    let n = 0;
    for (const m of mobs.list) {
      if (!alive(m) || m.active !== true) continue;
      const t = rayMob(eye.x, eye.y, eye.z, d[0], d[1], d[2], m), mx = m.x - eye.x, my = m.y + m.height * 0.5 - eye.y, mz = m.z - eye.z, al = mx * d[0] + my * d[1] + mz * d[2];
      const off = Math.hypot(mx - d[0] * al, mz - d[2] * al), offY = Math.abs(my - d[1] * al);
      if (!(t >= 0 && t < w.range) && !(al > 0 && al < w.range && off < m.radius + wide && offY < m.height * 0.5 + wide)) continue;
      const { dmg, crit } = hitDamage(run, w, rng); n++;
      damageMob(ctx, m, dmg * mul * targetMul(run, m, al), { crit, proc: 1, weapon: w, x: m.x, y: m.y + m.height * 0.6, z: m.z });
    }
    ctx.fx?.lance?.(d, w.range, k, n > 0);
  }
  cb.fireHeld = held; ctx.fx?.railCharge?.(k);
}

// ---------------------------------------------------------------- Blade style
// Input: a press strikes at once (buffered 0.22 s through the cooldown, so mashing chains the combo);
// holding keeps striking the normal combo (no charge, no lunge toward targets). A press in the air (high enough)
// is a plunge; a press during / just after a dash is a dash-strike along the whole dash path.
function tickMelee(cb, dt, input, ctx, w) {
  const { run } = ctx, P = ctx.player;
  const fire = !!input.fire, pressed = fire && !cb.fireHeld;
  cb.fireHeld = fire;
  if (P) {   // dash tracking (real dashes only: lunges reuse dash.t but never change dash.id)
    const d = P.dash;
    if (d && d.t > 0 && d.id !== undefined && d.id !== cb.dashId) { cb.dashId = d.id; cb.dashX0 = P.x; cb.dashZ0 = P.z; cb.dashLive = true; cb.dashUsed = false; }
    if (cb.dashLive && !(d?.t > 0)) { cb.dashLive = false; cb.dashEndT = run.t; }
    if (cb.plunge) {
      if (P.onGround || run.t - cb.plunge.t0 > 2.5) { plungeLand(cb, w, ctx); cb.plunge = null; }
      else P.vy = Math.min(P.vy, MELEE.plunge.vy);
    }
  }
  if (pressed) cb.buffer = 0.22; else cb.buffer = Math.max(0, cb.buffer - dt);
  if (cb.swap > 0) return;
  // v0.11: no charged heavy — holding fire simply keeps the normal combo going (auto-repeat)
  if ((cb.buffer > 0 || fire) && cb.cool <= 0 && !cb.plunge) {
    const fresh = cb.buffer > 0; cb.buffer = 0;
    let mode = 'strike';
    if (fresh && P && !P.onGround && ctx.world) {   // plunge only on a fresh press, never from a held button
      const g = groundAt(ctx.world, P.x, P.z, 0.4, P.y);
      if (P.y - g > MELEE.plunge.minH) mode = 'plunge';
    }
    if (mode === 'strike' && P && !cb.dashUsed && (cb.dashLive || run.t - cb.dashEndT < MELEE.dashStrike.window)) mode = 'dash';
    cb.cool = Math.max(cb.cool, 0) + fireInterval(run, w);
    if (w.send && mode !== 'plunge') sendBlade(cb, w, ctx, mode); else meleeStrike(cb, w, ctx, mode);
    cb.sinceShot = 0; cb.shotCount++;
  }
}

const alive = (m) => m.active !== false && m.state !== 'dead' && m.state !== 'spawn' && !m.hidden;
const vertOk = (m, ey, pad = 1.2) => Math.abs(m.y + m.height * 0.5 - ey) <= m.height * 0.5 + pad;

// One blade action. mode: 'strike' (combo step) | 'heavy' | 'dash' | 'plunge' (start; damage lands in plungeLand)
const comboStep = (cb, run) => { cb.combo = run.t - (cb.lastSwingT ?? -9) < MELEE.comboWindow ? (cb.combo + 1) % 3 : 0; cb.lastSwingT = run.t; cb.swingN = (cb.swingN ?? 0) + 1; return cb.combo; };
/** The flying sword: the order goes out now, at the one the hunter means; what it cuts is counted when the steel gets there. */
function sendBlade(cb, w, ctx, mode) {
  const { run, eye } = ctx, F = feudReach(run, w), reach1 = 1 + (run.stats.meleeReach ?? 0), combo = mode === 'strike' ? comboStep(cb, run) : cb.combo, fin = mode === 'strike' && combo === 2;
  const reach = fin ? Math.max(w.finisher.line ?? 0, w.range) + F.line : (w.range + F.range) * reach1, d = viewDir(ctx.yaw, ctx.pitch), fl = Math.hypot(d[0], d[2]) || 1; run.guardT = run.t + MELEE.guardT;
  const main = mode === 'dash' ? null : aimAt(ctx, reach), L = main ? chainFrom(ctx, main, fin ? FLY.many : FLY.lone, reach) : [], wall = ctx.world ? rayBlocked(ctx.world, eye.x, eye.y - 0.3, eye.z, d[0] / fl, 0, d[2] / fl, reach) : reach, dist = main ? Math.hypot(main.x - eye.x, main.z - eye.z) : Math.min(reach * 0.55, wall);
  const out = Math.max(2.5, Math.min(wall - 0.7, reach * 0.85)), far = main || mode === 'dash' ? null : { x: eye.x + d[0] * out, y: Math.max((ctx.player?.y ?? 0) + 0.8, eye.y + d[1] * out), z: eye.z + d[2] * out }, info = { mode: 'send', dash: mode === 'dash', fin, combo, dist, reach: main ? reach : Math.max(3, wall), goals: L.map(goalOf), ahead: far, weapon: w }, got = ctx.fx?.meleeSend?.(info) ?? w.send, through = Array.isArray(got), times = through ? got : [got];
  cb.sent ??= []; times.forEach((t, i) => cb.sent.push({ t, w, mode, at: { combo, dist, x0: cb.dashX0, z0: cb.dashZ0, m: L[i] ?? null, spot: L[i] ? { x: L[i].x, y: L[i].y, z: L[i].z } : far && through ? { x: far.x, y: far.y - 1, z: far.z } : null, fall: info.falls, r: (through ? FLY.through : FLY.cut) * reach1 + (fin ? 0.6 : 0), mul: i ? FLY.next : 1 } }));
  if (through) cb.cool = Math.max(cb.cool, times[times.length - 1] + 0.05);   // the next order waits until it has been to all of them
  if (mode === 'dash') cb.dashUsed = true;
}
export function meleeStrike(cb, w, ctx, mode = 'strike', sent = null) {
  const { run, rng, mobs, eye, yaw, pitch } = ctx, spot = sent?.spot ?? null, sm = sent?.m; if (spot && sm && alive(sm)) { spot.x = sm.x; spot.y = sm.y; spot.z = sm.z; }
  const d = spot ? [spot.x - eye.x, 0, spot.z - eye.z] : viewDir(yaw, pitch);
  const st = run.stats, reach = 1 + (st.meleeReach ?? 0), HS = MELEE.hitstop;
  const fl = Math.hypot(d[0], d[2]) || 1, fx = d[0] / fl, fz = d[2] / fl;
  if (w.dual) cb.hand = (cb.hand ?? 0) ^ 1;
  run.guardT = run.t + MELEE.guardT;
  if (mode === 'plunge') {
    const P = ctx.player;
    cb.plunge = { t0: run.t, y0: P?.y ?? eye.y };
    if (P) { P.vy = MELEE.plunge.vy; if (P.dash) P.dash.iframes = Math.max(P.dash.iframes ?? 0, 0.25); }
    ctx.fx?.melee?.({ mode: 'plunge', hand: cb.hand, hit: false, hits: [] });
    return;
  }
  let fin = null, heavy = null, arc, range; const far = w.feud ? feudReach(run, w) : null;
  if (mode === 'strike') {
    const step = sent ? sent.combo : comboStep(cb, run);
    fin = step === 2 ? (w.finisher ?? MELEE.finisher) : null;
    arc = fin?.arc ?? Math.min(360, w.arc * reach); range = (w.range + (fin?.range ?? 0)) * reach;
    if (w.feud && fin?.line) fin = { ...fin, line: fin.line + far.line };
  } else if (mode === 'heavy') {
    heavy = { ...MELEE.heavy, kind: 'spin', ...(w.heavy ?? {}) };
    if (heavy.kind === 'spin') { arc = 360; range = (w.range + heavy.spinRange) * reach; }
    else { arc = Math.min(360, heavy.cleaveArc * reach); range = (w.range + heavy.cleaveRange) * reach; }
    cb.combo = 0; cb.lastSwingT = -9;
  } else { arc = Math.min(360, w.arc * reach); range = w.range * reach; }
  if (far) { range += far.range * reach; arc = Math.min(360, arc * far.arc); }
  const cos = Math.cos((arc / 2) * DEG), inner = far ? Math.cos(Math.min(180, w.arc * reach / 2) * DEG) : cos;   // near the hunter it still sweeps as wide as ever
  // v0.11: no lunge / blink — strikes never pull the player toward enemies
  let mul = fin ? fin.mul + (st.finisherDmg ?? 0) : heavy ? heavy.mul : mode === 'dash' ? MELEE.dashStrike.mul : 1;
  // dash path segment (start of the dash -> a little past where you are now)
  let seg = null;
  if (mode === 'dash') {
    cb.dashUsed = true;
    const P = ctx.player, x0 = sent?.x0 ?? cb.dashX0 ?? eye.x, z0 = sent?.z0 ?? cb.dashZ0 ?? eye.z, px = P?.x ?? eye.x, pz = P?.z ?? eye.z;
    let sx = px - x0, sz = pz - z0, sl = Math.hypot(sx, sz);
    if (sl < 0.5) { sx = fx; sz = fz; sl = 1; }
    sx /= sl; sz /= sl;
    const E = MELEE.dashStrike.extend;
    seg = { x0, z0, x1: px + sx * E, z1: pz + sz * E, w: MELEE.dashStrike.width };
  }
  const lineLen = fin?.line ?? (heavy?.kind === 'cleave' ? heavy.line ?? 0 : 0), lineW = fin?.lineW ?? (heavy ? heavy.lineW : 1.4);
  const lineHit = (m) => { if (!lineLen) return false; const mx = m.x - eye.x, mz = m.z - eye.z, al = mx * fx + mz * fz; return al > -1 && al < lineLen && Math.abs(mx * fz - mz * fx) < lineW + m.radius; };
  const segHit = (m) => {
    if (!seg) return false;
    const vx = seg.x1 - seg.x0, vz = seg.z1 - seg.z0, L2 = vx * vx + vz * vz || 1;
    const t = Math.max(0, Math.min(1, ((m.x - seg.x0) * vx + (m.z - seg.z0) * vz) / L2));
    return Math.hypot(m.x - (seg.x0 + vx * t), m.z - (seg.z0 + vz * t)) < seg.w + m.radius;
  };
  let hitAny = false, dealt = 0; const reaped = [], cut = [];
  const R = spot ? Math.hypot(d[0], d[2]) + sent.r + 2 : Math.max(range, lineLen) + 2 + (seg ? Math.hypot(seg.x1 - seg.x0, seg.z1 - seg.z0) : 0);
  for (const m of mobs.near(eye.x, eye.z, R)) {
    if (m.state === 'dead' || m.state === 'spawn') continue;
    const mx = m.x - eye.x, mz = m.z - eye.z, L = Math.hypot(mx, mz);
    if (spot ? Math.abs(m.y - spot.y) > 2.6 : !vertOk(m, eye.y, seg ? 1.6 : 1.2)) continue;
    const inArc = spot ? m === sm || Math.hypot(m.x - spot.x, m.z - spot.z) <= sent.r + m.radius : L <= range + m.radius && (L <= 0.3 || (mx * fx + mz * fz) / L >= (L <= w.range + m.radius && !fin ? inner : cos));
    const onLine = !inArc && !spot && lineHit(m), onSeg = !inArc && !onLine && segHit(m);
    if (!inArc && !onLine && !onSeg) continue;
    const { dmg, crit } = hitDamage(run, w, rng);
    let dd = dmg * targetMul(run, m, L) * mul * (onLine && heavy ? heavy.lineMul : 1) * (spot ? sent.mul * (m === sm ? 1 : FLY.side) : 1) * (w.feud ? feudMul(run, w, m.boss || !!m.linkTo) : 1);
    const body = m.linkTo ?? m;
    if (w.brand && fin?.confess && body.brand > 0) { dd *= 1 + fin.confess * body.brand; body.brand = 0; body.brandT = 0; ctx.fx?.blast?.(m.x, m.y + m.height * 0.5, m.z, 1.6, 0xff3a2a); }   // Penance: CONFESSION burns the brands
    else if (w.brand) { body.brand = Math.min(w.brand.max, (body.brand ?? 0) + 1); body.brandT = w.brand.t; body.brandPer = w.brand.per; }
    if (w.pull && L > 1.8) { const D = Math.min(w.pull, L - 1.8); shove(ctx, m, -mx / L * D, -mz / L * D); }
    damageMob(ctx, m, dd, { crit, proc: 1, weapon: w, x: m.x, y: m.y + m.height * 0.6, z: m.z }); hitAny = true; dealt += dd;
    cut.push(m); if (w.reap) reaped.push(m);
  }
  const big = !!fin || !!heavy;
  const hs = !hitAny ? 0 : heavy ? HS.heavy : fin ? HS.finisher : mode === 'dash' ? HS.dash : w.rate >= 5 ? HS.fast : HS.strike;
  ctx.fx?.slash?.(hitAny, cb.combo, !!fin);
  ctx.fx?.melee?.({ mode, landed: !!sent, combo: cb.combo, fin: !!fin, heavy: heavy?.kind ?? null, hand: cb.hand, hit: hitAny, hits: cut, seg, weapon: w });
  if (hs) ctx.fx?.hitstop?.(hs);
  if (spot && sent.fall) ctx.fx?.swordFall?.(spot.x, spot.y, spot.z, fin);
  if (fin && !spot) ctx.fx?.finisher?.(eye.x, eye.y - 1.5, eye.z, fx, fz, range, fin, w, sent?.dist);
  if (heavy) ctx.fx?.heavy?.(eye.x, eye.y - 1.5, eye.z, fx, fz, range, heavy, w);
  leech(ctx, dealt, cut, w.drink);
  if (st.meleeDashCdr) { const kills = cut.filter((m) => m.state === 'dead' || m.hp <= 0).length; if (kills) ctx.dashRefund?.(kills * st.meleeDashCdr); }
  // ---- weapon specials
  if (fin?.flurry) {   // Twin Fangs: a flurry of extra cuts on everything in front
    const fArc = Math.cos(((fin.arc ?? 110) / 2) * DEG);
    for (let k = 0; k < fin.flurry; k++) {
      const go = () => {
        for (const m of mobs.near(eye.x, eye.z, range + 2)) {
          if (!alive(m) || !vertOk(m, eye.y)) continue;
          const mx = m.x - eye.x, mz = m.z - eye.z, L = Math.hypot(mx, mz);
          if (L > range + 0.6 + m.radius || (L > 0.3 && (mx * fx + mz * fz) / L < fArc)) continue;
          const { dmg, crit } = hitDamage(run, w, rng), dd = dmg * fin.flurryMul * targetMul(run, m, L);
          damageMob(ctx, m, dd, { crit, proc: 0.5, weapon: w, x: m.x, y: m.y + m.height * 0.6, z: m.z });
          leech(ctx, dd, [m]);
        }
        ctx.fx?.melee?.({ mode: 'flurry', k });
      };
      if (ctx.later) ctx.later(0.06 + k * 0.055, go); else go();
    }
  }
  if (w.thrown) {   // Corvid Rings: out along the line, then back to wherever the thrower stands by then
    const T = w.thrown, n = fin?.rings ?? 1, y0 = eye.y - 0.35;
    const sweep = (ax, az, bx, bz, seen, k = 1) => {
      const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz || 1;
      let got = 0; const hits = [];
      for (const m of mobs.list) {
        if (m.active !== true || !alive(m) || seen.has(m) || !vertOk(m, y0, 1.6)) continue;
        const t = Math.max(0, Math.min(1, ((m.x - ax) * vx + (m.z - az) * vz) / L2));
        if (Math.hypot(m.x - ax - vx * t, m.z - az - vz * t) > T.width / 2 + m.radius) continue;
        seen.add(m);
        const { dmg, crit } = hitDamage(run, w, rng), dd = dmg * T.mul * k * (fin ? 1.25 : 1) * targetMul(run, m, Math.hypot(m.x - eye.x, m.z - eye.z));
        damageMob(ctx, m, dd, { crit, proc: 0.6, weapon: w, x: m.x, y: m.y + m.height * 0.6, z: m.z }); got += dd; hits.push(m);
      }
      leech(ctx, got, hits);
    };
    const inHand = new Set();   // bodies the hand-strike already cut are cut again by the ring: the set is per flight leg
    for (let i = 0; i < n; i++) {
      const a = n > 1 ? (i / (n - 1) - 0.5) * 1.5 : 0, ca = Math.cos(a), sa = Math.sin(a), gx = fx * ca - fz * sa, gz = fx * sa + fz * ca;
      const R = Math.max(2, rayBlocked(ctx.world, eye.x, y0, eye.z, gx, 0, gz, T.range) - 0.3), ex = eye.x + gx * R, ez = eye.z + gz * R;
      sweep(eye.x, eye.z, ex, ez, new Set(inHand));
      ctx.fx?.ringThrow?.(eye.x, y0, eye.z, ex, ez, T.back, cb.hand);
      const back = () => sweep(ex, ez, ctx.eye.x, ctx.eye.z, new Set(), T.home ?? 1);
      if (ctx.later) ctx.later(T.back, back); else back();
    }
  }
  if (fin?.xcut) {   // Gemini Edge: an X-cut detonates along the blinked line
    const ox = eye.x, oz = eye.z, L0 = fin.line;
    const go = () => {
      for (const m of mobs.near(ox + fx * L0 / 2, oz + fz * L0 / 2, L0 / 2 + 3)) {
        if (!alive(m)) continue;
        const mx = m.x - ox, mz = m.z - oz, al = mx * fx + mz * fz;
        if (al < -1 || al > L0 + 1 || Math.abs(mx * fz - mz * fx) > 1.8 + m.radius) continue;
        const { dmg, crit } = hitDamage(run, w, rng);
        damageMob(ctx, m, dmg * fin.xcut, { crit, proc: 0.5, weapon: w, x: m.x, y: m.y + m.height * 0.6, z: m.z });
      }
      ctx.fx?.xcut?.(ox, eye.y - 0.4, oz, fx, fz, L0);
    };
    if (ctx.later) ctx.later(0.2, go); else go();
  }
  if (fin?.rift) {   // Nocturne: the rift erupts where the cleave landed
    const Rf = fin.rift, cx = eye.x + fx * Math.min(5, fin.line * 0.35), cz = eye.z + fz * Math.min(5, fin.line * 0.35), gy = ctx.groundY ?? eye.y - 1.6;
    const ox = eye.x, oz = eye.z;
    const go = () => {
      let taken = 0;
      for (const m of mobs.near(ox + fx * fin.line / 2, oz + fz * fin.line / 2, fin.line / 2 + Rf.r + 1)) {
        if (!alive(m) || m.y > gy + 3) continue;
        const mx = m.x - ox, mz = m.z - oz, al = mx * fx + mz * fz;
        const near = Math.hypot(m.x - cx, m.z - cz) < Rf.r + m.radius, line = al > -1 && al < fin.line && Math.abs(mx * fz - mz * fx) < (fin.lineW ?? 1.4) + 0.6 + m.radius;
        if (!near && !line) continue;
        const { dmg, crit } = hitDamage(run, w, rng);
        taken++; damageMob(ctx, m, dmg * Rf.mul, { crit, proc: 0.5, weapon: w, x: m.x, y: m.y + m.height * 0.5, z: m.z });
      }
      if (Rf.drink && taken) heal(run, Math.min(5, taken) * maxHp(run) * Rf.drink);
      ctx.fx?.rift?.(ox, gy, oz, fx, fz, fin.line, cx, cz, Rf.r);
      ctx.fx?.hitstop?.(80);
    };
    if (ctx.later) ctx.later(Rf.delay, go); else go();
  }
  if (fin?.quake && w.quake) w._finQuake = true;
  if (w.harvest && cut.length) {   // the Reaper: the nearly dead fall to the blade, each one mends the hand that holds it
    let n = 0;
    for (const m of cut) if (light(m) && alive(m) && m.hp < m.maxHp * w.harvest.below) { damageMob(ctx, m, m.hp * 3 + 10, { proc: 0, weapon: w, x: m.x, y: m.y + m.height * 0.5, z: m.z }); n++; }
    if (n) { const h = Math.min(5, n) * maxHp(run) * w.harvest.heal, room = maxHp(run) - run.hp; heal(run, h); if (w.harvest.over && h > room && !run.stats.cursed_shroud) plate(run, { hit: (h - Math.max(0, room)) / maxHp(run), cap: w.harvest.over }); ctx.fx?.harvest?.(n); }
  }
  if (w.reap && reaped.length) {   // Soul Reaper: mend per soul cut, wisps from the slain hunt the next victim
    heal(run, Math.min(w.reap.healCap, reaped.length * w.reap.heal));
    const wd = hitDamage(run, w, rng).dmg * w.reap.wisp;
    reaped.forEach((m, i) => { if (m.state === 'dead' || m.hp <= 0) ctx.later?.(0.1 + i * 0.05, () => seeker(ctx, m, wd, 0xc08aff)); });
  }
  if (w.quake) {   // Gravemaul: the slam lands a beat later and rolls a shockwave out in front of you
    const bigQ = w._finQuake || heavy; w._finQuake = false;
    const Q = bigQ ? { ...w.quake, r: w.quake.r * 1.8, dmg: w.quake.dmg * 2.5 } : w.quake, qx = eye.x + fx * Q.ahead, qz = eye.z + fz * Q.ahead, gy = ctx.groundY ?? eye.y - 1.6, qd = hitDamage(run, w, rng).dmg * Q.dmg;
    const go = () => {
      for (const m of mobs.near(qx, qz, Q.r + 1)) {
        if (m.state === 'dead' || m.state === 'spawn' || m.hidden) continue;
        if (Math.hypot(m.x - qx, m.z - qz) > Q.r + m.radius || m.y > gy + 2.5) continue;
        if (w.plate) plate(run, w.plate);
        damageMob(ctx, m, qd, { proc: 0.4, weapon: w, x: m.x, y: m.y + m.height * 0.5, z: m.z });
      }
      ctx.fx?.quake?.(qx, gy, qz, Q.r);
    };
    if (ctx.later) ctx.later(Q.delay, go); else go();
  }
  if (w.wave && mode !== 'dash') {   // Wave Blade: every swing throws its cut; the third and the heavy blow throw three, bigger
    const W = w.wave, all = !!fin || !!heavy, py = Math.max(-0.1, Math.min(0.75, d[1])), pc = Math.sqrt(1 - py * py);   // it skims the floor instead of diving into it
    for (const ang of all ? [0, -W.fan, W.fan] : [0]) {
      const ca = Math.cos(ang), sa = Math.sin(ang), dir = [(fx * ca - fz * sa) * pc, py, (fx * sa + fz * ca) * pc];
      throwWave(cb.waves, ctx.world, { x: eye.x + dir[0] * 0.5, y: eye.y - 0.45, z: eye.z + dir[2] * 0.5, dir, W, k: all ? W.big : 1, mul: all ? 1.35 : 1, roll: all ? ang * 0.6 : cb.combo % 2 ? 0.5 : -0.42, weapon: w });
    }
  }
  void big;
}

// Plunge landing: AoE around the impact, stronger the further you fell.
function plungeLand(cb, w, ctx) {
  const { run, rng, mobs } = ctx, P = ctx.player, PL = MELEE.plunge;
  const x = P?.x ?? ctx.eye.x, z = P?.z ?? ctx.eye.z, y = P?.y ?? ctx.eye.y - 1.6;
  const fall = Math.max(0, (cb.plunge?.y0 ?? y) - y), k = Math.min(PL.maxBonus, fall * PL.perM), r = (PL.r + Math.min(3, fall * PL.rPerM)) * (1 + (run.stats.meleeReach ?? 0) * 0.5);
  let dealt = 0; const cut = [];
  for (const m of mobs.near(x, z, r + 1.5)) {
    if (!alive(m) || Math.hypot(m.x - x, m.z - z) > r + m.radius || Math.abs(m.y - y) > 3) continue;
    const { dmg, crit } = hitDamage(run, w, rng), dd = dmg * PL.mul * (1 + k);
    damageMob(ctx, m, dd, { crit, proc: 1, weapon: w, x: m.x, y: m.y + m.height * 0.5, z: m.z }); dealt += dd; cut.push(m);
  }
  run.guardT = run.t + MELEE.guardT;
  ctx.fx?.melee?.({ mode: 'plungeLand', hit: cut.length > 0, hits: cut, r, weapon: w });
  ctx.fx?.plunge?.(x, y, z, r, w);
  ctx.fx?.hitstop?.(cut.length ? MELEE.hitstop.plunge : 40);
  leech(ctx, dealt, cut);
}

// Blades always drink: innate lifesteal (Blooded Edge stacks on top), capped per swing so crowds can't make you immortal.
function leech(ctx, dealt, cut, drink = 1) {
  if (dealt <= 0) return;
  const { run } = ctx, st = run.stats, h0 = run.hp;
  heal(run, Math.min(dealt * (MELEE.leech + (st.meleeLeech ?? 0)) * drink, maxHp(run) * (MELEE.leechCap + (st.meleeLeech ? 0.012 : 0)) * (1 + (drink - 1) * 0.6)));
  const got = run.hp - h0;
  if (got > 0.05) { const m = cut[0]; ctx.fx?.leech?.(got, m?.x ?? ctx.eye.x, (m ? m.y + m.height * 0.6 : ctx.eye.y), m?.z ?? ctx.eye.z); }
}

function splash(ctx, x, y, z, r, dmg, except, color = 0xffc36a, fire = null) {
  for (const o of ctx.mobs.near(x, z, r + 1)) {
    if (o === except || o.state === 'dead' || o.state === 'spawn') continue;
    if (Math.hypot(o.x - x, o.z - z) < r + o.radius) { damageMob(ctx, o, dmg, { proc: 0, x: o.x, y: o.y + o.height * 0.5, z: o.z }); if (fire) ignite(o, fire.per, FIRE, fire.w); }
  }
  ctx.fx?.blast?.(x, y, z, r, color);
}
// Jagged lightning between two enemies (a few kinked segments)
function arcFx(ctx, a, b, color, rng) {
  if (ctx.fx?.bolt) { ctx.fx.bolt(a.x, a.y + a.height * 0.6, a.z, b.x, b.y + b.height * 0.6, b.z, color); return; }
  let px = a.x, py = a.y + a.height * 0.6, pz = a.z;
  const ex = b.x, ey = b.y + b.height * 0.6, ez = b.z, n = 3;
  for (let i = 1; i <= n; i++) {
    const t = i / n, j = i < n ? 0.6 : 0;
    const qx = a.x + (ex - a.x) * t + rng.range(-j, j), qy = py + (ey - py) / (n - i + 1) + rng.range(-j, j) * 0.6, qz = a.z + (ez - a.z) * t + rng.range(-j, j);
    ctx.fx?.zap?.(px, py, pz, qx, qy, qz, color);
    px = qx; py = qy; pz = qz;
  }
}

// Central damage entry point (weapon hits, procs, DoTs). opts: {crit, proc, weapon, dot, x,y,z}
export function damageMob(ctx, m, dmg, opts = {}) {
  if (m.boss && ctx.run?.eyeT > 0 && dmg > 0) feedEye(ctx.run, JUDGE.blow * (opts.proc ?? 1));   // before a boss the eye lives on every blow
  if (m.linkTo) m = m.linkTo;   // boss part (Choir head, Wyrm segment) → shared HP pool
  if (!m.active || m.state === 'dead' || dmg <= 0 || m.invuln) return;
  const { run, rng } = ctx;
  if (m.brandT > 0 && m.brand > 0) dmg *= 1 + m.brand * m.brandPer;   // Penance brands: everything hurts more
  if (m.markT > run.t && m.markG === m.gen && !opts.minion) dmg *= 1 + m.mark;   // struck by a blood-eye: open to you
  const raw = dmg, st = run.stats, hand = !opts.dot && !opts.minion && (opts.proc ?? 0) > 0, pen = penOf(run, opts.weapon);
  // the hide: the first cut opens it once and for all, then every bullet, burning wound and wave tears a little more off
  const flay = hand ? st.flay ?? 0 : 0, tear = opts.dot ? (st.rot ?? 0) * (opts.dt ?? 0) : hand ? tearOf(run, opts.weapon) * opts.proc * (opts.crit ? 1 + (st.critTear ?? 0) : 1) + (opts.wave && st.waveTear ? st.waveTear * (m.arm ?? 0) : 0) : 0;
  if (strip(m, tear, flay)) ctx.fx?.bare?.(m);
  dmg = absorb(m, dmg, opts.dot ? null : ctx.eye, pen);   // Stormbound shield, Hallowed ward, shieldbearer guard (vs the attacker)
  m.hp -= dmg; run.damageDealt += dmg; run.lastCombat = run.t; addBurst(run, dmg);
  if (opts.weapon) run.dmgBySlot[opts.weapon.slot] = (run.dmgBySlot[opts.weapon.slot] ?? 0) + dmg;
  if (m.boss && run.bossDmg) { const id = opts.weapon?.id ?? run.loadout[run.slot]; run.bossDmg[id] = (run.bossDmg[id] ?? 0) + Math.max(0, dmg + Math.min(0, m.hp)); }   // temper: whose kill is it
  if (m.dummy) m.dummy(dmg);   // the Penitent of the Trials: counts, and never runs out
  if (!opts.dot) { m.hitFlash = 1; run.topHit = Math.max(run.topHit, dmg); }
  ctx.fx?.damage?.(m, dmg, !!opts.crit, !!opts.dot);
  const s = run.stats, proc = opts.proc ?? 0;
  if (proc > 0) {
    if (s.leech) heal(run, dmg * s.leech * proc);
    const baseHit = (opts.weapon?.dmg ?? 10) * playerDmgMul(run.level);
    if ((s.bleedChance && rng.next() < s.bleedChance * proc) || (s.burstHeart && opts.crit)) { const stack = m.bleed > 0 ? m.bleedDps : 0; m.bleed = 3; m.bleedDps = stack + (2.4 * baseHit) / 3; }
    if (s.chainChance && rng.next() < s.chainChance * proc) chain(ctx, m, dmg * 0.8);
    if (s.bombChance && rng.next() < s.bombChance * proc) ctx.later?.(1.4, () => { if (m.active && m.state !== 'dead') splash(ctx, m.x, m.y + 1, m.z, 3, baseHit * 1.8, null); });
    if (s.burnChance && rng.next() < s.burnChance * proc) ignite(m, baseHit * 0.5, { max: 10, t: 3, spread: 4 });   // Cinder Brand: 150% over 3 s per stack
    if (s.rootChance && rng.next() < s.rootChance * proc) { shove(ctx, m, 0, 0, 1); ctx.fx?.shackle?.(m); }
    if (s.ninth && !opts.ninth && (run.hitN = (run.hitN ?? 0) + proc) >= 9) {   // Ninth Bell
      run.hitN = 0; const mx = m.x, my = m.y, mz = m.z; ctx.fx?.zap?.(mx, my + 14, mz, mx, my, mz, 0xbfe4ff); splash(ctx, mx, my + 1, mz, 3.5, baseHit * s.ninth, null, 0x9fd8ff);
    }
    if (s.hitBlast) splash(ctx, opts.x ?? m.x, opts.y ?? m.y + 1, opts.z ?? m.z, 4, dmg * s.hitBlast, m);
    if (opts.crit) {
      if (s.critHeal) heal(run, s.critHeal);
      if (s.predator) { run.predator = Math.min(s.predator, (run.predator ?? 0) + 1); run.buff.pred = 3; }
    }
    if (s.bands && dmg >= baseHit * 4 && run.t >= (run.bandsT ?? 0)) {   // Twin Bands
      run.bandsT = run.t + 10;
      splash(ctx, m.x, m.y + 1, m.z, 4.5, baseHit * 3 * s.bands, null); ctx.fx?.blast?.(m.x, m.y + 1, m.z, 4.5, 0x8fd8ff);
    }
    if (s.spearChance && !opts.seeker && rng.next() < s.spearChance * proc) ctx.later?.(0.12, () => seeker(ctx, m, baseHit * 3, 0x7fe8ff));
  }
  let executed = false;
  if (m.elite && s.execute && m.hp / m.maxHp < s.execute) { m.hp = 0; executed = true; }
  // co-op client: the host owns enemy HP. Report the hit; the host answers with a kill event (→ killProcs).
  if (ctx.remoteHit) { ctx.remoteHit(m, executed ? 1e12 : raw, { tear, flay, pen }); if (m.hp <= 0) m.hp = 1e-3; return; }
  if (m.hp <= 0) { ctx.mobs.kill(m); killProcs(ctx, m, opts); }
}

// Everything the killer's own run gets from a kill (stats, on-kill cards), then ctx.onKill for world effects.
export function killProcs(ctx, m, opts = {}) {
  if (m.dummy) return;
  const { run, rng } = ctx, s = run.stats;
  { const id = run.loadout[run.slot]; if (id && run.killsByWeapon) run.killsByWeapon[id] = (run.killsByWeapon[id] ?? 0) + 1; }
  run.kills++; run.killsByType[m.type] = (run.killsByType[m.type] ?? 0) + 1;
  if (s.healOnKill) heal(run, s.healOnKill);
  if (s.barrierOnKill) run.barrier = Math.min(maxHp(run), run.barrier + s.barrierOnKill);
  if (s.killMaxHp && run.chaliceHp < s.killMaxHp) { run.chaliceHp++; run.hp++; }
  const kw = opts.weapon ?? weaponOf(run), wd = kw?.dmg ?? 20;
  if (kw) {   // what the weapon itself gets out of a kill
    if (kw.feud) feudKill(run, kw);
    if (kw.judge) fed(ctx); else feedEye(run);
    if (kw.dashCdr) ctx.dashRefund?.(kw.dashCdr);
    if (kw.skillCdr) shaveRelic(run, kw.skillCdr);
    if (kw.wallKill) plate(run, kw.wallKill);
    if (kw.tithe && run.titheUp) { run.titheUp = false; heal(run, maxHp(run) * kw.tithe.back); }   // Martyr: one reward per shot
    if (kw.hatch && (run.hatchN = (run.hatchN ?? 0) + 1) >= kw.hatch.every) { run.hatchN = 0; ctx.spawnGhost?.(m.x, m.y + 1.2, m.z); }   // the Midwife
    if (kw.pyre && m.burnT > 0 && !m.pyred) { m.pyred = true; ctx.later?.(0.05, () => { m.pyred = false; splash(ctx, m.x, m.y + 0.8, m.z, kw.pyre.r, wd * (kw.pellets ?? 1) * 0.35 * playerDmgMul(run.level) * kw.pyre.mul, m, 0xff7020); }); }
  }
  if (s.killLoad) addShare(run, weaponOf(run, 1), s.killLoad);   // Dead Man's Pockets
  if (s.killBlast) ctx.later?.(0, () => splash(ctx, m.x, m.y + 1, m.z, 4, wd * playerDmgMul(run.level) * s.killBlast, m));
  const base = 30 * playerDmgMul(run.level) * (1 + (s.dmgPct ?? 0));
  for (let k = 0; k < (s.daggers ?? 0); k++) ctx.later?.(0.08 * k, () => seeker(ctx, m, base * 1.5, 0xff5a6a));   // Funeral Daggers
  if (s.ghostChance && rng.next() < s.ghostChance) ctx.spawnGhost?.(m.x, m.y + 1.2, m.z);                     // Wailing Mask
  if (s.mantle) { const k = run.kill1s; k.push(run.t); while (k.length && k[0] < run.t - 1) k.shift(); if (k.length >= 4) run.buff.mantle = s.mantle; }   // Berserker's Mantle
  if (m.burnT > 0 && m.burnN > 0) {
    const R = m.burnR * (s.wildfire ? 1.6 : 1);   // fire jumps from the dying to the living
    const near = ctx.mobs.near(m.x, m.z, R + 1).filter((o) => o !== m && o.active && o.state !== 'dead' && o.state !== 'spawn' && Math.hypot(o.x - m.x, o.z - m.z) < R).slice(0, s.wildfire ? 8 : 4), n = Math.ceil(m.burnN / 2);
    for (const o of near) { const b = o.linkTo ?? o; if (b.invuln) continue; b.burnN = Math.max(b.burnT > 0 ? b.burnN : 0, n); b.burnPer = Math.max(b.burnT > 0 ? b.burnPer : 0, m.burnPer); b.burnT = 3; b.burnR = m.burnR; b.burnW = m.burnW; }
    if (near.length) ctx.fx?.blast?.(m.x, m.y + 0.8, m.z, 1.8, 0xff7a20);
    m.burnN = 0;
  }
  const FE = opts.weapon?.feast; if (FE) { run.feast = Math.min(FE.max, (run.buff.feast > 0 ? run.feast ?? 0 : 0) + 1); run.feastPer = FE.per; run.buff.feast = FE.t; }   // Ossuary
  if (s.killCdr) shaveRelic(run, s.killCdr);                                         // Soul Catalyst
  if (s.killPool && rng.next() < s.killPool) ctx.firePool?.(m.x, m.y, m.z, base * 3);                         // Pyre Oil
  if (m.elite) {   // Unholy Frenzy: elite kill resets every cooldown, at most once per 8 s (each extra stack: 8 / (1 + 0.5·n))
    run.elites++;
    if (s.eliteNoCd && run.t >= (run.frenzyReadyT ?? 0)) { run.frenzyReadyT = run.t + 8 / (1 + 0.5 * ((run.stacks.unholy ?? 1) - 1)); run.noCdT = Math.max(run.noCdT, 0.05); }
  }
  ctx.onKill(m);
}

// Homing projectile, resolved instantly as a hit on the nearest living enemy (no ballistics) + a visible streak.
// eye: { mark, t }: fired by a blood-eye; whoever it strikes takes more from you for a while.
export function seeker(ctx, from, dmg, color, blast = 0, eye = null) {
  const hit = (o, d) => { damageMob(ctx, o, d, { proc: 0, seeker: true, minion: !!eye, x: o.x, y: o.y + 1, z: o.z }); const b = o.linkTo ?? o; if (eye) { b.mark = eye.mark; b.markT = ctx.run.t + eye.t; b.markG = b.gen; } };
  let best = null, bd = 30;
  for (const o of ctx.mobs.near(from.x, from.z, 30)) {
    if (o.state === 'dead' || o.state === 'spawn') continue;
    const d = Math.hypot(o.x - from.x, o.z - from.z); if (d < bd) { bd = d; best = o; }
  }
  if (!best) return;
  ctx.fx?.zap?.(from.x, from.y + (from.height ?? 1) * 0.7, from.z, best.x, best.y + best.height * 0.6, best.z, color);
  const { x, y, z } = best;
  hit(best, dmg);
  if (blast > 0) {   // Weeping Bolts
    ctx.fx?.ring?.(x, y + 0.15, z, 0.3, color, 0.25, blast);
    for (const o of [...ctx.mobs.near(x, z, blast)]) if (o !== best && o.state !== 'dead' && o.state !== 'spawn' && Math.hypot(o.x - x, o.z - z) < blast + (o.radius ?? 0)) hit(o, dmg * 0.6);
  }
}

function chain(ctx, from, dmg) {
  const targets = ctx.mobs.near(from.x, from.z, 10).filter((o) => o !== from && o.state !== 'dead' && o.state !== 'spawn')
    .sort((a, b) => Math.hypot(a.x - from.x, a.z - from.z) - Math.hypot(b.x - from.x, b.z - from.z)).slice(0, 3);
  let px = from.x, py = from.y + from.height * 0.6, pz = from.z;
  for (const t of targets) {
    ctx.fx?.zap?.(px, py, pz, t.x, t.y + t.height * 0.6, t.z);
    damageMob(ctx, t, dmg, { proc: 0, x: t.x, y: t.y + 1, z: t.z });
    px = t.x; py = t.y + t.height * 0.6; pz = t.z;
  }
}

export const IMPLEMENTED_CARDS = new Set([
  'brood', 'cruelgaze', 'unblinking', 'longwatch', 'weeping', 'lastlook', 'shepherd',
  'slot1', 'slot2', 'hourglass', 'phantom', 'vitality', 'ironvigil', 'litany', 'chamber', 'quickhands', 'thirdhand', 'lastwords', 'pockets', 'runpowder', 'miser', 'wrath', 'steady', 'eye', 'guillotine', 'sin',
  'pact', 'boneplate', 'tide', 'wraith', 'gravepull', 'ashes', 'harvest', 'rites', 'headsman', 'closeq', 'rosary', 'spark',
  'lantern', 'charm', 'boneward', 'saintward', 'feather',   // removed from the pool: moss (stand still), whip (out of combat)
  'chalice', 'aegis', 'burstheart', 'cannon', 'catseye', 'holywater',
  'hymn', 'frozen', 'echo', 'sanctified', 'spear', 'writ', 'daggers', 'mask', 'unholy',
  'mantle', 'scythe', 'predator', 'pyre', 'bands', 'fuel', 'catalyst', 'razor', 'skyfall', 'momentum', 'dancer', 'bloodedge', 'riposte', 'cleave', 'rite', 'guard',
  'cinderbrand', 'shackle', 'tithe', 'guardchange', 'ninth', 'secondtoll', 'waxseal',   // v0.16
  'coffinnail', 'firstcut', 'judas', 'leper', 'carcass', 'dirge', 'bonesaw', 'naked',   // v0.30: the hide
  'halo', 'shroud', 'rot', 'heresy', 'eclipse', 'gesture', 'famine', 'duel', 'vein',   // cursed
]);
