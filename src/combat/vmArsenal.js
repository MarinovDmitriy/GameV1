// Moving parts of the v0.16 guns (Blender models, tools/blender/{rail,beam,harpoon,cinder,hexnail,carillon}.py):
//   Longinus   haloes light up one after another and spin up with the charge, the lance draws back, thrusts on release
//   Monstrance the living eye looks about, sun-blades fold open and wheel round while the beam burns
//   Leviathan  the lance leaves the jaws, the reel pays out rope, then winds the lance home (a thump when it seats)
//   Cinderhail the ember grate flares on the shot, cools, and draws breath as the pump works
//   Hexnail / Carillon  nails and bells: small secondary motion on top of the shared hammer + cylinder code
// One extra light, one halo sprite and one Points draw are shared by all of them. No per-frame allocations.
import * as THREE from 'three';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => x * x * (3 - 2 * x);
const NP = 26;

function haloTexture() {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), m = S / 2;
  g.globalCompositeOperation = 'lighter';
  const rg = g.createRadialGradient(m, m, 0, m, m, m);
  rg.addColorStop(0, 'rgba(255,255,255,0.95)'); rg.addColorStop(0.12, 'rgba(255,255,255,0.5)'); rg.addColorStop(0.4, 'rgba(255,255,255,0.12)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rg; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, len = m * (i % 2 ? 0.55 : 0.98), w = i % 2 ? 1.6 : 2.4;
    g.save(); g.translate(m, m); g.rotate(a); const gr = g.createLinearGradient(0, 0, len, 0); gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, -w); g.lineTo(len, 0); g.lineTo(0, w); g.fill(); g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function makeArsenalAnim(scene) {
  const hasDom = typeof document !== 'undefined';
  const light = new THREE.PointLight(0xffc060, 0, 1.1, 1.8); scene.add(light);
  const haloMat = new THREE.SpriteMaterial({ map: hasDom ? haloTexture() : null, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, color: 0xffffff });
  const halo = new THREE.Sprite(haloMat); halo.visible = false; halo.renderOrder = 3; scene.add(halo);
  // motes: drawn into the lance head while it charges, thrown off the beam's lens, sparks rising from the ember grate
  const pPos = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3), pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pPos, 3).setUsage(THREE.DynamicDrawUsage)); pg.setAttribute('color', new THREE.BufferAttribute(pCol, 3).setUsage(THREE.DynamicDrawUsage));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.011, map: hasDom ? haloMat.map : null, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  pts.frustumCulled = false; pts.visible = false; pts.renderOrder = 3; scene.add(pts);
  const mote = Array.from({ length: NP }, () => ({ t: 1, life: 1, p: new THREE.Vector3(), v: new THREE.Vector3(), c: new THREE.Color(), pull: 0 }));
  let nextM = 0, moteT = 0;
  // taut line while the harpoon is out
  const lineGeo = new THREE.CylinderGeometry(0.0026, 0.0014, 1, 6); lineGeo.translate(0, 0.5, 0);
  const line = new THREE.Mesh(lineGeo, new THREE.MeshStandardMaterial({ color: 0x9a7a4c, roughness: 0.85 })); line.visible = false; line.frustumCulled = false; scene.add(line);

  const A = { cur: null, id: null, k: 0, ks: 0, focus: 0, firing: false, open: 0, shotT: 9, flare: 0, t: 0, out: 0, outRate: 1.5, lookT: 0, lookX: 0, lookY: 0, eyeX: 0, eyeY: 0, spin: 0, home: true, coal: 0.4 };
  const v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), ZERO = new THREE.Vector3();

  // give a node its own copy of the glowing materials, so parts can be lit one by one
  function ownGlow(node) {
    const list = [];
    node?.traverse((o) => { if (o.isMesh && ['holy', 'coal', 'amber'].includes(o.material.name)) { const m = o.material.clone(); m.name = o.material.name; m.onBeforeCompile = o.material.onBeforeCompile; o.material = m; list.push(m); } });
    return list;
  }
  function ownMats(node, name) {
    const list = []; node?.traverse((o) => { if (o.isMesh && o.material.name === name) { o.material = o.material.clone(); o.material.name = name; o.material.emissive.setHex(0xffa030); o.material.emissiveIntensity = 0; list.push(o.material); } });
    return list;
  }
  const GOLD = 0xffc060;
  function setup(cur) {
    const P = cur.parts, R = {};
    if (cur.arsenal === 'rail') {
      R.rings = []; for (let i = 0; P[`ring${i}`]; i++) R.rings.push({ o: P[`ring${i}`], m: ownGlow(P[`ring${i}`]), g: ownMats(P[`ring${i}`], 'gold'), a: 0, lv: 0 });
      R.spear = P.spear; R.spearZ = P.spear.position.z; R.nail = ownGlow(P.spear);
    } else if (cur.arsenal === 'beam') {
      const crown = new THREE.Group(); crown.position.copy(P.eye.position); P.eye.parent.add(crown); R.crown = crown; R.rays = [];
      for (let i = 0; P[`ray${i}`]; i++) {
        const o = P[`ray${i}`]; o.position.sub(crown.position); crown.add(o);
        const d = new THREE.Vector3(o.position.x, o.position.y, 0).normalize();
        R.rays.push({ o, q0: o.quaternion.clone(), ax: d.clone().cross(new THREE.Vector3(0, 0, -1)).normalize(), m: ownGlow(o), long: i % 2 === 0 });
      }
      R.eye = P.eye; R.wheel = P.wheel; R.glow = ownGlow(P.eye); P.eye.rotation.order = 'YXZ';
    } else if (cur.arsenal === 'harpoon') { R.lance = P.lance; R.lanceZ = P.lance.position.z; R.drum = P.drum; R.hammer = P.hammer; }
    else if (cur.arsenal === 'cinder') { R.pump = P.pump; R.pumpZ = P.pump?.position.z ?? 0; R.hammer = P.hammer; R.coal = ownGlow(cur.pivot); R.grate = P.grate; }
    cur.ars = R;
  }
  function spawn(at, vel, col, life, pull = 0) {
    const m = mote[nextM]; nextM = (nextM + 1) % NP;
    m.p.copy(at); m.v.copy(vel); m.c.setHex(col); m.life = life; m.t = 0; m.pull = pull;
  }
  const glow = (list, k) => { for (const m of list) m.emissiveIntensity = k; };

  return {
    equip(cur) {
      A.cur = cur?.arsenal ? cur : null; A.id = cur?.arsenal ?? null;
      A.k = A.ks = A.focus = A.open = A.flare = 0; A.firing = false; A.shotT = 9; A.out = 0; A.home = true; A.coal = 0.4;
      light.intensity = 0; halo.visible = false; line.visible = false; for (const m of mote) m.t = m.life;
      if (A.cur && !cur.ars) setup(cur);
    },
    setCharge(k) { A.k = clamp01(k || 0); },
    setFocus(k, firing) { A.focus = clamp01(k || 0); if (firing != null) A.firing = !!firing; },
    shot(weapon) {
      if (!A.cur) return;
      A.shotT = 0; A.flare = A.id === 'rail' ? 0.45 + 0.55 * Math.max(A.ks, A.k) : 1;
      if (A.id === 'harpoon') { A.out = 1; A.home = false; A.outRate = Math.max(1.3, (weapon?.rate ?? 1.5) * 1.12); A.spin = 46; }
    },
    update(cur, g, dt, st, pulse) {
      A.t += dt; A.shotT += dt;
      if (!A.cur || cur !== A.cur) { light.intensity = 0; halo.visible = pts.visible = line.visible = false; return; }
      const R = cur.ars, id = A.id, mz = cur.muzzles[0];
      let hK = 0, hS = 0.1, hC = 0xffd080, lK = 0, lC = 0xffc060; let hAt = mz;
      if (id === 'rail') {
        A.ks += (A.k - A.ks) * Math.min(1, dt * (A.k > A.ks ? 22 : 9));
        A.flare = Math.max(0, A.flare - dt * 2.4);
        const n = R.rings.length, full = A.ks > 0.985;
        for (let i = 0; i < n; i++) {
          const r = R.rings[i], lv = smooth(clamp01(A.ks * (n + 0.6) - i));
          // after the shot the light runs off the muzzle end first
          const fl = A.flare * clamp01(1.4 - (A.shotT * 9 - (n - 1 - i)) * 0.5);
          r.lv += (Math.max(lv, fl) - r.lv) * Math.min(1, dt * 26);
          r.a += dt * (i % 2 ? -1 : 1) * (0.12 + 7.5 * r.lv * r.lv);
          r.o.rotation.z = r.a; r.o.scale.setScalar(1 + 0.07 * r.lv);
          for (const m of r.g) { m.color.setHex(GOLD).multiplyScalar(0.34 + 0.66 * r.lv); m.emissiveIntensity = 0.5 * r.lv; }   // unlit haloes are dull old gold
          glow(r.m, 0.03 + 3.6 * r.lv * (full ? 0.85 + 0.25 * Math.sin(A.t * 30 + i) : 1));
        }
        // lance: drawn back like a crossbow bolt, trembles when full, leaps out on the shot
        const th = A.shotT < 0.05 ? A.shotT / 0.05 : Math.max(0, 1 - (A.shotT - 0.05) / 0.34);
        R.spear.position.z = R.spearZ + 0.05 * smooth(A.ks) - 0.105 * smooth(clamp01(th)) * (A.shotT < 1 ? 1 : 0) + (full ? Math.sin(A.t * 95) * 0.0008 : 0);
        R.spear.rotation.z += dt * A.ks * 1.4;
        glow(R.nail, 0.35 + 3 * Math.max(A.ks * A.ks, A.flare));
        hK = Math.max(A.ks * A.ks * 0.85, A.flare * 0.8); hS = 0.09 + 0.2 * hK; lK = 1.5 * Math.max(A.ks, A.flare);
        if (full) { g.position.x += (Math.random() - 0.5) * 0.0022; g.position.y += (Math.random() - 0.5) * 0.0022; }
        g.position.z += 0.022 * smooth(A.ks); g.rotation.x -= 0.018 * smooth(A.ks);   // braced into the shoulder
        moteT -= dt;
        if (A.ks > 0.12 && moteT <= 0) {
          moteT = 0.05 - 0.028 * A.ks; g.updateMatrixWorld(true); mz.getWorldPosition(v);
          const a = Math.random() * 6.28, r = 0.1 + Math.random() * 0.08; w.set(Math.cos(a) * r, Math.sin(a) * r, (Math.random() - 0.2) * 0.12).add(v);
          spawn(w, ZERO, 0xffd890, 0.34, 1);
        }
      } else if (id === 'beam') {
        const on = A.firing || st.firing > 0;
        A.open += ((on ? 1 : 0) - A.open) * Math.min(1, dt * (on ? 13 : 4.5));
        A.ks += ((on ? A.focus : 0) - A.ks) * Math.min(1, dt * 8);
        const o = A.open;
        A.spin += dt * (0.22 + 1.6 * o + 7 * A.ks);
        R.crown.rotation.z = A.spin; R.wheel.rotation.z = -A.spin * 0.8;
        for (let i = 0; i < R.rays.length; i++) {
          const r = R.rays[i], oi = smooth(clamp01(o * 1.5 - (i % 6) * 0.08));
          const fold = (r.long ? 1.0 : 1.12) * (1 - oi) - 0.16 * A.ks * oi + 0.035 * Math.sin(A.t * 1.7 + i * 0.52) * (1 - o) + (o > 0.5 ? 0.03 * Math.sin(A.t * 38 + i * 2) * A.ks : 0);
          r.o.quaternion.copy(q.setFromAxisAngle(r.ax, fold)).multiply(r.q0);
          glow(r.m, 0.12 + 0.9 * o + 3.2 * A.ks);
        }
        // the eye: glances about (often back at its bearer), snaps forward when the light comes
        A.lookT -= dt;
        if (A.lookT <= 0) { A.lookT = 0.5 + Math.random() * 2.2; const back = Math.random() < 0.6; A.lookX = back ? 2.45 + Math.random() * 0.5 : (Math.random() - 0.3) * 1.8; A.lookY = back ? 0.18 + Math.random() * 0.2 : (Math.random() - 0.5) * 0.7; }
        const ek = Math.min(1, dt * (on ? 26 : 15));
        A.eyeX += ((on ? 0 : A.lookX) - A.eyeX) * ek; A.eyeY += ((on ? 0 : A.lookY) - A.eyeY) * ek;
        R.eye.rotation.y = A.eyeX + (on ? (Math.random() - 0.5) * 0.03 : 0); R.eye.rotation.x = A.eyeY;
        glow(R.glow, 0.45 + 0.12 * Math.sin(A.t * 2.1) + 1.5 * o + 2.4 * A.ks);
        hK = o * (0.55 + 0.45 * A.ks) * (0.92 + 0.08 * Math.sin(A.t * 47)); hS = 0.16 + 0.14 * A.ks + 0.05 * o; hC = A.ks > 0.6 ? 0xffe0a0 : 0xffb84a; lK = 0.25 + o * (1.2 + 1.8 * A.ks); lC = 0xffa840;
        if (on) { const j = 0.0008 + 0.0016 * A.ks; g.position.x += (Math.random() - 0.5) * j; g.position.y += (Math.random() - 0.5) * j; g.position.z += 0.012 * o; }
        moteT -= dt;
        if (o > 0.5 && moteT <= 0) { moteT = 0.05; g.updateMatrixWorld(true); mz.getWorldPosition(v); const a = Math.random() * 6.28, s = 0.12 + Math.random() * 0.22; w.set(Math.cos(a) * s, Math.sin(a) * s + 0.05, -0.1 * Math.random()); spawn(v, w, 0xffc050, 0.35 + Math.random() * 0.25); }
      } else if (id === 'harpoon') {
        const r0 = A.out; A.out = Math.max(0, A.out - dt * A.outRate);
        const r = A.out, gone = r > 0.5;
        // reel: pays out at the shot, drags to a stop, then winds the lance back in
        if (r > 0.62) A.spin = Math.max(0, A.spin - dt * 70); else if (r > 0.04) A.spin += (-24 - A.spin) * Math.min(1, dt * 12); else A.spin *= Math.max(0, 1 - dt * 14);
        R.drum.rotation.x -= A.spin * dt;
        R.lance.visible = !gone;
        const b = gone ? 1 : r / 0.5;
        R.lance.position.z = R.lanceZ - 1.9 * b * b; R.lance.rotation.z = b * 1.2;
        if (!A.home && r0 > 0 && r <= 0.02) { A.home = true; pulse(0.03, 0.035, 0.02); }   // seats with a thump
        R.hammer.rotation.x = -0.75 * smooth(clamp01(r > 0.35 ? 1 : r / 0.35));
        if (r > 0.02) { const t = smooth(clamp01(Math.min(1, (1 - r) * 5)) ) * clamp01(r * 4); g.rotation.z += 0.09 * t; g.position.y -= 0.01 * t; }
        line.visible = r > 0.08;
        if (line.visible) {
          g.updateMatrixWorld(true); R.drum.getWorldPosition(v); v.y += 0.03; w.set(v.x * 0.35, v.y * 0.3, -3.2); w.lerp(v, r > 0.5 ? 0 : 1 - r / 0.5 - 0.0);
          mz.getWorldPosition(w); w.z -= 0.35 + 2.4 * b; w.x *= 0.7; w.y *= 0.8;
          line.position.copy(v); w.sub(v); line.scale.set(1, w.length(), 1); line.quaternion.setFromUnitVectors(UP, w.normalize());
        }
      } else if (id === 'cinder') {
        A.flare = Math.max(0, A.flare - dt * 1.5);
        const breathe = 0.42 + 0.1 * Math.sin(A.t * 1.9) + 0.05 * Math.sin(A.t * 7.3);
        A.coal += (Math.max(breathe, A.flare * 2.6) - A.coal) * Math.min(1, dt * (A.flare > 0.5 ? 30 : 6));
        glow(R.coal, A.coal * (0.94 + Math.random() * 0.06));
        // pump: back and forward after the shot, hammer re-cocks on the back stroke
        const p = clamp01((A.shotT - 0.13) / 0.36), s = A.shotT < 0.13 ? 0 : Math.sin(Math.PI * p);
        if (R.pump) R.pump.position.z = R.pumpZ + s * 0.062;
        if (R.hammer) R.hammer.rotation.x = -0.75 * smooth(clamp01(A.shotT < 0.13 ? 1 : 1 - p * 2));
        g.rotation.z += s * 0.13; g.rotation.x += s * 0.045; g.position.y -= s * 0.012;
        lK = 0.06 + A.coal * 0.26; lC = 0xff6a20; hAt = R.grate ?? mz; hK = clamp01(A.coal * 0.2); hS = 0.16; hC = 0xff5a18;
        moteT -= dt;
        if (moteT <= 0) { moteT = A.flare > 0.2 ? 0.03 : 0.22; g.updateMatrixWorld(true); (R.grate ?? mz).getWorldPosition(v); v.x += (Math.random() - 0.5) * 0.05; v.z += (Math.random() - 0.5) * 0.09; v.y += 0.02;
          w.set((Math.random() - 0.5) * 0.06, 0.1 + Math.random() * 0.14, 0.02); spawn(v, w, A.flare > 0.2 ? 0xffa040 : 0xff6018, 0.5 + Math.random() * 0.5); }
      }
      // shared glow
      if (hK > 0.01) {
        g.updateMatrixWorld(true); hAt.getWorldPosition(v); halo.position.copy(v); halo.scale.set(hS, hS, 1); haloMat.color.setHex(hC).multiplyScalar(hK); haloMat.rotation += dt * 0.6; halo.visible = true;
      } else halo.visible = false;
      light.intensity = lK; if (lK > 0) { light.color.setHex(lC); hAt.getWorldPosition(v); light.position.copy(v).multiplyScalar(0.86); light.position.y += 0.05; }
      let any = false;
      for (let i = 0; i < NP; i++) {
        const m = mote[i]; let k = 0;
        if (m.t < m.life) {
          m.t += dt; any = true;
          if (m.pull) { mz.getWorldPosition(v); m.p.lerp(v, Math.min(1, dt * (3 + 16 * m.t / m.life))); } else { m.p.addScaledVector(m.v, dt); m.v.y += dt * 0.05; m.p.x += Math.sin(A.t * 9 + i) * 0.00035; }
          k = Math.sin(Math.PI * clamp01(m.t / m.life)) * 1.5;
        }
        pPos[i * 3] = m.p.x; pPos[i * 3 + 1] = m.p.y; pPos[i * 3 + 2] = m.p.z; pCol[i * 3] = m.c.r * k; pCol[i * 3 + 1] = m.c.g * k; pCol[i * 3 + 2] = m.c.b * k;
      }
      pts.visible = any; if (any) { pg.attributes.position.needsUpdate = true; pg.attributes.color.needsUpdate = true; }
    },
  };
}
