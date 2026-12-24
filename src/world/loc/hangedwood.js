// V. THE HANGED WOOD — the first location under open sky: a dead oak forest on rolling hills, a gallows crowning
// the central knoll inside a ring of standing stones, a roofless chapel where a stone angel weeps, sunken
// graveyards, gibbet cages on the paths and a wall of broken cliffs all round. Amber fog, a swollen harvest moon.
// Relief: every hill is walkable (0.25 m tiers, see terrain.js).
import * as THREE from 'three';
import { M, parts } from './kit.js';
import { pbrMaterial } from '../pbr.js';
import { env, std, skyDome, moon } from './common.js';
import { flames, smoke } from './flames.js';
import { grass, lightPools, shroud } from './dressing.js';
import { hill, cliffs, earthMaterial } from './terrain.js';
import { stamp } from '../glbProps.js';
import * as P from './props.js';

export function buildHangedWood(kit, H) {
  const rng = kit.rng;
  const e = env(kit, { sky: '#3a2414', ground: '#0c0a08', spot: '#ffb060', seed: 21 });
  const mats = {
    floor: earthMaterial(kit, { seed: 9, dirt: [50, 46, 42], litter: [84, 58, 36], grass: [88, 86, 60] }),
    rock: Object.assign(pbrMaterial('wall', { color: 0x6a6258, worldUV: true, breakup: 0.3, normalScale: 1.4 }), { flatShading: true }),
    stone: Object.assign(pbrMaterial('slab', { color: 0x8a8274, worldUV: true, breakup: 0.3 }), { flatShading: true }),
    dark: pbrMaterial('wall', { color: 0x8a7e70, worldUV: true }),
    slab: pbrMaterial('slab', { color: 0x7a7266, worldUV: true, breakup: 0.25 }),
    wood: pbrMaterial('wood', { color: 0x8a7258, worldUV: true }),
    iron: std({ color: 0x2a2622, metalness: 0.8, roughness: 0.5, envMap: e, flatShading: true }),
    gold: std({ color: 0xc8a060, metalness: 1, roughness: 0.35, envMap: e, envMapIntensity: 1.4, emissive: 0x201406 }),
    bronze: std({ color: 0x6a5a40, metalness: 0.9, roughness: 0.45, envMap: e }),
    bone: std({ color: 0xc8bc9c, roughness: 0.85, emissive: 0x0c0a06 }),
    wax: std({ color: 0xe0d0b0, roughness: 0.9, emissive: 0x2a1808 }),
    cloth: std({ color: 0x3a1410, roughness: 0.95 }),
    rope: std({ color: 0x7a6a4a, roughness: 1 }),
    shroud: std({ color: 0xa89878, roughness: 1, flatShading: false }),
  };
  kit.late(mats.floor);
  kit.add(mats.floor, new THREE.PlaneGeometry(2 * H + 30, 2 * H + 30), M(0, 0, 0, 0, 1, 1, 1, -Math.PI / 2));
  cliffs(kit, mats.rock, H, rng);
  const sky = skyDome(kit, { top: '#07040a', horizon: '#4a2a18', moonEl: -1, clouds: 'rgba(70,40,24,0.5)', stars: 700, seed: 44 });
  moon(kit, sky, [0.45, 0.42, -0.6], { color: 0xa85c30, glow: 0xd05a20, size: 8, glowSize: 60 });

  // relief: the gallows knoll in the middle + six hills
  const hs = [hill(kit, mats.floor, 0, 0, 20, 3.0, { seed: 1 })], ground = (x, z) => Math.max(0, ...hs.map((f) => f(x, z)));
  const gallowsY = 3.0;
  const hills = [[-46, -38, 16, 3.5], [44, -44, 14, 2.75], [52, 18, 15, 3.25], [-50, 30, 17, 3.75], [8, 54, 13, 2.5], [-12, -60, 12, 2.25]];
  const tops = hills.map(([x, z, r, h], i) => { hs.push(hill(kit, mats.floor, x, z, r, h, { seed: i * 1.7 + 2 })); return [x, z, h]; });
  // gallows on the knoll: two posts, a cross-beam, three ropes with nooses; ring of standing stones round the foot
  const G = gallowsY;
  const gal = { wood: parts([[new THREE.BoxGeometry(0.5, 6, 0.5), M(-3.2, 3, 0)], [new THREE.BoxGeometry(0.5, 6, 0.5), M(3.2, 3, 0)], [new THREE.BoxGeometry(8, 0.5, 0.55), M(0, 6, 0)],
    [new THREE.BoxGeometry(0.3, 2.2, 0.3), M(-2.4, 4.9, 0, 0, 1, 1, 1, 0, -0.8)], [new THREE.BoxGeometry(0.3, 2.2, 0.3), M(2.4, 4.9, 0, 0, 1, 1, 1, 0, 0.8)], [new THREE.BoxGeometry(7, 1.0, 3), M(0, -0.3, 0)]]),
    rope: parts([-1.8, 0, 1.8].flatMap((x, i) => [[new THREE.CylinderGeometry(0.03, 0.03, 2 + i * 0.3, 4), M(x, 5.75 - (1 + i * 0.15), 0)], [new THREE.TorusGeometry(0.22, 0.035, 4, 10), M(x, 4.55 - i * 0.3, 0, 0, 1, 1.3, 1)]])) };
  kit.place(gal, mats, M(0, G + 0.2, 0)); kit.cyl(-3.2, 0, 0.4, G + 6); kit.cyl(3.2, 0, 0.4, G + 6); kit.box(0, 0, 7, 3, G + 0.2);
  for (const [i, x] of [[0, -1.8], [2, 1.8]]) kit.place(shroud(rng), mats, M(x, G + 0.2 + 4.55 - i * 0.3 - 1.75, 0, rng.range(-0.8, 0.8)));   // the middle noose waits
  for (let k = 0; k < 11; k++) {
    const a = k / 11 * Math.PI * 2 + 0.2, x = Math.cos(a) * 24, z = Math.sin(a) * 24, h = rng.range(3.2, 5.5);
    if (k === 3 || k === 8) { kit.add(mats.stone, new THREE.BoxGeometry(1.6, 1.2, 0.9), M(x, 0.5, z, a, 1, 1, 1, rng.range(-0.3, 0.3), 1.2)); kit.box(x, z, 1.6, 1.6, 1.0); continue; }   // fallen ones
    kit.add(mats.stone, new THREE.BoxGeometry(1.5, h, 0.9), M(x, h / 2 - 0.2, z, a + Math.PI / 2, 1, 1, 1, rng.range(-0.06, 0.06), rng.range(-0.06, 0.06)));
    kit.cyl(x, z, 0.9, h);
    if (k % 3 === 0) kit.candleSpots.push([x + Math.cos(a) * -1.2, null, z + Math.sin(a) * -1.2]);
  }
  // the roofless chapel (north-east): broken walls on a raised floor, an altar and the weeping angel
  const CX = 30, CZ = -14, CW = 14, CD = 20;
  kit.add(mats.slab, new THREE.BoxGeometry(CW + 2, 0.5, CD + 2), M(CX, 0.25, CZ)); kit.box(CX, CZ, CW + 2, CD + 2, 0.5);
  const wallSeg = (x, z, w, d, h) => { kit.add(mats.dark, new THREE.BoxGeometry(w, h, d), M(x, 0.5 + h / 2, z)); kit.box(x, z, w, d, 0.5 + h); };
  for (let i = 0; i < 5; i++) { const z = CZ - CD / 2 + 2 + i * 4, h = [6.5, 4, 7.5, 2.2, 5][i]; wallSeg(CX - CW / 2, z, 0.9, 3.4, h); wallSeg(CX + CW / 2, z, 0.9, 3.4, [3, 6.8, 1.6, 5.5, 7][i]); }
  wallSeg(CX - 4.5, CZ - CD / 2, 5, 0.9, 8); wallSeg(CX + 4.5, CZ - CD / 2, 5, 0.9, 6.2);   // apse wall with the gap of a lost window
  for (const s of [-1, 1]) kit.add(mats.dark, new THREE.BoxGeometry(1, 1, 1), M(CX + s * 2, 9.0 - (s > 0 ? 1.8 : 0), CZ - CD / 2, 0, 1, 1, 1, 0, s * 0.5));
  const alt = P.altar(3.6); kit.place(alt, mats, M(CX, 0.5, CZ - CD / 2 + 3.2)); kit.box(CX, CZ - CD / 2 + 3.2, 3.8, 1.6, 1.6);
  for (let k = 0; k < 9; k++) kit.candleSpots.push([CX - 1.6 + k * 0.4, 1.68, CZ - CD / 2 + 3.2 + rng.range(-0.4, 0.4)]);
  const pews = P.pew(3.6, true);
  for (let r = 0; r < 4; r++) for (const s of [-1, 1]) if (rng.next() < 0.75) { const x = CX + s * 3, z = CZ - 2 + r * 2.6; kit.place(pews, mats, M(x, 0.5, z, rng.range(-0.25, 0.25))); kit.box(x, z, 3.6, 0.8, 1.4); }
  const angelAt = [[CX, CZ - CD / 2 + 6.5, 0], [-20, 44, 2.4], [62, -6, -1.6]];
  if (!stamp(kit, 'angel', angelAt.map(([x, z, yaw], i) => M(x, i ? 1.1 : 0.5, z, yaw, 1.05)), { tint: 0xb8b0a0, rough: 0.75 })) {
    const a = P.statue('angel'); for (const [x, z, yaw] of angelAt) kit.place(a, mats, M(x, 0.5, z, yaw));
  }
  for (const [x, z] of angelAt.slice(1)) { kit.add(mats.stone, new THREE.BoxGeometry(2.2, 1.1, 2.2), M(x, 0.55, z)); kit.box(x, z, 2.2, 2.2, 1.1); }
  for (const [x, z] of angelAt) { kit.cyl(x, z, 0.9, 5.6); kit.occupy(x, z, 3); }
  kit.occupy(CX, CZ, 13);

  // sunken graveyards between the hills (rows of tilted stones, iron railings)
  const graves = [P.grave(0), P.grave(1), P.grave(2, 0.8)];
  for (const [gx, gz, yaw] of [[-26, -10, 0.3], [22, 34, -0.4], [-30, 58, 0], [62, -30, 1.2]]) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    for (let r = 0; r < 3; r++) for (let q = 0; q < 5; q++) {
      if (rng.next() < 0.15) continue;
      const lx = (q - 2) * 3.2 + rng.range(-0.4, 0.4), lz = (r - 1) * 4, x = gx + lx * c + lz * s, z = gz - lx * s + lz * c, k = rng.int(0, 2);
      kit.place(graves[k], mats, M(x, 0, z, yaw + rng.range(-0.25, 0.25), 1, 1, 1, rng.range(-0.12, 0.12), rng.range(-0.14, 0.14)));
      kit.cyl(x, z, k === 2 ? 0.7 : 0.55, k === 2 ? 3.2 : k === 1 ? 2.0 : 1.4);
      if (rng.next() < 0.25) kit.candleSpots.push([x + 0.6, null, z + 0.5]);
    }
    kit.occupy(gx, gz, 10);
  }
  // the oaks: scanned dead oaks where loaded, procedural ones otherwise; trunks collide
  const oaks = [[], []];
  for (let t = 0; t < 600 && oaks[0].length + oaks[1].length < 34; t++) {
    const x = rng.range(-H + 6, H - 6), z = rng.range(-H + 6, H - 6);
    if (Math.hypot(x, z) < 26 || !kit.free(x, z, 5)) continue;
    const big = rng.next() < 0.55, s = rng.range(0.8, 1.15);
    oaks[big ? 0 : 1].push(M(x, ground(x, z) - 0.15 - (big ? 1.15 * s : 0), z, rng.next() * 6.28, s));
    kit.cyl(x, z, 1.2 * s, ground(x, z) + 9); kit.occupy(x, z, 5);
  }
  const tint = { tint: 0x9a8a78, emissive: [0x1a120a, 0.35] };
  if (!stamp(kit, 'oakBare', oaks[0], tint) || !stamp(kit, 'oakBent', oaks[1], tint)) {
    const tr = [P.deadTree(rng, 11), P.deadTree(rng, 9)];
    oaks.forEach((list, i) => list.forEach((m) => kit.place(tr[i], mats, m)));
  }
  // gibbets on the paths: post + arm + hanging cage with its dead
  const cage = P.cage(1.9, 0.6, true, 1.2, true);
  for (const [x, z, yaw] of [[-14, 30, 0.4], [16, -30, 2.2], [36, 8, 1.2], [-38, -6, -0.6], [4, -40, 0.9], [-6, 70, 0]]) {
    kit.add(mats.wood, new THREE.BoxGeometry(0.4, 7, 0.4), M(x, 3.5, z, yaw)); kit.add(mats.wood, new THREE.BoxGeometry(2.6, 0.3, 0.3), M(x + Math.cos(yaw) * 1.1, 6.8, z - Math.sin(yaw) * 1.1, yaw));
    kit.place(cage, mats, M(x + Math.cos(yaw) * 2.1, 3.4, z - Math.sin(yaw) * 2.1, yaw * 3)); kit.cyl(x, z, 0.35, 7); kit.occupy(x, z, 3.5);
  }
  // more of the dead, hung from beams lashed between posts along the paths
  for (const [x, z, yaw, n] of [[-20, 22, 0.5, 3], [10, 28, -0.7, 2], [-28, -28, 1.3, 3], [28, -44, 0.2, 2], [46, 40, 2.1, 3], [-56, 6, 1.7, 2]]) {
    if (!kit.free(x, z, 2.5)) continue;
    const c = Math.cos(yaw), q = Math.sin(yaw), W = n * 1.5 + 1.2, y = ground(x, z);
    for (const e2 of [-1, 1]) { const px = x + c * W / 2 * e2, pz = z - q * W / 2 * e2; kit.add(mats.wood, new THREE.CylinderGeometry(0.13, 0.19, 5.4, 7), M(px, y + 2.6, pz, yaw, 1, 1, 1, 0, e2 * 0.05)); kit.cyl(px, pz, 0.3, y + 5); }
    kit.add(mats.wood, new THREE.CylinderGeometry(0.12, 0.12, W + 1.2, 7), M(x, y + 5.0, z, yaw, 1, 1, 1, 0, Math.PI / 2));
    for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 1.5, L = rng.range(0.7, 1.5), hx = x + c * o, hz = z - q * o; kit.place(shroud(rng), mats, M(hx, y + 5 - L - 1.65, hz, yaw + rng.range(-1, 1))); kit.add(mats.rope, new THREE.CylinderGeometry(0.022, 0.022, L, 4), M(hx, y + 5 - L / 2, hz)); }
    kit.occupy(x, z, 3.5);
  }
  const fires = [], smokes = [], pools = [];
  // pyres: fires in stone rings (light the dark between the trees)
  for (const [x, z] of [[-10, -24], [26, 20], [-40, 12], [40, -28], [-6, 40], [60, 46], [-60, -58], [20, -62], [-64, 0], [66, -60]]) {
    if (!kit.free(x, z, 2)) continue;
    const ring = new THREE.TorusGeometry(1.0, 0.3, 4, 9); kit.add(mats.stone, ring, M(x, 0.15, z, 0, 1, 1, 1, Math.PI / 2)); ring.dispose();
    
    for (let k = 0; k < 5; k++) kit.add(mats.wood, new THREE.CylinderGeometry(0.09, 0.12, 1.7, 6), M(x, 0.45, z, k * 1.26, 1, 1, 1, 0.95));
    fires.push([x, 0.15, z, 1.9, 2.9], [x + 0.35, 0.15, z - 0.2, 1.2, 1.9], [x - 0.3, 0.15, z + 0.25, 1.1, 1.7]); smokes.push([x, 2.2, z, 3.4, 8]); pools.push([x, 0.06, z, 15]);
    kit.cyl(x, z, 1.2, 0.5);
    kit.torchSpots.push({ x, z, y: 1.3, nx: 0, nz: 0, big: true }); kit.occupy(x, z, 3);
  }
  // scattered boulders (cover) and bone piles
  const rock = new THREE.DodecahedronGeometry(1, 0);
  let nb = 0; for (let t = 0; t < 400 && nb < 26; t++) {
    const x = rng.range(-H + 8, H - 8), z = rng.range(-H + 8, H - 8); if (Math.hypot(x, z) < 26 || !kit.free(x, z, 2.5)) continue;
    const s = rng.range(0.8, 1.9); const gy = ground(x, z); kit.add(mats.rock, rock, M(x, gy + s * 0.4, z, rng.next() * 6, s * 1.3, s, s * 1.1)); kit.cyl(x, z, s * 1.05, gy + s * 1.3); kit.occupy(x, z, s + 1.5); nb++;
  }
  rock.dispose();
  const pile = P.bonePile(rng, 1.3, 30);
  for (let k = 0; k < 8; k++) { const sp = [rng.range(-60, 60), rng.range(-60, 60)]; if (!kit.free(sp[0], sp[1], 2)) continue; kit.place(pile, mats, M(sp[0], ground(sp[0], sp[1]), sp[1], rng.next() * 6)); kit.occupy(sp[0], sp[1], 2); }
  // dead grass, thicker toward the cliffs and the graves; none on the chapel floor or in the fires
  const clumps = Array.from({ length: 460 }, () => [rng.range(-H + 3, H - 3), rng.range(-H + 3, H - 3), rng.range(1.2, 3.4), rng.range(0.38, 0.8)]);
  grass(kit, 460 * 26, (i) => {
    const [cx, cz, r, big] = clumps[Math.floor(i / 26)], a = rng.next() * 6.28, d = r * Math.sqrt(rng.next()), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
    if (Math.max(Math.abs(x), Math.abs(z)) > H - 1 || Math.abs(x - CX) < CW / 2 + 1.4 && Math.abs(z - CZ) < CD / 2 + 1.4 || Math.abs(x) < 4.5 && Math.abs(z) < 2.5) return null;
    if (pools.some(([q, , w]) => Math.hypot(q - x, w - z) < 2)) return null;
    return [x, ground(x, z) - 0.05, z, big * (1.15 - 0.6 * d / r) * rng.range(0.75, 1.15)];
  }, { root: 0x241a10, tip: 0xc09a5c });
  // mist lying in the hollows
  const mist = []; for (let k = 0; k < 26; k++) { const x = rng.range(-70, 70), z = rng.range(-70, 70); if (ground(x, z) < 0.6) mist.push([x, -0.6, z, rng.range(20, 32), rng.range(3.5, 5.5)]); }
  smoke(kit, mist, { a: 0x6a5038, b: 0x4a3a30, opacity: 0.14 });
  smoke(kit, smokes, { a: 0x5a3018, b: 0x1a1210, opacity: 0.42 }); flames(kit, fires); lightPools(kit, pools, 0xff7a24, 0.75);
  // candles on the hill tops (a vigil kept by no one)
  for (const [x, z, h] of tops) for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28; kit.candleSpots.push([x + Math.cos(a) * 1.2, h + 0.1, z + Math.sin(a) * 1.2]); }
  return {
    spawnPoint: { x: -6, y: 0, z: 34 }, waxMat: mats.wax,
    lightingPalette: {
      background: 0x0e0806, fog: { color: 0x3a281c, density: 0.0125 }, hemi: { sky: 0xb88a6a, ground: 0x4a3222, intensity: 2.3 },
      key: { color: 0xffb478, intensity: 2.6, pos: [40, 34, -50] }, fill: { color: 0x7a7088, intensity: 1.0, pos: [-30, 15, 30] },
      torch: { color: 0xff8a30, flame: 0xffb060, halo: 0xff8a30, intensity: 48, range: 22 }, candle: 0xffa048,
      particles: { kind: 'embers', color: 0xffa050, count: 420, size: 0.07 }, exposure: 1.55,
    },
  };
}
