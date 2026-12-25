// Online co-op session: host-authoritative replication on top of net.js.
// Host runs the director, enemies, bosses, the Bell and hazards; it streams a 20 Hz binary snapshot plus reliable events.
// Each side owns its own player (movement, HP, cards, loadout); the client reports damage it deals, the host decides kills.
import { bossesOf } from '../world/bell.js';
import { strip } from '../combat/armor.js';
import { cleanName } from '../progression/profile.js';
import { makeNet, normCode } from './net.js';
import { encodeSnap, decodeSnap, encodePose, decodePose, PK_SNAP, PK_POSE } from './snapshot.js';
import { mirrorHazard } from '../enemies/hazards.js';
import { absorb } from '../enemies/affixes.js';
import { MOVE_NAMES, BOSS_CFG, PHASE2, bossForIndex } from '../enemies/bossAI.js';

export const TURN_KEY = 'lastbell.turn';
export const COOP_CREDIT_MUL = 1.5, COOP_BOSS_HP = 2, COOP_MOB_HP = 1.5;   // two players: bosses ×2 HP, every mob ×1.5
const SPAWN_KEYS = ['i', 'gen', 'type', 'x', 'y', 'z', 'yaw', 'maxHp', 'radius', 'height', 'scale', 'variant', 'accent', 'tint', 'cost', 'dmg',
  'elite', 'affix', 'eliteColor', 'custom', 'boss', 'part', 'bossId', 'headIndex', 'segIndex', 'speed', 'shieldMax', 'thief', 'arm'];
const clamp01 = (v, top) => (v > 0 ? Math.min(top, v) : 0);   // numbers off the wire
const r2 = (v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v);
// Hazards travel as plain data: functions (onBoom, getOrigin, getHome) are dropped and rebuilt from tags on the client.


// G: the game, as seen by co-op (getters and hooks supplied by main.js)
export function makeCoop(G) {
  let net = null;
  const remote = { present: false, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, hpK: 1, alive: true, firing: false, onGround: true, dash: { iframes: 0 }, remote: true };
  const sentGen = new Int32Array(512).fill(-1);
  const stOut = new Map();    // client: i → [gen, dx, dz, root] shoves / pins (the host owns movement)
  const dmgOut = new Map();   // client: i → [gen, dmg] batched hits
  const co = {
    get net() { return net; }, remote,
    active: false,        // in a co-op run
    get isHost() { return co.active && net?.role === 'host'; },
    get isClient() { return co.active && net?.role === 'client'; },
    get connected() { return !!net?.connected; },
    localBusy: false, remoteScale: 1, localDead: false, corpse: null, lastSnapT: 0, heardAt: 0, chestSeq: 0,
    status: '', onLobby: null, partner: null,   // partner: { id, name, ver } as they introduced themselves

    host() { co.leave(true); net = makeNet({ turn: loadTurn() }); wire(); net.host().then(() => G.onNet?.('hosting'), (e) => G.onNet?.('error', e)); return net; },
    join(code) { co.leave(true); net = makeNet({ turn: loadTurn() }); wire(); net.join(normCode(code)).catch((e) => G.onNet?.('error', e)); return net; },
    leave(silent = false) {
      if (net) { if (!silent && net.connected) net.send('bye', 1); net.close(); }
      net = null; co.partner = null; co.active = false; remote.present = false; remote.picking = remote.away = false; co.remoteScale = 1; co.localDead = false;
    },
    // host → both: start a run with a shared seed
    begin(difficulty, pacts = []) {
      if (!net?.connected || net.role !== 'host') return false;
      const seed = (Math.random() * 2 ** 32) >>> 0;
      net.send('start', { seed, difficulty, pacts }); co.startLocal(difficulty, seed, pacts); return true;
    },
    startLocal(difficulty, seed, pacts = []) {
      co.active = true; co.localBusy = false; co.remoteScale = 1; co.localDead = false; co.corpse = null; co.chestSeq = 0;
      remote.alive = true; remote.hpK = 1; remote.picking = remote.away = false; sentGen.fill(-1); dmgOut.clear(); stOut.clear();
      G.startRun(difficulty, seed, null, pacts);
    },
    send(type, data) { if (co.active) net?.send(type, data); },

    // ---------- per-frame (called from the sim step)
    tick(dt) {
      if (!co.active || !net?.connected) return;
      acc += dt;
      if (acc < 0.05) return;
      acc = 0;
      const P = G.player, run = G.run;
      net.sendU(encodePose({ x: P.x, y: P.y, z: P.z, yaw: P.yaw, pitch: P.pitch, hpK: run.hp / G.maxHp(), alive: !co.localDead, firing: !!G.firing, onGround: P.onGround, dashing: P.dash.t > 0, ...G.poseExtra?.() }));
      if (co.isHost) {
        flushSpawns();
        const b = G.bell.boss;
        const bs = b ? { phase: b.phase, move: b.move ? MOVE_NAMES.indexOf(b.move) : -1, mt: b.mt, intro: Math.max(0, b.intro), cx: b.cx, cz: b.cz, glaiveOut: b.glaiveOut } : null;
        net.sendU(encodeSnap(run.t, run.stage, G.dark, G.mobs.list, bs));
        if ((bellAcc += 0.05) >= 0.5) { bellAcc = 0; sendBell(); }
      } else if (stOut.size || dmgOut.size) {
        if (stOut.size) { net.send('st', [...stOut].map(([i, a]) => [i, ...a.map(r2)])); stOut.clear(); }
        net.send('d', [...dmgOut].map(([i, [gen, d, tear, flay, pen]]) => [i, gen, Math.round(d * 10) / 10, r2(tear), r2(flay), r2(pen)])); dmgOut.clear();
      }
    },
    // client: report a hit on an enemy (combatCtx.remoteHit)
    remoteHit(m, dmg, hide = {}) {
      let e = dmgOut.get(m.i); if (!e || e[0] !== m.gen) dmgOut.set(m.i, e = [m.gen, 0, 0, 0, 0]);
      e[1] += dmg; e[2] += hide.tear ?? 0; e[3] = Math.max(e[3], hide.flay ?? 0); e[4] = Math.max(e[4], hide.pen ?? 0);   // damage as it left the barrel + what it does to the hide
    },
    remoteStatus(m, dx, dz, root) { stOut.set(m.i, [m.gen, dx, dz, root]); },
    // host: a kill made by the host player (after world effects)
    hostKilled(m) { co.send('k', killMsg(m, 'h')); },
    flushSpawns,
    sendBell,
    // tells the partner what this hunter is doing: 'cards' (cards or 777), true (menu, inventory), false. Nothing stops the world.
    setBusy(b) { if (b !== co.localBusy) { co.localBusy = b; co.send('busy', b); } },
    setScale(k) { co.send('sande', k); },
    // nearest living player for an enemy (host)
    targetFor(m, P) {
      const pa = !co.localDead, ra = remote.present && remote.alive;
      if (!ra) return P; if (!pa) return remote;
      return (P.x - m.x) ** 2 + (P.z - m.z) ** 2 <= (remote.x - m.x) ** 2 + (remote.z - m.z) ** 2 ? P : remote;
    },
    bossTarget(P, t) {
      const pa = !co.localDead, ra = remote.present && remote.alive;
      if (!ra) return P; if (!pa) return remote;
      return Math.floor(t / 9) % 2 ? remote : P;   // bosses switch prey every 9 s
    },
    targets(P) { return remote.present && remote.alive ? (co.localDead ? [remote] : [P, remote]) : [P]; },
  };
  let acc = 0, bellAcc = 0;

  co.turn = () => loadTurn();
  function loadTurn() { try { return JSON.parse(localStorage.getItem(TURN_KEY) || 'null'); } catch { return null; } }
  function killMsg(m, by) { return { i: m.i, gen: m.gen, by, x: r2(m.x), y: r2(m.y), z: r2(m.z), cost: m.cost, type: m.type, elite: m.elite ?? null }; }
  function flushSpawns() {
    for (const m of G.mobs.list) {
      if (!m.active || m.state === 'dead' || sentGen[m.i] === m.gen) continue;
      sentGen[m.i] = m.gen;
      const o = {}; for (const k of SPAWN_KEYS) if (m[k] !== undefined && m[k] !== null) o[k] = r2(m[k]);
      if (m.linkTo) o.linkTo = m.linkTo.i;
      o.hp = r2(m.hp); o.state = m.state;
      net.send('sp', o);
    }
  }
  function sendBell() {
    const b = G.bell; net.send('bell', { phase: b.phase, x: r2(b.x), y: r2(b.y), z: r2(b.z), t: r2(b.t), holdT: r2(b.holdT), bossIndex: b.bossIndex, toll: r2(b.toll), rung: b.rung, here: b.here, grand: b.grand, hides: bossesOf(b).map((o) => [o.m.i, r2(o.m.torn ?? 0), r2(o.m.flay ?? 0)]) });
  }

  // ---------- receiving
  function wire() {
    const n = net, on = (type, fn) => n.on(type, (d) => { if (net === n) fn(d); });   // ignore a closed session's stragglers
    on('connected', () => { co.status = 'connected'; n.send('who', G.whoAmI?.() ?? {}); G.onNet?.('connected'); });
    on('disconnected', (why) => { const was = co.active; co.active = false; co.partner = null; /* not in 'connected': that waits for both channels, and the name may come by the first of them before it */ remote.present = false; remote.picking = remote.away = false; co.remoteScale = 1; G.onNet?.('lost', { was, why }); });
    on('u', (buf) => {
      const kind = new DataView(buf).getUint8(0);
      if (kind === PK_POSE) { Object.assign(remote, decodePose(buf)); remote.n = ((remote.n ?? 0) + 1) & 0xffff; remote.present = co.active; }
      else if (kind === PK_SNAP && n.role === 'client' && co.active) applySnap(decodeSnap(buf));
    });
    on('start', ({ seed, difficulty, pacts }) => { if (n.role === 'client') co.startLocal(difficulty, seed, Array.isArray(pacts) ? pacts : []); });
    on('bye', () => { const was = co.active; co.active = false; remote.present = false; remote.picking = remote.away = false; co.remoteScale = 1; G.onNet?.('left', { was }); });
    on('who', (w) => { if (w && typeof w === 'object') { co.partner = { id: String(w.id ?? '').slice(0, 8), name: cleanName(w.name) || 'Hunter', ver: String(w.ver ?? '').replace(/[^0-9.]/g, '').slice(0, 9) }; G.onNet?.('who'); } });
    on('busy', (b) => { remote.picking = b === 'cards'; remote.away = b === true; });
    on('sande', (k) => { co.remoteScale = +k || 1; G.applyScale(); });
    on('hit', ({ dmg, by }) => { if (co.active) G.hurtLocal(dmg, by); });
    on('fx', (a) => { if (co.active) G.netFx(a); });
    on('over', () => { if (co.active) G.gameOver(); });
    on('clear', () => { if (co.active) G.clientClear(); });
    // host side
    on('d', (list) => {
      if (!co.isHost) return;
      for (const [i, gen, dmg, tear, flay, pen] of list) {
        let m = G.mobs.list[i]; if (!m || m.gen !== gen) continue;
        if (m.linkTo) m = m.linkTo;
        if (!m.active || m.state === 'dead' || m.invuln || !(dmg > 0)) continue;
        if (strip(m, clamp01(tear, 1e4), clamp01(flay, 1))) G.bare?.(m);
        const d = absorb(m, dmg, remote, clamp01(pen, 1)); m.hp -= d; m.hitFlash = 1; G.run.lastCombat = G.run.t;
        if (m.hp <= 0) { G.mobs.kill(m); G.sharedKill(m); n.send('k', killMsg(m, 'c')); }
      }
    });
    on('st', (list) => { if (co.isHost) for (const [i, gen, dx, dz, root] of list) { const m = G.mobs.list[i]; if (m?.active && m.gen === gen && m.state !== 'dead') G.shove(m, +dx || 0, +dz || 0, Math.min(3, +root || 0)); } });
    on('rite', (r) => { if (co.isClient) G.netRite(r); });
    on('quest', (q) => { if (co.isClient) G.netQuest(q); });
    on('questEnd', (e) => { if (co.isClient) G.netQuestEnd(e); });
    on('wager', () => { if (co.isClient) G.netWager(); });
    on('pact', (id) => { if (co.isClient) G.netPact(id); });
    on('pm', ([i, mv, phase]) => { if (co.isClient) G.packMove(i, mv >= 0 ? MOVE_NAMES[mv] : null, phase); });
    on('omen', ({ id, t }) => { if (co.isClient) G.netOmen(id, t); });
    on('claim', (id) => { if (co.isHost) G.claimChest(id); });
    on('raise', () => G.raised());
    on('tested', () => G.tested());
    on('ring', () => { if (co.isHost) G.ringFromRemote(); });
    on('dead', (d) => { remote.alive = !d; co.corpse = d && Number.isFinite(d.x) ? { x: d.x, y: d.y, z: d.z } : null; if (co.isHost) G.checkWipe(); });
    // client side
    on('sp', (o) => {
      if (!co.isClient) return;
      const { linkTo, ...p } = o;
      const m = G.mobs.setRemote(o.i, p);
      if (m) { m.netAge = 0; m.linkTo = linkTo !== undefined ? G.mobs.list[linkTo] : null; }
    });
    on('k', (k) => {
      if (!co.isClient) return;
      const m = G.mobs.list[k.i];
      const live = m && m.active && m.gen === k.gen;
      const e = live ? m : { ...k, height: 1.6, radius: 0.5 };
      Object.assign(e, { x: k.x, y: k.y, z: k.z });
      if (live && m.state !== 'dead') G.mobs.kill(m);
      G.clientKill(e, k.by === 'c', k.cost);
    });
    on('hz', ({ kind, o }) => { if (co.isClient) mirrorHazard(G.hazards, kind, o, G.originOf); });
    on('hzx', (id) => { const h = G.hazards; const i = h.projs.findIndex((p) => p.id === id); if (i >= 0) h.projs.splice(i, 1); });
    on('xp', (v) => G.remoteXp?.(+v));
    on('c+', (c) => { if (co.isClient) G.spawnChestNet(c); });
    on('c-', ({ id, by }) => G.chestOpened(id, by === (n.role === 'host' ? 'h' : 'c')));
    on('bell', (b) => { if (co.isClient) G.applyBell(b); });
    on('boss', (b) => { if (co.isClient) G.clientBoss(b); });
    on('sh+', (s) => { if (co.isClient) G.shrineAdd(s); });
    on('shs', (s) => { if (co.isClient) G.shrineState(s); });
    on('shu', (u) => { if (co.isHost) G.shrineUse(u); });
    on('portal', () => { if (co.isHost) G.enterPortal(); });
    on('loc', ({ i, seed }) => { if (co.isClient) G.switchLocation(i, seed); });
  }

  function applySnap(s) {
    co.lastSnapT = s.t; co.heardAt = performance.now();
    const run = G.run, mobs = G.mobs;
    run.t = s.t; run.stage = s.stage; G.setDark(s.dark);
    const seen = new Uint8Array(mobs.list.length);
    for (const e of s.mobs) {
      const m = mobs.list[e.i]; if (!m?.active) continue;
      seen[e.i] = 1;
      if (m.state === 'dead') continue;   // only a spawn event brings a slot back
      m.tx = e.x; m.ty = e.y; m.tz = e.z; m.tyaw = e.yaw; m.hp = e.hpK * m.maxHp; m.shield = e.shieldK * (m.shieldMax ?? 0);
      m.hidden = e.hidden; m.invuln = e.invuln; if (e.flash) m.hitFlash = Math.max(m.hitFlash, 0.6);
      if (e.aimX !== undefined) { m.aimX = e.aimX; m.aimY = e.aimY; m.aimZ = e.aimZ; }
      if (e.state !== m.state) { if (e.state === 'dead') mobs.kill(m); else { m.state = e.state; m.t = 0; } }
    }
    for (const m of mobs.list) if (m.active && !seen[m.i] && m.state !== 'dead' && (m.netAge ?? 0) > 0.6) mobs.release(m);
    const b = G.bell.boss;
    if (b && s.boss) { if (s.boss.phase === 2 && b.phase === 1) b.redT = s.t; b.turn = b.redT !== undefined ? Math.max(0, PHASE2.turn - (s.t - b.redT)) : 0; b.phase = s.boss.phase; b.move = s.boss.move >= 0 ? MOVE_NAMES[s.boss.move] : null; b.mt = s.boss.mt; b.intro = s.boss.intro; b.cx = s.boss.cx; b.cz = s.boss.cz; b.glaiveOut = s.boss.glaiveOut; }
  }
  return co;
}

// Client copy of the host's boss: just enough state for bossRender, the HUD and hazard origins.
export function shadowBoss(mobs, { index, m, parts }) {
  const def = bossForIndex(index), cfg = BOSS_CFG[def.id];
  return { def, cfg, m: mobs.list[m], parts: parts.map((i) => mobs.list[i]), t: 0, move: null, mt: 0, mv: {}, phase: 1, intro: 1.6, cx: mobs.list[m].x, cz: mobs.list[m].z, glaiveOut: false, shadow: true };
}
