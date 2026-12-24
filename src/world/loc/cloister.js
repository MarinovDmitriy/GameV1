// IV. THE FROZEN CLOISTER — a snowbound court open to the stars, ringed by a raised cloister walk: real arcades
// (clustered piers, twin colonnettes, tracery), rib vaults painted with the star map, a snow-laden lean-to roof.
// In the middle the astronomers' great armillary turns above a fountain that froze in mid-fall, four stone kings round
// it. North-east a churchyard on a hill, north-west dead oaks round a frozen mere, south-west the round observatory with
// its telescope, south-east the necropolis. Everything under the constellations the monks drew.
// Levels: court 0 (snow hills up to 3 m, 0.25 m tiers) · cloister walk 1.0 · fountain dais 1.0 · observatory 2.5
import * as THREE from 'three';
import { M, parts, prep } from './kit.js';
import { pbrMaterial, applyOverlay } from '../pbr.js';
import { artMaterials, env, std, skyDome, moon } from './common.js';
import { ATLAS, bannerTex, canvas, tex, glowTex, fbm } from './art.js';
import { hill, snowMaterial } from './terrain.js';
import { stamp } from '../glbProps.js';
import { lightPools } from './dressing.js';
import { makeRng } from '../../core/rng.js';
import * as P from './props.js';

const L = 66, WALL = 78, WALK = 1.0, NB = 16, BW = (2 * L) / NB, CAP = 4.7, TOP = 10.2;   // arcade line, wall face, walk height, bays per side, bay width, capital top, arcade wall top

// World-projected masonry needs flat facets: on smooth-shaded curves the projection axis flips between vertices and smears.
const facet = (g) => { const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); return n; };
// Metre UVs for ribs: `along` metres on one axis, the girth mirrored on the other so no seam shows.
const metreUV = (g, along, girth) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, Math.abs(uv.getY(i) - 0.5) * girth, uv.getX(i) * along); return g; };

export function buildCloister(kit, H) {
  const rng = kit.rng;
  const e = env(kit, { sky: '#1a2a4a', ground: '#141a24', spot: '#a0d0ff', seed: 12 });
  const art = artMaterials(kit, 'cloister', { env: e, frescoGlow: 0.62, frescoTint: 0xc8d4f0, reliefTint: 0xe0d8cc, seed: 17 });
  const snowO = { type: 'snow', amount: 1 };
  const mats = {
    floor: pbrMaterial('cloif', { color: 0xa29e98, worldUV: true, breakup: 0.25, normalScale: 1.1, overlay: { type: 'snow', amount: 0.75 } }),
    walk: pbrMaterial('floor', { color: 0xa09a90, worldUV: true, breakup: 0.2 }),
    wall: pbrMaterial('slate', { color: 0xaca69c, worldUV: true, breakup: 0.2 }),
    pier: pbrMaterial('slab', { color: 0xc0bcb4, worldUV: true, normalScale: 0.6 }),
    col: pbrMaterial('floor', { color: 0xc8c6c0, normalScale: 0.7 }),   // turned shafts and ribs: own metre UVs, never world-projected
    arch: pbrMaterial('slab', { color: 0xb2aea6, worldUV: true, breakup: 0.15, overlay: snowO }),
    dark: pbrMaterial('slab', { color: 0x8a867f, worldUV: true, overlay: snowO }),
    slab: pbrMaterial('slab', { color: 0x9c9891, worldUV: true, breakup: 0.15, overlay: snowO }),
    wood: pbrMaterial('wood', { color: 0x6a645c, worldUV: true, overlay: { type: 'snow', amount: 0.8 } }),
    iron: std({ color: 0x262a30, metalness: 0.8, roughness: 0.45, envMap: e, flatShading: true }),
    gold: std({ color: 0xe0c070, metalness: 1, roughness: 0.28, envMap: e, envMapIntensity: 2.2, emissive: 0x3a2c0c }),
    bronze: std({ color: 0xa08858, metalness: 0.9, roughness: 0.4, envMap: e, envMapIntensity: 1.6, emissive: 0x161006 }),
    stone: Object.assign(pbrMaterial('slab', { color: 0xb0aca5, worldUV: true, overlay: snowO }), { flatShading: true }),
    bone: std({ color: 0xc8c0a8, roughness: 0.85 }),
    wax: std({ color: 0xe0d8c8, roughness: 0.9, emissive: 0x2a1a08 }),
    ice: std({ color: 0x9ad0ff, roughness: 0.12, metalness: 0.1, envMap: e, envMapIntensity: 1.8, emissive: 0x143c66, transparent: true, opacity: 0.82, flatShading: true }),
    lamp: new THREE.MeshBasicMaterial({ color: 0xffce86 }),
    snow: snowMaterial({ color: 0xb2b8c4, shade: 0x7c889f }),
    relief: art.relief, frieze: art.frieze,
  };
  for (const [k, c] of [['wall', 0x20160e], ['pier', 0x12151d], ['walk', 0x15100b], ['arch', 0x171a22], ['col', 0x13161e], ['slab', 0x0f1218], ['dark', 0x0f1218], ['stone', 0x12151d], ['floor', 0x08090c]]) mats[k].emissive = new THREE.Color(c);   // moonlight bouncing off the snow into the walk
  art.relief.emissive = art.frieze.emissive = new THREE.Color(0x121520);
  kit.late(mats.snow, mats.floor, mats.walk, mats.wall, art.fresco);
  const inst = (mat, geo, ms) => { if (!ms.length) return null; const im = new THREE.InstancedMesh(geo, mat, ms.length); ms.forEach((m, i) => im.setMatrixAt(i, m)); im.frustumCulled = false; kit.obj(im); return im; };
  // stamp a scanned prop and let the snow settle on it
  const snowy = (k, ms, opt, amount = 0.9, gain = 1) => {
    const n0 = kit.group.children.length; if (!stamp(kit, k, ms, opt)) return false;
    for (const o of kit.group.children.slice(n0)) { o.material.color.multiplyScalar(gain); o.material.onBeforeCompile = (sh) => applyOverlay(sh, { type: 'snow', amount }); o.material.customProgramCacheKey = () => 'glbsnow' + amount; }
    return true;
  };
  const deck = (cx, cz, w, d, h, mat = mats.slab) => { kit.add(mat, new THREE.BoxGeometry(w, h, d), M(cx, h / 2, cz)); kit.box(cx, cz, w, d, h); };

  // ------------------------------------------------------------------ sky: moon, stars, the constellations of the star map
  const sky = skyDome(kit, { top: '#04070f', horizon: '#1c2c50', moonEl: -1, clouds: 'rgba(46,60,98,0.4)', stars: 2600, seed: 31 });
  {
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 } },
      vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
      fragmentShader: /* glsl */`varying vec3 vD; uniform float uT;
        float h( vec3 p ) { return fract( sin( dot( p, vec3( 127.1, 311.7, 74.7 ) ) ) * 43758.5453 ); }
        float n( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
          return mix( mix( mix( h( i ), h( i + vec3( 1, 0, 0 ) ), f.x ), mix( h( i + vec3( 0, 1, 0 ) ), h( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( h( i + vec3( 0, 0, 1 ) ), h( i + vec3( 1, 0, 1 ) ), f.x ), mix( h( i + vec3( 0, 1, 1 ) ), h( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }
        float fb( vec3 p ) { return n( p ) * 0.5 + n( p * 2.1 ) * 0.27 + n( p * 4.3 ) * 0.15 + n( p * 9.0 ) * 0.08; }
        void main() { vec3 d = normalize( vD ); if ( d.y < 0.0 ) discard;
          float b = dot( d, normalize( vec3( 0.62, 0.34, 0.5 ) ) ) + ( fb( d * 3.0 ) - 0.5 ) * 0.22, core = exp( - b * b * 26.0 ), dust = smoothstep( 0.38, 0.62, fb( d * 6.0 + 4.0 ) );
          vec3 c = mix( vec3( 0.10, 0.14, 0.27 ), vec3( 0.25, 0.25, 0.28 ), core ) * core * ( 0.3 + 0.7 * dust ) * 0.5;
          float a = atan( d.x, -d.z ), w = fb( vec3( a * 1.6, uT * 0.03, 2.0 ) ), base = 0.16 + w * 0.42 + 0.05 * sin( a * 5.0 + uT * 0.05 );
          float ray = 0.55 + 0.45 * n( vec3( a * 26.0, uT * 0.12, 7.0 ) ), cur = smoothstep( base - 0.05, base + 0.02, d.y ) * exp( - max( 0.0, d.y - base ) * 6.5 ) * smoothstep( 1.9, 0.5, abs( a ) );
          c += mix( vec3( 0.07, 0.36, 0.36 ), vec3( 0.13, 0.12, 0.42 ), clamp( ( d.y - base ) * 3.2, 0.0, 1.0 ) ) * cur * ray * 0.32;
          gl_FragColor = vec4( c * smoothstep( 0.0, 0.14, d.y ), 1.0 );
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    const veil = new THREE.Mesh(new THREE.SphereGeometry(195, 32, 20), m), t0 = performance.now(); veil.renderOrder = -10; veil.frustumCulled = false; veil.onBeforeRender = () => { m.uniforms.uT.value = (performance.now() - t0) / 1000; }; sky.add(veil);
  }
  moon(kit, sky, [-0.45, 0.62, 0.4], { color: 0xe8eeff, glow: 0x9ab8ff, size: 10, glowSize: 80 });
  {
    const r2 = makeRng(77), P0 = [], C0 = [], LN = [], dir = (az, el, r = 185) => [Math.cos(el) * Math.sin(az) * r, Math.sin(el) * r, Math.cos(el) * Math.cos(az) * r];
    const star = (p, b) => { P0.push(...p); const t = r2.next(); C0.push(b * (0.75 + 0.25 * t), b * 0.88, b * (1.0 - 0.2 * t)); };
    for (let k = 0; k < 420; k++) star(dir(r2.next() * 6.283, Math.asin(0.08 + 0.92 * r2.next())), r2.range(0.25, 0.8));
    for (let c = 0; c < 13; c++) {   // chains of bright stars joined by hairlines
      const az = c / 13 * 6.283 + r2.range(-0.15, 0.15), el = r2.range(0.35, 0.95), pts = []; let a = az, h = el;
      for (let k = 0, n = r2.int(5, 8); k < n; k++) { pts.push(dir(a, h)); a += r2.range(0.05, 0.16) * (k % 3 === 2 ? -1 : 1); h += r2.range(-0.11, 0.11); }
      pts.forEach((p, k) => { star(p, 1.5); if (k) LN.push(...pts[k - 1], ...p); }); if (c % 2) LN.push(...pts[1], ...pts[pts.length - 1]);
    }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(P0, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(C0, 3));
    const pts = new THREE.Points(sg, new THREE.PointsMaterial({ map: kit.tex(glowTex(0xdfe8ff)), size: 7, sizeAttenuation: false, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(LN, 3));
    const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x8aa8e0, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    for (const o of [pts, lines]) { o.renderOrder = -9; o.frustumCulled = false; sky.add(o); }
  }

  // ------------------------------------------------------------------ the court: snowfield, cleared paths, hills
  const PATH = 3.2;
  {
    const n = 112, S = 2 * (L - 1), g = new THREE.PlaneGeometry(S, S, n, n); g.rotateX(-Math.PI / 2);
    const N = fbm(n + 1, n + 1, 9, 3, makeRng(5)), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), d = Math.min(Math.abs(x), Math.abs(z)) - PATH, dc = Math.hypot(x, z) - 14.6, e0 = Math.min(d, dc);
      const bank = 0.26 * Math.exp(-(((e0 - 1.1) / 0.8) ** 2)) * (0.5 + N[i]);   // shovelled banks along the paths
      p.setY(i, e0 < 0.3 ? -0.06 : -0.16 + N[i] * 0.2 + bank);
    }
    g.computeVertexNormals(); kit.add(mats.snow, g); g.dispose();
    for (const [w, d] of [[2 * PATH, 2 * L], [2 * L, 2 * PATH]]) { const pg = new THREE.PlaneGeometry(w, d); kit.add(mats.floor, pg, M(0, d > w ? 0.0 : 0.004, 0, 0, 1, 1, 1, -Math.PI / 2)); pg.dispose(); }
    const cg = new THREE.CircleGeometry(15, 48); kit.add(mats.floor, cg, M(0, 0.008, 0, 0, 1, 1, 1, -Math.PI / 2)); cg.dispose();
  }
  kit.occupy(0, 0, 17);
  const hs = [], ground = (x, z) => Math.max(0, ...hs.map((f) => f(x, z)));
  const mound = (x, z, r, h, seed) => hs.push(hill(kit, mats.snow, x, z, r, h, { seed, seg: 36 }));
  mound(38, -38, 21, 3.0, 1);   // the churchyard hill
  mound(-55, -55, 10, 2.75, 2); mound(-18, -52, 10.5, 2.5, 3); mound(-55, -18, 10, 2.25, 4);   // round the mere
  mound(56, 57, 7, 1.75, 5); mound(17, 55, 10, 2.25, 6); mound(-15, 56, 9, 2.0, 7); mound(-56, 15, 9, 2.0, 8); mound(55, 15, 10, 2.5, 9); mound(12, -58, 6.5, 1.25, 10); mound(-57, 57, 7, 1.75, 11); mound(21, 21, 6, 1.0, 12);

  // ------------------------------------------------------------------ cloister walk
  // SIDE(o, d): o along the side, d = distance from the court centre; local +z faces the court
  const SIDES = [(o, d) => [o, -d, 0], (o, d) => [-o, d, Math.PI], (o, d) => [-d, -o, Math.PI / 2], (o, d) => [d, o, -Math.PI / 2]];
  for (const s of [-1, 1]) {
    deck(0, s * 72.5, 2 * H, 15, WALK, mats.walk); deck(s * 72.5, 0, 15, 130, WALK, mats.walk);   // 65 → 80
    deck(0, s * 64.55, 130, 0.9, 0.5); deck(s * 64.55, 0, 0.9, 128.2, 0.5);
    kit.add(mats.slab, new THREE.BoxGeometry(131.2, 0.5, 1.6), M(0, WALK - 0.23, s * 65.75)); kit.add(mats.slab, new THREE.BoxGeometry(1.6, 0.5, 131.2), M(s * 65.75, WALK - 0.23, 0));
    kit.box(0, s * (WALL + 1), 2 * H, 2, 14); kit.box(s * (WALL + 1), 0, 2, 2 * H, 14);
    kit.add(mats.wall, new THREE.BoxGeometry(2 * H + 2, 14.6, 2), M(0, 7.3, s * (WALL + 1))); kit.add(mats.wall, new THREE.BoxGeometry(2, 14.6, 2 * WALL), M(s * (WALL + 1), 7.3, 0));
  }
  // one-piece turned columns (base, shaft, capital in a single profile: nothing to come apart)
  const lathe = (pr, seg) => { const g = new THREE.LatheGeometry(pr.map(([r, y]) => new THREE.Vector2(r, y)), seg); return g; };
  const colH = CAP - WALK, turned = (r, h, seg) => turnUV(lathe([[r * 1.75, 0], [r * 1.75, 0.16], [r * 1.5, 0.2], [r * 1.62, 0.3], [r * 1.5, 0.42], [r * 1.15, 0.48], [r * 1.25, 0.56], [r, 0.66], [r * 0.97, h * 0.5], [r * 0.94, h - 0.82], [r * 1.2, h - 0.76], [r * 1.02, h - 0.68], [r * 1.15, h - 0.45], [r * 1.75, h - 0.24], [r * 1.85, h - 0.2]], seg), r);
  // v follows the height, not the profile index
  function turnUV(g, r) { const uv = g.attributes.uv, q = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, Math.abs(uv.getX(i) - 0.5) * 2 * Math.PI * r, q.getY(i)); return g; }
  const slab4 = (g) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.2, uv.getY(i) * 0.25); return g; };
  const twin = parts([[turned(0.17, colH, 10), M(0, 0, -0.3)], [turned(0.17, colH, 10), M(0, 0, 0.3)], [slab4(new THREE.BoxGeometry(0.72, 0.16, 1.3)), M(0, 0.02, 0)], [slab4(new THREE.BoxGeometry(0.72, 0.24, 1.3)), M(0, colH - 0.12, 0)]]);
  const cluster = parts([[turned(0.42, colH, 12)], ...[[0.44, 0], [-0.44, 0], [0, 0.5], [0, -0.5]].map(([x, z]) => [turned(0.16, colH, 8), M(x, 0, z)]), [facet(new THREE.CylinderGeometry(0.95, 1.05, 0.34, 8)), M(0, 0.05, 0, Math.PI / 8)], [slab4(new THREE.BoxGeometry(1.5, 0.26, 1.6)), M(0, colH - 0.13, 0)]]);
  // arcade screens, one bay wide, standing on the capitals: a wide pointed arch / twin lancets under a quatrefoil
  const foil = (cx, cy, r, n = 4) => { const h = new THREE.Path(), k = 48; for (let i = 0; i <= k; i++) { const a = i / k * Math.PI * 2, q = r * (0.72 + 0.28 * Math.abs(Math.cos(a * n / 2))); h[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * q, cy + Math.sin(a) * q); } return h; };
  const sh = TOP - CAP, bw2 = BW / 2;
  const jamb = (Pth, cx, w, rise) => { Pth.lineTo(cx - w, 0); Pth.bezierCurveTo(cx - w, rise * 0.55, cx - w * 0.45, rise * 0.88, cx, rise); Pth.bezierCurveTo(cx + w * 0.45, rise * 0.88, cx + w, rise * 0.55, cx + w, 0); };
  // arches are cut into the outline itself, so nothing bridges the opening at capital height
  const screen = (arches, holes, d = 1.0) => { const s = new THREE.Shape(); s.moveTo(-bw2, 0); for (const [cx, w, r] of arches) jamb(s, cx, w, r); s.lineTo(bw2, 0); s.lineTo(bw2, sh); s.lineTo(-bw2, sh); s.closePath(); s.holes.push(...holes); const g = new THREE.ExtrudeGeometry(s, { depth: d - 0.16, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.08, bevelSegments: 1, curveSegments: 9 }); g.translate(0, 0, -(d - 0.16) / 2); return g; };
  const wide = screen([[0, bw2 - 0.72, 3.9]], [foil(-bw2 + 0.95, 4.25, 0.5, 3), foil(bw2 - 0.95, 4.25, 0.5, 3)]);
  const pair = screen([[-1.99, 1.5, 2.75], [1.99, 1.5, 2.75]], [foil(0, 3.55, 0.95, 4), foil(-2.55, 3.95, 0.42, 3), foil(2.55, 3.95, 0.42, 3)]);
  const rimOf = (cx, w, rise, t) => { const s = new THREE.Shape(); s.moveTo(cx - w - t, 0); s.bezierCurveTo(cx - w - t, (rise + t) * 0.55, cx - (w + t) * 0.45, (rise + t) * 0.88, cx, rise + t); s.bezierCurveTo(cx + (w + t) * 0.45, (rise + t) * 0.88, cx + w + t, (rise + t) * 0.55, cx + w + t, 0); s.lineTo(cx + w, 0); s.bezierCurveTo(cx + w, rise * 0.55, cx + w * 0.45, rise * 0.88, cx, rise); s.bezierCurveTo(cx - w * 0.45, rise * 0.88, cx - w, rise * 0.55, cx - w, 0); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 1.24, bevelEnabled: false, curveSegments: 9 }); g.translate(0, 0, -0.62); return g; };
  const wideR = parts([[rimOf(0, bw2 - 0.82, 3.8, 0.26)]]), pairR = parts([[rimOf(-1.99, 1.4, 2.65, 0.2)], [rimOf(1.99, 1.4, 2.65, 0.2)], [facet(new THREE.TorusGeometry(1.02, 0.11, 6, 26)), M(0, 3.55, 0.5)], [facet(new THREE.TorusGeometry(1.02, 0.11, 6, 26)), M(0, 3.55, -0.5)]]);
  const reliefG = new THREE.PlaneGeometry(4.2, 5.4);
  const I = { wide: [], pair: [], twin: [], cluster: [], butt: [], pin: [], corbel: [], icicle: [], respond: [], lamp: [], rib: [], diag: [], niche: [] };
  const warriors = [], nicheKings = [], bays = [];
  const depth = WALL - L;
  SIDES.forEach((S, side) => {
    const at = (o, y, d) => { const [x, z, yaw] = S(o, d); return [x, y, z, yaw]; };
    for (let i = 0; i < NB; i++) {
      const o = -L + (i + 0.5) * BW, tr = i % 2 === 1 && i !== 7 && i !== 8;   // the paths always meet a wide arch
      I[tr ? 'pair' : 'wide'].push(M(...at(o, CAP, L)));
      if (tr) { I.twin.push(M(...at(o, WALK, L))); const [x, z] = S(o, L); kit.cyl(x, z, 0.48, TOP); }
      bays.push({ side, o, w: BW });
      // wall bay: a relief of the heavens, or a niche with a stone king
      if (i % 3 === 1) { I.niche.push(M(...at(o, WALK, WALL))); nicheKings.push(M(...at(o, WALK + 0.55, WALL - 0.75), 4.3)); const [x, z] = S(o, WALL - 0.8), al = side < 2; kit.box(x, z, al ? 2.6 : 1.8, al ? 1.8 : 2.6, 5.6); for (const s of [-1, 1]) { const c = at(o + s * 1.0, 0, WALL - 1.75); kit.candleSpots.push([c[0], null, c[2]]); } }
      else kit.add(mats.relief, reliefG, M(...at(o, WALK + 3.4, WALL - 0.06)));
      if (i % 2 === 0) { const y = 5.6; I.lamp.push(M(...at(o, y, L + depth / 2))); const [x, z] = S(o, L + depth / 2); kit.torchSpots.push({ x, z, y: y - 0.1, nx: 0, nz: 0, big: true }); }
    }
    for (let i = 0; i <= NB; i++) {
      const o = -L + i * BW, end = i === 0 || i === NB;
      if (!end || side < 2) { I.cluster.push(M(...at(o, WALK, L), end ? 1.35 : 1, 1, end ? 1.35 : 1)); const [x, z] = S(o, L); kit.cyl(x, z, end ? 1.1 : 0.85, TOP); }
      if (!end) { I.butt.push(M(...at(o, CAP, L - 0.75))); I.pin.push(M(...at(o, TOP + 0.35, L - 0.55))); I.rib.push(M(...at(o, 0, L + depth / 2))); }
      else if (side < 2) { I.pin.push(M(...at(o, TOP + 0.35, L), 1.7)); }
      I.respond.push(M(...at(o, WALK, WALL))); { const [x, z] = S(o, WALL - 0.3); kit.cyl(x, z, 0.55, 10); }
    }
    for (let o = -L + 0.6; o < L; o += 1.1) I.corbel.push(M(...at(o, TOP - 0.42, L - 0.62)));
    // icicles along the eave
    for (let k = 0; k < 95; k++) { const o = rng.range(-L, L), l = rng.range(0.3, 1.5) * (0.6 + 0.4 * Math.sin(o * 0.9)); I.icicle.push(M(...at(o, TOP + 0.02, L - 1.02 + rng.range(-0.05, 0.05)), 1, Math.max(0.25, l), 1)); }
    // cornice, frieze, lean-to roof (snow on slate) and its ridge wall
    const len = 2 * L + 2.4; kit.add(mats.arch, new THREE.BoxGeometry(len, 0.35, 1.9), M(...at(0, TOP + 0.17, L - 0.15)));
    const fg = new THREE.PlaneGeometry(2 * WALL, 1.3), uv = fg.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setX(q, uv.getX(q) * 2 * WALL / 5.2); kit.add(mats.frieze, fg, M(...at(0, WALK + 7.1, WALL - 0.05))); fg.dispose();
  });
  // roof: four mitred snow slopes, sagging a little and thick at the eave
  {
    const pos = [], idx = [], n = 48, row = [[L - 1.25, TOP + 0.3], [L - 1.15, TOP + 0.75], [L + 1.5, TOP + 1.35], [L + 6, TOP + 2.5], [WALL + 2.2, TOP + 4.0]];
    for (let s = 0; s < 4; s++) { const b = pos.length / 3; for (let i = 0; i <= n; i++) for (const [d, y] of row) { const t = i / n * 2 - 1, [x, z] = SIDES[s](t * d, d); pos.push(x, y + 0.14 * Math.sin(t * 61 + d) * Math.sin(t * 23), z); } const w = row.length; for (let i = 0; i < n; i++) for (let k = 0; k < w - 1; k++) { const a = b + i * w + k, c = a + w; idx.push(a, c, a + 1, c, c + 1, a + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    if (g.attributes.normal.getY(2) < 0) { idx.reverse(); g.setIndex(idx); g.computeVertexNormals(); }
    kit.add(mats.snow, g); g.dispose();
  }
  // buttress + pinnacle on every pier, corbels, hanging lanterns, niches, wall responds
  const butt = parts([[new THREE.BoxGeometry(0.8, sh + 0.3, 0.7), M(0, sh / 2 + 0.05, 0)], [new THREE.BoxGeometry(0.95, 0.25, 0.9), M(0, 0.05, 0)], [new THREE.BoxGeometry(0.66, 1.0, 0.4), M(0, 1.6, 0.42, 0, 1, 1, 1, -0.35)]]);
  const pin = parts([[new THREE.BoxGeometry(0.85, 1.1, 0.85), M(0, 0.55, 0)], [new THREE.BoxGeometry(1.05, 0.2, 1.05), M(0, 1.15, 0)], [facet(new THREE.ConeGeometry(0.6, 1.9, 4)), M(0, 2.15, 0, Math.PI / 4)], [new THREE.IcosahedronGeometry(0.2, 0), M(0, 3.1, 0)], ...[0, 1, 2, 3].map((k) => [facet(new THREE.ConeGeometry(0.13, 0.5, 4)), M(Math.cos(k * 1.571 + 0.785) * 0.55, 1.45, Math.sin(k * 1.571 + 0.785) * 0.55)])]);
  const lantern = { iron: parts([[new THREE.CylinderGeometry(0.03, 0.03, 3.4, 5), M(0, 2.2, 0)], [new THREE.ConeGeometry(0.42, 0.4, 6), M(0, 0.55, 0)], [new THREE.CylinderGeometry(0.34, 0.26, 0.1, 6), M(0, -0.36, 0)], ...[0, 1, 2, 3, 4, 5].map((k) => [new THREE.BoxGeometry(0.035, 0.72, 0.035), M(Math.cos(k * 1.047) * 0.3, 0, Math.sin(k * 1.047) * 0.3)]), [new THREE.TorusGeometry(0.31, 0.03, 4, 6), M(0, 0.02, 0, 0, 1, 1, 1, Math.PI / 2)]]), lamp: new THREE.CylinderGeometry(0.2, 0.17, 0.6, 6) };
  const nicheS = new THREE.Shape(); nicheS.moveTo(-1.75, 0); nicheS.lineTo(1.75, 0); nicheS.lineTo(1.75, 5.2); nicheS.lineTo(0, 7.0); nicheS.lineTo(-1.75, 5.2); nicheS.closePath();
  { const h = new THREE.Path(); h.moveTo(-1.25, 0.02); h.lineTo(-1.25, 3.7); h.bezierCurveTo(-1.25, 4.7, -0.6, 5.3, 0, 5.7); h.bezierCurveTo(0.6, 5.3, 1.25, 4.7, 1.25, 3.7); h.lineTo(1.25, 0.02); h.closePath(); nicheS.holes.push(h); }
  const niche = parts([[new THREE.ExtrudeGeometry(nicheS, { depth: 0.5, bevelEnabled: false, curveSegments: 8 }), M(0, 0, 0)], [new THREE.BoxGeometry(2.6, 0.55, 1.8), M(0, 0.27, 0.8)], [new THREE.BoxGeometry(0.4, 5.3, 0.7), M(-1.75, 2.65, 0.35)], [new THREE.BoxGeometry(0.4, 5.3, 0.7), M(1.75, 2.65, 0.35)], [facet(new THREE.ConeGeometry(0.32, 1.3, 4)), M(-1.75, 5.9, 0.35, Math.PI / 4)], [facet(new THREE.ConeGeometry(0.32, 1.3, 4)), M(1.75, 5.9, 0.35, Math.PI / 4)]]);
  const respond = parts([[turned(0.3, colH, 10), M(0, 0, 0.35)], [turned(0.15, colH, 8), M(0.38, 0, 0.15)], [turned(0.15, colH, 8), M(-0.38, 0, 0.15)], [slab4(new THREE.BoxGeometry(1.3, 0.26, 1.0)), M(0, colH - 0.13, 0.3)]]);
  const corbel = prep(new THREE.BoxGeometry(0.32, 0.5, 0.35)), icicle = new THREE.ConeGeometry(0.075, 1, 5); icicle.translate(0, 0.5, 0); icicle.scale(1, -1, 1); icicle.computeVertexNormals();
  { const ix = icicle.index.array; for (let k = 0; k < ix.length; k += 3) [ix[k + 1], ix[k + 2]] = [ix[k + 2], ix[k + 1]]; icicle.computeVertexNormals(); }
  // rib vaults over the walk: elliptical groins, star map on the webs
  const CR = 4.1, VY = CAP - 0.1;
  {
    const N = 12, pos = [], uv = [], idx = []; let base = 0;
    const patch = (fn, w, d, r) => {
      let ci, cj; do { ci = rng.int(0, 3); cj = rng.int(0, 3); } while (ci >= 2 && cj >= 2);
      for (let a = 0; a <= N; a++) for (let b = 0; b <= N; b++) { const u = a / N, v = b / N, su = -Math.cos(u * Math.PI), sv = -Math.cos(v * Math.PI), [x, z] = fn(su * w / 2, sv * d / 2); pos.push(x, VY + r * Math.sqrt(Math.max(0, 1 - Math.min(su * su, sv * sv))), z); uv.push((ci + 0.006 + u * 0.988) / 4, 1 - (cj + 0.006 + v * 0.988) / 4); }
      for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) { const p = base + a * (N + 1) + b, q = p + N + 1; idx.push(p, q, p + 1, q, q + 1, p + 1); } base += (N + 1) * (N + 1);
    };
    for (const { side, o, w } of bays) patch((a, b) => SIDES[side](o + a, L + depth / 2 + b), w, depth, CR);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) patch((a, b) => [sx * (L + depth / 2 + a), sz * (L + depth / 2) - b * sx * sz * sz * 1], depth, depth, CR);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    // orient every triangle downward whatever the side's handedness
    for (let k = 0; k < idx.length; k += 3) { const [a, b, c] = [idx[k], idx[k + 1], idx[k + 2]], ny = (pos[b * 3 + 2] - pos[a * 3 + 2]) * (pos[c * 3] - pos[a * 3]) - (pos[b * 3] - pos[a * 3]) * (pos[c * 3 + 2] - pos[a * 3 + 2]); if (ny > 0) { idx[k + 1] = c; idx[k + 2] = b; } }
    g.setIndex(idx); g.computeVertexNormals(); kit.mesh(g, art.fresco, null, 'vault');
  }
  const ell = (a, w, r, t) => { const pts = []; for (let k = 0; k <= 16; k++) { const q = k / 16 * Math.PI, c = -Math.cos(q); pts.push(a ? new THREE.Vector3(c * w / 2, VY + r * Math.sin(q) - 0.1, c * depth / 2) : new THREE.Vector3(0, VY + r * Math.sin(q) - 0.1, c * depth / 2)); } return metreUV(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, t, 6, false), 14, 6.3 * t); };
  const boss = lathe([[0.02, -0.35], [0.3, -0.3], [0.5, -0.1], [0.42, 0.1]], 8), bosses = [];
  for (const { side, o } of bays) { const [x, z, yaw] = SIDES[side](o, L + depth / 2); I.diag.push(M(x, 0, z, yaw), M(x, 0, z, yaw, -1, 1, 1)); bosses.push(M(x, VY + CR - 0.05, z)); }
  const diagG = ell(1, BW, CR, 0.13), ribG = ell(0, 0, CR, 0.22), ribM = Object.assign(pbrMaterial('floor', { color: 0xc4c2bc }), { side: THREE.DoubleSide, emissive: new THREE.Color(0x14171f) });
  inst(mats.arch, wide, I.wide); inst(mats.arch, pair, I.pair); inst(mats.pier, wideR, I.wide); inst(mats.pier, pairR, I.pair);
  inst(mats.col, twin, I.twin); inst(mats.col, cluster, I.cluster); inst(mats.dark, butt, I.butt); inst(mats.dark, pin, I.pin); inst(mats.dark, corbel, I.corbel);
  inst(mats.ice, icicle, I.icicle); inst(mats.col, respond, I.respond); inst(ribM, ribG, I.rib); inst(ribM, diagG, I.diag); inst(mats.gold, boss, bosses);
  inst(mats.pier, niche, I.niche); inst(mats.iron, lantern.iron, I.lamp); inst(mats.lamp, lantern.lamp, I.lamp);
  reliefG.dispose();

  // ------------------------------------------------------------------ the armillary over the frozen fountain
  for (const [r, h] of [[11, 0.5], [9, 1.0]]) { kit.add(mats.slab, facet(new THREE.CylinderGeometry(r - 0.06, r, h, 8)), M(0, h / 2, 0, Math.PI / 8)); kit.cyl(0, 0, r * 0.95, h); }
  {
    const star = new THREE.MeshPhongMaterial({ map: art.fresco.map, normalMap: art.fresco.normalMap, specular: 0xc0a060, shininess: 40, color: 0xc8d4f0, emissiveMap: art.fresco.map, emissive: 0x303c5c, polygonOffset: true, polygonOffsetFactor: -2 });
    const g = new THREE.CircleGeometry(8.0, 40), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (ATLAS.medallion[0] + 0.02 + uv.getX(i) * 1.96) / 4, 1 - (ATLAS.medallion[1] + 0.02 + (1 - uv.getY(i)) * 1.96) / 4);
    kit.add(star, g, M(0, 1.02, 0, 0, 1, 1, 1, -Math.PI / 2)); g.dispose();
    const Y = 1.0, st = { stone: facet(parts([[lathe([[0.02, 0], [4.6, 0], [4.6, 0.25], [4.3, 0.35], [4.35, 0.95], [4.7, 1.1], [4.7, 1.3], [4.15, 1.3], [4.05, 0.7], [0.02, 0.7]], 24)], [lathe([[0.02, 0.6], [1.5, 0.6], [1.5, 0.9], [0.8, 1.3], [0.55, 2.0], [0.62, 2.6], [1.0, 2.85], [2.3, 3.2], [2.45, 3.45], [2.1, 3.5], [0.02, 3.3]], 16)], [lathe([[0.02, 3.2], [0.5, 3.3], [0.34, 3.9], [0.42, 4.5], [0.9, 4.8], [0.9, 5.0], [0.02, 5.05]], 12)]])) };
    kit.place(st, mats, M(0, Y, 0)); kit.cyl(0, 0, 4.7, Y + 1.3); kit.cyl(0, 0, 1.2, Y + 12);
    // ice: the pool, the curtain that stopped falling from the bowl, spikes round the lip
    const ice = [[new THREE.CylinderGeometry(4.12, 4.12, 0.1, 24), M(0, 1.08, 0)]];
    for (let k = 0; k < 34; k++) { const a = k / 34 * 6.283 + rng.range(-0.06, 0.06), r = 2.35 + rng.range(-0.12, 0.1), l = rng.range(0.9, 2.35); ice.push([new THREE.ConeGeometry(rng.range(0.13, 0.26), l, 5), M(Math.cos(a) * r, 3.3 - l / 2, Math.sin(a) * r, a, 1, -1, 1)]); }
    for (let k = 0; k < 26; k++) { const a = rng.next() * 6.283, l = rng.range(0.4, 1.4); ice.push([new THREE.ConeGeometry(rng.range(0.12, 0.3), l, 5), M(Math.cos(a) * rng.range(1.6, 2.7), 1.1 + l / 2, Math.sin(a) * rng.range(1.6, 2.7), a, 1, 1, 1, rng.range(-0.15, 0.15), rng.range(-0.15, 0.15))]); }
    for (let k = 0; k < 40; k++) { const a = k / 40 * 6.283, l = rng.range(0.2, 0.75); ice.push([new THREE.ConeGeometry(0.08, l, 4), M(Math.cos(a) * 4.68, 1.12 - l / 2, Math.sin(a) * 4.68, 0, 1, -1, 1)]); }
    kit.place({ ice: parts(ice) }, mats, M(0, Y, 0));
    // the great instrument: horizon + meridian fixed, three spheres of rings turning, a cold sun inside
    const G = 1.35, C = new THREE.Vector3(0, Y + 5 + 4.7 * G, 0), band = (r, w, t = 0.12) => { const s = lathe([[r - t, -w / 2], [r, -w / 2], [r, w / 2], [r - t, w / 2], [r - t, -w / 2]], 64); return s; };
    kit.add(mats.bronze, band(4.5, 0.5), M(C.x, C.y, C.z, 0, G)); kit.add(mats.bronze, band(4.6, 0.34), M(C.x, C.y, C.z, 0, G, G, G, Math.PI / 2));
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4, cv = new THREE.CatmullRomCurve3([new THREE.Vector3(Math.cos(a) * 0.6, Y + 5, Math.sin(a) * 0.6), new THREE.Vector3(Math.cos(a) * 3.2, Y + 5.6, Math.sin(a) * 3.2), new THREE.Vector3(Math.cos(a) * 4.9, Y + 7.6, Math.sin(a) * 4.9), new THREE.Vector3(Math.cos(a) * 4.5, Y + 9.6, Math.sin(a) * 4.5)]); kit.add(mats.bronze, new THREE.TubeGeometry(cv, 18, 0.16, 6), M(0, (Y + 5) * (1 - G), 0, 0, G)); }
    const spin = (geo, mat, axis, speed, tilt) => { const o = kit.mesh(geo, mat, null, 'armillary'), t0 = performance.now(), base = new THREE.Quaternion().setFromEuler(new THREE.Euler(...tilt)), q = new THREE.Quaternion(), ax = new THREE.Vector3(...axis).normalize(); o.position.copy(C); o.scale.setScalar(G); o.frustumCulled = false;
      o.onBeforeRender = () => { o.quaternion.copy(q.setFromAxisAngle(ax, (performance.now() - t0) / 1000 * speed)).multiply(base); o.updateMatrixWorld(); }; };
    const ticks = (r, n, s) => Array.from({ length: n }, (_, k) => { const a = k / n * 6.283; return [new THREE.BoxGeometry(s, k % 3 ? 0.34 : 0.6, s), M(Math.cos(a) * r, 0, Math.sin(a) * r, -a)]; });
    spin(parts([[band(4.1, 0.75, 0.09)], ...ticks(4.12, 36, 0.07), [band(3.95, 0.12), M(0, 0, 0, 0, 1, 1, 1, Math.PI / 2)]]), mats.gold, [0.35, 1, 0.1], 0.11, [0.41, 0, 0]);
    spin(parts([[band(3.3, 0.3)], [band(3.3, 0.16), M(0, 0, 0, 0, 1, 1, 1, Math.PI / 2)], [new THREE.SphereGeometry(0.3, 14, 10), M(3.24, 0, 0)], ...ticks(3.3, 12, 0.1)]), mats.gold, [-0.3, 1, 0.4], -0.19, [0, 0, 0.5]);
    spin(parts([[band(2.3, 0.2)], [new THREE.SphereGeometry(0.42, 16, 12), M(2.25, 0, 0)], [new THREE.CylinderGeometry(0.05, 0.05, 9.4, 6)]]), mats.gold, [0.1, 1, -0.5], 0.33, [0.2, 0, -0.35]);
    kit.mesh(new THREE.SphereGeometry(1.0, 24, 16), new THREE.MeshBasicMaterial({ color: 0xd8eeff }), M(C.x, C.y, C.z), 'coldsun');
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: kit.tex(glowTex(0x7ab8ff)), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.75 })); halo.position.copy(C); halo.scale.setScalar(10); kit.obj(halo);
    lightPools(kit, [[0, 1.06, 0, 17], [0, 0.03, 0, 34]], 0x5a9aff, 0.22);   // the cold sun is the only blue light in the court
    for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283 + 0.2; kit.candleSpots.push([Math.cos(a) * 7.2, null, Math.sin(a) * 7.2]); }
  }
  // four stone kings, eleven metres tall, watch the instrument
  const kings = [[13.5, 13.5], [-13.5, 13.5], [13.5, -13.5], [-13.5, -13.5]];
  for (const [x, z] of kings) { deckRound(x, z, 3.1, 0.4); warriors.push(M(x, 0.35, z, Math.atan2(-x, -z), 11)); kit.box(x, z, 3.6, 3.6, 11); kit.occupy(x, z, 5); }
  function deckRound(x, z, r, h, seg = 8) { kit.add(mats.slab, facet(new THREE.CylinderGeometry(r * 0.97, r, h, seg)), M(x, h / 2, z, Math.PI / seg)); kit.cyl(x, z, r * 0.95, h); }
  const kingLook = { tint: 0xf4f0e8, emissive: [0xb0b4c0, 0.5] };   // the ones in the walk are dry, the ones outside wear snow
  const small = P.statue('saint', 0.85), great = P.statue('saint', 2.4), unscale = (m, k) => m.clone().multiply(new THREE.Matrix4().makeScale(1 / k, 1 / k, 1 / k));
  if (!snowy('warrior', nicheKings, kingLook, 0.0, 2.2)) nicheKings.forEach((m) => kit.place(small, mats, unscale(m, 4.3)));
  if (!snowy('warrior', warriors, kingLook, 0.6, 2.6)) warriors.forEach((m) => kit.place(great, mats, unscale(m, 11)));

  // a broken ring of balustrade round the plaza: waist-high cover, eight gateways between lantern-topped piers
  {
    const RB = 25, bal = parts([[turned(0.11, 0.85, 8), M(0, 0.18, 0)]]), Bm = [], pierG = parts([[new THREE.BoxGeometry(0.95, 1.5, 0.95), M(0, 0.75, 0)], [new THREE.BoxGeometry(1.2, 0.22, 1.2), M(0, 1.55, 0)], [new THREE.BoxGeometry(1.15, 0.3, 1.15), M(0, 0.15, 0)], [facet(new THREE.IcosahedronGeometry(0.36, 1)), M(0, 1.98, 0)]]), Pm = [], seg = (r, a0, a1, w, h, y) => { const s = new THREE.Shape(); s.absarc(0, 0, r + w / 2, a0, a1, false); s.absarc(0, 0, r - w / 2, a1, a0, true); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 10 }); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g; };
    for (let k = 0; k < 8; k++) {
      const c = (k + 0.5) / 8 * 6.2832, a0 = c - 0.2, a1 = c + 0.2;   // absarc angles run toward -z after the rotation
      kit.add(mats.slab, seg(RB, a0, a1, 0.7, 0.2, 0)); kit.add(mats.slab, seg(RB, a0, a1, 0.62, 0.2, 1.02));
      for (let a = a0 + 0.035; a < a1 - 0.01; a += 0.0205) Bm.push(M(Math.cos(a) * RB, 0, -Math.sin(a) * RB));
      for (const a of [a0, a1]) { const x = Math.cos(a) * RB, z = -Math.sin(a) * RB; Pm.push(M(x, 0, z, a)); kit.cyl(x, z, 0.7, 1.7); }
      for (let a = a0 + 0.03; a < a1; a += 0.028) kit.cyl(Math.cos(a) * RB, -Math.sin(a) * RB, 0.42, 1.25);
      kit.occupy(Math.cos(c) * RB, -Math.sin(c) * RB, 5);
    }
    inst(mats.col, bal, Bm); inst(mats.dark, pierG, Pm);
  }

  // ------------------------------------------------------------------ the four quarters
  const drift = new THREE.SphereGeometry(1, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2);
  const oaks = [[], []], angels = [], tablets = [], graves = [P.grave(0), P.grave(1), P.grave(2, 0.8)], bench = { stone: parts([[new THREE.BoxGeometry(3, 0.25, 0.8), M(0, 0.55, 0)], [new THREE.BoxGeometry(0.4, 0.45, 0.7), M(-1.1, 0.22, 0)], [new THREE.BoxGeometry(0.4, 0.45, 0.7), M(1.1, 0.22, 0)]]) };
  const OAK_SINK = 1.15;   // the scan of the bare oak stands on one thin tap root, its real root plate is a metre higher
  const oak = (x, z, big, s) => { const y = ground(x, z); kit.add(mats.snow, drift, M(x, y - 0.25, z, rng.next() * 6, 1.45 * s, 0.5, 1.35 * s)); oaks[big ? 0 : 1].push(M(x, y - 0.25 - (big ? OAK_SINK * s : 0), z, rng.next() * 6.283, s)); kit.cyl(x, z, 1.15 * s, y + 9); kit.occupy(x, z, 4); };
  const cands = (x, z, r, n) => { for (let k = 0; k < n; k++) { const a = rng.next() * 6.283, d = r * (0.6 + 0.4 * rng.next()), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (Math.abs(kit.surface(px, pz) - ground(px, pz)) < 0.3) kit.candleSpots.push([px, null, pz]); } };
  // NE — the churchyard: stones climbing a hill to a grieving angel
  angels.push([38, -38, Math.atan2(-1, 1), 1.25]);
  for (const [r, n] of [[8.5, 9], [13, 14], [17.5, 18]]) for (let k = 0; k < n; k++) {
    const a = (k + (r > 10 ? 0.5 : 0)) / n * 6.283; if (Math.cos(a - 2.356) > 0.86) continue;   // the way up, facing the fountain
    const x = 38 + Math.cos(a) * (r + rng.range(-0.6, 0.6)), z = -38 + Math.sin(a) * (r + rng.range(-0.6, 0.6)), q = rng.int(0, 2), y = ground(x, z); if (Math.min(Math.abs(x), Math.abs(z)) < 6 || Math.max(Math.abs(x), Math.abs(z)) > 62) continue;
    kit.place(graves[q], mats, M(x, y - 0.1, z, Math.PI / 2 - a + rng.range(-0.2, 0.2), 1.1, 1.1, 1.1, rng.range(-0.1, 0.1), rng.range(-0.12, 0.12))); kit.cyl(x, z, q === 2 ? 0.7 : 0.55, y + [1.4, 2.0, 3.2][q]);
  }
  cands(38, -38, 7, 16); kit.occupy(38, -38, 20); oak(57, -57, true, 0.95); oak(23, -59, false, 0.9);
  // NW — the mere: black ice under dead oaks
  {
    const S = 512, [c, x] = canvas(S), r2 = makeRng(9), N = fbm(S, S, 5, 4, r2), img = x.createImageData(S, S);
    for (let i = 0; i < S * S; i++) { const v = N[i], w = Math.max(0, (v - 0.55) * 3); img.data.set([20 + v * 40 + w * 90, 48 + v * 70 + w * 100, 84 + v * 96 + w * 90, 255], i * 4); } x.putImageData(img, 0, 0);
    x.lineCap = 'round'; const crack = (px, py, a, l, w) => { if (l < 6 || w < 0.3) return; x.strokeStyle = `rgba(214,238,255,${Math.min(0.85, 0.25 + w * 0.2)})`; x.lineWidth = w; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < l / 9; k++) { a += r2.range(-0.35, 0.35); px += Math.cos(a) * 9; py += Math.sin(a) * 9; x.lineTo(px, py); if (r2.next() < 0.13) { x.stroke(); crack(px, py, a + (r2.next() < 0.5 ? 1 : -1) * r2.range(0.5, 1.2), l * 0.5, w * 0.6); x.strokeStyle = `rgba(214,238,255,${Math.min(0.85, 0.25 + w * 0.2)})`; x.lineWidth = w; x.beginPath(); x.moveTo(px, py); } } x.stroke(); };
    for (let k = 0; k < 9; k++) crack(256 + r2.range(-60, 60), 256 + r2.range(-60, 60), k / 9 * 6.283, 300, 3);
    const mere = std({ color: 0x8a949c, map: kit.tex(tex(c)), roughness: 0.08, metalness: 0.15, envMap: e, envMapIntensity: 1.7, emissiveMap: null, emissive: 0x061224 });
    const s = new THREE.Shape(); for (let k = 0; k <= 40; k++) { const a = k / 40 * 6.283, r = 13.5 * (1 + 0.1 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 5)); s[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    const g = new THREE.ShapeGeometry(s), uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 31 + 0.5, p.getY(i) / 31 + 0.5);
    kit.add(mere, g, M(-38, 0.045, -36, 0, 1, 1, 1, -Math.PI / 2)); g.dispose();
    for (let k = 0; k < 46; k++) { const a = k / 46 * 6.283, r = 13.9 * (1 + 0.1 * Math.sin(-a * 3 + 1) + 0.06 * Math.sin(-a * 5)); kit.add(mats.snow, drift, M(-38 + Math.cos(a) * r, -0.05, -36 + Math.sin(a) * r, rng.next() * 6, rng.range(1.0, 1.9), rng.range(0.16, 0.38), rng.range(0.8, 1.4))); }
    for (const [x0, z0, k] of [[-33, -40, 0], [-44, -31, 1], [-42, -42, 2]]) { const cr = P.crystals(rng, 8, 1.5 - k * 0.25); kit.place(cr, mats, M(x0, -0.1, z0, rng.next() * 6)); kit.cyl(x0, z0, 1.2, 2.6); }
    kit.occupy(-38, -36, 15);
  }
  for (const [x, z, b, s] of [[-55, -55, 1, 1.15], [-18, -52, 0, 1.05], [-55, -18, 1, 1.0], [-23, -23, 0, 0.8], [-38, -57, 1, 0.9], [-59, -38, 0, 0.95]]) oak(x, z, b, s);
  // SW — the observatory: a round stepped tower stump, the long glass aimed at the moon
  {
    const X = -38, Z = 38; for (const [r, h] of [[12, 0.5], [10.8, 1.0], [9.6, 1.5], [8.4, 2.0], [7.2, 2.5]]) { kit.add(mats.slab, facet(new THREE.CylinderGeometry(r - 0.05, r, h, 32)), M(X, h / 2, Z)); kit.cyl(X, Z, r * 0.985, h); }
    const Y = 2.5, sg = new THREE.CircleGeometry(6.6, 36), uv = sg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.24 + 0.005, uv.getY(i) * 0.24 + 0.755);
    kit.add(art.fresco, sg, M(X, Y + 0.02, Z, 0.5, 1, 1, 1, -Math.PI / 2)); sg.dispose();
    // telescope: tapering bronze tube with gold bands on an oak cradle, pointing at the moon (-0.45, 0.62, 0.4)
    const dir = new THREE.Vector3(-0.45, 0.62, 0.4).normalize(), tube = lathe([[0.02, -4.2], [0.34, -4.2], [0.4, -3.9], [0.4, -2.2], [0.55, -2.1], [0.55, 0.6], [0.72, 0.7], [0.72, 4.2], [0.86, 4.3], [0.86, 4.7], [0.7, 4.7], [0.7, 4.3], [0.02, 4.25]], 18), bands = parts([-3.9, -2.15, 0.65, 2.4, 4.5].map((y, k) => [new THREE.TorusGeometry([0.42, 0.57, 0.74, 0.74, 0.88][k], 0.06, 6, 20), M(0, y, 0, 0, 1, 1, 1, Math.PI / 2)]));
    const T = new THREE.Matrix4().compose(new THREE.Vector3(X, Y + 3.9, Z), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir), new THREE.Vector3(1, 1, 1)); kit.add(mats.bronze, tube, T); kit.add(mats.gold, bands, T);
    const yaw = Math.atan2(dir.x, dir.z); kit.place({ wood: parts([[new THREE.CylinderGeometry(1.5, 1.7, 0.5, 10), M(0, 0.25, 0)], ...[-1, 1].flatMap((s) => [[new THREE.BoxGeometry(0.28, 3.9, 0.5), M(s * 0.95, 2.1, 0, 0, 1, 1, 1, 0, s * 0.05)], [new THREE.BoxGeometry(0.22, 2.6, 0.3), M(s * 0.95, 1.4, 0.8, 0, 1, 1, 1, -0.55)], [new THREE.BoxGeometry(0.22, 2.6, 0.3), M(s * 0.95, 1.4, -0.8, 0, 1, 1, 1, 0.55)]])]), gold: parts([[new THREE.TorusGeometry(2.0, 0.09, 6, 30, Math.PI), M(1.25, 3.9, 0, Math.PI / 2, 1, 1, 1, 0, Math.PI)], [new THREE.CylinderGeometry(0.16, 0.16, 2.6, 8), M(0, 3.9, 0, 0, 1, 1, 1, 0, Math.PI / 2)]]) }, mats, M(X, Y, Z, yaw)); kit.cyl(X, Z, 1.7, Y + 5);
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + 0.39, x = X + Math.cos(a) * 6.4, z = Z + Math.sin(a) * 6.4; if (k === 6) continue; kit.add(mats.dark, new THREE.BoxGeometry(0.9, 1.3, 0.9), M(x, Y + 0.65, z, -a)); kit.add(mats.dark, new THREE.BoxGeometry(1.1, 0.2, 1.1), M(x, Y + 1.35, z, -a)); kit.cyl(x, z, 0.65, Y + 1.45); if (k % 2) kit.add(mats.gold, new THREE.IcosahedronGeometry(0.38, 1), M(x, Y + 1.8, z)); else { kit.add(mats.lamp, new THREE.BoxGeometry(0.34, 0.5, 0.34), M(x, Y + 1.7, z)); kit.add(mats.iron, new THREE.ConeGeometry(0.4, 0.35, 4), M(x, Y + 2.12, z, Math.PI / 4)); kit.torchSpots.push({ x, z, y: Y + 1.8, nx: 0, nz: 0, big: true }); } }
    for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; kit.candleSpots.push([X + Math.cos(a) * 4.6, null, Z + Math.sin(a) * 4.6]); } kit.occupy(X, Z, 14);
  }
  // SE — the necropolis: sarcophagi in two rows before a wall of scanned ledger stones, an angel at each end
  {
    deck(38, 40, 22, 18, 0.5); for (const z of [35.5, 41.5]) for (const x of [31, 38, 45]) { kit.place(P.sarcophagus(2.8, 1.4), mats, M(x, 0.5, z)); kit.box(x, z, 3.1, 1.7, 1.9); cands(x, z, 2.0, 2); }
    for (const s of [0, 1]) tablets.push(M(s ? 43.3 : 32.7, 0.45, 47.6 - 0.62, Math.PI, 2.0));
    for (const s of [0, 1]) tablets.push(M(s ? 43.3 : 32.7, 0.0, 47.6 + 0.62, 0, 2.0));
    kit.add(mats.wall, new THREE.BoxGeometry(21.4, 4.4, 1.1), M(38, 2.2, 47.6)); kit.add(mats.dark, new THREE.BoxGeometry(22, 0.35, 1.6), M(38, 4.5, 47.6)); for (const x of [27.2, 38, 48.8]) { kit.add(mats.dark, new THREE.BoxGeometry(1.2, 5.2, 1.8), M(x, 2.6, 47.6)); kit.add(mats.dark, facet(new THREE.ConeGeometry(1.1, 1.2, 4)), M(x, 5.8, 47.6, Math.PI / 4)); }
    kit.box(38, 47.6, 22.6, 1.8, 5.2); kit.box(38, 47.6, 22.6, 5.0, 1.7); kit.occupy(38, 42, 15);
    angels.push([24, 33, Math.PI * 0.75, 1.1], [52, 33, -Math.PI * 0.75, 1.1]); for (const [x, z] of [[24, 33], [52, 33]]) kit.occupy(x, z, 4);
  }
  oak(57, 40, true, 1.0); oak(17, 55, false, 1.0); oak(-58, 58, true, 0.95); oak(-20, 24, false, 0.7); oak(55, 15, true, 0.9); oak(-15, 56, false, 0.9);
  for (const [x, z, , s] of angels) { const y = ground(x, z); kit.add(mats.dark, facet(new THREE.CylinderGeometry(1.5, 1.8, 1.3, 8)), M(x, y + 0.45, z)); kit.cyl(x, z, 1.7, y + 6.5 * s); cands(x, z, 2.6, 5); }
  if (!snowy('angel', angels.map(([x, z, yaw, s]) => M(x, ground(x, z) + 1.05, z, yaw, s)), { tint: 0xdfe8f8, rough: 0.7, emissive: [0x2c3c5c, 0.5] }, 0.9, 1.6)) { const a = P.statue('angel'); for (const [x, z, yaw] of angels) kit.place(a, mats, M(x, ground(x, z), z, yaw)); }
  if (!snowy('cryptTablets', tablets, { tint: 0xc4d4f4, emissive: [0x34466c, 0.6] }, 0.7, 2.2)) for (const m of tablets) for (let k = -2; k <= 2; k++) kit.place(graves[0], mats, m.clone().multiply(M(k * 0.95, 0, 0.35, 0, 0.6)));
  const bark = { tint: 0xc8d0e4, emissive: [0x283450, 0.5] };
  if (!snowy('oakBare', oaks[0], bark, 0.8, 2.0) || !snowy('oakBent', oaks[1], bark, 0.8, 2.0)) { const tr = [P.deadTree(rng, 11), P.deadTree(rng, 9)]; oaks.forEach((l, i) => l.forEach((m) => kit.place(tr[i], mats, m))); }

  // ------------------------------------------------------------------ lanterns down the paths, benches, drifts, crystals
  const post = { iron: parts([[new THREE.CylinderGeometry(0.07, 0.11, 3.2, 6), M(0, 1.6, 0)], [new THREE.CylinderGeometry(0.34, 0.45, 0.35, 8), M(0, 0.17, 0)], [new THREE.TorusGeometry(0.45, 0.05, 5, 12, Math.PI), M(0.45, 3.2, 0)], [new THREE.CylinderGeometry(0.02, 0.02, 0.3, 4), M(0.9, 3.07, 0)]]), lamp: parts([[new THREE.CylinderGeometry(0.2, 0.17, 0.55, 6), M(0.9, 2.55, 0)]]) };
  post.iron = parts([[post.iron], [new THREE.ConeGeometry(0.36, 0.35, 6), M(0.9, 3.0, 0)], [new THREE.CylinderGeometry(0.3, 0.24, 0.1, 6), M(0.9, 2.24, 0)], ...[0, 1, 2, 3, 4, 5].map((k) => [new THREE.BoxGeometry(0.03, 0.62, 0.03), M(0.9 + Math.cos(k * 1.047) * 0.26, 2.55, Math.sin(k * 1.047) * 0.26)])]);
  const posts = [], pools = []; for (const d of [22, 36, 50]) for (const [x, z, yaw] of [[4.4, d, Math.PI], [-4.4, -d, 0], [d, -4.4, -Math.PI / 2], [-d, 4.4, Math.PI / 2]]) { posts.push(M(x, 0, z, yaw)); kit.cyl(x, z, 0.35, 3.4); kit.occupy(x, z, 2); kit.torchSpots.push({ x: x + Math.cos(yaw) * 0.9, z: z - Math.sin(yaw) * 0.9, y: 2.6, nx: 0, nz: 0, big: true }); pools.push([x + Math.cos(yaw) * 0.9, 0.16, z - Math.sin(yaw) * 0.9, 11]); }
  for (const t of kit.torchSpots) if (Math.max(Math.abs(t.x), Math.abs(t.z)) > L) pools.push([t.x, WALK + 0.03, t.z, 10]);
  for (const [x, z, y] of [[28.4, 38.4, 0.5], [47.6, 38.4, 0.5], [31, -33, 0]]) { const g = y || ground(x, z); posts.push(M(x - 0.45, g - 0.05, z)); kit.cyl(x - 0.45, z, 0.35, g + 3.4); kit.torchSpots.push({ x: x + 0.45, z, y: g + 2.6, nx: 0, nz: 0, big: true }); if (y) pools.push([x + 0.45, g + 0.03, z, 8]); }
  lightPools(kit, pools, 0xff9a48, 0.3);
  inst(mats.iron, post.iron, posts); inst(mats.lamp, post.lamp, posts);
  for (const d of [29, 43]) for (const [x, z, yaw] of [[-4.6, d, Math.PI / 2], [4.6, -d, Math.PI / 2], [d, 4.6, 0], [-d, -4.6, 0]]) { kit.place(bench, mats, M(x, 0, z, yaw)); kit.box(x, z, yaw ? 0.8 : 3, yaw ? 3 : 0.8, 0.68); kit.occupy(x, z, 2); }
  let nd = 0; for (let t = 0; t < 400 && nd < 12; t++) { const x = rng.range(-58, 58), z = rng.range(-58, 58); if (Math.min(Math.abs(x), Math.abs(z)) < 9 || !kit.free(x, z, 5) || ground(x, z) > 0) continue; hs.push(hill(kit, mats.snow, x, z, rng.range(4.5, 7), rng.next() < 0.5 ? 0.5 : 0.75, { seed: nd, seg: 20, rings: 7 })); kit.occupy(x, z, 5); nd++; }
  const cr = [P.crystals(rng, 7, 1.3), P.crystals(rng, 5, 0.9)];
  let nc = 0; for (let t = 0; t < 400 && nc < 8; t++) { const x = rng.range(-61, 61), z = rng.range(-61, 61); if (Math.min(Math.abs(x), Math.abs(z)) < 7 || !kit.free(x, z, 2.2) || ground(x, z) > 0) continue; kit.place(cr[nc % 2], mats, M(x, -0.1, z, rng.next() * 6)); kit.cyl(x, z, 1.0, 2.6); kit.occupy(x, z, 3); nc++; }
  // snow blown against the foot of the arcade, up on to the step
  SIDES.forEach((S) => { for (let k = 0; k < 40; k++) { const o = rng.range(-63, 63); if (Math.abs(o) < 4.5) continue; const [x, z, yaw] = S(o, 64.2); kit.add(mats.snow, drift, M(x, -0.05, z, yaw, rng.range(1.4, 3.4), rng.range(0.35, 0.72), rng.range(0.7, 1.4))); } });
  drift.dispose();
  // banners of the order between the wall bays
  const ban = new THREE.MeshStandardMaterial({ map: kit.tex(bannerTex(['#1a2a5a', '#080c1a'], '#d8c890', 95, 'star')), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1, emissive: 0x080c1a }), bg = new THREE.PlaneGeometry(1.8, 4.6);
  for (const S of SIDES) for (let i = 1; i < NB; i++) if (i % 3 === 0) { const [x, z, yaw] = S(-L + i * BW, L + 0.95); kit.add(ban, bg, M(x, 5.9, z, yaw + Math.PI)); }
  bg.dispose();
  return {
    spawnPoint: { x: 2, y: 0, z: 34 }, waxMat: mats.wax,
    lightingPalette: {
      background: 0x0a1222, fog: { color: 0x1a2030, density: 0.0075 }, hemi: { sky: 0xa4b0c4, ground: 0x4a4640, intensity: 1.45 },
      key: { color: 0xd4e2ff, intensity: 1.7, pos: [-45, 62, 40] }, fill: { color: 0x6a5648, intensity: 0.35, pos: [30, 10, -20] },
      torch: { color: 0xffa04c, flame: 0xffc880, halo: 0xff9a48, intensity: 44, range: 20 }, candle: 0xffb070,
      particles: { kind: 'snow', color: 0xe8f0ff, count: 1300, size: 0.09 }, exposure: 0.9,
    },
  };
}
