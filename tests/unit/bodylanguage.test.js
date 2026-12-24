import test from 'node:test';
import assert from 'node:assert/strict';
import { CH, MANNER, IN, swing, windUp, diveEta, newBody, resetBody, drive, bodyMatrices, RT } from '../../src/enemies/bodyLanguage.js';
import { MOBS } from '../../src/data/enemies.js';
import { BOSS_CFG } from '../../src/enemies/bossAI.js';

test('windUp: the impact frame shows exactly at the blow, time never runs back, the last stretch is not slowed', () => {
  for (const [i, wind] of [[0.3, 0.45], [0.8, 1.2], [1.4, 0.7], [0.5, 3]]) {
    assert.ok(Math.abs(windUp(0, i, wind) - i) < 1e-9); let p = -1;
    for (let left = wind; left >= -0.3; left -= 0.01) { const t = windUp(left, i, wind); assert.ok(t >= p - 1e-9 && t >= 0, `${i} ${wind} ${left}`); p = t; }
    assert.ok(windUp(0, i, wind) - windUp(0.05, i, wind) >= 0.0499);
  }
});

test('every creature has manners of its own', () => {
  const seen = new Set(), own = new Set(['gazer', 'weeper', 'wyrm']);
  for (const k of [...Object.keys(MOBS), ...Object.keys(BOSS_CFG)]) if (!own.has(k)) { assert.ok(MANNER[k], k); const s = JSON.stringify(MANNER[k]); assert.ok(!seen.has(s), k + ' repeats another one'); seen.add(s); }
});

test('drive stays finite and within what a body can do, in every state', () => {
  for (const k in MANNER) for (const mad of [0, 1]) {
    const B = newBody(); resetBody(B); const o = { ...IN, mad, mv: 1, vf: 1, look: 2.5, lookP: -1 };
    for (let i = 0; i < 1500; i++) { o.ph = i * 0.2; o.left = i % 200 < 100 ? 0.8 - (i % 200) / 60 : NaN; o.wu = 0.8; o.flash = i % 37 === 0 ? 1 : 0; o.swell = k === 'bloater' ? (i % 60) / 60 : 0; drive(B, MANNER[k], o, i % 50 === 0 ? 0.1 : 1 / 60);
      for (let c = 0; c < CH; c++) assert.ok(Number.isFinite(B.ch[c]) && Math.abs(B.ch[c]) < 4, `${k} channel ${c} = ${B.ch[c]}`); }
  }
});

test('bodyMatrices: nothing asked, nothing moved', () => {
  const c = new Float32Array(CH), out = new Float32Array(64); c[15] = 1; bodyMatrices(c, [0, 1, 0, 0, 1.5, 0, 0.2, 1.4, 0, -0.2, 1.4, 0], 1.8, out, 0);
  for (let g = 0; g < 5; g++) for (let i = 0; i < 12; i++) assert.ok(Math.abs(out[g * 12 + i] - (i % 5 === 0 ? 1 : 0)) < 1e-6, `matrix ${g} at ${i}`);
});
test('a hanging body lags behind its flight, swings on after the stop and never jumps', () => {
  const B = newBody(); resetBody(B); const o = { ...IN, mv: 1, vf: 1 }; let last = null, lo = 9, hi = -9;
  for (let i = 0; i < 600; i++) { if (i === 300) { o.vf = 0; o.mv = 0; } drive(B, MANNER.choir, o, 1 / 60); const p = B.ch[RT.pitch]; if (last !== null) assert.ok(Math.abs(p - last) < 0.02, `${i}`); last = p; if (i > 300) { lo = Math.min(lo, B.pp); hi = Math.max(hi, B.pp); } }
  assert.ok(hi > 0.1 && lo < -0.02, `${lo} ${hi}`);
});

test('diveEta: the claws close when the dive arrives, a dive past you closes at its usual moment, none stays open', () => {
  for (const d of [4, 7, 10]) { let last = 9; for (let t = 0; t < 0.6; t += 1 / 60) { const e = diveEta(d - 19 * t, 0, t, 19, 1.3), real = Math.max(0, (d - 1.3) / 19 - t); if (t <= 0.5) assert.ok(Math.abs(e - real) < 1e-6, `${d} m at ${t}`); assert.ok(e <= last); last = e; if (e === 0) break; } }   // 0 = they have closed, for good
  assert.ok(Math.abs(diveEta(7, 5, 0.1, 19, 1.3) - 0.22) < 1e-9); assert.equal(diveEta(30, 0, 0.51, 19, 1.3), 0); assert.ok(diveEta(-6, 0, 0.1, 19, 1.3) > 0);
});
test('swing: coils deeper and deeper, pulls back once more, is through at the blow, comes back slowly and never jumps', () => {
  for (const wu of [0.42, 0.75, 1.35, 3]) {
    let p = 0, low = 0; for (let u = wu; u > 0; u -= 0.005) { const w = swing(u, wu); assert.ok(Math.abs(w - p) < 0.2, `${wu} ${u}`); p = w; low = Math.min(low, w); }
    assert.ok(low < -1 && swing(wu * 0.6, wu) > low + 0.2); assert.equal(swing(0, wu), 1);
    for (let u = 0; u > -3; u -= 0.01) assert.ok(Math.abs(swing(u - 0.01, wu) - swing(u, wu)) < 0.05); assert.ok(Math.abs(swing(-2.5, wu)) < 0.01);
  }
});
