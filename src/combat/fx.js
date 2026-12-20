// Pooled world FX, each kind = 1 draw call. Additive blending everywhere so fading = darkening the colour.
import * as THREE from 'three';

const particleVS = `attribute float size; attribute vec4 rgba; varying vec4 vC;
void main(){ vC = rgba; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = size * (300.0 / -mv.z); gl_Position = projectionMatrix * mv; }`;
const particleFS = `varying vec4 vC; void main(){ vec2 p = gl_PointCoord - 0.5; float d = length(p); if (d > 0.5) discard;
  float a = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(vC.rgb * a * vC.a, a * vC.a); }`;

export function makeFx(scene) {
  // ---------- particles (sparks, smoke puffs, muzzle glow in world)
  const NP = 900;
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
  function ring(x, y, z, r, color, life, grow = 1.4) {
    const o = ringList[rNext]; rNext = (rNext + 1) % NR; col.set(color);
    Object.assign(o, { x, y, z, r, grow, life, max: life, cr: col.r, cg: col.g, cb: col.b });
  }

  return {
    emit, line, ring,
    aimLine(ax, ay, az, bx, by, bz, k) { aim.push([ax, ay, az, bx, by, bz, k]); },
    telegraph(x, y, z, r, k) { telegraphs.push([x, y, z, r, k]); },
    sparks(x, y, z, color = 0xffd8a0, n = 5, speed = 5) {
      for (let i = 0; i < n; i++) emit(x, y, z, (Math.random() - 0.5) * speed, Math.random() * speed * 0.8, (Math.random() - 0.5) * speed, 0.12, color, 0.18 + Math.random() * 0.12, { drag: 4, g: -9 });
    },
    puff(x, y, z, h, color = 0x8a7fa8) {        // death: short translucent smoke + a bright flash
      emit(x, y + h * 0.5, z, 0, 0, 0, h * 1.1, 0xfff0e0, 0.09, { a: 0.6 });
      for (let i = 0; i < 9; i++) emit(x + (Math.random() - 0.5) * 0.6, y + Math.random() * h, z + (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 2, Math.random() * 1.5, (Math.random() - 0.5) * 2, 0.5 + Math.random() * 0.5, color, 0.35 + Math.random() * 0.2, { grow: 2.2, drag: 3, a: 0.35 });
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
    reset() { for (const p of parts) p.life = 0; for (const l of lines) l.life = 0; for (const o of ringList) o.life = 0; aim.length = 0; telegraphs.length = 0; },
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
      // lines
      let li = 0;
      const put = (ax, ay, az, bx, by, bz, r, g, b) => { if (li >= NL) return; lPos.set([ax, ay, az, bx, by, bz], li * 6); lCol.set([r, g, b, r, g, b], li * 6); li++; };
      for (const l of lines) { if (l.life <= 0) continue; l.life -= dt; const k = Math.max(0, l.life / l.max); put(l.ax, l.ay, l.az, l.bx, l.by, l.bz, l.r * k, l.g * k, l.b * k); }
      for (const [ax, ay, az, bx, by, bz, k] of aim) { const f = 0.25 + 0.75 * k * (0.6 + 0.4 * Math.sin(k * 40)); put(ax, ay, az, bx, by, bz, f, 0.12 * f, 0.25 * f); }
      aim.length = 0;
      lg.setDrawRange(0, li * 2); lg.attributes.position.needsUpdate = lg.attributes.color.needsUpdate = true;
      // rings
      let ri = 0;
      for (const o of ringList) {
        if (o.life <= 0) continue; o.life -= dt; const k = Math.max(0, o.life / o.max), r = o.r * (1 + o.grow * (1 - k));
        rings.setMatrixAt(ri, m4.makeScale(r, 1, r).setPosition(o.x, o.y, o.z)); rings.setColorAt(ri, col.setRGB(o.cr * k, o.cg * k, o.cb * k)); ri++;
      }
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
