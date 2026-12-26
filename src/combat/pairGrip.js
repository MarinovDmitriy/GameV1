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
