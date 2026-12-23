// VIII. THE VIOLET COVEN — a black-lacquer temple under an eclipse: a ring-horned colossus behind the altar, sixteen ribs grown
// like horns out of the walls up to a round opening in the roof, six-armed saints, crouching demons in the corners, gold
// line-work on black marble, violet fire. Eight bosses fight here at once, so the floor (124 m across) is bare and dark and
// everything solid stands on the low gallery round the edge. Relief: gallery 1 m, dais 3 m, all walkable.
import * as THREE from 'three';
import { M, parts, prep } from './kit.js';
import { pbrMaterial } from '../pbr.js';
import { perimeter, lancetGeo } from './shell.js';
import { env, std, shaftMat, skyDome, moon } from './common.js';
import { glassTex, roseTex, canvas, glowTex, tex } from './art.js';
import { makeRng } from '../../core/rng.js';
import { flames } from './flames.js';
import { stampKit } from '../glbProps.js';
import * as P from './props.js';

const HP = Math.PI / 2, TAU = Math.PI * 2, GOLD = '#e0bd78';
export const VIOLET_FIRE = { a: 0xf6dcff, b: 0xa638ff, c: 0x35108a };

// ---- the coven's own hand: thin gold lines on black
const RUNES = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
const star = (x, r, n = 5, k = 2, a0 = HP) => { x.beginPath(); for (let i = 0; i <= n; i++) { const a = a0 + (i * k / n) * TAU; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.stroke(); };
const ring = (x, r, w) => { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); };
const eye = (x, w, h) => { x.beginPath(); x.moveTo(-w, 0); x.quadraticCurveTo(0, -h * 2, w, 0); x.quadraticCurveTo(0, h * 2, -w, 0); x.stroke(); x.beginPath(); x.arc(0, 0, h * 0.62, 0, TAU); x.stroke(); x.beginPath(); x.ellipse(0, 0, h * 0.16, h * 0.52, 0, 0, TAU); x.fill(); };
const horns = (x, r, w) => { for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * r * 0.16, 0); x.bezierCurveTo(s * r * 1.25, -r * 0.05, s * r * 1.15, -r * 1.15, s * r * 0.3, -r * 1.3); x.bezierCurveTo(s * r * 0.95, -r * 1.0, s * r * 0.85, -r * 0.3, s * r * 0.1, -r * 0.32); x.closePath(); x.lineWidth = w; x.stroke(); } };
/** The sign of the coven: horns over an inverted star with an open eye. */
function sigil(x, r, w) { ring(x, r, w); ring(x, r * 0.9, w * 0.5); x.lineWidth = w; star(x, r * 0.9); x.lineWidth = w * 0.8; eye(x, r * 0.3, r * 0.15); x.save(); x.translate(0, -r * 0.98); horns(x, r * 0.62, w); x.restore(); }
const rays = (x, n, a, b, w) => { x.lineWidth = w; for (let k = 0; k < n; k++) { const t = k / n * TAU, q = k % 2 ? b : a + (b - a) * 0.6; x.beginPath(); x.moveTo(Math.cos(t) * a, Math.sin(t) * a); x.lineTo(Math.cos(t) * q, Math.sin(t) * q); x.stroke(); } };
const script = (x, n, r, size) => { x.font = `${size}px serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let k = 0; k < n; k++) { x.save(); x.rotate(k / n * TAU); x.fillText(RUNES[(k * 7) % RUNES.length], 0, -r); x.restore(); } };

// wall panel 512 × 1024: 0 the horned one, 1 the hand and the moons, 2 the serpent on the blade
function drawPanel(x, kind) {
  x.lineJoin = x.lineCap = 'round';
  for (const [i, w] of [[14, 7], [30, 2.5], [40, 2.5]]) { x.lineWidth = w; x.beginPath(); x.moveTo(i, 1024 - i); x.lineTo(i, 250); x.quadraticCurveTo(i, 70 + i, 256, 10 + i * 1.2); x.quadraticCurveTo(512 - i, 70 + i, 512 - i, 250); x.lineTo(512 - i, 1024 - i); x.closePath(); x.stroke(); }
  x.lineWidth = 2.5; for (let k = 0; k < 9; k++) { const y = 960 - k * 7; x.beginPath(); x.moveTo(60 + k * 22, y); x.lineTo(452 - k * 22, y); x.stroke(); }
  x.save();
  if (kind === 0) {
    x.translate(256, 400); rays(x, 72, 176, 214, 2.5); ring(x, 168, 5); ring(x, 158, 2);
    x.lineWidth = 5; x.beginPath(); x.moveTo(-44, -40); x.lineTo(-104, -26); x.lineTo(-58, 0); x.lineTo(-20, 96); x.lineTo(0, 112); x.lineTo(20, 96); x.lineTo(58, 0); x.lineTo(104, -26); x.lineTo(44, -40); x.lineTo(0, -56); x.closePath(); x.stroke();
    x.save(); x.translate(0, -44); horns(x, 88, 5); x.restore(); for (const s of [-1, 1]) { x.save(); x.translate(s * 27, 8); x.rotate(s * 0.35); eye(x, 15, 8); x.restore(); }
    x.lineWidth = 3; star(x, 30, 5, 2); x.beginPath(); x.moveTo(-9, 84); x.lineTo(0, 92); x.lineTo(9, 84); x.stroke();
    x.translate(0, 340); x.lineWidth = 4; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(0, -210); x.bezierCurveTo(s * 130, -190, s * 150, -40, s * 170, 130); x.stroke(); x.beginPath(); x.moveTo(0, -180); x.bezierCurveTo(s * 70, -120, s * 80, 0, s * 90, 130); x.stroke(); } x.save(); x.scale(0.8, 0.8); sigil(x, 72, 5); x.restore();
  } else if (kind === 1) {
    x.translate(256, 520); x.lineWidth = 5; x.beginPath(); x.moveTo(-70, 190); x.lineTo(-76, 60); x.bezierCurveTo(-150, 10, -150, -60, -128, -66); x.bezierCurveTo(-104, -70, -96, -10, -70, -4);
    for (const [a, h] of [[-52, -190], [-14, -226], [26, -200], [62, -140]]) { x.lineTo(a - 18, h + 20); x.quadraticCurveTo(a, h - 14, a + 18, h + 20); x.lineTo(a + 20, -40); } x.lineTo(84, 40); x.lineTo(70, 190); x.stroke(); x.save(); x.translate(4, 50); eye(x, 56, 28); rays(x, 28, 66, 92, 2.5); x.restore();
    x.lineWidth = 4; for (const y of [204, 216, 252]) { x.beginPath(); x.moveTo(-84, y); x.lineTo(84, y); x.stroke(); }
    for (let k = -3; k <= 3; k++) { const a = -HP + k * 0.36, r = 330, px = Math.cos(a) * r * 0.55, py = Math.sin(a) * r + 20; x.save(); x.translate(px, py); x.lineWidth = 3; ring(x, 19, 3); x.beginPath(); x.arc(0, 0, 19, -HP, HP, k < 0); x.ellipse(0, 0, 19 * Math.abs(k) / 3.2, 19, 0, HP, -HP, k > 0); if (k) x.fill(); else { x.beginPath(); x.arc(0, 0, 12, 0, TAU); x.fill(); } x.restore(); }
    x.translate(0, 330); x.lineWidth = 3; for (let k = -4; k <= 4; k++) { x.save(); x.translate(k * 42, 0); star(x, 13); x.restore(); }
  } else {
    x.translate(256, 520); x.lineWidth = 5; x.beginPath(); x.moveTo(-16, -190); x.lineTo(-13, 250); x.lineTo(0, 300); x.lineTo(13, 250); x.lineTo(16, -190); x.closePath(); x.stroke(); x.beginPath(); x.moveTo(0, -180); x.lineTo(0, 280); x.lineWidth = 2; x.stroke();
    x.lineWidth = 5; x.strokeRect(-86, -210, 172, 18); x.strokeRect(-10, -300, 20, 88); x.save(); x.translate(0, -330); x.scale(0.6, 0.6); sigil(x, 50, 6); x.restore();
    for (const o of [-9, 9]) { x.lineWidth = 4; x.beginPath(); for (let t = 0; t <= 1; t += 0.01) { const y = 250 - t * 400, q = Math.sin(t * 13) * (88 - 34 * t); x.lineTo(q + o * Math.cos(t * 13 * 0.5), y + o); } x.stroke(); }
    x.save(); x.translate(40, -160); x.rotate(-0.5); x.lineWidth = 4; x.beginPath(); x.moveTo(-26, 10); x.quadraticCurveTo(0, -30, 40, -6); x.lineTo(44, 4); x.quadraticCurveTo(10, 24, -26, 10); x.stroke(); x.beginPath(); x.arc(14, -5, 4, 0, TAU); x.fill(); x.restore();
    for (let k = 0; k < 14; k++) { x.save(); x.translate(k % 2 ? 176 : -176, -190 + Math.floor(k / 2) * 74); x.font = '44px serif'; x.textAlign = 'center'; x.fillText(RUNES[(k * 5 + 3) % RUNES.length], 0, 0); x.restore(); }
  }
  x.restore();
}
function lacquer(kit, W, H, draw, seed, e, glow = 0.2) {
  const [c, x] = canvas(W, H), [d, y] = canvas(W, H), rng = makeRng(seed);
  x.fillStyle = glow > 0.4 ? '#1c1230' : '#120e18'; x.fillRect(0, 0, W, H); y.fillStyle = 'rgb(255,84,20)'; y.fillRect(0, 0, W, H);
  for (let k = 0; k < 16; k++) { let px = rng.next() * W, py = rng.next() * H; x.strokeStyle = `rgba(150,130,175,${rng.range(0.05, 0.2)})`; x.lineWidth = rng.range(0.6, 2); x.beginPath(); x.moveTo(px, py); for (let i = 0; i < 12; i++) { px += rng.range(-26, 40); py += rng.range(-10, 46); x.lineTo(px, py); } x.stroke(); }
  for (const [q, col] of [[x, GOLD], [y, 'rgb(255,74,255)']]) { q.save(); q.strokeStyle = q.fillStyle = col; draw(q); q.restore(); }
  const map = kit.tex(tex(c, { aniso: 4, repeat: true })), orm = kit.tex(tex(d, { srgb: false, aniso: 4, repeat: true }));
  return std({ map, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, envMap: e, envMapIntensity: 1.5, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: glow });
}
// tall banner, cloth cut in two tails; white cloth map tinted by nothing: violet silk, gold sign
function silkTex() {
  const W = 256, H = 768, [c, x] = canvas(W, H), rng = makeRng(9), g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#34125e'); g.addColorStop(0.55, '#260c48'); g.addColorStop(1, '#0c0418');
  x.beginPath(); x.moveTo(0, 0); x.lineTo(W, 0); x.lineTo(W, H - 6); x.lineTo(W / 2, H - 120); x.lineTo(0, H - 6); x.closePath(); x.fillStyle = g; x.fill(); x.save(); x.clip();
  for (let k = 0; k < 26; k++) { const px = rng.next() * W; x.fillStyle = `rgba(${rng.next() < 0.6 ? '0,0,0' : '170,110,255'},${rng.range(0.04, 0.12)})`; x.fillRect(px, 0, rng.range(4, 18), H); }
  x.strokeStyle = x.fillStyle = GOLD; x.lineWidth = 6; x.beginPath(); x.moveTo(12, 0); x.lineTo(12, H - 34); x.lineTo(W / 2, H - 138); x.lineTo(W - 12, H - 34); x.lineTo(W - 12, 0); x.stroke();
  x.translate(W / 2, 290); sigil(x, 82, 6); rays(x, 40, 90, 108, 2); x.font = '34px serif'; x.textAlign = 'center'; for (let k = 0; k < 6; k++) x.fillText(RUNES[k * 3 + 2], 0, 150 + k * 40); x.restore(); return tex(c, { aniso: 4 });
}
function sealTex() {
  const S = 1024, [c, x] = canvas(S); x.translate(S / 2, S / 2); x.fillStyle = 'rgba(8,6,11,0.9)'; x.beginPath(); x.arc(0, 0, 506, 0, TAU); x.fill();
  x.strokeStyle = x.fillStyle = '#6c6270'; ring(x, 498, 7); ring(x, 484, 2); ring(x, 404, 3); script(x, 40, 444, 50); rays(x, 80, 380, 400, 2); x.lineWidth = 8; star(x, 384); x.lineWidth = 2; star(x, 362); ring(x, 146, 6); ring(x, 136, 2); x.lineWidth = 6; eye(x, 108, 52);
  for (let k = 0; k < 5; k++) { const a = HP + (k + 0.5) / 5 * TAU; x.save(); x.translate(Math.cos(a) * 262, Math.sin(a) * 262); x.rotate(a + HP); ring(x, 54, 4); x.scale(0.8, 0.8); if (k === 2) horns(x, 40, 5); else { x.lineWidth = 4; star(x, 44, [3, 7, 5, 6, 8][k], [1, 3, 2, 1, 3][k]); } x.restore(); }
  return tex(c);
}

// the roof: a night sky of the coven's making, one tile = a sixteenth of the dish (wall at the bottom, opening at the top)
function drawRoof(x) {
  const W = 512, H = 1024, rng = makeRng(31); x.lineWidth = 3; for (const y of [22, 34, 330, 338, 640, 648, 1000]) { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
  x.lineWidth = 4; for (const X of [0, W]) { x.beginPath(); x.moveTo(X, 0); x.lineTo(X, H); x.stroke(); }
  x.save(); x.translate(256, 830); sigil(x, 104, 5); rays(x, 56, 116, 150, 2.5); x.restore(); x.save(); x.translate(256, 490); eye(x, 120, 58); x.lineWidth = 3; ring(x, 128, 3); rays(x, 36, 134, 146, 2); x.restore();
  x.save(); x.translate(256, 190); x.lineWidth = 4; star(x, 96, 7, 3); ring(x, 100, 4); horns(x, 60, 4); x.restore();
  for (let k = 0; k < 90; k++) { const r = rng.range(1, 3.4), px = rng.next() * W, py = rng.next() * H; x.save(); x.translate(px, py); if (k % 5 === 0) { x.lineWidth = 1.5; for (let j = 0; j < 4; j++) { x.rotate(Math.PI / 4); x.beginPath(); x.moveTo(0, -r * 3.6); x.lineTo(0, r * 3.6); x.stroke(); } } else { x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); } x.restore(); }
  x.font = '30px serif'; x.textAlign = 'center'; for (let k = 0; k < 12; k++) x.fillText(RUNES[(k * 7) % 24], 24 + k * 42, 312);
}

export function buildCoven(kit, H) {
  const rng = kit.rng, WH = 30, RO = 27, RY = 46;
  const e = env(kit, { sky: '#2c1c48', ground: '#060408', spot: '#c890ff', seed: 63, spots: 14 });
  const marble = (color, o = {}) => pbrMaterial('slab', { color, worldUV: true, normalScale: 0.7, roughness: 0.75, ...o });
  const mats = {
    floor: pbrMaterial('floor', { color: 0x5c5662, worldUV: true, breakup: 0.3, roughness: 0.8, normalScale: 0.8 }),
    wall: pbrMaterial('brick', { color: 0x74729c, worldUV: true, breakup: 0.35, normalScale: 0.9 }), vault: lacquer(kit, 512, 1024, drawRoof, 8, e, 0.42),
    pier: marble(0x7a7088), dark: marble(0x504860), slab: marble(0x544c5e, { breakup: 0.25 }),
    horn: std({ color: 0x2a2530, roughness: 0.42, metalness: 0.3, envMap: e, envMapIntensity: 2.2 }),
    iron: std({ color: 0x2c2832, metalness: 0.9, roughness: 0.4, envMap: e, envMapIntensity: 1.4 }),
    gold: std({ color: 0xd8b470, metalness: 1, roughness: 0.27, envMap: e, envMapIntensity: 2.2, emissive: 0x241604 }),
    wood: pbrMaterial('wood', { color: 0x4a3c50, worldUV: true }), bone: std({ color: 0xb8aca0, roughness: 0.8 }), cloth: std({ color: 0x2c1050, roughness: 0.9 }), wax: std({ color: 0x3a2c48, roughness: 0.55, emissive: 0x0c0614 }),
    page: std({ color: 0xd0c0b0, roughness: 0.9, emissive: 0x5a2a90, emissiveIntensity: 0.7 }),
    p0: lacquer(kit, 512, 1024, (x) => drawPanel(x, 0), 3, e), p1: lacquer(kit, 512, 1024, (x) => drawPanel(x, 1), 4, e), p2: lacquer(kit, 512, 1024, (x) => drawPanel(x, 2), 5, e),
    altar: lacquer(kit, 1024, 192, (x) => { x.lineWidth = 5; x.strokeRect(8, 8, 1008, 176); for (let k = 0; k < 9; k++) { x.save(); x.translate(80 + k * 108, k % 2 ? 98 : 112); x.scale(0.55, 0.55); if (k % 2) { rays(x, 30, 60, 100, 4); eye(x, 54, 26); } else sigil(x, 78, 7); x.restore(); } }, 6, e),
    glass: new THREE.MeshBasicMaterial({ map: kit.tex(glassTex(['#7a2ad0', '#4a1496', '#b868ff', '#1e0a4a', '#e0b0ff', '#5a18a0'], 23, true)), color: 0xc8a8f0, fog: false }),
    rose: new THREE.MeshBasicMaterial({ map: kit.tex(roseTex(['#8a30e0', '#c88aff', '#2c0e6a', '#d8b878', '#5a1cb0'])), color: 0xd8c0ff, fog: false, side: THREE.DoubleSide }),
    silk: std({ map: kit.tex(silkTex()), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.75, emissive: 0x30104a, emissiveIntensity: 0.5 }),
    seal: std({ color: 0x8c8894, map: kit.tex(sealTex()), transparent: true, metalness: 0.4, roughness: 0.45, envMap: e, envMapIntensity: 0.9, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }),
    glow: new THREE.MeshBasicMaterial({ color: 0x7a30e8 }), eyes: new THREE.MeshBasicMaterial({ color: 0xe0b0ff, fog: false }),
    shaft: shaftMat(kit, 0xa878ff, 0.085),
    halo: new THREE.MeshBasicMaterial({ map: kit.tex(glowTex(0x8a30ff)), transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
  };
  kit.late(mats.floor, mats.wall, mats.vault);
  const add = (mat, g, m) => { kit.add(mat, g, m); g.dispose(); }, box = (mat, w, h, d, x, y, z, yaw = 0) => add(mat, new THREE.BoxGeometry(w, h, d), M(x, y, z, yaw));
  const fire = [], torch = (x, y, z) => kit.torchSpots.push({ x, z, y, nx: 0, nz: 0, big: true });
  const metal = { env: e, envI: 1.4 }, stone = { env: e, envI: 1.3, rough: 0.38, metal: 0.15 };
  add(mats.floor, new THREE.PlaneGeometry(2 * H, 2 * H), M(0, 0, 0, 0, 1, 1, 1, -HP));
  perimeter(kit, mats, { H, WH, panels: false, windows: false, torchY: 7 });

  // ---- the roof: a square dish rising to a round opening, and the eclipse over it
  const sky = skyDome(kit, { top: '#0c0620', horizon: '#3a1a6a', moon: 'rgba(0,0,0,0)', moonGlow: 'rgba(0,0,0,0)', clouds: 'rgba(90,50,150,0.35)', stars: 1100, seed: 12 });
  const ed = [0, 1.12, -1]; moon(kit, sky, ed, { color: 0xffffff, glow: 0x9a48ff, size: 18.6, glowSize: 190 }); moon(kit, sky, ed, { color: 0xffffff, glow: 0xe8d0ff, size: 18.6, glowSize: 74 }); { const d = moon(kit, sky, ed, { color: 0x04020a, glow: 0x000000, size: 18, glowSize: 1 }); d.material.transparent = true; d.renderOrder = -8; }
  const out = (a) => (H + 0.5) / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), roofY = (t) => WH + (RY - WH) * (1 - (1 - t) ** 2), roofP = (a, t, dy = 0) => { const r = out(a) + (RO - out(a)) * t; return new THREE.Vector3(Math.cos(a) * r, roofY(t) + dy, Math.sin(a) * r); };
  { const A = 96, T = 8, pos = [], uv = [], idx = []; for (let i = 0; i <= A; i++) for (let j = 0; j <= T; j++) { const p = roofP(i / A * TAU, j / T); pos.push(p.x, p.y, p.z); uv.push(i / A * 16, j / T); }
    for (let i = 0; i < A; i++) for (let j = 0; j < T; j++) { const a = i * (T + 1) + j, b = a + T + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); if (g.attributes.normal.getY(4) > 0) { idx.reverse(); g.setIndex(idx); g.computeVertexNormals(); } kit.mesh(g, mats.vault, null, 'vault'); }
  add(mats.dark, new THREE.TorusGeometry(RO + 0.4, 1.5, 6, 64), M(0, RY, 0, 0, 1, 1, 1, HP)); add(mats.gold, new THREE.TorusGeometry(RO - 0.9, 0.22, 6, 72), M(0, RY - 0.7, 0, 0, 1, 1, 1, HP)); add(mats.gold, new THREE.TorusGeometry(RO + 1.9, 0.14, 5, 72), M(0, RY - 1.2, 0, 0, 1, 1, 1, HP));
  // sixteen ribs, grown like ram's horns: thick at the wall, ringed, gilded at the joints, the points curling into the opening
  for (const q of [0, 1, 2, 3]) for (const k of [-48, -16, 16, 48]) {
    const [x, z] = [[k, -H], [H, k], [-k, H], [-H, -k]][q], a = Math.atan2(z, x), c = [[x, 0.6, z], [x, 10, z], [x, 20, z]].map(([px, y, pz]) => new THREE.Vector3(px * (Math.abs(px) === H ? 0.968 : 1), y, pz * (Math.abs(pz) === H ? 0.968 : 1)));
    for (const t of [0.14, 0.34, 0.55, 0.78, 0.97]) c.push(roofP(a, t, -1.5)); c.push(new THREE.Vector3(Math.cos(a) * (RO - 4.5), RY + 0.6, Math.sin(a) * (RO - 4.5)), new THREE.Vector3(Math.cos(a) * (RO - 6.5), RY + 5.4, Math.sin(a) * (RO - 6.5)));
    const cv = new THREE.CatmullRomCurve3(c), N = 84, S = 8, g = new THREE.TubeGeometry(cv, N, 1, S), Q = g.attributes.position, v = new THREE.Vector3(), o = new THREE.Vector3(), rad = (t) => 0.07 + 1.75 * (1 - t) ** 0.62;
    for (let i = 0; i <= N; i++) { cv.getPointAt(i / N, o); const r = rad(i / N) * (1 + 0.11 * Math.abs(Math.sin(i * 1.05))); for (let j = 0; j <= S; j++) { const n = i * (S + 1) + j; v.fromBufferAttribute(Q, n).sub(o).multiplyScalar(r).add(o); Q.setXYZ(n, v.x, v.y, v.z); } }
    g.computeVertexNormals(); add(mats.horn, g);
    for (const t of [0.03, 0.2, 0.42, 0.66, 0.84]) { const T = new THREE.TorusGeometry(rad(t) * 1.1, 0.13, 5, 14); cv.getPointAt(t, o); T.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), cv.getTangentAt(t))); T.translate(o.x, o.y, o.z); add(mats.gold, T); }
  }

  // ---- the gallery: two shallow steps all the way round, a line of violet light under the first
  for (const [r, top, m] of [[62, 0.5, mats.dark], [63.4, 1, mats.slab]]) for (const s of [-1, 1]) {
    const w = H - r; box(m, w, 0.5, 2 * H, s * (r + w / 2), top - 0.25, 0); kit.box(s * (r + w / 2), 0, w, 2 * H, top); box(m, 2 * r, 0.5, w, 0, top - 0.25, s * (r + w / 2)); kit.box(0, s * (r + w / 2), 2 * r, w, top);
    box(mats.gold, 0.06, 0.05, 2 * r, s * r, top - 0.03, 0); box(mats.gold, 2 * r, 0.05, 0.06, 0, top - 0.03, s * r);
    if (top < 1) { box(mats.glow, 0.05, 0.09, 2 * r, s * (r - 0.02), 0.06, 0); box(mats.glow, 2 * r, 0.09, 0.05, 0, 0.06, s * (r - 0.02)); }
  }
  // floor: the seal, and gilded lines running out from it to the braziers
  add(mats.seal, new THREE.CircleGeometry(15, 64), M(0, 0.03, 0, 0, 1, 1, 1, -HP));
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + Math.PI / 8, L = 40; box(mats.gold, 0.09, 0.02, L, Math.cos(a) * (16 + L / 2), 0.012, Math.sin(a) * (16 + L / 2), HP - a); }
  add(mats.gold, new THREE.TorusGeometry(56, 0.05, 3, 96), M(0, 0, 0, 0, 1, 1, 1, HP));

  // ---- the dais, the altar and the colossus
  const N = 6, DY = 3, fz = (i) => -50.5 - i, hw = (i) => 29 - i;
  for (let i = 0; i < N; i++) { const d = fz(i) + 80, top = (i + 1) * 0.5; box(i % 2 ? mats.slab : mats.dark, hw(i) * 2, 0.5, d, 0, top - 0.25, -80 + d / 2); kit.box(0, -80 + d / 2, hw(i) * 2, d, top); box(mats.gold, hw(i) * 2 + 0.05, 0.05, 0.05, 0, top - 0.03, fz(i)); }
  const AZ = -59.2; kit.occupy(0, -64, 28);
  box(mats.dark, 8.6, 0.3, 3.4, 0, DY + 0.15, AZ); box(mats.horn, 7.6, 1.15, 2.2, 0, DY + 0.85, AZ); box(mats.dark, 8.4, 0.25, 2.8, 0, DY + 1.55, AZ); add(mats.altar, new THREE.PlaneGeometry(7.4, 1.1), M(0, DY + 0.86, AZ + 1.12)); box(mats.gold, 8.46, 0.06, 2.86, 0, DY + 1.66, AZ); kit.box(0, AZ, 8.4, 3, DY + 1.7);
  box(mats.dark, 40, 1.3, 1.2, 0, DY + 0.65, -62.6); box(mats.gold, 40.05, 0.07, 1.25, 0, DY + 1.3, -62.6); kit.box(0, -71, 40, 18, 24);   // the fire trench he rises out of
  for (let k = 0; k < 17; k++) fire.push([-18.4 + k * 2.3, DY + 0.6, -63.8 - (k % 2) * 0.8, 3.4, 3.2 + 2.6 * Math.abs(Math.sin(k * 2.1))]);
  const IS = 36, IZ = -72, IY = -3.5;
  if (!stampKit(kit, 'coven:idol', [M(0, IY, IZ, 0, IS)], { ...stone, tint: 0x4e4658, rough: 0.46, metal: 0.45, envI: 2.0 })) add(mats.horn, new THREE.ConeGeometry(8, 24, 7), M(0, DY + 12, IZ));
  { const eg = new THREE.SphereGeometry(0.34, 8, 6); for (const s of [-1, 1]) kit.add(mats.eyes, eg, M(s * 0.62, IY + 0.767 * IS, IZ + 0.177 * IS, 0, 1.25, 0.6, 0.5, 0, s * 0.35)); eg.dispose(); }   // he is awake
  fire.push([0, IY + 0.84 * IS, IZ + 0.12 * IS, 6.4, 8.5], [0.5, IY + 0.84 * IS, IZ + 0.125 * IS, 4.2, 6]); torch(0, IY + 0.7 * IS, IZ + 0.38 * IS);
  add(mats.halo, new THREE.PlaneGeometry(64, 64), M(0, 24, -79)); add(mats.gold, new THREE.TorusGeometry(15.5, 0.35, 6, 72), M(0, 24, -78.4)); add(mats.gold, new THREE.TorusGeometry(17, 0.12, 5, 72), M(0, 24, -78.5));
  { const ray = new THREE.ConeGeometry(0.22, 1, 4); for (let k = 0; k < 48; k++) { const a = k / 48 * TAU, l = k % 2 ? 2.6 : 5; if (24 + Math.cos(a) * 20 > WH + 1.5) continue; kit.add(mats.gold, ray, M(Math.sin(a) * (17.2 + l / 2), 24 + Math.cos(a) * (17.2 + l / 2), -78.5, 0, 1.4, l, 1.4, 0, -a)); } ray.dispose(); }

  // ---- walls: gold-on-black panels, violet lancets, six-armed saints with gilded halos, silk between them
  const pg = new THREE.PlaneGeometry(6.6, 13.2), fr = new THREE.BoxGeometry(7.2, 13.9, 0.3), lg = lancetGeo(3.4, 11), lf = lancetGeo(3.4, 11), silk = new THREE.PlaneGeometry(3.4, 10.2, 5, 10), bar = prep(new THREE.BoxGeometry(3.9, 0.14, 0.14)), saints = [];
  { const p = silk.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.16 * Math.sin(p.getX(i) * 2.6 + p.getY(i) * 0.35)); silk.computeVertexNormals(); }
  const F = [(k) => [k, -H, 0, 1, 0], (k) => [-k, H, 0, -1, Math.PI], (k) => [-H, -k, 1, 0, HP], (k) => [H, k, -1, 0, -HP]];
  F.forEach((f, w) => {
    for (let b = 0; b < 10; b++) {
      const k = -72 + b * 16, [x, z, nx, nz, yaw] = f(k), at = (d, y, s = 1) => M(x + nx * d, y, z + nz * d, yaw, s);
      if (w === 0 && Math.abs(k) < 26) continue; if (w === 1 && Math.abs(k) < 9) continue;
      if (b % 2) { kit.add(mats.dark, lf, at(0.12, 7.4, 1.13)); kit.add(mats.glass, lg, at(0.2, 8.1)); }
      else { kit.add(mats.dark, fr, at(0.1, 10.4)); kit.add(mats[`p${(b / 2 + w) % 3}`], pg, at(0.28, 10.4)); if (b !== 0 && !(w > 1 && b === 4)) saints.push([x + nx * 4.6, z + nz * 4.6, yaw]); }
    }
    for (const k of [-64, -32, 32, 64]) { const [x, z, nx, nz, yaw] = f(k); kit.add(mats.silk, silk, M(x + nx * 2.2, 15.2, z + nz * 2.2, yaw)); kit.add(mats.gold, bar, M(x + nx * 2.2, 20.35, z + nz * 2.2, yaw)); }   // the ribs stand on the others
  });
  const plinth = { dark: parts([[new THREE.CylinderGeometry(2.0, 2.3, 0.5, 8), M(0, 0.25, 0, HP / 4)], [new THREE.CylinderGeometry(1.6, 1.8, 1.7, 8), M(0, 1.3, 0, HP / 4)], [new THREE.CylinderGeometry(2.0, 1.7, 0.4, 8), M(0, 2.3, 0, HP / 4)]]), gold: parts([[new THREE.TorusGeometry(1.86, 0.06, 4, 8), M(0, 2.42, 0, HP / 4, 1, 1, 1, HP)]]) };
  const halo = { gold: parts([[new THREE.TorusGeometry(1.15, 0.07, 5, 32), M(0, 8.5, -0.55)], [new THREE.TorusGeometry(1.4, 0.03, 4, 32), M(0, 8.5, -0.55)], ...Array.from({ length: 13 }, (_, k) => { const a = (k - 6) * 0.3, l = k % 2 ? 0.55 : 0.95; return [new THREE.ConeGeometry(0.06, l, 4), M(Math.sin(a) * (1.4 + l / 2), 8.5 + Math.cos(a) * (1.4 + l / 2), -0.55, 0, 1, 1, 1, 0, -a)]; })]) };
  for (const [x, z, yaw] of saints) { kit.place(plinth, mats, M(x, 1, z)); kit.place(halo, mats, M(x, 1, z, yaw)); kit.cyl(x, z, 1.8, 10); kit.occupy(x, z, 3); for (let k = -2; k <= 2; k++) kit.candleSpots.push([x + Math.sin(yaw + k * 0.5) * 2.7, null, z + Math.cos(yaw + k * 0.5) * 2.7]); }
  if (!stampKit(kit, 'coven:seraph', saints.map(([x, z, yaw]) => M(x, 3.4, z, yaw, 7)), { ...stone, tint: 0x6a5e78 })) { const st = P.statue('saint', 1.6); for (const [x, z, yaw] of saints) kit.place({ stone: st.stone }, { stone: mats.pier }, M(x, 2, z, yaw)); }

  // ---- corners: a demon on a block, looking at you
  const beasts = []; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = sx * 69.5, z = sz * 69.5; box(mats.dark, 7, 0.5, 7, x, 1.25, z); box(mats.slab, 6, 1.6, 6, x, 2.2, z); box(mats.gold, 6.06, 0.07, 6.06, x, 2.85, z); box(mats.dark, 6.5, 0.35, 6.5, x, 3.1, z); kit.box(x, z, 6.8, 6.8, 9); kit.occupy(x, z, 6); beasts.push(M(x, 3.25, z, Math.atan2(-x, -z) + Math.PI, 6.4)); for (const [dx, dz] of [[0, -sz], [-sx, 0]]) { fire.push([x + dx * 4.6, 1.2, z + dz * 4.6, 1.1, 1.8]); } }
  stampKit(kit, 'coven:beast', beasts, { ...stone, tint: 0x584c66 });

  // ---- braziers on the edge of the open floor (the only things that stand near it), tall candelabra on the dais
  const brz = P.brazier(1.1), brazier = (x, y, z, s) => { kit.place(brz, mats, M(x, y, z, 0, s)); add(mats.gold, new THREE.TorusGeometry(0.98 * s, 0.05 * s, 5, 20), M(x, y + 1.52 * s, z, 0, 1, 1, 1, HP)); fire.push([x, y + 1.4 * s, z, 1.8 * s, 3.0 * s], [x + 0.25 * s, y + 1.4 * s, z + 0.15, 1.2 * s, 2.0 * s]); kit.cyl(x, z, 0.95 * s, y + 1.6 * s); torch(x, y + 2.8 * s, z); kit.occupy(x, z, 3); };
  for (const s of [-1, 1]) { for (const z of [-26, 0, 26]) brazier(s * 65, 1, z, 1.5); brazier(s * 51, 0, 51, 1.8); brazier(s * 51, 0, -51, 1.8); brazier(s * 20, 1, 65, 1.5); brazier(s * 13, DY, -58.5, 1.35); brazier(s * 40, 1, -65, 1.4); }
  const cand = []; for (const s of [-1, 1]) cand.push([s * 6.2, DY, -58, 1.9], [s * 7.8, DY, -59.8, 2.2], [s * 5.5, 1, 74, 1.9], [s * 74, 1, 3.6, 1.9], [s * 74, 1, -3.6, 1.9]);
  const real = stampKit(kit, 'throne:candelabra', cand.map(([x, y, z, k], i) => M(x, y, z, i * 1.1, k)), { ...metal, emissive: [0x3a2c38, 0.6] }), pc = P.candelabrum(1.9);
  for (const [x, y, z, k] of cand) { if (!real) kit.place(pc, mats, M(x, y, z, 0, k)); kit.cyl(x, z, 0.35, y + 1.9 * k); kit.candleSpots.push([x, y + 1.92 * k, z], [x + 0.25 * k, y + 1.66 * k, z], [x - 0.25 * k, y + 1.66 * k, z + 0.1], [x, y + 1.66 * k, z - 0.26 * k]); }
  for (let k = 0; k < 14; k++) { const s = k % 2 ? 1 : -1, x = s * (1.5 + 0.35 * (k >> 1)), z = AZ + rng.range(-0.7, 0.7), h = rng.range(0.25, 0.7); add(mats.wax, new THREE.CylinderGeometry(0.07, 0.09, h, 6), M(x, DY + 1.68 + h / 2, z)); kit.candleSpots.push([x, DY + 1.76 + h, z]); }

  // ---- grimoires: a great book on the altar, two chained ones against the side walls under the sign
  const book = (s) => { const p = []; for (const q of [-1, 1]) p.push([new THREE.BoxGeometry(0.62, 0.1, 0.9), M(q * 0.31, 0.08, 0, 0, 1, 1, 1, 0, q * 0.16)]); const c = []; for (const q of [-1, 1]) c.push([new THREE.BoxGeometry(0.7, 0.04, 1.0), M(q * 0.34, 0.02, 0, 0, 1, 1, 1, 0, q * 0.16)]); return { page: parts(p.map(([g, m]) => [g, M(0, 0, 0, 0, s).multiply(m)])), cloth: parts(c.map(([g, m]) => [g, M(0, 0, 0, 0, s).multiply(m)])) }; };
  kit.place(book(1.5), mats, M(0, DY + 1.72, AZ + 0.3, 0, 1, 1, 1, 0.12));
  const links = [], chain = (a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), n = Math.round(A.distanceTo(B) / 0.42), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, p = A.clone().lerp(B, t); p.y -= Math.sin(t * Math.PI) * 0.5; links.push(new THREE.Matrix4().compose(p, q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (i & 1) * HP)), new THREE.Vector3(1, 1, 1))); } };
  for (const s of [-1, 1]) {
    const x = s * 74, yaw = -s * HP; add(mats.dark, new THREE.CylinderGeometry(1.7, 2.1, 0.5, 8), M(x, 1.25, 0, HP / 4)); add(mats.horn, new THREE.CylinderGeometry(0.5, 0.9, 1.5, 8), M(x, 2.2, 0)); box(mats.dark, 2.2, 0.2, 2.6, x, 3.0, 0); box(mats.gold, 2.24, 0.05, 2.64, x, 3.1, 0); kit.cyl(x, 0, 1.8, 4); kit.occupy(x, 0, 4);
    kit.place(book(2.1), mats, M(x, 3.2, 0, yaw, 1, 1, 1, 0.2)); for (const z of [-1, 1]) { chain([x, 3.3, z], [s * 78.6, 9, z * 4]); chain([x, 1.6, z * 1.6], [s * 78.6, 4.5, z * 5]); } torch(x - s * 1.5, 5, 0);
  }

  // ---- over the seal: a gilded inverted star on chains, black candles at the points
  { const R = 8.4, y = 32; add(mats.gold, new THREE.TorusGeometry(R, 0.16, 6, 64), M(0, y, 0, 0, 1, 1, 1, HP)); add(mats.gold, new THREE.TorusGeometry(R * 0.93, 0.06, 5, 64), M(0, y, 0, 0, 1, 1, 1, HP)); const pt = (k) => [Math.cos(HP + k * 0.4 * TAU) * R, Math.sin(HP + k * 0.4 * TAU) * R];
    for (let k = 0; k < 5; k++) { const [ax, az] = pt(k), [bx, bz] = pt(k + 1), L = Math.hypot(bx - ax, bz - az); box(mats.gold, 0.2, 0.12, L, (ax + bx) / 2, y, (az + bz) / 2, Math.atan2(bx - ax, bz - az)); add(mats.iron, new THREE.ConeGeometry(0.22, 1.6, 6), M(ax, y - 0.9, az, 0, 1, -1, 1)); const r = Math.atan2(az, ax); chain([ax, y, az], [Math.cos(r) * (RO - 1), RY - 0.6, Math.sin(r) * (RO - 1)]);
      for (let j = 0; j < 4; j++) { const a = r + j / 20 * TAU, x = Math.cos(a) * R, z = Math.sin(a) * R; add(mats.wax, new THREE.CylinderGeometry(0.09, 0.11, 0.6, 6), M(x, y + 0.4, z)); kit.candleSpots.push([x, y + 0.85, z]); } } }
  { const g = new THREE.TorusGeometry(0.2, 0.045, 4, 8); g.scale(0.72, 1.35, 1); const im = new THREE.InstancedMesh(g, mats.iron, links.length); links.forEach((m, i) => im.setMatrixAt(i, m)); im.computeBoundingSphere(); kit.obj(im); }

  // violet lanterns on long chains, a ring of them over the open floor (high enough for anything that fights below)
  { const L = { iron: parts([[new THREE.CylinderGeometry(0.75, 0.3, 0.5, 8, 1, true), M(0, 0, 0)], [new THREE.ConeGeometry(0.32, 0.9, 8), M(0, -0.65, 0, 0, 1, -1, 1)], ...[0, 1, 2, 3].map((k) => [new THREE.BoxGeometry(0.05, 2.3, 0.05), M(Math.cos(k * HP) * 0.42, 1.3, Math.sin(k * HP) * 0.42, 0, 1, 1, 1, -Math.sin(k * HP) * 0.3, Math.cos(k * HP) * 0.3)])]), gold: parts([[new THREE.TorusGeometry(0.76, 0.06, 5, 16), M(0, 0.25, 0, 0, 1, 1, 1, HP)], [new THREE.ConeGeometry(0.3, 0.6, 6), M(0, 2.5, 0)]]) };
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, r = 43, x = Math.cos(a) * r, z = Math.sin(a) * r, y = 17 + (k % 2) * 2.5; kit.place(L, mats, M(x, y, z, a, 1.4)); fire.push([x, y + 0.1, z, 1.7, 2.7]); torch(x, y - 5, z); chain([x, y + 3.6, z], [x * 1.02, roofY((out(a) - r) / (out(a) - RO)) - 0.3, z * 1.02]); } }

  // ---- the south door under a violet rose
  box(mats.pier, 15, 13, 1.2, 0, 6.5, 79.4); for (const s of [-1, 1]) { add(mats.p0, new THREE.PlaneGeometry(5.4, 10.8), M(s * 2.8, 6.4, 78.7, Math.PI)); add(mats.gold, new THREE.TorusGeometry(0.42, 0.07, 6, 16), M(s * 0.6, 5.4, 78.5)); } box(mats.gold, 0.12, 10.8, 0.1, 0, 6.4, 78.68); box(mats.gold, 15.1, 0.2, 0.3, 0, 12.9, 78.75); kit.box(0, 79, 15, 2, 13);
  add(mats.rose, new THREE.CircleGeometry(5.2, 40), M(0, 19.4, H - 0.5, Math.PI)); add(mats.horn, new THREE.TorusGeometry(5.6, 0.5, 6, 40), M(0, 19.4, H - 0.6)); add(mats.gold, new THREE.TorusGeometry(5.05, 0.09, 5, 40), M(0, 19.4, H - 0.7));
  // the light of the eclipse, falling through the opening on to the seal
  { const g = new THREE.PlaneGeometry(1, 1), d = new THREE.Vector3(...ed).normalize(), c = d.clone().multiplyScalar(33), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); for (let k = 0; k < 4; k++) kit.add(mats.shaft, g, new THREE.Matrix4().compose(c, q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), k * HP / 2)), new THREE.Vector3(27, 78, 1))); g.dispose(); }
  for (const g of [pg, fr, lg, lf, silk, bar]) g.dispose();

  flames(kit, fire, { fog: 0.005, ...VIOLET_FIRE });
  return {
    spawnPoint: { x: 0, y: 0, z: 47 }, waxMat: mats.wax,
    lightingPalette: {
      background: 0x07040d, fog: { color: 0x1a1030, density: 0.0062 }, hemi: { sky: 0xb0a4d0, ground: 0x5a4a78, intensity: 3.3 },
      key: { color: 0xd8c4ff, intensity: 2.0, pos: [0, 56, -50] }, fill: { color: 0xffc890, intensity: 0.6, pos: [30, 60, 70] },
      torch: { color: 0xa050ff, flame: 0xd8a0ff, halo: 0x9a40ff, intensity: 78, range: 30 }, candle: 0xffc080,
      particles: { kind: 'embers', color: 0xb070ff, count: 340, size: 0.055 }, exposure: 1.15,
    },
  };
}
