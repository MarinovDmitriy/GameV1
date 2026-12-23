// What a boss looks like while it fights: a flare when it begins an attack, blood streaming into it as it turns, and in its second phase
// a scarlet aura (flames behind and before the body, a thorned seal on the floor, embers). Two draw calls for any number of bosses.
// Reads only boss.phase / boss.move, so the co-op client sees the same.
import * as THREE from 'three';
import { noiseTexture } from '../combat/impacts.js';
import { PHASE2 } from './bossAI.js';
import { NEW_TINT } from './newBosses.js';

const N = 40, NOISE = 'uniform sampler2D uN; uniform float uT; float fb(vec2 p){ return texture2D(uN, p * 0.125).r; } float ns(vec2 p){ return texture2D(uN, p * 0.125).g; }';
const FLAME_VS = `attribute vec4 aP; varying vec2 vU; varying vec4 vP;
void main(){ vU = uv; vP = aP; vec4 c = viewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec2 s = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));
  vec3 up = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz; c.xyz += up * position.y * s.y; c.x += position.x * s.x; c.xyz += normalize(c.xyz) * aP.z; gl_Position = projectionMatrix * c; }`;
// aP = (strength, seed, push away from the eye, front layer)
const FLAME_FS = `varying vec2 vU; varying vec4 vP; ${NOISE}
void main(){ float x = abs(vU.x * 2.0 - 1.0), y = vU.y; vec2 q = vec2(vU.x * 5.0 + vP.y * 7.0, y * 4.0 - uT * 2.3);
  float n = fb(q + vec2(fb(q * 0.6 + 3.0) * 1.6, 0.0)), t = ns(vec2(vU.x * 15.0 + vP.y * 3.0, y * 5.0 - uT * 4.2));
  float w = mix(0.95, 0.22, y * y), body = smoothstep(w, w * 0.35, x + (n - 0.5) * 0.75) * smoothstep(0.0, 0.1, y);
  float a = body * smoothstep(y * 0.95 - 0.18, y * 0.95 + 0.16, n * 0.75 + t * 0.4); a *= vP.w > 0.5 ? smoothstep(0.42, 0.72, n) * smoothstep(0.75, 0.25, y) * 0.55 : 1.0; a *= vP.x; if (a < 0.01) discard;
  float hot = smoothstep(0.45, 0.85, n * 0.7 + t * 0.4 - y * 0.35); vec3 c = mix(vec3(0.3, 0.0, 0.015), vec3(1.0, 0.06, 0.05), smoothstep(0.1, 0.7, a)) + vec3(1.0, 0.36, 0.16) * hot * 0.6;
  gl_FragColor = vec4(c * a, a * 0.55); }`;
const SEAL_VS = 'attribute vec4 aP; varying vec2 vU; varying vec4 vP; void main(){ vU = uv * 2.0 - 1.0; vP = aP; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.0); }';
const SEAL_FS = `varying vec2 vU; varying vec4 vP; ${NOISE}
void main(){ float r = length(vU); if (r > 1.0) discard; float a = atan(vU.y, vU.x) + uT * 0.35, m = 0.0;
  float saw = abs(fract(a * 16.0 / 6.2832) - 0.5) * 2.0; m = max(m, smoothstep(0.02, 0.0, abs(r - 0.8 - saw * 0.11)));                           // crown of thorns
  m = max(m, smoothstep(0.018, 0.0, abs(r - 0.76))); m = max(m, smoothstep(0.014, 0.0, abs(r - 0.52)));
  float b = atan(vU.y, vU.x) - uT * 0.6; m = max(m, smoothstep(0.5, 0.9, sin(b * 7.0)) * smoothstep(0.1, 0.0, abs(r - 0.64)) * 0.8);
  float pool = smoothstep(0.95, 0.2, r + (fb(vU * 5.0 + vec2(uT * 0.3, 0.0)) - 0.5) * 0.7); vec3 c = vec3(1.0, 0.09, 0.07) * m * 1.3 + vec3(0.34, 0.0, 0.02) * pool;
  gl_FragColor = vec4(c * vP.x, clamp(pool * 0.6 + m * 0.3, 0.0, 1.0) * vP.x); }`;

/** opts.ground(x, z, y): floor height; opts.turned(b): the second phase begins; opts.scale(): particle share 0..1 */
export function makeBossAura(scene, fx, { ground, turned, scale = () => 1 }) {
  const uniforms = { uN: { value: noiseTexture() }, uT: { value: 0 } };
  const make = (geo, vs, fs, order, more = {}) => {
    const mat = new THREE.ShaderMaterial({ uniforms, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, ...more });
    const im = new THREE.InstancedMesh(geo, mat, N), P = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aP', P); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.count = 0; im.visible = false; im.renderOrder = order; scene.add(im); return { im, P, n: 0 };
  };
  const quad = new THREE.PlaneGeometry(2, 1); quad.translate(0, 0.5, 0); const flat = new THREE.PlaneGeometry(2, 2); flat.rotateX(-Math.PI / 2);
  const flames = make(quad, FLAME_VS, FLAME_FS, 3), seals = make(flat, SEAL_VS, SEAL_FS, 1, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const m4 = new THREE.Matrix4();
  const put = (K, x, y, z, sx, sy, sz, a, b, c, d) => { if (K.n >= N) return; K.im.setMatrixAt(K.n, m4.makeScale(sx, sy, sz).setPosition(x, y, z)); K.P.setXYZW(K.n++, a, b, c, d); };
  const TINT = { verdigris: 0x7dff4a, moths: 0xc9a0ff, unlit: 0x9a6bff, choir: 0xffe0a0, bishop: 0xffd27a, bellwarden: 0xffc24a, wyrm: 0xd8c8a0, ...NEW_TINT };
  let ember = 0;
  return {
    update(dt, bosses) {
      uniforms.uT.value = (uniforms.uT.value + dt) % 600; flames.n = seals.n = 0;
      for (const b of bosses) {
        const { m } = b, S = b.show ??= { phase: 1, move: null, t: 0 }, red = b.phase === 2; if (!m.active || m.state === 'dead') continue;
        const heads = b.cfg.loco === 'heads', cx = heads ? b.cx : m.x, cz = heads ? b.cz : m.z, gy = ground(cx, cz, m.y), H = m.height;
        if (red && S.phase !== 2) { S.phase = 2; S.t = 0; turned(b); fx.im.crack(cx, gy, cz, 7, 0xff1c2c, 3.2); fx.im.ball(m.x, m.y + H * 0.5, m.z, 5, 0.6, 0xc00a18, 0.7, 0.7); }
        if (b.move !== S.move) {   // the first instant of every attack
          S.move = b.move;
          if (b.move && !m.hidden) { const c = red ? 0xff1c2c : TINT[b.def.id] ?? 0xff5a28; fx.im.splash(m.x, m.y + H * 0.8, m.z, 2.6, c, 0.35, 1); fx.im.wall(cx, gy, cz, 0.8, red ? 5 : 3.6, red ? 2.2 : 1.4, c, 0.5, red ? 0.75 : 0.35); }
        }
        if (!red) continue;
        const was = S.t; S.t += dt; const T = PHASE2.turn, turning = S.t < T, k = Math.min(1, S.t / T), q = scale();
        if (turning) {   // blood runs in from all sides, faster and faster
          for (let n = Math.random() < dt * 90 * q * (0.4 + k) ? 2 : Math.random() < dt * 60 * q ? 1 : 0; n > 0; n--) { const a = Math.random() * 6.283, r = 7 + Math.random() * 5, y0 = gy + 0.3 + Math.random() * 3, t = 0.55; fx.emit(cx + Math.cos(a) * r, y0, cz + Math.sin(a) * r, -Math.cos(a) * r / t, (m.y + H * 0.5 - y0) / t, -Math.sin(a) * r / t, 0.4, n % 2 ? 0xd01020 : 0x7a0612, t, { a: 0.95 }); }
          if (Math.floor(was / 0.65) !== Math.floor(S.t / 0.65)) fx.im.wall(cx, gy, cz, 9, 1.2, 1.8, 0xc00a18, 0.6, 0.85);
        } else if (was < T) { fx.im.ball(m.x, m.y + H * 0.5, m.z, 1, 7, 0xff1c2c, 0.6, 0.55); fx.im.wall(cx, gy, cz, 1, 13, 4.2, 0xd00c1a, 0.8, 0.9); fx.im.crack(cx, gy, cz, 9, 0xff2a1c, 4); }
        if (m.hidden) continue;
        const pw = turning ? 0.25 + 0.75 * k : 1, body = heads || b.cfg.loco === 'wyrm' ? [m, ...b.parts.filter((_, i) => heads || i % 2)] : [m];
        for (const [i, e] of body.entries()) {
          if (e.hidden) continue; const h = i && !heads ? e.height * 1.1 : e.height, w = Math.max(e.radius * 1.9, h * 0.42), y = e.y - h * 0.08, sw = 1 + 0.35 * (turning ? k * k : 0);
          put(flames, e.x, y, e.z, w * 1.25 * sw, h * 1.5 * sw, 1, pw, (e.i % 17) * 0.37, e.radius * 0.9, 0); if (!i || heads) put(flames, e.x, y, e.z, w, h * 0.95, 1, pw, (e.i % 13) * 0.61 + 0.2, -e.radius * 1.1, 1);
        }
        put(seals, cx, gy + 0.05, cz, m.radius * 2.1 + 1.4, 1, m.radius * 2.1 + 1.4, pw, 0, 0, 0);
        if ((ember += dt * 16 * q) >= 1) { ember = 0; const a = Math.random() * 6.283, r = m.radius * (0.6 + Math.random()); fx.emit(m.x + Math.cos(a) * r, m.y + Math.random() * H * 0.7, m.z + Math.sin(a) * r, Math.cos(a) * 0.6, 2 + Math.random() * 2.5, Math.sin(a) * 0.6, 0.16, Math.random() < 0.3 ? 0xffa060 : 0xff2030, 1, { a: 0.95 }); }
      }
      for (const K of [flames, seals]) { K.im.count = K.n; K.im.visible = K.n > 0; if (K.n) K.im.instanceMatrix.needsUpdate = K.P.needsUpdate = true; }
    },
  };
}
