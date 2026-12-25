// The rooms of the hall. Every box stands in a place of its own: a wall covered by one particular inmate (tools/skins/madwalls.py; BY says who), a floor, a light, what hangs in the air,
// and the way its buttons, arrows, marks and its strip are made (THEME, used by hallUi.js and reelUi.js).
import * as THREE from 'three';
import iron from '../assets/skins/wall_iron.webp'; import monastery from '../assets/skins/wall_monastery.webp'; import ossuary from '../assets/skins/wall_ossuary.webp'; import cathedral from '../assets/skins/wall_cathedral.webp'; import cloister from '../assets/skins/wall_cloister.webp';
import hangedwood from '../assets/skins/wall_hangedwood.webp'; import foundry from '../assets/skins/wall_foundry.webp'; import throne from '../assets/skins/wall_throne.webp'; import coven from '../assets/skins/wall_coven.webp'; import vestry from '../assets/skins/wall_vestry.webp'; import shambles from '../assets/skins/wall_shambles.webp';
import { assetUrl } from '../core/assets.js';
import s_iron from '../assets/skins/scrap_iron.webp'; import s_monastery from '../assets/skins/scrap_monastery.webp'; import s_ossuary from '../assets/skins/scrap_ossuary.webp'; import s_cathedral from '../assets/skins/scrap_cathedral.webp'; import s_cloister from '../assets/skins/scrap_cloister.webp';
import s_hangedwood from '../assets/skins/scrap_hangedwood.webp'; import s_foundry from '../assets/skins/scrap_foundry.webp'; import s_throne from '../assets/skins/scrap_throne.webp'; import s_coven from '../assets/skins/scrap_coven.webp'; import s_vestry from '../assets/skins/scrap_vestry.webp'; import s_shambles from '../assets/skins/scrap_shambles.webp';
export const WALLS = { iron, monastery, ossuary, cathedral, cloister, hangedwood, foundry, throne, coven, vestry, shambles };
const SCRAP = { iron: s_iron, monastery: s_monastery, ossuary: s_ossuary, cathedral: s_cathedral, cloister: s_cloister, hangedwood: s_hangedwood, foundry: s_foundry, throne: s_throne, coven: s_coven, vestry: s_vestry, shambles: s_shambles };
/** The same wall in its own colours, small: what the tags and the page of a box are cut from. */
export const scrapUrl = (id) => assetUrl(SCRAP[id]);
export const BY = {
  iron: 'Drawn by two people who can stop whenever they like. Below the knee, by somebody who was here first.',
  monastery: 'Drawn by Bruno, who rang the bell with his forehead. The chalk was meant for the names.',
  ossuary: 'Drawn by the forty who drowned at a door that opens inwards. In the dark, by touch, all at once.',
  cathedral: 'Drawn by the Hollow Bishop, in soot. He gave all four hundred a face, and then he shut their mouths.',
  cloister: 'Drawn by the Mother of Moths, in wing dust. She ate the pupils out afterwards.',
  hangedwood: 'Drawn by the Veiled Widow, in thread. He came home in two bags, and she keeps putting him together.',
  foundry: 'Drawn by Lady Verdigris, in acid. These are only the smiles she could not fit in a jar.',
  throne: 'Drawn by the Iron Penitent, with a nail. Everyone he ever asked. He has forgiven himself for each.',
  coven: 'Drawn by the Last Count, with his tongue. He remembers every guest by the taste.',
  vestry: 'Drawn by the Scarlet Fallen, who has no skin and is trying on yours.',
  shambles: 'Drawn by Matthes, who kept the door, with his teeth. His hands were wanted elsewhere.',
};

// ink: the chalk. hot: the one second colour. key, rim: the light on the box. mv: how the drawing moves [redrawn by a shaking hand, heat, sway, breath]. air: [rise per second, drift, size, colour]
export const ROOM = {
  iron: { ink: 0xb0a696, hot: 0xb9a888, key: 0xffe2c0, rim: 0x9aa6b4, floor: 'dirt', fl: 0x8a8278, mv: [1, 0, 0, 0.1], air: [0.03, 0.02, 0.012, 0x9a948a] },
  monastery: { ink: 0x9c8a68, hot: 0xffa040, key: 0xffcf90, rim: 0x6a6458, floor: 'slabs', fl: 0x8f8470, mv: [0.35, 0.25, 0.15, 0.4], air: [0.1, 0.05, 0.011, 0xffb060] },
  ossuary: { ink: 0x8d927c, hot: 0x8fe0ae, key: 0xe6ead0, rim: 0x6fa08a, floor: 'cobble', fl: 0x84866e, mv: [0.25, 0, 0, 0.9], air: [0.015, 0.05, 0.014, 0xa8b8a0] },
  cathedral: { ink: 0x9a7c6a, hot: 0xc8602a, key: 0xffb27a, rim: 0xc04a28, floor: 'tiles', fl: 0x7c6a60, mv: [0.3, 1, 0, 0.5], air: [0.42, 0.16, 0.013, 0xff7a30] },
  cloister: { ink: 0x8fa6b4, hot: 0x8ad0ff, key: 0xd8ecff, rim: 0x5a90b8, floor: 'ice', fl: 0x7f98a6, mv: [0.08, 0, 0, 0.7], air: [-0.16, 0.1, 0.016, 0xc8dce8] },
  hangedwood: { ink: 0xa39a74, hot: 0xe0c050, key: 0xd8d8b8, rim: 0x707850, floor: 'roots', fl: 0x6e6448, mv: [0.15, 0, 1, 0.3], air: [-0.09, 0.3, 0.018, 0x6a5c3a] },
  foundry: { ink: 0x9c8068, hot: 0xff7a1c, key: 0xffb070, rim: 0xd06020, floor: 'grate', fl: 0x7a6a5c, mv: [0.2, 0.7, 0.35, 1], air: [0.55, 0.12, 0.012, 0xffa040] },
  throne: { ink: 0x94867a, hot: 0xb82420, key: 0xf4d8c0, rim: 0x8a3430, floor: 'carpet', fl: 0x8a7468, mv: [0.12, 0, 0.45, 0.6], air: [0.02, 0.02, 0.011, 0x9a8878] },
  coven: { ink: 0x8e80a0, hot: 0xb070ff, key: 0xe8d8f4, rim: 0x7a58a8, floor: 'boards', fl: 0x74687e, mv: [0.2, 0, 0.8, 0.5], air: [0.03, 0.09, 0.013, 0xa890c0] },
  vestry: { ink: 0x9a8866, hot: 0xe8c078, key: 0xffe0b0, rim: 0x8a7858, floor: 'parquet', fl: 0x7e6c50, mv: [0.15, 0, 0.6, 0.2], air: [0.012, 0.03, 0.012, 0xa89878] },
  shambles: { ink: 0x9c9690, hot: 0xd8877e, key: 0xffe4d6, rim: 0x86989e, floor: 'gutter', fl: 0x827c78, mv: [0.7, 0, 0.2, 0.75], air: [-0.05, 0.03, 0.013, 0xb0a8a4] },
};

const FLOORS = {}; const N = 512;
/** Grey picture of a floor, drawn once; it repeats every 2.4 m. */
export function floorMap(kind) {
  if (FLOORS[kind]) return FLOORS[kind]; const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); let sd = 7 + kind.length * 31 + kind.charCodeAt(0); const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, grey = (v, a = 1) => `rgba(${v},${v},${v},${a})`;
  const line = (P, w, s) => { g.strokeStyle = s; g.lineWidth = w; for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { g.beginPath(); P.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x + ox, y + oy)); g.stroke(); } };
  const crack = (x, y, a, l, w, s) => { const P = [[x, y]]; for (let i = 0; i < 9; i++) { a += (r() - 0.5) * 1.1; x += Math.cos(a) * l / 9; y += Math.sin(a) * l / 9; P.push([x, y]); if (w > 0.9 && r() < 0.35) crack(x, y, a + (r() < 0.5 ? -0.9 : 0.9), l * 0.5, w * 0.6, s); } line(P, w, s); };
  const cells = (w, h, off, gap, f) => { for (let j = 0; j * h < N; j++) for (let i = 0; i * w < N; i++) { const x = i * w + (j % 2) * off; for (const o of [0, -N]) { g.save(); g.translate(x + o, j * h); f(w - gap, h - gap); g.restore(); } } };
  g.fillStyle = grey(kind === 'ice' ? 70 : 34); g.fillRect(0, 0, N, N); g.lineCap = 'round';
  if (kind === 'slabs') cells(128, 128, 64, 7, (w, h) => { g.fillStyle = grey(52 + (sd % 34)); r(); g.fillRect(3, 3, w, h); });
  if (kind === 'tiles') cells(64, 64, 0, 4, (w, h) => { const v = r(); if (v < 0.1) return; g.fillStyle = grey(v < 0.55 ? 26 : 78); g.fillRect(2 + v * 3, 2, w, h); });
  if (kind === 'gutter') { cells(51.2, 42.667, 25.6, 5, (w, h) => { const v = r(); if (v < 0.06) return; g.fillStyle = grey(54 + v * 34); g.beginPath(); g.moveTo(2 + r() * 5, 2); g.lineTo(w - r() * 4, 2 + r() * 2); g.lineTo(w, h - r() * 6); g.lineTo(3, h); g.fill(); g.fillStyle = grey(120, 0.2); g.fillRect(4, 3, w - 9, 2); }); for (let i = 0; i < 9; i++) crack(r() * N, r() * N, r() * 7, 170, 2, grey(8)); }
  if (kind === 'cobble') for (let i = 0; i < 330; i++) { const x = r() * N, y = r() * N, q = 12 + r() * 13, v = 48 + r() * 50; for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { g.fillStyle = grey(14); g.beginPath(); g.ellipse(x + ox, y + oy, q * 1.18, q, 0, 0, 7); g.fill(); g.fillStyle = grey(v); g.beginPath(); g.ellipse(x + ox - 1, y + oy - 2, q, q * 0.84, 0, 0, 7); g.fill(); } }
  if (kind === 'boards' || kind === 'parquet') { const w = kind === 'boards' ? 256 : 128, h = kind === 'boards' ? 42.67 : 32; cells(w, h, w * 0.43, 3, (a, b) => { const v = 40 + r() * 44; g.fillStyle = grey(v); g.fillRect(1, 1, a, b); for (let i = 0; i < 6; i++) { g.fillStyle = grey(16, 0.4); g.fillRect(r() * a * 0.5, 2 + r() * (b - 4), a * (0.3 + r() * 0.5), 1.2); } if (kind === 'boards') for (const x of [7, a - 7]) { g.fillStyle = grey(8); g.beginPath(); g.arc(x, b / 2, 2.6, 0, 7); g.fill(); } }); }
  if (kind === 'grate') { g.fillStyle = grey(6); g.fillRect(0, 0, N, N); for (let i = 0; i < 16; i++) { g.fillStyle = grey(84); g.fillRect(i * 32, 0, 9, N); g.fillStyle = grey(120); g.fillRect(i * 32, 0, 2, N); } for (let j = 0; j < 4; j++) { g.fillStyle = grey(66); g.fillRect(0, j * 128, N, 14); for (let i = 0; i < 8; i++) { g.fillStyle = grey(130); g.beginPath(); g.arc(i * 64 + 20, j * 128 + 7, 4, 0, 7); g.fill(); } } }
  if (kind === 'roots') for (let i = 0; i < 34; i++) { const v = 40 + r() * 55; crack(r() * N, r() * N, r() * 7, 330, 3 + r() * 9, grey(v)); }
  if (kind === 'ice') { for (let i = 0; i < 16; i++) crack(r() * N, r() * N, r() * 7, 420, 1.2 + r() * 2, grey(190, 0.6)); for (let i = 0; i < 12; i++) crack(r() * N, r() * N, r() * 7, 260, 3, grey(12, 0.5)); }
  if (kind === 'carpet') { cells(128, 128, 0, 6, (a, b) => { g.fillStyle = grey(48 + r() * 22); g.fillRect(2, 2, a, b); }); }
  if (kind === 'dirt') for (let i = 0; i < 26; i++) crack(r() * N, r() * N, r() * 7, 200, 1.4, grey(12));
  for (let i = 0; i < 1500; i++) { g.fillStyle = grey(i % 3 ? 110 : 0, 0.03 + r() * 0.08); g.beginPath(); g.ellipse(r() * N, r() * N, 2 + r() * 11, 1 + r() * 5, r() * 3, 0, 7); g.fill(); } if (kind !== 'ice' && kind !== 'grate') for (let i = 0; i < 5; i++) crack(r() * N, r() * N, r() * 7, 260, 1.5, grey(8));
  const T = new THREE.CanvasTexture(c); T.wrapS = T.wrapT = THREE.RepeatWrapping; T.anisotropy = 4; return (FLOORS[kind] = T);
}
