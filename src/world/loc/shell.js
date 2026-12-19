// Shared architecture for every location: floor, perimeter walls with a moulded plinth, clustered pilasters
// (with torch spots), carved relief panels + a continuous frieze band, lancet windows with light shafts, a rose
// window, and a groin-vaulted fresco ceiling with diagonal ribs and gilded bosses laid on the 16 m bay grid.
// Free-standing piers (pier()) and raised platforms with steps (platform()) are helpers the layouts use.
import * as THREE from 'three';
import { M, prep } from './kit.js';
import { ATLAS } from './art.js';

export const BAY = 16;

// Lancet shape with 0..1 UVs (glass) — base at y=0
export function lancetGeo(w, h) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h);
  s.quadraticCurveTo(w / 2, h + w * 0.55, 0, h + w * 0.95); s.quadraticCurveTo(-w / 2, h + w * 0.55, -w / 2, h); s.closePath();
  const g = new THREE.ShapeGeometry(s, 6); g.computeBoundingBox();
  const bb = g.boundingBox, uv = g.attributes.uv, pos = g.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) - bb.min.x) / (bb.max.x - bb.min.x), (pos.getY(i) - bb.min.y) / (bb.max.y - bb.min.y));
  return g;
}
// Inward-facing wall frames: k = position along the wall
export const WALLS = (H) => [
  (k) => ({ x: k, z: -H, nx: 0, nz: 1, yaw: 0 }),
  (k) => ({ x: -k, z: H, nx: 0, nz: -1, yaw: Math.PI }),
  (k) => ({ x: -H, z: -k, nx: 1, nz: 0, yaw: Math.PI / 2 }),
  (k) => ({ x: H, z: k, nx: -1, nz: 0, yaw: -Math.PI / 2 }),
];

// Octagonal pier: base, shaft, capital (+ collider). r = shaft radius.
export function pier(kit, mats, x, z, r, h, { capital = true, broken = 0 } = {}) {
  const shaft = new THREE.CylinderGeometry(r, r * 1.04, 1, 8).toNonIndexed(); shaft.computeVertexNormals();
  const hh = broken || h;
  kit.add(mats.pier, shaft, M(x, hh / 2, z, Math.PI / 8, 1, hh, 1));
  kit.add(mats.dark, new THREE.CylinderGeometry(r * 1.45, r * 1.6, 1.1, 8), M(x, 0.55, z, Math.PI / 8));
  kit.add(mats.dark, new THREE.CylinderGeometry(r * 1.3, r * 1.45, 0.3, 8), M(x, 1.25, z, Math.PI / 8));
  if (capital && !broken) { kit.add(mats.dark, new THREE.CylinderGeometry(r * 1.6, r * 1.05, 1.2, 8), M(x, h - 1.6, z, Math.PI / 8)); kit.add(mats.dark, new THREE.BoxGeometry(r * 3.2, 0.6, r * 3.2), M(x, h - 0.7, z)); }
  if (broken) for (let k = 0; k < 4; k++) kit.add(mats.dark, new THREE.DodecahedronGeometry(r * 0.35, 0), M(x + Math.cos(k * 1.7) * r, hh + 0.1, z + Math.sin(k * 1.7) * r, k, 1, 0.6, 1));
  kit.cyl(x, z, r * 1.35, Math.max(hh, 1.4)); kit.occupy(x, z, r + 3);
}
// Raised platform (stone block) with a flight of 0.5 m steps on side `dir` ('x+','x-','z+','z-'); returns top
export function platform(kit, mat, cx, cz, w, d, h, dirs = ['x-']) {
  kit.add(mat, new THREE.BoxGeometry(w, h, d), M(cx, h / 2, cz)); kit.box(cx, cz, w, d, h);
  const n = Math.round(h / 0.5);
  for (const dir of dirs) {
    const ax = dir[0] === 'x', sg = dir[1] === '+' ? 1 : -1, sw = ax ? Math.min(d, 4) : Math.min(w, 4);
    for (let s = 1; s < n; s++) {
      const off = (ax ? w : d) / 2 + (s - 0.5) * 0.9, sh = h - s * 0.5;
      const x = ax ? cx + sg * off : cx, z = ax ? cz : cz + sg * off, bw = ax ? 0.9 : sw, bd = ax ? sw : 0.9;
      kit.add(mat, new THREE.BoxGeometry(bw, sh, bd), M(x, sh / 2, z)); kit.box(x, z, bw, bd, sh);
    }
  }
  kit.occupy(cx, cz, Math.hypot(w, d) / 2 + 3);
  return h;
}

// Groin vault over the bay grid. skip(i,j) → leave a bay open (roof hole). cellFor(i,j) → [ci,cj] atlas cell.
// bays: optional explicit list [{ x0, z0, sx, sz, ci?, cj? }] (default: the full 16 m grid over ±H).
export function vault(kit, { H, WH, rise, mat, ribMat, bossMat, skip = () => false, rng, bays = null, transverse = true }) {
  const nb = (2 * H) / BAY, segs = 8, pos = [], uv = [], idx = [];
  const mid = nb / 2;
  if (!bays) {
    bays = [];
    for (let i = 0; i < nb; i++) for (let j = 0; j < nb; j++) {
      if (skip(i, j)) continue;
      const med = (i === mid - 1 || i === mid) && (j === mid - 1 || j === mid);
      bays.push({ x0: -H + i * BAY, z0: -H + j * BAY, sx: BAY, sz: BAY, ...(med ? { ci: ATLAS.medallion[0] + (i - mid + 1), cj: ATLAS.medallion[1] + (j - mid + 1), rot: 0 } : {}) });
    }
  }
  let vbase = 0;
  for (const bay of bays) {
    const { x0, z0, sx, sz } = bay;
    // medallion cells where given, else a random design cell (never the medallion block)
    let ci = bay.ci, cj = bay.cj; if (ci == null) { do { ci = rng.int(0, 3); cj = rng.int(0, 3); } while (ci >= 2 && cj >= 2); }
    const rot = bay.rot ?? rng.int(0, 3);
    for (let a = 0; a <= segs; a++) for (let b = 0; b <= segs; b++) {
      const u = a / segs, v = b / segs, su = 2 * u - 1, sv = 2 * v - 1;
      const y = WH + rise * Math.min(1 - su * su, 1 - sv * sv);
      pos.push(x0 + u * sx, y, z0 + v * sz);
      let tu = u, tv = v; for (let r = 0; r < rot; r++) [tu, tv] = [tv, 1 - tu];
      const e = 0.006;
      uv.push((ci + e + tu * (1 - 2 * e)) / 4, 1 - (cj + e + tv * (1 - 2 * e)) / 4);
    }
    for (let a = 0; a < segs; a++) for (let b = 0; b < segs; b++) {
      const p = vbase + a * (segs + 1) + b, q = p + segs + 1;
      idx.push(p, p + 1, q, q, p + 1, q + 1);   // wound so the face normal points down (seen from the floor)
    }
    vbase += (segs + 1) * (segs + 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  if (g.attributes.normal.getY(0) > 0) { idx.reverse(); g.setIndex(idx); g.computeVertexNormals(); }
  kit.mesh(g, mat, null, 'vault');
  // ribs: diagonal arcs per bay + bosses; transverse ribs on the grid lines
  const rib = (t0, t1) => { const pts = []; for (let k = 0; k <= 12; k++) { const t = k / 12, u = t0[0] + (t1[0] - t0[0]) * t, v = t0[1] + (t1[1] - t0[1]) * t, su = 2 * u - 1, sv = 2 * v - 1; pts.push(new THREE.Vector3(u * BAY, -0.15 + rise * Math.min(1 - su * su, 1 - sv * sv), v * BAY)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.34, 4, false); };
  const d1 = prep(rib([0, 0], [1, 1])), d2 = prep(rib([1, 0], [0, 1])); d1.isPrepared = d2.isPrepared = true;
  const boss = prep(new THREE.IcosahedronGeometry(0.75, 0)); boss.isPrepared = true;
  for (const { x0, z0, sx, sz } of bays) {
    const m = M(x0, WH, z0, 0, sx / BAY, 1, sz / BAY);
    kit.add(ribMat, d1, m); kit.add(ribMat, d2, m); kit.add(bossMat, boss, M(x0 + sx / 2, WH + rise - 0.5, z0 + sz / 2, 0, 1, 0.6, 1));
  }
  d1.dispose(); d2.dispose(); boss.dispose();
  if (transverse) for (let k = 1; k < nb; k++) {
    const c = -H + k * BAY;
    for (let s = 0; s < nb; s++) {
      if (!skip(k - 1, s) || !skip(k, s)) kit.add(ribMat, new THREE.BoxGeometry(1.0, 1.0, BAY), M(c, WH - 0.35, -H + s * BAY + BAY / 2));
      if (!skip(s, k - 1) || !skip(s, k)) kit.add(ribMat, new THREE.BoxGeometry(BAY, 1.0, 1.0), M(-H + s * BAY + BAY / 2, WH - 0.35, c));
    }
  }
}

// Perimeter: walls, plinth, pilasters (+torches), relief panels, frieze, lancets with shafts, rose window.
// mats: { wall, dark, pier, relief (panel), frieze, glass, frameMat, shaft } ; opt: { H, WH, windows, panels, rose, torchY, wallH }
export function perimeter(kit, mats, opt) {
  const { H, WH } = opt, wallH = opt.wallH ?? WH, walls = WALLS(H), T = 2;
  for (const [w, d, x, z] of [[H * 2 + 2 * T, T, 0, -H - T / 2], [H * 2 + 2 * T, T, 0, H + T / 2], [T, H * 2, -H - T / 2, 0], [T, H * 2, H + T / 2, 0]]) kit.add(mats.wall, new THREE.BoxGeometry(w, wallH + 1, d), M(x, (wallH + 1) / 2, z));
  // plinth (solid, so you can't clip into the wall decor) + cornice under the vault
  for (const f of walls.map((w) => w(0))) {
    const along = f.nx === 0, w = along ? 2 * H : 0.8, d = along ? 0.8 : 2 * H;
    kit.add(mats.dark, new THREE.BoxGeometry(w, 1.3, d), M(f.x + f.nx * 0.4, 0.65, f.z + f.nz * 0.4));
    kit.add(mats.dark, new THREE.BoxGeometry(along ? 2 * H : 0.5, 0.3, along ? 0.5 : 2 * H), M(f.x + f.nx * 0.65, 1.38, f.z + f.nz * 0.65));
    if (opt.cornice !== false) kit.add(mats.dark, new THREE.BoxGeometry(along ? 2 * H : 1.0, 0.7, along ? 1.0 : 2 * H), M(f.x + f.nx * 0.5, WH - 1.1, f.z + f.nz * 0.5));
    kit.box(f.x + f.nx * 0.4, f.z + f.nz * 0.4, w, d, 1.3);
  }
  // pilasters on the bay lines (clustered: square core + two engaged shafts), torches on every other one
  const pilGeo = prep(new THREE.BoxGeometry(2.2, wallH, 1.1)); pilGeo.isPrepared = true;
  const half = (() => { const g = new THREE.CylinderGeometry(0.42, 0.42, wallH, 8).toNonIndexed(); g.computeVertexNormals(); return g; })();
  let n = 0;
  for (const wall of walls) for (let k = -H + BAY; k <= H - BAY; k += BAY) {
    const f = wall(k), tx = -f.nz, tz = f.nx;
    kit.add(mats.pier, pilGeo, M(f.x + f.nx * 0.55, wallH / 2, f.z + f.nz * 0.55, f.yaw));
    for (const s of [-1, 1]) kit.add(mats.pier, half, M(f.x + f.nx * 1.1 + tx * s * 0.55, wallH / 2, f.z + f.nz * 1.1 + tz * s * 0.55));
    kit.add(mats.dark, new THREE.BoxGeometry(2.8, 1.6, 1.8), M(f.x + f.nx * 0.8, 0.8, f.z + f.nz * 0.8, f.yaw));
    const along = f.nx === 0; kit.box(f.x + f.nx * 0.85, f.z + f.nz * 0.85, along ? 2.8 : 1.7, along ? 1.7 : 2.8, wallH);
    if (n++ % 2 === 0) kit.torchSpots.push({ x: f.x + f.nx * 1.75, z: f.z + f.nz * 1.75, y: opt.torchY ?? 4.4, nx: f.nx, nz: f.nz });
  }
  pilGeo.dispose(); half.dispose();
  // bays: alternate relief panel / lancet window; frieze band all along each wall
  const panel = new THREE.PlaneGeometry(opt.panelW ?? 6.6, opt.panelH ?? 13.2), pw = opt.panelW ?? 6.6, ph = opt.panelH ?? 13.2;
  const glass = lancetGeo(3.2, 8.5), frame = lancetGeo(3.2, 8.5), shafts = [];
  let b = 0;
  for (const wall of walls) for (let k = -H + BAY / 2; k < H; k += BAY) {
    const f = wall(k), win = opt.windows && (b++ % 2 === 1) && Math.abs(k) > 10;
    if (!win && opt.panels !== false) kit.add(mats.relief, panel, M(f.x + f.nx * 0.06, (opt.panelY ?? 2.0) + ph / 2, f.z + f.nz * 0.06, f.yaw));
    else if (win) {
      const y0 = opt.winY ?? 8.5;
      kit.add(mats.glass, glass, M(f.x + f.nx * 0.08, y0, f.z + f.nz * 0.08, f.yaw));
      kit.add(mats.dark, frame, M(f.x + f.nx * 0.04, y0 - 0.4, f.z + f.nz * 0.04, f.yaw, 1.35, 1.08, 1));
      const top = new THREE.Vector3(f.x + f.nx * 0.3, y0 + 6, f.z + f.nz * 0.3), bottom = new THREE.Vector3(f.x + f.nx * 13, 0, f.z + f.nz * 13);
      const dir = top.clone().sub(bottom), len = dir.length(); dir.normalize();
      const tangent = new THREE.Vector3(-f.nz, 0, f.nx), normal = new THREE.Vector3().crossVectors(tangent, dir);
      for (const [ax, az] of [[tangent, normal], [normal, tangent.clone().negate()]]) shafts.push(new THREE.Matrix4().compose(top.clone().add(bottom).multiplyScalar(0.5), new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(ax, dir, az)), new THREE.Vector3(3.4, len, 1)));
      if (opt.panels !== false) kit.add(mats.relief, panel, M(f.x + f.nx * 0.06, 1.6 + 3, f.z + f.nz * 0.06, f.yaw, 1, 6 / ph, 1));   // short carved dado under the window
    }
  }
  panel.dispose(); glass.dispose(); frame.dispose();
  if (shafts.length && mats.shaft) { const sg = new THREE.PlaneGeometry(1, 1); for (const m of shafts) kit.add(mats.shaft, sg, m); sg.dispose(); }
  if (mats.frieze) {
    const fh = opt.friezeH ?? 2.6, fy = opt.friezeY ?? WH - 3.6;
    for (const f of walls.map((w) => w(0))) {
      const g = new THREE.PlaneGeometry(2 * H, fh), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (2 * H) / (fh * 4));
      kit.add(mats.frieze, g, M(f.x + f.nx * 0.05, fy, f.z + f.nz * 0.05, f.yaw)); g.dispose();
    }
  }
  if (opt.rose && mats.rose) {
    const y = opt.roseY ?? WH - 8;
    kit.add(mats.rose, new THREE.CircleGeometry(5.2, 28), M(0, y, -H + 0.1));
    kit.add(mats.dark, new THREE.TorusGeometry(5.5, 0.45, 5, 28), M(0, y, -H + 0.2));
    for (let k = 0; k < 8; k++) kit.add(mats.dark, new THREE.BoxGeometry(0.2, 5.2, 0.2), M(Math.cos(k / 8 * Math.PI) * 0, y, -H + 0.15, 0, 1, 1, 1, 0, k / 8 * Math.PI));
  }
}
