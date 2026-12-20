// HUD v2: cyber HP/XP bars, slot bar with magazine ramp, skills, run timer + difficulty bar (RoR-style),
// hitmarkers, aggregated damage numbers (one number per enemy per burst), low-HP vignette, debug overlay.
import { crosshairSvg } from './crosshair.js';
import { LABELS } from '../data/balance.js';

const IRON = 'linear-gradient(180deg,#2a2224 0%,#141012 55%,#0b0809 100%)';
const CSS = `
#hud{position:absolute;inset:0;pointer-events:none;display:none;font-family:Georgia,'Times New Roman',serif;color:#e9dccb;text-shadow:0 1px 2px #000}
#hud.on{display:block}
#hud .xh{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);line-height:0}
#hud .hm{position:absolute;left:50%;top:50%;width:34px;height:34px;transform:translate(-50%,-50%) rotate(45deg);opacity:0}
#hud .hm:before,#hud .hm:after{content:'';position:absolute;background:#f3e6d4;left:16px;width:2px;height:9px;top:0;box-shadow:0 25px 0 #f3e6d4}
#hud .hm:after{left:0;top:16px;width:9px;height:2px;box-shadow:25px 0 0 #f3e6d4}
#hud .hm.kill:before,#hud .hm.kill:after{background:#d0142a;box-shadow:0 25px 0 #d0142a}
#hud .hm.kill:after{box-shadow:25px 0 0 #d0142a}
#hud .vig{position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 50%,rgba(110,0,10,.7));opacity:0;transition:opacity .25s}
#hud .hurt{position:absolute;inset:0;box-shadow:inset 0 0 140px rgba(150,0,12,.9);opacity:0}
/* ---- gothic iron frame: dark bevel, thin tarnished-brass rule, notched corners */
#hud .frame{background:${IRON};border:1px solid #5b4430;box-shadow:inset 0 0 0 1px #000,inset 0 1px 0 rgba(255,220,170,.08),0 2px 8px rgba(0,0,0,.8);
  clip-path:polygon(7px 0,calc(100% - 7px) 0,100% 7px,100% calc(100% - 7px),calc(100% - 7px) 100%,7px 100%,0 calc(100% - 7px),0 7px)}
/* ---- top-left vitals: blood-eye medallion (level in the pupil) + blood HP bar + matte grey XP */
#hud .hp{position:absolute;left:22px;top:18px;display:flex;align-items:center}
#hud .hp .lvp{position:relative;width:78px;height:78px;margin-right:-14px;z-index:2;filter:drop-shadow(0 2px 4px #000)}
#hud .hp .lvp svg{position:absolute;inset:0;width:100%;height:100%}
#hud .hp .lv{position:absolute;left:0;right:0;top:27px;text-align:center;font:700 20px/1 Georgia,serif;color:#f4e3cf;text-shadow:0 0 6px #ff1a2a,0 1px 0 #000}
#hud .hp .lvp small{display:none}
#hud .hp .col{width:min(330px,32vw);display:flex;flex-direction:column;gap:4px;padding:9px 14px 9px 22px}
#hud .hp .txt{font-size:10px;letter-spacing:.32em;display:flex;justify-content:space-between;color:#c9a27a;font-variant:small-caps}
#hud .hp .txt b{font-weight:400;color:#b3121f;letter-spacing:.38em}
#hud .hp .txt .v{color:#e9dccb;letter-spacing:.12em}
#hud .bar{height:14px;background:linear-gradient(180deg,#120607,#24090c);border:1px solid #000;box-shadow:0 0 0 1px #5b4430,inset 0 2px 4px #000;position:relative;overflow:hidden}
#hud .bar .f{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(180deg,#e0303a 0%,#a20f1c 38%,#5c040c 100%);box-shadow:inset 0 1px 0 rgba(255,170,160,.45),0 0 10px rgba(200,10,30,.55)}
#hud .bar .f:after{content:'';position:absolute;inset:0;background:radial-gradient(circle at 20% 120%,rgba(0,0,0,.35) 0 3px,transparent 4px) 0 0/23px 14px,radial-gradient(circle at 70% -20%,rgba(255,120,120,.18) 0 2px,transparent 3px) 0 0/17px 14px}
#hud .bar .lag{position:absolute;left:0;top:0;bottom:0;background:rgba(230,170,160,.35)}
#hud .bar .b{position:absolute;left:0;top:0;height:4px;background:#efe4d0;box-shadow:0 0 6px #efe4d0}
#hud .bar .seg{position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 31px,rgba(0,0,0,.6) 31px 33px)}
#hud .xp{height:4px;background:#141112;border:1px solid #000;box-shadow:0 0 0 1px #3a2d22;position:relative}
#hud .xp .f{height:100%;width:0;background:linear-gradient(180deg,#a49c94,#6b655f)}
/* ---- bottom dock: weapon plaques + skill sigils */
#hud .dock{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);display:flex;gap:clamp(10px,1.8vw,26px);align-items:flex-end}
#hud .slots{display:flex;gap:clamp(4px,.7vw,9px);align-items:flex-end}
#hud .sl{min-width:clamp(70px,9.5vw,124px);padding:clamp(4px,.8vh,7px) clamp(8px,1vw,14px) clamp(5px,1vh,8px);text-align:center;opacity:.55}
#hud .sl.on{opacity:1;border-color:#a8854f;box-shadow:inset 0 0 0 1px #000,inset 0 0 18px rgba(160,10,25,.55),inset 0 -3px 0 #8e0e1c,0 0 14px rgba(140,10,25,.45)}
#hud .sl.empty{opacity:.22}
#hud .sl .n{font-size:10px;letter-spacing:.35em;color:#a8854f}
#hud .sl .w{font-size:clamp(10px,1.1vw,13px);letter-spacing:.18em;white-space:nowrap;font-variant:small-caps;color:#eadccb}
#hud .sl .ramp{height:2px;margin-top:5px;background:rgba(255,255,255,.08)}
#hud .sl .ramp i{display:block;height:100%;width:0;background:#c9a24a;box-shadow:0 0 6px #c9a24a}
#hud .skills{display:flex;gap:clamp(5px,.7vw,9px)}
#hud .sk{width:clamp(42px,4.3vw,60px);height:clamp(42px,4.3vw,60px);position:relative;overflow:hidden}
#hud .sk .fill{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(180deg,rgba(120,0,14,.75),rgba(60,0,8,.85))}
#hud .sk .lbl{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#d8c2a4;font-size:clamp(16px,1.9vw,24px)}
#hud .sk .lbl svg{width:58%;height:58%;fill:none;stroke:#cdb08a;stroke-width:6;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 0 3px #000)}
#hud .sk .pips{position:absolute;left:5px;right:5px;top:5px;display:flex;gap:3px;z-index:2}
#hud .sk .pip{flex:1;height:3px;background:#c8142a;box-shadow:0 0 5px #c8142a}
#hud .sk .pip.off{background:rgba(255,255,255,.12);box-shadow:none}
#hud .sk .key{position:absolute;right:5px;bottom:3px;font:9px/1 system-ui,sans-serif;opacity:.55;letter-spacing:.05em;z-index:2}
#hud #sk-inv{border-color:#7a6038}
#hud .sk.ready{border-color:#a8854f}
#hud .sk.ready .lbl svg{stroke:#f0d9b5}
#hud .sk.live{border-color:#d0142a;box-shadow:inset 0 0 0 1px #000,0 0 16px rgba(208,20,42,.7)}
#hud .sk .cdn{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);text-align:center;font:700 13px/1 Georgia,serif;color:#f4e3cf;z-index:2}
/* ---- top-right: run clock + difficulty as a row of blood drops */
#hud .diff{position:absolute;right:24px;top:16px;width:min(300px,30vw);text-align:right}
#hud .diff .time{font:400 32px/1 Georgia,serif;letter-spacing:.14em;color:#efe2cf}
#hud .diff .lab{font-size:12px;letter-spacing:.42em;color:#b3121f;margin:4px 0 6px;font-variant:small-caps}
#hud .diff .track{display:flex;gap:3px;height:8px}
#hud .diff .track i{flex:1;background:#1a1012;border:1px solid #3a2a20}
#hud .diff .track i.on{background:linear-gradient(180deg,#d0202c,#5c040c);border-color:#6b1a18}
#hud .diff .sub{font-size:10px;opacity:.6;letter-spacing:.25em;margin-top:5px;color:#c9a27a;font-variant:small-caps}
/* ---- top-centre kill counter */
#hud .kills{position:absolute;left:50%;top:14px;transform:translateX(-50%);display:flex;align-items:center;gap:8px;padding:5px 18px 5px 12px;font:700 20px/1 Georgia,serif;color:#efe2cf;letter-spacing:.08em}
#hud .kills svg{width:22px;height:22px}
#hud .kills.bump{animation:kbump .18s ease-out}
@keyframes kbump{from{transform:translateX(-50%) scale(1.18)}to{transform:translateX(-50%) scale(1)}}
#hud .dn{position:absolute;font:700 16px Georgia,serif;transform:translate(-50%,-50%);white-space:nowrap;opacity:0;color:#f0e4d2;-webkit-text-stroke:1px rgba(0,0,0,.7)}
#hud .dn.crit{color:#e8b04a;font-size:20px}
#hud .prompt{position:absolute;left:50%;top:62%;transform:translateX(-50%);padding:7px 20px;font-size:13px;letter-spacing:.26em;color:#e8c78a;font-variant:small-caps;opacity:0;transition:opacity .15s}
#hud .prompt.on{opacity:1}
#hud .sande{position:absolute;inset:0;opacity:0;transition:opacity .25s;mix-blend-mode:screen;
  background:radial-gradient(ellipse at center,rgba(20,90,200,.05) 35%,rgba(40,140,255,.42)),repeating-linear-gradient(0deg,rgba(120,200,255,.06) 0 2px,transparent 2px 5px)}
#hud .sande svg{position:absolute;right:3vw;top:16vh;width:16vh;height:16vh;opacity:.32;filter:drop-shadow(0 0 12px #5ad0ff)}
#hud .sande .bar{position:absolute;left:50%;bottom:clamp(70px,15vh,110px);width:22vw;height:3px;transform:translateX(-50%);background:rgba(90,208,255,.2);border:none;box-shadow:none;overflow:visible}
#hud .sande .bar i{display:block;height:100%;background:#5ad0ff;box-shadow:0 0 10px #5ad0ff}
/* ---- boss: name plate + ornate bar with a centre medallion */
#hud .boss{position:absolute;left:50%;top:10.5%;transform:translateX(-50%);text-align:center;opacity:0;transition:opacity .4s;pointer-events:none}
#hud .boss.on{opacity:1}
#hud .boss .bn{font-size:clamp(14px,2.7vh,21px);letter-spacing:.45em;color:#efe2cf;font-variant:small-caps;text-shadow:0 0 14px rgba(200,10,30,.7),0 2px 0 #000}
#hud .boss .bs{font-size:10px;letter-spacing:.38em;color:#a8854f;margin-top:2px}
#hud .boss .bb{position:relative;width:min(44vw,600px);height:13px;margin:7px auto 0;background:linear-gradient(180deg,#120607,#24090c);border:1px solid #000;box-shadow:0 0 0 1px #8a6a3e,0 0 0 3px #120c0a,0 0 0 4px #5b4430,0 3px 10px #000}
#hud .boss .bb i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(180deg,#e0303a,#8e0e1c 45%,#4a030a);transition:width .08s}
#hud .boss .bb u{position:absolute;left:0;top:0;bottom:0;background:#e8c9a8;opacity:.45;transition:width .6s ease-out .25s}
#hud .boss .bb b{position:absolute;left:50%;top:-4px;bottom:-4px;width:9px;margin-left:-4px;background:#8a6a3e;transform:rotate(45deg) scale(.7);box-shadow:0 0 0 1px #000}
#hud .bell{position:absolute;transform:translate(-50%,-50%);font-size:11px;letter-spacing:.2em;color:#e8c78a;text-align:center;text-shadow:0 0 8px #000,0 0 3px #000;opacity:0;pointer-events:none;white-space:nowrap}
#hud .bell .bi{font-size:22px;line-height:1;filter:drop-shadow(0 0 6px #b0302a)}
#hud .toll{position:absolute;left:50%;top:19.5%;transform:translateX(-50%);font-size:clamp(11px,2.1vh,15px);letter-spacing:.38em;color:#e8c78a;font-variant:small-caps;text-shadow:0 0 10px rgba(200,40,40,.7),0 2px 0 #000;opacity:0;transition:opacity .3s}
#hud .lbx{position:absolute;left:0;right:0;height:0;background:#000;transition:height .45s ease;pointer-events:none;z-index:5}#hud .lbx.t{top:0;box-shadow:0 1px 0 #3a0a10}#hud .lbx.b{bottom:0;box-shadow:0 -1px 0 #3a0a10}#hud.cine .lbx{height:11vh}#hud.cine>*:not(.lbx):not(.banner){opacity:0!important;transition:opacity .3s}
#hud .banner{position:absolute;left:50%;top:26%;transform:translateX(-50%);text-align:center;white-space:nowrap;z-index:6;opacity:0;transition:opacity .6s;pointer-events:none}
#hud .banner .b1{font-size:clamp(18px,min(4.8vh,3.2vw),42px);letter-spacing:.28em;color:#efe2cf;font-variant:small-caps;text-shadow:0 0 26px rgba(190,10,30,.9),0 3px 0 #000}
#hud .banner .b2{font-size:clamp(11px,2.2vh,16px);letter-spacing:.48em;color:#a8854f;margin-top:8px}
#hud .elite{position:absolute;left:50%;top:7%;transform:translateX(-50%);font-size:12px;letter-spacing:.3em;opacity:0;transition:opacity .2s;text-align:center}
#hud .elite .eb{width:26vw;height:5px;margin-top:5px;background:rgba(255,255,255,.12)}
#hud .elite .eb i{display:block;height:100%}
#hud .dbg{position:absolute;left:10px;top:110px;font:12px/1.4 monospace;color:#9f9;background:rgba(0,0,0,.6);padding:6px 9px;display:none;white-space:pre}
#hud .dbg.on{display:block}
`;
// blood eye (level medallion): iron ring, almond eye, crimson iris, black pupil holding the level number, a drip
const EYE = `<svg viewBox="0 0 100 100"><defs><radialGradient id="hIris" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ff3a3a"/><stop offset=".55" stop-color="#9a0a16"/><stop offset="1" stop-color="#3a0006"/></radialGradient>
<linearGradient id="hRing" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2e2a"/><stop offset="1" stop-color="#0c0909"/></linearGradient></defs>
<circle cx="50" cy="50" r="46" fill="url(#hRing)" stroke="#6b5034" stroke-width="2"/><circle cx="50" cy="50" r="40" fill="#0d0708" stroke="#000" stroke-width="2"/>
<path d="M12 50 Q50 18 88 50 Q50 82 12 50Z" fill="#2a0408" stroke="#8e0e1c" stroke-width="2.5"/>
<circle cx="50" cy="50" r="21" fill="url(#hIris)"/><circle cx="50" cy="50" r="13.5" fill="#050203"/>
<path d="M44 66 Q50 74 50 86 Q50 74 56 66Z" fill="#8e0e1c"/><circle cx="50" cy="88" r="3.2" fill="#8e0e1c"/></svg>`;
const SKULL = `<svg viewBox="0 0 100 100"><path fill="#cdbfae" d="M50 8C28 8 14 24 14 44c0 12 5 20 12 25v13c0 4 3 7 7 7h6v-9h6v9h10v-9h6v9h6c4 0 7-3 7-7V69c7-5 12-13 12-25C86 24 72 8 50 8zM34 58a9 9 0 1 1 0-18 9 9 0 0 1 0 18zm32 0a9 9 0 1 1 0-18 9 9 0 0 1 0 18z"/><path fill="#8e0e1c" d="M47 62h6l-3 8z"/></svg>`;
// skill sigils (stroked line icons): dash = three chevrons, wave = crescent blade, sande = hourglass, bag = satchel
const ICON = {
  dash: '<svg viewBox="0 0 100 100"><path d="M18 25l22 25-22 25M42 25l22 25-22 25M66 25l18 25-18 25"/></svg>',
  wave: '<svg viewBox="0 0 100 100"><path d="M20 78C40 70 70 48 78 18 82 50 62 80 20 78z"/><path d="M30 70l-10 10"/></svg>',
  sande: '<svg viewBox="0 0 100 100"><path d="M28 14h44M28 86h44M32 14c0 24 36 26 36 36S32 62 32 86M68 14c0 24-36 26-36 36s36 12 36 36"/></svg>',
  inv: '<svg viewBox="0 0 100 100"><path d="M22 40h56l-6 44H28z"/><path d="M36 40c0-14 28-14 28 0M42 56h16"/></svg>',
};
const fmtNum = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'k' : Math.round(n).toString());

export function makeHud(root) {
  const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
  const el = document.createElement('div'); el.id = 'hud';
  el.innerHTML = `<div class="vig"></div><div class="hurt"></div><div class="xh"></div><div class="hm"></div>
  <div class="kills frame">${SKULL}<span class="kn">0</span></div>
  <div class="diff"><div class="time">00:00</div><div class="lab">DUSK</div><div class="track">${LABELS.map(() => '<i></i>').join('')}</div><div class="sub"></div></div>
  <div class="hp"><div class="lvp">${EYE}<span class="lv">1</span></div><div class="col frame"><div class="txt"><b>VITALITY</b><span class="v">100 / 100</span></div><div class="bar"><div class="lag"></div><div class="f"></div><div class="b"></div><div class="seg"></div></div><div class="xp"><div class="f"></div></div></div></div>
  <div class="dock"><div class="slots">${[1, 2, 3].map((i) => `<div class="sl frame" data-s="${i}"><div class="n">${['I', 'II', 'III'][i - 1]}</div><div class="w">—</div><div class="ramp"><i></i></div></div>`).join('')}</div>
  <div class="skills">${['dash', 'wave', 'sande', 'relic', 'inv'].map((k) => `<div class="sk frame" id="sk-${k}"><div class="fill"></div>${k === 'dash' ? '<div class="pips"></div>' : ''}<div class="lbl">${ICON[k] ?? '✦'}</div><div class="cdn"></div><div class="key"></div></div>`).join('')}</div></div>
  <div class="lbx t"></div><div class="lbx b"></div><div class="boss"><div class="bn"></div><div class="bs"></div><div class="bb"><u></u><i></i><b></b></div></div><div class="bell"><div class="bi">🔔</div><div class="bd"></div></div><div class="toll"></div><div class="banner"><div class="b1"></div><div class="b2"></div></div><div class="prompt frame"></div><div class="elite"><span class="en"></span><div class="eb"><i></i></div></div>
  <div class="sande"><svg viewBox="0 0 100 100"><path fill="#9fe0ff" d="M50 8C28 8 14 24 14 44c0 12 5 20 12 25v13c0 4 3 7 7 7h6v-9h6v9h10v-9h6v9h6c4 0 7-3 7-7V69c7-5 12-13 12-25C86 24 72 8 50 8zM34 58a9 9 0 1 1 0-18 9 9 0 0 1 0 18zm32 0a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM50 72l-5-9h10z"/></svg><div class="bar"><i></i></div></div>
  <div class="dbg"></div>`;
  root.appendChild(el);
  const $ = (q) => el.querySelector(q);
  const dash = $('#sk-dash'), dfill = dash.querySelector('.fill'), pips = dash.querySelector('.pips'), dbg = $('.dbg');
  const hpF = $('.hp .f'), hpLag = $('.hp .lag'), hpB = $('.hp .b'), hpV = $('.hp .v'), lvEl = $('.hp .lv'), xpF = $('.xp .f');
  const slotEls = [...el.querySelectorAll('.sl')], timeEl = $('.diff .time'), labEl = $('.diff .lab'), track = [...el.querySelectorAll('.diff .track i')], subEl = $('.diff .sub');
  const skEl = { wave: $('#sk-wave'), sande: $('#sk-sande'), relic: $('#sk-relic') }, promptEl = $('.prompt'), sandeEl = $('.sande'), sandeBar = $('.sande .bar i');
  const bossEl = $('.boss'), bossName = $('.boss .bn'), bossSub = $('.boss .bs'), bossBar = $('.boss .bb i'), bossLag = $('.boss .bb u');
  const bellEl = $('.bell'), bellD = $('.bell .bd'), tollEl = $('.toll'), banEl = $('.banner'), ban1 = $('.banner .b1'), ban2 = $('.banner .b2');
  let banT = 0, lastBoss = '', cineT = 0;
  const eliteEl = $('.elite');
  let lastPrompt = '', lastKeys = '', lastRelic = '';
  const hm = $('.hm'), vig = $('.vig'), hurtEl = $('.hurt'), killsEl = $('.kills'), killsN = $('.kills .kn'); let lastKills = -1;
  // damage numbers: pooled divs, one per enemy burst
  const DN = 32, dns = Array.from({ length: DN }, () => { const d = document.createElement('div'); d.className = 'dn'; el.appendChild(d); return { el: d, m: null, sum: 0, t: 0, x: 0, y: 0, z: 0, crit: false, txt: '' }; });
  const byMob = new Map();
  let lastPips = '', lastSlots = '', hmT = 0, hurtT = 0, lagHp = 1, lastLabel = -1;
  return {
    showDamage: true,
    show(v) { el.classList.toggle('on', v); },
    setCrosshair(style, color, size) { $('.xh').innerHTML = crosshairSvg(style, color, size); },
    toggleDebug() { dbg.classList.toggle('on'); },
    cinema(secs = 2.8) { cineT = secs; el.classList.add('cine'); },
    banner(a, b = '', secs = 3) { ban1.textContent = a; ban2.textContent = b; banEl.style.opacity = 1; banT = secs; },
    hitmarker(kill) { hmT = kill ? 0.22 : 0.12; hm.classList.toggle('kill', kill); },
    hurt(amount, maxHp) { hurtT = Math.min(1, 0.35 + amount / maxHp * 3); },
    damage(m, dmg, crit) {
      if (!this.showDamage) return;
      let d = byMob.get(m);
      if (!d || d.t > 0.6) {
        d = dns.reduce((a, b) => (b.t > a.t ? b : a)); // reuse the oldest
        if (d.m) byMob.delete(d.m);
        d.m = m; d.sum = 0; d.crit = false; byMob.set(m, d);
      }
      d.sum += dmg; d.t = 0; d.crit ||= crit; d.x = m.x; d.y = m.y + m.height + 0.3; d.z = m.z;
    },
    reset() { for (const d of dns) { d.m = null; d.t = 9; d.el.style.opacity = 0; } byMob.clear(); lagHp = 1; banT = 0; banEl.style.opacity = 0; cineT = 0; el.classList.remove('cine'); },
    update(dt, g) {   // g = { run, player, combat, weapons, maxHp, xpNeed, label, labelIdx, project(x,y,z)->{x,y,vis}, debugText }
      const { run, player } = g;
      // dash
      const d = player.dash, key = `${d.charges}/${d.max}`;
      if (key !== lastPips) { pips.innerHTML = Array.from({ length: d.max }, (_, i) => `<div class="pip ${i < d.charges ? '' : 'off'}"></div>`).join(''); lastPips = key; }
      dfill.style.height = d.charges < d.max ? `${100 * Math.max(0, d.cd) / g.dashCd}%` : '0%';
      // wave / sandevistan
      if (g.skills) {
        const rl = g.skills.relic; skEl.relic.style.display = rl ? '' : 'none';
        if (rl && rl.name !== lastRelic) { skEl.relic.querySelector('.lbl').textContent = rl.icon; skEl.relic.title = rl.name; lastRelic = rl.name; }
        for (const k of ['wave', 'sande', 'relic']) {
          const sk = g.skills[k], e = skEl[k]; if (!sk) continue;
          e.querySelector('.fill').style.height = `${Math.min(1, sk.k) * 100}%`;
          e.querySelector('.cdn').textContent = sk.cd > 0.05 ? sk.cd.toFixed(sk.cd < 3 ? 1 : 0) : '';
          e.classList.toggle('ready', sk.cd <= 0 && !sk.live); e.classList.toggle('live', !!sk.live);
        }
        const keys = g.pad ? 'L1×2|R1|L1+R1|L2|D↑' : 'SHIFT|E|Q|G|TAB';
        if (keys !== lastKeys) { const ks = keys.split('|'); ['dash', 'wave', 'sande', 'relic', 'inv'].forEach((k, i) => { $('#sk-' + k + ' .key').textContent = ks[i]; }); lastKeys = keys; }
        sandeEl.style.opacity = g.skills.sande.live ? 1 : 0;
        if (g.skills.sande.live) sandeBar.style.width = `${g.skills.sande.left * 100}%`;
      }
      const pr = g.prompt ?? '';
      if (pr !== lastPrompt) { promptEl.textContent = pr; promptEl.classList.toggle('on', !!pr); lastPrompt = pr; }
      // nearest elite / boss bar under the timer area
      // boss bar (replaces the elite bar while a boss lives)
      if (g.boss) {
        if (g.boss.name !== lastBoss) { bossName.textContent = g.boss.name.toUpperCase(); lastBoss = g.boss.name; }
        bossSub.textContent = g.boss.sub; bossEl.classList.add('on');
        const w = `${Math.max(0, g.boss.k) * 100}%`; bossBar.style.width = w; bossLag.style.width = w;
      } else { bossEl.classList.remove('on'); lastBoss = ''; }
      // Bell marker: on screen → over the Bell; off screen → clamped to the edge
      if (g.bell) {
        const p = g.project(g.bell.x, g.bell.y + 7.6, g.bell.z);
        let x = p.x, y = p.y;
        if (!p.vis) { const cx = innerWidth / 2, cy = innerHeight / 2; let dx = p.behind ? cx - x : x - cx, dy = p.behind ? cy - y : y - cy; const k = Math.min((cx - 40) / Math.abs(dx || 1), (cy - 50) / Math.abs(dy || 1)); x = cx + dx * k; y = cy + dy * k; }
        bellEl.style.left = `${x}px`; bellEl.style.top = `${y}px`; bellEl.style.opacity = 1; bellD.textContent = `${Math.round(g.bell.dist)} M`;
      } else bellEl.style.opacity = 0;
      tollEl.textContent = g.toll ?? ''; tollEl.style.opacity = g.toll ? 1 : 0;
      if (cineT > 0) { cineT -= dt; if (cineT <= 0) el.classList.remove('cine'); }
      if (banT > 0) { banT -= dt; if (banT <= 0) banEl.style.opacity = 0; }
      if (g.boss) eliteEl.style.opacity = 0;
      else eliteEl.style.opacity = 0; // HP bars: bosses only (user request v0.11)
      // hp / barrier
      const hpk = Math.max(0, run.hp / g.maxHp); lagHp = Math.max(hpk, lagHp - dt * 0.6);
      hpF.style.width = `${hpk * 100}%`; hpLag.style.width = `${lagHp * 100}%`; hpB.style.width = `${Math.min(1, run.barrier / g.maxHp) * 100}%`;
      hpV.textContent = `${Math.ceil(Math.max(0, run.hp))} / ${Math.round(g.maxHp)}${run.barrier > 1 ? `  +${Math.round(run.barrier)}` : ''}`;
      lvEl.textContent = `${run.level}`; xpF.style.width = `${Math.min(1, run.xp / g.xpNeed) * 100}%`;
      vig.style.opacity = hpk < 0.3 ? (0.3 - hpk) / 0.3 * (0.75 + 0.25 * Math.sin(performance.now() / 180)) : 0;
      hurtT = Math.max(0, hurtT - dt * 2.5); hurtEl.style.opacity = hurtT;
      // slots
      const sk = `${run.slot}|${run.loadout[1]}|${run.loadout[2]}|${run.loadout[3]}`;
      if (sk !== lastSlots) {
        slotEls.forEach((s, i) => { const id = run.loadout[i + 1]; s.classList.toggle('on', run.slot === i + 1); s.classList.toggle('empty', !id); s.querySelector('.w').textContent = id ? g.weapons[id].name.toUpperCase() : '—'; });
        lastSlots = sk;
      }
      const act = slotEls[run.slot - 1].querySelector('.ramp i'); slotEls.forEach((s) => { if (s !== slotEls[run.slot - 1]) s.querySelector('.ramp i').style.width = '0'; });
      act.style.width = `${Math.min(1, g.rampK) * 100}%`;
      // timer + difficulty
      const t = Math.floor(run.t); timeEl.textContent = `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
      if (g.labelIdx !== lastLabel) { labEl.textContent = g.label.toUpperCase(); track.forEach((x, i) => x.classList.toggle('on', i <= g.labelIdx)); lastLabel = g.labelIdx; }
      subEl.textContent = `MONSTER LV ${Math.floor(run.mobLevel)} · STAGE ${run.stage}`;
      if (run.kills !== lastKills) { killsN.textContent = run.kills; if (run.kills > lastKills && lastKills >= 0 && performance.now() - (this._kb ?? 0) > 160) { this._kb = performance.now(); killsEl.classList.remove('bump'); void killsEl.offsetWidth; killsEl.classList.add('bump'); } lastKills = run.kills; }
      // hitmarker
      hmT = Math.max(0, hmT - dt); hm.style.opacity = hmT > 0 ? 1 : 0;
      // damage numbers
      for (const n of dns) {
        if (!n.m) continue;
        n.t += dt;
        if (n.t > 0.9) { n.el.style.opacity = 0; byMob.delete(n.m); n.m = null; continue; }
        if (n.m.active && n.m.state !== 'dead') { n.x = n.m.x; n.z = n.m.z; }
        const p = g.project(n.x, n.y + n.t * 0.6, n.z);
        if (!p.vis) { n.el.style.opacity = 0; continue; }
        const txt = fmtNum(n.sum); if (txt !== n.txt) { n.el.textContent = txt; n.txt = txt; }
        n.el.classList.toggle('crit', n.crit);
        n.el.style.left = p.x + 'px'; n.el.style.top = p.y + 'px'; n.el.style.opacity = (n.t < 0.5 ? 0.85 : 0.85 * (1 - (n.t - 0.5) / 0.4)).toFixed(2);
      }
      if (dbg.classList.contains('on')) dbg.textContent = g.debugText();
    },
  };
}
