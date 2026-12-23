// Draws every enemy attack from hazard state: ground decals (circles, lanes, cleaves, sanctuaries, pools), fat beams, wave walls,
// bone spikes and falling bells. State-driven, so nothing blinks when the screen runs faster than the simulation.
// Five instanced meshes at most; empty ones are not drawn.
import * as THREE from 'three';

const ND = 260, NW = 14, NB = 90, NS = 420, NG = 8;
const BLOOD = new Set([0xff1c2c, 0xff3a30]);   // second-phase attacks: beams without a white core
export const DECAL = { disc: 0, lane: 1, cone: 2, safe: 3, pool: 4, goal: 5, flash: 6 };

const NOISE = `float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }`;
const decalVS = `attribute vec4 iA; attribute vec4 iC; varying vec2 vP; varying vec4 vA; varying vec4 vC; varying vec2 vS;
void main(){ vP = position.xz; vA = iA; vC = iC; vS = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[2].xyz));
 gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position,1.); }`;
// iA = (type, progress 0..1, parameter: inner radius / half angle, seed)
const decalFS = `uniform float uT; uniform float uGhost; varying vec2 vP; varying vec4 vA; varying vec4 vC; varying vec2 vS; ${NOISE}
float edge(float d, float w){ return smoothstep(w, 0., abs(d)); }
void main(){ float ty = vA.x, k = vA.y, p = vA.z, a = 0.; vec3 c = vC.rgb; float hot = 0.;
 if (ty > .5 && ty < 1.5) {                       // lane: a runway that fills up along its length
   float x = abs(vP.x), z = vP.y*.5+.5, m = vS.y*2.*z, rim = edge((x-1.)*vS.x+.07, .1);
   float ch = smoothstep(.55,.9, sin((m*1.7 - x*vS.x*1.7) - uT*9.)*.5+.5);
   a = .16 + .34*step(z,k) + .28*ch*(.4+.6*k) + rim*.95; hot = rim*.5 + .5*edge((z-k)*vS.y*2., .25);
   a *= smoothstep(1.,.985,z);
 } else {
   float r = length(vP), R = vS.x, m = r*R; if (r > 1.) discard;
   if (ty < .5) {                                 // circle / ring with a safe middle
     float inn = p; if (r < inn - .1/R) discard;
     float w = (r-inn)/max(.001,1.-inn), rim = max(edge(m-R+.08,.11), inn > 0. ? edge(m-inn*R,.1) : 0.);
     float ang = atan(vP.x,vP.y), crack = smoothstep(.62,.8, ns(vec2(ang*R*1.1, m*1.4)+vA.w));
     a = .13 + .32*step(w,k) + .2*crack*k + rim; hot = rim*.6 + .7*edge((w-k)*R*(1.-inn), .16);
   } else if (ty < 2.5) {                         // cleave
     float ang = abs(atan(vP.x,vP.y)), side = (p-ang)*m; if (ang > p) discard;
     float rim = max(edge(m-R+.08,.12), edge(side-.06,.09)); float arcs = smoothstep(.75,.95,sin(m*2.2-uT*10.)*.5+.5);
     a = .14 + .34*step(r,k) + .2*arcs*k + rim; hot = rim*.5 + .6*edge((r-k)*R,.2);
   } else if (ty < 3.5) {                         // sanctuary: a calm turning seal
     float ang = atan(vP.x,vP.y)+uT*.35, rim = edge(m-R+.1,.13)+edge(r-.8,.02), sp = step(.5,fract(ang*12./6.2832))*step(.83,r)*step(r,.93);
     float star = 0.; for (int i=0;i<3;i++){ float q = ang+float(i)*2.0944; star = max(star, edge(cos(q)*r+.38, .012)*step(r,.79)); }
     a = .22*(.6+.4*sin(uT*4.)) + rim + sp*.7 + star*.9; hot = rim*.5;
   } else if (ty < 4.5) {                         // pool: thick, slow liquid
     float n = ns(vP*R*.9+vec2(uT*.25,vA.w)) * .6 + ns(vP*R*2.1-vec2(uT*.4,0.))*.4, e = 1.-smoothstep(.78+.2*n,.86+.2*n,r);
     float swirl = p > 0. ? smoothstep(.55,.95, sin(atan(vP.x,vP.y)*3. + m*.9 + uT*7.)*.5+.5) : 0.;
     a = e*(.34+.42*smoothstep(.45,.8,n)+.4*swirl)*k; hot = smoothstep(.72,.86,n)*.5; c *= .55+.6*n;
   } else if (ty < 5.5) {                         // objective circle with its progress arc
     float ang = atan(vP.x,vP.y)/6.2832+.5, rim = edge(m-R+.12,.13), arc = step(ang,k)*step(R-.62,m)*step(m,R-.22);
     a = .07 + .75*rim*(.55+.45*step(.5,fract(ang*24.+uT*.25))) + arc*.95; hot = arc*.4;
   } else { if (r < p) discard; a = k*(.75-.35*r); hot = k*k; }
 }
 gl_FragColor = vec4(mix(c, vec3(1.,.95,.86), clamp(hot,0.,.85)), clamp(a,0.,1.)*vC.a*uGhost); }`;

const beamVS = `attribute vec4 iC; varying vec3 vN; varying vec3 vV; varying vec4 vC; varying float vL;
void main(){ vec4 w = instanceMatrix * vec4(position,1.); vL = uv.y; vC = iC; vN = normalize(mat3(instanceMatrix)*vec3(normal.x,0.,normal.z)/vec3(1.)); vN = normalize(vN);
 vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`;
// a negative alpha means blood-light: no white core
const beamFS = `uniform float uT; varying vec3 vN; varying vec3 vV; varying vec4 vC; varying float vL;
void main(){ float f = clamp(abs(dot(normalize(vN),normalize(vV))),0.,1.); float core = smoothstep(.62,.95,f), body = pow(f,1.6);
 float fl = .85+.15*sin(vL*60.-uT*40.); gl_FragColor = vec4(mix(vC.rgb, vec3(1.,.97,.9), vC.a < 0. ? 0. : core)*fl, (body*.75+core*.5)*abs(vC.a)); }`;

const wallVS = `attribute vec4 iC; attribute vec4 iG; varying vec4 vC; varying vec4 vG; varying vec3 vP; varying float vR;
void main(){ vC = iC; vG = iG; vP = position; vR = length(instanceMatrix[0].xyz); gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position,1.); }`;
// iG = (door count, first door angle, half width, 0)
const wallFS = `uniform float uT; varying vec4 vC; varying vec4 vG; varying vec3 vP; varying float vR; ${NOISE}
void main(){ float ang = atan(vP.x,vP.z), y = vP.y, post = 0.;
 if (vG.x > .5) { float st = 6.28318/vG.x, d = abs(mod(ang-vG.y+st*.5, st)-st*.5); if (d < vG.z) discard; post = smoothstep(.35,0.,(d-vG.z)*vR); }
 float n = ns(vec2(ang*vR*1.3, y*2.6-uT*3.4)), flame = smoothstep(y-.12, y+.25, n*(1.12-y*.55)), base = smoothstep(.22,0.,y);
 float a = max(flame*(1.-y*.75), max(base, post*.9)); gl_FragColor = vec4(mix(vC.rgb, vec3(1.,.93,.8), clamp(base*.7+post*.6+flame*(.5-y)*.8,0.,.9)), a*vC.a); }`;

const attr = (mesh, name, n, size = 4) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * size), size).setUsage(THREE.DynamicDrawUsage); mesh.geometry.setAttribute(name, a); return a; };

export function makeAttackRender(scene) {
  const uT = { value: 0 };
  const inst = (geo, mat, n, order) => { const m = new THREE.InstancedMesh(geo, mat, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; m.visible = false; m.renderOrder = order; scene.add(m); return m; };
  // ---- decals: drawn on the floor, plus a faint ghost through hills and rubble so a warning is never buried
  const plane = new THREE.PlaneGeometry(2, 2); plane.rotateX(Math.PI / 2);
  const dm = (ghost, more) => new THREE.ShaderMaterial({ uniforms: { uT, uGhost: { value: ghost } }, vertexShader: decalVS, fragmentShader: decalFS, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...more });
  const decals = inst(plane, dm(1), ND, 2), dA = attr(decals, 'iA', ND), dC = attr(decals, 'iC', ND);
  const ghost = inst(plane, dm(0.22, { depthFunc: THREE.GreaterDepth }), ND, 2); ghost.instanceMatrix = decals.instanceMatrix;
  // ---- beams
  const cyl = new THREE.CylinderGeometry(1, 1, 1, 14, 1, true); cyl.translate(0, 0.5, 0);
  const beams = inst(cyl, new THREE.ShaderMaterial({ uniforms: { uT }, vertexShader: beamVS, fragmentShader: beamFS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), NB, 4), bC = attr(beams, 'iC', NB);
  // ---- wave walls
  const ringG = new THREE.CylinderGeometry(1, 1, 1, 72, 1, true); ringG.translate(0, 0.5, 0);
  const walls = inst(ringG, new THREE.ShaderMaterial({ uniforms: { uT }, vertexShader: wallVS, fragmentShader: wallFS, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), NW, 3), wC = attr(walls, 'iC', NW), wG = attr(walls, 'iG', NW);
  // ---- solid things
  const cone = new THREE.ConeGeometry(0.24, 1, 5); cone.translate(0, 0.5, 0);
  const spikes = inst(cone, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, flatShading: true }), NS, 0);
  const prof = [[0.02, 2.5], [0.55, 2.45], [0.82, 2.2], [0.92, 1.6], [1.08, 0.9], [1.42, 0.3], [1.6, 0], [1.42, 0.02], [0.9, 0.9]].map(([x, y]) => new THREE.Vector2(x, y));
  const bells = inst(new THREE.LatheGeometry(prof, 18), new THREE.MeshStandardMaterial({ color: 0x8a5f2c, metalness: 0.75, roughness: 0.42, emissive: 0x3a1204, side: THREE.DoubleSide }), NG, 0);

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), e = new THREE.Euler(), UP = new THREE.Vector3(0, 1, 0), d3 = new THREE.Vector3(), col = new THREE.Color();
  let nd = 0, nb = 0, nw = 0, ns = 0, ng = 0;
  function decal(type, x, y, z, sx, sz, yaw, k, p, color, alpha = 1, seed = 0) {
    if (nd >= ND) return;
    m4.compose(v.set(x, y + 0.07 + (nd % 40) * 0.0015, z), q.setFromAxisAngle(UP, yaw), s.set(sx, 1, sz)); decals.setMatrixAt(nd, m4);
    col.set(color); dA.setXYZW(nd, type, k, p, seed); dC.setXYZW(nd, col.r, col.g, col.b, alpha); nd++;
  }
  function lane(ax, y, az, bx, bz, half, k, color, alpha) { const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz); if (L > 0.1) decal(DECAL.lane, (ax + bx) / 2, y, (az + bz) / 2, half, L / 2, Math.atan2(dx, dz), k, 0, color, alpha); }
  function beam(ax, ay, az, bx, by, bz, r, color, alpha) {
    if (nb >= NB) return;
    d3.set(bx - ax, by - ay, bz - az); const L = d3.length(); if (L < 0.05) return;
    m4.compose(v.set(ax, ay, az), q.setFromUnitVectors(UP, d3.multiplyScalar(1 / L)), s.set(r, L, r)); beams.setMatrixAt(nb, m4);
    col.set(color); bC.setXYZW(nb, col.r, col.g, col.b, BLOOD.has(color) ? -alpha : alpha); nb++;
  }
  function wall(x, y, z, r, h, color, alpha, gaps = 0, yaw = 0, half = 0) {
    if (nw >= NW) return;
    m4.makeScale(r, h, r).setPosition(x, y, z); walls.setMatrixAt(nw, m4); col.set(color); wC.setXYZW(nw, col.r, col.g, col.b, alpha); wG.setXYZW(nw, gaps, yaw, half, 0); nw++;
  }
  const rnd = (n) => { const t = Math.sin(n * 127.1) * 43758.5453; return t - Math.floor(t); };
  function boneBed(o) {
    const k = o.t / o.max, up = Math.min(1, (1 - k) * 9) * Math.min(1, k * 4), area = o.r * o.r - o.inner * o.inner, n = Math.min(70, Math.round(6 + area * 0.75));
    for (let i = 0; i < n && ns < NS; i++) {
      const a = i * 2.39996 + o.x, rr = Math.sqrt(o.inner * o.inner + area * ((i + 0.5) / n)) * 0.96, H = (1.1 + rnd(i + o.z) * 1.7) * up;
      e.set((rnd(i + 3.1) - 0.5) * 0.7, a, (rnd(i + 7.7) - 0.5) * 0.7); m4.compose(v.set(o.x + Math.sin(a) * rr, o.y - 0.1, o.z + Math.cos(a) * rr), q.setFromEuler(e), s.set(1.2, Math.max(0.01, H), 1.2));
      spikes.setMatrixAt(ns, m4); spikes.setColorAt(ns, col.set(o.color).lerp(new THREE.Color(0xd8c8a8), 0.72)); ns++;
    }
  }
  function bellAt(x, y, z, size, tilt) { if (ng >= NG) return; e.set(tilt, 0, tilt * 0.6); m4.compose(v.set(x, y, z), q.setFromEuler(e), s.setScalar(size)); bells.setMatrixAt(ng++, m4); }
  const shots = [];   // short beams that are not hazards (acolytes)
  return {
    beam(ax, ay, az, bx, by, bz, r, color, life, dark = false) { if (shots.length < 24) shots.push({ dark, ax, ay, az, bx, by, bz, r, color, t: life, max: life }); },
    /** zones: objective / sanctuary circles of rites and quests: {type, x, y, z, r, k, color, pillar} */
    update(dt, h, { circles = [], mobs = null, zones = [] } = {}) {
      uT.value = (uT.value + dt) % 1000; nd = nb = nw = ns = ng = 0;
      for (const z of zones) { decal(z.type, z.x, z.y, z.z, z.r, z.r, 0, z.k ?? 0, z.p ?? 0, z.color, z.alpha ?? 1, z.x); if (z.pillar) beam(z.x, z.y, z.z, z.x, z.y + 26, z.z, z.pillar, z.color, 0.3); }
      for (const o of h.pools) { const life = Math.min(1, o.t / 0.5, (o.max - o.t) / 0.3 + 0.2); decal(DECAL.pool, o.x, o.y, o.z, o.r, o.r, 0, life, o.pull ? 1 : 0, o.color, 1, o.x + o.z); }
      for (const n of h.novas) {
        const k = 1 - n.t / n.max; decal(DECAL.disc, n.x, n.y, n.z, n.r, n.r, 0, k, 0, n.color, 0.55, 3);
        for (const [x, z, r] of n.safe) { decal(DECAL.safe, x, n.y + 0.05, z, r, r, 0, k, 0, 0xffe2a0); beam(x, n.y, z, x, n.y + 22, z, r * 0.5, 0xffd890, 0.22 + 0.1 * Math.sin(uT.value * 6)); }
      }
      for (const r of h.rings) {
        const k = 1 - Math.max(0, r.t) / r.max; decal(DECAL.disc, r.x, r.y, r.z, r.r, r.r, 0, k, r.inner / r.r, r.color ?? 0xff4a28, 1, r.x);
        if (r.vis === 'bell') bellAt(r.x, r.y + Math.max(0, r.t) ** 2 * 22, r.z, r.r * 0.55, Math.sin(uT.value * 5) * 0.12 * Math.min(1, r.t));
        else if (r.vis === 'meteor' && r.t < 0.75) { const y = r.y + r.t * 34, x = r.x + r.t * 9; beam(x, y, r.z, x + 2.2, y + 8, r.z, 0.42, r.color ?? 0xff7a30, 0.95); }
        else if (r.vis === 'lance') beam(r.x, r.y, r.z, r.x, r.y + 34, r.z, 0.1 + 0.12 * k, r.color ?? 0xffe9a0, 0.25 + 0.4 * k);
      }
      for (const l of h.lines) if (l.width >= 0.1) { const k = 1 - l.t / l.max; lane(l.ax, Math.min(l.ay, l.by) - 1, l.az, l.bx, l.bz, l.width, k, l.color === 0xffe9a0 || l.color === 0xfff3c0 ? 0xffb040 : l.color, 1); beam(l.ax, l.ay, l.az, l.bx, l.by, l.bz, 0.05 + 0.08 * k, l.color, 0.2 + 0.5 * k); }
      for (const c of h.cones) decal(DECAL.cone, c.x, c.y, c.z, c.r, c.r, c.yaw, 1 - c.t / c.max, c.half, c.color);
      for (const w of h.shocks) wall(w.x, w.y - 0.05, w.z, w.r, w.gaps ? 3.4 : 1.15, w.color, Math.min(1, (w.maxR - w.r) / 3 + 0.15), w.gaps, w.gapYaw, w.gapHalf);
      for (const o of h.sweeps) { const n = o.now; if (!n) continue; const c = o.color ?? 0xff3030; lane(n.x, 0, n.z, n.bx, n.bz, n.warn ? 0.7 : 0.8, n.warn ? o.t / o.warn : 1, c, n.warn ? 0.9 : 0.5); if (n.warn) beam(n.x, n.y, n.z, n.bx, n.by, n.bz, 0.1, c, 0.5); else beam(n.x, n.y, n.z, n.bx, n.by, n.bz, 0.5 + 0.06 * Math.sin(uT.value * 40), c, 1); }
      for (const o of h.vis) {
        const k = o.t / o.max;
        if (o.k === 'beam') beam(o.ax, o.ay, o.az, o.bx, o.by, o.bz, o.r * (0.25 + 0.75 * Math.sqrt(k)), o.color, Math.min(1, k * 1.6));
        else if (o.k === 'bone') boneBed(o);
        else if (o.k === 'bell') bellAt(o.x, o.y - (1 - Math.min(1, k * 2.5)) * 2.6, o.z, o.r * 0.55, 0.1);
        else if (o.k === 'cone') decal(DECAL.cone, o.x, o.y, o.z, o.r, o.r, o.yaw, 1, o.half, o.color, k * 1.4);
        else if (o.k === 'flash') decal(DECAL.flash, o.x, o.y, o.z, o.r, o.r, 0, k, o.inner / o.r, o.color, 0.8);
      }
      for (const [x, y, z, r, k] of circles) decal(DECAL.disc, x, y, z, r, r, 0, k, 0, 0xff3a22, 0.9, x);
      if (mobs) for (const m of mobs.list) if (m.active && m.type === 'acolyte' && m.state === 'windup') {   // the runway on the floor fills up, the tether above it thickens
        const k = Math.min(1, m.t / 0.95), w = 0.09 + 0.17 * k * k + 0.02 * Math.sin(uT.value * 30 + m.i); lane(m.x, m.y, m.z, m.aimX, m.aimZ, 0.8, k, 0xb01038, 0.75);
        beam(m.x, m.y + 2, m.z, m.aimX, m.aimY, m.aimZ, w, 0xc80c30, -(0.45 + 0.5 * k)); }
      for (let i = shots.length - 1; i >= 0; i--) { const o = shots[i]; if ((o.t -= dt) <= 0) { shots.splice(i, 1); continue; } const k = o.t / o.max; beam(o.ax, o.ay, o.az, o.bx, o.by, o.bz, o.r * (0.3 + 0.7 * k), o.color, o.dark ? -Math.min(1, k * 1.5) : k); }
      const flush = (m, n, ...at) => { m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.needsUpdate = true; for (const a of at) if (a) a.needsUpdate = true; } };
      flush(decals, nd, dA, dC); ghost.count = nd; ghost.visible = nd > 0; flush(beams, nb, bC); flush(walls, nw, wC, wG); flush(spikes, ns, spikes.instanceColor); flush(bells, ng);
    },
    reset() { shots.length = 0; },
  };
}
