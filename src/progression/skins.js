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
  monastery: { sayo: 'Unanswered Psalm', katana: 'Vow in the Margin', carillon: 'Vespers for No One', flail: 'Penitent Verse', absolver: 'Confession, Struck Out' },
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
export const skinsIn = (place) => Object.values(SKINS).filter((s) => s.place === place);
