// Side-on film strips of the skinned mobs through the real renderer (skinnedMobs.js) on a grid floor:
// walk (camera fixed, the mob crosses the grid → a planted foot must stay on its grid line), attack, death.
import * as THREE from 'three';
import { makeSkinnedMobs, SKINNED, SKINNED_BOSS } from '../src/enemies/skinnedMobs.js';
import { MOBS } from '../src/data/enemies.js';
import { AI } from '../src/enemies/mobs.js';
import { ANIM } from '../src/enemies/mobRender.js';
import { BOSS_CFG } from '../src/enemies/bossAI.js';

const W = 480, H = 320;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.setPixelRatio(1);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.3; renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x3a3842);
scene.add(new THREE.HemisphereLight(0xb0a8d0, 0x3a3028, 2.0));
const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(-10, 20, 25); scene.add(sun);
// grid floor: 0.5 m lines, every 2 m brighter
const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
g.fillStyle = '#55525e'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#9a96a8'; g.lineWidth = 2;
for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke(); }
g.strokeStyle = '#e0d070'; g.lineWidth = 4; g.strokeRect(0, 0, 256, 256);
const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(100, 100); tex.colorSpace = THREE.SRGBColorSpace;
const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
floor.rotation.x = -Math.PI / 2; scene.add(floor);
const camera = new THREE.PerspectiveCamera(40, W / H, 0.05, 800);
const fx = { sparks() {}, puff() {} };
const sk = makeSkinnedMobs(scene, fx);
const list = Array.from({ length: 8 }, (_, i) => ({ i, active: false }));
const mobs = { list };
let boss = null;

window.__sk = sk;
window.__types = () => Object.keys(sk._types);
window.__imps = () => Object.fromEntries(Object.entries(sk._types).filter(([t]) => t.startsWith('boss_')).map(([t, T]) => [t, Object.fromEntries(Object.entries(T.cfg.moves ?? {}).map(([mv, cl]) => [mv, cl + ' ' + (T.baked.clips[cl]?.imp ?? -1).toFixed(2) + '/' + (T.baked.clips[cl]?.dur ?? -1).toFixed(2)]))]));
// play one raw clip as the idle loop (CLIPS env in preview-skinned.mjs); returns its duration
window.__setupClip = (type, clip) => {
  const isBoss = type.startsWith('boss_'), cfg = isBoss ? SKINNED_BOSS[type.slice(5)] : SKINNED[type];
  cfg.__idle ??= cfg.move.idle; cfg.move.idle = clip;
  window.__setup(type, 'stand', null);
  const T = sk._types[type]; return T.baked.clips[clip]?.dur ?? 0;
};
// a boss move in real time (MOVES env): the same clips and moments as in the game; returns its length
window.__setupMove = (id, move, phase, len) => { window.__setup('boss_' + id, 'move', null); boss.phase = phase; if (move === 'turn') { boss.turn = 2.6; boss.phase = 2; } else { boss.move = move; boss.mt = 0; } return len; };
window.__moves = (id) => Object.keys(SKINNED_BOSS[id].moves);
window.__shown = () => { const T = sk._types['boss_' + cur.id], S = sk._st?.[cur.m.i ?? 0]; return S ? S.clip + '@' + S.t.toFixed(2) : ''; };
window.__cam = (p, l) => { const h = cur.h; camera.position.set(p[0] * h, p[1] * h, p[2] * h); camera.lookAt(l[0] * h, l[1] * h, l[2] * h); };
window.__clips = (type) => Object.keys(sk._types[type].baked.clips);
window.__ready = () => Object.keys(sk._types).length;
// set up one mob: kind 'walk' | 'atk' | 'die'; returns the frame times to film (seconds) — the page is then stepped by __step
let cur = null;
window.__setup = (type, kind, view) => {
  for (const m of list) m.active = false; sk._corpses.length = 0;
  const isBoss = type.startsWith('boss_'), id = isBoss ? type.slice(5) : type;
  const cfg = isBoss ? SKINNED_BOSS[id] : SKINNED[type];
  const h = cfg.height, spd = isBoss ? (BOSS_CFG[id]?.speed ?? 3) : MOBS[type].speed;
  const m = list[0];
  Object.assign(m, { active: true, custom: isBoss, boss: isBoss, part: false, bossId: id, hidden: false, type: isBoss ? 'boss' : type, variant: 0, x: -spd * 0.4, y: 0, z: 0,
    yaw: Math.PI / 2, vx: 0, vz: 0, vy: 0, state: 'move', t: 0, spawnT: 0, hitFlash: 0, scale: 1, elite: null, radius: 0.5, height: h });
  sk.bosses = isBoss ? [(boss = { m, parts: [], move: null, mt: 0, phase: 1, intro: 0 })] : [];
  cur = { m, kind, spd, h, t: 0, isBoss, id, an: ANIM[type] ?? ANIM.ghoul, ai: AI[type] };
  if (kind !== 'walk') m.x = 0;
  // camera: side-on, framing ~2.6 body heights of travel
  const d = Math.max(4, h * 2.2, spd * 1.05);
  camera.position.set(0, h * 0.55, d); camera.lookAt(0, h * 0.45, 0);
  if (view) { // close 3/4 front (or back) look at a standing mob
    m.yaw = view === 'back' ? Math.PI * 0.8 : -Math.PI * 0.2; m.x = 0;
    camera.position.set(0, h * 0.75, h * 1.35); camera.lookAt(0, h * 0.55, 0);
    if (view === 'head') { camera.position.set(0, h * 0.95, h * 0.5); camera.lookAt(0, h * 0.85, 0); }
    if (view === 'top') { camera.position.set(0, h * 0.85, h * 1.1); camera.lookAt(0, h * 0.75, 0); }
  }
  // warm-up so the clip is settled
  for (let k = 0; k < 20; k++) step(1 / 30, true);
  return { h, spd };
};
function step(dt, warm = false) {
  const o = cur; if (!o) return;
  const m = o.m; o.t += dt;
  if (o.kind === 'stand') { m.vx = 0; }
  else if (o.kind === 'move') { if (!warm && boss.move) boss.mt += dt; if (!warm && boss.turn > 0) boss.turn -= dt; }
  else if (o.kind === 'walk') {
    if (warm) { m.vx = o.spd; m.x = -o.spd * 0.4; }
    else { m.vx = o.spd; m.x += o.spd * dt; }
  } else if (o.kind === 'atk') {
    m.vx = 0;
    if (o.isBoss) {
      const moves = Object.keys(SKINNED_BOSS[o.id].moves);
      if (!warm && !boss.move) { boss.move = moves[0]; boss.mt = 0; }
      if (boss.move) boss.mt += dt;
    } else if (!warm) {
      const wu = o.an.windup, done = o.ai?.done ?? 0.5;
      if (m.state === 'move') { m.state = 'windup'; m.t = 0; }
      m.t += dt;
      if (m.state === 'windup' && m.t >= wu) { m.state = 'recover'; m.t = 0; }
      else if (m.state === 'recover' && m.t >= Math.max(done, 0.9)) { m.state = 'move'; m.t = 0; }
    }
  } else if (o.kind === 'die') {
    if (!warm && m.state !== 'dead') m.state = 'dead';
  }
  sk.update(dt, mobs, null, camera.position);
}
window.__step = (dt) => { step(dt); renderer.render(scene, camera); };
window.__state = () => cur && { x: cur.m.x, state: cur.m.state, bmove: boss?.move };
