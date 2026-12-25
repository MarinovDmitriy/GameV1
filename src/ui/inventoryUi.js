import { UNIONS, UNION_AT } from '../progression/unions.js';
import { weaponIconUrl } from './hudArt.js';
import { mobHpMul, mobDmgMul, label } from '../progression/difficulty.js';
import { playerDmgMul, playerHpMul } from '../progression/xp.js';
import { SCALING } from '../data/balance.js';
// How the night grows, in numbers: the threat climbs with time (faster on harder vigils) and jumps with every stage;
// foes level from it. Your own level adds a little; cards, weapons and relics are where your power comes from.
function threatPanel(run) {
  const lv = run.mobLevel, f = (x) => x.toFixed(2).replace(/0$/, '');
  return `<div class="sec">THE NIGHT</div><div class="thr"><div><b>${label(run.C).toUpperCase()}</b> · THREAT ${f(run.C)}</div>`
    + `<div>FOES — LEVEL ${Math.floor(lv)} · HP <b>×${f(mobHpMul(lv))}</b> · DAMAGE <b>×${f(mobDmgMul(lv))}</b></div>`
    + `<div>YOU — LEVEL ${run.level} · DAMAGE ×${f(playerDmgMul(run.level))} · HP ×${f(playerHpMul(run.level))} (before cards)</div>`
    + `<div class="why">Threat rises every minute (×${run.D} on this vigil) and ×${SCALING.stageMul} with each stage; every 0.33 threat is a foe level (+${SCALING.mobHpPerLevel * 100}% HP, +${SCALING.mobDmgPerLevel * 100}% damage). Your level adds +${SCALING.playerDmgPerLevel * 100}% damage, +${SCALING.playerHpPerLevel * 100}% HP — the rest must come from cards, weapons and relics. Kill fast, ring early.</div></div>`;
}
// Inventory (RoR2-style): every weapon you have won, grouped by slot (pick one to equip it), and every card you hold
// with its stack count and total effect. Opened with the DualSense touchpad / Tab / I. Pauses the world.
import { RARITY } from '../data/balance.js';
import { CARDS, CURSED } from '../data/cards.js';
import { ICON, fmtVal } from './cardsUi.js';
import { TRAIT } from '../data/weapons.js';
import { BONDS, bondOf, forge, temperMul, TEMPER } from '../progression/bonds.js';
import { SERIF, BOOK } from './fonts.js';
import { magSize as magOf } from '../progression/run.js';
import { handsOf } from '../combat/reload.js';
import { COVENANTS, COV_AT, covCount, familyOf } from '../progression/covenants.js';

const TIER_COL = ['#b9b2a6', '#d8d4cc', '#4f8dff', '#a24dff', '#ffb52e', '#ff2a3c'];
const TIER_NAME = ['RELIC', 'COMMON', 'RARE', 'EPIC', 'LEGENDARY', 'SIGNATURE'];
const SLOT_NAME = { 1: 'I · FIREARMS', 2: 'II · BLADES' };
const KIND = { ray: 'HITSCAN', pellets: 'SCATTER', melee: 'MELEE', cone: 'FLAME CONE', chain: 'CHAIN LIGHTNING', rail: 'CHARGED LANCE', beam: 'FOCUSED BEAM' };
const RANK = { white: 0, blue: 1, purple: 2, gold: 3, cursed: 4 };
const CSS = `
#inv{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;pointer-events:auto;overflow:auto;
  background:radial-gradient(ellipse at center,rgba(20,6,14,.8),rgba(0,0,0,.95));font-family:${SERIF};color:#efe6d6;padding:3vh 3vw;box-sizing:border-box}
#inv.on{display:flex}
#inv>*{flex-shrink:0}
body:has(#inv.on) #hud{visibility:hidden}body:has(#inv.on) #hud *{visibility:hidden!important}
#inv h2{font-weight:200;letter-spacing:.4em;font-size:clamp(16px,3.6vh,26px);margin:0 0 .4vh}
#inv .sub{opacity:.5;letter-spacing:.25em;font-size:11px;margin-bottom:2.2vh}
#inv .sec{width:min(1100px,94vw);letter-spacing:.3em;font-size:11px;opacity:.6;margin:1.2vh 0 .8vh;border-bottom:1px solid #ffffff1a;padding-bottom:4px}
#inv .slots{display:flex;gap:1.2vw;width:min(1100px,94vw)}
#inv .col{flex:1;display:flex;flex-direction:column;gap:6px}
#inv .col .h{font-size:10px;letter-spacing:.3em;opacity:.55}
#inv .x0{position:fixed;z-index:3;right:calc(14px + env(safe-area-inset-right));top:12px;padding:11px 18px;font-size:12px;letter-spacing:.18em;color:#e8d4b4;background:#1c0d10ee;box-shadow:0 0 0 1px #000,0 0 0 2px #7a1620,0 0 0 3px #000;cursor:pointer}
#inv .w{border:1px solid #ffffff22;border-left:3px solid var(--c);padding:7px 10px;cursor:pointer;background:#0d0a10cc;opacity:.78;position:relative}
#inv .w .wi{display:block;height:clamp(30px,5.5vh,46px);margin:2px 0 5px;-webkit-mask:var(--ico) left center/contain no-repeat;mask:var(--ico) left center/contain no-repeat;background:var(--c);opacity:.9}
#inv .thr{font-size:12px;letter-spacing:.08em;line-height:1.7;color:#d8ccb8;padding:4px 2px 8px}#inv .thr b{color:#ffcf7a;font-weight:600}#inv .thr .why{opacity:.6;font-size:11px;letter-spacing:.04em;line-height:1.45;margin-top:3px;max-width:900px}
#inv .w .n{font-size:clamp(12px,2.1vh,15px);letter-spacing:.12em;text-transform:uppercase}
#inv .w .d{font-size:10px;letter-spacing:.14em;opacity:.85;margin-top:3px}
#inv .w.eq{background:linear-gradient(90deg,#3a0d16cc,#0d0a10cc)}
#inv .w.eq:after{content:'EQUIPPED';position:absolute;right:8px;top:8px;font-size:9px;letter-spacing:.25em;color:#ff5a6a}
#inv .w.empty{opacity:.3;cursor:default;border-left-color:#555}
#inv .grid{display:grid;grid-template-columns:repeat(12,1fr);gap:6px;width:min(1100px,94vw)}
#inv .c{border:1px solid var(--c);background:#0d0a10cc;aspect-ratio:1;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;opacity:.75;position:relative}
#inv .c .i{font-size:clamp(18px,4vh,30px);color:var(--c);text-shadow:0 0 12px var(--c)}
#inv .c .x{position:absolute;right:4px;bottom:2px;font-size:11px;letter-spacing:.05em}
#inv .sel{opacity:1;box-shadow:0 0 22px var(--c);outline:1px solid #fff8}
#inv .info{width:min(1100px,94vw);min-height:7vh;margin-top:1.6vh;padding:10px 14px;border:1px solid #ffffff1a;background:#0008;font:500 clamp(13px,2.3vh,17px)/1.35 ${BOOK}}
#inv .info b{letter-spacing:.15em;text-transform:uppercase}
#inv .cvs{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;width:min(1100px,94vw)}
#inv .cv{border-left:2px solid #555;padding:5px 9px;background:#0d0a10aa;font:500 13px/1.25 ${BOOK};color:#b8ab96}#inv .cv b{color:var(--k);letter-spacing:.12em;text-transform:uppercase;font-size:11px}#inv .cv i{font-style:normal;float:right;opacity:.8}#inv .cv.on{border-color:var(--k)}#inv .cv .got{color:#fff}
#inv .none{opacity:.4;letter-spacing:.2em;font-size:11px;width:min(1100px,94vw)}
#inv .hint{opacity:.45;font-size:11px;letter-spacing:.2em;margin-top:1.6vh}
`;
const CARD_BY_ID = Object.fromEntries([...CARDS, ...CURSED.map((c) => ({ ...c, cursed: true }))].map((c) => [c.id, c]));

// Covenants: one row per family with the tiers you have sworn and the next one
function covPanel(run) {
  const rows = Object.entries(COVENANTS).map(([id, c]) => {
    const n = covCount(run.stacks, id), t = run.cov?.[id] ?? 0;
    return `<div class="cv ${t ? 'on' : ''}" style="--k:${c.color}"><b>${c.icon} ${c.name.replace('Covenant of ', '')}</b> <i>${n}/${COV_AT[Math.min(t, COV_AT.length - 1)]}</i>${c.tiers.map((q, k) => `<div class="${k < t ? 'got' : ''}">${COV_AT[k]} · ${q.text}</div>`).join('')}</div>`;
  }).join('');
  const un = Object.entries(UNIONS).map(([id, u]) => { const on = run.unions?.includes(id); return `<div class="cv ${on ? 'on' : ''}" style="--k:${u.color}"><b>⚯ ${u.name}</b> <i>${on ? 'FORGED' : ''}</i><div>${u.cards.map((c) => `${CARD_BY_ID[c].name} ${Math.min(UNION_AT, run.stacks[c] ?? 0)}/${UNION_AT}`).join(' + ')}</div><div class="${on ? 'got' : ''}">${u.text}</div></div>`; }).join('');
  return `<div class="sec">UNIONS — ${UNION_AT} COPIES OF BOTH CARDS</div><div class="cvs">${un}</div><div class="sec">COVENANTS — HOLD DIFFERENT CARDS OF ONE FAMILY</div><div class="cvs">${rows}</div>`;
}

export function makeInventoryUi(root) {
  const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
  const el = document.createElement('div'); el.id = 'inv'; root.appendChild(el);
  let run = null, WEAPONS = null, onEquip = null, items = [], sel = 0, openedAt = 0;
  const api = { open: false };

  function build() {
    items = [];
    for (const slot of [1, 2]) {
      const owned = (run.owned?.[slot] ?? []).slice().sort((a, b) => WEAPONS[b].tier - WEAPONS[a].tier);
      owned.forEach((id, row) => items.push({ kind: 'w', slot, id, row }));
    }
    const cards = Object.keys(run.stacks).filter((id) => run.stacks[id] > 0 && CARD_BY_ID[id])
      .sort((a, b) => (RANK[best(b)] - RANK[best(a)]) || run.stacks[b] - run.stacks[a]);
    for (const id of cards) items.push({ kind: 'c', id });
    sel = Math.max(0, Math.min(sel, items.length - 1));
  }
  const best = (id) => { const r = run.cardRar?.[id]; if (CARD_BY_ID[id]?.cursed) return 'cursed'; if (!r) return 'white'; return ['gold', 'purple', 'blue', 'white'].find((k) => r[k]) ?? 'white'; };
  function info(it) {
    if (!it) return '<span style="opacity:.5">Nothing here yet.</span>';
    if (it.kind === 'w') {
      const w = forge(run, it.id), B = BONDS[it.id], C = COVENANTS[B.f], b = bondOf(run, it.id), up = run.temper?.[it.id] ?? 0, dps = Math.round(w.dmg * w.rate * (w.pellets ?? 1));
      return `<b style="color:${TIER_COL[w.tier]}">${w.name}</b> · ${TIER_NAME[w.tier]} · SLOT ${['', 'I', 'II'][w.slot]}<br>`
        + `${KIND[w.kind]} · ${Math.round(w.dmg)}${w.pellets ? `×${w.pellets}` : ''} DMG · ${w.rate}/S · BASE DPS ≈ ${dps}${w.mag && w.kind !== 'melee' ? ` · ${magOf(run, w)} ROUNDS, RELOAD ${w.shells ? `${(w.reload * handsOf(run)).toFixed(2)} S EACH` : `${(w.reload * handsOf(run)).toFixed(1)} S`}` : ''}`
        + `${w.pierce ? ' · PIERCE' : ''}${w.splash ? ' · SPLASH' : ''}${w.wave ? ' · WAVE' : ''}${w.dual ? ' · AKIMBO' : ''}`
        + `<br><span style="color:#e8c78a">${TRAIT[it.id] ?? ''}</span>`
        + `<br><span style="color:${C.color}">${C.icon} ${C.name}</span> <span style="opacity:.6">· ${b.n} cards</span> · ${B.t.map((q, k) => `<span style="${k < b.tier ? `color:${C.color}` : 'opacity:.55'}">${COV_AT[k]}: ${q.text}</span>`).join(' · ')}`
        + (up ? `<br><span style="color:#ff8a5a">GREW +${up} of ${TEMPER.max}: ×${temperMul(w.tier, up).toFixed(2)} damage. Every second boss it hurts the most feeds it.</span>` : '')
        + `<br><span style="opacity:.6">${run.loadout[w.slot] === it.id ? 'Equipped.' : '✕ / Enter / click — equip'}</span>`;
    }
    const c = CARD_BY_ID[it.id], n = run.stacks[it.id], r = best(it.id), col = RARITY.color[r];
    const total = c.cursed ? c.fmt : c.stat && run.stats[c.stat] != null ? fmtVal(c, typeof run.stats[c.stat] === 'number' ? +run.stats[c.stat].toFixed(3) : run.stats[c.stat]) : c.fmt;
    const rar = run.cardRar?.[it.id] ? Object.entries(run.cardRar[it.id]).map(([k, v]) => `<span style="color:${RARITY.color[k]}">${v}× ${k.toUpperCase()}</span>`).join(' · ') : '';
    return `<b style="color:${col}">${c.name}</b> ×${n}${rar ? ` · ${rar}` : ''}<br>TOTAL: ${total}${familyOf[it.id] ? ` · <span style="color:${COVENANTS[familyOf[it.id]].color}">${COVENANTS[familyOf[it.id]].name}</span>` : ''}`;
  }
  function render() {
    build();
    const col = (slot) => {
      const ws = items.map((it, i) => [it, i]).filter(([it]) => it.kind === 'w' && it.slot === slot);
      return `<div class="col"><div class="h">${SLOT_NAME[slot]}</div>${ws.length ? ws.map(([it, i]) => {
        const w = WEAPONS[it.id], C = COVENANTS[BONDS[it.id].f], b = bondOf(run, it.id), up = run.temper?.[it.id] ?? 0;
        return `<div class="w ${run.loadout[slot] === it.id ? 'eq' : ''} ${i === sel ? 'sel' : ''}" style="--c:${TIER_COL[w.tier]}" data-i="${i}"><i class="wi" style="--ico:url('${weaponIconUrl(it.id)}')"></i><div class="n">${w.name}${up ? ` <span style="color:#ff8a5a">+${up}</span>` : ''}</div><div class="d"><span style="color:${TIER_COL[w.tier]}">${TIER_NAME[w.tier]}</span> · <span style="color:${C.color}${b.tier ? '' : ';opacity:.9'}">${C.icon} ${C.name.replace('Covenant of ', '').toUpperCase()} ${'●'.repeat(b.tier)}${'○'.repeat(2 - b.tier)}</span></div></div>`;
      }).join('') : '<div class="w empty"><div class="n">—</div><div class="d">EMPTY</div></div>'}</div>`;
    };
    const cards = items.map((it, i) => [it, i]).filter(([it]) => it.kind === 'c');
    el.innerHTML = `<div class="x0">CLOSE</div><h2>INVENTORY</h2><div class="sub">LEVEL ${run.level} · ${run.picks.length} CARDS · STAGE ${run.stage + 1}</div>`
      + covPanel(run) + threatPanel(run)
      + `<div class="sec">ARSENAL</div><div class="slots">${col(1)}${col(2)}</div>`
      + `<div class="sec">CARDS</div>${cards.length ? `<div class="grid">${cards.map(([it, i]) => {
        const c = CARD_BY_ID[it.id], r = best(it.id);
        return `<div class="c ${i === sel ? 'sel' : ''}" style="--c:${RARITY.color[r]}" data-i="${i}" title="${c.name}"><div class="i">${ICON[c.stat] ?? (c.cursed ? '☾' : '✦')}</div><div class="x">×${run.stacks[it.id]}</div></div>`;
      }).join('')}</div>` : '<div class="none">NO CARDS YET</div>'}`
      + `<div class="info">${info(items[sel])}</div><div class="hint">D-PAD / STICK / MOUSE — browse · ✕ — equip · TOUCHPAD / TAB / ○ — close</div>`;
    el.querySelector('.x0').onclick = (e) => { e.stopPropagation(); wantOut = true; };
    el.querySelectorAll('[data-i]').forEach((n) => {
      n.onmouseenter = () => { sel = +n.dataset.i; render(); };
      n.onclick = () => { sel = +n.dataset.i; activate(); };
    });
    el.querySelector('.sel')?.scrollIntoView?.({ block: 'nearest' });
  }
  function activate() {
    const it = items[sel]; if (!it || it.kind !== 'w' || performance.now() - openedAt < 250) return;
    if (run.loadout[it.slot] !== it.id || run.slot !== it.slot) { onEquip?.(it.slot, it.id); render(); }
  }
  // Grid navigation: weapons are 2 columns (slots) of rows; cards are a 12-wide grid below.
  function move(dx, dy) {
    const it = items[sel]; if (!it) return;
    if (it.kind === 'w') {
      if (dx) {
        for (let s = it.slot + dx; s >= 1 && s <= 2; s += dx) {
          const col = items.map((o, i) => [o, i]).filter(([o]) => o.kind === 'w' && o.slot === s);
          if (col.length) { sel = col[Math.min(it.row, col.length - 1)][1]; return; }
        }
        return;
      }
      const col = items.map((o, i) => [o, i]).filter(([o]) => o.kind === 'w' && o.slot === it.slot), k = col.findIndex(([, i]) => i === sel) + dy;
      if (k >= 0 && k < col.length) sel = col[k][1];
      else if (dy > 0) { const c0 = items.findIndex((o) => o.kind === 'c'); if (c0 >= 0) sel = c0; }
      return;
    }
    const c0 = items.findIndex((o) => o.kind === 'c'), k = sel - c0, n = items.length - c0;
    if (dx) sel = c0 + Math.max(0, Math.min(n - 1, k + dx));
    else if (dy) { const nk = k + dy * 12; if (nk < 0) { const w = items.findIndex((o) => o.kind === 'w'); if (w >= 0) sel = w; } else if (nk < n) sel = c0 + nk; }
  }
  let wantOut = false;
  api.show = (r, weapons, equip) => { wantOut = false; run = r; WEAPONS = weapons; onEquip = equip; api.open = true; openedAt = performance.now(); el.classList.add('on'); render(); };
  api.hide = () => { api.open = false; el.classList.remove('on'); };
  // returns true when it wants to close
  api.update = (inp) => {
    if (inp.back || inp.inventory || wantOut) return true;
    if (inp.nav[0] || inp.nav[1]) { move(Math.sign(inp.nav[0]), Math.sign(inp.nav[1])); render(); }
    if (inp.confirm) activate();
    return false;
  };
  return api;
}
