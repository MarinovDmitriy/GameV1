// Crosshair styles (SVG, 32x32 viewBox, centered at 16,16). Black outline via CSS drop-shadow.
export const XH_STYLES = {
  cross:     '<path d="M16 5v7M16 20v7M5 16h7M20 16h7" stroke-width="2"/>',
  dot:       '<circle cx="16" cy="16" r="2.2" stroke="none" fill="currentColor"/>',
  crossdot:  '<path d="M16 6v6M16 20v6M6 16h6M20 16h6" stroke-width="2"/><circle cx="16" cy="16" r="1.4" stroke="none" fill="currentColor"/>',
  circle:    '<circle cx="16" cy="16" r="8" fill="none" stroke-width="1.6"/>',
  circledot: '<circle cx="16" cy="16" r="9" fill="none" stroke-width="1.4"/><circle cx="16" cy="16" r="1.6" stroke="none" fill="currentColor"/>',
  chevron:   '<path d="M9 13l7 6 7-6" fill="none" stroke-width="2.2" stroke-linejoin="round"/>',
  diamond:   '<path d="M16 9l7 7-7 7-7-7z" fill="none" stroke-width="1.8"/><circle cx="16" cy="16" r="1.2" stroke="none" fill="currentColor"/>',
  sigil:     '<circle cx="16" cy="16" r="7" fill="none" stroke-width="1.3"/><path d="M16 3v5M16 24v5M3 16h5M24 16h5" stroke-width="1.8"/><circle cx="16" cy="16" r="1.2" stroke="none" fill="currentColor"/>',
  fangs:     '<path d="M8 8l5 5M24 8l-5 5M8 24l5-5M24 24l-5-5" stroke-width="2.2" stroke-linecap="round"/>',
};
export const XH_NAMES = { cross: 'Cross', dot: 'Dot', crossdot: 'Cross + Dot', circle: 'Ring', circledot: 'Ring + Dot', chevron: 'Chevron', diamond: 'Diamond', sigil: 'Sigil', fangs: 'Fangs' };
export const XH_COLORS = { bone: '#f0e6d6', blood: '#ff2a3a', ember: '#ffb02e', spectral: '#3ff0e0', venom: '#7dff4a', arcane: '#c35cff', white: '#ffffff' };
export const XH_COLOR_NAMES = { bone: 'Bone', blood: 'Blood', ember: 'Ember', spectral: 'Spectral', venom: 'Venom', arcane: 'Arcane', white: 'White' };
export function crosshairSvg(style, color, size) {
  const px = Math.round(32 * size);
  return `<svg width="${px}" height="${px}" viewBox="0 0 32 32" style="color:${XH_COLORS[color] ?? color};filter:drop-shadow(0 0 1px #000) drop-shadow(0 0 1px #000)" stroke="currentColor" fill="none">${XH_STYLES[style] ?? XH_STYLES.cross}</svg>`;
}
