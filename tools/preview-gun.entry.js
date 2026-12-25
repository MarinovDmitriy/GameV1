// One gun in the hands and close by (bundled by tools/preview-gun.mjs).
import * as THREE from 'three';
import { makeViewmodelLayer } from '../src/combat/viewmodelLayer.js';
import { glbTemplate } from '../src/combat/vmGlb.js'; import { WEAPONS } from '../src/data/weapons.js';
import { loadSeraph } from '../src/combat/vmSeraph.js'; import { loadOvation } from '../src/combat/vmOvation.js';
import { SKIN } from '../src/combat/vmTime.js'; import { judged } from '../src/combat/judge.js';
const W = innerWidth, H = innerHeight, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); r.toneMapping = THREE.ACESFilmicToneMapping; r.setClearColor(0x46434c); document.body.appendChild(r.domElement);
window.R = r; const L = window.L = makeViewmodelLayer(), P = { onGround: true, speedNow: 0, bobT: 0 }; let coat = null; L.skins(() => coat, () => {}); window.SKIN = SKIN; window.judged = judged;
const run = window.__run = (t) => { for (let i = 0; i < Math.round(t * 40); i++) L.update(1 / 40, P, 0, 0, W / H); };
window.R = r; window.THREE = THREE;
window.__has = (id) => !!glbTemplate(id);
window.__wear = (id, skin) => { coat = null; L.equip('katana'); run(0.6); coat = skin; L.equip(id); L.redress(); run(5); };
window.__view = () => { L.camera.aspect = W / H; L.camera.updateProjectionMatrix(); r.render(L.scene, L.camera); };
/** Close by: at, from in the space of the gun (parent of `node`, the i-th found); fov. */
window.__near = (node, i, at, from, fov = 26, up = [0, 1, 0]) => { const G = []; L.scene.traverse((o) => { if (o.name === node) G.push(o.parent); }); const g = G[i]; g.updateWorldMatrix(true, false); const c = new THREE.PerspectiveCamera(fov, W / H, 0.004, 10); c.position.set(...from).applyMatrix4(g.matrixWorld); c.up.set(...up).transformDirection(g.matrixWorld); c.lookAt(new THREE.Vector3(...at).applyMatrix4(g.matrixWorld)); c.updateMatrixWorld(true); r.render(L.scene, c); };
window.__shot = (id, i) => L.shot(WEAPONS[id], i); window.__reload = (id, k0) => { const w = { ...WEAPONS[id], id }; L.reload(w, w.reload, 0, w.mag); return w.reload; };
window.__kits = () => Promise.all([loadSeraph(), loadOvation()]);
