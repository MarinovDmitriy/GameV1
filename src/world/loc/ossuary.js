// II. THE DROWNED OSSUARY — a flooded crypt. Sixty skull-banded piers carry real groin vaults over black shallows;
// four stone causeways cross the water to the drowned king's island under a mosaic dome with an open eye. All round runs a
// raised ambulatory, and behind its arches open the scanned chambers of a real brick crypt (St Pancras: an apse of
// three vaults on each axis, tomb chambers stacked with old ledger stones), with skull-filled loculi between them and
// bone galleries in the corners. Each quarter of the water hides an island of its own. Green-cyan witchlight.
// Levels: water floor 0 · causeways 0.5 · ambulatory 1.0 · king's island 1.5 · corner galleries 2.5 (all in 0.5 m steps)
import * as THREE from 'three';
import { M, parts, prep } from './kit.js';
import { pbrMaterial } from '../pbr.js';
import { ATLAS } from './art.js';
import { artMaterials, env, std, water, shaftMat } from './common.js';
import { bannerTex, runeTex } from './art.js';
import { autoTickMats } from './monastery.js';
import { stamp } from '../glbProps.js';
import { witchfire } from './witchfire.js';
import * as P from './props.js';

const W = 72, BAYW = 16, SPR = 7.5, R = 8, DOME = 24, DRUM = 17.5;   // wall line, bay, vault springing, vault radius, rotunda half, drum top
const LINES = [-72, -56, -40, -24, -8, 8, 24, 40, 56, 72];

// height of the groin vault over (x, z) — for chains and stalactites
function ceilAt(x, z) {
  if (Math.abs(x) < DOME && Math.abs(z) < DOME) return DRUM + 8 * Math.sqrt(Math.max(0, 1 - Math.max(Math.abs(x), Math.abs(z)) ** 2 / DOME ** 2));
  const f = (v) => { const t = (((v + 72) % BAYW) + BAYW) % BAYW / 8 - 1; return t * t; };
  return SPR + R * Math.sqrt(Math.max(0, 1 - Math.min(f(x), f(z))));
}
// Low-poly skull (0.3 m): cranium, cheeks, jaw; sockets, nose and teeth line darkened with vertex colours
function skullGeo() {
  const g = new THREE.SphereGeometry(0.15, 14, 11), p = g.attributes.position, col = new Float32Array(p.count * 3), v = new THREE.Vector3();
  const near = (x, y, z, r) => Math.max(0, 1 - Math.hypot(v.x - x, v.y - y, v.z - z) / r);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); v.z *= 1.18;
    const low = Math.max(0, -v.y / 0.15), front = Math.max(0, v.z / 0.177);
    v.x *= 1 - 0.3 * low; if (low > 0.2) v.z *= front > 0 ? 1 : 1 - 0.45 * low;
    v.y -= 0.05 * low * front;
    const eye = Math.max(near(0.058, 0.0, 0.15, 0.06), near(-0.058, 0.0, 0.15, 0.06)), nose = near(0, -0.05, 0.165, 0.035);
    v.z -= 0.075 * eye + 0.03 * nose;
    const teeth = front > 0.35 && v.y < -0.1 && v.y > -0.15 ? 0.45 : 0, k = (1 - Math.min(0.94, eye * 2.4 + nose * 2 + teeth)) * (0.72 + 0.28 * Math.min(1, (v.y + 0.2) / 0.25));
    p.setXYZ(i, v.x, v.y + 0.16, v.z); col.set([k, k * 0.98, k * 0.94], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}

// World-projected masonry needs flat facets: on smooth-shaded curves the projection axis flips between vertices and smears.
const facet = (g) => { const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); return n; };

export function buildOssuary(kit, H) {
  const rng = kit.rng;
  const e = env(kit, { sky: '#0c2422', ground: '#050a08', spot: '#60ffc0', seed: 4 });
  const art = artMaterials(kit, 'ossuary', { env: e, frescoGlow: 0.42, frescoTint: 0xb8d8cc, reliefTint: 0xd8e0d0, seed: 8 });
  const mats = {
    floor: pbrMaterial('moss', { color: 0x6a7a70, worldUV: true, breakup: 0.3, normalScale: 1.2, overlay: { type: 'wet', amount: 1 } }),
    wall: pbrMaterial('brick', { color: 0x8a9488, worldUV: true, breakup: 0.3, normalScale: 1.2, overlay: { type: 'wet', amount: 0.8 } }),
    dark: pbrMaterial('wall', { color: 0x7a8a82, worldUV: true, normalScale: 1.2, overlay: { type: 'wet', amount: 0.8 } }),
    slab: pbrMaterial('slab', { color: 0x8a9a92, worldUV: true, breakup: 0.25, overlay: { type: 'wet', amount: 0.7 } }),
    rib: pbrMaterial('slab', { color: 0x9aa89c, worldUV: true, breakup: 0.2 }),
    wood: pbrMaterial('wood', { color: 0x6a5a48, worldUV: true }),
    iron: std({ color: 0x22302c, metalness: 0.8, roughness: 0.5, envMap: e, flatShading: true }),
    gold: std({ color: 0x5aa088, metalness: 1, roughness: 0.35, envMap: e, envMapIntensity: 1.5, emissive: 0x0a2a20 }),   // verdigris bronze
    stone: Object.assign(pbrMaterial('slab', { color: 0x8a9690, worldUV: true }), { flatShading: true }),
    bone: std({ color: 0xc9bd98, roughness: 0.8, emissive: 0x0c120c }),
    wax: std({ color: 0xe0d4b4, roughness: 0.9, emissive: 0x2a1a0a }),
    frieze: art.frieze, relief: art.relief,
  };
  art.relief.emissive = new THREE.Color(0x0a1c16); art.frieze.emissive = new THREE.Color(0x081812);
  const mosaic = new THREE.MeshPhongMaterial({ map: art.fresco.map, normalMap: art.fresco.normalMap, normalScale: new THREE.Vector2(0.8, 0.8), specular: 0x50c0a0, shininess: 40, color: 0xc8e0d4, emissiveMap: art.fresco.map, emissive: 0x24382e, polygonOffset: true, polygonOffsetFactor: -2 });
  kit.late(mats.floor, mats.wall, art.fresco);
  const brz = P.brazier(0.8); brz.iron = parts([[brz.iron], [new THREE.CylinderGeometry(0.8, 0.45, 0.42, 8), M(0, 0.93, 0)]]);   // closed bowl
  const mound = facet(new THREE.SphereGeometry(1, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2));
  for (const [k, c] of [['rib', 0x14261e], ['wall', 0x0a1612], ['dark', 0x0a1814], ['slab', 0x07110e], ['stone', 0x0e221a]]) mats[k].emissive = new THREE.Color(c);   // the crypt never goes fully black
  const fires = [], SK = [], FM = [];   // skulls and long bones: one instanced draw each
  // repeated masonry (piers, arches, ribs) is instanced, not merged
  const inst = (mat, geo, ms) => { if (!ms.length) return; const im = new THREE.InstancedMesh(geo, mat, ms.length); ms.forEach((m, i) => im.setMatrixAt(i, m)); im.frustumCulled = false; kit.obj(im); };
  const skull = (x, y, z, yaw, s = 1, tilt = 0) => SK.push(M(x, y, z, yaw, s, s, s, tilt));
  const femur = (x, y, z, yaw, s = 1, tilt = 0) => FM.push(M(x, y, z, yaw, s, s, s, tilt));
  // a drift of bones: a dark mound bristling with long bones and skulls
  const heap = (x, y, z, r, n = Math.round(r * r * 14)) => {
    kit.add(mats.dark, mound, M(x, y - 0.05, z, rng.next() * 6, r, r * 0.42, r));
    for (let k = 0; k < n; k++) { const a = rng.next() * 6.283, d = Math.sqrt(rng.next()), h = 0.42 * r * Math.sqrt(Math.max(0, 1 - d * d)), px = x + Math.cos(a) * d * r, pz = z + Math.sin(a) * d * r; if (k % 4 === 0) skull(px, y + h - 0.06, pz, rng.next() * 6.283, rng.range(1.05, 1.25), rng.range(-0.5, 0.4)); else femur(px, y + h + 0.02, pz, rng.next() * 6.283, rng.range(1, 1.3), rng.range(-0.35, 0.35)); }
  };

  // ------------------------------------------------------------------ water floor, causeways, ambulatory
  kit.add(mats.floor, new THREE.PlaneGeometry(2 * H, 2 * H), M(0, 0, 0, 0, 1, 1, 1, -Math.PI / 2));
  const pool = water(kit, H, { color: 0x06201c, env: e, cover: 0.62, emissive: 0x021a14 });
  const deck = (cx, cz, w, d, h, mat = mats.slab) => { kit.add(mat, new THREE.BoxGeometry(w, h, d), M(cx, h / 2, cz)); kit.box(cx, cz, w, d, h); };
  // an uneven kerb of separate stones along an edge (a → b), each a little out of true
  const kerb = (x0, z0, x1, z1, y, { w = 0.55, h = 0.5, gap = 0.12 } = {}) => {
    const len = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(-(z1 - z0), x1 - x0);
    for (let t = 0; t < len - 0.3;) {
      const L = Math.min(rng.range(0.8, 1.7), len - t), k = (t + L / 2) / len;
      if (rng.next() > gap) kit.add(mats.dark, new THREE.BoxGeometry(L - 0.05, h, w), M(x0 + (x1 - x0) * k, y - h / 2 + rng.range(-0.03, 0.05), z0 + (z1 - z0) * k, yaw + rng.range(-0.03, 0.03), 1, 1, 1, rng.range(-0.03, 0.03), rng.range(-0.025, 0.025)));
      t += L;
    }
  };
  // causeways: island → ambulatory on the four axes, each broken once (the slabs lie tilted in the water)
  for (let q = 0; q < 4; q++) {
    const ax = q % 2 === 0, s = q < 2 ? 1 : -1, brk = [40, 48, 34, 46][q];
    const at = (t, o) => (ax ? [o, s * t] : [s * t, o]);
    for (const [a, b] of [[12.5, brk - 2.2], [brk + 2.2, 63.2]]) {
      const [cx, cz] = at((a + b) / 2, 0); deck(cx, cz, ax ? 5.4 : b - a, ax ? b - a : 5.4, 0.5);
      for (const o of [-2.75, 2.75]) { const p = at(a, o), r = at(b, o); kerb(p[0], p[1], r[0], r[1], 0.56); }
    }
    for (let k = 0; k < 5; k++) { const [x, z] = at(brk + rng.range(-1.6, 1.6), rng.range(-2.4, 2.4)); kit.add(mats.slab, new THREE.BoxGeometry(rng.range(1, 1.8), 0.35, rng.range(1, 1.8)), M(x, 0.1, z, rng.next() * 6, 1, 1, 1, rng.range(-0.25, 0.25), rng.range(-0.25, 0.25))); }
    // witchlight bowls on the causeway shoulders + candles along the kerb
    for (const [t, o] of [[27, 3.9], [56, -3.9]]) { const [x, z] = at(t, o); bowl(x, z); }
    for (let k = 0; k < 9; k++) { const t = 14 + k * 5.2; if (Math.abs(t - brk) < 3) continue; const [x, z] = at(t, (k % 2 ? 1 : -1) * 2.3); kit.candleSpots.push([x, null, z]); }
  }
  function bowl(x, z, y = 0) {   // stone plinth + iron bowl of green fire
    kit.add(mats.dark, facet(new THREE.CylinderGeometry(0.75, 0.95, 1.0, 8)), M(x, y + 0.5, z)); kit.place(brz, mats, M(x, y + 0.75, z));
    fires.push([x, y + 1.72, z]); kit.cyl(x, z, 0.95, y + 2.0); kit.torchSpots.push({ x, z, y: y + 2.5, nx: 0, nz: 0, big: true }); kit.occupy(x, z, 2);
  }
  // ambulatory ring (1.0) with one broad step (0.5) into the water; corner galleries (2.5) with two flights each
  for (const s of [-1, 1]) {
    deck(0, s * 72, 160, 16, 1.0); deck(s * 72, 0, 16, 128, 1.0);
    deck(0, s * 63.6, 128, 0.8, 0.5); deck(s * 63.6, 0, 0.8, 126.4, 0.5);
    kerb(-64, s * 64.1, 64, s * 64.1, 1.05, { h: 0.55, w: 0.6, gap: 0.05 }); kerb(s * 64.1, -64, s * 64.1, 64, 1.05, { h: 0.55, w: 0.6, gap: 0.05 });
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    deck(sx * 64.5, sz * 64.5, 15, 15, 2.5); kit.box(sx * 76, sz * 76, 8, 8, 15);
    for (const [k, h] of [[0, 2.0], [1, 1.5]]) { deck(sx * (56.55 - k * 0.9), sz * 68, 0.9, 6, h); deck(sx * 68, sz * (56.55 - k * 0.9), 6, 0.9, h); }
    // a third flight down to the water at the inner corner
    for (const [k, h] of [[0, 2.0], [1, 1.5], [2, 1.0], [3, 0.5]]) { const w = 4; deck(sx * (56.55 - k * 0.9), sz * 60.4, 0.9, w, h); }
    // bone parapet: a low wall crowned with skulls on the two inner edges
    for (const [x0, z0, x1, z1] of [[57.3, 62.8, 57.3, 65.0], [58.8, 57.3, 64.8, 57.3]]) {
      const cx = sx * (x0 + x1) / 2, cz = sz * (z0 + z1) / 2, w = Math.max(0.6, Math.abs(x1 - x0)), d = Math.max(0.6, Math.abs(z1 - z0));
      kit.add(mats.frieze, boxUV(w, 0.8, d), M(cx, 2.9, cz)); kit.add(mats.dark, new THREE.BoxGeometry(w + 0.15, 0.12, d + 0.15), M(cx, 3.33, cz)); kit.box(cx, cz, w, d, 3.4);
      for (let t = 0.2; t < Math.max(w, d) - 0.1; t += 0.36) skull(w > d ? cx - w / 2 + t : cx, 3.38, w > d ? cz : cz - d / 2 + t, (w > d ? (sz > 0 ? Math.PI : 0) : -sx * Math.PI / 2) + rng.range(-0.3, 0.3), rng.range(0.95, 1.15));
    }
  }

  // ------------------------------------------------------------------ piers + vaults
  function boxUV(w, h, d) {   // box whose sides carry the 4:1 skull frieze at its true size
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const f = Math.floor(i / 4), L = f < 2 ? d : w; uv.setXY(i, uv.getX(i) * L / (h * 4), uv.getY(i)); } return g;
  }
  const PR = 1.15, band = (() => { const h = SPR - 2.6, g = new THREE.CylinderGeometry(PR, PR * 1.04, h, 14, 1, true), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), uv.getY(i) * h / 1.8); return g; })();
  const pierParts = facet(parts([[new THREE.CylinderGeometry(1.75, 1.95, 0.7, 8), M(0, 0.35, 0, Math.PI / 8)], [new THREE.CylinderGeometry(1.4, 1.72, 0.45, 8), M(0, 0.92, 0, Math.PI / 8)], [new THREE.TorusGeometry(PR * 1.06, 0.14, 6, 16), M(0, 1.2, 0, 0, 1, 1, 1, Math.PI / 2)],
    [new THREE.TorusGeometry(PR * 1.02, 0.12, 6, 16), M(0, SPR - 1.45, 0, 0, 1, 1, 1, Math.PI / 2)], [new THREE.CylinderGeometry(1.75, PR, 1.0, 8), M(0, SPR - 0.9, 0, Math.PI / 8)], [new THREE.BoxGeometry(2.7, 0.4, 2.7), M(0, SPR - 0.2, 0)]]));
  const piers = [];
  for (const x of LINES.slice(1, -1)) for (const z of LINES.slice(1, -1)) if (!(Math.abs(x) === 8 && Math.abs(z) === 8)) piers.push([x, z]);
  for (const [x, z] of piers) {
    kit.cyl(x, z, 1.6, SPR + 6); kit.occupy(x, z, 3.2);
  }
  inst(mats.dark, pierParts, piers.map(([x, z]) => M(x, 0, z))); inst(mats.frieze, band, piers.map(([x, z]) => M(x, 1.2 + (SPR - 2.6) / 2, z, rng.int(0, 3) * 0.7)));
  // groin vaults: two crossing half-barrels per bay, UVs follow the arc so the mosaics don't stretch at the springing
  {
    const N = 14, pos = [], uv = [], idx = []; let base = 0;
    const patch = (x0, z0, S, yOf, ci, cj, cells, rot) => {
      for (let a = 0; a <= N; a++) for (let b = 0; b <= N; b++) {
        const u = a / N, v = b / N, su = -Math.cos(u * Math.PI), sv = -Math.cos(v * Math.PI);
        pos.push(x0 + (su + 1) / 2 * S, yOf(su, sv), z0 + (sv + 1) / 2 * S);
        let tu = u, tv = v; for (let r = 0; r < rot; r++) [tu, tv] = [tv, 1 - tu];
        const q = 0.006; uv.push((ci + q + tu * (cells - 2 * q)) / 4, 1 - (cj + q + tv * (cells - 2 * q)) / 4);
      }
      for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) { const p = base + a * (N + 1) + b, q = p + N + 1; idx.push(p, q, p + 1, q, q + 1, p + 1); }
      base += (N + 1) * (N + 1);
    };
    const groin = (su, sv) => SPR + R * Math.sqrt(Math.max(0, 1 - Math.min(su * su, sv * sv)));
    for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) {
      if (i >= 3 && i <= 5 && j >= 3 && j <= 5) continue;
      let ci, cj; do { ci = rng.int(0, 3); cj = rng.int(0, 3); } while (ci >= 2 && cj >= 2);
      patch(LINES[i], LINES[j], BAYW, groin, ci, cj, 1, rng.int(0, 3));
    }
    // the rotunda: a square mosaic dome (cloister vault) 48 m across, the great skull medallion at its crown
    patch(-DOME, -DOME, 2 * DOME, (su, sv) => DRUM + 8 * Math.sqrt(Math.max(0, 1 - Math.max(su * su, sv * sv))), ATLAS.medallion[0], ATLAS.medallion[1], 2, 0);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    if (g.attributes.normal.getY(Math.floor((N + 1) * (N + 1) / 2)) > 0) { for (let k = 0; k < idx.length; k += 3) [idx[k + 1], idx[k + 2]] = [idx[k + 2], idx[k + 1]]; g.setIndex(idx); g.computeVertexNormals(); }
    kit.mesh(g, art.fresco, null, 'vault');
  }
  // moulded arches on every bay line, diagonal ribs, bosses
  const arc = (r0, r1, d, seg = 14) => { const s = new THREE.Shape(); s.absarc(0, 0, r1, 0, Math.PI, false); s.absarc(0, 0, r0, Math.PI, 0, true); s.closePath(); const g = prep(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: seg })); g.translate(0, 0, -d / 2); g.isPrepared = true; return g; };
  const archA = arc(7.45, 8.15, 1.3), archB = arc(7.2, 7.6, 0.6);
  const diag = (() => { const pts = []; for (let k = 0; k <= 16; k++) { const a = k / 16 * Math.PI, c = -Math.cos(a) * 8; pts.push(new THREE.Vector3(c, SPR + R * Math.sin(a) - 0.12, c)); } const g = facet(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, 0.27, 5, false)); g.isPrepared = true; return g; })();
  const boss = prep(new THREE.IcosahedronGeometry(0.7, 1)); boss.isPrepared = true;
  const A = [], D = [], B = [];
  const inDome = (x, z) => Math.abs(x) < DOME - 1 && Math.abs(z) < DOME - 1;
  for (const l of LINES) for (let j = 0; j < 9; j++) {
    const c = LINES[j] + 8;
    for (const [x, z, yaw] of [[l, c, Math.PI / 2], [c, l, 0]]) { if (inDome(x, z)) continue; A.push(M(x, SPR, z, yaw)); }
  }
  for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const x = LINES[i] + 8, z = LINES[j] + 8; if (inDome(x, z)) continue; D.push(M(x, 0, z), M(x, 0, z, Math.PI / 2)); B.push(M(x, SPR + R - 0.35, z, 0, 1, 0.6, 1)); }
  inst(mats.rib, archA, A); inst(mats.dark, archB, A); inst(mats.rib, diag, D); inst(mats.bone, boss, B);
  // drum walls over the rotunda arches: spandrels, a skull frieze, a cornice of skulls
  const spandrel = (() => { const s = new THREE.Shape(), h = DRUM - SPR; s.moveTo(-8, 0); s.lineTo(-7.45, 0); s.absarc(0, 0, 7.45, Math.PI, 0, true); s.lineTo(8, 0); s.lineTo(8, h); s.lineTo(-8, h); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 1.1, bevelEnabled: false, curveSegments: 14 }); g.translate(0, 0, -0.55); return g; })();
  const fr = new THREE.PlaneGeometry(48, 1.5); { const uv = fr.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 8); }
  for (let q = 0; q < 4; q++) {
    const yaw = q * Math.PI / 2, f = (o, d) => [Math.sin(yaw) * d + Math.cos(yaw) * o, Math.cos(yaw) * d - Math.sin(yaw) * o];
    for (const o of [-16, 0, 16]) { const [x, z] = f(o, DOME); kit.add(mats.wall, spandrel, M(x, SPR, z, yaw)); }
    const [fx, fz] = f(0, DOME - 0.6); kit.add(mats.frieze, fr, M(fx, DRUM - 0.95, fz, yaw + Math.PI));
    for (const [y, w] of [[DRUM - 0.1, 0.9], [DRUM - 1.8, 0.5]]) { const [x, z] = f(0, DOME - 0.55 - w / 2); kit.add(mats.rib, new THREE.BoxGeometry(48, 0.3, w), M(x, y, z, yaw)); }
  }
  spandrel.dispose(); fr.dispose();
  // the eye of the dome: a stone ring, cold green light standing in it down to the king's island
  kit.add(mats.rib, facet(new THREE.TorusGeometry(3.4, 0.5, 6, 28)), M(0, DRUM + 7.75, 0, 0, 1, 1, 1, Math.PI / 2));
  kit.mesh(new THREE.CircleGeometry(3.3, 28), new THREE.MeshBasicMaterial({ color: 0x9affdc, fog: false }), M(0, DRUM + 7.7, 0, 0, 1, 1, 1, Math.PI / 2), 'eye');
  const shaft = shaftMat(kit, 0x58ffc0, 0.13), sg = new THREE.PlaneGeometry(9, DRUM + 7);
  for (let k = 0; k < 3; k++) kit.add(shaft, sg, M(0, (DRUM + 7) / 2 + 1.2, 0, k * Math.PI / 3));
  sg.dispose();

  // ------------------------------------------------------------------ the outer wall: chambers, loculi, responds
  // bays per side (centre offset along the wall): apse on the axis, tomb chambers at ±32, loculi elsewhere, reliefs in the corners
  const SIDES = [(o, d) => [o, -d, 0], (o, d) => [-o, d, Math.PI], (o, d) => [-d, -o, Math.PI / 2], (o, d) => [d, o, -Math.PI / 2]];   // yaw: local +z faces the hall
  const TH = 6.3, wallBay = (hole) => { const s = new THREE.Shape(); s.moveTo(-8, 0); s.lineTo(8, 0); s.lineTo(8, 16); s.lineTo(-8, 16); s.closePath(); if (hole) s.holes.push(hole); const g = new THREE.ExtrudeGeometry(s, { depth: 0.8, bevelEnabled: false, curveSegments: 12 }); g.translate(0, 0, -0.8); return g; };
  const hole = (w, y0, ys, top) => { const h = new THREE.Path(); h.moveTo(-w, y0); h.lineTo(-w, ys); h.bezierCurveTo(-w, ys + (top - ys) * 0.75, -w * 0.5, top, 0, top); h.bezierCurveTo(w * 0.5, top, w, ys + (top - ys) * 0.75, w, ys); h.lineTo(w, y0); h.closePath(); return h; };
  const surround = (w, ys, top, t, d) => { const s = new THREE.Shape(); s.moveTo(-w - t, 1); s.lineTo(-w - t, ys); s.bezierCurveTo(-w - t, ys + (top + t - ys) * 0.75, -(w + t) * 0.5, top + t, 0, top + t); s.bezierCurveTo((w + t) * 0.5, top + t, w + t, ys + (top + t - ys) * 0.75, w + t, ys); s.lineTo(w + t, 1); s.closePath(); s.holes.push(hole(w, 1, ys, top)); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 12 }); return g; };
  const gPlain = wallBay(null), gTomb = wallBay(hole(2.95, 0, 4.2, TH + 0.75)), gTombS = surround(2.95, 4.2, TH + 0.75, 0.55, 0.45), gApse = wallBay(hole(7.3, 0, 4.7, 5.5)), gApseS = surround(7.3, 4.7, 5.5, 0.4, 0.4);
  const respond = facet(parts([[new THREE.BoxGeometry(2.2, SPR, 0.9), M(0, SPR / 2, 0.45)], [new THREE.CylinderGeometry(0.62, 0.62, SPR - 2, 10), M(0, SPR / 2 + 0.4, 0.95)], [new THREE.BoxGeometry(2.8, 0.7, 1.9), M(0, 1.35, 0.9)], [new THREE.CylinderGeometry(0.95, 0.62, 0.8, 8), M(0, SPR - 0.8, 0.95)], [new THREE.BoxGeometry(2.7, 0.4, 1.9), M(0, SPR - 0.2, 0.9)]])); 
  const panel = new THREE.PlaneGeometry(4.6, 6.2), tombs = [], apses = [];
  const loculus = parts([[new THREE.BoxGeometry(9.6, 0.35, 1.0), M(0, 1.2, 0.5)], ...[0, 1, 2, 3, 4].map((k) => [new THREE.BoxGeometry(9.6, 0.16, 0.75), M(0, 2.1 + k * 0.95, 0.38)]), ...[-4.8, -1.6, 1.6, 4.8].map((x) => [new THREE.BoxGeometry(0.4, 5.0, 0.85), M(x, 3.5, 0.42)]), [new THREE.BoxGeometry(10.2, 0.5, 1.05), M(0, 6.2, 0.5)]]); const RS = [], LC = [];
  let ti = 0;
  SIDES.forEach((S, side) => {
    const place = (o, y, d) => { const [x, z, yaw] = S(o, W - d); return [x, y, z, yaw]; };   // d = metres in front of the wall
    const box = (o, w, d0, d1, top) => { const [x, z, yaw] = S(o, W - (d0 + d1) / 2), along = side < 2; kit.box(x, z, along ? w : d1 - d0, along ? d1 - d0 : w, top); return yaw; };
    for (let i = 0; i < 9; i++) {
      const o = -64 + i * 16, kind = o === 0 ? 'apse' : Math.abs(o) === 32 ? 'tomb' : Math.abs(o) === 64 ? 'end' : 'loculi';
      kit.add(mats.wall, kind === 'apse' ? gApse : kind === 'tomb' ? gTomb : gPlain, M(...place(o, 0, 0)));
      if (kind === 'tomb') {
        kit.add(mats.rib, gTombS, M(...place(o, 0, 0))); tombs.push(M(...place(o, 1.02, -0.55), 2.2));
        for (const s of [-1, 1]) { box(o + s * 5.5, 5, -8, 0, 15); box(o + s * 2.15, 1.7, -8, -1.6, 2.6); kit.add(mats.relief, panel, M(...place(o + s * 5.6, 4.6, 0.08), 0.6, 1, 1)); const c = place(o + s * 1.2, 0, -1.4); kit.candleSpots.push([c[0], 1.15, c[2]]); }
        const b = place(o, 0, -7.2); kit.torchSpots.push({ x: b[0], z: b[2], y: 3.0, nx: 0, nz: 0, big: true });
      } else if (kind === 'apse') {
        kit.add(mats.rib, gApseS, M(...place(o, 0, 0))); apses.push(M(...place(o, 1.06, -0.6), 1.75));
        // solid brick: the two piers between the vaults, the flanks, the old altar tables
        for (const s of [-1, 1]) { box(o + s * 2.95, 1.35, -8, -1.8, 15); box(o + s * 7.6, 1, -8, 0, 15); const b = place(o + s * 4.9, 0, -4.8); kit.torchSpots.push({ x: b[0], z: b[2], y: 2.6, nx: 0, nz: 0, big: true }); for (let k = 0; k < 3; k++) { const c = place(o + s * (0.9 + k * 0.35), 0, -1.6); kit.candleSpots.push([c[0], 1.15, c[2]]); } }
        const [lx, ly, lz, yaw] = place(o, 7.0, 0.12); kit.add(mats.relief, panel, M(lx, ly + 3.0, lz, yaw, 0.9, 0.9, 1));
      } else {
        box(o, 16, -8, 0, 15);
        if (kind === 'loculi') {
          const [x, y, z, yaw] = place(o, 0, 0), c = Math.cos(yaw), s = Math.sin(yaw), put = (lx, ly, lz) => [x + lx * c + lz * s, ly, z - lx * s + lz * c];
          LC.push(M(x, 0, z, yaw)); box(o, 10, 0, 0.9, 6.4);
          for (let r = 0; r < 4; r++) for (let q = 0; q < 3; q++) for (let k = 0; k < 7; k++) {
            const lx = -3.2 + (q - 0) * 3.2 + (k - 3) * 0.385 + rng.range(-0.03, 0.03), ly = 2.19 + r * 0.95;
            if ((r + q + side) % 3 === 0) { for (let b = 0; b < 6; b++) femur(...put(lx + (b % 3) * 0.128 - 0.128, ly + 0.05 + Math.floor(b / 3) * 0.12, 0.46), yaw + (b % 2) * Math.PI, 1.25); if (rng.next() < 0.5) { const p = put(lx, ly + 0.33, 0.4); skull(...p, yaw + rng.range(-0.3, 0.3)); } }
            else if (rng.next() < 0.93) { const p = put(lx, ly, 0.45 + rng.range(-0.04, 0.05)); skull(...p, yaw + rng.range(-0.3, 0.3), rng.range(1.1, 1.3), rng.range(-0.08, 0.08)); if (rng.next() < 0.45) { const p2 = put(lx + 0.18, ly + 0.36, 0.4); skull(...p2, yaw + rng.range(-0.4, 0.4), 1.1); } }
          }
          for (let k = 0; k < 4; k++) { const p = put(rng.range(-4.4, 4.4), 0, 0.82); kit.candleSpots.push([p[0], 1.45, p[2]]); }
        } else for (const s of [-1, 1]) kit.add(mats.relief, panel, M(...place(o + s * 3, 6.0, 0.08), 0.95, 0.95, 1));
      }
      // frieze band over everything, respond on the bay line + its torch
      const fg = new THREE.PlaneGeometry(16, 1.2), uv = fg.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setX(q, uv.getX(q) * 16 / 4.8);
      kit.add(mats.frieze, fg, M(...place(o, 7.9, 0.06))); fg.dispose();
      if (i > 0) { const l = o - 8; RS.push(M(...place(l, 0, 0))); box(l, 2.8, 0, 1.8, SPR); const y0 = Math.abs(l) > 56 ? 5 : 3.9; const t = place(l, 0, 1.75), n = [Math.sin(t[3]), Math.cos(t[3])]; if ((ti++) % 2 === 0) kit.torchSpots.push({ x: t[0], z: t[2], y: y0, nx: n[0], nz: n[1] }); }
    }
  });
  inst(mats.dark, respond, RS); inst(mats.dark, loculus, LC);
  for (const g of [gPlain, gTomb, gTombS, gApse, gApseS, panel]) g.dispose();
  const scan = { tint: 0xd8f0e2, emissive: [0x2a5a48, 0.55] };
  const scanned = stamp(kit, 'cryptTomb', tombs, scan) && stamp(kit, 'cryptApse', apses, scan);
  // brick shell behind the arches: closes the far end of the tomb chambers (scan is open there) — or the whole chamber without the scan
  for (const [list, w, h] of [[tombs, 6.4, TH + 1.4], [apses, 15.2, 6]]) for (const m of list) {
    const o = (g, l) => kit.add(mats.wall, g, m.clone().multiply(new THREE.Matrix4().makeScale(1 / m.getMaxScaleOnAxis(), 1 / m.getMaxScaleOnAxis(), 1 / m.getMaxScaleOnAxis())).multiply(l));
    o(new THREE.BoxGeometry(w, h, 0.4), M(0, h / 2, list === tombs ? (scanned ? -11.95 : -9) : -14));
    if (!scanned) { for (const s of [-1, 1]) o(new THREE.BoxGeometry(0.4, h, 14), M(s * w / 2, h / 2, -7)); o(new THREE.BoxGeometry(w, 0.4, 14), M(0, h, -7)); }
  }

  // ------------------------------------------------------------------ the king's island (rotunda)
  for (const [r, h] of [[12, 0.5], [9.5, 1.0], [7, 1.5]]) {
    kit.add(mats.slab, facet(new THREE.CylinderGeometry(r - 0.15, r, h, 40)), M(0, h / 2, 0)); kit.cyl(0, 0, r - 0.1, h);
    for (let k = 0, n = Math.round(r * 4.2); k < n; k++) { if (rng.next() < 0.06) continue; const a = k / n * Math.PI * 2; kit.add(mats.dark, new THREE.BoxGeometry(0.5, 0.5, 2 * Math.PI * r / n - 0.06), M(Math.cos(a) * (r - 0.2), h - 0.22 + rng.range(-0.02, 0.05), Math.sin(a) * (r - 0.2), -a + rng.range(-0.03, 0.03))); }
  }
  const disc = (x, y, z, r, yaw = 0) => { const g = new THREE.CircleGeometry(r, 36), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (ATLAS.medallion[0] + 0.02 + uv.getX(i) * 1.96) / 4, 1 - (ATLAS.medallion[1] + 0.02 + (1 - uv.getY(i)) * 1.96) / 4); kit.add(mosaic, g, M(x, y, z, yaw, 1, 1, 1, -Math.PI / 2)); g.dispose(); };
  disc(0, 1.52, 0, 6.5);
  kit.place(P.sarcophagus(3.4, 1.7), mats, M(0, 1.5, 0)); kit.box(0, 0, 3.8, 2.1, 2.9); kit.occupy(0, 0, 15);
  // floor candles in a ring r0..r1 round (x, z), only where the ground is no higher than maxY (never on top of a prop)
  const candles = (x, z, r0, r1, n, maxY) => { for (let k = 0; k < n; k++) { const a = rng.next() * 6.283, r = rng.range(r0, r1), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (kit.surface(px, pz) <= maxY + 0.01) kit.candleSpots.push([px, null, pz]); } };
  // skull pyramids at the four quarters, real skulls all of them
  const pyramid = (x, y, z, n, yaw = 0, s = 1.25) => { for (let l = 0; l < n; l++) for (let i = 0; i < n - l; i++) for (let j = 0; j < n - l; j++) { const u = (i - (n - l - 1) / 2) * 0.33 * s, v = (j - (n - l - 1) / 2) * 0.36 * s; skull(x + u * Math.cos(yaw) + v * Math.sin(yaw), y + l * 0.25 * s, z - u * Math.sin(yaw) + v * Math.cos(yaw), yaw + (i < (n - l) / 2 && j < (n - l) / 2 ? Math.PI : 0) + rng.range(-0.35, 0.35), s); } };
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const x = sx * 3.9, z = sz * 3.4; pyramid(x, 1.5, z, 4, 0); kit.box(x, z, 1.7, 1.8, 2.8); candles(x, z, 1.35, 1.7, 4, 1.5); }
  for (let k = 0; k < 34; k++) { const a = k / 34 * Math.PI * 2, r = k % 2 ? 11.2 : 8.7; if (Math.min(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))) < 0.22) continue; kit.candleSpots.push([Math.cos(a) * r, null, Math.sin(a) * r]); }
  const ring = new THREE.MeshBasicMaterial({ map: kit.tex(runeTex('rgba(70,255,190,0.95)')), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  kit.mesh(new THREE.PlaneGeometry(34, 34), ring, M(0, 0.07, 0, 0, 1, 1, 1, -Math.PI / 2), 'runeRing');
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) bowl(sx * 11.2, sz * 11.2);
  // four stone kings stand guard in the water at the corners of the rotunda
  const kings = [[17.5, 17.5], [-17.5, 17.5], [17.5, -17.5], [-17.5, -17.5]], kingM = kings.map(([x, z]) => M(x, -0.1, z, Math.atan2(-x, -z), 9.5));
  if (!stamp(kit, 'warrior', kingM, { tint: 0xb8d8c8, emissive: [0xa0ffdc, 0.45] })) { const st = P.statue('saint', 1.6); for (const [x, z] of kings) kit.place(st, mats, M(x, 0, z, Math.atan2(-x, -z))); }
  for (const [x, z] of kings) { kit.box(x, z, 3.0, 3.0, 9); kit.occupy(x, z, 4); }
  // water pours from the drum through broken lunettes: four falls
  const fallU = { uT: { value: 0 } }, fall = new THREE.MeshBasicMaterial({ color: 0x38d8a0, transparent: true, opacity: 0.85, fog: false, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  fall.onBeforeCompile = (sh) => {
    sh.uniforms.uT = fallU.uT; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vF_;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF_ = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uT; varying vec2 vF_;
      float fh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float fn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(fh(i), fh(i + vec2(1, 0)), f.x), mix(fh(i + vec2(0, 1)), fh(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float n = fn(vec2(vF_.x * 26.0, vF_.y * 5.0 + uT * 3.2)) * 0.6 + fn(vec2(vF_.x * 60.0, vF_.y * 14.0 + uT * 5.5)) * 0.4;
        diffuseColor.a *= (0.18 + 0.82 * smoothstep(0.3, 0.8, n)) * smoothstep(0.0, 0.18, vF_.x) * smoothstep(1.0, 0.82, vF_.x) * (0.35 + 0.65 * vF_.y); }`);
  };
  fall.customProgramCacheKey = () => 'ossfall'; fall.userData.tick = (t) => { fallU.uT.value = t; };
  const foam = new THREE.MeshBasicMaterial({ map: kit.tex(foamTex()), color: 0x8affdc, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false });
  for (const [x, z, yaw] of [[16, -22.9, 0], [-16, 22.9, 0], [22.9, 16, Math.PI / 2], [-22.9, -16, Math.PI / 2]]) {
    for (const [d, w] of [[0, 3.4], [0.3, 2.2]]) kit.add(fall, new THREE.PlaneGeometry(w, DRUM - 2), M(x + Math.sin(yaw) * d, (DRUM - 2) / 2, z + Math.cos(yaw) * d, yaw));
    kit.add(foam, new THREE.PlaneGeometry(5.5, 5.5), M(x, 0.085, z, 0, 1, 1, 1, -Math.PI / 2));
    kit.add(mats.dark, new THREE.BoxGeometry(3.4, 0.7, 1.3), M(x, DRUM - 2.1, z - 0, yaw)); kit.occupy(x, z, 3);
    for (let k = 0; k < 6; k++) { const a = rng.next() * 6.28, r = rng.range(1.2, 2.4), s = rng.range(0.3, 0.7); kit.add(mats.stone, new THREE.DodecahedronGeometry(s, 0), M(x + Math.cos(a) * r, 0.1, z + Math.sin(a) * r, a, 1.2, 0.7, 1)); }
  }

  // ------------------------------------------------------------------ the four quarters of the water
  const cof = P.coffin(false), cofO = P.coffin(true), cageS = P.cage(2.6, 0.9, false, 0, true);
  // ragged flagstone island: stacked, slightly turned polygon tiers around a pier
  const island = (cx, cz, tiers) => { for (const [r, h] of tiers) { kit.add(mats.slab, facet(new THREE.CylinderGeometry(r, r * 1.03, h, 9)), M(cx, h / 2, cz, h * 2)); kit.cyl(cx, cz, r * 0.97, h);
    for (let k = 0; k < r * 3; k++) { const a = rng.next() * 6.28, s = rng.range(0.35, 0.8); kit.add(mats.dark, new THREE.BoxGeometry(s * 1.6, 0.4, s), M(cx + Math.cos(a) * r * 0.99, h - 0.22, cz + Math.sin(a) * r * 0.99, -a + Math.PI / 2 + rng.range(-0.2, 0.2), 1, 1, 1, rng.range(-0.1, 0.1))); } } kit.occupy(cx, cz, tiers[0][0] + 1.5); };
  const tablets = [], angels = [];
  // NE — the counting floor: a bone mosaic round the pier, skull pyramids on its rim
  island(40, -40, [[9.5, 0.5], [7.2, 1.0]]); disc(40, 1.02, -40, 6.6, 0.4);
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + 0.3, x = 40 + Math.cos(a) * 5.3, z = -40 + Math.sin(a) * 5.3; pyramid(x, 1.0, z, 3 + (k % 2), -a + Math.PI / 2); kit.cyl(x, z, 0.85, 1.9 + (k % 2) * 0.3); candles(x, z, 1.0, 1.4, 3, 1.0); }
  bowl(30.8, -47.5);
  // NW — the lapidarium: ledger stones from the scan leaning back to back on broken walls
  island(-40, -40, [[10, 0.5]]);
  const ruin = (x, z, yaw, L = 10.4, h = 4.4) => {   // free-standing wall with tablets on both faces
    const ax = Math.abs(Math.sin(yaw)) < 0.5; const y0 = 0.5;
    for (const s of [0, Math.PI]) tablets.push(M(x + Math.sin(yaw + s) * 0.62, y0 - 0.05, z + Math.cos(yaw + s) * 0.62, yaw + s, 2.0));
    kit.add(mats.wall, new THREE.BoxGeometry(L, h - 0.35, 1.1), M(x, y0 + (h - 0.35) / 2, z, yaw));
    for (let t = -L / 2 + 0.4; t < L / 2; t += rng.range(0.7, 1.2)) kit.add(mats.dark, new THREE.BoxGeometry(rng.range(0.8, 1.3), rng.range(0.4, 1.1), 1.35), M(x + Math.cos(yaw) * t, y0 + h - 0.35, z - Math.sin(yaw) * t, yaw + rng.range(-0.08, 0.08), 1, 1, 1, 0, rng.range(-0.08, 0.08)));
    for (const s of [-1, 1]) { const px = x + Math.cos(yaw) * s * (L / 2 + 0.1), pz = z - Math.sin(yaw) * s * (L / 2 + 0.1); kit.add(mats.dark, new THREE.BoxGeometry(1.1, h + 0.6, 1.7), M(px, y0 + (h + 0.6) / 2, pz, yaw)); }
    kit.box(x, z, ax ? L + 1.2 : 4.4, ax ? 4.4 : L + 1.2, y0 + 1.6); kit.box(x, z, ax ? L + 1.2 : 1.6, ax ? 1.6 : L + 1.2, y0 + h); kit.occupy(x, z, 7);
  };
  ruin(-40, -45.4, 0); ruin(-34, -36, Math.PI / 2, 10.4, 3.9);
  bowl(-45.5, -36.5, 0.5); candles(-40, -40, 3, 9, 18, 0.5);
  // SW — the last ferry: coffins heaped on an island where an angel waits
  island(-40, 40, [[9.5, 0.5], [6, 1.0]]);
  for (const [x, z, yaw, y, o] of [[-46, 41, 0.3, 0.5, 0], [-44.9, 43.6, 1.2, 0.5, 1], [-35.6, 45.4, 2.0, 0.5, 0], [-34, 38, 0.1, 0.5, 1], [-37.5, 33.2, 1.4, 0.5, 0], [-41.8, 36.3, 0.8, 1.0, 0]]) { kit.place(o ? cofO : cof, mats, M(x, y, z, yaw, 1.15)); kit.cyl(x, z, 0.95, y + 0.52); }
  for (const [x, z] of [[-28, 49], [28, -49]]) angels.push([x, z, Math.atan2(-x, -z)]);
  for (const [x, z] of [[-44.2, 33.4], [-33.4, 42]]) { heap(x, 0.5, z, 1.7); }
  bowl(-47.5, 46.5);
  // SE — the drowned cells: standing cages and a fallen arch
  island(40, 40, [[9, 0.5]]);
  for (const [x, z] of [[45.5, 38], [43, 45.6], [35.4, 35], [36.2, 45]]) { kit.place(cageS, mats, M(x, 0.5, z, rng.next() * 6)); kit.cyl(x, z, 1.0, 3.5); }
  heap(39, 0.5, 34.4, 1.9); bowl(46.5, 33);
  for (const [x, z, yaw] of [[52, 28, 0.4], [28, 52, -0.5]]) {   // drowned doorways
    const c = Math.cos(yaw), s = Math.sin(yaw);
    for (const k of [-1, 1]) { const px = x + c * k * 2.7, pz = z - s * k * 2.7, h = k > 0 ? 5.2 : 3.6; kit.add(mats.dark, new THREE.BoxGeometry(1.3, h, 1.3), M(px, h / 2, pz, yaw)); kit.add(mats.rib, new THREE.BoxGeometry(1.7, 0.4, 1.7), M(px, h, pz, yaw)); kit.cyl(px, pz, 0.95, h); }
    kit.add(mats.dark, new THREE.BoxGeometry(5.2, 0.9, 1.2), M(x - c * 0.7, 1.5, z + s * 0.7 + 0.9, yaw, 1, 1, 1, 0, 0.42)); kit.box(x, z, 2.2, 2.2, 1.6); kit.occupy(x, z, 5);
  }
  if (!stamp(kit, 'cryptTablets', tablets, scan)) for (const m of tablets) for (let k = -2; k <= 2; k++) kit.place(P.grave(0, 1.3), mats, m.clone().multiply(M(k * 0.95, 0, 0.35, 0, 0.5)));
  const aM = angels.map(([x, z, yaw]) => M(x, 0.85, z, yaw, 1.15)); if (!stamp(kit, 'angel', aM, { tint: 0xa8c8b8, rough: 0.7, emissive: [0x1c4a3a, 0.35] })) for (const [x, z, yaw] of angels) kit.place(P.statue('angel'), mats, M(x, 0, z, yaw));
  for (const [x, z] of angels) { kit.add(mats.dark, facet(new THREE.CylinderGeometry(1.7, 2.0, 0.9, 8)), M(x, 0.45, z)); kit.cyl(x, z, 1.8, 5.5); kit.occupy(x, z, 4); for (let k = 0; k < 6; k++) kit.candleSpots.push([x + Math.cos(k) * 1.45, 1.1, z + Math.sin(k) * 1.45]); }
  // corner galleries: biers, open coffins and a wall of bones
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const cx = sx * 66, cz = sz * 66;
    for (let k = 0; k < 3; k++) { const x = cx + sx * (k * 2.6 - 3.2), z = cz + sz * 3.6; kit.place(k === 1 ? cofO : cof, mats, M(x, 2.5, z, rng.range(-0.1, 0.1), 1.2)); kit.box(x, z, 1.0, 2.4, 3.1); }
    pyramid(sx * 60, 2.5, sz * 70, 4); kit.box(sx * 60, sz * 70, 1.7, 1.8, 3.8); heap(cx + sx * 3.5, 2.5, cz - sz * 5, 1.2);
    bowl(sx * 66.5, sz * 62.5, 2.5); for (let k = 0; k < 5; k++) kit.candleSpots.push([cx + rng.range(-4, 4), null, cz + rng.range(-4, 4)]);
  }
  // scattered: slabs breaking the surface, bone drifts, coffins adrift (never on the causeways)
  const clear = (x, z, r) => Math.abs(x) > 5 + r && Math.abs(z) > 5 + r && Math.max(Math.abs(x), Math.abs(z)) < 61 && kit.free(x, z, r);
  const scatter = (n, r, fn) => { for (let k = 0, t = 0; k < n && t < 500; t++) { const x = rng.range(-60, 60), z = rng.range(-60, 60); if (!clear(x, z, r)) continue; fn(x, z); kit.occupy(x, z, r + 1); k++; } };
  scatter(16, 1.8, (x, z) => { const r = rng.range(1.4, 2.4), h = rng.range(0.25, 0.5); kit.add(mats.slab, facet(new THREE.CylinderGeometry(r, r * 1.08, h, rng.int(5, 7))), M(x, h / 2, z, rng.next() * 6)); kit.cyl(x, z, r * 0.92, h); if (rng.next() < 0.6) for (let c = 0; c < 3; c++) kit.candleSpots.push([x + rng.range(-1, 1), null, z + rng.range(-1, 1)]); });
  scatter(9, 1.8, (x, z) => { heap(x, 0, z, rng.range(1.5, 2.1)); kit.cyl(x, z, 1.4, 0.55); });
  scatter(6, 1.4, (x, z) => { kit.place(cof, mats, M(x, -0.12, z, rng.next() * 6, 1.1, 1.1, 1.1, rng.range(-0.08, 0.08), rng.range(-0.12, 0.12))); kit.cyl(x, z, 0.9, 0.45); });
  // iron and light overhead: hanging cages, bone chandeliers down the causeways
  const cageH = P.cage(2.2, 0.7, true, 7, true);
  for (let k = 0, t = 0; k < 14 && t < 200; t++) { const x = rng.range(-60, 60), z = rng.range(-60, 60), c = ceilAt(x, z); if (c < 13 || Math.hypot(x, z) < 12) continue; kit.place(cageH, mats, M(x, c - 9.6, z, rng.next() * 6)); k++; }
  const chY = 8.2;
  for (const [x, z] of [[0, 32], [0, -32], [32, 0], [-32, 0], [0, 48], [0, -48], [48, 0], [-48, 0], [-32, -32], [32, 32], [-32, 32], [32, -32]]) {
    const len = SPR + R - 0.8 - chY, ch = P.chandelier(1.9, len, 8); kit.place({ bone: ch.iron, wax: ch.wax }, mats, M(x, chY, z)); for (const [a, b, c] of ch.tips) { kit.candleSpots.push([x + a, chY + b, z + c]); } for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * 6.283; skull(x + Math.cos(a) * 1.9, chY - 0.12, z + Math.sin(a) * 1.9, Math.PI / 2 - a, 0.9); }
  }
  const cone = new THREE.ConeGeometry(0.3, 1, 5);
  for (let k = 0; k < 90; k++) { const x = rng.range(-W + 1, W - 1), z = rng.range(-W + 1, W - 1), L = rng.range(0.6, 2.4), c = ceilAt(x, z); if (inDome(x, z) && k % 3) continue; kit.add(mats.dark, cone, M(x, c - L / 2 + 0.1, z, rng.next() * 3, rng.range(0.6, 1.3), -L, rng.range(0.6, 1.3))); }
  cone.dispose();
  // banners of the bone order in the rotunda arches
  const ban = new THREE.MeshStandardMaterial({ map: kit.tex(bannerTex(['#163a32', '#06140f'], '#c9bd98', 91, 'skull')), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1, emissive: 0x04100c });
  const bg = new THREE.PlaneGeometry(2.4, 6.0);
  for (const s of [-1, 1]) for (const o of [-8, 8]) { kit.add(ban, bg, M(o, 11.4, s * 23.35, s > 0 ? Math.PI : 0)); kit.add(ban, bg, M(s * 23.35, 11.4, o, s > 0 ? -Math.PI / 2 : Math.PI / 2)); }
  bg.dispose();
  // every skull in the place: one instanced draw
  const boneLook = { tint: 0xe8f0dc, emissive: [0x2a3c30, 0.6] };
  if (!stamp(kit, 'skull', SK, boneLook)) inst(std({ color: 0xcfc4a2, roughness: 0.75, vertexColors: true, emissive: 0x101a12 }), skullGeo(), SK);
  if (!stamp(kit, 'femur', FM, boneLook)) inst(mats.bone, new THREE.CylinderGeometry(0.03, 0.03, 0.5, 5).rotateX(Math.PI / 2), FM);
  mound.dispose();

  witchfire(kit, fires);
  autoTickMats(kit, fall);
  return {
    spawnPoint: { x: 14, y: 0, z: 34 }, waxMat: mats.wax, waterMask: pool.mask,
    lightingPalette: {
      background: 0x030807, fog: { color: 0x0c2420, density: 0.013 }, hemi: { sky: 0x7c8a94, ground: 0x24302c, intensity: 2.5 },
      key: { color: 0xc8d8e8, intensity: 0.9, pos: [20, 40, -10] }, fill: { color: 0x6a4a30, intensity: 0.5, pos: [-30, 10, 20] },
      torch: { color: 0x5cf0b4, flame: 0x80ffd0, halo: 0x40f0b0, intensity: 44, range: 20 }, candle: 0xffb060,
      particles: { kind: 'wisps', color: 0x70ffc8, count: 260, size: 0.09 }, exposure: 1.05,
    },
  };
}
// soft ring of foam where a fall meets the water
function foamTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.35, 'rgba(255,255,255,0.35)'); g.addColorStop(0.5, 'rgba(255,255,255,0.5)'); g.addColorStop(0.62, 'rgba(255,255,255,0.12)'); g.addColorStop(0.8, 'rgba(255,255,255,0.2)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
}
