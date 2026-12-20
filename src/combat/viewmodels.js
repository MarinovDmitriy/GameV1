// First-person weapon viewmodels for LAST BELL.
// Procedural, no external assets: 2D silhouettes extruded with rounded bevels, lathed barrels and
// cylinders, lofted sword blades, tubes for guards/filigree, plus small canvas textures generated once
// at startup (wood grain, checkering, scroll engraving, bone, silk wrap, hamon, rune glyphs) and a warm
// torch-lit equirect environment so metal reads as metal.
// Coordinates: models are authored in "gun space" — u = forward (maps to -Z), y = up, x = width;
// origin = firing hand (top of the grip). The visible flank in first person is -X (the left side).
// Every weapon is merged per material afterwards (see mergeWeapon): ~8-14 draw calls per viewmodel.
// Tier colour language: T0/T1 iron + bone + wood (ember/crimson), T2 blued steel + brass (pale ice),
// T3 void-violet steel + bone (violet emissive), T4 black lacquer / silver + gold (crimson + gold).
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const VIEWMODEL_IDS = ['sayo', 'katana', 'shotgun', 'smg', 'rifle', 'waveblade', 'skullmg', 'flamer', 'victoria', 'sayonara', 'maul', 'crossbow', 'censer', 'runecannon', 'organ'];

const HAS_DOM = typeof document !== 'undefined';
const CRIMSON = 0xff1e3c, GOLD = 0xffc85a, VIOLET = 0xa050ff, ICE = 0x7fd8ff, PSALM = 0xbfe6ff,
  AMBER = 0xff8a2a, FLAME = 0xff6a10, EMBER = 0xff5a1a;

// ================================================================= canvas textures
function rng(seed) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
const CANVAS = {};
/** Texture object over a cached canvas (own repeat/offset; the image uploads once). */
function tx(name, rep = [1, 1], srgb = true, off) {
  if (!HAS_DOM) return null;
  const c = CANVAS[name] ?? (CANVAS[name] = PAINT[name]());
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.repeat.set(rep[0], rep[1]);
  if (off) t.offset.set(off[0], off[1]);
  return t;
}
const PAINT = {
  // walnut: grain runs along canvas x (= u, along the stock)
  wood() {
    const [c, g] = cnv(512, 256), r = rng(7);
    g.fillStyle = '#5a2f17'; g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 140; i++) {
      const y0 = r() * 256, a = 2 + r() * 6, f = 0.004 + r() * 0.01, ph = r() * 6;
      const l = r();
      g.strokeStyle = l < 0.5 ? `rgba(30,12,4,${0.15 + r() * 0.35})` : `rgba(170,100,52,${0.08 + r() * 0.2})`;
      g.lineWidth = 0.6 + r() * 2.4; g.beginPath();
      for (let x = -4; x <= 516; x += 8) { const y = y0 + Math.sin(x * f + ph) * a + Math.sin(x * f * 3.1 + ph) * a * 0.3; x < 0 ? g.moveTo(x, y) : g.lineTo(x, y); }
      g.stroke();
      if (y0 < 4 || y0 > 252) continue;
    }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(20,8,2,${0.25 + r() * 0.3})`; g.fillRect(r() * 512, r() * 256, 1 + r() * 3, 1); }
    return c;
  },
  // diamond checkering (bump): raised diamonds, dark grooves
  checker() {
    const [c, g] = cnv(128, 128);
    g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = '#1a1a1a'; g.lineWidth = 3.2;
    for (let i = -8; i <= 16; i++) {
      g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16 + 128, 128); g.stroke();
      g.beginPath(); g.moveTo(i * 16, 128); g.lineTo(i * 16 + 128, 0); g.stroke();
    }
    return c;
  },
  // acanthus scroll engraving (bump): mid-grey field, dark cut lines
  scroll() {
    const [c, g] = cnv(512, 512), r = rng(21);
    g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512);
    g.lineCap = 'round';
    const curl = (x, y, R, dir, rot) => {
      g.beginPath();
      for (let a = 0; a < Math.PI * 3.2; a += 0.12) {
        const rr = R * (1 - a / (Math.PI * 3.6)), px = x + Math.cos(a * dir + rot) * rr, py = y + Math.sin(a * dir + rot) * rr;
        a === 0 ? g.moveTo(px, py) : g.lineTo(px, py);
      }
      g.stroke();
      for (let k = 0; k < 5; k++) { // leaves off the outer arc
        const a = rot + dir * (0.4 + k * 0.55), lx = x + Math.cos(a) * R, ly = y + Math.sin(a) * R;
        g.beginPath(); g.moveTo(lx, ly);
        g.quadraticCurveTo(lx + Math.cos(a + dir * 0.9) * R * 0.45, ly + Math.sin(a + dir * 0.9) * R * 0.45, lx + Math.cos(a + dir * 0.3) * R * 0.5, ly + Math.sin(a + dir * 0.3) * R * 0.5);
        g.stroke();
      }
    };
    for (let i = 0; i < 26; i++) {
      const x = r() * 512, y = r() * 512, R = 26 + r() * 34, dir = r() < 0.5 ? 1 : -1, rot = r() * 6.28;
      for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) {
        g.strokeStyle = '#2a2a2a'; g.lineWidth = 3.2; curl(x + ox, y + oy, R, dir, rot);
        g.strokeStyle = '#a8a8a8'; g.lineWidth = 1; curl(x + ox + 1.5, y + oy + 1.5, R, dir, rot);
      }
    }
    // stipple background between scrolls
    for (let i = 0; i < 2600; i++) { g.fillStyle = 'rgba(60,60,60,0.5)'; g.fillRect(r() * 512, r() * 512, 1.4, 1.4); }
    return c;
  },
  bone() {
    const [c, g] = cnv(256, 256), r = rng(3);
    g.fillStyle = '#e4d6b4'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 60; i++) {
      const x = r() * 256, y = r() * 256, R = 10 + r() * 40, gr = g.createRadialGradient(x, y, 0, x, y, R);
      const dark = r() < 0.6;
      gr.addColorStop(0, dark ? 'rgba(150,120,80,0.12)' : 'rgba(255,250,235,0.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2);
    }
    g.strokeStyle = 'rgba(90,64,40,0.3)'; g.lineWidth = 0.8;
    for (let i = 0; i < 8; i++) {
      let x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += (r() - 0.3) * 18; y += (r() - 0.5) * 10; g.lineTo(x, y); }
      g.stroke();
    }
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(110,85,55,${r() * 0.25})`; g.fillRect(r() * 256, r() * 256, 1, 1); }
    return c;
  },
  // katana tsuka-ito: black silk wrap crossing over white rayskin, a diamond window per tile
  ito() {
    const [c, g] = cnv(128, 128), r = rng(11);
    g.fillStyle = '#ece6da'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(150,140,120,${r() * 0.5})`; g.beginPath(); g.arc(r() * 128, r() * 128, 0.8 + r() * 1.6, 0, 7); g.fill(); }
    const band = (flip) => {
      g.save(); g.translate(64, 64); g.scale(flip, 1);
      g.fillStyle = '#16121a';
      g.beginPath(); g.moveTo(-80, -64); g.lineTo(-30, -64); g.lineTo(80, 64); g.lineTo(30, 64); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(120,30,44,0.9)'; g.lineWidth = 1.2;                 // crimson silk fibres
      for (let k = -60; k <= 60; k += 5) { g.beginPath(); g.moveTo(-55 + k * 0.1, -64 + k); g.lineTo(-25 + k * 0.1 + 20, -64 + k + 18); g.stroke(); }
      g.strokeStyle = 'rgba(0,0,0,0.9)'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(-80, -64); g.lineTo(30, 64); g.moveTo(-30, -64); g.lineTo(80, 64); g.stroke();
      g.restore();
    };
    band(1); band(-1);
    g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(10, 0); g.lineTo(64, 60); g.stroke();
    return c;
  },
  // spiral leather wrap
  leather() {
    const [c, g] = cnv(128, 128), r = rng(5);
    g.fillStyle = '#3a2418'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 4; i++) {
      g.save(); g.translate(0, i * 32);
      const gr = g.createLinearGradient(0, 0, 0, 32);
      gr.addColorStop(0, '#24160e'); gr.addColorStop(0.3, '#5a3a24'); gr.addColorStop(0.7, '#4a2e1c'); gr.addColorStop(1, '#140c08');
      g.fillStyle = gr; g.fillRect(0, 0, 128, 32); g.restore();
    }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.3})`; g.fillRect(r() * 128, r() * 128, 1, 1); }
    return c;
  },
  // katana blade steel in (t along blade, v edge->spine) space: bright frosted hamon, mirror ji, burnished shinogi-ji
  hamon() {
    const [c, g] = cnv(512, 128), r = rng(13);
    const gr = g.createLinearGradient(0, 0, 0, 128);   // canvas top = spine (v=1)
    gr.addColorStop(0, '#5c616c'); gr.addColorStop(0.3, '#6a707c'); gr.addColorStop(0.34, '#8e95a2'); gr.addColorStop(1, '#a0a7b4');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(255,255,255,${r() * 0.07})`; g.lineWidth = 1; const y = 40 + r() * 80; g.beginPath(); g.moveTo(0, y); g.lineTo(512, y + (r() - 0.5) * 4); g.stroke(); }
    // hamon: notare/gunome wave
    g.beginPath(); g.moveTo(0, 128);
    for (let x = 0; x <= 512; x += 4) g.lineTo(x, 92 - 9 * Math.sin(x * 0.045) - 5 * Math.sin(x * 0.13 + 1) - (x > 440 ? (x - 440) * 0.3 : 0));
    g.lineTo(512, 128); g.closePath();
    g.save(); g.shadowColor = 'rgba(255,255,255,0.9)'; g.shadowBlur = 10; g.fillStyle = '#e6eaf2'; g.fill(); g.restore();
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.6})`; const x = r() * 512; g.fillRect(x, 84 - 12 * Math.sin(x * 0.045) + r() * 10, 1.2, 1.2); }
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(0, 122, 512, 6);       // honed edge
    return c;
  },
  // wave blade: blued steel body, silver wave edge, rune fuller (map)
  wave() {
    const [c, g] = cnv(512, 128), r = rng(17);
    const gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, '#2c3c62'); gr.addColorStop(0.55, '#33476e'); gr.addColorStop(0.62, '#b8c4d8'); gr.addColorStop(1, '#e4ecf6');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 128);
    g.beginPath(); g.moveTo(0, 128);
    for (let x = 0; x <= 512; x += 4) g.lineTo(x, 80 - 8 * Math.sin(x * 0.06));
    g.lineTo(512, 128); g.closePath(); g.fillStyle = '#d8e2f0'; g.fill();
    g.fillStyle = '#121a2c'; g.fillRect(20, 30, 400, 20);                      // fuller channel
    for (let i = 0; i < 50; i++) { g.strokeStyle = `rgba(160,200,255,${r() * 0.12})`; const y = r() * 70; g.beginPath(); g.moveTo(0, y); g.lineTo(512, y + (r() - 0.5) * 6); g.stroke(); }
    return c;
  },
  // emissive for the wave blade: runes in the fuller + a thin line along the edge
  waveE() {
    const [c, g] = cnv(512, 128);
    g.fillStyle = '#000'; g.fillRect(0, 0, 512, 128);
    g.save(); g.translate(0, 0); drawRunes(g, 30, 33, 380, 14, 23); g.restore();
    g.fillStyle = '#3a8ab8'; g.fillRect(20, 38, 400, 4);
    g.beginPath(); g.moveTo(0, 124);
    for (let x = 0; x <= 512; x += 4) g.lineTo(x, 122 - 1.5 * Math.sin(x * 0.06));
    g.strokeStyle = '#7fd8ff'; g.lineWidth = 3; g.stroke();
    return c;
  },
  // soul reaper blade: void-black steel, violet-white edge band (map) + glowing edge and runes (emissive)
  reap() {
    const [c, g] = cnv(512, 128), r = rng(19);
    const gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, '#2a2236'); gr.addColorStop(0.6, '#3a2e4e'); gr.addColorStop(0.75, '#9a88b8'); gr.addColorStop(1, '#e6dcf4');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(200,160,255,${r() * 0.1})`; const y = r() * 90; g.beginPath(); g.moveTo(0, y); g.lineTo(512, y + (r() - 0.5) * 8); g.stroke(); }
    return c;
  },
  reapE() {
    const [c, g] = cnv(512, 128);
    g.fillStyle = '#000'; g.fillRect(0, 0, 512, 128);
    drawRunes(g, 40, 40, 300, 16, 31);
    g.fillStyle = '#5a2a9a'; g.fillRect(0, 112, 512, 16);
    g.fillStyle = '#c890ff'; g.fillRect(0, 122, 512, 6);
    return c;
  },
  // rune glyph strip (white on black), tiled along strips; tinted by vertex colour
  runes() {
    const [c, g] = cnv(512, 64);
    g.fillStyle = '#000'; g.fillRect(0, 0, 512, 64);
    drawRunes(g, 8, 10, 496, 44, 5);
    return c;
  },
  // torch-lit chapel environment (equirect): dark vault, warm torches around the horizon, a cold window
  env() {
    const [c, g] = cnv(512, 256), r = rng(29);
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#2a2636'); gr.addColorStop(0.3, '#4a4152'); gr.addColorStop(0.47, '#7a6252'); gr.addColorStop(0.53, '#5a4434');
    gr.addColorStop(0.7, '#2e231c'); gr.addColorStop(1, '#141010');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
    const blob = (x, y, rx, ry, col, a) => {
      g.save(); g.translate(x, y); g.scale(rx, ry);
      const b = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      b.addColorStop(0, `rgba(${col},${a})`); b.addColorStop(0.35, `rgba(${col},${a * 0.5})`); b.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = b; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
    };
    for (let i = 0; i < 9; i++) blob((i / 9) * 512 + r() * 20, 112 + r() * 14, 20 + r() * 10, 14 + r() * 6, '255,170,90', 0.85);
    blob(64, 108, 60, 26, '255,190,120', 1);           // big key torch (left-forward)
    blob(200, 60, 90, 40, '150,150,210', 0.55);        // cold window light, up
    blob(330, 40, 120, 30, '120,110,160', 0.35);
    blob(450, 100, 50, 22, '255,140,80', 0.7);
    for (const x of [0, 512]) blob(x, 108, 40, 20, '255,170,90', 0.8);
    g.fillStyle = 'rgba(255,230,200,0.9)'; g.fillRect(186, 30, 30, 50);  // window panes
    g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(199, 30, 3, 50); g.fillRect(186, 52, 30, 3);
    return c;
  },
};
// carved runic glyphs (angular strokes) in a row
function drawRunes(g, x0, y0, w, h, seed) {
  const r = rng(seed), n = Math.max(1, Math.round(w / (h * 1.1)));
  g.strokeStyle = '#fff'; g.lineWidth = Math.max(2, h * 0.11); g.lineCap = 'square'; g.lineJoin = 'miter';
  g.shadowColor = '#fff'; g.shadowBlur = h * 0.15;
  for (let i = 0; i < n; i++) {
    const cx = x0 + (i + 0.5) * (w / n), hw = h * 0.3, top = y0, bot = y0 + h;
    g.beginPath(); g.moveTo(cx, top); g.lineTo(cx, bot);   // stave
    const k = Math.floor(r() * 6);
    if (k === 0) { g.moveTo(cx, top + h * 0.2); g.lineTo(cx + hw, top); g.moveTo(cx, top + h * 0.45); g.lineTo(cx + hw, top + h * 0.25); }
    else if (k === 1) { g.moveTo(cx - hw, top + h * 0.3); g.lineTo(cx + hw, top + h * 0.6); }
    else if (k === 2) { g.moveTo(cx, top); g.lineTo(cx + hw, top + h * 0.3); g.lineTo(cx, top + h * 0.6); }
    else if (k === 3) { g.moveTo(cx - hw, top); g.lineTo(cx, top + h * 0.35); g.lineTo(cx + hw, top); }
    else if (k === 4) { g.moveTo(cx - hw, top + h * 0.7); g.lineTo(cx, top + h * 0.45); g.lineTo(cx + hw, top + h * 0.7); }
    else { g.moveTo(cx - hw, top + h * 0.2); g.lineTo(cx + hw, top + h * 0.8); g.moveTo(cx + hw, top + h * 0.2); g.lineTo(cx - hw, top + h * 0.8); }
    g.stroke();
  }
  g.shadowBlur = 0;
}

let ENV = null;
export function envTex() {
  if (!HAS_DOM) return null;
  if (!ENV) { ENV = tx('env'); ENV.mapping = THREE.EquirectangularReflectionMapping; ENV.wrapS = ENV.wrapT = THREE.ClampToEdgeWrapping; }
  return ENV;
}

// ================================================================= materials
// c colour, m metalness, r roughness, ei env intensity, bump (+bs, rep), map (+rep), phys clearcoat cc/ccr
const MAT_DEFS = {
  iron:      { c: 0x96959e, m: 0.85, r: 0.4, bump: 'scroll', bs: 1.2, rep: 9 },
  ironDark:  { c: 0x4a4950, m: 0.7, r: 0.42 },
  steel:     { c: 0xb0b4be, m: 1, r: 0.24 },
  blued:     { c: 0x6a84bc, m: 0.9, r: 0.28, bump: 'scroll', bs: 1.1, rep: 9 },
  bluedDark: { c: 0x34405e, m: 0.75, r: 0.34 },
  silver:    { c: 0xe2e6ee, m: 1, r: 0.16, bump: 'scroll', bs: 1.1, rep: 8 },
  brass:     { c: 0xd29a44, m: 1, r: 0.3 },
  gold:      { c: 0xffc760, m: 1, r: 0.18 },
  goldEng:   { c: 0xffc760, m: 1, r: 0.22, bump: 'scroll', bs: 1.4, rep: 14 },
  bronze:    { c: 0x9a6a3a, m: 0.9, r: 0.42 },
  copper:    { c: 0xc8744a, m: 1, r: 0.34 },
  voidSteel: { c: 0x8a70b8, m: 0.85, r: 0.3, bump: 'scroll', bs: 1.2, rep: 9 },
  voidDark:  { c: 0x3c2e54, m: 0.7, r: 0.38 },
  lacquer:   { phys: true, c: 0x2a2630, m: 0.4, r: 0.38, cc: 1, ccr: 0.1 },
  lacquerGrip: { phys: true, c: 0x2a1418, m: 0.2, r: 0.55, cc: 0.6, ccr: 0.3, bump: 'checker', bs: 1.6, rep: 26 },
  crimson:   { phys: true, c: 0x6a0a16, m: 0.3, r: 0.35, cc: 1, ccr: 0.08 },
  bone:      { c: 0xffffff, m: 0, r: 0.5, map: 'bone', rep: 9 },
  boneGrip:  { c: 0xfff6e8, m: 0, r: 0.55, map: 'bone', rep: 9, bump: 'checker', bs: 1.6, rep2: 26 },
  wood:      { phys: true, c: 0xffffff, m: 0, r: 0.55, map: 'wood', rep: 4, cc: 0.5, ccr: 0.35 },
  woodGrip:  { phys: true, c: 0xffffff, m: 0, r: 0.6, map: 'wood', rep: 4, cc: 0.3, ccr: 0.4, bump: 'checker', bs: 1.6, rep2: 26 },
  ebony:     { phys: true, c: 0x6a5048, m: 0, r: 0.45, map: 'wood', rep: 4, cc: 0.8, ccr: 0.2 },
  leather:   { c: 0xffffff, m: 0, r: 0.7, map: 'leather', rep: [3, 18], bump: 'leather', bs: 1.5 },
  ito:       { c: 0xffffff, m: 0, r: 0.65, map: 'ito', rep: [3, 9], bump: 'ito', bs: 1.2 },
  ivory:     { phys: true, c: 0xe6d8b6, m: 0, r: 0.42, cc: 0.3, ccr: 0.4 },
  shell:     { phys: true, c: 0x8a1420, m: 0.1, r: 0.45, cc: 0.6, ccr: 0.3 },
};
const MATS = {};
export function mat(name) {
  if (MATS[name]) return MATS[name];
  if (name === 'glow') {
    // unlit; colour comes from per-geometry (HDR) vertex colours so every emissive accent shares one material
    return (MATS.glow = new THREE.MeshBasicMaterial({ vertexColors: true }));
  }
  if (name === 'runes') {
    return (MATS.runes = new THREE.MeshBasicMaterial({ map: tx('runes', [1, 1], false), vertexColors: true, transparent: true,
      blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  }
  const d = MAT_DEFS[name];
  if (!d) throw new Error(`unknown viewmodel material ${name}`);
  const o = { color: d.c, metalness: d.m, roughness: d.r, envMap: envTex(), envMapIntensity: d.ei ?? (d.m > 0.5 ? 1.8 : 0.9) };
  const rep = Array.isArray(d.rep) ? d.rep : [d.rep ?? 1, d.rep ?? 1];
  if (d.map) o.map = tx(d.map, rep);
  if (d.bump) {
    const r2 = d.rep2 ? [d.rep2, d.rep2] : rep;
    o.bumpMap = tx(d.bump, r2, false); o.bumpScale = d.bs ?? 1;
  }
  if (d.phys) { o.clearcoat = d.cc ?? 0; o.clearcoatRoughness = d.ccr ?? 0.2; }
  return (MATS[name] = d.phys ? new THREE.MeshPhysicalMaterial(o) : new THREE.MeshStandardMaterial(o));
}

// Engraved name plate: recessed letters (bump) inlaid with glowing metal (emissive), scrollwork border.
const ENGRAVE = {};
function engraveMat(text, o) {
  if (ENGRAVE[text]) return ENGRAVE[text];
  if (!HAS_DOM) return (ENGRAVE[text] = new THREE.MeshStandardMaterial({ color: 0x333333 }));
  const W = 1024, H = 160;
  const [cv, g] = cnv(W, H), [bm, b] = cnv(W, H), [em, e] = cnv(W, H);
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, o.bg[1]); grad.addColorStop(0.5, o.bg[0]); grad.addColorStop(1, o.bg[2]);
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  const r = rng(41);
  for (let i = 0; i < 160; i++) { g.strokeStyle = `rgba(255,255,255,${r() * 0.05})`; const y = r() * H; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  b.fillStyle = '#808080'; b.fillRect(0, 0, W, H);
  e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
  // double rim + corner curls
  const rim = (c, col, lw) => {
    c.strokeStyle = col; c.lineWidth = lw;
    c.strokeRect(9, 9, W - 18, H - 18); c.lineWidth = lw * 0.5; c.strokeRect(20, 20, W - 40, H - 40);
    for (const [x, s] of [[46, 1], [W - 46, -1]]) {
      c.beginPath();
      for (let a = 0; a < Math.PI * 2.6; a += 0.1) { const rr = 26 * (1 - a / 9); const px = x + s * Math.cos(a) * rr, py = H / 2 + Math.sin(a) * rr; a === 0 ? c.moveTo(px, py) : c.lineTo(px, py); }
      c.stroke();
      c.beginPath(); c.moveTo(x + s * 26, H / 2); c.lineTo(x + s * 60, H / 2); c.stroke();
    }
  };
  rim(g, o.ink, 4); rim(b, '#000', 5); rim(e, o.rimGlow ?? '#333', 3);
  const font = `bold 104px "Cinzel", "Trajan Pro", Georgia, "DejaVu Serif", "Times New Roman", serif`;
  for (const c of [g, b, e]) {
    c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle';
    if ('letterSpacing' in c) c.letterSpacing = '16px';
  }
  const mw = g.measureText(text).width, maxW = W - 200, sx = Math.min(1, maxW / mw);
  const draw = (c, fill, dx, dy, blur = 0, col) => {
    c.save(); c.translate(W / 2 + dx, H / 2 + 6 + dy); c.scale(sx, 1);
    if (blur) { c.shadowColor = col; c.shadowBlur = blur; }
    c.fillStyle = fill; c.fillText(text, 0, 0); c.restore();
  };
  draw(g, 'rgba(0,0,0,0.95)', -3, -3);          // cut wall in shadow (upper-left)
  draw(g, 'rgba(255,255,255,0.35)', 3, 3);      // lit lower wall
  draw(g, o.ink, 0, 0);
  draw(b, '#000', 0, 0, 3, '#000');              // recessed letters
  draw(e, o.glowInk ?? '#fff', 0, 0, 14, o.glowInk ?? '#fff');
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const bump = new THREE.CanvasTexture(bm); bump.anisotropy = 8;
  const emap = new THREE.CanvasTexture(em); emap.colorSpace = THREE.SRGBColorSpace; emap.anisotropy = 8;
  return (ENGRAVE[text] = new THREE.MeshStandardMaterial({
    map, bumpMap: bump, bumpScale: 2, emissiveMap: emap, emissive: o.glow, emissiveIntensity: o.glowK,
    metalness: 0.75, roughness: 0.3, envMap: envTex(), envMapIntensity: 1.4,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }));
}

// ================================================================= geometry helpers
// toCreasedNormals hashes positions at 1/100 unit; our parts are millimetres, so crease at 10^4 scale.
function crease(g, angle = 0.6) {
  g.scale(1e4, 1e4, 1e4);
  const o = toCreasedNormals(g, angle);
  o.scale(1e-4, 1e-4, 1e-4);
  return o;
}
/** Shape from a point list: [x,y] line, ['q', cx,cy, x,y] quadratic, ['c', c1x,c1y, c2x,c2y, x,y] bezier. */
function mkShape(pts, Cls = THREE.Shape) {
  const s = new Cls();
  pts.forEach((p, i) => {
    if (i === 0) s.moveTo(p[0], p[1]);
    else if (p[0] === 'q') s.quadraticCurveTo(p[1], p[2], p[3], p[4]);
    else if (p[0] === 'c') s.bezierCurveTo(p[1], p[2], p[3], p[4], p[5], p[6]);
    else s.lineTo(p[0], p[1]);
  });
  return s;
}
/** Side profile (u forward, y up) extruded symmetrically across X to total width w, rounded bevel. */
function prof(pts, w, bevel = 0.003, holes, segs = 2, curveSeg = 6) {
  const s = mkShape(pts);
  if (holes) for (const h of holes) s.holes.push(mkShape(h, THREE.Path));
  const b = Math.min(bevel, w * 0.3);
  const depth = Math.max(w - 2 * b, 0.0004);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b * 0.7, bevelOffset: -b * 0.7,
    bevelSegments: segs, curveSegments: curveSeg, steps: 1 });
  g.translate(0, 0, -depth / 2);
  g.rotateY(Math.PI / 2); // shape x(u) -> -Z, depth -> X
  return crease(g);
}
/** Shape in the cross-section plane (x, y) extruded along the barrel from u0 to u1. */
function xsec(pts, u0, u1, bevel = 0.002, holes, curveSeg = 8) {
  const s = mkShape(pts);
  if (holes) for (const h of holes) s.holes.push(mkShape(h, THREE.Path));
  const b = Math.min(bevel, (u1 - u0) * 0.3);
  const depth = Math.max(u1 - u0 - 2 * b, 0.0002);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b * 0.7, bevelOffset: -b * 0.7, bevelSegments: 2, curveSegments: curveSeg });
  g.translate(0, 0, -(u0 + b) - depth);   // z from -(u1-b) .. -(u0+b)
  return crease(g);
}
/** Rounded box spanning u0..u1 (forward), centred on x/y. */
function rbox(w, h, u0, u1, r = 0.003, segs = 2) {
  const L = Math.abs(u1 - u0), rr = Math.max(1e-5, Math.min(r, w / 2 - 1e-5, h / 2 - 1e-5, L / 2 - 1e-5));
  const g = new RoundedBoxGeometry(w, h, L, segs, rr);
  g.translate(0, 0, -(u0 + u1) / 2);
  return g;
}
/** Cylinder along the barrel axis from u0 to u1; rF = radius at the front (u1). */
function cyl(rF, rB, u0, u1, seg = 16, flat = false) {
  const g = new THREE.CylinderGeometry(rF, rB, Math.abs(u1 - u0), seg, 1);
  g.rotateX(-Math.PI / 2); // +Y (top) -> -Z (forward)
  if (flat) g.rotateZ(Math.PI / seg);
  g.translate(0, 0, -(u0 + u1) / 2);
  return seg <= 10 ? crease(g, 0.5) : g;
}
/** Lathe around the barrel axis; pts = [[radius, u], ...] with u increasing. */
function lathe(pts, seg = 24, ang = 0.75) {
  const g = new THREE.LatheGeometry(pts.map(([r, u]) => new THREE.Vector2(Math.max(r, 0), u)), seg);
  g.rotateX(-Math.PI / 2);
  return crease(g, ang);
}
/** Ribbed lathe: alternating radii (grooved pump grips, vertebra jackets). */
function ribbed(r0, r1, u0, u1, n, seg = 20) {
  const pts = [[r1 * 0.9, u0]];
  for (let i = 0; i < n; i++) {
    const a = u0 + (u1 - u0) * (i / n), b = u0 + (u1 - u0) * ((i + 1) / n), m = (a + b) / 2;
    pts.push([r1, a + (b - a) * 0.08], [r0 + (r1 - r0) * 0.2, m - (b - a) * 0.08], [r0, m], [r0 + (r1 - r0) * 0.2, m + (b - a) * 0.08], [r1, b - (b - a) * 0.08]);
  }
  pts.push([r1 * 0.9, u1]);
  return lathe(pts, seg, 0.9);
}
/** Fluted (star cross-section) sleeve from u0 to u1. */
function fluted(rOut, rIn, n, u0, u1) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? rIn : rOut;
    pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  return xsec(pts, u0, u1, 0.0015);
}
/** Tube along gun-space points [[x, y, u], ...]. */
function tube(pts, r, seg = 24, rad = 8, closed = false) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, u]) => new THREE.Vector3(x, y, -u)), closed, 'centripetal');
  return new THREE.TubeGeometry(curve, seg, r, rad, closed);
}
/** Ring around the barrel axis at u. */
function ring(r, t, u, rad = 8, seg = 24) {
  const g = new THREE.TorusGeometry(r, t, rad, seg); g.translate(0, 0, -u); return g;
}
/** Dome-head screw facing side s (-1 = left flank / -X, +1 = right). */
function screwGeo(r, s) {
  const g = lathe([[0, 0], [r, 0], [r, r * 0.3], [r * 0.7, r * 0.6], [0, r * 0.7]], 10, 0.9);
  g.rotateY(s < 0 ? Math.PI / 2 : -Math.PI / 2);
  return g;
}
/** Curved horn/spike: cone bent along an arc (pointing +u, curling toward +y by `bend` radians). */
function horn(len, r, bend, seg = 8) {
  const g = new THREE.ConeGeometry(r, len, seg, 6);
  g.translate(0, len / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), x = p.getX(i), z = p.getZ(i), t = y / len, a = bend * t, R = len / Math.max(bend, 1e-3);
    // bend in the y-z plane: arc of radius R, cross-section offset rotated with the tangent
    const cy = Math.sin(a) * R, cz = (1 - Math.cos(a)) * R;
    p.setXYZ(i, x, cy - z * Math.sin(a), cz + z * Math.cos(a));
  }
  g.rotateX(-Math.PI / 2);   // +y (cone axis) -> -Z (forward); curl (+z) -> +y
  return crease(g, 0.9);
}
function add(parent, geo, m, x = 0, y = 0, u = 0) {
  const mesh = new THREE.Mesh(geo, typeof m === 'string' ? mat(m) : m);
  mesh.position.set(x, y, -u);
  parent.add(mesh);
  return mesh;
}
/** Bake an (HDR) vertex colour into a geometry for the shared glow / rune materials. */
function tint(geo, hex, k = 1) {
  const c = new THREE.Color(hex).multiplyScalar(k);
  const n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo;
}
function glow(parent, geo, hex, k, x = 0, y = 0, u = 0) { return add(parent, tint(geo, hex, k), 'glow', x, y, u); }
/** Glowing rune strip on a flank: plane of length len (along u) and height h, facing side s. */
function runes(parent, hex, k, len, h, x, y, u, s = -1) {
  const g = new THREE.PlaneGeometry(len, h), uv = g.attributes.uv, rep = len / h / 8 * 1.1;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * rep);
  g.rotateY(s < 0 ? -Math.PI / 2 : Math.PI / 2);
  return add(parent, tint(g, hex, k), 'runes', x, y, u);
}
/** Rune strip lying on top (facing +y), reading forward. */
function runesTop(parent, hex, k, len, h, y, u) {
  const g = new THREE.PlaneGeometry(len, h), uv = g.attributes.uv, rep = len / h / 8 * 1.1;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * rep);
  g.rotateX(-Math.PI / 2); g.rotateY(Math.PI / 2);
  return add(parent, tint(g, hex, k), 'runes', 0, y, u);
}
function marker(parent, x, y, u) { const o = new THREE.Object3D(); o.position.set(x, y, -u); parent.add(o); return o; }
/** Animated sub-part rotating about an X axis through (y, u); children are authored in gun space. */
function pivotAt(parent, y, u) {
  const g = new THREE.Group(); g.position.set(0, y, -u); parent.add(g);
  const inner = new THREE.Group(); inner.position.set(0, -y, u); g.add(inner);
  return [g, inner];
}
function screws(parent, m, r, list) { for (const [x, y, u] of list) add(parent, screwGeo(r, Math.sign(x)), m, x, y, u); }
/** Trigger blade + guard loop. */
function triggerGroup(root, guardMat, trigMat, y0 = 0.006, u0 = 0) {
  add(root, prof([[u0 - 0.006, y0 + 0.004], [u0 + 0.001, y0 + 0.004], ['q', u0 + 0.002, y0 - 0.014, u0 - 0.014, y0 - 0.028], ['q', u0 - 0.006, y0 - 0.012, u0 - 0.006, y0 + 0.004]], 0.006, 0.0015), trigMat);
  add(root, tube([[0, y0, u0 + 0.034], [0, y0 - 0.02, u0 + 0.03], [0, y0 - 0.036, u0 + 0.006], [0, y0 - 0.036, u0 - 0.018], [0, y0 - 0.022, u0 - 0.036], [0, y0 - 0.004, u0 - 0.044]], 0.0034, 20, 8), guardMat);
}
/** Compress everything behind u = u0 (stocks) — keeps the near-camera part compact. */
function stock(mesh, k = 0.45, u0 = -0.1) {
  const pos = mesh.geometry.attributes.position, z0 = -u0;
  for (let i = 0; i < pos.count; i++) { const z = pos.getZ(i) + mesh.position.z; if (z > z0) pos.setZ(i, z0 + (z - z0) * k - mesh.position.z); }
  pos.needsUpdate = true;
  return mesh;
}
/** Generic pistol grip silhouette (u, y), slightly raked. */
function gripShape(uF = -0.024, uB = -0.074, top = 0.016, bot = -0.098, rake = 0.024) {
  return [[uB, top], [uF, top], ['q', uF - 0.002, top - 0.03, uF - rake * 0.6, (top + bot) / 2], ['q', uF - rake, bot + 0.012, uF - rake - 0.004, bot],
    [uB - rake - 0.002, bot - 0.002], ['q', uB - rake - 0.008, bot + 0.01, uB - rake * 0.8, (top + bot) / 2], ['q', uB - 0.006, top - 0.01, uB, top]];
}

// ================================================================= revolvers
function revolver(o) {
  const root = new THREE.Group();
  const { ax, len, frame, dark, grip, accent, glowC, slab } = o;
  // frame with cylinder window and hammer slot
  const frameShape = [[-0.082, 0.004], [0.064, 0.004], ['q', 0.075, 0.004, 0.075, 0.016], [0.075, ax + 0.022], ['q', 0.075, ax + 0.033, 0.063, ax + 0.033],
    [-0.026, ax + 0.034], ['q', -0.044, ax + 0.036, -0.052, ax + 0.026], [-0.064, ax + 0.004], ['q', -0.086, ax - 0.004, -0.09, 0.024], ['q', -0.092, 0.004, -0.082, 0.004]];
  const win = [[-0.023, ax - 0.031], [0.057, ax - 0.031], [0.057, ax + 0.026], [-0.023, ax + 0.026]];
  add(root, prof(frameShape, 0.028, 0.004, [win]), frame);
  // raised side plates + screws on both flanks
  add(root, prof([[-0.078, 0.008], [-0.026, 0.008], [-0.026, ax + 0.018], ['q', -0.04, ax + 0.022, -0.058, ax + 0.008], ['q', -0.08, ax - 0.006, -0.078, 0.008]], 0.031, 0.001), frame);
  screws(root, accent, 0.0032, [[-0.0158, 0.02, -0.04], [0.0158, 0.02, -0.04], [-0.0158, ax + 0.004, -0.06], [-0.0158, 0.012, 0.066]]);
  // barrel
  if (slab) {
    add(root, rbox(0.028, 0.05, 0.074, len - 0.012, 0.006, 3), frame, 0, ax - 0.006);
    add(root, cyl(0.011, 0.011, len - 0.016, len - 0.006, 20), 'ironDark', 0, ax);
    add(root, lathe([[0.0145, len - 0.03], [0.0165, len - 0.026], [0.0165, len - 0.006], [0.0125, len], [0.009, len], [0.009, len - 0.01]], 24), accent, 0, ax);
  } else {
    add(root, cyl(0.0168, 0.0178, 0.072, len - 0.026, 8, true), frame, 0, ax);
    add(root, prof([[0.074, ax - 0.012], [len * 0.62, ax - 0.012], ['q', len * 0.62 + 0.024, ax - 0.014, len * 0.62 + 0.014, ax - 0.032], ['q', 0.15, ax - 0.036, 0.074, ax - 0.034]], 0.02, 0.004), frame);
    add(root, lathe([[0.0175, len - 0.03], [0.021, len - 0.027], [0.021, len - 0.012], [0.0235, len - 0.009], [0.0235, len - 0.003], [0.019, len + 0.002], [0.0095, len + 0.002], [0.0095, len - 0.01]], 24), dark, 0, ax);
    add(root, ring(0.0185, 0.0022, len - 0.034, 8, 24), accent, 0, ax);
    add(root, ring(0.0182, 0.0022, 0.086, 8, 24), accent, 0, ax);
  }
  // vented top rib + sights
  const rH = slab ? 0.019 : 0.015, slots = [];
  for (let u = 0.1; u < len - 0.07; u += 0.034) slots.push([[u, ax + rH + 0.002], [u + 0.02, ax + rH + 0.002], [u + 0.02, ax + rH + 0.007], [u, ax + rH + 0.007]]);
  add(root, prof([[0.074, ax + rH - 0.004], [len - 0.03, ax + rH - 0.004], [len - 0.03, ax + rH + 0.01], [0.074, ax + rH + 0.01]], slab ? 0.012 : 0.008, 0.0015, slots), slab ? accent : frame);
  add(root, prof([[len - 0.058, ax + rH + 0.008], [len - 0.028, ax + rH + 0.008], [len - 0.03, ax + rH + 0.024], ['q', len - 0.044, ax + rH + 0.026, len - 0.058, ax + rH + 0.012]], 0.004, 0.0012), dark);
  glow(root, new THREE.SphereGeometry(0.0022, 8, 6), glowC, 3, 0, ax + rH + 0.021, len - 0.031);
  add(root, prof([[-0.036, ax + 0.032], [-0.02, ax + 0.032], [-0.02, ax + 0.042], [-0.036, ax + 0.042]], 0.014, 0.0015, [[[-0.032, ax + 0.036], [-0.024, ax + 0.036], [-0.024, ax + 0.044], [-0.032, ax + 0.044]]]), dark);
  // cylinder: lathed body, deep flutes, glowing chamber ring
  const drum = new THREE.Group(); drum.position.set(0, ax - 0.002, 0); root.add(drum);
  add(drum, lathe([[0.006, -0.022], [0.025, -0.022], [0.0305, -0.017], [0.031, -0.011], [0.031, 0.047], [0.0285, 0.053], [0.013, 0.055], [0.006, 0.055]], 30), frame);
  for (let i = 0; i < 6; i++) {
    const a = (i + 0.5) / 6 * Math.PI * 2;
    const f = add(drum, rbox(0.0075, 0.007, -0.009, 0.044, 0.0034, 3), dark, Math.cos(a) * 0.0295, Math.sin(a) * 0.0295);
    f.rotation.z = a + Math.PI / 2;
  }
  glow(drum, ring(0.0312, 0.0009, 0.05, 4, 30), glowC, 2.2);
  add(drum, cyl(0.004, 0.004, 0.05, 0.075, 10), dark);
  // hammer on its own pivot (animated: falls on the shot, re-cocks)
  const [hammer, hIn] = pivotAt(root, ax - 0.004, -0.058);
  add(hIn, prof([[-0.05, ax - 0.002], [-0.046, ax + 0.022], ['q', -0.048, ax + 0.044, -0.068, ax + 0.054], [-0.084, ax + 0.06], ['q', -0.094, ax + 0.06, -0.09, ax + 0.05],
    ['q', -0.074, ax + 0.042, -0.068, ax + 0.024], [-0.066, ax - 0.004]], 0.011, 0.0025), o.hammer ?? dark);
  // trigger + guard
  triggerGroup(root, accent, dark, 0.004, 0.006);
  // bird's-head grip, backstrap, butt cap with lanyard ring, medallions
  const gs = [[-0.034, 0.01], ['q', -0.04, -0.03, -0.054, -0.066], ['q', -0.064, -0.094, -0.06, -0.116], [-0.066, -0.124],
    [-0.1, -0.126], ['q', -0.116, -0.124, -0.113, -0.104], ['q', -0.099, -0.05, -0.098, -0.01], ['q', -0.096, 0.016, -0.088, 0.024], [-0.06, 0.012]];
  add(root, prof(gs, 0.035, 0.008, null, 3, 8), grip);
  add(root, prof([[-0.09, 0.026], ['q', -0.1, 0.016, -0.1, -0.01], ['q', -0.101, -0.05, -0.116, -0.104], ['q', -0.12, -0.128, -0.1, -0.131], [-0.064, -0.129],
    [-0.064, -0.121], [-0.1, -0.123], ['q', -0.111, -0.122, -0.109, -0.104], ['q', -0.096, -0.05, -0.095, -0.01], ['q', -0.094, 0.012, -0.086, 0.02]], 0.03, 0.003), frame);
  add(root, ring(0.006, 0.0016, 0, 6, 16), accent, 0, -0.134, -0.09).rotation.y = Math.PI / 2;
  for (const s of [-1, 1]) {
    const md = new THREE.CylinderGeometry(0.0085, 0.0095, 0.003, 20); md.rotateZ(Math.PI / 2);
    add(root, md, accent, s * 0.018, -0.05, -0.074);
    glow(root, new THREE.OctahedronGeometry(0.004, 0), glowC, 2.6, s * 0.0196, -0.05, -0.074).scale.set(0.5, 1, 1);
    // inlay channel along the panel
    glow(root, prof([[-0.044, -0.008], [-0.041, -0.008], ['q', -0.048, -0.05, -0.064, -0.1], [-0.068, -0.1], ['q', -0.052, -0.05, -0.044, -0.008]], 0.0015, 0), glowC, 2, s * 0.0178);
  }
  return { root, hammer, drum };
}

// ---- SaYo: starter gothic long-barrel revolver (iron, bone, crimson)
function buildSayo() {
  const ax = 0.045, len = 0.36;
  const r = revolver({ ax, len, frame: 'iron', dark: 'ironDark', grip: 'boneGrip', accent: 'brass', glowC: CRIMSON });
  runes(r.root, CRIMSON, 2.2, 0.17, 0.009, -0.0158, ax + 0.003, 0.2);
  return { root: r.root, muzzles: [marker(r.root, 0, ax, len + 0.01)], hammers: [r.hammer], drums: [r.drum] };
}

// ---- SAYONARA: akimbo oversized revolvers (silver, gold, crimson) with an engraved slab barrel
function buildSayonaraGun(side) {
  const ax = 0.05, len = 0.41;
  const r = revolver({ ax, len, frame: 'silver', dark: 'lacquer', grip: 'lacquerGrip', accent: 'gold', glowC: CRIMSON, slab: true, hammer: 'gold' });
  const root = r.root;
  // gold-framed engraving plate on the barrel face that looks at the player
  const pm = engraveMat('SAYONARA', { bg: ['#2a2a30', '#3e3f48', '#16161b'], ink: '#f4d48a', glow: 0xff3048, glowK: 0.9, glowInk: '#ff6a70', rimGlow: '#552020' });
  const L = 0.28, H = 0.034, u = 0.235, x = side * 0.0141;
  add(root, prof([[u - L / 2 - 0.006, ax - 0.007 - H / 2 - 0.004], [u + L / 2 + 0.006, ax - 0.007 - H / 2 - 0.004], [u + L / 2 + 0.006, ax - 0.007 + H / 2 + 0.004], [u - L / 2 - 0.006, ax - 0.007 + H / 2 + 0.004]],
    0.0295, 0.0012, [[[u - L / 2, ax - 0.007 - H / 2], [u + L / 2, ax - 0.007 - H / 2], [u + L / 2, ax - 0.007 + H / 2], [u - L / 2, ax - 0.007 + H / 2]]]), 'gold');
  const plate = add(root, new THREE.PlaneGeometry(L, H), pm, x + side * 0.0003, ax - 0.007, u);
  plate.rotation.y = side < 0 ? -Math.PI / 2 : Math.PI / 2;
  // crimson channel under the plate on the outer face, gold rune line
  glow(root, rbox(0.0296, 0.0024, 0.09, len - 0.03, 0.001, 1), CRIMSON, 2.4, 0, ax - 0.03);
  runes(root, GOLD, 1.6, 0.26, 0.012, -side * 0.0142, ax - 0.006, u);
  return { root, muzzle: marker(root, 0, ax, len + 0.01), hammer: r.hammer, drum: r.drum };
}

// ================================================================= blades
/**
 * Lofted blade along +u: edge at -y, spine at +y, diamond-ish (shinogi) cross-section, curved (sori),
 * kissaki tip. UV = (t along blade, v edge->spine) for the steel texture.
 */
function bladeGeo(o) {
  const { L, u0 = 0, N = 40, sori, tk } = o;
  const rings = [], uvs = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, u = u0 + t * L, k = t > tk ? (t - tk) / (1 - tk) : 0;
    const W = o.w(t), sp = sori * t * t - W * 0.18 * k * k;
    const eY = sp - W * Math.sqrt(Math.max(0, 1 - k * k)) + (o.edgeWave ? o.edgeWave(t) * (1 - k) : 0);
    const sY = sp - (sp - eY) * o.shK;
    const th = Math.sqrt(Math.max(0, 1 - k)), tSp = o.tSp(t) * th, tSh = o.tSh(t) * th, rid = (o.ridge ?? 0) * th;
    const z = -u;
    rings.push([[0, eY, z], [tSh, sY, z], [tSp, sp, z], [0, sp + rid, z], [-tSp, sp, z], [-tSh, sY, z]]);
    const span = Math.max(1e-5, sp + rid - eY);
    uvs.push(rings[i].map((p) => [t, (p[1] - eY) / span]));
  }
  const pos = [], uv = [];
  const push = (i, j) => { pos.push(...rings[i][j % 6]); uv.push(...uvs[i][j % 6]); };
  for (let i = 0; i < N; i++) for (let j = 0; j < 6; j++) {
    push(i, j); push(i + 1, j); push(i + 1, j + 1);
    push(i, j); push(i + 1, j + 1); push(i, j + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return crease(g, 0.42);
}

// ---- Katana: hamon steel, brass habaki, openwork iron tsuba, black/crimson ito over rayskin
function buildKatana() {
  const root = new THREE.Group(), m = new THREE.Group();
  root.add(m); m.position.z = -0.09; // hand on the middle of the handle
  const L = 0.64, u0 = 0.03;
  const bm = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: tx('hamon'), emissiveMap: tx('hamon'), emissive: 0x2a2e38, metalness: 0.92, roughness: 0.22, envMap: envTex(), envMapIntensity: 2.2, clearcoat: 0.5, clearcoatRoughness: 0.08 });
  add(m, bladeGeo({ L, u0, N: 44, sori: 0.026, tk: 0.88, shK: 0.68, w: (t) => 0.031 - 0.007 * t, tSp: (t) => 0.0034 - 0.0012 * t, tSh: (t) => 0.0042 - 0.0014 * t, ridge: 0.0008 }), bm, 0, 0.004);
  // habaki (brass collar) + seppa
  add(m, rbox(0.0115, 0.04, 0.0, 0.034, 0.003, 2), 'brass', 0, -0.012);
  for (const u of [-0.002, -0.014]) add(m, xsec(ovalPts(0.017, 0.026, 20), u - 0.002, u, 0.0005), 'brass', 0, -0.012);
  // tsuba: rounded-square iron with sukashi openwork, gold rim
  const ts = superEllipse(0.04, 0.046, 3.2, 32);
  const holes = [];
  for (const s of [-1, 1]) {
    holes.push(arcHole(s * 0.026, 0.0, 0.009, 0.016, s));
    holes.push(superEllipse(0.005, 0.007, 2, 10).map(([x, y]) => [x + s * 0.016, y + 0.028]));
  }
  add(m, xsec(ts, -0.012, -0.004, 0.0015, holes), 'iron', 0, -0.012);
  add(m, xsec(superEllipse(0.0415, 0.0475, 3.2, 32), -0.0105, -0.0055, 0.001, [superEllipse(0.038, 0.044, 3.2, 32)]), 'brass', 0, -0.012);
  // tsuka: wrapped handle with menuki, fuchi and kashira
  const tsuka = lathe([[0.0158, -0.236], [0.0152, -0.18], [0.0146, -0.12], [0.015, -0.06], [0.0158, -0.016]], 16, 1.2);
  const tm = add(m, tsuka, 'ito', 0, -0.012); tm.scale.set(0.82, 1, 1);
  add(m, lathe([[0.0168, -0.026], [0.0172, -0.02], [0.0172, -0.013], [0.0168, -0.012]], 20), 'iron', 0, -0.012).scale.set(0.84, 1, 1);
  add(m, lathe([[0.0168, -0.252], [0.0172, -0.246], [0.0164, -0.236], [0.016, -0.234], [0.012, -0.25], [0.005, -0.256], [0, -0.257]].sort((a, b) => a[1] - b[1]), 20), 'iron', 0, -0.012).scale.set(0.84, 1, 1);
  for (const s of [-1, 1]) {
    const mn = add(m, new THREE.SphereGeometry(0.007, 12, 8), 'gold', s * 0.0118, -0.012, -0.12 + s * 0.02);
    mn.scale.set(0.35, 0.8, 1.9);
  }
  // crimson sageo cord knot on the kashira
  add(m, new THREE.TorusGeometry(0.006, 0.0022, 6, 14), 'crimson', 0, -0.012, -0.258).rotation.y = Math.PI / 2;
  return { root, tip: marker(m, 0, 0.026 * 0.82 + 0.004, u0 + L), base: marker(m, 0, -0.006, u0 + L * 0.6) };
}

function ovalPts(rx, ry, n = 20) { const p = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; p.push([Math.cos(a) * rx, Math.sin(a) * ry]); } return p; }
function superEllipse(rx, ry, e, n = 24) {
  const p = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    p.push([Math.sign(c) * Math.abs(c) ** (2 / e) * rx, Math.sign(s) * Math.abs(s) ** (2 / e) * ry]);
  }
  return p;
}
function arcHole(cx, cy, r0, r1, s) {   // crescent-shaped opening
  const p = [];
  for (let i = 0; i <= 8; i++) { const a = -1.1 + (i / 8) * 2.2; p.push([cx + s * Math.cos(a) * r1 - s * r1 * 0.6, cy + Math.sin(a) * r1]); }
  for (let i = 8; i >= 0; i--) { const a = -1.0 + (i / 8) * 2.0; p.push([cx + s * Math.cos(a) * r0 - s * r1 * 0.6 + s * 0.003, cy + Math.sin(a) * r0 * 1.2]); }
  return p;
}

// ---- Wave Blade: relic greatsword-katana; blued wave-edged blade with a glowing rune fuller,
// brass winged guard, leather + brass grip, glowing pommel gem
function buildWaveblade() {
  const root = new THREE.Group(), m = new THREE.Group();
  root.add(m); m.position.z = -0.1;
  const L = 0.72, u0 = 0.05;
  const bm = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: tx('wave'), emissiveMap: tx('waveE'), emissive: 0x7fd8ff, emissiveIntensity: 1.6,
    metalness: 1, roughness: 0.2, envMap: envTex(), envMapIntensity: 1.6, clearcoat: 0.4, clearcoatRoughness: 0.1 });
  add(m, bladeGeo({ L, u0, N: 72, sori: 0.03, tk: 0.86, shK: 0.55, w: (t) => 0.06 - 0.018 * t, tSp: (t) => 0.0048 - 0.0016 * t, tSh: (t) => 0.0062 - 0.002 * t,
    ridge: 0.0012, edgeWave: (t) => 0.0045 * Math.sin(t * Math.PI * 2 * 6.5) * Math.min(1, t * 6) }), bm, 0, 0.018);
  // winged brass crossguard (cross-section plane, extruded along the blade)
  const wing = [];
  const top = [[0.0, 0.03], [0.012, 0.044], [0.006, 0.07], [0.022, 0.052], [0.03, 0.082], [0.036, 0.05], [0.016, 0.026]];
  for (const [x, y] of top) wing.push([x * 0.6, y]);
  const bot = [[0.016, -0.03], [0.04, -0.07], [0.034, -0.11], [0.02, -0.086], [0.008, -0.12], [-0.002, -0.07], [0.0, -0.034]];
  const guardShape = [[-0.016, 0.026], ...top.map(([x, y]) => [x * 0.5 - 0.005, y]).reverse().map(([x, y]) => [x, y]), ...[]];
  void guardShape; void wing;
  // wings are side profiles (u, y) extruded across x
  add(m, prof([[0.03, 0.0], [0.016, 0.03], ['q', 0.04, 0.05, 0.1, 0.07], [0.05, 0.072], ['q', 0.06, 0.09, 0.07, 0.11], [0.02, 0.08], ['q', -0.004, 0.06, -0.014, 0.02],
    [-0.016, -0.02], ['q', -0.004, -0.07, 0.03, -0.11], ['q', 0.05, -0.13, 0.11, -0.13], [0.05, -0.11], ['q', 0.08, -0.12, 0.1, -0.15], [0.03, -0.12], ['q', 0.018, -0.07, 0.03, -0.04]], 0.026, 0.005, null, 3, 8), 'brass');
  add(m, rbox(0.03, 0.074, -0.014, 0.05, 0.008, 3), 'bluedDark', 0, -0.012);
  glow(m, new THREE.OctahedronGeometry(0.011, 1), ICE, 2.4, -0.016, -0.012, 0.016).scale.set(0.5, 1.3, 1);
  glow(m, new THREE.OctahedronGeometry(0.011, 1), ICE, 2.4, 0.016, -0.012, 0.016).scale.set(0.5, 1.3, 1);
  // long two-hand grip: leather wrap between brass rings, then a spiked pommel with a gem
  add(m, lathe([[0.0165, -0.27], [0.0158, -0.2], [0.0152, -0.13], [0.0158, -0.06], [0.0168, -0.012]], 16, 1.2), 'leather', 0, -0.014).scale.set(0.85, 1, 1);
  for (const u of [-0.018, -0.1, -0.18, -0.265]) add(m, lathe([[0.0175, u - 0.006], [0.0188, u - 0.003], [0.0188, u + 0.003], [0.0175, u + 0.006]], 20), 'brass', 0, -0.014).scale.set(0.88, 1, 1);
  add(m, lathe([[0, -0.34], [0.006, -0.33], [0.016, -0.305], [0.022, -0.288], [0.02, -0.276], [0.012, -0.27]], 16), 'brass', 0, -0.014);
  glow(m, new THREE.OctahedronGeometry(0.01, 1), ICE, 2.6, 0, -0.014, -0.29).scale.set(1.25, 1.25, 0.8);
  for (const s of [-1, 1]) add(m, horn(0.03, 0.005, 0.8), 'brass', 0, -0.014 + s * 0.014, -0.296).rotation.set(0, Math.PI, s > 0 ? 0 : Math.PI);
  return { root, tip: marker(m, 0, 0.03 * 0.6 + 0.018, u0 + L), base: marker(m, 0, -0.012, u0 + L * 0.6) };
}

// ================================================================= long guns
// ---- Gravecaller: gothic trench shotgun (iron, walnut, bone, ember vents)
function buildShotgun() {
  const root = new THREE.Group();
  const ax = 0.064;
  // receiver: engraved iron with a scalloped top, loading port and side-saddle on the left flank
  add(root, prof([[-0.092, 0.018], [0.084, 0.018], ['q', 0.092, 0.018, 0.092, 0.028], [0.092, 0.08], ['q', 0.092, 0.09, 0.08, 0.09], [-0.046, 0.092],
    ['q', -0.076, 0.094, -0.09, 0.08], ['q', -0.098, 0.05, -0.092, 0.018]], 0.048, 0.006, null, 3), 'iron');
  add(root, rbox(0.03, 0.014, -0.05, 0.06, 0.004), 'ironDark', 0, 0.024);                       // loading port
  add(root, rbox(0.006, 0.05, -0.068, 0.068, 0.0025), 'leather', -0.027, 0.054);                // side saddle
  for (let i = 0; i < 4; i++) {
    const u = -0.048 + i * 0.032;
    const sh = new THREE.CylinderGeometry(0.0095, 0.0095, 0.046, 16); add(root, sh, 'shell', -0.034, 0.052, u);
    add(root, new THREE.CylinderGeometry(0.0102, 0.0102, 0.012, 16), 'brass', -0.034, 0.03, u);
  }
  screws(root, 'brass', 0.0032, [[-0.0242, 0.034, -0.078], [-0.0242, 0.08, -0.078], [-0.0242, 0.034, 0.078]]);
  // barrel + heat shield with ember vents + vented rib and bead
  add(root, cyl(0.019, 0.02, 0.08, 0.35, 24), 'ironDark', 0, ax);
  add(root, lathe([[0.0, 0.1], [0.027, 0.1], [0.029, 0.11], [0.029, 0.3], [0.027, 0.31], [0.0, 0.31]], 24), 'iron', 0, ax);
  for (let i = 0; i < 5; i++) {
    const u = 0.124 + i * 0.036;
    for (const a of [Math.PI / 2 + 0.55, Math.PI / 2 + 1.25, Math.PI / 2 - 0.15]) {
      const v = add(root, rbox(0.0045, 0.012, u, u + 0.022, 0.002), 'ironDark', Math.cos(a) * 0.0285, ax + Math.sin(a) * 0.0285);
      v.rotation.z = a - Math.PI / 2;
      glow(root, rbox(0.0035, 0.007, u + 0.004, u + 0.018, 0.0015), EMBER, 1.4, Math.cos(a) * 0.0272, ax + Math.sin(a) * 0.0272).rotation.z = a - Math.PI / 2;
    }
  }
  for (const u of [0.104, 0.3]) add(root, ring(0.0292, 0.003, u, 8, 28), 'brass', 0, ax);
  add(root, lathe([[0.019, 0.33], [0.025, 0.334], [0.025, 0.352], [0.0225, 0.358], [0.014, 0.358], [0.014, 0.35]], 24), 'iron', 0, ax);
  add(root, new THREE.SphereGeometry(0.0035, 10, 8), 'brass', 0, ax + 0.033, 0.33);
  // magazine tube + pump (animated)
  add(root, cyl(0.0135, 0.0135, 0.08, 0.31, 18), 'ironDark', 0, 0.022);
  add(root, lathe([[0.0, 0.31], [0.0145, 0.31], [0.0145, 0.322], [0.01, 0.328], [0, 0.328]], 18), 'brass', 0, 0.022);
  const pump = new THREE.Group(); root.add(pump);
  add(pump, ribbed(0.0215, 0.0245, 0.13, 0.25, 9, 24), 'wood', 0, 0.022);
  for (const u of [0.13, 0.25]) add(pump, ring(0.0236, 0.0026, u, 8, 24), 'brass', 0, 0.022);
  // walnut stock + checkered pistol grip, bone inlay, iron butt plate
  stock(add(root, prof([[-0.088, 0.082], ['q', -0.2, 0.072, -0.31, 0.066], [-0.318, 0.058], [-0.318, -0.03], [-0.3, -0.036], ['q', -0.2, -0.01, -0.12, 0.016], [-0.088, 0.02]], 0.036, 0.007, null, 3), 'wood'));
  for (const s of [-1, 1]) stock(add(root, prof([[-0.16, 0.052], [-0.2, 0.06], [-0.24, 0.052], [-0.2, 0.022]], 0.0372, 0.0006), 'bone'));
  stock(add(root, prof([[-0.316, 0.062], [-0.326, 0.062], [-0.326, -0.036], [-0.316, -0.036]], 0.038, 0.002), 'iron'));
  add(root, prof(gripShape(-0.03, -0.076, 0.02, -0.096, 0.026), 0.034, 0.007, null, 3), 'woodGrip');
  add(root, rbox(0.036, 0.008, -0.024, 0.024, 0.003), 'iron', 0, -0.099, -0.093).rotation.x = -0.12;
  triggerGroup(root, 'iron', 'brass', 0.016, 0.004);
  return { root, muzzles: [marker(root, 0, ax, 0.36)], pump, eject: marker(root, 0.026, 0.06, 0.02) };
}

// ---- Rattler: compact gothic SMG (iron tube receiver, perforated shroud, side magazine, walnut grip)
function buildSmg() {
  const root = new THREE.Group();
  const ax = 0.052;
  add(root, lathe([[0.0, -0.11], [0.018, -0.11], [0.026, -0.104], [0.028, -0.096], [0.028, 0.1], [0.025, 0.112], [0.0, 0.112]], 28), 'iron', 0, ax);
  for (const u of [-0.09, 0.09]) add(root, ring(0.0285, 0.0024, u, 8, 28), 'brass', 0, ax);
  add(root, prof([[-0.08, 0.004], [0.06, 0.004], [0.076, 0.03], [-0.08, 0.034]], 0.034, 0.005), 'iron');   // lower / trigger housing
  // perforated barrel shroud
  add(root, cyl(0.02, 0.021, 0.11, 0.25, 24), 'iron', 0, ax);
  for (let i = 0; i < 5; i++) for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2 + (i % 2) * 0.45, u = 0.128 + i * 0.024;
    const h = add(root, cyl(0.004, 0.004, 0, 0.004, 10), 'ironDark', Math.cos(a) * 0.0195, ax + Math.sin(a) * 0.0195, u);
    h.lookAt(Math.cos(a) * 2, ax + Math.sin(a) * 2, -u);
  }
  // slotted compensator
  add(root, prof([[0.245, ax - 0.016], [0.29, ax - 0.016], [0.29, ax + 0.016], [0.245, ax + 0.016]], 0.03, 0.004,
    [[[0.255, ax + 0.004], [0.262, ax + 0.004], [0.262, ax + 0.02], [0.255, ax + 0.02]], [[0.268, ax + 0.004], [0.275, ax + 0.004], [0.275, ax + 0.02], [0.268, ax + 0.02]]]), 'ironDark');
  add(root, cyl(0.0065, 0.0065, 0.24, 0.288, 12), 'iron', 0, ax);
  // sights
  add(root, prof([[0.232, ax + 0.018], [0.246, ax + 0.018], [0.243, ax + 0.034], [0.236, ax + 0.034]], 0.004, 0.001), 'ironDark');
  add(root, ring(0.006, 0.0016, -0.08, 6, 14), 'ironDark', 0, ax + 0.036);
  add(root, rbox(0.006, 0.016, -0.084, -0.076, 0.001), 'ironDark', 0, ax + 0.026);
  // curved side magazine sticking out to the left (visible in first person) + brass base plate
  add(root, rbox(0.024, 0.032, 0.012, 0.062, 0.004), 'ironDark', -0.03, ax);
  const magG = prof([[0.0, 0], [0.04, 0], ['q', 0.05, 0.06, 0.084, 0.118], [0.056, 0.13], ['q', 0.024, 0.07, 0.0, 0]], 0.022, 0.004, null, 2, 8);
  magG.rotateZ(Math.PI / 2);
  const mg = add(root, magG, 'ironDark', -0.04, ax, -0.012); mg.rotation.z = 0.22; mg.rotation.y = 0.2;
  runes(root, AMBER, 1.6, 0.12, 0.01, -0.0285, ax, -0.02);
  // cocking handle in a slot on the left (animated bolt)
  add(root, rbox(0.004, 0.006, -0.05, 0.03, 0.0015), 'ironDark', -0.0272, ax + 0.012);
  const bolt = new THREE.Group(); root.add(bolt);
  add(bolt, lathe([[0, 0], [0.004, 0], [0.004, 0.016], [0.007, 0.02], [0.007, 0.028], [0, 0.03]], 12).rotateY(Math.PI / 2), 'brass', -0.026, ax + 0.012, 0.02);
  // walnut pistol grip, folding wire stock
  add(root, prof(gripShape(-0.02, -0.064, 0.008, -0.096, 0.022), 0.032, 0.007, null, 3), 'woodGrip');
  triggerGroup(root, 'iron', 'brass', 0.006, 0.01);
  for (const s of [-1, 1]) add(root, tube([[s * 0.014, ax + 0.006, -0.1], [s * 0.014, ax - 0.002, -0.15], [s * 0.012, ax - 0.012, -0.19]], 0.0032, 10, 6), 'iron');
  add(root, rbox(0.036, 0.05, -0.2, -0.186, 0.004), 'iron', 0, ax - 0.02);
  const heatGeo = cyl(0.0225, 0.0235, 0.108, 0.292, 24); heatGeo.translate(0, ax, 0);
  return { root, muzzles: [marker(root, 0, ax, 0.295)], heatGeo, bolts: [bolt], boltTravel: 0.035, eject: marker(root, 0.028, ax + 0.012, 0.03) };
}

// ---- Iron Psalm: T2 battle rifle (blued steel, brass, walnut, pale psalm runes)
function buildRifle() {
  const root = new THREE.Group();
  const ax = 0.06;
  // upper/lower receiver
  add(root, prof([[-0.112, 0.03], [0.07, 0.03], [0.13, 0.042], [0.134, 0.086], ['q', 0.12, 0.092, 0.1, 0.092], [-0.09, 0.092], ['q', -0.112, 0.092, -0.114, 0.072]], 0.042, 0.005, null, 3), 'blued');
  add(root, prof([[-0.084, 0.036], [0.064, 0.036], ['q', 0.06, 0.016, 0.046, 0.012], [-0.05, 0.006], ['q', -0.07, 0.006, -0.084, 0.02]], 0.038, 0.005), 'bluedDark');
  for (const s of [-1, 1]) add(root, prof([[-0.1, 0.048], [0.04, 0.048], [0.06, 0.06], [0.04, 0.076], [-0.1, 0.076], [-0.106, 0.062]], 0.0438, 0.001), 'brass').position.x = 0;
  screws(root, 'blued', 0.003, [[-0.0222, 0.062, -0.09], [-0.0222, 0.062, 0.03]]);
  runes(root, PSALM, 1.8, 0.11, 0.011, -0.0222, 0.062, -0.03);
  // ejection port cover + bolt handle (animated)
  const bolt = new THREE.Group(); root.add(bolt);
  add(bolt, rbox(0.004, 0.016, -0.02, 0.05, 0.0015), 'steel', -0.0222, 0.062, 0);
  add(bolt, lathe([[0, 0], [0.0035, 0], [0.0035, 0.018], [0.008, 0.024], [0.007, 0.032], [0, 0.034]], 14).rotateY(Math.PI / 2), 'brass', -0.022, 0.07, 0.04);
  // walnut handguard with see-through vent windows over the barrel
  const vents = [];
  for (let i = 0; i < 5; i++) { const u = 0.16 + i * 0.034; vents.push([[u, ax + 0.004], [u + 0.022, ax + 0.004], [u + 0.022, ax + 0.016], [u, ax + 0.016]]); }
  add(root, prof([[0.13, ax - 0.026], [0.33, ax - 0.022], ['q', 0.344, ax - 0.02, 0.344, ax - 0.006], [0.344, ax + 0.012], ['q', 0.344, ax + 0.026, 0.33, ax + 0.026], [0.13, ax + 0.03]], 0.04, 0.008, vents, 3), 'wood');
  for (const u of [0.135, 0.338]) add(root, rbox(0.044, 0.06, u - 0.006, u + 0.006, 0.006), 'brass', 0, ax);
  add(root, cyl(0.009, 0.0095, 0.13, 0.42, 20), 'bluedDark', 0, ax);
  // brass muzzle brake with side ports
  add(root, prof([[0.405, ax - 0.012], [0.455, ax - 0.012], ['q', 0.46, ax - 0.012, 0.46, ax - 0.006], [0.46, ax + 0.006], ['q', 0.46, ax + 0.012, 0.455, ax + 0.012], [0.405, ax + 0.012]], 0.026, 0.005,
    [[[0.418, ax - 0.006], [0.428, ax - 0.006], [0.428, ax + 0.006], [0.418, ax + 0.006]], [[0.436, ax - 0.006], [0.446, ax - 0.006], [0.446, ax + 0.006], [0.436, ax + 0.006]]]), 'brass');
  // top rail with psalm line, hooded front post + aperture rear sight
  add(root, rbox(0.02, 0.01, -0.09, 0.3, 0.002), 'bluedDark', 0, 0.097);
  for (let i = 0; i < 12; i++) add(root, rbox(0.022, 0.004, -0.08 + i * 0.031, -0.068 + i * 0.031, 0.001), 'blued', 0, 0.103);
  glow(root, rbox(0.003, 0.002, -0.08, 0.29, 0.0005, 1), PSALM, 1.8, -0.0112, 0.097);
  add(root, prof([[0.29, 0.1], [0.316, 0.1], [0.312, 0.118], [0.296, 0.118]], 0.008, 0.002), 'bluedDark');
  add(root, ring(0.012, 0.0024, 0.304, 8, 20), 'brass', 0, 0.12);
  add(root, prof([[0.3, 0.104], [0.308, 0.104], [0.306, 0.122], [0.302, 0.122]], 0.003, 0.0008), 'brass');
  add(root, ring(0.008, 0.0028, -0.07, 8, 20), 'brass', 0, 0.122);
  add(root, prof([[-0.082, 0.1], [-0.058, 0.1], [-0.064, 0.116], [-0.076, 0.116]], 0.012, 0.002), 'bluedDark');
  // curved magazine with brass base, checkered walnut pistol grip
  add(root, prof([[0.024, 0.01], [0.07, 0.01], ['q', 0.08, -0.03, 0.094, -0.072], [0.052, -0.082], ['q', 0.04, -0.03, 0.024, 0.01]], 0.026, 0.004, null, 2, 8), 'bluedDark');
  add(root, rbox(0.03, 0.008, -0.022, 0.022, 0.003), 'brass', 0, -0.08, 0.073).rotation.x = 0.24;
  add(root, prof(gripShape(-0.024, -0.064, 0.012, -0.094, 0.024), 0.032, 0.007, null, 3), 'woodGrip');
  triggerGroup(root, 'blued', 'brass', 0.008, 0.008);
  // walnut stock with brass butt plate
  stock(add(root, prof([[-0.11, 0.086], ['q', -0.22, 0.08, -0.33, 0.07], [-0.336, -0.036], [-0.312, -0.042], ['q', -0.2, 0.004, -0.11, 0.034]], 0.032, 0.007, null, 3), 'wood'));
  stock(add(root, prof([[-0.334, 0.074], [-0.346, 0.074], [-0.346, -0.042], [-0.334, -0.042]], 0.036, 0.003), 'brass'));
  return { root, muzzles: [marker(root, 0, ax, 0.465)], bolts: [bolt], boltTravel: 0.04, eject: marker(root, 0.024, 0.07, 0.02) };
}

// ---- Ossuary: T3 twin-barrel bone machine gun (void steel, bone ribcage, skull drum, violet veins)
function buildSkullMg() {
  const root = new THREE.Group();
  const ax = 0.064;
  add(root, prof([[-0.12, 0.01], [0.12, 0.01], ['q', 0.13, 0.01, 0.13, 0.024], [0.13, 0.088], ['q', 0.13, 0.1, 0.116, 0.1], [-0.1, 0.1], ['q', -0.12, 0.1, -0.124, 0.08], [-0.124, 0.024]], 0.07, 0.008, null, 3), 'voidSteel');
  add(root, prof([[-0.11, 0.096], [0.11, 0.096], ['q', 0.12, 0.104, 0.1, 0.114], [-0.09, 0.116], ['q', -0.11, 0.114, -0.11, 0.096]], 0.056, 0.005), 'voidDark');
  // ribcage arching over the top cover
  for (let i = 0; i < 5; i++) {
    const u = -0.075 + i * 0.038, h = 0.035 - Math.abs(i - 2) * 0.004;
    add(root, tube([[-0.036, 0.07, u], [-0.03, 0.1 + h * 0.6, u + 0.004], [0, 0.114 + h, u + 0.008], [0.03, 0.1 + h * 0.6, u + 0.004], [0.036, 0.07, u]], 0.0042, 20, 8), 'bone');
  }
  add(root, tube([[0, 0.146, -0.085], [0, 0.152, 0.0], [0, 0.146, 0.08]], 0.006, 16, 8), 'bone');        // sternum spine
  for (let i = 0; i < 5; i++) add(root, new THREE.SphereGeometry(0.0075, 12, 8), 'bone', 0, 0.149 + (i === 2 ? 0.002 : 0), -0.075 + i * 0.038).scale.set(1.2, 0.7, 0.8);
  // violet veins pulsing along the flank
  for (const pts of [[[-0.036, 0.03, -0.1], [-0.037, 0.05, -0.04], [-0.037, 0.04, 0.02], [-0.037, 0.06, 0.08], [-0.03, 0.064, 0.13]],
    [[-0.036, 0.08, -0.1], [-0.037, 0.07, -0.02], [-0.037, 0.086, 0.06]]]) glow(root, tube(pts, 0.0018, 24, 5), VIOLET, 2.4);
  runes(root, VIOLET, 2, 0.15, 0.012, -0.0365, 0.022, 0.0);
  // twin barrels in bone-ringed jackets
  add(root, rbox(0.074, 0.054, 0.12, 0.19, 0.01), 'voidDark', 0, ax);
  for (const s of [-1, 1]) {
    add(root, cyl(0.0125, 0.0125, 0.19, 0.45, 18), 'voidDark', s * 0.02, ax);
    add(root, ribbed(0.0145, 0.0175, 0.2, 0.39, 7, 18), 'bone', s * 0.02, ax);
    add(root, lathe([[0.012, 0.43], [0.018, 0.436], [0.019, 0.46], [0.016, 0.466], [0.009, 0.466], [0.009, 0.456]], 18), 'voidSteel', s * 0.02, ax);
    for (let k = 0; k < 4; k++) {   // fang crown
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      add(root, new THREE.ConeGeometry(0.003, 0.014, 5).rotateX(-Math.PI / 2), 'bone', s * 0.02 + Math.cos(a) * 0.016, ax + Math.sin(a) * 0.016, 0.47);
    }
  }
  for (const u of [0.25, 0.37]) add(root, rbox(0.078, 0.04, u, u + 0.016, 0.006), 'voidSteel', 0, ax);
  // skull drum magazine on the left, face turned toward the player
  const sk = new THREE.Group();
  sk.position.set(-0.08, 0.042, -0.01); sk.rotation.y = 0.75; sk.scale.setScalar(1.25); root.add(sk);
  skull(sk);
  // vertebra feed from the skull into the receiver
  for (let i = 0; i < 4; i++) {
    const t = i / 3, x = -0.055 + t * 0.018, u = 0.02 - t * 0.0;
    add(root, lathe([[0, -0.006], [0.008, -0.005], [0.009, 0], [0.008, 0.005], [0, 0.006]], 12).rotateY(Math.PI / 2), 'bone', x, 0.056 - t * 0.004, u);
  }
  // grip + spine stock
  add(root, prof(gripShape(-0.026, -0.07, 0.012, -0.098, 0.024), 0.036, 0.008, null, 3), 'boneGrip');
  triggerGroup(root, 'voidSteel', 'bone', 0.01, 0.008);
  for (let i = 0; i < 6; i++) stock(add(root, lathe([[0, -0.008], [0.013, -0.007], [0.015, 0], [0.013, 0.007], [0, 0.008]], 14), 'bone', 0, 0.06 - i * 0.004, -0.13 - i * 0.022));
  stock(add(root, tube([[0, 0.06, -0.12], [0, 0.05, -0.2], [0, 0.04, -0.25]], 0.006, 10, 6), 'voidDark'));
  stock(add(root, prof([[-0.25, 0.08], [-0.262, 0.08], [-0.262, -0.01], [-0.25, -0.01]], 0.04, 0.004), 'voidSteel'));
  // charging handle (animated bolt) on top
  const bolt = new THREE.Group(); root.add(bolt);
  add(bolt, new THREE.SphereGeometry(0.0085, 12, 8), 'bone', -0.03, 0.104, -0.09);
  add(bolt, rbox(0.016, 0.006, -0.094, -0.07, 0.002), 'voidDark', -0.028, 0.102, 0);
  const heatGeo = mergeGeometries([-1, 1].map((s) => cyl(0.0185, 0.0185, 0.195, 0.47, 18).translate(s * 0.02, ax, 0)));
  return { root, muzzles: [marker(root, 0, ax, 0.47)], heatGeo, bolts: [bolt], boltTravel: 0.03, eject: marker(root, 0.036, 0.06, 0.02) };
}
/** Sculpted skull (faces -X in its own space): cranium, brow, sockets with violet eyes, nasal cavity, teeth, jaw. */
function skull(sk) {
  const cr = add(sk, new THREE.SphereGeometry(0.042, 20, 14), 'ivory', 0.006, 0.01, 0); cr.scale.set(0.95, 0.92, 1.1);
  add(sk, rbox(0.044, 0.036, -0.032, 0.032, 0.012, 3), 'ivory', -0.012, -0.018);                              // maxilla / cheeks
  add(sk, rbox(0.012, 0.014, -0.036, 0.036, 0.006, 2), 'ivory', -0.03, 0.012);                                // brow ridge
  add(sk, rbox(0.03, 0.016, -0.026, 0.026, 0.006, 2), 'ivory', -0.006, -0.05);                                // jaw
  for (const s of [-1, 1]) {
    const so = add(sk, new THREE.SphereGeometry(0.0125, 14, 10), 'voidDark', -0.034, -0.0, s * 0.017); so.scale.set(0.6, 0.9, 1);
    glow(sk, new THREE.SphereGeometry(0.0055, 10, 8), VIOLET, 3, -0.04, -0.001, s * 0.016);
    add(sk, rbox(0.014, 0.022, -0.01, 0.01, 0.004), 'ivory', -0.022, -0.03, s * 0.034).rotation.y = 0.4 * s;   // cheekbones
  }
  add(sk, new THREE.ConeGeometry(0.007, 0.014, 3).rotateZ(Math.PI), 'voidDark', -0.034, -0.018, 0);          // nasal cavity
  for (let i = 0; i < 6; i++) {
    const z = -0.0125 + i * 0.005;
    add(sk, rbox(0.006, 0.009, -0.0021, 0.0021, 0.0012, 1), 'ivory', -0.034, -0.038, z);
    add(sk, rbox(0.006, 0.008, -0.0021, 0.0021, 0.0012, 1), 'ivory', -0.03, -0.046, z);
  }
  add(sk, rbox(0.008, 0.003, -0.016, 0.016, 0.001), 'voidDark', -0.033, -0.042);
}

// ---- Dragonmaw: T3 flamethrower (void steel body, brass bands, sculpted iron dragon maw, glowing fuel window)
function buildFlamer() {
  const root = new THREE.Group();
  const ax = 0.06;
  add(root, prof([[-0.1, 0.02], [0.1, 0.02], ['q', 0.112, 0.02, 0.112, 0.034], [0.112, 0.078], ['q', 0.112, 0.088, 0.1, 0.088], [-0.08, 0.088], ['q', -0.1, 0.088, -0.104, 0.07]], 0.05, 0.006, null, 3), 'voidSteel');
  runes(root, VIOLET, 1.8, 0.12, 0.011, -0.0252, 0.064, -0.02);
  add(root, lathe([[0.016, 0.1], [0.018, 0.106], [0.018, 0.29], [0.02, 0.296]], 20), 'voidDark', 0, ax);
  for (const u of [0.14, 0.2, 0.26]) add(root, ring(0.02, 0.003, u, 8, 24), 'brass', 0, ax);
  // dragon maw (authored 1:1, scaled up about its base)
  const maw = new THREE.Group(), MK = 1.55, P = new THREE.Vector3(0, ax, -0.29);
  maw.scale.setScalar(MK); maw.position.copy(P).multiplyScalar(1 - MK); root.add(maw);
  add(maw, ribbed(0.019, 0.023, 0.282, 0.33, 4, 20), 'voidSteel', 0, ax);                 // scaled neck
  // upper skull + snout (side profile) with brow ridges
  add(maw, prof([[0.3, 0.004], [0.31, 0.03], ['q', 0.33, 0.05, 0.352, 0.046], ['q', 0.38, 0.034, 0.43, 0.03], ['q', 0.452, 0.028, 0.458, 0.016], [0.45, 0.006], ['q', 0.4, 0.008, 0.33, 0.002]], 0.048, 0.008, null, 3, 8), 'iron', 0, ax);
  for (const s of [-1, 1]) add(maw, prof([[0.316, 0.034], ['q', 0.34, 0.056, 0.37, 0.05], [0.384, 0.04], ['q', 0.35, 0.04, 0.316, 0.03]], 0.012, 0.003), 'ironDark', s * 0.019, ax);
  // open lower jaw
  add(maw, prof([[0.3, -0.01], ['q', 0.33, -0.022, 0.4, -0.054], [0.425, -0.066], ['q', 0.42, -0.074, 0.4, -0.07], ['q', 0.35, -0.05, 0.3, -0.028]], 0.042, 0.007, null, 3), 'iron', 0, ax);
  // dorsal crest
  add(maw, prof([[0.29, 0.04], [0.3, 0.07], [0.312, 0.046], [0.322, 0.076], [0.334, 0.05], [0.346, 0.07], [0.352, 0.048], [0.33, 0.04]], 0.006, 0.0015), 'brass', 0, ax);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {   // teeth (bone)
      const ut = 0.44 - i * 0.022, ul = 0.415 - i * 0.022;
      add(maw, new THREE.ConeGeometry(0.004, 0.017, 5), 'bone', s * 0.017, ax + 0.002, ut).rotation.x = Math.PI;
      add(maw, new THREE.ConeGeometry(0.0036, 0.013, 5), 'bone', s * 0.015, ax - 0.012 - (ul - 0.33) * 0.46, ul);
    }
    const h = add(maw, horn(0.085, 0.0085, 1.4), 'brass', s * 0.02, ax + 0.036, 0.335);   // horns sweep back over the gun
    h.rotation.set(0, Math.PI, 0); h.rotateZ(s * 0.25);
    glow(maw, new THREE.SphereGeometry(0.0048, 10, 8), FLAME, 3.2, s * 0.0245, ax + 0.032, 0.356).scale.set(0.6, 0.7, 1.3);   // eyes
    glow(maw, rbox(0.004, 0.003, 0.442, 0.452, 0.001), FLAME, 2.6, s * 0.008, ax + 0.028);    // nostrils
  }
  // molten pilot-flame core between the jaws (the layer flickers it)
  const pilot = new THREE.Group(); pilot.position.set(0, ax - 0.018, -0.39); maw.add(pilot);
  glow(pilot, new THREE.SphereGeometry(0.014, 12, 8), FLAME, 0.9).scale.set(1.5, 0.9, 2.0);
  glow(pilot, new THREE.SphereGeometry(0.02, 12, 8), 0xff3a08, 0.5).scale.set(1.5, 1.0, 2.2);
  glow(pilot, new THREE.SphereGeometry(0.007, 10, 8), 0xffe08a, 1.6, 0, 0, 0.012).scale.set(1.4, 1.1, 2.4);
  const tongue = glow(pilot, new THREE.ConeGeometry(0.01, 0.06, 8), FLAME, 1.0, 0, -0.002, 0.06);
  tongue.rotation.x = -Math.PI / 2;
  // brass fuel tank underneath with a glowing fuel window, pipe up to the maw
  add(root, lathe([[0.0, 0.0], [0.024, 0.002], [0.034, 0.014], [0.036, 0.03], [0.036, 0.22], [0.034, 0.236], [0.024, 0.25], [0.0, 0.252]], 28), 'brass', 0, -0.03);
  for (const u of [0.05, 0.2]) add(root, ring(0.0368, 0.0034, u, 8, 28), 'voidDark', 0, -0.03);
  add(root, rbox(0.004, 0.026, 0.07, 0.18, 0.002), 'voidDark', -0.0352, -0.03);
  glow(root, rbox(0.003, 0.018, 0.076, 0.174, 0.0015), FLAME, 1.6, -0.0362, -0.032);
  add(root, tube([[0.014, -0.004, 0.24], [0.018, 0.02, 0.27], [0.012, 0.042, 0.29]], 0.0045, 14, 8), 'brass');
  const gauge = new THREE.CylinderGeometry(0.012, 0.012, 0.008, 20); gauge.rotateZ(Math.PI / 2);
  add(root, gauge, 'brass', -0.04, -0.03, 0.03);
  glow(root, new THREE.CircleGeometry(0.0095, 20).rotateY(-Math.PI / 2), AMBER, 1.4, -0.0442, -0.03, 0.03);
  // grip + stub stock
  add(root, prof(gripShape(-0.024, -0.068, 0.02, -0.092, 0.022), 0.034, 0.007, null, 3), 'woodGrip');
  triggerGroup(root, 'voidSteel', 'brass', 0.016, 0.008);
  stock(add(root, prof([[-0.1, 0.08], ['q', -0.16, 0.074, -0.22, 0.066], ['q', -0.235, 0.04, -0.23, 0.012], ['q', -0.16, 0.02, -0.1, 0.03]], 0.026, 0.009, null, 3), 'voidSteel'));
  stock(add(root, prof([[-0.226, 0.07], [-0.238, 0.07], [-0.238, 0.008], [-0.226, 0.008]], 0.03, 0.003), 'brass'));
  // dragon-scale ridge along the receiver spine
  for (let i = 0; i < 9; i++) {
    const u = -0.085 + i * 0.021, sc = add(root, new THREE.SphereGeometry(0.011, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), 'voidDark', 0, 0.086, u);
    sc.scale.set(1.2, 0.55, 1.15); sc.rotation.x = -0.25;
  }
  for (let i = 0; i < 4; i++) add(root, ring(0.0205, 0.0026, 0.115 + i * 0.012, 8, 24), 'voidDark', 0, ax);
  const heatGeo = lathe([[0.0215, 0.28], [0.0255, 0.29], [0.0255, 0.332], [0.022, 0.338]], 20).translate(0, ax, 0);
  return { root, muzzles: [marker(maw, 0, ax - 0.02, 0.49)], heatGeo, heatAt: maw, pilot, tongue };
}

// ---- Victoria: T4 masterwork assault rifle (black lacquer, gold filigree, crimson channels, engraved receiver)
function buildVictoria() {
  const root = new THREE.Group();
  const ax = 0.062, rw = 0.044;
  add(root, prof([[-0.122, 0.026], [0.11, 0.026], ['q', 0.13, 0.026, 0.152, 0.04], [0.152, 0.088], ['q', 0.152, 0.098, 0.138, 0.098], [-0.1, 0.098], ['q', -0.122, 0.098, -0.124, 0.08]], rw, 0.006, null, 3), 'lacquer');
  add(root, prof([[-0.09, 0.032], [0.09, 0.032], ['q', 0.084, 0.012, 0.07, 0.006], [-0.06, 0.0], ['q', -0.084, 0.004, -0.09, 0.02]], rw - 0.006, 0.005), 'goldEng');
  // engraving: gold frame + inlaid plate on the left (camera-facing) side
  const L = 0.205, H = 0.036, pu = 0.01, py = 0.064, px = -rw / 2;
  add(root, prof([[pu - L / 2 - 0.007, py - H / 2 - 0.005], [pu + L / 2 + 0.007, py - H / 2 - 0.005], ['q', pu + L / 2 + 0.014, py, pu + L / 2 + 0.007, py + H / 2 + 0.005],
    [pu - L / 2 - 0.007, py + H / 2 + 0.005], ['q', pu - L / 2 - 0.014, py, pu - L / 2 - 0.007, py - H / 2 - 0.005]], rw + 0.004, 0.0012,
  [[[pu - L / 2, py - H / 2], [pu + L / 2, py - H / 2], [pu + L / 2, py + H / 2], [pu - L / 2, py + H / 2]]]), 'goldEng');
  const plate = add(root, new THREE.PlaneGeometry(L, H),
    engraveMat('VICTORIA', { bg: ['#1c1a21', '#2c2932', '#0f0e12'], ink: '#f6d488', glow: 0xffc860, glowK: 1.1, glowInk: '#ffd890', rimGlow: '#3a2a10' }),
    px - 0.0004, py, pu);
  plate.rotation.y = -Math.PI / 2;
  screws(root, 'gold', 0.003, [[px - 0.002, py, pu - L / 2 - 0.016], [px - 0.002, py, pu + L / 2 + 0.016]]);
  glow(root, rbox(0.0012, 0.003, -0.11, 0.14, 0.0005, 1), CRIMSON, 2.4, px - 0.0006, 0.034);
  // bolt (animated) on the left behind the plate
  const bolt = new THREE.Group(); root.add(bolt);
  add(bolt, lathe([[0, 0], [0.0035, 0], [0.0035, 0.016], [0.0075, 0.022], [0.0065, 0.03], [0, 0.032]], 14).rotateY(Math.PI / 2), 'gold', px + 0.002, 0.088, -0.1);
  // fluted shroud with crimson channels, gold bands, gold brake
  add(root, fluted(0.027, 0.0215, 10, 0.15, 0.43), 'lacquer', 0, ax);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2 + Math.PI / 10;
    glow(root, rbox(0.002, 0.002, 0.17, 0.41, 0.0008, 1), i % 2 ? CRIMSON : GOLD, 1.6, Math.cos(a) * 0.0222, ax + Math.sin(a) * 0.0222).rotation.z = a;
  }
  for (const u of [0.152, 0.29, 0.428]) add(root, lathe([[0.026, u - 0.009], [0.0295, u - 0.006], [0.0295, u + 0.006], [0.026, u + 0.009]], 30), 'goldEng', 0, ax);
  add(root, cyl(0.009, 0.0095, 0.43, 0.48, 18), 'lacquer', 0, ax);
  add(root, lathe([[0.0, 0.47], [0.016, 0.47], [0.019, 0.476], [0.019, 0.508], [0.016, 0.516], [0.009, 0.516], [0.009, 0.51]], 24), 'gold', 0, ax);
  glow(root, ring(0.0192, 0.0012, 0.492, 4, 24), CRIMSON, 2.4, 0, ax);
  for (const s of [-1, 1]) add(root, rbox(0.004, 0.006, 0.48, 0.5, 0.001), 'lacquer', s * 0.018, ax);
  // top rail + reflex sight with a crimson lens
  add(root, rbox(0.022, 0.009, -0.09, 0.14, 0.002), 'gold', 0, 0.102);
  glow(root, rbox(0.003, 0.002, -0.08, 0.13, 0.0006, 1), GOLD, 2.2, 0, 0.1075);
  add(root, prof([[-0.046, 0.104], [0.034, 0.104], ['q', 0.03, 0.134, 0.016, 0.138], [-0.03, 0.138], ['q', -0.044, 0.134, -0.046, 0.104]], 0.032, 0.005, [[[-0.034, 0.112], [0.022, 0.112], [0.022, 0.13], [-0.034, 0.13]]], 3), 'lacquer');
  glow(root, new THREE.CircleGeometry(0.0085, 20).rotateY(Math.PI), CRIMSON, 2.2, 0, 0.121, -0.02);
  glow(root, new THREE.CircleGeometry(0.0018, 10).rotateY(Math.PI), 0xffffff, 3, 0, 0.121, -0.0195);
  // curved magazine, gold base; crimson checkered grip
  add(root, prof([[0.03, 0.006], [0.076, 0.006], ['q', 0.084, -0.03, 0.098, -0.074], [0.058, -0.084], ['q', 0.046, -0.04, 0.03, 0.006]], 0.028, 0.004, null, 2, 8), 'lacquer');
  add(root, rbox(0.032, 0.008, -0.022, 0.022, 0.003), 'gold', 0, -0.081, 0.078).rotation.x = 0.24;
  add(root, prof(gripShape(-0.026, -0.068, 0.01, -0.096, 0.024), 0.033, 0.007, null, 3), 'lacquerGrip');
  triggerGroup(root, 'gold', 'gold', 0.006, 0.008);
  // stock: lacquer with gold filigree inlay and crimson stripe
  stock(add(root, prof([[-0.122, 0.09], ['q', -0.24, 0.084, -0.34, 0.075], [-0.345, -0.035], [-0.32, -0.04], ['q', -0.2, 0.012, -0.122, 0.03]], 0.032, 0.007, null, 3), 'lacquer'));
  for (const s of [-1, 1]) {
    stock(glow(root, prof([[-0.14, 0.066], [-0.3, 0.056], [-0.3, 0.051], [-0.14, 0.061]], 0.0334, 0), CRIMSON, 2.0, 0));
    stock(add(root, tube([[s * 0.0166, 0.04, -0.14], [s * 0.0166, 0.03, -0.18], [s * 0.0166, 0.042, -0.22], [s * 0.0166, 0.026, -0.27], [s * 0.0166, 0.036, -0.31]], 0.0016, 30, 5), 'gold'));
  }
  stock(add(root, prof([[-0.34, 0.08], [-0.356, 0.08], [-0.356, -0.042], [-0.34, -0.042]], 0.036, 0.003), 'goldEng'));
  return { root, muzzles: [marker(root, 0, ax, 0.52)], bolts: [bolt], boltTravel: 0.045, eject: marker(root, 0.024, 0.07, 0.02) };
}

// ================================================================= v0.8 arsenal
/** Thin rod between two gun-space points [x, y, u] (strings, chains, braces). */
function strand(parent, a, b, r, m, seg = 6) {
  const A = new THREE.Vector3(a[0], a[1], -a[2]), B = new THREE.Vector3(b[0], b[1], -b[2]);
  const d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), seg, 1);
  const mesh = add(parent, g, m);
  mesh.position.copy(A).add(B).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return mesh;
}
/** Chain of torus links between two points (alternating link planes). */
function chainLinks(parent, a, b, m, n = 6, r = 0.0045) {
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    const l = add(parent, new THREE.TorusGeometry(r, r * 0.28, 5, 10), m, p[0], p[1], p[2]);
    l.scale.set(1, 1.5, 1); l.rotation.y = i % 2 ? Math.PI / 2 : 0;
  }
}

// ---- Gravemaul: T1 great-hammer (charred ash haft, iron head with bronze bands, ember cracks, bone skull boss)
function buildMaul() {
  const root = new THREE.Group(), m = new THREE.Group();
  root.add(m); m.position.z = 0.06;   // hand on the upper haft (choked up under the head)
  add(m, lathe([[0.0, -0.262], [0.012, -0.258], [0.019, -0.246], [0.019, -0.232], [0.015, -0.224], [0.0145, 0.47]], 16), 'wood');
  add(m, lathe([[0.016, -0.22], [0.0168, -0.2], [0.0162, -0.12], [0.0168, -0.04], [0.016, -0.02]], 16, 1.2), 'leather');
  for (const u of [-0.226, -0.016, 0.16, 0.32]) add(m, lathe([[0.0158, u - 0.008], [0.0185, u - 0.005], [0.0185, u + 0.005], [0.0158, u + 0.008]], 18), 'iron');
  add(m, horn(0.04, 0.009, 0.2), 'iron', 0, 0, -0.262).rotation.y = Math.PI;              // pommel spike
  for (const s of [-1, 1]) add(m, rbox(0.004, 0.012, 0.34, 0.47, 0.0018), 'iron', s * 0.0155, 0);   // langets
  // head: forged block, striking face toward -y (away from the player in the hold), back spike toward +y
  const hu0 = 0.45, hu1 = 0.6, hu = (hu0 + hu1) / 2;
  add(m, rbox(0.074, 0.15, hu0, hu1, 0.012, 3), 'iron', 0, -0.018);
  for (const y of [-0.07, 0.034]) add(m, rbox(0.08, 0.014, hu0 - 0.004, hu1 + 0.004, 0.004), 'bronze', 0, y);
  const face = new THREE.CylinderGeometry(0.058, 0.064, 0.026, 8); face.rotateY(Math.PI / 8);
  add(m, crease(face, 0.5), 'iron', 0, -0.104, hu);
  add(m, new THREE.CylinderGeometry(0.045, 0.058, 0.008, 8).rotateY(Math.PI / 8), 'ironDark', 0, -0.119, hu);
  const spike = horn(0.085, 0.022, 0.45, 8); spike.rotateX(Math.PI / 2);
  add(m, spike, 'iron', 0, 0.056, hu);
  // ember cracks + runes on both cheeks, bone skull boss on the visible cheek
  for (const s of [-1, 1]) {
    glow(m, tube([[s * 0.0375, -0.06, hu - 0.05], [s * 0.0375, -0.03, hu - 0.02], [s * 0.0375, -0.04, hu + 0.02], [s * 0.0375, 0.0, hu + 0.05]], 0.0016, 16, 4), EMBER, 2.2);
    runes(m, AMBER, 1.6, 0.12, 0.014, s * 0.0372, 0.02, hu, s);
  }
  const sk = new THREE.Group(); sk.position.set(-0.044, -0.03, -hu); sk.scale.setScalar(0.42); m.add(sk); skull(sk);
  return { root, tip: marker(m, 0, -0.12, hu), base: marker(m, 0, 0.0, hu - 0.06) };
}

// ---- Soul Reaper: T3 scythe (void-steel haft ringed with vertebrae, ivory skull at the joint, glowing violet blade)
function buildReaper() {
  const root = new THREE.Group(), m = new THREE.Group();
  root.add(m); m.position.z = 0.12;
  add(m, lathe([[0.0, -0.34], [0.009, -0.336], [0.013, -0.32], [0.0125, 0.6], [0.015, 0.62]], 16), 'voidDark');
  add(m, lathe([[0.0145, -0.24], [0.0155, -0.2], [0.015, -0.12], [0.0155, -0.04], [0.0145, -0.02]], 16, 1.2), 'leather');
  for (let i = 0; i < 6; i++) add(m, lathe([[0.012, -0.006], [0.019, -0.004], [0.021, 0], [0.019, 0.004], [0.012, 0.006]], 16), 'ivory', 0, 0, 0.03 + i * 0.09);
  add(m, horn(0.06, 0.008, 0.6), 'ivory', 0, 0, -0.33).rotation.y = Math.PI;
  // collar + skull at the head joint
  add(m, lathe([[0.013, 0.6], [0.024, 0.61], [0.026, 0.64], [0.02, 0.68], [0.0, 0.69]], 18), 'voidSteel');
  const sk = new THREE.Group(); sk.position.set(-0.012, 0.004, -0.655); sk.scale.setScalar(0.55); m.add(sk); skull(sk);
  // blade: lofted, sweeping out to the left (-x) and drooping, edge forward (-y)
  const bm = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: tx('reap'), emissiveMap: tx('reapE'), emissive: 0xb070ff, emissiveIntensity: 1.8,
    metalness: 0.9, roughness: 0.26, envMap: envTex(), envMapIntensity: 1.6, clearcoat: 0.5, clearcoatRoughness: 0.1 });
  const L = 0.6, u0 = 0.01;
  const g = bladeGeo({ L, u0, N: 40, sori: 0.13, tk: 0.72, shK: 0.5, w: (t) => 0.09 - 0.04 * t, tSp: (t) => 0.005 - 0.0018 * t, tSh: (t) => 0.0062 - 0.002 * t, ridge: 0.001 });
  const bl = add(m, g, bm, 0, 0.03, 0.66); bl.rotation.set(0, Math.PI / 2, 0.42, 'ZYX');
  const tipL = new THREE.Vector3(0, 0.13 - 0.05 * 0.18, -(u0 + L)).applyEuler(bl.rotation).add(bl.position);
  const midL = new THREE.Vector3(0, 0.03, -(u0 + L * 0.35)).applyEuler(bl.rotation).add(bl.position);
  return { root, tip: marker(m, tipL.x, tipL.y, -tipL.z), base: marker(m, midL.x, midL.y, -midL.z) };
}

// ---- Bolt Thrower: T1 heavy crossbow (ash tiller, iron prod with bone nocks, winding crank, loaded quarrel)
function buildCrossbow() {
  const root = new THREE.Group();
  const ax = 0.062;
  add(root, prof([[-0.12, 0.032], [0.2, 0.04], ['q', 0.29, 0.044, 0.3, 0.052], [0.3, 0.07], [-0.08, 0.072], ['q', -0.11, 0.07, -0.122, 0.056]], 0.038, 0.007, null, 3), 'wood');
  add(root, rbox(0.012, 0.004, -0.05, 0.28, 0.0015), 'ironDark', 0, 0.072);                       // flight groove
  add(root, prof([[0.0, 0.072], [0.06, 0.072], [0.05, 0.084], [0.008, 0.084]], 0.03, 0.003), 'bronze');   // nut housing
  screws(root, 'bronze', 0.003, [[-0.019, 0.05, -0.08], [-0.019, 0.05, 0.12], [-0.019, 0.06, 0.24]]);
  runes(root, AMBER, 1.5, 0.14, 0.011, -0.0192, 0.052, 0.04);
  // prod: recurved iron limbs on a bronze riser, bone nocks, stirrup
  add(root, rbox(0.07, 0.032, 0.24, 0.3, 0.008), 'bronze', 0, ax);
  for (const s of [-1, 1]) {
    const L = add(root, tube([[0, ax, 0.27], [s * 0.08, ax + 0.002, 0.262], [s * 0.16, ax + 0.004, 0.236], [s * 0.21, ax + 0.004, 0.226], [s * 0.235, ax + 0.002, 0.24]], 0.009, 30, 8), 'iron');
    L.scale.y = 0.6; L.position.y = ax * 0.4;
    add(root, new THREE.SphereGeometry(0.011, 12, 8), 'bone', s * 0.236, ax, 0.24).scale.set(0.8, 1.1, 1);
  }
  const st = add(root, new THREE.TorusGeometry(0.034, 0.0045, 6, 18, Math.PI), 'iron', 0, ax - 0.004, 0.31); st.rotation.set(Math.PI / 2, 0, Math.PI);
  // string: group pivoting on the limb-tip line; the layer scales z to snap it straight
  const string = new THREE.Group(); string.position.set(0, 0, -0.238); root.add(string);
  const sIn = new THREE.Group(); sIn.position.set(0, 0, 0.238); string.add(sIn);
  for (const s of [-1, 1]) strand(sIn, [s * 0.234, ax + 0.002, 0.238], [0, ax + 0.006, 0.03], 0.0016, 'bone');
  // loaded quarrel: ash shaft, iron broadhead, crimson fletching
  const quarrel = new THREE.Group(); root.add(quarrel);
  add(quarrel, cyl(0.0042, 0.0042, 0.03, 0.31, 10), 'wood', 0, ax + 0.012);
  add(quarrel, lathe([[0.0042, 0.31], [0.009, 0.318], [0.0, 0.35]], 4, 0.3), 'steel', 0, ax + 0.012).scale.set(1, 0.35, 1);
  for (const a of [0, 2.1, -2.1]) {
    const f = add(quarrel, prof([[0.034, 0.0], [0.074, 0.0], [0.07, 0.016], [0.044, 0.018]], 0.0012, 0), 'shell', 0, ax + 0.012);
    f.rotation.z = a;
  }
  // winding crank on the visible flank (spins on reload)
  const cg = new THREE.Group(); cg.position.set(-0.026, 0.05, 0.06); root.add(cg);
  const gear = new THREE.CylinderGeometry(0.018, 0.018, 0.008, 12); gear.rotateZ(Math.PI / 2);
  add(cg, crease(gear, 0.5), 'bronze');
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; add(cg, rbox(0.008, 0.005, -0.003, 0.003, 0.001), 'bronze', 0, Math.cos(a) * 0.02, Math.sin(a) * 0.02).rotation.x = -a; }
  strand(cg, [-0.006, 0, 0], [-0.014, 0.03, 0.0], 0.0025, 'iron');
  add(cg, cyl(0.004, 0.004, -0.012, 0.012, 10).rotateY(Math.PI / 2), 'wood', -0.026, 0.03, 0);
  // grip, long trigger lever, guard
  add(root, prof(gripShape(-0.026, -0.07, 0.036, -0.08, 0.024), 0.034, 0.007, null, 3), 'woodGrip');
  add(root, prof([[0.012, 0.034], [0.02, 0.034], ['q', 0.016, 0.0, -0.004, -0.04], ['q', 0.006, 0.0, 0.012, 0.034]], 0.006, 0.0015), 'iron');
  add(root, tube([[0, 0.034, 0.06], [0, 0.0, 0.05], [0, -0.03, 0.02], [0, -0.03, -0.01], [0, 0.0, -0.026]], 0.0032, 20, 8), 'iron');
  // butt
  stock(add(root, prof([[-0.12, 0.07], ['q', -0.2, 0.068, -0.27, 0.07], [-0.28, 0.0], ['q', -0.2, 0.012, -0.12, 0.032]], 0.034, 0.008, null, 3), 'wood'));
  stock(add(root, prof([[-0.276, 0.074], [-0.288, 0.074], [-0.288, -0.004], [-0.276, -0.004]], 0.036, 0.003), 'iron'));
  return { root, muzzles: [marker(root, 0, ax + 0.012, 0.35)], string, quarrel, spinners: [cg] };
}

// ---- Censer Arc: T2 lightning thurible gun (blued receiver, brass yoke, pierced censer with a storm core, horn electrodes)
function buildCenser() {
  const root = new THREE.Group();
  const ax = 0.056;
  add(root, prof([[-0.11, 0.024], [0.1, 0.024], ['q', 0.112, 0.024, 0.112, 0.036], [0.112, 0.08], ['q', 0.112, 0.09, 0.1, 0.09], [-0.09, 0.09], ['q', -0.11, 0.09, -0.112, 0.07]], 0.046, 0.006, null, 3), 'blued');
  for (const s of [-1, 1]) add(root, prof([[-0.09, 0.04], [0.08, 0.04], [0.092, 0.056], [0.08, 0.074], [-0.09, 0.074]], 0.0478, 0.001), 'brass');
  runes(root, PSALM, 1.8, 0.13, 0.012, -0.0242, 0.057, -0.005);
  screws(root, 'blued', 0.003, [[-0.0242, 0.057, -0.1], [-0.0242, 0.057, 0.09]]);
  // copper coil barrel + brass collars
  add(root, ribbed(0.0145, 0.0175, 0.112, 0.3, 14, 20), 'copper', 0, ax);
  add(root, cyl(0.008, 0.008, 0.1, 0.33, 12), 'bluedDark', 0, ax);
  for (const u of [0.112, 0.3]) add(root, ring(0.019, 0.0035, u, 8, 24), 'brass', 0, ax);
  // horn electrodes splaying from the muzzle collar, ice-blue tips
  for (const s of [-1, 1]) {
    const h = add(root, horn(0.06, 0.006, 0.9), 'brass', s * 0.012, ax + 0.004, 0.3); h.rotation.z = s * -1.1;
    glow(root, new THREE.SphereGeometry(0.0055, 10, 8), ICE, 3, s * 0.035, ax + 0.03, 0.34);
  }
  // brass yoke arching up from the receiver, the censer hangs from it
  for (const s of [-1, 1]) add(root, tube([[s * 0.02, 0.088, 0.04], [s * 0.03, 0.14, 0.09], [s * 0.026, 0.17, 0.16], [s * 0.012, 0.172, 0.2]], 0.0045, 20, 8), 'brass');
  add(root, cyl(0.004, 0.004, 0.19, 0.21, 10), 'brass', 0, 0.172);
  const censer = new THREE.Group(); censer.position.set(0, 0.172, -0.2); root.add(censer);   // pendulum pivot
  const C = new THREE.Group(); censer.add(C); C.position.set(0, -0.172, 0.2);              // gun-space authoring inside
  const cy = 0.112, cu = 0.2;
  chainLinks(C, [0, 0.168, cu], [0, cy + 0.04, cu], 'brass', 4, 0.004);
  add(C, lathe([[0.0, -0.006], [0.012, -0.004], [0.022, 0.006], [0.026, 0.016], [0.02, 0.022], [0.006, 0.026], [0.0, 0.03]], 20).rotateX(Math.PI / 2), 'brass', 0, cy + 0.016, cu);   // dome
  add(C, lathe([[0.0, -0.012], [0.02, -0.01], [0.028, -0.004], [0.03, 0.0]], 20).rotateX(Math.PI / 2), 'brass', 0, cy - 0.024, cu);                                                // bowl
  for (let i = 0; i < 8; i++) {   // pierced cage ribs
    const a = (i / 8) * Math.PI * 2, x = Math.cos(a) * 0.027, z = Math.sin(a) * 0.027;
    add(C, tube([[x, cy - 0.024, cu + z], [x * 1.12, cy - 0.004, cu + z * 1.12], [x * 0.9, cy + 0.018, cu + z * 0.9]], 0.0024, 8, 5), 'brass');
  }
  add(C, ring(0.029, 0.0025, 0, 6, 24).rotateX(Math.PI / 2), 'brass', 0, cy - 0.003, cu);
  const pilot = new THREE.Group(); pilot.position.set(0, cy - 0.004, -cu); C.add(pilot);   // storm core (flickers)
  glow(pilot, new THREE.IcosahedronGeometry(0.013, 1), 0xdff6ff, 1.6);
  glow(pilot, new THREE.SphereGeometry(0.022, 14, 10), ICE, 0.7);
  // grip + guard, short stock
  add(root, prof(gripShape(-0.024, -0.066, 0.024, -0.09, 0.024), 0.033, 0.007, null, 3), 'woodGrip');
  triggerGroup(root, 'brass', 'brass', 0.02, 0.008);
  stock(add(root, prof([[-0.11, 0.084], ['q', -0.2, 0.078, -0.28, 0.07], [-0.285, 0.0], ['q', -0.2, 0.014, -0.11, 0.03]], 0.03, 0.007, null, 3), 'wood'));
  stock(add(root, prof([[-0.28, 0.074], [-0.292, 0.074], [-0.292, -0.004], [-0.28, -0.004]], 0.034, 0.003), 'brass'));
  return { root, muzzles: [marker(root, 0, ax + 0.012, 0.345)], pilot, swingers: [censer] };
}

// ---- Runebreaker: T3 rune hand cannon (void-steel frame, bell-mouthed barrel with brass rune bands,
// charging crystal in the breech window, rune ring that indexes every shot)
function buildRunecannon() {
  const root = new THREE.Group();
  const ax = 0.058;
  add(root, prof([[-0.09, 0.006], [0.07, 0.006], ['q', 0.082, 0.006, 0.082, 0.02], [0.082, ax + 0.032], ['q', 0.082, ax + 0.044, 0.07, ax + 0.044], [-0.03, ax + 0.046],
    ['q', -0.054, ax + 0.048, -0.064, ax + 0.03], [-0.08, ax + 0.006], ['q', -0.094, ax - 0.006, -0.098, 0.024]], 0.05, 0.007, [[[-0.022, ax - 0.02], [0.022, ax - 0.02], [0.022, ax + 0.02], [-0.022, ax + 0.02]]], 3), 'voidSteel');
  // breech window: charging rune crystal (own material, the layer brightens it as the next shell charges)
  const charge = new THREE.Group(); charge.position.set(0, ax, 0); root.add(charge);
  glow(charge, new THREE.OctahedronGeometry(0.019, 0), VIOLET, 1.6).scale.set(0.8, 1, 1.2);
  glow(charge, new THREE.SphereGeometry(0.024, 14, 10), 0x6a20d0, 0.6);
  // bell-mouthed barrel
  add(root, lathe([[0.03, 0.08], [0.032, 0.09], [0.029, 0.11], [0.028, 0.22], [0.031, 0.27], [0.04, 0.31], [0.05, 0.33], [0.052, 0.345], [0.046, 0.35], [0.032, 0.35], [0.028, 0.34]], 28), 'voidSteel', 0, ax);
  add(root, cyl(0.026, 0.026, 0.3, 0.345, 20), 'ironDark', 0, ax);
  for (const u of [0.1, 0.2, 0.33]) add(root, ring(u > 0.3 ? 0.05 : 0.031, 0.0038, u, 8, 28), 'brass', 0, ax);
  glow(root, ring(0.0515, 0.0014, 0.345, 4, 28), VIOLET, 2.4, 0, ax);
  runes(root, VIOLET, 2.0, 0.08, 0.012, -0.0292, ax, 0.155);
  // rune ring around the breech (indexes 60° per shot, like a cylinder)
  const drum = new THREE.Group(); drum.position.set(0, ax, 0); root.add(drum);
  add(drum, lathe([[0.036, 0.024], [0.04, 0.028], [0.04, 0.052], [0.036, 0.056]], 30), 'brass', 0, 0, 0);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; glow(drum, new THREE.OctahedronGeometry(0.0065, 0), VIOLET, 2.6, Math.cos(a) * 0.041, Math.sin(a) * 0.041, 0.04); }
  // heavy hammer (falls on the shot)
  const [hammer, hIn] = pivotAt(root, ax + 0.02, -0.06);
  add(hIn, prof([[-0.052, ax + 0.01], [-0.046, ax + 0.036], ['q', -0.05, ax + 0.06, -0.072, ax + 0.07], [-0.094, ax + 0.072], ['q', -0.1, ax + 0.06, -0.086, ax + 0.056], ['q', -0.072, ax + 0.046, -0.07, ax + 0.012]], 0.014, 0.003), 'brass');
  // top strap sight + brass fins under the barrel
  add(root, prof([[0.24, ax + 0.028], [0.28, ax + 0.028], [0.276, ax + 0.046], [0.25, ax + 0.04]], 0.006, 0.0015), 'brass');
  for (let i = 0; i < 4; i++) add(root, prof([[0.12 + i * 0.03, ax - 0.026], [0.14 + i * 0.03, ax - 0.026], [0.132 + i * 0.03, ax - 0.05], [0.124 + i * 0.03, ax - 0.05]], 0.006, 0.0015), 'brass');
  // big bone grip with medallion, guard
  add(root, prof([[-0.034, 0.01], ['q', -0.04, -0.03, -0.056, -0.07], ['q', -0.066, -0.1, -0.06, -0.122], [-0.068, -0.13], [-0.106, -0.132], ['q', -0.122, -0.128, -0.118, -0.106],
    ['q', -0.104, -0.05, -0.102, -0.01], ['q', -0.1, 0.016, -0.09, 0.024], [-0.06, 0.012]], 0.04, 0.009, null, 3, 8), 'boneGrip');
  for (const s of [-1, 1]) { const md = new THREE.CylinderGeometry(0.01, 0.011, 0.003, 20); md.rotateZ(Math.PI / 2); add(root, md, 'brass', s * 0.0205, -0.055, -0.078); glow(root, new THREE.OctahedronGeometry(0.0045, 0), VIOLET, 2.6, s * 0.0222, -0.055, -0.078).scale.set(0.5, 1, 1); }
  triggerGroup(root, 'brass', 'brass', 0.004, 0.006);
  return { root, muzzles: [marker(root, 0, ax, 0.355)], hammers: [hammer], drums: [drum], charge };
}

// ---- Requiem: T4 organ-pipe gatling (black lacquer cathedral housing, gold tracery, rose window,
// engraved REQUIEM plate, six spinning gilt pipes, a façade of organ pipes on top)
function buildOrgan() {
  const root = new THREE.Group();
  const ax = 0.064, rw = 0.06;
  // housing with a pointed gothic arch over the front
  add(root, prof([[-0.12, 0.012], [0.16, 0.012], [0.16, 0.08], ['q', 0.158, 0.11, 0.13, 0.126], ['q', 0.1, 0.11, 0.098, 0.1], [-0.1, 0.1], ['q', -0.12, 0.1, -0.124, 0.08]], rw, 0.008, null, 3, 10), 'lacquer');
  add(root, prof([[0.1, 0.1], ['q', 0.1, 0.112, 0.13, 0.13], ['q', 0.162, 0.11, 0.164, 0.08], [0.164, 0.012], [0.152, 0.012], [0.152, 0.08], ['q', 0.15, 0.104, 0.13, 0.118], ['q', 0.11, 0.106, 0.108, 0.1]], rw + 0.004, 0.002), 'goldEng');
  // REQUIEM plate (left flank)
  const L = 0.16, H = 0.032, pu = -0.02, py = 0.058, px = -rw / 2;
  add(root, prof([[pu - L / 2 - 0.007, py - H / 2 - 0.005], [pu + L / 2 + 0.007, py - H / 2 - 0.005], [pu + L / 2 + 0.007, py + H / 2 + 0.005], [pu - L / 2 - 0.007, py + H / 2 + 0.005]], rw + 0.004, 0.0012,
    [[[pu - L / 2, py - H / 2], [pu + L / 2, py - H / 2], [pu + L / 2, py + H / 2], [pu - L / 2, py + H / 2]]]), 'goldEng');
  const plate = add(root, new THREE.PlaneGeometry(L, H), engraveMat('REQUIEM', { bg: ['#1c1a21', '#2c2932', '#0f0e12'], ink: '#f6d488', glow: 0xff3a40, glowK: 0.9, glowInk: '#ff6a60', rimGlow: '#3a1010' }), px - 0.0004, py, pu);
  plate.rotation.y = -Math.PI / 2;
  // rose window with gold tracery (left flank, front)
  const rx = px - 0.0012, ru = 0.118, ry = 0.056;
  glow(root, new THREE.CircleGeometry(0.024, 28).rotateY(-Math.PI / 2), CRIMSON, 1.5, rx, ry, ru);
  add(root, new THREE.TorusGeometry(0.025, 0.0028, 6, 28).rotateY(Math.PI / 2), 'gold', rx - 0.001, ry, ru);
  add(root, new THREE.TorusGeometry(0.008, 0.002, 6, 16).rotateY(Math.PI / 2), 'gold', rx - 0.001, ry, ru);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; strand(root, [rx - 0.001, ry + Math.cos(a) * 0.008, ru + Math.sin(a) * 0.008], [rx - 0.001, ry + Math.cos(a) * 0.024, ru + Math.sin(a) * 0.024], 0.0013, 'gold'); }
  glow(root, rbox(0.0012, 0.003, -0.11, 0.15, 0.0005, 1), CRIMSON, 2.2, px - 0.0006, 0.022);
  // façade of organ pipes standing on the housing (graded heights)
  for (let i = 0; i < 5; i++) {
    const h = 0.04 + (2 - Math.abs(i - 2)) * 0.016, x = (i - 2) * 0.011, u = -0.07;
    add(root, lathe([[0.0, 0.0], [0.0056, 0.0], [0.0056, h], [0.0068, h + 0.004], [0.0, h + 0.004]], 14).rotateX(Math.PI / 2), 'gold', x, 0.1, u);
    add(root, rbox(0.006, 0.006, -0.0012, 0.0012, 0.001, 1), 'lacquer', x, 0.1 + h * 0.25, u - 0.0052);
  }
  // spinning rotor: six gilt organ pipes with mouths, front/rear plates, spindle
  const rotor = new THREE.Group(); rotor.position.set(0, ax, 0); root.add(rotor);
  add(rotor, lathe([[0.0, 0.16], [0.036, 0.16], [0.038, 0.17], [0.034, 0.18], [0.0, 0.18]], 30), 'gold');
  add(rotor, lathe([[0.0, 0.41], [0.033, 0.41], [0.036, 0.42], [0.033, 0.43], [0.0, 0.43]], 30), 'gold');
  add(rotor, cyl(0.012, 0.012, 0.16, 0.44, 16), 'lacquer');
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2, x = Math.cos(a) * 0.025, y = Math.sin(a) * 0.025;
    add(rotor, lathe([[0.0085, 0.17], [0.0085, 0.452], [0.0098, 0.458], [0.0098, 0.466], [0.006, 0.466], [0.006, 0.46]], 14), i % 2 ? 'gold' : 'steel', x, y);
    const mouth = add(rotor, rbox(0.006, 0.0035, 0.2, 0.214, 0.001), 'lacquer', x * 1.34, y * 1.34); mouth.rotation.z = a + Math.PI / 2;
    glow(rotor, rbox(0.0045, 0.002, 0.2, 0.212, 0.0008, 1), CRIMSON, 1.6, x * 1.38, y * 1.38).rotation.z = a + Math.PI / 2;
  }
  // grip, guard, carry handle with crimson inlay, short stock
  add(root, prof(gripShape(-0.028, -0.072, 0.012, -0.098, 0.024), 0.036, 0.008, null, 3), 'lacquerGrip');
  triggerGroup(root, 'gold', 'gold', 0.012, 0.008);
  add(root, tube([[0, 0.1, -0.03], [0, 0.135, 0.0], [0, 0.138, 0.05], [0, 0.104, 0.08]], 0.006, 20, 8), 'gold');
  stock(add(root, prof([[-0.12, 0.096], ['q', -0.2, 0.09, -0.26, 0.08], [-0.268, 0.0], ['q', -0.2, 0.012, -0.12, 0.03]], 0.034, 0.008, null, 3), 'lacquer'));
  stock(add(root, prof([[-0.264, 0.084], [-0.276, 0.084], [-0.276, -0.004], [-0.264, -0.004]], 0.038, 0.003), 'goldEng'));
  const heatGeo = cyl(0.0372, 0.0372, 0.175, 0.47, 24); heatGeo.translate(0, ax, 0);
  return { root, muzzles: [marker(root, 0, ax, 0.47)], rotor, heatGeo, eject: marker(root, 0.034, 0.05, 0.08) };
}

// ================================================================= assembly
// Global hold adjustment: keep weapons in the lower-right corner, barrels nearly parallel to the view,
// so nothing crowds the crosshair. (Engravings still read: the left flank is visible through perspective.)
const HOLD = { dx: 0.02, dy: 0.06, dz: 0.14, yawK: 0.3, scaleK: 0.85 };   // v0.11: bigger, closer, a touch more flank (Apex-like)
// hold poses (camera space)
const GUN_POSE = { // p = hand position, r = base rotation (yawed in to show the left flank), s = scale
  sayo:    { p: [0.27, -0.3, -0.58], r: [0.1, 0.28, -0.12], s: 1.75 },
  shotgun: { p: [0.31, -0.28, -0.6], r: [0.06, 0.3, -0.1], s: 1.45 },
  smg:     { p: [0.3, -0.27, -0.58], r: [0.06, 0.3, -0.1], s: 1.45 },
  rifle:   { p: [0.31, -0.28, -0.6], r: [0.06, 0.32, -0.1], s: 1.45 },
  skullmg: { p: [0.32, -0.29, -0.62], r: [0.06, 0.3, -0.1], s: 1.45 },
  flamer:  { p: [0.31, -0.28, -0.6], r: [0.06, 0.3, -0.1], s: 1.45 },
  victoria:{ p: [0.31, -0.28, -0.6], r: [0.06, 0.34, -0.1], s: 1.45 },
  crossbow:{ p: [0.31, -0.29, -0.6], r: [0.06, 0.3, -0.1], s: 1.45 },
  censer:  { p: [0.31, -0.3, -0.6], r: [0.06, 0.3, -0.1], s: 1.45 },
  runecannon:{ p: [0.28, -0.3, -0.6], r: [0.08, 0.3, -0.11], s: 1.85 },
  organ:   { p: [0.32, -0.3, -0.62], r: [0.06, 0.3, -0.1], s: 1.45 },
};
const BUILDERS = { sayo: buildSayo, shotgun: buildShotgun, smg: buildSmg, rifle: buildRifle, skullmg: buildSkullMg, flamer: buildFlamer, victoria: buildVictoria,
  crossbow: buildCrossbow, censer: buildCenser, runecannon: buildRunecannon, organ: buildOrgan };
// melee: builder, model scale, edge twist
const MELEE = { katana: [buildKatana, 1.3, 0.75], waveblade: [buildWaveblade, 1.1, 0.7], maul: [buildMaul, 1.2, 0.6], reaper: [buildReaper, 0.88, 0.65, 0.04, -0.07] };

// Orientation for a blade held in the right hand: point up-forward (leaning a little toward the centre),
// cutting edge (model -Y) turned forward/away from the eye, then rolled by `twist` so one flat catches light.
function bladeHold(twist) {
  const d = new THREE.Vector3(-0.1, 0.78, -0.62).normalize();            // blade direction (model -Z)
  const away = new THREE.Vector3(0.15, -0.35, -1);                       // where the edge should face
  const e = away.sub(d.clone().multiplyScalar(away.dot(d))).normalize().applyAxisAngle(d, twist);
  const Z = d.clone().negate(), Y = e.clone().negate();                  // model +Y = spine = toward the player
  const X = new THREE.Vector3().crossVectors(Y, Z);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
}

// Merge every static mesh under `root` into one mesh per material.
// Sub-trees in `keep` (animated parts) are skipped here and merged on their own.
const _inv = new THREE.Matrix4(), _m = new THREE.Matrix4();
function mergeStatic(root, keep = []) {
  root.updateMatrixWorld(true);
  _inv.copy(root.matrixWorld).invert();
  const byMat = new Map();
  const walk = (node) => {
    for (const c of node.children) {
      if (keep.includes(c)) continue;
      if (c.isMesh) { if (!byMat.has(c.material)) byMat.set(c.material, []); byMat.get(c.material).push(c); }
      walk(c);
    }
  };
  walk(root);
  for (const [material, meshes] of byMat) {
    if (meshes.length < 2) continue;
    const textured = !!(material.map || material.bumpMap || material.emissiveMap);
    const geos = meshes.map((o) => {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      if (!textured) g.deleteAttribute('uv');
      else if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
      return g.applyMatrix4(_m.multiplyMatrices(_inv, o.matrixWorld));
    });
    const merged = mergeGeometries(geos);
    if (!merged) continue;   // attribute mismatch: leave as-is
    for (const o of meshes) o.removeFromParent();
    root.add(new THREE.Mesh(merged, material));
  }
}
/** Merge a weapon root, keeping the animated parts (arrays of Object3D) as separately merged groups. */
function mergeWeapon(root, parts) {
  const keep = parts.filter(Boolean);
  mergeStatic(root, keep);
  for (const k of keep) mergeStatic(k, keep.filter((o) => o !== k));
}

/**
 * Viewmodel from a parsed Blender GLB (see vmGlb.js): same hold poses, muzzles and animated-part hooks as the
 * procedural builders, plus `glb` ({ set: material set with update(t, heat), triggers, mag, magY }).
 */
export function buildGlbViewmodel(id, tpl) {
  const group = new THREE.Group();
  group.name = `vm-${id}`;
  const node = (root, n) => root.getObjectByName(n);
  if (id === 'sayonara') {
    const hands = [], muzzles = [], hammers = [], drums = [], triggers = [];
    for (const side of [1, -1]) {   // same placement as the procedural pair (left gun shows its +X face)
      const root = tpl.scene.clone(true);
      hammers.push(node(root, 'hammer')); drums.push(node(root, 'cylinder')); triggers.push(node(root, 'trigger')); muzzles.push(node(root, 'muzzle'));
      const h = new THREE.Group(); h.add(root);
      root.scale.setScalar(1.6 * HOLD.scaleK);
      h.position.set(-side * (0.31 + HOLD.dx), -0.33 + HOLD.dy, -0.6);
      h.rotation.set(0.1, -side * 0.26 * HOLD.yawK, side * 0.12);
      group.add(h); hands.push(h);
    }
    return { group, muzzles, kind: 'gun', pivot: group, hands, hammers, drums, glb: { set: tpl.set, triggers } };
  }
  const root = tpl.scene.clone(true), pose = GUN_POSE[id];
  const pivot = new THREE.Group(); pivot.add(root);
  group.position.set(pose.p[0] + HOLD.dx, pose.p[1] + HOLD.dy, pose.p[2] + HOLD.dz);
  pivot.rotation.set(pose.r[0], pose.r[1] * HOLD.yawK, pose.r[2]); root.scale.setScalar(pose.s * HOLD.scaleK);
  group.add(pivot);
  const mag = node(root, 'mag'), bolt = node(root, 'bolt'), muzzle = node(root, 'muzzle') ?? marker(root, 0, 0.05, 0.3);
  return { group, muzzles: [muzzle], kind: 'gun', pivot, bolts: bolt ? [bolt] : undefined, boltTravel: 0.03, eject: node(root, 'eject'),
    glb: { set: tpl.set, triggers: [node(root, 'trigger')].filter(Boolean), mag, magY: mag?.position.y ?? 0 } };
}

export function buildViewmodel(id) {
  const group = new THREE.Group();
  group.name = `vm-${id}`;
  if (id === 'sayonara') {
    const hands = [], muzzles = [], hammers = [], drums = [];
    for (const side of [1, -1]) { // left gun shows its +X face, right gun its -X face
      const { root, muzzle, hammer, drum } = buildSayonaraGun(side);
      mergeWeapon(root, [hammer, drum]); hammers.push(hammer); drums.push(drum);
      const h = new THREE.Group(); h.add(root);
      root.scale.setScalar(1.6 * HOLD.scaleK);
      h.position.set(-side * (0.31 + HOLD.dx), -0.33 + HOLD.dy, -0.6);
      h.rotation.set(0.1, -side * 0.26 * HOLD.yawK, side * 0.12);
      group.add(h); hands.push(h); muzzles.push(muzzle);
    }
    return { group, muzzles, kind: 'gun', pivot: group, hands, hammers, drums };
  }
  if (MELEE[id]) {
    const [build, sc, twist, ox = 0, oy = 0] = MELEE[id], { root, tip, base } = build();
    mergeWeapon(root, []);
    const pivot = new THREE.Group(); pivot.add(root);
    root.scale.setScalar(sc * HOLD.scaleK);
    pivot.quaternion.copy(bladeHold(twist));
    group.position.set(0.3 + HOLD.dx + ox, -0.38 + HOLD.dy + oy, -0.5);
    group.add(pivot);
    return { group, muzzles: [tip], kind: 'blade', pivot, tip, base };
  }
  const b = BUILDERS[id];
  if (!b) throw new Error(`unknown viewmodel id: ${id}`);
  const built = b(), { root, muzzles } = built;
  mergeWeapon(root, [...(built.hammers ?? []), ...(built.drums ?? []), built.pump, built.pilot, ...(built.bolts ?? []), built.string, built.quarrel,
    ...(built.spinners ?? []), ...(built.swingers ?? []), built.charge, built.rotor]);
  const pose = GUN_POSE[id];
  const pivot = new THREE.Group(); pivot.add(root);
  group.position.set(pose.p[0] + HOLD.dx, pose.p[1] + HOLD.dy, pose.p[2] + HOLD.dz);
  pivot.rotation.set(pose.r[0], pose.r[1] * HOLD.yawK, pose.r[2]); root.scale.setScalar(pose.s * HOLD.scaleK);
  group.add(pivot);
  return { group, muzzles, kind: 'gun', pivot, hammers: built.hammers, drums: built.drums, pump: built.pump,
    heatGeo: built.heatGeo, heatAt: built.heatAt ?? root, pilot: built.pilot, tongue: built.tongue,
    bolts: built.bolts, boltTravel: built.boltTravel, eject: built.eject, string: built.string, quarrel: built.quarrel, spinners: built.spinners,
    swingers: built.swingers, charge: built.charge, rotor: built.rotor };
}
