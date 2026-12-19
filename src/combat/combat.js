// Player combat: hitscan weapons (ray / pellets / cone / melee), magazine damage ramp, crits, on-hit & on-kill procs.
// No ballistics anywhere: every hit is resolved the instant the trigger fires.
import { addBurst } from '../progression/history.js';
import { MAG_RAMP, MELEE } from '../data/weapons.js';
import { rayBlocked, groundAt } from '../world/collision.js';
import { rayMob } from '../enemies/mobs.js';
import { weaponOf, fireInterval, magSize, hitDamage, targetMul, heal, maxHp } from '../progression/run.js';
import { playerDmgMul } from '../progression/xp.js';
import { absorb } from '../enemies/affixes.js';

const DEG = Math.PI / 180;

export function makeCombat() {
  return { cool: 0, swap: 0, rampIdx: 0, sinceShot: 9, cycleT: 0, shotCount: 0, lastSlot: 1, combo: 0, lastSwingT: -9, hand: 0, fireHeld: false, holdT: 0, charge: 0, buffer: 0, plunge: null, dashId: -1, dashLive: false, dashEndT: -9, dashUsed: true };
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

// ctx: { run, rng, mobs, world, eye:{x,y,z}, yaw, pitch, fx, onKill(m), cycleSlot }
export function tickCombat(cb, dt, input, ctx) {
  const { run } = ctx;
  cb.cool -= dt; cb.swap -= dt; cb.sinceShot += dt; cb.cycleT = Math.max(0, cb.cycleT - dt);
  if (input.cycle) {
    for (let k = 1; k <= 3; k++) { const s = ((run.slot - 1 + k) % 3) + 1; if (run.loadout[s]) { if (s !== run.slot) { run.slot = s; cb.swap = 0.22; cb.rampIdx = 0; ctx.fx?.swap?.(s); } break; } }
  }
  const w = weaponOf(run); if (!w) return;
  if (cb.sinceShot > 0.6 && cb.rampIdx) cb.rampIdx = 0;   // ramp needs consecutive fire
  // spin-up weapons (Requiem): the rotor winds up while the trigger is held, winds down otherwise
  if (w.spin) cb.spin = Math.max(0, Math.min(1, (cb.spin ?? 0) + (input.fire && cb.swap <= 0 ? dt / w.spin.t : -dt / (w.spin.t * 0.6))));
  else cb.spin = 0;
  if (w.kind === 'melee') { tickMelee(cb, dt, input, ctx, w); return; }
  cb.fireHeld = !!input.fire;
  if (!input.fire || cb.cool > 0 || cb.swap > 0) return;

  const interval = fireInterval(run, w) / (w.spin ? w.spin.min + (1 - w.spin.min) * cb.spin : 1);
  // fire possibly several times this tick at very high rates
  while (cb.cool <= 0) {
    cb.cool += interval;
    fireOnce(cb, w, ctx);
    cb.sinceShot = 0; cb.shotCount++;
    cb.rampIdx++;
    if (cb.rampIdx >= magSize(run, w)) { cb.rampIdx = 0; cb.cycleT = 0.25; ctx.fx?.cycle?.(); }   // cosmetic, zero downtime
  }
}

function fireOnce(cb, w, ctx) {
  const { run, rng, mobs, world, eye, yaw, pitch } = ctx;
  const d = viewDir(yaw, pitch);
  const ramp = cb.rampIdx;
  ctx.fx?.shot?.(w, cb.shotCount);
  if (w.kind === 'ray' || w.kind === 'pellets') {
    const n = w.kind === 'pellets' ? w.pellets : 1, proc = w.kind === 'pellets' ? 0.5 : 1;
    const verdict = w.verdict && cb.shotCount % w.verdict.every === 0;   // Victoria: every Nth round is a golden lance through the whole line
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
      const pierce = verdict ? 99 : 1 + (w.pierce ?? 0); let endD = wallD;
      for (let h = 0; h < Math.min(pierce, hits.length); h++) {
        const [t, m] = hits[h]; endD = t;
        const { dmg, crit } = hitDamage(run, w, ramp, rng);
        damageMob(ctx, m, dmg * targetMul(run, m, t) * (verdict ? w.verdict.mul : 1), { crit, proc, weapon: w, x: eye.x + dir[0] * t, y: eye.y + dir[1] * t, z: eye.z + dir[2] * t });
        if (w.splash) splash(ctx, eye.x + dir[0] * t, eye.y + dir[1] * t, eye.z + dir[2] * t, w.splash.r, dmg * w.splash.mul, m);
      }
      if (hits.length > pierce - 1 && hits.length) endD = hits[Math.min(pierce, hits.length) - 1][0];
      ctx.fx?.tracer?.(dir, Math.min(endD, 120), hits.length > 0, verdict ? 0xffe08a : w.tracer);
      if (verdict) {
        const L = Math.min(wallD, 120) - 0.3, bx = eye.x + dir[0] * L, by = eye.y + dir[1] * L, bz = eye.z + dir[2] * L;
        ctx.fx?.boltMuzzle?.(dir, L, 0xffe08a);
        const { dmg } = hitDamage(run, w, ramp, rng);
        splash(ctx, bx, by, bz, w.verdict.r, dmg * w.verdict.mul, null, 0xffd060);
      }
      if (w.blast && endD < 120) {   // Runebreaker: the shell detonates wherever it lands (enemy or wall)
        const bx = eye.x + dir[0] * (endD - 0.3), by = eye.y + dir[1] * (endD - 0.3), bz = eye.z + dir[2] * (endD - 0.3);
        const { dmg } = hitDamage(run, w, ramp, rng);
        splash(ctx, bx, by, bz, w.blast.r, dmg * w.blast.mul, hits.length ? hits[0][1] : null, w.tracer ?? 0xc090ff);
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
        const { dmg, crit } = hitDamage(run, w, ramp, rng);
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
    }
  } else if (w.kind === 'cone') {
    const cos = Math.cos((w.coneDeg / 2) * DEG);
    ctx.fx?.flame?.(d, w.range, w.coneDeg);
    for (const m of mobs.list) if (m.active && m.state !== 'dead' && m.state !== 'spawn' && !m.hidden) {
      const mx = m.x - eye.x, my = m.y + m.height * 0.5 - eye.y, mz = m.z - eye.z, L = Math.hypot(mx, my, mz);
      if (L > w.range + m.radius || (mx * d[0] + my * d[1] + mz * d[2]) / L < cos) continue;
      if (rayBlocked(world, eye.x, eye.y, eye.z, mx / L, my / L, mz / L, L) < L - m.radius) continue;
      const { dmg, crit } = hitDamage(run, w, ramp, rng);
      damageMob(ctx, m, dmg * targetMul(run, m, L), { crit, proc: 0.3, weapon: w, x: m.x, y: m.y + m.height * 0.6, z: m.z });
    }
  } else if (w.kind === 'melee') meleeStrike(cb, w, ctx, 'strike');
}

// ---------------------------------------------------------------- Blade style
// Input: a press strikes at once (buffered 0.22 s through the cooldown, so mashing chains the combo);
// holding on past MELEE.heavy.tap charges a heavy, released when full. A press in the air (high enough)
// is a plunge; a press during / just after a dash is a dash-strike along the whole dash path.
function tickMelee(cb, dt, input, ctx, w) {
  const { run } = ctx, P = ctx.player, H = MELEE.heavy;
  const fire = !!input.fire, pressed = fire && !cb.fireHeld;
  cb.fireHeld = fire;
  if (cb.charge !== cb.chargeSent) { cb.chargeSent = cb.charge; ctx.fx?.charge?.(cb.charge); }   // viewmodel charge pose (1 tick late)
  if (P) {   // dash tracking (real dashes only: lunges reuse dash.t but never change dash.id)
    const d = P.dash;
    if (d && d.t > 0 && d.id !== undefined && d.id !== cb.dashId) { cb.dashId = d.id; cb.dashX0 = P.x; cb.dashZ0 = P.z; cb.dashLive = true; cb.dashUsed = false; }
    if (cb.dashLive && !(d?.t > 0)) { cb.dashLive = false; cb.dashEndT = run.t; }
    if (cb.plunge) {
      if (P.onGround || run.t - cb.plunge.t0 > 2.5) { plungeLand(cb, w, ctx); cb.plunge = null; }
      else P.vy = Math.min(P.vy, MELEE.plunge.vy);
    }
  }
  if (pressed) { cb.buffer = 0.22; cb.holdT = 0; } else cb.buffer = Math.max(0, cb.buffer - dt);
  if (fire) cb.holdT += dt;
  if (cb.swap > 0) { cb.charge = 0; return; }
  if (fire) {
    if (cb.holdT > H.tap && !cb.plunge) { const k = Math.min(1, (cb.holdT - H.tap) / H.t); if (k >= 1 && cb.charge < 1) ctx.fx?.melee?.({ mode: 'charged' }); cb.charge = k; }
  } else {
    if (cb.charge >= 1 && cb.cool <= 0.12 && !cb.plunge) { cb.charge = 0; cb.buffer = 0; meleeStrike(cb, w, ctx, 'heavy'); cb.cool = Math.max(cb.cool, 0) + fireInterval(run, w) * H.cdK; return; }
    if (cb.charge > 0) ctx.fx?.melee?.({ mode: 'uncharge' });
    cb.charge = 0;
  }
  if (cb.buffer > 0 && cb.cool <= 0 && !cb.plunge) {
    cb.buffer = 0;
    let mode = 'strike';
    if (P && !P.onGround && ctx.world) {
      const g = groundAt(ctx.world, P.x, P.z, 0.4, P.y);
      if (P.y - g > MELEE.plunge.minH) mode = 'plunge';
    }
    if (mode === 'strike' && P && !cb.dashUsed && (cb.dashLive || run.t - cb.dashEndT < MELEE.dashStrike.window)) mode = 'dash';
    cb.cool = Math.max(cb.cool, 0) + fireInterval(run, w);
    meleeStrike(cb, w, ctx, mode);
    cb.sinceShot = 0; cb.shotCount++;
    if (++cb.rampIdx >= magSize(run, w)) cb.rampIdx = 0;
  }
}

const alive = (m) => m.active !== false && m.state !== 'dead' && m.state !== 'spawn' && !m.hidden;
const vertOk = (m, ey, pad = 1.2) => Math.abs(m.y + m.height * 0.5 - ey) <= m.height * 0.5 + pad;

// One blade action. mode: 'strike' (combo step) | 'heavy' | 'dash' | 'plunge' (start; damage lands in plungeLand)
export function meleeStrike(cb, w, ctx, mode = 'strike') {
  const { run, rng, mobs, eye, yaw, pitch } = ctx;
  const d = viewDir(yaw, pitch), ramp = cb.rampIdx;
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
  let fin = null, heavy = null, arc, range;
  if (mode === 'strike') {
    cb.combo = run.t - (cb.lastSwingT ?? -9) < MELEE.comboWindow ? (cb.combo + 1) % 3 : 0; cb.lastSwingT = run.t;
    fin = cb.combo === 2 ? (w.finisher ?? MELEE.finisher) : null;
    arc = fin?.arc ?? Math.min(360, w.arc * reach); range = (w.range + (fin?.range ?? 0)) * reach;
  } else if (mode === 'heavy') {
    heavy = { ...MELEE.heavy, kind: 'spin', ...(w.heavy ?? {}) };
    if (heavy.kind === 'spin') { arc = 360; range = (w.range + heavy.spinRange) * reach; }
    else { arc = Math.min(360, heavy.cleaveArc * reach); range = (w.range + heavy.cleaveRange) * reach; }
    cb.combo = 0; cb.lastSwingT = -9;
  } else { arc = Math.min(360, w.arc * reach); range = w.range * reach; }
  const cos = Math.cos((arc / 2) * DEG);
  if (ctx.lunge && mode !== 'dash') {   // close the gap: nearest enemy in a 70° cone just beyond reach
    let best = null, bd = range + MELEE.lungeReach;
    for (const m of mobs.near(eye.x, eye.z, bd + 2)) {
      if (m.state === 'dead' || m.state === 'spawn' || m.hidden) continue;
      const mx = m.x - eye.x, mz = m.z - eye.z, L = Math.hypot(mx, mz) - m.radius;
      if (L < bd && L > range * 0.55 && (mx * fx + mz * fz) / (L + m.radius) > 0.57 && Math.abs(m.y - (eye.y - 1.6)) < 2.5) { bd = L; best = m; }
    }
    if (best) ctx.lunge(best.x - eye.x, best.z - eye.z, Math.min(MELEE.lungeReach, bd - range * 0.5));
  }
  if (fin?.dash) ctx.lunge?.(fx, fz, fin.dash, true);   // Iaido / Cross Requiem: blink forward through the line
  let mul = fin ? fin.mul + (st.finisherDmg ?? 0) : heavy ? heavy.mul : mode === 'dash' ? MELEE.dashStrike.mul : 1;
  // dash path segment (start of the dash -> a little past where you are now)
  let seg = null;
  if (mode === 'dash') {
    cb.dashUsed = true;
    const P = ctx.player, x0 = cb.dashX0 ?? eye.x, z0 = cb.dashZ0 ?? eye.z, px = P?.x ?? eye.x, pz = P?.z ?? eye.z;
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
  const R = Math.max(range, lineLen) + 2 + (seg ? Math.hypot(seg.x1 - seg.x0, seg.z1 - seg.z0) : 0);
  for (const m of mobs.near(eye.x, eye.z, R)) {
    if (m.state === 'dead' || m.state === 'spawn') continue;
    const mx = m.x - eye.x, mz = m.z - eye.z, L = Math.hypot(mx, mz);
    if (!vertOk(m, eye.y, seg ? 1.6 : 1.2)) continue;
    const inArc = L <= range + m.radius && (L <= 0.3 || (mx * fx + mz * fz) / L >= cos);
    const onLine = !inArc && lineHit(m), onSeg = !inArc && !onLine && segHit(m);
    if (!inArc && !onLine && !onSeg) continue;
    const { dmg, crit } = hitDamage(run, w, ramp, rng);
    const dd = dmg * targetMul(run, m, L) * mul * (onLine && heavy ? heavy.lineMul : 1);
    damageMob(ctx, m, dd, { crit, proc: 1, weapon: w, x: m.x, y: m.y + m.height * 0.6, z: m.z }); hitAny = true; dealt += dd;
    cut.push(m); if (w.reap) reaped.push(m);
  }
  const big = !!fin || !!heavy;
  const hs = !hitAny ? 0 : heavy ? HS.heavy : fin ? HS.finisher : mode === 'dash' ? HS.dash : w.rate >= 5 ? HS.fast : HS.strike;
  ctx.fx?.slash?.(hitAny, cb.combo, !!fin);
  ctx.fx?.melee?.({ mode, combo: cb.combo, fin: !!fin, heavy: heavy?.kind ?? null, hand: cb.hand, hit: hitAny, hits: cut, seg, weapon: w });
  if (hs) ctx.fx?.hitstop?.(hs);
  if (fin) ctx.fx?.finisher?.(eye.x, eye.y - 1.5, eye.z, fx, fz, range, fin, w);
  if (heavy) ctx.fx?.heavy?.(eye.x, eye.y - 1.5, eye.z, fx, fz, range, heavy, w);
  leech(ctx, dealt, cut);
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
          const { dmg, crit } = hitDamage(run, w, ramp, rng), dd = dmg * fin.flurryMul * targetMul(run, m, L);
          damageMob(ctx, m, dd, { crit, proc: 0.5, weapon: w, x: m.x, y: m.y + m.height * 0.6, z: m.z });
          leech(ctx, dd, [m]);
        }
        ctx.fx?.melee?.({ mode: 'flurry', k });
      };
      if (ctx.later) ctx.later(0.06 + k * 0.055, go); else go();
    }
  }
  if (fin?.xcut) {   // Gemini Edge: an X-cut detonates along the blinked line
    const ox = eye.x, oz = eye.z, L0 = fin.line;
    const go = () => {
      for (const m of mobs.near(ox + fx * L0 / 2, oz + fz * L0 / 2, L0 / 2 + 3)) {
        if (!alive(m)) continue;
        const mx = m.x - ox, mz = m.z - oz, al = mx * fx + mz * fz;
        if (al < -1 || al > L0 + 1 || Math.abs(mx * fz - mz * fx) > 1.8 + m.radius) continue;
        const { dmg, crit } = hitDamage(run, w, ramp, rng);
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
      for (const m of mobs.near(ox + fx * fin.line / 2, oz + fz * fin.line / 2, fin.line / 2 + Rf.r + 1)) {
        if (!alive(m) || m.y > gy + 3) continue;
        const mx = m.x - ox, mz = m.z - oz, al = mx * fx + mz * fz;
        const near = Math.hypot(m.x - cx, m.z - cz) < Rf.r + m.radius, line = al > -1 && al < fin.line && Math.abs(mx * fz - mz * fx) < (fin.lineW ?? 1.4) + 0.6 + m.radius;
        if (!near && !line) continue;
        const { dmg, crit } = hitDamage(run, w, ramp, rng);
        damageMob(ctx, m, dmg * Rf.mul, { crit, proc: 0.5, weapon: w, x: m.x, y: m.y + m.height * 0.5, z: m.z });
      }
      ctx.fx?.rift?.(ox, gy, oz, fx, fz, fin.line, cx, cz, Rf.r);
      ctx.fx?.hitstop?.(80);
    };
    if (ctx.later) ctx.later(Rf.delay, go); else go();
  }
  if (fin?.quake && w.quake) w._finQuake = true;
  if (w.reap && reaped.length) {   // Soul Reaper: mend per soul cut, wisps from the slain hunt the next victim
    heal(run, Math.min(w.reap.healCap, reaped.length * w.reap.heal));
    const wd = hitDamage(run, w, ramp, rng).dmg * w.reap.wisp;
    reaped.forEach((m, i) => { if (m.state === 'dead' || m.hp <= 0) ctx.later?.(0.1 + i * 0.05, () => seeker(ctx, m, wd, 0xc08aff)); });
  }
  if (w.quake) {   // Gravemaul: the slam lands a beat later and rolls a shockwave out in front of you
    const bigQ = w._finQuake || heavy; w._finQuake = false;
    const Q = bigQ ? { ...w.quake, r: w.quake.r * 1.8, dmg: w.quake.dmg * 2.5 } : w.quake, qx = eye.x + fx * Q.ahead, qz = eye.z + fz * Q.ahead, gy = ctx.groundY ?? eye.y - 1.6, qd = hitDamage(run, w, ramp, rng).dmg * Q.dmg;
    const go = () => {
      for (const m of mobs.near(qx, qz, Q.r + 1)) {
        if (m.state === 'dead' || m.state === 'spawn' || m.hidden) continue;
        if (Math.hypot(m.x - qx, m.z - qz) > Q.r + m.radius || m.y > gy + 2.5) continue;
        damageMob(ctx, m, qd, { proc: 0.4, weapon: w, x: m.x, y: m.y + m.height * 0.5, z: m.z });
      }
      ctx.fx?.quake?.(qx, gy, qz, Q.r);
    };
    if (ctx.later) ctx.later(Q.delay, go); else go();
  }
  if (w.wave) for (const ang of fin?.waves || heavy ? [-0.38, 0, 0.38] : [0]) {   // Wave Blade: a hitscan crescent forward (finisher / heavy: a fan of three)
    const W = w.wave, half = W.width / 2, ca = Math.cos(ang), sa = Math.sin(ang), gx = fx * ca - fz * sa, gz = fx * sa + fz * ca;
    for (const m of mobs.list) if (alive(m)) {
      const mx = m.x - eye.x, mz = m.z - eye.z, along = mx * gx + mz * gz;
      if (along < 0 || along > W.range + m.radius) continue;
      if (Math.abs(mx * -gz + mz * gx) > half + m.radius || !vertOk(m, eye.y, 1.5)) continue;
      if (rayBlocked(ctx.world, eye.x, eye.y, eye.z, gx, 0, gz, along) < along - m.radius) continue;
      const { dmg, crit } = hitDamage(run, w, ramp, rng);
      damageMob(ctx, m, dmg * W.dmg * targetMul(run, m, along), { crit, proc: 0.5, weapon: w, x: m.x, y: m.y + m.height * 0.6, z: m.z });
    }
    ctx.fx?.crescent?.(gx, gz, W.range, W.width);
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
    const { dmg, crit } = hitDamage(run, w, cb.rampIdx, rng), dd = dmg * PL.mul * (1 + k);
    damageMob(ctx, m, dd, { crit, proc: 1, weapon: w, x: m.x, y: m.y + m.height * 0.5, z: m.z }); dealt += dd; cut.push(m);
  }
  run.guardT = run.t + MELEE.guardT;
  ctx.fx?.melee?.({ mode: 'plungeLand', hit: cut.length > 0, hits: cut, r, weapon: w });
  ctx.fx?.plunge?.(x, y, z, r, w);
  ctx.fx?.hitstop?.(cut.length ? MELEE.hitstop.plunge : 40);
  leech(ctx, dealt, cut);
}

// Blades always drink: innate lifesteal (Blooded Edge stacks on top), capped per swing so crowds can't make you immortal.
function leech(ctx, dealt, cut) {
  if (dealt <= 0) return;
  const { run } = ctx, st = run.stats, h0 = run.hp;
  heal(run, Math.min(dealt * (MELEE.leech + (st.meleeLeech ?? 0)), maxHp(run) * (MELEE.leechCap + (st.meleeLeech ? 0.02 : 0))));
  const got = run.hp - h0;
  if (got > 0.05) { const m = cut[0]; ctx.fx?.leech?.(got, m?.x ?? ctx.eye.x, (m ? m.y + m.height * 0.6 : ctx.eye.y), m?.z ?? ctx.eye.z); }
}

function splash(ctx, x, y, z, r, dmg, except, color = 0xffc36a) {
  for (const o of ctx.mobs.near(x, z, r + 1)) {
    if (o === except || o.state === 'dead' || o.state === 'spawn') continue;
    if (Math.hypot(o.x - x, o.z - z) < r + o.radius) damageMob(ctx, o, dmg, { proc: 0, x: o.x, y: o.y + o.height * 0.5, z: o.z });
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
  if (m.linkTo) m = m.linkTo;   // boss part (Choir head, Wyrm segment) → shared HP pool
  if (!m.active || m.state === 'dead' || dmg <= 0 || m.invuln) return;
  const { run, rng } = ctx;
  const raw = dmg;
  dmg = absorb(m, dmg, opts.dot ? null : ctx.eye);   // Stormbound shield, Hallowed ward, shieldbearer guard (vs the attacker)
  m.hp -= dmg; run.damageDealt += dmg; run.lastCombat = run.t; addBurst(run, dmg);
  if (opts.weapon) run.dmgBySlot[opts.weapon.slot] = (run.dmgBySlot[opts.weapon.slot] ?? 0) + dmg;
  if (!opts.dot) { m.hitFlash = 1; run.topHit = Math.max(run.topHit, dmg); }
  ctx.fx?.damage?.(m, dmg, !!opts.crit, !!opts.dot);
  const s = run.stats, proc = opts.proc ?? 0;
  if (proc > 0) {
    if (s.leech) heal(run, dmg * s.leech * proc);
    const baseHit = (opts.weapon?.dmg ?? 10) * playerDmgMul(run.level);
    if ((s.bleedChance && rng.next() < s.bleedChance * proc) || (s.burstHeart && opts.crit)) { const stack = m.bleed > 0 ? m.bleedDps : 0; m.bleed = 3; m.bleedDps = stack + (2.4 * baseHit) / 3; }
    if (s.chainChance && rng.next() < s.chainChance * proc) chain(ctx, m, dmg * 0.8);
    if (s.bombChance && rng.next() < s.bombChance * proc) ctx.later?.(1.4, () => { if (m.active && m.state !== 'dead') splash(ctx, m.x, m.y + 1, m.z, 3, baseHit * 1.8, null); });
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
  if (ctx.remoteHit) { ctx.remoteHit(m, executed ? 1e12 : raw); if (m.hp <= 0) m.hp = 1e-3; return; }
  if (m.hp <= 0) { ctx.mobs.kill(m); killProcs(ctx, m, opts); }
}

// Everything the killer's own run gets from a kill (stats, on-kill cards), then ctx.onKill for world effects.
export function killProcs(ctx, m, opts = {}) {
  const { run, rng } = ctx, s = run.stats;
  run.kills++; run.killsByType[m.type] = (run.killsByType[m.type] ?? 0) + 1;
  if (s.healOnKill) heal(run, s.healOnKill);
  if (s.barrierOnKill) run.barrier = Math.min(maxHp(run), run.barrier + s.barrierOnKill);
  if (s.killMaxHp && run.chaliceHp < s.killMaxHp) { run.chaliceHp++; run.hp++; }
  const wd = (opts.weapon ?? weaponOf(run))?.dmg ?? 20;
  if (s.killBlast) ctx.later?.(0, () => splash(ctx, m.x, m.y + 1, m.z, 4, wd * playerDmgMul(run.level) * s.killBlast, m));
  const base = 30 * playerDmgMul(run.level) * (1 + (s.dmgPct ?? 0));
  for (let k = 0; k < (s.daggers ?? 0); k++) ctx.later?.(0.08 * k, () => seeker(ctx, m, base * 1.5, 0xff5a6a));   // Funeral Daggers
  if (s.ghostChance && rng.next() < s.ghostChance) ctx.spawnGhost?.(m.x, m.y + 1.2, m.z);                     // Wailing Mask
  if (s.mantle) { const k = run.kill1s; k.push(run.t); while (k.length && k[0] < run.t - 1) k.shift(); if (k.length >= 4) run.buff.mantle = s.mantle; }   // Berserker's Mantle
  if (s.killCdr) run.relicCd = Math.max(0, run.relicCd - s.killCdr);                                         // Soul Catalyst
  if (s.killPool && rng.next() < s.killPool) ctx.firePool?.(m.x, m.y, m.z, base * 3);                         // Pyre Oil
  if (m.elite) {   // Unholy Frenzy: elite kill resets every cooldown, at most once per 8 s (each extra stack: 8 / (1 + 0.5·n))
    run.elites++;
    if (s.eliteNoCd && run.t >= (run.frenzyReadyT ?? 0)) { run.frenzyReadyT = run.t + 8 / (1 + 0.5 * ((run.stacks.unholy ?? 1) - 1)); run.noCdT = Math.max(run.noCdT, 0.05); }
  }
  ctx.onKill(m);
}

// Homing projectile, resolved instantly as a hit on the nearest living enemy (no ballistics) + a visible streak.
export function seeker(ctx, from, dmg, color) {
  let best = null, bd = 30;
  for (const o of ctx.mobs.near(from.x, from.z, 30)) {
    if (o.state === 'dead' || o.state === 'spawn') continue;
    const d = Math.hypot(o.x - from.x, o.z - from.z); if (d < bd) { bd = d; best = o; }
  }
  if (!best) return;
  ctx.fx?.zap?.(from.x, from.y + (from.height ?? 1) * 0.7, from.z, best.x, best.y + best.height * 0.6, best.z, color);
  damageMob(ctx, best, dmg, { proc: 0, seeker: true, x: best.x, y: best.y + 1, z: best.z });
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
  'slot1', 'slot2', 'slot3', 'hourglass', 'phantom', 'vitality', 'ironvigil', 'litany', 'chamber', 'eye', 'guillotine', 'sin',
  'pact', 'boneplate', 'tide', 'wraith', 'gravepull', 'ashes', 'harvest', 'rites', 'headsman', 'closeq', 'rosary', 'spark',
  'lantern', 'charm', 'boneward', 'saintward', 'feather',   // removed from the pool: moss (stand still), whip (out of combat)
  'chalice', 'aegis', 'burstheart', 'cannon', 'catseye', 'holywater',
  'hymn', 'frozen', 'echo', 'sanctified', 'spear', 'writ', 'daggers', 'mask', 'unholy',
  'mantle', 'scythe', 'predator', 'pyre', 'bands', 'fuel', 'catalyst', 'razor', 'skyfall', 'momentum', 'dancer', 'bloodedge', 'riposte', 'cleave', 'rite', 'guard',
  'halo', 'shroud', 'rot', 'heresy', 'eclipse', 'gesture',   // cursed
]);
