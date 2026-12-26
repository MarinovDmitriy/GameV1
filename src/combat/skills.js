// Active skills: Vampiric Wave (R1 / E) and Sandevistan (L1+R1 / Q).
// Cooldowns tick in real time (the player is never slowed by Sandevistan). Pure logic + callbacks for fx.
import { PLAYER } from '../data/balance.js';
import { cooldown } from '../progression/cards.js';
import { heal, maxHp } from '../progression/run.js';
import { playerDmgMul } from '../progression/xp.js';
import { omenK } from '../progression/omens.js';

import { weaponArt } from './swordArt.js';
import { waveArt, inviteMarked, INVITATION } from './invitation.js';
import { FLIGHT, tickFlight } from './ascent.js';
export { waveArt } from './invitation.js';

export const WAVE_BASE_DMG = 120;   // ×player level scaling ×Sin

export function makeSkills() {
  return { waveCd: 0, sandeCd: 0, sandeT: 0, sandeMax: 0, artT: 0, inviteCd: 0, echoes: [], fly: null, drop: null };
}
export const waveRadius = (run) => PLAYER.wave.radius * (1 + (run.stats.waveRadius ?? 0));
export const waveCooldown = (run) => cooldown(waveArt(run) === FLIGHT ? FLIGHT.cd : PLAYER.wave.cd, run.stats);
export const sandeCooldown = (run) => cooldown(weaponArt(run)?.cd ?? PLAYER.sande.cd, run.stats);   // The Unburied puts its own art in this place
export const sandeDuration = (run) => PLAYER.sande.duration + (run.stats.sandeTime ?? 0);

// ctx: { run, player, mobs, damageMob(m, dmg, opts), fx:{wave(x,y,z,r,power), sandeOn(), sandeOff()}, setWorldScale(s) }
export function tickSkills(sk, dt, input, ctx) {
  const { run } = ctx;
  const free = (run.noCdT ?? 0) > 0;                         // Unholy Frenzy: elite kill → no cooldowns
  const auto = (run.stats.cursed_heresy ?? 0) > 0;           // Heretic's Pact: skills fire themselves
  const cdt = dt * omenK(run, 'cd');                         // The Witching Hour
  sk.inviteCd = Math.max(0, (sk.inviteCd ?? 0) - dt);
  const flies = waveArt(run) === FLIGHT || !!sk.fly || !!sk.drop;
  if (!sk.fly && !sk.drop) sk.waveCd = free && !flies ? 0 : Math.max(0, sk.waveCd - cdt);   // nothing takes the wait for the flight away, or one would never come down
  if (flies) { const said = tickFlight(sk, dt, !!input.wave, Object.create(ctx, { maxHp: { value: maxHp(run) } }), (k) => slam(ctx, k, sk)); if (said === 'ended') sk.waveCd = waveCooldown(run); }
  if (sk.sandeT <= 0) sk.sandeCd = free ? 0 : Math.max(0, sk.sandeCd - cdt);

  if (!flies && (input.wave || auto) && sk.waveCd <= 0) {
    const art = waveArt(run), bonus = !art || sk.inviteCd <= 0; castWave(ctx, 1, art, bonus);
    if (art && bonus) sk.inviteCd = INVITATION.minBonusInterval;
    sk.waveCd = waveCooldown(run);
    for (let i = 1; i <= (run.stats.waveEcho ?? 0); i++) sk.echoes.push({ t: 0.5 * i, power: 0.5, art: art?.id ?? null });
  }
  for (let i = sk.echoes.length - 1; i >= 0; i--) if ((sk.echoes[i].t -= dt) <= 0) { castWave(ctx, sk.echoes[i].power, sk.echoes[i].art === INVITATION.id ? INVITATION : null, false, sk.echoes[i].art !== FLIGHT.id); sk.echoes.splice(i, 1); }

  sk.artT = Math.max(0, sk.artT - dt);
  if (weaponArt(run) && sk.sandeT <= 0) { if ((input.sande || (auto && ctx.mobs.near(ctx.player.x, ctx.player.z, 14).some?.((m) => m.active && m.state !== 'dead'))) && sk.sandeCd <= 0 && sk.artT <= 0 && ctx.art?.(!input.sande)) { sk.artT = 2.4; sk.sandeCd = sandeCooldown(run); } }
  else if ((input.sande || (auto && sk.sandeT <= 0)) && sk.sandeCd <= 0 && sk.sandeT <= 0) {
    sk.sandeT = sk.sandeMax = sandeDuration(run);
    ctx.setWorldScale(1 - PLAYER.sande.slow); ctx.fx?.sandeOn?.();
  }
  if (sk.sandeT > 0) {
    sk.sandeT -= dt;
    if (sk.sandeT <= 0) { sk.sandeT = 0; sk.sandeCd = sandeCooldown(run); ctx.setWorldScale(1); ctx.fx?.sandeOff?.(); }
  }
}

/** The landing after the flight. k: how much of the blow there is. Near: twice the harm of a wave, thrown back and stunned; further: a wave and a push; it heals nothing. */
export function slam(ctx, k, sk = null) {
  const { run, player, mobs } = ctx, w = 1 + (run.stats.waveRadius ?? 0), near = FLIGHT.near * w, far = FLIGHT.far * w, dmg = WAVE_BASE_DMG * playerDmgMul(run.level) * (1 + (run.stats.dmgPct ?? 0)) * k; let hits = 0;
  for (const m of mobs.near(player.x, player.z, far + 2)) {
    if (m.state === 'dead' || m.state === 'spawn') continue; const dx = m.x - player.x, dz = m.z - player.z, d = Math.hypot(dx, dz); if (d > far + m.radius || Math.abs(m.y - player.y) > 6) continue;
    const close = d <= near + m.radius, L = d || 1, push = (close ? FLIGHT.push * (1 - 0.5 * d / near) : FLIGHT.nudge) * k; hits++; ctx.damageMob(m, dmg * (close ? FLIGHT.twice : 1), { proc: 0.5, x: m.x, y: m.y + m.height * 0.6, z: m.z, wave: true });
    if (m.state !== 'dead' && !m.boss && !m.part && ctx.shove) ctx.shove(m, dx / L * push, dz / L * push, close ? FLIGHT.stun * k : 0);
  }
  if (hits && run.stats.waveBarrier) run.barrier = Math.min(maxHp(run), run.barrier + run.stats.waveBarrier * hits); if (hits) ctx.onWave?.(hits); ctx.fx?.slam?.(player.x, player.y, player.z, near, far, k);
  if (sk) for (let i = 1; i <= (run.stats.waveEcho ?? 0); i++) sk.echoes.push({ t: 0.5 * i, power: 0.5, art: FLIGHT.id }); return hits;
}

// Vampiric Wave: damages everything in radius and heals 1.2% max HP per enemy hit.
export function castWave(ctx, power, art = waveArt(ctx.run) === INVITATION ? INVITATION : null, primary = power === 1, heals = true) {
  const { run, player, mobs } = ctx;
  const R = waveRadius(run), dmg = WAVE_BASE_DMG * playerDmgMul(run.level) * (1 + (run.stats.dmgPct ?? 0)) * power;
  let hits = 0; const struck = art ? [] : null;
  for (const m of mobs.near(player.x, player.z, R + 2)) {
    if (m.state === 'dead' || m.state === 'spawn') continue;
    if (Math.hypot(m.x - player.x, m.z - player.z) > R + m.radius || Math.abs(m.y - player.y) > 6) continue;
    ctx.damageMob(m, dmg, { proc: 0.5, x: m.x, y: m.y + m.height * 0.6, z: m.z, wave: true });
    hits++;
    if (struck) struck.push(m);
  }
  // One bonus per real press/cast, never per Cathedral Echo; the base wave stays intact.
  const invited = art && primary && waveArt(run) ? inviteMarked(ctx.marks, struck, player) : [];
  if (hits && heals) heal(run, maxHp(run) * PLAYER.wave.healPerHitPct * hits * power);
  if (hits && run.stats.waveBarrier) run.barrier = Math.min(maxHp(run), run.barrier + run.stats.waveBarrier * hits * power);   // Crimson Tithe
  if (hits) ctx.onWave?.(hits);
  if (art && ctx.fx?.invitation) ctx.fx.invitation(player.x, player.y, player.z, R, power, invited, struck);
  else ctx.fx?.wave?.(player.x, player.y, player.z, R, power);
  return hits;
}
