// The health vessel: one small canvas of living blood. A torn wet strip with a moving surface, slow clots and a glint; it sloshes and
// splashes when you are struck, leaves a pale chunk where the lost health was, and drips from its lower edge. Redrawn at most 30 times a second.
const H = 50, TOP = 5, BODY = 23, G = 260;   // css px: canvas height, headroom for the surface, depth of the blood
const edge = (x) => Math.sin(x * 0.071) * 1.5 + Math.sin(x * 0.19 + 2) * 0.8;   // the torn lower lip, fixed in place
export function makeBloodBar(host) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.className = 'bld'; host.appendChild(c);
  let W = 0, D = 1, acc = 1, t = 0, hp = 1, shown = 1, lag = 1, slosh = 0, surge = 0, grad = null, dark = null, C = ['#ff3a40', '#d3121f', '#9a0713', '#52030b', '#2a0206'], drip = '#8c0815', drop = '#b30d1a';
  const calm = () => api.calm; let api;
  const drops = [], drips = [0.08, 0.23, 0.37, 0.56, 0.71, 0.9].map((x, i) => ({ x, s: (i * 0.37) % 1, v: 0.12 + (i % 3) * 0.05 }));
  const clots = Array.from({ length: 11 }, (_, i) => ({ x: (i * 0.618) % 1, y: 0.3 + ((i * 0.377) % 1) * 0.6, r: 5 + (i * 7) % 11, v: 0.006 + (i % 4) * 0.004 }));
  let hostW = 0; new ResizeObserver(([e]) => { hostW = Math.round(e.contentRect.width); }).observe(host);   // asking for clientWidth on every redraw forced a layout of the whole HUD
  function size() {
    const w = hostW, d = Math.min(2, devicePixelRatio || 1); if (!w || (w === W && d === D)) return;
    W = w; D = d; c.width = W * D; c.height = H * D; c.style.width = `${W}px`; c.style.height = `${H}px`;
    grad = g.createLinearGradient(0, TOP, 0, TOP + BODY); [0, 0.14, 0.45, 0.8, 1].forEach((k, i) => grad.addColorStop(k, C[i]));
    dark = g.createLinearGradient(0, TOP, 0, TOP + BODY); dark.addColorStop(0, 'rgba(12,1,3,.55)'); dark.addColorStop(1, 'rgba(34,2,6,.8)');
  }
  const surf = (x) => TOP + 2.4 + Math.sin(x * 0.055 + t * 2.1) * (1.1 + slosh * 1.6) + Math.sin(x * 0.13 - t * 3.3) * (0.6 + slosh * 1.5) + Math.sin(x * 0.021 + t * 9) * slosh * 1.6;
  const low = (x) => TOP + BODY - 2 + edge(x);
  /** Closed outline from 0 to x1; the right end bulges like liquid held by its own skin. */
  function body(x1, top) {
    g.beginPath(); g.moveTo(1, TOP + 6);
    for (let x = 0; x <= x1; x += 5) g.lineTo(x, top(x) + (x < 8 ? (8 - x) * 0.45 : 0));
    const a = top(x1), b = low(x1), e = 4 + slosh * 3 * Math.sin(t * 13); g.quadraticCurveTo(x1 + e, (a + b) / 2 + 2, x1 - 3, b);
    for (let x = x1 - 5; x >= 0; x -= 5) g.lineTo(x, low(x) - (x < 8 ? (8 - x) * 0.6 : 0)); g.closePath();
  }
  function draw(dt) {
    size(); if (!W) return;
    const full = W - 6, x1 = Math.max(0, shown * full);
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
    // the emptied vessel: only a stain
    body(full, (x) => TOP + 3 + edge(x + 40) * 0.6); g.fillStyle = dark; g.fill();
    if (lag > shown + 0.004) { g.save(); g.beginPath(); g.rect(x1 - 2, 0, (lag - shown) * full + 4, H); g.clip(); body(lag * full, surf); g.fillStyle = 'rgba(240,196,176,.72)'; g.fill(); g.restore(); }
    if (x1 > 1) {
      // drips under the lip, behind the body
      g.fillStyle = drip;
      for (const d of drips) {
        const x = d.x * full; if (x > x1 - 6) { d.s = 0; continue; }
        d.s = calm() ? 0.45 : d.s + dt * d.v * (1 + (1 - hp)); const y = low(x) - 2, k = Math.min(1, d.s), L = 1 + k * k * 11, r = 1.2 + k * 1.1;
        g.beginPath(); g.moveTo(x - 3.4, y); g.quadraticCurveTo(x - 0.9, y + 2, x - r * 0.75, y + L); g.arc(x, y + L, r, Math.PI, 0, true); g.quadraticCurveTo(x + 0.9, y + 2, x + 3.4, y); g.fill();
        if (d.s >= 1) { drops.push({ x, y: y + L, vx: 0, vy: 8, r: r * 0.95, a: 1 }); d.s = -0.25 - Math.random() * 0.5; }
      }
      g.save(); body(x1, surf); g.fillStyle = grad; g.fill(); g.clip();
      for (const k of clots) {
        k.x = (k.x + dt * k.v * (1 + slosh * 6)) % 1.1; const x = k.x * full - 10, y = TOP + k.y * BODY + Math.sin(t * 0.8 + k.r) * 1.5;
        g.fillStyle = 'rgba(30,0,4,.34)'; g.beginPath(); g.ellipse(x, y, k.r * 1.9, k.r * 0.42, Math.sin(k.r) * 0.25, 0, 6.3); g.fill();
        g.fillStyle = 'rgba(255,90,80,.10)'; g.beginPath(); g.ellipse(x + 5, y - 3, k.r * 1.3, 1.4, 0, 0, 6.3); g.fill();
      }
      // wet light: a line under the surface and a glint that travels it
      const gx = ((t * 0.16) % 1.5 - 0.2) * full; g.lineCap = 'round';
      const lit = (a, b, col, w, off) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let x = a; x <= b; x += 4) g.lineTo(x, surf(x) + off); g.stroke(); };
      lit(5, x1 - 5, 'rgba(255,150,140,.42)', 1.2, 2.6);
      const shine = g.createLinearGradient(gx - 34, 0, gx + 34, 0); shine.addColorStop(0, 'rgba(255,220,210,0)'); shine.addColorStop(0.5, 'rgba(255,230,222,.9)'); shine.addColorStop(1, 'rgba(255,220,210,0)');
      lit(Math.max(5, gx - 34), Math.min(x1 - 5, gx + 34), shine, 2.2, 3.4);
      const e = g.createLinearGradient(x1 - 12, 0, x1 + 3, 0); e.addColorStop(0, 'rgba(255,80,70,0)'); e.addColorStop(1, 'rgba(255,110,96,.75)'); g.fillStyle = e; g.fillRect(x1 - 12, 0, 18, H);
      const beat = Math.max(0, Math.sin(t * (hp < 0.35 ? 9 : 4.6))) ** 6 * (hp < 0.35 ? 0.24 : 0.09) + surge * 0.42; if (beat > 0.01) { g.fillStyle = `rgba(255,96,84,${beat.toFixed(3)})`; g.fillRect(0, 0, W, H); }
      g.restore();
    }
    // quarter notches: scratches, not a frame
    g.strokeStyle = 'rgba(12,0,2,.55)'; g.lineWidth = 1.4; for (const q of [0.25, 0.5, 0.75]) { const x = q * full; g.beginPath(); g.moveTo(x + 2, TOP + 6); g.lineTo(x - 2, TOP + BODY - 5); g.stroke(); }
    for (let i = drops.length - 1; i >= 0; i--) {
      const p = drops[i]; p.vy += G * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a -= dt * 1.1; if (p.y > H + 4 || p.a <= 0) { drops.splice(i, 1); continue; }
      g.globalAlpha = Math.min(1, p.a * 1.6); g.fillStyle = drop; g.beginPath(); g.ellipse(p.x, p.y, p.r, p.r * (1 + Math.min(1, Math.abs(p.vy) / 160)), 0, 0, 6.3); g.fill(); g.globalAlpha = 1;
    }
  }
  let still = '';
  return api = {
    calm: false,   // Interface Effects: Still. Redrawn only while something about it changes
    /** Five colours from the surface down; null: blood. */
    paint(c) { C = c ?? ['#ff3a40', '#d3121f', '#9a0713', '#52030b', '#2a0206']; drip = c ? c[2] : '#8c0815'; drop = c ? c[1] : '#b30d1a'; W = 0; still = ''; },
    reset() { hp = shown = lag = 1; slosh = surge = 0; drops.length = 0; },
    update(dt, k) {
      k = Math.max(0, Math.min(1, k)); const d = k - hp;
      if (d < -0.004) {
        slosh = Math.min(1, slosh + 0.25 - d * 3); const n = Math.min(9, 2 + Math.round(-d * 30)), x = k * (W - 6);
        for (let i = 0; i < n && drops.length < 40; i++) drops.push({ x: x + Math.random() * 6, y: TOP + 4 + Math.random() * BODY * 0.6, vx: 10 + Math.random() * 70, vy: -30 - Math.random() * 50, r: 0.9 + Math.random() * 1.6, a: 1 });
      } else if (d > 0.012) { surge = Math.min(1, surge + 0.35 + d * 2); slosh = Math.min(1, slosh + 0.15); }
      hp = k; shown += (k - shown) * Math.min(1, dt * 14); lag = Math.max(shown, lag - dt * (slosh > 0.5 ? 0.12 : 0.5)); acc += dt;
      if (acc < (this.calm ? 1 / 16 : 1 / 31)) return;
      if (this.calm) { const key = `${shown.toFixed(3)}|${lag.toFixed(3)}|${hostW}`; if (key === still && !drops.length && slosh < 0.02 && surge < 0.02) { acc = 0; return; } still = key; } const st = Math.min(0.1, acc); acc = 0; t += st; slosh = Math.max(0, slosh - st * 1.3); surge = Math.max(0, surge - st * 2.2); draw(st);
    },
  };
}
