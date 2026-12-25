// The hall, once in a while: the lamp does not only fail, it goes out. The whole screen, buttons and all. Then whoever drew this wall is no longer on the wall.
// Rare on purpose (hallUi.js counts the failures). Nothing is brighter than the picture itself: no white, no flash. A press of anything ends it.
import { FACES } from './faces.js';
import grin from '../assets/faces/mask_grin.webp'; import gape from '../assets/faces/mask_gape.webp';
import { assetUrl } from '../core/assets.js';
const WHO = { iron: ['grin', 'gape'], monastery: ['bellwarden', 'choir'], ossuary: ['matriarch', 'wyrm'], cathedral: ['bishop', 'sixfold'], cloister: ['moths', 'unlit'], hangedwood: ['widow', 'stag'], foundry: ['verdigris', 'clutch'], throne: ['penitent', 'penitent'], coven: ['count', 'tyrant'], vestry: ['wing', 'wing'], shambles: ['clutch', 'horn'] };
const SRC = { grin: () => assetUrl(grin), gape: () => assetUrl(gape) }, src = (id) => SRC[id]?.() ?? FACES[id];
export const SCARE_T = { lunge: 2.5, stare: 3.1, peek: 2.7, nothing: 1.9 }, KINDS = Object.keys(SCARE_T);
const CSS = `#scare{position:absolute;inset:0;z-index:40;display:none;overflow:hidden;background:#000;pointer-events:auto}#scare.on{display:block}
#scare img{position:absolute;left:50%;top:50%;height:min(96vh,120vw);opacity:0;will-change:transform,opacity}
#scare.lunge img{animation:scLunge ${SCARE_T.lunge}s linear both}
@keyframes scLunge{0%,38%{opacity:0;transform:translate(-50%,-50%) scale(.16)}42%{opacity:.35;transform:translate(-50%,-50%) scale(.17)}50%{opacity:.45;transform:translate(-50%,-50%) scale(.19)}52%{opacity:0;transform:translate(-50%,-50%) scale(.2)}62%{opacity:0;transform:translate(-50%,-50%) scale(.5)}63%{opacity:1;transform:translate(-50%,-49%) scale(.8) rotate(-3deg)}69%{opacity:1;transform:translate(-50%,-46%) scale(1.75) rotate(3deg)}72%{transform:translate(-52%,-45%) scale(1.82) rotate(1deg)}75%{transform:translate(-48%,-47%) scale(1.9) rotate(4deg)}78%{transform:translate(-51%,-44%) scale(2) rotate(2deg)}81%{opacity:1;transform:translate(-50%,-42%) scale(2.5) rotate(3deg)}83%,100%{opacity:0;transform:translate(-50%,-42%) scale(2.7)}}
#scare.stare img{animation:scStare ${SCARE_T.stare}s linear both}
@keyframes scStare{0%,24%{opacity:0;transform:translate(-50%,-50%) scale(1)}58%{opacity:.5;transform:translate(-50%,-50%) scale(1.02)}76%{opacity:.62;transform:translate(-50%,-50%) scale(1.04)}77%{opacity:1;transform:translate(-50%,-47%) scale(1.32) rotate(5deg)}79%{transform:translate(-52%,-49%) scale(1.3) rotate(-5deg)}81%{transform:translate(-48%,-46%) scale(1.38) rotate(4deg)}84%{opacity:1;transform:translate(-50%,-46%) scale(1.42) rotate(-2deg)}85%,100%{opacity:0;transform:translate(-50%,-46%) scale(1.42)}}
#scare.peek img{left:auto;right:0;animation:scPeek ${SCARE_T.peek}s linear both}#scare.peek.l{transform:scaleX(-1)}
@keyframes scPeek{0%,30%{opacity:0;transform:translate(95%,-46%) rotate(-16deg)}34%{opacity:.75}56%,66%{opacity:.85;transform:translate(48%,-48%) rotate(-11deg)}68%{opacity:1;transform:translate(6%,-50%) scale(1.25) rotate(4deg)}76%{opacity:1;transform:translate(-4%,-50%) scale(1.35) rotate(-2deg)}78%,100%{opacity:0;transform:translate(-4%,-50%) scale(1.35)}}`;
export function makeScare(root) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); const el = document.createElement('div'); el.id = 'scare'; root.appendChild(el); let left = 0, last = ''; const kept = {};
  const img = (id) => (kept[id] ??= Object.assign(new Image(), { src: src(id) }));
  const api = {
    get on() { return left > 0; },
    preload(place) { for (const id of WHO[place] ?? []) img(id).decode?.().catch(() => {}); },
    /** kind: how it comes; one of them is that nothing comes at all. */
    show(place, kind = KINDS.filter((k) => k !== last)[Math.floor(Math.random() * (KINDS.length - (last ? 1 : 0)))]) {
      const L = WHO[place]; if (!L) return 0; last = kind; el.className = `${kind} ${Math.random() < 0.5 ? 'l' : ''}`; el.innerHTML = ''; if (kind !== 'nothing') el.append(img(L[Math.floor(Math.random() * L.length)]).cloneNode()); void el.offsetWidth; el.classList.add('on'); return (left = SCARE_T[kind]);
    },
    tick(dt) { if (left > 0 && (left -= dt) <= 0) this.hide(); }, hide() { left = 0; el.classList.remove('on'); el.innerHTML = ''; },
  };
  el.addEventListener('pointerdown', (e) => e.stopPropagation()); el.addEventListener('click', (e) => { e.stopPropagation(); api.hide(); }); return api;   // a blind press buys nothing
}
