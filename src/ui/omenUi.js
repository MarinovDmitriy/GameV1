// In-run trackers, HUD v3 style. Left, under the vitals: the location's vow, the errand of the dead, the bargains struck.
// Right, under the clock: the running omen, the rite of the place, the blessing it left.
import { SERIF, BOOK } from './fonts.js';
import { OMENS } from '../progression/omens.js';
import { VOWS, vowText } from '../progression/vows.js';
import { QUESTS, questLine } from '../progression/quests.js';
import { pactIcon } from './pactIcons.js';
import { PACTS } from '../progression/pacts.js';
import { RITES, riteText } from '../world/rites.js';
const CSS = `
#trkL,#trkR{position:absolute;pointer-events:none;text-shadow:0 1px 2px #000,0 0 6px #000;transition:opacity .4s;display:flex;flex-direction:column;gap:12px}
#trkL{left:26px;top:136px;width:min(250px,22vw)}#trkL.co{top:168px}
#trkR{right:22px;top:116px;width:min(230px,27vw);text-align:right}
#hud.cine #trkL,#hud.titled #trkL,#hud.titled #trkR{opacity:0}
.trk{display:none}.trk.on{display:block}
.trk .n{font:600 10px/1.1 ${SERIF};letter-spacing:.24em;text-transform:uppercase;color:var(--c)}
.trk .d{color:#e8dcc6;margin:4px 0 5px}
.trk .b{height:3px;background:#0009;box-shadow:0 0 0 1px #4a3620}.trk .b i{display:block;height:100%;width:0;background:var(--g,var(--c));transition:width .2s}
.trk .c{font:600 10px/1 ${SERIF};letter-spacing:.1em;color:#a8926c;margin-top:5px;display:flex;justify-content:space-between}
#trkL .trk{padding-left:12px;border-left:2px solid var(--e)}
#trkL .d{font:italic 500 15px/1.25 ${BOOK}}
#trkR .n{font-size:14px;letter-spacing:.12em;font-weight:700}#trkR .d{font:600 8.5px/1.5 ${SERIF};letter-spacing:.16em;color:#cbb898}
#trkR .b{height:2px;box-shadow:none;direction:rtl}#trkR .b i{box-shadow:0 0 6px var(--c)}
#vow{--c:#c79a4e;--e:#8e0e1c;--g:linear-gradient(90deg,#8e0e1c,#ff4a52)}#vow.done{--e:#f0c060;--g:#f0c060}#vow.done .c{color:#f0c060}
#quest{--c:#8fc8ff;--e:#3a6a9a;--g:linear-gradient(90deg,#2a5a8a,#8fc8ff)}#quest.late{--e:#d0142a}#quest.late .tm{color:#ff4a52}
#rite.warn .b i{background:#ff3048;box-shadow:0 0 8px #ff3048}
#pacts{font:600 10px/1.7 ${SERIF};letter-spacing:.12em;color:#d8707c;text-transform:uppercase}#pacts b{display:inline-block;width:28px;color:#ff5a6a;font-size:13px}#pacts .pic{width:20px;height:20px;vertical-align:-6px;border:1px solid #6d0a14}#pacts div{margin-bottom:3px}
@media (max-height:460px){#trkL{gap:7px;top:130px}#trkL.co{top:168px}.trk .d{margin:2px 0 3px}#trkL .d{font-size:13px}#pacts{line-height:1.3}}
`;
export function makeOmenUi(hudRoot) {
  const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
  const L = document.createElement('div'), R = document.createElement('div'); L.id = 'trkL'; R.id = 'trkR'; hudRoot.append(L, R);
  const mk = (root, id, foot = false) => { const e = document.createElement('div'); e.id = id; e.className = 'trk'; e.innerHTML = `<div class="n"></div><div class="d"></div><div class="b"><i></i></div>${foot ? '<div class="c"><span class="cn"></span><span class="tm"></span></div>' : ''}`; root.appendChild(e); const last = {};
    const q = (k) => e.querySelector(k), nodes = { n: q('.n'), d: q('.d'), i: q('.b i'), cn: q('.cn'), tm: q('.tm') };
    const text = (k, v) => { if (last[k] !== v) { last[k] = v; nodes[k].textContent = v; } };
    return { e, text, bar: (k) => { const v = `${(Math.max(0, Math.min(1, k)) * 100).toFixed(1)}%`; if (last.bar !== v) { last.bar = v; nodes.i.style.width = v; } }, cls: (c) => { if (last.cls !== c) { last.cls = c; e.className = `trk ${c}`; } }, color: (c) => { if (last.c !== c) { last.c = c; e.style.setProperty('--c', c); } } }; };
  const vow = mk(L, 'vow', true), quest = mk(L, 'quest', true), omen = mk(R, 'omen'), rite = mk(R, 'rite'), bless = mk(R, 'bless');
  const pacts = document.createElement('div'); pacts.id = 'pacts'; L.appendChild(pacts); let pk = '', co = null;
  return {
    update(run, coop, boss = false) {
      if (coop !== co) { co = coop; L.classList.toggle('co', !!coop); }
      const V = run.vow; vow.cls(V ? `on ${V.done ? 'done' : ''}` : '');
      if (V) { vow.text('n', VOWS[V.id].name); vow.text('d', vowText(V)); vow.bar(V.n / V.need); vow.text('cn', V.done ? 'VOW KEPT' : `${V.n} / ${V.need}`); }
      const Q = run.quest; quest.cls(Q ? `on ${Q.t < 15 ? 'late' : ''}` : '');
      if (Q) { const l = questLine(Q), t = Math.max(0, Math.ceil(Q.t)); quest.text('n', QUESTS[Q.id].name); quest.text('d', l.text.charAt(0) + l.text.slice(1).toLowerCase()); quest.bar(l.k); quest.text('cn', l.n); quest.text('tm', boss ? 'WAITS' : `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`); }
      const O = run.omen; omen.cls(O ? 'on' : ''); if (O) { const D = OMENS[O.id]; omen.color(D.color); omen.text('n', D.name); omen.text('d', D.text); omen.bar(O.t / D.t); }
      const T = run.rite; rite.cls(T ? `on ${(T.cold ?? 0) > 0.6 ? 'warn' : ''}` : '');
      if (T) { const D = RITES[T.id]; rite.color(D.color); rite.text('n', D.name); rite.text('d', T.id === 'hangedwood' ? `${riteText(T)} · ${T.n}` : T.id === 'coven' ? `${riteText(T)} · ${T.n} BROKEN` : T.id === 'cloister' ? `${riteText(T)} · COLD ${Math.round((T.cold ?? 0) * 100)}%` : T.id === 'throne' ? `${riteText(T)} · ${Math.min(3, T.hit)} OF 3 SINS` : riteText(T)); rite.bar(T.t / D.t); }
      const B = run.bless; bless.cls(B ? 'on' : ''); if (B) { bless.color('#f0c060'); bless.text('n', B.name); bless.text('d', `${Math.ceil(B.t)} S`); bless.bar(B.t / 30); }
      const key = (run.pacts ?? []).join(); if (key !== pk) { pk = key; pacts.innerHTML = (run.pacts ?? []).map((id) => `<div><b>${pactIcon(id)}</b>${PACTS[id]?.name ?? ''}</div>`).join(''); }
    },
  };
}
