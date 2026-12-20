// First-person weapon layer: own scene + camera (never clips into walls), procedural animation.
// Per-weapon feel: spring recoil (kick/rise/roll), layered muzzle flash (barrel tongue + front burst +
// lingering smoke, tier-coloured), revolver hammer + cylinder index, shotgun pump, bolt cycling with
// ejected casings, barrel heat (smg/ossuary), flamer pilot flicker + nozzle glow, blade slashes that
// alternate forehand/backhand with a ribbon trail, holster/draw with overshoot, idle breathing,
// figure-eight walk bob, look-lag sway, landing dip.
// Cost: the weapon is merged per material (~8-14 draw calls); effects add at most +4 at once
// (flash sprites, smoke, casings, heat shell or blade trail). No per-frame allocations.
import * as THREE from 'three';
import { buildViewmodel, buildGlbViewmodel, mat, envTex } from './viewmodels.js';
import { loadWeaponGlbs, glbTemplate } from './vmGlb.js';
import { makeArms, loadArms } from './vmArms.js';
import { makeMeleeAnim, isMeleeId, buildMeleeViewmodel } from './melee/anim.js';   // Blade style II (own module)

// kick = push back (z), rise = barrel pitch up (rad), up = lift (y), roll = rad (sign alternates/random),
// jit = random yaw/roll jitter, k/c = spring stiffness/damping (lower k = heavier, slower recovery),
// flash: tongue colour, burst: front-burst colour (tier language), size, stretch along barrel, light,
// heat per shot, mass: idle/bob/sway weight (1 = pistol), casing: ejected casing scale (0 = none).
const FEEL = {
  sayo:     { kick: 0.07,  rise: 0.2,   up: 0.014, roll: 0.06, jit: 0.01,  k: 150, c: 14, flash: 0xff2a36, burst: 0xff5a40, size: 0.2,  stretch: 1.7, light: 0.9, heat: 0, mass: 0.8 },
  sayonara: { kick: 0.08,  rise: 0.24,  up: 0.016, roll: 0.08, jit: 0.01,  k: 170, c: 15, flash: 0xff2030, burst: 0xffc050, size: 0.24, stretch: 1.8, light: 0.8, heat: 0.07, mass: 0.9 },
  shotgun:  { kick: 0.13,  rise: 0.36,  up: 0.022, roll: 0.07, jit: 0.02,  k: 95,  c: 11, flash: 0xff7a1e, burst: 0xffb050, size: 0.36, stretch: 1.35, light: 2.2, heat: 0, mass: 1.5, casing: 1.3 },
  smg:      { kick: 0.02,  rise: 0.035, up: 0.004, roll: 0.0,  jit: 0.035, k: 320, c: 24, flash: 0xffa040, burst: 0xffd080, size: 0.14, stretch: 1.6, light: 0.45, heat: 0.05, mass: 1.1, casing: 0.6 },
  rifle:    { kick: 0.034, rise: 0.08,  up: 0.006, roll: 0.02, jit: 0.015, k: 240, c: 21, flash: 0xdfeeff, burst: 0x9fd8ff, size: 0.17, stretch: 2.2, light: 0.55, heat: 0, mass: 1.3, casing: 0.75 },
  skullmg:  { kick: 0.026, rise: 0.045, up: 0.005, roll: 0.0,  jit: 0.04,  k: 290, c: 23, flash: 0xc070ff, burst: 0x8a3cff, size: 0.2,  stretch: 1.7, light: 0.55, heat: 0.045, mass: 1.6, casing: 0.8 },
  victoria: { kick: 0.03,  rise: 0.09,  up: 0.006, roll: 0.035, jit: 0.012, k: 190, c: 17, flash: 0xffb048, burst: 0xff3040, size: 0.22, stretch: 2.0, light: 0.8, heat: 0.035, mass: 1.4, casing: 0.75 },
  flamer:   { kick: 0.006, rise: 0.008, up: 0.002, roll: 0.0,  jit: 0.02,  k: 320, c: 22, flash: 0, size: 0, stretch: 1, light: 0, heat: 0.06, mass: 1.5 },
  crossbow: { kick: 0.05,  rise: 0.1,   up: 0.01,  roll: 0.03, jit: 0.01,  k: 170, c: 15, flash: 0, size: 0.12, stretch: 1, light: 0, heat: 0, mass: 1.2 },
  censer:   { kick: 0.014, rise: 0.025, up: 0.003, roll: 0.0,  jit: 0.03,  k: 300, c: 22, flash: 0x9fe0ff, burst: 0xe8f8ff, size: 0.15, stretch: 1.3, light: 0.7, heat: 0, mass: 1.3 },
  runecannon:{ kick: 0.16, rise: 0.48,  up: 0.03,  roll: 0.09, jit: 0.02,  k: 80,  c: 10, flash: 0xb060ff, burst: 0xff80ff, size: 0.44, stretch: 1.4, light: 2.6, heat: 0, mass: 1.6 },
  organ:    { kick: 0.016, rise: 0.028, up: 0.003, roll: 0.0,  jit: 0.035, k: 330, c: 24, flash: 0xff5030, burst: 0xffc050, size: 0.17, stretch: 1.6, light: 0.5, heat: 0.025, mass: 2.0, casing: 0.6 },
  maul:     { kick: 0, rise: 0, up: 0, roll: 0, jit: 0, k: 200, c: 20, flash: 0, trail: 0xff9a50, mass: 1.8, swing: 'slam', swingT: 0.62 },
  reaper:   { kick: 0, rise: 0, up: 0, roll: 0, jit: 0, k: 200, c: 20, flash: 0, trail: 0xb070ff, mass: 1.4, big: 1.25, swingT: 0.4 },
  katana:   { kick: 0, rise: 0, up: 0, roll: 0, jit: 0, k: 200, c: 20, flash: 0, trail: 0xffd0d4, mass: 0.9 },
  waveblade:{ kick: 0, rise: 0, up: 0, roll: 0, jit: 0, k: 200, c: 20, flash: 0, trail: 0x6cd8ff, mass: 1.3 },
};
const HEAT_COL = { smg: [1.0, 0.32, 0.06], skullmg: [0.62, 0.3, 1.0], flamer: [1.0, 0.45, 0.08], organ: [1.0, 0.18, 0.12] };
const NCH = 5;                 // recoil channels: 0 z-back, 1 y-up, 2 pitch, 3 roll, 4 yaw
const TRAIL_N = 20;            // blade-trail samples
const SWING_T = 0.34;          // blade swing duration (s)
const LOWER_T = 0.09, RAISE_K = 5.2;
const NCASE = 10;
const NWISP = 28;              // muzzle smoke wisps after a burst (one Points draw)
const INSPECT_T = { victoria: 1.35, sayonara: 1.25 };   // first-draw-per-run flourish (Blender viewmodels)

// Muzzle-flash tongue: white-hot core at 30% width, long forward tongue (+x), short back stub and side petals.
// Greyscale so one SpriteMaterial can be tinted per weapon.
function flashTexture() {
  const W = 256, H = 128;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), cx = W * 0.3, cy = H / 2;
  g.globalCompositeOperation = 'lighter';
  const ray = (ang, len, wid, a) => {
    g.save(); g.translate(cx, cy); g.rotate(ang);
    const gr = g.createLinearGradient(0, 0, len, 0);
    gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(0.55, `rgba(255,255,255,${a * 0.45})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, -wid); g.quadraticCurveTo(len * 0.35, -wid * 0.9, len, 0); g.quadraticCurveTo(len * 0.35, wid * 0.9, 0, wid); g.closePath(); g.fill();
    g.restore();
  };
  ray(0, W * 0.68, 20, 0.95);
  ray(0.0, W * 0.5, 9, 0.9);
  for (const s of [-1, 1]) { ray(s * 0.55, W * 0.32, 8, 0.7); ray(s * 1.35, W * 0.17, 7, 0.55); ray(s * 2.5, W * 0.12, 6, 0.4); }
  ray(Math.PI, W * 0.14, 10, 0.5);
  const rg = g.createRadialGradient(cx, cy, 0, cx, cy, 44);
  rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.35, 'rgba(255,255,255,0.75)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rg; g.fillRect(0, 0, W, H);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// Front burst: star of jagged petals around a hot core (seen down the barrel axis).
function burstTexture() {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), m = S / 2;
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + (i % 2) * 0.2, len = (i % 2 ? 0.62 : 0.95) * m, w = i % 2 ? 6 : 9;
    g.save(); g.translate(m, m); g.rotate(a);
    const gr = g.createLinearGradient(0, 0, len, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, -w); g.lineTo(len, 0); g.lineTo(0, w); g.closePath(); g.fill(); g.restore();
  }
  const rg = g.createRadialGradient(m, m, 0, m, m, m * 0.5);
  rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.4, 'rgba(255,255,255,0.6)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rg; g.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function smokeTexture() {
  const S = 64, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  for (let i = 0; i < 7; i++) {
    const x = S / 2 + Math.cos(i * 2.4) * 9, y = S / 2 + Math.sin(i * 2.4) * 7, r = 14 + (i % 3) * 5;
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, 'rgba(200,190,185,0.35)'); rg.addColorStop(1, 'rgba(200,190,185,0)');
    g.fillStyle = rg; g.fillRect(0, 0, S, S);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const ease3 = (x) => 1 - (1 - x) ** 3;
const smooth = (x) => x * x * (3 - 2 * x);
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const backOut = (x) => { const s = 1.6; x -= 1; return x * x * ((s + 1) * x + s) + 1; };

export function makeViewmodelLayer() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(70, 1, 0.01, 10);
  const hasDom = typeof document !== 'undefined';
  // torch-lit rig: cool fill from above, warm key from the lower right (the torch in your hand side),
  // a cold rim from behind-left so silhouettes separate from the dark arena
  scene.add(new THREE.HemisphereLight(0x8a80b0, 0x2a2018, 1.1));
  const key = new THREE.DirectionalLight(0xb0b4e0, 1.1); key.position.set(-1, 2, 1); scene.add(key);
  const rim = new THREE.DirectionalLight(0x8090ff, 0.9); rim.position.set(-0.6, 0.6, -1.5); scene.add(rim);
  const warm = new THREE.PointLight(0xffa048, 1.6, 3, 1.5); warm.position.set(0.55, 0.05, -0.15); scene.add(warm);
  const flashLight = new THREE.PointLight(0xffc070, 0, 0.9, 2); scene.add(flashLight);
  const root = new THREE.Group(); scene.add(root);
  const mel = makeMeleeAnim(scene);
  const arms = makeArms(scene, hasDom ? envTex() : null);
  const cache = {}; let cur = null, curId = null, pendingId = null, feel = FEEL.sayo;

  // muzzle flash: barrel tongue + front burst (additive), smoke puff (normal blend)
  const flashMat = new THREE.SpriteMaterial({ map: hasDom ? flashTexture() : null, color: 0xffffff,
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  const flash = new THREE.Sprite(flashMat); flash.center.set(0.3, 0.5); flash.visible = false; flash.renderOrder = 3; scene.add(flash);
  const burstMat = new THREE.SpriteMaterial({ map: hasDom ? burstTexture() : null, color: 0xffffff,
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  const burst = new THREE.Sprite(burstMat); burst.visible = false; burst.renderOrder = 3; scene.add(burst);
  const smokeMat = new THREE.SpriteMaterial({ map: hasDom ? smokeTexture() : null, color: 0xffffff, depthWrite: false, transparent: true, opacity: 0 });
  const smoke = new THREE.Sprite(smokeMat); smoke.visible = false; smoke.renderOrder = 2; scene.add(smoke);
  // ejected casings (one instanced draw)
  const caseGeo = new THREE.CylinderGeometry(0.0045, 0.0045, 0.022, 10); caseGeo.rotateX(Math.PI / 2);
  const cases = new THREE.InstancedMesh(caseGeo, mat('brass'), NCASE);
  cases.frustumCulled = false; cases.visible = false; cases.renderOrder = 1; scene.add(cases);
  const cs = Array.from({ length: NCASE }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3(), s: 1 }));
  let caseIdx = 0;
  const caseM = new THREE.Matrix4(), caseQ = new THREE.Quaternion(), caseS = new THREE.Vector3(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < NCASE; i++) cases.setMatrixAt(i, ZERO);
  // barrel heat / nozzle glow shell (geometry comes from the weapon; one shared material)
  const heatMat = new THREE.MeshBasicMaterial({ color: 0x000000, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
  // blade trail ribbon (vm-scene space), preallocated
  const trailPos = new Float32Array(TRAIL_N * 2 * 3), trailCol = new Float32Array(TRAIL_N * 2 * 3);
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3).setUsage(THREE.DynamicDrawUsage));
  trailGeo.setAttribute('color', new THREE.BufferAttribute(trailCol, 3).setUsage(THREE.DynamicDrawUsage));
  const idx = [];
  for (let i = 0; i < TRAIL_N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  trailGeo.setIndex(idx);
  const trail = new THREE.Mesh(trailGeo, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending,
    transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  trail.frustumCulled = false; trail.visible = false; trail.renderOrder = 1; scene.add(trail);
  const trailRGB = new THREE.Color();
  // smoke wisps: soft curling puffs that leave the muzzle once a burst ends (vm-scene space, one draw)
  const wispPos = new Float32Array(NWISP * 3), wispA = new Float32Array(NWISP), wispS = new Float32Array(NWISP);
  const wv = Array.from({ length: NWISP }, () => ({ age: 1, life: 1, vx: 0, vy: 0, vz: 0, ph: 0 }));
  const wispGeo = new THREE.BufferGeometry();
  wispGeo.setAttribute('position', new THREE.BufferAttribute(wispPos, 3).setUsage(THREE.DynamicDrawUsage));
  wispGeo.setAttribute('aA', new THREE.BufferAttribute(wispA, 1).setUsage(THREE.DynamicDrawUsage));
  wispGeo.setAttribute('aS', new THREE.BufferAttribute(wispS, 1).setUsage(THREE.DynamicDrawUsage));
  const wispMat = new THREE.ShaderMaterial({
    uniforms: { map: { value: hasDom ? smokeMat.map : null }, uScale: { value: 600 } },
    vertexShader: 'attribute float aA; attribute float aS; uniform float uScale; varying float vA;\n' +
      'void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aS * uScale / -mv.z; vA = aA; }',
    fragmentShader: 'uniform sampler2D map; varying float vA;\n' +
      'void main() { vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(t.rgb * vec3(0.95, 0.9, 0.88), t.a * vA * 2.6); }',
    transparent: true, depthWrite: false,
  });
  const wisps = new THREE.Points(wispGeo, wispMat);
  wisps.frustumCulled = false; wisps.visible = false; wisps.renderOrder = 2; scene.add(wisps);
  const dbs = new THREE.Vector2();
  wisps.onBeforeRender = (r) => { r.getDrawingBufferSize(dbs); wispMat.uniforms.uScale.value = dbs.y / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)); };
  let wispIdx = 0;
  const inspected = new Set();

  const st = { swing: 0, swingDir: 1, cycle: 0, swap: 0, lower: 0, flashF: 0, hand: 0, swayX: 0, swayY: 0, rollV: 0, t: 0,
    heat: 0, firing: 0, pump: -1, pumpDelay: 0, airK: 0, bolt: 0, boltRate: 8, smokeT: 0, ejectDelay: -1,
    reload: 0, reloadRate: 3, charge: 1, chargeRate: 1, rotV: 0, pend: [0, 0], pendV: [0, 0],
    insT: -1, insW: 0, insSkip: false, burst: 0, lastShot: -9, wispT: 0, wispE: 0 };
  // recoil springs: one set per hand (dual revolvers kick independently)
  const rp = [new Float32Array(NCH), new Float32Array(NCH)], rv = [new Float32Array(NCH), new Float32Array(NCH)];
  const hammerT = [0, 0], drumA = [0, 0], drumTo = [0, 0];
  const tmp = new THREE.Vector3(), tmpB = new THREE.Vector3(), tip = new THREE.Vector3(), mid = new THREE.Vector3();
  const flashCol = new THREE.Color(), heatCol = new THREE.Color(), basePosV = new THREE.Vector3(), baseRotE = new THREE.Euler();

  function resetFx() {
    for (let h = 0; h < 2; h++) { rp[h].fill(0); rv[h].fill(0); hammerT[h] = 0; }
    st.heat = 0; st.firing = 0; st.flashF = 0; st.swing = 0; st.pump = -1; st.cycle = 0; st.hand = 0; st.bolt = 0; st.ejectDelay = -1;
    st.reload = 0; st.charge = 1; st.rotV = 0; st.pend[0] = st.pend[1] = st.pendV[0] = st.pendV[1] = 0;
    st.insT = -1; st.insW = 0; st.burst = 0; st.wispT = 0;
    flash.visible = false; burst.visible = false; trail.visible = false; flashLight.intensity = 0;
  }
  function doEquip(id) {
    if (cur) root.remove(cur.group);
    cur = cache[id];
    if (!cur) {
      const tpl = glbTemplate(id);
      cur = cache[id] = isMeleeId(id) ? buildMeleeViewmodel(id) : tpl ? buildGlbViewmodel(id, tpl) : buildViewmodel(id);
      cur.basePos = cur.group.position.clone(); cur.baseRot = cur.group.rotation.clone();
      if (cur.hands) { cur.handPos = cur.hands.map((h) => h.position.clone()); cur.handRot = cur.hands.map((h) => h.rotation.clone()); }
      if (cur.heatGeo) { cur.heat = new THREE.Mesh(cur.heatGeo, heatMat); cur.heat.visible = false; cur.heat.renderOrder = 1; cur.heatAt.add(cur.heat); }
      if (cur.bolts) cur.boltZ = cur.bolts.map((b) => b.position.z);
      if (cur.quarrel) cur.quarrelZ = cur.quarrel.position.z;
      if (cur.charge) {   // own material clone so the charge glow doesn't touch the shared glow material
        const cm = new Map();
        cur.charge.traverse((o) => { if (o.isMesh) { if (!cm.has(o.material)) cm.set(o.material, o.material.clone()); o.material = cm.get(o.material); } });
        cur.chargeMats = [...cm.values()];
      }
      if (cur.pilot) {   // own material clone so the flicker doesn't touch the shared glow material
        cur.pilotMat = null;
        cur.pilot.traverse((o) => { if (o.isMesh) { cur.pilotMat = cur.pilotMat ?? o.material.clone(); o.material = cur.pilotMat; } });
        if (cur.pilotMat) { cur.pilotMat.blending = THREE.AdditiveBlending; cur.pilotMat.transparent = true; cur.pilotMat.depthWrite = false; }
      }
    }
    curId = id; feel = FEEL[id] ?? FEEL.sayo; root.add(cur.group); st.swap = 1; resetFx(); mel.equip(cur); arms.attach(cur, id);
    if (cur.glb && !inspected.has(id)) startInspect(id);
  }
  function startInspect(id) {
    inspected.add(id);
    st.insT = -0.12; st.insW = 1; st.insSkip = false;           // starts as the raise settles
    if (id === 'sayonara') for (let h = 0; h < 2; h++) drumTo[h] += Math.PI * 4;
  }
  // Blender models replace the procedural stand-in as soon as they are parsed (a few frames after startup)
  if (hasDom) {
    loadWeaponGlbs(envTex(), (id) => {
      if (!cache[id]) return;
      delete cache[id];
      if (curId === id) { const sw = st.swap; doEquip(id); st.swap = sw; }
    });
  }
  if (hasDom) loadArms(() => { if (cur) arms.attach(cur, curId); });
  function equip(id) {
    if (id === (pendingId ?? curId)) return;
    if (!cur) { doEquip(id); return; }
    if (pendingId == null) st.lower = 0;
    pendingId = id;                      // lower the current weapon first, then swap meshes and raise (see update)
  }
  // v0.11 (Apex-like): recoil is a VELOCITY impulse into a near-critically damped spring — the gun travels back/up
  // over ~1/ω s and settles without the old instant snap or wobble; random jitter is much smaller.
  const E = Math.E;
  function kick(h, w) {
    const f = feel, p = rp[h], v = rv[h], j = (Math.random() - 0.5) * 2, om = Math.sqrt(f.k);
    const rateK = Math.min(1, 6 / Math.max(1, w?.rate ?? 4));  // fast guns: less per-shot displacement
    // v0.11.1: impulses used to stack in VELOCITY during fast fire (only displacement was capped) → the gun flew up.
    // Now velocity is capped too: from any state the spring can never overshoot `cap`. Rise/lift −25%.
    const imp = (i, amt, cap) => { const vmax = Math.max(0, cap - p[i]) * om * E; v[i] = Math.min(Math.max(v[i], 0) + amt * om * E, vmax); };
    const RISE = 0.75;
    imp(0, f.kick, f.kick * 2.2);
    imp(1, f.up * RISE, f.up * RISE * 2.0);
    imp(2, f.rise * RISE * (0.9 + Math.random() * 0.2), f.rise * RISE * (1.4 + rateK));
    const lim = (x, m) => Math.max(-m, Math.min(m, x));
    v[3] = lim(v[3] + (f.roll * 0.5 * (cur.hands ? (h === 0 ? -1 : 1) : 1) + f.jit * 0.3 * j) * om * E, (f.roll + f.jit) * om * E);
    v[4] = lim(v[4] + f.jit * 0.3 * (Math.random() - 0.5) * 2 * om * E, f.jit * om * E);
  }
  function stepSprings(dt) {
    const k = feel.k, c = Math.max(feel.c, 1.8 * Math.sqrt(k));   // ≥0.9 of critical damping: no bounce
    let n = Math.ceil(dt / (1 / 120)); const h = dt / n;
    while (n-- > 0) for (let s = 0; s < 2; s++) { const p = rp[s], v = rv[s]; for (let i = 0; i < NCH; i++) { v[i] += (-k * p[i] - c * v[i]) * h; p[i] += v[i] * h; } }
  }
  function applyRecoil(obj, s, sx = 1) {
    const p = rp[s];
    obj.position.z += p[0]; obj.position.y += p[1];
    obj.rotation.x += p[2]; obj.rotation.z += p[3] * sx; obj.rotation.y += p[4];
  }
  function ejectCase() {
    if (!cur?.eject || !feel.casing) return;
    const c = cs[caseIdx]; caseIdx = (caseIdx + 1) % NCASE;
    cur.group.updateMatrixWorld(true);
    cur.eject.getWorldPosition(c.p);
    c.v.set(0.7 + Math.random() * 0.35, 0.75 + Math.random() * 0.35, 0.15 + Math.random() * 0.2);
    c.r.set(Math.random() * 6, Math.random() * 6, 0); c.w.set(18 + Math.random() * 10, 6 * (Math.random() - 0.5), 10 * (Math.random() - 0.5));
    c.life = 0.5; c.s = feel.casing;
  }
  function updateCases(dt) {
    let any = false;
    for (let i = 0; i < NCASE; i++) {
      const c = cs[i];
      if (c.life <= 0) continue;
      c.life -= dt;
      if (c.life <= 0) { cases.setMatrixAt(i, ZERO); continue; }
      any = true;
      c.v.y -= 6 * dt; c.p.addScaledVector(c.v, dt);
      c.r.x += c.w.x * dt; c.r.y += c.w.y * dt; c.r.z += c.w.z * dt;
      caseQ.setFromEuler(c.r); caseS.setScalar(c.s);
      caseM.compose(c.p, caseQ, caseS); cases.setMatrixAt(i, caseM);
    }
    cases.instanceMatrix.needsUpdate = true; cases.visible = any;
  }
  // Blade slash, alternating forehand (right -> left, descending) and backhand (left -> right, rising).
  // Returns the sweep parameter f: 0 = rest, ~1 = far left of the screen, negative = right/wind-up.
  function swingF(T, d) {
    if (d > 0) {
      if (T < 0.1) return -0.3 * smooth(T / 0.1);
      if (T < 0.42) return -0.3 + 1.4 * ease3((T - 0.1) / 0.32);
      return 1.1 * (1 - smooth(clamp01((T - 0.42) / 0.58)));
    }
    if (T < 0.2) return 1.0 * smooth(T / 0.2);
    if (T < 0.5) return 1.0 - 1.35 * ease3((T - 0.2) / 0.3);
    return -0.35 * (1 - smooth(clamp01((T - 0.5) / 0.5)));
  }
  const SWEEP = { 1: [0.1, 0.44], [-1]: [0.2, 0.52] };
  // Overhead slam (Gravemaul): heave up and back, crash down through the centre, judder on impact, haul back up.
  // Alternate swings come from slightly different sides.
  function slamPose(g, T) {
    const d = st.swingDir;
    let up, dn;
    if (T < 0.26) { up = smooth(T / 0.26); dn = 0; }
    else if (T < 0.4) { up = 1 - ease3((T - 0.26) / 0.14); dn = ease3((T - 0.26) / 0.14); }
    else { up = 0; dn = 1 - smooth(clamp01((T - 0.52) / 0.48)); }
    const shake = T > 0.4 && T < 0.56 ? Math.sin((T - 0.4) * 140) * 0.012 * (1 - (T - 0.4) / 0.16) : 0;
    g.position.x += -0.04 * up - 0.2 * dn + d * 0.03 * dn;
    g.position.y += 0.12 * up - 0.12 * dn + shake;
    g.position.z += 0.06 * up - 0.12 * dn;
    g.rotation.x += 0.7 * up - 1.25 * dn;
    g.rotation.z += 0.25 * up + (0.35 + d * 0.15) * dn;
    g.rotation.y += 0.2 * dn;
  }
  function swingPose(g, T) {
    if (feel.swing === 'slam') { slamPose(g, T); return; }
    const d = st.swingDir, f = swingF(T, d), arc = Math.sin(Math.PI * clamp01((T - (d > 0 ? 0.1 : 0.2)) / 0.34));
    const big = feel.big ?? (curId === 'waveblade' ? 1.12 : 1);
    g.position.x -= f * 0.3 * big;
    g.position.y += (d > 0 ? -0.07 * f + 0.05 * Math.max(0, -f) * 3 : -0.08 * f + 0.02) * big + arc * 0.02;
    g.position.z -= arc * 0.1;
    g.rotation.z += f * 0.95;                       // lay the blade over into the cut
    g.rotation.y += f * 0.5;                        // yaw across
    g.rotation.x -= (d > 0 ? 0.35 * f : -0.15 * f) + arc * 0.35;   // forehand chops down, backhand rises
  }

  const api = {
    scene, camera, equip, melee: mel,
    get current() { return pendingId ?? curId; },
    /** New run: the first draw of each Blender weapon plays its inspect flourish again. */
    newRun() {
      inspected.clear();
      if (cur?.glb && pendingId == null) startInspect(curId);
    },
    shot(weapon) {
      if (!cur || pendingId != null) return;
      if (st.insT > -1) st.insSkip = true;     // firing skips the inspect flourish
      if (st.t - st.lastShot > 0.6) st.burst = 0;
      st.burst++; st.lastShot = st.t;
      if (cur.kind === 'melee') return;   // blades animate from melee events (mel.strike)
      if (cur.kind === 'blade') {
        st.swing = 1e-6; st.swingDir = -st.swingDir;
        return;
      }
      const dual = !!cur.hands;
      if (dual) st.hand = (st.hand + 1) % cur.muzzles.length; else st.hand = 0;
      kick(dual ? st.hand : 0, weapon);
      if (cur.hammers?.[st.hand]) { hammerT[st.hand] = 1; drumTo[st.hand] += Math.PI / 3; }
      if (cur.pump) { st.pumpDelay = 0.11; }
      if (cur.bolts) { st.bolt = 1; st.boltRate = Math.max(6, (weapon?.rate ?? 8) * 1.25); ejectCase(); }
      if (cur.string) { st.reload = 1; st.reloadRate = Math.max(2, (weapon?.rate ?? 3) * 1.15); }
      if (cur.charge) { st.charge = 0; st.chargeRate = Math.max(0.8, (weapon?.rate ?? 1) * 1.1); }
      if (cur.rotor) { st.rotV = Math.min(34, st.rotV + 3.2); if (Math.random() < 0.5) ejectCase(); }
      if (cur.swingers) { st.pendV[0] -= 2.2 + Math.random(); st.pendV[1] += (Math.random() - 0.5) * 3; }
      st.heat = Math.min(1, st.heat + feel.heat); st.firing = 0.12;
      if (feel.flash) { st.flashF = 2; st.smokeT = 1; }
    },
    cycle() {
      st.cycle = 1;
      for (let h = 0; h < 2; h++) drumTo[h] += Math.PI * 2;   // revolvers: full cylinder spin flourish
    },
    swap() { if (cur && pendingId == null) { pendingId = curId; st.lower = 0; } },
    // world-space muzzle position for tracers: muzzle in vm-camera space mapped onto the main camera
    muzzleWorld(mainCam, out) {
      const mz = cur?.muzzles?.[st.hand] ?? cur?.group;
      if (!mz) return out.copy(mainCam.position);
      mz.getWorldPosition(tmp);                     // in vm scene == camera space (vm camera at origin)
      // v0.11: the vm camera has its own FOV, so map by SCREEN position (not raw view coords): take the muzzle's
      // NDC under the vm camera and place a point at the same NDC / same depth under the main camera.
      const d = Math.max(0.05, -tmp.z);
      const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2), tm = Math.tan(THREE.MathUtils.degToRad(mainCam.fov) / 2);
      const nx = tmp.x / (d * tv * camera.aspect), ny = tmp.y / (d * tv);
      tmp.set(nx * d * tm * mainCam.aspect, ny * d * tm, -d);
      return out.copy(tmp).applyMatrix4(mainCam.matrixWorld);
    },
    update(dt, p, lookDX, lookDY, aspect) {
      if (camera.aspect !== aspect) { camera.aspect = aspect; camera.updateProjectionMatrix(); }
      if (!cur) return;
      dt = Math.min(dt, 0.05);
      st.t += dt;
      // swap: lower the old weapon, then swap meshes and raise the new one
      if (pendingId != null) {
        st.lower += dt / LOWER_T;
        if (st.lower >= 1) { const id = pendingId; pendingId = null; st.lower = 0; if (id !== curId) doEquip(id); else { st.swap = 1; resetFx(); } }
      }
      st.swap = Math.max(0, st.swap - dt * RAISE_K);
      st.cycle = Math.max(0, st.cycle - dt * 3.2);
      st.firing = Math.max(0, st.firing - dt);
      st.heat = Math.max(0, st.heat - dt * (st.firing > 0 ? 0.12 : 0.55));
      stepSprings(dt);
      const M = feel.mass ?? 1, lag = Math.min(1, dt * (12 / M));
      st.swayX += (-lookDX * 0.9 - st.swayX) * lag; st.swayY += (lookDY * 0.9 - st.swayY) * lag;
      st.rollV += (-lookDX * 0.6 - st.rollV) * Math.min(1, dt * 6);
      const bobA = p.onGround ? Math.min(1, p.speedNow / 7.5) : 0;
      st.airK += ((p.onGround ? 0 : 1) - st.airK) * Math.min(1, dt * 8);
      const land = p.landKick ?? 0, idle = 1 - bobA;
      const g = cur.group;
      // draw: rise from below with a tilt and a small overshoot; holster: drop and tip away
      const lowerE = pendingId != null ? smooth(clamp01(st.lower)) : 0, rs = 1 - st.swap, raiseE = 1 - backOut(rs);
      const swapY = lowerE * 0.32 + raiseE * 0.34, swapP = lowerE * 0.6 + raiseE * 0.5;
      // idle breathing (slow figure) + figure-eight walk bob, heavier weapons move slower and lower
      const br = st.t * (1.6 / Math.sqrt(M)), bobT = p.bobT ?? 0, bk = bobA / Math.sqrt(M);
      g.position.set(
        cur.basePos.x + Math.cos(bobT) * 0.016 * bk + st.swayX * 0.05 + Math.sin(br * 0.5) * 0.003 * idle,
        cur.basePos.y + (Math.abs(Math.sin(bobT)) - 0.5) * 0.018 * bk + st.swayY * 0.04 - st.airK * 0.02 - land * 0.3 - swapY + Math.sin(br) * 0.0042 * idle,
        cur.basePos.z + Math.sin(bobT * 2) * 0.004 * bk);
      g.rotation.set(cur.baseRot.x - swapP - land * 0.6 + Math.sin(br + 0.7) * 0.008 * idle + st.airK * 0.03 + Math.abs(Math.sin(bobT)) * 0.012 * bk,
        cur.baseRot.y + st.swayX * 0.15 + Math.sin(br * 0.5 + 1) * 0.004 * idle,
        cur.baseRot.z + Math.cos(bobT) * 0.024 * bk + raiseE * 0.3 + lowerE * 0.22 + st.rollV * 0.05);

      // gentle idle sway (Blender guns: slow weight shift on top of the breathing)
      if (cur.glb) { g.rotation.z += Math.sin(br * 0.37) * 0.012 * idle; g.position.x += Math.sin(br * 0.29 + 1) * 0.004 * idle; g.rotation.y += Math.sin(br * 0.23) * 0.006 * idle; }
      // inspect flourish
      let insK = -1, insW = 0;
      if (st.insT > -1) {
        st.insT += dt;
        if (st.insSkip) st.insW -= dt * 9;
        const T = INSPECT_T[curId] ?? 1.2;
        if (st.insW <= 0 || st.insT >= T) { st.insT = -1; st.insW = 0; }
        else if (st.insT > 0) { insK = st.insT / T; insW = st.insW; }
      }
      if (insK >= 0 && !cur.hands) {     // Victoria: tilt the left flank to the eye, rack the bolt, tap the mag
        const tilt = smooth(clamp01(insK / 0.22)) * (1 - smooth(clamp01((insK - 0.74) / 0.26))) * insW;
        g.rotation.y += 0.62 * tilt; g.rotation.z += 0.5 * tilt; g.rotation.x += 0.14 * tilt;
        g.position.x -= 0.12 * tilt; g.position.y += 0.07 * tilt; g.position.z += 0.06 * tilt;
        const tap = Math.max(0, Math.sin(clamp01((insK - 0.6) / 0.12) * Math.PI)) * insW;
        g.position.y += tap * 0.012; g.rotation.x -= tap * 0.05;
        if (cur.glb.mag) cur.glb.mag.position.y = cur.glb.magY - Math.max(0, Math.sin(clamp01((insK - 0.56) / 0.08) * Math.PI)) * 0.006 * insW;
      }
      if (cur.kind === 'melee') mel.update(cur, g, dt, p, st.swap);
      else if (cur.kind === 'blade') {
        if (st.swing > 0) { st.swing += dt / (feel.swingT ?? SWING_T); if (st.swing >= 1) st.swing = 0; }
        if (st.swing > 0) {
          // Trail: re-pose the blade at past swing times (analytic, smooth at any frame rate),
          // covering only the sweep phase; then restore the current pose.
          const T = st.swing, [sa, sb] = feel.swing === 'slam' ? [0.24, 0.42] : SWEEP[st.swingDir], t1 = Math.min(T, sb), t0 = Math.max(sa - 0.02, T - 0.22);
          if (t1 > t0 + 0.005) {
            basePosV.copy(g.position); baseRotE.copy(g.rotation);
            const fade = 1 - clamp01((T - sb) / 0.2);
            trailRGB.setHex(feel.trail ?? 0xffffff);
            for (let i = 0; i < TRAIL_N; i++) {
              const ts = t1 - (t1 - t0) * (i / (TRAIL_N - 1));
              g.position.copy(basePosV); g.rotation.copy(baseRotE); swingPose(g, ts);
              g.updateMatrixWorld(true);
              cur.tip.getWorldPosition(tip); cur.base.getWorldPosition(mid);
              const o = i * 6, a = (1 - i / (TRAIL_N - 1)) ** 2 * fade * 0.5, hot = a * a * 0.8;   // white-hot leading edge
              trailPos[o] = tip.x; trailPos[o + 1] = tip.y; trailPos[o + 2] = tip.z;
              trailPos[o + 3] = mid.x; trailPos[o + 4] = mid.y; trailPos[o + 5] = mid.z;
              trailCol[o] = trailRGB.r * a + hot; trailCol[o + 1] = trailRGB.g * a + hot; trailCol[o + 2] = trailRGB.b * a + hot;
              trailCol[o + 3] = 0; trailCol[o + 4] = 0; trailCol[o + 5] = 0;
            }
            g.position.copy(basePosV); g.rotation.copy(baseRotE);
            trailGeo.attributes.position.needsUpdate = true; trailGeo.attributes.color.needsUpdate = true;
            trail.visible = true;
          } else trail.visible = false;
          swingPose(g, T);
        } else trail.visible = false;
      } else {
        if (cur.hands) {     // dual: each hand kicks on its own spring set
          for (let h = 0; h < cur.hands.length; h++) {
            const hd = cur.hands[h]; hd.position.copy(cur.handPos[h]); hd.rotation.copy(cur.handRot[h]);
            applyRecoil(hd, h);
            hd.position.y += Math.sin(br + h * 1.9) * 0.002 * idle;   // hands breathe out of phase
            if (st.cycle > 0) { const c = Math.sin((1 - st.cycle) * Math.PI); hd.rotation.z += c * 0.5 * (h ? -1 : 1); hd.rotation.x += c * 0.25; }
            if (insK >= 0) {   // SAYONARA: gunslinger roll, right hand leads, left follows
              const kk = clamp01((insK - h * 0.13) / 0.8), e = kk < 0.5 ? 4 * kk ** 3 : 1 - (-2 * kk + 2) ** 3 / 2, lift = Math.sin(Math.PI * kk) * insW;
              hd.rotation.x -= Math.PI * 2 * e * insW; hd.position.y += lift * 0.05; hd.position.z += lift * 0.04;
              hd.rotation.z += lift * 0.35 * (h ? -1 : 1); hd.position.x += lift * 0.03 * (h ? 1 : -1);
            }
          }
        } else {
          applyRecoil(g, 0);
          if (st.cycle > 0) g.rotation.z += Math.sin((1 - st.cycle) * Math.PI) * 0.35;   // magazine flourish
        }
        // revolver hammer (falls on the shot, re-cocks) + cylinder index
        if (cur.hammers) for (let h = 0; h < cur.hammers.length; h++) {
          hammerT[h] = Math.max(0, hammerT[h] - dt * 5.5);
          cur.hammers[h].rotation.x = -0.75 * smooth(clamp01(hammerT[h] / 0.55));
          if (hammerT[h] < 0.6) drumA[h] += (drumTo[h] - drumA[h]) * Math.min(1, dt * 22);
          if (drumA[h] > 64 * Math.PI) { drumA[h] -= 64 * Math.PI; drumTo[h] -= 64 * Math.PI; }
          cur.drums[h].rotation.z = drumA[h];
        }
        // bolt / charging handle: snaps back, rides forward
        if (cur.bolts) {
          st.bolt = Math.max(0, st.bolt - dt * st.boltRate);
          const b = st.bolt, k = b > 0.7 ? (1 - b) / 0.3 : b / 0.7;   // 0 -> 1 fast, 1 -> 0 slower
          let rack = 0;
          if (insK >= 0 && cur.glb) rack = (insK < 0.32 ? 0 : insK < 0.42 ? smooth((insK - 0.32) / 0.1) : insK < 0.5 ? 1 : Math.max(0, 1 - (insK - 0.5) / 0.03)) * insW;
          for (let i = 0; i < cur.bolts.length; i++) cur.bolts[i].position.z = cur.boltZ[i] + (cur.boltTravel ?? 0.03) * Math.max(smooth(clamp01(k)), rack);
        }
        // shotgun pump: slide back and forward after each shot (+ a small tilt of the whole gun), shell out at the back stroke
        if (cur.pump) {
          if (st.pumpDelay > 0) { st.pumpDelay -= dt; if (st.pumpDelay <= 0) { st.pump = 0; st.ejectDelay = 0.12; } }
          if (st.ejectDelay > 0) { st.ejectDelay -= dt; if (st.ejectDelay <= 0) ejectCase(); }
          if (st.pump >= 0) {
            st.pump += dt / 0.34;
            if (st.pump >= 1) st.pump = -1;
          }
          const s = st.pump >= 0 ? Math.sin(Math.PI * st.pump) : 0;
          cur.pump.position.z = s * 0.07; g.rotation.z += s * 0.16; g.rotation.x += s * 0.05; g.position.y -= s * 0.014;
        }
        // crossbow: string snaps straight on release, quarrel flies, crank winds the next one in
        if (cur.string) {
          st.reload = Math.max(0, st.reload - dt * st.reloadRate);
          const r = st.reload, snap = r > 0.85 ? (1 - r) / 0.15 : r > 0.3 ? 1 : r / 0.3;   // 0 drawn -> 1 slack
          cur.string.scale.z = 1 - 0.92 * smooth(clamp01(snap));
          const q = cur.quarrel, gone = r > 0.4;
          q.visible = !gone;
          q.position.z = cur.quarrelZ + (r > 0 && !gone ? (r / 0.4) * 0.12 : 0);   // slides in from the back
          if (cur.spinners) for (const sp of cur.spinners) sp.rotation.x -= dt * (r > 0 ? 22 : 0);
        }
        // charging crystal (Runebreaker): dims on the shot, swells back as the next shell charges
        if (cur.chargeMats) {
          st.charge = Math.min(1, st.charge + dt * st.chargeRate);
          const c = st.charge, pulse = c >= 1 ? 0.85 + 0.15 * Math.sin(st.t * 6) : 0.25 + c * 0.6;
          for (const m of cur.chargeMats) m.color.setScalar(pulse);
          cur.charge.scale.setScalar(0.7 + 0.3 * c + (c >= 1 ? 0.04 * Math.sin(st.t * 6) : 0));
          cur.charge.rotation.z += dt * (0.5 + 3 * c);
        }
        // Requiem rotor: spins up with every shot, coasts down
        if (cur.rotor) {
          st.rotV = Math.max(0, st.rotV - dt * (st.firing > 0 ? 4 : 14));
          cur.rotor.rotation.z += st.rotV * dt;
        }
        // hanging censer: damped pendulum, kicked by shots and dragged by the gun's own motion
        if (cur.swingers) {
          for (let i = 0; i < 2; i++) {
            const drive = i === 0 ? -st.swayY * 3 - rp[0][2] * 6 : st.swayX * 4;
            st.pendV[i] += (-28 * st.pend[i] - 2.2 * st.pendV[i] + drive) * dt;
            st.pend[i] += st.pendV[i] * dt;
          }
          for (const sw of cur.swingers) { sw.rotation.x = st.pend[0] * 0.6; sw.rotation.z = st.pend[1] * 0.5; sw.rotation.y += dt * 0.6; }
        }
        // barrel heat / nozzle glow
        if (cur.heat) {
          const hk = st.heat, rgb = HEAT_COL[curId] ?? HEAT_COL.smg;
          if (hk > 0.02) {
            const k2 = hk * hk;
            heatCol.setRGB(rgb[0] * (0.25 + hk * 1.2), rgb[1] * (0.1 + k2 * 1.1), rgb[2] * (0.05 + k2 * k2 * 2.5));
            heatCol.multiplyScalar(0.9 * hk * (0.92 + Math.random() * 0.08));
            heatMat.color.copy(heatCol); cur.heat.visible = true;
          } else cur.heat.visible = false;
        }
        // flamer pilot light: constant flicker, brighter and longer while the stream runs
        if (cur.pilot) {
          const fl = 0.78 + 0.14 * Math.sin(st.t * 31) + 0.1 * Math.sin(st.t * 57 + 1.3) + Math.random() * 0.12, on = st.firing > 0 ? 1 : 0;
          cur.pilotMat.color.setScalar(fl * (1 + on * 0.6));
          cur.pilot.scale.set(0.9 + fl * 0.15, 0.9 + fl * 0.15, 0.8 + fl * 0.35 + on * 0.5);
          if (on) { g.position.x += (Math.random() - 0.5) * 0.002; g.position.y += (Math.random() - 0.5) * 0.002; }   // stream rumble
        }
      }
      if (cur.glb) {
        cur.glb.set.update(st.t, st.heat);
        const tr = cur.glb.triggers;
        for (let h = 0; h < tr.length; h++) if (tr[h]) tr[h].rotation.x = -0.42 * (cur.hands ? smooth(clamp01(hammerT[h] * 1.6)) : smooth(clamp01(st.firing / 0.08)));
      }
      arms.update();
      updateCases(dt);
      // smoke wisps after a burst (or a few heavy shots): emit for a while from the muzzle(s), drift up and curl
      if (st.burst >= 3 && st.t - st.lastShot > 0.14 && feel.flash) { st.wispT = 1.3; st.burst = 0; }
      if (st.wispT > 0 && cur.muzzles?.length) {
        st.wispT -= dt; st.wispE -= dt;
        if (st.wispE <= 0) {
          st.wispE = 0.055;
          g.updateMatrixWorld(true);
          const n = cur.muzzles.length;
          for (let m = 0; m < n; m++) {
            const w = wv[wispIdx], o = wispIdx * 3; wispIdx = (wispIdx + 1) % NWISP;
            cur.muzzles[m].getWorldPosition(tmp);
            wispPos[o] = tmp.x; wispPos[o + 1] = tmp.y; wispPos[o + 2] = tmp.z;
            w.age = 0; w.life = 1.0 + Math.random() * 0.5; w.ph = Math.random() * 6.28;
            w.vx = (Math.random() - 0.5) * 0.02; w.vy = 0.05 + Math.random() * 0.04; w.vz = -0.01 - Math.random() * 0.02;
          }
        }
      }
      let anyW = false;
      for (let i = 0; i < NWISP; i++) {
        const w = wv[i], o = i * 3;
        if (w.age >= w.life) { wispA[i] = 0; continue; }
        w.age += dt; anyW = true;
        const a = w.age / w.life;
        wispPos[o] += (w.vx + Math.sin(w.age * 5 + w.ph) * 0.025) * dt; wispPos[o + 1] += w.vy * dt; wispPos[o + 2] += w.vz * dt;
        wispS[i] = 0.012 + a * 0.05; wispA[i] = Math.sin(Math.PI * a) * 0.2 * (1 - a * 0.4);
      }
      wisps.visible = anyW;
      if (anyW) { wispGeo.attributes.position.needsUpdate = true; wispGeo.attributes.aA.needsUpdate = true; wispGeo.attributes.aS.needsUpdate = true; }

      // muzzle flash: frame 1 full (tongue + burst), frame 2 shrunk, then gone; smoke lingers
      const mz = cur.muzzles?.[st.hand];
      if (st.flashF > 0 && mz) {
        g.updateMatrixWorld(true);
        mz.getWorldPosition(tmp); tmpB.set(0, 0, -0.1); mz.localToWorld(tmpB);
        // barrel direction projected to the view plane -> sprite rotation (sprites rotate in view space)
        const ax = tmp.x / -tmp.z, ay = tmp.y / -tmp.z, bx = tmpB.x / -tmpB.z, by = tmpB.y / -tmpB.z;
        const big = st.flashF === 2, sz = feel.size * (big ? 0.9 + Math.random() * 0.25 : 0.55);
        flashMat.rotation = Math.atan2(by - ay, bx - ax) + (Math.random() - 0.5) * 0.3;
        flash.scale.set(sz * feel.stretch, sz * (0.85 + Math.random() * 0.3), 1);
        flash.position.copy(tmp);
        flashCol.setHex(feel.flash).multiplyScalar(big ? 1.9 : 1.2); flashMat.color.copy(flashCol);
        flash.visible = true;
        const bs = sz * (big ? 0.62 : 0.4);
        burst.scale.set(bs, bs, 1); burstMat.rotation = Math.random() * 6.28;
        burst.position.copy(tmpB).sub(tmp).multiplyScalar(0.15).add(tmp);
        burstMat.color.setHex(feel.burst ?? feel.flash).multiplyScalar(big ? 1.6 : 1.0);
        burst.visible = true;
        smoke.position.copy(tmp);
        flashLight.color.setHex(feel.flash); flashLight.intensity = big ? feel.light : 0; flashLight.position.copy(tmp).multiplyScalar(0.92);
        st.flashF--;
      } else { flash.visible = false; burst.visible = false; flashLight.intensity = 0; }
      if (st.smokeT > 0) {
        st.smokeT = Math.max(0, st.smokeT - dt * 1.8);
        const k = 1 - st.smokeT;
        smoke.position.y += dt * 0.05; smoke.position.z -= dt * 0.04;
        const s = Math.min(0.2, feel.size || 0.2) * (0.5 + k * 1.1);
        smoke.scale.set(s, s, 1); smokeMat.rotation += dt * 0.6;
        smokeMat.opacity = Math.sin(Math.PI * Math.min(1, k * 1.4)) * 0.22;
        smoke.visible = smokeMat.opacity > 0.01;
      } else smoke.visible = false;
    },
  };
  if (hasDom) window.__VM = { api, st, arms, get cur() { return cur; } };   // debug / screenshot tools
  return api;
}
