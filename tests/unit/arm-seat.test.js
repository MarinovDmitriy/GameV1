// The left forearm of SAYONARA across half the screen: the arms (loaded in the background) were bound while the pistols whirled round the finger,
// the grip was measured on steel hanging upside down and kept like that for the whole run.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { seatGrip } from '../../src/combat/pairGrip.js';
const pose = (o) => [...o.position.toArray(), ...o.quaternion.toArray()], near = (a, b, m) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-6, `${m}: ${a} / ${b}`));
/** a hand with its pistol, as in the game: scaled steel under a turned hand; `spin` = how far round the finger it is when the arms arrive */
function pistol(spin, lift = 0) {
  const top = new THREE.Group(), hand = new THREE.Group(), steel = new THREE.Group(), sock = new THREE.Object3D(); top.add(hand); hand.add(steel); steel.add(sock);
  top.rotation.set(0.1, 0.2, 0); hand.position.set(-0.225, -0.165 + lift, -0.7); hand.rotation.set(0.05 + lift, 0.2, -0.06); steel.scale.setScalar(1.6); steel.position.set(0.01, 0.02, 0.03);
  sock.position.set(-0.05, -0.0244, 0.1619); sock.quaternion.setFromEuler(new THREE.Euler(0.2, -0.1, 1.4));
  const rest = { o: steel, p0: steel.position.clone() }, c = new THREE.Vector3(0, -0.03, 0.05), y = rest.p0.y - c.y, z = rest.p0.z - c.z;
  steel.rotation.x = spin; steel.position.set(rest.p0.x + 0.045, c.y + y * Math.cos(spin) - z * Math.sin(spin), c.z + y * Math.sin(spin) + z * Math.cos(spin)); if (!spin) steel.position.copy(rest.p0);
  return { hand, steel, sock, rest };
}
test('a grip is the same whenever the arms arrive, and the whirl is not disturbed', () => {
  const calm = pistol(0); seatGrip(calm.sock, calm.hand, [calm.rest]); assert.equal(calm.sock.parent, calm.hand);
  for (let k = 0; k <= 16; k++) for (const lift of [0, 0.07]) {
    const p = pistol(-Math.PI * 2 * k / 16, lift), was = pose(p.steel); seatGrip(p.sock, p.hand, [p.rest]);
    near(pose(p.sock), pose(calm.sock), `spin ${k}/16`); near(pose(p.steel), was, 'steel');
  }
});
test('a hand on a pump: measured at rest although the pump is drawn back', () => {
  const make = (back) => { const gun = new THREE.Group(), pump = new THREE.Group(), sock = new THREE.Object3D(); gun.scale.setScalar(1.45); gun.add(pump); gun.add(sock); pump.position.set(0, 0.01, -0.1); sock.position.set(-0.06, 0, -0.12); const rest = { o: pump, p0: pump.position.clone(), q0: pump.quaternion.clone() }; pump.position.z += back; seatGrip(sock, pump, [rest]); assert.ok(Math.abs(pump.position.z - (-0.1 + back)) < 1e-9); return pose(sock); };
  near(make(0.062), make(0), 'pump');
});
