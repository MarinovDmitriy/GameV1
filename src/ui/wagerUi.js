// The Grinning Mask on screen: its outline swells out of the dark over the whole view, then shrinks to a sign over the count of the dead.
import { SERIF, BOOK } from './fonts.js';
import { CARDS } from '../data/cards.js';
import calm from '../assets/faces/mask_calm.webp';
import grin from '../assets/faces/mask_grin.webp';
const CSS = `
#wgBig{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,rgba(6,0,3,.82) 25%,rgba(3,0,2,.96))}
#wgBig>div{text-align:center;color:#ffd9c8;font:700 clamp(20px,4.6vh,38px)/1.15 ${SERIF};letter-spacing:.16em;text-shadow:0 0 14px #000,0 2px 0 #000}#wgBig p{margin:6px 0 0;font:italic 500 clamp(14px,2.7vh,22px)/1.3 ${BOOK};letter-spacing:.03em;color:#f0dcc4}
#wgBig .f{position:relative;height:min(70vh,66vw);aspect-ratio:.794;margin:0 auto 1vh}#wgBig img{position:absolute;inset:0;width:100%;height:100%}
#wgBig.on{animation:wgIn 3.8s linear both}#wgBig.on .f{animation:wgF 3.8s linear both}#wgBig.on .a{animation:wgA 3.8s step-end both}#wgBig.on .b{animation:wgB 3.8s step-end both}#wgBig.on span,#wgBig.on p{animation:wgT 3.8s linear both}
@keyframes wgIn{0%{opacity:0}14%,84%{opacity:1}100%{opacity:0}}
@keyframes wgF{0%{transform:scale(.8)}38%{transform:scale(.9)}40%{transform:scale(1.04) rotate(-1deg)}43%{transform:scale(1) rotate(.8deg)}45%{transform:scale(1.02)}84%{transform:scale(1.07)}100%{transform:scale(1.9)}}
@keyframes wgA{0%{opacity:1}29%{opacity:0}31%{opacity:1}36%{opacity:0}37%{opacity:1}39%,100%{opacity:0}}
@keyframes wgB{0%{opacity:0}29%{opacity:1}31%{opacity:0}36%{opacity:1}37%{opacity:0}39%,100%{opacity:1}}
@keyframes wgT{0%,42%{opacity:0}48%,84%{opacity:1}96%,100%{opacity:0}}
#wg{position:absolute;left:50%;top:max(12.5%,92px);transform:translateX(-50%);display:none;align-items:center;gap:12px;pointer-events:none;white-space:nowrap;text-shadow:0 0 6px #000,0 1px 2px #000}#wg.on{display:flex}
#wg img{height:clamp(58px,12vh,92px);margin:-8px 0}#wg .wn{font:700 clamp(12px,2vh,16px)/1 ${SERIF};letter-spacing:.18em;color:#ffb0a8}#wg .wd{font:italic 500 clamp(12px,1.9vh,15px)/1.3 ${BOOK};color:#e8dcc6}
#wg .wb{height:5px;width:clamp(170px,22vw,260px);background:#0009;box-shadow:0 0 0 1px #6a1a22;margin:5px 0 4px}#wg .wb i{display:block;height:100%;width:0;background:linear-gradient(90deg,#8e0e1c,#ff4a52)}
#wg .wc{display:flex;justify-content:space-between;font:600 11px/1 ${SERIF};letter-spacing:.1em;color:#d8b89a}#wg.late .tm{color:#ff4a52}
#wg .wo{font:600 9.5px/1.35 ${SERIF};letter-spacing:.06em;color:#d98a84;margin-top:5px;max-width:300px;white-space:normal}#wg .wo:empty{display:none}
#hud.cine #wg{opacity:0}`;
export function makeWagerUi(root) {
  const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
  const big = document.createElement('div'), el = document.createElement('div'); big.id = 'wgBig'; el.id = 'wg'; big.className = el.className = 'wg'; big.innerHTML = `<div><div class="f"><img class="a" src="${calm}" alt=""><img class="b" src="${grin}" alt=""></div><span></span><p></p></div>`;
  el.innerHTML = `<img src="${grin}" alt=""><div><div class="wn">THE GRINNING MASK</div><div class="wd"></div><div class="wb"><i></i></div><div class="wc"><span class="n"></span><span class="tm"></span></div><div class="wo"></div></div>`; root.append(big, el);
  const q = (k) => el.querySelector(k), d = q('.wd'), bar = q('.wb i'), wo = q('.wo'), n = q('.n'), tm = q('.tm'); let key = '', cls = '', shown = 0;
  return {
    grin(title, text) { big.querySelector('span').textContent = title; big.querySelector('p').textContent = text; shown = performance.now() + 3600; big.classList.remove('on'); void big.offsetWidth; big.classList.add('on'); },
    reset() { shown = 0; big.classList.remove('on'); },
    update(W, name) {
      const c = W && performance.now() > shown ? `wg on${W.t < 15 ? ' late' : ''}` : 'wg'; if (c !== cls) el.className = cls = c; if (!W) return;
      const t = Math.max(0, Math.ceil(W.t)), k = `${W.id}|${W.n}|${t}`; if (k === key) return; key = k;
      wo.textContent = W.off?.length ? `SILENT: ${W.off.map((o) => CARDS.find((c) => c.id === o.id)?.name).join(', ')}` : '';
      d.textContent = W.fresh ? `Feed it with ${name}. Live, and the gun is yours` : `Feed it with ${name}. Live, and a reliquary rises`;
      bar.style.width = `${Math.min(100, W.n / W.need * 100).toFixed(1)}%`; n.textContent = `${W.n} / ${W.need}`; tm.textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
    },
  };
}
