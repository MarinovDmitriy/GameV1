// I. THE MONASTERY NAVE — a great cruciform church at violet dusk. Nave, choir and transepts stand 43 m high on moulded
// piers (cut from the supplied church model, see tools/pipeline/py/church_cut.py + glbProps CHURCH), stained glass
// throws coloured light across the crossing where the first bell hangs, a polygonal apse closes the raised choir.
// The four corners between the arms are low vaulted halls: the Scriptorium (NW), the Lady Chapel (NE), the
// Baptistery (SE) and the Breach (SW), where the vault came down and an oak grows on the rubble under open sky.
// Relief: choir +2 m (+3 m at the altar) on broad steps, nave aisles +0.45 m, tribune galleries at 1.8 m (stairs on
// every side; mobs can also leap up), the rubble hill 3.25 m.
//
// Colliders, light and candle spots are laid out here from constants and never depend on the models. This is the first
// location, so it is normally built BEFORE the GLBs arrive: plain stand-ins are shown and swapped when they load.
import * as THREE from 'three';
import { M, prep, parts } from './kit.js';
import { pbrMaterial } from '../pbr.js';
import { env, std, shaftMat, autoTick, skyDome, moon } from './common.js';
import { canvas, fbm, tex, reliefFrieze, bannerTex, runeTex } from './art.js';
import { flames, smoke } from './flames.js';
import { lightPools } from './dressing.js';
import { hill, earthMaterial } from './terrain.js';
import { CHURCH_KEYS, glbParts, whenGlb, stamp } from '../glbProps.js';
import { makeRng } from '../../core/rng.js';
import * as P from './props.js';

// --- plan (metres). s = distance from the crossing along an arm, t = across it
const C0 = 13.11, C1 = 24.92;             // arcade pier line, aisle outer pier line
const LINES = [C1, 38.69, 52.46, 66.23, 80], CHOIR = [C1, 40.86, 56.8], APSE = 56.8;
const NLINES = [C1, 40.86, 56.8, 68.4, 80];   // hall grid beside the choir / apse
const SPRING = 33.8, TOP = 43.7, LOW = 15.8;   // nave vault springing / crown, aisle vault crown
const LOD_DIST = 30;                      // m, beyond which modules use their decimated twins
const G = 1.8;                            // gallery height: 4 steps of 0.45; low enough that a ghoul's leap (even at 30 fps) clears the parapet
const ARMS = [
  { d: [0, 1], lines: LINES }, { d: [1, 0], lines: LINES }, { d: [-1, 0], lines: LINES }, { d: [0, -1], lines: CHOIR, choir: true },
];
const SUN = new THREE.Vector3(0.5, -1, -0.32);   // direction the dusk light falls through the glass
const yawTo = (nx, nz) => Math.atan2(-nx, -nz);  // module's nave side (-Z) turned to face (nx, nz)
const near = (a, b) => Math.abs(a - b) < 0.05;
const isBreach = (x, z) => x < -38 && z > 38;    // the collapsed 3×3 cells

export function buildMonastery(kit, H) {
  const rng = kit.rng;
  const e = env(kit, { sky: '#2a2248', ground: '#0d0a08', spot: '#ffb060' });
  const mats = {
    floor: pbrMaterial('floor', { color: 0x8a8694, worldUV: true, breakup: 0.3, normalScale: 1.3 }),
    hall: pbrMaterial('cloif', { color: 0xaca2a8, worldUV: true, breakup: 0.3, normalScale: 1.2 }),
    marb: pbrMaterial('marb', { color: 0x9a8c94, worldUV: true, breakup: 0.25 }),
    wall: pbrMaterial('slab', { color: 0xc8bcc4, worldUV: true, breakup: 0.3, normalScale: 0.9 }),
    slab: pbrMaterial('slab', { color: 0x9a929c, worldUV: true, breakup: 0.2 }),
    dark: pbrMaterial('slab', { color: 0x6e6874, worldUV: true, normalScale: 1.1 }),
    stone: Object.assign(pbrMaterial('slab', { color: 0xa89ea2, worldUV: true }), { flatShading: true }),
    earth: earthMaterial(kit, { seed: 12, dirt: [62, 54, 52], litter: [86, 62, 48], grass: [84, 88, 62] }),
    wood: pbrMaterial('wood', { color: 0x8a6448, worldUV: true, normalScale: 1.3 }),
    iron: std({ color: 0x2c2622, metalness: 0.8, roughness: 0.45, envMap: e, flatShading: true }),
    gold: std({ color: 0xd8a23c, metalness: 1, roughness: 0.32, envMap: e, envMapIntensity: 1.6, emissive: 0x3a2408 }),
    bronze: std({ color: 0x94703c, metalness: 0.92, roughness: 0.36, envMap: e, envMapIntensity: 1.5, emissive: 0x140a03 }),
    bone: std({ color: 0xcdbf9e, roughness: 0.85 }),
    wax: std({ color: 0xe0d2b4, roughness: 0.9, emissive: 0x2a1a08 }),
    cloth: std({ color: 0x461620, roughness: 0.95 }),
    void: new THREE.MeshBasicMaterial({ color: 0x07060a }),
    roof: pbrMaterial('slate', { color: 0x4a4658, worldUV: true }),
    shaftGold: shaftMat(kit, 0xc88a4c, 0.075), shaftVio: shaftMat(kit, 0x9a86e0, 0.16),
  };
  const box = (mat, x0, x1, z0, z1, top, bottom = 0) => { kit.add(mats[mat] ?? mat, new THREE.BoxGeometry(x1 - x0, top - bottom, z1 - z0), M((x0 + x1) / 2, (top + bottom) / 2, (z0 + z1) / 2)); };
  const solid = (mat, x0, x1, z0, z1, top, bottom = 0) => { box(mat, x0, x1, z0, z1, top, bottom); kit.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, top, bottom); };
  const plane = (mat, x0, x1, z0, z1, y = 0) => kit.add(mats[mat] ?? mat, new THREE.PlaneGeometry(x1 - x0, z1 - z0), M((x0 + x1) / 2, y, (z0 + z1) / 2, 0, 1, 1, 1, -Math.PI / 2));

  // ------------------------------------------------------------------ the shell: where every module goes
  const at = {};   // module key → [{ m, ...}]
  const put = (k, m) => (at[k] ??= []).push(m);
  const pierAt = (x, z, nx, nz) => { put('chPier', M(x, 0, z, yawTo(nx, nz))); };
  const windows = [];   // { x, z, nx, nz (inward), y, w, h, kind, v }
  const bays = [];      // triforium panels
  for (const { d: [dx, dz], lines, choir } of ARMS) {
    const px = -dz, pz = dx, pos = (s, t) => [dx * s + px * t, dz * s + pz * t];
    const ls = [C0, ...lines];
    for (const side of [-1, 1]) {
      const nx = -px * side, nz = -pz * side;
      for (let i = 0; i + 1 < ls.length; i++) {
        const s = (ls[i] + ls[i + 1]) / 2, L = ls[i + 1] - ls[i], [x, z] = pos(s, side * C0);
        put('chBay', M(x, 0, z, yawTo(nx, nz), L / 16, 1, 1));
        windows.push({ x: x - nx * 0.53, z: z - nz * 0.53, nx, nz, y: 20.9, w: 6.1 * L / 16, h: 16.8, kind: 'clere', v: windows.length });
        bays.push([x + nx * 0.3, z + nz * 0.3, nx, nz, L - 3.1]);
      }
      for (const s of lines) { const [x, z] = pos(s, side * C0); pierAt(x, z, nx, nz); kit.box(x, z, 4.3, 4.3, 40); }
      // the wall above the arcade (stops shots; nothing walks up there)
      const [ax, az] = pos(ls[0], side * C0), [bx, bz] = pos(lines.at(-1), side * C0);
      kit.box((ax + bx) / 2, (az + bz) / 2, Math.abs(bx - ax) + 1.2, Math.abs(bz - az) + 1.2, 40, 13.5);
    }
    for (let i = 0; i + 1 < ls.length; i++) { const [x, z] = pos((ls[i] + ls[i + 1]) / 2, 0); put('chNaveVault', M(x, 0, z, dx ? 0 : Math.PI / 2, (ls[i + 1] - ls[i]) / 16, 1, 1)); }
    for (const s of choir ? ls.slice(0, -1) : ls) { const [x, z] = pos(s, 0); put('chNaveArch', M(x, 0, z, dx ? 0 : Math.PI / 2)); }
  }
  put('chNaveVault', M(0, 0, 0, 0, 2 * C0 / 16, 1, 1));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { pierAt(sx * C0, sz * C0, -sx, 0); pierAt(sx * C0, sz * C0, 0, -sz); kit.box(sx * C0, sz * C0, 4.6, 4.6, 40); }
  put('chApse', M(0, 0, -APSE, Math.PI / 2));

  // low vaults: aisles + halls on one grid (nodes = fluted piers, edges = moulded arches)
  const nodes = new Map(), edges = new Map();
  const lowCell = (x0, x1, z0, z1) => {
    if (isBreach((x0 + x1) / 2, (z0 + z1) / 2) && Math.min(Math.abs(x0), Math.abs(x1)) > 38 && Math.min(z0, z1) > 38) return;
    put('chAisleVault', M((x0 + x1) / 2, 0, (z0 + z1) / 2, 0, (x1 - x0) / 16, 1, (z1 - z0) / 11.81));
    for (const z of [z0, z1]) edges.set(`x${x0.toFixed(1)}:${z.toFixed(1)}`, [(x0 + x1) / 2, z, x1 - x0, true]);
    for (const x of [x0, x1]) edges.set(`z${z0.toFixed(1)}:${x.toFixed(1)}`, [x, (z0 + z1) / 2, z1 - z0, false]);
  };
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const xs = [C0, ...LINES], zs = [C0, ...(sz < 0 ? NLINES : LINES)];
    for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < zs.length; j++) {
      if (sz < 0 && i === 0 && zs[j] > 56) continue;   // the apse has its own ambulatory
      const x = [sx * xs[i], sx * xs[i + 1]].sort((a, b) => a - b), z = [sz * zs[j], sz * zs[j + 1]].sort((a, b) => a - b);
      lowCell(x[0], x[1], z[0], z[1]);
    }
    for (const x of LINES) for (const z of sz < 0 ? NLINES : LINES) nodes.set(`${sx * x},${sz * z}`, [sx * x, sz * z]);
  }
  for (const [x, z, L, alongX] of edges.values()) {
    if (near(Math.abs(alongX ? z : x), C0) || near(Math.abs(alongX ? z : x), 80)) continue;   // the nave arcade / the outer wall have their own
    put('chAisleArch', M(x, 0, z, alongX ? Math.PI / 2 : 0, 1, 1, L / 11.7));
  }
  const stubs = [];
  for (const [x, z] of nodes.values()) {
    if (x < -39 && z > 39) { if (!(near(x, -80) || near(z, 80))) stubs.push([x, z]); continue; }   // inside the breach: broken stumps
    put('chAislePier', M(x, 0, z)); kit.cyl(x, z, 1.55, 16);
  }
  // outer walls: one niche-and-window module per cell
  const glassLow = ['120a', '84', '120b', '84', '120c', '84'];
  const wallBay = (x, z, L, nx, nz, blind = false) => {
    put('chAisleWall', M(x, 0, z, yawTo(nx, nz), L / 13.9, 1, 1));
    if (!blind) windows.push({ x: x - nx * 0.62, z: z - nz * 0.62, nx, nz, y: 2.0, w: 7.9 * L / 13.9, h: 12.2, kind: glassLow[windows.length % 6], low: true });
    else kit.add(mats.dark, new THREE.PlaneGeometry(8, 13), M(x - nx * 0.5, 7, z - nz * 0.5, Math.atan2(nx, nz)));
  };
  for (const s of [-1, 1]) {
    for (const sz of [-1, 1]) { const zs = [C0, ...(sz < 0 ? NLINES : LINES)]; for (let j = 0; j + 1 < zs.length; j++) if (!(s < 0 && sz > 0 && j > 1)) wallBay(s * 79.9, sz * (zs[j] + zs[j + 1]) / 2, zs[j + 1] - zs[j], -s, 0); }
    const xs = [C0, ...LINES];
    for (let i = 0; i + 1 < xs.length; i++) { if (!(s < 0 && i > 1)) wallBay(s * (xs[i] + xs[i + 1]) / 2, 79.9, xs[i + 1] - xs[i], 0, -1); if (i > 0) wallBay(s * (xs[i] + xs[i + 1]) / 2, -79.9, xs[i + 1] - xs[i], 0, 1); }
    // hall side of the apse: blind bays with solid masonry behind them, following the ambulatory's slant
    for (const [a, b] of [[56.8, 68.4], [68.4, 80]]) wallBay(s * (C1 + 0.2), -(a + b) / 2, b - a, s, 0, true);
    for (let z = 57.6; z < 80; z += 1.6) { const inner = z < 78 ? 24.2 - (z - 57.6) * 0.58 : 11; kit.box(s * (inner + 25.4) / 2, -z - 0.8, 25.4 - inner, 1.6, 40); }
  }
  // masonry skin behind the niches (closes every sliver of daylight; open along the breach)
  box('wall', -H - 3, H + 3, -H - 4, -H - 2.2, 17); box('wall', H + 2.2, H + 4, -H - 3, H + 3, 17);
  box('wall', -38, H + 3, H + 2.2, H + 4, 17); box('wall', -H - 4, -H - 2.2, -H - 3, 38, 17);

  // great end walls (south, east, west): a giant traceried window over a dressed wall
  const endWall = (nx, nz, tex, W, hh, y0) => {
    const cx = -nx * 80, cz = -nz * 80, yaw = Math.atan2(nx, nz), hw = W * 0.47, sp = y0 + hh * 0.62, top = y0 + hh * 0.975;
    const sh = new THREE.Shape(); sh.moveTo(-14, 0); sh.lineTo(14, 0); sh.lineTo(14, TOP + 1); sh.lineTo(-14, TOP + 1); sh.closePath();
    const lancet = (k) => { const w = hw + k, h = new THREE.Path(); h.moveTo(-w, y0 + 0.3 - k); h.lineTo(w, y0 + 0.3 - k); h.lineTo(w, sp); h.quadraticCurveTo(w * 0.98, sp + (top - sp) * 0.66, 0, top + k * 1.3); h.quadraticCurveTo(-w * 0.98, sp + (top - sp) * 0.66, -w, sp); h.closePath(); return h; };
    sh.holes.push(lancet(0.9)); kit.add(mats.wall, new THREE.ExtrudeGeometry(sh, { depth: 1.2, bevelEnabled: false, curveSegments: 10 }), M(cx - nx * 1.2, 0, cz - nz * 1.2, yaw));
    for (const [k, k2, o] of [[0.95, 0.45, 0.28], [0.5, 0, -0.35]]) {   // stepped moulded reveal
      const ring = new THREE.Shape(lancet(k).getPoints(10)); ring.holes.push(lancet(k2));
      kit.add(mats.stone, new THREE.ExtrudeGeometry(ring, { depth: 0.6, bevelEnabled: false, curveSegments: 10 }), M(cx + nx * (o - 0.6), 0, cz + nz * (o - 0.6), yaw));
    }
    windows.push({ x: cx - nx * 0.9, z: cz - nz * 0.9, nx, nz, y: y0, w: W, h: hh, kind: tex, big: true });
  };
  endWall(0, -1, '120b', 17, 26.5, 12.5); endWall(-1, 0, '126a', 14, 27, 11.5); endWall(1, 0, '120a', 17, 26.5, 12.5);

  // triforium: a gilded relief frieze between the arcade and the clerestory
  const F = reliefFrieze('monastery', 14); for (const t of [F.map, F.normalMap, F.ormMap]) kit.tex(t);
  mats.frieze = new THREE.MeshPhongMaterial({ map: F.map, normalMap: F.normalMap, normalScale: new THREE.Vector2(1.4, 1.4), specularMap: F.ormMap, specular: 0xffc070, shininess: 28, color: 0xffffff, emissiveMap: F.map, emissive: 0x3a3034 });
  for (const [x, z, nx, nz, L] of bays) {
    const g = new THREE.PlaneGeometry(L, 3.0), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * L / 12);
    kit.add(mats.frieze, g, M(x, 18.0, z, Math.atan2(nx, nz)));
    box('stone', x - (nz ? L / 2 : 0.18), x + (nz ? L / 2 : 0.18), z - (nx ? L / 2 : 0.18), z + (nx ? L / 2 : 0.18), 19.85, 19.5);
  }

  // ------------------------------------------------------------------ floors and relief
  plane('floor', -C1, C1, -H, H); plane('floor', -H - 2, -C1, -C1, C1); plane('floor', C1, H + 2, -C1, C1);
  plane('marb', C1, H + 2, -H - 2, -C1); plane('hall', -H - 2, -C1, -H - 2, -C1); plane('hall', C1, H + 2, C1, H + 2); plane('earth', -H - 30, -C1, C1, H + 30);
  // choir: four broad steps the full width of the church, then the altar dais inside the apse
  for (let i = 0; i < 4; i++) {
    const top = 0.5 * (i + 1), z1 = -48.5 - 1.25 * i, w = C1 + 0.8 + 1.2 * (3 - i);
    solid('slab', -w, w, -57.2, z1, top);
    if (i === 3) { solid('slab', -C1, C1, -H - 0.2, -57.2, top); plane('marb', -C1, C1, -H, z1 - 0.9, top + 0.012); }
  }
  solid('slab', -8, 8, -69, -57.4, 2.5); solid('slab', -7, 7, -68, -58.6, 3.0); plane('marb', -6.5, 6.5, -67.5, -59.1, 3.012);
  // nave aisles stand one kerb above the nave
  for (const s of [-1, 1]) { const x = [s * 12.2, s * 26.1].sort((a, b) => a - b); solid('slab', x[0], x[1], 27.2, H, 0.45); }
  // the Scriptorium floor (one step up)
  solid('slab', -69, -27.6, -79.4, -27.2, 0.45);

  // galleries: solid tribunes with an arcaded face, a parapet and stairs
  const arcade = (() => {   // 2 m of blind arcade (two pointed niches), G high; and of pierced parapet, knee high
    const mk = (W, Ht, n, m0, sill, dep) => { const sh = new THREE.Shape(); sh.moveTo(-W / 2, 0); sh.lineTo(W / 2, 0); sh.lineTo(W / 2, Ht); sh.lineTo(-W / 2, Ht); sh.closePath();
      for (let k = 0; k < n; k++) { const c = -W / 2 + (k + 0.5) * W / n, w = W / n / 2 - m0, h = new THREE.Path(), a = Ht - 0.22, sp = a - w * 1.3; h.moveTo(c - w, sill); h.lineTo(c + w, sill); h.lineTo(c + w, sp); h.quadraticCurveTo(c + w * 0.95, sp + (a - sp) * 0.7, c, a); h.quadraticCurveTo(c - w * 0.95, sp + (a - sp) * 0.7, c - w, sp); h.closePath(); sh.holes.push(h); }
      const g = prep(new THREE.ExtrudeGeometry(sh, { depth: dep, bevelEnabled: false, curveSegments: 4 })); g.isPrepared = true; return g; };
    return { face: mk(2, G - 0.25, 2, 0.13, 0.3, 0.28), rail: mk(2, 0.85, 4, 0.07, 0.12, 0.2) };
  })();
  // dress a vertical face from a→b (outward normal nx,nz); rails: parapet on top
  const dress = (ax, az, bx, bz, nx, nz, rail) => {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 2)), yaw = Math.atan2(nx, nz);
    for (let k = 0; k < n; k++) {
      const x = ax + (bx - ax) * (k + 0.5) / n, z = az + (bz - az) * (k + 0.5) / n;
      kit.add(mats.stone, arcade.face, M(x + nx * 0.02, 0, z + nz * 0.02, yaw, L / n / 2, 1, 1));
      if (rail) kit.add(mats.stone, arcade.rail, M(x - nx * 0.05, G, z - nz * 0.05, yaw, L / n / 2, 0.38, 1));
    }
    const cx = (ax + bx) / 2, cz = (az + bz) / 2, w = nz ? L : 0.5, d = nz ? 0.5 : L;
    kit.add(mats.dark, new THREE.PlaneGeometry(L, G - 0.3), M(cx + nx * 0.06, G / 2, cz + nz * 0.06, yaw));
    kit.add(mats.stone, new THREE.BoxGeometry(w, 0.28, d), M(cx + nx * 0.2, G - 0.13, cz + nz * 0.2));
    if (rail) { kit.add(mats.stone, new THREE.BoxGeometry(nz ? L : 0.36, 0.12, nz ? 0.36 : L), M(cx + nx * 0.05, G + 0.36, cz + nz * 0.05)); kit.box(cx + nx * 0.05, cz + nz * 0.05, nz ? L : 0.36, nz ? 0.36 : L, G + 0.42, G - 0.3); }
  };
  // stairs: 3 steps below a gallery edge; centre (x,z) on the edge, running out along (nx,nz), width w
  const stairs = (x, z, nx, nz, w) => {
    for (let i = 1; i < 4; i++) { const o = (4 - i) * 1.05 / 2, len = (4 - i) * 1.05; const hw = nz ? w / 2 : len / 2, hd = nz ? len / 2 : w / 2; solid('slab', x + nx * o - hw, x + nx * o + hw, z + nz * o - hd, z + nz * o + hd, 0.45 * i); }
  };
  for (const s of [-1, 1]) {
    // transept tribune + the long gallery under the outer windows of the hall beside the choir
    const X = (x) => s * x, rect = (a, b, z0, z1) => { const x = [X(a), X(b)].sort((p, q) => p - q); solid('slab', x[0], x[1], z0, z1, G); };
    rect(68, H + 0.2, -C1, C1); rect(70.5, H + 0.2, -H - 0.2, -C1);
    stairs(X(68), 0, -s, 0, 2 * C1);   // full-width steps: a horde running straight at the tribune always finds a way up
    for (const [a, b] of [[-79.6, -54], [-43.5, -C1 - 0.2]]) dress(X(70.5), a, X(70.5), b, -s, 0, true);
    stairs(X(70.5), -48.75, -s, 0, 10.5);
  }
  // the Baptistery: the gallery runs round two sides; the Breach: its gallery ends in ruin
  solid('slab', 70.5, H + 0.2, C1, H + 0.2, G); solid('slab', 27, 70.5, 70.5, H + 0.2, G);
  for (const [a, b] of [[C1 + 0.2, 40.3], [50.8, 70.5]]) dress(70.5, a, 70.5, b, -1, 0, true);
  stairs(70.5, 45.55, -1, 0, 10.5);
  for (const [a, b] of [[27, 40.3], [50.8, 70.5]]) dress(a, 70.5, b, 70.5, 0, -1, true);
  stairs(45.55, 70.5, 0, -1, 10.5); dress(27, 70.7, 27, H, -1, 0, false);
  solid('slab', -H - 0.2, -70.5, C1, 40.5, G); dress(-70.5, C1 + 0.2, -70.5, 40.5, 1, 0, false); stairs(-75.4, 40.5, 0, 1, 9.4);

  // ------------------------------------------------------------------ the Breach
  const hx = -58, hz = 59, hillY = hill(kit, mats.earth, hx, hz, 17, 3.25, { seed: 2 });
  const rub = new THREE.DodecahedronGeometry(1, 0), chunk = prep(new THREE.BoxGeometry(1, 1, 1)); chunk.isPrepared = true;
  for (let k = 0; k < 120; k++) {   // spill of dressed blocks over the mound
    const a = rng.next() * 6.283, r = 3 + rng.next() * 17, x = hx + Math.cos(a) * r, z = hz + Math.sin(a) * r, s = rng.range(0.25, 0.75);
    if (x < -79 || z > 79 || (x < -69 && z < 48)) continue;
    kit.add(rng.next() < 0.6 ? mats.stone : mats.dark, chunk, M(x, hillY(x, z) + s * 0.15, z, rng.next() * 6, s * rng.range(1, 1.9), s, s * 1.2, rng.range(-0.4, 0.4), rng.range(-0.4, 0.4)));
  }
  for (const [x, z, s] of [[-46, 62, 1.5], [-66, 48, 1.4], [-52, 74, 1.6], [-72, 70, 1.8], [-44, 47, 1.2]]) { kit.add(mats.stone, rub, M(x, hillY(x, z) + s * 0.45, z, rng.next() * 6, s * 1.4, s, s * 1.2, 0.3)); kit.cyl(x, z, s * 1.15, hillY(x, z) + s * 1.3); }
  for (const [x, z] of stubs) {   // stumps of the fallen piers
    const h = rng.range(2.4, 5.5), y = hillY(x, z); if (Math.hypot(x - hx, z - hz) < 5) continue;
    kit.add(mats.slab, new THREE.CylinderGeometry(1.3, 1.45, h + 1, 12), M(x, y + h / 2 - 0.5, z)); kit.add(mats.stone, rub, M(x + 0.2, y + h - 0.1, z, 1, 1.25, 0.7, 1.1, 0.3)); kit.cyl(x, z, 1.55, y + h);
  }
  for (const side of [0, 1]) for (let k = 0; k < 11; k++) {   // jagged outer wall, 4–11 m, the dusk behind it
    const t = 40.5 + k * 4, h = k === 0 ? 14 : 4 + 6.5 * Math.abs(Math.sin(k * 2.3 + side)) + (k > 9 ? 3 : 0);
    const x = side ? -t : -H - 1, z = side ? H + 1 : t; kit.add(mats.wall, new THREE.BoxGeometry(side ? 4.1 : 2, h, side ? 2 : 4.1), M(x, h / 2, z));
    kit.add(mats.wall, new THREE.BoxGeometry(side ? 1.7 : 1.9, 1.6, side ? 1.9 : 1.7), M(x + (side ? 0.8 : 0), h + 0.6, z + (side ? 0 : 0.8), rng.range(-0.2, 0.2)));
  }
  // torn edge of the surviving vaults and the aisle lean-to roofs seen through the hole
  box('wall', -H, -38.3, 38.0, 38.9, 17.4, 15.4); box('wall', -38.9, -38.0, 38.3, H, 17.4, 15.4);
  for (let k = 0; k < 14; k++) { const a = rng.next() < 0.5, t = rng.range(40, 78); kit.add(mats.stone, chunk, M(a ? -t : -38.7, 15.2, a ? 38.7 : t, rng.next(), rng.range(0.8, 2.2), rng.range(0.5, 1.4), 1, rng.range(-0.3, 0.3))); }
  const roof = (ax, az, bx, bz, cx, cz, dx_, dz_) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([ax, 17.2, az, bx, 17.2, bz, dx_, 20.6, dz_, ax, 17.2, az, dx_, 20.6, dz_, cx, 20.6, cz], 3)); g.computeVertexNormals(); kit.add(mats.roof, g); };
  mats.roof.side = THREE.DoubleSide;
  roof(-38.5, H, -38.5, C1, -13.6, H, -13.6, C1); roof(-H, 38.5, -C1, 38.5, -H, 13.6, -C1, 13.6);
  // lean-to roof over the ambulatory
  mats.lead = kit.track(new THREE.MeshLambertMaterial({ color: 0x3a3444, side: THREE.DoubleSide }));
  for (const s of [-1, 1]) kit.add(mats.lead, new THREE.PlaneGeometry(17, 28), M(s * 20.8, 16.4, -70, 0, 1, 1, 1, Math.PI / 2)); kit.add(mats.lead, new THREE.PlaneGeometry(26, 10), M(0, 16.4, -79.5, 0, 1, 1, 1, Math.PI / 2));
  const sky = skyDome(kit, { top: '#0b0820', horizon: '#5a3a6a', moonEl: -1, clouds: 'rgba(90,60,110,0.55)', stars: 900, seed: 18 });
  moon(kit, sky, [-0.62, 0.62, 0.48], { color: 0xe8d8ff, glow: 0x9a80ff, size: 7, glowSize: 60 });
  // toppled fluted column across the mouth of the breach
  kit.box(-44, 42.4, 9, 2.8, 2.7);
  const lying = M(-48.4, 1.25, 42.4, 0, 1, 1, 1, 0, -Math.PI / 2);

  // ------------------------------------------------------------------ furnishing
  const cand = (x, y, z) => kit.candleSpots.push([x, y, z]);
  // altar, the hanging cross, candles thick on every step of the dais
  put('chAltar', M(0, 3.0, -62.2)); kit.box(0, -62.2, 5.4, 3.0, 4.75);
  put('chCross', M(0, 9, -61)); kit.add(mats.iron, new THREE.CylinderGeometry(0.03, 0.03, 26, 4), M(0, 28.8, -61.05));
  // the frontal, a house-shaped reliquary with lit niches, six gilt candlesticks; two tall standards on the dais
  const frontal = std({ map: kit.tex(frontalTex()), roughness: 0.95, side: THREE.DoubleSide, emissive: 0x1c0608 });
  kit.add(frontal, new THREE.PlaneGeometry(3.7, 1.25), M(0, 3.97, -60.62)); kit.add(mats.cloth, new THREE.BoxGeometry(3.7, 0.025, 0.95), M(0, 4.6, -61.09));
  const ridge = new THREE.CylinderGeometry(0.5, 0.5, 1.7, 3, 1); ridge.rotateX(-Math.PI / 2); ridge.rotateY(Math.PI / 2);   // triangular prism, ridge up, along X
  kit.add(mats.gold, parts([[new THREE.BoxGeometry(2.0, 0.12, 0.95), M(0, 4.66, -62.75)], [new THREE.BoxGeometry(1.8, 0.1, 0.8), M(0, 4.77, -62.75)], [new THREE.BoxGeometry(1.6, 0.62, 0.62), M(0, 5.13, -62.75)], [new THREE.BoxGeometry(1.74, 0.07, 0.8), M(0, 5.47, -62.75)],
    [ridge, M(0, 5.72, -62.75, 0, 1, 0.9, 0.86)], ...[-0.8, 0, 0.8].map((x) => [new THREE.OctahedronGeometry(0.1), M(x, 6.24, -62.75, 0, 1, 1.5, 1)]), ...[-0.8, -0.4, 0, 0.4, 0.8].map((x) => [new THREE.CylinderGeometry(0.035, 0.045, 0.62, 6), M(x, 5.13, -62.42)])]));
  const relic = kit.track(new THREE.MeshBasicMaterial({ color: 0x9a3a14 }));
  for (const x of [-0.6, -0.2, 0.2, 0.6]) { const a = new THREE.Shape(); a.moveTo(-0.11, -0.22); a.lineTo(0.11, -0.22); a.lineTo(0.11, 0.08); a.quadraticCurveTo(0.1, 0.18, 0, 0.25); a.quadraticCurveTo(-0.1, 0.18, -0.11, 0.08); kit.add(relic, new THREE.ShapeGeometry(a), M(x, 5.12, -62.435)); }
  const stick = (x, y, z, h) => {
    const g = new THREE.LatheGeometry([[0, 0], [0.17, 0], [0.16, 0.05], [0.06, 0.1], [0.035, 0.18], [0.075, 0.24], [0.03, 0.3], [0.028, h * 0.6], [0.06, h * 0.64], [0.028, h * 0.68], [0.03, h - 0.07], [0.12, h], [0, h]].map(([a, b]) => new THREE.Vector2(a, b)), 10);
    kit.add(mats.gold, g, M(x, y, z)); kit.add(mats.wax, new THREE.CylinderGeometry(0.035, 0.042, 0.34, 7), M(x, y + h + 0.16, z)); cand(x, y + h + 0.4, z);
  };
  for (const s of [-1, 1]) { [1.35, 1.78, 2.2].forEach((x, k) => stick(s * x, 4.59, -62.7, 0.95 - k * 0.14)); stick(s * 3.9, 3.0, -60.4, 1.9); kit.cyl(s * 3.9, -60.4, 0.25, 5.2); }
  for (const s of [-1, 1]) kit.torchSpots.push({ x: s * 3.9, z: -60.4, y: 5.05, nx: 0, nz: 0, big: true });
  for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { cand(s * (4 + k * 0.42 + rng.range(-0.1, 0.1)), null, -59.4 - rng.range(0, 1.2)); cand(s * (9 + k * 0.7), null, -53.4 - rng.range(0, 0.8)); }
  // red runner from the west door through the crossing up to the altar
  const runner = std({ map: kit.tex(runnerTex()), roughness: 1, emissive: 0x180406 });
  const run = (z0, z1, y) => { const L = z1 - z0, g = new THREE.PlaneGeometry(3.4, L), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * L / 3.4); kit.add(runner, g, M(0, y + 0.025, (z0 + z1) / 2, 0, 1, 1, 1, -Math.PI / 2)); };
  run(12, 78.5, 0); run(-48.5, -12, 0);
  for (let i = 0; i < 4; i++) { const z = -48.5 - 1.25 * i; run(i === 3 ? -57.4 : z - 1.25, z, 0.5 * (i + 1)); kit.add(runner, new THREE.PlaneGeometry(3.4, 0.5), M(0, 0.5 * i + 0.25, z + 0.025)); }
  const ring = new THREE.MeshBasicMaterial({ map: kit.tex(runeTex()), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
  kit.mesh(new THREE.PlaneGeometry(21, 21), ring, M(0, 0.04, 0, 0, 1, 1, 1, -Math.PI / 2), 'runeRing');
  // the first bell, hung over the crossing
  kit.place(P.bell(3.4), mats, M(0, 15.5, 0)); kit.add(mats.iron, new THREE.CylinderGeometry(0.1, 0.1, 21, 6), M(0, 32.8, 0));
  kit.add(mats.wood, new THREE.BoxGeometry(8, 0.7, 0.8), M(0, 22.7, 0)); for (const s of [-1, 1]) kit.add(mats.iron, new THREE.CylinderGeometry(0.06, 0.06, 13, 5), M(s * 1.9, 29, 0, 0, 1, 1, 1, 0, s * 0.29));
  // chandeliers
  const RING = [[2.14, -0.69], [2.0, 1.02], [0.69, 2.13], [-1.02, 2.0], [-2.14, 0.69], [-2.0, -1.02], [-0.7, -2.13], [1.01, -2.0]];
  for (const [x, z, y] of [[0, 31.8, 10], [0, 59.3, 10], [31.8, 0, 10], [-31.8, 0, 10], [56, 0, 11], [-56, 0, 11], [0, -33, 10]]) {
    put('chChandelier', M(x, y, z)); kit.add(mats.iron, new THREE.CylinderGeometry(0.05, 0.05, TOP - y - 13.4, 5), M(x, (TOP + y + 13.4) / 2, z));
    for (const [a, b] of RING) { cand(x + a, y + 2.62, z + b); cand(x + a * 0.58, y + 1.44, z + b * 0.58); }
    kit.torchSpots.push({ x, z, y: y - 0.4, nx: 0, nz: 0, big: true });
  }
  // braziers: crossing corners, the foot of the choir steps, the galleries
  const coals = std({ color: 0x1a0a06, roughness: 1, emissive: 0xc83a08, emissiveIntensity: 0.9, flatShading: true });
  const br = P.brazier(), fires = [], smokes = [], pools = [];
  for (const [x, z, y] of [[9.4, 9.4, 0], [-9.4, 9.4, 0], [9.4, -9.4, 0], [-9.4, -9.4, 0], [6.2, -47.2, 0], [-6.2, -47.2, 0], [71, 10, G], [71, -10, G], [-71, 10, G], [-71, -10, G], [-45, 55.5, null]]) {
    const yy = y || hillY(x, z); kit.place(br, mats, M(x, yy, z)); 
    fires.push([x, yy + 1.22, z, 1.75, 2.1], [x + 0.2, yy + 1.2, z - 0.15, 1.1, 1.3]); smokes.push([x, yy + 2.6, z, 1.7, 4.6]); if (y !== null) pools.push([x, yy + 0.045, z, yy ? 6.5 : 10]);
    kit.add(coals, new THREE.IcosahedronGeometry(0.62, 1), M(x, yy + 1.3, z, 0, 1, 0.3, 1)); kit.cyl(x, z, 0.9, yy + 1.5); kit.torchSpots.push({ x, z, y: yy + 2.2, nx: 0, nz: 0, big: true });
  }
  // iron candle crowns under the hall vaults (what lights the four corners)
  const crown = P.chandelier(1.5, 8.6, 8);
  for (const [x, z] of [[45.6, -34], [45.6, -62.6], [31.8, -48.8], [59.4, -48.8], [-45.6, -44], [-59.4, -62.6], [-31.8, -48.8], [-45.6, -74], [31.8, 45.6], [59.4, 45.6], [45.6, 59.3], [-31.8, 31.8]]) {
    kit.place(crown, mats, M(x, 6.0, z)); for (const [a, b, c] of crown.tips) cand(x + a, 6.0 + b, z + c); kit.torchSpots.push({ x, z, y: 5.6, nx: 0, nz: 0, big: true });
  }
  // sconces on the nave piers and in the halls
  for (const s of [-1, 1]) {
    for (const z of [38.69, 66.23]) kit.torchSpots.push({ x: s * (C0 - 2.0), z, y: 4.6, nx: -s, nz: 0 });
    for (const x of [38.69, 66.23]) for (const z of [-1, 1]) if ((x > 50) === (z > 0)) kit.torchSpots.push({ x: s * x, z: z * (C0 - 2.0), y: 4.6, nx: 0, nz: -z });
    kit.torchSpots.push({ x: s * (C0 - 2.0), z: -40.86, y: 4.6, nx: -s, nz: 0 }, { x: s * 36.9, z: -40.86, y: 4, nx: -s, nz: 0 }, { x: s * 54.3, z: -56.8, y: 4, nx: s, nz: 0 }, { x: s * 38.69, z: -70.2, y: 4, nx: 0, nz: -1 });
  }
  kit.torchSpots.push({ x: 40.5, z: 38.69, y: 4, nx: 1, nz: 0 }, { x: 52.46, z: 54.3, y: 4, nx: 0, nz: 1 }, { x: 36.9, z: 66.23, y: 4, nx: -1, nz: 0 }, { x: -38.69, z: 36.9, y: 4, nx: 0, nz: -1 });
  // our own iron cups with living flames instead of the shared sconce cones
  const cup = parts([[new THREE.CylinderGeometry(0.2, 0.09, 0.42, 7), M(0, -0.12, 0)], [new THREE.TorusGeometry(0.21, 0.025, 4, 10), M(0, 0.09, 0, 0, 1, 1, 1, Math.PI / 2)], [new THREE.CylinderGeometry(0.03, 0.03, 0.7, 5), M(0, -0.3, 0.25, 0, 1, 1, 1, -0.9)]]);
  for (const t of kit.torchSpots) if (t.nx || t.nz) { t.big = true; kit.add(mats.iron, cup, M(t.x, t.y, t.z, yawTo(t.nx, t.nz))); fires.push([t.x, t.y - 0.04, t.z, 0.62, 1.0]); }
  smoke(kit, smokes, { a: 0x4a2416, b: 0x1a1420, opacity: 0.3 }); flames(kit, fires); lightPools(kit, pools, 0xff7a24, 0.55);
  // pews: two blocks in the nave, two in each transept (one jumpable collider per block)
  const pewBlock = (cx, cz, alongX, rows, face) => {
    for (let r = 0; r < rows; r++) for (const k of [-1, 1]) {
      const o = (r - (rows - 1) / 2) * 1.55, q = k * 1.55, j = rng.range(-0.04, 0.04);
      put('chPew', alongX ? M(cx + q, 0, cz + o, (face > 0 ? Math.PI : 0) + j, 1.2) : M(cx + o, 0, cz + q, (face > 0 ? -Math.PI / 2 : Math.PI / 2) + j, 1.2));
    }
    const D = rows * 1.55; kit.box(cx, cz, alongX ? 6.2 : D, alongX ? D : 6.2, 1.05); kit.occupy(cx, cz, D * 0.75);
  };
  for (const s of [-1, 1]) { pewBlock(s * 6.0, 54, true, 6, -1); pewBlock(s * 6.0, 67, true, 5, -1); pewBlock(s * 54, 6.4, false, 5, -s); pewBlock(s * 54, -6.4, false, 5, -s); }
  // overturned pews (cover near the crossing)
  for (const [x, z, yaw] of [[-20, 17.5, 0.5], [21, -18, 2.4], [-19, -33, 1.2], [34, 6.5, 0.3]]) { put('chPew', M(x, 0.42, z, yaw, 1.25, 1.1, 1.1, -Math.PI / 2 + 0.1)); kit.cyl(x, z, 1.1, 0.85); kit.occupy(x, z, 2.5); }
  // organ over the west tribune, a high seat of saints over the east one
  const org = P.organ(13, 7); kit.place(org, mats, M(-78.2, G, 0, Math.PI / 2)); kit.box(-78.2, 0, 2.2, 14, 13);
  // angels: tribune corners, the west door, the Lady Chapel
  const angels = [[75.5, G, 12.5, -Math.PI / 2], [75.5, G, -12.5, -Math.PI / 2], [-75.5, G, 13.5, Math.PI / 2], [-75.5, G, -13.5, Math.PI / 2], [9.4, 0, 76.2, Math.PI], [-9.4, 0, 76.2, Math.PI], [45.6, 1.35, -48.8, 0.7], [21, 2, -54.2, 0.4], [-21, 2, -54.2, -0.4]];
  for (const [x, y, z, yaw] of angels) {
    kit.add(mats.stone, new THREE.BoxGeometry(2.0, 1.0, 2.0), M(x, y + 0.5, z, yaw)); kit.add(mats.dark, new THREE.BoxGeometry(2.25, 0.2, 2.25), M(x, y + 1.0, z, yaw)); put('angel', M(x, y + 1.08, z, yaw, 1.05));
    kit.cyl(x, z, 1.2, y + 5.8); kit.occupy(x, z, 2.5); for (let c = 0; c < 5; c++) { const a = c * 1.26 + rng.next(); cand(x + Math.cos(a) * 1.55, null, z + Math.sin(a) * 1.55); }
  }
  // the great west door (closed)
  box('stone', -4.4, 4.4, 79.2, 80.2, 10.2); box('void', -3.7, 3.7, 78.95, 79.4, 9.2);
  for (const s of [-1, 1]) { box('wood', s < 0 ? -3.5 : 0.06, s < 0 ? -0.06 : 3.5, 78.8, 79.1, 8.8, 0.1); for (const y of [1.6, 4.4, 7.2]) box('iron', s < 0 ? -3.5 : 0.5, s < 0 ? -0.5 : 3.5, 78.72, 78.82, y + 0.2, y); kit.add(mats.iron, new THREE.TorusGeometry(0.26, 0.05, 5, 12), M(s * 0.6, 3.4, 78.7)); }
  // --- Lady Chapel (NE): the angel on three round steps, tombs about her
  for (const [r, top] of [[6.4, 0.45], [5.2, 0.9], [4.0, 1.35]]) { kit.add(mats.marb, new THREE.CylinderGeometry(r, r + 0.08, top, 40), M(45.6, top / 2, -48.8)); kit.cyl(45.6, -48.8, r, top); }
  for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; cand(45.6 + Math.cos(a) * 4.6, null, -48.8 + Math.sin(a) * 4.6); }
  const sarc = P.sarcophagus();
  const tomb = (x, z, yaw, y = 0) => { kit.place(sarc, mats, M(x, y, z, yaw)); kit.box(x, z, yaw ? 1.6 : 2.9, yaw ? 2.9 : 1.6, y + 1.35); kit.occupy(x, z, 2.5); cand(x + (yaw ? 0 : 1.2), y + 1.5, z + (yaw ? 1.2 : 0)); };
  for (const [x, z, y] of [[31.8, -48.8, 1], [31.8, -33, 1], [59.4, -33, 0], [45.6, -63, 0], [31.8, -63, 1], [59.4, -63, 1], [45.6, -74.5, 0]]) tomb(x, z, y);
  // --- Scriptorium (NW): book presses back to back, reading desks
  const spines = [mats.cloth, std({ color: 0x23304a, roughness: 0.9 }), std({ color: 0x5a4422, roughness: 0.9 })]; let sp = 0;
  const press = P.shelf(rng, 4.2, 3.4), desk = P.lectern();
  for (const [x, z, yaw] of [[-45.6, -33, 0], [-59.4, -36, 1], [-45.6, -52, 1], [-59.4, -52, 0], [-45.6, -66, 0], [-59.4, -70, 1], [-31.8, -62.6, 1]]) {
    for (const f of [0, Math.PI]) { const a = f + (yaw ? Math.PI / 2 : 0); kit.place(press, { ...mats, cloth: spines[(sp++) % 3] }, M(x + Math.sin(a) * 0.46, 0.45, z + Math.cos(a) * 0.46, a)); }
    kit.box(x, z, yaw ? 1.9 : 4.4, yaw ? 4.4 : 1.9, 3.9); kit.occupy(x, z, 4);
  }
  for (const [x, z, yaw] of [[-52.4, -46, 0.3], [-34, -52, 2], [-52.4, -62.5, 1.1], [-34, -36, -0.6], [-65, -44, 1.7]]) { kit.place(desk, mats, M(x, 0.45, z, yaw)); kit.cyl(x, z, 0.4, 1.75); cand(x + 0.3, 1.82, z + 0.1); }
  for (let k = 0; k < 26; k++) kit.add(k % 3 ? mats.cloth : mats.bone, chunk, M(rng.range(-66, -29), 0.52, rng.range(-76, -30), rng.next() * 6, 0.4, 0.09 + rng.next() * 0.1, 0.55));   // fallen books
  // --- Baptistery (SE): the font on two octagonal steps, a fallen bell
  for (const [r, top] of [[6.4, 0.45], [5.0, 0.9]]) { kit.add(mats.slab, new THREE.CylinderGeometry(r, r + 0.08, top, 8), M(45.6, top / 2, 45.6, Math.PI / 8)); kit.cyl(45.6, 45.6, r * 0.97, top); }
  const font = P.fountain(3.0); delete font.ice; kit.place(font, mats, M(45.6, 0.9, 45.6)); kit.cyl(45.6, 45.6, 3.0, 1.75); kit.cyl(45.6, 45.6, 0.9, 5);
  kit.add(std({ color: 0x140a1c, roughness: 0.08, metalness: 0.2, envMap: e, envMapIntensity: 1.2 }), new THREE.CircleGeometry(2.68, 24), M(45.6, 1.55, 45.6, 0, 1, 1, 1, -Math.PI / 2));
  for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283; cand(45.6 + Math.cos(a) * 5.6, null, 45.6 + Math.sin(a) * 5.6); }
  kit.place(P.bell(1.9), mats, M(33.4, 1.75, 57.6, 0.8, 1, 1, 1, 1.75)); kit.cyl(33.2, 59, 2.1, 3.4); kit.cyl(35.2, 58.6, 1.7, 3.4); kit.occupy(33, 59, 4);
  for (const [x, z, y] of [[59.4, 59.4, 0], [59.4, 32, 1]]) tomb(x, z, y);
  // tombs in the aisles
  for (const [x, z, y, h] of [[-19, 59.3, 1, 0.45], [19, 45.6, 1, 0.45], [45.6, 19, 0, 0], [-45.6, -19, 0, 0]]) tomb(x, z, y, h);
  // banners high on the crossing piers
  const ban = new THREE.MeshStandardMaterial({ map: kit.tex(bannerTex()), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1, emissive: 0x140306 }), bg = new THREE.PlaneGeometry(2.6, 9.5);
  for (const s of [-1, 1]) for (const z of [C1, 52.46]) kit.add(ban, bg, M(s * (C0 - 2.05), 12.5, z, -s * Math.PI / 2));
  for (const s of [-1, 1]) for (const z of [-1, 1]) kit.add(ban, bg, M(s * C1, 12.5, z * (C0 - 2.05), z > 0 ? Math.PI : 0));
  for (let k = 0; k < 26; k++) { const a = k / 26 * 6.283; cand(Math.cos(a) * 11.2, null, Math.sin(a) * 11.2); }
  for (const s of [-1, 1]) for (let k = 0; k < 9; k++) { cand(s * (68.5 + rng.next() * 0.6), null, 9 + k * 1.6); cand(s * (68.5 + rng.next() * 0.6), null, -9 - k * 1.6); }

  // ------------------------------------------------------------------ light through the glass
  const clereShafts = [];
  const quad = (pts, uv) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap((i) => pts[i].toArray()), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap((i) => uv[i]), 2)); g.computeVertexNormals(); return g; };
  const fall = (p, d, y = 0.05) => p.clone().addScaledVector(d, (p.y - y) / -d.y);
  const UV = [[0, 0.242], [0.242, 0.496], [0.496, 0.759], [0.759, 1]];
  for (const w of windows) {
    const tx = -w.nz, tz = w.nx, c = (u, v) => new THREE.Vector3(w.x + tx * u * w.w, w.y + v * w.h, w.z + tz * u * w.w);
    w.uv = w.kind === 'clere' ? UV[w.v % 4] : [0, 1]; if (w.kind === 'clere') w.tex = w.v % 8 < 4 ? '98a' : '98b'; else w.tex = w.kind;
    w.geo = quad([c(-0.5, 0), c(0.5, 0), c(0.5, 1), c(-0.5, 1)], [[w.uv[0], 1], [w.uv[1], 1], [w.uv[1], 0], [w.uv[0], 0]]);
    if (SUN.x * w.nx + SUN.z * w.nz < 0.2) continue;   // only the glass the dusk stands behind throws light
    const mat = w.low ? null : w.big ? mats.shaftVio : mats.shaftGold; if (!mat) continue;
    const d = SUN.clone(); if (w.big) d.x *= 1.3, d.z *= 1.3;
    for (const u of [-0.36, -0.18, 0, 0.18, 0.36]) {   // five sheets of lit dust per window
      const a = c(u, 0.04), b = c(u, 0.94), A2 = fall(a, d), B2 = fall(b, d);
      kit.add(mat, quad([a, b, B2, A2], [[0.25, 0.88], [0.75, 0.88], [0.75, 0.02], [0.25, 0.02]]));
    }
    if (!w.big) { const cs = [c(-0.5, 0), c(0.5, 0), c(0.5, 1), c(-0.5, 1)].map((p) => fall(p, d, 0.06)); clereShafts.push([w, cs]); }
  }

  // ------------------------------------------------------------------ the models (now, or when they arrive)
  const fresco = new THREE.MeshStandardMaterial({ map: kit.tex(starVaultTex()), roughness: 0.8, vertexColors: true, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.34 });
  const V = (m, side) => { m.vertexColors = true; if (side) m.side = THREE.DoubleSide; return kit.track(m); };   // carries the baked AO
  const slot = {
    front: V(pbrMaterial('slab', { breakup: 0.15, normalScale: 0.8 })), back: V(pbrMaterial('slab', { breakup: 0.3, normalScale: 0.8 }), true),
    web: kit.track(fresco), webLow: V(pbrMaterial('slab', { color: 0xe0ccd0, breakup: 0.3, normalScale: 0.7 }), true),
    marble: V(std({ color: 0x8c8078, roughness: 0.4, envMap: e, envMapIntensity: 0.5 })), wood: V(pbrMaterial('wood', { color: 0x9a7050, normalScale: 0.8 })),
    gold: V(std({ color: 0xd8a23c, metalness: 1, roughness: 0.34, envMap: e, envMapIntensity: 1.6, emissive: 0x3a2408 })), bulb: kit.track(new THREE.MeshBasicMaterial({ color: 0xffc878 })),
  };
  // cheap pixels: the stone of the shell keeps albedo and relief but takes roughness and AO from constants and the bake,
  // and its self-light reuses the albedo sample
  const lean = (m, glow) => {
    m.roughnessMap = m.aoMap = m.emissiveMap = null; m.roughness = 0.88; if (glow != null) m.emissive = new THREE.Color(glow);
    const f = m.onBeforeCompile, k = m.customProgramCacheKey?.() ?? ''; m.onBeforeCompile = (sh) => { f?.call(m, sh); sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= sampledDiffuseColor.rgb;'); }; m.customProgramCacheKey = () => 'lean' + k;
  };
  lean(slot.front, 0); lean(slot.back, 0x1c1820); lean(slot.web, 0xffffff); lean(slot.wood, 0);
  lean(slot.webLow, 0x5a4a5c);   // the low vaults face away from every light: lift them out of black
  // Every church module goes into a handful of BatchedMeshes (one draw call each): each instance is frustum-culled and
  // sorted front to back on its own, and swaps to a decimated twin beyond LOD_DIST. The slots that use the same stone
  // set differ only by a tint, which is folded into the vertex colours together with the baked AO.
  const TINT = { col: ['front', 0xc4bac0], base: ['front', 0x8c848e], stone: ['front', 0xa89ea2], wall: ['back', 0xc8bcc4], mould: ['back', 0xd0c2bc], web: ['web', 0xffffff], wood: ['wood', 0xffffff], gold: ['gold', 0xffffff] };
  const bins = {}, apseGlass = [];
  const norm = (g0, tint = 0xffffff, lift = true) => {
    const g = new THREE.BufferGeometry(), c = new THREE.Color(tint), n = g0.attributes.position.count, a = new Float32Array(n * 3), ao = g0.attributes.color;
    for (let i = 0; i < n; i++) { const v = !ao ? 1 : lift ? 0.42 + 0.58 * ao.getX(i) : ao.getX(i); a[i * 3] = c.r * v; a[i * 3 + 1] = c.g * v; a[i * 3 + 2] = c.b * v; }
    for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, g0.attributes[k]);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setIndex(g0.index ?? [...Array(n).keys()]); return g;
  };
  const into = (bin, hi, lo, list) => (bins[bin] ??= []).push({ hi, lo, list });
  const place = (k, list) => {
    const lo = glbParts(k + 'Lo');
    for (const { g, m } of glbParts(k)) {
      const s = m.name.replace('ch_', ''); if (/^glass(84|98)/.test(s) || (s === 'web' && k !== 'chApse')) continue;   // window glass is laid by us, one quad per window
      if (s.startsWith('glass')) { for (const mx of list) apseGlass.push([m.map, g.toNonIndexed().applyMatrix4(mx)]); continue; }
      if (TINT[s]) { const [bin, tint] = TINT[s], l = lo?.find((p) => p.m.name === m.name); into(bin, norm(g, tint), l && norm(l.g, tint), list); continue; }
      const mat = s === 'carpet' ? kit.track(new THREE.MeshStandardMaterial({ map: m.map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1 })) : slot[s];
      const im = new THREE.InstancedMesh(g.clone(), mat, list.length); list.forEach((mx, i) => im.setMatrixAt(i, mx)); im.computeBoundingSphere(); kit.obj(im);
    }
  };
  const batch = (bin, mat, order) => {
    const items = bins[bin]; if (!items) return; let nv = 0, ni = 0, n = 0;
    for (const { hi, lo, list } of items) { for (const g of [hi, lo]) if (g) { nv += g.attributes.position.count; ni += g.index.count; } n += list.length; }
    const bm = new THREE.BatchedMesh(n, nv, ni, mat), lods = [], p = new THREE.Vector3();
    for (const { hi, lo, list } of items) {
      const a = bm.addGeometry(hi), b = lo ? bm.addGeometry(lo) : a;
      for (const m of list) { const id = bm.addInstance(a); bm.setMatrixAt(id, m); if (lo) { p.setFromMatrixPosition(m); lods.push([id, a, b, p.x, p.z, a]); } }
    }
    bm.name = 'church-' + bin; bm.frustumCulled = false; bm.renderOrder = order;
    bm.onBeforeRender = function (r, sc, cam, ...rest) {
      const e = cam.matrixWorld.elements;
      for (const L of lods) { const g = (L[3] - e[12]) ** 2 + (L[4] - e[14]) ** 2 > LOD_DIST * LOD_DIST ? L[2] : L[1]; if (g !== L[5]) { L[5] = g; this.setGeometryIdAt(L[0], g); } }
      THREE.BatchedMesh.prototype.onBeforeRender.call(this, r, sc, cam, ...rest);
    };
    kit.tex(bm._matricesTexture); kit.tex(bm._indirectTexture); kit.obj(bm);
  };
  const gm = new Map();
  const glassMat = (map) => { if (!gm.has(map)) gm.set(map, kit.track(new THREE.MeshBasicMaterial({ map, color: map === mapOf('84') ? new THREE.Color(0.42, 0.4, 0.78) : new THREE.Color(1.25, 1.15, 1.35), fog: false, side: THREE.DoubleSide }))); return gm.get(map); };
  const mapOf = (t) => (t === '98b' ? glbParts('chGlassB') : t === '98a' ? glbParts('chBay') : t === '84' ? glbParts('chAisleWall') : glbParts('chApse')).find((p) => p.m.name === 'ch_glass' + t)?.m.map;
  const dressModels = () => {
    for (const [k, list] of Object.entries(at)) if (k !== 'angel') place(k, list);
    place('chAislePier', [lying]);
    // the vault webs themselves: true groin vaults fitted to the modules' ribs
    into('web', norm(webGeo(SPRING, TOP - SPRING + 0.12, C0), 0xffffff, false), null, at.chNaveVault); into('webLow', norm(webGeo(9.0, 7.2, 5.91), 0xffffff, false), null, at.chAisleVault);
    { const a = glbParts('angel')[0], m = kit.track(a.m.clone()); m.color.multiply(new THREE.Color(0xc8bcc0)); m.roughness = 0.75; m.vertexColors = true; into('angel', norm(a.g), norm(glbParts('angelLo')[0].g), at.angel); batch('angel', m, 0); }
    batch('front', slot.front, -2); batch('back', slot.back, -1); batch('wood', slot.wood, 0); batch('gold', slot.gold, 0); batch('web', slot.web, 1); batch('webLow', slot.webLow, 1);
    const byTex = new Map(), pools = new Map(); for (const w of windows) byTex.has(w.tex) ? byTex.get(w.tex).push(w.geo) : byTex.set(w.tex, [w.geo]);
    for (const [map, g] of apseGlass) { const t = [...byTex.keys()].find((t) => mapOf(t) === map) ?? map; byTex.has(t) ? byTex.get(t).push(g) : byTex.set(t, [g]); }
    for (const [t, gs] of byTex) kit.mesh(join(gs), glassMat(t.isTexture ? t : mapOf(t)), null, 'glass');
    for (const [w, cs] of clereShafts) { const g = quad(cs, [[w.uv[0], 1], [w.uv[1], 1], [w.uv[1], 0], [w.uv[0], 0]]); pools.has(w.tex) ? pools.get(w.tex).push(g) : pools.set(w.tex, [g]); }
    for (const [t, gs] of pools) { const o = kit.mesh(join(gs), kit.track(new THREE.MeshBasicMaterial({ map: mapOf(t), color: 0xa08cc0, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })), null, 'lightpool'); o.renderOrder = 2; }
    stamp(kit, 'oakBare', [M(hx + 1.5, hillY(hx + 1.5, hz) - 1.4, hz, 0.9, 1.05)], { tint: 0x9a8a88, emissive: [0x181220, 0.4] });
  };
  kit.cyl(hx + 1.5, hz, 0.85, 14);

  const fb = [];   // stand-ins until the church is loaded
  const ready = CHURCH_KEYS.concat('angel', 'oakBare').every((k) => glbParts(k));
  if (ready) dressModels();
  else {
    const list = { a: [], b: [], c: [] }, B = (k, w, h, d, m) => { const g = prep(new THREE.BoxGeometry(w, h, d)); g.applyMatrix4(m); list[k].push(g); };
    const up = (m, y) => new THREE.Matrix4().makeTranslation(0, y, 0).multiply(m);
    for (const m of at.chPier) B('a', 3, SPRING, 3, up(m, SPRING / 2)); for (const m of at.chAislePier) B('a', 2.4, LOW, 2.4, up(m, LOW / 2));
    for (const m of at.chBay) { B('b', 16, 7, 1, up(m, 17.5)); B('b', 16, 6, 1, up(m, 40.7)); for (const s of [-1, 1]) B('b', 5, 17, 1, up(m, 29.3).multiply(M(s * 5.5, 0, 0))); }
    for (const m of at.chNaveVault) B('c', 16, 0.4, 26, up(m, TOP)); for (const m of at.chAisleVault) B('b', 16, 0.4, 11.8, up(m, LOW));
    for (const m of at.chAisleWall) { B('b', 13.9, 2.2, 1, up(m, 1.1)); for (const s of [-1, 1]) B('b', 3.4, LOW, 1, up(m, LOW / 2).multiply(M(s * 5.3, 0, 0))); }
    for (const m of at.chPew) B('a', 2.5, 0.9, 0.8, up(m, 0.45)); for (const m of at.angel) B('a', 1.2, 3.6, 0.9, up(m, 1.8));
    B('a', 5.4, 1.7, 3, M(0, 3.85, -62.2)); B('b', 50, TOP, 1, M(0, TOP / 2, -H - 0.6)); B('c', 50, 0.4, 24, M(0, TOP, -68));
    for (const [k, mat] of [['a', mats.slab], ['b', mats.wall], ['c', mats.void]]) { const o = kit.mesh(join(list[k]), mat, null, 'standin'); o.userData.live = true; fb.push(o); }
    whenGlb([...CHURCH_KEYS, 'angel', 'angelLo', 'oakBare'], () => { for (const o of fb) { o.removeFromParent(); o.geometry.dispose(); } dressModels(); }, () => !!kit.group.parent);
  }
  kit.late(mats.floor, mats.hall, mats.marb, mats.wall, mats.frieze, mats.earth);
  rub.dispose(); arcade.face.dispose(); arcade.rail.dispose();
  return {
    spawnPoint: { x: 4, y: 0, z: 26 }, fresco,
    lightingPalette: {
      background: 0x0d0b12, fog: { color: 0x1a1426, density: 0.0085 }, hemi: { sky: 0x9a8cc8, ground: 0x584446, intensity: 2.7 },
      key: { color: 0xa79ae8, intensity: 1.15, pos: [-30, 60, 20] }, fill: { color: 0xc07040, intensity: 0.55, pos: [30, 12, -25] },
      torch: { color: 0xffa048, flame: 0xffb050, halo: 0xffa048, intensity: 58, range: 25 }, candle: 0xffa048,
      particles: { kind: 'dust', color: 0xd8b890, count: 700, size: 0.07 }, exposure: 1.1,
    },
  };
}

// altar frontal: crimson damask, gold orphreys and fringe, a bell in a quatrefoil
function frontalTex() {
  const W = 768, H = 256, [c, x] = canvas(W, H), gold = '#c8983a';
  x.fillStyle = '#4a0c16'; x.fillRect(0, 0, W, H);
  x.fillStyle = 'rgba(150,40,44,0.35)'; for (let j = 0; j < 5; j++) for (let i = 0; i < 13; i++) { const u = i * 64 + (j % 2) * 32, v = j * 56 + 16; x.beginPath(); for (let k = 0; k <= 8; k++) { const a = k / 8 * 6.283, q = k % 2 ? 7 : 22; x.lineTo(u + Math.cos(a) * q, v + Math.sin(a) * q); } x.fill(); }
  x.strokeStyle = gold; x.lineWidth = 5; x.strokeRect(10, 10, W - 20, H - 50); x.lineWidth = 2; x.strokeRect(20, 20, W - 40, H - 70);
  for (const u of [170, W - 170]) { x.fillStyle = '#2c060c'; x.fillRect(u - 24, 20, 48, H - 70); x.strokeRect(u - 24, 20, 48, H - 70); x.fillStyle = gold; for (let k = 0; k < 4; k++) { const v = 46 + k * 45; x.beginPath(); x.moveTo(u, v - 15); x.lineTo(u + 11, v); x.lineTo(u, v + 15); x.lineTo(u - 11, v); x.fill(); } }
  x.lineWidth = 5; for (const [a, b] of [[0, -34], [34, 0], [0, 34], [-34, 0]]) { x.beginPath(); x.arc(W / 2 + a, 113 + b, 38, 0, 6.283); x.stroke(); }
  x.fillStyle = '#4a0c16'; x.beginPath(); x.arc(W / 2, 113, 50, 0, 6.283); x.fill();
  x.fillStyle = gold; x.beginPath(); x.moveTo(W / 2, 72); x.bezierCurveTo(W / 2 + 26, 74, W / 2 + 22, 122, W / 2 + 34, 138); x.lineTo(W / 2 - 34, 138); x.bezierCurveTo(W / 2 - 22, 122, W / 2 - 26, 74, W / 2, 72); x.fill(); x.beginPath(); x.arc(W / 2, 146, 7, 0, 6.283); x.fill();
  for (let u = 0; u < W; u += 4) { x.fillStyle = u % 8 ? '#8a6424' : gold; x.fillRect(u, H - 34, 3, 34); }
  return tex(c, { aniso: 8 });
}

// merge prepared/plain geometries (position, normal, uv) into one non-indexed buffer
function join(list) {
  const n = list.reduce((s, g) => s + g.attributes.position.count, 0), out = new THREE.BufferGeometry();
  for (const [k, size] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(n * size); let o = 0; for (const g of list) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(a, size)); }
  list.forEach((g) => g.dispose()); return out;
}

// One groin-vault bay (16 m along X, 2·hz across Z): crown profile sampled from the church's own ribs, metre UVs,
// vertex shade darkening toward the springers.
function webGeo(base, rise, hz) {
  const T = [0, 0.02, 0.06, 0.135, 0.24, 0.376, 0.54, 0.74, 1], HT = [0, 0.064, 0.25, 0.458, 0.603, 0.735, 0.836, 0.925, 1];
  const ax = [...T.map((t, i) => [t - 1, HT[i]]), ...T.slice(0, -1).map((t, i) => [1 - t, HT[i]]).reverse()], n = ax.length, pos = [], uv = [], col = [], idx = [];
  for (const [u, hu] of ax) for (const [v, hv] of ax) { const h = Math.max(hu, hv), y = base + rise * h, k = 0.45 + 0.55 * h; pos.push(u * 8, y, v * hz); uv.push(u * 8, v * hz); col.push(k, k, k); }
  for (let i = 0; i + 1 < n; i++) for (let j = 0; j + 1 < n; j++) { const a = i * n + j, b = a + n; if (i < n / 2 - 1 === j < n / 2 - 1) idx.push(a, b, b + 1, a, b + 1, a + 1); else idx.push(a, b, a + 1, b, b + 1, a + 1); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  g = g.toNonIndexed(); g.computeVertexNormals(); return g;
}

// Lapis vault sown with gold stars, worn plaster showing through (tiles every 8 m; the modules carry metre UVs).
function starVaultTex() {
  const S = 1024, rng = makeRng(31), N = fbm(256, 256, 5, 5, rng), [c, x] = canvas(S), [sc, sx] = canvas(256), img = sx.createImageData(256, 256);
  for (let i = 0; i < 65536; i++) { const n = N[i], w = Math.max(0, Math.min(1, (n - 0.63) * 9)), k = 0.6 + n * 0.75; img.data.set([(24 + 60 * w) * k, (30 + 46 * w) * k, (74 + 4 * w) * k, 255], i * 4); }
  sx.putImageData(img, 0, 0); x.imageSmoothingQuality = 'high'; x.drawImage(sc, 0, 0, S, S);
  const star = (px, py, r, a) => { x.beginPath(); for (let k = 0; k <= 16; k++) { const q = a + k / 16 * Math.PI * 2, rr = k % 2 ? r * 0.36 : k % 4 ? r * 0.72 : r; x.lineTo(px + Math.cos(q) * rr, py + Math.sin(q) * rr); } x.fill(); };
  for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) {
    const px = (i + (j % 2) * 0.5 + 0.25) * S / 5, py = (j + 0.5) * S / 6, worn = rng.next();
    for (const ox of [0, -S]) { x.fillStyle = `rgba(232,178,72,${worn < 0.12 ? 0.25 : 0.95})`; star(px + ox, py, 44 + rng.next() * 6, 0.39); }
    x.fillStyle = 'rgba(220,170,80,0.7)'; x.beginPath(); x.arc((px + S / 10) % S, py + rng.range(-30, 30), 7, 0, 7); x.fill();
  }
  const t = tex(c, { repeat: true }); t.repeat.set(1 / 8, 1 / 8); return t;
}
// Worn crimson runner with a gold key border (repeats along its length).
function runnerTex() {
  const S = 256, rng = makeRng(8), [c, x] = canvas(S);
  x.fillStyle = '#4a0c14'; x.fillRect(0, 0, S, S); x.fillStyle = '#a87830'; for (const p of [8, S - 14]) x.fillRect(p, 0, 6, S); for (const p of [30, S - 32]) x.fillRect(p, 0, 2, S);
  for (let k = 0; k < 8; k++) for (const p of [22, S - 22]) { x.save(); x.translate(p, k * 32 + 16); x.rotate(Math.PI / 4); x.fillRect(-4, -4, 8, 8); x.restore(); }
  x.strokeStyle = '#7a2028'; x.lineWidth = 5; for (let k = 0; k < 2; k++) { x.save(); x.translate(S / 2, k * 128 + 64); x.rotate(Math.PI / 4); x.strokeRect(-34, -34, 68, 68); x.fillStyle = '#8a5a28'; x.fillRect(-9, -9, 18, 18); x.restore(); }
  for (let k = 0; k < 500; k++) { x.fillStyle = `rgba(0,0,0,${rng.range(0.05, 0.3)})`; x.fillRect(rng.next() * S, rng.next() * S, rng.range(2, 14), rng.range(1, 4)); }
  return tex(c, { repeat: true });
}

// The fire batch is merged at finish(); tick it via the merged mesh's onBeforeRender.
export function autoTickMats(kit, ...ms) {
  const orig = kit.finish;
  kit.finish = () => { orig(); kit.group.traverse((o) => { if (o.isMesh && ms.includes(o.material)) autoTick(o); }); };
}
