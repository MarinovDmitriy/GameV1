// A whirl moves the steel relative to the hand. Always close and reseat before another pose.
export function resetPairGrip(cur) {
  if (!cur?.hands || !cur.whirl) return;
  for (const wh of cur.whirl) if (wh) { wh.o.rotation.x=0; wh.o.position.copy(wh.p0); }
  for (const side of ['R','L']) { const u=cur.armSockets?.[side]?.userData; if(u){u.open=0;u.spin=false;} }
}
export function resetPairReload(cur) {
  if (!cur?.hands) return;
  for (const d of cur.drums ?? []) if (d?.userData.rl0) d.position.copy(d.userData.rl0);
  resetPairGrip(cur);
}
/** Hand a grip socket over from the part it was authored on to what carries the hand, as if every moving part lay at rest.
 *  The arms are loaded in the background and a socket is measured once and kept for good: measured while a pistol whirls round the finger
 *  or a pump is drawn back, the hand would hold the air there for the rest of the run (and its elbow came up before the eye).
 *  rest: [{ o, p0, q0? }], q0 left out = not turned. The parts are put back as they were. */
export function seatGrip(sock, to, rest) {
  const was = rest.map(({ o }) => [o.position.clone(), o.quaternion.clone()]);
  for (const { o, p0, q0 } of rest) { o.position.copy(p0); if (q0) o.quaternion.copy(q0); else o.quaternion.identity(); }
  sock.updateWorldMatrix(true, false); to.updateWorldMatrix(true, false); to.attach(sock);
  rest.forEach(({ o }, i) => { o.position.copy(was[i][0]); o.quaternion.copy(was[i][1]); o.updateWorldMatrix(false, true); });
  return sock;
}
