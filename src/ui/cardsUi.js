import { BONDS } from '../progression/bonds.js';
import { WEAPONS } from '../data/weapons.js';
import { UNIONS, UNION_AT, unionHint } from '../progression/unions.js';
import { CARDS } from '../data/cards.js';
// Level-up card pick: 3 cards, D-pad / stick / mouse, confirm with ✕/Enter/click.
// Hold-guard: confirm is ignored for 450 ms after opening and until the confirm button has been released
// (protects against accidentally picking while still holding jump/fire).
import { RARITY } from '../data/balance.js';
import { COVENANTS, COV_AT, familyOf, covCount } from '../progression/covenants.js';

import { SERIF, BOOK } from './fonts.js';

const CSS = `
#cards{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;pointer-events:auto;
  background:radial-gradient(ellipse at 50% 55%,rgba(40,8,20,.55),rgba(0,0,0,.94) 75%);font-family:${BOOK};perspective:1200px}
#cards.on{display:flex;animation:cdFade .25s ease-out}
#cards::before{content:'';position:absolute;left:50%;top:55%;width:90vh;height:90vh;margin:-45vh 0 0 -45vh;border-radius:50%;pointer-events:none;opacity:.16;
  background:repeating-conic-gradient(from 0deg,#e8b75a 0 1deg,transparent 1deg 15deg);mask:radial-gradient(circle,transparent 52%,#000 53%,#000 55%,transparent 56%,transparent 66%,#000 67%,transparent 68%);
  -webkit-mask:radial-gradient(circle,transparent 52%,#000 53%,#000 55%,transparent 56%,transparent 66%,#000 67%,transparent 68%);animation:cdSpin 60s linear infinite}
#cards h2{font:600 clamp(20px,4.8vh,34px) ${SERIF};letter-spacing:.32em;margin:0;color:#f1e3c4;text-shadow:0 0 24px #e8b75a55,0 2px 0 #000;animation:cdDrop .45s cubic-bezier(.2,1.4,.4,1)}
#cards .sub{color:#e8b75a;letter-spacing:.5em;font-size:clamp(10px,1.7vh,12px);margin:.8vh 0 4.2vh;display:flex;align-items:center;gap:14px;opacity:.8}
#cards .sub::before,#cards .sub::after{content:'';width:9vw;height:1px;background:linear-gradient(90deg,transparent,#e8b75a)}
#cards .sub::after{transform:scaleX(-1)}
#cards .row{align-items:stretch;display:flex;gap:clamp(12px,2.4vw,34px)}
#cards .card{--g:color-mix(in srgb,var(--c) 22%,#0d0a10);width:clamp(155px,19vw,235px);min-height:clamp(230px,48vh,340px);height:auto;position:relative;cursor:pointer;
  background:radial-gradient(ellipse at 50% 28%,color-mix(in srgb,var(--c) 30%,transparent),transparent 62%),linear-gradient(175deg,var(--g),#09070b 70%);
  clip-path:polygon(0 4%,4% 0,96% 0,100% 4%,100% 96%,96% 100%,4% 100%,0 96%);
  display:flex;flex-direction:column;align-items:center;padding:0 16px;box-sizing:border-box;filter:brightness(.72) saturate(.8);
  transition:transform .18s cubic-bezier(.2,1.5,.4,1),filter .18s;animation:cdIn .5s cubic-bezier(.2,1.2,.35,1) backwards}
#cards .card:nth-child(2){animation-delay:.08s}#cards .card:nth-child(3){animation-delay:.16s}
#cards .card::before{content:'';position:absolute;inset:0;pointer-events:none;
  background:linear-gradient(var(--c),var(--c)) top/100% 2px no-repeat,linear-gradient(var(--c),var(--c)) bottom/100% 2px no-repeat,
  linear-gradient(var(--c),var(--c)) left/2px 100% no-repeat,linear-gradient(var(--c),var(--c)) right/2px 100% no-repeat;opacity:.55}
#cards .card::after{content:'';position:absolute;inset:7px;pointer-events:none;border:1px solid color-mix(in srgb,var(--c) 35%,transparent);
  clip-path:polygon(0 3%,3% 0,97% 0,100% 3%,100% 97%,97% 100%,3% 100%,0 97%)}
#cards .card.sel{transform:translateY(-14px) scale(1.06);filter:none;z-index:2}
#cards .card.sel::before{opacity:1;animation:cdPulse 1.2s ease-in-out infinite}
#cards .card .rar,#cards .card .own,#cards .card .cov,#cards .rr,#cards .hint,#cards .sub{font-family:${SERIF}}
#cards .card .rar{margin-top:18px;font-size:10px;letter-spacing:.45em;color:var(--c);display:flex;align-items:center;gap:6px}
#cards .card .pips{display:flex;gap:4px;margin-top:6px}
#cards .card .pips i{width:6px;height:6px;transform:rotate(45deg);background:var(--c);box-shadow:0 0 6px var(--c)}
#cards .card .med{position:relative;width:clamp(64px,13vh,92px);height:clamp(64px,13vh,92px);margin:2vh 0 1.6vh;display:grid;place-items:center;border-radius:50%;
  background:radial-gradient(circle,color-mix(in srgb,var(--c) 30%,#000) 0,#0006 62%,transparent 64%)}
#cards .card .med::before{content:'';position:absolute;inset:0;border-radius:50%;border:1px dashed color-mix(in srgb,var(--c) 70%,transparent);animation:cdSpin 14s linear infinite}
#cards .card .med::after{content:'';position:absolute;inset:7px;border-radius:50%;border:1px solid color-mix(in srgb,var(--c) 45%,transparent)}
#cards .card .ico{font-size:clamp(28px,6.4vh,46px);color:#fff;text-shadow:0 0 10px var(--c),0 0 26px var(--c)}
#cards .card.sel .ico{animation:cdBob 1.6s ease-in-out infinite}
#cards .card .name{font:700 clamp(12px,2.2vh,16px) ${SERIF};letter-spacing:.1em;text-align:center;color:#fff;text-transform:uppercase;text-shadow:0 2px 0 #000}
#cards .card .desc{font-size:clamp(13px,2.4vh,17px);line-height:1.28;text-align:center;color:#d4c9ba;margin-top:1.4vh}
#cards .card .desc b{color:var(--c);font-weight:700}
#cards .card .foot{margin-top:auto;padding:10px 0 15px;display:flex;flex-direction:column;align-items:center;gap:6px;width:100%}
#cards .card .own{font-size:10px;letter-spacing:.25em;color:var(--c);opacity:.8}
#cards .card.gold .shine,#cards .card.cursed .shine{position:absolute;inset:0;pointer-events:none;background:linear-gradient(105deg,transparent 35%,#fff6 48%,transparent 60%);
  background-size:250% 100%;animation:cdShine 2.4s ease-in-out infinite}
#cards .card.cursed{animation:cdIn .5s cubic-bezier(.2,1.2,.35,1) backwards,cdCurse 2s ease-in-out infinite}
#cards .card.cursed .shine{background:linear-gradient(105deg,transparent 35%,#3fd8c855 48%,transparent 60%);background-size:250% 100%}
#cards .card.picked{animation:cdPick .3s ease-out forwards}
#cards .card .cov{font-size:9px;line-height:1.35;letter-spacing:.14em;text-wrap:balance;color:var(--k);opacity:.9;text-align:center}
#cards .card .cov b{font-weight:700}#cards .card .cov.next{opacity:1;text-shadow:0 0 10px var(--k)}
#cards .rr{margin-top:3.4vh;padding:8px 24px;border:1px solid #c79a4e88;background:#0d0a10cc;color:#e8c78a;letter-spacing:.3em;font-size:12px;cursor:pointer}#cards .rr:hover{background:#3a0d16}#cards .rr.off{opacity:.3;cursor:default}
#cards .row.many .card{width:clamp(130px,16vw,205px)}
#cards .hint{position:absolute;bottom:3vh;opacity:.5;font-size:12px;letter-spacing:.25em;color:#d8cbb4}
@keyframes cdIn{from{opacity:0;transform:translateY(40px) rotateY(80deg) scale(.9)}}
@keyframes cdFade{from{opacity:0}}
#cards .card.pact{animation-name:none;filter:hue-rotate(196deg) saturate(1.5)}
@media (max-height:520px){#cards h2{font-size:19px}#cards .sub{margin:2px 0 20px}#cards .card{min-height:0;padding:0 11px}#cards .card .rar{margin-top:11px}#cards .card .pips{margin-top:4px}
#cards .card .med{width:46px;height:46px;margin:7px 0 6px}#cards .card .ico{font-size:22px}#cards .card .desc{font-size:12.5px;line-height:1.2;margin-top:5px}#cards .card .foot{padding:6px 0 11px;gap:4px}#cards .card .cov{font-size:8px}
#cards .rr{margin-top:10px;padding:6px 20px}#cards .hint{display:none}#cards .card.sel{transform:translateY(-6px) scale(1.04)}}
#cards .sty{font:600 9px/1 ${SERIF};letter-spacing:.22em;color:#d8a0a8;opacity:.85;margin:0}#cards .ico .pic{width:1.15em;height:1.15em;vertical-align:-.15em}
@keyframes cdDrop{from{opacity:0;transform:translateY(-16px);letter-spacing:.8em}}
@keyframes cdSpin{to{transform:rotate(360deg)}}
@keyframes cdPulse{50%{opacity:.6;filter:drop-shadow(0 0 6px var(--c))}}
@keyframes cdBob{50%{transform:translateY(-4px) scale(1.06)}}
@keyframes cdShine{0%{background-position:150% 0}60%,100%{background-position:-60% 0}}
@keyframes cdCurse{50%{filter:brightness(1.05) hue-rotate(-12deg)}}
@keyframes cdPick{to{transform:translateY(-30px) scale(1.15);opacity:0;filter:brightness(2)}}
`;
export const ICON = { dashBlade: '⟆', slam: '⤓', dashDmg: '⇶', slotDmg1: 'Ⅰ', slotDmg2: 'Ⅱ', slotDmg3: 'Ⅲ', cdr: '⧗', dashCharges: '»', flatHp: '♥', hpPct: '♥', fireRate: '⁂', magPct: '⦿', critChance: '◎',
  critDmg: '✠', dmgPct: '✶', leech: '♆', armor: '⛨', regen: '✚', movePct: '➶', magnet: '◈', xpPct: '✧', healOnKill: '☠', lowHpDmg: '⚸',
  dmgVsHealthy: '⚔', dmgClose: '⌖', bleedChance: '✟', chainChance: 'ϟ', killBlast: '✹', bombChance: '✦', barrierOnKill: '⬡', block: '⛉',
  burnChance: '♨', rootChance: '⛓', waveBarrier: '≋', swapDmg: '⇄', ninth: '☇', hoard: '❖', sealCards: '✉', revives: '☥',
  meleeMove: '➳', meleeLeech: '⚔', meleeDashCdr: '↯', meleeReach: '⟲', finisherDmg: '⚒', meleeGuard: '⛉', sandeTime: '⧖', waveRadius: '◌', waveEcho: '⟳', dmgBoss: '♛',
  spearChance: '↟', execute: '⚖', mantle: '☗', critHeal: '☽', predator: '⋙', killPool: '☄', bands: '⚭', relicCdr: '⧗', killCdr: '♱', daggers: '†', ghostChance: '◉', eliteNoCd: '∞',
  stillHeal: '❦', oocMove: '➹', extraJumps: '⇡', killMaxHp: '⚱', overheal: '⛊', burstHeart: '❥', hitBlast: '✺', luck: '☘', minionMax: '⁘', minionDmg: '◬', minionRate: '⁜', minionMark: '☉', minionBlast: '❂', minionWard: '⊛', healMul: '⚲' };

export const fmtVal = (card, v) => card.fmt.replace('{p}', `${+(v * 100).toFixed(1)}%`).replace('{n}', `${v}`);

// Covenant line on a card: which family it belongs to and how far along you are ("NEXT" = this very pick completes a tier)
function covLine(id, stacks) {
  const f = familyOf[id]; if (!f) return '';
  const n = covCount(stacks, f), fresh = !(stacks[id] > 0), at = COV_AT.find((k) => k > n), C = COVENANTS[f];
  return `<div class="cov ${fresh && at === n + 1 ? 'next' : ''}" style="--k:${C.color}">${C.icon} ${C.name.replace('Covenant of ', '').toUpperCase()} <b>${at ? `${n + (fresh ? 1 : 0)}/${at}` : 'SWORN'}</b></div>`;
}

// A pair that is waiting for this card
function unionLine(id, stacks) {
  const h = unionHint(stacks, id); if (!h || (stacks[id] ?? 0) >= UNION_AT) return '';
  const U = UNIONS[h.id], c = CARDS.find((k) => k.id === h.other); return `<div class="cov ${h.mine + 1 >= UNION_AT && h.n >= UNION_AT ? 'next' : ''}" style="--k:${U.color}">⚯ ${U.name.toUpperCase()} <b>${Math.min(UNION_AT, h.mine + 1)}+${Math.min(UNION_AT, h.n)}</b> <small>${c?.name ?? ''}</small></div>`;
}

// Which of the weapons in your hands this card helps to wake
function bondLine(id, stacks, arms) {
  const f = familyOf[id]; if (!f || !arms || stacks[id] > 0) return '';
  const n = covCount(stacks, f), at = COV_AT.find((k) => k > n); if (!at) return '';
  const w = Object.values(arms).filter((k) => k && BONDS[k]?.f === f); if (!w.length) return '';
  return `<div class="cov bond ${at === n + 1 ? 'next' : ''}" style="--k:${COVENANTS[f].color}">⟡ ${at === n + 1 ? 'AWAKENS' : 'STRENGTHENS'} ${w.map((k) => WEAPONS[k].name.toUpperCase()).join(' + ')}</div>`;
}

export function makeCardsUi(root) {
  const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
  const el = document.createElement('div'); el.id = 'cards'; root.appendChild(el);
  let offer = null, sel = 0, openedAt = 0, waitRelease = true, onPick = null, rr = null, args = null;
  function render(stacks, title) {
    el.innerHTML = `<h2>${title}</h2><div class="sub">CHOOSE ONE</div><div class="row ${offer.length > 3 ? 'many' : ''}">${offer.map((o, i) => {
      const c = RARITY.color[o.rarity];
      const pips = o.rarity === 'cursed' ? 0 : RARITY.order.indexOf(o.rarity) + 1;
      const desc = (o.rarity === 'cursed' ? o.card.fmt : fmtVal(o.card, o.value)).replace(/([+-]?\d+(?:\.\d+)?%?)/g, '<b>$1</b>');
      return `<div class="card ${o.rarity} ${o.pact ? 'pact' : ''} ${i === sel ? 'sel' : ''}" data-i="${i}" style="--c:${c}"><div class="shine"></div><div class="rar">${o.label ?? o.rarity.toUpperCase()}</div>
      <div class="pips">${'<i></i>'.repeat(pips)}</div>
      <div class="med"><div class="ico">${o.icon ?? ICON[o.card.stat] ?? (o.rarity === 'cursed' ? '☾' : '✦')}</div></div><div class="name">${o.name}</div>
      <div class="desc">${desc}</div>
      <div class="foot">${o.card.style ? `<div class="sty">${{ melee: 'WARRIOR', summon: 'SUMMONER' }[o.card.style]}</div>` : ''}${covLine(o.id, stacks)}${o.pact ? '' : bondLine(o.id, stacks, api.arms)}${o.pact ? '' : unionLine(o.id, stacks)}${stacks[o.id] ? `<div class="own">OWNED ×${stacks[o.id]}</div>` : ''}</div></div>`;
    }).join('')}</div>${rr ? `<div class="rr ${rr.left() > 0 ? '' : 'off'}">□ / F · REROLL (${rr.left()})</div>` : ''}<div class="hint">◂ ▸ choose · ✕ / Enter / click — take</div>`;
    const rb = el.querySelector('.rr'); if (rb) rb.onclick = () => { if (performance.now() - openedAt > 300) reroll(); };
    const nodes = el.querySelectorAll('.card');
    nodes.forEach((n) => {
      n.onmouseenter = () => { sel = +n.dataset.i; nodes.forEach((o) => o.classList.toggle('sel', o === n)); };
      n.onclick = () => { if (performance.now() - openedAt > 300) pick(+n.dataset.i); };
    });
  }
  function reroll() { if (!rr || rr.left() <= 0) return; offer = rr.roll(); sel = Math.min(sel, offer.length - 1); openedAt = performance.now(); waitRelease = true; render(...args); }
  function pick(i) { const o = offer[i]; el.classList.remove('on'); offer = null; onPick?.(o); }
  const api = {
    arms: null,   // the loadout, set by the game before show()
    get open() { return !!offer; },
    // reroll: { left() → number, roll() → new offer } or null
    show(o, stacks, title, cb, reroll_ = null) { rr = reroll_; args = [stacks, title]; offer = o; sel = 1; openedAt = performance.now(); waitRelease = true; onPick = cb; render(stacks, title); el.classList.add('on'); },
    hide() { el.classList.remove('on'); offer = null; },
    update(inp, confirmHeld) {
      if (!offer) return;
      if (waitRelease && !confirmHeld && !inp.fire) waitRelease = false;
      if (inp.nav[0]) { sel = (sel + inp.nav[0] + offer.length) % offer.length; el.querySelectorAll('.card').forEach((n, i) => n.classList.toggle('sel', i === sel)); }
      if (inp.interact && performance.now() - openedAt > 300) { reroll(); return; }
      if (inp.confirm && !waitRelease && performance.now() - openedAt > 450) pick(sel);
    },
  };
  return api;
}
