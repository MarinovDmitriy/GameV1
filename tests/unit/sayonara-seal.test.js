import test from 'node:test'; import assert from 'node:assert/strict';
import { sealGeometry } from '../../src/combat/sayonaraSealGeometry.js';
test('15 thin petals remain in the verified cylinder-local longitudinal bounds',()=>{
 const {positions,cores}=sealGeometry();assert.equal(cores.length,15);assert.equal(positions.length,15*12*9);
 for(let i=0;i<positions.length;i+=3){const r=Math.hypot(positions[i],positions[i+1]);assert.ok(r>=0.0266&&r<=0.02731);assert.ok(Math.abs(positions[i+2])<=0.0301);}
 for(const [start,end] of cores)assert.equal(end-start,36);
});
test('petal triangles face out and have positive area',()=>{
 const {positions:p}=sealGeometry();
 for(let i=0;i<p.length;i+=9){const ax=p[i+3]-p[i],ay=p[i+4]-p[i+1],az=p[i+5]-p[i+2],bx=p[i+6]-p[i],by=p[i+7]-p[i+1],bz=p[i+8]-p[i+2];const x=ay*bz-az*by,y=az*bx-ax*bz;assert.ok(x*p[i]+y*p[i+1]>0);}
});
