// Graphics quality: presets + advanced overrides, persisted with the rest of the settings (settings.gfx).
// Modules read the live values from GFX when they build things (lighting, textures, particles, mobs);
// a change in the menu applies at once where it can (pixel ratio, FPS counter) and from the next area load
// otherwise. Antialiasing needs a page reload (WebGL context attribute). Texture tier also picks which
// asset files the boot preloader downloads (files named *_q1 / *_q2): a higher tier is fetched on demand.
export const PRESETS = {
  low:    { pixelCap: 1,    renderScale: 0.75, lights: 2, particles: 0.35, texQ: 1, aniso: 2,  antialias: false, mobDetail: 0 },
  medium: { pixelCap: 1.25, renderScale: 0.85, lights: 3, particles: 0.65, texQ: 1, aniso: 4,  antialias: true,  mobDetail: 1 },
  high:   { pixelCap: 1.5,  renderScale: 1,    lights: 4, particles: 1,    texQ: 2, aniso: 8,  antialias: true,  mobDetail: 1 },
  ultra:  { pixelCap: 2,    renderScale: 1,    lights: 6, particles: 1.4,  texQ: 2, aniso: 16, antialias: true,  mobDetail: 2 },
};
export const PRESET_IDS = Object.keys(PRESETS);
export const PRESET_NAMES = { low: 'Low', medium: 'Medium', high: 'High', ultra: 'Ultra', custom: 'Custom' };
// advanced rows: key, label, values, formatter
export const ADVANCED = [
  ['pixelCap', 'Pixel Density Cap', [1, 1.25, 1.5, 2], (v) => `${v}×`],
  ['renderScale', 'Render Scale', [0.5, 0.67, 0.75, 0.85, 1], (v) => `${Math.round(v * 100)}%`],
  ['texQ', 'Texture Quality', [1, 2], (v) => (v === 1 ? 'Standard (1K)' : 'High (2K)')],
  ['aniso', 'Texture Filtering', [1, 2, 4, 8, 16], (v) => (v === 1 ? 'Bilinear' : `${v}× Aniso`)],
  ['lights', 'Dynamic Torch Lights', [2, 3, 4, 6, 8], (v) => `${v}`],
  ['particles', 'Particles', [0.35, 0.65, 1, 1.4], (v) => ({ 0.35: 'Low', 0.65: 'Medium', 1: 'High', 1.4: 'Ultra' })[v] ?? v],
  ['mobDetail', 'Monster Detail', [0, 1, 2], (v) => ['Low', 'Medium', 'High'][v]],
  ['antialias', 'Antialiasing (reload)', [false, true], (v) => (v ? 'MSAA' : 'Off')],
];

/** Guess a preset from the device: software GL → low, phones/tablets → medium, else high (ultra is opt-in). */
export function detectPreset(gpu = '', nav = typeof navigator !== 'undefined' ? navigator : {}) {
  if (/swiftshader|llvmpipe|software|basic render|softpipe/i.test(gpu)) return 'low';
  const mobile = nav.userAgentData?.mobile ?? /Android|iPhone|iPad|Mobile/i.test(nav.userAgent ?? '');
  const mem = nav.deviceMemory ?? 8;
  if (mobile || mem <= 4) return 'medium';
  if (/Intel\(R\) (U)?HD|Intel.*Iris|Mali-[GT][0-9]{2}\b|Adreno \(TM\) [3-5]/i.test(gpu)) return 'medium';
  return 'high';
}

export const GFX = { preset: 'high', ...PRESETS.high, fpsCounter: false };

/** Load from settings.gfx (or detect on first run). Returns GFX. */
export function initGfx(settings, gpu) {
  const g = settings.gfx ?? {};
  const preset = g.preset ?? detectPreset(gpu);
  Object.assign(GFX, PRESETS[preset] ?? PRESETS.high, g, { preset });
  if (!settings.gfx) settings.gfx = { preset };
  return GFX;
}
/** Apply a preset (keeps the FPS counter choice). */
export function setPreset(settings, id) {
  Object.assign(GFX, PRESETS[id], { preset: id });
  settings.gfx = { preset: id, fpsCounter: GFX.fpsCounter };
}
/** Change one advanced value → preset becomes 'custom'. */
export function setGfx(settings, key, v) {
  GFX[key] = v;
  if (key !== 'fpsCounter') GFX.preset = 'custom';
  settings.gfx = { ...GFX };
}
