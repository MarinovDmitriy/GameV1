// "Reliquary 777" slot-machine reveal. The outcome is decided by the caller; reels are cosmetic.
// All timing is driven by update(dt) (the game is paused in a SPIN state while this is open).
// Hold-guard like cardsUi: confirm is ignored until confirm + fire have been released once after opening.
import { RARITY } from '../data/balance.js';

import { SERIF } from './fonts.js';
// The ossuary frame and the signs: tools/pipeline/py/reliquary.py. Frame 4.6 x 3.2, windows 1 x 2 at -1.22, 0, 1.22.
import frame from '../assets/faces/rq_frame.webp';
import s1 from '../assets/faces/rq_s1.webp';
import s2 from '../assets/faces/rq_s2.webp';
import s3 from '../assets/faces/rq_s3.webp';
import s4 from '../assets/faces/rq_s4.webp';
const CSS = `
#spin{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;pointer-events:auto;cursor:pointer;
  isolation:isolate;font-family:${SERIF};color:#efe6d6;overflow:hidden;
  --mw:min(78vh,88vw);--ch:calc(var(--mw) * .2024)}
#spin.on{display:flex}
/* the dark closes in slowly: the coffin bursts open behind the reels first */
#spin::before{content:'';position:absolute;inset:0;z-index:-1;background:radial-gradient(ellipse at center,rgba(20,0,4,.86),rgba(0,0,0,.98));animation:spinDark 1.1s ease-in both}
@keyframes spinDark{0%{opacity:.1}45%{opacity:.3}100%{opacity:1}}
#spin .wrap{display:flex;flex-direction:column;align-items:center;will-change:transform}
#spin h2{font-weight:200;letter-spacing:.4em;font-size:clamp(16px,4.5vh,30px);margin:0 0 .4vh;padding-left:.4em;color:#efe6d6}
#spin h2 b{font-weight:400;color:#d3202a;text-shadow:0 0 14px rgba(190,14,24,.8)}
#spin .sub{opacity:.55;letter-spacing:.25em;font-size:clamp(9px,1.8vh,12px);margin-bottom:clamp(8px,3vh,30px);min-height:1.2em;text-transform:uppercase}
#spin .sub.tier{opacity:1;color:var(--c);text-shadow:0 0 12px var(--c)}
#spin .machine{position:relative;width:var(--mw);height:calc(var(--mw) * .6957)}
#spin .fr{position:absolute;inset:0;width:100%;height:100%;z-index:3;pointer-events:none;filter:drop-shadow(0 0 26px rgba(150,4,20,.45))}
#spin .machine.hit{animation:spinHit .16s linear}@keyframes spinHit{30%{transform:translateY(.9vh) scale(1.012)}70%{transform:translateY(-.4vh)}}
#spin .machine::before{content:'';position:absolute;left:11%;right:11%;top:16%;bottom:16%;background:#050102}
#spin h2{position:absolute;left:-30vw;right:-30vw;top:2.2vh;text-align:center;white-space:nowrap;z-index:4}#spin .wrap{padding-top:8vh}#spin .wrap .sub{margin:2.4vh 0 0;opacity:.8}#spin .res{margin-top:1vh!important}
#spin h2,#spin .sub{text-shadow:0 0 12px #000,0 0 4px #000,0 2px 0 #000}
#spin .sym img{height:calc(var(--ch) * 1.16);width:auto}
#spin .reels{position:absolute;inset:0;z-index:2}
#spin .reel{position:absolute;top:18%;width:22.6%;height:64%;overflow:hidden;background:radial-gradient(ellipse at 50% 50%,#2a0207,#0a0103 70%,#030001)}
#spin .reel:nth-child(1){left:12.2%}#spin .reel:nth-child(2){left:38.7%}#spin .reel:nth-child(3){left:65.2%}
#spin .reel::after{content:'';position:absolute;inset:0;pointer-events:none;
  background:linear-gradient(rgba(0,0,0,.92),rgba(0,0,0,0) 32%,rgba(0,0,0,0) 68%,rgba(0,0,0,.92))}
#spin .reel.stop{background:radial-gradient(ellipse at 50% 50%,color-mix(in srgb,var(--c) 42%,#1a0104),#0a0103 78%)}
#spin .reel.stop .strip{animation:none}
#spin .strip{position:absolute;left:0;right:0;top:0;will-change:transform}
#spin .sym{color:#6a0f18!important;height:var(--ch);display:flex;align-items:center;justify-content:center;font-size:calc(var(--ch) * .62);line-height:1;color:#7d7266;
  font-family:Georgia,'DejaVu Serif','Times New Roman',serif}
#spin .sym.t1{color:${RARITY.color.white};text-shadow:0 0 10px rgba(216,212,204,.5)}
#spin .sym.t2{color:${RARITY.color.blue};text-shadow:0 0 12px ${RARITY.color.blue}}
#spin .sym.t3{color:${RARITY.color.purple};text-shadow:0 0 12px ${RARITY.color.purple}}
#spin .sym.t4{font-weight:700;color:#ff3a2a;text-shadow:0 0 6px #ffb52e,0 0 18px #ff5a1a;-webkit-text-stroke:1px #ffd36a}
#spin .payline{display:none;position:absolute;left:-10px;right:-10px;top:50%;height:0;border-top:1px solid rgba(190,20,30,.45);pointer-events:none}
#spin .payline::before,#spin .payline::after{content:'';position:absolute;top:-6px;border:6px solid transparent}
#spin .payline::before{left:-4px;border-left-color:#b3141e}
#spin .payline::after{right:-4px;border-right-color:#b3141e}
#spin .res{margin-top:clamp(8px,3vh,30px);display:flex;flex-direction:column;align-items:center;min-height:clamp(54px,20vh,170px);opacity:0;transition:opacity .25s}
#spin .res.on{opacity:1}
#spin .jack{font-size:clamp(18px,6vh,46px);letter-spacing:.35em;padding-left:.35em;font-weight:700;color:#ffd36a;text-shadow:0 0 18px #ffb52e,0 0 40px #ff7a1a;margin-bottom:.6vh}
#spin .l1{font-size:clamp(12px,3vh,22px);letter-spacing:.18em;text-transform:uppercase;color:#fff;text-align:center}
#spin .l1 span{color:var(--c);text-shadow:0 0 14px var(--c)}
#spin .l2{margin-top:.8vh;font-size:clamp(10px,2vh,14px);letter-spacing:.35em;color:var(--c)}
#spin .cons{margin-top:1.2vh;position:relative;min-width:clamp(200px,34vw,360px);max-width:80vw;padding:clamp(6px,1.6vh,14px) 18px;box-sizing:border-box;
  background:linear-gradient(170deg,#1b1620,#0b090e);border:1px solid var(--k);clip-path:polygon(0 0,94% 0,100% 18%,100% 100%,6% 100%,0 82%);text-align:center;
  box-shadow:inset 0 0 24px rgba(0,0,0,.6)}
#spin .cons .band{position:absolute;left:0;right:0;top:0;height:3px;background:var(--k);box-shadow:0 0 12px var(--k)}
#spin .cons .rar{font-size:clamp(8px,1.5vh,10px);letter-spacing:.35em;color:var(--k)}
#spin .cons .nm{font-size:clamp(12px,2.4vh,17px);letter-spacing:.12em;text-transform:uppercase;color:#fff;margin:.3vh 0}
#spin .cons .ds{font-size:clamp(10px,1.9vh,13px);line-height:1.4;color:#c9bfb2}
#spin .hint{position:absolute;bottom:3vh;opacity:.45;font-size:clamp(9px,1.8vh,12px);letter-spacing:.2em;transition:opacity .2s}
#spin .hint.off{opacity:0}
#spin .flash{position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,rgba(214,24,30,.8),rgba(110,4,12,.4) 45%,rgba(0,0,0,0) 75%);mix-blend-mode:screen}
`;

const TIER_GLYPH = ['', 'Ⅰ', 'Ⅱ', 'Ⅲ', '7'];
const TIER_FACE = ['', s1, s2, s3, s4];   // crossed bones, a skull, a nailed skull, the seven
const TIER_RAR = ['', 'white', 'blue', 'purple', 'gold'];
const TIER_NAME = ['', 'TIER I', 'TIER II', 'TIER III', 'TIER IV — JACKPOT'];
const FILLER = ['✠', '☩', '♰', '☠'];
const SLOT_ROMAN = ['', 'I', 'II', 'III'];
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
  let result = null, onDone = null, t = 0, waitRelease = true, resultAt = -1, flash = 0, shake = 0;
  let reels = [], wrap, sub, res, hint, flashEl;

  function symHtml(g) {
    const tier = TIER_GLYPH.indexOf(g);
    if (tier > 0) return `<div class="sym t${tier}" style="--s:${RARITY.color[TIER_RAR[tier]]}66"><img src="${TIER_FACE[tier]}" alt=""></div>`;
    return `<div class="sym">${g}</div>`;
  }
  function build() {
    const tier = result.tier, glyph = TIER_GLYPH[tier], c = RARITY.color[TIER_RAR[tier]];
    el.style.setProperty('--c', c);
    el.innerHTML = `<div class="wrap"><h2>RELIQUARY <b>777</b></h2>
      <div class="machine"><img class="fr" src="${frame}" alt=""><div class="reels">${[0, 1, 2].map(() => '<div class="reel"><div class="strip"></div></div>').join('')}<div class="payline"></div></div></div>
      <div class="sub">the dead draw lots for you</div><div class="res"></div></div><div class="hint">✕ / Enter / click — skip</div><div class="flash"></div>`;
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
      cells[dist] = TIER_GLYPH[tier === 4 ? 3 : 4]; cells[dist + 1] = glyph; cells[dist + 2] = FILLER[i % FILLER.length];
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
      const speed = x < 1 ? (r.dist / STOP_T[i]) * 3 * (1 - x) * (1 - x) : 0;   // cells/s (approx derivative)
      r.strip.style.transform = `translateY(calc(var(--ch) * ${(-0.4 - p).toFixed(4)}))`;
      r.strip.style.filter = speed > 6 ? `blur(${Math.min(3, speed / 14).toFixed(2)}px)` : '';
      if (!r.stopped && x >= 1) {
        r.stopped = true; r.node.classList.add('stop'); const M = el.querySelector('.machine'); M.classList.remove('hit'); void M.offsetWidth; M.classList.add('hit');
        flash = Math.max(flash, result.tier === 4 ? 0.35 : 0.12);
        shake = Math.max(shake, result.tier === 4 ? 0.18 : 0.08);
      }
    });
  }
  function showResult() {
    resultAt = t;
    const r = result, tier = r.tier;
    sub.textContent = TIER_NAME[tier]; sub.classList.add('tier');
    let h = tier === 4 ? '<div class="jack">JACKPOT</div>' : '';
    if (r.relic) {
      h += `<div class="l1">RELIC — <span>${esc(r.weaponName)}</span></div><div class="l2">${esc(r.relicDesc)} · L2 / G</div>`;
    } else if (r.equip) {
      h += `<div class="l1">NEW WEAPON — <span>${esc(r.weaponName)}</span></div><div class="l2">SLOT ${SLOT_ROMAN[r.weaponSlot] ?? r.weaponSlot}</div>`;
    } else {
      const cs = r.consolation, k = cs ? RARITY.color[cs.rarity] ?? RARITY.color.white : RARITY.color.white;
      h += `<div class="l1">${r.stored ? 'STORED IN INVENTORY' : 'ALREADY OWNED'} — <span>CONSOLATION</span></div><div class="l2">${esc(r.weaponName)}</div>`;
      if (cs) h += `<div class="cons" style="--k:${k}"><div class="band"></div><div class="rar">${esc(cs.rarity).toUpperCase()}</div><div class="nm">${esc(cs.name)}</div><div class="ds">${esc(cs.desc)}</div></div>`;
    }
    res.innerHTML = h; res.classList.add('on');
    hint.textContent = '✕ / Enter / click — take';
    if (tier === 4) { flash = 1; shake = 0.9; } else flash = Math.max(flash, 0.25);
  }
  function skip() { if (resultAt < 0 && t > 0.4) { t = STOP_T[2]; applyReels(); showResult(); } }
  function finish() { const cb = onDone; api.hide(); cb?.(); }
  el.addEventListener('click', () => {
    if (!result) return;
    if (resultAt < 0) skip();
    else if (t - resultAt > 0.3) finish();
  });

  const api = {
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
      const press = (inp?.confirm || inp?.back) && !waitRelease;
      if (press) { if (resultAt < 0) skip(); else if (t - resultAt > 0.25) { finish(); return; } }
      // jackpot / stop feedback
      flash = Math.max(0, flash - dt * 1.6); shake = Math.max(0, shake - dt * 1.4);
      flashEl.style.opacity = flash.toFixed(3);
      if (shake > 0) {
        const a = shake * shake * 14, ph = t * 60;
        wrap.style.transform = `translate(${(Math.sin(ph) * a).toFixed(2)}px,${(Math.cos(ph * 1.3) * a * 0.7).toFixed(2)}px)`;
      } else wrap.style.transform = '';
    },
  };
  return api;
}
