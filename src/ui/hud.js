// HUD v2: cyber HP/XP bars, slot bar with magazine ramp, skills, run timer + difficulty bar (RoR-style),
// hitmarkers, aggregated damage numbers (one number per enemy per burst), low-HP vignette, debug overlay.
import { crosshairSvg } from './crosshair.js';
import { LABELS } from '../data/balance.js';

const CSS = `
#hud{position:absolute;inset:0;pointer-events:none;display:none;font-family:'Trebuchet MS',system-ui,sans-serif;color:#eee;text-shadow:0 1px 2px #000}
#hud.on{display:block}
#hud .xh{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);line-height:0}
#hud .hm{position:absolute;left:50%;top:50%;width:34px;height:34px;transform:translate(-50%,-50%) rotate(45deg);opacity:0}
#hud .hm:before,#hud .hm:after{content:'';position:absolute;background:#fff;left:16px;width:2px;height:9px;top:0;box-shadow:0 25px 0 #fff}
#hud .hm:after{left:0;top:16px;width:9px;height:2px;box-shadow:25px 0 0 #fff}
#hud .hm.kill:before,#hud .hm.kill:after{background:#ff3046;box-shadow:0 25px 0 #ff3046}
#hud .hm.kill:after{box-shadow:25px 0 0 #ff3046}
#hud .vig{position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 55%,rgba(170,0,20,.55));opacity:0;transition:opacity .25s}
#hud .hurt{position:absolute;inset:0;box-shadow:inset 0 0 120px rgba(255,20,40,.8);opacity:0}
/* top-left vitals, Cyberpunk-style: slanted level plate + segmented HP + thin turquoise XP of the same width */
#hud .hp{position:absolute;left:28px;top:24px;display:flex;align-items:stretch;gap:10px}
#hud .hp .lvp{width:46px;min-height:44px;clip-path:polygon(0 0,100% 0,100% 72%,78% 100%,0 100%);background:linear-gradient(160deg,rgba(46,230,214,.22),rgba(10,8,14,.75));border-left:3px solid #2ee6d6;display:flex;flex-direction:column;align-items:center;justify-content:center}
#hud .hp .lvp small{font-size:9px;letter-spacing:.25em;color:#2ee6d6;opacity:.85}
#hud .hp .lv{font-size:22px;font-weight:700;line-height:1;color:#eafffd;text-shadow:0 0 8px rgba(46,230,214,.7)}
#hud .hp .col{width:min(330px,32vw);display:flex;flex-direction:column;justify-content:center;gap:5px}
#hud .hp .txt{font-size:11px;letter-spacing:.18em;display:flex;justify-content:space-between;color:#ffb3ba}
#hud .hp .txt b{font-weight:400;color:#ff5a6a}
#hud .bar{height:13px;background:rgba(40,4,10,.55);border:1px solid rgba(255,70,90,.55);position:relative;overflow:hidden;clip-path:polygon(0 0,100% 0,calc(100% - 9px) 100%,0 100%)}
#hud .bar .f{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#b0102a,#ff3b52);box-shadow:0 0 12px #ff2a44}
#hud .bar .lag{position:absolute;left:0;top:0;bottom:0;background:rgba(255,220,220,.45)}
#hud .bar .b{position:absolute;left:0;top:0;height:4px;background:#f0f0ff;box-shadow:0 0 8px #fff}
#hud .bar .seg{position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 14px,rgba(0,0,0,.55) 14px 16px)}
#hud .xp{height:4px;background:rgba(46,230,214,.12);border:1px solid rgba(46,230,214,.35);position:relative;width:calc(100% - 9px)}
#hud .xp .f{height:100%;width:0;background:linear-gradient(90deg,#14a8a0,#2ee6d6);box-shadow:0 0 8px #2ee6d6}
#hud .dock{position:absolute;left:50%;bottom:22px;transform:translateX(-50%);display:flex;gap:clamp(10px,1.8vw,26px);align-items:flex-end}
#hud .slots{display:flex;gap:clamp(4px,.8vw,10px);align-items:flex-end}
#hud .sl{min-width:clamp(64px,9.5vw,118px);padding:clamp(3px,.8vh,6px) clamp(6px,1vw,12px) clamp(4px,1vh,8px);background:rgba(10,8,14,.6);border:1px solid rgba(255,255,255,.15);transform:skewX(-14deg);opacity:.55}
#hud .sl.on{opacity:1;border-color:#e23a44;box-shadow:inset 0 -3px 0 #e23a44,0 0 14px rgba(226,58,68,.35)}
#hud .sl.empty{opacity:.25}
#hud .sl .n{font-size:10px;letter-spacing:.3em;color:#e8b75a;transform:skewX(14deg)}
#hud .sl .w{font-size:clamp(10px,1.15vw,14px);letter-spacing:.14em;transform:skewX(14deg);white-space:nowrap}
#hud .sl .ramp{height:3px;margin-top:5px;background:rgba(255,255,255,.12)}
#hud .sl .ramp i{display:block;height:100%;width:0;background:#ffb02e;box-shadow:0 0 6px #ffb02e}
#hud .skills{display:flex;gap:clamp(5px,.8vw,10px)}
#hud .sk{width:clamp(40px,4.2vw,58px);height:clamp(40px,4.2vw,58px);border:1px solid rgba(255,255,255,.25);background:rgba(10,8,14,.55);position:relative;transform:skewX(-8deg);overflow:hidden}
#hud .sk .fill{position:absolute;left:0;right:0;bottom:0;background:rgba(226,58,68,.35)}
#hud .sk .lbl{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#eee;font-size:clamp(9px,.85vw,11px);letter-spacing:.1em;transform:skewX(8deg)}
#hud .sk .pips{position:absolute;left:4px;right:4px;top:4px;display:flex;gap:3px}
#hud .sk .pip{flex:1;height:4px;background:#e23a44;box-shadow:0 0 6px #e23a44}
#hud .sk .pip.off{background:rgba(255,255,255,.15);box-shadow:none}
#hud .diff{position:absolute;right:28px;top:22px;width:min(300px,30vw);text-align:right}
#hud .diff .time{font-size:30px;font-weight:200;letter-spacing:.12em}
#hud .diff .lab{font-size:12px;letter-spacing:.25em;color:#ff5a5a;margin:2px 0 5px}
#hud .diff .track{display:flex;gap:2px;height:7px}
#hud .diff .track i{flex:1;background:rgba(255,255,255,.1)}
#hud .diff .track i.on{background:linear-gradient(90deg,#ffb02e,#ff2a3a)}
#hud .diff .sub{font-size:10px;opacity:.55;letter-spacing:.15em;margin-top:4px}
#hud .kills{position:absolute;left:32px;top:80px;font-size:12px;letter-spacing:.2em;opacity:.75}
#hud .dn{position:absolute;font-weight:700;font-size:16px;transform:translate(-50%,-50%);white-space:nowrap;opacity:0;color:#fff;-webkit-text-stroke:1px rgba(0,0,0,.6)}
#hud .dn.crit{color:#ffb02e;font-size:19px}
#hud .sk .key{position:absolute;right:4px;bottom:3px;font-size:9px;opacity:.6;letter-spacing:.05em;transform:skewX(8deg)}
#hud #sk-inv{border-color:rgba(232,183,90,.5)}
#hud #sk-inv .lbl{color:#e8b75a}
#hud .sk.ready{border-color:rgba(255,255,255,.55)}
#hud .sk.live{border-color:#5ad0ff;box-shadow:0 0 16px rgba(90,208,255,.6)}
#hud .sk .cdn{position:absolute;left:0;right:0;top:56%;text-align:center;font-size:10px;opacity:.8;transform:skewX(8deg)}
#hud .prompt{position:absolute;left:50%;top:62%;transform:translateX(-50%);padding:7px 18px;font-size:13px;letter-spacing:.22em;color:#ffd77a;
  background:rgba(10,8,14,.7);border:1px solid rgba(255,190,80,.6);clip-path:polygon(6% 0,100% 0,94% 100%,0 100%);opacity:0;transition:opacity .15s}
#hud .prompt.on{opacity:1}
#hud .sande{position:absolute;inset:0;opacity:0;transition:opacity .25s;mix-blend-mode:screen;
  background:radial-gradient(ellipse at center,rgba(20,90,200,.05) 35%,rgba(40,140,255,.42)),repeating-linear-gradient(0deg,rgba(120,200,255,.06) 0 2px,transparent 2px 5px)}
#hud .sande svg{position:absolute;right:3vw;top:16vh;width:16vh;height:16vh;opacity:.32;filter:drop-shadow(0 0 12px #5ad0ff)}
#hud .sande .bar{position:absolute;left:50%;bottom:clamp(70px,15vh,110px);width:22vw;height:3px;transform:translateX(-50%);background:rgba(90,208,255,.2);border:none;clip-path:none;overflow:visible}
#hud .sande .bar i{display:block;height:100%;background:#5ad0ff;box-shadow:0 0 10px #5ad0ff}
#hud .boss{position:absolute;left:50%;top:4.5%;transform:translateX(-50%);text-align:center;opacity:0;transition:opacity .4s;pointer-events:none}
#hud .boss.on{opacity:1}
#hud .boss .bn{font-size:clamp(13px,2.6vh,20px);letter-spacing:.42em;color:#f2e6d0;text-shadow:0 0 12px rgba(255,60,70,.6),0 2px 0 #000}
#hud .boss .bs{font-size:10px;letter-spacing:.35em;color:#c9a46a;margin-top:2px}
#hud .boss .bb{position:relative;width:min(42vw,580px);height:11px;margin:6px auto 0;background:rgba(10,6,10,.75);border:1px solid rgba(230,190,120,.55);clip-path:polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%)}
#hud .boss .bb i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#7a0d1a,#e2283c);transition:width .08s}
#hud .boss .bb u{position:absolute;left:0;top:0;bottom:0;background:#ffd0a0;opacity:.55;transition:width .6s ease-out .25s}
#hud .boss .bb b{position:absolute;left:50%;top:-2px;bottom:-2px;width:2px;background:#ffd77a;opacity:.7}
#hud .bell{position:absolute;transform:translate(-50%,-50%);font-size:11px;letter-spacing:.2em;color:#ffd77a;text-align:center;text-shadow:0 0 8px #000,0 0 3px #000;opacity:0;pointer-events:none;white-space:nowrap}
#hud .bell .bi{font-size:22px;line-height:1;filter:drop-shadow(0 0 6px #ffb040)}
#hud .toll{position:absolute;left:50%;top:15%;transform:translateX(-50%);font-size:clamp(11px,2.1vh,15px);letter-spacing:.35em;color:#ffd77a;text-shadow:0 0 10px rgba(255,170,60,.7),0 2px 0 #000;opacity:0;transition:opacity .3s}
#hud .banner{position:absolute;left:50%;top:20%;transform:translateX(-50%);text-align:center;opacity:0;transition:opacity .6s;pointer-events:none}
#hud .banner .b1{font-size:clamp(18px,4.6vh,40px);letter-spacing:.32em;color:#f2e6d0;text-shadow:0 0 24px rgba(255,40,60,.8),0 3px 0 #000}
#hud .banner .b2{font-size:clamp(11px,2.2vh,16px);letter-spacing:.45em;color:#c9a46a;margin-top:8px}
#hud .elite{position:absolute;left:50%;top:7%;transform:translateX(-50%);font-size:12px;letter-spacing:.3em;opacity:0;transition:opacity .2s;text-align:center}
#hud .elite .eb{width:26vw;height:5px;margin-top:5px;background:rgba(255,255,255,.12)}
#hud .elite .eb i{display:block;height:100%}
#hud .dbg{position:absolute;left:10px;top:104px;font:12px/1.4 monospace;color:#9f9;background:rgba(0,0,0,.6);padding:6px 9px;display:none;white-space:pre}
#hud .dbg.on{display:block}
`;
const fmtNum = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'k' : Math.round(n).toString());

export function makeHud(root) {
  const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
  const el = document.createElement('div'); el.id = 'hud';
  el.innerHTML = `<div class="vig"></div><div class="hurt"></div><div class="xh"></div><div class="hm"></div>
  <div class="kills"></div>
  <div class="diff"><div class="time">00:00</div><div class="lab">DUSK</div><div class="track">${LABELS.map(() => '<i></i>').join('')}</div><div class="sub"></div></div>
  <div class="hp"><div class="lvp"><span class="lv">1</span><small>LV</small></div><div class="col"><div class="txt"><b>VITALITY</b><span class="v">100 / 100</span></div><div class="bar"><div class="lag"></div><div class="f"></div><div class="b"></div><div class="seg"></div></div><div class="xp"><div class="f"></div></div></div></div>
  <div class="dock"><div class="slots">${[1, 2, 3].map((i) => `<div class="sl" data-s="${i}"><div class="n">${['I', 'II', 'III'][i - 1]}</div><div class="w">—</div><div class="ramp"><i></i></div></div>`).join('')}</div>
  <div class="skills">${['dash', 'wave', 'sande', 'relic', 'inv'].map((k) => `<div class="sk" id="sk-${k}"><div class="fill"></div>${k === 'dash' ? '<div class="pips"></div>' : ''}<div class="lbl">${{ dash: 'DASH', wave: 'WAVE', sande: 'SANDE', relic: 'RELIC', inv: 'BAG' }[k]}</div><div class="cdn"></div><div class="key"></div></div>`).join('')}</div></div>
  <div class="boss"><div class="bn"></div><div class="bs"></div><div class="bb"><u></u><i></i><b></b></div></div><div class="bell"><div class="bi">🔔</div><div class="bd"></div></div><div class="toll"></div><div class="banner"><div class="b1"></div><div class="b2"></div></div><div class="prompt"></div><div class="elite"><span class="en"></span><div class="eb"><i></i></div></div>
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
  let banT = 0, lastBoss = '';
  const eliteEl = $('.elite'), eliteName = $('.elite .en'), eliteBar = $('.elite .eb i');
  let lastPrompt = '', lastKeys = '', lastRelic = '';
  const hm = $('.hm'), vig = $('.vig'), hurtEl = $('.hurt'), killsEl = $('.kills');
  // damage numbers: pooled divs, one per enemy burst
  const DN = 32, dns = Array.from({ length: DN }, () => { const d = document.createElement('div'); d.className = 'dn'; el.appendChild(d); return { el: d, m: null, sum: 0, t: 0, x: 0, y: 0, z: 0, crit: false, txt: '' }; });
  const byMob = new Map();
  let lastPips = '', lastSlots = '', hmT = 0, hurtT = 0, lagHp = 1, lastLabel = -1;
  return {
    showDamage: true,
    show(v) { el.classList.toggle('on', v); },
    setCrosshair(style, color, size) { $('.xh').innerHTML = crosshairSvg(style, color, size); },
    toggleDebug() { dbg.classList.toggle('on'); },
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
    reset() { for (const d of dns) { d.m = null; d.t = 9; d.el.style.opacity = 0; } byMob.clear(); lagHp = 1; banT = 0; banEl.style.opacity = 0; },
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
      if (banT > 0) { banT -= dt; if (banT <= 0) banEl.style.opacity = 0; }
      if (g.boss) eliteEl.style.opacity = 0;
      else if (g.elite) { eliteEl.style.opacity = 1; eliteName.textContent = g.elite.name; eliteName.style.color = g.elite.color; eliteBar.style.background = g.elite.color; eliteBar.style.width = `${Math.max(0, g.elite.k) * 100}%`; }
      else eliteEl.style.opacity = 0;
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
      killsEl.textContent = `☠ ${run.kills}`;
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
