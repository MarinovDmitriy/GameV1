// Level-up card pick: 3 cards, D-pad / stick / mouse, confirm with ✕/Enter/click.
// Hold-guard: confirm is ignored for 450 ms after opening and until the confirm button has been released
// (protects against accidentally picking while still holding jump/fire).
import { RARITY } from '../data/balance.js';

const CSS = `
#cards{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;pointer-events:auto;
  background:radial-gradient(ellipse at center,rgba(20,6,14,.72),rgba(0,0,0,.93));font-family:'Trebuchet MS',system-ui,sans-serif}
#cards.on{display:flex}
#cards h2{font-weight:200;letter-spacing:.4em;font-size:clamp(18px,4.5vh,30px);margin:0 0 .6vh;color:#efe6d6}
#cards .sub{opacity:.55;letter-spacing:.25em;font-size:clamp(10px,1.8vh,12px);margin-bottom:4vh}
#cards .row{display:flex;gap:clamp(10px,2vw,28px)}
#cards .card{width:clamp(150px,19vw,230px);height:clamp(220px,46vh,330px);position:relative;background:linear-gradient(170deg,#1b1620,#0b090e);
  border:1px solid var(--c);clip-path:polygon(0 0,88% 0,100% 7%,100% 100%,12% 100%,0 93%);cursor:pointer;transition:transform .12s;
  display:flex;flex-direction:column;align-items:center;padding:0 14px;box-sizing:border-box;opacity:.72}
#cards .card.sel{transform:translateY(-12px) scale(1.04);opacity:1;box-shadow:0 0 40px var(--c)}
#cards .card .band{position:absolute;left:0;right:0;top:0;height:5px;background:var(--c);box-shadow:0 0 14px var(--c)}
#cards .card .rar{margin-top:16px;font-size:10px;letter-spacing:.35em;color:var(--c)}
#cards .card .ico{font-size:clamp(30px,7vh,52px);margin:2.2vh 0 1.4vh;color:var(--c);text-shadow:0 0 18px var(--c)}
#cards .card .name{font-size:clamp(13px,2.4vh,17px);letter-spacing:.12em;text-align:center;color:#fff;text-transform:uppercase}
#cards .card .desc{font-size:clamp(11px,1.9vh,13px);line-height:1.45;text-align:center;color:#c9bfb2;margin-top:1.6vh}
#cards .card .own{position:absolute;bottom:12px;font-size:10px;letter-spacing:.2em;opacity:.6}
#cards .hint{position:absolute;bottom:3vh;opacity:.45;font-size:12px;letter-spacing:.2em}
`;
export const ICON = { slotDmg1: 'Ⅰ', slotDmg2: 'Ⅱ', slotDmg3: 'Ⅲ', cdr: '⧗', dashCharges: '»', flatHp: '♥', hpPct: '♥', fireRate: '⁂', magPct: '⦿', critChance: '◎',
  critDmg: '✠', dmgPct: '✶', leech: '♆', armor: '⛨', regen: '✚', movePct: '➶', magnet: '◈', xpPct: '✧', healOnKill: '☠', lowHpDmg: '⚸',
  dmgVsHealthy: '⚔', dmgClose: '⌖', bleedChance: '✟', chainChance: 'ϟ', killBlast: '✹', bombChance: '✦', barrierOnKill: '⬡', block: '⛉',
  stillHeal: '❦', oocMove: '➹', extraJumps: '⇡', killMaxHp: '⚱', overheal: '⛊', burstHeart: '❥', hitBlast: '✺', luck: '☘', healMul: '⚲' };

export const fmtVal = (card, v) => card.fmt.replace('{p}', `${+(v * 100).toFixed(1)}%`).replace('{n}', `${v}`);

export function makeCardsUi(root) {
  const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
  const el = document.createElement('div'); el.id = 'cards'; root.appendChild(el);
  let offer = null, sel = 0, openedAt = 0, waitRelease = true, onPick = null;
  function render(stacks, title) {
    el.innerHTML = `<h2>${title}</h2><div class="sub">CHOOSE ONE</div><div class="row">${offer.map((o, i) => {
      const c = RARITY.color[o.rarity];
      return `<div class="card ${i === sel ? 'sel' : ''}" data-i="${i}" style="--c:${c}"><div class="band"></div><div class="rar">${o.rarity.toUpperCase()}</div>
      <div class="ico">${ICON[o.card.stat] ?? (o.rarity === 'cursed' ? '☾' : '✦')}</div><div class="name">${o.name}</div>
      <div class="desc">${o.rarity === 'cursed' ? o.card.fmt : fmtVal(o.card, o.value)}</div>
      ${stacks[o.id] ? `<div class="own">OWNED ×${stacks[o.id]}</div>` : ''}</div>`;
    }).join('')}</div><div class="hint">◂ ▸ choose · ✕ / Enter / click — take</div>`;
    const nodes = el.querySelectorAll('.card');
    nodes.forEach((n) => {
      n.onmouseenter = () => { sel = +n.dataset.i; nodes.forEach((o) => o.classList.toggle('sel', o === n)); };
      n.onclick = () => { if (performance.now() - openedAt > 300) pick(+n.dataset.i); };
    });
  }
  function pick(i) { const o = offer[i]; el.classList.remove('on'); offer = null; onPick?.(o); }
  return {
    get open() { return !!offer; },
    show(o, stacks, title, cb) { offer = o; sel = 1; openedAt = performance.now(); waitRelease = true; onPick = cb; render(stacks, title); el.classList.add('on'); },
    hide() { el.classList.remove('on'); offer = null; },
    update(inp, confirmHeld) {
      if (!offer) return;
      if (waitRelease && !confirmHeld && !inp.fire) waitRelease = false;
      if (inp.nav[0]) { sel = (sel + inp.nav[0] + offer.length) % offer.length; el.querySelectorAll('.card').forEach((n, i) => n.classList.toggle('sel', i === sel)); }
      if (inp.confirm && !waitRelease && performance.now() - openedAt > 450) pick(sel);
    },
  };
}
