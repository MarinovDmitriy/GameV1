// The flying sword in the real viewmodel layer, second by second (bundled by tools/preview-fly.mjs).
import * as THREE from 'three';
import { makeViewmodelLayer } from '../src/combat/viewmodelLayer.js';
import { glbTemplate } from '../src/combat/vmGlb.js';
const W = 640, H = 360, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); r.toneMapping = THREE.ACESFilmicToneMapping; r.setClearColor(0x4a4650); document.body.appendChild(r.domElement);
const L = makeViewmodelLayer(), P = { onGround: true, speedNow: 0, bobT: 0 }; let coat = null; L.skins(() => coat, () => {}); window.__coat = (c) => { coat = c; L.redress(); }; let t = 0;
const run = (s) => { for (let i = Math.round(s * 60); i-- > 0;) L.update(1 / 60, P, 0, 0, W / H); };
window.__ready = () => !!glbTemplate('unburied') && window.__VM.arms.ready;
window.__equip = () => { L.equip('katana'); run(0.6); L.equip('unburied'); t = 0; };
window.__strike = (n) => { L.melee.strike({ mode: n === 'h' ? 'heavy' : 'strike', fin: +n === 2 ? {} : null, combo: +n || 0, hit: false, weapon: { rate: 1.4 } }); t = 0; };
window.__at = (s) => { run(s - t); t = s; L.camera.aspect = W / H; L.camera.updateProjectionMatrix(); r.render(L.scene, L.camera); };
window.__run = run;
