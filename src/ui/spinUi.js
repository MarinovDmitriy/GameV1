// "Reliquary 777" slot-machine reveal. The outcome is decided by the caller; reels are cosmetic.
// All timing is driven by update(dt) (the game is paused in a SPIN state while this is open).
// Hold-guard like cardsUi: confirm is ignored until confirm + fire have been released once after opening.
import { RARITY } from '../data/balance.js';

import { BOOK, GORE } from './fonts.js';
// The ossuary frame and the signs: tools/pipeline/py/reliquary.py. The picture is 5.8 x 4.7 round a frame of 4.6 x 3.2 (its hands reach out of it), windows 1 x 2 at -1.22, 0, 1.22.
import frame from '../assets/faces/rq_frame.webp';
import seven from '../assets/faces/rq_title.webp';
import s1 from '../assets/faces/rq_s1.webp';
import s2 from '../assets/faces/rq_s2.webp';
import s3 from '../assets/faces/rq_s3.webp';
import s4 from '../assets/faces/rq_s4.webp';
import s5 from '../assets/faces/rq_s5.webp';
const CSS = `
#spin{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:flex-start;pointer-events:auto;cursor:pointer;
  isolation:isolate;font-family:${GORE};color:#efe6d6;overflow:hidden;
  --mw:min(64vh,74vw);--ch:calc(var(--mw) * .2024)}
#spin.on{display:flex}
/* the dark closes in slowly: the coffin bursts open behind the reels first */
#spin::before{content:'';position:absolute;inset:0;z-index:-1;background:radial-gradient(ellipse at center,rgba(20,0,4,.86),rgba(0,0,0,.98));animation:spinDark 1.1s ease-in both}
@keyframes spinDark{0%{opacity:.1}45%{opacity:.3}100%{opacity:1}}
#spin .wrap{display:flex;flex-direction:column;align-items:center;will-change:transform}
#spin .sub{letter-spacing:.06em;font-size:clamp(14px,2.9vh,26px);color:#b9a58c}
#spin .sub.tier{color:var(--c)}
#spin .machine{position:relative;width:var(--mw);height:calc(var(--mw) * .6957)}
#spin .fr{position:absolute;left:-13.04%;top:-12.5%;width:126.09%;height:146.9%;z-index:3;pointer-events:none}
#spin .machine.hit{animation:spinHit .16s linear}@keyframes spinHit{30%{transform:translateY(.9vh) scale(1.012)}70%{transform:translateY(-.4vh)}}
#spin .machine::before{content:'';position:absolute;left:11%;right:11%;top:16%;bottom:16%;background:#050102}
#spin .seven{position:absolute;left:50%;bottom:89%;width:46%;transform:translateX(-50%);z-index:4;pointer-events:none}
#spin .wrap{padding-top:max(14.5vh,calc(50vh - var(--mw) * .62))}#spin .sub,#spin .res{position:relative;z-index:5}
#spin .sub{margin:calc(var(--mw) * .1) 0 0;line-height:1.1;padding:.2em 1.6em;background:radial-gradient(ellipse at center,rgba(4,0,1,.92) 30%,rgba(4,0,1,0) 72%)}#spin .res{margin-top:0!important;background:radial-gradient(ellipse at center,rgba(4,0,1,.94) 35%,rgba(4,0,1,0) 74%)}
#spin .sub,#spin .l1,#spin .jack{text-shadow:0 2px 0 #000,0 0 6px #000}
#spin .sym img{height:calc(var(--ch) * 1.32);width:auto}
#spin .reels{position:absolute;inset:0;z-index:2}
#spin .reel{position:absolute;top:18%;width:22.6%;height:64%;overflow:hidden;background:radial-gradient(ellipse at 50% 50%,#2a0207,#0a0103 70%,#030001)}
#spin .reel:nth-child(1){left:12.2%}#spin .reel:nth-child(2){left:38.7%}#spin .reel:nth-child(3){left:65.2%}
#spin .reel::after{content:'';position:absolute;inset:0;pointer-events:none;
  background:linear-gradient(rgba(0,0,0,.92),rgba(0,0,0,0) 32%,rgba(0,0,0,0) 68%,rgba(0,0,0,.92))}
#spin .reel.stop{background:radial-gradient(ellipse at 50% 50%,#4a0410,#120104 70%,#030001)}#spin.hot .reel.stop{background:radial-gradient(ellipse at 50% 55%,#8a0a10,#2a0206 62%,#050001)}
#spin .reel.stop .strip{animation:none}
#spin .strip{position:absolute;left:0;right:0;top:0;will-change:transform}
#spin .sym{color:#6a0f18!important;height:var(--ch);display:flex;align-items:center;justify-content:center;font-size:calc(var(--ch) * .62);line-height:1;color:#7d7266;
  font-family:Georgia,'DejaVu Serif','Times New Roman',serif}
#spin .sym.t4 img{animation:spinKing 1.1s ease-in-out infinite}@keyframes spinKing{50%{filter:brightness(1.45);transform:scale(1.05)}}
#spin .payline{display:none;position:absolute;left:-10px;right:-10px;top:50%;height:0;border-top:1px solid rgba(190,20,30,.45);pointer-events:none}
#spin .payline::before,#spin .payline::after{content:'';position:absolute;top:-6px;border:6px solid transparent}
#spin .payline::before{left:-4px;border-left-color:#b3141e}
#spin .payline::after{right:-4px;border-right-color:#b3141e}
#spin .res{margin-top:clamp(8px,3vh,30px);display:flex;flex-direction:column;align-items:center;min-height:clamp(54px,20vh,170px);opacity:0;transition:opacity .25s}
#spin .res.on{opacity:1}
#spin .jack{line-height:1;font-size:clamp(22px,5.6vh,50px);color:#e01220;margin-bottom:.2vh;animation:spinJack .13s steps(2) 7}@keyframes spinJack{50%{transform:translate(3px,-2px) rotate(-.6deg);color:#ffd9b0}}
#spin .l1{font-size:clamp(15px,3.6vh,31px);letter-spacing:.04em;color:#e9dcc6;text-align:center;line-height:1.15}
#spin .l1 span{color:var(--c)}
#spin .l2{font-family:${BOOK};font-style:italic;margin-top:.8vh;font-size:clamp(10px,2vh,14px);letter-spacing:.35em;color:var(--c)}
#spin .cons{margin-top:1.2vh;position:relative;min-width:clamp(200px,34vw,360px);max-width:80vw;padding:clamp(6px,1.6vh,14px) 18px;box-sizing:border-box;
  background:linear-gradient(170deg,#1b1620,#0b090e);border:1px solid var(--k);clip-path:polygon(0 0,94% 0,100% 18%,100% 100%,6% 100%,0 82%);text-align:center;
  box-shadow:inset 0 0 24px rgba(0,0,0,.6)}
#spin .cons .band{position:absolute;left:0;right:0;top:0;height:3px;background:var(--k);box-shadow:0 0 12px var(--k)}
#spin .cons .rar{font-size:clamp(8px,1.5vh,10px);letter-spacing:.35em;color:var(--k)}
#spin .cons .nm{font-size:clamp(12px,2.4vh,17px);letter-spacing:.12em;text-transform:uppercase;color:#fff;margin:.3vh 0}
#spin .cons .ds{font-family:${BOOK};font-size:clamp(10px,1.9vh,13px);line-height:1.4;color:#c9bfb2}
#spin .hint{font-family:${BOOK};position:absolute;bottom:3vh;opacity:.45;font-size:clamp(9px,1.8vh,12px);letter-spacing:.2em;transition:opacity .2s}
#spin .hint.off{opacity:0}
#spin .flash{position:absolute;inset:0;display:none;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,rgba(214,24,30,.8),rgba(110,4,12,.4) 45%,rgba(0,0,0,0) 75%)}
`;

const TIER_GLYPH = ['', 'Ⅰ', 'Ⅱ', 'Ⅲ', '7', '✸'];
const TIER_FACE = ['', s1, s2, s3, s4, s5];   // crossed bones, a skull, a horned skull with live eyes, a crowned one in gold
const TIER_NAME = ['', 'Tier I · old bones', 'Tier II · a head', 'Tier III · a horned head', 'Tier IV · the crowned one', 'Tier V · somebody who knows your name'];
const TIER_COLOR = ['', '#b9ab94', '#e8d8bc', '#e8202c', '#ffb040', '#ff2436'];   // the signs say how good it is: bone, bone, blood, gold
const FILLER = ['✠', '☩', '♰', '☠'];
const SLOT_ROMAN = ['', 'I', 'II'];
const STOP_T = [1.0, 1.5, 2.2];
const CELLS_PER_S = 15;            // average strip travel speed used to size each reel's distance
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// ease-out with a light overshoot ("thunk" into place)
const landEase = (x) => { const c1 = 0.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };

export function makeSpinUi(root) {
  if (!document.getElementById('spin-css')) {
    const s = document.createElement('style'); s.id = 'spin-css'; s.textContent = CSS; document.head.appendChild(s);
  }
  const el = document.createElement('div'); el.id = 'spin'; root.appendChild(el);
  let result = null, onDone = null, t = 0, waitRelease = true, resultAt = -1, flash = 0, shake = 0, lit = false;
  let reels = [], wrap, sub, res, hint, flashEl;

  function symHtml(g) {
    const tier = TIER_GLYPH.indexOf(g);
    if (tier > 0) return `<div class="sym t${tier}"><img src="${TIER_FACE[tier]}" alt=""></div>`;
    return `<div class="sym">${g}</div>`;
  }
  function build() {
    const tier = result.tier, glyph = TIER_GLYPH[tier], c = TIER_COLOR[tier]; el.classList.toggle('hot', false);
    el.style.setProperty('--c', c);
    el.innerHTML = `<div class="wrap"><div class="machine"><img class="seven" src="${seven}" alt="777"><img class="fr" src="${frame}" alt=""><div class="reels">${[0, 1, 2].map(() => '<div class="reel"><div class="strip"></div></div>').join('')}<div class="payline"></div></div></div>
      <div class="sub">The Mask lets the dead deal</div><div class="res"></div></div><div class="hint">ANY BUTTON — skip</div><div class="flash"></div>`;
    wrap = el.querySelector('.wrap'); sub = el.querySelector('.sub'); res = el.querySelector('.res');
    hint = el.querySelector('.hint'); flashEl = el.querySelector('.flash');
    const pool = [...FILLER, ...TIER_GLYPH.slice(1)];
    reels = [...el.querySelectorAll('.reel')].map((node, i) => {
      const dist = Math.round(STOP_T[i] * CELLS_PER_S) + i * 3;
      const cells = [];
      for (let k = 0; k < dist + 3; k++) {
        let g = pool[(Math.random() * pool.length) | 0];
        if (k > 0 && g === cells[k - 1]) g = FILLER[(FILLER.indexOf(g) + 1) % FILLER.length] ?? FILLER[0];
        cells.push(g);
      }
      // near-miss tease: neighbours of the winning cell are other tier glyphs
      cells[dist] = TIER_GLYPH[tier === 5 ? 4 : 5]; cells[dist + 1] = glyph; cells[dist + 2] = FILLER[i % FILLER.length];
      const strip = node.querySelector('.strip');
      strip.innerHTML = cells.map(symHtml).join('');
      return { node, strip, dist, stopped: false };
    });
    applyReels();
  }
  function reelPos(r, i) {
    const x = Math.min(1, t / STOP_T[i]);
    return r.dist * landEase(x);
  }
  function applyReels() {
    reels.forEach((r, i) => {
      const p = reelPos(r, i), x = t / STOP_T[i];
      r.strip.style.transform = `translateY(calc(var(--ch) * ${(-0.4 - p).toFixed(4)}))`;
      if (!r.stopped && x >= 1) {
        r.stopped = true; r.node.classList.add('stop'); const M = el.querySelector('.machine'); M.classList.remove('hit'); void M.offsetWidth; M.classList.add('hit');
        flash = Math.max(flash, result.tier >= 4 ? 0.35 : 0.12);
        shake = Math.max(shake, result.tier >= 4 ? 0.18 : 0.08);
      }
    });
  }
  function showResult() {
    resultAt = t;
    const r = result, tier = r.tier;
    sub.textContent = TIER_NAME[tier]; sub.classList.add('tier'); el.classList.toggle('hot', tier >= 3);
    let h = tier >= 4 ? `<div class="jack">${tier === 5 ? 'IT CAME FOR YOU' : 'JACKPOT'}</div>` : '';
    if (r.relic) {
      h += `<div class="l1">Relic: <span>${esc(r.weaponName)}</span></div><div class="l2">${esc(r.relicDesc)} · L2 / G</div>`;
    } else if (r.equip) {
      h += `<div class="l1">New weapon: <span>${esc(r.weaponName)}</span></div><div class="l2">ON LOAN UNTIL THE VIGIL ENDS · SLOT ${SLOT_ROMAN[r.weaponSlot] ?? r.weaponSlot}${r.bond ? ` · <span style="color:${r.bond.color}">${esc(r.bond.text)}</span>` : ''}</div>`;
    } else {
      const cs = r.consolation, k = cs ? RARITY.color[cs.rarity] ?? RARITY.color.white : RARITY.color.white;
      h += r.card ? '<div class="l1">The Mask deals you <span>a card</span></div>' : `<div class="l1">${r.stored ? 'On loan, in your inventory' : 'Already yours'}: <span>consolation</span></div><div class="l2">${esc(r.weaponName)}</div>`;
      if (cs) h += `<div class="cons" style="--k:${k}"><div class="band"></div><div class="rar">${esc(cs.rarity).toUpperCase()}</div><div class="nm">${esc(cs.name)}</div><div class="ds">${esc(cs.desc)}</div></div>`;
    }
    res.innerHTML = h; res.classList.add('on');
    hint.textContent = '✕ / Enter / click — take';
    if (tier >= 4) { flash = 1; shake = 0.9; } else flash = Math.max(flash, 0.25);
  }
  function finish(skipped = false) { const cb = onDone; api.hide(); cb?.(skipped); }   // skipped: the caller tells what it was in a banner
  el.addEventListener('click', () => {
    if (!result) return;
    if (resultAt < 0) { if (t > 0.25) finish(true); } else if (t - resultAt > 0.1) finish();
  });

  const kept = [];
  const api = {
    /** Decode the pictures before the first coffin: doing it at the opening cost a visible hitch. */
    preload() { if (kept.length) return; for (const s of [frame, seven, s1, s2, s3, s4]) { const i = new Image(); i.src = s; i.decode?.().catch(() => {}); kept.push(i); } },
    get open() { return !!result; },
    show(r, cb) {
      result = r; onDone = cb; t = 0; resultAt = -1; flash = 0; shake = 0; waitRelease = true;
      build(); el.classList.add('on');
    },
    hide() { el.classList.remove('on'); result = null; onDone = null; el.innerHTML = ''; reels = []; },
    update(dt, inp, confirmHeld) {
      if (!result) return;
      t += dt;
      if (resultAt < 0) { applyReels(); if (t >= STOP_T[2] + 0.15) showResult(); }
      if (waitRelease && !confirmHeld && !inp?.fire) waitRelease = false;
      const press = (inp?.confirm || inp?.back || inp?.jump || inp?.interact || inp?.fire) && !waitRelease && t > 0.25;   // one press and back to the slaughter
      if (press) { if (resultAt < 0) { finish(true); return; } if (t - resultAt > 0.1) { finish(); return; } }
      // jackpot / stop feedback
      flash = Math.max(0, flash - dt * 1.6); shake = Math.max(0, shake - dt * 1.4);
      if (flash > 0 || lit) { flashEl.style.display = flash > 0 ? 'block' : 'none'; flashEl.style.opacity = flash.toFixed(3); } lit = flash > 0;
      if (shake > 0) {
        const a = shake * shake * 14, ph = t * 60;
        wrap.style.transform = `translate(${(Math.sin(ph) * a).toFixed(2)}px,${(Math.cos(ph * 1.3) * a * 0.7).toFixed(2)}px)`;
      } else wrap.style.transform = '';
    },
  };
  return api;
}
