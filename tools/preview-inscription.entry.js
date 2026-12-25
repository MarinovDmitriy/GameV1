// What is written over the view, for tools/preview-inscription.mjs.
import { makeInscription } from '../src/ui/inscription.js';
const root = document.createElement('div'); root.style.cssText = 'position:absolute;inset:0'; document.body.appendChild(root); const I = window.I = makeInscription(root); let T = 0;
window.__play = (id, seed, calm) => { T = 0; I.play(id, !!calm, seed); };
window.__to = (t) => { let ms = 0, worst = 0; while (T < t - 1e-6) { const d = Math.min(1 / 60, t - T), a = performance.now(); I.update(d); const e = performance.now() - a; ms += e; worst = Math.max(worst, e); T += d; } return [ms, worst]; };
