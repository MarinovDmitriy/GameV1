// VI. THE BELL FOUNDRY — the hall where every bell was cast: soot-black brick under bare timber trusses open to a
// smoking sky, molten bronze running in grated channels from the great furnaces to the casting pit, where the last
// bell still hangs over its glowing mould. Raised pouring galleries (stairs), crucible rails, broken moulds,
// cooling bells, anvils and coal heaps.
import * as THREE from 'three';
import { M, parts } from './kit.js';
import { pbrMaterial } from '../pbr.js';
import { perimeter, platform } from './shell.js';
import { env, std, skyDome } from './common.js';
import { flames, smoke } from './flames.js';
import { lightPools } from './dressing.js';
import { bannerTex } from './art.js';
import { autoTickMats } from './monastery.js';
import * as P from './props.js';

export function buildFoundry(kit, H) {
  const rng = kit.rng, WH = 20;
  const e = env(kit, { sky: '#2a1206', ground: '#0a0604', spot: '#ff7a20', seed: 33 });
  const soot = (a) => ({ type: 'soot', amount: a });
  const mats = {
    floor: pbrMaterial('slab', { color: 0x8a7c70, worldUV: true, breakup: 0.35, normalScale: 1.2, overlay: soot(0.55) }),
    wall: pbrMaterial('brick', { color: 0x9a7a6a, worldUV: true, breakup: 0.3, normalScale: 1.3, overlay: soot(0.9) }),
    pier: pbrMaterial('brick', { color: 0x8a6a5a, worldUV: true, overlay: soot(0.8) }),
    dark: pbrMaterial('slab', { color: 0x5a4e48, worldUV: true, overlay: soot(0.7) }),
    slab: pbrMaterial('slab', { color: 0x7a6c62, worldUV: true, breakup: 0.25, overlay: soot(0.6) }),
    wood: pbrMaterial('wood', { color: 0x4a3a30, worldUV: true, normalScale: 1.4, overlay: soot(0.8) }),
    stone: Object.assign(pbrMaterial('slab', { color: 0x7a6e66, worldUV: true, overlay: soot(0.6) }), { flatShading: true }),
    iron: std({ color: 0x1e1a18, metalness: 0.85, roughness: 0.5, envMap: e, flatShading: true }),
    gold: std({ color: 0xd8a050, metalness: 1, roughness: 0.3, envMap: e, envMapIntensity: 1.6, emissive: 0x301404 }),
    bronze: std({ color: 0x8a6436, metalness: 0.95, roughness: 0.36, envMap: e, envMapIntensity: 1.4, emissive: 0x1a0a04 }),
    bone: std({ color: 0xb8a888, roughness: 0.85 }),
    wax: std({ color: 0xd8c4a4, roughness: 0.9, emissive: 0x2a1408 }),
    cloth: std({ color: 0x4a1a0c, roughness: 0.95 }),
    coal: std({ color: 0x141210, roughness: 0.7, metalness: 0.2, flatShading: true }),
    molten: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    glow: new THREE.MeshBasicMaterial({ color: 0xff8a30 }),
  };
  // molten metal: a slow crawling crust over the glow (unlit, animated)
  const mu = { uT: { value: 0 } };
  mats.molten.onBeforeCompile = (sh) => {
    sh.uniforms.uT = mu.uT;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW_;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW_ = ( modelMatrix * vec4( position, 1.0 ) ).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uT; varying vec3 vW_;
      float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 p = vW_.xz * 0.9; float n = n2(p + vec2(uT * 0.25, uT * 0.12)) * 0.6 + n2(p * 2.7 - vec2(uT * 0.4, 0.0)) * 0.4;
        float crust = smoothstep(0.5, 0.66, n);
        diffuseColor.rgb = mix(mix(vec3(0.95, 0.36, 0.06), vec3(0.62, 0.11, 0.01), smoothstep(0.2, 0.55, n)), vec3(0.1, 0.025, 0.012), crust) * (0.85 + 0.15 * sin(uT * 2.0 + n * 6.0)); }`);
  };
  mats.molten.customProgramCacheKey = () => 'molten';
  mats.molten.userData.tick = (t) => { mu.uT.value = t; };
  kit.late(mats.floor, mats.wall);
  kit.add(mats.floor, new THREE.PlaneGeometry(2 * H, 2 * H), M(0, 0, 0, 0, 1, 1, 1, -Math.PI / 2));
  perimeter(kit, mats, { H, WH, wallH: WH, windows: false, panels: false, torchY: 4.6, cornice: true });
  // roof: bare timber trusses every 16 m (east-west), purlins, and a smoking sky between them
  skyDome(kit, { top: '#0a0503', horizon: '#3a1608', moonEl: -1, clouds: 'rgba(60,30,16,0.7)', stars: 120, seed: 71 });
  for (let z = -H + 8; z < H; z += 16) {
    kit.add(mats.wood, new THREE.BoxGeometry(2 * H, 0.9, 0.7), M(0, WH - 0.5, z));   // tie beam
    for (const s of [-1, 1]) {
      const len = Math.hypot(H, 9), a = Math.atan2(9, H);
      kit.add(mats.wood, new THREE.BoxGeometry(len, 0.8, 0.6), M(s * H / 2, WH + 4.5, z, 0, 1, 1, 1, 0, s * -a));   // rafters
      for (let k = 1; k < 4; k++) kit.add(mats.wood, new THREE.BoxGeometry(0.4, 9 * (1 - k / 4), 0.4), M(s * H * k / 4, WH + 9 * (1 - k / 4) / 2, z));   // king/queen posts
    }
    kit.add(mats.wood, new THREE.BoxGeometry(0.6, 9, 0.6), M(0, WH + 4, z));
  }
  for (const x of [-60, -30, 30, 60]) kit.add(mats.wood, new THREE.BoxGeometry(0.5, 0.5, 2 * H), M(x, WH + 9 * (1 - Math.abs(x) / H) - 0.3, 0));
  // brick piers carrying the trusses (also cover)
  for (const x of [-40, 40]) for (let z = -H + 8; z < H; z += 16) {
    if (Math.abs(z) < 20 && Math.abs(x) < 50) continue;
    kit.add(mats.pier, new THREE.BoxGeometry(2.2, WH, 2.2), M(x, WH / 2, z)); kit.add(mats.dark, new THREE.BoxGeometry(2.8, 1.2, 2.8), M(x, 0.6, z)); kit.box(x, z, 2.8, 2.8, WH); kit.occupy(x, z, 3.5);
  }

  const fires = [], smokes = [], pools = [];
  // the casting pit: a ring wall round a glowing mould, the last bell hung over it from a timber gantry
  const PR = 7.5;
  kit.add(mats.stone, new THREE.CylinderGeometry(PR + 1, PR + 1.4, 1.3, 28, 1, true), M(0, 0.65, 0));
  kit.add(mats.stone, new THREE.TorusGeometry(PR + 1.1, 0.5, 5, 28), M(0, 1.3, 0, 0, 1, 1, 1, Math.PI / 2));
  kit.add(mats.molten, new THREE.CircleGeometry(PR + 1, 28), M(0, 1.18, 0, 0, 1, 1, 1, -Math.PI / 2));
  kit.cyl(0, 0, PR + 1.4, 1.35);   // the rim is too tall to step onto (fall in, you would not come out)
  const bell = P.bell(3.6); kit.place(bell, mats, M(0, 5.2, 0));
  const gantry = { wood: parts([[new THREE.BoxGeometry(1, 19, 1), M(-PR - 3, 9.5, 0)], [new THREE.BoxGeometry(1, 19, 1), M(PR + 3, 9.5, 0)], [new THREE.BoxGeometry(2 * PR + 8, 1.2, 1.2), M(0, 18.6, 0)],
    [new THREE.BoxGeometry(1, 7, 1), M(-PR, 15.4, 0, 0, 1, 1, 1, 0, -0.75)], [new THREE.BoxGeometry(1, 7, 1), M(PR, 15.4, 0, 0, 1, 1, 1, 0, 0.75)]]),
    iron: parts([[new THREE.CylinderGeometry(0.09, 0.09, 6.2, 5), M(0, 15.3, 0)], [new THREE.TorusGeometry(0.6, 0.12, 5, 12), M(0, 12.4, 0)]]) };
  kit.place(gantry, mats, M(0, 0, 0)); kit.cyl(-PR - 3, 0, 0.7, 19); kit.cyl(PR + 3, 0, 0.7, 19);
  kit.occupy(0, 0, PR + 6);
  kit.torchSpots.push({ x: 0, z: PR + 1.2, y: 1.6, nx: 0, nz: 1, big: true }, { x: 0, z: -PR - 1.2, y: 1.6, nx: 0, nz: -1, big: true });

  // the pour that never ended: a tilted ladle on the gantry feeding the mould
  const lx = 5.4, lz = 0;
  kit.add(mats.iron, new THREE.CylinderGeometry(1.7, 1.15, 2.4, 14, 1, true), M(lx + 1.2, 12.2, lz, 0, 1, 1, 1, 0, 0.75)); kit.add(mats.bronze, new THREE.TorusGeometry(1.72, 0.14, 6, 18), M(lx + 0.4, 13.05, lz, 0, 1, 1, 1, Math.PI / 2, 0).multiply(new THREE.Matrix4().makeRotationY(0.75)));
  kit.add(mats.molten, new THREE.CircleGeometry(1.5, 14), M(lx + 0.55, 12.9, lz, 0, 1, 1, 1, -Math.PI / 2, 0));
  for (const q of [-1, 1]) kit.add(mats.iron, new THREE.CylinderGeometry(0.08, 0.08, 5.8, 5), M(lx + 1.2, 15.5, lz + q * 1.6));
  kit.add(mats.molten, new THREE.CylinderGeometry(0.2, 0.34, 11.6, 8), M(lx - 0.75, 7.0, lz)); kit.add(mats.glow, new THREE.CylinderGeometry(0.09, 0.17, 11.6, 6), M(lx - 0.75, 7.0, lz + 0.2));
  fires.push([lx - 0.75, 1.1, lz, 3, 2.6], [lx - 1.6, 1.1, 1.2, 2, 1.7], [-3, 1.1, 3, 2.4, 1.8], [-4, 1.1, -2.5, 2.2, 1.7], [1, 1.1, -5, 2.4, 1.9]); smokes.push([0, 2, 0, 16, 16], [lx, 3, 0, 8, 12]); pools.push([0, 0.05, 0, 40]);
  // finished bells hung from the tie beams, waiting for towers that burned down
  const hung = [P.bell(1.1), P.bell(1.6), P.bell(2.1)];
  for (let z = -H + 24; z < H - 8; z += 16) for (const x of [-26, -13, 13, 26, -66, 66]) {
    if (Math.abs(z) < 12 && Math.abs(x) < 20 || rng.next() < 0.3) continue;
    const k = rng.int(0, 2), y = rng.range(8.5, 13); kit.place(hung[k], mats, M(x, y, z, rng.next() * 6)); const L = WH - 0.9 - y - [2.2, 3.2, 4.2][k];
    if (L > 0) kit.add(mats.iron, new THREE.CylinderGeometry(0.05, 0.05, L, 5), M(x, y + [2.2, 3.2, 4.2][k] + L / 2, z));
  }
  // the great furnaces: brick kilns on the north wall, glowing mouths, chimneys through the roof
  for (const x of [-48, -16, 16, 48]) {
    const z = -H + 7;
    kit.add(mats.pier, new THREE.BoxGeometry(12, 11, 10), M(x, 5.5, z)); kit.box(x, z, 12, 10, 11);
    kit.add(mats.pier, new THREE.CylinderGeometry(2.2, 3, WH + 12, 8), M(x, (WH + 12) / 2 + 5, z - 1));
    // the mouth: a deep brick arch with the melt burning inside, iron doors thrown open
    const arch = (r, d) => new THREE.TorusGeometry(r, d, 5, 14, Math.PI);
    kit.add(mats.dark, arch(2.5, 0.42), M(x, 2.2, z + 5.05)); kit.add(mats.stone, arch(3.1, 0.28), M(x, 2.2, z + 5.0));
    for (const s of [-1, 1]) { kit.add(mats.dark, new THREE.BoxGeometry(0.84, 2.2, 0.9), M(x + s * 2.5, 1.1, z + 5.05)); kit.add(mats.iron, new THREE.BoxGeometry(2.3, 3.7, 0.18), M(x + s * 3.9, 2.0, z + 5.9, s * -0.75)); kit.add(mats.bronze, new THREE.TorusGeometry(0.28, 0.05, 5, 12), M(x + s * 3.8, 2.0, z + 6.05, s * -0.75)); }
    kit.add(mats.molten, new THREE.CircleGeometry(2.45, 18, 0, Math.PI), M(x, 2.2, z + 5.02)); kit.add(mats.molten, new THREE.PlaneGeometry(4.9, 2.2), M(x, 1.1, z + 5.02));
    fires.push([x, 0.1, z + 5.5, 4.2, 4.6], [x - 1.1, 0.1, z + 5.7, 2.2, 3.2], [x + 1.2, 0.1, z + 5.7, 2.0, 2.8]); smokes.push([x, 4.2, z + 5.6, 5, 12]); pools.push([x, 0.05, z + 11, 22, 20]);
    kit.torchSpots.push({ x, z: z + 6.2, y: 2.2, nx: 0, nz: 1, big: true });
    // runnel: a grated channel of molten bronze from the furnace toward the pit
    const z0 = z + 5.5, z1 = -PR - 1.5, len = Math.hypot(x, z1 - z0), yaw = Math.atan2(x, z0 - z1);
    const mx = x / 2, mz = (z0 + z1) / 2;
    kit.add(mats.molten, new THREE.PlaneGeometry(1.1, len), M(mx, 0.03, mz, yaw, 1, 1, 1, -Math.PI / 2));
    kit.add(mats.dark, new THREE.BoxGeometry(0.35, 0.16, len), M(mx + Math.cos(yaw) * 0.72, 0.08, mz - Math.sin(yaw) * 0.72, yaw));
    kit.add(mats.dark, new THREE.BoxGeometry(0.35, 0.16, len), M(mx - Math.cos(yaw) * 0.72, 0.08, mz + Math.sin(yaw) * 0.72, yaw));
    pools.push([mx, 0.045, mz, 9, len * 1.12, yaw]);
    for (let t = -len / 2 + 0.6; t < len / 2; t += 1.2) kit.add(mats.iron, new THREE.BoxGeometry(1.5, 0.08, 0.12), M(mx - Math.sin(yaw) * t, 0.12, mz - Math.cos(yaw) * t, yaw));
  }
  // pouring galleries: two raised timber-and-stone decks (east / west) with stairs, crucibles on rails above
  for (const s of [-1, 1]) {
    const gx = s * 58;
    platform(kit, mats.slab, gx, 12, 14, 36, 2.5, [s < 0 ? 'x+' : 'x-', 'z+']);
    kit.add(mats.iron, new THREE.BoxGeometry(0.15, 1.1, 36), M(gx + s * -7, 3.05, 12));   // railing
    for (let z = -4; z <= 28; z += 4) kit.add(mats.iron, new THREE.BoxGeometry(0.12, 1.1, 0.12), M(gx + s * -7, 3.05, z));
    kit.add(mats.iron, new THREE.BoxGeometry(0.4, 0.4, 60), M(gx - s * 4, WH - 3, 4));   // crucible rail
    const crucible = { iron: parts([[new THREE.CylinderGeometry(1.2, 0.8, 1.6, 10, 1, true), M(0, 0, 0)], [new THREE.CylinderGeometry(0.06, 0.06, WH - 7.5, 4), M(0, (WH - 7.5) / 2 + 0.8, 0)], [new THREE.TorusGeometry(1.25, 0.1, 4, 12), M(0, 0.8, 0, 0, 1, 1, 1, Math.PI / 2)]]) };
    for (const z of [-14, 6, 26]) { kit.place(crucible, mats, M(gx - s * 4, 4.8, z)); kit.add(mats.molten, new THREE.CircleGeometry(1.15, 10), M(gx - s * 4, 5.5, z, 0, 1, 1, 1, -Math.PI / 2)); }
    for (let k = 0; k < 3; k++) { const z = -2 + k * 12; kit.place(P.bell(rng.range(0.5, 0.8)), mats, M(gx + rng.range(-3, 3), 2.5, z, rng.next() * 6)); kit.cyl(gx, z, 0.9, 4.2); }
  }
  // the yard: cooling bells in rows, broken moulds, anvils, coal heaps, scaffolds
  const coolBells = [P.bell(1.0), P.bell(1.4), P.bell(1.8, true)];
  const shardAt = (() => { const b = new THREE.Box3(), c = new THREE.Vector3(); for (const g of Object.values(coolBells[2])) if (g) { g.computeBoundingBox(); b.union(g.boundingBox); } b.getCenter(c); return [c.x, c.z, Math.max(0.9, Math.min(b.max.x - b.min.x, b.max.z - b.min.z) / 2)]; })();   // the broken one does not stand round its middle
  for (const [x, z] of [[-22, 28], [-14, 34], [-26, 40], [20, 30], [28, 40], [14, 44], [-8, 58], [10, 60], [-40, 50], [36, -30], [-34, -30]]) {
    if (!kit.free(x, z, 2.5)) continue;
    const k = rng.int(0, 2), yaw = rng.next() * 6, [ox, oz, or] = k === 2 ? shardAt : [0, 0, [1.1, 1.5][k]], c = Math.cos(yaw), s = Math.sin(yaw); kit.place(coolBells[k], mats, M(x, k === 2 ? 0.2 : 0, z, yaw)); kit.cyl(x + ox * c + oz * s, z - ox * s + oz * c, or, [2.1, 2.9, 2.2][k]); kit.occupy(x, z, 3);
  }
  const mould = { stone: parts([[new THREE.ConeGeometry(1.8, 3.2, 12, 1, true), M(0, 1.6, 0)], [new THREE.CylinderGeometry(1.9, 1.9, 0.4, 12), M(0, 0.2, 0)]]) };
  for (const [x, z] of [[-60, -40], [-52, -44], [56, -42], [62, -36], [0, 40], [-64, 62], [64, 64]]) { if (!kit.free(x, z, 2.5)) continue; kit.place(mould, mats, M(x, 0, z, rng.next() * 6, rng.range(0.8, 1.2))); kit.cyl(x, z, 1.8, 3.0); kit.occupy(x, z, 3); }
  const anvil = { iron: parts([[new THREE.BoxGeometry(1.4, 0.35, 0.5), M(0, 0.95, 0)], [new THREE.ConeGeometry(0.25, 0.6, 4), M(0.95, 0.95, 0, 0, 1, 1, 1, 0, -Math.PI / 2)], [new THREE.BoxGeometry(0.5, 0.6, 0.4), M(0, 0.5, 0)]]), wood: parts([[new THREE.CylinderGeometry(0.45, 0.5, 0.3, 8), M(0, 0.1, 0)]]) };
  for (const [x, z] of [[-10, 22], [10, 22], [-30, 12], [30, -12], [-50, -20], [24, 62]]) { if (!kit.free(x, z, 1.5)) continue; kit.place(anvil, mats, M(x, 0, z, rng.next() * 6)); kit.cyl(x, z, 0.7, 1.2); kit.occupy(x, z, 2); }
  const lump = new THREE.DodecahedronGeometry(1, 0);
  for (const [x, z, r] of [[-66, -10, 4], [66, -14, 3.5], [-20, -48, 3], [28, -50, 3.2], [-60, 30, 3]]) {
    if (!kit.free(x, z, r)) continue;
    for (let k = 0; k < 14; k++) { const a = rng.next() * 6.28, d = rng.next() * r; kit.add(mats.coal, lump, M(x + Math.cos(a) * d, (1 - d / r) * r * 0.35, z + Math.sin(a) * d, rng.next() * 6, rng.range(0.5, 1.1))); }
    kit.cyl(x, z, r * 0.8, r * 0.3); kit.occupy(x, z, r + 1);
  }
  lump.dispose();
  const scf = P.scaffold(6, 4, 3);
  for (const [x, z, yaw] of [[-30, -56, 0], [32, 54, Math.PI / 2]]) { if (!kit.free(x, z, 4)) continue; kit.place(scf, mats, M(x, 0, z, yaw)); kit.box(x, z, yaw ? 4 : 6, yaw ? 6 : 4, 3.2); kit.occupy(x, z, 5); }
  // founders' banners on the walls
  const ban = new THREE.MeshStandardMaterial({ map: kit.tex(bannerTex(['#4a1a0c', '#1a0804'], '#e0a040', 33, 'bell')), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1 });
  const bg = new THREE.PlaneGeometry(2.6, 7);
  for (let t = -H + 24; t < H - 16; t += 32) for (const [x, z, yaw] of [[t, H - 1.0, Math.PI], [-H + 1.0, t, Math.PI / 2], [H - 1.0, t, -Math.PI / 2]]) kit.add(ban, bg, M(x, 9, z, yaw));
  for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; kit.candleSpots.push([Math.cos(a) * (PR + 2.6), null, Math.sin(a) * (PR + 2.6)]); }
  smoke(kit, smokes, { a: 0x6a2c10, b: 0x140c0a, opacity: 0.45 }); flames(kit, fires); lightPools(kit, pools, 0xff6a1c, 0.8);
  autoTickMats(kit, mats.molten);
  return {
    spawnPoint: { x: 0, y: 0, z: 30 }, waxMat: mats.wax,
    lightingPalette: {
      background: 0x0a0503, fog: { color: 0x2a140a, density: 0.012 }, hemi: { sky: 0xb08468, ground: 0x3a1c0e, intensity: 2.3 },
      key: { color: 0xffa868, intensity: 1.3, pos: [12, 40, 18] }, fill: { color: 0x6a6484, intensity: 0.9, pos: [-30, 15, 40] },
      torch: { color: 0xff7a20, flame: 0xffa040, halo: 0xff7a20, intensity: 52, range: 24 }, candle: 0xffa048,
      particles: { kind: 'embers', color: 0xff8a30, count: 900, size: 0.08 }, exposure: 1.7,
    },
  };
}
