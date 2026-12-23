// The run's locations. buildLocation(scene, id, seed) builds one into a THREE.Group and returns everything the game
// needs (collision world, torch / candle spots, spawn, bell spots, lighting palette) plus dispose().
//   1 Monastery Nave   — violet dusk, candlelight, lapis-and-gold frescoes            (loc/monastery.js)
//   2 Drowned Ossuary  — flooded bone crypt, green-cyan witchlight, skull mosaics     (loc/ossuary.js)
//   3 Burning Cathedral — broken roof under a blood moon, embers, charred murals      (loc/cathedral.js)
//   4 Frozen Cloister  — moonlit snowy courtyard, star-map vaults, pale blue lanterns  (loc/cloister.js)
//   5 Hanged Wood      — open sky, dead oaks on walkable hills, gallows knoll, roofless chapel (loc/hangedwood.js)
//   6 Bell Foundry     — soot-black casting hall, molten runnels, the last bell over its mould (loc/foundry.js)
//   7 Inquisitor's Hall — black tribunal under chains, crimson banners, a giant throne on a stepped dais (loc/throne.js)
//   8 Violet Coven     — black-and-gold temple of a cult under an eclipse, horned colossus, a bare floor for eight bosses (loc/coven.js)
// All are 160 m square (half = 80). Switch: oldLoc.dispose(); lighting.dispose(); then build the next location and
// buildLighting(scene, loc.torchSpots, loc.candleSpots, loc.lightingPalette).
import * as THREE from 'three';
import { makeKit, M } from './loc/kit.js';
import { makeWorld, groundAt } from './collision.js';
import { buildMonastery } from './loc/monastery.js';
import { buildOssuary } from './loc/ossuary.js';
import { buildCathedral } from './loc/cathedral.js';
import { buildCloister } from './loc/cloister.js';
import { buildHangedWood } from './loc/hangedwood.js';
import { buildFoundry } from './loc/foundry.js';
import { buildThrone } from './loc/throne.js';
import { buildCoven } from './loc/coven.js';

export const LOC_HALF = 80;
// portal: colour of the gate that leads here
export const LOCATIONS = [
  { id: 'monastery', portal: 0xd9a2ff, name: 'The Monastery Nave', subtitle: 'Where the first bell was cast',
    mask: 'Welcome to my game. The rule is simple: the bell rings, you bleed.',
    story: ['The brothers rang for the dead, and the dead began to answer.', 'One bell rang back. They kept it, and kept ringing it, until there was no one left to pull the rope.'] },
  { id: 'ossuary', portal: 0x50ffb8, name: 'The Drowned Ossuary', subtitle: 'Ten thousand skulls keep the count',
    mask: 'These are the ones who played before you. I kept every head.',
    story: ['When the graves were full, the monks stacked the bones beneath the nave and let the river in.', 'Every skull was given a number. The water has been counting them ever since. It has reached yours.'] },
  { id: 'cathedral', portal: 0xff5a3a, name: 'The Burning Cathedral', subtitle: 'The roof gave way to a blood moon',
    mask: 'He tried to burn my bell. I made him watch it ring.',
    story: ['The bishop set his own cathedral alight to silence the bell in the tower.', 'It has burned for a hundred years, and the bell has not stopped ringing once.'] },
  { id: 'cloister', portal: 0x9fd8ff, name: 'The Frozen Cloister', subtitle: 'The stars were mapped here, then forgotten',
    mask: 'They read in the stars that I was coming. I let them freeze looking up.',
    story: ['The astronomer-monks charted the night to learn when the bell would wake.', 'They found the hour. Then the cold came down from their star map and found them.'] },
  { id: 'hangedwood', portal: 0xffa050, name: 'The Hanged Wood', subtitle: 'Every oak remembers a name',
    mask: 'They refused to ring for me. I found another use for them.',
    story: ['Here the village hanged those who would not ring.', 'The ropes still sway when there is no wind. The angel in the chapel has been weeping since the first one.'] },
  { id: 'foundry', portal: 0xff7a20, name: 'The Bell Foundry', subtitle: 'Bronze, and what was poured into it',
    mask: 'I needed a louder bell. They were kind enough to jump in.',
    story: ['Every bell in the land was cast here, in bronze and in blood.', 'For the last one the founders ran short of metal, and gave themselves to the mould. It is still cooling.'] },
  { id: 'throne', portal: 0xff2a3c, name: "The Inquisitor's Hall", subtitle: 'The verdict was written before you came',
    mask: 'He sat in judgement over me. Look who keeps his chair warm.',
    story: ['The Inquisitor tried the bell for heresy, and it answered every question in his own voice.', 'He passed sentence on the hall instead. The jury never rose, and the throne has been waiting for you to plead.'] },
  { id: 'coven', portal: 0xa040ff, name: 'The Violet Coven', subtitle: 'They dressed for the end of the world',
    mask: 'My guests are seated. You are not a guest, darling. You are the last course.',
    story: ['They never feared the last bell. They tailored robes for it, gilded the horns of their idol and rehearsed the hymns.', 'Four times it will ring beneath the eclipse, and each time more will answer. You are the only guest without an invitation.'] },
];
const BUILDERS = { monastery: buildMonastery, ossuary: buildOssuary, cathedral: buildCathedral, cloister: buildCloister, hangedwood: buildHangedWood, foundry: buildFoundry, throne: buildThrone, coven: buildCoven };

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
    id: desc.id, name: desc.name, subtitle: desc.subtitle, story: desc.story, mask: desc.mask, group: kit.group, world, colliders: kit.colliders, half: H,
    torchSpots: kit.torchSpots, candleSpots: kit.candleSpots, spawnPoint: sp, bellSpots, lightingPalette: r.lightingPalette,
    runeRing: kit.group.getObjectByName('runeRing') ?? null,
    dispose() { kit.dispose(); wax.dispose(); },
  };
}
