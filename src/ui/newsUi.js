// The notice nailed to the door after an update (data/news.js). Pad, keys, wheel or finger.
import { SERIF, BOOK } from './fonts.js';
const CSS = `
#news{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;pointer-events:auto;z-index:31;color:#e6dac6;font-family:${BOOK};background:radial-gradient(ellipse at center,rgba(24,5,8,.93),rgba(0,0,0,.98));animation:nwIn .4s ease-out}
#news.on{display:flex}@keyframes nwIn{from{opacity:0}}
#news .p{box-sizing:border-box;width:min(680px,92vw);max-height:78vh;overflow-y:auto;padding:clamp(12px,3vh,30px) clamp(16px,3vw,38px);border-left:2px solid #6d0a14;background:linear-gradient(90deg,rgba(10,3,4,.92),rgba(10,3,4,.5));scrollbar-width:thin;scrollbar-color:#8e0e1c transparent}
#news .k{font:600 clamp(9px,1.7vh,12px)/1 ${SERIF};letter-spacing:.3em;color:#c79a4e}
#news h2{font:700 clamp(23px,5.6vh,42px)/1.1 ${BOOK};margin:.25em 0 .5em;color:#f3e8d6}
#news .p section+section{margin-top:2.6vh;padding-top:2.2vh;border-top:1px solid #4a1016}#news .p section+section h2{font-size:clamp(18px,3.8vh,28px)}
#news li{list-style:none;position:relative;margin:0 0 .6em;padding-left:22px;font-weight:500;font-size:clamp(15px,2.7vh,20px);line-height:1.32}#news ul{margin:0;padding:0}
#news li::before{content:'';position:absolute;left:3px;top:.5em;width:6px;height:6px;background:#a81826;transform:rotate(45deg)}#news li b{color:#fff1dc;font-weight:700}
#news .r{display:flex;gap:12px;margin-top:2.4vh}#news .l{padding:clamp(9px,1.9vh,14px) 20px;border:1px solid #4a3620;background:#0a0506cc;color:#bfb19c;font:600 clamp(12px,2.2vh,15px)/1 ${SERIF};letter-spacing:.14em;cursor:pointer}
#news .b{padding:clamp(9px,1.9vh,14px) 44px;border:1px solid #e23a44;outline:2px solid #e8b75a;outline-offset:-1px;background:rgba(120,8,20,.75);color:#ffe0b0;font:600 clamp(12px,2.2vh,15px)/1 ${SERIF};letter-spacing:.18em;cursor:pointer}
`;
/** lang: { get() → 'en' | 'ru', set(v) } */
export function makeNewsUi(root, lang) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'news'; root.appendChild(el); const api = { open: false }; let at = 0, held = true, done = null, box = null, L = [];
  function render() {
    const ru = lang.get() === 'ru';
    el.innerHTML = `<div class="p">${L.map((o) => { const n = ru && o.ru ? o.ru : o; return `<section><div class="k">LAST BELL · ${o.v}</div><h2>${n.name}</h2><ul>${n.lines.map((l) => `<li>${l.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')}</li>`).join('')}</ul></section>`; }).join('')}</div><div class="r"><div class="b">UNDERSTOOD</div><div class="l">◂ ${ru ? 'English' : 'Russian'} ▸</div></div>`;
    box = el.querySelector('.p'); el.querySelector('.b').onclick = (e) => { e.stopPropagation(); api.hide(); }; el.querySelector('.l').onclick = (e) => { e.stopPropagation(); flip(); };
  }
  const flip = () => { lang.set(lang.get() === 'ru' ? 'en' : 'ru'); render(); };
  api.show = (list, onClose) => {
    done = onClose; L = list; api.open = true; at = performance.now(); held = true; render(); el.classList.add('on');
  };
  api.hide = () => { if (!api.open || performance.now() - at < 300) return; api.open = false; el.classList.remove('on'); const f = done; done = null; f?.(); };
  api.update = (inp, down) => { if (held && !down) held = false; if (inp.nav[0]) flip(); if (inp.nav[1]) box.scrollTop += inp.nav[1] * 70; if (!held && (inp.confirm || inp.back)) api.hide(); };
  return api;
}
