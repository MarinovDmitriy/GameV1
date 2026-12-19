// III. THE BURNING CATHEDRAL — a towering nave whose vault has caved in under a blood moon: charred brick, soot,
// glowing ember cracks in the checkered floor, burning debris, a fallen great bell, the organ wall, scaffolds,
// broken piers, angels and gargoyles, drifting embers.
import * as THREE from 'three';
import { M } from './kit.js';
import { pbrMaterial } from '../pbr.js';
import { perimeter, vault, pier, platform, BAY } from './shell.js';
import { artMaterials, env, std, shaftMat, fireMat, addFire, skyDome, moon } from './common.js';
import { glassTex, roseTex, bannerTex } from './art.js';
import { autoTickMats } from './monastery.js';
import * as P from './props.js';

export function buildCathedral(kit, H) {
  const WH = 34, rng = kit.rng;
  const e = env(kit, { sky: '#3a0c08', ground: '#0c0604', spot: '#ff7030', seed: 7 });
  const art = artMaterials(kit, 'cathedral', { env: e, frescoGlow: 0.5, frescoTint: 0xe0b8a0, reliefTint: 0xe8d0c8, seed: 13 });
  const soot = { type: 'soot', amount: 1 };
  const mats = {
    floor: pbrMaterial('marb', { color: 0xb0a4a8, worldUV: true, breakup: 0.3, overlay: { type: 'soot', amount: 0.75 } }),
    wall: pbrMaterial('brick', { color: 0xa89088, worldUV: true, breakup: 0.25, normalScale: 1.3, overlay: { type: 'soot', amount: 0.8 } }),
    pier: pbrMaterial('slab', { color: 0x9a8a84, worldUV: true, normalScale: 1.2, overlay: { type: 'soot', amount: 0.7 } }),
    dark: pbrMaterial('slab', { color: 0x6a5c58, worldUV: true, overlay: { type: 'soot', amount: 0.6 } }),
    slab: pbrMaterial('slab', { color: 0x8a7a74, worldUV: true, breakup: 0.2, overlay: { type: 'soot', amount: 0.6 } }),
    rib: new THREE.MeshLambertMaterial({ color: 0x8a7068, emissive: 0x2a120c }),   // ribs are thin and high: no PBR needed
    wood: pbrMaterial('wood', { color: 0x5a4438, worldUV: true, normalScale: 1.4, overlay: { type: 'soot', amount: 0.9 } }),
    iron: std({ color: 0x2a2220, metalness: 0.8, roughness: 0.5, envMap: e, flatShading: true }),
    gold: std({ color: 0xd89a40, metalness: 1, roughness: 0.3, envMap: e, envMapIntensity: 1.6, emissive: 0x401808 }),
    bronze: std({ color: 0x7a5a32, metalness: 0.95, roughness: 0.38, envMap: e, envMapIntensity: 1.4, emissive: 0x140804 }),
    stone: Object.assign(pbrMaterial('slab', { color: 0x9a8c88, worldUV: true, overlay: { type: 'soot', amount: 0.5 } }), { flatShading: true }),
    bone: std({ color: 0xb8a888, roughness: 0.85 }),
    wax: std({ color: 0xd8c4a4, roughness: 0.9, emissive: 0x2a1408 }),
    cloth: std({ color: 0x5a1010, roughness: 0.95 }),
    relief: art.relief, frieze: art.frieze,
    glass: new THREE.MeshBasicMaterial({ map: kit.tex(glassTex(['#a01808', '#d04010', '#6a0a14', '#e08a20', '#3a0a2a', '#8a2a10'], 61, true)), color: 0xe0b0a0, fog: false }),
    rose: new THREE.MeshBasicMaterial({ map: kit.tex(roseTex(['#b01808', '#e06a10', '#5a0a1a', '#d8a030', '#7a1408'])), color: 0xe8c0b0, fog: false }),
    shaft: shaftMat(kit, 0xff5a3a, 0.13),
    fire: fireMat(0xff6a14, 0.9),
    glint: new THREE.MeshBasicMaterial({ map: null, color: 0xff9a50, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
  };
  mats.glint.map = mats.glass.map;
  kit.late(mats.floor, mats.wall, mats.relief, mats.frieze, art.fresco);
  kit.add(mats.floor, new THREE.PlaneGeometry(2 * H, 2 * H), M(0, 0, 0, 0, 1, 1, 1, -Math.PI / 2));
  perimeter(kit, mats, { H, WH, windows: true, rose: true, roseY: 25, winY: 12, panelY: 2.0, panelH: 14, panelW: 7, friezeY: WH - 4, friezeH: 3 });
  // collapsed roof: a jagged hole over the east half of the nave, open to the blood moon
  const hx = 22, hz = -6, hole = (i, j) => { const cx = -H + (i + 0.5) * BAY, cz = -H + (j + 0.5) * BAY; return Math.hypot(cx - hx, cz - hz) < 30 + 8 * Math.sin(i * 2.3 + j * 1.7); };
  vault(kit, { H, WH, rise: 8, mat: art.fresco, ribMat: mats.rib, bossMat: mats.gold, rng, skip: hole });
  const sky = skyDome(kit, { top: '#160306', horizon: '#4a0c08', moonEl: -1, clouds: 'rgba(90,16,10,0.55)', stars: 500, seed: 6 });
  moon(kit, sky, [0.35, 0.85, -0.3], { color: 0xff4a2a, glow: 0xff3010, size: 12, glowSize: 90 });
  // moonlight shafts through the hole
  const sg = new THREE.PlaneGeometry(1, 1);
  for (let k = 0; k < 7; k++) { const x = hx + rng.range(-16, 16), z = hz + rng.range(-16, 16), yaw = rng.next() * 3; kit.add(mats.shaft, sg, M(x - 3, 17, z + 2, yaw, rng.range(5, 9), 36, 1, 0, 0.18)); }
  // nave piers: those under the hole are broken stumps with rubble
  for (const sx of [-1, 1]) for (const z of [-64, -48, -32, -16, 0, 16, 32, 48, 64]) {
    const x = sx * 24, under = Math.hypot(x - hx, z - hz) < 30;
    pier(kit, mats, x, z, 1.7, WH, under ? { broken: rng.range(3, 11) } : {});
  }
  // fallen great bell + shards, the bell's charred frame beams around it
  const bellG = P.bell(2.2); kit.place(bellG, mats, M(-6, 2.0, 14, 0.6, 1, 1, 1, 1.15, 0.2)); kit.cyl(-6, 14, 3.4, 4.2); kit.occupy(-6, 14, 7);
  const shard = P.bellShard(1.4); for (let k = 0; k < 7; k++) { const a = rng.range(0, 6.28), r = rng.range(5, 8); kit.place(shard, mats, M(-6 + Math.cos(a) * r, 0, 14 + Math.sin(a) * r, rng.next() * 6)); }
  const bm = P.beam(14, 0.9);
  for (const [x, z, yaw, tilt] of [[4, 22, 0.4, 0.12], [-14, 6, 1.9, 0.08], [26, -2, 2.6, 0.15], [14, -20, 0.9, 0.1], [36, 10, 2.2, 0.12]]) {
    kit.place(bm, mats, M(x, 0.9 + Math.sin(tilt) * 4, z, yaw, 1, 1, 1, 0, tilt));
    for (let s = -2; s <= 2; s++) { const px = x + Math.cos(yaw) * s * 3, pz = z - Math.sin(yaw) * s * 3; kit.cyl(px, pz, 0.7, 1.0 + Math.sin(tilt) * (4 + s * 3)); }
    kit.occupy(x, z, 7);
  }
  // burning debris heaps (big torches with fire)
  const rub = new THREE.DodecahedronGeometry(1, 0), stick = new THREE.BoxGeometry(1, 0.25, 0.25);
  const heap = (x, z, s = 1) => {
    for (let k = 0; k < 10; k++) { const a = rng.range(0, 6.28), r = rng.range(0, 2.2) * s, q = rng.range(0.3, 0.8) * s; kit.add(mats.dark, rub, M(x + Math.cos(a) * r, q * 0.4, z + Math.sin(a) * r, rng.next() * 3, q, q * 0.7, q, rng.next(), rng.next())); }
    for (let k = 0; k < 6; k++) kit.add(mats.wood, stick, M(x + rng.range(-1.5, 1.5) * s, 0.5, z + rng.range(-1.5, 1.5) * s, rng.next() * 6, rng.range(2, 3.5) * s, 1, 1, 0, rng.range(-0.4, 0.4)));
    addFire(kit, mats.fire, rng, x, 0.6, z, 1.5 * s); kit.cyl(x, z, 2.0 * s, 1.2); kit.occupy(x, z, 4 * s);
    kit.torchSpots.push({ x, z, y: 2.4, nx: 0, nz: 0, big: true });
  };
  for (const [x, z] of [[18, -10], [34, -24], [8, 4], [40, 6], [-40, 40], [-50, -30], [52, 52], [-12, -40], [30, 30]]) heap(x, z, rng.range(0.8, 1.2));
  // choir platform at the north end: altar, candelabra, organ against the wall above the rose window line
  platform(kit, mats.slab, 0, -66, 34, 10, 1.5, ['z+']);
  const alt = P.altar(5); kit.place(alt, mats, M(0, 1.5, -66)); kit.box(0, -66, 5.6, 2.2, 2.9);
  for (const [x, y, z] of alt.tips) kit.candleSpots.push([x, 1.5 + y, -66 + z]);
  const org = P.organ(20, 15); kit.place(org, mats, M(0, 1.5, -77.5)); kit.box(0, -77.8, 21, 2.4, 4.3);
  const cdl = P.candelabrum(2.4);
  for (const x of [-13, -7, 7, 13]) { kit.place(cdl, mats, M(x, 1.5, -63)); kit.cyl(x, -63, 0.35, 4); for (const [a, b, c] of cdl.tips) kit.candleSpots.push([x + a, 1.5 + b, -63 + c]); }
  // scaffolds (jump on via a crate) along the aisles
  const sc = P.scaffold(7, 4, 3.2), crate = P.reliquary();
  for (const [x, z, yaw] of [[-50, 10, 0], [50, -40, 0], [-50, -56, 0], [50, 40, Math.PI / 2]]) {
    kit.place(sc, mats, M(x, 0, z, yaw)); const w = yaw ? 4 : 7, d = yaw ? 7 : 4; kit.box(x, z, w, d, 3.36, 2.9);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.cyl(x + sx * (w / 2 - 0.15), z + sz * (d / 2 - 0.15), 0.2, 3.2);
    const cx = x + (yaw ? 0 : 5), cz = z + (yaw ? 5 : 0); kit.place(crate, mats, M(cx, 0, cz, 0.3, 1.3, 1.6, 1.3)); kit.box(cx, cz, 1.7, 1.2, 1.6);
    kit.occupy(x, z, 6);
  }
  // charred pews, some toppled
  const pew = P.pew(6), pewB = P.pew(4, true);
  for (const sx of [-1, 1]) for (const z0 of [26, 44]) {
    const x = sx * 11; for (let r = 0; r < 6; r++) { const br = rng.next() < 0.3; kit.place(br ? pewB : pew, mats, M(x + rng.range(-0.4, 0.4), 0, z0 + r * 1.4, rng.range(-0.12, 0.12), 1, 1, 1, 0, br ? rng.range(-0.3, 0.3) : 0)); }
    kit.box(x, z0 + 3.5, 6.6, 8.4, 1.05); kit.occupy(x, z0 + 3.5, 5);
  }
  // angels on plinths + gargoyles on the cornice
  const ang = P.statue('angel', 1.2);
  for (const [x, z, yaw] of [[-24, -56, 0], [24, -56, 0], [-60, 0, Math.PI / 2], [60, 64, -Math.PI / 2]]) { kit.place(ang, mats, M(x + (x === 24 || x === -24 ? 0 : 0), 0, z + (Math.abs(x) === 24 ? 6 : 0), yaw)); kit.cyl(x, z + (Math.abs(x) === 24 ? 6 : 0), 1.15, 5.2); }
  const garg = P.gargoyle();
  for (let k = -H + 24; k < H; k += 32) for (const [x, z, yaw] of [[k, -H + 1.2, 0], [k, H - 1.2, Math.PI], [-H + 1.2, k, Math.PI / 2], [H - 1.2, k, -Math.PI / 2]]) kit.place(garg, mats, M(x, WH - 0.75, z, yaw, 1.4));
  // shattered stained glass on the floor under the windows (additive glints)
  const sh = P.shards(rng, 16, 2.2);
  for (let k = 0; k < 14; k++) { const s = rng.int(0, 3), t = rng.range(-60, 60), d = rng.range(6, 12); const [x, z] = [[t, -H + d], [t, H - d], [-H + d, t], [H - d, t]][s]; kit.place({ glint: sh.glass }, mats, M(x, 0, z, rng.next() * 6)); }
  // rubble field around the impact zone
  for (let k = 0; k < 60; k++) { const a = rng.range(0, 6.28), r = rng.range(4, 26), x = hx + Math.cos(a) * r, z = hz + Math.sin(a) * r, q = rng.range(0.2, 0.7); kit.add(mats.dark, rub, M(x, q * 0.3, z, rng.next() * 3, q, q * 0.6, q, rng.next(), rng.next())); }
  rub.dispose(); stick.dispose(); sg.dispose();
  // scorched banners
  const ban = new THREE.MeshStandardMaterial({ map: kit.tex(bannerTex(['#3a0806', '#120302'], '#b0601a', 93, 'bell')), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1 });
  const bg = new THREE.PlaneGeometry(3.2, 11);
  for (const [x, z, yaw] of [[-H + 0.9, -24, Math.PI / 2], [-H + 0.9, 56, Math.PI / 2], [H - 0.9, 56, -Math.PI / 2], [-40, H - 0.9, Math.PI], [40, H - 0.9, Math.PI]]) kit.add(ban, bg, M(x, 20, z, yaw));
  autoTickMats(kit, mats.fire);
  return {
    spawnPoint: { x: 0, y: 0, z: 62 }, waxMat: mats.wax,
    lightingPalette: {
      background: 0x140405, fog: { color: 0x200a0a, density: 0.0095 }, hemi: { sky: 0xa88880, ground: 0x2a1810, intensity: 2.0 },
      key: { color: 0xff5a3a, intensity: 1.0, pos: [30, 70, -25] }, fill: { color: 0xff8a40, intensity: 0.45, pos: [-30, 8, 30] },
      torch: { color: 0xff7a2a, flame: 0xffa040, halo: 0xff7020, intensity: 46, range: 22 }, candle: 0xffa048,
      particles: { kind: 'embers', color: 0xff8a3a, count: 700, size: 0.08 }, exposure: 1,
    },
  };
}
