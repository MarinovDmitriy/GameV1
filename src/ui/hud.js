// HUD v3 "reliquary": runic level sigil + blood vial, kill tally, clock + candles, weapon plaques, skill seals, ornate boss bar,
// hitmarkers, aggregated damage numbers (one number per enemy per burst), low-HP vignette, debug overlay.
import { crosshairSvg } from './crosshair.js';
import { LABELS } from '../data/balance.js';
import { mobHpMul, mobDmgMul } from '../progression/difficulty.js';
import { SERIF, BOOK, loadFonts } from './fonts.js';
import { DEFS, SIGIL, SKULL, FLOURISH, CANDLE, SKILL, weaponSvg } from './hudArt.js';

const CSS = `
#hud{position:absolute;inset:0;pointer-events:none;display:none;font-family:${BOOK};color:#eadfce;text-shadow:0 1px 2px #000;--gold:#c79a4e;--blood:#b01020}
#hud.on{display:block}
#hud .xh{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);line-height:0}
#hud .hm{position:absolute;left:50%;top:50%;width:34px;height:34px;transform:translate(-50%,-50%) rotate(45deg);opacity:0}
#hud .hm:before,#hud .hm:after{content:'';position:absolute;background:#f3e6d4;left:16px;width:2px;height:9px;top:0;box-shadow:0 25px 0 #f3e6d4}
#hud .hm:after{left:0;top:16px;width:9px;height:2px;box-shadow:25px 0 0 #f3e6d4}
#hud .hm.kill:before,#hud .hm.kill:after{background:#d0142a;box-shadow:0 25px 0 #d0142a}
#hud .hm.kill:after{box-shadow:25px 0 0 #d0142a}
#hud .vig{position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 45%,rgba(90,0,8,.55) 75%,rgba(30,0,3,.9));opacity:0;transition:opacity .25s}
#hud .hurt{position:absolute;inset:0;box-shadow:inset 0 0 160px rgba(150,0,12,.85);opacity:0}
/* ================= vitals: sigil + reliquary vial ================= */
#hud .vit{position:absolute;left:18px;top:14px;display:flex;align-items:center}
#hud .sigw{position:relative;width:104px;height:104px;z-index:2;filter:drop-shadow(0 3px 6px #000)}
#hud .sig{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
#hud .sig .runes{transform-origin:60px 60px;animation:hspin 90s linear infinite;font-family:${SERIF}}
#hud .sig .core{animation:hbeat var(--beat,1.1s) ease-in-out infinite;transform-origin:60px 60px}
#hud .sig .xparc{transition:stroke-dashoffset .35s ease-out}
@keyframes hspin{to{transform:rotate(360deg)}}
@keyframes hbeat{0%,100%{filter:brightness(.85)}12%{filter:brightness(1.6)}24%{filter:brightness(.95)}36%{filter:brightness(1.35)}}
#hud .lv{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:${SERIF};line-height:1}
#hud .lv b{font-size:30px;font-weight:900;color:#f6dc9a;text-shadow:0 0 10px rgba(255,40,40,.7),0 2px 0 #000,0 0 2px #000}
#hud .lv small{font-size:7px;letter-spacing:.35em;color:#b8955a;margin-top:2px;margin-left:.35em}
#hud .sigw.up{animation:hlvup .9s ease-out}
@keyframes hlvup{0%{transform:scale(1.25);filter:drop-shadow(0 0 24px #ffd27a)}100%{transform:scale(1)}}
#hud .vial{position:relative;margin-left:-16px;padding:8px 18px 8px 26px;width:min(360px,30vw)}
#hud .vial .cap{position:absolute;inset:0;background:linear-gradient(180deg,rgba(24,18,20,.92),rgba(8,6,7,.92));clip-path:polygon(0 0,calc(100% - 22px) 0,100% 50%,calc(100% - 22px) 100%,0 100%);border-left:0}
#hud .vial .cap:before{content:'';position:absolute;inset:2px;clip-path:polygon(0 0,calc(100% - 21px) 0,calc(100% - 1px) 50%,calc(100% - 21px) 100%,0 100%);box-shadow:inset 0 0 0 1px rgba(199,154,78,.55)}
#hud .vial .row{position:relative;display:flex;justify-content:space-between;align-items:baseline;margin-bottom:4px;padding-right:14px}
#hud .vial .row b{font:600 10px/1 ${SERIF};letter-spacing:.42em;color:#b01020;text-shadow:0 0 8px rgba(200,10,30,.5)}
#hud .vial .row span{font:600 13px/1 ${SERIF};letter-spacing:.08em;color:#efe2cf}
#hud .vial .row span i{font-style:normal;color:#b8955a;font-size:10px}
#hud .tube{position:relative;height:18px;margin-right:10px;border-radius:9px;background:linear-gradient(180deg,#0b0405,#1d0709 60%,#0b0405);box-shadow:inset 0 2px 5px #000,0 0 0 1px #000,0 0 0 2px #6e4a1e,0 0 0 3px #000;overflow:hidden}
#hud .tube .lag{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(180deg,#f3d6c8,#a88070);opacity:.55;border-radius:9px}
#hud .tube .f{position:absolute;left:0;top:0;bottom:0;border-radius:9px 0 0 9px;background:linear-gradient(180deg,#ff5a60 0%,#c01424 30%,#7a0612 70%,#3a0207 100%);animation:hbeat var(--beat,1.1s) ease-in-out infinite;overflow:hidden}
#hud .tube .f .wv{position:absolute;right:-9px;top:0;bottom:0;width:14px;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='12'%3E%3Cpath d='M0 0h5c5 0 5 6 0 6s-5 6 0 6H0z' fill='%23c01424'/%3E%3C/svg%3E") 0 0/14px 12px repeat-y;animation:hwave 1.1s linear infinite;filter:brightness(1.1)}
#hud .tube .f{overflow:visible}
#hud .tube .f .sh{border-radius:9px 0 0 9px;overflow:hidden}
@keyframes hwave{to{background-position:0 12px}}
#hud .tube .f .sh{position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,rgba(255,200,190,.28) 45%,transparent 60%) 0 0/220% 100%;animation:hsheen 3.4s linear infinite}
@keyframes hsheen{from{background-position:140% 0}to{background-position:-80% 0}}
#hud .tube .f i{position:absolute;bottom:-4px;width:3px;height:3px;border-radius:50%;background:rgba(255,170,170,.55);animation:hbub 2.6s linear infinite}
@keyframes hbub{0%{transform:translateY(0);opacity:0}20%{opacity:.8}100%{transform:translateY(-22px);opacity:0}}
#hud .tube .gl{position:absolute;left:6px;right:6px;top:2px;height:5px;border-radius:5px;background:linear-gradient(180deg,rgba(255,255,255,.28),transparent)}
#hud .tube .tk{position:absolute;inset:0;background:linear-gradient(90deg,transparent calc(25% - 1px),rgba(0,0,0,.55) 0 calc(25% + 1px),transparent 0 calc(50% - 1px),rgba(0,0,0,.55) 0 calc(50% + 1px),transparent 0 calc(75% - 1px),rgba(0,0,0,.55) 0 calc(75% + 1px),transparent 0)}
#hud .tube .b{position:absolute;left:0;top:0;height:100%;background:linear-gradient(180deg,rgba(235,240,255,.55),rgba(160,170,200,.25));box-shadow:inset 0 0 6px rgba(255,255,255,.5);border-radius:9px}
#hud .vial.low .tube{box-shadow:inset 0 2px 5px #000,0 0 0 1px #000,0 0 0 2px #b01020,0 0 12px 3px rgba(200,10,30,.6)}
/* ================= top centre: kill tally ================= */
#hud .kills{position:absolute;left:50%;top:10px;transform:translateX(-50%);display:flex;align-items:center;gap:4px}
#hud .kills .fl{width:96px;height:18px}
#hud .kills .fr{transform:scaleX(-1)}
#hud .kills .kc{display:flex;flex-direction:column;align-items:center;min-width:64px}
#hud .kills .kc svg{width:24px;height:24px;filter:drop-shadow(0 0 4px rgba(200,10,30,.6))}
#hud .kills .eyeL,#hud .kills .eyeR{animation:heye 2.4s ease-in-out infinite}
@keyframes heye{50%{opacity:.35}}
#hud .kills .kn{font:700 24px/1 ${SERIF};letter-spacing:.06em;color:#f2e4cc;text-shadow:0 0 10px rgba(200,10,30,.65),0 2px 0 #000;margin-top:1px}
#hud .kills .kl{font:600 7px/1 ${SERIF};letter-spacing:.5em;color:#8e7350;margin-top:3px;margin-left:.5em}
#hud .kills.bump .kn{animation:hkb .22s ease-out}
@keyframes hkb{0%{transform:scale(1.35);color:#ff4a52}100%{transform:scale(1)}}
/* ================= top right: clock + candles ================= */
#hud .diff{position:absolute;right:22px;top:12px;text-align:right}
#hud .diff .time{font:500 34px/1 ${SERIF};letter-spacing:.12em;color:#f1e4cc;text-shadow:0 2px 0 #000,0 0 14px rgba(0,0,0,.8)}
#hud .diff .lab{font:italic 600 17px/1.2 ${BOOK};letter-spacing:.06em;color:#d0142a;text-shadow:0 0 10px rgba(200,10,30,.6),0 1px 0 #000;margin:2px 0 4px}
#hud .diff .cands{display:flex;justify-content:flex-end;gap:5px;height:24px;align-items:flex-end}
#hud .cdl{width:11px;height:24px;overflow:visible}
#hud .cdl .flame{transform-origin:8px 15px;opacity:0;transition:opacity .4s}
#hud .cdl.on .flame{opacity:1;animation:hflick 1.3s ease-in-out infinite alternate;filter:drop-shadow(0 0 3px #ff9a2a)}
#hud .cdl.on:nth-child(2n) .flame{animation-duration:.9s}#hud .cdl.on:nth-child(3n) .flame{animation-duration:1.7s}
#hud .cdl.cur .flame{filter:drop-shadow(0 0 6px #ff4a2a) drop-shadow(0 0 2px #fff)}
@keyframes hflick{0%{transform:scale(1,1) skewX(0)}30%{transform:scale(.92,1.08) skewX(-4deg)}60%{transform:scale(1.05,.95) skewX(3deg)}100%{transform:scale(.97,1.04) skewX(-2deg)}}
#hud .diff .sub{font:600 8px/1 ${SERIF};letter-spacing:.32em;color:#8e7350;margin-top:6px}
/* ================= bottom dock: weapon plaques + skill seals ================= */
#hud .dock{position:absolute;left:50%;bottom:26px;transform:translateX(-50%);display:flex;gap:clamp(14px,2.2vw,34px);align-items:flex-end}
#hud .slots{display:flex;gap:clamp(4px,.6vw,8px);align-items:flex-end}
#hud .sl{position:relative;width:clamp(92px,10vw,138px);height:clamp(54px,6.4vh,64px);opacity:.5;transition:transform .18s,opacity .18s;
  background:linear-gradient(180deg,rgba(28,22,24,.9),rgba(8,6,7,.92));clip-path:polygon(10px 0,calc(100% - 10px) 0,100% 10px,100% 100%,0 100%,0 10px)}
#hud .sl:before{content:'';position:absolute;inset:1px;clip-path:inherit;box-shadow:inset 0 0 0 1px rgba(199,154,78,.35)}
#hud .sl .wsil{position:absolute;left:8%;right:8%;top:6px;height:60%;width:84%;fill:url(#hgBone);filter:drop-shadow(0 1px 0 #000)}
#hud .sl .wico{display:block;-webkit-mask:var(--ico) center/contain no-repeat;mask:var(--ico) center/contain no-repeat;background:linear-gradient(180deg,#efe2c6,#b59a76)}
#hud .sl .nm{position:absolute;left:0;right:0;bottom:7px;text-align:center;font:600 clamp(8px,.75vw,10px)/1 ${SERIF};letter-spacing:.22em;color:#cdb898;white-space:nowrap;overflow:hidden}
#hud .sl .n{position:absolute;left:7px;top:4px;font:700 9px/1 ${SERIF};color:#8e7350}
#hud .sl .tier{position:absolute;right:7px;top:5px;display:flex;gap:2px}
#hud .sl .tier i{width:4px;height:4px;transform:rotate(45deg);background:#5b4430}
#hud .sl .tier i.on{background:var(--tc,#c79a4e);box-shadow:0 0 4px var(--tc,#c79a4e)}
#hud .sl .ramp{position:absolute;left:10px;right:10px;bottom:2px;height:2px;background:rgba(255,255,255,.06)}
#hud .sl .ramp i{display:block;height:100%;width:0;background:linear-gradient(90deg,#8e0e1c,#ff4a52);box-shadow:0 0 6px #ff2a3a}
#hud .sl.on{opacity:1;transform:translateY(-6px)}
#hud .sl.on:before{box-shadow:inset 0 0 0 1px #d9b673,inset 0 -14px 22px -10px rgba(200,10,30,.65),inset 0 2px 0 rgba(255,230,180,.25)}
#hud .sl.on .wsil{background:linear-gradient(180deg,#ffe7a8,#d8a23c 55%,#8a5a1c);filter:drop-shadow(0 0 5px rgba(255,200,110,.35)) drop-shadow(0 1px 0 #000)}
#hud .sl.on .nm{color:#f6e8cc}
#hud .sl.empty{opacity:.18}
#hud .skills{display:flex;gap:clamp(6px,.8vw,12px);align-items:flex-end}
#hud .sk{position:relative;width:clamp(46px,4.6vw,62px);height:clamp(46px,4.6vw,62px);border-radius:50%;
  background:radial-gradient(circle at 50% 38%,#2a1c1e,#0b0708 70%);box-shadow:0 0 0 1px #000,0 0 0 2.5px #5b4430,0 0 0 3.5px #000,0 4px 10px rgba(0,0,0,.8)}
#hud .sk .lbl{position:absolute;inset:14%;display:flex;align-items:center;justify-content:center;font-size:clamp(16px,1.8vw,24px);color:#e9dccb}
#hud .sk .lbl svg{width:100%;height:100%;filter:drop-shadow(0 1px 1px #000)}
#hud .sk .cdv{position:absolute;inset:0;border-radius:50%;background:conic-gradient(rgba(6,1,2,.82) var(--cd,0deg),transparent 0)}
#hud .sk .cdv:after{content:'';position:absolute;inset:0;border-radius:50%;background:conic-gradient(transparent calc(var(--cd,0deg) - 3deg),rgba(255,60,70,.8) calc(var(--cd,0deg) - 1deg),transparent var(--cd,0deg));opacity:var(--cdo,0)}
#hud .sk .cdn{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:700 clamp(13px,1.3vw,17px)/1 ${SERIF};color:#f6e8cc;text-shadow:0 0 6px #000,0 0 2px #000}
#hud .sk .key{position:absolute;left:50%;bottom:-15px;transform:translateX(-50%);font:600 8px/1 ${SERIF};letter-spacing:.12em;color:#8e7350;white-space:nowrap}
#hud .sk .ring{position:absolute;inset:-4px;border-radius:50%;pointer-events:none}
#hud .sk.ready{box-shadow:0 0 0 1px #000,0 0 0 2.5px #c79a4e,0 0 0 3.5px #000,0 4px 10px rgba(0,0,0,.8)}
#hud .sk.ready .ring{background:conic-gradient(from 0deg,transparent 0 80%,rgba(255,236,190,.85) 88%,transparent 96%);-webkit-mask:radial-gradient(circle,transparent 62%,#000 64%,#000 70%,transparent 72%);mask:radial-gradient(circle,transparent 62%,#000 64%,#000 70%,transparent 72%);animation:hspin 3.2s linear infinite}
#hud .sk.live{box-shadow:0 0 0 1px #000,0 0 0 2.5px #d0142a,0 0 0 3.5px #000,0 0 18px 4px rgba(208,20,42,.7);animation:hlive .6s ease-in-out infinite alternate}
@keyframes hlive{to{box-shadow:0 0 0 1px #000,0 0 0 2.5px #ff4a52,0 0 0 3.5px #000,0 0 26px 7px rgba(208,20,42,.85)}}
#hud .sk .pips{position:absolute;left:50%;top:-11px;transform:translateX(-50%);display:flex;gap:4px}
#hud .sk .pip{width:7px;height:7px;transform:rotate(45deg);background:linear-gradient(135deg,#ff6a70,#9a0a18);box-shadow:0 0 6px #d0142a,0 0 0 1px #000}
#hud .sk .pip.off{background:#1a1012;box-shadow:0 0 0 1px #5b4430}
#hud #sk-relic .lbl{font-size:clamp(18px,2vw,26px)}
/* ================= misc ================= */
#hud .dn{position:absolute;font:700 17px ${SERIF};transform:translate(-50%,-50%);white-space:nowrap;opacity:0;color:#f2e6d4;text-shadow:0 0 4px #000,0 1px 0 #000}
#hud .dn.crit{color:#f0c060;font-size:22px;text-shadow:0 0 8px rgba(220,30,30,.9),0 1px 0 #000}
#hud .prompt{position:absolute;left:50%;top:62%;transform:translateX(-50%);padding:8px 26px;font:600 13px/1 ${SERIF};letter-spacing:.24em;color:#ecd3a0;opacity:0;transition:opacity .15s;
  background:linear-gradient(90deg,transparent,rgba(10,4,6,.88) 18%,rgba(10,4,6,.88) 82%,transparent);border-top:1px solid rgba(199,154,78,.5);border-bottom:1px solid rgba(199,154,78,.5)}
#hud .prompt.on{opacity:1}
#hud .sande{position:absolute;inset:0;opacity:0;visibility:hidden;transition:opacity .25s,visibility .25s;mix-blend-mode:screen;
  background:radial-gradient(ellipse at center,rgba(20,90,200,.05) 35%,rgba(40,140,255,.42)),repeating-linear-gradient(0deg,rgba(120,200,255,.06) 0 2px,transparent 2px 5px)}
#hud .sande svg{position:absolute;right:3vw;top:16vh;width:16vh;height:16vh;opacity:.32;filter:drop-shadow(0 0 12px #5ad0ff)}
#hud .sande .bar{position:absolute;left:50%;bottom:clamp(90px,17vh,130px);width:22vw;height:3px;transform:translateX(-50%);background:rgba(90,208,255,.2)}
#hud .sande .bar i{display:block;height:100%;background:#5ad0ff;box-shadow:0 0 10px #5ad0ff}
/* ================= boss ================= */
#hud .boss{position:absolute;left:50%;top:max(13.5%,92px);transform:translateX(-50%);text-align:center;opacity:0;transition:opacity .4s;pointer-events:none}
#hud .boss.on{opacity:1}
#hud .boss .bn{font:700 clamp(15px,2.8vh,24px)/1 ${SERIF};letter-spacing:.32em;margin-left:.32em;color:#f3d99c;text-shadow:0 0 10px rgba(200,10,30,.7),0 2px 0 #000,0 0 2px #000}
#hud .boss .bs{font:italic 600 13px/1.3 ${BOOK};letter-spacing:.12em;color:#c79a4e;margin-top:2px}
#hud .boss .bw{position:relative;width:min(48vw,660px);margin:6px auto 0;padding:0 26px}
#hud .boss .spire{position:absolute;top:50%;width:28px;height:28px;margin-top:-14px;transform:rotate(45deg);background:linear-gradient(135deg,#f3dc9c,#6e4a1e);box-shadow:0 0 0 1px #000,0 0 10px rgba(200,10,30,.5)}
#hud .boss .spire:after{content:'';position:absolute;inset:6px;background:#2a0307;box-shadow:inset 0 0 6px #d0142a}
#hud .boss .spire.l{left:2px}#hud .boss .spire.r{right:2px}
#hud .boss .bb{position:relative;height:16px;border-radius:2px;background:linear-gradient(180deg,#0b0405,#1d0709 60%,#0b0405);box-shadow:inset 0 2px 5px #000,0 0 0 1px #000,0 0 0 2px #c79a4e,0 0 0 3px #000,0 4px 12px #000;overflow:hidden}
#hud .boss .bb i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(180deg,#ff5a60 0%,#c01424 30%,#7a0612 70%,#3a0207);transition:width .08s;overflow:hidden}
#hud .boss .bb i:after{content:'';position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,rgba(255,200,190,.25) 45%,transparent 60%) 0 0/220% 100%;animation:hsheen 4s linear infinite}
#hud .boss .bb u{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(180deg,#f3d6c8,#a88070);opacity:.5;transition:width .7s ease-out .25s}
#hud .boss .bb b{position:absolute;left:50%;top:0;bottom:0;width:2px;margin-left:-1px;background:#e0c080;box-shadow:0 0 6px #ffd27a}
#hud .bell{position:absolute;transform:translate(-50%,-50%);font:600 10px/1.3 ${SERIF};letter-spacing:.2em;color:#e8c78a;text-align:center;text-shadow:0 0 8px #000,0 0 3px #000;opacity:0;pointer-events:none;white-space:nowrap}
#hud .bell .bi{font-size:22px;line-height:1;filter:drop-shadow(0 0 6px #b0302a)}
#hud .toll{position:absolute;left:50%;top:max(23%,158px);transform:translateX(-50%);font:600 clamp(11px,2vh,15px)/1 ${SERIF};letter-spacing:.38em;color:#e8c78a;text-shadow:0 0 10px rgba(200,40,40,.7),0 2px 0 #000;opacity:0;transition:opacity .3s}
#hud .lbx{position:absolute;left:0;right:0;height:0;background:#000;transition:height .45s ease;pointer-events:none;z-index:5}#hud .lbx.t{top:0;box-shadow:0 1px 0 #3a0a10}#hud .lbx.b{bottom:0;box-shadow:0 -1px 0 #3a0a10}#hud.cine .lbx{height:11vh}#hud.cine>*:not(.lbx):not(.banner){opacity:0!important;transition:opacity .3s}
#hud .banner{position:absolute;left:50%;top:29%;transform:translateX(-50%);text-align:center;white-space:nowrap;z-index:6;opacity:0;transition:opacity .6s;pointer-events:none}
#hud .banner .b1{font:700 clamp(20px,min(5vh,3.4vw),46px)/1.1 ${SERIF};letter-spacing:.2em;margin-left:.2em;color:#f3d99c;text-shadow:0 0 18px rgba(190,10,30,.85),0 3px 0 #000,0 0 2px #000}
#hud .banner .b2{font:italic 600 clamp(13px,2.4vh,19px)/1 ${BOOK};letter-spacing:.16em;color:#c79a4e;margin-top:10px}
#hud .banner .b3{width:min(40vw,520px);height:18px;margin:8px auto 0;display:flex;justify-content:center}
#hud .banner .b3 .fl{width:50%;height:18px}#hud .banner .b3 .fr{transform:scaleX(-1)}
#hud .banner.go .b1{animation:hban 1.1s cubic-bezier(.2,.8,.2,1)}
#hud.titled .banner{top:17%}
#hud .story{position:absolute;left:50%;top:36%;transform:translateX(-50%);width:min(64vw,780px);text-align:center;opacity:0;transition:opacity 1.2s;pointer-events:none;z-index:6}#hud .story.on{opacity:1}
#hud .story p{font:italic 500 clamp(13px,2.3vh,19px)/1.5 ${BOOK};letter-spacing:.04em;color:#dccaa2;text-shadow:0 2px 6px #000,0 0 16px rgba(0,0,0,.95);margin:0 0 .55em;opacity:0;animation:stin 1.6s ease forwards}
@keyframes stin{from{opacity:0;transform:translateY(8px);filter:blur(4px)}to{opacity:1;transform:none;filter:none}}
@keyframes hban{from{letter-spacing:.7em;opacity:0;filter:blur(6px)}to{letter-spacing:.2em;opacity:1}}
#hud .elite{position:absolute;left:50%;top:7%;transform:translateX(-50%);font-size:12px;letter-spacing:.3em;opacity:0;transition:opacity .2s;text-align:center}
#hud .elite .eb{width:26vw;height:5px;margin-top:5px;background:rgba(255,255,255,.12)}
#hud .elite .eb i{display:block;height:100%}
#hud .dbg{position:absolute;left:10px;top:130px;font:12px/1.4 monospace;color:#9f9;background:rgba(0,0,0,.6);padding:6px 9px;display:none;white-space:pre}
#hud .dbg.on{display:block}
`;
const TIER_C = ['#8a8580', '#d8c8a8', '#c8d0e0', '#d0142a', '#f0c060'];
const fmtNum = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'k' : Math.round(n).toString());

export function makeHud(root) {
  loadFonts();
  const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
  const el = document.createElement('div'); el.id = 'hud';
  el.innerHTML = `${DEFS}<div class="vig"></div><div class="hurt"></div><div class="xh"></div><div class="hm"></div>
  <div class="kills">${FLOURISH.replace('class="fl"', 'class="fl fl0"')}<div class="kc">${SKULL}<span class="kn">0</span><span class="kl">SLAIN</span></div>${FLOURISH.replace('class="fl"', 'class="fl fr"')}</div>
  <div class="diff"><div class="time">00:00</div><div class="lab">Dusk</div><div class="cands">${LABELS.map(() => CANDLE).join('')}</div><div class="sub"></div></div>
  <div class="vit"><div class="sigw">${SIGIL}<div class="lv"><b>1</b><small>LEVEL</small></div></div>
    <div class="vial"><div class="cap"></div><div class="row"><b>VITALITY</b><span class="v">100 / 100</span></div>
    <div class="tube"><div class="lag"></div><div class="f"><div class="sh"></div><div class="wv"></div>${[8, 23, 41, 57, 74, 90].map((x, k) => `<i style="left:${x}%;animation-delay:${(k * 0.47).toFixed(2)}s"></i>`).join('')}</div><div class="b"></div><div class="tk"></div><div class="gl"></div></div></div></div>
  <div class="dock"><div class="slots">${[1, 2, 3].map((i) => `<div class="sl" data-s="${i}"><div class="n">${['I', 'II', 'III'][i - 1]}</div><div class="tier"></div><div class="art"></div><div class="nm">—</div><div class="ramp"><i></i></div></div>`).join('')}</div>
  <div class="skills">${['dash', 'wave', 'sande', 'relic', 'inv'].map((k) => `<div class="sk" id="sk-${k}"><div class="lbl">${SKILL[k] ?? '✦'}</div><div class="cdv"></div><div class="ring"></div>${k === 'dash' ? '<div class="pips"></div>' : ''}<div class="cdn"></div><div class="key"></div></div>`).join('')}</div></div>
  <div class="lbx t"></div><div class="lbx b"></div><div class="boss"><div class="bn"></div><div class="bs"></div><div class="bw"><div class="spire l"></div><div class="bb"><u></u><i></i><b></b></div><div class="spire r"></div></div></div><div class="bell"><div class="bi">🔔</div><div class="bd"></div></div><div class="toll"></div><div class="banner"><div class="b1"></div><div class="b2"></div><div class="b3">${FLOURISH}${FLOURISH.replace('class="fl"', 'class="fl fr"')}</div></div><div class="prompt"></div><div class="elite"><span class="en"></span><div class="eb"><i></i></div></div>
  <div class="sande"><svg viewBox="0 0 100 100"><path fill="#9fe0ff" d="M50 8C28 8 14 24 14 44c0 12 5 20 12 25v13c0 4 3 7 7 7h6v-9h6v9h10v-9h6v9h6c4 0 7-3 7-7V69c7-5 12-13 12-25C86 24 72 8 50 8zM34 58a9 9 0 1 1 0-18 9 9 0 0 1 0 18zm32 0a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM50 72l-5-9h10z"/></svg><div class="bar"><i></i></div></div>
  <div class="dbg"></div>`;
  root.appendChild(el);
  const $ = (q) => el.querySelector(q);
  const dash = $('#sk-dash'), dcdv = dash.querySelector('.cdv'), pips = dash.querySelector('.pips'), dbg = $('.dbg');
  const hpF = $('.tube .f'), hpLag = $('.tube .lag'), hpB = $('.tube .b'), hpV = $('.vial .v'), lvEl = $('.lv b'), xpArc = $('.xparc'), vialEl = $('.vial'), sigW = $('.sigw');
  let lastLv = -1, lastBeat = '';
  const slotEls = [...el.querySelectorAll('.sl')], timeEl = $('.diff .time'), labEl = $('.diff .lab'), track = [...el.querySelectorAll('.diff .cdl')], subEl = $('.diff .sub');
  const skEl = { wave: $('#sk-wave'), sande: $('#sk-sande'), relic: $('#sk-relic') }, promptEl = $('.prompt'), sandeEl = $('.sande'), sandeBar = $('.sande .bar i');
  const bossEl = $('.boss'), bossName = $('.boss .bn'), bossSub = $('.boss .bs'), bossBar = $('.boss .bb i'), bossLag = $('.boss .bb u');
  const bellEl = $('.bell'), bellD = $('.bell .bd'), tollEl = $('.toll'), banEl = $('.banner'), ban1 = $('.banner .b1'), ban2 = $('.banner .b2');
  let banT = 0, lastBoss = '', cineT = 0, storyT = 0, lastModal = false;
  const storyEl = document.createElement('div'); storyEl.className = 'story'; el.appendChild(storyEl);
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
    // a location's legend, line by line under the title card (pure text: never blocks input)
    story(lines = [], secs = 9) { storyEl.innerHTML = lines.map((l, i) => `<p style="animation-delay:${0.9 + i * 1.8}s">${l}</p>`).join(''); storyT = secs; storyEl.classList.add('on'); el.classList.add('titled'); },
    banner(a, b = '', secs = 3) { ban1.textContent = a; ban2.textContent = b; banEl.style.opacity = 1; banT = secs; banEl.classList.remove('go'); void banEl.offsetWidth; banEl.classList.add('go'); },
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
    reset() { for (const d of dns) { d.m = null; d.t = 9; d.el.style.opacity = 0; } byMob.clear(); lagHp = 1; banT = 0; banEl.style.opacity = 0; storyT = 0; storyEl.classList.remove('on'); el.classList.remove('titled'); cineT = 0; el.classList.remove('cine'); },
    update(dt, g) {   // g = { run, player, combat, weapons, maxHp, xpNeed, label, labelIdx, project(x,y,z)->{x,y,vis}, debugText }
      const { run, player } = g;
      // dash
      const d = player.dash, key = `${d.charges}/${d.max}`;
      if (key !== lastPips) { pips.innerHTML = Array.from({ length: d.max }, (_, i) => `<div class="pip ${i < d.charges ? '' : 'off'}"></div>`).join(''); lastPips = key; }
      dcdv.style.setProperty('--cd', d.charges < d.max ? `${360 * Math.max(0, d.cd) / g.dashCd}deg` : '0deg');
      dash.classList.toggle('ready', d.charges > 0);
      // wave / sandevistan
      if (g.skills) {
        const rl = g.skills.relic; skEl.relic.style.display = rl ? '' : 'none';
        if (rl && rl.name !== lastRelic) { skEl.relic.querySelector('.lbl').textContent = rl.icon; skEl.relic.title = rl.name; lastRelic = rl.name; }
        for (const k of ['wave', 'sande', 'relic']) {
          const sk = g.skills[k], e = skEl[k]; if (!sk) continue;
          const cdv = e.querySelector('.cdv'), kk = Math.min(1, Math.max(0, sk.k)); cdv.style.setProperty('--cd', `${kk * 360}deg`); cdv.style.setProperty('--cdo', kk > 0.001 && kk < 0.999 ? '1' : '0');
          e.querySelector('.cdn').textContent = sk.cd > 0.05 ? sk.cd.toFixed(sk.cd < 3 ? 1 : 0) : '';
          e.classList.toggle('ready', sk.cd <= 0 && !sk.live); e.classList.toggle('live', !!sk.live);
        }
        const keys = g.pad ? 'L1×2|R1|L1+R1|L2|D↑' : 'SHIFT|E|Q|G|TAB';
        if (keys !== lastKeys) { const ks = keys.split('|'); ['dash', 'wave', 'sande', 'relic', 'inv'].forEach((k, i) => { $('#sk-' + k + ' .key').textContent = ks[i]; }); lastKeys = keys; }
        sandeEl.style.opacity = g.skills.sande.live ? 1 : 0; sandeEl.style.visibility = g.skills.sande.live ? 'visible' : 'hidden';   // hidden: a blended full-screen layer costs a pass even at opacity 0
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
      const modal = !!g.modal; if (modal !== lastModal) { lastModal = modal; banEl.style.visibility = storyEl.style.visibility = modal ? 'hidden' : ''; }   // cards / reel on screen: the banner waits its turn
      if (banT > 0 && !modal) { banT -= dt; if (banT <= 0) banEl.style.opacity = 0; }
      if (storyT > 0) { storyT -= dt; if (storyT <= 0) { storyEl.classList.remove('on'); el.classList.remove('titled'); } }
      if (g.boss) eliteEl.style.opacity = 0;
      else eliteEl.style.opacity = 0; // HP bars: bosses only (user request v0.11)
      // hp / barrier
      const hpk = Math.max(0, run.hp / g.maxHp); lagHp = Math.max(hpk, lagHp - dt * 0.6);
      hpF.style.width = `${hpk * 100}%`; hpLag.style.width = `${lagHp * 100}%`; hpB.style.width = `${Math.min(1, run.barrier / g.maxHp) * 100}%`;
      hpV.innerHTML = `${Math.ceil(Math.max(0, run.hp))} <i>/ ${Math.round(g.maxHp)}${run.barrier > 1 ? ` · +${Math.round(run.barrier)}` : ''}</i>`;
      const beat = hpk < 0.3 ? '0.55s' : hpk < 0.6 ? '0.8s' : '1.15s'; if (beat !== lastBeat) { el.style.setProperty('--beat', beat); lastBeat = beat; } vialEl.classList.toggle('low', hpk < 0.3);
      if (run.level !== lastLv) { lvEl.textContent = `${run.level}`; if (lastLv > 0 && run.level > lastLv) { sigW.classList.remove('up'); void sigW.offsetWidth; sigW.classList.add('up'); } lastLv = run.level; }
      xpArc.style.strokeDashoffset = `${257.6 * (1 - Math.min(1, run.xp / g.xpNeed))}`;
      vig.style.opacity = hpk < 0.3 ? (0.3 - hpk) / 0.3 * (0.75 + 0.25 * Math.sin(performance.now() / 180)) : 0;
      hurtT = Math.max(0, hurtT - dt * 2.5); hurtEl.style.opacity = hurtT;
      // slots
      const sk = `${run.slot}|${run.loadout[1]}|${run.loadout[2]}|${run.loadout[3]}`;
      if (sk !== lastSlots) {
        slotEls.forEach((s, i) => { const id = run.loadout[i + 1], w = id ? g.weapons[id] : null; s.classList.toggle('on', run.slot === i + 1); s.classList.toggle('empty', !id);
          if (s.dataset.id !== (id ?? '')) { s.dataset.id = id ?? ''; s.querySelector('.nm').textContent = w ? w.name.toUpperCase() : '—'; s.querySelector('.art').innerHTML = w ? weaponSvg(id, w) : '';
            const t = w?.tier ?? 0; s.style.setProperty('--tc', TIER_C[t]); s.querySelector('.tier').innerHTML = w ? Array.from({ length: 5 }, (_, k) => `<i class="${k <= t ? 'on' : ''}"></i>`).join('') : ''; } });
        lastSlots = sk;
      }
      const act = slotEls[run.slot - 1].querySelector('.ramp i'); slotEls.forEach((s) => { if (s !== slotEls[run.slot - 1]) s.querySelector('.ramp i').style.width = '0'; });
      act.style.width = `${Math.min(1, g.rampK) * 100}%`;
      // timer + difficulty
      const t = Math.floor(run.t); timeEl.textContent = `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
      if (g.labelIdx !== lastLabel) { labEl.textContent = g.label.replace(/\b\w/g, (c) => c.toUpperCase()).replace(/\B\w+/g, (w) => w.toLowerCase()); track.forEach((x, i) => { x.classList.toggle('on', i <= g.labelIdx); x.classList.toggle('cur', i === g.labelIdx); }); lastLabel = g.labelIdx; }
      subEl.textContent = `STAGE ${run.stage + 1} · FOES HP ×${mobHpMul(run.mobLevel).toFixed(1)} · DMG ×${mobDmgMul(run.mobLevel).toFixed(1)}`;   // what the night has grown to, in plain numbers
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
