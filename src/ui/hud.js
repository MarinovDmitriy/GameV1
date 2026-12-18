// HUD v1 (Stage 1): crosshair, dash charges, debug overlay (F3 / Share).
// Stage 2 adds HP/XP cyber bars, slot bar; Stage 3 skills panel and difficulty bar.
const CSS = `
#hud{position:absolute;inset:0;pointer-events:none;display:none;font-family:'Trebuchet MS',system-ui,sans-serif}
#hud.on{display:block}
#hud .xh{position:absolute;left:50%;top:50%;width:22px;height:22px;transform:translate(-50%,-50%)}
#hud .xh:before,#hud .xh:after{content:'';position:absolute;background:rgba(255,240,230,.85);box-shadow:0 0 3px #000}
#hud .xh:before{left:10px;top:3px;width:2px;height:5px;box-shadow:0 11px 0 rgba(255,240,230,.85)}
#hud .xh:after{top:10px;left:3px;height:2px;width:5px;box-shadow:11px 0 0 rgba(255,240,230,.85)}
#hud .skills{position:absolute;right:34px;bottom:30px;display:flex;gap:10px}
#hud .sk{width:54px;height:54px;border:1px solid rgba(255,255,255,.25);background:rgba(10,8,14,.55);position:relative;transform:skewX(-8deg);overflow:hidden}
#hud .sk .fill{position:absolute;left:0;right:0;bottom:0;background:rgba(226,58,68,.35)}
#hud .sk .lbl{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#eee;font-size:11px;letter-spacing:.1em;transform:skewX(8deg)}
#hud .sk .pips{position:absolute;left:4px;right:4px;top:4px;display:flex;gap:3px}
#hud .sk .pip{flex:1;height:4px;background:#e23a44;box-shadow:0 0 6px #e23a44}
#hud .sk .pip.off{background:rgba(255,255,255,.15);box-shadow:none}
#hud .dbg{position:absolute;left:10px;top:10px;font:12px/1.4 monospace;color:#9f9;background:rgba(0,0,0,.6);padding:6px 9px;display:none;white-space:pre}
#hud .dbg.on{display:block}
`;
export function makeHud(root) {
  const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
  const el = document.createElement('div'); el.id = 'hud';
  el.innerHTML = `<div class="xh"></div><div class="skills"><div class="sk" id="sk-dash"><div class="fill"></div><div class="pips"></div><div class="lbl">DASH</div></div></div><div class="dbg"></div>`;
  root.appendChild(el);
  const dash = el.querySelector('#sk-dash'), dfill = dash.querySelector('.fill'), pips = dash.querySelector('.pips'), dbg = el.querySelector('.dbg');
  let lastPips = '';
  return {
    show(v) { el.classList.toggle('on', v); },
    toggleDebug() { dbg.classList.toggle('on'); },
    update(p, PLAYERDASHCD, debugText) {
      const d = p.dash, key = `${d.charges}/${d.max}`;
      if (key !== lastPips) { pips.innerHTML = Array.from({ length: d.max }, (_, i) => `<div class="pip ${i < d.charges ? '' : 'off'}"></div>`).join(''); lastPips = key; }
      dfill.style.height = d.charges < d.max ? `${100 * Math.max(0, d.cd) / PLAYERDASHCD}%` : '0%';
      if (dbg.classList.contains('on')) dbg.textContent = debugText();
    },
  };
}
