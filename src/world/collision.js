// Pure collision helpers (no Three.js) — unit-tested in Node.
// Colliders: { type:'box', minX,maxX,minZ,maxZ, top, bottom=0 } | { type:'cyl', x,z,r, top, bottom=0 }
// Anything whose top is within STEP of the feet is walkable/steppable; higher = solid wall.
export const STEP = 0.55;

export function makeWorld(colliders, half) {
  // uniform grid broadphase
  const CELL = 8, n = Math.ceil((half * 2) / CELL), grid = Array.from({ length: n * n }, () => []);
  const cellIdx = (v) => Math.max(0, Math.min(n - 1, Math.floor((v + half) / CELL)));
  for (const c of colliders) {
    const [x0, x1, z0, z1] = c.type === 'box' ? [c.minX, c.maxX, c.minZ, c.maxZ] : [c.x - c.r, c.x + c.r, c.z - c.r, c.z + c.r];
    for (let i = cellIdx(x0); i <= cellIdx(x1); i++) for (let j = cellIdx(z0); j <= cellIdx(z1); j++) grid[i * n + j].push(c);
  }
  const near = (x, z, r) => {
    const out = new Set();
    for (let i = cellIdx(x - r); i <= cellIdx(x + r); i++) for (let j = cellIdx(z - r); j <= cellIdx(z + r); j++) for (const c of grid[i * n + j]) out.add(c);
    return out;
  };
  return { colliders, half, near };
}

// Signed horizontal overlap: returns push vector [px,pz] (0,0 if none) for a circle at (x,z) radius r.
export function pushOut(c, x, z, r) {
  if (c.type === 'cyl') {
    const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), min = c.r + r;
    if (d >= min) return null;
    if (d < 1e-6) return [min, 0];
    return [(dx / d) * (min - d), (dz / d) * (min - d)];
  }
  const cx = Math.max(c.minX, Math.min(x, c.maxX)), cz = Math.max(c.minZ, Math.min(z, c.maxZ));
  const dx = x - cx, dz = z - cz, d2 = dx * dx + dz * dz;
  if (d2 >= r * r) return null;
  if (d2 > 1e-12) { const d = Math.sqrt(d2); return [(dx / d) * (r - d), (dz / d) * (r - d)]; }
  // center inside box: push out along the shallowest axis
  const l = x - c.minX, rr = c.maxX - x, b = z - c.minZ, f = c.maxZ - z, m = Math.min(l, rr, b, f);
  if (m === l) return [-(l + r), 0]; if (m === rr) return [rr + r, 0]; if (m === b) return [0, -(b + r)]; return [0, f + r];
}

const footprintHit = (c, x, z, r) => (c.type === 'cyl' ? Math.hypot(x - c.x, z - c.z) < c.r + r * 0.5 : x > c.minX - r * 0.5 && x < c.maxX + r * 0.5 && z > c.minZ - r * 0.5 && z < c.maxZ + r * 0.5);

// Highest walkable surface under the player not above feet + STEP.
export function groundAt(world, x, z, r, feetY) {
  let g = 0;
  for (const c of world.near(x, z, r)) if (c.top <= feetY + STEP && c.top > g && footprintHit(c, x, z, r)) g = c.top;
  return g;
}

// Resolve horizontal penetration against everything taller than a step (and that the body overlaps vertically).
export function resolve(world, p, r, height) {
  for (let iter = 0; iter < 3; iter++) {
    let moved = false;
    for (const c of world.near(p.x, p.z, r + 0.5)) {
      if (c.top <= p.y + STEP) continue;               // steppable / below feet
      if ((c.bottom ?? 0) >= p.y + height) continue;    // overhead
      const v = pushOut(c, p.x, p.z, r);
      if (v) { p.x += v[0]; p.z += v[1]; moved = true; }
    }
    if (!moved) break;
  }
  const lim = world.half - r;
  p.x = Math.max(-lim, Math.min(lim, p.x)); p.z = Math.max(-lim, Math.min(lim, p.z));
}

// Raycast vs colliders on the XZ plane + vertical range (used for hitscan blocking, spawn LOS).
export function rayBlocked(world, ox, oy, oz, dx, dy, dz, maxD) {
  let best = maxD;
  // cheap reject: segment AABB vs collider AABB (levels now hold 130-230 colliders and this runs per shot / per mob)
  const ex = ox + dx * maxD, ez = oz + dz * maxD, x0 = Math.min(ox, ex), x1 = Math.max(ox, ex), z0 = Math.min(oz, ez), z1 = Math.max(oz, ez);
  for (const c of world.colliders) {
    if (c.type === 'cyl' ? (c.x + c.r < x0 || c.x - c.r > x1 || c.z + c.r < z0 || c.z - c.r > z1) : (c.maxX < x0 || c.minX > x1 || c.maxZ < z0 || c.minZ > z1)) continue;
    const t = c.type === 'cyl' ? rayCyl(c, ox, oz, dx, dz) : rayBox(c, ox, oz, dx, dz);
    if (t == null || t < 0 || t >= best) continue;
    const y = oy + dy * t;
    if (y <= c.top && y >= (c.bottom ?? 0)) best = t;
  }
  return best;
}
function rayCyl(c, ox, oz, dx, dz) {
  const fx = ox - c.x, fz = oz - c.z, a = dx * dx + dz * dz; if (a < 1e-9) return null;
  const b = 2 * (fx * dx + fz * dz), cc = fx * fx + fz * fz - c.r * c.r, disc = b * b - 4 * a * cc;
  if (disc < 0) return null; return (-b - Math.sqrt(disc)) / (2 * a);
}
function rayBox(c, ox, oz, dx, dz) {
  let t0 = -Infinity, t1 = Infinity;
  for (const [o, d, mn, mx] of [[ox, dx, c.minX, c.maxX], [oz, dz, c.minZ, c.maxZ]]) {
    if (Math.abs(d) < 1e-9) { if (o < mn || o > mx) return null; continue; }
    let a = (mn - o) / d, b = (mx - o) / d; if (a > b) [a, b] = [b, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, b);
  }
  return t0 <= t1 ? t0 : null;
}
