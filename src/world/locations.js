// The run's locations. buildLocation(scene, id, seed) builds one into a THREE.Group and returns everything the game
// needs (collision world, torch / candle spots, spawn, bell spots, lighting palette) plus dispose().
//   1 Monastery Nave   — violet dusk, candlelight, lapis-and-gold frescoes            (loc/monastery.js)
//   2 Drowned Ossuary  — flooded bone crypt, green-cyan witchlight, skull mosaics     (loc/ossuary.js)
//   3 Burning Cathedral — broken roof under a blood moon, embers, charred murals      (loc/cathedral.js)
//   4 Frozen Cloister  — moonlit snowy courtyard, star-map vaults, pale blue lanterns  (loc/cloister.js)
// All are 160 m square (half = 80). Switch: oldLoc.dispose(); lighting.dispose(); then build the next location and
// buildLighting(scene, loc.torchSpots, loc.candleSpots, loc.lightingPalette).
import * as THREE from 'three';
import { makeKit, M } from './loc/kit.js';
import { makeWorld, groundAt } from './collision.js';
import { buildMonastery } from './loc/monastery.js';
import { buildOssuary } from './loc/ossuary.js';
import { buildCathedral } from './loc/cathedral.js';
import { buildCloister } from './loc/cloister.js';

export const LOC_HALF = 80;
export const LOCATIONS = [
  { id: 'monastery', name: 'The Monastery Nave', subtitle: 'Where the first bell was cast' },
  { id: 'ossuary', name: 'The Drowned Ossuary', subtitle: 'Ten thousand skulls keep the count' },
  { id: 'cathedral', name: 'The Burning Cathedral', subtitle: 'The roof gave way to a blood moon' },
  { id: 'cloister', name: 'The Frozen Cloister', subtitle: 'The stars were mapped here, then forgotten' },
];
const BUILDERS = { monastery: buildMonastery, ossuary: buildOssuary, cathedral: buildCathedral, cloister: buildCloister };

export function buildLocation(scene, id = 'monastery', seed = 1337) {
  if (typeof id === 'number') id = LOCATIONS[id % LOCATIONS.length].id;
  const desc = LOCATIONS.find((l) => l.id === id) ?? LOCATIONS[0];
  const H = LOC_HALF, kit = makeKit(scene, seed);
  const r = BUILDERS[desc.id](kit, H, seed);
  // floor candles (y = null): stand them on whatever surface is under them, add wax bodies
  const wax = r.waxMat ?? new THREE.MeshStandardMaterial({ color: 0xe0d2b4, roughness: 0.9, emissive: 0x2a1a08 });
  const body = new THREE.CylinderGeometry(0.07, 0.07, 1, 5);
  for (const c of kit.candleSpots) if (c[1] == null) {
    const h = kit.rng.range(0.2, 0.55), y = kit.surface(c[0], c[2]);
    kit.add(wax, body, M(c[0], y + h / 2, c[2], 0, 1, h, 1)); c[1] = y + h + 0.08;
  }
  body.dispose();
  kit.finish();
  const world = makeWorld(kit.colliders, H);
  // open floor test: nothing taller than the floor within `clear` metres
  const open = (x, z, clear) => groundAt(world, x, z, clear, 0.5) <= 0.01 && ![...world.near(x, z, clear + 1)].some((c) => (c.type === 'cyl' ? Math.hypot(x - c.x, z - c.z) < c.r + clear : x > c.minX - clear && x < c.maxX + clear && z > c.minZ - clear && z < c.maxZ + clear));
  // spawn: the builder's choice, nudged outward in a spiral until it is clear
  const sp = { ...r.spawnPoint };
  for (let k = 0; k < 200 && !open(sp.x, sp.z, 1.5); k++) { const a = k * 2.4, d = 1 + k * 0.25; sp.x = r.spawnPoint.x + Math.cos(a) * d; sp.z = r.spawnPoint.z + Math.sin(a) * d; }
  // bell spots: 8 directions at ~half/2, nudged to open floor
  const bellSpots = [];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
    let best = null;
    for (let t = 0; t < 40 && !best; t++) {
      const rr = H * 0.5 + (t % 5 - 2) * 3, aa = a + (Math.floor(t / 5) - 4) * 0.05, x = Math.cos(aa) * rr, z = Math.sin(aa) * rr;
      if (!open(x, z, 3.5)) continue;
      best = [x, z];
    }
    bellSpots.push(best ?? [Math.cos(a) * H * 0.5, Math.sin(a) * H * 0.5]);
  }
  return {
    id: desc.id, name: desc.name, subtitle: desc.subtitle, group: kit.group, world, colliders: kit.colliders, half: H,
    torchSpots: kit.torchSpots, candleSpots: kit.candleSpots, spawnPoint: sp, bellSpots, lightingPalette: r.lightingPalette,
    runeRing: kit.group.getObjectByName('runeRing') ?? null,
    dispose() { kit.dispose(); wax.dispose(); },
  };
}
