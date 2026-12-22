// Pooled world FX, each kind = 1 draw call. Additive blending everywhere so fading = darkening the colour.
import * as THREE from 'three';

const particleVS = `attribute float size; attribute vec4 rgba; varying vec4 vC;
void main(){ vC = rgba; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = size * (300.0 / -mv.z); gl_Position = projectionMatrix * mv; }`;
const particleFS = `varying vec4 vC; void main(){ vec2 p = gl_PointCoord - 0.5; float d = length(p); if (d > 0.5) discard;
  float a = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(vC.rgb * a * vC.a, a * vC.a); }`;

export function makeFx(scene) {
  // ---------- particles (sparks, smoke puffs, muzzle glow in world)
  const NP = 1600;
  const pPos = new Float32Array(NP * 3), pSize = new Float32Array(NP), pCol = new Float32Array(NP * 4);
  const parts = Array.from({ length: NP }, () => ({ life: 0 }));
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pPos, 3).setUsage(THREE.DynamicDrawUsage));
  pg.setAttribute('size', new THREE.BufferAttribute(pSize, 1).setUsage(THREE.DynamicDrawUsage));
  pg.setAttribute('rgba', new THREE.BufferAttribute(pCol, 4).setUsage(THREE.DynamicDrawUsage));
  const points = new THREE.Points(pg, new THREE.ShaderMaterial({ vertexShader: particleVS, fragmentShader: particleFS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  points.frustumCulled = false; scene.add(points);
  let pNext = 0;
  const boom = new THREE.PointLight(0xff7a30, 0, 1, 2); scene.add(boom); let boomT = 0;
  const col = new THREE.Color();
  function emit(x, y, z, vx, vy, vz, size, color, life, opts = {}) {
    const p = parts[pNext]; pNext = (pNext + 1) % NP;
    Object.assign(p, { x, y, z, vx, vy, vz, size, life, max: life, grow: opts.grow ?? 0, drag: opts.drag ?? 2, g: opts.g ?? 0 });
    col.set(color); p.r = col.r; p.gg = col.g; p.b = col.b; p.a = opts.a ?? 1;
  }

  // ---------- blood (normal blending: dark droplets must darken, not glow). Droplets fall, flatten and stay a moment.
  const NB = 700;
  const bPos = new Float32Array(NB * 3), bSize = new Float32Array(NB), bCol = new Float32Array(NB * 4);
  const drops = Array.from({ length: NB }, () => ({ life: 0 }));
  const bgeo = new THREE.BufferGeometry();
  bgeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3).setUsage(THREE.DynamicDrawUsage));
  bgeo.setAttribute('size', new THREE.BufferAttribute(bSize, 1).setUsage(THREE.DynamicDrawUsage));
  bgeo.setAttribute('rgba', new THREE.BufferAttribute(bCol, 4).setUsage(THREE.DynamicDrawUsage));
  const bloodFS = `varying vec4 vC; void main(){ vec2 p = gl_PointCoord - 0.5; float d = length(p); if (d > 0.5) discard;
    float a = smoothstep(0.5, 0.3, d); float hl = smoothstep(0.25, 0.0, length(p + vec2(0.12, 0.14))) * 0.5;
    gl_FragColor = vec4(vC.rgb * (0.8 + hl), a * vC.a); }`;
  const bpoints = new THREE.Points(bgeo, new THREE.ShaderMaterial({ vertexShader: particleVS, fragmentShader: bloodFS, transparent: true, depthWrite: false }));
  bpoints.frustumCulled = false; bpoints.renderOrder = 1; scene.add(bpoints);
  let bNext = 0;
  const BLOOD = [0x5a0408, 0x7a0a10, 0x9a1018, 0x420306];
  function drop(x, y, z, vx, vy, vz, size, life, c) {
    const p = drops[bNext]; bNext = (bNext + 1) % NB;
    Object.assign(p, { x, y, z, vx, vy, vz, size, life, max: life, floor: 0, landed: false });
    col.set(c ?? BLOOD[(Math.random() * BLOOD.length) | 0]); p.r = col.r; p.gg = col.g; p.b = col.b;
  }
  /** Blood spray: droplets thrown along (dx, dz) (or all round), gravity, a pool-flat landing. n scales the amount. */
  function blood(x, y, z, n = 10, dx = 0, dy = 0, dz = 0, speed = 4, floorY = 0) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, s = speed * (0.3 + Math.random() * 0.9);
      drop(x, y, z, dx * speed + Math.cos(a) * s * 0.6, dy * speed + 1 + Math.random() * s * 0.7, dz * speed + Math.sin(a) * s * 0.6,
        0.05 + Math.random() * 0.09, 0.9 + Math.random() * 0.9);
      drops[(bNext + NB - 1) % NB].floor = floorY;
    }
    // a short dark mist at the wound (normal blend, soft)
    for (let i = 0; i < Math.min(4, 1 + (n >> 2)); i++) drop(x, y, z, dx * 1.5 + (Math.random() - 0.5), dy + 0.3 + Math.random() * 0.5, dz * 1.5 + (Math.random() - 0.5), 0.35 + Math.random() * 0.3, 0.35, 0x3a0204);
  }

  // ---------- line segments (tracers, beams, zaps, aim lines)
  const NL = 256;
  const lPos = new Float32Array(NL * 6), lCol = new Float32Array(NL * 6);
  const lines = Array.from({ length: NL }, () => ({ life: 0 }));
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.BufferAttribute(lPos, 3).setUsage(THREE.DynamicDrawUsage));
  lg.setAttribute('color', new THREE.BufferAttribute(lCol, 3).setUsage(THREE.DynamicDrawUsage));
  const lineMesh = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  lineMesh.frustumCulled = false; scene.add(lineMesh);
  let lNext = 0;
  function line(ax, ay, az, bx, by, bz, color, life) {
    const l = lines[lNext]; lNext = (lNext + 1) % NL;
    col.set(color); Object.assign(l, { ax, ay, az, bx, by, bz, r: col.r, g: col.g, b: col.b, life, max: life });
  }
  const aim = [];   // per-frame aim lines (acolyte windups), not pooled-lifetime

  // ---------- ground rings (slam telegraphs + blast shockwaves)
  const NR = 48;
  const ringGeo = new THREE.RingGeometry(0.9, 1, 40); ringGeo.rotateX(-Math.PI / 2);
  const rings = new THREE.InstancedMesh(ringGeo, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), NR);
  rings.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NR * 3), 3);
  rings.frustumCulled = false; scene.add(rings);
  const ringList = Array.from({ length: NR }, () => ({ life: 0 }));
  let rNext = 0; const telegraphs = [];
  const m4 = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
  // v0.15: no more expanding wave rings — a "ring" is now a ground burst: white-hot flash at the centre, a fan of sparks
  // skidding out to the final radius (embers for warm colours, cold sparks for cold ones), a few streak lines along the
  // ground, and blood droplets when the colour is crimson. The old ring mesh is kept for attack telegraphs only.
  function ring(x, y, z, r, color, life, grow = 1.4) {
    col.set(color);
    const R = r * (1 + grow), red = col.r > 0.45 && col.g < 0.3 && col.b < 0.35, n = Math.max(10, Math.min(46, Math.round(R * 5)));
    const t = Math.max(0.18, Math.min(0.6, life)), v = R / t;
    emit(x, y + 0.3, z, 0, 0, 0, Math.min(6, R * 0.9), 0xfff0e0, 0.09, { a: 0.7 });
    emit(x, y + 0.3, z, 0, 0, 0, Math.min(8, R * 1.3), color, 0.18, { a: 0.6, grow: 0.6 });
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + Math.random() * 0.3, s = v * (0.75 + Math.random() * 0.5);
      emit(x, y + 0.35 + Math.random() * 0.3, z, Math.cos(a) * s, 0.4 + Math.random() * 1.6, Math.sin(a) * s, 0.2 + Math.random() * 0.18, i % 4 ? color : 0xfff2d8, t * (0.9 + Math.random() * 0.6), { drag: 1.4, g: -3.5, a: 1 });
    }
    const ns = Math.min(10, Math.round(R));
    for (let i = 0; i < ns; i++) {
      const a = Math.random() * 6.283, r0 = R * (0.1 + Math.random() * 0.15), r1 = r0 + R * (0.12 + Math.random() * 0.2);
      line(x + Math.cos(a) * r0, y + 0.06, z + Math.sin(a) * r0, x + Math.cos(a) * r1, y + 0.06, z + Math.sin(a) * r1, color, t * 0.7);
    }
    if (red) blood(x, y + 0.4, z, Math.min(30, Math.round(R * 2)), 0, 0.4, 0, Math.min(9, v * 0.5), y);
  }

  return {
    emit, line, ring, blood,
    aimLine(ax, ay, az, bx, by, bz, k) { aim.push([ax, ay, az, bx, by, bz, k]); },
    telegraph(x, y, z, r, k) { telegraphs.push([x, y, z, r, k]); },
    sparks(x, y, z, color = 0xffd8a0, n = 5, speed = 5) {
      for (let i = 0; i < n; i++) emit(x, y, z, (Math.random() - 0.5) * speed, Math.random() * speed * 0.8, (Math.random() - 0.5) * speed, 0.12, color, 0.18 + Math.random() * 0.12, { drag: 4, g: -9 });
    },
    puff(x, y, z, h, color = 0x8a7fa8) {        // death: short translucent smoke + a bright flash
      emit(x, y + h * 0.5, z, 0, 0, 0, h * 1.1, 0xfff0e0, 0.09, { a: 0.6 });
      for (let i = 0; i < 4; i++) emit(x + (Math.random() - 0.5) * 0.6, y + Math.random() * h, z + (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 2, Math.random() * 1.5, (Math.random() - 0.5) * 2, 0.5 + Math.random() * 0.5, color, 0.35 + Math.random() * 0.2, { grow: 2.2, drag: 3, a: 0.35 });
    },
    // bloater detonation: white-hot core, fireball shell, blood chunks, double shockwave, lingering smoke, a light flash
    explode(x, y, z, r) {
      emit(x, y, z, 0, 0, 0, r * 2.6, 0xfff4dc, 0.12, { a: 1 });
      emit(x, y, z, 0, 0.6, 0, r * 1.7, 0xff8a2a, 0.32, { grow: r * 2, a: 0.9 });
      for (let i = 0; i < 22; i++) { const a = Math.random() * 6.283, s = r * (1.2 + Math.random() * 2.2);
        emit(x, y, z, Math.cos(a) * s, Math.random() * s * 0.7, Math.sin(a) * s, 0.5 + Math.random() * 0.5, i % 3 ? 0xff5a1a : 0xffc060, 0.3 + Math.random() * 0.2, { drag: 4, a: 0.85 }); }
      for (let i = 0; i < 26; i++) { const a = Math.random() * 6.283, s = r * (1 + Math.random() * 2.5);
        emit(x, y, z, Math.cos(a) * s, 2 + Math.random() * 6, Math.sin(a) * s, 0.14 + Math.random() * 0.12, i % 2 ? 0x8e0e1c : 0xc01828, 0.6 + Math.random() * 0.5, { drag: 1.2, g: -16 }); }
      for (let i = 0; i < 10; i++) emit(x + (Math.random() - 0.5) * r, y + Math.random() * r * 0.6, z + (Math.random() - 0.5) * r, (Math.random() - 0.5) * 1.5, 0.6 + Math.random(), (Math.random() - 0.5) * 1.5, r * 0.5, 0x3a1410, 1.1 + Math.random() * 0.6, { grow: r * 0.8, a: 0.45 });
      ring(x, y + 0.05, z, r * 0.2, 0xffe0b0, 0.22, r / (r * 0.2) - 1);
      ring(x, y + 0.08, z, r * 0.15, 0xc01828, 0.45, (r * 1.25) / (r * 0.15) - 1);
      boom.position.set(x, y + 1, z); boom.intensity = 60; boom.distance = r * 5; boomT = 0.35;
    },
    blast(x, y, z, r, color = 0xffa040) {
      ring(x, y + 0.05, z, r * 0.3, color, 0.25, r / (r * 0.3) - 1);
      for (let i = 0; i < 10; i++) emit(x, y, z, (Math.random() - 0.5) * r * 3, Math.random() * r, (Math.random() - 0.5) * r * 3, 0.35, color, 0.25, { drag: 5, a: 0.7 });
    },
    reset() { for (const p of parts) p.life = 0; for (const d of drops) d.life = 0; for (const l of lines) l.life = 0; for (const o of ringList) o.life = 0; aim.length = 0; telegraphs.length = 0; },
    update(dt) {
      if (boomT > 0) { boomT -= dt; boom.intensity = Math.max(0, boomT / 0.35) ** 2 * 60; }
      // particles
      for (let i = 0; i < NP; i++) {
        const p = parts[i];
        if (p.life <= 0) { pSize[i] = 0; pCol[i * 4 + 3] = 0; continue; }
        p.life -= dt; const k = Math.max(0, p.life / p.max), dr = Math.max(0, 1 - p.drag * dt);
        p.vx *= dr; p.vy = p.vy * dr + p.g * dt; p.vz *= dr; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        pPos[i * 3] = p.x; pPos[i * 3 + 1] = p.y; pPos[i * 3 + 2] = p.z;
        pSize[i] = p.size * (1 + p.grow * (1 - k));
        pCol.set([p.r, p.gg, p.b, p.a * k], i * 4);
      }
      pg.attributes.position.needsUpdate = pg.attributes.size.needsUpdate = pg.attributes.rgba.needsUpdate = true;
      // blood droplets: fly, fall, land flat (bigger, darker) and fade
      let anyB = false;
      for (let i = 0; i < NB; i++) {
        const p = drops[i];
        if (p.life <= 0) { bSize[i] = 0; bCol[i * 4 + 3] = 0; continue; }
        anyB = true; p.life -= dt;
        if (!p.landed) {
          p.vy -= 14 * dt; const dr = Math.max(0, 1 - 1.2 * dt); p.vx *= dr; p.vz *= dr;
          p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
          if (p.y <= p.floor + 0.02 && p.vy < 0) { p.landed = true; p.y = p.floor + 0.02; p.size *= 1.8; p.r *= 0.7; p.gg *= 0.7; p.b *= 0.7; p.life = Math.min(p.life + 1.2, 2.2); p.max = Math.max(p.max, p.life); }
        }
        const k = Math.max(0, p.life / p.max);
        bPos[i * 3] = p.x; bPos[i * 3 + 1] = p.y; bPos[i * 3 + 2] = p.z;
        bSize[i] = p.size; bCol.set([p.r, p.gg, p.b, Math.min(1, k * 2.5) * 0.95], i * 4);
      }
      bpoints.visible = anyB;
      if (anyB) bgeo.attributes.position.needsUpdate = bgeo.attributes.size.needsUpdate = bgeo.attributes.rgba.needsUpdate = true;
      // lines
      let li = 0;
      const put = (ax, ay, az, bx, by, bz, r, g, b) => { if (li >= NL) return; lPos.set([ax, ay, az, bx, by, bz], li * 6); lCol.set([r, g, b, r, g, b], li * 6); li++; };
      for (const l of lines) { if (l.life <= 0) continue; l.life -= dt; const k = Math.max(0, l.life / l.max); put(l.ax, l.ay, l.az, l.bx, l.by, l.bz, l.r * k, l.g * k, l.b * k); }
      for (const [ax, ay, az, bx, by, bz, k] of aim) { const f = 0.25 + 0.75 * k * (0.6 + 0.4 * Math.sin(k * 40)); put(ax, ay, az, bx, by, bz, f, 0.12 * f, 0.25 * f); }
      aim.length = 0;
      lg.setDrawRange(0, li * 2); lg.attributes.position.needsUpdate = lg.attributes.color.needsUpdate = true;
      // rings
      let ri = 0;
      for (const [x, y, z, r, k] of telegraphs) {
        if (ri >= NR) break;
        rings.setMatrixAt(ri, m4.makeScale(r * (0.25 + 0.75 * k), 1, r * (0.25 + 0.75 * k)).setPosition(x, y + 0.06, z)); rings.setColorAt(ri, col.setRGB(0.9, 0.12 + 0.2 * k, 0.1)); ri++;
        if (ri >= NR) break;
        rings.setMatrixAt(ri, m4.makeScale(r, 1, r).setPosition(x, y + 0.05, z)); rings.setColorAt(ri, col.setRGB(0.35, 0.04, 0.04)); ri++;
      }
      telegraphs.length = 0;
      for (let i = ri; i < NR; i++) rings.setMatrixAt(i, zero);
      rings.count = NR; rings.instanceMatrix.needsUpdate = true; rings.instanceColor.needsUpdate = true;
    },
  };
}
