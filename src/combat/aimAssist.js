// Gamepad aim assist, Warframe-style: never slows the look speed, only a soft pull toward the target
// whose centre is inside a small cone around the crosshair. Stronger while the stick is moving or the trigger held.
import { rayBlocked } from '../world/collision.js';

const DEG = Math.PI / 180;
export const AIM = { coneDeg: 7, maxDist: 45, pull: 5.5, idleK: 0.25 };

// returns the chosen target (or null). Mutates player.yaw/pitch.
export function aimAssist(player, eye, mobs, world, dt, strength, engaged, at = 0.55) {   // at: how high on the body it leads (SAYONARA: to the neck, the head is yours to find)
  if (strength <= 0) return null;
  const fx = -Math.sin(player.yaw) * Math.cos(player.pitch), fy = Math.sin(player.pitch), fz = -Math.cos(player.yaw) * Math.cos(player.pitch);
  let best = null, bestA = 1e9, bdx = 0, bdy = 0, bdz = 0;
  for (const m of mobs.near(eye.x, eye.z, AIM.maxDist)) {
    if (m.state === 'dead' || m.state === 'spawn') continue;
    const dx = m.x - eye.x, dy = m.y + m.height * at - eye.y, dz = m.z - eye.z, L = Math.hypot(dx, dy, dz);
    if (L > AIM.maxDist || L < 0.5) continue;
    // cone widens for big/near targets so it follows the silhouette, not just the centre point
    const cone = Math.max(AIM.coneDeg * DEG, Math.atan((m.radius + 0.4) / L));
    const a = Math.acos(Math.max(-1, Math.min(1, (dx * fx + dy * fy + dz * fz) / L)));
    if (a > cone || a >= bestA) continue;
    if (rayBlocked(world, eye.x, eye.y, eye.z, dx / L, dy / L, dz / L, L) < L - m.radius) continue;
    best = m; bestA = a; bdx = dx; bdy = dy; bdz = dz;
  }
  if (!best) return null;
  const k = Math.min(1, dt * AIM.pull * strength * (engaged ? 1 : AIM.idleK));
  const tyaw = Math.atan2(-bdx, -bdz), tpitch = Math.atan2(bdy, Math.hypot(bdx, bdz));
  let dyaw = tyaw - player.yaw; dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw));
  player.yaw += dyaw * k; player.pitch += (tpitch - player.pitch) * k;
  return best;
}
