// II. THE DROWNED OSSUARY — a low flooded bone crypt: skull-banded piers, green-cyan witchlight, black water pools,
// bone mosaics on the vault, coffins, cages, bone piles, skull pyramids, a raised tomb island in the middle.
import * as THREE from 'three';
import { M } from './kit.js';
import { pbrMaterial } from '../pbr.js';
import { perimeter, vault, platform } from './shell.js';
import { artMaterials, env, std, fireMat, addFire, water } from './common.js';
import { bannerTex, runeTex } from './art.js';
import { autoTickMats } from './monastery.js';
import * as P from './props.js';

export function buildOssuary(kit, H) {
  const WH = 16, rng = kit.rng;
  const e = env(kit, { sky: '#0c2422', ground: '#050a08', spot: '#60ffc0', seed: 4 });
  const art = artMaterials(kit, 'ossuary', { env: e, frescoGlow: 0.42, frescoTint: 0xb8d8cc, reliefTint: 0xd8e0d0, seed: 8 });
  const mats = {
    floor: pbrMaterial('moss', { color: 0x6a7a70, worldUV: true, breakup: 0.3, normalScale: 1.2, overlay: { type: 'wet', amount: 1 } }),
    wall: pbrMaterial('slate', { color: 0x7a8c88, worldUV: true, breakup: 0.25, overlay: { type: 'wet', amount: 1 } }),
    pier: pbrMaterial('slate', { color: 0x8a9a94, worldUV: true }),
    dark: pbrMaterial('wall', { color: 0x6a7a74, worldUV: true, normalScale: 1.2, overlay: { type: 'wet', amount: 0.8 } }),
    slab: pbrMaterial('slab', { color: 0x7a8682, worldUV: true, breakup: 0.2, overlay: { type: 'wet', amount: 0.7 } }),
    rib: new THREE.MeshLambertMaterial({ color: 0x9a9078, emissive: 0x0a1410 }),   // ribs are thin and high: no PBR needed
    wood: pbrMaterial('wood', { color: 0x6a5a48, worldUV: true }),
    iron: std({ color: 0x22302c, metalness: 0.8, roughness: 0.5, envMap: e, flatShading: true }),
    gold: std({ color: 0x5aa088, metalness: 1, roughness: 0.35, envMap: e, envMapIntensity: 1.5, emissive: 0x0a2a20 }),   // verdigris bronze
    bronze: std({ color: 0x4a6a58, metalness: 0.9, roughness: 0.45, envMap: e }),
    stone: Object.assign(pbrMaterial('slab', { color: 0x8a9690, worldUV: true }), { flatShading: true }),
    bone: std({ color: 0xc9bd98, roughness: 0.8, emissive: 0x0c120c }),
    wax: std({ color: 0xc8d8c0, roughness: 0.9, emissive: 0x0a2a1a }),
    cloth: std({ color: 0x1e3a30, roughness: 0.95 }),
    relief: art.relief, frieze: art.frieze,
    fire: fireMat(0x40ffb0, 0.8),
  };
  kit.late(mats.floor, mats.wall, mats.relief, mats.frieze, art.fresco);
  kit.add(mats.floor, new THREE.PlaneGeometry(2 * H, 2 * H), M(0, 0, 0, 0, 1, 1, 1, -Math.PI / 2));
  perimeter(kit, mats, { H, WH, windows: false, panelY: 1.6, panelH: 11.0, panelW: 5.5, friezeY: WH - 2.4, friezeH: 2.2, torchY: 3.8 });
  vault(kit, { H, WH, rise: 3.5, mat: art.fresco, ribMat: mats.rib, bossMat: mats.bone, rng });
  const pool = water(kit, H, { color: 0x06201c, env: e, cover: 0.42, emissive: 0x021a14 });

  // skull-banded piers: cylinders wrapped in the bone frieze (UV in frieze tiles: 2.2 m bands)
  const bandGeo = (() => { const r = 1.5, g = new THREE.CylinderGeometry(r, r * 1.05, WH, 12, 1, true), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.round(Math.PI * 2 * r / 8.8 * 4) / 4 * 1, uv.getY(i) * WH / 2.2); return g; })();
  const piers = [];
  for (const x of [-48, -16, 16, 48]) for (const z of [-48, -16, 16, 48]) if (!(Math.abs(x) === 16 && Math.abs(z) === 16)) piers.push([x, z]);
  piers.push([0, -32], [0, 32], [-32, 0], [32, 0], [-64, 0], [64, 0], [0, -64], [0, 64]);
  for (const [x, z] of piers) {
    kit.add(mats.frieze, bandGeo, M(x, WH / 2, z));
    kit.add(mats.dark, new THREE.CylinderGeometry(2.1, 2.3, 1.3, 10), M(x, 0.65, z));
    kit.add(mats.dark, new THREE.CylinderGeometry(2.3, 1.55, 1.4, 10), M(x, WH - 0.9, z));
    kit.cyl(x, z, 2.0, WH); kit.occupy(x, z, 5);
  }
  bandGeo.dispose();
  // central tomb island: stepped platform, black sarcophagus, skull pyramids, rune ring of witchlight
  platform(kit, mats.slab, 0, 0, 20, 20, 0.5, []); platform(kit, mats.slab, 0, 0, 15, 15, 1.0, []);
  const sarc = P.sarcophagus(3.4, 1.7); kit.place(sarc, mats, M(0, 1.0, 0)); kit.box(0, 0, 3.8, 2.1, 2.4);
  const stack = P.skullStack(4);
  for (const [x, z] of [[5, 5], [-5, 5], [5, -5], [-5, -5]]) { kit.place(stack, mats, M(x, 1.0, z, rng.next())); kit.box(x, z, 1.6, 1.6, 2.3); for (let c = 0; c < 3; c++) kit.candleSpots.push([x + rng.range(-1.4, 1.4), null, z + rng.range(-1.4, 1.4)]); }
  const ring = new THREE.MeshBasicMaterial({ map: kit.tex(runeTex('rgba(70,255,190,0.95)')), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  kit.mesh(new THREE.PlaneGeometry(30, 30), ring, M(0, 0.07, 0, 0, 1, 1, 1, -Math.PI / 2), 'runeRing');
  // witchlight braziers (big torches)
  const br = P.brazier(1.0);
  for (const [x, z] of [[12, 0], [-12, 0], [0, 12], [0, -12], [-40, -64], [40, 64]]) { kit.place(br, mats, M(x, 0, z)); addFire(kit, mats.fire, rng, x, 1.3, z); kit.cyl(x, z, 0.9, 1.4); kit.torchSpots.push({ x, z, y: 2.1, nx: 0, nz: 0, big: true }); }
  // raised crypt platforms (corners) with open coffins on them, ramps of steps toward the centre
  const cof = P.coffin(false), cofO = P.coffin(true);
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const cx = sx * 64, cz = sz * 64; platform(kit, mats.slab, cx, cz, 14, 14, 2.5, [sx > 0 ? 'x-' : 'x+', sz > 0 ? 'z-' : 'z+']);
    for (let k = 0; k < 3; k++) { const x = cx - 3.5 + k * 3.5, z = cz + sz * 2; kit.place(k === 1 ? cofO : cof, mats, M(x, 2.5, z, 0)); kit.box(x, z, 0.9, 2.1, 3.1, 2.5); }
    kit.place(stack, mats, M(cx + sx * 4, 2.5, cz - sz * 4)); kit.candleSpots.push([cx + sx * 3, null, cz - sz * 2], [cx, null, cz - sz * 3]);
  }
  // coffin clusters + bone piles + skull pyramids scattered (cover)
  const pile = P.bonePile(rng, 1.8, 46), pileS = P.bonePile(rng, 1.1, 22);
  const scatter = (n, r, fn) => { for (let k = 0, t = 0; k < n && t < 400; t++) { const x = rng.range(-H + 8, H - 8), z = rng.range(-H + 8, H - 8); if (Math.hypot(x, z) < 16 || !kit.free(x, z, r)) continue; fn(x, z); kit.occupy(x, z, r + 1.5); k++; } };
  scatter(10, 2.5, (x, z) => { kit.place(pile, mats, M(x, 0, z, rng.next() * 6)); kit.cyl(x, z, 1.6, 1.0); });
  scatter(10, 1.5, (x, z) => { kit.place(pileS, mats, M(x, 0, z, rng.next() * 6)); });
  scatter(8, 3, (x, z) => { const yaw = rng.next() * 6; for (let k = 0; k < 3; k++) { const ox = Math.cos(yaw) * (k - 1) * 1.1, oz = -Math.sin(yaw) * (k - 1) * 1.1; kit.place(k === 1 ? cofO : cof, mats, M(x + ox, 0, z + oz, yaw, 1, 1, 1, 0, k === 2 ? 0.0 : 0)); } kit.cyl(x, z, 2.0, 0.6); });
  scatter(6, 1.6, (x, z) => { kit.place(stack, mats, M(x, 0, z, rng.next())); kit.box(x, z, 1.6, 1.6, 1.3); });
  // standing cages (cover) + hanging cages from the vault
  const cageS = P.cage(2.6, 0.9, false, 0, true), cageH = P.cage(2.2, 0.7, true, 6, true);
  scatter(5, 2, (x, z) => { kit.place(cageS, mats, M(x, 0, z, rng.next() * 6)); kit.cyl(x, z, 1.0, 3.0); });
  for (let k = 0; k < 12; k++) { const x = rng.range(-70, 70), z = rng.range(-70, 70); if (Math.hypot(x, z) < 8) continue; kit.place(cageH, mats, M(x, WH + 3.5 - 9.4 - rng.range(0, 2), z, rng.next() * 6)); }
  // bone chandeliers with witchlight candles
  for (const [x, z] of [[0, 0], [-32, -32], [32, 32], [-32, 32], [32, -32], [0, -48], [0, 48]]) {
    const len = 3 + rng.range(0, 2), ch = P.chandelier(2.0, len, 8), y = WH + 3.5 - 0.6 - len - 0.5;
    kit.place({ bone: ch.iron, wax: ch.wax }, mats, M(x, y, z)); for (const [a, b, c] of ch.tips) kit.candleSpots.push([x + a, y + b, z + c]);
    kit.place(P.skullStack(2), mats, M(x, y + 0.25, z));
  }
  // candelabra by the piers
  const cdl = P.candelabrum(1.9);
  for (const [px, pz] of piers.filter((_, i) => i % 2 === 0)) { const x = px + 3.2, z = pz + 0.5; kit.place(cdl, mats, M(x, 0, z)); kit.cyl(x, z, 0.35, 2.1); for (const [a, b, c] of cdl.tips) kit.candleSpots.push([x + a, b, z + c]); }
  // stalactites + roots hanging from the vault, broken arches (two posts + lintel) as gateways
  const cone = new THREE.ConeGeometry(0.35, 1, 5);
  for (let k = 0; k < 70; k++) { const x = rng.range(-H + 2, H - 2), z = rng.range(-H + 2, H - 2), L = rng.range(0.8, 3.2); kit.add(mats.dark, cone, M(x, WH + 1.5 - L / 2, z, rng.next() * 3, rng.range(0.6, 1.4), -L, rng.range(0.6, 1.4))); }
  cone.dispose();
  for (const [x, z, yaw] of [[-30, 60, 0], [30, -60, 0], [60, 30, Math.PI / 2], [-60, -30, Math.PI / 2]]) {
    const cx = Math.cos(yaw), sz = Math.sin(yaw);
    for (const s of [-1, 1]) { const px = x + cx * s * 3.2, pz = z - sz * s * 3.2; kit.add(mats.dark, new THREE.BoxGeometry(1.4, 6, 1.4), M(px, 3, pz, yaw)); kit.box(px, pz, 1.4, 1.4, 6); }
    kit.add(mats.dark, new THREE.BoxGeometry(8, 1.2, 1.6), M(x, 6.6, z, yaw, 1, 1, 1, 0, 0.06));
    kit.place(pileS, mats, M(x + cx * 2, 0, z - sz * 2)); kit.occupy(x, z, 5);
  }
  // tattered sea-green banners of the bone order
  const ban = new THREE.MeshStandardMaterial({ map: kit.tex(bannerTex(['#163a32', '#06140f'], '#c9bd98', 91, 'skull')), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1 });
  const bg = new THREE.PlaneGeometry(2.2, 6.5);
  for (const [x, z] of piers.filter((_, i) => i % 3 === 1)) for (const s of [-1, 1]) kit.add(ban, bg, M(x + s * 2.05, 8.5, z, s > 0 ? -Math.PI / 2 : Math.PI / 2));
  // floor candles along the island steps
  for (let k = 0; k < 30; k++) { const a = k / 30 * Math.PI * 2; kit.candleSpots.push([Math.cos(a) * 9.3, null, Math.sin(a) * 9.3]); }
  autoTickMats(kit, mats.fire);
  return {
    spawnPoint: { x: 8, y: 0, z: 24 }, waxMat: mats.wax, waterMask: pool.mask,
    lightingPalette: {
      background: 0x030807, fog: { color: 0x0a1c1a, density: 0.016 }, hemi: { sky: 0x5a9a96, ground: 0x10201a, intensity: 1.8 },
      key: { color: 0x70c8c0, intensity: 0.6, pos: [20, 40, -10] }, fill: { color: 0x2a4a30, intensity: 0.4, pos: [-30, 10, 20] },
      torch: { color: 0x50ffb8, flame: 0x80ffd0, halo: 0x40f0b0, intensity: 44, range: 20 }, candle: 0x60ffc0,
      particles: { kind: 'wisps', color: 0x70ffc8, count: 260, size: 0.09 }, exposure: 1.05,
    },
  };
}
