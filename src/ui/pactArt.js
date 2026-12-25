// The pictures behind pactIcon(): one rule per sign, so a sign costs no request until it is on the screen.
import { assetUrl } from '../core/assets.js';
import crowns from '../assets/pacts/crowns.webp';
import glass from '../assets/pacts/glass.webp';
import legion from '../assets/pacts/legion.webp';
import powder from '../assets/pacts/powder.webp';
import gallop from '../assets/pacts/gallop.webp';
import thirst from '../assets/pacts/thirst.webp';
import avarice from '../assets/pacts/avarice.webp';
import martyr from '../assets/pacts/martyr.webp';
import witch from '../assets/pacts/witch.webp';
import omenist from '../assets/pacts/omenist.webp';
import hubris from '../assets/pacts/hubris.webp';
import scholar from '../assets/pacts/scholar.webp';
import eclipse from '../assets/pacts/eclipse.webp';
import titans from '../assets/pacts/titans.webp';
import beggar from '../assets/pacts/beggar.webp';
import borrowed from '../assets/pacts/borrowed.webp';
const ART = { crowns, glass, legion, powder, gallop, thirst, avarice, martyr, witch, omenist, hubris, scholar, eclipse, titans, beggar, borrowed };
const st = document.createElement('style'); document.head.appendChild(st);
st.textContent = `.pic[class*=pact-]{display:inline-block;background-size:cover;background-position:center}
.deal{display:flex;flex-wrap:wrap;gap:3px 6px}.deal u,.deal s{text-decoration:none;font:700 clamp(11px,1.9vh,13px)/1.25 'Cinzel',Georgia,serif;letter-spacing:.03em;padding:2px 6px;border-left:2px solid}.deal u{color:#f0cd84;border-color:#d8a040;background:rgba(150,100,20,.22)}.deal s{color:#ff8a7c;border-color:#c01c2a;background:rgba(130,10,20,.28)}
${Object.entries(ART).map(([k, u]) => `.pact-${k}{background-image:url('${assetUrl(u)}')}`).join('\n')}`;
