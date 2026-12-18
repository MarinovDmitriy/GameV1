// Fixed-step simulation (60 Hz) + per-frame render. worldScale slows the world (Sandevistan), not the player.
export function makeLoop({ update, render, step = 1 / 60, maxFrame = 0.1 }) {
  let acc = 0, last = 0, running = false, frames = 0, fps = 0, fpsT = 0;
  const loop = {
    worldScale: 1,
    get fps() { return fps; },
    start() { running = true; last = performance.now(); requestAnimationFrame(tick); },
    stop() { running = false; },
  };
  function tick(now) {
    if (!running) return;
    const dt = Math.min(maxFrame, (now - last) / 1000); last = now;
    acc += dt;
    while (acc >= step) { update(step, step * loop.worldScale); acc -= step; }
    render(dt, acc / step);
    frames++; fpsT += dt; if (fpsT >= 0.5) { fps = frames / fpsT; frames = 0; fpsT = 0; }
    requestAnimationFrame(tick);
  }
  return loop;
}
