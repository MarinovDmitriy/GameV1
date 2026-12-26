// The arsenal: what you own, what you walk in with and what it wears. DOM over showcase.js (the 3D behind it). Boxes live in hallUi.js.
import { TIER_C } from '../data/balance.js';
import { WEAPONS, TRAIT } from '../data/weapons.js';
import { BONDS } from '../progression/bonds.js';
import { COVENANTS } from '../progression/covenants.js';
import { DEEDS } from '../progression/deeds.js';
import { gunPrice, buyGun } from '../progression/wallet.js';
import { SKINS, RARITY, skinsOf, PLACE_OF } from '../progression/skins.js';
import { LOCATIONS } from '../world/locations.js';
import { HANDS, CUT, CUTS } from '../progression/hands.js';
import { thumbCss, warmThumbs, handCss, warmHands } from './thumbs.js';
import { SERIF, BOOK, GORE } from './fonts.js';

export { TIER_C } from '../data/balance.js'; export const TIER_N = ['Heirloom', 'Common', 'Rare', 'Cursed', 'Unholy', 'Signature'];
const CSS = `
#tbl{position:absolute;inset:0;display:none;pointer-events:auto;font-family:${SERIF};color:#e8dcc6;--pw:clamp(250px,31vw,430px)}
#tbl.on{display:block}#tbl.spin>.ui{opacity:0;pointer-events:none}#tbl>.ui{position:absolute;inset:0;transition:opacity .3s}
#tbl .hd{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:clamp(8px,2vw,30px);padding:clamp(8px,2.4vh,22px) 3vw;background:linear-gradient(180deg,#000d,transparent)}
#tbl .hd h2{font:400 clamp(20px,5vh,42px)/1 ${GORE};margin:0;color:#ded6c6;text-shadow:0 2px 0 #000}
#tbl .tab{cursor:pointer;padding:6px 14px;font-weight:600;font-size:clamp(11px,2.1vh,15px);letter-spacing:.18em;text-transform:uppercase;color:#a89878;border-bottom:2px solid transparent}#tbl .tab.act{color:#ffe6c0;border-color:#d8cbb2}
#tbl .purse{margin-left:auto;display:flex;gap:20px;font-size:clamp(13px,2.6vh,20px);font-weight:700;white-space:nowrap}#tbl .purse small{font:600 .58em/1 ${SERIF};letter-spacing:.2em;opacity:.6;margin-left:.4em}
#tbl .s{color:#9fd8c8}#tbl .m{color:#e8b75a}
#tbl .lf,#tbl .rt{position:absolute;top:clamp(52px,12.5vh,96px);bottom:clamp(30px,7vh,56px);width:var(--pw);box-sizing:border-box}#tbl .lf{left:2.4vw;display:flex;flex-direction:column}#tbl .rt{right:2.4vw;display:flex;flex-direction:column;justify-content:center}
#tbl .g{flex:1;min-height:0;overflow-y:auto;display:grid;grid-template-columns:repeat(3,1fr);gap:6px;align-content:start;scrollbar-width:thin;scrollbar-color:#5a5448 transparent;padding-right:4px}
#tbl .sec{display:flex;gap:6px;margin-bottom:8px}#tbl .sec .tab{flex:1;text-align:center;background:#0e0e0dc0;padding:7px 4px;letter-spacing:.12em}
#tbl .w{position:relative;height:clamp(54px,12vh,92px);background:linear-gradient(180deg,#121211d8,#1b1a18d8);border-bottom:3px solid var(--c);cursor:pointer}
#tbl .w i{position:absolute;left:0;right:0;margin:auto;top:7%;height:62%;aspect-ratio:320/150;max-width:96%}
#tbl .w span{position:absolute;left:2px;right:2px;bottom:6%;text-align:center;font-weight:600;font-size:clamp(8px,1.5vh,11px);letter-spacing:.05em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#tbl .w.no i{filter:brightness(.65) saturate(.6)}#tbl .w.no span{opacity:.62}#tbl .w.eq{background:linear-gradient(180deg,#3c382f,#1c1a17)}#tbl .w.eq::after{content:'✝';position:absolute;right:5px;top:3px;color:#ff5a4a;font-size:13px}
#tbl .sel{outline:2px solid #e8b75a;outline-offset:-1px}
#tbl .rt .card{background:linear-gradient(180deg,#0d0d0cd8,#070707e8);border-left:3px solid var(--c);padding:clamp(10px,2.4vh,22px)}
#tbl .rt .k{font-weight:600;font-size:clamp(10px,1.8vh,13px);letter-spacing:.24em;text-transform:uppercase;color:var(--c)}#tbl .rt .n{font:400 clamp(20px,4.8vh,38px)/1.1 ${GORE};margin:.4vh 0 1vh;color:#f4e8d2}
#tbl .rt p{margin:0 0 1.2vh;font:500 clamp(12px,2.3vh,17px)/1.35 ${BOOK};color:#d4c4a6}#tbl .rt .st{display:flex;gap:16px;margin-bottom:1.2vh;font-size:clamp(11px,2vh,15px);font-weight:700}#tbl .rt .st small{display:block;font-weight:600;font-size:.68em;letter-spacing:.16em;opacity:.55}
#tbl .btn{cursor:pointer;text-align:center;margin-top:1vh;padding:clamp(8px,1.8vh,14px);font-weight:700;font-size:clamp(12px,2.3vh,17px);letter-spacing:.14em;text-transform:uppercase;color:#15110c;background:linear-gradient(180deg,#cdbf9f,#8f8267);border:1px solid #e8dcc0}
#tbl .btn.off{background:#161513;border-color:#3a3731;color:#8a8272;cursor:default}#tbl .btn.alt{background:#0d0708;border-color:#5a4028;color:#c9b08a;font-size:clamp(10px,1.9vh,13px)}
#tbl .co{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin-bottom:1vh}#tbl .co div{position:relative;aspect-ratio:320/178;background:#141312;border-bottom:3px solid var(--c);cursor:pointer}#tbl .co u{position:absolute;left:3%;right:3%;top:4%;aspect-ratio:320/150}#tbl .co .no u{filter:brightness(.6) saturate(.6)}#tbl .co .on{background:#38342c}
#tbl .ht{position:absolute;left:0;right:0;bottom:10px;text-align:center;font:italic 500 clamp(11px,2vh,15px)/1 ${BOOK};opacity:.6}
#tbl .mid{position:absolute;left:var(--pw);right:var(--pw);top:14vh;bottom:8vh;cursor:grab}
@media (orientation:portrait){#tbl .hd{flex-wrap:wrap;gap:4px 10px;padding:8px 3vw}#tbl .hd h2{font-size:25px;width:100%}#tbl .hd .tab{padding:5px 9px;font-size:12px;letter-spacing:.1em}#tbl .purse{gap:12px;font-size:15px}#tbl .purse small{display:none}#tbl .rt .n{font-size:24px}#tbl .rt p{font-size:14px;margin-bottom:6px}#tbl .rt.low{bottom:42px}#tbl .lf{left:3vw;right:3vw;width:auto;top:auto;height:30vh;bottom:42px}#tbl .rt{left:3vw;right:3vw;width:auto;top:auto;bottom:calc(30vh + 50px)}#tbl .rt .card{padding:10px 14px}#tbl .g{grid-template-columns:repeat(4,1fr)}#tbl .mid{left:0;right:0;top:12vh;bottom:62vh}}
`;
const fmt = (n) => Math.floor(n).toLocaleString('en').replace(/,/g, ' ');
const SOUL = (n) => `<span class="s">✦ ${fmt(n)}</span>`;

/** H: { wallet(), guns(): owned ids, pick(slot) → id, choose(slot, id), save(), scene (showcase), worn(gun) → skin id, wear(gun, skin id | null), hand() → the pair on him, wearHand(id | null) } */
export function makeTableUi(root, H) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'tbl'; el.innerHTML = '<div class="ui"></div>'; root.appendChild(el); const ui = el.firstChild;
  let slot = 1, items = [], nTop = 0, nList = 0, cols = 3, sel = 0, asked = null, openedAt = 0, peek = null, note = '', keep = 0;
  const api = { open: false, done: false }, V = H.scene;
  const deedOf = (id) => DEEDS.find((d) => d.give.gun === id || d.give.blade === id);
  const sorted = () => Object.keys(WEAPONS).filter((id) => WEAPONS[id].slot === slot).sort((a, b) => WEAPONS[a].tier - WEAPONS[b].tier || gunPrice(a) - gunPrice(b));
  const act = (it) => it?.go?.(), pairs = () => [null, ...Object.values(HANDS).sort((a, b) => (H.wallet().hands.includes(b.id) - H.wallet().hands.includes(a.id)) || CUTS.indexOf(b.r) - CUTS.indexOf(a.r))].map((h) => ({ hand: h, go: () => handPress(h) }));
  /** What is on the plate in the third tab: hands. null: his own. */
  const plate = () => (items[sel]?.hand !== undefined ? items[sel].hand : HANDS[H.hand()] ?? null), hasHand = (h) => !h || H.wallet().hands.includes(h.id);
  function handPress(h) { if (!hasHand(h)) { note = 'Not yours yet. They lie on the butcher\'s table, in the hall.'; return; } H.wearHand(h?.id ?? null); note = h ? 'They fit. They fit very well.' : 'Your own are back.'; }
  function handCard() {
    const h = plate(), has = hasHand(h), on = (H.hand() ?? null) === (h?.id ?? null);
    return `<div class="card" style="--c:${h ? CUT[h.r].c : '#a89878'}"><div class="k">${h ? CUT[h.r].n : 'As you were born'} · hands</div><div class="n">${h ? h.name : 'Your Own'}</div><p>${h ? h.text : 'The ones you came with.'}</p>${h?.of ? `<p style="opacity:.75">Made for ${SKINS[h.of].name}, worn with anything.</p>` : ''}<div class="btn ${on || !has ? 'off' : ''}" data-go="hand">${on ? 'You are wearing them' : has ? 'Put them on' : 'Not yours yet'}</div>${note ? `<p style="margin-top:1vh">${note}</p>` : ''}</div>`;
  }
  function gunPress(id) {
    const own = H.guns(), W = H.wallet(); if (own.includes(id)) { H.choose(WEAPONS[id].slot, id); note = `${WEAPONS[id].name} goes with you.`; asked = null; return; }
    if (W.souls < gunPrice(id)) { note = 'Not enough souls. She does not lend.'; return; }
    if (asked !== id) { asked = id; note = ''; return; }
    if (buyGun(W, own, id)) { H.save(); H.choose(WEAPONS[id].slot, id); note = `${WEAPONS[id].name} is yours.`; V.show(id, true); } asked = null;
  }
  const coatOf = (gun) => (peek && SKINS[peek]?.gun === gun ? peek : H.worn(gun));
  function look() {   // the 3D follows the choice
    if (slot === 3) { const h = plate(); V.side = 0; V.lift = innerWidth > innerHeight ? 0 : 0.23; V.tone(h ? CUT[h.r].c : '#a89878'); V.show(h?.id ?? null); return; } const id = cur(); V.side = 0; V.lift = innerWidth > innerHeight ? 0 : 0.23; V.tone(TIER_C[WEAPONS[id].tier]); V.show(id, false, coatOf(id));
  }
  const cur = () => items[sel]?.id ?? items[sel]?.gun ?? H.pick(slot);
  function coat(s) {   // a coat you own goes on (or comes off), one you do not is only shown
    if (H.wallet().skins.includes(s.id)) { H.wear(s.gun, H.worn(s.gun) === s.id ? null : s.id); peek = null; note = H.worn(s.gun) ? `${s.name}. It is on.` : ''; } else { peek = peek === s.id ? null : s.id; note = peek ? `${s.name}, ${RARITY[s.r].n}. It lies somewhere in ${LOCATIONS.find((l) => l.id === PLACE_OF[s.gun]).name}.` : ''; }
    look();
  }
  function right() {
    if (slot === 3) return handCard(); const W = H.wallet(), own = H.guns();
    const id = cur(), w = WEAPONS[id], has = own.includes(id), on = H.pick(w.slot) === id, d = deedOf(id), p = gunPrice(id), B = BONDS[id], C = COVENANTS[B.f];
    return `<div class="card" style="--c:${TIER_C[w.tier]}"><div class="k">${TIER_N[w.tier]} · ${w.slot === 2 ? 'blade' : 'firearm'}</div><div class="n">${w.name}</div>`
      + `<div class="st"><span>${w.dmg}${w.pellets ? `×${w.pellets}` : ''}<small>DAMAGE</small></span><span>${w.rate}<small>A SECOND</small></span><span>${Math.round(w.dmg * w.rate * (w.pellets ?? 1))}<small>ON PAPER</small></span></div>`
      + `<div class="co">${skinsOf(id).map((s) => `<div data-i="${items.findIndex((q) => q.coat === s)}" class="${W.skins.includes(s.id) ? '' : 'no'} ${coatOf(id) === s.id ? 'on' : ''}" style="--c:${RARITY[s.r].c}" title="${s.name}"><u style="${thumbCss(s.id)}"></u></div>`).join('')}</div>`
      + `<p>${TRAIT[id] ?? ''}</p><p style="color:${C.color}">${C.icon} ${C.name}</p>`
      + `<div class="btn ${on || (!has && W.souls < p) ? 'off' : ''}" data-go="gun">${on ? 'In your hands' : has ? 'Take it with you' : asked === id ? `Press again · pay ✦ ${fmt(p)}` : `Buy · ✦ ${fmt(p)}`}</div>`
      + (!has && d ? `<p style="margin-top:1vh">Or free, for a deed: ${d.name}. ${d.text}.</p>` : '') + (note ? `<p style="margin-top:1vh">${note}</p>` : '') + '</div>';
  }
  function render() {
    const W = H.wallet(), own = H.guns(), top = [{ label: 'Leave', go: () => { api.done = true; } }];
    for (const s of [1, 2, 3]) top.push({ sec: true, label: ['', 'Firearms', 'Blades', 'Hands'][s], act: slot === s, go: () => { slot = s; keep = 0; asked = null; note = ''; peek = null; sel = s; look(); } }); const third = slot === 3, g = third ? null : items[sel]?.id ?? items[sel]?.gun ?? H.pick(slot), list = third ? pairs() : sorted().map((id) => ({ id, go: () => gunPress(id) })), coats = third ? [] : skinsOf(WEAPONS[g].slot === slot ? g : H.pick(slot)).map((s) => ({ gun: s.gun, coat: s, go: () => coat(s) }));
    items = [...top, ...list, ...coats]; nTop = top.length; nList = list.length; sel = Math.min(sel, items.length - 1); cols = innerWidth > innerHeight ? 3 : 4;
    const T = (t, i) => `<div class="tab ${t.act ? 'act' : ''}" data-i="${i}">${t.label}</div>`;
    ui.innerHTML = `<div class="mid"></div><div class="hd"><h2>Arsenal</h2>${top.map((t, i) => (t.sec ? '' : T(t, i))).join('')}<div class="purse"><span class="s">✦ ${fmt(W.souls)}<small>SOULS</small></span><span class="m">◉ ${fmt(W.coins)}<small>COINS</small></span></div></div>`
      + `<div class="lf"><div class="sec">${top.map((t, i) => (t.sec ? T(t, i) : '')).join('')}</div><div class="g">${list.map((b, k) => { if (third) return `<div class="w ${hasHand(b.hand) ? '' : 'no'} ${(H.hand() ?? null) === (b.hand?.id ?? null) ? 'eq' : ''}" data-i="${nTop + k}" style="--c:${b.hand ? CUT[b.hand.r].c : '#a89878'}"><i style="${handCss(b.hand?.id ?? null)}"></i><span>${b.hand ? b.hand.name : 'Your Own'}</span></div>`; const w = WEAPONS[b.id]; return `<div class="w ${own.includes(b.id) ? '' : 'no'} ${H.pick(slot) === b.id ? 'eq' : ''}" data-i="${nTop + k}" style="--c:${TIER_C[w.tier]};"><i style="${thumbCss(H.worn(b.id) ?? b.id)}"></i><span>${w.name}</span></div>`; }).join('')}</div></div>`
      + `<div class="rt">${right()}</div><div class="ht">${third ? 'Worn with every weapon, seen by whoever walks beside you' : 'One firearm and one blade go with you'} · ○ / Esc — back</div>`;
    const gl = ui.querySelector('.g'); if (gl) { gl.scrollTop = keep; gl.onscroll = () => { keep = gl.scrollTop; }; }
    ui.querySelectorAll('[data-i]').forEach((n) => { n.onclick = () => { const i = +n.dataset.i, same = i === sel; sel = i; note = ''; if (i < nTop || items[i].coat) act(items[i]); else { if (!same) { asked = null; peek = null; } look(); } render(); }; n.ondblclick = () => { if (+n.dataset.i >= nTop && (third || H.guns().includes(items[sel]?.id))) { act(items[sel]); render(); } }; });
    wire(); const m = ui.querySelector('.mid'); m.onpointerdown = (e) => { m.setPointerCapture(e.pointerId); let x = e.clientX, y = e.clientY; m.onpointermove = (q) => { V.drag(q.clientX - x, q.clientY - y); x = q.clientX; y = q.clientY; }; }; m.onpointerup = m.onpointercancel = () => { V.release(); m.onpointermove = null; };
    mark();
  }
  function wire() { ui.querySelectorAll('[data-go]').forEach((n) => { n.onclick = () => { if (slot === 3) handPress(plate()); else gunPress(cur()); render(); }; }); }
  function mark(scroll = false) {
    ui.querySelector('.sel')?.classList.remove('sel'); const n = ui.querySelector(`[data-i="${sel}"]`); n?.classList.add('sel'); if (scroll && sel >= nTop) n?.scrollIntoView({ block: 'nearest' });
  }
  function move(dx, dy) {
    const k = sel - nTop, c = k - nList, gun = slot === 3 ? null : cur(); note = ''; asked = null; peek = null;
    if (k < 0) { if (dx) sel = Math.max(0, Math.min(nTop - 1, sel + dx)); else if (dy > 0) sel = nTop; }
    else if (c >= 0) { const to = c + (dx || dy * 3), n = items.length - nTop - nList; if ((dx < 0 && c % 3 === 0) || to < 0) sel = nTop + sorted().indexOf(gun); else if (to < n) sel = nTop + nList + to; }   // the coats of the gun you came from
    else if (slot !== 3 && dx > 0 && (k % cols === cols - 1 || k === nList - 1)) sel = nTop + nList; else if (dx) sel = nTop + Math.max(0, Math.min(nList - 1, k + dx)); else if (dy < 0 && k < cols) sel = slot; else sel = nTop + Math.max(0, Math.min(nList - 1, k + dy * cols));
    if (sel >= nTop) look(); render(); mark(true);
  }
  api.show = () => { slot = 1; peek = null; warmThumbs(); warmHands(); sel = 1; note = ''; asked = null; keep = 0; api.open = true; api.done = false; openedAt = performance.now(); el.classList.add('on'); render(); look(); };
  api.hide = () => { if (!api.open) return; api.open = false; el.classList.remove('on'); ui.innerHTML = ''; V.clear(); };
  /** True when it wants to close. */
  api.update = (dt, inp) => {
    const late = performance.now() - openedAt > 280;
    if (api.done || (inp.back && late)) return true;
    const [x, y] = inp.nav; if (x || y) move(Math.sign(x), Math.sign(y)); if (inp.confirm && late) { act(items[sel]); if (!api.done) render(); } return api.done;
  };
  return api;
}
