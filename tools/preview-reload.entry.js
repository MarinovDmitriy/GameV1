// The reloads, frame by frame, in the real viewmodel layer (bundled by tools/preview-reload.mjs).
import * as THREE from 'three';
import { WEAPONS } from '../src/data/weapons.js';
import { makeViewmodelLayer } from '../src/combat/viewmodelLayer.js';
import { glbTemplate } from '../src/combat/vmGlb.js';
const W = 640, H = 360, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); r.toneMapping = THREE.ACESFilmicToneMapping; r.setClearColor(0x4a4650); document.body.appendChild(r.domElement);
const L = makeViewmodelLayer(), P = { onGround: true, speedNow: 0, bobT: 0 }; let coat = null; L.skins(() => coat, () => {});
const run = (t) => { for (let i = 0; i < Math.round(t * 60); i++) L.update(1 / 60, P, 0, 0, W / H); };
window.__has = (id) => !!glbTemplate(id);
window.__prep = (id, skin) => { coat = null; L.equip('katana'); run(0.6); coat = skin; L.equip(id); run(4.5); };
window.__go = (id, from) => { const w = { ...WEAPONS[id], id }, M = w.mag, n = from ?? 0, T = w.shells ? w.reload * (M - n) : w.reload; L.reload(w, T, n, M); window.__T = T; window.__t = 0; return T; };
window.__at = (k) => { const t = k * window.__T; run(t - window.__t); window.__t = t; if (k >= 1 && !window.__d) { L.reloadDone(); window.__d = 1; } if (k < 1) window.__d = 0; L.camera.aspect = W / H; L.camera.updateProjectionMatrix(); r.render(L.scene, L.camera); };
import { judged } from '../src/combat/judge.js'; import { SKIN } from '../src/combat/vmTime.js';
window.__draw = (id, skin) => { coat = null; L.equip('katana'); run(0.6); coat = skin; L.equip(id); run(4.6); L.inspect(); window.__t = 0; };   // the first draw and the look at it, second by second
window.__sec = (t, n = null) => { if (n != null) { judged.n = n; judged.petals = n / 2; } run(t - window.__t); window.__t = t; L.camera.aspect = W / H; L.camera.updateProjectionMatrix(); r.render(L.scene, L.camera); };
