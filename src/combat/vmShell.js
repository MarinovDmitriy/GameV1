// Condemned guns that are not worn over the old model but grew in its place: `shell` in progression/skins.js names one. The nodes of the gun stay (drum, hammer, trigger, magazine),
// so the hands, the recoil and the reload go on working; only what is seen on them changes. The engraving stays, unless the shell has cut the name into itself (named).
import { loadHigan, higanReady, growHigan, makeHiganPair } from './vmHigan.js';
import { loadSeraph, seraphReady, growSeraph } from './vmSeraph.js';
import { loadFurnace, furnaceReady, growFurnace } from './vmFurnace.js';
import { loadSaint, saintReady, growSaint } from './vmSaint.js';
import { loadOvation, ovationReady, growOvation } from './vmOvation.js';
import { loadHeadsman, headsmanReady, growHeadsman, makeHeadsmanPair } from './vmHeadsman.js';

/** node: what every gun of the kind has; grow(gun, which, env) → the meshes it added; pair(env) → what lives between two of them in the hands. */
export const SHELL = { higan: { node: 'cylinder', load: loadHigan, ready: higanReady, grow: growHigan, pair: makeHiganPair },
  headsman: { node: 'cylinder', load: loadHeadsman, ready: headsmanReady, grow: growHeadsman, pair: makeHeadsmanPair, clear: true },
  saint: { node: 'muzzle', load: loadSaint, ready: saintReady, grow: growSaint, named: true },
  furnace: { node: 'muzzle', load: loadFurnace, ready: furnaceReady, grow: growFurnace, named: true },
  seraph: { node: 'mag', load: loadSeraph, ready: seraphReady, grow: growSeraph, named: true },
  ovation: { node: 'mag', load: loadOvation, ready: ovationReady, grow: growOvation, named: true } };
const KEEP = new Set(['goldText']);
/** Puts the shell of the coat s on every gun under root, or takes the old one off. root.userData.side: which of the two a lone pistol is. */
export function shell(root, s) {
  const S = SHELL[s?.shell]; root.userData.wantShell = s?.shell ?? null;
  const old = []; root.traverse((o) => { if (o.userData.shell) old.push(o); else if (o.userData.husked) { o.layers.mask = o.userData.husked; o.userData.husked = 0; } }); for (const o of old) { o.parent.userData.rig = null; o.removeFromParent(); }
  if (!S) return; if (!S.ready()) { S.load().then((k) => { if (k && root.userData.wantShell === s.shell) shell(root, s); }); return; }
  const guns = []; root.traverse((o) => { if (o.name === S.node) guns.push(o.parent); }); let env = null; root.traverse((o) => { if (o.isMesh) env ??= (o.userData.bare ?? o.material).envMap ?? null; });
  guns.forEach((g, i) => { g.traverse((o) => { if (o.isMesh && (S.named || !KEEP.has((o.userData.bare ?? o.material).name))) { o.userData.husked = o.layers.mask; o.layers.mask = 0; }   /* not visible = false: the new parts hang on these nodes */ }); S.grow(g, root.userData.side ?? i % 2, env); });
}
