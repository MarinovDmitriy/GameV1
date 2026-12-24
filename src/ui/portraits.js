// Who is at the door: the hunter as the patients would draw them, one plate per coat (tools/skins/summons.*). Left half: it holds. Right half: it does not.
import { assetUrl } from '../core/assets.js';
import { WARDROBE, GRADE } from '../progression/wardrobe.js';
import bare from '../assets/summons/bare.webp'; import ash from '../assets/summons/ash.webp'; import moss from '../assets/summons/moss.webp'; import butcher from '../assets/summons/butcher.webp'; import plague from '../assets/summons/plague.webp';
import widow from '../assets/summons/widow.webp'; import rope from '../assets/summons/rope.webp'; import sexton from '../assets/summons/sexton.webp'; import tithe from '../assets/summons/tithe.webp'; import murder from '../assets/summons/murder.webp';
import saint from '../assets/summons/saint.webp'; import morning from '../assets/summons/morning.webp'; import forest from '../assets/summons/forest.webp';
const PLATE = { bare, ash, moss, butcher, plague, widow, rope, sexton, tithe, murder, saint, morning, forest };
export const PORTRAIT_CSS = `
.plate{position:relative;width:clamp(140px,50vh,380px);height:clamp(140px,50vh,380px);flex:none;animation:plShake 3.1s steps(1) infinite}
.plate i{position:absolute;inset:0;background-size:200% 100%;background-repeat:no-repeat}.plate i+i{background-position:100% 0;animation:plMad 3.1s steps(1) infinite}
.plate.last{animation-duration:1.9s}.plate.last i+i{animation-duration:1.9s}
@keyframes plMad{0%,100%{opacity:0}37%{opacity:1}40%{opacity:0}43%{opacity:1}52%{opacity:0}81%{opacity:1}83%{opacity:0}}
@keyframes plShake{0%,100%{transform:none}37%{transform:translate(-3px,2px) rotate(-1.6deg) scale(1.05)}40%{transform:none}43%{transform:translate(3px,-2px) rotate(1.4deg) scale(1.08)}47%{transform:translate(-2px,-1px) rotate(-1deg) scale(1.06)}52%{transform:rotate(.5deg)}81%{transform:translate(2px,3px) rotate(2deg) scale(1.04)}83%{transform:none}}`;
/** coat: 'c.ash' as it came over the wire; anything unknown is the bare hunter. */
export function plateHtml(coat) { const s = WARDROBE[coat], id = s?.kind === 'coat' ? s.id.slice(2) : 'bare', u = `background-image:url('${assetUrl(PLATE[id])}')`; return `<div class="plate ${s?.r ?? ''}"><i style="${u}"></i><i style="${u}"></i></div>`; }
export function coatLine(coat) { const s = WARDROBE[coat]; return s?.kind === 'coat' ? `wears <b style="color:${GRADE[s.r].c}">${s.name}</b>` : ''; }
