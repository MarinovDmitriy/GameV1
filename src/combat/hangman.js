// SAYONARA "After You", out in the world: when many petals are about to say goodbye at once, the third one comes, whose hood the two of them only borrow.
// He rises out of the dark behind the one who carries most, takes the rope in one hand and with the other shows the way, politely. The blade falls when his hand does (blockMarks.js). Then he looks at you, bows, and is not there.
// He stands behind the condemned and in the depth of the world, black on black: he never covers what can hurt you. One of him, made once, nothing per frame. Looks only.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SKIN } from './vmTime.js';
import { HANG, hangmanAt } from './actTimes.js';
import { rope, attire, loadHeadsman } from './vmHeadsman.js';
import { loadOvation, ovationReady, gloveGeometry } from './vmOvation.js';

const { sin, cos, PI, min, max, hypot, atan2 } = Math, HIGH = 3.3, HEAD = [0, 2.86, 0.10], HS = 7.4, ARM = 1.14, SHO = [0.50, 2.40, 0.02], ss = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const fill = (g, k, n, ...v) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * n).map((_, i) => v[i % n]), n));
/** kind: 0 cloth, 1 the hide of the hood, 2 glove, 3 rope, 4 eye; part: 0 body, 1 his right arm, -1 the left, 2 head */
const piece = (g, kind, part) => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); if (!g.attributes.normal) g.computeVertexNormals(); if (!g.attributes.color) fill(g, 'color', 3, 1, 0, 0.4); const c = g.attributes.color; if (c.itemSize !== 3 || !(c.array instanceof Float32Array)) { const C = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { C[i * 3] = c.getX(i); C[i * 3 + 1] = c.getY(i); C[i * 3 + 2] = c.getZ(i); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); } fill(g, 'aP', 2, kind, part); if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); return g; };
function sheet(nu, nv, f) { const P = [], C = [], I = [], o = [0, 0, 0, 1]; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { f(i / nu, j / nv, o); P.push(o[0], o[1], o[2]); C.push(o[3], 0, 0.4); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
/** A cloak that hangs from the shoulders in heavy folds: they are deep below and there are none over the bone. */
const pleat = (a, n) => { const w = a * n / (2 * PI) + 0.35 * sin(a * 3) + 0.2 * sin(a * 7 + 1), k = Math.abs((w - Math.floor(w)) * 2 - 1); return 1 - k ** 1.6; };      // round on the outside, a sharp dark line where two of them meet
const cloak = () => sheet(120, 30, (u, v, o) => { const a = u * 2 * PI, s = ss(0, 0.17, v), dn = max(0, (v - 0.17) / 0.83), waist = Math.exp(-(((v - 0.52) / 0.13) ** 2)), f = pleat(a, 15) * 0.7 + pleat(a + 0.8, 31) * 0.3, k = 1 + (0.02 + 0.22 * ss(0.5, 1, v) + 0.06 * dn) * (f - 0.5), rx = 0.17 + 0.37 * s ** 0.8 + 0.10 * dn * dn - 0.05 * waist, rz = 0.17 + 0.13 * s + 0.18 * dn * dn - 0.02 * waist; o[0] = cos(a) * rx * k; o[1] = 2.66 - 0.24 * s ** 1.6 - dn * (2.44 + 0.10 * sin(a * 5)); o[2] = -sin(a) * rz * k; o[3] = f * (0.55 + 0.45 * ss(0.05, 0.3, v)) * (1 - 0.35 * waist); });
/** What lies on his shoulders: a short hide mantle, torn along the edge. */
const mantle = () => sheet(96, 12, (u, v, o) => { const a = u * 2 * PI, s = ss(0, 0.45, v), dn = max(0, (v - 0.4) / 0.6), t = Math.abs(sin(a * 11 + 2 * sin(a * 5))) * 0.6 + Math.abs(sin(a * 23)) * 0.4, f = pleat(a + 0.3, 11), k = 1 + 0.10 * dn * (f - 0.4), rx = 0.20 + 0.56 * s ** 0.8 + 0.02 * dn, rz = 0.19 + 0.20 * s + 0.09 * dn; o[0] = cos(a) * rx * k; o[1] = 2.74 - 0.20 * s ** 1.5 - dn * (0.24 + 0.24 * t + 0.10 * Math.abs(cos(a))); o[2] = -sin(a) * rz * k + 0.02; o[3] = 0.25 + 0.75 * f; });
/** The cowl over the hood: a deep one, there is only dark in it and what looks out. */
const cowl = () => sheet(44, 18, (u, v, o) => { const a = (u - 0.5) * 4.5, c = cos(a), d = 1 - ss(0.30, 1, v) ** 1.5 * 0.96, low = ss(0.9, 2.25, Math.abs(a)), R = (0.335 + 0.10 * low + 0.012 * sin(a * 9 + v * 6)) * d, f = 0.5 + 0.5 * sin(a * 7 + v * 9 + 2 * sin(a * 3)); o[0] = sin(a) * R * (1 - 0.10 * (1 - low)); o[1] = c * R * 1.18 + 0.07 * Math.exp(-a * a * 5) * d - 0.05 * v; o[2] = 0.33 - 0.70 * v - 0.10 * low + 0.05 * Math.exp(-a * a * 4) * (1 - v); o[3] = 0.30 + 0.70 * f; });
const belt = () => rope((k, o) => { const a = k * 4 * PI; return o.set(cos(a) * 0.505, 1.46 + 0.035 * sin(a * 0.5) + 0.05 * k, -sin(a) * 0.375); }, 90, 0.026, 60), tassel = () => rope((k, o) => o.set(0.16 + 0.05 * sin(k * 5), 1.46 - 0.85 * k, 0.40 + 0.06 * k + 0.02 * sin(k * 9)), 26, 0.026, 60);
/** An arm, straight up from the shoulder; the sleeve is wide at the wrist and has slid down from it. */
const sleeve = () => sheet(28, 12, (u, v, o) => { const a = u * 2 * PI, f = sin(a * 5 + v * 5), r = (0.150 - 0.045 * ss(0, 0.6, v) + 0.075 * ss(0.62, 1, v)) * (1 + 0.09 * f); o[0] = cos(a) * r; o[1] = -0.10 + 1.02 * v; o[2] = -sin(a) * r - 0.05 * ss(0.6, 1, v); o[3] = 0.55 + 0.45 * f; });

export function makeHangman(scene, h) {
  let him = null, line = null, U = null, asked = false; const S = { t: -1, c: -1, gone: -1, m: null, gen: 0, x: 0, y: 0, z: 0, ax: 0, az: 1, s: 1, r: 0.5, free: -99, ry: 0, clock: 0 }, E = new THREE.Euler(), M4 = new THREE.Matrix4(), v = new THREE.Vector3();
  function build() {
    if (him) return true; if (!attire() || !ovationReady()) { if (!asked) { asked = true; Promise.all([loadHeadsman(), loadOvation()]).then(() => build()).catch(() => { asked = false; }); } return false; }
    const A = attire(), G = [piece(cloak(), 0, 0), piece(mantle(), 1, 0), piece(belt(), 3, 0), piece(tassel(), 3, 0)], g0 = gloveGeometry(); G.push(piece(A.hood.clone().scale(HS, HS, HS), 1, 2), piece(A.eyes.clone().scale(HS, HS, HS), 4, 2), piece(cowl(), 0, 2));
    for (const e of [1, -1]) { const g = g0.clone(); g.computeBoundingBox(); const b = g.boundingBox, k = 0.50 / (b.max.y - b.min.y); g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.scale(e * k, k, k); if (e < 0) { const I = g.index?.array; if (I) for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } } g.translate(0, 0.82, 0); G.push(piece(sleeve(), 0, e), piece(g, 2, e)); }
    U = { uT: SKIN.time, uHere: { value: 0 }, uR: { value: new THREE.Matrix3() }, uL: { value: new THREE.Matrix3() }, uN: { value: new THREE.Matrix3() }, uEye: { value: new THREE.Vector3(0, 0, 1) }, uFall: { value: 0 }, uTop: { value: 9 } };
    const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: `attribute vec2 aP; attribute vec3 color; varying vec3 vN, vE, vP, vC, vO; varying vec2 vK; uniform mat3 uR, uL, uN; uniform float uT, uFall;
      void main() { vec3 p = position, n = normal; vO = p; vC = color; vK = aP; if (aP.y > 1.5) { p = uN * p + vec3(${HEAD.join(',')}); n = uN * n; } else if (aP.y > 0.5) { p = uR * p + vec3(${SHO.join(',')}); n = uR * n; } else if (aP.y < -0.5) { p = uL * p + vec3(${[-SHO[0], SHO[1], SHO[2]].join(',').replace('--', '')}); n = uL * n; }
        else { float dn = clamp((2.3 - p.y) / 2.3, 0.0, 1.0); p.xz += dn * dn * vec2(0.07 * sin(uT * 1.7 + p.y * 2.1 + p.x * 3.0), 0.06 * sin(uT * 1.3 + p.y * 2.6)) - vec2(0.0, 0.05 * uFall * dn); }
        vP = p; vec4 w = modelMatrix * vec4(p, 1.0); vN = normalize(mat3(modelMatrix) * n); vE = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vN, vE, vP, vC, vO; varying vec2 vK; uniform float uT, uHere, uTop; uniform vec3 uEye; float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float h2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.0), f.x), f.y); }
      void main() { vec3 n = normalize(vN), e = normalize(vE); if (!gl_FrontFacing) n = -n; float fa = clamp(dot(n, e), 0.0, 1.0), rim = pow(1.0 - fa, 2.6), up = clamp(n.y * 0.5 + 0.5, 0.0, 1.0), side = clamp(dot(n, normalize(vec3(0.55, 0.45, 0.35))), 0.0, 1.0), wear = h2(vO.xy * 9.0) * 0.6 + h2(vO.zy * 23.0) * 0.4; vec3 c;
        if (vK.x < 0.5) { float w = 0.5 + 0.5 * sin(vO.y * 210.0) * sin(vO.x * 190.0 + vO.z * 170.0); c = vec3(0.0030, 0.0025, 0.0026) + vec3(0.050, 0.043, 0.047) * (rim * 0.55 + (0.10 + 0.55 * side) * vC.r * vC.r * vC.r) * (0.75 + 0.25 * w) * (0.35 + 0.9 * wear); }
        else if (vK.x < 1.5) { float st = h2(vO.xy * 4.0 + 7.0); c = vec3(0.022, 0.0125, 0.0075) * (0.30 + 1.1 * wear) * (0.10 + 0.90 * vC.r) * (0.6 + 0.6 * up); c = mix(c, vec3(0.010, 0.0012, 0.0010), smoothstep(0.55, 0.8, st) * 0.7); c += vec3(0.13, 0.098, 0.078) * (rim * 0.35 + pow(side, 3.0) * 0.45 * wear) * vC.r; if (vK.y > 1.5) c *= 0.16; }
        else if (vK.x < 2.5) c = vec3(0.014, 0.0095, 0.0080) * (0.3 + 0.7 * vC.r) + vec3(0.12, 0.100, 0.085) * (rim * 0.6 + pow(side, 2.0) * 0.45 * (0.5 + 0.5 * wear));
        else if (vK.x < 3.5) c = vec3(0.075, 0.052, 0.030) * (0.15 + 0.85 * vC.b) * (0.35 + 0.65 * up + rim * 0.4);
        else { float d = dot(n, uEye), i = smoothstep(0.80, 0.86, d), pu = smoothstep(0.945, 0.960, d); c = mix(vec3(0.30, 0.245, 0.200), vec3(0.055, 0.050, 0.048), i); c = mix(c, vec3(0.002), pu); c *= 0.20 * smoothstep(0.75, -0.25, n.y); c += 0.22 * pow(clamp(dot(reflect(-e, n), normalize(vec3(0.3, 0.8, 0.5))), 0.0, 1.0), 40.0); }
        float a = uHere * smoothstep(0.02, 0.85, vP.y + 0.30 * h2(vP.xz * 5.0 + uT * 0.2)) * (1.0 - smoothstep(uTop - 2.4, uTop, vP.y)); if (a <= h1(floor(gl_FragCoord.xy) + 0.5) * 0.98 + 0.01) discard; gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }` });
    him = new THREE.Mesh(mergeGeometries(G), mat); him.frustumCulled = false; him.visible = false; him.rotation.order = 'YXZ'; const lm = mat.clone(); lm.uniforms = { ...U, uTop: { value: 4.2 }, uFall: { value: 0 } };
    line = new THREE.Mesh(piece(rope((k, o) => o.set(0.03 * sin(k * 5), -0.35 + 4.6 * k, 0), 60, 0.028, 58), 3, 0), lm); line.frustumCulled = false; him.add(line); scene.add(him); h.prep?.(him); return true;
  }
  const over = () => { S.t = S.c = S.gone = -1; S.m = null; if (him) him.visible = false; };
  return { build, get dbg() { return { S, him }; }, reset() { over(); S.free = -99; },
    /** The hands have let go of the pistols: he comes for m. */
    rise(m, eye) {
      if (!m || S.t >= 0 || S.clock < S.free || !build()) return false; const dx = m.x - eye.x, dz = m.z - eye.z, d = hypot(dx, dz) || 1; S.t = 0; S.c = S.gone = -1; S.m = m; S.gen = m.gen; S.x = m.x; S.z = m.z; S.y = h.ground?.(m.x, m.z, m.y) ?? m.y; S.ax = dx / d; S.az = dz / d; S.s = min(10, max(5.2, (m.height ?? 1.8) * 2.7)) / HIGH; S.r = m.radius ?? 0.5; S.ry = 0; return true;
    },
    /** The goodbye is said. */ fall() { if (S.t >= 0 && S.c < 0 && S.gone < 0) S.c = 0; },
    /** It will not be said. */ leave() { if (S.t >= 0 && S.c < 0 && S.gone < 0) S.gone = 0; },
    update(dt, eye) {
      S.clock += dt; if (S.t < 0) return; S.t += dt; if (S.c >= 0) S.c += dt; if (S.gone >= 0) S.gone += dt; if (S.c < 0 && S.gone < 0 && S.t > HANG.stay) S.gone = 0; if (S.c > HANG.all || S.gone > 0.36) { S.free = S.clock + (S.c > 0 ? HANG.rest : 1); over(); return; }
      const m = S.m, A = hangmanAt(S.t, S.c, S.gone), T = S.clock; if (m && S.c < 0 && m.active && m.gen === S.gen && m.state !== 'dead') { S.x = m.x; S.z = m.z; } const back = S.r + 0.42 * S.s + 0.25, px = S.x + S.ax * back, pz = S.z + S.az * back;
      him.visible = true; him.position.set(px, S.y - 0.95 * S.s * (1 - A.rise) - 0.05 * S.s * A.fall, pz); him.rotation.set(0.05 + 0.05 * A.fall + 0.42 * A.bow, atan2(eye.x - px, eye.z - pz), 0.02 * sin(T * 1.1)); him.scale.setScalar(S.s); U.uHere.value = A.here * 1.02; U.uFall.value = A.fall;
      // his right hand is up with the rope in it and comes down with the blade; the left shows the way, palm open, and at the end lies on his breast
      const f = A.fall, r = A.lift; E.set(0.16 * r * (1 - f) + 2.55 * f + 2.2 * (1 - r), 0, -0.20 * r * (1 - f) + 0.12 * f - 0.25 * (1 - r), 'ZXY'); U.uR.value.setFromMatrix4(M4.makeRotationFromEuler(E)); v.set(0, ARM, 0.03).applyMatrix4(M4); if (f <= 0) S.ry = 0; else S.ry += dt * (3 + 26 * S.ry); line.position.set(SHO[0] + v.x, f > 0 ? line.position.y : SHO[1] + v.y, f > 0 ? line.position.z : SHO[2] + v.z); if (f > 0) { line.position.y += dt * (2 + 16 * S.c); line.position.x = SHO[0] - 0.2; } line.visible = r > 0.5 && S.c < 0.5;
      const o = A.offer, b = A.bow; E.set(2.75 - 1.05 * o - 0.85 * b, 0, 0.12 + 0.62 * o - 0.75 * b, 'ZXY'); U.uL.value.setFromMatrix4(M4.makeRotationFromEuler(E));
      const L = A.look; E.set(0.42 * (1 - L) - 0.10 * L + 0.18 * b, 0.10 * sin(T * 0.9) * (1 - L), 0.17 * L * (1 - b), 'YXZ'); U.uN.value.setFromMatrix4(M4.makeRotationFromEuler(E)); v.set(0, 0.10 * L - 0.35 * (1 - L), 1).applyMatrix4(M4).transformDirection(him.matrixWorld); U.uEye.value.copy(v);
    } };
}
