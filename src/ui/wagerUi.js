// The Grinning Mask on screen: its outline swells out of the dark over the whole view, then shrinks to a sign over the count of the dead.
import { SERIF, BOOK } from './fonts.js';
// horned crown, bat-wing temples, slit eyes with upright pupils, a grin full of teeth
export const GRIN = `<svg viewBox="0 0 200 240" fill="none" stroke-linejoin="round" stroke-linecap="round">
<path class="o" d="M100 8l9 22 14-9 2 17c14-3 25-12 31-28 14 9 26 27 28 48-8-4-14-3-19 2 6 9 8 20 6 31-5-4-9-4-13-1 4 43-13 92-58 134-45-42-62-91-58-134-4-3-8-3-13 1-2-11 0-22 6-31-5-5-11-6-19-2 2-21 14-39 28-48 6 16 17 25 31 28l2-17 14 9z"/>
<path class="o" d="M100 36l8 14-8 20-8-20z"/><path class="t" d="M44 62c18 0 38 10 47 26M156 62c-18 0-38 10-47 26M100 74v52M91 128c5 5 13 5 18 0M58 46l-6 14M142 46l6 14M52 140c4 26 16 48 34 66M148 140c-4 26-16 48-34 66"/>
<path class="e" d="M44 92c16-6 34 0 46 20-18 9-38 3-46-20zM156 92c-16-6-34 0-46 20 18 9 38 3 46-20z"/>
<path class="p" d="M68 91c4 7 4 17 0 25-4-8-4-18 0-25zM132 91c4 7 4 17 0 25-4-8-4-18 0-25z"/>
<path class="m" d="M40 134c14 12 38 18 60 18s46-6 60-18c-4 30-28 54-60 54s-56-24-60-54z"/>
<path class="m" d="M52 142l5 17 9-12 6 20 9-17 7 21 12-20 12 20 7-21 9 17 6-20 9 12 5-17M60 169l9-7 7 14 9-9 7 16 8-13 8 13 7-16 9 9 7-14 9 7"/></svg>`;
const CSS = `
#wgBig{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,rgba(20,0,6,.15) 20%,rgba(10,0,4,.8))}
#wgBig>div{text-align:center;color:#ffd9c8;font:700 clamp(20px,4.6vh,38px)/1.15 ${SERIF};letter-spacing:.16em;text-shadow:0 0 14px #000,0 2px 0 #000}#wgBig p{margin:6px 0 0;font:italic 500 clamp(14px,2.7vh,22px)/1.3 ${BOOK};letter-spacing:.03em;color:#f0dcc4}
#wgBig svg{display:block;margin:0 auto 1vh;height:min(60vh,60vw);filter:drop-shadow(0 0 14px rgba(255,20,50,.55))}
.wg .o,.wg .t{stroke:#ff3a4c}.wg .o{stroke-width:2.6}.wg .t{stroke-width:1.3;opacity:.75}.wg .e{stroke:#ff5a5a;stroke-width:2;fill:rgba(255,30,40,.3)}.wg .p{fill:#ffe6a8}.wg .m{stroke:#ff5a62;stroke-width:2.2;fill:rgba(120,0,14,.22)}
#wgBig.on{animation:wgIn 3.6s ease-out both}#wgBig.on .m{transform-origin:100px 134px;animation:wgGrin 3.6s ease-out both}
@keyframes wgIn{0%{opacity:0;transform:scale(.72)}16%{opacity:1;transform:scale(1)}70%{opacity:.95;transform:scale(1.05)}100%{opacity:0;transform:scale(.3) translateY(-90vh)}}
@keyframes wgGrin{0%,24%{transform:scale(.55,.12)}42%,100%{transform:none}}
#wg{position:absolute;left:50%;top:max(12%,84px);transform:translateX(-50%);display:none;align-items:center;gap:12px;pointer-events:none;white-space:nowrap;text-shadow:0 0 6px #000,0 1px 2px #000}#wg.on{display:flex}
#wg svg{height:clamp(52px,10vh,74px);filter:drop-shadow(0 0 5px rgba(255,20,40,.8))}#wg .o{stroke-width:7}#wg .t{display:none}#wg .e{stroke-width:4;fill:#ff3a4c}#wg .m{stroke-width:5}#wg .m+.m{stroke-width:3.5}#wg .wn{font:700 clamp(12px,2vh,16px)/1 ${SERIF};letter-spacing:.18em;color:#ffb0a8}#wg .wd{font:italic 500 clamp(12px,1.9vh,15px)/1.3 ${BOOK};color:#e8dcc6}
#wg .wb{height:5px;width:clamp(170px,22vw,260px);background:#0009;box-shadow:0 0 0 1px #6a1a22;margin:5px 0 4px}#wg .wb i{display:block;height:100%;width:0;background:linear-gradient(90deg,#8e0e1c,#ff4a52)}
#wg .wc{display:flex;justify-content:space-between;font:600 11px/1 ${SERIF};letter-spacing:.1em;color:#d8b89a}#wg.late .tm{color:#ff4a52}
#hud.cine #wg{opacity:0}`;
export function makeWagerUi(root) {
  const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
  const big = document.createElement('div'), el = document.createElement('div'); big.id = 'wgBig'; el.id = 'wg'; big.className = el.className = 'wg'; big.innerHTML = `<div>${GRIN}<span></span><p></p></div>`;
  el.innerHTML = `${GRIN}<div><div class="wn">THE GRINNING MASK</div><div class="wd"></div><div class="wb"><i></i></div><div class="wc"><span class="n"></span><span class="tm"></span></div></div>`; root.append(big, el);
  const q = (k) => el.querySelector(k), d = q('.wd'), bar = q('.wb i'), n = q('.n'), tm = q('.tm'); let key = '', cls = '', shown = 0;
  return {
    grin(title, text) { big.querySelector('span').textContent = title; big.querySelector('p').textContent = text; shown = performance.now() + 3300; big.classList.remove('on'); void big.offsetWidth; big.classList.add('on'); },
    reset() { shown = 0; big.classList.remove('on'); },
    update(W, name) {
      const c = W && performance.now() > shown ? `wg on${W.t < 15 ? ' late' : ''}` : 'wg'; if (c !== cls) el.className = cls = c; if (!W) return;
      const t = Math.max(0, Math.ceil(W.t)), k = `${W.id}|${W.n}|${t}`; if (k === key) return; key = k;
      d.textContent = W.fresh ? `Feed it with ${name}. Live, and the gun is yours` : `Feed it with ${name}. Live, and a reliquary rises`;
      bar.style.width = `${Math.min(100, W.n / W.need * 100).toFixed(1)}%`; n.textContent = `${W.n} / ${W.need}`; tm.textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
    },
  };
}
