// The Grinning Mask on screen: its outline swells out of the dark over the whole view, then shrinks to a sign over the count of the dead.
import { SERIF, BOOK } from './fonts.js';
import { CARDS } from '../data/cards.js';
import calm from '../assets/faces/mask_calm.webp';
import grin from '../assets/faces/mask_grin.webp';
import gape from '../assets/faces/mask_gape.webp';
export const COME_T = 6.2, LEAVE_T = 5.4;
const WON = ['Not yet. One day I will swallow you whole.', 'Well fed. I will keep you for a better night.', 'Go on, then. Meat is sweeter when it has hope in it.', 'You feed me well. I will eat you last.'];
const LOST = ['So slow. I should have eaten you instead.', 'Still hungry. Next time I start with your hands.', 'Pathetic. Crawl. I like to watch my food crawl.'];
const CSS = `
#wgBig{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,rgba(6,0,3,.82) 25%,rgba(3,0,2,.96))}
#wgBig>div{text-align:center;color:#ffd9c8;font:700 clamp(20px,4.6vh,38px)/1.15 ${SERIF};letter-spacing:.1em;padding:0 6vw;text-shadow:0 0 14px #000,0 2px 0 #000}#wgBig p{margin:6px 0 0;font:italic 500 clamp(14px,2.7vh,22px)/1.3 ${BOOK};letter-spacing:.03em;color:#f0dcc4}
#wgBig .f{position:relative;height:min(70vh,66vw);aspect-ratio:.794;margin:0 auto 1vh}#wgBig img{position:absolute;inset:0;width:100%;height:100%}
#wgBig .c{opacity:0}
#wgBig.in{animation:wgBg var(--t) linear both}#wgBig.in .f{animation:wgF var(--t) linear both}#wgBig.in .a{animation:wgA var(--t) step-end both}#wgBig.in .b{animation:wgB var(--t) step-end both}#wgBig.in span,#wgBig.in p{animation:wgT var(--t) linear both}
@keyframes wgBg{0%{opacity:0}8%,90%{opacity:1}100%{opacity:0}}
@keyframes wgF{0%{transform:scale(.8)}26%{transform:scale(.9)}27%{transform:scale(1.04) rotate(-1deg)}29%{transform:scale(1) rotate(.8deg)}31%{transform:scale(1.02)}90%{transform:scale(1.09)}100%{transform:scale(1.9)}}
@keyframes wgA{0%{opacity:1}19%{opacity:0}20%{opacity:1}24%{opacity:0}25%{opacity:1}26%,100%{opacity:0}}
@keyframes wgB{0%{opacity:0}19%{opacity:1}20%{opacity:0}24%{opacity:1}25%{opacity:0}26%,100%{opacity:1}}
@keyframes wgT{0%,30%{opacity:0}35%,90%{opacity:1}97%,100%{opacity:0}}
/* it goes: the open jaws come at you, snap shut, it says its piece and sinks back into the dark */
#wgBig.out{animation:wgBg var(--t) linear both}#wgBig.out .f{animation:wgO var(--t) linear both}#wgBig.out .c{animation:wgOc var(--t) step-end both}#wgBig.out .b{animation:wgOb var(--t) step-end both}#wgBig.out .a{animation:wgOa var(--t) linear both}#wgBig.out span,#wgBig.out p{animation:wgOt var(--t) linear both}
@keyframes wgO{0%{transform:scale(.7)}14%{transform:scale(1.12)}24%{transform:scale(1.18)}25%{transform:scale(1.02) translateY(1.4%)}26.5%{transform:scale(1.05) translateY(-1%) rotate(-.7deg)}28%{transform:scale(1.03) rotate(.5deg)}30%{transform:scale(1.03)}86%{transform:scale(.97)}100%{transform:scale(.72)}}
@keyframes wgOc{0%{opacity:1}25%,100%{opacity:0}}@keyframes wgOb{0%{opacity:0}25%{opacity:1}84%{opacity:1}100%{opacity:0}}@keyframes wgOa{0%,72%{opacity:0}84%,100%{opacity:1}}@keyframes wgOt{0%,30%{opacity:0}36%,88%{opacity:1}96%,100%{opacity:0}}
#wgBig .k{position:absolute;right:4vw;bottom:4vh;font:600 10px/1 ${SERIF};letter-spacing:.24em;color:#6d5148;text-shadow:none}
#wg{position:absolute;left:50%;top:max(12.5%,92px);transform:translateX(-50%);display:none;align-items:center;gap:12px;pointer-events:none;white-space:nowrap;text-shadow:0 0 6px #000,0 1px 2px #000}#wg.on{display:flex}
#wg img{height:clamp(58px,12vh,92px);margin:-8px 0}#wg .wn{font:700 clamp(12px,2vh,16px)/1 ${SERIF};letter-spacing:.18em;color:#ffb0a8}#wg .wd{font:italic 500 clamp(12px,1.9vh,15px)/1.3 ${BOOK};color:#e8dcc6}
#wg .wb{height:5px;width:clamp(170px,22vw,260px);background:#0009;box-shadow:0 0 0 1px #6a1a22;margin:5px 0 4px}#wg .wb i{display:block;height:100%;width:0;background:linear-gradient(90deg,#8e0e1c,#ff4a52)}
#wg .wc{display:flex;justify-content:space-between;font:600 11px/1 ${SERIF};letter-spacing:.1em;color:#d8b89a}#wg.late .tm{color:#ff4a52}
#wg .wo{font:600 9.5px/1.35 ${SERIF};letter-spacing:.06em;color:#d98a84;margin-top:5px;max-width:300px;white-space:normal}#wg .wo:empty{display:none}
#hud.cine #wg{opacity:0}`;
export function makeWagerUi(root) {
  const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
  const big = document.createElement('div'), el = document.createElement('div'); big.id = 'wgBig'; el.id = 'wg'; big.className = el.className = 'wg'; big.innerHTML = `<div><div class="f"><img class="a" src="${calm}" alt=""><img class="b" src="${grin}" alt=""><img class="c" src="${gape}" alt=""></div><span></span><p></p></div><div class="k"></div>`;
  el.innerHTML = `<img src="${grin}" alt=""><div><div class="wn">THE GRINNING MASK</div><div class="wd"></div><div class="wb"><i></i></div><div class="wc"><span class="n"></span><span class="tm"></span></div><div class="wo"></div></div>`; root.append(big, el);
  const q = (k) => el.querySelector(k), d = q('.wd'), bar = q('.wb i'), wo = q('.wo'), n = q('.n'), tm = q('.tm'); let key = '', cls = '', shown = 0, stops = false, last = -1;
  const hide = () => { shown = 0; stops = false; big.className = 'wg'; };
  // the class comes off when it is over: left on, the animation would play again every time the HUD is hidden and shown
  const play = (c, t, title, text, skip, still) => { big.querySelector('span').textContent = title; big.querySelector('p').textContent = text; big.querySelector('.k').textContent = skip; big.style.setProperty('--t', `${t}s`); big.className = 'wg'; void big.offsetWidth; big.className = `wg ${c}`; shown = performance.now() + t * 1000; stops = still; };
  return {
    preload() { for (const im of big.querySelectorAll('img')) im.decode?.().catch(() => {}); },
    /** It comes. still: the world stops for it (cutscenes on); otherwise it only flashes over the fight. */
    come(still, title, text, skip = '') { play('in', still ? COME_T : 3.8, title, text, still ? skip : '', still); },
    /** It goes, and has the last word. */
    leave(won, text, skip = '') { const L = won ? WON : LOST; let k = Math.floor(Math.random() * L.length); if (k === last) k = (k + 1) % L.length; last = k; play('out', LEAVE_T, L[k], text, skip, true); },
    /** True while the world has to wait for it. */
    tick(skip) { if (!shown) return false; const left = shown - performance.now(); if (left <= 0 || (skip && stops && left < (big.classList.contains('in') ? COME_T : LEAVE_T) * 1000 - 700)) { hide(); return false; } return stops; },
    reset() { hide(); },
    update(W, name) {
      const c = W && performance.now() > shown ? `wg on${W.t < 15 ? ' late' : ''}` : 'wg'; if (c !== cls) el.className = cls = c; if (!W) return;
      const t = Math.max(0, Math.ceil(W.t)), k = `${W.id}|${W.n}|${t}`; if (k === key) return; key = k;
      wo.textContent = W.off?.length ? `SILENT: ${W.off.map((o) => CARDS.find((c) => c.id === o.id)?.name).join(', ')}` : '';
      d.textContent = W.fresh ? `Feed it with ${name}. Live, and the gun is yours` : `Feed it with ${name}. Live, and a reliquary rises`;
      bar.style.width = `${Math.min(100, W.n / W.need * 100).toFixed(1)}%`; n.textContent = `${W.n} / ${W.need}`; tm.textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
    },
  };
}
