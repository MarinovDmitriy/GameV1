// In-run trackers, HUD v3 style: the location's vow (left, under the vitals) and the running omen (right, under the clock).
import { SERIF, BOOK } from './fonts.js';
import { OMENS } from '../progression/omens.js';
import { VOWS, vowText } from '../progression/vows.js';
const CSS = `
#vow,#omen{position:absolute;pointer-events:none;text-shadow:0 1px 2px #000,0 0 6px #000;transition:opacity .4s}
#vow{left:26px;top:128px;width:min(250px,28vw);padding-left:12px;border-left:2px solid #8e0e1c}
#vow.co{top:168px}
#hud.cine #vow,#hud.titled #vow,#hud.titled #omen{opacity:0}
#vow .n{font:600 10px/1 ${SERIF};letter-spacing:.24em;color:#c79a4e;text-transform:uppercase}
#vow .d{font:italic 500 15px/1.25 ${BOOK};color:#e8dcc6;margin:4px 0 5px}
#vow .b{height:3px;background:#0009;box-shadow:0 0 0 1px #4a3620}#vow .b i{display:block;height:100%;width:0;background:linear-gradient(90deg,#8e0e1c,#ff4a52);transition:width .2s}
#vow .c{font:600 10px/1 ${SERIF};letter-spacing:.1em;color:#a8926c;margin-top:5px}
#vow.done{border-color:#f0c060}#vow.done .b i{background:#f0c060}#vow.done .c{color:#f0c060}
#omen{right:22px;top:116px;width:min(220px,26vw);text-align:right;opacity:0}
#omen.on{opacity:1}
#omen .n{font:700 15px/1.1 ${SERIF};letter-spacing:.12em;color:var(--c)}
#omen .d{font:600 8px/1.5 ${SERIF};letter-spacing:.16em;color:#b8a688;margin:4px 0 5px}
#omen .b{height:2px;background:#0009;direction:rtl}#omen .b i{display:block;height:100%;background:var(--c);box-shadow:0 0 6px var(--c)}
`;
export function makeOmenUi(hudRoot) {
  const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
  const vow = document.createElement('div'), om = document.createElement('div'); vow.id = 'vow'; om.id = 'omen';
  vow.innerHTML = '<div class="n"></div><div class="d"></div><div class="b"><i></i></div><div class="c"></div>'; om.innerHTML = '<div class="n"></div><div class="d"></div><div class="b"><i></i></div>';
  hudRoot.append(vow, om);
  const $ = (r, q) => r.querySelector(q); let vk = '', ok = '';
  return {
    update(run, coop) {
      const V = run.vow, key = V ? `${V.id}${V.n}/${V.need}${V.done}${coop}` : '';
      if (key !== vk) {
        vk = key; vow.style.display = V ? '' : 'none';
        if (V) { vow.className = `${coop ? 'co ' : ''}${V.done ? 'done' : ''}`; $(vow, '.n').textContent = VOWS[V.id].name; $(vow, '.d').textContent = vowText(V); $(vow, '.b i').style.width = `${V.n / V.need * 100}%`; $(vow, '.c').textContent = V.done ? 'VOW KEPT' : `${V.n} / ${V.need}`; }
      }
      const O = run.omen, id = O?.id ?? '';
      if (id !== ok) { ok = id; om.classList.toggle('on', !!O); if (O) { om.style.setProperty('--c', OMENS[id].color); $(om, '.n').textContent = OMENS[id].name; $(om, '.d').textContent = OMENS[id].text; } }
      if (O) $(om, '.b i').style.width = `${Math.max(0, O.t / OMENS[id].t) * 100}%`;
    },
  };
}
