// Cheap torch lighting: instanced sconces + flames, ONE Points draw call for all glow halos,
// and a budget of 4 dynamic PointLights that track the torches nearest to the player (fade, no popping).
// buildLighting(scene, torchSpots, candleSpots, palette?) — palette comes from buildLocation().lightingPalette
// (defaults = the monastery look). Optional ambient particles (embers / snow / dust / wisps) drift around the camera.
// dispose() removes everything it added and restores scene.background / scene.fog.
import * as THREE from 'three';
import { glowTex } from './loc/art.js';

import { GFX } from '../core/gfx.js';
import { paintTorches, setTorchGlow } from './lean.js';
export const POINT_PX = { value: 1 };   // how small the world is drawn against the screen (core/split.js): motes are sized in pixels
const LIGHTS_DEFAULT = 4;   // real count comes from GFX.lights (Settings → Graphics) at build time
export const DEFAULT_PALETTE = {
  background: 0x0d0b12, fog: { color: 0x15111c, density: 0.011 },
  hemi: { sky: 0x8a80b0, ground: 0x2a2018, intensity: 1.9 },
  key: { color: 0x9aa4d8, intensity: 0.9, pos: [-25, 50, 15] }, fill: { color: 0x6a3a2a, intensity: 0.35, pos: [30, 10, -20] },
  torch: { color: 0xffa048, flame: 0xffb050, halo: 0xffa048, intensity: 40, range: 20 },
  candle: 0xffa048, particles: { kind: 'dust', color: 0xc8b090, count: 500, size: 0.07 }, exposure: 1,
};

export function buildLighting(scene, torchSpots, candleSpots = [], palette = {}) {
  const painted = GFX.shade === 0, LIGHTS = painted ? 0 : GFX.lights ?? LIGHTS_DEFAULT;
  const P = { ...DEFAULT_PALETTE, ...palette, fog: { ...DEFAULT_PALETTE.fog, ...palette.fog }, hemi: { ...DEFAULT_PALETTE.hemi, ...palette.hemi }, key: { ...DEFAULT_PALETTE.key, ...palette.key }, fill: { ...DEFAULT_PALETTE.fill, ...palette.fill }, torch: { ...DEFAULT_PALETTE.torch, ...palette.torch } };
  const prevBg = scene.background, prevFog = scene.fog, added = [], disposables = [];
  const add = (o) => { scene.add(o); added.push(o); return o; };
  scene.background = new THREE.Color(P.background);
  scene.fog = new THREE.FogExp2(P.fog.color, P.fog.density);
  const hemi = add(new THREE.HemisphereLight(P.hemi.sky, P.hemi.ground, P.hemi.intensity));
  const moon = add(new THREE.DirectionalLight(P.key.color, P.key.intensity)); moon.position.set(...P.key.pos);
  const fill = add(new THREE.DirectionalLight(P.fill.color, P.fill.intensity)); fill.position.set(...P.fill.pos);

  // sconces + flames
  const n = torchSpots.length;
  const sconce = add(new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.08, 0.6, 5), new THREE.MeshStandardMaterial({ color: 0x1a1512, metalness: 0.6, roughness: 0.6, flatShading: true }), Math.max(1, n)));
  const flame = add(new THREE.InstancedMesh(new THREE.ConeGeometry(0.16, 0.5, 5), new THREE.MeshBasicMaterial({ color: P.torch.flame }), Math.max(1, n)));
  sconce.count = flame.count = n;
  const m = new THREE.Matrix4();
  torchSpots.forEach((t, i) => {
    const hide = t.big ? 0 : 1;   // braziers draw their own bowl and fire
    sconce.setMatrixAt(i, m.makeTranslation(t.x, t.y - 0.3, t.z).scale(new THREE.Vector3(hide, hide, hide)));
    flame.setMatrixAt(i, m.makeTranslation(t.x, t.y + 0.2, t.z).scale(new THREE.Vector3(hide, hide, hide)));
  });

  // halos: one Points draw call. v0.11: small + fogged + dim — the old 3.2 m unfogged halo read as a floating yellow sphere
  const HALO = 1.15;
  const haloTex = glowTex(P.torch.halo); disposables.push(haloTex);
  const pos = new Float32Array(Math.max(1, n) * 3); torchSpots.forEach((t, i) => pos.set([t.x, t.y + 0.25, t.z], i * 3));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setDrawRange(0, n);
  const halos = add(new THREE.Points(g, new THREE.PointsMaterial({ map: haloTex, size: HALO, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true })));
  // candle flames: tiny glow points, one more draw call
  const candleTex = P.candle === P.torch.halo ? haloTex : glowTex(P.candle); if (candleTex !== haloTex) disposables.push(candleTex);
  const cpos = new Float32Array(Math.max(1, candleSpots.length) * 3); candleSpots.forEach(([x, y, z], i) => cpos.set([x, y, z], i * 3));
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(cpos, 3)); cg.setDrawRange(0, candleSpots.length);
  const candles = add(new THREE.Points(cg, new THREE.PointsMaterial({ map: candleTex, size: 0.55, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })));

  // ambient particles (one draw call): positions wrap in a 60 m box that follows the camera, animated in the shader
  let parts = null;
  if (P.particles) {
    const { kind = 'dust', color = 0xffffff, count = 900, size = 0.12 } = P.particles, N = Math.max(50, Math.round(count * (GFX.particles ?? 1))), BOX = 60;
    const a = new Float32Array(N * 3), s = new Float32Array(N); for (let i = 0; i < N; i++) { a[i * 3] = Math.random() * BOX; a[i * 3 + 1] = Math.random() * 30; a[i * 3 + 2] = Math.random() * BOX; s[i] = Math.random(); }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(a, 3)); pg.setAttribute('seed', new THREE.BufferAttribute(s, 1));
    pg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const vel = { embers: [0.4, 1.6, 0.2], snow: [0.5, -1.4, 0.25], dust: [0.1, 0.05, 0.08], wisps: [0.15, 0.35, 0.1] }[kind] ?? [0, 0, 0];
    const pm = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: kind === 'snow' ? THREE.NormalBlending : THREE.AdditiveBlending,
      uniforms: { uT: { value: 0 }, uCam: { value: new THREE.Vector3() }, uCol: { value: new THREE.Color(color) }, uSize: { value: size * 300 }, uVel: { value: new THREE.Vector3(...vel) }, uA: { value: 1 }, uPx: POINT_PX },
      vertexShader: /* glsl */`
        attribute float seed; uniform float uT, uSize, uPx; uniform vec3 uCam, uVel; varying float vA, vS;
        void main() {
          vec3 p = position + uVel * uT * ( 0.6 + seed * 0.8 );
          p.x += sin( uT * ( 0.7 + seed ) + seed * 40.0 ) * 0.8; p.z += cos( uT * ( 0.5 + seed ) + seed * 23.0 ) * 0.8;
          p.xz = mod( p.xz - uCam.xz + 30.0, 60.0 ) - 30.0 + uCam.xz; p.y = mod( p.y, 30.0 );
          vec4 mv = modelViewMatrix * vec4( p, 1.0 ); gl_Position = projectionMatrix * mv;
          vS = seed; vA = smoothstep( 30.0, 0.0, length( p.xz - uCam.xz ) ) * smoothstep( 30.0, 22.0, p.y ) * smoothstep( 0.0, 1.0, p.y );
          gl_PointSize = uSize * uPx * ( 0.5 + seed ) / max( 1.0, -mv.z );
        }`,
      fragmentShader: /* glsl */`
        uniform vec3 uCol; uniform float uT, uA; varying float vA, vS;
        void main() { float d = length( gl_PointCoord - 0.5 ); if ( d > 0.5 ) discard;
          float tw = 0.65 + 0.35 * sin( uT * ( 3.0 + vS * 5.0 ) + vS * 50.0 );
          gl_FragColor = vec4( uCol, smoothstep( 0.5, 0.1, d ) * vA * tw * uA ); }`,
    });
    parts = add(new THREE.Points(pg, pm)); parts.frustumCulled = false;
  }

  // dynamic light budget
  const lights = Array.from({ length: LIGHTS }, () => { const l = new THREE.PointLight(P.torch.color, 0, P.torch.range, 1.6); add(l); return { l, spot: -1, w: 0 }; });
  if (painted) paintTorches(torchSpots, P.torch, 80);
  let flick = 0, dark = 0, darkWant = 0;   // The Unlit King douses the torches: dark → 1
  function update(dt, px, pz) {
    flick += dt;
    dark += (darkWant - dark) * Math.min(1, dt * (darkWant > dark ? 3 : 0.8));
    const lit = 1 - 0.9 * dark;
    hemi.intensity = P.hemi.intensity * (1 - 0.55 * dark); moon.intensity = P.key.intensity * (1 - 0.5 * dark);
    halos.material.opacity = 0.55 * lit; candles.material.opacity = lit; flame.visible = dark < 0.6;
    scene.fog.density = P.fog.density + 0.03 * dark;
    if (parts) { parts.material.uniforms.uT.value = flick; parts.material.uniforms.uCam.value.set(px, 0, pz); parts.material.uniforms.uA.value = 1 - 0.6 * dark; }
    halos.material.size = HALO * (1 + 0.04 * Math.sin(flick * 11));
    if (painted) { setTorchGlow((1 + 0.05 * Math.sin(flick * 13) + 0.03 * Math.sin(flick * 29)) * lit, P.torch); return; }
    const order = torchSpots.map((t, i) => [i, (t.x - px) ** 2 + (t.z - pz) ** 2]).sort((a, b) => a[1] - b[1]).slice(0, LIGHTS).map((a) => a[0]);
    for (const L of lights) if (!order.includes(L.spot)) L.target = -1; else L.target = L.spot;
    for (const idx of order) if (!lights.some((L) => L.spot === idx)) { const free = lights.find((L) => L.target === -1 && L.w <= 0.02) ?? null; if (free) { free.spot = idx; free.target = idx; } }
    for (const L of lights) {
      const want = L.target === -1 || L.spot < 0 ? 0 : 1;
      L.w += (want - L.w) * Math.min(1, dt * 4);
      if (L.spot >= 0) { const t = torchSpots[L.spot]; L.l.position.set(t.x + t.nx * 0.6, t.y + 0.4, t.z + t.nz * 0.6); }
      const f = 1 + 0.08 * Math.sin(flick * 13 + L.spot) + 0.05 * Math.sin(flick * 29 + L.spot * 3);
      L.l.intensity = P.torch.intensity * L.w * f * lit;
    }
  }
  function dispose() {
    for (const o of added) {
      o.removeFromParent();
      if (o.geometry) o.geometry.dispose();
      if (o.material) { o.material.dispose(); }
      if (o.dispose && o.isLight) o.dispose();
    }
    for (const t of disposables) t.dispose();
    added.length = 0;
    scene.background = prevBg; scene.fog = prevFog;
  }
  return { update, halos, palette: P, setDark(k) { darkWant = k; }, get dark() { return dark; }, dispose };
}
