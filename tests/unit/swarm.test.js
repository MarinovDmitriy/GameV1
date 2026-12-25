import test from 'node:test'; import assert from 'node:assert/strict'; import { build } from 'esbuild';
const r = await build({ stdin: { contents: "export * as THREE from 'three'; export { makeSwarm, swordAt, SWARM } from './src/combat/melee/swarm.js';", resolveDir: process.cwd() }, bundle: true, format: 'esm', platform: 'node', write: false, loader: { '.glb': 'empty' }, logLevel: 'error' });
const { THREE, makeSwarm, swordAt, SWARM } = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].contents).toString('base64'));
const o = { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3() }, near = { x: 1, y: 0, z: 2 };
const ORDERS = { fan: (s) => s.fan(0, 0, 0, 0, -1, 15), rain: (s) => s.rain(0, 0, 0, 0, -1, 11), wheel: (s) => s.wheel(() => near), graves: (s) => s.graves(0, 0, 0, 5) };
test('every order: whole numbers, near the place, over in time', () => { for (const k in ORDERS) for (const dt of [1 / 144, 1 / 60, 1 / 12]) { const s = makeSwarm(new THREE.Scene()); ORDERS[k](s); assert.ok(s.busy); let seen = 0; for (let t = 0; t < 2; t += dt) { s.update(dt); seen = Math.max(seen, s.mesh.count); for (const w of s.slots) if (w.on && w.t >= 0 && swordAt(w, w.t, o)) { for (const v of [...o.p.toArray(), ...o.q.toArray(), ...o.s.toArray()]) assert.ok(Number.isFinite(v)); assert.ok(o.p.length() < 20, k); } } assert.ok(seen >= 5, k); assert.ok(!s.busy && s.mesh.count === 0, k); } });
test('the fan goes where the hunter looks, the rain ends in the floor, the pool never grows', () => {
  const s = makeSwarm(new THREE.Scene()); s.fan(0, 0, 0, 0, -1, 15); s.update(0.3); for (const w of s.slots) if (w.on && w.t > 0.1) { swordAt(w, w.t, o); assert.ok(o.p.z < -2); }
  s.reset(); s.rain(0, 0, 0, 1, 0, 11); s.update(0.6); for (const w of s.slots) if (w.on) { swordAt(w, w.t, o); const tip = new THREE.Vector3(0, 0, -w.s).applyQuaternion(o.q).add(o.p); assert.ok(tip.y < -0.1 && tip.y > -0.9, `tip ${tip.y}`); assert.ok(o.p.y > 0.4); }
  for (let i = 0; i < 9; i++) for (const k in ORDERS) ORDERS[k](s); assert.equal(s.slots.length, SWARM); s.update(0.1); assert.ok(s.mesh.count <= SWARM);
});
