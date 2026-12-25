// The painted seals of the touch screen (tools/touch-icons.mjs + tools/pipeline/py/touch_icons.py). Apart from touch.js, so that its rules can be read without a browser.
import { assetUrl } from '../core/assets.js';
import fire from '../assets/touch/fire.webp';
import use from '../assets/touch/use.webp';
import load from '../assets/touch/load.webp';
import jump from '../assets/touch/jump.webp';
import pause from '../assets/touch/pause.webp';
/** name → address of the picture */
export const touchArt = () => Object.fromEntries(Object.entries({ fire, use, load, jump, pause }).map(([k, v]) => [k, assetUrl(v)]));
