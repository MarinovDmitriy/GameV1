// Gamepad-navigable DOM menus. Items: {label, action} | {label, values:[...], get, set} (left/right to change) | {label, slider:[min,max,step], get, set, format} (drag, or left/right).
// Confirm hold-guard: a menu ignores confirm for INPUT.confirmHoldGuardMs after opening and until the button was released.
import { INPUT } from '../data/balance.js';
import { SERIF, BOOK } from './fonts.js';

const CSS = `
#ui .menu{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;pointer-events:auto;
  background:radial-gradient(ellipse 70% 80% at 50% 45%,rgba(14,6,8,.5),rgba(0,0,0,.94)),linear-gradient(180deg,rgba(90,4,12,.22),transparent 30%,transparent 75%,rgba(40,2,6,.35));
  font-family:${BOOK};color:#eadfce}
#ui .menu.on{display:flex;animation:mnIn .32s ease-out}
#ui .menu::before{content:'';position:absolute;inset:-20% 0 0 0;pointer-events:none;opacity:.45;
  background:radial-gradient(1.5px 1.5px at 12% 80%,#ffb060,transparent),radial-gradient(1px 1px at 30% 60%,#ff7a40,transparent),radial-gradient(2px 2px at 55% 90%,#ffc070,transparent),
  radial-gradient(1px 1px at 70% 70%,#ff9050,transparent),radial-gradient(1.5px 1.5px at 85% 85%,#ffb060,transparent),radial-gradient(1px 1px at 42% 75%,#ffd090,transparent);
  background-size:100% 50%;animation:mnEmber 9s linear infinite}
#ui .menu::after{content:'';position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 18vh rgba(0,0,0,.9);
  background:repeating-linear-gradient(0deg,rgba(255,255,255,.012) 0 1px,transparent 1px 3px)}
@keyframes mnIn{from{opacity:0;transform:scale(1.025)}}
@keyframes mnEmber{from{background-position:0 0}to{background-position:0 -100%}}
@keyframes mnGlow{50%{filter:drop-shadow(0 0 22px rgba(210,20,40,.55)) drop-shadow(0 2px 0 #000)}}
@keyframes mnSweep{from{background-position:-120% 0,0 0}to{background-position:220% 0,0 0}}
@keyframes mnSpin{to{transform:rotate(360deg)}}
#ui .menu .crest{width:clamp(54px,12vh,96px);height:clamp(54px,12vh,96px);margin-bottom:1.2vh;position:relative;z-index:1}
#ui .menu .crest .ring{transform-origin:50px 50px;animation:mnSpin 80s linear infinite}
#ui .menu h1{font:700 clamp(34px,12vh,92px)/1 ${SERIF};letter-spacing:.3em;margin:0 0 .6vh;padding-left:.3em;position:relative;z-index:1;
  background:linear-gradient(180deg,#f3e8d6 0%,#d9c6a8 34%,#8f1420 66%,#4a040b 100%);-webkit-background-clip:text;background-clip:text;color:transparent;
  filter:drop-shadow(0 0 14px rgba(190,16,32,.4)) drop-shadow(0 2px 0 #000);animation:mnGlow 5s ease-in-out infinite,mnFlick 11s step-end infinite}
@keyframes mnFlick{0%,61%,63.2%,64.6%,100%{opacity:1}62%,64%{opacity:.35}}
#ui .menu h2{font:600 clamp(18px,4.6vh,32px)/1.1 ${SERIF};letter-spacing:.26em;padding-left:.26em;margin:0 0 1.2vh;text-align:center;color:#f1e3c4;text-shadow:0 0 18px rgba(200,20,40,.35),0 2px 0 #000;position:relative;z-index:1}
#ui .menu h2::after{content:'';display:block;margin:1.1vh auto 0;width:min(320px,60vw);height:12px;
  background:radial-gradient(circle at 50% 50%,#c79a4e 0 2.5px,transparent 3px),linear-gradient(90deg,transparent,#8e6a32 30%,#f3dc9c 50%,#8e6a32 70%,transparent) center/100% 1px no-repeat}
#ui .menu .sub{position:relative;z-index:1;letter-spacing:.32em;font:600 clamp(9px,1.7vh,12px)/1.4 ${SERIF};margin:0 0 3.4vh;text-align:center;max-width:90vw;color:#c79a4e;display:flex;align-items:center;justify-content:center;gap:14px;opacity:.85}
#ui .menu .sub::before,#ui .menu .sub::after{content:'';flex:none;width:8vw;height:9px;background:radial-gradient(circle at 100% 50%,#b01020 0 3px,transparent 3.5px),linear-gradient(90deg,transparent,#c79a4e) left center/calc(100% - 8px) 1px no-repeat}
#ui .menu .sub::after{transform:scaleX(-1)}
#ui .menu .list{position:relative;z-index:1;display:flex;flex-direction:column;align-items:stretch;max-height:60vh;overflow-y:auto;overflow-x:hidden;padding:clamp(8px,1.6vh,16px) 10px;
  scrollbar-width:thin;scrollbar-color:#8e0e1c transparent;
  background:linear-gradient(90deg,rgba(5,1,2,.9),rgba(5,1,2,.6) 70%,rgba(5,1,2,.15));border:0;border-left:2px solid #6d0a14;box-shadow:-14px 0 40px -18px rgba(200,10,30,.55)}
#ui .menu .frame{position:relative;z-index:1}
#ui .menu .frame i{position:absolute;pointer-events:none;z-index:2;width:3px;left:-1px;border-radius:0 0 3px 3px;background:linear-gradient(180deg,#6d0a14,#a30d1c 70%,#d5202e);top:100%;height:14px;animation:mnDrip 7s ease-in infinite}
#ui .menu .frame i:nth-child(1){height:34px}
#ui .menu .frame i:nth-child(2){left:5px;width:2px;height:16px;animation-delay:-3s}
#ui .menu .frame i:nth-child(3){left:-6px;width:2px;height:22px;animation-delay:-5s}
#ui .menu .frame i:nth-child(4){display:none}
@keyframes mnDrip{0%{transform:scaleY(.2);transform-origin:50% 0}70%{transform:scaleY(1);transform-origin:50% 0}100%{transform:scaleY(1.25);transform-origin:50% 0;opacity:.25}}
#ui .menu .item{flex:none;min-width:min(360px,80vw);padding:clamp(5px,1.5vh,10px) 26px;margin:clamp(1px,.4vh,3px) 0;display:flex;justify-content:space-between;align-items:center;gap:30px;
  color:#bfb19c;letter-spacing:.2em;font:600 clamp(11px,2.3vh,15px)/1.2 ${SERIF};border:1px solid transparent;cursor:pointer;text-transform:uppercase;transition:color .15s,padding .15s;position:relative;text-shadow:0 1px 0 #000}
#ui .menu .item::after{display:none}
#ui .menu .item::before,#ui .menu .item::after{content:'';position:absolute;top:50%;width:7px;height:7px;background:#e23a44;transform:translateY(-50%) rotate(45deg) scale(.2);opacity:0;transition:.15s;box-shadow:0 0 8px #e23a44}
#ui .menu .item::before{left:9px}
#ui .menu .item::after{right:9px}
#ui .menu .item.sel::before,#ui .menu .item.sel::after{opacity:1;transform:translateY(-50%) rotate(45deg) scale(1)}
#ui .menu .item.sel{color:#fff1e2;text-shadow:0 0 14px rgba(255,40,50,.9),0 1px 0 #000;padding-left:36px;padding-right:16px;
  background:linear-gradient(100deg,transparent 30%,rgba(255,220,170,.1) 50%,transparent 70%) no-repeat,linear-gradient(90deg,rgba(150,8,20,.85),rgba(110,4,14,.5) 45%,transparent 92%);background-size:50% 100%,100% 100%;animation:mnSweep 2.8s ease-in-out infinite;
}
#ui .menu .item.dis{opacity:.3}
#ui .menu .grp{flex:none;margin:clamp(8px,2vh,16px) 0 2px;padding:0 26px 4px;font:600 clamp(11px,1.9vh,14px)/1 ${BOOK};letter-spacing:.22em;text-transform:uppercase;color:#a8895c;border-bottom:1px solid rgba(168,137,92,.28)}
#ui .menu .item small{font:italic 500 clamp(11px,2vh,14px)/1 ${BOOK};letter-spacing:.06em;text-transform:none;color:#9b8a72}
#ui .menu .val{color:#e8b75a;font-family:${SERIF}}
#ui .menu .arr{display:inline-block;padding:0 10px;font-weight:400;cursor:pointer;color:#8e6a32}
#ui .menu .arr:hover{color:#fff;text-shadow:0 0 8px #e23a44}
#ui .menu .sl{position:relative;display:inline-block;vertical-align:middle;width:clamp(110px,19vw,220px);height:22px;margin-right:12px;cursor:ew-resize;touch-action:none}
#ui .menu .sl::before{content:'';position:absolute;left:0;right:0;top:9px;height:4px;background:#2a1a12;box-shadow:0 0 0 1px #6e4a1e88}
#ui .menu .sl u{position:absolute;top:9px;height:4px;background:linear-gradient(90deg,#8e0e1c,#e23a44)}
#ui .menu .sl s{position:absolute;top:5px;width:11px;height:11px;margin-left:-6px;background:#e8b75a;transform:rotate(45deg);box-shadow:0 0 0 1px #000,0 0 8px rgba(232,183,90,.5)}
#ui .menu .sl+b{display:inline-block;min-width:3.6em;text-align:right;font-weight:600}
#ui .menu.dock{align-items:flex-start;padding-left:max(3vw,18px);box-sizing:border-box;background:linear-gradient(90deg,rgba(4,2,3,.9),rgba(4,2,3,.55) 34%,transparent 56%)}
#ui .menu.dock::before,#ui .menu.dock::after{display:none}
#ui .menu.dock .list{max-height:68vh}#ui .menu.dock .item{min-width:min(300px,46vw);gap:18px;padding-left:24px;padding-right:24px}#ui .menu.dock .sub{margin-bottom:2vh;justify-content:flex-start}#ui .menu.dock .sub::before,#ui .menu.dock .sub::after{display:none}
#ui .menu .hint{position:absolute;bottom:3vh;z-index:1;opacity:.6;font:italic 500 14px/1 ${BOOK};letter-spacing:.12em;color:#b8a688}
#ui .menu .ver{position:absolute;bottom:8px;right:14px;z-index:1;opacity:.35;font:600 10px/1 ${SERIF};letter-spacing:.2em;color:#c79a4e}
#ui .menu .crest + h1{margin-top:0}
#ui :is(#menu-title,#menu-gameover){align-items:flex-start;padding-left:max(6vw,24px);box-sizing:border-box;background:linear-gradient(90deg,rgba(2,0,1,.8),transparent 46%)}
#ui :is(#menu-title,#menu-gameover) .crest{display:none}#ui :is(#menu-title,#menu-gameover) h1{letter-spacing:.14em;padding:0;font-size:clamp(34px,12.5vh,104px)}#ui :is(#menu-title,#menu-gameover) .sub{justify-content:flex-start;text-align:left;margin-bottom:2.4vh;color:#a8202c;max-width:52vw}#ui :is(#menu-title,#menu-gameover) .sub::before,#ui :is(#menu-title,#menu-gameover) .sub::after{display:none}#ui :is(#menu-title,#menu-gameover) .duo{justify-content:flex-start}#ui :is(#menu-title,#menu-gameover) .hint{left:max(6vw,24px)}
#ui #menu-gameover h2{font-size:clamp(28px,9vh,76px);letter-spacing:.08em;padding:0;text-align:left;background:linear-gradient(180deg,#f3e8d6,#d9c6a8 34%,#8f1420 70%,#4a040b);-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:none}#ui #menu-gameover h2::after{display:none}#ui #menu-gameover .sub{color:#c9b49a}
#ui .menu:not(#menu-title):not(#menu-gameover):not(.dock){background:radial-gradient(ellipse 80% 90% at 50% 45%,rgba(10,2,4,.62),rgba(0,0,0,.95))}
#ui .menu .duo{position:relative;z-index:1;display:flex;gap:clamp(14px,2.4vw,34px);align-items:stretch;justify-content:center;max-width:96vw}
#ui .menu .duo .frame{align-self:flex-start}
#ui .menu .side{width:clamp(270px,34vw,420px);box-sizing:border-box;padding:clamp(8px,1.6vh,16px);background:linear-gradient(180deg,rgba(12,7,8,.72),rgba(6,3,4,.82));border:0;border-left:2px solid #6d0a14;display:flex;flex-direction:column}
#ui .menu .side .st{display:flex;justify-content:space-between;font:600 clamp(10px,1.9vh,13px)/1 ${SERIF};letter-spacing:.22em;color:#e3c27a;margin-bottom:clamp(6px,1.3vh,12px)}#ui .menu .side .st b{color:#ff6a5a;font-weight:600;letter-spacing:.1em}
#ui .menu .side .g{display:grid;grid-template-columns:repeat(4,1fr);gap:clamp(4px,.9vh,8px)}
#ui .menu .side .c{aspect-ratio:1;max-height:13vh;width:100%;box-sizing:border-box;display:flex;align-items:center;justify-content:center;color:#9b8a72;background:rgba(0,0,0,.45);border:1px solid #4a3620;cursor:pointer;transition:.15s}
#ui .menu .side .c{position:relative;overflow:hidden}#ui .menu .side .c .pic{width:100%;height:100%;opacity:.82;transition:opacity .15s,transform .15s}#ui .menu .side .c:hover .pic,#ui .menu .side .c.cur .pic{opacity:1;transform:scale(1.07)}#ui .menu .side .c.on .pic{opacity:1}#ui .menu .side .c.on::after{content:'';position:absolute;right:0;top:0;border:11px solid;border-color:#e23a44 #e23a44 transparent transparent}
#ui .menu .side .c.on{color:#ffe0b0;border-color:#e23a44;background:radial-gradient(circle,rgba(170,14,30,.75),rgba(50,3,8,.85));box-shadow:0 0 14px rgba(200,20,40,.55)}
#ui .menu .side .c.cur{outline:2px solid #e8b75a;outline-offset:1px}
#ui .menu .side .d{margin-top:clamp(6px,1.4vh,12px);min-height:clamp(96px,23vh,150px);display:flex;gap:12px;font:500 clamp(12px,2.1vh,15px)/1.3 ${BOOK};color:#cbb898}#ui .menu .side .d p{margin:.35em 0 0}#ui .menu .side .d>.pic{flex:none;width:clamp(72px,17vh,112px);height:clamp(72px,17vh,112px);border:1px solid #4a3620}#ui .menu .side .d b{display:block;margin-bottom:.35em;font:600 clamp(11px,2vh,14px)/1.3 ${SERIF};letter-spacing:.1em;color:#f3d99c}
@media (orientation:portrait){#ui .menu h2{font-size:clamp(16px,5.4vw,30px);letter-spacing:.16em;text-align:center}#ui .menu .duo .frame{align-self:center}#ui .menu .duo{flex-direction:column;align-items:center}#ui .menu .side{width:min(360px,88vw)}#ui .menu .side .g{grid-template-columns:repeat(6,1fr)}}
`;

export function makeMenus(root) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  const menus = {};
  let active = null, openedAt = 0, waitRelease = false;

  function define(id, { title, sub = '', items, hint = '✕ / Enter — select · ○ / Esc — back', onBack, ver, dock, side }) {
    const el = document.createElement('div'); el.className = dock ? 'menu dock' : 'menu'; el.id = 'menu-' + id;
    root.appendChild(el);
    menus[id] = { el, title, sub, items, hint, onBack, ver, get side() { return side?.cells.length ? side : null; }, sc: -1, sel: 0 };
    render(id);
    return menus[id];
  }
  function render(id) {
    const m = menus[id], keep = m.el.querySelector('.list')?.scrollTop ?? 0;
    m.el.innerHTML = `${m.title.startsWith('<') ? m.title : `<h2>${m.title}</h2>`}${m.sub ? `<div class="sub">${m.sub}</div>` : ''}<div class="duo"><div class="frame"><i></i><i></i><i></i><i></i><div class="list">` +
      m.items.map((it, i) => `${it.head ? `<div class="grp">${it.head}</div>` : ''}<div class="item ${i === m.sel ? 'sel' : ''} ${it.disabled ? 'dis' : ''}" data-i="${i}"><span>${it.label}</span>${it.values ? `<span class="val"><b class="arr" data-dir="-1">◂</b> ${fmt(it)} <b class="arr" data-dir="1">▸</b></span>` : it.slider ? `<span class="val"><span class="sl"><u></u><s></s></span><b></b></span>` : ''}</div>`).join('') +
      `</div></div>${sideHtml(m)}</div><div class="hint">${m.hint}</div>${m.ver ? `<div class="ver">${m.ver}</div>` : ''}`;
    // Hover only toggles classes: re-rendering here would replace the element between mousedown and mouseup and eat the click.
    const nodes = m.el.querySelectorAll('.item'), list = m.el.querySelector('.list');
    // short landscape screens (phones): the list scrolls, the selection stays in view
    list.scrollTop = keep;
    const sn = nodes[m.sel];   // keep the selection in view by scrolling the list only (scrollIntoView also scrolled #ui sideways)
    if (sn) { const t = sn.offsetTop, b = t + sn.offsetHeight; if (t < list.scrollTop) list.scrollTop = t; else if (b > list.scrollTop + list.clientHeight) list.scrollTop = b - list.clientHeight; }
    m.el.querySelectorAll('.side .c').forEach((n) => { const i = +n.dataset.c; n.onclick = (e) => { e.stopPropagation(); m.sc = -1; m.sd = i; m.side.cells[i].toggle(); render(id); }; n.onmouseenter = () => { if (m.sd !== i) { m.sd = i; tell(m); } }; });
    nodes.forEach((n) => {
      const it0 = m.items[+n.dataset.i], bar = n.querySelector('.sl');
      if (bar) {   // dragging repaints this row only: a re-render would take the bar away from under the pointer
        const [lo, hi, step] = it0.slider, at = (e) => { const r = bar.getBoundingClientRect(); it0.set(snap(lo + (hi - lo) * Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), lo, hi, step)); m.items.forEach((o, i) => { if (o.slider) paint(nodes[i], o); }); };
        paint(n, it0);
        bar.onpointerdown = (e) => { e.preventDefault(); e.stopPropagation(); m.sel = +n.dataset.i; nodes.forEach((o) => o.classList.toggle('sel', o === n)); bar.setPointerCapture(e.pointerId); at(e); bar.onpointermove = at; };
        bar.onpointerup = bar.onpointercancel = () => { bar.onpointermove = null; };
        bar.onclick = (e) => e.stopPropagation();
      }
      n.onmouseenter = () => { if (m.items[+n.dataset.i].disabled) return; m.sel = +n.dataset.i; nodes.forEach((o) => o.classList.toggle('sel', o === n)); };
      n.onclick = (e) => { e.stopPropagation(); m.sel = +n.dataset.i; const d = +(e.target.closest('.arr')?.dataset.dir ?? 0); activate(m, d); };
      n.oncontextmenu = (e) => { e.preventDefault(); m.sel = +n.dataset.i; activate(m, -1); };   // right click = previous value
    });
  }
  /** Panel beside the list: a grid of signs; a press reads and toggles one. m.sc = the sign under the pad (-1: the list has focus), m.sd = the one described. */
  function sideHtml(m) {
    const S = m.side; if (!S) return ''; const D = S.cells[m.sd ?? -1];
    return `<div class="side"><div class="st"><span>${S.title}</span><b>${S.note()}</b></div><div class="g">${S.cells.map((c, i) => `<div class="c ${c.on() ? 'on' : ''} ${i === m.sc ? 'cur' : ''}" data-c="${i}">${c.icon}</div>`).join('')}</div><div class="d">${about(S, D)}</div></div>`;
  }
  const about = (S, D) => (D ? `${D.icon}<div><b>${D.name}</b>${D.deal ?? ''}<p>${D.text}</p></div>` : `<p>${S.empty}</p>`);
  const tell = (m) => { m.el.querySelector('.side .d').innerHTML = about(m.side, m.side.cells[m.sd]); };   // pointing only rewrites the words: the sign under the pointer stays the same element
  const cols = (m) => getComputedStyle(m.el.querySelector('.side .g')).gridTemplateColumns.split(' ').length;
  const snap = (v, lo, hi, step) => +Math.max(lo, Math.min(hi, lo + Math.round((v - lo) / step) * step)).toFixed(3);
  function paint(n, it) {
    const [lo, hi] = it.slider, v = it.get(), k = (x) => (x - lo) / (hi - lo) * 100, z = lo < 0 ? k(0) : 0, p = k(v), [u, s] = n.querySelector('.sl').children;
    u.style.left = `${Math.min(z, p)}%`; u.style.width = `${Math.abs(p - z)}%`; s.style.left = `${p}%`; n.querySelector('.sl+b').textContent = it.format ? it.format(v) : v;
  }
  const fmt = (it) => { const v = it.get(); return it.format ? it.format(v) : v; };
  function activate(m, dir) {
    const it = m.items[m.sel]; if (!it || it.disabled) return;
    if (it.slider) { if (dir) { const [lo, hi, step] = it.slider; it.set(snap(it.get() + dir * step, lo, hi, step)); render(active); } }
    else if (it.values) {
      const i = it.values.indexOf(it.get()); const n = it.values[(i + (dir || 1) + it.values.length) % it.values.length];
      it.set(n); render(active);
    } else if (!dir) it.action?.();
  }
  return {
    define,
    open(id) {
      if (active) menus[active].el.classList.remove('on');
      active = id; if (!id) return; menus[id].sc = menus[id].sd = -1;
      menus[id].el.classList.add('on'); render(id); openedAt = performance.now(); waitRelease = true;
    },
    close() { if (active) menus[active].el.classList.remove('on'); active = null; },
    get active() { return active; },
    rerender() { if (active) render(active); },
    update(inp, confirmHeld) {
      if (!active) return;
      const m = menus[active];
      if (waitRelease && !confirmHeld) waitRelease = false;
      const [nx, ny] = inp.nav;
      if (m.side && (m.sc >= 0 || (nx > 0 && !m.items[m.sel]?.values && !m.items[m.sel]?.slider))) {
        const n = m.side.cells.length, C = cols(m), was = m.sc;
        if (m.sc < 0) m.sc = 0;
        else if (nx < 0 && m.sc % C === 0) m.sc = -1;
        else if (nx) m.sc = Math.min(n - 1, m.sc + nx);
        else if (ny) m.sc = (m.sc + ny * C + n) % n;
        if (m.sc !== was) { if (m.sc >= 0) m.sd = m.sc; render(active); return; }
        if (inp.confirm && !(performance.now() - openedAt < INPUT.confirmHoldGuardMs || waitRelease)) { m.side.cells[m.sc].toggle(); render(active); return; }
        if (inp.back && m.onBack) { m.sc = -1; render(active); }
        return;
      }
      if (ny) { let s = m.sel; do { s = (s + ny + m.items.length) % m.items.length; } while (m.items[s].disabled && s !== m.sel); m.sel = s; render(active); }
      if (nx && (m.items[m.sel]?.values || m.items[m.sel]?.slider)) activate(m, nx);
      const guard = performance.now() - openedAt < INPUT.confirmHoldGuardMs || waitRelease;
      if (inp.confirm && !guard) activate(m, 0);
      else if (inp.back && !guard && m.onBack) m.onBack();
    },
  };
}
