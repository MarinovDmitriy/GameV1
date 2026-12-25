// Coats of The Unburied. Not a print over the blade: each one is another matter, and the smith's own engraving, edge and cloth stay where they are
// (read back out of the sword's texture) and turn into something that belongs to it.
import { SKIN } from './vmTime.js';
const HEAD = `
  uniform float uScTime, uScKill;
  vec2 scH(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
  // distance to the nearest wall between cells, and a number for the cell
  vec3 scCells(vec2 x) { vec2 n = floor(x), f = fract(x), mr, mg; float md = 8.0; vec2 id;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), r = g + scH(n + g) - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = g; id = n + g; } }
    float e = 8.0; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = mg + vec2(float(i), float(j)), r = g + scH(n + g) - f; if (dot(mr - r, mr - r) > 1e-5) e = min(e, dot(0.5 * (mr + r), normalize(r - mr))); }
    return vec3(e, scH(id)); }`;
// what every coat knows: gold (the engraving and the fittings), cloth, steel (the bare edge), lum; P: the place on the sword, g: grunge
const READ = `
  vec3 scC = diffuseColor.rgb, scGlow = vec3(0.0); float scBump = 0.0; {
  float lum = dot(scC, vec3(0.3, 0.59, 0.11)), hot = max(scC.r, max(scC.g, scC.b)), cold = min(scC.r, min(scC.g, scC.b)), sat = (hot - cold) / (hot + 1e-4);
  float cloth = smoothstep(0.012, 0.05, scC.r - 1.3 * scC.g) * smoothstep(0.55, 0.85, scC.b / (scC.g + 1e-4)) * (1.0 - smoothstep(0.35, 0.7, metalnessFactor)), gold = smoothstep(0.05, 0.22, lum) * smoothstep(0.25, 0.5, sat) * (1.0 - cloth), steel = smoothstep(0.10, 0.35, lum) * (1.0 - smoothstep(0.2, 0.45, sat));
  vec2 P = vec2(vNP.z, vNP.x + 0.63 * vNP.y); vec3 g = texture2D(uGrunge, P * 1.7).rgb, gf = texture2D(uGrunge, P.yx * 7.0 + 0.2).rgb; vec2 warp = (g.rb - 0.5) * 0.05; float px = length(fwidth(P)), skew = smoothstep(0.12, 0.38, fwidth(P.y) / (length(fwidth(vNP)) + 1e-6));   // skew: on the round grip the picture would be pulled into stripes, there it fades`;
const COATS = {
  // Candle Soot: it lay in the fire. Charcoal split into scales, ash on the backs, and in the cracks it has not gone out.
  soot: `
    vec3 a = scCells((P + warp) * vec2(34.0, 62.0)), b = scCells((P - warp) * vec2(75.0, 110.0)); float far = smoothstep(0.004, 0.02, px), crack = 1.0 - smoothstep(0.01, 0.085, a.x), hair = (1.0 - smoothstep(0.02, 0.16, b.x)) * (1.0 - far);
    crack *= skew * (1.0 - 0.8 * gold); hair *= skew * (1.0 - gold); float ash = smoothstep(0.45, 0.8, g.b * 0.6 + a.y * 0.5) * (1.0 - crack), burn = smoothstep(0.42, 0.72, g.r * 0.7 + 0.35 * sin(P.x * 5.0 + 1.0) * 0.5 + 0.22);
    diffuseColor.rgb = mix(vec3(0.016, 0.013, 0.012) * (0.7 + 0.9 * a.z), vec3(0.17, 0.155, 0.145), ash * 0.38 + 0.5 * steel); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.34, 0.135, 0.05), gold * 0.85); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.022, 0.018) * (0.6 + g.b), cloth); diffuseColor.rgb *= 1.0 - 0.75 * max(crack, 0.5 * hair) * (1.0 - cloth);
    metalnessFactor = 0.25 + 0.6 * max(steel, gold) * (1.0 - ash); roughnessFactor = mix(0.72, 0.42, max(steel, gold)) + 0.2 * ash; scBump = -crack * 1.0 - 0.5 * hair;
    float breath = 0.55 + 0.45 * sin(uScTime * 1.3 + P.x * 9.0 + a.y * 5.0); scGlow = vec3(1.0, 0.24, 0.035) * (crack + 0.10 * gold) * burn * (1.0 - cloth) * (0.55 * breath + 1.1 * uScKill);`,
  // Bone Lime: cut out of something that lived. Fibres along the blade, pores, the engraving is carved into it and full of old dirt.
  bone: `
    float fib = texture2D(uGrunge, vec2(P.x * 0.55, P.y * 9.0) + warp).g, fib2 = texture2D(uGrunge, vec2(P.x * 1.3, P.y * 21.0)).b; vec3 b = scCells(P * vec2(120.0, 170.0)); float far = smoothstep(0.003, 0.014, px), pore = (1.0 - smoothstep(0.10, 0.30, length(b.yz - 0.5) * 0.4 + b.x)) * smoothstep(0.5, 0.75, g.b) * (1.0 - far);
    float old = smoothstep(0.2, 0.8, g.r * 0.6 + 0.45 * g.b + 0.45 * smoothstep(-0.5, 0.0, P.x)); vec3 ivory = mix(vec3(0.40, 0.33, 0.215), vec3(0.135, 0.08, 0.04), old); ivory *= 0.72 + 0.5 * fib2 * (0.5 + 0.5 * fib);
    float carved = max(gold, 0.0), crack = (1.0 - smoothstep(0.0, 0.035, scCells((P + warp * 2.0) * vec2(7.0, 26.0)).x)) * smoothstep(0.45, 0.7, g.b);
    diffuseColor.rgb = mix(ivory, vec3(0.47, 0.40, 0.28), steel * 0.6); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.030, 0.013, 0.008), max(carved * 0.93, max(pore * 0.7, crack * 0.85))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.15, 0.012, 0.012) * (0.5 + g.b), cloth);
    metalnessFactor = 0.0; roughnessFactor = clamp(0.40 + 0.25 * fib2 + 0.3 * carved - 0.12 * steel, 0.2, 1.0); scBump = -1.2 * carved - pore - 1.3 * crack + 0.25 * fib2;`,
  // Name Scratched Out: black glass, and something violet far below the surface. The engraving is silver now; across it somebody has torn the name away.
  glass: `
    vec3 V = normalize(vViewPosition); vec3 N0 = normalize(vNormal); float fr = pow(1.0 - abs(dot(V, N0)), 2.2); vec2 deep = P + V.xy * 0.035; vec3 a = scCells((deep + warp * 1.6) * vec2(9.0, 17.0)), d = scCells((P + V.xy * 0.07 - warp) * vec2(17.0, 30.0));
    float vein = pow(1.0 - smoothstep(0.0, 0.085, a.x), 2.0) * skew * smoothstep(0.35, 0.7, g.b + 0.25 * a.y), vein2 = pow(1.0 - smoothstep(0.0, 0.08, d.x), 2.0) * skew, cloud = smoothstep(0.35, 0.8, texture2D(uGrunge, deep * 2.3).b), drift = 0.6 + 0.4 * sin(uScTime * 0.7 + P.x * 7.0 + a.y * 6.0);
    vec2 sP = mat2(0.94, 0.34, -0.34, 0.94) * vec2(P.x, P.y); float row = sP.x * 34.0, scr = 1.0 - smoothstep(0.05, 0.16, abs(fract(row + 0.35 * gf.r) - 0.5) - 0.06 * scH(vec2(floor(row), 3.0)).x); scr *= smoothstep(0.35, 0.6, scH(vec2(floor(row), 1.0)).x) * smoothstep(-0.62, -0.5, P.x) * (1.0 - smoothstep(-0.30, -0.18, P.x)) * smoothstep(0.25, 0.55, gf.g + 0.4);
    diffuseColor.rgb = vec3(0.010, 0.007, 0.016) + vec3(0.05, 0.012, 0.10) * cloud; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.44, 0.42, 0.50), gold * 0.8 * (1.0 - scr)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.27, 0.38), steel * 0.45); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.26, 0.24, 0.30), scr * 0.7); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.045, 0.014, 0.07) * (0.5 + g.b), cloth);
    metalnessFactor = max(gold * 0.95, steel * 0.5) * (1.0 - scr); roughnessFactor = mix(0.10, 0.34, gold) + 0.45 * scr + 0.5 * cloth + 0.10 * g.b; scBump = 0.5 * gold - 1.4 * scr;
    scGlow = vec3(0.20, 0.035, 0.44) * (1.0 - gold) * (1.0 - 0.9 * steel) * (1.0 - cloth) * (1.0 - 0.8 * scr) * ((vein * 0.75 + vein2 * 0.22) * drift * (1.0 + 1.6 * uScKill) + 0.03 * cloud + 0.05 * fr);`,
};
const made = new Map();
/** The sword's material m made of `kind` (skins.js: matter). */
export function swordCoat(m, s) {
  const k = `${m.uuid}|${s.matter}`; if (made.has(k)) return made.get(k); const c = m.clone(); made.set(k, c); c.userData = { ...m.userData, skin: s.id }; c.clearcoat = { soot: 0, bone: 0.25, glass: 1 }[s.matter]; c.clearcoatRoughness = s.matter === 'glass' ? 0.06 : 0.35; c.emissiveMap = null;
  c.onBeforeCompile = (sh, r) => {
    m.onBeforeCompile.call(c, sh, r); if (!sh.fragmentShader.includes('float nBlood = 0.0;')) return; sh.uniforms.uScTime = SKIN.time; sh.uniforms.uScKill = SKIN.kill;
    sh.fragmentShader = sh.fragmentShader.replace('varying vec3 vNP;', `varying vec3 vNP;${HEAD}`).replace('float nBlood = 0.0;', `float nBlood = 0.0;${READ}${COATS[s.matter]} }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 vp = -vViewPosition, sX = dFdx(vp), sY = dFdy(vp), r1 = cross(sY, normal), r2 = cross(normal, sX); float dt2 = dot(sX, r1) * faceDirection, amp = 0.0011 * length(sX) / (length(dFdx(vNP)) + 1e-7) * (1.0 - nBlood * 0.7);
        vec3 gr = sign(dt2) * (dFdx(scBump) * r1 + dFdy(scBump) * r2) * amp; normal = normalize(abs(dt2) * normal - gr); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += scGlow * (1.0 - 0.8 * nBlood);');
  };
  c.customProgramCacheKey = () => `coat-${s.matter}-` + m.customProgramCacheKey.call(m); return c;
}
