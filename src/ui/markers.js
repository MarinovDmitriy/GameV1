// Way-signs: small glyphs with a distance over places worth walking to; off screen they wait at the edge.
import { SERIF } from './fonts.js';
const N = 8;
export function makeMarkers(root) {
  const s = document.createElement('style');
  s.textContent = `.wsign{position:absolute;left:0;top:0;pointer-events:none;text-align:center;font:600 10px/1.2 ${SERIF};letter-spacing:.14em;color:var(--c);text-shadow:0 0 4px #000,0 1px 2px #000;display:none;will-change:transform}.wsign b{display:block;font-size:19px;line-height:1;filter:drop-shadow(0 0 6px var(--c))}#hud.cine .wsign{opacity:0}`;
  document.head.appendChild(s);
  const els = Array.from({ length: N }, () => { const el = document.createElement('div'); el.className = 'wsign'; el.innerHTML = '<b></b><span></span>'; root.appendChild(el); return { el, b: el.firstChild, t: el.lastChild, on: false, key: '', d: -1 }; });
  return {
    update(list, project, P) {
      els.forEach((e, i) => {
        const o = list[i]; if (!o) { if (e.on) { e.on = false; e.el.style.display = 'none'; } return; }
        const [x, y, z, sign, color] = o, p = project(x, y, z), W = innerWidth, H = innerHeight; let sx = p.x, sy = p.y;
        if (!p.vis) { const cx = W / 2, cy = H / 2, dx = p.behind ? cx - sx : sx - cx, dy = p.behind ? cy - sy : sy - cy, k = Math.min((cx - 46) / Math.abs(dx || 1), (cy - 120) / Math.abs(dy || 1)); sx = cx + dx * k; sy = cy + dy * k; }
        if (!e.on) { e.on = true; e.el.style.display = 'block'; }
        const key = sign + color; if (key !== e.key) { e.key = key; e.b.textContent = sign; e.el.style.setProperty('--c', color); }
        const d = Math.round(Math.hypot(x - P.x, z - P.z)); if (d !== e.d) { e.d = d; e.t.textContent = `${d} M`; }
        e.el.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) translate(-50%,-50%)`; e.el.style.opacity = d < 4 ? 0.25 : p.vis ? 0.95 : 0.7;
      });
    },
  };
}
