// A signature gun is looked at, and somebody writes over what you see. VICTORIA: Victoria, Victory, and then the same hand goes mad: it is crossed out in blood, and VIOLENCE is smeared
// across everything. SAYONARA: Sayonara, See you soon; the "soon" is torn out, and it says where instead. Only the one who holds the gun sees it, only when he asked to look, and anything
// that matters (a shot, a reload, a blow, a menu) takes it away at once. Letters and brushes: inscriptionPens.js. The clock: combat/vmShow.js, shared with the hands.
import { SHOW, fit } from '../combat/vmShow.js';
import { INK, blot, drip, hack, handwrite, layBlood, layInk, mulberry, runDrip, spatter, stroke, widthOf } from './inscriptionPens.js';

export const GONE = 0.09;   // seconds it takes to be off the screen
/** May the writing stay? s: { sim (the game runs, no menu), dead, looking (the hands still show the gun), gun (in the hand), of (the gun it is about), fire, hit }. */
export const stays = (s) => !!(s.sim && !s.dead && s.looking && s.gun === s.of && !s.fire && !s.hit);
/** What is due at second t of the show, 0..1 each. */
export function beats(id, t) { const S = SHOW[id], k = ([a, b]) => Math.max(0, Math.min(1, (t - a) / (b - a))); return { write: k(S.write), again: k(S.again), strike: k(S.strike), big: k(S.big), soak: k(S.soak), over: t >= S.T }; }

const gunOf = (show) => show.split('.')[0];   // 'victoria.x': the show of one skin
const TEXT = { victoria: ['Victoria', 'Victory', 'VIOLENCE'], sayonara: ['Sayonara', 'See you soon', 'IN HELL'] };
/** "After You" keeps its voice down: the same words, a third of the size, above the guns and clear of the middle. */
function note(W, H, px, seed, few) {
  const k = 0.42, P = plan('sayonara', W, H, px / k, seed, few), tall = H > W, dx = tall ? W * 0.5 * (1 - k) : W * 0.17, dy = H * (tall ? 0.16 : 0.10), q = (L) => { for (const l of L) for (const s of l) { s.x = s.x * k + dx; s.y = s.y * k + dy; if (s.w != null) s.w *= k; } };
  q(P.first); q(P.second); q(P.big); P.torn = [P.torn[0] * k + dx, P.torn[1] * k + dy, P.torn[2] * k, P.torn[3] * k]; P.u1 *= k; P.bw *= k; return P;
}
/** Lays out the whole show for a screen of W×H px (canvas pixels; px = one CSS pixel). Pure: no canvas is touched. */
export function plan(show, W, H, px, seed, few = false) {
  if (show === 'sayonara.y') return note(W, H, px, seed, few);
  const id = gunOf(show);
  const rnd = mulberry(seed), [one, two, big] = TEXT[id], tall = H > W, cx = W / 2, step = few ? 2 : 1.4, u1 = Math.min(W * (tall ? 0.80 : 0.50) / (widthOf(one) + 0.9), H * 0.115), u2 = Math.min(u1 * (id === 'victoria' ? 0.92 : 0.66), W * 0.84 / (widthOf(two) + 0.9)), y1 = H * (tall ? 0.30 : 0.345), y2 = y1 + u1 * 1.15 + u2 * 2.25 + (id === 'sayonara' && !tall ? H * 0.055 : 0);   // under the names on the guns
  const x1 = cx - (widthOf(one) + 0.5) * u1 / 2 - u1 * 0.25, x2 = cx - (widthOf(two) + 0.5) * u2 / 2 + u1 * (id === 'victoria' ? 0.55 : 0.75);
  const P = { rnd, step, u1, first: handwrite(one, x1, y1, u1, rnd, { step: step * px, tail: [0.35, 0.42, 0.95, 0.40, 1.55, 0.10] }), second: handwrite(two, x2, y2, u2, rnd, { step: step * px, thick: 0.10 }) };
  const lens = [P.first, P.second].map((L) => L.reduce((a, q) => a + q.reduce((b, s) => b + s.c, 0), 0)); [P.cost1, P.cost2] = lens;
  const w2 = (widthOf(two) + 0.5) * u2, box = P.box = [x2 - 0.2 * u2, y2 - 1.3 * u2, w2 + 0.5 * u2, 1.7 * u2], r = (k) => (rnd() - 0.5) * 2 * k, B = Math.max(3.2 * px, u1 * 0.135);
  if (id === 'victoria') {   // no two of them alike: long cuts at first, then a scribble that does not want to stop, then two more through the first name for good measure
    const S = [], L = x2 - u2 * 0.7, R = x2 + w2 + u2 * 0.5, y = (k) => y2 - u2 * k; S.push(stroke([[L + r(20 * px), y(0.35) + r(0.3 * u2)], [cx + r(60 * px), y(0.62) + r(0.2 * u2)], [R + rnd() * u2, y(1.0) + r(0.4 * u2)]], B * 1.25, rnd, { load: 1.2, dry: 0.55 })); S.push(stroke([[R + r(20 * px), y(0.05) + r(0.2 * u2)], [cx, y(0.55) + r(0.3 * u2)], [L - rnd() * u2 * 0.8, y(1.15) + r(0.3 * u2)]], B * 1.05, rnd, { load: 1.15, dry: 0.7 }));
    const z = []; let zx = L + rnd() * u2 * 0.5; const n = 9 + (rnd() * 4 | 0); for (let i = 0; i <= n; i++) { z.push([zx, y(i % 2 ? 1.05 + rnd() * 0.65 : -0.15 - rnd() * 0.45)]); zx += (i % 2 ? -0.35 : 1.75) * (R - L) / n * (0.8 + rnd() * 0.5); } S.push(stroke(z, B * 0.72, rnd, { load: 1.15, dry: 0.62 }));
    S.push(stroke([[L - u2 * 0.3, y(0.7) + r(0.2 * u2)], [cx, y(0.3) + r(0.3 * u2)], [R + u2 * (0.4 + rnd()), y(0.45) + r(0.5 * u2)]], B * 1.5, rnd, { load: 1.25, dry: 0.5 }));
    S.push(stroke([[x1 + widthOf(one) * u1 * (0.95 + rnd() * 0.1), y1 - u1 * (1.5 + rnd() * 0.5)], [cx + r(0.1 * W), y1 - u1 * (0.6 + rnd() * 0.3)], [x1 - u1 * rnd(), y1 - u1 * (0.1 - rnd() * 0.4)]], B * 1.1, rnd, { load: 1.05, dry: 0.85 })); if (rnd() < 0.6) S.push(stroke([[x1 + u1 * rnd(), y1 - u1 * (0.2 + rnd() * 0.6)], [cx, y1 - u1 * (0.7 + rnd() * 0.4)], [x1 + widthOf(one) * u1 * 1.08, y1 - u1 * (0.3 + rnd())]], B * 0.8, rnd, { load: 0.9, dry: 0.9 })); P.strikes = S;
  } else { const from = widthOf('See you ') * u2; P.torn = [x2 + from - 0.02 * u2, y2 - 1.55 * u2, widthOf('soon') * u2 + 0.75 * u2, 2.05 * u2]; P.strikes = []; }
  const bh = Math.min(H * 0.50, W * (tall ? 0.46 : 0.31)), bw = W * (id === 'victoria' ? 0.92 : 0.86); P.bw = Math.max(5 * px, Math.min(bh * 0.058, bw * (id === 'victoria' ? 0.0160 : 0.0168))); P.big = hack(big, [cx - bw / 2, H * 0.53 - bh / 2, bw, bh], rnd, P.bw, few ? 5 * px : 3.2 * px); return P;
}

const CSS = `#insc{position:absolute;inset:0;z-index:0;pointer-events:none;display:none;overflow:hidden;contain:strict}#insc.on{display:block}#insc.off{opacity:0;transition:opacity ${GONE}s linear}#insc canvas{position:absolute;left:0;top:0;width:100%;height:100%}`;
export function makeInscription(root) {
  let el = null, ink = null, red = null, gi = null, gr = null, P = null, id = null, t = 0, W = 0, H = 0, px = 1, few = false, cur = null, off = 0, tile = null;
  function build() { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); el = document.createElement('div'); el.id = 'insc'; ink = document.createElement('canvas'); red = document.createElement('canvas'); el.append(ink, red); root.prepend(el); gi = ink.getContext('2d'); gr = red.getContext('2d'); }
  function free() { off = 0; el.className = ''; el.style.opacity = ''; ink.width = ink.height = red.width = red.height = 1; el.style.transform = ''; P = cur = tile = null; }
  /** Lays what is due of a list of strokes. C: { s stroke, i sample, spent }. */
  function lay(L, C, due, put) { while (C.s < L.length && C.spent < due) { const q = L[C.s], a = C.i; while (C.i < q.length && C.spent < due) C.spent += q[C.i++].c; put(q, a, C.i); if (C.i >= q.length) { put(q, -1, -1); C.s++; C.i = 0; } } }
  const total = (L) => L.reduce((a, q) => a + q.length, 0), at = () => ({ s: 0, i: 0, spent: 0 });
  function bleed(q, size, n) {   // the wet places give way
    for (let i = 0; i < n; i++) { const s = q[Math.floor(P.rnd() ** 1.4 * (q.length - 1) * 0.8)]; if (s.load < 0.5) continue; cur.drips.push(drip(s.x + (P.rnd() - 0.5) * s.w, s.y + s.w * 0.55, size * (0.11 + 0.15 * P.rnd() ** 1.5), size * (3.5 + 17 * P.rnd() ** 1.7), P.rnd)); }
  }
  const brush = (size, runs) => (q, a, b) => {
    if (a === 0 && !q.again && q[0].load > 1 && P.rnd() < 0.75) blot(gr, q[0].x, q[0].y, q[0].w * (1.05 + 0.5 * P.rnd()), px, P.rnd); if (a >= 0) { layBlood(gr, q, a, b, px, few ? 7 : 13); return; } const e = q[q.length - 1], f = q[Math.max(0, q.length - 6)], s = q[0]; spatter(gr, e.x, e.y, e.x - f.x, e.y - f.y, few ? 7 : 22, size * 1.5, px, P.rnd); if (P.rnd() < 0.5) spatter(gr, s.x, s.y, s.x - q[4].x, s.y - q[4].y, few ? 4 : 12, size, px, P.rnd); bleed(q, size, few ? Math.ceil(runs / 2) : runs);
  };
  function tear() {   // the word is ripped out of the ink like paper, in three pieces, and they fall
    const [x, y, w, h] = P.torn.map(Math.round), R = P.rnd, cut = (k) => { const L = []; for (let i = 0; i <= 7; i++) L.push([x + w * k + (R() - 0.5) * w * 0.075 + (0.5 - i / 7) * w * 0.05, y + h * i / 7]); return L; }, C = [cut(0.05), cut(0.36), cut(0.66), cut(0.95)]; cur.bits = [];
    for (let i = 0; i < 3; i++) { const c = document.createElement('canvas'); c.width = Math.ceil(w * 0.46); c.height = h; const g = c.getContext('2d'), ox = x + w * (0.05 + 0.3033 * i) - w * 0.07; g.beginPath(); for (const [a, b] of C[i]) g.lineTo(a - ox, b - y); for (const [a, b] of [...C[i + 1]].reverse()) g.lineTo(a - ox, b - y); g.closePath(); g.clip(); g.drawImage(ink, -ox, -y); cur.bits.push({ c, x: ox + c.width / 2, y: y + h / 2, vx: (i - 1 + (R() - 0.5)) * 190 * px, vy: -(120 + 130 * R()) * px, a: 0, va: (R() - 0.5) * 7 + (i - 1) * 2.5 }); }
    gi.save(); gi.beginPath(); for (const [a, b] of C[0]) gi.lineTo(a, b); for (const [a, b] of [...C[3]].reverse()) gi.lineTo(a, b); gi.closePath(); gi.globalCompositeOperation = 'destination-out'; gi.fillStyle = '#000'; gi.fill(); gi.restore();
    cur.wound = C[0].concat(C[3]);
  }
  function fall(dt) { gr.clearRect(0, 0, W, H); const a = Math.max(0, 1 - (cur.fallT += dt) / 0.42); gr.globalCompositeOperation = 'source-over'; for (const b of cur.bits) { b.vy += 1500 * px * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; gr.save(); gr.globalAlpha = a; gr.translate(b.x, b.y); gr.rotate(b.a); gr.drawImage(b.c, -b.c.width / 2, -b.c.height / 2); gr.restore(); }
    if (a <= 0) { gr.clearRect(0, 0, W, H); cur.bits = null; for (const [x, y] of cur.wound) if (P.rnd() < 0.55) cur.drips.push(drip(x, y, P.u1 * (0.02 + 0.03 * P.rnd()), P.u1 * (0.3 + 1.3 * P.rnd()), P.rnd)); } }
  function soakTile() { const n = 160, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); for (let i = 0; i < 90; i++) { const x = P.rnd() * n, y = P.rnd() * n, r = 3 + P.rnd() ** 2 * 20, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(0,0,0,.9)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; for (const X of [-n, 0, n]) for (const Y of [-n, 0, n]) if (x + X + r > 0 && x + X - r < n && y + Y + r > 0 && y + Y - r < n) { g.setTransform(1, 0, 0, 1, X, Y); g.fillRect(x - r, y - r, 2 * r, 2 * r); } } return c; }
  const api = {
    get on() { return !!P && !off; }, get id() { return id && gunOf(id); }, get t() { return t; },
    /** calm: Interface Effects are off or the device is small: fewer hairs and drops, no shaking, one canvas pixel to a point. seed: for the tools. */
    play(gun, calm = false, seed = (Math.random() * 1e9) | 0) {
      if (!SHOW[gun]) return; if (!el) build(); if (off) clearTimeout(off); free(); id = gun; few = calm; t = 0; px = Math.min(calm ? 1 : 1.5, globalThis.devicePixelRatio || 1); W = Math.round(innerWidth * px); H = Math.round(innerHeight * px); for (const c of [ink, red]) { c.width = W; c.height = H; }
      P = plan(gun, W, H, px, seed, few); cur = { a: at(), b: at(), c: at(), d: at(), drips: [], bits: null, fallT: 0, torn: false, shook: false, soaks: 0, dry: 0 }; el.className = 'on';
    },
    /** Off the screen within GONE seconds, whatever it was doing. */
    stop() { if (!P || off) return; el.classList.add('off'); off = setTimeout(free, GONE * 1000 + 30); },
    update(dt, keep = true) {
      if (!P || off) return; if (!keep || innerWidth !== Math.round(W / px)) { api.stop(); return; } t += dt; const k = beats(id, t); if (k.over) { free(); return; }
      const C = INK[id] ?? INK[gunOf(id)], pen = (q, a, b) => { if (a >= 0) layInk(gi, q, a, b, C, px); };
      if (k.write > 0) lay(P.first, cur.a, k.write * P.cost1 * 1.001, pen); if (k.again > 0) lay(P.second, cur.b, k.again * P.cost2 * 1.001, pen);
      if (P.torn && k.strike > 0) { if (!cur.torn) { cur.torn = true; tear(); } if (cur.bits) fall(dt); }
      if (k.strike > 0 && P.strikes.length) lay(P.strikes, cur.c, k.strike * total(P.strikes) + 1, brush(P.u1 * 0.16, 2));
      if (k.big > 0) { if (cur.bits) { cur.bits = null; gr.clearRect(0, 0, W, H); } lay(P.big, cur.d, k.big * total(P.big) + 1, brush(P.bw * 1.15, 4)); }
      if (cur.drips.length) cur.drips = cur.drips.filter((d) => runDrip(gr, d, dt, px));
      if (t > SHOW[id].big[1] && (cur.dry += dt) > 0.11 && k.soak <= 0) { cur.dry = 0; gr.globalCompositeOperation = 'source-atop'; gr.fillStyle = 'rgba(26,2,3,0.075)'; gr.fillRect(0, 0, W, H); }   // it dries
      if (k.soak > 0) { tile ??= soakTile(); for (const g of [gi, gr]) { g.globalCompositeOperation = 'destination-out'; g.globalAlpha = Math.min(1, dt * 60 * (0.10 + 0.25 * k.soak) * (g === gi ? 2 : 1)); const n = Math.min(2, k.soak * 3 | 0), s = Math.max(W, H) * [0.42, 0.27, 0.55][n], ox = -P.u1 * n, oy = -P.u1 * 1.7 * n; for (let x = ox; x < W; x += s) for (let y = oy; y < H; y += s) g.drawImage(tile, x, y, s, s); g.globalAlpha = 1; } el.style.opacity = k.soak < 0.6 ? '' : String(1 - (k.soak - 0.6) / 0.4); } else if (el.style.opacity) el.style.opacity = '';
      if (!few && k.strike > 0 && t < SHOW[id].big[1] + 0.5) { const f = fit(id, t), a = 5; el.style.transform = `translate(${(f[0] * a).toFixed(1)}px,${(-f[1] * a).toFixed(1)}px) rotate(${(f[2] * 0.25).toFixed(3)}deg)`; } else if (el.style.transform) el.style.transform = '';
    },
  };
  return api;
}
