// Cylinder-local geometry. Based on the checked SAYONARA asset (GLB cylinder node).
import { DUEL } from './judge.js';
export function sealGeometry() {
  const positions=[], cores=[];
  const point=(a,r,z)=>[Math.cos(a)*r,Math.sin(a)*r,z];
  const triangle=(a,b,c)=>positions.push(...a,...b,...c);
  for(let i=0;i<DUEL.max;i++) {
    const a=i*Math.PI*2/DUEL.max,r=0.02665;
    const outer=[point(a,r,-0.030),point(a+0.155,r,0.002),point(a,r,0.030),point(a-0.155,r,0.002)];
    const inner=[point(a,r+0.00035,-0.023),point(a+0.106,r+0.00045,0.002),point(a,r+0.00035,0.023),point(a-0.106,r+0.00045,0.002)];
    const center=point(a,r+0.00065,0.002);
    for(let j=0;j<4;j++){const k=(j+1)%4;triangle(outer[j],outer[k],inner[k]);triangle(outer[j],inner[k],inner[j]);}
    const start=positions.length; for(let j=0;j<4;j++)triangle(inner[j],inner[(j+1)%4],center); cores.push([start,positions.length]);
  }
  return {positions,cores};
}
