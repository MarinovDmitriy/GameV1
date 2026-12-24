// Nothing in this game flashes white (the players asked: it hurts the eyes). Every colour that is drawn as light goes through here:
// the hue stays, the brightness is capped, and what was white or cream turns into a dull ember.
export const DUSK = { cap: 0.17, small: 0.34 };   // relative luminance (linear) of big shapes / of sparks and thin lines
/** In place on a THREE.Color (linear). */
export function dusk(c, cap = DUSK.cap) {
  const hi = Math.max(c.r, c.g, c.b), lo = Math.min(c.r, c.g, c.b); if (hi <= 0) return c;
  const pale = Math.max(0, Math.min(1, (lo / hi - 0.25) / 0.4)); if (pale && c.r >= c.b) { c.g *= 1 - 0.5 * pale; c.b *= 1 - 0.68 * pale; }   // cream, bone, white → ember; cold colours stay cold
  const Y = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; if (Y > cap) { const k = cap / Y; c.r *= k; c.g *= k; c.b *= k; } return c;
}
