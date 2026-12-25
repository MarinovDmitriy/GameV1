import { assetUrl } from '../core/assets.js';
import ic_sayo from '../assets/icons/sayo.png';
import ic_katana from '../assets/icons/katana.png';
import ic_shotgun from '../assets/icons/shotgun.png';
import ic_vesper from '../assets/icons/vesper.png';
import ic_absolver from '../assets/icons/absolver.png';
import ic_reaper from '../assets/icons/reaper.png';
import ic_smg from '../assets/icons/smg.png';
import ic_rifle from '../assets/icons/rifle.png';
import ic_waveblade from '../assets/icons/waveblade.png';
import ic_skullmg from '../assets/icons/skullmg.png';
import ic_midwife from '../assets/icons/midwife.png';
import ic_sunday from '../assets/icons/sunday.png';
import ic_widow from '../assets/icons/widow.png';
import ic_locust from '../assets/icons/locust.png';
import ic_butcher from '../assets/icons/butcher.png';
import ic_martyr from '../assets/icons/martyr.png';
import ic_pallbearer from '../assets/icons/pallbearer.png';
import ic_digger from '../assets/icons/digger.png';
import ic_autodafe from '../assets/icons/autodafe.png';
import ic_stormcrow from '../assets/icons/stormcrow.png';
import ic_doomsday from '../assets/icons/doomsday.png';
import ic_victoria from '../assets/icons/victoria.png';
import ic_sayonara from '../assets/icons/sayonara.png';
import ic_maul from '../assets/icons/maul.png';
import ic_crossbow from '../assets/icons/crossbow.png';
import ic_censer from '../assets/icons/censer.png';
import ic_runecannon from '../assets/icons/runecannon.png';
import ic_daggers from '../assets/icons/daggers.png';
import ic_twinkatana from '../assets/icons/twinkatana.png';
import ic_unburied from '../assets/icons/unburied.png';
import ic_nocturne from '../assets/icons/nocturne.png';
import ic_organ from '../assets/icons/organ.png';
import ic_hexnail from '../assets/icons/hexnail.png';
import ic_carillon from '../assets/icons/carillon.png';
import ic_flail from '../assets/icons/flail.png';
import ic_chakram from '../assets/icons/chakram.png';
import ic_harpoon from '../assets/icons/harpoon.png';
import ic_cinder from '../assets/icons/cinder.png';
import ic_rail from '../assets/icons/rail.png';
import ic_beam from '../assets/icons/beam.png';
// HUD artwork: shared SVG defs, level sigil, weapon silhouettes, skill seals, candles, flourishes.
// All inline SVG so it scales crisply; fills use the shared gradients (#hg*) defined once in DEFS.

export const DEFS = `<svg width="0" height="0" style="position:absolute"><defs>
<linearGradient id="hgGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6e2a8"/><stop offset=".45" stop-color="#c79a4e"/><stop offset="1" stop-color="#6e4a1e"/></linearGradient>
<linearGradient id="hgGoldH" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="140" y2="0"><stop offset="0" stop-color="#6e4a1e"/><stop offset=".5" stop-color="#f3dc9c"/><stop offset="1" stop-color="#6e4a1e"/></linearGradient>
<linearGradient id="hgBone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4eadb"/><stop offset=".6" stop-color="#c9b89e"/><stop offset="1" stop-color="#7d6c58"/></linearGradient>
<linearGradient id="hgIron" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a4044"/><stop offset=".5" stop-color="#211b1e"/><stop offset="1" stop-color="#0c090a"/></linearGradient>
<linearGradient id="hgBlood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff4a52"/><stop offset=".4" stop-color="#b01020"/><stop offset="1" stop-color="#4a020a"/></linearGradient>
<radialGradient id="hgCore" cx="50%" cy="45%" r="55%"><stop offset="0" stop-color="#7a0a16"/><stop offset=".55" stop-color="#2a0307"/><stop offset="1" stop-color="#080203"/></radialGradient>
<filter id="hgGlow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<path id="hgRunePath" d="M60,60 m-47,0 a47,47 0 1,1 94,0 a47,47 0 1,1 -94,0"/>
</defs></svg>`;

// Level sigil: rotating runic ring, XP arc (gold), pulsing blood core. The number sits in an HTML span on top.
export const SIGIL = `<svg viewBox="0 0 120 120" class="sig">
<circle cx="60" cy="60" r="57" fill="#0b0708" stroke="url(#hgGold)" stroke-width="1.6"/>
<circle cx="60" cy="60" r="53" fill="none" stroke="#3b2a1a" stroke-width=".8"/>
<g class="runes"><text font-size="7.4" letter-spacing="2.2" fill="#b8955a" opacity=".85"><textPath href="#hgRunePath">✠ MEMENTO MORI ✠ SANGUIS ✠ ULTIMA HORA ✠ NULLA SALUS ✠</textPath></text></g>
<circle cx="60" cy="60" r="41" fill="none" stroke="#1c1210" stroke-width="5"/>
<circle class="xparc" cx="60" cy="60" r="41" fill="none" stroke="url(#hgGold)" stroke-width="3.2" stroke-linecap="round" transform="rotate(-90 60 60)" stroke-dasharray="257.6" stroke-dashoffset="257.6" filter="url(#hgGlow)"/>
<circle class="core" cx="60" cy="60" r="35" fill="url(#hgCore)" stroke="#5b4430" stroke-width="1"/>
<g fill="url(#hgGold)"><path d="M60 0l3 6-3 6-3-6z"/><path d="M60 108l3 6-3 6-3-6z"/><path d="M0 60l6-3 6 3-6 3z"/><path d="M108 60l6-3 6 3-6 3z"/></g>
</svg>`;

export const SKULL = `<svg viewBox="0 0 100 100"><path fill="url(#hgBone)" d="M50 6C27 6 12 23 12 44c0 12 5 21 13 26v12c0 4 3 7 7 7h6v-9h6v9h12v-9h6v9h6c4 0 7-3 7-7V70c8-5 13-14 13-26C88 23 73 6 50 6zM33 59a10 10 0 1 1 0-20 10 10 0 0 1 0 20zm34 0a10 10 0 1 1 0-20 10 10 0 0 1 0 20z"/><path fill="#8e0e1c" d="M46 63h8l-4 9z"/><circle cx="33" cy="49" r="3.4" fill="#d0142a" class="eyeL"/><circle cx="67" cy="49" r="3.4" fill="#d0142a" class="eyeR"/></svg>`;

// thin gold flourish (mirrored with CSS transform for the other side)
export const FLOURISH = `<svg viewBox="0 0 140 24" class="fl"><path d="M2 12h96" stroke="url(#hgGoldH)" stroke-width="1.3" fill="none"/><path d="M30 9.5h56M30 14.5h56" stroke="#6e4a1e" stroke-width=".6" fill="none"/>
<path d="M98 12c10 0 14-8 22-8 6 0 8 4 4 7-3 2-6 0-5-2M98 12c10 0 14 8 22 8 6 0 8-4 4-7-3-2-6 0-5 2" stroke="#c79a4e" stroke-width="1.2" fill="none"/>
<path d="M60 12l5-4 5 4-5 4z" fill="url(#hgGold)"/><circle cx="40" cy="12" r="1.6" fill="#c79a4e"/><circle cx="132" cy="12" r="2.4" fill="#8e0e1c" stroke="#c79a4e" stroke-width=".8"/></svg>`;

export const CANDLE = `<svg viewBox="0 0 16 34" class="cdl"><g class="flame"><path d="M8 1C11 6 12 9 12 11.5 12 14 10.2 16 8 16S4 14 4 11.5C4 9 5 6 8 1z" fill="#ffb347"/><path d="M8 6c1.6 3 2 4.6 2 6 0 1.3-.9 2.4-2 2.4S6 13.3 6 12c0-1.4.4-3 2-6z" fill="#fff1c4"/></g>
<path d="M8 15.5v3" stroke="#2a1a10" stroke-width="1.2"/><path d="M4 18.5h8v13H4z" fill="url(#hgBone)"/><path d="M4 18.5c1 2 2 2.6 2 5" stroke="#d9c8ac" stroke-width="1.2" fill="none"/><path d="M1.5 31.5h13v2.5h-13z" fill="url(#hgGold)"/></svg>`;

// ---- skill seals (filled bone silhouettes, read at a glance)
export const SKILL = {
  // dash: a hooded runner lunging forward, two fading afterimages and speed streaks
  dash: `<svg viewBox="0 0 100 100"><g fill="url(#hgBone)">
<g opacity=".22" transform="translate(-26 0)"><circle cx="62" cy="22" r="8"/><path d="M58 31l14 4 10 14-6 3-9-10-6 14 12 10 4 22h-8l-5-17-12-8-8 14-16 7-3-7 13-6 9-20-6 2-7 11-6-3 9-15z"/></g>
<g opacity=".45" transform="translate(-13 0)"><circle cx="62" cy="22" r="8"/><path d="M58 31l14 4 10 14-6 3-9-10-6 14 12 10 4 22h-8l-5-17-12-8-8 14-16 7-3-7 13-6 9-20-6 2-7 11-6-3 9-15z"/></g>
<circle cx="62" cy="22" r="8"/><path d="M58 31l14 4 10 14-6 3-9-10-6 14 12 10 4 22h-8l-5-17-12-8-8 14-16 7-3-7 13-6 9-20-6 2-7 11-6-3 9-15z"/></g>
<g stroke="#c8142a" stroke-width="2.4" stroke-linecap="round"><path d="M6 40h18M2 52h20M8 64h16"/></g></svg>`,
  // vampiric wave: a bat with spread wings over a falling blood drop, the drop sends out ripples
  wave: `<svg viewBox="0 0 100 100"><g fill="none" stroke="#c8142a" stroke-width="2.2" opacity=".85"><path d="M22 84q28 12 56 0"/><path d="M12 76q38 18 76 0" opacity=".55"/></g>
<path fill="url(#hgBone)" d="M50 30c-3 0-5-3-6-6l-2 4c-6-6-16-8-26-4 6 2 9 6 9 11-5-1-10 1-13 5 7 0 12 3 14 8 3-4 8-6 14-5 2 3 6 5 10 5s8-2 10-5c6-1 11 1 14 5 2-5 7-8 14-8-3-4-8-6-13-5 0-5 3-9 9-11-10-4-20-2-26 4l-2-4c-1 3-3 6-6 6z"/>
<circle cx="46" cy="34" r="1.3" fill="#d0142a"/><circle cx="54" cy="34" r="1.3" fill="#d0142a"/>
<path fill="url(#hgBlood)" d="M50 52c5 8 8 13 8 17a8 8 0 0 1-16 0c0-4 3-9 8-17z"/><path d="M47 66c0 2 1 4 3 4" stroke="#ffb0b0" stroke-width="1.4" fill="none" opacity=".7"/></svg>`,
  // sandevistan: half living face, half skull, inside a ring of clock ticks
  sande: `<svg viewBox="0 0 100 100"><g stroke="#b8955a" stroke-width="2" opacity=".7">${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, r1 = 45, r2 = i % 3 ? 41 : 38; return `<path d="M${50 + Math.sin(a) * r1} ${50 - Math.cos(a) * r1}L${50 + Math.sin(a) * r2} ${50 - Math.cos(a) * r2}"/>`; }).join('')}</g>
<path fill="#d8c3a6" d="M50 16c-14 0-23 11-23 25 0 9 2 15 5 20 2 4 3 8 4 12 2 6 7 10 14 10z"/>
<path fill="url(#hgBone)" d="M50 16c14 0 23 11 23 25 0 8-2 13-5 17v9c0 3-2 5-5 5h-2v-5h-3v6h-4v-6h-3v6h-1z"/>
<path fill="#1a0a0c" d="M58 38c3-2 9-2 11 1 1 4-1 8-6 8-4 0-6-3-5-9zM50 50l3 7h-3z"/>
<circle cx="63" cy="42" r="2" fill="#d0142a"/>
<path fill="#3a2418" d="M36 40c2-2 7-2 9 0-2 3-7 3-9 0z"/><circle cx="40.5" cy="40" r="1.6" fill="#0b0607"/>
<path d="M38 36c2-2 6-2 8-1" stroke="#3a2418" stroke-width="1.6" fill="none"/><path d="M42 64c2 1 5 1 8 0" stroke="#7a2a24" stroke-width="2" fill="none"/>
<path d="M50 14v72" stroke="#c8142a" stroke-width="1.4" stroke-dasharray="3 3"/></svg>`,
  // inventory: a buckled leather satchel
  inv: `<svg viewBox="0 0 100 100"><path d="M34 30c0-12 32-12 32 0" stroke="#b8955a" stroke-width="5" fill="none"/>
<path fill="url(#hgBone)" d="M18 34h64l-4 50c0 3-2 5-5 5H27c-3 0-5-2-5-5z"/><path fill="#a8916f" d="M18 34h64l-2 18c-10 6-50 6-60 0z"/>
<rect x="43" y="46" width="14" height="14" rx="2" fill="none" stroke="url(#hgGold)" stroke-width="3"/><path d="M50 50v14" stroke="#6e4a1e" stroke-width="3"/>
<path d="M26 74h48" stroke="#7d6c58" stroke-width="1.5" stroke-dasharray="3 3"/></svg>`,
};

// ---- weapon icons: side-view outline of each weapon's own model (tools/icons.mjs + tools/icons_outline.py),
// used as a CSS mask so the UI tints them (bone at rest, gold when equipped)
const ICONS = { unburied: ic_unburied, midwife: ic_midwife, sunday: ic_sunday, widow: ic_widow, locust: ic_locust, butcher: ic_butcher, martyr: ic_martyr, pallbearer: ic_pallbearer, digger: ic_digger, autodafe: ic_autodafe, stormcrow: ic_stormcrow, doomsday: ic_doomsday, reaper: ic_reaper, absolver: ic_absolver, vesper: ic_vesper, hexnail: ic_hexnail, carillon: ic_carillon, flail: ic_flail, chakram: ic_chakram, harpoon: ic_harpoon, cinder: ic_cinder, rail: ic_rail, beam: ic_beam, sayo: ic_sayo, katana: ic_katana, shotgun: ic_shotgun, smg: ic_smg, rifle: ic_rifle, waveblade: ic_waveblade, skullmg: ic_skullmg, victoria: ic_victoria, sayonara: ic_sayonara, maul: ic_maul, crossbow: ic_crossbow, censer: ic_censer, runecannon: ic_runecannon, daggers: ic_daggers, twinkatana: ic_twinkatana, nocturne: ic_nocturne, organ: ic_organ };
export const weaponIconUrl = (id) => assetUrl(ICONS[id] ?? ICONS.sayo);
export function weaponSvg(id) {
  return `<i class="wsil wico" style="--ico:url('${weaponIconUrl(id)}')"></i>`;
}
