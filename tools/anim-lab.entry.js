// Animation laboratory: the real AI (mobs.js, bossAI.js, hazards.js) drives the real renderer (skinnedMobs.js, eyeMobs.js) on an empty
// floor in fixed steps, so what is measured and filmed here is what the game shows. Driven by tools/anim-lab.mjs.
import * as THREE from 'three';
import { makeSkinnedMobs, SKINNED, SKINNED_BOSS } from '../src/enemies/skinnedMobs.js';
import { MOBS } from '../src/data/enemies.js';
import { BOSSES } from '../src/data/bosses.js';
import { makeMobs, AI } from '../src/enemies/mobs.js';
import { BOSS_CFG, PHASE2, spawnBoss, tickBoss } from '../src/enemies/bossAI.js';
import { makeHazards, resetHazards, tickHazards } from '../src/enemies/hazards.js';
import { makeEyeMobs } from '../src/enemies/eyeMobs.js';
import { loadGlbProps } from '../src/world/glbProps.js';
import { MANNER } from '../src/enemies/bodyLanguage.js';
import { makeRng } from '../src/core/rng.js';
import { makeRun } from '../src/progression/run.js';
import { makeWorld } from '../src/world/collision.js';
import { MOVE_BEAT, MOVE_HIT, MOVE_RELEASE } from '../src/enemies/bossPose.js';

const W = 320, H = 300, DT = 1 / 60;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.35;
document.body.style.margin = 0; document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x4a4650);
scene.add(new THREE.HemisphereLight(0xc8c0e0, 0x4a4038, 2.4)); const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(-8, 14, 16); scene.add(sun);
const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g2 = cv.getContext('2d'); g2.fillStyle = '#5c5864'; g2.fillRect(0, 0, 128, 128); g2.strokeStyle = '#8a8698'; g2.lineWidth = 2; g2.strokeRect(0, 0, 128, 128);
const tx = new THREE.CanvasTexture(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(200, 200); tx.colorSpace = THREE.SRGBColorSpace;
const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.9 })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
const cam = new THREE.PerspectiveCamera(36, W / H, 0.05, 500);

const nop = () => {}, fxStub = new Proxy({ im: new Proxy({}, { get: () => nop }) }, { get: (t, k) => t[k] ?? nop, set: (t, k, v) => { t[k] = v; return true; } });
const sk = makeSkinnedMobs(scene, fxStub), world = makeWorld([], 500), eyes = makeEyeMobs(scene, fxStub);
let L = null;   // the running scene
const ready = Promise.resolve(loadGlbProps?.()).catch(() => {});
window.__ready = async () => { await ready; return Object.keys(sk._types).length; };
window.__need = Object.keys(SKINNED).length + Object.keys(SKINNED_BOSS).length;
window.__mobs = Object.keys(MOBS); window.__bosses = BOSSES.map((b) => b.id);
window.__moves = (id, ph) => [...BOSS_CFG[id].moves, ...(ph === 2 ? BOSS_CFG[id].rage : [])];
/** What bodyLanguage.js can move on every rig. */
window.__rigs = () => Object.entries(sk._types).map(([k, T]) => [k, ...T.baked.rig.joint.map((j) => T.baked.sk.bones[j]?.name ?? '-'), 'bones per matrix', [0, 1, 2, 3, 4].map((g) => T.baked.rig.grp.filter((x) => x[0] === g).length).join('/'), 'legs', T.baked.rig.grp.filter((x) => x[3] > 0.9).length]);
window.__info = () => Object.fromEntries(Object.entries(sk._types).map(([k, T]) => [k, { bones: T.baked.sk.bones.map((b) => b.name), clips: Object.fromEntries(Object.entries(T.baked.clips).map(([n, c]) => [n, [+c.dur.toFixed(2), +(c.stride * T.cfg.height / T.cfg.bakeH * (T.cfg.girth ?? 1)).toFixed(2), +(c.imp ?? 0).toFixed(2)]])) }]));

function fresh(phase = 1) {
  sk._corpses.length = 0; for (const s of sk._st) { s.clip = s.pclip = ''; s.dead = false; s.fade = 0; s.px = s.pz = null; s.dead = true; s.spd = 0; s.tail = 0; s.last = ''; s.bmove = null; }
  const run = makeRun('requiem', 7), rng = makeRng(7), mobs = makeMobs(), hz = makeHazards(), ev = [];
  const P = { x: 0, y: 0, z: 12, yaw: 0, radius: 0.4, onGround: true };
  L = { run, rng, mobs, hz, P, ev, t: 0, m: null, b: null, phase, follow: null, scale: 1 };
  hz.onAdd = (kind, o) => {   // the moment every hazard strikes
    const at = kind === 'shocks' || kind === 'projs' ? 0 : kind === 'sweeps' ? o.warn : kind === 'pools' ? null : o.max; if (at !== null && !(o.width < 0.1)) ev.push([L.t + at, kind]);
  };
  L.ctx = { player: P, world, hazards: hz, run, rng, mobs, half: 400, fx: fxStub, spawnMob: nop, setDark: nop,
    events: { onHitPlayer: (m, d, k) => ev.push([L.t, k]), slam: () => ev.push([L.t, 'slam']), beam: () => ev.push([L.t, 'beam']), explode: () => ev.push([L.t, 'burst']) }, damageMob: (o, d) => { o.hp -= d; }, telegraph: nop };
  return L;
}
window.__spawn = (type, o = {}) => {   // o: { boss, phase, dist, scale }
  fresh(o.phase); Math.random = (() => { const r = makeRng(o.seed ?? 3); return () => r.next(); })();
  L.P.z = o.dist ?? 12; L.scale = o.slow ?? 1;
  if (o.boss) {
    const b = L.b = spawnBoss(L.ctx, window.__bosses.indexOf(type), 0, 0); L.m = b.m; b.intro = 0; b.m.invuln = false; b.cd = 1e9; b.m.yaw = 0;
    if (o.phase === 2) { b.phase = 2; b.quick = PHASE2.speed; b.m.gate = null; } sk.bosses = [b];
  } else {
    const m = L.m = L.mobs.spawn(type, 0, 0, L.run, L.rng, { scale: 1 }); for (const q of L.mobs.list) if (q !== m && q.active) L.mobs.release(q);
    m.state = 'move'; m.spawnT = 0; m.cd = o.cd ?? 1e9; m.yaw = 0; m.speed = MOBS[type].speed * (o.fast ?? 1); m.variant = 0; sk.bosses = [];
  }
};
/** One step of the simulation. chase: the player walks away so the creature never catches up. */
const FAR = new THREE.Vector3();   // __far: draw the far models close up
function step(dt = DT, chase = false) {
  const { m, b, P } = L; dt *= L.scale; L.t += dt;
  const way = L.b && chase ? window.__way : '', K = way && L.b.cfg.keep;   // __way: side = it circles you, left / right as WAY says; back = it gives ground
  if (chase) { P.z = m.z + (way === 'back' ? 14 : way ? K[0] + (K[1] - K[0]) * 0.8 : L.b ? Math.max(L.b.cfg.keep[1] + 6, 12) : 16); P.x = m.x; if (way === 'back' && K[0] < 90) L.b.cfg = { ...L.b.cfg, keep: [98, 99] }; }
  if (b) { L.mobs.update(dt, L.ctx); if (chase) { b.cx = m.x; b.cz = m.z; b.t = way === 'left' ? 2.618 : way === 'right' ? 7.854 : 0; } tickBoss(b, dt, L.ctx); } else L.mobs.update(dt, L.ctx);
  tickHazards(L.hz, dt, { player: P, world, hurt: (d, k) => {}, fx: null, slow: nop, pull: nop });
  if (window.__eye) { window.__eyeAt(); cam.updateMatrixWorld(); }
  sk.update(dt, L.mobs, world, window.__far ? FAR.copy(cam.position).setX(cam.position.x + 24 * (L.m?.scale ?? 1)) : cam.position); eyes.update(dt, L.mobs, P, L.hz);
}
window.__run = (sec, chase) => { for (let i = 0; i < Math.round(sec / DT); i++) step(DT, chase); return { state: L.m.state, move: L.b?.move ?? null, x: L.m.x, z: L.m.z, clip: sk._st[L.m.i].clip }; };
window.__speedOf = () => L.m.speed;
window.__set = (o) => { if (o.boss) Object.assign(L.b, o.boss); if (o.mob) Object.assign(L.m, o.mob); };
window.__kill = () => { if (/gazer|weeper/.test(L.m.type)) eyes.burst(L.m, 0); L.m.hp = 0; L.mobs.kill(L.m); };
window.__hit = (k = 1) => { L.m.hitFlash = k; };

const med = (a) => { const q = [...a].sort((x, y) => x - y); return q.length ? q[Math.floor(q.length / 2)] : null; }, pct = (a, p) => { const q = [...a].sort((x, y) => x - y); return q.length ? q[Math.min(q.length - 1, Math.floor(q.length * p))] : null; };
const TYPE = () => (L.b ? sk._types['boss_' + L.m.bossId] : sk._types[L.m.type]);
/** Walk for some seconds: foot slip against the floor, steps per second, playback rate, lowest point of the feet. */
window.__walk = (type, o) => {
  window.__spawn(type, o); for (let i = 0; i < 60; i++) step(DT, true);
  const m = L.m, S = sk._st[m.i], T = TYPE(); if (!T) return null; const N = 240, feet = [], pos = []; let t0 = S.t, rateN = 0, rate = 0;
  for (let i = 0; i < N; i++) { step(DT, true); const f = sk.debugFeet(m); feet.push(f?.length ? f : null); pos.push([m.x, m.z]); if (S.t > t0 && S.t - t0 < 0.3) { rate += (S.t - t0) / DT; rateN++; } t0 = S.t; }
  const n = feet.find(Boolean)?.length ?? 0, spd = med(pos.slice(1).map((p, i) => Math.hypot(p[0] - pos[i][0], p[1] - pos[i][1]) / DT)), slip = [], down = [], minY = []; let steps = 0;
  for (let k = 0; k < n; k++) minY.push(Math.min(...feet.filter(Boolean).map((f) => f[k][1])));
  const amp = Array.from({ length: n }, (_, k) => Math.max(...feet.filter(Boolean).map((f) => f[k][1])) - minY[k]);
  for (let k = 0; k < n; k++) { let down = false; for (const f of feet) { if (!f) continue; const h = f[k][1] - minY[k]; if (!down && h < amp[k] * 0.25) { down = true; steps++; } else if (down && h > amp[k] * 0.55) down = false; } }
  for (let i = 0; i + 1 < N; i++) { const a = feet[i], b = feet[i + 1]; if (!a || !b) continue; let j = 0; for (let k = 1; k < n; k++) if (a[k][1] + b[k][1] - 2 * minY[k] < a[j][1] + b[j][1] - 2 * minY[j]) j = k; if ((a[j][1] + b[j][1]) / 2 - minY[j] < amp[j] * 0.2) slip.push(Math.hypot(b[j][0] - a[j][0], b[j][2] - a[j][2]) / DT); if ((a[j][1] + b[j][1]) / 2 - minY[j] < 0.012 * m.height) down.push(Math.hypot(b[j][0] - a[j][0], b[j][2] - a[j][2]) / DT); }
  return { spd, slip: slip.length ? med(slip) / Math.max(0.1, spd) : null, plant: down.length ? med(down) / Math.max(0.1, spd) : null, duty: down.length / N, sps: n ? steps / (N * DT) * 2 / n : null, rate: rateN ? rate / rateN : 0, clip: S.clip, footY: n ? Math.min(...minY) - (m.y ?? 0) : null };
};
/** Extremities: hands, weapon tips, head, tail, feet: everything a blow can be struck with. */
const EXT = /hand|weapon|axe|scythe|head$|tail.*\d|foot|jaw|leg_fore_2|^bone_wing.*(14|06)$|s\.[lr]\.00[23]|bone\.005\.[lr]|tailbone\.030|crystal|ball-root/i, NOT = /ik|twist|end$|thumb|finger|index|middle|ring|pinky|toga|chain|colchuga/i;
/** Fight: the moment the body strikes (extremity speed relative to the pelvis peaks) against the moment the blow lands. */
window.__strikes = (type, o) => {
  window.__spawn(type, o); const m = L.m, T = TYPE(), S = sk._st[m.i]; if (!T) return null;
  const ids = T.baked.sk.bones.map((b, i) => (EXT.test(b.name) && !NOT.test(b.name) ? i : -1)).filter((i) => i >= 0), sp = [], tm = [], tr = [], old = [], jumps = [], trace = [], cut = []; let prev = null, pc = '';
  for (let i = 0; i < 20; i++) step();
  L.ev.length = 0; if (o.boss) { if (o.move === 'turn') { L.b.phase = 1; m.gate = m.maxHp; m.hp = m.maxHp * 0.4; } else { L.b.move = o.move; L.b.mt = 0; L.b.mv = {}; } } else m.cd = 0;
  const H = m.height, N = Math.round((o.sec ?? 4) / DT);
  for (let i = 0; i < N; i++) {
    step(); const b = m.hidden ? null : sk.debugBones(m); let v = 0;
    if (b) { const c = Math.cos(m.yaw), s = Math.sin(m.yaw); for (let j = 0; j < b.length; j += 3) { const x = b[j] - m.x, z = b[j + 2] - m.z; b[j] = x * c - z * s; b[j + 1] -= m.y; b[j + 2] = x * s + z * c; } }   // in its own frame: turning is no blow
    if (b && prev) {
      const top = []; for (const j of ids) top.push(Math.hypot(b[j * 3] - prev[j * 3], b[j * 3 + 1] - prev[j * 3 + 1], b[j * 3 + 2] - prev[j * 3 + 2]) / DT / H);
      top.sort((x, y) => y - x); v = (top[0] + (top[1] ?? 0)) / 2; if (S.clip !== pc) jumps.push([+(L.t).toFixed(2), +v.toFixed(1), pc + '>' + S.clip, ids.map((j) => [T.baked.sk.bones[j].name, Math.hypot(b[j * 3] - prev[j * 3], b[j * 3 + 1] - prev[j * 3 + 1], b[j * 3 + 2] - prev[j * 3 + 2]) / DT / H]).sort((x, y) => y[1] - x[1])[0].join(' ').slice(0, 28)]);
    }
    old.push(b); { const a = old[Math.max(0, old.length - 1 - Math.round(0.24 / DT))]; let far = 0, f2 = 0; if (a && b) for (const j of ids) { const d = Math.hypot(b[j * 3] - a[j * 3], b[j * 3 + 1] - a[j * 3 + 1], b[j * 3 + 2] - a[j * 3 + 2]) / H; if (d > far) { f2 = far; far = d; } else if (d > f2) f2 = d; } tr.push((far + f2) / 2); }
    if (window.__trace) trace.push([+L.t.toFixed(3), S.clip, +S.t.toFixed(3), S.pclip, +S.pt.toFixed(3), +S.fade.toFixed(2), +S.lw.toFixed(2), +S.legs.toFixed(2), +v.toFixed(1), L.b?.move ?? '-', +(L.b?.mt ?? 0).toFixed(2)].join(' '));
    if (i && S.clip !== pc) cut.push(i); prev = b; pc = S.clip; sp.push(v); tm.push(L.t); if (o.boss && !L.b.move && !(L.b.turn > 0) && i > (o.move === 'turn' ? 175 : 30)) break; if (!m.active) break;
  }
  // when the body should strike: mobs at the end of the wind-up; bosses at the beats bossPose.js knows; without a table the blows themselves (closer than 0.25 s = one)
  const ev = [...L.ev].map((e) => e[0]).sort((a, b) => a - b), t00 = tm[0] - DT, r = o.phase === 2 ? 1 : 0; let hits = [];
  if (o.boss) {
    const spec = T.cfg.moves[o.move], ch = typeof spec === 'object' && !Array.isArray(spec), bt = Array.isArray(spec) && MOVE_BEAT[o.move];
    if (ch && MOVE_RELEASE[o.move]) hits = [t00 + MOVE_RELEASE[o.move][r]]; else if (MOVE_HIT[o.move] !== undefined) for (let k = 0; k < (bt ? bt[1 + r] : 1); k++) hits.push(t00 + MOVE_HIT[o.move] + k * (bt ? bt[0] : 0));
  }
  if (!hits.length) for (const t of ev) if (!hits.length || t - hits[hits.length - 1] > 0.25) hits.push(t);
  const lim = o.boss ? 0.3 : 0.36, off = hits.filter((h) => h < tm[tm.length - 1]).map((h) => { let bi = -1; for (let i = 0; i < sp.length; i++) if (Math.abs(tm[i] - h) < lim && (bi < 0 || sp[i] > sp[bi])) bi = i; if (bi < 0) return null; let near = Infinity; for (const t of ev) if (Math.abs(t - h) < Math.abs(near)) near = t - h; return [+(tm[bi] - h).toFixed(3), +sp[bi].toFixed(2), near === Infinity ? null : +near.toFixed(2)]; });
  // how alive the wind-up is: share of its time in which nothing gets further than 0.045 heights in a quarter of a second (trembling on the spot does not count); and how long the blow itself is to be seen (faster than a third of its peak)
  const wind = hits.slice(0, 1).map((h) => { const w = tr.filter((_, i) => tm[i] > Math.max(t00 + 0.1, h - 1.5) && tm[i] < h - 0.12), pk = Math.max(...sp.filter((_, i) => Math.abs(tm[i] - h) < 0.2)); let a = tm.findIndex((t) => t >= h), b = a; while (a > 0 && sp[a - 1] > pk / 3) a--; while (b < sp.length - 1 && sp[b + 1] > pk / 3) b++; return w.length ? [w.filter((v) => v < 0.045).length / w.length, w.reduce((x, y) => x + y, 0) / w.length, (b - a) * DT] : null; })[0];
  // a clip change that can be seen as a jump: how much faster that frame is than both its neighbours
  let snap = 0; for (const i of cut) snap = Math.max(snap, sp[i] - Math.max(sp[i - 1] ?? 0, sp[i + 1] ?? 0));
  return { snap, wind, trace, jumps, off, top: Math.max(...sp), pop: Math.max(0, ...jumps.map((j) => j[1])), hits: hits.length, dur: tm.length * DT };
};
window.__shot = (view = {}) => {
  const m = L.m, h = view.h ?? m.height ?? 2, d = (view.d ?? 2.1) * h, a = (view.a ?? 0.75) + (view.rel === false ? 0 : m.yaw); L.cx ??= m.x; if (!view.still || L.cy === undefined) { L.cx = m.x; L.cy = view.y ?? m.y; L.cz = m.z; }
  cam.position.set(L.cx + Math.sin(a) * d, L.cy + h * (view.up ?? 0.75), L.cz + Math.cos(a) * d); cam.lookAt(L.cx, L.cy + h * (view.look ?? 0.5), L.cz); renderer.render(scene, cam);
};
/** From the player's own eye; __eye = 1 also hands that eye to the renderer (what a mob does may depend on where you are). */
window.__eyeAt = () => { const { m, P } = L; cam.position.set(P.x, P.y + 1.62, P.z); cam.lookAt(m.x, m.y + m.height * 0.5, m.z); };
window.__shotEye = () => { window.__eyeAt(); renderer.render(scene, cam); };
window.__ev = () => L.ev.map((e) => [...e]);
window.__state = () => ({ t: L.t, st: L.m.state, mt: L.b?.mt, mv: L.b?.move, clip: sk._st[L.m.i].clip, ct: +sk._st[L.m.i].t.toFixed(2), h: L.m.height });
/** Locomotion clips on their own: ground speed the feet really ask for (m/s at scale 1) by median / mean over the contact frames. */
window.__strides = () => {
  const out = []; const M = new THREE.Matrix4(), v = new THREE.Vector3();
  for (const [k, T] of Object.entries(sk._types)) for (const nm of new Set(window.__only ?? [T.cfg.move.run[0], T.cfg.move.sprint[0]])) {
    const c = T.baked.clips[nm], { W: w, tex, feet, sk: s } = T.baked, d = tex.image.data; if (!c || !feet.length) { out.push([k, nm, 'no feet']); continue; }
    const f = T.cfg.height / T.cfg.bakeH * (T.cfg.girth ?? 1), P = feet.map(({ j, p }) => Array.from({ length: c.n }, (_, i) => { M.fromArray(d, ((c.row + i) * w + j * 4) * 4); v.copy(p).applyMatrix4(M); return [v.x, v.y, v.z]; }));
    const vs = [], xs = []; for (const Q of P) { const lo = Math.min(...Q.map((q) => q[1])), hi = Math.max(...Q.map((q) => q[1])); for (let i = 0; i + 1 < c.n; i++) if ((Q[i][1] + Q[i + 1][1]) / 2 < lo + (hi - lo) * 0.2) { vs.push(-(Q[i + 1][2] - Q[i][2]) * 30 * f); xs.push(Math.abs(Q[i + 1][0] - Q[i][0]) * 30 * f); } }
    const amp = P.map((Q) => +(Math.max(...Q.map((q) => q[1])) - Math.min(...Q.map((q) => q[1]))).toFixed(2)), zs = P.map((Q) => +((Math.max(...Q.map((q) => q[2])) - Math.min(...Q.map((q) => q[2]))) * f).toFixed(2));
    out.push([k, nm, 'dur', c.dur.toFixed(2), 'baked', (c.stride * f).toFixed(2), 'median', med(vs)?.toFixed(2), 'q25-75', pct(vs, 0.25)?.toFixed(2), pct(vs, 0.75)?.toFixed(2), 'side', med(xs)?.toFixed(2), 'cfg', T.cfg.move.run[0] === nm ? T.cfg.move.run[1] : T.cfg.move.sprint[1], 'lift', JSON.stringify(amp), 'reach', JSON.stringify(zs), feet.map((q) => s.bones[q.j].name).join(',')]);
  }
  return out;
};
/** Path of the soles through one clip: per frame [y, z] of every sole, in parts of the height. */
window.__soles = (type, clip) => { const T = sk._types[type], c = T.baked.clips[clip], { W: w, tex, feet } = T.baked, d = tex.image.data, M = new THREE.Matrix4(), v = new THREE.Vector3(); return Array.from({ length: c.n }, (_, i) => feet.map(({ j, p }) => { M.fromArray(d, ((c.row + i) * w + j * 4) * 4); v.copy(p).applyMatrix4(M).divideScalar(T.cfg.bakeH); return [v.x, v.y, v.z].map((x) => +x.toFixed(3)); })); };
/** What body language adds right now: the channels, and how far it moves the head and the hands (m). */
window.__lang = (type, o) => { window.__spawn(type, { dist: 5, ...o }); L.m.rootT = 99; for (let i = 0; i < 60; i++) step(); const m = L.m, S = sk._st[m.i], T = TYPE(), a = sk.debugBones(m); step(0); const on = sk.debugBones(m), em = [...S.em[8]]; S.em[8][2] = 0; const off = sk.debugBones(m), J = T.baked.rig.joint; return { iC: em, ch: Array.from(S.body.ch, (x) => +x.toFixed(2)), move: J.map((j) => (j < 0 ? null : [0, 1, 2].map((k) => +(on[j * 3 + k] - off[j * 3 + k]).toFixed(3)))) }; };
/** One clip on its own, without the body language: the pose at moment t. */
window.__pose = (type, clip, t) => { if (L?.m?.type !== type) { window.__spawn(type, { dist: 5 }); L.m.rootT = 99; step(); } const T = TYPE(), S = sk._st[L.m.i], c = T.baked.clips[clip]; if (!c) return null; const cfg = T.cfg; T.cfg = { ...cfg, move: { ...cfg.move, idle: clip } }; L.m.state = 'move'; S.clip = clip; S.fade = 0; S.pclip = ''; S.t = t < 0 ? -t * c.dur : t; const lk = Object.assign({}, MANNER[type]); for (const k in MANNER[type]) if (typeof MANNER[type][k] === 'number') MANNER[type][k] = 0; MANNER[type].tw = MANNER[type].sp = [0.01, 0]; step(1e-6); Object.assign(MANNER[type], lk); T.cfg = cfg; return [c.dur, c.imp, c.stride]; };
window.__SK = SKINNED; window.__MANNER = MANNER;
window.__limbs = (rx) => Object.entries(sk._types).filter(([k]) => new RegExp(rx).test(k)).map(([k, T]) => [k, 'ends', T.baked.rig.leg.map((v) => [v.x, v.y, v.z].map((x) => +x.toFixed(2)).join('/')).join(' '), T.baked.sk.bones.map((b, i) => (T.baked.rig.grp[i][3] > 0 ? b.name + ':' + T.baked.rig.grp[i][4] : '')).filter(Boolean).join(' ')]);
window.__jr = (rx) => Object.entries(sk._types).filter(([k]) => new RegExp(rx).test(k)).map(([k, T]) => { const { W: w, tex } = T.baked, d = tex.image.data, h = tex.image.height, P = T.baked.geo.attributes.position; P.computeBoundingBox; const lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < P.count; i++) for (let q = 0; q < 3; q++) { const x = P.getComponent(i, q); lo[q] = Math.min(lo[q], x); hi[q] = Math.max(hi[q], x); } const c = T.baked.clips[T.cfg.move.idle]; return [k, JSON.stringify([lo, hi].map((a) => a.map((x) => +x.toFixed(2)))), ...[0, 4, 20, 40].filter((b) => b * 4 < w).map((b) => T.baked.sk.bones[b].name + ' ' + [0, 1, 2].map((q) => d[((h - 1) * w + b * 4) * 4 + q].toFixed(2)) + ' axes ' + [0, 1, 2].map((q) => Math.hypot(...[0, 1, 2].map((r) => d[(c.row * w + b * 4 + q) * 4 + r])).toFixed(3)))]; });
/** Speed of the two fastest extremities against the pelvis in every frame of a clip, in heights per second: where its blow is. */
window.__speeds = (type, clip) => {
  const T = sk._types[type], c = T?.baked.clips[clip]; if (!c) return null; const { W: w, tex, sk: s } = T.baked, d = tex.image.data, M = new THREE.Matrix4(), J = s.bones.map((_, b) => new THREE.Vector3().fromArray(d, ((tex.image.height - 1) * w + b * 4) * 4)), pel = Math.max(0, s.bones.findIndex((b) => /pelvis|hips/i.test(b.name)));
  const ids = s.bones.map((b, i) => (EXT.test(b.name) && !NOT.test(b.name) ? i : -1)).filter((i) => i >= 0), at = (f, b) => J[b].clone().applyMatrix4(M.fromArray(d, ((c.row + f) * w + b * 4) * 4)), out = [];
  for (let f = 0; f + 1 < c.n; f++) { const o = at(f + 1, pel).sub(at(f, pel)); const v = ids.map((b) => at(f + 1, b).sub(at(f, b)).sub(o).length()).sort((a, b) => b - a); out.push(+(((v[0] + v[1]) / 2) * 30 / T.cfg.bakeH).toFixed(1)); }
  return { imp: c.imp, v: out };
};
/** Where every bone of a rig is (heights, facing +z) in one frame of a clip, for writing clips in forge.js. */
window.__pose = (type, clip, t, rx) => { const T = sk._types[type], c = T.baked.clips[clip], { W, tex, sk: s } = T.baked, d = tex.image.data, M = new THREE.Matrix4(), v = new THREE.Vector3(), H = T.cfg.bakeH; if (!c) return Object.keys(T.baked.clips); const f = Math.min(c.n - 1, Math.round(t * 30)); return s.bones.map((b, i) => { M.fromArray(d, ((c.row + f) * W + i * 4) * 4); const j = tex.image.height - 1; v.fromArray(d, (j * W + i * 4) * 4).applyMatrix4(M); return [b.name, +(v.x / H).toFixed(2), +(v.y / H).toFixed(2), +(v.z / H).toFixed(2), b.parent?.name]; }).filter((r) => new RegExp(rx).test(r[0])); };
