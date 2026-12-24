// One Bell per world. They hang in the same frame and toll the same way, but no two were cast from the same thing.
// pal overrides the palette of buildBell(); light = the column over a waiting Bell; bell(b,K) dresses the swinging bell
// (its own space: axle at 0, lip at y -3, radius 1.5), frame(b,K) dresses the standing frame (feet at y 0, beam at y 6.25).
// K = the mesh kit { Box, Sph, Oct, Dod, Ico, Cyl, Cone, Tor, E, P } where P is the resolved palette.
const TAU = Math.PI * 2;
// outer radius of the bell at height y
const PROF = [[-0.48, 0.55], [-0.62, 0.8], [-0.95, 0.9], [-1.5, 0.95], [-2.05, 1.05], [-2.55, 1.25], [-2.88, 1.48], [-3.0, 1.52]];
export function bellRadius(y) {
  if (y >= PROF[0][0]) return PROF[0][1];
  for (let i = 1; i < PROF.length; i++) if (y >= PROF[i][0]) { const [y0, r0] = PROF[i - 1], [y1, r1] = PROF[i]; return r0 + (r1 - r0) * ((y0 - y) / (y0 - y1)); }
  return PROF[PROF.length - 1][1];
}
const on = (a, y, out = 0) => { const r = bellRadius(y) + out; return [Math.sin(a) * r, y, Math.cos(a) * r]; };
const ring = (n, fn, off = 0) => { for (let i = 0; i < n; i++) fn((i + off) / n * TAU, i); };
const rnd = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

function skull(b, K, p, a, s, c, eye) {
  const hole = 0x070404;
  b.frame(p, [0.08, a, 0], () => {
    b.add(K.Sph(0.2 * s, 14, 10), { p: [0, 0.06 * s, -0.02 * s], s: [0.86, 0.95, 1.05], c });                 // the dome
    b.add(K.Sph(0.12 * s, 10, 8), { p: [0, -0.08 * s, 0.09 * s], s: [0.95, 0.95, 0.8], c });                   // the upper jaw
    b.sym((k) => { b.add(K.Sph(0.055 * s, 8, 6), { p: [k * 0.115 * s, -0.04 * s, 0.1 * s], s: [1, 0.7, 1.1], c });   // cheekbones
      b.add(K.Sph(0.056 * s, 9, 7), { p: [k * 0.07 * s, 0.025 * s, 0.158 * s], s: [1, 1.05, 0.55], c: hole });
      if (eye !== hole && eye?.e) b.add(K.Sph(0.022 * s, 6, 5), { p: [k * 0.07 * s, 0.02 * s, 0.186 * s], c: eye }); });
    b.spike([0, -0.075 * s, 0.185 * s], [0, 0.0, 0.18 * s], 0.026 * s, 5, hole);                                // the nose
    b.add(K.Box(0.15 * s, 0.022 * s, 0.03 * s), { p: [0, -0.175 * s, 0.145 * s], c: hole });
    for (let i = -2; i <= 2; i++) b.add(K.Box(0.024 * s, 0.05 * s, 0.024 * s), { p: [i * 0.03 * s, -0.15 * s, (0.175 - Math.abs(i) * 0.008) * s], c });
    b.add(K.Sph(0.095 * s, 10, 6), { p: [0, -0.215 * s, 0.075 * s], s: [1, 0.42, 0.95], c });                  // the lower jaw
  });
}
// a crack of light: a jagged run of glowing segments over the bronze
function crack(b, a0, y0, y1, n, c, w = 0.03) {
  let a = a0, p = on(a, y0, 0.015);
  for (let i = 1; i <= n; i++) { a += (rnd(i, a0 * 7) - 0.5) * 0.42; const q = on(a, y0 + (y1 - y0) * i / n, 0.015); b.seg(p, q, w * (1 - i / n * 0.5), w * (1 - (i + 1) / n * 0.5 + 0.02), 4, c); p = q; }
}
// a screaming face pushing out of the metal: brow, cheeks, sunk eyes and a mouth open far too wide
function face(b, K, a, y, s, skin, hole) {
  b.frame(on(a, y, 0.0), [-0.12, a, 0], () => {
    b.add(K.Sph(0.25 * s, 14, 12), { s: [0.74, 1.2, 0.5], c: skin });
    b.sym((k) => {
      b.seg([k * 0.155 * s, 0.1 * s, 0.07 * s], [k * 0.025 * s, 0.125 * s, 0.13 * s], 0.026 * s, 0.024 * s, 6, skin);
      b.add(K.Sph(0.044 * s, 8, 6), { p: [k * 0.075 * s, 0.06 * s, 0.105 * s], s: [1.15, 0.75, 0.6], c: hole });
      b.seg([k * 0.15 * s, 0.02 * s, 0.08 * s], [k * 0.1 * s, -0.23 * s, 0.09 * s], 0.032 * s, 0.022 * s, 6, skin);
    });
    b.seg([0, 0.11 * s, 0.12 * s], [0, 0.0, 0.155 * s], 0.018 * s, 0.032 * s, 6, skin);
    b.add(K.Sph(0.085 * s, 10, 8), { p: [0, -0.135 * s, 0.092 * s], s: [0.72, 1.35, 0.55], c: hole });
  });
}

export const BELL_LOOKS = {
  // the first one: plain bronze, six nailed brothers round the waist
  monastery: { nailed: true, light: 0xffc860 },
  // grown together from skulls; somebody's spine for a clapper
  ossuary: {
    pal: { BRONZE: 0x8d836a, BRONZE2: 0x5c5644, OAK: 0x6f6855, OAK2: 0x8a8169, STONE: 0x3c4a44, STONE2: 0x26332e, BONE: 0x9a8f74 }, rune: 0x4dffb0, light: 0x5affb4,
    bell(b, K) {
      const eye = K.E(0x4dffb0, 1.2);
      for (const [y, n, s] of [[-0.88, 9, 1.55], [-1.6, 10, 1.65], [-2.38, 12, 1.75]]) ring(n, (a, i) => skull(b, K, on(a, y, 0.02), a, s * (0.92 + rnd(i, y) * 0.16), K.P.BONE, i % 3 === 0 ? eye : 0x070404), y);
      for (let i = 0; i < 9; i++) { const y = -1.0 - i * 0.24; b.add(K.Oct(0.11), { p: [0, y, 0], s: [1.3, 0.7, 1], c: K.P.OAK2 }); b.sym((k) => b.spike([k * 0.08, y, 0], [k * 0.26, y - 0.05, 0], 0.035, 4, K.P.OAK2)); }
    },
    frame(b, K) { b.sym((s) => { for (let i = 0; i < 4; i++) skull(b, K, [s * 1.75, 0.95 + i * 0.36, 0.02], s * 0.5, 0.95, K.P.BONE, 0x070404); skull(b, K, [s * 1.75, 6.75, 0], 0, 1.5, K.P.BONE, K.E(0x4dffb0, 1.4)); }); },
  },
  // white hot for a hundred years and still dripping
  cathedral: {
    pal: { BRONZE: 0x241512, BRONZE2: 0x3a1c14, OAK: 0x17100e, OAK2: 0x2a1812, STONE: 0x3a2a26, STONE2: 0x221614 }, rune: 0xff7a28, light: 0xff6a30,
    bell(b, K) {
      const hot = K.E(0xff5210, 1.15), white = K.E(0xffb060, 1.5);
      ring(9, (a, i) => crack(b, a, -0.65 - rnd(i) * 0.5, -2.95, 7, i % 3 ? hot : white, 0.05));
      ring(15, (a, i) => { const l = 0.25 + rnd(i, 2) * 0.75, p = on(a, -3.0, -0.04); b.spike(p, [p[0], -3.0 - l, p[2]], 0.075, 6, hot); if (i % 2) b.add(K.Sph(0.05, 7, 6), { p: [p[0], -3.12 - l - rnd(i, 3) * 0.5, p[2]], s: [1, 1.7, 1], c: white }); }, 0.3);
    },
    frame(b, K) { ring(9, (a, i) => { const x = Math.sin(a) * (0.5 + rnd(i) * 0.9), z = Math.cos(a) * (0.5 + rnd(i) * 0.9); b.add(K.Cyl(0.2 + rnd(i, 1) * 0.22, 0.26 + rnd(i, 1) * 0.24, 0.05, 9), { p: [x, 0.57, z], c: K.E(0xc8300a, 0.7) }); b.add(K.Cyl(0.1 + rnd(i, 1) * 0.12, 0.12 + rnd(i, 1) * 0.12, 0.06, 9), { p: [x, 0.575, z], c: K.E(0xff7a28, 1.1) }); }); },
  },
  // ice, with the ringers still in it
  cloister: {
    pal: { BRONZE: 0x6f9fc0, BRONZE2: 0xa9d2e8, OAK: 0x3b4552, OAK2: 0x5d6d7e, STONE: 0x8fa3b4, STONE2: 0x5f7384 }, rune: 0x8fe0ff, light: 0x7fd0ff,
    bell(b, K) {
      ring(22, (a, i) => { const p = on(a, -2.98, -0.05); b.spike(p, [p[0] * 1.02, -3.05 - 0.3 - rnd(i) * 1.1, p[2] * 1.02], 0.1, 5, K.P.BRONZE2); });
      ring(10, (a, i) => { const p = on(a, -0.7 - rnd(i, 1) * 1.6, -0.04); b.spike(p, [p[0] * 1.5, p[1] + 0.35 + rnd(i, 2) * 0.4, p[2] * 1.5], 0.13, 5, K.P.BRONZE2); }, 0.4);
      ring(4, (a) => {   // a frozen brother in each quarter, dark under the ice, hands up
        b.frame(on(a, -1.7, 0.05), [-0.1, a, 0], () => { const c = 0x1c2a3c; b.add(K.Ico(0.13), { p: [0, 0.42, 0], c }); b.seg([0, 0.3, 0], [0, -0.35, 0.06], 0.17, 0.12, 6, c); b.sym((k) => { b.seg([k * 0.14, 0.2, 0.02], [k * 0.27, 0.55, 0.08], 0.05, 0.035, 5, c); b.seg([k * 0.07, -0.3, 0.06], [k * 0.09, -0.8, 0.16], 0.07, 0.04, 5, c); b.add(K.Oct(0.022), { p: [k * 0.045, 0.44, 0.115], c: K.E(0xbff0ff, 1.8) }); }); });
      });
    },
    frame(b, K) { for (let i = 0; i < 13; i++) { const x = -1.9 + i * 0.316; b.spike([x, 6.1, 0.12 * (i % 2 ? 1 : -1)], [x, 5.95 - rnd(i, 5) * 0.8 * (Math.abs(x) > 1.55 ? 1 : 0.35), 0.12], 0.07, 5, K.P.BRONZE2); } b.sym((s) => b.add(K.Box(0.9, 0.16, 3.7), { p: [s * 1.75, 0.82, 0], c: 0xd8e6f0 })); },
  },
  // a small village bell; the rope is plaited from hair, and the village hangs beside it
  hangedwood: {
    size: 0.62, pal: { BRONZE: 0x4c6a50, BRONZE2: 0x6d5a34, OAK: 0x33261a, OAK2: 0x4a3724, STONE: 0x45392c, STONE2: 0x2e251c }, rune: 0xff9040, light: 0xffa050,
    frame(b, K) {
      const rope = 0x6b5636, cloth = [0x5a4a3a, 0x3c342e, 0x6a5c48];
      b.sym((s) => { b.seg([s * 1.7, 6.2, 0], [s * 3.1, 6.45, 0], 0.13, 0.08, 5, K.P.OAK); b.seg([s * 1.75, 5.2, 0], [s * 2.5, 6.3, 0], 0.08, 0.07, 5, K.P.OAK2);
        [[2.35, 0.5, 1.5], [2.95, -0.3, 2.1]].forEach(([x, yaw, l], i) => {   // the hanged
          const top = 6.35, y = top - l, c = cloth[(i + (s > 0 ? 1 : 0)) % 3];
          b.seg([s * x, top, 0], [s * x, y, 0], 0.03, 0.03, 4, rope); b.add(K.Tor(0.12, 0.03, 4, 8), { p: [s * x, y - 0.03, 0], r: [Math.PI / 2, 0, 0], c: rope });
          b.frame([s * x, y, 0], [0, yaw * s, 0], () => { b.add(K.Ico(0.15), { p: [0.05, 0.1, 0.06], s: [0.9, 1.1, 1], c: 0x7a6a52 }); b.seg([0, -0.08, 0], [0, -0.85, 0], 0.17, 0.25, 6, c); b.sym((k) => { b.seg([k * 0.17, -0.16, 0], [k * 0.23, -0.85, 0.03], 0.055, 0.035, 5, c); b.seg([k * 0.09, -0.8, 0], [k * 0.08, -1.35, 0.03], 0.06, 0.04, 5, 0x4c4032); b.add(K.Box(0.09, 0.06, 0.2), { p: [k * 0.08, -1.4, 0.06], r: [0.7, 0, 0], c: 0x2a211a }); }); });
        }); });
      b.chain([[0, 3.1, 0], [0.04, 2.2, 0.03], [-0.03, 1.3, 0], [0.05, 0.75, 0.02]], [0.06, 0.075, 0.07, 0.11], 6, 0x2a1c12);
    },
  },
  // not cooled yet: the founders are still in it
  foundry: {
    pal: { BRONZE: 0x8a3c16, BRONZE2: 0xb0561c, OAK: 0x1d1a1a, OAK2: 0x37302e, STONE: 0x332a28, STONE2: 0x1f1a19 }, rune: 0xffa030, light: 0xff8030,
    bell(b, K) {
      const hole = K.E(0xff6a14, 1.25);
      for (const [y, n, s] of [[-1.05, 5, 1.5], [-1.95, 6, 1.95]]) ring(n, (a, i) => face(b, K, a, y + (rnd(i, y) - 0.5) * 0.2, s * (0.9 + rnd(i, 4) * 0.25), K.P.BRONZE, hole), y * 1.3);
      ring(7, (a, i) => { const p = on(a, -2.75, 0); const q = [p[0] * 1.3, -2.55 + rnd(i) * 0.3, p[2] * 1.3]; b.seg(p, q, 0.08, 0.05, 5, K.P.BRONZE2); for (let k = -1; k <= 1; k++) b.spike(q, [q[0] * 1.12 + k * 0.09 * Math.cos(a), q[1] + 0.16, q[2] * 1.12 - k * 0.09 * Math.sin(a)], 0.028, 4, K.P.BRONZE2); }, 0.2);
      b.add(K.Tor(1.44, 0.07, 6, 40), { p: [0, -2.99, 0], r: [Math.PI / 2, 0, 0], c: K.E(0xff7a18, 1.5) });
    },
  },
  // the accused, in irons
  throne: {
    pal: { BRONZE: 0x4a3432, BRONZE2: 0x6e2a26, OAK: 0x2a1414, OAK2: 0x471c1a, STONE: 0x4a3a3a, STONE2: 0x2c1e1e }, rune: 0xff3030, light: 0xff4a40,
    bell(b, K) {
      const I = K.P.IRON;
      for (const tilt of [0.32, -0.32]) ring(30, (a, i) => { const y = -1.75 + Math.sin(a) * tilt * 1.9, p = on(a, y, 0.07); b.add(K.Tor(0.105, 0.032, 4, 8), { p, r: [i % 2 ? Math.PI / 2 : 0.2, a + Math.PI / 2, 0], c: I }); });
      for (const y of [-1.0, -2.5]) { b.add(K.Tor(bellRadius(y) + 0.05, 0.075, 5, 40), { p: [0, y, 0], r: [Math.PI / 2, 0, 0], c: I }); ring(12, (a) => { const p = on(a, y, 0.08); b.spike(p, [p[0] * 1.32, y, p[2] * 1.32], 0.06, 4, I); }); }
      b.frame(on(0, -1.75, 0.13), [0, 0, 0], () => { b.add(K.Box(0.44, 0.4, 0.16), { c: I }); b.add(K.Tor(0.15, 0.045, 5, 10, Math.PI), { p: [0, 0.2, 0], c: I }); b.add(K.Oct(0.07), { p: [0, 0.02, 0.09], s: [0.7, 1.4, 0.5], c: K.E(0xff2a20, 1.6) }); });
    },
    frame(b, K) { b.sym((s) => { for (const z of [1, -1]) for (let i = 0; i < 9; i++) { const k = i / 8; b.add(K.Tor(0.11, 0.034, 4, 8), { p: [s * (1.15 + k * 0.85), 2.95 - k * 2.3 - Math.sin(k * Math.PI) * 0.25, z * (0.9 + k * 0.9)], r: [i % 2 ? 1.4 : 0.2, s * z * 0.8, 0.7], c: K.P.IRON }); } }); },
  },
  // the last: black and gold, horned, and a ladle's worth is missing from its side
  coven: {
    size: 1.12, pal: { BRONZE: 0x17121f, BRONZE2: 0xb08030, OAK: 0x140f1c, OAK2: 0x2a2038, STONE: 0x2c2438, STONE2: 0x1a1424, IRON: 0x8a6428 }, rune: 0xb060ff, light: 0xa050ff,
    bell(b, K) {
      const G = K.P.BRONZE2, V = K.E(0xa040ff, 1.8);
      b.sym((s) => b.chain([[s * 0.5, -0.5, 0], [s * 1.0, -0.2, 0], [s * 1.35, 0.35, 0.05], [s * 1.25, 0.95, 0.12], [s * 0.95, 1.3, 0.15]], [0.17, 0.15, 0.11, 0.07, 0.01], 7, G));
      for (const y of [-0.9, -1.3, -2.2]) b.add(K.Tor(bellRadius(y) + 0.02, 0.035, 5, 40), { p: [0, y, 0], r: [Math.PI / 2, 0, 0], c: G });
      ring(5, (a) => { const p = on(a, -1.75, 0.03); b.frame(p, [-0.1, a, 0], () => { b.add(K.Tor(0.24, 0.022, 4, 18), { c: G }); for (let k = 0; k < 5; k++) { const u = k / 5 * TAU, v = (k + 2) / 5 * TAU; b.seg([Math.sin(u) * 0.23, Math.cos(u) * 0.23, 0], [Math.sin(v) * 0.23, Math.cos(v) * 0.23, 0], 0.014, 0.014, 4, V); } }); }, 0.5);
      b.frame(on(0, -2.62, 0.02), [-0.5, 0, 0], () => { b.add(K.Dod(0.3), { s: [1.25, 1, 0.45], c: 0x020103 }); ring(11, (a, i) => b.spike([Math.sin(a) * 0.36, Math.cos(a) * 0.29, 0.08], [Math.sin(a) * (0.44 + rnd(i) * 0.12), Math.cos(a) * (0.36 + rnd(i) * 0.12), 0.13], 0.035, 4, V)); });
    },
    frame(b, K) { b.sym((s) => { b.chain([[s * 1.75, 6.3, 0], [s * 2.3, 6.7, 0], [s * 2.5, 7.4, 0], [s * 2.15, 8.0, 0]], [0.16, 0.13, 0.08, 0.01], 6, K.P.BRONZE2); }); },
  },
};
export const bellLook = (id) => BELL_LOOKS[id] ?? BELL_LOOKS.monastery;
