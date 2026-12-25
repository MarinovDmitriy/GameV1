import test from 'node:test'; import assert from 'node:assert/strict'; import { build } from 'esbuild';
const r = await build({ stdin: { contents: "export * as THREE from 'three'; export { makeSwarm, swordAt, SWARM } from './src/combat/melee/swarm.js';", resolveDir: process.cwd() }, bundle: true, format: 'esm', platform: 'node', write: false, loader: { '.glb': 'empty', '.webp': 'empty' }, logLevel: 'error' });
const { THREE, makeSwarm, swordAt, SWARM } = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].contents).toString('base64'));
const o = { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(), streak: 0 }, me = { x: 1, y: 0, z: 2, yaw: 0 };
const whole = (k) => { for (const v of [...o.p.toArray(), ...o.q.toArray(), ...o.s.toArray(), o.streak]) assert.ok(Number.isFinite(v), k); assert.ok(o.p.length() < 40, k); };
test('they step out one by one from right to left, hang before the hunter, fly and are gone', () => {
  for (const dt of [1 / 144, 1 / 60, 1 / 15]) {
    const s = makeSwarm(new THREE.Scene()), L = s.crown(9, () => me); s.update(dt); for (let t = dt; t < 0.82; t += dt) s.update(dt); assert.equal(s.mesh.count, 9);
    const X = L.map(([w]) => { swordAt(w, o); whole('crown'); assert.ok(o.p.z < me.z - 2.5 && o.p.y > 0.6, `${o.p.toArray()}`); return (o.p.x - me.x) / (me.z - o.p.z); }); for (let i = 1; i < 9; i++) assert.ok(X[i] < X[i - 1]);
    const to = { x: 4, y: 1, z: -9 }; L.forEach((_, i) => s.loose(L, i, to, 0.4)); const last = L.map(([w]) => { swordAt(w, o); return o.p.clone(); });
    for (let t = 0; t < 0.4; t += dt) { s.update(dt); L.forEach(([w], i) => { if (!w.on || !swordAt(w, o)) return; whole('loose'); assert.ok(o.p.distanceTo(last[i]) < 110 * dt + 0.05, `jump ${o.p.distanceTo(last[i]).toFixed(2)} at ${w.fl}`); last[i].copy(o.p); }); }
    s.land(L, 0, to); swordAt(L[0][0], o); const tip = new THREE.Vector3(0, 0, -L[0][0].s).applyQuaternion(o.q).add(o.p); assert.ok(tip.distanceTo(new THREE.Vector3(4, 1, -9)) < 0.9, 'the point is in it'); for (let t = 0; t < 1.2; t += dt) s.update(dt); assert.ok(!s.busy && s.mesh.count === 0 && s.smoke.count === 0);
  }
});
test('a crown that was forgotten cannot move the swords of the next one; the pool never grows', () => { const s = makeSwarm(new THREE.Scene()), A = s.crown(9, () => me); s.reset(); for (let i = 0; i < 9; i++) s.crown(17, () => me); s.update(0.9); s.loose(A, 0, me, 1); s.land(A, 0, me); assert.ok(s.slots.every((w) => w.fl < 0)); assert.equal(s.slots.length, SWARM); assert.ok(s.mesh.count <= SWARM); });
test('the great one falls point down and stands in the floor', () => { const s = makeSwarm(new THREE.Scene()); s.fall({ x: 0, y: 0, z: -5 }, 0.42); s.update(0.1); const w = s.slots.find((q) => q.on); swordAt(w, o); const h = o.p.y; for (let i = 0; i < 24; i++) s.update(1 / 60); swordAt(w, o); whole('fall'); assert.ok(o.p.y < h && o.p.y > 2); const tip = new THREE.Vector3(0, 0, -w.s).applyQuaternion(o.q).add(o.p); assert.ok(tip.y < 0 && tip.y > -2.2); for (let i = 0; i < 60; i++) s.update(1 / 30); assert.ok(!s.busy); });
test('its own clock serves the partner', () => { const s = makeSwarm(new THREE.Scene()); let n = 0; s.later(0.1, () => { n++; s.later(0.1, () => n++); }); for (let i = 0; i < 20; i++) s.update(1 / 60); assert.equal(n, 2); s.later(0.1, () => n++); s.reset(); s.update(1); assert.equal(n, 2); });
