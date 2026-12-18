// Pure stick math (unit-tested).
// Radial deadzone with smooth remap: magnitude in [dz,1] -> [0,1], direction preserved.
export function radialDeadzone(x, y, dz) {
  const m = Math.hypot(x, y);
  if (m <= dz) return [0, 0];
  const mm = Math.min(1, (m - dz) / (1 - dz));
  return [(x / m) * mm, (y / m) * mm];
}
// Power response curve on magnitude (fine aim near center, fast turns at the edge).
export function lookCurve(x, y, power) {
  const m = Math.hypot(x, y);
  if (m === 0) return [0, 0];
  const k = m ** power / m;
  return [x * k, y * k];
}
// Double-tap detector: returns true on the second press within windowMs.
export function makeDoubleTap(windowMs) {
  let lastDown = -Infinity;
  return (pressedNow, tMs) => {
    if (!pressedNow) return false;
    const hit = tMs - lastDown <= windowMs;
    lastDown = hit ? -Infinity : tMs;
    return hit;
  };
}
// Chord detector for A+B: decides within chordMs whether the presses form a chord.
// feed(aDown, bDown, tMs) -> { chord, a, b } edge events (each at most once per press).
export function makeChord(chordMs) {
  let aT = null, bT = null, aFired = false, bFired = false, chordFired = false;
  return (aDown, bDown, t) => {
    const out = { chord: false, a: false, b: false };
    if (aDown && aT === null) aT = t;
    if (bDown && bT === null) bT = t;
    if (!aDown) { if (aT !== null && !aFired && !chordFired) out.a = true; aT = null; aFired = false; }
    if (!bDown) { if (bT !== null && !bFired && !chordFired) out.b = true; bT = null; bFired = false; }
    if (!aDown && !bDown) chordFired = false;
    if (aT !== null && bT !== null && !chordFired && !aFired && !bFired && Math.abs(aT - bT) <= chordMs) { chordFired = true; out.chord = true; }
    if (aT !== null && !aFired && !chordFired && bT === null && t - aT > chordMs) { aFired = true; out.a = true; }
    if (bT !== null && !bFired && !chordFired && aT === null && t - bT > chordMs) { bFired = true; out.b = true; }
    return out;
  };
}
