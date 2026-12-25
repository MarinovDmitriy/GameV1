// Unified action layer. Gameplay reads only `input.state`, never devices.
// Modes: 'gamepad' | 'kbm' | 'touch' (Settings). On a phone the last thing touched wins: a pad press takes over from the screen, a finger
// takes over when there is no pad.
import { INPUT, PLAYER } from '../data/balance.js';
import { radialDeadzone, lookCurve, makeDoubleTap, makeChord } from './stick.js';

// Standard Gamepad mapping indices (DualSense in Chrome/Edge/Firefox)
export const PAD = { CROSS: 0, CIRCLE: 1, SQUARE: 2, TRIANGLE: 3, L1: 4, R1: 5, L2: 6, R2: 7, SHARE: 8, OPTIONS: 9, L3: 10, R3: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15, PS: 16, PAD: 17 };

export function makeInput(canvas) {
  const st = {
    mode: 'gamepad', padConnected: false, sensitivity: 1,
    move: [0, 0], look: [0, 0],            // look: rad/s for pad, accumulated delta for mouse
    fire: false, jump: false, jumpHeld: false, dash: false, wave: false, sande: false,
    cycle: false, slot: 0, reload: false, inventory: false, relic: false, interact: false, use: false, pause: false, confirm: false, back: false, nav: [0, 0],
    anyPressed: false, padBlocked: false,
  };
  const keys = new Set(); let mouseDX = 0, mouseDY = 0, mouseDown = false, wheelDelta = 0;
  const prevPad = []; const tapL1 = makeDoubleTap(PLAYER.dash.doubleTapMs);
  const chord = makeChord(INPUT.chordMs);
  let navCooldown = 0;

  // a tap shorter than one frame still counts: the release waits until a poll has seen the press
  const unseen = new Set(), lift = new Set(); let click = 0;   // click: 1 = pressed since the last poll, 2 = and already released
  addEventListener('keydown', (e) => { if (!keys.has(e.code)) unseen.add(e.code); lift.delete(e.code); keys.add(e.code); st.anyPressed = true; });
  addEventListener('keyup', (e) => { if (unseen.has(e.code)) lift.add(e.code); else keys.delete(e.code); });
  addEventListener('blur', () => { keys.clear(); unseen.clear(); lift.clear(); });
  canvas.addEventListener('mousedown', () => { mouseDown = true; click = 1; if (st.mode === 'kbm' && document.pointerLockElement !== canvas) canvas.requestPointerLock?.(); });
  addEventListener('mouseup', () => { if (click === 1) click = 2; else mouseDown = false; });
  addEventListener('wheel', (e) => { if (document.pointerLockElement === canvas) wheelDelta += e.deltaY; }, { passive: true });
  addEventListener('keydown', (e) => { if (e.code === 'Tab' || (e.code === 'Space' && document.pointerLockElement === canvas)) e.preventDefault(); });   // Tab must never move focus out (blur would eat the key)
  addEventListener('mousedown', () => { st.anyPressed = true; });
  addEventListener('mousemove', (e) => { if (document.pointerLockElement === canvas) { mouseDX += e.movementX; mouseDY += e.movementY; } });
  addEventListener('gamepadconnected', () => { st.padConnected = true; });
  addEventListener('gamepaddisconnected', () => { st.padConnected = !!getPad(); });

  // Sandboxed viewers (e.g. in-app file previews, some iframes) forbid the Gamepad API and getGamepads() throws.
  function getPad() {
    if (st.padBlocked) return null;
    try { return [...(navigator.getGamepads?.() ?? [])].find((p) => p && p.connected) ?? null; }
    catch { st.padBlocked = true; return null; }
  }

  // ---- the screen (touch.js), handed over once the HUD exists
  let screen = null; const phone = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches; st.touched = false;
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') st.touched = true; }, { capture: true, passive: true });

  function poll(dt) {
    read(dt);
    unseen.clear(); for (const c of lift) keys.delete(c); lift.clear(); if (click === 2) mouseDown = false; click = 0;
  }
  function read(dt) {
    const t = performance.now();
    for (const k of ['jump', 'dash', 'wave', 'sande', 'cycle', 'inventory', 'relic', 'look2', 'interact', 'pause', 'confirm', 'back']) st[k] = false;
    st.nav = [0, 0]; st.slot = 0; st.reload = false;
    const pad = getPad(); st.padConnected = !!pad;
    const btn = (i) => !!pad?.buttons[i]?.pressed;
    const edge = (i) => btn(i) && !prevPad[i];
    if (pad && pad.buttons.some((b) => b.pressed)) { st.anyPressed = true; st.touched = false; if (st.mode === 'touch') st.mode = 'gamepad'; }
    if (phone && st.touched && !pad && st.mode !== 'touch') st.mode = 'touch';

    if (st.mode === 'gamepad' && pad) {
      st.move = radialDeadzone(pad.axes[0] ?? 0, -(pad.axes[1] ?? 0), INPUT.deadzone);
      const [lx, ly] = lookCurve(...radialDeadzone(pad.axes[2] ?? 0, pad.axes[3] ?? 0, INPUT.deadzone), INPUT.lookCurve);
      st.look = [lx * INPUT.lookSpeedYaw * st.sensitivity * dt, ly * INPUT.lookSpeedPitch * st.sensitivity * dt];
      st.fire = (pad.buttons[PAD.R2]?.value ?? 0) > 0.35;
      st.jump = edge(PAD.CROSS); st.jumpHeld = btn(PAD.CROSS);
      const c = chord(btn(PAD.L1), btn(PAD.R1), t);
      if (c.chord) st.sande = true;
      if (c.b) st.wave = true;
      if (edge(PAD.L1) && tapL1(true, t)) st.dash = true;   // double-tap L1, chord-safe: chord resets via timing
      st.cycle = edge(PAD.TRIANGLE); st.interact = edge(PAD.SQUARE); st.use = btn(PAD.SQUARE); st.inventory = edge(PAD.PAD) || edge(PAD.UP); st.relic = edge(PAD.L2); st.look2 = edge(PAD.DOWN);
      st.pause = edge(PAD.OPTIONS); st.confirm = edge(PAD.CROSS); st.back = edge(PAD.CIRCLE);
      const nx = (btn(PAD.RIGHT) ? 1 : 0) - (btn(PAD.LEFT) ? 1 : 0) || Math.round(st.move[0]);
      const ny = (btn(PAD.DOWN) ? 1 : 0) - (btn(PAD.UP) ? 1 : 0) || -Math.round(st.move[1]);
      navCooldown -= dt;
      if ((nx || ny) && navCooldown <= 0) { st.nav = [nx, ny]; navCooldown = 0.18; }
      if (!nx && !ny) navCooldown = 0;
    } else if (st.mode === 'kbm') {
      const k = (c) => keys.has(c);
      st.move = radialDeadzone((k('KeyD') ? 1 : 0) - (k('KeyA') ? 1 : 0), (k('KeyW') ? 1 : 0) - (k('KeyS') ? 1 : 0), 0);
      let wheel = false; if (wheelDelta) { wheel = true; wheelDelta = 0; }
      st.look = [mouseDX * 0.0022 * st.sensitivity, mouseDY * 0.0022 * st.sensitivity]; mouseDX = mouseDY = 0;
      st.fire = mouseDown;
      const space = once('Space'), esc = once('Escape');   // read each key edge once, share it
      st.jump = space; st.jumpHeld = k('Space');
      st.dash = once('ShiftLeft') || once('ShiftRight');   // KB+M: single Shift (double-tap is for the pad's L1)
      st.wave = once('KeyE'); st.sande = once('KeyQ'); st.cycle = once('KeyX') || wheel; st.reload = once('KeyR'); st.slot = once('Digit1') ? 1 : once('Digit2') ? 2 : 0; st.inventory = once('Tab') || once('KeyI'); st.relic = once('KeyG'); st.look2 = once('KeyV');
      st.interact = once('KeyF'); st.use = keys.has('KeyF'); st.pause = esc; st.confirm = once('Enter') || space; st.back = esc;
      const nx = (k('ArrowRight') || k('KeyD') ? 1 : 0) - (k('ArrowLeft') || k('KeyA') ? 1 : 0);
      const ny = (k('ArrowDown') || k('KeyS') ? 1 : 0) - (k('ArrowUp') || k('KeyW') ? 1 : 0);
      navCooldown -= dt;
      if ((nx || ny) && navCooldown <= 0) { st.nav = [nx, ny]; navCooldown = 0.18; }
      if (!nx && !ny) navCooldown = 0;
    }
    else if (st.mode === 'touch') screen?.read(st, st.held);
    if (pad) pad.buttons.forEach((b, i) => { prevPad[i] = b.pressed; });
  }
  const seen = new Set();
  function once(code) { if (keys.has(code)) { if (seen.has(code)) return false; seen.add(code); return true; } seen.delete(code); return false; }

  /** Mouse travel not yet taken by a simulation step, in radians: the camera shows it at once. */
  const pending = () => (st.mode === 'kbm' ? [mouseDX * 0.0022 * st.sensitivity, mouseDY * 0.0022 * st.sensitivity] : st.mode === 'touch' ? screen?.pending(st.sensitivity) ?? null : null);
  return { state: st, poll, getPad, pending, setScreen(s) { screen = s; } };
}
