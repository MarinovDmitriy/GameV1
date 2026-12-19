// Gamepad-navigable DOM menus. Items: {label, action} | {label, values:[...], get, set} (left/right to change).
// Confirm hold-guard: a menu ignores confirm for INPUT.confirmHoldGuardMs after opening and until the button was released.
import { INPUT } from '../data/balance.js';

const CSS = `
#ui .menu{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;pointer-events:auto;
  background:radial-gradient(ellipse at center,rgba(10,6,12,.55),rgba(0,0,0,.92));font-family:'Trebuchet MS',system-ui,sans-serif}
#ui .menu.on{display:flex}
#ui .menu h1{font-weight:200;letter-spacing:.45em;font-size:clamp(34px,13vh,84px);margin:0 0 6px;color:#efe6d6;text-shadow:0 0 30px rgba(200,40,40,.45)}
#ui .menu h2{font-weight:300;letter-spacing:.3em;font-size:clamp(18px,5vh,30px);margin:0 0 3vh;color:#e8dccb}
#ui .menu .sub{opacity:.6;letter-spacing:.2em;font-size:clamp(10px,2vh,13px);margin-bottom:4vh;text-align:center;max-width:90vw;color:#e8b75a}
#ui .menu .list{display:flex;flex-direction:column;align-items:center;max-height:62vh;overflow-y:auto;overflow-x:hidden;padding:0 8px;scrollbar-width:thin;scrollbar-color:#b3262f transparent}
#ui .menu .item{flex:none;min-width:min(340px,80vw);padding:clamp(5px,1.6vh,11px) 22px;margin:clamp(2px,.6vh,4px);display:flex;justify-content:space-between;gap:30px;
  color:#bdb3a6;letter-spacing:.18em;font-size:clamp(12px,2.6vh,16px);border:1px solid transparent;cursor:pointer;text-transform:uppercase}
#ui .menu .item.sel{color:#fff;border-color:#b3262f;background:linear-gradient(90deg,rgba(179,38,47,.35),rgba(179,38,47,0));box-shadow:inset 3px 0 0 #e23a44}
#ui .menu .item.dis{opacity:.3}
#ui .menu .val{color:#e8b75a}
#ui .menu .arr{display:inline-block;padding:0 10px;font-weight:400;cursor:pointer}
#ui .menu .arr:hover{color:#fff;text-shadow:0 0 8px #e23a44}
#ui .menu .hint{position:absolute;bottom:3vh;opacity:.45;font-size:12px;letter-spacing:.2em}
#ui .menu .ver{position:absolute;bottom:8px;right:12px;opacity:.25;font-size:11px}
`;

export function makeMenus(root) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  const menus = {};
  let active = null, openedAt = 0, waitRelease = false;

  function define(id, { title, sub = '', items, hint = '✕ / Enter — select · ○ / Esc — back', onBack, ver }) {
    const el = document.createElement('div'); el.className = 'menu'; el.id = 'menu-' + id;
    root.appendChild(el);
    menus[id] = { el, title, sub, items, hint, onBack, ver, sel: 0 };
    render(id);
    return menus[id];
  }
  function render(id) {
    const m = menus[id], keep = m.el.querySelector('.list')?.scrollTop ?? 0;
    m.el.innerHTML = `${m.title.startsWith('<') ? m.title : `<h2>${m.title}</h2>`}${m.sub ? `<div class="sub">${m.sub}</div>` : ''}<div class="list">` +
      m.items.map((it, i) => `<div class="item ${i === m.sel ? 'sel' : ''} ${it.disabled ? 'dis' : ''}" data-i="${i}"><span>${it.label}</span>${it.values ? `<span class="val"><b class="arr" data-dir="-1">◂</b> ${fmt(it)} <b class="arr" data-dir="1">▸</b></span>` : ''}</div>`).join('') +
      `</div><div class="hint">${m.hint}</div>${m.ver ? `<div class="ver">${m.ver}</div>` : ''}`;
    // Hover only toggles classes: re-rendering here would replace the element between mousedown and mouseup and eat the click.
    const nodes = m.el.querySelectorAll('.item'), list = m.el.querySelector('.list');
    // short landscape screens (phones): the list scrolls, the selection stays in view
    list.scrollTop = keep; nodes[m.sel]?.scrollIntoView?.({ block: 'nearest' });
    nodes.forEach((n) => {
      n.onmouseenter = () => { if (m.items[+n.dataset.i].disabled) return; m.sel = +n.dataset.i; nodes.forEach((o) => o.classList.toggle('sel', o === n)); };
      n.onclick = (e) => { e.stopPropagation(); m.sel = +n.dataset.i; const d = +(e.target.closest('.arr')?.dataset.dir ?? 0); activate(m, d); };
      n.oncontextmenu = (e) => { e.preventDefault(); m.sel = +n.dataset.i; activate(m, -1); };   // right click = previous value
    });
  }
  const fmt = (it) => { const v = it.get(); return it.format ? it.format(v) : v; };
  function activate(m, dir) {
    const it = m.items[m.sel]; if (!it || it.disabled) return;
    if (it.values) {
      const i = it.values.indexOf(it.get()); const n = it.values[(i + (dir || 1) + it.values.length) % it.values.length];
      it.set(n); render(active);
    } else if (!dir) it.action?.();
  }
  return {
    define,
    open(id) {
      if (active) menus[active].el.classList.remove('on');
      active = id; if (!id) return;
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
      if (ny) { let s = m.sel; do { s = (s + ny + m.items.length) % m.items.length; } while (m.items[s].disabled && s !== m.sel); m.sel = s; render(active); }
      if (nx && m.items[m.sel]?.values) activate(m, nx);
      const guard = performance.now() - openedAt < INPUT.confirmHoldGuardMs || waitRelease;
      if (inp.confirm && !guard) activate(m, 0);
      else if (inp.back && !guard && m.onBack) m.onBack();
    },
  };
}
