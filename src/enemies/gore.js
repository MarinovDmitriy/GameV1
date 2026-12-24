// What the bosses have been through (v0.31): grime in the hollows, blood soaked up from the hands, feet, mouth and hems, runs down the body,
// open wounds. Computed on the rest pose (vObj metres / vH height; vAn.x angle round the bone, .y along it, .z body part), so it sticks to the
// skin while the body moves. uGore: x = blood, y = grime, z = wounds, w = seed (0 0 0 = untouched).
export const GORE_HEAD = `
uniform vec4 uGore; float gBlood = 0.0, gWound = 0.0;
void goreAt(inout vec3 col) {
  if (uGore.x + uGore.y + uGore.z <= 0.0) return;
  vec3 q = vObj / vH + uGore.w; float y = vObj.y / vH, part = floor(vAn.z + 0.5);
  float a = vnoise(q * 9.0), b = vnoise(q * 27.0 + 5.1), c = vnoise(q * 71.0 + 9.7);
  // grime: heavier toward the floor, thick in the low spots of the noise
  float gr = clamp(uGore.y * (0.55 * smoothstep(0.62, 0.25, a * 0.65 + b * 0.35) + 0.45 * smoothstep(0.55, 0.0, y) * (0.4 + b)), 0.0, 0.9);
  float l = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(0.055, 0.038, 0.030) * (0.5 + l * 2.2), gr);
  // blood: soaked from the extremities up, a broken front; long runs that fall straight down the rest pose
  float ext = part > 3.5 && part < 4.5 ? 1.0 : part > 0.5 && part < 2.5 ? smoothstep(0.35, 1.05, vAn.y) : 0.0;
  float mouth = part > 2.5 && part < 3.5 ? step(0.0, vObj.z) * smoothstep(0.07, 0.0, abs(vObj.x) / vH) : 0.0;
  float hem = smoothstep(0.16, 0.0, y) * 0.8;
  float soak = max(max(ext, mouth * 0.75), hem) + (a - 0.5) * 0.9 + (b - 0.5) * 0.45;
  float runs = vnoise(vec3(q.x * 58.0, q.y * 3.2, q.z * 58.0)), src = vnoise(vec3(q.x * 9.0, q.y * 4.0 + 7.0, q.z * 9.0));
  float drip = smoothstep(0.66, 0.74, runs + (c - 0.5) * 0.10) * smoothstep(0.50, 0.66, src);
  float spat = smoothstep(0.80, 0.86, vnoise(q * 44.0 + 2.2)) * smoothstep(0.45, 0.7, a);
  gBlood = clamp(uGore.x * max(max(smoothstep(0.46, 0.60, soak), drip), spat * 0.9), 0.0, 1.0);
  col = mix(col, mix(vec3(0.062, 0.0025, 0.004), vec3(0.018, 0.001, 0.001), smoothstep(0.35, 0.8, b)), gBlood * 0.93);
  // wounds: short splits with a raw lip, only on flesh
  if (uGore.z > 0.0 && part < 3.5) {
    float w = cellEdge(q * vec3(13.0, 7.0, 13.0) + (b - 0.5) * 0.5), m = smoothstep(0.60, 0.72, vnoise(q * 7.0 + 31.0)) * uGore.z;
    gWound = (1.0 - smoothstep(0.03, 0.085, w)) * m; float lip = (1.0 - smoothstep(0.09, 0.20, w)) * m;
    col = mix(col, vec3(0.12, 0.010, 0.010), lip * 0.75); col = mix(col, vec3(0.022, 0.0, 0.001), gWound); gBlood = max(gBlood, lip * 0.8);
  }
}
`;
export const GORE_MAP = '\n  goreAt(diffuseColor.rgb);';
export const GORE_ROUGH = '\n  roughnessFactor = mix(roughnessFactor, 0.20 + 0.25 * vnoise(vObj * 9.0), gBlood * 0.85);';
export const GORE_METAL = '\n  metalnessFactor *= 1.0 - gBlood * 0.8;';

// blood, grime, wounds, seed; edge = how much of the old outline glow is left
export const GORE = {
  penitent: [0.9, 0.7, 0.55, 1.3, 0.30], unlit: [0.6, 0.95, 1.0, 2.1, 0.12], bellwarden: [0.95, 0.85, 0, 3.4, 0.25], bishop: [0.8, 0.45, 0, 4.2, 0.35],
  verdigris: [0.45, 0.8, 0.7, 5.5, 0.30], matriarch: [0.75, 0.7, 0.5, 6.1, 0.35], choir: [0.95, 0.5, 0.35, 7.7, 0.35], moths: [0.5, 0.7, 0, 8.3, 0.35], stalker: [0.7, 0.85, 0, 9.9, 0.35], herald: [0.7, 0.5, 0, 10.4, 0.40],
  sixfold: [1.0, 0.7, 0.75, 11.2, 0.4], stag: [0.5, 0.4, 0.35, 12.6, 0.5], widow: [0.7, 0.5, 0, 13.8, 0.5], count: [0.9, 0.35, 0, 14.5, 0.5], horn: [0.8, 0.5, 0.6, 15.9, 0.5],
  wing: [0.7, 0.35, 0.35, 16.3, 0.5], duke: [0.85, 0.5, 0.7, 17.7, 0.5], clutch: [0.7, 0.6, 0.5, 18.2, 0.5], hunter: [1.0, 0.95, 0.4, 19.6, 0.4], tyrant: [0.85, 0.5, 0.4, 20.8, 0.5],
};
