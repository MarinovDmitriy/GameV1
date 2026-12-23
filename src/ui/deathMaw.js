// Death: the mask looks at you, tears into its grin, tells you what it thinks of you, opens its jaws and swallows you.
import calm from '../assets/faces/mask_calm.webp';
import grin from '../assets/faces/mask_grin.webp';
import gape from '../assets/faces/mask_gape.webp';
import { SERIF, BOOK } from './fonts.js';
export const DEATH_T = 5.6;
const LINES = ['I told you. You are nothing but meat.', 'I told you this place eats people. You are only fucking meat.', 'I told you not to come. Now be a good piece of meat.', 'I told you to run, you pathetic little shit. Open wide. No, that is my line.', 'I told you. They always die screaming, and they always taste the same.'];
// said to someone who has already dealt with the Mask in this vigil
const MET = ['I told you I would eat you one day. You were only ever fucking meat.', 'I told you, did I not? All that killing, and you are still just meat.', 'I told you I was only letting you ripen, you worthless scrap of meat.'];
const T = `${DEATH_T}s linear both`;
const CSS = `#dm{position:absolute;inset:0;z-index:40;display:none;overflow:hidden;background:#000;pointer-events:auto;cursor:pointer}#dm.on{display:block;animation:dmBg ${DEATH_T}s linear both}
@keyframes dmBg{0%{background:rgba(60,0,6,0)}5%{background:rgba(70,0,8,.75)}13%,100%{background:#000}}
#dm .f{position:absolute;left:50%;top:4vh;width:min(62vh,76vw);aspect-ratio:.794;margin-left:calc(min(62vh,76vw)/-2);transform-origin:50% 88%}#dm.on .f{animation:dmF ${T}}
#dm img{position:absolute;left:0;top:0;width:100%}#dm.on .a{animation:dmA ${DEATH_T}s step-end both}#dm.on .b{animation:dmB ${DEATH_T}s step-end both}#dm.on .c{animation:dmC ${DEATH_T}s step-end both}
@keyframes dmF{0%,10%{opacity:0;transform:scale(.86)}16%{opacity:1}30%{transform:scale(.93)}31%{transform:scale(1.03) rotate(-1.2deg)}33%{transform:scale(.99) rotate(.8deg)}35%{transform:scale(1)}
 66%{transform:scale(1.05);animation-timing-function:cubic-bezier(.2,1.6,.5,1)}69%{transform:scale(1.1) translateY(-5vh)}71%{transform:scale(1.12) translate(-1%,-5.6vh) rotate(-.8deg)}73%{transform:scale(1.13) translate(1%,-5vh) rotate(.8deg)}76%{opacity:1;transform:scale(1.16) translateY(-5vh);animation-timing-function:cubic-bezier(.7,0,.9,.5)}93%{opacity:1;transform:scale(13) translateY(-9vh)}96%,100%{opacity:0;transform:scale(16) translateY(-9vh)}}
@keyframes dmA{0%{opacity:1}24%{opacity:0}25%{opacity:1}28%{opacity:0}29%{opacity:1}30%,100%{opacity:0}}
@keyframes dmB{0%{opacity:0}24%{opacity:1}25%{opacity:0}28%{opacity:1}29%{opacity:0}30%{opacity:1}66%,100%{opacity:0}}
@keyframes dmC{0%{opacity:0}66%,100%{opacity:1}}
#dm p{position:absolute;left:6vw;right:6vw;bottom:5vh;margin:0;text-align:center;font:italic 500 clamp(20px,5.2vh,46px)/1.2 ${BOOK};color:#efe2d2;text-shadow:0 0 24px rgba(200,0,24,.8),0 2px 0 #000}#dm.on p{animation:dmP ${T}}
@keyframes dmP{0%,33%{opacity:0;letter-spacing:.12em}37%{opacity:1;letter-spacing:.02em}64%{opacity:1}67%,100%{opacity:0}}
#dm s{position:absolute;right:4vw;top:4vh;font:600 10px/1 ${SERIF};letter-spacing:.24em;color:#5d3a36;text-decoration:none}`;
export function makeDeathMaw(root) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'dm'; root.appendChild(el); let t = 0, t0 = 0, last = -1, press = false, done = null;
  el.addEventListener('pointerdown', (e) => { e.stopPropagation(); press = true; });
  const end = () => { t = 0; el.classList.remove('on'); const f = done; done = null; f?.(); };
  return {
    get on() { return t > 0; },
    preload() { for (const s of [calm, grin, gape]) { const i = new Image(); i.src = s; i.decode?.().catch(() => {}); } },
    play(skip, met, cb) {
      let k = Math.floor(Math.random() * LINES.length); if (k === last) k = (k + 1) % LINES.length; last = k;
      el.innerHTML = `<div class="f"><img class="a" src="${calm}" alt=""><img class="b" src="${grin}" alt=""><img class="c" src="${gape}" alt=""></div><p>${met ? MET[k % MET.length] : LINES[k]}</p><s>${skip}</s>`; void el.offsetWidth; el.classList.add('on'); t = 1e-6; t0 = performance.now(); press = false; done = cb;
    },
    /** True while it plays. */
    tick(dt, skip) { if (t <= 0) return false; t = Math.max(t + dt, (performance.now() - t0) / 1000); if (t >= DEATH_T || ((skip || press) && t > 0.9)) { end(); return false; } press = false; return true; },
    stop() { t = 0; done = null; el.classList.remove('on'); },
  };
}
