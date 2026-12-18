// Procedural canvas textures (no external assets). Generated once at boot.
import * as THREE from 'three';
import { makeRng } from '../core/rng.js';

function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }

// Low-frequency value noise: random tiny canvas upscaled with smoothing (tileable via wrap draw).
function noiseLayer(ctx, size, cells, alpha, rng, dark = '0,0,0', light = '255,255,255') {
  const [n, nx] = canvas(cells);
  const img = nx.createImageData(cells, cells);
  for (let i = 0; i < cells * cells; i++) { const v = rng.next() * 255; img.data.set([v, v, v, 255], i * 4); }
  nx.putImageData(img, 0, 0);
  ctx.save(); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = 'overlay';
  ctx.imageSmoothingEnabled = true;
  for (const ox of [-size, 0]) for (const oy of [-size, 0]) ctx.drawImage(n, ox + size / 2, oy + size / 2, size, size);
  ctx.drawImage(n, 0, 0, size, size);
  ctx.restore();
}
function finish(c, repeat = 1, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat);
  t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Large worn basalt tiles, dark charcoal so enemies and XP pop.
export function floorTexture(seed = 11) {
  const S = 512, rng = makeRng(seed), [c, x] = canvas(S);
  x.fillStyle = '#2a2830'; x.fillRect(0, 0, S, S);
  const T = S / 2;
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const g = 62 + rng.int(-6, 6);
    x.fillStyle = `rgb(${g},${g - 1},${g + 5})`; x.fillRect(i * T + 4, j * T + 4, T - 8, T - 8);
    // bevel
    x.fillStyle = 'rgba(255,255,255,0.05)'; x.fillRect(i * T + 4, j * T + 4, T - 8, 3); x.fillRect(i * T + 4, j * T + 4, 3, T - 8);
    x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(i * T + 4, (j + 1) * T - 7, T - 8, 3); x.fillRect((i + 1) * T - 7, j * T + 4, 3, T - 8);
    // octagon inlay
    x.strokeStyle = 'rgba(0,0,0,0.28)'; x.lineWidth = 3; x.beginPath();
    const cx = i * T + T / 2, cy = j * T + T / 2, r = T * 0.32;
    for (let k = 0; k <= 8; k++) { const a = (k / 8) * Math.PI * 2 + Math.PI / 8; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
    x.stroke();
  }
  // cracks
  x.strokeStyle = 'rgba(0,0,0,0.45)'; x.lineWidth = 1.2;
  for (let k = 0; k < 9; k++) {
    let px = rng.next() * S, py = rng.next() * S; x.beginPath(); x.moveTo(px, py);
    for (let s = 0; s < 6; s++) { px += rng.range(-30, 30); py += rng.range(-30, 30); x.lineTo(px, py); }
    x.stroke();
  }
  noiseLayer(x, S, 16, 0.28, rng); noiseLayer(x, S, 64, 0.14, rng);
  return finish(c);
}

// Rough granite masonry with soot/moisture streaks.
export function masonryTexture(seed = 23) {
  const S = 512, rng = makeRng(seed), [c, x] = canvas(S);
  x.fillStyle = '#1c1a20'; x.fillRect(0, 0, S, S);
  const rows = 8, rh = S / rows;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * 48; let cx = -off;
    while (cx < S) {
      const w = rng.int(70, 120), g = rng.int(62, 84);
      x.fillStyle = `rgb(${g},${g - 3},${g + 2})`;
      x.fillRect(cx + 3, r * rh + 3, w - 6, rh - 6);
      if (cx + w > S) { x.fillRect(cx + 3 - S, r * rh + 3, w - 6, rh - 6); }
      x.fillStyle = 'rgba(255,255,255,0.06)'; x.fillRect(cx + 3, r * rh + 3, w - 6, 2);
      x.fillStyle = 'rgba(0,0,0,0.4)'; x.fillRect(cx + 3, r * rh + rh - 5, w - 6, 2);
      cx += w;
    }
  }
  for (let k = 0; k < 14; k++) {
    const sx = rng.next() * S, w = rng.range(4, 18), g = x.createLinearGradient(0, 0, 0, S);
    g.addColorStop(0, 'rgba(0,0,0,0.28)'); g.addColorStop(rng.range(0.3, 0.9), 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(sx, 0, w, S);
  }
  noiseLayer(x, S, 32, 0.3, rng);
  return finish(c);
}

// Faded monastery fresco: muted ochre / indigo / crimson geometric halos and figures.
export function frescoTexture(seed = 37) {
  const S = 1024, rng = makeRng(seed), [c, x] = canvas(S);
  const base = x.createRadialGradient(S / 2, S / 2, 50, S / 2, S / 2, S * 0.7);
  base.addColorStop(0, '#4a3c33'); base.addColorStop(1, '#231c1b');
  x.fillStyle = base; x.fillRect(0, 0, S, S);
  const pal = ['rgba(170,120,60,', 'rgba(60,62,120,', 'rgba(130,40,40,', 'rgba(200,180,140,'];
  // central mandala
  x.save(); x.translate(S / 2, S / 2);
  for (let ring = 0; ring < 6; ring++) {
    const r = 60 + ring * 70, n = 8 + ring * 4, col = pal[ring % 3];
    x.strokeStyle = col + '0.35)'; x.lineWidth = 6; x.beginPath(); x.arc(0, 0, r, 0, Math.PI * 2); x.stroke();
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2; x.save(); x.rotate(a); x.translate(r + 30, 0);
      x.fillStyle = pal[(ring + k) % 4] + '0.22)';
      x.beginPath(); x.moveTo(0, -18); x.lineTo(22, 0); x.lineTo(0, 18); x.lineTo(-22, 0); x.closePath(); x.fill();
      x.restore();
    }
  }
  // haloed figures around
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2; x.save(); x.rotate(a); x.translate(0, -S * 0.42);
    x.fillStyle = pal[0] + '0.3)'; x.beginPath(); x.arc(0, -40, 28, 0, Math.PI * 2); x.fill();
    x.fillStyle = 'rgba(30,22,20,0.45)'; x.beginPath(); x.arc(0, -40, 15, 0, Math.PI * 2); x.fill();
    x.fillStyle = pal[(k % 2) + 1] + '0.28)'; x.beginPath(); x.moveTo(-26, -15); x.lineTo(26, -15); x.lineTo(36, 70); x.lineTo(-36, 70); x.closePath(); x.fill();
    x.restore();
  }
  x.restore();
  // fading, flaking plaster and cracks
  for (let k = 0; k < 200; k++) { x.fillStyle = `rgba(20,16,15,${rng.range(0.1, 0.4)})`; x.beginPath(); x.arc(rng.next() * S, rng.next() * S, rng.range(4, 40), 0, Math.PI * 2); x.fill(); }
  x.strokeStyle = 'rgba(10,8,8,0.6)'; x.lineWidth = 2;
  for (let k = 0; k < 18; k++) {
    let px = rng.next() * S, py = rng.next() * S; x.beginPath(); x.moveTo(px, py);
    for (let s = 0; s < 8; s++) { px += rng.range(-60, 60); py += rng.range(-60, 60); x.lineTo(px, py); }
    x.stroke();
  }
  noiseLayer(x, S, 24, 0.55, rng);
  return finish(c, 1);
}

// Soft additive torch halo.
export function glowTexture() {
  const S = 128, [c, x] = canvas(S);
  const g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(255,230,180,1)'); g.addColorStop(0.18, 'rgba(255,170,70,0.85)');
  g.addColorStop(0.45, 'rgba(200,80,20,0.3)'); g.addColorStop(1, 'rgba(120,30,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  return finish(c, 1);
}

// Stained glass for lancet windows: lead lines over jewel-toned panes.
export function stainedGlassTexture(seed = 51) {
  const W = 128, H = 384, rng = makeRng(seed), [c, x] = canvas(W, H);
  const pal = ['#8a1022', '#b8243a', '#24308a', '#3a1f7a', '#c08a20', '#6a1a6a', '#1d5a6a'];
  x.fillStyle = '#0a0608'; x.fillRect(0, 0, W, H);
  const cols = 3, rows = 10, cw = W / cols, rh = H / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    x.fillStyle = pal[rng.int(0, pal.length - 1)];
    x.globalAlpha = rng.range(0.55, 1); x.fillRect(i * cw + 2, j * rh + 2, cw - 4, rh - 4);
  }
  x.globalAlpha = 1;
  // central saint medallion
  x.fillStyle = '#e8c070'; x.beginPath(); x.arc(W / 2, H * 0.32, 26, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#2a1a30'; x.beginPath(); x.arc(W / 2, H * 0.32, 15, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#7a1a2a'; x.beginPath(); x.moveTo(W / 2 - 22, H * 0.4); x.lineTo(W / 2 + 22, H * 0.4); x.lineTo(W / 2 + 30, H * 0.72); x.lineTo(W / 2 - 30, H * 0.72); x.closePath(); x.fill();
  x.strokeStyle = '#050304'; x.lineWidth = 3;
  for (let i = 0; i <= cols; i++) { x.beginPath(); x.moveTo(i * cw, 0); x.lineTo(i * cw, H); x.stroke(); }
  for (let j = 0; j <= rows; j++) { x.beginPath(); x.moveTo(0, j * rh); x.lineTo(W, j * rh); x.stroke(); }
  noiseLayer(x, W, 8, 0.35, rng);
  return finish(c, 1);
}

// Rose window: radial petals.
export function roseWindowTexture() {
  const S = 512, [c, x] = canvas(S), cx = S / 2;
  x.fillStyle = '#060406'; x.fillRect(0, 0, S, S);
  const pal = ['#9a1428', '#2a3496', '#c8902a', '#4a2088', '#b02a4a'];
  for (let ring = 4; ring >= 0; ring--) {
    const r = 50 + ring * 50, n = 6 + ring * 4;
    for (let k = 0; k < n; k++) {
      const a0 = (k / n) * Math.PI * 2, a1 = ((k + 1) / n) * Math.PI * 2;
      x.fillStyle = pal[(k + ring) % pal.length]; x.beginPath(); x.moveTo(cx, cx); x.arc(cx, cx, r, a0, a1); x.closePath(); x.fill();
      x.strokeStyle = '#050304'; x.lineWidth = 4; x.stroke();
    }
  }
  x.fillStyle = '#f0c060'; x.beginPath(); x.arc(cx, cx, 30, 0, Math.PI * 2); x.fill();
  const t = finish(c, 1); return t;
}

// Tattered crimson banner with a bell sigil. Alpha-cut ragged bottom.
export function bannerTexture(seed = 77) {
  const W = 128, H = 384, rng = makeRng(seed), [c, x] = canvas(W, H);
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5a0a14'); g.addColorStop(1, '#2a0408');
  x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.lineTo(W, 0);
  let y = H * 0.82; x.lineTo(W, y);
  for (let px = W; px >= 0; px -= 8) x.lineTo(px, H * 0.78 + rng.range(0, H * 0.2) + (px === W / 2 ? 30 : 0));
  x.closePath(); x.fill();
  x.strokeStyle = '#b8902a'; x.lineWidth = 3; x.strokeRect(6, 6, W - 12, H * 0.72);
  // bell sigil
  x.fillStyle = '#d4a63a'; x.beginPath();
  x.moveTo(W / 2, 90); x.bezierCurveTo(W / 2 + 34, 92, W / 2 + 30, 160, W / 2 + 42, 175); x.lineTo(W / 2 - 42, 175); x.bezierCurveTo(W / 2 - 30, 160, W / 2 - 34, 92, W / 2, 90); x.fill();
  x.beginPath(); x.arc(W / 2, 186, 9, 0, Math.PI * 2); x.fill();
  x.fillRect(W / 2 - 3, 70, 6, 22);
  for (let k = 0; k < 40; k++) { x.fillStyle = 'rgba(0,0,0,0.25)'; x.beginPath(); x.arc(rng.next() * W, rng.next() * H, rng.range(2, 10), 0, Math.PI * 2); x.fill(); }
  const t = finish(c, 1); return t;
}

// Faint glowing rune ring for the floor around the dais.
export function runeRingTexture() {
  const S = 1024, [c, x] = canvas(S), cx = S / 2;
  x.clearRect(0, 0, S, S);
  x.strokeStyle = 'rgba(255,60,50,0.9)'; x.lineWidth = 6;
  x.beginPath(); x.arc(cx, cx, 470, 0, Math.PI * 2); x.stroke();
  x.beginPath(); x.arc(cx, cx, 400, 0, Math.PI * 2); x.stroke();
  x.font = 'bold 44px serif'; x.fillStyle = 'rgba(255,80,60,0.95)'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const glyphs = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
  for (let k = 0; k < 36; k++) {
    const a = (k / 36) * Math.PI * 2; x.save(); x.translate(cx + Math.cos(a) * 435, cx + Math.sin(a) * 435); x.rotate(a + Math.PI / 2);
    x.fillText(glyphs[k % glyphs.length], 0, 0); x.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
