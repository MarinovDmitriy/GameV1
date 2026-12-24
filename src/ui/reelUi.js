// The strip of a box: toe tags on a wire, run past a bone hook, slower and slower. What it stops on is decided before it starts; the strip only tells it.
// Moved by transform alone (a tag is --cw wide, never read back from the page); classes change only when a tag passes the hook.
import { SERIF, GORE, BOOK } from './fonts.js';
const N = 46, LEN = { full: 6.8, fast: 1.5 }, HOLD = [0.8, 1.1, 2.0, 3.6];   // HOLD: how long it hangs there before it shows itself, by rarity
const TAG = 'polygon(0 13%,9% 0,91% 0,100% 13%,100% 100%,0 100%)';
export const EYE = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 70' fill='none' stroke='%23000' stroke-width='3.4' stroke-linecap='round'%3E%3Cpath d='M8 36Q34 6 61 8T112 35Q88 62 60 61T8 36M10 34Q36 9 60 6T110 37M60 18a17 17 0 1 0 1 33a17 17 0 1 0-2-33M52 30l16 1-15 4 16 1-16 4 14 1M28 18l-7-9M42 11l-3-9M60 8V0M78 11l4-9M94 19l8-8M44 60l-1 9M62 62v8M80 58l2 10'/%3E%3C/svg%3E";
const CSS = `
#reel{position:absolute;left:0;right:0;top:46%;height:calc(var(--cw)*.86);transform:translateY(-50%);display:none;pointer-events:none;--cw:clamp(112px,min(16vw,30vh),214px);font-family:${SERIF}}
#reel.on{display:block}#reel .win{position:absolute;inset:-6% 0;overflow:hidden;-webkit-mask:linear-gradient(90deg,transparent,#000 16%,#000 84%,transparent);mask:linear-gradient(90deg,transparent,#000 16%,#000 84%,transparent);animation:rlIn .4s ease-out}
@keyframes rlIn{from{transform:translateY(-30%);opacity:0}}
#reel .wire{position:absolute;left:0;right:0;top:9.5%;height:3px;background:repeating-linear-gradient(100deg,#8a847a 0 5px,#3a3632 5px 9px);box-shadow:0 2px 3px #000}
#reel .strip{position:absolute;left:50%;top:6%;height:88%;display:flex;will-change:transform}
#reel .cell{position:relative;flex:none;width:var(--cw);height:100%;box-sizing:border-box}
.tag{position:absolute;inset:0 5px;clip-path:${TAG};background:linear-gradient(180deg,#24231f,#171614 60%,color-mix(in srgb,var(--c) 26%,#0f0e0d));--c:#b9ab92}
.tag::before{content:'';position:absolute;left:50%;top:3.5%;width:12px;height:12px;margin-left:-6px;border-radius:50%;background:#050505;box-shadow:0 0 0 2.5px #5c564c}
.tag::after{content:'';position:absolute;left:0;right:0;bottom:0;height:5px;background:var(--c)}
.tag u{position:absolute;left:5%;right:5%;top:19%;aspect-ratio:320/150}
.tag span{position:absolute;left:5px;right:5px;bottom:20%;text-align:center;font-weight:600;font-size:clamp(9px,1.7vh,13px);letter-spacing:.05em;color:#d8cfbd;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tag em{position:absolute;left:5px;right:5px;bottom:8%;text-align:center;font:500 clamp(8px,1.45vh,11px)/1 ${SERIF};letter-spacing:.14em;text-transform:uppercase;color:var(--c);white-space:nowrap;overflow:hidden}
.tag.seal{background:radial-gradient(ellipse at 50% 46%,color-mix(in srgb,var(--c) 22%,#0a0909),#070606 72%)}.tag.seal i{position:absolute;left:17%;right:17%;top:22%;bottom:26%;background:var(--c);-webkit-mask:url("${EYE}") center/contain no-repeat;mask:url("${EYE}") center/contain no-repeat}
#reel .cell.at .tag{background:linear-gradient(180deg,#35332d,#201e1b 55%,color-mix(in srgb,var(--c) 46%,#0f0e0d))}#reel .cell.at .tag.seal{background:radial-gradient(ellipse at 50% 46%,color-mix(in srgb,var(--c) 42%,#0a0909),#0a0808 76%)}
#reel .cell .tag{transform-origin:50% 5%}
#reel .hook{position:absolute;left:50%;top:-24%;width:26px;height:148%;margin-left:-13px;z-index:2;transform-origin:50% 0;filter:drop-shadow(0 3px 3px #000)}
#reel.done .win{opacity:0;transform:translateY(26%);transition:transform .45s cubic-bezier(.6,0,.9,.4),opacity .4s}#reel.done .hook{opacity:0;transform:translateY(-40%);transition:transform .3s,opacity .3s}
#reel.beat .cell.at .tag{animation:rlBeat .86s ease-in-out infinite}@keyframes rlBeat{0%,60%,100%{transform:scale(1)}12%{transform:scale(1.09)}26%{transform:scale(1.02)}38%{transform:scale(1.07)}}
#reeldim{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 46%,transparent 12%,#000 62%);opacity:0;pointer-events:none;transition:opacity .7s}#reeldim.on{opacity:.92}
#reelname{position:absolute;left:50%;bottom:calc(var(--rb,17vh));transform:translateX(-50%);text-align:center;display:none;pointer-events:none;width:92vw}#reelname.on{display:block}
#reelname .t{font:600 clamp(11px,2.2vh,16px)/1.2 ${SERIF};letter-spacing:.34em;text-transform:uppercase;color:var(--c);animation:rnUp .5s .15s both}
#reelname .n{font:400 clamp(28px,8vh,70px)/1.05 ${GORE};color:#ece4d4;text-shadow:0 3px 0 #000,0 0 22px #000;animation:rnHit .42s cubic-bezier(.2,1.5,.4,1) both}
#reelname .d{font:italic 500 clamp(12px,2.4vh,18px)/1.35 ${BOOK};color:#b9b0a0;max-width:720px;margin:.6vh auto 0;animation:rnUp .5s .3s both}
@keyframes rnHit{from{opacity:0;transform:scale(1.5)}}@keyframes rnUp{from{opacity:0;transform:translateY(14px)}}
`;
const HOOK = '<svg class="hook" viewBox="0 0 26 300" preserveAspectRatio="none"><path d="M9 0h8l1 232c0 14 5 18 5 29 0 14-6 22-12 22-5 0-9-4-9-10l5 2c1 3 3 3 5 2 4-2 5-8 4-15-1-9-6-14-6-29z" fill="#cfc4ac" stroke="#3a342a" stroke-width="1.4"/><path d="M12 4l1 226" stroke="#8a7f68" stroke-width="1.6"/></svg>';
/** One tag. c: { css (a picture), color, name, sub, seal } */
export const tagHtml = (c) => `<div class="tag ${c.seal ? 'seal' : ''}" style="--c:${c.color}">${c.seal ? '<i></i>' : `<u style="${c.css}"></u><span>${c.name}</span><em>${c.sub ?? ''}</em>`}</div>`;
// Runs off fast and spends most of its time on the last few tags: that is where the heart is
export const reelAt = (u, n) => n * (1 - (1 - Math.min(1, Math.max(0, u))) ** 3.6);

export function makeReel(root) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); const mk = (id) => { const e = document.createElement('div'); e.id = id; root.append(e); return e; };
  const dim = mk('reeldim'), el = mk('reel'), nm = mk('reelname'); let strip, hook, cells = [], O = null, t = 0, len = 6, off = 0, at = -1, phase = 0, tickT = 0, list = [], hold = 1;
  const place = (p) => { strip.style.transform = `translate3d(calc(var(--cw) * ${(-p - 0.5).toFixed(4)}),0,0)`; };
  const api = {
    get on() { return phase > 0 && phase < 3; }, get settled() { return phase === 3; }, get list() { return list; },
    /** o: { win: tag, filler(i): tag, fast, rank 0..3, name, tier, text, delay, tick(u, tag), stop(), reveal() } */
    run(o) {
      O = o; t = -(o.delay ?? 0); len = o.fast ? LEN.fast : LEN.full; at = -1; phase = 1; tickT = 0; hold = o.fast ? 0.35 + 0.35 * (o.rank ?? 0) : HOLD[o.rank ?? 0];
      list = Array.from({ length: N + 6 }, (_, i) => (i === N ? o.win : o.filler(i))); const r = Math.random(); off = (Math.random() < 0.6 ? 0.3 + r * 0.17 : r * 0.3) * (Math.random() < 0.5 ? -1 : 1);   // more often than not it stops on the very edge
      el.classList.remove('done', 'beat'); nm.classList.remove('on'); dim.classList.remove('on');
      el.innerHTML = `<div class="win"><div class="wire"></div><div class="strip">${list.map((c) => `<div class="cell">${tagHtml(c)}</div>`).join('')}</div></div>${HOOK}`;
      strip = el.querySelector('.strip'); hook = el.querySelector('.hook'); cells = [...el.querySelectorAll('.cell')]; place(1); el.classList.toggle('on', !(o.delay > 0));
    },
    /** A press: straight to the end. */
    press() { if (phase === 1) t = len; else if (phase === 2) t = 99; },
    hide() { phase = 0; el.classList.remove('on', 'done', 'beat'); nm.classList.remove('on'); dim.classList.remove('on'); el.innerHTML = ''; cells = []; O = null; },
    update(dt) {
      if (!phase) return; t += dt; tickT = Math.max(0, tickT - dt);
      if (phase === 1) {
        if (t < 0) return; if (!el.classList.contains('on')) el.classList.add('on');
        const u = Math.min(1, t / len), p = 1 + reelAt(u, N - 1 + off), i = Math.round(p); place(p);
        if (i !== at) { cells[at]?.classList.remove('at'); cells[i]?.classList.add('at'); at = i; O.tick?.(u, list[i]);
          if (tickT <= 0) { tickT = 0.05; hook.animate([{ transform: 'rotate(-5deg)' }, { transform: 'rotate(0)' }], { duration: 140, easing: 'ease-out' }); if (u > 0.4) cells[i - 1]?.firstChild.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(7deg)' }, { transform: 'rotate(-4deg)' }, { transform: 'rotate(0)' }], { duration: 620, easing: 'ease-out' }); } }
        if (u >= 1) { phase = 2; t = 0; O.stop?.(); if ((O.rank ?? 0) >= 2) { el.classList.add('beat'); dim.classList.add('on'); } }
      } else if (phase === 2) {   // it hangs on the edge for a breath, then settles in the middle; the better it is, the longer it makes you wait
        const k = Math.min(1, Math.max(0, (t - 0.22) / 0.28)), e = 1 - (1 - k) ** 3; place(N + off * (1 - e));
        if (t > 0.5 + hold) { phase = 3; t = 0; el.classList.remove('beat'); el.classList.add('done'); dim.classList.remove('on'); nm.style.setProperty('--c', O.color ?? O.win.color); nm.innerHTML = `<div class="t">${O.tier}</div><div class="n">${O.name}</div><div class="d">${O.text ?? ''}</div>`; nm.classList.add('on'); O.reveal?.(); }
      }
    },
  };
  return api;
}
