// III. THE BURNING CATHEDRAL — the vault is gone. A roofless nave of real broken masonry stands open to a blood moon:
// surviving arcade bays and lone pointed arches over a scorched marble floor, the fallen vault heaped into rubble
// slopes that climb to a surviving gallery, shell craters, broken walls for cover, and a raised choir still on fire
// in front of its shattered apse. Before the ruin kit has loaded the shell falls back to a procedural brick wall.
import * as THREE from 'three';
import { M, parts } from './kit.js';
import { pbrMaterial } from '../pbr.js';
import { perimeter, pier } from './shell.js';
import { env, std, skyDome } from './common.js';
import { bannerTex, glassTex, canvas, fbm, glowTex } from './art.js';
import { makeRng } from '../../core/rng.js';
import { hill, earthMaterial } from './terrain.js';
import { flames, smoke } from './flames.js';
import { glbReady, stampKit } from '../glbProps.js';
import { RUIN_BOXES } from './ruinboxes.js';
import * as P from './props.js';

const HP = Math.PI / 2;

// colliders of a ruin piece: exact boxes when it is turned by quarter turns, chains of cylinders otherwise
export function ruinColliders(kit, name, x, y, z, yaw, s) {
  const q = Math.round(yaw / HP), quarter = Math.abs(yaw - q * HP) < 1e-3, c = Math.cos(yaw), n = Math.sin(yaw);
  for (const [x0, x1, z0, z1, b, t] of RUIN_BOXES[name]) {
    const at = (lx, lz) => [x + (lx * c + lz * n) * s, z + (-lx * n + lz * c) * s];
    if (quarter) { const [ax, az] = at(x0, z0), [bx, bz] = at(x1, z1); kit.box((ax + bx) / 2, (az + bz) / 2, Math.abs(ax - bx), Math.abs(az - bz), y + t * s, b ? y + b * s : 0); continue; }
    const w = x1 - x0, d = z1 - z0, r = Math.max(0.5, Math.min(w, d)) / 2, k = Math.max(1, Math.round(Math.max(w, d) / (r * 2.4)));
    for (let i = 0; i < k; i++) { const u = (i + 0.5) / k, [cx, cz] = w > d ? at(x0 + w * u, (z0 + z1) / 2) : at((x0 + x1) / 2, z0 + d * u); kit.cyl(cx, cz, r * s * 1.1, y + t * s, b ? y + b * s : 0); }
  }
}

// one bay of the nave arcade: a wall pierced by a tall pointed opening (len along z), its top edge broken when `jag`
export function arcadeBay(rng, len, h, jag) {
  const s = new THREE.Shape(), L = len / 2, w = len * 0.31, sp = h * 0.42, ap = h * 0.82;
  s.moveTo(-L, 0); s.lineTo(-w, 0); s.lineTo(-w, sp); s.quadraticCurveTo(-w, sp + (ap - sp) * 0.62, 0, ap); s.quadraticCurveTo(w, sp + (ap - sp) * 0.62, w, sp); s.lineTo(w, 0); s.lineTo(L, 0); s.lineTo(L, h);
  if (jag) for (let k = 1; k < 16; k++) { const u = k / 16; s.lineTo(L - u * len, h - jag * (0.5 - 0.5 * Math.cos(u * Math.PI * 2)) * 0.12 + rng.range(-0.5, 0.35)); }
  s.lineTo(-L, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: false, curveSegments: 9 }); g.translate(0, 0, -0.75); return g;
}
// pointed rib between two points on the springing line; from/to (0..1) leave it broken
export function archRib(kit, mat, a, b, rise, th, from = 0, to = 1) {
  const N = 26, at = (t) => { const k = t < 0.5 ? t * 2 : (1 - t) * 2, e = 1 - Math.pow(1 - k, 1.75); return new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + rise * e * (1 + 0.12 * (k - 1)), a[2] + (b[2] - a[2]) * t); };
  const X = new THREE.Vector3(b[0] - a[0], 0, b[2] - a[2]).normalize(), side = new THREE.Vector3().crossVectors(X, new THREE.Vector3(0, 1, 0)), box = new THREE.BoxGeometry(1, 1, 1);
  for (let i = 0; i < N; i++) {
    const t0 = i / N, t1 = (i + 1) / N; if (t1 <= from || t0 >= to) continue;
    const p = at(t0), q = at(t1), d = q.clone().sub(p), l = d.length(); d.normalize(); const up = new THREE.Vector3().crossVectors(side, d);
    const m = new THREE.Matrix4().makeBasis(d, up, side), mid = p.add(q).multiplyScalar(0.5);
    kit.add(mat, box, m.clone().scale(new THREE.Vector3(l + 0.25, th, th * 0.8)).setPosition(mid));
    kit.add(mat, box, m.clone().scale(new THREE.Vector3(l + 0.2, th * 0.4, th * 1.35)).setPosition(mid.clone().addScaledVector(up, th * 0.35)));
  }
  box.dispose();
}
// the soot overlay draws its embers as thin contour lines; break them into smouldering spots
function smoulder(m) {
  const f = m.onBeforeCompile, k = m.customProgramCacheKey;
  m.onBeforeCompile = (sh, r) => { f(sh, r); sh.fragmentShader = sh.fragmentShader.replace('* emberK_ * 1.6;', '* emberK_ * 1.5 * smoothstep( 0.5, 0.85, ovN_( vOvlP_.xz * 5.0 ) ) * vec3( 1.0, 0.6, 0.4 );'); };
  m.customProgramCacheKey = () => k() + ':smoulder'; return m;
}
// blood moon: mottled disc in its own halo, fixed to the sky dome
function bloodMoon(kit, sky, dir, size) {
  const S = 256, rng = makeRng(17), N = fbm(S, S, 4, 5, rng), [c, x] = canvas(S), im = x.createImageData(S, S);
  for (let i = 0; i < S * S; i++) { const u = (i % S) / S * 2 - 1, v = ((i / S) | 0) / S * 2 - 1, q = Math.hypot(u, v), l = (0.45 + 0.55 * Math.sqrt(Math.max(0, 1 - q * q))) * (0.62 + 0.62 * N[i]); im.data.set([225 * l, 78 * l, 48 * l, 255 * Math.max(0, Math.min(1, (0.97 - q) * 40))], i * 4); }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const d = new THREE.Vector3(...dir).normalize().multiplyScalar(180), o = { transparent: true, fog: false, depthWrite: false };
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(size * 7, size * 7), new THREE.MeshBasicMaterial({ ...o, map: kit.tex(glowTex(0x9a2410)), blending: THREE.AdditiveBlending, opacity: 0.8 })), disc = new THREE.Mesh(new THREE.PlaneGeometry(size * 2, size * 2), new THREE.MeshBasicMaterial({ ...o, map: kit.tex(t) }));
  [halo, disc].forEach((m, i) => { m.position.copy(d); m.lookAt(0, 0, 0); m.renderOrder = -9 + i; m.frustumCulled = false; sky.add(m); });
}
// irregular lump of masonry (flat-shaded, for instancing)
function lump(rng, squash = 0.7) {
  const g = new THREE.BoxGeometry(1, squash, 0.8, 2, 2, 2).toNonIndexed(), p = g.attributes.position, seen = new Map();
  for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(2)).join(); if (!seen.has(k)) seen.set(k, [rng.range(-0.13, 0.13), rng.range(-0.1, 0.1), rng.range(-0.13, 0.13)]); const o = seen.get(k), l = Math.hypot(p.getX(i), p.getZ(i)); const c = 1 - Math.max(0, l - 0.5) * 0.5; p.setXYZ(i, p.getX(i) * c + o[0], p.getY(i) + o[1], p.getZ(i) * c + o[2]); }
  g.computeVertexNormals(); return g;
}
function instanced(kit, geo, mat, list) { if (!list.length) { geo.dispose(); return; } const o = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((m, i) => o.setMatrixAt(i, m)); o.computeBoundingSphere(); kit.obj(o); }

export function buildCathedral(kit, H) {
  const rng = kit.rng, real = glbReady('ruins');
  const e = env(kit, { sky: '#5a140a', ground: '#0c0604', spot: '#ff7030', seed: 7 });
  const soot = (amount) => ({ type: 'soot', amount });
  const mats = {
    floor: smoulder(pbrMaterial('marb', { color: 0xc8c0c0, worldUV: true, breakup: 0.45, normalScale: 1.2, overlay: soot(0.85) })),
    wall: pbrMaterial('brick', { color: 0xa89088, worldUV: true, breakup: 0.25, normalScale: 1.3, overlay: soot(0.6) }),
    pier: pbrMaterial('slab', { color: 0xc4b8b2, worldUV: true, breakup: 0.3, normalScale: 1.4, overlay: soot(0.3) }),
    dark: pbrMaterial('slab', { color: 0x8a7a74, worldUV: true, overlay: soot(0.5) }),
    slab: smoulder(pbrMaterial('slab', { color: 0xa89c98, worldUV: true, breakup: 0.25, overlay: soot(0.5) })),
    rubble: earthMaterial(kit, { seed: 31, dirt: [74, 64, 60], litter: [96, 78, 70], grass: [58, 50, 48], scale: 0.3 }),
    brick: Object.assign(pbrMaterial('brick', { color: 0xb08c7c, worldUV: true, breakup: 0.3, normalScale: 1.3 }), { flatShading: true }),
    ashlar: Object.assign(pbrMaterial('slab', { color: 0xa8988e, worldUV: true, breakup: 0.3, normalScale: 1.2 }), { flatShading: true }),
    wood: pbrMaterial('wood', { color: 0x7a6a62, worldUV: true, normalScale: 1.8, breakup: 0.4 }),
    iron: std({ color: 0x2a2220, metalness: 0.8, roughness: 0.5, envMap: e, flatShading: true }),
    gold: std({ color: 0xd89a40, metalness: 1, roughness: 0.3, envMap: e, envMapIntensity: 1.6, emissive: 0x401808 }),
    bronze: std({ color: 0x8a6436, metalness: 0.95, roughness: 0.36, envMap: e, envMapIntensity: 1.5, emissive: 0x1a0a04 }),
    stone: Object.assign(pbrMaterial('slab', { color: 0xa89a94, worldUV: true, overlay: soot(0.4) }), { flatShading: true }),
    bone: std({ color: 0xb8a888, roughness: 0.85 }),
    wax: std({ color: 0xd8c4a4, roughness: 0.9, emissive: 0x2a1408 }),
    cloth: std({ color: 0x5a1010, roughness: 0.95 }),
    glint: new THREE.MeshBasicMaterial({ map: kit.tex(glassTex(['#a01808', '#d04010', '#6a0a14', '#e08a20', '#3a0a2a', '#8a2a10'], 61, true)), color: 0xff9a50, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    pit: new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
  };
  kit.late(mats.floor);
  kit.add(mats.floor, new THREE.PlaneGeometry(2 * H + 120, 2 * H + 120), M(0, 0, 0, 0, 1, 1, 1, -HP));
  const sky = skyDome(kit, { top: '#0a0407', horizon: '#6a2012', moonEl: -1, clouds: 'rgba(74,26,22,0.6)', stars: 420, seed: 6 });
  bloodMoon(kit, sky, [0.42, 0.62, -0.72], 17);

  // ---- the ruin kit: pieces are collected per cluster (one instanced, culled draw per piece and cluster)
  const clusters = new Map(), RUIN = { tint: 0xc8bcb8, emissive: [0x2a1812, 0.5], rough: 1.7 };
  const put = (cluster, name, x, y, z, yaw, s, solid = true) => {
    if (!real) return;
    const k = cluster + '|' + name; if (!clusters.has(k)) clusters.set(k, []); clusters.get(k).push(M(x, y, z, yaw, s)); if (solid) ruinColliders(kit, name, x, y, z, yaw, s);
  };
  const fire = [], smokes = [], blocks = [], bricks = [], slabs = [];
  const torch = (x, y, z) => kit.torchSpots.push({ x, z, y, nx: 0, nz: 0, big: true });
  // loose masonry on a surface: count lumps around (x,z), denser toward the middle
  const scatter = (x, z, r, count, ground, sMin = 0.25, sMax = 0.9) => {
    for (let k = 0; k < count; k++) { const a = rng.range(0, 6.283), d = r * Math.pow(rng.next(), 0.7), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, s = rng.range(sMin, sMax) * (rng.next() < 0.15 ? 1.5 : 1);
      (rng.next() < 0.55 ? blocks : bricks).push(M(px, ground(px, pz) + s * 0.12, pz, rng.next() * 6.3, s * rng.range(0.8, 1.5), s, s, rng.range(-0.5, 0.5), rng.range(-0.5, 0.5))); }
  };
  const flat = () => 0;

  // ---- outer shell: storeys of broken wall all round, burning behind their windows
  if (real) {
    // [piece, half length at scale 1, turn that lays it along the wall]
    const LEN = { facadeA: [5.2, 0], facadeB: [5.4, 0], arcade: [5.3, 0], arcadeB: [5.1, 0], cross: [5.6, HP], tower: [4.5, HP], tall: [4.2, HP], low3: [9.0, 0] };
    const rows = [
      ['tower', 'facadeB', 'low3', null, 'low3', 'arcade', 'cross'],   // north: the choir and its apse stand in the gap
      ['arcade', 'cross', 'arcadeB', 'tall', 'low3', 'facadeB', 'tower', 'arcadeB'],
      ['arcade', 'tall', 'facadeA', 'arcadeB', 'cross', 'facadeB', 'low3', 'tower'],
      ['tall', 'facadeB', 'tower', 'low3', 'facadeA', 'arcade', 'tall', 'arcadeB'],
    ];
    rows.forEach((row, side) => {
      const sc = row.map((n) => (n === 'low3' ? 1.7 : n === 'arcadeB' ? 2.3 : 2.05)), total = row.reduce((t, n, i) => t + (n ? LEN[n][0] * 2 * sc[i] : 40), 0), gap = (2 * H + 12 - total) / row.length;
      let k = -H - 6; row.forEach((n, i) => {
        const w = n ? LEN[n][0] * 2 * sc[i] : 40, c = k + gap / 2 + w / 2; k += gap + w; if (!n) return;
        const out = H + 2.4 + rng.range(-0.3, 1.8), yaw0 = [0, Math.PI, HP, -HP][side], [x, z] = [[c, -out], [-c, out], [-out, -c], [out, c]][side];
        put('s' + side, n, x, -0.2, z, yaw0 + LEN[n][1] + (LEN[n][1] ? 0 : rng.next() < 0.5 ? Math.PI : 0), sc[i], false);
        const o = out + 5, [fx, fz] = [[c, -o], [-c, o], [-o, -c], [o, c]][side], tx = side < 2 ? 1 : 0;
        for (let q = -1; q <= 1; q++) { const j = q * w * 0.28 + rng.range(-1, 1), hh = rng.range(7, 13); fire.push([fx + tx * j, -1, fz + (1 - tx) * j, hh * 0.75, hh]); }
        if (i % 2) smokes.push([fx, 3, fz, 34, 56]);
      });
    });
    put('far', 'apse', -116, -1, -96, 2.4, 3.6, false); put('far', 'arcadeB', 112, -1, -118, 0.5, 4, false); put('far', 'arcadeB', -124, -1, 60, 1.2, 4.4, false); put('far', 'arcadeB', 124, -1, 84, -1.3, 4, false);
  } else perimeter(kit, { ...mats, relief: mats.wall }, { H, WH: 22, panels: false, windows: false });

  // ---- rubble slopes: the fallen vault lies in heaps you can climb; the great one leads up to the east gallery
  const hills = [], ground = (x, z) => hills.reduce((h, f) => Math.max(h, f(x, z)), 0);
  const heap = (x, z, r, h, seed, n) => { hills.push(hill(kit, mats.rubble, x, z, r, h, { seed, seg: 36, rings: 14, wobble: 0.06 })); const f = hills.at(-1); scatter(x, z, r * 1.05, n, f, 0.3, 1.15); return f; };
  const GX = 68, GZ = 4, GH = 4.5;   // the gallery
  heap(56, GZ, 21, GH, 1, 460); heap(-50, -26, 17, 3.5, 2.3, 330); heap(-46, 46, 15, 3.0, 4.1, 270); heap(40, 54, 14, 2.75, 5.2, 250); heap(48, -48, 13, 2.5, 0.7, 220);
  // screes against the foot of the walls (half of each lies outside)
  for (const [x, z, r, h] of [[-82, -60, 13, 3], [-81, 8, 12, 2.5], [-80, 74, 14, 3.25], [82, 44, 12, 2.75], [82, -34, 13, 3], [-22, 81, 12, 2.5], [24, 82, 13, 3], [62, 82, 11, 2.25], [62, -81, 12, 2.75], [-62, -81, 12, 2.5]]) heap(x, z, r, h, x + z, 70);
  // the east gallery: a surviving stretch of upper aisle, flush with the crown of the great heap
  // a stepped plinth on every open side: mobs steer straight at you, so nothing below high ground may be a sheer face
  for (let k = 0; k < 9; k++) { const h = GH - k * 0.5, x0 = GX - 7 - k * 1.05, hd = 17 + k * 1.05, w = H - 0.4 - x0, cx = x0 + w / 2;
    kit.add(k % 3 === 1 ? mats.dark : mats.slab, new THREE.BoxGeometry(w, k ? 0.5 : GH, hd * 2), M(cx, k ? h - 0.25 : h / 2, GZ)); kit.box(cx, GZ, w, hd * 2, h); }
  put('gal', 'low1', GX + 9, GH - 0.1, GZ + 11, HP, 1.15); put('gal', 'low1', GX + 9, GH - 0.1, GZ - 10, HP, 1.2); put('gal', 'chunkC', GX - 4.6, GH - 0.1, GZ - 12.5, HP, 0.8);
  for (const [z, n] of [[GZ - 15.6, 3], [GZ + 15.6, 3]]) for (let k = 0; k < n; k++) { const x = GX - 6 + k * 6.2; kit.add(mats.pier, new THREE.BoxGeometry(0.9, 1.3 + k * 0.5, 0.9), M(x, GH + 0.6 + k * 0.25, z)); kit.add(mats.dark, new THREE.BoxGeometry(1.2, 0.25, 1.2), M(x, GH + 1.3 + k * 0.5, z)); kit.box(x, z, 1.1, 1.1, GH + 1.4 + k * 0.5, GH); }

  // ---- the nave: surviving arcade bays, clerestory above them, and the pointed arches that no longer carry a roof
  const NX = 19, AH = 17, zs = [-48, -32, -16, 0, 16, 32, 48];
  const full = { '-1': [1, 1, 1, 1, 1, 0, 1], 1: [1, 1, 0, 0, 0, 1, 1] };
  for (const s of [-1, 1]) {
    zs.forEach((z, i) => { const up = full[s][i]; pier(kit, mats, s * NX, z, 1.5, AH, up ? { capital: false } : { broken: rng.range(2.4, 7) }); if (!up) scatter(s * NX, z, 4, 16, ground); });
    for (let i = 0; i < 6; i++) {
      const z = zs[i] + 8, a = full[s][i], b = full[s][i + 1]; if (!a || !b) continue;
      const jag = i === 2 || i === 4 ? 24 : 0; kit.add(mats.wall, arcadeBay(rng, 16, AH, jag), M(s * NX, 0, z, HP)); kit.box(s * NX, z, 1.5, 14, AH, AH * 0.8);
      kit.add(mats.dark, new THREE.BoxGeometry(2.0, 0.5, 15.8), M(s * NX, AH * 0.86, z));
      if (!jag) put('nave', 'low3', s * NX, AH - 0.5, z, HP + (i % 2 ? Math.PI : 0), 0.87, false);
    }
  }
  for (const [z, f, t] of [[-48, 0, 1], [-32, 0, 1], [-16, 0, 0.42], [0, 0, 0.3], [16, 0, 0.36], [48, 0, 1], [32, 0.66, 1]]) archRib(kit, mats.pier, [-NX, AH - 3, z], [NX, AH - 3, z], 15, 1.25, f, t);
  for (const [z, s] of [[-32, -1], [-32, 1], [-16, -1], [48, 1]]) archRib(kit, mats.pier, [s * NX, AH - 3, z], [s * (NX + 24), 6, z], 9, 0.9, 0, s > 0 ? 0.5 : 0.62);   // broken flyers

  // ---- the choir: raised, burning, in front of the shattered apse
  const CY = 2.5, CZ = -67, CW = 60, CD = 26, cf = CZ + CD / 2;
  kit.add(mats.slab, new THREE.BoxGeometry(CW, CY, CD), M(0, CY / 2, CZ)); kit.box(0, CZ, CW, CD, CY);
  kit.add(mats.floor, new THREE.PlaneGeometry(CW - 0.6, CD - 0.6), M(0, CY + 0.012, CZ, 0, 1, 1, 1, -HP));
  kit.add(mats.dark, new THREE.BoxGeometry(CW + 0.5, 0.4, CD + 0.5), M(0, CY - 0.4, CZ));
  for (let k = 0; k < 4; k++) { const h = CY - 0.5 * (k + 1), d = 1.15; kit.add(mats.slab, new THREE.BoxGeometry(26 + k * 2.3, h, (k + 1) * d), M(0, h / 2, cf + (k + 1) * d / 2)); kit.box(0, cf + (k + 1) * d / 2, 26 + k * 2.3, (k + 1) * d, h);
    for (const s of [-1, 1]) { kit.add(mats.slab, new THREE.BoxGeometry(d, h, 9), M(s * (CW / 2 + (k + 0.5) * d), h / 2, -62)); kit.box(s * (CW / 2 + (k + 0.5) * d), -62, d, 9, h); } }
  put('choir', 'apse', 0, CY - 0.4, -81, Math.PI / 4, 2.7, false); put('choir', 'arcade', -24, CY - 0.3, -80.5, 0, 1.9, false); put('choir', 'arcade', 24, CY - 0.3, -80.5, Math.PI, 1.9, false);
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const x = s * (14.6 + k * 2.6); if (rng.next() < 0.75) { kit.add(mats.pier, new THREE.BoxGeometry(0.55, 1.0, 0.55), M(x, CY + 0.5, cf - 0.5)); kit.add(mats.dark, new THREE.BoxGeometry(2.7, 0.25, 0.8), M(x, CY + 1.1, cf - 0.5)); kit.box(x, cf - 0.5, 2.7, 0.8, CY + 1.2, 0); } }
  const alt = P.altar(5); kit.place(alt, mats, M(0, CY, -69)); kit.box(0, -69, 5.6, 2.2, CY + 1.4); for (const [x, y, z] of alt.tips) kit.candleSpots.push([x, CY + y, -69 + z]);
  const org = P.organ(14, 12); kit.place(org, mats, M(-20, CY, -77.2)); kit.box(-20, -77.6, 15, 2.4, CY + 4);
  const cdl = P.candelabrum(2.4); for (const x of [-9, -5.5, 5.5, 9]) { kit.place(cdl, mats, M(x, CY, -65)); kit.cyl(x, -65, 0.35, CY + 2.4); for (const [a, b, c] of cdl.tips) kit.candleSpots.push([x + a, CY + b, -65 + c]); }
  put('choir', 'chunkB', 14, CY - 0.5, -60, 0.6, 1.1); put('choir', 'chunkA', -13.5, CY - 0.3, -59.5, 0, 0.62);
  for (const [x, z, w, h] of [[0, -76, 9, 13], [-7, -77, 6, 9], [7, -77, 6, 10], [15, -74, 5, 7.5], [22, -76, 6, 9], [-28, -70, 4, 6], [27, -64, 3, 4.5], [-10, -73, 3, 4.5]]) { fire.push([x, CY - 0.2, z, w, h]); fire.push([x + 1, CY - 0.2, z + 0.8, w * 0.6, h * 0.6]); scatter(x, z, w * 0.42, 9, () => CY, 0.3, 0.8); kit.cyl(x, z, Math.min(2.2, w * 0.3), CY + 1.2); }
  torch(0, CY + 4, -74); torch(16, CY + 3, -73); torch(-26, CY + 3, -68); torch(27, CY + 2.4, -64); smokes.push([0, CY + 7, -84, 34, 52], [20, CY + 5, -84, 22, 40]);

  // ---- craters: raised lips of broken paving round a burning hollow
  { const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), gr = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    gr.addColorStop(0, 'rgba(255,150,50,1)'); gr.addColorStop(0.16, 'rgba(190,52,12,1)'); gr.addColorStop(0.36, 'rgba(46,12,6,1)'); gr.addColorStop(0.62, 'rgba(10,6,5,0.98)'); gr.addColorStop(0.8, 'rgba(8,5,4,0.75)'); gr.addColorStop(1, 'rgba(8,5,4,0)'); x.fillStyle = gr; x.fillRect(0, 0, S, S);
    x.globalCompositeOperation = 'source-atop'; x.lineCap = 'round'; for (let k = 0; k < 46; k++) { let a = rng.range(0, 6.283), r = rng.range(8, 34), px = S / 2 + Math.cos(a) * r, py = S / 2 + Math.sin(a) * r; x.beginPath(); x.moveTo(px, py); for (let q = 0; q < 6; q++) { a += rng.range(-0.5, 0.5); r = rng.range(6, 15); px += Math.cos(a) * r; py += Math.sin(a) * r; x.lineTo(px, py); } x.strokeStyle = `rgba(255,${110 + rng.int(0, 60)},40,${rng.range(0.25, 0.8)})`; x.lineWidth = rng.range(0.6, 2.2); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; mats.pit.map = kit.tex(t); }
  const crater = (x, z, r) => {
    const lip = new THREE.LatheGeometry([[r + 2.6, -0.02], [r + 1.5, 0.2], [r + 0.5, 0.5], [r - 0.2, 0.46], [r - 1.1, 0.16], [r - 1.8, -0.02]].map(([a, b]) => new THREE.Vector2(a, b)), 40), p = lip.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.05 * Math.sin(a * 5 + x) + 0.03 * Math.sin(a * 11 + z); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); if (p.getY(i) > 0.1) p.setY(i, p.getY(i) * (0.75 + 0.35 * Math.sin(a * 7 + z))); } lip.computeVertexNormals();
    kit.add(mats.rubble, lip, M(x, 0, z)); kit.add(mats.pit, new THREE.CircleGeometry(r + 0.6, 40), M(x, 0.03, z, rng.next() * 6, 1, 1, 1, -HP));
    const n = Math.round(r * 2.6); for (let k = 0; k < n; k++) { const a = k / n * 6.283, d = r + 0.4; kit.cyl(x + Math.cos(a) * d, z + Math.sin(a) * d, 1.15, 0.4);
      for (let q = 0; q < 3; q++) { const b = a + rng.range(-0.15, 0.15), dd = r + rng.range(-0.6, 1.8), s = rng.range(0.3, 0.95); (q ? blocks : bricks).push(M(x + Math.cos(b) * dd, 0.28, z + Math.sin(b) * dd, -b + rng.range(-0.4, 0.4), s, s, s * 1.3, 0, rng.range(0.2, 0.9))); } }
    fire.push([x, -0.1, z, r * 0.62, r * 0.75], [x + r * 0.35, -0.1, z + r * 0.2, r * 0.32, r * 0.4], [x - r * 0.3, -0.1, z + r * 0.3, r * 0.28, r * 0.34]); torch(x, 1.6, z); smokes.push([x, 1.5, z, r * 1.4, r * 3.4]); kit.occupy(x, z, r + 3);
  };
  crater(5, -22, 5.5); crater(-34, 12, 4.4); crater(34, 28, 4.8); crater(-8, 62, 3.6);

  // ---- broken walls standing in the aisles and the nave (cover: shots pass through the window openings)
  for (const [n, x, z, yaw, s] of [
    ['low3', -40, -4, 0, 1], ['low3', 36, -20, 0, 1], ['low1', -30, 30, HP, 1], ['low1', 30, 42, 0, 1.05], ['low1', -62, 24, HP, 1.1], ['low1', -30, -40, HP, 1], ['low1', 60, -62, 0, 1.1],
    ['curve', -62, -10, 0, 1.15], ['curve', 58, 32, Math.PI, 1.1], ['porch', -62, 58, HP, 1.15], ['porch', 40, -66, 0, 1.0],
    ['tall', 34, 70, Math.PI, 1], ['cross', -34, 66, 0, 0.95], ['chunkA', 10, 34, 0, 0.75], ['chunkC', -11, -8, HP, 0.8], ['chunkB', 10, -36, 0, 1], ['chunkB', -9, 40, Math.PI, 0.9], ['chunkC', 27, 6, 0, 0.8], ['facadeB', -64, -48, HP, 1.1],
  ]) {
    if (real) { put('in' + (x < 0 ? 0 : 1), n, x, -0.12, z, yaw, s); for (const c of [-1, 1]) { const l = { low3: 9, low1: 4, curve: 4, cross: 5, facadeB: 5, porch: 4 }[n] ?? 2, al = Math.abs(Math.sin(yaw)) > 0.5 !== (n === 'cross' || n === 'tall'); scatter(x + (al ? 0 : c * l * s), z + (al ? c * l * s : 0), 2.4, 14, ground); } }
    else { const al = Math.abs(Math.sin(yaw)) > 0.5; kit.add(mats.wall, new THREE.BoxGeometry(al ? 1 : 6, 3, al ? 6 : 1), M(x, 1.5, z)); kit.box(x, z, al ? 1 : 6, al ? 6 : 1, 3); }
    kit.occupy(x, z, 5);
  }
  // slabs of vaulting half buried in the heaps
  for (const [x, z, n] of [[56, GZ, 16], [-50, -26, 12], [-46, 46, 9], [40, 54, 8], [48, -48, 7]]) for (let k = 0; k < n; k++) { const a = rng.range(0, 6.283), d = rng.range(3, 16), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (px > GX - 9 && Math.abs(pz - GZ) < 19) continue; const s = rng.range(1.2, 2.8); slabs.push(M(px, ground(px, pz) + 0.05, pz, rng.next() * 6.3, s * 1.3, s * 0.42, s, rng.range(-0.35, 0.35), rng.range(-0.35, 0.35))); }

  // ---- what fell: the great bell in its cracked paving, charred roof timbers, pews, saints
  kit.place(P.bell(2.4), mats, M(-7, 1.9, 14, 3.5, 1, 1, 1, 1.12, 0.22)); kit.cyl(-7, 14, 3.4, 4.4); kit.occupy(-7, 14, 7); scatter(-7, 14, 5.5, 34, flat, 0.2, 0.7);
  const bm = P.beam(14, 0.6);
  for (const [x, z, yaw, tilt] of [[12, 21, 0.9, 0.13], [-11.5, 1, 1.62, 0.1], [8.5, -6, 2.6, 0.16], [36, 10, 2.9, 0.3], [-34, -14, 0.6, 0.26], [-2, -44, 0.2, 0.08], [42, -42, 1.1, 0.24]]) {
    const y = ground(x, z) + 0.45 + Math.sin(tilt) * 5.5; kit.place(bm, mats, M(x, y, z, yaw, 1, 1, 1, 0, tilt));
    for (let s = -3; s <= 3; s++) { const px = x + Math.cos(yaw) * s * 2, pz = z - Math.sin(yaw) * s * 2, yy = y + Math.sin(tilt) * s * 2; kit.cyl(px, pz, 0.55, yy + 0.4, Math.max(0, yy - 0.45)); }
    fire.push([x + Math.cos(yaw) * 3, y + 0.3, z - Math.sin(yaw) * 3, 1.5, 2.2], [x - Math.cos(yaw) * 1.5, y - 0.1, z + Math.sin(yaw) * 1.5, 1.1, 1.5]); kit.occupy(x, z, 5);
  }
  const pew = P.pew(5), pewB = P.pew(4, true);
  for (const s of [-1, 1]) for (let r = 0; r < 5; r++) { const x = s * 9.5, z = 44 + r * 2.4, br = rng.next() < 0.4; if (rng.next() < 0.2) continue; kit.place(br ? pewB : pew, mats, M(x + rng.range(-0.5, 0.5), 0, z, rng.range(-0.2, 0.2), 1, 1, 1, br ? rng.range(-0.2, 0.2) : 0, br ? rng.range(-0.25, 0.25) : 0)); kit.box(x, z, 5, 0.7, 1.05); if (br) fire.push([x, 0.3, z, 1.3, 1.8]); }
  const ang = P.statue('angel', 1.2);
  const saints = [[-26, -50, 0], [26, -50, 0], [-74, 40, HP], [72, 64, -HP]];
  if (!stampKit(kit, 'angel', saints.map(([x, z, yaw]) => M(x, 1.1, z, yaw, 1.15)), { tint: 0xa89488, rough: 0.8, emissive: [0x2a1008, 0.4] })) for (const [x, z, yaw] of saints) kit.place(ang, mats, M(x, 0, z, yaw));
  else for (const [x, z] of saints) { kit.add(mats.stone, new THREE.BoxGeometry(2.4, 1.1, 2.4), M(x, 0.55, z)); kit.add(mats.dark, new THREE.BoxGeometry(2.8, 0.35, 2.8), M(x, 0.18, z)); }
  for (const [x, z] of saints) { kit.cyl(x, z, 1.3, 6); kit.occupy(x, z, 3); }

  // ---- fires on the floor (light sources) + stained glass, banners
  for (const [x, z, s] of [[22, -10, 1.2], [-26, -14, 1], [44, -8, 1], [-22, 46, 1.1], [-56, 34, 1], [52, 66, 1.1], [18, 52, 1], [-66, -66, 1.1], [30, -38, 1], [-70, 2, 0.9], [-44, 76, 1], [66, -20, 1], [70, 26, 1]]) {
    const y = ground(x, z); scatter(x, z, 1.9 * s, 14, ground, 0.3, 0.8); for (let k = 0; k < 5; k++) kit.add(mats.wood, new THREE.BoxGeometry(rng.range(1.6, 3), 0.22, 0.22), M(x + rng.range(-0.8, 0.8), y + 0.4, z + rng.range(-0.8, 0.8), rng.next() * 6, 1, 1, 1, 0, rng.range(-0.5, 0.5)));
    fire.push([x, y, z, 2.6 * s, 3.8 * s], [x + 0.8, y, z + 0.5, 1.7 * s, 2.3 * s], [x - 0.7, y, z - 0.4, 1.5 * s, 2.0 * s]); kit.cyl(x, z, 1.4 * s, y + 1.1); torch(x, y + 2.2, z); kit.occupy(x, z, 3);
  }
  torch(GX + 2, GH + 2.2, GZ); fire.push([GX + 3, GH, GZ + 1, 2, 2.8]); kit.cyl(GX + 3, GZ + 1, 0.9, GH + 1); scatter(GX + 3, GZ + 1, 1.3, 9, () => GH, 0.3, 0.7);
  const sh = P.shards(rng, 16, 2.2); for (let k = 0; k < 16; k++) kit.place({ glint: sh.glass }, mats, M(rng.range(-60, 60), 0.03, rng.range(-40, 70), rng.next() * 6));
  const ban = new THREE.MeshStandardMaterial({ map: kit.tex(bannerTex(['#6a100c', '#1c0504'], '#7a4418', 93, 'bell')), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1, emissive: 0x200604 }), bg = new THREE.PlaneGeometry(3, 9);
  for (const [s, z] of [[-1, -48], [1, -48], [-1, -32], [1, -32], [-1, 0], [1, 48], [-1, 16]]) kit.add(ban, bg, M(s * (NX - 1.75), 11, z, -s * HP));
  scatter(0, 0, 72, 420, ground, 0.12, 0.42);   // grit everywhere

  instanced(kit, lump(rng, 0.7), mats.ashlar, blocks); instanced(kit, lump(rng, 0.55), mats.brick, bricks); instanced(kit, lump(rng, 0.9), mats.ashlar, slabs);
  for (const [k, list] of clusters) stampKit(kit, 'ruins:' + k.split('|')[1], list, RUIN);
  smoke(kit, smokes, { a: 0x6a2410, b: 0x120a0a, opacity: 0.5 }); flames(kit, fire);
  return {
    spawnPoint: { x: 0, y: 0, z: 34 }, waxMat: mats.wax,
    lightingPalette: {
      background: 0x1a0806, fog: { color: 0x281618, density: 0.0085 }, hemi: { sky: 0xbcaeb2, ground: 0x54403a, intensity: 2.1 },
      key: { color: 0xffb6a0, intensity: 2.8, pos: [42, 62, -72] }, fill: { color: 0x8c8494, intensity: 1.1, pos: [-30, 24, 50] },
      torch: { color: 0xff7a2a, flame: 0xffa040, halo: 0xff7020, intensity: 60, range: 26 }, candle: 0xffa048,
      particles: { kind: 'embers', color: 0xff8a3a, count: 1100, size: 0.085 }, exposure: 1,
    },
  };
}
