// Walking around things. Mobs head straight for the player; when a free-standing wall stops them they step sideways along it.
// Stopped again soon after: the other way and twice as long, so the search widens until it finds the end of the wall.
const TURN = 1.4, COS = Math.cos(TURN), SIN = Math.sin(TURN);   // ~80°: along the wall, still leaning on the goal
export function sidestep(m, nx, nz, dist, playerY, reach, dt) {
  m.side = Math.max(0, (m.side ?? 0) - dt);
  if (m.side <= 0) {
    if (m.stuck < 0.05) m.sideFree = (m.sideFree ?? 0) + dt; else if (m.stuck > 0.3) {
      if ((dist < reach + 1.5 && m.stuck < 1.2) || (m.y < playerY - 0.8 && dist < 8)) return null;   // at the player already (unless it lasts: a wall in between) / the leap handles ledges
      if (!m.sideN || m.sideFree > 6 || (m.sideFree > 1 && dist < m.sideD - 1.5)) { m.sideN = 0; m.sideD = dist;   // a new wall, not the same one again
        m.sideS = m.i % 2 ? 1 : -1; } else m.sideS = -m.sideS;
      m.sideN = Math.min(4, m.sideN + 1); m.side = 0.45 * 2 ** m.sideN; m.sideFree = 0; m.stuck = 0;
    }
    if (m.side <= 0) return null;
  } else if (m.stuck > 0.5) m.side = 0;   // a corner: turn back now
  const s = m.sideS * SIN;
  return [nx * COS - nz * s, nz * COS + nx * s];
}
