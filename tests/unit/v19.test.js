import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

test('FPS limit holds its average on any panel', async () => {
  const { makeLoop } = await import('../../src/core/loop.js');
  for (const [hz, cap, lo, hi] of [[60, 60, 59, 61], [90, 60, 58, 61], [120, 60, 59, 61], [144, 60, 58, 61], [120, 30, 29, 31], [144, 0, 143, 145]]) {
    let cb = null, n = 0; const raf = globalThis.requestAnimationFrame, now0 = performance.now.bind(performance);
    globalThis.requestAnimationFrame = (f) => { cb = f; }; performance.now = () => 0;
    try { const L = makeLoop({ update() {}, render() { n++; } }); L.cap = cap; L.start(); for (let i = 1; i <= hz * 4; i++) { const f = cb; f(i * 1000 / hz + (i % 3 - 1) * 0.4); } }
    finally { globalThis.requestAnimationFrame = raf; performance.now = now0; }
    assert.ok(n / 4 >= lo && n / 4 <= hi, `${hz} Hz, limit ${cap}: ${n / 4}`);
  }
});

test('cutting a map into cells loses no triangle and no instance', async () => {
  const { split, makeFarCull } = await import('../../src/world/lean.js');
  const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial(), count = (o) => (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1);
  const floor = new THREE.PlaneGeometry(120, 120, 60, 60).rotateX(-Math.PI / 2); g.add(new THREE.Mesh(floor, mat));
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 8, 6), mat, 600), m = new THREE.Matrix4(); for (let i = 0; i < 600; i++) im.setMatrixAt(i, m.makeTranslation(Math.cos(i) * (i % 55), 0, Math.sin(i) * (i % 55))); g.add(im);
  const before = g.children.reduce((s, o) => s + count(o), 0); split(g);
  assert.ok(g.children.length > 8); assert.equal(g.children.reduce((s, o) => s + count(o), 0), before);
  const wide = g.children.filter((o) => (o.isInstancedMesh ? o.boundingSphere : o.geometry.boundingSphere).radius > 45);
  assert.ok(wide.length <= 1, 'tight bounds, except one piece of edge scraps');
  makeFarCull(g)(55, 55); assert.ok(g.children.some((o) => !o.visible) && g.children.filter((o) => !o.isInstancedMesh).every((o) => o.visible), 'only far rubble is skipped');
});

test('every preset names every switch', async () => {
  const { PRESETS, ADVANCED } = await import('../../src/core/gfx.js');
  for (const [id, p] of Object.entries(PRESETS)) for (const [k, , vals] of ADVANCED) assert.ok(vals.includes(p[k]), `${id}.${k} = ${p[k]}`);
});
