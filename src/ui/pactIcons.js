// The sign of a bargain: a small painted scene (tools/pipeline/py/pacts_ink.py). Only the class name here, so that the rules can be read without a browser; the pictures come with pactArt.js.
export const PACT_ICON_IDS = 'crowns glass legion powder gallop thirst avarice martyr witch omenist hubris scholar eclipse titans beggar borrowed'.split(' ');
export const pactIcon = (id) => `<i class="pic pact-${id}"></i>`;
/** What it gives and what it takes, one short line each. */
export const pactDeal = (P) => `<div class="deal">${P.plus.map((t) => `<u>${t}</u>`).join('')}${P.minus.map((t) => `<s>${t}</s>`).join('')}</div>`;
