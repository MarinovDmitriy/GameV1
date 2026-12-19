// Lifesteal feedback: crimson wisps fly from the cut to the vitality bar, which pulses on arrival.
// DOM only (pooled), no per-frame allocation beyond the Web Animations the browser owns.
export function makeHealFx() {
  if (typeof document === 'undefined') return { spawn() {} };
  const layer = document.createElement('div');
  layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:6;overflow:hidden';
  document.body.appendChild(layer);
  const pool = [];
  for (let i = 0; i < 14; i++) {
    const d = document.createElement('div');
    d.style.cssText = 'position:absolute;left:0;top:0;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;opacity:0;'
      + 'background:radial-gradient(circle,#fff 0 18%,#ff4058 40%,rgba(160,0,24,0) 72%);box-shadow:0 0 12px 4px rgba(255,30,60,.55);mix-blend-mode:screen';
    layer.appendChild(d); pool.push(d);
  }
  let next = 0, lastT = 0, pulseT = 0;
  const target = () => {
    const bar = document.querySelector('#hud .hp .bar');
    if (!bar) return { x: 160, y: 46, bar: null };
    const r = bar.getBoundingClientRect(), f = document.querySelector('#hud .hp .f');
    const fw = f ? f.getBoundingClientRect().width : r.width * 0.5;
    return { x: r.left + Math.max(8, fw), y: r.top + r.height / 2, bar };
  };
  return {
    /** amount healed, screen point of the cut */
    spawn(amount, sx, sy) {
      const now = performance.now();
      if (now - lastT < 45) return;           // daggers: don't flood
      lastT = now;
      const { x, y, bar } = target(), n = amount > 8 ? 3 : amount > 3 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const d = pool[next]; next = (next + 1) % pool.length;
        const s = 0.8 + Math.min(1.4, amount / 10), mx = (sx + x) / 2 + (Math.random() - 0.5) * 160, my = Math.min(sy, y) - 60 - Math.random() * 80;
        d.animate([
          { transform: `translate(${sx}px,${sy}px) scale(${s * 0.4})`, opacity: 0 },
          { transform: `translate(${sx + (Math.random() - 0.5) * 40}px,${sy - 20}px) scale(${s})`, opacity: 1, offset: 0.15 },
          { transform: `translate(${mx}px,${my}px) scale(${s * 0.9})`, opacity: 0.95, offset: 0.55 },
          { transform: `translate(${x}px,${y}px) scale(${s * 0.5})`, opacity: 0.2 },
        ], { duration: 520 + i * 70, easing: 'cubic-bezier(.4,.0,.6,1)', delay: i * 40 });
      }
      if (bar && now - pulseT > 160) {
        pulseT = now;
        bar.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(2.2) drop-shadow(0 0 6px #ff3050)' }, { filter: 'brightness(1)' }], { duration: 380, delay: 480 });
      }
    },
  };
}
