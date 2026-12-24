// The strip of a case: forty-odd cells run past an iron tooth, slower and slower. What it stops on is decided before it starts; the strip only tells it.
// Moved by transform alone (cells are measured in --cw, never read back from the page); classes change only when a cell passes the tooth.
import { SERIF, GORE, BOOK } from './fonts.js';
const N = 46, LEN = { full: 6.6, fast: 1.7 };
const CSS = `
#reel{position:absolute;left:0;right:0;top:50%;height:calc(var(--cw)*.92);transform:translateY(-50%);display:none;pointer-events:none;--cw:clamp(104px,min(15vw,27vh),190px);font-family:${SERIF}}
#reel.on{display:block}#reel .win{position:absolute;inset:0;overflow:hidden;background:linear-gradient(180deg,#050102f2,#12060af2 50%,#050102f2);border-top:2px solid #5a1a1c;border-bottom:2px solid #5a1a1c;box-shadow:0 0 50px 12px #000c;-webkit-mask:linear-gradient(90deg,transparent,#000 14%,#000 86%,transparent);mask:linear-gradient(90deg,transparent,#000 14%,#000 86%,transparent);animation:rlIn .35s ease-out}
@keyframes rlIn{from{transform:scaleY(.02)}}
#reel .strip{position:absolute;left:50%;top:0;height:100%;display:flex;will-change:transform}
#reel .cell{position:relative;flex:none;width:var(--cw);height:100%;box-sizing:border-box;padding:0 5px}
#reel .cell>div{position:absolute;inset:7% 4px;background:linear-gradient(180deg,#0d080a,#171012 60%,color-mix(in srgb,var(--c) 34%,#0a0506));border-bottom:4px solid var(--c)}
#reel .cell i{position:absolute;left:9%;right:9%;top:12%;height:52%;-webkit-mask:var(--ico) center/contain no-repeat;mask:var(--ico) center/contain no-repeat;background:linear-gradient(180deg,#efe2c6,var(--c))}
#reel .cell u{position:absolute;left:9%;right:9%;top:12%;height:52%;background:var(--ico) center/contain no-repeat}
#reel .cell span{position:absolute;left:4px;right:4px;bottom:9%;text-align:center;font-weight:600;font-size:clamp(8px,1.6vh,12px);letter-spacing:.08em;text-transform:uppercase;color:#cdb898;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#reel .cell.at>div{background:linear-gradient(180deg,#1a0d10,color-mix(in srgb,var(--c) 58%,#0a0506))}#reel .cell.at span{color:#fff}
#reel .tooth{position:absolute;left:50%;top:-17px;bottom:-17px;width:0;z-index:2;transform-origin:50% 0}
#reel .tooth::before,#reel .tooth::after{content:'';position:absolute;left:-11px;border:11px solid transparent}#reel .tooth::before{top:0;border-top:22px solid #d8c4a0;border-bottom:0;filter:drop-shadow(0 2px 2px #000)}#reel .tooth::after{bottom:0;border-bottom:22px solid #d8c4a0;border-top:0}
#reel .tooth b{position:absolute;left:-1px;top:14px;bottom:14px;width:2px;background:#e8202c;opacity:.85}
#reel .glow{position:absolute;left:50%;top:50%;width:70vw;height:46vh;transform:translate(-50%,-50%);background:radial-gradient(ellipse at center,var(--g),transparent 66%);opacity:0;z-index:-1}
#reel.done .win{transform:scaleY(.0);opacity:0;transition:transform .3s ease-in,opacity .3s}#reel.done .tooth{opacity:0;transition:opacity .2s}
#reelname{position:absolute;left:50%;bottom:15vh;transform:translateX(-50%);text-align:center;display:none;pointer-events:none;width:92vw}#reelname.on{display:block}
#reelname .t{font:600 clamp(11px,2.2vh,16px)/1.2 ${SERIF};letter-spacing:.34em;text-transform:uppercase;color:var(--c);animation:rnUp .5s .15s both}
#reelname .n{font:400 clamp(30px,9vh,76px)/1.05 ${GORE};color:#f2e6d0;text-shadow:0 3px 0 #000,0 0 30px var(--c);animation:rnHit .42s cubic-bezier(.2,1.5,.4,1) both}
#reelname .d{font:italic 500 clamp(12px,2.4vh,18px)/1.35 ${BOOK};color:#c9b998;max-width:720px;margin:.6vh auto 0;animation:rnUp .5s .3s both}
@keyframes rnHit{from{opacity:0;transform:scale(1.7)}}@keyframes rnUp{from{opacity:0;transform:translateY(14px)}}
`;
// Runs off fast and spends most of its time on the last few cells: that is where the heart is
export const reelAt = (u, n) => n * (1 - (1 - Math.min(1, Math.max(0, u))) ** 3.6);

/** filler(i): a cell { icon | img, color, name }. */
export function makeReel(root) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'reel'; const nm = document.createElement('div'); nm.id = 'reelname'; root.append(el, nm);
  let strip, tooth, glow, cells = [], O = null, t = 0, len = 6, off = 0, at = -1, phase = 0, tickT = 0;
  const html = (c) => `<div class="cell" style="--c:${c.color};--ico:url('${c.icon ?? c.img}')"><div>${c.img ? '<u></u>' : '<i></i>'}<span>${c.name}</span></div></div>`;
  const place = (p) => { strip.style.transform = `translate3d(calc(var(--cw) * ${(-p - 0.5).toFixed(4)}),0,0)`; };
  function finish() { phase = 2; t = 0; O.stop?.(); }
  const api = {
    get on() { return phase > 0 && phase < 4; }, get settled() { return phase === 3; },
    /** o: { win: cell, filler(i), fast, name, tier, text, stop(), reveal(), delay } */
    run(o) {
      O = o; t = -(o.delay ?? 0); len = o.fast ? LEN.fast : LEN.full; at = -1; phase = 1; tickT = 0;
      const list = Array.from({ length: N + 6 }, (_, i) => (i === N ? o.win : o.filler(i))), r = Math.random(); off = (Math.random() < 0.6 ? 0.3 + r * 0.17 : r * 0.3) * (Math.random() < 0.5 ? -1 : 1);   // more often than not it stops on the very edge
      el.classList.remove('done'); nm.classList.remove('on'); el.style.setProperty('--g', 'transparent');
      el.innerHTML = `<div class="glow"></div><div class="win"><div class="strip">${list.map(html).join('')}</div></div><div class="tooth"><b></b></div>`;
      strip = el.querySelector('.strip'); tooth = el.querySelector('.tooth'); glow = el.querySelector('.glow'); cells = [...el.querySelectorAll('.cell')]; api.list = list; place(1); el.classList.toggle('on', !(o.delay > 0));
    },
    /** One press: to the end of the strip, one more: out. Returns true when it wants to close. */
    press() { if (phase === 1) { if (t < 0) t = 0; t = len; } else if (phase === 2) t = 9; else if (phase === 3 && t > 0.35) return true; return false; },
    hide() { phase = 0; el.classList.remove('on', 'done'); nm.classList.remove('on'); el.innerHTML = ''; cells = []; O = null; },
    update(dt) {
      if (!phase) return; t += dt; tickT = Math.max(0, tickT - dt);
      if (phase === 1) {
        if (t < 0) return; if (!el.classList.contains('on')) el.classList.add('on');
        const u = t / len, p = 1 + reelAt(u, N - 1 + off), i = Math.round(p); place(p);
        if (i !== at) { cells[at]?.classList.remove('at'); cells[i]?.classList.add('at'); at = i; if (tickT <= 0) { tickT = 0.05; tooth.animate([{ transform: 'rotate(-7deg)' }, { transform: 'rotate(0)' }], { duration: 130, easing: 'ease-out' }); } if (u > 0.55) el.style.setProperty('--g', api.list[i]?.color ?? 'transparent'); }
        glow.style.opacity = (Math.max(0, u - 0.55) / 0.45 * 0.5).toFixed(3);
        if (u >= 1) finish();
      } else if (phase === 2) {   // it hangs on the edge for a breath, then settles in the middle
        const k = Math.min(1, Math.max(0, (t - 0.22) / 0.28)), e = 1 - (1 - k) ** 3; place(N + off * (1 - e));
        if (t > (O.fast ? 0.5 : 0.95)) { phase = 3; t = 0; el.classList.add('done'); nm.style.setProperty('--c', O.win.color); nm.innerHTML = `<div class="t">${O.tier}</div><div class="n">${O.name}</div><div class="d">${O.text ?? ''}</div>`; nm.classList.add('on'); O.reveal?.(); }
      }
    },
  };
  return api;
}
