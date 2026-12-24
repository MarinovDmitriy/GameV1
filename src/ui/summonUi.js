// Two small panels of co-op: the slab where a code is carved letter by letter (pad, touch, keys, paste) and the call that comes from a friend.
import { SERIF, BOOK } from './fonts.js';
import { CODE_CHARS } from '../net/net.js';
import { plateHtml, coatLine, PORTRAIT_CSS } from './portraits.js';

const CSS = `
#slab,#call{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;pointer-events:auto;font-family:${SERIF};color:#efe6d6;background:radial-gradient(ellipse at center,rgba(20,5,8,.9),rgba(0,0,0,.97));z-index:30}
#slab.on,#call.on{display:flex}
#slab h2,#call h2{font:600 clamp(16px,4.2vh,30px)/1.15 ${SERIF};letter-spacing:.2em;margin:0 0 .8vh;text-align:center;color:#f1e3c4;padding:0 4vw}
#slab p,#call p{font:500 clamp(12px,2.2vh,16px)/1.35 ${BOOK};color:#c9b49a;margin:0 0 2vh;text-align:center;max-width:min(560px,90vw);min-height:1.35em}
#slab .s{display:flex;gap:clamp(4px,.8vw,9px);margin-bottom:2.2vh}
#slab .s b{width:clamp(28px,7vh,52px);height:clamp(34px,8.6vh,64px);display:flex;align-items:center;justify-content:center;font-size:clamp(19px,5vh,38px);color:#fff1e2;border-bottom:3px solid #6d0a14;background:#0a0506cc}
#slab .s b.at{border-color:#e8b75a}#slab .s b.gap{margin-left:clamp(6px,1.4vw,16px)}
#slab .g{display:grid;grid-template-columns:repeat(8,1fr);gap:clamp(3px,.8vh,7px);width:min(560px,92vw)}
#slab .g div{height:clamp(34px,8.2vh,54px);display:flex;align-items:center;justify-content:center;font-size:clamp(14px,2.9vh,21px);background:#0a0506cc;border:1px solid #4a3620;cursor:pointer;color:#bfb19c}
#slab .g div.w{grid-column:span 2;font-size:clamp(9px,1.8vh,13px);letter-spacing:.12em;text-transform:uppercase}#slab .g div.w.go{grid-column:span 4}
#slab .g div.go.ok{background:rgba(120,8,20,.75);border-color:#e23a44;color:#ffe0b0}
#slab .g div.sel,#call .r div.sel{outline:2px solid #e8b75a;outline-offset:-1px;color:#fff}
#call{background:radial-gradient(ellipse at center,rgba(40,4,9,.88),rgba(0,0,0,.95));animation:callIn .35s ease-out}@keyframes callIn{from{opacity:0;transform:scale(1.04)}}
#call .plate{margin-bottom:1vh}
#call .r{display:flex;gap:14px}#call .r div{padding:clamp(9px,2vh,14px) clamp(20px,4vw,42px);border:1px solid #4a3620;background:#0a0506cc;letter-spacing:.16em;font-size:clamp(12px,2.3vh,15px);text-transform:uppercase;cursor:pointer;color:#bfb19c}
#call .r div:first-child{background:rgba(120,8,20,.75);border-color:#e23a44;color:#ffe0b0}
`;
let styled = false;
const style = () => { if (styled) return; styled = true; const s = document.createElement('style'); s.textContent = CSS + PORTRAIT_CSS; document.head.appendChild(s); };

/** hooks: { read(text) → { room } | { friend } | null, done({ room | friend }) } */
export function makeCodeSlab(root, H) {
  style(); const el = document.createElement('div'); el.id = 'slab'; root.appendChild(el);
  const keys = [...CODE_CHARS, 'del', 'paste', 'ok'], C = 8, api = { open: false };
  let text = '', sel = 0, typed = 0, openedAt = 0, note = '';
  const at = (k) => keys.indexOf(k);
  function render() {
    const got = H.read(text);
    el.innerHTML = `<h2>ENTER A CODE</h2><p>${note || 'Eight letters add a friend for good. Five letters open a lobby.'}</p><div class="s">${Array.from({ length: 8 }, (_, i) => `<b class="${i === text.length ? 'at' : ''} ${i === 4 ? 'gap' : ''}">${text[i] ?? ''}</b>`).join('')}</div><div class="g">${keys.map((k, i) => `<div data-i="${i}" class="${i === sel ? 'sel' : ''} ${k.length > 1 ? 'w' : ''} ${k === 'ok' ? `go ${got ? 'ok' : ''}` : ''}">${k === 'del' ? 'Erase' : k === 'paste' ? 'Paste' : k === 'ok' ? (got?.friend ? 'Add friend' : got?.room ? 'Join the lobby' : 'Finish the code') : k}</div>`).join('')}</div>`;
    el.querySelectorAll('[data-i]').forEach((n) => { n.onclick = (e) => { e.stopPropagation(); sel = +n.dataset.i; press(keys[sel]); }; });
  }
  const take = (s) => { const g = H.read(s); note = g ? '' : 'There is no code in that.'; if (g) text = g.friend ?? g.room; render(); };
  function press(k) {
    if (performance.now() - openedAt < 250) return; note = '';
    if (k === 'del') text = text.slice(0, -1);
    else if (k === 'paste') { if (!navigator.clipboard?.readText) note = 'This browser keeps its clipboard shut. Carve it by hand.'; else navigator.clipboard.readText().then((t) => { if (api.open) take(t); }, () => { note = 'This browser keeps its clipboard shut. Carve it by hand.'; if (api.open) render(); }); }
    else if (k === 'ok') { const g = H.read(text); if (g) { api.hide(); H.done(g); return; } note = 'A code has five letters, or eight.'; }
    else if (text.length < 8) text += k;
    render();
  }
  addEventListener('keydown', (e) => {   // by key position, so a Russian layout types the same letters
    if (!api.open || e.ctrlKey || e.metaKey) return; const m = e.code.match(/^(?:Key|Digit|Numpad)([A-Z0-9])$/), k = m?.[1] ?? (e.code === 'Backspace' ? 'del' : /Enter$/.test(e.code) ? 'ok' : '');
    if (!k) return; e.preventDefault(); typed = performance.now(); if (at(k) >= 0) press(k);
  });
  addEventListener('paste', (e) => { if (api.open) take(e.clipboardData?.getData('text')); });
  api.show = () => { api.open = true; text = ''; note = ''; sel = 0; openedAt = performance.now(); el.classList.add('on'); render(); };
  api.hide = () => { api.open = false; el.classList.remove('on'); };
  /** true = the player walked away */
  api.update = (inp) => {
    if (inp.back) { api.hide(); return true; } if (performance.now() - typed < 260) return false;   // W A S D and Enter are letters here, not directions
    const [x, y] = inp.nav, n = CODE_CHARS.length;
    if (x || y) {
      if (sel < n) { const c = sel % C, r = Math.floor(sel / C); if (x) sel = r * C + (c + x + C) % C; else if (y > 0) sel = r < 3 ? sel + C : n + (c < 2 ? 0 : c < 4 ? 1 : 2); else sel = r ? sel - C : n + (c < 2 ? 0 : c < 4 ? 1 : 2); }
      else if (x) sel = n + (sel - n + x + 3) % 3; else sel = (y < 0 ? n - C : 0) + (sel - n) * 2;
      el.querySelector('.sel')?.classList.remove('sel'); el.querySelector(`[data-i="${sel}"]`)?.classList.add('sel');
    }
    if (inp.confirm) press(keys[sel]); return false;
  };
  return api;
}

/** A friend at the door. show({ title, text, coat, yes, no, onYes, onNo }); one at a time. */
export function makeCallUi(root) {
  style(); const el = document.createElement('div'); el.id = 'call'; root.appendChild(el);
  const api = { open: false, key: '' }; let sel = 0, at = 0, held = true, q = null;
  const mark = () => el.querySelectorAll('.r div').forEach((n, i) => n.classList.toggle('sel', i === sel));
  const end = (yes) => { if (!api.open || performance.now() - at < 300) return; const o = q; api.hide(); (yes ? o.onYes : o.onNo)?.(); };
  api.show = (o) => {
    q = o; api.open = true; api.key = o.key ?? ''; sel = 0; at = performance.now(); held = true;
    el.innerHTML = `${plateHtml(o.coat)}<h2>${o.title}</h2><p>${coatLine(o.coat) || o.text}</p><div class="r"><div>${o.yes}</div><div>${o.no}</div></div>`; el.classList.add('on'); mark();
    el.querySelectorAll('.r div').forEach((n, i) => { n.onmouseenter = () => { sel = i; mark(); }; n.onclick = (e) => { e.stopPropagation(); end(i === 0); }; });
  };
  api.hide = () => { api.open = false; api.key = ''; el.classList.remove('on'); };
  api.update = (inp, down) => { if (held && !down) held = false; if (inp.nav[0]) { sel = inp.nav[0] > 0 ? 1 : 0; mark(); } if (held) return; if (inp.confirm) end(sel === 0); else if (inp.back) end(false); };
  return api;
}
