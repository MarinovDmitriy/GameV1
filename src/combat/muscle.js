// How living things move: they gather speed and they lose it, whatever they are told and however often. Critically damped, exact for any frame time.
import * as THREE from 'three';
const _d = new THREE.Vector3(), _n = new THREE.Vector3(), _q = new THREE.Quaternion();
/** p goes to `to`, v is its speed (kept by the caller), w how strong the muscle is. */
export function pull(p, to, v, w, dt) {
  const e = Math.exp(-w * dt); _d.subVectors(p, to); _n.copy(v).addScaledVector(_d, w).multiplyScalar(dt); v.addScaledVector(_n, -w).multiplyScalar(e); p.copy(to).add(_d.add(_n).multiplyScalar(e)); return p;
}
/** The same for a turn; v is a rotation vector per second. */
export function turn(q, to, v, w, dt) {
  _q.copy(to).invert().premultiply(q); if (_q.w < 0) _q.set(-_q.x, -_q.y, -_q.z, -_q.w);   // what is still to go, the short way
  const s = Math.hypot(_q.x, _q.y, _q.z), a = 2 * Math.atan2(s, _q.w); _d.set(_q.x, _q.y, _q.z).multiplyScalar(s > 1e-7 ? a / s : 2);
  const e = Math.exp(-w * dt); _n.copy(v).addScaledVector(_d, w).multiplyScalar(dt); v.addScaledVector(_n, -w).multiplyScalar(e); _d.add(_n).multiplyScalar(e);
  const b = _d.length(); if (b < 1e-7) q.copy(to); else q.copy(to).premultiply(_q.setFromAxisAngle(_d.divideScalar(b), b)); return q.normalize();
}
