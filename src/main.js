import * as THREE from 'three';
import { makeDummy, HIDES, HIDE_NAME } from './world/dummy.js';
import { makeTrialsUi } from './ui/trialsUi.js';
import { makeTableUi } from './ui/tableUi.js';
import { makeHallUi } from './ui/hallUi.js';
import { feedSkin } from './combat/vmSkin.js';
import { makeDeathMarks } from './combat/deathMarks.js';
import { SKINS, echoLook, wornOn } from './progression/skins.js';
import { wornCoat, wornFace, WARDROBE } from './progression/wardrobe.js';
import { HANDS, wornHands } from './progression/hands.js';
import { makeShowcase } from './ui/showcase.js';
import { loadWallet, saveWallet, earnSouls, earnCoins, redeemUpdatePromo } from './progression/wallet.js';
import { feudOf, feudMul, oathOf, swearFeud, endOath } from './combat/feud.js';
import { makeLilyMarks } from './combat/lilyMarks.js'; import { makeNooseMarks, makeBlocks } from './combat/blockMarks.js';
import { judged, judgeMul, streakOf, stageOf, bound, calm, JUDGE, HER, BYE_COLOR, petalsOf, farewellMul } from './combat/judge.js';
import { makeEvents } from './core/events.js';
import { makeFsm, S } from './core/fsm.js';
import { makeLoop } from './core/loop.js';
import { makeInterp } from './core/interp.js';
import { makePerf } from './core/perf.js';
import { warm } from './core/warm.js';
import { makeInput, PAD } from './input/input.js';
import { makeTouch } from './input/touch.js';
import { touchArt } from './input/touchArt.js';
import { DEFS as HUD_DEFS } from './ui/hudArt.js';
import { buildArena } from './world/arena.js';
import { LOCATIONS, buildLocation } from './world/locations.js';
import { loadGlbProps, glbAllReady } from './world/glbProps.js';
import { buildLighting, POINT_PX } from './world/lighting.js'; import { makeSplit } from './core/split.js'; import { capTextures } from './core/texcap.js';
import { paint, makeFarCull } from './world/lean.js';
import { makePlayer, updatePlayer } from './player/controller.js';
import { makeCameraRig } from './player/camera.js';
import { makeMenus } from './ui/menus.js';
import { makeHud } from './ui/hud.js';
import { PLAYER, BELL, RAISE, CHEST, ELITES } from './data/balance.js';
// the night deepens: a banner each time the threat label steps up, with what it means in numbers
let threatIdx = 0;
function noteThreat(i) {
  if (i > threatIdx && fsm.state === S.PLAYING && run.t > 5) hud.banner(label(run.C).toUpperCase(), `THE NIGHT DEEPENS · FOES HP ×${mobHpMul(run.mobLevel).toFixed(1)} · DMG ×${mobDmgMul(run.mobLevel).toFixed(1)}`, 3);
  threatIdx = run.t < 1 ? i : Math.max(threatIdx, i); return i;
}
const fmtClock = (t) => { t = Math.max(0, Math.ceil(t)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
import { WEAPONS, MELEE } from './data/weapons.js';
import { makeRng } from './core/rng.js';
import { makeRun, tickRun, maxHp, addXp, levelUp, hurt, heal, passives, moveBonus, dashCooldownMul, magSize, weaponOf, xpToNext } from './progression/run.js';
import { killXp } from './progression/xp.js';
import { label, labelIndex, mobHpMul, mobDmgMul } from './progression/difficulty.js';
import { CARDS } from './data/cards.js';
import { isFull, makeOffer, applyCard, sacrificial, removeCard } from './progression/cards.js';
import { makeOrbs } from './progression/orbs.js';
import { COVENANTS, COV_AT, covCount, updateCovenants } from './progression/covenants.js';
import { BONDS, temper, WAKE } from './progression/bonds.js';
import { UNIONS, updateUnions } from './progression/unions.js';
import { PACTS, MERCHANT, offerPacts, strikePact } from './progression/pacts.js';
import { QUESTS, QUEST, takeQuest, tickQuest, nextQuestId, openPts, questHurt, questKill } from './progression/quests.js';
import { makeRiteProps } from './world/riteProps.js';
import { RITES, RITE, startRite, tickRite, riteText, drawn } from './world/rites.js';
import { makeMobSwings } from './enemies/mobSwings.js';
import { makeAttackRender, DECAL } from './enemies/attackRender.js';
import { makeBossAura } from './enemies/bossAura.js';
import { MOVE_CALL } from './enemies/bossMoves.js';
import { makeMarkers } from './ui/markers.js';
import { OMENS, makeOmens, setOmen, tickOmens, omenK, omenSum } from './progression/omens.js';
import { VOWS, newVow, vowEvent } from './progression/vows.js';
import { DEEDS, loadMeta, saveMeta, recordRun, counts, unlocked, applyArmoury } from './progression/deeds.js';
import { makeOmenUi } from './ui/omenUi.js';
import { makeWeaponFx } from './combat/weaponFx.js';
import { makeMobs, AI } from './enemies/mobs.js';
import { makeMobRender } from './enemies/mobRender.js';
import { makeEyeMobs } from './enemies/eyeMobs.js';
import { makeSkinnedMobs } from './enemies/skinnedMobs.js';
import { makeDirector, creditRate, tickDirector, findSpawnPoint } from './enemies/director.js';
import { roundsOf, veinOpen } from './combat/reload.js';
import { makeCombat, tickCombat, damageMob, killProcs, IMPLEMENTED_CARDS } from './combat/combat.js';
import { makeCoop, shadowBoss, COOP_CREDIT_MUL, COOP_BOSS_HP, COOP_MOB_HP, TURN_KEY } from './net/coop.js';
import { makeFriends, readCode, showCode, isFriendCode } from './net/friends.js';
import { makeNewsUi } from './ui/newsUi.js';
import { NEWS, unseenNews } from './data/news.js';
import { makeCodeSlab, makeCallUi } from './ui/summonUi.js';
import { NET_ERRORS, peerOptions } from './net/net.js';
import { makeAvatar } from './net/avatar.js';
import { makeFx } from './combat/fx.js';
import { makeWaveRender } from './combat/waveRender.js';
import { makeBossFace } from './ui/bossFace.js';
import { makeDeathMaw } from './ui/deathMaw.js';
import { makeMenuFace } from './ui/menuFace.js';
import { makeArrival } from './ui/arrival.js'; import { makeInscription, stays } from './ui/inscription.js';
import { WAGER, startWager, tickWager, endWager, wagerDue, wagerKill, wagerWave, tickPace } from './progression/wager.js';
import { makeWagerUi } from './ui/wagerUi.js';
import { makeEyeAllies } from './combat/eyeAllies.js';
import { MINION, SUMMON_STATS, minionStats } from './combat/minions.js';
import { pactIcon, pactDeal } from './ui/pactIcons.js';
import './ui/pactArt.js';
import { makeViewmodelLayer } from './combat/viewmodelLayer.js';
import { makeSwarm } from './combat/melee/swarm.js';
import { makeInk } from './combat/melee/riftInk.js';
import { makeWorldActs } from './combat/worldActs.js'; import { makeHangman } from './combat/hangman.js'; import { hangmanFor } from './combat/actTimes.js';
import { weaponHunt, huntCooldown, callHunt, aimAt, chainFrom, goalOf } from './combat/hunt.js';
import { CROWN, callProcession, processionSteps, hunterOf, aheadOf, weaponArt } from './combat/swordArt.js';
import { stopReload } from './combat/reload.js';
import { makeMeleeWorldFx } from './combat/melee/worldFx.js';
import { makeCardsUi, fmtVal } from './ui/cardsUi.js';
import { makeSpinUi } from './ui/spinUi.js';
import { makeInventoryUi } from './ui/inventoryUi.js';
import { RELICS, RELIC_IDS, makeRelicState, useRelic, tickRelics, relicCooldown } from './progression/relics.js';
import { makeShrines, tickShrines, spawnShrine, nearestShrine, makeShrineRender, SHRINE, SHRINE_TYPES } from './world/shrines.js';
import { rollRarity } from './progression/cards.js';
import { makeReliquaries } from './world/reliquary3d.js';
import { chestChance, spin, reel, spinTable, TIER_CARD } from './progression/reliquary.js';
import { rollCard } from './progression/cards.js';
import { makeSkills, tickSkills, waveCooldown, sandeCooldown, waveArt } from './combat/skills.js';
import { drawInvitation } from './combat/invitationFx.js';
import { aimAssist } from './combat/aimAssist.js';
import { seeker, shove } from './combat/combat.js';
import { letGo } from './combat/ascent.js';
import { makeFlightVeil } from './combat/flightVeil.js';
import { makeEyeNoise } from './combat/eyeNoise.js';
import { makeAffixes, assignAffix, tickAffixes, onElitHitPlayer, onEliteDeath, resetAffixes } from './enemies/affixes.js';
import { AFFIXES, MOBS } from './data/enemies.js';
import { groundAt, rayBlocked, resolve } from './world/collision.js';
import { playerDmgMul } from './progression/xp.js';
import { PORTAL, makePortalRender } from './world/portal.js';
import { plainHazard, makeHazards, tickHazards, shootHazards, resetHazards, addRing, addShock } from './enemies/hazards.js';
import { bossHpAfter, spawnBoss, tickBoss, BOSS_CFG, HEAVY, MOVE_NAMES, PHASE2 } from './enemies/bossAI.js';
import { makeBossRender } from './enemies/bossRender.js';
import { armorNow, bossArmor, mobArmor } from './combat/armor.js';
import { bossesOf, thinPack, makeBell, tickBell, ringBell, bellCreditMul, canRing, bellWait, bellArmour, bellArmourNext } from './world/bell.js';
import { BOSSES } from './data/bosses.js'; import { NEW_BODY } from './enemies/newBosses.js';
import { bossForIndex } from './enemies/bossAI.js';
import { DIFFICULTIES } from './data/balance.js';
import { packRun, writeSave, loadSave, clearSave, plain } from './progression/save.js';
import { SETTINGS_KEY, loadProfile, saveProfile, profileStats, exportAll, importAll, eraseAll, cleanName } from './progression/profile.js';
import { VM_RANGE, VM_PRESETS, VM_DUAL_PRESETS, vmPlace } from './combat/viewmodelLayer.js';
import { makeRecord, loadHistory, saveRecord, records, weaponName, diffName } from './progression/history.js';
import { bloodyKill } from './combat/vmNoir.js';
import { XH_STYLES, XH_NAMES, XH_COLORS, XH_COLOR_NAMES, crosshairSvg } from './ui/crosshair.js';
import { GFX, initGfx, wantsAA, setPreset, setGfx, PRESET_IDS, PRESET_NAMES, ADVANCED } from './core/gfx.js';
import { CREDITS_HTML } from './ui/credits.js';

const VERSION = '0.64.0 — a heart in the hand';
const PAD_BLOCKED = 'GAMEPAD BLOCKED BY THIS VIEWER — DOWNLOAD THE FILE AND OPEN IT IN CHROME / EDGE';

// ---------- settings (persisted)
function readJson(key) { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; } }   // broken text must never keep the game from starting
const settings = Object.assign({ inputMode: null, sensitivity: 1, fov: 80, damageNumbers: true, invertY: false, aimAssist: 1, xhStyle: 'crossdot', xhColor: 'blood', xhSize: 1 }, readJson(SETTINGS_KEY));
if (!DIFFICULTIES[settings.difficulty]) delete settings.difficulty;
const saveSettings = () => { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* storage full or closed: the settings live until the tab does */ } };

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
const renderer = new THREE.WebGLRenderer({ antialias: wantsAA(settings), powerPreference: 'high-performance' });
// Which GPU actually renders? Software rasterizers (SwiftShader / llvmpipe / Microsoft Basic Render) = hardware acceleration is off.
const GPU = (() => { try { const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
  return String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); } catch { return 'unknown'; } })();
const gpuName = (s) => (/ANGLE \([^,]+, ([^,(]+)/.exec(s)?.[1] ?? s).replace(/[<>]/g, '').replace(/ Direct3D.*/, '').trim().slice(0, 60).toUpperCase();
const SOFTWARE_GPU = /swiftshader|llvmpipe|software|basic render|softpipe/i.test(GPU);
initGfx(settings, GPU); saveSettings();
renderer.capabilities.maxTextureSize = Math.min(renderer.capabilities.maxTextureSize, GFX.gunTex);   // three.js shrinks anything larger while uploading; the place and the creatures have limits of their own (core/texcap.js)
const SOFT_MSG = 'NO GPU: YOUR BROWSER RENDERS ON THE CPU — ENABLE HARDWARE ACCELERATION IN BROWSER SETTINGS AND RESTART IT';
// Dynamic resolution (phones): drops render scale in 10% steps while FPS < 40, recovers when it is comfortably above 57.
let dynK = 1, dynLow = 0, dynHigh = 0, dynWait = 6, dynUp = 0;   // dynWait doubles every time a step back up did not hold: each change of size is a hitch of its own
const applyRenderScale = () => renderer.setPixelRatio(Math.min(devicePixelRatio, GFX.pixelCap) * GFX.renderScale * (GFX.worldRes < 1 ? 1 : dynK));   // with a world of its own size it is the world that gives way, and the guns stay sharp
function tickDynRes(dt, fps) {
  if (settings.dynRes === false || navigator.webdriver) { if (dynK !== 1) { dynK = 1; applyRenderScale(); renderer.setSize(innerWidth, innerHeight); } return; }
  const top = Math.min(60, GFX.fpsCap || 60); dynUp += dt;
  dynLow = fps < top * 0.67 ? dynLow + dt : 0; dynHigh = fps > top * 0.95 ? dynHigh + dt : 0;
  const k0 = dynK;
  if (dynLow > 1.5) { if (dynUp < 12) dynWait = Math.min(120, dynWait * 2); dynK = Math.max(settings.dynFloor ?? 0.7, +(dynK - 0.1).toFixed(2)); dynLow = 0; }
  else if (dynHigh > dynWait && dynK < 1) { dynK = Math.min(1, +(dynK + 0.1).toFixed(2)); dynHigh = dynUp = 0; }
  if (dynK !== k0 && GFX.worldRes >= 1) { applyRenderScale(); renderer.setSize(innerWidth, innerHeight); }
}
renderer.debug.checkShaderErrors = !!navigator.webdriver;   // asking for the log makes the driver finish every shader on the spot
const perf = makePerf(renderer.getContext());
applyRenderScale();
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
let locExposure = 1;
const applyBrightness = () => { renderer.toneMappingExposure = 1.25 * (settings.brightness ?? 1) * locExposure; };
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
let arena = buildArena(scene); if (!GFX.surface) plainSurfaces(arena.group); capTextures(arena.group, GFX.texMax);
const split = makeSplit(renderer, scene, camera);   // the world small, the rest sharp
let farCull = makeFarCull(arena.group); const repaint = () => { if (GFX.shade === 0) paint(scene); };
if (GFX.shade === 0) { let n = -1; setInterval(() => { const now = scene.children.length + split.fx.children.length + arena.group.children.length; if (now !== n) { n = now; repaint(); } }, 700); }   // models that arrive late
loadGlbProps();   // oaks / angel for the outdoor locations (ready long before the first portal)
let lighting = buildLighting(scene, arena.torchSpots, arena.candleSpots, arena.lightingPalette);
locExposure = arena.lightingPalette?.exposure ?? 1; applyBrightness();
let locIndex = 0, locSeed = 1337, portal = null;   // portal: {x,y,z,t} once the location's Grand boss falls
const rig = makeCameraRig(camera); rig.baseFov = settings.fov;
let player = makePlayer(arena.spawnPoint);
const stats = {};
// ---------- stage 2 systems
const mobs = makeMobs(), mobRender = makeMobRender(scene), fx = makeFx(split.fx), eyeAllies = makeEyeAllies(split.fx), skinned = makeSkinnedMobs(scene, fx), orbs = makeOrbs(split.fx), vm = makeViewmodelLayer();
const veil = makeFlightVeil(vm.scene), eyeNoise = makeEyeNoise(vm.scene, (w, own) => hud.whisper(w, own));
let run = makeRun(), rng = makeRng(run.seed), director = makeDirector(), combat = makeCombat();
let later = [];   // [{t, fn}] world-time scheduler for delayed procs
let skills = makeSkills(), ghosts = [], eyeIn = 1, aimTarget = null;
const dummy = makeDummy(scene, mobs);
const affixes = makeAffixes(), reliq = makeReliquaries(scene);
const hazards = makeHazards(), bossRender = makeBossRender(scene, { fx, prey: camera.position, ground: (x, z, y) => groundAt(arena.world, x, z, 0.6, y) }), attacks = makeAttackRender(split.fx), bossAura = makeBossAura(split.fx, fx, { ground: (x, z, y) => groundAt(arena.world, x, z, 1, y + 1), turned: (b) => bossTurns(b), scale: () => Math.min(1, GFX.particles) }), swings = makeMobSwings(fx.im, fx), eyeMobs = makeEyeMobs(scene, fx);
let bell = makeBell(), rewards = [], rewardAt = 0, godMode = false;   // rewards: queued UI steps (boss spin, boss card) — run after level-ups
// The driver took the GPU away (phones do it when memory runs out): the vigil is saved, a reload brings it back
renderer.domElement.addEventListener('webglcontextlost', (e) => {
  e.preventDefault(); saveRun(); loop.stop(); const d = document.createElement('div');
  d.style.cssText = 'position:fixed;inset:0;z-index:60;background:#0a0406;color:#e8b75a;display:flex;align-items:center;justify-content:center;text-align:center;font:600 18px/1.8 Georgia,serif;letter-spacing:.12em;padding:8vw';
  d.innerHTML = 'THE DEVICE RAN OUT OF GRAPHICS MEMORY<br>TAP TO RELOAD, THEN CHOOSE CONTINUE'; d.onclick = () => location.reload(); document.body.appendChild(d);
});
const swarm = makeSwarm(split.fx, { camera, prep: (o) => { o.visible = true; renderer.compileAsync?.(o, camera, scene)?.catch?.(() => {}); o.visible = false; } }), riteProps = makeRiteProps(scene), avatar = makeAvatar(split.fx, false, (o) => renderer.compileAsync?.(o, camera, scene), (at, skin) => ghostCrown(at, skin), (eye, yaw, pitch, n, reach) => { const c = { mobs, world: arena.world, eye, yaw, pitch }, m = aimAt(c, reach); return m ? chainFrom(c, m, n, reach).map(goalOf) : []; }), shrineRender = makeShrineRender(scene), portalRender = makePortalRender(scene);
const ink = vm.melee.ink = makeInk(split.fx, { prep: (o) => { o.visible = true; renderer.compileAsync?.(o, camera, scene)?.catch?.(() => {}); o.visible = false; }, room: (p, dx, dz, max) => rayBlocked(arena.world, p.x, p.y, p.z, dx, 0, dz, max), floor: () => groundAt(arena.world, player.x, player.z, 0.3, player.y) });   // what "They Are Closer" writes in the air
const acts = makeWorldActs(split.fx, { env: () => vm.env, prep: (o) => { const v = o.visible; o.visible = true; renderer.compileAsync?.(o, camera, scene)?.catch?.(() => {}); o.visible = v; }, ground: (x, z, y) => groundAt(arena.world, x, z, 0.5, y + 0.6) });   // what VICTORIA's Condemned do at a VERDICT
const hangman = makeHangman(split.fx, { env: () => vm.env, upload: (t) => renderer.initTexture(t), prep: (o) => { const v = o.visible; o.visible = true; renderer.compileAsync?.(o, camera, scene)?.catch?.(() => {}); o.visible = v; }, ground: (x, z, y) => groundAt(arena.world, x, z, 0.5, y + 0.6) });   // who comes for them when SAYONARA "After You" says goodbye
ink.onSign(() => { rig.shake = Math.max(rig.shake, 0.14); });
let relicSt = makeRelicState(), shrines = makeShrines();
let localScale = 1, darkNow = 0, chestClaimT = 0, omens = makeOmens();
const tmpV = new THREE.Vector3();
let hud = null;
const lilies = makeLilyMarks(split.fx), nooses = makeNooseMarks(split.fx), blocks = makeBlocks(split.fx, () => GFX.particles != null && GFX.particles < 0.6), doomed = () => SKINS[coatOf('sayonara')]?.shell === 'headsman';      // on whom the farewell comes down as a blade
const blockHit = (s) => { rig.shake = Math.max(rig.shake, 0.05 + 0.07 * s.k); fx.sparks(s.x, s.y, s.z, 0x5a5148, 5, 2); };
let byeAt = 0, byeN = 0;
const deathMarks = makeDeathMarks(split.fx, fx, () => GFX.particles ?? 1);
const applySettings = () => {
  hud?.setCrosshair(settings.xhStyle, settings.xhColor, settings.xhSize);
  if (hud) hud.showDamage = settings.damageNumbers;
  input.state.sensitivity = settings.sensitivity; rig.baseFov = settings.fov;
  if (settings.inputMode) input.state.mode = settings.inputMode;
  vm.setPlace(settings.vm);
};
applySettings();

// ---------- UI
const ui = document.getElementById('ui');
// FPS counter (Settings → Graphics): tiny, bottom-right, above everything
const fpsEl = Object.assign(document.createElement('div'), { id: 'fps' });
fpsEl.style.cssText = 'position:fixed;right:10px;bottom:8px;z-index:40;font:600 12px ui-monospace,monospace;color:#c9a27a;text-shadow:0 0 4px #000,0 1px 0 #000;letter-spacing:.08em;pointer-events:none';
fpsEl.style.display = GFX.fpsCounter ? 'block' : 'none'; document.body.appendChild(fpsEl);
let fpsT = 0;
hud = makeHud(ui); applySettings();
const touch = makeTouch(ui, touchArt(), HUD_DEFS, () => settings.touch, (l) => { settings.touch = l; saveSettings(); }); input.setScreen(touch);
const keyName = (pad, key, seal) => ({ gamepad: pad, touch: seal })[input.state.mode] ?? key;
const menus = makeMenus(ui);
const waveRender = makeWaveRender(split.fx), bossFace = makeBossFace(document.body), arrival = makeArrival(document.body), inscription = makeInscription(ui), deathMaw = makeDeathMaw(ui), menuFace = makeMenuFace(ui);
// Cutscenes stop the world when you play alone; with a partner they run over it. Automated runs skip them unless they ask.
const scenesOn = () => settings.scenes !== false && (!navigator.webdriver || window.__scenes);
const skipHint = () => (input.state.mode === 'gamepad' ? 'CROSS · SKIP' : input.state.mode === 'touch' ? '' : 'SPACE · SKIP');
function arrive(i) {
  if (!scenesOn()) return false;
  arrival.start(arena.world, { x: player.x, y: player.y + PLAYER.eyeHeight, z: player.z }, player.yaw, LOCATIONS[i], skipHint()); return true;
}
const cards = makeCardsUi(ui), omenUi = makeOmenUi(document.getElementById('hud')), wagerUi = makeWagerUi(document.getElementById('hud')), markers = makeMarkers(document.getElementById('hud'));
const spinUi = makeSpinUi(ui);
const invUi = makeInventoryUi(ui);
const trialsUi = makeTrialsUi(ui, { run: () => run, weapon: trialWeapon, card: takeCard, clear: clearCards, full: (c) => isFull(c, run.stats, run.stacks), coat: (gun) => coatOf(gun), wear: (gun, id) => { trySkin[gun] = id; vm.redress(); }, hand: () => handsOn(), wearHand: (id) => { tryHands = id; putOn(); } });
let settingsReturn = S.TITLE, titleReady = false;
const lockPointer = () => { if (input.state.mode === 'kbm' && document.pointerLockElement !== renderer.domElement) renderer.domElement.requestPointerLock?.()?.catch?.(() => {}); };

const titleMenu = menus.define('title', {
  title: `<svg class="crest" viewBox="0 0 100 100"><defs><linearGradient id="mnG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6e2a8"/><stop offset=".45" stop-color="#c79a4e"/><stop offset="1" stop-color="#6e4a1e"/></linearGradient><radialGradient id="mnC" cx="50%" cy="45%" r="55%"><stop offset="0" stop-color="#7a0a16"/><stop offset=".55" stop-color="#2a0307"/><stop offset="1" stop-color="#080203"/></radialGradient></defs><g class="ring"><circle cx="50" cy="50" r="47" fill="none" stroke="url(#mnG)" stroke-width="1.4"/><circle cx="50" cy="50" r="43" fill="none" stroke="#4a3620" stroke-width=".8" stroke-dasharray="1.5 3.2"/>${Array.from({ length: 12 }, (_, i) => `<path d="M50 3l1.6 4-1.6 2-1.6-2z" fill="#c79a4e" transform="rotate(${i * 30} 50 50)"/>`).join('')}</g><circle cx="50" cy="50" r="38" fill="url(#mnC)" stroke="#6e4a1e"/><path d="M50 22c-3 0-4 2-4 4-9 2-13 10-13 20v10l-5 7h44l-5-7V46c0-10-4-18-13-20 0-2-1-4-4-4z" fill="url(#mnG)" stroke="#2a1a0c" stroke-width=".8"/><path d="M36 58h28" stroke="#6e4a1e" stroke-width="1.4"/><circle cx="50" cy="69" r="4.2" fill="url(#mnG)" stroke="#2a1a0c" stroke-width=".8"/><path d="M50 30v24M44 38h12" stroke="#7a0a16" stroke-width="2.2"/></svg><h1>LAST BELL</h1>`, sub: 'PRESS ANY BUTTON', ver: VERSION, hint: '',
  items: [
    { label: 'Continue', action: () => continueRun() },
    { label: 'Begin the Vigil', action: () => { diffMenu.sub = solo() ? 'YOUR SAVED VIGIL WILL END' : ''; diffMenu.sel = 1 + Math.max(0, Object.keys(DIFFICULTIES).indexOf(settings.difficulty ?? 'requiem')); refreshDiff(); menus.open('difficulty'); } },
    { label: 'Play Together', action: () => { coopMsg = ''; openCoop(); } },
    { label: 'Arsenal', action: () => openTable() },
    { label: 'One More', action: () => openHall() },
    { label: 'Settings', action: () => { settingsReturn = S.TITLE; fsm.go(S.SETTINGS); } },
    { label: 'Controls', action: () => showControls(true) },
    ...(canFs && !standalone ? [{ label: 'Fullscreen', values: [false, true], get: () => isFs() || !!settings.fullscreen, set: (v) => setFs(v), format: (v) => (v ? 'On' : 'Off') }] : []),
    { label: 'Armoury & Deeds', action: () => { refreshArmoury(); menus.open('armoury'); } },
    { label: 'Profile', action: () => { refreshProfile(); menus.open('profile'); } },
    { label: 'Run History', action: () => showHistory(true) },
    { label: 'What’s New', action: () => news.show(NEWS.slice(0, 3)) },
    { label: 'Credits', action: () => menus.open('credits') },
  ],
});
// "Continue" stands first whenever a vigil is saved
const TITLE_ITEMS = titleMenu.items, solo = () => loadSave(localStorage, LOCATIONS.length);
function refreshTitle() {
  const s = solo(), was = titleMenu.items[titleMenu.sel];
  if (s) TITLE_ITEMS[0].label = `Continue  <small>${DIFFICULTIES[s.run.difficulty].name} · ${LOCATIONS[s.loc].name} · Lv ${s.run.level} · ${fmtT(s.run.t)}</small>`;
  { const i = TITLE_ITEMS.find((o) => o.label.startsWith('One More')); i.label = `One More  <small>✦ ${fmtN(Math.floor(wallet.souls))} · ◉ ${wallet.coins}</small>`; }
  titleMenu.items = s ? TITLE_ITEMS : TITLE_ITEMS.slice(1); titleMenu.sel = Math.max(0, titleMenu.items.indexOf(was));
  titleMenu.ver = `${loadProfile(localStorage).name.toUpperCase()} · ${VERSION.toUpperCase()}`;
}
// ---------- profile: who you are, what you have done, and a backup of it all
const ago = (t) => { const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60); return h ? `${h} H ${m} MIN` : `${m} MIN`; };
const typeName = (id) => MOBS[id]?.name ?? BOSSES.find((b) => b.id === id)?.name ?? id;
const profMenu = menus.define('profile', { title: 'PROFILE', sub: '', items: [], onBack: () => menus.open('title') });
let eraseArmed = false, profMsg = '';
function refreshProfile() {
  const p = profileStats(localStorage), m = p.m;
  const cell = (k, v) => `<div style="padding:.5vh 0"><div style="opacity:.55;font-size:.8em">${k}</div><div style="color:#ffd77a;font-size:1.25em">${v}</div></div>`;
  profMenu.title = p.name.toUpperCase();
  profMenu.sub = `<div style="display:grid;grid-template-columns:repeat(4,auto);gap:0 clamp(16px,3.4vw,46px);letter-spacing:.12em">${[
    ['VIGILS', m.runs], ['TIME IN THE DARK', ago(m.time)], ['SLAIN', fmtN(m.kills)], ['BOSSES', m.bosses],
    ['AVERAGE VIGIL', fmtT(p.avg)], ['LONGEST', fmtT(m.bestTime)], ['BEST COMBO', `×${m.bestCombo}`], ['TOP HIT', fmtN(m.topHit)],
    ['FAVOURITE WEAPON', p.weapon ? weaponName(p.weapon[0]) : '—'], ['MOST SLAIN', p.foe ? `${typeName(p.foe[0])} · ${fmtN(p.foe[1])}` : '—'], ['NEMESIS', p.nemesis ? `${p.nemesis[0]} · ${p.nemesis[1]}` : '—'], ['DEEDS', `${m.done.length} / ${DEEDS.length}`],
    ['TOTAL DAMAGE', fmtN(m.damage)], ['ELITES', fmtN(m.elites)], ['VOWS KEPT', m.vows], ['SINCE', p.since ? new Date(p.since).toLocaleDateString() : 'TONIGHT'],
  ].map(([k, v]) => cell(k, v)).join('')}</div>`;
  profMenu.hint = profMsg || '✕ / Enter — select · ○ / Esc — back';
  profMenu.items = [
    { label: 'Change Name', action: () => { if (rename()) profileMsg('NAME CHANGED'); } },
    { label: 'Redeem Promo Code', action: () => {
      const code = prompt('Enter your update promo code', ''); if (code === null) return;
      const reward = redeemUpdatePromo(localStorage, wallet, code);
      if (reward.status === 'ok') { walletDirty = false; refreshTitle(); profileMsg(`COMPENSATION RECEIVED · +${reward.coins} BOSS COINS${reward.souls ? ` · +${reward.souls} SOULS` : ''}`); }
      else profileMsg(reward.status === 'used' ? 'CODE ALREADY REDEEMED' : reward.status === 'save-failed' ? 'COULD NOT SAVE · TRY AGAIN' : 'INVALID PROMO CODE');
    } },
    { label: 'Run History', action: () => showHistory(true) },
    { label: 'Save Backup to File', action: () => {
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([exportAll(localStorage)], { type: 'application/json' })); a.download = `last-bell-${new Date().toISOString().slice(0, 10)}.json`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000); profileMsg('BACKUP SAVED TO YOUR DOWNLOADS');
    } },
    { label: 'Load Backup from File', action: () => {
      const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json';
      f.onchange = async () => { const t = f.files[0] && f.files[0].size < 5e6 ? await f.files[0].text() : ''; if (importAll(localStorage, t)) { walletDirty = false; location.reload(); } else profileMsg('THIS FILE IS NOT A LAST BELL BACKUP · NOTHING CHANGED'); };
      f.click();
    } },
    { label: eraseArmed ? 'Press again to erase everything' : 'Erase Profile', action: () => { if (!eraseArmed) { eraseArmed = true; profileMsg('PROGRESS, HISTORY AND THE SAVED VIGIL WILL BE LOST · SETTINGS STAY'); return; } eraseAll(localStorage); meta = loadMeta(localStorage); wallet = loadWallet(localStorage, meta); walletDirty = false; putOn(); profileMsg('ERASED'); } },
    { label: 'Back', action: () => menus.open('title') },
  ];
}
function profileMsg(t) { const armed = eraseArmed && t.startsWith('PROGRESS'); profMsg = t; eraseArmed = armed; refreshProfile(); menus.rerender(); profMsg = ''; }
// The wallet lives in memory and goes to the disk every few seconds, on every purchase and when the page is left
const myGuns = () => [...new Set([...unlocked(meta, 'gun', wallet.guns), ...unlocked(meta, 'blade', wallet.guns)])];
const handOf = (slot) => { const k = slot === 1 ? 'gun' : 'blade', L = unlocked(meta, k, wallet.guns); return L.includes(meta.pick[k]) ? meta.pick[k] : L[0]; };
const handsText = () => `${WEAPONS[handOf(1)].name} · ${WEAPONS[handOf(2)].name}`;
function flushWallet() { if (!walletDirty) return; walletDirty = false; saveWallet(localStorage, wallet); }
const showcase = makeShowcase();
const table = makeTableUi(ui, { scene: showcase, wallet: () => wallet, guns: myGuns, pick: handOf, save: () => { walletDirty = true; flushWallet(); },
  choose: (slot, id) => { meta.pick[slot === 1 ? 'gun' : 'blade'] = id; saveMeta(localStorage, meta); },
  worn: (gun) => wornOn(wallet, gun), wear: (gun, id) => { if (id) wallet.wear[gun] = id; else delete wallet.wear[gun]; walletDirty = true; flushWallet(); vm.redress(); },
  hand: () => wornHands(wallet), wearHand: (id) => { if (id) wallet.dress.hands = id; else delete wallet.dress.hands; walletDirty = true; flushWallet(); putOn(); } });
const hall = makeHallUi(ui, { scene: showcase, wallet: () => wallet, guns: myGuns, save: () => { walletDirty = true; flushWallet(); }, fast: () => !!settings.fastReel, scares: () => settings.scares !== false, setFast: (v) => { settings.fastReel = v; saveSettings(); },
  pick: (gun) => { meta.pick[WEAPONS[gun].slot === 1 ? 'gun' : 'blade'] = gun; saveMeta(localStorage, meta); }, redress: () => { vm.redress(); putOn(); } });
/** What the hunter wears out of the vestry and off the butcher's table: the interface, the sleeves, the hands (the partner gets coat and hands with every pose). */
function putOn() { hud.wear(WARDROBE[wornFace(wallet)] ?? null); vm.wear(WARDROBE[wornCoat(wallet)] ?? null); vm.hands(HANDS[handsOn()]?.look ?? null); }
function openHall() { meta = loadMeta(localStorage); menus.close(); hall.show(); }
function closeHall() { hall.hide(); refreshTitle(); menus.open('title'); }
let tableBack = 'title';
function openTable(back = 'title') { meta = loadMeta(localStorage); tableBack = back; menus.close(); table.show(); }
function closeTable() { table.hide(); refreshTitle(); if (tableBack === 'difficulty') refreshDiff(); if (tableBack === 'lobby') { if (!coop.net) { openCoop(); return; } else refreshLobby(); } menus.open(tableBack); }
// Armoury: what you walk in with. Deeds (lifetime achievements) unlock the options; none of them is stronger than a normal start, only different.
let meta = loadMeta(localStorage), wallet = loadWallet(localStorage, meta), walletDirty = false;
let tryHands; const handsOn = () => (run?.tested && tryHands !== undefined ? tryHands : wornHands(wallet));   // the same for hands (undefined: his own choice)
let burstKind = null; const trySkin = {};   // Trials: any coat in the hands, owned or not. Only while the vigil does not count; the wallet never hears of it
const coatOf = (gun) => (run?.tested && trySkin[gun] !== undefined ? trySkin[gun] : wornOn(wallet, gun));
/** Whoever carries that sword is never alone: in the hand, in flight, and with the other weapon out. */
function haunted() { let g = null; if (run) for (const k in run.loadout) if (WEAPONS[run.loadout[k]]?.feud && SKINS[coatOf(run.loadout[k])]?.body === 'rift') { g = k; break; } swarm.haunt(g === null ? 0 : Math.min(1, 0.35 + 0.65 * Math.max(feudOf(run), oathOf(run)) / 100), g !== null && String(run.slot) === String(g) && vm.flying); }
swarm.onSlam((k, at) => { if (at?.() !== player) return; rig.shake = Math.max(rig.shake, 0.42 * k); if (k >= 1) player.fovKick = Math.max(player.fovKick, 3); });   // the sky has only just been got shut
vm.eye = camera; vm.skins(coatOf, (s, gun) => { burstKind = s?.burst ?? null; if (s?.body) swarm.wake(s.body); if (s?.body === 'rift') ink.wake(); acts.wake(s?.id); hud?.hitStyle(burstKind ?? (WEAPONS[gun]?.feud ? 'blades' : null)); });
vm.guest(() => !!run && fsm.simulating && doomed() && Object.values(run.loadout).includes('sayonara') && run.loadout[run.slot] !== 'sayonara'); vm.lotus(() => { if (!run) return -1; for (const s in run.loadout) { const g = run.loadout[s]; if (WEAPONS[g]?.feud && SKINS[coatOf(g)]?.body) return Math.min(1, Math.max(feudOf(run), oathOf(run)) / 100); } return -1; }, () => { for (const s in run?.loadout ?? {}) { const b = SKINS[coatOf(run.loadout[s])]?.body; if (b) return b; } });   // the flower over the forefinger lives on what the sword has killed
const coatKept = () => { if (!run) return null; for (const k in run.loadout) if (run.loadout[k] === 'victoria' && String(k) !== String(run.slot)) return coatOf('victoria'); return null; }; vm.kept(coatKept); vm.scares(() => settings.scares !== false, () => hud.invitationVeil(true));   // she is carried, another weapon is held
const keepName = (k) => (k === 'none' ? 'None' : k === 'rerolls' ? 'Two extra rerolls' : RELICS[k].name);
const giveName = (d) => (d.give.keep ? keepName(d.give.keep) : WEAPONS[d.give.gun ?? d.give.blade].name);
const armMenu = menus.define('armoury', { title: 'ARMOURY', sub: '', onBack: () => menus.open('title'), hint: '◂ ▸ — change · ○ / Esc — back', items: [] });
function refreshArmoury() {
  meta = loadMeta(localStorage);
  armMenu.sub = `${meta.done.length} OF ${DEEDS.length} DEEDS DONE`;
  const pick = (kind, label, format) => ({ label, values: unlocked(meta, kind, wallet.guns), get: () => (unlocked(meta, kind, wallet.guns).includes(meta.pick[kind]) ? meta.pick[kind] : unlocked(meta, kind, wallet.guns)[0]), set: (v) => { meta.pick[kind] = v; saveMeta(localStorage, meta); }, format });
  armMenu.items = [
    pick('gun', 'Firearm', (v) => WEAPONS[v].name), pick('blade', 'Blade', (v) => WEAPONS[v].name), pick('keep', 'Keepsake', keepName),
    ...DEEDS.map((d) => { const ok = meta.done.includes(d.id), n = Math.min(d.need, Math.floor(d.get(meta))); return { label: `<span style="color:${ok ? '#f0c060' : 'inherit'}">${ok ? '◆' : '◇'} ${d.name}</span> <small>${d.text}${ok ? '' : ` · ${n.toLocaleString('en')} / ${d.need.toLocaleString('en')}`} → ${giveName(d)}</small>`, action: () => {} }; }),
    { label: 'Back', action: () => menus.open('title') },
  ];
}
const DIFF_DESC = { vigil: 'GENTLE · FOES GROW SLOWLY WITH TIME', requiem: 'AS INTENDED · FOES GROW TWICE AS FAST', damnation: 'MERCILESS · THREE TIMES AS FAST', perdition: 'NO MERCY LEFT · FIVE TIMES AS FAST', grave: 'IT IS ALREADY DUG · EIGHT TIMES AS FAST' };
// Modifiers (the Bloodmoon Mask's bargains) taken before the run even starts. Shown beside the difficulty and in the co-op lobby (host decides).
const payOf = (id) => { const d = DIFFICULTIES[id]; return `✦ ×${d.souls} · ◉ ×${d.coins}`; };   // souls and coins, beside every difficulty
const startPacts = () => (settings.pacts ?? []).filter((id) => PACTS[id] && !PACTS[id].secret);
const pactSide = {
  title: 'MODIFIERS', empty: 'Point at a sign to read it. Press to take it, press again to let it go. They last the whole vigil.',
  note: () => (startPacts().length ? `${startPacts().length} TAKEN` : 'NONE TAKEN'),
  cells: Object.keys(PACTS).filter((id) => !PACTS[id].secret).map((id) => ({ icon: pactIcon(id), name: PACTS[id].name, text: PACTS[id].text, deal: pactDeal(PACTS[id]), on: () => startPacts().includes(id), toggle: () => { const p = startPacts(); settings.pacts = p.includes(id) ? p.filter((x) => x !== id) : [...p, id]; saveSettings(); } })),
};
// The same signs in the pause menu, to be read again: the ones this vigil lives under
const pactsNow = { title: 'BARGAINS', empty: 'Point at a sign to read it again.', note: () => `${run?.pacts?.length ?? 0} STRUCK`,
  get cells() { return (run?.pacts ?? []).filter((id) => PACTS[id]).map((id) => ({ icon: pactIcon(id), name: PACTS[id].name, text: PACTS[id].text, deal: pactDeal(PACTS[id]), on: () => true, toggle() {} })); } };
const diffMenu = menus.define('difficulty', {
  side: pactSide,
  title: 'CHOOSE YOUR VIGIL', onBack: () => menus.open('title'), hint: '✕ — begin · ▸ — modifiers · ○ / Esc — back',
  items: [
    { label: 'Weapons', action: () => openTable('difficulty') },
    ...Object.values(DIFFICULTIES).map((d) => ({ label: `${d.name}  <small>${DIFF_DESC[d.id].toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}</small><small style="color:#c79a4e;font:600 12px Cinzel,serif;letter-spacing:.04em;white-space:nowrap;margin-left:14px">${payOf(d.id)}</small>`, action: () => { settings.difficulty = d.id; saveSettings(); coop.leave(); startRun(d.id); } })),
    { label: 'Back', action: () => menus.open('title') },
  ],
});
const refreshDiff = () => { diffMenu.items[0].label = `Weapons  <small>${handsText()}</small>`; };
const pauseMenu = menus.define('pause', {
  side: pactsNow,
  title: 'PAUSED', onBack: () => resume(),
  items: [
    { label: 'Resume', action: () => resume() },
    { label: 'Settings', action: () => { settingsReturn = S.PAUSE; fsm.go(S.SETTINGS); } },
    { label: 'Inventory', action: () => { resume(); invUi.show(run, WEAPONS, equipWeapon); } },
    { label: 'Controls', action: () => showControls(true) },
    { label: 'Trials', action: () => menus.open('trials') },
    { label: 'Save & Quit', action: () => saveAndQuit() },
    { label: 'Abandon Run', action: () => { endRun('abandoned'); coop.leave(); fsm.go(S.TITLE); } },
  ],
});
// ---------- Trials: a testing ground. The first thing taken from it marks the vigil (run.tested) and from then on nothing of it counts, for both players.
let trialBoss = 0, trialHide = 'boss', trialGo = null;
function markTested(fn) {
  if (run.tested) { fn(); return; }
  trialGo = fn; menus.open('trialask');
}
menus.define('trialask', {
  title: 'NOTHING WILL COUNT', sub: 'NO DEEDS · NO RECORDS · NO REWARDS UNTIL THIS VIGIL ENDS', onBack: () => menus.open('trials'),
  items: [
    { label: 'Back', action: () => menus.open('trials') },
    { label: 'Give this vigil up to the Trials', action: () => { run.tested = true; coop.send('tested', 1); menus.open('trials'); const go = trialGo; trialGo = null; go?.(); menus.rerender(); } },
  ],
});
const trial = (fn, close = false) => () => markTested(() => { fn(); if (close) resume(); });
function clearCards() {
  if (run.wager) return;   // the Mask holds five of them right now
  Object.assign(run, { stats: {}, stacks: {}, cov: {}, unions: [], picks: [], cardRar: {} }); run.hp = Math.min(run.hp, maxHp(run));
}
function trialWeapon(id) { const s = WEAPONS[id].slot; if (run.wager) return; if (!run.owned[s].includes(id)) run.owned[s].push(id); run.slot = s; equipWeapon(s, id); }
function placeDummy(D = 7) {
  if (coop.active) { hud.banner('ALONE ONLY', 'THE PENITENT DOES NOT HANG WHERE TWO ARE PLAYING', 2.4); return; }
  const H = arena.world.half - 3, lim = (v) => Math.max(-H, Math.min(H, v)); let x = lim(player.x - Math.sin(player.yaw) * D), z = lim(player.z - Math.cos(player.yaw) * D);
  const L = run.mobLevel, boss = trialHide === 'boss', hp = boss ? BELL.bossHpBase * BELL.bossHpMul * mobHpMul(L) : 2600 * mobHpMul(L);
  dummy.place(x, groundAt(arena.world, x, z, 0.6, player.y + 1), z, Math.atan2(player.x - x, player.z - z), { id: trialHide, hp, armor: boss ? bossArmor(run) : trialHide === 'armoured' ? mobArmor(run, 'warden', false) : 0 });
}
menus.define('trials', {
  title: 'TRIALS', sub: 'ANY WEAPON · ANY CARD · A BODY THAT DOES NOT DIE', onBack: () => menus.open('pause'), hint: '✕ — select · ○ / Esc — back',
  items: [
    { label: 'Weapons', action: () => markTested(() => { menus.close(); trialsUi.show(1); }) },
    { label: 'Skins', action: () => markTested(() => { menus.close(); trialsUi.show(3); }) },
    { label: 'Hands', action: () => markTested(() => { menus.close(); trialsUi.show(5); }) },
    { label: 'Cards', action: () => markTested(() => { menus.close(); trialsUi.show(4); }) },
    { label: 'Hang the Penitent  <small>shows your damage per second</small>', action: trial(() => placeDummy(), true) },
    { label: 'Its Hide', values: HIDES, get: () => trialHide, set: (v) => { trialHide = v; if (dummy.on) placeDummy(); }, format: (v) => HIDE_NAME[v] },
    { label: 'Relic', values: ['none', ...Object.keys(RELICS)], get: () => run.relic ?? 'none', set: (v) => markTested(() => { run.relic = v === 'none' ? null : v; run.relicCd = 0; }), format: (v) => (v === 'none' ? 'None' : RELICS[v].name) },
    { label: 'Foes and the Bell', values: [false, true], get: () => !!run.peace, set: (v) => markTested(() => { run.peace = v; }), format: (v) => (v ? 'Stay away' : 'Come for you') },
    { label: 'God Mode', values: [false, true], get: () => godMode, set: (v) => markTested(() => { godMode = v; }), format: (v) => (v ? 'On' : 'Off') },
    { label: '+5 Levels', action: trial(() => { for (let i = 0; i < 5; i++) addXp(run, xpToNext(run.level + i)); }, true) },
    { label: 'Spawn Reliquary', action: trial(() => spawnChest(player.x - Math.sin(player.yaw) * 4, player.z - Math.cos(player.yaw) * 4), true) },
    { label: 'Summon Boss', values: BOSSES.map((b, i) => i), get: () => trialBoss, set: (v) => { trialBoss = v; }, format: (v) => BOSSES[v].name },
    { label: '» Ring It Now', action: trial(() => summonBoss(trialBoss), true) },
    { label: 'Ring the Bell (next boss)', action: trial(() => summonBoss(null), true) },
    { label: 'Back', action: () => menus.open('pause') },
  ],
});
menus.define('settings', {
  title: 'SETTINGS', onBack: () => fsm.go(settingsReturn), hint: '◂ ▸ — change · ○ / Esc — back',
  items: [
    { label: 'Controls', values: ['gamepad', 'kbm', 'touch'], get: () => input.state.mode, set: (v) => { settings.inputMode = v; applySettings(); saveSettings(); }, format: (v) => ({ gamepad: 'Gamepad', kbm: 'Keyboard + Mouse', touch: 'Touch Screen' })[v] },
    { label: 'Look Sensitivity', values: [0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.35, 1.5, 1.75, 2], get: () => settings.sensitivity, set: (v) => { settings.sensitivity = v; applySettings(); saveSettings(); }, format: (v) => v.toFixed(2) },
    { label: 'Brightness', values: [0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.35, 1.5, 1.7, 2], get: () => settings.brightness ?? 1, set: (v) => { settings.brightness = v; applyBrightness(); saveSettings(); }, format: (v) => `${Math.round(v * 100)}%` },
    { label: 'Field of View', values: [70, 75, 80, 85, 90, 95, 100, 105, 110], get: () => settings.fov, set: (v) => { settings.fov = v; applySettings(); saveSettings(); } },
    { label: 'Cutscenes', values: [true, false], get: () => settings.scenes !== false, set: (v) => { settings.scenes = v; saveSettings(); }, format: (v) => (v ? 'On' : 'Off') },
    { label: 'Jump Scares', values: [true, false], get: () => settings.scares !== false, set: (v) => { settings.scares = v; saveSettings(); }, format: (v) => (v ? 'On' : 'Off') },
    { label: 'Eye Distortion', values: [true, false], get: () => settings.flightFx !== false, set: (v) => { settings.flightFx = v; saveSettings(); }, format: (v) => (v ? 'On' : 'Off') },
    { label: 'Invert Y', values: [false, true], get: () => settings.invertY, set: (v) => { settings.invertY = v; saveSettings(); }, format: (v) => (v ? 'On' : 'Off') },
    { label: 'Aim Assist (gamepad, touch)', values: [0, 0.5, 1, 1.5], get: () => settings.aimAssist ?? 1, set: (v) => { settings.aimAssist = v; saveSettings(); }, format: (v) => ({ 0: 'Off', 0.5: 'Low', 1: 'Normal', 1.5: 'High' })[v] },
    { label: 'Crosshair', values: Object.keys(XH_STYLES), get: () => settings.xhStyle, set: (v) => { settings.xhStyle = v; applySettings(); saveSettings(); }, format: (v) => `${XH_NAMES[v]} <span style="display:inline-block;vertical-align:middle;margin-left:8px">${crosshairSvg(v, settings.xhColor, 0.8)}</span>` },
    { label: 'Crosshair Color', values: Object.keys(XH_COLORS), get: () => settings.xhColor, set: (v) => { settings.xhColor = v; applySettings(); saveSettings(); }, format: (v) => `<span style="color:${XH_COLORS[v]}">■</span> ${XH_COLOR_NAMES[v]}` },
    { label: 'Crosshair Size', values: [0.75, 1, 1.25, 1.5], get: () => settings.xhSize, set: (v) => { settings.xhSize = v; applySettings(); saveSettings(); }, format: (v) => `${Math.round(v * 100)}%` },
    ...(canFs && !standalone ? [{ label: 'Fullscreen', values: [false, true], get: () => isFs() || !!settings.fullscreen, set: (v) => setFs(v), format: (v) => (v ? 'On (tap to restore)' : 'Off') }] : []),
    { label: 'Touch Buttons »', action: () => { menus.close(); touch.edit(() => menus.open('settings')); } },
    { label: 'Weapon & Hands »', action: () => openVmMenu() },
    { label: 'Graphics »', action: () => menus.open('graphics') },
    { label: 'Damage Numbers', values: [true, false], get: () => settings.damageNumbers, set: (v) => { settings.damageNumbers = v; applySettings(); saveSettings(); }, format: (v) => (v ? 'On' : 'Off') },
    { label: 'Back', action: () => fsm.go(settingsReturn) },
  ],
});

// ---------- viewmodel: sliders with the weapon in view. Guns, blades and pairs (one in each hand) are framed separately; the previewed weapon decides which set moves.
const VM_IDS = Object.keys(WEAPONS).sort((a, b) => WEAPONS[a].slot - WEAPONS[b].slot || WEAPONS[a].tier - WEAPONS[b].tier);
let vmEdit = null, vmWalk = 0;   // vmEdit: id of the previewed weapon while the menu is open
const kindOfVm = (id) => (WEAPONS[id].dual ? 'dual' : WEAPONS[id].kind === 'melee' ? 'melee' : 'gun'), vmKind = () => kindOfVm(vmEdit ?? 'sayo');
const VM_KINDS = { gun: 'Guns', melee: 'Blades', dual: 'Pairs' }, vmPresets = () => (vmKind() === 'dual' ? VM_DUAL_PRESETS : VM_PRESETS);
const vmSet = (o) => { settings.vm = { bob: 1, ...settings.vm, [vmKind()]: vmPlace({ ...settings.vm?.[vmKind()], ...o }) }; vm.setPlace(settings.vm); saveSettings(); };
const vmGet = (k) => vmPlace(settings.vm?.[vmKind()])[k];
const vmPreset = () => Object.keys(VM_PRESETS).find((id) => Object.keys(VM_RANGE).every((k) => vmPresets()[id][k] === vmGet(k))) ?? 'custom';
const vmSlider = (k, label, unit) => ({ label, slider: VM_RANGE[k], get: () => vmGet(k), set: (v) => vmSet({ [k]: v }), format: (v) => `${v > 0 ? '+' : ''}${v}${unit}` });
const VM_SHOW = { gun: 'sayo', melee: 'katana', dual: 'sayonara' };
const vmMenu = menus.define('viewmodel', {
  title: 'WEAPON & HANDS', dock: true, onBack: () => closeVmMenu(), hint: '◂ ▸ or drag — change · ○ / Esc — back',
  items: [
    { label: 'Framing', values: Object.keys(VM_KINDS), get: vmKind, set: (v) => { if (v === vmKind()) return; vmEdit = kindOfVm(run.loadout[run.slot] ?? 'sayo') === v ? run.loadout[run.slot] : VM_SHOW[v]; vm.equip(vmEdit); vmSub(); }, format: (v) => VM_KINDS[v] },
    { label: 'Preview', values: VM_IDS, get: () => vmEdit ?? 'sayo', set: (v) => { vmEdit = v; vm.equip(v); vmSub(); }, format: (v) => WEAPONS[v].name },
    { label: 'Preset', values: [...Object.keys(VM_PRESETS), 'custom'], get: vmPreset, set: (v) => { if (v === 'custom') v = 'classic'; vmSet(vmPresets()[v]); }, format: (v) => vmPresets()[v]?.name ?? 'Custom' },
    Object.defineProperty(vmSlider('x', '', ''), 'label', { get: () => (vmKind() === 'dual' ? 'Together · Apart' : 'Left · Right') }), vmSlider('y', 'Down · Up', ''), vmSlider('z', 'Near · Far', ''), vmSlider('fov', 'Lens (FOV)', '°'),
    { label: 'Walk Sway', slider: [0, 1.5, 0.1], get: () => settings.vm?.bob ?? 1, set: (v) => { settings.vm = { ...settings.vm, bob: v }; vm.setPlace(settings.vm); saveSettings(); }, format: (v) => `${Math.round(v * 100)}%` },
    { label: 'Same for Guns & Blades', get disabled() { return vmKind() === 'dual'; }, action: () => { if (vmKind() === 'dual') return; const v = vmPlace(settings.vm?.[vmKind()]); settings.vm = { bob: 1, ...settings.vm, gun: v, melee: { ...v } }; vm.setPlace(settings.vm); saveSettings(); vmMenu.sub = 'APPLIED TO GUNS AND BLADES · PAIRS KEEP THEIR OWN'; menus.rerender(); } },
    { get label() { return `Reset ${VM_KINDS[vmKind()]}`; }, action: () => { settings.vm = { ...settings.vm, [vmKind()]: vmPlace() }; vm.setPlace(settings.vm); saveSettings(); menus.rerender(); } },
    { label: 'Back', action: () => closeVmMenu() },
  ],
});
const vmSub = () => { vmMenu.sub = { gun: 'YOU ARE FRAMING THE GUNS', melee: 'YOU ARE FRAMING THE BLADES', dual: 'YOU ARE FRAMING THE PAIRS, ONE IN EACH HAND' }[vmKind()]; };
const vmCross = document.createElement('div'); vmCross.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:none;pointer-events:none'; ui.appendChild(vmCross);
function openVmMenu() { vmEdit = run.loadout[run.slot] ?? 'sayo'; vm.equip(vmEdit); vmSub(); vmCross.innerHTML = crosshairSvg(settings.xhStyle, settings.xhColor, settings.xhSize); vmCross.style.display = 'block'; menus.open('viewmodel'); }
function closeVmMenu() { vmEdit = null; vm.equip(run.loadout[run.slot]); vmCross.style.display = 'none'; menus.open('settings'); }

const gfxApply = () => { putOn(); loop.cap = GFX.fpsCap; hud.setFx(GFX.hudFx !== 0); applyRenderScale(); renderer.setSize(innerWidth, innerHeight); fpsEl.style.display = GFX.fpsCounter ? 'block' : 'none'; saveSettings(); };
const BOOT_GFX = { ...GFX }, NEEDS_RELOAD = ['antialias', 'texMax', 'mobTex', 'gunTex', 'texQ', 'surface', 'shade', 'models'];   // these are baked into the page: context, uploaded textures, materials
const gfxPending = () => NEEDS_RELOAD.some((k) => GFX[k] !== BOOT_GFX[k]);
const PRESET_TEXT = {
  bare: 'EVERYTHING THAT CAN GO IS GONE, EXCEPT SMOOTH EDGES',  phone: 'FOR PHONES: SHARP EDGES, LIGHT TEXTURES, 60 FPS', potato: 'THE PLACE AND THE CREATURES AT HALF SIZE, GUNS, HANDS AND EFFECTS UNTOUCHED', sharp: 'NATIVE SHARPNESS AND SMOOTH EDGES, PLAIN TEXTURES: FRAMES FIRST',
  low: 'OLD MACHINES: SOFTER PICTURE', medium: 'LAPTOPS', high: 'AS INTENDED', ultra: 'EVERYTHING, AT EVERY PIXEL', custom: 'YOUR OWN MIX',
};
const gfxRow = ([key, label, values, fmt, head]) => ({ label, head, values, get: () => GFX[key], set: (v) => { setGfx(settings, key, v); gfxApply(); gfxMenuSync(); }, format: fmt });
const gfxMenu = menus.define('graphics', { title: 'GRAPHICS', sub: '', onBack: () => menus.open('settings'), hint: '◂ ▸ — change · ○ / Esc — back', items: [] });
function gfxMenuSync() {
  const w = Math.round(innerWidth * renderer.getPixelRatio()), h = Math.round(innerHeight * renderer.getPixelRatio());
  gfxMenu.sub = `${PRESET_TEXT[GFX.preset] ?? ''}<br>${gpuName(GPU)} · DRAWS ${w} × ${h}${GFX.worldRes < 1 ? ` · THE WORLD ${Math.round(w * GFX.worldRes)} × ${Math.round(h * GFX.worldRes)}` : ''}`;
  gfxMenu.items = [
    { label: 'Quality Preset', values: [...PRESET_IDS, 'custom'], get: () => GFX.preset, set: (v) => { if (v !== 'custom') setPreset(settings, v); else { GFX.preset = 'custom'; settings.gfx = { ...GFX }; } gfxApply(); gfxMenuSync(); }, format: (v) => PRESET_NAMES[v] },
    ...(gfxPending() ? [{ label: '<span style="color:#ff6a5a">» Apply Now  <small>reloads the page · your vigil is kept</small></span>', action: () => { try { saveRun(); } catch { /* nothing to save */ } location.reload(); } }] : []),
    ...ADVANCED.map(gfxRow),
    { label: 'Dynamic Resolution', values: [1, 0.85, 0.7, 0.5], get: () => (settings.dynRes === false ? 1 : settings.dynFloor ?? 0.7), set: (v) => { settings.dynRes = v < 1; settings.dynFloor = v; saveSettings(); }, format: (v) => (v === 1 ? 'Off: always sharp' : `Down to ${Math.round(v * 100)}%`) },
    { label: 'FPS Counter', values: [false, true], get: () => !!GFX.fpsCounter, set: (v) => { setGfx(settings, 'fpsCounter', v); gfxApply(); }, format: (v) => (v ? 'On' : 'Off') },
    { label: 'Back', action: () => menus.open('settings') },
  ];
}
gfxMenuSync();
menus.define('credits', {
  title: 'CREDITS', sub: CREDITS_HTML, onBack: () => menus.open('title'), hint: '○ / Esc — back',
  items: [{ label: 'Back', action: () => menus.open('title') }],
});

const overMenu = menus.define('gameover', {
  title: 'YOU HAVE FALLEN', items: [
    { label: 'Ring Again', action: () => { if (coop.active || coop.connected) { if (coop.net?.role === 'host' && coop.connected) coop.begin(run.difficulty, startPacts()); else if (!coop.connected) { coop.leave(); startRun(run.difficulty); } } else startRun(run.difficulty); } },
    { label: 'Return to Title', action: () => { coop.leave(); fsm.go(S.TITLE); } },
  ],
});
const fmtT = (t) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const fmtN = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}k` : `${Math.round(n)}`);

// ---------- Play Together (online co-op lobby)
let joinParam = new URLSearchParams(location.search).get('join');   // an invite link: the first press goes straight to the partner's lobby
let lobbyMsg = '', lobbyDiff = settings.difficulty ?? 'requiem';
const slab = makeCodeSlab(ui, { read: readCode, done: ({ room, friend }) => {
  if (room) { startJoin(room); return; }
  const r = friends.add(friend); coopMsg = r === 'self' ? 'THAT IS YOUR OWN CODE' : r === 'known' ? 'ALREADY YOUR FRIEND' : r === 'full' ? 'THE LIST IS FULL' : 'ASKED · THEY WILL SEE IT AS SOON AS THEY ARE IN THE GAME'; openCoop();
} });
const callUi = makeCallUi(ui), news = makeNewsUi(ui, { get: () => settings.newsLang ?? 'en', set: (v) => { settings.newsLang = v; saveSettings(); } });
let unread = unseenNews(localStorage, (meta.runs ?? 0) > 0 || loadHistory(localStorage).length > 0 || !!solo());
let coopMsg = '', calling = null, called = null, ring = null, forget = false;   // calling: the friend I want in my lobby; called: they have been told; ring: { f, code, coat, t } a friend's call to me
const friends = makeFriends({ storage: localStorage, name: () => loadProfile(localStorage).name, coat: () => wornCoat(wallet), options: () => peerOptions(location.search, coop.turn()), on: friendNews });
const coopMenu = menus.define('coop', { title: 'PLAY TOGETHER', sub: '', items: [], onBack: () => { if (forget) { forget = false; refreshCoop(); menus.rerender(); } else menus.open('title'); } });
function openCoop() { forget = false; friends.start(); refreshCoop(); menus.open('coop'); }
const DOING = { menu: 'in the menu', lobby: 'waits in a lobby', solo: 'in a vigil alone', duo: 'in a vigil for two' };
function refreshCoop() {
  const m = coopMenu, was = m.items[m.sel]?.key, L = friends.list(), dot = (c) => `<span style="display:inline-block;width:8px;height:8px;margin-right:12px;transform:rotate(45deg);background:${c}"></span>`;
  m.sub = coopMsg || (friends.status === 'error' ? 'NO CONNECTION TO THE SIGNAL SERVER · TRYING AGAIN' : `YOUR FRIEND CODE <b style="color:#fff;font-size:1.5em;letter-spacing:.2em">${showCode(friends.id)}</b>`);
  m.items = forget ? [...L.map((f) => ({ key: f.id, label: `✕ ${f.name}`, action: () => { friends.remove(f.id); forget = friends.size > 0; refreshCoop(); menus.rerender(); } })), { key: 'fb', label: 'Back', action: () => m.onBack() }] : [
    ...friends.asks.map((a) => ({ key: `a${a.id}`, label: `${dot('#e8b75a')}${a.name}  <small>wants to be your friend</small>`, action: () => friends.accept(a.id) })),
    ...L.map((f) => ({ key: f.id, disabled: !f.on || f.st === 'duo', label: `${dot(f.on ? '#d5202e' : '#4a4038')}${f.name}  <small>${f.wait ? 'has not answered yet' : !f.on ? 'not here' : `${DOING[f.st] ?? ''}${f.st === 'duo' ? '' : f.st === 'lobby' ? ' · join' : ' · call'}`}</small>`, action: () => callFriend(f.id) })),
    { key: 'host', label: L.length ? 'Open a Lobby' : 'Open a Lobby  <small>for a partner with its code</small>', action: () => hostLobby() },
    { key: 'code', label: 'Enter a Code  <small>a friend or a lobby</small>', action: () => { coopMsg = ''; menus.close(); slab.show(); } },
    { key: 'mine', label: 'Send My Friend Code', action: () => { const t = `LAST BELL · my friend code: ${showCode(friends.id)}`; if (navigator.share) navigator.share({ title: 'LAST BELL', text: t }).catch(() => {}); else navigator.clipboard?.writeText(showCode(friends.id)).then(() => { coopMsg = 'CODE COPIED'; refreshCoop(); menus.rerender(); }, () => {}); } },
    { key: 'name', label: `Your Name  <small>${loadProfile(localStorage).name}</small>`, action: () => { rename(); refreshCoop(); menus.rerender(); } },
    ...(L.length ? [{ key: 'del', label: 'Forget a Friend', action: () => { forget = true; m.sel = 0; refreshCoop(); menus.rerender(); } }] : []),
    { key: 'turn', label: 'Relay (TURN)', values: [false, true], get: () => !!localStorage.getItem(TURN_KEY), set: () => { editTurn(); refreshCoop(); }, format: (v) => (v ? 'Yours' : 'Public') },
    { key: 'back', label: 'Back', action: () => { coopMsg = ''; menus.open('title'); } },
  ];
  const k = m.items.findIndex((it) => it.key === was && !it.disabled); m.sel = k >= 0 ? k : Math.max(0, m.items.findIndex((it) => !it.disabled));
}
function rename() {
  const p = loadProfile(localStorage), n = prompt('Your name (up to 18 characters)', p.name); if (n === null) return false;
  saveProfile(localStorage, { name: cleanName(n) || p.name, since: p.since ?? Date.now() }); friends.rename(); return true;
}
function hostLobby() { lobbyMsg = 'OPENING…'; coop.host(); refreshLobby(); menus.open('lobby'); }
function callFriend(id) {
  const f = friends.list().find((o) => o.id === id); if (!f?.on) return;
  if (f.st === 'lobby' && f.code) { startJoin(f.code); return; }
  calling = f; if (coop.net?.role === 'host' && coop.net.status === 'hosting') ringFriend(); else hostLobby();
}
function ringFriend() { if (calling && friends.tell(calling.id, 'call', { code: coop.net.code })) { called = calling; lobbyMsg = `CALLING ${calling.name.toUpperCase()}…`; } calling = null; refreshLobby(); }
function friendNews(ev, f, x) {
  if (ev === 'call') { ring = { f, ...x, t: performance.now(), told: false }; }
  else if (ev === 'uncall') { if (ring && ring.f.id === f?.id) { ring = null; if (callUi.key === 'ring') callUi.hide(); } }
  else if (ev === 'nah') { if (called?.id === f.id) { lobbyMsg = `${f.name.toUpperCase()} CANNOT COME NOW`; called = null; refreshLobby(); } }
  else if (ev === 'yes') coopMsg = `${f.name.toUpperCase()} IS YOUR FRIEND NOW`;
  else if (ev === 'no') coopMsg = `${f.name.toUpperCase()} REFUSED`;
  if (menus.active === 'coop') { refreshCoop(); menus.rerender(); } else if (menus.active === 'lobby') refreshLobby();
}
/** Going to a friend out of a vigil played alone: it is saved first, like Save & Quit. */
function answer() {
  const r = ring; ring = null; if (!r || coop.active) return;
  if (fsm.state !== S.TITLE) { if (fsm.state === S.PAUSE) { saveRun(); if (solo()) runSaved = true; else endRun('abandoned'); } fsm.go(S.TITLE); }
  titleReady = true; titleMenu.sub = ''; startJoin(r.code);
}
// Once a second: what friends see me doing, and where their call may be shown
const TAB = document.title;
setInterval(() => {
  const t = fsm.state === S.TITLE, n = coop.net, hosting = n?.role === 'host' && n.status === 'hosting' && !n.connected;
  friends.state(coop.active || coop.connected ? 'duo' : t ? (hosting ? 'lobby' : 'menu') : 'solo', hosting && t ? n.code : '');
  if (called && !hosting) { if (!coop.connected) friends.tell(called.id, 'uncall'); called = null; }
  if (ring && (performance.now() - ring.t > 90000 || coop.active || coop.connected)) { if (callUi.key === 'ring') callUi.hide(); ring = null; }
  const title = ring ? `${ring.f.name} calls · ${TAB}` : TAB; if (document.title !== title) document.title = title;
  const free = t && !news.open && !callUi.open && !slab.open && !hall.open && !table.open && !controlsOpen && !historyOpen;
  if (ring && !ring.told) {
    const name = ring.f.name.toUpperCase();
    if (free) { ring.told = true; callUi.show({ key: 'ring', coat: ring.coat, title: `${name} CALLS YOU`, text: 'The Bell will not wait long for two.', yes: 'Answer', no: 'Not now', onYes: answer, onNo: () => { const r = ring; ring = null; if (r) friends.tell(r.f.id, 'nah'); } }); }
    else if (fsm.state === S.PLAYING && !ring.said) { ring.said = true; hud.banner(`${name} CALLS YOU`, 'PAUSE TO ANSWER · THIS VIGIL WILL BE SAVED', 4); }
  } else if (free && friends.asks.length && menus.active !== 'coop') { const a = friends.asks[0]; callUi.show({ key: 'ask', coat: a.coat, title: `${a.name.toUpperCase()} WANTS TO BE YOUR FRIEND`, text: 'You will see each other in Play Together and call each other with one press.', yes: 'Accept', no: 'Refuse', onYes: () => friends.accept(a.id), onNo: () => friends.refuse(a.id) }); }
  if (menus.active === 'coop' && ++pollN % 12 === 0) friends.poll();
}, 1000);
let pollN = 0; setTimeout(() => { if (friends.size) friends.start(); });   // after this file has run: the options come from coop, made further down
// no friends yet: nothing goes out until Play Together is opened
addEventListener('pagehide', () => friends.stop()); addEventListener('pageshow', (e) => { if (e.persisted && friends.size) friends.start(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && friends.status !== 'off') friends.poll(); });
const lobbyMenu = menus.define('lobby', { title: 'VIGIL FOR TWO', sub: '', onBack: () => { coop.leave(); calling = null; openCoop(); }, items: [] });
function startJoin(code) { friends.start(); lobbyMsg = 'SEEKING YOUR PARTNER…'; coop.join(code); refreshLobby(); menus.open('lobby'); }
function editTurn() {
  const cur = readJson(TURN_KEY);
  const urls = prompt('TURN relay URL (e.g. turn:relay.example.com:443?transport=tcp). Leave empty to turn the relay off.', cur?.urls ?? '');
  if (urls === null) return;
  if (!urls.trim()) { localStorage.removeItem(TURN_KEY); menus.rerender(); return; }
  const username = prompt('TURN username', cur?.username ?? '') ?? '', credential = prompt('TURN password / credential', cur?.credential ?? '') ?? '';
  localStorage.setItem(TURN_KEY, JSON.stringify({ urls: urls.trim(), username, credential })); menus.rerender();
}
function inviteLink() {
  const q = new URLSearchParams(location.search); q.delete('join'); q.set('join', coop.net.code);
  return `${location.origin}${location.pathname}?${q}`;
}
function refreshLobby() {
  const n = coop.net, host = n?.role === 'host', on = coop.connected;
  const who = on ? coop.partner : null, mine = VERSION.split(' ')[0], old = who?.ver && who.ver !== mine;
  const state = on ? (old ? `DIFFERENT VERSIONS: YOURS ${mine}, THEIRS ${who.ver} · RELOAD THE PAGE ON BOTH SIDES` : `${who ? who.name.toUpperCase() : 'PARTNER'} IS HERE · ${Math.round(n.rtt)} MS`) : n?.status === 'error' ? (NET_ERRORS[n.error] ?? `ERROR: ${String(n.error).toUpperCase()}`) : lobbyMsg;
  lobbyMenu.sub = host && n?.code && n.status !== 'opening' ? `CODE <b style="color:#fff;font-size:1.6em;letter-spacing:.3em">${n.code}</b><br>${state}` : state;
  lobbyMenu.side = host ? pactSide : null;
  const more = who && isFriendCode(who.id) && !friends.has(who.id) ? [{ label: `Add ${who.name} to Friends`, action: () => { friends.add(who.id, who.name); refreshLobby(); } }] : [];
  const callable = host && !on && n.status === 'hosting' ? friends.list().filter((f) => f.on && (f.st === 'menu' || f.st === 'solo')).map((f) => ({ label: `Call ${f.name}  <small>${called?.id === f.id ? 'called' : DOING[f.st]}</small>`, action: () => callFriend(f.id) })) : [];
  lobbyMenu.items = host ? [
    ...callable,
    { label: 'Share Invite Link', action: () => {
      const url = inviteLink();
      if (navigator.share) navigator.share({ title: 'LAST BELL', text: `Join my vigil — code ${n.code}`, url }).catch(() => {});
      else navigator.clipboard?.writeText(url).then(() => { lobbyMsg = 'LINK COPIED'; refreshLobby(); }, () => {});
    } },
    { label: 'Difficulty', values: Object.keys(DIFFICULTIES), get: () => lobbyDiff, set: (v) => { lobbyDiff = v; }, format: (v) => `${DIFFICULTIES[v].name} <small style="font-style:normal">${payOf(v)}</small>` },
    { label: `Weapons  <small>${handsText()}</small>`, action: () => openTable('lobby') },
    ...more,
    { label: on ? '» Begin the Vigil' : 'Waiting for partner…', disabled: !on, action: () => { if (coop.connected) coop.begin(lobbyDiff, startPacts()); } },
    { label: 'Leave', action: () => { coop.leave(); calling = null; openCoop(); } },
  ] : [
    { label: on ? 'Waiting for the host to begin…' : 'Connecting…', disabled: true, action: () => {} },
    { label: `Weapons  <small>${handsText()}</small>`, action: () => openTable('lobby') },
    ...more,
    ...(n?.status === 'error' ? [{ label: 'Try Again', action: () => startJoin(n.code) }] : []),
    { label: 'Leave', action: () => { coop.leave(); calling = null; openCoop(); } },
  ];
  const m = lobbyMenu; if (m.items[m.sel]?.disabled || m.sel >= m.items.length) m.sel = Math.max(0, m.items.findIndex((it) => !it.disabled));
  if (menus.active === 'lobby') menus.rerender();
}
setInterval(() => { if (menus.active === 'lobby') refreshLobby(); }, 1000);

events.on('state', ({ prev, next }) => {
  if (vmEdit && next !== S.SETTINGS) { vmEdit = null; vmCross.style.display = 'none'; }
  hud.show(next === S.PLAYING || next === S.LEVELUP || next === S.SPIN);
  if (next === S.LEVELUP || next === S.GAMEOVER || next === S.SPIN) document.exitPointerLock?.();
  if (next === S.GAMEOVER) {
    cards.hide(); spinUi.hide(); invUi.hide();
    overMenu.items[0].label = coop.active && coop.net?.role === 'client' && coop.connected ? 'Waiting for the host…' : 'Ring Again';
    const r = endRun('fallen'), h = loadHistory(localStorage), rec = records(h);
    const best = (k) => (rec[k] === r && h.length > 1 ? ' <b style="color:#ffd77a">★ RECORD</b>' : '');
    overMenu.sub = `<div style="line-height:1.9;letter-spacing:.18em">${run.tested ? 'A TRIAL · NOTHING OF IT COUNTS<br>' : ''}${r.cause ? `SLAIN BY ${r.cause.toUpperCase()}<br>` : ''}`
      + `${diffName(r.difficulty).toUpperCase()} · SURVIVED ${fmtT(r.time)}${best('longest')} · ${r.label.toUpperCase()}<br>`
      + `✦ ${fmtN(r.souls)} SOULS · ◉ ${r.coins} COINS<br>LEVEL ${r.level} · STAGE ${r.stage + 1} · ${r.bosses} BOSSES${best('bosses')} · ${fmtN(r.kills)} SLAIN${best('kills')} · ${r.elites} ELITES<br>`
      + `TOP HIT ${fmtN(r.topHit)}${best('topHit')} · BEST SECOND ${fmtN(r.topBurst)}${best('burst')} · TOTAL ${fmtN(r.damage)} · BEST COMBO ×${r.combo ?? 0}${best('combo')}<br>`
      + `<span style="opacity:.6">${r.loadout.map(weaponName).join(' · ')}</span>${(run.newDeeds ?? []).map((d) => `<br><b style="color:#ffd77a">◆ DEED DONE · ${d.name.toUpperCase()} — ${giveName(d).toUpperCase()} UNLOCKED</b>`).join('')}</div>`;
    if (scenesOn()) deathMaw.play(skipHint(), !!run.met, () => menus.open('gameover')); else menus.open('gameover');
  } else deathMaw.stop();
  if (next === S.TITLE) {
    // back from Settings: stay ready. From a run: wait for a fresh press (a stale one must not re-pick the input mode)
    if (prev !== S.SETTINGS) { titleReady = false; input.state.anyPressed = false; titleMenu.sub = 'PRESS ANY BUTTON'; }
    refreshTitle(); menus.open('title'); document.exitPointerLock?.(); }
  else if (next === S.PAUSE) { saveRun(); refreshPause(); menus.open('pause'); document.exitPointerLock?.(); }
  else if (next === S.SETTINGS) menus.open('settings');
  else if (next === S.PLAYING) { menus.close(); lockPointer(); saveT = Math.min(saveT, 0.5); }
  if (prev === S.SETTINGS && next === S.PAUSE) document.exitPointerLock?.();
});
refreshTitle(); menus.open('title');

// Controls overlay: both layouts, current device highlighted. Closed by back / confirm.
const CTRL = [
  ['Move', 'Left Stick', 'W A S D'], ['Look', 'Right Stick', 'Mouse'], ['Jump', '✕', 'Space'],
  ['Dash', 'L1 ×2 (double tap)', 'Shift'], ['Fire / Attack', 'R2', 'Left Mouse'], ['Switch Slot', '△', 'Wheel / 1 / 2 / X'], ['Reload', '□', 'R'], ['Inventory', 'D-pad ↑ / Touchpad', 'Tab / I'], ['Look at the Weapon', 'D-pad ↓', 'V'],
  ['Vampiric Wave', 'R1', 'E'], ['Sandevistan', 'L1 + R1', 'Q'], ['Interact (Bell, Reliquary)', '□', 'F'],
  ['Pause', 'Options', 'Esc'], ['Menu select / back', '✕ / ○', 'Enter / Esc'], ['Debug overlay', 'Create', 'F3'],
];
const CTRL_TOUCH = [
  ['Move', 'Left thumb, anywhere on the left side'], ['Look', 'Right thumb, anywhere on the right, buttons included'], ['Attack', 'Hold the big seal and drag to aim'],
  ['Jump, Dash, Skills', 'Their seals. The ring shows the cooldown'], ['Reload / Use', 'One button: it turns into a hand when there is something to use'],
  ['Switch Weapon', 'Tap the other plaque'], ['Look at the Weapon', 'Tap the plaque of the one you hold'], ['Inventory, Pause', 'Top right'], ['Place, Size, Opacity', 'Settings → Touch Buttons'],
];
const ctrlEl = document.createElement('div'); ctrlEl.className = 'menu'; ctrlEl.id = 'menu-controls';
ui.appendChild(ctrlEl);
let controlsOpen = false, controlsReturn = null;
function showControls(on) {
  controlsOpen = on; ctrlEl.classList.toggle('on', on);
  if (!on) { if (controlsReturn) menus.open(controlsReturn); return; }
  controlsReturn = menus.active; menus.close();
  const pad = input.state.mode === 'gamepad';
  if (input.state.mode === 'touch') { ctrlEl.innerHTML = `<h2>CONTROLS</h2><table style="border-collapse:collapse;font-size:clamp(11px,2.6vh,15px);letter-spacing:.06em">${CTRL_TOUCH.map(([a, b]) => `<tr style="border-top:1px solid rgba(255,255,255,.08)"><td style="padding:clamp(3px,1vh,7px) 22px;color:#bdb3a6">${a.toUpperCase()}</td><td style="padding:0 22px;color:#fff">${b}</td></tr>`).join('')}</table>`; return; }
  ctrlEl.innerHTML = `<h2>CONTROLS</h2><table style="border-collapse:collapse;font-size:clamp(11px,2.3vh,15px);letter-spacing:.08em">
    <tr style="opacity:.5"><td style="padding:4px 22px"></td><td style="padding:4px 22px;${pad ? 'color:#e8b75a;opacity:1' : ''}">GAMEPAD</td><td style="padding:4px 22px;${!pad ? 'color:#e8b75a;opacity:1' : ''}">KEYBOARD + MOUSE</td></tr>
    ${CTRL.map(([a, g, k]) => `<tr style="border-top:1px solid rgba(255,255,255,.08)"><td style="padding:clamp(2px,.8vh,6px) 22px;color:#bdb3a6">${a.toUpperCase()}</td><td style="padding:0 22px;${pad ? 'color:#fff' : 'opacity:.45'}">${g}</td><td style="padding:0 22px;${!pad ? 'color:#fff' : 'opacity:.45'}">${k}</td></tr>`).join('')}
  </table><div class="hint">○ / Esc — back</div>`;
}
ctrlEl.onclick = () => showControls(false);

// Run History overlay: records + last runs. ◂ ▸ pages, back closes.
const histEl = document.createElement('div'); histEl.className = 'menu'; histEl.id = 'menu-history';
ui.appendChild(histEl);
let historyOpen = false, histPage = 0, historyReturn = 'title';
const HPAGE = 8;
function renderHistory() {
  const h = loadHistory(localStorage), rec = records(h), pages = Math.max(1, Math.ceil(h.length / HPAGE));
  histPage = Math.max(0, Math.min(pages - 1, histPage));
  const td = 'padding:clamp(2px,.7vh,5px) 14px', dim = 'opacity:.5';
  const recRow = (name, r, val) => `<td style="${td};text-align:center"><div style="${dim};font-size:.75em">${name}</div><div style="color:#ffd77a">${r ? val(r) : '—'}</div></td>`;
  const rows = h.slice(histPage * HPAGE, histPage * HPAGE + HPAGE).map((r) => `<tr style="border-top:1px solid rgba(255,255,255,.08)">
    <td style="${td};${dim}">${new Date(r.date).toLocaleDateString()}</td><td style="${td}">${diffName(r.difficulty)}</td>
    <td style="${td}">${fmtT(r.time)}</td><td style="${td}">LV ${r.level}</td><td style="${td}">${r.bosses} ⚔</td><td style="${td}">${fmtN(r.kills)}</td>
    <td style="${td}">${fmtN(r.topHit)}</td><td style="${td};font-size:.8em;${dim}">${r.loadout.map(weaponName).join(' · ')}</td>
    <td style="${td};font-size:.8em;color:${r.outcome === 'abandoned' ? '#9a8a78' : '#e2283c'}">${r.outcome === 'abandoned' ? 'ABANDONED' : (r.cause || 'FALLEN').toUpperCase()}</td></tr>`).join('');
  histEl.innerHTML = `<h2>RUN HISTORY</h2>
    <table style="border-collapse:collapse;font-size:clamp(11px,2.2vh,15px);letter-spacing:.08em;margin-bottom:1.2vh"><tr>
      ${recRow('LONGEST', rec.longest, (r) => fmtT(r.time))}${recRow('MOST SLAIN', rec.kills, (r) => fmtN(r.kills))}${recRow('BOSSES', rec.bosses, (r) => r.bosses)}
      ${recRow('TOP HIT', rec.topHit, (r) => fmtN(r.topHit))}${recRow('BEST SECOND', rec.burst, (r) => fmtN(r.topBurst))}${recRow('COMBO', rec.combo, (r) => '×' + (r.combo ?? 0))}</tr></table>
    ${h.length ? `<table style="border-collapse:collapse;font-size:clamp(10px,2vh,14px);letter-spacing:.06em">
      <tr style="${dim}"><td style="${td}">DATE</td><td style="${td}">VIGIL</td><td style="${td}">TIME</td><td style="${td}">LEVEL</td><td style="${td}">BOSSES</td><td style="${td}">SLAIN</td><td style="${td}">TOP HIT</td><td style="${td}">ARMS</td><td style="${td}">END</td></tr>${rows}</table>`
      : '<div style="opacity:.5;letter-spacing:.3em;margin:4vh">NO RUNS YET — THE BELL WAITS</div>'}
    <div class="hint">${pages > 1 ? `◂ ▸ — page ${histPage + 1} / ${pages} · ` : ''}○ / Esc — back</div>`;
}
function showHistory(on) {
  historyOpen = on; histEl.classList.toggle('on', on);
  if (!on) { menus.open(historyReturn); return; }
  historyReturn = menus.active ?? 'title'; menus.close(); histPage = 0; renderHistory();
}
histEl.onclick = () => showHistory(false);

let runSaved = false;
// Saves the run once (game over or abandon). Returns the record.
function endRun(outcome) {
  const rec = makeRecord(run, outcome, run.lastHitBy ?? '');
  if (!runSaved && run.t > 5 && counts(run)) { saveRecord(localStorage, rec); meta = loadMeta(localStorage); run.newDeeds = recordRun(meta, run, outcome); saveMeta(localStorage, meta); }
  flushWallet(); if (!run.coop) clearSave(localStorage);   // this vigil is over: nothing to continue
  runSaved = true;
  return rec;
}
// ---------- the saved vigil (solo only: a co-op night belongs to two)
let saveT = 3;
const canSave = () => !coop.active && !run.coop && !runSaved && run.hp > 0 && run.t > 1 && !bell.boss && bell.phase !== 'tolling' && !rewards.length;
/** Snapshot of the run; skipped (the last one stays) while a boss is up or a reward is on its way. False only if the browser refuses to store it. */
function saveRun() {
  saveT = 5; flushWallet(); if (!canSave() || fsm.state === S.TITLE || fsm.state === S.GAMEOVER || fsm.state === S.SPIN || fsm.state === S.LEVELUP) return true;   // cards on the table were saved just before they were dealt
  const O = run.omen, d = player.dash;
  return writeSave(localStorage, {
    date: Date.now(), ver: VERSION, run: packRun(run), loc: locIndex, locSeed, rng: rng.state(),
    player: { x: player.x, y: player.y, z: player.z, yaw: player.yaw, pitch: player.pitch, charges: d.charges, cd: d.cd },
    skills: { waveCd: skills.waveCd, sandeCd: skills.sandeT > 0 ? sandeCooldown(run) : skills.sandeCd }, bell: plain({ ...bell, boss: null, pack: [] }), portal: portal && plain(portal),
    director: { credits: director.credits, hordeT: director.hordeT, spawned: director.spawned }, omens: { next: omens.next, last: omens.last, now: O && !OMENS[O.id].hunt ? { id: O.id, t: O.t } : null },
    // champions of a combat shrine are not saved, so the shrine waits to be challenged again
    shrines: plain({ ...shrines, list: shrines.list.map((s) => ({ ...s, state: s.pack.length ? 'idle' : s.state, pack: [] })) }),
    chests: reliq.list.filter((c) => c.state === 'idle').map((c) => ({ x: c.x, y: c.y, z: c.z, yaw: c.yaw })), xp: orbs.list.reduce((a, o) => a + (o.active ? o.value : 0), 0),
  });
}
function refreshPause() {
  const it = pauseMenu.items.find((i) => i.label.startsWith('Save & Quit')), co = coop.active || run.coop;
  it.label = `Save & Quit${co ? '  <small>Solo vigils only</small>' : bell.boss || bell.phase === 'tolling' ? '  <small>You return to before the Bell tolled</small>' : ''}`; it.disabled = !!co;
  pauseMenu.sub = ''; pauseMenu.items = pauseMenu.items.filter((i) => i.key !== 'ring'); if (ring && !coop.active) pauseMenu.items.splice(1, 0, { key: 'ring', label: `Answer ${ring.f.name}  <small>this vigil will be saved</small>`, action: () => (ring ? answer() : resume()) });
}
function saveAndQuit() {
  const ok = saveRun(); if (!ok || !solo()) { pauseMenu.sub = ok ? 'NOTHING TO RETURN TO YET · FINISH THIS FIGHT' : 'COULD NOT SAVE · THIS BROWSER BLOCKS STORAGE'; menus.rerender(); return; }
  runSaved = true; fsm.go(S.TITLE);   // runSaved: the vigil goes on later, it must not land in the history now
}
function continueRun() {
  const s = solo(); if (!s) { refreshTitle(); menus.rerender(); return; }
  if (s.loc > 0 && !glbAllReady() && performance.now() < 45000) {   // straight after boot the models of the later locations may still be loading
    titleMenu.sub = 'FINDING THE WAY BACK…'; menus.rerender(); setTimeout(() => { if (fsm.state === S.TITLE && menus.active === 'title') continueRun(); }, 150); return;
  }
  titleMenu.sub = ''; coop.leave(); startRun(s.run.difficulty, s.run.seed, s);
}
function applySave(s) {
  const P = s.player ?? {}, num = (v, d) => (Number.isFinite(v) ? v : d), H = arena.world.half - 1;
  run = s.run; run.coop = false; run.mobHpK = 1; run.loc = s.loc; rng = makeRng(num(s.rng, run.seed));
  if (Number.isFinite(P.x) && Number.isFinite(P.z)) Object.assign(player, { x: Math.max(-H, Math.min(H, P.x)), z: Math.max(-H, Math.min(H, P.z)), y: num(P.y, 0), yaw: num(P.yaw, 0), pitch: num(P.pitch, 0) });
  player.dash.charges = num(P.charges, 1); player.dash.cd = num(P.cd, 0); player.dash.iframes = 2.5;
  Object.assign(skills, { waveCd: num(s.skills?.waveCd, 0), sandeCd: num(s.skills?.sandeCd, 0) });
  Object.assign(bell, s.bell, { boss: null, pack: [] }); if (bell.phase === 'tolling') bell.phase = 'ready';
  Object.assign(director, s.director); omens.next = num(s.omens?.next, omens.next); omens.last = s.omens?.last ?? null;
  if (OMENS[s.omens?.now?.id]) setOmen(run, s.omens.now.id, s.omens.now.t);
  if (Array.isArray(s.shrines?.list)) { shrines = Object.assign(makeShrines(), s.shrines); shrines.list = shrines.list.filter((o) => SHRINE_TYPES[o?.type] && (o.type !== 'relic' || RELICS[o.relic])).map((o) => ({ ...o, pack: [] })); }
  for (const c of s.chests ?? []) reliq.spawn(c.x, c.y, c.z, c.yaw).netId = ++coop.chestSeq;
  if (s.portal) { portal = { ...s.portal }; portalRender.setColor(LOCATIONS[nextLoc()].portal); }
  if (s.xp > 0) addXp(run, s.xp);   // shards that were still lying on the floor
}
// A saved vigil the player walks away from still counts for the history and the deeds
function buryRun(r) {
  if (r.t > 5 && counts(r)) { saveRecord(localStorage, makeRecord(r, 'abandoned')); const m = loadMeta(localStorage); recordRun(m, r); saveMeta(localStorage, m); }
  clearSave(localStorage);
}
// Autosave: every few seconds of play, when the page is hidden or closed, and right before a choice of cards
addEventListener('pagehide', () => { saveRun(); flushWallet(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { saveRun(); flushWallet(); } });

/** `save`: a loaded vigil (loadSave) to pick up instead of a fresh run. */
function startRun(difficulty = settings.difficulty ?? 'requiem', seed, save = null, pacts = startPacts()) {
  if (!save && !coop.active) { const old = solo(); if (old) buryRun(old.run); }
  for (const k in trySkin) delete trySkin[k]; if (tryHands !== undefined) { tryHands = undefined; putOn(); }
  { const l = save?.loc ?? 0, ls = save?.locSeed ?? 1337; if (locIndex !== l || locSeed !== ls) { loadLocation(l, ls); holdWorld(); } }
  player = makePlayer(arena.spawnPoint); if (coop.isClient) player.x += 2.5; rig.reset(); runSaved = false;
  if (historyOpen) { historyOpen = false; histEl.classList.remove('on'); }
  if (controlsOpen) { controlsOpen = false; ctrlEl.classList.remove('on'); }
  for (const k in stats) delete stats[k];
  run = makeRun(difficulty, seed ?? (Date.now() >>> 0)); run.coop = coop.active; run.mobHpK = coop.active ? COOP_MOB_HP : 1; rng = makeRng(run.seed ^ (coop.isClient ? 0x9e3779b9 : 0)); director = makeDirector(); combat = makeCombat(); later = []; omens = makeOmens(); combatFx.weaponFxReset();
  if (!save) { applyArmoury(run, loadMeta(localStorage), wallet.guns); newVow(run, rng); for (const id of pacts) strikePact(run, id); run.hp = maxHp(run); }
  mobs.reset(); orbs.reset(); fx.reset(); deathMarks.reset(); lilies.reset(); nooses.reset(); blocks.reset(); hangman.reset(); if (doomed()) { blocks.build(); hangman.build(); } swings.reset(); swarm.reset(); ink.reset(); acts.reset(); threads.length = 0; hud.reset(); wagerUi.reset(); arrival.stop(); bossFace.hide(); spinUi.preload(); deathMaw.preload(); wagerUi.preload(); cards.hide(); invUi.hide(); trialsUi.hide(); table.hide(); dummy.remove(); godMode = false; vm.newRun(); vm.foresee(Object.values(run.loadout), renderer);
  relicSt = makeRelicState(); shrines = makeShrines(); shrineRender.reset();
  skills = makeSkills(); player.air = null; veil.reset(); eyeNoise.reset(); ghosts = []; eyeIn = 1; eyeAllies.reset(); aimTarget = null; resetAffixes(affixes); reliq.reset(); spinUi.hide();
  portal = null; run.loc = 0;
  resetHazards(hazards); bell = makeBell(); rewards = []; bossRender.reset(); lighting.setDark(0);
  simTime = 0; safeT = 0; comboN = 0; comboT = 0; comboTier = 0; comboEl.style.opacity = '0'; loop.worldScale = 1; localScale = 1; darkNow = 0; chestClaimT = 0; coop.localDead = false; myCorpse = null; raiseT = 0;
  hazards.onAdd = coop.isHost ? (kind, o) => coop.send('hz', { kind, o: plainHazard(o) }) : null;
  hazards.onShot = coop.active ? (p) => coop.send('hzx', p.id) : null;
  if (save) applySave(save);
  vm.equip(run.loadout[run.slot]); saveT = 3;
  fsm.go(S.PLAYING);
  if (save) { hud.banner('THE VIGIL GOES ON', `${locName(locIndex).toUpperCase()} · STAGE ${run.stage + 1}`, 4); return; }
  if (!arrive(0)) { hud.banner(locName(0).toUpperCase(), (LOCATIONS[0].subtitle ?? '').toUpperCase(), 5); hud.story(LOCATIONS[0].story, 8); }
}

// ---------- level-up flow: one card pick per level, chained while levels are pending
const allowedCards = () => new Set([...IMPLEMENTED_CARDS].filter((id) => ((id !== 'fuel' && id !== 'catalyst' && id !== 'gesture') || run.relic || weaponHunt(run))));
// Play-style bias: the bigger the blade share of your damage, the more blade cards show up.
function styleBias() {
  const b = run.dmgBySlot ?? {}, tot = (b[1] ?? 0) + (b[2] ?? 0);
  const share = tot > 0 ? (b[2] ?? 0) / tot : 0;
  // the blood-eyes are a side dish: rare until you take one, then about as common as anything else
  const eyes = run.stats.cursed_shepherd || SUMMON_STATS.some((k) => run.stats[k] > 0);
  return { melee: share > 0.2 ? 8 * share : 0.15, summon: eyes ? 0.8 : 0, gun: 0.15 + 0.55 * (1 - share) };
}
// Co-op has no pause: whatever a hunter has open (cards, 777, inventory, menu, settings), the world goes on. They stand there and cannot be hurt, and stay so for SAFE_AFTER seconds more.
const ammoSt = { n: 0, M: 0, k: -1, jam: false, mark: false, vein: false };
function ammoHud() {   // the gun in slot I, in the hand or on the back
  const w = weaponOf(run, 1); if (!w) return null; const r = combat.reload;
  ammoSt.n = Math.floor(roundsOf(run, w)); ammoSt.M = magSize(run, w); judged.load = ammoSt.M ? ammoSt.n / ammoSt.M : 1; ammoSt.k = r ? Math.min(1, r.t / r.T) : -1; ammoSt.jam = !!r && r.jam > 0; ammoSt.mark = !!r && (w.duel ? !r.said && !r.late : !r.tried && !!run.stats.steady); ammoSt.vein = ammoSt.n < 1 && veinOpen(run); return ammoSt;
}
const SAFE_AFTER = 1; let safeT = 0;
const OPEN = new Set([S.LEVELUP, S.SPIN, S.PAUSE, S.SETTINGS]);
const openLive = () => coop.active && (OPEN.has(fsm.state) || (fsm.state === S.PLAYING && invUi.open));
const choosing = () => coop.active && (fsm.state === S.LEVELUP || fsm.state === S.SPIN);   // seconds, not minutes: the portal waits for this
function offerCard() {
  const roll = () => makeOffer(rng, run.stats, run.stacks, { luck: run.stats.luck ?? 0, count: 3 + (run.stats.sealCards ?? 0), allowed: allowedCards(), cursed: true, bias: styleBias() });
  cards.arms = run.loadout; cards.show(roll(), run.stacks, `LEVEL ${run.level + 1}`, (pick) => {
    takeCard(pick); levelUp(run);
    if (run.pendingLevels > 0) offerCard(); else nextReward();
  }, rerollWith(roll));
}
// After level-ups: queued boss rewards (spin, then a boss card). Each step returns to PLAYING (or the next step) itself.
function nextReward() {
  const step = rewards.shift();
  if (step) step(); else fsm.go(S.PLAYING);
}
// Rerolls: two to start with, one more from every boss
const rerollWith = (roll) => ({ left: () => run.rerolls, roll: () => { run.rerolls--; return roll(); } });
function bossCard(title = 'BOSS TRIBUTE') {
  const roll = () => makeOffer(rng, run.stats, run.stacks, { boss: true, luck: run.stats.luck ?? 0, allowed: allowedCards(), cursed: false, bias: styleBias() });
  fsm.go(S.LEVELUP);
  cards.arms = run.loadout; cards.show(roll(), run.stacks, title, (pick) => { takeCard(pick); nextReward(); }, rerollWith(roll));
}

// fx adapter for combat (tracers from the viewmodel muzzle, hit feedback, damage numbers)
const combatFx = {
  finisher(x, y, z, fx0, fz0, range, fin, w, dist) {
    const col = fin.quake ? 0x7a3414 : 0x8a0a18;   // the finisher is blood, not a flash of gold
    if (fin.line) { for (let k = 1; k <= 8; k++) fx.emit(x + fx0 * k * fin.line / 8, y + 1.2, z + fz0 * k * fin.line / 8, 0, 0.5, 0, 0.3, col, 0.5, { a: 0.9 }); fx.line(x, y + 1.2, z, x + fx0 * fin.line, y + 1.2, z + fz0 * fin.line, col, 0.25); }
    else if (!fin.waves) fx.ring(x, y + 0.15, z, 1, col, 0.45, range * 1.7);
    player.fovKick = Math.max(player.fovKick, 5); hud.hitmarker(true);
  },
  shot(w, n) { vm.shot(w, n); },
  farewell(m, n, beat) {   // SAYONARA: every petal leaves the body with what it had drunk
    const cut = doomed(); if (cut) { hangman.fall(); blocks.drop(m, n, beat, camera.position); nooses.pull(m, n); }
    const y = m.y + m.height * 0.62, k = n / 15; hud.hitmarker(true);
    if (this.byeRun !== run || run.t - this.byeAt >= .25) { this.byeRun=run; this.byeAt=run.t; this.byeClouds=0; }
    const cloud = this.byeClouds < 2 && n >= 5; if (cloud) this.byeClouds++;
    fx.blood(m.x, y, m.z, cloud ? 6 + n * 2 : 4, 0, 0.8, 0, 3 + 4 * k, m.y); rig.shake = Math.max(rig.shake, 0.06 + 0.2 * k);
    if (cloud && !cut) fx.im.splash(m.x, y, m.z, 0.7 + 1.2 * k, beat ? 0xb00c1c : 0x7a0610, 0.45);
  },
  swap() { vm.swap(); },
  reload(w, T, from, M) { vm.reload(w, T, from, M); if (w.duel && doomed()) { const e = rig.eye ?? camera.position; hangman.rise(hangmanFor(combat.marks.map, e.x, e.z, -Math.sin(player.yaw), -Math.cos(player.yaw)), e); } },
  reloadStop() { vm.reloadStop(); hangman.leave(); },
  reloadDone(w, hot) { vm.reloadDone(); if (hot) hud.banner('', 'ON THE MARK', 0.7); },
  reloadJam(t) { vm.reloadJam(t); hud.banner('', 'JAMMED', 0.6); rig.shake = Math.max(rig.shake, 0.12); },
  shellIn() { vm.shellIn(); },
  reloadBlast(r) { fx.ring(player.x, player.y + 0.15, player.z, 0.6, 0x8a0a14, 0.4, r); fx.blood(player.x, player.y + 0.9, player.z, 16, 0, 0.6, 0); rig.shake = Math.max(rig.shake, 0.2); },
  tracer(dir, len, hit, col) {
    camera.updateMatrixWorld(); vm.muzzleWorld(camera, tmpV);
    const e = rig.eye ?? camera.position;
    fx.line(tmpV.x, tmpV.y, tmpV.z, e.x + dir[0] * len, e.y + dir[1] * len, e.z + dir[2] * len, col ?? (hit ? 0xffd0a0 : 0x9a8a78), col ? 0.1 : 0.06);
    if (hit) fx.sparks(e.x + dir[0] * len, e.y + dir[1] * len, e.z + dir[2] * len, col ?? 0xffc080, 4, 4);
  },
  quake(x, y, z, r) {   // Gravemaul shockwave: double ground ring + flung debris
    fx.ring(x, y + 0.08, z, r * 0.25, 0xff8a3a, 0.35, 3); fx.ring(x, y + 0.06, z, r * 0.15, 0xffd8a0, 0.22, 5.5);
    for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; fx.emit(x, y + 0.2, z, Math.cos(a) * r * 2.2, 2 + Math.random() * 3, Math.sin(a) * r * 2.2, 0.22, i % 3 ? 0x6a5a4a : 0xff9a4a, 0.45, { drag: 2.5, g: -14, a: 0.85 }); }
    player.fovKick = Math.max(player.fovKick, 3);
  },
  slash(hit) { if (hit) hud.hitmarker(false); },
  bare(m) {   // the last of the hide is gone
    const y = (m.y ?? 0) + (m.height ?? 1.7) * 0.6; fx.blood(m.x, y, m.z, m.boss ? 40 : 12, 0, 1, 0);
    fx.ring(m.x, (m.y ?? 0) + 0.12, m.z, 0.4, 0xc8663a, 0.4, m.boss ? 7 : 2.6); if (m.boss) { hud.banner('FLAYED TO THE BONE', 'NOTHING BETWEEN YOU AND THE MEAT', 2); rig.shake = Math.max(rig.shake, 0.5); }
  },
  damage(m, dmg, crit, dot) {
    hud.damage(m, dmg, crit); if (dot) return; hud.hitmarker(false);
    // v0.15 blood: a spray out of the far side of the body, away from the shooter; amount by damage share, crit = more
    const e = rig.eye ?? camera.position, dx = m.x - e.x, dz = m.z - e.z, L = Math.hypot(dx, dz) || 1, h = m.height ?? 2;
    { const share = dmg / Math.max(1, m.maxHp ?? 100), yy = (m.y ?? 0) + h * 0.55; if (simTime >= (m.splT ?? 0)) { m.splT = simTime + 0.05; const f = (m.radius ?? 0.5) * 0.9; fx.im.splash(m.x - dx / L * f, yy + (Math.random() - 0.5) * h * 0.3, m.z - dz / L * f, Math.min(1.7, 0.35 + share * 1.6 + (crit ? 0.3 : 0)), 0xb00a18, crit ? 0.3 : 0.22); if (crit) fx.im.splash(m.x - dx / L * f, yy, m.z - dz / L * f, 0.85, 0xffd070, 0.16, 1); } }
    const n = Math.min(14, 3 + Math.round((dmg / Math.max(1, m.maxHp ?? 100)) * 30) + (crit ? 4 : 0));
    fx.blood(m.x - dx / L * (m.radius ?? 0.5) * 0.6, (m.y ?? 0) + h * (0.45 + Math.random() * 0.25), m.z - dz / L * (m.radius ?? 0.5) * 0.6, n, dx / L * 0.6, 0.25, dz / L * 0.6, 3.2, m.y ?? 0);
  },
  blast(x, y, z, r, c) { if (c === HER.hit || c === HER.verdict) { const big = c === HER.verdict, n = big ? 12 : 4; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = r * (1.2 + Math.random() * 1.6); fx.emit(x, y, z, Math.cos(a) * v, (Math.random() - 0.2) * r, Math.sin(a) * v, 0.28, i & 1 ? 0x160c22 : c, big ? 0.15 : 0.10, { drag: 4, g: -5, a: 0.8 }); } return; } if (c === BYE_COLOR && doomed()) { for (let i = 0; i < 7; i++) { const a = i * 0.898 + x, v = r * 1.5; fx.emit(x + Math.cos(a) * 0.4, y - 0.75, z + Math.sin(a) * 0.4, Math.cos(a) * v, 0.25, Math.sin(a) * v, 0.5, 0x120e0b, 0.34, { a: 0.4 }); } return; }   /* the goodbye of the headsman: what falls is the blade, and the dust runs from it */
    if (c === BYE_COLOR) { const t = performance.now(); if (t - byeAt > 250) { byeAt = t; byeN = 0; } if (++byeN > 2) return; r *= 0.55; } fx.blast(x, y, z, r, c); },   // the goodbye bursts on many at once: two clouds at most, small, or nobody sees the crowd
  bolt(ax, ay, az, bx, by, bz, col = 0x9fe0ff) {   // Censer Arc: thick jagged lightning (lines doubled + glow beads)
    const n = Math.max(3, Math.min(9, Math.round(Math.hypot(bx - ax, by - ay, bz - az) / 1.4))), J = 0.45;
    let px = ax, py = ay, pz = az;
    for (let i = 1; i <= n; i++) {
      const t = i / n, j = i < n ? J : 0, qx = ax + (bx - ax) * t + (Math.random() - 0.5) * j * 2, qy = ay + (by - ay) * t + (Math.random() - 0.5) * j * 1.4, qz = az + (bz - az) * t + (Math.random() - 0.5) * j * 2;
      fx.line(px, py, pz, qx, qy, qz, col, 0.12); fx.line(px, py + 0.03, pz, qx, qy + 0.03, qz, 0xffffff, 0.08); fx.line(px + 0.03, py, pz, qx + 0.03, qy, qz, col, 0.12);
      fx.emit(qx, qy, qz, 0, 0, 0, 0.6, col, 0.13, { a: 0.9 }); fx.emit((px + qx) / 2, (py + qy) / 2, (pz + qz) / 2, 0, 0, 0, 0.4, 0xe8f8ff, 0.1, { a: 0.8 });
      px = qx; py = qy; pz = qz;
    }
    fx.sparks(bx, by, bz, col, 5, 5);
  },
  /** VERDICT has been passed on m. */ judged(m) { if (run.loadout[run.slot] === 'victoria') acts.verdict(coatOf('victoria'), m, rig.eye ?? camera.position, run.rage ?? 0); },
  /** VICTORIA's eye wakes to stage k. */ awake(k) {
    if (k === 4) { acts.violence(); vm.violence(); } if (run.t - (run.eyeSaid?.[k] ?? -99) < 25) return; (run.eyeSaid ??= {})[k] = run.t; const T = EYE_SAYS[k]; hud.banner(T[0], T[1], 2.6); player.fovKick = Math.max(player.fovKick, k * 1.5);
  },
  /** The struggle for its heart (judge.js): 'pull' it tears at the hand, 'bow' it was squeezed in time, 'bite' it was not. */ heart(what) {
    if (what === 'pull') { player.fovKick = Math.max(player.fovKick, 3); return; } if (what === 'bow') { rig.shake = Math.max(rig.shake, 0.10); return; } hud.banner('', 'IT BITES THE HAND THAT HOLDS IT', 1.2); player.fovKick = Math.max(player.fovKick, 9); rig.shake = Math.max(rig.shake, 0.5); hud.hurt(maxHp(run) * 0.2, maxHp(run)); },
  crumb() { hud.banner('', 'IT SWALLOWS. YOU MAY LIVE.', 1.0); player.fovKick = Math.max(player.fovKick, 6); },
  starved() { hud.banner('IT ATE YOU INSTEAD', '', 2.4); },
  boltMuzzle(dir, len, col) { camera.updateMatrixWorld(); vm.muzzleWorld(camera, tmpV); const e = rig.eye ?? camera.position; combatFx.bolt(tmpV.x, tmpV.y, tmpV.z, e.x + dir[0] * len, e.y + dir[1] * len, e.z + dir[2] * len, col); },
  zap(ax, ay, az, bx, by, bz, color = 0x8fd8ff) { fx.line(ax, ay, az, bx, by, bz, color, 0.15); fx.sparks(bx, by, bz, color, 3, 3); },
  waveHit(v, m) { fx.blood(m.x, m.y + m.height * 0.6, m.z, 8, v.dx * 5, 1.5, v.dz * 5, 3, m.y); },
  waveEnd(v) { if (v.wall) { fx.im.splash(v.x - v.dx * 0.3, v.y, v.z - v.dz * 0.3, 1.1 * v.k, 0xa00c1a, 0.4); fx.sparks(v.x - v.dx * 0.2, v.y, v.z - v.dz * 0.2, 0xff5a40, 8, 6); } },
};
const skillFx = {
  // Vampiric Wave: a wall of blood runs out, the struck burst, and threads of it come home to you
  arts: 0, hunts: 0, casts: 0,   // co-op: the partner sees the gesture
  wave(x, y, z, R, power) {
    this.casts++;
    const c = power < 1 ? 0x8a1028 : 0xd01024;
    fx.im.wall(x, y - 0.1, z, 0.8, R, 2.6 * (0.6 + 0.4 * power), c, 0.62, 0.92); fx.im.wall(x, y - 0.1, z, 0.4, R * 0.72, 1.5, 0xff4a50, 0.5, 0.2);
    fx.im.crack(x, y, z, R * 0.8, 0x7a0612, 1.4, 1); player.fovKick = Math.max(player.fovKick, 4);
    let n = 0; for (const m of mobs.near(x, z, R + 1)) { if (n >= 14 || m.state === 'spawn' || Math.hypot(m.x - x, m.z - z) > R + m.radius) continue; n++; const h = (m.height ?? 2) * 0.6; fx.im.splash(m.x, m.y + h, m.z, 0.8 + (m.height ?? 2) * 0.25, 0xc01020, 0.35); if (threads.length < 24) threads.push({ x: m.x, y: m.y + h, z: m.z, t: -Math.random() * 0.12, k: 0, sx: m.x, sy: m.y + h, sz: m.z, b: (Math.random() - 0.5) * 3 }); }
    fx.ring(x, y + 0.15, z, 1.2, power < 1 ? 0x8a1028 : 0xff2a48, 0.5, R / 1.2 - 1);
    for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; fx.emit(x, y + 0.6, z, Math.cos(a) * R * 2, 0.5, Math.sin(a) * R * 2, 0.3, 0xff3050, 0.45, { drag: 1.5, a: 0.8 }); }
  },
  /** VICTORIA takes blood and lifts you. */
  ascend(cost) { this.casts++; hud.hurt(cost, maxHp(run)); fx.puff(player.x, player.y, player.z, 1.4, 0x3a1420); fx.im.crack(player.x, player.y, player.z, 2.4, 0x5a1a30, 1.6, 1); player.fovKick = Math.max(player.fovKick, 5); },
  descend() {}, refused() { hud.banner('', 'NOT ENOUGH BLOOD', 0.9); },
  /** She has let go: stone breaks, and what stood near flies from it. */
  slam(x, y, z, near, far, k) { groundSlam(x, y, z, near * (0.6 + 0.4 * k)); fx.im.crack(x, y, z, near * 1.3, 0x5a1a30, 2.2, 1); fx.im.wall(x, y - 0.1, z, 0.8, far, 1.5 * k + 0.5, 0x6a2a40, 0.55, 0.45); rig.shake = Math.max(rig.shake, 0.25 + 0.3 * k); player.landKick = Math.max(player.landKick, 0.16); },
  invitation(x, y, z, R, power, invited, struck) {
    this.casts++;
    // A Frenzy + automatic skills may cast every sim tick. Keep this new VFX/network event bounded.
    if (this.inviteRun === run && run.t - this.inviteAt < 0.12) return; this.inviteRun = run; this.inviteAt = run.t;
    const selected = new Set(invited), seen = new Set(), points = [];
    for (const m of [...invited, ...struck]) { const body = m.linkTo ?? m; if (seen.has(body) || points.length >= 8) continue; seen.add(body); points.push({ x: body.x, y: body.y + (body.height ?? 1.8) * 0.55, z: body.z, mark: selected.has(body) }); }
    drawInvitation(fx, x, y, z, R, power, points);
    if (power === 1) { vm.invitation(); if (this.veilRun !== run || run.t - this.veilAt >= 1.4) { this.veilRun = run; this.veilAt = run.t; hud.invitationVeil(); } }
    if (power === 1 && doomed()) {      /* "After You": the wave calls him too, for whoever it reached. For the eye alone: it wounds nobody */
      const M = new Map(); for (const m of [...struck, ...invited]) { const b = m.linkTo ?? m; M.set(b, { n: combat.marks.map.get(b)?.n ?? 1 }); }
      const e = rig.eye ?? camera.position, who = hangmanFor(M, e.x, e.z, -Math.sin(player.yaw), -Math.cos(player.yaw), 1), gen = who?.gen;
      if (who && hangman.rise(who, e)) later.push({ t: 0.6, fn: () => { hangman.fall(); if (who.active && who.gen === gen) blocks.drop(who, 12, false, camera.position); } });
    }
    if (invited.length && this.namedRun !== run) { this.namedRun = run; hud.banner('', 'THE LAST INVITATION', 0.8); }   /* its name once a run, not on every wave */
    if (coop.active) coop.send('fx', ['invitation', x, y, z, R, power, points]);
  },
  // Sandevistan: time cracks open around you, and closes with a clap
  sandeOn() { player.fovKick = 10; const { x, y, z } = player; fx.im.ball(x, y + 1.2, z, 0.6, 16, 0x4ad8ff, 0.7, 0, 1); fx.im.ball(x, y + 1.2, z, 0.4, 11, 0xff2a48, 0.9, 0, 1); fx.im.wall(x, y - 0.1, z, 0.6, 13, 0.8, 0x4ad8ff, 0.6, 0.05); },
  sandeOff() { const { x, y, z } = player; fx.im.ball(x, y + 1.2, z, 13, 0.8, 0xffc070, 0.4, 0, 1); },
};
const threads = [];   // blood on its way back from the Wave
function tickThreads(dt) {
  const e = eyePos;
  for (let i = threads.length - 1; i >= 0; i--) {
    const T = threads[i]; if ((T.t += dt) < 0) continue; const k = Math.min(1, T.t / 0.5), q = k * k, px = T.x, py = T.y, pz = T.z, a = Math.sin(k * 3.1416);
    T.x = T.sx + (player.x - T.sx) * q + a * T.b * 0.4; T.y = T.sy + (player.y + 1.1 - T.sy) * q + a * 1.4; T.z = T.sz + (player.z - T.sz) * q - a * T.b * 0.4;
    for (let j = 0; j < 3; j++) { const f = j / 3; fx.emit(px + (T.x - px) * f, py + (T.y - py) * f, pz + (T.z - pz) * f, 0, -0.2, 0, 0.16 + 0.1 * (1 - k), j ? 0xb00c1c : 0xff4a4a, 0.22, { a: 0.95 }); }
    if (k >= 1) threads.splice(i, 1);
  }
}
const eyePos = { x: 0, y: 0, z: 0 };
// Blade style II: melee animation events, hit feedback, lifesteal wisps, hitstop clock
Object.assign(combatFx, makeMeleeWorldFx({ fx, vm, hud, getPlayer: () => player, eye: eyePos,
  project: (x, y, z) => { tmpV.set(x, y, z).project(camera); return { x: (tmpV.x * 0.5 + 0.5) * innerWidth, y: (-tmpV.y * 0.5 + 0.5) * innerHeight, vis: tmpV.z < 1 }; } }));
Object.assign(combatFx, makeWeaponFx({ fx, vm, scene, camera, rig, hud, getPlayer: () => player }));
// A personal vow moved forward: once kept, a boss-grade card is queued
function vow(e, x) {
  if (!vowEvent(run, e, x)) return;
  hud.banner('VOW KEPT', `${VOWS[run.vow.id].name.toUpperCase()} · CHOOSE YOUR TRIBUTE`, 2.6); fx.ring(player.x, player.y + 0.1, player.z, 1, 0xffd77a, 0.7, 9);
  rewards.push(() => bossCard('VOW KEPT')); rewardAt = Math.max(rewardAt, simTime + 1.4);
}
let hitstopK = 1;
const combatCtx = {
  get run() { return run; }, get rng() { return rng; }, mobs, world: arena.world, eye: eyePos, yaw: 0, pitch: 0, fx: combatFx, get groundY() { return player.y; }, get player() { return player; },
  get remoteHit() { return coop.isClient ? coop.remoteHit : null; },
  get remoteStatus() { return coop.isClient ? coop.remoteStatus : null; },
  // blade lunge: a short charge-free dash toward (dx,dz); blink adds i-frames (Katana Iaido)
  lunge: (dx, dz, dist, blink) => { const L = Math.hypot(dx, dz) || 1, d = player.dash; if (dist <= 0.2 || d.t > 0) return; d.dx = dx / L; d.dz = dz / L; d.dy = 0; d.t = dist / (PLAYER.dash.dist / PLAYER.dash.time); if (blink) d.iframes = Math.max(d.iframes, 0.3); },
  dashRefund: (sec) => { const d = player.dash; if (d.charges < d.max) d.cd = Math.max(0.01, d.cd - sec); },
  shootProj: (e, d, maxD) => shootHazards(hazards, e.x, e.y, e.z, d[0], d[1], d[2], maxD, 1, fx),
  later: (t, fn) => later.push({ t, fn }),
  firePool: (x, y, z, dps) => relicSt.zones.push({ x, y, z, r: 2.6, t: 3, dps, tick: 0 }),
  spawnGhost(x, y, z) { const M = minionStats(run); if (ghosts.length < M.max) ghosts.push({ x, y, z, t: M.life, life: M.life, cd: 0.6, a: Math.random() * 6 }); },
  onKill(m) {
    hud.hitmarker(true); if (burstKind) deathMarks.mark(burstKind, m.x, m.y, m.z, m.height, groundAt(arena.world, m.x, m.z, 0.4, m.y + 0.5)); feedSkin(m.boss ? 1 : 0.3); bloodyKill(m.boss ? 0.6 : m.elite ? 0.2 : 0.05);
    vow('kill', { slot: run.slot, near: Math.hypot(m.x - player.x, m.z - player.z) < 5, elite: !!m.elite, sande: skills.sandeT > 0 || skills.artT > 0, air: !player.onGround });
    questKill(run); wagerKill(run); { const l = omenSum(run, 'leech'); if (l) heal(run, maxHp(run) * l); }
    if (coop.isClient) return;   // client: puff + orb came with the host's kill event
    sharedKill(m);
    if (coop.isHost) coop.hostKilled(m);
  },
};
const killPuff = (m) => (AI[m.type]?.fly ? eyeMobs.burst(m, groundAt(arena.world, m.x, m.z, 0.4, m.y + 0.5)) : fx.puff(m.x, m.y, m.z, m.height ?? 1.6, m.type === 'acolyte' ? 0x6ac8d8 : m.type === 'juggernaut' ? 0xb06a3a : 0x8a7fa8));
// An acolyte's bolt: a thick bar of dark blood-light, smoke along its path
function mageBeam(ax, ay, az, bx, by, bz) {
  attacks.beam(ax, ay, az, bx, by, bz, 0.62, 0xa8061e, 0.5, true); attacks.beam(ax, ay, az, bx, by, bz, 0.24, 0xff2a48, 0.34); fx.im.splash(bx, by, bz, 1.2, 0xa80a20, 0.35, 0); fx.sparks(bx, by, bz, 0xff5060, 8, 5);
  const n = Math.min(14, Math.ceil(Math.hypot(bx - ax, bz - az) / 1.6)); for (let i = 0; i < n; i++) { const k = (i + Math.random()) / n; fx.emit(ax + (bx - ax) * k, ay + (by - ay) * k, az + (bz - az) * k, (Math.random() - 0.5) * 1.6, 0.5, (Math.random() - 0.5) * 1.6, 0.5 + Math.random() * 0.4, 0x3a0618, 0.6, { grow: 1.4, drag: 2, a: 0.6 }); }
}
// World side of a kill (host / solo): elite death effects, reliquary roll, puff, XP orb (each player collects their own copy)
// ---------- kill combo: chain kills within COMBO_WINDOW s; tiers flash a title
const COMBO_WINDOW = 2.6, COMBO_TIERS = [[150, 'LAST RITES', '#ff3048'], [100, 'APOCALYPSE', '#ff5a3a'], [50, 'CARNAGE', '#ff8a3a'], [25, 'MASSACRE', '#ffc860'], [10, 'SLAUGHTER', '#e8d9b0']];
let comboN = 0, comboT = 0, comboTier = 0;
const comboEl = document.createElement('div');
comboEl.style.cssText = 'pointer-events:none;align-self:flex-end;text-align:right;font:900 clamp(34px,9vh,52px)/1 Cinzel,Georgia,serif;color:#e8d9b0;text-shadow:0 2px 0 #000,0 0 3px #000,0 0 24px rgba(170,0,20,.95);opacity:0;transition:opacity .25s;transform-origin:right center';
comboEl.innerHTML = '<div class="cn"></div><div class="ct" style="font:600 12px/1.9 Cinzel,Georgia,serif;letter-spacing:.42em;color:#c9a24a;border-top:1px solid;border-image:linear-gradient(90deg,transparent,#c79a4e 30%,#8e0e1c) 1;padding-top:4px"></div>';
(document.getElementById('trkR') ?? ui).appendChild(comboEl);   // last in the right column: it steps down when an omen or a crown is above it
const comboN_el = comboEl.querySelector('.cn'), comboT_el = comboEl.querySelector('.ct');
/** The last kill of a VIOLENCE has its witnesses (worldActs.js). */
function lastOfThem(m) { if (run.rage > 0 && run.loadout[run.slot] === 'victoria') acts.killed(coatOf('victoria'), m, rig.eye ?? camera.position, run.rage); }
function comboKill() {
  vm.presence.applaud(coatKept());
  comboN = comboT > 0 ? comboN + 1 : 1; comboT = COMBO_WINDOW; run.comboNow = comboN; if (comboN > (run.bestCombo ?? 0)) run.bestCombo = comboN;
  vow('combo', { n: comboN });
  if (comboN < 5) return;
  const tier = COMBO_TIERS.findIndex(([n]) => comboN >= n), t = tier >= 0 ? COMBO_TIERS[tier] : null;
  comboN_el.textContent = `×${comboN}`; comboT_el.textContent = t ? t[1] : 'KILLS';
  comboEl.style.color = t ? t[2] : '#e8d9b0'; comboEl.style.opacity = '1';
  const big = t && COMBO_TIERS.length - tier > comboTier;
  if (big) { comboTier = COMBO_TIERS.length - tier; player.fovKick = Math.max(player.fovKick, 4); }
  comboEl.animate([{ transform: `scale(${big ? 1.6 : 1.18})` }, { transform: 'scale(1)' }], { duration: big ? 380 : 160, easing: 'cubic-bezier(.2,1.6,.4,1)' });
}
function tickCombo(dt) {
  if (comboT <= 0) return;
  comboT -= dt; comboEl.style.opacity = comboN >= 5 ? String(Math.min(1, comboT / 0.6)) : '0';
  if (comboT <= 0) { if (comboN > (run.bestCombo ?? 0)) run.bestCombo = comboN; comboN = 0; comboTier = 0; }
}
// A heavy blow on the floor: stone breaks and dust rolls out. No fire.
function groundSlam(x, y, z, r) {
  fx.im.crack(x, y, z, r * 0.95, 0xc05020, 1.8); fx.im.wall(x, y - 0.1, z, 0.5, r, 1.3, 0x9a8c7c, 0.6, 0.5); fx.im.wall(x, y - 0.1, z, 0.3, r * 0.55, 2.1, 0x6a5e54, 0.5, 0.55);
  fx.puff(x, y, z, r * 0.5, 0x7a6c60); fx.sparks(x, y + 0.2, z, 0xd8a070, 9, 6);
}
const CROWNS = {   // what a torn-off affix does for you
  ashen: ['+40% DAMAGE', { dmg: 1.4 }], stormbound: ['SKILLS RECOVER TWICE AS FAST', { cd: 2 }], rimebound: ['35% LESS DAMAGE TAKEN', { hurt: 0.65 }],
  blighted: ['KILLS HEAL 2%', { leech: 0.018 }], hallowed: ['+25% DAMAGE, 25% LESS TAKEN', { dmg: 1.25, hurt: 0.75 }], any: ['+35% DAMAGE', { dmg: 1.35 }],
};
let kinType = null;   // the one brood of a Night of Kin
function sharedKill(m) {
  if (m.affix) onEliteDeath(affixes, m);
  if (earnSouls(run, wallet, m.cost)) walletDirty = true;
  const pity = run.t - (run.lastChestT ?? 0) > CHEST.pity;
  const more = omenK(run, 'chest'), rested = run.t - (run.lastChestT ?? 0) > CHEST.gap / Math.min(3, Math.max(0.5, more));   // however many die, reliquaries keep their distance in time
  if (pity || (rested && rng.next() < (chestChance(m.cost, run.C, run.stats.luck ?? 0) + (m.elite && !omenSum(run, 'elites') ? CHEST.elite : 0)) * more)) spawnChest(m.x, m.z);
  // Stolen Crown: now and then an elite's affix can be torn off and worn for a while
  if (m.affix && !m.boss && !run.bless && rng.next() < 0.09) { const [t, K] = CROWNS[m.affix] ?? CROWNS.any, name = `Crown of ${AFFIXES[m.affix]?.name ?? 'Thorns'}`; run.bless = { name, t: 25, K }; fx.im.wall(player.x, player.y, player.z, 0.6, 4, 1.8, 0xd0142a, 0.7, 0.4); hud.banner('A STOLEN CROWN', `${name.toUpperCase()} · ${t} · 25 S`, 2.8); }
  if (omenSum(run, 'powder') && hazards.rings.length < 36) addRing(hazards, m.x, groundAt(arena.world, m.x, m.z, 0.5, m.y + 1), m.z, 2.7, 0.85, 11 * mobDmgMul(run.mobLevel), { foe: 0.35, color: 0xff3a20, who: 'powder blood' });
  killPuff(m); orbs.drop(m.x, m.y, m.z, killXp(m.cost, run.C)); lastOfThem(m); comboKill();
}
// Client: the host reported a kill. Orb for everyone; on-kill cards only if this player landed it.
function clientKill(e, mine, cost) {
  if (earnSouls(run, wallet, cost)) walletDirty = true;   // each of the two is paid in full, whoever struck
  killPuff(e); orbs.drop(e.x, e.y, e.z, killXp(cost, run.C));
  if (mine) { killProcs(combatCtx, e, {}); lastOfThem(e); }
  comboKill();
}
function hurtPlayer(dmg, by) {
  if (godMode || coop.localDead) return 0;
  const taken = hurt(run, dmg, rng, player.dash.iframes > 0);
  if (taken > 0) run.lastHitBy = by ?? (bell.boss ? bell.boss.def.name : 'the dark');
  if (taken > 0) { inscription.stop(); hud.hurt(taken, maxHp(run)); vow('hurt'); questHurt(run); }
  return taken;
}
const AFFIX_CAUSE = { fire: 'Ashen fire', bolt: 'a Stormbound bolt', frost: 'a Rimebound burst' };
const affixCtx = { get run() { return run; }, get player() { return player; }, mobs, fx, hurtPlayer: (d, kind) => hurtPlayer(d, AFFIX_CAUSE[kind]) };
const mobEvents = {
  onHitPlayer(m, dmg, kind, P) {
    const by = m.custom ? bell.boss?.def.name : `${m.affix ? (AFFIXES[m.affix]?.name ?? '') + ' ' : ''}${MOBS[m.type]?.name ?? 'monster'}`;
    if (P?.remote) { coop.send('hit', { dmg, by }); return; }   // the partner was the target: their side applies i-frames
    if (player.dash.iframes > 0) return;
    hurtPlayer(dmg, by); { const a = Math.atan2(m.x - player.x, m.z - player.z) - player.yaw - Math.PI; hud.struck?.(-Math.atan2(Math.sin(a), Math.cos(a))); }
    if (m.affix) onElitHitPlayer(affixes, m, affixCtx);
  },
  bonk(x, y, z) { fx.bonk(x, y, z); if (coop.isHost) coop.send('fx', ['bonk', x, y, z].map((v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v))); },
  beam(ax, ay, az, bx, by, bz) { mageBeam(ax, ay, az, bx, by, bz); if (coop.isHost) coop.send('fx', ['beam', ax, ay, az, bx, by, bz].map((v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v))); },
  explode(x, y, z, r) { fx.explode(x, y + 1, z, r); const d = Math.hypot(player.x - x, player.z - z); if (d < r * 3) { rig.shake = Math.max(rig.shake, 0.55 * (1 - d / (r * 3))); player.fovKick = Math.max(player.fovKick, 4 * (1 - d / (r * 3))); }
    if (coop.isHost) coop.send('fx', ['boom', x, y, z, r].map((v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v))); },
  frenzy(m) { const h = (m.height ?? 2) * 0.6; fx.sparks(m.x, m.y + h, m.z, 0xd01822, 18, 5); fx.puff(m.x, m.y + h, m.z, 1.2, 0x8a0710); },
  slam(x, y, z, r) { groundSlam(x, y, z, r); { const d = Math.hypot(player.x - x, player.z - z); if (d < r * 3) rig.shake = Math.max(rig.shake, 0.3 * (1 - d / (r * 3))); } if (coop.isHost) coop.send('fx', ['slam', x, y, z, r].map((v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v))); },
};
const hazardCtx = {
  get player() { return player; }, world: arena.world, fx,
  get targets() { return coop.active ? coop.targets(player) : null; },
  hurt: (dmg, kind, who) => { if (player.dash.iframes <= 0) { if (run.rite && (who === 'the falling roof' || who === 'molten bronze')) run.rite.hit++; hurtPlayer(dmg, who ?? bell.boss?.def.name ?? 'a lingering curse'); } },
  pull: (dx, dz) => { if (coop.localDead) return; player.x += dx; player.z += dz; resolve(arena.world, player, PLAYER.radius, 1.8); },
  foes: (test, k) => { if (!coop.isClient) hurtHorde(test, k); },
  slow: (s) => { run.slowT = Math.max(run.slowT ?? 0, s); },
};
/** Environment damage to the horde: a share of max HP (elites take two fifths of it, bosses none). */
function hurtHorde(test, k) {
  for (const m of mobs.list) if (m.active && !m.custom && !m.boss && m.state !== 'dead' && m.state !== 'spawn' && !m.hidden && test(m)) damageMob(combatCtx, m, m.maxHp * k * (m.elite ? 0.4 : 1), { proc: 0, x: m.x, y: m.y + 1, z: m.z });
}
const mobCtx = {
  get player() { return player; }, world: arena.world, events: mobEvents, hazards,   // hazards: plague-priest flasks
  targetFor: (m) => (coop.isHost ? coop.targetFor(m, player) : player),
  damageMob: (m, dmg, opts) => damageMob(combatCtx, m, dmg, opts),
  telegraph: (m, k, r) => fx.telegraph(m.x, m.y, m.z, r, k),
};
const NO_MAGES = new Set(['acolyte', 'weeper']);   // nobody snipes you in the back during a boss fight
const dirCtx = {
  get maxAlive() { return bell.phase === 'tolling' ? Math.ceil(GFX.maxMobs * BELL.fightMobs) + 10 : GFX.maxMobs; },
  alive: () => mobs.alive, elitesEnabled: true, creditMul: () => bellCreditMul(bell) * omenK(run, 'credit') * (coop.isHost ? COOP_CREDIT_MUL : 1), world: arena.world, get player() { return player; }, yaw: 0, get half() { return arena.world.half; },
  spawn: (type, x, z, opts) => {
    if (run.omen?.id === 'kin' && kinType) type = kinType;   // Night of Kin
    if (bell.phase === 'tolling' && NO_MAGES.has(type)) type = 'ghoul';
    if (run.wager && !opts?.elite && rng.next() < WAGER.elites) opts = { ...opts, elite: 1, hpMul: ELITES.t1.hp * WAGER.eliteHp * (opts?.hpMul ?? 1), dmgMul: ELITES.t1.dmg * (opts?.dmgMul ?? WAGER.dmgMul), costMul: ELITES.t1.cost * 0.5 };   // the Grinning Mask: three in ten wear a crown
    if (!opts?.elite && omenK(run, 'elites') > 1) opts = { ...opts, elite: run.stage >= 5 && rng.next() < 0.25 ? 2 : 1, hpMul: ELITES.t1.hp * 0.1 * (opts?.hpMul ?? 1), dmgMul: ELITES.t1.dmg, costMul: (opts?.costMul ?? 1) * 1.3 };   // Court of Crowns
    const m = mobs.spawn(type, x, z, run, rng, opts); if (!m) return;
    if (opts?.elite) assignAffix(m, opts.elite, rng);
    fx.puff(x, AI[type]?.fly ? m.y : 0, z, 1.2, m.affix ? 0xffffff : 0x5a2a6a);
  },
  countType: (t) => { let n = 0; for (const m of mobs.list) if (m.active && m.type === t && m.state !== 'dead') n++; return n; },
  hordeOk: () => bell.phase !== 'tolling' && (fsm.state === S.PLAYING || openLive()),
  onHorde: (n) => { if (n < 8) return; hud.banner('THE HORDE', `${n} DAMNED POUR IN FROM EVERY SIDE`, 3); player.fovKick = 6; if (coop.isHost) coop.send('fx', ['banner', 'THE HORDE', `${n} DAMNED POUR IN FROM EVERY SIDE`]); },
};
let artCall = false;   // the art was called in this step: the sword comes to hand at once and cuts the arc
const artShow = (at, look) => ({
  crown: (n) => { if (look.moon || look.rift) hud.eclipse(CROWN.loose + CROWN.step * n + 1.5, (at() === player ? 0.8 : 0.35) * (look.rift ? 0.7 : 1)); return swarm.crown(n, at, look); }, loose: (L, i, p, T) => swarm.loose(L, i, p, T), fall: (p, T) => swarm.fall(p, T, look),
  land(L, i, p, hit) { swarm.land(L, i, p); if (hit) { fx.im.splash(p.x, p.y, p.z, 1.1, 0x8a0812, 0.4, 0); fx.blood(p.x, p.y, p.z, 7, 0, 1.4, 0, 3, p.y - 1.2); } else fx.im.crack(p.x, p.y, p.z, 0.9, 0x3a060c, 2.5, 1); },
  crash(p) { fx.im.crack(p.x, p.y, p.z, 4.6, 0x7a0812, 4, 1); fx.im.wall(p.x, p.y, p.z, 0.5, 5, 2.6, 0x7a0812, 0.6, 0.92); fx.im.wall(p.x, p.y, p.z, 0.3, 2.8, 1.5, 0x1c1418, 0.7, 1); if (Math.hypot(p.x - player.x, p.z - player.z) < 30) rig.shake = Math.max(rig.shake, 0.5); },
});
const eyeOf = (P) => ({ x: P.x, y: (P.y ?? 0) + 1.6, z: P.z });
/** The partner's crown: the same steps on this machine, only for the eye. */
function ghostCrown(at, skin) { const P = at(), H = hunterOf({ mobs, world: arena.world, eye: () => eyeOf(at()), range: 28 }); processionSteps({ n: 13, last: false, later: swarm.later, show: artShow(at, echoLook(skin)), pick: H.pick, tough: H.tough, eye: () => eyeOf(at()), ahead: (i) => aheadOf(arena.world, P, P.yaw, i, 13) }); }
const artCtx = {
  get run() { return run; }, get rng() { return rng; }, get player() { return player; }, get eye() { return eyePos; }, yaw: () => player.yaw, mobs, get world() { return arena.world; }, later: (t, fn) => { const r = run; later.push({ t, fn: () => { if (run === r) fn(); } }); }, damageMob: (m, dmg, opts) => { damageMob(combatCtx, m, dmg, opts); hud.hitmarker(false); },
};
const EYE_SAYS = { 1: ['THE EYE OPENS', 'IT HAS SEEN YOU'], 2: ['THE EYE DRINKS', 'YOU WILL NOT NEED YOUR HANDS EXPLAINED TO YOU'], 3: ['IT IS HUNGRY', 'KILL, OR IT WILL EAT YOU'], 4: ['IT IS AWAKE', 'YOU ARE BLEEDING INTO IT'], 5: ['GLUTTONY', 'THERE IS NO END TO THIS NUMBER'] };
/** auto: called by a pact, not by the hunter: it does not take the gun out of the hand. */
function callArt(auto) {
  const A = weaponArt(run); if (!A) return false;
  if (!auto && run.slot !== A.slot && !run.stats.cursed_duel && !run.wager) { run.slot = A.slot; run.swapT = run.t + 3; stopReload(combat, combatFx); combat.railT = 0; combat.swap = 0; }
  if (WEAPONS[run.loadout[run.slot]] === A.w) { combat.cool = Math.max(combat.cool, 0.8); if (combat.sent) combat.sent.length = 0; artCall = true; }
  skillFx.arts++; player.dash.iframes = Math.max(player.dash.iframes, 0.6); player.fovKick = Math.max(player.fovKick, 6);
  const { x, y, z } = player; fx.im.crack(x, y, z, 3.2, 0x5a0610, 3, 1); fx.im.wall(x, y, z, 0.6, 4.2, 1.5, 0x2a0a10, 0.6, 0.9); return callProcession({ ...artCtx, run, rng, player, eye: eyePos, world: arena.world, show: artShow(() => player, echoLook(coatOf('unburied'))) });
}
/** The Serpent: L2 / G while the sword is carried. auto: a pact calls it, silently. */
function callSerpent(H, auto) {
  if (run.huntCd > 0) { if (!auto) hud.banner('', `${H.name.toUpperCase()} · ${Math.ceil(run.huntCd)} S`, 0.8); return; }
  if (!aimAt({ mobs, world: arena.world, eye: eyePos, yaw: player.yaw, pitch: player.pitch }, H.range)) { if (!auto) hud.banner('', 'NOBODY IN SIGHT', 0.8); return; }
  if (run.slot !== H.slot && (run.stats.cursed_duel || run.wager)) return;
  if (run.slot !== H.slot) { run.slot = H.slot; run.swapT = run.t + 3; stopReload(combat, combatFx); combat.railT = 0; combat.swap = 0; }
  if (vm.current !== run.loadout[run.slot]) vm.equip(run.loadout[run.slot], true);
  const go = callHunt({ ...artCtx, run, rng, player, eye: eyePos, world: arena.world, pitch: () => player.pitch, send: (goals, style) => vm.melee?.strike({ mode: 'hunt', goals, style, weapon: H.w }),
    bite: (p) => { fx.im.splash(p.x, p.y, p.z, 1.2, 0x8a0812, 0.4, 0); fx.blood(p.x, p.y, p.z, 8, 0, 1.4, 0, 3, p.y - 1.2); } });
  if (!go) return; const T = go.times[go.times.length - 1]; if (combat.sent) combat.sent.length = 0; combat.cool = Math.max(combat.cool, T + 0.1); combat.plunge = null;
  run.huntCd = huntCooldown(run, H); skillFx.hunts++; player.dash.iframes = Math.max(player.dash.iframes, 0.3); player.fovKick = Math.max(player.fovKick, 5);
}
const skillCtx = {
  art: callArt,
  onWave: (n) => vow('wave', { n }),
  get marks() { return combat.marks; },
  get run() { return run; }, get player() { return player; }, mobs, fx: skillFx,
  damageMob: (m, dmg, opts) => damageMob(combatCtx, m, dmg, opts),
  shove: (m, dx, dz, stun) => shove(combatCtx, m, dx, dz, stun),
  setWorldScale: (k) => { localScale = k; applyScale(); if (coop.active) coop.setScale(k); },
};

// ---------- Reliquary 777
function spawnChest(x, z) {
  const c = Math.max(-arena.world.half + 3, Math.min(arena.world.half - 3, x)), d = Math.max(-arena.world.half + 3, Math.min(arena.world.half - 3, z));
  run.lastChestT = run.t;
  const y = groundAt(arena.world, c, d, 0.7, 20), yaw = rng.range(0, Math.PI * 2), ch = reliq.spawn(c, y, d, yaw);
  ch.netId = ++coop.chestSeq;
  if (coop.isHost) coop.send('c+', { id: ch.netId, x: c, y, z: d, yaw });
}
function openChest(chest) {
  if (coop.isHost) coop.send('c-', { id: chest.netId, by: 'h' });
  reliq.open(chest); run.chests++;
  doSpin(false, () => fsm.go(S.PLAYING));
}
function forge() {   // Unions: two grown cards become one power
  for (const id of updateUnions(run)) { const U = UNIONS[id], c = new THREE.Color(U.color).getHex(); hud.banner(U.name.toUpperCase(), `A UNION IS FORGED · ${U.text.toUpperCase()}`, 4.2); fx.im.ball(player.x, player.y + 1.2, player.z, 0.4, 5, c, 0.9, 0, 1); fx.im.wall(player.x, player.y, player.z, 0.6, 6, 2.2, c, 0.8, 0.3); }
}
function takeCard(pick) {
  applyCard(run.stats, run.stacks, pick); run.picks.push(pick.id);
  const r = (run.cardRar[pick.id] ??= {}); r[pick.rarity] = (r[pick.rarity] ?? 0) + 1;
  if (pick.id === 'famine') {   // Famine's Feast: three cards at once, the first one Purple
    const got = ['purple', null, null].map((q) => rollCard(rng, q ?? rollRarity(rng, { luck: run.stats.luck ?? 0 }), run.stats, run.stacks, new Set(), allowedCards()));
    got.forEach(takeCard); hud.banner("FAMINE'S FEAST", got.map((c) => c.name.toUpperCase()).join(' · '), 4);
  }
  forge();
  for (const { id, tier } of updateCovenants(run)) {
    const arm = Object.values(run.loadout).find((w) => w && BONDS[w]?.f === id);   // the family wakes the weapon too
    hud.banner(COVENANTS[id].name.toUpperCase(), `${COV_AT[tier]} SWORN · ${COVENANTS[id].tiers[tier].text.toUpperCase()}${arm ? ` · ${WEAPONS[arm].name.toUpperCase()} AWAKENS` : ''}`, 3.8);
  }
}
/** The Cursed Eye is awake and does not let her be laid down. */
const held = (slot) => bound(run) && run.loadout[slot] === 'victoria';
function equipWeapon(slot, id) {
  if (held(slot) && id !== 'victoria') { hud.banner('', 'THE EYE HOLDS YOUR HAND', 1.2); return; }
  run.loadout[slot] = id; combat.railT = 0;
  if (!run.stats.cursed_duel && !run.wager) run.slot = slot;   // Duellist's Oath: the inventory does not break it either
  vm.equip(run.loadout[run.slot]);
  const art = slot === 2 && weaponArt(run); if (art) hud.banner(art.name.toUpperCase(), `${keyName('L1 + R1', 'Q', 'TAP ITS SEAL')} · ${art.brief.toUpperCase()}`, 4);
}
function giveRelic(id) {
  const old = run.relic; run.relic = id;   // a running cooldown goes on: swapping at an altar is not a free recharge
  hud.banner(RELICS[id].name.toUpperCase(), `${RELICS[id].desc.toUpperCase()} · ${keyName('L2', 'G', 'TAP ITS SEAL')}`, 3.2);
  return old;
}
// 777: which cards wake this weapon, and how far you already are
const bondHint = (id) => { const B = BONDS[id], C = COVENANTS[B.f], n = covCount(run.stacks, B.f), at = COV_AT.find((k) => k > n); return { color: C.color, text: `${C.icon} ${C.name.replace('Covenant of ', '')} · ${at ? `${n}/${at} cards` : 'fully awake'}` }; };
function doSpin(boss, done) {
  let kind = reel(rng, boss); if (kind === 'gun' && run.wager) kind = 'card';
  if (kind === 'card') {   // a card as good as the reels
    const table2 = spinTable(run.stage, boss), tier = Number(rng.weighted(table2)), c = rollCard(rng, TIER_CARD[tier], run.stats, run.stacks, new Set(), allowedCards(), styleBias()); takeCard(c);
    const result = { tier, card: true, weaponName: c.name, equip: false, consolation: { name: c.name, rarity: c.rarity, desc: fmtVal(c.card, c.value) } };
    fsm.go(S.SPIN); spinUi.show(result, (skipped) => { done(); if (skipped) hud.banner(c.name.toUpperCase(), result.consolation.desc.toUpperCase(), 2.6); }); return;
  }
  if (kind === 'relic') {
    const id = rng.pick(RELIC_IDS.filter((k) => k !== run.relic)); run.relic = id;
    fsm.go(S.SPIN); spinUi.show({ tier: 3, weaponName: RELICS[id].name, relic: true, relicDesc: RELICS[id].desc, equip: true }, (skipped) => { done(); if (skipped) hud.banner(RELICS[id].name.toUpperCase(), RELICS[id].desc.toUpperCase(), 2.6); }); return;
  }
  const r = spin(rng, run.stage, boss, run.loadout, run.owned, run.stacks), w = WEAPONS[r.weapon];
  const result = { tier: r.tier, weaponName: w.name, weaponSlot: w.slot, weaponId: r.weapon, bond: bondHint(r.weapon), equip: r.equip, consolation: null };
  const fresh = !run.owned[w.slot].includes(r.weapon); result.stored = fresh;
  if (fresh) run.owned[w.slot].push(r.weapon);   // nothing is ever lost: lower tiers wait in the inventory
  if (r.equip && held(w.slot)) { r.equip = result.equip = false; r.consolation ??= 'purple'; }   // it waits in the bag, a card comes with it
  if (r.equip) {
    run.loadout[w.slot] = r.weapon; run.slot = w.slot; vm.warmUp(r.weapon, renderer); vm.foresee([r.weapon], renderer);
  } else {
    const c = rollCard(rng, r.consolation, run.stats, run.stacks, new Set(), allowedCards());
    takeCard(c);
    result.consolation = { name: c.name, rarity: c.rarity, desc: fmtVal(c.card, c.value) + (fresh ? ` · ${w.name.toUpperCase()} ADDED TO INVENTORY` : '') };
  }
  fsm.go(S.SPIN);
  spinUi.show(result, (skipped) => { done(); if (skipped) hud.banner(w.name.toUpperCase(), r.equip ? 'ON LOAN UNTIL THE VIGIL ENDS' : result.consolation ? `${result.consolation.name.toUpperCase()} · ${result.consolation.desc.toUpperCase()}` : '', 2.6); });
}

// ---------- relics and shrines
const relicCtx = {
  get asleep() { return !!weaponHunt(run); },
  get run() { return run; }, get rng() { return rng; }, get player() { return player; }, get yaw() { return player.yaw; }, mobs, world: arena.world, fx,
  damageMob: (m, dmg, opts) => damageMob(combatCtx, m, dmg, opts), later: (t, fn) => later.push({ t, fn }),
  seeker: (from, dmg, color) => seeker(combatCtx, from, dmg, color), iframes: (s) => { player.dash.iframes = Math.max(player.dash.iframes, s); },
  heal: (n) => heal(run, n), maxHp: () => maxHp(run),
};
const shrineCtx = {
  get rng() { return rng; }, get player() { return player; }, get half() { return arena.world.half; },
  // the Press shows a card of a rarity you can pay with, one that can still grow
  pressCard() {
    const q = ['gold', 'purple', 'blue', 'white'].filter((k) => sacrificial(run, k).length), rarity = q.length ? q[Math.min(q.length - 1, Math.floor(rng.next() * 2))] : null; if (!rarity) return null;
    const c = rollCard(rng, rarity, run.stats, run.stacks, new Set(), allowedCards(), styleBias()); return c.rarity === rarity && !c.card.capStacks ? { id: c.id, rarity } : null;
  },
  groundY: (x, z) => groundAt(arena.world, x, z, 1.6, 30),
  blocked: (x, z) => groundAt(arena.world, x, z, 1.6, 30) > 0.6,   // keep shrines on the floor, off platforms
};
const shrineSync = (s) => { if (coop.isHost) coop.send('shs', { id: s.id, state: s.state, gifts: s.gifts, relic: s.relic }); };
// Interact with a shrine. Per-player effects (HP price, card, relic) happen on the player's own side; world effects on the host.
function useShrine(s, remote = null) {
  const T = SHRINE_TYPES[s.type];
  if (s.type === 'chance') {
    if (remote) { s.gifts += remote.gift ? 1 : 0; if (s.gifts >= SHRINE.chanceGifts) s.state = 'dark'; shrineSync(s); return; }
    const cost = maxHp(run) * SHRINE.chanceCost;
    if (run.hp <= cost + 1) { hud.banner('', 'TOO WEAK TO PRAY', 1.2); return; }
    run.hp -= cost; hud.hurt(cost, maxHp(run));
    const gift = rng.next() < SHRINE.chanceP;
    if (gift) {
      const c = rollCard(rng, rollRarity(rng, { luck: run.stats.luck ?? 0 }), run.stats, run.stacks, new Set(), allowedCards());
      takeCard(c); hud.banner('THE SHRINE ANSWERS', `${c.name.toUpperCase()} · ${fmtVal(c.card, c.value).toUpperCase()}`, 2.6);
      fx.ring(s.x, s.y + 0.4, s.z, 0.8, 0xffc94a, 0.5, 3);
    } else hud.banner('', 'THE SHRINE IS SILENT', 1.2);
    if (coop.isClient) { coop.send('shu', { id: s.id, gift }); return; }
    if (gift && ++s.gifts >= SHRINE.chanceGifts) s.state = 'dark';
    shrineSync(s); return;
  }
  if (s.type === 'press') {
    if (remote) { s.gifts = Math.max(s.gifts, remote.gifts ?? 0); if (s.gifts >= 3) s.state = 'dark'; shrineSync(s); return; }
    const card = CARDS.find((c) => c.id === s.press.id), mine = sacrificial(run, s.press.rarity, s.press.id);
    if (!mine.length) { hud.banner('', `IT WANTS A ${s.press.rarity.toUpperCase()} CARD YOU DO NOT HAVE`, 1.8); return; }
    if ((card.cap != null && (run.stats[card.stat] ?? 0) >= card.cap - 1e-6) || (card.capStacks != null && (run.stacks[card.id] ?? 0) >= card.capStacks)) { hud.banner('', `${card.name.toUpperCase()} CAN GROW NO FURTHER`, 1.8); return; }
    const lost = rng.pick(mine); removeCard(run, lost); s.gifts++; if (s.gifts >= 3) s.state = 'dark';
    fx.blood(s.x, s.y + 1, s.z, 26, 0, 0.8, 0, 5, s.y); fx.im.splash(s.x, s.y + 1.1, s.z, 1.8, 0x9a0a16, 0.45); fx.im.crack(s.x, s.y, s.z, 2.6, 0x7a0612, 2, 1); rig.shake = Math.max(rig.shake, 0.25);
    hud.banner(card.name.toUpperCase(), `THE PRESS TOOK ${lost.name.toUpperCase()}`, 2.4); takeCard({ id: card.id, name: card.name, rarity: s.press.rarity, value: card.v[s.press.rarity], card });
    if (coop.isClient) coop.send('shu', { id: s.id, gifts: s.gifts }); else shrineSync(s); return;
  }
  if (s.type === 'relic') {
    const old = giveRelic(s.relic);
    if (old) s.relic = old; else s.state = 'gone';   // swap: the altar keeps the relic you left
    if (coop.isClient) { coop.send('shu', { id: s.id, relic: old }); return; }
    shrineSync(s); return;
  }
  if (s.type === 'merchant' && !remote) {
    const offer = offerPacts(run, rng); if (!offer.length) { s.state = 'gone'; return; }
    fsm.go(S.LEVELUP); cards.arms = run.loadout; cards.show(offer, run.stacks, 'THE BLOODMOON MASK', (pick) => {
      if (coop.isClient) coop.send('shu', { id: s.id, pact: pick.id }); else leaveMerchant(s, pick.id);
      nextReward();
    }); return;
  }
  if (coop.isClient) { coop.send('shu', { id: s.id }); return; }
  if (s.type === 'merchant') { leaveMerchant(s, remote.pact); return; }
  if (s.type === 'quest') { if (run.quest) { hud.banner('', 'ONE ERRAND AT A TIME', 1.4); return; } s.state = 'gone'; shrineSync(s); named.length = 0; announceQuest(takeQuest(run, s.quest ?? nextQuestId(run, rng), { x: s.x, y: s.y, z: s.z }, questCtx)); questCtx.sync(); return; }
  s.state = 'dark';
  if (s.type === 'combat') {
    const n = 3 + Math.min(5, run.stage), types = ['ghoul', 'juggernaut', 'acolyte'];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, x = s.x + Math.cos(a) * 7, z = s.z + Math.sin(a) * 7;
      const m = mobs.spawn(rng.pick(types), x, z, run, rng, { elite: 1 }); if (!m) continue;
      assignAffix(m, run.stage >= 3 ? 2 : 1, rng); s.pack.push([m, m.gen]); fx.puff(x, 0, z, 1.4, 0xff3048);
    }
    hud.banner(T.name.toUpperCase(), 'SLAY THE CHAMPIONS · A RELIQUARY AWAITS', 2.6);
  } else if (s.type === 'mountain') {
    bell.mountain = (bell.mountain ?? 0) + 1;
    hud.banner(T.name.toUpperCase(), `THE NEXT BELL CALLS A MIGHTIER FOE · REWARDS ×${bell.mountain + 1}`, 3);
    if (coop.isHost) coop.send('fx', ['banner', T.name.toUpperCase(), `THE NEXT BELL CALLS A MIGHTIER FOE · REWARDS ×${bell.mountain + 1}`]);
  }
  fx.blast(s.x, s.y + 1, s.z, 3, T.color);
  shrineSync(s);
}
function tickShrinePacks() {
  for (const s of shrines.list) {
    if (s.type !== 'combat' || !s.pack.length) continue;
    if (s.pack.every(([m, gen]) => !m.active || m.gen !== gen || m.state === 'dead')) { s.pack = []; s.state = 'gone'; spawnChest(s.x + 2, s.z); shrineSync(s); }
  }
}

// ---------- the place itself: its rite, errands of the dead, the Bloodmoon Mask
function openSpot(x, z, lo, hi, a0 = rng.next() * 6.283, avoid = []) {
  const H = arena.world.half - 6, c = (v) => Math.max(-H, Math.min(H, v)); let best = null;
  for (let i = 0; i < 60; i++) {
    const a = a0 + (rng.next() - 0.5) * Math.min(6.2, i * 0.16), d = lo + rng.next() * (hi - lo), p = { x: c(x + Math.sin(a) * d), z: c(z + Math.cos(a) * d) };
    p.y = groundAt(arena.world, p.x, p.z, 1.4, 30); if (p.y > 0.6) continue;
    const q = { ...p }; resolve(arena.world, q, 1.3, 1.8); if (Math.hypot(q.x - p.x, q.z - p.z) > 0.05) continue;
    best = p; if (Math.hypot(p.x - x, p.z - z) > lo * 0.7 && avoid.every((o) => Math.hypot(o.x - p.x, o.z - p.z) > 6)) return p;
  }
  if (best) return best;
  const [bx, bz] = rng.pick(arena.bellSpots); return { x: bx, z: bz, y: groundAt(arena.world, bx, bz, 1.4, 30) };
}
const everyone = () => (coop.active ? coop.targets(player) : [player]);
const shareXp = (k) => { const v = xpToNext(run.level) * k; addXp(run, v); if (coop.isHost) coop.send('xp', v); };
function announceRite(R) { hud.banner(RITES[R.id].name.toUpperCase(), riteText(R), 4); }
const riteCtx = {
  get host() { return !coop.isClient; }, get run() { return run; }, get rng() { return rng; }, get player() { return player; }, get players() { return everyone(); }, hazards, get maxHp() { return maxHp(run); }, foe: 0.55,
  spot: openSpot, floor: (x, z) => groundAt(arena.world, x, z, 0.5, 30), get moving() { return Math.hypot(player.vx, player.vz) > 1.5; },
  slow: (s) => { run.slowT = Math.max(run.slowT ?? 0, s); }, hurt: (d, who) => { if (player.dash.iframes <= 0) hurtPlayer(d, who); },
  drown: (test, k) => hurtHorde(test, k),
  hang(z) {
    let n = 0;
    for (const m of mobs.near(z.x, z.z, z.r)) if (n < 3 && m.active && !m.custom && m.state !== 'dead' && m.state !== 'spawn' && !m.hidden && Math.hypot(m.x - z.x, m.z - z.z) < z.r) {
      n++; fx.line(m.x, m.y + 1.6, m.z, z.x, z.y + 11, z.z, 0xffa050, 0.5); fx.blood(m.x, m.y + 1.6, m.z, 8, 0, 1, 0, 3, z.y); m.burst = true; m.vy = 9; damageMob(combatCtx, m, m.maxHp * (m.elite ? 0.4 : 1.01), { proc: 0, x: m.x, y: m.y + 1.6, z: m.z });
    }
    return n;
  },
  judge(d) { addRing(hazards, player.x, groundAt(arena.world, player.x, player.z, 0.5, player.y + 1), player.z, 3, 0.8, d, { vis: 'lance', color: 0xff2a3c, who: 'the verdict' }); hud.banner('', 'GUILTY', 0.9); },
  raise(z) { fx.blast(z.x, z.y + 1, z.z, 3.5, 0xb050ff); dirCtx.spawn('champion', z.x, z.z, { elite: 1 }); questCtx.raid(z, 5); },   // The Violet Coven: a finished circle lets something in
  sync: () => { if (coop.isHost) coop.send('rite', run.rite); },
  done(R, won) {
    const D = RITES[R.id]; run.rite = null; run.riteIn = rng.range(...RITE.every);
    if (!won) { if (D.lose) hud.banner('', D.lose, 2); return; }
    run.bless = { name: D.bless.name, t: D.bless.t, K: D.bless.K }; run.ritesWon++; vow('rite'); if (D.heal) heal(run, maxHp(run) * D.heal, true);
    if (!coop.isClient) shareXp(0.35);
    fx.ring(player.x, player.y + 0.1, player.z, 1, new THREE.Color(D.color).getHex(), 0.8, 10); hud.banner(D.win, `${D.bless.name.toUpperCase()} · ${blessText(D.bless.K)} · ${D.bless.t} S`, 3);
  },
};
const blessText = (K) => Object.entries(K).map(([k, v]) => ({ dmg: `+${Math.round((v - 1) * 100)}% DAMAGE`, cd: `SKILLS ×${v} FASTER`, chest: `RELIQUARIES ×${v}`, xp: `+${Math.round((v - 1) * 100)}% EXPERIENCE`, hurt: `-${Math.round((1 - v) * 100)}% DAMAGE TAKEN`, leech: 'KILLS HEAL YOU' })[k]).join(' · ');
const named = [];   // the marked champions of 'Three Names': [mob, gen]
function announceQuest(Q) { hud.banner(QUESTS[Q.id].name.toUpperCase(), `${QUESTS[Q.id].steps[0].text} · ${{ chest: 'A RELIQUARY', card: 'A TRIBUTE CARD', relic: 'A RELIC' }[QUESTS[Q.id].give]} FOR YOUR TROUBLE`, 3.6); }
const questCtx = {
  get run() { return run; }, get rng() { return rng; }, get player() { return player; }, get players() { return everyone(); }, spot: openSpot,
  named(i, p) {
    if (!named[i]) { const m = mobs.spawn(['ghoul', 'juggernaut', 'champion'][i % 3], p.x, p.z, run, rng, { elite: 1, hpMul: 5, dmgMul: 1.5, scale: 1.25 }); if (!m) return p; assignAffix(m, run.stage >= 3 ? 2 : 1, rng); named[i] = [m, m.gen]; }
    const [m, gen] = named[i]; return m.active && m.gen === gen && m.state !== 'dead' ? m : null;
  },
  raid(p, n) { for (let i = 0; i < n && mobs.alive < dirCtx.maxAlive; i++) { const a = (i / n) * 6.283 + rng.next(), r = p.r + 5 + rng.next() * 3; dirCtx.spawn(rng.pick(['ghoul', 'ghoul', 'imp']), p.x + Math.sin(a) * r, p.z + Math.cos(a) * r, {}); } },
  mark(p) { fx.ring(p.x, p.y + 0.2, p.z, 0.8, 0x8fc8ff, 0.5, 5); hud.hitmarker(false); },
  step(Q) { hud.banner('', QUESTS[Q.id].steps[Q.step].text, 2.2); },
  sync: () => { if (coop.isHost) coop.send('quest', run.quest); },
  done(won) { const Q = run.quest, p = Q.pts.at(-1) ?? { x: player.x + 2, z: player.z }, e = { won, id: Q.id }; if (coop.isHost) coop.send('questEnd', e);
    if (won) { const give = QUESTS[Q.id].give; if (give === 'chest') spawnChest(p.x, p.z); if (give === 'relic') { const s = spawnShrine(shrines, 'relic', shrineCtx, p); if (coop.isHost) coop.send('sh+', s); } shareXp(0.5); }
    endQuest(won, e); },
};
function endQuest(won, { id }) {
  const D = QUESTS[id]; run.quest = null; named.length = 0; run.lastQuest = id; run.questIn = QUEST.every;
  if (!won) { hud.banner('THE DEAD TURN AWAY', D.name.toUpperCase(), 2.2); return; }
  run.questsDone++; vow('quest'); hud.banner('THE DEAD ARE GRATEFUL', D.give === 'card' ? 'CHOOSE THEIR GIFT' : D.give === 'chest' ? 'A RELIQUARY RISES' : 'A RELIC IS LAID BARE', 2.6);
  if (D.give === 'card') { rewards.push(() => bossCard('GIFT OF THE DEAD')); rewardAt = simTime + 1.4; }
}
function gainPact(id) {
  if (!strikePact(run, id)) return; run.hp = Math.min(run.hp, maxHp(run));
  hud.banner(PACTS[id].name.toUpperCase(), 'THE BARGAIN IS STRUCK · IT HOLDS UNTIL YOU FALL', 3.6); fx.ring(player.x, player.y + 0.1, player.z, 1, 0xd0142a, 0.9, 12);
}
function leaveMerchant(s, id) { s.state = 'gone'; fx.puff(s.x, s.y, s.z, 2.4, 0x5a0a14); fx.blast(s.x, s.y + 1, s.z, 2.5, 0xd0142a); shrineSync(s); if (id && PACTS[id]) { gainPact(id); if (coop.isHost) coop.send('pact', id); } }
function tickPlace(dt) {
  if (run.rite && tickRite(run.rite, dt, riteCtx)) saveT = Math.min(saveT, 1);
  if (coop.isClient) { if (run.quest) run.quest.t = Math.max(0, run.quest.t - dt); return; }
  const quiet = !bell.boss && bell.phase !== 'tolling';
  for (const s of shrines.list) if (s.type === 'merchant' && s.state === 'idle' && !(choosing() || coop.remote.picking) && (s.left -= dt) <= 0) { leaveMerchant(s); hud.banner('', 'THE MASK IS GONE', 1.8); }
  if (!quiet) return;
  if (run.quest && !run.wager) tickQuest(run, dt, questCtx);
  if (portal || run.wager) return;
  if (!run.rite && (run.riteIn -= dt * omenK(run, 'events')) <= 0) {
    if (run.omen || run.t < 25) run.riteIn = 5;
    else { run.rite = startRite(LOCATIONS[locIndex].id, riteCtx); announceRite(run.rite); if (coop.isHost) coop.send('rite', run.rite); }
  }
  if (!run.quest && !shrines.list.some((s) => s.type === 'quest' && s.state === 'idle') && (run.questIn -= dt) <= 0) {
    const s = spawnShrine(shrines, 'quest', shrineCtx, openSpot(player.x, player.z, 12, 24)); s.quest = nextQuestId(run, rng); if (coop.isHost) coop.send('sh+', s); if (banQuiet()) hud.banner('', 'A GRAVE STIRS NEARBY', 2);
  }
  if ((run.merchIn -= dt) <= 0) {
    run.merchIn = MERCHANT.every;
    if (run.merchHere < MERCHANT.perPlace && !run.rite && rng.next() < MERCHANT.chance && offerPacts(run, { next: () => 0 }).length) {
      run.merchHere++; const s = spawnShrine(shrines, 'merchant', shrineCtx, openSpot(player.x, player.z, 7, 13)); s.left = MERCHANT.stay; if (coop.isHost) coop.send('sh+', s);
      fx.puff(s.x, s.y, s.z, 2.6, 0x5a0a14); fx.blast(s.x, s.y + 1, s.z, 3, 0xd0142a); hud.banner('THE BLOODMOON MASK', 'IT OFFERS THREE BARGAINS AND WILL NOT WAIT', 3.2);
    }
  }
}
const banQuiet = () => !run.rite && !run.omen;
/** Circles the place draws on the floor this frame. */
function placeZones() {
  const out = [], R = run.rite, Q = run.quest;
  if (R) {
    const D = RITES[R.id], c = new THREE.Color(D.color).getHex(), age = D.t - R.t;
    if (R.id === 'ossuary') out.push({ type: DECAL.pool, x: 0, y: 0.05 + 0.35 * Math.min(1, age / 3, R.t / 2), z: 0, r: 116, k: Math.min(1, age / 3, R.t / 2), color: 0x1c8a68, alpha: 0.95 });
    for (const z of R.zones) {
      if (R.id === 'hangedwood') { out.push({ type: DECAL.goal, ...z, k: 1 - Math.min(1, (z.cd ?? 0) / 1.1), color: z.cd > 0 ? 0x604028 : c, pillar: 0.05 }); continue; }
      if (R.id === 'monastery') { if (z.k < 1) out.push({ type: DECAL.goal, ...z, color: c, pillar: 0.4, alpha: 0.6 }); else out.push({ type: DECAL.safe, ...z, color: c, alpha: 0.35 }); continue; }
      if (R.id === 'coven') { if (!z.done && z.k < 1) out.push({ type: DECAL.goal, ...z, k: drawn(R, z), color: age < z.at ? 0x5a3a80 : c, pillar: age < z.at ? 0.08 : 0.4, alpha: 0.6 }); continue; }
      out.push({ type: DECAL.safe, ...z, y: z.y + (R.id === 'ossuary' ? 0.45 : 0), color: R.id === 'cloister' ? 0xff9a48 : c, pillar: 0.3, alpha: 0.4 });
      if (R.id === 'cloister' && Math.random() < 0.35) fx.emit(z.x + (Math.random() - 0.5) * 1.6, z.y + 0.3, z.z + (Math.random() - 0.5) * 1.6, 0, 3 + Math.random() * 2, 0, 0.5, Math.random() < 0.5 ? 0xff8a30 : 0xffc060, 0.7, { drag: 0.6, a: 0.8 });
    }
  }
  if (Q && !bell.boss) for (const p of openPts(Q)) out.push({ type: DECAL.goal, x: p.x, y: p.y, z: p.z, r: p.r, k: p.k, color: 0x8fc8ff, pillar: QUESTS[Q.id].steps[Q.step].kind === 'slay' ? 0 : 0.35 });
  return out;
}
/** Way-signs on screen: [x, y, z, sign, colour]. */
function placeSigns() {
  const out = [], R = run.rite, Q = run.quest;
  for (const s of shrines.list) if (s.state === 'idle' && (s.type === 'merchant' || (s.type === 'quest' && !Q))) out.push([s.x, s.y + 3.2, s.z, s.type === 'merchant' ? '⛧' : '✝', s.type === 'merchant' ? '#ff4a5a' : '#8fc8ff']);
  if (R && ['monastery', 'ossuary', 'cloister', 'coven'].includes(R.id)) for (const z of R.zones) if (z.k < 1 && !z.done) out.push([z.x, z.y + 2.4, z.z, R.id === 'monastery' ? '♱' : '◈', RITES[R.id].color]);
  if (Q && !bell.boss) for (const p of openPts(Q)) out.push([p.x, p.y + 2.6, p.z, QUESTS[Q.id].steps[Q.step].kind === 'slay' ? '☠' : '◆', '#8fc8ff']);
  return out;
}

// ---------- the Grinning Mask: a borrowed gun, a mad horde, a count to fill (progression/wager.js)
function beginWager(id) {
  const W = startWager(run, rng, id), w = WEAPONS[W.id]; combat.railT = 0; vm.equip(W.id); run.met = (run.met ?? 0) + 1; wagerUi.come(scenesOn(), `${W.need} BODIES IN ${W.t} SECONDS`, `It lends you ${w.name}. ${W.off.length ? `${W.off.length} of your cards fall silent. ` : ''}${W.fresh ? 'Live, and it is yours' : 'Live, and be paid'}`, coop.active ? '' : skipHint()); rig.shake = Math.max(rig.shake, 0.6);
  if (coop.isHost) coop.send('wager', 1);
}
function settleWager(won) {
  const { W, kept } = endWager(run, won), name = WEAPONS[W.id].name.toUpperCase(); combat.railT = 0; vm.equip(run.loadout[run.slot]);
  if (run.hp <= 0 || coop.localDead) return;
  if (scenesOn()) wagerUi.leave(won, won ? (kept ? `${name} is yours` : 'A reliquary rises') : `${W.n} of ${W.need}. It takes ${name} back`, coop.active ? '' : skipHint());
  else hud.banner(won ? 'THE MASK LAUGHS' : 'THE MASK IS BORED', won ? (kept ? `${name} IS YOURS` : 'A RELIQUARY RISES') : `${W.n} OF ${W.need} · IT TAKES ${name} BACK`, 3.2);
  if (won) { fx.im.wall(player.x, player.y, player.z, 0.6, 7, 2.2, 0xd0142a, 0.8, 0.4); player.dash.iframes = Math.max(player.dash.iframes, 1); if (!kept && !coop.isClient) spawnChest(player.x + 2.5, player.z); }
}
function tickMask(dt, dead) {
  tickPace(run, dt);
  const W = run.wager;
  if (!W) { if (!coop.isClient && !dead && wagerDue(run, dt, rng, omenCtx.ok() && !bound(run) && !run.omen && !run.quest && bell.phase !== 'tolling')) beginWager(); return; }
  const r = dead ? false : tickWager(run, dt); if (r !== null) { settleWager(r); return; }
  if (coop.isClient || (W.beat -= dt) > 0) return;
  W.beat = WAGER.beat; const room = Math.floor(dirCtx.maxAlive * 0.9);
  for (const w of wagerWave(run, rng)) { if (mobs.alive >= room) { W.debt = Math.min(12, (W.debt ?? 0) + 1); continue; } const p = findSpawnPoint(rng, arena.world, player, player.yaw, arena.world.half); if (p) dirCtx.spawn(w.type, p.x, p.z, w); }
}

// ---------- omens (host / solo rolls them, a co-op client mirrors the banner and the effect table)
function announceOmen(id) { const O = OMENS[id]; hud.banner(O.name.toUpperCase(), O.text, 3.4); }
const omenCtx = {
  get rng() { return rng; },
  ok: () => !bell.boss && bell.phase !== 'tolling' && !portal && run.t > 60 && !run.rite && !run.wager,
  start(id) {
    announceOmen(id); if (coop.isHost) coop.send('omen', { id, t: OMENS[id].t });
    kinType = OMENS[id].kin ? rng.pick(OMENS[id].kin.slice(0, 2 + Math.min(4, run.stage))) : null; if (kinType) hud.banner('NIGHT OF KIN', `ONLY THE ${(MOBS[kinType]?.name ?? kinType).toUpperCase()} WALKS`, 3.4);
    const marks = [], hunt = OMENS[id].hunt; if (!hunt) return marks;
    for (let i = 0, n = hunt === 'pack' ? 4 + Math.min(3, run.stage) : 1; i < n; i++) {
      const p = findSpawnPoint(rng, arena.world, player, player.yaw, arena.world.half); if (!p) continue;
      const m = mobs.spawn(hunt === 'duel' ? 'juggernaut' : hunt === 'pack' ? rng.pick(['ghoul', 'juggernaut', 'ghoul']) : 'ghoul', p.x, p.z, run, rng, hunt === 'duel' ? { elite: 2, hpMul: 14, dmgMul: 2, scale: 1.35 } : hunt === 'pack' ? { elite: 1, hpMul: 3 } : { hpMul: 9 }); if (!m) continue;
      if (hunt === 'duel') { assignAffix(m, 2, rng); m.speed *= 1.3; }
      else if (hunt === 'pack') assignAffix(m, run.stage >= 3 ? 2 : 1, rng);
      else { m.flee = m.thief = true; m.speed *= 1.25; m.eliteColor = 0xffc94a; m.scale *= 1.15; }
      fx.puff(p.x, m.y, p.z, 1.4, hunt === 'pack' ? 0xff7a2a : 0xffc94a); marks.push([m, m.gen, { x: p.x, z: p.z }]);
    }
    return marks;
  },
  strike(id) {
    const at = (lo, hi) => { const a = rng.next() * 6.283, d = lo + rng.next() * (hi - lo), H = arena.world.half - 2, c = (v) => Math.max(-H, Math.min(H, v)), x = c(player.x + Math.sin(a) * d), z = c(player.z + Math.cos(a) * d); return [x, groundAt(arena.world, x, z, 0.5, 30), z]; };
    const dmg = 15 * mobDmgMul(run.mobLevel);
    if (id === 'stars') { const [x, y, z] = at(0, 17); addRing(hazards, x, y, z, 3.4, 1.4, dmg, { vis: 'lance', color: 0xcfe0ff, foe: 0.8, who: 'a falling star' }); return; }
    if (id === 'answer') { const [x, y, z] = at(9, 18); addRing(hazards, x, y, z, 3, 1.2, dmg, { vis: 'bell', color: 0xffb03a, who: 'the answering bells', onBoom: () => addShock(hazards, x, y, z, 26, 8, dmg, { color: 0xffb03a, foe: 0.45, who: 'the answering bells' }) }); return; }
    if (id === 'unburied') { for (let i = 0; i < 5 && mobs.alive < GFX.maxMobs; i++) { const [x, , z] = at(7, 13); dirCtx.spawn(rng.next() < 0.7 ? 'ghoul' : 'imp', x, z, { hpMul: 0.6, costMul: 0.6 }); } return; }
    // Tempest: a bolt every 0.3 s on someone near a hunter
    const near = mobs.near(player.x, player.z, 26).filter((m) => m.active && m.state !== 'dead' && m.state !== 'spawn' && !m.hidden && !m.boss && !m.custom); if (!near.length) return;
    const m = rng.pick(near), x = m.x, y = m.y, z = m.z; combatFx.bolt(x + 2, y + 16, z, x, y, z, 0x9fd8ff); fx.blast(x, y + 0.5, z, 2.4, 0x9fd8ff);
    damageMob(combatCtx, m, 30 * playerDmgMul(run.level) * 5, { proc: 0, x, y: y + 1, z });
  },
  end(id, won, marks) {
    if (coop.isHost) coop.send('omen', { id: null });
    const m = marks[0]?.[0], hunt = OMENS[id].hunt;
    if (won) { spawnChest(lastMark.x, lastMark.z); if (hunt === 'duel') spawnChest(lastMark.x + 2.5, lastMark.z); hud.banner(id === 'duel' ? 'THE DUEL IS YOURS' : id === 'hunt' ? 'THE HUNT IS OVER' : 'THE COLLECTION IS YOURS', 'A RELIQUARY RISES', 2.6); }
    else if (hunt === 'thief' && m?.active && m.gen === marks[0][1] && m.state !== 'dead') { fx.puff(m.x, m.y, m.z, 1.6, 0xffc94a); mobs.release(m); hud.banner('', 'THE TOLLKEEPER IS GONE', 1.8); }
  },
};
const lastMark = { x: 0, z: 0 };   // where the last hunted body stood: that is where the reliquary rises
function tickOmenWorld(dt) {
  if (coop.isClient) { if (run.omen && (run.omen.t -= dt) <= 0) setOmen(run, null); return; }
  for (const [m, gen] of omens.marks) if (m.active && m.gen === gen) {
    lastMark.x = m.x; lastMark.z = m.z;
    if (m.thief && Math.random() < dt * 40) fx.emit(m.x, m.y + 0.6 + Math.random(), m.z, 0, 1.2, 0, 0.16, 0xffd77a, 0.8, { g: -3, a: 0.95 });   // spills gold
    else if (!m.thief && Math.random() < dt * 8) fx.emit(m.x, m.y + m.height + 0.4, m.z, 0, 1, 0, 0.2, 0xff7a2a, 0.6, { a: 0.8 });
  }
  tickOmens(omens, dt, run, omenCtx);
}

// ---------- the Bell and bosses
const bossCtx = {
  get run() { return run; }, get rng() { return rng; }, get player() { return coop.isHost ? coop.bossTarget(player, simTime) : player; }, world: arena.world, mobs, hazards, get half() { return arena.world.half; },
  spawnMob: (type, x, z, opts = {}) => dirCtx.spawn(type, x, z, opts), fx, setDark: (k) => { darkNow = k; lighting.setDark(k); },
  get hpMul() { return coop.isHost ? COOP_BOSS_HP : 1; },
  get eclipse() { return run.stats.cursed_eclipse ?? 0; },
  others: (b) => bossesOf(bell).filter((o) => o !== b && !o.m.hidden && o.m.state !== 'dead'),
  waits(b) { const L = bossesOf(bell); if (L.length < 3) return false; const P = this.player, d = (o) => Math.hypot(o.m.x - P.x, o.m.z - P.z) - (o.press ? 3 : 0); b.press = L.filter((o) => o !== b && o.cfg.keep[1] < 9 && d(o) < d(b)).length < 2; return !b.press; },
  busy: (b) => { const L = bossesOf(bell); return L.length > 3 && L.filter((o) => o !== b && o.move).length >= 3; },
  crowded: (b) => bossesOf(bell).some((o) => o !== b && o.move && HEAVY.has(o.move)),
};
// Rule of the LAST location in the list, whatever it is: its Bells call BELL.pack bosses at once (2, 4, 6, 8); the last one opens the way on.
const lastPlace = () => locIndex === LOCATIONS.length - 1;
const bellCtx = {
  get rng() { return rng; }, get run() { return run; }, get player() { return player; },
  groundY: (x, z) => groundAt(arena.world, x, z, 1.5, 30), get grandAt() { return lastPlace() ? BELL.pack.length : PORTAL.grandAt; },
  packAt: (here) => (lastPlace() ? BELL.pack[Math.min(here, BELL.pack.length - 1)] : 1),
  onDown: (x, left) => { for (const p of x.parts) if (p.active && p.state !== 'dead') mobs.kill(p); run.bossKills = (run.bossKills ?? 0) + 1; fx.blast(x.m.x, x.m.y + 2, x.m.z, 6, 0xffd77a); fx.ring(x.m.x, x.m.y + 0.1, x.m.z, 1, 0xff3048, 0.7, 12); hud.banner(`${x.def.name.toUpperCase()} FALLS`, `${left} REMAIN${left === 1 ? 'S' : ''}`, 2.4); },
  get spots() { return arena.bellSpots; },
  get eclipse() { return run.stats.cursed_eclipse ?? 0; },
  spawnBoss: (i, x, z, grand, k = 0, n = 1) => {
    const H = arena.world.half - 6; x = Math.max(-H, Math.min(H, x)); z = Math.max(-H, Math.min(H, z));
    const b = spawnBoss(bossCtx, i, x, z);
    if (grand) { b.grand = true; if (n === 1) b.m.maxHp *= PORTAL.grandHp; }
    b.m.hp = b.m.maxHp = (bell.trial ? b.m.maxHp : k ? run.bossPeak : bossHpAfter(run, b.m.maxHp)) * (BELL.packHp[n] ?? 0.4);
    b.pace = 1 + 0.4 * (n - 1); b.cd += k * 1.1; b.k = k; b.n = n;
    if (bell.mountain) { b.mountain = bell.mountain; b.m.maxHp *= 1 + bell.mountain; b.m.hp = b.m.maxHp; if (k === n - 1) bell.mountain = 0; }   // the shrine's extra is this fight only
    if (b.def.loop > 0 || grand) assignAffix(b.m, Math.max(grand ? 2 : 0, Math.min(2, b.def.loop)), rng);
    bossArrives(b);
    if (coop.isHost) { coop.flushSpawns(); coop.send('boss', { index: i, m: b.m.i, parts: b.parts.map((p) => p.i), mountain: b.mountain ?? 0, grand: !!b.grand, dr: bell.armour ?? 0, k, n }); }
    return b;
  },
  onToll: () => vow('ring', { armour: bell.armour ?? 0 }),
  onClear: (boss) => { bossFallen(boss); if (coop.isHost) { coop.send('clear', 1); coop.sendBell(); } },
};
const BODY_R = { matriarch: 3.1, penitent: 2.6, bellwarden: 1.5, unlit: 1.4, verdigris: 1.3, ...NEW_BODY };   // visual body radius, for the shove
function bossArrives(b) {
  if (!b.k) swearFeud(run);
  const { x, z } = b.m; if (!b.k) { run.rite = null; if (coop.isHost) coop.send('rite', null); }
  fx.blast(x, b.m.y, z, 6, 0xffd77a); fx.puff(x, b.m.y, z, b.cfg.height, 0x2a1030);
  // arrival cinematic: letterbox, rumble, and the small fry near the Bell drop dead (host decides; clients get it in snapshots)
  hud.cinema(2.8); rig.shake = 1;
  later.push({ t: 0.5, fn: () => { rig.shake = Math.max(rig.shake, 0.7); fx.ring(x, b.m.y + 0.1, z, 1, 0x8e0e1c, 0.9, 22); } });
  const sworn = new Set([...omens.marks, ...shrines.list.flatMap((s) => s.pack ?? [])].map(([m]) => m));   // marks and shrine guards stay: their death pays
  if (!coop.active || coop.isHost) for (const m of mobs.list) {
    if (!m.active || m.state === 'dead' || m.boss || m.custom || m.thief || sworn.has(m)) continue;
    const d = Math.hypot(m.x - x, m.z - z); if (d > 18 && (b.k || (!NO_MAGES.has(m.type) && rng.next() < BELL.fightMobs))) continue;   // the Bell takes the mages and three in four of the rest
    const gen = m.gen; m.burst = true; later.push({ t: 0.15 + d * 0.03, fn: () => { if (m.active && m.gen === gen && m.state !== 'dead') { m.vy = 5 + Math.random() * 3; mobs.kill(m); } } });
  }
  if (b.k) return;
  if (scenesOn()) bossFace.show(Array.from({ length: Math.max(1, b.n ?? 1) }, (_, k) => bossForIndex(bell.bossIndex + k).id).map((id, k) => (k ? id : b.def.id)), b.n > 1 ? PACK_NAMES[b.n] ?? 'The Host' : b.def.name, coop.active ? '' : skipHint());
  later.push({ t: 0.02, fn: () => bossBanner(b) });
}
function bossBanner(b) {
  if (b.n > 1) { hud.banner((PACK_NAMES[b.n] ?? 'THE HOST').toUpperCase(), b.grand ? `${b.n} ANSWER THE BELL · BURY THEM ALL TO OPEN THE WAY` : `${b.n} ANSWER THE BELL`, 3.8); return; }
  if (b.grand) { hud.banner(`GRAND ${b.def.name.toUpperCase()}`, 'SLAY IT TO OPEN THE WAY ONWARD', 3.6); return; }
  hud.banner(b.def.name.toUpperCase(), b.def.loop ? `RETURNED · ${['', 'II', 'III', 'IV', 'V'][Math.min(4, b.def.loop)] || b.def.loop + 1}` : 'THE BELL HAS SUMMONED', 3.2);
}
// Half its health gone: the second phase. Called on both sides of a co-op game by the aura, which watches boss.phase.
function bossTurns(b) {
  rig.shake = Math.max(rig.shake, 0.8); player.fovKick = Math.max(player.fovKick, 5);
  if (!(b.n > 1)) { hud.cinema(1.8); hud.banner('SECOND PHASE', `${b.def.name.toUpperCase()} DRINKS ITS OWN BLOOD · GET AWAY FROM IT`, 2.6); }
  later.push({ t: PHASE2.turn, fn: () => { if (b.m.active && b.m.state !== 'dead') rig.shake = 1; } });
}
// Boss down (host via the Bell, client via the host's 'clear'): stage up, death show, rewards, fallen partners rise.
function bossFallen(boss) {
  endOath(run);
  run.stage++; run.bossKills = (run.bossKills ?? 0) + 1; run.rerolls++;
  if (run.vow?.done) newVow(run, rng);
  resetHazards(hazards); lighting.setDark(0); darkNow = 0; bell.toll = 3;
  // death: staggered bursts up the body, a column of embers, then a gold shockwave
  const m = boss.m, H = m.height;
  for (let k = 0; k < 6; k++) later.push({ t: k * 0.16, fn: () => { fx.blast(m.x + (Math.random() - 0.5) * m.radius * 2, m.y + H * (0.2 + k * 0.13), m.z + (Math.random() - 0.5) * m.radius * 2, 2 + k * 0.4, k % 2 ? 0xffd77a : 0xff3048); } });
  later.push({ t: 1.0, fn: () => { fx.ring(m.x, m.y + 0.1, m.z, 1, 0xffd77a, 0.9, 24); player.fovKick = 8;
    for (let i = 0; i < 60; i++) { const a = Math.random() * 6.283, r = Math.random() * m.radius; fx.emit(m.x + Math.cos(a) * r, m.y + Math.random() * H, m.z + Math.sin(a) * r, (Math.random() - 0.5) * 3, 4 + Math.random() * 7, (Math.random() - 0.5) * 3, 0.35, i % 3 ? 0xffc860 : 0xffffff, 1.4, { drag: 0.8, a: 0.9 }); } } });
  const paid = earnCoins(run, wallet, locIndex); walletDirty = true;
  const grown = temper(run);   // the weapon that did it climbs a tier
  hud.banner('ABSOLVED', `${boss.def.name.toUpperCase()} HAS FALLEN${grown ? ` · ${WEAPONS[grown].name.toUpperCase()} DRANK DEEP AND GREW +${run.temper[grown]}` : run.stage <= WAKE.full ? ' · YOUR WEAPONS WAKE' : ` · STAGE ${run.stage + 1}`}${paid ? ` · ◉ +${paid}` : ''}`, 3.8);
  for (let k = 0, extra = (boss.mountain ?? 0) + ({ 2: 1, 4: 1, 6: 2, 8: 3 }[boss.n] ?? 0); k <= extra; k++) rewards.push(() => doSpin(true, nextReward), () => bossCard());
  rewardAt = simTime + 2.4;   // let the death + banner play first
  if (boss.grand && lastPlace()) later.push({ t: 5.8, fn: () => hud.banner('THE LAST BELL IS SILENT', 'THE MASK APPLAUDS · AND SETS THE TABLE AGAIN', 5) });
  if (boss.grand) later.push({ t: 1.6, fn: () => openPortal(m.x, m.z) });
  if (coop.localDead) revive();
}
// ---------- locations: the Grand boss (2nd Bell of each location) opens a portal; entering it moves the whole run on
const locCount = () => LOCATIONS.length;
const locName = (i) => LOCATIONS[i % locCount()].name;
const nextLoc = () => (locIndex + 1) % locCount();
function openPortal(x, z) {
  const H = arena.world.half - 6; x = Math.max(-H, Math.min(H, x)); z = Math.max(-H, Math.min(H, z));
  portal = { x, z, y: groundAt(arena.world, x, z, 1.5, 30), t: 0 };
  if (Math.abs(portal.y - groundAt(arena.world, x, z, 1.5, player.y + 2)) > 1.5) { const o = openSpot(player.x, player.z, 5, 16); if (o) Object.assign(portal, { x: x = o.x, z: z = o.z, y: o.y }); }   // it fell over a roof: the way opens next to you
  portalRender.setColor(LOCATIONS[nextLoc()].portal);
  fx.ring(x, portal.y + 0.2, z, 1, 0xb46cff, 0.9, 18); fx.blast(x, portal.y + 2, z, 4, 0xb46cff);
  hud.banner('THE WAY OPENS', `A PORTAL TO ${locName(nextLoc()).toUpperCase()} · ENTER WHEN READY`, 4);
}
function enterPortal() {
  if (!portal || coop.isClient) return;
  if (choosing()) return;
  if (coop.active && coop.remote.picking) { hud.banner('', 'YOUR PARTNER IS CHOOSING', 1.4); return; }
  const i = nextLoc(), seed = (rng.next() * 0xffffffff) >>> 0;
  if (coop.isHost) coop.send('loc', { i, seed });
  switchLocation(i, seed);
}
// Surface Detail: Plain. Relief, gloss and occlusion maps go; the shader gets several texture reads cheaper and the memory comes back.
function plainSurfaces(root) {
  root.traverse((o) => { for (const m of [].concat(o.material ?? [])) if (m.isMeshStandardMaterial) for (const k of ['normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'bumpMap']) if (m[k]) { if (k === 'metalnessMap') m.metalness = Math.min(m.metalness, 0.2); if (k === 'roughnessMap') m.roughness = Math.max(m.roughness, 0.85); m[k] = null; m.needsUpdate = true; } });
}
// Rebuild the arena in place: the shared world object is mutated so every ctx holding arena.world stays valid.
function loadLocation(i, seed) {
  arena.dispose?.(); lighting.dispose?.();
  const L = buildLocation(scene, i, seed);
  const world = arena.world; Object.assign(world, L.world); L.world = world;   // keep the shared object every ctx holds
  if (!GFX.surface) plainSurfaces(L.group); capTextures(L.group, GFX.texMax);
  farCull = makeFarCull(L.group);
  arena = L; locIndex = i; locSeed = seed; bossRender.setPlace(LOCATIONS[i].id);
  lighting = buildLighting(scene, L.torchSpots, L.candleSpots, L.lightingPalette);
  split.lamps();
  locExposure = L.lightingPalette?.exposure ?? 1; applyBrightness(); riteProps.warm(LOCATIONS[i].id);
}
// The world waits behind a black screen until the new place is on the GPU
let holding = 0;
async function holdWorld() {
  const fade = document.createElement('div'); holding++;
  fade.style.cssText = 'position:fixed;inset:0;background:#000;z-index:50;pointer-events:none;opacity:1;transition:opacity 1.2s ease'; document.body.appendChild(fade); repaint();
  try { await Promise.race([warm(renderer, [[scene, camera], [vm.scene, vm.camera]], { visibleOnly: GFX.gunTex < 2048, limit: 5000 }), new Promise((res) => { setTimeout(res, 9000); })]); } catch (e) { console.warn('warm-up', e); }   // whatever the driver does, the dark lifts
  holding--; fade.style.opacity = '0'; setTimeout(() => fade.remove(), 1300);
}
function switchLocation(i, seed) {
  loadLocation(i, seed); holdWorld();
  run.loc = i; run.rite = run.quest = null; named.length = 0; run.riteIn = RITE.first; run.questIn = Math.max(run.questIn, 40); run.merchIn = MERCHANT.first; run.merchHere = 0; run.locsVisited = (run.locsVisited ?? 0) + 1; portal = null;
  mobs.reset(); orbs.reset(); reliq.reset(); shrines = makeShrines(); shrineRender.reset(); resetHazards(hazards); later = [];
  setOmen(run, null); omens.marks = []; omens.next = Math.max(omens.next, 45); combatFx.weaponFxReset(); newVow(run, rng);
  relicSt.zones.length = 0; relicSt.stars.length = 0; bossRender.reset(); lighting.setDark(0); darkNow = 0;
  const bi = bell.bossIndex; bell = makeBell(); bell.bossIndex = bi;
  if (skills.fly || skills.drop) { letGo(skills, skillCtx, true); skills.drop = null; player.air = null; }
  const sp = arena.spawnPoint; player.x = sp.x + (coop.isClient ? 2.5 : 0); player.z = sp.z; player.y = sp.y ?? 0; player.vy = 0; player.dash.iframes = 2;
  if (coop.isHost) coop.sendBell();
  if (arrive(i)) return;
  hud.banner(locName(i).toUpperCase(), `${(LOCATIONS[i].subtitle ?? '').toUpperCase()} · STAGE ${run.stage + 1}`, 6);
  hud.story(LOCATIONS[i].story, 9);
}
function revive(k = 0.5, text = 'THE BELL CALLS YOU BACK') {
  if (k !== 0.5 && myCorpse) Object.assign(player, { x: myCorpse.x, y: myCorpse.y, z: myCorpse.z, vy: 0 });   // you get up where you fell
  coop.localDead = false; myCorpse = null; run.hp = Math.max(1, maxHp(run) * k); player.dash.iframes = 2.5;
  coop.send('dead', false); hud.banner('RISEN', text, 2.5);
}
// Blood for blood: hold F over a fallen partner. The giver pays 80% of their max HP, the partner rises with 20%.
let myCorpse = null, raiseT = 0, raiseFx = 0;
const corpseNear = () => { const c = coop.active && !coop.localDead && coop.remote.present && !coop.remote.alive ? coop.corpse : null; return c && Math.hypot(c.x - player.x, c.z - player.z) < RAISE.reach && Math.abs(c.y - player.y) < 2.5 ? c : null; };
function tickRaise(c, held, dt) {
  if (!c || !held || run.hp <= maxHp(run) * RAISE.cost) { raiseT = 0; return; }
  raiseT += dt;
  if ((raiseFx -= dt) <= 0) { raiseFx = 0.09; const k = raiseT / RAISE.hold; fx.blood(player.x, player.y + 1.1, player.z, 5, (c.x - player.x) * 1.4, 0.6, (c.z - player.z) * 1.4, 2 + 2 * k, c.y); fx.im.crack(c.x, c.y, c.z, 0.8 + 1.4 * k, 0x9a0a16, 0.5, 1); }
  if (raiseT < RAISE.hold) return;
  raiseT = 0; const cost = maxHp(run) * RAISE.cost; run.hp -= cost; hud.hurt(cost, maxHp(run)); player.dash.iframes = Math.max(player.dash.iframes, 1.5); coop.corpse = null;
  coop.send('raise', 1); raiseShow(c); hud.banner('BLOOD FOR BLOOD', 'YOUR PARTNER RISES', 2.5);
}
function raiseShow(c) { fx.im.wall(c.x, c.y, c.z, 0.4, 5, 2.6, 0xb00a1c, 0.8, 0.6); fx.im.crack(c.x, c.y, c.z, 3, 0x9a0a16, 2.4, 1); fx.blood(c.x, c.y + 0.5, c.z, 30, 0, 3, 0, 5, c.y); rig.shake = Math.max(rig.shake, 0.3); }
function localDie() {
  myCorpse = { x: player.x, y: groundAt(arena.world, player.x, player.z, 0.5, player.y + 1), z: player.z };
  coop.localDead = true; run.hp = 0; calm(run); coop.send('dead', myCorpse);
  hud.banner('YOU HAVE FALLEN', 'YOUR PARTNER CAN RAISE YOU WITH THEIR OWN BLOOD', 4);
  if (coop.isHost) checkWipe();
}
function checkWipe() {
  if (!coop.isHost || !coop.localDead) return;
  if (!coop.remote.present || !coop.remote.alive) { coop.send('over', 1); fsm.go(S.GAMEOVER); }
}
const applyScale = () => { loop.worldScale = Math.min(localScale, coop.active ? coop.remoteScale : 1) * hitstopK; };
// Trials: summon a given boss (index) or the next one (null) right in front of the player, via the real Bell flow.
function summonBoss(index) {
  if (coop.isClient) { hud.banner('HOST ONLY', 'ONLY THE HOST CAN SUMMON', 2); return; }
  for (const old of bossesOf(bell)) { for (const e of [old.m, ...old.parts]) if (e.active && e.state !== 'dead') mobs.kill(e); }
  resetHazards(hazards); lighting.setDark(0);
  const keep = bell.bossIndex, here = bell.here; bell = makeBell(); bell.bossIndex = index ?? keep; bell.here = here;
  bell.x = player.x - Math.sin(player.yaw) * 14; bell.z = player.z - Math.cos(player.yaw) * 14;
  const H = arena.world.half - 6; bell.x = Math.max(-H, Math.min(H, bell.x)); bell.z = Math.max(-H, Math.min(H, bell.z));
  bell.y = bellCtx.groundY(bell.x, bell.z); bell.phase = 'ready';
  bell.t = BELL.autoRingAfter * 2; bell.trial = index != null; bell.back = keep;   // one named boss is practice (alone, does not count); "the next boss" is the real Bell of this place, pack and all
  ringBell(bell, bellCtx);
}
// Dash/landing cards: Razor Wake cuts what the dash passes through, Skyfall slams on a hard landing, Momentum buffs after a dash.
let razorId = -1; const razorHit = new Set();
function movementProcs() {
  const st = run.stats, B = 30 * playerDmgMul(run.level) * (1 + (st.dmgPct ?? 0));
  if (player.dashStarted) { player.dashStarted = false; run.dashT = run.t; if (st.dashDmg) run.dashBuffT = run.t + 2; }
  if (st.dashBlade && player.dash.t > 0) {
    if (razorId !== player.dash.id) { razorId = player.dash.id; razorHit.clear(); }
    for (const m of mobs.list) {
      if (!m.active || m.state === 'dead' || m.state === 'spawn' || m.hidden || razorHit.has(m)) continue;
      const dx = m.x - player.x, dz = m.z - player.z, r = 1.6 + m.radius;
      if (dx * dx + dz * dz > r * r || Math.abs(m.y + m.height * 0.5 - player.y - 0.9) > m.height * 0.5 + 1.5) continue;
      razorHit.add(m); fx.sparks(m.x, m.y + m.height * 0.6, m.z, 0xbfefff, 10, 7);
      damageMob(combatCtx, m, B * st.dashBlade, { proc: 0, x: m.x, y: m.y + 1, z: m.z });
    }
  }
  if (st.slam && player.landedV < -12) {
    const k = Math.min(2, -player.landedV / 14), R = 4 + 3 * k;
    fx.ring(player.x, player.y + 0.1, player.z, 1, 0x9fe8ff, 0.5, R * 1.6); fx.blast(player.x, player.y + 0.3, player.z, R * 0.6, 0x9fe8ff); player.fovKick = 6;
    for (const m of mobs.list) {
      if (!m.active || m.state === 'dead' || m.state === 'spawn' || m.hidden) continue;
      if (Math.hypot(m.x - player.x, m.z - player.z) > R + m.radius || Math.abs(m.y - player.y) > 4) continue;
      damageMob(combatCtx, m, B * st.slam * (0.6 + 0.4 * k), { proc: 0, x: m.x, y: m.y + 1, z: m.z });
    }
  }
}
function tickGhosts(dt) {
  const M = minionStats(run), a0 = simTime * 1.3;
  if (M.on && !coop.localDead && (eyeIn -= dt) <= 0) { eyeIn = MINION.own; if (ghosts.length < M.max) { combatCtx.spawnGhost(player.x, player.y + 1, player.z); fx.puff(player.x, player.y + 2, player.z, 0.6, 0x5a0810); } }
  for (let i = ghosts.length - 1; i >= 0; i--) {
    const g = ghosts[i], n = ghosts.length; g.t -= dt;
    if (g.t <= 0) {
      fx.blood(g.x, g.y, g.z, 10, 0, 0, 0, 2.5, player.y); fx.puff(g.x, g.y, g.z, 0.6, 0x5a0810); ghosts.splice(i, 1); continue; }
    const a = a0 + (i / n) * 6.283, R = n > 6 ? 2.4 + (i % 2) * 1.1 : 2.2, tx = player.x + Math.cos(a) * R, tz = player.z + Math.sin(a) * R, ty = player.y + 2.4 + (n > 6 ? (i % 2) * 0.7 : 0) + Math.sin(a0 * 2 + g.a) * 0.3;
    g.x += (tx - g.x) * Math.min(1, dt * 3); g.y += (ty - g.y) * Math.min(1, dt * 3); g.z += (tz - g.z) * Math.min(1, dt * 3);
    if (Math.random() < dt * 6) fx.emit(g.x, g.y - 0.2, g.z, 0, -0.4, 0, 0.18, 0x7a0a10, 0.5, { a: 0.5, drag: 1 });   // dripping ichor glow
    if ((g.scan = (g.scan ?? 0) - dt) <= 0) {   // look at the nearest live mob (what the seeker will pick)
      g.scan = 0.25; let best = null, bd = 30 * 30;
      for (const m of mobs.list) { if (!m.active || m.state === 'dead' || m.hidden) continue; const d = (m.x - g.x) ** 2 + (m.z - g.z) ** 2; if (d < bd) { bd = d; best = m; } }
      if (best) { g.lx = best.x; g.ly = best.y + (best.height ?? 2) * 0.6; g.lz = best.z; } else g.lx = g.ly = g.lz = undefined;
    }
    if (!run.wager && (g.cd -= dt) <= 0) { g.cd = M.cd; g.fired = true; seeker(combatCtx, { x: g.x, y: g.y - 0.7, z: g.z, height: 1 }, M.dmg, 0xff3a2a, M.blast, { mark: M.mark, t: MINION.markT }); }
  }
  run.eyesUp = ghosts.length;
  const e = rig.eye ?? camera.position;
  eyeAllies.update(ghosts, dt, simTime, { x: e.x, y: e.y, z: e.z });   // idle: the eyes watch you
}
function eliteInView() {
  if (aimTarget?.elite && aimTarget.state !== 'dead') return aimTarget;
  let best = null, bk = 0.97;
  const fx0 = -Math.sin(player.yaw), fz0 = -Math.cos(player.yaw);
  for (const m of mobs.list) {
    if (!m.active || !m.elite || m.state === 'dead') continue;
    const dx = m.x - player.x, dz = m.z - player.z, L = Math.hypot(dx, dz); if (L > 40) continue;
    const k = (dx * fx0 + dz * fz0) / L; if (k > bk) { bk = k; best = m; }
  }
  return best;
}

let promptText = '';
function simulate(dt, wdt, inp) {
  const safe = openLive() || simTime < safeT, hp0 = run.hp; if (safe) player.dash.iframes = Math.max(player.dash.iframes, 0.1);   // blows miss, and nothing else bleeds you either
  fx.step();
  tickRun(run, wdt);
  // player (real time; Sandevistan later slows only the world)
  const standing = Math.hypot(inp.move[0], inp.move[1]) < 0.1;
  stats.movePct = moveBonus(run); stats.dashCharges = run.stats.dashCharges ?? 0; stats.extraJumps = run.stats.extraJumps ?? 0;
  if ((run.noCdT ?? 0) > 0) player.dash.charges = player.dash.max;
  updatePlayer(player, inp, arena.world, dt, stats, dashCooldownMul(run));
  // bodies are solid: big mobs and bosses shove the player out of their silhouette instead of swallowing the camera
  if (!coop.localDead) for (const m of mobs.near(player.x, player.z, 5)) {
    if (!m.active || m.state === 'dead' || m.hidden || m.state === 'spawn') continue;
    const R = (m.boss ? (BODY_R[m.bossId] ?? m.radius * 1.1) : m.radius >= 0.7 ? m.radius : 0) + 0.35; if (R <= 0.35) continue;
    const H = m.height ?? 2; if (player.y > m.y + H * 0.8 || player.y + 1.8 < m.y) continue;
    const dx = player.x - m.x, dz = player.z - m.z, d = Math.hypot(dx, dz);
    if (d < R) { const k = d > 1e-3 ? (R - d) / d : 0; player.x += d > 1e-3 ? dx * k : R; player.z += dz * k; }
  }
  movementProcs();
  if (coop.localDead && skills.fly) letGo(skills, skillCtx, true);
  const dead = coop.localDead;   // co-op: a fallen hunter drifts as a spectator until the boss falls
  if (!dead) passives(run, dt, standing);
  eyePos.x = player.x; eyePos.y = player.y + PLAYER.eyeHeight; eyePos.z = player.z;
  aimTarget = inp.mode !== 'kbm'
    ? aimAssist(player, eyePos, mobs, arena.world, dt, settings.aimAssist ?? 1, Math.hypot(inp.look[0], inp.look[1]) > 0.002 || inp.fire, WEAPONS[run.loadout[run.slot]]?.duel ? 0.72 : 0.55)
    : null;
  if (!dead) tickSkills(skills, dt, inp, skillCtx);
  if (!dead && inp.look2) { const named = vm.inspect(); if (named) inscription.play(named, !GFX.hudFx); }   // a signature gun looked at on purpose: its name is written over the view
  const hunt = weaponHunt(run); if (run.huntCd > 0) run.huntCd = Math.max(0, run.huntCd - dt * omenK(run, 'cd'));   // the sword has a skill of its own in the relic's place
  if (!dead && hunt && (inp.relic || (run.stats.cursed_gesture && run.slot === hunt.slot && !(combat.cool > 0)))) callSerpent(hunt, !inp.relic);
  if (!dead && inp.relic && run.relic && !hunt) { if (!useRelic(relicSt, relicCtx) && run.relicCd > 0) hud.banner('', `RELIC · ${Math.ceil(run.relicCd)} S`, 0.8); }
  tickRelics(relicSt, dt, relicCtx);
  // combat from the eye
  eyePos.x = player.x; eyePos.y = player.y + PLAYER.eyeHeight; eyePos.z = player.z;
  combatCtx.yaw = player.yaw; combatCtx.pitch = player.pitch;
  const prevId = run.loadout[run.slot];
  if (inp.mode !== 'kbm' && inp.interact && !promptText) inp.reload = true;   // the pad's □ loads the gun whenever there is nothing to touch
  combatCtx.eyeRest = safe || !fsm.simulating; combatCtx.eyeBoss = !!bell.boss || bell.phase === 'tolling'; combatCtx.eyeToll = bell.phase === 'tolling' && !bell.boss;
  if (!dead) tickCombat(combat, dt, inp, combatCtx);
  if (fsm.state !== S.SPIN && (run.loadout[run.slot] !== prevId || vm.current !== run.loadout[run.slot])) vm.equip(run.loadout[run.slot], artCall);
  if (artCall) { artCall = false; if (WEAPONS[run.loadout[run.slot]]?.feud) vm.melee?.strike({ mode: 'art' }); }
  // world
  dirCtx.yaw = player.yaw;
  if (coop.isClient) {   // the host runs the world; ease toward its snapshots
    mobs.remoteTick(wdt, mobCtx);
    bell.t += wdt; bell.toll = Math.max(0, bell.toll - wdt); if (bell.phase === 'tolling') { bell.holdT = Math.max(0, bell.holdT - wdt); thinPack(bell, (x) => bellCtx.onDown(x, bell.pack.length + 1)); for (const b of bell.pack) { b.mt += wdt; b.intro = Math.max(0, b.intro - wdt); } }
  } else {
    if (!run.peace) tickDirector(director, wdt, run, rng, dirCtx);
    mobs.update(wdt, mobCtx);
    tickAffixes(affixes, wdt, affixCtx);
    if (bell.phase === 'ready' && facesFor !== bell.bossIndex) { facesFor = bell.bossIndex; bossFace.preload([0, 1, 2].map((k) => bossForIndex(bell.bossIndex + k).id)); }
    if (!run.wager && !(run.peace && !bell.boss && bell.phase !== 'tolling')) tickBell(bell, wdt, bellCtx);   // even the Bell waits for the Mask
    if (bell.boss && bell.t < BELL.bounty) bell.boss.m.cost += creditRate(run.C) * (1 - BELL.fightMobs) * wdt;   // the boss carries the experience of the horde that did not come
    for (const b of bossesOf(bell)) { const mv = b.move, ph = b.phase; tickBoss(b, wdt, bossCtx); if (coop.isHost && b !== bell.boss && (b.move !== mv || b.phase !== ph)) coop.send('pm', [b.m.i, b.move ? MOVE_NAMES.indexOf(b.move) : -1, b.phase]); }
  }
  tickHazards(hazards, wdt, hazardCtx);
  tickGhosts(wdt); tickCombo(dt);
  tickOmenWorld(wdt); tickMask(wdt, dead); if (!dead || coop.active) tickPlace(wdt);
  reliq.update(dt); dummy.tick(wdt);
  if (!coop.isClient) { const s = tickShrines(shrines, wdt, shrineCtx); if (s && coop.isHost) coop.send('sh+', s); tickShrinePacks(); }
  const shrine = dead ? null : nearestShrine(shrines, player.x, player.z, 3.2);
  const atPortal = !dead && portal && portal.t > 1 && Math.hypot(player.x - portal.x, player.z - portal.z) < PORTAL.radius + 0.8;
  const chest = reliq.nearest(player.x, player.z, 2.6), ringable = !run.wager && canRing(bell, player.x, player.z), key = keyName('□', 'F', 'THE HAND');
  const corpse = dead ? null : corpseNear(); tickRaise(corpse, inp.use, dt); if (corpse) inp.interact = false;   // nothing else answers the key over a body
  promptText = dead ? 'FALLEN · YOUR PARTNER CAN RAISE YOU · OR SLAY THE BOSS' : corpse ? (run.hp <= maxHp(run) * RAISE.cost ? 'TOO WEAK TO RAISE THEM · NEEDS OVER 80% HP' : raiseT > 0 ? `RAISING · ${Math.round(raiseT / RAISE.hold * 100)}%` : `HOLD ${key}  RAISE YOUR PARTNER · 80% OF YOUR MAX HP`) : chest ? `${key}  OPEN RELIQUARY` : shrine ? `${key}  ${SHRINE_TYPES[shrine.type].verb} · ${shrine.type === 'relic' ? RELICS[shrine.relic].name.toUpperCase() : shrine.type === 'press' ? `${CARDS.find((c) => c.id === shrine.press.id).name.toUpperCase()} FOR A RANDOM ${shrine.press.rarity.toUpperCase()} CARD` : SHRINE_TYPES[shrine.type].name.toUpperCase()}` : ringable ? `${key}  RING THE LAST BELL · ${bellCtx.packAt(bell.here) > 1 ? `${bellCtx.packAt(bell.here)} BOSSES RESIST` : 'BOSS RESISTS'} ${Math.round(bellArmour(bell, bellCtx) * 100)}%` : atPortal ? `${key}  ENTER THE PORTAL · ${locName(nextLoc()).toUpperCase()}` : '';
  if (!dead && chest && inp.interact && fsm.state === S.PLAYING) {
    if (!coop.isClient) { openChest(chest); return; }
    if (simTime > chestClaimT) { chestClaimT = simTime + 0.5; coop.send('claim', chest.netId); }   // host decides who gets it
  }
  if (!dead && !chest && shrine && inp.interact) useShrine(shrine);
  else if (!dead && ringable && inp.interact) { if (coop.isClient) coop.send('ring', 1); else ringBell(bell, bellCtx); }
  else if (atPortal && !chest && !shrine && inp.interact) { if (!coop.isClient) enterPortal(); else if (coop.remote.picking) hud.banner('', 'YOUR PARTNER IS CHOOSING', 1.4); else coop.send('portal', 1); }
  if (portal) portal.t += dt;
  for (let i = later.length - 1; i >= 0; i--) if ((later[i].t -= wdt) <= 0) { const f = later[i].fn; later.splice(i, 1); f(); }
  const xp = orbs.update(wdt, player, run.stats.magnet ?? 0);
  if (xp > 0) { addXp(run, xp); if (coop.active) coop.send('xp', Math.round(xp * 100) / 100); }   // co-op: one shared experience bar
  coop.tick(dt);
  if (coop.isHost && coop.localDead) checkWipe();
  if (fsm.state === S.GAMEOVER) return;
  if (safe && !coop.localDead) run.hp = Math.max(run.hp, Math.min(hp0, maxHp(run)));
  if (run.hp <= 0 && !coop.localDead && (run.stats.revives ?? 0) > (run.revived ?? 0)) {   // Second Toll
    run.revived = (run.revived ?? 0) + 1; run.hp = maxHp(run) * 0.5; calm(run); player.dash.iframes = 3; hud.banner('THE SECOND TOLL', 'DEATH IS REFUSED', 3);
    fx.ring(player.x, player.y + 0.1, player.z, 1, 0xffd77a, 0.9, 14); player.fovKick = 10;
    for (const m of mobs.near(player.x, player.z, 12)) if (m.active && m.state !== 'dead') { const dx = m.x - player.x, dz = m.z - player.z, L = Math.hypot(dx, dz) || 1; shove(combatCtx, m, dx / L * 6, dz / L * 6, 1.2); }
  }
  if (run.hp <= 0 && !coop.localDead) { run.hp = 0; if (coop.active) localDie(); else { fsm.go(S.GAMEOVER); return; } }
  if ((saveT -= dt) <= 0 || run.pendingLevels > 0) saveRun();
  if (!fsm.simulating || invUi.open) return;   // something is already open
  if (run.pendingLevels > 0) { fsm.go(S.LEVELUP); offerCard(); }
  else if (rewards.length && simTime >= rewardAt) nextReward();
}
function resume() { fsm.go(S.PLAYING); }

// auto-pause: tab hidden / app backgrounded, or the gamepad drops out mid-run
document.addEventListener('visibilitychange', () => { if (document.hidden && fsm.state === S.PLAYING) fsm.go(S.PAUSE); });
// Co-op has no pause, so a hidden tab must keep its world going: page timers there run once a second, a worker's do not.
let ticker = null;
document.addEventListener('visibilitychange', () => {
  if (document.hidden && coop.active && !ticker) { try { ticker = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 33)'], { type: 'text/javascript' }))); ticker.onmessage = () => { if (document.hidden && coop.active) loop.pump(); }; } catch { ticker = null; } }
  else if (!document.hidden && ticker) { ticker.terminate(); ticker = null; }
});
let padWas = false;
document.addEventListener('pointerlockchange', () => {
  if (fsm.state === S.PLAYING && !invUi.open && input.state.mode === 'kbm' && !document.pointerLockElement) fsm.go(S.PAUSE);
});
addEventListener('keydown', (e) => { if (e.code === 'F3') { e.preventDefault(); hud.toggleDebug(); } });
let shareWas = false;

// ---------- co-op glue (see net/coop.js)
const partnerEl = document.createElement('div');
partnerEl.style.cssText = 'position:fixed;left:max(2.2vw,14px);top:128px;width:min(170px,22vw);display:none;pointer-events:none;font:600 10px/1 system-ui;letter-spacing:.25em;color:#e8b75a;text-shadow:0 1px 2px #000';
partnerEl.innerHTML = '<div class="pl" style="margin-bottom:4px;white-space:nowrap">PARTNER</div><div style="height:6px;background:#0008;border:1px solid #e8b75a55;transform:skewX(-20deg)"><div class="pf" style="height:100%;width:100%;background:linear-gradient(90deg,#9a1020,#ff3048)"></div></div>';
ui.appendChild(partnerEl);
const partnerTag = document.createElement('div');
partnerTag.style.cssText = 'position:fixed;left:0;top:0;display:none;pointer-events:none;transform:translate(-50%,-100%);font:600 10px/1.2 system-ui;letter-spacing:.25em;color:#ff5a6a;text-shadow:0 1px 3px #000;text-align:center;white-space:nowrap';
ui.appendChild(partnerTag);
const partnerFill = partnerEl.querySelector('.pf'), partnerLbl = partnerEl.querySelector('.pl');
const coop = makeCoop({
  get run() { return run; }, get player() { return player; }, get bell() { return bell; }, mobs, hazards,
  maxHp: () => maxHp(run), get firing() { return !!input.state.fire && fsm.simulating; }, get dark() { return darkNow; }, poseExtra: () => ({ weapon: run.loadout[run.slot], skin: coatOf(run.loadout[run.slot]), coat: wornCoat(wallet), hands: handsOn(), act: combat.shotCount + (combat.swingN ?? 0), cast: skillFx.casts, art: !!(skillFx.arts & 1), hunt: !!(skillFx.hunts & 1), sande: skills.sandeT > 0, look: vm.looking }),
  startRun: (d, seed) => { menus.close(); startRun(d, seed); },
  applyScale, sharedKill, clientKill, checkWipe,
  shove: (m, dx, dz, root) => shove(combatCtx, m, dx, dz, root),
  netOmen: (id, t) => { setOmen(run, OMENS[id] ? id : null, t); if (run.omen) announceOmen(id); },
  hurtLocal: (dmg, by) => { if (player.dash.iframes <= 0 && frozeAt < 0 && simTime >= safeT && !openLive()) hurtPlayer(dmg, by); },   // a blow already on its way when the world stopped lands on nobody
  setDark: (k) => { const v = k > 0.5 ? 1 : 0; if (v !== darkNow) { darkNow = v; lighting.setDark(v); } },
  netFx: ([k, ...a]) => { if (k === 'banner') hud.banner(a[0], a[1], 3); else if (k === 'beam') mageBeam(...a); else if (k === 'bonk') fx.bonk(...a); else if (k === 'slam') groundSlam(...a); else if (k === 'boom') fx.explode(a[0], a[1] + 1, a[2], a[3]); else if (k === 'invitation') { const [x, y, z, r, power, points] = a; if ([x,y,z,r,power].every(Number.isFinite) && r > 0 && r <= 150 && power > 0 && power <= 1 && Array.isArray(points)) drawInvitation(fx, x, y, z, r, power, points.slice(0, 8).filter(p => p && [p.x,p.y,p.z].every(Number.isFinite))); } },
  gameOver: () => { if (fsm.state !== S.GAMEOVER) { run.hp = 0; menus.close(); cards.hide(); spinUi.hide(); fsm.go(S.GAMEOVER); } },
  clientClear: () => { const b = bell.boss; bell.boss = null; bell.pack = []; bell.phase = 'idle'; bell.t = 0; bell.holdT = 0; if (b) bossFallen(b); else if (coop.localDead) revive(); },
  claimChest: (id) => { const c = reliq.list.find((o) => o.netId === id && o.state === 'idle'); if (c) { reliq.open(c); coop.send('c-', { id, by: 'c' }); run.chests++; rewards.push(() => doSpin(false, nextReward)); rewardAt = Math.min(rewardAt, simTime); } },
  chestOpened: (id, mine) => {
    const c = reliq.list.find((o) => o.netId === id); if (!c) return;
    reliq.open(c);
    run.chests++; rewards.push(() => doSpin(false, nextReward)); rewardAt = Math.min(rewardAt, simTime);   // co-op: a reliquary pays out to both
  },
  remoteXp: (v) => { if (v > 0 && v < 1e6) addXp(run, v); },
  spawnChestNet: ({ id, x, y, z, yaw }) => { const c = reliq.spawn(x, y, z, yaw); c.netId = id; },
  ringFromRemote: () => { if (!run.wager && bell.phase === 'ready') ringBell(bell, bellCtx); },
  applyBell: ({ hides, ...b }) => {
    Object.assign(bell, b); if (!Array.isArray(hides)) return;
    for (const [i, torn, flay] of hides) { const m = mobs.list[i]; if (!m?.active || !m.boss) continue; m.torn = Math.max(m.torn ?? 0, +torn || 0); m.flay = Math.max(m.flay ?? 0, +flay || 0); }   // what the partner has torn off counts here too
  },
  bare: (m) => combatFx.bare(m),
  clientBoss: (d) => { const b = shadowBoss(mobs, d); b.mountain = d.mountain ?? 0; b.grand = !!d.grand; b.m.dr = d.dr ?? 0; b.k = d.k ?? 0; b.n = d.n ?? 1; if (b.k) bell.pack.push(b); else { bell.boss = b; bell.pack = []; } bossArrives(b); },
  packMove: (i, move, phase) => { const b = bell.pack.find((x) => x.m.i === i); if (b) { b.move = move; b.mt = 0; b.phase = phase; } },
  netRite: (r) => { const R = run.rite; if (r && R && R.id === r.id) r.zones.forEach((z, i) => { if (R.zones[i]) Object.assign(R.zones[i], z); }), R.n = r.n; else { run.rite = r; if (r) announceRite(r); } },
  netQuest: (q) => { if (q && !run.quest) announceQuest(q); run.quest = q; }, netQuestEnd: (e) => endQuest(e.won, e), netPact: (id) => gainPact(id),
  netWager: () => { if (!coop.localDead) beginWager(); },
  tested: () => { if (run.tested) return; run.tested = true; hud.banner('A TRIAL', 'YOUR PARTNER GAVE THIS VIGIL UP · NOTHING OF IT COUNTS', 4); },
  raised: () => { if (coop.localDead) { const c = myCorpse; revive(RAISE.rise, 'YOUR PARTNER GAVE THEIR BLOOD FOR YOU'); if (c) raiseShow(c); } },
  enterPortal: () => enterPortal(), switchLocation: (i, seed) => switchLocation(i, seed),
  shrineAdd: (s) => { shrines.list.push({ ...s, pack: [] }); },
  shrineState: ({ id, state, gifts, relic }) => { const s = shrines.list.find((o) => o.id === id); if (s) Object.assign(s, { state, gifts, relic }); },
  shrineUse: (u) => { const s = shrines.list.find((o) => o.id === u.id); if (!s || s.state !== 'idle') return; if (s.type === 'relic') { if (u.relic) s.relic = u.relic; else s.state = 'gone'; shrineSync(s); } else useShrine(s, u); },
  originOf: (tag) => {
    const [what, i] = tag.split(':'), b = bossesOf(bell).find((x) => x.m.i === +i) ?? bell.boss; if (!b) return { x: 0, y: 0, z: 0 };
    const m = b.m;
    if (what === 'eye') return { x: m.x + Math.sin(m.yaw) * 0.8, y: m.y + m.height * 0.86, z: m.z + Math.cos(m.yaw) * 0.8 };
    if (what === 'center') return { x: b.cx, y: m.y + 1.2, z: b.cz };
    return m;
  },
  onNet: (ev, d) => {
    if (ev === 'lost' || ev === 'left') {
      if (d?.was && fsm.state !== S.TITLE) {
        if (coop.net?.role === 'host') { hud.banner('YOUR PARTNER IS GONE', 'THE VIGIL CONTINUES ALONE', 3.5); coop.leave(true); run.mobHpK = 1; applyScale(); if (coop.localDead) { coop.localDead = false; fsm.go(S.GAMEOVER); } }
        else { endRun('abandoned'); coop.leave(true); cards.hide(); spinUi.hide(); invUi.hide(); fsm.go(S.TITLE); titleReady = true; titleMenu.sub = 'THE HOST HAS LEFT THE VIGIL'; menus.open('title'); }
        return;
      }
      lobbyMsg = ev === 'left' ? 'YOUR PARTNER LEFT' : 'CONNECTION LOST';
    }
    if (ev === 'hosting') { lobbyMsg = 'GIVE THE CODE TO YOUR PARTNER'; if (calling) ringFriend(); }
    if (menus.active === 'lobby') refreshLobby();
  },
  whoAmI: () => ({ id: friends.id, name: loadProfile(localStorage).name, ver: VERSION.split(' ')[0] }),
});

// ---------- main loop
const interp = makeInterp(), interpP = makeInterp(['x', 'y', 'z', 'bobT', 'landKick', 'fovKick', 'speedNow', 'pitch'], ['yaw'], 3);
let simTime = 0, frozeAt = -1;   // frozeAt: sim time of the last freeze frame (-1 = none)
// Something threw: the game goes on, the first line of the error stays on screen (and in storage) so that it can be reported
let errN = 0, errEl = null;
function onError(e) {
  if (++errN > 3 && errN % 300) return; console.error(e);
  const text = `${VERSION} · ${LOCATIONS[locIndex].id} · ${fsm.state} · ${String(e?.stack ?? e).split('\n').slice(0, 3).join(' | ')}`.slice(0, 420); try { localStorage.setItem('sayo-last-error', text); } catch { /* storage is blocked */ }
  if (!errEl) { errEl = document.createElement('div'); errEl.style.cssText = 'position:fixed;left:8px;bottom:8px;max-width:60vw;z-index:55;font:11px/1.35 monospace;color:#ff9a8a;background:#1a0306d0;padding:6px 8px;pointer-events:none'; document.body.appendChild(errEl); setTimeout(() => { errEl.remove(); errEl = null; }, 15000); }
  errEl.textContent = `SOMETHING BROKE, SEND A SCREENSHOT · ${text}`;
  if (navigator.webdriver) setTimeout(() => { throw e; }, 0);   // tests still see it
}
const loop = makeLoop({
  onError,
  update(dt, wdt) {
    interpP.mark(player); for (const m of mobs.list) if (m.active) interp.mark(m); for (const o of hazards.projs) interp.mark(o);
    input.state.held = run?.slot ?? 1; input.poll(dt);
    if (holding) { frozeAt = simTime; if (coop.active) coop.tick(dt); return; }
    if (!fsm.simulating || invUi.open) frozeAt = simTime;
    { const k = coop.active || !fsm.simulating ? 1 : combatFx.hitstopTick(dt); if (k !== hitstopK) { hitstopK = k; applyScale(); } }   // blade hitstop (local only)
    if (coop.active) coop.setBusy(choosing() ? 'cards' : openLive());
    const inp = input.state, pad = input.getPad();
    if (coop.isClient && fsm.simulating && coop.heardAt && performance.now() - coop.heardAt > 1200) safeT = simTime + SAFE_AFTER;   // the host has gone quiet (a locked phone, a dead network): nothing here is real, so nothing hurts
    if (openLive()) {   // co-op: the world does not wait for whoever has something open
      arrival.tick(dt, false); bossFace.tick(dt, false); wagerUi.tick(false);
      safeT = simTime + SAFE_AFTER; simulate(dt, wdt, { mode: inp.mode, move: [0, 0], look: [0, 0], nav: [0, 0] }); simTime += wdt;
      if (fsm.state === S.GAMEOVER) return;
    }
    const share = !!pad?.buttons[PAD.SHARE]?.pressed; if (share && !shareWas) hud.toggleDebug(); shareWas = share;

    menuFace.set(!menus.active || menus.active === 'viewmodel' || fsm.state === S.PAUSE ? '' : menus.active === 'title' || menus.active === 'gameover' ? 'near' : 'far'); menuFace.tick(dt);
    // overlays first: they can be open while the title still waits for "press any button"
    if (news.open) { news.update(inp, !!pad?.buttons[PAD.CROSS]?.pressed); inp.anyPressed = false; return; }
    if (callUi.open) { if (fsm.state !== S.TITLE) callUi.hide(); else { callUi.update(inp, !!pad?.buttons[PAD.CROSS]?.pressed); inp.anyPressed = false; return; } }
    if (slab.open) { if (slab.update(inp)) openCoop(); inp.anyPressed = false; return; }
    if (touch.editing) { if (inp.back || inp.confirm) touch.close(); return; }
    if (controlsOpen) { if (inp.back || inp.confirm) showControls(false); return; }
    if (historyOpen) { if (inp.back || inp.confirm) showHistory(false); else if (inp.nav[0]) { histPage += inp.nav[0]; renderHistory(); } return; }
    if (hall.open) { if (fsm.state !== S.TITLE) hall.hide(); else if (hall.update(dt, inp)) closeHall(); inp.anyPressed = false; return; }
    if (table.open) { if (fsm.state !== S.TITLE) table.hide(); else if (table.update(dt, inp)) closeTable(); inp.anyPressed = false; return; }
    if (fsm.state === S.TITLE && !titleReady) {
      if (input.state.padBlocked && titleMenu.sub !== PAD_BLOCKED) { titleMenu.sub = PAD_BLOCKED; menus.open('title'); }
      if (inp.anyPressed) {
        // First device used picks the default control mode (only if the player never chose one in Settings)
        if (!settings.inputMode) { inp.mode = pad && pad.buttons.some((b) => b.pressed) ? 'gamepad' : inp.touched ? 'touch' : 'kbm'; }
        titleReady = true; titleMenu.sub = SOFTWARE_GPU ? SOFT_MSG : input.state.padBlocked ? PAD_BLOCKED : '';
        if (!menus.active || menus.active === 'title') menus.open('title');   // the first tap may already have gone further
        if (joinParam) { const c = joinParam; joinParam = null; startJoin(c); } else if (unread.length) { news.show(unread); unread = []; }
      }
      inp.anyPressed = false; return;
    }
    if (fsm.state === S.LEVELUP) {
      cards.update(inp, !!pad?.buttons[PAD.CROSS]?.pressed); return;
    }
    if (fsm.state === S.SPIN) { if (!coop.active) reliq.update(dt); spinUi.update(dt, inp, !!pad?.buttons[PAD.CROSS]?.pressed); return; }
    if (deathMaw.tick(dt, inp.jump || inp.confirm || inp.back || inp.interact)) { inp.anyPressed = false; return; }
    if (trialsUi.open) { if (fsm.state !== S.PAUSE) trialsUi.hide(); else if (trialsUi.update(inp)) { trialsUi.hide(); menus.open('trials'); } return; }
    if (menus.active) { menus.update(inp, !!pad?.buttons[PAD.CROSS]?.pressed); return; }

    const padNow = !!input.state.padConnected;
    if (padWas && !padNow && inp.mode === 'gamepad' && fsm.state === S.PLAYING) { padWas = padNow; fsm.go(S.PAUSE); return; }
    padWas = padNow;
    if (invUi.open) {   // inventory: the world waits (shared pause in co-op)
      if (fsm.state !== S.PLAYING) invUi.hide();
      else if (invUi.update(inp)) { invUi.hide(); lockPointer(); }
      return;
    }
    if (fsm.simulating && inp.inventory) { invUi.show(run, WEAPONS, equipWeapon); document.exitPointerLock?.(); return; }
    if (fsm.simulating) {
      if (inp.pause) { fsm.go(S.PAUSE); return; }
      if (settings.invertY) inp.look[1] = -inp.look[1];
      // back from any freeze (level-up card, 777 spin, chest, inventory, pause, loading): a second of safety
      if (frozeAt >= 0 && simTime > 0.5) safeT = Math.max(safeT, simTime + SAFE_AFTER);
      const skip = inp.jump || inp.interact || inp.confirm || inp.back;
      if (arrival.tick(dt, skip) || bossFace.tick(dt, skip && !coop.active) || wagerUi.tick(skip && !coop.active)) {
        if (!coop.active) { frozeAt = simTime; inp.anyPressed = false; return; }
        if (arrival.on) { player.dash.iframes = Math.max(player.dash.iframes, 0.3); inp.move[0] = inp.move[1] = 0; inp.look[0] = inp.look[1] = 0; inp.fire = false; }
      }
      frozeAt = -1;
      simulate(dt, wdt, inp);
      simTime += wdt;
    }
  },
  render(dt, k = 1, now = 0) {
    if (holding) { loop.resetFps(); return; }   // drawing now would force every unfinished shader
    perf.begin(now);
    const mouse = fsm.simulating && !invUi.open && !coop.localDead ? input.pending() : null, yaw = player.yaw, pitch = player.pitch;
    interpP.begin(player, k); for (const m of mobs.list) if (m.active) interp.begin(m, k); for (const o of hazards.projs) interp.begin(o, k);
    // mouse: the newest travel is on screen this very frame instead of waiting for the next step
    if (mouse) { const lim = 1.48; player.yaw = yaw - mouse[0]; player.pitch = Math.max(-lim, Math.min(lim, pitch - mouse[1] * (settings.invertY ? -1 : 1))); }
    try { draw(dt); } finally { interpP.end(); interp.end(); player.yaw = yaw; player.pitch = pitch; perf.end(); }
  },
});
let facesFor = -1, wantT = 0;
// who has to be in memory: the living, and everyone the next ring calls (one more place ahead of time when the pack is small)
function wantBosses(dt) {
  if ((wantT -= dt) > 0) return; wantT = 0.5; const ids = new Set(bossesOf(bell).map((b) => b.def.id)), n = bell.phase === 'tolling' && bell.boss ? (bell.called ?? 1) : 0, at = bell.here + (n ? 1 : 0);
  for (let k = 0; k < Math.max(1, bellCtx.packAt(at)); k++) ids.add(bossForIndex(bell.bossIndex + n + k).id); for (const m of mobs.list) if (m.active && m.boss && m.bossId) ids.add(m.bossId);
  skinned.want([...ids]);
}
const PACK_NAMES = { 2: 'The Twin Heresies', 3: 'Trio of the Fallen', 4: 'The Four Unforgiven', 5: 'The Last Tribunal', 6: 'The Six Silent Tongues', 8: 'The Violet Conclave' }; let packTop = 0;
const projectHud = (x, y, z) => { tmpV.set(x, y, z).project(camera); return { x: (tmpV.x * 0.5 + 0.5) * innerWidth, y: (-tmpV.y * 0.5 + 0.5) * innerHeight, vis: tmpV.z < 1 && Math.abs(tmpV.x) < 0.95 && Math.abs(tmpV.y) < 0.95, behind: tmpV.z > 1 }; };
function draw(dt) {
    { const m = input.state.mode === 'touch'; touch.show(m, m && fsm.simulating && !invUi.open && !holding); if (m) touch.offer(!!promptText); }
    if (table.open || hall.open) { showcase.update(Math.min(dt, 0.05), innerWidth / innerHeight); renderer.info.reset(); renderer.clear(); renderer.render(showcase.scene, showcase.camera); return; }
    const live0 = fsm.state !== S.TITLE; if (!live0 && (arrival.on || bossFace.on)) { arrival.stop(); bossFace.hide(); }
    if (fsm.state !== S.TITLE || titleReady) { rig.update(player, dt); const punch = vm.melee.applyCamera(camera); if (punch > 0.05) { camera.fov -= punch; camera.updateProjectionMatrix(); } if (live0) { veil.sway(camera, settings.flightFx === false); arrival.apply(camera); } }
    else { const a = performance.now() / 9000; camera.position.set(Math.sin(a) * 30, 9, Math.cos(a) * 30); camera.lookAt(0, 6, 0); }
    lighting.update(dt, camera.position.x, camera.position.z); farCull(camera.position.x, camera.position.z);
    if (fsm.simulating) tickDynRes(dt, loop.fps);
    if (fsm.state !== S.TITLE) wantBosses(dt);
    if (inscription.on) inscription.update(Math.min(dt, 0.05), stays({ sim: fsm.simulating, dead: coop.localDead, looking: vm.looking, gun: run?.loadout[run.slot], of: inscription.id, fire: input.state.fire }));
    if (GFX.fpsCounter && (fpsT += dt) > 0.25) { fpsT = 0; fpsEl.textContent = `${Math.round(loop.fps)} FPS`; fpsEl.style.color = loop.fps >= 55 ? '#c9a27a' : loop.fps >= 35 ? '#e0a040' : '#e04040'; }
    const live = fsm.state !== S.TITLE; waveRender.update(fsm.simulating || openLive() ? dt : 0, live && combat ? combat.waves.list : []);
    avatar.update(dt, coop.active ? (coop.remote.alive || !coop.corpse ? coop.remote : { ...coop.remote, ...coop.corpse }) : null);   // the body stays where it fell; the spirit wanders
    partnerEl.style.display = coop.active && live && fsm.state !== S.GAMEOVER ? 'block' : 'none';
    const showTag = coop.active && coop.remote.present && fsm.simulating;
    if (showTag) {
      const r = coop.remote; tmpV.set(r.x, r.y + 2.9, r.z).project(camera);
      const on = tmpV.z < 1 && Math.abs(tmpV.x) < 1 && Math.abs(tmpV.y) < 1;
      const sx = on ? (tmpV.x * 0.5 + 0.5) * innerWidth : Math.max(40, Math.min(innerWidth - 40, (tmpV.z > 1 ? -tmpV.x : tmpV.x) > 0 ? innerWidth - 40 : 40));
      const sy = on ? (-tmpV.y * 0.5 + 0.5) * innerHeight : innerHeight * 0.45;
      partnerTag.style.left = `${sx}px`; partnerTag.style.top = `${sy}px`;
      partnerTag.textContent = `${r.alive ? '◆' : '✝'} PARTNER · ${Math.round(Math.hypot(r.x - player.x, r.z - player.z))}M`;
    }
    partnerTag.style.display = showTag ? 'block' : 'none';
    if (coop.active) { const r = coop.remote; partnerFill.style.width = `${Math.round((r.alive ? r.hpK : 0) * 100)}%`; partnerLbl.textContent = !r.present ? 'PARTNER · LOST' : !r.alive ? 'PARTNER · FALLEN' : r.picking ? 'PARTNER · CHOOSING' : r.away ? 'PARTNER · AWAY' : 'PARTNER'; }
    { const v = fsm.simulating ? 'visible' : 'hidden'; if (comboEl._v !== v) comboEl.style.visibility = comboEl._v = v; }   // never over menus / the death screen
    if (fsm.simulating || openLive() || fsm.state === S.LEVELUP || fsm.state === S.SPIN) { shrineRender.update(dt, shrines, player); portalRender.update(dt, portal, camera.position.x, camera.position.z); mobRender.update(dt * loop.worldScale, mobs, skinned.has); (skinned.bosses = bossesOf(bell), skinned.update(dt * loop.worldScale, mobs, arena.world, camera.position)); haunted(), swarm.update(dt * loop.worldScale), ink.update(dt * loop.worldScale), acts.update(dt * loop.worldScale), swings.update(dt * loop.worldScale, mobs, player); deathMarks.update(dt * loop.worldScale); { const D = doomed(), [on, off] = D ? [nooses, lilies] : [lilies, nooses]; off.reset(); on.update(run.t, combat.marks, camera.position); blocks.update(dt * loop.worldScale, blockHit); hangman.update(dt * loop.worldScale, camera.position); } riteProps.update(dt, run.rite); eyeMobs.update(dt * loop.worldScale, mobs, player, hazards); tickThreads(dt); attacks.update(dt * loop.worldScale, hazards, { circles: fx.telegraphs, mobs, zones: placeZones() }); bossRender.update(dt * loop.worldScale, bossesOf(bell).find((b) => !skinned.hasBoss(b.def.id)) ?? bell.boss, hazards, bell, skinned.hasBoss); bossAura.update(dt * loop.worldScale, bossesOf(bell)); combatFx.weaponFxUpdate(dt * loop.worldScale, mobs); fx.update(dt * loop.worldScale); orbs.render?.(dt); }
    const w = weaponOf(run);
    omenUi.update(run, coop.active, !!bell.boss); wagerUi.update(run.wager, run.wager ? WEAPONS[run.wager.id].name : ''); markers.update(fsm.simulating ? placeSigns() : [], projectHud, player);
    const hunt = weaponHunt(run); hud.update(dt, {
      run, player, eye: streakOf(run) ? stageOf(run) : 0, row: streakOf(run) >= 1 || WEAPONS[run.loadout[run.slot]]?.judge ? judged : null, rowK: judgeMul(run) / JUDGE.base, rowOwn: coatOf('victoria') === 'victoria.x', rowKey: keyName('□', 'R', 'RELOAD'), hunger: judged.hunger, aim: WEAPONS[run.loadout[run.slot]]?.judge ? null : WEAPONS[run.loadout[run.slot]]?.duel ? { n: judged.petals = petalsOf(run), k: farewellMul(petalsOf(run)), hi: 11, lo: 2, sign: '❀ ' } : WEAPONS[run.loadout[run.slot]]?.feud ? { n: Math.floor(feudOf(run)), k: feudMul(run, weaponOf(run), !!run.oath), hi: 20, lo: 8, sign: run.oath ? '✠ ' : '† ' } : null, maxHp: maxHp(run), xpNeed: xpToNext(run.level), dashCd: PLAYER.dash.cd * dashCooldownMul(run),
      label: label(run.C), labelIdx: noteThreat(labelIndex(run.C)), pad: input.state.mode === 'gamepad', prompt: fsm.simulating ? promptText : '', modal: !fsm.simulating,
      skills: {
        wave: { art: waveArt(run), cd: skills.fly || skills.drop ? 0 : skills.waveCd, k: skills.fly || skills.drop ? 0 : skills.waveCd / waveCooldown(run), live: !!skills.fly },
        relic: hunt ? { name: hunt.name, icon: hunt.icon, cd: run.huntCd, k: Math.min(1, run.huntCd / huntCooldown(run, hunt)) } : ((id) => id ? { name: RELICS[id].name, icon: RELICS[id].icon, cd: run.relicCd, k: Math.min(1, run.relicCd / relicCooldown(run, id)) } : null)(run.relic),
        sande: { art: weaponArt(run), cd: skills.sandeT > 0 ? 0 : skills.sandeCd, k: skills.sandeT > 0 ? 0 : skills.sandeCd / sandeCooldown(run), live: skills.sandeT > 0, left: skills.sandeMax ? skills.sandeT / skills.sandeMax : 0 },
      },
      boss: (() => { const b = bell.boss; if (!b) { packTop = 0; return null; } const m = b.m, all = bossesOf(bell), n = b.n ?? 1, call = MOVE_CALL[all.find((o) => MOVE_CALL[o.move])?.move];
        let hp = 0, top = 0; for (const o of all) { hp += Math.max(0, o.m.hp) + (o.m.shield ?? 0); top += o.m.maxHp + (o.m.shieldMax ?? 0); }
        packTop = Math.max(packTop, top);   // a pack shares ONE bar: everything they had when they came against everything the living have left
        return { name: n > 1 ? PACK_NAMES[n] ?? 'The Host of the Bell' : b.def.name, call: call ?? '', dr: m.dr ?? 0, hide: (() => { let a = 0, t = 0; for (const o of all) { a += Math.max(0, armorNow(o.m)); t += o.m.arm ?? 0; } return t > 0 ? { k: a / t, a: a / all.length } : null; })(), sub: `${n > 1 ? `${all.length} OF ${n} STAND · ` : ''}${b.phase === 2 && n === 1 ? 'SECOND PHASE · ' : ''}STAGE ${run.stage + 1}${n === 1 && m.affix ? ' · ' + (AFFIXES[m.affix]?.name ?? '').toUpperCase() : ''}`, k: hp / packTop, red: all.every((o) => o.phase === 2), solo: n === 1 }; })(),      bell: bell.phase === 'ready' ? { x: bell.x, y: bell.y, z: bell.z, dist: Math.hypot(bell.x - player.x, bell.z - player.z) } : null,
      toll: bell.phase === 'idle' && !bell.boss && bellWait(bell, bellCtx) < 45 ? `THE BELL WAKES IN ${fmtClock(bellWait(bell, bellCtx))}` : '',
      road: { n: LOCATIONS.length, at: locIndex }, resist: bell.phase === 'ready' && !run.wager ? { k: bellArmour(bell, bellCtx), next: bellArmourNext(bell, bellCtx), auto: Math.max(0, bellWait(bell, bellCtx)), clock: fmtClock, n: bellCtx.packAt(bell.here) } : null,
      cold: run.rite?.id === 'cloister' ? run.rite.cold ?? 0 : 0,
      elite: (() => { const e = eliteInView(); return e ? { name: `${AFFIXES[e.affix]?.name ?? 'Elite'} ${MOBS[e.type].name}`.toUpperCase(), color: e.eliteColor, k: (e.hp + (e.shield ?? 0)) / (e.maxHp + (e.shieldMax ?? 0)) } : null; })(), ammo: ammoHud(), chain: run.t - (combat.lastSwingT ?? -9) < MELEE.comboWindow ? (combat.combo + 1) % 3 : 0, weapons: WEAPONS,
      project: projectHud,
      debugText: () => {
      const i = renderer.info.render;
      perf.on = true;
      return `FPS ${loop.fps.toFixed(0)}  js ${perf.cpu.toFixed(1)} ms  gpu ${perf.gpu === null ? '?' : perf.gpu.toFixed(1) + ' ms'}  worst frame ${perf.worst.toFixed(0)} ms\ncalls ${i.calls}  tris ${(i.triangles / 1000).toFixed(1)}k  mobs ${mobs.alive}  credits ${director.credits.toFixed(0)}\npos ${player.x.toFixed(1)} ${player.y.toFixed(2)} ${player.z.toFixed(1)}  ground ${player.onGround}\nspeed ${player.speedNow.toFixed(1)}  mode ${input.state.mode}  pad ${input.state.padConnected ? 'yes' : 'no'}\nGPU ${GPU}${SOFTWARE_GPU ? '  <<< SOFTWARE RENDERING' : ''}\nscale ${(renderer.getPixelRatio()).toFixed(2)} (dyn ${dynK.toFixed(1)})  ${renderer.domElement.width}x${renderer.domElement.height}`;
    } });
    renderer.info.reset(); split.render(POINT_PX.value = GFX.worldRes < 1 ? GFX.worldRes * dynK : 1);
    if (live && !arrival.on && (fsm.simulating || fsm.state === S.LEVELUP || fsm.state === S.PAUSE || fsm.state === S.SPIN || vmEdit)) {
      if (vmEdit) vmWalk += dt * 10;   // the sway slider walks on the spot
      vm.update(dt, vmEdit && vmMenu.items[vmMenu.sel]?.label === 'Walk Sway' ? { onGround: true, speedNow: 7.5, bobT: vmWalk, landKick: 0 } : player, fsm.simulating ? input.state.look[0] : 0, fsm.simulating ? input.state.look[1] : 0, camera.aspect);
      renderer.clearDepth(); veil.update(Math.min(dt, 0.05), run?.aloft ?? 0, coatOf('victoria') === 'victoria.x', settings.flightFx === false, innerWidth / innerHeight); eyeNoise.update(live0 ? Math.min(dt, 0.05) : 0, run && streakOf(run) >= 1 ? judged : null, coatOf('victoria') === 'victoria.x', settings.flightFx === false, innerWidth / innerHeight); renderer.render(vm.scene, vm.camera);
    }
}
loop.cap = GFX.fpsCap; hud.setFx(GFX.hudFx !== 0); loop.start();
// on the title: get everything loaded so far onto the GPU a little at a time, then once more when the last models are in
if (!navigator.webdriver) { const go = () => (repaint(), warm)(renderer, [[scene, camera], [vm.scene, vm.camera]], { gentle: true, limit: 30000, visibleOnly: GFX.gunTex < 2048 }).catch(() => {}); setTimeout(go, 1500); const poll = () => (glbAllReady() ? setTimeout(go, 1500) : setTimeout(poll, 500)); poll(); }

// Debug/test hook (tests/smoke.mjs)
window.__SAYO = { GFX, split,  swarm, acts, deathMarks, table, hall, openHall, showcase, get wallet() { return wallet; }, openTable, hud, LOCATIONS, WEAPONS, saveRun, continueRun, saveAndQuit, vm, get holding() { return holding > 0; }, get locSeed() { return locSeed; }, get rng() { return rng; }, get omens() { return omens; }, combatFx, startOmen: (id) => { omens.next = 1e9; setOmen(run, id); omens.marks = omenCtx.start(id); }, takeCard, equipWeapon, gotoLoc: (i, seed = 7) => switchLocation(i, seed), openInventory: () => invUi.show(run, WEAPONS, equipWeapon), closeInventory: () => invUi.hide(), spinUi, skinned, fx, get ghosts() { return ghosts; }, get shrines() { return shrines; }, spawnShrine: (type, x, z) => spawnShrine(shrines, type, shrineCtx, { x, z }), useShrine: (s) => useShrine(s), giveRelic, useRelic: () => useRelic(relicSt, relicCtx), get relicSt() { return relicSt; }, coop, damage: (i, d) => damageMob(combatCtx, mobs.list[i], d, {}), VERSION, fsm, input, loop, scene, camera, renderer, get arena() { return arena; }, stats, menus, cards, mobs, orbs, get director() { return director; }, get run() { return run; }, get combat() { return combat; }, get player() { return player; }, get t() { return simTime; }, startRun, spawnChest: (x, z) => spawnChest(x, z), get bell() { return bell; }, get portal() { return portal; }, enterPortal, hazards, summonBoss, setGod: (v) => { godMode = v; }, trialsUi, dummy, trialDummy: (d) => placeDummy(d), get rewards() { return rewards; }, lighting, get skills() { return skills; }, reliq, grantXp: (n) => addXp(run, n), spawnMob: (type, x, z, opts) => mobs.spawn(type, x, z, run, rng, opts) };
window.__SAYO.blocks = blocks; window.__SAYO.hangman = hangman; window.__SAYO.im = fx.im; window.__SAYO.skillFx = skillFx; window.__SAYO.veil = veil; window.__SAYO.eyeNoise = eyeNoise; window.__SAYO.judged = judged;
Object.assign(window.__SAYO, { THREE, BOSSES, inscription, arrival, bossFace, deathMaw, startWager: (id) => beginWager(id), bossMoves: (b) => BOSS_CFG[b.def.id].moves, maxHp: () => maxHp(run), QUESTS, questKill: () => questKill(run), CARDS, OMENS, spawnShrine: (type) => spawnShrine(shrines, type, shrineCtx), takeCard, sharedKill, assignAffix });
window.__SAYO.friends = friends; window.__SAYO.menus = menus; window.__SAYO.avatar = avatar; window.__SAYO.putOn = putOn;
