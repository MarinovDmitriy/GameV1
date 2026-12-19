// First-person weapon layer: own scene + camera (never clips into walls), procedural animation.
// Per-weapon feel: spring recoil (kick/rise/roll), muzzle flash sprite (1-2 frames, per-weapon colour,
// stretched along the barrel), revolver hammer + cylinder, shotgun pump, barrel heat (smg/ossuary),
// flamer pilot-light flicker + nozzle glow, blade swing arcs with a ribbon trail, lower/raise swap,
// idle breathing, walk bob, landing dip.
// Cost: the weapon itself is merged per material (~4-9 draw calls); effects add at most +2 at once
// (flash sprite, heat shell or blade trail). No per-frame allocations.
import * as THREE from 'three';
import { buildViewmodel } from './viewmodels.js';

// kick = push back (z), rise = barrel pitch up (rad), up = lift (y), roll = rad (sign alternates/random),
// jit = random yaw/roll jitter, k/c = spring stiffness/damping (lower k = heavier, slower recovery),
// flash: colour (HDR-boosted so the core burns white), size, stretch along barrel, light intensity; heat per shot.
const FEEL = {
  sayo:     { kick: 0.07,  rise: 0.2,   up: 0.014, roll: 0.06, jit: 0.01,  k: 150, c: 14, flash: 0xff1424, size: 0.2,  stretch: 1.7, light: 0.8,   heat: 0 },
  sayonara: { kick: 0.08,  rise: 0.24,  up: 0.016, roll: 0.08, jit: 0.01,  k: 170, c: 15, flash: 0xff1020, size: 0.24, stretch: 1.8, light: 0.7, heat: 0 },
  shotgun:  { kick: 0.13,  rise: 0.36,  up: 0.022, roll: 0.07, jit: 0.02,  k: 95,  c: 11, flash: 0xff7a1e, size: 0.36, stretch: 1.35, light: 2.2,  heat: 0 },
  smg:      { kick: 0.02,  rise: 0.035, up: 0.004, roll: 0.0,  jit: 0.035, k: 320, c: 24, flash: 0xffc060, size: 0.14, stretch: 1.6, light: 0.45, heat: 0.05 },
  rifle:    { kick: 0.032, rise: 0.075, up: 0.006, roll: 0.02, jit: 0.015, k: 240, c: 21, flash: 0xfff0dc, size: 0.17, stretch: 2.2, light: 0.55, heat: 0 },
  skullmg:  { kick: 0.026, rise: 0.045, up: 0.005, roll: 0.0,  jit: 0.04,  k: 290, c: 23, flash: 0x46ff3a, size: 0.2,  stretch: 1.7, light: 0.55,   heat: 0.045 },
  victoria: { kick: 0.028, rise: 0.09,  up: 0.006, roll: 0.035, jit: 0.012, k: 190, c: 17, flash: 0xff8a56, size: 0.22, stretch: 2.0, light: 0.8, heat: 0 },
  flamer:   { kick: 0.006, rise: 0.008, up: 0.002, roll: 0.0,  jit: 0.02,  k: 320, c: 22, flash: 0,        size: 0,    stretch: 1,   light: 0,   heat: 0.06 },
  katana:   { kick: 0, rise: 0, up: 0, roll: 0, jit: 0, k: 200, c: 20, flash: 0, trail: 0xffc8cc },
  waveblade:{ kick: 0, rise: 0, up: 0, roll: 0, jit: 0, k: 200, c: 20, flash: 0, trail: 0x6cd8ff },
};
const HEAT_COL = { smg: [1.0, 0.32, 0.06], skullmg: [0.45, 1.0, 0.35], flamer: [1.0, 0.45, 0.08] };
const NCH = 5;                 // recoil channels: 0 z-back, 1 y-up, 2 pitch, 3 roll, 4 yaw
const TRAIL_N = 14;            // blade-trail samples
const SWING_T = 0.34;          // blade swing duration (s)
const LOWER_T = 0.08, RAISE_K = 6.5;

// Muzzle-flash texture: white-hot core at 30% width, long forward tongue (+x), short back stub and side petals.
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
  ray(0, W * 0.68, 20, 0.95);                       // forward tongue
  ray(0.0, W * 0.5, 9, 0.9);
  for (const s of [-1, 1]) { ray(s * 0.55, W * 0.32, 8, 0.7); ray(s * 1.35, W * 0.17, 7, 0.55); ray(s * 2.5, W * 0.12, 6, 0.4); }
  ray(Math.PI, W * 0.14, 10, 0.5);                   // back stub
  const rg = g.createRadialGradient(cx, cy, 0, cx, cy, 44);
  rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.35, 'rgba(255,255,255,0.75)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rg; g.fillRect(0, 0, W, H);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const ease3 = (x) => 1 - (1 - x) ** 3;
const smooth = (x) => x * x * (3 - 2 * x);
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

export function makeViewmodelLayer() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(70, 1, 0.01, 10);
  scene.add(new THREE.HemisphereLight(0x8a80b0, 0x2a2018, 1.5));
  const key = new THREE.DirectionalLight(0x9aa4d8, 0.9); key.position.set(-1, 2, 1); scene.add(key);
  const warm = new THREE.PointLight(0xffa048, 1.2, 3, 1.5); warm.position.set(0.5, 0.1, -0.2); scene.add(warm);
  const flashLight = new THREE.PointLight(0xffc070, 0, 0.9, 2);   // short reach: tints the muzzle end, not the whole gun scene.add(flashLight);
  const root = new THREE.Group(); scene.add(root);
  const cache = {}; let cur = null, curId = null, pendingId = null, feel = FEEL.sayo;

  // muzzle flash: one sprite, re-positioned onto whichever muzzle fired
  const flashMat = new THREE.SpriteMaterial({ map: typeof document === 'undefined' ? null : flashTexture(), color: 0xffffff,
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  const flash = new THREE.Sprite(flashMat); flash.center.set(0.3, 0.5); flash.visible = false; flash.renderOrder = 2; scene.add(flash);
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

  const st = { swing: 0, swingDir: 1, cycle: 0, swap: 0, lower: 0, flashF: 0, hand: 0, swayX: 0, swayY: 0, t: 0,
    heat: 0, firing: 0, pump: -1, pumpDelay: 0, airK: 0 };
  // recoil springs: one set per hand (dual revolvers kick independently)
  const rp = [new Float32Array(NCH), new Float32Array(NCH)], rv = [new Float32Array(NCH), new Float32Array(NCH)];
  const hammerT = [0, 0], drumA = [0, 0], drumTo = [0, 0];
  const tmp = new THREE.Vector3(), tmpB = new THREE.Vector3(), tip = new THREE.Vector3(), mid = new THREE.Vector3();
  const flashCol = new THREE.Color(), heatCol = new THREE.Color(), basePosV = new THREE.Vector3(), baseRotE = new THREE.Euler();

  function resetFx() {
    for (let h = 0; h < 2; h++) { rp[h].fill(0); rv[h].fill(0); hammerT[h] = 0; }
    st.heat = 0; st.firing = 0; st.flashF = 0; st.swing = 0; st.pump = -1; st.cycle = 0; st.hand = 0;
    flash.visible = false; trail.visible = false; flashLight.intensity = 0;
  }
  function doEquip(id) {
    if (cur) root.remove(cur.group);
    cur = cache[id];
    if (!cur) {
      cur = cache[id] = buildViewmodel(id);
      cur.basePos = cur.group.position.clone(); cur.baseRot = cur.group.rotation.clone();
      if (cur.hands) { cur.handPos = cur.hands.map((h) => h.position.clone()); cur.handRot = cur.hands.map((h) => h.rotation.clone()); }
      if (cur.heatGeo) { cur.heat = new THREE.Mesh(cur.heatGeo, heatMat); cur.heat.visible = false; cur.heat.renderOrder = 1; cur.heatAt.add(cur.heat); }
      if (cur.pilot) {   // own material clone so the flicker doesn't touch the shared glow material
        cur.pilotMat = null;
        cur.pilot.traverse((o) => { if (o.isMesh) { cur.pilotMat = cur.pilotMat ?? o.material.clone(); o.material = cur.pilotMat; } });
      }
    }
    curId = id; feel = FEEL[id] ?? FEEL.sayo; root.add(cur.group); st.swap = 1; resetFx();
  }
  function equip(id) {
    if (id === (pendingId ?? curId)) return;
    if (!cur) { doEquip(id); return; }
    if (pendingId == null) st.lower = 0;
    pendingId = id;                      // lower the current weapon first, then swap meshes and raise (see update)
  }
  function kick(h, w) {
    const f = feel, p = rp[h], j = (Math.random() - 0.5) * 2;
    const rateK = Math.min(1, 6 / Math.max(1, w?.rate ?? 4));  // fast guns: less per-shot displacement
    p[0] = Math.min(p[0] + f.kick, f.kick * 2.2);
    p[1] = Math.min(p[1] + f.up, f.up * 2.2);
    p[2] = Math.min(p[2] + f.rise * (0.85 + Math.random() * 0.3), f.rise * (1.6 + rateK));
    p[3] += (f.roll * (cur.hands ? (h === 0 ? -1 : 1) : 1) + f.jit * j);
    p[4] += f.jit * (Math.random() - 0.5) * 2;
  }
  function stepSprings(dt) {
    const k = feel.k, c = feel.c;
    let n = Math.ceil(dt / (1 / 120)); const h = dt / n;
    while (n-- > 0) for (let s = 0; s < 2; s++) { const p = rp[s], v = rv[s]; for (let i = 0; i < NCH; i++) { v[i] += (-k * p[i] - c * v[i]) * h; p[i] += v[i] * h; } }
  }
  function applyRecoil(obj, s, sx = 1) {
    const p = rp[s];
    obj.position.z += p[0]; obj.position.y += p[1];
    obj.rotation.x += p[2]; obj.rotation.z += p[3] * sx; obj.rotation.y += p[4];
  }
  // blade swing pose parameter: tiny wind-up, fast eased sweep to the far side, smooth recovery to rest
  function swingF(T) {
    if (T < 0.08) return -0.3 * Math.sin((T / 0.08) * Math.PI / 2);
    if (T < 0.42) return -0.3 + 1.3 * ease3((T - 0.08) / 0.34);
    return 1 - smooth(clamp01((T - 0.42) / 0.58));
  }
  function swingPose(g, T) {
    const f = swingF(T), arc = Math.sin(Math.PI * clamp01((T - 0.06) / 0.5)), d = st.swingDir;
    g.rotation.z += d * f * 0.75; g.rotation.x -= arc * 0.6; g.rotation.y += d * f * 0.3;
    g.position.x -= d * f * 0.05; g.position.z -= arc * 0.12; g.position.y += arc * 0.03;
  }

  return {
    scene, camera, equip,
    get current() { return pendingId ?? curId; },
    shot(weapon) {
      if (!cur || pendingId != null) return;
      if (cur.kind === 'blade') {
        st.swing = 1e-6; st.swingDir = -st.swingDir;
        return;
      }
      const dual = !!cur.hands;
      if (dual) st.hand = (st.hand + 1) % cur.muzzles.length; else st.hand = 0;
      kick(dual ? st.hand : 0, weapon);
      if (cur.hammers?.[st.hand]) { hammerT[st.hand] = 1; drumTo[st.hand] += Math.PI / 4; }
      if (cur.pump) { st.pumpDelay = 0.11; }
      st.heat = Math.min(1, st.heat + feel.heat); st.firing = 0.12;
      if (feel.flash) st.flashF = 2;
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
      st.swap = Math.max(0, st.swap - dt * RAISE_K * (0.6 + st.swap));
      st.cycle = Math.max(0, st.cycle - dt * 3.2);
      st.firing = Math.max(0, st.firing - dt);
      st.heat = Math.max(0, st.heat - dt * (st.firing > 0 ? 0.12 : 0.55));
      stepSprings(dt);
      st.swayX += (-lookDX * 0.9 - st.swayX) * Math.min(1, dt * 10); st.swayY += (lookDY * 0.9 - st.swayY) * Math.min(1, dt * 10);
      const bobA = p.onGround ? Math.min(1, p.speedNow / 7.5) : 0;
      st.airK += ((p.onGround ? 0 : 1) - st.airK) * Math.min(1, dt * 8);
      const land = p.landKick ?? 0, idle = 1 - bobA;
      const g = cur.group;
      const lowerE = pendingId != null ? smooth(clamp01(st.lower)) : 0, raiseE = st.swap * st.swap;
      const swapY = lowerE * 0.3 + raiseE * 0.34, swapP = lowerE * 0.55 + raiseE * 0.45;
      g.position.set(
        cur.basePos.x + Math.cos(p.bobT) * 0.014 * bobA + st.swayX * 0.05 + Math.sin(st.t * 0.83) * 0.0025 * idle,
        cur.basePos.y + Math.abs(Math.sin(p.bobT)) * 0.016 * bobA + st.swayY * 0.04 - st.airK * 0.02 - land * 0.3 - swapY + Math.sin(st.t * 1.7) * 0.0035 * idle,
        cur.basePos.z);
      g.rotation.set(cur.baseRot.x - swapP - land * 0.6 + Math.sin(st.t * 1.7 + 0.7) * 0.006 * idle + st.airK * 0.03,
        cur.baseRot.y + st.swayX * 0.15, cur.baseRot.z + Math.cos(p.bobT) * 0.02 * bobA + raiseE * 0.25 + lowerE * 0.2);

      if (cur.kind === 'blade') {
        if (st.swing > 0) { st.swing += dt / SWING_T; if (st.swing >= 1) st.swing = 0; }
        if (st.swing > 0) {
          // Trail: re-pose the blade at past swing times (analytic, so it is smooth at any frame rate),
          // covering only the slash phase; then restore the current pose.
          const T = st.swing, t1 = Math.min(T, 0.46), t0 = Math.max(0.07, T - 0.2);
          if (t1 > t0 + 0.005) {
            basePosV.copy(g.position); baseRotE.copy(g.rotation);
            const fade = 1 - clamp01((T - 0.46) / 0.2);
            trailRGB.setHex(feel.trail ?? 0xffffff);
            for (let i = 0; i < TRAIL_N; i++) {
              const ts = t1 - (t1 - t0) * (i / (TRAIL_N - 1));
              g.position.copy(basePosV); g.rotation.copy(baseRotE); swingPose(g, ts);
              g.updateMatrixWorld(true);
              cur.tip.getWorldPosition(tip); cur.base.getWorldPosition(mid);
              const o = i * 6, a = (1 - i / (TRAIL_N - 1)) ** 1.5 * fade * 0.55;
              trailPos[o] = tip.x; trailPos[o + 1] = tip.y; trailPos[o + 2] = tip.z;
              trailPos[o + 3] = mid.x; trailPos[o + 4] = mid.y; trailPos[o + 5] = mid.z;
              trailCol[o] = trailRGB.r * a; trailCol[o + 1] = trailRGB.g * a; trailCol[o + 2] = trailRGB.b * a;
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
            if (st.cycle > 0) { const c = Math.sin((1 - st.cycle) * Math.PI); hd.rotation.z += c * 0.5 * (h ? -1 : 1); hd.rotation.x += c * 0.25; }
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
        // shotgun pump: slide back and forward after each shot (+ a small tilt of the whole gun)
        if (cur.pump) {
          if (st.pumpDelay > 0) { st.pumpDelay -= dt; if (st.pumpDelay <= 0) st.pump = 0; }
          if (st.pump >= 0) {
            st.pump += dt / 0.34;
            if (st.pump >= 1) st.pump = -1;
          }
          const s = st.pump >= 0 ? Math.sin(Math.PI * st.pump) : 0;
          cur.pump.position.z = s * 0.07; g.rotation.z += s * 0.16; g.rotation.x += s * 0.05; g.position.y -= s * 0.014;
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
        }
      }

      // muzzle flash: frame 1 full, frame 2 shrunk, then gone
      if (st.flashF > 0 && cur.muzzles?.[st.hand]) {
        const mz = cur.muzzles[st.hand];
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
        flashLight.color.setHex(feel.flash); flashLight.intensity = big ? feel.light : 0; flashLight.position.copy(tmp).multiplyScalar(0.92);   // nudged toward the eye so the firing gun's visible flank catches it
        st.flashF--;
      } else { flash.visible = false; flashLight.intensity = 0; }
    },
  };
}
