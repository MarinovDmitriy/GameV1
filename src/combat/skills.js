// Active skills: Vampiric Wave (R1 / E) and Sandevistan (L1+R1 / Q).
// Cooldowns tick in real time (the player is never slowed by Sandevistan). Pure logic + callbacks for fx.
import { PLAYER } from '../data/balance.js';
import { cooldown } from '../progression/cards.js';
import { heal, maxHp } from '../progression/run.js';
import { playerDmgMul } from '../progression/xp.js';
import { omenK } from '../progression/omens.js';

import { weaponArt } from './swordArt.js';
import { waveArt, inviteMarked, INVITATION } from './invitation.js';
export { waveArt } from './invitation.js';

export const WAVE_BASE_DMG = 120;   // ×player level scaling ×Sin

export function makeSkills() {
  return { waveCd: 0, sandeCd: 0, sandeT: 0, sandeMax: 0, artT: 0, inviteCd: 0, echoes: [] };
}
export const waveRadius = (run) => PLAYER.wave.radius * (1 + (run.stats.waveRadius ?? 0));
export const waveCooldown = (run) => cooldown(PLAYER.wave.cd, run.stats);
export const sandeCooldown = (run) => cooldown(weaponArt(run)?.cd ?? PLAYER.sande.cd, run.stats);   // The Unburied puts its own art in this place
export const sandeDuration = (run) => PLAYER.sande.duration + (run.stats.sandeTime ?? 0);

// ctx: { run, player, mobs, damageMob(m, dmg, opts), fx:{wave(x,y,z,r,power), sandeOn(), sandeOff()}, setWorldScale(s) }
export function tickSkills(sk, dt, input, ctx) {
  const { run } = ctx;
  const free = (run.noCdT ?? 0) > 0;                         // Unholy Frenzy: elite kill → no cooldowns
  const auto = (run.stats.cursed_heresy ?? 0) > 0;           // Heretic's Pact: skills fire themselves
  const cdt = dt * omenK(run, 'cd');                         // The Witching Hour
  sk.inviteCd = Math.max(0, (sk.inviteCd ?? 0) - dt);
  sk.waveCd = free ? 0 : Math.max(0, sk.waveCd - cdt);
  if (sk.sandeT <= 0) sk.sandeCd = free ? 0 : Math.max(0, sk.sandeCd - cdt);

  if ((input.wave || auto) && sk.waveCd <= 0) {
    const art = waveArt(run), bonus = !art || sk.inviteCd <= 0; castWave(ctx, 1, art, bonus);
    if (art && bonus) sk.inviteCd = INVITATION.minBonusInterval;
    sk.waveCd = waveCooldown(run);
    for (let i = 1; i <= (run.stats.waveEcho ?? 0); i++) sk.echoes.push({ t: 0.5 * i, power: 0.5, art: art?.id ?? null });
  }
  for (let i = sk.echoes.length - 1; i >= 0; i--) if ((sk.echoes[i].t -= dt) <= 0) { castWave(ctx, sk.echoes[i].power, sk.echoes[i].art === INVITATION.id ? INVITATION : null, false); sk.echoes.splice(i, 1); }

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

// Vampiric Wave: damages everything in radius and heals 1.2% max HP per enemy hit.
export function castWave(ctx, power, art = waveArt(ctx.run), primary = power === 1) {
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
  if (hits) heal(run, maxHp(run) * PLAYER.wave.healPerHitPct * hits * power);
  if (hits && run.stats.waveBarrier) run.barrier = Math.min(maxHp(run), run.barrier + run.stats.waveBarrier * hits * power);   // Crimson Tithe
  if (hits) ctx.onWave?.(hits);
  if (art && ctx.fx?.invitation) ctx.fx.invitation(player.x, player.y, player.z, R, power, invited, struck);
  else ctx.fx?.wave?.(player.x, player.y, player.z, R, power);
  return hits;
}
