// FPS arms rig check: renders arms.glb through its own FPS_Camera node at given clip times.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { assetBuffer } from '../src/core/assets.js';
import armsGlb from '../src/assets/weapons/arms.glb';
const W = 640, H = 360;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x504c58);
scene.add(new THREE.HemisphereLight(0xffffff, 0x404040, 2)); const d = new THREE.DirectionalLight(0xffffff, 2); d.position.set(1, 2, 1); scene.add(d);
const cam = new THREE.PerspectiveCamera(70, W / H, 0.01, 50);
let mixer, clips, gl;
assetBuffer(armsGlb).then((buf) => new GLTFLoader().parse(buf, '', (g) => {
  gl = g; scene.add(g.scene); mixer = new THREE.AnimationMixer(g.scene); clips = g.animations;
  const names = []; g.scene.traverse((o) => names.push(o.type + ':' + o.name)); window.__names = names; window.__ready = true;
}));
window.__shot = (clip, t) => {
  mixer.stopAllAction(); const c = clips.find((a) => a.name === clip); const act = mixer.clipAction(c); act.play();
  const t0 = c.tracks[0].times[0]; mixer.setTime(t0 + t); gl.scene.updateMatrixWorld(true);
  const fc = gl.scene.getObjectByName('FPS_Camera'); fc.updateMatrixWorld(true);
  const cp = new THREE.Vector3(); fc.getWorldPosition(cp); cam.position.copy(cp); cam.up.set(0, 1, 0); cam.lookAt(cp.x, cp.y, cp.z + 1); cam.updateMatrixWorld(true);
  renderer.render(scene, cam);
  const mn = gl.scene.getObjectByName('Main_j_049'); const p = new THREE.Vector3(); mn.getWorldPosition(p); cam.worldToLocal(p);
  const ws = new THREE.Vector3(), wq = new THREE.Quaternion(), wp = new THREE.Vector3(); fc.matrixWorld.decompose(wp, wq, ws);
  const mw = new THREE.Vector3(); mn.getWorldPosition(mw);
  const box = new THREE.Box3(); gl.scene.traverse((o) => { if (o.isSkinnedMesh) { o.skeleton.update(); for (let i = 0; i < o.geometry.attributes.position.count; i += 13) { const v = new THREE.Vector3(); o.getVertexPosition(i, v); box.expandByPoint(v.applyMatrix4(o.matrixWorld)); } } });
  const r3 = (v) => v.toArray().map((x) => +x.toFixed(3));
  return { dur: c.duration, t0, main: r3(p), camPos: r3(wp), camScale: r3(ws), camFwdZ: r3(new THREE.Vector3(0, 0, -1).applyQuaternion(wq)), camY: r3(new THREE.Vector3(0, 1, 0).applyQuaternion(wq)), mainW: r3(mw), handsBox: [r3(box.min), r3(box.max)] };
};
