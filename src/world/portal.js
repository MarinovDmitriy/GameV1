// The Grand Bell portal: opens where a location's grand boss falls. Step in (□ / F) to travel to the next location.
import * as THREE from 'three';

export const PORTAL = { grandAt: 2, radius: 3.2, grandHp: 2 };   // the 2nd boss of every location is the grand one (the last location: its whole BELL.pack comes first)

export function makePortalRender(scene) {
  const g = new THREE.Group(); g.visible = false; scene.add(g);
  const ringM = new THREE.MeshBasicMaterial({ color: 0xffd77a, toneMapped: false });
  // vortex: spiral arms + noise in a shader, additive, colored like the destination; dark eye in the middle
  const vortexU = { uT: { value: 0 }, uC: { value: new THREE.Color(0xb07aff) }, uC2: { value: new THREE.Color(0xffd77a) } };
  const vortexM = new THREE.ShaderMaterial({ uniforms: vortexU, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform float uT; uniform vec3 uC; uniform vec3 uC2; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){
        vec2 p = vUv * 2. - 1.; float r = length(p); if (r > 1.) discard;
        float a = atan(p.y, p.x);
        float sw = a + 3.2 * log(r + 0.05) - uT * 2.4;                       // logarithmic spiral, flowing inward
        float arms = pow(0.5 + 0.5 * sin(sw * 4.), 3.);
        float turb = n(vec2(sw * 2., r * 6. - uT * 3.)) * 0.8 + n(vec2(a * 3., r * 14. + uT)) * 0.4;
        float edge = smoothstep(1., 0.82, r), eye = smoothstep(0.08, 0.38, r);
        float glow = (arms * 0.9 + turb * 0.5) * edge * eye + smoothstep(0.75, 0.98, r) * edge * 1.4;
        vec3 col = mix(uC, uC2, smoothstep(0.55, 1., r)) * glow;
        col += uC2 * pow(1. - abs(r - 0.92) * 9., 3.) * step(abs(r - 0.92), 0.11) * 1.5;   // bright lip
        gl_FragColor = vec4(col, 1.);
      }` });
  const voidM = new THREE.MeshBasicMaterial({ color: 0x020005, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide });
  const beamM = new THREE.MeshBasicMaterial({ color: 0xffd77a, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.13, 8, 64), ringM); ring.position.y = 3; g.add(ring);
  const inner = new THREE.Mesh(new THREE.CircleGeometry(2.5, 48), voidM); inner.position.y = 3; g.add(inner);
  const vortex = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.2), vortexM); vortex.position.set(0, 3, 0.03); g.add(vortex);
  const swirls = [];
  const spikes = []; for (let i = 0; i < 12; i++) { const s = new THREE.Mesh(new THREE.ConeGeometry(0.09, i % 3 ? 0.55 : 1.1, 4), ringM); const a = (i / 12) * Math.PI * 2, R = i % 3 ? 2.85 : 3.1; s.position.set(Math.cos(a) * R, 3 + Math.sin(a) * R, 0); s.rotation.z = a - Math.PI / 2; g.add(s); spikes.push(s); }
  const base = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 0.3, 10), new THREE.MeshStandardMaterial({ color: 0x2a2228, roughness: 0.8, flatShading: true })); base.position.y = 0.15; g.add(base);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 2.4, 40, 16, 1, true), beamM); beam.position.y = 20; g.add(beam);
  let t = 0;
  return {
    setColor(hex) { vortexU.uC.value.set(hex); },
    update(dt, p, camX, camZ) {
      g.visible = !!p; if (!p) return;
      t += dt; const k = Math.min(1, (p.t ?? 1) / 1.2);
      g.position.set(p.x, p.y, p.z); g.scale.setScalar(0.2 + 0.8 * k);
      g.rotation.y = Math.atan2(camX - p.x, camZ - p.z);   // always faces the viewer
      vortexU.uT.value = t;
      ring.rotation.z = t * 0.3; spikes.forEach((s, i) => { s.scale.setScalar(1 + 0.15 * Math.sin(t * 4 + i)); });
      beamM.opacity = 0.12 + 0.06 * Math.sin(t * 2);
    },
  };
}
