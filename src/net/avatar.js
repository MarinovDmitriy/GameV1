// The partner, as seen by the other player: a vampire huntress in a long trench coat with a rifle (asset model),
// a small crimson sigil overhead so she reads at range. No rig — the stride is a vertex-shader shear of the legs/coat
// below the hips, plus body bob and lean; a fallen partner lies down, faded.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { assetBuffer } from '../core/assets.js';
import partnerGlb from '../assets/partner.glb';

const HEIGHT = 1.8, HIP = 0.5;   // HIP: fraction of the height where the stride shear fades out

export function makeAvatar(scene) {
  const g = new THREE.Group(); g.visible = false;
  const body = new THREE.Group(); g.add(body);
  const glow = new THREE.MeshBasicMaterial({ color: 0xff3048, transparent: true, opacity: 0.9, depthWrite: false });
  const sigil = new THREE.Mesh(new THREE.OctahedronGeometry(0.11), glow); sigil.position.y = 2.25; g.add(sigil);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.025, 4, 24), glow); ring.rotation.x = Math.PI / 2; ring.position.y = 0.05; ring.visible = false; g.add(ring);
  // stand-in until the GLB arrives: a dark silhouette of the same size
  const stub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.4, HEIGHT, 8), new THREE.MeshStandardMaterial({ color: 0x2a2428, roughness: 0.9 }));
  stub.position.y = HEIGHT / 2; body.add(stub);
  const U = { uPhase: { value: 0 }, uAmp: { value: 0 } };
  const mats = [];
  assetBuffer(partnerGlb).then((buf) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(buf, '', (gltf) => {
    const s = gltf.scene, box = new THREE.Box3().setFromObject(s), sz = box.getSize(new THREE.Vector3());
    const k = HEIGHT / sz.y;
    s.scale.setScalar(k); s.rotation.y = Math.PI; s.position.set((box.min.x + sz.x / 2) * k, -box.min.y * k, (box.min.z + sz.z / 2) * k);   // model faces +Z; the avatar looks down -Z
    const hip = (box.min.y + sz.y * HIP);   // in model units (the shader sees pre-scale positions)
    s.traverse((o) => {
      if (!o.isMesh) return;
      const m = o.material; if (m.map) { m.emissiveMap = m.map; m.emissive = new THREE.Color(0x6a5a5a); }   // readable in the dark naves
      m.transparent = false; m.alphaTest = 0; m.depthWrite = true; m.side = THREE.FrontSide; mats.push(m);
      m.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, U);
        sh.vertexShader = 'uniform float uPhase, uAmp;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          { float hip = ${hip.toFixed(4)}, below = clamp((hip - transformed.y) / ${(hip - box.min.y).toFixed(4)}, 0.0, 1.0);
            float side = smoothstep(-0.03, 0.03, transformed.x) * 2.0 - 1.0;   // left/right leg (the coat follows)
            float sw = sin(uPhase + (side > 0.0 ? 0.0 : 3.14159));
            transformed.z += sw * uAmp * below * ${(sz.y * 0.32).toFixed(4)};
            transformed.y += max(0.0, -cos(uPhase + (side > 0.0 ? 0.0 : 3.14159))) * uAmp * below * below * ${(sz.y * 0.05).toFixed(4)}; }`);
      };
      m.customProgramCacheKey = () => 'partner-stride';
      o.frustumCulled = false; o.castShadow = true;
    });
    body.remove(stub); body.add(s);
  }));
  scene.add(g);
  const s = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, t: 0, dead: null, ph: 0, sp: 0 };
  return {
    group: g,
    // target pose comes from the network; smooth towards it every frame
    update(dt, P) {
      if (!P || !P.present) { g.visible = false; return; }
      g.visible = true; s.t += dt;
      const k = Math.min(1, dt * 14), px = s.x, pz = s.z;
      if (Math.hypot(P.x - s.x, P.z - s.z) > 8) Object.assign(s, { x: P.x, y: P.y, z: P.z });
      s.x += (P.x - s.x) * k; s.y += (P.y - s.y) * k; s.z += (P.z - s.z) * k;
      let dy = P.yaw - s.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); s.yaw += dy * k; s.pitch += (P.pitch - s.pitch) * k;
      const v = dt > 0 ? Math.hypot(s.x - px, s.z - pz) / dt : 0;
      s.sp += (Math.min(1, v / 7) - s.sp) * Math.min(1, dt * 8);
      s.ph += dt * (4 + 6 * s.sp);
      const dead = !P.alive;
      U.uPhase.value = s.ph; U.uAmp.value = dead ? 0 : s.sp * 0.55;
      g.position.set(s.x, s.y, s.z); g.rotation.y = s.yaw;
      body.position.y = dead ? 0.2 : Math.abs(Math.sin(s.ph)) * 0.05 * s.sp;
      body.rotation.x = dead ? -Math.PI / 2 : -0.12 * s.sp + (P.firing ? Math.sin(s.t * 40) * 0.01 : 0);   // lean into the run
      sigil.rotation.y = s.t * 2; sigil.position.y = 2.25 + Math.sin(s.t * 2.5) * 0.06; sigil.visible = !dead;
      if (dead !== s.dead) {
        s.dead = dead;
        for (const mt of mats) { mt.transparent = dead; mt.opacity = dead ? 0.4 : 1; mt.depthWrite = !dead; }
        ring.visible = dead;
      }
    },
  };
}
