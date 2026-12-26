import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRun, maxHp } from '../../src/progression/run.js';
import { makeSkills, tickSkills, waveArt, waveCooldown } from '../../src/combat/skills.js';
import { weaponArt } from '../../src/combat/swordArt.js';
import { weaponHunt } from '../../src/combat/hunt.js';
import { makeMarks, plant, DUEL } from '../../src/combat/judge.js';
import { FLIGHT } from '../../src/combat/ascent.js';
import { INVITATION } from '../../src/combat/invitation.js';
import { drawInvitation } from '../../src/combat/invitationFx.js';

const body = (i, x, opts = {}) => ({ i, x, y: 0, z: 0, height: 1.8, radius: .5, active: true, state: 'move', gen: 1, hp: 1e6, ...opts });
function rig(gun = 'sayonara', blade = 'unburied', bodies = []) {
  const run = makeRun('requiem', 1); run.loadout = {1: gun, 2: blade}; run.slot = 2; run.hp = 20;
  const marks = makeMarks(), sk = makeSkills(), visual = [], waveHits = [];
  const ctx = {run, marks, player: {x:0,y:0,z:0}, mobs: {near: () => bodies}, damageMob(m,d) {m.hp -= d; waveHits.push(m.i);}, setWorldScale() {}, fx: {invitation(...args){visual.push(args)}, wave(){visual.push('wave')}}};
  return {run,marks,sk,visual,waveHits,ctx,cast(input = {wave:true}, dt = 1/60){tickSkills(sk,dt,input,ctx)}};
}

test('SAYONARA owns only wave; The Unburied retains both skills with either weapon held', () => {
  const f = rig(); for (const slot of [1,2]) {f.run.slot=slot; assert.equal(waveArt(f.run), INVITATION); assert.equal(weaponArt(f.run).slot, 2); assert.equal(weaponHunt(f.run).slot, 2);}
  f.run.loadout[1]='victoria'; assert.equal(waveArt(f.run),FLIGHT); f.run.loadout[1]='sayo'; assert.equal(waveArt(f.run),null); assert.equal(weaponArt(f.run).slot,2);
});

test('invitation keeps wave healing, damage and cooldown; only existing eligible petals grow', () => {
  const a=body(1,2), b=body(2,4), c=body(3,40), d=body(4,5), e=body(5,6);
  const f=rig('sayonara','unburied',[a,b,c,d,e]); plant(f.marks,a,14); plant(f.marks,c,3); plant(f.marks,d,9); d.gen++; plant(f.marks,e,DUEL.max);
  const hp=f.run.hp; f.cast(); assert.equal(f.marks.map.get(a).n,15); assert.equal(f.marks.map.has(b),false); assert.equal(f.marks.map.get(c).n,3); assert.equal(f.marks.map.get(d).gen,1); assert.equal(f.marks.map.get(e).n,15);
  assert.deepEqual(f.waveHits,[1,2,4,5]); assert.ok(Math.abs(f.run.hp-hp-maxHp(f.run)*.012*4)<1e-6); assert.equal(f.sk.waveCd,waveCooldown(f.run)); assert.deepEqual(f.visual[0][5],[a]); assert.equal(f.run.slot,2);
});

test('echo heals but does not add petals, swap does not reset cooldown', () => {
  const a=body(1,2), f=rig('sayonara','unburied',[a]); plant(f.marks,a,3); f.run.stats.waveEcho=2; f.cast(); assert.equal(f.marks.map.get(a).n,5); const hp=f.run.hp;
  f.run.slot=1; f.cast({wave:true}, .51); f.cast({}, .5); assert.equal(f.marks.map.get(a).n,5); assert.ok(f.run.hp>hp); assert.equal(f.visual.length,3); assert.equal(f.visual[1][5].length,0); assert.ok(f.sk.waveCd>0);
});

test('bounded eight targets, linked part cannot amplify twice', () => {
  const bodies=Array.from({length:12},(_,i)=>body(i,i+1)), part=body(100,1,{linkTo:bodies[0]}); const f=rig('sayonara','unburied',[part,...bodies]); for(const m of bodies)plant(f.marks,m,1); f.cast(); assert.equal(f.marks.map.get(bodies[0]).n,3); assert.equal(bodies.filter(m=>f.marks.map.get(m).n>1).length,8);
});

test('default wave remains available, for the other guns', () => {
  const a=body(1,2), f=rig('sayo','unburied',[a]); plant(f.marks,a,3); f.cast(); assert.deepEqual(f.visual,['wave']); assert.equal(f.marks.map.get(a).n,3);
});

test('invitation visual has bounded particles and lines', () => {
 const counts={line:0,emit:0}, fx={line(){counts.line++},emit(){counts.emit++}}; drawInvitation(fx,0,0,0,15,1,Array.from({length:100},(_,i)=>({x:i,y:1,z:2,mark:true}))); assert.equal(counts.line,44); assert.equal(counts.emit,56);
});

test('wave and sword art can both be used without writing into the other cooldown', () => {
 const a=body(1,2), f=rig('sayonara','unburied',[a]); plant(f.marks,a,2); let arts=0; f.ctx.art=()=>{arts++; return true;}; f.cast({wave:true,sande:true}); assert.equal(arts,1); assert.equal(f.marks.map.get(a).n,4); assert.ok(f.sk.sandeCd>0 && f.sk.waveCd>0); assert.equal(f.sk.artT,2.4);
});

 test('Frenzy and automatic casts cannot create marks every frame; base wave still fires',()=>{const a=body(1,2),f=rig('sayonara','unburied',[a]);plant(f.marks,a,1);f.run.noCdT=5;f.run.stats.cursed_heresy=1;for(let i=0;i<30;i++)f.cast({},1/60);assert.equal(f.marks.map.get(a).n,3);assert.equal(f.waveHits.length,30);for(let i=0;i<15;i++)f.cast({},1/60);assert.equal(f.marks.map.get(a).n,5);});
