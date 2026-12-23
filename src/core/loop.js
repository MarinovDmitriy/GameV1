// Fixed-step simulation (60 Hz) + per-frame render. worldScale slows the world (Sandevistan), not the player.
export function makeLoop({ update, render, onError = null, step = 1 / 60, maxFrame = 0.1 }) {
  let acc = 0, last = 0, running = false, frames = 0, fps = 0, fpsT = 0, due = 0;
  const loop = {
    worldScale: 1, cap: 0,
    get fps() { return fps; },
    resetFps() { frames = 0; fpsT = 0; },
    start() { running = true; last = performance.now(); requestAnimationFrame(tick); },
    stop() { running = false; },
    /** One frame of the world without drawing it: a co-op host in a hidden tab gets no animation frames, but the partner is still fighting. */
    pump() { if (!running) return; const now = performance.now(), dt = Math.min(maxFrame, (now - last) / 1000); last = now; acc += dt; try { while (acc >= step) { update(step, step * loop.worldScale); acc -= step; } } catch (e) { acc = 0; if (onError) onError(e); else throw e; } },
  };
  // one bad frame must not stop the game: the next one is asked for whatever happens in this one
  function tick(now) {
    if (!running) return;
    try { frame(now); } catch (e) { acc = 0; if (onError) onError(e); else throw e; } finally { if (running) requestAnimationFrame(tick); }
  }
  function frame(now) {
    // FPS limit: skip this refresh. `due` keeps the average on the limit even when the screen is not a multiple of it (60 on a 90 or 144 Hz panel)
    if (loop.cap) { const p = 1000 / loop.cap; if (now < due - 1.5) return; due = due > now - p ? due + p : now + p; }
    const dt = Math.min(maxFrame, (now - last) / 1000); last = now;
    acc += dt;
    while (acc >= step) { update(step, step * loop.worldScale); acc -= step; }
    render(dt, acc / step, now);
    frames++; fpsT += dt; if (fpsT >= 0.5) { fps = frames / fpsT; frames = 0; fpsT = 0; }
  }
  return loop;
}
