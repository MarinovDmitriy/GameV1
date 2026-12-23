// Something looks at you from the dark behind the menu. It changes when you are not looking, and now and then it slips.
import calm from '../assets/faces/mask_calm.webp';
import grin from '../assets/faces/mask_grin.webp';
import { FACES } from './faces.js';
const CSS = `#mf{position:absolute;inset:0;display:none;pointer-events:none;overflow:hidden}#mf.on{display:block;background:linear-gradient(90deg,rgba(2,0,1,.96),rgba(3,0,1,.8) 55%,rgba(3,0,1,.62))}#mf.far{background:none}
#mf img{position:absolute;right:3vw;top:50%;height:min(104vh,58vw);opacity:0;transform:translateY(-50%);transition:opacity 1.8s}#mf img.m{height:min(92vh,52vw);right:7vw}
#mf.on img.v{opacity:1;animation:mfB 9s ease-in-out infinite}#mf.far img.v{opacity:.2}#mf img.cut{transition:none}
@keyframes mfB{0%,100%{transform:translateY(-50%) scale(1)}50%{transform:translateY(-50.8%) scale(1.035)}}
@media (max-aspect-ratio:1/1){#mf img,#mf img.m{right:50%;margin-right:-45vw;top:34%;height:88vw}#mf.on img.v{opacity:.5}}`;
export function makeMenuFace(root) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'mf'; root.prepend(el); const ids = Object.keys(FACES), im = [new Image(), new Image(), new Image()]; el.append(...im);
  im[2].src = grin; im[2].className = 'm cut'; let k = 0, t = 0, slip = -1, mode = '', cur = 'mask';
  const put = (i, id) => { cur = id; im[i].src = id === 'mask' ? calm : FACES[id]; im[i].className = id === 'mask' ? 'm v' : 'v'; im[1 - i].classList.remove('v'); };
  put(0, 'mask');
  return {
    /** where: '' hidden, 'near' the title, 'far' the other menus */
    set(where) { if (where === mode) return; mode = where; el.className = where ? `on ${where}` : ''; },
    tick(dt) {
      if (!mode) return; t += dt;
      if (slip >= 0) { if ((slip -= dt) < 0) { im[2].classList.remove('v'); im[k].classList.remove('cut'); im[k].style.opacity = ''; } return; }   // the grin lasts a blink
      if (cur === 'mask' && t > 5 && t < 9 && Math.random() < dt * 0.6) { slip = 0.13; im[k].classList.add('cut'); im[k].style.opacity = 0; im[2].classList.add('v'); return; }
      if (t > 11) { t = 0; k = 1 - k; put(k, cur !== 'mask' && Math.random() < 0.55 ? 'mask' : ids[Math.floor(Math.random() * ids.length)]); }
    },
  };
}
