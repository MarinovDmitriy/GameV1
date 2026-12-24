// Elite affixes (RoR2 elites, re-themed). Each is readable: colour wash on the body + a distinct world effect.
//  Ashen      — leaves burning ground behind it (step out of the fire)
//  Stormbound — 50% HP shield that regenerates if it isn't hit for 3 s; its hits stick a bolt that zaps 1 s later
//  Rimebound  — hits slow you 50% for 1.5 s; on death a frost burst ring detonates after 0.9 s
//  Blighted   — (tier 2) its hits halve your healing for 4 s
//  Hallowed   — (tier 2) nearby monsters take 50% less damage while it lives
import { armorNow, armorMul } from '../combat/armor.js';
import { AFFIXES } from '../data/enemies.js';
import { guardMul } from './mobs.js';

const T1 = Object.keys(AFFIXES).filter((k) => AFFIXES[k].tier === 1), T2 = Object.keys(AFFIXES).filter((k) => AFFIXES[k].tier === 2);

export function makeAffixes() {
  return { fires: [], bolts: [], bursts: [] };
}

export function assignAffix(m, tier, rng) {
  const id = rng.pick(tier >= 2 ? T2 : T1);
  m.affix = id; m.eliteColor = AFFIXES[id].color; m.fireT = 0; m.shieldT = 0;
  m.shield = m.shieldMax = id === 'stormbound' ? m.maxHp * 0.5 : 0;
  return id;
}

// Called by damageMob before HP is touched. Returns the damage that reaches HP.
// src: attacker position {x, z} (omit for DoTs): a shieldbearer's tower shield blocks most damage from its front arc.
export function absorb(m, dmg, src, pen = 0) {
  // a raised shield and a Hallowed ward do not multiply: the stronger one counts
  dmg *= Math.min(src ? guardMul(m, src.x, src.z) : 1, m.warded > 0 ? 0.5 : 1);
  if (m.dr) dmg *= 1 - m.dr;   // Bell armour: rung before its time
  if (m.arm > 0) dmg *= armorMul(armorNow(m, pen));
  if (m.shield > 0) { const a = Math.min(m.shield, dmg); m.shield -= a; dmg -= a; m.shieldT = 0; }
  if (m.fort != null) {   // boss fortitude (bossAI): bucket → 15% of the overflow through a second, slower bucket → 2% of the rest
    const full = Math.min(dmg, m.fort); m.fort -= full;
    const rest = (dmg - full) * 0.15, o2 = Math.min(rest, m.fort2 ?? 0); m.fort2 = (m.fort2 ?? 0) - o2;
    dmg = full + o2 + (rest - o2) * 0.02;
  }
  if (m.gate != null) dmg = Math.min(dmg, Math.max(0, m.hp - m.gate));   // no blow carries a boss past the start of its second phase
  return dmg;
}

// ctx: { run, player, mobs, hurtPlayer(dmg, kind), fx }
export function tickAffixes(af, dt, ctx) {
  const { player, mobs, fx } = ctx;
  for (const m of mobs.list) if (m.active) m.warded = 0;
  for (const m of mobs.list) {
    if (!m.active || !m.affix || m.state === 'dead' || m.state === 'spawn') continue;
    if (m.affix === 'ashen' && (m.fireT += dt) > 0.45 && Math.hypot(m.vx, m.vz) > 0.8) {
      m.fireT = 0; af.fires.push({ x: m.x, y: m.gy ?? m.y, z: m.z, t: 3.2, dps: m.dmg * 0.35, tick: 0 });
      if (af.fires.length > 160) af.fires.shift();
    }
    if (m.affix === 'stormbound' && m.shield < m.shieldMax && (m.shieldT += dt) > 3) m.shield = Math.min(m.shieldMax, m.shield + m.shieldMax * dt / 2);
    if (m.affix === 'hallowed') for (const o of mobs.near(m.x, m.z, 10)) if (o.affix !== 'hallowed') o.warded = 1;   // never each other
  }
  // burning ground
  for (let i = af.fires.length - 1; i >= 0; i--) {
    const f = af.fires[i]; f.t -= dt;
    if (f.t <= 0) { af.fires.splice(i, 1); continue; }
    if (Math.random() < dt * 9) fx?.emit(f.x + (Math.random() - 0.5) * 1.2, f.y + 0.1, f.z + (Math.random() - 0.5) * 1.2, 0, 1.6 + Math.random(), 0, 0.35, 0xff6a1a, 0.5, { grow: 0.6, a: 0.8 });
    if ((f.tick -= dt) <= 0 && Math.hypot(player.x - f.x, player.z - f.z) < 1.15 && player.y - f.y < 0.6) { f.tick = 0.5; ctx.hurtPlayer(f.dps * 0.5, 'fire'); }
  }
  // sticky bolts
  for (let i = af.bolts.length - 1; i >= 0; i--) {
    const b = af.bolts[i]; b.t -= dt;
    if (Math.random() < dt * 20) fx?.emit(player.x + (Math.random() - 0.5) * 0.5, player.y + 1 + Math.random() * 0.6, player.z + (Math.random() - 0.5) * 0.5, 0, 0, 0, 0.12, 0x57b8ff, 0.15);
    if (b.t <= 0) { af.bolts.splice(i, 1); fx?.blast(player.x, player.y + 1, player.z, 1.5, 0x57b8ff); ctx.hurtPlayer(b.dmg, 'bolt'); }
  }
  // frost bursts (telegraphed)
  for (let i = af.bursts.length - 1; i >= 0; i--) {
    const b = af.bursts[i]; b.t -= dt;
    fx?.telegraph(b.x, b.y, b.z, 4, 1 - b.t / 0.9);
    if (b.t <= 0) {
      af.bursts.splice(i, 1); fx?.blast(b.x, b.y, b.z, 4, 0xbff4ff);
      if (Math.hypot(player.x - b.x, player.z - b.z) < 4 && player.y - b.y < 1.2) { ctx.hurtPlayer(b.dmg, 'frost'); ctx.run.slowT = 1.5; }
    }
  }
}

export function onElitHitPlayer(af, m, ctx) {
  if (m.affix === 'stormbound') af.bolts.push({ t: 1.0, dmg: m.dmg * 0.5 });
  if (m.affix === 'rimebound') ctx.run.slowT = 1.5;
  if (m.affix === 'blighted') ctx.run.blightT = 4;
}
export function onEliteDeath(af, m) {
  if (m.affix === 'rimebound') af.bursts.push({ x: m.x, y: m.gy ?? m.y, z: m.z, t: 0.9, dmg: m.dmg * 0.8 });
}
export function resetAffixes(af) { af.fires.length = af.bolts.length = af.bursts.length = 0; }
