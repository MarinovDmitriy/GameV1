// What the Cursed Eye (judge.js) does to your sight while a row is alive. One sheet between the world and the gun, like flightVeil.js; the middle of the screen is never touched, and it never blinds.
//   the clock    twelve eyes round the edge. The hunger opens them one after another, from the top, clockwise; every kill shuts them. When the last ones open the dark comes in with every beat of the heart: a few seconds are left.
//   the fits     the higher the row, the oftener something breaks in: a torn band of the picture, veins out of a corner, a lid that half shuts, the shadow of a wing, one great eye, a word (hud.whisper). Never the same one twice.
//   put away     with another weapon in the hand small eyes open in the dark of the edges, more and more of them (judged.away), and the fits come faster.
// calm (settings: Flight Distortion off): only the clock, and it does not shake.
import * as THREE from 'three';

const FRAG = `precision highp float; varying vec2 vP; uniform float uClk, uAsp, uHun, uOwn, uBeat, uAway, uPull, uWait; uniform vec4 uA, uB;
float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
// one eye. q: in its half widths, open 0..1, to: where it looks, px: a pixel in q
vec4 eye(vec2 q, float open, vec2 to, float px, float slit) {
  if (abs(q.x) > 1.5 || abs(q.y) > 1.3 || open <= 0.0) return vec4(0.0); float arc = max(0.0, 1.0 - q.x * q.x), up = 0.62 * open * pow(arc, 0.62) * (1.0 + 0.22 * q.x), lo = -0.44 * open * pow(arc, 0.85), d = max(q.y - up, lo - q.y), in_ = smoothstep(px, -px, d) * step(abs(q.x), 1.0);
  vec2 z = q - to * vec2(0.34, 0.15) - vec2(0.0, 0.07); float ri = length(z), ir = smoothstep(0.44, 0.39, ri), pu = smoothstep(px, -px, abs(z.x) - slit * max(0.0, 1.0 - z.y * z.y * 7.0)), fib = 0.42 + 0.58 * vn(vec2(atan(z.y, z.x) * 7.0, ri * 3.0)), vein = smoothstep(0.62, 0.80, vn(q * vec2(5.0, 11.0) + 3.0)) * smoothstep(0.3, 1.0, abs(q.x));
  vec3 ia = uOwn > 0.5 ? vec3(0.52, 0.080, 0.200) : vec3(0.26, 0.130, 0.42), ib = uOwn > 0.5 ? vec3(0.070, 0.008, 0.026) : vec3(0.030, 0.014, 0.060); vec3 col = mix(vec3(0.235, 0.175, 0.185), vec3(0.075, 0.020, 0.036), smoothstep(0.35, 1.0, abs(q.x))); col = mix(col, vec3(0.16, 0.012, 0.030), vein * 0.8); col = mix(col, mix(ia, ib, smoothstep(0.10, 0.43, ri)) * fib, ir) * (1.0 - pu * ir);
  col *= smoothstep(-0.02, 0.26, up - q.y) * 0.88 + 0.12; col += vec3(0.26, 0.23, 0.29) * smoothstep(0.075, 0.035, length(z - vec2(-0.13, 0.15))) * in_; float lid = exp(-max(d, 0.0) * 7.0) * step(abs(q.x), 1.4) * min(1.0, open * 3.0), rim = smoothstep(0.10, 0.02, abs(d)) * step(0.0, d);
  float lash = 0.0; if (q.y > up) { float w = q.x * 6.5 + (q.y - up) * q.x * 4.0, L = 0.34 * open * (0.6 + 0.4 * h1(vec2(floor(w), 3.0))); lash = smoothstep(0.22 * (1.0 - (q.y - up) / max(L, 1e-3)), 0.0, abs(fract(w) - 0.5)) * step(q.y - up, L) * step(abs(q.x), 0.95); }
  return vec4(mix(mix(vec3(0.010, 0.005, 0.010), vec3(0.10, 0.030, 0.045), rim * 0.6), col, in_) * (1.0 - lash), max(max(in_, 0.80 * lid), lash));
}
vec3 C; float A; void over(vec3 c, float a) { C = mix(C, c, a); A = 1.0 - (1.0 - A) * (1.0 - a); }
// something breaks in. e: which, how far 0..1, seed, how strong
void fit(vec4 e, vec2 p, float r) {
  if (e.w <= 0.0) return; float t = e.y, k = sin(3.14159 * clamp(t, 0.0, 1.0)), s = e.z, keep = smoothstep(0.26, 0.50, r);
  if (e.x < 1.5) {          // a band of the picture is torn: lines of old tape run over it
    for (int i = 0; i < 3; i++) { float f = float(i), y0 = fract(s * 3.7 + f * 0.37 + t * (0.35 + 0.2 * f)) * 2.2 - 1.1, h = 0.030 + 0.05 * h1(vec2(s, f)), d = abs(vP.y - y0 - 0.012 * vn(vec2(vP.x * 5.0, uClk * 9.0 + f))); float in_ = smoothstep(h, h * 0.55, d), row = floor(vP.y * 150.0), g = h1(vec2(row, floor(uClk * 22.0))), run = vn(vec2(vP.x * (6.0 + 30.0 * g) + g * 90.0, row + floor(uClk * 22.0) * 3.0)); over(mix(vec3(0.012, 0.006, 0.012), uOwn > 0.5 ? vec3(0.24, 0.060, 0.115) : vec3(0.15, 0.11, 0.23), smoothstep(0.58, 0.85, run)), in_ * k * e.w * (0.35 + 0.5 * step(0.35, run)) * mix(0.20, 1.0, keep)); }
  } else if (e.x < 2.5) {   // veins grow out of a corner
    vec2 c = vec2(s < 0.5 ? -1.0 : 1.0, fract(s * 2.0) < 0.5 ? -1.0 : 1.0) * vec2(min(uAsp, 1.62), 1.0), d = p - c; float L = length(d), a = atan(d.y, d.x), w = 0.0; for (int i = 0; i < 3; i++) { float f = float(i + 1), v = vn(vec2(a * 5.0 * f + s * 9.0, L * 2.6 * f)) + 0.35 * vn(vec2(a * 17.0 * f, L * 9.0)); w = max(w, smoothstep(0.055 * (1.1 - L * 0.55), 0.0, abs(v - 0.66)) / f); } float reach = smoothstep(1.25 * k, 1.25 * k - 0.35, L); over(uOwn > 0.5 ? vec3(0.115, 0.010, 0.034) : vec3(0.060, 0.028, 0.100), reach * e.w * keep * (0.34 + 0.60 * w)); over(vec3(0.33, 0.045, 0.100), reach * w * w * e.w * keep * 0.45 * (0.5 + 0.5 * uBeat));
  } else if (e.x < 3.5) {   // a lid that is not yours half shuts
    float y = abs(vP.y + 0.10 * vP.x * vP.x * (vP.y > 0.0 ? 1.0 : -1.0)) - (1.06 - 0.34 * k * e.w), in_ = smoothstep(-0.02, 0.05, y); over(mix(vec3(0.050, 0.016, 0.024), vec3(0.012, 0.005, 0.009), vn(vec2(vP.x * 4.0, y * 26.0))), in_ * 0.94); float w = vP.x * 26.0, l = step(y, 0.02) * smoothstep(0.16, 0.05, abs(fract(w) - 0.5) + 1.2 * max(0.0, -y)) * smoothstep(-0.16 * (0.5 + 0.5 * h1(vec2(floor(w), s))), 0.0, y); over(vec3(0.006, 0.003, 0.006), l * 0.9 * k);
  } else if (e.x < 4.5) {   // the shadow of a wing goes by
    vec2 q = rot(s * 6.283) * p; q.x += 2.3 - 4.6 * t; float len = q.x + 0.55 * abs(q.y), f = q.y * 11.0 + q.x * 2.4, fe = abs(fract(f) - 0.5), edge = 0.55 + 0.30 * h1(vec2(floor(f), s)) - fe * 0.5, in_ = smoothstep(edge, edge - 0.10, abs(len)); over(mix(vec3(0.010, 0.004, 0.009), uOwn > 0.5 ? vec3(0.120, 0.022, 0.054) : vec3(0.060, 0.036, 0.100), smoothstep(0.10, 0.45, fe)), in_ * e.w * 0.86 * mix(0.10, 1.0, keep));
  } else {                  // one great eye at the side of you
    float sd = s < 0.5 ? -1.0 : 1.0; vec2 c = vec2(sd * (min(uAsp, 1.62) * 0.80), (fract(s * 2.0) - 0.5) * 0.8), q = rot(sd * 0.22) * (p - c) / 0.40; float tw = 0.02 * sin(uClk * 37.0); vec4 o = eye(q, smoothstep(0.0, 0.16, t) * smoothstep(1.0, 0.90, t) * (1.0 - smoothstep(0.03, 0.0, abs(t - 0.62))), vec2(-sd * 0.8 + tw, -c.y), 0.012, mix(0.16, 0.03, smoothstep(0.2, 0.4, t))); over(o.rgb, o.a * e.w * keep);
  }
}
void main() {
  vec2 p = vec2(vP.x * uAsp, vP.y) / max(1.0, uAsp / 1.62); float r = length(p * vec2(0.86, 1.0)); if (r < 0.20) discard; C = vec3(0.0); A = 0.0; float n = vn(p * 5.0 + uClk * vec2(0.13, -0.21));
  float late = smoothstep(0.55, 1.0, uHun) * (1.0 - uWait), hold = max(late * (0.55 + 0.45 * uBeat), 0.55 * uPull); over(mix(vec3(0.008, 0.004, 0.008), vec3(0.085, 0.006, 0.020), n * (0.4 + 0.6 * uBeat)), smoothstep(1.06 - 0.50 * hold, 1.42 - 0.42 * hold, r + 0.24 * (n - 0.5)) * min(1.0, 0.30 * step(0.001, uHun) + hold + 0.35 * uAway) * 0.95);
  if (uAway > 0.0) { float s = 4.4; vec2 g = p * s + 2.1, id = floor(g), q = fract(g) - 0.5; float a = h1(id), b = h1(id * 1.7 + 3.1), c = h1(id * 2.3 + 9.7); vec2 at = (id + 0.5 - 2.1) / s; float R = length(at * vec2(0.86, 1.0)), bl = fract(uClk * (0.11 + 0.10 * c) + a * 7.0), op = smoothstep(a * 0.85, a * 0.85 + 0.12, uAway) * smoothstep(1.02 - 0.44 * uAway, 1.12 - 0.44 * uAway, R) * step(b, 0.70) * (1.0 - smoothstep(0.05, 0.0, abs(bl - 0.5))); q = rot((a - 0.5) * 1.6) * (q + (vec2(b, c) - 0.5) * 0.16) / (0.22 + 0.12 * c); vec4 o = eye(q, op, rot((a - 0.5) * 1.6) * normalize(-at), 0.035, 0.07); over(o.rgb * 0.8, o.a * 0.95); }
  fit(uA, p, r); fit(uB, p, r);
  if (uHun > 0.0) {         // the clock
    float an = atan(vP.x, vP.y), id = mod(floor(an / 6.28318 * 12.0 + 0.5), 12.0), w = id / 12.0 * 6.28318; vec2 c = vec2(sin(w), cos(w)) * vec2(0.895, 0.86), q = (vP - c) * vec2(uAsp, 1.0) / max(1.0, uAsp / 1.62); float dn = (id + 0.5) / 12.0 * 0.94, op = smoothstep(dn - 0.045, dn + 0.012, uHun), a = -c.x * 0.45 * sign(c.y + 0.001); q = rot(a) * q / (0.125 + 0.030 * late * uBeat);
    if (op > 0.0) { float bl = fract(uClk * 0.13 + h1(vec2(id, 2.0)) * 7.0); op *= 1.0 - 0.95 * smoothstep(0.018, 0.0, abs(bl - 0.5)) * (1.0 - late); vec4 o = eye(q, op * (0.86 + 0.25 * late), rot(a) * normalize(-c) * (0.9 + 0.1 * sin(uClk * 31.0 + id)), 0.030, mix(0.15, 0.035, late)); over(o.rgb * (uWait > 0.5 ? 0.45 : 1.0), o.a * (uWait > 0.5 ? 0.55 : 0.97)); }
  }
  A *= smoothstep(0.20, 0.30, r); if (A < 0.004) discard; gl_FragColor = vec4(C, A);
}`;
export const WORDS = { held: ['LET GO', 'GIVE IT BACK', 'YOUR HAND IS TIRED', 'LOOK AT ME', 'IT IS NOT YOURS', 'OPEN YOUR HAND', 'WHO HOLDS WHOM', 'MORE', 'I FEEL YOUR PULSE'], away: ['PICK ME UP', 'I SEE YOUR BACK', 'YOU LEFT ME OPEN', 'IT IS STILL IN YOUR HAND', 'WHO ARE YOU SHOOTING FOR', 'I AM BEHIND YOU', 'TURN ROUND', 'HE CANNOT HELP YOU'], late: ['NOW', 'STARVING', 'YOU, THEN', 'NO TIME'] };

export function makeEyeNoise(scene, say = () => {}) {
  const v4 = () => ({ value: new THREE.Vector4() }), f = () => ({ value: 0 }), U = { uClk: f(), uAsp: f(), uHun: f(), uOwn: f(), uBeat: f(), uAway: f(), uPull: f(), uWait: f(), uA: v4(), uB: v4() };
  const mat = new THREE.ShaderMaterial({ name: 'eyenoise', uniforms: U, vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: FRAG, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const mesh = new THREE.Mesh(g, mat); mesh.name = 'eyenoise'; mesh.frustumCulled = false; mesh.renderOrder = -999; mesh.visible = false; scene.add(mesh);
  const S = { next: 5, last: 0, slot: 0, ph: 0, len: [1, 1] }, E = [U.uA.value, U.uB.value], rnd = Math.random;
  const start = (kind, k) => { const e = E[S.slot], i = S.slot; S.slot = 1 - S.slot; e.set(kind, 0, rnd(), k); S.len[i] = [0, 0.55, 2.6, 0.75, 0.95, 1.5][kind] * (0.8 + 0.5 * rnd()); };
  return {
    mesh, U, start,
    /** J: judged, or null while there is no row; own: the skin with the eye; calm: only the clock. */
    update(dt, J, own, calm, asp) {
      const on = !!J && J.stage > 0; if (!on && !(U.uHun.value > 0.004)) { mesh.visible = false; U.uHun.value = 0; U.uAway.value = 0; E[0].w = E[1].w = 0; S.next = 5; return; }
      const hun = on ? J.hunger : 0, away = on && !calm ? J.away : 0, damp = (u, to, k) => { u.value += (to - u.value) * (1 - Math.exp(-k * dt)); }; U.uClk.value += dt; U.uAsp.value = asp; U.uOwn.value = own ? 1 : 0; damp(U.uHun, hun, hun < U.uHun.value ? 9 : 14); if (hun === 0 && U.uHun.value < 0.006) U.uHun.value = 0; damp(U.uAway, away, 3); if (away === 0 && U.uAway.value < 0.01) U.uAway.value = 0; damp(U.uPull, on && J.pull > 0 ? 1 : 0, 8); U.uWait.value = on && J.waits ? 1 : 0;
      S.ph = (S.ph + dt * (1 + 1.6 * hun * hun)) % 1; U.uBeat.value = calm ? 0.5 : Math.exp(-5 * S.ph) + 0.55 * Math.exp(-7 * Math.max(0, S.ph - 0.22)) * (S.ph > 0.22 ? 1 : 0);
      for (let i = 0; i < 2; i++) { const e = E[i]; if (e.w > 0 && (e.y += dt / S.len[i]) >= 1) e.w = 0; }
      if (on && !calm && (S.next -= dt) <= 0) {
        const st = J.stage / 5, k = Math.min(1, 0.45 + 0.5 * st + 0.2 * away); S.next = (9.5 - 6.4 * st) / (1 + 1.7 * away) * (0.55 + 0.9 * rnd()); let kind = 1 + Math.floor(rnd() * 6); if (kind === S.last) kind = 1 + kind % 6; if (J.stage < 2 && (kind === 3 || kind === 5)) kind = kind === 3 ? 1 : 2; S.last = kind;
        if (kind === 6) { const W = J.left > 0 && J.left < 6 ? WORDS.late : away > 0.15 ? WORDS.away : WORDS.held; say(W[Math.floor(rnd() * W.length)], own); if (st > 0.5) start(1, k); } else { start(kind, k); if (away > 0.6 && rnd() < 0.5) say(WORDS.away[Math.floor(rnd() * WORDS.away.length)], own); }
      }
      mesh.visible = U.uHun.value > 0 || U.uAway.value > 0 || U.uPull.value > 0.01 || E[0].w > 0 || E[1].w > 0;
    },
    reset() { mesh.visible = false; U.uHun.value = U.uAway.value = U.uPull.value = 0; E[0].w = E[1].w = 0; S.next = 5; },
  };
}
