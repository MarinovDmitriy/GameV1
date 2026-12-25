import { BONDS } from '../progression/bonds.js';
import { WEAPONS } from '../data/weapons.js';
import { UNIONS, UNION_AT, unionHint } from '../progression/unions.js';
import { CARDS } from '../data/cards.js';
// Level-up card pick: 3 cards, D-pad / stick / mouse, confirm with ✕/Enter/click.
// Hold-guard: confirm is ignored for 450 ms after opening and until the confirm button has been released
// (protects against accidentally picking while still holding jump/fire).
import { RARITY } from '../data/balance.js';
import { COVENANTS, COV_AT, familyOf, covCount } from '../progression/covenants.js';

import { SERIF, BOOK, GORE } from './fonts.js';
import { assetUrl } from '../core/assets.js';
// Hides laced into bone frames, worse with rarity (tools/pipeline/py/reliquary.py card1..5). The picture is 3.1 x 4.6 around a card of 2.35 x 3.4.
import f1 from '../assets/faces/card1.webp';
import f2 from '../assets/faces/card2.webp';
import f3 from '../assets/faces/card3.webp';
import f4 from '../assets/faces/card4.webp';
import f5 from '../assets/faces/card5.webp';
const FRAME = { white: f1, blue: f2, purple: f3, gold: f4, cursed: f5 };

const CSS = `
#cards{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;pointer-events:auto;
  background:radial-gradient(ellipse at 50% 55%,rgba(46,4,8,.6),rgba(0,0,0,.95) 75%);font-family:${BOOK};perspective:1200px}
#cards.on{display:flex;animation:cdFade .25s ease-out}
#cards h2{font:400 clamp(26px,6.4vh,48px) ${GORE};letter-spacing:.08em;margin:0;color:#b3141c;text-shadow:0 3px 0 #1c0003,0 6px 14px #000;animation:cdDrop .45s cubic-bezier(.2,1.4,.4,1)}
#cards .sub{color:#c9a99a;letter-spacing:.4em;font-size:clamp(10px,1.7vh,12px);margin:.4vh 0 8.4vh;opacity:.85}
#cards .row{align-items:stretch;display:flex;gap:clamp(30px,4.6vw,66px)}
#cards .card{width:clamp(155px,19vw,235px);min-height:clamp(230px,46vh,340px);height:auto;position:relative;cursor:pointer;
  display:flex;flex-direction:column;align-items:center;padding:0 18px;box-sizing:border-box;filter:brightness(.78) saturate(.85);transform-origin:50% -30%;
  transition:transform .22s cubic-bezier(.2,1.5,.4,1),filter .18s;animation:cdIn .8s cubic-bezier(.25,.9,.3,1) backwards}
#cards .card:nth-child(2){animation-delay:.08s}#cards .card:nth-child(3){animation-delay:.16s}
#cards .card::before{content:'';position:absolute;left:-15.96%;right:-15.96%;top:-17.65%;bottom:-17.65%;pointer-events:none;background:var(--f) center/100% 100% no-repeat}
#cards .card>*{position:relative}
#cards .card.sel{transform:translateY(-10px) scale(1.07);filter:none;z-index:2}
#cards .card .rar,#cards .card .own,#cards .card .cov,#cards .rr,#cards .hint,#cards .sub{font-family:${SERIF}}
#cards .card .rar{margin-top:36px;padding:3px 6px 3px 10px;background:radial-gradient(ellipse,#000c,transparent 72%);text-shadow:0 1px 3px #000;font-size:11px;font-weight:700;letter-spacing:.34em;color:color-mix(in srgb,var(--c) 70%,#fff);display:flex;align-items:center;gap:6px}
#cards .card .pips{display:flex;gap:4px;margin-top:6px}
#cards .card .pips i{width:6px;height:6px;transform:rotate(45deg);background:var(--c);box-shadow:0 0 0 1px #000}
#cards .card .med{width:clamp(60px,12.4vh,88px);height:clamp(60px,12.4vh,88px);margin:1.4vh 0 1vh;display:grid;place-items:center;background:radial-gradient(circle,#000c 0,#0008 42%,transparent 70%)}
#cards .card .ico{font-size:clamp(34px,7.6vh,54px);color:color-mix(in srgb,var(--c) 72%,#f3e6d8);text-shadow:0 2px 0 #000,0 0 3px #000,0 5px 0 #5c0008aa,0 0 22px #a0000a88}
#cards .card.sel .ico{animation:cdBob 1.6s ease-in-out infinite}
#cards .card .name{font:400 clamp(16px,2.9vh,21px)/1.08 ${GORE};letter-spacing:.03em;text-align:center;color:#f0dfcf;text-transform:uppercase;text-shadow:0 2px 0 #000,0 0 8px #000;text-wrap:balance}
#cards .card .desc{font-size:clamp(13px,2.4vh,17px);line-height:1.28;text-align:center;color:#e6dacb;margin-top:1.2vh;text-shadow:0 1px 2px #000,0 0 6px #000}
#cards .card .desc b{color:var(--c);font-weight:700}
#cards .card .foot{margin-top:auto;padding:10px 0 22px;display:flex;flex-direction:column;align-items:center;gap:6px;width:100%}
#cards .card .own{font-size:10px;letter-spacing:.25em;color:var(--c);opacity:.8}
#cards .card.picked{animation:cdPick .3s ease-out forwards}
#cards .card .cov{font-size:9px;line-height:1.35;letter-spacing:.14em;text-wrap:balance;color:var(--k);opacity:.9;text-align:center}
#cards .card .cov b{font-weight:700}#cards .card .cov.next{opacity:1;text-shadow:0 0 10px var(--k)}
#cards .rr{margin-top:9vh;padding:8px 24px;border:1px solid #7a1218;background:#120406d9;color:#d9b8a8;letter-spacing:.3em;font-size:12px;cursor:pointer}#cards .rr:hover{background:#3a0d16}#cards .rr.off{opacity:.3;cursor:default}
#cards .row.many{gap:clamp(24px,3.4vw,50px)}#cards .row.many .card{width:clamp(130px,16vw,205px)}
#cards .hint{position:absolute;bottom:1.4vh;opacity:.5;font-size:12px;letter-spacing:.25em;color:#d8cbb4}
@keyframes cdIn{0%{opacity:0;transform:translateY(-70vh) rotate(-7deg)}45%{opacity:1;transform:translateY(2vh) rotate(4deg)}65%{transform:rotate(-2.4deg)}82%{transform:rotate(1.1deg)}}
@keyframes cdFade{from{opacity:0}}
@media (max-height:520px){#cards h2{font-size:22px}#cards .sub{margin:0 0 30px;font-size:8px}#cards .card{min-height:0;padding:0 11px}#cards .card .rar{margin-top:17px;padding-block:1px;font-size:9px}#cards .card .pips{margin-top:3px}
#cards .card .med{width:38px;height:38px;margin:4px 0 3px}#cards .card .ico{font-size:25px}#cards .card .name{font-size:14px}#cards .card .desc{font-size:12.5px;line-height:1.16;margin-top:4px}#cards .card .foot{padding:5px 0 13px;gap:3px}#cards .card .cov{font-size:8px}
#cards .rr{margin-top:34px;padding:5px 18px;font-size:10px}#cards .hint{display:none}#cards .card.sel{transform:translateY(-4px) scale(1.04)}}
#cards .sty{font:600 9px/1 ${SERIF};letter-spacing:.22em;color:#d8a0a8;opacity:.85;margin:0}#inv .c .pic,#cards .ico .pic{width:1.15em;height:1.15em;vertical-align:-.15em}#cards .ico .pic[class*=pact-]{width:clamp(76px,21vh,150px);height:clamp(76px,21vh,150px);border:1px solid #6d0a14}#cards .card.pact .med{width:auto;height:auto;background:none;border:0;box-shadow:none;margin:8px auto 8px}#cards .card.pact .med::before,#cards .card.pact .med::after{display:none}#cards .card.pact .ico{line-height:0}#cards .card.pact .rar{text-align:center}#cards .pact .deal{justify-content:center;margin-top:8px;gap:6px}
@keyframes cdDrop{from{opacity:0;transform:translateY(-16px);letter-spacing:.3em}}
@keyframes cdBob{50%{transform:translateY(-4px) scale(1.06)}}
@keyframes cdPick{to{transform:translateY(-30px) scale(1.15);opacity:0;filter:brightness(2)}}
`;
const PIC = (d) => `<svg class="pic" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
export const ICON = {
  magPct: PIC('M11 4h10v20l-3 4h-7zM11 9h10M11 14h10M11 19h10'), reloadSpeed: PIC('M10 28v-9l-4-5 2-2 4 4V5h3v8M15 13V4h3v9M18 13V5h3v9M21 14V8h3v11l-3 9'), sheathLoad: PIC('M6 22c4-9 7-9 10-3 3-6 6-6 10 3M9 18V9M13 14V6M19 14V6M23 18V9M16 19v9'),
  lastRounds: PIC('M9 27V14l3-6 3 6v13zM19 27V14l3-6 3 6v13M19 27h6M9 22h6'), killLoad: PIC('M5 10h22l-3 17H8zM10 10c0-8 12-8 12 0M12 18l8 5M20 18l-8 5'), dashLoad: PIC('M3 10h12M3 16h8M3 22h12M18 25V13l4-7 4 7v12zM18 20h8'),
  freeRound: PIC('M16 3a13 13 0 1 0 .1 0zM13 23V13l3-5 3 5v10zM13 19h6'), reloadBlast: PIC('M16 4v6M16 22v6M4 16h6M22 16h6M7 7l5 5M20 20l5 5M25 7l-5 5M12 20l-5 5M16 13a3 3 0 1 0 .1 0z'), steady: PIC('M16 4a12 12 0 1 0 12 12M16 9v7l5 3M22 4l6 6M28 4l-6 6'),
  dashBlade: '⟆', slam: '⤓', dashDmg: '⇶', slotDmg1: '⁍', slotDmg2: PIC('M25 5 11 19M11 19l-4-4M11 19l4 4M9 21l-4 5M25 5l-2 8'),
  tear: PIC('M9 5h14l-2 4H11zM13 9l3 18 3-18M6 15l3 2M26 15l-3 2M7 22l3-1M25 22l-3-1'), flay: PIC('M5 9c7-5 15-5 22 0-3 6-2 12 1 17-8-3-16-3-24 0 3-5 4-11 1-17zM22 5 10 28'), pen: PIC('M16 3l3 13-3 13-3-13zM5 11h6M5 21h6M27 11h-6M27 21h-6'),
  rot: PIC('M16 4c8 0 11 5 11 10 0 4-2 6-4 7v5H9v-5c-2-1-4-3-4-7C5 9 8 4 16 4zM11 14l3 3m0-3-3 3M18 14l3 3m0-3-3 3M13 26v3M19 26v3M16 20v2'), critTear: PIC('M4 12h20l4 4v2H4zM6 18l2 5 2-5 2 5 2-5 2 5 2-5 2 5 2-5M4 12V8h6v4'),
  waveTear: PIC('M16 5c-5 6-5 9 0 12s5 7 0 11M8 8c-4 5-4 8 0 10s4 5 0 8M24 8c-4 5-4 8 0 10s4 5 0 8'), bareDmg: PIC('M16 4v24M16 9c-6-3-10 0-10 3M16 9c6-3 10 0 10 3M16 15c-5-2-9 0-9 3M16 15c5-2 9 0 9 3M16 21c-4-2-7 0-7 3M16 21c4-2 7 0 7 3'), cdr: '⧗', dashCharges: '»', flatHp: '♥', hpPct: '♥', fireRate: '⁂', critChance: '◎',
  critDmg: '✠', dmgPct: '✶', leech: '♆', armor: '⛨', regen: '✚', movePct: '➶', magnet: '◈', xpPct: '✧', healOnKill: '☠', lowHpDmg: '⚸',
  dmgVsHealthy: '⚔', dmgClose: '⌖', bleedChance: '✟', chainChance: 'ϟ', killBlast: '✹', bombChance: '✦', barrierOnKill: '⬡', block: '⛉',
  burnChance: '♨', rootChance: '⛓', waveBarrier: '≋', swapDmg: '⇄', ninth: '☇', sealCards: '✉', revives: '☥',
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
    el.innerHTML = `<h2>${title}</h2><div class="sub">TAKE ONE. IT WILL HURT.</div><div class="row ${offer.length > 3 ? 'many' : ''}">${offer.map((o, i) => {
      const c = RARITY.color[o.rarity];
      const pips = o.rarity === 'cursed' ? 0 : RARITY.order.indexOf(o.rarity) + 1;
      const desc = (o.rarity === 'cursed' ? o.card.fmt : fmtVal(o.card, o.value)).replace(/([+-]?\d+(?:\.\d+)?%?)/g, '<b>$1</b>');
      return `<div class="card ${o.rarity} ${o.pact ? 'pact' : ''} ${i === sel ? 'sel' : ''}" data-i="${i}" style="--c:${c};--f:url(${assetUrl(FRAME[o.pact ? 'cursed' : o.rarity] ?? f1)})"><div class="rar">${o.label ?? o.rarity.toUpperCase()}</div>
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
