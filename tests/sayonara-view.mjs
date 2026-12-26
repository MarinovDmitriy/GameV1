// Real built game, with frame-by-frame weapon/hand checks in desktop and handset framing.
import { createRequire } from 'node:module'; import { mkdirSync, writeFileSync } from 'node:fs'; import { resolve } from 'node:path'; import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright'); const out=resolve(process.argv[2]??'tests/out/sayonara'); mkdirSync(out,{recursive:true});
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']});const errs=[];
try {
 for(const [label,width,height] of [['desktop',800,450],['phone',780,360]]) {
  const p=await b.newPage({viewport:{width,height},hasTouch:label==='phone'});p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>{if(m.type()==='error'&&/shader|WebGL|THREE/i.test(m.text()))errs.push(m.text());});
  await p.addInitScript(()=>localStorage.setItem('lastbell.settings.v1',JSON.stringify({fov:120,scares:false,gfx:{preset:'low',picked:true}})));
  await p.goto('file://'+resolve('docs/index.html')); await p.waitForFunction(()=>window.__SAYO?.loop.fps>0,null,{timeout:120000});
  await p.evaluate(()=>{const G=window.__SAYO;G.startRun();G.run.hp=1e6;G.setGod(true);G.director.credits=-1e12;G.director.hordeT=1e9;G.omens.next=1e9;G.run.loadout[1]='sayonara';G.run.loadout[2]='unburied';G.run.slot=1;G.vm.equip('sayonara',true);});
  await p.waitForFunction(()=>window.__VM?.cur?.blooms?.length===2 && window.__VM.arms.ready && window.__VM.cur.armSockets?.R && window.__VM.cur.armSockets?.L,null,{timeout:120000});
  const frames=await p.evaluate(()=>{const G=window.__SAYO,V=G.vm,T=G.THREE,w={...G.WEAPONS.sayonara,id:'sayonara'},R=G.renderer,P={onGround:true,speedNow:0,bobT:0};const data=[],snap=(name)=>{
   const c=window.__VM.cur;assertFinite(c.group);const anchors=[];for(const side of ['R','L']){const socket=c.armSockets?.[side];if(!socket)throw Error('missing hand '+side);socket.updateWorldMatrix(true,false);const p=socket.getWorldPosition(new T.Vector3());if(![p.x,p.y,p.z].every(Number.isFinite))throw Error('nonfinite wrist');anchors.push(p.toArray());}
   const bg=V.scene.background;V.scene.background=new T.Color(0x4c4c54);R.clear();R.render(V.scene,V.camera);data.push({name,url:R.domElement.toDataURL('image/png'),anchors});V.scene.background=bg;};
   const assertFinite=o=>o.traverse(n=>{if(![...n.position.toArray(),...n.quaternion.toArray(),...n.scale.toArray()].every(Number.isFinite))throw Error('nonfinite transform '+n.name);});
   const step=n=>{for(let i=0;i<Math.round(n*60);i++)V.update(1/60,P,0,0,innerWidth/innerHeight);};
   step(3);snap('idle');V.shot(w,1);step(.055);snap('shot');step(.5);V.reload(w,w.reload,0,w.mag);step(.45);snap('reload-a');step(.35);snap('reload-b');V.reloadStop();step(.2);snap('cancel');
   for(const d of window.__VM.cur.drums)if(d.userData.rl0&&d.position.distanceTo(d.userData.rl0)>1e-6)throw Error('drum not seated');
   V.inspect();step(1.2);snap('inspect-a');step(1.4);snap('inspect-b');V.shot(w,2);step(.3);snap('inspect-cancel');
   step(1);V.invitation();step(.32);snap('invitation');step(.5);V.equip('unburied',true);step(.5);V.equip('sayonara',true);step(2);snap('swap');
   V.setPlace({dual:{x:8,y:5,z:7,fov:18}});step(.2);snap('wide');V.setPlace({dual:{x:-5,y:-4,z:-4,fov:-10}});step(.2);snap('narrow');V.setPlace({});
   return data;});
  for(const f of frames)writeFileSync(`${out}/${label}-${f.name}.png`,Buffer.from(f.url.split(',')[1],'base64'));
  console.log(label,frames.length,'frames, grip sockets finite, reload interruption seated'); await p.close();
 }
 assert.deepEqual(errs,[]);console.log('SAYONARA VIEW OK');
}finally{await b.close();}
