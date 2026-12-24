// The Mask's table: what you own, what you walk in with, and what can still be won from her. DOM over showcase.js (the 3D behind it).
import { WEAPONS, TRAIT } from '../data/weapons.js';
import { BONDS } from '../progression/bonds.js';
import { COVENANTS } from '../progression/covenants.js';
import { DEEDS } from '../progression/deeds.js';
import { GUN_CASE, caseCost, caseOdds, gunPrice, openGunCase, buyGun } from '../progression/wallet.js';
import { weaponIconUrl } from './hudArt.js';
import { makeReel } from './reelUi.js';
import { SERIF, BOOK, GORE } from './fonts.js';

export const TIER_C = ['#a89a86', '#d8cbb2', '#8a6ad8', '#d8202c', '#ffae3a'], TIER_N = ['Heirloom', 'Common', 'Rare', 'Cursed', 'Unholy'];
const CSS = `
#tbl{position:absolute;inset:0;display:none;pointer-events:auto;font-family:${SERIF};color:#e8dcc6;--pw:clamp(250px,31vw,430px)}
#tbl.on{display:block}#tbl.spin>.ui{opacity:0;pointer-events:none}#tbl>.ui{position:absolute;inset:0;transition:opacity .3s}
#tbl .hd{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:clamp(8px,2vw,30px);padding:clamp(8px,2.4vh,22px) 3vw;background:linear-gradient(180deg,#000d,transparent)}
#tbl .hd h2{font:400 clamp(20px,5vh,42px)/1 ${GORE};margin:0;color:#c9141f;text-shadow:0 2px 0 #000}
#tbl .tab{cursor:pointer;padding:6px 14px;font-weight:600;font-size:clamp(11px,2.1vh,15px);letter-spacing:.18em;text-transform:uppercase;color:#a89878;border-bottom:2px solid transparent}#tbl .tab.act{color:#ffe6c0;border-color:#c9141f}
#tbl .purse{margin-left:auto;display:flex;gap:20px;font-size:clamp(13px,2.6vh,20px);font-weight:700;white-space:nowrap}#tbl .purse small{font:600 .58em/1 ${SERIF};letter-spacing:.2em;opacity:.6;margin-left:.4em}
#tbl .s{color:#9fd8c8}#tbl .m{color:#e8b75a}
#tbl .lf,#tbl .rt{position:absolute;top:clamp(52px,12.5vh,96px);bottom:clamp(30px,7vh,56px);width:var(--pw);box-sizing:border-box}#tbl .lf{left:2.4vw;display:flex;flex-direction:column}#tbl .rt{right:2.4vw;display:flex;flex-direction:column;justify-content:center}
#tbl .g{flex:1;min-height:0;overflow-y:auto;display:grid;grid-template-columns:repeat(3,1fr);gap:6px;align-content:start;scrollbar-width:thin;scrollbar-color:#8e0e1c transparent;padding-right:4px}
#tbl .sec{display:flex;gap:6px;margin-bottom:8px}#tbl .sec .tab{flex:1;text-align:center;background:#0a0506c0;padding:7px 4px;letter-spacing:.12em}
#tbl .w{position:relative;height:clamp(54px,12vh,92px);background:linear-gradient(180deg,#0c0809d0,#150e10d0);border-bottom:3px solid var(--c);cursor:pointer}
#tbl .w i{position:absolute;left:8%;right:8%;top:8%;height:56%;-webkit-mask:var(--ico) center/contain no-repeat;mask:var(--ico) center/contain no-repeat;background:linear-gradient(180deg,#efe2c6,var(--c))}
#tbl .w span{position:absolute;left:2px;right:2px;bottom:6%;text-align:center;font-weight:600;font-size:clamp(8px,1.5vh,11px);letter-spacing:.05em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#tbl .w.no i{background:#6a5450}#tbl .w.no span{opacity:.62}#tbl .w.eq{background:linear-gradient(180deg,#4a0c16,#1c0a0e)}#tbl .w.eq::after{content:'✝';position:absolute;right:5px;top:3px;color:#ff5a4a;font-size:13px}
#tbl .sel{outline:2px solid #e8b75a;outline-offset:-1px}
#tbl .rt .card{background:linear-gradient(180deg,#0a0406d8,#060203e8);border-left:3px solid var(--c);padding:clamp(10px,2.4vh,22px)}
#tbl .rt .k{font-weight:600;font-size:clamp(10px,1.8vh,13px);letter-spacing:.24em;text-transform:uppercase;color:var(--c)}#tbl .rt .n{font:400 clamp(20px,4.8vh,38px)/1.1 ${GORE};margin:.4vh 0 1vh;color:#f4e8d2}
#tbl .rt p{margin:0 0 1.2vh;font:500 clamp(12px,2.3vh,17px)/1.35 ${BOOK};color:#d4c4a6}#tbl .rt .st{display:flex;gap:16px;margin-bottom:1.2vh;font-size:clamp(11px,2vh,15px);font-weight:700}#tbl .rt .st small{display:block;font-weight:600;font-size:.68em;letter-spacing:.16em;opacity:.55}
#tbl .btn{cursor:pointer;text-align:center;margin-top:1vh;padding:clamp(8px,1.8vh,14px);font-weight:700;font-size:clamp(12px,2.3vh,17px);letter-spacing:.14em;text-transform:uppercase;color:#ffe9cf;background:linear-gradient(180deg,#8e0e1c,#4a040b);border:1px solid #c9242f}
#tbl .btn.off{background:#120a0b;border-color:#3a2626;color:#7a6a58;cursor:default}#tbl .btn.alt{background:#0d0708;border-color:#5a4028;color:#c9b08a;font-size:clamp(10px,1.9vh,13px)}
#tbl .odds{display:grid;grid-template-columns:auto 1fr auto;gap:6px 10px;align-items:center;margin-bottom:1.4vh;font-weight:600;font-size:clamp(11px,2vh,14px)}#tbl .odds b{height:5px;background:#241416;display:block}#tbl .odds b i{display:block;height:100%;background:var(--c)}
#tbl .ht{position:absolute;left:0;right:0;bottom:10px;text-align:center;font:italic 500 clamp(11px,2vh,15px)/1 ${BOOK};opacity:.6}
#tbl .mid{position:absolute;left:var(--pw);right:var(--pw);top:14vh;bottom:8vh;cursor:grab}
@media (orientation:portrait){#tbl .hd{flex-wrap:wrap;gap:4px 10px;padding:8px 3vw}#tbl .hd h2{font-size:25px;width:100%}#tbl .hd .tab{padding:5px 9px;font-size:12px;letter-spacing:.1em}#tbl .purse{gap:12px;font-size:15px}#tbl .purse small{display:none}#tbl .rt .n{font-size:24px}#tbl .rt p{font-size:14px;margin-bottom:6px}#tbl .rt.low{bottom:42px}#tbl .lf{left:3vw;right:3vw;width:auto;top:auto;height:30vh;bottom:42px}#tbl .rt{left:3vw;right:3vw;width:auto;top:auto;bottom:calc(30vh + 50px)}#tbl .rt .card{padding:10px 14px}#tbl .g{grid-template-columns:repeat(4,1fr)}#tbl .mid{left:0;right:0;top:12vh;bottom:62vh}}
`;
const fmt = (n) => Math.floor(n).toLocaleString('en').replace(/,/g, ' ');
const SOUL = (n) => `<span class="s">✦ ${fmt(n)}</span>`;

/** H: { wallet(), guns(): owned ids, pick(slot) → id, choose(slot, id), save(), scene (showcase), fast(), setFast(v) } */
export function makeTableUi(root, H) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'tbl'; el.innerHTML = '<div class="ui"></div>'; root.appendChild(el); const ui = el.firstChild, reel = makeReel(el);
  let tab = 0, slot = 1, items = [], nTop = 0, nList = 0, cols = 3, sel = 0, asked = null, openedAt = 0, last = null, note = '', keep = 0;
  const api = { open: false, done: false }, V = H.scene;
  const deedOf = (id) => DEEDS.find((d) => d.give.gun === id || d.give.blade === id);
  const sorted = () => Object.keys(WEAPONS).filter((id) => WEAPONS[id].slot === slot).sort((a, b) => WEAPONS[a].tier - WEAPONS[b].tier || gunPrice(a) - gunPrice(b));
  const act = (it) => it?.go?.();
  function gunPress(id) {
    const own = H.guns(), W = H.wallet(); if (own.includes(id)) { H.choose(WEAPONS[id].slot, id); note = `${WEAPONS[id].name} goes with you.`; asked = null; return; }
    if (W.souls < gunPrice(id)) { note = 'Not enough souls. She does not lend.'; return; }
    if (asked !== id) { asked = id; note = ''; return; }
    if (buyGun(W, own, id)) { H.save(); H.choose(WEAPONS[id].slot, id); note = `${WEAPONS[id].name} is yours.`; V.show(id, true); } asked = null;
  }
  function openCase() {
    const own = H.guns(), got = openGunCase(H.wallet(), own); if (!got) { note = Object.keys(caseOdds(own)).length ? 'Not enough souls. Go and make some.' : 'She has nothing left that you do not own.'; return; }
    H.save(); last = got.id; openedAt = performance.now();   // the press that opened it does not skip it
    const w = WEAPONS[got.id], pool = Object.keys(WEAPONS).filter((id) => WEAPONS[id].tier > 0), cell = (id) => ({ icon: weaponIconUrl(id), color: TIER_C[WEAPONS[id].tier], name: WEAPONS[id].name });
    const filler = () => { let r = Math.random() * 100, t = 1; for (const k in GUN_CASE.odds) if ((r -= GUN_CASE.odds[k]) < 0) { t = +k; break; } const L = pool.filter((id) => WEAPONS[id].tier === t); return cell(L[Math.floor(Math.random() * L.length)]); };
    el.classList.add('spin'); V.side = 0; V.lift = 0; V.show(null); V.tone('#8a0a16'); V.coffin(true); const fast = H.fast(); V.burst();
    reel.run({ win: cell(got.id), filler, fast, delay: fast ? 0.15 : 0.75, name: w.name, tier: `${TIER_N[w.tier]} · ${w.slot === 2 ? 'blade' : 'firearm'}`, text: TRAIT[got.id] ?? '', stop: () => V.tone(TIER_C[w.tier]), reveal: () => V.show(got.id, true) });
  }
  function look() {   // the 3D follows the choice
    const it = items[sel]; V.side = innerWidth > innerHeight && tab === 1 ? -0.34 : 0; V.lift = innerWidth > innerHeight ? 0 : tab === 1 ? 0.2 : 0.23;
    if (tab === 0) { const id = it?.id ?? H.pick(slot); V.coffin(false); V.tone(TIER_C[WEAPONS[id].tier]); V.show(id); } else { V.show(null); V.coffin(true); }
  }
  function right() {
    const W = H.wallet(), own = H.guns();
    if (tab === 1) {
      const odds = caseOdds(own), c = caseCost(W), any = Object.keys(odds).length;
      return `<div class="card" style="--c:#c9141f"><div class="k">The Coffin of Iron</div><div class="n">Weapon Case</div><p>${any ? 'Something in there wants a new hand. Never one you already own: every coffin you open makes the next one dearer.' : 'It is empty. You took everything that was ever buried in it.'}</p>`
        + `<div class="odds">${Object.entries(odds).map(([t, p]) => `<span style="color:${TIER_C[t]}">${TIER_N[t]}</span><b><i style="--c:${TIER_C[t]};width:${p.toFixed(1)}%"></i></b><span>${p.toFixed(p < 10 ? 1 : 0)}%</span>`).join('')}</div>`
        + `<div class="btn ${any && W.souls >= c ? '' : 'off'}" data-go="case">${any ? `Break the seal · ✦ ${fmt(c)}` : 'Empty'}</div><div class="btn alt" data-go="fast">${H.fast() ? 'Short ceremony' : 'Full ceremony'}</div>${note ? `<p style="margin-top:1vh">${note}</p>` : ''}</div>`;
    }
    const id = items[sel]?.id ?? H.pick(slot), w = WEAPONS[id], has = own.includes(id), on = H.pick(w.slot) === id, d = deedOf(id), p = gunPrice(id), B = BONDS[id], C = COVENANTS[B.f];
    return `<div class="card" style="--c:${TIER_C[w.tier]}"><div class="k">${TIER_N[w.tier]} · ${w.slot === 2 ? 'blade' : 'firearm'}</div><div class="n">${w.name}</div>`
      + `<div class="st"><span>${w.dmg}${w.pellets ? `×${w.pellets}` : ''}<small>DAMAGE</small></span><span>${w.rate}<small>A SECOND</small></span><span>${Math.round(w.dmg * w.rate * (w.pellets ?? 1))}<small>ON PAPER</small></span></div>`
      + `<p>${TRAIT[id] ?? ''}</p><p style="color:${C.color}">${C.icon} ${C.name}</p>`
      + `<div class="btn ${on || (!has && W.souls < p) ? 'off' : ''}" data-go="gun">${on ? 'In your hands' : has ? 'Take it with you' : asked === id ? `Press again · pay ✦ ${fmt(p)}` : `Buy · ✦ ${fmt(p)}`}</div>`
      + (!has && d ? `<p style="margin-top:1vh">Or free, for a deed: ${d.name}. ${d.text}.</p>` : '') + (note ? `<p style="margin-top:1vh">${note}</p>` : '') + '</div>';
  }
  function render() {
    const W = H.wallet(), own = H.guns(), top = [['Arsenal', 0], ['Case', 1]].map(([label, k]) => ({ label, act: tab === k, go: () => { tab = k; sel = k; note = ''; asked = null; look(); } })); top.push({ label: 'Leave', go: () => { api.done = true; } });
    let list = []; if (tab === 0) { for (const s of [1, 2]) top.push({ sec: true, label: s === 1 ? 'Firearms' : 'Blades', act: slot === s, go: () => { slot = s; keep = 0; asked = null; note = ''; look(); } }); list = sorted().map((id) => ({ id, go: () => gunPress(id) })); } else list = [{ go: openCase, big: 'case' }, { go: () => H.setFast(!H.fast()), big: 'fast' }];
    items = [...top, ...list]; nTop = top.length; nList = list.length; sel = Math.min(sel, items.length - 1); cols = tab === 0 ? (innerWidth > innerHeight ? 3 : 4) : 1;
    const T = (t, i) => `<div class="tab ${t.act ? 'act' : ''}" data-i="${i}">${t.label}</div>`;
    ui.innerHTML = `<div class="mid"></div><div class="hd"><h2>The Mask's Table</h2>${top.map((t, i) => (t.sec ? '' : T(t, i))).join('')}<div class="purse"><span class="s">✦ ${fmt(W.souls)}<small>SOULS</small></span><span class="m">◉ ${fmt(W.coins)}<small>COINS</small></span></div></div>`
      + (tab === 0 ? `<div class="lf"><div class="sec">${top.map((t, i) => (t.sec ? T(t, i) : '')).join('')}</div><div class="g">${list.map((b, k) => { const w = WEAPONS[b.id]; return `<div class="w ${own.includes(b.id) ? '' : 'no'} ${H.pick(slot) === b.id ? 'eq' : ''}" data-i="${nTop + k}" style="--c:${TIER_C[w.tier]};--ico:url('${weaponIconUrl(b.id)}')"><i></i><span>${w.name}</span></div>`; }).join('')}</div></div>` : '')
      + `<div class="rt ${tab === 1 ? 'low' : ''}">${right()}</div><div class="ht">${tab === 0 ? 'One firearm and one blade go with you' : 'Souls come from everything you kill'} · ○ / Esc — back</div>`;
    const g = ui.querySelector('.g'); if (g) { g.scrollTop = keep; g.onscroll = () => { keep = g.scrollTop; }; }
    ui.querySelectorAll('[data-i]').forEach((n) => { n.onclick = () => { const i = +n.dataset.i, same = i === sel; sel = i; note = ''; if (i < nTop) act(items[i]); else { if (!same) asked = null; look(); } render(); }; n.ondblclick = () => { if (+n.dataset.i >= nTop && H.guns().includes(items[sel]?.id)) { act(items[sel]); render(); } }; });
    wire(); const m = ui.querySelector('.mid'); m.onpointerdown = (e) => { m.setPointerCapture(e.pointerId); let x = e.clientX; m.onpointermove = (q) => { V.drag(q.clientX - x); x = q.clientX; }; }; m.onpointerup = m.onpointercancel = () => { m.onpointermove = null; };
    mark();
  }
  function wire() { ui.querySelectorAll('[data-go]').forEach((n) => { n.onclick = () => { const k = n.dataset.go; if (k === 'case') openCase(); else if (k === 'fast') H.setFast(!H.fast()); else gunPress(items[sel]?.id ?? H.pick(slot)); render(); }; }); }
  function mark(scroll = false) {
    ui.querySelector('.sel')?.classList.remove('sel'); const it = items[sel], n = it?.big ? ui.querySelector(`[data-go="${it.big}"]`) : ui.querySelector(`[data-i="${sel}"]`); n?.classList.add('sel'); if (scroll && sel >= nTop) n?.scrollIntoView({ block: 'nearest' });
  }
  function move(dx, dy) {
    const k = sel - nTop; note = ''; asked = null;
    if (k < 0) { if (dx) sel = Math.max(0, Math.min(nTop - 1, sel + dx)); else if (dy > 0) sel = nTop; } else if (dx) sel = nTop + Math.max(0, Math.min(nList - 1, k + dx)); else if (dy < 0 && k < cols) sel = tab === 0 ? 2 + slot : tab; else sel = nTop + Math.max(0, Math.min(nList - 1, k + dy * cols));
    if (sel >= nTop && tab === 0) look(); ui.querySelector('.rt').innerHTML = right(); wire(); mark(true);
  }
  function endSpin() { reel.hide(); el.classList.remove('spin'); if (last) { slot = WEAPONS[last].slot; tab = 0; render(); sel = nTop + sorted().indexOf(last); note = 'It came to you. Press to take it along.'; last = null; look(); render(); mark(true); } }
  el.addEventListener('click', () => { if (reel.on && performance.now() - openedAt > 300 && reel.press()) endSpin(); });
  api.show = (t = 0) => { tab = t; slot = 1; sel = t; note = ''; asked = null; keep = 0; api.open = true; api.done = false; openedAt = performance.now(); el.classList.add('on'); render(); look(); };
  api.hide = () => { if (!api.open) return; api.open = false; reel.hide(); el.classList.remove('on', 'spin'); ui.innerHTML = ''; V.clear(); };
  api.busy = () => reel.on;
  /** True when it wants to close. */
  api.update = (dt, inp) => {
    reel.update(dt); const late = performance.now() - openedAt > 280;
    if (reel.on) { if (late && (inp.confirm || inp.back || inp.jump) && reel.press()) endSpin(); return false; }
    if (api.done || (inp.back && late)) return true;
    const [x, y] = inp.nav; if (x || y) move(Math.sign(x), Math.sign(y)); if (inp.confirm && late) { act(items[sel]); if (!api.done && !reel.on) render(); } return api.done;
  };
  return api;
}
