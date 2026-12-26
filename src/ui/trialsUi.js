// Trials: any weapon, any card. Opened from the pause menu over the frozen world; whoever takes something here plays a vigil that does not count.
import { TIER_C } from '../data/balance.js';
import { RARITY } from '../data/balance.js';
import { WEAPONS, TRAIT } from '../data/weapons.js';
import { CARDS, CURSED } from '../data/cards.js';
import { ICON, fmtVal } from './cardsUi.js';
import { weaponIconUrl } from './hudArt.js';
import { SERIF, BOOK } from './fonts.js';
import { skinsOf, RARITY as GRADE, TIERS } from '../progression/skins.js';
import { HANDS, CUT, CUTS } from '../progression/hands.js';
import { thumbCss, warmThumbs, handCss, warmHands } from './thumbs.js';

const TIER = TIER_C, RAR = ['white', 'blue', 'purple', 'gold'];
const CSS = `
#tri{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;pointer-events:auto;padding:2.4vh 3vw;box-sizing:border-box;font-family:${SERIF};color:#efe6d6;background:radial-gradient(ellipse at center,rgba(20,5,8,.86),rgba(0,0,0,.97))}
#tri.on{display:flex}#tri>*{flex:none}
#tri .top{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-bottom:1.4vh}
#tri [data-i]{cursor:pointer}
#tri .b{border:1px solid #4a3620;background:#0a0506cc;padding:clamp(5px,1.2vh,9px) 14px;letter-spacing:.16em;font-size:clamp(10px,1.9vh,13px);text-transform:uppercase;color:#bfb19c}
#tri .b.act{color:#ffe0b0;border-color:#e23a44;background:rgba(120,8,20,.6)}
#tri .g{flex:1 1 0;min-height:0;overflow-y:auto;width:min(1150px,95vw);display:grid;gap:6px;align-content:start;scrollbar-width:thin;scrollbar-color:#8e0e1c transparent}
#tri .g.w{grid-template-columns:repeat(var(--n),1fr)}#tri .g.c{grid-template-columns:repeat(var(--n),1fr)}
#tri .t{border:1px solid #ffffff1c;border-left:3px solid var(--c);background:#0b0709cc;padding:6px 9px;min-width:0}
#tri .t i{display:block;height:clamp(26px,6vh,44px);-webkit-mask:var(--ico) center/contain no-repeat;mask:var(--ico) center/contain no-repeat;background:var(--c);opacity:.9}
#tri .t span{display:block;margin-top:4px;font-size:clamp(9px,1.7vh,12px);letter-spacing:.08em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center}
#tri .t u{display:block;aspect-ratio:320/150;max-height:21vh;margin:0 auto}#tri .t em{display:block;font:600 clamp(8px,1.5vh,11px)/1.3 ${SERIF};letter-spacing:.14em;text-transform:uppercase;text-align:center;color:var(--c)}
#tri .t.act{background:linear-gradient(180deg,#4a0c16cc,#0b0709cc)}
#tri .k{position:relative;border:1px solid var(--c);background:#0b0709cc;height:clamp(40px,9.5vh,66px);display:flex;align-items:center;justify-content:center;color:var(--c);font-size:clamp(18px,4vh,28px)}
#tri .k.no{opacity:.3}#tri .k svg{width:1.2em;height:1.2em}#tri .k u{position:absolute;right:4px;bottom:2px;font-size:11px;text-decoration:none;color:#fff}
#tri [data-i].sel{outline:2px solid #e8b75a;outline-offset:-1px}
#tri .d{width:min(1150px,95vw);box-sizing:border-box;min-height:4.4em;margin-top:1.2vh;padding:8px 14px;border-left:2px solid #6d0a14;background:#0009;font:500 clamp(13px,2.2vh,16px)/1.35 ${BOOK}}#tri .d b{font-family:${SERIF};letter-spacing:.1em;text-transform:uppercase}
#tri .h{opacity:.5;font-size:11px;letter-spacing:.14em;margin-top:.8vh;text-align:center}
`;
const SLOT = { 1: 'I · Firearms', 2: 'II · Blades' };

/** hooks: { run(), weapon(id), card(pick), clear(), full(card), coat(gun) → the skin on it, wear(gun, skin id | null), hand() → the pair on him, wearHand(id | null) } */
export function makeTrialsUi(root, H) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'tri'; root.appendChild(el);
  let tab = 1, rar = 'gold', items = [], nTop = 0, cols = 6, sel = 0, openedAt = 0;
  const api = { open: false }, all = [...CARDS.map((c) => [c, null]), ...CURSED.map((c) => [c, 'cursed'])];
  const rarOf = (c, curse) => curse ?? (c.v[rar] != null ? rar : [...RAR].reverse().find((r) => c.v[r] != null));   // the nearest one the card comes in
  const text = (it) => {
    if (it?.w) { const w = WEAPONS[it.w]; return `<b style="color:${TIER[w.tier]}">${w.name}</b> · ${Math.round(w.dmg)}${w.pellets ? `×${w.pellets}` : ''} damage · ${w.rate}/s · ${Math.round(w.dmg * w.rate * (w.pellets ?? 1))} DPS on paper${w.reload ? ` · ${w.mag} rounds, reload ${w.reload} s${w.shells ? ' each' : ''}` : ''}<br>${TRAIT[it.w] ?? ''}`; }
    if (it?.s !== undefined) return `<b style="color:${it.s ? GRADE[it.s.r].c : '#b9b2a6'}">${it.s ? it.s.name : 'Bare'}</b> · ${WEAPONS[it.gun].name}<br>${it.s ? 'Yours or not, it is on for this vigil. V turns it in your hands.' : 'No coat on it.'}`;
    if (it?.h !== undefined) return `<b style="color:${it.h ? CUT[it.h.r].c : '#b9b2a6'}">${it.h ? it.h.name : 'Your Own'}</b><br>${it.h ? it.h.text : 'The ones you came with.'}`;
    if (it?.c) { const r = rarOf(it.c, it.curse); return `<b style="color:${RARITY.color[r]}">${it.c.name}</b> · held ${H.run().stacks[it.c.id] ?? 0}${H.full(it.c) ? ' · FULL' : ''}<br>${it.curse ? it.c.fmt : fmtVal(it.c, it.c.v[r])}`; }
    return it?.tip ?? '';
  };
  function render() {
    const run = H.run(), W = innerWidth, top = [], body = [], keep = el.querySelector('.g')?.scrollTop ?? 0;
    for (const s of [1, 2]) top.push({ label: SLOT[s], act: tab === s, go: () => { tab = s; }, tip: 'Take any weapon into your hands.' });
    const gun = run.loadout[run.slot]; top.push({ label: '❖ Skins', act: tab === 3, go: () => { tab = 3; }, tip: `Any coat on the ${WEAPONS[gun].name}, owned or not. Take another weapon first to see its own.` });
    top.push({ label: '✦ Cards', act: tab === 4, go: () => { tab = 4; }, tip: 'Take any card, as many copies as you like.' });
    top.push({ label: '❖ Hands', act: tab === 5, go: () => { tab = 5; warmHands(); }, tip: 'Any pair of hands, owned or not, with whatever you are holding.' });
    if (tab === 4) { for (const r of RAR) top.push({ label: r, act: rar === r, col: RARITY.color[r], go: () => { rar = r; }, tip: 'The rarity of the copies you take.' }); top.push({ label: '✕ Burn all cards', go: () => H.clear(), tip: 'Every card, covenant and union is gone.' }); }
    top.push({ label: 'Back', go: () => { api.done = true; }, tip: '' });
    if (tab === 4) for (const [c, curse] of all) body.push({ c, curse, go: () => { if (!H.full(c)) { const r = rarOf(c, curse); H.card({ id: c.id, card: c, rarity: r, value: curse ? 1 : c.v[r], name: c.name }); } } });
    else if (tab === 5) for (const h of [null, ...Object.values(HANDS).sort((a, b) => CUTS.indexOf(b.r) - CUTS.indexOf(a.r))]) body.push({ h, go: () => H.wearHand(h?.id ?? null) });
    else if (tab === 3) { const L = skinsOf(gun).sort((a, b) => TIERS.indexOf(a.r) - TIERS.indexOf(b.r)); if (L.length) warmThumbs([L[0].place]); for (const s of [null, ...L]) body.push({ s, gun, go: () => H.wear(gun, s?.id ?? null) }); }
    else for (const id of Object.keys(WEAPONS).filter((k) => WEAPONS[k].slot === tab).sort((a, b) => WEAPONS[a].tier - WEAPONS[b].tier)) body.push({ w: id, go: () => H.weapon(id) });
    cols = tab === 4 ? (W < 700 ? 8 : 13) : tab === 3 ? (W < 700 ? 2 : 3) : tab === 5 ? (W < 700 ? 3 : 4) : W < 700 ? 3 : 5; items = [...top, ...body]; nTop = top.length; sel = Math.min(sel, items.length - 1);
    el.innerHTML = `<div class="top">${top.map((t, i) => `<div class="b ${t.act ? 'act' : ''}" data-i="${i}" ${t.col ? `style="color:${t.col}"` : ''}>${t.label}</div>`).join('')}</div><div class="g ${tab === 4 ? 'c' : 'w'}" style="--n:${cols}">${body.map((b, k) => {
      const i = nTop + k; if (b.h !== undefined) return `<div class="t ${(H.hand() ?? null) === (b.h?.id ?? null) ? 'act' : ''}" data-i="${i}" style="--c:${b.h ? CUT[b.h.r].c : '#6a6458'}"><u style="${handCss(b.h?.id ?? null)}"></u><span>${b.h ? b.h.name : 'Your Own'}</span><em>${b.h ? CUT[b.h.r].n : 'no gloves, no stranger'}</em></div>`; if (b.s !== undefined) return `<div class="t ${(H.coat(b.gun) ?? null) === (b.s?.id ?? null) ? 'act' : ''}" data-i="${i}" style="--c:${b.s ? GRADE[b.s.r].c : '#6a6458'}"><u style="${thumbCss(b.s ? b.s.id : b.gun)}"></u><span>${b.s ? b.s.name : 'Bare'}</span><em>${b.s ? GRADE[b.s.r].n : 'no coat'}</em></div>`; if (b.w) { const w = WEAPONS[b.w]; return `<div class="t ${run.loadout[w.slot] === b.w ? 'act' : ''}" data-i="${i}" style="--c:${TIER[w.tier]}"><i style="--ico:url('${weaponIconUrl(b.w)}')"></i><span>${w.name}</span></div>`; }
      const n = run.stacks[b.c.id] ?? 0; return `<div class="k ${H.full(b.c) ? 'no' : ''}" data-i="${i}" style="--c:${RARITY.color[rarOf(b.c, b.curse)]}">${ICON[b.c.stat] ?? (b.curse ? '☾' : '✦')}${n ? `<u>×${n}</u>` : ''}</div>`;
    }).join('')}</div><div class="d"></div><div class="h">${tab === 5 ? 'PRESS — PUT THEM ON' : tab === 3 ? 'PRESS — PUT IT ON · V — TURN IT IN YOUR HANDS' : tab === 4 ? 'PRESS — TAKE A COPY' : 'PRESS — INTO YOUR HANDS'} · ○ / ESC — BACK</div>`;
    el.querySelector('.g').scrollTop = keep; mark();
    el.querySelectorAll('[data-i]').forEach((n) => { n.onmouseenter = () => { sel = +n.dataset.i; mark(false); }; n.onclick = () => { sel = +n.dataset.i; press(); }; });
  }
  function mark(scroll = true) {   // moving the choice touches classes only
    el.querySelector('.sel')?.classList.remove('sel'); const n = el.querySelector(`[data-i="${sel}"]`); n?.classList.add('sel'); if (scroll && sel >= nTop) n?.scrollIntoView({ block: 'nearest' }); el.querySelector('.d').innerHTML = text(items[sel]);
  }
  function press() { if (performance.now() - openedAt < 250) return; items[sel]?.go(); if (!api.done) render(); }
  function move(dx, dy) {
    if (sel < nTop) { if (dx) sel = Math.max(0, Math.min(nTop - 1, sel + dx)); else if (dy > 0 && items.length > nTop) sel = nTop; return; }
    const k = sel - nTop, n = items.length - nTop; if (dx) sel = nTop + Math.max(0, Math.min(n - 1, k + dx)); else if (dy < 0 && k < cols) sel = tab - 1; else sel = nTop + Math.max(0, Math.min(n - 1, k + dy * cols));
  }
  api.show = (t = tab) => { tab = t; sel = tab - 1; api.open = true; api.done = false; openedAt = performance.now(); el.classList.add('on'); render(); };
  api.hide = () => { api.open = false; el.classList.remove('on'); };
  /** True when it wants to close. */
  api.update = (inp) => { if (api.done || inp.back) return true; const [x, y] = inp.nav; if (x || y) { move(Math.sign(x), Math.sign(y)); mark(); } if (inp.confirm) press(); return api.done; };
  return api;
}
