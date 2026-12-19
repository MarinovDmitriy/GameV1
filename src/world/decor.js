// Arena decor: lancet stained-glass windows with light shafts, rose window, saint statues with halos,
// sarcophagi, fallen columns & stumps, braziers, candles, tattered banners, hanging chains, rune ring.
// Everything is instanced (one draw call per part). Big pieces add colliders and "occupied" zones.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeRng } from '../core/rng.js';
import { stainedGlassTexture, roseWindowTexture, bannerTexture, runeRingTexture } from './textures.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const Q = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
const M = (p, q, s) => new THREE.Matrix4().compose(p, q, s);
function instanced(scene, geo, mat, mats) { const im = new THREE.InstancedMesh(geo, mat, mats.length); mats.forEach((m, i) => im.setMatrixAt(i, m)); scene.add(im); return im; }

// Wall slots: walls at ±H, slot positions along the wall = odd multiples of 5.
function wallFrames(H) {
  // [along, x, z, inward normal nx, nz, yaw] for each of the 4 walls
  const walls = [
    (k) => ({ x: k, z: -H, nx: 0, nz: 1, yaw: 0 }),
    (k) => ({ x: -k, z: H, nx: 0, nz: -1, yaw: Math.PI }),
    (k) => ({ x: -H, z: -k, nx: 1, nz: 0, yaw: Math.PI / 2 }),
    (k) => ({ x: H, z: k, nx: -1, nz: 0, yaw: -Math.PI / 2 }),
  ];
  return walls;
}

export function buildDecor(scene, { H, WH, stoneMat, darkMat, colliders, torchSpots, occupied, candleSpots }) {
  const rng = makeRng(4242), walls = wallFrames(H);
  const slot = { window: [-35, -15, 15, 35], statue: [-25, 25], banner: [-45, -5, 5, 45] };

  // ---------- lancet windows (pointed arch) + dark stone frames
  const lancet = (w, h) => {
    const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h);
    s.quadraticCurveTo(w / 2, h + w * 0.55, 0, h + w * 0.95); s.quadraticCurveTo(-w / 2, h + w * 0.55, -w / 2, h); s.closePath();
    const g = new THREE.ShapeGeometry(s, 6); g.computeBoundingBox();
    const bb = g.boundingBox, uv = g.attributes.uv, pos = g.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) - bb.min.x) / (bb.max.x - bb.min.x), (pos.getY(i) - bb.min.y) / (bb.max.y - bb.min.y));
    return g;
  };
  const glassMat = new THREE.MeshBasicMaterial({ map: stainedGlassTexture(), color: 0xd0c0d0, fog: false });
  const wins = [], frames = [], shafts = [];
  const shaftDir = new THREE.Vector3();
  for (const wall of walls) for (const k of slot.window) {
    const f = wall(k), y0 = 8.5;
    const pos = V3(f.x + f.nx * 0.08, y0, f.z + f.nz * 0.08);
    wins.push(M(pos, Q(0, f.yaw, 0), V3(1, 1, 1)));
    frames.push(M(V3(f.x + f.nx * 0.04, y0 - 0.4, f.z + f.nz * 0.04), Q(0, f.yaw, 0), V3(1.35, 1.08, 1)));
    // light shaft: from window centre down-inward to the floor
    const top = V3(f.x + f.nx * 0.3, y0 + 6, f.z + f.nz * 0.3), bottom = V3(f.x + f.nx * 13, 0, f.z + f.nz * 13);
    shaftDir.subVectors(top, bottom); const len = shaftDir.length(); shaftDir.normalize();
    const tangent = V3(-f.nz, 0, f.nx), normal = new THREE.Vector3().crossVectors(tangent, shaftDir);
    for (const [ax, az] of [[tangent, normal], [normal, tangent.clone().negate()]]) {
      const basis = new THREE.Matrix4().makeBasis(ax, shaftDir, az);
      shafts.push(new THREE.Matrix4().compose(top.clone().add(bottom).multiplyScalar(0.5), new THREE.Quaternion().setFromRotationMatrix(basis), V3(3.4, len, 1)));
    }
  }
  instanced(scene, lancet(3.2, 8.5), darkMat, frames);
  instanced(scene, lancet(3.2, 8.5), glassMat, wins);
  const shaftTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,255,255,0.0)'); g.addColorStop(0.15, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0.0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 256); const h = x.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, 'rgba(0,0,0,1)'); h.addColorStop(0.5, 'rgba(0,0,0,0)'); h.addColorStop(1, 'rgba(0,0,0,1)');
    x.globalCompositeOperation = 'destination-out'; x.fillStyle = h; x.fillRect(0, 0, 64, 256); return new THREE.CanvasTexture(c); })();
  instanced(scene, new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shaftTex, color: 0x9d86c8, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), shafts);

  // ---------- rose window on the north wall
  const rose = new THREE.Mesh(new THREE.CircleGeometry(5.2, 24), new THREE.MeshBasicMaterial({ map: roseWindowTexture(), color: 0xd8c8d8, fog: false }));
  rose.position.set(0, 19.5, -H + 1.25); scene.add(rose);
  const roseRing = new THREE.Mesh(new THREE.TorusGeometry(5.5, 0.45, 5, 24), darkMat); roseRing.position.copy(rose.position); scene.add(roseRing);

  // ---------- banners
  const bannerMats = [];
  for (const wall of walls) for (const k of slot.banner) {
    const f = wall(k); bannerMats.push(M(V3(f.x + f.nx * 0.7, 11.5, f.z + f.nz * 0.7), Q(0, f.yaw, 0), V3(2.6, 9, 1)));
  }
  instanced(scene, new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: bannerTexture(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1 }), bannerMats);

  // ---------- saint statues: plinth + one merged hooded figure (robe, shoulders, clasped hands, hood, face) + halo
  const plinths = [], figures = [], halos = [];
  for (const wall of walls) for (const k of slot.statue) {
    const f = wall(k), x = f.x + f.nx * 2, z = f.z + f.nz * 2, tx = -f.nz, tz = f.nx;
    plinths.push(M(V3(x, 0.6, z), Q(0, f.yaw, 0), V3(1.8, 1.2, 1.8)));
    figures.push(M(V3(x, 1.2, z), Q(0, f.yaw, 0), V3(1, 1, 1)));
    halos.push(M(V3(x - f.nx * 0.22, 4.25, z - f.nz * 0.22), Q(0, f.yaw, 0), V3(1, 1, 1)));
    colliders.push({ type: 'cyl', x, z, r: 1.15, top: 4.6 }); occupied.push([x, z, 2.5]);
    // two candles on the plinth's front corners, a few on the floor in front of it
    for (const sgn of [-1, 1]) candleSpots.push([x + f.nx * 0.68 + tx * 0.62 * sgn, 1.2, z + f.nz * 0.68 + tz * 0.62 * sgn, true]);
    for (let c = 0; c < 3; c++) { const d = rng.range(1.5, 2.1), o = rng.range(-1, 1); candleSpots.push([x + f.nx * d + tx * o, null, z + f.nz * d + tz * o, true]); }
  }
  instanced(scene, new THREE.BoxGeometry(1, 1, 1), darkMat, plinths);
  const part = (g, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { g.applyMatrix4(M(V3(x, y, z), Q(rx, ry, rz), V3(sx, sy, sz))); return g.index ? g.toNonIndexed() : g; };
  const figGeo = mergeGeometries([
    part(new THREE.CylinderGeometry(0.5, 0.78, 1.9, 8), 0, 0.95, 0),                 // robe skirt
    part(new THREE.CylinderGeometry(0.62, 0.5, 0.75, 8), 0, 2.25, 0, 0, 0, 0, 1, 1, 0.72),   // chest + shoulders
    part(new THREE.BoxGeometry(0.34, 0.5, 0.3), 0, 2.05, 0.4, -0.5),                // clasped hands
    part(new THREE.CylinderGeometry(0.2, 0.2, 0.9, 6), 0.3, 1.98, 0.3, 0.9, 0, 0.5),  // forearms meeting at the hands
    part(new THREE.CylinderGeometry(0.2, 0.2, 0.9, 6), -0.3, 1.98, 0.3, 0.9, 0, -0.5),
    part(new THREE.ConeGeometry(0.44, 1.0, 7), 0, 2.95, -0.04),                     // hood
    part(new THREE.IcosahedronGeometry(0.24, 0), 0, 2.78, 0.16, 0, 0, 0, 1, 1.15, 0.9), // bowed face
  ]);
  figGeo.computeVertexNormals();
  instanced(scene, figGeo, new THREE.MeshStandardMaterial({ color: 0x8f8a86, roughness: 0.9, flatShading: true }), figures);
  instanced(scene, new THREE.TorusGeometry(0.52, 0.045, 4, 20), new THREE.MeshBasicMaterial({ color: 0xd8a83c }), halos);

  // ---------- sarcophagi around the dais (cover, needs a jump)
  const sarcBase = [], sarcLid = [];
  for (const [x, z, alongX] of [[0, -12.5, true], [12.5, 0, false], [-12.5, 0, false], [0, 12.2, true]]) {
    const w = alongX ? 3.2 : 1.5, d = alongX ? 1.5 : 3.2;
    sarcBase.push(M(V3(x, 0.45, z), Q(), V3(w, 0.9, d)));
    sarcLid.push(M(V3(x, 0.98, z), Q(), V3(w + 0.25, 0.22, d + 0.25)));
    colliders.push({ type: 'box', minX: x - w / 2 - 0.12, maxX: x + w / 2 + 0.12, minZ: z - d / 2 - 0.12, maxZ: z + d / 2 + 0.12, top: 1.1 }); occupied.push([x, z, 3]);
  }
  instanced(scene, new THREE.BoxGeometry(1, 1, 1), stoneMat, sarcBase);
  instanced(scene, new THREE.BoxGeometry(1, 1, 1), darkMat, sarcLid);

  // ---------- fallen columns and broken stumps (+ rubble)
  const fallen = [], stumps = [], rubble = [];
  for (const [x, z, alongX] of [[-30, 8, true], [28, -12, false], [8, 32, true]]) {
    fallen.push(M(V3(x, 1.25, z), Q(alongX ? 0 : Math.PI / 2, 0, alongX ? Math.PI / 2 : 0), V3(1.25, 9, 1.25)));
    const hw = alongX ? 4.5 : 1.25, hd = alongX ? 1.25 : 4.5;
    colliders.push({ type: 'box', minX: x - hw, maxX: x + hw, minZ: z - hd, maxZ: z + hd, top: 2.5 }); occupied.push([x, z, 6]);
  }
  for (const [x, z, h] of [[-22, -30, 3.2], [33, 24, 4.5], [-35, 34, 2.4]]) {
    stumps.push(M(V3(x, h / 2, z), Q(0, rng.next(), 0), V3(1.5, h, 1.5)));
    colliders.push({ type: 'cyl', x, z, r: 1.6, top: h }); occupied.push([x, z, 4]);
    for (let k = 0; k < 7; k++) { const a = rng.range(0, Math.PI * 2), r = rng.range(1.8, 3.6), s = rng.range(0.15, 0.45); rubble.push(M(V3(x + Math.cos(a) * r, s * 0.6, z + Math.sin(a) * r), Q(rng.next() * 3, rng.next() * 3, 0), V3(s, s, s))); }
  }
  const colGeo = new THREE.CylinderGeometry(1, 1, 1, 8).toNonIndexed(); colGeo.computeVertexNormals();   // flat face normals → clean world-projected UVs
  instanced(scene, colGeo, stoneMat, [...fallen, ...stumps]);
  instanced(scene, new THREE.DodecahedronGeometry(1, 0), darkMat, rubble);

  // ---------- braziers at the dais corners (also light candidates)
  const bowls = [], stands = [], fires = [];
  for (const [x, z] of [[9.5, 9.5], [-9.5, 9.5], [9.5, -9.5], [-9.5, -9.5]]) {
    stands.push(M(V3(x, 0.55, z), Q(), V3(1, 1, 1))); bowls.push(M(V3(x, 1.25, z), Q(), V3(1, 1, 1)));
    for (let f = 0; f < 4; f++) { const a = f * 1.7 + rng.next(), r = f ? 0.35 : 0; const h = f ? rng.range(0.5, 0.8) : 1.0;
      fires.push(M(V3(x + Math.cos(a) * r, 1.45 + h / 2, z + Math.sin(a) * r), Q(rng.range(-0.15, 0.15), rng.next() * 3, rng.range(-0.15, 0.15)), V3(f ? 0.45 : 0.6, h, f ? 0.45 : 0.6))); }
    colliders.push({ type: 'cyl', x, z, r: 0.9, top: 1.5 }); occupied.push([x, z, 1.5]);
    torchSpots.push({ x, z, y: 2.2, nx: 0, nz: 0, big: true });
  }
  const iron = new THREE.MeshStandardMaterial({ color: 0x3a322c, metalness: 0.7, roughness: 0.5, flatShading: true });
  instanced(scene, new THREE.CylinderGeometry(0.14, 0.4, 1.1, 5), iron, stands);
  instanced(scene, new THREE.CylinderGeometry(0.95, 0.45, 0.5, 7, 1, true), iron, bowls);
  instanced(scene, new THREE.ConeGeometry(0.5, 1, 4), new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }), fires);
  for (const [x, z] of [[6.2, 6.2], [-6.2, 6.2], [6.2, -6.2], [-6.2, -6.2]]) for (let c = 0; c < 3; c++) candleSpots.push([x + rng.range(-0.5, 0.5), null, z + rng.range(-0.5, 0.5), false]);

  // ---------- candles (bodies instanced; flames are glow points added by lighting)
  // y = null -> stand on whatever surface is under the candle (never floating, never half off an edge)
  const surface = (x, z) => colliders.reduce((h, c) => ((c.type === 'box' ? x > c.minX + 0.1 && x < c.maxX - 0.1 && z > c.minZ + 0.1 && z < c.maxZ - 0.1 : Math.hypot(x - c.x, z - c.z) < c.r - 0.1) && (c.bottom ?? 0) <= h + 0.01 ? Math.max(h, c.top) : h), 0);
  for (const c of candleSpots) if (c[1] == null) c[1] = surface(c[0], c[2]);
  const candles = candleSpots.map(([x, y, z]) => { const h = rng.range(0.2, 0.55); return M(V3(x, y + h / 2, z), Q(), V3(0.07, h, 0.07)); });
  candleSpots.forEach((c, i) => { c[1] += candles[i].elements[5] * 1 + 0.08; });
  instanced(scene, new THREE.CylinderGeometry(1, 1, 1, 5), new THREE.MeshStandardMaterial({ color: 0xd9ccb0, roughness: 0.9, emissive: 0x2a1a08 }), candles);

  // ---------- hanging chains from the beams
  const chains = [];
  for (let k = 0; k < 26; k++) {
    const onX = rng.next() < 0.5, line = (rng.int(-3, 3)) * 15, along = rng.range(-55, 55), len = rng.range(3, 11);
    const x = onX ? along : line, z = onX ? line : along;
    if (Math.hypot(x, z) < 3) continue;
    chains.push(M(V3(x, WH - 1.2 - len / 2, z), Q(0, rng.next() * 3, 0), V3(0.06, len, 0.06)));
  }
  instanced(scene, new THREE.BoxGeometry(1, 1, 1), iron, chains);

  // ---------- rune ring on the floor around the dais
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(22, 22), new THREE.MeshBasicMaterial({ map: runeRingTexture(), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; scene.add(ring);
  return { runeRing: ring };
}
