import * as THREE from 'three';
import { makeEvents } from './core/events.js';
import { makeFsm, S } from './core/fsm.js';
import { makeLoop } from './core/loop.js';
import { makeInput, PAD } from './input/input.js';
import { buildArena } from './world/arena.js';
import { buildLighting } from './world/lighting.js';
import { makePlayer, updatePlayer } from './player/controller.js';
import { makeCameraRig } from './player/camera.js';
import { makeMenus } from './ui/menus.js';
import { makeHud } from './ui/hud.js';
import { PLAYER } from './data/balance.js';
import { WEAPONS } from './data/weapons.js';
import { makeRng } from './core/rng.js';
import { makeRun, tickRun, maxHp, addXp, levelUp, hurt, passives, moveBonus, dashCooldownMul, magSize, weaponOf, xpToNext } from './progression/run.js';
import { killXp } from './progression/xp.js';
import { label, labelIndex } from './progression/difficulty.js';
import { makeOffer, applyCard } from './progression/cards.js';
import { makeOrbs } from './progression/orbs.js';
import { makeMobs } from './enemies/mobs.js';
import { makeMobRender } from './enemies/mobRender.js';
import { makeDirector, tickDirector } from './enemies/director.js';
import { makeCombat, tickCombat, damageMob, IMPLEMENTED_CARDS } from './combat/combat.js';
import { makeFx } from './combat/fx.js';
import { makeViewmodelLayer } from './combat/viewmodelLayer.js';
import { makeCardsUi } from './ui/cardsUi.js';
import { ARENA } from './world/arena.js';
import { XH_STYLES, XH_NAMES, XH_COLORS, XH_COLOR_NAMES, crosshairSvg } from './ui/crosshair.js';

const VERSION = '0.2.0 — stage 2';
const PAD_BLOCKED = 'GAMEPAD BLOCKED BY THIS VIEWER — DOWNLOAD THE FILE AND OPEN IT IN CHROME / EDGE';

// ---------- settings (persisted)
const SETTINGS_KEY = 'lastbell.settings.v1';
const settings = Object.assign({ inputMode: null, sensitivity: 1, fov: 80, damageNumbers: true, invertY: false, xhStyle: 'crossdot', xhColor: 'blood', xhSize: 1 }, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'));
const saveSettings = () => localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));

// ---------- fullscreen. Browsers only allow it from a tap/click/key (a gamepad press does not count),
// so with the setting on, any tap re-enters fullscreen if the browser dropped it.
const isFs = () => !!document.fullscreenElement;
const canFs = !!document.documentElement.requestFullscreen;
const standalone = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
function enterFs() {
  if (!canFs || isFs() || standalone) return;
  document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {});
}
function setFs(on) {
  settings.fullscreen = on; saveSettings();
  if (on) enterFs(); else if (isFs()) document.exitFullscreen().catch(() => {});
}
for (const ev of ['pointerup', 'touchend']) addEventListener(ev, () => { if (settings.fullscreen) enterFs(); }, { passive: true });

// ---------- renderer / scene
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
// Which GPU actually renders? Software rasterizers (SwiftShader / llvmpipe / Microsoft Basic Render) = hardware acceleration is off.
const GPU = (() => { try { const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
  return String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); } catch { return 'unknown'; } })();
const SOFTWARE_GPU = /swiftshader|llvmpipe|software|basic render|softpipe/i.test(GPU);
const SOFT_MSG = 'NO GPU: YOUR BROWSER RENDERS ON THE CPU — ENABLE HARDWARE ACCELERATION IN BROWSER SETTINGS AND RESTART IT';
const applyRenderScale = () => renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5) * (settings.renderScale ?? 1));
applyRenderScale();
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const applyBrightness = () => { renderer.toneMappingExposure = 1.25 * (settings.brightness ?? 1); };
applyBrightness();
renderer.autoClear = false;   // world, then the viewmodel layer on top
renderer.info.autoReset = false;   // count the whole frame (world + viewmodel), reset manually
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(settings.fov, innerWidth / innerHeight, 0.05, 300);
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

const events = makeEvents();
const fsm = makeFsm(events);
const input = makeInput(renderer.domElement);
const arena = buildArena(scene);
const lighting = buildLighting(scene, arena.torchSpots, arena.candleSpots);
const rig = makeCameraRig(camera); rig.baseFov = settings.fov;
let player = makePlayer(arena.spawnPoint);
const stats = {};
// ---------- stage 2 systems
const mobs = makeMobs(), mobRender = makeMobRender(scene), fx = makeFx(scene), orbs = makeOrbs(scene), vm = makeViewmodelLayer();
let run = makeRun(), rng = makeRng(run.seed), director = makeDirector(), combat = makeCombat();
let later = [];   // [{t, fn}] world-time scheduler for delayed procs
const tmpV = new THREE.Vector3();
let hud = null;
const applySettings = () => {
  hud?.setCrosshair(settings.xhStyle, settings.xhColor, settings.xhSize);
  if (hud) hud.showDamage = settings.damageNumbers;
  input.state.sensitivity = settings.sensitivity; rig.baseFov = settings.fov;
  if (settings.inputMode) input.state.mode = settings.inputMode;
};
applySettings();

// ---------- UI
const ui = document.getElementById('ui');
hud = makeHud(ui); applySettings();
const menus = makeMenus(ui);
const cards = makeCardsUi(ui);
let settingsReturn = S.TITLE, titleReady = false;
const lockPointer = () => { if (input.state.mode === 'kbm' && document.pointerLockElement !== renderer.domElement) renderer.domElement.requestPointerLock?.()?.catch?.(() => {}); };

const titleMenu = menus.define('title', {
  title: '<h1>LAST BELL</h1>', sub: 'PRESS ANY BUTTON', ver: VERSION, hint: '',
  items: [
    { label: 'Begin the Vigil', action: () => startRun() },
    { label: 'Settings', action: () => { settingsReturn = S.TITLE; fsm.go(S.SETTINGS); } },
    { label: 'Controls', action: () => showControls(true) },
    ...(canFs && !standalone ? [{ label: 'Fullscreen', values: [false, true], get: () => isFs() || !!settings.fullscreen, set: (v) => setFs(v), format: (v) => (v ? 'On' : 'Off') }] : []),
    { label: 'Run History', disabled: true },
  ],
});
menus.define('pause', {
  title: 'PAUSED', onBack: () => resume(),
  items: [
    { label: 'Resume', action: () => resume() },
    { label: 'Settings', action: () => { settingsReturn = S.PAUSE; fsm.go(S.SETTINGS); } },
    { label: 'Controls', action: () => showControls(true) },
    { label: 'Abandon Run', action: () => fsm.go(S.TITLE) },
  ],
});
menus.define('settings', {
  title: 'SETTINGS', onBack: () => fsm.go(settingsReturn), hint: '◂ ▸ — change · ○ / Esc — back',
  items: [
    { label: 'Controls', values: ['gamepad', 'kbm'], get: () => input.state.mode, set: (v) => { settings.inputMode = v; applySettings(); saveSettings(); }, format: (v) => (v === 'gamepad' ? 'Gamepad' : 'Keyboard + Mouse') },
    { label: 'Look Sensitivity', values: [0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.35, 1.5, 1.75, 2], get: () => settings.sensitivity, set: (v) => { settings.sensitivity = v; applySettings(); saveSettings(); }, format: (v) => v.toFixed(2) },
    { label: 'Brightness', values: [0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.35, 1.5, 1.7, 2], get: () => settings.brightness ?? 1, set: (v) => { settings.brightness = v; applyBrightness(); saveSettings(); }, format: (v) => `${Math.round(v * 100)}%` },
    { label: 'Field of View', values: [70, 75, 80, 85, 90, 95, 100, 105, 110], get: () => settings.fov, set: (v) => { settings.fov = v; applySettings(); saveSettings(); } },
    { label: 'Invert Y', values: [false, true], get: () => settings.invertY, set: (v) => { settings.invertY = v; saveSettings(); }, format: (v) => (v ? 'On' : 'Off') },
    { label: 'Crosshair', values: Object.keys(XH_STYLES), get: () => settings.xhStyle, set: (v) => { settings.xhStyle = v; applySettings(); saveSettings(); }, format: (v) => `${XH_NAMES[v]} <span style="display:inline-block;vertical-align:middle;margin-left:8px">${crosshairSvg(v, settings.xhColor, 0.8)}</span>` },
    { label: 'Crosshair Color', values: Object.keys(XH_COLORS), get: () => settings.xhColor, set: (v) => { settings.xhColor = v; applySettings(); saveSettings(); }, format: (v) => `<span style="color:${XH_COLORS[v]}">■</span> ${XH_COLOR_NAMES[v]}` },
    { label: 'Crosshair Size', values: [0.75, 1, 1.25, 1.5], get: () => settings.xhSize, set: (v) => { settings.xhSize = v; applySettings(); saveSettings(); }, format: (v) => `${Math.round(v * 100)}%` },
    ...(canFs && !standalone ? [{ label: 'Fullscreen', values: [false, true], get: () => isFs() || !!settings.fullscreen, set: (v) => setFs(v), format: (v) => (v ? 'On (tap to restore)' : 'Off') }] : []),
    { label: 'Render Scale', values: [0.5, 0.67, 0.75, 0.85, 1], get: () => settings.renderScale ?? 1, set: (v) => { settings.renderScale = v; applyRenderScale(); renderer.setSize(innerWidth, innerHeight); saveSettings(); }, format: (v) => `${Math.round(v * 100)}%` },
    { label: 'Damage Numbers', values: [true, false], get: () => settings.damageNumbers, set: (v) => { settings.damageNumbers = v; applySettings(); saveSettings(); }, format: (v) => (v ? 'On' : 'Off') },
    { label: 'Back', action: () => fsm.go(settingsReturn) },
  ],
});

const overMenu = menus.define('gameover', {
  title: 'YOU HAVE FALLEN', items: [
    { label: 'Ring Again', action: () => startRun() },
    { label: 'Return to Title', action: () => fsm.go(S.TITLE) },
  ],
});
const fmtT = (t) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const fmtN = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}k` : `${Math.round(n)}`);

events.on('state', ({ prev, next }) => {
  hud.show(next === S.PLAYING || next === S.LEVELUP);
  if (next === S.LEVELUP || next === S.GAMEOVER) document.exitPointerLock?.();
  if (next === S.GAMEOVER) {
    overMenu.sub = `SURVIVED ${fmtT(run.t)} · LEVEL ${run.level} · ${run.kills} SLAIN · TOP HIT ${fmtN(run.topHit)} · ${label(run.C).toUpperCase()}`;
    menus.open('gameover');
  }
  if (next === S.TITLE) { titleReady = false; titleMenu.sub = 'PRESS ANY BUTTON'; menus.open('title'); document.exitPointerLock?.(); }
  else if (next === S.PAUSE) { menus.open('pause'); document.exitPointerLock?.(); }
  else if (next === S.SETTINGS) menus.open('settings');
  else if (next === S.PLAYING) { menus.close(); lockPointer(); }
  if (prev === S.SETTINGS && next === S.PAUSE) document.exitPointerLock?.();
});
menus.open('title');

// Controls overlay: both layouts, current device highlighted. Closed by back / confirm.
const CTRL = [
  ['Move', 'Left Stick', 'W A S D'], ['Look', 'Right Stick', 'Mouse'], ['Jump', '✕', 'Space'],
  ['Dash', 'L1 ×2 (double tap)', 'Shift'], ['Fire / Attack', 'R2', 'Left Mouse'], ['Switch Slot', '△', 'Wheel / Tab / R'],
  ['Vampiric Wave', 'R1', 'E'], ['Sandevistan', 'L1 + R1', 'Q'], ['Interact (Bell, Reliquary)', '□', 'F'],
  ['Pause', 'Options', 'Esc'], ['Menu select / back', '✕ / ○', 'Enter / Esc'], ['Debug overlay', 'Create', 'F3'],
];
const ctrlEl = document.createElement('div'); ctrlEl.className = 'menu'; ctrlEl.id = 'menu-controls';
ui.appendChild(ctrlEl);
let controlsOpen = false, controlsReturn = null;
function showControls(on) {
  controlsOpen = on; ctrlEl.classList.toggle('on', on);
  if (!on) { if (controlsReturn) menus.open(controlsReturn); return; }
  controlsReturn = menus.active; menus.close();
  const pad = input.state.mode === 'gamepad';
  ctrlEl.innerHTML = `<h2>CONTROLS</h2><table style="border-collapse:collapse;font-size:clamp(11px,2.3vh,15px);letter-spacing:.08em">
    <tr style="opacity:.5"><td style="padding:4px 22px"></td><td style="padding:4px 22px;${pad ? 'color:#e8b75a;opacity:1' : ''}">GAMEPAD</td><td style="padding:4px 22px;${!pad ? 'color:#e8b75a;opacity:1' : ''}">KEYBOARD + MOUSE</td></tr>
    ${CTRL.map(([a, g, k]) => `<tr style="border-top:1px solid rgba(255,255,255,.08)"><td style="padding:clamp(2px,.8vh,6px) 22px;color:#bdb3a6">${a.toUpperCase()}</td><td style="padding:0 22px;${pad ? 'color:#fff' : 'opacity:.45'}">${g}</td><td style="padding:0 22px;${!pad ? 'color:#fff' : 'opacity:.45'}">${k}</td></tr>`).join('')}
  </table><div class="hint">○ / Esc — back · Skills marked here unlock in later stages</div>`;
}
ctrlEl.onclick = () => showControls(false);

function startRun() {
  player = makePlayer(arena.spawnPoint); rig.reset();
  for (const k in stats) delete stats[k];
  run = makeRun(); rng = makeRng(run.seed); director = makeDirector(); combat = makeCombat(); later = [];
  mobs.reset(); orbs.reset(); fx.reset(); hud.reset(); cards.hide(); vm.equip(run.loadout[run.slot]);
  simTime = 0; loop.worldScale = 1;
  fsm.go(S.PLAYING);
}

// ---------- level-up flow: one card pick per level, chained while levels are pending
function offerCard() {
  const allowed = new Set([...IMPLEMENTED_CARDS].filter((id) => id !== 'slot3' || run.loadout[3]));
  const offer = makeOffer(rng, run.stats, run.stacks, { luck: run.stats.luck ?? 0, allowed, cursed: false });
  cards.show(offer, run.stacks, `LEVEL ${run.level + 1}`, (pick) => {
    applyCard(run.stats, run.stacks, pick); run.picks.push(pick.id); levelUp(run);
    if (run.pendingLevels > 0) offerCard(); else fsm.go(S.PLAYING);
  });
}

// fx adapter for combat (tracers from the viewmodel muzzle, hit feedback, damage numbers)
const combatFx = {
  shot(w) { vm.shot(w); },
  swap() { vm.swap(); },
  cycle() { vm.cycle(); },
  tracer(dir, len, hit) {
    camera.updateMatrixWorld(); vm.muzzleWorld(camera, tmpV);
    const e = rig.eye ?? camera.position;
    fx.line(tmpV.x, tmpV.y, tmpV.z, e.x + dir[0] * len, e.y + dir[1] * len, e.z + dir[2] * len, hit ? 0xffd0a0 : 0x9a8a78, 0.06);
    if (hit) fx.sparks(e.x + dir[0] * len, e.y + dir[1] * len, e.z + dir[2] * len, 0xffc080, 4, 4);
  },
  slash(hit) { if (hit) hud.hitmarker(false); },
  damage(m, dmg, crit, dot) { hud.damage(m, dmg, crit); if (!dot) hud.hitmarker(false); },
  blast(x, y, z, r, c) { fx.blast(x, y, z, r, c); },
  zap(ax, ay, az, bx, by, bz) { fx.line(ax, ay, az, bx, by, bz, 0x8fd8ff, 0.15); },
};
const eyePos = { x: 0, y: 0, z: 0 };
const combatCtx = {
  get run() { return run; }, get rng() { return rng; }, mobs, world: arena.world, eye: eyePos, yaw: 0, pitch: 0, fx: combatFx,
  later: (t, fn) => later.push({ t, fn }),
  onKill(m) {
    hud.hitmarker(true);
    fx.puff(m.x, m.y, m.z, m.height, m.type === 'acolyte' ? 0x6ac8d8 : m.type === 'juggernaut' ? 0xb06a3a : 0x8a7fa8);
    orbs.drop(m.x, m.y, m.z, killXp(m.cost, run.C));
  },
};
const mobEvents = {
  onHitPlayer(m, dmg) {
    const taken = hurt(run, dmg, rng, player.dash.iframes > 0);
    if (taken > 0) hud.hurt(taken, maxHp(run));
  },
  beam(ax, ay, az, bx, by, bz) { fx.line(ax, ay, az, bx, by, bz, 0xff4ad8, 0.18); fx.sparks(bx, by, bz, 0xff70e0, 6, 5); },
  slam(x, y, z, r) { fx.blast(x, y, z, r, 0xff7a30); },
};
const mobCtx = {
  get player() { return player; }, world: arena.world, events: mobEvents,
  damageMob: (m, dmg, opts) => damageMob(combatCtx, m, dmg, opts),
  telegraph: (m, k, r) => fx.telegraph(m.x, m.y, m.z, r, k),
};
const dirCtx = {
  alive: () => mobs.alive, elitesEnabled: false, world: arena.world, get player() { return player; }, yaw: 0, half: ARENA.half,
  spawn: (type, x, z, opts) => { const m = mobs.spawn(type, x, z, run, rng, opts); if (m) fx.puff(x, 0, z, 1.2, 0x5a2a6a); },
};

function simulate(dt, wdt, inp) {
  tickRun(run, wdt);
  // player (real time; Sandevistan later slows only the world)
  const standing = Math.hypot(inp.move[0], inp.move[1]) < 0.1;
  stats.movePct = moveBonus(run); stats.dashCharges = run.stats.dashCharges ?? 0; stats.extraJumps = run.stats.extraJumps ?? 0;
  updatePlayer(player, inp, arena.world, dt, stats, dashCooldownMul(run));
  passives(run, dt, standing);
  // combat from the eye
  eyePos.x = player.x; eyePos.y = player.y + PLAYER.eyeHeight; eyePos.z = player.z;
  combatCtx.yaw = player.yaw; combatCtx.pitch = player.pitch;
  const prevId = run.loadout[run.slot];
  tickCombat(combat, dt, inp, combatCtx);
  if (run.loadout[run.slot] !== prevId) vm.equip(run.loadout[run.slot]);
  // world
  dirCtx.yaw = player.yaw;
  tickDirector(director, wdt, run, rng, dirCtx);
  mobs.update(wdt, mobCtx);
  for (const m of mobs.list) if (m.active && m.type === 'acolyte' && m.state === 'windup') fx.aimLine(m.x, m.y + 2, m.z, m.aimX, m.aimY, m.aimZ, Math.min(1, m.t / 0.95));
  for (let i = later.length - 1; i >= 0; i--) if ((later[i].t -= wdt) <= 0) { const f = later[i].fn; later.splice(i, 1); f(); }
  const xp = orbs.update(wdt, player, run.stats.magnet ?? 0);
  if (xp > 0) addXp(run, xp);
  if (run.hp <= 0) { run.hp = 0; fsm.go(S.GAMEOVER); return; }
  if (run.pendingLevels > 0) { fsm.go(S.LEVELUP); offerCard(); }
}
function resume() { fsm.go(S.PLAYING); }

document.addEventListener('pointerlockchange', () => {
  if (fsm.state === S.PLAYING && input.state.mode === 'kbm' && !document.pointerLockElement) fsm.go(S.PAUSE);
});
addEventListener('keydown', (e) => { if (e.code === 'F3') { e.preventDefault(); hud.toggleDebug(); } });
let shareWas = false;

// ---------- main loop
let simTime = 0;
const loop = makeLoop({
  update(dt, wdt) {
    input.poll(dt);
    const inp = input.state, pad = input.getPad();
    const share = !!pad?.buttons[PAD.SHARE]?.pressed; if (share && !shareWas) hud.toggleDebug(); shareWas = share;

    if (fsm.state === S.TITLE && !titleReady) {
      if (input.state.padBlocked && titleMenu.sub !== PAD_BLOCKED) { titleMenu.sub = PAD_BLOCKED; menus.open('title'); }
      if (inp.anyPressed) {
        // First device used picks the default control mode (only if the player never chose one in Settings)
        if (!settings.inputMode) { inp.mode = pad && pad.buttons.some((b) => b.pressed) ? 'gamepad' : 'kbm'; }
        titleReady = true; titleMenu.sub = SOFTWARE_GPU ? SOFT_MSG : input.state.padBlocked ? PAD_BLOCKED : '';
        menus.open('title');
      }
      inp.anyPressed = false; return;
    }
    if (controlsOpen) { if (inp.back || inp.confirm) showControls(false); return; }
    if (fsm.state === S.LEVELUP) { cards.update(inp, !!pad?.buttons[PAD.CROSS]?.pressed); return; }
    if (menus.active) { menus.update(inp, !!pad?.buttons[PAD.CROSS]?.pressed); return; }

    if (fsm.simulating) {
      if (inp.pause) { fsm.go(S.PAUSE); return; }
      if (settings.invertY) inp.look[1] = -inp.look[1];
      simulate(dt, wdt, inp);
      simTime += wdt;
    }
  },
  render(dt) {
    if (fsm.state !== S.TITLE || titleReady) rig.update(player, dt);
    else { const a = performance.now() / 9000; camera.position.set(Math.sin(a) * 30, 9, Math.cos(a) * 30); camera.lookAt(0, 6, 0); }
    lighting.update(dt, camera.position.x, camera.position.z);
    const live = fsm.state !== S.TITLE;
    if (fsm.simulating || fsm.state === S.LEVELUP) { mobRender.update(dt * loop.worldScale, mobs); fx.update(dt * loop.worldScale); orbs.render?.(dt); }
    const w = weaponOf(run);
    hud.update(dt, {
      run, player, maxHp: maxHp(run), xpNeed: xpToNext(run.level), dashCd: PLAYER.dash.cd * dashCooldownMul(run),
      label: label(run.C), labelIdx: labelIndex(run.C), rampK: w ? combat.rampIdx / magSize(run, w) : 0, weapons: WEAPONS,
      project: (x, y, z) => { tmpV.set(x, y, z).project(camera); return { x: (tmpV.x * 0.5 + 0.5) * innerWidth, y: (-tmpV.y * 0.5 + 0.5) * innerHeight, vis: tmpV.z < 1 }; },
      debugText: () => {
      const i = renderer.info.render;
      return `FPS ${loop.fps.toFixed(0)}  calls ${i.calls}  tris ${(i.triangles / 1000).toFixed(1)}k  mobs ${mobs.alive}  credits ${director.credits.toFixed(0)}\npos ${player.x.toFixed(1)} ${player.y.toFixed(2)} ${player.z.toFixed(1)}  ground ${player.onGround}\nspeed ${player.speedNow.toFixed(1)}  mode ${input.state.mode}  pad ${input.state.padConnected ? 'yes' : 'no'}\nGPU ${GPU}${SOFTWARE_GPU ? '  <<< SOFTWARE RENDERING' : ''}\nscale ${(renderer.getPixelRatio()).toFixed(2)}  ${renderer.domElement.width}x${renderer.domElement.height}`;
    } });
    renderer.info.reset(); renderer.clear();
    renderer.render(scene, camera);
    if (live && (fsm.simulating || fsm.state === S.LEVELUP || fsm.state === S.PAUSE)) {
      vm.update(dt, player, fsm.simulating ? input.state.look[0] : 0, fsm.simulating ? input.state.look[1] : 0, camera.aspect);
      renderer.clearDepth(); renderer.render(vm.scene, vm.camera);
    }
  },
});
loop.start();

// Debug/test hook (tests/smoke.mjs)
window.__SAYO = { VERSION, fsm, input, loop, scene, camera, renderer, arena, stats, menus, cards, mobs, orbs, director, get run() { return run; }, get combat() { return combat; }, get player() { return player; }, get t() { return simTime; }, startRun, grantXp: (n) => addXp(run, n), spawnMob: (type, x, z, opts) => mobs.spawn(type, x, z, run, rng, opts) };
