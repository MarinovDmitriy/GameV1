import test from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from 'three';
import { bloomGeometry, makeSayonaraBloom, canLilyScare } from '../../src/combat/sayonaraBloom.js';
import { DUEL, makeMarks, plant, tickMarks } from '../../src/combat/judge.js';
import { makeRun, magSize } from '../../src/progression/run.js';
import { WEAPONS } from '../../src/data/weapons.js';
import { CARDS } from '../../src/data/cards.js';
import { applyCard } from '../../src/progression/cards.js';
import { addShare, roundsOf, setRounds } from '../../src/combat/reload.js';
test('bloom stays entirely ahead of the grip, under 4000 vertices, same topology in both poses',()=>{
 for(const pale of [false,true]) {const g=bloomGeometry(pale);assert.equal(g.positions.length,g.open.length);assert.equal(g.positions.length,g.colors.length);assert.ok(g.positions.length/3<4000);assert.ok(g.indices.every(i=>i>=0&&i<g.positions.length/3));
 for(const p of [g.positions,g.open])for(let i=0;i<p.length;i+=3){assert.ok(p.slice(i,i+3).every(Number.isFinite));assert.ok(Math.abs(p[i])<.049);assert.ok(p[i+1]>.010&&p[i+1]<.105);assert.ok(p[i+2]<-.13&&p[i+2]>-.34);}}
});
test('real Three mesh morphs, separates skin visibility and preserves the original model',()=>{const root=new THREE.Group(),body=new THREE.Group();body.name='body';root.add(body);const old=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({name:'lily'}));body.add(old);const v=makeSayonaraBloom(root,true);v.setVisible(true);assert.equal(old.visible,false);v.update(.1,1,15,1,0,0,0);assert.ok(v.mesh.morphTargetInfluences[0]>.2);v.setVisible(false);assert.ok(old.visible&&!v.mesh.visible);});
test('inspection sting only on manual base inspection, opt-out and cooldown',()=>{const v={enabled:true,manual:true,base:true,ready:true,now:90,last:0,random:.1};assert.ok(canLilyScare(v));for(const k of ['enabled','manual','base','ready'])assert.ok(!canLilyScare({...v,[k]:false}));assert.ok(!canLilyScare({...v,now:74}));assert.ok(!canLilyScare({...v,random:.3}));});
test('Deep Chamber and magazine refills do not change petals, and each target keeps its own cap',()=>{const run=makeRun('requiem',1),w={...WEAPONS.sayonara,id:'sayonara'},card=CARDS.find(c=>c.id==='chamber');for(let i=0;i<2;i++)applyCard(run.stats,run.stacks,{card,id:card.id,value:.5,rarity:'gold'});assert.equal(magSize(run,w),60);const marks=makeMarks(),a={active:true,state:'move',gen:1,x:1,z:2},b={...a,x:2};plant(marks,a,30);plant(marks,b,7);setRounds(run,w,3);addShare(run,w,.5);assert.equal(roundsOf(run,w),33);assert.equal(marks.map.get(a).n,DUEL.max);assert.equal(tickMarks(marks,.1,false,[a,b]),7);});
