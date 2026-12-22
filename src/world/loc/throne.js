// VII. THE INQUISITOR'S HALL — a black tribunal: a monumental iron throne under a lidless eye at the head of a ten-step
// dais, a blood-red carpet up to its feet, tiers of empty benches climbing both side walls where a stone jury still
// sits, crimson banners on the nave piers, cages and hooks on long chains, blood gutters and braziers. The middle of the
// hall (a gilded seal set in the floor) is kept clear for the trial. Relief: dais 5 m, tribunal tiers 4 m, all walkable.
import * as THREE from 'three';
import { M, parts } from './kit.js';
import { pbrMaterial } from '../pbr.js';
import { perimeter, pier, lancetGeo } from './shell.js';
import { env, std, shaftMat } from './common.js';
import { glassTex, roseTex, bannerTex, canvas, glowTex, reliefPanel, reliefFrieze } from './art.js';
import { makeRng } from '../../core/rng.js';
import { arcadeBay, archRib } from './cathedral.js';
import { flames } from './flames.js';
import { stampKit } from '../glbProps.js';
import * as P from './props.js';

const HP = Math.PI / 2, TAU = Math.PI * 2;

// crimson damask with gold borders; u across the carpet (0..1), v repeats every 4 m
function carpetTex() {
  const W = 512, H = 512, rng = makeRng(5), [c, x] = canvas(W, H);
  x.fillStyle = '#5c0a10'; x.fillRect(0, 0, W, H);
  for (let i = -1; i < 5; i++) for (let j = 0; j < 5; j++) { const px = 64 + i * 128, py = j * 128 + (i & 1 ? 64 : 0);
    x.strokeStyle = 'rgba(150,22,28,0.75)'; x.lineWidth = 5; x.beginPath(); x.moveTo(px, py - 58); x.bezierCurveTo(px + 60, py - 24, px + 60, py + 24, px, py + 58); x.bezierCurveTo(px - 60, py + 24, px - 60, py - 24, px, py - 58); x.stroke();
    x.fillStyle = 'rgba(128,16,22,0.9)'; for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; x.beginPath(); x.ellipse(px + Math.cos(a) * 15, py + Math.sin(a) * 19, 11, 4.5, a, 0, TAU); x.fill(); } }
  for (let k = 0; k < 2600; k++) { x.fillStyle = `rgba(${rng.next() < 0.5 ? '0,0,0' : '190,50,50'},${rng.range(0.03, 0.14)})`; x.fillRect(rng.next() * W, rng.next() * H, 1.5, rng.range(3, 14)); }
  for (const s of [0, 1]) { const X = (v) => (s ? W - v : v); const bar = (a, b, f) => { x.fillStyle = f; x.fillRect(Math.min(X(a), X(b)), 0, Math.abs(b - a), H); };
    bar(0, 54, '#1c0508'); bar(8, 13, '#b98a3a'); bar(42, 47, '#b98a3a'); x.fillStyle = '#a97a30'; for (let k = 0; k < 8; k++) { x.save(); x.translate(X(27), k * 64 + 32); x.rotate(Math.PI / 4); x.fillRect(-8, -8, 16, 16); x.restore(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
// the seal in the middle of the floor: rings, rays and the lidless eye, gold on black
function sealTex() {
  const S = 1024, C = S / 2, [c, x] = canvas(S); x.translate(C, C); const g = '#c89a48';
  const ring = (r, w, col = g) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); };
  x.fillStyle = 'rgba(10,6,8,0.92)'; x.beginPath(); x.arc(0, 0, 500, 0, TAU); x.fill();
  ring(492, 9); ring(472, 3); ring(400, 4); ring(388, 2); ring(236, 6); ring(222, 2);
  for (let k = 0; k < 48; k++) { const a = k / 48 * TAU, l = k % 4 === 0; x.fillStyle = l ? g : '#7a1418'; x.beginPath(); x.moveTo(Math.cos(a - 0.03) * 242, Math.sin(a - 0.03) * 242); x.lineTo(Math.cos(a) * (l ? 384 : 330), Math.sin(a) * (l ? 384 : 330)); x.lineTo(Math.cos(a + 0.03) * 242, Math.sin(a + 0.03) * 242); x.fill(); }
  for (let k = 0; k < 36; k++) { const a = k / 36 * TAU; x.save(); x.rotate(a); x.translate(0, -436); x.strokeStyle = g; x.lineWidth = 4; x.beginPath(); if (k % 3 === 0) { x.moveTo(-14, 18); x.lineTo(0, -20); x.lineTo(14, 18); x.closePath(); } else if (k % 3 === 1) { x.moveTo(0, -20); x.lineTo(0, 20); x.moveTo(-10, -6); x.lineTo(10, -6); } else x.arc(0, 0, 12, 0, TAU); x.stroke(); x.restore(); }
  x.strokeStyle = g; x.lineWidth = 9; x.fillStyle = '#5a0c12'; x.beginPath(); x.moveTo(-205, 0); x.quadraticCurveTo(0, -170, 205, 0); x.quadraticCurveTo(0, 170, -205, 0); x.fill(); x.stroke();
  x.fillStyle = g; x.beginPath(); x.arc(0, 0, 72, 0, TAU); x.fill(); x.fillStyle = '#7a1016'; x.beginPath(); x.arc(0, 0, 62, 0, TAU); x.fill(); x.fillStyle = '#060304'; x.beginPath(); x.ellipse(0, 0, 17, 56, 0, 0, TAU); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function buildThrone(kit, H) {
  const rng = kit.rng, WH = 27;
  const e = env(kit, { sky: '#3a1418', ground: '#0a0608', spot: '#ffb060', seed: 41 });
  const carved = (t) => { for (const k of [t.map, t.normalMap, t.ormMap]) kit.tex(k); return new THREE.MeshPhongMaterial({ map: t.map, normalMap: t.normalMap, normalScale: new THREE.Vector2(1.3, 1.3), specularMap: t.ormMap, specular: 0xffc070, shininess: 28, color: 0xc0a8ac }); };
  const mats = {
    floor: pbrMaterial('floor', { color: 0x8c8088, worldUV: true, breakup: 0.35, roughness: 0.75, normalScale: 0.9 }),
    wall: pbrMaterial('brick', { color: 0x8c7c84, worldUV: true, breakup: 0.35, normalScale: 0.9 }),
    arch: pbrMaterial('slab', { color: 0x94868c, worldUV: true, breakup: 0.35, normalScale: 1.0 }),
    pier: pbrMaterial('slab', { color: 0xa09298, worldUV: true, breakup: 0.25, normalScale: 1.3 }),
    dark: pbrMaterial('slab', { color: 0x6a5e66, worldUV: true, normalScale: 1.2 }),
    slab: pbrMaterial('slab', { color: 0x908288, worldUV: true, breakup: 0.25, normalScale: 1.1 }),
    vault: pbrMaterial('brick', { color: 0xe0c8cc, breakup: 0.35, normalScale: 0.9 }),
    wood: pbrMaterial('wood', { color: 0x9a6c5c, worldUV: true, normalScale: 1.3 }),
    iron: std({ color: 0x3a3436, metalness: 0.9, roughness: 0.42, envMap: e, envMapIntensity: 1.3 }),
    gold: std({ color: 0xd8a048, metalness: 1, roughness: 0.28, envMap: e, envMapIntensity: 1.9, emissive: 0x2a1606 }),
    bronze: std({ color: 0x8a6436, metalness: 0.95, roughness: 0.36, envMap: e, envMapIntensity: 1.4 }),
    stone: Object.assign(pbrMaterial('slab', { color: 0x80747a, worldUV: true }), { flatShading: true }),
    bone: std({ color: 0xc0b090, roughness: 0.85 }), wax: std({ color: 0xe0ccaa, roughness: 0.9, emissive: 0x2a1408 }), cloth: std({ color: 0x5a0c12, roughness: 0.95 }),
    relief: carved(reliefPanel('cathedral', 78)), frieze: carved(reliefFrieze('cathedral', 82)),
    glass: new THREE.MeshBasicMaterial({ map: kit.tex(glassTex(['#b01020', '#7a0a18', '#d8542a', '#3a0614', '#c08a30', '#5a0a12'], 23, true)), color: 0xe0a0a0, fog: false }),
    rose: new THREE.MeshBasicMaterial({ map: kit.tex(roseTex(['#c01020', '#e0802a', '#5a0a1a', '#d8b050', '#7a0c14'])), color: 0xf0b8a8, fog: false, side: THREE.DoubleSide }),
    shaft: shaftMat(kit, 0xff4038, 0.15),
    carpet: std({ map: kit.tex(carpetTex()), color: 0xa88c8c, roughness: 0.95, emissive: 0x0c0102, polygonOffset: true, polygonOffsetFactor: -1 }),
    seal: std({ map: kit.tex(sealTex()), transparent: true, metalness: 0.55, roughness: 0.35, envMap: e, envMapIntensity: 1.2, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }),
    blood: std({ color: 0x5a0408, roughness: 0.3, metalness: 0, envMap: e, envMapIntensity: 0.5, emissive: 0x300004 }),
    halo: new THREE.MeshBasicMaterial({ map: kit.tex(glowTex(0xff2a20)), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
  };
  kit.late(mats.floor, mats.wall, mats.relief, mats.frieze, mats.vault);
  const box = (mat, w, h, d, x, y, z, yaw = 0) => { const g = new THREE.BoxGeometry(w, h, d); kit.add(mat, g, M(x, y, z, yaw)); g.dispose(); };
  const fire = [], torch = (x, y, z) => kit.torchSpots.push({ x, z, y, nx: 0, nz: 0, big: true });
  kit.add(mats.floor, new THREE.PlaneGeometry(2 * H, 2 * H), M(0, 0, 0, 0, 1, 1, 1, -HP));
  perimeter(kit, mats, { H, WH, windows: true, winY: 11, torchY: 7.4, panelY: 5, panelH: 12, panelW: 6.4, friezeY: WH - 2.6, friezeH: 2.4 });

  // ---- the nave: clustered piers, tall arcades, pointed ribs under a dark barrel, flat aisle roofs over the tribunals
  const NX = 33, PZ = [-64, -48, -32, -16, 0, 16, 32, 48, 64], AH = WH;
  for (const s of [-1, 1]) {
    for (const z of PZ) { if (z === -64) continue; pier(kit, mats, s * NX, z, 1.35, AH, { capital: false });
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const g = new THREE.CylinderGeometry(0.42, 0.42, AH, 8); kit.add(mats.pier, g, M(s * NX + dx * 1.55, AH / 2, z + dz * 1.55)); g.dispose(); }
      for (const [w, h, y, m] of [[4.05, 0.5, 0, mats.dark], [4.3, 0.35, 0.42, mats.pier], [4.34, 0.08, 0.6, mats.gold], [4.05, 0.4, 0.8, mats.dark]]) box(m, w, h, w, s * NX, AH * 0.42 + y, z); }
    for (let z = -40; z <= 56; z += 16) { const g = arcadeBay(rng, 16, AH, 0); kit.add(mats.arch, g, M(s * NX, 0, z, HP)); g.dispose(); }
    box(mats.dark, 2.6, 0.7, 2 * H, s * NX, AH - 0.4, 0); { const g = new THREE.PlaneGeometry(48, 2 * H), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 48, uv.getY(k) * 2 * H); kit.add(mats.vault, g, M(s * 57, AH, 0, 0, 1, 1, 1, HP)); g.dispose(); } for (const z of PZ) box(mats.dark, 47, 1.0, 1.2, s * 56.5, AH - 0.5, z);
  }
  // barrel vault with the same pointed profile as the ribs (metre UVs)
  { const rise = 19, y0 = AH - 1, N = 28, prof = []; let L = 0; for (let i = 0; i <= N; i++) { const t = i / N, k = t < 0.5 ? t * 2 : (1 - t) * 2, q = 1 - Math.pow(1 - k, 1.75), p = [-NX + t * 2 * NX, y0 + 0.5 + rise * q * (1 + 0.12 * (k - 1))]; if (i) L += Math.hypot(p[0] - prof[i - 1][0], p[1] - prof[i - 1][1]); prof.push([...p, L]); }
    const pos = [], uv = [], idx = []; prof.forEach(([x, y, l]) => { for (const z of [-H, H]) { pos.push(x, y, z); uv.push(l, z); } }); for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); if (g.attributes.normal.getY(N) > 0) { idx.reverse(); g.setIndex(idx); g.computeVertexNormals(); }
    kit.mesh(g, mats.vault, null, 'vault');
    for (const z of [-79, ...PZ, 79]) archRib(kit, mats.pier, [-NX, y0, z], [NX, y0, z], rise, 1.3);
    box(mats.dark, 1.1, 1.0, 2 * H, 0, y0 + rise - 0.6, 0);
    for (const z of [-H + 0.4, H - 0.4]) { const s = new THREE.Shape(); s.moveTo(-NX - 1, 0); for (const [x, y] of prof) s.lineTo(x, y - y0 + 0.6); s.lineTo(NX + 1, 0); const g2 = new THREE.ShapeGeometry(s); kit.add(mats.wall, g2, M(0, y0 - 0.6, z, z < 0 ? 0 : Math.PI)); g2.dispose(); } }

  // ---- the dais: ten steps on three sides, carpet, gilded nosings
  const N = 10, hw = (i) => 25 - i * 1.25, fz = (i) => -36 - i * 1.25, CW = 7.5, DY = N * 0.5;
  const strip = (w, len, vx) => { const g = new THREE.PlaneGeometry(w, len), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setY(k, uv.getY(k) * len / 4 + vx); return g; };
  for (let i = 0; i < N; i++) {
    const d = fz(i) + 79, top = (i + 1) * 0.5; box(i % 5 === 4 ? mats.dark : mats.slab, hw(i) * 2, 0.5, d, 0, top - 0.25, -79 + d / 2); kit.box(0, -79 + d / 2, hw(i) * 2, d, top);
    if (i % 2) { box(mats.gold, hw(i) * 2 + 0.06, 0.06, 0.06, 0, top - 0.03, fz(i)); for (const s of [-1, 1]) box(mats.gold, 0.06, 0.06, d, s * hw(i), top - 0.03, -79 + d / 2); }
    const r = strip(CW, 0.5, i * 0.4), t = strip(CW, 1.25, i * 0.4 + 0.13); kit.add(mats.carpet, r, M(0, top - 0.25, fz(i) + 0.02)); if (i < N - 1) kit.add(mats.carpet, t, M(0, top + 0.015, fz(i) - 0.625, 0, 1, 1, 1, -HP)); r.dispose(); t.dispose();
  }
  kit.occupy(0, -58, 32);
  { const a = strip(CW, 15, 0); kit.add(mats.carpet, a, M(0, DY + 0.015, fz(N - 1) - 7.5, 0, 1, 1, 1, -HP)); a.dispose(); const b = strip(CW, 112, 0); kit.add(mats.carpet, b, M(0, 0.018, 20, 0, 1, 1, 1, -HP)); b.dispose(); }
  // the seal lies over the carpet in the middle of the hall
  { const g = new THREE.CircleGeometry(13, 64); kit.add(mats.seal, g, M(0, 0.035, 2, 0, 1, 1, 1, -HP)); g.dispose(); }

  // ---- throne, eye and reredos
  const TS = 7.4, TZ = -66, metal = { env: e, envI: 1.7, emissive: [0x2a1a16, 0.5] };
  box(mats.dark, 17, 0.5, 11, 0, DY + 0.25, TZ + 0.2); box(mats.gold, 17.1, 0.07, 11.1, 0, DY + 0.42, TZ + 0.2); kit.box(0, TZ + 0.2, 17, 11, DY + 0.5);
  if (!stampKit(kit, 'throne:throne', [M(0, DY + 0.5, TZ, 0, TS)], metal)) {
    box(mats.iron, 4, 2.6, 3, 0, DY + 1.8, TZ + 0.6); box(mats.iron, 7, 9.5, 0.7, 0, DY + 5, TZ - 0.8); for (let k = -3; k <= 3; k++) box(mats.gold, 0.25, 11 - Math.abs(k), 0.25, k, DY + 5.6, TZ - 1.3);
  }
  kit.box(0, TZ - 0.6, 12, 2, DY + 16); kit.box(0, TZ + 1.4, 8.2, 4, DY + 5);
  // the lidless eye over the throne, in a crown of gilded rays
  const EY = 30.5, EZ = -78.4; stampKit(kit, 'throne:throne', [M(0, EY - 2 * 25, EZ + 0.165 * 25, 0, 25)], { ...metal, only: [1], emissive: [0xffffff, 0.55] });
  kit.add(mats.gold, new THREE.TorusGeometry(6.6, 0.6, 8, 48), M(0, EY, EZ + 0.2)); kit.add(mats.gold, new THREE.TorusGeometry(8.0, 0.2, 6, 48), M(0, EY, EZ + 0.2));
  { const ray = new THREE.ConeGeometry(0.2, 1, 4); for (let k = 0; k < 40; k++) { const a = k / 40 * TAU, l = k % 2 ? 3 : 5.2; kit.add(mats.gold, ray, M(Math.sin(a) * (6.9 + l / 2), EY + Math.cos(a) * (6.9 + l / 2), EZ + 0.1, 0, 1.4, l, 1.4, 0, -a)); } ray.dispose(); }
  { const g = new THREE.PlaneGeometry(52, 52); kit.add(mats.halo, g, M(0, EY, EZ + 0.05)); g.dispose(); }
  const lg = lancetGeo(3.6, 13), lf = lancetGeo(3.6, 13); for (const x of [-22, -16.5, 16.5, 22]) { const s = Math.abs(x) < 20 ? 1.1 : 0.92; kit.add(mats.dark, lf, M(x, 6.6, -H + 0.35, 0, s * 1.3, s * 1.06, 1)); kit.add(mats.glass, lg, M(x, 7, -H + 0.45, 0, s)); } lg.dispose(); lf.dispose();
  { const org = P.organ(10, 11); for (const s of [-1, 1]) { kit.place(org, mats, M(s * 9.5, DY, -77.6)); } kit.box(0, -78, 30, 2.2, DY + 5); }

  // ---- the tribunal: eight walkable tiers a side, benches facing the seal, a stone jury along the top
  const T0 = 49.5, TD = 3.3, TZ0 = -32, TZ1 = 58, tl = TZ1 - TZ0, tc = (TZ0 + TZ1) / 2;
  const pew = P.pew(6.4), pew2 = P.pew(6.4, true), saint = P.statue('saint', 0.95), jury = [];
  for (const s of [-1, 1]) {
    for (let j = 0; j < 8; j++) { const x0 = T0 + j * TD, w = 79.2 - x0, top = (j + 1) * 0.5, tj = tl - j * 2.2; box(j % 2 ? mats.slab : mats.dark, w, 0.5, tj, s * (x0 + w / 2), top - 0.25, tc); kit.box(s * (x0 + w / 2), tc, w, tj, top); if (j % 2) box(mats.gold, 0.05, 0.05, tj, s * x0, top - 0.02, tc); }
    kit.occupy(s * 64, tc, 20); kit.occupy(s * 64, -10, 20); kit.occupy(s * 64, 38, 20);
    // the ends step in as well, and a bench is only as solid as its seat: mobs steer straight at you and clamber over
    for (const j of [1, 3, 5]) for (const z of [-20.5, -10.5, 2, 12.5, 25.5, 36, 46.5]) { const y = (j + 1) * 0.5, x = s * (T0 + j * TD + 1.9), br = rng.next() < 0.18; kit.place(br ? pew2 : pew, mats, M(x, y, z, -s * HP, 1, 1, 1, 0, br ? 0.12 : 0)); kit.box(x, z, 0.8, 6.4, y + 0.5, y); }
    for (let k = 0; k < 9; k++) { const z = -23 + k * 9; jury.push([s * (T0 + 7 * TD + 2.4), 4, z, -s * HP]); for (const q of [-1, 0, 1]) kit.candleSpots.push([s * (T0 + 7 * TD + 0.5), 4.32 + (q ? 0 : 0.12), z + q * 0.45]); for (const q of [-1, 0, 1]) kit.add(mats.wax, new THREE.CylinderGeometry(0.07, 0.09, q ? 0.24 : 0.36, 6), M(s * (T0 + 7 * TD + 0.5), q ? 4.12 : 4.18, z + q * 0.45)); }
    // parapets along the front, with gaps to walk through
    for (const z of [-22, -4, 14, 32, 48]) { box(mats.pier, 0.7, 1.15, 4.2, s * (T0 - 1.6), 0.57, z); box(mats.dark, 1.0, 0.22, 4.4, s * (T0 - 1.6), 1.25, z); kit.box(s * (T0 - 1.6), z, 1.0, 4.4, 1.35); for (const q of [-1, 1]) { box(mats.dark, 1.2, 1.7, 1.2, s * (T0 - 1.6), 0.85, z + q * 2.5); kit.box(s * (T0 - 1.6), z + q * 2.5, 1.2, 1.2, 1.7); kit.candleSpots.push([s * (T0 - 1.6), 1.95, z + q * 2.5]); kit.add(mats.wax, new THREE.CylinderGeometry(0.08, 0.1, 0.24, 6), M(s * (T0 - 1.6), 1.82, z + q * 2.5)); } }
  }
  if (!stampKit(kit, 'angel', jury.map(([x, y, z, yaw], i) => M(x, y, z, yaw + 0.12 * Math.sin(i * 7), 0.72)), { tint: 0xd8ccc8, rough: 0.8, emissive: [0x4a3434, 0.6] })) for (const [x, y, z, yaw] of jury) kit.place(saint, mats, M(x, y, z, yaw));
  for (const [x, y, z] of jury) kit.cyl(x, z, 0.8, y + 3.4, 0);

  // ---- banners on the piers and between the windows, all with the eye; furled black ones beside the throne
  const red = [], black = [], BS = 4.4, hang = (list, x, y, z, yaw, s = BS) => list.push(M(x, y, z, yaw, s));
  for (const s of [-1, 1]) { for (const z of [-32, -16, 0, 16, 32, 48, 64]) hang(z % 32 === 0 ? red : black, s * (NX - 2.45), 7.5, z, -s * HP); hang(red, s * 13, DY + 2, -75.6, 0, 5); hang(black, s * 29.5, 6.5, -78.6, 0, 4.6); hang(red, s * 35.5, 6.5, -78.6, 0, 4.6); hang(red, s * 16, 7, 78.8, Math.PI); hang(black, s * 24, 7, 78.8, Math.PI); }
  if (stampKit(kit, 'throne:cloth', red, { tint: 0xa01018, emissive: [0x300206, 0.7], rough: 1 })) { stampKit(kit, 'throne:cloth', black, { tint: 0x2c2428, rough: 1 }); stampKit(kit, 'throne:eye', [...red, ...black], { ...metal, emissive: [0xffffff, 0.3] }); stampKit(kit, 'throne:hanger', [...red, ...black], metal); }
  else { const b = new THREE.MeshStandardMaterial({ map: kit.tex(bannerTex(['#7a0c14', '#26040a'], '#c89a48', 19, 'star')), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1 }), g = new THREE.PlaneGeometry(0.8, 3.1); for (const m of [...red, ...black]) kit.add(b, g, m.clone().multiply(M(0, 1.55, 0))); g.dispose(); }

  // ---- fire: braziers down the nave and on the dais, tall candelabra along the carpet
  const brz = P.brazier(1.1);
  const brazier = (x, y, z, s) => { kit.place(brz, mats, M(x, y, z, 0, s)); fire.push([x, y + 1.45 * s, z, 1.7 * s, 2.5 * s], [x + 0.25 * s, y + 1.45 * s, z + 0.15, 1.1 * s, 1.6 * s]); kit.cyl(x, z, 0.95 * s, y + 1.6 * s); torch(x, y + 2.7 * s, z); kit.occupy(x, z, 3); };
  for (const s of [-1, 1]) { for (const z of [-24, 2, 30, 56]) brazier(s * 25, 0, z, 1.6); brazier(s * 9.8, DY, -52, 1.25); brazier(s * 20, 2.0, -45.5, 1.3); brazier(s * 29.5, 0, -62, 1.4); brazier(s * 41, 0, -36, 1.3); brazier(s * 41, 0, 62, 1.3); brazier(s * 10.5, 0, 73.5, 1.5); }
  const cand = []; for (const s of [-1, 1]) { for (const z of [66, 56, 46, 36, 26, -20, -28]) cand.push([s * 6.6, 0, z, 1.7]); cand.push([s * 5.8, DY, -58, 1.7], [s * 5.8, DY + 0.5, -65, 1.8]); }
  const real = stampKit(kit, 'throne:candelabra', cand.map(([x, y, z, k], i) => M(x, y, z, i * 1.1, k)), { ...metal, emissive: [0x3a2418, 0.6] }), pc = P.candelabrum(1.9);
  for (const [x, y, z, k] of cand) { if (!real) kit.place(pc, mats, M(x, y, z, 0, k)); kit.cyl(x, z, 0.35, y + 1.9 * k); kit.candleSpots.push([x, y + 1.92 * k, z], [x + 0.25 * k, y + 1.66 * k, z], [x - 0.25 * k, y + 1.66 * k, z + 0.1], [x, y + 1.66 * k, z - 0.26 * k]); }
  const ch = P.chandelier(3.4, 15, 14); for (const z of [-24, 2, 28, 54]) { kit.place(ch, mats, M(0, 15.5, z)); for (const [a, b, c] of ch.tips) kit.candleSpots.push([a, 15.5 + b, z + c]); }

  // ---- chains, hooks and cages over the aisles
  const links = [], chain = (x, z, y0, y1) => { for (let y = y0, i = 0; y < y1; y += 0.42, i++) links.push(M(x, y, z, (i & 1) * HP + 0.3)); };
  const cage = P.cage(2.5, 0.85, false, 0, true), cageBig = P.cage(3.2, 1.1, false, 0, true);
  for (const [x, z, y, b] of [[-23, -14, 7, 1], [21, -10, 9, 0], [-22, 16, 9.5, 0], [24, 18, 6.5, 1], [-24, 42, 7.5, 0], [21, 44, 9.5, 0], [-15, -30, 11, 0], [17, -28, 10, 1], [-20, 64, 8, 1], [22, 70, 7, 0]]) { kit.place(b ? cageBig : cage, mats, M(x, y, z, rng.next() * 6, 1, 1, 1, rng.range(-0.05, 0.05), rng.range(-0.05, 0.05))); chain(x, z, y + (b ? 3.7 : 3), 33); }
  const hook = { iron: parts([[new THREE.TorusGeometry(0.32, 0.06, 5, 10, 4.2), M(0, -0.3, 0, 0, 1, 1, 1, 0, 2.6)], [new THREE.CylinderGeometry(0.05, 0.05, 0.5, 5), M(0, 0.2, 0)]]) };
  for (let k = 0; k < 16; k++) { const x = (k & 1 ? 1 : -1) * rng.range(11, 27), z = rng.range(-30, 72), y = rng.range(4.5, 11); kit.place(hook, mats, M(x, y, z, rng.next() * 6)); chain(x, z, y + 0.5, 33); }
  { const g = new THREE.TorusGeometry(0.2, 0.045, 4, 8); g.scale(0.72, 1.35, 1); const im = new THREE.InstancedMesh(g, mats.iron, links.length); links.forEach((m, i) => im.setMatrixAt(i, m)); im.computeBoundingSphere(); kit.obj(im); }

  // ---- the scales of judgement either side of the dais: a heart against a bell
  const scales = (x, z, tip) => {
    const c = Math.cos(tip), s = Math.sin(tip), pan = (q) => { const px = q * 3.1 * c, py = 8 + q * 3.1 * s, L = []; L.push([new THREE.SphereGeometry(1.15, 16, 6, 0, TAU, Math.PI * 0.62, Math.PI * 0.38), M(px, py - 2.75, 0)]); for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; L.push([new THREE.CylinderGeometry(0.025, 0.025, 3.25, 4), M(px + Math.cos(a) * 0.54, py - 1.6, Math.sin(a) * 0.54, 0, 1, 1, 1, -Math.sin(a) * 0.33, Math.cos(a) * 0.33)]); } return L; };
    kit.place({ gold: parts([[new THREE.CylinderGeometry(0.16, 0.26, 7.4, 10), M(0, 4.4, 0)], [new THREE.BoxGeometry(6.4, 0.22, 0.22), M(0, 8, 0, 0, 1, 1, 1, 0, tip)], [new THREE.SphereGeometry(0.42, 12, 8), M(0, 8.3, 0)], [new THREE.ConeGeometry(0.2, 1.2, 6), M(0, 9.1, 0)], ...pan(-1), ...pan(1)]), dark: parts([[new THREE.CylinderGeometry(1.0, 1.4, 0.8, 8), M(0, 0.4, 0)], [new THREE.CylinderGeometry(0.6, 0.9, 0.5, 8), M(0, 1.0, 0)]]) }, mats, M(x, 0, z));
    kit.place(P.bell(0.55), mats, M(x + 3.1 * c, 8 + 3.1 * s - 3.6, z)); kit.place(P.bonePile(rng, 0.7, 16), mats, M(x - 3.1 * c, 8 - 3.1 * s - 3.75, z)); kit.cyl(x, z, 1.4, 9); kit.occupy(x, z, 4);
  };
  scales(-28.8, -41, -0.2); scales(28.8, -41, 0.2);

  // ---- cover on the floor: sarcophagi of the condemned, lecterns, the dock
  const sar = P.sarcophagus(3.2, 1.5), lec = P.lectern();
  for (const s of [-1, 1]) {
    for (const [z, y] of [[-10, 0.1], [14, -0.08], [44, 0.05]]) { const x = s * 41; kit.place(sar, mats, M(x, 0, z, HP + y)); kit.box(x, z, 1.7, 3.4, 1.35); kit.occupy(x, z, 3); }
    for (const z of [-34, 22]) { kit.place(lec, mats, M(s * 19, 0, z, s * 0.6 + Math.PI, 1.15)); kit.cyl(s * 19, z, 0.45, 1.5); }
    // the dock: an iron-railed stand on a low block, open at both ends so nothing gets penned in it
    const x = s * 22, z = 15; box(mats.dark, 4.2, 0.45, 4.2, x, 0.22, z); kit.box(x, z, 4.2, 4.2, 0.45); for (const [dx, dz, w, d] of [[0, -2, 4.2, 0.12], [0, 2, 4.2, 0.12]]) { box(mats.iron, w, 0.1, d, x + dx, 1.55, z + dz); kit.box(x + dx, z + dz, Math.max(w, 0.3), Math.max(d, 0.3), 1.6); for (let k = -4; k <= 4; k++) box(mats.iron, 0.07, 1.1, 0.07, x + dx + (w > 1 ? k * 0.5 : 0), 1.0, z + dz + (d > 1 ? k * 0.5 : 0)); } kit.occupy(x, z, 4);
  }
  // blood gutters along the nave, crossed by iron grates, ending under the dais
  for (const s of [-1, 1]) { box(mats.dark, 1.3, 0.05, 108, s * 15, 0.02, 20); const g = new THREE.PlaneGeometry(0.8, 107); kit.add(mats.blood, g, M(s * 15, 0.055, 20, 0, 1, 1, 1, -HP)); g.dispose(); for (let z = -32; z < 73; z += 3.5) for (let k = -1; k <= 1; k++) box(mats.iron, 1.2, 0.05, 0.1, s * 15, 0.08, z + k * 0.35); }

  // ---- the south door: iron-bound leaves under a burning rose
  box(mats.pier, 15, 12.5, 1.2, 0, 6.25, 79.4); box(mats.wood, 5.4, 10.5, 0.5, -2.8, 5.25, 78.7); box(mats.wood, 5.4, 10.5, 0.5, 2.8, 5.25, 78.7); kit.box(0, 79, 15, 2, 12.5);
  for (const y of [1.6, 4.2, 6.8, 9.4]) for (const s of [-1, 1]) { box(mats.iron, 5.2, 0.35, 0.12, s * 2.8, y, 78.4); for (let k = 0; k < 5; k++) kit.add(mats.gold, new THREE.IcosahedronGeometry(0.13, 0), M(s * (0.8 + k), y, 78.3)); }
  for (const s of [-1, 1]) kit.add(mats.iron, new THREE.TorusGeometry(0.42, 0.07, 6, 16), M(s * 0.7, 4.9, 78.25)); box(mats.gold, 15.2, 0.25, 0.3, 0, 12.4, 78.7);
  kit.add(mats.rose, new THREE.CircleGeometry(6.4, 40), M(0, 21, H - 0.5, Math.PI)); kit.add(mats.dark, new THREE.TorusGeometry(6.7, 0.5, 6, 40), M(0, 21, H - 0.6)); kit.add(mats.gold, new THREE.TorusGeometry(6.2, 0.1, 5, 40), M(0, 21, H - 0.7));
  { const g = new THREE.PlaneGeometry(1, 1); for (let k = 0; k < 5; k++) kit.add(mats.shaft, g, M(-6 + k * 3, 12, 62, 0.1 * (k - 2), 4, 34, 1, -0.95)); for (const s of [-1, 1]) kit.add(mats.shaft, g, M(s * 15, 11, -68, 0, 9, 22, 1, 0.5)); g.dispose(); }

  flames(kit, fire, { fog: 0.006 });
  return {
    spawnPoint: { x: 0, y: 0, z: 40 }, waxMat: mats.wax,
    lightingPalette: {
      background: 0x080406, fog: { color: 0x2a1014, density: 0.0075 }, hemi: { sky: 0xb8a4a8, ground: 0x60383a, intensity: 2.8 },
      key: { color: 0xffb090, intensity: 1.6, pos: [18, 46, 40] }, fill: { color: 0xff3a30, intensity: 1.0, pos: [0, 24, -70] },
      torch: { color: 0xff8a3a, flame: 0xffa850, halo: 0xff8030, intensity: 62, range: 27 }, candle: 0xffb060,
      particles: { kind: 'embers', color: 0xff6a40, count: 380, size: 0.06 }, exposure: 1.08,
    },
  };
}
