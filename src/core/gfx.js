// Graphics quality: presets + advanced overrides, persisted with the rest of the settings (settings.gfx).
// Modules read the live values from GFX when they build things (lighting, textures, particles, mobs);
// a change in the menu applies at once where it can (pixel ratio, FPS counter) and from the next area load
// otherwise. Antialiasing needs a page reload (WebGL context attribute). Texture tier also picks which
// asset files the boot preloader downloads (files named *_q1 / *_q2): a higher tier is fetched on demand.
export const PRESETS = {
  // phone: the browser kills a tab near 1 GB, and a chip that renders 120 FPS throttles within minutes
  // sharp edges cost it little (tile GPUs do MSAA almost for free); what kills it is texture memory and heavy materials
  // bare: whatever it takes. Everything that can be given up is given up, except edges
  bare:   { pixelCap: 1,    renderScale: 1,    lights: 2, particles: 0.35, texQ: 1, aniso: 1,  antialias: true,  mobDetail: 0, worldRes: 1, mobTex: 128, gunTex: 128, texMax: 128, maxMobs: 90, fpsCap: 60, surface: 0, shade: 0, models: 0.25, hudFx: 0 },
  phone:  { pixelCap: 1.5,  renderScale: 1,    lights: 2, particles: 0.35, texQ: 1, aniso: 4,  antialias: true,  mobDetail: 0, worldRes: 1, mobTex: 512, gunTex: 512, texMax: 512, maxMobs: 130, fpsCap: 60, surface: 0, shade: 0, models: 0.5, hudFx: 0 },
  // potato: the place and the creatures give up everything; guns, hands, their movement and the effects keep all they have
  potato: { pixelCap: 1.5,  renderScale: 1,    lights: 2, particles: 1,    texQ: 1, aniso: 2,  antialias: true,  mobDetail: 0, worldRes: 0.5, mobTex: 256, gunTex: 4096, texMax: 128, maxMobs: 180, fpsCap: 0, surface: 0, shade: 0, models: 0.25, hudFx: 1 },
  // competitive: plain textures and flat materials, but native sharpness and smooth edges
  sharp:  { pixelCap: 2,    renderScale: 1,    lights: 2, particles: 0.35, texQ: 1, aniso: 4,  antialias: true,  mobDetail: 0, worldRes: 1, mobTex: 256, gunTex: 256, texMax: 256, maxMobs: 180, fpsCap: 0, surface: 0, shade: 0, models: 0.5, hudFx: 0 },
  low:    { pixelCap: 1,    renderScale: 0.75, lights: 2, particles: 0.35, texQ: 1, aniso: 2,  antialias: false, mobDetail: 0, worldRes: 1, mobTex: 1024, gunTex: 1024, texMax: 1024, maxMobs: 260, fpsCap: 0, surface: 0, shade: 0, models: 0.5, hudFx: 0 },
  medium: { pixelCap: 1.25, renderScale: 0.85, lights: 3, particles: 0.65, texQ: 1, aniso: 4,  antialias: true,  mobDetail: 1, worldRes: 1, mobTex: 1024, gunTex: 1024, texMax: 1024, maxMobs: 260, fpsCap: 0, surface: 1, shade: 1, models: 1, hudFx: 1 },
  high:   { pixelCap: 1.5,  renderScale: 1,    lights: 4, particles: 1,    texQ: 2, aniso: 8,  antialias: true,  mobDetail: 1, worldRes: 1, mobTex: 4096, gunTex: 4096, texMax: 4096, maxMobs: 260, fpsCap: 0, surface: 1, shade: 1, models: 1, hudFx: 1 },
  ultra:  { pixelCap: 2,    renderScale: 1,    lights: 6, particles: 1.4,  texQ: 2, aniso: 16, antialias: true,  mobDetail: 2, worldRes: 1, mobTex: 4096, gunTex: 4096, texMax: 4096, maxMobs: 260, fpsCap: 0, surface: 1, shade: 1, models: 1, hudFx: 1 },
};
export const PRESET_IDS = Object.keys(PRESETS);
export const PRESET_NAMES = { bare: 'Bare Bones', phone: 'Phone', potato: 'Potato, Fine Guns', sharp: 'Competitive', low: 'Low', medium: 'Medium', high: 'High', ultra: 'Ultra', custom: 'Custom' };
// advanced rows: key, label, values, formatter, and the heading of a new group
const TEXN = (v) => ({ 64: 'None', 128: 'Bare', 256: 'Minimal', 512: 'Low', 1024: 'Medium', 4096: 'Full' })[v] ?? `${v} px`;
export const ADVANCED = [
  ['worldRes', 'Resolution', [0.25, 0.33, 0.5, 0.67, 0.75, 0.85, 1], (v) => `${Math.round(v * 100)}%`, 'Map & Monsters'],
  ['texMax', 'Map Textures', [64, 128, 256, 512, 1024, 4096], TEXN],
  ['mobTex', 'Monster Textures', [64, 128, 256, 512, 1024, 4096], TEXN],
  ['models', 'Map Models', [0.25, 0.5, 1], (v) => ({ 0.25: 'Minimal', 0.5: 'Reduced', 1: 'Full' })[v] ?? v],
  ['mobDetail', 'Monster Models', [0, 1, 2], (v) => ['Low', 'Medium', 'High'][v]],
  ['surface', 'Map Surfaces', [0, 1], (v) => (v ? 'Relief & Gloss' : 'Plain')],
  ['shade', 'Light', [0, 1], (v) => (v ? 'Every Pixel' : 'Painted on the Map')],
  ['lights', 'Torch Lights', [2, 3, 4, 6, 8], (v) => `${v}`],
  ['aniso', 'Texture Filtering', [1, 2, 4, 8, 16], (v) => (v === 1 ? 'Bilinear' : `${v}× Aniso`)],
  ['texQ', 'Monster Texture Files', [1, 2], (v) => (v === 1 ? '1K' : '2K')],
  ['maxMobs', 'Monsters at Once', [90, 130, 180, 260], (v) => `${v}`],
  ['gunTex', 'Textures', [64, 128, 256, 512, 1024, 4096], TEXN, 'Guns, Hands & Effects'],
  ['particles', 'Particles', [0.35, 0.65, 1, 1.4], (v) => ({ 0.35: 'Low', 0.65: 'Medium', 1: 'High', 1.4: 'Ultra' })[v] ?? v],
  ['hudFx', 'Interface Effects', [0, 1], (v) => (v ? 'Living' : 'Still')],
  ['pixelCap', 'Sharpness (Pixel Density)', [0.75, 1, 1.25, 1.5, 2, 3], (v) => `${v}×`, 'Whole Picture'],
  ['renderScale', 'Render Scale', [0.5, 0.67, 0.75, 0.85, 1], (v) => `${Math.round(v * 100)}%`],
  ['antialias', 'Antialiasing', [false, true], (v) => (v ? 'MSAA' : 'Off')],
  ['fpsCap', 'FPS Limit', [0, 30, 60, 90, 120], (v) => (v ? `${v}` : 'Off')],
];

export const isMobile = (nav = typeof navigator !== 'undefined' ? navigator : {}) => nav.userAgentData?.mobile ?? /Android|iPhone|iPad|Mobile/i.test(nav.userAgent ?? '');
/** Guess a preset from the device: software GL → low, phones/tablets → phone, else high (ultra is opt-in). */
export function detectPreset(gpu = '', nav = typeof navigator !== 'undefined' ? navigator : {}) {
  if (/swiftshader|llvmpipe|software|basic render|softpipe/i.test(gpu)) return 'low';
  if (isMobile(nav)) return 'phone';
  const mem = nav.deviceMemory ?? 8;
  if (mem <= 4) return 'medium';
  if (/Intel\(R\) (U)?HD|Intel.*Iris|Mali-[GT][0-9]{2}\b|Adreno \(TM\) [3-5]/i.test(gpu)) return 'medium';
  return 'high';
}

/** Is antialiasing on for these saved settings? Needed before initGfx: it is a WebGL context attribute. */
export function wantsAA(settings) { const g = settings.gfx; if (!g) return true; return (PRESETS[g.preset] ?? {}).antialias ?? g.antialias ?? true; }
export const GFX = { preset: 'high', ...PRESETS.high, fpsCounter: false };

/** Load from settings.gfx (or detect on first run). Returns GFX. */
export function initGfx(settings, gpu) {
  // phones that were given Medium automatically (before 0.17) move to the Phone preset; a preset picked by hand stays
  if (settings.gfx?.preset === 'medium' && !settings.gfx.picked && isMobile()) settings.gfx = { ...settings.gfx, preset: 'phone' };
  const g = settings.gfx ?? {};
  const preset = g.preset ?? detectPreset(gpu);
  if (g.texMax && !g.gunTex) { g.gunTex = g.texMax; g.mobTex ??= g.texMax; }   // a mix saved when there was one limit for every texture
  Object.assign(GFX, PRESETS[preset] ?? (isMobile() ? PRESETS.phone : PRESETS.high), g, { preset });
  if (isMobile()) GFX.gunTex = Math.min(GFX.gunTex, 1024);   // guns at full size are more than the memory of a phone
  if (!settings.gfx) settings.gfx = { preset };
  return GFX;
}
/** Apply a preset (keeps the FPS counter choice). */
export function setPreset(settings, id) {
  Object.assign(GFX, PRESETS[id], { preset: id }); if (isMobile()) GFX.gunTex = Math.min(GFX.gunTex, 1024);
  settings.gfx = { preset: id, picked: true, fpsCounter: GFX.fpsCounter };
}
/** Change one advanced value → preset becomes 'custom'. */
export function setGfx(settings, key, v) {
  GFX[key] = v;
  if (key !== 'fpsCounter') GFX.preset = 'custom';
  settings.gfx = { ...GFX };
}
