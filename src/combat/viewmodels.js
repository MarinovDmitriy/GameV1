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
import { makeSayonaraSeal } from './sayonaraSeal.js';
import { makeSayonaraBloom } from './sayonaraBloom.js';


const HAS_DOM = typeof document !== 'undefined';
const CRIMSON = 0xff1e3c, GOLD = 0xffc85a, VIOLET = 0xd8203a, ICE = 0xffb24a, PSALM = 0xffd98a,   // v0.15: no violet / ice — blood and gold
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
  voidSteel: { c: 0x5c5862, m: 0.9, r: 0.28, bump: 'scroll', bs: 1.2, rep: 9 },
  voidDark:  { c: 0x1e1a22, m: 0.75, r: 0.34 },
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

function marker(parent, x, y, u) { const o = new THREE.Object3D(); o.position.set(x, y, -u); parent.add(o); return o; }

// ================================================================= assembly
// Global hold adjustment: keep weapons in the lower-right corner, barrels nearly parallel to the view,
// so nothing crowds the crosshair. (Engravings still read: the left flank is visible through perspective.)
const HOLD = { dx: 0, dy: 0, dz: 0, yawK: 1, scaleK: 0.85 };
// hold poses (camera space)
// Framing (rendered with VM_FOV.gun, a narrow lens: no fish-eye stretch): the grip sits right of and below the crosshair,
// the barrel converges on it with a few degrees of yaw / pitch, the stock runs back under the eye.
export const VM_FOV = { gun: 52, melee: 60 };
const GUN_POSE = {
  sayonara: { p: [0.225, -0.165, -0.7], r: [0.05, 0.09, -0.06], s: 1.6 }, // p = grip position, r = base rotation (yaw + shows the left flank), s = model scale
  sayo:    { p: [0.205, -0.15, -0.7], r: [0.05, 0.1, -0.05], s: 1.75 },
  shotgun: { p: [0.215, -0.205, -0.62], r: [0.03, 0.07, -0.04], s: 1.55 },
  smg:     { p: [0.215, -0.19, -0.64], r: [0.035, 0.075, -0.045], s: 1.45 },
  rifle:   { p: [0.22, -0.2, -0.62], r: [0.035, 0.075, -0.045], s: 1.7 },
  skullmg: { p: [0.225, -0.215, -0.62], r: [0.03, 0.07, -0.04], s: 1.8 },
  victoria:{ p: [0.225, -0.215, -0.62], r: [0.03, 0.08, -0.045], s: 1.45 },
  crossbow:{ p: [0.225, -0.21, -0.64], r: [0.03, 0.07, -0.04], s: 1.45 },
  censer:  { p: [0.225, -0.205, -0.62], r: [0.03, 0.07, -0.04], s: 1.45 },
  runecannon:{ p: [0.215, -0.18, -0.68], r: [0.045, 0.1, -0.05], s: 1.85 },
  organ:   { p: [0.235, -0.215, -0.66], r: [0.03, 0.07, -0.04], s: 1.45 },
  // GUN_POSE of the noir set: life size against the hands, a little more yaw so the flank reads
  vesper:  { p: [0.225, -0.2, -0.62], r: [0.035, 0.12, -0.05], s: 1.5 },
  absolver:{ p: [0.23, -0.215, -0.62], r: [0.035, 0.11, -0.05], s: 1.45 },
  rail:    { p: [0.25, -0.2, -0.62], r: [0.035, 0.15, -0.06], s: 1.4 },
  beam:    { p: [0.25, -0.21, -0.64], r: [0.04, 0.15, -0.06], s: 1.4 },
  harpoon: { p: [0.245, -0.21, -0.62], r: [0.03, 0.14, -0.06], s: 1.45 },
  cinder:  { p: [0.245, -0.205, -0.62], r: [0.03, 0.13, -0.06], s: 1.45 },
  midwife: { p: [0.22, -0.195, -0.62], r: [0.035, 0.12, -0.05], s: 1.5 },
  sunday: { p: [0.23, -0.205, -0.62], r: [0.035, 0.12, -0.05], s: 1.45 },
  widow: { p: [0.23, -0.205, -0.62], r: [0.035, 0.12, -0.05], s: 1.45 },
  locust: { p: [0.235, -0.205, -0.62], r: [0.035, 0.12, -0.05], s: 1.45 },
  butcher: { p: [0.235, -0.21, -0.62], r: [0.03, 0.12, -0.05], s: 1.45 },
  martyr: { p: [0.235, -0.195, -0.62], r: [0.035, 0.13, -0.05], s: 1.45 },
  pallbearer: { p: [0.245, -0.225, -0.64], r: [0.035, 0.14, -0.06], s: 1.4 },
  digger: { p: [0.235, -0.205, -0.62], r: [0.035, 0.13, -0.05], s: 1.45 },
  autodafe: { p: [0.235, -0.21, -0.62], r: [0.035, 0.12, -0.05], s: 1.45 },
  stormcrow: { p: [0.24, -0.225, -0.64], r: [0.035, 0.14, -0.06], s: 1.35 },
  doomsday: { p: [0.25, -0.215, -0.66], r: [0.035, 0.15, -0.06], s: 1.4 },
  hexnail: { p: [0.215, -0.16, -0.68], r: [0.05, 0.17, -0.07], s: 1.68 },
  carillon:{ p: [0.215, -0.16, -0.68], r: [0.05, 0.17, -0.07], s: 1.6 },
};
export const VIEWMODEL_IDS = Object.keys(GUN_POSE);
export const ARSENAL_GUNS = ['rail', 'beam', 'harpoon', 'cinder', 'hexnail', 'carillon', 'midwife', 'sunday', 'widow', 'locust', 'butcher', 'martyr', 'pallbearer', 'digger', 'autodafe', 'stormcrow', 'doomsday'];
// melee: builder, model scale, edge twist


/**
 * Viewmodel from a parsed Blender GLB (see vmGlb.js): same hold poses, muzzles and animated-part hooks as the
 * procedural builders, plus `glb` ({ set: material set with update(t, heat), triggers, mag, magY }).
 */
export function buildGlbViewmodel(id, tpl) {
  const group = new THREE.Group();
  group.name = `vm-${id}`;
  const node = (root, n) => root.getObjectByName(n);
  if (id === 'sayonara') {
    const hands = [], muzzles = [], hammers = [], drums = [], triggers = [], swingers = [], blooms = [];
    for (const side of [1, -1]) {   // same placement as the procedural pair (left gun shows its +X face)
      const root = tpl.scene.clone(true);
      blooms.push(makeSayonaraBloom(root, side < 0));
      hammers.push(node(root, 'hammer')); drums.push(node(root, 'cylinder')); triggers.push(node(root, 'trigger')); muzzles.push(node(root, 'muzzle')); swingers.push(node(root, 'swing'));
      const h = new THREE.Group(); h.add(root);
      root.scale.setScalar(1.6 * HOLD.scaleK);
      h.position.set(-side * 0.225, -0.165, -0.7);
      h.rotation.set(0.05, side * -0.2, side * 0.06);   // turned in: the lilies and the lettering face the player
      group.add(h); hands.push(h);
    }
    return { group, muzzles, kind: 'gun', pivot: group, hands, hammers, drums, seals: drums.map(makeSayonaraSeal), blooms, swingers: swingers.filter(Boolean), glb: { set: tpl.set, triggers } };
  }
  const root = tpl.scene.clone(true), pose = GUN_POSE[id];
  const pivot = new THREE.Group(); pivot.add(root);
  group.position.set(pose.p[0] + HOLD.dx, pose.p[1] + HOLD.dy, pose.p[2] + HOLD.dz);
  pivot.rotation.set(pose.r[0], pose.r[1] * HOLD.yawK, pose.r[2]); root.scale.setScalar(pose.s * HOLD.scaleK);
  group.add(pivot);
  const mag = node(root, 'mag'), bolt = node(root, 'bolt'), muzzle = node(root, 'muzzle') ?? marker(root, 0, 0.05, 0.3);
  if (ARSENAL_GUNS.includes(id)) {   // animated by vmArsenal.js; every named node is reachable through `parts`
    const parts = {}; root.traverse((o) => { if (o.name) parts[o.name] = o; });
    const rev = parts.hammer && parts.cylinder;
    return { group, muzzles: [muzzle], kind: 'gun', pivot, arsenal: id, parts, slide: parts.pump, hammers: rev ? [parts.hammer] : undefined, drums: rev ? [parts.cylinder] : undefined,
      drumStep: { hexnail: Math.PI / 5, carillon: Math.PI / 4 }[id], glb: { set: tpl.set, triggers: [parts.trigger].filter(Boolean) } };
  }
  // parts by name: a rotor spins up, a pilot flame flickers, a thurible swings on its chain, a crossbow draws its string
  const pilot = node(root, 'pilot'), swing = node(root, 'swing'); if (swing && pilot) { root.updateMatrixWorld(true); swing.attach(pilot); }
  return { group, muzzles: [muzzle], kind: 'gun', pivot, bolts: bolt ? [bolt] : undefined, boltTravel: 0.03, eject: node(root, 'eject'),
    rotor: node(root, 'rotor'), pilot, swingers: swing ? [swing] : undefined, gems: Array.from({ length: 8 }, (_, i) => node(root, `gem${i}`)).filter(Boolean), string: node(root, 'string'), quarrel: node(root, 'quarrel'),
    glb: { set: tpl.set, triggers: [node(root, 'trigger')].filter(Boolean), mag, magY: mag?.position.y ?? 0 } };
}

/** Empty hands for the few frames until the model is parsed (the layer swaps the real one in). */
export function buildViewmodel(id) {
  const pose = GUN_POSE[id]; if (!pose) throw new Error(`unknown viewmodel id: ${id}`);
  const group = new THREE.Group(), root = new THREE.Group(), pivot = new THREE.Group(); group.name = `vm-${id}`; pivot.add(root); group.add(pivot);
  group.position.set(pose.p[0] + HOLD.dx, pose.p[1] + HOLD.dy, pose.p[2] + HOLD.dz);
  return { group, muzzles: [marker(root, 0, 0.06, 0.5)], kind: 'gun', pivot };
}
