// "One More": the gambling hall, a branch of its own beside the vigils. The boxes stand in a row (caskets.js), souls open the iron one, coins open the others.
// The result is rolled and saved before anything moves; the odds shown are the ones that are rolled. Nothing here is sold for real money.
import { WEAPONS, TRAIT } from '../data/weapons.js';
import { SKINS, PLACES, RARITY, TIERS, COFFIN, skinsIn, skinOdds, openCoffin, openTen, wornOn } from '../progression/skins.js';
import { caseCost, caseOdds, openGunCase } from '../progression/wallet.js';
import { WARDROBE, GRADE, GRADES, CLOTH, openWardrobe, clothOdds } from '../progression/wardrobe.js';
import { HANDS, CUT, TABLE, handOdds, openTable, wornHands } from '../progression/hands.js';
import { faceCss } from './hudSkins.js';
import { CASKETS } from './caskets.js';
import { BY, scrapUrl } from './hallPlaces.js';
import { thumbCss, coatCss, handCss, warmThumbs, warmHands } from './thumbs.js';
import { makeScare } from './scare.js';
import { makeReel, tagHtml } from './reelUi.js';
import { TIER_C, TIER_N } from './tableUi.js';
import { themeCss } from './hallTheme.js';
import { SERIF, BOOK, GORE } from './fonts.js';

const CSS = `
#hall{position:absolute;inset:0;display:none;pointer-events:auto;font-family:${SERIF};color:#ddd5c6;--ink:#b9b0a0;touch-action:none}
#hall.on{display:block}#hall .ui{position:absolute;inset:0;transition:opacity .3s}#hall.spin .ui{opacity:0;pointer-events:none}
#hall .hd{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:18px;padding:clamp(8px,2.4vh,22px) 3vw}
#hall h2{font:400 clamp(24px,6vh,50px)/1 ${GORE};margin:0;color:#ded6c6;text-shadow:0 3px 0 #000}
#hall .purse{margin-left:auto;display:flex;gap:20px;font-size:clamp(14px,2.7vh,21px);font-weight:700;white-space:nowrap}#hall .hd .x{border-color:color-mix(in srgb,var(--k) 45%,#1a1816)}#hall .purse .s{color:#a9cfc4}#hall .purse .m{color:#d8b46a}
#hall .x{cursor:pointer;padding:7px 14px;border:1px solid #4a463f;font-weight:600;font-size:clamp(11px,2vh,14px);letter-spacing:.14em;text-transform:uppercase;background:#0c0c0cc0}
#hall .foot{position:absolute;left:0;right:0;bottom:0;padding:0 3vw clamp(10px,2.6vh,24px);display:flex;flex-direction:column;align-items:center;gap:clamp(5px,1.1vh,10px);background:linear-gradient(0deg,#060606f0 50%,transparent);padding-top:3vh;gap:clamp(3px,.9vh,10px)}
#hall .nm{font:400 clamp(24px,6vh,48px)/1 ${GORE};color:color-mix(in srgb,var(--k) 38%,#ece4d4);text-align:center}#hall .sb{font:italic 500 clamp(12px,2.2vh,17px)/1.25 ${BOOK};color:#a69d8d;text-align:center}
#hall .btns{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:4px}
#hall .b{cursor:pointer;min-width:clamp(110px,15vw,190px);text-align:center;font-weight:700;font-size:clamp(12px,2.3vh,17px);letter-spacing:.1em;text-transform:uppercase;color:#f0e7d6;border:14px solid transparent;border-image:var(--fr) 20 fill/14px/3px round;padding:clamp(1px,.7vh,5px) 8px}
#hall .b.go{border-image-source:var(--fg);color:#15110c}#hall .b.off{opacity:.38}#hall .b.sel{filter:drop-shadow(0 0 1px #fff3d8) drop-shadow(0 0 1px #fff3d8)}#hall .b small{display:block;font-weight:600;font-size:.7em;letter-spacing:.06em;opacity:.75;text-transform:none}
#hall .ar{position:absolute;top:30%;width:clamp(44px,9vh,72px);height:clamp(48px,10vh,80px);cursor:pointer;opacity:.8}#hall .ar::before{content:'';position:absolute;inset:0;background:var(--k);-webkit-mask:var(--arw) center/contain no-repeat;mask:var(--arw) center/contain no-repeat}#hall .ar.l{left:2vw}#hall .ar.r{right:2vw;transform:scaleX(-1)}#hall .ar:active{opacity:1}
#hall .dots{display:flex;gap:clamp(7px,1vw,13px);align-items:center;height:26px}#hall .dots i{width:14px;height:14px;background:#4e493f;cursor:pointer;-webkit-mask:var(--dot) center/contain no-repeat;mask:var(--dot) center/contain no-repeat;transition:transform .2s}#hall .dots i.on{background:var(--k);transform:scale(1.75)}
#hall .cer{cursor:pointer;font:600 clamp(10px,1.9vh,13px)/1 ${SERIF};letter-spacing:.1em;color:#9a9182;text-transform:uppercase;padding:9px 2px}#hall .cer b{color:var(--k)}
#hall .note{color:#e8b48a;font:italic 500 clamp(12px,2.2vh,16px)/1.2 ${BOOK};min-height:1.2em}
#hall .in{position:absolute;inset:0;background:linear-gradient(#070707b8,#070707d0),var(--sc) 50% 40%/cover,#080808;overflow-y:auto;touch-action:pan-y;padding:clamp(56px,12vh,96px) 3vw 40px;box-sizing:border-box;scrollbar-width:thin;scrollbar-color:#5a5448 transparent}
#hall .gr{display:grid;grid-template-columns:repeat(auto-fill,minmax(clamp(128px,15vw,200px),1fr));gap:8px;margin:8px 0 20px}#hall .gr>div{position:relative;aspect-ratio:1/.8;cursor:pointer}#hall .gr>div.no .tag{filter:brightness(.66) saturate(.6)}#hall .gr>div.w::after{content:'WORN';position:absolute;right:12px;top:16%;font:700 10px/1 ${SERIF};letter-spacing:.12em;color:#f0e7d6}
#hall .rl{display:flex;align-items:baseline;gap:12px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;font-size:clamp(12px,2.3vh,16px);color:var(--c);border-bottom:1px solid #2c2a26;padding-bottom:5px}#hall .rl b{margin-left:auto;letter-spacing:.04em}
#hall .log{display:flex;gap:4px;flex-wrap:wrap;margin-top:8px}#hall .log i{width:16px;height:22px;background:var(--c)}
#hall .ten{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);display:grid;grid-template-columns:repeat(5,1fr);gap:10px;width:min(94vw,calc(68vh*5/2/.88));perspective:1000px}
#hall .fl{position:relative;aspect-ratio:1/.88;transform-style:preserve-3d;transform:rotateY(180deg) translateY(-60vh);opacity:0;transition:transform .5s cubic-bezier(.3,.9,.4,1.05),opacity .2s;cursor:pointer}#hall .fl.d{transform:rotateY(180deg);opacity:1}#hall .fl.u{transform:none;opacity:1}
#hall .fl>div{position:absolute;inset:0;backface-visibility:hidden}#hall .fl>.bk{transform:rotateY(180deg)}#hall .fl .dup{position:absolute;left:0;right:0;top:19%;text-align:center;font:700 11px/1 ${SERIF};letter-spacing:.08em;color:#d8b46a}
#hall .fl.u.hot{animation:hlHot 1.4s ease-in-out infinite}@keyframes hlHot{50%{transform:translateY(-6px) scale(1.05)}}
#hall .pg{position:absolute;left:50%;top:40%;width:min(86vw,96vh);aspect-ratio:320/150;transform:translate(-50%,-50%) rotate(-1.2deg);box-shadow:0 26px 70px #000,0 0 0 1px #2c2a26;animation:pgIn .55s cubic-bezier(.2,1.2,.4,1)}@keyframes pgIn{from{opacity:0;transform:translate(-50%,-30%) rotate(3deg) scale(.7)}}
#hall .by{font:italic 500 clamp(12px,2.1vh,16px)/1.3 ${BOOK};color:color-mix(in srgb,var(--k) 62%,#a69d8d);max-width:62ch}#hall .in>.by{margin:2px 0 12px;font-size:clamp(14px,2.6vh,20px)}@media (max-height:430px),(orientation:portrait){#hall .foot .by{display:none}}
#hall .gr.h>div{aspect-ratio:200/330}#hall .gr.h{grid-template-columns:repeat(auto-fill,minmax(clamp(104px,12vw,168px),1fr));gap:30px 6px;margin-bottom:46px}#hall .gr.h>div.w::after{top:2%;right:6px;background:#0b0909;padding:3px 5px}#hall .gr.h>div.no .tag u{filter:brightness(.66) saturate(.5)}#hall .gr.h .tag span{left:0;right:0;white-space:normal;font-size:clamp(10px,1.7vh,13px);line-height:1.15;bottom:auto;top:92%}#hall .gr.h>div .tag{transition:transform .25s;transform-origin:50% 0}#hall .gr.h>div:hover .tag{transform:rotate(-3deg)}#hall .grab{position:absolute;inset:0;cursor:grab}
@media (orientation:landscape){#hall .br{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;column-gap:2vw}#hall .br .nm,#hall .br .sb{text-align:left}#hall .br .nm{font-size:clamp(24px,7.4vh,64px);white-space:nowrap;margin-bottom:.22em}#hall .br .btns{flex-wrap:nowrap}#hall .br .dots{grid-column:1/3;justify-content:center}#hall .br .btns{gap:clamp(5px,.8vw,12px)}#hall .br .b{min-width:clamp(78px,12.500vw,190px);box-sizing:border-box;letter-spacing:.06em;padding-left:2px;padding-right:2px}}
@media (orientation:portrait){#hall .ten{grid-template-columns:repeat(2,1fr);width:min(82vw,calc(66vh*2/5/.88));gap:7px}#hall .btns .b{width:43vw;min-width:0;box-sizing:border-box;padding:9px 4px;letter-spacing:.05em}#hall .in+.hd .b{width:auto;padding:9px 18px}#hall .nm{font-size:8.4vw}#reelname{--rb:calc(8vh + 128px)}#reelname .n{font-size:9.5vw}#hall .ar{top:30%;width:44px}#hall h2{font-size:26px}#hall .purse{gap:10px;font-size:14px}#hall .hd{gap:10px}#hall h2{white-space:nowrap;font-size:22px}#hall .in+.hd h2{white-space:normal;font-size:20px;flex:1 1 0;min-width:0}#hall .in+.hd .btns{flex:none}#hall .cer span{display:none}#hall .x{padding:7px 9px;letter-spacing:.06em}#hall .foot .sb{font-size:12.500px}}
`;
const fmt = (n) => Math.floor(n).toLocaleString('en').replace(/,/g, ' '), gunTag = (id) => ({ css: thumbCss(id), color: TIER_C[WEAPONS[id].tier], name: WEAPONS[id].name, sub: TIER_N[WEAPONS[id].tier], seal: WEAPONS[id].tier >= 4 });
const skinTag = (id, open = false) => { const s = SKINS[id], R = RARITY[s.r]; return { css: thumbCss(id), color: R.c, name: s.name, sub: WEAPONS[s.gun].name, seal: !open && TIERS.indexOf(s.r) >= 2 }; };
const RANK = { thread: 0, rite: 2, last: 3 }, KIND = { coat: 'Coat', face: 'Interface' }, NAME = (id) => ({ iron: 'The Iron Box', vestry: 'The Vestry', shambles: 'The Butcher\'s Table' }[id] ?? PLACES[id].chest), OWN = { iron: 1, vestry: 1, shambles: 1 };   // OWN: the boxes that hold something else than skins of a place
const TN = ['', 'I', 'II', 'III', 'IV', 'V'], handTag = (id, open = false) => { const s = HANDS[id], C = CUT[s.r], seal = !open && s.r === 'condemned'; return { hand: id, css: handCss(seal ? null : id), color: C.c, name: s.name, seal }; }, madeFor = (s) => (s.of ? `Condemned ${TN[s.tier]} · made for ${SKINS[s.of].name}` : `${CUT.cold.n} · worn with any weapon`);
const clothTag = (id, open = false) => { const s = WARDROBE[id], R = GRADE[s.r]; return { css: s.kind === 'coat' ? coatCss(id) : faceCss(s), color: R.c, name: s.name, sub: KIND[s.kind], seal: !open && RANK[s.r] >= 2 }; };
const BLURB = { shambles: 'Everything on it was still attached this morning. Some of it has not been told.', vestry: 'Coats for the hunter, and other eyes to read the vigil with. The owners will not be needing them.', iron: 'Somebody bolted it shut from the outside. Never a gun you already own.', monastery: 'They gave what they had left, and it was not enough.', ossuary: 'Every tenth head, as agreed.', cathedral: 'It is still warm. Do not ask what is lit in there.', cloister: 'He reached for it. You can see how far he got.', hangedwood: 'The tree closed over it. Trees do that with ropes, too.', foundry: 'What you pour in comes out as something else.', throne: 'You were read out already. This is only the paper.', coven: 'They left their faces here. They did not come back for them.' };

/** H: { wallet(), guns(), save(), scene, fast(), setFast(v), pick(gun) → makes it the gun of the next vigil, redress() } */
export function makeHallUi(root, H) {
  const st = document.createElement('style'); st.textContent = CSS + themeCss; document.head.appendChild(st); const el = document.createElement('div'); el.id = 'hall'; el.innerHTML = '<div class="grab"></div><div class="ui"></div>'; root.appendChild(el);
  const ui = el.lastChild, grab = el.firstChild, reel = makeReel(el), V = H.scene, api = { open: false }; let at = 0, mode = 'browse', btns = [], sel = 0, note = '', openedAt = 0, done = false, last = null, ten = null, tenT = 0, from = 'browse';
  const place = () => CASKETS[at], W = () => H.wallet(), late = () => performance.now() - openedAt > 260;
  const purse = () => `<div class="purse"><span class="s">✦ ${fmt(W().souls)}</span><span class="m">◉ ${fmt(W().coins)}</span></div>`;
  const B = (label, go, o = {}) => ({ label, go, ...o });
  const wear = (id) => { const w = W(), c = WARDROBE[id] ?? HANDS[id]; if (c) { if (w.dress[c.kind] === id) delete w.dress[c.kind]; else w.dress[c.kind] = id; H.save(); H.redress(); return; } const s = SKINS[id]; if (w.wear[s.gun] === id) delete w.wear[s.gun]; else w.wear[s.gun] = id; H.save(); H.redress(); };
  function view() { V.near = mode === 'look'; V.lift = innerWidth > innerHeight ? (mode === 'browse' ? 0.09 : 0.09) : mode === 'browse' ? 0.2 : 0.16; }
  function set(m) { mode = m; sel = 0; openedAt = performance.now(); view(); render(); }
  function render() {
    const w = W(), id = place(), iron = id === 'iron', vest = id === 'vestry', meat = id === 'shambles'; btns = [];
    if (mode === 'browse') {
      let info = ''; if (iron) { const c = caseCost(w), any = Object.keys(caseOdds(H.guns())).length; btns.push(B(any ? 'Open it' : 'Empty', spinGun, { go1: 1, off: !any || w.souls < c, small: any ? `✦ ${fmt(c)}` : '' })); info = any ? `${Object.keys(WEAPONS).filter((g) => WEAPONS[g].tier && !H.guns().includes(g)).length} weapons left in it` : 'You took everything that was ever buried in it.'; }
      else if (meat) { btns.push(B('Take one', spinHand, { go1: 1, off: w.coins < TABLE.cost, small: `◉ ${TABLE.cost}` })); info = `${w.hands.length} of ${Object.keys(HANDS).length} yours · Condemned within ${TABLE.pity - (w.handsN ?? 0)}`; }
      else if (vest) { btns.push(B('Open it', spinCloth, { go1: 1, off: w.coins < CLOTH.cost, small: `◉ ${CLOTH.cost}` })); info = `${w.ward.length} of ${Object.keys(WARDROBE).length} yours · Last Rites within ${CLOTH.pity - (w.wardN ?? 0)}`; } else {
        const L = skinsIn(id), have = L.filter((s) => w.skins.includes(s.id)).length, P = w.luck[id] ?? { g: 0, c: 0 }, O = skinOdds(id); btns.push(B('Open it', spinSkin, { go1: 1, off: w.coins < COFFIN.cost, small: `◉ ${COFFIN.cost}` }), B('Open ten', openMany, { off: w.coins < COFFIN.ten, small: `◉ ${COFFIN.ten}` }));
        info = `${have} of ${L.length} yours${O.gilded ? ` · Gilded within ${COFFIN.pity.gilded - P.g}` : ''}${O.condemned ? ` · Condemned within ${COFFIN.pity.condemned - P.c}` : ''}`; }
      btns.push(B('Look inside', () => set('inside')));
      ui.innerHTML = `<div class="hd"><h2>One More</h2>${purse()}<div class="cer"><span>Ceremony </span><b>${H.fast() ? 'short' : 'full'}</b></div><div class="x" data-x>Leave</div></div><div class="ar l"></div><div class="ar r"></div><div class="foot br"><div class="tx"><div class="nm">${NAME(id)}</div><div class="sb">${BLURB[id]}</div><div class="sb by">${BY[id]}</div><div class="sb" style="font-style:normal">${note ? `<span class="note">${note}</span>` : info}</div></div><div class="btns"></div><div class="dots">${CASKETS.map((_, i) => `<i data-d="${i}" class="${i === at ? 'on' : ''}"></i>`).join('')}</div></div>`;
      ui.querySelector('.cer').onclick = () => { H.setFast(!H.fast()); render(); }; ui.querySelector('.l').onclick = () => step(-1); ui.querySelector('.r').onclick = () => step(1); ui.querySelectorAll('[data-d]').forEach((n) => { n.onclick = () => go(+n.dataset.d); });
    } else if (mode === 'look') {   // one thing in the light: turn it, come closer
      if (HANDS[last.id]) lookHand(w); else if (WARDROBE[last.id]) lookCloth(w); else {
      const s = SKINS[last.id], own = s ? w.skins.includes(s.id) : true, gun = s ? s.gun : last.id, hasGun = H.guns().includes(gun), again = from === 'spin';
      if (s) btns.push(B(!own ? 'Not yours yet' : w.wear[gun] === s.id ? 'Take it off' : 'Wear it', () => { if (own) { wear(s.id); note = w.wear[gun] === s.id ? (hasGun ? 'It is on.' : `It waits for you. You do not own the ${WEAPONS[gun].name} yet.`) : ''; render(); } }, { off: !own, go1: own && w.wear[gun] !== s.id })); else btns.push(B('Take it with you', () => { H.pick(gun); note = `${WEAPONS[gun].name} goes with you.`; render(); }, { go1: 1 }));
      if (again) { const c = s ? COFFIN.cost : caseCost(w), can = s ? w.coins >= c : w.souls >= c && Object.keys(caseOdds(H.guns())).length > 0; btns.push(B('One more', () => (s ? spinSkin() : spinGun()), { off: !can, small: `${s ? '◉' : '✦'} ${fmt(c)}` })); } btns.push(B('Back', leaveLook));
      const R = s ? RARITY[s.r] : null, head = again ? '' : `<div class="sb" style="font-style:normal;letter-spacing:.3em;text-transform:uppercase;color:${s ? R.c : TIER_C[WEAPONS[gun].tier]}">${s ? `${R.n} · ${WEAPONS[gun].name}` : TIER_N[WEAPONS[gun].tier]}</div><div class="nm">${s ? s.name : WEAPONS[gun].name}</div>`;
      ui.innerHTML = `<div class="hd">${purse()}</div><div class="foot" style="padding-top:12vh;background:linear-gradient(0deg,#050505fa 45%,#050505b0 72%,transparent);pointer-events:none">${head}<div class="note">${note || 'Drag to turn it. Scroll to come closer.'}</div><div class="btns" style="pointer-events:auto"></div></div>`; }
    } else if (mode === 'inside') {
      btns.push(B('Back', () => { note = ''; set('browse'); })); const sec = (n, c, pct, cells) => `<div class="rl" style="--c:${c}">${n}<b>${pct.toFixed(pct < 10 ? 1 : 0)}%</b></div><div class="gr">${cells}</div>`; let h = `<div class="by">${BY[id]}</div>`;
      if (meat) { const O = handOdds(w), L = Object.values(HANDS); for (const o of [...O].reverse()) h += `<div class="rl" style="--c:${o.c}">${o.n}${o.tier ? ` · made for tier ${TN[o.tier]}` : ''}<b>${+o.w.toFixed(2)}%</b></div><div class="gr h">${L.filter((s) => s.r === o.r && s.tier === o.tier).map((s) => `<div data-look="${s.id}" class="${w.hands.includes(s.id) ? '' : 'no'} ${wornHands(w) === s.id ? 'w' : ''}">${tagHtml(handTag(s.id, true))}</div>`).join('')}</div>`;
        h += `<div class="sb" style="text-align:left">These are the odds of one pull, as they are rolled. The ${TABLE.pity}th pull in a row without a Condemned pair is one. Nothing repeats while its kind still holds something new; after that a double gives ◉ ${TABLE.refund.cold} or ${TABLE.refund.condemned} back. They are worn with every weapon, and your partner sees them. They hold a gun exactly as well as yours did.</div>`; }
      else if (vest) { for (const r of [...GRADES].reverse()) h += sec(GRADE[r].n, GRADE[r].c, clothOdds()[r], Object.values(WARDROBE).filter((s) => s.r === r).map((s) => `<div data-look="${s.id}" class="${w.ward.includes(s.id) ? '' : 'no'} ${w.dress[s.kind] === s.id ? 'w' : ''}">${tagHtml(clothTag(s.id, true))}</div>`).join('')); h += `<div class="sb" style="text-align:left">Nothing repeats while that grade still holds something new. After that a double gives ◉ ${CLOTH.refund.thread}, ${CLOTH.refund.rite} or ${CLOTH.refund.last} back. A coat is seen by your partner, and on your own sleeves. Nothing here makes you stronger.</div>`; }
      else if (iron) { const O = caseOdds(H.guns()); for (const t of [5, 4, 3, 2, 1]) { const L = Object.keys(WEAPONS).filter((g) => WEAPONS[g].tier === t); h += sec(TIER_N[t], TIER_C[t], O[t] ?? 0, L.map((g) => `<div data-look="${g}" class="${H.guns().includes(g) ? '' : 'no'}">${tagHtml({ ...gunTag(g), seal: false })}</div>`).join('')); } } else { const O = skinOdds(id); for (const r of [...TIERS].reverse()) { const L = skinsIn(id).filter((s) => s.r === r); if (L.length) h += sec(RARITY[r].n, RARITY[r].c, O[r], L.map((s) => `<div data-look="${s.id}" class="${w.skins.includes(s.id) ? '' : 'no'} ${wornOn(w, s.gun) === s.id ? 'w' : ''}">${tagHtml(skinTag(s.id, true))}</div>`).join('')); }
        h += `<div class="sb" style="text-align:left">A double gives coins back: Stained ${RARITY.stained.refund}, Carved ${RARITY.carved.refund}. Gilded and Condemned never repeat while there is another left. No skin makes you stronger.</div>`; }
      const LG = OWN[id] ? [] : w.log.filter((x) => SKINS[x.id].place === id); if (LG.length) h += `<div class="sb" style="text-align:left;margin-top:14px">What it gave you lately</div><div class="log">${LG.map((x) => `<i style="--c:${RARITY[SKINS[x.id].r].c}" title="${SKINS[x.id].name}"></i>`).join('')}</div>`;
      ui.innerHTML = `<div class="in">${h}</div><div class="hd" style="background:linear-gradient(#070707 72%,#07070700)"><h2>${NAME(id)}</h2><div class="btns" style="margin-left:auto"></div></div>`;
      ui.querySelectorAll('[data-look]').forEach((n) => { n.onclick = () => look(n.dataset.look, 'inside'); });
    } else if (mode === 'ten') {
      if (ten.done) btns.push(B('Ten more', openMany, { go1: 1, off: w.coins < COFFIN.ten, small: `◉ ${COFFIN.ten}` }), B('Back', () => { note = ''; ten = null; V.shut(); set('browse'); })); const sum = ten.L.reduce((n, x) => n + x.refund, 0);
      if (!ten.drawn) { ten.drawn = true; ui.innerHTML = `<div class="hd">${purse()}</div><div class="ten">${ten.L.map((x, i) => `<div class="fl" data-f="${i}"><div class="bk">${tagHtml({ seal: 1, color: '#6a6458' })}</div><div>${tagHtml(skinTag(x.id, true))}${x.refund ? `<div class="dup">you had it · ◉ ${x.refund}</div>` : ''}</div></div>`).join('')}</div><div class="foot" style="background:none"><div class="note"></div><div class="btns"></div></div>`; ui.querySelectorAll('[data-f]').forEach((n) => { n.onclick = () => { if (ten?.done) look(ten.L[+n.dataset.f].id, 'ten'); else tenT = 99; }; }); }
      if (ten.done) { ui.querySelector('.purse').outerHTML = purse(); ui.querySelector('.note').textContent = sum ? `Doubles gave back ◉ ${sum}. Press a tag to look at it.` : 'Press a tag to look at it.'; if (ten.back) for (const n of ui.querySelectorAll('.fl')) n.classList.add('d', 'u'); }
    }
    const box = ui.querySelector('.btns'); if (box) { box.innerHTML = btns.map((b, i) => `<div class="b ${b.go1 ? 'go' : ''} ${b.off ? 'off' : ''} ${i === sel ? 'sel' : ''}" data-b="${i}">${b.label}${b.small ? `<small>${b.small}</small>` : ''}</div>`).join(''); box.querySelectorAll('[data-b]').forEach((n) => { n.onclick = (e) => { e.stopPropagation(); press(+n.dataset.b); }; }); }
    const x = ui.querySelector('[data-x]'); if (x) x.onclick = () => { done = true; };
  }
  function press(i) { const b = btns[i]; if (!b) return; if (b.off) { if (mode === 'browse') { note = at ? 'Not enough coins. Bosses carry them.' : 'Not enough souls. Go and make some.'; render(); } return; } b.go(); }
  // the lamp fails every 9 to 23 s; now and then it goes out for good, and something comes. Never in the first ones, never twice within a minute and a half
  const scare = makeScare(el); let fails = 0, calm = 0; api.scare = (k) => scare.show(place(), k);
  V.onDark = () => { if (!api.open || mode !== 'browse' || !H.scares()) return; fails++; if (fails < 3 || calm > 0 || Math.random() > 0.22) return; calm = 90; scare.show(place()); };
  let roomed = ''; const room = () => { const id = place(); if (roomed === id) return; roomed = id; el.dataset.b = id; if (H.scares()) scare.preload(id); el.style.setProperty('--sc', `url('${scrapUrl(id)}')`); };
  function go(i) { at = (i + CASKETS.length) % CASKETS.length; room(); note = ''; sel = 0; V.show(null); V.row(true, at); if (place() === 'shambles') warmHands(); else if (!OWN[place()]) warmThumbs([place()]); render(); }
  const step = (d) => go(at + d);
  function look(id, back) { last = { id }; from = back; note = ''; V.row(true, at); V.tension(0); const cl = WARDROBE[id], s = SKINS[id]; if (HANDS[id]) { V.tone(CUT[HANDS[id].r].c); V.show(id); V.shut(); return set('look'); } if (cl) { V.tone(GRADE[cl.r].c); V.show(cl.kind === 'coat' ? id : null); V.shut(); return set('look'); } V.tone(s ? RARITY[s.r].c : TIER_C[WEAPONS[id].tier]); V.show(s ? s.gun : id, false, s ? s.id : null); if (mode === 'ten' && ten) { ten.drawn = false; ten.back = true; } V.shut(); set('look'); }
  function leaveLook() { note = ''; V.show(null); V.tension(0); if (from === 'spin') { reel.hide(); V.shut(); set('browse'); } else set(from); }
  // full: the box opens, then the wire starts to run; the drawings wake up as it slows down
  function start(win, rank, o) {
    openedAt = performance.now(); note = ''; const fast = H.fast(); reel.hide(); V.show(null); V.shut(); V.row(true, at); V.tone(o.tones[0]); V.tension(0.12); V.burst(fast ? 0.35 : 1.25); el.classList.add('spin'); mode = 'spin'; view(); H.save();
    reel.run({ win, rank, fast, place: place(), delay: fast ? 0.2 : 1.0, ...o, tick: (u, c) => { if (u > 0.5) { V.tone(c.color); V.tension((u - 0.5) * (c.seal ? 1.5 : 0.7)); } }, stop: () => { V.tone(o.color); V.tension([0.25, 0.45, 0.85, 1][Math.min(3, rank)]); }, reveal: () => { last = { id: o.id }; from = 'spin'; V.tension([0.08, 0.2, 0.5, 0.8][Math.min(3, rank)]); V.show(o.gun, true, o.skin); el.classList.remove('spin'); set('look'); } });
  }
  function spinGun() {
    const own = H.guns(), odds = caseOdds(own), got = openGunCase(W(), own); if (!got) { note = 'Not enough souls. Go and make some.'; return set('browse'); } const w = WEAPONS[got.id], pool = Object.keys(WEAPONS).filter((g) => WEAPONS[g].tier > 0);
    const filler = () => { let r = Math.random() * 100, t = 1; for (const k in odds) if ((r -= odds[k]) < 0) { t = +k; break; } const L = pool.filter((g) => WEAPONS[g].tier === t); return gunTag(L[Math.floor(Math.random() * L.length)]); };
    start(gunTag(got.id), got.tier - 1, { id: got.id, gun: got.id, skin: null, filler, color: TIER_C[w.tier], tones: ['#8c867a'], name: w.name, tier: `${TIER_N[w.tier]} · ${w.slot === 2 ? 'blade' : 'firearm'}`, text: TRAIT[got.id] ?? '' });
  }
  function filler(p) { const O = skinOdds(p); return () => { let r = Math.random() * 100, t = 'stained'; for (const k in O) if ((r -= O[k]) < 0) { t = k; break; } const L = skinsIn(p).filter((s) => s.r === t); return skinTag(L[Math.floor(Math.random() * L.length)].id); }; }
  function spinSkin() {
    const p = place(), got = openCoffin(W(), p); if (!got) { note = 'Not enough coins. Bosses carry them.'; reel.hide(); V.show(null); V.shut(); return set('browse'); } const s = SKINS[got.id], R = RARITY[s.r];
    start(skinTag(got.id), TIERS.indexOf(s.r), { id: s.id, gun: s.gun, skin: s.id, filler: filler(p), color: R.c, tones: ['#8c867a'], name: s.name, tier: `${R.n} · ${WEAPONS[s.gun].name}`, text: got.fresh ? (got.pity ? 'It owed you this one.' : '') : `You had it already. ◉ ${got.refund} back.` });
  }
  // the butcher's table: the hand hangs on its hook in the light, and is worn like the rest
  function lookHand(w) {
    const s = HANDS[last.id], C = CUT[s.r], own = w.hands.includes(s.id), again = from === 'spin', on = wornHands(w) === s.id; btns.push(B(!own ? 'Not yours yet' : on ? 'Give them back' : 'Wear them', () => { if (own) { wear(s.id); note = wornHands(w) === s.id ? 'They fit. They fit very well.' : 'Your own are where you left them.'; V.grip?.(); render(); } }, { off: !own, go1: own && !on }));
    if (again) btns.push(B('One more', spinHand, { off: w.coins < TABLE.cost, small: `◉ ${TABLE.cost}` })); btns.push(B('Back', leaveLook));
    ui.innerHTML = `<div class="hd">${purse()}</div><div class="foot" style="padding-top:12vh;background:linear-gradient(0deg,#050505fa 45%,#050505b0 72%,transparent);pointer-events:none">${again ? '' : `<div class="sb" style="font-style:normal;letter-spacing:.2em;text-transform:uppercase;color:${C.c}">${madeFor(s)}</div><div class="nm">${s.name}</div><div class="sb">${s.text}</div>`}<div class="note">${note || (again ? '' : 'Drag to turn it. Scroll to come closer.')}</div><div class="btns" style="pointer-events:auto"></div></div>`;
  }
  function spinHand() {
    const got = openTable(W()); if (!got) { note = 'Not enough coins. Bosses carry them.'; reel.hide(); V.show(null); V.shut(); return set('browse'); } const s = HANDS[got.id], C = CUT[s.r], all = Object.values(HANDS);
    const fill = () => { let r = Math.random() * 100, o = null; for (o of handOdds(W())) if ((r -= o.w) < 0) break; const L = all.filter((q) => q.r === o.r && q.tier === o.tier); return handTag(L[Math.floor(Math.random() * L.length)].id); };
    start(handTag(got.id), s.r === 'condemned' ? 3 : 0, { id: s.id, gun: s.id, skin: null, filler: fill, color: C.c, tones: ['#8c867a'], name: s.name, tier: madeFor(s), text: got.fresh ? (got.pity ? 'It owed you this one.' : s.text) : `You had it already. ◉ ${got.refund} back.` });
  }
  // the wardrobe: a coat hangs in the light on the hunter, an interface is held up as a page
  function lookCloth(w) {
    const s = WARDROBE[last.id], R = GRADE[s.r], own = w.ward.includes(s.id), again = from === 'spin', on = w.dress[s.kind] === s.id; btns.push(B(!own ? 'Not yours yet' : on ? 'Take it off' : s.kind === 'coat' ? 'Put it on' : 'Read through it', () => { if (own) { wear(s.id); note = w.dress[s.kind] === s.id ? 'It is on.' : ''; render(); } }, { off: !own, go1: own && !on }));
    if (again) btns.push(B('One more', spinCloth, { off: w.coins < CLOTH.cost, small: `◉ ${CLOTH.cost}` })); btns.push(B('Back', leaveLook));
    const page = s.kind === 'face' ? `<div class="pg" style="${faceCss(s)}"></div>` : ''; ui.innerHTML = `${page}<div class="hd">${purse()}</div><div class="foot" style="padding-top:12vh;background:linear-gradient(0deg,#050505fa 45%,#050505b0 72%,transparent);pointer-events:none">${again ? '' : `<div class="sb" style="font-style:normal;letter-spacing:.3em;text-transform:uppercase;color:${R.c}">${R.n} · ${KIND[s.kind]}</div><div class="nm">${s.name}</div>`}<div class="sb">${again ? '' : s.text}</div><div class="note">${note || (s.kind === 'coat' ? 'Drag to turn it. Scroll to come closer.' : '')}</div><div class="btns" style="pointer-events:auto"></div></div>`;
  }
  function spinCloth() {
    const got = openWardrobe(W()); if (!got) { note = 'Not enough coins. Bosses carry them.'; reel.hide(); V.show(null); V.shut(); return set('browse'); } const s = WARDROBE[got.id], R = GRADE[s.r], all = Object.values(WARDROBE);
    const fill = () => { let r = Math.random() * 100, t = 'thread'; const O = clothOdds(); for (const k in O) if ((r -= O[k]) < 0) { t = k; break; } const L = all.filter((q) => q.r === t); return clothTag(L[Math.floor(Math.random() * L.length)].id); };
    start(clothTag(got.id), RANK[s.r], { id: s.id, gun: s.kind === 'coat' ? s.id : null, skin: null, filler: fill, color: R.c, tones: ['#8c867a'], name: s.name, tier: `${R.n} · ${KIND[s.kind]}`, text: got.fresh ? (got.pity ? 'It owed you this one.' : s.text) : `You had it already. ◉ ${got.refund} back.` });
  }
  function openMany() { const L = openTen(W(), place()); if (!L) { note = 'Not enough coins. Bosses carry them.'; ten = null; V.shut(); return set('browse'); } H.save(); note = ''; V.show(null); V.shut(); V.row(true, at); V.tone('#8c867a'); V.tension(0.3); V.burst(0.7); L.sort((a, b) => TIERS.indexOf(a.r) - TIERS.indexOf(b.r)); ten = { L, n: 0, down: 0, done: false }; tenT = -0.5; set('ten'); }
  function runTen(dt) {   // they fall one after another, then turn over: the best one last, and it takes its time
    tenT += dt; const F = ui.querySelectorAll('.fl'), fast = H.fast() || tenT > 50; if (tenT > 50) { for (const n of F) n.classList.add('d', 'u'); ten.n = ten.down = 10; } else if (ten.down < 10) { if (tenT > 0.07) { tenT = 0; F[ten.down++]?.classList.add('d'); } return; }
    if (ten.n < 10) { const r = TIERS.indexOf(ten.L[ten.n].r), w = (fast ? 0.09 : [0.24, 0.6, 1.7, 2.8][r]) + (ten.n ? 0 : 0.4); if (r >= 2) { V.tone(RARITY[ten.L[ten.n].r].c); V.tension(0.4 + 0.6 * Math.min(1, tenT / w)); } if (tenT < w) return; tenT = 0; F[ten.n].classList.add('u'); if (r >= 2) F[ten.n].classList.add('hot'); ten.n++; return; }
    ten.done = true; V.tension(ten.L.some((x) => TIERS.indexOf(x.r) >= 2) ? 0.45 : 0.06); sel = 0; openedAt = performance.now(); render();
  }
  let px = 0, py = 0; grab.onpointerdown = (e) => { grab.setPointerCapture(e.pointerId); px = e.clientX; py = e.clientY; grab.onpointermove = (q) => { if (mode === 'look') V.drag(q.clientX - px, q.clientY - py); else if (mode === 'browse' && Math.abs(q.clientX - px) > 70) { step(q.clientX < px ? 1 : -1); px = q.clientX; return; } else if (mode === 'browse') return; px = q.clientX; py = q.clientY; }; }; grab.onpointerup = grab.onpointercancel = () => { grab.onpointermove = null; V.release(); };
  el.addEventListener('wheel', (e) => { if (mode === 'look') V.zoom(e.deltaY); }, { passive: true });
  el.addEventListener('click', () => { if (mode === 'spin' && late()) reel.press(); });
  api.show = (i = at) => { api.open = true; done = false; ten = null; note = ''; mode = 'browse'; el.classList.add('on'); openedAt = performance.now(); V.tension(0); V.show(null); at = i; view(); go(i); };
  api.hide = () => { if (!api.open) return; api.open = false; scare.hide(); reel.hide(); el.classList.remove('on', 'spin'); ui.innerHTML = ''; V.clear(); };
  api.busy = () => mode === 'spin'; Object.defineProperty(api, 'mode', { get: () => mode });
  /** True when it wants to close. */
  api.update = (dt, inp) => {
    calm -= dt; if (scare.on) { scare.tick(dt); if (mode !== 'browse' || inp.confirm || inp.back) { scare.hide(); if (mode === 'browse') return false; } }
    reel.update(dt); if (mode === 'ten' && !ten.done) { if (late() && (inp.confirm || inp.back)) tenT = 99; runTen(dt); return false; }
    if (mode === 'spin') { if (late() && (inp.confirm || inp.back || inp.jump)) reel.press(); return false; } if (done) return true; if (!late()) return false;
    if (inp.back) { if (mode === 'browse') return true; if (mode === 'look') leaveLook(); else btns[btns.length - 1].go(); return false; }
    const [x, y] = inp.nav; if (mode === 'browse' && y) { step(Math.sign(y)); return false; }
    if (mode === 'inside' && y) { ui.querySelector('.in').scrollTop += Math.sign(y) * 160; return false; }
    if (x || y) { sel = (sel + Math.sign(x || y) + btns.length) % btns.length; ui.querySelectorAll('.b').forEach((n, i) => n.classList.toggle('sel', i === sel)); } if (inp.confirm) press(sel); return done;
  };
  return api;
}
