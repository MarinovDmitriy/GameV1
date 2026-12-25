// Instanced rendering of mobs: ONE InstancedMesh per type × variant (matte body + emissive accents in one draw).
// Animation runs in the vertex shader: every vertex carries a rigid part id (meshes.js rig), per-instance attributes carry
// walk phase / speed / windup "raise" / strike / hit flinch / spawn / death, and a per-archetype GLSL pose function
// rotates each part about its pivot (child → parent chain). CPU work per mob is a handful of scalars.
// Deaths spawn renderer-owned corpses (collapse + ember dissolve, ~1 s) so the 0.28 s sim death still reads.
import * as THREE from 'three';
import { MOB_MESH, NPARTS, buildMobGeometry } from './meshes.js';
import { MAX_MOBS } from './mobs.js';

const CORPSES = 160, CAP = MAX_MOBS + CORPSES, CORPSE_T = 1.1;
// sim timings (mobs.js AI table) needed to normalise poses
export const ANIM = {
  ghoul:      { windup: 0.38, speed: 6.5, sIn: 0.05, sHold: 0.12, sOut: 0.34, topple: 0.9, sink: 0.12 },
  acolyte:    { float: true, windup: 1.15, speed: 3.5, sIn: 0.05, sHold: 0.12, sOut: 0.5, topple: 0.35, sink: 0.25 },
  juggernaut: { windup: 0.85, speed: 2.6, sIn: 0.08, sHold: 0.26, sOut: 0.6, topple: 0.55, sink: 0.1 },
  warden:     { windup: 1.0, speed: 3.2, sIn: 0.09, sHold: 0.26, sOut: 0.6, topple: 0.45, sink: 0.1 },
  imp:        { windup: 0.28, speed: 7.6, sIn: 0.04, sHold: 0.1, sOut: 0.28, topple: 0.9, sink: 0.1 },
  bloater:    { windup: 0.95, speed: 2.3, sIn: 0.05, sHold: 0.1, sOut: 0.3, topple: 0.2, sink: 0.15 },
  wraith:     { windup: 0.6, speed: 5.4, sIn: 0.05, sHold: 0.5, sOut: 1.1, topple: 0.3, sink: 0.3, float: true },
  shieldbearer: { windup: 0.62, speed: 2.7, sIn: 0.06, sHold: 0.22, sOut: 0.48, topple: 0.5, sink: 0.1 },
  priest:     { windup: 0.85, speed: 2.8, sIn: 0.05, sHold: 0.15, sOut: 0.48, topple: 0.5, sink: 0.15 },
  flayed:     { windup: 0.42, speed: 4.4, sIn: 0.05, sHold: 0.14, sOut: 0.36, topple: 0.85, sink: 0.12 },
  champion:   { windup: 0.8, speed: 6.0, sIn: 0.07, sHold: 0.25, sOut: 0.53, topple: 0.8, sink: 0.1 },
};
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ------------------------------------------------------------------ per-archetype pose GLSL
// globals available: ph (walk phase, rad), w (speed weight 0..1.2), fl (hit flinch 0..1), sd (seed 0..1), rz (windup raise 0..1),
// st (strike 0..1), dk (death collapse 0..1), T (time), sn/cs = sin/cos(ph). side(p) = +1 for L parts, -1 for R; legPh(p).
// pose(p) returns euler xyz (applied X, then Y, then Z) + uniform scale in w. +X pitches upright parts forward / swings hanging limbs back.
const POSE = {
  ghoul: `
vec4 pose(int p) {
  vec3 e = vec3(0.0); float s = side(p);
  if (p == 0) e = vec3(0.0, 0.1 * sn * w, 0.07 * sn * w);
  else if (p == 1) e = vec3(0.12 * w + 0.32 * rz + 0.45 * st - 0.5 * fl + 0.04 * sin(T * 2.1 + sd * 6.0) + 0.45 * dk, -0.14 * sn * w, 0.0);
  else if (p == 2) e = vec3(-0.12 * w - 0.45 * rz - 0.25 * st + 0.4 * fl + 0.5 * dk, 0.3 * sin(T * 0.8 + sd * 9.0) * (1.0 - min(w, 1.0)) * (1.0 - rz), 0.15 * sin(T * 1.3 + sd * 4.0) * (1.0 - min(w, 1.0)) + 0.3 * dk);
  else if (p == 14) e = vec3(0.1 + 0.1 * sin(T * 3.0 + sd * 7.0) + 0.6 * rz + 0.3 * st + 0.5 * dk, 0.0, 0.0);
  else if (p == 3 || p == 5) { float q = legPh(p) + 3.14159;
    e = vec3(0.5 * sin(q) * w - 0.3 * w + 1.15 * rz - 1.55 * st + 0.35 * fl - 0.6 * dk, s * 0.25 * rz, s * (0.45 * rz - 0.3 * st + 0.45 * fl + 0.5 * dk)); }
  else if (p == 4 || p == 6) { float q = legPh(p) + 3.14159; e = vec3(-0.45 * max(0.0, cos(q)) * w - 0.95 * rz + 0.55 * st - 0.3 * fl, 0.0, 0.0); }
  else if (p == 7 || p == 9) { float q = legPh(p); e = vec3(-0.8 * sin(q) * w - 0.4 * rz - 0.3 * st - 0.9 * dk, 0.0, s * 0.08 * rz); }
  else if (p == 8 || p == 10) { float q = legPh(p); e = vec3(1.0 * max(0.0, cos(q - 0.5)) * w + 0.6 * rz + 0.35 * st + 1.2 * dk, 0.0, 0.0); }
  else if (p == 11) e = vec3(-0.3 * w - 0.25 * st + 0.06 * sin(T * 3.0 + sd * 5.0), 0.0, 0.1 * sn * w);
  return vec4(e, 1.0);
}
vec3 rootOff() { return vec3(0.0, 0.09 * w * (0.5 - 0.5 * cos(2.0 * ph)) - 0.05 * w - 0.2 * rz - 0.1 * st - 0.25 * dk, 0.3 * st); }`,
  acolyte: `
vec4 pose(int p) {
  vec3 e = vec3(0.0); float s = side(p); float sc = 1.0;
  if (p == 0) e = vec3(0.04 * sin(T * 1.3 + sd * 5.0), 0.0, 0.05 * sin(T * 1.7 + sd * 3.0));
  else if (p == 1) e = vec3(-0.22 * rz - 0.4 * st - 0.45 * fl + 0.03 * sin(T * 2.2 + sd * 6.0) + 0.7 * dk, 0.1 * sin(T * 1.1 + sd * 8.0) - 0.25 * rz, 0.0);
  else if (p == 2) e = vec3(-0.12 * rz + 0.25 * st + 0.35 * fl + 0.5 * dk, 0.2 * sin(T * 0.7 + sd * 9.0), 0.08 * sin(T * 0.9 + sd * 2.0));
  else if (p == 3) e = vec3(-0.75 * rz - 0.9 * st + 0.3 * fl + 0.05 * sin(T * 2.0 + sd), 0.0, 0.2 * rz + 0.4 * fl + 0.5 * dk);
  else if (p == 5) e = vec3(-1.25 * rz + 0.5 * st + 0.4 * fl + 0.04 * sin(T * 1.6 + sd * 3.0) + 0.4 * dk, 0.0, -0.3 * rz - 0.2 * fl - 0.4 * dk);
  else if (p == 6) e = vec3(0.35 * rz, 0.0, 0.0);
  else if (p == 12) { e = vec3(0.0, 0.25 * sin(T * 0.9 + sd * 4.0), T * (1.1 + 0.4 * sd) + sd * 20.0 + rz * rz * 9.0); sc = (1.0 + 0.55 * rz + 0.5 * st) * (1.0 - dk); }
  else if (p == 13) { e = vec3(0.0, T * 0.9 + sd * 10.0, 0.0); sc = 1.0 + 0.3 * rz; }
  return vec4(e, sc);
}
vec3 rootOff() { return vec3(0.0, 0.12 * sin(T * 2.2 + sd * 6.0) + 0.15 * rz - 0.05 * st - 0.3 * dk, -0.25 * st); }`,
  juggernaut: `
vec4 pose(int p) {
  vec3 e = vec3(0.0); float s = side(p);
  if (p == 0) e = vec3(0.0, 0.1 * sn * w, 0.06 * sn * w);
  else if (p == 1) e = vec3(0.06 * w - 0.38 * rz + 0.5 * st - 0.25 * fl + 0.025 * sin(T * 1.4 + sd * 6.0) + 0.35 * dk, 0.14 * sn * w, -0.07 * sn * w);
  else if (p == 2) e = vec3(0.25 * rz - 0.2 * st + 0.3 * fl + 0.4 * dk, 0.12 * sin(T * 0.6 + sd * 9.0) * (1.0 - rz), 0.0);
  else if (p == 3 || p == 5) { float q = legPh(p) + 3.14159;
    e = vec3(0.4 * sin(q) * w - 2.75 * rz - 0.85 * st + 0.3 * fl - 0.5 * dk, 0.0, s * (0.06 * w + 0.32 * rz - 0.1 * st + 0.35 * fl + 0.35 * dk)); }
  else if (p == 4 || p == 6) e = vec3(-0.15 * w - 0.45 * rz - 0.3 * st, 0.0, 0.0);
  else if (p == 7 || p == 9) { float q = legPh(p); e = vec3(-0.55 * sin(q) * w - 0.45 * st - 1.25 * dk, 0.0, 0.0); }
  else if (p == 8 || p == 10) { float q = legPh(p); e = vec3(0.85 * max(0.0, cos(q - 0.4)) * w + 0.75 * st + 1.6 * dk, 0.0, 0.0); }
  return vec4(e, 1.0);
}
vec3 rootOff() { float c = cos(2.0 * ph); return vec3(0.0, 0.11 * w * pow(0.5 + 0.5 * c, 2.0) - 0.05 * w + 0.1 * rz - 0.32 * st - 0.6 * dk, 0.15 * st); }`,
  imp: `
vec4 pose(int p) {
  vec3 e = vec3(0.0); float s = side(p);
  if (p == 0) e = vec3(0.0, 0.12 * sn * w, 0.08 * sn * w);
  else if (p == 1) e = vec3(0.25 * w + 0.35 * rz + 0.5 * st - 0.5 * fl + 0.5 * dk, -0.15 * sn * w, 0.0);
  else if (p == 2) e = vec3(-0.25 * w - 0.4 * rz - 0.2 * st + 0.4 * fl + 0.4 * dk, 0.35 * sin(T * 1.1 + sd * 9.0) * (1.0 - min(w, 1.0)), 0.25 * sin(T * 1.7 + sd * 4.0) * (1.0 - min(w, 1.0)));
  else if (p == 14) e = vec3(0.15 + 0.15 * sin(T * 4.0 + sd * 7.0) + 0.7 * rz + 0.3 * st, 0.0, 0.0);
  else if (p == 3 || p == 5) { float q = legPh(p) + 3.14159; e = vec3(0.7 * sin(q) * w - 0.3 * w + 1.2 * rz - 1.6 * st + 0.3 * fl - 0.5 * dk, 0.0, s * (0.4 * rz - 0.3 * st + 0.4 * fl + 0.5 * dk)); }
  else if (p == 4 || p == 6) { float q = legPh(p) + 3.14159; e = vec3(-0.4 * max(0.0, cos(q)) * w - 0.9 * rz + 0.5 * st, 0.0, 0.0); }
  else if (p == 7 || p == 9) { float q = legPh(p); e = vec3(-0.9 * sin(q) * w - 0.4 * rz - 0.3 * st - 0.9 * dk, 0.0, 0.0); }
  else if (p == 8 || p == 10) { float q = legPh(p); e = vec3(1.1 * max(0.0, cos(q - 0.5)) * w + 0.6 * rz + 0.3 * st + 1.2 * dk, 0.0, 0.0); }
  else if (p == 11) e = vec3(0.2 * sin(T * 5.0 + sd * 6.0) - 0.3 * w, 0.5 * sin(T * 3.3 + sd * 5.0), 0.0);
  else if (p == 13 || p == 15) { float fl8 = sin(T * 15.0 + sd * 6.0) * (0.25 + 0.55 * min(w, 1.0)); e = vec3(0.0, -s * 0.2 * dk, s * (0.35 * fl8 + 0.6 * rz - 0.8 * dk)); }
  return vec4(e, 1.0);
}
vec3 rootOff() { return vec3(0.0, 0.07 * w * (0.5 - 0.5 * cos(2.0 * ph)) - 0.03 * w - 0.1 * rz - 0.05 * st - 0.15 * dk, 0.2 * st); }`,
  bloater: `
vec4 pose(int p) {
  vec3 e = vec3(0.0); float s = side(p); float sc = 1.0;
  if (p == 0) e = vec3(0.0, 0.06 * sn * w, 0.09 * sn * w + 0.03 * sin(T * 1.3 + sd * 5.0));
  else if (p == 1) { e = vec3(0.05 * w - 0.15 * rz - 0.3 * fl + 0.3 * dk, 0.12 * sn * w, -0.1 * sn * w); sc = 1.0 + 0.04 * sin(T * 2.0 + sd * 6.0) + rz * (0.22 + 0.05 * sin(T * 32.0)) - 0.35 * dk; }
  else if (p == 2) e = vec3(0.1 * sin(T * 0.9 + sd) - 0.35 * rz + 0.3 * fl + 0.4 * dk, 0.2 * sin(T * 0.6 + sd * 9.0), 0.15 * sin(T * 0.8 + sd * 3.0));
  else if (p == 14) e = vec3(0.3 + 0.2 * sin(T * 2.0 + sd) + 0.5 * rz, 0.0, 0.0);
  else if (p == 3 || p == 5) { float q = legPh(p) + 3.14159; e = vec3(0.35 * sin(q) * w - 0.6 * rz + 0.3 * fl - 0.4 * dk, 0.0, s * (0.12 + 0.6 * rz + 0.3 * fl + 0.5 * dk)); }
  else if (p == 4 || p == 6) e = vec3(-0.2 * w - 0.5 * rz, 0.0, 0.0);
  else if (p == 7 || p == 9) { float q = legPh(p); e = vec3(-0.45 * sin(q) * w - 0.9 * dk, 0.0, 0.0); }
  else if (p == 8 || p == 10) { float q = legPh(p); e = vec3(0.55 * max(0.0, cos(q - 0.4)) * w + 1.2 * dk, 0.0, 0.0); }
  return vec4(e, sc);
}
vec3 rootOff() { return vec3(0.04 * rz * sin(T * 41.0), 0.06 * w * (0.5 + 0.5 * cos(2.0 * ph)) - 0.03 * w - 0.35 * dk, 0.04 * rz * sin(T * 37.0)); }`,
  wraith: `
vec4 pose(int p) {
  vec3 e = vec3(0.0); float s = side(p);
  if (p == 0) e = vec3(0.05 * sin(T * 1.1 + sd * 5.0) - 0.3 * rz + 0.75 * st + 0.4 * dk, 0.0, 0.06 * sin(T * 1.4 + sd * 3.0));
  else if (p == 1) e = vec3(-0.2 * rz + 0.2 * st - 0.4 * fl + 0.5 * dk, 0.1 * sin(T * 0.9 + sd * 8.0), 0.0);
  else if (p == 2) e = vec3(0.15 * sin(T * 0.7 + sd * 4.0) - 0.3 * rz + 0.1 * st + 0.3 * fl + 0.4 * dk, 0.25 * sin(T * 0.5 + sd * 9.0) * (1.0 - rz), 0.1 * sin(T * 0.8 + sd * 2.0));
  else if (p == 14) e = vec3(0.2 + 0.15 * sin(T * 3.0 + sd * 7.0) + 0.7 * rz + 0.5 * st, 0.0, 0.0);
  else if (p == 3 || p == 5) e = vec3(0.2 * sin(T * 1.6 + sd * 6.0 + s) - 1.7 * rz - 1.5 * st + 0.3 * fl - 0.4 * dk, 0.0, s * (0.15 + 0.8 * rz - 0.25 * st + 0.4 * fl + 0.6 * dk));
  else if (p == 4 || p == 6) e = vec3(-0.15 * sin(T * 1.9 + sd * 4.0 + s) - 0.7 * rz + 0.2 * st, 0.0, 0.0);
  else if (p == 11) e = vec3(-0.1 - 0.3 * st + 0.08 * sin(T * 2.1 + sd * 5.0), 0.0, 0.08 * sin(T * 1.7 + sd * 3.0));
  return vec4(e, 1.0);
}
vec3 rootOff() { return vec3(0.0, 0.08 * sin(T * 2.0 + sd * 6.0) + 0.25 * rz - 0.6 * dk, 0.0); }`,
  shieldbearer: `
vec4 pose(int p) {
  vec3 e = vec3(0.0); float s = side(p);
  if (p == 0) e = vec3(0.0, 0.08 * sn * w, 0.04 * sn * w);
  else if (p == 1) e = vec3(0.08 * w - 0.15 * rz + 0.3 * st - 0.2 * fl + 0.3 * dk, 0.08 * sn * w + 0.3 * rz - 0.35 * st, 0.0);
  else if (p == 2) e = vec3(0.1 * rz - 0.1 * st + 0.25 * fl + 0.4 * dk, 0.12 * sin(T * 0.6 + sd * 9.0) * (1.0 - rz), 0.0);
  else if (p == 3) { float q = legPh(p) + 3.14159; e = vec3(0.06 * sin(q) * w + 0.25 * rz - 0.55 * st + 0.15 * fl + 0.3 * dk, -0.25 * rz, 0.0); }
  else if (p == 4) e = vec3(-0.15 * st, 0.0, 0.0);
  else if (p == 5) { float q = legPh(p) + 3.14159; e = vec3(0.35 * sin(q) * w - 2.5 * rz - 0.9 * st + 0.3 * fl - 0.3 * dk, 0.0, -(0.1 * w + 0.2 * rz + 0.3 * fl + 0.4 * dk)); }
  else if (p == 6) e = vec3(-0.2 * w - 0.5 * rz + 0.5 * st, 0.0, 0.0);
  else if (p == 7 || p == 9) { float q = legPh(p); e = vec3(-0.5 * sin(q) * w - 0.3 * st - 1.2 * dk, 0.0, 0.0); }
  else if (p == 8 || p == 10) { float q = legPh(p); e = vec3(0.7 * max(0.0, cos(q - 0.4)) * w + 0.5 * st + 1.5 * dk, 0.0, 0.0); }
  return vec4(e, 1.0);
}
vec3 rootOff() { float c = cos(2.0 * ph); return vec3(0.0, 0.06 * w * pow(0.5 + 0.5 * c, 2.0) - 0.03 * w - 0.15 * st - 0.7 * dk, 0.2 * st); }`,
  priest: `
vec4 pose(int p) {
  vec3 e = vec3(0.0); float s = side(p);
  if (p == 0) e = vec3(0.04 * sin(T * 1.2 + sd * 5.0), 0.06 * sn * w, 0.05 * sn * w);
  else if (p == 1) e = vec3(0.06 * w - 0.3 * rz + 0.45 * st - 0.3 * fl + 0.5 * dk + 0.03 * sin(T * 1.9 + sd * 6.0), 0.08 * sn * w - 0.35 * rz + 0.4 * st, 0.0);
  else if (p == 2) e = vec3(0.1 * sin(T * 0.8 + sd * 4.0) - 0.2 * rz + 0.2 * st + 0.3 * fl + 0.4 * dk, 0.3 * sin(T * 0.5 + sd * 9.0) * (1.0 - rz), 0.12 * sin(T * 0.7 + sd * 2.0));
  else if (p == 3) { float q = legPh(p) + 3.14159; e = vec3(0.25 * sin(q) * w - 0.9 * rz - 0.3 * st + 0.3 * fl - 0.3 * dk, 0.0, 0.3 * rz + 0.4 * fl + 0.4 * dk); }
  else if (p == 4) e = vec3(-0.5 * rz, 0.0, 0.0);
  else if (p == 5) { float q = legPh(p) + 3.14159; e = vec3(0.25 * sin(q) * w - 2.6 * rz - 1.3 * st + 0.3 * fl - 0.3 * dk, 0.0, -(0.1 + 0.2 * rz + 0.3 * fl + 0.4 * dk)); }
  else if (p == 6) e = vec3(-0.3 * rz - 0.2 * st, 0.0, 0.0);
  else if (p == 12) { float sw = T * 2.6 + sd * 6.0, wh = T * 9.0; e = vec3(0.35 * sin(sw) * (1.0 - rz) + 0.25 * sn * w + 0.9 * rz * sin(wh) - 1.2 * st, 0.0, 0.25 * cos(sw) * (1.0 - rz) + 0.9 * rz * cos(wh)); }
  return vec4(e, 1.0);
}
vec3 rootOff() { return vec3(0.0, 0.04 * w * (0.5 - 0.5 * cos(2.0 * ph)) - 0.6 * dk, -0.1 * st); }`,
  champion: `
vec4 pose(int p) {
  vec3 e = vec3(0.0); float s = side(p);
  if (p == 0) e = vec3(0.0, 0.1 * sn * w, 0.06 * sn * w);
  else if (p == 1) e = vec3(0.15 * w + 0.1 * rz + 0.45 * st - 0.35 * fl + 0.4 * dk + 0.03 * sin(T * 1.8 + sd * 6.0), -0.12 * sn * w - 0.55 * rz + 0.8 * st, 0.0);
  else if (p == 2) e = vec3(-0.15 * w - 0.3 * rz - 0.1 * st + 0.35 * fl + 0.4 * dk, 0.4 * rz - 0.5 * st, 0.0);
  else if (p == 14) e = vec3(0.15 + 0.1 * sin(T * 3.0 + sd * 7.0) + 0.6 * rz + 0.3 * st, 0.0, 0.0);
  else if (p == 3) { float q = legPh(p) + 3.14159; e = vec3(0.5 * sin(q) * w - 0.2 * w + 0.4 * rz - 0.6 * st + 0.3 * fl - 0.4 * dk, 0.0, 0.3 * rz + 0.4 * fl + 0.4 * dk); }
  else if (p == 4) { float q = legPh(p) + 3.14159; e = vec3(-0.4 * max(0.0, cos(q)) * w - 0.4 * rz, 0.0, 0.0); }
  else if (p == 5) { float q = legPh(p) + 3.14159; e = vec3(0.4 * sin(q) * w - 0.1 * w - 2.5 * rz - 0.8 * st + 0.3 * fl - 0.3 * dk, 0.0, -0.35 * rz + 0.5 * st - 0.3 * fl - 0.4 * dk); }
  else if (p == 6) e = vec3(-0.3 * w - 0.6 * rz - 0.3 * st, 0.0, 0.0);
  else if (p == 7 || p == 9) { float q = legPh(p); e = vec3(-0.75 * sin(q) * w - 0.3 * rz - 0.35 * st - 0.9 * dk, 0.0, 0.0); }
  else if (p == 8 || p == 10) { float q = legPh(p); e = vec3(0.95 * max(0.0, cos(q - 0.5)) * w + 0.5 * rz + 0.4 * st + 1.3 * dk, 0.0, 0.0); }
  else if (p == 11) e = vec3(-0.25 * w, 0.0, 0.08 * sn * w);
  return vec4(e, 1.0);
}
vec3 rootOff() { return vec3(0.0, 0.1 * w * (0.5 - 0.5 * cos(2.0 * ph)) - 0.05 * w - 0.15 * rz - 0.15 * st - 0.4 * dk, 0.3 * st); }`,
  warden: `
vec4 pose(int p) {
  vec3 e = vec3(0.0); float s = side(p);
  if (p == 0) e = vec3(0.0, 0.08 * sn * w, 0.04 * sn * w);
  else if (p == 1) e = vec3(0.05 * w - 0.3 * rz + 0.45 * st - 0.25 * fl + 0.02 * sin(T * 1.3 + sd * 6.0) + 0.3 * dk, 0.1 * sn * w + 0.4 * rz - 0.35 * st, 0.0);
  else if (p == 2) e = vec3(0.15 * rz - 0.15 * st + 0.3 * fl + 0.4 * dk, 0.15 * sin(T * 0.5 + sd * 9.0) * (1.0 - rz) - 0.25 * rz, 0.0);
  else if (p == 3) { float q = legPh(p) + 3.14159; e = vec3(0.3 * sin(q) * w - 1.1 * rz - 0.7 * st + 0.3 * fl - 0.4 * dk, 0.0, 0.05 * w + 0.15 * rz + 0.3 * fl + 0.4 * dk); }
  else if (p == 4) e = vec3(-0.1 * w - 0.6 * rz - 0.3 * st, 0.0, 0.0);
  else if (p == 5) { float q = legPh(p) + 3.14159; e = vec3(0.25 * sin(q) * w - 2.4 * rz - 1.2 * st + 0.3 * fl - 0.3 * dk, 0.0, -(0.05 * w + 0.3 * fl + 0.4 * dk) + 0.2 * rz); }
  else if (p == 6) e = vec3(-0.1 * w - 0.3 * rz - 0.4 * st, 0.0, 0.0);
  else if (p == 12) e = vec3(2.1 * rz + 3.1 * st + 0.6 * dk, 0.0, 0.0);
  else if (p == 7 || p == 9) { float q = legPh(p); e = vec3(-0.5 * sin(q) * w - 0.4 * st - 1.2 * dk, 0.0, 0.0); }
  else if (p == 8 || p == 10) { float q = legPh(p); e = vec3(0.8 * max(0.0, cos(q - 0.4)) * w + 0.65 * st + 1.5 * dk, 0.0, 0.0); }
  else if (p == 11) e = vec3(-0.12 * w - 0.2 * rz + 0.1 * st + 0.04 * sin(T * 1.7 + sd * 5.0), 0.0, 0.05 * sn * w);
  else if (p == 13) return vec4(0.0, 0.0, T * 0.5 + sd * 6.0 + rz * rz * 4.0, 1.0 + 0.15 * rz - 0.6 * dk);
  return vec4(e, 1.0);
}
vec3 rootOff() { float c = cos(2.0 * ph); return vec3(0.0, 0.1 * w * pow(0.5 + 0.5 * c, 2.0) - 0.05 * w + 0.08 * rz - 0.3 * st - 0.9 * dk, 0.15 * st); }`,
};

const VERT_HEAD = (type) => `
uniform float uTime; uniform vec3 uPiv[${NPARTS}];
attribute vec4 aMat; attribute vec4 iA; attribute vec4 iB; attribute vec4 iC; attribute vec4 iRim; attribute vec3 iAcc;
varying vec3 vObj; varying vec4 vMatV; varying vec4 vRimC; varying vec3 vAcc; varying vec4 vFx; varying float vGlowK; varying vec3 vRimN;
uniform float uH;
const int PAR[${NPARTS}] = int[${NPARTS}](${MOB_MESH[type].rig.par.join(', ')});
float ph, w, fl, sd, rz, st, dk, T, sn, cs;
float side(int p) { return (p == 3 || p == 4 || p == 7 || p == 8 || p == 13) ? 1.0 : -1.0; }
float legPh(int p) { return (p == 3 || p == 4 || p == 7 || p == 8) ? ph : ph + 3.14159; }
mat3 rotE(vec3 e) {
  float cx = cos(e.x), sx = sin(e.x), cy = cos(e.y), sy = sin(e.y), cz = cos(e.z), sz = sin(e.z);
  return mat3(cz, sz, 0.0, -sz, cz, 0.0, 0.0, 0.0, 1.0) * mat3(cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy) * mat3(1.0, 0.0, 0.0, 0.0, cx, sx, 0.0, -sx, cx);
}
${POSE[type] ?? POSE.ghoul}
`;
const VERT_BODY = `
  ph = iA.x; w = iA.y; fl = iA.z; sd = iA.w; rz = iB.x; st = iB.y; dk = iB.z; T = uTime; sn = sin(ph); cs = cos(ph);
  rz = max(rz, iC.z * 0.7);   // spawn: claw / reach out of the ground
  vec3 transformed = vec3(position);
  vObj = transformed; vMatV = aMat; vRimC = iRim; vAcc = iAcc; vGlowK = color.r; vFx = vec4(fl, iC.z, iC.w, 0.0);
  float fx = aMat.z;
  if (fx > 0.0) {   // cloth: trail against motion + flutter
    transformed.z -= fx * (0.28 * iC.x + 0.18 * st - 0.1 * fl);
    transformed.x -= fx * 0.28 * iC.y;
    transformed.x += fx * 0.05 * sin(T * 4.1 + position.y * 5.0 + sd * 9.0);
    transformed.z += fx * 0.06 * sin(T * 3.3 + position.y * 4.0 + position.x * 3.0 + sd * 5.0);
  }
  int p = int(aMat.x + 0.5);
  for (int k = 0; k < 5; k++) {
    if (p < 0) break;
    vec4 e = pose(p);
    if (dot(e.xyz, e.xyz) > 1e-7 || e.w != 1.0) transformed = rotE(e.xyz) * ((transformed - uPiv[p]) * e.w) + uPiv[p];
    p = PAR[p];
  }
  transformed += rootOff();
  // soft "capsule" normal for the rim: lights the body silhouette, not every grazing facet
  vRimN = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * vec3(transformed.x, (transformed.y - uH * 0.55) * 0.45, transformed.z));
`;
const FRAG_HEAD = `
uniform float uH;
varying vec3 vObj; varying vec4 vMatV; varying vec4 vRimC; varying vec3 vAcc; varying vec4 vFx; varying float vGlowK; varying vec3 vRimN;
float h31(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vnoise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
`;
const FRAG_CLIP = `
  float nz = vnoise(vObj * 9.0), n2 = vnoise(vObj * 27.0 + 3.7);
  float burn = 0.0;
  if (vFx.z > 0.0) {   // death: ember dissolve, top-down bias
    float d = (nz * 0.65 + n2 * 0.35) - (vFx.z * 1.2 - 0.15 + (vObj.y / uH - 0.5) * 0.25 * vFx.z);
    if (d < 0.0) discard;
    burn = 1.0 - smoothstep(0.0, 0.09, d);
  }
  if (vFx.y > 0.0) {   // spawn: revealed bottom-up behind a glowing seam
    float d = (1.0 - vFx.y) * uH * 1.15 + (nz - 0.5) * 0.3 - vObj.y;
    if (d < 0.0) discard;
    burn = max(burn, 1.0 - smoothstep(0.0, 0.14, d));
  }
`;

export function makeMobRender(scene) {
  const uTime = { value: 0 };
  const mats = {};
  for (const type of Object.keys(MOB_MESH)) {
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.8, metalness: 0.0 });
    const piv = MOB_MESH[type].rig.piv.map((p) => new THREE.Vector3(...p));
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = uTime; sh.uniforms.uPiv = { value: piv }; sh.uniforms.uH = { value: MOB_MESH[type].height };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_HEAD(type))
        .replace('#include <begin_vertex>', VERT_BODY);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_HEAD)
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + FRAG_CLIP)
        // grime + crevice darkening + darker feet: cheap procedural detail on the flat albedo
        .replace('#include <color_fragment>', `#include <color_fragment>
  diffuseColor.rgb *= (0.7 + 0.5 * nz) * (0.92 + 0.16 * n2) * mix(0.55, 1.08, smoothstep(0.0, uH * 0.75, vObj.y));`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  roughnessFactor = clamp(vMatV.y + (n2 - 0.5) * 0.25, 0.08, 1.0);`)
        .replace('#include <opaque_fragment>', `
  vec3 Vd = normalize(vViewPosition);
  float rim = pow(1.0 - abs(dot(normal, Vd)), 3.0) * (0.25 + 0.75 * (1.0 - abs(dot(normalize(vRimN), Vd))));
  outgoingLight = outgoingLight * (1.0 - 0.3 * vFx.x) + vec3(0.42, 0.014, 0.02) * vFx.x * (0.16 + rim);   // a blow shows dark and red at the edges: a crowd hit at once must not blind
  outgoingLight += vRimC.rgb * rim * vRimC.a;
  outgoingLight += (vAcc * 0.6 + vec3(1.0, 0.45, 0.15)) * burn * 2.5;
#include <opaque_fragment>`)
        .replace('#include <tonemapping_fragment>', `#include <tonemapping_fragment>
  if (vMatV.w > 0.5) gl_FragColor.rgb = vAcc * vGlowK * (1.0 + 2.0 * burn) + vec3(0.42, 0.014, 0.02) * vFx.x * 0.4;`);
    };
    mat.customProgramCacheKey = () => 'mob-anim-' + type;
    mats[type] = mat;
  }

  const sets = {};
  for (const type of Object.keys(MOB_MESH)) {
    sets[type] = [];
    for (let v = 0; v < (MOB_MESH[type].variants ?? 1); v++) {
      const g = buildMobGeometry(type, v).geometry;
      const mk = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(CAP * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; };
      const at = { iA: mk(4), iB: mk(4), iC: mk(4), iRim: mk(4), iAcc: mk(3) };
      for (const k in at) g.setAttribute(k, at[k]);
      const im = new THREE.InstancedMesh(g, mats[type], CAP);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 3), 3);
      im.frustumCulled = false; im.count = 0; im.visible = false; scene.add(im);
      sets[type].push({ im, at, n: 0 });
    }
  }

  // per-slot animation memory (indexed by mob pool index)
  const phase = new Float32Array(MAX_MOBS).map((_, i) => (i * 2.399) % 6.283), wS = new Float32Array(MAX_MOBS);
  const phS = new Float32Array(MAX_MOBS), fwdS = new Float32Array(MAX_MOBS), latS = new Float32Array(MAX_MOBS), deadSeen = new Uint8Array(MAX_MOBS);
  const corpses = []; // { type, variant, x,y,z,yaw,scale,tint,accent,eliteColor, ph, w, rz, st, t, seed }

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  const c = new THREE.Color(), acc = new THREE.Color(), eliteC = new THREE.Color();
  const COOL = new THREE.Color(0x3a3358);
  let t = 0;

  function emit(set, x, y, z, yaw, pitch, roll, sc, tint, eliteCol, accHex, flare, a, b, cc, seed) {
    const i = set.n++, at = set.at;
    q.setFromEuler(e.set(pitch, yaw, roll, 'YXZ'));
    m4.compose(p.set(x, y, z), q, s.set(sc, sc, sc));
    set.im.setMatrixAt(i, m4);
    c.setScalar(tint);
    acc.set(accHex);
    if (eliteCol != null) { eliteC.set(eliteCol); c.lerp(eliteC, 0.3); }
    set.im.setColorAt(i, c);
    // rim: accent-tinted cool edge; elites get a strong pulsing rim in their affix colour (reads as an outline)
    if (eliteCol != null) at.iRim.setXYZW(i, eliteC.r, eliteC.g, eliteC.b, 1.3 + 0.4 * Math.sin(t * 6 + seed * 10));
    else at.iRim.setXYZW(i, COOL.r * 0.6 + acc.r * 0.4, COOL.g * 0.6 + acc.g * 0.4, COOL.b * 0.6 + acc.b * 0.4, 0.6);
    at.iAcc.setXYZ(i, acc.r * flare, acc.g * flare, acc.b * flare);
    at.iA.setXYZW(i, a[0], a[1], a[2], seed);
    at.iB.setXYZW(i, b[0], b[1], b[2], 0);
    at.iC.setXYZW(i, cc[0], cc[1], cc[2], cc[3]);
  }
  const A = [0, 0, 0], B = [0, 0, 0], C = [0, 0, 0, 0];

  return {
    _debug: { phase, corpses },
    update(dt, mobs, skip = null) {   // skip(type): drawn by skinnedMobs instead
      t += dt; uTime.value = t;
      for (const type in sets) for (const set of sets[type]) set.n = 0;
      for (const m of mobs.list) {
        if (!m.active || m.custom) continue;   // bosses have their own renderer
        if (skip && skip(m.type)) continue;
        const vs = sets[m.type]; if (!vs) continue;
        const set = vs[m.variant % vs.length], cfg = ANIM[m.type], i = m.i;
        const pal = MOB_MESH[m.type].accents, accHex = pal[m.accent % pal.length];
        const seed = ((i * 0.6180339) % 1);
        const fuse = m.state === 'dead' && m.type === 'bloater' && m.dieT > 0.06;   // killed bloater: swells on its fuse, then bursts
        if (m.state === 'dead' && !fuse) {
          if (!deadSeen[i]) {   // hand the body over to a corpse that outlives the sim slot
            deadSeen[i] = 1;
            if (corpses.length >= CORPSES) corpses.shift();
            corpses.push({ type: m.type, variant: m.variant, x: m.x, y: m.y, z: m.z, yaw: m.yaw, scale: m.scale, tint: m.tint, accHex,
              eliteColor: m.elite ? (m.eliteColor ?? 0xffffff) : null, ph: phase[i], w: wS[i], rz: 0, t: 0, seed });
          }
          continue;
        }
        if (!fuse) deadSeen[i] = 0;
        phS[i] += ((m.hidden ? 1 : 0) - phS[i]) * Math.min(1, dt * 7);
        if (m.hidden && m.type !== 'wraith') continue;
        // locomotion
        const spd = Math.hypot(m.vx, m.vz), sy = Math.sin(m.yaw), cy = Math.cos(m.yaw);
        const ws = m.state === 'spawn' ? 0 : Math.min(1.2, spd / cfg.speed);
        wS[i] += (ws - wS[i]) * Math.min(1, dt * 8);
        phase[i] = (phase[i] + dt * (cfg.float ? 2 : (spd / (MOB_MESH[m.type].stride * m.scale)) * 6.2832)) % 62.832;
        const fw = (m.vx * sy + m.vz * cy) / cfg.speed, lt = (m.vx * cy - m.vz * sy) / cfg.speed;
        fwdS[i] += (fw - fwdS[i]) * Math.min(1, dt * 5); latS[i] += (lt - latS[i]) * Math.min(1, dt * 5);
        // telegraphs: raise (windup pose) → strike (recover)
        let rz = 0, st = 0, flare = 1, spawnK = 0, y = m.y;
        if (m.state === 'windup') {
          const k = Math.min(1, m.t / cfg.windup); rz = 1 - (1 - Math.min(1, k * 1.5)) ** 2;
          rz += k > 0.66 ? Math.sin(t * 55 + i) * 0.04 : 0;   // tremble while holding the telegraph
          flare = 1.3 + 1.2 * k + Math.sin(t * 30) * 0.35 * k;
        } else if (m.state === 'recover') {
          rz = 1 - sstep(0, cfg.sIn, m.t); st = sstep(0, cfg.sIn, m.t) * (1 - sstep(cfg.sHold, cfg.sOut, m.t));
          flare = 1 + 1.2 * (1 - sstep(0, 0.3, m.t));
        } else if (fuse) {
          rz = 1; flare = 2.2 + Math.sin(t * 40) * 0.8;
        } else if (m.state === 'spawn') {
          spawnK = Math.min(1, Math.max(0, m.spawnT / 0.6)); y -= m.height * 0.5 * spawnK * spawnK; flare = 1.6;
        }
        flare += m.hitFlash * 0.6 + (m.blockT ?? 0) * 2.5;   // shieldbearer: sigil flares when the shield eats a hit
        // floaters bank into their strafe; everyone else leans via the pose shader
        const pitch = cfg.float ? 0.12 * fwdS[i] : 0, roll = cfg.float ? -0.14 * latS[i] : 0;
        A[0] = phase[i]; A[1] = wS[i]; A[2] = m.hitFlash; B[0] = rz; B[1] = st; B[2] = 0;
        C[0] = fwdS[i]; C[1] = latS[i]; C[2] = spawnK; C[3] = phS[i] * (0.55 + 0.08 * Math.sin(t * 9 + i));   // wraith phased out: ghostly dissolve
        emit(set, m.x, y, m.z, m.yaw, pitch, roll, m.scale, m.tint, m.elite ? (m.eliteColor ?? 0xffffff) : null, accHex, flare, A, B, C, seed);
      }
      // corpses: collapse (pose), topple + sink (matrix), ember dissolve (fragment)
      for (let k = corpses.length - 1; k >= 0; k--) {
        const o = corpses[k]; o.t += dt;
        if (o.t >= CORPSE_T) { corpses.splice(k, 1); continue; }
        const cfg = ANIM[o.type], vs = sets[o.type], set = vs[o.variant % vs.length];
        if (set.n >= CAP) continue;
        const col = sstep(0, 0.55, o.t), dis = Math.max(0, (o.t - 0.3) / (CORPSE_T - 0.3));
        const flare = o.t < 0.08 ? 2.4 : 2.4 * (1 - sstep(0.08, 0.5, o.t));
        A[0] = o.ph; A[1] = o.w * (1 - col); A[2] = Math.max(0, 1 - o.t * 8); B[0] = o.rz * (1 - col); B[1] = 0; B[2] = col;
        C[0] = 0; C[1] = 0; C[2] = 0; C[3] = Math.max(1e-4, dis);
        emit(set, o.x, o.y - cfg.sink * col * MOB_MESH[o.type].height * o.scale, o.z, o.yaw, cfg.topple * col * col, 0, o.scale, o.tint, o.eliteColor, o.accHex, flare, A, B, C, o.seed);
      }
      for (const type in sets) for (const set of sets[type]) {
        const im = set.im; im.count = set.n; im.visible = set.n > 0;
        if (!set.n) continue;
        im.instanceMatrix.clearUpdateRanges(); im.instanceMatrix.addUpdateRange(0, set.n * 16); im.instanceMatrix.needsUpdate = true;
        im.instanceColor.clearUpdateRanges(); im.instanceColor.addUpdateRange(0, set.n * 3); im.instanceColor.needsUpdate = true;
        for (const key in set.at) { const a = set.at[key]; a.clearUpdateRanges(); a.addUpdateRange(0, set.n * a.itemSize); a.needsUpdate = true; }
      }
    },
  };
}
