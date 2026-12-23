// Before a boss: its face comes out of the dark over half the screen and speaks to you.
import { SERIF, BOOK } from './fonts.js';
import { BOSS_LINES, PACK_LINES } from '../data/bossLines.js';
import { BOSSES } from '../data/bosses.js';
import { FACES } from './faces.js';
export const FACE_T = 3.1;
const CSS = `#bf{position:fixed;inset:0;z-index:12;pointer-events:none;display:none;overflow:hidden;background:#000}
#bf.on{display:block;animation:bfBg ${FACE_T}s linear both}
@keyframes bfBg{0%{background:rgba(0,0,0,1)}12%{background:rgba(3,0,2,.97)}78%{background:rgba(5,0,3,.86)}100%{background:rgba(5,0,3,0)}}
#bf img{position:absolute;top:50%;height:min(108vh,62vw);transform:translate(-50%,-50%);opacity:0}
#bf .f0{left:29%;animation:bfFace ${FACE_T}s linear both}#bf.r .f0{left:71%}
#bf .f1,#bf .f2{height:min(60vh,34vw);animation:bfBack ${FACE_T}s linear both}#bf .f1{left:9%;top:36%}#bf .f2{left:51%;top:33%;animation-delay:.12s}#bf.r .f1{left:91%}#bf.r .f2{left:49%}
@keyframes bfFace{0%,7%{opacity:0;transform:translate(-50%,-50%) scale(.94)}8%{opacity:.8}10%{opacity:.1}14%{opacity:.05}15%{opacity:1}18%{opacity:.35}20%{opacity:1;transform:translate(-50%,-50%) scale(1)}46%{transform:translate(-50%,-50%) scale(1.03)}47%{transform:translate(-51.4%,-49.4%) scale(1.05) rotate(-.7deg)}49%{transform:translate(-49%,-50.6%) scale(1.03) rotate(.6deg)}50%,82%{opacity:1;transform:translate(-50%,-50%) scale(1.06)}92%{opacity:1;transform:translate(-50%,-48%) scale(1.42)}100%{opacity:0;transform:translate(-50%,-44%) scale(2.3)}}
@keyframes bfBack{0%,26%{opacity:0;transform:translate(-50%,-50%) scale(.9)}28%{opacity:.7}30%{opacity:.1}33%,80%{opacity:.62;transform:translate(-50%,-50%) scale(1)}92%,100%{opacity:0;transform:translate(-50%,-50%) scale(1.1)}}
#bf .tx{position:absolute;left:55%;right:5%;top:50%;transform:translateY(-50%);animation:bfTx ${FACE_T}s linear both}#bf.r .tx{left:6%;right:54%;text-align:right}
@keyframes bfTx{0%,16%{opacity:0}19%,84%{opacity:1}92%,100%{opacity:0}}
#bf .nm{font:700 clamp(11px,2.1vh,17px)/1.2 ${SERIF};letter-spacing:.34em;color:#b3202e;text-transform:uppercase;margin-bottom:2.2vh}
#bf .ln{font:italic 500 clamp(21px,5.4vh,50px)/1.18 ${BOOK};color:#efe2d2;text-shadow:0 0 22px rgba(190,0,24,.55),0 2px 0 #000}
#bf .ln i{font-style:inherit;opacity:0;animation:bfW .34s ease-out both}@keyframes bfW{0%{opacity:0;filter:blur(5px)}100%{opacity:1;filter:none}}
#bf .sk{position:absolute;bottom:3vh;right:4vw;font:600 10px/1 ${SERIF};letter-spacing:.24em;color:#6d5148}#bf.r .sk{right:auto;left:4vw}
@media (max-aspect-ratio:1/1){#bf .f0,#bf.r .f0{left:50%;top:36%;height:74vw}#bf .tx,#bf.r .tx{left:8%;right:8%;top:72%;text-align:center}}`;
export function makeBossFace(root) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'bf'; root.appendChild(el); let left = 0, t0 = 0, side = 0; const kept = {};
  const img = (id) => FACES[id] && (kept[id] ??= Object.assign(new Image(), { src: FACES[id] }));
  return {
    get on() { return left > 0; },
    /** Have the picture decoded before the Bell is rung. */
    preload(ids) { for (const id of ids) img(id)?.decode?.().catch(() => {}); },
    /** ids: who comes (leader first). Returns false when there is no face to show. skip: a line on how to skip, or ''. */
    show(ids, name, skip = '') {
      const list = ids.filter((id) => FACES[id]).slice(0, 3); if (!list.length) return false;
      const pool = ids.length > 1 ? PACK_LINES : BOSS_LINES[ids[0]] ?? [BOSSES.find((b) => b.id === ids[0])?.line ?? PACK_LINES[0]], line = pool[Math.floor(Math.random() * pool.length)]; let n = 0;
      side ^= 1; el.className = side ? '' : 'r'; el.innerHTML = '';
      list.forEach((id, k) => { const im = img(id).cloneNode(); im.className = `f${k}`; el.prepend(im); });
      const tx = document.createElement('div'); tx.className = 'tx'; tx.innerHTML = `<div class="nm"></div><div class="ln">${line.split(' ').map((w) => `<i style="animation-delay:${(0.62 + n++ * 0.085).toFixed(2)}s">${w}</i>`).join(' ')}</div>`; tx.firstChild.textContent = name; el.append(tx);
      if (skip) { const s = document.createElement('div'); s.className = 'sk'; s.textContent = skip; el.append(s); }
      void el.offsetWidth; el.classList.add('on'); left = FACE_T; t0 = performance.now(); return true;
    },
    /** Returns true while it is up. */
    tick(dt, skip) { if (left <= 0) return false; left = Math.min(left - dt, FACE_T - (performance.now() - t0) / 1000); if (skip && left < FACE_T - 0.6) left = 0; if (left <= 0) this.hide(); return left > 0; },
    hide() { left = 0; el.classList.remove('on'); },
  };
}
