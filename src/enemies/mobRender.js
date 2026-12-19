// Instanced rendering of mobs: per type × variant one body mesh (vertex colours × instance tint) + one glow mesh (instance accent).
// Animation is transform-only: spawn rise, run bob, windup lean, hit flash, death shrink/sink.
import * as THREE from 'three';
import { MOB_MESH, buildMobGeometry } from './meshes.js';
import { MAX_MOBS } from './mobs.js';
import { AFFIXES } from '../data/enemies.js';

export function makeMobRender(scene) {
  const bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85, metalness: 0.05 });
  // Readability on dark stone: cool fresnel rim so silhouettes pop at any distance (one shader line, no extra pass)
  bodyMat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>',
      'float rim = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2);\n outgoingLight += vec3(0.62, 0.52, 0.85) * rim * 0.8 + diffuseColor.rgb * 0.08;\n#include <opaque_fragment>');
  };
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const sets = {};
  for (const type of Object.keys(MOB_MESH)) {
    sets[type] = [];
    for (let v = 0; v < (MOB_MESH[type].variants ?? 1); v++) {
      const g = buildMobGeometry(type, v);
      const body = new THREE.InstancedMesh(g.body, bodyMat, MAX_MOBS), glow = new THREE.InstancedMesh(g.glow, glowMat, MAX_MOBS);
      for (const im of [body, glow]) { im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_MOBS * 3), 3); im.frustumCulled = false; im.count = 0; scene.add(im); }
      sets[type].push({ body, glow, n: 0 });
    }
  }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  const c = new THREE.Color(), acc = new THREE.Color(), white = new THREE.Color(1, 1, 1), eliteC = new THREE.Color();
  let t = 0;
  return {
    update(dt, mobs) {
      t += dt;
      for (const type in sets) for (const set of sets[type]) set.n = 0;
      for (const m of mobs.list) {
        if (!m.active || m.custom) continue;   // bosses have their own renderer
        const vs = sets[m.type]; const set = vs[m.variant % vs.length];
        let y = m.y, sc = m.scale, lean = 0, squash = 1;
        if (m.state === 'spawn') y -= m.height * Math.max(0, m.spawnT / 0.6);
        else if (m.state === 'dead') { const k = Math.max(0, m.dieT / 0.28); sc *= 0.4 + 0.6 * k; y -= (1 - k) * 0.4; }
        else {
          const spd = Math.hypot(m.vx, m.vz);
          if (m.type === 'acolyte') y += Math.sin(t * 2.2 + m.i) * 0.12;
          else y += Math.abs(Math.sin(t * (m.type === 'ghoul' ? 11 : 5) + m.i)) * Math.min(1, spd / 4) * (m.type === 'ghoul' ? 0.1 : 0.06);
          if (m.state === 'windup') { lean = -0.25 * Math.min(1, m.t / 0.3); squash = 1 - 0.06 * Math.min(1, m.t / 0.3); }
          else if (m.state === 'recover' && m.t < 0.15) lean = 0.3;
          else lean = Math.min(0.18, spd * 0.025);
        }
        q.setFromEuler(e.set(lean, m.yaw, 0, 'YXZ'));
        m4.compose(p.set(m.x, y, m.z), q, s.set(sc, sc * squash, sc));
        const i = set.n++;
        set.body.setMatrixAt(i, m4); set.glow.setMatrixAt(i, m4);
        // body tint: elite colour wash, hit flash to white
        c.setScalar(m.tint);
        if (m.elite) { eliteC.set(m.eliteColor ?? 0xffffff); c.lerp(eliteC, 0.45); }
        if (m.hitFlash > 0) c.lerp(white, m.hitFlash * 0.8);
        set.body.setColorAt(i, c);
        const pal = MOB_MESH[m.type].accents; acc.set(pal[m.accent % pal.length]);
        const flare = m.state === 'windup' ? 1.6 + Math.sin(t * 30) * 0.4 : m.state === 'dead' ? 2 : 1;
        set.glow.setColorAt(i, acc.multiplyScalar(flare));
      }
      for (const type in sets) for (const set of sets[type]) for (const im of [set.body, set.glow]) {
        im.count = set.n; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true;
      }
    },
  };
}
