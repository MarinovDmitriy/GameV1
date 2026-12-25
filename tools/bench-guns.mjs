// Every strong gun in the real combat code: one boss, then a crowd of 14, at 55% and 90% of the time on target. node tools/bench-guns.mjs
const I = (p) => import('../src/' + p);
const {WEAPONS:W}=await I('data/weapons.js'),{makeRng}=await I('core/rng.js'),{makeRun}=await I('progression/run.js'),{makeMobs}=await I('enemies/mobs.js'),{makeCombat,tickCombat}=await I('combat/combat.js'),{makeWorld}=await I('world/collision.js');
// acc: share of the time the aim is on target; crowd: 14 bodies in a cone that respawn at once
function go(id,acc,crowd,sec=40){const run=makeRun('requiem',3),mobs=makeMobs(),r=makeRng(5);run.loadout[1]=id;run.slot=1;run.stats={};let sum=0,kills=0;const L=[];
 const put=(i)=>{const m=mobs.spawnCustom(crowd?{x:(i%5-2)*1.5,y:0,z:-6-((i/5)|0)*2.2,radius:.5,height:1.8,maxHp:1100,arm:0}:{x:0,y:0,z:-9,radius:1.4,height:3,maxHp:1e12,boss:true,arm:0});m.state='move';const x=m.x,z=m.z;L[i]={m,x,z,hp:m.hp};};
 for(let i=0;i<(crowd?14:1);i++)put(i);
 const q=[];const cb=makeCombat(),ctx={run,rng:makeRng(9),mobs,world:makeWorld([],60),eye:{x:0,y:1.6,z:0},yaw:0,pitch:-.05,fx:{},groundY:0,later(t,f){q.push([run.t+t,f])},onKill(){},firePool(){},spawnGhost(){},dashRefund(){}};
 let ph=0,on=true;for(let t=0;t<sec;t+=1/60){run.t+=1/60;if((ph-=1/60)<=0){on=r.next()<acc;ph=.25;ctx.pitch=on?-.05:.6;ctx.yaw=on&&crowd?(r.next()-.5)*.9:0;}
  const left=run.mag?.[id]??99;tickCombat(cb,1/60,{fire:true,cycle:false,reload:id==='sayonara'&&!cb.reload&&left<=9},ctx);for(let i=q.length;i--;)if(q[i][0]<=run.t)q.splice(i,1)[0][1]();mobs.update?.call&&0;
  for(let i=0;i<L.length;i++){const o=L[i];const h=o.m.state==='dead'||!o.m.active?0:o.m.hp;sum+=Math.max(0,o.hp-Math.max(0,h));o.hp=h;if(h<=0){kills++;o.m.active=false;put(i);}}}
 return [Math.round(sum/sec),kills];}
const out=[];for(const id in W){const w=W[id];if(w.kind==='melee'||(w.tier<4&&!['skullmg','pallbearer','absolver','autodafe'].includes(id)))continue;try{out.push([id,w.tier,go(id,.55,0)[0],go(id,.9,0)[0],go(id,.55,1).join('/'),go(id,.9,1).join('/')]);}catch(e){out.push([id,String(e).slice(0,80)])}}
console.log('id tier boss55 boss90 crowd55 crowd90');console.log(out.map(x=>x.join('  ')).join('\n'));
