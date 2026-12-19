// IV. THE FROZEN CLOISTER — an open moonlit courtyard under stars and a pale aurora, ringed by a vaulted arcade
// whose ceiling is a gilded star map: snow-covered flagstones, a frozen fountain, the armillary terrace, graves,
// dead trees, ice crystals, pale-blue lanterns, snowdrifts, falling snow.
import * as THREE from 'three';
import { M, parts } from './kit.js';
import { pbrMaterial } from '../pbr.js';
import { perimeter, vault, platform, lancetGeo } from './shell.js';
import { artMaterials, env, std, skyDome, moon } from './common.js';
import { bannerTex } from './art.js';
import * as P from './props.js';

export function buildCloister(kit, H) {
  const rng = kit.rng, IN = 68, AH = 8;   // inner arcade line, arcade springing height
  const e = env(kit, { sky: '#1a2a4a', ground: '#141a24', spot: '#a0d0ff', seed: 12 });
  const art = artMaterials(kit, 'cloister', { env: e, frescoGlow: 0.5, frescoTint: 0xc8d4f0, reliefTint: 0xd0d8e8, seed: 17 });
  const snow = { type: 'snow', amount: 1 };
  const mats = {
    floor: pbrMaterial('cloif', { color: 0x9aa0b0, worldUV: true, breakup: 0.25, normalScale: 1.1, overlay: snow }),
    walk: pbrMaterial('floor', { color: 0x7a8090, worldUV: true, breakup: 0.2 }),
    wall: pbrMaterial('slate', { color: 0xa0a8b8, worldUV: true, breakup: 0.2, overlay: { type: 'snow', amount: 0.7 } }),
    pier: pbrMaterial('slab', { color: 0xa8aebc, worldUV: true, overlay: snow }),
    dark: pbrMaterial('slab', { color: 0x7c8290, worldUV: true, overlay: snow }),
    slab: pbrMaterial('slab', { color: 0x8a90a0, worldUV: true, breakup: 0.15, overlay: snow }),
    rib: new THREE.MeshLambertMaterial({ color: 0x9098a8, emissive: 0x1a2030 }),   // ribs are thin and high: no PBR needed
    wood: pbrMaterial('wood', { color: 0x6a645c, worldUV: true, overlay: { type: 'snow', amount: 0.8 } }),
    iron: std({ color: 0x262a30, metalness: 0.8, roughness: 0.45, envMap: e, flatShading: true }),
    gold: std({ color: 0xe0c070, metalness: 1, roughness: 0.28, envMap: e, envMapIntensity: 1.8, emissive: 0x2a2008 }),
    bronze: std({ color: 0x8a7a5a, metalness: 0.9, roughness: 0.4, envMap: e }),
    stone: Object.assign(pbrMaterial('slab', { color: 0xa8b0c0, worldUV: true, overlay: snow }), { flatShading: true }),
    bone: std({ color: 0xc8c0a8, roughness: 0.85 }),
    wax: std({ color: 0xe0d8c8, roughness: 0.9, emissive: 0x2a1a08 }),
    cloth: std({ color: 0x1a2a5a, roughness: 0.95 }),
    ice: std({ color: 0x9ad0ff, roughness: 0.15, metalness: 0.1, envMap: e, envMapIntensity: 1.5, emissive: 0x1a4a7a, transparent: true, opacity: 0.85, flatShading: true }),
    lamp: new THREE.MeshBasicMaterial({ color: 0xbfe4ff }),
    snow: std({ color: 0x8a94a8, roughness: 0.65 }),
    relief: art.relief, frieze: art.frieze,
  };
  kit.late(mats.floor, mats.walk, mats.wall, mats.relief, mats.frieze, art.fresco);
  // floors: snowy courtyard + sheltered walk under the arcade
  kit.add(mats.floor, new THREE.PlaneGeometry(2 * IN, 2 * IN), M(0, 0, 0, 0, 1, 1, 1, -Math.PI / 2));
  for (const [x, z, w, d] of [[0, -(IN + H) / 2, 2 * H, H - IN], [0, (IN + H) / 2, 2 * H, H - IN], [-(IN + H) / 2, 0, H - IN, 2 * IN], [(IN + H) / 2, 0, H - IN, 2 * IN]]) kit.add(mats.walk, new THREE.PlaneGeometry(w, d), M(x, 0, z, 0, 1, 1, 1, -Math.PI / 2));
  perimeter(kit, mats, { H, WH: AH + 1.6, wallH: 15, windows: false, panelY: 1.5, panelH: 6.0, panelW: 4.6, friezeY: AH + 0.4, friezeH: 1.5, torchY: 3.6, cornice: false });
  // arcade vault: 8 m bays between the arcade line and the wall (star map)
  const bays = [], step = 8, depth = H - IN;
  for (let k = -H; k < H; k += step) {
    bays.push({ x0: k, z0: -H, sx: step, sz: depth }, { x0: k, z0: IN, sx: step, sz: depth });
    if (k >= -IN && k < IN) bays.push({ x0: -H, z0: k, sx: depth, sz: step }, { x0: IN, z0: k, sx: depth, sz: step });
  }
  vault(kit, { H, WH: AH + 1.6, rise: 1.6, mat: art.fresco, ribMat: mats.rib, bossMat: mats.gold, rng, bays, transverse: false });
  // arcade roof (snow on top) + arch screen with pointed openings + slender columns
  for (const [x, z, w, d] of [[0, -(IN + H) / 2, 2 * H + 4, depth + 2], [0, (IN + H) / 2, 2 * H + 4, depth + 2], [-(IN + H) / 2, 0, depth + 2, 2 * IN - depth], [(IN + H) / 2, 0, depth + 2, 2 * IN - depth]]) kit.add(mats.slab, new THREE.BoxGeometry(w, 0.9, d), M(x, AH + 3.4, z));
  const archShape = (() => { const s = new THREE.Shape(); s.moveTo(-step / 2, 0); s.lineTo(step / 2, 0); s.lineTo(step / 2, 5); s.lineTo(-step / 2, 5); s.closePath();
    const h = new THREE.Path(), w = step / 2 - 0.55, ys = 1.4; h.moveTo(-w, 0); h.lineTo(-w, ys); h.quadraticCurveTo(-w, ys + 2.2, 0, ys + 3.1); h.quadraticCurveTo(w, ys + 2.2, w, ys); h.lineTo(w, 0); h.closePath(); s.holes.push(h);
    return new THREE.ExtrudeGeometry(s, { depth: 0.9, bevelEnabled: false, curveSegments: 6 }); })();
  const colG = (() => { const g = new THREE.CylinderGeometry(0.42, 0.48, 1, 8).toNonIndexed(); g.computeVertexNormals(); return g; })();
  const runs = [[(t) => [t, -IN], 0], [(t) => [t, IN], 0], [(t) => [-IN, t], Math.PI / 2], [(t) => [IN, t], Math.PI / 2]];
  for (const [at, yaw] of runs) {
    for (let t = -IN + step / 2; t < IN; t += step) { const [x, z] = at(t); kit.add(mats.pier, archShape, M(x, AH - 1.4, z, yaw).multiply(M(0, 0, -0.45))); }
    for (let t = -IN; t <= IN; t += step) {
      const [x, z] = at(t); const corner = Math.abs(t) === IN;
      kit.add(mats.pier, colG, M(x, AH / 2 - 0.4, z, 0, corner ? 2 : 1, AH - 2.0, corner ? 2 : 1));   // shaft spans plinth top (0.6) → capital (AH-1.4)
      kit.add(mats.dark, new THREE.BoxGeometry(corner ? 2.2 : 1.3, 0.6, corner ? 2.2 : 1.3), M(x, 0.3, z));
      kit.add(mats.dark, new THREE.BoxGeometry(corner ? 2.2 : 1.4, 0.5, corner ? 2.2 : 1.4), M(x, AH - 1.65, z));
      kit.cyl(x, z, corner ? 1.1 : 0.65, AH + 4);
    }
  }
  archShape.dispose(); colG.dispose();
  const sky = skyDome(kit, { top: '#03050c', horizon: '#16223e', moonEl: -1, clouds: 'rgba(40,52,84,0.45)', stars: 1600, seed: 31 });
  moon(kit, sky, [-0.45, 0.62, 0.4], { color: 0xe8eeff, glow: 0x9ab8ff, size: 10, glowSize: 70 });

  // centre: frozen fountain on a round snowy dais
  const ftn = P.fountain(3.4); kit.place(ftn, mats, M(0, 0, 0)); kit.cyl(0, 0, 3.4, 0.8); kit.cyl(0, 0, 0.7, 4.2); kit.occupy(0, 0, 9);
  // armillary terrace (north) + statue terrace (south), both with stairs
  platform(kit, mats.slab, 0, -40, 16, 12, 1.5, ['z+', 'x-', 'x+']);
  const arm = P.armillary(2.4); kit.place(arm, mats, M(0, 1.5, -40)); kit.cyl(0, -40, 1.6, 6.6);
  platform(kit, mats.slab, 0, 42, 16, 10, 1.5, ['z-']);
  const saint = P.statue('saint'), ang = P.statue('angel');
  for (const [x, k] of [[-5, saint], [0, ang], [5, saint]]) { kit.place(k, mats, M(x, 1.5, 44, Math.PI)); kit.cyl(x, 44, 1.15, 6.2); }
  // quadrant gardens: graves in rows, dead trees, snowdrifts, ice crystals
  const graves = [P.grave(0), P.grave(1), P.grave(2, 0.8)], tree = P.deadTree(rng, 9), tree2 = P.deadTree(rng, 7);
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const gx = sx * 40, gz = sz * 22;   // graveyard block
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
      const x = gx + (c - 1.5) * 3.6 + rng.range(-0.4, 0.4), z = gz + (r - 1) * 4.2 * sz, k = rng.int(0, 2);
      kit.place(graves[k], mats, M(x, 0, z, (sz > 0 ? Math.PI : 0) + rng.range(-0.2, 0.2), 1, 1, 1, rng.range(-0.08, 0.08), rng.range(-0.1, 0.1)));
      kit.cyl(x, z, k === 2 ? 0.7 : 0.55, k === 2 ? 3.2 : k === 1 ? 2.0 : 1.4);
    }
    kit.occupy(gx, gz, 9);
    const tx = sx * 22, tz = sz * 52; kit.place(rng.next() < 0.5 ? tree : tree2, mats, M(tx, 0, tz, rng.next() * 6)); kit.cyl(tx, tz, 0.6, 7); kit.occupy(tx, tz, 4);
    const t2x = sx * 56, t2z = sz * 50; kit.place(tree2, mats, M(t2x, 0, t2z, rng.next() * 6)); kit.cyl(t2x, t2z, 0.5, 6); kit.occupy(t2x, t2z, 4);
  }
  // snowdrifts: low mounds you can hop onto (0.5 / 1.0 m)
  const drift = new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  let nd = 0; for (let t = 0; t < 300 && nd < 14; t++) {
    const x = rng.range(-60, 60), z = rng.range(-60, 60); if (Math.hypot(x, z) < 12 || !kit.free(x, z, 4)) continue;
    const w = rng.range(4, 7), d = rng.range(3, 5), h = rng.next() < 0.5 ? 0.5 : 1.0;
    kit.add(mats.snow, drift, M(x, 0, z, 0, w / 2 + 0.6, h, d / 2 + 0.6)); kit.box(x, z, w * 0.8, d * 0.8, h); kit.occupy(x, z, 4); nd++;
  }
  drift.dispose();
  const cr = [P.crystals(rng, 6, 1.2), P.crystals(rng, 4, 0.8)];
  let nc = 0; for (let t = 0; t < 300 && nc < 12; t++) { const x = rng.range(-62, 62), z = rng.range(-62, 62); if (Math.hypot(x, z) < 12 || !kit.free(x, z, 2.5)) continue; kit.place(cr[nc % 2], mats, M(x, 0, z, rng.next() * 6)); kit.cyl(x, z, 1.0, 2.6); kit.occupy(x, z, 3); nc++; }
  // lantern posts with pale-blue witchfire along the paths (big torches)
  const lantern = { iron: parts([[new THREE.CylinderGeometry(0.08, 0.12, 3.2, 6), M(0, 1.6, 0)], [new THREE.CylinderGeometry(0.4, 0.45, 0.2, 6), M(0, 0.1, 0)], [new THREE.ConeGeometry(0.42, 0.45, 4), M(0, 4.05, 0, Math.PI / 4)], [new THREE.BoxGeometry(0.62, 0.06, 0.62), M(0, 3.25, 0)]]), lamp: parts([[new THREE.BoxGeometry(0.4, 0.55, 0.4), M(0, 3.55, 0)]]) };
  for (const [x, z] of [[12, 12], [-12, 12], [12, -12], [-12, -12], [0, 26], [0, -26], [26, 0], [-26, 0], [54, 34], [-54, -34], [54, -10], [-54, 10], [30, 60], [-30, -60]]) { kit.place(lantern, mats, M(x, 0, z)); kit.cyl(x, z, 0.35, 3.6); kit.torchSpots.push({ x, z, y: 3.55, nx: 0, nz: 0, big: true }); }
  // stone benches + candles at graves, banners in the arcade
  const bench = { stone: parts([[new THREE.BoxGeometry(3, 0.25, 0.8), M(0, 0.55, 0)], [new THREE.BoxGeometry(0.4, 0.45, 0.7), M(-1.1, 0.22, 0)], [new THREE.BoxGeometry(0.4, 0.45, 0.7), M(1.1, 0.22, 0)]]) };
  for (const [x, z, yaw] of [[8, 18, 0], [-8, 18, 0], [8, -20, 0], [-8, -20, 0], [18, 8, Math.PI / 2], [-18, -8, Math.PI / 2]]) { kit.place(bench, mats, M(x, 0, z, yaw)); kit.box(x, z, yaw ? 0.8 : 3, yaw ? 3 : 0.8, 0.68); }
  for (let k = 0; k < 28; k++) { const sx = rng.next() < 0.5 ? 1 : -1, sz = rng.next() < 0.5 ? 1 : -1; kit.candleSpots.push([sx * 40 + rng.range(-7, 7), null, sz * 22 + rng.range(-6, 6)]); }
  const ban = new THREE.MeshStandardMaterial({ map: kit.tex(bannerTex(['#1a2a5a', '#080c1a'], '#d8c890', 95, 'star')), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1 });
  const bg = new THREE.PlaneGeometry(2, 5.5);
  for (let t = -IN + 12; t < IN; t += 24) for (const [x, z, yaw] of [[t, -H + 0.9, 0], [t, H - 0.9, Math.PI], [-H + 0.9, t, Math.PI / 2], [H - 0.9, t, -Math.PI / 2]]) kit.add(ban, bg, M(x, 5.6, z, yaw));
  // ice on the courtyard flagstones (frozen puddles)
  const iceSheet = new THREE.CircleGeometry(1, 10);
  for (let k = 0; k < 18; k++) { const x = rng.range(-60, 60), z = rng.range(-60, 60); if (Math.hypot(x, z) < 10) continue; kit.add(mats.ice, iceSheet, M(x, 0.02, z, rng.next() * 6, rng.range(1.5, 3.5), rng.range(1.2, 2.5), 1, -Math.PI / 2)); }
  iceSheet.dispose();
  return {
    spawnPoint: { x: 4, y: 0, z: 30 }, waxMat: mats.wax,
    lightingPalette: {
      background: 0x0a1222, fog: { color: 0x1a2438, density: 0.009 }, hemi: { sky: 0x9ab8e8, ground: 0x283040, intensity: 1.4 },
      key: { color: 0xc8dcff, intensity: 0.9, pos: [-40, 60, 30] }, fill: { color: 0x405070, intensity: 0.35, pos: [30, 10, -20] },
      torch: { color: 0x8ac8ff, flame: 0xc0e8ff, halo: 0x8ac8ff, intensity: 40, range: 20 }, candle: 0xffb070,
      particles: { kind: 'snow', color: 0xe8f0ff, count: 1300, size: 0.09 }, exposure: 0.85,
    },
  };
}
