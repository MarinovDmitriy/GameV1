import test from 'node:test';
import assert from 'node:assert/strict';
import { makeHazards, mirrorHazard, plainHazard, tickHazards, addNova, addRing, addLine, addShock, addSweep, addProj, addPool, addCone, HAZARD_KINDS } from '../../src/enemies/hazards.js';

test('every kind of hazard survives the trip to the partner and lives out its life there', () => {
  const host = makeHazards(), guest = makeHazards(), kinds = new Set();
  host.onAdd = (kind, o) => { kinds.add(kind); mirrorHazard(guest, kind, JSON.parse(JSON.stringify(plainHazard(o))), () => ({ x: 0, y: 0, z: 0 })); };
  addNova(host, 0, 0, 0, 60, [[5, 5, 3], [-5, 2, 3]], 1, 50); addRing(host, 0, 0, 0, 3, 1, 5, { onBoom() {} }); addLine(host, 0, 0, 0, 5, 0, 5, 1, 1, 5); addShock(host, 0, 0, 0, 20, 10, 5);
  addSweep(host, { x: 0, y: 1, z: 0, yaw0: 0, yaw1: 2, len: 20, dur: 1, dmg: 5, org: 'eye:0', getOrigin: () => ({ x: 0, y: 1, z: 0 }) }); addProj(host, { x: 9, y: 1, z: 9, vx: 1, vy: 0, vz: 0, dmg: 5 }); addPool(host, 0, 0, 0, 2, 2, 5); addCone(host, 0, 0, 0, 0, 1, 5, 1, 5);
  assert.deepEqual([...kinds].sort(), [...HAZARD_KINDS].sort());
  for (const k of HAZARD_KINDS) for (const f in host[k][0]) if (typeof host[k][0][f] !== 'function') assert.equal(Array.isArray(guest[k][0][f]), Array.isArray(host[k][0][f]), `${k}.${f}`);
  const hits = { in: 0, out: 0 };
  for (const [who, x, z] of [['in', 5, 5], ['out', 30, 30]]) {
    const h = makeHazards(); mirrorHazard(h, 'novas', JSON.parse(JSON.stringify(plainHazard(host.novas[0]))));
    for (let i = 0; i < 90; i++) tickHazards(h, 1 / 60, { player: { x, y: 0, z, onGround: true, dash: { iframes: 0 } }, world: null, hurt: () => { hits[who]++; }, slow() {} });
  }
  assert.deepEqual(hits, { in: 0, out: 1 });   // the lit circle is safe for the partner too
});
