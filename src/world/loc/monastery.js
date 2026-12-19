// I. THE MONASTERY NAVE — violet dusk, candlelight, lapis-and-gold frescoes. Nave of piers, pew blocks, a stepped
// altar dais under the bell mandala, corner galleries, side lofts, saints, sarcophagi, fallen columns.
import * as THREE from 'three';
import { M } from './kit.js';
import { pbrMaterial } from '../pbr.js';
import { perimeter, vault, pier, platform, BAY } from './shell.js';
import { artMaterials, env, std, shaftMat, fireMat, autoTick, addFire, freeSpot } from './common.js';
import { glassTex, roseTex, bannerTex, runeTex } from './art.js';
import * as P from './props.js';

export function buildMonastery(kit, H) {
  const WH = 26, rng = kit.rng;
  const e = env(kit, { sky: '#1c1830', ground: '#0d0a08', spot: '#ffb060' });
  const art = artMaterials(kit, 'monastery', { env: e, frescoGlow: 0.45, frescoTint: 0xd8c8b8, seed: 3 });
  const mats = {
    floor: pbrMaterial('floor', { color: 0x7c7a86, worldUV: true, breakup: 0.25, normalScale: 1.3 }),
    wall: pbrMaterial('wall', { color: 0xd0ccd8, worldUV: true, breakup: 0.18, normalScale: 1.2 }),
    pier: pbrMaterial('wall', { color: 0xc8c4d0, worldUV: true, normalScale: 1.2 }),
    dark: pbrMaterial('slab', { color: 0x8a8694, worldUV: true, normalScale: 1.1 }),
    slab: pbrMaterial('slab', { color: 0x86828f, worldUV: true, breakup: 0.15 }),
    wood: pbrMaterial('wood', { color: 0xb08a70, worldUV: true, normalScale: 1.3 }),
    rib: new THREE.MeshLambertMaterial({ color: 0x8a8290, emissive: 0x2a2430 }),   // ribs are thin and high: no PBR needed
    iron: std({ color: 0x2c2622, metalness: 0.8, roughness: 0.45, envMap: e, flatShading: true }),
    gold: std({ color: 0xd8a23c, metalness: 1, roughness: 0.32, envMap: e, envMapIntensity: 1.6, emissive: 0x3a2408 }),
    bronze: std({ color: 0x8a6a3a, metalness: 0.9, roughness: 0.4, envMap: e }),
    stone: Object.assign(pbrMaterial('slab', { color: 0xa09aa4, worldUV: true }), { flatShading: true }),
    bone: std({ color: 0xcdbf9e, roughness: 0.85 }),
    wax: std({ color: 0xe0d2b4, roughness: 0.9, emissive: 0x2a1a08 }),
    cloth: std({ color: 0x6a1420, roughness: 0.95 }),
    relief: art.relief, frieze: art.frieze,
    glass: new THREE.MeshBasicMaterial({ map: kit.tex(glassTex(['#8a1022', '#b8243a', '#24308a', '#3a1f7a', '#c08a20', '#6a1a6a', '#1d5a6a'])), color: 0xd0c0d0, fog: false }),
    rose: new THREE.MeshBasicMaterial({ map: kit.tex(roseTex(['#9a1428', '#2a3496', '#c8902a', '#4a2088', '#b02a4a'])), color: 0xd8c8d8, fog: false }),
    shaft: shaftMat(kit, 0x9d86c8, 0.15),
    fire: fireMat(0xff7a1a),
  };
  kit.late(mats.floor, mats.wall, mats.relief, mats.frieze, art.fresco);
  kit.add(mats.floor, new THREE.PlaneGeometry(2 * H, 2 * H), M(0, 0, 0, 0, 1, 1, 1, -Math.PI / 2));
  perimeter(kit, mats, { H, WH, windows: true, rose: true, roseY: 19.5 });
  vault(kit, { H, WH, rise: 5, mat: art.fresco, ribMat: mats.rib, bossMat: mats.gold, rng });

  // nave piers (rows at x = ±32) + aisle piers; gap at z = 0 for the transept
  for (const sx of [-1, 1]) {
    for (const z of [-64, -48, -32, -16, 16, 32, 48, 64]) pier(kit, mats, sx * 32, z, 1.5, WH);
    for (const z of [-48, -16, 16, 48]) pier(kit, mats, sx * 56, z, 1.2, WH);
  }
  // central dais with altar + rune ring
  platform(kit, mats.slab, 0, 0, 16, 16, 0.5, []); platform(kit, mats.slab, 0, 0, 12, 12, 1.0, []); platform(kit, mats.slab, 0, 0, 7, 7, 1.5, []);
  const alt = P.altar(4); kit.place(alt, mats, M(0, 1.5, -1.5)); kit.box(0, -1.5, 4.6, 2.1, 2.8);
  for (const [x, y, z] of alt.tips) kit.candleSpots.push([x, 1.5 + y, -1.5 + z]);
  const ring = new THREE.MeshBasicMaterial({ map: kit.tex(runeTex()), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
  kit.mesh(new THREE.PlaneGeometry(22, 22), ring, M(0, 0.04, 0, 0, 1, 1, 1, -Math.PI / 2), 'runeRing');
  // braziers at the dais corners (big torches)
  const br = P.brazier();
  for (const [x, z] of [[10, 10], [-10, 10], [10, -10], [-10, -10]]) { kit.place(br, mats, M(x, 0, z)); addFire(kit, mats.fire, rng, x, 1.4, z); kit.cyl(x, z, 0.9, 1.5); kit.torchSpots.push({ x, z, y: 2.2, nx: 0, nz: 0, big: true }); }
  // corner galleries (3 m) + side lofts (2 m), stairs face the nave
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) platform(kit, mats.slab, sx * 68, sz * 68, 12, 12, 3, [sx > 0 ? 'x-' : 'x+', sz > 0 ? 'z-' : 'z+']);
  for (const sx of [-1, 1]) platform(kit, mats.slab, sx * 68, 0, 10, 18, 2, [sx > 0 ? 'x-' : 'x+']);
  // pew blocks in the nave (one collider per block, jumpable)
  const pew = P.pew(6);
  for (const sx of [-1, 1]) for (const z0 of [20, 36, -28, -44]) {
    const x = sx * 13; for (let r = 0; r < 6; r++) kit.place(pew, mats, M(x, 0, z0 + r * 1.3, 0));
    kit.box(x, z0 + 3.1, 6.4, 7.6, 1.05); kit.occupy(x, z0 + 3.5, 5);
  }
  // lecterns + candelabra in front of the dais
  const lec = P.lectern(); for (const x of [-5, 5]) { kit.place(lec, mats, M(x, 0, 11, Math.PI)); kit.cyl(x, 11, 0.4, 1.3); }
  const cdl = P.candelabrum();
  const putCdl = (x, z) => { kit.place(cdl, mats, M(x, 0, z)); for (const [a, b, c] of cdl.tips) kit.candleSpots.push([x + a, b, z + c]); kit.cyl(x, z, 0.35, 2.4); };
  for (const [x, z] of [[-24, 8], [24, 8], [-24, -8], [24, -8], [-40, 0], [40, 0]]) putCdl(x, z);
  // iron chandeliers hanging in the nave bays
  for (const [x, z] of [[0, 40], [0, -40], [0, 24], [0, -24], [-44, 40], [44, -40]]) {
    const len = 8 + rng.range(0, 3), ch = P.chandelier(2.4, len, 10), y = WH + 5 - 1 - len;
    kit.place(ch, mats, M(x, y, z)); for (const [a, b, c] of ch.tips) kit.candleSpots.push([x + a, y + b, z + c]);
  }
  // saints flanking the transept + angels at the corners of the nave
  const saint = P.statue('saint'), ang = P.statue('angel');
  for (const [x, z, yaw, k] of [[-32, 6, Math.PI / 2, saint], [32, 6, -Math.PI / 2, saint], [-32, -6, Math.PI / 2, saint], [32, -6, -Math.PI / 2, saint], [-20, -68, 0, ang], [20, -68, 0, ang], [-20, 70, Math.PI, ang], [20, 70, Math.PI, ang]]) {
    kit.place(k, mats, M(x, 0, z, yaw)); kit.cyl(x, z, 1.15, 4.6); kit.occupy(x, z, 2.5);
    for (let c = 0; c < 4; c++) kit.candleSpots.push([x + rng.range(-1.2, 1.2), null, z + rng.range(-1.2, 1.2)]);
  }
  // sarcophagi in the aisles
  const sarc = P.sarcophagus();
  for (const [x, z, yaw] of [[-46, 30, 0], [46, -30, 0], [-46, -32, 0], [46, 32, 0], [0, -58, 0], [0, 58, 0]]) { kit.place(sarc, mats, M(x, 0, z, yaw)); kit.box(x, z, 2.9, 1.6, 1.35); kit.occupy(x, z, 3); }
  // fallen columns + broken piers + rubble (cover clusters)
  const col = (() => { const g = new THREE.CylinderGeometry(1.25, 1.25, 1, 8).toNonIndexed(); g.computeVertexNormals(); return g; })();
  for (const [x, z, along] of [[-20, 52, true], [22, -54, true], [-50, -60, false], [52, 58, false]]) {
    kit.add(mats.pier, col, M(x, 1.25, z, along ? 0 : Math.PI / 2, 1, 9, 1, 0, Math.PI / 2));
    kit.box(x, z, along ? 9 : 2.5, along ? 2.5 : 9, 2.5); kit.occupy(x, z, 6);
  }
  const rub = new THREE.DodecahedronGeometry(1, 0);
  for (const [x, z] of [[-44, 60], [44, -60], [-60, 40], [60, -44], [-18, 52], [22, -50]]) for (let k = 0; k < 8; k++) { const a = rng.range(0, 6.28), r = rng.range(1.5, 4), s = rng.range(0.2, 0.55); kit.add(mats.dark, rub, M(x + Math.cos(a) * r, s * 0.5, z + Math.sin(a) * r, rng.next() * 3, s, s, s, rng.next(), rng.next())); }
  // bookshelves + reliquary chests by the side lofts
  const sh = P.shelf(rng); for (const [x, z, yaw] of [[-74, 14, Math.PI / 2], [-74, -14, Math.PI / 2], [74, 14, -Math.PI / 2], [74, -14, -Math.PI / 2]]) { kit.place(sh, mats, M(x, 0, z, yaw)); kit.box(x, z, 1.0, 3.1, 3.2); }
  const rq = P.reliquary(); for (const [x, z] of [[-62, -6], [62, 6], [-6, -62], [6, 62]]) { kit.place(rq, mats, M(x, 0, z, rng.next() * 3)); kit.box(x, z, 1.3, 1.3, 0.85); }
  // banners hanging from the nave piers
  const ban = new THREE.MeshStandardMaterial({ map: kit.tex(bannerTex()), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1 });
  const bg = new THREE.PlaneGeometry(2.6, 9);
  for (const sx of [-1, 1]) for (const z of [-48, -16, 16, 48]) kit.add(ban, bg, M(sx * (32 - 1.62), 12, z, sx > 0 ? -Math.PI / 2 : Math.PI / 2));   // hung on the nave piers
  // candles scattered on the dais steps
  for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; kit.candleSpots.push([Math.cos(a) * 7.3, null, Math.sin(a) * 7.3]); }
  autoTickMats(kit, mats.fire);
  return {
    spawnPoint: { x: 4, y: 0, z: 26 }, fresco: art.fresco,
    lightingPalette: {
      background: 0x0d0b12, fog: { color: 0x15111c, density: 0.011 }, hemi: { sky: 0x8a80b0, ground: 0x2a2018, intensity: 1.9 },
      key: { color: 0x9aa4d8, intensity: 0.9, pos: [-25, 50, 15] }, fill: { color: 0x6a3a2a, intensity: 0.35, pos: [30, 10, -20] },
      torch: { color: 0xffa048, flame: 0xffb050, halo: 0xffa048, intensity: 40, range: 20 }, candle: 0xffa048,
      particles: { kind: 'dust', color: 0xc8b090, count: 500, size: 0.07 }, exposure: 1,
    },
  };
}

// The fire batch is merged at finish(); tick it via the merged mesh's onBeforeRender.
export function autoTickMats(kit, ...ms) {
  const orig = kit.finish;
  kit.finish = () => { orig(); kit.group.traverse((o) => { if (o.isMesh && ms.includes(o.material)) autoTick(o); }); };
}
