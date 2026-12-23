// Display fonts shipped with the game (no CDN): Cinzel (Roman capitals, numerals, titles) + Cormorant Garamond (body, italics).
import cinzel from '../assets/fonts/cinzel.woff2';
import corm from '../assets/fonts/cormorant.woff2';
import cormI from '../assets/fonts/cormorant-i.woff2';
import eater from '../assets/fonts/eater.woff2';   // SIL OFL, eater-OFL.txt
import { assetUrl } from '../core/assets.js';

export const SERIF = "'Cinzel', Georgia, 'Times New Roman', serif";
export const BOOK = "'Cormorant Garamond', Georgia, serif";
export const GORE = "'Eater', 'Cinzel', Georgia, serif";   // horror titles only: capitals, 16 px and up
export function loadFonts() {
  if (typeof FontFace === 'undefined' || !document.fonts) return;
  for (const [fam, url, d] of [['Eater', eater, {}], ['Cinzel', cinzel, { weight: '400 900' }], ['Cormorant Garamond', corm, { weight: '300 700' }], ['Cormorant Garamond', cormI, { weight: '300 700', style: 'italic' }]]) {
    const f = new FontFace(fam, `url(${assetUrl(url)}) format('woff2')`, d);
    document.fonts.add(f); f.load().catch(() => {});
  }
}
