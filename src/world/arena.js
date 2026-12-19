// Backwards-compatible entry: the arena is now the upgraded Monastery Nave from locations.js (160 m square).
// New code should use buildLocation(scene, id, seed) / LOCATIONS from ./locations.js directly.
import { buildLocation, LOC_HALF } from './locations.js';

export const ARENA = { half: LOC_HALF, wallH: 26, wallT: 2 };

export function buildArena(scene, seed = 1337) {
  return buildLocation(scene, 'monastery', seed);
}
