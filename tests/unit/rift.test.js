import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../src/combat/vmRift.js', import.meta.url), 'utf8'), fn = (name) => { const i = src.indexOf(`export function ${name}(`) >= 0 ? src.indexOf(`export function ${name}(`) : src.indexOf(`export const ${name} =`); assert.ok(i >= 0, name); return i; };
test('the rift is whole: every place that asks for its look finds it, and nothing of the sewn draft is left', () => {
  for (const n of ['tug', 'approach', 'come', 'makeRift', 'makeSplinter', 'slitGeometry', 'slitMaterial', 'breakMaterial', 'chipGeometry', 'loadRift', 'riftReady']) fn(n);
  const read = (p) => readFileSync(new URL(`../../src/${p}`, import.meta.url), 'utf8');
  for (const [p, key] of [['combat/vmBody.js', 'rift: {'], ['combat/melee/flying.js', 'rift: { combo'], ['combat/melee/anim.js', 'rift: 2'], ['combat/deathMarks.js', 'rift: mk('], ['ui/hud.js', '.hm.rift']]) { const s = read(p); assert.ok(s.includes(key), p); assert.ok(!/vmWound|wound_echo|hm\.wound/.test(s), p); }
});
test('what is pressed shut goes by jerks, never opens wider than it stood, and ends shut', () => {
  const m = src.match(/export function tug[^\n]*/); assert.ok(m); const tug = new Function(`const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }; ${m[0].replace('export ', '')}; return tug;`)();
  assert.ok(tug(0, 4) > 0.95 && Math.abs(tug(1, 4)) < 0.02); let back = 0, p = tug(0, 4); for (let i = 1; i <= 200; i++) { const v = tug(i / 200, 4); assert.ok(v <= 1.12 && v >= -0.02, `${i} ${v}`); if (v > p + 1e-4) back++; p = v; } assert.ok(back > 3, 'it is held back between the pulls');
});
