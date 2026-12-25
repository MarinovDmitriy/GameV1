// The machine of a box. What it stops on is decided before it starts; the machine only tells it. Every room has its own (hallTheme.js): a wire of toe tags, a crypt lift,
// a drum of niches, a rose window, cards under ice, ropes, a chain hoist, turned pages, a revolving stage, a coat rail. They share one number, p: which tag is under the pointer.
// Moved by transform alone (a tag is --cw wide, never read back from the page); classes change only when a tag passes the pointer.
import { THEME, POINTER } from './hallTheme.js';
import cleaver from '../assets/skins/cleaver.webp';
import pointing from '../assets/skins/pointing.webp';
import { assetUrl } from '../core/assets.js';
import { SERIF, GORE, BOOK } from './fonts.js';
const N = 46, LEN = { full: 6.8, fast: 1.5 }, HOLD = [0.8, 1.1, 2.0, 3.6, 4.6];   // HOLD: how long it hangs there before it shows itself, by rarity
const hs = (i) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); }, cl = (x, a, b) => Math.min(b, Math.max(a, x)), f3 = (x) => x.toFixed(3);
// Machines that place every tag by itself. d = how far a tag still is from the pointer (0 = under it, 1 = the next one), i its number, t time, v speed. [transform, opacity]; w = how many are seen before and after
const MOVE = {
  barrel: { w: [2, 2], f: (d) => [`translateZ(calc(var(--cw)*-1.5)) rotateX(${f3(-d * 32)}deg) translateZ(calc(var(--cw)*1.5))`, Math.cos(cl(d * 0.62, -1.5, 1.5))] },
  drum: { w: [3, 3], f: (d) => [`translateZ(calc(var(--cw)*-2.1)) rotateY(${f3(d * 27)}deg) translateZ(calc(var(--cw)*2.1))`, Math.cos(cl(d * 0.46, -1.5, 1.5))] },
  wheel: { w: [4, 4], f: (d) => [`rotate(${f3(d * 16)}deg)`, 1 - cl(Math.abs(d) - 2.6, 0, 1)] },
  deep: { w: [1, 4], f: (d, i) => (d > 0 ? [`translate(${f3((hs(i) - 0.5) * 110 * cl(d, 0, 2))}%,${f3(cl(d, 0, 4) * 13)}%) rotate(${f3((hs(i + 50) - 0.5) * 34 * cl(d, 0, 1.5))}deg) scale(${f3(1 / (1 + d * 0.62))})`, 1 - cl(d * 0.24, 0, 0.92)] : [`translate(${f3((hs(i + 9) - 0.5) * -260 * d)}%,${f3(d * 40)}%) scale(${f3(1 - d * 0.9)})`, cl(1 + d * 1.25, 0, 1)]) },
  flip: { w: [1, 2], f: (d, i) => [`rotate(${f3((hs(i) - 0.5) * 5 * cl(Math.abs(d) * 2, 0, 1))}deg) rotateX(${f3(cl(-d, 0, 1) * 176)}deg)`, d < -0.62 ? 0 : 1] },
  sway: { w: [5, 5], f: (d, i, t, v) => [`translate(${f3(d * 104)}%,${f3((hs(i) - 0.5) * 30 * cl(Math.abs(d), 0, 1))}%) rotate(${f3(Math.sin(t * 2.4 + i * 1.9) * 2.6 * cl(Math.abs(d) + 0.2, 0, 1) - cl(v * 0.9, 0, 13))}deg)`, 1] },
  rail: { w: [7, 7], f: (d, i, t) => [`translateX(${f3(d * 34 + cl(d, -1, 1) * 66)}%) rotateY(${f3(cl(d * 68, -64, 64))}deg) rotate(${f3(Math.sin(t * 3 + i) * 1.2 * cl(Math.abs(d), 0, 1))}deg)`, 1] },
  // the chain runs, and what hangs on it lags behind, swings through and is a little late to hang still. in: how the thing on the hook moves in its place
  hooks: { w: [5, 5], f: (d) => [`translateX(${f3(d * 92)}%)`, 1], in: (d, i, t, v) => `rotate(${f3(Math.sin(t * (2 + hs(i + 3)) + i * 2.3) * (1.6 + cl(v, 0, 3)) - cl(v * 1.5, 0, 24) * (0.75 + 0.5 * hs(i + 20)))}deg)` },
};
export const EYE = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 70' fill='none' stroke='%23000' stroke-width='3.4' stroke-linecap='round'%3E%3Cpath d='M8 36Q34 6 61 8T112 35Q88 62 60 61T8 36M10 34Q36 9 60 6T110 37M60 18a17 17 0 1 0 1 33a17 17 0 1 0-2-33M52 30l16 1-15 4 16 1-16 4 14 1M28 18l-7-9M42 11l-3-9M60 8V0M78 11l4-9M94 19l8-8M44 60l-1 9M62 62v8M80 58l2 10'/%3E%3C/svg%3E";
const CSS = `
#reel{position:absolute;left:0;right:0;top:46%;height:calc(var(--cw)*.86);transform:translateY(-50%);display:none;pointer-events:none;--cw:clamp(112px,min(16vw,30vh),214px);font-family:${SERIF}}
#reel.on{display:block}#reel .mach{position:absolute;inset:0}#reel .top,#reel .sides{position:absolute;inset:0}#reel .win{position:absolute;inset:-6% 0;overflow:hidden;-webkit-mask:linear-gradient(90deg,transparent,#000 16%,#000 84%,transparent);mask:linear-gradient(90deg,transparent,#000 16%,#000 84%,transparent);animation:rlIn .4s ease-out}
@keyframes rlIn{from{transform:translateY(-30%);opacity:0}}
#reel .wire{position:absolute;left:0;right:0;top:9.5%;height:3px;background:repeating-linear-gradient(100deg,#8a847a 0 5px,#3a3632 5px 9px);box-shadow:0 2px 3px #000}
#reel .strip{position:absolute;left:50%;top:6%;height:88%;display:flex;will-change:transform}
#reel .cell{position:relative;flex:none;width:var(--cw);height:100%;box-sizing:border-box}
.tag{position:absolute;inset:0 5px;clip-path:var(--tg);background:radial-gradient(ellipse 62% 40% at 50% 42%,#0b0a09d8 30%,#0b0a0900 100%),linear-gradient(180deg,#0000 48%,color-mix(in srgb,var(--c) 20%,#0b0a09f2) 74%),var(--sc,none) var(--p,50% 50%)/440% auto,color-mix(in srgb,var(--k,#777) 12%,#141311);--c:#b9ab92}
.tag::before{content:'';position:absolute;left:50%;top:3.5%;width:15px;height:15px;margin-left:-7.5px;background:var(--k,#5c564c);-webkit-mask:var(--dot) center/contain no-repeat;mask:var(--dot) center/contain no-repeat}
.tag::after{content:'';position:absolute;left:0;right:0;bottom:0;height:5px;background:var(--c)}
.tag u{position:absolute;left:5%;right:5%;top:19%;aspect-ratio:320/150}
.tag span{position:absolute;left:5px;right:5px;bottom:20%;text-align:center;font-weight:600;font-size:clamp(9px,1.7vh,13px);letter-spacing:.05em;color:#d8cfbd;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tag em{position:absolute;left:5px;right:5px;bottom:8%;text-align:center;font:500 clamp(8px,1.45vh,11px)/1 ${SERIF};letter-spacing:.14em;text-transform:uppercase;color:var(--c);white-space:nowrap;overflow:hidden}
.tag.seal{background:radial-gradient(ellipse at 50% 46%,color-mix(in srgb,var(--c) 22%,#0a0909) 20%,#07060600 78%),var(--sc,none) var(--p,50% 50%)/440% auto,#070606}.tag.seal i{position:absolute;left:17%;right:17%;top:22%;bottom:26%;background:var(--c);-webkit-mask:url("${EYE}") center/contain no-repeat;mask:url("${EYE}") center/contain no-repeat}
#reel .cell.at .tag{background:radial-gradient(ellipse 60% 38% at 50% 42%,#0f0d0cc8 30%,#0b0a0900 100%),linear-gradient(180deg,#0000 44%,color-mix(in srgb,var(--c) 44%,#0f0e0d) 78%),var(--sc,none) var(--p,50% 50%)/440% auto,color-mix(in srgb,var(--k,#777) 26%,#1c1a17)}#reel .cell.at .tag.seal{background:radial-gradient(ellipse at 50% 46%,color-mix(in srgb,var(--c) 42%,#0a0909),#0a0808 76%)}
#reel .cell .tag{transform-origin:50% 5%}
#reel .ptr{position:absolute;z-index:2;filter:drop-shadow(0 3px 3px #000);overflow:visible;transition:transform .3s,opacity .3s}
#reel .top .ptr{left:50%;top:-52%;height:70%;translate:-50% 0;transform-origin:50% 0}#reel .top.iron .ptr{top:-24%;height:148%;width:26px}#reel .sides .ptr{top:50%;translate:0 -50%;height:34%}#reel .sides .ptr:first-child{right:calc(50% + var(--cw)*.56)}#reel .sides .ptr:last-child{left:calc(50% + var(--cw)*.56);scale:-1 1}
#reel .monastery .ptr{height:92%}#reel .coven .ptr{height:200%}#reel .coven .ptr:first-child{right:calc(50% + var(--cw)*1.15)}#reel .coven .ptr:last-child{left:calc(50% + var(--cw)*1.15)}#reel .foundry .ptr{height:52%}#reel .throne .ptr{top:-32%;height:44%}#reel .cathedral .ptr{top:-50%;height:62%}
#reel .free .cell{position:absolute;left:0;top:0;margin-left:calc(var(--cw)*-.5);display:none;will-change:transform,opacity}#reel .free .cell.s{display:block}#reel .free{perspective:calc(var(--cw)*5);perspective-origin:0 50%}
#reel .up .win{inset:-105% 0;-webkit-mask:linear-gradient(180deg,transparent,#000 24%,#000 76%,transparent);mask:linear-gradient(180deg,transparent,#000 24%,#000 76%,transparent)}#reel .up .strip{top:34.5%;height:31%;margin-left:calc(var(--cw)*-.5);flex-direction:column}#reel .up .cell{flex:0 0 100%}#reel .up .wire{left:50%;right:auto;top:0;bottom:0;height:auto;width:5px;margin-left:-3px;background:repeating-linear-gradient(170deg,#6e604c 0 9px,#1c1610 9px 15px)}
#reel .barrel .win,#reel .deep .win{inset:-105% 0}#reel .barrel .strip,#reel .deep .strip{top:34.5%;height:31%}#reel .barrel .wire,#reel .deep .wire,#reel .wheel .wire,#reel .flip .wire,#reel .drum .wire{display:none}#reel .barrel .win{-webkit-mask:linear-gradient(180deg,transparent 8%,#000 32%,#000 68%,transparent 92%);mask:linear-gradient(180deg,transparent 8%,#000 32%,#000 68%,transparent 92%)}
#reel .deep .win{-webkit-mask:radial-gradient(ellipse 52% 62%,#000 60%,transparent);mask:radial-gradient(ellipse 52% 62%,#000 60%,transparent)}#reel .wheel .win,#reel .drum .win{inset:-40% 0 -90%}#reel .wheel .strip,#reel .drum .strip{top:17.5%;height:43.5%}#reel .wheel .cell{transform-origin:50% 400%}#reel .drum .win{inset:-30%}#reel .drum .strip{top:19%;height:62%}
#reel .flip .win{inset:-60% 0;-webkit-mask:none;mask:none}#reel .flip .strip{top:27.500%;height:45%}#reel .flip .cell{transform-origin:50% 0;backface-visibility:hidden}#reel .flip .cell .tag{background-color:#2c241d}#reel .flip .cell .tag::before{display:none}
#reel .sway .win{inset:-70% 0 -45%}#reel .sway .strip{top:32.500%;height:46.500%}#reel .sway .cell{transform-origin:50% -130%}#reel .sway .cell::before{content:'';position:absolute;left:50%;bottom:97%;width:4px;height:170%;margin-left:-2px;background:repeating-linear-gradient(155deg,#8a7648 0 5px,#3a2e18 5px 8px)}#reel .sway .wire,#reel .rail .wire{display:none}#reel .rail .win::before{content:'';position:absolute;left:0;right:0;top:7%;height:5px;background:linear-gradient(#8a7650,#2a2012)}
/* a chain with hooks: no cards here, the thing itself hangs there with a label on a string */
.tag.meat{background:none;clip-path:none}.tag.meat::after{display:none}.tag.meat::before{width:22%;height:36%;left:50%;top:-3%;margin-left:-11%;background:var(--hook) center/contain no-repeat;-webkit-mask:none;mask:none}
.tag.meat u{left:50%;right:auto;top:17%;width:auto;height:74%;aspect-ratio:200/280;transform:translateX(-50%)}.tag.meat span{left:-45%;right:-45%;bottom:0;color:#d9cdbb;font-size:clamp(10px,1.8vh,14px);text-shadow:0 1px 2px #000,0 0 6px #000;border-bottom:2px solid var(--c);padding-bottom:3px;width:fit-content;max-width:100%;margin:auto}
#reel .hooks .win{inset:-92% 0 -70%;-webkit-mask:linear-gradient(90deg,transparent,#000 14%,#000 86%,transparent);mask:linear-gradient(90deg,transparent,#000 14%,#000 86%,transparent)}#reel .hooks .wire{display:none}#reel .hooks .strip{top:27%;height:56%}#reel .hooks .cell>b{position:absolute;left:50%;top:-6.500%;width:92%;height:12%;background:var(--chain) 0 0/100% 100% no-repeat}
#reel .hooks .cell .tag{transform-origin:50% 0;inset:0 -6%}#reel .hooks .cell .tag span{opacity:0}#reel .hooks .cell.at .tag{background:none}#reel .hooks .cell.at .tag span{opacity:1}#reel .hooks .cell:not(.at) .tag u{filter:brightness(.62)}#reel .hooks .cell.at .tag u{filter:brightness(1.16) drop-shadow(0 3px 7px #000)}
#reel .top.shambles .ptr{top:-112%;height:88%;aspect-ratio:210/350;background:var(--cleaver) center/contain no-repeat}#reel.beat .hooks .cell.at .tag{animation:none}#reel.beat .hooks .cell.at .tag u{animation:rlGrip .86s ease-in-out infinite}@keyframes rlGrip{0%,60%,100%{transform:translateX(-50%) scale(1)}12%{transform:translateX(-50%) scale(1.07)}26%{transform:translateX(-50%) scale(1.01)}38%{transform:translateX(-50%) scale(1.05)}}
#reel.done .up .win{transform:translateY(-30%)}

#reel.done .win{opacity:0;transform:translateY(26%);transition:transform .45s cubic-bezier(.6,0,.9,.4),opacity .4s}#reel.done .ptr{opacity:0}
#reel.beat .cell.at .tag{animation:rlBeat .86s ease-in-out infinite}@keyframes rlBeat{0%,60%,100%{transform:scale(1)}12%{transform:scale(1.09)}26%{transform:scale(1.02)}38%{transform:scale(1.07)}}
#reeldim{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 46%,transparent 12%,#000 62%);opacity:0;pointer-events:none;transition:opacity .7s}#reeldim.on{opacity:.92}
#reelname{position:absolute;left:50%;bottom:calc(var(--rb,max(17vh,82px)));transform:translateX(-50%);text-align:center;display:none;pointer-events:none;width:92vw}#reelname.on{display:block}
#reelname .t{font:600 clamp(11px,2.2vh,16px)/1.2 ${SERIF};letter-spacing:.34em;text-transform:uppercase;color:var(--c);animation:rnUp .5s .15s both}
#reelname .n{font:400 clamp(28px,8vh,70px)/1.05 ${GORE};color:#ece4d4;text-shadow:0 3px 0 #000,0 0 22px #000;animation:rnHit .42s cubic-bezier(.2,1.5,.4,1) both}
#reelname .d{font:italic 500 clamp(12px,2.4vh,18px)/1.35 ${BOOK};color:#b9b0a0;max-width:720px;margin:.6vh auto 0;animation:rnUp .5s .3s both}
@keyframes rnHit{from{opacity:0;transform:scale(1.5)}}@keyframes rnUp{from{opacity:0;transform:translateY(14px)}}
`;
/** One tag. c: { css (a picture), color, name, sub, seal } */
export const tagHtml = (c) => c.hand !== undefined ? `<div class="tag meat ${c.seal ? 'seal' : ''}" style="--c:${c.color}"><u style="${c.css}"></u>${c.seal ? '' : `<span>${c.name}</span>`}</div>` : `<div class="tag ${c.seal ? 'seal' : ''}" style="--c:${c.color};--p:${(Math.random() * 100) | 0}% ${(Math.random() * 90) | 0}%">${c.seal ? '<i></i>' : `<u style="${c.css}"></u><span>${c.name}</span><em>${c.sub ?? ''}</em>`}</div>`;
// Runs off fast and spends most of its time on the last few tags: that is where the heart is
export const reelAt = (u, n) => n * (1 - (1 - Math.min(1, Math.max(0, u))) ** 3.6);

const T_KICK = { col: 'scale(1,1.05)', barrel: 'translateX(-7%)', hoist: 'translateX(-9%)', drum: 'scale(1.03,1)', deep: 'translateY(-4%)', flip: 'translateY(-7%)', hooks: 'translateY(9%) rotate(2deg)' };
const CHAIN = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 184 40' preserveAspectRatio='none' fill='none' stroke-linecap='round'>${Array.from({ length: 9 }, (_, i) => { const x = i * 20.44 + 10.2, u = (x - 92) / 92, y = 24 - 15 * u * u, a = -Math.atan(30 * u / 92) * 57.3, r = 9.6 + hs(i) * 1.6; return i % 2 ? `<path d='M${x - r - 3} ${y}h${2 * r + 6}' transform='rotate(${a} ${x} ${y})' stroke='#0c0908' stroke-width='7'/><path d='M${x - r - 2} ${y - 1}h${2 * r + 4}' transform='rotate(${a} ${x} ${y})' stroke='#8a8078' stroke-width='3.4'/>` : `<g transform='rotate(${a} ${x} ${y})'><ellipse cx='${x}' cy='${y}' rx='${r + 2}' ry='7' stroke='#0c0908' stroke-width='6.500'/><ellipse cx='${x}' cy='${y - 0.6}' rx='${r + 2}' ry='7' stroke='#6e655e' stroke-width='3.6'/><path d='M${x - r * 0.7} ${y - 6.5}h${r}' stroke='#a89e94' stroke-width='1.2'/></g>`; }).join('')}</svg>`), HOOK = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 60 120' fill='none' stroke-linecap='round'><path d='M30 4c-6 0-6 10 0 10s6-10 0-10M30 14c1 20-3 34 6 50 9 17 2 34-10 32-9-2-12-12-9-22' stroke='#0c0908' stroke-width='9'/><path d='M30 4c-6 0-6 10 0 10s6-10 0-10M30 14c1 20-3 34 6 50 9 17 2 34-10 32-9-2-12-12-9-22' stroke='#77706a' stroke-width='5'/><path d='M31 18c1 18-3 32 5 47' stroke='#b9b0a6' stroke-width='1.4'/><path d='M13 78l4-13 5 12z' fill='#8a827a' stroke='#0c0908' stroke-width='1.4'/></svg>`);
export function makeReel(root) {
  const st = document.createElement('style'); st.textContent = CSS + `:root{--chain:url("${CHAIN}");--hook:url("${HOOK}");--cleaver:url("${assetUrl(cleaver)}")}#hall[data-b=shambles] .ar{width:clamp(74px,15vh,126px)}#hall[data-b=shambles] .ar::before{background:url("${assetUrl(pointing)}") center/contain no-repeat;-webkit-mask:none;mask:none}@media (orientation:portrait){#hall[data-b=shambles] .ar{width:68px;top:24%}}`; document.head.appendChild(st); const mk = (id) => { const e = document.createElement('div'); e.id = id; root.append(e); return e; };
  const dim = mk('reeldim'), el = mk('reel'), nm = mk('reelname'); let strip, hook, cells = [], O = null, t = 0, len = 6, off = 0, at = -1, phase = 0, tickT = 0, list = [], hold = 1;
  let kind = 'row', M = null, was = 0, vel = 0, seen = -1, clock = 0;
  const cog = (p) => { const i = Math.floor(p), f = p - i; return i + (vel > 9 ? f : f * f * f * (f * (f * 6 - 15) + 10) * 0.7 + f * 0.3); };   // the hoist: tooth by tooth
  const place = (p) => {
    if (!M) { strip.style.transform = kind === 'row' ? `translate3d(calc(var(--cw) * ${f3(-p - 0.5)}),0,0)` : `translate3d(0,${f3((kind === 'hoist' ? p - list.length + 1 : -p) * 100)}%,0)`; return; }
    const c = Math.round(p); if (c !== seen) { for (let i = 0; i < cells.length; i++) { const on = i >= c - M.w[0] && i <= c + M.w[1]; if (on !== cells[i].on) { cells[i].on = on; cells[i].classList.toggle('s', on); if (on) cells[i].style.zIndex = kind === 'deep' || kind === 'flip' ? 99 - i : 0; } if (on && kind !== 'deep' && kind !== 'flip') cells[i].style.zIndex = 20 - Math.abs(i - c); } seen = c; }
    for (let i = Math.max(0, c - M.w[0]); i <= Math.min(cells.length - 1, c + M.w[1]); i++) { const [q, o] = M.f(i - p, i, clock, vel); cells[i].style.transform = q; cells[i].style.opacity = o > 0.995 ? 1 : f3(Math.max(0, o)); if (M.in) cells[i].lastChild.style.transform = M.in(i - p, i, clock, vel); }
  };
  const nerve = (c, ms, F = [1, 0, 1, 0]) => c?.querySelector('u')?.animate(F.map((f) => ({ backgroundPositionX: `${f * 50}%`, easing: 'steps(1, end)' })), { duration: ms });   // a picture of it a little more shut
  const api = {
    get on() { return phase > 0 && phase < 3; }, get settled() { return phase === 3; }, get list() { return list; },
    /** o: { win: tag, filler(i): tag, fast, rank 0..4, name, tier, text, delay, tick(u, tag), stop(), reveal() } */
    run(o) {
      O = o; t = -(o.delay ?? 0); len = o.fast ? LEN.fast : LEN.full; at = -1; phase = 1; tickT = 0; hold = o.fast ? 0.35 + 0.35 * (o.rank ?? 0) : (HOLD[o.rank ?? 0] ?? HOLD.at(-1));
      list = Array.from({ length: N + 6 }, (_, i) => (i === N ? o.win : o.filler(i))); const r = Math.random(); off = (Math.random() < 0.6 ? 0.3 + r * 0.17 : r * 0.3) * (Math.random() < 0.5 ? -1 : 1);   // more often than not it stops on the very edge
      el.classList.remove('done', 'beat'); nm.classList.remove('on'); dim.classList.remove('on');
      const id = THEME[o.place] ? o.place : 'iron', T = THEME[id], up = T.reel === 'col' || T.reel === 'hoist'; kind = T.reel; M = MOVE[kind] ?? null; seen = -1; was = 1; vel = 0; clock = 0;
      const H = list.map((c) => `<div class="cell">${kind === 'hooks' ? '<b></b>' : ''}${tagHtml(c)}</div>`); if (kind === 'hoist') H.reverse();
      el.innerHTML = `<div class="${kind} ${up ? 'up' : ''} ${M ? 'free' : ''} mach"><div class="win"><div class="wire"></div><div class="strip">${H.join('')}</div></div></div><div class="${T.ptr} ${id}">${POINTER[id].repeat(T.ptr === 'sides' ? 2 : 1)}</div>`;
      strip = el.querySelector('.strip'); hook = [...el.querySelectorAll('.ptr')]; cells = [...el.querySelectorAll('.cell')]; if (kind === 'hoist') cells.reverse(); place(1); el.classList.toggle('on', !(o.delay > 0));
    },
    /** A press: straight to the end. */
    press() { if (phase === 1) t = len; else if (phase === 2) t = 99; },
    hide() { phase = 0; el.classList.remove('on', 'done', 'beat'); nm.classList.remove('on'); dim.classList.remove('on'); el.innerHTML = ''; cells = []; O = null; },
    update(dt) {
      if (!phase) return; t += dt; clock += dt; tickT = Math.max(0, tickT - dt);
      if (phase === 1) {
        if (t < 0) return; if (!el.classList.contains('on')) el.classList.add('on');
        const u = Math.min(1, t / len), p = 1 + reelAt(u, N - 1 + off), i = Math.round(p); if (dt > 0) { vel += ((p - was) / dt - vel) * Math.min(1, dt * 14); was = p; } place(kind === 'hoist' ? cog(p) : p);
        if (i !== at) { cells[at]?.classList.remove('at'); cells[i]?.classList.add('at'); at = i; O.tick?.(u, list[i]);
          if (tickT <= 0) { tickT = 0.05; for (const h of hook) h.animate([{ transform: T_KICK[kind] ?? 'rotate(-5deg)' }, { transform: 'none' }], { duration: 140, easing: 'ease-out' }); if (u > 0.4 && kind !== 'hooks') cells[i - 1]?.firstChild.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(7deg)' }, { transform: 'rotate(-4deg)' }, { transform: 'rotate(0)' }], { duration: 620, easing: 'ease-out' }); if (kind === 'hooks') { nerve(cells[i], u > 0.6 ? 420 : 200); if (u > 0.3 && i % 2) nerve(cells[i + 1 + (i % 3)], 300); } } }
        if (u >= 1) { phase = 2; t = 0; O.stop?.(); if (kind === 'hooks') nerve(cells[N], 900 + hold * 900, [1, 0, 1, 2, 2, 2, 2, 1, 2]); if ((O.rank ?? 0) >= 2) { el.classList.add('beat'); dim.classList.add('on'); } }
      } else if (phase === 2) {   // it hangs on the edge for a breath, then settles in the middle; the better it is, the longer it makes you wait
        const k = Math.min(1, Math.max(0, (t - 0.22) / 0.28)), e = 1 - (1 - k) ** 3; vel *= Math.exp(-6 * dt); place(N + (kind === 'hoist' ? cog(N + off) - N : off) * (1 - e));
        if (t > 0.5 + hold) { phase = 3; t = 0; el.classList.remove('beat'); el.classList.add('done'); dim.classList.remove('on'); nm.style.setProperty('--c', O.color ?? O.win.color); nm.innerHTML = `<div class="t">${O.tier}</div><div class="n">${O.name}</div><div class="d">${O.text ?? ''}</div>`; nm.classList.add('on'); O.reveal?.(); }
      }
    },
  };
  return api;
}
