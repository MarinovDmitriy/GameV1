// Fifteen inset petals on each existing drum. The cylinder's verified GLB bounds are
// x ±0.0264, y ±0.0258, z [-0.0484,0.0655]. Keep the relief thin and away from the grip.
// Only a single extra mesh per gun, no textures, no light sources or post-processing.
import * as THREE from 'three';
import { DUEL } from './judge.js';
import { sealGeometry } from './sayonaraSealGeometry.js';
const N = DUEL.max, gold = new THREE.Color(0x765530), asleep = new THREE.Color(0x230c11), awake = new THREE.Color(0xb3293d);
export function makeSayonaraSeal(drum) {
  if (!drum) return null;
  const { positions, cores } = sealGeometry(), colors = new Float32Array(positions.length);
  for(let k=0;k<colors.length;k+=3){colors[k]=gold.r;colors[k+1]=gold.g;colors[k+2]=gold.b;}
  for(const [start,end] of cores) for(let k=start;k<end;k+=3){colors[k]=asleep.r;colors[k+1]=asleep.g;colors[k+2]=asleep.b;}
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3).setUsage(THREE.DynamicDrawUsage)); geo.computeVertexNormals(); geo.computeBoundingSphere();
  const material = new THREE.MeshStandardMaterial({ name:'invitation_petals',vertexColors:true,metalness:0.46,roughness:0.42,emissive:0x280407,emissiveIntensity:0.12 });
  const mesh = new THREE.Mesh(geo,material); mesh.name='invitation-petal-relief'; mesh.userData.noSkin=true; drum.add(mesh);
  let last=-1;
  return { mesh, update(n,dt) {
    const count=Math.max(0,Math.min(N,Math.floor(Number.isFinite(n)?n:0)));
    if (count!==last) {
      const attr=geo.attributes.color; for (let i=0;i<N;i++) { const [start,end]=cores[i], color=i<count?awake:asleep;
        for (let k=start;k<end;k+=3) { attr.array[k]=color.r;attr.array[k+1]=color.g;attr.array[k+2]=color.b; } }
      attr.needsUpdate=true;last=count;
    }
    material.emissiveIntensity += (0.12+0.48*count/N-material.emissiveIntensity)*(1-Math.exp(-dt*9));
  } };
}
