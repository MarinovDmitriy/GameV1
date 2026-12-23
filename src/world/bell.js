// The Last Bell — RoR2 teleporter loop, pure logic (rendering lives in main/bossRender).
//   idle (hidden) --appearAfter--> ready (visible, interact to ring; auto-rings after autoRingAfter)
//   ready: the longer it waits, the less armour its boss wears (BELL.armour); ring early and hard, or later and easier
//   ready --ring--> tolling (boss summoned next to the Bell; director ×2 credits for `holdout` s)
//   boss dead --> cleared: stage++, rewards queued (boss spin + boss card); after a pause the next Bell appears elsewhere.
import { BELL } from '../data/balance.js';

export function makeBell() { return { phase: 'idle', t: 0, x: 0, z: 0, y: 0, holdT: 0, bossIndex: 0, boss: null, rung: 0, toll: 0, here: 0, grand: false }; }

const SPOTS = [[0, -30], [30, 0], [0, 30], [-30, 0], [26, -26], [-26, 26], [26, 26], [-26, -26]];

// ctx: { rng, run, player, groundY(x,z), spawnBoss(index, x, z) → boss, eclipse:boolean, onToll(), onClear(boss) }
export function tickBell(b, dt, ctx) {
  b.t += dt; b.toll = Math.max(0, b.toll - dt);
  const w = bellWaitMul(ctx);
  if (b.phase === 'idle' && b.t >= (b.rung === 0 ? BELL.appearAfter : BELL.reappear) * w) placeBell(b, ctx);
  else if (b.phase === 'ready' && b.t >= BELL.autoRingAfter * w) ringBell(b, ctx);
  else if (b.phase === 'tolling') {
    b.holdT = Math.max(0, b.holdT - dt);
    if (b.boss?.m && (b.boss.m.state === 'dead' || !b.boss.m.active)) {
      const boss = b.boss; b.boss = null; b.phase = 'idle'; b.t = 0; b.bossIndex++; b.holdT = 0; b.here++; b.grand = false;
      ctx.onClear?.(boss);
    }
  }
}

function placeBell(b, ctx) {
  // farthest of a few candidate spots from the player, so the Bell has to be reached
  const P = ctx.player; let best = null, bd = -1;
  for (let i = 0; i < 4; i++) {
    const S = ctx.spots?.length ? ctx.spots : SPOTS;
    const [x, z] = S[Math.floor(ctx.rng.next() * S.length)];
    const d = Math.hypot(x - P.x, z - P.z); if (d > bd) { bd = d; best = [x, z]; }
  }
  [b.x, b.z] = best; b.y = ctx.groundY(b.x, b.z); b.phase = 'ready'; b.t = 0;
}

export function ringBell(b, ctx) {
  if (b.phase === 'idle') placeBell(b, ctx);
  if (b.phase !== 'ready') return false;
  const armour = b.armour = bellArmour(b, ctx);
  b.phase = 'tolling'; b.t = 0; b.rung++; b.toll = 2.5;
  b.holdT = BELL.holdout * bellWaitMul(ctx);
  const a = ctx.rng.next() * Math.PI * 2;
  b.grand = b.here + 1 === (ctx.grandAt ?? 0);   // the location's Grand boss: its death opens the portal onward
  b.boss = ctx.spawnBoss(b.bossIndex, b.x + Math.sin(a) * 9, b.z + Math.cos(a) * 9, b.grand);
  if (b.boss?.m) b.boss.m.dr = armour;
  ctx.onToll?.();
  return true;
}

// Eclipse Eye (cursed, stacks): every wait of the Bell — first appearance, return, auto-toll, holdout — ×0.55 per copy
export const bellWaitMul = (ctx) => 0.55 ** (+ctx.eclipse || 0);
export const bellWait = (b, ctx) => (b.phase === 'idle' ? (b.rung === 0 ? BELL.appearAfter : BELL.reappear) : b.phase === 'ready' ? BELL.autoRingAfter : 0) * bellWaitMul(ctx) - b.t;
const step = (b, ctx) => Math.min(BELL.armour.length - 1, Math.floor(b.t / (BELL.armourStep * bellWaitMul(ctx)) + 1e-6));
/** Armour the boss gets if the Bell is rung now, and seconds until it weakens (0 = already gone). */
export const bellArmour = (b, ctx) => BELL.armour[step(b, ctx)];
export const bellArmourNext = (b, ctx) => (step(b, ctx) >= BELL.armour.length - 1 ? 0 : (step(b, ctx) + 1) * BELL.armourStep * bellWaitMul(ctx) - b.t);
export const bellCreditMul = (b) => (b.phase === 'tolling' && b.holdT > 0 ? BELL.creditMul : 1);
export const canRing = (b, px, pz) => b.phase === 'ready' && Math.hypot(px - b.x, pz - b.z) < 3.4;
