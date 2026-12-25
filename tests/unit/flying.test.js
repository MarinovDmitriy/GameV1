// The Unburied (melee/flying.js): the blade and the hand never jump, never break, never touch.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { makeFlyer, CUTS } from '../../src/combat/melee/flying.js';
const chain = () => { const b = {}; let p = null; for (let i = 0; i < 5; i++) { const o = b[`c0_${i}`] = new THREE.Bone(); o.position.set(i ? 0 : -0.12, 0.025, i ? -0.03 : 0); p?.add(o); p = o; } return b; };
const mk = () => makeFlyer(new THREE.Object3D(), new THREE.Object3D(), chain()), ok = (f) => { for (const o of [f.hand, f.blade]) for (const v of [...o.p.toArray(), ...o.q.toArray()]) assert.ok(Number.isFinite(v)); };
const seg = (a, b, c, d) => { let m = 9; for (let i = 0; i <= 12; i++) for (let j = 0; j <= 24; j++) m = Math.min(m, a.clone().lerp(b, i / 12).distanceTo(c.clone().lerp(d, j / 24))); return m; };
function watch(f, T, dt, lim) {   // steps the flyer and checks speed and clearance
  const p = f.blade.p.clone(), q = f.blade.q.clone(), hp = f.hand.p.clone(), hq = f.hand.q.clone();
  for (let t = 0; t < T; t += dt) {
    f.update(dt); ok(f);
    assert.ok(p.distanceTo(f.blade.p) / dt < lim.v, `blade speed ${(p.distanceTo(f.blade.p) / dt).toFixed(1)}`); assert.ok(q.angleTo(f.blade.q) / dt < lim.w, `blade turn ${(q.angleTo(f.blade.q) / dt).toFixed(1)}`);
    assert.ok(hp.distanceTo(f.hand.p) / dt < 7, 'hand speed'); assert.ok(hq.angleTo(f.hand.q) / dt < 34, `hand turn ${(hq.angleTo(f.hand.q) / dt).toFixed(1)}`);
    p.copy(f.blade.p); q.copy(f.blade.q); hp.copy(f.hand.p); hq.copy(f.hand.q);
    if (f.act?.name !== 'summon') { const at = (o, z) => new THREE.Vector3(0, 0, z).applyQuaternion(o.q).add(o.p), c = seg(at(f.hand, 0), at(f.hand, -0.19), at(f.blade, 0.42), at(f.blade, -1)); assert.ok(c > 0.07, `hand ${c.toFixed(3)} m from the blade at ${t.toFixed(2)} of ${f.act?.name}`); }
  }
}
const LIM = { v: 24, w: 62 };   // the thrust turns once about itself
test('summon, rest, every cut and the way back: no jumps, hand clear of the steel', () => { for (const name of Object.keys(CUTS)) for (const dt of [1 / 144, 1 / 60, 1 / 25]) { const f = mk(); f.summon(); watch(f, 1.5, dt, { v: 40, w: 60 }); f.strike(name); watch(f, 1.2, dt, LIM); assert.equal(f.act, null); } });
test('a new order in the middle of the last one', () => { const names = Object.keys(CUTS); for (let i = 0; i < 60; i++) { const f = mk(); f.summon(); f.update(0.7); if (i % 3 === 0) f.update(0.1, 0, 0.9); f.strike(names[i % names.length], 0.8); watch(f, i * 0.01, 1 / 60, LIM); f.strike(names[(i * 7 + 1) % names.length], 0.8); watch(f, 0.9, 1 / 60, LIM); } });
test('chains keep their length and settle hanging down', () => { const f = mk(); f.summon(); for (let i = 0; i < 400; i++) f.update(1 / 60); const c = f.chains[0]; for (let i = 1; i < c.P.length; i++) assert.ok(Math.abs(c.P[i].distanceTo(c.P[i - 1]) - c.len[i - 1]) < 0.01); assert.ok(c.P.at(-1).y < c.P[0].y - 0.05); });
test('a frozen tab does not throw the blade away', () => { const f = mk(); f.summon(); f.update(5); f.strike('slash'); f.update(3); f.update(0); ok(f); });
test('the plunge waits over the head until the floor comes', () => { const f = mk(); f.summon(); f.update(0.7); f.strike('dive', 1, true); watch(f, 2, 1 / 60, LIM); assert.equal(f.act.name, 'dive'); f.strike('dive', 0.9, false, 0.25); watch(f, 1.2, 1 / 60, LIM); assert.equal(f.act, null); });
test('echoes come and go one by one and keep up with the blade', () => { const f = mk(); f.summon(); f.count = 3; for (let i = 0; i < 200; i++) f.update(1 / 60); assert.ok(f.echoes.every((e) => e.k > 0.95)); f.strike('slash'); for (let i = 0; i < 60; i++) { f.update(1 / 60); for (const e of f.echoes) assert.ok(e.p.distanceTo(f.blade.p) < 1.2); } f.count = 0; for (let i = 0; i < 300; i++) f.update(1 / 60); assert.ok(f.echoes.every((e) => e.k === 0)); });
