// The severed hands of the hall alone in the light, for their pictures (bundled by tools/skins/handshots.mjs).
import * as THREE from 'three';
import { loadArms, pristine } from '../../src/combat/vmArms.js';
import { makeHandDoll, meatHook } from '../../src/combat/handDoll.js';
import { envTex } from '../../src/combat/viewmodels.js';
import { SKIN } from '../../src/combat/vmTime.js';
const W = innerWidth, H = innerHeight, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true }); r.setSize(W, H); r.toneMapping = THREE.ACESFilmicToneMapping; document.body.appendChild(r.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(16, W / H, 0.05, 10); scene.add(new THREE.HemisphereLight(0x8a8a92, 0x141214, 1.0)); const key = new THREE.DirectionalLight(0xf4e4d0, 2.8), rim = new THREE.DirectionalLight(0x9aa6b4, 2.6); key.position.set(-2.4, 2.4, 3); rim.position.set(2.6, 1, -2.2); scene.add(key, rim);
loadArms(); window.__ready = () => !!pristine(); let D = null;
window.__make = (o = {}) => { const env = envTex(); scene.environment = env; scene.environmentIntensity = 0.9; if (D) scene.remove(D.root); D = window.D = makeHandDoll(env, o); D.alive = 0; scene.add(D.root); };
/** id, [a, b, k], turn, bg: 0..1 grey or null, dist */
window.__snap = (id, P, turn = 0, bg = null, d = 1.72, y = -0.2, tw = 0) => { D.put(id); D.twitch(tw, 2); D.pose(...P); D.root.rotation.y = turn; SKIN.time.value = 7.3; cam.position.set(0, y, d); cam.lookAt(0, y, 0); scene.background = bg === null ? null : new THREE.Color(bg, bg, bg); r.setClearColor(0, bg === null ? 0 : 1); r.render(scene, cam); };
