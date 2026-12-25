// Weapon skins. Looks only: no skin changes a number. Every place owns five or so weapons, two plain coats for each of them, one carving,
// two living skins and one or two of the Condemned. The odds are printed in the shop exactly as they are here.
export const RARITY = {
  stained: { n: 'Stained', c: '#b9ab92', w: 86.5, refund: 3 },
  carved: { n: 'Carved', c: '#7f8fd8', w: 10.5, refund: 15 },
  gilded: { n: 'Gilded', c: '#e0a83c', w: 2, refund: 60 },
  condemned: { n: 'Condemned', c: '#e8e2da', w: 1, refund: 150 },
};
export const TIERS = ['stained', 'carved', 'gilded', 'condemned'];

// lo / mid / hi: colour of the hollows, the ground and the raised parts of the relief; cut: where the height splits into them; relief: how deep it is cut
const flat = { soft: 0.75, relief: 0.18, ink: 0.35, keep: 0.75, mm: 0.35, mr: 0.62, hm: 0.35, hr: 0.55, env: 1.7, coat: 0.05 };
export const PLACES = {
  monastery: { chest: 'The Offertory', art: 'monastery', scale: 3.2, cut: [0.42, 0.95],
    coats: [{ n: 'Candle Soot', lo: 0x7a6a50, mid: 0x2a2621, hi: 0x3a342c }, { n: 'Bone Lime', lo: 0x2a1c14, mid: 0x8d8573, hi: 0xa39a86 }],
    carve: [{ lo: 0x120a08, mid: 0x4c4030, hi: 0x6a5a40, mm: 1, mr: 0.34 }, { lo: 0x6e0a10, mid: 0x24222a, hi: 0x3a3742, mm: 1, mr: 0.3 }, { lo: 0x0c0a0a, mid: 0x9a9080, hi: 0xb4aa98, mm: 0.1, mr: 0.45 }] },
  ossuary: { chest: 'The Tithe of Bone', art: 'ossuary', scale: 3.7, cut: [0.15, 0.2],
    coats: [{ n: 'Grave Silt', lo: 0x20261f, mid: 0x20261f, hi: 0x6c765e }, { n: 'Drowned White', lo: 0x3a4744, mid: 0x3a4744, hi: 0x8d9482 }],
    carve: [{ lo: 0x0a1210, mid: 0x14201c, hi: 0x8a7a5a, hm: 0, hr: 0.5 }, { lo: 0x100c0a, mid: 0x1c1512, hi: 0x8a6a38, hm: 1, hr: 0.32 }, { lo: 0x081412, mid: 0x0c1c1a, hi: 0x5e8a78, hm: 1, hr: 0.36 }] },
  cathedral: { chest: 'The Reliquary of Ash', art: 'cathedral', scale: 2.8, cut: [0.3, 0.72],
    coats: [{ n: 'Cinder Grey', lo: 0x1a1718, mid: 0x686260, hi: 0x2c2827 }, { n: 'Burnt Umber', lo: 0x1c100a, mid: 0x6c4630, hi: 0x241812 }],
    carve: [{ lo: 0x2c0408, mid: 0x7a0c14, hi: 0x1a1614, mm: 0.1, mr: 0.12, hm: 1, hr: 0.45, coat: 0.9 }, { lo: 0x05160f, mid: 0x0d4a34, hi: 0x241c12, mm: 0.1, mr: 0.12, hm: 1, hr: 0.42, coat: 0.9 }, { lo: 0x1c0c02, mid: 0x6e4414, hi: 0x17120f, mm: 0.1, mr: 0.12, hm: 1, hr: 0.45, coat: 0.9 }] },
  cloister: { chest: 'The Frozen Star', art: 'cloister', scale: 2.8, cut: [0.32, 0.52],
    coats: [{ n: 'Hoarfrost', lo: 0x1c2630, mid: 0x3c4a56, hi: 0xa9bac4 }, { n: 'Midnight Office', lo: 0x7d8894, mid: 0x111724, hi: 0x25314a }],
    carve: [{ lo: 0x9fb8c8, mid: 0x101a2a, hi: 0x8fa6b4, mm: 1, mr: 0.24, hm: 0.2, hr: 0.2 }, { lo: 0xb48a40, mid: 0x0d1018, hi: 0x46587a, mm: 1, mr: 0.26, hm: 1, hr: 0.25 }, { lo: 0x1a2430, mid: 0x7f8f98, hi: 0xd6e2e6, mm: 1, mr: 0.28, hm: 0, hr: 0.18 }] },
  hangedwood: { chest: 'The Hollow Oak', art: 'hangedwood', scale: 3.1, cut: [0.16, 0.24],
    coats: [{ n: 'Wet Bark', lo: 0x17110c, mid: 0x17110c, hi: 0x6e5436 }, { n: 'Lichen', lo: 0x20241a, mid: 0x20241a, hi: 0x62644c }],
    carve: [{ lo: 0x0a0705, mid: 0x140e0a, hi: 0x5a3a20, hm: 0, hr: 0.55 }, { lo: 0x1a0406, mid: 0x26080a, hi: 0x2c2420, hm: 0.2, hr: 0.4 }, { lo: 0x0c0d08, mid: 0x15170e, hi: 0x8d7a52, hm: 0.9, hr: 0.4 }] },
  foundry: { chest: 'The Crucible', art: 'foundry', scale: 3.7, cut: [0.15, 0.2],
    coats: [{ n: 'Slag', lo: 0x191615, mid: 0x191615, hi: 0x72645a }, { n: 'Verdigris', lo: 0x2e2114, mid: 0x2e2114, hi: 0x36564c }],
    carve: [{ lo: 0x0e0908, mid: 0x1a120e, hi: 0x7a5432, hr: 0.34 }, { lo: 0x0c0c0e, mid: 0x15151a, hi: 0x8a8a90, hr: 0.28 }, { lo: 0x07100e, mid: 0x0e1b17, hi: 0x3a6356, hr: 0.45, hm: 0.7 }] },
  throne: { chest: 'The Verdict', art: 'throne', scale: 3.7, cut: [0.15, 0.2],
    coats: [{ n: 'Old Verdict', lo: 0x5e1216, mid: 0x5e1216, hi: 0x1c1614 }, { n: 'Cassock', lo: 0x282432, mid: 0x282432, hi: 0x746a80 }],
    carve: [{ lo: 0x1e0306, mid: 0x3a070c, hi: 0xa07a40, hr: 0.32, mm: 0.2 }, { lo: 0x0a090c, mid: 0x131118, hi: 0x8d8890, hr: 0.26 }, { lo: 0x8a7a62, mid: 0xa3937a, hi: 0x241a17, hm: 0.8, mm: 0, mr: 0.55 }] },
  coven: { chest: 'The Last Dressing', art: 'coven', scale: 3.7, cut: [0.15, 0.2],
    coats: [{ n: 'Faded Violet', lo: 0x25212a, mid: 0x25212a, hi: 0x665d70 }, { n: 'Stage Powder', lo: 0x2a1c1e, mid: 0x2a1c1e, hi: 0x7c736a }],
    carve: [{ lo: 0x0c0712, mid: 0x1c1026, hi: 0x857a70, hm: 0.15, hr: 0.38 }, { lo: 0x0a0508, mid: 0x160a10, hi: 0x5e4422, hr: 0.34, text: 0xcfc3a8 }, { lo: 0x0a0610, mid: 0x120a1a, hi: 0x5c4a80, hr: 0.24 }] },
};
// weapon: the name of its carving
const CARVED = {
  monastery: { sayo: 'Unanswered Psalm', katana: 'Vow in the Margin', carillon: 'Vespers for No One', flail: 'Penitent Verse', absolver: 'Confession, Struck Out', unburied: 'Name Scratched Out' },
  ossuary: { skullmg: 'Ten Thousand Teeth', digger: 'Bone Sexton', waveblade: 'Charnel Tide', harpoon: 'Marrow Hook' },
  cathedral: { autodafe: 'Window of Martyrs', cinder: 'Rose of Embers', beam: 'The Saint Who Watched', martyr: 'Leaded Mercy', crossbow: 'Transept Fire' },
  cloister: { nocturne: 'Orrery of Ice', stormcrow: 'White Migration', censer: 'Frozen Incense', vesper: 'Star Chart', daggers: 'Rime Twins' },
  hangedwood: { reaper: 'Rootbound', widow: 'Family Tree', maul: 'Stump', chakram: 'Crown of Knots', locust: 'Deadfall' },
  foundry: { rifle: 'Chain of Bells', doomsday: 'Poured Alive', runecannon: 'Casting Day', butcher: 'Link by Link', smg: 'Foundry Marks' },
  throne: { organ: 'Nailed Hymn', rail: 'Crown of Thorns', shotgun: 'Read the Verdict', pallbearer: 'Hand and Nail', sunday: 'Accuser' },
  coven: { victoria: 'A Hundred Faces', sayonara: 'Farewell Party', twinkatana: 'Masquerade', midwife: 'Born Smiling', hexnail: 'Borrowed Face' },
};
export const GUNS_OF = Object.fromEntries(Object.entries(CARVED).map(([p, g]) => [p, Object.keys(g)]));
export const PLACE_OF = Object.fromEntries(Object.entries(GUNS_OF).flatMap(([p, L]) => L.map((g) => [g, p])));

export const SKINS = {};
const add = (s) => { SKINS[s.id] = s; };
for (const [place, P] of Object.entries(PLACES)) {
  const base = { place, art: P.art, scale: P.scale, cut: P.cut };
  GUNS_OF[place].forEach((gun, i) => {
    P.coats.forEach((c, k) => add({ ...base, ...flat, ...c, id: `${gun}.${k ? 'b' : 'a'}`, gun, name: c.n, r: 'stained' }));
    add({ ...base, relief: 1, soft: 0.7, keep: 0.25, mm: 1, mr: 0.42, hm: 1, hr: 0.3, env: 2.5, coat: 0.3, coatR: 0.25, ...P.carve[i % P.carve.length], id: `${gun}.c`, gun, name: CARVED[place][gun], r: 'carved' });
  });
}
// The flying sword is not painted: its coats are matter of their own (combat/vmSwordCoat.js)
for (const [k, matter, name] of [['a', 'soot', 'Still Burning'], ['b', 'bone', 'Cut from the Giant'], ['c', 'glass', 'Name Scratched Out']]) Object.assign(SKINS[`unburied.${k}`], { matter, name });
// Gilded: old gold over black, and something is awake in the hollows. grow: what has grown on it (combat/vmGrowth.js: t along the weapon 0..1, angle seen from behind, size in metres).
const gold = { relief: 1, soft: 0.8, keep: 0.12, mm: 1, mr: 0.36, hm: 1, hr: 0.24, env: 2.7, coat: 0.35, coatR: 0.2, mid: 0x15110e, hi: 0x786044, lo: 0x050303, live: 1.0, flow: 0.55, base: 0.1, cut: [0.3, 0.55] };
const GILDED = [
  ['monastery', 'carillon', 'Drowned in Wax', { glow: 0xff7a1e, grow: { wax: { n: 8, from: 0.22, span: 0.68, drips: 18, tall: 1.35, fat: 1.25, pw: 1.25, papers: [[0.56, -78, 0.05], [0.72, -84, 0.038], [0.5, 80, 0.045]] } } }],
  ['monastery', 'flail', 'All Saints, One Fire', { glow: 0xff7a1e, grow: { wax: { any: true, up: [0, -1, 0], n: 8, from: 0.03, span: 0.2, drips: 8, tall: 1.6, fat: 1.9, papers: [[0.36, -88, 0.06], [0.44, 90, 0.05]], pw: 1.3 } } }],
  ['ossuary', 'skullmg', 'The Choir Below', { glow: 0x2f9a68, grow: { bone: { lit: 0x4fd89a, skulls: [[0.36, -78, 0.05], [0.52, -70, 0.042], [0.66, -88, 0.036], [0.44, 78, 0.046], [0.6, 82, 0.038], [0.24, -58, 0.038], [0.14, -64, 0.03], [0.3, 40, 0.03]], hands: [[0.78, -60, 0.075, 0.5], [0.72, 70, 0.07, -0.5]] } } }],
  ['ossuary', 'digger', 'Hold Me Down', { glow: 0x2f9a68, grow: { bone: { lit: 0x4fd89a, skulls: [[0.86, -70, 0.05, [-0.7, 0.2, 0.7]], [0.3, -84, 0.036], [0.12, -40, 0.04], [0.22, -60, 0.032]], hands: [[0.42, -72, 0.085, 0.2], [0.56, 70, 0.085, -0.3], [0.68, -66, 0.08, 0.6], [0.2, 20, 0.07, 1.2]] } } }],
  ['cathedral', 'autodafe', 'It Looks Back', { glow: 0xff3a10, grow: { eyes: { eyes: [[0.2, -78, 0.05], [0.42, -60, 0.034, 0.5], [0.56, -86, 0.04, -0.3], [0.34, 80, 0.044], [0.6, 62, 0.032, 0.4], [0.12, -30, 0.04, 0.2], [0.05, -62, 0.032], [0.28, -34, 0.028]], halo: [[0.82, 18, 0.06, 0.04]] } } }],
  ['cathedral', 'beam', 'Seraph, Flayed', { glow: 0xff3a10, grow: { eyes: { eyes: [[0.3, -80, 0.046], [0.5, -70, 0.034, 0.4], [0.68, -84, 0.03, -0.4], [0.45, 80, 0.04], [0.18, -24, 0.042], [0.08, -50, 0.034], [0.34, -20, 0.03]], halo: [[0.88, 15, 0.05, 0.034], [0.55, 24, 0.085, 0.042]], sink: 0.03 } } }],
  ['cloister', 'nocturne', 'Absolute Zero', { glow: 0x3a98ff, grow: { ice: { nests: [[0.31, 88, 12, 0.075], [0.31, -88, 12, 0.075], [0.36, 0, 8, 0.06], [0.46, 180, 9, 0.06], [0.6, 0, 7, 0.05], [0.76, 180, 5, 0.04]] } } }],
  ['cloister', 'stormcrow', 'The Last Observatory', { glow: 0x3a98ff, grow: { ice: { nests: [[0.3, -70, 12, 0.06], [0.55, 60, 11, 0.06], [0.72, -40, 10, 0.055], [0.42, 10, 6, 0.035], [0.16, -56, 9, 0.042], [0.06, -30, 6, 0.03]], icicles: 14, rings: [[0.8, 0.075, 0.7, 0.6], [0.86, 0.06, -1.1, 2.1], [0.92, 0.046, 1.6, 4]], sink: 0.02 } } }],
  ['hangedwood', 'reaper', 'Seven Ropes', { glow: 0x9aa824, grow: { root: { coils: [[0.1, 0.92, 0, 4.2, 0.0055], [0.3, 0.98, 180, 3.1, 0.004]], twigs: [[0.95, 90, 0.09], [0.9, -90, 0.08], [0.7, 0, 0.06]], any: true, hang: [0, -1, 0], doll: true, ropes: [0.12, 0.2, 0.28, 0.36, -0.12, -0.2, -0.28, -0.36].map((f, i) => [0.97, i % 2 ? 90 : -90, 0.08 + 0.035 * (i % 3), f]) } } }],
  ['hangedwood', 'widow', 'She Grew Through Him', { glow: 0x9aa824, grow: { root: { coils: [[0.12, 0.96, 20, 2.6, 0.0052], [0.3, 0.99, 200, 2.2, 0.004]], twigs: [[0.55, -20, 0.055], [0.75, 24, 0.06], [0.93, -30, 0.05], [0.3, -40, 0.045], [0.14, -30, 0.04]], ropes: [[0.38, -130, 0.04], [0.52, -130, 0.055], [0.66, -130, 0.035]], doll: true, face: -1 } } }],
  ['foundry', 'rifle', 'Bell Throat', { glow: 0xff5210, grow: { forge: { chains: [[0.12, -92, 4, 0.0052, 0.018], [0.26, -92, 5, 0.0052, 0.022], [0.4, -96, 4, 0.0052, 0.02], [0.56, -96, 3, 0.0052, 0.016], [0.7, 96, 4, 0.0052, 0.018]], wraps: [[0.45, 0.85, 0, 2.4, 0.0056]], melt: 9 } } }],
  ['foundry', 'doomsday', 'The Ladle', { glow: 0xff5210, grow: { forge: { chains: [[0.1, -92, 5, 0.006, 0.024], [0.3, -92, 5, 0.006, 0.024], [0.5, 100, 4, 0.006, 0.02]], wraps: [[0.25, 0.7, 40, 2, 0.0062]], melt: 14, from: 0.2 } } }],
  ['throne', 'organ', 'Twelve Nails', { glow: 0xb01020, grow: { nails: { n: 26, from: 0.05, span: 0.85, any: true, papers: [[0.4, -84, 0.06], [0.62, 84, 0.05]], crowns: [[0.86, 0.07, 18]] } } }],
  ['throne', 'rail', 'King of Nothing', { glow: 0xb01020, grow: { nails: { n: 18, from: 0.05, span: 0.65, gold: true, crowns: [[0.5, 0.075, 20], [0.78, 0.058, 18]], papers: [[0.32, -86, 0.07]] } } }],
  ['coven', 'victoria', 'Her Last Encore', { glow: 0x6a2ac8, grow: { faces: { faces: [[0.36, -84, 0.07], [0.54, -72, 0.06], [0.7, -92, 0.05], [0.84, -70, 0.04], [0.46, 84, 0.066], [0.64, 76, 0.052], [0.24, -44, 0.05]], ribbons: [[0.66, -120, 0.1], [0.52, -124, 0.08], [0.6, 120, 0.09], [0.8, -124, 0.07]] } } }],
  ['coven', 'sayonara', 'Curtain Call', { glow: 0x6a2ac8, grow: { faces: { faces: [[0.6, -84, 0.05], [0.6, 84, 0.05], [0.8, -84, 0.03], [0.8, 84, 0.03]], ribbons: [[0.66, -130, 0.08], [0.58, 130, 0.07]] } } }],
];
for (const [place, gun, name, o] of GILDED) add({ place, art: place, scale: PLACES[place].scale, ...gold, ...o, id: `${gun}.g`, gun, name, r: 'gilded' });
// Condemned: black flesh and bone, no gold; the weapon itself is alive. burst: what its victims leave (combat/deathMarks.js)
const doom = { relief: 1, soft: 0.85, keep: 0.1, mm: 0.55, mr: 0.32, hm: 0.3, hr: 0.34, env: 2.3, coat: 0.6, coatR: 0.16, mid: 0x0c090a, hi: 0x4a4038, lo: 0x020102, live: 1.7, flow: 0.8, base: 0.22, cut: [0.32, 0.6] };
const CONDEMNED = [
  ['monastery', 'carillon', 'He Rang Back', { glow: 0xff5a14, hi: 0x5a4630, burst: 'bell', grow: { heads: { any: true, lit: 0xff7a20, throat: 0xff5a10, meat: 0x4a0a0a, candles: 6, list: [[0.16, -30, 0.066, [-0.6, 0.2, 0.75]]] }, wax: { any: true, n: 5, from: 0.55, span: 0.38, drips: 16, tall: 1.1, fat: 1.1, papers: [[0.5, -84, 0.05], [0.66, 84, 0.045]], pw: 1.2 }, forge: { any: true, chains: [[0.46, -100, 4, 0.004, 0.016], [0.6, 100, 5, 0.004, 0.015], [0.74, -100, 3, 0.004, 0.013]] } } }],
  ['ossuary', 'skullmg', 'It Is Still Hungry', { glow: 0x2f9a68, burst: 'bone', grow: { heads: { lit: 0x4fd89a, meat: 0x3a0c0a, bite: 0.95, list: [[0.24, -30, 0.082, [-0.66, 0.06, 0.72]], [0.93, -4, 0.06, [-0.15, 0.1, -1]], [0.58, 62, 0.046]] }, spine: { n: 9, from: 0.34, to: 0.84, s: 0.034, disc: 0x4a0a0a }, ribs: { n: 8, from: 0.4, to: 0.8, r: 0.0036, open: 0.3 }, bone: { skulls: [], hands: [[0.12, -70, 0.085, 0.4]] } } }],
  ['cathedral', 'autodafe', 'The Saint Who Would Not Burn', { glow: 0xff3a10, burst: 'ash', grow: { heart: { list: [[0.2, -78, 0.062, 0.3]], c: 0x4a0c06, g: 2.6, vessels: 9 }, wings: { list: [[0.4, -62, 9, 0.2], [0.4, 62, 9, 0.2]] }, ribs: { n: 5, from: 0.5, to: 0.78, r: 0.0034, c: 0x2c1a14, open: 0.3 }, eyes: { eyes: [[0.36, -20, 0.036], [0.1, -40, 0.036, 0.3], [0.62, -80, 0.034, -0.3], [0.46, 80, 0.044], [0.68, 66, 0.03]], halo: [[0.84, 18, 0.06, 0.045]] } } }],
  ['cloister', 'nocturne', 'The Night Kept His Heart', { glow: 0x3a98ff, burst: 'ice', mid: 0x070a10, hi: 0x35506c, scale: 3.4, grow: { heart: { any: true, list: [[0.07, -90, 0.075, 0.3], [0.07, 90, 0.06, 0.3]], c: 0x0c2a48, g: 1.6, vessels: 8 }, shards: { n: 40, from: 0.24, to: 1, s: 0.085 }, ice: { nests: [[0.24, 90, 9, 0.055], [0.24, -90, 12, 0.07]] }, spine: { n: 11, from: 0.12, to: 0.86, s: 0.036, a: 180, c: 0x4a5a68 } } }],
  ['hangedwood', 'reaper', 'What Comes After Him', { glow: 0x9aa824, burst: 'rope', grow: { crows: { any: true, lit: 0xc8d83a, list: [[0.93, 0, 0.17, [1, 0.1, 0.3]], [0.93, 180, 0.17, [1, 0.1, -0.3]], [0.8, 0, 0.11, [-1, 0.2, 0.5]]] }, spine: { n: 13, from: 0.3, to: 0.88, s: 0.05, a: 180, any: true }, root: { coils: [[0.06, 0.9, 0, 5, 0.0055]], any: true, hang: [0, -1, 0], doll: true, ropes: [0.12, 0.2, 0.28, 0.36, 0.44].map((f, i) => [0.97, i % 2 ? 90 : -90, 0.1 + 0.04 * (i % 3), f]) }, wisps: { n: 16, from: 0.7, to: 0.98, len: 0.22, any: true, wide: 180, dir: [0, 0.8, 0.2], c: 0x060606 } } }],
  ['foundry', 'doomsday', 'The Furnace Was a Womb', { glow: 0xff5210, burst: 'melt', grow: { heart: { list: [[0.2, -76, 0.095, 0.25]], c: 0x4a1006, g: 4, vessels: 12 }, ribs: { n: 9, from: 0.3, to: 0.84, r: 0.005, c: 0x3a2a22, open: 0.34, lift: 0.01 }, heads: { lit: 0xff7a20, throat: 0xff5210, bite: 1.0, c: 0x4a3a30, any: true, list: [[0.95, -6, 0.075, [-0.2, 0.1, -1]], [0.16, -52, 0.072, [-0.62, 0.3, 0.72]], [0.45, -60, 0.05, [-0.8, 0.2, 0.5]]] }, forge: { chains: [[0.12, -96, 5, 0.006, 0.026], [0.5, -96, 4, 0.006, 0.022], [0.6, 96, 5, 0.006, 0.024]], melt: 16, from: 0.2 } } }],
  ['throne', 'organ', 'All of Them, Singing', { glow: 0xb01020, burst: 'nail', grow: { heads: { lit: 0xff2030, meat: 0x4a0808, throat: 0x8a0a14, bite: 1.1, list: [[0.14, -66, 0.062, [-0.62, 0.3, 0.72]], [0.36, -78, 0.05], [0.5, -58, 0.044], [0.63, -84, 0.04], [0.76, -22, 0.032], [0.42, 80, 0.05], [0.6, 74, 0.042]] }, nails: { n: 22, from: 0.1, span: 0.8, any: true, papers: [[0.28, -92, 0.06]], crowns: [[0.88, 0.07, 18]] }, spine: { n: 8, from: 0.36, to: 0.8, s: 0.036, disc: 0x5a0810 } } }],
  ['coven', 'victoria', 'She Never Looks Away', { glow: 0xb00c14, mid: 0x070506, hi: 0x2c2422, hm: 0.85, hr: 0.24, base: 0.12, live: 1.1, burst: 'verdict', creature: 'angel', grow: { heart: { list: [[0.33, -80, 0.07, 0.22]], c: 0x4a0408, g: 3.4, vessels: 12 }, ribs: { n: 8, from: 0.42, to: 0.8, r: 0.0042, open: 0.26, lift: 0.009, c: 0x8a7a60 }, spine: { n: 6, from: 0.5, to: 0.82, s: 0.03, disc: 0x4a0a0a }, root: { coils: [[0.23, 0.95, 40, 2.5, 0.0048], [0.23, 0.62, 220, 1.2, 0.006]], twigs: [[0.9, 30, 0.05], [0.72, 40, 0.05]] } } }],
  ['coven', 'sayonara', 'See You in the Next One', { glow: 0xb00c14, mid: 0x080506, hi: 0x2a2020, hm: 0.9, hr: 0.2, base: 0.12, live: 1.1, burst: 'petal', creature: 'pair', grow: { lilies: { any: true, list: [[0.86, -50, 0.036, 0.030], [0.86, 50, 0.036, 0.030], [0.7, -78, 0.03, 0.026], [0.7, 78, 0.03, 0.026], [0.95, 0, 0.026, 0.024]] }, root: { any: true, coils: [[0.52, 0.96, 0, 2.2, 0.0026]] } } }],
  // the second pair (combat/vmSignature2.js): what stands ninth is the end of its id
  ['coven', 'victoria', 'A Standing Ovation', { glow: 0x7a1626, mid: 0x8a8074, hi: 0xb4a898, lo: 0x14060a, mm: 0.05, mr: 0.26, hm: 0.05, hr: 0.2, coat: 0.9, coatR: 0.12, keep: 0.05, env: 1.6, base: 0.06, live: 0.8, text: 0x9a0c18, burst: 'hand', creature: 'ovation', grow: { faces: { faces: [[0.64, 76, 0.05], [0.44, 84, 0.055]], glow: 0x3a0a12, ribbons: [[0.66, -120, 0.09], [0.52, -124, 0.07], [0.8, -124, 0.06], [0.6, 120, 0.08]] }, spine: { n: 7, from: 0.5, to: 0.84, s: 0.028, disc: 0x4a0a0a } } }, 'y'],
  ['coven', 'sayonara', 'She Never Left the Water', { glow: 0x4a8a94, mid: 0x0a1418, hi: 0x56686c, lo: 0x020506, mm: 0.4, mr: 0.14, hm: 0.7, hr: 0.18, coat: 1, coatR: 0.06, env: 2.6, base: 0.1, live: 1.0, burst: 'drown', creature: 'drowned', grow: { root: { any: true, c: 0x08090a, coils: [[0.50, 0.97, 0, 3.1, 0.0022], [0.5, 0.9, 160, 1.7, 0.0018]] }, wisps: { any: true, n: 8, from: 0.55, to: 0.95, len: 0.09, wide: 40, a: 180, dir: [0, -1, 0.15], c: 0x060607 } } }, 'y'],
  // the Condemned of the flying sword: a body of their own (combat/vmMoon.js), and they may lie in any coffin
  ['monastery', 'unburied', 'The Moon They Never Buried', { body: 'moon', roams: true, glow: 0x24407e, burst: 'moon' }],
  ['throne', 'unburied', 'They Are Closer', { body: 'rift', roams: true, glow: 0x6a0a10, burst: 'rift' }, 'y'],
];
for (const [place, gun, name, o, end = 'x'] of CONDEMNED) add({ place, art: place, scale: PLACES[place].scale, ...doom, ...o, id: `${gun}.${end}`, gun, name, r: 'condemned' });
/** What a coffin costs and how long luck may stay away: after `gilded` coffins of one place without a Gilded or better, or `condemned` without a Condemned, the next one is. */
export const COFFIN = { cost: 15, ten: 140, pity: { gilded: 60, condemned: 150 } };
/** The odds of one place as they are rolled, in %: only what really lies in it. */
export function skinOdds(place) { const have = TIERS.filter((t) => skinsIn(place).some((s) => s.r === t)), sum = have.reduce((n, t) => n + RARITY[t].w, 0); return Object.fromEntries(have.map((t) => [t, RARITY[t].w / sum * 100])); }
const spare = (w, s) => !w.skins.includes(s.id);
/** Open one coffin of a place, paid from w.coins. Returns { id, r, fresh, refund, pity } or null. Plain and carved ones can repeat and give some coins back; a Gilded or a Condemned repeats only when there is no other left. */
export function openCoffin(w, place, rnd = Math.random, price = COFFIN.cost) {
  if (!PLACES[place] || w.coins < price) return null; w.coins -= price; const P = (w.luck[place] ??= { n: 0, g: 0, c: 0 }), odds = skinOdds(place), keys = Object.keys(odds); P.n++; P.g++; P.c++;
  let r = rnd() * 100, t = keys[0]; for (const k of keys) if ((r -= odds[k]) < 0) { t = k; break; }
  let pity = false; if (odds.condemned && P.c >= COFFIN.pity.condemned && t !== 'condemned') { t = 'condemned'; pity = true; } else if (odds.gilded && P.g >= COFFIN.pity.gilded && TIERS.indexOf(t) < 2) { t = 'gilded'; pity = true; }
  if (t === 'condemned') { P.c = 0; P.g = 0; } else if (t === 'gilded') P.g = 0;
  let pool = skinsIn(place).filter((s) => s.r === t); if (t === 'gilded' || t === 'condemned') { const q = pool.filter((s) => spare(w, s)); if (q.length) pool = q; }
  const s = pool[Math.min(pool.length - 1, Math.floor(rnd() * pool.length))], fresh = spare(w, s), refund = fresh ? 0 : RARITY[t].refund; if (fresh) w.skins.push(s.id); w.coins += refund;
  w.log.unshift({ id: s.id, d: fresh ? 0 : refund }); w.log.length = Math.min(w.log.length, 40); return { id: s.id, r: t, fresh, refund, pity };
}
/** Ten at once, paid together. */
export function openTen(w, place, rnd = Math.random) { if (w.coins < COFFIN.ten || !PLACES[place]) return null; w.coins -= COFFIN.ten; return Array.from({ length: 10 }, () => openCoffin(w, place, rnd, 0)); }
/** The coat a gun wears, or null. */
export const wornOn = (w, gun) => (w.skins.includes(w.wear[gun]) ? w.wear[gun] : null);
export const skinsOf = (gun) => Object.values(SKINS).filter((s) => s.gun === gun);
export const skinsIn = (place) => Object.values(SKINS).filter((s) => s.place === place || s.roams);

// The wake of the flying sword: a colour of its own for every coat. Kept dark on purpose, the black haze round it does the rest.
const WAKE = { 'unburied.a': 0xb8480e, 'unburied.b': 0x8f8058, 'unburied.c': 0x6a22a8, 'unburied.x': 0x1a2848, 'unburied.y': 0x4a0a0e };
// The copies the art calls: a plain dark body and chaotic lines, both taken from the skin on the blade.
const ECHO = { 'unburied.a': [0x14100e, 0xc04a10], 'unburied.b': [0x7a6a4c, 0x1e100a], 'unburied.c': [0x0c0814, 0x7a2ec0], 'unburied.x': [0x07090e, 0x7484a8], 'unburied.y': [0x120405, 0x7a1218] };
export const echoLook = (id) => { const [body, line] = ECHO[id] ?? (SKINS[id]?.glow ? [0x0d0a0c, SKINS[id].glow] : [0x1a1518, 0xb8842c]); return { body, line, smoke: wakeOf(id), moon: SKINS[id]?.body === 'moon', rift: SKINS[id]?.body === 'rift' }; };
export const wakeOf = (id) => WAKE[id] ?? SKINS[id]?.glow ?? 0xb00c1c;
