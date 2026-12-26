import test from 'node:test';
import assert from 'node:assert/strict';
import { SHOW, waking, fit } from '../../src/combat/vmShow.js';
import { GONE, beats, plan, stays } from '../../src/ui/inscription.js';
import { ENGRAVE, bake, tickEngrave } from '../../src/combat/vmEngrave.js';
import { judged } from '../../src/combat/judge.js';

const calm = { sim: true, dead: false, looking: true, gun: 'victoria', of: 'victoria', fire: false, hit: false };
test('the writing stays only while nothing else matters', () => {
  assert.ok(stays(calm));
  for (const [what, s] of Object.entries({ menu: { sim: false }, death: { dead: true }, 'shot, reload or swap (the hands stop showing)': { looking: false }, 'another gun': { gun: 'katana' }, trigger: { fire: true }, blow: { hit: true } })) assert.equal(stays({ ...calm, ...s }), false, what);
  assert.ok(GONE <= 0.12, 'off the screen within 120 ms');
});
test('the show goes in order and ends', () => {
  for (const id in SHOW) {
    const S = SHOW[id], L = [S.write, S.again, S.strike, S.big, S.soak]; let was = 0; for (const [a, b] of L) { assert.ok(a >= was && b > a, `${id} ${a}`); was = b; } assert.ok(was <= S.T && S.T <= 6);
    assert.deepEqual(beats(id, 0), { write: 0, again: 0, strike: 0, big: 0, soak: 0, over: false }); const m = beats(id, (S.strike[0] + S.strike[1]) / 2); assert.equal(m.again, 1); assert.ok(m.strike > 0 && m.strike < 1); assert.equal(m.big, 0); assert.ok(beats(id, S.T).over);
    assert.equal(waking(id, 0), 0); assert.ok(waking(id, S.big[0]) > 0.99); assert.ok(waking(id, S.T) < 0.01); for (const t of [0, S.write[1], S.T]) for (const v of fit(id, t)) assert.ok(Math.abs(v) < 0.05, `${id} still at ${t}`);
  }
});
test('the letters fit the screen, wide or tall, and are never written twice alike', () => {
  for (const id in SHOW) for (const [W, H] of [[1280, 720], [844, 390], [390, 844]]) for (const seed of [1, 2, 3]) {
    const P = plan(id, W, H, 1, seed); for (const q of [...P.first, ...P.second]) for (const s of q) assert.ok(Number.isFinite(s.w) && s.x > 0 && s.x < W && s.y > 0 && s.y < H, `${id} ${W}x${H} ${s.x | 0},${s.y | 0}`);
    const X = P.big.flatMap((q) => q.map((s) => s.x)); assert.ok(Math.min(...X) > -0.06 * W && Math.max(...X) < 1.06 * W); if (id !== 'sayonara.y') assert.ok(Math.max(...X) - Math.min(...X) > 0.6 * W, 'over the whole screen');
  }
  const a = plan('victoria', 1280, 720, 1, 5).strikes[0][9], b = plan('victoria', 1280, 720, 1, 6).strikes[0][9]; assert.notEqual(a.y, b.y);
});
test('the cut names: eight whole letters each, deep enough to read, apart from each other', () => {
  for (const id of ['sayonara', 'victoria']) { const B = bake(id); assert.equal(B.bounds.length, 8); B.boxes.forEach(([a, b], i) => { if (i) assert.ok(a > B.boxes[i - 1][1], 'letters do not touch'); let n = 0; const u0 = Math.round(a / (id === 'sayonara' ? 156 : 186) * B.W), u1 = Math.round(b / (id === 'sayonara' ? 156 : 186) * B.W); for (let v = 0; v < B.H; v++) for (let u = u0; u < u1; u++) if (B.data[(v * B.W + u) * 4] > 110) n++; assert.ok(n / ((u1 - u0) * B.H) > 0.06, `${id} letter ${i} ${n}`); }); }
});
test('the blood climbs with the petals and drains at the farewell', () => {
  judged.petals = 15; for (let i = 0; i < 120; i++) tickEngrave(1 / 60); assert.ok(ENGRAVE.sayonara.value > 7.9); judged.petals = 0; for (let i = 0; i < 20; i++) tickEngrave(1 / 60); assert.ok(ENGRAVE.sayonara.value > 1, 'it runs out, it does not vanish'); for (let i = 0; i < 200; i++) tickEngrave(1 / 60); assert.ok(ENGRAVE.sayonara.value < 0.05); assert.ok(ENGRAVE.victoria.value < 0.01);
});
test('After You writes small and leaves the middle of the screen alone', () => {
  for (const [W, H] of [[1280, 720], [390, 780]]) { const P = plan('sayonara.y', W, H, 1, 7), B = plan('sayonara', W, H, 1, 7), xs = (L) => L.flat().map((s) => s.x), ys = (L) => L.flat().map((s) => s.y), w = (L) => Math.max(...xs(L)) - Math.min(...xs(L));
    assert.ok(w(P.big) < w(B.big) * 0.5); assert.ok(Math.min(...xs(P.big)) > 0 && Math.min(...ys(P.first)) > 0); assert.ok(Math.max(...ys(P.big)) < H * 0.5, 'above the middle'); }
});
