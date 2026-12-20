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

// ---- weapon silhouettes (viewBox 0 0 120 44), bone fill + a few darker detail lines
const D = (d) => `<path class="dl" d="${d}"/>`;
const W = {
  revolver: `<path d="M30 11h28l3 3h50v6H62l-2 3H46l-3 3h-5l-11 16H15l13-19z"/><path d="M40 12h17v12H40z"/>${D('M44 14v8M49 14v8M53 14v8M36 26c0 5 6 6 8 1')}`,
  katana: `<path d="M5 31h25l1-2h2l1 2 2 0C60 28 92 20 116 7l1 2C96 25 64 34 34 36h-1l-1 2h-2l-1-2H5z"/>${D('M8 31l3 5M14 31l3 5M20 31l3 5M26 31l3 5')}<ellipse cx="32" cy="33.5" rx="2.2" ry="5"/>`,
  shotgun: `<path d="M3 30l24-9h10v-6h78v4H70v3h45v4H52v4H38l-6 5H22L8 37z"/>${D('M44 26h16M44 15v10')}`,
  smg: `<path d="M18 14h70v7h22v4H88v5H60l-3 14h-9l3-14h-7l-7 9h-8l5-11H18z"/>${D('M24 18h30M64 17v6')}`,
  rifle: `<path d="M2 26l20-7h16v-5h12v-4h30v4H50v5h66v4H72v3h-6v10h-6V26H42l-6 6H24L6 34z"/><path d="M52 6h26v4H52z"/>${D('M56 6v4M72 6v4M30 22h20')}`,
  waveblade: `<path d="M4 33h22l3-3h3C58 27 88 18 117 5c-6 9-14 14-22 17 3 2 4 4 2 5-6-1-9 0-13 2 2 2 2 4 0 5-6-1-10 0-14 1 1 2 0 3-2 4-12-1-25 0-36 1h-3l-3-3H4z"/>${D('M8 33v4M14 33v4M20 33v4')}`,
  skullmg: `<path d="M24 16h70v6h20v5H94v4H66l-4 12h-9l3-12H40l-6 8h-9l5-10h-6z"/><circle cx="22" cy="20" r="11"/>${D('M17 18a2.5 2.5 0 1 0 .1 0M26 18a2.5 2.5 0 1 0 .1 0M20 26h4')}`,
  flamer: `<path d="M10 22h62l8-5h26l8-4v18l-8-4H80l-8-5H62v6H48l-4 14h-9l3-14H10z"/><rect x="18" y="8" width="34" height="12" rx="6"/>${D('M26 9v10M36 9v10M46 9v10')}`,
  victoria: `<path d="M2 27l22-8h16v-5h14v-3h62v5H56v4h58v4H76l-4 3h-6v9h-7V27H46l-7 6H26L6 35z"/><path d="M58 6h30v5H58z"/>${D('M30 22c6-3 12 3 18 0M80 20c4 2 8 2 12 0M60 6l4 5M84 6l-4 5')}`,
  sayonara: `<g transform="translate(-6 -5) scale(.88)"><path d="M30 11h28l3 3h50v6H62l-2 3H46l-3 3h-5l-11 16H15l13-19z"/></g><g transform="translate(14 9) scale(.88)"><path d="M30 11h28l3 3h50v6H62l-2 3H46l-3 3h-5l-11 16H15l13-19z"/></g>`,
  maul: `<path d="M8 40l60-26 3 5-60 26z"/><path d="M64 4h30l6 6v22l-6 6H64l-4-4V8z"/>${D('M66 12h30M66 30h30M80 6v32')}`,
  crossbow: `<path d="M4 24h80l6-3h8v8h-8l-6-3H40l-4 12h-8l3-12H4z"/><path d="M84 2c10 8 14 14 14 20s-4 12-14 20l-3-2c8-7 11-12 11-18s-3-11-11-18z"/>${D('M86 4l2 36M40 23h40')}`,
  censer: `<path d="M6 8h20v4H6z"/><path d="M26 10c14 2 22 6 30 12" stroke="#c9b89e" stroke-width="2" fill="none" stroke-dasharray="3 2"/><circle cx="72" cy="28" r="13"/><path d="M66 14h12l-2 4h-8z"/>${D('M64 26a2 2 0 1 0 .1 0M72 32a2 2 0 1 0 .1 0M80 25a2 2 0 1 0 .1 0')}<path d="M80 18c6-6 10-6 14-2M84 24c6-4 12-2 16 2" stroke="#8a7a66" stroke-width="2" fill="none" opacity=".6"/>`,
  runecannon: `<path d="M8 18h80l10-4h16v16H98l-10-4H58l-4 14H44l3-14H8z"/>${D('M30 18v8M44 18v8M70 18v8M100 15v14')}<circle cx="18" cy="22" r="6" fill="#8e0e1c"/>`,
  daggers: `<g transform="rotate(-22 60 22)"><path d="M14 20h16l2-4h2l2 4h70l-6 4H36l-2 4h-2l-2-4H14z"/></g><g transform="rotate(22 60 22)"><path d="M14 20h16l2-4h2l2 4h70l-6 4H36l-2 4h-2l-2-4H14z"/></g>`,
  twinkatana: `<g transform="rotate(-14 60 22)"><path d="M5 31h25l1-2h2l1 2 2 0C60 28 92 20 116 7l1 2C96 25 64 34 34 36h-1l-1 2h-2l-1-2H5z"/></g><g transform="translate(0 44) scale(1 -1) rotate(-14 60 22)"><path d="M5 31h25l1-2h2l1 2 2 0C60 28 92 20 116 7l1 2C96 25 64 34 34 36h-1l-1 2h-2l-1-2H5z"/></g>`,
  nocturne: `<path d="M4 20h22v4H4z"/><path d="M26 10h4v24h-4z"/><path d="M30 18h76l12 4-12 4H30z"/><circle cx="4" cy="22" r="4"/>${D('M34 22h70')}`,
  organ: `<path d="M8 12h84v4H8zM8 18h96v4H8zM8 24h90v4H8z"/><path d="M8 10h22v22H8z"/><path d="M20 32h12l-4 10h-8z"/>${D('M14 12v18M24 12v18')}`,
};
const KIND = { sayo: 'revolver', katana: 'katana', shotgun: 'shotgun', smg: 'smg', rifle: 'rifle', waveblade: 'waveblade', skullmg: 'skullmg', flamer: 'flamer',
  victoria: 'victoria', sayonara: 'sayonara', maul: 'maul', crossbow: 'crossbow', censer: 'censer', runecannon: 'runecannon', daggers: 'daggers', twinkatana: 'twinkatana',
  nocturne: 'nocturne', organ: 'organ' };
export function weaponSvg(id, def) {
  const k = KIND[id] ?? (def?.kind === 'melee' ? 'katana' : 'rifle');
  return `<svg viewBox="0 0 120 44" class="wsil">${W[k]}</svg>`;
}
