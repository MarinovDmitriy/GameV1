// Pictures of the weapons in every coat (tools/skins/thumbs.*): one sheet per place, rows are its guns, columns bare / a / b / c / g / x.
import { GUNS_OF, PLACE_OF } from '../progression/skins.js';
import { wardOf } from '../progression/wardrobe.js';
import vestry from '../assets/skins/t_vestry.webp';
import t_hands from '../assets/skins/t_hands.webp';
import { handsByte } from '../progression/hands.js';
import { assetUrl } from '../core/assets.js';
import monastery from '../assets/skins/t_monastery.webp'; import ossuary from '../assets/skins/t_ossuary.webp'; import cathedral from '../assets/skins/t_cathedral.webp'; import cloister from '../assets/skins/t_cloister.webp';
import hangedwood from '../assets/skins/t_hangedwood.webp'; import foundry from '../assets/skins/t_foundry.webp'; import throne from '../assets/skins/t_throne.webp'; import coven from '../assets/skins/t_coven.webp';
const SHEET = { monastery, ossuary, cathedral, cloister, hangedwood, foundry, throne, coven }, COL = ['', 'a', 'b', 'c', 'g', 'x', 'y'], WIDE = (p) => (p === 'coven' || p === 'monastery' ? 7 : 6), TALL = (p) => Math.max(5, GUNS_OF[p].length);   // the signature weapons have a second Condemned
/** CSS for a box of 320:150 showing the gun, bare or in a coat ('sayo' or 'sayo.c'). */
export function thumbCss(id) { const [gun, k = ''] = id.split('.'), p = PLACE_OF[gun], n = WIDE(p); return `background:url('${assetUrl(SHEET[p])}') ${COL.indexOf(k) * 100 / (n - 1)}% ${GUNS_OF[p].indexOf(gun) * 100 / (TALL(p) - 1)}%/${n * 100}% ${TALL(p) * 100}% no-repeat`; }
/** The same for a coat of the wardrobe ('c.ash'): 6 across, 2 down, in the order of wardrobe.js. */
const COATS = wardOf('coat').map((s) => s.id);
export function coatCss(id) { const i = COATS.indexOf(id); return `background:url('${assetUrl(vestry)}') ${(i % 6) * 20}% ${Math.floor(i / 6) * 100}%/600% 200% no-repeat`; }
/** The severed hands (tools/skins/handshots.py): one to a row, three pictures (hanging, twitching, shut); the last one is tied up in a sack. Box of 200:280. id null: the sack. */
export function handCss(id) { const i = id ? handsByte(id) - 1 : 15; return `background:url('${assetUrl(t_hands)}') 0% ${i * 100 / 15}%/300% 1600% no-repeat`; }
export const warmHands = () => { const i = new Image(); i.src = assetUrl(t_hands); return i.decode?.().catch(() => {}); };
/** Decode the sheets ahead of time, so the first strip does not stutter. */
export const warmThumbs = (places = Object.keys(SHEET)) => Promise.all(places.map((p) => { const i = new Image(); i.src = assetUrl(SHEET[p]); return i.decode?.().catch(() => {}); }));
