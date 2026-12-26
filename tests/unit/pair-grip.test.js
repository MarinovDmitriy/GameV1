import test from 'node:test'; import assert from 'node:assert/strict';
import { resetPairGrip, resetPairReload } from '../../src/combat/pairGrip.js';
const vector = (x,y,z) => ({x,y,z,copy(p){this.x=p.x;this.y=p.y;this.z=p.z;return this;}});
function setup(){ const wh={o:{rotation:{x:0},position:vector(4,2,1)},p0:vector(0,0,0)}; const sock=()=>({userData:{open:0.8,spin:true,show:true}});const drum={position:vector(0.03,0,0),userData:{rl0:vector(0,0,0)}};
return {hands:[{},{}],whirl:[wh, null],armSockets:{R:sock(),L:sock()},drums:[drum]};}
test('even zero-angle interrupted whirl restores translation and closes both hands',()=>{const p=setup();resetPairGrip(p);assert.equal(p.whirl[0].o.position.x,0);for(const s of ['R','L']){assert.equal(p.armSockets[s].userData.open,0);assert.equal(p.armSockets[s].userData.spin,false);assert.equal(p.armSockets[s].userData.show,true);}});
test('cancelled reload seats the cylinder and both hands; safe before rig loads',()=>{const p=setup();resetPairReload(p);assert.equal(p.drums[0].position.x,0);assert.equal(p.armSockets.L.userData.open,0);assert.doesNotThrow(()=>resetPairReload({hands:[{},{}]}));assert.doesNotThrow(()=>resetPairGrip(null));});
