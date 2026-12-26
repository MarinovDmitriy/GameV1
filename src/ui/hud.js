// HUD v3 "reliquary": runic level sigil + blood vial, kill tally, clock + candles, weapon plaques, skill seals, ornate boss bar,
// hitmarkers, aggregated damage numbers (one number per enemy per burst), low-HP vignette, debug overlay.
import { TIER_C } from '../data/balance.js';
import { makeBloodBar } from './bloodBar.js';
import { skinCss, skinArt, corner, ORN_CSS } from './hudSkins.js';
import { HITMARKS } from '../combat/deathMarks.js';
import { crosshairSvg } from './crosshair.js';
import { mobHpMul, mobDmgMul } from '../progression/difficulty.js';
import { SERIF, BOOK, loadFonts } from './fonts.js';
import { DEFS, SIGIL, SKULL, FLOURISH, CANDLE, SKILL, weaponSvg } from './hudArt.js';

const CRACKS = (c) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 220 20' preserveAspectRatio='none'><g fill='none' stroke='${c}' stroke-width='1'><path d='M0 9l14-4 9 6 17-7 12 9 20-5 8 5 18-9 15 8 22-3 10 5 19-8 16 7 21-6 19 2'/><path opacity='.6' d='M23 11l5 9M52 13l-6 7M80 13l7 7M98 4l4-4M135 9l-7-9M154 14l5 6M173 6l5-6M189 13l-4 7'/></g></svg>`)}`;
const CSS = `
#hud{position:absolute;inset:0;pointer-events:none;display:none;font-family:${BOOK};color:#eadfce;text-shadow:0 1px 2px #000;--gold:#c79a4e;--blood:#b01020}
#hud.on{display:block}
#hud .xh{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);line-height:0}
#hud .aim{position:absolute;left:50%;top:calc(50% + 34px);transform:translateX(-50%);font-size:15px;letter-spacing:.1em;color:#e6d4bc;text-shadow:0 0 3px #000,0 1px 2px #000;display:none}#hud .aim.lo{color:#9a8c82}#hud .aim.hi{color:#ff5a40}#hud .aim.vio{color:#b48ae6;font-size:18px;letter-spacing:.2em}#hud .aim i{font-style:normal;font-size:12px;opacity:.8}
#hud .hm{position:absolute;left:50%;top:50%;width:34px;height:34px;transform:translate(-50%,-50%) rotate(45deg);opacity:0}
#hud .hm:before,#hud .hm:after{content:'';position:absolute;background:#f3e6d4;left:16px;width:2px;height:9px;top:0;box-shadow:0 25px 0 #f3e6d4}
#hud .hm.own{transform:translate(-50%,-50%);color:#d8c8ae;filter:drop-shadow(0 0 1px #000)}#hud .hm.own.kill{color:#c01024}#hud .hm.blades svg g{transform-box:view-box}#hud .hm.blades.go svg{animation:hmStab .2s cubic-bezier(.2,1.5,.4,1)}#hud .hm.blades.kill.go svg{animation:hmTurn .3s cubic-bezier(.15,1.2,.3,1)}@keyframes hmStab{0%{transform:scale(1.9)}60%{transform:scale(.86)}100%{transform:none}}@keyframes hmTurn{0%{transform:scale(2.3) rotate(-90deg)}65%{transform:scale(.8) rotate(6deg)}100%{transform:none}}
#hud .hm.rift{color:#9c8f8c}#hud .hm.rift.kill{color:#b5463c}#hud .hm.rift .p{transform-box:fill-box}#hud .hm.rift .eye{opacity:0}#hud .hm.rift.go .p{animation:hmCrack .26s cubic-bezier(.15,1.5,.4,1)}#hud .hm.rift.kill .eye{opacity:1}#hud .hm.rift.kill.go .p{animation:hmShut .5s steps(4,jump-start) forwards}#hud .hm.rift.kill.go .eye{animation:hmEye .5s linear}@keyframes hmCrack{from{transform:scale(.35)}to{transform:scale(1)}}@keyframes hmShut{0%{transform:scale(1.35)}100%{transform:scale(.9)}}@keyframes hmEye{0%{transform:scaleY(.1)}18%,78%{transform:scaleY(1)}100%{transform:scaleY(.05)}}#hud .hm.moon{color:#aab6cc}#hud .hm.moon.kill{color:#d3dcee}#hud .hm.moon .full{opacity:0}#hud .hm.moon.go svg{animation:hmWax .24s cubic-bezier(.2,1.2,.4,1)}#hud .hm.moon.kill .full{opacity:1}#hud .hm.moon.kill.go svg{animation:hmFull .34s cubic-bezier(.2,1,.3,1)}@keyframes hmWax{0%{transform:rotate(-120deg) scale(1.5)}100%{transform:none}}@keyframes hmFull{0%{transform:rotate(-300deg) scale(2.1)}70%{transform:rotate(8deg) scale(.9)}100%{transform:none}}
#hud .invitation-veil{position:absolute;inset:0;opacity:0;pointer-events:none;background:radial-gradient(ellipse 55% 66% at 50% 49%,transparent 35%,rgba(16,2,5,.55) 73%,rgba(1,0,2,.95))}
#hud.still .invitation-veil{display:none}
#hud .ecl{position:absolute;inset:0;opacity:0;pointer-events:none;background:radial-gradient(ellipse 62vw 66vh at 50% 42%,rgba(2,4,10,.35),rgba(2,3,8,.82) 60%,rgba(1,2,5,.96))}
#hud .hm.own:before,#hud .hm.own:after{display:none}#hud .hm.block{color:#c9b48c}#hud .hm.block.kill{color:#b7a47e}#hud .hm.block .k{opacity:0}#hud .hm.block.go svg{animation:hmNoose .16s cubic-bezier(.2,1.5,.4,1)}#hud .hm.block.kill.go svg{animation:none}#hud .hm.block.kill.go .k{animation:hmDrop .2s cubic-bezier(.55,0,.85,.6)}#hud .hm.block.kill.go .a{animation:hmHalfA .40s cubic-bezier(.1,.8,.3,1) forwards}#hud .hm.block.kill.go .b{animation:hmHalfB .40s cubic-bezier(.4,.1,.9,.6) forwards}@keyframes hmNoose{0%{transform:scale(1.55) rotate(-24deg)}100%{transform:none}}@keyframes hmDrop{0%{transform:translateY(-22px);opacity:0}15%{opacity:1}65%{transform:translateY(9px);opacity:1}100%{transform:translateY(24px);opacity:0}}@keyframes hmHalfA{0%,32%{transform:none;color:#c9b48c;opacity:1}100%{transform:translate(-1.5px,-3.5px) rotate(-7deg);opacity:0}}@keyframes hmHalfB{0%,32%{transform:none;opacity:1}42%{transform:translate(1px,1.5px)}100%{transform:translate(3px,13px) rotate(16deg);opacity:0}}
#hud .hm.seraph{color:#c79fae}#hud .hm.seraph.kill{color:#b8466c}#hud .hm.seraph .w,#hud .hm.seraph .e,#hud .hm.seraph .i{transform-origin:0 0}#hud .hm.seraph svg{overflow:visible}#hud .hm.seraph .e{opacity:0}#hud .hm.seraph.kill .e{opacity:1}#hud .hm.seraph.go .w{animation:hmBeat .17s cubic-bezier(.2,1.4,.4,1)}#hud .hm.seraph.go .w1{animation-duration:.2s}#hud .hm.seraph.go .w2{animation-duration:.23s}#hud .hm.seraph.kill.go .w{animation:hmFold .4s cubic-bezier(.3,0,.3,1) forwards}#hud .hm.seraph.kill.go .e{animation:hmSaw .4s linear forwards}#hud .hm.seraph.kill.go .i{animation:hmPin .4s linear forwards}@keyframes hmBeat{0%{transform:rotate(-30deg) scale(.62)}55%{transform:rotate(9deg) scale(1.1)}100%{transform:none}}@keyframes hmFold{0%{transform:rotate(-26deg) scale(.7)}28%{transform:rotate(8deg) scale(1.3)}62%{transform:rotate(4deg) scale(1.24);opacity:1}100%{transform:rotate(38deg) scale(.5);opacity:0}}@keyframes hmSaw{0%{transform:scaleY(.05)}22%,66%{transform:none}100%{transform:scaleY(.05);opacity:.2}}@keyframes hmPin{0%,24%{transform:scale(1.7,1.1)}38%,100%{transform:scale(.5,.4)}}
#hud .hm:after{left:0;top:16px;width:9px;height:2px;box-shadow:25px 0 0 #f3e6d4}
#hud .hm.kill:before,#hud .hm.kill:after{background:#d0142a;box-shadow:0 25px 0 #d0142a}
#hud .hm.kill:after{box-shadow:25px 0 0 #d0142a}
/* near death: only the four corners bleed, in time with the heart */
#hud .whisper{position:absolute;opacity:0;color:#8f7ab4;font-family:${SERIF};font-size:clamp(17px,2.3vw,34px);letter-spacing:.16em;white-space:nowrap;text-shadow:0 0 3px #000,0 0 14px #000}#hud .whisper.own{color:#b9476a}#hud .whisper.on{animation:rwSay 1.5s linear both}@keyframes rwSay{0%{opacity:0;transform:rotate(var(--r)) scale(.96)}8%{opacity:.85}14%{opacity:.25;transform:rotate(var(--r)) translate(3px,-2px)}20%{opacity:.9;transform:rotate(var(--r)) translate(-2px,1px)}70%{opacity:.7}100%{opacity:0;transform:rotate(var(--r)) scale(1.10)}}
/* the row of the Cursed Eye: it stays when it has eaten everything else. The number is its pupil; the line round it is the time it will still wait; the lashes are the way to the next stage (past the hundred: tens) */
#hud .row13{position:absolute;left:50%;top:calc(50% + 40px);width:150px;height:74px;margin-left:-75px;display:none;color:#a58ad0;text-align:center;font-family:${SERIF};text-shadow:0 0 5px #000,0 1px 2px #000}#hud .row13.own{color:#d0587e}#hud .row13.on{display:block}
#hud .row13 svg{position:absolute;left:0;top:0;width:150px;height:60px;overflow:visible}#hud .row13 .rim{stroke:#0b0508;stroke-width:4.5;fill:rgba(8,3,6,.42)}#hud .row13 .run{stroke:currentColor;stroke-width:2.2;fill:none}#hud .row13 .la{stroke:currentColor;stroke-width:2;stroke-linecap:round;opacity:.2}#hud .row13 .la.l{opacity:1}
#hud .row13 b{position:absolute;left:0;right:0;top:17px;font-size:23px;line-height:26px;font-weight:600;color:#f0dbe1}#hud .row13 i{position:absolute;left:0;right:0;top:59px;font-style:normal;font-size:15px;letter-spacing:.08em;color:#cdb4bd}
#hud .row13.up b{animation:rwUp .22s cubic-bezier(.2,1.6,.4,1)}#hud .row13.s5 b{font-size:27px}#hud .row13.s4 svg,#hud .row13.s5 svg{animation:rwSh .5s steps(5) infinite}
#hud .row13.waits .run{stroke-dasharray:2 3!important;opacity:.55}#hud .row13.late{color:#e0384e}#hud .row13.late i{font-size:26px;line-height:24px;color:#f04a58;animation:rwBeat .5s ease-in infinite}#hud .row13.late svg{animation:rwBeat .5s ease-in infinite}
#hud .row13.pull i{left:-120px;right:-120px;font-size:15px;color:#fff0f3;letter-spacing:.14em;white-space:nowrap}#hud .row13.pull svg{animation:rwPull .09s linear infinite}#hud .row13 u{position:absolute;left:25px;top:82px;width:100px;height:4px;background:#0b0508;display:none;text-decoration:none}#hud .row13 u:after{content:'';position:absolute;inset:0;background:#e6a2b6;transform-origin:0 50%;transform:scaleX(var(--p,1))}#hud .row13.pull u{display:block}
@keyframes rwUp{0%{transform:scale(1.45)}100%{transform:none}}@keyframes rwSh{0%{transform:none}30%{transform:translate(.8px,-.6px)}60%{transform:translate(-.9px,.5px)}100%{transform:none}}@keyframes rwBeat{0%,100%{transform:scale(1)}18%{transform:scale(1.13)}}@keyframes rwPull{0%,100%{transform:translate(-2px,1px)}50%{transform:translate(2px,-1px)}}
#hud .hunger{position:absolute;inset:0;opacity:0;visibility:hidden;pointer-events:none;background:radial-gradient(ellipse 62vw 60vh at 50% 50%,transparent 34%,rgba(10,2,8,.72) 66%,#050104 100%)}
#hud .dock,#hud .vit,#hud .kills,#hud .diff,#hud .boss,#hud .bell,#hud .resist{transition:opacity .5s}
#hud.eye2 .dock,#hud.eye3 :is(.vit,.kills,.diff,.boss,.resist,.bell,.toll,.elite,.aim,.sande,.rl),#hud.eye3 :is(#trkL,#trkR){opacity:0!important}
body.touch #hud.eye2 .dock{opacity:.14!important}
#hud .vig{position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse 46vw 52vh at 0 0,rgba(150,4,16,.92),rgba(110,2,12,.4) 45%,transparent 72%),radial-gradient(ellipse 46vw 52vh at 100% 0,rgba(150,4,16,.92),rgba(110,2,12,.4) 45%,transparent 72%),radial-gradient(ellipse 50vw 56vh at 0 100%,rgba(150,4,16,.95),rgba(110,2,12,.42) 45%,transparent 72%),radial-gradient(ellipse 50vw 56vh at 100% 100%,rgba(150,4,16,.95),rgba(110,2,12,.42) 45%,transparent 72%)}
/* struck: a torn smear on the edge the blow came from, never deeper than 18% of the screen */
#hud .smear{position:absolute;opacity:0;pointer-events:none;will-change:opacity}
#hud .smear svg{display:block;width:100%;height:100%;filter:blur(5px)}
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
#hud .vial{position:relative;margin-left:-10px;padding:0 0 0 18px;width:min(350px,30vw)}
#hud .vial .row{display:flex;align-items:baseline;gap:10px;margin:0 0 5px 4px}
#hud .vial .row .v{font:700 21px/1 ${SERIF};letter-spacing:.03em;color:#f3e2cc;text-shadow:0 0 12px rgba(190,8,26,.8),0 2px 2px #000,0 0 2px #000}
#hud .vial .row .v i{font-style:normal;font-weight:600;font-size:11px;color:#b98a76;letter-spacing:.06em}
#hud .vial .row .w{margin-left:auto;font:700 13px/1 ${SERIF};letter-spacing:.05em;color:#d6def0;text-shadow:0 0 8px rgba(150,180,255,.7),0 1px 2px #000;opacity:0;transition:opacity .25s}
/* the vessel (bloodBar.js draws it): no frame, only a shadow so it reads on a bright window */
#hud .tube{position:relative;height:29px;margin-top:-3px;filter:drop-shadow(0 1px 1px rgba(0,0,0,.9)) drop-shadow(0 0 5px rgba(0,0,0,.55))}
#hud .tube .bld{position:absolute;left:0;top:0}
/* the ward: its own strip of cold plates under the blood, there only while a barrier holds */
#hud .ward{position:relative;height:6px;margin:1px 8px 0 5px;opacity:0;transition:opacity .25s;filter:drop-shadow(0 0 4px rgba(150,185,255,.55)) drop-shadow(0 1px 1px #000)}
#hud .ward .b{height:100%;width:0;background:repeating-linear-gradient(105deg,transparent 0 2px,#000 0 2px,#eef3ff 2px,#8ea2cc 15px,transparent 15px 17px),#8ea2cc;background:repeating-linear-gradient(105deg,#f1f5ff 0 3px,#a4b5da 9px,#6d7da6 15px,rgba(0,0,0,.75) 15px 17px);clip-path:polygon(0 0,100% 0,calc(100% - 3px) 100%,0 100%)}
#hud .vial.warded .ward,#hud .vial.warded .row .w{opacity:1}
#hud .vial.low .tube{filter:drop-shadow(0 0 8px rgba(230,10,30,.9))}
#hud .vial.low .row .v{color:#ff5a5a;animation:hbeat var(--beat,.6s) ease-in-out infinite}
#hud .cold{position:absolute;inset:0;opacity:0;pointer-events:none;box-shadow:inset 0 0 22vh 5vh rgba(190,225,255,.75);background:radial-gradient(ellipse at center,transparent 55%,rgba(160,205,255,.4))}
#hud.bossed .toll{top:calc(max(13.5%,92px) + 104px);font-size:11px;opacity:.8}#hud.bossed .banner,#hud.bossed.titled .banner{top:36%}
/* the Bell's bargain: what the boss would shrug off right now, and when that falls */
#hud .resist{position:absolute;left:50%;top:max(12.5%,86px);transform:translateX(-50%);text-align:center;opacity:0;transition:opacity .3s;white-space:nowrap;font-family:${SERIF};text-shadow:0 0 6px #000,0 1px 2px #000}
#hud .resist .r1{font:700 clamp(12px,2vh,16px)/1 ${SERIF};letter-spacing:.2em;color:#f0d8a0}#hud .resist .r1 b{color:#ff5a5a;font-size:1.35em}#hud .resist.free .r1 b{color:#9fe08a}
#hud .resist .rp{display:flex;gap:4px;justify-content:center;margin:7px 0 6px}#hud .resist .rp i{width:38px;height:5px;background:rgba(0,0,0,.6);box-shadow:0 0 0 1px rgba(199,154,78,.45);transform:skewX(-20deg)}#hud .resist .rp i.on{background:linear-gradient(90deg,#8e0e1c,#ff4a52)}#hud .resist .rp i.cur{animation:hbeat 1s infinite}
#hud .resist .r2{font:600 clamp(9px,1.5vh,11px)/1 ${SERIF};letter-spacing:.16em;color:#c9b48c}
@media (max-width:1150px){#hud .resist{top:max(12.5%,108px)}#hud .resist .r2{letter-spacing:.08em}}
#hud.cine .resist,#hud.titled .resist{opacity:0!important}
#hud .boss .call{font:700 clamp(11px,1.9vh,15px)/1 ${SERIF};letter-spacing:.3em;color:#ffd77a;text-shadow:0 0 10px #d0142a,0 1px 2px #000;margin-top:9px;height:15px;opacity:0;transition:opacity .15s}#hud .boss .call.on{opacity:1}

#hud .boss .bs em{font-style:normal;color:#ff7a6a}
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
#hud .cdl.cur .flame{opacity:.8!important;scale:.72;filter:drop-shadow(0 0 6px #ff4a2a) drop-shadow(0 0 2px #fff)}
@keyframes hflick{0%{transform:scale(1,1) skewX(0)}30%{transform:scale(.92,1.08) skewX(-4deg)}60%{transform:scale(1.05,.95) skewX(3deg)}100%{transform:scale(.97,1.04) skewX(-2deg)}}
#hud .diff .sub{font:600 8px/1 ${SERIF};letter-spacing:.32em;color:#8e7350;margin-top:6px}
/* ================= bottom dock: weapon plaques + skill seals ================= */
#hud .dock{position:absolute;left:50%;bottom:26px;transform:translateX(-50%);display:flex;gap:clamp(14px,2.2vw,34px);align-items:flex-end}
#hud .am{position:absolute;left:4px;bottom:calc(100% + 9px);font:700 clamp(17px,1.7vw,25px)/1 ${SERIF};color:#f0e4cc;text-shadow:0 0 5px #000,0 1px 2px #000;white-space:nowrap}
#hud .am i{font-style:normal;font-size:.58em;color:#a08c6c}#hud .am.low{color:#ff4a4a}#hud .am.vein{color:#c8101e}
#hud .rl{position:absolute;left:50%;top:50%;width:84px;height:4px;margin:34px 0 0 -42px;background:rgba(4,2,2,.72);box-shadow:0 0 0 1px rgba(0,0,0,.8);opacity:0}
#hud .rl b{position:absolute;inset:0;background:#d8c8a8;transform-origin:0 50%;transform:scaleX(0)}
#hud .rl u{position:absolute;top:-3px;bottom:-3px;left:40%;width:16%;background:rgba(200,16,30,.8);opacity:0}
#hud .rl.mark u{opacity:1}#hud .rl.jam b{background:#a00c18}
#hud .slots{position:relative;display:flex;gap:clamp(4px,.6vw,8px);align-items:flex-end}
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
#hud .dn{position:absolute;left:0;top:0;display:none;will-change:transform,opacity;font:700 17px ${SERIF};white-space:nowrap;opacity:0;color:#f2e6d4;text-shadow:0 0 4px #000,0 1px 0 #000}
#hud .dn.crit{color:#f0c060;font-size:22px;text-shadow:0 0 8px rgba(220,30,30,.9),0 1px 0 #000}
#hud .prompt{position:absolute;left:50%;top:62%;transform:translateX(-50%);white-space:nowrap;max-width:96vw;padding:8px 26px;font:600 clamp(9px,1.45vw,13px)/1 ${SERIF};letter-spacing:.18em;color:#ecd3a0;opacity:0;transition:opacity .15s;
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
#hud .boss .hd{position:relative;height:5px;margin:0 0 4px;background:#0a0506;box-shadow:0 0 0 1px #000}#hud .boss .hd i{position:absolute;left:0;top:0;bottom:0;transition:width .25s;background:repeating-linear-gradient(105deg,#d8c9ae 0 9px,#8d7a60 9px 11px,#1a0f0a 11px 13px);box-shadow:0 0 5px rgba(216,201,174,.35)}
#hud .boss .bb u{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(180deg,#f3d6c8,#a88070);opacity:.5;transition:width .7s ease-out .25s}
#hud .boss .bb b{position:absolute;left:50%;top:0;bottom:0;width:2px;margin-left:-1px;background:#e0c080;box-shadow:0 0 6px #ffd27a}
#hud .bell{position:absolute;left:0;top:0;will-change:transform;font:600 10px/1.3 ${SERIF};letter-spacing:.2em;color:#e8c78a;text-align:center;text-shadow:0 0 8px #000,0 0 3px #000;opacity:0;pointer-events:none;white-space:nowrap}
#hud .bell .bi{font-size:22px;line-height:1;filter:drop-shadow(0 0 6px #b0302a)}
#hud .toll{position:absolute;left:50%;top:max(23%,158px);transform:translateX(-50%);font:600 clamp(11px,2vh,15px)/1 ${SERIF};letter-spacing:.38em;color:#e8c78a;text-shadow:0 0 10px rgba(200,40,40,.7),0 2px 0 #000;opacity:0;transition:opacity .3s}
#hud .lbx{position:absolute;left:0;right:0;height:0;background:#000;transition:height .45s ease;pointer-events:none;z-index:5}#hud .lbx.t{top:0;box-shadow:0 1px 0 #3a0a10}#hud .lbx.b{bottom:0;box-shadow:0 -1px 0 #3a0a10}#hud.cine .lbx{height:11vh}#hud.cine>*:not(.lbx):not(.banner){opacity:0!important;transition:opacity .3s}
#hud .banner{position:absolute;left:50%;top:29%;transform:translateX(-50%);text-align:center;white-space:nowrap;z-index:6;opacity:0;transition:opacity .6s;pointer-events:none}
#hud .banner .b1{font:700 clamp(20px,min(5vh,3.4vw),46px)/1.1 ${SERIF};letter-spacing:.2em;margin-left:.2em;color:#f3d99c;text-shadow:0 0 18px rgba(190,10,30,.85),0 3px 0 #000,0 0 2px #000}
#hud .banner .b2{font:italic 600 clamp(13px,2.4vh,19px)/1.25 ${BOOK};letter-spacing:.14em;color:#c79a4e;margin:10px auto 0;max-width:min(50vw,860px);white-space:normal;text-wrap:balance}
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
/* second phase: the vessel is charred, thorns push through the frame, what is left of the blood glows in the cracks */
#hud .boss.many .bb b{display:none}
#hud .boss .th,#hud .boss .dr{position:absolute;opacity:0;transition:opacity 1.2s;pointer-events:none}
#hud .boss .th{left:20px;right:20px;top:-14px;width:calc(100% - 40px);height:44px}#hud .boss .th path{fill:#0a0203;stroke:#8c0a16;stroke-width:1.2}
#hud .boss .dr{left:30px;right:30px;top:100%;height:0}
#hud .boss .dr s{position:absolute;top:-1px;width:3px;height:20px;border-radius:0 0 3px 3px;background:linear-gradient(180deg,#3a0207,#a80c1a 70%,#ff2a34);transform-origin:50% 0;animation:bdrip 3.4s ease-in infinite}
@keyframes bdrip{0%{transform:scaleY(.1);opacity:0}15%{opacity:1}75%{transform:scaleY(1);opacity:1}100%{transform:translateY(16px) scaleY(.35);opacity:0}}
#hud .boss.red .th,#hud .boss.red .dr{opacity:1}#hud .boss.red .bw{margin-top:17px}#hud .boss.red .call{margin-top:23px}#hud .boss .spire{z-index:1}
#hud .boss.red .bb{height:20px;background:url("${CRACKS('#3d0c10')}") 0 0/220px 100%,linear-gradient(180deg,#050102,#170305 50%,#030001);box-shadow:inset 0 0 9px #000,0 0 0 1px #000,0 0 0 2px #5a0a12,0 0 0 4px #000,0 0 26px rgba(190,0,16,.75)}
#hud .boss.red .bb i{background:url("${CRACKS('#ff5a3c')}") 0 0/150px 100%,linear-gradient(180deg,#5c0610 0%,#a00a18 22%,#2c0206 62%,#0c0002);box-shadow:3px 0 12px 2px #ff1c2c;border-right:2px solid #ff6a50}
#hud .boss.red .bb i:after{background:linear-gradient(90deg,transparent,rgba(255,40,40,.5),transparent);width:40%;animation:bpulse 2.2s ease-in-out infinite}
@keyframes bpulse{from{transform:translateX(-110%)}to{transform:translateX(290%)}}
#hud .boss.red .bb u{background:#ff5a3a}#hud .boss.red .bb b{display:none}
#hud .boss.red .bn{color:#ff4a4a;text-shadow:0 0 14px #d0001a,0 0 3px #000,0 3px 0 #000}#hud .boss.red .bs{color:#d8584e}
#hud .boss.red .spire{background:linear-gradient(135deg,#7a0c18,#0c0102);box-shadow:0 0 0 1px #000,0 0 16px #e0102a}#hud .boss.red .spire:after{background:#ff2030;box-shadow:0 0 10px #ff2030}
#hud.still .boss .dr s,#hud.still .boss.red .bb i:after{animation:none!important}#hud.still .boss.red .bb i:after{display:none}
/* parts that move all the time live on layers of their own: a flicker repaints a candle, not the screen */
#hud .sigw,#hud .diff .cands,#hud .kills .kc,#hud .tube,#hud .sk .ring{will-change:transform}
/* Interface Effects: Still. No endless animation, no blur: on a phone this overlay cost more than the game under it */
#hud.still .sig *,#hud.still .flame,#hud.still .eyeL,#hud.still .eyeR,#hud.still .ring,#hud.still .sk,#hud.still .row .v,#hud.still .rp i,#hud.still .bb i:after{animation:none!important}
#hud.still .sigw,#hud.still .tube,#hud.still .ward,#hud.still .kc svg,#hud.still .flame,#hud.still .wsil,#hud.still .lbl svg,#hud.still .bi,#hud.still .xh svg,#hud.still .smear svg,#hud.still .wsign b{filter:none!important}
#hud.still .sk.ready .ring{background:none}#hud.still .sande{mix-blend-mode:normal}
#hud .dbg{position:absolute;left:10px;top:130px;font:12px/1.4 monospace;color:#9f9;background:rgba(0,0,0,.6);padding:6px 9px;display:none;white-space:pre}
#hud .dbg.on{display:block}
`;

// Writing the same value into the page still costs the browser a style pass; these write only what changed.
const memo = (el) => (el._m ??= {});
const sty = (el, k, v) => { const m = memo(el); if (m[k] !== v) { m[k] = v; if (k[0] === '-') el.style.setProperty(k, v); else el.style[k] = v; } };
const txt = (el, v) => { const m = memo(el); if (m.$t !== v) { m.$t = v; el.textContent = v; } };
const cls = (el, c, on) => { const m = memo(el), k = '.' + c; on = !!on; if (m[k] !== on) { m[k] = on; el.classList.toggle(c, on); } };
const fmtNum = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'k' : Math.round(n).toString());

export function makeHud(root) {
  loadFonts();
  const s = document.createElement('style'); s.textContent = CSS + ORN_CSS; document.head.appendChild(s);
  const el = document.createElement('div'); el.id = 'hud';
  el.innerHTML = `${DEFS}<div class="hunger"></div><div class="vig"></div><div class="ecl"></div><div class="invitation-veil"></div><div class="hurt"></div><div class="cold"></div><div class="orn"></div><div class="xh"></div><div class="rl"><u></u><b></b></div><div class="aim"></div><div class="whisper"></div><div class="row13"><svg viewBox="0 0 150 60" fill="none"><path class="rim" d="M22 30Q75-8 128 30Q75 68 22 30z"/><path class="run" pathLength="100" stroke-dasharray="100" d="M75 11Q103 12 128 30Q75 68 22 30Q47 12 75 11"/>${Array.from({ length: 10 }, (_, i) => { const t = 0.08 + i * 0.0933, x = 22 + 106 * t, y = 30 - 76 * t * (1 - t), k = (t - 0.5) * 1.5; return `<path class="la" d="M${x.toFixed(1)} ${(y - 5).toFixed(1)}l${(k * 9).toFixed(1)} ${(-10 + Math.abs(k) * 3).toFixed(1)}"/>`; }).join('')}</svg><b></b><i></i><u></u></div><div class="hm"></div>
  <div class="kills">${FLOURISH.replace('class="fl"', 'class="fl fl0"')}<div class="kc">${SKULL}<span class="kn">0</span><span class="kl">SLAIN</span></div>${FLOURISH.replace('class="fl"', 'class="fl fr"')}</div>
  <div class="diff"><div class="time">00:00</div><div class="lab">Dusk</div><div class="cands"></div><div class="sub"></div></div>
  <div class="vit"><div class="sigw">${SIGIL}<div class="lv"><b>1</b><small>LEVEL</small></div></div>
    <div class="vial"><div class="row"><span class="v">100</span><span class="w"></span></div>
    <div class="tube"></div><div class="ward"><div class="b"></div></div></div></div>
  <div class="dock"><div class="slots">${[1, 2].map((i) => `<div class="sl" data-s="${i}"><div class="n">${['I', 'II'][i - 1]}</div><div class="tier"></div><div class="art"></div><div class="nm">—</div><div class="ramp"><i></i></div></div>`).join('')}<div class="am"></div></div>
  <div class="skills">${['dash', 'wave', 'sande', 'relic', 'inv'].map((k) => `<div class="sk" id="sk-${k}"><div class="lbl">${SKILL[k] ?? '✦'}</div><div class="cdv"></div><div class="ring"></div>${k === 'dash' ? '<div class="pips"></div>' : ''}<div class="cdn"></div><div class="key"></div></div>`).join('')}</div></div>
  <div class="lbx t"></div><div class="lbx b"></div><div class="boss"><div class="bn"></div><div class="bs"></div><div class="bw"><svg class="th" viewBox="0 0 660 44" preserveAspectRatio="none"><path/></svg><div class="spire l"></div><div class="hd"><i></i></div><div class="bb"><u></u><i></i><b></b></div><div class="dr">${'<s></s>'.repeat(9)}</div><div class="spire r"></div></div><div class="call"></div></div><div class="resist"><div class="r1"></div><div class="rp"><i></i><i></i><i></i><i></i></div><div class="r2"></div></div><div class="bell"><div class="bi">🔔</div><div class="bd"></div></div><div class="toll"></div><div class="banner"><div class="b1"></div><div class="b2"></div><div class="b3">${FLOURISH}${FLOURISH.replace('class="fl"', 'class="fl fr"')}</div></div><div class="prompt"></div><div class="elite"><span class="en"></span><div class="eb"><i></i></div></div>
  <div class="sande"><svg viewBox="0 0 100 100"><path fill="#9fe0ff" d="M50 8C28 8 14 24 14 44c0 12 5 20 12 25v13c0 4 3 7 7 7h6v-9h6v9h10v-9h6v9h6c4 0 7-3 7-7V69c7-5 12-13 12-25C86 24 72 8 50 8zM34 58a9 9 0 1 1 0-18 9 9 0 0 1 0 18zm32 0a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM50 72l-5-9h10z"/></svg><div class="bar"><i></i></div></div>
  <div class="dbg"></div>`;
  root.appendChild(el);
  const $ = (q) => el.querySelector(q);
  const dash = $('#sk-dash'), dcdv = dash.querySelector('.cdv'), pips = dash.querySelector('.pips'), dbg = $('.dbg');
  const blood = makeBloodBar($('.tube')), hpB = $('.ward .b'), hpV = $('.vial .v'), wardV = $('.vial .w'), coldEl = $('.cold'), lvEl = $('.lv b'), xpArc = $('.xparc'), vialEl = $('.vial'), sigW = $('.sigw');
  let lastLv = -1, lastBeat = '', faceOn = null;
  /** Puts on an interface of the wardrobe (null: the old one). Once per change, never during a fight. */
  function wear(f) {
    if ((f?.id ?? null) === faceOn) return; faceOn = f?.id ?? null; s.textContent = (f ? skinCss(CSS, f) : CSS) + ORN_CSS; skinArt(el, f); blood.paint(f?.blood ?? null); const c = f ? corner(f) : ''; $('.orn').innerHTML = f ? `<i>${c}</i><i>${c}</i><i>${c}</i><i>${c}</i>` : '';
  }
  const amEl = $('.am'), amBar = $('.sl .ramp i'), rlEl = $('.rl'), rlBar = $('.rl b'); let amN = -1, amM = -1, amV = false;
  const slotEls = [...el.querySelectorAll('.sl')], timeEl = $('.diff .time'), labEl = $('.diff .lab'), cands = $('.diff .cands'), subEl = $('.diff .sub');
  const skEl = { wave: $('#sk-wave'), sande: $('#sk-sande'), relic: $('#sk-relic') }, promptEl = $('.prompt'), sandeEl = $('.sande'), sandeBar = $('.sande .bar i');
  { let d = 'M0 30'; for (let i = 0, x = 0; x < 660; i++) { const w = 12 + (i * 7) % 13, h = 6 + (i * 11) % 9; d += `L${x + w * 0.35} ${14 - h}L${x + w} 13`; x += w; } d += 'L660 30'; for (let i = 0, x = 660; x > 0; i++) { const w = 14 + (i * 5) % 15, h = 4 + (i * 13) % 8; d += `L${x - w * 0.6} ${33 + h}L${Math.max(0, x - w)} 31`; x -= w; } $('.boss .th path').setAttribute('d', d + 'Z'); }
  el.querySelectorAll('.boss .dr s').forEach((e, i) => { e.style.left = `${4 + i * 11.4}%`; e.style.animationDelay = `${-(i * 1.27) % 3.4}s`; e.style.height = `${11 + (i * 7) % 13}px`; });
  const bossEl = $('.boss'), bossName = $('.boss .bn'), bossSub = $('.boss .bs'), bossBar = $('.boss .bb i'), bossLag = $('.boss .bb u'), bossHide = $('.boss .hd i');
  const bellEl = $('.bell'), bellD = $('.bell .bd'), tollEl = $('.toll'), banEl = $('.banner'), ban1 = $('.banner .b1'), ban2 = $('.banner .b2');
  const resEl = $('.resist'), res1 = $('.resist .r1'), res2 = $('.resist .r2'), resP = [...el.querySelectorAll('.resist .rp i')], callEl = $('.boss .call'); let roadN = 0, roadAt = -1, resK = '', hpT = '', wT = '', bossT = '', callT = '';
  let banT = 0, lastBoss = '', cineT = 0, storyT = 0, storyAge = 0, lastModal = false;
  const storyEl = document.createElement('div'); storyEl.className = 'story'; el.appendChild(storyEl);
  const eliteEl = $('.elite');
  let lastPrompt = '', lastKeys = '', lastArt = '', lastRelic = '', lastWave = '';
  let hmK = null, hmGo = 0; const hm = $('.hm'), vig = $('.vig'), hurtEl = $('.hurt'), killsEl = $('.kills'), killsN = $('.kills .kn'); let lastKills = -1;
  // being struck: u runs along the edge, v (0..100) goes inwards; the smear is torn anew every time
  const smears = [0, 1, 2].map(() => { const e = document.createElement('div'); e.className = 'smear'; el.prepend(e); return { el: e, t: 0 }; });
  function tear(side, at, half, deep) {
    const n = 26, pts = []; let r = 0.5;
    for (let i = 0; i <= n; i++) { const w = (i / n) * 2 - 1; r = r * 0.45 + Math.random() * 0.55; pts.push([at + w * half, (1 - w * w) ** 0.8 * deep * (0.35 + r * 0.65) * (i % 5 === 2 ? 1.25 : 1)]); }
    const P = ([u, v]) => { v = Math.min(96, v); return (side === 'top' ? [u, v] : side === 'bottom' ? [u, 100 - v] : side === 'left' ? [v, u] : [100 - v, u]).map((q) => q.toFixed(1)).join(' '); };
    return `M${P([at - half, 0])}L${pts.map(P).join('L')}L${P([at + half, 0])}z`;
  }
  // damage numbers: pooled divs, one per enemy burst
  const DN = 32, dns = Array.from({ length: DN }, () => { const d = document.createElement('div'); d.className = 'dn'; el.appendChild(d); return { el: d, m: null, sum: 0, t: 0, x: 0, y: 0, z: 0, crit: false, txt: '' }; });
  const byMob = new Map();
  const rowEl = $('.row13'), rowB = $('.row13 b'), rowI = $('.row13 i'), rowU = $('.row13 u'), rowRun = $('.row13 .run'), lashes = [...el.querySelectorAll('.row13 .la')], RW = { on: null, n: -1, cls: '', i: '', d: -1, l: -1, p: -1, up: 0 }, NEXT = [0, 20, 40, 60, 80, 100];
  /** The row of the Cursed Eye. g.row: judged (judge.js). Touches the page only when something of it has changed. */
  function rowOf(g) {
    const J = g.row, on = !!J && !g.modal; if (on !== RW.on) { RW.on = on; rowEl.classList.toggle('on', on); } if (!on) return; const n = Math.floor(J.n), late = J.left > 0 && J.left < 6 && !J.waits, pull = J.pull > 0;
    const c = `row13 on s${J.stage}${g.rowOwn ? ' own' : ''}${late ? ' late' : ''}${pull ? ' pull' : ''}${J.waits && J.left ? ' waits' : ''}`; if (n !== RW.n) { if (n > RW.n) RW.up = 3; RW.n = n; rowB.textContent = n; const a = J.stage, l = n >= 100 ? Math.floor(n % 100 / 10) : Math.floor((n - NEXT[a]) / 2); if (l !== RW.l) { RW.l = l; lashes.forEach((x, i) => x.classList.toggle('l', i < l)); } }
    if (RW.up) RW.up--; const cc = RW.up === 2 ? c : RW.up || RW.cls.endsWith(' up') && c + ' up' === RW.cls ? c + ' up' : c; if (cc !== RW.cls) { RW.cls = cc; rowEl.className = cc; }
    const i = pull ? `${g.rowKey} · SQUEEZE THE HEART` : late ? String(Math.ceil(J.left)) : J.left > 0 && !J.waits ? `${Math.ceil(J.left)} S · ×${g.rowK.toFixed(2)}` : `×${g.rowK.toFixed(2)}`; if (i !== RW.i) rowI.textContent = RW.i = i;
    const d = J.left > 0 ? Math.round((1 - J.hunger) * 200) / 2 : 100; if (d !== RW.d) { RW.d = d; rowRun.style.strokeDasharray = `${d} 100`; } if (pull) { const p = Math.round((1 - J.pull) * 50) / 50; if (p !== RW.p) { RW.p = p; rowU.style.setProperty('--p', p); } }
  }
  const hungerEl = $('.hunger'), aimEl = $('.aim'); let lastAim = '', lastPips = '', lastSlots = '', hmT = 0, hurtT = 0, lastLabel = -1;
  return {
    wear,
    showDamage: true,
    show(v) { el.classList.toggle('on', v); },
    setFx(v) { el.classList.toggle('still', !v); blood.calm = !v; },   // Settings → Graphics → Interface Effects
    setCrosshair(style, color, size) { $('.xh').innerHTML = crosshairSvg(style, color, size); },
    toggleDebug() { dbg.classList.toggle('on'); },
    cinema(secs = 2.8) { cineT = secs; el.classList.add('cine'); },
    // a location's legend, line by line under the title card (pure text: never blocks input)
    story(lines = [], secs = 9) { storyEl.innerHTML = lines.map((l, i) => `<p style="animation-delay:${0.9 + i * 1.8}s">${l}</p>`).join(''); storyT = secs; storyAge = 0; storyEl.classList.add('on'); el.classList.add('titled'); },
    banner(a, b = '', secs = 3) { if (a && storyT > 0 && storyAge > 0.5) storyT = 0.01; ban1.textContent = a; ban2.textContent = b; banEl.style.opacity = 1; banT = secs; banEl.classList.remove('go'); void banEl.offsetWidth; banEl.classList.add('go'); },
    /** Its own crosshair mark for a Condemned weapon; null brings the plain one back. */
    /** The sun goes out for sec seconds and comes back: only ever darker, never brighter. */
    invitationVeil(sting = false) { const v = $('.invitation-veil'); if (!v || el.classList.contains('still')) return; for (const a of v.getAnimations?.() ?? []) a.cancel(); v.animate?.([{opacity:0},{opacity:sting ? .72 : .39,offset:sting ? .22 : .3},{opacity:sting ? .40 : .30,offset:.56},{opacity:0}],{duration:sting?650:1000,easing:'ease-in-out'}); },
    eclipse(sec, deep = 0.8) { $('.ecl').animate?.([{ opacity: 0 }, { opacity: deep * 0.55, offset: 0.22 }, { opacity: deep, offset: 0.72 }, { opacity: deep, offset: 0.82 }, { opacity: 0 }], { duration: sec * 1000, easing: 'ease-in-out' }); },
    hitStyle(k) { if (k === hmK) return; hmK = k; hm.classList.toggle('own', !!k); hm.classList.toggle('blades', k === 'blades'); hm.classList.toggle('moon', k === 'moon'); hm.classList.toggle('rift', k === 'rift'); hm.classList.toggle('block', k === 'block'); hm.classList.toggle('seraph', k === 'verdict'); hm.innerHTML = HITMARKS[k] ?? ''; },
    hitmarker(kill) { hmT = kill ? (hmK === 'block' || hmK === 'verdict' ? 0.40 : 0.22) : hmK === 'verdict' ? 0.17 : 0.12; hm.classList.toggle('kill', kill); if (hmK) { hm.classList.remove('go'); hmGo = 2; } },   /* a mark of its own plays from the start on every hit: off for one frame, then on */
    /** A word of the Cursed Eye somewhere at the edge (eyeNoise.js). */
    whisper(text, own) { const w = $('.whisper'), side = Math.random() < 0.5 ? 6 : 68; w.textContent = text; w.style.left = `${side + Math.random() * 20}%`; w.style.top = `${18 + Math.random() * 50}%`; w.style.setProperty('--r', `${(Math.random() - 0.5) * 14}deg`); w.className = `whisper on${own ? ' own' : ''}`; w.getAnimations?.().forEach((a) => { a.cancel(); a.play(); }); },
    hurt(amount, maxHp) { hurtT = Math.min(1, 0.35 + amount / maxHp * 3); },
    /** A blow from `angle` (radians relative to the view: 0 = in front, + = right). */
    struck(angle = 0) {
      if (smears.some((q) => q.t > 0.36)) return;   // a crowd lands dozens of blows a second: one smear speaks for all of them
      const c = smears.reduce((a, b) => (b.t < a.t ? b : a)), x = Math.sin(angle), y = -Math.cos(angle), flat = Math.abs(x) > Math.abs(y) * 0.8, side = flat ? (x > 0 ? 'right' : 'left') : y < 0 ? 'top' : 'bottom', at = 50 + (flat ? y : x) * 34;
      c.el.style.cssText = `${flat ? `top:0;height:100%;width:18%;${side}:0` : `left:0;width:100%;height:18%;${side}:0`};opacity:1`;
      c.el.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${tear(side, at, 40, 58)}" fill="#160104" opacity=".7"/><path d="${tear(side, at, 34, 36)}" fill="#42030b" opacity=".85"/><path d="${tear(side, at, 24, 15)}" fill="#7c0814" opacity=".8"/></svg>`;
      c.t = 0.5;
    },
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
    reset() { for (const d of dns) { d.m = null; d.t = 9; sty(d.el, 'display', 'none'); } byMob.clear(); blood.reset(); for (const c of smears) { c.t = 0; c.el.style.opacity = 0; } banT = 0; banEl.style.opacity = 0; storyT = 0; storyEl.classList.remove('on'); el.classList.remove('titled'); cineT = 0; el.classList.remove('cine'); },
    update(dt, g) {   // g = { run, player, combat, weapons, maxHp, xpNeed, label, labelIdx, project(x,y,z)->{x,y,vis}, debugText }
      const { run, player } = g;
      rowOf(g);
      cls(el, 'eye2', g.eye >= 2); cls(el, 'eye3', g.eye >= 3); { const h = g.hunger > 0.15 ? Math.round(Math.min(1, (g.hunger - 0.15) / 0.8) ** 1.4 * 0.6 * 40) / 40 : 0; sty(hungerEl, 'opacity', h); sty(hungerEl, 'visibility', h ? 'visible' : 'hidden'); }   // VICTORIA's eye: what it hides, and how long it will still wait
      { const a = g.aim ? `${g.aim.sign ?? ''}${g.aim.n} <i>×${g.aim.k.toFixed(2)}</i>` : ''; if (a !== lastAim) { lastAim = a; aimEl.style.display = a ? 'block' : 'none'; aimEl.innerHTML = a; aimEl.className = 'aim' + (g.aim?.state ?? (g.aim?.n < g.aim?.lo ? ' lo' : g.aim?.n >= g.aim?.hi ? ' hi' : '')); } }   // Victoria: rounds landed in a row
      // dash
      const d = player.dash, key = `${d.charges}/${d.max}`;
      if (key !== lastPips) { pips.innerHTML = Array.from({ length: d.max }, (_, i) => `<div class="pip ${i < d.charges ? '' : 'off'}"></div>`).join(''); lastPips = key; }
      sty(dcdv, '--cd', d.charges < d.max ? `${Math.round(360 * Math.max(0, d.cd) / g.dashCd)}deg` : '0deg');
      cls(dash, 'ready', d.charges > 0);
      // wave / sandevistan
      if (g.skills) {
        const rl = g.skills.relic; sty(skEl.relic, 'display', rl ? '' : 'none');
        if (rl && rl.name !== lastRelic) { skEl.relic.querySelector('.lbl').innerHTML = rl.icon; skEl.relic.title = rl.name; lastRelic = rl.name; }
        const wave = g.skills.wave.art; if ((wave?.name ?? '') !== lastWave) { lastWave = wave?.name ?? ''; skEl.wave.querySelector('.lbl').innerHTML = wave?.icon ?? SKILL.wave; skEl.wave.title = lastWave || 'Vampiric Wave'; }
        const art = g.skills.sande.art; if ((art?.name ?? '') !== lastArt) { lastArt = art?.name ?? ''; skEl.sande.querySelector('.lbl').innerHTML = art?.icon ?? SKILL.sande; skEl.sande.title = lastArt; }
        for (const k of ['wave', 'sande', 'relic']) {
          const sk = g.skills[k], e = skEl[k]; if (!sk) continue;
          const cdv = e._cdv ??= e.querySelector('.cdv'), kk = Math.min(1, Math.max(0, sk.k)); sty(cdv, '--cd', `${Math.round(kk * 360)}deg`); sty(cdv, '--cdo', kk > 0.001 && kk < 0.999 ? '1' : '0');
          txt(e._cdn ??= e.querySelector('.cdn'), sk.cd > 0.05 ? sk.cd.toFixed(sk.cd < 3 ? 1 : 0) : '');
          cls(e, 'ready', sk.cd <= 0 && !sk.live); cls(e, 'live', sk.live);
        }
        const keys = g.pad ? 'L1×2|R1|L1+R1|L2|D↑' : 'SHIFT|E|Q|G|TAB';
        if (keys !== lastKeys) { const ks = keys.split('|'); ['dash', 'wave', 'sande', 'relic', 'inv'].forEach((k, i) => { $('#sk-' + k + ' .key').textContent = ks[i]; }); lastKeys = keys; }
        sty(sandeEl, 'opacity', g.skills.sande.live ? 1 : 0); sty(sandeEl, 'visibility', g.skills.sande.live ? 'visible' : 'hidden');   // hidden: a blended full-screen layer costs a pass even at opacity 0
        if (g.skills.sande.live) sty(sandeBar, 'width', `${(g.skills.sande.left * 100).toFixed(1)}%`);
      }
      const pr = g.prompt ?? '';
      if (pr !== lastPrompt) { promptEl.textContent = pr; promptEl.classList.toggle('on', !!pr); lastPrompt = pr; }
      // nearest elite / boss bar under the timer area
      // boss bar (replaces the elite bar while a boss lives)
      if (g.boss) {
        if (g.boss.name !== lastBoss) { bossName.textContent = g.boss.name.toUpperCase(); lastBoss = g.boss.name; }
        const bt = `${g.boss.dr ? `<em>RESISTS ${Math.round(g.boss.dr * 100)}%</em> · ` : ''}${g.boss.hide ? (g.boss.hide.a > 0.5 ? `ARMOR ${Math.round(g.boss.hide.a)} · ` : '<em>FLAYED</em> · ') : ''}${g.boss.sub}`; if (bt !== bossT) bossSub.innerHTML = bossT = bt;
        if (g.boss.call !== callT) { callT = g.boss.call; if (callT) callEl.textContent = callT; callEl.classList.toggle('on', !!callT); }
        cls(bossEl, 'red', !!g.boss.red); cls(bossEl, 'many', !g.boss.solo); cls(bossEl, 'on', true); cls(el, 'bossed', true); if (storyT > 0.01) storyT = 0.01;
        const w = `${(Math.max(0, g.boss.k) * 100).toFixed(1)}%`; sty(bossBar, 'width', w); sty(bossLag, 'width', w); sty(bossHide, 'width', `${((g.boss.hide?.k ?? 0) * 100).toFixed(1)}%`);
      } else { cls(bossEl, 'on', false); cls(el, 'bossed', false); lastBoss = ''; }
      // Bell marker: on screen → over the Bell; off screen → clamped to the edge
      if (g.bell) {
        const p = g.project(g.bell.x, g.bell.y + 7.6, g.bell.z);
        let x = p.x, y = p.y;
        if (!p.vis) { const cx = innerWidth / 2, cy = innerHeight / 2; let dx = p.behind ? cx - x : x - cx, dy = p.behind ? cy - y : y - cy; const k = Math.min((cx - 40) / Math.abs(dx || 1), (cy - 50) / Math.abs(dy || 1)); x = cx + dx * k; y = cy + dy * k; const L = 70 + Math.min(250, innerWidth * 0.22), Rr = innerWidth - 60 - Math.min(230, innerWidth * 0.27), r = g.run;   // the edges belong to the trackers: the marker stands beside them
          if (y > 110 && y < innerHeight * 0.8) { if (x < L && (r.vow || r.quest || r.pacts?.length)) x = L; else if (x > Rr && y < innerHeight * 0.55 && (r.omen || r.rite || r.bless)) x = Rr; } }
        sty(bellEl, 'transform', `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`); sty(bellEl, 'opacity', 1); txt(bellD, `${Math.round(g.bell.dist)} M`);
      } else sty(bellEl, 'opacity', 0);
      if (g.resist && !(banT > 0 && innerHeight < 520)) {   // a small screen has room for one message in the middle
        const R = g.resist, pc = Math.round(R.k * 100), key = `${pc}|${R.n}|${Math.ceil(R.next)}|${Math.ceil(R.auto)}`;
        if (key !== resK) {
          resK = key; resEl.classList.toggle('free', pc === 0);
          res1.innerHTML = `${R.n > 1 ? `${R.n} BOSSES RESIST` : 'THE BOSS RESISTS'} <b>${pc}%</b>`; const left = Math.ceil(R.k / 0.2 - 1e-6);
          resP.forEach((p, i) => { p.className = `${i < left ? 'on' : ''} ${i === left - 1 ? 'cur' : ''}`; });
          res2.textContent = R.next > 0.5 ? `WEAKENS IN ${R.clock(R.next)} · COMES BY ITSELF IN ${R.clock(R.auto)} · OR RING NOW` : `COMES BY ITSELF IN ${R.clock(R.auto)} · OR RING NOW`;
        }
        sty(resEl, 'opacity', 1);
      } else sty(resEl, 'opacity', 0);
      sty(coldEl, 'opacity', (g.cold ?? 0).toFixed(2));
      txt(tollEl, g.toll ?? ''); sty(tollEl, 'opacity', g.toll ? 1 : 0);
      if (cineT > 0) { cineT -= dt; if (cineT <= 0) el.classList.remove('cine'); }
      const modal = !!g.modal; if (modal !== lastModal) { lastModal = modal; banEl.style.visibility = storyEl.style.visibility = modal ? 'hidden' : ''; }   // cards / reel on screen: the banner waits its turn
      if (banT > 0 && !modal) { banT -= dt; if (banT <= 0) banEl.style.opacity = 0; }
      if (storyT > 0) { storyT -= dt; storyAge += dt; if (g.run.rite) storyT = Math.min(storyT, 0.01); if (storyT <= 0) { storyEl.classList.remove('on'); el.classList.remove('titled'); } }
      sty(eliteEl, 'opacity', 0);   // HP bars: bosses only (user request v0.11)
      // hp / barrier
      const hpk = Math.max(0, run.hp / g.maxHp); blood.update(dt, hpk);
      const wk = Math.min(1, run.barrier / g.maxHp), ward = run.barrier > 1; sty(hpB, 'width', `${(wk * 100).toFixed(1)}%`); cls(vialEl, 'warded', ward);
      const ht = `${Math.ceil(Math.max(0, run.hp))} <i>/ ${Math.round(g.maxHp)}</i>`; if (ht !== hpT) hpV.innerHTML = hpT = ht;
      if (ward) { const w = `◈ ${Math.round(run.barrier)}`; if (w !== wT) wardV.textContent = wT = w; }
      const beat = hpk < 0.3 ? '0.55s' : hpk < 0.6 ? '0.8s' : '1.15s'; if (beat !== lastBeat) { el.style.setProperty('--beat', beat); lastBeat = beat; } cls(vialEl, 'low', hpk < 0.3);
      if (run.level !== lastLv) { lvEl.textContent = `${run.level}`; if (lastLv > 0 && run.level > lastLv) { sigW.classList.remove('up'); void sigW.offsetWidth; sigW.classList.add('up'); } lastLv = run.level; }
      sty(xpArc, 'strokeDashoffset', (257.6 * (1 - Math.min(1, run.xp / g.xpNeed))).toFixed(1));
      { const lk = Math.max(0, Math.min(1, (0.35 - hpk) / 0.25)), ph = (performance.now() / (lk > 0.6 ? 620 : 860)) % 1, beat = Math.exp(-ph * 7) + 0.6 * Math.exp(-Math.max(0, ph - 0.22) * 8) * (ph > 0.22 ? 1 : 0); sty(vig, 'opacity', lk > 0 && run.hp > 0 ? ((0.22 + 0.5 * lk) * (0.62 + 0.38 * Math.min(1, beat))).toFixed(2) : 0); }
      for (const c of smears) if (c.t > 0) { c.t -= dt; c.el.style.opacity = Math.max(0, Math.min(1, c.t / 0.32)); }
      hurtT = Math.max(0, hurtT - dt * 2.5); sty(hurtEl, 'opacity', hurtT.toFixed(2));
      // slots
      const sk = `${run.slot}|${run.loadout[1]}|${run.loadout[2]}`;
      if (sk !== lastSlots) {
        slotEls.forEach((s, i) => { const id = run.loadout[i + 1], w = id ? g.weapons[id] : null; s.classList.toggle('on', run.slot === i + 1); s.classList.toggle('empty', !id);
          if (s.dataset.id !== (id ?? '')) { s.dataset.id = id ?? ''; s.querySelector('.nm').textContent = w ? w.name.toUpperCase() : '—'; s.querySelector('.art').innerHTML = w ? weaponSvg(id, w) : '';
            const t = w?.tier ?? 0; s.style.setProperty('--tc', TIER_C[t]); s.querySelector('.tier').innerHTML = w ? Array.from({ length: 5 }, (_, k) => `<i class="${k < Math.max(1, t) ? 'on' : ''}"></i>`).join('') : ''; } });
        lastSlots = sk;
      }
      const A = g.ammo; if (A) {   // what the gun holds, and how far the hands are with loading it
        if (A.n !== amN || A.M !== amM || A.vein !== amV) { amN = A.n; amM = A.M; amV = A.vein; amEl.innerHTML = A.vein ? 'BLOOD' : `${A.n}<i> / ${A.M}</i>`; amEl.classList.toggle('vein', A.vein); amEl.classList.toggle('low', !A.vein && A.n <= A.M / 4); amBar.style.width = `${Math.round(A.n / A.M * 100)}%`; }
        const on = A.k >= 0; sty(rlEl, 'opacity', on ? 1 : 0); if (on) { sty(rlBar, 'transform', `scaleX(${A.k.toFixed(2)})`); cls(rlEl, 'jam', A.jam); cls(rlEl, 'mark', A.mark); }
      }
      // timer + difficulty
      const t = Math.floor(run.t); txt(timeEl, `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`);
      if (g.labelIdx !== lastLabel) { labEl.textContent = g.label.replace(/\b\w/g, (c) => c.toUpperCase()).replace(/\B\w+/g, (w) => w.toLowerCase()); lastLabel = g.labelIdx; }
      // a candle for every place on the road: lit once you are done there, the one you stand in burns low. A new circle starts in the dark
      if (g.road && (g.road.n !== roadN || g.road.at !== roadAt)) { if (g.road.n !== roadN) cands.innerHTML = CANDLE.repeat(g.road.n); roadN = g.road.n; roadAt = g.road.at; [...cands.children].forEach((x, i) => { x.classList.toggle('on', i <= roadAt); x.classList.toggle('cur', i === roadAt); }); }
      txt(subEl, `${run.tested ? 'TRIAL, NOTHING COUNTS · ' : ''}STAGE ${run.stage + 1} · FOES HP ×${mobHpMul(run.mobLevel).toFixed(1)} · DMG ×${mobDmgMul(run.mobLevel).toFixed(1)}`);   // what the night has grown to, in plain numbers
      if (run.kills !== lastKills) { killsN.textContent = run.kills; if (run.kills > lastKills && lastKills >= 0 && performance.now() - (this._kb ?? 0) > 160) { this._kb = performance.now(); killsEl.classList.remove('bump'); void killsEl.offsetWidth; killsEl.classList.add('bump'); } lastKills = run.kills; }
      // hitmarker
      if (hmGo && --hmGo === 0) hm.classList.add('go');
      hmT = Math.max(0, hmT - dt); sty(hm, 'opacity', hmT > 0 ? 1 : 0);
      // damage numbers
      for (const n of dns) {
        if (!n.m) continue;
        n.t += dt;
        if (n.t > 0.9) { sty(n.el, 'display', 'none'); byMob.delete(n.m); n.m = null; continue; }
        if (n.m.active && n.m.state !== 'dead') { n.x = n.m.x; n.z = n.m.z; }
        const p = g.project(n.x, n.y + n.t * 0.6, n.z);
        if (!p.vis) { sty(n.el, 'display', 'none'); continue; }
        txt(n.el, fmtNum(n.sum)); cls(n.el, 'crit', n.crit); sty(n.el, 'display', 'block');
        sty(n.el, 'transform', `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-50%)`); n.el.style.opacity = (n.t < 0.5 ? 0.85 : 0.85 * (1 - (n.t - 0.5) / 0.4)).toFixed(2);
      }
      if (dbg.classList.contains('on')) dbg.textContent = g.debugText();
    },
  };
}
